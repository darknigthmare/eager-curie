#!/usr/bin/env python3
"""Water, human scale, vehicles, navigation and Alien Base model contracts in Chromium.
Requires Python Playwright and Chromium. --shard I/N builds one share of the archive models."""
import argparse
import json
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

CHECKS = r'''async () => {
  const e = rendererEngine, g = gameInstance, passed = [], M = HiveArchiveModels, F = HiveModelFactory;
  const { stationMap, HumanAI } = window.__qa;
  const check = (name, ok, detail) => { if (!ok) throw Error(name + ': ' + JSON.stringify(detail)); passed.push(name); };
  await F.loadTextures(); await F.modelsReady;
  g.configureCampaign({ origin: 'colony' }); g.startCampaign(3); g.isSystemPaused = true;

  const w = e.water;
  check('water surfaces are registered', w.getDiagnostics().surfaces > 0, w.getDiagnostics());
  w.reducedMotion = false; w.drops.length = 0; w.disturb(0, 0, 1); w.update(0.1);
  check('a step makes a ripple', w.uniforms.rippleCount.value >= 1);
  w.reducedMotion = true; w.disturb(0, 0, 1); w.update(0.1);
  check('reduced motion removes ripples', w.getDiagnostics().ripples === 0); w.reducedMotion = false;

  const free = (x, z) => !stationMap.checkCollision(x, z, 0.4), route = (a, b) => {
    const path = stationMap.findPath(a.x, a.z, b.x, b.z, { padding: 0.4 }), end = path[path.length - 1];
    return { clear: path.every((point) => !stationMap.checkCollision(point.x, point.z, 0.3)), gap: end ? Math.hypot(end.x - b.x, end.z - b.z) : Infinity };
  };
  for (const vehicle of stationMap.stationedVehicles) {
    check(`${vehicle.id} is modelled and blocks its centre`, vehicle.mesh && !free(vehicle.x, vehicle.z));
    let access = false;
    for (let i = 0; i < 24 && !access; i++) {
      const a = i / 24 * Math.PI * 2, spot = { x: vehicle.x + Math.cos(a) * vehicle.radius * 0.95, z: vehicle.z + Math.sin(a) * vehicle.radius * 0.95 };
      if (!free(spot.x, spot.z)) continue;
      const found = route({ x: 0, z: 0 }, spot); access = found.clear && found.gap < 2.5;
    }
    check(`${vehicle.id} can be reached for sabotage`, access);
  }

  const heights = {};
  for (const type of ['civilian', 'marine', 'uscm_combat_medic', 'weyland_containment_squad', 'working_joe']) {
    const actor = new HumanAI('qa', type, 0, 0); actor.createMesh?.(); actor.mesh.updateMatrixWorld(true);
    const body = actor.mesh.getObjectByName('human_body'), box = new THREE.Box3().setFromObject(body);
    heights[type] = +(box.max.y - box.min.y).toFixed(2);
    if (type !== 'working_joe') check(`${type} knows whether it fights`, actor.isCombatant() === (type !== 'civilian'));
    e.scene.remove(actor.mesh); F.disposeModel(actor.mesh);
  }
  check('people stand between 1.7 and 2.1 m', Object.values(heights).every((h) => h > 1.7 && h < 2.1), heights);
  const medic = F.createHuman('uscm_combat_medic'), names = []; medic.traverse((o) => names.push(o.name));
  check('roles without a scan wear the scanned body and their own gear', medic.userData.hiveImportedModel && names.includes('gear_trauma-kit')); F.disposeModel(medic);
  const runner = F.createAdult('warrior'), joints = runner.userData.joints || runner.userData.animationJoints || {};
  check('adult legs bend at the knee', JSON.stringify(Object.keys(joints)).includes('Knee'), Object.keys(joints)); F.disposeModel(runner);

  const snapshot = await (await fetch('data/alien-base.snapshot.v2.json')).json(), missing = [], faulty = [];
  const records = [...snapshot.records, ...['castes', 'enemies', 'bosses', 'equipment'].flatMap((key) => snapshot.projectIntake[key] || [])];
  const textual = new Set(['character', 'faction', 'place']), shard = window.__shard;
  let built = 0;
  records.forEach((record, index) => {
    if (textual.has(record.kind)) return;
    const id = [record.entityId, record.id].find((value) => value && M.has(value));
    if (!id) { missing.push(record.id); return; }
    if (index % shard.count !== shard.index) return;
    const model = M.create(id); model.updateMatrixWorld(true);
    let meshes = 0, finite = true;
    model.traverse((o) => { if (o.isMesh) { meshes++; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) finite = finite && Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)); } });
    const size = model.userData.size, bounds = new THREE.Box3().setFromObject(model);
    if (!meshes || !finite || model.userData.certified !== false || !size.every((v) => v > 0.005 && v < 80) || Math.abs(bounds.min.y) > 0.02) faulty.push([id, meshes, finite, size, bounds.min.y]);
    model.userData.dispose(); built++;
  });
  check('every physical Alien Base record has a model', !missing.length, missing);
  check(`${built} archive models are finite, grounded and never certified`, built > 0 && !faulty.length, faulty);

  document.getElementById('btn-open-alien-base-menu').click();
  for (let i = 0; i < 100 && !document.querySelector('.ab-record'); i++) await new Promise((done) => setTimeout(done, 100));
  const buttons = [...document.querySelectorAll('.ab-record')]; buttons[2].click(); buttons[5].click(); buttons[9].click();
  const canvas = document.getElementById('alien-base-model'), gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  check('archives reuse one preview and say it is not certified', document.querySelectorAll('canvas.ab-model').length === 1 && /NON CERTIFIÉE/.test(document.querySelector('.ab-figure').textContent));
  document.getElementById('btn-close-alien-base').click();
  check('closing the archives frees the WebGL context', gl.isContextLost());
  e.render(); check('no WebGL error in the game', e.renderer.getContext().getError() === 0);
  return passed;
}'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:8082/')
    parser.add_argument('--chromium', default=shutil.which('chromium'))
    parser.add_argument('--shard', default='0/1')
    args = parser.parse_args()
    index, count = map(int, args.shard.split('/'))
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
            assert position >= 0, 'Cannot expose the internals: script wrapper changed'
            route.fulfill(body=source[:position] + 'window.__qa = {stationMap, HumanAI};\n' + source[position:],
                          content_type='application/javascript')

        page.route('**/src/game.js*', expose_station_map)
        page.goto(args.url)
        page.wait_for_function('() => window.gameInstance?.isRunning', timeout=90000)
        page.evaluate('shard => { window.__shard = shard; }', {'index': index, 'count': count})
        passed = page.evaluate(CHECKS)
        browser.close()
    assert not errors, errors
    print(json.dumps(passed, ensure_ascii=False, indent=1))
    print(f'PASS: {len(passed)} water, scale, navigation and archive checks')


if __name__ == '__main__':
    main()
