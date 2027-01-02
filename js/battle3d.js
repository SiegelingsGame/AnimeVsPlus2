/* ANIME VS+ Adventure — full-screen 3D battle locations with a cinematic camera.
 * Three.js (js/vendor/three.min.js, MIT). Pixel-art fighters are billboards in a continuous 3D landscape, the scene is
 * rendered at low resolution and scaled up with nearest-neighbour for an HD-2D look.
 * Slow arena orbits and attack sweeps, with closer perspectives on critical hits.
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
  // While consume() schedules an attack, `staged` holds how long the fighters run into place first (js/battle_motion.js);
  // everything it plans is that much later. It is 0 the rest of the time, so clock() is then the plain time.
  let staged = 0;
  const clock = () => performance.now() + staged;
  const sfx = (n, d) => root.AVAudio && root.AVAudio.sfx(n, (d || 0) + staged);
  const MELEE = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  // Effects intensity (Settings): 'reduced' drops screen flashes, shake, flicker and the ultimate vignette.
  const REDUCED = () => root.AVEffectsMode === 'reduced';
  // Low-end devices (few cores, little memory, small touch screens) get a smaller particle budget.
  const LOW_END = (() => {
    try {
      const small = Math.min(screen.width, screen.height) < 500 && matchMedia('(pointer: coarse)').matches;
      return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || small;
    } catch (e) { return false; }
  })();
  // Real cast shadows in battle locations: the size of the shadow map. They are drawn once per battle, so all but the weakest devices
  // (2 cores or 2 GB and below) get them; phones and devices with 4 cores or 4 GB and below get the smaller map with plain filtering.
  const SHADOWS = (() => {
    try {
      const cores = navigator.hardwareConcurrency || 8, memory = navigator.deviceMemory || 8;
      if (cores <= 2 || memory <= 2) return 0;
      return cores <= 4 || memory <= 4 || (Math.min(screen.width, screen.height) < 500 && matchMedia('(pointer: coarse)').matches) ? 1024 : 2048;
    } catch (e) { return 0; }
  })();
  // Equipped arms tint the weapon's glow and trail by kind.
  const ARM_GLOW = { BASIC: '#cfd7e2', SPECIAL: '#ffd34a', ULTIMATE: '#ff8a3a', SHIELD: '#7fe0ff', BARRIER: '#5affd0', PARRY: '#ffe08a', SIPHON: '#ff3a55', ULTIMAX: '#e0a0ff', MANA: '#6a8aff' };
  // Buffs (and burning) set the weapon alight: [test, particle element, colour].
  const BUFF_GLOW = [
    [u => u.burn > 0, 'FIRE', '#ff6a2a'], [u => u.enraged, 'RECKLESS', '#ff4a3a'], [u => u.shock > 0, 'ELECTRIC', '#fff27a'],
    [u => u.waterBuff > 0, 'WATER', '#6cc4ff'], [u => u.resolved, 'LIGHT', '#ffe08a'], [u => u.apBuff > 0, 'FIRE', '#ffb04a'], [u => u.critStrikes > 0, 'SWORD', '#ffffff']
  ];
  // How a fighter is knocked out by the element that finished them.
  const KO_STYLE = { ICE: 'shatter', FIRE: 'ash', DRACONIC: 'ash', POISON: 'dissolve', ROT: 'dissolve', ELECTRIC: 'fry', LIGHT: 'ascend', LIFE: 'ascend', DARK: 'smoke', DEATH: 'smoke', GRAVITY: 'crush', WIND: 'blown' };
  // How a struck fighter reacts to each element (hitMotion): crushed, frozen, jolted, launched, shoved, lifted,
  // slowed, blinded, darkened, put to sleep.
  const HIT_REACTION = { GRAVITY: 'flatten', ICE: 'freeze', ELECTRIC: 'jolt', WIND: 'launch', WATER: 'slide', PSYCHIC: 'levitate', TIME: 'slow', LIGHT: 'whiteout', DARK: 'dim', SLEEP: 'slump' };
  const REACTION_DUR = { flatten: 950, freeze: 950, jolt: 600, launch: 900, slide: 750, levitate: 1300, slow: 1300, whiteout: 600, dim: 900, slump: 1100 };
  // Plain weapon damage: when the weapon's own missile flies, it replaces the generic streak for these.
  const WEAPON_ELEMENTS = ['RANGED', 'GUN', 'PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED'];
  // Where drawn pistols sit, as [across the screen, height] in fighter heights, measured on the empty-handed aim frames
  // (AVAttackStyle.gunPose): the fist is about 0.35 out and 0.55 up; a pistol's centre sits a little ahead of its grip.
  // aim/muzzle: the outstretched hand; aim2/muzzle2: the second pistol, held just under the first so both read at a glance.
  const GUN_ANCHOR = { aim: [0.45, 0.57], muzzle: [0.62, 0.6], aim2: [0.37, 0.44], muzzle2: [0.54, 0.47] };
  const DARK = ['storm', 'abyss', 'rift', 'cave'];
  const ORBIT_RATE = 0.00018;

  // ------------------------------------------------------------------ textures
  const SHEET = new Image(); let sheetReady = false; const waiters = [];
  SHEET.onload = () => { sheetReady = true; waiters.splice(0).forEach(f => f()); };
  window.AVSprites.load(SHEET);
  const texCache = new Map();
  function nearest(t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return t; }
  /** Billboard texture for a sprite key. mode: '' | 'f' (flipped) | 'w' (white flash) | 'fw'. */
  function spriteTex(key, mode = '') {
    const k = key + '|' + mode;
    if (texCache.has(k)) return texCache.get(k);
    const C0 = root.AVCustom, cust0 = C0 && C0.has(key) && !C0.baseOf(key) ? C0.source(key) : null;
    const N = cust0 ? cust0.width : 16;   // 32px creatures keep their resolution
    const c = document.createElement('canvas'); c.width = c.height = N;
    const t = nearest(new THREE.CanvasTexture(c));
    const draw = () => {
      // sprites drawn in code (NPC variants, animated monsters: js/custom_sprites.js) come from their own canvas
      const C = root.AVCustom, cust = C && C.has(key) && (!C.baseOf(key) || C.isReady()) ? C.source(key) : null;
      const f = cust ? [0, 0] : META.frames[(C && C.baseOf(key)) || key] || META.frames.fx_star; const g = c.getContext('2d');
      const sw = cust ? cust.width : 16;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, N, N);
      if (mode.includes('f')) { g.translate(N, 0); g.scale(-1, 1); }
      g.drawImage(cust || SHEET, f[0], f[1], sw, sw, 0, 0, N, N);
      if (mode.includes('w')) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); }
      t.needsUpdate = true;
    };
    if (sheetReady) draw(); else waiters.push(draw);
    if (root.AVCustom && root.AVCustom.baseOf(key) && !root.AVCustom.isReady()) root.AVCustom.whenReady(draw);
    if (texCache.size >= (LOW_END ? 96 : 256)) {
      const oldest = texCache.keys().next().value;
      const ot = texCache.get(oldest);
      ot?.dispose();
      if (ot?.image && typeof ot.image.getContext === 'function') ot.image.width = ot.image.height = 0;
      texCache.delete(oldest);
    }
    texCache.set(k, t);
    return t;
  }
  // Battle movement styles for LPC class sprites (set per subclass/speciality in tools/lpc_designs.js).
  // Melee: lunge (arc in), charge (fast low rush), leap (high jump onto the target), blink (vanish, reappear, strike).
  // Ranged/cast: hover (rise), channel (rooted, trembling), recoil (kicked back by the shot), step (step into it).
  // Godot: one Tween/AnimationPlayer track per style driving the unit's offset, height and modulate.a.
  // Signature attacks (js/attack_styles.js): whirl (charge in and spin like a top), leapspin (somersault leap into a
  // slam), swoop (wings: climb, then dive onto the target and glide home), warp (time stop: vanish, reappear behind the target, strike, return).
  const SWING_WINDOW = { lunge: [0.3, 0.75], charge: [0.4, 0.75], leap: [0.15, 0.8], blink: [0.35, 0.8], hover: [0, 1], channel: [0, 1], recoil: [0, 0.6], step: [0.15, 0.8],
    whirl: [0.35, 0.8], leapspin: [0.5, 0.85], warp: [0.3, 0.8], shadowstep: [0.3, 0.8], iai: [0.1, 0.32], swoop: [0.45, 0.8] };
  // The attack's style decides (it already keeps the design's own movement where that fits the attack);
  // outside an attack the sheet's designed style is used.
  function moveStyleOf(x, style) {
    if (style && style.move) return style.move;
    const id = root.AVLpc && root.AVLpc.resolve(x.key), sh = id && root.AVLpc.sheet(id);
    return (sh && sh.move) || null;
  }
  /** 0..1 how far a fighter is leaning back to aim upward at point k of an attack released at `release`. */
  function aimUpAmount(k, release) {
    const a = release - 0.32, b = release + 0.14;
    if (k <= a || k >= b + 0.1) return 0;
    if (k < a + 0.1) return (k - a) / 0.1;
    if (k > b) return 1 - (k - b) / 0.1;
    return 1;
  }
  function moveOffset(kind, style, k, toTarget) {
    const len = toTarget.length(), dir = toTarget.clone().normalize(), reach = Math.max(0, len - 1.1), S = Math.sin(Math.PI * k);
    let d = 0, lift = 0, alpha = 1, side = 0, spin = 0, turn = false;
    if (kind === 'dash') {
      if (style === 'whirl') {
        // rush in, then spin like a top through the swing (the sprite whips between facings), and back out
        const p = k < 0.35 ? Math.pow(k / 0.35, 2) : k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2; d = reach * 0.95 * p; lift = 0.06 * S;
        if (k >= 0.35 && k < 0.8) turn = Math.floor((k - 0.35) * 44) % 2 === 1;
      } else if (style === 'leapspin') {
        // a high somersault leap (two full turns in the air) that slams down onto the target
        const p = k < 0.55 ? Math.sin(Math.PI / 2 * k / 0.55) : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; d = reach * 0.92 * p;
        lift = k < 0.55 ? 1.9 * Math.sin(Math.PI * k / 0.55) : 0; spin = k < 0.55 ? -Math.PI * 4 * (k / 0.55) : 0;
      } else if (style === 'swoop') {
        // up off the ground and a little back, a beat in the air, then down onto the target and home in a low glide
        const e = t => t * t * (3 - 2 * t);
        if (k < 0.34) { const p = e(k / 0.34); d = -0.5 * p; lift = 2.3 * p; }
        else if (k < 0.44) { d = -0.5; lift = 2.3 + 0.12 * Math.sin(Math.PI * (k - 0.34) / 0.1); }
        else if (k < 0.66) { const p = Math.pow((k - 0.44) / 0.22, 1.6); d = -0.5 + (reach * 0.95 + 0.5) * p; lift = 2.3 * (1 - p) + 0.12 * p; }
        else if (k < 0.78) { d = reach * 0.95; lift = 0.12; }
        else { const p = e((k - 0.78) / 0.22); d = reach * 0.95 * (1 - p); lift = 0.12 * (1 - p) + 0.7 * Math.sin(Math.PI * p); }
      } else if (style === 'iai') {
        // quick-draw: dash straight through the target in one cut, hold the finishing pose beyond it, return
        const past = len + 1.3;
        if (k < 0.3) d = past * Math.pow(k / 0.3, 0.6);
        else if (k < 0.84) d = past;
        else { d = past * (1 - (k - 0.84) / 0.16); alpha = k < 0.9 ? 0.35 : 1; }
      } else if (style === 'warp' || style === 'shadowstep') {
        // time stop: flicker out, reappear just behind the target, strike from there, flicker out, back home
        const behind = len + 0.95;
        if (k < 0.16) alpha = (1 - k / 0.16) * (Math.floor(k * 120) % 2 ? 0.4 : 1);
        else if (k < 0.26) { alpha = 0; d = behind; }
        else if (k < 0.84) { d = behind; alpha = k < 0.32 ? (k - 0.26) / 0.06 : 1; turn = true; }
        else if (k < 0.92) { d = behind; alpha = 1 - (k - 0.84) / 0.08; turn = true; }
        else alpha = (k - 0.92) / 0.08;
        alpha = Math.max(0, alpha);
      } else if (style === 'charge') { const p = k < 0.45 ? Math.pow(k / 0.45, 2) : k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; d = reach * 0.96 * p; lift = 0.08 * S; }
      else if (style === 'leap') { const p = k < 0.55 ? Math.sin(Math.PI / 2 * k / 0.55) : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; d = reach * 0.92 * p; lift = k < 0.55 ? 1.6 * Math.sin(Math.PI * k / 0.55) : 0; }
      else if (style === 'blink') {
        const at = k >= 0.3 && k < 0.85; d = at ? reach * 0.95 : 0;
        alpha = k < 0.2 ? 1 : k < 0.3 ? 1 - (k - 0.2) / 0.1 : k < 0.38 ? (k - 0.3) / 0.08 : k < 0.78 ? 1 : k < 0.85 ? 1 - (k - 0.78) / 0.07 : k < 0.93 ? (k - 0.85) / 0.08 : 1;
        alpha = Math.max(0.02, alpha);
      }
      else {
        // lunge: arc in so the fighter reaches the target as the blow lands (0.7), then spring back
        const p = k < 0.7 ? Math.sin(Math.PI / 2 * k / 0.7) : Math.cos(Math.PI / 2 * (k - 0.7) / 0.3);
        d = reach * 0.92 * p; lift = k < 0.7 ? 0.5 * Math.sin(Math.PI * k / 0.7) : 0;
      }
    } else {
      if (style === 'hover') { d = 0.15 * S; lift = 0.55 * S; }
      else if (style === 'channel') { d = 0.05 * S; lift = 0.08 * S; side = 0.035 * Math.sin(k * 90) * S; }
      else if (style === 'recoil') { d = k < 0.45 ? 0.25 * Math.sin(Math.PI * k / 0.45) : -0.45 * Math.sin(Math.PI * (k - 0.45) / 0.55); lift = k > 0.45 ? 0.12 * Math.sin(Math.PI * (k - 0.45) / 0.55) : 0; }
      else if (style === 'step') { d = 0.55 * S; lift = 0.1 * S; }
      else { d = 0.3 * S; lift = 0.18 * S; }
    }
    const off = dir.clone().multiplyScalar(d);
    if (side) { off.x += -dir.z * side; off.z += dir.x * side; }
    return { off, lift, alpha, spin, turn };
  }
  function canvasTex(w, h, paint, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = nearest(new THREE.CanvasTexture(c));
    t._ownedCanvas = true;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const col = c => new THREE.Color(c);

  // One answer for the whole game (js/world3d.js), so asking never leaves a spare WebGL context behind.
  const supported = () => !!root.AVWorld3D?.supported();

  // ------------------------------------------------------------------ arena layout (world units: 1 = one tile)
  const PARTY = [[-3.2, 0], [-4.7, -2.3], [-4.7, 2.3], [-6.2, 1.15]]; // the fourth spot is for a trait's temporary copy
  const FOES = [[3.2, 0], [4.7, 2.3], [4.7, -2.3]];
  const decoKey = (b, k) => (b === 'cave' || b === 'ruins' ? { a: 'o_boulder', b: 'o_crystal', c: 'o_rubble', d: 'o_pillar', e: 'o_rubble' }[k] : `map_${({ grove: 'outskirts', marsh: 'outskirts', volcanic: 'ember', crypt: 'abyss' }[b] || b)}_${k}`);

  // ------------------------------------------------------------------ pixelfx sprite-sheet effects
  // Sheets come from tools/build_fx.py (assets/fx + js/fx_data.js); which effect plays when is AVData.FX.
  // Godot: AnimatedSprite3D billboards with SpriteFrames built from the same sheets (pivot -> offset).
  const FXD = () => root.AVFX || null;
  const FXT = () => (root.AVData && root.AVData.FX) || null;
  const fxImgs = new Map();
  function fxImage(id) {
    let img = fxImgs.get(id);
    if (!img) { img = new Image(); img.src = FXD()[id].img; fxImgs.set(id, img); }
    return img;
  }

  class Battle3D {
    constructor(canvas, B, opts) {
      this.B = B; this.o = opts; this.canvas = canvas;
      this.place = opts.place || null; // where an expansion area's fight stands (js/battle_places.js)
      this.biome = this.place ? root.AVBattlePlaces.biome(this.place) : R.BIOMES[opts.biome] ? opts.biome : 'outskirts';
      this.P = R.BIOMES[this.biome];
      this.box = canvas.parentElement;
      this._lpcTex = new Map();
      root.AVWorld3D?.releaseParked?.();
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: LOW_END ? 'default' : 'high-performance' });
      try { this.initialize(canvas, B); }
      catch (error) { this.destroy(); throw error; }
    }
    lpcTex(c) {
      let t = this._lpcTex.get(c);
      if (!t) { t = nearest(new THREE.CanvasTexture(c)); this._lpcTex.set(c, t); }
      return t;
    }
    initialize(canvas, B) {
      this._lost = e => {
        e.preventDefault();
        this.pause(true, 'context');
        this.o.onFrame?.(false);
        // Keep the scene graph and turn state. Three uploads these resources
        // again on the first uncovered frame after restoration.
        this.releaseResources();
      };
      this._restored = () => {
        this.o.renderHeight = Math.min(this.o.renderHeight || 400, 400);
        this.resize();
        if (this.sky) this.renderer.shadowMap.needsUpdate = true; // the baked shadows went with the old context
        this.pause(false, 'context');
      };
      canvas.addEventListener('webglcontextlost', this._lost);
      canvas.addEventListener('webglcontextrestored', this._restored);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
      this.insets = { top: 0, bottom: 0, left: 0, right: 0 };
      this.units = new Map(); this.fx = []; this.pops = []; this.callouts = []; this.motion = new Map(); this.slashes = []; this.vignette = null;
      // particle budget (recycled sprites, fewer on low-end devices) and the element that last hit each fighter
      this.fxBudget = LOW_END ? 70 : 180; this.spritePool = []; this.lastHitEl = {};
      this.targetable = new Set();
      this.t0 = clock(); this.last = this.t0;
      // overlay for names, bars and damage numbers
      this.ov = document.createElement('canvas'); this.ov.className = 'arena-ov';
      this.box.appendChild(this.ov); this.og = this.ov.getContext('2d');
      this.build();
      this.makeUnits();
      if (!this.o.preview) this.preloadFx();
      // camera director state
      this.pose = { pos: V3(0, 7, 13), look: V3(0, 0.6, 0), fov: 42 };
      this.shots = []; this.shot = null; this.blendFrom = null;
      this.orbitAngle = Math.PI / 2;
      this.shake = 0; this.speed = 1; this.busyUntil = 0; this.shotHistory = [];
      this.vitals = R.battleVitals(B);
      this.play(this.orbitShot());
      // input
      this.ray = new THREE.Raycaster();
      this._click = e => { const u = this.pickAt(e); if (u && this.o.onPick) this.o.onPick(u); };
      this._move = e => { const u = this.pickAt(e); this.hoverUnit(u); canvas.style.cursor = u ? 'pointer' : 'default'; };
      this._leave = () => this.hoverUnit(null);
      canvas.addEventListener('click', this._click); canvas.addEventListener('mousemove', this._move); canvas.addEventListener('mouseleave', this._leave);
      this._resize = () => {
        if (this.covers?.size) this.resizePending = true;
        else this.resize();
      };
      root.addEventListener('resize', this._resize);
      if (root.ResizeObserver) { this._ro = new ResizeObserver(this._resize); this._ro.observe(this.box); }
      this.resize();
      this._dead = false; this.started = true;
      this.loop();
    }

    // ------------------------------------------------------------ world
    build() {
      const S = this.scene, P = this.P, rnd = rng(hash(this.biome + (this.o.site || 'wild')));
      const place = this.place, dark = DARK.includes(this.biome) || !!P.dark;
      // a battle location brings its own hour: painted sky, sun, shadows and weather (js/battle_sky.js). Previews and story areas keep the plain dome.
      const mood = !this.o.preview && !place && !this.o.city && root.AVBattleSky && root.AVBattleLocations ? root.AVBattleSky.mood(this.biome) : null;
      const horizon = mood ? mood.haze : P.sky[1];
      if (!mood) {
        const fogC = col(P.sky[1]).lerp(col(P.sky[0]), 0.25);
        S.fog = new THREE.Fog(fogC, this.o.site === 'cave' ? 18 : 45, this.o.site === 'cave' ? 75 : 150);
        // sky dome with a vertical gradient (top → horizon → below)
        const skyG = new THREE.SphereGeometry(200, this.o.preview ? 16 : 32, this.o.preview ? 8 : 16);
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
        if (dark && !P.inside) { // stars
          const g = new THREE.BufferGeometry(), p = [];
          for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, e = 0.05 + rnd() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 180, Math.sin(e) * 180, Math.sin(a) * Math.cos(e) * 180); }
          g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
          S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, fog: false })));
        }
      }
      // mountain rings (far ones fade into the fog: atmospheric depth; skipped in lightweight modal previews to save 3x 1024x128 canvases)
      const ridgeTex = (seed, jag) => canvasTex(1024, 128, (g, w, h) => {
        const r = rng(seed); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h);
        let y = h * 0.5; for (let x = 0; x <= w; x += 8) { y = clamp(y + (r() - 0.5) * jag, h * 0.08, h * 0.9); g.lineTo(x, y); if (r() < 0.25) g.lineTo(x + 4, y - r() * jag * 0.8); }
        g.lineTo(w, h); g.closePath(); g.fill();
      }, [3, 1]);
      (P.inside || this.o.preview || (mood && mood.inside) ? [] : mood ? [[100, 34, 0.3, 50], [135, 50, 0.16, 70]] : [[70, 26, 0.55, 40], [100, 38, 0.4, 56], [135, 52, 0.28, 70]]).forEach(([rad, hgt, shadeK, jag], i) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hgt, 64, 1, true), new THREE.MeshBasicMaterial({ map: ridgeTex(hash(this.biome) + i, jag), transparent: true, alphaTest: 0.5, side: THREE.BackSide, color: col(P.side[0]).lerp(col(horizon), 1 - shadeK) }));
        m.position.y = hgt / 2 - 10 - i * 2; m.rotation.y = rnd() * 6; S.add(m);
      });
      // sea of mist under the floating stadium
      const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshBasicMaterial({ color: mood ? col(horizon) : col(P.sky[1]).multiplyScalar(dark ? 0.45 : 0.92), transparent: true, opacity: 0.92 }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = -14; S.add(sea);
      // lights
      if (!mood) {
        if (place) { // the light of the area's own hour, a little brighter than on the map so every fighter reads
          const h = place.light; S.add(new THREE.HemisphereLight(col(h.hemiS), col(h.hemiG), h.hemiI + (dark ? 0.3 : 0.06)));
          const sunP = new THREE.DirectionalLight(col(h.sun), h.sunI + (dark ? 0.1 : -0.12)); sunP.position.set(-8, 14, -6); S.add(sunP);
        } else S.add(new THREE.HemisphereLight(col(P.sky[0]).lerp(col('#ffffff'), 0.5), col(P.side[1]), dark ? 0.75 : 0.95));
        if (!place) { const sunL = new THREE.DirectionalLight(dark ? 0xc8b8ff : 0xfff0d0, dark ? 0.55 : 0.85); sunL.position.set(-8, 14, -6); S.add(sunL); }
      }
      this.buildLandscape(S, P, rnd);
      if (mood && this.location) { // Godot: DirectionalLight3D shadows (off on low-end phones)
        const shadows = SHADOWS; this.renderer.shadowMap.enabled = !!shadows; this.renderer.shadowMap.type = shadows > 1024 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
        this.sky = root.AVBattleSky.build(THREE, S, { biome: this.biome, inside: this.location.inside, rnd, lowEnd: LOW_END, reduced: REDUCED, glows: this.location.glows, shadows });
        this.landscape.hour = this.sky.hour;
        // The sun and the scenery never move, so the shadows are drawn once, here, while every piece is still solid, and reused every frame.
        // (Sails, floating isles and faded pieces keep the shadow they had.) Godot: DirectionalLight3D with baked shadows / LightmapGI.
        if (shadows) { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; this.renderer.render(S, this.camera); }
      }
      // drifting particles
      const PC = { outskirts: ['#d8f0a8', 0.9], ember: ['#ffb35a', -1], frost: ['#ffffff', 1.2], storm: ['#8af4ff', -0.4], abyss: ['#c79aff', -0.5], cave: ['#e8d7a8', 0.3], rift: ['#ffe58a', -0.6] }[this.biome] || (P.motes ? [P.motes[0], { ember: -1, spark: -0.4, dust: 0.2, snow: 1.2 }[P.motes[1]] ?? 0.9] : ['#ffffff', 1]);
      const pg = new THREE.BufferGeometry(), pp = [];
      const partCount = this.o.preview ? 36 : LOW_END ? 96 : 160;
      for (let k = 0; k < partCount; k++) pp.push((rnd() - 0.5) * 34, rnd() * 14 - 2, (rnd() - 0.5) * 34);
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
      this.parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: col(PC[0]), size: 0.09, transparent: true, opacity: 0.85 }));
      this.partFall = PC[1]; S.add(this.parts);
      // shared FX resources
      this.shadowTex = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 2, 16, 16, 16); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
      this.shadowTex.minFilter = this.shadowTex.magFilter = THREE.LinearFilter;
      this.ringGeo = new THREE.RingGeometry(0.62, 0.78, 40); this.ringGeo.rotateX(-Math.PI / 2);
      this.shadowGeo = new THREE.PlaneGeometry(1.6, 0.9); this.shadowGeo.rotateX(-Math.PI / 2);
      this.buildDefenseGeometry();
    }
    buildLandscape(S, P, rnd) {
      const site = this.o.site || 'wild';
      const ground = canvasTex(128, 128, (g, w, h) => {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const v = rnd();
          g.fillStyle = P.top[v < 0.5 ? 0 : v < 0.78 ? 1 : v < 0.94 ? 2 : 3];
          g.fillRect(x, y, 1, 1);
        }
        for (let i = 0; i < 600; i++) {
          g.fillStyle = i % 3 ? '#ffffff1f' : '#00000024';
          g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 2);
        }
        if (this.place) root.AVBattlePlaces.floor(g, this.place, rnd);
      }, [22, 22]);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshLambertMaterial({ map: ground, side: THREE.DoubleSide }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -0.035; floor.receiveShadow = true; S.add(floor);
      if (this.place) { this.placeLook = root.AVBattlePlaces.build(THREE, S, this.place, rnd, { spriteTex }); this.landscape = { site, biome: this.biome, place: this.place.id, hour: this.place.hour }; return; }
      if (!this.o.preview && root.AVBattleLocations) { // a composed place (js/battle_locations.js); the small menu previews stay bare
        this.location = root.AVBattleLocations.build(THREE, S, { biome: this.biome, site, P, rnd, spriteTex, lowEnd: LOW_END, shadows: !!SHADOWS && !!root.AVBattleSky });
        this.waterTex = this.location.waterTex; this.landscape = { site, biome: this.biome, name: this.location.name }; return;
      }
      if (site === 'town' || site === 'castle') {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(site === 'castle' ? 7 : 5, 150), new THREE.MeshLambertMaterial({ color: P.path[0], transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
        road.rotation.x = -Math.PI / 2; road.position.y = -0.018; S.add(road);
      }
      if (site === 'river') this.buildRiver(S, P, rnd);
      if (site === 'cave') this.buildCave(S, P, rnd);
      else if (site === 'town' || site === 'castle') this.buildTown(S, P, rnd, site === 'castle');
      else this.buildWilderness(S, P, rnd);
      this.landscape = { site, biome: this.biome };
    }
    buildWilderness(S, P, rnd) {
      const forest = ['outskirts', 'grove', 'meadow', 'marsh', 'coast', 'highlands', 'frost'].includes(this.biome);
      const fullCount = forest ? this.biome === 'grove' ? 720 : this.biome === 'outskirts' ? 500 : this.biome === 'coast' ? 170 : 350 : 100;
      const count = this.o.preview ? (LOW_END ? Math.min(28, Math.round(fullCount * 0.12)) : Math.round(fullCount * 0.35)) : fullCount;
      const trunk = new THREE.InstancedMesh(forest ? new THREE.CylinderGeometry(0.28, 0.42, 1, 6) : new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: forest ? 0x705438 : 0xffffff }), count);
      const crown = forest ? new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), count) : null;
      const palette = this.biome === 'frost' || this.biome === 'highlands' ? ['#d4e9e8', '#a9c8c6', '#e6f2ef', '#8daead'] : this.biome === 'marsh' ? ['#416f60', '#517e63', '#63886b', '#355b58'] : this.biome === 'grove' ? ['#285b39', '#327246', '#498858', '#204f38'] : ['#568b3e', '#689946', '#427937', '#79a54c'];
      const mat = new THREE.Matrix4(), trees = [];
      for (let i = 0; i < count; i++) {
        const near = forest && i < (this.biome === 'grove' ? 7 : 3);
        const angle = near ? (i + 0.4) * Math.PI * 2 / (this.biome === 'grove' ? 7 : 3) : rnd() * Math.PI * 2;
        const minRadius = this.o.site === 'river' ? 32 : 22;
        const radius = near ? 6.5 + rnd() * 1.5 : minRadius + Math.sqrt(rnd()) * (88 - minRadius);
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
        const height = near ? 1.1 + rnd() * 0.6 : forest ? 2.6 + rnd() * 2.8 : 0.7 + rnd() * 2.1;
        const spread = near ? 0.55 + rnd() * 0.25 : forest ? 1.8 + rnd() * 1.2 : 0.8 + rnd() * 1.5;
        mat.makeScale(forest ? 1 : spread, height, forest ? 1 : spread * 0.8).setPosition(x, forest ? height / 2 : height * 0.35, z); trunk.setMatrixAt(i, mat);
        if (crown) {
          mat.makeScale(spread, spread * 0.9, spread).setPosition(x, height + 0.1, z); crown.setMatrixAt(i, mat);
          crown.setColorAt(i, col(palette[Math.floor(rnd() * palette.length)]));
        } else trunk.setColorAt(i, col(P.side[Math.floor(rnd() * 2)]));
        trees.push({ x, z });
      }
      trunk.instanceMatrix.needsUpdate = true;
      if (crown) crown.instanceMatrix.needsUpdate = true;
      S.add(trunk); if (crown) S.add(crown);
      if (this.biome === 'ember' && root.AVEgypt) for (const [key, a, distance, size] of [['pyramid', 0.7, 31, 7], ['pillar', 3.2, 17, 4], ['vase', 5.0, 11, 1.4]]) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: root.AVEgypt.texture(THREE, key), transparent: true, alphaTest: 0.1 }));
        sprite.center.set(0.5, 0); sprite.position.set(Math.cos(a) * distance, 0, Math.sin(a) * distance); sprite.scale.set(size, size, 1); S.add(sprite);
      }
      this.landscapeTrees = trees;
    }
    buildRiver(S, P, rnd) {
      const strip = (width, y, material) => {
        const vertices = [], uv = [], indices = [];
        for (let i = 0; i <= 128; i++) {
          const angle = i * Math.PI * 2 / 128, bend = 23 + Math.sin(angle * 3) * 2.2 + Math.sin(angle * 5) * 0.8;
          const inner = bend - width / 2, outer = bend + width / 2;
          vertices.push(Math.cos(angle) * inner, y, Math.sin(angle) * inner, Math.cos(angle) * outer, y, Math.sin(angle) * outer);
          uv.push(i / 5, 0, i / 5, 1);
          if (i < 128) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(indices); geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, material); S.add(mesh);
      };
      strip(10, 0.005, new THREE.MeshLambertMaterial({ color: P.path[1], side: THREE.DoubleSide }));
      this.waterTex = canvasTex(64, 32, (g, w, h) => {
        g.fillStyle = P.water; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 36; i++) { g.fillStyle = i % 2 ? '#ffffff55' : '#072b5744'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 3 + rnd() * 11, 1); }
      }, [1, 1]);
      strip(7, 0.02, new THREE.MeshLambertMaterial({ map: this.waterTex, color: 0xcceeff, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
      this.buildWilderness(S, P, rnd);
    }
    buildTown(S, P, rnd, castle) {
      const stone = castle ? canvasTex(64, 32, (g, w, h) => {
        g.fillStyle = '#545365'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 8) for (let x = -(y / 8 % 2) * 8; x < w; x += 16) {
          g.fillStyle = (x + y) % 3 ? '#9693a1' : '#827e8f'; g.fillRect(x + 1, y + 1, 15, 7);
        }
      }, [3, 2]) : null;
      const wallMat = new THREE.MeshLambertMaterial(castle ? { map: stone, color: 0xb9b4c6 } : { color: col(P.side[0]).lerp(col('#d8c7a5'), 0.45) });
      const roofMat = new THREE.MeshLambertMaterial({ color: castle ? 0x3b3d57 : 0x71473c });
      const windowMat = new THREE.MeshBasicMaterial({ color: castle ? 0xe6b86c : 0xffdf96 });
      if (castle) {
        for (const [x, z, w, d] of [[0, -49, 100, 3], [0, 49, 100, 3], [-49, 0, 3, 100], [49, 0, 3, 100]]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 7, d), wallMat); wall.position.set(x, 3.5, z); S.add(wall);
        }
        for (let x = -47; x <= 47; x += 6) for (const z of [-49, 49]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3.3), wallMat); merlon.position.set(x, 7.9, z); S.add(merlon);
        }
        for (const x of [-48, -24, 0, 24, 48]) for (const z of [-48, 48]) {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 14, 8), wallMat); tower.position.set(x, 7, z); S.add(tower);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(4, 5, 8), roofMat); cap.position.set(x, 16.5, z); S.add(cap);
          for (const y of [5, 9]) { const slit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.12), windowMat); slit.position.set(x, y, z > 0 ? z - 3.05 : z + 3.05); S.add(slit); }
        }
      } else {
        for (let i = 0; i < 34; i++) {
          const angle = i * Math.PI * 2 / 34 + rnd() * 0.13, radius = 49 + rnd() * 20;
          const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
          const w = 4 + rnd() * 5, h = 5 + rnd() * 5;
          const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.8), wallMat); building.position.set(x, h / 2, z); S.add(building);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 3.5, 4), roofMat); roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 1.5, z); S.add(roof);
          const toward = V3(-x, 0, -z).normalize();
          for (const y of [2.4, Math.min(h - 1.2, 5)]) for (const shift of [-1.1, 1.1]) {
            const window = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.12), windowMat);
            window.position.set(x + toward.x * w * 0.45 + shift * -toward.z, y, z + toward.z * w * 0.45 + shift * toward.x);
            window.rotation.y = Math.atan2(toward.x, toward.z); S.add(window);
          }
        }
      }
    }
    buildCave(S, P, rnd) {
      const rock = new THREE.MeshLambertMaterial({ color: P.side[0], side: THREE.DoubleSide });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(73, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: P.side[1], side: THREE.DoubleSide }));
      dome.scale.y = 0.45; S.add(dome);
      for (let i = 0; i < 150; i++) {
        const angle = rnd() * Math.PI * 2, radius = 13 + Math.sqrt(rnd()) * 54;
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius, h = 2 + rnd() * 11;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9 + rnd() * 2, h, 5), rock);
        spire.position.set(x, h / 2 - 0.1, z); S.add(spire);
      }
      for (const [x, z, color] of [[-14, -18, 0x8ac8ff], [21, 12, 0xe8a267]]) {
        const light = new THREE.PointLight(color, 1.8, 20, 1.4); light.position.set(x, 3, z); S.add(light);
      }
    }
    buildDefenseGeometry() {
      // barrierGeo still backs the frozen-status shell; the protection auras live in js/defense_fx.js
      this.barrierGeo = new THREE.IcosahedronGeometry(1, 1);
      this.defenseGeo = root.AVDefenseFx.geometry(THREE);
    }
    makeDefenses(size) { return root.AVDefenseFx.make(THREE, this.defenseGeo, size); }
    makeStatusVisuals(size) {
      const ring = color => {
        const mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.52, depthWrite: false, side: THREE.DoubleSide }));
        mesh.position.y = 0.075; mesh.scale.setScalar(size * 1.45); mesh.visible = false;
        return mesh;
      };
      const buff = ring(0x5effb0), debuff = ring(0xff6a83);
      const ice = new THREE.Mesh(this.barrierGeo, new THREE.MeshBasicMaterial({ color: 0x9feeff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
      ice.position.y = size * 0.5; ice.scale.set(size * 0.56, size * 0.62, size * 0.56); ice.visible = false;
      return { buff, debuff, ice };
    }
    makeUnits() {
      const party = this.B.units.filter(u => u.side === 'party'), foes = this.B.units.filter(u => u.side === 'enemy');
      const add = (u, [x, z]) => {
        if (this.units.has(u.uid)) return; // called again when a copy joins mid-battle
        const g = new THREE.Group(); g.position.set(x, 0, z);
        const key = this.o.spriteFor(u);
        const s = (u.isBoss ? 2.5 : 1.75) * (root.AVCustom?.bulkOf(key) || 1);
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(key), alphaTest: 0.5, transparent: true }));
        spr.center.set(0.5, 0); spr.scale.set(s, s, 1); spr.userData.uid = u.uid;
        if (root.AVLpc) root.AVLpc.preload(key);
        const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.position.y = 0.02; sh.scale.setScalar(s / 1.75);
        const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0, depthWrite: false }));
        ring.position.y = 0.04; ring.scale.setScalar(s / 1.75);
        const defenses = this.makeDefenses(s);
        const statusVisuals = this.makeStatusVisuals(s);
        g.add(sh, ring, statusVisuals.buff, statusVisuals.debuff, defenses.siphon, spr, defenses.barrier, defenses.shield, defenses.parry, statusVisuals.ice); this.scene.add(g);
        this.units.set(u.uid, { u, g, spr, sh, ring, defenses, statusVisuals, key, size: s, home: V3(x, 0, z), mode: '' });
      };
      party.forEach((u, i) => add(u, PARTY[i % PARTY.length]));
      foes.forEach((u, i) => add(u, FOES[i % 3]));
    }
    setUnitSprite(uid, key) {
      const unit = this.units.get(uid);
      if (!unit || unit.key === key) return;
      unit.key = key;
      // forget the cached frame and any LPC scale/pivot so the next update draws the new sprite from scratch
      unit.frameKey = null; unit.mode = null;
      unit.spr.scale.set(unit.size, unit.size, 1); unit.spr.center.set(0.5, 0); unit.baseScale = null; unit.feetCY = 0;
      if (root.AVLpc) root.AVLpc.preload(key);
      unit.spr.material.map = spriteTex(key);
      unit.spr.material.needsUpdate = true;
    }

    // ------------------------------------------------------------ sizing / input
    setInsets(ins) { this.insets = Object.assign({ top: 0, bottom: 0, left: 0, right: 0 }, ins); this.applyView(); }
    resize() {
      const w = Math.max(50, this.box.clientWidth), h = Math.max(50, this.box.clientHeight);
      // HD-2D: render a fixed number of pixels tall (Graphics setting: Sharp 720, Balanced 540, Retro 400)
      // and scale up with nearest-neighbour. Sharp may use the screen's extra density on phones.
      // Godot: SubViewport at this height with nearest stretch (viewport stretch mode).
      const target = this.o.preview
        ? Math.min(this.o.renderHeight || (LOW_END ? 220 : 320), Math.max(160, Math.round(h * (LOW_END ? 1.25 : 1.5))))
        : (this.o.renderHeight || 400);
      const maxRatio = this.o.preview && LOW_END ? 1.25 : Math.min(2, root.devicePixelRatio || 1);
      this.renderer.setPixelRatio(clamp(target / h, 0.3, Math.max(1, maxRatio)));
      this.renderer.setSize(w, h, false);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      const dpr = this.o.preview && LOW_END ? 1 : Math.min(2, root.devicePixelRatio || 1);
      this.ov.width = Math.round(w * dpr); this.ov.height = Math.round(h * dpr);
      this.ov.style.width = w + 'px'; this.ov.style.height = h + 'px';
      this.W = w; this.H = h; this.dpr = dpr;
      this.camera.aspect = w / h; this.applyView();
      this.o.onResize?.();
    }
    /** Keep the action centred in the area not covered by the HUD. */
    applyView() {
      const { W, H } = this; if (!W) return;
      const i = this.insets;
      const cx = (i.left + (W - i.right)) / 2, cy = (i.top + (H - i.bottom)) / 2;
      this.camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      this.camera.updateProjectionMatrix();
      // Leave room for both teams on portrait screens.
      const aspect = W / H;
      this.fovBoost = aspect < 0.9 ? 1.45 : aspect < 1.3 ? 1.15 : 1;
      this.portraitPullback = Math.max(1, 0.76 / aspect);
    }
    pickAt(e) {
      const r = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(ndc, this.camera);
      const hits = this.ray.intersectObjects([...this.units.values()].filter(x => !x.u.dead).map(x => x.spr), false);
      return hits.length ? hits[0].object.userData.uid : null;
    }
    setTargets(uids) { this.targetable = new Set(uids); }
    hoverUnit(uid, source = 'arena') { R.updateHoveredUnit(this, uid, source); }
    inspectUnit(uid) {
      this.inspectUid = uid && this.U(uid) ? uid : null;
      this.inspectIndex = 0;
      this.shots = this.shots.filter(s => s.name !== 'inspect');
      if (!this.inspectUid) {
        if (this.shot?.name === 'inspect') this.play(this.orbitShot());
      } else this.play(this.inspectShot(this.inspectIndex++));
    }

    /** Where a fighter stands on screen, in page pixels: the middle, the top of the head and the feet. The battle HUD
     *  floats the fighter's scan bubbles around it. Godot: Camera3D.unproject_position on the fighter's node. */
    screenAnchor(uid) {
      const x = this.U(uid); if (!x || !x.g.visible || x.u.dead) return null;
      const r = this.canvas.getBoundingClientRect();
      const at = v => { const p = v.project(this.camera); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, z: p.z }; };
      const feet = at(x.g.position.clone()), head = at(x.g.position.clone().add(V3(0, x.size, 0)));
      if (feet.z > 1) return null;
      return { x: (feet.x + head.x) / 2, head: head.y, feet: feet.y };
    }

    // ------------------------------------------------------------ camera director
    U(uid) { return this.units.get(uid); }
    chest(uid) { const x = this.U(uid); return x ? x.g.position.clone().add(V3(0, x.size * 0.5, 0)) : V3(0, 1, 0); }
    teamCenter(side) { const l = [...this.units.values()].filter(x => x.u.side === side && !x.u.dead); if (!l.length) return V3(0, 0.8, 0); const c = V3(0, 0, 0); l.forEach(x => c.add(x.home)); return c.multiplyScalar(1 / l.length).add(V3(0, 0.8, 0)); }
    /** Queue a shot and blend to it when its animation starts. */
    play(shot, at) { shot.t0 = at || clock(); this.shots.push(shot); this.shots.sort((a, b) => a.t0 - b.t0); }
    orbitShot() {
      const startAngle = this.orbitAngle;
      return { name: 'orbit', dur: Infinity, startAngle, fn: (_, t) => {
        const angle = startAngle + t * ORBIT_RATE;
        return { pos: V3(Math.cos(angle) * 15.5, 6.8, Math.sin(angle) * 15.5), look: V3(0, 0.8, 0), fov: 42 };
      } };
    }
    inspectShot(index) {
      const target = this.chest(this.inspectUid);
      const subject = this.U(this.inspectUid);
      const others = [...this.units.values()].filter(x => x.u.uid !== this.inspectUid && !x.u.dead);
      const opposite = others.find(x => x.u.side !== subject.u.side) || others[0];
      const shoulder = opposite ? this.chest(opposite.u.uid) : target.clone().add(V3(-4, 0, 0));
      const toward = target.clone().sub(shoulder).setY(0).normalize();
      const across = V3(-toward.z, 0, toward.x);
      const around = [0, 1.1, -0.95, 2.35, -2.1][index % 5];
      const mode = index % 5;
      return { name: 'inspect', dur: 5000, fn: (k, t) => {
        if (mode === 0 || mode === 4) {
          // Keep the observer on the edge of frame so the selection remains unobstructed.
          const side = mode === 0 ? 1 : -1;
          return { pos: shoulder.clone().addScaledVector(toward, -0.8).addScaledVector(across, side * 2.4).add(V3(0, 0.55, 0)), look: target, fov: 39, pullback: 1.08 };
        }
        const angle = Math.atan2(toward.z, toward.x) + around + (mode === 3 ? k * 0.42 : k * 0.12);
        const radius = mode === 1 ? 5.4 : mode === 2 ? 11.5 : 7.6;
        return { pos: target.clone().add(V3(Math.cos(angle) * radius, mode === 2 ? 4.6 : 2.2, Math.sin(angle) * radius)), look: target, fov: mode === 1 ? 34 : mode === 2 ? 46 : 39, pullback: 1.08 };
      } };
    }
    behindShot(a, b, dur) {
      const A = this.chest(a), Bc = this.chest(b), d = Bc.clone().sub(A).setY(0).normalize(), side = Math.random() < 0.5 ? -1 : 1;
      const p = V3(-d.z, 0, d.x);
      return { name: 'behind', dur, fn: k => ({
        pos: A.clone().addScaledVector(d, -4.8 + k * 1.1).addScaledVector(p, side * 1.8).add(V3(0, 1.5, 0)),
        look: A.clone().lerp(Bc, 0.7 + k * 0.15), fov: 40,
      }) };
    }
    projectileShot(a, b, travel) {
      const A = this.chest(a), Bc = this.chest(b), d = Bc.clone().sub(A).setY(0).normalize(), p = V3(-d.z, 0, d.x);
      if (p.z < 0) p.negate();
      const dur = travel + 180;
      return { name: 'projectile', dur, fn: (_, t) => {
        const k = clamp(t / travel, 0, 1);
        const orb = A.clone().lerp(Bc, k).add(V3(0, Math.sin(Math.PI * k) * 1.2, 0));
        return { pos: orb.clone().addScaledVector(d, -2.2).addScaledVector(p, 2.4).add(V3(0, 1.1, 0)), look: orb.clone().addScaledVector(d, 1.8), fov: 48 };
      } };
    }
    direct(now) {
      if (!this.shots.length && (!this.shot || now >= this.shot.t0 + this.shot.dur)) {
        this.play(this.inspectUid ? this.inspectShot(this.inspectIndex++) : this.orbitShot(), now);
      }
      // Action shots interrupt the idle cycle and blend from the current view.
      while (this.shots.length && this.shots[0].t0 <= now) {
        const next = this.shots.shift();
        if (this.shot?.name === 'orbit') {
          this.orbitAngle = this.shot.startAngle + Math.max(0, now - this.shot.t0) * ORBIT_RATE;
        }
        if (this.shot) this.blendFrom = { pos: this.pose.pos.clone(), look: this.pose.look.clone(), fov: this.pose.fov, pullback: this.pose.pullback, t0: now, dur: next.name === 'orbit' ? 650 : 240 };
        else this.blendFrom = null;
        this.shot = next;
        this.shotHistory.push(next.name); if (this.shotHistory.length > 12) this.shotHistory.shift();
      }
      return this.direct2(now);
    }
    direct2(now) {
      if (!this.shot) return;
      const sh = this.shot, elapsed = Math.max(0, now - sh.t0);
      const t = sh.name === 'orbit' ? elapsed : Math.min(elapsed, sh.dur), k = Math.min(1, t / sh.dur);
      let p = sh.fn(k, t);
      if (this.blendFrom) {
        const bk = clamp((now - this.blendFrom.t0) / this.blendFrom.dur, 0, 1), e = ease(bk);
        p = this.sweepPose(this.blendFrom, p, e);
        if (bk >= 1) this.blendFrom = null;
      }
      this.pose = p;
    }

    sweepPose(from, to, progress) {
      // Sweep around the focus instead of cutting across the fighters on a large angle change.
      const a = from.pos.clone().sub(from.look), b = to.pos.clone().sub(to.look);
      const start = Math.atan2(a.z, a.x), end = Math.atan2(b.z, b.x);
      const delta = Math.atan2(Math.sin(end - start), Math.cos(end - start));
      const angle = start + delta * progress;
      const radius = lerp(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z), progress);
      const look = from.look.clone().lerp(to.look, progress);
      return {
        pos: look.clone().add(V3(Math.cos(angle) * radius, lerp(a.y, b.y, progress), Math.sin(angle) * radius)),
        look, fov: lerp(from.fov, to.fov, progress), pullback: lerp(from.pullback || this.portraitPullback, to.pullback || this.portraitPullback, progress),
      };
    }

    // ------------------------------------------------------------ battle events → animation, camera, sound
    setSpeed(speed) { this.speed = speed || 1; }
    remainingActionMs() { return Math.max(0, this.busyUntil - clock()); }
    attackDuration(actor, type) {
      const spd = clamp((actor && actor.u.spd) || 50, 10, 100);
      const traitPace = clamp(1.28 - (spd - 10) * 0.004, 0.9, 1.28);
      return Math.round(({ basic: 960, special: 1170, ultimate: 1450 })[type] * traitPace / Math.sqrt(this.speed));
    }
    consume() {
      const B = this.B, now = clock();
      if (B.units.length !== this.units.size) this.makeUnits();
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
        if (a.name && a.type !== 'ko') this.callouts.push({ uid: a.actor, text: a.arm ? `🦾 ${a.name}` : a.name, trait: a.type === 'trait', t0: cue + (a.type === 'trait' ? 260 : 0) + (a.delay || 0), dur: a.type === 'trait' ? 1300 : hold || 1050 });
        if (a.type === 'trait') {
          const traitId = this.traitFx(A.u);
          if (!(traitId && this.fxSheet(traitId, { at: a.actor, t0: cue + 180 + (a.delay || 0) }))) {
            this.addFx({ kind: 'ring', at: a.actor, t0: cue + 180 + (a.delay || 0), dur: 900, color: '#c48bff' });
            this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: cue + 180 + (a.delay || 0), dur: 850, size: 1.2 });
          }
          this.busyUntil = Math.max(this.busyUntil, cue + 1350 + (a.delay || 0));
        } else if (['basic', 'special', 'ultimate'].includes(a.type) && T) {
          const big = a.type === 'ultimate';
          const result = outcomes.get(a.target) || new Set();
          const crit = result.has('crit'), miss = result.has('miss');
          const defended = ['immune', 'barrier', 'shield', 'repel'].find(kind => result.has(kind));
          const resisted = result.has('resist');
          const lead = big ? 480 : 320;
          const start = windup + lead;
          // the attacker's body and weapon: motion, drawn gun, thrown weapon or catalyst flare
          const W = this.weaponAttack(a.actor, a.target, a.element, a.type, start, this.attackDuration(A, a.type), a.comboElements, miss ? 'miss' : defended || T.u.blocking ? 'block' : 'hit');
          const { style, thrown, melee, dur, hit, projStart } = W;
          impactAt = Math.max(impactAt, hit);
          const EF = a.comboElements ? null : this.elFx(a.element);
          if (a.comboElements) for (const [i, element] of a.comboElements.entries()) {
            const comboFx = this.elFx(element);
            const cue = projStart + i * 120;
            const impact = hit + i * 100;
            if (comboFx) {
              if (comboFx.cast) this.fxSheet(comboFx.cast, { mode: 'cast', from: a.actor, to: a.target, t0: element === 'GUN' ? cue - 40 : start - 140 + i * 120 });
              if (comboFx.proj && !MELEE.includes(element)) this.fxSheet(comboFx.proj, { mode: 'travel', from: a.actor, to: a.target, t0: cue, dur: Math.max(140, impact - cue), size: element === 'GUN' ? 0.85 : 1.15 });
              if (!miss && !defended) this.fxSheet((i && comboFx.special) || comboFx.hit || comboFx.ult, { at: a.target, from: a.actor, t0: impact, align: MELEE.includes(element) ? 'hit' : undefined, size: 1.2 });
              if (comboFx.after && !miss && !defended) this.fxSheet(comboFx.after, { mode: 'status', at: a.target, t0: impact + 260, y: 0.7, size: 1.1 });
            } else {
              if (!MELEE.includes(element)) this.addFx({ kind: 'proj', key: `fx_${element}`, from: a.actor, to: a.target, t0: cue, dur: impact - cue, size: 1.2 });
              if (!miss && !defended) this.addFx({ kind: 'burst', key: `fx_${element}`, at: a.target, t0: impact, dur: 550, size: 2 });
            }
            impactAt = Math.max(impactAt, impact);
          }
          // A worn Move Arm (anim.arm) charges up in its element before the swing.
          if (a.arm && EF?.cast) this.fxSheet(EF.cast, { mode: 'cast', from: a.actor, to: a.target, t0: windup, size: 1.5 });
          if (EF) {
            const hitId = (big && EF.ult) || (a.type === 'special' && EF.special) || EF.hit;
            if (EF.cast) this.fxSheet((big && EF.castUlt) || EF.cast, { mode: 'cast', from: a.actor, to: a.target, t0: a.element === 'GUN' ? projStart - 40 : start - 140 });
            if (EF.proj && !melee && !W.noElementProj && !(thrown && WEAPON_ELEMENTS.includes(a.element))) { const vol = W.volley || (big ? (EF.volley || 1) : 1); for (let v = 0; v < vol; v++) this.fxSheet(EF.proj, { mode: 'travel', from: a.actor, to: a.target, t0: projStart + v * 85, dur: Math.max(140, hit - projStart - v * 85), size: a.element === 'GUN' ? 0.85 : W.volley ? 0.75 : big ? 1.15 : 1, origin: W.origin, trail: a.element === 'GUN' ? null : a.element, trailColor: style && style.aura }); }
            if (!miss && !defended) this.fxSheet(hitId, { at: a.target, from: a.actor, t0: hit, align: melee ? 'hit' : undefined, size: resisted ? 0.75 : big ? 1.25 : 1 });
            if (crit && !miss && !defended) this.fxSheet(this.evFx('crit'), { at: a.target, from: a.actor, t0: hit, align: melee ? 'hit' : undefined, size: 0.9 });
            if (EF.after && !miss && !defended) this.fxSheet(EF.after, { mode: 'status', at: a.target, t0: hit + 260, y: 0.7, size: 1.1 });
            // Subclass signature (pf/sub-*): Specials and Ultimates of a fighter with a subclass add its weapon-themed strike.
            const sig = a.type !== 'basic' && this.subFx(A.u);
            if (sig && !miss && !defended) this.fxSheet(sig, { at: a.target, from: a.actor, t0: hit - 40, size: big ? 1.15 : 0.9 });
            if (defended === 'barrier' || defended === 'shield') this.fxSheet(this.evFx(defended), { at: a.target, t0: hit, align: melee ? 'hit' : undefined });
            if (defended === 'barrier') T.barrierHit = hit;
            else if (!miss && T.u.blocking) this.fxSheet(this.evFx('block'), { at: a.target, from: a.actor, t0: hit, align: 'hit' });
          } else if (!a.comboElements) {
            if (!melee && !W.noElementProj && !(thrown && WEAPON_ELEMENTS.includes(a.element))) this.addFx({ kind: 'proj', key: `fx_${a.element}`, from: a.actor, to: a.target, t0: projStart, dur: hit - projStart, size: big ? 1.4 : 0.9 });
            if (a.element === 'GUN') this.addFx({ kind: 'burst', key: 'muzzle_GUN', at: a.actor, t0: projStart, dur: 210, size: 0.95 });
            if (!miss && !defended) this.addFx({ kind: 'burst', key: `fx_${a.element}`, at: a.target, t0: hit, dur: 550, size: resisted ? 1 : big ? 2.6 : a.type === 'special' ? 1.8 : 1.3 });
          }
          if (!miss && !defended && a.type !== 'basic') this.addFx({ kind: 'ring', at: a.target, t0: hit, dur: 620, color: (root.AVData.ELEMENTS[a.element] || {}).color || '#ffffff' });
          if (crit) this.addFx({ kind: 'flash', t0: hit, dur: 150 });
          if (miss) { this.motion.set(a.target, { kind: 'dodge', t0: hit - 100, dur: 520 }); this.addFx({ kind: 'rise', key: 'fx_dizzy', at: a.target, t0: hit, dur: 450, size: 1 }); }
          else if (defended || T.u.blocking) { this.motion.set(a.target, { kind: 'guard', t0: hit - 80, dur: 560 }); this.addFx({ kind: 'hold', key: 'fx_shield', at: a.target, t0: hit - 50, dur: 650, size: defended ? 2 : 1.5 }); }
          else { this.motion.set(a.target, this.hitMotion(a.element, hit, resisted, W.reaction, a.target)); this.lastHitEl[a.target] = a.comboElements ? a.comboElements.at(-1) : a.element; }
          // blocked: sparks and a clang where it meets the guard, the shield coming up if they carry one
          if (!miss && (defended || T.u.blocking)) this.blockFx(a.target, a.actor, hit);
          // class flourishes on a critical: a Swordsman's slash lines, an Assassin's backstab
          if (crit && !miss && !defended && style && style.flavor === 'SWORDSMAN' && melee) this.slashes.push({ t0: hit, dur: 420 });
          if (crit && !miss && !defended && style && style.flavor === 'ASSASSIN' && melee) this.pops.push({ uid: a.target, text: 'BACKSTAB', color: '#c58cff', big: true, n: 2, t0: hit + 60, dur: 1100 });
          if (R.cameraHit(B, a.target, T.u.maxHp) && now >= (this.nextCameraHit || 0) && !(style && style.timeStop)) {
            this.nextCameraHit = hit + 6500;
            const shot = melee ? this.behindShot(a.actor, a.target, hit - start + 450) : this.projectileShot(a.actor, a.target, hit - projStart);
            this.play(shot, melee ? start : projStart);
          }
          this.busyUntil = Math.max(this.busyUntil, hit + (crit ? 1050 : big ? 1000 : 820));
          // drawn pistols play their own shot sounds (gunDraw)
          if (!W.shots) sfx((style && style.sfx) || (melee ? 'swing' : a.element === 'GUN' ? 'gun' : a.element === 'RANGED' ? 'arrow' : 'cast'), hold + lead + (melee ? 0 : dur * 0.18));
        } else if (a.type === 'enhancer') {
          const self = a.side !== 'enemy';
          this.motion.set(a.actor, { kind: 'cast', t0: now, dur: 420, to: a.target || a.actor });
          const enhId = this.enhFx(a.enh, this.units.get(a.actor) && this.units.get(a.actor).u.cls);
          const enhAt = a.target || a.actor, statusLike = enhId && enhId.startsWith('status/');
          if (!(enhId && this.fxSheet(enhId, statusLike ? { mode: 'status', at: enhAt, t0: now + 160, y: 0.75, size: 1.2 } : { at: enhAt, from: a.actor, t0: now + 160 }))
            && !this.fxSheet(this.evFx(self ? 'buff' : 'debuff'), { at: enhAt, t0: now + 160 })) this.addFx({ kind: 'rise', key: self ? 'fx_buff' : 'fx_dizzy', at: a.target || a.actor, t0: now + 220, dur: 800, size: 1 });
          if (!self && T) this.motion.set(a.target, { kind: 'hit', t0: now + 260, dur: 240 });
          impactAt = Math.max(impactAt, now + 260);
          sfx(self ? 'enhance' : 'debuff');
        } else if (a.type === 'summon') {
          // the summon steps onto the field beside its caller (and stays there); its attack fires from it
          const pet = this.summonPet(a.actor, now);
          this.fxSheet(this.evFx('summon'), { at: a.actor, t0: now });
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 700, color: '#c48bff' });
          this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: now, dur: 700, size: 1.2 });
          if (T && a.side === 'enemy') {
            const hit = windup + 480; impactAt = Math.max(impactAt, hit);
            this.addFx({ kind: 'proj', key: `fx_${a.element || 'ENERGY'}`, from: a.actor, origin: pet ? () => this.petChest(pet) : null, to: a.target, t0: windup + 160, dur: 320, size: 1.2 });
            if (pet) pet.act = windup + 80;
            this.addFx({ kind: 'burst', key: `fx_${a.element || 'ENERGY'}`, at: a.target, t0: hit, dur: 420, size: 1.6 });
            this.motion.set(a.target, { kind: 'hit', t0: hit, dur: 260 });
            this.busyUntil = Math.max(this.busyUntil, hit + 700);
          } else { this.addFx({ kind: 'hold', key: 'fx_shield', at: a.target || a.actor, t0: now + 200, dur: 800, size: 1.3 }); }
          sfx('summon');
        } else if (a.type === 'block') {
          this.motion.set(a.actor, { kind: 'guard', t0: now, dur: 850 });
          this.raiseShield(a.actor, null, now, 900);
          if (!this.fxSheet(this.evFx('block'), { at: a.actor, t0: now })) this.addFx({ kind: 'hold', key: 'fx_shield', at: a.actor, t0: now, dur: 1000, size: 1.5 });
          sfx('block');
        } else if (a.type === 'blitz') {
          this.motion.set(a.actor, { kind: 'shake', t0: now, dur: 450 });
          if (!this.fxSheet(this.evFx('blitz'), { at: a.actor, t0: now, size: 0.8 })) this.addFx({ kind: 'burst', key: 'fx_RECKLESS', at: a.actor, t0: now, dur: 550, size: 2 });
          sfx('blitz');
        } else if (a.type === 'resolve') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 1000, color: '#ffd36b' });
          // Most universe traits pay off on Resolve, so the fighter's own trait effect replaces the generic pillar.
          const traitId = this.traitFx(A.u);
          if (!(traitId && this.fxSheet(traitId, { at: a.actor, t0: now })) && !this.fxSheet(this.evFx('resolve'), { at: a.actor, t0: now })) this.addFx({ kind: 'pillar', at: a.actor, t0: now, dur: 1300, color: '#ffd36b' });
          this.addFx({ kind: 'rise', key: 'fx_star', at: a.actor, t0: now, dur: 900, size: 1.4 });
          sfx('resolve');
        } else if (a.type === 'focus') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 800, color: a.blitz ? '#ff8f5a' : '#3be8ff' });
          if (!this.fxSheet(this.evFx('focus'), { at: a.actor, t0: now, size: 0.8 })) this.addFx({ kind: 'pillar', at: a.actor, t0: now, dur: 800, color: a.blitz ? '#ff8f5a' : '#3be8ff' });
          sfx('focus');
        } else if (a.type === 'join') {
          this.addFx({ kind: 'ring', at: a.actor, t0: now, dur: 900, color: '#dcb3ff' });
        } else if (a.type === 'ko') {
          // finished by an element: shatter (ice), burn to ash (fire), dissolve (poison), ascend (light), ...
          const ko = KO_STYLE[this.lastHitEl[a.actor]] || null;
          this.motion.set(a.actor, { kind: 'ko', t0: impactAt, dur: ko ? 1200 : 700, ko });
          if (ko) this.koFx(a.actor, ko, impactAt);
          if (!this.fxSheet(this.evFx('ko'), { at: a.actor, t0: impactAt + 150 })) this.addFx({ kind: 'rise', key: 'ui_skull', at: a.actor, t0: impactAt, dur: 1000, size: 1 });
          sfx('ko', impactAt - now + 120);
        }
      }
      const stack = new Map(); let snd = null;
      for (const e of B.events.splice(0)) {
        if (!this.U(e.uid)) continue;
        const n = stack.get(e.uid) || 0; stack.set(e.uid, n + 1);
        if (e.kind === 'stat') { const sp = R.statPop(e); this.pops.push({ uid: e.uid, text: sp.text, color: sp.color, big: false, small: true, n, t0: impactAt + n * 110, dur: 1400 }); continue; }
        const heal = e.kind === 'heal';
        // Poison / Rot stacks (no direct damage): show what was added to the stack, in the element's colour
        const stackKind = e.kind === 'poison' || e.kind === 'rot';
        const label = e.kind === 'maxhp' ? `-${e.amount.toLocaleString('en-US')} MAX HP` : stackKind ? `+${e.amount.toLocaleString('en-US')} ${e.kind.toUpperCase()}` : e.amount === 0 ? ({ miss: 'DODGE', barrier: 'NULLIFIED', shield: 'ABSORBED', immune: 'IMMUNE', repel: 'REPEL', resist: 'RESIST', learn: 'NOTED', armLearned: 'LEARNED!', ultReady: 'ULT READY!' }[e.kind] || '0') : `${heal ? '+' : '-'}${e.amount.toLocaleString('en-US')}`;
        const color = e.kind === 'maxhp' ? '#b8a25a' : stackKind ? (e.kind === 'poison' ? '#7bd148' : '#b8a25a') : heal ? '#5cf08f' : ['crit', 'ultReady'].includes(e.kind) ? '#ffcf4a' : e.amount === 0 ? '#dddddd' : e.kind === 'dmg' ? '#ff6b6b' : '#ffa36b';
        this.pops.push({ uid: e.uid, text: label, color, big: e.kind === 'crit', n, t0: impactAt + n * 110, dur: 1200 });
        if (String(e.kind).includes('bleed')) {
          this.pops.push({ uid: e.uid, text: 'BLEED', color: '#ff4565', big: false, n: n + 1, t0: impactAt + n * 110, dur: 1050 });
          this.addFx({ kind: 'burst', key: 'fx_BLEED', at: e.uid, t0: impactAt, dur: 700, size: 1.7 });
        }
        if (n === 0 && heal && e.amount > 0) this.fxSheet(this.evFx('heal'), { at: e.uid, t0: impactAt });
        if (n === 0 && e.kind === 'parry') this.fxSheet(this.evFx('parry'), { at: e.uid, t0: impactAt });
        const s = heal ? 'heal' : e.kind === 'crit' ? 'crit' : e.kind === 'miss' ? 'miss' : ['barrier', 'shield', 'immune', 'repel', 'resist'].includes(e.kind) ? 'barrier' : e.amount > 0 ? 'hit' : null;
        if (s && (!snd || s === 'crit')) snd = s;
        if (e.kind === 'crit') this.shakeAt = impactAt;
      }
      if (snd) sfx(snd, impactAt - now);
      if (announced) {
        this.beforeImpact = this.vitals; this.revealAt = impactAt;
      }
      this.vitals = R.battleVitals(B);
      return announced ? impactAt : null;
    }
    /** Start loading the effect sheets this battle can use (moves of every fighter + shared events). */
    preloadFx() {
      const D = FXD(), T = FXT(); if (!D || !T) return;
      const ids = new Set([...Object.values(T.events), ...Object.values(T.status)]);
      for (const x of this.units.values()) for (const m of Object.values(x.u.moves || {})) {
        const e = T.elements[m.element]; if (e) for (const k of ['hit', 'special', 'ult', 'proj', 'cast', 'castUlt', 'after']) if (e[k]) ids.add(e[k]);
        if (m.type) { const id = this.enhFx(m.type, x.u.cls); if (id) ids.add(id); }
      }
      for (const x of this.units.values()) { const t = this.traitFx(x.u), sg = this.subFx(x.u); if (t) ids.add(t); if (sg) ids.add(sg); }
      for (const id of ids) if (D[id]) fxImage(id);
    }
    /** The effect for an enhancer: the class's own look (FX.classEnhancers) if it has one, else the shared one. */
    enhFx(type, cls) { const T = FXT(); if (!T) return null; const c = T.classEnhancers && cls && T.classEnhancers[cls]; return (c && c[type]) || (T.enhancers && T.enhancers[type]) || null; }
    elFx(el) { const T = FXT(); return T && FXD() ? T.elements[el] || null : null; }
    subFx(u) { const T = FXT(), D = FXD(), id = T && D && T.subclasses && u && u.subclass && T.subclasses[u.subclass]; return id && D[id] ? id : null; }
    traitFx(u) { const T = FXT(), D = FXD(), id = T && D && T.traits && u && T.traits[u.universe]; return id && D[id] ? id : null; }
    evFx(kind) { const T = FXT(); return T && FXD() && T.events[kind] && FXD()[T.events[kind]] ? T.events[kind] : null; }
    /** Play a pixelfx sheet. o: {mode: 'impact'|'travel'|'cast'|'status', at, from, to, t0, align: 'hit', dur, size, loop}. */
    fxSheet(id, o) {
      const D = FXD(), T = FXT(); const M = D && D[id]; if (!M) return null;
      let t0 = o.t0 || clock();
      if (o.align === 'hit') t0 -= M.hit / M.fps * 1000;
      t0 = Math.max(clock(), t0);
      const img = fxImage(id), tex = nearest(new THREE.Texture(img));
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
      const f = { kind: 'sheet', id, M, img, tex, mesh: new THREE.Sprite(mat), mode: o.mode || 'impact', at: o.at, from: o.from, to: o.to, t0,
        dur: o.dur || (M.loop && !o.loop ? 1200 : o.loop ? 1e9 : M.n / M.fps * 1000), loop: M.loop || !!o.loop, ground: T.ground.includes(id) || !!M.ground, size: o.size || 1, y: o.y, origin: o.origin || null };
      const k = T.scale * f.size; f.mesh.scale.set(M.fw * k, M.fh * k, 1);
      f.mesh.visible = false; f.mesh.renderOrder = 5; this.scene.add(f.mesh); this.fx.push(f);
      // element particles stream behind a travelling projectile
      if (o.trail && f.mode === 'travel') this.trail(f, o.trail, o.trailColor);
      return f;
    }
    /** Looping status overlays (burning, poisoned, frozen, stunned, asleep) that follow a fighter. */
    syncStatus(x, now, dead) {
      const T = FXT(); if (!T || !FXD()) return;
      const u = x.u, on = { burn: u.burn > 0, poison: u.poison > 0, rot: u.rot > 0, frozen: !!u.frozen, stunned: !!u.stunned, rest: u.rest > 0,
        pinned: !!u.blockDisabled, feared: !!(u.intimidate || (u.tr && u.tr.fearDef)), enraged: !!u.enraged, blitzed: !!u.usedBlitz };
      const HIGH = { stunned: 1, rest: 1, feared: 1, enraged: 1 };
      x.status = x.status || {};
      for (const [k, id] of Object.entries(T.status)) {
        const want = on[k] && !dead;
        if (want && !x.status[k]) x.status[k] = this.fxSheet(id, { mode: 'status', at: u.uid, loop: true, size: 0.9, y: k === 'rot' ? 0.02 : HIGH[k] ? 1.05 : 0.45 });
        else if (!want && x.status[k]) { x.status[k].dur = 0; x.status[k] = null; }
      }
    }
    /**
     * The attacker's body and weapon for one attack (js/attack_styles.js), shared by battle events and the
     * Character Studio / premade previews: sets the motion and clip, draws a pistol for a GUN move, throws or
     * fires the held weapon, or flares the element where it leaves a staff, blade or palm. Returns the timing
     * the caller lines the element's own effects up with; `ownMissile` means the weapon replaces the generic
     * elemental projectile.
     */
    weaponAttack(actor, target, element, type, start, baseDur, comboElements, outcome = 'hit') {
      const A = this.U(actor), landed = outcome === 'hit';
      const prefs = A ? Object.assign({}, A.u.fightStyle, { boss: !!A.u.isBoss }) : null;
      const style = root.AVAttackStyle && A ? root.AVAttackStyle.of(A.key, comboElements ? comboElements[0] : element, type, A.u.cls, prefs) : null;
      const thrown = !!(style && style.projectile);
      // the weapon decides whether the body goes in (imbued strikes, spins, time warp) or stays and sends something
      const melee = style ? style.melee && !(comboElements && !comboElements.every(e => MELEE.includes(e))) : (comboElements ? comboElements.every(e => MELEE.includes(e)) : MELEE.includes(element));
      const dur = Math.round(baseDur * ((style && style.pace) || 1));
      this.motion.set(actor, { kind: melee ? 'dash' : 'cast', t0: start, dur, to: target, style });
      // the quick-draw's lightning lands a beat after the blade has passed through
      const hit = start + (style && style.combo === 'iai' ? dur * 0.66 : melee ? dur * 0.7 : dur * 0.86);
      // the missile or element leaves the weapon at its own release point (bow draw, gun snap, throw, staff flare)
      const timed = style && (thrown || style.catalyst || style.prop);
      const projStart = start + dur * (timed ? style.release : 0.18);
      const elColor = (root.AVData.ELEMENTS[element] || {}).color || '#ffffff';
      // the fighter's own aura colour (Character Studio) recolours glows, flares and trails, not the element's hits
      const glow = (style && style.aura) || elColor;
      const out = { style, thrown, melee, dur, hit, projStart, ownMissile: thrown && WEAPON_ELEMENTS.includes(element), noElementProj: false, volley: 0, origin: null, reaction: null };
      // the pistol (two with a two-weapon set): the fighter's own weapon goes away, the gun comes out, fires and is put away
      const gun = style && style.prop ? this.gunDraw(style, A, actor, target, start, hit, projStart) : null;
      if (gun) out.shots = gun.times;
      // the weapon's own missile; an elemental move sets it alight and its element rides along
      // equipped arms tint a thrown weapon and give it a trail
      const arm = A && A.u.arm, armColor = arm && ARM_GLOW[arm.k];
      if (thrown && gun) this.gunShots(style, gun, actor, target, element, hit, projStart, outcome);
      else if (thrown) {
        const travel = Math.max(160, hit - projStart);
        // a shot aimed into the sky lobs high and comes down on the target
        const proj = style.aimUp ? Object.assign({}, style.projectile, { arc: 2.4 }) : style.projectile;
        const shot = this.weaponShot(proj, actor, target, projStart, travel, style.prop ? 'muzzle' : 'hand', style.carry ? glow : armColor || null,
          { figure8: style.combo === 'figure8', miss: outcome === 'miss' });
        // a hurled sword, mace or club (or a boomerang) leaves the hand: the fighter is drawn empty-handed until it
        // comes back (see emptyHanded in the frame loop)
        if (shot && proj.returns && A) A.emptyHand = { from: projStart, to: projStart + travel * 2 };
        if (shot && style.carry) this.trail(shot, element, glow);
        else if (shot && armColor && arm.e) this.trail(shot, arm.e, armColor, 4);
        // a miss: arrows, bolts and daggers stick in the ground past the target; a block: it bounces off
        if (outcome === 'miss' && !style.projectile.returns) this.stuck(style.projectile, actor, target, projStart + travel);
        if (outcome === 'block' && !style.projectile.returns) this.bounce(style.projectile, actor, target, projStart + travel);
        // a fan of three daggers
        if (style.combo === 'fan') for (const spread of [-0.75, 0.75]) { const sf = this.weaponShot(style.projectile, actor, target, projStart + 45, Math.max(160, hit - projStart - 45), 'hand', glow, { spread }); if (sf) this.trail(sf, element, glow); }
      }
      // the weapon as catalyst: the element gathers where it leaves the staff tip, the blade or the palm
      if (style && style.catalyst) this.addFx({ kind: 'flare', canvas: root.AVAttackStyle.projectile('flare'), at: actor, to: target, anchor: style.catalyst.at, color: glow, t0: projStart - 260, dur: 420, size: type === 'ultimate' ? 1.25 : 0.95 });
      const flare = root.AVAttackStyle && root.AVAttackStyle.projectile('flare');
      // imbued: the element burns along the weapon for the whole strike (it circles the fighter through a spin),
      // shedding its own particles — embers, ice glitter, sparks, drips, smoke, rays
      if (style && style.imbue && flare) {
        const imb = { kind: 'imbue', canvas: flare, at: actor, to: target, color: glow, t0: start, dur, size: type === 'ultimate' ? 0.95 : 0.75 };
        this.addFx(imb);
        this.motes(element, glow, () => imb.mesh && imb.mesh.visible ? imb.mesh.position : null, start, dur, 8);
      }
      // the gathering element sheds particles at the staff head, blade or palm too
      if (style && style.catalyst) this.motes(element, glow, () => this.handPos(actor, target, style.catalyst.at), projStart - 300, 520, 6);
      // spins: a ring of wind where the whirlwind turns or the somersault slams down
      if (style && (style.move === 'whirl' || style.move === 'leapspin')) this.addFx({ kind: 'ring', at: target, color: elColor, t0: start + dur * (style.move === 'whirl' ? 0.4 : 0.55), dur: style.move === 'whirl' ? dur * 0.4 : 520 });
      // a caster's reckless overload: the staff detonates at point blank
      if (style && style.overload && flare) {
        this.addFx({ kind: 'flare', canvas: flare, at: actor, to: target, anchor: 'tip', color: glow, t0: start + dur * 0.55, dur: 360, size: 2.2 });
        this.addFx({ kind: 'ring', at: target, color: elColor, t0: start + dur * 0.6, dur: 600 });
        this.addFx({ kind: 'flash', t0: start + dur * 0.6, dur: 120 });
      }
      // time stop: the camera freezes, the fighter flickers out and reappears behind the target
      if (style && style.timeStop) {
        this.camHold = { from: start - 120, until: start + dur + 150 };
        this.addFx({ kind: 'flash', t0: start - 60, dur: 110 });
        if (flare) {
          this.addFx({ kind: 'flare', canvas: flare, at: actor, to: target, anchor: 'body', color: elColor, t0: start + dur * 0.04, dur: dur * 0.16, size: 1.4 });
          this.addFx({ kind: 'flare', canvas: flare, at: actor, to: target, anchor: 'body', color: elColor, t0: start + dur * 0.25, dur: dur * 0.12, size: 1.4 });
        }
      }
      // buffs (rage, shock, water, resolve, burning) and equipped arms set the weapon alight through a strike
      const buff = A && BUFF_GLOW.find(([test]) => test(A.u));
      if (style && melee && !style.imbue && (buff || armColor) && flare) {
        const imb = { kind: 'imbue', canvas: flare, at: actor, to: target, color: buff ? buff[2] : armColor, t0: start, dur, size: 0.55 };
        this.addFx(imb);
        this.motes(buff ? buff[1] : (arm && arm.e) || 'SWORD', buff ? buff[2] : armColor, () => imb.mesh && imb.mesh.visible ? imb.mesh.position : null, start, dur, 5);
      }
      // signature sounds: the teleport zip, the spin whoosh, a whiff on a miss
      const now0 = clock();
      if (style && (style.move === 'warp' || style.move === 'shadowstep')) { sfx('zip', start + dur * 0.05 - now0); sfx('zip', start + dur * 0.26 - now0); }
      if (style && (style.move === 'whirl' || style.move === 'leapspin')) sfx('whoosh', start + dur * (style.move === 'whirl' ? 0.4 : 0.12) - now0);
      if (melee && outcome === 'miss') sfx('whoosh', hit - now0);
      // Ultimates tint the screen's edges with their element
      if (type === 'ultimate' && !REDUCED()) this.vignette = { color: elColor, from: start - 150, until: hit + 650 };
      if (style) {
        this.comboFx(style, out, actor, target, element, type, start, dur, glow, landed);
        this.classFx(style, out, actor, target, element, type, start, dur, glow, landed);
        // flurries: the earlier strikes land just before the final one
        if (melee && style.hits > 1 && landed) {
          const EF = this.elFx(element), gap = Math.min(150, dur * 0.3 / style.hits);
          for (let i = 1; i < style.hits; i++) {
            const t = hit - i * gap;
            if (EF && EF.hit) this.fxSheet(EF.hit, { at: target, from: actor, t0: t, align: 'hit', size: 0.7 });
            else this.addFx({ kind: 'burst', key: `fx_${element}`, at: target, t0: t, dur: 300, size: 1 });
          }
        }
      }
      return out;
    }

    /**
     * A GUN move's pistols (js/attack_styles.js st.prop / guns / shots). The held weapon is put away (A.holster: the frame
     * loop plays AVAttackStyle.gunPose's empty-handed aim instead of the weapon clips), one or two pistols come out, fire
     * in turn and go back. The last shot leaves at `projStart` and lands on the hit; earlier ones go a beat before it.
     * Returns { times, hands } for the shots and the bullets. Godot: a Gun scene per hand shown between draw and holster
     * signals, the fighter's weapon layer hidden (or its 'aim' SpriteFrames) meanwhile.
     */
    gunDraw(style, A, actor, target, start, hit, projStart) {
      const AS = root.AVAttackStyle, guns = Math.max(1, style.guns || 1), n = Math.max(1, style.shots || 1);
      const gap = n > 1 ? clamp((projStart - start - 220) / (n - 1), 55, 125) : 0, away = hit + 320;
      const times = [], hands = [], fires = [[], []];
      for (let i = 0; i < n; i++) {
        // two pistols alternate, and the main hand always fires the last (landing) shot
        const t = projStart - (n - 1 - i) * gap, h = guns > 1 ? (n - 1 - i) % 2 : 0;
        times.push(t); hands.push(h); fires[h].push(t);
      }
      if (A && style.holster) A.holster = { from: start, to: away, guns };
      const now0 = clock();
      for (let h = 0; h < guns; h++) {
        const t0 = start + h * 60;
        const prop = { kind: 'prop', canvas: AS.projectile(style.prop), at: actor, to: target, t0, dur: away - t0, fire: fires[h][0] ?? projStart, fires: fires[h], hand: h, size: h ? 0.64 : 0.7 };
        this.addFx(prop);
        // the second pistol sits a little behind the first, a shade darker
        if (h && prop.mesh) { prop.mesh.renderOrder = 6; prop.mesh.material.color.set(0xc4c8d0); }
      }
      times.forEach((t, i) => {
        this.addFx({ kind: 'flare', canvas: AS.projectile('flare'), at: actor, to: target, anchor: hands[i] ? 'muzzle2' : 'muzzle', color: '#ffd27a', t0: t - 20, dur: 160, size: hands[i] ? 0.5 : 0.55 });
        sfx('gun', t - now0);
      });
      return { times, hands };
    }
    /** The bullets of a GUN move: one per shot from the hand that fired it; only the last one can miss or glance off. */
    gunShots(style, gun, actor, target, element, hit, projStart, outcome) {
      const travel = Math.max(160, hit - projStart), EF = this.elFx(element), last = gun.times.length - 1;
      gun.times.forEach((t, i) => {
        const shot = this.weaponShot(style.projectile, actor, target, t, travel, gun.hands[i] ? 'muzzle2' : 'muzzle', null, { miss: i === last && outcome === 'miss' });
        // earlier shots chip the target just before the landing one
        if (shot && i < last && outcome === 'hit') {
          if (EF && EF.hit) this.fxSheet(EF.hit, { at: target, from: actor, t0: t + travel, size: 0.6 });
          else this.addFx({ kind: 'burst', key: `fx_${element}`, at: target, t0: t + travel, dur: 260, size: 0.9 });
        }
      });
      if (outcome === 'miss') this.stuck(style.projectile, actor, target, projStart + travel);
      if (outcome === 'block') this.bounce(style.projectile, actor, target, projStart + travel);
    }

    // ------------------------------------------------------------ misses, blocks, shields, knockouts
    /** A missile that missed: it flies on past the target and sticks in the ground there. */
    stuck(proj, actor, target, t0) {
      const A = this.U(actor), T = this.U(target), c = root.AVAttackStyle.projectile(proj.kind); if (!A || !T || !c) return;
      const d = T.home.clone().sub(A.home).setY(0).normalize(), at = T.home.clone().add(d.multiplyScalar(2.4)).setY(0.12);
      this.sprite({ canvas: c, t0, dur: 1500, size: proj.size, step: (f, k) => {
        const sa = A.home.clone().project(this.camera), sb = at.clone().project(this.camera);
        f.mesh.position.copy(at); f.mesh.scale.set(f.size, f.size, 1);
        // planted nose-down along its flight, a little quiver as it lands
        f.mesh.material.rotation = Math.atan2(sb.y - sa.y, (sb.x - sa.x) * this.camera.aspect) - 0.55 + (k < 0.08 ? Math.sin(k * 120) * 0.08 : 0);
        f.mesh.material.opacity = 1 - Math.max(0, (k - 0.8) / 0.2);
      } });
      sfx('thud', t0 - clock());
    }
    /** A blocked missile glances off: up and back, tumbling to the ground. */
    bounce(proj, actor, target, t0) {
      const A = this.U(actor), T = this.U(target), c = root.AVAttackStyle.projectile(proj.kind); if (!A || !T || !c) return;
      const d = A.home.clone().sub(T.home).setY(0).normalize();
      this.sprite({ canvas: c, t0, dur: 620, size: proj.size, step: (f, k, now) => {
        const from = this.chest(target);
        f.mesh.position.copy(from).add(d.clone().multiplyScalar(k * 1.1)).add(V3(0, 1.2 * k - 2.2 * k * k, 0));
        f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.rotation = now / 50; f.mesh.material.opacity = 1 - Math.max(0, (k - 0.75) / 0.25);
      } });
    }
    /** A blocked strike: sparks fly where it meets the guard, the shield (if any) comes up, it rings out. */
    blockFx(uid, from, t) {
      const X = this.U(uid), F = this.U(from), AS = root.AVAttackStyle; if (!X || !AS) return;
      const shield = AS.shieldOf(X.key);
      if (shield) this.raiseShield(uid, from, t - 260, 760, true);
      const d = (F ? F.home : this.teamCenter(X.u.side === 'party' ? 'enemy' : 'party')).clone().sub(X.home).setY(0).normalize();
      const at = () => this.chest(uid).add(d.clone().multiplyScalar(shield ? 0.45 : 0.3));
      const spark = AS.projectile('m_spark');
      if (this.budgetLeft() > 6) for (let i = 0; i < 9; i++) {
        const ang = i / 9 * Math.PI * 2, dir = V3(Math.cos(ang) * 0.6, Math.abs(Math.sin(ang)) * 0.9 + 0.2, Math.sin(ang) * 0.6).add(d.clone().multiplyScalar(0.5));
        this.sprite({ canvas: spark, color: i % 2 ? '#fff6c0' : '#ffd27a', additive: true, over: true, mote: true, t0: t, dur: 360, size: 0.24, step: (f, k) => {
          f.mesh.position.copy(at()).add(dir.clone().multiplyScalar(k * 0.9)).add(V3(0, -0.8 * k * k, 0)); f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.opacity = 1 - k;
        } });
      }
      this.addFx({ kind: 'flare', canvas: AS.projectile('flare'), at: uid, to: from || uid, anchor: 'hand', color: '#fff2c0', t0: t, dur: 180, size: 0.7 });
      sfx('clang', t - clock());
    }
    /**
     * The fighter's own shield, raised toward `toward` (a blow being blocked, or the Block action) or carried in
     * front through a shield bash (`follow`: it moves with the fighter).
     */
    raiseShield(uid, toward, t0, dur, kick) {
      const X = this.U(uid), AS = root.AVAttackStyle, kind = X && AS && AS.shieldOf(X.key); if (!kind) return;
      this.sprite({ canvas: AS.projectile('shield_' + kind), over: true, t0, dur, size: kind === 'scutum' ? 0.95 : 0.8, step: (f, k, now) => {
        const T = toward && this.U(toward), aim = T ? T.g.position : this.teamCenter(X.u.side === 'party' ? 'enemy' : 'party');
        const d = aim.clone().sub(X.g.position).setY(0).normalize();
        f.mesh.position.copy(X.g.position).add(d.multiplyScalar(0.32 * X.size)).add(V3(0, X.size * 0.5, 0));
        const up = Math.min(1, k * 6), jolt = kick && k > 0.3 && k < 0.42 ? Math.sin((k - 0.3) / 0.12 * Math.PI) * 0.12 : 0;
        f.mesh.scale.set(f.size * up, f.size * up, 1); f.mesh.material.rotation = jolt;
        f.mesh.material.opacity = 1 - Math.max(0, (k - 0.85) / 0.15);
        f.mesh.visible = X.g.visible;
      } });
    }
    /** Element knockout effects (the fighter's own fade is in updateUnit): shatter, ash, dissolve, ... */
    koFx(uid, ko, t0) {
      const X = this.U(uid), AS = root.AVAttackStyle; if (!X || !AS) return;
      const body = () => X.home.clone().add(V3(0, X.size * 0.5, 0));
      if (ko === 'shatter') { this.shards(uid, t0 + 330, '#dff6ff', 16); }
      else if (ko === 'ash') { this.motes('FIRE', null, body, t0, 900, 8); this.motes('DARK', '#6a6a6a', body, t0 + 450, 1000, 8, 0.32, 'drift'); sfx('sizzle', t0 - clock()); }
      else if (ko === 'dissolve') { this.groundFx(AS.projectile('m_puff'), uid, t0 + 300, 1500, { color: '#5aa83a', additive: false, size: 1.6, grow: true, opacity: 0.75 }); this.motes('POISON', null, body, t0, 900, 8); sfx('dissolve', t0 - clock()); }
      else if (ko === 'fry') { this.motes('ELECTRIC', null, body, t0, 700, 8); sfx('zip', t0 - clock()); }
      else if (ko === 'ascend') { this.motes('LIGHT', null, body, t0, 1100, 8); this.addFx({ kind: 'pillar', at: uid, color: '#fff6c8', t0, dur: 1100 }); }
      else if (ko === 'smoke') this.motes('DARK', null, body, t0, 1200, 10, 0.4, 'drift');
      else if (ko === 'crush') this.addFx({ kind: 'ring', at: uid, color: '#9a6aff', t0, dur: 700 });
      else if (ko === 'blown') this.motes('WIND', null, body, t0, 700, 8, 0.3, 'drift');
    }
    /** Sprites left in the particle budget (recycled; smaller on low-end devices and with Reduced effects). */
    budgetLeft() {
      let live = 0;
      for (const f of this.fx) if (f.mote) live++;
      return Math.max(0, Math.floor(this.fxBudget * (REDUCED() ? 0.6 : 1)) - live);
    }

    // ------------------------------------------------------------ attack choreography helpers
    /** A free-form effect sprite: `step(f, k, now)` places it every frame (k runs 0..1 over its life). */
    sprite(o) { const f = Object.assign({ kind: 'custom' }, o); this.addFx(f); return f; }
    /** Element particles around a moving point; `follow(now)` gives the centre (null hides them). */
    motes(element, color, follow, t0, dur, n = 8, size = 0.22, pattern) {
      const AS = root.AVAttackStyle; if (!AS) return;
      const M = AS.motes(element), c = AS.projectile('m_' + M.shape); if (!c) return;
      const pat = pattern || M.pattern, smoke = M.shape === 'puff' && /DARK|DEATH/.test(element);
      n = Math.min(n, this.budgetLeft());
      for (let i = 0; i < n; i++) {
        const s1 = (i * 97 + 13) % 101 / 101, s2 = (i * 53 + 29) % 89 / 89;
        this.sprite({ canvas: c, color: smoke ? M.color : (color || M.color), additive: !smoke, mote: true, t0: t0 + i * 20, dur: Math.max(120, dur - i * 20), size, step: (f, k, now) => {
          const p = follow(now); if (!p) { f.mesh.visible = false; return; }
          const ph = ((now - f.t0) / 520 + s1) % 1;
          let o, a = 1 - ph, sz = size;
          if (pat === 'rise') o = V3((s1 - 0.5) * 0.35, ph * 0.55, (s2 - 0.5) * 0.35);
          else if (pat === 'fall') o = V3((s1 - 0.5) * 0.3, -ph * 0.45, (s2 - 0.5) * 0.3);
          else if (pat === 'orbit') { const ang = now / 260 + i * Math.PI * 2 / n; o = V3(Math.cos(ang) * 0.32, Math.sin(now / 300 + i) * 0.15, Math.sin(ang) * 0.32); a = 0.9; }
          else if (pat === 'jitter') { o = V3((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.3); a = REDUCED() || Math.random() < 0.6 ? 0.9 : 0.2; }
          else if (pat === 'drift') { o = V3((s1 - 0.5) * ph * 0.7, ph * 0.3, (s2 - 0.5) * ph * 0.5); sz = size * (1 + ph * 1.6); a = (1 - ph) * 0.8; }
          else { const ang = i * Math.PI * 2 / n + now / 900, r = 0.18 + ph * 0.25; o = V3(Math.cos(ang) * r, Math.sin(ang) * r, 0); f.mesh.material.rotation = ang - Math.PI / 2; }
          f.mesh.position.copy(p).add(o); f.mesh.scale.set(sz, sz, 1);
          f.mesh.material.opacity = a * Math.min(1, k * 8) * (1 - Math.max(0, (k - 0.85) / 0.15));
        } });
      }
    }
    /** Element particles streaming behind a travelling effect (a missile or an element projectile). */
    trail(fx, element, color, n = 7) {
      const AS = root.AVAttackStyle; if (!AS || !fx) return;
      const M = AS.motes(element), c = AS.projectile('m_' + M.shape); if (!c) return;
      const smoke = M.shape === 'puff' && /DARK|DEATH/.test(element), hist = [];
      n = Math.min(n, this.budgetLeft());
      for (let i = 0; i < n; i++) this.sprite({ canvas: c, color: smoke ? M.color : (color || M.color), additive: !smoke, mote: true, t0: fx.t0, dur: (fx.dur || 600) + 240, size: 0.22 * (1 - i / n * 0.5), step: (f, k, now) => {
        if (i === 0 && fx.mesh && fx.mesh.visible && now < fx.t0 + fx.dur) { hist.push(fx.mesh.position.clone()); if (hist.length > 40) hist.shift(); }
        const p = hist[hist.length - 1 - i * 3]; if (!p) { f.mesh.visible = false; return; }
        f.mesh.position.copy(p).add(V3(0, M.pattern === 'rise' ? i * 0.03 : M.pattern === 'fall' ? -i * 0.03 : 0, 0));
        f.mesh.scale.set(f.size, f.size, 1);
        f.mesh.material.opacity = (1 - i / n) * 0.9 * (1 - Math.max(0, (k - 0.75) / 0.25));
      } });
    }
    /** Something falling from the sky onto `uid` (arrows of a volley, a meteor), landing at t0 + fall. */
    drop(canvas, uid, t0, fall, o = {}) {
      const off = o.offset || V3(0, 0, 0), from = o.from || V3(0, 4.5, 0);
      return this.sprite({ canvas, color: o.color, additive: o.additive, t0, landAt: t0 + fall, landOn: uid, dur: fall + (o.linger || 60), size: o.size || 0.9, step: (f, k, now) => {
        const kk = Math.min(1, (now - f.t0) / fall), x = this.U(uid); if (!x) return;
        const land = x.home.clone().add(off).add(V3(0, o.atChest ? x.size * 0.5 : 0.1, 0));
        f.mesh.position.copy(land.clone().add(from.clone().multiplyScalar(1 - kk)));
        const a = land.clone().add(from).project(this.camera), b = land.project(this.camera);
        f.mesh.material.rotation = o.spin ? now / 80 : Math.atan2(b.y - a.y, (b.x - a.x) * this.camera.aspect);
        f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.opacity = kk >= 1 ? Math.max(0, 1 - (now - f.t0 - fall) / (o.linger || 60)) : 1;
      } });
    }
    /** A lightning bolt from the sky onto `uid`. */
    skyBolt(uid, color, t0) {
      const c = root.AVAttackStyle.projectile('bolt_sky');
      this.sprite({ canvas: c, color, additive: true, over: true, t0, dur: 300, size: 1, step: (f, k, now) => {
        const x = this.U(uid); if (!x) return;
        f.mesh.position.copy(x.g.position).add(V3(0, 2.4, 0)); f.mesh.scale.set(1.1, 5, 1);
        f.mesh.material.opacity = REDUCED() ? 1 - k : (Math.floor(now / 45) % 2 ? 1 : 0.35) * (1 - k * 0.6);
      } });
      this.addFx({ kind: 'flash', t0: t0 + 20, dur: 120 });
      this.addFx({ kind: 'ring', at: uid, color, t0: t0 + 60, dur: 520 });
      sfx('thunder', t0 - clock());
    }
    /** Ice shards bursting off `uid`. */
    shards(uid, t0, color = '#dff6ff', n = 9) {
      const c = root.AVAttackStyle && root.AVAttackStyle.projectile('shard'); if (!c) return;
      sfx('shatter', t0 - clock());
      n = Math.min(n, Math.max(4, this.budgetLeft()));
      for (let i = 0; i < n; i++) {
        const ang = i / n * Math.PI * 2, d = V3(Math.cos(ang), 0, Math.sin(ang)), up = 0.6 + (i % 3) * 0.25;
        this.sprite({ canvas: c, color, mote: true, t0, dur: 520, size: 0.45, step: (f, k, now) => {
          const x = this.U(uid); if (!x) return;
          f.mesh.position.copy(this.chest(uid)).add(d.clone().multiplyScalar(k * 1.1)).add(V3(0, up * k - 1.4 * k * k, 0));
          f.mesh.material.rotation = now / 60 + i; f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.opacity = 1 - k;
        } });
      }
    }
    /** An afterimage of a fighter as they are at t0, fading out. */
    ghost(uid, t0, color = '#b48cff') {
      const x = this.U(uid); if (!x) return;
      this.sprite({ map: x.spr.material.map, color, t0, dur: 380, step: (f, k) => {
        if (!f.snap) { f.snap = true; f.mesh.material.map = x.spr.material.map; f.mesh.center.copy(x.spr.center); f.mesh.scale.copy(x.spr.scale); f.mesh.position.copy(x.g.position); f.mesh.material.rotation = x.spr.material.rotation; }
        f.mesh.material.opacity = 0.55 * (1 - k);
      } });
    }
    /** A flat effect on the ground under `uid` (rune circle, shadow puddle). */
    groundFx(canvas, uid, t0, dur, o = {}) {
      return this.sprite({ canvas, ground: true, color: o.color, additive: o.additive !== false, t0, dur, step: (f, k, now) => {
        const x = this.U(uid); if (!x) return;
        f.mesh.position.copy(o.at ? o.at() : x.home).setY(0.05);
        const s = (o.size || 1.6) * (o.grow ? Math.min(1, k * 4) : 1); f.mesh.scale.set(s, s, 1);
        f.mesh.rotation.z = o.spin ? now / 900 : 0;
        f.mesh.material.opacity = (o.opacity || 0.85) * Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.8) / 0.2));
      } });
    }

    /**
     * Signature weapon + element combos (js/attack_styles.js COMBOS / ELEMENT_COMBOS). Ultimates play a bigger
     * version of each: a meteor shower, a sky full of arrows, three thunderbolts, crossing quick-draw cuts, ...
     */
    comboFx(st, W, actor, target, element, type, start, dur, glow, landed) {
      const AS = root.AVAttackStyle, A = this.U(actor), T = this.U(target);
      if (!st.combo || !A || !T) return;
      const flare = AS.projectile('flare'), big = type === 'ultimate';
      const foes = () => [...this.units.values()].filter(x => x.u.side === T.u.side && !x.u.dead);
      const ring = (at, t0, d = 600, c = glow) => this.addFx({ kind: 'ring', at, color: c, t0, dur: d });
      const shake = t => { if (!REDUCED()) this.shakeAt = t; };
      switch (st.combo) {
        case 'iai': {
          // a cut of light across the target as the blade passes, then the lightning falls; an Ultimate cuts an X
          const cuts = big ? [-0.5, 0.6] : [-0.5];
          cuts.forEach((rot, i) => this.sprite({ canvas: AS.projectile('crescent'), color: '#ffffff', additive: true, over: true, t0: start + dur * 0.22 + i * 90, dur: 300, size: big ? 2 : 1.6, step: (f, k) => {
            f.mesh.position.copy(this.chest(target)); f.mesh.scale.set(f.size * (0.6 + k), f.size * 0.45, 1); f.mesh.material.rotation = rot; f.mesh.material.opacity = 1 - k;
          } }));
          if (landed) { this.skyBolt(target, glow, W.hit - 60); if (big) this.skyBolt(target, glow, W.hit + 110); }
          this.iaiShot(actor, target, start, dur, W.hit);
          break;
        }
        case 'crescent': {
          W.noElementProj = true;
          const travel = W.hit - W.projStart;
          // one wave, or a fan of three on an Ultimate
          for (const lateral of big ? [-0.9, 0, 0.9] : [0]) {
            // side waves leave a beat later but fly faster: all three land together on the hit
            const delay = Math.abs(lateral) * 60, tr = travel - delay;
            const wave = this.sprite({ canvas: AS.projectile('crescent'), color: glow, additive: true, t0: W.projStart + delay, landAt: W.projStart + travel, landOn: target, dur: tr + 140, size: big ? 1.4 : 1.2, step: (f, k, now) => {
              const kk = Math.min(1, (now - f.t0) / tr), a = this.handPos(actor, target, 'blade'), b = this.chest(target);
              const d = b.clone().sub(a).setY(0).normalize(), side = V3(-d.z, 0, d.x).multiplyScalar(lateral * Math.sin(Math.PI * kk));
              const sa = a.clone().project(this.camera), sb = b.clone().project(this.camera);
              f.mesh.position.copy(a.lerp(b, kk)).add(side); f.mesh.material.rotation = Math.atan2(sb.y - sa.y, (sb.x - sa.x) * this.camera.aspect);
              const sz = f.size * (0.7 + kk * 0.6); f.mesh.scale.set(sz, sz, 1); f.mesh.material.opacity = kk >= 1 ? Math.max(0, 1 - (now - f.t0 - tr) / 140) : 1;
            } });
            this.trail(wave, element, glow);
          }
          sfx('whoosh', W.projStart - clock());
          break;
        }
        case 'quake': {
          // rocks burst out of the ground in a line from the slam to the target; an Ultimate tears two rows
          W.noElementProj = true;
          const stone = AS.projectile('stone'), n = big ? 9 : 6, rows = big ? [-0.45, 0.45] : [0];
          const d = T.home.clone().sub(A.home).setY(0).normalize(), side = V3(-d.z, 0, d.x);
          for (const row of rows) for (let j = 0; j < n; j++) {
            const at = A.home.clone().lerp(T.home, (j + 1) / (n + 1)).add(side.clone().multiplyScalar(row)), t = W.projStart + j * (W.hit - W.projStart) / n;
            this.sprite({ canvas: stone, color: '#c9a27a', t0: t, dur: 460, size: (big ? 0.9 : 0.7) + j * 0.06, step: (f, k) => {
              f.mesh.position.copy(at).add(V3(0, 0.15 + 0.55 * Math.sin(Math.PI * k), 0)); f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.rotation = k * 3; f.mesh.material.opacity = 1 - Math.max(0, (k - 0.7) / 0.3);
            } });
          }
          ring(actor, W.projStart - 40, 500, '#c9a27a'); shake(W.projStart);
          sfx('rumble', W.projStart - clock());
          break;
        }
        case 'thunder':
          if (landed) {
            this.skyBolt(target, glow, W.hit - 80);
            // an Ultimate calls down three bolts across the enemy line
            if (big) foes().filter(x => x.u.uid !== target).slice(0, 2).forEach((x, i) => this.skyBolt(x.u.uid, glow, W.hit + 90 + i * 110));
          }
          break;
        case 'shadow': {
          // a shadow puddle where they sink and another where they rise behind the target
          const puddle = AS.projectile('m_puff'), d = T.home.clone().sub(A.home).setY(0).normalize();
          this.groundFx(puddle, actor, start, dur * 0.3, { color: '#120a1c', additive: false, size: 1.3, opacity: 0.8 });
          this.groundFx(puddle, target, start + dur * 0.18, dur * 0.7, { color: '#120a1c', additive: false, size: big ? 2.4 : 1.3, opacity: 0.8, at: () => T.home.clone().add(d.clone().multiplyScalar(0.95)) });
          // an Ultimate leaves shadow clones striking from every side
          if (big) for (let j = 0; j < 4; j++) this.ghost(actor, start + dur * (0.36 + j * 0.08), '#5a3a8a');
          break;
        }
        case 'reap':
          for (let j = 0; j < (big ? 10 : 6); j++) this.ghost(actor, start + dur * (0.38 + j * (big ? 0.042 : 0.07)), glow);
          if (big) { ring(target, start + dur * 0.5, 700); ring(actor, start + dur * 0.6, 800); }
          break;
        case 'volley': {
          // arrows loosed into the sky, then a burning rain onto the target (onto every foe on an Ultimate)
          W.noElementProj = true;
          const arrow = AS.projectile('arrow');
          for (let j = 0; j < (big ? 7 : 4); j++) this.sprite({ canvas: arrow, color: glow, t0: W.projStart + j * 40, dur: 320, size: 0.8, step: (f, k) => {
            f.mesh.position.copy(this.handPos(actor, target, 'hand')).add(V3((j - 1.5) * 0.15, k * 3.5, 0)); f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.rotation = Math.PI / 2; f.mesh.material.opacity = 1 - k * 0.5;
          } });
          const marks = big ? foes() : [T];
          marks.forEach((x, m) => {
            for (let j = 0; j < (big ? 7 : 8); j++) {
              const off = V3(((j * 37) % 11 / 11 - 0.5) * 1.3, 0, ((j * 53) % 7 / 7 - 0.5) * 1.1);
              // every arrow is down by the moment of impact (the last one lands just before it)
              const a = this.drop(arrow, x.u.uid, W.hit - 280 - ((big ? 7 : 8) - 1 - j) * 35 - m * 60, 260, { offset: off, color: glow, size: 0.85, from: V3(-0.6, 4, 0) });
              if (j % 2 === 0) this.trail(a, element, glow, 4);
            }
          });
          break;
        }
        case 'shatter':
          if (landed) { this.shards(target, W.hit, '#dff6ff', big ? 18 : 10); if (big) { ring(target, W.hit, 800, '#bff2ff'); this.groundFx(AS.projectile('m_crystal'), target, W.hit, 1100, { color: '#bff2ff', size: 2.6, grow: true }); } }
          break;
        case 'chain': {
          // the lightning arrow leaps on to every other foe — twice round on an Ultimate
          if (!landed) break;
          const others = foes().filter(x => x.u.uid !== target);
          const hops = big ? others.concat(others) : others;
          let prev = target;
          hops.forEach((x, j) => {
            const t = W.hit + j * 180;
            const sf = this.weaponShot(st.projectile || { kind: 'arrow', spin: 0, arc: 0.1, size: 0.9 }, prev, x.u.uid, t, 180, 'body', glow);
            if (sf) this.trail(sf, element, glow, 4);
            this.addFx({ kind: 'flare', canvas: flare, at: x.u.uid, to: x.u.uid, anchor: 'body', color: glow, t0: t + 170, dur: 260, size: 1.1 });
            if (x.u.uid !== target) this.motion.set(x.u.uid, this.hitMotion('ELECTRIC', t + 180, false, null, x.u.uid));
            prev = x.u.uid;
          });
          break;
        }
        case 'boulder':
          if (landed) {
            ring(target, W.hit, 600, '#c9a27a'); shake(W.hit); sfx('rumble', W.hit - clock());
            // an Ultimate brings a rain of rocks down after it
            if (big) for (let j = 0; j < 6; j++) this.drop(AS.projectile('stone'), target, W.hit - 320 - (5 - j) * 70, 300, { offset: V3(((j * 37) % 11 / 11 - 0.5) * 1.6, 0, ((j * 23) % 7 / 7 - 0.5) * 1.2), color: '#c9a27a', size: 0.7, spin: true });
          }
          break;
        case 'figure8':
          // an Ultimate throws a second boomerang on the mirrored loop
          if (big && st.projectile) { const b = this.weaponShot(st.projectile, actor, target, W.projStart + 80, Math.max(160, W.hit - W.projStart - 80), 'hand', glow, { figure8: true, mirror: true }); if (b) this.trail(b, element, glow); }
          break;
        case 'meteor': {
          W.noElementProj = true;
          // one meteor — or a meteor shower over every foe on an Ultimate
          const falls = big ? [[target, -240], [target, 0]].concat(foes().filter(x => x.u.uid !== target).flatMap((x, i) => [[x.u.uid, 120 + i * 140], [x.u.uid, 260 + i * 140]])) : [[target, 0]];
          falls.forEach(([uid, delay], i) => {
            const m = this.drop(flare, uid, W.hit - 460 + delay, 460, { color: glow, additive: true, size: big ? 1.5 : 1.8, from: V3(-1.8 + (i % 2) * 0.8, 5.5, 0), atChest: true, linger: 120 });
            this.trail(m, element, glow, big ? 5 : 8);
            ring(uid, W.hit + delay, 700); sfx('rumble', W.hit + delay - clock());
          });
          this.addFx({ kind: 'flash', t0: W.hit, dur: 120 }); shake(W.hit);
          this.meteorShot(target, W.hit - 520, 520 + (big ? 600 : 200));
          break;
        }
        case 'geyser': {
          W.noElementProj = true;
          // a geyser under the target; an Ultimate erupts three around it
          const spots = big ? [V3(0, 0, 0), V3(-0.9, 0, 0.4), V3(0.9, 0, -0.4)] : [V3(0, 0, 0)];
          spots.forEach((o, i) => {
            this.addFx({ kind: 'pillar', at: target, color: glow, t0: W.hit - 120 + i * 120, dur: 760, offset: o });
            this.motes(element, glow, () => T.home.clone().add(o).add(V3(0, 0.3, 0)), W.hit - 120 + i * 120, 760, big ? 6 : 10, 0.26, 'rise');
          });
          break;
        }
        case 'vines': {
          W.noElementProj = true;
          const vine = AS.projectile('vine'), n = big ? 8 : 4;
          for (let j = 0; j < n; j++) {
            const ang = j * Math.PI * 2 / n + 0.4, at = V3(Math.cos(ang) * (big ? 0.6 : 0.45), 0, Math.sin(ang) * (big ? 0.6 : 0.45));
            this.sprite({ canvas: vine, color: glow, t0: W.hit - 220 + j * 40, dur: big ? 1500 : 1000, size: 1, step: (f, k) => {
              const x = this.U(target); if (!x) return;
              if (!f.pivot) { f.pivot = true; f.mesh.center.set(0.5, 0); }
              const g = k < 0.3 ? k / 0.3 : k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
              f.mesh.position.copy(x.home).add(at); f.mesh.scale.set(0.7, (big ? 1.9 : 1.5) * g, 1); f.mesh.material.opacity = Math.min(1, g * 2);
            } });
          }
          break;
        }
        case 'triple':
          W.volley = big ? 5 : 3;
          break;
        case 'lift':
          W.noElementProj = true; W.reaction = 'levitate';
          // an Ultimate slams the target down hard enough to crack the ground
          if (big && landed) { const land = W.hit + 1300 * 0.84; ring(target, land, 700); shake(land); this.quakeRing(target, land); sfx('rumble', land - clock()); }
          break;
        case 'beam':
          // a column of light (or life) from above; on an Ultimate, onto every foe
          W.noElementProj = true;
          (big ? foes() : [T]).forEach((x, i) => {
            this.addFx({ kind: 'pillar', at: x.u.uid, color: glow, t0: W.hit - 260 + i * 120, dur: 640 });
            this.addFx({ kind: 'flare', canvas: flare, at: x.u.uid, to: x.u.uid, anchor: 'body', color: glow, t0: W.hit - 60 + i * 120, dur: 320, size: 1.4 });
          });
          break;
      }
    }
    /** A ring of rocks bursting up around `uid` (a slam landing). */
    quakeRing(uid, t0) {
      const stone = root.AVAttackStyle.projectile('stone'), x = this.U(uid); if (!x) return;
      for (let j = 0; j < 8; j++) {
        const ang = j * Math.PI / 4, at = x.home.clone().add(V3(Math.cos(ang) * 0.8, 0, Math.sin(ang) * 0.8));
        this.sprite({ canvas: stone, color: '#c9a27a', t0: t0 + j * 20, dur: 420, size: 0.6, step: (f, k) => {
          f.mesh.position.copy(at).add(V3(0, 0.1 + 0.45 * Math.sin(Math.PI * k), 0)); f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.opacity = 1 - Math.max(0, (k - 0.7) / 0.3);
        } });
      }
    }
    /** Quick-draw camera: close on the stance, hold still as the blade passes (freeze-frame), slow pan to the strike. */
    iaiShot(actor, target, start, dur, hit) {
      const A = this.chest(actor), Bc = this.chest(target), d = Bc.clone().sub(A).setY(0).normalize(), p = V3(-d.z, 0, d.x);
      if (p.z < 0) p.negate();
      const total = hit - start + 700, pass = dur * 0.3, held = hit - start;
      this.play({ name: 'iai', dur: total, fn: (_, t) => {
        const mid = A.clone().lerp(Bc, 0.5);
        if (t < pass) return { pos: A.clone().addScaledVector(p, 2.6).add(V3(0, 0.6, 0)), look: A, fov: 30 };
        if (t < held) return { pos: mid.clone().addScaledVector(p, 3.4).add(V3(0, 0.8, 0)), look: mid, fov: 34 };
        const k = clamp((t - held) / 700, 0, 1), ang = k * 0.6;
        const around = p.clone().applyAxisAngle(V3(0, 1, 0), ang);
        return { pos: Bc.clone().addScaledVector(around, 3.6).add(V3(0, 1 + k * 0.4, 0)), look: Bc, fov: 36 };
      } }, start);
      this.nextCameraHit = hit + 5000;
    }
    /** Meteor camera: tilt up to the sky where it appears, follow it down onto the target. */
    meteorShot(target, from, dur) {
      const Bc = this.chest(target), side = this.camera.position.clone().sub(Bc).setY(0).normalize();
      this.play({ name: 'meteor', dur, fn: k => {
        const fall = clamp(k * dur / 460, 0, 1);
        return { pos: Bc.clone().addScaledVector(side, 6.5).add(V3(0, 1.4, 0)), look: Bc.clone().add(V3(-1.8 * (1 - fall), 5.5 * (1 - fall), 0)), fov: 46 };
      } }, from);
      this.nextCameraHit = from + dur + 5000;
    }

    /** Class personalities (js/attack_styles.js CLASS_FLAVOR). */
    classFx(st, W, actor, target, element, type, start, dur, glow, landed) {
      const AS = root.AVAttackStyle, A = this.U(actor), T = this.U(target);
      if (!st.flavor || !A || !T) return;
      const flare = AS.projectile('flare');
      switch (st.flavor) {
        case 'FIGHTER':
          // the last blow of a three-hit Ultimate is an uppercut that launches the target
          if (W.melee && type === 'ultimate' && !st.combo) W.reaction = 'launch';
          // a shield-carrying Fighter leads a physical Special with a shield bash
          if (st.bash) { W.reaction = 'slide'; this.raiseShield(actor, target, start, W.hit - start + 200); sfx('clang', W.hit - clock()); }
          break;
        case 'SWORDSMAN':
          // a gleam runs along the blade before the strike
          if (W.melee || (st.catalyst && st.catalyst.at === 'blade')) this.sprite({ canvas: AS.projectile('m_sparkle'), color: '#ffffff', additive: true, over: true, t0: start - 240, dur: 300, size: 0.6, step: (f, k) => {
            f.mesh.position.copy(this.handPos(actor, target, 'blade')).add(V3(0, 0.15 * k, 0)); const sz = f.size * Math.sin(Math.PI * k) * 1.4; f.mesh.scale.set(sz, sz, 1); f.mesh.material.rotation = k * 2; f.mesh.material.opacity = 1;
          } });
          break;
        case 'RANGER':
          // a slowed, deliberate draw on Specials; an arrow rain on Ultimates
          if (type === 'special' && st.projectile && !REDUCED()) this.vignette = { color: '#9fe08a', from: start, until: W.projStart + 120, soft: true };
          if (type === 'ultimate' && st.projectile) {
            const arrow = AS.projectile('arrow');
            // loosed straight up into the sky first, then the rain comes down
            for (let j = 0; j < 5; j++) this.sprite({ canvas: arrow, color: st.carry ? glow : null, t0: W.projStart + j * 45, dur: 320, size: 0.8, step: (f, k) => {
              f.mesh.position.copy(this.handPos(actor, target, 'hand')).add(V3((j - 2) * 0.12, 0.3 + k * 3.6, 0)); f.mesh.scale.set(f.size, f.size, 1); f.mesh.material.rotation = Math.PI / 2; f.mesh.material.opacity = 1 - k * 0.5;
            } });
            for (let j = 0; j < 9; j++) this.drop(arrow, target, W.hit - 260 - (8 - j) * 45, 240, { offset: V3(((j * 41) % 13 / 13 - 0.5) * 1.6, 0, ((j * 29) % 9 / 9 - 0.5) * 1.2), color: st.carry ? glow : null, size: 0.8, from: V3(0.4, 4.2, 0) });
          }
          break;
        case 'TANK':
          // shield bash: the target is shoved back; an Ultimate ends in a shockwave
          if (st.bash) { W.reaction = 'slide'; this.addFx({ kind: 'ring', at: target, color: '#d8e4ff', t0: W.hit, dur: 420 }); this.raiseShield(actor, target, start, W.hit - start + 200); sfx('clang', W.hit - clock()); }
          if (type === 'ultimate' && W.melee) {
            this.addFx({ kind: 'ring', at: target, color: glow, t0: W.hit + 40, dur: 800 });
            this.addFx({ kind: 'ring', at: actor, color: glow, t0: W.hit + 120, dur: 900 });
            if (!REDUCED()) this.shakeAt = W.hit;
          }
          break;
        case 'ASSASSIN':
          // smoke where they vanish and where they appear behind the target
          if (st.move === 'shadowstep') {
            this.motes('DARK', null, () => A.home.clone().add(V3(0, A.size * 0.5, 0)), start + dur * 0.04, 380, 7, 0.4, 'drift');
            const d = T.home.clone().sub(A.home).setY(0).normalize();
            this.motes('DARK', null, () => T.home.clone().add(d.clone().multiplyScalar(0.95)).add(V3(0, T.size * 0.5, 0)), start + dur * 0.24, 380, 7, 0.4, 'drift');
          }
          break;
        case 'MAGE':
          // a rune circle turns under the caster's feet, larger for Specials and Ultimates
          if (!W.melee && st.catalyst) this.groundFx(AS.projectile('runes'), actor, start - 150, W.hit - start + 400, { color: glow, size: type === 'ultimate' ? 2.8 : type === 'special' ? 2.1 : 1.5, spin: true, grow: true });
          break;
        case 'HEALER':
          // attacks are beams of light from above rather than projectiles
          if (!W.melee && !st.prop && !st.projectile) {
            W.noElementProj = true;
            this.addFx({ kind: 'pillar', at: target, color: glow, t0: W.hit - 260, dur: 620 });
            this.addFx({ kind: 'flare', canvas: flare, at: target, to: target, anchor: 'body', color: glow, t0: W.hit - 60, dur: 320, size: 1.4 });
          }
          break;
        case 'SUMMONER': {
          // a familiar appears beside the summoner and fires the element itself
          if (W.melee || st.prop || st.projectile) break;
          const standing = this.units.get(actor) && this.units.get(actor).pet;
          if (standing) { standing.act = W.hit - 220; W.origin = () => this.petChest(standing); break; }
          const key = META.frames['en_Moss Sprite'] ? 'en_Moss Sprite' : 'fx_star';
          const d = T.home.clone().sub(A.home).setY(0).normalize(), side = V3(-d.z, 0, d.x);
          const pos = now => A.home.clone().add(side.clone().multiplyScalar(0.8)).add(d.clone().multiplyScalar(-0.3)).add(V3(0, A.size * 1.35 + 0.08 * Math.sin(now / 160), 0));
          this.sprite({ map: spriteTex(key), t0: start - 200, dur: W.hit - start + 450, size: 1.1, step: (f, k, now) => {
            f.mesh.position.copy(pos(now)); const s = f.size * Math.min(1, k * 5);
            const flipF = this.chest(target).project(this.camera).x < f.mesh.position.clone().project(this.camera).x;
            f.mesh.scale.set(flipF ? -s : s, s, 1); f.mesh.material.opacity = Math.min(1, k * 5) * (1 - Math.max(0, (k - 0.85) / 0.15));
          } });
          this.addFx({ kind: 'flare', canvas: flare, at: actor, to: target, anchor: 'body', color: '#c48bff', t0: start - 200, dur: 300, size: 1.2 });
          W.origin = () => pos(clock());
          break;
        }
        case 'MONSTROSITY':
          // a roar and a tremor before the attack
          this.addFx({ kind: 'ring', at: actor, color: '#ff7a4a', t0: start - 260, dur: 520 });
          this.pops.push({ uid: actor, text: 'ROAR!', color: '#ff9a6a', big: false, n: 0, t0: start - 280, dur: 700 });
          sfx('roar', start - 280 - clock());
          if (!REDUCED()) this.shakeAt = start - 220;
          break;
        case 'TACTICIAN':
          // the target is marked with a crosshair first
          this.sprite({ canvas: AS.projectile('reticle'), color: '#ff4a5a', additive: true, over: true, t0: start - 280, dur: W.hit - start + 330, size: 1.6, step: (f, k, now) => {
            f.mesh.position.copy(this.chest(target)); const sz = f.size * (1.4 - Math.min(1, k * 2.5) * 0.7); f.mesh.scale.set(sz, sz, 1); f.mesh.material.rotation = now / 500; f.mesh.material.opacity = 0.9 * (1 - Math.max(0, (k - 0.85) / 0.15));
          } });
          break;
      }
    }
    /**
     * How a struck fighter reacts to the element (HIT_REACTION): GRAVITY crushes, ICE freezes then cracks free,
     * ELECTRIC jolts, WIND launches, WATER shoves back, PSYCHIC lifts, TIME slows, LIGHT blinds, DARK dims,
     * SLEEP slumps. `override` forces a reaction (a Fighter's uppercut launches, a Tank's bash shoves).
     */
    hitMotion(element, t0, resisted, override, uid) {
      if (resisted) return { kind: 'resist', t0, dur: 480 };
      const kind = override || HIT_REACTION[element] || 'hit';
      if (kind === 'freeze' && uid) this.shards(uid, t0 + REACTION_DUR.freeze * 0.85);
      return { kind, t0, dur: REACTION_DUR[kind] || 380 };
    }
    /** Send the attacker's own weapon at the target: thrown dagger, boomerang (out and back), arrow, bullet. */
    weaponShot(proj, from, to, t0, travel, anchor, tint, opts = {}) {
      if (!root.AVAttackStyle) return null;
      const c = root.AVAttackStyle.projectile(proj.kind);
      if (!c) return null;
      // a returning weapon spends the same time coming home, and strikes at the far end of the arc
      const f = Object.assign({ kind: 'proj', weapon: proj, canvas: c, from, to, t0, dur: proj.returns ? travel * 2 : travel, size: proj.size, anchor, tint }, opts);
      this.addFx(f);
      return f;
    }
    /**
     * Where a weapon is in a fighter's hands, in world space: 'hand' (grip, chest height, toward the target),
     * 'blade' (along the swing), 'tip' (the head of a staff thrust at the foe) or 'muzzle' (a pistol held out at arm's length;
     * 'aim2'/'muzzle2' for the second of two pistols).
     */
    handPos(uid, toUid, anchor) {
      const x = this.U(uid); if (!x) return V3(0, 1, 0);
      const base = x.g.position.clone(), T = toUid && this.U(toUid);
      const d = (T ? T.g.position.clone() : base.clone().add(V3(1, 0, 0))).sub(base).setY(0).normalize();
      // the gun stance is measured on the sprite's own aim frames, so it is placed across the screen (toward the side the
      // fighter faces), not toward the target in depth: a foe far up the screen would lift the pistol over the face
      const gun = GUN_ANCHOR[anchor];
      if (gun) {
        const right = V3(1, 0, 0).applyQuaternion(this.camera.quaternion).setY(0).normalize();
        const ahead = (T ? T.g.position.clone() : base.clone().add(V3(1, 0, 0))).project(this.camera).x >= base.clone().project(this.camera).x ? 1 : -1;
        return base.add(right.multiplyScalar(ahead * gun[0] * x.size)).add(V3(0, x.size * gun[1], 0));
      }
      const [reach, h] = ({ tip: [0.58, 0.5], blade: [0.5, 0.55], grip: [0.3, 0.52], muzzle: [0.5, 0.55], hand: [0.34, 0.5], body: [0, 0.5] })[anchor] || [0.34, 0.5];
      return base.add(d.multiplyScalar(reach * x.size)).add(V3(0, x.size * h, 0));
    }
    addFx(f) {
      if (f.kind === 'flash') { if (!REDUCED()) this.fx.push(f); return; }
      if (f.kind === 'custom' && f.ground) {
        // a flat effect on the floor (rune circles, shadow puddles)
        f.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: f.map || this.lpcTex(f.canvas), transparent: true, depthWrite: false, opacity: 0,
          blending: f.additive ? THREE.AdditiveBlending : THREE.NormalBlending, color: col(f.color || '#ffffff'), side: THREE.DoubleSide }));
        f.mesh.rotation.x = -Math.PI / 2; f.disposeGeo = true;
        f.mesh.visible = false; this.scene.add(f.mesh); this.fx.push(f); return;
      }
      if (f.canvas || f.map) {
        // weapon missiles, drawn props and catalyst flares; props and flares sit over the fighter holding them
        const over = f.kind === 'prop' || f.kind === 'flare' || f.kind === 'imbue' || f.over;
        const additive = f.kind === 'flare' || f.kind === 'imbue' || f.additive;
        // DoubleSide: a prop facing left is mirrored with a negative scale, which would otherwise be culled
        // custom effect sprites are recycled from a pool instead of allocated per particle
        const pooled = f.kind === 'custom' && this.spritePool.pop();
        if (pooled) {
          const mat = pooled.material, blend = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
          if (mat.blending !== blend || mat.depthTest !== !over) { mat.blending = blend; mat.depthTest = !over; mat.needsUpdate = true; }
          mat.map = f.map || this.lpcTex(f.canvas); mat.opacity = 0; mat.rotation = 0; mat.color.set(0xffffff);
          pooled.center.set(0.5, 0.5); pooled.scale.set(1, 1, 1); pooled.renderOrder = 0; pooled.position.set(0, -50, 0);
          f.mesh = pooled;
        } else f.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: f.map || this.lpcTex(f.canvas), transparent: true, depthWrite: false, depthTest: !over, opacity: 0,
          side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
        f.pooled = f.kind === 'custom';
        if (f.kind === 'flare' || f.kind === 'imbue' || (f.kind === 'custom' && f.color)) f.mesh.material.color.set(col(f.color));
        // a weapon carrying an element glows with it
        else if (f.tint) f.mesh.material.color.set(new THREE.Color(1, 1, 1).lerp(new THREE.Color(col(f.tint)), 0.45));
        if (over) f.mesh.renderOrder = 7;
        f.mesh.visible = false; this.scene.add(f.mesh); this.fx.push(f); return;
      }
      if (f.kind === 'ring') {
        f.mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: col(f.color), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      } else if (f.kind === 'pillar') {
        f.mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: col(f.color), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      } else {
        f.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: root.AVExpansionFx.texture(THREE, f.key, f.kind, 0) || spriteTex(META.frames[f.key] ? f.key : 'fx_star'), transparent: true, depthWrite: false, depthTest: f.kind !== 'rise', opacity: 0 }));
      }
      f.mesh.visible = false; this.scene.add(f.mesh); this.fx.push(f);
    }

    // ------------------------------------------------------------ per-frame
    pause(covered, owner) {
      R.pauseArena(this, covered, owner);
      if (!this._dead && !this.covers.size && this.resizePending) {
        this.resizePending = false;
        this.resize();
      }
    }
    loop() {
      if (this._dead || this.covers?.size) return;
      const now = clock();
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      try { this.frame(now, dt); } catch (e) { console.error(e); }
      this._raf = requestAnimationFrame(() => this.loop());
    }
    frame(now, dt) {
      const t = now - this.t0;
      // time stop: every camera move (shots, orbits, shake) freezes while a TIME attack plays
      const timeStopped = this.camHold && now >= this.camHold.from && now < this.camHold.until;
      if (!timeStopped) this.direct(now);
      // camera pose + shake
      const cam = this.camera, p = this.pose;
      cam.position.copy(p.pos).lerp(p.look, 1 - (p.pullback || this.portraitPullback));
      if (!timeStopped && !REDUCED() && this.shakeAt && now >= this.shakeAt && now < this.shakeAt + 320) { const a = 0.12 * (1 - (now - this.shakeAt) / 320); cam.position.add(V3((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a)); }
      cam.fov = p.fov * (this.fovBoost || 1); cam.updateProjectionMatrix();
      cam.lookAt(p.look);
      // fighters
      for (const x of this.units.values()) { this.updateUnit(x, now, t); this.updatePet(x, now); }
      // decorations between the camera and the action fade out
      if (this.decos) for (const s of this.decos) { const dd = s.position.distanceTo(cam.position); s.material.opacity = clamp((dd - 4) / 4, 0.08, 1); }
      // floating rocks + particles
      if (this.floaters) for (const f of this.floaters) { const dy = Math.sin(t / 1400 + f.ph) * 0.35; f.a.position.y = f.y + dy; f.b.position.y = f.y + dy + (f.b.geometry.parameters.radiusTop * 1.1 + 0.2); }
      if (this.waterTex) this.waterTex.offset.x = (t / 4500) % 1;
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
        if (!alive && f.mesh) {
          this.scene.remove(f.mesh);
          if (f.pooled && this.spritePool.length < 240) this.spritePool.push(f.mesh);
          else { f.mesh.material.dispose(); if (f.tex) f.tex.dispose(); if (f.kind === 'pillar' || f.disposeGeo) f.mesh.geometry.dispose(); }
        }
        return alive;
      });
      for (const f of this.fx) this.updateFx(f, now);
      if (this.decos) for (const s of this.decos) { const dd = s.position.distanceTo(cam.position); s.material.opacity = clamp((dd - 4) / 4, 0.08, 1); }
      this.placeLook?.(cam); this.location?.look(cam, p.look, now, dt); this.sky?.tick(now, dt, cam); this.renderer.render(this.scene, cam);
      this.drawOverlay(now);
      this.o.onFrame?.(true);
    }
    /** A fighter's summon, standing beside them from its first call to the end of the battle.
     *  Driven by the engine's `summon` anim only. Godot: a Sprite3D child of the fighter, shown on the first summon signal. */
    summonPet(uid, t0) {
      const x = this.U(uid); if (!x) return null;
      if (!x.pet) {
        const D = root.AVData, L = D && D.SUMMON_LOOKS;
        const key = (this.o.summonSpriteFor && this.o.summonSpriteFor(x.u)) || (L && L.fallback) || 'fx_star';
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(key), alphaTest: 0.5, transparent: true }));
        spr.center.set(0.5, 0);
        const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.position.y = 0.02;
        this.scene.add(sh, spr);
        // a step behind the fighter (away from the foes) and to the outside of the line
        const foes = [...this.units.values()].filter(o => o.u.side !== x.u.side);
        const centre = foes.reduce((acc, o) => acc.add(o.home), V3(0, 0, 0)).multiplyScalar(1 / Math.max(1, foes.length));
        const d = centre.clone().sub(x.home).setY(0).normalize(), side = V3(-d.z, 0, d.x);
        const out = x.home.z > 0.1 ? 1 : x.home.z < -0.1 ? -1 : 1;
        const size = x.size * ((L && L.scale) || 0.62) * (root.AVRosterPetScale?.(key) || 1);
        const at = x.home.clone().add(side.multiplyScalar(out * x.size * 0.5)).add(d.clone().multiplyScalar(-x.size * 0.45));
        x.pet = { spr, sh, key, size, at, face: centre, t0, act: 0 };
      }
      return x.pet;
    }
    petChest(P) { return P.spr.position.clone().add(V3(0, P.size * 0.55, 0)); }
    updatePet(x, now) {
      const P = x.pet; if (!P) return;
      const pop = clamp((now - P.t0) / 380, 0, 1);
      if (pop <= 0) { P.spr.visible = P.sh.visible = false; return; }
      // leaves when its fighter is KO'd and follows their fade; bobs while idle and hops forward when it attacks
      const alpha = x.spr.visible && !R.shownVitals(this, x.u, now).dead ? x.spr.material.opacity : 0, a = now - P.act, hop = a > 0 && a < 420 ? Math.sin(Math.PI * a / 420) : 0;
      const toward = P.face.clone().sub(P.at).setY(0).normalize();
      P.spr.position.copy(P.at).addScaledVector(toward, hop * 0.5).add(V3(0, (REDUCED() ? 0 : 0.06 * Math.sin(now / 280)) + hop * 0.35, 0));
      const grow = pop < 1 ? 1 + 0.25 * Math.sin(Math.PI * pop) : 1, s = P.size * pop * grow;
      // face the foes the way fighters do: a direction frame when the sprite has one, else a mirrored copy
      const faceLeft = P.face.clone().project(this.camera).x < P.spr.position.clone().project(this.camera).x;
      const SA = root.AVSpriteAnim, attacking = hop > 0;
      const fk = SA ? SA.frame(P.key, attacking ? 'attack' : 'idle', attacking ? a : now, faceLeft ? 'left' : 'right', attacking) : P.key;
      const mode = faceLeft && fk === P.key ? 'f' : '';
      if (fk !== P.frameKey || mode !== P.mode) { P.spr.material.map = spriteTex(fk, mode); P.spr.material.needsUpdate = true; P.frameKey = fk; P.mode = mode; }
      P.spr.scale.set(s, s, 1);
      P.spr.material.opacity = alpha; P.spr.visible = alpha > 0.02;
      P.sh.position.set(P.spr.position.x, 0.02, P.spr.position.z); P.sh.scale.setScalar(P.size / 1.75 * pop); P.sh.visible = P.spr.visible;
    }
    updateUnit(x, now, t) {
      const u = x.u, m = this.motion.get(u.uid);
      const protection = R.shownVitals(this, u, now);
      const { dead } = protection;
      let off = V3(0, 0, 0), flash = false, alpha = dead ? 0 : 1, lift = 0, spin = 0, turn = false, squash = null, tint = null, tilt = 0, still = false;
      if (m && now >= m.t0) {
        const k = Math.min(1, (now - m.t0) / m.dur);
        if (k >= 1 && m.kind !== 'ko') this.motion.delete(u.uid);
        const tgt = m.to && this.U(m.to) ? this.U(m.to).home : null;
        if ((m.kind === 'dash' || m.kind === 'cast') && tgt) {
          const mv = moveOffset(m.kind, moveStyleOf(x, m.style), k, tgt.clone().sub(x.home));
          off = mv.off; lift = mv.lift; spin = mv.spin; turn = mv.turn && !(m.style && m.style.spins && m.style.move === 'whirl'); if (mv.alpha < 1) alpha = Math.min(alpha, mv.alpha);
          // shots into the sky (volleys, arrow rain, meteor calls): lean back and aim the weapon upward from the
          // draw to just after the release, easing in and out (pivots on the waist like a spin)
          const up = m.style && m.style.aimUp && aimUpAmount(k, m.style.release);
          if (up) spin = 0.55 * up;
          // spins turn about the waist, not the feet
          if (spin) lift += x.size * 0.45;
        }
        else if (m.kind === 'freeze') { tint = '#8fd8ff'; still = true; flash = k < 0.08; }
        else if (m.kind === 'jolt') {
          off = V3((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.12);
          tint = !REDUCED() && Math.floor(now / 50) % 2 ? '#fff27a' : null; flash = !REDUCED() && Math.floor(now / 70) % 3 === 0;
        }
        else if (m.kind === 'launch') {
          // knocked into the air (an uppercut, a gust) with a tumble, and back down
          lift = k < 0.85 ? 1.7 * Math.sin(Math.PI * k / 0.85) : 0; spin = k < 0.85 ? -Math.PI * 2 * (k / 0.85) : 0; flash = k < 0.1;
          if (spin) lift += x.size * 0.45;
        }
        else if (m.kind === 'slide') {
          const away = x.home.clone().sub(this.teamCenter(u.side === 'party' ? 'enemy' : 'party')).setY(0).normalize();
          off = away.multiplyScalar(k < 0.25 ? 1.2 * k / 0.25 : k < 0.7 ? 1.2 : 1.2 * (1 - (k - 0.7) / 0.3)); flash = k < 0.15;
        }
        else if (m.kind === 'levitate') {
          // lifted into the air, held there wobbling, then slammed back down
          lift = k < 0.2 ? k / 0.2 : k < 0.78 ? 1 + 0.08 * Math.sin(now / 90) : Math.max(0, 1 - (k - 0.78) / 0.08);
          tint = '#ffb0ee'; if (k > 0.86) squash = [1 + 0.4 * (1 - (k - 0.86) / 0.14), 1 - 0.45 * (1 - (k - 0.86) / 0.14)];
        }
        else if (m.kind === 'slow') { tint = '#b8b8d8'; still = true; off = V3(0.03 * Math.sin(now / 160), 0, 0); }
        else if (m.kind === 'whiteout') flash = k < (REDUCED() ? 0.25 : 0.6);
        else if (m.kind === 'dim') { const c = k < 0.7 ? 0.32 : 0.32 + (k - 0.7) / 0.3 * 0.68, v = Math.round(c * 255).toString(16).padStart(2, '0'); tint = `#${v}${v}${Math.min(255, Math.round(c * 290)).toString(16).padStart(2, '0')}`; }
        else if (m.kind === 'slump') { tilt = (u.side === 'party' ? 1 : -1) * 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.15)); still = true; tint = '#c8d0ff'; }
        else if (m.kind === 'flatten') {
          // crushed by gravity: squashed flat onto the ground, held, then sprung back up with a wobble
          const sy = k < 0.12 ? 1 - 0.88 * (k / 0.12) : k < 0.55 ? 0.12 : 1 - 0.88 * Math.exp(-6 * (k - 0.55) / 0.45) * Math.cos(9 * (k - 0.55) / 0.45);
          squash = [1 + (1 - sy) * 0.7, sy]; flash = k < 0.1;
        }
        else if (m.kind === 'hit') { const away = x.home.clone().sub(this.teamCenter(u.side === 'party' ? 'enemy' : 'party')).setY(0).normalize(); off = away.multiplyScalar(0.35 * Math.sin(Math.PI * k)); off.x += (Math.random() - 0.5) * 0.06; flash = k < 0.45; }
        else if (m.kind === 'dodge') { const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party'); const d = foe.clone().sub(x.home).setY(0).normalize(); off = V3(-d.z, 0, d.x).multiplyScalar(1.2 * Math.sin(Math.PI * k)); lift = 0.22 * Math.sin(Math.PI * k); }
        else if (m.kind === 'guard') { const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party'); off = foe.clone().sub(x.home).setY(0).normalize().multiplyScalar(-0.16 * Math.sin(Math.PI * k)); lift = 0.12 * Math.sin(Math.PI * k); }
        else if (m.kind === 'resist') { off = V3(0, 0, 0.12 * Math.sin(Math.PI * k)); flash = k < 0.2; }
        else if (m.kind === 'shake') off = V3((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15);
        else if (m.kind === 'ko') {
          const ko = m.ko;
          if (ko === 'shatter') { tint = '#8fd8ff'; still = true; alpha = k < 0.28 ? 1 : 0; flash = k > 0.2 && k < 0.28; }
          else if (ko === 'ash') { const c = Math.max(0.06, 1 - k * 1.7); tint = new THREE.Color(c, c * 0.62, c * 0.5); still = true; alpha = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5; if (k > 0.5) squash = [1 + (k - 0.5) * 0.4, 1 - (k - 0.5) * 1.2]; }
          else if (ko === 'dissolve') { tint = '#7bd148'; still = true; squash = [1 + k * 0.9, Math.max(0.05, 1 - k)]; alpha = k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2; }
          else if (ko === 'fry') { flash = k < 0.5 && Math.floor(now / 60) % 2 === 0 && !REDUCED(); if (k < 0.5) off = V3((Math.random() - 0.5) * 0.1, 0, (Math.random() - 0.5) * 0.1); alpha = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5; lift = -Math.max(0, k - 0.5) * 0.5; }
          else if (ko === 'ascend') { tint = '#fff6c8'; lift = k * 2.2; alpha = 1 - k; flash = k < 0.25; }
          else if (ko === 'smoke') { tint = '#2a2238'; still = true; alpha = 1 - k; }
          else if (ko === 'crush') { const c = Math.min(1, k * 4); squash = [1 + 0.7 * c, Math.max(0.1, 1 - 0.9 * c)]; alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; }
          else if (ko === 'blown') { const away = x.home.clone().sub(this.teamCenter(u.side === 'party' ? 'enemy' : 'party')).setY(0).normalize(); off = away.multiplyScalar(k * 4); spin = k * Math.PI * 3; lift = x.size * 0.45 + k * 1.2; alpha = 1 - k; }
          else { alpha = 1 - k; lift = -k * 0.3; flash = k < 0.2; }
        }
      }
      this.syncStatus(x, now, dead);
      const bob = dead || still ? 0 : Math.sin(t / 380 + u.uid.length) * 0.03;
      x.g.position.set(x.home.x + off.x, lift + bob, x.home.z + off.z);
      x.g.visible = alpha > 0.01;
      x.sh.position.y = 0.02 - lift - bob; x.sh.material.opacity = clamp(1 - lift, 0.3, 1) * alpha;
      // face the opponents on screen: flip when their side is to the left in view
      const foe = this.teamCenter(u.side === 'party' ? 'enemy' : 'party');
      const a = x.home.clone().project(this.camera), b = foe.clone().project(this.camera);
      // turned around while behind the target (time warp) or whipping round in a spin
      const flip = (b.x < a.x) !== turn;
      const active = m && now >= m.t0 && now < m.t0 + m.dur;
      const state = active && ['dash', 'cast'].includes(m.kind) ? 'attack' : active && m.kind === 'hit' ? 'hurt' : active && m.kind === 'guard' ? 'pose' : 'idle';
      const lpcId = root.AVLpc && root.AVLpc.resolve(x.key);
      if (lpcId) {
        // LPC class sprites: the weapon's own swing plays once across the attack motion, casts play the cast clip,
        // KO plays the fall; facing uses the sheet's left/right rows instead of mirroring.
        // A ranged attack plays the weapon's own firing clip (the bow's draw-and-release, a thrown dagger's
        // swing); only real spellcasting falls back to the cast clip.
        const styleClip = m && m.style ? m.style.clip : null;
        let clip = m && m.kind === 'ko' ? 'ko' : active && m.kind === 'dash' ? (styleClip || 'attack') : active && m.kind === 'cast' ? (styleClip || 'cast') : 'idle';
        let progress = m && (active || m.kind === 'ko') ? clamp((now - m.t0) / m.dur, 0, 1) : 0;
        // element reactions hold the start of the hurt fall: crushed, frozen, launched, lifted, slumped, slowed
        if (active && m.kind === 'flatten') { clip = 'ko'; progress = Math.min(0.5, progress * 2); }
        else if (active && ['freeze', 'launch', 'levitate', 'slide', 'jolt'].includes(m.kind)) { clip = 'ko'; progress = m.kind === 'freeze' ? 0.15 : Math.min(0.3, progress * 2); }
        else if (active && m.kind === 'slow') { clip = 'ko'; progress = progress * 0.35; }
        else if (active && m.kind === 'slump') { clip = 'ko'; progress = Math.min(0.45, progress * 1.2); }
        // the held weapon is in flight (thrown and recalled): LPC weapons have no spellcast frames, so the sheet's cast
        // clip is the same fighter with empty hands. Reach out after the throw, hold, and catch it as it returns.
        // Godot: swap to the unarmed SpriteFrames animation (or hide the weapon layer) between the throw and catch signals.
        const eh = x.emptyHand, emptyHanded = eh && now >= eh.from && now < eh.to && ['idle', 'attack', 'cast', 'move'].includes(clip) && root.AVLpc.sheet(lpcId).clips.cast;
        if (eh && now >= eh.to) x.emptyHand = null;
        // a drawn pistol: the weapon is put away and the fighter aims from empty hands (AVAttackStyle.gunPose)
        // Godot: play the 'aim' SpriteFrames (or hide the weapon layer) between the gun's draw and holster signals.
        const hs = x.holster;
        if (hs && now >= hs.to) x.holster = null;
        const aim = !emptyHanded && hs && now >= hs.from && now < hs.to && ['idle', 'attack', 'cast', 'move'].includes(clip)
          ? root.AVAttackStyle.gunPose(root.AVLpc.sheet(lpcId), hs.guns, (now - hs.from) / (hs.to - hs.from), lpcId) : null;
        if (emptyHanded) { clip = 'cast'; progress = Math.min(0.999, 0.45 + 0.55 * clamp((now - eh.from) / (eh.to - eh.from), 0, 1)); }
        else if (aim) { clip = aim.clip; progress = aim.progress; }
        // each style walks in on the move clip and lands its swing in its own window of the motion
        else if (clip === 'attack' || clip === 'cast') {
          const win = SWING_WINDOW[moveStyleOf(x, m && m.style)];
          if (win && progress < win[0] && m.kind === 'dash' && root.AVLpc.sheet(lpcId).clips.move) clip = 'move';
          else if (win) progress = clamp((progress - win[0]) / (win[1] - win[0]), 0, 1);
          // a flurry replays the swing once per strike (Fighter combos, rapier flurries, claw swipes)
          const hits = m && m.style && m.style.swings;
          if (hits > 1 && clip !== 'move' && progress > 0) progress = progress >= 1 ? 0.999 : (progress * hits) % 1;
        }
        const fr = root.AVLpc.frame(lpcId, clip, flip ? 'left' : 'right', progress, t), fk = fr.key + (flash ? '|w' : '');
        if (fk !== x.frameKey) {
          const c = root.AVLpc.canvas(fr, flash);
          if (c) {
            x.spr.material.map = this.lpcTex(c); x.frameKey = fk; x.mode = '';
            // scale so the character (not the padded frame) is as tall as an atlas sprite; pivot on the feet
            const k = x.size * fr.f / root.AVLpc.BODY_PX;
            x.spr.scale.set(k, k, 1); x.spr.center.set(0.5, (fr.f - fr.feet) / fr.f);
            x.baseScale = k; x.feetCY = (fr.f - fr.feet) / fr.f;
          }
        }
      } else {
        // One-shot clips (attack, hurt) play from the start of the move instead of the global clock.
        const frameKey = root.AVSpriteAnim.frame(x.key, state, state === 'attack' || state === 'hurt' ? now - m.t0 : t, flip ? 'left' : 'right', state === 'attack' || state === 'hurt');
        const mode = (flip && frameKey === x.key ? 'f' : '') + (flash ? 'w' : '');
        if (mode !== x.mode || frameKey !== x.frameKey) { x.spr.material.map = spriteTex(frameKey, mode); x.mode = mode; x.frameKey = frameKey; }
      }
      // squash (gravity) and spin (somersaults pivot on the waist) on top of the sprite's own scale and pivot
      const bs = x.baseScale || x.size;
      x.spr.scale.set(bs * (squash ? squash[0] : 1), bs * (squash ? squash[1] : 1), 1);
      x.spr.center.y = (x.feetCY || 0) + (spin ? x.size * 0.45 / bs : 0);
      x.spr.material.rotation = spin ? (flip ? -spin : spin) : tilt;
      x.spr.material.color.set(tint || '#ffffff');
      const camD = this.camera.position.distanceTo(x.g.position.clone().setY(x.size * 0.5));
      const crowd = this.shot && this.shot.uid === u.uid ? 1 : clamp((camD - 2.2) / 2.2, 0.12, 1);
      x.spr.material.opacity = alpha * (dead ? 0.5 : 1) * crowd;
      // selection rings: gold = current turn, cyan pulse = valid target
      const cur = this.B.current === u.uid && !this.B.over, tg = this.targetable.has(u.uid);
      x.ring.material.color.set(tg ? 0x3be8ff : 0xffcf4a);
      x.ring.material.opacity = tg ? 0.55 + 0.45 * Math.sin(now / 120) : cur ? 0.7 + 0.3 * Math.sin(now / 160) : 0;
      const forward = foe.clone().sub(x.g.position).setY(0).normalize();
      root.AVDefenseFx.update(x.defenses, { barrier: protection.barrier, shield: protection.shield, parry: protection.parry, siphon: u.siphon, dead, fade: crowd < 0.35 ? 0 : crowd }, t, forward);
      root.AVDefenseFx.flashBarrier(x.defenses, x.barrierHit && now >= x.barrierHit ? 1 - (now - x.barrierHit) / 450 : 0);
      const status = root.AVStatus.list(u);
      const buffed = status.some(s => s.tone === 'buff' && !['shield', 'barrier', 'parry'].includes(s.id));
      const debuffed = status.some(s => s.tone === 'debuff' && s.id !== 'frozen');
      const sv = x.statusVisuals;
      sv.buff.visible = !dead && buffed;
      sv.debuff.visible = !dead && debuffed;
      sv.ice.visible = !dead && !!u.frozen;
      if (sv.buff.visible) { sv.buff.material.opacity = 0.35 + 0.18 * Math.sin(t / 310); sv.buff.rotation.y = t / 1600; }
      if (sv.debuff.visible) { sv.debuff.material.opacity = 0.42 + 0.16 * Math.sin(t / 230); sv.debuff.rotation.y = -t / 1300; }
      if (sv.ice.visible) { sv.ice.rotation.y = t / 1800; sv.ice.material.opacity = 0.22 + 0.08 * Math.sin(t / 260); }
    }
    updateFx(f, now) {
      if (f.kind === 'flash') return;
      const m = f.mesh;
      if (now < f.t0) { m.visible = false; return; }
      if (f.kind === 'sheet') return this.updateSheet(f, now);
      m.visible = true;
      const k = (now - f.t0) / f.dur;
      if (f.step) { f.step(f, Math.min(1, k), now); return; }
      if ((f.kind === 'proj' || f.kind === 'burst') && !f.weapon) {
        const frame = root.AVExpansionFx.texture(THREE, f.key, f.kind, now - f.t0);
        if (frame && m.material.map !== frame) m.material.map = frame;
      }
      if (f.kind === 'prop') {
        // drawn in ~160ms, held on the target, kicked up by each shot, then put away over the last 15%
        const hand = this.handPos(f.at, f.to, f.hand ? 'aim2' : 'aim');
        const kick = Math.max(0, ...(f.fires || [f.fire]).map(t => { const since = now - t; return since >= 0 && since < 200 ? Math.sin(Math.PI * since / 200) : 0; }));
        const sa = hand.clone().project(this.camera), sb = this.chest(f.to).project(this.camera);
        let rot = Math.atan2(sb.y - sa.y, (sb.x - sa.x) * this.camera.aspect), flip = false;
        if (Math.abs(rot) > Math.PI / 2) { flip = true; rot = rot > 0 ? rot - Math.PI : rot + Math.PI; }
        // the arm is drawn level, so the pistol only tips toward a foe up or down the screen
        rot = clamp(rot, -0.22, 0.22);
        m.material.rotation = rot + (flip ? -1 : 1) * 0.55 * kick;
        const s = f.size * Math.min(1, (now - f.t0) / 160);
        m.scale.set(flip ? -s : s, s, 1);
        m.position.copy(hand);
        m.material.opacity = 1 - Math.max(0, (k - 0.85) / 0.15);
      } else if (f.kind === 'imbue') {
        // the element burning along the weapon; through a spin it whirls round the fighter with the blade
        const am = this.motion.get(f.at), mv = am && am.style && am.style.move, x = this.U(f.at);
        if (x && (mv === 'whirl' || mv === 'leapspin')) {
          const ang = now / 55, c = x.g.position.clone().add(V3(0, x.size * 0.5, 0));
          m.position.copy(c).add(V3(Math.cos(ang) * x.size * 0.42, Math.sin(ang * 0.5) * 0.1, Math.sin(ang) * x.size * 0.42));
        } else m.position.copy(this.handPos(f.at, f.to, 'blade'));
        const s = f.size * (0.8 + 0.25 * Math.sin(now / 45));
        m.scale.set(s, s, 1); m.material.rotation = now / 140;
        m.material.opacity = Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.85) / 0.15));
        if (x) m.visible = x.g.visible;
      } else if (f.kind === 'flare') {
        m.position.copy(this.handPos(f.at, f.to, f.anchor));
        const s = f.size * (0.35 + 0.85 * Math.sin(Math.PI * Math.min(1, k)));
        m.scale.set(s, s, 1); m.material.rotation = k * 2.5; m.material.opacity = Math.sin(Math.PI * Math.min(1, k));
      } else if (f.kind === 'proj' && f.weapon) {
        const W = f.weapon, a = this.handPos(f.from, f.to, f.anchor || 'hand'); let b = this.chest(f.to);
        if (f.miss) { const d0 = b.clone().sub(a).setY(0).normalize(); b = b.add(d0.multiplyScalar(2.4)); if (!W.returns) b.y = 0.12; }
        // out on the first half when it comes back, otherwise straight through
        const path = W.returns ? (k < 0.5 ? k * 2 : (1 - k) * 2) : k;
        m.position.copy(a.clone().lerp(b, path)).add(V3(0, Math.sin(Math.PI * path) * 1.2 * W.arc, 0));
        // a dagger fan spreads sideways; a wind boomerang loops a figure eight on its way
        const lateral = (f.spread || 0) * Math.sin(Math.PI * path) + (f.figure8 ? Math.sin(Math.PI * 2 * path) * 1.1 * (f.mirror ? -1 : 1) : 0);
        if (lateral) { const d = b.clone().sub(a).setY(0).normalize(); m.position.add(V3(-d.z * lateral, 0, d.x * lateral)); }
        const sa = this.handPos(f.from, f.to, f.anchor || 'hand').project(this.camera), sb = this.chest(f.to).project(this.camera);
        const along = Math.atan2(sb.y - sa.y, sb.x - sa.x) + (W.returns && k >= 0.5 ? Math.PI : 0);
        // spinning weapons tumble along their path; arrows and bullets point where they fly
        m.material.rotation = W.spin ? along + k * W.spin : along;
        m.scale.set(f.size, f.size, 1);
        m.material.opacity = W.returns ? 1 : 1 - Math.max(0, k - 0.9) * 10;
      } else if (f.kind === 'proj') {
        const a = f.origin ? f.origin() : this.chest(f.from), b = this.chest(f.to);
        m.position.copy(a.lerp(b, k)).add(V3(0, Math.sin(Math.PI * k) * 1.2, 0));
        const shot = f.key === 'fx_RANGED' || f.key === 'fx_GUN';
        if (shot) { const sa = this.chest(f.from).project(this.camera), sb = this.chest(f.to).project(this.camera); m.material.rotation = Math.atan2(sb.y - sa.y, sb.x - sa.x); }
        m.scale.set(f.size, shot ? f.size * 0.5 : f.size, 1); m.material.opacity = 1;
      } else if (f.kind === 'burst') {
        m.position.copy(this.chest(f.at)); const s = f.size * (0.6 + 0.7 * Math.sin(Math.PI * Math.min(1, k * 1.3))); m.scale.set(s, s, 1); m.material.opacity = 1 - k * k;
      } else if (f.kind === 'rise') {
        const x = this.U(f.at); m.position.copy(x.g.position).add(V3(0, x.size + 0.3 + k * 0.9, 0)); m.scale.set(f.size, f.size, 1); m.material.opacity = 1 - k;
      } else if (f.kind === 'hold') {
        const x = this.U(f.at); m.position.copy(this.chest(f.at)).add(V3(0, 0, 0)); m.scale.set(f.size, f.size, 1); m.material.opacity = 1 - k * k; m.position.y += x.size * 0.1;
      } else if (f.kind === 'ring') {
        const x = this.U(f.at); m.position.copy(x.home).setY(0.06); m.scale.setScalar(0.8 + k * 3.5); m.material.opacity = 0.9 * (1 - k);
      } else if (f.kind === 'pillar') {
        const x = this.U(f.at); m.position.copy(x.home).setY(3.5); if (f.offset) m.position.add(f.offset); m.material.opacity = 0.4 * Math.sin(Math.PI * k); m.scale.set(1 + k * 0.3, 1, 1 + k * 0.3);
      }
    }
    updateSheet(f, now) {
      const m = f.mesh, M = f.M;
      if (!f.ready) { if (f.img.complete && f.img.naturalWidth) { f.tex.needsUpdate = true; f.ready = true; } else { m.visible = false; return; } }
      const el = now - f.t0;
      let i = Math.floor(el / 1000 * M.fps); i = f.loop ? i % M.n : Math.min(M.n - 1, i);
      const rows = Math.ceil(M.n / M.cols), cx = i % M.cols, cy = Math.floor(i / M.cols);
      // screen direction attacker -> target: projectiles/muzzles rotate to it, side-on effects mirror to it
      let flip = false, rot = 0;
      if (f.from && f.to && this.U(f.from) && this.U(f.to)) {
        const a = this.chest(f.from).project(this.camera), b = this.chest(f.to).project(this.camera);
        const dx = (b.x - a.x) * this.camera.aspect, dy = b.y - a.y;
        if (f.mode === 'travel' || f.mode === 'cast') { rot = Math.atan2(dy, dx); if (Math.abs(rot) > Math.PI / 2) { flip = true; rot = rot > 0 ? rot - Math.PI : rot + Math.PI; } }
        else flip = dx < 0;
      } else if (f.from && this.U(f.at) && this.U(f.from)) {
        flip = this.chest(f.at).project(this.camera).x < this.chest(f.from).project(this.camera).x;
      }
      f.tex.repeat.set((flip ? -1 : 1) / M.cols, 1 / rows);
      f.tex.offset.set((cx + (flip ? 1 : 0)) / M.cols, 1 - (cy + 1) / rows);
      m.center.set(flip ? 1 - M.px / M.fw : M.px / M.fw, 1 - M.py / M.fh);
      m.material.rotation = rot;
      if (f.mode === 'travel') {
        const k = clamp(el / f.dur, 0, 1);
        // a summoner's familiar fires from beside them
        m.position.copy((f.origin ? f.origin() : this.chest(f.from)).lerp(this.chest(f.to), k));
      } else if (f.mode === 'cast') {
        const a = this.chest(f.from), b = this.chest(f.to);
        m.position.copy(a.addScaledVector(b.sub(a).normalize(), 0.45));
      } else {
        const x = this.U(f.at); if (!x) { m.visible = false; return; }
        if (f.mode === 'status') m.position.copy(x.g.position).add(V3(0, x.size * f.y, 0));
        else if (f.ground) m.position.copy(x.g.position).setY(0.02);
        else m.position.copy(this.chest(f.at));
      }
      m.material.opacity = 1;
      m.visible = true;
    }
    // names, bars, status icons and damage numbers drawn crisp at screen resolution
    /** The engagement emblem to draw beside a foe's name: a cached image per band, or null while it loads.
     *  // Godot: a TextureRect beside the name Label, picked from the same band key. */
    engagementMark(u) {
      const info = root.AVEngine.engagementAgainst(this.B, u), EM = root.AVEmblems;
      if (!info || !EM) return null;
      const cache = this.engagementImgs || (this.engagementImgs = {});
      let img = cache[info.key];
      if (!img) { img = cache[info.key] = new Image(); img.src = EM.url('engagement', info.key, 64); }
      return img.complete && img.naturalWidth ? img : null;
    }
    drawOverlay(now) {
      const g = this.og, d = this.dpr, W = this.ov.width, H = this.ov.height;
      g.clearRect(0, 0, W, H);
      const toScreen = v => { const p = v.clone().project(this.camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
      g.textAlign = 'center';
      for (const x of this.units.values()) {
        const u = x.u, vitals = R.shownVitals(this, u, now); if (vitals.dead || !x.g.visible) continue; // quietUid: the HUD's bubbles show this fighter's name and bars
        const [sx, sy, z] = toScreen(x.g.position.clone().add(V3(0, x.size + 0.05, 0)));
        if (z > 1 || sx < -50 || sx > W + 50) continue;
        const count = root.AVEngine.digivolutionCountdown(this.B, u);
        if (count) {
          const y = Math.max(12 * d, sy - (u.uid === this.quietUid ? 9 : 25) * d);
          g.fillStyle = '#2a0f4a';
          g.fillRect(sx - 17 * d, y - 10 * d, 34 * d, 15 * d);
          g.font = `800 ${Math.round(11 * d)}px system-ui, sans-serif`;
          g.fillStyle = '#ffe066';
          g.fillText(`⚡ ${count}`, sx, y + d);
        }
        if (u.uid === this.quietUid) continue;
        const bw = (u.isBoss ? 64 : 46) * d, bh = 4 * d;
        g.font = `800 ${Math.round(10 * d)}px Inter, system-ui, sans-serif`;
        // A foe's name is bright red, with the party's engagement against it (emblem) on its left.
        const foe = u.side !== 'party', nameW = foe ? g.measureText(u.name).width : 0, mark = foe ? this.engagementMark(u) : null, ms = 15 * d;
        const nx = mark ? sx + (ms + 2 * d) / 2 : sx;
        g.lineWidth = 3 * d; g.strokeStyle = foe ? 'rgba(20,0,6,.92)' : 'rgba(0,0,0,.8)'; g.strokeText(u.name, nx, sy - 9 * d);
        g.fillStyle = foe ? '#ff3344' : '#ffffff'; g.fillText(u.name, nx, sy - 9 * d);
        if (mark) g.drawImage(mark, nx - nameW / 2 - ms - 2 * d, sy - 9 * d - ms * 0.84, ms, ms * 120 / 112);
        g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(sx - bw / 2 - d, sy - 6 * d, bw + 2 * d, bh + 4 * d);
        const hp = clamp(vitals.hp / vitals.maxHp, 0, 1);
        g.fillStyle = hp < 0.3 ? '#ff4d4d' : '#38d47a'; g.fillRect(sx - bw / 2, sy - 5 * d, bw * hp, bh);
        g.fillStyle = '#3d9bff'; g.fillRect(sx - bw / 2, sy - 5 * d + bh + d, bw * clamp(u.stamina / 100, 0, 1), d * 1.5);
        const status = root.AVStatus.list(u);
        const visible = status.filter(s => s.tone === 'debuff' || s.id === 'strategy').slice(0, 3);
        if (visible.length) {
          g.font = `800 ${Math.round(10 * d)}px Inter, system-ui, sans-serif`;
          g.lineWidth = 3 * d; g.strokeStyle = 'rgba(0,0,0,.9)';
          const label = visible.map(s => s.id === 'strategy' ? `${s.icon}${s.value}/${root.AVData.TACTICIAN_STRATEGY.max}` : s.icon).join('  ');
          g.strokeText(label, sx, sy - 23 * d); g.fillStyle = '#fff3dc'; g.fillText(label, sx, sy - 23 * d);
        }
      }
      this.pops = this.pops.filter(p => now < p.t0 + p.dur);
      for (const p of this.pops) {
        if (now < p.t0) continue;
        const x = this.U(p.uid); if (!x) continue;
        const k = (now - p.t0) / p.dur;
        const [sx, sy] = toScreen(x.g.position.clone().add(V3(0, x.size * 0.75, 0)));
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.55 : 1;
        g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        g.font = `900 ${Math.round((p.big ? 26 : p.small ? 16 : 19) * pop * d)}px Inter, system-ui, sans-serif`;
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
      // an Ultimate (or a Ranger's careful draw) tints the screen edges with its colour
      const v = this.vignette;
      if (v && now >= v.from && now < v.until && !REDUCED()) {
        const k = (now - v.from) / (v.until - v.from), a = (v.soft ? 0.2 : 0.42) * Math.sin(Math.PI * Math.min(1, k));
        const c = col(v.color), rgba = alpha => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${alpha})`;
        const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
        gr.addColorStop(0, rgba(0)); gr.addColorStop(1, rgba(a)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      // a Swordsman's critical: slash lines across the whole screen
      this.slashes = this.slashes.filter(sl => now < sl.t0 + sl.dur);
      for (const sl of this.slashes) {
        if (now < sl.t0) continue;
        const k = (now - sl.t0) / sl.dur; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#ffffff'; g.lineCap = 'round';
        [[0.1, 0.25, 0.9, 0.6], [0.05, 0.6, 0.95, 0.3], [0.2, 0.85, 0.8, 0.15]].forEach(([x0, y0, x1, y1], i) => {
          const p = Math.min(1, k * 3 - i * 0.25); if (p <= 0) return;
          g.lineWidth = (6 - i * 1.5) * d; g.beginPath(); g.moveTo(x0 * W, y0 * H); g.lineTo((x0 + (x1 - x0) * p) * W, (y0 + (y1 - y0) * p) * H); g.stroke();
        });
        g.restore();
      }
      // letterbox bars during cinematic close-ups
      const cine = this.shot && ['behind', 'projectile', 'defender-pov', 'attacker-pov'].includes(this.shot.name);
      this.bars = lerp(this.bars || 0, cine ? 1 : 0, 0.12);
      if (this.bars > 0.01) { const bh = H * 0.06 * this.bars; g.fillStyle = '#000'; g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh); }
    }
    /** Dispose all active effect sprites and textures immediately (used when switching preview choices). */
    clearFx() {
      for (const f of this.fx || []) {
        if (!f.mesh) continue;
        this.scene?.remove(f.mesh);
        if (f.pooled && this.spritePool && this.spritePool.length < 240) this.spritePool.push(f.mesh);
        else { f.mesh.material?.dispose?.(); if (f.tex) f.tex.dispose(); if (f.kind === 'pillar' || f.disposeGeo) f.mesh.geometry?.dispose?.(); }
      }
      if (this.fx) this.fx.length = 0;
    }
    releaseResources() {
      this.clearFx();
      const resources = new Set();
      const collect = o => {
        if (o.isInstancedMesh) resources.add(o);
        resources.add(o.geometry);
        resources.add(o.shadow?.map);
        for (const material of [].concat(o.material || [], o.customDepthMaterial || [])) {
          resources.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
        }
      };
      this.scene?.traverse(collect);
      this.spritePool?.forEach(collect);
      for (const resource of resources) {
        resource?.dispose?.();
        if (resource?._ownedCanvas && resource.image && typeof resource.image.getContext === 'function') {
          resource.image.width = resource.image.height = 0;
        }
      }
      if (this._lpcTex) {
        for (const t of this._lpcTex.values()) if (!resources.has(t)) t.dispose();
        this._lpcTex.clear();
      }
      for (const texture of texCache.values()) {
        if (!resources.has(texture)) texture.dispose();
        if (sheetReady && texture.image && typeof texture.image.getContext === 'function') texture.image.width = texture.image.height = 0;
      }
      if (sheetReady) texCache.clear();
    }
    destroy() {
      this._dead = true; cancelAnimationFrame(this._raf);
      this.canvas.removeEventListener('click', this._click); this.canvas.removeEventListener('mousemove', this._move); this.canvas.removeEventListener('mouseleave', this._leave);
      root.removeEventListener('resize', this._resize); if (this._ro) this._ro.disconnect();
      this.canvas.removeEventListener('webglcontextlost', this._lost);
      this.canvas.removeEventListener('webglcontextrestored', this._restored);
      this.releaseResources();
      this.renderer.dispose(); if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss(); // dispose() alone keeps the context alive
      if (this.ov) { this.ov.remove(); this.ov.width = this.ov.height = 0; }
      this.canvas.width = this.canvas.height = 0;
      root.AVLpc?.trimCache?.(LOW_END ? 32 : 128);
    }
  }
  /** Run `plan` (a consume) with everything it schedules starting `ms` later. */
  Battle3D.after = (ms, plan) => { staged = ms; try { return plan(); } finally { staged = 0; } };
  Battle3D.supported = supported;
  R.Battle3D = Battle3D;
})(window);
