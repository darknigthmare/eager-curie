/*
 * HIVE ASCENSION — 3D models for the Alien Base registry.
 * Procedural interpretations in metres (+Z forward, y = 0 ground). They illustrate
 * an identity; none is certified 1:1 and none carries gameplay statistics.
 */
(function exposeArchiveModels(global) {
  'use strict';

  const PAINT = {
    olive: 0x5b6647, sand: 0xa38d63, white: 0xd5dad8, grey: 0x77828a, navy: 0x34465a, yellow: 0xd9a21b,
    orange: 0xc9641d, red: 0x9f2f28, black: 0x24292e, teal: 0x3f6e70, green: 0x4a6b4d, brown: 0x6a4a32,
    bronze: 0x8d7345, steel: 0xaab3b8, bone: 0xcfc3a4
  };

  // -------------------------------------------------------------------------
  // KIT: small vocabulary shared by every family
  // -------------------------------------------------------------------------
  function kit(F) {
    const T = global.THREE, root = new T.Group(), cache = new Map();
    const v = (x, y, z) => new T.Vector3(x, y, z);
    const k = {
      T, F, root, v,
      mat(name) {
        if (cache.has(name)) return cache.get(name);
        const glow = { glowGreen: 'emissiveGreen', glowAmber: 'emissiveAmber', glowRed: 'emissiveRed' }[name];
        let m;
        if (glow) m = F._material(glow, { emissiveIntensity: 0.62 });
        else if (name === 'glowBlue') m = F._material('emissiveGreen', { color: 0x0d3a55, emissive: 0x3fb8ff, emissiveIntensity: 0.7 });
        else if (name === 'glass') m = F._material('glass', { color: 0x14272e, roughness: 0.12, metalness: 0.3 });
        else if (name === 'rubber') m = F._material('fabric', { color: 0x202326, roughness: 0.95 });
        else if (name === 'cloth') m = F._material('fabric', { color: 0x5a5f46 });
        else if (name === 'skin') m = F._material('skin', { color: 0xc9c2b8 });
        else if (name === 'dark') m = F._material('darkMetal', { color: 0x4a5157 });
        else m = F._material('industrial', { color: PAINT[name] || PAINT.grey });
        cache.set(name, m);
        return m;
      },
      add(mesh, rx, ry, rz) {
        if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
        root.add(mesh);
        return mesh;
      },
      box: (m, w, h, d, x, y, z, rx, ry, rz) => k.add(F._box(k.mat(m), { x: w, y: h, z: d }, { x, y, z }, 'panel', true), rx, ry, rz),
      // axis: 'y' (default), 'x' or 'z'
      cyl(m, r, h, x, y, z, axis, r2) {
        const rot = axis === 'x' ? { z: Math.PI / 2 } : axis === 'z' ? { x: Math.PI / 2 } : null;
        return k.add(F._cylinder(k.mat(m), r2 === undefined ? r : r2, r, h, { x, y, z }, rot, 'cylinder', true));
      },
      seg: (m, a, b, r, r2) => k.add(F._segment(k.mat(m), v(...a), v(...b), r, r2, 'strut')),
      ell: (m, sx, sy, sz, x, y, z) => k.add(F._ellipsoid(k.mat(m), { x: sx, y: sy, z: sz }, { x, y, z }, 'shell', 24)),
      tube: (m, pts, r) => k.add(F._tube(k.mat(m), pts.map(p => v(...p)), r, 'hose', 28, 8)),
      ring: (m, r, t, x, y, z, rx, ry) => k.add(F._ring(k.mat(m), r, t, { x, y, z }, { x: rx || 0, y: ry || 0, z: 0 }, 'ring')),
      cone: (m, base, dir, r, len) => k.add(F._coneAlong(k.mat(m), v(...base), v(...dir), r, len, 'spike', 10)),
      // Extruded side profile: points are [z, y]. taper narrows the top, nose the front.
      prism(m, pts, width, o = {}) {
        const bevel = o.bevel === undefined ? Math.min(width * 0.12, 0.05) : o.bevel;
        const shape = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
        const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, width - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 2, curveSegments: 1 });
        g.rotateY(-Math.PI / 2);
        g.translate(width / 2 - bevel, 0, 0);
        const p = g.attributes.position, zs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
        const z0 = Math.min(...zs), z1 = Math.max(...zs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        for (let i = 0; i < p.count; i++) {
          const ty = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0 || 1)));
          const tz = Math.min(1, Math.max(0, (p.getZ(i) - z0) / (z1 - z0 || 1)));
          p.setX(i, p.getX(i) * (1 + ((o.taper || 1) - 1) * ty) * (1 + ((o.nose || 1) - 1) * tz * tz) + (o.x || 0));
        }
        g.computeVertexNormals();
        return k.add(F._mesh(g, k.mat(m), 'hull'));
      },
      // Flat blade or wing: outline in the XZ plane, thickness in Y (or upright with `up`).
      plate(m, pts, thick, x, y, z, rx, ry, rz) {
        const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: thick * 0.4, bevelEnabled: true, bevelThickness: thick * 0.3, bevelSize: thick * 0.45, bevelSegments: 1, curveSegments: 1 });
        g.translate(0, 0, -thick * 0.2);
        const mesh = F._mesh(g, k.mat(m), 'blade');
        mesh.position.set(x, y, z);
        return k.add(mesh, rx, ry, rz);
      },
      lathe(m, pts, x, y, z, rx, sx = 1, sz = 1) {
        // Faces point outward only when the profile turns counter-clockwise.
        let turn = 0;
        for (let i = 1; i < pts.length; i++) turn += pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1];
        const line = turn < 0 ? pts.slice().reverse() : pts;
        const mesh = F._mesh(new T.LatheGeometry(line.map(p => new T.Vector2(p[0], p[1])), 28), k.mat(m), 'shell');
        mesh.material.side = T.DoubleSide;
        mesh.position.set(x, y, z);
        mesh.scale.set(sx, 1, sz);
        return k.add(mesh, rx);
      },
      pair(fn) { fn(-1); fn(1); }
    };
    return k;
  }

  // -------------------------------------------------------------------------
  // VEHICLES
  // -------------------------------------------------------------------------
  function wheel(k, x, y, z, r, w) {
    const s = Math.sign(x) || 1;
    k.cyl('rubber', r, w, x, y, z, 'x');
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      k.box('rubber', w * 0.94, r * 0.09, r * 0.17, x, y + Math.cos(a) * r, z + Math.sin(a) * r, a, 0, 0);
    }
    k.cyl('dark', r * 0.58, w * 1.04, x, y, z, 'x');
    k.cyl('steel', r * 0.24, w * 1.2, x, y, z, 'x');
    for (let i = 0; i < 6; i++) k.cyl('steel', r * 0.05, w * 1.1, x + s * 0.005, y + Math.cos(i * 1.047) * r * 0.42, z + Math.sin(i * 1.047) * r * 0.42, 'x');
  }

  function track(k, x, z0, z1, h, w) {
    const r = h / 2, n = Math.max(4, Math.round((z1 - z0) / (h * 0.8)));
    k.prism('dark', [[z0, h * 0.62], [z0 + r * 0.9, 0.08], [z1 - r * 0.9, 0.08], [z1, h * 0.62], [z1 - r * 0.5, h * 0.94], [z0 + r * 0.5, h * 0.94]], w * 0.72, { x });
    for (let i = 0; i <= n; i++) k.cyl('grey', r * 0.62, w * 0.86, x, r * 0.8, z0 + r + (z1 - z0 - h) * i / n, 'x');
    const path = [[z0 + r * 0.9, 0.04], [z1 - r * 0.9, 0.04], [z1, h * 0.62], [z1 - r * 0.5, h], [z0 + r * 0.5, h], [z0, h * 0.62]];
    path.forEach((a, i) => {
      const b = path[(i + 1) % path.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(len / 0.24));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        k.box('rubber', w, 0.07, 0.19, x, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0);
      }
    });
  }

  function turret(k, m, y, z, o = {}) {
    const s = o.size || 1, n = o.barrels || 1, len = o.len || 2.2;
    k.cyl('dark', 0.72 * s, 0.14, 0, y, z);
    k.prism(m, [[-0.95 * s, 0], [0.85 * s, 0], [1.05 * s, 0.22 * s], [0.55 * s, 0.62 * s], [-0.8 * s, 0.62 * s], [-1.05 * s, 0.3 * s]].map(p => [p[0] + z, p[1] + y + 0.06]), 1.45 * s, { taper: 0.72 });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.32 * s, by = y + 0.36 * s;
      k.seg('dark', [x, by, z + 0.7 * s], [x, by, z + 0.7 * s + len], (o.bore || 0.055) * 1.5, o.bore || 0.055);
      k.cyl('dark', (o.bore || 0.055) * 1.9, 0.22, x, by, z + 0.7 * s + len, 'z');
    }
    k.cyl('grey', 0.24 * s, 0.1, -0.32 * s, y + 0.72 * s, z - 0.3 * s);
    k.box('glass', 0.2 * s, 0.14 * s, 0.1, 0.36 * s, y + 0.74 * s, z + 0.3 * s);
  }

  function lights(k, w, y, z) {
    k.pair(s => { k.cyl('dark', 0.13, 0.1, s * w, y, z, 'z'); k.cyl('glowAmber', 0.095, 0.12, s * w, y, z, 'z'); });
  }

  // Hull silhouettes, as [z, y] fractions of length and height.
  const HULLS = {
    apc: [[-0.5, 0.16], [-0.44, 0], [0.4, 0], [0.5, 0.2], [0.47, 0.42], [0.22, 0.86], [-0.3, 1], [-0.5, 0.82]],
    tank: [[-0.5, 0.3], [-0.42, 0], [0.38, 0], [0.5, 0.38], [0.2, 0.92], [-0.44, 1], [-0.5, 0.8]],
    truck: [[-0.5, 0.1], [-0.48, 0], [0.42, 0], [0.5, 0.2], [0.49, 0.52], [0.36, 0.98], [0.12, 1], [0.1, 0.36], [-0.5, 0.36]],
    bus: [[-0.5, 0.08], [-0.46, 0], [0.45, 0], [0.5, 0.14], [0.47, 0.55], [0.38, 0.97], [-0.46, 1], [-0.5, 0.9]],
    rover: [[-0.5, 0.3], [-0.4, 0.05], [0.4, 0.05], [0.5, 0.3], [0.42, 0.5], [0.24, 0.58], [0.06, 1], [-0.3, 1], [-0.46, 0.6]]
  };

  function ground(k, o) {
    const { L, W, H, paint } = o, r = o.r || 0.6, base = o.tracks ? 0.62 : r * 0.95;
    k.prism(paint, HULLS[o.hull || 'apc'].map(p => [p[0] * L, base + p[1] * (H - base)]), W * (o.tracks ? 0.68 : 0.86), { taper: o.taper || 0.8, bevel: 0.05 });
    if (o.tracks) k.pair(s => {
      track(k, s * W * 0.41, -L * 0.48, L * 0.48, 1.05, W * 0.18);
      k.box(paint, W * 0.2, 0.06, L * 0.96, s * W * 0.4, 1.2, 0);
    });
    else (o.axles || [-0.32, 0.32]).forEach(z => k.pair(s => {
      wheel(k, s * (W * 0.5 - r * 0.3), r, z * L, r, r * 0.62);
      k.seg('dark', [0, r, z * L], [s * W * 0.4, r, z * L], 0.09);
      if (o.guards !== false) k.prism(paint, [[-r * 1.15, r * 1.25], [r * 1.15, r * 1.25], [r * 0.7, r * 2.12], [-r * 0.7, r * 2.12]].map(p => [p[0] + z * L, p[1]]), r * 0.7, { x: s * (W * 0.5 - r * 0.36) });
    }));
    const hull = HULLS[o.hull || 'apc'], front = hull.reduce((a, b) => (b[0] > a[0] ? b : a));
    lights(k, W * 0.27, base + (front[1] + 0.05) * (H - base), L * 0.5 + 0.02);
    // Windscreen follows the slope between the two highest front points.
    if (o.windows !== false) {
      const a = hull[o.hull === 'rover' ? 5 : 4], b = hull[o.hull === 'rover' ? 6 : 5];
      const ay = base + a[1] * (H - base), by = base + b[1] * (H - base), az = a[0] * L, bz = b[0] * L;
      const n = Math.atan2(by - ay, az - bz), t = 0.62;
      k.box('glass', W * 0.5, Math.hypot(by - ay, az - bz) * (o.slit || 0.5), 0.05, 0, ay + (by - ay) * t + 0.03, az + (bz - az) * t + 0.04, n - Math.PI / 2, 0, 0);
    }
    k.pair(s => {
      for (let i = 0; i < (o.panels || 3); i++) k.box('dark', 0.05, (H - base) * 0.26, L * 0.13, s * W * (o.tracks ? 0.33 : 0.4), base + (H - base) * 0.44, L * (-0.3 + i * 0.2), 0, 0, s * 0.07);
      k.cyl('dark', 0.075, 0.8, s * W * 0.27, H + 0.02, -L * 0.42);
    });
    k.box('dark', W * 0.42, 0.05, L * 0.16, 0, H - 0.02, -L * 0.3);
    k.seg('dark', [W * 0.28, H - 0.1, -L * 0.36], [W * 0.3, H + 1.1, -L * 0.42], 0.018, 0.006);
    o.extra?.(k, o, base);
  }

  function drill(k, y, z, r, len) {
    k.cyl('dark', r * 1.05, 0.4, 0, y, z, 'z');
    k.cone('steel', [0, y, z + 0.1], [0, 0, 1], r, len);
    for (let i = 0; i < 26; i++) {
      const t = i / 26, a = i * 0.72, q = r * (1 - t) + 0.02;
      k.cone('dark', [Math.cos(a) * q * 0.88, y + Math.sin(a) * q * 0.88, z + 0.1 + t * len], [Math.cos(a), Math.sin(a), 0.7], 0.07 * (1.2 - t), 0.2);
    }
  }

  function cargoBox(k, m, w, h, d, y, z) {
    k.box(m, w, h, d, 0, y + h / 2, z);
    const n = Math.max(3, Math.round(d / 0.7));
    for (let i = 0; i <= n; i++) k.pair(s => k.box('dark', 0.06, h * 0.94, 0.08, s * w / 2, y + h / 2, z - d * 0.48 + d * 0.96 * i / n));
  }

  function flyer(k, o) {
    const { L, W, H, paint } = o, y0 = o.gear === false ? 0.3 : 1.05;
    const side = o.side || [[-0.5, 0.5], [-0.42, 0.12], [0.2, 0], [0.42, 0.14], [0.5, 0.36], [0.38, 0.66], [0.2, 0.96], [-0.3, 1], [-0.5, 0.78]];
    k.prism(paint, side.map(p => [p[0] * L, y0 + p[1] * H]), W, { taper: 0.66, nose: o.nose || 0.42, bevel: 0.08 });
    k.box('glass', W * 0.44, H * 0.34, 0.07, 0, y0 + H * 0.68, L * 0.36, -0.75, 0, 0);
    k.pair(s => k.box('glass', 0.05, H * 0.2, L * 0.09, s * W * 0.3, y0 + H * 0.7, L * 0.27, 0, -s * 0.2, s * 0.25));
    const span = o.span || W * 1.4, wz = (o.wingZ || -0.06) * L, chord = (o.chord || 0.3) * L, sweep = (o.sweep || 0.12) * L;
    k.pair(s => {
      k.plate(paint, [[0, chord / 2], [s * span, chord * 0.12 - sweep], [s * span, -chord * 0.28 - sweep], [0, -chord / 2]], 0.16, s * W * 0.36, y0 + H * (o.wingY || 0.62), wz, Math.PI / 2, 0, 0);
      const ex = s * (W * 0.4 + span * (o.engineAt || 0.42)), er = o.engineR || H * 0.24, ez = wz - sweep * 0.4;
      for (let i = 0; i < (o.engines || 1); i++) {
        const x = ex + s * i * er * 2.2, y = y0 + H * (o.wingY || 0.62) + (o.engineUp || 0) * er;
        k.lathe(paint, [[er * 0.8, -er * 2.6], [er, -er * 1.6], [er * 1.05, er * 1.2], [er * 0.82, er * 2.2], [er * 0.68, er * 2.2]], x, y, ez, Math.PI / 2);
        k.cyl('dark', er * 0.7, er * 0.5, x, y, ez + er * 1.95, 'z');
        k.cyl('glowBlue', er * 0.6, 0.06, x, y, ez - er * 2.5, 'z');
      }
      if (o.pods) {
        const px = s * (W * 0.4 + span * 0.88);
        k.box(o.podPaint || 'dark', 0.5, 0.5, 1.4, px, y0 + H * 0.5, wz - sweep);
        for (let i = 0; i < 6; i++) k.cyl('red', 0.07, 1.6, px + ((i % 3) - 1) * 0.15, y0 + H * 0.5 + (i < 3 ? 0.11 : -0.11), wz - sweep + 0.05, 'z');
      }
      if (o.tail !== false) {
        const tz = -L * 0.5;
        if (o.boom) k.seg(paint, [s * W * 0.32, y0 + H * 0.72, tz + L * 0.1], [s * W * 0.5, y0 + H * 0.86, tz - L * o.boom], 0.22, 0.13);
        const fz = o.boom ? tz - L * o.boom : tz + L * 0.08;
        k.plate(paint, [[0.6, 0], [-0.7, 0], [-1, H * 0.62], [-0.45, H * 0.66]], 0.11, s * W * (o.boom ? 0.5 : 0.36), y0 + H * 0.84, fz, 0, Math.PI / 2 * -1, s * -0.22);
      }
      if (o.gear !== false) {
        k.seg('dark', [s * W * 0.32, y0 + 0.3, -L * 0.22], [s * W * 0.48, 0.3, -L * 0.24], 0.1, 0.07);
        wheel(k, s * W * 0.5, 0.3, -L * 0.24, 0.3, 0.24);
      }
      k.cyl('dark', er * 0.35, 0.5, s * W * 0.28, y0 + 0.02, L * 0.05);
    });
    if (o.gear !== false) { k.seg('dark', [0, y0 + 0.3, L * 0.3], [0, 0.3, L * 0.33], 0.1, 0.07); wheel(k, 0, 0.3, L * 0.33, 0.3, 0.22); }
    if (o.gun) { k.cyl('dark', 0.28, 0.3, 0, y0 + H * 0.08, L * 0.36); k.pair(s => k.seg('dark', [s * 0.09, y0 - 0.02, L * 0.36], [s * 0.09, y0 - 0.06, L * 0.36 + 1.3], 0.05, 0.04)); }
    k.box('dark', W * 0.5, H * 0.5, 0.08, 0, y0 + H * 0.45, -L * 0.49);
    o.extra?.(k, o, y0);
  }

  function railCar(k, o) {
    const { L, W, H, paint } = o, y0 = 0.7;
    k.prism(paint, [[-0.5, 0.12], [-0.47, 0], [0.47, 0], [0.5, 0.12], [0.5 - (o.point || 0.02), 0.7], [0.43, 1], [-0.43, 1], [-0.5 + (o.point || 0.02), 0.7]].map(p => [p[0] * L, y0 + p[1] * H]), W, { taper: 0.88, bevel: 0.07 });
    const n = Math.round(L / 1.6);
    k.pair(s => {
      for (let i = 0; i < n; i++) k.box(i % 3 === 1 ? 'dark' : 'glass', 0.06, H * (i % 3 === 1 ? 0.72 : 0.32), 1.05, s * W * 0.475, y0 + H * (i % 3 === 1 ? 0.42 : 0.6), L * (-0.42 + 0.84 * i / (n - 1)), 0, 0, s * 0.05);
      k.box('yellow', 0.05, 0.09, L * 0.92, s * W * 0.5, y0 + H * 0.2, 0);
      k.box('dark', 0.18, 0.2, L * 1.1, s * W * 0.34, 0.1, 0);
      [-0.32, 0.32].forEach(z => o.maglev ? k.box('glowBlue', 0.34, 0.1, L * 0.24, s * W * 0.34, 0.32, z * L) : [-0.6, 0.6].forEach(d => k.cyl('steel', 0.34, 0.14, s * W * 0.34, 0.46, z * L + d, 'x')));
    });
    k.box('dark', W * 0.6, 0.4, L * 0.8, 0, 0.62, 0);
    [-1, 1].forEach(s => k.box('glass', W * 0.66, H * 0.34, 0.06, 0, y0 + H * 0.62, s * (L * 0.5 - 0.02), s * 0.1, 0, 0));
    lights(k, W * 0.32, y0 + H * 0.24, L * 0.5 + 0.05);
    for (let i = 0; i < 3; i++) k.box('grey', W * 0.5, 0.22, L * 0.16, 0, y0 + H + 0.08, L * (-0.28 + i * 0.28));
  }

  function boat(k, o) {
    const { L, W, paint } = o, lift = o.foil ? 1.5 : 0;
    k.prism(paint, [[-0.5, 0.95], [-0.48, 0.1], [0.24, 0], [0.42, 0.45], [0.5, 1.25], [0.2, 1.05]].map(p => [p[0] * L, lift + p[1]]), W, { nose: 0.08, bevel: 0.06 });
    k.prism('white', [[-0.24, 0], [0.16, 0], [0.06, 1.35], [-0.2, 1.45]].map(p => [p[0] * L, lift + 0.98 + p[1]]), W * 0.62, { taper: 0.82 });
    k.box('glass', W * 0.5, 0.62, 0.06, 0, lift + 1.75, L * 0.115, -0.42 * (L / 8), 0, 0);
    k.pair(s => {
      k.box('glass', 0.05, 0.45, L * 0.2, s * W * 0.292, lift + 1.75, -L * 0.05);
      k.cyl('dark', 0.26, 1.1, s * W * 0.22, lift + 0.6, -L * 0.5, 'z');
      k.tube('steel', [[s * W * 0.44, lift + 1.35, -L * 0.45], [s * W * 0.44, lift + 1.5, 0], [s * W * 0.2, lift + 1.75, L * 0.4]], 0.03);
      if (o.foil) [-0.3, 0.26].forEach(z => {
        k.seg('steel', [s * W * 0.34, lift + 0.4, z * L], [s * W * 0.5, 0.25, z * L], 0.09, 0.06);
        k.plate('steel', [[0, 0.35], [s * W * 0.32, 0.12], [s * W * 0.32, -0.15], [0, -0.3]], 0.08, s * W * 0.36, 0.22, z * L, Math.PI / 2);
      });
    });
    k.seg('dark', [0, lift + 2.3, -L * 0.12], [0, lift + 3.5, -L * 0.14], 0.05, 0.03);
    k.box('white', 0.9, 0.12, 0.16, 0, lift + 3.1, -L * 0.13);
    if (o.gun) { k.cyl('dark', 0.35, 0.3, 0, lift + 1.3, L * 0.28); k.pair(s => k.seg('dark', [s * 0.12, lift + 1.62, L * 0.26], [s * 0.12, lift + 1.7, L * 0.26 + 1.5], 0.06, 0.04)); k.box('grey', 0.6, 0.36, 0.5, 0, lift + 1.6, L * 0.26); }
  }

  function pod(k, o) {
    const { R, L, paint } = o, y = R + (o.legs ? 0.8 : 0.35);
    k.lathe(paint, [[0.01, -L / 2], [R * 0.6, -L / 2], [R * 0.94, -L * 0.36], [R, 0], [R * 0.92, L * 0.3], [R * 0.6, L * 0.45], [0.01, L / 2]], 0, y, 0, Math.PI / 2);
    [-0.26, 0, 0.26].forEach(z => k.ring('dark', R * 1.0, 0.07, 0, y, z * L));
    k.pair(s => {
      for (let i = 0; i < (o.ports || 3); i++) { const z = L * (-0.2 + i * 0.4 / ((o.ports || 3) - 1)); k.cyl('steel', 0.27, 0.16, s * R * 0.97, y + 0.12, z, 'x'); k.cyl('glass', 0.2, 0.2, s * R * 0.97, y + 0.12, z, 'x'); }
      k.lathe('dark', [[0.12, 0], [0.2, 0.16], [0.34, 0.6]], s * R * 0.46, y, -L * 0.44, -Math.PI / 2);
      if (o.legs) [-0.24, 0.24].forEach(z => { k.seg('dark', [s * R * 0.7, y - R * 0.5, z * L], [s * R * 1.25, 0.08, z * L * 1.2], 0.09, 0.06); k.cyl('dark', 0.26, 0.1, s * R * 1.25, 0.05, z * L * 1.2); });
      if (o.thrusters) { k.cyl(paint, 0.34, 1.1, s * (R + 0.4), y, -L * 0.18, 'z'); k.cyl('dark', 0.27, 1.16, s * (R + 0.4), y, -L * 0.18, 'z'); k.seg('dark', [s * R * 0.8, y, -L * 0.18], [s * (R + 0.4), y, -L * 0.18], 0.1); }
      if (o.arms) { k.tube('dark', [[s * R * 0.6, y - R * 0.5, L * 0.36], [s * R * 0.9, y - R * 0.7, L * 0.52], [s * R * 0.4, y - R * 0.6, L * 0.68]], 0.08); k.pair(q => k.seg('steel', [s * R * 0.4, y - R * 0.6, L * 0.67], [s * R * 0.4 + q * 0.12, y - R * 0.6, L * 0.8], 0.035)); }
    });
    k.ell('glass', R * 0.52, R * 0.52, R * 0.4, 0, y + R * 0.1, L * 0.41);
    k.cyl('dark', R * 0.4, 0.2, 0, y + R, -L * 0.05); k.cyl('steel', R * 0.33, 0.26, 0, y + R, -L * 0.05);
  }

  function yautjaShip(k, o) {
    const { L, W } = o, y = 2.2;
    k.ell('bronze', W * 0.36, L * 0.085, L * 0.44, 0, y, 0);
    k.ell('dark', W * 0.2, L * 0.075, L * 0.3, 0, y + L * 0.05, -L * 0.06);
    k.ell('glass', W * 0.09, L * 0.035, L * 0.1, 0, y + L * 0.085, L * 0.2);
    for (let i = 0; i < 9; i++) { // Ribs follow the elliptical hull section.
      const z = -0.32 + i * 0.08, s = Math.sqrt(1 - (z / 0.44) ** 2) * 1.01, rib = k.ring('dark', 1, 0.09 / (W * 0.3), 0, y, z * L);
      rib.scale.set(W * 0.36 * s, L * 0.085 * s, W * 0.3);
    }
    k.pair(s => {
      k.plate('bronze', [[0, L * 0.3], [s * W * 0.34, L * (o.hook ? 0.42 : 0.1)], [s * W * 0.5, -L * 0.12], [s * W * 0.3, -L * 0.34], [0, -L * 0.2]], 0.34, s * W * 0.2, y, 0, Math.PI / 2, 0, s * 0.12);
      k.lathe('dark', [[0.3, -1], [0.6, 0], [0.72, 1.3], [0.5, 1.5]], s * W * 0.22, y, -L * 0.36, Math.PI / 2);
      k.cyl('glowRed', 0.4, 0.1, s * W * 0.22, y, -L * 0.36 - 1, 'z');
      for (let i = 0; i < 4; i++) k.cone('bone', [s * W * (0.24 + i * 0.05), y + 0.2, L * (0.1 - i * 0.09)], [s * 0.4, 0.7, -0.7], 0.12, 1.1);
      [-0.2, 0.22].forEach(z => k.seg('dark', [s * W * 0.2, y - 0.3, z * L], [s * W * 0.32, 0, z * L * 1.15], 0.17, 0.09));
    });
    k.prism('dark', [[0, 0], [-L * 0.2, 0], [-L * 0.3, L * 0.13], [-L * 0.22, L * 0.13]].map(p => [p[0] - L * 0.1, p[1] + y + L * 0.05]), 0.22);
  }

  const M577 = { L: 8.8, W: 3.6, H: 2.45, r: 0.82, axles: [-0.31, 0.31], hull: 'apc', slit: 0.28 };
  const loader = armour => k => {
    const body = k.F.createHuman('powerloader');
    k.root.add(body);
    armour?.(k);
  };

  const VEHICLES = {
    'ad-19d-bearcat-vtol-strikeship': k => flyer(k, { L: 11, W: 2.5, H: 1.9, paint: 'grey', span: 3.8, sweep: 0.2, engines: 1, pods: true, gun: true, engineAt: 0.3 }),
    'atmospheric-processor-elevator': k => {
      k.box('dark', 5, 0.35, 5, 0, 0.18, 0); k.box('yellow', 5.05, 0.08, 5.05, 0, 0.3, 0); k.box('grey', 5, 0.25, 5, 0, 3.6, 0);
      k.pair(s => { k.pair(q => { k.box('orange', 0.24, 3.4, 0.24, s * 2.3, 1.9, q * 2.3); k.cyl('steel', 0.42, 0.16, s * 2.3, 4.1, q * 1.1, 'x'); }); for (let i = 0; i < 9; i++) k.seg('steel', [s * 2.4, 0.4, -2 + i * 0.5], [s * 2.4, 3.4, -2 + i * 0.5], 0.03); [0.9, 1.4].forEach(y => k.seg('yellow', [s * 2.4, y, -2.3], [s * 2.4, y, 2.3], 0.045)); k.box('dark', 0.3, 6.4, 0.4, s * 2.85, 3.2, 0); });
      k.box('dark', 0.6, 1.1, 0.4, 1.7, 0.9, 2.1); k.box('glowGreen', 0.42, 0.22, 0.05, 1.7, 1.25, 2.32); k.box('glowAmber', 0.7, 0.1, 0.5, 0, 3.45, 0);
    },
    'audi-lunar-quattro': k => {
      k.prism('steel', [[-0.36, 0.34], [0.3, 0.34], [0.4, 0.46], [0.28, 0.54], [-0.36, 0.54]], 0.42); k.box('navy', 0.56, 0.025, 0.5, 0, 0.62, -0.05, -0.28, 0, 0);
      k.pair(s => [-0.32, 0.32].forEach(z => { wheel(k, s * 0.4, 0.17, z, 0.17, 0.12); k.seg('steel', [s * 0.2, 0.4, z * 0.5], [s * 0.36, 0.18, z], 0.02); }));
      k.seg('dark', [0, 0.52, 0.24], [0, 0.82, 0.3], 0.018); k.box('dark', 0.3, 0.09, 0.09, 0, 0.84, 0.31); k.pair(s => k.cyl('glass', 0.03, 0.1, s * 0.09, 0.84, 0.35, 'z'));
    },
    'ceto-patrol-boat': k => boat(k, { L: 11, W: 3.4, paint: 'grey', gun: true }),
    'colony-cargo-lifter': k => flyer(k, { L: 12, W: 3.4, H: 2.5, paint: 'yellow', span: 2.6, engines: 1, engineR: 0.85, sweep: 0.02, nose: 0.7, extra: c => cargoBox(c, 'orange', 2.8, 1.5, 5.2, 0.05, -0.8) }),
    'combat-power-loader': loader(k => { k.pair(s => { k.prism('olive', [[-0.5, 1.6], [0.6, 1.6], [0.75, 2.2], [0.3, 2.9], [-0.5, 2.9]], 0.14, { x: s * 0.85 }); k.box('dark', 0.4, 0.45, 0.9, s * 1.05, 3.05, -0.05); for (let i = 0; i < 4; i++) k.cyl('red', 0.07, 0.95, s * 1.05 + (i % 2 - 0.5) * 0.2, 3.05 + (i < 2 ? 0.11 : -0.11), 0, 'z'); }); k.seg('dark', [-1.15, 1.6, 0.5], [-1.15, 1.6, 1.9], 0.11, 0.07); k.box('olive', 1.2, 0.5, 0.12, 0, 1.55, 0.95, -0.2, 0, 0); }),
    'crucible-caravan-crawler': k => ground(k, { L: 11, W: 4, H: 3.7, tracks: true, paint: 'brown', hull: 'bus', extra: c => { cargoBox(c, 'sand', 2.5, 0.8, 4.4, 3.65, -1.8); c.pair(s => c.cyl('dark', 0.35, 2.4, s * 1.55, 2.5, -3.4, 'z')); } }),
    'daihotai-tractor-colony-tractor': k => ground(k, { L: 6.2, W: 3.2, H: 2.9, r: 0.85, axles: [-0.33, 0.02, 0.35], paint: 'yellow', hull: 'truck', slit: 0.7, extra: c => { cargoBox(c, 'grey', 2.1, 0.5, 2.8, 1.55, -1.5); c.pair(s => c.seg('dark', [s * 0.8, 1.1, 2.9], [s * 0.8, 0.7, 3.8], 0.09)); c.box('dark', 2.6, 0.7, 0.12, 0, 0.7, 3.85, 0.25, 0, 0); } }),
    'echo-9-recon-bike': k => {
      wheel(k, 0, 0.4, -0.75, 0.4, 0.24); wheel(k, 0, 0.4, 0.8, 0.4, 0.2);
      k.prism('olive', [[-0.75, 0.72], [-0.2, 0.45], [0.4, 0.5], [0.55, 0.95], [0.2, 1.08], [-0.15, 0.86], [-0.8, 0.92]], 0.34, { taper: 0.7 });
      k.box('rubber', 0.28, 0.1, 0.75, 0, 0.95, -0.4); k.pair(s => { k.seg('steel', [s * 0.12, 1.02, 0.5], [s * 0.12, 0.4, 0.8], 0.035); k.seg('dark', [0, 1.1, 0.42], [s * 0.4, 1.18, 0.28], 0.022); k.cyl('dark', 0.06, 0.7, s * 0.2, 0.42, -0.4, 'z'); k.box('olive', 0.18, 0.34, 0.5, s * 0.3, 0.72, -0.78); });
      k.cyl('glowAmber', 0.09, 0.08, 0, 0.98, 0.64, 'z'); k.seg('dark', [0.14, 0.9, 0.3], [0.14, 0.92, 1.1], 0.03);
    },
    'hyperdyne-synthetic-carrier': k => ground(k, { L: 8.6, W: 3.1, H: 3.3, r: 0.6, axles: [-0.34, -0.14, 0.34], paint: 'white', hull: 'truck', slit: 0.6, extra: c => { cargoBox(c, 'white', 2.7, 2.1, 4.7, 1.55, -1.8); c.pair(s => { for (let i = 0; i < 4; i++) c.box('glowBlue', 0.05, 1.3, 0.16, s * 1.37, 2.6, -3.6 + i * 1.18); }); } }),
    'ice-driller': k => ground(k, { L: 7.4, W: 3.6, H: 3, tracks: true, paint: 'orange', hull: 'tank', slit: 0.35, extra: c => drill(c, 1.55, 3.4, 0.95, 2.4) }),
    'lander-one-class-e-lander-type-drop-shuttle': k => flyer(k, { L: 17, W: 5, H: 3.4, paint: 'white', span: 2.2, engines: 2, engineR: 0.7, chord: 0.42, sweep: 0.05, nose: 0.6 }),
    'm22a3-jackson-tank': k => ground(k, { L: 7.6, W: 3.6, H: 1.9, tracks: true, paint: 'olive', hull: 'tank', windows: false, extra: c => turret(c, 'olive', 1.88, -0.4, { size: 1.5, len: 3.6, bore: 0.09 }) }),
    'm292-self-propelled-artillery': k => ground(k, { L: 8.6, W: 3.6, H: 1.8, tracks: true, paint: 'olive', hull: 'tank', slit: 0.3, extra: c => { c.box('olive', 2.6, 1.2, 2.6, 0, 2.3, -1.9); c.seg('dark', [0, 2.5, -1.4], [0, 4.4, 4.8], 0.19, 0.12); c.cyl('olive', 0.3, 1.4, 0, 2.95, 0.05, 'z').rotation.x = Math.PI / 2 - 0.3; c.pair(s => c.seg('steel', [s * 0.3, 2, -0.8], [s * 0.2, 3.3, 1.5], 0.08)); } }),
    'm40-ridgeway-heavy-tank': k => ground(k, { L: 9.6, W: 4.2, H: 2.2, tracks: true, paint: 'grey', hull: 'tank', windows: false, extra: c => { turret(c, 'grey', 2.18, -0.6, { size: 1.95, len: 4.4, barrels: 2, bore: 0.12 }); c.pair(s => c.box('grey', 0.22, 0.8, 7.4, s * 2.05, 1.05, 0)); } }),
    'm570-series-apc': k => ground(k, { L: 9.4, W: 3.5, H: 2.8, r: 0.7, axles: [-0.36, -0.12, 0.12, 0.36], paint: 'olive', hull: 'apc', slit: 0.3, extra: c => turret(c, 'olive', 2.72, -1, { size: 0.8, len: 1.6 }) }),
    'm577-armored-personnel-carrier': k => ground(k, { ...M577, paint: 'olive', extra: c => { turret(c, 'olive', 2.42, -2.5, { size: 1.05, barrels: 2, len: 2, bore: 0.07 }); c.cyl('dark', 0.3, 0.3, 0, 1.45, 3.9); c.pair(s => c.seg('dark', [s * 0.14, 1.62, 3.9], [s * 0.14, 1.62, 5], 0.055, 0.04)); } }),
    'm577-command-apc': k => ground(k, { ...M577, paint: 'sand', extra: c => { c.box('sand', 1.9, 0.5, 3.2, 0, 2.62, -1.4); c.cyl('dark', 0.1, 1, 0, 3.3, -1.6); c.lathe('white', [[0.02, 0], [0.5, 0.12], [0.85, 0.42]], 0, 3.8, -1.6, -0.9); c.pair(s => c.seg('dark', [s * 0.8, 2.8, -2.6], [s * 0.95, 5, -2.9], 0.025, 0.008)); } }),
    'm579-daisycutter': k => ground(k, { ...M577, L: 9.2, paint: 'olive', extra: c => { c.box('dark', 2, 0.3, 3.4, 0, 2.5, -1.5); for (let i = 0; i < 8; i++) c.cyl('olive', 0.27, 3.2, (i % 4 - 1.5) * 0.56, 3 + Math.floor(i / 4) * 0.56, -1.3, 'z').rotation.x = Math.PI / 2 - 0.24; } }),
    'maglev-personnel-car': k => railCar(k, { L: 14, W: 3, H: 2.7, paint: 'white', maglev: true, point: 0.07 }),
    'mining-bore-crawler': k => ground(k, { L: 10.5, W: 4.4, H: 3.6, tracks: true, paint: 'yellow', hull: 'tank', slit: 0.3, extra: c => { drill(c, 2, 5, 1.6, 2.8); c.cyl('grey', 0.55, 4, 0, 3.9, -2.4, 'z'); } }),
    'narcissus-nostromo-lifeboat': k => flyer(k, { L: 15, W: 4.4, H: 3, paint: 'white', span: 1.6, engines: 1, engineR: 0.8, chord: 0.5, sweep: 0.02, nose: 0.75, tail: false, side: [[-0.5, 0.2], [-0.42, 0], [0.4, 0], [0.5, 0.28], [0.46, 0.6], [0.3, 0.9], [-0.44, 1], [-0.5, 0.8]] }),
    'neuro-xeno-transport-rig': k => ground(k, { L: 10, W: 3.4, H: 3.5, r: 0.66, axles: [-0.38, -0.2, 0.34], paint: 'navy', hull: 'truck', slit: 0.6, extra: c => { c.box('dark', 2.7, 0.3, 5.4, 0, 1.75, -2.1); c.cyl('glass', 1.05, 4.6, 0, 3, -2.1, 'z'); [-4.4, -2.8, -1.4, 0.2].forEach(z => c.ring('steel', 1.12, 0.12, 0, 3, z)); c.pair(s => c.cyl('glowGreen', 0.06, 4.5, s * 0.75, 2.02, -2.1, 'z')); } }),
    'nr-9-series-all-terrain-vehicle-euv01': k => ground(k, { L: 3.4, W: 2.2, H: 1.9, r: 0.55, axles: [-0.33, 0.33], paint: 'white', hull: 'rover', slit: 0.8, panels: 2 }),
    'orbital-lifeboat': k => pod(k, { R: 1.7, L: 7.2, paint: 'orange', ports: 4, thrusters: true, legs: true }),
    'p-5000-powered-work-loader': loader(),
    // Station vehicles of the game itself, absent from the registry.
    'seegson-cargo-tug': k => ground(k, { L: 3.5, W: 2.4, H: 1.75, r: 0.42, axles: [-0.3, 0.3], paint: 'orange', hull: 'truck', slit: 0.5, extra: c => { cargoBox(c, 'grey', 1.6, 0.4, 1.7, 0.95, -0.75); c.cyl('glowAmber', 0.08, 0.12, 0, 1.85, 0.35); c.box('dark', 1.9, 0.16, 0.14, 0, 0.5, 1.8); } }),
    'weyland-cargo-loader': k => ground(k, { L: 4, W: 2.5, H: 2.5, r: 0.5, axles: [-0.3, 0.3], paint: 'yellow', hull: 'truck', slit: 0.5, extra: c => {
      cargoBox(c, 'dark', 1.7, 0.7, 1.7, 1.1, -0.95);
      c.pair(s => { c.box('steel', 0.14, 2.9, 0.16, s * 0.55, 1.6, 2.1); c.seg('steel', [s * 0.4, 0.22, 2.15], [s * 0.4, 0.18, 3.3], 0.07); c.seg('dark', [s * 0.55, 1.5, 1.6], [s * 0.55, 2.4, 2.1], 0.05); });
      [0.4, 1.3, 2.95].forEach(y => c.box('steel', 1.2, 0.12, 0.12, 0, y, 2.12));
    } }),
    'echo-12-salvage-tug': k => flyer(k, { L: 8, W: 3, H: 2.3, paint: 'grey', span: 0.9, chord: 0.45, sweep: 0.02, engines: 1, engineR: 0.72, nose: 0.75, tail: false, extra: c => c.pair(s => {
      c.tube('yellow', [[s * 0.9, 1.6, 3.2], [s * 1.5, 1.35, 4.2], [s * 0.9, 1.2, 5.1]], 0.13);
      [-1, 1].forEach(q => c.seg('steel', [s * 0.9, 1.2, 5.05], [s * 0.9 + q * 0.22, 1.05, 5.6], 0.06, 0.03));
      c.cyl('orange', 0.45, 1.8, s * 0.7, 3.35, -1.8, 'z'); c.box('glowAmber', 0.3, 0.1, 0.06, s * 0.9, 1.75, 3.7);
    }) }),
    'reef-hydrofoil': k => boat(k, { L: 9, W: 2.8, paint: 'teal', foil: true }),
    'ripper-siege-loader': loader(k => { k.pair(s => { for (let i = 0; i < 4; i++) k.cone('bone', [s * 0.8, 2.4 + i * 0.22, -0.3 + i * 0.12], [s, 0.6, -0.4], 0.09, 0.62); k.prism('red', [[-0.4, 1.7], [0.7, 1.7], [0.5, 2.7], [-0.4, 2.8]], 0.12, { x: s * 0.88 }); }); k.prism('dark', [[0.7, 0.5], [1.5, 0.3], [1.35, 1.5], [0.8, 1.4]], 1.5); }),
    'rt-series-group-transport-rt01': k => ground(k, { L: 11, W: 3.6, H: 3.6, r: 0.95, axles: [-0.34, 0, 0.34], paint: 'white', hull: 'bus', slit: 0.7, extra: c => c.pair(s => { for (let i = 0; i < 4; i++) c.box('glass', 0.06, 0.6, 1.3, s * 1.44, 2.9, -3.8 + i * 1.9, 0, 0, s * 0.1); }) }),
    'seegson-maintenance-tram': k => railCar(k, { L: 10, W: 2.8, H: 2.6, paint: 'green' }),
    'tantalus-command-skiff': k => flyer(k, { L: 9.4, W: 2.6, H: 1.8, paint: 'navy', span: 2.8, sweep: 0.24, engines: 1, engineAt: 0.15, nose: 0.25 }),
    'ua-571-remote-sentry-carrier': k => ground(k, { L: 3.6, W: 1.9, H: 1.15, tracks: true, paint: 'olive', hull: 'tank', windows: false, panels: 2, extra: c => c.pair(s => { c.cyl('dark', 0.1, 0.4, s * 0.4, 1.35, -0.5); c.box('grey', 0.3, 0.34, 0.75, s * 0.4, 1.65, -0.4); c.seg('dark', [s * 0.4, 1.68, 0], [s * 0.4, 1.68, 0.8], 0.05, 0.035); c.box('glowRed', 0.07, 0.07, 0.03, s * 0.4, 1.86, 0); }) }),
    'ua-northridge-ud-4b-cheyenne': k => flyer(k, { L: 19, W: 3.6, H: 3, paint: 'olive', span: 3.6, engines: 1, engineR: 0.8, gun: true, boom: 0.24, engineAt: 0.12, engineUp: 0.6 }),
    'ud-4l-cheyenne-dropship': k => flyer(k, { L: 22, W: 4, H: 3.4, paint: 'olive', span: 4.6, engines: 1, engineR: 0.95, pods: true, podPaint: 'olive', gun: true, boom: 0.24, engineAt: 0.12, engineUp: 0.7, wingY: 0.5 }),
    'upp-combat-aerodyne': k => flyer(k, { L: 12, W: 3, H: 2.3, paint: 'green', span: 3.2, engines: 2, engineR: 0.6, pods: true, gun: true, sweep: 0.02, chord: 0.22, boom: 0.14 }),
    'uscm-assault-gunship': k => flyer(k, { L: 15, W: 3, H: 2.4, paint: 'grey', span: 4.2, engines: 1, engineR: 0.75, pods: true, gun: true, sweep: 0.16, engineAt: 0.2, extra: (c, o, y) => turret(c, 'grey', y + 2.35, -2.4, { size: 0.7, barrels: 2, len: 1.6 }) }),
    'weyland-eva-7c-series-pressure-pod': k => pod(k, { R: 1.5, L: 4.6, paint: 'yellow', ports: 3, thrusters: true, arms: true }),
    'weyland-yutani-executive-shuttle': k => flyer(k, { L: 16, W: 3.4, H: 2.5, paint: 'white', span: 4.4, engines: 1, engineR: 0.62, sweep: 0.26, chord: 0.36, nose: 0.16 }),
    'jungle_dropcraft_1987': k => yautjaShip(k, { L: 15, W: 10 }),
    'city_clan_vessel_1990': k => yautjaShip(k, { L: 30, W: 22, hook: true })
  };

  // -------------------------------------------------------------------------
  // EQUIPMENT
  // -------------------------------------------------------------------------
  function gun(k, o) {
    const L = o.L, m = o.paint || 'dark', h = o.h || 0.09, w = o.w || 0.055, R = o.body || 0.42;
    const z0 = -L * R * 0.5, z1 = L * R * 0.5, muzzle = z1 + L * (o.reach || 0.34);
    k.prism(m, [[z0, 0], [z1 - h * 0.4, 0], [z1, h * 0.35], [z1, h * 0.8], [z1 - h * 0.7, h], [z0 + h * 0.5, h], [z0, h * 0.7]], w, { bevel: 0.006 });
    // Shroud and barrels
    if (o.shroud !== false) k.prism(o.trim || m, [[z1 - 0.02, h * 0.16], [muzzle - L * 0.08, h * 0.24], [muzzle - L * 0.06, h * 0.86], [z1 - 0.02, h * 0.96]], w * 0.92, { bevel: 0.006 });
    const n = o.barrels || 1, br = o.bore || 0.012;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, q = n > 1 ? br * 1.9 : 0;
      k.seg('dark', [Math.cos(a) * q, h * 0.62 + Math.sin(a) * q, z1 - 0.02], [Math.cos(a) * q, h * 0.62 + Math.sin(a) * q, muzzle + L * 0.05], br * 1.15, br);
    }
    if (n > 1) [0.02, 0.6].forEach(t => k.cyl('dark', br * 3.4, 0.03, 0, h * 0.62, z1 + (muzzle - z1) * t, 'z'));
    if (o.brake) k.cyl('dark', br * o.brake, L * 0.06, 0, h * 0.62, muzzle + L * 0.06, 'z');
    if (o.vents !== false && o.shroud !== false) for (let i = 0; i < 5; i++) k.box('dark', w * 0.98, h * 0.16, L * 0.022, 0, h * 0.62, z1 + (muzzle - z1) * (0.12 + i * 0.13));
    // Grip, trigger guard
    const gz = z0 + L * R * (o.gripAt || 0.34);
    k.prism('dark', [[gz - 0.024, 0.01], [gz + 0.024, 0.01], [gz - 0.004, -0.12], [gz - 0.052, -0.12]], w * 0.66, { bevel: 0.008 });
    k.ring('dark', 0.03, 0.004, 0, -0.014, gz + 0.05, 0, Math.PI / 2);
    k.seg('steel', [0, 0, gz + 0.048], [0, -0.03, gz + 0.044], 0.004);
    // Stock
    if (o.stock === 'wire') k.pair(s => k.tube('dark', [[s * 0.016, h * 0.75, z0], [s * 0.016, h * 0.72, z0 - L * 0.16], [s * 0.016, h * 0.1, z0 - L * 0.2], [s * 0.016, -0.03, z0 - L * 0.2]], 0.006));
    else if (o.stock !== 'none') k.prism(o.wood ? 'brown' : (o.trim || m), [[z0 + 0.01, h * 0.12], [z0 + 0.01, h * 0.9], [z0 - L * 0.2, h * 0.84], [z0 - L * 0.24, h * 0.78], [z0 - L * 0.24, -h * 0.62], [z0 - L * 0.2, -h * 0.6]], w * 0.72, { bevel: 0.008 });
    // Feed
    const mz = z1 - L * R * (o.magAt || 0.3);
    if (o.mag === 'drum') { k.cyl('dark', 0.075, w * 1.15, 0, -0.06, mz, 'x'); k.cyl('steel', 0.03, w * 1.2, 0, -0.06, mz, 'x'); }
    else if (o.mag === 'curved') for (let i = 0; i < 4; i++) k.box('dark', w * 0.6, 0.048, 0.056, 0, -0.02 - i * 0.04, mz + i * i * 0.004, -i * 0.1, 0, 0);
    else if (o.mag === 'tube') k.cyl('dark', br * 1.3, (muzzle - z1) * 0.9, 0, h * 0.24, (z1 + muzzle) / 2, 'z');
    else if (o.mag === 'box') { k.box(m, w * 2, 0.13, 0.15, w * 0.6, -0.07, mz); k.tube('bronze', [[w * 0.6, 0, mz], [w * 0.9, 0.04, mz], [w * 0.5, h * 0.7, mz]], 0.012); }
    else if (o.mag !== 'none') k.box('dark', w * 0.6, 0.15, 0.055, 0, -0.06, mz, -0.06, 0, 0);
    // Accessories
    if (o.pump) { k.cyl('dark', 0.024, L * 0.15, 0, h * 0.24, z1 + L * 0.12, 'z'); for (let i = 0; i < 5; i++) k.ring('rubber', 0.025, 0.003, 0, h * 0.24, z1 + L * (0.07 + i * 0.024)); }
    if (o.launcher) { k.cyl('dark', 0.026, L * 0.24, 0, -0.012, z1 + L * 0.08, 'z'); k.box('dark', w * 0.7, 0.05, L * 0.1, 0, -0.03, z1 + L * 0.04); }
    if (o.scope) { k.cyl('dark', 0.021, o.scope, 0, h + 0.042, z0 + L * R * 0.5, 'z'); [-1, 1].forEach(s => { k.cyl('dark', 0.029, 0.045, 0, h + 0.042, z0 + L * R * 0.5 + s * o.scope * 0.45, 'z'); k.box('dark', 0.018, 0.04, 0.02, 0, h + 0.016, z0 + L * R * 0.5 + s * o.scope * 0.22); }); k.cyl('glowRed', 0.022, 0.004, 0, h + 0.042, z0 + L * R * 0.5 + o.scope * 0.5 + 0.02, 'z'); }
    else { k.box('dark', 0.014, 0.024, 0.03, 0, h + 0.012, z0 + 0.05); k.box('dark', 0.008, 0.028, 0.012, 0, h * 0.95 + 0.01, muzzle - L * 0.09); }
    if (o.handle) k.tube('dark', [[0, h, z0 + L * R * 0.35], [0, h + 0.06, z0 + L * R * 0.42], [0, h + 0.06, z1 - 0.04], [0, h, z1 - 0.01]], 0.009);
    if (o.bipod) k.pair(s => k.seg('steel', [0, h * 0.2, muzzle - L * 0.1], [s * 0.12, -0.2, muzzle - L * 0.06], 0.007));
    if (o.tank) { k.cyl(o.tank, 0.045, 0.2, 0, -0.07, z1 - 0.02, 'z'); k.tube('rubber', [[0, -0.03, z1 + 0.06], [0.05, -0.02, z1 + 0.12], [0, h * 0.4, z1 + 0.16]], 0.008); }
    if (o.flame) { k.cyl('steel', br * 2.6, 0.08, 0, h * 0.62, muzzle + 0.01, 'z'); k.cyl('glowAmber', 0.008, 0.03, 0, h * 0.62 - br * 2.8, muzzle + 0.05, 'z'); }
    if (o.glow) { for (let i = 0; i < 4; i++) k.ring(o.glow, br * 2.3, 0.005, 0, h * 0.62, z1 + (muzzle - z1) * (0.2 + i * 0.22)); k.box(o.glow, w * 1.04, h * 0.18, L * 0.12, 0, h * 0.6, 0); }
    if (o.dish) k.lathe('steel', [[0.012, 0], [0.05, 0.03], [0.09, 0.09]], 0, h * 0.62, muzzle, Math.PI / 2);
    k.pair(s => { k.box('dark', 0.004, h * 0.28, L * 0.08, s * w * 0.51, h * 0.62, z0 + L * R * 0.6); [0.15, 0.9].forEach(t => k.cyl('steel', 0.005, w * 1.04, 0, h * 0.2, z0 + L * R * t, 'x')); });
    if (o.spear) { k.seg('steel', [0, h * 0.62, muzzle], [0, h * 0.62, muzzle + 0.26], 0.006); k.cone('steel', [0, h * 0.62, muzzle + 0.24], [0, 0, 1], 0.016, 0.09); k.pair(s => k.cone('steel', [0, h * 0.62, muzzle + 0.26], [s, 0, -1], 0.007, 0.06)); }
  }

  function pistol(k, o = {}) {
    const m = o.paint || 'dark', L = o.L || 0.2;
    k.prism(m, [[-L * 0.42, 0.012], [L * 0.52, 0.012], [L * 0.56, 0.03], [L * 0.52, 0.046], [-L * 0.42, 0.046]], 0.028, { bevel: 0.004 });
    k.prism('dark', [[-L * 0.4, -0.004], [L * 0.44, -0.004], [L * 0.44, 0.014], [-L * 0.4, 0.014]], 0.026, { bevel: 0.003 });
    k.prism(o.wood ? 'brown' : 'dark', [[-L * 0.36, 0], [-L * 0.08, 0], [-L * 0.17, -0.1], [-L * 0.48, -0.1]], 0.03, { bevel: 0.006 });
    k.ring('dark', 0.02, 0.003, 0, -0.016, L * 0.06, 0, Math.PI / 2);
    k.cyl('dark', 0.007, L * 0.16, 0, 0.032, L * 0.58, 'z');
    for (let i = 0; i < 5; i++) k.box('dark', 0.0295, 0.022, 0.003, 0, 0.033, -L * (0.38 - i * 0.03));
    k.box('dark', 0.004, 0.008, 0.008, 0, 0.05, L * 0.46); k.box('dark', 0.016, 0.008, 0.008, 0, 0.05, -L * 0.38);
    if (o.glow) k.pair(s => k.seg('steel', [s * 0.009, 0.03, L * 0.55], [s * 0.012, 0.03, L * 0.55 + 0.04], 0.003)) || k.box(o.glow, 0.03, 0.01, L * 0.3, 0, 0.028, L * 0.1);
    if (o.stock) k.box('dark', 0.034, 0.1, 0.14, 0, -0.02, -L * 0.9);
    if (o.silencer) k.cyl('dark', 0.016, 0.16, 0, 0.032, L * 0.6 + 0.08, 'z');
    if (o.comp) k.box('dark', 0.03, 0.036, 0.04, 0, 0.03, L * 0.62);
  }

  function revolver(k, o) {
    const L = o.L;
    k.cyl('steel', 0.009, L * 0.55, 0, 0.034, L * 0.3, 'z'); k.box('steel', 0.012, 0.014, L * 0.5, 0, 0.018, L * 0.28);
    k.cyl('steel', 0.022, 0.044, 0, 0.026, 0, 'z');
    for (let i = 0; i < 6; i++) k.cyl('dark', 0.006, 0.046, Math.cos(i * 1.047) * 0.014, 0.026 + Math.sin(i * 1.047) * 0.014, 0, 'z');
    k.prism('steel', [[-0.05, 0.05], [0.03, 0.052], [0.03, 0.046], [-0.024, 0.046], [-0.024, 0.004], [0.03, 0.004], [0.03, -0.004], [-0.05, -0.004]], 0.018, { bevel: 0.002 });
    k.prism('brown', [[-0.046, 0.03], [-0.022, 0], [-0.052, -0.09], [-0.09, -0.086], [-0.066, -0.02]], 0.028, { bevel: 0.007 });
    k.ring('steel', 0.017, 0.003, 0, -0.014, 0.004, 0, Math.PI / 2); k.box('steel', 0.006, 0.022, 0.012, 0, 0.056, -0.05, 0.5, 0, 0); k.box('dark', 0.004, 0.009, 0.014, 0, 0.047, L * 0.54);
  }

  function launcher(k, o) {
    const L = o.L, r = o.r || 0.055, m = o.paint || 'olive', n = o.tubes || 1;
    for (let i = 0; i < n; i++) { const x = n > 1 ? (i % 2 - 0.5) * r * 2.1 : 0, y = n > 2 ? (i < 2 ? r * 1.05 : -r * 1.05) : 0; k.cyl(m, r, L, x, y, 0, 'z'); k.cyl('dark', r * 1.12, 0.05, x, y, L / 2, 'z'); k.cyl('dark', r * 0.8, L * 1.005, x, y, 0, 'z'); k.lathe('dark', [[r * 0.8, 0], [r * 1.35, 0.1]], x, y, -L / 2, -Math.PI / 2); }
    const low = n > 2 ? -r * 2.1 : -r; k.prism('dark', [[-0.02, low], [0.03, low], [0.01, low - 0.12], [-0.04, low - 0.12]], 0.035); k.prism('dark', [[0.2, low], [0.24, low], [0.24, low - 0.1], [0.2, low - 0.1]], 0.03);
    k.box('rubber', 0.07, 0.05, 0.2, 0, low - 0.02, -0.2); k.box('dark', 0.05, 0.07, 0.16, r + 0.04, r * 0.7, 0.08); k.cyl('glass', 0.02, 0.17, r + 0.04, r * 0.7, 0.085, 'z');
    if (o.warhead) k.cone('red', [0, 0, L / 2], [0, 0, 1], r * 0.95, 0.2);
  }

  const shaft = (k, m, len, r) => k.seg(m, [0, 0, 0], [0, len, 0], r, r * 0.92);
  const wrap = (k, y0, y1, r) => { for (let y = y0; y < y1; y += r * 1.1) k.ring('rubber', r, r * 0.3, 0, y, 0, Math.PI / 2); };
  function blade(k, m, o) { // upright sword or knife
    const { L, w } = o, g = o.grip || 0.12, c = o.curve || 0;
    k.seg(o.gripPaint || 'rubber', [0, 0, 0], [0, g, 0], w * 0.36, w * 0.34); wrap(k, 0.01, g, w * 0.37);
    k.box('dark', w * 2.1, 0.016, w * 0.7, 0, g, 0);
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([w * 0.5 * (1 - t * 0.25) + c * t * t, L * t * 0.9]); } pts.push([c * 1.1, L]); for (let i = 8; i >= 0; i--) { const t = i / 8; pts.push([-w * 0.5 * (1 - t * 0.2) + c * t * t, L * t * (o.clip || 0.84)]); }
    k.plate(m, pts, o.thick || 0.008, 0, g, 0); k.ell('dark', w * 0.42, w * 0.42, w * 0.42, 0, 0, 0);
  }

  function sphereHelmet(k, o) {
    const m = o.paint, r = 0.15;
    k.lathe(m, [[0.01, r * 1.08], [r * 0.6, r * 0.94], [r * 0.95, r * 0.45], [r * 1.02, 0], [r * 0.98, -r * 0.5], [r * (o.collar ? 1.15 : 0.92), -r * 0.95]], 0, 0.17, 0, 0, 1, 1.14);
    if (o.visor) k.ell(o.visor === 'gold' ? 'glowAmber' : 'glass', r * 0.92, r * 0.72, r * 0.9, 0, 0.175, r * 0.38);
    if (o.brim) { k.ring('dark', r * 1.04, 0.009, 0, 0.125, 0.005, Math.PI / 2); k.box(m, r * 1.5, 0.014, 0.05, 0, 0.16, r * 1.2, 0.3, 0, 0); }
    if (o.camera) { k.box('dark', 0.035, 0.04, 0.09, r * 1.05, 0.23, 0.02); k.cyl('glass', 0.013, 0.1, r * 1.05, 0.23, 0.03, 'z'); k.tube('dark', [[-r, 0.12, 0.02], [-r * 1.1, 0.06, 0.09], [-r * 0.4, 0.04, r * 1.2]], 0.005); }
    if (o.collar) { k.ring('steel', r * 1.14, 0.016, 0, 0.025, 0, Math.PI / 2); k.pair(s => { k.cyl('glowAmber', 0.018, 0.05, s * r * 1.08, 0.25, 0.05, 'z'); k.tube('rubber', [[s * r, 0.08, -0.05], [s * r * 1.4, 0, -0.1], [s * r * 0.8, -0.03, -0.17]], 0.012); }); }
    if (o.neuro) for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; k.cyl('steel', 0.011, 0.05, Math.cos(a) * r * 0.9, 0.2 + Math.sin(a) * r * 0.72, -0.03); k.tube('rubber', [[Math.cos(a) * r * 0.9, 0.23 + Math.sin(a) * r * 0.72, -0.03], [Math.cos(a) * r * 0.7, 0.24 + Math.sin(a) * r * 0.5, -0.15], [0, 0.1, -0.21]], 0.005); }
  }

  function biomask(k) {
    k.lathe('steel', [[0.01, 0.17], [0.09, 0.14], [0.13, 0.04], [0.125, -0.06], [0.085, -0.15], [0.03, -0.19]], 0, 0.2, 0, 0, 1, 0.82);
    k.prism('steel', [[0.06, 0.34], [0.115, 0.26], [0.125, 0.14], [0.09, 0.04], [0.04, 0.03]], 0.09, { taper: 0.8 });
    k.pair(s => { k.ell('glowRed', 0.026, 0.011, 0.012, s * 0.05, 0.222, 0.104); k.box('dark', 0.07, 0.012, 0.02, s * 0.052, 0.242, 0.1, 0, 0, s * 0.25); k.tube('dark', [[s * 0.12, 0.24, -0.02], [s * 0.15, 0.16, -0.05], [s * 0.1, 0.05, -0.02]], 0.01); });
    k.box('dark', 0.035, 0.035, 0.07, -0.125, 0.3, 0.03); for (let i = 0; i < 3; i++) k.cyl('glowRed', 0.005, 0.075, -0.125 + (i - 1) * 0.009, 0.3 + (i === 1 ? 0.008 : -0.004), 0.035, 'z');
  }

  function mask(k) {
    k.ell('rubber', 0.085, 0.105, 0.07, 0, 0.12, 0); k.ell('glass', 0.075, 0.04, 0.05, 0, 0.16, 0.032);
    k.pair(s => { k.cyl('dark', 0.034, 0.05, s * 0.062, 0.07, 0.05, 'z'); k.cyl('steel', 0.028, 0.054, s * 0.062, 0.07, 0.05, 'z'); k.tube('rubber', [[s * 0.08, 0.17, 0], [s * 0.1, 0.16, -0.08], [0, 0.16, -0.13]], 0.007); });
    k.cyl('dark', 0.022, 0.03, 0, 0.075, 0.075, 'z');
  }

  function armour(k, o = {}) {
    const m = o.paint || 'olive';
    k.lathe(m, [[0.19, 0.02], [0.2, 0.12], [0.235, 0.34], [0.22, 0.46], [0.1, 0.52]], 0, 0.1, 0, 0, 1, 0.66);
    k.prism(m, [[0.12, 0.18], [0.175, 0.3], [0.175, 0.44], [0.12, 0.56]], 0.34, { bevel: 0.02 }); k.box('dark', 0.03, 0.34, 0.03, 0, 0.36, 0.175);
    for (let i = 0; i < 3; i++) k.box(m, 0.33, 0.05, 0.04, 0, 0.1 + i * 0.056, 0.13 + i * 0.012);
    k.pair(s => { k.ell(m, 0.1, 0.07, 0.12, s * 0.27, 0.56, 0); k.tube('rubber', [[s * 0.13, 0.55, 0.14], [s * 0.15, 0.66, 0], [s * 0.13, 0.55, -0.14]], 0.018); k.prism(m, [[-0.02, -0.18], [0.09, -0.18], [0.1, 0.05], [-0.02, 0.07]], 0.12, { x: s * 0.13 }); });
    if (o.spikes) for (let i = 0; i < 6; i++) k.pair(s => k.cone('bone', [s * (0.2 + (i % 3) * 0.03), 0.3 + i * 0.05, -0.08], [s, 0.6, -0.7], 0.018, 0.17));
    if (o.harness) { k.seg('dark', [0.2, 0.3, 0.12], [0.34, 0.32, 0.4], 0.018); k.seg('dark', [0.34, 0.32, 0.4], [0.2, 0.34, 0.62], 0.015); k.cyl('steel', 0.03, 0.05, 0.34, 0.32, 0.4); }
  }

  function pack(k, o = {}) {
    if (o.tanks) { k.pair(s => { k.cyl(o.tanks, 0.085, 0.46, s * 0.1, 0.3, 0); k.ell(o.tanks, 0.085, 0.06, 0.085, s * 0.1, 0.53, 0); k.cyl('steel', 0.02, 0.06, s * 0.1, 0.61, 0); [0.16, 0.42].forEach(y => k.ring('dark', 0.087, 0.008, s * 0.1, y, 0, Math.PI / 2)); }); k.tube('rubber', [[0.1, 0.62, 0], [0.3, 0.55, 0.05], [0.32, 0.2, 0.15], [0.2, 0.06, 0.3]], 0.016); k.cyl('steel', 0.035, 0.03, 0, 0.5, 0.09, 'z'); }
    else { k.prism(o.paint || 'cloth', [[-0.1, 0.06], [0.08, 0.06], [0.1, 0.3], [0.06, 0.5], [-0.09, 0.5]], 0.34, { bevel: 0.04 }); k.box(o.paint || 'cloth', 0.24, 0.16, 0.07, 0, 0.18, 0.12); k.pair(s => { k.box(o.paint || 'cloth', 0.07, 0.24, 0.14, s * 0.19, 0.22, 0); k.box('dark', 0.022, 0.34, 0.01, s * 0.08, 0.34, 0.105, -0.12, 0, 0); }); }
    k.box('dark', 0.3, 0.44, 0.03, 0, 0.3, -0.12); k.pair(s => k.tube('rubber', [[s * 0.1, 0.5, -0.12], [s * 0.12, 0.45, -0.26], [s * 0.12, 0.12, -0.13]], 0.016));
  }

  function carryCase(k, o) {
    const { w = 0.42, h = 0.3, d = 0.14, paint = 'olive' } = o;
    k.box(paint, w, h * 0.96, d, 0, h / 2, 0); k.box('dark', w * 1.01, 0.012, d * 1.02, 0, h * 0.62, 0);
    k.pair(s => { k.box('steel', 0.04, 0.05, 0.012, s * w * 0.28, h * 0.62, d / 2 + 0.004); [0.05, h - 0.05].forEach(y => k.box('dark', 0.05, 0.05, d * 1.05, s * (w / 2 - 0.02), y, 0)); });
    k.tube('dark', [[-0.07, h, 0], [-0.06, h + 0.045, 0], [0.06, h + 0.045, 0], [0.07, h, 0]], 0.01);
    if (o.cross) { k.box(o.cross, w * 0.3, h * 0.12, 0.01, 0, h * 0.34, d / 2 + 0.003); k.box(o.cross, h * 0.12, w * 0.3, 0.01, 0, h * 0.34, d / 2 + 0.003); }
    if (o.gauge) { k.box('dark', w * 0.34, h * 0.24, 0.012, 0, h * 0.34, d / 2 + 0.003); k.box(o.gauge, w * 0.28, h * 0.16, 0.014, 0, h * 0.34, d / 2 + 0.004); }
    if (o.ports) for (let i = 0; i < 3; i++) k.cyl('steel', 0.018, 0.02, (i - 1) * 0.07, h, d * 0.2);
    if (o.coil) { k.ring('rubber', h * 0.32, 0.016, w / 2 + 0.03, h * 0.45, 0, 0, Math.PI / 2); k.ring('rubber', h * 0.26, 0.016, w / 2 + 0.05, h * 0.45, 0, 0, Math.PI / 2); }
  }

  function device(k, o = {}) { // handheld reader with screen
    const { w = 0.09, h = 0.17, paint = 'dark', glow = 'glowGreen' } = o;
    k.prism(paint, [[-0.02, 0.1], [0.022, 0.1], [0.03, 0.1 + h * 0.6], [0.022, 0.1 + h], [-0.02, 0.1 + h]], w, { bevel: 0.007 });
    k.box('dark', w * 0.8, h * 0.44, 0.006, 0, 0.1 + h * 0.68, 0.031); k.box(glow, w * 0.7, h * 0.36, 0.008, 0, 0.1 + h * 0.68, 0.0315);
    for (let i = 0; i < 6; i++) k.cyl('steel', 0.006, 0.012, (i % 3 - 1) * w * 0.26, 0.1 + h * (i < 3 ? 0.32 : 0.18), 0.03, 'z');
    k.prism('rubber', [[-0.018, 0], [0.018, 0], [0.02, 0.11], [-0.016, 0.11]], w * 0.44, { bevel: 0.007 });
    if (o.antenna) k.pair(s => { k.seg('steel', [s * w * 0.36, 0.1 + h, 0], [s * w * (0.36 + o.antenna), 0.2 + h, 0], 0.004, 0.002); k.ell('dark', 0.006, 0.006, 0.006, s * w * (0.36 + o.antenna), 0.2 + h, 0); });
    if (o.probe) { k.cyl('dark', 0.022, 0.05, 0, 0.12 + h, 0); k.lathe('steel', [[0.008, 0], [0.03, 0.02], [0.045, 0.06]], 0, 0.14 + h, 0, 0.35); }
    if (o.plug) k.tube('rubber', [[0, 0, 0], [0.03, -0.0, 0.05], [0.1, 0.02, 0.09], [0.13, 0.1, 0.05]], 0.006);
  }

  function motionTracker(k) {
    k.box('dark', 0.15, 0.11, 0.2, 0, 0.23, 0); k.box('olive', 0.16, 0.05, 0.15, 0, 0.29, -0.01);
    k.cyl('dark', 0.058, 0.03, 0, 0.235, -0.105, 'z'); k.cyl('glowGreen', 0.048, 0.034, 0, 0.235, -0.105, 'z');
    k.cyl('dark', 0.055, 0.08, 0, 0.235, 0.12, 'z', 0.068); k.cyl('steel', 0.05, 0.082, 0, 0.235, 0.122, 'z');
    k.prism('rubber', [[-0.03, 0.04], [0.02, 0.04], [0.03, 0.18], [-0.02, 0.18]], 0.04); k.tube('dark', [[-0.07, 0.3, 0.06], [-0.05, 0.36, 0.04], [0.05, 0.36, 0.04], [0.07, 0.3, 0.06]], 0.009); k.pair(s => k.cyl('steel', 0.012, 0.03, s * 0.055, 0.31, -0.07));
  }

  function torch(k, o = {}) {
    const L = o.L || 0.22, r = o.r || 0.019, y = 0.05;
    k.cyl(o.paint || 'dark', r, L, 0, y, 0, 'z'); k.lathe('dark', [[r, 0], [r * 1.1, 0.02], [r * 1.9, 0.055], [r * 1.9, 0.075]], 0, y, L / 2 - 0.01, Math.PI / 2); k.cyl(o.glow || 'glowAmber', r * 1.65, 0.006, 0, y, L / 2 + 0.06, 'z');
    for (let i = 0; i < 6; i++) k.ring('rubber', r * 1.03, 0.002, 0, y, -L * 0.36 + i * L * 0.09); k.box('steel', 0.012, 0.009, 0.026, 0, y + r, L * 0.22);
    if (o.clip) { k.box('dark', 0.05, 0.02, 0.08, 0, y - r - 0.014, 0); k.tube('rubber', [[0, y, -L / 2], [0.03, y - 0.03, -L / 2 - 0.05], [0.05, 0.01, -L / 2 + 0.02]], 0.005); }
  }

  function gasTorch(k, o = {}) {
    const g = o.glow || 'glowBlue';
    k.cyl(o.paint || 'orange', 0.042, 0.2, 0, 0.1, -0.04); k.ell(o.paint || 'orange', 0.042, 0.03, 0.042, 0, 0.2, -0.04); k.cyl('steel', 0.02, 0.04, 0, 0.235, -0.04);
    k.tube('steel', [[0, 0.25, -0.04], [0, 0.29, 0], [0, 0.29, 0.08], [0, 0.26, 0.17]], 0.01); k.lathe('steel', [[0.01, 0], [0.018, 0.02], [0.013, 0.06]], 0, 0.265, 0.16, Math.PI / 2 + 0.3); k.cone(g, [0, 0.247, 0.215], [0, -0.3, 1], 0.01, 0.07);
    k.cyl('dark', 0.014, 0.03, 0.03, 0.25, -0.04, 'x'); k.prism('dark', [[-0.1, 0.07], [-0.08, 0.07], [-0.075, 0.24], [-0.095, 0.24]], 0.03); [0.09, 0.22].forEach(y => k.seg('dark', [0, y, -0.09], [0, y, -0.05], 0.009));
  }

  function grenade(k, o = {}) {
    const m = o.paint || 'olive', r = o.r || 0.03, h = o.h || 0.1;
    k.lathe(m, [[0.005, 0], [r * 0.86, 0.004], [r, 0.014], [r, h * 0.76], [r * 0.7, h * 0.92], [r * 0.4, h]], 0, 0, 0);
    k.cyl('dark', r * 0.45, 0.02, 0, h + 0.008, 0); k.tube('steel', [[0, h + 0.016, 0], [r * 1.1, h + 0.01, 0], [r * 1.25, h * 0.5, 0]], 0.0035); k.ring('steel', 0.012, 0.002, -r * 0.8, h + 0.008, 0, 0, 0.4);
    [0.3, 0.6].forEach(t => k.ring(o.glow || 'yellow', r * 1.01, 0.003, 0, h * t, 0, Math.PI / 2));
  }

  function mine(k, o = {}) {
    const r = o.r || 0.13, m = o.paint || 'dark', n = o.legs || 0;
    k.lathe(m, [[0.01, 0.075], [r * 0.5, 0.072], [r * 0.86, 0.05], [r, 0.022], [r * 0.96, 0]], 0, 0.012, 0); k.cyl('dark', r * 0.42, 0.03, 0, 0.085, 0); k.cyl(o.glow || 'glowRed', r * 0.26, 0.036, 0, 0.086, 0); k.ring('steel', r * 0.72, 0.006, 0, 0.074, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.cyl('steel', 0.008, 0.02, Math.cos(a) * r * 0.82, 0.062, Math.sin(a) * r * 0.82); }
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.4; k.seg('dark', [Math.cos(a) * r * 0.8, 0.03, Math.sin(a) * r * 0.8], [Math.cos(a) * r * 1.6, 0.045, Math.sin(a) * r * 1.6], 0.012, 0.01); k.cone('steel', [Math.cos(a) * r * 1.6, 0.05, Math.sin(a) * r * 1.6], [Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4], 0.012, 0.06); }
  }

  function tripod(k, y, spread, m = 'dark') {
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a); k.seg(m, [c * 0.05, y, s * 0.05], [c * spread, 0.04, s * spread], 0.024, 0.017); k.seg('steel', [0, y * 0.5, 0], [c * spread * 0.55, y * 0.46, s * spread * 0.55], 0.01); k.cyl('rubber', 0.045, 0.03, c * spread, 0.015, s * spread); }
    k.cyl(m, 0.05, y * 0.5, 0, y * 0.78, 0);
  }

  function sentry(k, o = {}) {
    tripod(k, 0.62, 0.5); k.cyl('dark', 0.1, 0.07, 0, 0.68, 0); k.pair(s => k.box('grey', 0.03, 0.2, 0.14, s * 0.13, 0.78, 0));
    k.prism(o.paint || 'grey', [[-0.32, 0.72], [0.2, 0.72], [0.28, 0.8], [0.2, 0.94], [-0.3, 0.94]], 0.2, { taper: 0.8 }); k.box('dark', 0.17, 0.2, 0.22, 0.2, 0.78, -0.12);
    if (o.plasma) { k.ell('bronze', 0.13, 0.13, 0.22, 0, 0.85, 0.05); k.seg('dark', [0, 0.85, 0.2], [0, 0.85, 0.62], 0.05, 0.03); k.ring('glowBlue', 0.046, 0.01, 0, 0.85, 0.46); }
    else { k.pair(s => k.seg('dark', [s * 0.035, 0.84, 0.2], [s * 0.035, 0.84, 0.82], 0.02, 0.015)); k.cyl('dark', 0.055, 0.2, 0, 0.84, 0.36, 'z'); }
    k.box('dark', 0.1, 0.07, 0.12, 0, 0.98, 0.1); k.cyl('glowRed', 0.02, 0.02, 0, 0.98, 0.165, 'z'); k.tube('rubber', [[-0.1, 0.8, -0.3], [-0.26, 0.5, -0.36], [-0.2, 0.05, -0.42]], 0.012);
  }

  function beacon(k, o = {}) {
    tripod(k, 0.34, 0.26); k.cyl('dark', 0.075, 0.12, 0, 0.43, 0); k.cyl(o.glow || 'glowAmber', 0.06, 0.16, 0, 0.56, 0); for (let i = 0; i < 6; i++) k.seg('steel', [Math.cos(i * 1.047) * 0.068, 0.48, Math.sin(i * 1.047) * 0.068], [Math.cos(i * 1.047) * 0.068, 0.65, Math.sin(i * 1.047) * 0.068], 0.006); k.lathe('dark', [[0.08, 0], [0.07, 0.03], [0.01, 0.05]], 0, 0.645, 0); k.seg('dark', [0.05, 0.68, 0], [0.05, 1.05, 0], 0.006, 0.003);
  }

  function bow(k, o = {}) {
    const m = o.paint || 'dark', h = 0.62; k.prism('rubber', [[-0.02, -0.09], [0.03, -0.09], [0.035, 0.09], [-0.02, 0.09]].map(p => [p[0], p[1] + 0.75]), 0.03);
    [-1, 1].forEach(s => { k.tube(m, [[0, 0.75 + s * 0.08, 0.01], [0, 0.75 + s * 0.26, 0.09], [0, 0.75 + s * 0.46, 0.05], [0, 0.75 + s * h, -0.12]], 0.013); k.cyl('dark', 0.045, 0.014, 0, 0.75 + s * h, -0.12, 'x'); k.ring('steel', 0.036, 0.004, 0, 0.75 + s * h, -0.12, 0, Math.PI / 2); if (o.alien) k.plate(m, [[0, 0], [0.09, 0.1 * s], [0.02, 0.3 * s]], 0.012, 0, 0.75 + s * 0.2, 0.09, 0, -Math.PI / 2, 0); });
    k.pair(s => k.seg('bone', [s * 0.004, 0.75 - h, -0.155], [s * 0.004, 0.75 + h, -0.155], 0.0022)); k.seg(o.alien ? 'glowRed' : 'steel', [0.02, 0.77, -0.15], [0.02, 0.77, 0.55], 0.0045); k.cone('steel', [0.02, 0.77, 0.53], [0, 0, 1], 0.012, 0.06); k.pair(s => k.plate('red', [[0, 0], [s * 0.02, 0.01], [s * 0.02, 0.07], [0, 0.09]], 0.002, 0.02, 0.77, -0.13, Math.PI / 2));
  }

  function crossbow(k) {
    gun(k, { L: 0.8, paint: 'bronze', shroud: false, mag: 'none', stock: 'fixed', scope: 0.16, reach: 0.2, vents: false });
    k.pair(s => { k.tube('steel', [[0, 0.06, 0.26], [s * 0.2, 0.07, 0.27], [s * 0.38, 0.06, 0.12]], 0.014); k.seg('bone', [s * 0.38, 0.06, 0.12], [0, 0.066, -0.02], 0.003); }); k.seg('glowRed', [0, 0.1, -0.02], [0, 0.1, 0.42], 0.006); k.cone('steel', [0, 0.1, 0.4], [0, 0, 1], 0.016, 0.08);
  }

  function net(k) {
    const n = 7, p = (i, j) => { const x = (i / n - 0.5) * 1.3, z = (j / n - 0.5) * 1.3; return [x, 0.03 + 0.12 * Math.exp(-(x * x + z * z) * 5) + 0.02 * Math.sin(i * 2.1 + j), z]; };
    for (let i = 0; i <= n; i++) { k.tube('steel', Array.from({ length: n + 1 }, (_, j) => p(i, j)), 0.006); k.tube('steel', Array.from({ length: n + 1 }, (_, j) => p(j, i)), 0.006); }
    [[0, 0], [0, n], [n, 0], [n, n]].forEach(c => { const q = p(...c); k.cyl('dark', 0.05, 0.05, q[0], 0.03, q[2]); k.cyl('glowBlue', 0.026, 0.056, q[0], 0.032, q[2]); });
  }

  function jawTrap(k, o = {}) {
    k.pair(s => { const r = 0.24; for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI; k.cone('steel', [Math.cos(a) * r, 0.05 + Math.sin(a) * r * 0.3, s * (0.03 + Math.sin(a) * r * 0.85)], [0, 1, -s * 0.5], 0.013, 0.07); } k.tube('dark', Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * r, 0.05 + Math.sin(a) * r * 0.3, s * (0.03 + Math.sin(a) * r * 0.85)]; }), 0.012); k.box('dark', 0.1, 0.03, 0.2, s * 0.3, 0.03, 0); });
    k.cyl('dark', 0.08, 0.02, 0, 0.04, 0); k.box('dark', 0.6, 0.02, 0.05, 0, 0.018, 0); if (o.glow) { k.cyl(o.glow, 0.05, 0.026, 0, 0.042, 0); k.pair(s => k.box(o.glow, 0.05, 0.036, 0.12, s * 0.3, 0.034, 0)); } else for (let i = 0; i < 6; i++) k.ring('steel', 0.02, 0.005, 0.38 + i * 0.03, 0.02, 0.02 * (i % 2), i % 2 ? Math.PI / 2 : 0.4);
  }

  function gauntlet(k, o = {}) {
    k.lathe('bronze', [[0.042, 0], [0.056, 0.05], [0.066, 0.24], [0.06, 0.3]], 0, 0.09, -0.15, Math.PI / 2, 1, 0.86); [0.02, 0.14, 0.26].forEach(z => k.ring('dark', 0.066, 0.008, 0, 0.09, z - 0.13));
    if (o.computer) { k.box('dark', 0.1, 0.04, 0.19, 0, 0.155, -0.01); for (let i = 0; i < 4; i++) k.box('glowRed', 0.07, 0.006, 0.026, 0, 0.177, -0.07 + i * 0.04); k.box('bronze', 0.1, 0.012, 0.16, -0.06, 0.2, -0.01, 0, 0, 1); }
    if (o.nuke) { k.cyl('dark', 0.04, 0.07, 0, 0.165, 0.07, 'z'); k.cyl('glowRed', 0.026, 0.075, 0, 0.165, 0.07, 'z'); }
    if (o.blades) for (let i = 0; i < o.blades; i++) { const x = o.blades > 1 ? (i - 0.5) * 0.045 : 0, L = o.len || 0.46; k.plate('steel', [[0, -0.014], [L * 0.75, -0.012], [L, 0.02 + L * 0.06], [L * 0.7, 0.024 * (o.wide || 1)], [0, 0.018 * (o.wide || 1)]], 0.006, x, 0.155, 0.1, 0, -Math.PI / 2, 0); k.box('dark', 0.03, 0.045, 0.14, x, 0.155, 0.05); }
    if (o.launcher) { k.box('dark', 0.08, 0.05, 0.2, 0, 0.16, 0.03); for (let i = 0; i < 3; i++) { k.cyl('steel', 0.009, 0.22, (i - 1) * 0.024, 0.165, 0.05, 'z'); k.cone('steel', [(i - 1) * 0.024, 0.165, 0.15], [0, 0, 1], 0.008, 0.06); } }
  }

  function shoulderCannon(k, o = {}) {
    const n = o.count || 1; k.ell('bronze', 0.16 * n, 0.05, 0.14, 0, 0.06, 0);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.3; k.seg('dark', [x, 0.08, -0.05], [x, 0.24, -0.1], 0.025); k.ell('dark', 0.04, 0.04, 0.04, x, 0.24, -0.1); k.ell('bronze', 0.055, 0.055, 0.13, x, 0.27, 0); k.seg('dark', [x, 0.27, 0.08], [x, 0.27, 0.3], 0.034, 0.022); [0.14, 0.2, 0.26].forEach(z => k.ring('steel', 0.034, 0.006, x, 0.27, z)); k.cyl('glowBlue', 0.017, 0.01, x, 0.27, 0.3, 'z'); k.tube('rubber', [[x, 0.25, -0.12], [x + 0.08, 0.16, -0.18], [x + 0.03, 0.06, -0.12]], 0.01); }
  }

  function disc(k, o = {}) {
    const n = o.blades || 0, r = 0.13; k.lathe('bronze', [[0.005, 0.014], [r * 0.5, 0.012], [r * 0.94, 0.003], [r * 0.94, -0.003], [r * 0.5, -0.012], [0.005, -0.014]], 0, 0.16, 0, Math.PI / 2);
    if (n) for (let i = 0; i < n; i++) k.plate('steel', [[-0.02, 0.06], [0.03, 0.06], [0.02, 0.17], [-0.035, 0.21]], 0.005, 0, 0.16, 0, 0, 0, i / n * Math.PI * 2);
    else { k.ring('steel', r * 0.96, 0.006, 0, 0.16, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.ell('dark', 0.018, 0.018, 0.017, Math.cos(a) * 0.075, 0.16 + Math.sin(a) * 0.075, 0); } }
    k.cyl('glowRed', 0.018, 0.032, 0, 0.16, 0, 'z');
  }

  function cryopod(k) {
    k.prism('white', [[-1.1, 0.1], [1.1, 0.1], [1.2, 0.5], [1.05, 0.72], [-1.05, 0.72], [-1.2, 0.5]], 0.98, { taper: 0.9 }); k.ell('glass', 0.4, 0.34, 0.98, 0, 0.72, 0); k.box('cloth', 0.62, 0.08, 1.9, 0, 0.71, 0);
    [-0.95, 0, 0.95].forEach(z => k.ring('steel', 0.41, 0.022, 0, 0.72, z)); k.pair(s => { k.box('glowBlue', 0.02, 0.05, 1.8, s * 0.49, 0.42, 0); k.box('dark', 0.1, 0.1, 2.1, s * 0.4, 0.05, 0); }); k.box('dark', 0.5, 0.34, 0.12, 0, 0.62, -1.2, -0.3, 0, 0); k.box('glowGreen', 0.34, 0.14, 0.02, 0, 0.68, -1.27, -0.3, 0, 0);
    k.tube('rubber', [[0.36, 0.3, -1.15], [0.55, 0.1, -1.4], [0.3, 0.04, -1.7]], 0.04);
  }

  const mannequin = type => k => { const m = k.F.createHuman(type); m.scale.setScalar(1.82 / 4.25); k.root.add(m); };
  const vial = (k, m, x, y, z, r, h) => { k.cyl('glass', r, h, x, y, z); k.cyl(m, r * 0.8, h * 0.8, x, y - h * 0.05, z); k.cyl('steel', r * 0.7, h * 0.16, x, y + h * 0.56, z); };
  const pole = (k, end) => { shaft(k, 'steel', 1.7, 0.016); wrap(k, 0.2, 0.42, 0.019); wrap(k, 0.8, 1, 0.019); end(); };
  const axeHead = (k, y, s, m, w = 0.17, h = 0.2) => k.plate(m, [[0, h * 0.24], [s * w * 0.6, h * 0.36], [s * w, h * 0.62], [s * w * 1.06, 0], [s * w, -h * 0.62], [s * w * 0.6, -h * 0.3], [0, -h * 0.24]], 0.014, 0, y, 0);

  const EQUIPMENT = {
    '357-magnum-revolver': k => revolver(k, { L: 0.26 }), 'frontier-revolver': k => revolver(k, { L: 0.32 }),
    'access-tuner': k => device(k, { w: 0.14, h: 0.13, paint: 'yellow', antenna: 0.2, plug: true }),
    'ak-4047-pulse-rifle': k => gun(k, { L: 0.92, wood: true, mag: 'curved', launcher: true }),
    'am-16-gruppa': k => gun(k, { L: 0.98, paint: 'green', mag: 'curved', scope: 0.14, brake: 1.8 }),
    'ammo-satchel': k => { k.prism('cloth', [[-0.08, 0], [0.08, 0], [0.09, 0.2], [-0.07, 0.24]], 0.3, { bevel: 0.03 }); k.prism('cloth', [[0.06, 0.1], [0.1, 0.1], [0.1, 0.24], [-0.06, 0.26]], 0.31, { bevel: 0.01 }); k.pair(s => k.box('steel', 0.03, 0.04, 0.014, s * 0.08, 0.12, 0.105)); k.tube('cloth', [[-0.14, 0.2, 0], [-0.18, 0.5, 0], [0.18, 0.5, 0], [0.14, 0.2, 0]], 0.014); for (let i = 0; i < 4; i++) k.box('dark', 0.03, 0.1, 0.05, -0.09 + i * 0.06, 0.24, -0.01); },
    'ape-suit': mannequin('weyland_ape_suit_specialist'),
    'atarax-control-rig': k => { sphereHelmet(k, { paint: 'dark', visor: true, neuro: true, collar: true }); k.box('dark', 0.34, 0.03, 0.3, 0, -0.02, 0); },
    'bolt-gun': k => gun(k, { L: 0.62, paint: 'yellow', stock: 'none', shroud: false, bore: 0.024, brake: 1.6, mag: 'box', reach: 0.24, handle: true }),
    'catch-pole': k => pole(k, () => { k.ring('steel', 0.15, 0.008, 0, 1.86, 0); k.cyl('dark', 0.026, 0.1, 0, 1.68, 0); k.seg('dark', [0.03, 0.7, 0], [0.03, 1.68, 0], 0.004); }),
    'colony-beacon': k => beacon(k), 'combat-knife': k => blade(k, 'steel', { L: 0.19, w: 0.034, clip: 0.7 }), 'compound-bow': k => bow(k),
    'cryo-lance': k => gun(k, { L: 1.15, paint: 'white', stock: 'none', tank: 'white', glow: 'glowBlue', mag: 'none', dish: true }),
    'cryo-mine': k => mine(k, { paint: 'white', glow: 'glowBlue', legs: 3 }),
    'cutting-torch': k => gasTorch(k, { paint: 'red', glow: 'glowAmber' }),
    'dkt-59-misha': k => gun(k, { L: 1.3, paint: 'green', wood: true, scope: 0.26, bipod: true, bore: 0.014, brake: 2.2, reach: 0.44 }),
    'drone-controller': k => { k.prism('dark', [[-0.05, 0.03], [0.05, 0.03], [0.06, 0.07], [-0.05, 0.09]], 0.24, { bevel: 0.015 }); k.box('glowGreen', 0.13, 0.075, 0.006, 0, 0.082, 0, -1.4, 0, 0); k.pair(s => { k.cyl('steel', 0.007, 0.035, s * 0.09, 0.1, 0.01); k.ell('rubber', 0.015, 0.009, 0.015, s * 0.09, 0.118, 0.01); k.seg('dark', [s * 0.1, 0.08, -0.05], [s * 0.13, 0.24, -0.06], 0.004, 0.002); k.prism('rubber', [[-0.03, 0], [0.04, 0], [0.04, 0.05], [-0.03, 0.05]], 0.04, { x: s * 0.11 }); }); },
    'eds-93-zadak-plasma-discharger': k => gun(k, { L: 0.86, paint: 'green', h: 0.13, w: 0.08, glow: 'glowBlue', mag: 'drum', bore: 0.022 }),
    'electroshock-trap': k => jawTrap(k, { glow: 'glowBlue' }), 'es-4-electroshock-pistol': k => pistol(k, { paint: 'yellow', glow: 'glowBlue' }),
    'evi-87-zvezda-plasma-rifle': k => gun(k, { L: 1.02, paint: 'green', glow: 'glowRed', scope: 0.14, tank: 'steel', mag: 'none' }),
    'f44aa-pulse-rifle': k => gun(k, { L: 0.88, paint: 'white', trim: 'black', scope: 0.12, launcher: true, stock: 'wire' }),
    'fire-axe': k => { shaft(k, 'red', 0.88, 0.017); wrap(k, 0.06, 0.24, 0.018); axeHead(k, 0.78, 1, 'steel'); k.cone('steel', [0, 0.78, 0], [-1, -0.12, 0], 0.024, 0.15); },
    'flashlight': k => torch(k), 'foundry-nailgun': k => { gun(k, { L: 0.5, paint: 'orange', stock: 'none', shroud: false, mag: 'none', reach: 0.16, h: 0.12, w: 0.08, bore: 0.018 }); k.box('dark', 0.03, 0.05, 0.24, 0, -0.03, 0.12, 0.5, 0, 0); k.tube('rubber', [[0, -0.12, -0.06], [0, -0.17, -0.12], [0.1, -0.18, -0.3]], 0.01); },
    'harpoon-gun': k => gun(k, { L: 1, paint: 'yellow', spear: true, shroud: false, mag: 'none', bore: 0.02, stock: 'wire', tank: 'steel' }),
    'hazmat-suit': mannequin('uscm_hazmat_tech'), 'pressure-suit': mannequin('spacesuit'), 'compression-suit': mannequin('spacesuit'),
    'heavy-pulse-rifle': k => gun(k, { L: 1.1, paint: 'olive', h: 0.12, w: 0.075, mag: 'drum', launcher: true, bipod: true, bore: 0.017 }),
    'heckler-koch-vp70': k => pistol(k, { L: 0.2, stock: true }), 'vp70-combat-pistol': k => pistol(k, { L: 0.21, comp: true }),
    'incinerator-fuel-pack': k => pack(k, { tanks: 'red' }),
    'ithaca-model-37': k => gun(k, { L: 0.86, wood: true, pump: true, shroud: false, mag: 'tube', stock: 'none', bore: 0.013 }),
    'kit-de-confinement-biologique': k => { carryCase(k, { w: 0.5, h: 0.32, d: 0.26, paint: 'yellow', cross: 'red' }); k.pair(s => vial(k, 'glowGreen', s * 0.33, 0.13, 0, 0.045, 0.22)); },
    'kramer-short-barrel': k => gun(k, { L: 0.6, stock: 'wire', reach: 0.2, mag: 'curved' }),
    'l33-pike': k => gun(k, { L: 1.28, paint: 'grey', glow: 'glowRed', scope: 0.2, mag: 'none', h: 0.12, reach: 0.44 }),
    'l59-minigun': k => gun(k, { L: 1.12, paint: 'grey', barrels: 6, bore: 0.013, shroud: false, stock: 'none', mag: 'box', h: 0.16, w: 0.13, handle: true }),
    'lem-mp11-stormsurge': k => gun(k, { L: 0.56, paint: 'navy', reach: 0.2, stock: 'wire', scope: 0.08 }),
    'm12-rpg': k => launcher(k, { L: 1.05, warhead: true }), 'm5-rpg': k => launcher(k, { L: 1.2, r: 0.065 }), 'm6b-rocket-launcher': k => launcher(k, { L: 1.15, tubes: 2, paint: 'grey' }), 'm83-sadar': k => launcher(k, { L: 1.02, r: 0.05 }),
    'm240-incinerator-unit': k => gun(k, { L: 0.92, paint: 'olive', flame: true, tank: 'olive', mag: 'none', stock: 'none', bore: 0.013 }),
    'm3-personnel-armor': k => armour(k), 'black-camo-armor-set': k => armour(k, { paint: 'black' }), 'ripper-xenoarmor': k => armour(k, { paint: 'black', spikes: true }), 'smartgun-harness': k => armour(k, { paint: 'dark', harness: true }),
    'm37a2-pump-shotgun': k => gun(k, { L: 0.95, pump: true, shroud: false, mag: 'tube', bore: 0.013 }),
    'm39-submachine-gun': k => gun(k, { L: 0.6, paint: 'grey', reach: 0.22, stock: 'wire' }),
    'm40-hedp-grenade': k => grenade(k), 'm94-impact-grenade': k => grenade(k, { paint: 'grey', glow: 'glowRed', r: 0.034, h: 0.09 }),
    'm41a-pulse-rifle': k => gun(k, { L: 0.86, paint: 'green', trim: 'green', launcher: true, handle: true, stock: 'wire', h: 0.1 }),
    'm41a2-pulse-rifle': k => gun(k, { L: 0.9, paint: 'black', launcher: true, handle: true, scope: 0.1, h: 0.1 }),
    'm42a-scope-rifle': k => gun(k, { L: 1.25, paint: 'olive', scope: 0.3, bipod: true, reach: 0.44, brake: 2 }),
    'm4a3-service-pistol': k => pistol(k, { L: 0.2, wood: true }), 'mark-7-mod-2-cqb-pistol': k => pistol(k, { L: 0.22, paint: 'grey', comp: true }),
    'm51-breaching-scattergun': k => gun(k, { L: 0.72, paint: 'olive', pump: true, shroud: false, mag: 'drum', bore: 0.016, brake: 2, stock: 'none' }),
    'm56-smartgun': k => gun(k, { L: 1.22, paint: 'dark', h: 0.13, w: 0.09, mag: 'drum', scope: 0.12, stock: 'none', handle: true, bore: 0.015, brake: 2, reach: 0.42 }),
    'maintenance-jack': k => { shaft(k, 'orange', 0.62, 0.022); wrap(k, 0.05, 0.22, 0.024); k.box('steel', 0.09, 0.1, 0.06, 0, 0.66, 0); k.pair(s => k.prism('steel', [[-0.02, 0.7], [0.02, 0.7], [0.014, 0.8], [-0.014, 0.8]], 0.024, { x: s * 0.03 })); k.cyl('dark', 0.02, 0.09, 0, 0.64, 0, 'z'); },
    'medkit': k => carryCase(k, { w: 0.34, h: 0.24, paint: 'white', cross: 'red' }), 'medikit': k => carryCase(k, { w: 0.24, h: 0.16, d: 0.08, paint: 'white', cross: 'red' }), 'trauma-kit': k => carryCase(k, { w: 0.44, h: 0.3, d: 0.18, paint: 'red', cross: 'white' }), 'synthetic-repair-kit': k => { carryCase(k, { w: 0.4, h: 0.26, paint: 'white', gauge: 'glowBlue' }); k.pair(s => vial(k, 'bone', s * 0.26, 0.1, 0, 0.03, 0.17)); }, 'welding-kit': k => { carryCase(k, { w: 0.4, h: 0.28, paint: 'orange', coil: true }); k.pair(s => k.cyl(s > 0 ? 'red' : 'teal', 0.05, 0.4, s * 0.06, 0.2, -0.13)); },
    'microburst': k => launcher(k, { L: 0.72, tubes: 4, r: 0.034, paint: 'grey' }), 'motion-tracker': motionTracker, 'motion-detector': motionTracker,
    'n79-eva-laser': k => gun(k, { L: 0.8, paint: 'white', glow: 'glowRed', shroud: false, mag: 'none', stock: 'wire' }),
    'neuro-link-disruptor': k => gun(k, { L: 0.64, paint: 'navy', dish: true, glow: 'glowBlue', stock: 'none', mag: 'none' }), 'neuro-link-helmet': k => sphereHelmet(k, { paint: 'navy', visor: true, neuro: true }),
    'p-649-hel': k => gun(k, { L: 1.05, paint: 'grey', glow: 'glowRed', tank: 'dark', mag: 'none', h: 0.12, w: 0.08 }),
    'pathogen-containment-projector': k => gun(k, { L: 0.9, paint: 'yellow', glow: 'glowGreen', dish: true, tank: 'yellow', mag: 'none', h: 0.12 }),
    'pathogen-scanner': k => device(k, { paint: 'yellow', probe: true }), 'scanner-biologique': k => device(k, { paint: 'white', probe: true }), 'temperature-scanner': k => device(k, { w: 0.08, glow: 'glowAmber', probe: true }), 'body-heat-temp-meter': k => device(k, { w: 0.07, h: 0.14, paint: 'white', glow: 'glowRed' }),
    'plasma-rifle': k => gun(k, { L: 0.96, paint: 'black', glow: 'glowBlue', h: 0.12, w: 0.07, scope: 0.12 }),
    'portable-battery': k => carryCase(k, { w: 0.3, h: 0.26, d: 0.2, paint: 'grey', gauge: 'glowGreen', ports: true }),
    'portable-quarantine': k => { [-0.9, 0, 0.9].forEach(z => k.tube('orange', [[-1, 0.05, z], [-0.85, 1.4, z], [0, 1.95, z], [0.85, 1.4, z], [1, 0.05, z]], 0.045)); k.lathe('glass', [[1, 0], [0.98, 0.5], [0.8, 1.4], [0.01, 1.9]], 0, 0.03, 0); k.box('orange', 2.1, 0.08, 2.1, 0, 0.04, 0); carryCase(k, { w: 0.4, h: 0.4, d: 0.3, paint: 'yellow', gauge: 'glowGreen' }); },
    'portable-sentry': k => sentry(k, { paint: 'olive' }), 'ua-571-c-sentry-gun': k => sentry(k), 'sentry-gun': k => sentry(k),
    'ppz-49-vol': k => gun(k, { L: 0.8, wood: true, mag: 'drum', reach: 0.3 }), 'rapid-responder': k => gun(k, { L: 0.66, paint: 'navy', reach: 0.24, scope: 0.1, mag: 'curved', stock: 'wire' }),
    'rebreather': mask, 'masque-etanche': mask,
    'reef-caster': k => gun(k, { L: 0.95, paint: 'teal', spear: true, tank: 'teal', mag: 'none', bore: 0.02 }), 'ripper-acid-projector': k => gun(k, { L: 0.94, paint: 'black', glow: 'glowGreen', flame: true, tank: 'green', mag: 'none' }),
    'seismic-surveyor': k => { tripod(k, 0.5, 0.42, 'orange'); k.cyl('orange', 0.13, 0.22, 0, 0.62, 0); k.box('dark', 0.2, 0.14, 0.03, 0, 0.64, 0.13, -0.3, 0, 0); k.box('glowGreen', 0.16, 0.1, 0.032, 0, 0.64, 0.131, -0.3, 0, 0); k.cyl('steel', 0.025, 0.5, 0, 0.26, 0); k.cone('steel', [0, 0.05, 0], [0, -1, 0], 0.03, 0.05); },
    'signal-jammer': k => { carryCase(k, { w: 0.34, h: 0.24, d: 0.16, paint: 'black', gauge: 'glowRed' }); for (let i = 0; i < 5; i++) k.seg('dark', [-0.12 + i * 0.06, 0.24, -0.04], [-0.14 + i * 0.07, 0.56 - Math.abs(i - 2) * 0.05, -0.04], 0.009, 0.006); },
    'smith-wesson-model-39': k => pistol(k, { L: 0.19, paint: 'steel', wood: true }),
    'sonic-harpoon': k => gun(k, { L: 1.05, paint: 'grey', spear: true, glow: 'glowBlue', mag: 'none' }),
    'stun-baton': k => { shaft(k, 'dark', 0.6, 0.018); wrap(k, 0.02, 0.18, 0.02); [0.4, 0.46, 0.52, 0.58].forEach(y => k.ring('glowBlue', 0.02, 0.004, 0, y, 0, Math.PI / 2)); k.pair(s => k.cone('steel', [s * 0.009, 0.6, 0], [0, 1, 0], 0.004, 0.026)); },
    'svat-92-sokol': k => gun(k, { L: 1.2, paint: 'green', wood: true, scope: 0.24, reach: 0.42, brake: 1.7 }),
    'thunderbolt-mk-2-autocannon': k => gun(k, { L: 1.6, paint: 'olive', h: 0.18, w: 0.14, bore: 0.026, brake: 2, mag: 'box', bipod: true, stock: 'none', handle: true, reach: 0.46 }),
    'type-21-tactical-shotgun': k => gun(k, { L: 0.9, paint: 'green', pump: true, mag: 'tube', shroud: false, bore: 0.014 }), 'type-76-auto-shotgun': k => gun(k, { L: 0.92, paint: 'green', mag: 'drum', bore: 0.017 }), 'type-88-heavy-assault-rifle': k => gun(k, { L: 1, paint: 'green', mag: 'curved', h: 0.11, scope: 0.12, launcher: true }), 'type-99-incinerator': k => gun(k, { L: 0.98, paint: 'green', flame: true, tank: 'green', mag: 'none' }),
    'x45-bombard': k => gun(k, { L: 0.82, paint: 'olive', bore: 0.036, shroud: false, mag: 'drum', h: 0.12, w: 0.09 }),
    // Yautja
    'acid_solvent': k => { vial(k, 'glowBlue', 0, 0.09, 0, 0.034, 0.14); k.pair(s => k.tube('bronze', [[s * 0.03, 0.01, 0], [s * 0.05, 0.09, 0], [s * 0.026, 0.18, 0]], 0.007)); k.cyl('bronze', 0.04, 0.02, 0, 0.012, 0); },
    'alpha_sickle': k => { shaft(k, 'bone', 0.46, 0.017); wrap(k, 0.04, 0.2, 0.019); k.plate('bone', [[0, -0.03], [0.14, 0.1], [0.3, 0.09], [0.4, -0.05], [0.31, 0.16], [0.14, 0.18], [0, 0.05]], 0.014, 0, 0.44, 0); },
    'audio_lure': k => { mine(k, { r: 0.07, paint: 'bronze', legs: 3 }); for (let i = 0; i < 3; i++) k.ring('dark', 0.02 + i * 0.014, 0.003, 0, 0.09, 0, Math.PI / 2); },
    'bear_trap': k => jawTrap(k), 'broadsword': k => blade(k, 'steel', { L: 0.95, w: 0.085, grip: 0.24, thick: 0.012 }), 'katana': k => blade(k, 'steel', { L: 0.74, w: 0.032, grip: 0.26, curve: 0.06, clip: 0.94 }),
    'burner_rifle': k => gun(k, { L: 1.02, paint: 'bronze', glow: 'glowBlue', mag: 'none', h: 0.12, w: 0.08, dish: true }),
    'cloak': k => { gauntlet(k, { computer: true }); for (let i = 0; i < 3; i++) k.ring('glowBlue', 0.08 + i * 0.012, 0.003, 0, 0.09, -0.08 + i * 0.09); },
    'combistick': k => { shaft(k, 'steel', 1.9, 0.017); k.cyl('bronze', 0.027, 0.42, 0, 0.95, 0); wrap(k, 0.78, 1.12, 0.028); [0, 1.9].forEach((y, i) => k.cone('steel', [0, y, 0], [0, i ? 1 : -1, 0], 0.022, 0.24)); k.root.position.y = 0.24; },
    'compound_bow': k => bow(k, { paint: 'bronze', alien: true }), 'crossbow': crossbow,
    'daggers': k => k.pair(s => { const n = k.root.children.length; blade(k, 'steel', { L: 0.26, w: 0.04, grip: 0.12, curve: s * 0.04, clip: 0.6 }); k.root.children.slice(n).forEach(c => { c.position.x += s * 0.1; }); }),
    'dual_caster': k => shoulderCannon(k, { count: 2 }), 'wolf_dual_plasma_2007': k => shoulderCannon(k, { count: 2 }), 'plasma_caster': k => shoulderCannon(k),
    'emp_mine': k => mine(k, { paint: 'bronze', glow: 'glowBlue', legs: 4 }), 'plasma_mines': k => [-0.24, 0, 0.24].forEach((x, i) => { const n = k.root.children.length; mine(k, { r: 0.09, paint: 'bronze', legs: 3 }); k.root.children.slice(n).forEach(c => { c.position.x += x; c.position.z += i === 1 ? 0.14 : 0; }); }),
    'feral_shield': k => { k.lathe('bone', [[0.01, 0.07], [0.2, 0.05], [0.34, 0.01], [0.37, -0.02]], 0, 0.42, 0, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.plate('steel', [[-0.04, 0.33], [0.04, 0.33], [0.015, 0.45]], 0.01, 0, 0.42, 0, 0, 0, a); } k.ring('dark', 0.2, 0.012, 0, 0.42, 0.055); k.ell('dark', 0.06, 0.06, 0.03, 0, 0.42, 0.07); },
    'gatling_plasma': k => gun(k, { L: 1.25, paint: 'bronze', barrels: 5, bore: 0.017, shroud: false, glow: 'glowBlue', mag: 'drum', h: 0.17, w: 0.13, handle: true, stock: 'none' }),
    'glaive': k => { shaft(k, 'dark', 1.7, 0.018); wrap(k, 0.6, 1.05, 0.021); k.plate('steel', [[-0.02, 0], [0.05, 0.04], [0.1, 0.24], [0.03, 0.52], [-0.02, 0.3]], 0.012, 0, 1.66, 0); k.plate('steel', [[-0.02, 0], [0.02, 0], [0.05, -0.2], [-0.03, -0.12]], 0.012, 0, 0.06, 0); },
    'medicomp': k => { carryCase(k, { w: 0.3, h: 0.16, d: 0.12, paint: 'bronze' }); for (let i = 0; i < 4; i++) vial(k, i % 2 ? 'glowGreen' : 'glowBlue', -0.09 + i * 0.06, 0.2, 0, 0.016, 0.09); },
    'netgun': k => gun(k, { L: 0.5, paint: 'bronze', bore: 0.05, shroud: false, stock: 'none', mag: 'none', h: 0.11, w: 0.09, reach: 0.22 }),
    'nuke_gauntlet': k => gauntlet(k, { computer: true, nuke: true }), 'self_destruct': k => gauntlet(k, { computer: true, nuke: true }), 'wrist_computer': k => gauntlet(k, { computer: true }), 'wristblades': k => gauntlet(k, { blades: 2 }), 'single_scythe': k => gauntlet(k, { blades: 1, len: 0.72, wide: 1.6 }), 'super_cleaver': k => gauntlet(k, { blades: 1, len: 0.6, wide: 5 }), 'feral_bolt_launcher_2022': k => gauntlet(k, { launcher: true }),
    'pirate_hook': k => { k.lathe('dark', [[0.03, 0], [0.055, 0.02], [0.06, 0.12], [0.03, 0.15]], 0, 0, 0); k.tube('steel', [[0, 0.14, 0], [0, 0.22, 0], [0.07, 0.31, 0], [0.13, 0.22, 0], [0.07, 0.15, 0]], 0.012); k.cone('steel', [0.072, 0.152, 0], [-1, -0.3, 0], 0.013, 0.05); },
    'plasma_pistol': k => pistol(k, { L: 0.26, paint: 'bronze', glow: 'glowBlue', comp: true }), 'plasma_turret': k => sentry(k, { paint: 'bronze', plasma: true }),
    'plasma_whip': k => { const p = Array.from({ length: 40 }, (_, i) => { const t = i / 39; return [Math.sin(t * 11) * (0.12 + t * 0.4), 0.03 + 0.25 * Math.pow(1 - t, 6), Math.cos(t * 11) * (0.12 + t * 0.4)]; }); k.tube('glowRed', p, 0.008); p.forEach((q, i) => { if (i > 6) k.ell('bone', 0.026 - i * 0.0004, 0.016, 0.022, ...q); }); k.seg('dark', p[0], [p[0][0], 0.46, p[0][2]], 0.017); },
    'shuriken': k => disc(k, { blades: 6 }), 'smart_disc': k => disc(k),
    'speargun': k => gun(k, { L: 0.92, paint: 'bronze', spear: true, glow: 'glowRed', mag: 'none', stock: 'none' }), 'thermal_mask': biomask,
    'tri_maul': k => { shaft(k, 'dark', 1.1, 0.02); wrap(k, 0.08, 0.36, 0.022); for (let i = 0; i < 3; i++) k.plate('steel', [[0.02, -0.08], [0.2, -0.02], [0.24, 0.13], [0.1, 0.13], [0.02, 0.08]], 0.016, 0, 1, 0, 0, i * 2.094, 0); k.ell('bronze', 0.05, 0.08, 0.05, 0, 1, 0); },
    'viking_axe': k => { shaft(k, 'brown', 1.15, 0.021); wrap(k, 0.1, 0.4, 0.023); axeHead(k, 1.02, 1, 'steel', 0.24, 0.32); axeHead(k, 1.02, -1, 'steel', 0.24, 0.32); k.cone('steel', [0, 1.14, 0], [0, 1, 0], 0.022, 0.12); },
    'war_club': k => { k.seg('bone', [0, 0, 0], [0, 0.78, 0], 0.02, 0.05); k.ell('bone', 0.075, 0.12, 0.07, 0, 0.84, 0); wrap(k, 0.04, 0.24, 0.026); for (let i = 0; i < 12; i++) { const a = i * 2.4; k.cone('bone', [Math.cos(a) * 0.055, 0.74 + i * 0.016, Math.sin(a) * 0.055], [Math.cos(a), 0.2, Math.sin(a)], 0.013, 0.075); } },
    'tri_laser_targeting': k => { k.box('bronze', 0.09, 0.07, 0.14, 0, 0.06, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 0.022, y = 0.06 + Math.sin(a) * 0.022; k.cyl('dark', 0.012, 0.05, x, y, 0.08, 'z'); k.cyl('glowRed', 0.007, 0.056, x, y, 0.08, 'z'); k.seg('glowRed', [x, y, 0.1], [x * 0.3, 0.06 + (y - 0.06) * 0.3, 0.7], 0.0012); } },
    // HIVE ASCENSION
    'balise-de-pistage': k => { mine(k, { r: 0.05, paint: 'dark', glow: 'glowGreen' }); k.seg('dark', [0.03, 0.06, 0], [0.03, 0.2, 0], 0.003); }, 'balise-lumineuse': k => beacon(k, { glow: 'glowGreen' }),
    'canon-gyrostabilise-vigie': k => gun(k, { L: 1.3, paint: 'grey', h: 0.15, w: 0.11, mag: 'box', scope: 0.14, stock: 'none', handle: true, bore: 0.018, brake: 2.2 }),
    'capteur-optique': k => { k.box('dark', 0.1, 0.07, 0.12, 0, 0.12, 0); k.cyl('steel', 0.032, 0.06, 0, 0.12, 0.08, 'z'); k.cyl('glass', 0.026, 0.066, 0, 0.12, 0.08, 'z'); k.cyl('glowRed', 0.006, 0.02, 0.036, 0.145, 0.055, 'z'); k.cyl('dark', 0.02, 0.08, 0, 0.05, 0); k.cyl('dark', 0.06, 0.016, 0, 0.008, 0); },
    'carabine-cinetique-r-9': k => gun(k, { L: 0.8, paint: 'navy', trim: 'black', scope: 0.1 }), 'fusil-automatique-k-12': k => gun(k, { L: 0.95, paint: 'black', mag: 'curved', scope: 0.12, launcher: true }),
    'cle-a-choc': k => { gun(k, { L: 0.42, paint: 'orange', stock: 'none', shroud: false, mag: 'none', h: 0.11, w: 0.085, bore: 0.02, reach: 0.16 }); k.box('dark', 0.08, 0.06, 0.12, 0, -0.14, -0.05); },
    'detecteur-inertiel': k => device(k, { w: 0.13, h: 0.15, paint: 'navy', antenna: 0.4 }), 'filet-electrostatique': net,
    'injecteur-sedatif': k => { k.cyl('glass', 0.016, 0.12, 0, 0.05, 0, 'z'); k.cyl('glowGreen', 0.012, 0.1, 0, 0.05, 0, 'z'); k.cyl('steel', 0.019, 0.02, 0, 0.05, 0.065, 'z'); k.seg('steel', [0, 0.05, 0.07], [0, 0.05, 0.14], 0.002, 0.001); k.prism('dark', [[-0.09, 0.03], [-0.055, 0.03], [-0.055, 0.07], [-0.09, 0.07]], 0.03); k.prism('dark', [[-0.07, 0.035], [-0.04, 0.035], [-0.06, -0.05], [-0.09, -0.05]], 0.024); },
    'interface-de-maintenance': k => device(k, { w: 0.2, h: 0.14, paint: 'orange', glow: 'glowAmber', plug: true }), 'lampe-de-travail': k => { k.box('dark', 0.24, 0.02, 0.16, 0, 0.01, 0); k.tube('dark', [[-0.1, 0.02, 0], [-0.12, 0.16, 0], [-0.1, 0.2, 0]], 0.009); k.tube('dark', [[0.1, 0.02, 0], [0.12, 0.16, 0], [0.1, 0.2, 0]], 0.009); k.box('yellow', 0.2, 0.15, 0.08, 0, 0.19, 0, -0.25, 0, 0); k.box('glowAmber', 0.17, 0.12, 0.01, 0, 0.18, 0.045, -0.25, 0, 0); },
    'lance-thermique-t-4': k => gun(k, { L: 1.3, paint: 'orange', flame: true, shroud: false, mag: 'none', tank: 'red', stock: 'none', bore: 0.015, reach: 0.5 }),
    'magasin-limite': k => { k.prism('dark', [[-0.03, 0], [0.03, 0], [0.036, 0.17], [-0.024, 0.17]], 0.03, { bevel: 0.004 }); for (let i = 0; i < 2; i++) k.cyl('bronze', 0.0055, 0.05, (i - 0.5) * 0.009, 0.178, 0.004, 'z'); k.box('glowRed', 0.031, 0.05, 0.006, 0, 0.09, 0.028); },
    'perche-de-contention': k => pole(k, () => k.pair(s => k.tube('steel', [[0, 1.7, 0], [s * 0.17, 1.76, 0], [s * 0.17, 1.98, 0], [s * 0.07, 2.06, 0]], 0.013))),
    'pinces-industrielles': k => k.pair(s => { k.tube('red', [[s * 0.1, 0, 0], [s * 0.075, 0.2, 0], [s * -0.012, 0.36, 0]], 0.014); k.plate('steel', [[0, 0], [s * 0.05, 0.05], [s * 0.012, 0.15], [0, 0.13]], 0.02, 0, 0.35, 0); k.cyl('dark', 0.022, 0.04, 0, 0.35, 0, 'z'); }),
    'projecteur-uv': k => { tripod(k, 0.9, 0.42); k.box('dark', 0.34, 0.22, 0.12, 0, 1.18, 0); k.box('glowBlue', 0.3, 0.18, 0.012, 0, 1.18, 0.062); k.pair(s => k.box('dark', 0.014, 0.24, 0.12, s * 0.2, 1.18, 0.1, 0, s * 0.5, 0)); },
    'reservoir-dorsal': k => pack(k, { tanks: 'steel' }), 'visiere-de-suivi': k => { k.lathe('dark', [[0.092, 0], [0.1, 0.03], [0.095, 0.06]], 0, 0.05, 0, 0, 1, 1.15); k.ell('glass', 0.085, 0.03, 0.05, 0, 0.08, 0.075); k.box('dark', 0.03, 0.03, 0.07, 0.1, 0.1, 0.06); k.cyl('glowGreen', 0.01, 0.075, 0.1, 0.1, 0.062, 'z'); },
    // Archived prop profiles
    'compression-helmet': k => sphereHelmet(k, { paint: 'bone', visor: true, collar: true }), 'ammo-bag': k => EQUIPMENT['ammo-satchel'](k), 'headset': k => { k.tube('dark', [[-0.085, 0.09, 0], [-0.08, 0.2, 0], [0, 0.25, 0], [0.08, 0.2, 0], [0.085, 0.09, 0]], 0.008); k.pair(s => { k.cyl('dark', 0.036, 0.026, s * 0.085, 0.09, 0, 'x'); k.cyl('rubber', 0.032, 0.036, s * 0.08, 0.09, 0, 'x'); }); k.tube('dark', [[0.09, 0.08, 0.02], [0.08, 0.04, 0.08], [0.02, 0.03, 0.11]], 0.004); k.ell('rubber', 0.012, 0.01, 0.01, 0.02, 0.03, 0.11); },
    'helmet': k => sphereHelmet(k, { paint: 'olive', brim: true, camera: true }), 'knife': k => blade(k, 'steel', { L: 0.17, w: 0.03, clip: 0.72 }),
    'laptop': k => { carryCase(k, { w: 0.42, h: 0.09, d: 0.32, paint: 'olive' }); k.box('olive', 0.42, 0.03, 0.3, 0, 0.23, -0.18, 1.32, 0, 0); k.box('glowGreen', 0.32, 0.01, 0.2, 0, 0.235, -0.158, 1.32, 0, 0); for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) k.box('dark', 0.028, 0.01, 0.022, -0.14 + c * 0.035, 0.093, -0.03 + r * 0.032); },
    'shoulder-lamp': k => torch(k, { L: 0.11, r: 0.024, clip: true }), 'welding-torch': k => gasTorch(k, { paint: 'grey', glow: 'glowBlue' }), 'gas-torch': k => gasTorch(k), 'ion-torch': k => gasTorch(k, { paint: 'yellow', glow: 'glowBlue' }), 'plasma-torch': k => gasTorch(k, { paint: 'white', glow: 'glowRed' }),
    'cryopod': cryopod, 'sniper-silencer': k => { k.cyl('dark', 0.022, 0.24, 0, 0.03, 0, 'z'); for (let i = 0; i < 9; i++) k.ring('dark', 0.0225, 0.0025, 0, 0.03, -0.09 + i * 0.022); k.cyl('steel', 0.012, 0.27, 0, 0.03, -0.008, 'z'); },
    'transition-table': k => { k.box('white', 0.9, 0.1, 2.1, 0, 0.9, 0); k.box('rubber', 0.74, 0.06, 1.9, 0, 0.97, 0); k.prism('dark', [[-0.45, 0], [0.45, 0], [0.25, 0.86], [-0.25, 0.86]], 0.44); k.pair(s => { [-0.55, 0, 0.55].forEach(z => k.tube('steel', [[s * 0.4, 0.98, z], [s * 0.3, 1.12, z], [0, 1.16, z]], 0.018)); k.box('glowBlue', 0.02, 0.03, 1.9, s * 0.46, 0.9, 0); }); k.tube('white', [[0, 0.9, -1], [0, 1.6, -1.15], [0, 1.9, -0.6]], 0.05); k.cyl('white', 0.24, 0.08, 0, 1.86, -0.5); k.cyl('glowBlue', 0.18, 0.09, 0, 1.85, -0.5); },
    'backpack': k => pack(k), 'emp-mine': k => mine(k, { paint: 'orange', glow: 'glowBlue' }), 'flare': k => { k.cyl('red', 0.013, 0.2, 0, 0.1, 0); k.cyl('dark', 0.0145, 0.05, 0, 0.026, 0); k.cone('glowRed', [0, 0.2, 0], [0, 1, 0], 0.012, 0.06); }, 'flashbang': k => grenade(k, { paint: 'steel', glow: 'glowAmber', h: 0.12 }), 'smoke-bomb': k => grenade(k, { paint: 'grey', glow: 'white', h: 0.14, r: 0.034 }),
    'noisemaker': k => { grenade(k, { paint: 'yellow', glow: 'glowRed', r: 0.036, h: 0.07 }); k.lathe('dark', [[0.012, 0], [0.02, 0.02], [0.05, 0.05]], 0, 0.045, 0.03, Math.PI / 2); }, 'security-access-tuner': k => device(k, { w: 0.15, h: 0.13, paint: 'yellow', antenna: 0.24, plug: true }),
    'david8-helmet': k => sphereHelmet(k, { paint: 'white', visor: true, collar: true }), 'airlock-door-opener': k => device(k, { w: 0.12, h: 0.1, paint: 'yellow', glow: 'glowAmber', plug: true }), 'door-opener': k => device(k, { w: 0.08, h: 0.11, paint: 'orange', glow: 'glowRed' }),
    'cryoframe': k => { k.pair(s => { k.box('steel', 0.08, 2.1, 0.12, s * 0.5, 1.05, 0); for (let i = 0; i < 6; i++) k.tube('white', [[s * 0.46, 0.25 + i * 0.3, 0.02], [s * 0.3, 0.3 + i * 0.3, 0.16], [s * 0.12, 0.28 + i * 0.3, 0.18]], 0.018); k.cyl('glowBlue', 0.018, 1.8, s * 0.44, 1.05, 0.07); }); [0.05, 2.08].forEach(y => k.box('steel', 1.08, 0.1, 0.16, 0, y, 0)); k.box('dark', 0.9, 1.9, 0.04, 0, 1.06, -0.05); k.box('dark', 1.2, 0.05, 0.7, 0, 0.025, 0); },
    'laser': k => gun(k, { L: 0.46, paint: 'orange', stock: 'none', mag: 'none', glow: 'glowRed', reach: 0.24 }), 'meteor-holder': k => { k.ell('brown', 0.13, 0.1, 0.12, 0, 0.36, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); k.tube('steel', [[c * 0.24, 0.02, s * 0.24], [c * 0.26, 0.26, s * 0.26], [c * 0.13, 0.36, s * 0.13]], 0.014); } k.cyl('dark', 0.3, 0.04, 0, 0.02, 0); k.ring('glowAmber', 0.24, 0.008, 0, 0.045, 0, Math.PI / 2); },
    'microphone': k => { k.cyl('dark', 0.016, 0.13, 0, 0.09, 0); k.ell('steel', 0.024, 0.032, 0.024, 0, 0.17, 0); k.ring('dark', 0.024, 0.003, 0, 0.158, 0, Math.PI / 2); k.tube('rubber', [[0, 0.025, 0], [0.01, 0.005, 0.02], [0.06, 0.006, 0.05], [0.02, 0.006, 0.1]], 0.004); }, 'taser': k => pistol(k, { L: 0.17, paint: 'yellow', glow: 'glowBlue' }), 'xray-torch': k => torch(k, { L: 0.26, r: 0.026, paint: 'white', glow: 'glowBlue' })
  };

  // Archived profiles that show an item already modelled above.
  Object.entries({
    'flamethrower': 'm240-incinerator-unit', 'pistol': 'm4a3-service-pistol', 'pulse-rifle': 'm41a-pulse-rifle', 'shotgun': 'ithaca-model-37', 'smartgun': 'm56-smartgun', 'vasquez-pistol': 'smith-wesson-model-39',
    'rpg': 'm5-rpg', 'service-pistol': 'm4a3-service-pistol', 'sniper-rifle': 'm42a-scope-rifle', 'synthetic-stun-baton': 'stun-baton', 'revolver': '357-magnum-revolver', 'f44aa': 'f44aa-pulse-rifle'
  }).forEach(([alias, key]) => { EQUIPMENT[alias] = EQUIPMENT[key]; });
  EQUIPMENT.molotov = k => { k.lathe('glass', [[0.005, 0], [0.036, 0.004], [0.038, 0.13], [0.014, 0.19], [0.015, 0.25]], 0, 0, 0); k.cyl('glowAmber', 0.03, 0.1, 0, 0.06, 0); k.tube('bone', [[0, 0.24, 0], [0.01, 0.29, 0], [0.04, 0.27, 0.01], [0.05, 0.2, 0.01]], 0.01); };
  EQUIPMENT['pipe-bomb'] = k => { k.cyl('steel', 0.022, 0.2, 0, 0.03, 0, 'z'); [-0.1, 0.1].forEach(z => k.cyl('dark', 0.028, 0.034, 0, 0.03, z, 'z')); k.box('dark', 0.05, 0.03, 0.07, 0, 0.065, 0); k.box('glowRed', 0.03, 0.004, 0.02, 0, 0.081, 0.01); k.tube('red', [[0.02, 0.07, 0.03], [0.04, 0.05, 0.07], [0, 0.04, 0.115]], 0.003); [-0.05, 0.05].forEach(z => k.ring('rubber', 0.024, 0.005, 0, 0.03, z)); };
  EQUIPMENT['draco-double-burner'] = k => gun(k, { L: 0.8, paint: 'grey', flame: true, barrels: 2, bore: 0.014, tank: 'steel', mag: 'none', stock: 'none', handle: true });
  EQUIPMENT['lacrima99-shockrifle'] = k => gun(k, { L: 1, paint: 'grey', glow: 'glowBlue', dish: true, mag: 'none', h: 0.12, w: 0.08, handle: true });

  // -------------------------------------------------------------------------
  // ORGANISMS absent from the playable roster
  // -------------------------------------------------------------------------
  const HIDE = { color: 0xb9b2a6, roughness: 0.5 };
  function trilobite(k) {
    const m = k.F._material('skin', { color: 0xb7a694, roughness: 0.42 }), dark = k.F._material('chitinWarm', { color: 0x5b4238 }), { F, v, root } = k;
    root.add(F._ellipsoid(m, { x: 0.62, y: 0.42, z: 0.74 }, { x: 0, y: 0.72, z: -0.1 }, 'mantle', 32));
    for (let i = 0; i < 7; i++) root.add(F._ellipsoid(dark, { x: 0.5 - Math.abs(i - 3) * 0.06, y: 0.07, z: 0.14 }, { x: 0, y: 1.09 - Math.abs(i - 3) * 0.045, z: -0.62 + i * 0.17 }, 'dorsal_plate', 18));
    for (let i = 0; i < 8; i++) { // four arms per side, two long hunting arms in front
      const a = (i + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), long = s > 0.8 ? 1.5 : 1, r = 1.5 * long;
      const pts = [v(c * 0.3, 0.62, s * 0.4), v(c * 0.8, 0.66 + 0.2 * long, s * 0.85), v(c * r * 0.9, 0.24, s * r * 0.9), v(c * r * 1.25 - s * 0.2, 0.07, s * r * 1.25 + c * 0.2), v(c * r * 1.4 - s * 0.6, 0.09, s * r * 1.4 + c * 0.5)];
      root.add(F._sweptBody(m, pts, [0.17, 0.15, 0.1, 0.06, 0.02], 'tentacle', 44, 10));
      for (let j = 1; j < 8; j++) { const p = new k.T.CatmullRomCurve3(pts).getPointAt(j / 8); root.add(F._ellipsoid(dark, { x: 0.03, y: 0.025, z: 0.03 }, { x: p.x, y: p.y - 0.09 * (1 - j / 9), z: p.z }, 'sucker', 8)); }
    }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; root.add(F._coneAlong(F._material('bone'), v(Math.cos(a) * 0.15, 0.66 + Math.sin(a) * 0.12, 0.6), v(-Math.cos(a) * 0.5, -Math.sin(a) * 0.5, 1), 0.02, 0.12, 'tooth', 7)); }
    root.add(F._ring(dark, 0.19, 0.05, { x: 0, y: 0.66, z: 0.58 }, { x: 0, y: 0, z: 0 }, 'oral_ring'));
  }
  function repaint(root, color, roughness) {
    const seen = new Set();
    root.traverse(o => [].concat(o.material || []).forEach(m => { if (seen.has(m) || !/chitin|skin/.test(m.userData?.hiveMaterialKind || '')) return; seen.add(m); m.color.setHex(color); m.roughness = roughness; }));
    return root;
  }
  const caste = (name, color) => k => { const m = k.F.createAdult(name); if (color) repaint(m, color, HIDE.roughness); k.root.add(m); };
  const call = method => k => k.root.add(k.F[method]());
  const human = type => mannequin(type);

  // Registry organisms that already exist in the game under another name.
  // A mannequin carrying gear: [equipment key, x, y, z, yaw, pitch, scale].
  const geared = (type, items, color) => k => {
    mannequin(type)(k);
    if (color) repaint(k.root, color, 0.4);
    // The dossier lists its own weapon: drop the one the scanned body carries.
    const carried = []; k.root.traverse(o => { if (/^gear_/.test(o.name)) carried.push(o); });
    carried.forEach(o => { o.parent.remove(o); k.F.disposeModel(o); });
    for (const [key, x, y, z, yaw = 0, pitch = 0, scale = 1] of items) {
      const start = k.root.children.length, g = new k.T.Group();
      EQUIPMENT[key](k);
      g.add(...k.root.children.slice(start));
      g.position.set(x, y, z); g.rotation.set(pitch, yaw, 0); g.scale.setScalar(scale);
      k.root.add(g);
    }
  };
  const HAND = [-0.24, 0.98, 0.3];
  function spiderDrone(k) {
    k.lathe('grey', [[0.01, 0.2], [0.3, 0.16], [0.42, 0.02], [0.3, -0.12], [0.01, -0.16]], 0, 0.62, 0); k.cyl('dark', 0.16, 0.12, 0, 0.84, 0);
    k.seg('dark', [0, 0.86, 0.05], [0, 0.86, 0.62], 0.05, 0.035); [-0.12, 0, 0.12].forEach(x => k.cyl('glowRed', 0.032, 0.03, x, 0.66, 0.4, 'z'));
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); k.ell('dark', 0.07, 0.07, 0.07, c * 0.4, 0.6, s * 0.4); k.seg('grey', [c * 0.4, 0.6, s * 0.4], [c * 0.85, 0.95, s * 0.85], 0.05, 0.04); k.ell('dark', 0.055, 0.055, 0.055, c * 0.85, 0.95, s * 0.85); k.seg('dark', [c * 0.85, 0.95, s * 0.85], [c * 1.12, 0.03, s * 1.12], 0.04, 0.012); }
  }
  function reefPredator(k) {
    const { F, v, root } = k, hide = F._material('skin', { color: 0x3f6470, roughness: 0.3 }), pale = F._material('skin', { color: 0xa9b8ae, roughness: 0.35 }), y = 1;
    root.add(F._sweptBody(hide, [v(0, y, 1.5), v(0, y + 0.06, 0.8), v(0, y, 0), v(0.12, y, -1), v(-0.12, y, -2), v(0.05, y + 0.05, -2.7)], [0.16, 0.4, 0.46, 0.3, 0.15, 0.03], 'body', 60, 16));
    root.add(F._ellipsoid(pale, { x: 0.28, y: 0.12, z: 0.42 }, { x: 0, y: y - 0.2, z: 1.35 }, 'jaw', 20));
    k.plate('teal', [[0.4, 0.3], [-0.1, 0.72], [-0.5, 0.25]], 0.05, 0, y + 0.1, 0, 0, -Math.PI / 2, 0); k.plate('teal', [[0, 0], [-0.45, 0.5], [-0.25, 0], [-0.45, -0.45]], 0.05, 0, y + 0.05, -2.6, 0, -Math.PI / 2, 0);
    k.pair(s => { k.plate('teal', [[0, 0.3], [s * 0.8, -0.25], [s * 0.65, -0.42], [0, -0.15]], 0.05, s * 0.3, y - 0.15, 0.45, Math.PI / 2, 0, 0); k.ell('glowAmber', 0.045, 0.04, 0.05, s * 0.22, y + 0.12, 1.32); for (let i = 0; i < 7; i++) k.cone('bone', [s * (0.23 - i * 0.012), y - 0.1, 1.2 + i * 0.07], [0, i % 2 ? 1 : -1, 0.15], 0.016, 0.1); for (let i = 0; i < 4; i++) k.box('dark', 0.02, 0.2, 0.02, s * 0.4, y, 0.7 - i * 0.09, 0, 0, s * 0.15); });
  }
  const beast = (type, color, scale, tusks) => k => { const m = repaint(k.F.createHuman(type), color, 0.75); m.scale.setScalar(scale); k.root.add(m); if (tusks) { m.updateMatrixWorld(true); const b = new k.T.Box3().setFromObject(m); k.pair(s => k.cone('bone', [s * 0.07, b.max.y * 0.62, b.max.z - 0.1], [s * 0.5, 0.8, 0.5], 0.018, 0.13)); } };

  const ORGANISMS = {
    'ceto-reef-predator': reefPredator, 'korari-stalker': beast('labhound', 0x6d5a3c, 1.5), 'tantalus-tunnel-vermin': beast('labrodent', 0x57493f, 1.8), 'wild-boar-host': beast('labhound', 0x3d2d22, 1.15, true), 'red-xenomorph': caste('warrior', 0x7a1712),
    'trilobite-echo': trilobite, 'pathogen-runner': caste('runner', HIDE.color), 'deacon-line': call('createDeaconAdult'), 'deacon': call('createDeaconAdult'),
    'ovomorph': k => k.root.add(k.F.createEgg(false)), 'facehugger': call('createFacehugger'), 'ari-facehugger': call('createFacehugger'), 'royal-facehugger': call('createRoyalFacehugger'), 'chestburster': call('createChestburster'),
    'big-chap': caste('drone'), 'newborn': caste('offspring'), 'protomorph': caste('protomorph'), 'covenant-xenomorph': caste('protomorph'), 'raven': caste('winged_night_stalker'), 'kenner-snake': caste('snake_alien'), 'kenner-scorpion': caste('scorpion_drone'), 'queen-aliens': caste('queen'),
    'bombardier': geared('working_joe', [['x45-bombard', ...HAND], ['reservoir-dorsal', 0, 1, -0.28]]), 'bulwark': geared('working_joe', [['m51-breaching-scattergun', ...HAND], ['m3-personnel-armor', 0, 0.82, 0, 0, 0, 0.92]]), 'huntsman': geared('working_joe', [['m42a-scope-rifle', ...HAND]]), 'igniter': geared('working_joe', [['m240-incinerator-unit', ...HAND], ['incinerator-fuel-pack', 0, 1, -0.28]]), 'peacekeeper': geared('seegson_security_joe', [['stun-baton', -0.36, 0.78, 0.2, 0, 1.1]]), 'spider': spiderDrone,
    'aster-rho': human('weyland_research_director'), 'palimpseste': human('palimpseste'), 'mantis-4': VEHICLES['combat-power-loader'],
    'briareos-7': geared('weyland_steel_team_synth', [['m3-personnel-armor', 0, 0.62, 0]]),
    'atarax-controller': human('atarax_controller'), 'colonial-raider': human('colonial_raider'), 'cult-host': human('cult_host'), 'seegson-security': human('seegson_security'), 'upp-vanguard': human('upp_vanguard'), 'weyland-yutani-commando': human('weyland_yutani_commando'),
    'combat-synthetic': geared('weyland_steel_team_synth', [['f44aa-pulse-rifle', ...HAND]]), 'containment': human('weyland_containment_squad'), 'detonator': geared('weyland_steel_team_synth', [['portable-battery', 0, 1.02, -0.26], ['m40-hedp-grenade', 0.3, 0.8, 0.12]]), 'enforcer': geared('weyland_steel_team_synth', [['type-21-tactical-shotgun', ...HAND]]), 'heavy': geared('weyland_steel_team_synth', [['l59-minigun', ...HAND], ['m3-personnel-armor', 0, 0.82, 0, 0, 0, 0.92]]), 'incinerator': geared('weyland_steel_team_synth', [['m240-incinerator-unit', ...HAND], ['incinerator-fuel-pack', 0, 1, -0.28]]), 'sniper': geared('weyland_steel_team_synth', [['m42a-scope-rifle', ...HAND]]), 'trooper': geared('weyland_steel_team_synth', [['m41a-pulse-rifle', ...HAND]]), 'working-joe': human('working_joe')
  };

  // -------------------------------------------------------------------------
  // LOOKUP
  // -------------------------------------------------------------------------
  const PROFILE_PREFIX = /^(alien1979|aliens1986|dd|isolation|prometheus|romulus|resurrection|earth|acm|dark-descent|fireteam)-/;
  function resolve(id) {
    const key = String(id || '');
    const tail = key.startsWith('vehicle.') ? key.slice(8).replace(/^yautja\./, '') : key.replace(/^.*?\.(?=[^.]*$)/, '');
    if (key.startsWith('vehicle.')) return VEHICLES[tail] || null;
    const short = tail.replace(PROFILE_PREFIX, '');
    if (/^item\.|equipment\./.test(key)) return EQUIPMENT[tail] || EQUIPMENT[short] || EQUIPMENT[key.slice(5)] || null;
    if (key === 'ha.vessel.echo-12') return VEHICLES['echo-12-salvage-tug'];
    if (/^(bio|ha\.boss|ha\.bio|profile\.whw\.extended)\./.test(key)) return ORGANISMS[tail] || ORGANISMS[short] || caste(short.replace(/-/g, '_'));
    if (key.startsWith('ha.opposition.')) return { 'sentry-turret': k => sentry(k), 'security-drone': human('security_drone') }[tail] || human(tail.replace(/-/g, '_'));
    return null;
  }

  function create(id) {
    const build = resolve(id), F = global.HiveModelFactory;
    if (!build || !F || !global.THREE) return null;
    const k = kit(F);
    build(k);
    // Merge only the new procedural parts: reused actors keep their animation rig.
    if (!k.root.children.some(c => c.userData?.hiveProceduralModel || c.userData?.modelType)) global.HiveModelDetail?.mergeStatic?.(k.root);
    return Object.assign(stage(k.root), { name: `archive_${String(id)}` });
  }

  // Bare equipment, origin at its grip or base, to be carried by an actor.
  function part(key) {
    const build = EQUIPMENT[key];
    if (!build) return null;
    const k = kit(global.HiveModelFactory);
    build(k);
    global.HiveModelDetail?.mergeStatic?.(k.root);
    k.root.name = `gear_${key}`;
    return k.root;
  }

  // Centre an object on the ground and record its size in metres.
  function stage(object) {
    const T = global.THREE, outer = new T.Group();
    outer.add(object);
    outer.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(outer), c = box.getCenter(new T.Vector3());
    object.position.x -= c.x; object.position.y -= box.min.y; object.position.z -= c.z;
    outer.userData = { size: box.getSize(new T.Vector3()).toArray(), certified: false, dispose: () => global.HiveModelFactory.disposeModel(outer) };
    return outer;
  }

  // -------------------------------------------------------------------------
  // VIEWER: one small renderer, released when the Archives close
  // -------------------------------------------------------------------------
  function createViewer(canvas) {
    const T = global.THREE, renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.01, 400), key = new T.DirectionalLight(0xfff1de, 1.9), rim = new T.DirectionalLight(0x6fd8ff, 0.9);
    key.position.set(3, 5, 4); rim.position.set(-4, 2.5, -4);
    scene.add(key, rim, new T.HemisphereLight(0xbcd6e4, 0x20242a, 0.18));
    // Soft boxes baked into an environment map: metal and carapaces need something to reflect.
    const studio = new T.Scene(), panel = (w, h, x, y, z, level) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(level, level, level * 1.05), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
    studio.background = new T.Color(0x0d1216);
    panel(6, 4, 0, 7, 1, 3.2); panel(2, 6, -7, 2, 3, 1.7); panel(2, 6, 7, 2, -2, 1.3); panel(8, 1.5, 0, 1, -8, 0.9);
    const pmrem = new T.PMREMGenerator(renderer), environment = pmrem.fromScene(studio, 0.03);
    scene.environment = environment.texture;
    pmrem.dispose(); studio.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });

    const still = global.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
    let model = null, frame = 0, yaw = 0.7, pitch = 0.2, zoom = 1, radius = 1, height = 1, grabbed = null, last = 0;
    function draw() {
      const w = canvas.clientWidth || 400, h = canvas.clientHeight || 260;
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = Math.tan(camera.fov * Math.PI / 360);
      const d = (Math.max(height * 0.56, radius * 1.02 / camera.aspect) / half + radius * 0.7) * zoom;
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, height / 2 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
      camera.lookAt(0, height / 2, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    function loop(now) {
      frame = global.requestAnimationFrame(loop);
      if (!grabbed) yaw += Math.min(0.05, (now - last) / 1000 || 0) * 0.35;
      last = now;
      draw();
    }
    function clear() { global.cancelAnimationFrame(frame); if (model) { scene.remove(model); model.userData.dispose(); model = null; } }
    const show = id => showObject(create(id));
    function showObject(object) {
      clear();
      model = object && object.userData.size ? object : object && stage(object);
      if (!model) return null;
      const [x, y, z] = model.userData.size;
      radius = Math.hypot(x, z) / 2; height = Math.max(y, radius * 0.3); zoom = 1; yaw = 0.7; pitch = 0.2;
      scene.add(model);
      draw();
      if (!still) frame = global.requestAnimationFrame(loop);
      return model.userData;
    }
    function turn(dx, dy) { yaw -= dx; pitch = Math.max(-0.4, Math.min(1.3, pitch + dy)); draw(); }
    function scale(factor) { zoom = Math.max(0.45, Math.min(2.2, zoom * factor)); draw(); }
    canvas.addEventListener('pointerdown', e => { canvas.focus(); grabbed = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (grabbed) { turn((e.clientX - grabbed[0]) * 0.01, (e.clientY - grabbed[1]) * 0.01); grabbed = [e.clientX, e.clientY]; } });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { grabbed = null; }));
    canvas.addEventListener('wheel', e => { if (document.activeElement === canvas) { e.preventDefault(); scale(Math.exp(e.deltaY * 0.001)); } }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      const factor = { '+': 0.88, '=': 0.88, '-': 1.14 }[e.key];
      if (!step && !factor) return;
      e.preventDefault(); e.stopPropagation();
      if (step) turn(...step); else scale(factor);
    });
    return { show, showObject, clear, draw, dispose() { global.cancelAnimationFrame(frame); clear(); environment.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
  }

  global.HiveArchiveModels = Object.freeze({ create, part, createViewer, has: id => Boolean(resolve(id)), vehicles: Object.freeze(Object.keys(VEHICLES)), equipment: Object.freeze(Object.keys(EQUIPMENT)) });
}(typeof window !== 'undefined' ? window : globalThis));
