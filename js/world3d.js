/* ANIME VS+ Adventure — 3D town renderer (HD-2D style), three.js r149.
 * Draws the explorer's current area in real 3D: pixel-textured ground (cobblestone plazas, grass), timber-frame
 * buildings with pitched roofs and glowing windows, chunky 3D trees, lamp posts that are real point lights, a
 * fountain, and pixel-art characters/props as upright cut-outs that cast real shadows. A golden-hour sun casts
 * long shadows; a post pass adds tilt-shift depth of field, glow, warm grading and a vignette. The scene renders
 * at the Graphics preset's height (AVData.GRAPHICS: 720 / 480 / 330px) and scales up with nearest-neighbour for crisp pixels.
 * Game logic (movement, collision, NPCs, doors, shops) stays in Explorer — this only replaces its drawing.
 */
(function (root) {
  'use strict';
  const THREE = root.THREE, W = root.AVWorld;
  if (!THREE || !W) return;
  const META = root.AVSprites;
  const K = W.K;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
  const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const col = c => new THREE.Color(c);
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const PX = 16; // texture pixels per tile
  const CHUNK = 16;
  const isRoom = m => m.kind === 'interior' || !!m.roomStyle;
  const HEADING = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
  const CARDINAL = ['up', 'right', 'down', 'left'];
  const FLAT_PITCH = Math.PI * 0.3;
  const FLAT_HANDOFF_MS = 125;
  const FLAT_REVEAL_START = 0.64;

  // ------------------------------------------------------------------ look per biome (golden hour, frosty afternoon, neon night...)
  const LOOK = {
    outskirts: { grass: ['#6fae4b', '#62a142', '#7dbb55', '#57923a'], stone: ['#b8977a', '#a8866a', '#c6a688', '#9a7a60'], mortar: '#6a5444', dirt: ['#b98a5a', '#a87a4c', '#c69866'],
      sky: '#f2b27a', fog: '#e8a878', sun: '#ffcf9a', sunI: 0.9, hemiS: '#ffe2c4', hemiG: '#5a4a6a', hemiI: 0.5, lampI: 0.55, leaf: ['#5e8f3a', '#6fa043', '#4f7d31', '#82b04f'], trunk: '#6b4a2b', grade: [1.04, 0.98, 0.9], night: 0.35 },
    ember: { grass: ['#d9b46a', '#ccA45c', '#e6c37c', '#c0954f'], stone: ['#e2c08e', '#d4ae78', '#ecd0a2', '#c69e68'], mortar: '#9a7444', dirt: ['#c9945a', '#b8844c', '#d6a46a'],
      sky: '#ffb072', fog: '#f2b07a', sun: '#ffd8a0', sunI: 0.95, hemiS: '#ffe6c4', hemiG: '#7a4a3a', hemiI: 0.55, lampI: 0.4, leaf: ['#8aa040', '#9cb04a', '#78903a', '#aac058'], trunk: '#7a5030', grade: [1.08, 1.0, 0.88], night: 0.2 },
    frost: { grass: ['#eef6ff', '#e0ecf8', '#f8fcff', '#d4e4f2'], stone: ['#b9c4d2', '#a9b6c6', '#c9d2de', '#9daabb'], mortar: '#6f7f94', dirt: ['#c8d6e4', '#b8c8d8', '#d8e4f0'],
      sky: '#c9dcf2', fog: '#d6e4f4', sun: '#ffe8d0', sunI: 0.8, hemiS: '#dfeaff', hemiG: '#6a7a9a', hemiI: 0.55, lampI: 0.5, leaf: ['#e8f2fa', '#d4e4f2', '#f6fbff', '#c2d6ea'], trunk: '#5a4636', grade: [0.98, 1.0, 1.06], night: 0.25 },
    storm: { grass: ['#4f5568', '#474c5e', '#585e72', '#40455a'], stone: ['#6a6e84', '#5e6278', '#767a90', '#55596e'], mortar: '#2e3142', dirt: ['#3a3e50', '#33374a', '#424658'],
      sky: '#1a1638', fog: '#2a2448', sun: '#8a7cff', sunI: 0.45, hemiS: '#6a6ac8', hemiG: '#201a30', hemiI: 0.55, lampI: 2.2, leaf: ['#3f6e46', '#4a7a50', '#35603c', '#58885a'], trunk: '#3a3044', grade: [0.95, 0.98, 1.12], night: 0.85 },
    abyss: { grass: ['#3b3348', '#342d40', '#433a52', '#2d2738'], stone: ['#4a4458', '#403b4d', '#55506a', '#3a3546'], mortar: '#1f1a28', dirt: ['#3a3040', '#322838', '#42384a'],
      sky: '#1a0f24', fog: '#2a1a34', sun: '#b38aff', sunI: 0.4, hemiS: '#7a5a9a', hemiG: '#1a1220', hemiI: 0.5, lampI: 2.2, leaf: ['#4a3a5a', '#5a466a', '#3a2e48', '#6a557a'], trunk: '#2a2230', grade: [1.0, 0.94, 1.1], night: 0.9 },
    rift: { grass: ['#3d3a7a', '#35326e', '#4a468f', '#2f2c63'], stone: ['#d8daf5', '#c8cbec', '#e6e8ff', '#b8bce0'], mortar: '#6a62b0', dirt: ['#5a56a0', '#4e4a92', '#6662ae'],
      sky: '#1a1648', fog: '#2a2460', sun: '#c9b6ff', sunI: 0.6, hemiS: '#9a8aff', hemiG: '#1a1640', hemiI: 0.65, lampI: 1.8, leaf: ['#5a8fd0', '#6a9fe0', '#4a7fc0', '#7ab0f0'], trunk: '#2a2660', grade: [0.98, 0.98, 1.1], night: 0.7 },
  };
  LOOK.cave = { ...LOOK.abyss, grass: ['#56505c', '#494550', '#655b68', '#3d3945'], sky: '#160e21', fog: '#241a32' };
  LOOK.meadow = { ...LOOK.outskirts, grass: ['#83b94f', '#74ac43', '#9aca62', '#68a13b'], sky: '#aedcff', fog: '#c5e3bc', night: 0.15 };
  LOOK.coast = { ...LOOK.outskirts, grass: ['#c9c486', '#b8b878', '#dad097', '#a9ae70'], sky: '#92d7ec', fog: '#a8d8dc', night: 0.18 };
  LOOK.highlands = { ...LOOK.frost, grass: ['#87997d', '#778b72', '#9aab8e', '#6d8268'], sky: '#b7cbdc', fog: '#aebfca', night: 0.3 };
  LOOK.grove = { ...LOOK.outskirts, grass: ['#39764a', '#306b40', '#498756', '#285f38'], sky: '#a3d0ae', fog: '#8ab99c', night: 0.3 };
  LOOK.marsh = { ...LOOK.coast, grass: ['#627e63', '#56735a', '#728c6d', '#4b6851'], sky: '#9fc9c6', fog: '#8db3b0', night: 0.36 };
  LOOK.volcanic = { ...LOOK.ember, grass: ['#514540', '#453b39', '#62514a', '#393333'], sky: '#bb644a', fog: '#9c5647', night: 0.5 };
  LOOK.crypt = { ...LOOK.abyss, grass: ['#4b4b59', '#40414e', '#5a5865', '#373943'], sky: '#52405c', fog: '#4b3b52', night: 0.75 };
  LOOK.ruins = { ...LOOK.cave, grass: ['#77766c', '#68685f', '#8a897c', '#5e6059'], sky: '#a8a293', fog: '#979184', night: 0.42 };

  /** The light for a map. The dark portal cities keep their mood, but bright enough to see a face by. */
  // Gloamhaven: evening, not midnight. The lamps matter, and the streets can still be read.
  const GLOAM = { sky: '#5a4b82', fog: '#6a5c92', hemiS: '#ddd4f4', hemiG: '#857798', hemiI: 0.98, sun: '#ffe6c8', sunI: 0.5, lampI: 0.75, night: 0.52, grade: [1.03, 1.01, 1.0], grass: ['#5c6a68', '#55625f', '#667472', '#4e5a5c'], dirt: ['#6c6078', '#62566e', '#766a82'] };
  // Starfall Sanctum: the last light on white marble above the clouds. The sky is dark enough for stars, the streets are not.
  const STARLIT = { sky: '#4a4f9e', fog: '#8f8fd0', hemiS: '#eceaff', hemiG: '#9a93c4', hemiI: 0.72, sun: '#ffe2c0', sunI: 0.5, lampI: 0.42, night: 0.5, grade: [1.02, 1, 1.02], grass: ['#5f8aa0', '#577f97', '#6996aa', '#4f7590'], dirt: ['#8a86b4', '#7f7aaa', '#9691be'], leaf: ['#7fb4d8', '#93c4e4', '#6fa2cc', '#b0a2e0'], trunk: '#b9b2d4' };
  // Lantern End just after sunset, and Skyrest on its ridge on a bright, windy morning.
  const DUSK = { sky: '#7a6aa8', fog: '#a084a8', hemiS: '#e6daf6', hemiG: '#8a7484', hemiI: 0.88, sun: '#ffd8b4', sunI: 0.5, lampI: 0.8, night: 0.54, grade: [1.04, 1, 0.98], grass: ['#5f8a55', '#55804d', '#6a9560', '#4d7547'], leaf: ['#5a8250', '#6a9358', '#4d7345', '#789f60'] };
  const HEIGHTS = { sky: '#a8cbe4', fog: '#c3d6e2', hemiS: '#eaf3fb', hemiG: '#7f8a86', hemiI: 0.66, sun: '#fff0d4', sunI: 0.78, lampI: 0.35, night: 0.2, grass: ['#8aa878', '#7d9b6d', '#98b585', '#728f64'], leaf: ['#4f7f62', '#5d8d6c', '#447056', '#6d9a78'], trunk: '#5a4636' };
  /** What lies round a town or village, by `surround`: the ground heaped up, and the rock. */
  const BANKS = {
    dunes: { sand: ['#e2b26c', '#d9a55e', '#e9bd7a', '#d39c55'], stone: ['#b98552', '#a8754a', '#c4935d'] }, drifts: { sand: ['#f4faff', '#e6f1fb', '#ffffff', '#d9e8f6'], stone: ['#8a98aa', '#9aa8b8', '#e9f3fb'] }, gloom: { sand: ['#54635f', '#4b5a5a', '#5e6c68', '#5b5870'], stone: ['#8f88a6', '#a29bb8', '#7a7391'] },
    hills: { sand: ['#6fa84c', '#639a43', '#7db458', '#588d3b'], stone: ['#a59c90', '#938a7e', '#b8afa2'] }, dusk: { sand: ['#557c4c', '#4c7245', '#608855', '#466a42'], stone: ['#9a8f98', '#877d88', '#aaa0a8'] }, heights: { sand: ['#8aa878', '#7c9a6c', '#98b585', '#a2b0ae'], stone: ['#8d9cab', '#7c8b9b', '#a3b0bc'] },
  };
  const lookFor = (m, biome) => {
    if (m.surround === 'gloom') return { ...LOOK.abyss, ...GLOAM };
    if (m.surround === 'clouds') return { ...LOOK.rift, ...STARLIT };
    if (m.surround === 'hills') return { ...LOOK.meadow, hemiI: 0.62, sunI: 0.8, sun: '#ffe6c0', hemiS: '#eef0e4', grass: ['#83b45a', '#77a850', '#92c068', '#6c9c48'] };
    if (m.surround === 'dusk') return { ...LOOK.outskirts, ...DUSK };
    if (m.surround === 'heights') return { ...LOOK.highlands, ...HEIGHTS };
    const L = LOOK[biome] || LOOK.outskirts;
    if (m.hourAir?.sky) return { ...L, ...m.hourAir, fog: m.hourAir.sky };
    return m.paving && m.kind === 'journey' && L.sunI < 0.5 ? { ...L, hemiS: L.night > 0.6 ? '#a9b4f0' : '#d8d2dc', hemiG: '#5a4a78', hemiI: 0.95, sunI: 0.65, night: Math.min(L.night, 0.66) } : L;
  };
  // in-between ground of the open world (js/world_geography.js)
  LOOK.heath = { ...LOOK.highlands, sky: '#bcd2dc', fog: '#b9c9c9', sun: '#ffeccb', night: 0.2 };
  LOOK.steppe = { ...LOOK.meadow, sky: '#ffd9a0', fog: '#f0cd98', night: 0.15 };
  LOOK.moor = { ...LOOK.crypt, sky: '#8b8a9c', fog: '#7d7c8c', sunI: 0.65, hemiI: 0.55, night: 0.45 };
  LOOK.beach = { ...LOOK.coast };
  // Out in the open the painted ground carries the colour, so every look keeps enough light to read it by.
  const OPEN_AIR = { ember: { sky: '#f2d9b2', sun: '#fff6ff', sunI: 0.72, hemiS: '#dfe6ff' }, frost: { sunI: 0.6, hemiI: 0.62 }, outskirts: { sky: '#a9d8f0', fog: '#c6dfd6', night: 0.12 }, abyss: { sky: '#3a2850', sunI: 0.72, hemiS: '#a58bc8', hemiI: 0.72, night: 0.62 }, crypt: { sky: '#6d6385', sunI: 0.75, hemiS: '#b3a9cc', hemiI: 0.7, night: 0.5 }, rift: { sky: '#3a3787', sunI: 0.8, hemiI: 0.8, night: 0.45 }, storm: { sky: '#2a2652', sunI: 0.62, hemiI: 0.75, night: 0.75 }, volcanic: { sky: '#d08a68', sunI: 0.95, hemiI: 0.62, night: 0.25 }, ruins: { sunI: 0.85, hemiI: 0.6, night: 0.25 }, cave: { sunI: 0.75, hemiI: 0.6 } };
  const Land = root.AVWorld3DLand, Air = root.AVWorld3DAir;

  // the expansion areas' own grounds keep the light of the look they stand in for
  Object.assign(LOOK, { terrace: LOOK.meadow || LOOK.outskirts, stair: LOOK.highlands || LOOK.outskirts, moth: LOOK.moor || LOOK.outskirts, salt: LOOK.crypt || LOOK.outskirts });
  // the five worlds (js/five_worlds_data.js has the light of each place; these are the grounds, and what 2D and cave walls fall back on)
  Object.assign(LOOK, { jungle: LOOK.meadow, shade: LOOK.grove, city: { ...LOOK.storm, grass: ['#5b6482', '#525a76', '#69739a', '#3f4660'], stone: ['#7f88a8', '#7780a0', '#8891b2', '#6c7494'], grade: [0.98, 0.98, 1.06] }, park: LOOK.grove, hex: LOOK.rift, wild: LOOK.ember, cinder: LOOK.volcanic, bonefield: LOOK.ruins, glass: LOOK.frost, glitch: LOOK.storm, vault: LOOK.ruins, drift: LOOK.rift });
  LOOK.hueco = { ...LOOK.frost, sky: '#151b35', fog: '#303858', sun: '#dbe9ff', sunI: 0.78,
    hemiS: '#bdceff', hemiG: '#41496d', hemiI: 0.6, grade: [0.94, 0.99, 1.09], night: 0.53 };

  // ------------------------------------------------------------------ textures
  const SHEET = new Image(); let sheetReady = false; const waiters = [];
  SHEET.onload = () => { sheetReady = true; waiters.splice(0).forEach(f => f()); };
  window.AVSprites.load(SHEET);
  function nearest(t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
  function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return nearest(new THREE.CanvasTexture(c)); }
  const sprCache = new Map();
  const LOW_END_WORLD = (() => {
    try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500; }
    catch (e) { return false; }
  })();
  function freeSpriteTex(t) {
    if (!t) return;
    t.dispose();
    if (t.image && typeof t.image.getContext === 'function') t.image.width = t.image.height = 0;
  }
  function rememberSprite(k, t) {
    const limit = LOW_END_WORLD ? 192 : 512;
    if (sprCache.size >= limit) {
      const oldest = sprCache.keys().next().value;
      freeSpriteTex(sprCache.get(oldest)); sprCache.delete(oldest);
    }
    sprCache.set(k, t);
    return t;
  }
  /** Sprite texture (optionally flipped) from the atlas. */
  // LPC characters (class sprites and the cast): one texture per LPC frame canvas, nearest-filtered
  const lpcTexCache = new WeakMap();
  function lpcFrameTex(canvas) { let t = lpcTexCache.get(canvas); if (!t) { t = nearest(new THREE.CanvasTexture(canvas)); t.isSharedSprite = true; lpcTexCache.set(canvas, t); } return t; }
  const LPC_ID = key => (window.AVLpc && window.AVLpc.resolve(key)) || null;
  // an LPC frame (64px, character ~48px) sits in a cutout this much larger than a 16px atlas sprite's
  const LPC_CUTOUT = 64 / 48 * 1.04;
  function spriteTex(key, flip) {
    const k = key + (flip ? '|f' : '');
    if (sprCache.has(k)) return sprCache.get(k);
    const lpcId = LPC_ID(key);
    if (lpcId) {
      // a map object showing an LPC character (a roaming rival): its idle frame facing the viewer, once loaded
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const t = nearest(new THREE.CanvasTexture(c)); t.isSharedSprite = true;
      let tries = 0;
      const draw = () => { const L = window.AVLpc, fr = L.frame(lpcId, 'idle', 'down', 0, 0), src = L.canvas(fr); if (!src) { L.preload(key); if (tries++ < 60) setTimeout(draw, 120); return; } const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.drawImage(src, 0, 0); t.needsUpdate = true; };
      draw(); return rememberSprite(k, t);
    }
    const C0 = window.AVCustom, cust0 = C0 && C0.has(key) && !C0.baseOf(key) ? C0.source(key) : null, N = cust0 ? cust0.width : 16;
    const c = document.createElement('canvas'); c.width = c.height = N;
    const t = nearest(new THREE.CanvasTexture(c));
    t.isSharedSprite = true;
    const draw = () => {
      // sprites drawn in code (NPC variants, monsters: js/custom_sprites.js) come from their own canvas
      const C = window.AVCustom, cust = C && C.has(key) && (!C.baseOf(key) || C.isReady()) ? C.source(key) : null;
      const f = cust ? [0, 0] : META.frames[(C && C.baseOf(key)) || key]; if (!f) return;
      const sw = cust ? cust.width : 16, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N);
      if (flip) { g.translate(N, 0); g.scale(-1, 1); } g.drawImage(cust || SHEET, f[0], f[1], sw, sw, 0, 0, N, N); t.needsUpdate = true;
    };
    if (key.startsWith('modern_rug_') || key.startsWith('modern_shop_')) { const im = new Image(); im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, 16, 16); t.needsUpdate = true; }; im.src = key.startsWith('modern_rug_') ? `assets/expansion/rug_${key.slice(-1)}.png` : `assets/expansion/shop_${key.slice('modern_shop_'.length)}.png`; return rememberSprite(k, t); }
    if (sheetReady) draw(); else waiters.push(draw);
    t.redraw = draw;
    if (window.AVCustom && window.AVCustom.baseOf(key) && !window.AVCustom.isReady()) window.AVCustom.whenReady(draw);
    return rememberSprite(k, t);
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /** Irregular cobblestones (voronoi cells with mortar), like a hand-laid plaza. */
  function cobbleTex(L, seed) {
    return canvasTex(PX * 2, PX * 2, (g, w, h) => {
      const r = rng(seed), pts = [];
      for (let i = 0; i < 20; i++) pts.push([r() * w, r() * h, pick(r, L.stone)]);
      const P = []; for (const p of pts) for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) P.push([p[0] + dx, p[1] + dy, p[2]]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let a = 1e9, b = 1e9, c = null;
        for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < a) { b = a; a = d; c = p[2]; } else if (d < b) b = d; }
        const edge = Math.sqrt(b) - Math.sqrt(a);
        g.fillStyle = edge < 1.1 ? L.mortar : c; g.fillRect(x, y, 1, 1);
        if (edge >= 1.1 && edge < 2.2 && r() < 0.5) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y, 1, 1); }
        else if (edge > 3 && r() < 0.05) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, 1, 1); }
      }
    });
  }
  function grassTex(L, seed) {
    return canvasTex(PX * 2, PX * 2, (g, w, h) => {
      const r = rng(seed);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = r(); g.fillStyle = v < 0.55 ? L.grass[0] : v < 0.8 ? L.grass[1] : v < 0.93 ? L.grass[2] : L.grass[3]; g.fillRect(x, y, 1, 1); }
      for (let i = 0; i < 26; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); g.fillStyle = L.grass[2]; g.fillRect(x, y, 1, 2); g.fillStyle = L.grass[3]; g.fillRect(x + 1, y + 1, 1, 1); }
    });
  }
  // A seamless four-tile swatch. The masonry and boards run across the grid.
  function roomSurface(style, seed) {
    const palettes = {
      masonry: ['#444852', '#777a80', '#84878d', '#716e73', '#77757a'],
      stone: ['#414854', '#808795', '#9297a0', '#797e8d', '#868b96'],
      wood: ['#3f2623', '#97664a', '#a47452', '#86583f', '#ad7b55'],
      tatami: ['#584d37', '#ab9357', '#b39c62', '#c1ab72', '#ac955b'],
      plaster: ['#564034', '#ba9d7e', '#c8aa86', '#b39a7c', '#bba38b'],
      // rooms of the five worlds
      planks: ['#3a2418', '#a4713f', '#b07d49', '#956536', '#bb8a56'], parquet: ['#2c1a26', '#8a5a5e', '#96666a', '#7c4e54', '#a07278'], tiles: ['#3c4464', '#868eac', '#9098b6', '#7c84a2', '#9aa2be'], slabs: ['#2c2026', '#7c6a70', '#88767c', '#706066', '#94828a'], grate: ['#223040', '#5a7484', '#668090', '#4e6878', '#728c9c'],
      reed: ['#6a4a28', '#c4a066', '#d0ac72', '#b89258', '#c8a468'], velvet: ['#33204a', '#7a5a9c', '#8464a6', '#705092', '#7e5ea0'], panel: ['#2a3258', '#6472a4', '#7080b2', '#5a6898', '#6a78aa'], gothic: ['#30202a', '#80646e', '#8c707a', '#745a64', '#866a74'], hull: ['#1e3040', '#5c7c8e', '#688a9c', '#527080', '#6a8898'],
    };
    const palette = palettes[style], random = rng(seed);
    const tex = canvasTex(128, 128, (g, w, h) => {
      const row = { wood: 8, planks: 8, parquet: 8, tatami: 16, plaster: 64, tiles: 32, grate: 32, panel: 64, hull: 64, reed: 128, velvet: 128 }[style] || 16;
      const joint = { wood: 64, planks: 64, parquet: 24, tatami: 32, plaster: 64, panel: 64, hull: 64, reed: 8, velvet: 16 }[style] || 32;
      g.fillStyle = palette[0]; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += row) {
        const stagger = style === 'wood' || style === 'planks' ? (y % 32) * 2 : ['tiles', 'grate', 'panel', 'hull', 'reed', 'velvet'].includes(style) ? 0 : style === 'wood' ? (y % 32) * 2 : y / row % 2 * joint / 2;
        for (let x = -joint; x < w; x += joint) {
          const left = x + stagger;
          g.fillStyle = pick(random, palette.slice(1));
          g.fillRect(left + 1, y + 1, joint - 1, row - 1);
          g.fillStyle = 'rgba(255,244,213,.18)'; g.fillRect(left + 1, y + 1, joint - 1, 1);
          g.fillStyle = 'rgba(12,7,16,.17)'; g.fillRect(left + 1, y + row - 1, joint - 1, 1);
        }
      }
      for (let i = 0; i < 2500; i++) {
        const x = Math.floor(random() * w), y = Math.floor(random() * h);
        if (y % row < 2) continue;
        g.fillStyle = random() < 0.45 ? 'rgba(238,216,178,.13)' : 'rgba(29,23,41,.12)';
        g.fillRect(x, y, style === 'wood' ? 2 + Math.floor(random() * 10) : 2 + Math.floor(random() * 2), 1);
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 2;
    return tex;
  }

  const shingle = (theme, wpx, hpx, seed) => canvasTex(wpx, hpx, (g, w, h) => {
    const r = rng(seed);
    if (theme.form?.roof === 'canvas') { // sailcloth: broad stripes, a fold in each
      for (let x = 0, k = 0; x < w; x += 8, k++) { g.fillStyle = theme.roof[k % 2]; g.fillRect(x, 0, 8, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 1, 0, 2, h); g.fillStyle = 'rgba(60,30,50,.14)'; g.fillRect(x + 7, 0, 1, h); }
      return;
    }
    for (let y = 0; y < h; y += 4) for (let x = -(y / 4 % 2) * 4; x < w; x += 8) { g.fillStyle = pick(r, theme.roof); g.fillRect(x, y, 8, 4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + 3, 8, 1); g.fillRect(x + 7, y, 1, 4); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, 7, 1); }
  });
  /** Wall face: plaster/stone + timber beams + windows (+ door on the front). Returns colour and emissive (lit windows) maps. */
  function wallTex(theme, wTiles, hUnits, opts) {
    const w = Math.round(wTiles * PX), h = Math.round(hUnits * PX);
    const wins = [];
    const paint = (g, emissive) => {
      const r = rng(opts.seed);
      if (!emissive) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = r() < 0.8 ? theme.wall[0] : theme.wall[1]; g.fillRect(x, y, 1, 1); } }
      else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      if (theme.form) return paintFormWall(g, theme, w, h, wTiles, hUnits, opts, emissive, r);
      if (!emissive) {
        g.fillStyle = theme.beam;
        g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3); g.fillRect(0, Math.round(h * 0.48), w, 2);
        for (let x = 0; x <= w; x += PX * 2) g.fillRect(Math.min(w - 2, x), 0, 2, h);
        // diagonal braces between beams (timber frame)
        for (let x = PX; x < w - PX; x += PX * 4) for (let i = 0; i < PX; i++) g.fillRect(x + i, Math.round(h * 0.48) - Math.round(i * h * 0.46 / PX), 1, 2);
      }
      // windows: one per 2 tiles on both floors, skipping the door
      const rows = hUnits > 2.4 ? [0.18, 0.6] : [0.42];
      for (const ry of rows) for (let tx = 0.5; tx < wTiles - 0.4; tx += 2) {
        const cx = Math.round((tx + 0.5) * PX);
        if (opts.door != null && Math.abs(cx - (opts.door + 0.5) * PX) < PX) continue;
        const wx = cx - 5, wy = Math.round(ry * h), ww = 10, wh = 9;
        if (!emissive) { g.fillStyle = theme.trim; g.fillRect(wx - 1, wy - 1, ww + 2, wh + 2); g.fillStyle = theme.window; g.fillRect(wx, wy, ww, wh); g.fillStyle = theme.trim; g.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); g.fillRect(wx, wy + Math.floor(wh / 2), ww, 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(wx + 1, wy + 1, 2, 2); }
        else { g.fillStyle = opts.glow; g.fillRect(wx, wy, ww, wh); g.fillStyle = '#000'; g.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); g.fillRect(wx, wy + Math.floor(wh / 2), ww, 1); }
      }
      if (opts.door != null) {
        const dx = Math.round(opts.door * PX + 2), dw = PX - 4, dh = Math.min(h - 4, 22);
        if (!emissive) { g.fillStyle = theme.trim; g.fillRect(dx - 1, h - dh - 1, dw + 2, dh + 1); g.fillStyle = theme.door; g.fillRect(dx, h - dh, dw, dh); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = dx + 3; x < dx + dw; x += 4) g.fillRect(x, h - dh, 1, dh); g.fillStyle = '#e8c060'; g.fillRect(dx + dw - 3, h - dh / 2, 2, 2); }
        else { g.fillStyle = '#3a2410'; g.fillRect(dx, h - 3, dw, 3); }
      }
    };
    return { map: canvasTex(w, h, g => paint(g, false)), emissive: canvasTex(w, h, g => paint(g, true)) };
  }

  /** A roof under snow: the slates show only along the eave, where the snow has slid off in uneven tongues. */
  const snowRoof = (theme, wpx, hpx, seed) => canvasTex(wpx, hpx, (g, w, h) => {
    const r = rng(seed + 9), slate = theme.cottage.log.slate;
    for (let y = 0; y < h; y += 4) for (let x = -(y / 4 % 2) * 4; x < w; x += 8) { g.fillStyle = pick(r, slate); g.fillRect(x, y, 8, 4); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + 3, 8, 1); g.fillRect(x + 7, y, 1, 4); }
    let edge = h * 0.78;
    for (let x = 0; x < w; x += 2) { edge = Math.max(h * 0.62, Math.min(h * 0.93, edge + (r() - 0.5) * 5)); const e = Math.round(edge); g.fillStyle = '#f3f9ff'; g.fillRect(x, 0, 2, e); g.fillStyle = '#c4d8ea'; g.fillRect(x, e - 2, 2, 2); }
    for (let i = 0; i < w * h / 90; i++) { g.fillStyle = r() < 0.6 ? 'rgba(196,216,236,.5)' : '#ffffff'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.6), 3 + Math.floor(r() * 8), 1); }
  });
  /** Wall faces for the journey-region themes (theme.form.wall): brick, concrete, adobe, glass, log, stone, plaster.
   *  Same surfaces as explore.js drawStyledBuilding, at the 3D texel size. */
  function paintFormWall(g, theme, w, h, wTiles, hUnits, opts, emissive, r) {
    const form = theme.form, px = (c, x, y, ww = 1, hh = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh); };
    if (!emissive) {
      if (form.wall === 'brick') for (let y = 0, row = 0; y < h; y += 4, row++) {
        px('rgba(0,0,0,.18)', 0, y + 3, w, 1);
        for (let x = (row % 2) * 5; x < w; x += 10) { px('rgba(0,0,0,.18)', x, y, 1, 3); if (r() < 0.2) px(theme.wall[1], x + 1, y, 8, 3); }
      } else if (form.wall === 'concrete') {
        for (let x = 0; x < w; x += PX) px('rgba(0,0,0,.2)', x, 0, 1, h);
        px('rgba(0,0,0,.12)', 0, Math.round(h / 2), w, 1);
        for (let k = 0; k < wTiles * 2; k++) px('rgba(20,26,36,.22)', r() * (w - 2), 2, 2, 4 + r() * (h * 0.6));
      } else if (form.wall === 'adobe') {
        for (let k = 0; k < wTiles * 10; k++) px(theme.wall[1], r() * (w - 2), r() * (h - 2), 2, 2);
        px('rgba(255,240,210,.35)', 0, 0, w, 2);
      } else if (form.wall === 'glass') {
        px(theme.beam, 0, 0, w, h);
        for (let y = 2; y < h - 3; y += 6) for (let x = 2; x < w - 2; x += 7) { px(theme.wall[(x + y) % 3 ? 0 : 1], x, y, 6, 5); px('rgba(160,240,255,.2)', x, y, 2, 1); }
      } else if (form.wall === 'log') {
        for (let y = 0; y < h; y += 5) { px(theme.wall[1], 0, y + 4, w, 1); px('rgba(255,230,190,.16)', 0, y, w, 1); }
      } else if (form.wall === 'stone') {
        for (let y = 0, row = 0; y < h; y += 6, row++) { px('rgba(0,0,0,.15)', 0, y + 5, w, 1); for (let x = (row % 2) * 6; x < w; x += 12) px('rgba(0,0,0,.15)', x, y, 1, 5); }
      } else if (form.wall === 'plank') {
        for (let x = 4, k = 0; x < w; x += 5, k++) px(k % 3 ? theme.wall[1] : 'rgba(255,220,190,.12)', x, 0, 1, h);
        for (let y = h - 12, row = 0; y < h; y += 5, row++) for (let x = -(row % 2) * 4; x < w; x += 8) { px(r() < 0.5 ? '#767c88' : '#686e7b', x, y, 7, 4); px('#949aa6', x, y, 6, 1); }
      } else if (form.wall === 'limewash') {
        for (let k = 0; k < wTiles * 5; k++) px(theme.wall[1], r() * (w - 6), r() * (h - 14), 5, 1);
        px(theme.trim, 0, h - 13, w, 6); px('rgba(255,255,255,.35)', 0, h - 13, w, 1);
        px('#3a2f33', 0, h - 7, w, 7); for (let x = 2; x < w; x += 9) { px(theme.beam, x, h - 7, 4, 7); px('rgba(255,235,200,.3)', x, h - 7, 1, 7); }
        px(theme.beam, 0, h - 8, w, 2); px(theme.beam, 0, 0, 1, h); px(theme.beam, w - 1, 0, 1, h);
      } else { px(theme.beam, 0, 0, 2, h); px(theme.beam, w - 2, 0, 2, h); px(theme.beam, 0, 0, w, 2); px(theme.wall[1], 0, h - 6, w, 3); }
      px('rgba(0,0,0,.3)', 0, h - 3, w, 3);
    }
    if (form.wall === 'glass') {  // the grid itself glows
      for (let y = 0; y < h; y += 6) px(emissive ? theme.trim : theme.trim, 0, y, w, 1);
      if (!emissive) return;
    }
    const rows = hUnits > 2.4 ? [0.18, 0.6] : [0.42];
    for (const ry of rows) for (let tx = 0.5; tx < wTiles - 0.4; tx += 2) {
      const cx = Math.round((tx + 0.5) * PX);
      if (opts.door != null && Math.abs(cx - (opts.door + 0.5) * PX) < PX) continue;
      if (form.wall === 'glass') continue;
      const wx = cx - 5, wy = Math.round(ry * h), ww = 10, wh = 9, glow = emissive ? opts.glow : theme.window;
      if (form.wall === 'limewash') { // a porthole
        const round = (rad, c) => { for (let dy = -rad; dy <= rad; dy++) { const half = Math.round(Math.sqrt(rad * rad + rad * 0.6 - dy * dy)); px(c, cx - half, wy + 4 + dy, half * 2, 1); } };
        if (!emissive) { round(6, theme.beam); round(5, '#fff8e6'); }
        round(4, glow); if (!emissive) px('rgba(255,255,255,.8)', cx - 2, wy + 2, 2, 1);
        continue;
      }
      if (form.wall === 'adobe') { px(emissive ? '#000' : theme.trim, wx + 1, wy - 1, 8, wh + 2); px(glow, wx + 2, wy, 6, wh); continue; }
      if (!emissive) px(theme.trim, wx - 1, wy - 1, ww + 2, wh + 2);
      px(glow, wx, wy, ww, wh);
      const bar = emissive ? '#000' : theme.trim;
      if (form.wall === 'plank' || form.wall === 'plaster' && form.roof === 'eaves') for (let k = 2; k < ww; k += 3) px(bar, wx + k, wy, 1, wh);
      else px(bar, wx + ww / 2 - 0.5, wy, 1, wh);
      px(bar, wx, wy + Math.floor(wh / 2), ww, 1);
      if (!emissive && form.extras?.includes('flowerbox')) { px(theme.beam, wx - 1, wy + wh + 1, ww + 2, 2); for (let k = 0; k < ww; k += 2) px(k % 4 ? '#ff7fa0' : '#ffd25a', wx + k, wy + wh, 2, 1); }
    }
    if (opts.door != null) {
      const dx = Math.round(opts.door * PX + 2), dw = PX - 4, dh = Math.min(h - 4, 22);
      if (!emissive) { px(theme.trim, dx - 1, h - dh - 1, dw + 2, dh + 1); px(theme.door, dx, h - dh, dw, dh); px('#e8c060', dx + dw - 3, h - dh / 2, 2, 2); }
      else px('#3a2410', dx, h - 3, dw, 3);
    }
  }

  // ------------------------------------------------------------------ geometry helpers
  /** Pitched roof (ridge along X) as one BufferGeometry: two slopes + two gables. */
  function roofGeo(w, d, rise, over, hip = 0) {
    const x0 = -w / 2 - over, x1 = w / 2 + over, zf = d / 2 + over, zb = -d / 2 - over;
    const v = [], uv = [], gi = [];
    const quad = (a, b, c, e, u0, u1, vv) => { const i = v.length / 3; v.push(...a, ...b, ...c, ...e); uv.push(u0, 0, u1, 0, u1, vv, u0, vv); gi.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const slope = Math.hypot(d / 2 + over, rise);
    const r0 = x0 + hip, r1 = x1 - hip; // a hipped roof has a shorter ridge and two sloping ends
    quad([x0, 0, zf], [x1, 0, zf], [r1, rise, 0], [r0, rise, 0], 0, 1, 1); // front
    quad([x1, 0, zb], [x0, 0, zb], [r0, rise, 0], [r1, rise, 0], 0, 1, 1); // back
    if (hip) for (const [e, r, a, b] of [[x1, r1, zf, zb], [x0, r0, zb, zf]]) quad([e, 0, a], [e, 0, b], [r, rise, 0], [r, rise, 0], 0, 0.4, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(gi); g.computeVertexNormals();
    g.userData.slope = slope;
    return g;
  }
  function gableGeo(w, d, rise) {
    const v = [], gi = [];
    for (const sx of [-1, 1]) { const x = sx * w / 2, i = v.length / 3; v.push(x, 0, d / 2, x, 0, -d / 2, x, rise, 0); if (sx > 0) gi.push(i, i + 1, i + 2); else gi.push(i, i + 2, i + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(gi); g.computeVertexNormals(); return g;
  }

  /** The crown of a palm: seven drooping fronds, each a folded strip. */
  function frondCrown() {
    const pos = [], V = [[0, 0, 0.06], [0.45, 0.16, 0.17], [0.9, 0, 0.14], [1.25, -0.38, 0.01]]; // out, up, half width
    for (let f = 0; f < 7; f++) {
      const a = f * Math.PI * 2 / 7, c = Math.cos(a), n = Math.sin(a), at = ([o, u, h], side) => [o * c - side * h * n, u - Math.abs(side) * h * 0.45, o * n + side * h * c];
      for (let i = 0; i < 3; i++) for (const side of [-1, 1]) { const A = at(V[i], 0), B = at(V[i + 1], 0), C = at(V[i], side), D2 = at(V[i + 1], side); pos.push(...A, ...B, ...C, ...B, ...D2, ...C); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
  }
  /** The crown of a snow-laden fir: four tiers, each with its snow, coloured per corner. */
  /** The crown of a leafless tree: branches that split twice, coloured per corner. */
  function bareCrown() {
    const pos = [], color = [], up = V3(0, 1, 0);
    const limb = (x, y, z, dx, dy, dz, r, depth) => {
      const len = Math.hypot(dx, dy, dz), g = new THREE.CylinderGeometry(r * 0.55, r, len, 5, 1, true).toNonIndexed(), k = col(depth > 1 ? '#6d5b78' : '#85738e');
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, V3(dx, dy, dz).normalize())); g.translate(x + dx / 2, y + dy / 2, z + dz / 2);
      for (let i = 0, P = g.attributes.position; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); color.push(k.r, k.g, k.b); } g.dispose();
      if (depth) for (let i = 0; i < 3; i++) { const a = i * 2.09 + depth * 1.1, s = len * 0.66; limb(x + dx, y + dy, z + dz, dx * 0.35 + Math.cos(a) * s * 0.62, s * 0.74, dz * 0.35 + Math.sin(a) * s * 0.62, r * 0.55, depth - 1); }
    };
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; limb(0, 1.15, 0, Math.cos(a) * 0.52, 0.72, Math.sin(a) * 0.52, 0.11, 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); geo.computeVertexNormals(); return geo;
  }
  function firCrown() {
    const pos = [], color = [];
    for (let t = 0; t < 4; t++) for (const [r, h, y, c] of [[0.92 - t * 0.19, 0.86, 0.72 + t * 0.5, t % 2 ? '#4c8a6c' : '#3a7058'], [(0.92 - t * 0.19) * 0.76, 0.68, 1.0 + t * 0.5, '#f4faff']]) {
      const g = new THREE.ConeGeometry(r, h, 8, 1, true).toNonIndexed(), P = g.attributes.position, k = col(c);
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i) + y + h / 2 - 0.3, P.getZ(i)); color.push(k.r, k.g, k.b); }
      g.dispose();
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); geo.computeVertexNormals(); return geo;
  }
  /** Many small parts ([shape, dimensions, colour, x, y, z, turn], the format of js/town_props.js) as one mesh coloured per corner,
   *  so a street full of props costs one draw call. `sets`: [parts, x, y, z]. Godot: a merged mesh per town, or a MultiMesh per prop. */
  const CAVE_MESHES = new Map(); // js/cave_props.js models, by key
  function bakeParts(sets, transparent = false) {
    const shapes = {
      box: d => new THREE.BoxGeometry(...d), cyl: ([a, b, h, n]) => new THREE.CylinderGeometry(a, b, h, n || 10), ball: r => new THREE.SphereGeometry(r, r > 0.5 ? 10 : 6, r > 0.5 ? 7 : 5),
      cone: ([r, h, n]) => new THREE.ConeGeometry(r, h, n), ring: ([r, t]) => new THREE.TorusGeometry(r, t, 5, 16),
      rock: ([r, w, h, d]) => { const g = new THREE.IcosahedronGeometry(r, r > 0.4 ? 1 : 0); g.scale(w, h, d); g.computeVertexNormals(); return g; },
    }, made = new Map(), pos = [], nor = [], color = [], index = [];
    const at = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1), v = V3(0, 0, 0);
    for (const [parts, sx, sy, sz] of sets) for (const [shape, dims, paint, x, y, z, o = {}] of parts) {
      const id = shape + dims; if (!made.has(id)) made.set(id, shapes[shape](dims));
      const g = made.get(id), P = g.attributes.position, N = g.attributes.normal, from = pos.length / 3, c = col(paint); if (o.glow) c.multiplyScalar(1 + o.glow * 0.8); else if (c.r > 0.72 && c.b > c.r) c.multiplyScalar(1.25); /* snow stays white in the shade */ // lamps and embers: past white, so the glow pass picks them up
      q.setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); at.compose(V3(sx + x, sy + y, sz + z), q, one);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(at); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyQuaternion(q); nor.push(v.x, v.y, v.z); color.push(c.r, c.g, c.b);
      }
      if (g.index) for (const i of g.index.array) index.push(from + i); else for (let i = 0; i < P.count; i++) index.push(from + i); // a rock's facets share no corners
    }
    for (const g of made.values()) g.dispose();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent })); mesh.castShadow = mesh.receiveShadow = true; return mesh;
  }
  /** A painted name board, w x h tiles. Godot: a Label3D on a thin box. */
  function signBoard(name, w, h, light = '') {
    const text = name.toUpperCase(), tex = canvasTex(Math.round(w * 64), Math.round(h * 64), (g, tw, th) => {
      if (light) { // glass tubes on a dark board
        g.fillStyle = '#191d36'; g.fillRect(0, 0, tw, th); g.strokeStyle = light; g.lineWidth = 2; g.strokeRect(3, 3, tw - 6, th - 6); g.font = `${Math.round(th * 0.74)}px "Bebas Neue", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = light; g.shadowBlur = 5; g.fillStyle = '#ffffff'; g.fillText(text, tw / 2, th / 2 + 1.5, tw - 16); return;
      }
      g.fillStyle = '#4a3220'; g.fillRect(0, 0, tw, th); g.fillStyle = '#f3e3bd'; g.fillRect(2, 2, tw - 4, th - 4); g.fillStyle = 'rgba(120,80,40,.18)'; g.fillRect(2, Math.round(th / 3), tw - 4, 1); g.fillRect(2, Math.round(th * 2 / 3), tw - 4, 1);
      g.fillStyle = '#24140c'; g.font = `${Math.round(th * 0.82)}px "Bebas Neue", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, tw / 2, th / 2 + 1.5, tw - 10);
    });
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    const wood = new THREE.MeshLambertMaterial({ color: col(light ? '#191d36' : '#7a5233'), transparent: true }), face = new THREE.MeshLambertMaterial({ map: tex, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: light ? 0.95 : 0.6, transparent: true });
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), [wood, wood, wood, wood, face, wood]); board.name = name; return board;
  }
  /** A picket fence from corner to corner. */
  function fenceParts([x0, z0, x1, z1]) {
    const long = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(long / 0.22)), ry = -Math.atan2(z1 - z0, x1 - x0), out = [];
    for (const y of [0.17, 0.34]) out.push(['box', [long, 0.05, 0.035], '#e6d8bd', (x0 + x1) / 2, y, (z0 + z1) / 2, { ry }]);
    for (let i = 0; i <= n; i++) { const end = !i || i === n, k = i / n; out.push(['box', [end ? 0.1 : 0.075, end ? 0.54 : 0.43, end ? 0.1 : 0.04], end ? '#cdbb98' : '#f6ecd8', x0 + (x1 - x0) * k, end ? 0.27 : 0.235, z0 + (z1 - z0) * k, { ry }]); }
    return out;
  }
  /** A Willowmere wall: plaster, a timber frame and the glass of its windows. `wins`: [centre x, centre y, width, height] in tiles, y from the ground. */
  function cottageWall(theme, w, h, wins, seed, glow) {
    const { adobe, log, neon, gothic, marble } = theme.cottage;
    const U = 24, W2 = Math.round(w * U), H = Math.round(h * U);
    const paint = lit => g => {
      const r = rng(seed), px = (c, x, y, ww, hh) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); };
      px(lit ? (log ? '#6b5842' : neon ? '#3a2f42' : gothic ? '#3a3040' : marble ? '#38344e' : '#3d3426') : theme.wall[0], 0, 0, W2, H); // the sun stands behind the houses, so their fronts keep a little warmth of their own
      if (!lit && adobe) { // hand-smoothed clay, bricks where it has worn off, and a painted band along the top
        for (let i = 0; i < w * h * 5; i++) px(r() < 0.6 ? theme.wall[1] : 'rgba(255,255,255,.22)', r() * W2, r() * H, 5 + r() * 12, 1 + r() * 2);
        for (let i = 0; i < w * 0.6; i++) { const x = r() * (W2 - 16), y = H * (0.3 + r() * 0.55); for (let j = 0; j < 3; j++) for (let k = 0; k < 2 + (j === 1); k++) px(theme.beam + '88', x + k * 6 + (j % 2) * 3, y + j * 3, 5, 2); }
        px('rgba(90,50,20,.16)', 0, H - 7, W2, 7); px(adobe.tiles, 0, 5, W2, 7); px('rgba(255,255,255,.35)', 0, 5, W2, 1);
        for (let x = 0; x < W2; x += 8) { px('#fbe8c4', x + 3, 7, 2, 1); px('#fbe8c4', x + 2, 8, 4, 1); px('#fbe8c4', x + 3, 9, 2, 1); }
      } else if (!lit && log) { // round logs laid one on another: lit along the top, dark in the joint, with grain, knots and moss packed between
        for (let y = H - 6, i = 0; y > -6; y -= 6, i++) { px(i % 2 ? theme.wall[0] : theme.wall[1], 0, y, W2, 6); px('rgba(255,240,215,.26)', 0, y + 1, W2, 1); px('rgba(20,10,5,.2)', 0, y + 4, W2, 1); px('rgba(20,10,5,.45)', 0, y + 5, W2, 1);
          for (let k = 0; k < w * 2; k++) px('rgba(30,15,5,.16)', r() * W2, y + 2 + Math.floor(r() * 2), 5 + r() * 10, 1); for (let k = 0; k < w * 0.4; k++) px(theme.beam, r() * W2, y + 2, 2, 2); }
        px('rgba(240,248,255,.75)', 0, H - 4, W2, 4); for (let i = 0; i < w * 4; i++) px('rgba(240,248,255,.6)', r() * W2, H - 5 - r() * 5, 4 + r() * 6, 2); // snow blown against the foot of the wall
        px(log.paint, 0, 0, W2, 7); px('rgba(255,255,255,.3)', 0, 0, W2, 1); for (let x = 3; x < W2; x += 9) { px(theme.trim, x + 2, 2, 1, 3); px(theme.trim, x + 1, 3, 3, 1); } // a carved and painted board under the eave
      } else if (neon) { // brick, tile, glass, concrete or a stack of containers, streaked by rain; the signs colour the top of the wall
        if (!lit) {
          const line = 'rgba(12,14,32,.34)', shine = 'rgba(200,215,255,.16)';
          if (neon.skin === 'brick') for (let y = 0, row = 0; y < H; y += 5, row++) { px(line, 0, y + 4, W2, 1); for (let x = (row % 2) * 6; x < W2; x += 12) { px(line, x, y, 1, 4); if (r() < 0.3) px(theme.wall[1], x + 1, y, 11, 4); else if (r() < 0.12) px(shine, x + 1, y, 11, 1); } }
          else if (neon.skin === 'tile') for (let y = 0; y < H; y += 6) for (let x = 0; x < W2; x += 6) { if (r() < 0.35) px(theme.wall[1], x, y, 5, 5); px(line, x + 5, y, 1, 6); px(line, x, y + 5, 6, 1); if (r() < 0.2) px(shine, x + 1, y + 1, 2, 1); }
          else if (neon.skin === 'glass') for (let y = 0; y < H; y += 14) for (let x = 0; x < W2; x += 12) { px((x * 7 + y * 3) % 5 < 2 ? theme.wall[1] : theme.wall[0], x, y, 12, 14); px(theme.beam, x, y, 1, 14); px(theme.beam, x, y, 12, 1); for (let k = 0; k < 4; k++) px(shine, x + 3 + k, y + 9 - k * 2, 2, 2); }
          else if (neon.skin === 'crate') for (const [y0, c, c2] of [[0, theme.roof[0], theme.roof[1]], [H / 2, theme.wall[0], theme.wall[1]]]) { px(c, 0, y0, W2, H / 2); for (let x = 3; x < W2; x += 7) { px(c2, x, y0 + 4, 3, H / 2 - 8); px(shine, x - 1, y0 + 4, 1, H / 2 - 8); } px(theme.beam, 0, y0, W2, 3); px(theme.beam, 0, y0 + H / 2 - 3, W2, 3); px(theme.beam, 0, y0, 4, H / 2); px(theme.beam, W2 - 4, y0, 4, H / 2); }
          else { for (let x = 0; x < W2; x += 28) px(line, x, 0, 1, H); for (let y = 16; y < H; y += 24) px(line, 0, y, W2, 1); for (let i = 0; i < w * h * 4; i++) px(theme.wall[1], r() * W2, r() * H, 3 + r() * 6, 1); }
          for (let i = 0; i < w * 3; i++) px('rgba(14,16,36,.16)', r() * W2, 4, 2, 8 + r() * H * 0.5); // rain
          px('rgba(12,14,32,.35)', 0, H - 6, W2, 6); px(theme.beam, 0, 0, W2, 4);
        } else for (let y = 0; y < H * 0.62; y += 2) { g.globalAlpha = 0.3 * (1 - y / (H * 0.62)); px(y < H * 0.3 ? neon.light : neon.second, 0, y, W2, 2); g.globalAlpha = 1; }
      } else if (!lit && marble) { // big polished blocks with a grey vein here and there, and a gold band under the eave
        for (let y = 0, row = 0; y < H; y += 14, row++) { px('rgba(110,100,170,.22)', 0, y + 13, W2, 1); px('rgba(255,255,255,.4)', 0, y, W2, 1);
          for (let x = (row % 2) * -16; x < W2; x += 32) { px('rgba(110,100,170,.2)', x, y, 1, 14); if (r() < 0.35) px(theme.wall[1], x + 1, y + 1, 31, 12); if (r() < 0.4) for (let k = 0, X = x + 4 + r() * 14, Y = y + 3; k < 6; k++) px('rgba(120,110,175,.2)', X + k * 2, Y + k * (r() < 0.6 ? 1 : 0.5), 3, 1); } }
        px(theme.beam, 0, 0, W2, 2); px('#e0b24a', 0, 2, W2, 4); px('#fff0c0', 0, 2, W2, 1); px('rgba(80,70,140,.3)', 0, 6, W2, 1);
        if (marble.stars) for (let x = 12; x < W2; x += 24) { px('#e0b24a', x, 9, 1, 5); px('#e0b24a', x - 2, 11, 5, 1); }
        px('rgba(90,80,150,.18)', 0, H - 6, W2, 6);
      } else if (!lit && gothic) { // dressed stone in courses, a few blocks darker than the rest, moss climbing from the foot
        for (let y = 0, row = 0; y < H; y += 8, row++) { px('rgba(40,32,62,.26)', 0, y + 7, W2, 1); px('rgba(255,255,255,.1)', 0, y, W2, 1);
          for (let x = (row % 2) * -9; x < W2; x += 18) { px('rgba(40,32,62,.24)', x, y, 1, 8); if (r() < 0.34) px(theme.wall[1], x + 1, y + 1, 17, 6); else if (r() < 0.12) px('rgba(255,250,240,.16)', x + 1, y + 1, 17, 6); if (r() < 0.12) px('rgba(40,32,62,.3)', x + 4 + r() * 8, y + 2 + r() * 3, 3, 1); } }
        for (let i = 0; i < w * 9; i++) { const k = r(); px(k < 0.5 ? 'rgba(96,142,108,.55)' : 'rgba(78,118,94,.5)', r() * W2, H - 3 - r() * r() * H * 0.3, 2 + r() * 5, 2); }
        px(theme.beam, 0, 0, W2, 4); px(gothic.arch, 0, 4, W2, 3); px('rgba(40,32,62,.3)', 0, 7, W2, 1);
      } else if (!lit) {
        for (let i = 0; i < w * h * 9; i++) px(r() < 0.75 ? theme.wall[1] : 'rgba(255,255,255,.3)', r() * W2, r() * H, 2 + r() * 5, 1);
        for (let i = 0; i < w * 5; i++) px('rgba(70,60,40,.13)', r() * W2, H - 5 - r() * 9, 3 + r() * 6, 2); // damp above the footing
        const beam = (x, y, ww, hh) => { px(theme.beam, x, y, ww, hh); px('rgba(255,230,190,.18)', x, y, ww, 1); px('rgba(0,0,0,.22)', x, y + hh - 1, ww, 1); };
        const mid = H * 0.47; beam(0, 0, W2, 5); if (h > 2.5) beam(0, mid - 2, W2, 4);
        const posts = Math.max(2, Math.round(w / 1.2)); for (let i = 0; i <= posts; i++) { const x = Math.min(W2 - 4, Math.max(0, W2 * i / posts - 2)); if (!wins.some(([cx, , ww]) => Math.abs(cx * U - x - 2) < (ww / 2 + 0.24) * U)) beam(x, 0, 4, H); }
        for (const side of [0, 1]) for (let i = 0; i < 20; i++) px(theme.beam, side ? W2 - 7 - i : 4 + i, H - 6 - i * 1.4, 3, 3); // corner braces
      }
      for (const [cx, cy, ww, hh] of wins) {
        const x = (cx - ww / 2) * U, y = H - (cy + hh / 2) * U, a = ww * U, b = hh * U;
        px(lit ? glow : neon ? '#7d5a34' : theme.window, x, y, a, b);
        if (neon) { if (!lit) for (let k = 0; k < b * 0.4; k += 3) px('rgba(30,34,66,.3)', x, y + k, a, 1); continue; } // a blind, half down
        if (!lit) { px('rgba(255,255,255,.4)', x + 2, y + 2, a * 0.28, b * 0.3); px('rgba(255,246,228,.85)', x, y, 3, b); px('rgba(255,246,228,.85)', x + a - 3, y, 3, b); } // curtains
        px(lit ? '#000' : theme.trim, x + a / 2 - 1, y, 2, b); px(lit ? '#000' : theme.trim, x, y + b / 2 - 1, a, 2);
      }
    };
    return { map: canvasTex(W2, H, paint(false)), emissive: canvasTex(W2, H, paint(true)) };
  }

  // ------------------------------------------------------------------ post (tilt-shift DOF + glow + grade + vignette)
  const POST_FS = `
    uniform sampler2D tDiffuse; uniform vec2 res; uniform vec3 grade; uniform float night; uniform float dof; uniform float focus; varying vec2 vUv;
    void main() {
      vec3 sharp = texture2D(tDiffuse, vUv).rgb;
      // tilt-shift: blur radius is kept the same share of the screen at any render height (res.y / 330)
      float t = smoothstep(focus, focus + 0.34, abs(vUv.y - 0.46)) * dof;
      float amt = t * 3.2 * res.y / 330.0;
      vec3 c = sharp;
      if (t > 0.001) {
        vec3 acc = sharp; float n = 1.0;
        for (int i = 0; i < 10; i++) { float a = float(i) * 0.628318; vec2 o = vec2(cos(a), sin(a)) / res;
          acc += texture2D(tDiffuse, vUv + o * amt).rgb; acc += texture2D(tDiffuse, vUv + o * amt * 0.5).rgb; n += 2.0; }
        c = mix(sharp, acc / n, clamp(t * 1.45, 0.0, 1.0));
      }
      // glow from bright lamps/windows
      vec3 g2 = vec3(0.0);
      for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; g2 += max(texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * 4.0 * res.y / 330.0 / res).rgb - 0.82, 0.0); }
      c += g2 * (0.1 + night * 0.3);
      c *= grade;
      c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 0.98);
      vec2 q = (vUv - 0.5) * vec2(1.0, 1.15);
      c *= 1.0 - dot(q, q) * 0.95;
      gl_FragColor = vec4(c, 1.0);
    }`;
  const POST_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // Asked on every map load. A yes is kept and the test context released at once: browsers allow only a few live
  // WebGL contexts, and a phone takes one away when there are too many. A no is asked again, it may have been a busy moment.
  // Godot: not needed, there is one rendering device.
  let canDraw = false;
  function supported() {
    if (canDraw) return true;
    try {
      const c = document.createElement('canvas'), gl = root.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'));
      canDraw = !!gl;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (e) { canDraw = false; }
    return canDraw;
  }

  // Reuse one idle world context between maps. Never pin private shader refcounts.
  let parked = null;
  function takeRenderer() {
    const kept = parked; parked = null;
    if (kept && !kept.getContext().isContextLost()) return kept;
    if (kept) kept.dispose();
    return new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, powerPreference: LOW_END_WORLD ? 'default' : 'high-performance' });
  }
  function giveBack(renderer) {
    if (renderer.getContext().isContextLost()) { renderer.dispose(); return; }
    if (parked) { renderer.dispose(); renderer.forceContextLoss(); return; } // dispose() alone keeps the context alive
    renderer.setRenderTarget(null); renderer.renderLists.dispose();
    renderer.setPixelRatio(1); renderer.setSize(1, 1, false); parked = renderer;
  }

  const LAMP_LEVELS = [1, 3, 8, 14, 18]; // the wilds, rooms, small towns, large towns
  const SHADOW_EVERY = 2; // frames per redraw of the sun's shadow map

  class World3D {
    /** ex: the Explorer (owns map, player, party, NPCs). */
    constructor(ex) {
      this.ex = ex; this.active = false;
      this.renderer = takeRenderer();
      try { this.initialize(ex); }
      catch (error) { this.destroy(); World3D.releaseParked(); throw error; }
    }
    static releaseParked() {
      const old = parked; parked = null;
      if (old) { old.dispose(); old.forceContextLoss(); }
      if (sheetReady && sprCache.size) {
        for (const t of sprCache.values()) freeSpriteTex(t);
        sprCache.clear();
      }
    }
    initialize(ex) {
      this.canvas = this.renderer.domElement; this.canvas.className = 'x3d'; this.canvas.style.display = '';
      this.listening = new AbortController(); // the canvas outlives this view, its listeners must not
      ex.canvas.parentNode.insertBefore(this.canvas, ex.canvas.nextSibling);
      this.bindLook();
      // Phones may take the WebGL context away (app switch, low memory). The canvas is then black until the browser
      // gives it back, so whoever owns the view is told. `destroy()` stops listening before it lets the context go.
      // Godot: web only, no counterpart.
      this.onLost = event => {
        event.preventDefault();
        if (!ex.o.demo && ex.v3 === this) {
          // Detach Three's old disposal callbacks before the restored context
          // creates new handles. Rebuild from the current map, never from a save.
          ex.graphicsLost = true;
          if (ex.switchingView) {
            this.endViewMove(); ex.switchingView = false; ex.viewTarget = null;
            ex.$('.xview').disabled = false;
          }
          ex.sync3D();
          this.dispose(); this.mapId = null;
          this.disposeObjects(this.postScene); this.rt.dispose();
          for (const texture of sprCache.values()) texture.dispose();
        }
        ex.o.onGraphics?.('lost');
      };
      this.onRestored = () => {
        if (ex.graphicsLost && ex.v3 === this) {
          ex.graphicsLost = false; this.shadowFor = null;
          ex.sync3D();
        }
        ex.o.onGraphics?.('restored');
      };
      this.canvas.addEventListener('webglcontextlost', this.onLost); this.canvas.addEventListener('webglcontextrestored', this.onRestored);
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
      // The sun's shadow map is drawn again every other frame (render()), not every frame: the scene's static shadows read
      // the map with the matrix it was drawn with, so they stay put; only a moving sprite's shadow is a frame behind.
      // Godot: DirectionalLight3D shadows update at their own rate; nothing to port.
      this.renderer.shadowMap.autoUpdate = false; this.shadowAge = 0;
      this.camera = new THREE.PerspectiveCamera(30, 1, 0.07, 200);
      this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.post = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: this.rt.texture }, res: { value: new THREE.Vector2(4, 4) }, grade: { value: V3(1, 1, 1) }, night: { value: 0 }, dof: { value: 1 }, focus: { value: 0.16 } }, vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false });
      this.postScene = new THREE.Scene(); this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));
      this.camPos = null; this.mapId = null;
      this.resize();
    }
    static supported() { return supported(); }
    static handles(m) { return m && ['town', 'world', 'cave', 'interior', 'sanctuary', 'expedition', 'journey'].includes(m.kind); }

    resetFirstAim() { this.firstAim = null; }
    firstHeading() { return this.camPos ? this.firstYaw : HEADING[this.ex.p.dir]; }
    firstFacing() {
      const cardinal = Math.round(this.firstHeading() / (Math.PI / 2));
      return CARDINAL[((cardinal % 4) + 4) % 4];
    }
    firstMovement(right, back) {
      const yaw = this.firstHeading(), sin = Math.sin(yaw), cos = Math.cos(yaw);
      return [right * cos - back * sin, right * sin + back * cos];
    }
    bindLook() {
      const canvas = this.canvas, ex = this.ex, until = { signal: this.listening.signal };
      let drag = null, suppressClick = false;
      canvas.addEventListener('pointerdown', e => {
        suppressClick = false;
        if (e.button !== 0 || ex.viewMode !== 'first' || ex.paused || ex.dialog || ex.switchingView) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      }, until);
      canvas.addEventListener('pointermove', e => {
        if (drag?.id !== e.pointerId || ex.viewMode !== 'first' || ex.paused || ex.dialog || ex.switchingView) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (!drag.moved) canvas.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true };
        suppressClick = true;
        const aim = this.firstAim || { yaw: this.firstYaw ?? HEADING[ex.p.dir], pitch: -0.14 };
        this.firstAim = { yaw: aim.yaw + dx * 0.006, pitch: clamp(aim.pitch - dy * 0.006, -1.1, 0.85) };
        const cardinal = Math.round(this.firstAim.yaw / (Math.PI / 2));
        ex.p.dir = CARDINAL[((cardinal % 4) + 4) % 4];
      }, until);
      const end = () => { drag = null; };
      canvas.addEventListener('pointerup', end, until); canvas.addEventListener('pointercancel', end, until); canvas.addEventListener('lostpointercapture', end, until);
      canvas.addEventListener('pointerleave', () => { if (!drag?.moved) end(); }, until);
      canvas.addEventListener('click', e => { if (!suppressClick) ex.onClick(e); suppressClick = false; }, until);
    }

    resize() {
      const host = this.ex.canvas.parentNode; if (!host) return;
      const w = Math.max(50, host.clientWidth), h = Math.max(50, host.clientHeight);
      // Render at the preset's height and upscale with nearest-neighbour (crisp pixels).
      // Godot: Viewport scaling_3d_scale with nearest filtering.
      const G = root.AVData && root.AVData.GRAPHICS, q = this.quality();
      const pr = clamp(q.renderHeight / h, 0.25, 1);
      this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      const bw = Math.round(w * pr), bh = Math.round(h * pr);
      this.rt.setSize(bw, bh); this.post.uniforms.res.value.set(bw, bh);
      this.post.uniforms.dof.value = q.dof * (isRoom(this.ex.map) ? 0.3 : 1);
      this.post.uniforms.focus.value = G ? (w / h < 0.8 ? G.portraitFocus : G.landscapeFocus) : 0.16;
      this.camera.aspect = w / h; this.shadowFor = null;
      // narrow (portrait) screens: wider lens so the street still reads
      this.camera.fov = this.viewFov(this.ex.viewMode);
      this.camera.updateProjectionMatrix();
    }
    /** Active graphics preset from the player's setting (falls back to the original 330px HD-2D look). */
    quality() {
      const G = root.AVData && root.AVData.GRAPHICS, key = (this.ex.o.graphics && this.ex.o.graphics()) || 'sharp';
      return (G && (G.presets[key] || G.presets.sharp)) || { renderHeight: 330, dof: 1 };
    }
    hide() { this.active = false; this.canvas.style.display = 'none'; }
    setMap(m) {
      this.active = true; this.canvas.style.display = '';
      if (this.mapId === m.id) return;
      this.build(m); this.airborne = Air && !this.ex.o.demo ? new Air.Air(this.scene, Math.max(...Object.values(root.AVData.WORLD_WEATHER).map(w => w.count))) : null; this.levelLamps(); this.mapId = m.id; this.camPos = null; this.resetFirstAim();
      this.resize();
    }

    /** three.js bakes the number of lamps into every shader, so a town with 13 compiled everything the title's town had just
     *  compiled with 14. Unlit lamps round the number up, and places share shaders. Godot: not needed. */
    levelLamps() {
      let lamps = 0; this.scene.traverse(o => { if (o.isPointLight) lamps++; });
      const level = LAMP_LEVELS.find(n => n >= lamps) || lamps;
      this.spareLamps = [];
      for (; lamps < level; lamps++) { const spare = new THREE.PointLight(0, 0, 0.01); this.spareLamps.push(spare); this.scene.add(spare); }
    }

    // ------------------------------------------------------------ scene
    build(m) {
      if (this.scene) this.dispose();
      const biome = m.biomeAt(this.ex.p.x, this.ex.p.y);
      // Lit streets share the quay's night palette without brightening the wilds.
      const L = this.L = m.id === 'town:3' || m.litStreets
        ? { ...LOOK.storm, hemiS: '#b6ceff', hemiG: '#675684', hemiI: 0.96, sun: '#b1caff', sunI: 0.7, night: 0.62, ...(m.surround === 'skyline' && { hemiS: '#dcdcff', hemiG: '#9a7f98', hemiI: 1.04, sun: '#e6dcff', sunI: 0.72, lampI: 1.1, grade: [1.05, 1, 1.04] }) }
        : lookFor(m, biome);
      const theme = W.THEMES[m.theme] || W.THEMES.timber;
      const S = this.scene = new THREE.Scene();
      this.warningRings = [];
      this.roomFlames = [];
      this.roomProps = null;
      S.background = col(L.sky); S.fog = new THREE.Fog(col(L.fog), 26, 60);
      this.post.uniforms.grade.value.set(...L.grade); this.post.uniforms.night.value = L.night;
      // lights: low warm sun from the back-left → long shadows toward the camera
      this.hemi = new THREE.HemisphereLight(col(L.hemiS), col(L.hemiG), L.hemiI);
      S.add(this.hemi);
      const sun = this.sun = new THREE.DirectionalLight(col(L.sun), L.sunI);
      sun.castShadow = true; const mobile = Math.min(root.innerWidth, root.innerHeight) < 600;
      sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
      Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
      sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
      S.add(sun, sun.target);
      // A small view light lifts nearby faces in first person without flattening the biome lighting.
      this.viewLight = new THREE.PointLight(col(L.sun), 0, 8, 2);
      S.add(this.viewLight);
      this.sunOff = V3(-9, 13, -7);
      // the sky: over every town and the open world, but not over the Bastion's stars or a map that hangs in nothing
      if (root.AVSky && !m.modelled && !m.island && (m.kind === 'town' || m.kind === 'world' || m.backdrop)) S.add(root.AVSky.dome(THREE, { land: m.kind === 'town' ? L.grass[3] : null, clouds: m.hangs ? 0.25 : 1, light: sun, night: () => this.post.uniforms.night.value }));
      if (m.backdrop && root.AVSky) S.add(root.AVFiveArt.horizon(m.backdrop));
      this.lightBiome = biome;
      this.adventure = m.kind !== 'town';
      this.ladders = m.ladders.map(l => ({ l, mesh: this.makeLadder(l) }));
      if (this.adventure) {
        S.fog.near = 16; S.fog.far = 38; S.fog.color.copy(S.background);
        this.buildAdventure(m); return;
      }
      const rnd = rng(hash(m.id));
      // ---- ground
      const tilesOf = kind => { const out = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (W.get(m, x, y) === kind) out.push([x, y]); return out; };
      const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
      const m4 = new THREE.Matrix4();
      const groundSet = (list, texs) => {
        // split tiles across texture variants so the pattern doesn't repeat
        texs.forEach((tex, vi) => {
          const mine = list.filter(([x, y]) => (hash(x * 131 + y * 7) % texs.length) === vi);
          if (!mine.length) return;
          const mesh = new THREE.InstancedMesh(plane, new THREE.MeshLambertMaterial({ map: tex }), mine.length);
          mine.forEach(([x, y], i) => { m4.makeTranslation(x + 0.5, 0, y + 0.5); mesh.setMatrixAt(i, m4); });
          mesh.receiveShadow = true; S.add(mesh);
        });
      };
      const Art = root.AVTownArt;
      const plaza = [K.PLAZA, K.ROAD].filter(kind => !Art?.pavingFor(m, kind)).flatMap(tilesOf), grass = tilesOf(K.GROUND).concat(tilesOf(K.TALL));
      // each 2x2-pixel-tile texture is UV-scaled to one tile: use half of it per tile for 16px density
      const half = t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(0.5, 0.5);
        // The offset camera views the floor at a shallow angle. Mipmaps and
        // anisotropic sampling stop distant texels from aliasing into stripes.
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        t.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
        t.needsUpdate = true;
        return t;
      };
      const cob = [0, 1, 2, 3].map(i => half(cobbleTex(L, 11 + i)));
      const gr = [0, 1, 2].map(i => half(grassTex(L, 31 + i)));
      const Models = root.AVBastionModels, modelled = m.modelled && Models; this.modelFlames = []; this.modelRifts = []; this.tallModels = [];
      // softer and less blue than a lit street, so wood and stone keep their colours
      if (modelled) { S.add(Models.island(plaza)); S.environment = this.environment ||= Models.reflections(this.renderer);
        this.hemi.color.set('#aeb4cf'); this.hemi.groundColor.set('#5b4a4c'); this.hemi.intensity = 0.62; sun.color.set('#cdd6f2'); sun.intensity = 0.62; }
      else groundSet(plaza, cob);
      groundSet(grass, gr);
      // a town with its own paving (js/town_layouts.js): plaza, second surface and boardwalk each get their pattern
      const pave = kind => [0, 1, 2, 3].map(i => { const t = canvasTex(PX, PX, (g, w, h) => Art.paving(g, w, h, Art.pavingFor(m, kind), i)); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy()); return t; });
      const paved = new Map();
      if (m.paving) for (const kind of [K.PLAZA, K.ROAD, K.BRIDGE]) {
        const list = tilesOf(kind);
        if (!list.length || !Art?.pavingFor(m, kind)) continue;
        paved.set(kind, pave(kind)); groundSet(list, paved.get(kind)); plaza.push(...list);
      }
      this.addTownWater(m, tilesOf(K.WATER), L);
      // random offsets per instance would need per-instance UVs; variants + 2x2 textures hide repetition well enough
      // outer ground beyond the map edge
      const outer = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshLambertMaterial({ color: col(L.grass[3]), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })); // pushed back, or it shows through the streets as stripes
      outer.rotation.x = -Math.PI / 2; outer.position.set(m.w / 2, -0.02, m.h / 2); if (m.surround === 'clouds') { outer.material.color = col('#a9a8dc'); outer.position.y = -7; } // the bottom of the cloud sea
      outer.receiveShadow = true; if (!modelled) S.add(outer); // a modelled island hangs in open sky
      // curb: a slight raised edge where plaza meets grass
      const curbG = new THREE.BoxGeometry(1, 0.06, 0.08), curbM = new THREE.MeshLambertMaterial({ color: col(L.mortar) });
      const curbs = [], built = (x, y) => m.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d); // no curb against a wall or across a doorstep
      for (const [x, y] of plaza) for (const [dx, dy, rot] of [[0, -1, 0], [0, 1, 0], [-1, 0, 1], [1, 0, 1]]) { const t = W.get(m, x + dx, y + dy); if ((t === K.GROUND || t === K.TALL) && !built(x + dx, y + dy)) curbs.push([x + 0.5 + dx * 0.46, y + 0.5 + dy * 0.46, rot]); }
      if (curbs.length) { const cm = new THREE.InstancedMesh(curbG, curbM, curbs.length); const q = new THREE.Quaternion(); curbs.forEach(([x, z, r], i) => { q.setFromAxisAngle(V3(0, 1, 0), r ? Math.PI / 2 : 0); m4.compose(V3(x, 0.03, z), q, V3(1, 1, 1)); cm.setMatrixAt(i, m4); }); cm.receiveShadow = true; S.add(cm); }
      // ---- buildings
      this.buildings = []; this.cutouts = []; this.lampLights = []; this.flames = []; this.orbits = []; this.smokes = [];
      const small = []; // Willowmere's props and fences: one mesh for all of them
      const seen = this.ex.o.inSight || (() => true); // a film's own town leaves out what no shot shows (js/film.js)
      for (const b of m.buildings) if (!seen(b.x, b.y, b.w, b.d, 7)) continue; else if (b.model && Models) this.addModel(Models, { model: b.model, x: b.x + b.w / 2 - 0.5, y: b.y + b.d - 1 }); else this.addBuilding(b, W.THEMES[b.theme] || theme, L, rnd);
      // ---- objects: trees become 3D, lamps become lights, the fountain is modelled, the rest are pixel cut-outs
      const trees = (W.OW_DECO[biome] || W.OW_DECO.outskirts).trees;
      const treeSpots = [];
      for (const o of this.ex.objs) { // not m.objs: what this save doesn't have yet (the portal) isn't drawn
        if (!o.key || o.key === 'none') continue;
        if (o.model && Models) { if (o.model !== 'none' && seen(o.x - 2, o.y - 3, 5 + (o.wide || 0), 5, 7)) this.addModel(Models, o); continue; } // a model can be wider and taller than a cut-out
        if (!seen(o.x - 1, o.y - 1, 3, 3, 4)) continue;
        // Stormspire uses the same atlas key for a streetlight and dense border scenery.
        if (m.id === 'town:3' && o.key === 'map_storm_a' && o.scale < 2) {
          this.addLamp(o.x + 0.5, o.y + 0.5, '#8ceaff'); continue;
        }
        if (trees.includes(o.key) && m.surround === 'clouds' && (o.y > 1 || (o.x * 7 + o.y * 5) % 4)) continue; // the island's edge is open to the sky (addCloudSea)
        if (trees.includes(o.key) && m.surround === 'skyline') continue; // the city goes on instead (addSkyline)
        if (trees.includes(o.key) && m.surround === 'dunes' && (o.x * 7 + o.y * 5) % 6) continue; // the rest of the town's edge is sand (addDunes)
        if (trees.includes(o.key) && ['gloom', 'hills', 'dusk', 'heights'].includes(m.surround) && (o.x * 7 + o.y * 5) % 5 > 1) continue; // hills between them, and old stones in Gloamhaven (addOldStones)
        if (trees.includes(o.key)) { treeSpots.push([o.x + 0.5, o.y + 0.5, o.scale || 2]); continue; }
        if (o.key === 't_lamp' || o.key === 't_torch' || o.key === 't_lantern') { const own = { clouds: 'sf_starlamp', dusk: 'vl_lamp' }[m.surround]; if (own) { small.push([Art.models[own], o.x + 0.5, 0, o.y + 0.5]); this.addLamp(o.x + 0.5, o.y + 0.5, '#ffe2a0', true); } else this.addLamp(o.x + 0.5, o.y + 0.5, m.surround === 'gloom' ? '#ffb765' : LIGHT_OF(o)); continue; }
        if (o.key === 't_fountain') { this.addFountain(o.x + 1, o.y + 0.5, L); continue; }
        if (/^(wm|ss|rh|nh|gl|sf|vl)_/.test(o.key) && Art?.models[o.key]) { small.push([Art.models[o.key], o.x + 0.5 + (o.dx || 0), 0, o.y + 0.5]); continue; }
        if (Art?.models[o.key]) { this.addLandmark(Art.models[o.key], o.x + 0.5 + (o.dx || 0), o.y + 0.5, o.light); continue; }
        const cut = this.addCutout(o.key, o.x + 0.5 + (o.dx || 0), o.y + 0.62, (o.scale || 1) * 1.05, o.flipX, o.light);
        if ((o.scale || 1) >= 2) cut.userData.seeThrough = { x: cut.position.x, z: cut.position.z, size: (o.scale || 1) * 1.05, k: 1 }; // e.g. the Universe Rift at the foot of Willowmere
      }
      const outside = root.AVOutskirts?.LAND[m.id]; // the country south of the town (js/outskirts.js)
      // Forest beyond the map edge, with an opening for the exit road.
      if (!m.island) for (let y = -5; y < m.h + 6; y++) for (let x = -6; x < m.w + 6; x++) { // `island`: nothing around it at all (js/reunion.js)
        if (x >= 0 && x < m.w && y >= 0 && y < m.h) continue;
        if (x >= m.w && this.seaEast) continue;
        if (outside && y >= m.h) continue;
        if (y >= m.h && y < m.h + (m.openSouth || 0)) continue; // a meadow, so the forest never stands between the camera and the last street
        if ((m.exitNorth ? y < 0 : y >= m.h) && x >= m.spawn.x - 1 && x <= m.spawn.x + 2) continue;
        if (m.southRoad && y >= m.h && x >= m.southRoad[0] && x <= m.southRoad[1]) continue;
        if (m.surround === 'skyline' || m.surround === 'clouds') continue;
        if (m.surround) { if (rnd() < (m.surround === 'dunes' ? 0.1 : m.surround === 'gloom' ? 0.13 : 0.2) && y < m.h) treeSpots.push([x + 0.5 + (rnd() - 0.5) * 0.5, y + 0.5 + (rnd() - 0.5) * 0.5, 2 + rnd() * 1.4]); continue; }
        if (rnd() < 0.62) treeSpots.push([x + 0.5 + (rnd() - 0.5) * 0.5, y + 0.5 + (rnd() - 0.5) * 0.5, 2 + rnd() * 0.6]);
      }
      const road = [];
      const roadStart = m.exitNorth ? -8 : m.h;
      if (!m.island) for (let y = roadStart; y < roadStart + 8; y++) for (const x of m.exitNorth || m.w === 32 ? [15, 16] : [m.w / 2 - 1, m.w / 2]) road.push([x, y]);
      if (m.southRoad) for (let y = m.h; y < m.h + (outside ? 9 : 14); y++) for (const x of [15, 16]) road.push([x, y]);
      if (road.length) groundSet(road, paved.get(K.PLAZA) || cob);
      if (outside) this.addOutside(m, outside, L, treeSpots, small, (paved.get(K.PLAZA) || cob)[0]);
      this.addTrees(treeSpots.filter(([x, z]) => seen(x - 1.5, z - 1.5, 3, 3, 5)), L, rnd, { dunes: 'palm', drifts: 'fir', gloom: 'bare', heights: 'fir' }[m.surround]);
      if (m.surround === 'skyline') this.addSkyline(m, rnd); else if (m.surround === 'clouds') this.addCloudSea(m, rnd); else if (m.surround) this.addDunes(m, rnd);
      // fences around the grassy back gardens (visual only)
      if (m.fences) small.push([m.fences.flatMap(fenceParts), 0, 0, 0]);
      else if (!m.paving) this.addFences(m, L, rnd);
      if (small.length) S.add(bakeParts(small));
      // ---- characters (player, party followers, NPCs) as shadow-casting cut-outs
      this.actors = new Map();
      // drifting dust motes / fireflies
      const pg = new THREE.BufferGeometry(), pp = [];
      for (let i = 0; i < 160; i++) pp.push(rnd() * m.w, 0.3 + rnd() * 3.5, rnd() * m.h);
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
      this.motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: col(L.night > 0.5 ? '#ffe08a' : '#fff0c8'), size: 0.06, transparent: true, opacity: 0.75, depthWrite: false }));
      S.add(this.motes);
    }

    buildAdventure(m) {
      this.actors = new Map(); this.cutouts = []; this.lampLights = []; this.buildings = [];
      this.flames = []; this.orbits = []; this.modelFlames = []; this.modelRifts = [];
      this.traffic = m.traffic ? root.AVFiveArt.traffic(this.scene, m.traffic) : null;
      this.motes = null; this.treeData = null;
      this.land = !!(Land && m.tileLook); this.air = null;
      if (this.land) { this.sunOff.set(-8, 13, 5.5); this.glints = Land.glints(); this.skyline = Land.skyline(m); this.glints.visible = !m.hangs; this.scene.add(this.glints, this.skyline.group); }
      this.chunks = new Map(); this.chunkIndex = new Map(); this.chunkWindow = null; this.chunkJob = this.streamPosition = null; this.catchUp = false; this.cutWalls = new Set(); this.rocks = new Map();   // rocks: every rock tile on show, see Land.terrainSteps
      this.terrainMaterials = new Map(); this.propMaterials = new Map();
      this.terrainBox = new THREE.BoxGeometry(1, 1, 1);
      this.propPlane = new THREE.PlaneGeometry(1, 1); this.propPlane.translate(0, 0.5, 0);
      this.floorProp = new THREE.PlaneGeometry(1, 1); this.floorProp.rotateX(-Math.PI / 2);
      const index = (object, type) => {
        const key = W.key(Math.floor(object.x / CHUNK), Math.floor(object.y / CHUNK));
        if (!this.chunkIndex.has(key)) this.chunkIndex.set(key, { props: [], buildings: [] });
        this.chunkIndex.get(key)[type].push(object);
      };
      for (const o of this.ex.objs) index(o, 'props');
      for (const b of m.buildings) index(b, 'buildings');
      if (isRoom(m)) {
        this.buildRoom(m);
      } else if (m.kind === 'cave') {
        // The dungeon atlas already has bright lighting baked into its floor ramps.
        const litFloor = m.groundArtSet === 'crystalfront';
        this.explorationLight = new THREE.PointLight(0xffcc89, litFloor ? 0.55 : 1.8, 12, 1.5);
        this.scene.add(this.explorationLight);
        if (!m.outdoor) for (const o of m.objs) {
          if (!o.light) continue;
          const light = new THREE.PointLight(o.light, litFloor ? 0.75 : 2.4, 7, 1.4);
          light.position.set(o.x + 0.5, 1.4, o.y + 0.5);
          this.scene.add(light);
        }
      }
      if (m.club) this.buildClub(m.club);
    }

    buildClub({ floor, lights }) {
      const tiles = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.92, 0.024, 0.92),
        new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), floor.w * floor.h,
      );
      const matrix = new THREE.Matrix4();
      let i = 0;
      for (let y = floor.y; y < floor.y + floor.h; y++) for (let x = floor.x; x < floor.x + floor.w; x++) {
        tiles.setMatrixAt(i, matrix.makeTranslation(x + 0.5, 0.015, y + 0.5));
        tiles.setColorAt(i++, col('#3e214a'));
      }
      this.scene.add(tiles);
      const fixtures = lights.map(({ x, y }) => {
        const light = new THREE.PointLight('#ffffff', 1, 6, 1.5);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial());
        light.position.set(x + 0.5, 2.2, y + 0.5);
        light.add(bulb);
        this.scene.add(light);
        return { light, bulb };
      });
      this.club = { tiles, floor, fixtures, colors: Array.from({ length: 4 }, () => new THREE.Color()) };
    }
    updateClub() {
      const { tiles, floor, fixtures, colors } = this.club;
      const pulse = this.ex.clubPulse ?? 0.5;
      colors.forEach((color, i) => color.set(this.ex.clubColor(i)).multiplyScalar(0.48 + pulse * 0.65));
      let i = 0;
      for (let y = floor.y; y < floor.y + floor.h; y++) for (let x = floor.x; x < floor.x + floor.w; x++) {
        tiles.setColorAt(i++, colors[(x + y * 2) % colors.length]);
      }
      tiles.instanceColor.needsUpdate = true;
      fixtures.forEach(({ light, bulb }, i) => {
        light.color.set(this.ex.clubColor(i + 1));
        bulb.material.color.copy(light.color);
        light.intensity = 0.8 + pulse * 1.5;
      });
    }

    terrainTop(m, x, y, kind = W.get(m, x, y)) {
      if (kind === K.CLIFF && m.roomStyle === 'cellar') return 1.85;
      if (kind === K.CLIFF) return 0.72 + 0.85 * (m.height[W.idx(m, x, y)] || 2);
      if (kind === K.WALL) {
        if (!isRoom(m)) return y < 2 ? 3 : 2.25;
        const face = W.get(m, x, y + 1);
        return face === K.FLOOR || face === K.ROAD || face === K.WATER ? 2.65 : 1.85;
      }
      if (kind === K.WATER) return -0.14;
      return 0;
    }
    makeLadder(l) {
      if (l.secret) return this.makeSecret(l);
      const group = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: '#976343' });
      const dark = new THREE.MeshLambertMaterial({ color: '#181022' });
      const rung = new THREE.MeshLambertMaterial({ color: '#d9a46e' });
      const box = (w, h, d, x, y, z, material) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
        mesh.position.set(x, y, z); mesh.receiveShadow = true; group.add(mesh);
      };
      box(0.72, 0.045, 0.76, 0, 0.018, 0, wood);
      box(0.56, 0.048, 0.62, 0, 0.025, 0, dark);
      for (const side of [-1, 1]) box(0.07, 0.09, 0.66, side * 0.21, 0.055, 0, wood);
      for (let z = -0.23; z <= 0.24; z += 0.15) box(0.4, 0.04, 0.045, 0, 0.065, z, rung);
      const high = l.climb === 'up' ? 1.35 : 0.26;
      for (const side of [-1, 1]) box(0.07, high, 0.07, side * 0.21, high * 0.5, 0.29, wood);
      for (let y = 0.22; y < high; y += 0.23) box(0.4, 0.05, 0.045, 0, y, 0.29, rung);
      group.position.set(l.x + 0.5, 0, l.y + 0.5);
      this.scene.add(group);
      return group;
    }

    /** Furniture that hides a room: itself, the light round it that only first person shows, and the way in behind it.
     *  Godot: an AnimationPlayer sinks the furniture; the light is on a layer only the first-person camera draws. */
    makeSecret(l) {
      const S = root.AVSecretRooms, as = S.SECRETS[l.secret].as, look = S.LOOKS[as], group = new THREE.Group(), wall = as === 'wall', known = this.ex.ladderKnown(l);
      const add = (key, z) => { const from = group.children.length; for (const { geometry, material } of this.caveMeshes(key)) { const mesh = new THREE.Mesh(geometry, material); mesh.userData.shared = true; mesh.position.z = z; mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial; group.add(mesh); } return group.children.slice(from); };
      group.userData.secret = { way: add('hs_way', wall ? 0.04 : -0.25), front: add(look.model, wall ? 0.12 : 0), light: add('hs_light', wall ? 0.2 : as === 'hearth' ? 0.32 : 0.22), down: known ? 1 : 0 };
      group.position.set(l.x + 0.5, 0, l.y + (wall ? 1 : 1.29)); this.scene.add(group);
      return group;
    }
    /** Each frame: sink what has been opened, and show the light only to someone looking for it. */
    updateSecret({ l, mesh }, now) {
      const s = mesh.userData.secret, known = this.ex.ladderKnown(l), first = this.ex.viewMode === 'first';
      if (known && s.down < 1) s.down = Math.min(1, (now - (s.from ??= now)) / 1100);
      for (const part of s.front) { part.position.y = -2.4 * s.down * s.down; part.visible = s.down < 1; }
      for (const part of s.way) part.visible = known;
      for (const part of s.light) { part.visible = first && !known; part.scale.setScalar(1 + Math.sin(now / 260) * 0.012); }
    }

    buildRoom(m) {
      const cellar = m.roomStyle === 'cellar';
      const journey = m.roomStyle === 'journey';
      const stone = m.floorStyle === 'stone';
      const timber = !stone;
      const scene = this.scene;
      // Godot: use a WorldEnvironment and local OmniLight3D fixtures.
      if (m.kind === 'interior') scene.background.set(m.club ? '#171023' : '#201922');
      if (cellar) scene.background.set('#111520');
      scene.fog.color.copy(scene.background);
      if (m.kind === 'interior' || cellar) {
        this.sun.color.set(m.club ? '#b6adf3' : stone ? '#cadaff' : '#fff0d9');
        this.sun.intensity = m.club ? 0.3 : cellar ? 0.57 : 0.68;
        this.sunOff.set(5, 12, 7);
        this.hemi.color.set(stone ? '#a8b8e0' : '#f3d5bb');
        this.hemi.groundColor.set(stone ? '#474456' : '#776179');
        this.hemi.intensity = cellar ? 0.42 : 0.54;
        this.post.uniforms.grade.value.set(1.01, 0.99, 1.04);
        this.post.uniforms.night.value = m.club ? 0.7 : 0.35;
      }
      if (m.roomAir) { // a room of the five worlds brings its own light (js/five_worlds_data.js)
        const A = m.roomAir; scene.background.set(A.sky); scene.fog.color.copy(scene.background); this.sun.color.set(A.sun); this.sun.intensity = A.sunI; this.hemi.color.set(A.hemiS); this.hemi.groundColor.set(A.hemiG); this.hemi.intensity = A.hemiI; this.post.uniforms.grade.value.set(1, 1, 1.02); this.post.uniforms.night.value = A.night;
      }

      const material = (color, texture) => new THREE.MeshLambertMaterial({ color, map: texture });
      const wood = material('#976248', roomSurface('wood', 28));
      const dark = material('#4a2c28');
      const edge = material('#a17b55');
      const metal = material('#494451');
      const masonry = material('#a3a5b0', roomSurface('masonry', 29));
      const linen = material('#e6ccb0');
      const quilt = material(m.shop === 'healer' ? '#699485' : '#526d86');
      const clay = ['#9a663c', '#587e6d', '#9d5b53', '#7f7295', '#cb9a58'].map(color => material(color));
      const inner = material('#251b21');
      const flameMat = new THREE.MeshBasicMaterial({ color: '#ffba62' });
      const coreMat = new THREE.MeshBasicMaterial({ color: '#fff1b2' });
      const materials = [wood, dark, edge, metal, masonry, linen, quilt, ...clay, inner, flameMat, coreMat];
      this.roomProps = new Set();
      const group = new THREE.Group();
      scene.add(group);
      const put = (geometry, mat, x, y, z) => {
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true; mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
      };
      const batches = new Map();
      const addInstance = (type, mat, x, y, z, w, h, d) => {
        if (!batches.has(type)) batches.set(type, new Map());
        const draws = batches.get(type);
        if (!draws.has(mat)) draws.set(mat, []);
        draws.get(mat).push([x, y, z, w, h, d]);
      };
      const box = (mat, x, y, z, w, h, d) => addInstance('box', mat, x, y, z, w, h, d);
      const round = (mat, x, y, z, a, b, h, segments = 10) =>
        addInstance((a / b).toFixed(2) + ':' + segments, mat, x, y, z, b, h, b);
      const random = rng(hash(m.id));
      const barrel = (x, z) => {
        round(wood, x, 0.2, z, 0.31, 0.25, 0.38);
        round(wood, x, 0.55, z, 0.26, 0.31, 0.32);
        round(dark, x, 0.72, z, 0.245, 0.245, 0.035);
        round(metal, x, 0.21, z, 0.315, 0.307, 0.064);
        round(metal, x, 0.54, z, 0.29, 0.30, 0.063);
      };
      const flame = (x, y, z, tint, strength) => {
        const light = strength ? new THREE.PointLight(tint, strength, 6, 1.65) : null;
        if (light) { light.position.set(x, y + 0.14, z); scene.add(light); }
        const glow = put(new THREE.OctahedronGeometry(0.1), flameMat, x, y, z);
        glow.castShadow = false; glow.scale.set(0.9, 1.55, 0.9);
        const core = put(new THREE.OctahedronGeometry(0.065), coreMat, x, y - 0.042, z + 0.028);
        core.castShadow = false;
        this.roomFlames.push({ light, glow, strength, phase: random() * 6.3, y });
      };

      if (cellar) {
        for (const z of [1.22, 1.82]) box(dark, 13.98, 0.052, z, 3.78, 0.10, 0.12);
        for (const z of [1.22, 1.82]) box(wood, 14.0, 0.11, z, 3.82, 0.04, 0.145);
      } else if (m.kind === 'interior' || m.areaKey) {
        const plinth = m.trim ? material(m.trim) : timber ? dark : masonry; if (m.trim) materials.push(plinth);
        for (let y = 0; y < m.h - 1; y++) for (let x = 0; x < m.w; x++) {
          if (W.get(m, x, y) !== K.WALL) continue;
          const below = W.get(m, x, y + 1);
          if (below !== K.FLOOR && below !== K.WATER) continue;
          const z = y + 1;
          box(plinth, x + 0.5, 0.13, z + 0.025, 1, 0.26, 0.12);
          box(plinth, x + 0.5, 2.48, z + 0.01, 1, 0.18, 0.18);
          if (x % 4 === 1 || W.get(m, x - 1, y + 1) === K.WALL) {
            box(plinth, x + 0.1, 1.27, z + 0.04, 0.16, 2.54, 0.18);
          }
        }
      }
      for (const o of this.ex.objs) {
        const { key } = o, x = o.x + 0.5, z = o.wall ? o.y + 1.29 : o.y + 0.53;
        if (o.hides) { this.roomProps.add(o); continue; } // makeSecret draws it
        // Interactive props stay in the normal sprite picking and removal path.
        if (o.act || o.uid) {
          if (o.light) {
            const light = new THREE.PointLight(o.light, journey ? 0.3 : 0.6, 4, 1.65);
            light.position.set(x, 1.2, z); scene.add(light);
          }
          continue;
        }
        if (key === 'f_barrel') {
          barrel(x, z);
        } else if (key === 'f_crate') {
          box(wood, x, 0.29, z, 0.64, 0.58, 0.64);
          for (const offset of [-0.23, 0.23]) {
            box(edge, x + offset, 0.305, z, 0.08, 0.61, 0.66);
            box(edge, x, 0.305, z + offset, 0.66, 0.61, 0.08);
          }
        } else if (key === 'f_bed') {
          box(dark, x, 0.21, z, 0.78, 0.42, 1.14);
          box(linen, x, 0.46, z, 0.68, 0.19, 0.99);
          box(wood, x, 0.53, z - 0.55, 0.78, 0.72, 0.12);
          box(linen, x, 0.6, z - 0.29, 0.47, 0.13, 0.25);
          box(quilt, x, 0.56, z + 0.16, 0.71, 0.09, 0.64);
          box(edge, x, 0.611, z - 0.12, 0.70, 0.015, 0.055);
        } else if (o.counter || key === 'f_counter' || key === 'f_barcounter') {
          box(dark, x, 0.39, z, 0.99, 0.78, 0.69);
          box(wood, x, 0.78, z, 1, 0.13, 0.86);
          box(edge, x, 0.63, z + 0.355, 0.99, 0.04, 0.045);
          if (o.x % 3 === 1) {
            const pot = pick(random, clay);
            round(pot, x + 0.22, 0.95, z - 0.08, 0.1, 0.13, 0.22);
          }
        } else if (key === 'f_table' || key === 'f_stool' || key === 'f_chair') {
          const table = key === 'f_table', size = table ? 0.92 : 0.47, height = table ? 0.72 : 0.43;
          for (const dx of [-0.36, 0.36]) for (const dz of [-0.36, 0.36]) {
            box(dark, x + dx * size, height / 2, z + dz * size, 0.085, height, 0.085);
          }
          box(wood, x, height, z, size, 0.11, size * 0.87);
          if (key === 'f_chair') box(wood, x, 0.65, z - 0.18, 0.46, 0.34, 0.08);
          if (table) {
            box(linen, x, height + 0.06, z + 0.07, 0.34, 0.025, 0.46);
            round(clay[0], x - 0.22, height + 0.12, z - 0.1, 0.10, 0.07, 0.15);
          }
        } else if (key === 'f_potionshelf' || key === 'f_bookshelf' || key === 'f_wardrobe') {
          const height = key === 'f_wardrobe' ? 1.85 : 1.7;
          box(dark, x, height / 2, z - 0.20, 0.91, height, 0.14);
          for (const side of [-1, 1]) box(wood, x + side * 0.42, height / 2, z - 0.04, 0.09, height, 0.42);
          for (const y of [0.14, 0.62, 1.09, height]) box(wood, x, y, z - 0.04, 0.93, 0.08, 0.45);
          if (key === 'f_wardrobe') {
            for (const side of [-1, 1]) {
              box(wood, x + side * 0.2, 0.89, z + 0.16, 0.38, 1.5, 0.07);
              round(edge, x + side * 0.08, 0.89, z + 0.21, 0.035, 0.035, 0.08);
            }
          } else for (const y of [0.69, 1.16]) for (let i = 0; i < 5; i++) {
            const dx = (i - 2) * 0.135, mat = pick(random, clay), h = 0.14 + random() * 0.19;
            if (key === 'f_bookshelf') box(mat, x + dx, y + h / 2, z + 0.015, 0.10, h, 0.18);
            else round(mat, x + dx, y + h / 2, z + 0.015, 0.05, 0.06, h, 7);
          }
        } else if (key === 'f_fireplace' || key === 'f_forge') {
          for (const side of [-1, 1]) box(masonry, x + side * 0.44, 0.58, z, 0.22, 1.16, 0.59);
          box(inner, x, 0.55, z - 0.20, 0.76, 1.05, 0.12);
          box(masonry, x, 1.22, z, 1.13, 0.22, 0.69);
          box(masonry, x, 1.76, z - 0.15, 0.68, 0.88, 0.36);
          box(edge, x, 0.105, z + 0.15, 1.12, 0.21, 0.84);
          for (const dx of [-0.2, 0, 0.19]) flame(x + dx, 0.35, z + 0.14, o.light, dx === 0 ? 1.3 : 0);
        } else if (key === 't_torch' || key === 'f_lamp' || key === 'f_candle' || key === 't_lamp') {
          const height = key === 't_torch' ? 1.46 : (key === 'f_lamp' || key === 't_lamp') ? 1.19 : 0.55;
          round(metal, x, 0.052, z, 0.11, 0.14, 0.10);
          round(key === 'f_candle' ? linen : dark, x, height / 2, z, 0.035, 0.049, height);
          round(edge, x, height, z, 0.11, 0.052, 0.09);
          flame(x, height + 0.13, z, o.light || '#ffc46a', key === 'f_candle' ? 0.32 : cellar ? 0.98 : 0.8);
        } else if (key === 'o_pillar') {
          box(masonry, x, 0.1, z, 0.86, 0.2, 0.86);
          box(masonry, x, 1.17, z, 0.54, 2.1, 0.54);
          box(masonry, x, 2.26, z, 0.75, 0.19, 0.75);
        } else if (key === 'modern_rug_0') {
          const texture = nearest(new THREE.CanvasTexture(root.AVRender.interiorRug(m)));
          const geometry = new THREE.PlaneGeometry(2.94, 1.94);
          geometry.rotateX(-Math.PI / 2);
          const rug = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
            map: texture, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
          }));
          rug.receiveShadow = true;
          rug.position.set(o.x + 1.5, 0.018, o.y + 1);
          scene.add(rug);
        } else if (key.startsWith('modern_shop_') || key.startsWith('modern_rug_')) {
          // The complete rug, counter and stocked shelves are already modeled.
        } else {
          if (o.light) {
            const light = new THREE.PointLight(o.light, journey ? 0.32 : 0.85, 6, 1.65);
            light.position.set(x, 1.2, z); scene.add(light);
          }
          continue;
        }
        this.roomProps.add(o);
      }
      const matrix = new THREE.Matrix4();
      for (const [type, draws] of batches) for (const [mat, instances] of draws) {
        const [ratio, segments] = type.split(':').map(Number);
        const geometry = type === 'box' ? new THREE.BoxGeometry(1, 1, 1) : new THREE.CylinderGeometry(ratio, 1, 1, segments);
        const mesh = new THREE.InstancedMesh(geometry, mat, instances.length);
        instances.forEach(([x, y, z, w, h, d], i) => mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z)));
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      this.roomMaterials = materials;
      const dust = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (W.get(m, x, y) === K.FLOOR && random() < 0.26) dust.push(x + random(), 0.35 + random() * 2.7, y + random());
      }
      const dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
      this.motes = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
        color: cellar ? '#dbcbaf' : '#f4d4ad', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false
      }));
      scene.add(this.motes);
    }

    roomFloor(tiles, m) {
      const positions = [], uv = [], indices = [];
      for (const [x, y] of tiles) {
        const i = positions.length / 3;
        positions.push(x, 0, y, x, 0, y + 1, x + 1, 0, y + 1, x + 1, 0, y);
        uv.push(x / 4, -y / 4, x / 4, -(y + 1) / 4, (x + 1) / 4, -(y + 1) / 4, (x + 1) / 4, -y / 4);
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices); geo.computeVertexNormals();
      const floor = new THREE.Mesh(geo, this.terrainMaterial(m, this.lightBiome, K.FLOOR));
      floor.receiveShadow = true;
      floor.userData.roomFloor = true;
      return floor;
    }

    terrainMaterial(m, biome, kind, art, paved, variant) {
      if (paved) {  // a portal town's own ground (js/world_quest_data.js `paving`), as the 2D view draws it
        const id = `${m.id}|${kind}|${variant}`;
        if (!this.terrainMaterials.has(id)) this.terrainMaterials.set(id, new THREE.MeshLambertMaterial({ map: canvasTex(PX, PX, (g, w, h) => root.AVTownArt.paving(g, w, h, paved, variant)) }));
        return this.terrainMaterials.get(id);
      }
      const key = art ? `${m.groundArtSet || 'verdant'}:${art}` : `${biome}:${kind}`, L = LOOK[biome] || LOOK.outskirts;
      if (!this.terrainMaterials.has(key)) {
        const floors = { wood: ['#926342', '#a37350', '#ad7d55', '#815638'], tatami: ['#bc9e68', '#b09561', '#c9ac75', '#a48655'] };
        let palette = L.grass;
        if (kind === K.WATER) palette = biome === 'ember' ? ['#d64c22', '#e56128', '#ff8e3c', '#a83418'] : ['#315c84', '#366b95', '#5a98b8', '#234a74'];
        else if (kind === K.FLOOR || kind === K.BRIDGE) palette = floors[kind === K.BRIDGE ? 'wood' : m.floorStyle] || L.stone;
        else if (kind === K.ROAD) palette = [...L.dirt, L.dirt[0]];
        else if ([K.PLAZA, K.CLIFF, K.WALL, K.BLDG].includes(kind)) palette = L.stone;
        else if (kind === K.GATE) palette = ['#9972ad', '#b18bc0', '#c5a2d4', '#77578d'];
        else if (m.areaLabels && kind === K.TALL) palette = ['#4f8a3f', '#36743e', '#79ac50', '#2e6236'];
        const roomSurfaceStyle = !art && isRoom(m) && (kind === K.FLOOR ? (m.floorStyle || 'wood')
          : kind === K.WALL || (m.roomStyle === 'cellar' && kind === K.CLIFF)
            ? m.wallStyle || (m.floorStyle === 'stone' ? 'masonry' : 'plaster') : null);
        const texture = roomSurfaceStyle ? roomSurface(roomSurfaceStyle, hash(key)) : grassTex({ grass: palette }, hash(key));
        if (roomSurfaceStyle && kind !== K.FLOOR) texture.repeat.set(0.5, 1);
        if (art) {
          const draw = () => {
            const g = texture.image.getContext('2d');
            g.imageSmoothingEnabled = false;
            if (root.AVRender.drawGroundArt(g, art, 0, 0, texture.image.width, texture.image.height, m.groundArtSet)) texture.needsUpdate = true;
          };
          const sheet = root.AVRender.groundArtSheet(m.groundArtSet);
          if (sheet.complete) draw();
          else sheet.addEventListener('load', draw, { once: true });
        }
        const glowSheet = art && root.AVRender.groundGlowSheet(m.groundArtSet);
        let glow = {};
        if (glowSheet) {  // circuit lines, data streams and crystal shards glow in 3D too
          const emissive = canvasTex(16, 16, () => {});
          const paint = () => { const g = emissive.image.getContext('2d'); g.imageSmoothingEnabled = false; if (root.AVRender.drawGroundArt(g, art, 0, 0, 16, 16, m.groundArtSet, true)) emissive.needsUpdate = true; };
          if (glowSheet.complete) paint(); else glowSheet.addEventListener('load', paint, { once: true });
          glow = { emissive: col('#ffffff'), emissiveMap: emissive, emissiveIntensity: 0.18 + L.night * 0.8 };
        }
        this.terrainMaterials.set(key, new THREE.MeshLambertMaterial({ map: texture, ...glow }));
      }
      return this.terrainMaterials.get(key);
    }

    buildChunk(m, cx, cy, indexed, land) {
      const group = new THREE.Group(), terrain = [], walls = new Map(), bins = new Map();
      const append = (bins, key, data) => { if (!bins.has(key)) bins.set(key, []); bins.get(key).push(data); };
      const matrix = new THREE.Matrix4(), roomTiles = [];
      if (land) { terrain.push(...land.meshes); if (land.meshes.length) group.add(...land.meshes); for (const [k, wall] of land.walls) walls.set(k, wall); }
      else for (let y = cy * CHUNK; y < Math.min(m.h, (cy + 1) * CHUNK); y++) for (let x = cx * CHUNK; x < Math.min(m.w, (cx + 1) * CHUNK); x++) {
        const kind = W.get(m, x, y);
        const art = m.groundArt?.[W.idx(m, x, y)];
        if (isRoom(m) && kind === K.FLOOR && !art) {
          roomTiles.push([x, y]);
        } else if (m.roomStyle === 'cellar' && kind === K.CLIFF &&
          ![[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => W.get(m, x + dx, y + dy) === K.FLOOR)) {
          continue;
        } else if (kind !== K.VOID) {
          append(bins, this.terrainMaterial(m, m.biomeAt(x, y), kind, art, root.AVTownArt?.pavingFor(m, kind), (x * 7 + y * 13) % 5), [x, y, this.terrainTop(m, x, y, kind)]);
        }
      }
      if (roomTiles.length) {
        const floor = this.roomFloor(roomTiles, m);
        terrain.push(floor); group.add(floor);
      }
      for (const [material, tiles] of bins) {
        const mesh = new THREE.InstancedMesh(this.terrainBox, material, tiles.length);
        tiles.forEach(([x, y, top], i) => {
          const height = top + 0.34;
          matrix.makeScale(1, height, 1).setPosition(x + 0.5, top - height / 2, y + 0.5);
          mesh.setMatrixAt(i, matrix);
          if (top > 1.5) walls.set(W.key(x, y), { mesh, i, x, y, top, visibleTop: top });
        });
        mesh.receiveShadow = true; mesh.userData.shared = true; terrain.push(mesh); group.add(mesh);
      }
      const sprites = new Map(), rocks = new Map(), landmarks = [], marks = [];
      for (const o of indexed?.props || []) {
        if (o.veil) continue; // only stops the player (js/five_worlds.js)
        if (land && o.landmark) { if (o.key !== 'none') { const mark = Land.landmark(o); marks.push(mark); group.add(mark.group); } continue; }
        if (this.roomProps?.has(o)) continue;
        if (o.model && root.AVBastionModels) { const built = root.AVBastionModels.make(o.model, o.look); this.modelFlames?.push(...(built.userData.flames || [])); if (built.userData.rift) this.modelRifts?.push(built); built.position.set(o.x + 0.5 + (o.dx || 0), this.terrainTop(m, o.x, o.y), o.y + 0.5 + (o.dz || 0)); built.rotation.y = o.turn || 0; group.add(built); continue; }
        if (o.built) continue; // its town stands here
        if (o.many && root.AVAreaProps?.MODELS[o.key]) { append(rocks, o.key, o); continue; } // one mesh for all its copies
        if (o.solid && root.AVTownArt?.models[o.key] && !root.AVTownArt.models[`${o.key}_gate`]) { // a story battle's place: one mesh, see-through while the party stands behind it
          const place = bakeParts([[root.AVTownArt.models[o.key], 0, 0, 0]], true); place.scale.setScalar(o.size); place.position.set(o.x + 0.5, this.terrainTop(m, o.x, o.y), o.y + 0.95 - 0.45 * o.size); group.add(place); // its front stays put, it grows away from the ring
          marks.push({ group: place, fade(target, off) { const dz = place.position.z - target.z, hides = !off && dz > 0.6 && dz < 5 * o.size && Math.abs(place.position.x - target.x) < 2.2 * o.size; place.material.opacity += ((hides ? 0.3 : 1) - place.material.opacity) * 0.2; } });
          continue;
        }
        if (o.solid && root.AVTownArt?.models[o.key]) { // a town by the road: one mesh, and its name over the gate
          const Art = root.AVTownArt.models, town = new THREE.Group(), gate = new THREE.Group(), name = signBoard(o.title, 1.9, 0.36, o.key === 'nh_town' ? '#ff5fa8' : ''), arch = bakeParts([[Art[`${o.key}_gate`], 0, 0, 0]], true);
          town.position.set(o.x + 0.5, this.terrainTop(m, o.x, o.y), o.y + 0.5); name.position.set(0, 1.98, 0.14); gate.add(arch, name); town.add(bakeParts([[Art[o.key], 0, 0, 0]]), gate); group.add(town);
          const mats = [arch.material, ...name.material];
          marks.push({ group: town, fade(target, off) { const dz = town.position.z - target.z, hides = !off && dz > 0.2 && dz < 4.5 && Math.abs(town.position.x - target.x) < 2; for (const mat of mats) mat.opacity += ((hides ? 0.22 : 1) - mat.opacity) * 0.2; } });
          continue;
        }
        const cave = root.AVCaveProps, solid = o.key === 'cave_door' && !m.mapSites ? cave?.mouthFor(m.biomeAt(o.x, o.y + 1), o.look) : o.key;
        if (cave?.has(solid)) {
          append(rocks, solid, o);
          if (o.key === 'cave_door' && o.name) { const { y, z, w, h } = cave.BOARD, k = o.scale || 1, name = signBoard(o.name, w, h); name.scale.setScalar(k); name.position.set(o.x + 0.5, this.terrainTop(m, o.x, o.y) + y * k, o.y + 0.5 + z * k); group.add(name); } // its name over the way in
          continue;
        }
        const model = (m.kind !== 'world' || o.key === 't_bench') && root.AVTownArt?.models[o.key]; // the overworld's benches are modelled too
        if (model) {
          const top = this.terrainTop(m, o.x, o.y), built = this.landmarkGroup(model, o.x + 0.5 + (o.dx || 0), top, o.y + 0.5);
          if (o.light) { const pl = new THREE.PointLight(col(o.light), 0.45 + this.L.night * 0.9, 6, 1.7); pl.position.set(0, 1.8, 0.8); built.add(pl); }
          group.add(built); landmarks.push(built);
          continue;
        }
        let key = o.town != null ? 'sign_guild' : o.key;
        if (m.mapSites && key === 'cave_door') key = 'lm_cave';
        const dry = W.get(m, o.x, o.y) !== K.WATER && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => W.get(m, o.x + dx, o.y + dy) !== K.WATER);
        const art = m.kind === 'world' && dry && root.AVEgypt.isDesert(m.areaAt?.(o.x, o.y)) ? root.AVEgypt.pick(key, o.x, o.y) : null;
        if (art) key = `egypt_${art}`;
        if (META.frames[key] || root.AVCustom?.has(key) || key.startsWith('egypt_') || key.startsWith('modern_rug_') || key.startsWith('modern_shop_')) append(sprites, `${key}|${!!o.flipX}|${!!o.flat}`, o);
      }
      const dark = [];
      const props = new Map(), billboards = [];
      for (const [id, objects] of sprites) {
        const [key, flip, flat] = id.split('|');
        if (land && Land.TREES[key]) {
          const { mesh, facing } = Land.trees(Land.TREES[key], objects, m);
          objects.forEach((o, i) => { if (o.act || o.uid) props.set(o, { mesh, i }); });
          billboards.push({ mesh, facing, solid: true }); group.add(mesh); continue;
        }
        if (!this.propMaterials.has(id)) {
          const map = key.startsWith('egypt_') ? root.AVEgypt.texture(THREE, key.slice(6)) : spriteTex(key, flip === 'true');
          const glow = key === 'azure_nexus' || key === 'ember_nexus' || key === 'lm_portal' ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.8 }
            : m.kind === 'journey' ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 } : {};  // street furniture faces away from the sun
          this.propMaterials.set(id, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, ...glow }));
        }
        const mesh = new THREE.InstancedMesh(flat === 'true' ? this.floorProp : land ? this.litPlane() : this.propPlane, this.propMaterials.get(id), objects.length);
        const facing = [];
        objects.forEach((o, i) => {
          const size = key === 'egypt_pyramid' ? 1.85 : key === 'egypt_pillar' ? 1.65 : key === 'egypt_vase' ? 0.9 : o.scale || 1;
          const hanging = isRoom(m) && o.wall;
          const top = hanging ? 1 : (land && W.get(m, o.x, o.y) === K.CLIFF ? Land.rockTop(m, o.x, o.y) - 0.1 : land ? 0 : this.terrainTop(m, o.x, o.y)) + (o.flat ? 0.025 : 0);
          const z = hanging ? o.y + 1.13 : o.y + 0.58;
          const width = key === 'egypt_pillar' ? size * 35 / 83 : key === 'egypt_pyramid' ? size * 138 / 130 : size;
          matrix.makeScale(width, size, size).setPosition(o.x + 0.5, top, z);
          mesh.setMatrixAt(i, matrix);
          if (flat !== 'true' && !hanging) facing.push({ x: o.x + 0.5, y: top, z, width, size, tree: !!o.tree || (size >= 1.9 && !o.act && !o.uid), low: !!o.block && !o.act && !o.uid, cut: 1, i });
          if (o.act || o.uid) props.set(o, { mesh, i });
          if (land && flat !== 'true') dark.push([o.x + 0.5, top, z, Math.max(0.6, width * 0.8)]);
        });
        if (facing.length) billboards.push({ mesh, facing, lastX: NaN, lastZ: NaN, turned: false });
        mesh.userData.shared = true; group.add(mesh);
      }
      for (const [key, objects] of rocks) { // ore, cave mouths and what stands in a cave: one mesh a kind, and a second for its glowing parts
        const meshes = this.caveMeshes(key).map(({ geometry, material }) => { const mesh = new THREE.InstancedMesh(geometry, material, objects.length); mesh.userData.shared = true; mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial; group.add(mesh); return mesh; });
        const spin = new THREE.Quaternion(), up = V3(0, 1, 0);
        objects.forEach((o, i) => {
          const size = o.many ? o.size || 1 : o.scale || 1, turn = o.key === 'cv_rail' ? Math.PI / 2 : o.ore ? (hash(`${o.x}:${o.y}`) % 100 / 100 - 0.5) * 0.9 : o.turn || 0; // ore keeps its good side to the camera
          matrix.compose(V3(o.x + 0.5 + (o.dx || 0), land ? (W.get(m, o.x, o.y) === K.WATER ? -0.1 : 0) : this.terrainTop(m, o.x, o.y), o.y + 0.5 + (o.dz || 0)), spin.setFromAxisAngle(up, turn), V3(size, size, size));
          for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
          if (o.uid) props.set(o, { mesh: meshes[0], i, also: meshes.slice(1) });
          if (land && o.ore) dark.push([o.x + 0.5, 0, o.y + 0.5, 1.1]);
          if (o.light && m.kind !== 'cave') { const lamp = new THREE.PointLight(col(o.light), 0.8, 6, 1.7); lamp.position.set(o.x + 0.5, 1.4, o.y + 0.9); group.add(lamp); }
        });
      }
      if (dark.length) group.add(Land.shadows(dark));
      const buildings = [];
      for (const b of indexed?.buildings || []) {
        this.addBuilding(b, W.THEMES[b.theme] || W.THEMES.timber, LOOK[land ? m.lookAt(b.x, b.y) : m.biomeAt(b.x, b.y)] || this.L, rng(hash(`${b.x}:${b.y}`)));
        const entry = this.buildings.at(-1);
        group.add(...entry.parts);
        buildings.push(entry);
      }
      this.scene.add(group);
      return { cx, cy, group, terrain, walls, props, buildings, billboards, landmarks, marks, rock: land?.blocks || [] };
    }

    /** A cave prop baked once for the page: its solid parts, and its glowing parts, which no shade darkens. */
    caveMeshes(key) {
      const kept = CAVE_MESHES.get(key); if (kept) return kept;
      const parts = (root.AVCaveProps.MODELS[key] || root.AVAreaProps.MODELS[key])[1], made = [parts.filter(p => !p[6]?.glow), parts.filter(p => p[6]?.glow)].map((list, i) => {
        if (!list.length) return null; const mesh = bakeParts([[list, 0, 0, 0]]); if (i) mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true }); return mesh;
      }).filter(Boolean);
      CAVE_MESHES.set(key, made); return made;
    }
    /** An upright prop that takes light like the ground it stands on (a plain cut-out is lit from behind here and goes black). */
    litPlane() {
      if (!this.propLit) { this.propLit = this.propPlane.clone(); const n = this.propLit.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
      return this.propLit;
    }
    /** Sky, fog and sun of the open world: the average of the looks around the player, eased over about 1.5 seconds.
     *  Godot: tween a WorldEnvironment and the DirectionalLight3D. */
    easeAir(m, now) {
      const want = this.airGoal || (this.airGoal = { sky: new THREE.Color(), sun: new THREE.Color(), hemiS: new THREE.Color(), hemiG: new THREE.Color() }), c = this.airColor || (this.airColor = new THREE.Color()), p = this.ex.p;
      const colors = ['sky', 'sun', 'hemiS', 'hemiG'], numbers = ['sunI', 'hemiI', 'night', 'lampI'], sum = [0, 0, 0, 0], grade = [0, 0, 0]; let n = 0;
      for (const k of colors) want[k].setRGB(0, 0, 0);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
        const name = m.lookAt(Math.round(p.px) + a * 3, Math.round(p.py) + b * 3), L = LOOK[name] || LOOK.outskirts, O = OPEN_AIR[name] || L; n++;
        for (const k of colors) { c.set(O[k] || L[k]); want[k].r += c.r; want[k].g += c.g; want[k].b += c.b; }
        numbers.forEach((k, i) => { sum[i] += O[k] ?? L[k]; }); L.grade.forEach((v, i) => { grade[i] += v; });
      }
      // the painted ground already carries each land's colour, so the light only leans that way
      for (const q of colors) want[q].multiplyScalar(1 / n);
      const hour = m.airAt?.(Math.round(p.px), Math.round(p.py)) || m.hourAir; // a place in the five worlds, or an expansion area has its own hour of the night: that is its air, whatever the ground
      if (hour?.sky) { colors.forEach(q => want[q].set(hour[q])); numbers.forEach((q, i) => { sum[i] = hour[q] * n; }); if (m.airAt) { want.sun.lerp(c.set('#fff8ee'), 0.5); want.hemiS.lerp(c.set('#eef0fa'), 0.55); want.hemiG.lerp(c.set('#8f8c8c'), 0.4); sum[0] *= 0.84; sum[1] *= 0.84; } } else {
      want.sun.lerp(c.set('#fffaf0'), 0.72); sum[0] *= 0.8; sum[1] *= 0.96; want.hemiS.lerp(c.set('#f4f6ff'), 0.55); want.hemiG.lerp(c.set('#a3a295'), 0.6);
      }
      for (let i = 0; i < 3; i++) grade[i] = lerp(grade[i] / n, 1, 0.65) * n;
      const first = !this.air, A = this.air || (this.air = { sky: new THREE.Color(), sun: new THREE.Color(), hemiS: new THREE.Color(), hemiG: new THREE.Color(), n: [0, 0, 0, 0], grade: [0, 0, 0], t: now });
      const k = first ? 1 : 1 - Math.exp(-Math.min(60, now - A.t) / 500); A.t = now;
      for (const q of colors) A[q].lerp(want[q], k);
      A.n = A.n.map((v, i) => v + (sum[i] / n - v) * k); A.grade = A.grade.map((v, i) => v + (grade[i] / n - v) * k);
      this.scene.background.copy(A.sky); this.scene.fog.color.copy(A.sky); this.sun.color.copy(A.sun); this.hemi.color.copy(A.hemiS); this.hemi.groundColor.copy(A.hemiG);
      [this.sun.intensity, this.hemi.intensity] = A.n; this.post.uniforms.grade.value.set(...A.grade); this.post.uniforms.night.value = A.n[2];
      this.L = { ...(LOOK[m.lookAt(p.x, p.y)] || LOOK.outskirts), night: A.n[2], lampI: A.n[3] };
      this.glints.position.x = Math.round(p.px / 4) * 4; this.glints.position.z = Math.round(p.py / 4) * 4;
      this.glints.material.map.offset.set(now / 26000 % 1, Math.sin(now / 5200) * 0.004);
    }

    syncChunks(m) {
      // Keep the whole visible frustum resident, including the distant ground in the low view.
      const camera = this.camera, far = this.scene.fog.far;
      const p = camera.projectionMatrix.elements, bounds = new THREE.Box3();
      for (const depth of [camera.near, far]) {
        const clipW = p[15] - p[11] * depth, halfX = clipW / p[0], halfY = clipW / p[5];
        for (const dx of [-halfX, halfX]) for (const dy of [-halfY, halfY]) {
          bounds.expandByPoint(V3(dx, dy, -depth).applyMatrix4(camera.matrixWorld));
        }
      }
      // Predict one half-section ahead without loading a full extra ring. Keep
      // the last heading at rest so stopping does not discard a partly painted strip.
      const initial = !this.chunks.size;
      const pos = camera.position, last = this.streamPosition;
      if (!last) this.streamPosition = { x: pos.x, z: pos.z, dx: 0, dz: 0 };
      else if (Math.abs(pos.x - last.x) + Math.abs(pos.z - last.z) > 0.08) {
        const dx = pos.x - last.x, dz = pos.z - last.z;
        // A teleport has no travel time to hide painting. Catch up at the
        // original one-section-per-frame rate until the new view is complete.
        if (Math.max(Math.abs(dx), Math.abs(dz)) > CHUNK / 2) this.catchUp = true;
        last.dx = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0;
        last.dz = last.dx ? 0 : Math.sign(dz);
        last.x = pos.x; last.z = pos.z;
      }
      const margin = 6, lead = this.land && !initial && !this.catchUp ? CHUNK / 2 : 0;
      const aheadX = lead * this.streamPosition.dx, aheadZ = lead * this.streamPosition.dz;
      const minX = Math.max(0, Math.floor((bounds.min.x - margin + Math.min(0, aheadX)) / CHUNK));
      const maxX = Math.min(Math.ceil(m.w / CHUNK) - 1, Math.floor((bounds.max.x + margin + Math.max(0, aheadX)) / CHUNK));
      const minY = Math.max(0, Math.floor((bounds.min.z - margin + Math.min(0, aheadZ)) / CHUNK));
      const maxY = Math.min(Math.ceil(m.h / CHUNK) - 1, Math.floor((bounds.max.z + margin + Math.max(0, aheadZ)) / CHUNK));
      // Keep four tiles of hysteresis behind the camera when reversing.
      const exit = margin + 4;
      const left = Math.min(minX, Math.floor((bounds.min.x - exit) / CHUNK)), right = Math.max(maxX, Math.floor((bounds.max.x + exit) / CHUNK));
      const back = Math.min(minY, Math.floor((bounds.min.z - exit) / CHUNK)), front = Math.max(maxY, Math.floor((bounds.max.z + exit) / CHUNK));
      const windowKey = `${minX},${maxX},${minY},${maxY}:${left},${right},${back},${front}`;
      if (this.chunkWindow !== windowKey) {
        this.chunkWindow = windowKey;
        // Replace stale requests when the camera turns, even mid-load.
        this.pendingChunks = [];
        this.retiringChunks = [];
        for (let cy = minY; cy <= maxY; cy++) for (let cx = minX; cx <= maxX; cx++) {
          const key = W.key(cx, cy);
          if (this.chunks.has(key)) continue;
          const dx = (cx + 0.5) * CHUNK - camera.position.x;
          const dz = (cy + 0.5) * CHUNK - camera.position.z;
          this.pendingChunks.push({ key, cx, cy, distance: dx * dx + dz * dz });
        }
        // On phone returns, build the ground around the party first. The
        // normal streaming queue fills in the distance on subsequent frames.
        if (initial && LOW_END_WORLD && this.ex.o?.afterBattle) {
          const { x, y } = this.ex.p;
          for (const job of this.pendingChunks) {
            const dx = (job.cx + 0.5) * CHUNK - x, dy = (job.cy + 0.5) * CHUNK - y;
            job.distance = dx * dx + dy * dy;
          }
        }
        this.pendingChunks.sort((a, b) => b.distance - a.distance);
        for (const [key, { cx, cy }] of this.chunks) {
          if (cx < left || cx > right || cy < back || cy > front) this.retiringChunks.push(key);
        }
      }
      // Godot: build terrain in slices, then attach the complete MultiMesh.
      // On travel frames limit CPU work, including expensive shoreline painting.
      // Preserve a complete first view. Never interleave two unfinished sections.
      const sliced = this.land && !initial && !this.catchUp;
      const deadline = sliced ? performance.now() + 3 : Infinity;
      // Keep retirement moving even on an uninterrupted sprint.
      if (this.retiringChunks.length) {
        const key = this.retiringChunks.pop();
        this.dropChunk(key, this.chunks.get(key));
      }
      while (this.pendingChunks.length) {
        const next = this.pendingChunks.at(-1);
        const { key, cx, cy } = next;
        let land = null;
        if (this.land) {
          if (this.chunkJob?.key !== key) this.chunkJob = { key, steps: Land.terrainSteps(m, cx, cy, this.rocks) };
          let part;
          do {
            part = this.chunkJob.steps.next();
            if (!part.done && sliced && performance.now() >= deadline) return;
          } while (!part.done);
          land = part.value;
          this.chunkJob = null;
        }
        this.pendingChunks.pop();
        this.chunks.set(key, this.buildChunk(m, cx, cy, this.chunkIndex.get(key), land));
        if (!initial || (LOW_END_WORLD && this.ex.o?.afterBattle && this.chunks.size >= 4)) return;
      }
      this.chunkJob = null;
      this.catchUp = false;
    }

    faceScenery(first) {
      const matrix = new THREE.Matrix4(), camera = this.camPos;
      for (const chunk of this.chunks.values()) for (const batch of chunk.billboards) {
        if (batch.solid || !first && !batch.turned) continue;
        if (first && Math.abs(camera.x - batch.lastX) < 0.025 && Math.abs(camera.z - batch.lastZ) < 0.025) continue;
        batch.facing.forEach((p, i) => {
          matrix.makeRotationY(first ? Math.atan2(camera.x - p.x, camera.z - p.z) : 0);
          matrix.scale(V3(p.width * p.cut, p.size * p.cut, p.size * p.cut));
          matrix.setPosition(p.x, p.y, p.z);
          batch.mesh.setMatrixAt(i, matrix);
        });
        batch.mesh.instanceMatrix.needsUpdate = true;
        batch.turned = first; batch.lastX = camera.x; batch.lastZ = camera.z;
      }
    }

    /** Upright billboards (trees, and large landmarks that are not interactive) shrink out of the line between the camera and the party,
     *  like the town's 3D trees in cutTrees. Low ones (gravestones) only matter to the lower landmark camera. Godot: the same fade on the scenery MultiMesh instances. */
    cutSceneryTrees(target, offset, first) {
      const smooth = THREE.MathUtils.smoothstep, matrix = new THREE.Matrix4(), low = first ? 0 : this.landmarkView(this.ex.map, this.ex.p);
      for (const chunk of this.chunks.values()) for (const batch of chunk.billboards) {
        let dirty = false;
        for (const p of batch.facing) {
          // what stands on lowered rock goes down with it
          const under = this.land && (p.home ??= p.y) > 0.05 ? this.rocks.get(W.key(Math.floor(p.x), Math.floor(p.z))) : null, y = under ? p.home * (under.share ?? 1) : p.y, sunk = Math.abs(y - p.y) > 0.002; p.y = y;
          const fades = p.tree || p.low && (low || p.cut < 1); if (!fades && !sunk) continue;
          const gap = p.z - target.z, along = gap / (offset.z || 1);
          const across = Math.abs(p.x - target.x - offset.x * along);
          const cut = smooth(gap, 0, 0.65) * (1 - smooth(along, 0.9, 1.05)) * (1 - smooth(across, 0.45 * p.size, 1.4 * p.size));
          const want = first || !fades ? 1 : 1 - (batch.solid ? 0.985 : 0.92) * cut * (p.tree ? 1 : low);
          if (Math.abs(p.cut - want) < 0.002 && !sunk) continue;
          p.cut += (want - p.cut) * 0.24;
          if (batch.solid) Land.place(matrix, p);
          else matrix.makeRotationY(first ? Math.atan2(this.camPos.x - p.x, this.camPos.z - p.z) : 0).scale(V3(p.width * p.cut, p.size * p.cut, p.size * p.cut)).setPosition(p.x, p.y, p.z);
          batch.mesh.setMatrixAt(p.i, matrix); dirty = true;
        }
        if (dirty) batch.mesh.instanceMatrix.needsUpdate = true;
      }
    }

    cutTerrain(ray, distance, first) {
      const walls = new Set(), checked = new Set(), box = new THREE.Box3(), hit = V3(0, 0, 0), matrix = new THREE.Matrix4();
      if (!first) for (let step = 0; step < distance; step += 0.35) {
        ray.at(step, hit);
        const cx = Math.floor(hit.x), cy = Math.floor(hit.z);
        for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
          const key = W.key(x, y);
          if (checked.has(key)) continue;
          checked.add(key);
          const wall = this.chunks.get(W.key(Math.floor(x / CHUNK), Math.floor(y / CHUNK)))?.walls.get(key);
          if (!wall) continue;
          box.min.set(x - 0.62, 0, y - 0.62); box.max.set(x + 1.62, wall.top, y + 1.62);
          if (ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < distance) walls.add(wall);
        }
      }
      const restore = new Set(), foreground = new Set();
      if (!first && this.ex.map.kind === 'interior') {
        const y = this.ex.map.h - 1;
        for (let x = 0; x < this.ex.map.w; x++) {
          const wall = this.chunks.get(W.key(Math.floor(x / CHUNK), Math.floor(y / CHUNK)))?.walls.get(W.key(x, y));
          if (wall) foreground.add(wall);
        }
      }
      // rock between the party and the camera sinks in a wide, soft bowl; a notch only as wide as the sightline leaves walls beside it
      const bowl = new Map(), lowered = [];
      if (!first && this.land && this.ex.viewMode === 'centered') {
        const p = this.ex.p, wide = this.camera.aspect < 0.8 ? [2, 0.25] : [4, 0.6], y0 = Math.round(p.py), x0 = Math.round(p.px);
        for (let y = y0 + 1; y <= y0 + 12; y++) for (let x = x0 - 13; x <= x0 + 13; x++) {
          const wall = this.rocks.get(W.key(x, y)); if (!wall?.lower) continue;
          const off = Math.abs(x - p.px) - wide[0] - wide[1] * (y - p.py), t = clamp(off / 3, 0, 1); if (t < 1) bowl.set(wall, 0.28 + Math.max(0, wall.top - 0.28) * t * t * (3 - 2 * t));
        }
      }
      for (const wall of new Set([...this.cutWalls, ...walls, ...foreground, ...bowl.keys()])) {
        const { mesh, i, x, y, top } = wall;
        const frontWall = !first && foreground.has(wall);
        const goal = walls.has(wall) ? 0.28 : frontWall ? 0.68 : bowl.get(wall) ?? top;
        const current = wall.visibleTop;
        wall.visibleTop = first || Math.abs(goal - current) < 0.015 ? goal : current + (goal - current) * 0.32;
        if (wall.visibleTop !== top) restore.add(wall);
        if (current === wall.visibleTop) continue;
        if (wall.lower) { wall.lower(wall.visibleTop); lowered.push(wall); continue; }
        const h = wall.visibleTop + 0.34;
        matrix.makeScale(1, h, 1).setPosition(x + 0.5, wall.visibleTop - h / 2, y + 0.5);
        mesh.setMatrixAt(i, matrix); mesh.instanceMatrix.needsUpdate = true;
      }
      if (lowered.length) Land.settleAll(this.rocks, lowered);
      this.cutWalls = restore;
    }

    dropChunk(key, chunk) {
      for (const wall of chunk.walls.values()) this.cutWalls.delete(wall);
      chunk.landmarks.forEach(built => this.dropLandmark(built));
      if (chunk.rock.length) Land.forget(this.rocks, chunk.rock);
      const held = o => { for (; o; o = o.parent) if (o === chunk.group) return true; return false; };
      if (this.modelRifts?.length) this.modelRifts = this.modelRifts.filter(o => !held(o)); if (this.modelFlames?.length) this.modelFlames = this.modelFlames.filter(o => !held(o));
      this.disposeObjects(chunk.group);
      chunk.group.removeFromParent();
      this.chunks.delete(key);
      if (chunk.buildings.length) this.buildings = [...this.chunks.values()].flatMap(c => c.buildings);
    }
    /** An object's `key` changed (a landmark after its quest): build its part of the map again on the next frame. */
    refreshObject(o) {
      if (!this.adventure || !this.chunks) return;
      const key = W.key(Math.floor(o.x / CHUNK), Math.floor(o.y / CHUNK)), chunk = this.chunks.get(key);
      if (chunk) { this.dropChunk(key, chunk); this.chunkWindow = null; }
    }
    /** Something came back to the map (js/explore.js syncObj). */
    addObject(o) {
      if (!this.scene) return; // the graphics are gone for now: the whole place is built from ex.objs when they come back
      if (!this.adventure) { // a town is built once: stand it up there. Its light is a spare lamp, because a new one compiles every shader again
        if (!o.key || o.key === 'none') return; // the rift's second tile only blocks the way
        const model = o.model && root.AVBastionModels, mesh = model ? this.addModel(model, o) : this.addCutout(o.key, o.x + 0.5 + (o.dx || 0), o.y + 0.62, (o.scale || 1) * 1.05, o.flipX), lamp = this.spareLamps.pop();
        if (!model && (o.scale || 1) >= 2) mesh.userData.seeThrough = { x: mesh.position.x, z: mesh.position.z, size: (o.scale || 1) * 1.05, k: 1 };
        if (lamp) { lamp.color.set(o.light || '#ffffff'); lamp.distance = 7; lamp.decay = 1.7; lamp.position.set(o.x + 0.5 + (o.dx || 0), 1.4, o.y + 1.2); lamp.intensity = this.L.lampI * 0.7; }
        return mesh;
      }
      const indexed = this.chunkIndex.get(W.key(Math.floor(o.x / CHUNK), Math.floor(o.y / CHUNK)));
      if (indexed && !indexed.props.includes(o)) indexed.props.push(o);
      this.refreshObject(o);
    }
    removeObject(o) {
      if (!this.adventure) return;
      const key = W.key(Math.floor(o.x / CHUNK), Math.floor(o.y / CHUNK));
      const indexed = this.chunkIndex.get(key);
      if (indexed) indexed.props = indexed.props.filter(prop => prop !== o);
      const chunk = this.chunks.get(key), prop = chunk?.props.get(o);
      if (!prop && chunk && (o.model || root.AVTownArt?.models[o.key])) return this.refreshObject(o); // a solid model is part of its chunk
      if (prop) {
        prop.mesh.setMatrixAt(prop.i, new THREE.Matrix4().makeScale(0, 0, 0));
        prop.mesh.instanceMatrix.needsUpdate = true;
        for (const mesh of prop.also || []) { mesh.setMatrixAt(prop.i, new THREE.Matrix4().makeScale(0, 0, 0)); mesh.instanceMatrix.needsUpdate = true; }
      }
    }
    /** Does a building between the party and the camera fill the lower screen? True when its far top edge, drawn on the screen,
     *  comes up past the lower third across the middle. Godot: the same test with Camera3D.unproject_position. */
    fillsView(bd, tgt) {
      if (bd.z0 < tgt.z + 0.5 || bd.x1 < tgt.x - 6 || bd.x0 > tgt.x + 6) return false;
      const a = this.edgeA || (this.edgeA = V3(0, 0, 0)), b = this.edgeB || (this.edgeB = V3(0, 0, 0)), mid = (bd.z0 + bd.z1) / 2;
      const eye = this.camera.position; if (mid > eye.z - 0.5) /* the camera is over this house; its eaves reach half a tile past the wall */ return bd.z0 < eye.z + 0.5 && bd.x0 < eye.x + 2 && bd.x1 > eye.x - 2;
      const far = bd.flat ? bd.z0 : mid; // a pitched roof is highest in the middle, a flat one hides the street up to its back edge
      a.set(bd.x0 - 0.45, bd.top, far).project(this.camera); b.set(bd.x1 + 0.45, bd.top, far).project(this.camera);
      return a.y > -0.38 && Math.min(a.x, b.x) < 0.5 && Math.max(a.x, b.x) > -0.5;
    }
    addBuilding(b, theme, L, rnd) {
      if (b.five) return root.AVFiveArt.building(this, b, hash(`${b.x},${b.y}`), this.L.night);
      if (root.AVRoadProps?.has(b)) { // a ruin of the roads: one mesh, placed at its front so see-through things are drawn in order
        const cx = b.x + b.w / 2, top = root.AVRoadProps.HEIGHT, mesh = bakeParts([[root.AVRoadProps.ruin(b), -b.w / 2, -top / 2, -b.d]], true);
        mesh.position.set(cx, top / 2, b.y + b.d); mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh);
        this.buildings.push({ b, parts: [mesh], x0: b.x, x1: b.x + b.w, z0: b.y, z1: b.y + b.d, top, flat: true }); return;
      }
      if (theme.cottage) return this.addCottage(b, theme, L);
      if (theme.form) return this.addStyledBuilding(b, theme, L, rnd);
      const S = this.scene;
      const wallH = b.wallH ? b.wallH / 10 : 2.4;
      const w = b.w, d = b.d - 0.55; // the front wall sits mid-way across the door row, leaving a doorstep
      const cx = b.x + w / 2, cz = b.y + d / 2;
      const seed = hash(b.type + b.x + ',' + b.y);
      const glow = L.night > 0.5 ? '#ffd27a' : '#ffcf7a';
      const front = wallTex(theme, w, wallH, { seed, door: b.noDoor ? null : b.door.x - b.x, glow });
      const side = wallTex(theme, d, wallH, { seed: seed + 1, glow });
      const back = wallTex(theme, w, wallH, { seed: seed + 2, glow });
      const em = L.night > 0.5 ? 1.0 : 0.55;
      const mat = t => new THREE.MeshLambertMaterial({ map: t.map, emissiveMap: t.emissive, emissive: col('#ffffff'), emissiveIntensity: em, transparent: true });
      const plain = new THREE.MeshLambertMaterial({ color: col(theme.wall[1]), transparent: true });
      const mats = [mat(side), mat(side), plain, plain, mat(front), mat(back)];
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mats);
      body.position.set(cx, wallH / 2, cz); body.castShadow = true; body.receiveShadow = true; S.add(body);
      // stone foundation
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.28, d + 0.12), new THREE.MeshLambertMaterial({ color: col(L.mortar), transparent: true }));
      base.position.set(cx, 0.14, cz); base.castShadow = true; base.receiveShadow = true; S.add(base);
      // roof
      const rise = Math.min(1.9, d * 0.42 + 0.4), over = 0.35;
      const rg = roofGeo(w, d, rise, over);
      const rt = shingle(theme, Math.round((w + over * 2) * PX), Math.round(rg.userData.slope * PX), seed);
      const roof = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: rt, side: THREE.DoubleSide, transparent: true }));
      roof.position.set(cx, wallH, cz); roof.castShadow = true; roof.receiveShadow = true; S.add(roof);
      const gable = new THREE.Mesh(gableGeo(w, d, rise), new THREE.MeshLambertMaterial({ color: col(theme.wall[0]), side: THREE.DoubleSide, transparent: true }));
      gable.position.copy(roof.position); gable.castShadow = true; S.add(gable);
      const parts = [body, base, roof, gable];
      if (b.type === 'house' || rnd() < 0.5) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), new THREE.MeshLambertMaterial({ color: col(theme.beam), transparent: true }));
        ch.position.set(cx + w * 0.28, wallH + rise * 0.75, cz - d * 0.15); ch.castShadow = true; S.add(ch); parts.push(ch);
      }
      // hanging sign by the door + a small light over it
      if (b.sign && !b.noDoor) {
        const sg = this.addCutout(b.sign, b.door.x + 1.15, cz + d / 2 + 0.06, 0.75, false, null, wallH * 0.55);
        parts.push(sg);
      }
      this.buildings.push({ b, parts, x0: b.x, x1: b.x + w, z0: b.y, z1: b.y + d, top: wallH + rise });
    }
    /** A house of Willowmere, or of Sunscar with cottage.adobe, Rimehold with .log, Neon Harbor with .neon, Gloamhaven with .gothic, Starfall Sanctum with .marble (theme.cottage): a real door in a frame at the top of its steps, window frames with shutters and flower
     *  boxes, a porch, roof windows, a chimney that smokes. Everything belongs to `parts`, so the house still fades as one.
     *  Godot: one scene per house; the options are its exported properties. */
    addCottage(b, theme, L) {
      const S = this.scene, o = theme.cottage, h = b.wallH / 10, w = b.w, d = b.d - 0.55, cx = b.x + w / 2, cz = b.y + d / 2, zf = b.y + d;
      const seed = hash(b.theme), glow = L.night > 0.5 ? '#ffd27a' : '#ffcf7a', em = L.night > 0.5 ? 1 : 0.5, twoFloors = h > 2.5;
      const door = b.door.x + 0.5, dx = door - b.x, FLOOR = 0.2, small = [], parts = [], { adobe, log, neon, gothic, marble } = o, FRAME = neon ? '#7a86a8' : marble ? '#dedaec' : gothic ? gothic.arch : '#f0e4cb';
      const put = (shape, dims, color, x, y, z, turn) => small.push([shape, dims, color, x, y, z, turn]), box = (bw, bh, bd, c, x, y, z, turn) => put('box', [bw, bh, bd], c, x, y, z, turn);
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; S.add(mesh); parts.push(mesh); return mesh; };
      const SNOW = '#f5fbff', cap = log ? [SNOW, '#dfecf8', '#ffffff'] : theme.roof;
      const lit = (bw, bh, bd, c, x, y, z) => { const mesh = add(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), new THREE.MeshBasicMaterial({ color: col(c), transparent: true })), x, y, z); mesh.castShadow = false; };
      // windows, symmetrical about the door
      const out = o.banner ? [1.85, 2.95] : [1.5, 2.7], spots = out.flatMap(k => [dx - k, dx + k]).filter(x => x > 0.5 && x < w - 0.5 && !(o.tower && x < 1.7));
      const low = twoFloors ? 1.0 : 1.2, ww = 0.56, wh = twoFloors ? 0.6 : 0.72, wins = spots.map(x => [x, low, ww, wh]).concat(twoFloors ? spots.map(x => [x, 2.12, ww, 0.54]) : []);
      const wall = (len, list, k) => { const t = cottageWall(theme, len, h, list, seed + k, glow); return new THREE.MeshLambertMaterial({ map: t.map, emissiveMap: t.emissive, emissive: col('#ffffff'), emissiveIntensity: em, transparent: true }); };
      const plain = new THREE.MeshLambertMaterial({ color: col(theme.wall[1]), transparent: true }), side = () => wall(d, [[d * 0.5, low, ww, wh], ...(twoFloors ? [[d * 0.5, 2.12, ww, 0.54]] : [])], 1);
      add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side(), side(), plain, plain, wall(w, wins, 0), wall(w, wins, 2)]), cx, h / 2, cz);
      // stone footing, one course of blocks along the front that stops at the steps
      const stones = adobe ? ['#c79b66', '#b58753', '#d3aa76', '#bd915d'] : log ? ['#8492a4', '#76859a', '#97a5b6', '#6c7a8d'] : neon ? ['#4d5674', '#454d69', '#576180', '#3e4660'] : marble ? ['#bdb8da', '#aca6cd', '#cbc7e4', '#b4afd4'] : gothic ? ['#857d9c', '#7a7291', '#928aa8', '#6f8078'] : ['#9b9184', '#857c70', '#aba193', '#91877a'], r = rng(seed);
      box(w + 0.1, FLOOR, d + 0.06, stones[1], cx, FLOOR / 2, cz - 0.02);
      for (let x = b.x - 0.05; x < b.x + w; x += 0.36) if (Math.abs(x + 0.18 - door) > 0.62) box(0.34, FLOOR + 0.05, 0.1, pick(r, stones), x + 0.18, FLOOR / 2 + 0.02, zf + 0.04);
      // the way in: two steps down to the path, a mat, the frame, the door itself
      box(1.3, 0.1, 0.5, neon ? '#77809c' : marble ? '#c3bfdd' : '#b3a998', door, 0.05, zf + 0.26); box(1.08, FLOOR, 0.28, neon ? '#8b94b0' : marble ? '#dedbf0' : '#c6bcaa', door, FLOOR / 2, zf + 0.14); box(0.62, 0.02, 0.2, neon ? '#2b3150' : marble ? '#4a64bc' : '#8a5a3a', door, FLOOR + 0.01, zf + 0.15);
      /** A pointed arch: a triangle as wide as what it stands on. Its foot is at y. */
      const point = (width, x, y, z, deep, c, turn) => put('cyl', [width / Math.sqrt(3), width / Math.sqrt(3), deep, 3], c, x, y + width / Math.sqrt(12), z, { rx: -Math.PI / 2, ...turn });
      /** A round arch: half of it stands above y, the other half hides behind the door or window below. */
      const round = (r0, x, y, z, deep, c, turn) => put('cyl', [r0, r0, deep, 18], c, x, y, z, { rx: Math.PI / 2, ...turn }), GOLD = '#e0b24a';
      const DH = gothic || marble ? 1.24 : 1.36, DW = 0.8, dark = '#' + col(theme.door).multiplyScalar(0.72).getHexString(), light = '#' + col(theme.door).lerp(col('#ffffff'), 0.16).getHexString();
      if (adobe) { // a tiled surround with a round arch over the door
        box(DW + 0.42, DH + 0.06, 0.1, adobe.tiles, door, FLOOR + DH / 2, zf + 0.01); put('cyl', [DW / 2 + 0.21, DW / 2 + 0.21, 0.1, 20], adobe.tiles, door, FLOOR + DH, zf + 0.01, { rx: Math.PI / 2 });
        for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8; put('ball', 0.045, '#fbe8c4', door + Math.cos(a) * (DW / 2 + 0.11), FLOOR + DH + Math.sin(a) * (DW / 2 + 0.11), zf + 0.06); }
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(0.08, 0.08, 0.03, '#fbe8c4', door + s * (DW / 2 + 0.11), FLOOR + 0.2 + i * 0.34, zf + 0.06, { rz: Math.PI / 4 });
        put('cyl', [DW / 2, DW / 2, 0.06, 20], dark, door, FLOOR + DH, zf + 0.04, { rx: Math.PI / 2 }); for (const a of [0.6, 1.57, 2.54]) box(0.03, DW / 2 - 0.02, 0.02, light, door + Math.cos(a) * DW / 4, FLOOR + DH + Math.sin(a) * DW / 4, zf + 0.08, { rz: a - Math.PI / 2 });
      } else {
        for (const s of [-1, 1]) box(0.13, DH + 0.1, 0.16, FRAME, door + s * (DW / 2 + 0.06), FLOOR + DH / 2 + 0.05, zf + 0.05);
        box(DW + 0.42, 0.14, 0.2, FRAME, door, FLOOR + DH + 0.07, zf + 0.06); box(DW + 0.5, 0.05, 0.24, neon ? '#4d5674' : marble ? '#e0b24a' : '#d3c3a2', door, FLOOR + DH + 0.16, zf + 0.07);
        if (marble && o.porch !== 'temple') { round(DW / 2 + 0.13, door, FLOOR + DH + 0.02, zf + 0.02, 0.12, FRAME); round(DW / 2 + 0.03, door, FLOOR + DH + 0.02, zf + 0.06, 0.08, GOLD); round(DW / 2 - 0.04, door, FLOOR + DH + 0.02, zf + 0.09, 0.05, '#ffe9b4', { glow: 0.7 }); for (const a of [0.6, 1.57, 2.54]) box(0.025, 0.34, 0.03, GOLD, door + Math.cos(a) * 0.18, FLOOR + DH + 0.02 + Math.sin(a) * 0.18, zf + 0.13, { rz: a - Math.PI / 2 }); } // a fanlight
        if (gothic) { point(DW + 0.5, door, FLOOR + DH, zf + 0.05, 0.16, FRAME); point(DW - 0.02, door, FLOOR + DH + 0.08, zf + 0.12, 0.05, '#ffdf9a', { glow: 0.8 }); box(0.035, 0.5, 0.03, dark, door, FLOOR + DH + 0.3, zf + 0.16); for (const s of [-1, 1]) box(0.2, 0.12, 0.2, '#b9b0cc', door + s * (DW / 2 + 0.07), FLOOR + DH + 0.02, zf + 0.07); } // a pointed arch with a lit pane in it
        if (neon) { for (const s of [-1, 1]) box(0.045, DH + 0.04, 0.045, neon.light, door + s * (DW / 2 + 0.06), FLOOR + DH / 2 + 0.04, zf + 0.15, { glow: 1 }); box(DW + 0.16, 0.045, 0.045, neon.light, door, FLOOR + DH + 0.07, zf + 0.18, { glow: 1 }); } // light bent round the way in
      }
      box(DW, DH, 0.06, theme.door, door, FLOOR + DH / 2, zf + 0.03);
      for (let i = 1; i < 4; i++) box(0.025, DH, 0.02, dark, door - DW / 2 + i * DW / 4, FLOOR + DH / 2, zf + 0.06);
      for (const y of [0.24, 0.86]) { box(DW - 0.08, 0.09, 0.03, light, door, FLOOR + y, zf + 0.07); box(0.26, 0.05, 0.02, '#3b3a40', door - DW / 2 + 0.15, FLOOR + y, zf + 0.09); }
      box(0.36, 0.28, 0.03, dark, door, FLOOR + 1.12, zf + 0.065); lit(0.28, 0.2, 0.02, '#ffdf9a', door, FLOOR + 1.12, zf + 0.085); box(0.025, 0.2, 0.03, dark, door, FLOOR + 1.12, zf + 0.09);
      put('ball', 0.05, '#f4cf6a', door + DW / 2 - 0.12, FLOOR + 0.62, zf + 0.1);
      // window frames, sills, shutters, flower boxes
      for (const [x, y, fw, fh] of wins) {
        const X = b.x + x, bottom = y - fh / 2;
        box(fw + 0.14, 0.07, 0.07, FRAME, X, y + fh / 2 + 0.02, zf + 0.03); box(fw + 0.2, 0.07, 0.14, neon ? '#59648a' : marble ? '#d3cfe8' : '#e3d4b4', X, bottom - 0.03, zf + 0.06);
        if (neon) box(0.04, fh, 0.05, FRAME, X, y, zf + 0.03);
        if (marble) { round(fw / 2 + 0.07, X, y + fh / 2, zf + 0.01, 0.07, FRAME); round(fw / 2 - 0.02, X, y + fh / 2, zf + 0.03, 0.05, '#ffedbe', { glow: 0.8 }); box(fw + 0.02, 0.05, 0.06, FRAME, X, y + fh / 2, zf + 0.05); box(0.035, fh + 0.24, 0.04, GOLD, X, y + 0.1, zf + 0.05); }
        if (gothic) { point(fw + 0.18, X, y + fh / 2, zf + 0.02, 0.08, FRAME); point(fw - 0.06, X, y + fh / 2 + 0.04, zf + 0.05, 0.05, '#ffe2a0', { glow: 0.9 }); }
        for (const s of [-1, 1]) { box(0.06, fh, 0.07, FRAME, X + s * (fw / 2 + 0.02), y, zf + 0.03); if (o.shutters) { box(0.2, fh, 0.05, o.shutters, X + s * (fw / 2 + 0.15), y, zf + 0.03); for (let i = 0; i < 3; i++) box(0.14, 0.03, 0.02, '#'+col(o.shutters).multiplyScalar(0.7).getHexString(), X + s * (fw / 2 + 0.15), y - fh * 0.28 + i * fh * 0.28, zf + 0.06); } }
        if (log) { box(fw + 0.2, 0.06, 0.15, SNOW, X, bottom + 0.02, zf + 0.07); if (o.flowers && y === low) for (let i = 0; i < 7; i++) { put('ball', 0.07, i % 2 ? '#3f7a5e' : '#2f6350', X - 0.3 + i * 0.1, bottom - 0.1, zf + 0.13); if (i % 2) put('ball', 0.035, '#d8402f', X - 0.3 + i * 0.1, bottom - 0.07, zf + 0.2); } } // fir and red berries on the sill
        else if (o.flowers && y === low) { box(fw + 0.1, 0.14, 0.18, '#8a5a3a', X, bottom - 0.12, zf + 0.13); for (let i = 0; i < 5; i++) { put('ball', 0.075, i % 2 ? '#5f9a41' : '#7fb655', X - 0.24 + i * 0.12, bottom - 0.02, zf + 0.14); put('ball', 0.05, ['#ee86a6', '#fff6e8', '#f2c14a', '#d8503f', '#ee86a6'][i], X - 0.24 + i * 0.12, bottom + 0.06, zf + 0.17); } }
      }
      // roof
      const rise = adobe || neon ? 0.34 : log?.hull ? 1.85 : gothic ? Math.min(2.5, d * 0.46 + 0.8) : Math.min(1.9, d * 0.4 + 0.45), over = o.eaves || 0.34;
      if (adobe) this.adobeRoof({ theme, adobe, w, d, h, cx, cz, zf, x0: b.x, door, put, box, r, tower: !!o.tower });
      else if (neon) this.neonRoof({ theme, neon, w, d, h, cx, cz, zf, x0: b.x, door, put, box, r });
      else if (log?.hull) this.hullRoof({ log, w, d, h, cx, cz, rise, theme, put, box });
      else {
        const rg = roofGeo(w, d, rise, over), skin = (log ? snowRoof : shingle)(theme, Math.round((w + over * 2) * PX), Math.round(rg.userData.slope * PX), seed), slopeAt = back => rise * (over + back) / (d / 2 + over);
        add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: skin, ...(log ? { emissive: col('#ffffff'), emissiveMap: skin, emissiveIntensity: 0.26 } : {}), side: THREE.DoubleSide, transparent: true })), cx, h, cz);
        add(new THREE.Mesh(gableGeo(w, d, rise), new THREE.MeshLambertMaterial({ color: col(theme.wall[0]), side: THREE.DoubleSide, transparent: true })), cx, h, cz);
        const edge = o.thatch ? '#a8843c' : theme.beam;
        box(w + over * 2 + 0.06, 0.12, 0.1, edge, cx, h - 0.03, zf + over); if (o.thatch) put('cyl', [0.17, 0.17, w + over * 2 + 0.1, 8], '#a8843c', cx, h + rise, cz, { rz: Math.PI / 2 }); else if (log) this.lodgeRoof({ w, d, h, cx, cz, zf, rise, over, theme, log, put, box, r, lights: b.type === 'inn' });
        else box(w + over * 2 + 0.1, 0.14, 0.2, theme.roof[1], cx, h + rise + 0.02, cz);
        if (marble) { // columns at the corners, gold along the ridge with a star at each end, and a dome on the great houses
          for (const e of [-1, 1]) { const X = cx + e * (w / 2 - 0.02); put('cyl', [0.13, 0.15, h - 0.2, 12], '#dedaec', X, h / 2, zf + 0.08); for (const y of [0.16, h - 0.2]) box(0.38, 0.12, 0.38, '#d3cfe8', X, y, zf + 0.06); box(0.33, 0.05, 0.33, GOLD, X, h - 0.3, zf + 0.07); const E = cx + e * (w / 2 + over); put('cone', [0.13, 0.26, 4], '#ffe9a8', E, h + rise + 0.42, cz, { glow: 0.7 }); put('cone', [0.13, 0.26, 4], '#ffe9a8', E, h + rise + 0.18, cz, { rx: Math.PI, glow: 0.7 }); }
          box(w + over * 2, 0.06, 0.26, GOLD, cx, h + rise + 0.1, cz); box(w + over * 2 + 0.04, 0.05, 0.05, GOLD, cx, h + 0.05, zf + over + 0.05);
          if (marble.dome) { const R = marble.dome, y = h + rise * 0.62; put('cyl', [R, R, 1.1, 20], theme.wall[0], cx, y + 0.2, cz); put('cyl', [R * 1.07, R * 1.07, 0.12, 20], GOLD, cx, y + 0.76, cz); put('ball', R, theme.roof[0], cx, y + 0.8, cz); put('cyl', [0.05, 0.09, 0.5, 8], GOLD, cx, y + R + 1.0, cz); put('ball', 0.13, '#ffe9a8', cx, y + R + 1.3, cz, { glow: 0.8 });
            for (let i = -2; i < 3; i++) { const a = i * 0.5; box(0.22, 0.36, 0.05, '#ffedbe', cx + Math.sin(a) * R, y + 0.42, cz + Math.cos(a) * R, { ry: a, glow: 0.7 }); }
            for (const a of [-1.05, -0.5, 0.5, 1.05]) for (let k = 0; k < 6; k++) { const b = 0.12 + k * 0.24; put('ball', 0.055, GOLD, cx + Math.sin(a) * Math.cos(b) * R * 1.01, y + 0.8 + Math.sin(b) * R * 1.01, cz + Math.cos(a) * Math.cos(b) * R * 1.01); }
            if (marble.telescope) { for (let k = 0; k < 5; k++) { const b = 0.16 + k * 0.24; box(0.46, 0.36, 0.06, '#252b58', cx, y + 0.8 + Math.sin(b) * R, cz + Math.cos(b) * R, { rx: -b }); } put('cyl', [0.2, 0.17, 1.5, 12], GOLD, cx, y + 0.8 + R * 0.86, cz + R * 0.8, { rx: 0.85 }); put('cyl', [0.24, 0.24, 0.14, 12], '#dedaec', cx, y + 0.8 + R * 0.86 + 0.5, cz + R * 0.8 + 0.57, { rx: 0.85 }); } } // the slit, and the telescope looking out of it
        }
        if (gothic) { // buttresses, iron along the ridge, and pointed gables over the front
          const IRON = '#3a3350';
          for (const e of [-1, 1]) { const X = cx + e * (w / 2 - 0.04); box(0.28, h * 0.72, 0.3, stones[2], X, h * 0.36, zf + 0.08); box(0.24, 0.1, 0.42, FRAME, X, h * 0.73, zf + 0.09, { rx: 0.7 }); put('cone', [0.07, 0.62, 5], IRON, cx + e * (w / 2 + over), h + rise + 0.38, cz); put('ball', 0.07, '#e0b85a', cx + e * (w / 2 + over), h + rise + 0.14, cz); }
          if (gothic.crest) { box(w + over * 2 - 0.3, 0.03, 0.03, IRON, cx, h + rise + 0.2, cz); for (let i = 0, n = Math.round(w * 2.4); i < n; i++) put('cone', [0.045, 0.22, 4], IRON, cx - w / 2 + (i + 0.5) * w / n, h + rise + 0.2, cz); }
          if (gothic.gables) for (const e of [-1, 1]) { // a round window in a small gable at each end
            const X = cx + e * (w / 2 - 0.85), y = h - 0.02; point(1.24, X, y, zf + 0.02, 0.2, theme.wall[0]); put('cyl', [0.2, 0.2, 0.05, 12], FRAME, X, y + 0.34, zf + 0.13, { rx: Math.PI / 2 }); put('cyl', [0.14, 0.14, 0.05, 12], '#ffc870', X, y + 0.34, zf + 0.15, { rx: Math.PI / 2, glow: 0.8 });
            for (const s of [-1, 1]) box(1.36, 0.09, 0.5, theme.roof[s > 0 ? 0 : 2], X + s * 0.33, y + 0.56, zf + 0.06, { rz: -s * 1.05 }); put('cone', [0.05, 0.3, 5], IRON, X, y + 1.3, zf + 0.06); }
        }
        for (const s of [-1, 1]) for (const f of [-1, 1]) box(0.09, 0.14, rg.userData.slope, edge, cx + s * (w / 2 + over), h + rise / 2, cz + f * (d / 2 + over) / 2, { rx: f * Math.atan2(rise, d / 2 + over) });
        for (let i = 0; i < (o.dormers || 0); i++) { // a window in the roof under its own little gable
          const x = cx + (i - (o.dormers - 1) / 2) * w * (o.dormers === 2 ? 0.46 : 0.31), y = h + slopeAt(0.2), z = zf - 0.2;
          box(0.72, 0.62, 0.9, theme.wall[0], x, y + 0.28, z - 0.42); box(0.46, 0.42, 0.05, '#f0e4cb', x, y + 0.3, z + 0.04); lit(0.36, 0.32, 0.02, '#ffe0a0', x, y + 0.3, z + 0.07); box(0.03, 0.32, 0.03, theme.trim, x, y + 0.3, z + 0.08);
          for (const s of [-1, 1]) box(0.58, log ? 0.13 : 0.07, 1.1, cap[s > 0 ? 0 : 2], x + s * 0.23, y + 0.72, z - 0.36, { rz: -s * 0.62 });
        }
      }
      // porch, awning or a small hood
      const cover = (bw, y, depth, color) => box(bw, 0.07, depth, color, door, y, zf + depth / 2 - 0.02, { rx: 0.42 });
      if (o.awning) { const n = 13, aw = w - 0.5; for (let i = 0; i < n; i++) { const x = cx - aw / 2 + (i + 0.5) * aw / n, c = o.awning[i % 2]; box(aw / n, 0.05, 0.52, c, x, 1.78, zf + 0.23, { rx: 0.45 }); box(aw / n, 0.13, 0.03, c, x, 1.62, zf + 0.46); } }
      if (o.porch === 'posts') { for (const s of [-1, 1]) { const c = o.postColor || theme.beam; box(0.12, 1.66, 0.12, c, door + s * 0.8, 0.83, zf + 0.44); box(0.2, 0.12, 0.2, '#a89e8f', door + s * 0.8, 0.06, zf + 0.44); } box(1.86, 0.1, 0.1, theme.beam, door, 1.68, zf + 0.44); log ? box(2.1, 0.13, 0.62, SNOW, door, 1.86, zf + 0.26, { rx: 0.36 }) : cover(2.0, 1.83, 0.56, theme.roof[0]); }
      if (o.porch === 'gable') { // a steep little roof on two carved posts, its boards crossed at the top
        for (const s of [-1, 1]) { box(0.14, 1.6, 0.14, theme.beam, door + s * 0.78, 0.8, zf + 0.5); for (const y of [0.55, 1.05]) box(0.18, 0.06, 0.18, log.paint, door + s * 0.78, y, zf + 0.5); box(1.16, 0.08, 0.66, theme.beam, door + s * 0.44, 1.81, zf + 0.3, { rz: -s * 0.55 }); box(1.06, 0.13, 0.6, SNOW, door + s * 0.46, 1.89, zf + 0.29, { rz: -s * 0.55 }); box(0.34, 0.09, 0.08, log.paint, door + s * 0.1, 2.16, zf + 0.6, { rz: s * 0.75 }); }
        box(1.6, 0.09, 0.1, theme.beam, door, 1.54, zf + 0.5); }
      if (o.porch === 'canopy') { // a steel slab over the door, edged with light, on two rods
        box(1.7, 0.09, 0.62, '#59648a', door, 1.84, zf + 0.3); box(1.72, 0.05, 0.05, neon.second, door, 1.84, zf + 0.62, { glow: 1 }); for (const s of [-1, 1]) { box(0.05, 0.05, 0.6, neon.second, door + s * 0.85, 1.84, zf + 0.32, { glow: 1 }); box(0.03, 0.5, 0.03, FRAME, door + s * 0.7, 2.02, zf + 0.22, { rx: -0.85 }); }
        if (neon.lanterns) for (const s of [-1, 1]) { const x = door + s * 0.68; box(0.02, 0.14, 0.02, '#1b2036', x, 1.74, zf + 0.52); put('cyl', [0.13, 0.1, 0.11, 8], '#ff6a5a', x, 1.62, zf + 0.52, { glow: 0.9 }); put('cyl', [0.1, 0.13, 0.11, 8], '#ff6a5a', x, 1.51, zf + 0.52, { glow: 0.9 }); }
      }
      if (o.porch === 'temple') { // two columns and a flat lintel with a star at each end; the name board stands above it
        for (const s of [-1, 1]) { const X = door + s * 0.82; put('cyl', [0.11, 0.13, 1.6, 12], '#dedaec', X, 0.9, zf + 0.46); box(0.36, 0.12, 0.36, '#d3cfe8', X, 0.06, zf + 0.46); box(0.3, 0.09, 0.3, GOLD, X, 1.72, zf + 0.46); }
        box(2.06, 0.13, 0.66, '#dedaec', door, 1.82, zf + 0.3); box(2.12, 0.05, 0.7, GOLD, door, 1.91, zf + 0.3); for (const s of [-1, 1]) { const X = door + s * 0.9; put('cone', [0.1, 0.18, 4], '#ffe9a8', X, 2.14, zf + 0.46, { glow: 0.8 }); put('cone', [0.1, 0.18, 4], '#ffe9a8', X, 1.98, zf + 0.46, { rx: Math.PI, glow: 0.8 }); } }
      if (o.porch === 'hood') { for (const s of [-1, 1]) { box(0.07, 0.07, 0.34, theme.beam, door + s * 0.56, 1.72, zf + 0.17); box(0.06, 0.34, 0.06, theme.beam, door + s * 0.56, 1.58, zf + 0.12, { rx: 0.7 }); box(0.74, log ? 0.13 : 0.07, 0.46, cap[s > 0 ? 0 : 2], door + s * 0.32, 1.92, zf + 0.2, { rz: -s * 0.45 }); } }
      if (o.lamps) for (const s of [-1, 1]) { const x = door + s * 0.62; box(0.05, 0.05, 0.16, '#2f2b2b', x, 1.36, zf + 0.12); lit(0.12, 0.17, 0.12, '#ffdf94', x, 1.22, zf + 0.2); box(0.16, 0.04, 0.16, '#2f2b2b', x, 1.33, zf + 0.2); }
      if (o.banner) for (const s of [-1, 1]) { const x = door + s * 1.22; box(0.42, 0.05, 0.05, '#3b2a20', x, 2.12, zf + 0.09); box(0.34, 0.86, 0.03, o.banner, x, 1.67, zf + 0.08); box(0.34, 0.07, 0.04, '#f2cf6e', x, 1.3, zf + 0.08); put('ball', 0.09, '#f2cf6e', x, 1.8, zf + 0.09); }
      if (o.tower) { // the Arcana's round reading room
        const x = b.x + 0.82, z = zf - 0.42, th = h + 0.95; put('cyl', [0.82, 0.86, th, 14], theme.wall[0], x, th / 2, z); put('cyl', [0.9, 0.92, 0.22, 14], '#857c70', x, 0.11, z); for (const y of [1.45, h, th - 0.08]) put('cyl', [0.86, 0.86, 0.1, 14], theme.beam, x, y, z);
        if (adobe) { put('ball', 0.84, o.tower, x, th, z); put('cyl', [0.03, 0.03, 0.4, 6], '#f4cf6a', x, th + 0.98, z); put('ball', 0.1, '#f4cf6a', x, th + 1.16, z); }
        else { put('cone', [1.12, 1.7, 14], o.tower, x, th + 0.85, z); if (log) put('cone', [0.86, 1.36, 14], SNOW, x, th + 1.1, z); put('ball', 0.12, '#f4cf6a', x, th + 1.75, z); }
        for (const y of [0.98, 2.1, h + 0.5]) { box(0.42, 0.56, 0.08, '#f0e4cb', x, y, z + 0.83); lit(0.3, 0.44, 0.03, '#d9c4ff', x, y, z + 0.89); box(0.03, 0.44, 0.03, theme.trim, x, y, z + 0.91); }
      }
      if (o.smoke) { // a chimney, and somebody home
        const x = cx + w * 0.27, z = cz - d * 0.12, y = h + rise; box(0.5, 1.25, 0.46, adobe ? theme.wall[1] : '#958a7c', x, y - 0.15, z); for (let i = 0; i < 6; i++) box(0.2, 0.13, 0.03, pick(r, stones), x + (i % 2 ? 0.12 : -0.12), y - 0.3 + i * 0.13, z + 0.24); box(0.6, 0.1, 0.56, '#7a7065', x, y + 0.5, z); put('cyl', [0.12, 0.14, 0.2, 8], '#b5653f', x, y + 0.63, z);
        this.addSmoke(x, y + 0.75, z);
      }
      if (log) for (const [i, y] of [[0, 0.1], [1, 0.1], [2, 0.1], [0.5, 0.27], [1.5, 0.27]]) { const X = door + (b.type === 'house' ? 0.82 : 1.12) + i * 0.2; put('cyl', [0.1, 0.1, 0.36, 7], theme.beam, X, y, zf + 0.24, { rx: Math.PI / 2 }); put('cyl', [0.07, 0.07, 0.37, 7], '#e2b981', X, y, zf + 0.24, { rx: Math.PI / 2 }); } // a few logs by every door, for whoever passes
      else if (gothic) for (const [i, k] of [[0, 1], [1, 0.72], ...(gothic.pumpkins ? [[2, 0.9], [3, 0.6]] : [])]) { // pumpkins by the door, one of them with a light in it
        const X = door - 1.0 - i * 0.3, Z = zf + 0.26 + (i % 2) * 0.1; put('ball', 0.18 * k, '#e88a3a', X, 0.15 * k, Z); for (const s of [-1, 1]) put('ball', 0.15 * k, '#cc6f2a', X + s * 0.09 * k, 0.14 * k, Z); box(0.04, 0.1 * k, 0.04, '#557e64', X, 0.34 * k, Z);
        if (i % 2 === 0) { for (const s of [-1, 1]) box(0.05, 0.05, 0.03, '#ffe08a', X + s * 0.07, 0.19 * k, Z + 0.17 * k, { rz: 0.78, glow: 1 }); box(0.15, 0.035, 0.03, '#ffe08a', X, 0.1 * k, Z + 0.17 * k, { glow: 1 }); } }
      else if (b.type === 'inn' && !neon) for (let i = 0; i < 26; i++) { const k = i / 26; put('ball', 0.13 + r() * 0.08, pick(r, adobe ? ['#d8588f', '#5f9a41', '#e98bb3'] : ['#5f9a41', '#4d8437', '#7fb655']), b.x + 0.1 + r() * (0.5 - k * 0.25), 0.2 + k * (h - 0.3), zf + 0.03); } // ivy, or bougainvillea in the desert
      // the name over the door, large enough to read from the street
      if (b.sign) {
        add(signBoard(b.name, Math.min(b.name.length > 20 ? 3 : 2.1, 0.62 + b.name.length * 0.15), 0.42, neon?.light), door, twoFloors ? 2.36 : 2.2, zf + 0.13);
      }
      add(bakeParts([[small, -cx, -h / 2, -zf]], true), cx, h / 2, zf); // placed at the front wall, because see-through things are drawn in order of distance
      this.buildings.push({ b, parts, x0: b.x, x1: b.x + w, z0: b.y, z1: b.y + b.d, top: h + rise, flat: !!neon });
    }
    /** What makes a Rimehold roof: snow along the ridge and lumped at the eave, icicles, crossed boards at both ends,
     *  log ends at the corners, and a string of lamps under the inn's eave. */
    lodgeRoof({ w, d, h, cx, cz, zf, rise, over, theme, log, put, box, r, lights }) {
      const SNOW = '#f5fbff', x0 = cx - w / 2 - over, W2 = w + over * 2, pitch = Math.atan2(rise, d / 2 + over);
      put('cyl', [0.17, 0.17, W2 + 0.04, 8], SNOW, cx, h + rise + 0.02, cz, { rz: Math.PI / 2 });
      for (let x = x0 + 0.2; x < x0 + W2 - 0.1; x += 0.34) { const k = 0.5 + r() * 0.5; if (r() < 0.8) box(0.37, 0.12 * k + 0.05, 0.42 * k + 0.2, r() < 0.5 ? SNOW : '#e6f1fb', x, h + 0.13, zf + over - 0.2, { rx: pitch }); }
      for (let x = x0 + 0.12; x < x0 + W2; x += 0.2) if (r() < 0.7) { const k = 0.1 + r() * 0.2; put('cone', [0.032, k, 5], r() < 0.5 ? '#bfe6f5' : '#e4f6fd', x, h - 0.08 - k / 2, zf + over + 0.02, { rx: Math.PI }); }
      for (const e of [-1, 1]) for (const f of [-1, 1]) { box(0.1, 0.62, 0.12, log.paint, cx + e * (w / 2 + over), h + rise + 0.2, cz + f * 0.16, { rx: -f * 0.75 }); put('ball', 0.075, theme.trim, cx + e * (w / 2 + over), h + rise + 0.42, cz + f * 0.37); }
      for (const e of [-1, 1]) for (let y = 0.34; y < h - 0.3; y += 0.25) { const X = cx + e * (w / 2 - 0.02); put('cyl', [0.12, 0.12, 0.24, 8], theme.wall[1], X, y, zf + 0.06, { rx: Math.PI / 2 }); put('cyl', [0.085, 0.085, 0.25, 8], '#dcb27a', X, y, zf + 0.06, { rx: Math.PI / 2 }); }
      if (lights) for (let i = 0; i < 15; i++) { const k = i / 14, sag = Math.sin((k * 3 % 1) * Math.PI) * 0.12; put('ball', 0.055, ['#ffd98a', '#ff9a5a', '#ffe9b8'][i % 3], cx - w / 2 + 0.1 + k * (w - 0.2), h - 0.24 - sag, zf + over + 0.06, { glow: 1 }); }
    }
    /** The flat roof of a Neon Harbor house: a parapet edged with light, a tall sign hung from the corner, pipes and a fire balcony,
     *  and what stands up there (neon.roof). Godot: emissive materials with WorldEnvironment glow. */
    neonRoof({ theme, neon, w, d, h, cx, cz, zf, x0, door, put, box, r }) {
      const { light, second } = neon, ON = { glow: 1 }, STEEL = '#7a86a8', STEEL2 = '#4d5674', INK = '#191d36', back = cz - d / 2, x1 = x0 + w;
      const line = (ax, ay, bx, by, t, c, z) => box(Math.hypot(bx - ax, by - ay) + t * 0.6, t, t, c, (ax + bx) / 2, (ay + by) / 2, z, { rz: Math.atan2(by - ay, bx - ax), glow: 1 });
      box(w - 0.1, 0.04, d - 0.1, theme.roof[1], cx, h + 0.02, cz);
      for (const [bw, bd, x, z] of [[w + 0.12, 0.16, cx, zf - 0.02], [w + 0.12, 0.16, cx, back + 0.02], [0.16, d, x0 + 0.02, cz], [0.16, d, x1 - 0.02, cz]]) { box(bw, 0.3, bd, theme.roof[0], x, h + 0.13, z); box(bw + 0.06, 0.06, bd + 0.06, theme.roof[2], x, h + 0.3, z); }
      box(w + 0.1, 0.05, 0.05, light, cx, h + 0.1, zf + 0.09, ON); box(w + 0.1, 0.03, 0.03, second, cx, h - 0.02, zf + 0.08, ON);
      // a pipe down one corner, coolers on the wall
      box(0.1, h, 0.1, STEEL2, x0 + 0.12, h / 2, zf + 0.08); for (const y of [0.5, 1.5, h - 0.2]) box(0.16, 0.06, 0.13, STEEL, x0 + 0.12, y, zf + 0.08);
      const cooler = (x, y, z, k = 1) => { box(0.62 * k, 0.44 * k, 0.4 * k, '#a7b1c8', x, y, z); put('cyl', [0.16 * k, 0.16 * k, 0.03, 12], INK, x - 0.1 * k, y, z + 0.2 * k, { rx: Math.PI / 2 }); for (const a of [0.6, -0.6]) box(0.28 * k, 0.025, 0.02, STEEL, x - 0.1 * k, y, z + 0.22 * k, { rz: a }); for (let i = 0; i < 3; i++) box(0.14 * k, 0.025, 0.02, STEEL2, x + 0.2 * k, y - 0.1 * k + i * 0.1 * k, z + 0.21 * k); };
      // the tall sign on the corner: a mark for what is sold here, and strokes under it
      const MARKS = { moon: [[0.5, 0.8, -0.3, 0.6], [-0.3, 0.6, -0.7, 0], [-0.7, 0, -0.3, -0.6], [-0.3, -0.6, 0.5, -0.8], [0.5, -0.8, 0, -0.3], [0, -0.3, 0, 0.3], [0, 0.3, 0.5, 0.8]], cup: [[-0.7, 0.5, -0.5, -0.7], [-0.5, -0.7, 0.3, -0.7], [0.3, -0.7, 0.5, 0.5], [-0.7, 0.5, 0.5, 0.5], [0.5, 0.2, 0.9, 0.1], [0.9, 0.1, 0.4, -0.4]], star: [0, 1, 2, 3, 4].map(i => { const p = k => { const a = Math.PI / 2 + k * Math.PI * 4 / 5; return [Math.cos(a) * 0.9, Math.sin(a) * 0.9]; }; return [...p(i), ...p(i + 1)]; }), bars: [[-0.6, -0.7, -0.6, 0.1], [-0.2, -0.7, -0.2, 0.8], [0.2, -0.7, 0.2, 0.4], [0.6, -0.7, 0.6, 0.7]], fist: [[-0.7, -0.7, 0.7, 0.7], [-0.7, 0.7, 0.7, -0.7], [-0.8, -0.3, -0.3, -0.8], [0.8, -0.3, 0.3, -0.8]], anchor: [[0, 0.8, 0, -0.8], [-0.4, 0.4, 0.4, 0.4], [-0.8, -0.2, -0.5, -0.7], [-0.5, -0.7, 0.5, -0.7], [0.5, -0.7, 0.8, -0.2]], wave: [[-0.9, 0, -0.5, 0.7], [-0.5, 0.7, -0.1, -0.7], [-0.1, -0.7, 0.3, 0.7], [0.3, 0.7, 0.6, 0], [0.6, 0, 0.9, 0]], fish: [[-0.8, 0, -0.1, 0.5], [-0.1, 0.5, 0.4, 0], [0.4, 0, -0.1, -0.5], [-0.1, -0.5, -0.8, 0], [0.4, 0, 0.9, 0.5], [0.9, 0.5, 0.9, -0.5], [0.9, -0.5, 0.4, 0]] };
      const sx = x1 - 0.32, sh = h > 2.5 ? 1.9 : 1.4, sy = h + 0.42 - sh / 2 + 0.5, sz = zf + 0.2, half = 0.25, top = sy + sh / 2, low = sy - sh / 2;
      box(half * 2, sh, 0.12, INK, sx, sy, sz); for (const y of [sy + 0.2, sy - 0.4]) box(0.08, 0.08, 0.16, STEEL, sx, y, zf + 0.1);
      for (const s of [-1, 1]) { box(0.035, sh, 0.035, light, sx + s * half, sy, sz + 0.07, ON); box(half * 2, 0.035, 0.035, light, sx, sy + s * sh / 2, sz + 0.07, ON); }
      for (const [ax, ay, bx, by] of MARKS[neon.mark]) line(sx + ax * 0.17, top - 0.28 + ay * 0.17, sx + bx * 0.17, top - 0.28 + by * 0.17, 0.032, second, sz + 0.08);
      for (let i = 0, y = top - 0.66; y > low + 0.24; i++, y -= 0.36) { box(0.26, 0.032, 0.03, '#ffffff', sx, y + 0.08, sz + 0.08, ON); box(0.032, 0.2, 0.03, '#ffffff', sx + (i % 2 ? 0.07 : -0.07), y, sz + 0.08, ON); box(i % 2 ? 0.14 : 0.26, 0.032, 0.03, '#ffffff', sx, y - 0.09, sz + 0.08, ON); }
      if (neon.balcony) { // an iron balcony with washing, plants and a lamp
        const a = Math.min(1.7, w * 0.3), x = x0 + 0.3 + a / 2, y = 1.66; box(a, 0.05, 0.42, STEEL2, x, y, zf + 0.21); for (let i = 0; i <= 8; i++) box(0.025, 0.36, 0.025, STEEL, x - a / 2 + i * a / 8, y + 0.2, zf + 0.41); box(a + 0.04, 0.04, 0.04, STEEL, x, y + 0.38, zf + 0.41);
        for (const [q, c] of [[-0.3, '#ff8fc0'], [0.02, '#eef2fa'], [0.3, '#7fd0dc']]) box(0.22, 0.26, 0.02, c, x + q * a, y + 0.2, zf + 0.44); put('ball', 0.1, '#5fb87a', x - a / 2 + 0.12, y + 0.16, zf + 0.26); }
      if (neon.equal) for (let i = 0; i < 9; i++) { const X = x0 + 0.5 + i * (w - 1.9) / 8; if (Math.abs(X - door) < 1.15) continue; for (let k = 0; k < 2 + (i * 5) % 4; k++) box(0.2, 0.07, 0.05, k > 3 ? '#ffffff' : i % 2 ? second : light, X, 1.5 + k * 0.13, zf + 0.04, ON); }
      const Y = h + 0.06, aerial = (x, z, tall) => { box(0.04, tall, 0.04, STEEL, x, Y + tall / 2, z); for (let i = 0; i < 3; i++) box(0.5 - i * 0.12, 0.03, 0.03, STEEL, x, Y + tall - 0.12 - i * 0.16, z); put('ball', 0.055, '#ff5566', x, Y + tall + 0.04, z, ON); };
      const tank = (x, z) => { for (const a of [-1, 1]) for (const f of [-1, 1]) box(0.07, 0.5, 0.07, STEEL2, x + a * 0.32, Y + 0.25, z + f * 0.3); put('cyl', [0.48, 0.48, 0.8, 14], '#a8604a', x, Y + 0.88, z); for (const y of [0.62, 0.9, 1.18]) put('cyl', [0.5, 0.5, 0.05, 14], STEEL2, x, Y + y, z); put('cone', [0.56, 0.34, 14], '#3c4460', x, Y + 1.44, z); };
      const bulbs = (z, y) => { for (let i = 0; i < 12; i++) { const k = i / 11; put('ball', 0.05, [light, second, '#ffe0a0'][i % 3], x0 + 0.4 + k * (w - 1.5), y - Math.sin((k * 2 % 1) * Math.PI) * 0.16, z, ON); } };
      if (neon.roof === 'tank') { tank(x0 + 1.1, cz - 0.3); cooler(cx + 0.4, Y + 0.24, cz + 0.5, 1.05); cooler(cx + 1.2, Y + 0.24, cz + 0.4, 1.05); }
      if (neon.roof === 'coolers') { cooler(x0 + 0.9, Y + 0.26, cz + 0.5, 1.15); cooler(x0 + 1.8, Y + 0.26, cz + 0.45, 1.15); tank(cx + 0.7, cz - 0.6); box(0.14, 0.9, 0.14, STEEL, x0 + 0.5, Y + 0.45, cz - 0.6); }
      if (neon.roof === 'mast') { aerial(cx - w * 0.22, cz - 0.3, 1.9); cooler(x0 + 0.8, Y + 0.24, cz + 0.6); }
      if (neon.roof === 'bars') for (let i = 0; i < 11; i++) { const tall = 0.35 + ((i * 7) % 5) * 0.24, X = x0 + 0.45 + i * (w - 1.7) / 10; box(0.05, 0.4, 0.05, STEEL2, X, Y + 0.2, zf - 0.3); for (let y = 0.4; y < 0.4 + tall; y += 0.17) box(0.36, 0.11, 0.08, y > 1.1 ? '#ffffff' : i % 2 ? second : light, X, Y + y, zf - 0.28, ON); }
      if (neon.roof === 'yard') { for (const s of [0, 1]) { const X = x0 + 0.9 + s * 1.3; box(0.1, 0.8, 0.1, '#8a6248', X, Y + 0.4, cz + 0.3); box(0.6, 0.09, 0.09, '#8a6248', X, Y + 0.58, cz + 0.3); put('ball', 0.17, '#e6c78e', X, Y + 0.92, cz + 0.3); box(0.32, 0.4, 0.22, '#c8a06a', X, Y + 0.48, cz + 0.3); } for (const x of [x0 + 0.35, x1 - 1.05]) box(0.05, 0.95, 0.05, STEEL, x, Y + 0.48, zf - 0.25); bulbs(zf - 0.25, Y + 0.95); }
      if (neon.roof === 'aerials') { for (const [x, z, t] of [[0.5, 0.2, 1.5], [1.2, -0.4, 2.0], [2.0, 0.3, 1.2], [2.8, -0.3, 1.7], [3.5, 0.3, 1.3]]) aerial(x0 + x, cz + z, t); put('cyl', [0.36, 0.1, 0.14, 14], '#a7b1c8', x0 + 1.6, Y + 0.5, cz + 0.5, { rx: 1.0 }); }
      if (neon.roof === 'finds') { put('ring', [0.26, 0.07], '#ff8a5a', x0 + 0.8, Y + 0.5, zf - 0.2); put('ball', 0.26, '#d8b45a', x0 + 1.7, Y + 0.34, cz + 0.4); put('cyl', [0.12, 0.12, 0.05, 12], '#5feaff', x0 + 1.7, Y + 0.36, cz + 0.66, { rx: Math.PI / 2, glow: 0.7 }); for (const x of [x0 + 0.3, x1 - 1.05]) box(0.05, 1.05, 0.05, STEEL, x, Y + 0.52, zf - 0.25); bulbs(zf - 0.25, Y + 1.05); }
    }
    /** Per's roof: a fishing boat turned over, keel to the sky, with snow lying on her. */
    hullRoof({ log, w, d, h, cx, cz, rise, theme, put, box }) {
      const N = 14, R = d / 2 + 0.34, SNOW = '#f5fbff', at = a => [rise * Math.sin(a), R * Math.cos(a)], tall = h + rise;
      for (let i = 0; i < N; i++) { // clinker planks: each laps over the one below, shorter toward the keel, so both ends lean in like a bow
        const [y0, z0] = at(Math.PI * i / N), [y1, z1] = at(Math.PI * (i + 1) / N), y = (y0 + y1) / 2, z = (z0 + z1) / 2, up = y / rise, wide = Math.hypot(y1 - y0, z1 - z0) + 0.05, rx = -Math.atan2(y1 - y0, z1 - z0), low = i < 1 || i > N - 2, len = w + 1.0 - Math.max(0, up - 0.12) * 1.75;
        box(len, 0.08, wide, low ? theme.trim : theme.roof[i % 2], cx, h + y, cz + z, { rx }); box(len + 0.02, 0.05, 0.05, '#1d3a57', cx, h + y0 + 0.02, cz + z0 + Math.sign(z) * 0.03, { rx });
        for (const e of [-1, 1]) box(0.09, y, Math.abs(z1 - z0) + 0.02, theme.wall[0], cx + e * (w / 2 - 0.12), h + y / 2, cz + z);
        if (up > 0.7) box(len - 0.24, 0.13, wide + 0.02, SNOW, cx + 0.04, h + y + 0.07, cz + z, { rx }); // snow lies along her keel
      }
      box(w - 0.5, 0.2, 0.13, theme.trim, cx, tall + 0.12, cz); // the keel, and a stem at each end that curls past it
      for (const e of [-1, 1]) for (const [x, y, len, rz] of [[w / 2 + 0.38, 0.22, 0.6, 0.5], [w / 2 + 0.05, 0.74, 0.76, 0.66], [w / 2 - 0.26, 1.24, 0.66, 0.5]]) box(0.14, len, 0.15, theme.trim, cx + e * x, h + y * rise / 1.5, cz, { rz: e * rz });
      for (const e of [-1, 1]) put('ball', 0.13, log.paint, cx + e * (w / 2 - 0.42), tall + 0.2, cz);
      put('cyl', [0.09, 0.09, 0.9, 8], '#39414f', cx + w * 0.22, tall + 0.2, cz + 0.4); put('cone', [0.17, 0.14, 8], '#39414f', cx + w * 0.22, tall + 0.72, cz + 0.4);
    }
    /** Chimney smoke: a few soft puffs that rise, drift and thin out. Godot: a GPUParticles3D. */
    addSmoke(x, y, z) {
      if (this.adventure) return; // the open world comes and goes in chunks; only a town keeps its smoke
      const puffs = Array.from({ length: 5 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.softTex(), color: col('#f1e9e2'), transparent: true, opacity: 0, depthWrite: false })); p.userData.at = i / 5; this.scene.add(p); return p; });
      this.smokes.push({ x, y, z, puffs });
    }
    /** Journey-region buildings from theme.form: the wall texture's surface, then the roof shape
     *  (pitched, eaves, flat with a parapet, or a dome) and extras (chimney, stack, tank, antenna, crystal, lanterns). */
    /** The flat clay roof of a Sunscar house: a parapet with raised corners, beam ends, and what the people keep up there.
     *  It stays low at the front, so nothing hides the street behind it. */
    adobeRoof({ theme, adobe, w, d, h, cx, cz, zf, x0, door, put, box, r, tower }) {
      const wall = theme.wall[0], cap = theme.wall[1], lip = 0.3, back = cz - d / 2;
      box(w, 0.08, d, cap, cx, h + 0.04, cz);
      for (const z of [zf - 0.09, back + 0.09]) { box(w + 0.08, lip, 0.2, wall, cx, h + lip / 2, z); box(w + 0.12, 0.06, 0.26, cap, cx, h + lip + 0.02, z); }
      for (const x of [x0 + 0.08, x0 + w - 0.08]) { box(0.2, lip, d, wall, x, h + lip / 2, cz); box(0.26, 0.06, d, cap, x, h + lip + 0.02, cz); for (const z of [zf - 0.1, back + 0.1]) { box(0.36, 0.5, 0.36, wall, x, h + 0.25, z); box(0.22, 0.16, 0.22, wall, x, h + 0.56, z); } }
      for (let x = x0 + 0.45; x < x0 + w - 0.2; x += 0.62) if (Math.abs(x - door) > 1.05) put('cyl', [0.065, 0.065, 0.3, 7], theme.beam, x, h - 0.36, zf + 0.1, { rx: Math.PI / 2 }); // beam ends, not through the name board
      if (adobe.roof === 'dome') {
        const R = Math.min(w, d) * (w > 5 ? 0.34 : 0.32), x = tower ? cx + 0.5 : cx, z = cz - 0.25;
        put('cyl', [R + 0.08, R + 0.12, 0.34, 18], wall, x, h + 0.2, z); put('cyl', [R + 0.1, R + 0.1, 0.1, 18], '#fbe8c4', x, h + 0.36, z); put('ball', R, adobe.tiles, x, h + 0.36, z);
        put('cyl', [0.035, 0.035, 0.42, 6], '#f4cf6a', x, h + 0.5 + R, z); put('ball', 0.1, '#f4cf6a', x, h + 0.62 + R, z);
      } else { // a cloth on four poles, with cushions and jars in its shade
        const x = cx + w * 0.2, z = cz - 0.2, a = Math.min(2.4, w * 0.42), n = Math.round(a / 0.3);
        for (const s of [-1, 1]) for (const f of [-1, 1]) put('cyl', [0.045, 0.05, 1.15, 7], theme.beam, x + s * a / 2, h + 0.62, z + f * 0.75);
        for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; box(a / n + 0.01, 0.04, 1.8, adobe.cloth[i % 2], x - a / 2 + k * a, h + 1.2 - Math.sin(k * Math.PI) * 0.16, z); }
        for (const [q, c] of [[-0.3, adobe.tiles], [0.2, '#f2b63f']]) box(0.42, 0.14, 0.42, c, x + q * a, h + 0.16, z + 0.1);
        for (const [q, k, c] of [[0, 1, '#c0683a'], [0.34, 0.8, '#a5552f'], [0.62, 0.9, '#d3a565']]) { const X = x0 + 0.62 + q; if (adobe.wind) break; put('cyl', [0.17 * k, 0.11 * k, 0.24 * k, 9], c, X, h + 0.2, z + 0.5); put('cyl', [0.09 * k, 0.17 * k, 0.2 * k, 9], c, X, h + 0.2 + 0.22 * k, z + 0.5); }
      }
      if (adobe.wind) { // the wind tower that cools the inn: slots high up catch the breeze
        const x = x0 + 1.15, z = cz - 0.35, H = 1.75; box(1.05, H, 1.05, wall, x, h + H / 2, z); box(1.2, 0.12, 1.2, cap, x, h + H, z); box(1.07, 0.12, 1.07, adobe.tiles, x, h + 0.62, z);
        for (let i = 0; i < 4; i++) { box(0.13, 0.78, 0.03, '#4a2f1d', x - 0.33 + i * 0.22, h + 1.2, z + 0.53); box(0.03, 0.78, 0.13, '#4a2f1d', x + 0.53, h + 1.2, z - 0.33 + i * 0.22); }
        for (const s of [-1, 1]) for (const f of [-1, 1]) box(0.24, 0.24, 0.24, wall, x + s * 0.45, h + H + 0.16, z + f * 0.45);
      }
    }
    addStyledBuilding(b, theme, L, rnd) {
      const S = this.scene, form = theme.form, has = k => form.extras?.includes(k);
      const wallH = b.wallH ? b.wallH / 10 : 2.4, w = b.w, d = b.d - 0.55, cx = b.x + w / 2, cz = b.y + d / 2;
      const seed = hash(b.theme + b.x + ',' + b.y), glow = L.night > 0.5 ? '#ffd27a' : '#ffcf7a', em = L.night > 0.5 ? 1.0 : 0.55;
      const front = wallTex(theme, w, wallH, { seed, door: b.noDoor ? null : b.door.x - b.x, glow });
      const side = wallTex(theme, d, wallH, { seed: seed + 1, glow }), back = wallTex(theme, w, wallH, { seed: seed + 2, glow });
      const mat = t => new THREE.MeshLambertMaterial({ map: t.map, emissiveMap: t.emissive, emissive: col('#ffffff'), emissiveIntensity: form.wall === 'glass' ? 0.9 : em, transparent: true });
      const lambert = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: col(c), transparent: true, ...extra });
      const plain = lambert(theme.wall[1]);
      const parts = [];
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; S.add(mesh); parts.push(mesh); return mesh; };
      const box = (bw, bh, bd, c, x, y, z, extra) => add(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), lambert(c, extra)), x, y, z);
      add(new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), [mat(side), mat(side), plain, plain, mat(front), mat(back)]), cx, wallH / 2, cz);
      if (form.wall === 'limewash') box(w + 0.16, 0.1, d + 0.16, theme.beam, cx, 0.42, cz); // the deck the house stands on, over its piles
      else box(w + 0.12, 0.28, d + 0.12, form.wall === 'adobe' ? theme.wall[1] : L.mortar, cx, 0.14, cz);
      let top = wallH;
      if (form.roof === 'flat' || form.roof === 'dome') {
        box(w + 0.1, 0.16, d + 0.1, theme.roof[0], cx, wallH + 0.08, cz);
        const lip = 0.22;  // parapet
        box(w + 0.2, lip, 0.12, theme.trim, cx, wallH + 0.16 + lip / 2, cz + d / 2 + 0.04);
        box(w + 0.2, lip, 0.12, theme.trim, cx, wallH + 0.16 + lip / 2, cz - d / 2 - 0.04);
        box(0.12, lip, d + 0.2, theme.trim, cx - w / 2 - 0.04, wallH + 0.16 + lip / 2, cz);
        box(0.12, lip, d + 0.2, theme.trim, cx + w / 2 + 0.04, wallH + 0.16 + lip / 2, cz);
        top = wallH + 0.4;
        if (form.roof === 'dome') {
          const r = Math.min(w, d) * 0.36;
          add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert(theme.roof[2])), cx, wallH + 0.16, cz);
          box(0.08, 0.35, 0.08, theme.beam, cx, wallH + 0.16 + r + 0.15, cz);
          top = wallH + r + 0.5;
        }
      } else {
        const eaves = form.roof === 'eaves', low = form.roof === 'lowhip', rise = low ? Math.min(1.25, d * 0.3 + 0.3) : Math.min(1.9, d * 0.42 + 0.4), over = eaves ? 0.62 : low ? 0.5 : 0.35;
        const rg = roofGeo(w, d, rise, over, low ? Math.min(w * 0.22, 1.1) : 0);
        const rt = shingle(theme, Math.round((w + over * 2) * PX), Math.round(rg.userData.slope * PX), seed);
        add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ map: rt, side: THREE.DoubleSide, transparent: true })), cx, wallH, cz);
        if (low) for (let k = 0; k < Math.floor(w); k++) box(0.3, 0.16, 0.34, k % 2 ? '#7c8290' : '#8d93a0', cx - Math.floor(w) / 2 + 0.5 + k, wallH + rise + 0.05, cz, { flatShading: true }); // stones on the ridge
        else add(new THREE.Mesh(gableGeo(w, d, rise), lambert(theme.wall[0], { side: THREE.DoubleSide })), cx, wallH, cz);
        if (form.roof === 'canvas') { // the hem hangs in scallops front and back; a ridge pole sticks out at both ends
          const W2 = w + over * 2, hem = canvasTex(Math.round(W2 * PX), 7, (g, tw, th) => { for (let x = 0, k = 0; x < tw; x += 8, k++) { g.fillStyle = theme.roof[k % 2]; g.fillRect(x, 0, 8, th - 2); g.fillRect(x + 1, th - 2, 6, 1); g.fillRect(x + 2, th - 1, 4, 1); g.fillStyle = 'rgba(60,30,50,.2)'; g.fillRect(x, 0, 8, 1); } });
          for (const sz of [-1, 1]) add(new THREE.Mesh(new THREE.PlaneGeometry(W2, 0.32), new THREE.MeshLambertMaterial({ map: hem, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 })), cx, wallH - 0.15, cz + sz * (d / 2 + over));
          box(W2 + 0.4, 0.1, 0.1, theme.beam, cx, wallH + rise + 0.03, cz);
        }
        if (has('pennants')) { // flags on one sagging line, from a mast on the ridge to its far end
          const x1 = cx + w / 2, n = Math.floor(w / 0.55), tone = ['#ff7a62', '#ffd45a', '#3fb3b8', '#fff4e0'], y0 = wallH + rise;
          box(0.09, 1.2, 0.09, theme.beam, x1, y0 + 0.6, cz);
          const geo = new THREE.BufferGeometry(), v = [], c = [];
          for (let k = 0; k < n; k++) { const q = (k + 0.5) / n, x = x1 - q * w, y = y0 + 1.1 - q * 0.8 - Math.sin(q * Math.PI) * 0.25, t = col(tone[k % 4]); v.push(x - 0.18, y, cz, x + 0.18, y, cz, x, y - 0.34, cz); for (let i = 0; i < 3; i++) c.push(t.r, t.g, t.b); }
          geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
          add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true })), 0, 0, 0);
        }
        if (eaves) {  // ridge beam with end caps, and upturned tips at the four eave corners
          box(w + over * 2 + 0.1, 0.16, 0.2, theme.trim, cx, wallH + rise + 0.04, cz);
          for (const sx of [-1, 1]) {
            box(0.22, 0.34, 0.22, theme.trim, cx + sx * (w / 2 + over), wallH + rise + 0.12, cz);
            for (const sz of [-1, 1]) box(0.2, 0.22, 0.2, theme.roof[1], cx + sx * (w / 2 + over), wallH + 0.08, cz + sz * (d / 2 + over));
          }
        }
        top = wallH + rise;
        if (has('crystal')) {
          const shard = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshLambertMaterial({ color: col('#7ef0ff'), emissive: col('#3fc6e0'), emissiveIntensity: 0.9 + L.night })), cx, wallH + rise + 0.42, cz);
          shard.scale.set(0.7, 1.5, 0.7);
          const pl = new THREE.PointLight(col('#7ef0ff'), 0.6 + L.night, 5, 1.8); pl.position.set(cx, wallH + rise + 0.6, cz); S.add(pl); parts.push(pl);
        }
      }
      if (has('crystal') && (form.roof === 'flat' || form.roof === 'dome')) box(0.25, 0.7, 0.25, '#7ef0ff', cx, top + 0.3, cz, { emissive: col('#3fc6e0'), emissiveIntensity: 1 });
      if (has('chimney')) box(0.42, 1.1, 0.42, theme.beam, cx + w * 0.28, top - 0.2, cz - d * 0.15);
      if (has('stack')) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 2.6, 10), lambert('#5c4a44')), cx + w * 0.3, top + 1.1, cz - d * 0.2); box(0.46, 0.14, 0.46, '#8a3c30', cx + w * 0.3, top + 2.1, cz - d * 0.2); }
      if (has('tank')) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 12), lambert('#6b7280')), cx - w * 0.25, top + 0.45, cz); }
      if (has('antenna')) {
        box(0.05, 1.3, 0.05, '#2b2f3a', cx + w * 0.32, top + 0.65, cz + d * 0.2);
        box(0.12, 0.12, 0.12, '#ff4f6a', cx + w * 0.32, top + 1.32, cz + d * 0.2, { emissive: col('#ff4f6a'), emissiveIntensity: 1 });
      }
      if (has('pipes')) for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, wallH, 6), lambert('#6f8c95')), cx + sx * (w / 2 - 0.25), wallH / 2, cz + d / 2 + 0.06);
      if (has('neon')) for (const y of [0.1, wallH - 0.05]) box(w + 0.04, 0.05, 0.05, theme.trim, cx, y, cz + d / 2 + 0.03, { emissive: col(theme.trim), emissiveIntensity: 1.2 });
      if (has('awning') && !b.noDoor) box(1.3, 0.06, 0.6, '#c8553d', b.door.x + 0.5, Math.min(wallH - 0.3, 1.9), cz + d / 2 + 0.3);
      if (has('lamprail')) {
        const lz = cz + d / 2 + 0.36, n = Math.max(2, Math.floor(w / 1.5));
        box(w, 0.06, 0.06, theme.beam, cx, wallH - 0.02, lz);
        for (let k = 0; k < n; k++) box(0.18, 0.26, 0.18, '#ffb765', b.x + 0.35 + k * (w - 0.7) / (n - 1), wallH - 0.2, lz, { emissive: col('#ff9a3c'), emissiveIntensity: 0.6 + L.night * 0.6 });
      }
      if (has('gallery')) { // rope rail along the front, open at the door
        const gz = cz + d / 2 + 0.2, n = Math.max(2, Math.round(w)), xs = Array.from({ length: n + 1 }, (_, k) => b.x + 0.1 + k * (w - 0.2) / n), by = x => !b.noDoor && Math.abs(x - b.door.x - 0.5) < 0.75;
        for (const [k, x] of xs.entries()) { if (!by(x)) box(0.1, 0.62, 0.1, theme.beam, x, 0.31, gz); if (k < n && !by(x) && !by(xs[k + 1])) box(xs[k + 1] - x, 0.05, 0.05, '#e8cf9c', (x + xs[k + 1]) / 2, 0.48, gz); }
      }
      if (has('lanterns')) for (const sx of [-1, 1]) {
        const lx = cx + sx * (w / 2 - 0.35), lz = cz + d / 2 + 0.35;
        box(0.22, 0.3, 0.22, '#d6402f', lx, wallH - 0.15, lz, { emissive: col('#ff6a3c'), emissiveIntensity: 0.5 + L.night });
      }
      if (has('emblem')) add(new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), lambert('#f3e2b6', { side: THREE.DoubleSide })), cx, wallH - 0.32, cz + d / 2 + 0.02);
      if (b.sign && !b.noDoor) parts.push(this.addCutout(b.sign, b.door.x + 1.15, cz + d / 2 + 0.06, 0.75, false, null, wallH * 0.55));
      this.buildings.push({ b, parts, x0: b.x, x1: b.x + w, z0: b.y, z1: b.y + d, top });
    }
    /** A soft round glow, shared by lamps and smoke. */
    softTex() {
      if (!this.haloTex) { this.haloTex = canvasTex(32, 32, g => { const r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }); this.haloTex.minFilter = this.haloTex.magFilter = THREE.LinearFilter; }
      return this.haloTex;
    }
    /** `lightOnly`: the post is one of the town's own props. */
    addLamp(x, z, color, lightOnly = false) {
      const S = this.scene, L = this.L;
      if (!lightOnly) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.9, 0.09), new THREE.MeshLambertMaterial({ color: col('#2c2622') }));
      pole.position.set(x, 0.95, z); pole.castShadow = true; S.add(pole);
      const lan = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), new THREE.MeshBasicMaterial({ color: col(color).lerp(col('#ffffff'), 0.35) }));
      lan.position.set(x, 2.05, z); S.add(lan);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 4), new THREE.MeshLambertMaterial({ color: col('#2c2622') })); cap.rotation.y = Math.PI / 4; cap.position.set(x, 2.28, z); S.add(cap);
      }
      this.softTex();
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloTex, color: col(color), transparent: true, opacity: 0.35 + L.night * 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.position.set(x, 2.05, z); halo.scale.set(1.3, 1.3, 1); S.add(halo);
      const pl = new THREE.PointLight(col(color), L.lampI, 6, 1.8); pl.position.set(x, 1.95, z); S.add(pl);
      this.lampLights.push(pl);
    }
    addFountain(x, z, L) {
      const S = this.scene;
      const stone = new THREE.MeshLambertMaterial({ map: cobbleTex({ stone: ['#d8d2c8', '#c8c0b4', '#e4ded4', '#bcb4a8'], mortar: '#8a8278' }, 77) });
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.45, 18), stone); basin.position.set(x, 0.22, z); basin.castShadow = basin.receiveShadow = true; S.add(basin);
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.08, 18), new THREE.MeshLambertMaterial({ color: col('#4aa0e8'), emissive: col('#1a5a9a'), emissiveIntensity: 0.6 }));
      water.rotation.x = -Math.PI / 2; water.position.set(x, 0.47, z); S.add(water); this.water = water;
      const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 10), stone); col1.position.set(x, 0.85, z); col1.castShadow = true; S.add(col1);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.25, 0.22, 14), stone); bowl.position.set(x, 1.42, z); bowl.castShadow = true; S.add(bowl);
      const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 60; i++) p.push(x, 1.5, z);
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      this.spray = { pts: new THREE.Points(g, new THREE.PointsMaterial({ color: col('#cfeaff'), size: 0.06, transparent: true, opacity: 0.85, depthWrite: false })), x, z, seeds: [...Array(60)].map(() => [Math.random() * 6.28, Math.random()]) };
      S.add(this.spray.pts);
    }
    /** Town water: a lit surface just below the paving, carried past the map edge when the town ends in open sea.
     *  Godot: a water plane with a scrolling-normal shader. */
    addTownWater(m, list, L) {
      this.seaEast = list.some(([x]) => x === m.w - 1);
      if (!list.length) return;
      const tex = canvasTex(PX * 2, PX * 2, (g, w, h) => {
        const r = rng(91);
        g.fillStyle = L.night > 0.5 ? '#17305c' : '#2f7fb0'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) { g.fillStyle = ['#1f4a7e', '#122448', '#2a6a9c', '#4fb4d8'][i % 13 === 0 ? 3 : i % 3]; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 3 + Math.floor(r() * 5), 1); }
      });
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      // one quad per tile, textured by map position so the surface runs on across tiles
      const quads = list.map(([x, y]) => [x, y, x + 1, y + 1]);
      if (this.seaEast) quads.push([m.w, -30, m.w + 40, m.h + 30]);
      const pos = [], uv = [], index = [];
      quads.forEach(([ax, ay, bx, by], i) => {
        for (const [x, y] of [[ax, ay], [bx, ay], [ax, by], [bx, by]]) { pos.push(x, -0.012, y); uv.push(x / 2, -y / 2); }
        index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, emissive: col('#0e2a50'), emissiveIntensity: 0.6 }));
      mesh.receiveShadow = true; this.scene.add(mesh);
      this.townWater = tex;
    }
    /** A detailed model (js/bastion_models.js) standing on an object's tile. */
    addModel(Models, o) {
      const group = Models.make(o.model, o.look); group.position.set(o.x + 0.5 + (o.dx || 0), 0, o.y + 0.5 + (o.dz || 0)); group.rotation.y = o.turn || 0; if (o.size) group.scale.setScalar(o.size);
      this.modelFlames.push(...group.userData.flames); if (group.userData.rift) this.modelRifts.push(group); this.scene.add(group);
      if (o.size) { group.traverse(x => { if (x.isMesh && !x.material.uniforms) { x.material = x.material.clone(); x.material.transparent = true; x.userData.shared = false; x.geometry = x.geometry.clone(); } }); this.tallModels.push(group); } // big enough to hide the hero: it fades by itself
      return group;
      if (o.light) { const pl = new THREE.PointLight(col(o.light), this.L.lampI, 6.5, 1.5); pl.position.set(group.position.x, 1.35, group.position.z + 0.7); this.scene.add(pl); }
    }
    /** A town landmark built from the part list in js/town_props.js. */
    addLandmark(parts, x, z, light) {
      const group = this.landmarkGroup(parts, x, 0, z);
      this.scene.add(group);
      if (light) { const pl = new THREE.PointLight(col(light), this.L.lampI * 0.7, 6, 1.7); pl.position.set(x, 1.8, z + 0.6); this.scene.add(pl); }
    }
    /** A landmark built from its part list. Its moving parts join `flames` and `orbits`; dropLandmark() takes them out again. */
    landmarkGroup(parts, x, y, z) {
      const group = new THREE.Group(); group.position.set(x, y, z); group.userData.moving = [];
      const shapes = {
        box: d => new THREE.BoxGeometry(...d), cyl: ([a, b, h, n]) => new THREE.CylinderGeometry(a, b, h, n), ball: r => new THREE.SphereGeometry(r, 14, 10),
        cone: ([r, h, n]) => new THREE.ConeGeometry(r, h, n), ring: ([r, t]) => new THREE.TorusGeometry(r, t, 6, 40),
      };
      const laid = cobbleTex({ stone: ['#ffffff', '#e4e4e4', '#d2d2d2', '#f0f0f0'], mortar: '#7c7c7c' }, 41);
      laid.wrapS = laid.wrapT = THREE.RepeatWrapping; laid.repeat.set(2, 1);
      for (const [shape, dims, color, px, py, pz, opt = {}] of parts) {
        const mat = new THREE.MeshLambertMaterial({ color: col(color), flatShading: shape === 'cone' });
        if (opt.stone) mat.map = laid;
        if (opt.glow) { mat.emissive = col(color); mat.emissiveIntensity = opt.glow; }
        const mesh = new THREE.Mesh(shapes[shape](dims), mat);
        mesh.position.set(px, py, pz); mesh.rotation.set(opt.rx || 0, opt.ry || 0, opt.rz || 0);
        mesh.castShadow = !opt.flame; mesh.receiveShadow = !opt.glow; group.add(mesh);
        if (opt.flame) { this.flames.push(mesh); group.userData.moving.push(mesh); }
        if (opt.orbit) { this.orbits.push({ mesh, r: Math.hypot(px, pz), speed: opt.orbit }); group.userData.moving.push(mesh); }
      }
      return group;
    }
    dropLandmark(group) {
      const gone = new Set(group.userData.moving);
      this.flames = this.flames.filter(mesh => !gone.has(mesh)); this.orbits = this.orbits.filter(o => !gone.has(o.mesh));
    }
    /** Open desert round a town: a low bank of sand and rock on its closed edge, and dunes that rise toward the horizon behind it.
     *  Godot: a MultiMesh of one low dune mesh. */
    /** The country past a town's last row: road, brook, hills, far woods, farmland and grazing animals (js/outskirts.js). */
    addOutside(m, land, L, treeSpots, small, cobble) {
      const S = this.scene, O = root.AVOutskirts, r = rng(land.seed), at = O.layout(land, r), H = m.h, Art = root.AVTownArt.models, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (const [x, y, s] of at.trees) treeSpots.push([x, H + y, s]);
      for (const [what, x, y, turn] of at.props) {
        const parts = O.MODELS[what] || Art[what]; if (!parts) continue;
        if (turn) { const g = bakeParts([[parts, 0, 0, 0]]); g.position.set(x, 0, H + y); g.rotation.y = turn; S.add(g); } else small.push([parts, x, 0, H + y]);
      }
      // a strip along a line, `wide` tiles across: the road past the last cobbles, and the brook
      const strip = (points, wide, lift, material, reps) => {
        const pos = [], uv = [], index = [], n = points.length; let run = 0;
        points.forEach((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; if (i) run += p.distanceTo(points[i - 1]);
          for (const s of [-1, 1]) { pos.push(p.x - dz / d * s * wide / 2, lift + p.y, p.z + dx / d * s * wide / 2); uv.push((s + 1) / 2 * wide * reps, run * reps); } if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
        material.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; S.add(mesh); return mesh;
      };
      const road = new THREE.CatmullRomCurve3(land.road.map(([x, y]) => V3(x, 0, H + y))).getPoints(70); for (const p of road) p.y = O.height(land, p.x, p.z - H);
      const tex = cobble.clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 1); tex.needsUpdate = true;
      strip(road, 2, 0.012, new THREE.MeshLambertMaterial({ map: tex }), 0.5);
      const B = land.brook, bed = []; for (let x = B.from[0]; x <= B.to[0]; x += 1) bed.push(V3(x, 0, H + O.brookAt(B, x)));
      strip(bed, B.wide + 0.7, 0.004, new THREE.MeshLambertMaterial({ color: '#a98d62' }), 1);
      strip(bed, B.wide, 0.008, new THREE.MeshPhongMaterial({ color: '#4fa3c4', emissive: '#1d4d66', emissiveIntensity: 0.35, shininess: 90, specular: '#ffe3bd' }), 1);
      const green = new THREE.MeshLambertMaterial({ flatShading: true }), hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 14), green, land.hills.length);
      land.hills.forEach(([x, y, w, h], i) => { hills.setMatrixAt(i, m4.compose(V3(x, -0.25, H + y), q.identity(), V3(w, h, w))); hills.setColorAt(i, col(L.grass[i % 4])); });
      const far = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), at.far.length * 2); // too far off to need trunks
      at.far.forEach(([x, y, up, s], i) => { for (const k of [0, 1]) { q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)); far.setMatrixAt(i * 2 + k, m4.compose(V3(x + k * s * 0.6, up + s * (0.75 + k * 0.35), H + y), q, V3(s, s * 0.95, s).multiplyScalar(1 - k * 0.3))); far.setColorAt(i * 2 + k, col(pick(r, L.leaf))); } });
      for (const mesh of [hills, far]) { mesh.frustumCulled = false; S.add(mesh); }
      if (land.sails) { const [x, y, z] = land.sails; this.sails = bakeParts([[O.MODELS.sails, 0, 0, 0]]); this.sails.position.set(x, y, H + z); S.add(this.sails); }
      this.grazers = land.animals.map(([key, x, y, size, lift = 0], i) => { const mesh = this.addCutout(key, x, H + y, size, i % 2 > 0, null, lift); mesh.userData.faceCamera = true; return { mesh, x, z: H + y, lift, n: i }; });
    }
    /** Sails turn, animals graze and take a few steps now and then. Godot: AnimationPlayers. */
    moveOutside(t) {
      if (this.sails) this.sails.rotation.z = t / 2600;
      for (const g of this.grazers || []) {
        if (g.lift) { g.mesh.position.set(g.x + Math.sin(t / 1700 + g.n) * 1.3, g.lift + Math.sin(t / 420 + g.n) * 0.22, g.z + Math.cos(t / 2300 + g.n * 2) * 0.9); g.mesh.scale.x = g.mesh.scale.y * (0.55 + 0.45 * Math.abs(Math.sin(t / 95 + g.n))); continue; }
        const beat = (t / 5200 + g.n * 0.37) % 2, go = smooth(beat < 1 ? beat : 2 - beat, 0.35, 0.65); // over, rest, back, rest
        g.mesh.position.x = g.x + go * 0.9; g.mesh.position.y = go > 0 && go < 1 ? Math.abs(Math.sin(go * Math.PI * 3)) * 0.07 : 0;
      }
    }
    addDunes(m, rnd) {
      const heaps = [], gloom = m.surround === 'gloom', { sand: SAND, stone: STONE } = BANKS[m.surround];
      const heap = (x, z, wide, high, colors) => heaps.push([x, z, wide * (0.85 + rnd() * 0.4), high * (0.75 + rnd() * 0.5), wide * (0.6 + rnd() * 0.25), rnd() * 0.8 - 0.4, pick(rnd, colors)]);
      for (let y = 0; y < m.h - 1; y++) for (let x = 0; x < m.w; x++) {
        if (W.get(m, x, y) !== K.GROUND || (x > 0 && x < m.w - 1 && y > 1)) continue;
        if (rnd() < 0.55) heap(x + 0.5, y + 0.5, 1.05, 0.5, SAND); if (rnd() < 0.3) heap(x + 0.3 + rnd() * 0.4, y + 0.5, 0.42, 0.5, STONE);
      }
      for (let i = 0; i < 15; i++) heap(-3 + i * (m.w + 6) / 14, -3 - (i % 3) * 2, 4.2, 1.5 + (i % 3) * 0.7, SAND);
      for (let y = 0; y < m.h - 2; y += 4) for (const side of [-1, 1]) heap(side < 0 ? -3.6 - (y % 8) * 0.4 : m.w + 3.6 + (y % 8) * 0.4, y + 1, 3, 1.3, SAND);
      const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshLambertMaterial({ flatShading: true }), heaps.length);
      const at = new THREE.Matrix4(), turn = new THREE.Quaternion();
      heaps.forEach(([x, z, w, h, d, ry, c], i) => { turn.setFromEuler(new THREE.Euler(0, ry, 0)); at.compose(V3(x, -0.06, z), turn, V3(w, h, d)); mesh.setMatrixAt(i, at); mesh.setColorAt(i, col(c)); });
      mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh);
      if (gloom) this.addOldStones(m, rnd);
    }
    /** Starfall's island: the rock it stands on, clouds all round and below, smaller islands with their own trees and crystals, stars and a moon.
     *  Godot: a MultiMesh for the clouds, a sky shader for the stars. */
    addCloudSea(m, rnd) {
      const S = this.scene, Art = root.AVTownArt.models, at = new THREE.Matrix4(), turn = new THREE.Quaternion(), rocks = [], clouds = [], sets = [];
      const crowd = (geo, list, glow) => { const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true, emissive: col(glow || '#000000') }), list.length); list.forEach(([x, y, z, w, h, d, ry, c], i) => { turn.setFromEuler(new THREE.Euler(0, ry, 0)); at.compose(V3(x, y, z), turn, V3(w, h, d)); mesh.setMatrixAt(i, at); mesh.setColorAt(i, col(c)); }); S.add(mesh); return mesh; };
      const ROCK = ['#8d88b8', '#7d78a8', '#9c97c4', '#6f6a9a'], CLOUD = ['#aeacd4', '#a1a1cf', '#bcb4d4', '#9797c8'];
      // the island: a slab under the town, broken rock along its edge
      const slab = new THREE.Mesh(new THREE.BoxGeometry(m.w, 2.4, m.h), new THREE.MeshLambertMaterial({ color: col('#7d78a8'), polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 40 })); slab.position.set(m.w / 2, -1.36, m.h / 2); S.add(slab);
      const steps = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.6, 8), new THREE.MeshLambertMaterial({ color: col('#b4afd4'), polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 40 })); steps.position.set(16, -0.42, m.h + 4); S.add(steps);
      const edge = (x, z) => rocks.push([x, -1.15 - rnd() * 0.5, z, 0.7 + rnd() * 0.4, 0.6 + rnd() * 0.3, 0.45 + rnd() * 0.25, rnd() * 3, pick(rnd, ROCK)]);
      for (let x = 0; x <= m.w; x += 1.1) { edge(x, m.h - 0.1); edge(x, -0.2); } for (let y = 1; y < m.h; y += 1.1) { edge(-0.2, y); edge(m.w + 0.2, y); }
      // smaller islands, drifting where they hide nothing
      for (const [x, y, z, r] of [[-7, 0.2, 5, 2.4], [-9, -0.6, 17, 2], [m.w + 7, 0.4, 7, 2.6], [m.w + 8.5, -0.8, 19, 2.1], [6, 1.4, -9, 2.4], [25, 1.9, -11, 2.8], [15.5, 3.2, -17, 2.2], [5, -2.2, m.h + 5.5, 1.5], [26.5, -2, m.h + 5, 1.7]]) {
        rocks.push([x, y - r * 0.36, z, r, r * 0.42, r * 0.8, rnd() * 3, '#7d78a8'], [x, y - r * 0.85, z, r * 0.62, r * 0.6, r * 0.5, rnd() * 3, '#6f6a9a'], [x, y - 0.02, z, r * 0.94, r * 0.12, r * 0.74, 0, '#6996aa']);
        sets.push([Art.sf_tree, x - r * 0.3, y + 0.05, z], [Art[pick(rnd, ['sf_crystal', 'sf_column', 'sf_statue'])], x + r * 0.4, y + 0.05, z + 0.2]);
      }
      crowd(new THREE.IcosahedronGeometry(1, 1), rocks); S.add(bakeParts(sets));
      // the clouds: a thick bank against the island, looser and larger farther out
      const cloud = (x, y, z, k) => { for (let i = 0; i < 3; i++) clouds.push([x + (i - 1) * k * 0.8, y - (i === 1 ? 0 : k * 0.12), z + rnd() * k * 0.4, k * (0.8 + rnd() * 0.5), k * (0.3 + rnd() * 0.14), k * (0.6 + rnd() * 0.3), rnd() * 0.6, pick(rnd, CLOUD)]); };
      for (let i = 0; i < 24; i++) cloud(-10 + i * (m.w + 20) / 23, -1.25 - rnd() * 0.5 - (i % 3) * 0.2, m.h + 1.5 + (i % 3) * 1.7, 1.3 + rnd() * 0.8);
      for (let i = 0; i < 26; i++) cloud(-14 + i * (m.w + 28) / 25, -1.2 - rnd() * 1.4 + (i % 3) * 0.5, -3.6 - (i % 3) * 6, 2.4 + rnd() * 1.6 + (i % 3));
      for (let y = 0; y < m.h; y += 3) for (const s of [-1, 1]) { cloud(s < 0 ? -3.4 - rnd() : m.w + 3.4 + rnd(), -1.7 - rnd() * 0.6, y, 1.8 + rnd()); cloud(s < 0 ? -9.5 - rnd() * 2 : m.w + 9.5 + rnd() * 2, -1.9, y + 1, 2.8 + rnd()); }
      crowd(new THREE.SphereGeometry(1, 10, 7), clouds, '#1e1d3c');
      const pos = []; for (let i = 0; i < 320; i++) pos.push(m.w / 2 + (rnd() - 0.5) * 130, 1 + rnd() * rnd() * 34, -30 - rnd() * 14);
      const sky = new THREE.BufferGeometry(); sky.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); S.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: col('#fff6dc'), size: 0.22, fog: false, transparent: true, opacity: 0.9 })));
    }
    /** The hills round Gloamhaven: older stones on them, a light here and there, and mist lying behind. Godot: a MultiMesh and a FogVolume. */
    addOldStones(m, rnd) {
      const Art = root.AVTownArt.models, sets = [], keys = ['gl_grave', 'gl_grave2', 'gl_grave3', 'gl_grave4', 'gl_shrooms', 'gl_lamps'];
      for (let i = 0; i < 26; i++) sets.push([Art[pick(rnd, keys)], 1.5 + i * (m.w - 3) / 25, 0.12, (i % 2) * 0.8 + 0.4]);
      for (let y = 3; y < m.h - 2; y += 2) for (const side of [-1, 1]) if (rnd() < 0.75) sets.push([Art[pick(rnd, keys)], side < 0 ? -0.8 - rnd() : m.w + 0.8 + rnd(), 0.05, y + rnd()]);
      for (const [key, x, z] of [['gl_grave', 3, 2.2], ['gl_grave3', 5.6, 3.1], ['gl_pumpkins', 9, 2.4], ['gl_grave2', 11.4, 3.2], ['gl_lamps', 13.4, 1.6], ['gl_lamps', 18.6, 1.6], ['gl_grave4', 21, 2.8], ['gl_shrooms', 23.6, 2], ['gl_grave', 26.4, 3], ['gl_barrow', 29, 2.2]]) sets.push([Art[key], x, 0, m.h + z]);
      this.scene.add(bakeParts(sets));
      for (let i = 0; i < 16; i++) { // mist: wide, thin, and never over a street
        const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.softTex(), color: col('#c9bfe6'), transparent: true, opacity: 0.2, depthWrite: false })), edge = i % 4;
        p.position.set(edge < 2 ? i * m.w / 15 : edge === 2 ? -3 - rnd() * 2 : m.w + 3 + rnd() * 2, 0.7 + rnd() * 0.6, edge < 2 ? -1.6 - rnd() * 3 : 2 + i * 1.5); p.scale.set(9 + rnd() * 5, 2.2 + rnd(), 1); this.scene.add(p);
      }
    }
    /** The city round a harbor town: roofs along its closed edge, lit towers behind them and across the bay, and the light of the signs lying on the water.
     *  Three meshes with one window texture each. Godot: a MultiMesh of box towers with an emissive window shader. */
    addSkyline(m, rnd) {
      const towers = [[], [], []], WALL = ['#2c3158', '#352f5c', '#263a5e'], small = [];
      const tower = (x, z, w, d, h) => towers[Math.floor(rnd() * 3)].push([x, z, w, d, h]);
      for (let y = 0; y < 2; y++) for (let x = 0; x < m.w; x += 2) if (W.get(m, x, y) === K.GROUND) tower(x + 1, y + 0.4, 1.96, 0.9, 1.5 + rnd() * 1.1 + (1 - y) * 0.9);
      for (let i = 0; i < 13; i++) tower(-7 + i * 2.5 + rnd(), -2.6 - (i % 3) * 2.4, 2 + rnd() * 1.2, 2, 4 + rnd() * 5);
      for (let y = 2; y < m.h - 1; y += 3) { tower(-1.3 - rnd() * 0.4, y + 1.5, 2.6, 2.7, 1.8 + rnd() * 1.6); tower(-4.8 - rnd(), y + 1.2, 3, 2.6, 3 + rnd() * 3); }
      for (let i = 0; i < 12; i++) tower(m.w - 6 + i * 3.1 + rnd(), -19 - rnd() * 5, 2.2 + rnd() * 1.2, 2, 2.5 + rnd() * 6);
      towers.forEach((list, k) => {
        if (!list.length) return;
        const paint = lit => canvasTex(64, 64, g => { const r = rng(300 + k); g.fillStyle = lit ? '#141532' : WALL[k]; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const on = r() < 0.42, c = r() < 0.7 ? '#ffd890' : r() < 0.5 ? '#7fe6ff' : '#ff8cc4'; g.fillStyle = on ? c : lit ? '#141532' : '#1d2246'; g.fillRect(x * 8 + 2, y * 8 + 2, 4, 4); } });
        const map = paint(false), glow = paint(true); for (const t of [map, glow]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
        const pos = [], nor = [], uv = [], index = [];
        for (const [x, z, w, d, h] of list) {
          const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, from = pos.length / 3;
          for (let i = 0; i < P.count; i++) { const flat = Math.abs(N.getY(i)) > 0.5; pos.push(P.getX(i) + x, P.getY(i) + h / 2, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(flat ? 0 : T.getX(i) * Math.max(1, Math.round(w * 2.2)) / 8, flat ? 0 : T.getY(i) * Math.max(1, Math.round(h * 2)) / 8); }
          for (const i of g.index.array) index.push(from + i); g.dispose();
          if (rnd() < 0.4) small.push([[['box', [w * 0.96, 0.06, 0.06], pick(rnd, ['#ff5fa8', '#5feaff', '#ffc35a', '#b48aff']), 0, 0, 0, { glow: 0.8 }]], x, h, z + d / 2]);
          if (h > 5.5) small.push([[['box', [0.05, 1.2, 0.05], '#59648a', 0, 0.6, 0], ['ball', 0.09, '#ff5566', 0, 1.24, 0, { glow: 1 }]], x, h, z]);
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
        this.scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, emissive: col('#ffffff'), emissiveMap: glow, emissiveIntensity: 0.85 })));
      });
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (W.get(m, x, y) === K.WATER) for (let i = 0; i < 2; i++) if (rnd() < 0.42) small.push([[['box', [0.05 + rnd() * 0.05, 0.004, 0.25 + rnd() * 0.5], pick(rnd, ['#ff5fa8', '#5feaff', '#ffc35a', '#b48aff']), 0, 0, 0, { glow: 0.1 }]], x + rnd(), 0, y + 0.5]);
      // the loading yard before the gate: painted bays, and freight at its far ends where it hides nothing
      const Art = root.AVTownArt.models, line = (x, z, w, d, c) => small.push([[['box', [w, 0.012, d], c, 0, 0, 0]], x, -0.01, z]);
      for (let x = -4; x < 24; x += 2.5) if (Math.abs(x - 16) > 2) line(x, m.h + 2.4, 0.09, 2.6, '#b9954a');
      for (const [x, w] of [[4.5, 19], [21.5, 5]]) line(x, m.h + 1.1, w, 0.09, '#b9954a');
      this.scene.add(bakeParts([['nh_container', 1.2, 3], ['nh_stack', -1.4, 3], ['nh_drums', 7.4, 2.6], ['nh_crates', 9.8, 2.9], ['nh_container', 22.4, 3.1]].map(([key, x, z]) => [Art[key], x, 0, m.h + z])));
      if (small.length) { const mesh = bakeParts(small); mesh.castShadow = false; this.scene.add(mesh); }
    }
    /** `kind`: 'palm' (tall stems, a crown of fronds), 'fir' (tiers under snow) or 'bare' (no leaves) in place of round leafy trees. */
    addTrees(spots, L, rnd, kind = '') {
      if (!spots.length) return;
      const S = this.scene, palms = kind === 'palm', bare = kind === 'bare', firs = kind === 'fir' || bare; // a bare crown is placed whole, as a fir's is
      const leafTex = canvasTex(16, 16, (g) => { const r = rng(5); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r(); g.fillStyle = v < 0.5 ? '#ffffff' : v < 0.8 ? '#dcdcdc' : '#b8b8b8'; g.fillRect(x, y, 1, 1); } });
      const trunkG = palms ? new THREE.CylinderGeometry(0.09, 0.15, 2.3, 6) : new THREE.CylinderGeometry(0.14, 0.22, 1.4, 6); trunkG.translate(0, palms ? 1.15 : 0.7, 0);
      const blobG = palms ? frondCrown() : bare ? bareCrown() : firs ? firCrown() : new THREE.IcosahedronGeometry(1, 1), per = palms ? 2 : firs ? 1 : 4;
      const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: col(palms ? '#8f6238' : L.trunk) }), spots.length);
      const blobsN = spots.length * per;
      const blobs = new THREE.InstancedMesh(blobG, new THREE.MeshLambertMaterial({ map: kind ? null : leafTex, vertexColors: firs, flatShading: true, side: palms ? THREE.DoubleSide : THREE.FrontSide }), blobsN);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      let bi = 0;
      this.treeData = [];
      spots.forEach(([x, z, sc], i) => {
        const s = 0.75 + (sc - 1) * 0.35 + rnd() * 0.25;
        m4.compose(V3(x, 0, z), q, V3(s, s, s)); trunks.setMatrixAt(i, m4);
        const td = { x, z, i, b0: bi, full: [], size: s, scale: 1 }; this.treeData.push(td); td.trunk = m4.clone();
        if (palms) for (let k = 0; k < per; k++) { // two crowns, one a little higher and turned
          q.setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)); m4.compose(V3(x, (2.24 + k * 0.1) * s, z), q, V3(s * (1 - k * 0.2), s, s * (1 - k * 0.2)));
          blobs.setMatrixAt(bi, m4); blobs.setColorAt(bi, col(['#5f9a4a', '#83b95c', '#6f8f4a'][Math.floor(rnd() * 3)])); td.full.push(m4.clone()); bi++;
        } else if (firs) { q.setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)); m4.compose(V3(x, 0, z), q, V3(s, s * (1 + rnd() * 0.25), s)); blobs.setMatrixAt(bi, m4); blobs.setColorAt(bi, col(['#ffffff', '#eef4f8', '#dfe9ee'][Math.floor(rnd() * 3)])); td.full.push(m4.clone()); bi++;
        } else for (let k = 0; k < 4; k++) {
          const a = rnd() * 6.28, r = k === 0 ? 0 : 0.42 * s;
          const bs = (k === 0 ? 0.85 : 0.55 + rnd() * 0.2) * s;
          q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3));
          m4.compose(V3(x + Math.cos(a) * r, (1.55 + (k === 0 ? 0.45 : rnd() * 0.5)) * s, z + Math.sin(a) * r), q, V3(bs, bs * 0.85, bs));
          blobs.setMatrixAt(bi, m4); blobs.setColorAt(bi, col(pick(rnd, L.leaf))); td.full.push(m4.clone()); bi++;
        }
        q.identity();
      });
      trunks.castShadow = blobs.castShadow = true; trunks.receiveShadow = true; blobs.receiveShadow = !firs; // thin cones would shade themselves in stripes
      S.add(trunks, blobs);
      this.trunks = trunks; this.blobs = blobs;
    }
    /** Ease trees out of the camera's sightline and restore them as the party passes. */
    cutTrees(target, offset, first) {
      const smooth = THREE.MathUtils.smoothstep, matrix = new THREE.Matrix4(), size = V3(1, 1, 1);
      const town = this.ex.map.kind === 'town'; // the town camera stands far back: the town's tree ring would fill the bottom of the picture
      // A film whose camera stands out in the forest round the town (Willowmere's rift, at the foot of the map): every tree in the
      // picture between the lens and what it looks at steps aside. Godot: the same test against the Camera3D frustum.
      const m = this.ex.map, P = this.camPos, Lk = this.camLook, film = this.ex.shot && P && Lk && (P.x < 0 || P.z < 0 || P.x > m.w || P.z > m.h);
      const fx = film ? Lk.x - P.x : 0, fz = film ? Lk.z - P.z : 0, D = Math.hypot(fx, fz) || 1, ux = fx / D, uz = fz / D;
      const wide = film ? Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * Math.max(1, this.camera.aspect) : 0;
      let dirty = false;
      for (const td of this.treeData || []) {
        const gap = td.z - target.z, along = gap / (offset.z || 1);
        const across = Math.abs(td.x - target.x - offset.x * along), cone = town ? 1 + 2.4 * along : 1; // the view widens toward the camera
        // In portrait, a nearby canopy can cover the leader's whole sprite even
        // when the exact camera-to-leader ray passes above the leaves.
        let cut = smooth(gap, 0, 0.65) * (1 - smooth(along, town ? 1.1 : 0.9, town ? 1.3 : 1.05))
          * (1 - smooth(across, 0.7 * td.size * cone, 2.3 * td.size * cone));
        if (film) {
          const vx = td.x - P.x, vz = td.z - P.z, depth = vx * ux + vz * uz, side = Math.abs(vx * uz - vz * ux), half = Math.max(0, depth) * wide;
          cut = Math.max(cut, smooth(depth, -1.5, 0) * (1 - smooth(depth, D - 1, D - 0.3)) * (1 - smooth(side, half + 0.4 * td.size, half + 1.4 * td.size))); // up to the town's last row, just short of what it looks at
        }
        const want = first ? 1 : 1 - 0.92 * cut;
        if (Math.abs(td.scale - want) < 0.002) continue;
        td.scale += (want - td.scale) * 0.24;
        size.setScalar(td.scale);
        matrix.copy(td.trunk).scale(size);
        this.trunks.setMatrixAt(td.i, matrix);
        td.full.forEach((full, k) => {
          const e = full.elements;
          matrix.copy(full).scale(size).setPosition(td.x + (e[12] - td.x) * td.scale, e[13] * td.scale, td.z + (e[14] - td.z) * td.scale);
          this.blobs.setMatrixAt(td.b0 + k, matrix);
        });
        dirty = true;
      }
      if (dirty) { this.blobs.instanceMatrix.needsUpdate = true; this.trunks.instanceMatrix.needsUpdate = true; }
      // Tall cut-outs (the Universe Rift) go see-through while the party stands behind them. Godot: the same fade on the sprite's modulate alpha.
      for (const mesh of this.cutouts) {
        const st = mesh.userData.seeThrough; if (!st) continue;
        const gap = st.z - target.z, along = gap / (offset.z || 1), across = Math.abs(st.x - target.x - offset.x * along);
        const cut = smooth(gap, 0, 0.5) * (1 - smooth(gap, 1.8, 3.2)) * (1 - smooth(along, 0.9, 1.05)) * (1 - smooth(across, 0.35 * st.size, 0.8 * st.size)); // only while it would hide the party
        const want = first ? 1 : 1 - 0.7 * cut;
        if (Math.abs(st.k - want) < 0.002) continue;
        st.k += (want - st.k) * 0.24;
        mesh.material.opacity = st.k; mesh.material.alphaTest = 0.5 * st.k; mesh.material.depthWrite = st.k > 0.95;
      }
    }
    addFences(m, L, rnd) {
      // short picket runs along the lower avenue edges in front of the houses' gardens
      const S = this.scene;
      const postG = new THREE.BoxGeometry(0.08, 0.55, 0.08), railG = new THREE.BoxGeometry(1, 0.06, 0.05);
      const mat = new THREE.MeshLambertMaterial({ color: col('#8a5a36') });
      const posts = [], rails = [];
      for (let y = 2; y < m.h - 2; y++) for (let x = 1; x < m.w - 1; x++) {
        if (W.get(m, x, y) !== K.GROUND || m.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d)) continue; // never along a house front, where the door is
        if (W.get(m, x, y + 1) === K.PLAZA && y > 18 && (x < 12 || x > 19) && rnd() < 0.9) { posts.push([x, y + 0.9]); rails.push([x + 0.5, y + 0.9]); }
      }
      if (!posts.length) return;
      const pm = new THREE.InstancedMesh(postG, mat, posts.length), rm = new THREE.InstancedMesh(railG, mat, rails.length * 2);
      const m4 = new THREE.Matrix4();
      posts.forEach(([x, z], i) => { m4.makeTranslation(x, 0.28, z); pm.setMatrixAt(i, m4); });
      rails.forEach(([x, z], i) => { m4.makeTranslation(x, 0.25, z); rm.setMatrixAt(i * 2, m4); m4.makeTranslation(x, 0.45, z); rm.setMatrixAt(i * 2 + 1, m4); });
      pm.castShadow = rm.castShadow = true; S.add(pm, rm);
    }
    /** Upright pixel-art cut-out that casts a real shadow (characters, props, signs). */
    addCutout(key, x, z, size, flip, light, lift = 0) {
      const S = this.scene;
      if (LPC_ID(key)) size *= LPC_CUTOUT;
      const tex = spriteTex(key, !!flip);
      const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: col('#ffffff'), emissiveMap: tex, emissiveIntensity: key === 'lm_portal' ? 0.6 : 0.18, transparent: true });
      const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
      mesh.scale.set(size, size, 1); mesh.position.set(x, lift, z); mesh.rotation.x = -0.12;
      mesh.userData.faceCamera = lift === 0;
      mesh.castShadow = true; S.add(mesh);
      if (light) { const pl = new THREE.PointLight(col(light), this.L.lampI * 0.7, 4, 2); pl.position.set(x, 0.9 * size, z + 0.2); S.add(pl); }
      this.cutouts.push(mesh);
      return mesh;
    }
    actor(id, key) {
      let a = this.actors.get(id);
      if (!a || a.key !== key) {
        if (a) { this.scene.remove(a.mesh); this.scene.remove(a.shadow); this.disposeObjects(a.mesh); this.disposeObjects(a.shadow); }
        const bulk = (root.AVWildBulk?.(key) || 1) * (root.AVCustom?.species?.(key)?.world || 1); // a species may stand taller than its cell (the owner's people and Siegelings: js/siegeling_people.js, js/siegeling_sprites.js)
        const pic = root.AVCustom?.pictureOf?.(key) || { quad: 1, foot: 0 };
        const mesh = this.addCutout(key, 0, 0, 1.25 * bulk * pic.quad, false, null);
        mesh.userData.faceCamera = false;
        const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.32 * bulk, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; this.scene.add(shadow);
        a = { key, mesh, shadow, frameKey: key, flip: false, lpc: LPC_ID(key), feetDrop: 1.25 * bulk * pic.quad * pic.foot }; this.actors.set(id, a);
      }
      a.seen = true;
      return a;
    }
    placeActor(id, key, px, py, dir, moving, t, dance) {
      const a = this.actor(id, key);
      if (this.modelRifts?.length) { const by = this.modelRifts.some(g => { const back = g.position.z - py - 0.5; return back > -0.6 && back < 4 && Math.abs(px + 0.5 - g.position.x) < 2.6; }); a.mesh.renderOrder = by ? 9 : 0; a.shadow.renderOrder = by ? 8 : 0; } // close behind an open rift: drawn over it
      if (a.lpc) {
        // LPC characters: their own walk / idle frame for the direction they face
        const L = window.AVLpc, fr = L.frame(a.lpc, dance?.clip || (moving ? 'move' : 'idle'), dir || 'down', dance?.at || 0, t); // a film may ask for another clip, `at` 0 to 1 through it
        if (fr.key !== a.frameKey) {
          const c = L.canvas(fr);
          if (c) {
            a.frameKey = fr.key;
            a.mesh.material.map = a.mesh.material.emissiveMap = lpcFrameTex(c);
            a.mesh.customDepthMaterial.map = a.mesh.material.map; a.mesh.material.needsUpdate = true;
            // Frames are 64px, or 128px for sheets with long weapons (some subclasses / specialities); the body is
            // BODY_PX tall in both. Scale the quad by the frame size and drop it so the feet sit on the ground,
            // as the battle view does — otherwise a 128px sheet draws the character at half size.
            const k = (fr.f / 64), base = a.baseSize || (a.baseSize = a.mesh.scale.y);
            // drop = how far below the feet the frame extends, relative to a standard 64px frame (feet at 62)
            a.mesh.scale.set(base * k, base * k, 1); a.feetDrop = base * k * (fr.f - fr.feet) / fr.f - base * 2 / 64;
          } else L.preload(key);
        }
      }
      const frameKey = a.lpc ? a.frameKey : root.AVSpriteAnim.frame(key, moving ? 'walk' : 'idle', t, dir);
      const flip = a.lpc ? false : dir === 'left' && frameKey === key;
      if (!a.lpc && (flip !== a.flip || frameKey !== a.frameKey)) {
        a.flip = flip; a.frameKey = frameKey;
        a.mesh.material.map = a.mesh.material.emissiveMap = spriteTex(frameKey, flip);
        a.mesh.customDepthMaterial.map = a.mesh.material.map; a.mesh.material.needsUpdate = true;
      }
      const bob = dance?.lift ?? (moving ? Math.abs(Math.sin(t / 95)) * 0.07 : 0);
      a.mesh.position.set(px + 0.5 + (dance?.sway || 0), bob - (a.feetDrop || 0), py + 0.62); a.shadow.position.set(px + 0.5, 0.012, py + 0.62);
      a.mesh.rotation.y = this.ex.viewMode === 'first' ? Math.atan2(this.camPos.x - a.mesh.position.x, this.camPos.z - a.mesh.position.z) : 0;
    }

    drawWarningAuras() {
      const aura = this.ex.battleWarningAura();
      for (let i = 0; i < this.ex.party.length; i++) {
        const actor = this.actors.get(i === 0 ? 'player' : 'party' + i);
        let ring = this.warningRings[i];
        if (!aura || !actor?.seen) { if (ring) ring.visible = false; continue; }
        if (!ring) {
          const geometry = new THREE.RingGeometry(0.49, 0.54, 36);
          geometry.rotateX(-Math.PI / 2);
          ring = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
          this.warningRings[i] = ring;
          this.scene.add(ring);
        }
        ring.visible = true;
        ring.position.copy(actor.shadow.position).setY(0.035);
        ring.scale.setScalar(aura.scale);
        ring.material.color.set(aura.color);
        ring.material.opacity = aura.opacity;
      }
      for (let i = this.ex.party.length; i < this.warningRings.length; i++) {
        if (this.warningRings[i]) this.warningRings[i].visible = false;
      }
    }

    /** A pickup's sparks, from the ground of tile (x, y). */
    sparkle(x, y, color) { this.airborne?.sparkle(x + 0.5, this.ex.map.kind === 'town' ? 0 : this.terrainTop(this.ex.map, Math.round(x), Math.round(y)), y + 0.6, color); }

    // ------------------------------------------------------------ picking
    projectMarker(x, y, lift) {
      const height = this.ex.map.kind === 'town' ? 0 : this.terrainTop(this.ex.map, Math.round(x), Math.round(y));
      const p = V3(x + 0.5, height + lift, y + 0.58).project(this.camera);
      if (Math.abs(p.z) >= 1) return null;
      return { x: (p.x + 1) * this.canvas.clientWidth / 2, y: (1 - p.y) * this.canvas.clientHeight / 2 };
    }
    pickTile(e) {
      const r = this.canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      // characters first (they're tall), then the ground plane
      const ex = this.ex;
      const hits = ray.intersectObjects([...this.actors.values()].filter(a => a.mesh.visible).map(a => a.mesh), false);
      const ladders = ray.intersectObjects(this.ladders.filter(l => l.mesh.visible).map(l => l.mesh), true);
      let selection = hits[0];
      if (ladders[0] && (!selection || ladders[0].distance < selection.distance)) selection = ladders[0];
      if (this.adventure) {
        const hit = ray.intersectObjects([...this.chunks.values()].flatMap(chunk => chunk.terrain), false)[0];
        if (selection && (!hit || selection.distance < hit.distance)) return this.pickObject(selection, ladders[0]);
        if (!hit) return null;
        const p = hit.point.clone().addScaledVector(ray.ray.direction, 0.001);
        return { x: Math.floor(p.x), y: Math.floor(p.z) };
      }
      if (selection) return this.pickObject(selection, ladders[0]);
      const t = -ray.ray.origin.y / ray.ray.direction.y; if (!(t > 0)) return null;
      const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
      return { x: clamp(Math.floor(p.x), 0, ex.map.w - 1), y: clamp(Math.floor(p.z), 0, ex.map.h - 1) };
    }
    /** A tall thing you can use (a battle site's landmark, a waystone) under the pointer, as the tile to walk to. The ground
     *  behind it would be picked otherwise. Null when somebody stands in front. Godot: an Area3D around the prop. */
    pickThing(e) {
      if (this.ex.viewMode === 'first') return null;
      const r = this.canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, { p, npcs } = this.ex;
      const over = (x, y, tall, wide) => {
        const foot = this.projectMarker(x, y, 0), top = this.projectMarker(x, y, tall), side = this.projectMarker(x + wide / 2, y, 0);
        return foot && top && side && Math.abs(px - foot.x) <= Math.abs(side.x - foot.x) && py <= foot.y + (foot.y - top.y) * 0.25 && py >= top.y;
      };
      const near = this.ex.objs.filter(o => (o.site || o.act) && o.block && !o.search && Math.hypot(o.x - p.x, o.y - p.y) < 24 && over(o.x, o.y, o.scale || 1, o.scale || 1)).sort((a, b) => b.y - a.y)[0];
      if (!near || npcs.some(n => n.py > near.y && over(n.px, n.py, 1.6, 0.9))) return null;
      return this.ex.standAt(near);
    }
    pickObject(hit, ladderHit) {
      if (hit === ladderHit) return this.ladders.find(l => l.mesh === hit.object.parent).l;
      const p = hit.object.position;
      return { x: Math.floor(p.x), y: Math.floor(p.z - 0.12) };
    }

    viewFov(mode) {
      const ratio = this.camera.aspect;
      if (mode === 'first') return ratio < 0.8 ? 72 : 55;
      return ratio < 0.8 ? 46 : ratio < 1.2 ? 38 : 30;
    }
    leaderTarget() {
      const ex = this.ex, f = ex.dialogFocus?.()?.actor || ex.camFollow || ex.p;
      return V3(f.px + 0.5, 0.62, f.py + (ex.o.demo ? (this.camera.aspect > 1 ? 1.7 : 1.6) : 0.55)); // on the title the menu covers the lower half, so the party stands higher
    }
    viewPose(mode, target, yaw = this.firstAim?.yaw ?? HEADING[this.ex.p.dir]) {
      const indoors = isRoom(this.ex.map), portrait = this.camera.aspect < 0.8;
      const fov = this.viewFov(mode) + (indoors && mode !== 'first' && mode !== '2d' ? 6 : 0);
      if (mode === '2d') {
        const { x, z } = this.ex.flatCameraFrame(), look = V3(x, 0, z);
        return { pos: look.clone().add(V3(0, 20 * Math.sin(FLAT_PITCH), 20 * Math.cos(FLAT_PITCH))), look, fov };
      }
      if (mode === 'first') {
        const p = this.ex.p, pos = V3(p.px + 0.5, 1.36, p.py + 0.5), pitch = this.firstAim?.pitch ?? -0.20;
        return { pos, look: pos.clone().add(V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))), fov };
      }
      // Godot: a dedicated title Camera3D pose for wide screens. Keep the occlusion ray on the actor,
      // lift the lens over nearby roofs, and place the party between the logo and bottom controls.
      if (mode === 'centered' && this.ex.o.demo && this.camera.aspect > 1) {
        return { pos: target.clone().add(V3(3.4, 12.8, 13)), look: target.clone().add(V3(0, 1.40, 0)), fov: 35 };
      }
      const conversation = !this.ex.o.demo && this.ex.dialogFocus?.();
      if (conversation) {
        const side = conversation.shot ? 1 : -1;
        const off = portrait ? V3(side * 1.5, 2.6, 5.2) : V3(side * 2.4, 2.35, 4.6);
        return { pos: target.clone().add(off), look: target.clone().add(V3(0, 0.15, 0)), fov: portrait ? 37 : 30 };
      }
      // Godot: use a higher Camera3D orbit to keep streets visible behind village gates.
      if (mode === 'centered' && this.ex.map.kind === 'journey' && !indoors) {
        return { pos: target.clone().add(V3(0, 8, portrait ? 10 : 9)), look: target, fov };
      }
      // Godot: ease the entrance Camera3D into the usual follow pose as the party leaves the gate.
      if (mode === 'centered' && !this.ex.o.demo && this.ex.map.id === 'town:4' && target.z > 13) {
        const t = smooth(target.z, 13, 22), dx = -1.1;
        const off = portrait ? V3(0, 4.4, 12) : V3(0, 4.1, 11);
        return { pos: target.clone().add(off.lerp(V3(dx, 7.6, 15), t)),
          look: target.clone().add(V3(0, 2.55 * t, 0)), fov: lerp(fov, portrait ? 47 : 42, t) };
      }
      const off = mode === 'offset'
        ? (indoors ? V3(2.1, 8.4, 8) : V3(this.adventure ? 3.6 : 0, portrait ? 13.4 : 12.9, portrait ? 11.5 : 12.5))
        : (indoors ? V3(0, 8.4, portrait ? 7.3 : 7.8) : portrait ? V3(0, 4.4, 12) : V3(0, 4.1, 11));
      // In a town the camera stands further back and a little higher, so the street ahead and the space around the party
      // show (players found towns cramped). Godot: a longer SpringArm3D on the town follow camera.
      if (mode === 'centered' && this.ex.map.kind === 'town' && !this.ex.o.demo) { const C = root.AVData.WORLD_HUD.townCamera; off.multiplyScalar(C.back).y *= C.rise; }
      const back = mode === 'centered' && !this.ex.o.demo && !this.ex.dialog ? this.landmarkView(this.ex.map, this.ex.p) : 0;
      const rise = mode === 'centered' && this.land && !this.ex.o.demo ? this.rockView(this.ex.map, this.ex.p) : 0;
      if (rise) off.lerp(portrait ? V3(0, 9.6, 9) : V3(0, 7.6, 8.6), rise * (1 - 0.75 * back));
      if (!back) return { pos: target.clone().add(off), look: target, fov };
      off.multiplyScalar(1 + 0.45 * back); off.y *= 1 - 0.3 * back;
      return { pos: target.clone().add(off), look: target.clone().add(V3(0, 1.9 * back, 0)), fov };
    }
    /** The move that says "you can go in here" (AVData.WORLD_HUD.placeCamera), eased over time on top of the usual pose.
     *  Godot: a Tween on the follow Camera3D when an entrance's Area3D is entered or left. */
    leanIn(pose, tgt, now) {
      const ex = this.ex, C = root.AVData.WORLD_HUD.placeCamera, L = this.lean ||= { w: 0, at: now }, dt = Math.min(60, now - L.at); L.at = now;
      const goal = ex.viewMode === 'centered' && !ex.reducedMotion?.matches ? ex.entranceAhead() : null, step = 1 - Math.exp(-dt * 3 / C.ease);
      if (L.map !== ex.map) Object.assign(L, { map: ex.map, w: 0, x: null });
      if (goal) { // from one door to the next the aim slides over
        const want = { x: goal.x + 0.5, z: goal.y + 0.5, back: goal.size ? C.big : C.door, up: goal.size ? C.up * goal.size : 0.5, low: C.low, ...(goal.south && C.south) };
        if (L.x == null || L.w < 0.02) Object.assign(L, want); else for (const k in want) L[k] += (want[k] - L[k]) * step;
      }
      L.w += ((goal ? 1 : 0) - L.w) * step; if (L.w < 0.002) return pose;
      const off = pose.pos.clone().sub(tgt), look = V3(tgt.x + (L.x - tgt.x) * C.aim, tgt.y + L.up, tgt.z + (L.z - tgt.z) * C.aim);
      const eye = V3(look.x + C.swing, tgt.y + off.y * L.low, tgt.z + off.z * L.back);
      return { ...pose, pos: pose.pos.clone().lerp(eye, L.w), look: pose.look.clone().lerp(look, L.w) };
    }
    /** 0..1: how far the camera steps back, down and looks up, so the top of a tall landmark north of the party is in view.
     *  Godot: the same eased weight on the follow Camera3D, or an Area3D south of each landmark. */
    landmarkView(m, p) {
      const near = (v, full, none) => { const t = clamp((none - v) / (none - full), 0, 1); return t * t * (3 - 2 * t); };
      return Math.max(0, ...(m.kind === 'world' && m.landmarks || []).map(l => { const south = p.py - l.y; return south < -1 ? 0 : near(Math.abs(l.x - p.px), 3, 6) * near(south, 7, 12) * near(-south, -1, 1); }));
    }
    /** 0..1: how much rock stands between the party and a low camera. The camera rises over it, or cut rock fills the lower screen.
     *  Godot: the same eased weight on the follow Camera3D. */
    rockView(m, p) {
      let rock = 0, all = 0; const x0 = Math.round(p.px), y0 = Math.round(p.py);
      for (let y = y0 + 1; y <= y0 + 8; y++) for (let x = x0 - 3; x <= x0 + 3; x++) { const k = (1 - Math.abs(x - p.px) / 4.5) * (1 - (y - p.py) / 10); if (k <= 0) continue; all += k; if (W.get(m, x, y) === K.CLIFF) rock += k; }
      const t = clamp((rock / all - 0.15) / 0.45, 0, 1); return t * t * (3 - 2 * t);
    }
    beginViewMove(from, to) {
      const flat = from === '2d' || to === '2d';
      const origin = from === '2d' || !this.camPos ? null : { pos: this.camPos.clone(), look: this.camLook.clone(), fov: this.camera.fov };
      this.viewMove = { from, to, origin, flat, elapsed: 0, last: null, duration: from === 'first' || to === 'first' ? 790 : 650 };
      if (from === '2d') this.canvas.style.opacity = '0';
    }
    endViewMove() {
      this.viewMove = null;
      this.canvas.style.opacity = '';
    }
    sampleViewMove(now, target) {
      const m = this.viewMove;
      m.elapsed += m.last == null ? 0 : Math.min(68, now - m.last);
      m.last = now;
      const delay = m.from === '2d' ? FLAT_HANDOFF_MS : 0;
      const total = delay + m.duration;
      const p = smooth(m.elapsed, delay, total);
      const from = m.origin || this.viewPose(m.from, target), to = this.viewPose(m.to, target);
      let pos, look;
      if (m.from === 'first' || m.to === 'first') {
        // Pan the look direction separately so pulling in to eye level never crosses its focal point.
        const a = from.look.clone().sub(from.pos).normalize(), b = to.look.clone().sub(to.pos).normalize();
        const yaw = Math.atan2(a.x, -a.z), pitch = lerp(Math.asin(a.y), Math.asin(b.y), p);
        const turn = yaw + angleDelta(yaw, Math.atan2(b.x, -b.z)) * p;
        pos = from.pos.clone().lerp(to.pos, p);
        look = pos.clone().add(V3(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), -Math.cos(turn) * Math.cos(pitch)));
      } else {
        look = from.look.clone().lerp(to.look, p);
        const a = from.pos.clone().sub(from.look), b = to.pos.clone().sub(to.look);
        const heading = Math.atan2(a.x, a.z), turn = heading + angleDelta(heading, Math.atan2(b.x, b.z)) * p;
        const distance = lerp(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z), p);
        pos = look.clone().add(V3(Math.sin(turn) * distance, lerp(a.y, b.y, p), Math.cos(turn) * distance));
      }
      if (m.flat) {
        // Reveal the flat art during the rise, with both views aligned as the blend finishes.
        const alpha = m.from === '2d' ? smooth(m.elapsed, 0, delay) : 1 - smooth(m.elapsed, total * FLAT_REVEAL_START, total);
        this.canvas.style.opacity = String(alpha);
      }
      return {
        pos, look, fov: lerp(from.fov, to.fov, p),
        flat: m.from === '2d' ? 1 - p : m.to === '2d' ? p : 0,
        eye: m.from === 'first' ? 1 - p : m.to === 'first' ? p : 0,
        done: m.elapsed >= total ? m.to : null,
      };
    }
    setViewProjection(fov, flat, target) {
      const camera = this.camera;
      if (!this.viewMove && camera.fov === fov && !this.flatProjection) return;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      this.flatProjection = flat > 0;
      if (!flat) return;
      const { width, depth } = this.ex.flatCameraFrame(), halfX = width / 2, halfY = depth * Math.sin(FLAT_PITCH) / 2;
      const ortho = new THREE.Matrix4().makeOrthographic(-halfX, halfX, halfY, -halfY, camera.near, camera.far);
      const p = camera.projectionMatrix.elements, focus = Math.max(2, camera.position.distanceTo(target));
      for (let i = 0; i < p.length; i++) p[i] = lerp(p[i] / focus, ortho.elements[i], flat);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    // ------------------------------------------------------------ frame
    render() {
      if (!this.scene) return;
      const ex = this.ex, now = performance.now(), t = ex.t;
      if (this.adventure) {
        if (this.land) this.easeAir(ex.map, now);
        else if ((ex.map.kind === 'world' || ex.map.kind === 'journey') && ex.biome !== this.lightBiome) {
          this.lightBiome = ex.biome;
          const L = this.L = lookFor(ex.map, ex.biome);
          this.scene.background.set(L.sky); this.scene.fog.color.copy(this.scene.background);
          this.sun.color.set(L.sun); this.sun.intensity = L.sunI;
          this.hemi.color.set(L.hemiS); this.hemi.groundColor.set(L.hemiG); this.hemi.intensity = L.hemiI;
          this.post.uniforms.grade.value.set(...L.grade); this.post.uniforms.night.value = L.night;
        }
        if (this.explorationLight) this.explorationLight.position.set(ex.p.px + 0.5, 2.4, ex.p.py + 0.5);
      }
      const tgt = this.leaderTarget(), move = this.viewMove && this.sampleViewMove(now, tgt);
      const eye = move ? move.eye : Number(ex.viewMode === 'first'), first = eye > 0.92;
      let pose = move || ex.shot || this.leanIn(this.viewPose(ex.viewMode, tgt), tgt, now); // ex.shot: a cinematic places the camera itself (js/portal_cinematic.js)
      if (move || ex.shot) {
        this.camPos = pose.pos; this.camLook = pose.look;
      } else if (first) {
        const heading = this.firstAim?.yaw ?? HEADING[ex.p.dir];
        if (!this.camPos) this.firstYaw = heading;
        this.firstYaw += angleDelta(this.firstYaw, heading) * 0.28;
        pose = this.viewPose('first', tgt, this.firstYaw);
        this.camPos = pose.pos; this.camLook = pose.look;
      } else {
        if (!this.camPos) { this.camPos = pose.pos.clone(); this.camLook = pose.look.clone(); }
        const k = ex.o.demo ? 0.03 : ex.dialog || ex.t < (ex.dialogCameraUntil || 0) ? 0.1 : ex.viewMode === 'offset' ? 0.12 : 1;
        this.camPos.lerp(pose.pos, k); this.camLook.lerp(pose.look, k);
      }
      this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
      this.camera.updateMatrixWorld();
      this.setViewProjection(pose.fov, move?.flat || 0, tgt);
      if (this.adventure) {
        const reach = ex.map.traffic ? 14 * eye + 4 : 0; // a street of towers is seen from further off
        this.scene.fog.near = lerp(16 - 4 * eye + reach, 28, move?.flat || 0);
        this.scene.fog.far = lerp(38 - 10 * eye + reach, 52, move?.flat || 0);
        this.syncChunks(ex.map);
        this.faceScenery(eye > 0.8);
      } else {
        for (const mesh of this.cutouts) if (mesh.userData.faceCamera) {
          mesh.rotation.y = eye > 0.8 ? Math.atan2(this.camPos.x - mesh.position.x, this.camPos.z - mesh.position.z) : 0;
        }
      }
      this.moveOutside(t);
      this.viewLight.position.copy(this.camPos).add(V3(0, -0.12, 0));
      this.viewLight.color.set(this.L.sun);
      this.viewLight.intensity = (0.35 + this.L.night * 0.9) * smooth(eye, 0.45, 0.95) * (0.97 + Math.sin(now / 290) * 0.03);
      for (const pair of this.ladders) if (pair.l.secret) this.updateSecret(pair, now); else pair.mesh.visible = ex.ladderVisible(pair.l);
      if (this.club) this.updateClub();
      for (const a of this.actors.values()) a.seen = false;
      const pk = ex.o.partyKeys();
      for (let i = ex.party.length - 1; i >= 1; i--) { const f = ex.party[i]; if (f.px === ex.p.px && f.py === ex.p.py) continue; if (pk[i]) this.placeActor('party' + i, pk[i], f.px, f.py, ex.p.dir, !!ex.p.mv, t + i * 60); }
      if (pk[0] && !first) {
        this.placeActor('player', pk[0], ex.p.px, ex.p.py, ex.p.dir, !!ex.p.mv, t);
        this.actors.get('player').mesh.material.opacity = 1 - smooth(eye, 0.72, 0.92);
      }
      for (const n of ex.npcs) {
        if (this.adventure && !this.chunks.has(W.key(Math.floor(n.px / CHUNK), Math.floor(n.py / CHUNK)))) continue;
        const dance = ex.dancePose(n);
        this.placeActor('npc' + n.id, n.key, n.px, n.py, dance?.dir || n.dir, !!dance || !!n.mv, t, dance);
        if (n.size) { const a = this.actors.get('npc' + n.id); if (!a.sized) { a.sized = true; a.mesh.scale.multiplyScalar(n.size); a.shadow.scale.multiplyScalar(n.size); a.feetDrop = (a.feetDrop || 0) * n.size; } } // smaller than its picture
        if (n.ghost) { const m = this.actors.get('npc' + n.id).mesh; m.castShadow = false; m.material.opacity = 0.72 + 0.08 * Math.sin(t / 420); m.material.emissiveIntensity = 0.5; m.material.emissive.set('#9fdcff'); } // a memory. Godot: modulate + emission
      }
      for (const a of this.actors.values()) a.mesh.visible = a.shadow.visible = a.seen;
      this.drawWarningAuras();
      // sun + shadow box follow the camera target
      const sunTarget = first || move ? tgt : this.camLook;
      this.sun.position.copy(sunTarget).add(this.sunOff); this.sun.target.position.copy(sunTarget); this.sun.target.updateMatrixWorld();
      // Use the camera's actual line to the leader for occlusion in both angles.
      const sight = this.camPos.clone().sub(tgt), distance = sight.length();
      this.cutTrees(tgt, sight, first);
      if (this.land) { for (const chunk of this.chunks.values()) for (const mark of chunk.marks) mark.fade(tgt, first); this.skyline.update(tgt, this.air.sky); }
      if (this.adventure) this.cutSceneryTrees(tgt, sight, first);  // before `sight` is normalised below
      const ray = new THREE.Ray(tgt, sight.normalize());
      if (this.adventure) this.cutTerrain(ray, distance, first);
      const box = new THREE.Box3(), hit = V3(0, 0, 0);
      const marks = (ex.map.objs || []).filter(o => o.key?.startsWith('wl_') && !o.landmark && Math.hypot(o.x - ex.p.px, o.y - ex.p.py) < 10).map(o => V3(o.x + 0.5, 1.1, o.y + 0.5));
      for (const bd of this.buildings) {
        box.min.set(bd.x0 - 0.3, 0, bd.z0 - 0.3); box.max.set(bd.x1 + 0.3, bd.top, bd.z1 + 0.3);
        const hides = !first && (box.containsPoint(tgt) || (ray.intersectBox(box, hit) && hit.distanceToSquared(tgt) < distance * distance));
        const op = hides ? 0.08 : !first && (this.fillsView(bd, tgt) || marks.some(mark => { // a quest landmark close by is worth seeing past a roof
          ray.origin.copy(mark); ray.direction.copy(this.camPos).sub(mark); const far = ray.direction.length(); ray.direction.normalize();
          return ray.intersectBox(box, hit) && hit.distanceToSquared(mark) < far * far;
        })) ? 0.25 : 1;
        ray.origin.copy(tgt); ray.direction.copy(sight);
        for (const p of bd.parts) for (const mat of [].concat(p.material || [])) {
          mat.opacity += (op - mat.opacity) * (hides ? 0.35 : 0.15); if (bd.b?.five) mat.depthWrite = op === 1; // a tower seen through must not cut out what is behind it
        }
      }
      // motes, fountain spray, lamp flicker
      for (const { light, glow, strength, phase, y } of this.roomFlames) {
        const flicker = Math.sin(t / 98 + phase) * 0.07 + Math.sin(t / 37 + phase) * 0.035;
        glow.scale.y = 1.55 + flicker * 5;
        glow.position.y = y + flicker * 0.18;
        if (light) light.intensity = strength * (1 + flicker);
      }
      this.airborne?.update(ex.reducedMotion?.matches ? null : Air.weatherFor(ex.map, ex.look), this.quality().weather ?? 1, tgt, this.rt.height, this.camera.fov);
      if (this.motes) {
        const mp = this.motes.geometry.attributes.position;
        for (let i = 0; i < mp.count; i++) { let y = mp.getY(i) + 0.003 + Math.sin(now / 700 + i) * 0.002; if (y > 3.9) y = 0.3; mp.setY(i, y); }
        mp.needsUpdate = true;
      }
      const riftKey = root.AVRiftArt?.KEY; if (this.riftFrame !== ex.riftFrame) { this.riftFrame = ex.riftFrame; for (const k of [riftKey, riftKey + '|f']) sprCache.get(k)?.redraw(); } // portals shimmer
      this.smokes?.forEach(({ x, y, z, puffs }, n) => puffs.forEach(p => { const k = (now / 5200 + p.userData.at + n * 0.13) % 1, size = 0.22 + k * 0.75; p.position.set(x + k * 0.5 + Math.sin(k * 5 + n) * 0.08, y + k * 1.5, z); p.scale.set(size, size, 1); p.material.opacity = 0.5 * Math.min(1, k * 6) * (1 - k); }));
      this.flames?.forEach((f, i) => { const s = 1 + Math.sin(now / 110 + i * 2) * 0.12; f.scale.set(2 - s, s, 2 - s); });
      this.orbits?.forEach((o, i) => { const a = now / 4200 * o.speed + i * 2; o.mesh.position.x = Math.cos(a) * o.r; o.mesh.position.z = Math.sin(a) * o.r; });
      for (const g of this.tallModels || []) { // out of the way once the camera is almost on top of it
        const near = THREE.MathUtils.smoothstep(this.camera.position.z - g.position.z, 3, 5.5); g.visible = near > 0.02; g.userData.fade = near;
        g.traverse(x => { if (x.isMesh && !x.material.uniforms) { x.material.opacity = near; x.castShadow = near > 0.5 && x.receiveShadow; } });
      }
      if (this.modelFlames?.length || this.modelRifts?.length) root.AVBastionModels.tick(now, this.modelFlames, this.modelRifts);
      this.traffic?.update(now, tgt, first);
      if (this.townWater) this.townWater.offset.set(now / 16000 % 1, now / 26000 % 1);
      if (this.spray) { const sp = this.spray.pts.geometry.attributes.position; this.spray.seeds.forEach(([a, ph], i) => { const k2 = ((now / 900) + ph) % 1; sp.setXYZ(i, this.spray.x + Math.cos(a) * k2 * 0.55, 1.5 + k2 * 0.6 - k2 * k2 * 1.4, this.spray.z + Math.sin(a) * k2 * 0.55); }); sp.needsUpdate = true; }
      for (let i = 0; i < this.lampLights.length; i++) this.lampLights[i].intensity = this.L.lampI * (0.93 + Math.sin(now / 160 + i * 1.7) * 0.04 + Math.sin(now / 47 + i) * 0.03);
      // render → post. Shadows: every other frame, and at once after a cut (a new map, a size, a scripted or moving camera)
      const sm = this.renderer.shadowMap; sm.autoUpdate = false;
      sm.needsUpdate = !!move || !!ex.shot || this.mapId !== this.shadowFor || ++this.shadowAge >= SHADOW_EVERY;
      if (sm.needsUpdate) { this.shadowAge = 0; this.shadowFor = this.mapId; }
      this.renderer.setRenderTarget(this.rt); this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null); this.renderer.render(this.postScene, this.postCam);
      return move?.done;
    }
    disposeObjects(parent) {
      parent.traverse(o => {
        if (o.userData.shared) { o.dispose?.(); return; }
        if (!o.userData.sharedGeo) o.geometry?.dispose();
        if (o.userData.roomFloor || this.roomMaterials?.includes(o.material)) {
          o.dispose?.();
          return;
        }


        for (const material of [].concat(o.material || [], o.customDepthMaterial || [])) {
          if (material.map && !material.map.isSharedSprite) material.map.dispose();
          if (material.emissiveMap && !material.emissiveMap.isSharedSprite) material.emissiveMap.dispose();
          material.dispose();
        }
      });
    }
    dispose() {
      if (!this.scene) return;
      this.disposeObjects(this.scene);
      for (const material of this.roomMaterials || []) { material.map?.dispose(); material.dispose(); }
      this.roomMaterials = null;


      for (const material of this.terrainMaterials?.values() || []) { material.map.dispose(); material.dispose(); }
      for (const material of this.propMaterials?.values() || []) material.dispose();
      this.terrainBox?.dispose(); this.propPlane?.dispose(); this.propLit?.dispose(); this.propLit = this.glints = this.air = this.skyline = null; this.land = false; this.floorProp?.dispose();
      this.explorationLight = this.haloTex = this.terrainMaterials = this.propMaterials = this.terrainBox = this.propPlane = this.floorProp = null;
      this.chunkJob = this.streamPosition = this.chunks = this.chunkIndex = this.pendingChunks = this.retiringChunks = this.rocks = null; this.treeData = null;
      this.sun?.shadow.map?.dispose();
      this.scene = null; this.airborne = null; this.spray = null; this.water = null; this.club = null; this.flames = null; this.orbits = null; this.smokes = null; this.sails = null; this.grazers = null; this.townWater = null; this.traffic = null; this.modelFlames = null; this.modelRifts = null; this.tallModels = null; this.environment?.dispose(); this.environment = null;
    }
    /** False while the browser has taken the context away and the canvas shows nothing. */
    get drawing() { return !this.renderer.getContext().isContextLost(); }
    destroy() {
      this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
      this.listening.abort();
      this.dispose(); if (this.postScene) this.disposeObjects(this.postScene); this.rt?.dispose();
      this.canvas.remove(); giveBack(this.renderer);
    }
  }
  const LIGHT_OF = o => o.light || (o.key === 't_torch' ? '#ff9a3a' : '#ffc46a');
  World3D.bakeParts = bakeParts; // js/five_worlds_art.js builds with it
  root.AVWorld3D = World3D;
})(window);
