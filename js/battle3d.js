/* ANIME VS+ Adventure — full-screen 3D battle stadium with a cinematic camera.
 * Three.js (js/vendor/three.min.js, MIT). Pixel-art fighters are billboards in a real 3D arena, the scene is
 * rendered at low resolution and scaled up with nearest-neighbour for an HD-2D look.
 * A camera director mixes Pokémon-Stadium style orbits with GTA-style cinematic cuts: sweeping orbits of the
 * arena, close orbits around single fighters, over-the-shoulder turn shots, side-on attack shots that cut to
 * the impact, and spins for Ultimates and Resolve.
 * Same interface as AVRender.BattleScene: new Battle3D(canvas, B, {biome, spriteFor, onPick}); consume();
 * setTargets(uids); setInsets({top, bottom, left, right}); destroy().
 */
(function (root) {
  'use strict';
  const THREE = root.THREE;
  const R = root.AVRender;
  if (!THREE || !R) return;
  const META = root.AVSprites;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k);
  const sfx = (n, d) => root.AVAudio && root.AVAudio.sfx(n, d);
  const MELEE = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  const DARK = ['storm', 'abyss', 'rift', 'cave'];

  // ------------------------------------------------------------------ textures
  const SHEET = new Image(); let sheetReady = false; const waiters = [];
  SHEET.onload = () => { sheetReady = true; waiters.splice(0).forEach(f => f()); };
  SHEET.src = 'assets/sprites.png';
  const texCache = new Map();
  function nearest(t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return t; }
  /** Billboard texture for a sprite key. mode: '' | 'f' (flipped) | 'w' (white flash) | 'fw'. */
  function spriteTex(key, mode = '') {
    const k = key + '|' + mode;
    if (texCache.has(k)) return texCache.get(k);
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const t = nearest(new THREE.CanvasTexture(c));
    const draw = () => {
      const f = META.frames[key] || META.frames.fx_star; const g = c.getContext('2d');
      g.clearRect(0, 0, 16, 16);
      if (mode.includes('f')) { g.translate(16, 0); g.scale(-1, 1); }
      g.drawImage(SHEET, f[0], f[1], 16, 16, 0, 0, 16, 16);
      if (mode.includes('w')) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16); }
      t.needsUpdate = true;
    };
    if (sheetReady) draw(); else waiters.push(draw);
    texCache.set(k, t);
    return t;
  }
  function canvasTex(w, h, paint, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = nearest(new THREE.CanvasTexture(c));
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const col = c => new THREE.Color(c);

  function supported() {
    try { const c = document.createElement('canvas'); return !!(root.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  }

  // ------------------------------------------------------------------ arena layout (world units: 1 = one tile)
  const N = 13, HALF = 6;
  const PARTY = [[-3.2, 0], [-4.7, -2.3], [-4.7, 2.3]];
  const FOES = [[3.2, 0], [4.7, 2.3], [4.7, -2.3]];
  const decoKey = (b, k) => (b === 'cave' ? { a: 'o_boulder', b: 'o_crystal', c: 'o_rubble' }[k] : `map_${b}_${k}`);

  class Battle3D {
    constructor(canvas, B, opts) {
      this.B = B; this.o = opts; this.canvas = canvas;
      this.biome = R.BIOMES[opts.biome] ? opts.biome : 'outskirts';
      this.P = R.BIOMES[this.biome];
      this.box = canvas.parentElement;
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
      this.insets = { top: 0, bottom: 0, left: 0, right: 0 };
      this.units = new Map(); this.fx = []; this.pops = []; this.callouts = []; this.motion = new Map();
      this.targetable = new Set();
      this.t0 = performance.now(); this.last = this.t0;
      // overlay for names, bars and damage numbers
      this.ov = document.createElement('canvas'); this.ov.className = 'arena-ov';
      this.box.appendChild(this.ov); this.og = this.ov.getContext('2d');
      this.build();
      this.makeUnits();
      // camera director state
      this.pose = { pos: V3(0, 7, 13), look: V3(0, 0.6, 0), fov: 42 };
      this.shots = []; this.shot = null; this.blendFrom = null; this.lastActor = null; this.idleN = 0; this.orbitA = Math.random() * Math.PI * 2;
      this.shake = 0; this.speed = 1; this.busyUntil = 0; this.shotHistory = [];
      this.vitals = R.battleVitals(B);
      this.idle(true);
      // input
      this.ray = new THREE.Raycaster();
      this._click = e => { const u = this.pickAt(e); if (u && this.o.onPick) this.o.onPick(u); };
      this._move = e => { const u = this.pickAt(e); canvas.style.cursor = u && this.targetable.has(u) ? 'pointer' : 'default'; };
      canvas.addEventListener('click', this._click); canvas.addEventListener('mousemove', this._move);
      this._resize = () => this.resize();
      root.addEventListener('resize', this._resize);
      if (root.ResizeObserver) { this._ro = new ResizeObserver(this._resize); this._ro.observe(this.box); }
      this.resize();
      this._dead = false;
      this.loop();
    }

    // ------------------------------------------------------------ world
    build() {
      const S = this.scene, P = this.P, rnd = rng(hash(this.biome + 'stadium'));
      const dark = DARK.includes(this.biome);
      const fogC = col(P.sky[1]).lerp(col(P.sky[0]), 0.25);
      S.fog = new THREE.Fog(fogC, 26, 150);
      // sky dome with a vertical gradient (top → horizon → below)
      const skyG = new THREE.SphereGeometry(200, 32, 16);
      const top = col(P.sky[0]), hor = col(P.sky[1]), low = col(P.sky[1]).multiplyScalar(dark ? 0.35 : 0.6);
      const cols = []; const pos = skyG.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 200; const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(low, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
      skyG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      S.add(new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
      // sun / moon glow
      const glow = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, dark ? 'rgba(235,225,255,1)' : 'rgba(255,252,230,1)'); r.addColorStop(0.18, dark ? 'rgba(200,180,255,.8)' : 'rgba(255,240,190,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      glow.minFilter = THREE.LinearFilter; glow.magFilter = THREE.LinearFilter;
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, fog: false, depthWrite: false, transparent: true }));
      sun.position.set(-80, 55, -110); sun.scale.set(60, 60, 1); S.add(sun);
      if (dark) { // stars
        const g = new THREE.BufferGeometry(), p = [];
        for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, e = 0.05 + rnd() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 180, Math.sin(e) * 180, Math.sin(a) * Math.cos(e) * 180); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, fog: false })));
      }
      // mountain rings (far ones fade into the fog: atmospheric depth)
      const ridgeTex = (seed, jag) => canvasTex(1024, 128, (g, w, h) => {
        const r = rng(seed); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h);
        let y = h * 0.5; for (let x = 0; x <= w; x += 8) { y = clamp(y + (r() - 0.5) * jag, h * 0.08, h * 0.9); g.lineTo(x, y); if (r() < 0.25) g.lineTo(x + 4, y - r() * jag * 0.8); }
        g.lineTo(w, h); g.closePath(); g.fill();
      }, [3, 1]);
      [[70, 26, 0.55, 40], [100, 38, 0.4, 56], [135, 52, 0.28, 70]].forEach(([rad, hgt, shadeK, jag], i) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hgt, 64, 1, true), new THREE.MeshBasicMaterial({ map: ridgeTex(hash(this.biome) + i, jag), transparent: true, alphaTest: 0.5, side: THREE.BackSide, color: col(P.side[0]).lerp(col(P.sky[1]), 1 - shadeK) }));
        m.position.y = hgt / 2 - 10 - i * 2; m.rotation.y = rnd() * 6; S.add(m);
      });
      // sea of mist under the floating stadium
      const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshBasicMaterial({ color: col(P.sky[1]).multiplyScalar(dark ? 0.45 : 0.92), transparent: true, opacity: 0.92 }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = -14; S.add(sea);
      // lights
      S.add(new THREE.HemisphereLight(col(P.sky[0]).lerp(col('#ffffff'), 0.5), col(P.side[1]), dark ? 0.75 : 0.95));
      const sunL = new THREE.DirectionalLight(dark ? 0xc8b8ff : 0xfff0d0, dark ? 0.55 : 0.85); sunL.position.set(-8, 14, -6); S.add(sunL);
      // ----- stadium floor: an instanced grid of pixel-textured blocks
      const noise = canvasTex(16, 16, (g) => { const r = rng(7); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); g.fillStyle = v < 0.6 ? '#ffffff' : v < 0.85 ? '#e6e6e6' : v < 0.96 ? '#d0d0d0' : '#f6f6f6'; g.fillRect(x, y, 1, 1); } g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, 16, 1); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16); });
      const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, -0.5, 0);
      const tiles = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: noise }), N * N);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V3(1, 1, 1), p3 = V3(0, 0, 0);
      const units = [...PARTY, ...FOES];
      const nearUnit = (x, z) => units.some(([ux, uz]) => Math.abs(ux - x) < 1.2 && Math.abs(uz - z) < 1.2);
      this.decoSpots = [];
      let i = 0;
      for (let gx = 0; gx < N; gx++) for (let gz = 0; gz < N; gz++) {
        const x = gx - HALF, z = gz - HALF;
        const rim = Math.abs(x) === HALF || Math.abs(z) === HALF;
        const h = rim ? 0.25 + Math.floor(rnd() * 3) * 0.25 : (!nearUnit(x, z) && (Math.abs(x) === HALF - 1 || Math.abs(z) === HALF - 1) && rnd() < 0.15 ? 0.25 : 0);
        const path = !rim && (Math.abs(z) <= 1 && rnd() < 0.7 || (Math.abs(x) + Math.abs(z) <= 2 && rnd() < 0.8));
        p3.set(x, h, z); sc.set(1, 0.7 + h, 1); m4.compose(p3, q, sc); tiles.setMatrixAt(i, m4);
        const pal = path ? P.path : P.top;
        const c = col(pal[Math.floor(rnd() * Math.min(3, pal.length))]); if (rim) c.multiplyScalar(0.9);
        tiles.setColorAt(i, c); i++;
        if (rim && rnd() < 0.55) this.decoSpots.push([x, h, z]);
      }
      S.add(tiles);
      // cliff base + rocky underside
      const strata = canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); const r = rng(3); for (let y = 2; y < 32; y += 5) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, 32, 1); for (let x = 0; x < 32; x += 2) if (r() < 0.3) g.fillRect(x, y + 2, 2, 1); } }, [6, 2]);
      const base = new THREE.Mesh(new THREE.BoxGeometry(N, 3, N), new THREE.MeshLambertMaterial({ map: strata, color: col(P.side[0]) }));
      base.position.y = -0.7 - 1.5; S.add(base);
      const under = new THREE.Mesh(new THREE.ConeGeometry(N * 0.72, 9, 4, 3), new THREE.MeshLambertMaterial({ map: strata, color: col(P.side[1]) }));
      under.rotation.y = Math.PI / 4; under.rotation.x = Math.PI; under.position.y = -3.7 - 4.5; S.add(under);
      // decorations on the rim and a few floating rocks around the stadium
      const BB = this.P;
      for (const [x, h, z] of this.decoSpots) {
        const k = BB.deco[Math.floor(rnd() * BB.deco.length)];
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(decoKey(this.biome, k)), alphaTest: 0.5 }));
        const big = BB.big.includes(k) ? 1.8 : 1.15;
        s.center.set(0.5, 0.05); s.position.set(x + (rnd() - 0.5) * 0.3, h, z + (rnd() - 0.5) * 0.3); s.scale.set(big, big, 1); S.add(s);
        s.material.transparent = true; (this.decos = this.decos || []).push(s);
      }
      for (let r2 = 0; r2 < 7; r2++) {
        const a = rnd() * Math.PI * 2, d = 16 + rnd() * 18, s = 1 + rnd() * 2.2;
        const rock = new THREE.Mesh(new THREE.ConeGeometry(s, s * 2.2, 5), new THREE.MeshLambertMaterial({ map: strata, color: col(P.side[0]) }));
        rock.rotation.x = Math.PI; rock.position.set(Math.cos(a) * d, -2 - rnd() * 6, Math.sin(a) * d); S.add(rock);
        const capT = new THREE.Mesh(new THREE.CylinderGeometry(s, s, 0.4, 5), new THREE.MeshLambertMaterial({ map: noise, color: col(P.top[0]) }));
        capT.position.copy(rock.position); capT.position.y += s * 1.1 + 0.2; S.add(capT);
        this.floaters = this.floaters || []; this.floaters.push({ a: rock, b: capT, y: rock.position.y, ph: rnd() * 6 });
      }
      // drifting particles
      const PC = { outskirts: ['#d8f0a8', 0.9], ember: ['#ffb35a', -1], frost: ['#ffffff', 1.2], storm: ['#8af4ff', -0.4], abyss: ['#c79aff', -0.5], cave: ['#e8d7a8', 0.3], rift: ['#ffe58a', -0.6] }[this.biome] || ['#ffffff', 1];
      const pg = new THREE.BufferGeometry(), pp = [];
      for (let k = 0; k < 160; k++) pp.push((rnd() - 0.5) * 34, rnd() * 14 - 2, (rnd() - 0.5) * 34);
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
      this.parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: col(PC[0]), size: 0.09, transparent: true, opacity: 0.85 }));
      this.partFall = PC[1]; S.add(this.parts);
      // shared FX resources
      this.shadowTex = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 2, 16, 16, 16); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
      this.shadowTex.minFilter = this.shadowTex.magFilter = THREE.LinearFilter;
      this.ringGeo = new THREE.RingGeometry(0.62, 0.78, 40); this.ringGeo.rotateX(-Math.PI / 2);
      this.shadowGeo = new THREE.PlaneGeometry(1.6, 0.9); this.shadowGeo.rotateX(-Math.PI / 2);
    }
    makeUnits() {
      const party = this.B.units.filter(u => u.side === 'party'), foes = this.B.units.filter(u => u.side === 'enemy');
      const add = (u, [x, z]) => {
        const g = new THREE.Group(); g.position.set(x, 0, z);
        const s = u.isBoss ? 2.5 : 1.75;
        const key = this.o.spriteFor(u);
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(key), alphaTest: 0.5, transparent: true }));
        spr.center.set(0.5, 0); spr.scale.set(s, s, 1); spr.userData.uid = u.uid;
        const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.position.y = 0.02; sh.scale.setScalar(s / 1.75);
        const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0, depthWrite: false }));
        ring.position.y = 0.04; ring.scale.setScalar(s / 1.75);
        const bubble = new THREE.Mesh(new THREE.SphereGeometry(s * 0.55, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0, depthWrite: false }));
        bubble.position.y = s * 0.5;
        g.add(sh, ring, bubble, spr); this.scene.add(g);
        this.units.set(u.uid, { u, g, spr, sh, ring, bubble, key, size: s, home: V3(x, 0, z), mode: '' });
      };
      party.forEach((u, i) => add(u, PARTY[i % 3]));
      foes.forEach((u, i) => add(u, FOES[i % 3]));
    }

    // ------------------------------------------------------------ sizing / input
    setInsets(ins) { this.insets = Object.assign({ top: 0, bottom: 0, left: 0, right: 0 }, ins); this.applyView(); }
    resize() {
      const w = Math.max(50, this.box.clientWidth), h = Math.max(50, this.box.clientHeight);
      // HD-2D: render ~400px tall and scale up with nearest-neighbour
      this.renderer.setPixelRatio(clamp(400 / h, 0.3, 1));
      this.renderer.setSize(w, h, false);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      this.ov.width = Math.round(w * dpr); this.ov.height = Math.round(h * dpr);
      this.ov.style.width = w + 'px'; this.ov.style.height = h + 'px';
      this.W = w; this.H = h; this.dpr = dpr;
      this.camera.aspect = w / h; this.applyView();
    }
    /** Keep the action centred in the area not covered by the HUD. */
    applyView() {
      const { W, H } = this; if (!W) return;
      const i = this.insets;
      const cx = (i.left + (W - i.right)) / 2, cy = (i.top + (H - i.bottom)) / 2;
      this.camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      this.camera.updateProjectionMatrix();
      // narrow screens: pull the field of view wider so both teams fit
      this.fovBoost = W / H < 0.9 ? 1.45 : W / H < 1.3 ? 1.15 : 1;
    }
    pickAt(e) {
      const r = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      const hits = this.ray.intersectObjects([...this.units.values()].filter(x => !x.u.dead).map(x => x.spr), false);
      return hits.length ? hits[0].object.userData.uid : null;
    }
    setTargets(uids) { this.targetable = new Set(uids); }

    // ------------------------------------------------------------ camera director
    U(uid) { return this.units.get(uid); }
    chest(uid) { const x = this.U(uid); return x ? x.g.position.clone().add(V3(0, x.size * 0.5, 0)) : V3(0, 1, 0); }
    teamCenter(side) { const l = [...this.units.values()].filter(x => x.u.side === side && !x.u.dead); if (!l.length) return V3(0, 0.8, 0); const c = V3(0, 0, 0); l.forEach(x => c.add(x.home)); return c.multiplyScalar(1 / l.length).add(V3(0, 0.8, 0)); }
    /** Distance from a camera spot to the nearest fighter (bigger = clearer view). */
    clearance(pos) { let m = Infinity; for (const x of this.units.values()) if (!x.u.dead) m = Math.min(m, pos.distanceTo(x.home.clone().setY(x.size * 0.5))); return m; }
    /** Build the shot for each option and keep the one whose camera path stays clearest of fighters. */
    best(options) {
      let bestS = null, bv = -1;
      for (const make of options) { const sh = make(); const v = Math.min(this.clearance(sh.fn(0, 0).pos), this.clearance(sh.fn(0.5, sh.dur / 2).pos), this.clearance(sh.fn(1, sh.dur).pos)); if (v > bv) { bv = v; bestS = sh; } }
      return bestS;
    }
    /** Queue a shot. cut = hard cut (cinematic) instead of a smooth blend. */
    play(shot, at) { shot.t0 = at || performance.now(); this.shots.push(shot); this.shots.sort((a, b) => a.t0 - b.t0); }
    orbitShot(dur = 8000) {
      const a0 = this.orbitA; this.orbitA += 1.6 + Math.random();
      const dir = Math.random() < 0.5 ? 1 : -1;
      const r = 15 + Math.random() * 4, h = 5.5 + Math.random() * 4;
      return { name: 'orbit', dur, fn: (k, t) => { const a = a0 + dir * t * 0.00017; return { pos: V3(Math.cos(a) * r, h + Math.sin(t * 0.0004) * 1.2, Math.sin(a) * r), look: V3(0, 0.5, 0), fov: 40 }; } };
    }
    focusShot(uid, dur = 3600) { return this.best([0, 1, 2, 3].map(() => () => this.focusShot1(uid, dur))); }
    focusShot1(uid, dur) {
      const x = this.U(uid); const c = this.chest(uid);
      const foe = this.teamCenter(x.u.side === 'party' ? 'enemy' : 'party');
      const front = Math.atan2(foe.z - c.z, foe.x - c.x);
      const a0 = front + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), sweep = (Math.random() < 0.5 ? -1 : 1) * 0.9;
      const r = 5.2 + x.size * 1.2, h = 1.2 + Math.random() * 1.6;
      return { name: 'focus', uid, dur, fn: k => { const a = a0 + sweep * ease(k); return { pos: V3(c.x + Math.cos(a) * r, c.y + h, c.z + Math.sin(a) * r), look: c.clone().add(V3(0, 0.15, 0)), fov: 38 }; } };
    }
    turnShot(uid, dur = 5200) { return this.best([1, -1].map(sd => () => this.turnShot1(uid, dur, sd))); }
    turnShot1(uid, dur, side) {
      const c = this.chest(uid), foe = this.teamCenter(this.U(uid).u.side === 'party' ? 'enemy' : 'party');
      const d = foe.clone().sub(c).setY(0).normalize(), p = V3(-d.z, 0, d.x).multiplyScalar(side);
      return { name: 'turn', uid, dur, cut: true, fn: k => ({ pos: c.clone().addScaledVector(d, -6.2 - k * 0.6).addScaledVector(p, 2.6 + k * 0.8).add(V3(0, 3.6, 0)), look: foe.clone().lerp(c, 0.4).add(V3(0, -0.3, 0)), fov: 44 }) };
    }
    attackShot(a, b, dur) { return this.best([1, -1].map(sd => () => this.attackShot1(a, b, dur, sd))); }
    attackShot1(a, b, dur, side) {
      const A = this.chest(a), Bc = this.chest(b), m = A.clone().lerp(Bc, 0.5);
      const d = Bc.clone().sub(A).setY(0).normalize(), p = V3(-d.z, 0, d.x).multiplyScalar(side);
      const dist = A.distanceTo(Bc) * 0.85 + 6;
      return { name: 'attack', dur, cut: true, fn: k => ({ pos: m.clone().addScaledVector(p, dist - k * 1.2).addScaledVector(d, -0.8 + k * 1.4).add(V3(0, 1.6 + k * 0.4, 0)), look: m.clone().addScaledVector(d, k * 0.8), fov: 42 }) };
    }
    behindShot(a, b, dur) {
      const A = this.chest(a), Bc = this.chest(b), d = Bc.clone().sub(A).setY(0).normalize(), side = Math.random() < 0.5 ? -1 : 1;
      const p = V3(-d.z, 0, d.x);
      return { name: 'behind', dur, fn: k => ({
        pos: A.clone().addScaledVector(d, -4.8 + k * 1.1).addScaledVector(p, side * 1.8).add(V3(0, 1.5, 0)),
        look: A.clone().lerp(Bc, 0.7 + k * 0.15), fov: 40,
      }) };
    }
    topShot(a, b, dur) {
      const A = this.chest(a), Bc = this.chest(b), m = A.clone().lerp(Bc, 0.5);
      return { name: 'top', dur, fn: k => ({
        pos: m.clone().add(V3(-1.4 + k * 2.8, 13 - k * 1.5, 2.5)), look: m.clone().setY(0.5), fov: 43,
      }) };
    }
    povShot(a, b, dur, defender = false) {
      const A = this.chest(a), Bc = this.chest(b), from = defender ? Bc : A, to = defender ? A : Bc;
      const d = to.clone().sub(from).setY(0).normalize(), p = V3(-d.z, 0, d.x);
      return { name: defender ? 'defender-pov' : 'attacker-pov', dur, fn: k => ({
        pos: from.clone().addScaledVector(d, 0.5 + k * 0.3).addScaledVector(p, 0.8).add(V3(0, 0.3, 0)),
        look: to.clone().lerp(from, 0.1), fov: 54,
      }) };
    }
    projectileShot(a, b, dur) {
      const A = this.chest(a), Bc = this.chest(b), d = Bc.clone().sub(A).setY(0).normalize(), p = V3(-d.z, 0, d.x);
      return { name: 'projectile', dur, fn: k => {
        const orb = A.clone().lerp(Bc, k).add(V3(0, Math.sin(Math.PI * k) * 1.2, 0));
        return { pos: orb.clone().addScaledVector(d, -2.2).addScaledVector(p, 2.4).add(V3(0, 1.1, 0)), look: orb.clone().addScaledVector(d, 1.8), fov: 48 };
      } };
    }
    impactShot(a, b, dur = 900) { return this.best([[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sd, fr]) => () => this.impactShot1(a, b, dur, sd, fr))); }
    impactShot1(a, b, dur, s, fr) {
      const A = this.chest(a), Bc = this.chest(b), d = Bc.clone().sub(A).setY(0).normalize().multiplyScalar(fr), p = V3(-d.z, 0, d.x);
      return { name: 'impact', dur, fn: k => ({ pos: Bc.clone().addScaledVector(d, -6.2 + k * 0.4).addScaledVector(p, s * (3.4 + k * 0.3)).add(V3(0, 1.5, 0)), look: Bc.clone().lerp(A, 0.18), fov: 43 }) };
    }
    spinShot(uid, dur = 1500) {
      const c = this.chest(uid), a0 = Math.random() * 6;
      return { name: 'spin', uid, dur, cut: true, fn: k => { const a = a0 + ease(k) * Math.PI * 2; const r = 6 - k * 1.2; return { pos: V3(c.x + Math.cos(a) * r, c.y + 0.2 + k * 0.8, c.z + Math.sin(a) * r), look: c.clone().add(V3(0, 0.3, 0)), fov: 42 }; } };
    }
    pushShot(uid, dur = 1300) {
      const c = this.chest(uid), a = Math.random() * 6;
      return { name: 'push', uid, dur, cut: true, fn: k => { const r = 8 - k * 2; return { pos: V3(c.x + Math.cos(a) * r, c.y + 2.6 - k * 0.6, c.z + Math.sin(a) * r), look: c, fov: 40 }; } };
    }
    /** Pick the next idle shot: sweeping orbits alternate with close-ups on random fighters. */
    idle(first) {
      const alive = [...this.units.values()].filter(x => !x.u.dead);
      this.idleN++;
      const s = first || this.idleN % 2 || !alive.length ? this.orbitShot(first ? 5000 : 7000 + Math.random() * 3000) : this.focusShot(alive[Math.floor(Math.random() * alive.length)].u.uid);
      s.cut = !first && Math.random() < 0.35; // mix of hard cuts and smooth sweeps
      this.play(s);
    }
    direct(now) {
      // new turn → over-the-shoulder shot of the fighter whose turn it is (unless an action is playing)
      const cur = this.B.current;
      if (cur && cur !== this.lastActor && !this.B.over) {
        this.lastActor = cur;
        const idleNow = !this.shot || ['orbit', 'focus', 'turn'].includes(this.shot.name);
        this.shots = this.shots.filter(s => s.name !== 'orbit' && s.name !== 'focus' && s.name !== 'turn');
        // after any action shots that are still playing or queued
        let at = now + 200;
        if (!idleNow) at = Math.max(at, this.shot.t0 + this.shot.dur);
        for (const s of this.shots) at = Math.max(at, s.t0 + s.dur);
        this.play(this.turnShot(cur), at);
      }
      if ((!this.shot || now > this.shot.t0 + this.shot.dur) && !this.shots.length) this.idle(false);
      // Blend every change of viewpoint so the action stays spatially legible.
      while (this.shots.length && this.shots[0].t0 <= now) {
        const next = this.shots.shift();
        if (this.shot) this.blendFrom = { pos: this.pose.pos.clone(), look: this.pose.look.clone(), fov: this.pose.fov, t0: now, dur: next.blendMs || (next.name === 'orbit' ? 650 : 330) };
        else this.blendFrom = null;
        this.shot = next;
        this.shotHistory.push(next.name); if (this.shotHistory.length > 12) this.shotHistory.shift();
      }
      return this.direct2(now);
    }
    direct2(now) {
      if (!this.shot) return;
      const sh = this.shot, t = now - sh.t0, k = clamp(t / sh.dur, 0, 1);
      let p = sh.fn(k, t);
      if (this.blendFrom) {
        const bk = clamp((now - this.blendFrom.t0) / this.blendFrom.dur, 0, 1), e = ease(bk);
        p = { pos: this.blendFrom.pos.clone().lerp(p.pos, e), look: this.blendFrom.look.clone().lerp(p.look, e), fov: lerp(this.blendFrom.fov, p.fov, e) };
        if (bk >= 1) this.blendFrom = null;
      }
      this.pose = p;
    }

    // ------------------------------------------------------------ battle events → animation, camera, sound
    setSpeed(speed) { this.speed = speed || 1; }
    remainingActionMs() { return Math.max(0, this.busyUntil - performance.now()); }
    attackDuration(actor, type) {
      const spd = clamp((actor && actor.u.spd) || 50, 10, 100);
      const traitPace = clamp(1.28 - (spd - 10) * 0.004, 0.9, 1.28);
      return Math.round(({ basic: 960, special: 1170, ultimate: 1450 })[type] * traitPace / Math.sqrt(this.speed));
    }
    consume() {
      const B = this.B, now = performance.now();
      let impactAt = now;
      let announced = false;
      const outcomes = new Map();
      for (const e of B.events) {
        if (!outcomes.has(e.uid)) outcomes.set(e.uid, new Set());
        outcomes.get(e.uid).add(e.kind);
      }
      for (const a of B.anims.splice(0)) {
        const A = this.U(a.actor), T = a.target ? this.U(a.target) : null;
        if (!A) continue;
        const hold = R.attackNameHold(a), windup = now + hold;
        announced ||= !!hold;
        const cue = a.name === 'Substitution' ? impactAt : now;
        if (a.name && a.type !== 'ko') this.callouts.push({ uid: a.actor, text: a.name, trait: a.type === 'trait', t0: cue + (a.type === 'trait' ? 260 : 0) + (a.delay || 0), dur: a.type === 'trait' ? 1300 : hold || 1050 });
        if (a.type === 'trait') {
          this.addFx({ kind: 'ring', at: a.actor, t0: cue + 180 + (a.delay || 0), dur: 900, color: '#c48bff' });
          this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: cue + 180 + (a.delay || 0), dur: 850, size: 1.2 });
          this.busyUntil = Math.max(this.busyUntil, cue + 1350 + (a.delay || 0));
        } else if (['basic', 'special', 'ultimate'].includes(a.type) && T) {
          const melee = MELEE.includes(a.element), big = a.type === 'ultimate';
          const result = outcomes.get(a.target) || new Set();
          const crit = result.has('crit'), miss = result.has('miss');
          const defended = ['immune', 'barrier', 'shield', 'repel'].find(kind => result.has(kind));
          const resisted = result.has('resist');
          const lead = big ? 480 : 160;
          const dur = this.attackDuration(A, a.type);
          const start = windup + lead;
          this.motion.set(a.actor, { kind: melee ? 'dash' : 'cast', t0: start, dur, to: a.target });
          const hit = start + (melee ? dur * 0.7 : dur * 0.86);
          impactAt = Math.max(impactAt, hit);
          const projStart = start + dur * 0.18;
          if (!melee) this.addFx({ kind: 'proj', key: `fx_${a.element}`, from: a.actor, to: a.target, t0: projStart, dur: hit - projStart, size: big ? 1.4 : 0.9 });
          if (!miss && !defended) this.addFx({ kind: 'burst', key: `fx_${a.element}`, at: a.target, t0: hit, dur: 550, size: resisted ? 1 : big ? 2.6 : a.type === 'special' ? 1.8 : 1.3 });
          if (!miss && !defended && a.type !== 'basic') this.addFx({ kind: 'ring', at: a.target, t0: hit, dur: 620, color: (root.AVData.ELEMENTS[a.element] || {}).color || '#ffffff' });
          if (big) this.play(this.spinShot(a.actor, lead + 60), windup);
          if (crit) this.addFx({ kind: 'flash', t0: hit, dur: 150 });
          if (miss) { this.motion.set(a.target, { kind: 'dodge', t0: hit - 100, dur: 520 }); this.addFx({ kind: 'rise', key: 'fx_dizzy', at: a.target, t0: hit, dur: 450, size: 1 }); }
          else if (defended || T.u.blocking) { this.motion.set(a.target, { kind: 'guard', t0: hit - 80, dur: 560 }); this.addFx({ kind: 'hold', key: 'fx_shield', at: a.target, t0: hit - 50, dur: 650, size: defended ? 2 : 1.5 }); }
          else this.motion.set(a.target, { kind: resisted ? 'resist' : 'hit', t0: hit, dur: resisted ? 480 : 380 });
          if (!big) this.play(this.behindShot(a.actor, a.target, lead + 80), windup);
          this.play(!melee && (big || crit) ? this.projectileShot(a.actor, a.target, hit - projStart + 70) : (a.type === 'special' ? this.topShot(a.actor, a.target, hit - start + 80) : this.attackShot(a.actor, a.target, hit - start + 80)), !melee && (big || crit) ? projStart : start);
          this.play(crit ? (melee ? this.povShot(a.actor, a.target, 950, true) : big ? this.topShot(a.actor, a.target, 1050) : this.povShot(a.actor, a.target, 950)) : (miss ? this.behindShot(a.actor, a.target, 780) : this.impactShot(a.actor, a.target, big ? 1000 : 820)), hit);
          this.busyUntil = Math.max(this.busyUntil, hit + (crit ? 1050 : big ? 1000 : 820));
          this.shakeAt = miss || defended || resisted || a.type === 'basic' ? null : hit;
          sfx(melee ? 'swing' : 'cast', hold + lead);
        } else if (a.type === 'enhancer') {
          const self = a.side !== 'enemy';
          this.motion.set(a.actor, { kind: 'cast', t0: now, dur: 420, to: a.target || a.actor });
          this.addFx({ kind: 'rise', key: self ? 'fx_buff' : 'fx_dizzy', at: a.target || a.actor, t0: now + 220, dur: 800, size: 1 });
          if (!self && T) this.motion.set(a.target, { kind: 'hit', t0: now + 260, dur: 240 });
          impactAt = Math.max(impactAt, now + 260);
          this.play(this.focusShot(a.target && !self ? a.target : a.actor, 1300), now);
          sfx(self ? 'enhance' : 'debuff');
        } else if (a.type === 'summon') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 700, color: '#c48bff' });
          this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: now, dur: 700, size: 1.2 });
          if (T && a.side === 'enemy') {
            const hit = windup + 480; impactAt = Math.max(impactAt, hit);
            this.addFx({ kind: 'proj', key: `fx_${a.element || 'ENERGY'}`, from: a.actor, to: a.target, t0: windup + 160, dur: 320, size: 1.2 });
            this.addFx({ kind: 'burst', key: `fx_${a.element || 'ENERGY'}`, at: a.target, t0: hit, dur: 420, size: 1.6 });
            this.motion.set(a.target, { kind: 'hit', t0: hit, dur: 260 });
            this.play(this.attackShot(a.actor, a.target, 520), windup); this.play(this.impactShot(a.actor, a.target, 700), hit);
            this.busyUntil = Math.max(this.busyUntil, hit + 700);
          } else { this.addFx({ kind: 'hold', key: 'fx_shield', at: a.target || a.actor, t0: now + 200, dur: 800, size: 1.3 }); this.play(this.focusShot(a.actor, 1200), now); }
          sfx('summon');
        } else if (a.type === 'block') {
          this.motion.set(a.actor, { kind: 'guard', t0: now, dur: 850 });
          this.addFx({ kind: 'hold', key: 'fx_shield', at: a.actor, t0: now, dur: 1000, size: 1.5 }); this.play(this.pushShot(a.actor, 1100), now); sfx('block');
        } else if (a.type === 'blitz') {
          this.motion.set(a.actor, { kind: 'shake', t0: now, dur: 450 });
          this.addFx({ kind: 'burst', key: 'fx_RECKLESS', at: a.actor, t0: now, dur: 550, size: 2 }); this.play(this.focusShot(a.actor, 1200), now); sfx('blitz');
        } else if (a.type === 'resolve') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 1000, color: '#ffd36b' });
          this.addFx({ kind: 'pillar', at: a.actor, t0: now, dur: 1300, color: '#ffd36b' });
          this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: now, dur: 900, size: 1.4 });
          this.play(this.spinShot(a.actor, 1700), now); sfx('resolve');
        } else if (a.type === 'focus') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 800, color: a.blitz ? '#ff8f5a' : '#3be8ff' });
          this.addFx({ kind: 'pillar', at: a.actor, t0: now, dur: 800, color: a.blitz ? '#ff8f5a' : '#3be8ff' });
          sfx('focus');
        } else if (a.type === 'ko') {
          this.motion.set(a.actor, { kind: 'ko', t0: impactAt, dur: 700 });
          this.addFx({ kind: 'rise', key: 'ui_skull', at: a.actor, t0: impactAt, dur: 1000, size: 1 });
          this.play(this.pushShot(a.actor, 1300), impactAt + 150);
          sfx('ko', impactAt - now + 120);
        }
      }
      const stack = new Map(); let snd = null;
      for (const e of B.events.splice(0)) {
        if (!this.U(e.uid)) continue;
        const n = stack.get(e.uid) || 0; stack.set(e.uid, n + 1);
        const heal = e.kind === 'heal';
        const label = e.amount === 0 ? ({ miss: 'DODGE', barrier: 'NULLIFIED', shield: 'ABSORBED', immune: 'IMMUNE', repel: 'REPEL', resist: 'RESIST' }[e.kind] || '0') : `${heal ? '+' : '-'}${e.amount.toLocaleString('en-US')}`;
        const color = heal ? '#5cf08f' : e.kind === 'crit' ? '#ffcf4a' : e.amount === 0 ? '#dddddd' : e.kind === 'dmg' ? '#ff6b6b' : '#ffa36b';
        this.pops.push({ uid: e.uid, text: label, color, big: e.kind === 'crit', n, t0: impactAt + n * 110, dur: 1200 });
        const s = heal ? 'heal' : e.kind === 'crit' ? 'crit' : e.kind === 'miss' ? 'miss' : ['barrier', 'shield', 'immune', 'repel', 'resist'].includes(e.kind) ? 'barrier' : e.amount > 0 ? 'hit' : null;
        if (s && (!snd || s === 'crit')) snd = s;
        if (e.kind === 'crit') this.shakeAt = impactAt;
      }
      if (snd) sfx(snd, impactAt - now);
      if (announced) { this.beforeImpact = this.vitals; this.revealAt = impactAt; }
      this.vitals = R.battleVitals(B);
      return announced ? impactAt : null;
    }
    addFx(f) {
      if (f.kind === 'flash') { this.fx.push(f); return; }
      if (f.kind === 'ring') {
        f.mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: col(f.color), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      } else if (f.kind === 'pillar') {
        f.mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: col(f.color), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      } else {
        f.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(META.frames[f.key] ? f.key : 'fx_star'), transparent: true, depthWrite: false, depthTest: f.kind !== 'rise', opacity: 0 }));
      }
      f.mesh.visible = false; this.scene.add(f.mesh); this.fx.push(f);
    }

    // ------------------------------------------------------------ per-frame
    loop() {
      if (this._dead) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      try { this.frame(now, dt); } catch (e) { console.error(e); }
      this._raf = requestAnimationFrame(() => this.loop());
    }
    frame(now, dt) {
      const t = now - this.t0;
      this.direct(now);
      // camera pose + shake
      const cam = this.camera, p = this.pose;
      cam.position.copy(p.pos);
      if (this.shakeAt && now >= this.shakeAt && now < this.shakeAt + 320) { const a = 0.12 * (1 - (now - this.shakeAt) / 320); cam.position.add(V3((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a)); }
      cam.fov = p.fov * (this.fovBoost || 1); cam.updateProjectionMatrix();
      cam.lookAt(p.look);
      // fighters
      for (const x of this.units.values()) this.updateUnit(x, now, t);
      // decorations between the camera and the action fade out
      if (this.decos) for (const s of this.decos) { const dd = s.position.distanceTo(cam.position); s.material.opacity = clamp((dd - 4) / 4, 0.08, 1); }
      // floating rocks + particles
      if (this.floaters) for (const f of this.floaters) { const dy = Math.sin(t / 1400 + f.ph) * 0.35; f.a.position.y = f.y + dy; f.b.position.y = f.y + dy + (f.b.geometry.parameters.radiusTop * 1.1 + 0.2); }
      const pa = this.parts.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        let y = pa.getY(i) - this.partFall * dt * 0.8; let x = pa.getX(i) + Math.sin(t / 900 + i) * dt * 0.4;
        if (y < -2) y = 12; if (y > 12) y = -2;
        pa.setXYZ(i, x, y, pa.getZ(i));
      }
      pa.needsUpdate = true;
      // effects
      this.fx = this.fx.filter(f => {
        const alive = now < f.t0 + f.dur;
        if (!alive && f.mesh) { this.scene.remove(f.mesh); f.mesh.material.dispose(); if (f.kind === 'pillar') f.mesh.geometry.dispose(); }
        return alive;
      });
      for (const f of this.fx) this.updateFx(f, now);
      this.renderer.render(this.scene, cam);
      this.drawOverlay(now);
    }
    updateUnit(x, now, t) {
      const u = x.u, m = this.motion.get(u.uid);
      const { dead } = R.shownVitals(this, u, now);
      let off = V3(0, 0, 0), flash = false, alpha = dead ? 0 : 1, lift = 0;
      if (m && now >= m.t0) {
        const k = Math.min(1, (now - m.t0) / m.dur);
        if (k >= 1 && m.kind !== 'ko') this.motion.delete(u.uid);
        const tgt = m.to && this.U(m.to) ? this.U(m.to).home : null;
        if (m.kind === 'dash' && tgt) { const p = Math.sin(Math.PI * k); const dir = tgt.clone().sub(x.home); const len = dir.length(); dir.normalize(); off = dir.multiplyScalar(Math.max(0, len - 1.1) * p * 0.92); lift = p * 0.5; }
        else if (m.kind === 'cast' && tgt) { const dir = tgt.clone().sub(x.home).normalize(); off = dir.multiplyScalar(0.3 * Math.sin(Math.PI * k)); lift = 0.18 * Math.sin(Math.PI * k); }
        else if (m.kind === 'hit') { const away = x.home.clone().sub(this.teamCenter(u.side === 'party' ? 'enemy' : 'party')).setY(0).normalize(); off = away.multiplyScalar(0.35 * Math.sin(Math.PI * k)); off.x += (Math.random() - 0.5) * 0.06; flash = k < 0.45; }
        else if (m.kind === 'dodge') { const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party'); const d = foe.clone().sub(x.home).setY(0).normalize(); off = V3(-d.z, 0, d.x).multiplyScalar(1.2 * Math.sin(Math.PI * k)); lift = 0.22 * Math.sin(Math.PI * k); }
        else if (m.kind === 'guard') { const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party'); off = foe.clone().sub(x.home).setY(0).normalize().multiplyScalar(-0.16 * Math.sin(Math.PI * k)); lift = 0.12 * Math.sin(Math.PI * k); }
        else if (m.kind === 'resist') { off = V3(0, 0, 0.12 * Math.sin(Math.PI * k)); flash = k < 0.2; }
        else if (m.kind === 'shake') off = V3((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15);
        else if (m.kind === 'ko') { alpha = 1 - k; lift = -k * 0.3; flash = k < 0.2; }
      }
      const bob = dead ? 0 : Math.sin(t / 380 + u.uid.length) * 0.03;
      x.g.position.set(x.home.x + off.x, lift + bob, x.home.z + off.z);
      x.g.visible = alpha > 0.01;
      x.sh.position.y = 0.02 - lift - bob; x.sh.material.opacity = clamp(1 - lift, 0.3, 1) * alpha;
      // face the opponents on screen: flip when their side is to the left in view
      const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party');
      const a = x.home.clone().project(this.camera), b = foe.clone().project(this.camera);
      const flip = b.x < a.x;
      const mode = (flip ? 'f' : '') + (flash ? 'w' : '');
      if (mode !== x.mode) { x.spr.material.map = spriteTex(x.key, mode); x.mode = mode; }
      const camD = this.camera.position.distanceTo(x.g.position.clone().setY(x.size * 0.5));
      const crowd = this.shot && this.shot.uid === u.uid ? 1 : clamp((camD - 2.2) / 2.2, 0.12, 1);
      x.spr.material.opacity = alpha * (dead ? 0.5 : 1) * crowd;
      // selection rings: gold = current turn, cyan pulse = valid target
      const cur = this.B.current === u.uid && !this.B.over, tg = this.targetable.has(u.uid);
      x.ring.material.color.set(tg ? 0x3be8ff : 0xffcf4a);
      x.ring.material.opacity = tg ? 0.55 + 0.45 * Math.sin(now / 120) : cur ? 0.7 + 0.3 * Math.sin(now / 160) : 0;
      x.bubble.material.opacity = u.dead ? 0 : (u.barrier > 0 ? 0.18 : 0) + (u.blocking ? 0.14 : 0);
    }
    updateFx(f, now) {
      if (f.kind === 'flash') return;
      const m = f.mesh;
      if (now < f.t0) { m.visible = false; return; }
      m.visible = true;
      const k = (now - f.t0) / f.dur;
      if (f.kind === 'proj') {
        const a = this.chest(f.from), b = this.chest(f.to);
        m.position.copy(a.lerp(b, k)).add(V3(0, Math.sin(Math.PI * k) * 1.2, 0));
        m.scale.set(f.size, f.size, 1); m.material.opacity = 1;
      } else if (f.kind === 'burst') {
        m.position.copy(this.chest(f.at)); const s = f.size * (0.6 + 0.7 * Math.sin(Math.PI * Math.min(1, k * 1.3))); m.scale.set(s, s, 1); m.material.opacity = 1 - k * k;
      } else if (f.kind === 'rise') {
        const x = this.U(f.at); m.position.copy(x.g.position).add(V3(0, x.size + 0.3 + k * 0.9, 0)); m.scale.set(f.size, f.size, 1); m.material.opacity = 1 - k;
      } else if (f.kind === 'hold') {
        const x = this.U(f.at); m.position.copy(this.chest(f.at)).add(V3(0, 0, 0)); m.scale.set(f.size, f.size, 1); m.material.opacity = 1 - k * k; m.position.y += x.size * 0.1;
      } else if (f.kind === 'ring') {
        const x = this.U(f.at); m.position.copy(x.home).setY(0.06); m.scale.setScalar(0.8 + k * 3.5); m.material.opacity = 0.9 * (1 - k);
      } else if (f.kind === 'pillar') {
        const x = this.U(f.at); m.position.copy(x.home).setY(3.5); m.material.opacity = 0.4 * Math.sin(Math.PI * k); m.scale.set(1 + k * 0.3, 1, 1 + k * 0.3);
      }
    }
    // names, bars, status icons and damage numbers drawn crisp at screen resolution
    drawOverlay(now) {
      const g = this.og, d = this.dpr, W = this.ov.width, H = this.ov.height;
      g.clearRect(0, 0, W, H);
      const toScreen = v => { const p = v.clone().project(this.camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
      g.textAlign = 'center';
      for (const x of this.units.values()) {
        const u = x.u, vitals = R.shownVitals(this, u, now); if (vitals.dead || !x.g.visible) continue;
        const [sx, sy, z] = toScreen(x.g.position.clone().add(V3(0, x.size + 0.05, 0)));
        if (z > 1 || sx < -50 || sx > W + 50) continue;
        const bw = (u.isBoss ? 64 : 46) * d, bh = 4 * d;
        g.font = `800 ${Math.round(10 * d)}px Inter, system-ui, sans-serif`;
        g.lineWidth = 3 * d; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(u.name, sx, sy - 9 * d);
        g.fillStyle = u.side === 'party' ? '#ffffff' : '#ffc6d6'; g.fillText(u.name, sx, sy - 9 * d);
        g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(sx - bw / 2 - d, sy - 6 * d, bw + 2 * d, bh + 4 * d);
        const hp = clamp(vitals.hp / vitals.maxHp, 0, 1);
        g.fillStyle = hp < 0.3 ? '#ff4d4d' : '#38d47a'; g.fillRect(sx - bw / 2, sy - 5 * d, bw * hp, bh);
        g.fillStyle = '#3d9bff'; g.fillRect(sx - bw / 2, sy - 5 * d + bh + d, bw * clamp(u.stamina / 100, 0, 1), d * 1.5);
        const icons = (u.stunned ? '💫' : '') + (u.rest > 0 ? '💤' : '') + (u.burn > 0 ? '🔥' : '') + (u.poison > 0 ? '🧪' : '') + (u.rot > 0 ? '🩻' : '') + (u.frozen ? '❄️' : '');
        if (icons) { g.font = `${Math.round(11 * d)}px system-ui`; g.fillText(icons, sx, sy - 22 * d); }
      }
      this.pops = this.pops.filter(p => now < p.t0 + p.dur);
      for (const p of this.pops) {
        if (now < p.t0) continue;
        const x = this.U(p.uid); if (!x) continue;
        const k = (now - p.t0) / p.dur;
        const [sx, sy] = toScreen(x.g.position.clone().add(V3(0, x.size * 0.75, 0)));
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.55 : 1;
        g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        g.font = `900 ${Math.round((p.big ? 26 : 19) * pop * d)}px Inter, system-ui, sans-serif`;
        const y = sy - (k * 34 + p.n * 18) * d, xx = sx + (p.n % 2 ? 18 : -14) * d;
        g.lineWidth = 4 * d; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(p.text, xx, y);
        g.fillStyle = p.color; g.fillText(p.text, xx, y);
        g.globalAlpha = 1;
      }
      this.callouts = this.callouts.filter(c => now < c.t0 + c.dur);
      for (const c of this.callouts) {
        if (now < c.t0) continue;
        const x = this.U(c.uid); if (!x || !x.g.visible) continue;
        const [sx, sy, z] = toScreen(x.g.position.clone().add(V3(0, x.size + 0.75, 0)));
        if (z > 1 || sx < -80 || sx > W + 80) continue;
        const k = (now - c.t0) / c.dur, alpha = Math.min(1, k * 5, (1 - k) * 4);
        const label = c.text.length > 28 ? c.text.slice(0, 27) + '…' : c.text;
        const y = sy - (c.trait ? 63 : 38) * d - Math.sin(Math.PI * k) * 8 * d;
        g.globalAlpha = alpha;
        g.font = `900 ${Math.round((c.trait ? 16 : 18) * d)}px Inter, system-ui, sans-serif`;
        g.lineWidth = 5 * d; g.strokeStyle = 'rgba(0,0,0,.9)'; g.strokeText(label, sx, y);
        g.fillStyle = c.trait ? '#dcb3ff' : '#fff2a6'; g.fillText(label, sx, y);
        g.globalAlpha = 1;
      }
      for (const f of this.fx) if (f.kind === 'flash' && now >= f.t0) { g.fillStyle = `rgba(255,255,255,${0.45 * (1 - (now - f.t0) / f.dur)})`; g.fillRect(0, 0, W, H); }
      // letterbox bars during cinematic close-ups
      const cine = this.shot && ['spin', 'attack', 'impact', 'behind', 'top', 'projectile', 'defender-pov', 'attacker-pov'].includes(this.shot.name);
      this.bars = lerp(this.bars || 0, cine ? 1 : 0, 0.12);
      if (this.bars > 0.01) { const bh = H * 0.06 * this.bars; g.fillStyle = '#000'; g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh); }
    }
    destroy() {
      this._dead = true; cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('click', this._click); this.canvas.removeEventListener('mousemove', this._move);
      root.removeEventListener('resize', this._resize); if (this._ro) this._ro.disconnect();
      this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this.renderer.dispose();
      if (this.ov.parentNode) this.ov.parentNode.removeChild(this.ov);
    }
  }
  Battle3D.supported = supported;
  R.Battle3D = Battle3D;
})(window);
