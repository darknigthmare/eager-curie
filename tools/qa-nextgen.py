#!/usr/bin/env python3
"""Sky, weather, volumetrics, indirect light, streaming and LOD contracts in Chromium.
Requires Python Playwright and Chromium. SwiftShader timings are not GPU timings."""
import argparse
import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

CHECKS = r'''async () => {
  const e = rendererEngine, g = gameInstance, a = e.atmosphere, s = e.streaming, p = e.renderQuality, passed = [];
  const check = (name, ok, detail) => { if (!ok) throw Error(name + ': ' + JSON.stringify(detail)); passed.push(name); };
  const start = (stage, origin) => { g.configureCampaign({ origin }); g.startCampaign(stage); g.isSystemPaused = true; };
  const pixels = () => {
    e.render();
    const gl = e.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
    return { w, h, d };
  };
  const difference = (x, y) => x.d.reduce((sum, v, i) => sum + Math.abs(v - y.d[i]), 0) / x.d.length;
  await HiveModelFactory.loadTextures(); await p.environmentReady;
  e.reduceMotion = false; a.reducedMotion = false;

  for (const origin of ['starship', 'colony', 'hive', 'juggernaut']) {
    start(1, origin);
    check(`origin ${origin} starts with a matching exterior`, a.biomeName === (origin === 'starship' ? 'space' : 'acheron'), a.biomeName);
  }
  const audio = window.audioManager, broken = [];
  for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(audio)).filter((key) => key.startsWith('play'))) {
    for (const position of [[], [5, 5]]) try { audio[name](...position); } catch (error) { broken.push(`${name}: ${error.message}`); }
  }
  check('no sound can throw inside the game loop', audio.initialized && !broken.length, broken);
  const stationMap = window.__qa.stationMap;
  stationMap.addAcidCorrosion(5, 5); stationMap.addAcidCorrosion(5, 5); stationMap.update(0.05);
  check('an acid deck breach keeps the game loop alive', stationMap.acidCorrosions.some((entry) => entry.isDeckBreached));
  start(4, 'colony'); check('resumed campaign keeps its exterior', a.biomeName === 'acheron');

  e.setGraphicsQuality('high'); e.snapCameraTarget(62, -62); e.render();
  const detail = e.stationDetail, batches = detail.group.children.filter((m) => m.isInstancedMesh);
  e.updatePropVisibility({ x: 62, z: -62 });
  check('architecture stays visible far from the station centre', detail.group.visible && batches.some((m) => m.visible));
  check('architecture outside the view is culled', batches.some((m) => !m.visible));

  e.updatePropVisibility({ x: 0, z: 0 });
  const props = e.propsGroup.children.filter((o) => !o.userData.decorativeOnly), culled = (o) => !!o.userData.hiveDistanceCulled;
  const hiddenByGame = props.find((o) => !culled(o) && o.visible); hiddenByGame.visible = false;
  e.updatePropVisibility({ x: 60, z: 60 }); e.updatePropVisibility({ x: 0, z: 0 });
  check('gameplay-hidden props stay hidden after streaming', hiddenByGame.visible === false); hiddenByGame.visible = true;
  const remote = props.find(culled); remote.visible = true; e.updatePropVisibility({ x: 0, z: 0 });
  check('props revealed by a stage change stay culled out of range', remote.visible === false);
  let before = props.filter((o) => !culled(o)).length, peak = 0;
  for (let x = 0; x <= 40; x += 2) {
    const known = new Set(props.filter((o) => !culled(o)));
    s.updateProps({ x, z: 0 }, 38);
    peak = Math.max(peak, props.filter((o) => !culled(o) && !known.has(o)).length);
  }
  check('walking activates at most six props per frame', peak > 0 && peak <= 6, { peak, before });
  const evicted = s.stats.evicted; s.updateProps({ x: 40, z: 0 }, 38, performance.now() + 60000);
  check('long-unused props release GPU buffers', s.stats.evicted > evicted, s.stats);
  s.updateProps({ x: 0, z: 0 }, 38); e.render();
  check('evicted props draw again without GL errors', e.renderer.getContext().getError() === 0);

  const source = new THREE.SphereGeometry(1, 96, 64), lod = HiveWorldStreaming.simplify(source, 20);
  lod.computeBoundingBox();
  check('LOD keeps shape and removes most triangles', lod.index.count < source.index.count * 0.35 && lod.boundingBox.max.y > 0.9, lod.index.count / source.index.count);
  check('LOD has no degenerate or invalid data', [...lod.attributes.position.array, ...lod.attributes.normal.array].every(Number.isFinite));
  const mesh = new THREE.Mesh(source, new THREE.MeshBasicMaterial()); mesh.position.set(e.camera.position.x, 0, e.camera.position.z - 300);
  e.scene.add(mesh); mesh.updateMatrixWorld();
  for (let i = 0; i < 30 && mesh.geometry === source; i++) s.updateDetail(performance.now() + 1000 * (i + 1));
  check('distant heavy mesh switches to a LOD', mesh.geometry !== source);
  let released = false; source.addEventListener('dispose', () => { released = true; }); mesh.geometry.dispose();
  check('disposing the active LOD releases the original', released); e.scene.remove(mesh); s.lastDetail = -Infinity;

  a.setBiome('space'); a.phase = 0; a.phaseTime = 0; a.storm = 0.12; a.flash = 0; a.nextStrike = 0; a.update(0.1, { x: 0, z: 0 });
  check('no lightning in calm weather', a.flash === 0);
  let announced = ''; const listener = a.onWeather; a.onWeather = (label, phase) => { announced += phase; };
  a.phaseTime = 1e3; a.update(0.1); a.phaseTime = 1e3; a.update(0.1); a.onWeather = listener;
  check('weather announces build-up then storm', announced === 'buildstorm', announced);
  a.storm = 1; a.nextStrike = 0; a.update(0.1);
  check('storm produces lightning at least four seconds apart', a.flash > 0 && a.nextStrike >= 4, a.nextStrike);
  a.reducedMotion = true; a.nextStrike = 0; const drift = a.uniforms.drift.value.x; a.update(1);
  check('reduced motion stops flashes, drift and precipitation', a.flash === 0 && a.uniforms.drift.value.x === drift && !a.rain.visible);
  a.reducedMotion = false;

  e.reduceMotion = true; // Freezes animated lights, so pixel comparisons isolate one feature.
  start(4, 'colony'); e.snapCameraTarget(72, -40); e.setGraphicsQuality('high'); pixels();
  const full = pixels(), row = Math.floor(full.h * 0.5), right = (row * full.w + full.w - 12) * 4;
  check('exterior is rendered instead of a black void', full.d[right] + full.d[right + 1] + full.d[right + 2] > 30, [...full.d.slice(right, right + 3)]);
  const diagnostics = p.getDiagnostics();
  check('high profile runs indirect light and volumetrics', diagnostics.indirectLight && diagnostics.atmosphere.volumetric && diagnostics.passes === 12, diagnostics.passes);
  const samples = p.profile, stable = difference(full, pixels());
  p.profile = { ...samples, giSamples: 0 }; p.setSize(p.width, p.height); const flat = difference(full, pixels());
  p.profile = samples; p.setSize(p.width, p.height);
  check('indirect light changes the image', flat > stable + 0.05, { flat, stable });
  a.uniforms.hazeDensity.value = 0; const clear = difference(full, pixels()); a.uniforms.hazeDensity.value = 0.012;
  check('volumetric haze changes the image', clear > stable + 0.05, { clear, stable });
  e.camera.near = 0.025; e.camera.updateProjectionMatrix(); e.render();
  check('cinematic close-ups disable both effects', p.effectPasses === 0); e.camera.near = 0.1; e.camera.updateProjectionMatrix();

  const cycle = () => { for (const q of ['mobile', 'high', 'ultra']) { e.setGraphicsQuality(q); e.render(); } return e.renderer.info.memory.textures; };
  cycle(); const textures = cycle();
  check('quality changes do not leak textures', cycle() === textures, textures);
  check('no WebGL error', e.renderer.getContext().getError() === 0);
  return passed;
}'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:8082/')
    parser.add_argument('--chromium', default=shutil.which('chromium'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True, args=[
            '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 480, 'height': 300})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)

        def expose_station_map(route):
            source = (Path(__file__).resolve().parents[1] / 'src/game.js').read_text(encoding='utf-8')
            position = source.rfind('})();')
            assert position >= 0, 'Cannot expose the station map: script wrapper changed'
            route.fulfill(body=source[:position] + 'window.__qa = {stationMap};\n' + source[position:],
                          content_type='application/javascript')

        page.route('**/src/game.js*', expose_station_map)
        page.goto(args.url)
        page.wait_for_function('() => window.gameInstance?.isRunning', timeout=90000)
        passed = page.evaluate(CHECKS)
        browser.close()
    assert not errors, errors
    print(json.dumps(passed, ensure_ascii=False, indent=1))
    print(f'PASS: {len(passed)} sky, lighting, streaming and LOD checks')


if __name__ == '__main__':
    main()
