/* ANIME VS+ — draws the prologue (presentation only): the sister, the thing in the sky, the red cord, the circle and the end of
 * a universe, then the hero's walk into Willowmere. What happens when is data: SCENE and at(t) in js/prologue.js.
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
      const layer = (o, z, order) => { const m = add(new T.Mesh(tear, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, fog: false, ...o }))); m.position.set(tx, ty, tz + z); m.renderOrder = order; m.visible = false; return m; };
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
      this.cord = [0, 0.018].map(() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(17 * 3), 3)); const l = add(new T.Line(g, new T.LineBasicMaterial({ color: '#ff2d46', fog: false }))); l.frustumCulled = false; l.renderOrder = 7; return l; });
      this.lamp = v3.spareLamps?.pop(); if (this.lamp) { this.lamp.distance = 16; this.lamp.decay = 1.2; }
      this.day = { sky: S.background.clone(), fog: S.fog.color.clone(), sun: v3.sun.intensity, hemi: v3.hemi.intensity }; this.dread = new T.Color('#2a0c2e'); this.void = new T.Color('#05020c');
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
      const { v3 } = this, S = v3.scene, D = this.day, flick = 0.92 + Math.sin(t / 47) * 0.05 + Math.sin(t / 19) * 0.03, [tx, ty, tz] = this.hole;
      const gloom = f.dark * 0.8; S.background.copy(D.sky).lerp(this.dread, gloom).lerp(this.void, f.ruin); S.fog.color.copy(D.fog).lerp(this.dread, gloom).lerp(this.void, f.ruin);
      v3.sun.intensity = D.sun * (1 - 0.35 * f.dark); v3.hemi.intensity = D.hemi * (1 - 0.15 * f.dark);
      // the tear opens thin and tall, then wide; at the end it swallows everything
      const open = f.tear > 0, tall = 9.5 * Math.min(1, f.tear * 2.2) * (1 + f.ruin * 0.9), wide = (0.12 + 5.2 * ease(clamp((f.tear - 0.3) / 0.7, 0, 1))) * (1 + f.ruin * 1.8) * (1 + Math.sin(t / 130) * 0.015);
      for (const [m, k] of [[this.sky, 0], [this.rims[1], 0.35], [this.rims[0], 1 + 0.25 * Math.sin(t / 70)]]) { m.visible = open; if (open) m.scale.set(wide + k, tall + k * 1.6, 1); }
      this.space.offset.set(Math.sin(t / 5200) * 0.1, t / 15000); this.skyGlow.visible = open; this.skyGlow.scale.set((wide + 9) * flick, (tall + 7) * flick, 1); this.skyGlow.material.opacity = 0.5 * f.tear;
      // it leans through
      const loom = ease(f.loom), size = lerp(2.5, 6.4, loom) * (1 + f.ruin * 0.9), bob = Math.sin(t / 700) * 0.12, hurt = f.hit * 0.15;
      for (const m of [this.hollow, this.eyes]) { m.visible = f.loom > 0; m.position.set(tx + Math.sin(t / 1100) * 0.12, ty - 0.6 + bob + hurt, tz + 0.15 + loom * 1.1 + (m === this.eyes ? 0.05 : 0)); m.scale.set(size, size, 1); }
      this.hollow.material.opacity = Math.min(1, f.loom * 2); this.eyes.material.opacity = Math.min(1, f.loom * 1.6) * (0.75 + 0.25 * Math.sin(t / 90));
      for (const h of this.hands) { const s = h.userData.side, reach = ease(clamp(f.loom * 1.6 - 0.2, 0, 1)); h.visible = reach > 0; h.position.set(tx + s * (wide * 0.5 + 0.25), ty - 1.9 + reach * 0.7 + bob * 0.5, tz + 1.4); h.scale.set(-s * 2.2 * reach || 0.01, 2.7 * reach || 0.01, 1); h.rotation.z = s * 0.5; }
      // the blows: each leaves the eyes 650 ms before it lands
      const her = cast.sister, hx = her.x, hy = 0.75 + her.lift, next = this.scene.blows.find(b => t < b[0] && t > b[0] - 650);
      this.bolt.visible = this.boltCore.visible = !!next; if (next) { const k = 1 - (next[0] - t) / 650; for (const [m, s] of [[this.bolt, 2.2], [this.boltCore, 0.8]]) { m.position.set(lerp(tx, hx + 0.35, k), lerp(ty, hy, k) + Math.sin(k * Math.PI) * 0.8, lerp(tz + 1.5, 0.2, k)); m.scale.setScalar(s * (0.5 + k * 0.7) * flick); } }
      this.spark.visible = f.hit > 0; this.spark.position.set(hx + 0.4, hy, 0.3); this.spark.scale.setScalar(0.4 + f.hit * 3.4); this.spark.material.opacity = f.hit;
      // Focus, then Resolve, then everything she has
      const gone = 1 - f.taken, blue = f.focus * (1 - f.resolve) * gone, gold = f.resolve * gone;
      this.aura.visible = blue + gold > 0.01; this.aura.material.color.set(gold > 0.5 ? '#ffb52e' : '#59b7ff'); this.aura.position.set(hx, hy, -0.15); this.aura.scale.setScalar((blue * 2.4 + gold * (2.6 + f.charge * 1.6)) * flick); this.aura.material.opacity = 0.75;
      this.column.visible = gold > 0.01 && !f.circle; const high = gold * (2.2 + f.charge * 4.5) * flick; this.column.scale.set(0.8 + f.charge * 0.25, high || 0.01, 0.8 + f.charge * 0.25); this.column.position.set(hx, high / 2, 0); this.column.rotation.y = t / 500; this.column.material.opacity = 0.55;
      const lit = blue + gold; this.motes.visible = lit > 0.02; if (this.motes.visible) { const a = this.motes.geometry.attributes.position; this.motes.material.color.set(gold > 0.5 ? '#ffe08a' : '#9fd8ff'); this.motes.material.opacity = Math.min(1, lit * 1.4); this.motes.seeds.forEach(([w, r, s, v], i) => { const k = (t / 1400 * v + s) % 1; a.setXYZ(i, hx + Math.cos(w + t / 900) * r * (1 - k * 0.4), k * (1.6 + gold * 2), Math.sin(w + t / 900) * r * 0.7); }); a.needsUpdate = true; }
      // the circle takes her
      const c = ease(f.circle), fade = 1 - clamp(f.ruin * 4, 0, 1), after = f.taken >= 1 ? Math.max(0, 1 - (t - this.scene.parts.taken[1]) / 900) : 1;
      this.circle.visible = f.circle > 0 && after > 0; this.circle.position.set(hx, 0.05, 0); this.circle.scale.setScalar(3.4 * c || 0.01); this.circle.rotation.y = -t / 1300; this.circle.material.opacity = after * flick * fade;
      this.beam.visible = f.circle > 0.4 && after > 0; const ray = 7 * clamp((f.circle - 0.4) / 0.6, 0, 1); this.beam.position.set(hx, ray / 2, 0); this.beam.scale.set(1 - f.taken * 0.75, ray || 0.01, 1 - f.taken * 0.75); this.beam.rotation.y = t / 900; this.beam.material.opacity = (0.28 + f.taken * 0.7) * after;
      if (this.lamp) { const force = Math.max(open ? 0.5 * f.tear : 0, blue * 1.4, gold * 1.8, f.circle * after * 1.7); this.lamp.color.set(f.circle && after ? '#8cecff' : gold > 0.3 ? '#ffc352' : blue > 0.3 ? '#6cc0ff' : '#ff5a9a'); this.lamp.position.set(this.at.x + (lit > 0.3 || f.circle ? hx : 0.6), 2, this.at.z + 1.8); this.lamp.intensity = force * flick * (1 - f.ruin * 0.5); }
      this.drawCord(f, t, cast);
      // the end: embers rise, then the village itself
      this.embers.visible = f.loom > 0; this.embers.material.opacity = Math.min(0.85, f.loom * 0.5 + f.ruin); if (this.embers.visible) { const a = this.embers.geometry.attributes.position; this.embers.seeds.forEach(([x, z, s, v], i) => a.setXYZ(i, x + Math.sin(t / 800 + i) * 0.4, ((t / 5200 * v + s) % 1) * 9, z)); a.needsUpdate = true; }
      if (f.ruin > 0) { if (!this.loose) this.loosen(); for (const lift of this.loose) lift(ease(f.ruin)); }
      const cam = v3.camera.position; // props in front of a low camera step out of the shot
      if (!f.ruin) { this.people = new Set([...v3.actors.values()].map(a => a.mesh)); for (const m of v3.cutouts) if (!this.people.has(m)) m.visible = !(m.position.z > this.at.z + 0.8 && m.position.z < cam.z + 0.5 && Math.abs(m.position.x - cam.x) < 3); }
    }
    /** From wrist to wrist. It hangs loose, jumps tight when somebody tugs, and falls into the child's hand when she is gone. */
    drawCord(f, t, { sister, child }) {
      const a = [child.x + WRIST.child[0], WRIST.child[1]], far = 1 - f.down * 0.25, b = [sister.x + WRIST.sister[0], WRIST.sister[1] * far + sister.lift], left = ease(clamp((f.taken - 0.55) / 0.45, 0, 1));
      const sag = lerp(0.34, 0.02, f.tug) * (1 - f.circle * 0.5) + Math.sin(t / 900) * 0.02, end = [lerp(b[0], a[0] + 0.5, left), lerp(b[1], 0.06, left)];
      this.cord.forEach((line, n) => { const p = line.geometry.attributes.position; for (let i = 0; i < 17; i++) { const k = i / 16, hang = Math.sin(k * Math.PI) * sag * (1 - left); p.setXYZ(i, lerp(a[0], end[0], k), Math.max(0.05, lerp(a[1], end[1], left ? k ** 0.55 : k) - hang + Math.sin(k * 25 + t / 14) * 0.03 * f.tug) + n * 0.022, 0.12); } p.needsUpdate = true; });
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
    const act = t => {
      const blow = scene.blows.findLast(b => t >= b[0] - 180), swing = blow?.[1] && t < blow[0] + 260 ? (t - blow[0] + 180) / 440 : null, down = f.down, tug = f.tug > 0, up = ease(f.taken) * 1.5;
      // cast: hands up; ko: the first half of the fall is a fighter on her knees
      sister.pose = { lift: up, dir: t < scene.parts.tear[0] || f.circle > 0 ? 'left' : 'right', ...(down > 0 ? { clip: 'ko', at: Math.min(0.55, down * 0.55) } : swing != null ? { clip: 'attack', at: clamp(swing, 0, 0.99) } : f.charge > 0 && !f.circle ? { clip: 'attack', at: 0.99 * ease(Math.min(1, f.charge * 3)) } : f.circle > 0.3 || (tug && t < scene.calm[1] + 420) ? { clip: 'cast', at: 0.72 } : { clip: 'idle' }) };
      child.pose = { lift: 0, dir: 'right', ...(tug && t > scene.tugs[0] ? { clip: 'cast', at: 0.72 } : { clip: 'idle' }) };
      const pushed = f.hit * (blow && !blow[1] ? 0.5 : 0.12); sister.px = sx - pushed;
    };
    const tick = t => {
      f = P.at(t); act(t); stars ||= starfield(film.cover); stars(f.stars);
      for (const at of [scene.parts.tear[0], scene.blows[3][0], scene.parts.taken[0] + 900]) if (t >= at && flashed < at) { flashed = at; film.flash(); }
      return { shake: f.stars ? 0 : f.quake * 0.075, now: f };
    };
    const light = (v3, at, t) => {
      world ||= new LastNight(v3, at, scene);
      const kid = v3.actors.get('npcchild'), her = v3.actors.get('npcsister');
      if (kid && !kid.small) { kid.small = true; kid.mesh.scale.multiplyScalar(KID_SIZE); if (kid.baseSize) kid.baseSize *= KID_SIZE; if (kid.lpc) { kid.baseSize ||= kid.mesh.scale.y; kid.frameKey = ''; } kid.shadow.scale.setScalar(KID_SIZE); }
      if (her) { her.mesh.material.opacity = 1 - ease(clamp((f.taken - 0.45) / 0.5, 0, 1)); her.mesh.material.alphaTest = 0.02 + 0.48 * (1 - f.taken); if (f.taken >= 1) sister.px = -40; } // she is gone: her actor waits off the map
      if (f.ruin > 0.86) child.pose.lift = (f.ruin - 0.86) * 3;
      if (!f.stars || f.stars < 0.2) world.update(f, t, { sister: { x: f.taken >= 1 ? 0 : sister.px - sx, lift: sister.pose.lift }, child: { x: child.px - sx } });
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
   * `words`: what the black says, then the place, if it isn't the first time (js/reunion.js walks in the same way).
   */
  function arrive(ex, { cover, leave }, ready, words2 = null) {
    const A = root.AVPrologue.SCENE.arrival, $ = s => cover.querySelector(s), black = $('.cine-black'), host = ex.$('.xw'), [tx, ty] = A.to, calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('.cine-stars')?.remove(); $('.cine-world').replaceChildren(); $('.cine-world').hidden = true; cover.style.background = 'none'; host.classList.add('arriving'); ex.arriving = true;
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
        black.classList.add('off'); if (!walked) { walked = true; ex.path = Array.from({ length: A.from[1] - ty }, (_, i) => [tx, A.from[1] - 1 - i]); }
        const v3 = ex.v3, k = clamp((t - A.black) / A.pan, 0, 1);
        if (v3?.scene && ex.viewMode !== '2d' && ex.viewMode !== 'first') { // from over the roofs to exactly where the game's own camera will be
          const hero = v3.leaderTarget(), rest = v3.viewPose(ex.viewMode, hero), e = calm ? 1 : ease(k), from = V(tx + 0.5 + A.camera[0], A.camera[1], ty + 0.6 + A.camera[2]), look = V(tx + 0.5 + A.look[0], A.look[1], ty + 0.6 + A.look[2]);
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
