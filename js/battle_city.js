/* ANIME VS+: the street where city battles take place (presentation only).
 * A crossing of two roads: buildings on the four corners, pavements, crosswalks, and traffic that stopped when the fight broke out.
 * Used for maps whose look is 'city' (js/anime_journeys.js). By night the windows, signs and lamps light up.
 * Few things stand in the road, and only what belongs there: those are the cover (js/battle_motion.js).
 * Godot: one PackedScene per building, car and lamp, placed from the tables below; a distance/occlusion fade on the buildings.
 */
(function (root) {
  'use strict';
  const { box, cyl, ball, each, LIT } = root.AVBattlePlaces.tools, TAU = Math.PI * 2;
  // Layout, in tiles from the middle of the crossing.
  const ROAD = 9, WALL = 12.4, FAR = 74;
  const FACADES = { // wall, trim
    day: [['#c9b196', '#8f7760'], ['#a9654e', '#6f3f33'], ['#b7bcc2', '#7e858e'], ['#d8cdb8', '#a3957c'], ['#8c9aa6', '#5f6c78']],
    night: [['#5a5570', '#3a364e'], ['#6b4a58', '#46303c'], ['#4c5a72', '#323e54'], ['#625c6c', '#423d4c'], ['#46506a', '#2d354a']]
  };
  const SIGNS = { day: ['#b8463c', '#2f6f8f', '#3f7a52', '#c08a34'], night: ['#ff5a8a', '#4fd8ff', '#ffc24a', '#8affb0'] };
  const GLASS = '#26323f', RUBBER = '#1d1f26', STEEL = '#8c939c';

  const wheel = (x, z) => [cyl(0.3, 0.3, 0.2, RUBBER, x, 0.3, z, { rx: Math.PI / 2 }, 12), cyl(0.15, 0.15, 0.22, STEEL, x, 0.3, z, { rx: Math.PI / 2 }, 8)];
  /** Length runs along x. */
  const car = (paint, dark, taxi) => [
    box(3.5, 0.46, 1.5, paint, 0, 0.55), box(3.56, 0.14, 1.54, dark, 0, 0.34), box(1.95, 0.46, 1.32, GLASS, -0.12, 0.98), box(1.7, 0.08, 1.3, paint, -0.12, 1.24),
    ...[-0.98, -0.08, 0.76].map(x => box(0.1, 0.46, 1.35, paint, x, 0.99)), box(0.9, 0.06, 1.36, paint, 1.2, 0.8), box(0.55, 0.06, 1.36, paint, -1.42, 0.8),
    ...[-1, 1].flatMap(s => [...wheel(1.08, s * 0.7), ...wheel(-1.1, s * 0.7), box(0.06, 0.14, 0.3, '#fff3c8', 1.76, 0.6, s * 0.5, LIT), box(0.06, 0.12, 0.3, '#e0362f', -1.76, 0.62, s * 0.5, LIT), box(0.16, 0.05, 0.03, dark, 0.25, 0.68, s * 0.76), box(0.12, 0.12, 0.16, paint, 0.72, 0.92, s * 0.8)]),
    ...(taxi ? [box(0.5, 0.18, 0.26, '#ffe9a0', -0.12, 1.37, 0, LIT), ...each(9, i => [box(0.17, 0.12, 1.53, i % 2 ? '#20222a' : '#f4f0e4', -1.36 + i * 0.34, 0.68)])] : [])];
  const van = (paint, dark) => [box(2.7, 1.35, 1.6, paint, -0.55, 1.05), box(1.15, 0.72, 1.56, paint, 1.3, 0.72), box(0.62, 0.5, 1.46, GLASS, 1.06, 1.3), box(0.6, 0.06, 1.5, paint, 1.04, 1.58), box(3.9, 0.14, 1.62, dark, 0.02, 0.34), box(2.5, 0.16, 1.62, dark, -0.55, 0.92),
    ...[-1, 1].flatMap(s => [...wheel(1.25, s * 0.74), ...wheel(-1.25, s * 0.74), box(0.06, 0.16, 0.28, '#fff3c8', 1.9, 0.68, s * 0.52, LIT)])];
  const barrier = [box(2.5, 0.22, 0.66, '#aeb0b0', 0, 0.11), box(2.5, 0.42, 0.42, '#bcbebd', 0, 0.4), box(2.5, 0.42, 0.24, '#c8cac8', 0, 0.8), ...each(3, i => [box(0.4, 0.16, 0.26, '#d98a2e', (i - 1) * 0.8, 0.84)])];
  const conePart = (x, z) => [box(0.36, 0.05, 0.36, '#2b2c33', x, 0.03, z), cyl(0.04, 0.14, 0.56, '#e8642c', x, 0.32, z), cyl(0.085, 0.105, 0.12, '#f6f0e4', x, 0.36, z)];
  const lamp = lit => [cyl(0.07, 0.1, 4.6, '#3d424d', 0, 2.3), box(1.3, 0.08, 0.1, '#3d424d', 0.6, 4.6), box(0.6, 0.08, 0.22, lit ? '#fff0c0' : '#d8dce0', 1.05, 4.53, 0, lit ? LIT : {})];
  const signal = [cyl(0.08, 0.1, 3.9, '#454b56', 0, 1.95), box(0.34, 0.95, 0.26, '#23262e', 0.05, 3.55), ...['#e8483c', '#5c4a20', '#24513a'].map((c, i) => ball(0.1, c, 0.05, 3.85 - i * 0.3, 0.14, i ? {} : LIT))];
  const tree = leaf => [box(1.1, 0.06, 1.1, '#55504a', 0, 0.03), cyl(0.1, 0.15, 1.9, '#6a5040', 0, 0.95), ball(0.95, leaf, 0, 2.6), ball(0.7, leaf, 0.55, 2.2, 0.25), ball(0.66, leaf, -0.5, 2.3, -0.2)];

  const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c; };
  function texture(THREE, c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding; t._ownedCanvas = true; return t; }
  /** Four by four windows, tiled over a wall; `glow` holds only the lit ones. */
  function facade(THREE, [wall, trim], night, rnd) {
    const lit = Array.from({ length: 16 }, () => rnd() < (night ? 0.42 : 0.1)), warm = lit.map(() => rnd() < 0.7);
    const draw = (g, glow) => {
      g.fillStyle = glow ? '#000000' : wall; g.fillRect(0, 0, 64, 64);
      if (!glow) { g.fillStyle = '#00000014'; for (let i = 0; i < 160; i++) g.fillRect(rnd() * 64 | 0, rnd() * 64 | 0, 2, 1); g.fillStyle = trim; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 1); }
      for (let i = 0; i < 16; i++) {
        const x = i % 4 * 16 + 4, y = (i >> 2) * 16 + 4;
        if (glow) { if (lit[i]) { g.fillStyle = warm[i] ? '#d8a45c' : '#7fa6c8'; g.fillRect(x, y, 8, 9); g.fillStyle = '#00000060'; g.fillRect(x + 4, y, 1, 9); } continue; }
        g.fillStyle = trim; g.fillRect(x - 1, y - 1, 10, 12); g.fillStyle = night ? '#1b2233' : lit[i] ? '#cfe2ea' : '#5d7688'; g.fillRect(x, y, 8, 9);
        g.fillStyle = '#ffffff30'; g.fillRect(x, y, 3, 4); g.fillStyle = trim; g.fillRect(x + 4, y, 1, 9);
      }
    };
    return { map: texture(THREE, canvas(64, 64, g => draw(g))), glow: night ? texture(THREE, canvas(64, 64, g => draw(g, true))) : null };
  }

  /** Put the street in the scene. Returns { look(camera, target, dt), cover } where cover is [{ g, at, half: [along, across], yaw }]. */
  function build(THREE, S, { night, rnd, still }) {
    const { mold } = root.AVBattlePlaces.tools, mode = night ? 'night' : 'day', things = [], lambert = o => new THREE.MeshLambertMaterial(o);
    const flat = (w, d, x, y, z, material, spin = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material); m.rotation.set(-Math.PI / 2, 0, spin); m.position.set(x, y, z); S.add(m); return m; };
    // ---- ground
    const tar = texture(THREE, canvas(128, 128, g => { g.fillStyle = night ? '#363944' : '#5c5f66'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? '#ffffff0d' : '#00000018'; g.fillRect(rnd() * 128 | 0, rnd() * 128 | 0, 1 + i % 2, 1); } g.fillStyle = '#00000022'; for (let i = 0; i < 3; i++) { let x = rnd() * 128, y = rnd() * 128; for (let j = 0; j < 26; j++) { g.fillRect(x | 0, y | 0, 1, 1); x += rnd() * 2 - 0.6; y += rnd() * 2 - 0.8; } } }));
    tar.repeat.set(18, 18); flat(180, 180, 0, -0.034, 0, lambert({ map: tar }));
    const slab = texture(THREE, canvas(32, 32, g => { g.fillStyle = night ? '#575a69' : '#a8a59d'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 120; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000012'; g.fillRect(rnd() * 32 | 0, rnd() * 32 | 0, 2, 1); } g.fillStyle = '#00000030'; for (const n of [0, 16]) { g.fillRect(n, 0, 1, 32); g.fillRect(0, n, 32, 1); } }));
    slab.repeat.set(26, 26);
    const paint = lambert({ color: night ? '#b9bcc8' : '#eceadf', transparent: true, opacity: 0.86, depthWrite: false }), yellow = lambert({ color: night ? '#a98a45' : '#d9a83c', transparent: true, opacity: 0.85, depthWrite: false }), kerb = lambert({ color: night ? '#777a88' : '#c6c3ba' });
    const size = FAR - ROAD, slabs = lambert({ map: slab });
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(size, 0.14, size), [kerb, kerb, slabs, kerb, kerb, kerb]); block.position.set(a * (ROAD + size / 2), 0.02, b * (ROAD + size / 2)); S.add(block);
    }
    for (let arm = 0; arm < 4; arm++) { // the four arms: crosswalk, stop line, middle line
      const c = Math.cos(arm * Math.PI / 2), s = Math.sin(arm * Math.PI / 2), put = (along, across, x, z, m) => flat(c ? along : across, c ? across : along, x * c - z * s, -0.012, x * s + z * c, m);
      for (let z = -ROAD + 0.8; z < ROAD - 0.4; z += 1.265) put(2.6, 0.62, ROAD + 1.9, z, paint);
      put(0.26, ROAD - 0.5, ROAD + 4.2, ROAD / 2, paint);
      for (const z of [-0.14, 0.14]) put(FAR - ROAD - 5, 0.1, (FAR + ROAD + 5) / 2, z, yellow);
      for (let x = ROAD + 7; x < 60; x += 4) for (const z of [-ROAD / 2, ROAD / 2]) put(1.8, 0.12, x, z, paint);
    }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), lambert({ color: night ? '#2a2c35' : '#474a50' })); lid.rotation.x = -Math.PI / 2; lid.position.set(1.1, -0.01, -0.7); S.add(lid);

    // ---- buildings: a row down each side of each road, tallest at the back
    const walls = FACADES[mode].map(c => ({ ...facade(THREE, c, night, rnd), trim: c[1] })), dark = lambert({ color: night ? '#2a2836' : '#6a625a' });
    const building = (x0, z0, w, d, h, faces, near) => {
      const f = walls[rnd() * walls.length | 0], mats = [], g = new THREE.Group(), cx = x0 + w / 2 * Math.sign(x0), cz = z0 + d / 2 * Math.sign(z0);
      const wrap = (map, n, m) => { if (!map) return null; const t = map.clone(); t.repeat.set(n, m); t.needsUpdate = true; return t; };
      const wall = n => { const m = lambert({ map: wrap(f.map, Math.max(1, Math.round(n / 6.4 * 4) / 4), h / 9), transparent: true }); if (f.glow) { m.emissiveMap = wrap(f.glow, m.map.repeat.x, m.map.repeat.y); m.emissive = new THREE.Color('#ffffff'); } mats.push(m); return m; };
      const mx = wall(d), mz = wall(w), top = dark.clone(); top.transparent = true; mats.push(top);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mx, mx, top, top, mz, mz]); body.position.y = h / 2 + (near ? 3 : 0); g.add(body);
      const parts = [box(w + 0.3, 0.35, d + 0.3, f.trim, 0, h + (near ? 3.1 : 0.1))];
      if (near) { // shops at street level, on the sides that face a road
        const sign = SIGNS[mode][rnd() * 4 | 0], cloth = SIGNS.day[rnd() * 4 | 0];
        parts.push(box(w, 3, d, f.trim, 0, 1.5), box(w + 0.24, 0.3, d + 0.24, night ? '#8b87a0' : '#e4dccb', 0, 3.05));
        for (const [ax, face] of faces) {
          const span = ax ? d : w, off = (ax ? w : d) / 2, at = (u, y, out, a, b, c, col, o) => parts.push(ax ? box(c, b, a, col, face * (off + out), y, u, o) : box(a, b, c, col, u, y, face * (off + out), o)), n = Math.max(1, Math.round(span / 2.6));
          for (let i = 0; i < n; i++) { const u = (i + 0.5) * span / n - span / 2, door = i === (n >> 1); at(u, door ? 1.1 : 1.35, 0.03, door ? 1.0 : 1.9, door ? 2.0 : 1.45, 0.06, night ? (door ? '#c98f56' : '#e2b572') : door ? '#4c3a30' : '#7d99a6', night ? { glow: 0.8 } : {}); }
          at(0, 2.55, 0.06, span * 0.6, 0.5, 0.1, sign, night ? LIT : {});
          if (rnd() < 0.5) at(0, 2.2, 0.5, span * 0.8, 0.1, 0.95, cloth);
          if (rnd() < 0.7) at(span / 2 - 0.5, 5.6, 0.4, 0.14, 2.8, 0.7, SIGNS[mode][rnd() * 4 | 0], night ? LIT : {});
        }
      } else if (rnd() < 0.6) parts.push(box(1.8, 1.0, 1.8, f.trim, w * 0.2, h + 0.7), cyl(0.7, 0.7, 1.3, '#7a6a5c', -w * 0.2, h + 0.9));
      mold(THREE, [{ parts, at: new THREE.Matrix4() }]).forEach((geo, i) => { if (!geo.attributes.position.count) return geo.dispose(); const m = i ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }) : lambert({ vertexColors: true, transparent: true }); mats.push(m); g.add(new THREE.Mesh(deepen(geo), m)); });
      g.position.set(cx, 0.08, cz); S.add(g); things.push({ g, mats, a: 1, lo: [cx - w / 2 - 0.6, cz - d / 2 - 0.6], hi: [cx + w / 2 + 0.6, cz + d / 2 + 0.6] });
    };
    const storeys = (min, more) => (min + (rnd() * more | 0)) * 2.25;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const w = 7 + rnd() * 2, d = 7 + rnd() * 2; building(a * WALL, b * WALL, w, d, storeys(3, 4), [[1, -a], [0, -b]], true); // the corner itself
      let x = WALL + w + 0.05; for (let i = 0; i < 3; i++) { const k = 6 + rnd() * 4; building(a * x, b * WALL, k, 8, storeys(2 + i, 5), [[0, -b]], true); x += k + (i === 1 ? 1.6 : 0.05); }
      let z = WALL + d + 0.05; for (let i = 0; i < 3; i++) { const k = 6 + rnd() * 4; building(a * WALL, b * z, 8, k, storeys(2 + i, 5), [[1, -a]], true); z += k + (i === 0 ? 1.6 : 0.05); }
      building(a * 27, b * 27, 13, 13, storeys(9, 6), [], false);
    }
    for (const s of [-1, 1]) { building(s * 62, 0.001, 10, 30, storeys(8, 5), [], false); building(0.001, s * 62, 30, 10, storeys(8, 5), [], false); }
    for (const t of things.slice(-4)) { t.g.position.set(Math.abs(t.g.position.x) > 40 ? t.g.position.x : 0, 0, Math.abs(t.g.position.z) > 40 ? t.g.position.z : 0); } // these close the view down each road

    // ---- what stands on the pavement and in the road
    const stand = (parts, x, z, yaw, y = 0.08, solid = false) => {
      const g = new THREE.Group(), mats = [];
      mold(THREE, [{ parts, at: new THREE.Matrix4() }]).forEach((geo, i) => { if (!geo.attributes.position.count) return geo.dispose(); const m = i ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: !solid }) : lambert({ vertexColors: true, flatShading: true, transparent: !solid }); mats.push(m); g.add(new THREE.Mesh(deepen(geo), m)); });
      g.position.set(x, y, z); g.rotation.y = yaw; S.add(g);
      if (!solid) things.push({ g, mats, a: 1, lo: [x - 0.9, z - 0.9], hi: [x + 0.9, z + 0.9] });
      return g;
    };
    const pool = night ? new THREE.MeshBasicMaterial({ map: shadowGlow(THREE), color: '#ffcf86', transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }) : null;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      stand(signal, a * (ROAD + 0.7), b * (ROAD + 0.7), a * b > 0 ? 0 : Math.PI / 2);
      for (const [x, z, yaw] of [[a * 20, b * (ROAD + 0.6), b > 0 ? Math.PI / 2 : -Math.PI / 2], [a * (ROAD + 0.6), b * 24, a > 0 ? Math.PI : 0]]) { stand(lamp(night), x, z, yaw); if (pool) flat(8, 8, x - (Math.abs(x) < ROAD + 1 ? a * 1.1 : 0), 0.1, z - (Math.abs(z) < ROAD + 1 ? b * 1.1 : 0), pool); }
      stand(tree(night ? '#3d5a52' : ['#5f8f48', '#6f9c4e'][rnd() * 2 | 0]), a * 17, b * (ROAD + 1.6), rnd() * 6); if (a * b > 0) stand(tree(night ? '#3d5a52' : '#5f8f48'), a * (ROAD + 1.6), b * 18, rnd() * 6);
    }
    stand(car('#7f8a96', '#3f454d'), 22, ROAD - 1.1, 0, 0); stand(car('#8f3f3a', '#4a2422'), -21, 1.1 - ROAD, Math.PI, 0); stand(van('#c8c4b8', '#5d6670'), ROAD - 1.2, -22, Math.PI / 2, 0); stand(car('#3d5f7a', '#26394a'), 1.1 - ROAD, 26, -Math.PI / 2, 0);
    // the cover: a taxi and a car that braked in the crossing, and a stretch of road works with a barrier at each end
    const shade = new THREE.MeshBasicMaterial({ map: shadowGlow(THREE), color: '#000000', transparent: true, depthWrite: false, opacity: 0.5 });
    const out = still ? [-8.4, -6, 8.4, 6.2] : [-5.3, -2.2, 5.2, 2.7]; // fighters who keep to their line-up need the crossing clear
    const cover = [[car('#e2ab32', '#7a5a1c', true), out[0], out[1], 1.95, [1.8, 0.8]], [car(night ? '#5f7fa8' : '#b4bcc4', '#3a4452'), out[2], out[3], 1.2, [1.8, 0.8]], [barrier, 1.2, -6.2, 0.12, [1.25, 0.4]], [barrier, -2.3, 6.1, -0.2, [1.25, 0.4]]].map(([parts, x, z, yaw, half]) => {
      const g = stand(parts, x, z, yaw, 0, true), m = new THREE.Mesh(new THREE.PlaneGeometry(half[0] * 2.9, half[1] * 3.4), shade); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; g.add(m); return { g, at: new THREE.Vector3(x, 0, z), half, yaw };
    });
    stand([...conePart(0, 0), ...conePart(0.7, -0.5)], 3.1, -6.8, 0, 0);

    return { cover, look(cam, target, dt) { // whatever stands between the camera and the fight fades
      const p = cam.position;
      for (const t of things) {
        let in0 = 0, in1 = 0.92; for (const [i, k] of [[0, 'x'], [1, 'z']]) { const v = target[k] - p[k]; if (Math.abs(v) < 1e-4) { if (p[k] < t.lo[i] || p[k] > t.hi[i]) in1 = -1; continue; } const u = (t.lo[i] - p[k]) / v, w = (t.hi[i] - p[k]) / v; in0 = Math.max(in0, Math.min(u, w)); in1 = Math.min(in1, Math.max(u, w)); }
        const next = in0 < in1 ? Math.max(0, t.a - dt * 5) : Math.min(1, t.a + dt * 3); if (next === t.a) continue;
        t.a = next; t.g.visible = next > 0.02; for (const m of t.mats) { m.opacity = next; m.depthWrite = next > 0.6; }
      }
    } };
  }
  const deepen = geo => { const a = geo.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 1.6); return geo; }; // baked colours are lit as linear light
  function shadowGlow(THREE) { const t = texture(THREE, canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#ffffffff'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })); t.magFilter = THREE.LinearFilter; return t; }
  root.AVBattleCity = { build };
})(window);
