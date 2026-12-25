/* HIVE ASCENSION — prop streaming, automatic levels of detail and GPU eviction.
 * Decides what is drawn from projected size, so large props stay visible further away
 * than small ones. Gameplay visibility is saved and restored, never overwritten.
 */
(() => {
  'use strict';

  const MAX_ACTIVATIONS = 6;      // Props revealed per frame: spreads upload/compile cost.
  const TELEPORT = 18;            // Focus jumps beyond this are filled in one frame.
  const EVICT_AFTER = 20;         // Seconds out of range before GPU buffers are released.
  const LOD_MIN_TRIANGLES = 2500; // Below this, a simplified copy is not worth its memory.
  const LOD_LEVELS = Object.freeze([{ pixels: 70, grid: 40 }, { pixels: 26, grid: 20 }]);
  const MIN_PIXELS = 1.6;

  const triangleCount = (geometry) => (geometry.index ? geometry.index.count : geometry.attributes.position?.count || 0) / 3;

  /* Vertex clustering. Vertices merge only when they share a grid cell and facing
   * direction, which keeps hard edges and both sides of thin plates. */
  function simplify(source, grid) {
    const position = source.attributes.position, normal = source.attributes.normal;
    if (!source.boundingBox) source.computeBoundingBox();
    const { min, max } = source.boundingBox;
    const cell = Math.max(max.x - min.x, max.y - min.y, max.z - min.z) / grid || 1;
    const clusters = new Map(), remap = new Uint32Array(position.count), kept = [], sums = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      let facing = 0;
      if (normal) {
        const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        facing = ax >= ay && ax >= az ? (nx > 0 ? 0 : 1) : ay >= az ? (ny > 0 ? 2 : 3) : (nz > 0 ? 4 : 5);
      }
      const key = ((Math.floor((x - min.x) / cell) * 128 + Math.floor((y - min.y) / cell)) * 128 + Math.floor((z - min.z) / cell)) * 6 + facing;
      let id = clusters.get(key);
      if (id === undefined) { id = kept.length; clusters.set(key, id); kept.push(i); sums.push([0, 0, 0, 0]); }
      const sum = sums[id];
      sum[0] += x; sum[1] += y; sum[2] += z; sum[3]++;
      remap[i] = id;
    }
    const indices = [], count = source.index ? source.index.count : position.count;
    const at = (i) => remap[source.index ? source.index.getX(i) : i];
    for (let i = 0; i < count; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      if (a !== b && b !== c && a !== c) indices.push(a, b, c);
    }
    const result = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) {
      const size = attribute.itemSize, array = new Float32Array(kept.length * size);
      const read = ['getX', 'getY', 'getZ', 'getW'];
      kept.forEach((from, to) => {
        for (let k = 0; k < size; k++) {
          array[to * size + k] = name === 'position' ? sums[to][k] / sums[to][3] : attribute[read[k]](from) * (attribute.normalized ? 1 / 255 : 1);
        }
      });
      result.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    result.setIndex(indices);
    return result;
  }

  const canSimplify = (mesh) => {
    const geometry = mesh.geometry;
    return mesh.isMesh && !mesh.isSkinnedMesh && !mesh.isInstancedMesh && !Array.isArray(mesh.material) &&
      geometry.isBufferGeometry && geometry.groups.length === 0 && !Object.keys(geometry.morphAttributes).length &&
      !Object.values(geometry.attributes).some((attribute) => attribute.isInterleavedBufferAttribute || attribute.normalized) &&
      triangleCount(geometry) >= LOD_MIN_TRIANGLES;
  };

  class WorldStreaming {
    constructor({ scene, propsGroup, camera, renderer }) {
      Object.assign(this, { scene, propsGroup, camera, renderer });
      this.lods = new WeakMap(); // Original geometry -> its level chain.
      // Kept outside userData, which Object3D.clone() serializes to JSON.
      this.states = new WeakMap(); // Mesh -> { source, level, tiny, mask }.
      this.focus = null;
      this.lastDetail = -Infinity;
      this.stats = { visible: 0, pending: 0, evicted: 0, culledMeshes: 0, lodMeshes: 0, savedTriangles: 0 };
      this.center = new THREE.Vector3();
    }

    state(mesh) {
      let state = this.states.get(mesh);
      if (!state) this.states.set(mesh, state = { source: null, level: -1, tiny: false, mask: 1 });
      return state;
    }

    reach(prop) {
      if (prop.userData.hiveReach === undefined) {
        const size = new THREE.Box3().setFromObject(prop).getSize(this.center);
        prop.userData.hiveReach = prop.children.length || prop.geometry ? Math.hypot(size.x, size.z) / 2 || 0 : 0;
        // Station-long overhead beams would cross every view: keep their original centre rule.
        if (prop.userData.hiveReach > 40) prop.userData.hiveReach = 0;
      }
      return prop.userData.hiveReach;
    }

    updateProps(target, radius, now = performance.now()) {
      const jumped = !this.focus || Math.hypot(target.x - this.focus.x, target.z - this.focus.z) > TELEPORT;
      this.focus = { x: target.x, z: target.z };
      let budget = jumped ? Infinity : MAX_ACTIVATIONS, visible = 0;
      const waiting = [];
      for (const prop of this.propsGroup.children) {
        if (prop.userData.decorativeOnly) continue; // Architecture streams by cell in station-detail.
        const data = prop.userData, culled = !!data.hiveDistanceCulled;
        const distance = Math.hypot(prop.position.x - target.x, prop.position.z - target.z);
        const reach = this.reach(prop);
        // Hysteresis prevents flicker for a player pacing on the boundary.
        const limit = Math.min(radius * 1.7, radius + Math.max(0, reach - 1.5) * 4) + (culled ? 0 : 3);
        if (distance - reach <= limit) {
          if (culled) waiting.push([distance, prop]);
          else visible++;
        } else if (!culled) {
          data.hiveGameplayVisible = prop.visible;
          data.hiveDistanceCulled = true;
          data.hiveCulledAt = now;
          data.hiveResident = true;
          prop.visible = false;
        } else {
          // Stage changes may reveal props while they are out of range: hide them again.
          prop.visible = false;
          if (data.hiveResident && now - data.hiveCulledAt > EVICT_AFTER * 1000) this.evict(prop);
        }
      }
      waiting.sort((a, b) => a[0] - b[0]);
      for (const [, prop] of waiting) {
        if (budget-- <= 0) break;
        prop.visible = prop.userData.hiveGameplayVisible !== false;
        prop.userData.hiveDistanceCulled = false;
        visible++;
      }
      this.stats.visible = visible;
      this.stats.pending = Math.max(0, waiting.length - (jumped ? Infinity : MAX_ACTIVATIONS));
    }

    // Three.js uploads a disposed geometry again on its next draw, so this only frees VRAM.
    evict(prop) {
      prop.userData.hiveResident = false;
      prop.traverse((child) => {
        if (!child.isMesh) return;
        const state = this.state(child);
        if (state.source) child.geometry = state.source;
        state.source = null;
        state.level = -1;
        child.geometry.dispose();
      });
      this.stats.evicted++;
    }

    // Projected radius in CSS pixels.
    pixels(mesh, geometry) {
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const sphere = geometry.boundingSphere, m = mesh.matrixWorld;
      this.center.copy(sphere.center).applyMatrix4(m);
      const distance = Math.max(0.1, this.center.distanceTo(this.camera.position));
      return sphere.radius * m.getMaxScaleOnAxis() * this.scale / distance;
    }

    updateDetail(now = performance.now()) {
      if (now - this.lastDetail < 200) return;
      this.lastDetail = now;
      this.scale = this.camera.projectionMatrix.elements[5] * window.innerHeight / 2;
      this.buildBudget = 2;
      Object.assign(this.stats, { culledMeshes: 0, lodMeshes: 0, savedTriangles: 0 });
      for (const root of this.scene.children) {
        if (root === this.propsGroup || !root.visible) continue;
        root.traverseVisible((object) => this.selectLevel(object));
      }
      for (const prop of this.propsGroup.children) {
        if (!prop.visible || prop.userData.decorativeOnly) continue;
        prop.traverseVisible((object) => {
          if (!object.isMesh || object.isInstancedMesh) return;
          const state = this.state(object);
          const hidden = this.pixels(object, state.source || object.geometry) < MIN_PIXELS;
          if (hidden !== state.tiny) {
            // Layers, unlike .visible, are not used by gameplay code.
            if (hidden) state.mask = object.layers.mask;
            object.layers.mask = hidden ? 0 : state.mask;
            state.tiny = hidden;
          }
          if (hidden) this.stats.culledMeshes++;
          else this.selectLevel(object);
        });
      }
    }

    selectLevel(mesh) {
      if (!mesh.isMesh) return;
      const known = this.states.get(mesh);
      const source = known?.source || mesh.geometry;
      if (!known?.source && !this.lods.has(source) && !canSimplify(mesh)) return;
      const state = known || this.state(mesh);
      const size = this.pixels(mesh, source);
      let level = -1;
      // 15 % hysteresis around the level currently shown.
      LOD_LEVELS.forEach((entry, index) => { if (size < entry.pixels * (state.level >= index ? 1.15 : 1)) level = index; });
      const geometry = level < 0 ? source : this.level(source, level);
      if (!geometry) return; // Generation is spread over several updates.
      state.level = level;
      state.source = geometry === source ? null : source;
      if (mesh.geometry !== geometry) mesh.geometry = geometry;
      if (level >= 0) {
        this.stats.lodMeshes++;
        this.stats.savedTriangles += triangleCount(source) - triangleCount(geometry);
      }
    }

    level(source, index) {
      let chain = this.lods.get(source);
      if (!chain) {
        chain = [];
        this.lods.set(source, chain);
      }
      if (!chain[index]) {
        if (this.buildBudget-- <= 0) return null;
        const lod = chain[index] = simplify(source, LOD_LEVELS[index].grid);
        // Model disposal only sees the active geometry: keep both lifetimes linked.
        const release = (event) => {
          source.removeEventListener('dispose', release);
          lod.removeEventListener('dispose', release);
          chain[index] = null;
          (event.target === source ? lod : source).dispose();
        };
        source.addEventListener('dispose', release);
        lod.addEventListener('dispose', release);
      }
      return chain[index];
    }
  }

  window.HiveWorldStreaming = Object.freeze({
    simplify, levels: LOD_LEVELS,
    create(options) { return new WorldStreaming(options); }
  });
})();
