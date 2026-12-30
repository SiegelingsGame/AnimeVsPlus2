/* ANIME VS+ — draws the prologue (presentation only): the sister, the thing in the sky, the red cord, the fight inside the portal,
 * the circle and the end of a universe, then the hero's walk into Willowmere. What happens when is data: SCENE and at(t) in js/prologue.js.
 * Godot: one AnimationPlayer scene with GPUParticles3D, a Line3D for the cord, and Tweens that lift the village apart. */
(function (root) {
  'use strict';
  const T3 = () => root.THREE, F = root.AVFilm, { V, ADD, clamp, lerp, ease, canvasTex, glowTex, spaceTex } = F;
  const KID_SIZE = 0.72, WRIST = { sister: [-0.2, 0.62], child: [0.14, 0.42] };

  /** The thing behind the sky: a crowned head of darkness with burning eyes. One canvas for the body, one for the light in it. */
  const hollowTex = lit => canvasTex(96, 96, g => {
    const px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (!lit) for (let y = 0; y < 96; y++) {
      const head = y < 58 ? 25 * Math.sqrt(Math.max(0, 1 - ((y - 44) / 25) ** 2)) : 14 + (y - 58) * 1.05, ragged = Math.round(Math.sin(y * 1.7) * 1.6 + Math.sin(y * 0.6) * 1.4), w = Math.round(head) + (head > 1 ? ragged : 0);
      if (w > 0) { px('#07030f', 48 - w, y, w * 2, 1); px('#2b1048', 48 - w, y, 2, 1); px('#2b1048', 46 + w, y, 2, 1); }
      if (y > 62) for (let x = 0; x < 96; x += 2) if (Math.abs(Math.sin(x * 12.9 + Math.floor(y / 5) * 4.1)) < (y - 62) / 26) g.clearRect(x, y, 2, 1); // no body: it comes apart into strips of dark
      for (const [x, top, lean] of [[24, 6, 0.32], [36, 14, 0.12], [48, 0, 0], [60, 14, -0.12], [72, 6, -0.32]]) if (y >= top && y < 40) { const s = Math.max(1, Math.round((y - top) * 0.17)), at = Math.round(x + (y - top) * lean); px('#07030f', at - s, y, s * 2, 1); px('#3a1660', at - s, y, 1, 1); }
    }
    for (const side of [-1, 1]) for (let i = 0; i < 13; i++) { const x = 48 + side * (6 + i), h = i < 9 ? 3 + (i >> 1) : 13 - i + 2; px(lit ? '#ff3d6e' : '#07030f', x, 47 - (i >> 1), 1, h); if (lit && i > 3 && i < 9) px('#fff', x, 48 - (i >> 1), 1, h - 3); }
    if (lit) for (let i = 0; i < 9; i++) { px('#ff3d6e', 40 + i * 2, 62 + (i % 2) * 2, 1, 4); }
  });
  const handTex = () => canvasTex(40, 48, g => {
    for (const [x, top, len] of [[4, 10, 26], [12, 3, 32], [21, 0, 34], [30, 6, 28]]) for (let y = 0; y < len; y++) { const w = y < 7 ? 1 + (y >> 1) : 6 + (y % 9 === 0 ? 1 : 0); g.fillStyle = '#0b0518'; g.fillRect(x + 3 - (w >> 1), 47 - top - y, w, 1); g.fillStyle = '#54228a'; g.fillRect(x + 3 - (w >> 1), 47 - top - y, 1, 1); }
    g.fillStyle = '#0b0518'; for (let y = 0; y < 17; y++) { const in_ = y < 5 ? 11 - y * 2 : y > 13 ? (y - 13) : 1; g.fillRect(4 + in_, y, 33 - in_ * 2, 1); } // the wrist is lost in the dark
  });
  const circleTex = () => canvasTex(128, 128, g => {
    g.strokeStyle = '#fff'; g.translate(64, 64); const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(61, 3); ring(47, 2); ring(20, 2); g.lineWidth = 2;
    for (const turn of [0, Math.PI]) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = turn + i * Math.PI * 2 / 3 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 47, Math.sin(a) * 47); } g.closePath(); g.stroke(); }
    g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * Math.PI * 2); g.fillRect(-2, -57, i % 3 ? 2 : 5, 5); if (i % 2) g.fillRect(1, -53, 3, 2); g.restore(); }
  });
  const columnTex = () => { const t = canvasTex(32, 64, g => { const f = g.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = f; g.fillRect(0, 0, 32, 64); for (let x = 0; x < 32; x += 4) { g.clearRect(x, 0, 1, 64); } }); return t; };

  /** Home, seen from inside the portal: dusk over the village, with the lamps lit. */
  const homeTex = () => canvasTex(48, 80, g => {
    const f = g.createLinearGradient(0, 0, 0, 80); f.addColorStop(0, '#2c4a86'); f.addColorStop(0.55, '#f09a6a'); f.addColorStop(1, '#ffd79a'); g.fillStyle = f; g.fillRect(0, 0, 48, 80);
    for (const [x, y, w] of [[2, 46, 15], [30, 43, 17], [17, 52, 14]]) { g.fillStyle = '#3a2438'; for (let i = 0; i < 9; i++) g.fillRect(x + 4 - i / 2, y + i, w - 8 + i, 1); g.fillRect(x + 1, y + 9, w - 2, 30); g.fillStyle = '#ffe28a'; g.fillRect(x + 4, y + 13, 2, 3); g.fillRect(x + w - 7, y + 13, 2, 3); }
    g.fillStyle = '#4c6a3a'; g.fillRect(0, 68, 48, 12); g.fillStyle = '#6f8f4c'; g.fillRect(0, 68, 48, 2);
  });

  /** The rock she stands on: cracked, with light in the cracks. */
  const crustTex = () => canvasTex(160, 160, g => {
    g.fillStyle = '#6d5890'; g.fillRect(0, 0, 160, 160); const cells = Array.from({ length: 46 }, () => [Math.random() * 160, Math.random() * 160, Math.random()]);
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
      let a = 1e9, b = 1e9, w = 0; for (const [cx, cy, k] of cells) { const d = Math.hypot(x - cx, y - cy); if (d < a) { b = a; a = d; w = k; } else if (d < b) b = d; }
      const gap = b - a, grain = Math.random() * 14, v = 62 + w * 40 + grain; g.fillStyle = gap < 1.1 ? '#ff8fd0' : gap < 2.6 ? '#2a1a40' : gap < 4 ? `rgb(${v + 34},${v + 16},${v + 62})` : `rgb(${v},${v * 0.82},${v * 1.35})`; g.fillRect(x, y, 1, 1);
    }
  });

  /** Everything the actors don't do: light, the sky and the falling world. */
  class LastNight {
    constructor(v3, at, scene) {
      const T = T3(), S = v3.scene, G = this.group = new T.Group(); this.v3 = v3; this.at = at; this.scene = scene; S.add(G); G.position.copy(at);
      const own = this.textures = [], tex = t => { own.push(t); return t; }, glow = tex(glowTex());
      const add = m => { G.add(m); return m; }, halo = c => { const s = add(new T.Sprite(new T.SpriteMaterial({ map: glow, color: c, ...ADD() }))); s.visible = false; return s; };
      const card = (map, more = {}) => add(new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.1, fog: false, ...more })));
      const [tx, ty, tz] = scene.tear; this.hole = [tx, ty, tz];
      // the tear: the rift's own ragged shape, as wide as the village
      const art = root.AVRiftArt, [left, right] = art.SIDES, N = left.length, shape = new T.Shape(); shape.moveTo(0, -0.5);
      for (let i = 0; i < N; i++) shape.lineTo(right[i], (i + 0.5) / N - 0.5); shape.lineTo(0, 0.5); for (let i = N - 1; i >= 0; i--) shape.lineTo(-left[i], (i + 0.5) / N - 0.5);
      const tear = new T.ShapeGeometry(shape), uv = tear.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.5);
      this.tearShape = tear; const layer = (o, z, order) => { const m = add(new T.Mesh(tear, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, fog: false, ...o }))); m.position.set(tx, ty, tz + z); m.renderOrder = order; m.visible = false; return m; };
      this.space = tex(spaceTex()); this.space.wrapS = this.space.wrapT = T.RepeatWrapping;
      this.rims = [layer({ color: '#ff3d8f', ...ADD(), opacity: 0.7 }, -0.3, 1), layer({ color: '#ffe3f1', depthWrite: false }, -0.2, 2)]; this.sky = layer({ map: this.space, color: '#c8a0ff' }, 0, 3);
      this.skyGlow = halo('#ff3d8f'); this.skyGlow.position.set(tx, ty, tz - 0.4);
      this.hollow = card(tex(hollowTex(false))); this.eyes = card(tex(hollowTex(true)), ADD()); this.hollow.renderOrder = 4; this.eyes.renderOrder = 5;
      const hand = tex(handTex()); this.hands = [-1, 1].map(side => { const m = card(hand); m.renderOrder = 6; m.userData.side = side; return m; });
      // bolts it throws, and the sparks when the blade meets them
      this.bolt = halo('#ff3d6e'); this.boltCore = halo('#ffffff'); this.spark = halo('#ffe6b0');
      // her two auras: Focus is blue and quiet, Resolve is gold and tall
      this.aura = halo('#59b7ff'); this.column = add(new T.Mesh(new T.CylinderGeometry(0.75, 0.95, 1, 18, 1, true), new T.MeshBasicMaterial({ map: tex(columnTex()), color: '#ffc845', side: T.DoubleSide, ...ADD() }))); this.column.visible = false;
      const cloud = (n, material, seed) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const p = add(new T.Points(g, new T.PointsMaterial(material))); p.frustumCulled = false; p.visible = false; p.seeds = Array.from({ length: n }, seed); return p; };
      this.motes = cloud(110, { color: '#9fd8ff', size: 0.075, ...ADD() }, () => [Math.random() * Math.PI * 2, 0.35 + Math.random() * 1.1, Math.random(), 0.6 + Math.random()]);
      this.embers = cloud(220, { color: '#ff9a5c', size: 0.09, ...ADD() }, () => [(Math.random() - 0.5) * 22, Math.random() * 14 - 9, Math.random(), 0.5 + Math.random()]);
      // the circle that takes her
      const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
      this.circle = add(new T.Mesh(flat, new T.MeshBasicMaterial({ map: tex(circleTex()), color: '#7df0ff', ...ADD() }))); this.circle.position.y = 0.05; this.circle.visible = false;
      this.beam = add(new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 1, 20, 1, true), new T.MeshBasicMaterial({ map: this.column.material.map, color: '#a8f4ff', side: T.DoubleSide, ...ADD() }))); this.beam.visible = false;
      // the red cord: two lines side by side, so it stays visible in the low-resolution picture
      this.cord = [0, 0.018, 0.036].map(() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(17 * 3), 3)); const l = add(new T.Line(g, new T.LineBasicMaterial({ color: '#ff2d46', fog: false }))); l.frustumCulled = false; l.renderOrder = 7; return l; });
      this.within = this.buildInside(tex, halo); this.hidden = null;
      this.lamp = v3.spareLamps?.pop(); if (this.lamp) { this.lamp.distance = 16; this.lamp.decay = 1.2; }
      this.day = { sky: S.background.clone(), fog: S.fog.color.clone(), sun: v3.sun.intensity, hemi: v3.hemi.intensity }; this.dread = new T.Color('#2a0c2e'); this.void = new T.Color('#05020c');
    }
    /** Inside the portal: a broken slab of rock in a storm of light, with the way home hanging behind her.
     *  It stands in the village's own place, and the village is hidden while we are in there. Godot: a second scene and a camera cut. */
    buildInside(tex, halo) {
      const T = T3(), W = new T.Group(), rnd = (a, b) => a + Math.random() * (b - a); this.group.add(W); W.visible = false;
      const deep = this.deep = tex(spaceTex()); deep.wrapS = deep.wrapT = T.RepeatWrapping; deep.repeat.set(5, 2);
      const dome = new T.Mesh(new T.SphereGeometry(42, 28, 16), new T.MeshBasicMaterial({ map: deep, color: '#c9a6ff', side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -6; W.add(dome); this.dome = dome;
      this.clouds = Array.from({ length: 16 }, (_, i) => { const s = halo(['#ff3d8f', '#6a3dff', '#2f7dff', '#ff7a3d'][i % 4]), far = rnd(12, 26), a = i / 16 * Math.PI * 2; s.visible = true; s.position.set(Math.cos(a) * far * 0.9, 3 + Math.sin(a) * far * 0.5, -far); s.scale.set(rnd(12, 22), rnd(7, 13), 1); s.material.opacity = 0.3; s.renderOrder = -5; W.add(s); return s; });
      const stone = new T.MeshLambertMaterial({ color: '#7b629c', flatShading: true, fog: false }), rough = (g, k) => { const p = g.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), m = seen.get(id) || [rnd(1 - k, 1 + k), rnd(1 - k, 1 + k), rnd(1 - k, 1 + k)]; seen.set(id, m); p.setXYZ(i, p.getX(i) * m[0], p.getY(i) * m[1], p.getZ(i) * m[2]); } g.computeVertexNormals(); return g; };
      const slab = rough(new T.CylinderGeometry(4.6, 1.1, 2.6, 13, 3), 0.13), sp = slab.attributes.position; for (let i = 0; i < sp.count; i++) sp.setY(i, sp.getY(i) > 1 ? 0 : sp.getY(i) - 1.3); slab.computeVertexNormals(); const shards = slab.toNonIndexed(), tint = []; for (let i = 0; i < shards.attributes.position.count; i += 3) { const v = rnd(0.55, 1.15); for (let j = 0; j < 3; j++) tint.push(v, v, v * rnd(0.98, 1.05)); } shards.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); shards.computeVertexNormals(); slab.dispose();
      const floor = new T.Mesh(shards, new T.MeshLambertMaterial({ map: tex(crustTex()), vertexColors: true, flatShading: true, fog: false })); floor.receiveShadow = true; W.add(floor);
      { const p = shards.attributes.position, uv = shards.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9.6 + 0.5, p.getZ(i) / 9.6 + 0.5 + p.getY(i) * 0.1); }
      const under = halo('#ff3d8f'); under.visible = true; under.position.set(0, -1.6, -1); under.scale.set(15, 6, 1); under.material.opacity = 0.5; under.renderOrder = -4; W.add(under);
      this.debris = Array.from({ length: 34 }, (_, i) => { const m = new T.Mesh(rough(new T.DodecahedronGeometry(rnd(0.12, i % 5 ? 0.55 : 1.3)), 0.2), stone), a = rnd(0, Math.PI * 2), d = rnd(5.4, 13); m.position.set(Math.cos(a) * d, rnd(-3.5, 7), Math.sin(a) * d * 0.6 - 5); const p = m.position; if (Math.abs(p.x - 1.2) < 5.2 && p.y > 0) p.z = -rnd(13, 19); // never in front of it
         W.add(m); return { m, y: m.position.y, v: rnd(0.3, 1), a }; });
      // light streams past, out of the dark behind it
      const g = new T.BufferGeometry(), n = 170; g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 6), 3)); this.streaks = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#d7b3ff', ...ADD(), opacity: 0.6 })); this.streaks.frustumCulled = false; this.streaks.seeds = Array.from({ length: n }, () => [rnd(0, Math.PI * 2), rnd(3.5, 13), Math.random(), rnd(0.6, 1.4)]); W.add(this.streaks);
      // the way home: the same tear from the other side
      const [x, y, z] = this.scene.window, way = this.way = new T.Group(); way.position.set(x, y, z); W.add(way);
      const pane = (o, w, h, back, order) => { const m = new T.Mesh(this.tearShape, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, fog: false, ...o })); m.scale.set(w, h, 1); m.position.z = -back; m.renderOrder = order; way.add(m); return m; };
      const shine = halo('#ffc27a'); shine.visible = true; shine.scale.set(6.5, 8, 1); shine.position.z = -0.3; shine.material.opacity = 0.6; way.add(shine); pane({ color: '#ff9a5c', ...ADD(), opacity: 0.7 }, 3, 5.4, 0.2, 1); pane({ color: '#fff1d8', depthWrite: false }, 2.5, 4.8, 0.1, 2); pane({ map: tex(homeTex()) }, 2.25, 4.4, 0, 3);
      return W;
    }
    /** In or out of the portal. The view sets what is visible every frame, so while we are inside it is hidden again every frame. */
    enter(inside, her) {
      this.within.visible = inside; const S = this.v3.scene;
      if (inside) { this.hidden ||= new Map(); for (const c of S.children) { if (c === this.group || c.isLight || c === her?.mesh || c === her?.shadow) continue; if (!this.hidden.has(c)) this.hidden.set(c, c.visible); c.visible = false; } }
      else if (this.hidden) { for (const [c, was] of this.hidden) c.visible = was; this.hidden = null; }
    }
    /** Remember where every tile, tree, wall and prop stands, then the ruin can pull them into the sky one by one. */
    loosen() {
      const S = this.v3.scene, wait = (x, z) => { const d = Math.hypot(x - this.at.x, z - this.at.z), h = Math.abs(Math.sin(Math.floor(x) * 12.9898 + Math.floor(z) * 78.233) * 43758.5453) % 1; return clamp((1 - d / 22) * -0.42 + 0.42, 0, 0.62) * 0.8 + h * 0.18; };
      const actors = new Set([...this.v3.actors.values()].flatMap(a => [a.mesh, a.shadow])), walls = new Set(this.v3.buildings.flatMap(b => b.parts));
      this.loose = []; // [set(y), when it goes, how fast]
      S.traverse(o => {
        if (!o.isInstancedMesh) return; const m = o.instanceMatrix, a = m.array, y = [], late = []; o.frustumCulled = false; // away from the middle goes last to first: the hill they stand on is the last thing left
        for (let i = 0; i < o.count; i++) { y.push(a[i * 16 + 13]); late.push(1 - wait(a[i * 16 + 12], a[i * 16 + 14]) - 0.38); }
        this.loose.push(k => { for (let i = 0; i < y.length; i++) { const p = Math.max(0, k - late[i]); a[i * 16 + 13] = y[i] + p * p * 46; } m.needsUpdate = true; });
      });
      for (const b of this.v3.buildings) { const late = 1 - wait((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) - 0.38, base = b.parts.map(p => p.position.y); this.loose.push(k => { const p = Math.max(0, k - late); b.parts.forEach((m, i) => { m.position.y = base[i] + p * p * 40; }); }); }
      for (const c of S.children) { // props, lamps and their light
        if (c.isInstancedMesh || c === this.group || actors.has(c) || walls.has(c) || c.isLight || c.isPoints) continue;
        if (c.geometry?.parameters?.width === 220) { c.visible = false; continue; } // the endless ground outside the village
        const late = 1 - wait(c.position.x, c.position.z) - 0.38, y = c.position.y; this.loose.push(k => { const p = Math.max(0, k - late); c.position.y = y + p * p * 44; });
      }
    }
    update(f, t, cast) {
      const { v3 } = this, S = v3.scene, D = this.day, flick = 0.92 + Math.sin(t / 47) * 0.05 + Math.sin(t / 19) * 0.03, [tx, ty, tz] = this.hole, inside = !!f.inside, before = t < this.scene.inside[0];
      this.enter(inside, cast.sister.actor);
      const gloom = f.dark * 0.8; S.background.copy(D.sky).lerp(this.dread, gloom).lerp(this.void, inside ? 1 : f.ruin); S.fog.color.copy(D.fog).lerp(this.dread, gloom).lerp(this.void, f.ruin);
      v3.sun.intensity = D.sun * (1 - 0.35 * f.dark); v3.hemi.intensity = D.hemi * (1 - 0.15 * f.dark);
      // the tear opens thin and tall, then wide; at the end it swallows everything. It turns cold while the circle has her on the other side
      const open = f.tear > 0 && !inside, tall = 9.5 * Math.min(1, f.tear * 2.2) * (1 + f.ruin * 0.9), wide = (0.12 + 5.2 * ease(clamp((f.tear - 0.3) / 0.7, 0, 1))) * (1 + f.emerge * 0.25 + f.ruin * 1.6) * (1 + Math.sin(t / 130) * 0.015), cold = !before && f.held, kick = f.tug * 0.35 + (f.snap < 1 ? f.snap && 1 - f.snap : 0);
      for (const [m, k] of [[this.sky, 0], [this.rims[1], 0.35 + kick * 0.5], [this.rims[0], 1 + kick * 2 + 0.25 * Math.sin(t / 70)]]) { m.visible = open; if (open) m.scale.set(wide + k, tall + k * 1.6, 1); }
      this.rims[0].material.color.set(cold ? '#4fd8ff' : '#ff3d8f'); this.skyGlow.material.color.set(cold ? '#4fd8ff' : '#ff3d8f');
      this.space.offset.set(Math.sin(t / 5200) * 0.1, t / 15000); this.skyGlow.visible = open; this.skyGlow.scale.set((wide + 9 + kick * 5) * flick, (tall + 7 + kick * 4) * flick, 1); this.skyGlow.material.opacity = 0.5 * f.tear + kick * 0.3;
      if (inside) {
        this.deep.offset.set(t / 60000, -t / 9000); this.dome.rotation.z = t / 14000;
        this.clouds.forEach((s, i) => { s.material.opacity = 0.26 + 0.1 * Math.sin(t / 900 + i * 2); s.material.rotation = t / 9000 + i; });
        for (const d of this.debris) { d.m.position.y = d.y + Math.sin(t / 1300 * d.v + d.a) * 0.35; d.m.rotation.set(t / 2600 * d.v, t / 3100, d.a); }
        const a = this.streaks.geometry.attributes.position; this.streaks.seeds.forEach(([w, r, s, v], i) => { const k = (t / 1500 * v + s) % 1, z = -34 + k * 46, x = Math.cos(w + k * 0.5) * r, y = 2.5 + Math.sin(w + k * 0.5) * r * 0.75; a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x, y, z - 1.1 * v); }); a.needsUpdate = true;
        this.way.scale.setScalar(flick * 1.05);
      }
      // it: a shadow behind the tear, then whole on the other side, then out here
      const out = ease(f.emerge), beaten = f.charge * (inside ? 1 : 0), show = inside ? 1 : before ? ease(f.loom) * (1 - 0.4 * f.leap) : out, size = inside ? 7.6 - beaten * 1.6 : before ? lerp(2.2, 4.4, show) : lerp(3.4, 7, out) * (1 + f.ruin * 0.8), bob = Math.sin(t / 700) * 0.12, hurt = f.hit * 0.15, shy = beaten * Math.sin(t / 31) * 0.07;
      const hz = inside ? tz + 0.4 - beaten * 1.6 : before ? tz + 0.15 : tz + 0.2 + out * 3.4, hyy = inside ? 3.9 : ty - 0.6 - out * 0.5;
      for (const m of [this.hollow, this.eyes]) { m.visible = show > 0; m.position.set(tx + shy + Math.sin(t / 1100) * 0.12, hyy + bob + hurt, hz + (m === this.eyes ? 0.05 : 0)); m.scale.set(size, size, 1); }
      this.hollow.material.opacity = Math.min(1, show * 2) * (before ? 0.8 : 1); this.eyes.material.opacity = Math.min(1, show * 1.6) * (0.75 + 0.25 * Math.sin(t / 90)) * (1 - beaten * 0.45);
      const grip = inside ? 1 - beaten * 0.6 : before ? 0 : ease(clamp(f.emerge * 1.7, 0, 1));
      for (const h of this.hands) { const s = h.userData.side; h.visible = grip > 0; h.position.set(tx + s * (inside ? 3.7 : wide * 0.5 + 0.25), (inside ? 1.4 : ty - 1.9) + grip * 0.7 + bob * 0.5, hz + 0.9); h.scale.set(-s * 2.4 * grip || 0.01, 2.9 * grip || 0.01, 1); h.rotation.z = s * 0.5; }
      // the blows: each leaves the eyes 650 ms before it lands
      const her = cast.sister, hx = her.x, hy = 0.75 + her.lift, next = inside && this.scene.blows.find(b => t < b[0] && t > b[0] - 650);
      this.bolt.visible = this.boltCore.visible = !!next; if (next) { const k = 1 - (next[0] - t) / 650; for (const [m, s] of [[this.bolt, 2.2], [this.boltCore, 0.8]]) { m.position.set(lerp(tx, hx + 0.35, k), lerp(hyy + 0.4, hy, k) + Math.sin(k * Math.PI) * 0.8, lerp(hz + 0.6, 0.2, k)); m.scale.setScalar(s * (0.5 + k * 0.7) * flick); } }
      this.spark.visible = inside && f.hit > 0; this.spark.position.set(hx + 0.4, hy, 0.3); this.spark.scale.setScalar(0.4 + f.hit * 3.4); this.spark.material.opacity = f.hit;
      // Focus, then Resolve, then everything she has
      const gone = inside ? 1 - clamp(f.taken * 3, 0, 1) : 0, blue = f.focus * (1 - f.resolve) * gone, gold = f.resolve * gone;
      this.aura.visible = blue + gold > 0.01; this.aura.material.color.set(gold > 0.5 ? '#ffb52e' : '#59b7ff'); this.aura.position.set(hx, hy, -0.15); this.aura.scale.setScalar((blue * 2.4 + gold * (2.6 + f.charge * 1.6)) * flick); this.aura.material.opacity = 0.75;
      this.column.visible = gold > 0.01 && !f.circle; const high = gold * (2.2 + f.charge * 4.5) * flick; this.column.scale.set(0.8 + f.charge * 0.25, high || 0.01, 0.8 + f.charge * 0.25); this.column.position.set(hx, high / 2, 0); this.column.rotation.y = t / 500; this.column.material.opacity = 0.55;
      const lit = blue + gold; this.motes.visible = lit > 0.02; if (this.motes.visible) { const a = this.motes.geometry.attributes.position; this.motes.material.color.set(gold > 0.5 ? '#ffe08a' : '#9fd8ff'); this.motes.material.opacity = Math.min(1, lit * 1.4); this.motes.seeds.forEach(([w, r, s, v], i) => { const k = (t / 1400 * v + s) % 1; a.setXYZ(i, hx + Math.cos(w + t / 900) * r * (1 - k * 0.4), k * (1.6 + gold * 2), Math.sin(w + t / 900) * r * 0.7); }); a.needsUpdate = true; }
      // the circle takes her
      const c = ease(f.circle), pull = clamp(f.taken * 3.2, 0, 1), circled = inside && f.circle > 0;
      this.circle.visible = circled; this.circle.position.set(hx, 0.05, 0); this.circle.scale.setScalar(3.4 * c || 0.01); this.circle.rotation.y = -t / 1300; this.circle.material.opacity = flick;
      this.beam.visible = inside && f.circle > 0.4; const ray = 9 * clamp((f.circle - 0.4) / 0.6, 0, 1); this.beam.position.set(hx, ray / 2, 0); this.beam.scale.set(1 - pull * 0.4, ray || 0.01, 1 - pull * 0.4); this.beam.rotation.y = t / 900; this.beam.material.opacity = 0.28 + pull * 0.6;
      if (this.lamp) { const force = Math.max(open ? 0.5 * f.tear + kick : 0, inside ? 0.7 : 0, blue * 1.4, gold * 1.8, circled ? f.circle * 1.7 : 0); this.lamp.color.set(circled || cold && !inside ? '#8cecff' : gold > 0.3 ? '#ffc352' : blue > 0.3 ? '#6cc0ff' : '#ff5a9a'); this.lamp.position.set(this.at.x + (inside ? hx : before ? 0.6 : -1), 2, this.at.z + 1.8); this.lamp.intensity = force * flick * (1 - f.ruin * 0.5); }
      this.drawCord(f, t, cast);
      // the end: embers rise, then the village itself
      this.embers.visible = !inside && f.loom > 0; this.embers.material.opacity = Math.min(0.85, 0.4 + f.ruin); if (this.embers.visible) { const a = this.embers.geometry.attributes.position; this.embers.seeds.forEach(([x, z, s, v], i) => a.setXYZ(i, x + Math.sin(t / 800 + i) * 0.4, ((t / 5200 * v + s) % 1) * 9, z)); a.needsUpdate = true; }
      if (f.ruin > 0) { if (!this.loose) this.loosen(); for (const lift of this.loose) lift(ease(f.ruin)); }
      const cam = v3.camera.position; // props in front of a low camera step out of the shot
      if (!f.ruin && !inside) { this.people = new Set([...v3.actors.values()].map(a => a.mesh)); for (const m of v3.cutouts) if (!this.people.has(m)) m.visible = !(m.position.z > this.at.z + 0.8 && m.position.z < cam.z + 0.5 && Math.abs(m.position.x - cam.x) < 3); }
    }
    /** From wrist to wrist, through the portal once she is in it. It hangs loose, jumps tight when somebody tugs, and falls when it breaks. */
    drawCord(f, t, { sister, child }) {
      const inside = !!f.inside, kid = [child.x + WRIST.child[0], WRIST.child[1], 0.14], hand = [sister.x + WRIST.sister[0], WRIST.sister[1] * (1 - f.down * 0.25) + sister.lift, sister.z + 0.12], [tx, , tz] = this.hole, [wx, wy, wz] = this.scene.window;
      const a = inside ? [wx + 0.2, wy - 0.3, wz + 0.05] : kid, mouth = [tx - 0.5, 2.9, tz + 0.15], b = inside || t < this.scene.inside[0] ? hand : mouth, left = ease(f.snap), long = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const sag = lerp(0.2 + Math.min(0.75, long * 0.09), 0.02, f.tug) * (1 - f.circle * 0.4) + Math.sin(t / 900) * 0.02, floor = [kid[0] + 0.5, 0.06, 0.2], end = b.map((v, i) => lerp(v, floor[i], left));
      this.cord.forEach((line, n) => { const p = line.geometry.attributes.position; for (let i = 0; i < 17; i++) { const k = i / 16, hang = Math.sin(k * Math.PI) * sag * (1 - left); p.setXYZ(i, lerp(a[0], end[0], k), Math.max(inside ? -9 : 0.05, lerp(a[1], end[1], left ? lerp(k, k ** 0.55, left) : k) - hang + Math.sin(k * 25 + t / 14) * 0.05 * f.tug) + n * 0.02, lerp(a[2], end[2], k)); } p.needsUpdate = true; });
    }
    dispose() { this.v3.scene?.remove(this.group); this.v3.disposeObjects(this.group); for (const t of this.textures) t.dispose(); }
  }

  /** The last picture: every star going out. Drawn small and scaled up, over the village. */
  function starfield(cover) {
    const c = document.createElement('canvas'); c.className = 'cine-stars'; cover.querySelector('.cine-bar').before(c);
    const W = c.width = Math.max(120, Math.round(root.innerWidth / 3)), H = c.height = Math.max(120, Math.round(root.innerHeight / 3)), g = c.getContext('2d'), cx = W / 2, cy = H * 0.42, reach = Math.min(W, H) * 0.46;
    const stars = Array.from({ length: 620 }, (_, i) => { const arm = i % 3, d = Math.random() ** 0.7, a = arm * Math.PI * 2 / 3 + d * 4.2 + (Math.random() - 0.5) * 0.7, free = i > 470; return { free, d, a, x: Math.random() * W, y: Math.random() * H, out: 0.12 + (free ? Math.random() * 0.6 : (1 - d) * 0.55 + Math.random() * 0.12), c: ['#fff', '#ffd3ea', '#b9d4ff', '#ffc27a'][i % 4], s: Math.random() < 0.14 ? 2 : 1 }; });
    return k => {
      c.style.opacity = clamp(k * 9, 0, 1); if (!k) return; g.fillStyle = '#05020c'; g.fillRect(0, 0, W, H); const spin = k * 1.1, fall = ease(clamp((k - 0.25) / 0.6, 0, 1));
      const core = g.createRadialGradient(cx, cy, 0, cx, cy, reach * 0.4); core.addColorStop(0, `rgba(255,214,236,${0.85 * (1 - fall)})`); core.addColorStop(1, 'rgba(160,60,200,0)'); g.fillStyle = core; g.fillRect(0, 0, W, H);
      for (const s of stars) { if (k > s.out + 0.05) continue; const r = s.d * reach * (1 - fall * 0.35), a = s.a + spin * (1.2 - s.d), dying = k > s.out; g.fillStyle = dying ? '#fff' : s.c; const size = dying ? s.s + 1 : s.s; g.fillRect(Math.round(s.free ? s.x : cx + Math.cos(a) * r), Math.round(s.free ? s.y : cy + Math.sin(a) * r * 0.55), size, size); }
      if (k > 0.8) { const beat = 0.6 + Math.sin(k * 60) * 0.4; g.fillStyle = `rgba(255,45,70,${beat})`; g.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3); g.fillStyle = '#fff'; g.fillRect(Math.round(cx), Math.round(cy), 1, 1); } // one spark is left
    };
  }

  /** Play it. `o`: { child (sprite key), sister (sprite key), graphics, speed }. `done({ cover, leave })`: the cover stays up, black, for arrive(). */
  function play(o, done) {
    const P = root.AVPrologue, scene = P.SCENE, [sx, sy] = scene.at, [kx, ky] = scene.child;
    let world = null, stars = null, f = P.at(0), sister, child, flashed = 0;
    const person = (id, key, x, y) => ({ id, name: '', key, x, y, px: x, py: y, dir: 'down', mv: null, wander: false, next: Infinity });
    const stage = ex => { sister = person('sister', o.sister, sx, sy); child = person('child', o.child, kx, ky); sister.pose = { dir: 'left' }; child.pose = { dir: 'right' }; ex.npcs = [sister, child]; };
    const LEAP = [1.1, 2.7, -6.6]; // from her place into the tear: right, up, away
    const act = t => {
      const blow = scene.blows.findLast(b => t >= b[0] - 180), swing = blow?.[1] && t < blow[0] + 260 ? (t - blow[0] + 180) / 440 : null, down = f.down, tug = f.tug > 0, inside = !!f.inside, before = t < scene.inside[0], k = f.leap;
      const land = inside ? 1.4 * (1 - ease(clamp((t - scene.inside[0]) / 550, 0, 1))) : 0, up = before ? LEAP[1] * k * k + Math.sin(k * Math.PI) * 0.7 : land + ease(clamp(f.taken * 3.2, 0, 1)) * 1.3;
      // cast: hands up; ko: the first half of the fall is a fighter on her knees
      sister.pose = { lift: up, dir: before && k > 0 ? 'up' : t < scene.parts.tear[0] || before && t > 15300 || f.circle > 0 ? 'left' : 'right', ...(before && k > 0 ? { clip: 'attack', at: 0.35 } : down > 0 ? { clip: 'ko', at: Math.min(0.55, down * 0.55) } : swing != null ? { clip: 'attack', at: clamp(swing, 0, 0.99) } : f.charge > 0 && !f.circle ? { clip: 'attack', at: 0.99 * ease(Math.min(1, f.charge * 3)) } : f.circle > 0.3 || (tug && t < scene.calm[1] + 420) ? { clip: 'cast', at: 0.72 } : { clip: 'idle' }) };
      const back = !before && !inside, watching = back && (f.held || f.emerge > 0) || before && t >= scene.parts.tear[0] && t < 15300;
      child.pose = { lift: 0, dir: watching ? 'up' : 'right', ...(tug && back ? { clip: 'cast', at: 0.72 } : { clip: 'idle' }) };
      const pushed = f.hit * (blow && !blow[1] ? 0.5 : 0.12); sister.px = back ? -40 : sx - pushed + (before ? LEAP[0] * k : 0); sister.py = sy + (before ? LEAP[2] * k : 0); child.px = inside ? -40 : kx; // out here she is gone: her actor waits off the map
    };
    const tick = t => {
      f = P.at(t); act(t); stars ||= starfield(film.cover); stars(f.stars);
      for (const at of [scene.parts.tear[0], scene.inside[0] - 120, scene.blows[3][0], scene.inside[1] - 120, scene.parts.snap[0], scene.parts.emerge[0] + 900]) if (t >= at && flashed < at) { flashed = at; film.flash(); }
      return { shake: f.stars ? 0 : f.quake * 0.075, now: f };
    };
    const light = (v3, at, t) => {
      world ||= new LastNight(v3, at, scene);
      const kid = v3.actors.get('npcchild'), her = v3.actors.get('npcsister');
      if (kid && !kid.small) { kid.small = true; kid.mesh.scale.multiplyScalar(KID_SIZE); if (kid.baseSize) kid.baseSize *= KID_SIZE; if (kid.lpc) { kid.baseSize ||= kid.mesh.scale.y; kid.frameKey = ''; } kid.shadow.scale.setScalar(KID_SIZE); }
      if (her) { const seen = 1 - Math.max(ease(clamp((f.leap - 0.85) / 0.15, 0, 1)) * (t < scene.inside[0] ? 1 : 0), ease(clamp((f.taken - 0.1) / 0.22, 0, 1))); her.mesh.material.opacity = seen; her.mesh.material.alphaTest = 0.02 + 0.48 * seen; }
      if (f.ruin > 0.86) child.pose.lift = (f.ruin - 0.86) * 3;
      if (!f.stars || f.stars < 0.2) world.update(f, t, { sister: { x: sister.px < 0 ? 0 : sister.px - sx, z: sister.py - sy, lift: sister.pose.lift, actor: her }, child: { x: child.px - sx } });
    };
    // The new game already started its score on the Start gesture. Only replays
    // use the scene’s timed track changes. The arriving map takes over normally.
    const filmScene = o.opening ? { ...scene, music: [] } : scene;
    const film = F.run({ scene: filmScene, at: scene.at, graphics: o.graphics, speed: o.speed, start: o.start, stay: true }, { stage, tick, light, dispose: () => { world?.dispose(); world = null; } }, done);
    return film;
  }

  /**
   * The last shot, in the real Willowmere the player is about to have: `ex` is its explorer, with the hero standing at arrival.from.
   * They walk to arrival.to while the camera comes down behind them, the bars open, and `ready` runs: the player has control.
   * `shot`: another `camera` and `look`; `words`: what the black says, then the place, if it isn't the first time (js/reunion.js walks in the same way).
   */
  function arrive(ex, { cover, leave, shot }, ready, words2 = null) {
    const A = { ...root.AVPrologue.SCENE.arrival, ...shot }, start = ex.p.y, $ = s => cover.querySelector(s), black = $('.cine-black'), host = ex.$('.xw'), [tx, ty] = A.to, calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('.cine-stars')?.remove(); $('.cine-world').replaceChildren(); $('.cine-world').hidden = true; cover.style.background = 'none'; host.classList.add('arriving'); ex.arriving = true;
    for (const n of ex.npcs) if (n.animal && Math.abs(n.x - tx) < 5 && n.y > ty - 3) { const x = tx + 7; Object.assign(n, { x, px: x, mv: null, home: { x, y: n.y } }); } // no sheep in the shot
    let t = 0, last = 0, frames = 0, walked = false, over = false, said = null, skip = $('.xskip'); const skipOld = skip; skip = skip.cloneNode(true); skipOld.replaceWith(skip); // the film's own button has done its work
    const [later, place] = words2 || [A.later, A.place], words = [[150, A.black - 250, '', later], [A.black + 900, A.black + A.pan - 700, '', place]];
    const end = () => {
      if (over) return; over = true; root.removeEventListener('keydown', keys, true); ex.shot = null; ex.arriving = false; if (ex._dead) { cover.remove(); return; }
      host.classList.remove('arriving'); ex.path = []; ex.keys.clear(); Object.assign(ex.p, { x: tx, y: ty, px: tx, py: ty, mv: null, dir: 'up' }); ex.o.onMove?.(ex.state()); ex.updateGoal(); black.classList.add('off'); leave(); ready();
    };
    const keys = e => { e.stopImmediatePropagation(); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) end(); } };
    root.addEventListener('keydown', keys, true); skip.addEventListener('click', end); skip.hidden = false;
    const step = () => {
      if (over) return; if (ex._dead) { end(); return; }
      const now = performance.now(); if (frames++ > 1) t += Math.min(60, now - last); last = now; // slow frames while the town is built don't eat the words
      const line = words.find(w => t >= w[0] && t < w[1]); if (line !== said) { said = line; F.caption($('.cine-cap'), line); }
      if (t > A.black) {
        black.classList.add('off'); if (!walked) { walked = true; ex.path = Array.from({ length: start - ty }, (_, i) => [tx, start - 1 - i]); }
        const v3 = ex.v3, k = clamp((t - A.black) / A.pan, 0, 1);
        if (v3?.scene && ex.viewMode !== '2d' && ex.viewMode !== 'first') { // from over the roofs to exactly where the game's own camera will be
          const hero = v3.leaderTarget(), rest = v3.viewPose(ex.viewMode, hero), e = calm ? 1 : ease(clamp(k * 1.25 - 0.25, 0, 1)), from = V(tx + 0.5 + A.camera[0], A.camera[1], ty + 0.6 + A.camera[2]), look = V(tx + 0.5 + A.look[0], A.look[1], ty + 0.6 + A.look[2]);
          ex.shot = { pos: from.lerp(rest.pos, e), look: look.lerp(rest.look, e), fov: lerp(40, rest.fov, e) };
        }
        if (k >= 1) { end(); return; }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  root.AVPrologueCinematic = { play, arrive, circleTex, columnTex };
})(window);
