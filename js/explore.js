/* ANIME VS+ Adventure — open-world exploration (HD-2D inspired).
 * 3/4 top-down tile view with elevation, upright pixel sprites, tilt-shift depth of field,
 * dynamic lights, weather particles, free movement, NPCs, towns and interiors.
 * Sprites: Angais/pixel-art-atlas-1.4m (CC0) via assets/sprites.png.
 */
(function (root) {
  'use strict';
  const W = root.AVWorld;
  const K = W.K;
  const META = root.AVSprites;
  const T = 16, DP = 12, E = 8; // tile width, tile depth on screen, elevation step
  const isRift = o => o.act === 'universePortal' || o.part === 'arch' && !!o.uid; // a way between worlds: the Universe Rift, or the one in the Old Arch
  const MINIMAP_MS = 100; // the corner map's redraw interval while walking

  // ---------------------------------------------------------------- sprites
  const SHEET = new Image(); let ready = false; const waiters = [];
  SHEET.onload = () => { ready = true; waiters.splice(0).forEach(f => f()); };
  window.AVSprites.load(SHEET);
  const flipC = new Map();
  const modernTiles = new Map();
  for (let i = 0; i < 6; i++) { const im = new Image(); im.src = `assets/expansion/rug_${i}.png`; modernTiles.set(`modern_rug_${i}`, im); }
  for (const asset of ['counter', 'shelf', 'cabinet', 'wares']) { const im = new Image(); im.src = `assets/expansion/shop_${asset}.png`; modernTiles.set(`modern_shop_${asset}`, im); }
  /**
   * LPC characters in the world (the class sprites and the cast: js/lpc_cast_data.js): drawn about 1.3 tiles tall,
   * walking or idling in the direction they face. Returns false for keys that are not LPC.
   */
  const WORLD_LPC_TILES = 1.3;
  function drawLpc(g, key, x, y, dir, moving, t, sc = 1, alpha) {
    const L = root.AVLpc, id = L && L.resolve(key);
    if (!id) return false;
    const fr = L.frame(id, moving ? 'move' : 'idle', dir || 'down', 0, t), c = L.canvas(fr);
    if (!c) { L.preload(key); return true; }
    const k = sc * 16 * WORLD_LPC_TILES / L.BODY_PX, s = Math.round(fr.f * k);
    if (alpha != null) g.globalAlpha = alpha;
    g.drawImage(c, Math.round(x - s / 2), Math.round(y - fr.feet * k), s, s);
    if (alpha != null) g.globalAlpha = 1;
    return true;
  }
  /** A picture cut to what is drawn in it. */
  function trimmed(art) {
    const { width: w, height: h } = art, d = art.getContext('2d').getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    const c = document.createElement('canvas'); c.width = Math.max(1, r - l); c.height = Math.max(1, b - t); c.getContext('2d').drawImage(art, -l, -t); return c;
  }
  function spr(g, k, x, y, sc = 1, o = {}) {
    // LPC characters standing as map objects (roaming rivals ...) face the viewer
    if (drawLpc(g, k, x, y, 'down', false, performance.now(), sc / 1.5 * 1.15, o.alpha)) return;
    // sprites drawn in code (NPC variants, monsters: js/custom_sprites.js); a variant shows its base until the atlas loads
    const C = window.AVCustom, cust = C && C.has(k) && (!C.baseOf(k) || C.isReady()) ? C.source(k) : null;
    if (!cust && C && C.baseOf(k)) k = C.baseOf(k);
    const f = cust ? [0, 0] : META.frames[k]; if (!f || (!cust && !ready)) return;
    const sw = cust ? cust.width : 16;   // 32px creatures keep their resolution in a 16px footprint
    let src = cust || SHEET, sx = f[0], sy = f[1];
    if (o.flip) {
      let c = flipC.get(k);
      if (!c) { c = document.createElement('canvas'); c.width = c.height = sw; const cg = c.getContext('2d'); cg.translate(sw, 0); cg.scale(-1, 1); cg.drawImage(cust || SHEET, f[0], f[1], sw, sw, 0, 0, sw, sw); flipC.set(k, c); }
      src = c; sx = 0; sy = 0;
    }
    const s = Math.round(16 * sc);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    if (o.skew) { g.save(); g.translate(Math.round(x), Math.round(y)); g.transform(1, 0, o.skew, 1, 0, 0); g.drawImage(src, sx, sy, sw, sw, -s / 2, -s, s, s); g.restore(); }
    else g.drawImage(src, sx, sy, sw, sw, Math.round(x - s / 2), Math.round(y - s), s, s);
    if (o.alpha != null) g.globalAlpha = 1;
  }

  function mulberry(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------------------------------------------------------- palettes
  const PAL = {
    outskirts: { g: ['#5aa646', '#4f9a3c', '#67b34f', '#478c36'], tall: ['#3f8a35', '#2f7a2a', '#55a245'], road: ['#c9a46a', '#b8945c', '#d6b47a', '#a8844c'], plaza: ['#b9b2a6', '#a39c90', '#cfc8bb'], top: ['#6aa84f', '#5c9a44'], face: ['#7d6a55', '#6b5946', '#8d7a63'], water: ['#3c8ee0', '#4a9bec', '#2f7fd0'], dark: 0, tint: 'rgba(255,230,180,0.06)' },
    ember: { g: ['#e0b469', '#d4a55a', '#ebc27a', '#c99650'], tall: ['#c9a04a', '#b89040', '#d6b05a'], road: ['#9a5a34', '#8a4e2c', '#a8683e'], plaza: ['#e8c48a', '#d4ab6c', '#f0d29a'], top: ['#d9a05a', '#c99050'], face: ['#a8643a', '#8f5430', '#b8744a'], water: ['#ff6a1f', '#ff8a3a', '#e0501a'], lava: true, dark: 0.12, tint: 'rgba(255,140,60,0.10)' },
    frost: { g: ['#eef7ff', '#dcecf8', '#f8fcff', '#d0e2f2'], tall: ['#c8dcec', '#b8cfe2', '#dbe8f4'], road: ['#a9c0d6', '#9bb4cc', '#b8cde0'], plaza: ['#b8c4d0', '#a8b4c2', '#c8d2de'], top: ['#f4faff', '#e4f0fa'], face: ['#7f9fbf', '#6f8fae', '#90b0cf'], water: ['#4a8fd0', '#5a9fe0', '#3a80c0'], dark: 0, tint: 'rgba(160,200,255,0.10)' },
    storm: { g: ['#55596e', '#4b4f63', '#5f6378', '#44485a'], tall: ['#4f7a4a', '#436e40', '#5a8a54'], road: ['#2e3142', '#282b3a', '#35384a'], plaza: ['#6a6e84', '#5e6278', '#767a90'], top: ['#3a3e52', '#33374a'], face: ['#2a2d3d', '#232634', '#32364a'], water: ['#1fb8d0', '#2ad0e8', '#16a0b8'], glowWater: '#3be8ff', dark: 0.5, tint: 'rgba(120,60,200,0.12)' },
    abyss: { g: ['#3b3348', '#342d40', '#433a52', '#2d2738'], tall: ['#5a4a3a', '#4d3f30', '#66563f'], road: ['#7a6e86', '#6d6279', '#887c94'], plaza: ['#4a4458', '#403b4d', '#55506a'], top: ['#2d2738', '#26212f'], face: ['#1f1a28', '#18141f', '#262130'], water: ['#5a2a6b', '#6b3a7d', '#4a205a'], glowWater: '#b34dff', dark: 0.58, tint: 'rgba(120,40,140,0.12)' },
    cave: { g: ['#4a4038', '#41382f', '#544840', '#3a322b'], tall: ['#5a5048', '#4d443c', '#665a50'], road: ['#5f5448', '#54493e', '#6a5e52'], plaza: ['#6a6e84', '#5e6278', '#767a90'], top: ['#2e2823', '#28221d'], face: ['#3a312a', '#2e2620', '#463b33'], water: ['#1d3a5a', '#24476b', '#16304d'], glowWater: '#3b8fd0', dark: 0.72, tint: 'rgba(255,170,90,0.06)' },
    rift: { g: ['#3d3a7a', '#35326e', '#4a468f', '#2f2c63'], tall: ['#5a8fd0', '#4a7fc0', '#6a9fe0'], road: ['#c9b6ff', '#b8a2f5', '#dccdff'], plaza: ['#e6e8ff', '#d4d8f5', '#f0f2ff'], top: ['#2f2c63', '#2a275a'], face: ['#211e4d', '#18163a', '#2a2660'], water: ['#0e0b2a', '#15113a', '#1a1648'], stars: true, dark: 0.38, tint: 'rgba(120,80,255,0.10)' },
  };
  PAL.meadow = { ...PAL.outskirts, g: ['#83b94f', '#74ac43', '#9aca62', '#68a13b'], tall: ['#67a743', '#579739', '#83bb54'], road: ['#d4b77b', '#c5a76c', '#e2c48b'], water: ['#48a5d4', '#59b3df', '#378fc2'], tint: 'rgba(255,244,166,0.07)' };
  PAL.coast = { ...PAL.outskirts, g: ['#c9c486', '#b8b878', '#dad097', '#a9ae70'], tall: ['#8da868', '#7b9759', '#a4b978'], road: ['#e0cb99', '#d1bb88', '#ebd6a7'], water: ['#329fc7', '#46b4d8', '#248db9'], tint: 'rgba(128,217,255,0.08)' };
  PAL.highlands = { ...PAL.frost, g: ['#87997d', '#778b72', '#9aab8e', '#6d8268'], tall: ['#6f8d70', '#5e7d61', '#829e7f'], road: ['#b4aaa0', '#a69b92', '#c6bbb0'], water: ['#6c9eb7', '#7db1c9', '#598da9'], tint: 'rgba(190,219,255,0.08)' };
  PAL.grove = { ...PAL.outskirts, g: ['#39764a', '#306b40', '#498756', '#285f38'], tall: ['#265d3b', '#1f5134', '#36714a'], road: ['#a49368', '#92815b', '#b4a276'], tint: 'rgba(69,161,93,0.12)' };
  PAL.marsh = { ...PAL.coast, g: ['#627e63', '#56735a', '#728c6d', '#4b6851'], tall: ['#456e59', '#395f4b', '#578068'], water: ['#397d85', '#438e96', '#2e707b'], tint: 'rgba(69,150,142,0.12)' };
  PAL.volcanic = { ...PAL.ember, g: ['#514540', '#453b39', '#62514a', '#393333'], tall: ['#705145', '#60443c', '#8a5d49'], road: ['#a16b49', '#8c5b40', '#bb7b50'], water: ['#ec5b22', '#ff8235', '#ce461f'], tint: 'rgba(255,96,40,0.13)' };
  PAL.crypt = { ...PAL.abyss, dark: 0.42, g: ['#4b4b59', '#40414e', '#5a5865', '#373943'], tall: ['#53515e', '#464450', '#65626d'], road: ['#8b8190', '#776e7e', '#a297a4'], tint: 'rgba(149,122,187,0.11)' };
  PAL.ruins = { ...PAL.cave, g: ['#77766c', '#68685f', '#8a897c', '#5e6059'], tall: ['#6e725f', '#5f6553', '#828570'], road: ['#a79b83', '#938871', '#b8aa90'], dark: 0.2, tint: 'rgba(204,189,139,0.08)' };
  // in-between ground that only exists as a look (js/world_geography.js)
  PAL.heath = { ...PAL.highlands, tint: 'rgba(214,214,190,0.07)' };
  PAL.steppe = { ...PAL.meadow, tint: 'rgba(255,214,130,0.08)' };
  PAL.moor = { ...PAL.crypt, dark: 0.28, tint: 'rgba(150,150,170,0.09)' };
  PAL.beach = { ...PAL.coast, tint: 'rgba(255,238,190,0.07)' };
  // the five worlds
  Object.assign(PAL, { jungle: PAL.meadow, shade: PAL.grove, city: PAL.storm, park: PAL.grove, hex: PAL.rift, wild: PAL.ember, cinder: PAL.volcanic, bonefield: PAL.ruins, glass: PAL.frost, glitch: PAL.storm, vault: PAL.ruins, drift: PAL.rift });
  PAL.hueco = { ...PAL.rift, dark: 0.22, tint: 'rgba(119,149,200,0.11)', water: ['#132139', '#1a2840', '#141b30'] };
  // What it costs a town's name to cover a small pin, which then has to step aside. Pins that are not listed are never covered.
  const SMALL_PINS = { ruin: 30, house: 30, tower: 30, cave: 45, shop: 45, inn: 45 };
  const MAP_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], '+': [0, 0, 1.6], '=': [0, 0, 1.6], '-': [0, 0, 1 / 1.6] };
  // How the open map changes with the width of the view, in tiles: over `region` the World map, down to `local` the Region map, then Local.
  const MAP_ZOOM = { region: 250, local: 82, least: 16, elsewhere: 45, spare: 0.2 };
  const MARK_SIZE = { world: 5, region: 3, local: 2 };   // tiles from the middle of a story, boss or quest mark to its tip
  // What each scale of the map shows: names on Local, quest marks on World, and the lines of the key.
  const LOCAL_NAMES = new Set(['shop', 'inn', 'exit', 'cave', 'ruin']), WORLD_MARKS = new Set(['stage', 'boss', 'main']);
  const LEGEND = { world: ['you', 'town'], region: ['you', 'town', 'shop', 'inn', 'cave'], local: ['you', 'exit', 'shop', 'house'] };
  const LEGEND_WORDS = { you: 'You', town: 'Town', shop: 'Shop', inn: 'Inn', cave: 'Cave', ruin: 'Ruins', exit: 'Exit / ladder', house: 'House' }, LEGEND_ART = { shop: 'sign_item', inn: 'sign_inn', cave: 'lm_cave', exit: 't_signpost', house: 'lm_house', town: 'lm_castle' };
  const POI_WORDS = { town: 'Town', village: 'Village', cave: 'Cave', shop: 'Shop', inn: 'Inn', house: 'House', ruin: 'Ruins', save: 'Save point', ladder: 'Ladder', exit: 'Way out' };
  const LEGEND_HOUSE = { shop: { type: 'shop', theme: 'willowShop' }, inn: { type: 'inn', theme: 'willowInn' }, house: { type: 'house', theme: 'willowLettie' }, ruin: { type: 'ruin', ruin: 'hall', stone: 'moss' } };
  /** One entry of the map's key: the same picture as on the map, then the word. */
  const legendEntry = kind => {
    const Art = root.AVWorldMap, b = LEGEND_HOUSE[kind], place = b ? Art?.buildingPicture(b) : Art?.townPicture({ town: 0, cave: 'cv_mouth' }[kind]), f = META.frames[LEGEND_ART[kind]];
    return `<span>${kind === 'you' ? '<i class="key-you"></i>' : place ? `<img class="xmap-key-place" src="${place.url}" alt="">` : f ? `<i class="key-art" style="background-image:url('${META.url}');background-position:-${f[0]}px -${f[1]}px"></i>` : ''}${LEGEND_WORDS[kind]}</span>`;
  };
  const landArt = root.AVWorldGround?.painter(T, DP);
  const FLOORS = { wood: ['#8a5a36', '#7a4e2e', '#9a6a40', '#6e4428'], stone: ['#7a7488', '#6d6779', '#86809a', '#625d6e'], tatami: ['#c8b878', '#b8a868', '#d6c888', '#a89858'] };

  const texCache = new Map();
  function tex(keyStr, draw, h = DP) {
    let c = texCache.get(keyStr);
    if (!c) { c = document.createElement('canvas'); c.width = T; c.height = h; draw(c.getContext('2d'), mulberry([...keyStr].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7))); texCache.set(keyStr, c); }
    return c;
  }
  const dither = (g, rnd, pal, w = T, h = DP, p = [0.6, 0.82, 0.95]) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = rnd(); g.fillStyle = r < p[0] ? pal[0] : r < p[1] ? pal[1] : r < p[2] ? pal[2] : (pal[3] || pal[1]); g.fillRect(x, y, 1, 1); } };
  function groundTex(biome, kind, v, frame = 0) {
    const P = PAL[biome];
    return tex(`${biome}|${kind}|${v}|${frame}`, (g, rnd) => {
      if (kind === K.GROUND) { dither(g, rnd, P.g); if (v === 0) { g.fillStyle = P.g[2]; for (let i = 0; i < 3; i++) g.fillRect(Math.floor(rnd() * 14), Math.floor(rnd() * 10), 2, 1); } }
      else if (kind === K.FOREST) { dither(g, rnd, [P.tall[1], P.tall[0], P.g[3] || P.g[1], P.tall[2]], T, DP, [0.45, 0.75, 0.92]); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, T, DP); }
      else if (kind === K.TALL) { dither(g, rnd, P.g); g.fillStyle = P.tall[1]; for (let i = 0; i < 10; i++) { const x = Math.floor(rnd() * 15), y = Math.floor(rnd() * 9) + 3; g.fillRect(x, y - 3, 1, 3); g.fillStyle = i % 2 ? P.tall[0] : P.tall[2]; g.fillRect(x + 1, y - 4, 1, 3); g.fillStyle = P.tall[1]; } }
      else if (kind === K.ROAD || kind === K.GATE) { dither(g, rnd, P.road, T, DP, [0.55, 0.8, 0.93]); if (biome === 'storm' && v % 2 === 0) { g.fillStyle = '#d8c24a'; g.fillRect(6, 5, 4, 1); } }
      else if (kind === K.PLAZA) { dither(g, rnd, P.plaza, T, DP, [0.7, 0.9, 0.98]); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, T, 1); g.fillRect(0, 0, 1, DP); g.fillRect(8, 6, T - 8, 1); g.fillRect(v % 2 ? 8 : 4, 0, 1, 6); g.fillRect(v % 2 ? 4 : 11, 6, 1, 6); }
      else if (kind === K.WATER) {
        dither(g, rnd, P.water, T, DP, [0.7, 0.9, 0.97]);
        g.fillStyle = P.lava ? '#ffd27a' : P.stars ? '#ffffff' : 'rgba(255,255,255,.55)';
        const n = P.stars ? 2 : 3;
        for (let i = 0; i < n; i++) { const x = (Math.floor(rnd() * 12) + frame * 3) % 14, y = Math.floor(rnd() * 11); g.fillRect(x, y, P.stars ? 1 : 3, 1); }
      }
      else if (kind === K.BRIDGE) { g.fillStyle = '#8a5a36'; g.fillRect(0, 0, T, DP); g.fillStyle = '#6e4428'; for (let x = 0; x < T; x += 4) g.fillRect(x, 0, 1, DP); g.fillStyle = '#a8744a'; g.fillRect(0, 0, T, 1); g.fillStyle = '#4a2f18'; g.fillRect(0, DP - 1, T, 1); }
      else if (kind === K.CLIFF) {
        dither(g, rnd, [P.face[2], P.face[0], P.face[1], P.top[0]], T, DP, [0.4, 0.75, 0.92]);
        g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 3; i++) { const x = Math.floor(rnd() * 12), y = Math.floor(rnd() * 9); g.fillRect(x, y, 3, 1); }
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 3; i++) { const x = Math.floor(rnd() * 12), y = Math.floor(rnd() * 9) + 2; g.fillRect(x, y, 2, 1); }
      }
    });
  }
  function faceTex(biome, h, v) {
    const P = PAL[biome];
    let c = texCache.get(`face|${biome}|${h}|${v}`);
    if (!c) {
      c = document.createElement('canvas'); c.width = T; c.height = h;
      const g = c.getContext('2d'); const rnd = mulberry(h * 97 + v * 13 + biome.length);
      dither(g, rnd, P.face, T, h);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 3; y < h; y += 5) g.fillRect(0, y, T, 1);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, T, 1);
      texCache.set(`face|${biome}|${h}|${v}`, c);
    }
    return c;
  }
  function floorTex(style, v) {
    return tex(`floor|${style}|${v}`, (g, rnd) => {
      const P = FLOORS[style] || FLOORS[style === 'planks' || style === 'parquet' ? 'wood' : 'stone'];
      dither(g, rnd, P, T, DP, [0.7, 0.9, 0.97]);
      g.fillStyle = 'rgba(0,0,0,.22)';
      if (style === 'wood' || style === 'planks' || style === 'parquet') { g.fillRect(0, 3, T, 1); g.fillRect(0, 7, T, 1); g.fillRect(0, 11, T, 1); g.fillRect((v * 5) % 16, 0, 1, 3); g.fillRect((v * 5 + 8) % 16, 4, 1, 3); }
      else if (style !== 'tatami') { g.fillRect(0, 0, T, 1); g.fillRect(0, 6, T, 1); g.fillRect(v % 2 ? 8 : 0, 0, 1, 6); g.fillRect(v % 2 ? 0 : 8, 6, 1, 6); }
      else { g.fillStyle = 'rgba(60,40,10,.35)'; g.fillRect(0, 0, T, 1); g.fillRect(0, 0, 1, DP); }
    });
  }

  // ---------------------------------------------------------------- explorer
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const SERVICE_ACTS = new Set(['region_service_door', 'region_service_survey']);
  const TOWN_PROMPT_RADIUS = 2.5, BANNER_MS = 3200;   // BANNER_MS: the length of `banner` in css/style.css
  const BATTLE_WARNING_RADIUS = 5;
  const WILD_GRACE_STEPS = root.AVData.ENCOUNTERS.grace, WILD_WARNING_STEPS = 3;
  const WILD_RED_MS = 1800;
  const MARKER_STYLES = {
    main: ['◆', '#ffd05d'], boss: ['♛', '#ff819a'], side: ['⚑', '#bde8a9'],
    questClue: ['✦', '#ffe0a0'], questFight: ['⚔', '#ffa485'], questCache: ['◇', '#ffbf78'],
    questShop: ['⌂', '#a5e4b7'], route: ['', '#eee0aa'], npc: ['', '#ffe0a0'], ladder: ['↕', '#d9b8ff'], peek: ['👁', '#ffe45c'], name: ['', '#ffffff'],
  };
  // encounter tuning lives in data (AVData.ENCOUNTERS)
  const ENC = () => root.AVData.ENCOUNTERS;
  const wildChance = tile => tile === K.TALL ? ENC().tall : tile === K.GROUND ? ENC().ground : tile === K.ROAD ? ENC().road : 0;
  const WARNING_AURA = {
    1: { color: '#f5f6ff', period: 1200 },
    2: { color: '#ffce56', period: 930 },
    3: { color: '#ff574f', period: 680 },
  };

  const HUD = root.AVData.WORLD_HUD;
  const hudChoices = k => k === 'auto' ? [['false', 'Off'], ['true', 'On']] : k === 'view' ? HUD.views.filter(([v]) => v !== '2d' || HUD.flatView) : root.AVData.SETTINGS_BOARD.tiles.find(t => t.key === k).options;
  // Drawn icons, so the buttons look the same on every phone (emoji don't). Godot: four SVG textures.
  const hudIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const HUD_ICON = {
    bag: hudIcon('<path d="M8.5 7V5.5a3.5 3.5 0 0 1 7 0V7"/><path class="fill" d="M5 11a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M8.5 21v-6h7v6M9 11h6"/>'),
    menu: hudIcon('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    options: hudIcon('<path d="M4 7h16M4 17h16"/><circle class="fill" cx="9" cy="7" r="3"/><circle class="fill" cx="15" cy="17" r="3"/>'),
    view: hudIcon('<path class="fill" d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle class="ink" cx="12" cy="12" r="2.6"/>'),
  };

  class Explorer {
    constructor(host, opts) {
      this.o = opts; this.host = host;
      host.innerHTML = `
        <div class="xw${opts.demo ? ' demo' : ''}">
          <canvas class="xcanvas"></canvas>
          <div class="xmarkers"></div>
          <div class="xreticle" aria-hidden="true" hidden></div>
          <div class="xencounter-status" role="status"></div>
          <div class="xhud-top"><div class="xloc" role="button" tabindex="0" aria-label="About this place"></div><div class="xtop"><span class="xdanger" data-level="safe" hidden title="Encounter danger"><i></i></span><span class="xgold" role="button" tabindex="0" aria-label="Wallet"></span></div></div>
          <div class="xmap">
            <div class="xmap-controls" hidden role="group" aria-label="Map scale">
              <button type="button" data-map-mode="world">World</button><button type="button" data-map-mode="region">Region</button><button type="button" data-map-mode="local">Local</button>
              <button type="button" class="xmap-areas" hidden>Areas</button>
              <button type="button" class="xmap-close" aria-label="Close map">×</button>
            </div>
            <div class="xmap-head"><div class="xmap-caption" hidden></div><div class="xmap-zoom" hidden role="group" aria-label="Move the map"><button type="button" data-map-zoom="me" aria-label="Back to where you are" hidden>◎</button><button type="button" data-map-zoom="in" aria-label="Closer">+</button><button type="button" data-map-zoom="out" aria-label="Further away">−</button></div></div>
            <div class="xmap-next" hidden><i></i><span><b></b><small></small></span><em></em><button type="button" class="xmap-move" hidden>Quick move</button></div>
            <div class="xmap-stage"><div class="xmap-image"><canvas class="xmap-under" aria-hidden="true" hidden></canvas><div class="xmap-pan"><canvas class="xmini" width="55" height="55" title="Open map" tabindex="0" role="button" aria-label="Open detailed map" aria-expanded="false"></canvas><div class="xmap-area-labels" aria-hidden="true"></div><div class="xmap-pois" aria-hidden="true"></div><div class="xmap-goal" aria-hidden="true" hidden><i>★</i></div><div class="xmap-player" aria-hidden="true" hidden><svg viewBox="0 0 24 24" focusable="false"><path d="M3 17 2 7l5 4 5-8 5 8 5-4-1 10H3Zm1 2h16v2H4z"/><circle cx="12" cy="12" r="1.3"/></svg></div><div class="xmap-point" hidden><i aria-hidden="true"></i><span role="status"><b></b><small></small></span></div></div></div></div>
            <button class="xview" type="button" hidden>${HUD_ICON.view}<span>3D</span></button>
            <div class="xmap-key" hidden><span>★ Your goal</span><span>◆ Next fight</span><span>♛ Boss</span><span>✦ Investigation</span></div>
          </div>
          <div class="xparty" role="button" tabindex="0" aria-label="Party details"></div>
          <div class="xgoal" role="group" aria-label="Goal" hidden><button type="button" class="xgoal-open"><i aria-hidden="true"></i><span class="xgoal-text"><b></b><small></small></span></button><button type="button" class="xgoal-go"><em aria-hidden="true"><strong></strong><small></small></em></button></div>
          <button type="button" class="xplace" hidden><i aria-hidden="true"></i><span class="xplace-text"><b></b><small></small></span><em aria-hidden="true"></em></button>
          <div class="xsheet" hidden><div class="xsheet-card" role="dialog" aria-modal="true" aria-labelledby="xsheet-title"><header class="xsheet-head"><div><small class="xsheet-sub"></small><h2 id="xsheet-title" class="xsheet-title"></h2></div><button type="button" class="xsheet-close" aria-label="Close">×</button></header><div class="xsheet-body"></div><div class="xsheet-actions"></div></div></div>
          <div class="xhint">WASD / Arrows to move · Shift to run · Space / Enter to talk · Click to walk · Map: World / Region / Local</div>
          <div class="xbanner"></div>
          <div class="xdialog" hidden><div class="xportrait" hidden></div><div class="xname"></div><div class="xtext"></div><div class="xmore" aria-hidden="true">▼</div><div class="xreplies" role="group" aria-label="Dialogue replies" hidden></div><button type="button" class="xskip" hidden>Skip ▸▸</button></div>
          <div class="xstick"><div class="xstick-base"><div class="xstick-knob"></div></div></div>
          <div class="xcluster" role="toolbar" aria-label="Actions">
            <button class="xc xbag" type="button" title="Bag (B)" aria-label="Bag">${HUD_ICON.bag}<span>Bag</span></button>
            <button class="xc xmenu" type="button" title="Menu (Esc)" aria-label="Menu">${HUD_ICON.menu}<span>Menu</span></button>
            <button class="xc xset" type="button" title="Options" aria-label="Options" aria-expanded="false" aria-haspopup="dialog">${HUD_ICON.options}<span>Options</span></button>
            <button class="xa" type="button" aria-label="Interact (Space)"><b>A</b><span class="xa-verb" hidden></span></button>
          </div>
          <div class="xsettings" role="dialog" aria-label="Options" hidden>
            <div class="xs-title">Options</div>
            ${['sound', 'view', 'graphics', 'auto'].map(k => `<div class="xs-pick" data-pick="${k}"><b id="xs-${k}">${HUD.quick[k]}</b><div class="xs-choices" role="group" aria-labelledby="xs-${k}">${hudChoices(k).map(([v, short, long]) => `<button type="button" class="${k === 'sound' ? 'xsound' : ''}" data-value="${v}" aria-label="${long || short}">${short}</button>`).join('')}</div></div>`).join('')}
            ${[['music', '📻'], ['help', '📖'], ['all', '⚙️'], ['quit', '⏏️']].map(([k, icon]) => `<button class="xs-row xs-${k}" type="button"${k === 'music' ? ' hidden' : ''}><i aria-hidden="true">${icon}</i><span>${HUD.rows[k][0]}<small>${HUD.rows[k][1]}</small></span></button>`).join('')}
          </div>
          <div class="xfade"></div>
        </div>`;
      this.$ = s => host.querySelector(s);
      this.canvas = this.$('.xcanvas');
      this.ctx = this.canvas.getContext('2d');
      this.low = document.createElement('canvas'); this.lctx = this.low.getContext('2d');
      this.dof = document.createElement('canvas'); this.dctx = this.dof.getContext('2d');
      this.lightC = document.createElement('canvas'); this.lightG = this.lightC.getContext('2d');
      this.keys = new Set(); this.path = []; this.particles = []; this.t = 0; this.paused = false; this.dialog = null;
      this.cam = { x: 0, y: 0 }; this.labels = [];
      this.markerNodes = new Map();
      this.mapMode = 'local'; this.mapExpanded = false; this.mapBases = new Map(); this.lastWorldPosition = null;
      this.stepsSince = 0;
      this.wildRolls = Array.from({ length: WILD_WARNING_STEPS }, () => Math.random());
      this.reducedMotion = root.matchMedia('(prefers-reduced-motion: reduce)');
      if (!opts.demo) root.__AVX = this; // debug handle
      this.bindInput();
      // The pause tab needs map data and input, but no world camera, arrival or frame loop.
      if (opts.mapOnly) {
        this.pause(true, 'map');
        this.load(opts.state.map, opts.state.x, opts.state.y, opts.state.dir, true);
        this.toggleMap(true);
        return;
      }
      this.resize();
      this.load(opts.state.map, opts.state.x, opts.state.y, opts.state.dir || 'down', true);
      this.last = performance.now();
      const go = () => { this._started = true; if (!this._still) this.frame(); };
      if (ready) go(); else waiters.push(go);
    }

    // ------------------------------------------------------------ setup
    resize() {
      if (!this.host.isConnected || this._still) {
        this.resizePending = true;
        if (this.host.isConnected && this.mapExpanded && !this.covers?.has('modal')) {
          this.drawMinimap(this.o.questMarkers?.(this.map) || []);
        }
        return;
      }
      this.resizePending = false;
      const cw = this.canvas.clientWidth || this.host.clientWidth || 800, ch = this.canvas.clientHeight || this.host.clientHeight || 600;
      // Match the backing store to physical pixels (iPhones are 3x). A 2x cap made the browser stretch every
      // frame by 1.5x, so art pixels came out 4 or 5 device pixels wide and the sprites looked soft and uneven.
      // Godot: viewport stretch mode "viewport" with integer scaling.
      const dpr = Math.min(3, root.devicePixelRatio || 1);
      this.scale = Math.max(2, Math.round(Math.min(ch / 216, cw / 300) * dpr * (this.o.zoom || 1)));
      this.cw2d = Math.round(cw * dpr); this.ch2d = Math.round(ch * dpr);
      this.VW = Math.ceil(this.cw2d / this.scale); this.VH = Math.ceil(this.ch2d / this.scale);
      this.dpr = dpr;
      if (this.map) this.size2D();
      if (this.v3) this.v3.resize();
      if (this.map) this.updateGoal();
      if (this.switchingView && this.v3?.viewMove?.flat) this.draw2D(this.o.questMarkers?.(this.map) || []);
    }
    /** Allocate the 2D backing canvases only while 2D is active or blending; shrink them to 1x1 in 3D to avoid an ~12 MB hidden buffer on phones. */
    size2D() {
      const need = !this.v3?.active || this.switchingView;
      const w = need ? this.cw2d : 1, h = need ? this.ch2d : 1, vw = need ? this.VW : 1, vh = need ? this.VH : 1;
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      for (const c of [this.low, this.dof, this.lightC]) if (c.width !== vw || c.height !== vh) { c.width = vw; c.height = vh; }
      this.lctx.imageSmoothingEnabled = false; this.ctx.imageSmoothingEnabled = false;
    }
    bindInput() {
      this._kd = e => {
        if (this.o.demo || this.covers?.has('modal') || this.covers?.has('hub')) return;
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (this.optionsOpen) {
          if (e.key === 'Escape') { e.preventDefault(); this.toggleOptions(false); }
          return; // Keep keyboard focus on Options while the world is suspended.
        }
        if (e.target === this.$('.xmini') && [' ', 'Enter'].includes(e.key)) { e.preventDefault(); this.toggleMap(); return; }
        if (this.mapExpanded && MAP_KEYS[e.key]) { e.preventDefault(); this.nudgeMap(...MAP_KEYS[e.key]); return; }
        if (!this.$('.xsheet').hidden) { if (e.key === 'Escape') { e.preventDefault(); this.closeSheet(); } return; }
        if (this.mapExpanded && e.key === 'Escape') { e.preventDefault(); this.toggleMap(false); return; }
        if (this.mapExpanded && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); this.setMapMode(['world', 'region', 'local'][+e.key - 1]); return; }
        if (e.target?.closest?.('.xmap') && e.key === 'Tab') return;
        const k = e.key.toLowerCase();
        if (this.dialog) {
          const replies = this.$('.xreplies');
          if (k === 'escape' && this.dialog.choices) {
            e.preventDefault();
            if (!e.repeat) this.finishDialog();
          } else if (!replies.hidden && ['arrowup', 'arrowdown'].includes(k)) {
            e.preventDefault();
            const buttons = [...replies.children], focused = buttons.indexOf(document.activeElement);
            const next = focused < 0 ? 0 : (focused + (k === 'arrowup' ? -1 : 1) + buttons.length) % buttons.length;
            buttons[next].focus();
          } else if ([' ', 'enter', 'e', 'z'].includes(k)) {
            if ((k === ' ' || k === 'enter') && !e.repeat && replies.contains(e.target)) return;
            e.preventDefault();
            if (!e.repeat) this.advanceDialog();
          }
          return;
        }
        if (this.paused) return;
        if (k === 'v') { if (!e.repeat) this.changeView(); return; }
        if (this.nearbyTown != null && (!this.place || this.place.kind === 'town') && (k === 'enter' || k === ' ')) {
          if (e.target?.tagName === 'BUTTON') return;
          if (k === 'enter') { e.preventDefault(); if (!e.repeat) this.enterNearbyTown(); return; }
        }
        if (k === 'escape' || k === 'm' || k === 'tab') { e.preventDefault(); this.o.onMenu(); return; }
        if (k === 'b') { e.preventDefault(); this.o.onBag ? this.o.onBag() : this.o.onMenu(); return; }
        if ([' ', 'enter', 'e', 'z'].includes(k)) {
          if (e.target?.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
          e.preventDefault(); if (!e.repeat) this.interact(); return;
        }
        const d = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }[k];
        if (d) { e.preventDefault(); this.keys.add(d); this.path = []; this.pendingInteract = null; }
        if (k === 'shift') this.run = true;
      };
      this._ku = e => {
        const k = e.key.toLowerCase();
        const d = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }[k];
        if (d) this.keys.delete(d);
        if (k === 'shift') this.run = false;
      };
      this._blur = () => this.keys.clear();
      this._resize = () => this.resize();
      root.addEventListener('keydown', this._kd); root.addEventListener('keyup', this._ku);
      root.addEventListener('blur', this._blur); root.addEventListener('resize', this._resize);
      this.canvas.addEventListener('click', e => { if (!this.o.demo) this.onClick(e); });
      this.$('.xmenu').addEventListener('click', () => !this.dialog && this.o.onMenu());
      this.$('.xbag').addEventListener('click', () => !this.dialog && (this.o.onBag ? this.o.onBag() : this.o.onMenu()));
      this.$('.xview').addEventListener('click', () => this.changeView());
      // Options popover (sound, view, graphics, all settings, quit). Godot: a PopupPanel anchored to the action cluster;
      // each row of choices is an HBox of toggle Buttons in one ButtonGroup.
      const pop = this.$('.xsettings'), setBtn = this.$('.xset');
      this.toggleOptions = open => {
        open = open ?? pop.hidden;
        const held = pop.contains(document.activeElement);
        this.optionsOpen = open;
        this.halt(open && !this.switchingView || !!this.covers?.size);
        pop.hidden = !open; setBtn.setAttribute('aria-expanded', String(open)); setBtn.classList.toggle('on', open);
        if (open) { this.refreshOptions(); pop.querySelector('.is-on')?.focus({ preventScroll: true }); }
        else if (held) setBtn.focus({ preventScroll: true });
        if (!this.o.demo && (open || this.$('.xsheet')?.hidden !== false)) root.AVAudio?.menuMusic(open);  // keep pause music while a panel is still open
      };
      setBtn.addEventListener('click', e => { e.stopPropagation(); if (!this.dialog) this.toggleOptions(); });
      this.host.addEventListener('pointerdown', e => { if (!pop.hidden && !e.target.closest('.xsettings, .xset')) this.toggleOptions(false); });
      const set = { auto: v => this.o.setAutoBattle(v === 'true'), sound: v => root.AVAudio?.setMode(v), view: v => this.changeView(v), graphics: v => this.setGraphics(v) };
      pop.addEventListener('click', e => {
        const choice = e.target.closest('.xs-choices button'); if (!choice) return;
        const kind = choice.closest('.xs-pick').dataset.pick;
        set[kind](choice.dataset.value);
        if (kind === 'sound') root.AVAudio?.sfx('blip'); // after the change, so Off is silent
        this.refreshOptions();
      });
      pop.querySelector('.xs-music').addEventListener('click', () => { this.toggleOptions(false); this.o.onMusic?.(); });
      pop.querySelector('.xs-help').addEventListener('click', () => { this.toggleOptions(false); this.o.onHelp?.(); });
      pop.querySelector('.xs-all').addEventListener('click', () => { this.toggleOptions(false); this.o.onSettings ? this.o.onSettings() : this.o.onMenu(); });
      pop.querySelector('.xs-quit').addEventListener('click', () => { this.toggleOptions(false); this.o.onQuit ? this.o.onQuit() : this.o.onMenu(); });
      this.$('.xplace').addEventListener('click', e => { e.stopPropagation(); this.usePlace(); });
      this.refreshOptions = () => {
        this.$('.xs-music').hidden = !this.o.hasMusic?.();
        const can = !this.$('.xview').hidden;
        const now = { auto: this.o.setAutoBattle && String(this.o.autoBattle()), sound: root.AVAudio?.mode, view: can && (this.viewTarget || (this.viewMode === 'offset' ? 'centered' : this.viewMode)), graphics: can && this.o.setGraphics && this.graphicsKey() };
        for (const row of pop.querySelectorAll('.xs-pick')) {
          const value = now[row.dataset.pick]; row.hidden = !value;
          for (const c of row.querySelectorAll('button')) { const on = c.dataset.value === value; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); }
        }
      };
      this.refreshOptions();
      this.$('.xdialog').addEventListener('click', () => this.advanceDialog());
      this.$('.xskip').addEventListener('click', e => { e.stopPropagation(); const dg = this.dialog; if (dg) { dg.onSkip?.(); this.finishDialog(dg.cb); } });
      this.$('.xa').addEventListener('click', () => (this.dialog ? this.advanceDialog() : this.interact()));
      // Floating thumbstick: touch anywhere in the left half, drag in any direction.
      this.stick = { x: 0, y: 0 };
      const zone = this.$('.xstick'), base = this.$('.xstick-base'), knob = this.$('.xstick-knob');
      let sid = null, ox = 0, oy = 0, tapFrom = 0;
      const RAD = 46;
      const home = () => { base.style.left = ''; base.style.top = ''; base.classList.remove('live'); knob.style.transform = ''; };
      zone.addEventListener('pointerdown', ev => {
        if (this.o.demo) return;
        ev.preventDefault(); sid = ev.pointerId; tapFrom = performance.now(); zone.setPointerCapture(sid);
        const r = zone.getBoundingClientRect(); ox = ev.clientX; oy = ev.clientY;
        base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('live');
        this.path = []; this.pendingInteract = null;
      });
      zone.addEventListener('pointermove', ev => {
        if (ev.pointerId !== sid) return;
        let dx = ev.clientX - ox, dy = ev.clientY - oy; const d = Math.hypot(dx, dy);
        if (d > 10) tapFrom = 0;
        if (d > RAD) { dx *= RAD / d; dy *= RAD / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const m = Math.min(1, d / RAD);
        this.stick = m < 0.18 ? { x: 0, y: 0 } : { x: dx / RAD, y: dy / RAD };
      });
      const end = ev => { if (ev.pointerId !== sid) return; sid = null; this.stick = { x: 0, y: 0 }; home();
        // The stick covers the lower left of the view: a quick tap there, without a push, is a tap on the ground under it.
        if (ev.type === 'pointerup' && performance.now() - tapFrom < 300 && this.viewMode !== 'first') this.onClick(ev);
      };
      zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
      this.$('.xmini').addEventListener('click', () => { if (!this.mapExpanded) this.toggleMap(true); }); // open, a tap is the start of a drag, so × or a tap beside closes it
      const image = this.$('.xmap-image'), spot = (x, y) => { const r = image.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height, r]; };
      root.AVMapHand.attach(image, {
        pan: (dx, dy) => { if (!this.grabMap()) return; const r = image.getBoundingClientRect(), c = this.mapCam; c.x -= dx / r.width * c.w; c.y -= dy / r.height * c.h; root.AVMapHand.hold(c, c.sheet); this.placeMap(); },
        zoom: (k, x, y) => { if (!this.grabMap()) return; const [fx, fy] = spot(x, y); this.zoomMap(k, fx, fy); },
        end: () => this.dropMap(),
      });
      this.$('.xmap-zoom').addEventListener('click', e => {
        const how = e.target.closest('[data-map-zoom]')?.dataset.mapZoom; if (!how) return;
        if (how === 'me') this.setMapMode(this.mapMode); else this.nudgeMap(0, 0, how === 'in' ? 1.6 : 1 / 1.6);
      });
      this.$('.xmap-close').addEventListener('click', () => this.toggleMap(false));
      // a tap beside the open map closes it, like the other sheets, and does nothing else
      let beside = false;
      const swallow = e => { e.stopPropagation(); e.preventDefault(); };
      this.host.addEventListener('pointerdown', e => { beside = this.mapExpanded && !e.target.closest('.xmap'); if (beside) swallow(e); }, true);
      this.host.addEventListener('pointerup', e => { if (beside && this.mapExpanded) { swallow(e); this.toggleMap(false); } }, true);
      this.host.addEventListener('click', e => { if (beside) { beside = false; swallow(e); } }, true);
      this.$('.xmap-areas').addEventListener('click', () => { if (!this.o.mapOnly) this.toggleMap(false); this.o.onAreaList(); });
      for (const button of this.host.querySelectorAll('[data-map-mode]')) button.addEventListener('click', () => this.setMapMode(button.dataset.mapMode));
      // Tap anywhere (or move the mouse) on the open map: the pointer goes there and says what it is.
      this.$('.xmap-pois').addEventListener('click', e => {
        const poi = e.target.closest('.xmap-poi'); if (!poi || !this.mapExpanded) return;
        this.mapPicked = poi.title; this.$('.xmap-caption').textContent = poi.title;
      });
      image.addEventListener('click', e => this.pointAt(e.clientX, e.clientY));
      image.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) this.pointAt(e.clientX, e.clientY); });
      this.$('.xmap-move').addEventListener('click', e => { e.stopPropagation(); this.o.onQuickMove?.(this); });
      // HUD panels: tap the location plate, party chips or wallet for details.
      // Godot: each HUD Control's gui_input opens a PopupPanel scene.
      const openOn = (sel, kind) => {
        const el = this.$(sel);
        el.addEventListener('click', e => { e.stopPropagation(); if (!this.dialog && !this.paused) this.openSheet(kind); });
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!this.dialog) this.openSheet(kind); } });
      };
      // The goal chip is two buttons: its words open the list of goals, its arrow walks there (and stops the walk).
      const pickGoal = () => { if (!this.dialog && !this.paused) this.o.onGoal?.(this); };
      this.$('.xgoal-open').addEventListener('click', e => { e.stopPropagation(); pickGoal(); });
      this.$('.xgoal-go').addEventListener('click', e => {
        e.stopPropagation(); if (this.dialog || this.paused) return;
        if (this.marching) { this.marching = null; this.path = []; } else if (this.o.canQuickMove?.(this.state())) this.o.onQuickMove?.(this); else pickGoal();
      });
      openOn('.xloc', 'place'); openOn('.xparty', 'party'); openOn('.xgold', 'wallet');
      this.$('.xsheet').addEventListener('click', e => { if (e.target === e.currentTarget) this.closeSheet(); });
      this.$('.xsheet-close').addEventListener('click', () => this.closeSheet());
      this.$('.xsheet-actions').addEventListener('click', e => {
        const b = e.target.closest('[data-sheet-act]'); if (!b) return;
        const act = b.dataset.sheetAct, kind = this.sheetKind;
        this.closeSheet();
        if (act === 'map') this.toggleMap(true);
        else this.o.onSheetAction?.(kind, act);
      });
    }

    /** Open a HUD detail panel: 'place' (built here from map data), 'party' or 'wallet' (built by the game). */
    openSheet(kind) {
      if (this.o.demo) return;
      if (this.mapExpanded) this.toggleMap(false);
      this.toggleOptions?.(false);
      const content = kind === 'place' ? this.placeSheet() : this.o.hudSheet?.(kind);
      if (!content) return;
      this.sheetKind = kind;
      this.$('.xsheet-sub').textContent = content.sub || '';
      this.$('.xsheet-title').textContent = content.title || '';
      this.$('.xsheet-body').innerHTML = content.html || '';
      this.$('.xsheet-actions').innerHTML = (content.actions || []).map(a => `<button type="button" class="btn${a.primary ? ' primary' : ''}" data-sheet-act="${a.id}">${a.label}</button>`).join('');
      const sheet = this.$('.xsheet'); sheet.hidden = false; sheet.dataset.kind = kind;
      if (!this.paused) { this.pause(true, 'sheet'); this.overlayPaused = true; }
      if (!this.o.demo) root.AVAudio?.menuMusic(true);
      this.$('.xsheet-close').focus({ preventScroll: true });
    }
    closeSheet() {
      const sheet = this.$('.xsheet'); if (sheet.hidden) return;
      sheet.hidden = true; this.sheetKind = null;
      if (!this.o.demo) root.AVAudio?.menuMusic(false);
      if (this.overlayPaused) { this.overlayPaused = false; this.pause(false, 'sheet'); }
    }
    /** Place panel content: what this town / area / building holds, from world data. */
    placeSheet() {
      const m = this.map, D = root.AVData, R = D.REGIONS[this.region] || D.REGIONS[0];
      const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      const icon = (key, size = 28) => `<span class="pxi" style="${root.AVRender?.spriteCss ? root.AVRender.spriteCss(key, size) : ''}"></span>`;
      const row = (key, name, blurb, tag = '') => `<div class="xs-place">${icon(key)}<div><b>${esc(name)}</b>${tag ? ` <span class="xs-tag">${esc(tag)}</span>` : ''}<small>${esc(blurb)}</small></div></div>`;
      const compass = (dx, dy) => { const a = Math.atan2(dy, dx), dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']; return dirs[(Math.round(a / (Math.PI / 4)) + 8) % 8]; };
      const people = this.npcs.filter(n => n.name && !/^npc_(chicken|sheep|dog|cat|cow|pig|horse|duck)/.test(n.key || ''));
      const peopleHtml = list => list.length ? `<h3>People</h3><div class="xs-people">${list.map(n => {
        const quest = this.o.questNpcMark?.(n);
        return `<span class="xs-person${quest ? ' quest' : ''}">${icon(n.key, 20)}${esc(n.name)}${quest ? ` <b>${quest}</b>` : ''}</span>`;
      }).join('')}</div>` : '';
      const extra = this.o.placeExtra?.(m, this.region) || '';
      if (m.kind === 'town') {
        const shops = m.buildings.filter(b => b.type !== 'house'), homes = m.buildings.filter(b => b.type === 'house').length;
        return {
          sub: `${/^village:/.test(m.id) ? 'Village' : 'Town'} · safe · ${R.name}`, title: m.name,
          html: `<p class="xs-lead">No wild battles inside the walls. Enter a building through its door.</p>${extra}
            <h3>Places</h3>${shops.map(b => row(W.placeInfo(b).icon, b.name, W.placeInfo(b).blurb)).join('')}
            ${homes ? row('lm_house', `Houses ×${homes}`, W.PLACE_INFO.house.blurb) : ''}
            ${row('t_signpost', m.exitNorth ? 'North gate' : 'Town gate', `Leads out to ${R.name}. Wild fighters roam outside (Lv ${R.minLevel}+).`)}
            ${peopleHtml(people)}`,
          actions: [{ id: 'map', label: '🗺 Town map', primary: true }],
        };
      }
      if (m.kind === 'interior') {
        const keeper = this.npcs.find(n => n.shop !== undefined && n.home) || this.npcs[0];
        const type = (m.id.split(':')[2] || '').replace(/\d+$/, '');
        const info = W.PLACE_INFO[m.name.split(' · ').pop()] || W.PLACE_INFO[type] || { icon: 'lm_house', blurb: '' };
        return {
          sub: 'Indoors', title: m.name,
          html: `${row(info.icon, m.name.split(' · ').pop(), info.blurb)}${keeper ? `<p class="xs-lead">Talk to ${esc(keeper.name)} at the counter${keeper.shop ? ' to shop' : ''}. Walk out the door to leave.</p>` : ''}${extra}${peopleHtml(people)}`,
          actions: [],
        };
      }
      if (m.kind === 'cave') {
        const lv = Math.max(R.minLevel, W.BIOME_DIFFICULTY[m.biome]?.minLevel || 0) + (m.levelBoost || 0);
        return {
          sub: `Underground · Lv ${lv}+`, title: m.name,
          html: `<p class="xs-lead">Caves are dark and dangerous. Wild fighters here start at Lv ${lv}. Bring a pickaxe: rocks with ore showing can be mined, and the best veins are deepest.</p>${extra}${peopleHtml(people)}`,
          actions: [{ id: 'map', label: '🗺 Map', primary: true }],
        };
      }
      // overworld area
      const frontier = W.BIOME_DIFFICULTY[m.biomeAt(this.p.x, this.p.y)];
      const near = (m.buildings || []).filter(b => !b.noDoor || b.type === 'ruin')
        .map(b => { const x = b.door?.x ?? b.x, y = b.door?.y ?? b.y; return { b, dx: x - this.p.x, dy: y - this.p.y, d: Math.hypot(x - this.p.x, y - this.p.y) }; })
        .filter(o => o.d < 45).sort((a, b) => a.d - b.d).slice(0, 6);
      const towns = (m.pois || []).map((p, ri) => ({ ri, dx: p.town[0] - this.p.x, dy: p.town[1] - this.p.y, d: Math.hypot(p.town[0] - this.p.x, p.town[1] - this.p.y) })).sort((a, b) => a.d - b.d)[0];
      return {
        sub: `${R.emoji} ${R.name} · ${frontier?.name || R.name}`, title: this.areaName || R.name,
        html: `<p class="xs-lead">Wild fighters here are Lv ${frontier?.minLevel || R.minLevel}+. Tall grass hides more of them.</p>${extra}
          ${towns ? `<h3>Nearest town</h3>${row('lm_castle', W.TOWNS[towns.ri]?.name || 'Town', `${Math.round(towns.d)} tiles ${compass(towns.dx, towns.dy)} · safe, with an inn and shops`)}` : ''}
          ${near.length ? `<h3>Nearby</h3>${near.map(o => row(W.placeInfo(o.b).icon, o.b.name || 'Building', `${W.placeInfo(o.b).blurb} · ${Math.round(o.d)} tiles ${compass(o.dx, o.dy)}`)).join('')}` : ''}`,
        actions: [{ id: 'map', label: '🗺 Area map', primary: true }],
      };
    }

    /** Open or close the full map. It opens on Local, close in on where the player stands, unless asked for another scale. */
    toggleMap(open = !this.mapExpanded, mode = 'local') {
      if (!open && this.o.mapOnly) return this.o.onMapBack();
      if (open && !this.mapExpanded) this.mapMode = mode;
      this.freeMap();
      if (open && !this.$('.xsheet').hidden) this.closeSheet();
      this.mapExpanded = open;
      // Full-screen map: hold the player still while it covers the view.
      if (open && !this.paused && !this.o.demo) { this.pause(true, 'map'); this.mapPaused = true; }
      else if (!open && this.mapPaused) { this.mapPaused = false; this.pause(false, 'map'); }
      this.$('.xmap').classList.toggle('is-open', open);
      this.$('.xmini').classList.toggle('big', open);
      this.$('.xmini').setAttribute('aria-expanded', String(open));
      this.$('.xmini').setAttribute('aria-label', open ? 'Map. Drag to move it, pinch or press plus and minus to zoom, Enter to close' : 'Open detailed map');
      this.$('.xmap-controls').hidden = this.$('.xmap-zoom').hidden = !open;
      this.$('.xmap-caption').hidden = !open;
      this.$('.xmap-key').hidden = !open;
      this.updateMapControls();
      this.updatePlace(); // no frame runs under the open map, so its chip is put away and brought back here
      this.updateGoal();
      this.drawMinimap(this.o.questMarkers?.(this.map) || []);
      if (open) this.pointHere();
    }
    /** The goal chip under the party: what is followed, how far and which way (`goal` option, from js/journal.js).
     *  Godot: a HUD Button that re-reads the Journal autoload when the player's tile changes. */
    updateGoal() {
      const chip = this.$('.xgoal'), next = this.$('.xmap-next'), follow = this.o.demo || this.dialog ? null : this.o.goal?.(this.state()), goal = this.mapExpanded ? null : follow;
      next.hidden = !this.mapExpanded || !follow;
      if (!next.hidden) {
        next.querySelector('i').textContent = follow.icon; next.querySelector('b').textContent = `Next: ${follow.name}`; next.querySelector('small').textContent = follow.step;
        next.querySelector('em').textContent = follow.distance ? `${follow.arrow} ${follow.distance}` : 'here';
      }
      this.$('.xmap-move').hidden = !!this.o.mapOnly || !follow || follow.distance <= 3 || !this.o.canQuickMove?.(this.state());
      chip.hidden = !goal;
      this.goalAt = goal ? { x: goal.x, y: goal.y } : null;
      if (!goal) { this.dockPlace(); return; }
      chip.dataset.kind = goal.ready ? 'ready' : goal.kind;
      chip.querySelector('i').textContent = goal.icon;
      chip.querySelector('b').textContent = goal.name;
      chip.querySelector('.xgoal-text small').textContent = goal.step;
      chip.querySelector('strong').textContent = goal.arrow;
      chip.querySelector('em small').textContent = goal.distance || 'here';
      const where = goal.distance ? `${goal.distance} steps ${goal.compass}` : 'You are here';
      chip.querySelector('.xgoal-open').setAttribute('aria-label', `Goal: ${goal.name}. ${goal.step}. ${where}. Change goal`);
      chip.querySelector('.xgoal-go').setAttribute('aria-label', this.o.canQuickMove?.(this.state()) ? `Quick move to ${goal.name}. ${where}` : `${where}. Change goal`);
      this.dockPlace();
    }
    /** Open the World map on the followed goal. */
    showGoalOnMap() {
      this.toggleMap(true, 'world');
    }
    setMapMode(mode) {
      this.freeMap(); this.mapMode = mode;
      if (!this.mapExpanded) this.toggleMap(true, mode);
      else { this.updateMapControls(); this.drawMinimap(this.o.questMarkers?.(this.map) || []); this.pointHere(); }
    }
    updateMapControls() {
      this.$('.xmap-areas').hidden = !this.o.areaList?.(this.map);
      for (const button of this.host.querySelectorAll('[data-map-mode]')) {
        const active = button.dataset.mapMode === this.mapMode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
        if (button.dataset.mapMode === 'world') button.textContent = this.map.atlasParent ? 'Atlas' : 'World';
      }
    }

    // ------------------------------------------------------------ maps
    load(id, x, y, dir, initial) {
      const from = this.map?.id || null, m = W.getMap(id);
      this.map = m;
      if (m.areaKey) m.hourAir = this.o.hour?.(m); // the 3D view reads its air from here
      this.wildWarningMs = 0;
      this.blockObj = new Set(); this.rowObjs = new Map(); this.rowBld = new Map(); this.bldTiles = new Set(); this.lights = []; this.narrowMemo = null;
      this.objs = m.objs.filter(ob => {
        const gate = ob.hideWhenGateOpen && this.gateAt(ob.x, ob.y);
        if (gate && this.o.gateOpen(gate)) return false;
        return !(ob.uid && this.o.isGone && this.o.isGone(ob.uid));
      });
      this.siteMarkers = null; this.services = m.objs.filter(o => SERVICE_ACTS.has(o.act)); // asked for on every frame, so not looked up among all things
      this.portal = this.objs.find(isRift);
      this.waystone = this.objs.find(o => o.act === 'waystone');
      this.placeMarkers = this.objs.filter(o => o.act === 'savePoint')
        .map(o => ({ x: o.x, y: o.y, kind: 'route', label: o.name }));
      this.rivalSites = m.kind === 'world' ? this.objs.filter(ob => ob.rival) : [];
      for (const ob of this.objs) {
        if (ob.block) this.blockObj.add(W.key(ob.x, ob.y));
        const r = ob.y; if (!this.rowObjs.has(r)) this.rowObjs.set(r, []); this.rowObjs.get(r).push(ob);
      }
      for (const r of this.rowObjs.values()) r.sort((a, b) => a.x - b.x);
      for (const b of m.buildings) {
        for (let yy = b.y; yy < b.y + b.d; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) if (!(xx === b.door.x && yy === b.door.y)) this.bldTiles.add(W.key(xx, yy));
        const fr = b.y + b.d - 1; if (!this.rowBld.has(fr)) this.rowBld.set(fr, []); this.rowBld.get(fr).push(b);
      }
      // each named townsperson is re-dressed from their name (js/custom_sprites.js): same base sprite, their own look
      const dress = n => window.AVCustom && n.name ? window.AVCustom.npcVariant(n.key, n.name) : n.key;
      this.npcs = [...m.npcs, ...this.o.guests?.(m) || []].filter(n => !(n.uid && this.o.isGone && this.o.isGone(n.uid))).map(n => ({ ...n, key: dress(n), px: n.x, py: n.y, mv: null, dir: 'down', next: performance.now() + 1000 + Math.random() * 3000 }));
      const sp = (x != null && y != null) ? { x, y } : m.spawn;
      if (m.kind === 'world') this.lastWorldPosition = { x: sp.x, y: sp.y };
      // Waystones can move between towns without a step on the overworld.
      if (/^town:\d+$/.test(id)) this.lastWorldPosition = null; // use this region's town pin
      this.party = this.o.partyKeys().map(() => ({ x: sp.x, y: sp.y, px: sp.x, py: sp.y, fx: sp.x, fy: sp.y }));
      this.p = { x: sp.x, y: sp.y, px: sp.x, py: sp.y, mv: null, dir: dir || 'down', bob: 0 };
      if (this.o.mapOnly) {
        this.areaName = m.areaAt?.(sp.x, sp.y) || '';
        return;
      }
      this.nearbyTown = null; this.showPlace(null);
      this.trail = [];
      this.path = []; this.pendingInteract = null; this.keys.clear();
      this.cam.x = this.p.px * T + 8 - this.VW / 2; this.cam.y = this.p.py * DP - this.VH / 2;
      this.clampCam(true);
      this.particles = [];
      this.region = m.kind === 'world' ? m.regionAt(sp.x, sp.y) : m.region;
      this.biome = m.biomeAt(sp.x, sp.y);
      this.areaName = m.areaAt?.(sp.x, sp.y) || '';
      this.buildMinimap();
      this.updateHud();
      if (this.v3) { this.v3.camPos = null; this.v3.resetFirstAim(); }
      this.sync3D();
      this.playMusic();
      this.updateBattleWarning();
      if (!(initial && this.o.quiet)) this.banner(m.kind === 'world' ? (this.areaName || root.AVData.REGIONS[this.region].name) : m.name, m.kind === 'world' ? root.AVData.REGIONS[this.region].name : m.kind === 'town' ? /^village:/.test(m.id) ? 'Village' : 'Town' : m.kind === 'cave' ? 'Underground' : '');
      this.o.onMove && this.o.onMove(this.state());
      this.o.onArrive?.(m, this, { initial: !!initial, from });
    }
    /** The song of the place the player is in. */
    playMusic() {
      const m = this.map; if (root.AVAudio && !this.o.demo) root.AVAudio.music(m.music || (m.kind === 'world' ? this.worldMusic(this.p.x, this.p.y) : m.kind === 'town' ? 'town' : m.kind === 'cave' ? (root.AVData.MUSIC.biome[this.biome] || 'cave') : 'home'));
    }
    state() {
      return { map: this.map.id, x: this.p.x, y: this.p.y, dir: this.p.dir };
    }
    warpTo(w) {
      if (this.wildWarningMs > 0) {
        this.wildWarningMs = 0; this.encounter(); return;
      }
      let id, x, y, dir = 'down';
      if (w.to === 'world' && w.town != null) { id = 'world'; ({ x, y, dir } = W.overworld().pois[w.town].outside); }
      else if (w.to === 'world') { id = 'world'; x = w.x; y = w.y; dir = w.dir || 'down'; }
      else if (w.to.startsWith('town:') && w.exitFrom) {
        const tm = W.getMap(w.to); const kind = w.exitFrom.replace(/\d$/, ''); const hn = w.exitFrom.match(/\d$/);
        const b = tm.buildings.find(bb => bb.type === kind && (hn ? String(bb.house) === hn[0] : true));
        id = w.to; x = b.door.x; y = b.door.y + 1;
      } else { id = w.to; x = w.x; y = w.y; dir = w.dir || 'down'; }
      if (root.AVAudio && !this.o.demo) root.AVAudio.sfx('door');
      this.fade(() => this.load(id, x, y, dir, false), w.ladder);
    }
    /** The town whose gate is in reach, if any. */
    updateNearbyTown() {
      let nearest = null, closest = TOWN_PROMPT_RADIUS;
      if (this.map.kind === 'world' && !this.o.demo && !this.paused && !this.dialog) this.map.pois.forEach(({ town: [x, y] }, ri) => {
        const distance = Math.hypot(x - this.p.px, y - this.p.py);
        if (distance <= closest) { nearest = ri; closest = distance; }
      });
      this.nearbyTown = nearest;
    }
    enterNearbyTown() {
      this.updateNearbyTown();
      if (this.nearbyTown == null) return;
      const town = `town:${this.nearbyTown}`;
      this.warpTo({ to: town, dir: W.getMap(town).exitNorth ? 'down' : 'up' });
      this.updatePlace();
    }
    fade(mid, climb) {
      const f = this.$('.xfade'), frame = this.$('.xw'); this.paused = true;
      if (climb) frame.dataset.climb = climb;
      f.classList.add('on');
      setTimeout(() => {
        if (this._dead) return;
        delete frame.dataset.climb;
        mid(); setTimeout(() => { f.classList.remove('on'); this.paused = !!this.covers?.size; }, 60);
      }, 260);
    }
    banner(title, sub) {
      const b = this.$('.xbanner');
      b.innerHTML = `<div class="xb-sub">${sub || ''}</div><div class="xb-title">${title}</div><div class="xb-line"></div>`;
      b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
      // below the chips on the left when they reach that far down (Godot: the same VBoxContainer)
      const chips = ['.xgoal', '.xplace'].map(s => this.$(s)).filter(c => !c.hidden).map(c => c.offsetTop + c.offsetHeight), low = Math.max(0, ...chips) + 10;
      b.style.top = low > this.$('.xw').clientHeight * 0.22 && this.$('.xw').clientHeight > 560 ? `${low}px` : '';
      this.bannerUntil = this.t + BANNER_MS;   // a clock, because animationend may never come
    }
    /** Music slot for a world tile: the area's base biome (AVData.MUSIC.biome), grave regions as fallback. */
    worldMusic(x, y) {
      const M = root.AVData.MUSIC, b = this.map.areaBiomeAt ? this.map.areaBiomeAt(x, y) : null;
      return M.biome[b] || (this.map.regionAt(x, y) >= 4 ? 'grave' : 'forest');
    }
    updateHud() {
      const m = this.map;
      const R = root.AVData.REGIONS[this.region];
      const areaName = this.areaName || '';
      const frontier = m.kind === 'world' ? W.BIOME_DIFFICULTY[m.biomeAt(this.p.x, this.p.y)] : null;
      this.$('.xloc').innerHTML = m.kind === 'sanctuary' ? `<b>${areaName}</b><span>${m.name} · ${this.o.caughtCount()} Pokémon caught</span>` : m.kind === 'world' ? `<b>${R.emoji} ${areaName || R.name}</b><span>${frontier?.name || R.name} · Lv ${frontier?.minLevel || R.minLevel}+</span>` : m.kind === 'cave' ? `<b>⛏️ ${m.name}</b><span>Underground · Lv ${Math.max(R.minLevel, W.BIOME_DIFFICULTY[m.biome]?.minLevel || 0) + (m.levelBoost || 0)}+</span>` : `<b>${m.name}</b><span>${m.kind === 'town' ? /^village:/.test(m.id) ? 'Village · safe' : 'Town · safe' : 'Indoors'}</span>`;
      if (m.kind === 'journey') { const bonds = this.o.bondLine?.(m.id); this.$('.xloc').innerHTML = `<b>${areaName}</b><span>${bonds || m.journeyTitle || m.name}</span>`; }
      if (m.kind === 'expedition') this.$('.xloc').innerHTML = `<b>${areaName}</b><span>${m.name} · ${this.o.expeditionStatus()}</span>`;
      if (m.kind === 'sanctuary' && this.o.pokemonBadge?.()) this.$('.xloc span').append(` · ${this.o.pokemonBadge()}`);
      this.$('.xmap-key').hidden = !this.mapExpanded;
      this.o.hud && this.o.hud(this.$('.xgold'), this.$('.xparty'));
      this.updateGoal();
    }

    updateBattleWarning() {
      this.warning = this.map.kind === 'world' && !this.o.demo ? this.battleWarning() : null;
      const status = this.$('.xencounter-status');
      const message = this.warning ? `${this.warning.title}. ${this.warning.detail}.` : '';
      if (status.textContent !== message) status.textContent = message;
      this.updateDangerOrb();
    }

    /** HUD danger orb: green when no fight is near, yellow when one is close, red (fast flash) when it is about to start.
     *  Uses the same prediction as the ground warning ring. Hidden on maps without random or placed battles.
     *  Godot: a TextureRect whose modulate and AnimationPlayer speed follow the danger level. */
    dangerLevel() {
      const m = this.map;
      if (this.o.demo) return null;
      if (m.kind === 'world') return !this.warning ? 'safe' : this.warning.level >= 3 ? 'danger' : 'near';
      if (m.kind === 'cave' && m.encounters) return this.stepsSince > ENC().caveGrace ? 'near' : 'safe';
      return null;
    }
    updateDangerOrb() {
      const orb = this.$('.xdanger');
      if (!orb) return;
      const level = this.dangerLevel();
      orb.hidden = !level;
      if (!level || orb.dataset.level === level) return;
      orb.dataset.level = level;
      orb.title = { safe: 'Safe: no battle nearby', near: 'Careful: a battle is close', danger: 'Danger: a battle is about to start' }[level];
    }

    battleWarningAura() {
      if (!this.warning) return null;
      const { color, period } = WARNING_AURA[this.warning.level];
      const pulse = this.reducedMotion.matches ? 0.5 : 0.5 - 0.5 * Math.cos(this.t * Math.PI * 2 / period);
      return { color, scale: 1 + 0.18 * pulse, opacity: 0.24 + 0.42 * pulse };
    }

    battleWarning() {
      if (this.wildWarningMs > 0) {
        return { level: 3, title: 'Wild battle imminent', detail: 'Battle starts shortly' };
      }
      const { x, y } = this.p;
      const tile = this.tile(x, y), chance = wildChance(tile);
      if (chance) {
        // These are the same rolls movement will use. Predict the distance on the current terrain.
        const roll = this.wildRolls.findIndex(value => value < chance);
        const steps = Math.max(0, WILD_GRACE_STEPS - this.stepsSince) + roll + 1;
        if (roll >= 0 && steps <= WILD_WARNING_STEPS) {
          return { level: steps === 3 ? 1 : 2, title: 'Wild battle close', detail: `Encounter chance in ${steps === 1 ? 'the next step' : `${steps} steps`} on this terrain` };
        }
      }
      let closest = BATTLE_WARNING_RADIUS + 1, warning = null;
      const consider = (tx, ty, title, detail) => {
        const distance = Math.abs(tx - x) + Math.abs(ty - y);
        if (distance < closest) { closest = distance; warning = { level: distance <= 3 ? 2 : 1, title, detail }; }
      };
      for (const [ri, poi] of this.map.pois.entries()) {
        if (!this.o.regionOpen(ri)) continue;
        const cleared = this.o.cleared(ri);
        poi.stages.forEach(([tx, ty], si) => {
          if (si <= cleared) consider(tx, ty, 'Battle nearby', root.AVData.REGIONS[ri].stages[si].name);
        });
      }
      for (const site of this.rivalSites) consider(site.x, site.y, 'Rival nearby', site.rival.enemy);
      return warning;
    }

    // ------------------------------------------------------------ minimap
    buildMinimap() {
      this.mapBase(this.map);
    }
    mapBase(m) {
      if (m.tileLook && root.AVWorldMap) return root.AVWorldMap.base(m);
      if (this.mapBases.has(m.id)) return this.mapBases.get(m.id);
      // Expedition maps can be large. Keep only recent minimap canvases.
      if (this.mapBases.size >= 8) this.mapBases.delete(this.mapBases.keys().next().value);
      if (m.mapSites) return this.expeditionMapBase(m);
      const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
      const g = c.getContext('2d');
      const col = { [K.VOID]: '#101525', [K.GROUND]: null, [K.TALL]: null, [K.FOREST]: null, [K.ROAD]: m.paving?.road?.pattern === 'ice' ? '#a9d9ee' : '#d8c08a', [K.WATER]: '#2f6fb8', [K.CLIFF]: '#5a4a3a', [K.BRIDGE]: '#a8744a', [K.GATE]: '#ff3d7f', [K.BLDG]: '#2a2d42', [K.PLAZA]: '#8e86c8', [K.FLOOR]: '#937c68', [K.WALL]: '#363243' };
      const img = g.createImageData(m.w, m.h);
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const t = W.get(m, x, y);
        let c2 = col[t];
        if (!c2) { const p = PAL[m.biomeAt(x, y)] || PAL.outskirts; c2 = t === K.FOREST ? p.tall[1] : p.g[t === K.TALL ? 3 : 0]; }
        const i = (y * m.w + x) * 4; const n = parseInt(c2.slice(1), 16);
        img.data[i] = n >> 16; img.data[i + 1] = (n >> 8) & 255; img.data[i + 2] = n & 255; img.data[i + 3] = 255;
      }
      for (const o of m.objs) if (o.tree) { const i = (o.y * m.w + o.x) * 4; img.data[i] *= 0.6; img.data[i + 1] *= 0.6; img.data[i + 2] *= 0.6; }
      g.putImageData(img, 0, 0);
      this.mapBases.set(m.id, c);
      return c;
    }
    expeditionMapBase(m) {
      const scale = 8, c = document.createElement('canvas');
      c.width = m.w * scale; c.height = m.h * scale;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const colors = { [K.GROUND]: '#8cc377', [K.TALL]: '#599461', [K.FOREST]: '#326649', [K.ROAD]: '#e9c99a',
        [K.PLAZA]: '#c3cbe1', [K.WATER]: '#289cae', [K.BRIDGE]: '#ad784c', [K.CLIFF]: '#68748a' };
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const tile = W.get(m, x, y), px = x * scale, py = y * scale, variant = (x * 7 + y * 11) % 17;
        if (m.atlasColors) {
          // Godot: a map texture tinted per district, with inked coast and road accents.
          const palette = m.atlasColors, wet = tile === K.WATER;
          const road = tile === K.ROAD || tile === K.BRIDGE;
          g.fillStyle = wet ? palette.sea : (palette[m.areaAt(x,y)] || palette.land);
          g.fillRect(px, py, scale, scale);
          if (wet) {
            if (variant < 5) { g.fillStyle = '#aac9bf50'; g.fillRect(px+1,py+3,variant % 3 + 2,1); }
          } else {
            if (tile === K.CLIFF || tile === K.WALL) { g.fillStyle = '#322d264d'; g.fillRect(px,py,scale,scale); }
            if (road) { g.fillStyle = tile===K.BRIDGE ? '#927655' : '#f3d59e'; g.fillRect(px,py,scale,scale); }
            else if (variant < 6) { g.fillStyle = '#3b2b2035'; g.fillRect(px+variant,py+4,1,1); }
            g.fillStyle = '#e1c591';
            if (W.get(m,x-1,y) === K.WATER) g.fillRect(px,py,1,scale);
            if (W.get(m,x+1,y) === K.WATER) g.fillRect(px+scale-1,py,1,scale);
            if (W.get(m,x,y-1) === K.WATER) g.fillRect(px,py,scale,1);
            if (W.get(m,x,y+1) === K.WATER) g.fillRect(px,py+scale-1,scale,1);
          }
          continue;
        }
        g.fillStyle = colors[tile] || '#16233a';
        g.fillRect(px, py, scale, scale);
        if ((m.groundArtSet || tile === K.ROAD || tile === K.GROUND) &&
            root.AVRender.drawGroundArt(g, m.groundArt?.[W.idx(m, x, y)], px, py, scale, scale, m.groundArtSet)) {
          continue;
        } else if (tile === K.WATER) {
          g.fillStyle = '#47bfd0';
          if (variant < 4) g.fillRect(px + 1, py + 3, 3, 1);
          if (y && W.get(m, x, y - 1) !== K.WATER) g.fillRect(px, py, scale, 1);
        } else if (tile === K.TALL || tile === K.FOREST) {
          g.fillStyle = '#91b56b';
          g.fillRect(px + (variant % 5), py + 3, 1, 3);
          g.fillStyle = '#417951';
          g.fillRect(px + (variant % 5) + 1, py + 2, 1, 2);
        } else if (tile === K.PLAZA || tile === K.CLIFF || tile === K.BRIDGE) {
          g.fillStyle = '#24364b30';
          g.fillRect(px, py + scale - 2, scale, 2);
          if (tile !== K.BRIDGE) g.fillRect(px + (variant < 9 ? 2 : 5), py, 1, scale - 2);
        }
      }
      for (const o of m.objs) if (o.tree) {
        const x = o.x * scale, y = o.y * scale;
        g.fillStyle = '#315b48'; g.fillRect(x + 1, y + 3, 7, 5);
        g.fillStyle = '#4f8b54'; g.fillRect(x + 2, y + 1, 5, 5);
        g.fillStyle = '#81b76a'; g.fillRect(x + 3, y, 3, 4);
      }
      for (const b of m.buildings) {
        const { x, y } = b, w = b.w * scale, h = b.d * scale;
        g.fillStyle = '#263847'; g.fillRect(x * scale - 1, y * scale, w + 2, h + 2);
        g.fillStyle = m.kind === 'journey' ? W.THEMES[b.theme].roof[0] : b.theme === 'marble' ? '#597cbd' : '#9f6657'; g.fillRect(x * scale, y * scale + 1, w, h - 1);
        g.fillStyle = '#ffffff45'; g.fillRect(x * scale, y * scale + 2, w, 2);
      }
      if (root.AVRender.groundArtSheet(m.groundArtSet).complete) this.mapBases.set(m.id, c);
      return c;
    }
    worldMapPosition() {
      if (this.map.kind === 'world') return this.p;
      if (this.map.worldPosition) return this.map.worldPosition;
      if (this.lastWorldPosition && !this.map.areaLabels) return this.lastWorldPosition;
      const world = W.overworld(), parts = this.map.id.split(':');
      if (parts[0] === 'int' && parts.length >= 5) return { x: +parts[3], y: +parts[4] };
      if (parts[0] === 'cave' && world.caveDoors[parts[1]]) return world.caveDoors[parts[1]];
      return { x: world.pois[this.map.region || 0].town[0], y: world.pois[this.map.region || 0].town[1] };
    }
    /* The open map in the player's hands. mapCam = the part of map `sheet` in view, in tiles, or null for the usual window round the
     * player. While a finger is down only the finished picture moves (placeMap); letting go draws it again, sharp and with the
     * names and pins of the new scale (dropMap). Godot: a Camera2D over the map scene, with three levels of detail. */
    mapSheet(mode = this.mapMode) {
      const parent = mode === 'world' ? this.map.atlasParent : null;
      return parent ? W.getMap(parent.id) : mode === 'local' || (mode === 'region' && this.map.areaLabels) ? this.map : W.overworld();
    }
    grabMap() {
      if (!this.mapExpanded) return false;
      if (!this.mapCam) {
        const m = this.mapSheet(), parent = this.mapMode === 'world' ? this.map.atlasParent : null, view = this.mapWindow(m, this.mapMode, m === this.map ? this.p : parent || this.worldMapPosition());
        this.mapCam = { ...view, sheet: m }; this.mapView = view;
        this.$('.xmap').classList.add('is-free'); this.$('[data-map-zoom="me"]').hidden = false;
        this.drawMapUnder(m);
      }
      this.mapPicked = null; this.mapHeld = true; return true;
    }
    zoomMap(factor, fx, fy) {
      const c = this.mapCam, here = c.sheet === this.map; root.AVMapHand.zoomed(c, c.sheet, factor, fx, fy, here ? MAP_ZOOM.least : c.sheet.kind === 'world' && !this.map.areaLabels ? MAP_ZOOM.elsewhere : 110);
      this.placeMap();
    }
    /** The buttons and keys: a third of the view sideways, or closer and further round the middle. */
    nudgeMap(dx, dy, factor) {
      if (!this.grabMap()) return; const c = this.mapCam;
      if (factor) this.zoomMap(factor, 0.5, 0.5); else { c.x += dx * c.w / 3; c.y += dy * c.h / 3; root.AVMapHand.hold(c, c.sheet); }
      this.dropMap();
    }
    dropMap() {
      if (!this.mapCam) return;
      const c = this.mapCam, m = c.sheet, here = m === this.map; this.mapHeld = false;
      // as far out as it goes: the whole sheet, in its own shape
      if (c.w > 0.97 * Math.min(m.w, m.h * c.w / c.h)) Object.assign(c, { x: 0, y: 0, w: m.w, h: m.h });
      if (m.kind === 'world') { if (!this.map.areaLabels) this.mapMode = c.w > MAP_ZOOM.region ? 'world' : c.w > MAP_ZOOM.local || !here ? 'region' : 'local'; }
      else if (here) this.mapMode = m.areaLabels && c.w > MAP_ZOOM.local ? 'region' : 'local';
      this.updateMapControls(); this.drawMinimap(this.o.questMarkers?.(this.map) || []);
    }
    freeMap() {
      this.mapCam = this.mapPicked = null; this.mapHeld = false; this.$('.xmap').classList.remove('is-free'); this.$('.xmap-pan').style.cssText = '';
      this.$('.xmap-under').hidden = this.$('[data-map-zoom="me"]').hidden = this.$('.xmap-point').hidden = true;
    }
    /** The part of the sheet to draw for a camera: some more all round, so that a short drag shows no edge. */
    camWindow(c, paper) {
      const m = c.sheet; if (!paper || this.mapMode === 'world') return { x: 0, y: 0, w: m.w, h: m.h };
      const old = this.mapView, more = MAP_ZOOM.spare;
      if (old && old.for === c.w && old.x <= c.x && old.y <= c.y && old.x + old.w >= c.x + c.w && old.y + old.h >= c.y + c.h) return old;
      const x = Math.max(0, Math.floor(c.x - c.w * more)), y = Math.max(0, Math.floor(c.y - c.h * more));
      return { x, y, w: Math.min(m.w, Math.ceil(c.x + c.w * (1 + more))) - x, h: Math.min(m.h, Math.ceil(c.y + c.h * (1 + more))) - y, for: c.w };
    }
    /** The map's pointer: what lies under this point of the screen, and how far it is from the player.
     *  Godot: a Control with a Label, moved to the picked cell; the same nearest-pin rule. */
    pointAt(clientX, clientY) {
      cancelAnimationFrame(this.pointDue);
      if (!this.mapExpanded || !this.mapView) return;
      const r = this.$('.xmini').getBoundingClientRect(), v = this.mapView, m = this.mapSheet(), me = this.mapMe(m); if (!r.width) return;
      let x = v.x + (clientX - r.left) / r.width * v.w, y = v.y + (clientY - r.top) / r.height * v.h, title = '', what = '', near = Infinity;
      const goal = this.mapGoalAt, spots = [...this.$('.xmap-pois').children].map(el => [el, el.title, POI_WORDS[/xmap-poi-(\w+)/.exec(el.className)?.[1]] || '']);
      if (goal && !this.$('.xmap-goal').hidden) spots.push([this.$('.xmap-goal'), this.o.goal?.(this.state())?.name || 'Your goal', 'Your goal']);
      spots.push([this.$('.xmap-player'), 'You are here', m.areaAt?.(Math.round(me.x), Math.round(me.y)) || this.map.name || '']);
      for (const [el, name, kind] of spots) {
        const q = el.getBoundingClientRect(), cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2, far = Math.hypot(cx - clientX, cy - clientY);
        if (far > Math.max(20, q.width / 2 + 4) || far >= near) continue;
        near = far; title = name; what = kind; x = v.x + (cx - r.left) / r.width * v.w; y = v.y + (cy - r.top) / r.height * v.h;
      }
      if (!title) {
        const tx = Math.floor(x), ty = Math.floor(y), seen = this.o.seen?.(m);
        title = seen && !seen.has(tx, ty) ? 'Not explored yet' : m.areaAt?.(tx, ty) || m.name || 'Open ground';
      }
      const dx = x - me.x - 0.5, dy = y - me.y - 0.5, far = Math.round(Math.hypot(dx, dy));
      if (what !== 'Your goal' && title !== 'You are here' && far > 1) what = `${what ? `${what} · ` : ''}${far} tiles ${root.AVJournal.bearing(dx, dy).compass}`;
      this.showPoint(x, y, title, what);
    }
    /** The player's place on map m. */
    mapMe(m) { return m === this.map ? this.p : (this.mapMode === 'world' ? this.map.atlasParent : null) || this.worldMapPosition(); }
    /** Point at the player, so the first thing an opened map says is where you are. */
    pointHere() { cancelAnimationFrame(this.pointDue); this.pointDue = requestAnimationFrame(() => { if (this.mapExpanded) this.pointAtMe(); }); } // after the map is on screen, which should open at once
    pointAtMe() {
      const m = this.mapSheet(), me = this.mapMe(m); if (!me) return;
      const badge = this.$('.xmap-player').getBoundingClientRect(), r = this.$('.xmini').getBoundingClientRect(), v = this.mapView; if (!r.width || !v) return;
      this.showPoint(v.x + ((badge.left + badge.right) / 2 - r.left) / r.width * v.w, v.y + ((badge.top + badge.bottom) / 2 - r.top) / r.height * v.h, 'You are here', '');
      const goal = !this.$('.xmap-goal').hidden && this.$('.xmap-goal').getBoundingClientRect(); if (goal && Math.abs(goal.left - badge.left) < 90 && goal.top < badge.top && badge.top - goal.top < 80) this.$('.xmap-point').classList.add('is-low'); // not over the goal
      this.$('.xmap-point').classList.add('is-hello'); // it says so, then clears the map for reading
    }
    showPoint(x, y, title, what) {
      const el = this.$('.xmap-point'), v = this.mapView, c = this.mapCam || v, fx = (x - c.x) / c.w, fy = (y - c.y) / c.h; if (!v) return;
      el.hidden = !this.mapExpanded; el.style.left = `${(x - v.x) / v.w * 100}%`; el.style.top = `${(y - v.y) / v.h * 100}%`;
      el.classList.remove('is-hello'); el.classList.toggle('is-low', fy < 0.3); el.classList.toggle('is-here', title === 'You are here');
      el.querySelector('b').textContent = title; el.querySelector('small').textContent = what; el.querySelector('small').hidden = !what;
      const wide = el.querySelector('span').offsetWidth, room = this.$('.xmap-image').clientWidth, at = fx * room; // the words stay on the map, whatever they point at
      el.style.setProperty('--shift', `${Math.round(Math.max(wide / 2 + 4 - at, Math.min(0, room - wide / 2 - 4 - at)))}px`);
    }
    /** Put the drawn picture, its names and its pins where the camera looks. */
    placeMap() {
      const c = this.mapCam, v = this.mapView, put = (el, q) => { el.style.left = `${(q.x - c.x) / c.w * 100}%`; el.style.top = `${(q.y - c.y) / c.h * 100}%`; el.style.width = `${q.w / c.w * 100}%`; el.style.height = `${q.h / c.h * 100}%`; };
      put(this.$('.xmap-pan'), v); put(this.$('.xmap-under'), { x: 0, y: 0, w: c.sheet.w, h: c.sheet.h }); this.placeGoal(this.mapGoalAt, v);
    }
    /** Under the sharp picture lies the whole sheet, coarse, for what a long drag brings in before it is drawn. */
    drawMapUnder(m) {
      const c = this.$('.xmap-under'), Art = root.AVWorldMap; if (!m.tileLook || !Art) return;
      const seen = this.o.seen?.(m) || null, all = { x: 0, y: 0, w: m.w, h: m.h }, base = Art.base(m); c.width = base.width; c.height = base.height;
      const g = c.getContext('2d'); g.drawImage(base, 0, 0); if (seen) g.drawImage(Art.fog(m, seen, all, c.width, c.height, 'under'), 0, 0); c.hidden = false;
    }
    /** The followed goal: a badge above the location icons, held at the edge of what is in view, with an arrow, when it lies outside. */
    placeGoal(goal, view) {
      const flag = this.$('.xmap-goal'), c = this.mapCam || view; this.mapGoalAt = goal;
      flag.hidden = !goal; if (!goal) return;
      const gx = (goal.x - c.x + 0.5) / c.w, gy = (goal.y - c.y + 0.5) / c.h, pad = this.mapExpanded ? 0.035 : 0.09;
      const away = gx < 0 || gx > 1 || gy < 0 || gy > 1, clamp = v => Math.max(pad, Math.min(1 - pad, v));
      flag.classList.toggle('is-away', away); if (away && this.mapCam) flag.style.margin = '';
      const art = this.mapExpanded && !away && this.goalPlace && root.AVCustom?.source(this.goalPlace); // a story battle's pin is its place
      flag.classList.toggle('is-place', !!art); if (art) { if (flag.dataset.place !== this.goalPlace) { flag.dataset.place = this.goalPlace; flag.style.setProperty('--place', `url(${trimmed(art).toDataURL()})`); } }
      flag.style.left = `${(clamp(gx) * c.w + c.x - view.x) / view.w * 100}%`; flag.style.top = `${(clamp(gy) * c.h + c.y - view.y) / view.h * 100}%`;
      flag.firstElementChild.textContent = away ? ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(Math.atan2(gy - clamp(gy), gx - clamp(gx)) / (Math.PI / 4)) + 8) % 8] : '★';
    }
    mapWindow(m, mode, anchor) {
      if (mode === 'world') return { x: 0, y: 0, w: m.w, h: m.h };
      const size = mode === 'region' ? W.AREA_TILES * 3 : W.AREA_TILES;
      const w = Math.min(size, m.w), h = Math.min(size, m.h);
      return { x: Math.max(0, Math.min(m.w - w, Math.round(anchor.x - w / 2))), y: Math.max(0, Math.min(m.h - h, Math.round(anchor.y - h / 2))), w, h };
    }
    /** Where the followed goal is on map m, or null. */
    mapGoal(m) {
      if (!m.pois?.length && m !== this.map) return null;
      return m.kind === 'world' ? this.o.goalOnWorld?.(this.state()) : m === this.map ? this.goalAt || (this.mapExpanded && this.o.goal?.(this.state())) : null;
    }
    /** Lay out the open map: pins apart, goal and player beside a town's pin instead of on it, then every name where it covers
     *  nothing. Names without room stay on their pin's title.
     *  Godot: the same AVWorldMap functions give the offsets of the pin and Label nodes. */
    placeMapNames(m, mode, view, width, goal, me, marks, seen) {
      const Art = root.AVWorldMap, scale = width / view.w, height = view.h * scale, lands = this.$('.xmap-area-labels');
      const at = (x, y) => [(x - view.x + 0.5) * scale, (y - view.y + 0.5) * scale], keep = (v, size) => Math.max(0.035 * size, Math.min(0.965 * size, v));
      const pins = [...this.$('.xmap-pois').children].map(el => ({ el, x: parseFloat(el.style.left) / 100 * width, y: parseFloat(el.style.top) / 100 * height, r: el.offsetWidth / 2 + (el.classList.contains('xmap-poi-contact') ? 3 : 0), tall: el.classList.contains('is-place') ? el.offsetHeight / 2 : 0, must: el.classList.contains('xmap-poi-town'), cost: el.classList.contains('xmap-poi-contact') ? 0 : SMALL_PINS[/xmap-poi-(\w+)/.exec(el.className)[1]] || 0 })), towns = pins.filter(p => p.must), badges = [];
      if (goal) { const [x, y] = at(goal.x, goal.y); badges.push({ el: this.$('.xmap-goal'), x: keep(x, width), y: keep(y, height), r: this.$('.xmap-goal').offsetWidth / 2 + (this.goalPlace && mode !== 'world' ? 5 : 1) }); }
      { const [x, y] = at(me.x, me.y); badges.push({ el: this.$('.xmap-player'), x, y, r: this.$('.xmap-player').offsetWidth / 2 + 1 }); }
      const all = [...pins, ...badges], home = all.map(p => [p.x, p.y]);
      if (mode === 'world') Art.part(towns, 1);
      if (mode !== 'local') Art.beside(badges, mode === 'world' ? pins : towns, width, height);
      const solid = p => { const v = p.tall || p.r; return Object.assign([p.x - p.r, p.y - v, p.x + p.r, p.y + v], { pin: p, cost: p.cost }); }; // a drawn place is wider than it is tall
      const signs = marks.map(q => { const [x, y] = at(q.x, q.y), r = q.size * scale * 0.7; return Object.assign([x - r, y - r, x + r, y + r], { cost: 60 }); });   // story, boss and quest marks on the sheet
      const named = pins.filter(p => p.el.querySelector('b')).map(p => { const name = p.el.querySelector('b'); return { ...p, name, w: name.offsetWidth, h: name.offsetHeight }; });
      let taken = [...all.map(solid), ...signs], spots = Art.pinNames(named, taken, towns, width, height);
      if (mode === 'world' && named.some((q, i) => q.must && !spots[i])) {   // the player stands where a town's name must go: names first, then the player beside them
        const you = badges.at(-1), spot = home[all.indexOf(you)]; taken = [...all.filter(p => p !== you).map(solid), ...signs, Object.assign(solid({ x: spot[0], y: spot[1], r: 9 }), { cost: 25, pin: null })]; spots = Art.pinNames(named, taken, towns, width, height);
        taken.splice(taken.findIndex(t => t.cost === 25), 1); [you.x, you.y] = spot; Art.nudge(you, taken, 60, width, height, 20); taken.push(solid(you));
      }
      // a small pin under a town's name steps aside; only one with nowhere to go is taken off
      this.mapPinsLost = [];
      for (const box of new Set(spots.flatMap(s => s?.[2] || []))) if (box.pin) {
        const p = box.pin; taken.splice(taken.indexOf(box), 1);
        if (Art.nudge(p, taken, 36, width, height)) taken.push(solid(p)); else { p.el.remove(); this.mapPinsLost.push(p.el.title); }
      }
      // a player's badge that had to move points at the true spot, so it never tells you wrong
      { const you = badges.at(-1), [x, y] = home[all.indexOf(you)], dx = x - you.x, dy = y - you.y, far = Math.hypot(dx, dy); you.el.classList.toggle('is-moved', far > 6.05); you.el.style.setProperty('--far', `${far}px`); you.el.style.setProperty('--turn', `${Math.atan2(dy, dx)}rad`); }
      all.forEach((p, i) => { p.el.style.margin = `${p.y - home[i][1]}px 0 0 ${p.x - home[i][0]}px`; });
      spots.forEach((spot, i) => { const { el, name } = named[i]; if (!spot) { name.remove(); return; } el.style.setProperty('--dx', `${spot[0]}px`); el.style.setProperty('--dy', `${spot[1]}px`); });
      if (!m.tileLook) return;
      lands.replaceChildren();
      const words = Art.names(m, mode, view).filter(q => !seen || seen.near(Math.round(q.x), Math.round(q.y), q.kind === 'land' ? 40 : 16)).map(q => {
        const el = document.createElement('span'), land = q.kind === 'land', [x, y] = at(q.x, q.y); el.className = `xmap-name is-${q.kind}`; el.textContent = q.name; lands.appendChild(el);
        const flat = land && q.name.includes(' ') ? [el.offsetWidth, el.offsetHeight] : null; if (flat) el.textContent = q.name.replace(' ', '\n');   // two lines, if there is room
        return { el, flat, name: q.name, x, y, w: el.offsetWidth, h: el.offsetHeight, wide: land, on: q.looks && ((x, y, w) => this.onLand(m, q, view.y + y / scale - 0.5, view.x + (x - w * 0.4) / scale - 0.5, w * 0.2 / scale)) };
      });
      Art.layout(words, taken, width, height).forEach((spot, i) => { const { el, x, y, name } = words[i]; if (!spot) { el.remove(); return; } if (spot[2]) el.textContent = name; el.style.left = `${(x + spot[0]) / width * 100}%`; el.style.top = `${(y + spot[1]) / height * 100}%`; });
    }
    /** Does a name lie on its land? Three of five points along it (from x, `step` tiles apart) are on the land's looks, and it is
     *  not far from the land's own spot. */
    onLand(m, land, y, x, step) {
      if (Math.hypot(x + step * 2 - land.x, y - land.y) > 100) return false;
      const on = (dx, dy) => { let n = 0; for (let k = 0; k < 5; k++) if (land.looks.includes(m.lookAt(Math.round(x + dx + k * step), Math.round(y + dy)))) n++; return n >= 3; };
      return on(0, 0) && on(0, -1) && on(0, 1) && on(-1, 0) && on(1, 0); // a tile to spare: names are set to whole pixels
    }
    /** The corner map from the frame loop: ten times a second is plenty for its dots, and redrawing it every frame cost
     *  2 to 4 ms. Opened full size, on a new map or in another mode, it draws at once. Godot: a timer on the minimap node. */
    tickMinimap(markers) {
      if (this.mapHeld) return; // the picture moves with the finger and is drawn when it lets go
      const now = performance.now(), key = `${this.map.id}|${this.mapExpanded}|${this.mapMode}`;
      if (!this.mapExpanded && key === this._miniKey && now - (this._miniAt || 0) < MINIMAP_MS) return;
      this._miniKey = key; this._miniAt = now; this.drawMinimap(markers);
    }
    drawMinimap(markers) {
      const mode = this.mapExpanded ? this.mapMode : 'local';
      const parent = mode === 'world' ? this.map.atlasParent : null, m = this.mapSheet(mode);
      if (this.mapCam && this.mapCam.sheet !== m) this.freeMap();
      const cam = this.mapCam;
      const overview = (mode === 'region' || parent) && m.areaLabels;
      const anchor = m === this.map ? this.p : parent || this.worldMapPosition();
      const c = this.$('.xmini'), paper = !!(m.tileLook && root.AVWorldMap);
      const view = this.mapView = cam ? this.camWindow(cam, paper) : this.mapWindow(m, mode, anchor);
      let sheetScale = paper && this.mapExpanded ? { world: 2, region: 6, local: 16 }[mode] : 0;
      if (cam && sheetScale > 2) sheetScale = Math.max(4, Math.min(sheetScale, Math.floor(1500 / Math.max(view.w, view.h)))); // a phone must be able to hold it
      const seen = this.o.seen?.(m) || null;   // what the player has walked past; null draws everything
      let pixelScale = sheetScale || paper && 2 || (overview ? m.mapSites ? 8 : 4 : mode === 'local' && view.w < 55 ? Math.ceil(55 / view.w) : 1);
      if (seen && this.mapExpanded && !sheetScale) pixelScale = Math.max(pixelScale, Math.ceil(440 / view.w));   // fine enough for a torn paper edge
      this.$('.xmap').classList.toggle('is-paper', paper);
      if (c.width !== view.w * pixelScale || c.height !== view.h * pixelScale) { c.width = view.w * pixelScale; c.height = view.h * pixelScale; }
      c.style.aspectRatio = `${view.w} / ${view.h}`;
      this.$('.xmap-stage').style.setProperty('--map-ar', String(cam ? cam.w / cam.h : view.w / view.h));
      if (cam) this.placeMap();
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (sheetScale) g.drawImage(root.AVWorldMap.sheet(m, view, sheetScale), 0, 0);
      else {
        const base = this.mapBase(m), detail = base.width / m.w;
        g.drawImage(base, view.x * detail, view.y * detail, view.w * detail, view.h * detail, 0, 0, c.width, c.height);
      }
      g.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
      if (seen && root.AVWorldMap) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(root.AVWorldMap.fog(m, seen, view, c.width, c.height), 0, 0); g.setTransform(pixelScale, 0, 0, pixelScale, 0, 0); }
      const inView = (x, y) => x >= view.x && x < view.x + view.w && y >= view.y && y < view.y + view.h, visible = (x, y) => inView(x, y) && (!seen || seen.has(Math.round(x), Math.round(y)));
      const stage = this.$('.xmap-stage');
      const mapWidth = cam ? this.$('.xmap-image').clientWidth * view.w / cam.w : this.mapExpanded ? Math.min(stage.clientWidth, stage.clientHeight * view.w / view.h) : c.clientWidth || 150, cssScale = mapWidth / view.w;
      const mark = (x, y, color, size = 2) => { if (!visible(x, y)) return; const s = mode === 'local' ? Math.min(size, 12 / cssScale) : size; g.fillStyle = color; g.fillRect(x - view.x - s / 2, y - view.y - s / 2, s, s); };
      const labels = this.$('.xmap-area-labels'), labelKey = !sheetScale && (mode === 'region' || overview) ? `${m.id}:${view.x},${view.y},${view.w}:${seen?.share}` : '';
      if (labelKey !== this.mapLabelViewKey) {
        this.mapLabelViewKey = labelKey; labels.replaceChildren();
        const addLabel = (x, y, name) => {
          if (!name || !inView(x, y) || seen && !seen.near(Math.round(x), Math.round(y), 3)) return;
          const label = document.createElement('span'); label.className = 'xmap-area-label'; label.textContent = name;
          if (m.mapSites) label.classList.add('xmap-expedition-label');
          label.style.left = `${(x - view.x) / view.w * 100}%`; label.style.top = `${(y - view.y) / view.h * 100}%`;
          labels.appendChild(label);
        };
        if (overview) for (const { x, y, name } of m.areaLabels) addLabel(x, y, name);
      }
      const mapMarkers = m === this.map ? markers : (this.o.questMarkers?.(m) || []);
      const shown = q => (q.kind === 'main' ? inView : visible)(q.x, q.y);   // the main story is always marked
      const contacts = new Map(mapMarkers.filter(p => p.kind === 'side' && visible(p.x, p.y)).map(p => [W.key(p.x, p.y), p.label]));
      // Quest flags on location badges stay above the atlas icon at any map scale.
      const goalSpot = this.mapGoal(m), at = goalSpot && m.places?.find(p => p.y === goalSpot.y - 1 && Math.abs(p.x - goalSpot.x) <= 1); this.goalPlace = at ? at.key : null;
      this.$('.xmap-goal').classList.toggle('is-small', mode === 'world'); this.$('.xmap-goal').classList.toggle('is-place', !!(at && this.mapExpanded)); // its size, before the names make room for it
      const named = this.mapExpanded && root.AVWorldMap, signs = !named ? [] : mapMarkers.filter(q => MARKER_STYLES[q.kind] && shown(q) && (mode !== 'world' || WORLD_MARKS.has(q.kind))).map(q => ({ x: q.x, y: q.y, size: q.mapSize ?? MARK_SIZE[mode] }));   // the open map's layout also depends on where the goal and the player are
      const poiKey = `${m.id}:${mode}:${this.mapExpanded}:${view.x},${view.y},${view.w}:${Math.round(mapWidth)}:${named ? [anchor.x, anchor.y, goalSpot?.x, goalSpot?.y, signs.map(q => [q.x, q.y])] : ''}:${JSON.stringify([...contacts])}:${seen?.share}`;
      if (poiKey !== this.mapPoiViewKey) {
        this.mapPoiViewKey = poiKey;
        const layer = this.$('.xmap-pois'); layer.replaceChildren();
        const atlas = mode === 'world' && m.kind === 'world';
        layer.classList.toggle('town-atlas', atlas);
        const addPoi = (x, y, kind, sprite, title, town) => {
          if (!(kind === 'town' && mode === 'world' ? inView : visible)(x, y) || !META.frames[sprite]) return;   // everyone can tell you where the six towns are
          const badge = document.createElement('span'), art = document.createElement('i');
          const frame = META.frames[sprite];
          badge.className = `xmap-poi xmap-poi-${kind}`;
          badge.style.left = `${(x - view.x + .5) / view.w * 100}%`;
          badge.style.top = `${(y - view.y + .5) / view.h * 100}%`;
          const contact = mode !== 'world' && (kind === 'town' || kind === 'village') ? contacts.get(W.key(x, y)) : null;
          badge.title = contact ? `${title} · ${contact}` : title;
          badge.setAttribute('aria-label', badge.title);
          if (contact) badge.classList.add('xmap-poi-contact');
          // Inline URL resolves relative to the document, unlike the custom property in css/style.css.
          art.style.backgroundImage = `url("${META.url}")`;
          art.style.backgroundPosition = `-${frame[0]}px -${frame[1]}px`;
          const rift = root.AVRiftArt?.icon(sprite); if (rift) Object.assign(art.style, { backgroundImage: `url(${rift})`, backgroundPosition: '0 0', backgroundSize: '100% 100%' });
          const place = (typeof town === 'object' && town ? root.AVWorldMap?.buildingPicture(town) : ['town', 'village', 'cave'].includes(kind) && town != null && root.AVWorldMap?.townPicture(town)); // the town, village or cave itself, drawn on the map
          if (place) { badge.classList.add('is-place'); if (town?.ruin === 'house') badge.classList.add('is-minor'); Object.assign(art.style, { backgroundImage: `url(${place.url})`, backgroundPosition: '0 0', backgroundSize: '100% 100%' }); }
          badge.appendChild(art);
          // Full-screen map: name the places so you can tell what is what.
          if (this.mapExpanded && (m.five ? kind !== 'house' || mode === 'local' : !(overview && m.mapSites) && (kind === 'town' || kind === 'village' && mode !== 'world' || mode === 'local' && LOCAL_NAMES.has(kind) && town?.ruin !== 'house'))) { const name = document.createElement('b'); name.textContent = title; badge.appendChild(name); }
          layer.appendChild(badge);
        };
        const buildingIcon = b => {
          if (b.noDoor && b.type !== 'ruin') return;
          const kind = b.type === 'ruin' ? 'ruin' : b.type === 'inn' ? 'inn' : b.type === 'house' || b.type === 'owhouse' ? 'house' : b.type === 'tower' ? 'tower' : 'shop';
          const own = W.placeInfo(b).icon, sprite = META.frames[own] ? own : kind === 'ruin' ? 'o_pillar' : kind === 'house' ? 'lm_house' : 'sign_item';
          addPoi(b.door?.x ?? b.x, b.door?.y ?? b.y, kind, sprite, b.name || kind, m.mapSites || m.kind === 'journey' ? null : b);
        };
        if (mode !== 'world') for (const v of m.villages || []) addPoi(...v.entry, 'village', 'lm_house', v.name, v.id);
        if (m.mapSites) {
          for (const { x, y, kind, icon, name } of m.mapSites) if (kind !== 'house' || mode === 'local') addPoi(x, y, kind, icon, name); // a town's own doors only when the map is close enough to tell them apart: from further out they pile up on the town
        } else if (mode === 'world') {
          m.pois.forEach((p, ri) => addPoi(...p.town, 'town', 'lm_castle', W.TOWNS[ri]?.name || 'Town', ri));
        } else if (mode === 'region') {
          m.pois.forEach((p, ri) => addPoi(p.town[0], p.town[1], 'town', 'lm_castle', W.TOWNS[ri]?.name || 'Town', ri));
          for (const [id, d] of Object.entries(m.caveDoors || {})) addPoi(d.x, d.y, 'cave', 'lm_cave', W.CAVES[id]?.name || 'Cave', m.mapSites || !root.AVCaveProps ? null : root.AVCaveProps.mouthFor(m.biomeAt(d.x, d.y + 1), W.CAVES[id]?.look));
          for (const b of m.buildings || []) if (!['tower', 'house', 'owhouse'].includes(b.type)) buildingIcon(b);
        } else {
          if (m.kind === 'world') (m.pois || []).forEach((p, ri) => addPoi(...p.town, 'town', 'lm_castle', W.TOWNS[ri]?.name || 'Town', ri)); // Local opens first, so it shows the town you are standing by
          for (const b of m.buildings || []) buildingIcon(b);
          for (const o of m.objs) if (o.act === 'savePoint') addPoi(o.x, o.y, 'save', o.key, o.name);
          for (const [id, d] of Object.entries(m.caveDoors || {})) addPoi(d.x, d.y, 'cave', 'lm_cave', W.CAVES[id]?.name || 'Cave', m.mapSites || !root.AVCaveProps ? null : root.AVCaveProps.mouthFor(m.biomeAt(d.x, d.y + 1), W.CAVES[id]?.look));
          for (const l of m.ladders || []) if (!this.ladderKnown || this.ladderKnown(l)) addPoi(l.x, l.y, 'ladder', 'o_ladder', l.name || 'Ladder');
          const exits = new Set();
          for (const [tile, warp] of Object.entries(m.warps || {})) {
            if (warp.to !== 'world') continue;
            const [x, y] = tile.split(',').map(Number), exit = m.kind === 'town' ? `gate:${y}` : tile;
            if (exits.has(exit)) continue;
            exits.add(exit); addPoi(x, Math.max(1, Math.min(m.h - 2, y)), 'exit', 't_signpost', m.exitNorth ? 'North Gate · World Exit' : 'World Exit');
          }
        }
        if (named) this.placeMapNames(m, mode, view, mapWidth, cam && goalSpot && !inView(goalSpot.x, goalSpot.y) ? null : goalSpot, anchor, signs, seen);
        else { for (const name of labels.querySelectorAll('.xmap-name')) name.remove(); // the open map's names do not belong in the corner
          for (const badge of ['.xmap-goal', '.xmap-player']) this.$(badge).style.margin = ''; this.$('.xmap-player').classList.remove('is-moved'); }
      }
      if (m.wilds) for (const n of m === this.map ? this.npcs : []) if (n.encounter && (!seen || seen.near(n.x, n.y, 2))) { // wild Siegelings, once walked past
        mark(n.x + 0.5, n.y + 0.5, '#151628', 3.4); mark(n.x + 0.5, n.y + 0.5, this.o.isCaught(n.encounter.card) ? '#77ffaf' : '#ffcb68', 2.2);
      }
      if (m.pokemonRegion) {
        for (const n of m.npcs) if (n.encounter) {
          mark(n.x + 0.5, n.y + 0.5, '#151628', 1.65);
          mark(n.x + 0.5, n.y + 0.5, this.o.isCaught(n.encounter.card) ? '#77ffaf' : '#ffcb68', 1.1);
        }
      } else if (mode === 'region' && !overview) {
        for (const d of Object.values(m.caveDoors || {})) mark(d.x, d.y, '#d9b8ff', 2);
        for (const p of m.passages || []) mark(p.x, p.y, '#ffebaa', 2);
        m.pois.forEach((p, ri) => {
          const done = this.o.cleared(ri);
          mark(p.town[0], p.town[1], '#fff', 3);
          p.stages.forEach(([x, y], si) => mark(x, y + (m.places ? 1 : 0), si < done ? '#38d47a' : si === done && this.o.regionOpen(ri) ? '#ffcf4a' : '#777', 2));
        });
      }
      if (mode !== 'world') {
        for (const b of m.buildings || []) if (m.mapSites || m.kind === 'journey') /* elsewhere the building itself is drawn */ mark(b.door.x, b.door.y, b.type === 'shop' ? '#ffd05d' : b.type === 'ruin' ? '#c49bff' : '#fff0d0', mode === 'local' ? 2 : 1);
        for (const l of m.ladders || []) if (!this.ladderKnown || this.ladderKnown(l)) mark(l.x, l.y, '#d9b8ff', 2);
        if (mode === 'local') {
          if (!sheetScale) for (const o of this.objs) if (o.block) mark(o.x, o.y, '#6b4a36', 0.8);
          for (const n of this.npcs) {
            if (n.encounter || n.offMap) continue;
            const quest = this.o.questNpcMark?.(n);
            mark(n.x, n.y, n.shop ? '#ffd05d' : '#71e7ff', quest ? 2 : 1);
          }
          for (const k of Object.keys(m.warps || {})) { const [x, y] = k.split(',').map(Number); mark(x, y, '#ffebaa', 2); }
        }
      }
      for (const { x, y, kind, action, mapSize } of mapMarkers) {
        if (!shown({ x, y, kind }) || mode === 'world' && !WORLD_MARKS.has(kind)) continue;
        const size = mapSize ?? MARK_SIZE[mode];
        const cx = x - view.x + 0.5, cy = y - view.y + 0.5;
        const color = MARKER_STYLES[kind][1], place = !action && m.places?.find(p => Math.abs(p.x - x) <= 1 && p.y === y - 1), art = place && mode === 'world' && root.AVCustom?.source(place.key);
        if (art) { // a story battle on the World map is its place on a round of paper; closer maps have it on the sheet
          const r = size * 1.9; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#fbf1d9'; g.strokeStyle = '#2a0f4a'; g.lineWidth = size * 0.55; g.stroke(); g.fill(); g.strokeStyle = color; g.lineWidth = size * 0.3; g.stroke();
          g.drawImage(art, cx - r * 0.86, cy - r * 0.98, r * 1.72, r * 1.72); continue;
        }
        g.fillStyle = action ? '#33291c' : color; g.strokeStyle = action ? color : '#151628'; g.lineWidth = 1;
        g.beginPath();
        if (action) g.arc(cx, cy, size + 0.5, 0, Math.PI * 2);
        else {
          g.moveTo(cx, cy - size); g.lineTo(cx + size, cy); g.lineTo(cx, cy + size); g.lineTo(cx - size, cy); g.closePath();
        }
        g.fill(); g.stroke();
        if (action) {
          g.fillStyle = color;
          g.beginPath(); g.arc(cx, cy, size / 2, 0, Math.PI * 2); g.fill(); // a dot: a plus read as "heal here"
        }
      }
      this.placeGoal(goalSpot, view);
      const player = this.$('.xmap-player'); player.hidden = false;
      player.style.left = `${(anchor.x - view.x + 0.5) / view.w * 100}%`;
      player.style.top = `${(anchor.y - view.y + 0.5) / view.h * 100}%`;
      if (this.mapExpanded) {
        const mid = cam && cam.sheet === m ? { x: Math.floor(cam.x + cam.w / 2), y: Math.floor(cam.y + cam.h / 2) } : null;   // a map that was moved is titled by what it shows
        this.$('.xmap-caption').textContent = this.mapPicked ? this.mapPicked : mid && m.areaAt && mode !== 'world' && !overview ? m.areaAt(mid.x, mid.y) || m.name : overview ? m.kind === 'sanctuary' ? `${m.name} · Pokémon Region` : m.kind === 'expedition' ? `${m.name} · ${this.o.expeditionStatus()}` : m.name : mode === 'world' ? 'World Map' : mode === 'region' ? `Around ${m.areaAt(anchor.x, anchor.y) || m.name}` : this.areaName || m.name;
        const found = this.$('.xmap-key').dataset; if (seen) found.found = `${seen.share < 0.01 ? '<1' : Math.floor(seen.share * 100)}% explored`; else delete found.found;
        const legend = `${m.id}:${mode}:${view.x},${view.y}:${seen?.share}`;
        if (this.mapLegendMode !== legend) {
          this.mapLegendMode = legend;
          if (m.kind === 'journey') {
            const labels = [...(m.journeyLegend || ['👑 You', '♜ Village hall', '✦ Sluice', '◉ Rift']), ...(m.wilds ? m.wildLegend : [])];
            this.$('.xmap-key').replaceChildren(...labels.map(text => {
              const span = document.createElement('span');
              span.textContent = text;
              return span;
            }));
            return;
          }
          if (m.kind === 'expedition') {
            this.$('.xmap-key').innerHTML = '<span>👑 You</span><span>♜ Nexus</span><span>✦ Camp caves</span><span>◆ Siege target</span>';
            return;
          }
          if (m.kind === 'sanctuary') {
            this.$('.xmap-key').innerHTML = '<span>👑 You</span><span><i style="color:#ffcb68">●</i> Wild Pokémon</span><span><i style="color:#77ffaf">●</i> Caught</span><span>✚ Clinic</span><span>✦ Cave</span><span>♜ Gym</span>';
            return;
          }
          const locations = [...LEGEND[mode]]; if (mode !== 'world' && this.$('.xmap-poi-ruin')) locations.push('ruin'); if (mode === 'local') { if (this.$('.xmap-poi-cave')) locations.push('cave'); if (this.$('.xmap-poi-town')) locations.splice(1, 0, 'town'); }
          const here = new Set(mapMarkers.filter(q => visible(q.x, q.y)).map(q => q.kind));   // only what this scale shows
          if (this.o.goal) locations.unshift('★ Your goal');
          const objectives = [['main', 'Main story'], ['boss', 'Boss'], ['questClue', 'Investigation'], ['side', 'Quest contact'], ['questFight', 'Quest fight'], ['questCache', 'Cache'], ['questShop', 'Hidden shop']].filter(([kind]) => mode === 'world' ? WORLD_MARKS.has(kind) : here.has(kind));
          this.$('.xmap-key').innerHTML = locations.map(kind => LEGEND_WORDS[kind] ? legendEntry(kind) : `<span>${kind}</span>`).join('') +
            objectives.map(([kind, label]) => `<span><i style="color:${MARKER_STYLES[kind][1]}">${MARKER_STYLES[kind][0]}</i> ${label}</span>`).join('');
        }
      }
    }

    /** A long name slides sideways instead of running off the screen (13px type is about 7.4px a letter). */
    keepOnScreen(el, text, x, width) {
      const half = Math.min(106, text.length * 3.7) + 4, shift = !text ? 0 : x < half ? half - x : x > width - half ? width - half - x : 0;
      const moved = shift ? `translateX(${Math.round(shift)}px)` : '';
      if (el.style.transform !== moved) el.style.transform = moved;
    }
    /** Who and what is close by, for the 3D view (the 2D painter writes its own). `mark` is the sign over someone worth a word.
     *  Anything that already has a quest marker keeps that one. Godot: a Label3D on each, shown by distance. */
    nameTags(marks) {
      const N = HUD.names, far = (x, y) => Math.hypot(this.p.px - x, this.p.py - y), taken = (x, y, r) => marks.some(m => m.kind !== 'route' && Math.hypot(m.x - x, m.y - y) <= r), tags = [];
      const tag = (id, x, y, lift, text, more = {}) => tags.push({ x, y, lift, kind: 'name', id: `name:${id}`, label: text, tone: '', ...more });
      for (const n of this.npcs) {
        if (n.animal || taken(n.px, n.py, 0.6)) continue;
        const d = far(n.px, n.py), near = d <= N.person, mark = n.secret ? '?' : n.shop ? '!' : near ? '…' : '';
        if (near || (mark && d <= N.mark)) tag(n.id, n.px, n.py, 1.75, near && n.name || '', { mark, tone: n.secret ? 'secret' : n.shop ? 'shop' : '' });
      }
      for (const o of this.objs) {
        if (o.act !== 'rival' && !o.landmark && o.key !== 'cave_door' && o.key !== 'site_marker') continue;
        const d = far(o.x, o.y); if (d > N.mark || taken(o.x, o.y, 1.6)) continue;
        if (o.act === 'rival') tag(o.uid || `${o.x},${o.y}`, o.x, o.y, 1.2 * (o.scale || 1) + 0.5, d <= N.rival ? HUD.rival.replace('{name}', o.rival.enemy) : '', { mark: '!', tone: 'danger' });
        else if (o.key === 'cave_door') { if (d <= N.cave && !(o.name && !this.map.mapSites)) tag(`${o.x},${o.y}`, o.x, o.y, 2.1, this.o.caveName ? this.o.caveName(o, this.map) : 'Cave', { tone: 'secret' }); }
        else if (o.site && o.key === 'site_marker') {
          if (d > N.stage) continue;
          const { ri, si } = o.site, st = root.AVData.REGIONS[ri].stages[si], cleared = this.o.cleared(ri), open = this.o.regionOpen(ri);
          tag(`${o.x},${o.y}`, o.x, o.y, 2.6, `${st.boss ? '♛ ' : ''}${st.name}${si < cleared ? ' ✓' : ''} · ${HUD.stageLevel.replace('{n}', st.level)}`, { tone: si < cleared ? 'done' : si === cleared && open ? 'shop' : 'shut' });
        } else if (o.landmark && o.name && d <= N.landmark) tag(`${o.x},${o.y}`, o.x, o.y, 2.8, o.name, { tone: 'shop' });
      }
      for (const b of this.map.buildings) if (b.name && b.door && !(b.sign && W.THEMES[b.theme]?.cottage) /* its name is painted over the door */ && !['owhouse', 'ruin', 'tower'].includes(b.type) && far(b.door.x, b.door.y + 1) <= N.building && !taken(b.door.x, b.door.y, 1.6)) tag(`b${b.door.x},${b.door.y}`, b.door.x, b.door.y + 0.4, 2.1, b.name);
      return tags;
    }
    drawMapMarkers(questMarkers) {
      if (this.o.demo) return;
      const marks = this.sceneFocus ? [] : [...questMarkers, ...this.placeMarkers]; // nothing hangs over a scene
      for (const p of this.map.passages || []) marks.push({ ...p, kind: 'route' });
      const front = l => l.secret ? l.y + 0.6 : l.y; // a hidden room is in a wall: hang its mark at the foot of it, not on top
      for (const l of this.map.ladders) if (this.ladderVisible(l) && !(l.secret && this.sceneFocus)) marks.push(l.secret && !this.ladderKnown(l) ? { ...l, y: front(l), label: HUD.peek.inspect, kind: 'peek' } : { ...l, y: front(l), label: l.name, kind: 'ladder' });
      const hidden = !this.sceneFocus && this.hiddenNearby(HUD.peek.see);
      if (hidden) marks.push({ x: hidden.x, y: front(hidden), kind: 'peek', label: HUD.peek.label, secret: hidden.secret });
      this.$('.xview').classList.toggle('is-hint', !!hidden);
      // Survey gates can share a platform. Label the closest one above the arriving player.
      const routes = this.map.routes || [];
      let nearest, best = Infinity;
      for (const r of routes) if (r.surveyGate) {
        const d = Math.hypot(this.p.px - r.x, this.p.py - r.y);
        if (d < best) { best = d; nearest = r; }
      }
      for (const route of routes) {
        if (route.surveyGate && route !== nearest) continue;
        const arrow = route.dx > 0 ? '→' : route.dx < 0 ? '←' : route.dy > 0 ? '↓' : '↑';
        marks.push({ ...route, kind: 'route', label: `${route.gate && !this.o.gateOpen(route.gate) ? '🔒' : arrow} ${route.name}${route.level ? ` · Lv ${route.level}+` : ''}` });
      }
      for (const npc of this.npcs) {
        const mark = this.o.questNpcMark?.(npc);
        if (mark) marks.push({ x: npc.px, y: npc.py, kind: 'npc', id: npc.id, label: mark, name: this.v3?.active && !npc.animal && Math.hypot(this.p.px - npc.px, this.p.py - npc.py) <= HUD.names.person ? npc.name : '' });
      }
      if (this.v3?.active && !this.sceneFocus && !this.dialog) marks.push(...this.nameTags(marks));
      const visible = new Set(), layer = this.$('.xmarkers');
      const width = this.canvas.clientWidth, height = this.canvas.clientHeight, ratio = this.scale / this.dpr;
      for (const marker of marks) {
        const { x, y, kind, label, action } = marker;
        const distance = Math.hypot(this.p.px - x, this.p.py - y);
        if (distance > (kind === 'route' ? 10 : 13)) continue;
        const themed = !['route', 'ladder', 'name'].includes(kind);
        const lift = marker.lift != null ? marker.lift : marker.surveyGate ? (this.v3?.active ? 2.75 : 3.5) : action ? 0.48 : kind === 'npc' ? 1.85 : kind === 'route' ? 1.35 : marker.secret ? (this.viewMode === 'first' ? 1.35 : 2) : kind === 'ladder' ? 0.45 : (kind === 'side' || kind === 'peek' || kind.startsWith('quest')) ? 0.8 : 2.3;
        const pos = this.v3?.active ? this.v3.projectMarker(x + (marker.dx || 0), y, lift) : {
          x: ((x + (marker.dx || 0)) * T + 8 - this.cam.x) * ratio,
          y: ((y + 1) * DP - this.cam.y - lift * T - this.heightAt(Math.round(x), Math.round(y)) * E) * ratio,
        };
        if (!pos || pos.x < 12 || pos.x > width - 12 || pos.y < 5 || pos.y > height) continue;
        const id = marker.id || `${kind}:${x},${y}`;
        visible.add(id);
        let node = this.markerNodes.get(id);
        if (!node) {
          node = document.createElement(action ? 'button' : 'div');
          node.className = themed ? 'xmarker xmarker-crest' : 'xmarker';
          node.dataset.kind = kind;
          node.style.setProperty('--marker-color', MARKER_STYLES[kind][1]);
          if (themed) {
            const emblem = document.createElement('span'), caption = document.createElement('span');
            emblem.className = 'xmarker-emblem'; emblem.setAttribute('aria-hidden', 'true');
            caption.className = 'xmarker-caption'; caption.setAttribute('aria-hidden', 'true');
            node.append(emblem, caption);
          }
          if (action) {
            node.type = 'button'; node.tabIndex = -1;
            node.addEventListener('click', () => {
              if (!this.dialog && !this.paused && !this.switchingView) this.walkTo(x, y, true);
            });
          }
          this.markerNodes.set(id, node); layer.appendChild(node);
        }
        if (action) {
          const unavailable = !!this.dialog || this.paused || this.switchingView;
          if (node.disabled !== unavailable) node.disabled = unavailable;
          if (node.getAttribute('aria-label') !== `${action} ${label}`) node.setAttribute('aria-label', `${action} ${label}`);
        }
        if (themed) {
          const symbol = kind === 'npc' ? label : MARKER_STYLES[kind][0];
          const caption = kind === 'npc' ? marker.name || '' : distance > 5 ? '' : label;
          if (node.firstChild.textContent !== symbol) node.firstChild.textContent = symbol;
          if (node.lastChild.textContent !== caption) node.lastChild.textContent = caption;
          this.keepOnScreen(node.lastChild, caption, pos.x, width);
        } else if (kind === 'name') {
          if (!node.firstChild) node.append(document.createElement('i'), document.createElement('b'));
          if (node.dataset.tone !== marker.tone) node.dataset.tone = marker.tone;
          if (node.firstChild.textContent !== (marker.mark || '')) node.firstChild.textContent = marker.mark || '';
          if (node.lastChild.textContent !== label) node.lastChild.textContent = label;
          this.keepOnScreen(node.lastChild, label, pos.x, width);
        } else {
          const text = kind === 'route' ? label : `${MARKER_STYLES[kind][0]}${distance <= 5 ? ` ${label}` : ''}`;
          if (node.textContent !== text) node.textContent = text;
        }
        node.style.left = `${Math.round(pos.x)}px`;
        node.style.top = `${Math.round(pos.y)}px`;
      }
      for (const [key, node] of this.markerNodes) if (!visible.has(key)) { node.remove(); this.markerNodes.delete(key); }
    }

    // ------------------------------------------------------------ collision
    tile(x, y) { return W.get(this.map, x, y); }
    gateAt(x, y) { const t = this.map.triggers && this.map.triggers[W.key(x, y)]; return t && (t.type === 'gate' || t.type === 'door') ? t : null; }
    blocked(x, y, ignoreNpc) {
      const t = this.tile(x, y);
      if (W.BLOCKING.has(t)) return true;
      if (t === K.GATE) { const g = this.gateAt(x, y); if (g && !this.o.gateOpen(g)) return true; }
      const k = W.key(x, y);
      if (this.blockObj.has(k) || this.bldTiles.has(k)) return true;
      if (!ignoreNpc) for (const n of this.npcs) { if (n.passUntil > this.t) continue; if ((n.x === x && n.y === y) || (n.mv && n.mv.tx === x && n.mv.ty === y)) return true; }
      return false;
    }
    /** A tile a wandering person should not stop on: a one-tile lane, a corner of one, or the step in front of a door.
     *  Standing there they would shut the player into a dead end. Godot: a navigation-mesh region with a higher cost. */
    narrowAt(x, y) {
      const k = W.key(x, y), memo = this.narrowMemo ||= new Map(); if (memo.has(k)) return memo.get(k);
      const open = ([dx, dy]) => !this.blocked(x + dx, y + dy, true), [u, d, l, r] = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(open);
      const door = [[0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]].some(([dx, dy]) => this.map.warps[W.key(x + dx, y + dy)]);
      const narrow = door || (u + d + l + r) <= 2 || (!u && !d) || (!l && !r);
      memo.set(k, narrow); return narrow;
    }
    /** The player is walking into a person: they step aside to a free tile, or, with nowhere to go, let the player by. */
    makeWay(n) {
      if (n.path?.length || n.mv || n.passUntil > this.t) return;
      const p = this.p, free = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => [n.x + dx, n.y + dy])
        .filter(([x, y]) => !(x === p.x && y === p.y) && !this.blocked(x, y) && !this.map.warps[W.key(x, y)])
        .sort(([ax, ay], [bx, by]) => this.narrowAt(ax, ay) - this.narrowAt(bx, by) || Math.hypot(bx - p.px, by - p.py) - Math.hypot(ax - p.px, ay - p.py));
      if (free.length && n.home) { // someone without a home (a guest of a story) is not moved off their spot
        const [tx, ty] = free[0];
        if (!n.wander && !n.back) n.back = { x: n.x, y: n.y }; // someone who stands still goes back to this spot afterwards
        n.dir = tx > n.x ? 'right' : tx < n.x ? 'left' : ty > n.y ? 'down' : 'up'; n.mv = { fx: n.x, fy: n.y, tx, ty, t: 0 };
        n.next = performance.now() + 4000;
      } else n.passUntil = this.t + 1600; // squeezed past: nobody gets shut in
    }
    npcAt(x, y) { return this.npcs.find(n => (Math.round(n.px) === x && Math.round(n.py) === y) || (n.x === x && n.y === y)); }

    // ------------------------------------------------------------ input actions
    onClick(e) {
      if (this.dialog) { this.advanceDialog(); return; }
      if (this.marching) { this.marching = null; this.path = []; return; } // a tap stops the party
      if (this.paused || this.switchingView) return;
      const thing = this.v3?.active && this.v3.pickThing(e);
      if (thing && this.walkTo(thing.x, thing.y, true)) return;
      if (this.v3 && this.v3.active) { const t = this.v3.pickTile(e); if (!t || !this.walkTo(t.x, t.y) && !this.walkNear(t.x, t.y)) this.showNoWay(e); return; }
      const r = this.canvas.getBoundingClientRect();
      const ix = (e.clientX - r.left) * (this.canvas.width / r.width) / this.scale + this.cam.x;
      const iy = (e.clientY - r.top) * (this.canvas.height / r.height) / this.scale + this.cam.y;
      let tx = Math.floor(ix / T), ty = Math.floor(iy / DP);
      // clicks on sprites standing on the tile below (sprites are tall)
      const n = this.npcs.find(nn => Math.abs(nn.px * T + 8 - ix) < 8 && iy > nn.py * DP - 8 && iy < (nn.py + 1) * DP);
      if (n) { tx = n.x; ty = n.y; }
      else { // a battle site is drawn as wide and tall as its landmark, with the goal's pin above it
        const site = oo => oo.site && oo.block, wide = oo => site(oo) ? 8 * oo.scale : 8, tall = oo => (site(oo) ? 1.2 : 0.6) * oo.scale;
        const o = this.objs.find(oo => (oo.act || oo.site) && !oo.search && Math.abs(oo.x * T + 8 - ix) < wide(oo) && iy > (oo.y - tall(oo)) * DP && iy < (oo.y + 1) * DP); if (o) ({ x: tx, y: ty } = this.standAt(o)); }
      if (!this.walkTo(tx, ty) && !this.walkNear(tx, ty)) this.showNoWay(e);
    }
    /** Where to walk when `o` is tapped: a battle site opens from the ring in front of its landmark. */
    standAt(o) { const [x, y] = o.site ? this.map.pois[o.site.ri].stages[o.site.si] : [o.x, o.y]; return { x, y }; }
    /** The place to enter that the hero stands in front of, as { x, y, size }, or null. A door has size 0. Walking past is not standing in front.
     *  Godot: an Area3D south of every entrance; the follow camera blends to its framing while the hero is inside. */
    entranceAhead() {
      const m = this.map, p = this.p, C = HUD.placeCamera; if (this.o.demo || this.dialog || this.paused || this.sceneFocus || this.shot || m.kind === 'interior' || m.kind === 'cave') return null;
      if (p.mv || !this.stoodFrom) this.stoodFrom = this.t;
      const stood = !p.mv && this.t - this.stoodFrom > C.still, town = this.nearbyTown != null && m.pois[this.nearbyTown].town, south = town && p.y < town[1];
      if (south) return p.dir === 'down' || stood ? { x: town[0], y: town[1], size: 1.3, south } : null; // Willowmere's gate is on its north side
      if (p.dir !== 'up' && !stood) return null;
      for (let dy = 0; dy <= C.reach; dy++) for (const dx of [0, -1, 1]) {
        const x = p.x + dx, y = p.y - dy; if (Math.abs(dx) > C.side) continue;
        const warp = (dx || dy) && m.warps?.[W.key(x, y)], rift = [this.portal, this.waystone].some(o => o && o.x === x && o.y === y), shop = this.serviceAt(x, y)?.act === 'region_service_door';
        if (warp || rift || shop) return { x, y, size: 0 };
      }
      const site = this.nearbySite(), place = site && m.places?.find(q => q.ri === site.site.ri && q.si === site.site.si);
      if (place && p.y > place.y) return place;
      const village = this.nearbyVillage(); if (village) return { x: village.entry[0], y: village.entry[1], size: 1.15 };
      return town ? { x: town[0], y: town[1], size: 1.3 } : null;
    }
    /** The story battle whose ring is within two steps, once its road is open. */
    nearbySite() {
      const o = this.map.pois && (this.siteMarkers ||= this.objs.filter(o => o.site && o.key === 'site_marker')).find(o => Math.max(Math.abs(o.x - this.p.x), Math.abs(o.y - this.p.y)) <= 2);
      return o && this.o.regionOpen(o.site.ri) && o.site.si <= this.o.cleared(o.site.ri) ? o : null;
    }
    /** Walk to a tile (and interact with whatever is there). Used by mouse/touch clicks in 2D and 3D. False: no way there. */
    walkTo(tx, ty, inspect = false) {
      const who = this.npcAt(tx, ty), target = { x: tx, y: ty, ...(who && { who }) };
      // Service doors and survey props are deliberately passable so they never cut off a route.
      const service = !!this.serviceAt(tx, ty) || this.objs.some(o => o.site && !o.block && o.x === tx && o.y === ty);
      if (tx === this.p.x && ty === this.p.y) {
        if (inspect || service) this.interact(target);
        return true;
      }
      const l = this.ladderAt(tx, ty);
      const stage = this.map.triggers?.[W.key(tx, ty)]?.type === 'stage'; // stepping on it is enough
      const interactTarget = stage ? null : inspect || service || (l && this.ladderVisible(l)) || this.npcAt(tx, ty) || this.blocked(tx, ty, true) ? target : null;
      // People in the way step aside when the player reaches them (makeWay), so a route through them still counts.
      const path = this.findPath(this.p.x, this.p.y, tx, ty, !!interactTarget) || this.findPath(this.p.x, this.p.y, tx, ty, !!interactTarget, null, true);
      if (path) { this.path = path; this.pendingInteract = interactTarget; }
      return !!path;
    }
    /** Quick move: the party walks to `spot` { map, x, y, dir } by itself, through doors and gates; way() is the next exit or entrance on this map.
     *  Any key, stick or tap stops it, and so does whatever stops a walk (a talk, a story fight). Wild fights wait until it is over.
     *  Godot: a NavigationAgent2D the player scene follows, with the same cut in a long walk. */
    march(spot, way, next) { this.path = []; this.pendingInteract = null; this.wildWarningMs = 0; this.marching = { spot, way, next, tries: 0 }; }
    /** Outside the main world: map by map. next() is the spot on this map (js/journal.js quickSpot), a door to walk through or the end of the road.
     *  Every step is walked, never skipped: the days of the five worlds are counted in tiles. */
    marchLeg() {
      const q = this.marching, p = this.p, spot = ++q.tries > 16 ? null : q.next();
      if (spot && !spot.enter && p.x === spot.x && p.y === spot.y) { this.marching = null; p.dir = spot.dir; this.o.onMove(this.state()); return; }
      const path = spot && (this.findPath(p.x, p.y, spot.x, spot.y, false) || this.findPath(p.x, p.y, spot.x, spot.y, false, null, true));
      if (path?.length) this.path = path; else this.marching = null;
    }
    marchOn() {
      if (this.marching.next) { this.marchLeg(); return; }
      const q = this.marching, { spot } = q, R = root.AVData.QUICK_MOVE, here = this.map.id === spot.map, p = this.p;
      if (here && p.x === spot.x && p.y === spot.y) { this.marching = null; p.dir = spot.dir; this.o.onMove(this.state()); return; }
      const jump = () => { this.path = []; this.fade(() => this.load(spot.map, spot.x, spot.y, spot.dir, false)); };
      if (++q.tries > 12) { this.marching = null; jump(); return; } // someone keeps standing in the way
      const to = here ? spot : q.way(), path = to && this.findPath(p.x, p.y, to.x, to.y, false);
      if (!path?.length) { // at the gate, or the last step is taken: through it, or straight there
        if (here || !/^(town|village):/.test(spot.map) || this.map.kind !== 'world') { this.marching = null; jump(); } else this.warpTo({ to: spot.map });
        return;
      }
      if (path.length <= R.whole) { this.path = path; return; }
      this.path = path.slice(0, R.out); q.cut = path.at(-R.back - 1);
    }
    /** After the first steps of a long walk: the middle is skipped behind a fade, on the same path. */
    marchCut() { const q = this.marching, [x, y] = q.cut; q.cut = null; this.fade(() => this.load(this.map.id, x, y, this.p.dir, false)); }
    /** No way to (tx, ty) itself (trees, water, a roof): walk to the reachable tile closest to it. False: already there. */
    walkNear(tx, ty) {
      const reached = [], { x, y } = this.p, far = ([a, b]) => Math.hypot(a - tx, b - ty);
      this.findPath(x, y, -1, -1, false, reached);
      const best = reached.reduce((a, b) => far(b) < far(a) ? b : a, [x, y]);
      return !(best[0] === x && best[1] === y) && this.walkTo(...best);
    }
    /** A small cross where the player tapped a spot they can't get any closer to. Godot: a one-shot Sprite2D with a Tween. */
    showNoWay(e) {
      const box = this.$('.xw').getBoundingClientRect(), mark = document.createElement('span');
      mark.className = 'xnoway'; mark.textContent = '✕'; mark.setAttribute('aria-hidden', 'true');
      mark.style.left = `${e.clientX - box.left}px`; mark.style.top = `${e.clientY - box.top}px`;
      this.$('.xw').appendChild(mark); setTimeout(() => mark.remove(), 700);
    }
    /** `reached` collects every tile the search could stand on. */
    findPath(sx, sy, tx, ty, adjacent, reached, throughPeople = false) {
      const m = this.map; const q = [[sx, sy]]; const prev = new Map([[W.key(sx, sy), null]]);
      let found = null, n = 0;
      while (q.length && n++ < HUD.pathTiles) {
        const [x, y] = q.shift(); reached?.push([x, y]);
        if ((!adjacent && x === tx && y === ty) || (adjacent && Math.abs(x - tx) + Math.abs(y - ty) === 1)) { found = [x, y]; break; }
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const nx = x + dx, ny = y + dy, k = W.key(nx, ny);
          if (prev.has(k) || nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
          if (this.blocked(nx, ny, throughPeople) && !(nx === tx && ny === ty && !adjacent && !this.blocked(nx, ny, true))) continue;
          if (!(nx === tx && ny === ty) && (m.warps[k] || (m.triggers && m.triggers[k] && m.triggers[k].type === 'stage'))) continue; // don't wander into doors or battles en route
          prev.set(k, [x, y]); q.push([nx, ny]);
        }
      }
      if (!found) return null;
      const path = []; let cur = found;
      while (cur && !(cur[0] === sx && cur[1] === sy)) { path.unshift(cur); cur = prev.get(W.key(cur[0], cur[1])); }
      return path;
    }
    facingTile() {
      const dir = this.viewMode === 'first' ? this.v3.firstFacing() : this.p.dir;
      const [dx, dy] = DIRS[dir];
      return { x: this.p.x + dx, y: this.p.y + dy };
    }
    ladderAt(x, y) { return this.map.ladders.find(l => l.x === x && l.y === y); }
    ladderKnown(l) { return !l.discovery || this.o.discovered?.(l.discovery); }
    ladderVisible(l) { return this.ladderKnown(l) || this.viewMode === 'first'; }
    /** The closest thing only first person shows, while in another view. Godot: an Area3D around each hidden thing. */
    hiddenNearby(reach) {
      if (this.viewMode === 'first' || this.$('.xview').hidden) return null;
      const far = l => Math.hypot(l.x - this.p.px, l.y - this.p.py);
      return this.map.ladders.filter(l => !this.ladderKnown(l) && far(l) <= (l.secret ? Math.min(reach, HUD.peek.secret) : reach)).sort((a, b) => far(a) - far(b))[0] || null;
    }
    nearbyLadder() {
      const tile = this.facingTile();
      return [this.ladderAt(tile.x, tile.y), this.ladderAt(this.p.x, this.p.y), this.secretAhead()].find(l => l && this.ladderVisible(l));
    }
    /** A hidden room can be used from two tiles off too: any closer and the furniture fills the picture. */
    secretAhead() { return (this.viewMode === 'first' && this.v3 ? this.v3.firstFacing() : this.p.dir) === 'up' && this.map.ladders.find(l => l.secret && l.x === this.p.x && l.y === this.p.y - 2) || null; }
    ladderInReach(l) { return Math.abs(l.x - this.p.x) + Math.abs(l.y - this.p.y) <= 1 || l === this.secretAhead();
    }
    nearbyPortal() {
      const beside = o => { if (!o) return false; const x = Math.max(o.x, Math.min(o.x + (o.wide || 1) - 1, this.p.x)); return Math.abs(x - this.p.x) + Math.abs(o.y - this.p.y) === 1; };
      return [this.portal, this.waystone].find(beside) || null;
    }
    /** The village whose gate the player stands at, one step before it, or null. */
    nearbyVillage() { return (this.map.villages || []).find(v => Math.abs(v.entry[0] - this.p.x) <= 1 && this.p.y === v.entry[1] + 1) || null; }
    /** The cave of the open world whose mouth the player stands at, as { x, y, name, level, locked }, or null. */
    nearbyCave() {
      if (this.map.mapSites) return null;
      const at = Object.entries(this.map.caveDoors || {}).find(([, d]) => Math.abs(d.x - this.p.x) <= 1 && this.p.y === d.y + 1); if (!at) return null;
      const [id, { x, y }] = at, def = W.CAVES[id], gate = this.gateAt(x, y); return def && { x, y, name: def.name, level: Math.max(root.AVData.REGIONS[def.region].minLevel, W.BIOME_DIFFICULTY[def.biome]?.minLevel || 0) + def.boost, locked: !!gate && !this.o.gateOpen(gate) };
    }
    /** The building of the open world whose door the player stands in front of, or null. */
    nearbyDoor() {
      if (this.map.kind !== 'world' || this.map.mapSites) return null;
      const { x, y } = this.p; return this.map.buildings.find(b => b.door && !b.noDoor && Math.abs(b.door.x - x) <= 1 && y === b.door.y + 1 && this.map.warps[W.key(b.door.x, b.door.y)]) || null;
    }
    serviceAt(x, y) { return this.services.find(o => o.x === x && o.y === y && this.objs.includes(o)); }
    /** Service doors and survey caches are passable, so a player can stand on one or beside it; both count. */
    nearbyService() {
      const tile = this.facingTile(), { x, y } = this.p;
      return this.serviceAt(x, y) || this.serviceAt(tile.x, tile.y)
        || [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => this.serviceAt(x + dx, y + dy)).find(Boolean) || null;
    }
    /** What the player can use from here, or null: something touched (ladder, portal, shop door, cache) before a town in reach. */
    placeHere() {
      if (this.o.demo || this.paused || this.dialog || this.switchingView || this.mapExpanded || this.t < this.bannerUntil) return null;
      const still = !this.p.mv, ladder = still && this.nearbyLadder(), portal = still && !ladder && this.nearbyPortal(), service = still && !ladder && !portal && this.nearbyService();
      const clue = l => root.AVSecretRooms.LOOKS[root.AVSecretRooms.SECRETS[l.secret].as].hint;
      if (ladder?.secret) return this.ladderKnown(ladder) ? { kind: 'door', icon: '⌂', name: ladder.name, note: 'Hidden room', verb: HUD.verbs.enter, at: ladder }
        : { kind: 'search', icon: '?', name: 'Something is odd', note: clue(ladder), verb: 'Inspect', at: ladder };
      if (ladder && !this.ladderKnown(ladder)) return { kind: 'search', icon: '?', name: 'Survey hatch', note: 'Something is under it', verb: 'Inspect', at: ladder };
      if (ladder) return { kind: 'ladder', icon: ladder.climb === 'down' ? '↓' : '↑', name: ladder.name, note: `Ladder ${ladder.climb}`, verb: 'Climb', at: ladder };
      if (portal) return { kind: 'portal', icon: '✦', ...(portal === this.waystone ? { name: 'Waystone', note: 'To towns you know' } : { name: portal.uid && portal.name || 'Universe Rift', note: portal.note || 'To other worlds' }), verb: 'Use', at: portal };
      if (service?.act === 'region_service_door') return { kind: 'door', icon: '⌂', name: service.name, note: 'Shop', verb: 'Enter', at: service };
      if (service) return { kind: 'search', icon: '?', name: service.name, note: 'Worth a look', verb: 'Search', at: service };
      const site = still && this.nearbySite(), stage = site && root.AVData.REGIONS[site.site.ri].stages[site.site.si];
      if (stage) return { kind: 'stage', icon: '⚔', name: stage.name, note: `Battle · Lv ${stage.level}`, verb: 'Fight', at: site };
      const hidden = this.hiddenNearby(HUD.peek.near);
      if (hidden) return { kind: 'peek', icon: '👁', name: HUD.peek.name, note: HUD.peek.note, verb: HUD.peek.verb, at: hidden };
      const odd = still && this.viewMode === 'first' && this.map.ladders.find(l => l.secret && !this.ladderKnown(l) && Math.hypot(l.x - this.p.px, l.y - this.p.py) <= HUD.peek.secret);
      if (odd) return { kind: 'search', icon: '?', name: 'Something is odd', note: clue(odd), verb: 'Inspect', at: odd, walk: true }; // seen from the side: go to it first
      const village = still && this.nearbyVillage();
      if (village) return { kind: 'village', icon: '⌂', name: village.name, note: 'Village · safe', verb: HUD.verbs.village, at: { x: village.entry[0], y: village.entry[1] } };
      const cave = still && this.nearbyCave();
      if (cave) return { kind: 'cave', icon: '⌂', name: cave.name, note: cave.locked ? 'Cave · Locked' : `Cave · Lv ${cave.level}+`, verb: cave.locked ? HUD.verbs.look : HUD.verbs.enter, at: cave };
      const house = still && this.nearbyDoor();
      if (house) return { kind: 'house', icon: '⌂', name: house.name, note: HUD.doors[house.name] || HUD.doors[house.type] || '', verb: HUD.verbs.enter, at: house.door };
      if (this.nearbyTown != null) return { kind: 'town', icon: '⌂', name: W.TOWNS[this.nearbyTown].name, note: 'Town · safe', verb: 'Enter' };
      return null;
    }
    updatePlace() { this.updateNearbyTown(); this.showPlace(this.placeHere()); this.showVerb(); }
    /** What A would do from here, as a key of AVData.WORLD_HUD.verbs, or null. It only looks: it takes the same steps in the
     *  same order as interact(), so change the two together. Godot: the InteractionArea's nearest target names its verb. */
    verbHere() {
      if (this.dialog) return 'next';
      if (this.o.demo || this.p.mv || this.paused || this.switchingView || this.mapExpanded) return null;
      const { x, y } = this.facingTile(), p = this.p, known = act => (HUD.verbs[act] ? act : 'use');
      const l = this.nearbyLadder();
      if (l && this.ladderInReach(l)) return !this.ladderKnown(l) ? 'look' : l.secret ? 'enter' : 'climb';
      if (this.o.questSiteAt?.(x, y, this)) return 'look';
      let n = this.npcAt(x, y);
      if (!n && this.objs.some(o => o.counter && o.x === x && o.y === y)) n = this.npcAt(2 * x - p.x, 2 * y - p.y);
      if (!n && !this.somethingAt(x, y)) n = this.personInReach();
      if (n) return n.shop && !n.act ? 'shop' : n.act && HUD.verbs[n.act] ? n.act : 'talk';
      if (this.o.questSiteAt?.(p.x, p.y, this)) return 'look';
      const g = this.gateAt(x, y);
      if (g && !this.o.gateOpen(g)) return 'look';
      const act = this.objs.find(o => o.x === x && o.y === y && o.act) || this.serviceAt(p.x, p.y);
      if (act) return known(act.act);
      const ring = this.nearbySite();
      if (this.tile(x, y) === K.WATER && !(ring && ring.site.si === this.o.cleared(ring.site.ri))) return 'fish';
      if (this.nearbyDoor()) return 'enter';
      if (this.map.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d)) return 'look';
      return ring || this.objs.some(o => o.x === x && o.y === y && o.site) ? 'fight' : (cave => (cave ? cave.locked ? 'look' : 'enter' : null))(this.nearbyCave());
    }
    showVerb() {
      if (this.o.demo || (this.verbAt = ((this.verbAt || 0) + 1) % 6)) return; // ten times a second is plenty
      const key = this.verbHere(); if (key === this.verb) return;
      this.verb = key; const a = this.$('.xa'), word = this.$('.xa-verb');
      word.hidden = !key; word.textContent = key ? HUD.verbs[key] : ''; a.classList.toggle('ready', !!key);
      a.setAttribute('aria-label', key ? `${HUD.verbs[key]} (Space)` : 'Interact (Space)');
    }
    /** The place chip under the goal chip. Godot: one HUD Button in the same VBox as the goal chip; it reads the player's tile. */
    showPlace(place) {
      const key = place && [place.kind, place.name, place.note, place.verb].join('|'); this.place = place;
      if (key === this.placeKey) return;
      this.placeKey = key; const chip = this.$('.xplace'); chip.hidden = !place;
      if (place) {
        chip.dataset.kind = place.kind; chip.querySelector('i').textContent = place.icon; chip.querySelector('b').textContent = place.name;
        chip.querySelector('small').textContent = place.note; chip.querySelector('em').textContent = place.verb;
        chip.setAttribute('aria-label', `${place.verb} ${place.name}. ${place.note}`);
        if (place.kind === 'town') chip.setAttribute('aria-keyshortcuts', 'Enter'); else chip.removeAttribute('aria-keyshortcuts');
      }
      this.dockPlace();
    }
    /** Set out both chips. The goal chip sits just under the party plates, whose number changes, and the place chip under it
     *  while that ends in the top 40% of the screen. Lower down it would near the player, so there the goal chip folds to its
     *  icon and arrow, and the place chip stands beside it. Next to the minimap, what does not fit goes just below it.
     *  Godot: a VBoxContainer that turns into an HBoxContainer. */
    dockPlace() {
      const chip = this.$('.xplace'), goal = this.$('.xgoal'), screen = this.$('.xw'), party = this.$('.xparty');
      const start = party.offsetTop + party.offsetHeight + 8;
      goal.classList.remove('fold'); chip.classList.remove('tight'); goal.style.top = `${start}px`; chip.style.left = chip.style.maxWidth = '';
      if (chip.hidden) return;
      let top = goal.hidden ? start : start + goal.offsetHeight + 8, left = chip.offsetLeft;
      const beside = !goal.hidden && top + chip.offsetHeight > screen.clientHeight * 0.4;
      if (beside) { goal.classList.add('fold'); top = start; left += goal.offsetWidth + 8; chip.style.left = `${left}px`; }
      const frame = screen.getBoundingClientRect(), map = this.$('.xmini').getBoundingClientRect(), view = this.$('.xview').getBoundingClientRect(), edge = map.left - frame.left - 8, low = map.bottom - frame.top + 8;
      if (left + chip.offsetWidth > edge && top < low) {
        if (low - top < 40) { top = low; if (beside) goal.style.top = `${top}px`; } else chip.style.maxWidth = `${edge - left}px`;
      }
      // The view button hangs under the minimap and is narrower, so the chip only needs to stop short of it.
      const room = view.left - frame.left - 8 - left;
      if (view.width && top + chip.offsetHeight > low && top < view.bottom - frame.top + 8 && chip.offsetWidth > room) {
        chip.style.maxWidth = `${room}px`;
        const name = chip.querySelector('b'); chip.classList.toggle('tight', name.scrollWidth > name.clientWidth); // the name matters more than the icon
      }
      chip.style.top = `${top}px`;
    }
    /** Right up against furniture there is nothing to see but wood: take one step back if there is room. */
    stepBack({ x, y }) { if (this.p.x === x && this.p.y === y + 1 && !this.blocked(x, y + 2)) this.p.y = this.p.py = y + 2; }
    /** Turn to a hidden thing and go to first person, so it is in the middle of the picture. */
    peekAt({ x, y, secret }) {
      if (secret) this.stepBack({ x, y });
      const dx = x - this.p.x, dy = y - this.p.y; this.path = []; this.pendingInteract = null;
      if (dx || dy) this.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const far = Math.hypot(dx, dy); // look right at it, down to the ground at its feet
      this.peekAim = { yaw: far ? Math.atan2(dx, -dy) : { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[this.p.dir], pitch: secret ? -0.12 : Math.max(-1, -Math.atan2(1.2, far || 0.5)) };
      this.activate3D().firstAim = this.peekAim;
      this.changeView('first');
    }
    usePlace() {
      const place = this.placeHere(); if (!place) return;
      if (place.kind === 'town') this.enterNearbyTown(); else if (place.kind === 'peek') this.peekAt(place.at); else if (place.walk) this.walkTo(place.at.x, place.at.y, true); else if (place.kind === 'house' || place.kind === 'cave' && !place.at.locked) this.walkTo(place.at.x, place.at.y); else this.interact({ x: place.at.x, y: place.at.y });
    }
    interact(target) {
      if (this.p.mv || this.dialog || this.paused || this.switchingView) return;
      let { x, y } = target || this.facingTile();
      const dx = x - this.p.x, dy = y - this.p.y;
      if (target && (dx || dy) && this.viewMode !== 'first') this.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const l = target ? this.ladderAt(x, y) : this.nearbyLadder();
      if (l && this.ladderVisible(l) && this.ladderInReach(l)) {
        if (!this.ladderKnown(l)) {
          if (this.viewMode !== 'first') { this.say(l.name, ['Look at the latch in first person to open this hatch.']); return; }
          if (l.secret) { this.stepBack(l); this.p.dir = 'up'; this.v3.firstAim = { yaw: 0, pitch: -0.12 }; } // watch it open
          this.o.discover?.(l.discovery, l, this);
          return;
        }
        this.path = []; this.pendingInteract = null; this.keys.clear(); this.stick = { x: 0, y: 0 };
        this.warpTo(l.warp); return;
      }
      if (this.o.onQuestSite?.(x, y, this)) return;
      let n = this.npcAt(x, y);
      // talk across shop counters
      if (!n && this.objs.some(o => o.counter && o.x === x && o.y === y)) n = this.npcAt(x + dx, y + dy);
      // A with nobody in front: the nearest person within reach answers, whichever way the player faces
      if (!n && !target && !this.somethingAt(x, y)) { n = this.personInReach(); if (n) this.faceToward(n); }
      if (n) {
        n.dir = this.p.x < n.x ? 'left' : 'right';
        if ((n.quest != null || n.id) && this.o.onQuestNpc?.(n, this)) return;
        if (n.act) { this.o.onObject(n, this, true); return; }
        if (n.shop) { this.o.onShop(n.shop, n.region != null ? n.region : this.map.region, n, this); return; }
        const lines = this.o.linesFor ? this.o.linesFor(n) : n.lines.slice();
        if (n.animal || !n.name || n.brief) this.say(n.name, lines); else this.converse(n, lines);
        return;
      }
      if (!target && this.o.onQuestSite?.(this.p.x, this.p.y, this)) return;
      const g = this.gateAt(x, y);
      if (g && !this.o.gateOpen(g)) { this.say(g.type === 'door' ? 'Locked Door' : 'Sealed Pass', [this.o.gateText(g)]); return; }
      // A (or Space) while standing on a passable service door or cache uses it.
      const act = this.objs.find(o => o.x === x && o.y === y && o.act) || (!target && this.serviceAt(this.p.x, this.p.y));
      if (act) { this.o.onObject(act, this, false); return; }
      const ring = !target && this.nearbySite(); // the battle that is due comes before the fish; a beaten one doesn't
      if (this.tile(x, y) === K.WATER && !(ring && ring.site.si === this.o.cleared(ring.site.ri))) { this.o.onFish(this); return; }
      const house = !target && this.nearbyDoor(); if (house) { this.walkTo(house.door.x, house.door.y); return; }
      const b = this.map.buildings.find(bb => x >= bb.x && x < bb.x + bb.w && y >= bb.y && y < bb.y + bb.d);
      if (b) { this.say(b.name, [b.noDoor ? (b.type === 'ruin' ? 'A crumbling ruin. Nobody has lived here for a long time.' : 'The door is shut tight.') : `The ${b.name}. The door is at the front.`]); return; }
      const ob = this.objs.find(o => o.x === x && o.y === y && o.site) || ring;
      if (ob) { this.o.onStage(ob.site.ri, ob.site.si, this); return; }
      const cave = !target && this.nearbyCave(); if (cave) { if (cave.locked) this.interact({ x: cave.x, y: cave.y }); else this.walkTo(cave.x, cave.y); return; }
      const tree = this.objs.find(o => o.x === x && o.y === y && W.sceneryTree(o));
      if (tree) this.o.onSceneryTree?.(tree, this);
    }

    /** Something A uses in the facing tile, or under the player, that a person within reach must not take over. */
    somethingAt(x, y) {
      return this.objs.some(o => o.x === x && o.y === y && (o.act || o.site || o.counter)) || !!this.serviceAt(this.p.x, this.p.y) || !!this.gateAt(x, y);
    }
    /** The nearest person (or pet) within WORLD_HUD.talk.reach tiles, diagonals included. */
    personInReach() {
      const p = this.p; let best = null, close = HUD.talk.reach;
      for (const n of this.npcs) { const d = Math.hypot(n.px - p.px, n.py - p.py); if (d <= close) { best = n; close = d; } }
      return best;
    }
    faceToward(n) {
      if (this.viewMode === 'first') return;
      const dx = n.x - this.p.x, dy = n.y - this.p.y;
      if (dx || dy) this.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }

    // ------------------------------------------------------------ dialog
    say(name, lines, cb, choices, { skip = false, onSkip } = {}) {
      // `skip` marks a story scene: its speaker may stand anywhere in town, and the player can skip it.
      const speaker = name && this.npcs.find(n => n.name === name && (skip || Math.abs(n.px - this.p.px) + Math.abs(n.py - this.p.py) <= 5));
      this.dialog = { lines: lines.slice(), cb, choices, i: 0, shown: 0, name, speaker, onSkip, started: this.t, lastBeep: -100 };
      this.keys.clear(); this.path = []; this.pendingInteract = null;
      const d = this.$('.xdialog'); d.hidden = false;
      this.$('.xskip').hidden = !skip;
      this.updateGoal();
      const portrait = this.$('.xportrait');
      portrait.hidden = !speaker;
      if (speaker) portrait.style.cssText = root.AVRender.spriteCss(speaker.key, 64);
      this.$('.xname').textContent = name || '';
      this.$('.xname').style.display = name ? '' : 'none';
      this.$('.xtext').textContent = '';
      this.$('.xmore').style.visibility = 'hidden';
      this.o.onDialogue?.(name, lines);
    }
    choose(name, lines, choices) {
      this.say(name, lines, null, choices);
    }
    /** A conversation with a person: `lines`, then replies (AVData.WORLD_HUD.talk) until the player says goodbye.
     *  "Tell me more" is the rest of their everyday lines, "Where is…?" points to a building, the waystone or the way out.
     *  Godot: a DialogueBox state that returns to its menu after every answer. */
    converse(n, lines) {
      const TK = HUD.talk, first = lines?.length ? lines.slice() : n.lines?.slice() || [];
      const heard = new Set(first), more = () => (n.lines || []).filter(l => !heard.has(l));
      const menu = say => {
        const replies = [];
        if (more().length) replies.push({ label: TK.more, next: () => { const rest = more(); rest.forEach(l => heard.add(l)); menu(rest); } });
        replies.push(...this.rumorReply(n, menu), ...this.whereReply(n, menu));
        if (first.length) replies.push({ label: TK.again, next: () => menu(first) });
        replies.push({ label: TK.bye });
        this.say(n.name, say.length ? say : [TK.ask], null, replies);
      };
      menu(first);
    }
    /** The reply that asks about hidden places, for people who have heard of one (js/rumors.js). */
    rumorReply(n, menu) {
      const TR = HUD.talk.rumor, r = this.o.rumor?.(n, this); if (!r) return [];
      return [{ label: r.kind === 'found' ? TR.found : TR.ask, ...(r.heard && { detail: TR.again }), next: () => menu(r.tell()) }];
    }
    /** The "Where is…?" reply, if there is somewhere to point to. `menu(lines)` says the answer and shows the conversation's replies again. */
    whereReply(n, menu) {
      const TK = HUD.talk, places = this.placesToAsk(n);
      return places.length ? [{ label: TK.where, next: () => this.say(n.name, [TK.which], null, [
        ...places.map(p => ({ label: p.label, next: () => menu([p.answer]) })), { label: TK.back, next: () => menu([TK.ask]) },
      ]) }] : [];
    }
    /** What a person in a town can point the way to: its buildings (homes aside), the waystone and the way out. */
    placesToAsk(n) {
      const m = this.map, TK = HUD.talk; if (m.kind !== 'town') return [];
      const out = [], from = { x: n.x, y: n.y }, seen = new Set();
      const tell = (label, name, x, y) => {
        const dx = x - from.x, dy = y - from.y, far = Math.hypot(dx, dy);
        const dir = TK.dirs[['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]];
        const line = (far <= 4 ? TK.near : TK.far).replace('{place}', name).replace('{dir}', dir);
        out.push({ label, answer: line[0].toUpperCase() + line.slice(1) });
      };
      for (const b of m.buildings) {
        if (b.type === 'house' || b.noDoor || !b.door || !b.name || seen.has(b.name)) continue;
        seen.add(b.name); tell(b.name, `the ${b.name}`, b.door.x, b.door.y);
      }
      if (this.waystone) tell(...TK.places.waystone, this.waystone.x, this.waystone.y);
      const exit = Object.entries(m.warps).find(([, w]) => w.to === 'world');
      if (exit) { const [x, y] = exit[0].split(',').map(Number); tell(...TK.places.exit, x, y); }
      return out;
    }
    finishDialog(next) {
      const replies = this.$('.xreplies');
      replies.hidden = true;
      replies.classList.remove('signal-choices');
      replies.replaceChildren();
      this.$('.xdialog').hidden = true;
      this.dialog = null;
      this.$('.xskip').hidden = true;
      this.updateGoal();
      this.dialogCameraUntil = this.t + 550;
      next?.();
    }
    showReplies(choices) {
      const replies = this.$('.xreplies');
      for (const { label, detail, icon, next, deed, locked } of choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        if (deed) button.className = 'is-deed';
        if (locked) button.disabled = true; // a hint, not a choice
        if (icon) {
          const art = document.createElement('span');
          art.className = 'xreply-icon';
          art.setAttribute('aria-hidden', 'true');
          art.style.cssText = root.AVRender.spriteCss(icon, 32);
          button.prepend(art);
        }
        if (detail) {
          const note = document.createElement('small');
          note.textContent = detail;
          button.append(note);
        }
        button.addEventListener('click', e => {
          e.stopPropagation();
          root.AVAudio?.sfx('blip');
          this.finishDialog(next);
        });
        replies.append(button);
      }
      replies.hidden = false;
      replies.firstElementChild.focus({ preventScroll: true });
    }
    dialogFocus() {
      const dg = this.dialog;
      if (!dg || this.o.dialogueCamera?.() === false) return null;
      if (!dg.speaker) return this.sceneFocus && !this.sceneFocus.wide ? { actor: this.sceneFocus, shot: 0 } : null; // a scene's narrator: look at the marker (js/scene_player.js)
      const shot = (dg.i + Math.floor((this.t - dg.started) / 2400)) % 2;
      return { actor: shot ? this.p : dg.speaker, shot };
    }
    advanceDialog() {
      const dg = this.dialog; if (!dg) return;
      const line = dg.lines[dg.i];
      if (dg.shown < line.length) { dg.shown = line.length; return; }
      if (dg.choices && dg.i === dg.lines.length - 1) return;
      dg.i++; dg.shown = 0; dg.started = this.t;
      if (root.AVAudio) root.AVAudio.sfx('blip');
      if (dg.i >= dg.lines.length) this.finishDialog(dg.cb);
    }
    tickDialog(dt) {
      const dg = this.dialog; if (!dg) return;
      const line = dg.lines[dg.i];
      const before = Math.floor(dg.shown);
      dg.shown = Math.min(line.length, dg.shown + dt * 0.06);
      const after = Math.floor(dg.shown);
      if (after > before && /\S/.test(line[after - 1] || '') && this.t - dg.lastBeep >= 65 && this.o.dialogueBeeps?.() !== false) {
        root.AVAudio?.sfx('dialogue'); dg.lastBeep = this.t;
      }
      this.$('.xtext').textContent = line.slice(0, Math.floor(dg.shown));
      const ready = dg.shown >= line.length;
      const choosing = ready && dg.choices && dg.i === dg.lines.length - 1;
      this.$('.xmore').style.visibility = ready && !choosing ? 'visible' : 'hidden';
      if (choosing && this.$('.xreplies').hidden) this.showReplies(dg.choices);
    }

    // ------------------------------------------------------------ update
    /** Footstep sound for the tile at (x, y). */
    stepSound(x, y) {
      const m = this.map, t = this.tile(x, y);
      if (m.kind === 'interior') return 'floor';
      if (m.kind === 'cave') return 'cave';
      if (t === K.TALL || t === K.FOREST) return 'tall';
      if (t === K.BRIDGE) return 'wood';
      if (t === K.ROAD || t === K.PLAZA || t === K.GATE || t === K.FLOOR) return 'stone';
      const b = m.kind === 'world' ? m.lookAt(x, y) : this.biome;
      return b === 'ember' || b === 'beach' ? 'sand' : b === 'frost' ? 'snow' : 'grass';
    }
    /** Is the player's foot box at (px, py) blocked? Tiles already overlapped at (fromX, fromY) never block (no getting stuck). */
    boxBlocked(px, py, fromX, fromY) {
      const R = 0.3, tiles = (x, y) => { const out = []; for (let ty = Math.floor(y + 0.5 - R); ty <= Math.floor(y + 0.5 + R - 1e-6); ty++) for (let tx = Math.floor(x + 0.5 - R); tx <= Math.floor(x + 0.5 + R - 1e-6); tx++) out.push([tx, ty]); return out; };
      const old = new Set(tiles(fromX, fromY).map(([x, y]) => x + ',' + y));
      for (const [tx, ty] of tiles(px, py)) { if (old.has(tx + ',' + ty)) continue; if (this.blocked(tx, ty)) return [tx, ty]; }
      return null;
    }
    movePlayer(dt) {
      const p = this.p;
      if (this.marching && (this.keys.size || this.stick && (this.stick.x || this.stick.y) || this.dialog)) { this.marching = null; this.path = []; }
      if (this.marching && !this.path.length && !this.paused && !this.switchingView) { if (this.marching.cut) this.marchCut(); else this.marchOn(); }
      let ix = 0, iy = 0, mag = 0, pathMode = false, dist = Infinity;
      if (!this.dialog && !this.paused && !this.switchingView) {
        if (this.stick && (this.stick.x || this.stick.y)) { ix = this.stick.x; iy = this.stick.y; mag = Math.min(1, Math.hypot(ix, iy)); }
        else if (this.keys.size) { ix = (this.keys.has('right') ? 1 : 0) - (this.keys.has('left') ? 1 : 0); iy = (this.keys.has('down') ? 1 : 0) - (this.keys.has('up') ? 1 : 0); mag = ix || iy ? 1 : 0; }
        if (!mag && this.path.length) {
          const [nx, ny] = this.path[0]; const dx = nx - p.px, dy = ny - p.py; dist = Math.hypot(dx, dy);
          if (dist < 0.06) { p.px = nx; p.py = ny; this.path.shift(); }
          else { ix = dx; iy = dy; mag = 1; pathMode = true; }
        }
      }
      const first = this.viewMode === 'first';
      if (first && !pathMode && mag > 0) [ix, iy] = this.v3.firstMovement(ix, iy);
      const len = Math.hypot(ix, iy);
      let moved = false;
      if (mag > 0 && len > 0) {
        const ux = ix / len, uy = iy / len;
        const speed = this.stick && (this.stick.x || this.stick.y) ? 2.2 + 5.6 * mag : this.marching ? root.AVData.QUICK_MOVE.speed : (this.run ? 8 : 4.8);
        let step = speed * dt / 1000; if (pathMode) step = Math.min(step, dist);
        const vx = ux * step, vy = uy * step;
        if (!first) p.dir = Math.abs(ux) > Math.abs(uy) ? (ux > 0 ? 'right' : 'left') : (uy > 0 ? 'down' : 'up');
        const ox = p.px, oy = p.py;
        let hit = null;
        const bx = vx && this.boxBlocked(p.px + vx, p.py, p.px, p.py);
        if (vx && !bx) p.px += vx; else if (bx) {
          hit = bx;
          // corner assist: slide toward the lane centre so doorways and gaps are easy to enter
          const lane = Math.round(p.py) - p.py;
          if (Math.abs(lane) > 0.02 && Math.abs(lane) < 0.48 && Math.abs(uy) < 0.7) { const s2 = Math.sign(lane) * Math.min(Math.abs(lane), step); if (!this.boxBlocked(p.px, p.py + s2, p.px, p.py)) p.py += s2; }
        }
        const by = vy && this.boxBlocked(p.px, p.py + vy, p.px, p.py);
        if (vy && !by) p.py += vy; else if (by) {
          hit = hit || by;
          const lane = Math.round(p.px) - p.px;
          if (Math.abs(lane) > 0.02 && Math.abs(lane) < 0.48 && Math.abs(ux) < 0.7) { const s2 = Math.sign(lane) * Math.min(Math.abs(lane), step); if (!this.boxBlocked(p.px + s2, p.py, p.px, p.py)) p.px += s2; }
        }
        moved = Math.abs(p.px - ox) + Math.abs(p.py - oy) > 1e-6;
        const someone = hit && this.npcs.find(n => (n.x === hit[0] && n.y === hit[1]) || (n.mv && n.mv.tx === hit[0] && n.mv.ty === hit[1]));
        if (someone && !moved) { this._pushT = (this._pushT || 0) + dt; if (this._pushT > 220) { this._pushT = 0; this.makeWay(someone); } } else if (moved) this._pushT = 0;
        if (!moved && hit && !pathMode && !someone) {
          if (root.AVAudio && !this.o.demo) root.AVAudio.bump();
          const g = this.gateAt(hit[0], hit[1]);
          if (g && !this.o.gateOpen(g) && !this.dialog && (!this._gateAt || this.t - this._gateAt > 1500)) { this._gateAt = this.t; this.keys.clear(); this.stick = { x: 0, y: 0 }; this.say('Sealed Pass', [this.o.gateText(g)]); }
        }
        if (!moved && pathMode) { this._stuck = (this._stuck || 0) + dt; if (this._stuck > (someone ? 1400 : 400)) { this._stuck = 0; this.path = []; } } else this._stuck = 0;
        if (moved) {
          // footsteps by distance, breadcrumb trail for followers
          this._stepD = (this._stepD || 0) + Math.hypot(p.px - ox, p.py - oy);
          if (this._stepD > 0.55) { this._stepD = 0; if (root.AVAudio && !this.o.demo) root.AVAudio.step(this.stepSound(Math.round(p.px), Math.round(p.py))); }
          const last = this.trail[0];
          if (!last || Math.hypot(last.x - p.px, last.y - p.py) > 0.04) { this.trail.unshift({ x: p.px, y: p.py }); if (this.trail.length > 240) this.trail.pop(); }
        }
      }
      p.mv = moved ? { tx: p.x, ty: p.y } : null;
      this.placeFollowers();
      // entering a new tile triggers doors, battles, encounters and region changes
      const tx = Math.floor(p.px + 0.5), ty = Math.floor(p.py + 0.5);
      if (tx !== p.x || ty !== p.y) { p.x = tx; p.y = ty; this.enterTile(); if (!this.paused) this.updateBattleWarning(); }
      if (!moved && !this.path.length && !this.paused && !this.dialog && !this.switchingView) this.arrived();
    }
    /** Followers walk the leader's breadcrumb trail, spaced out behind. */
    /** Straight after arriving everybody stands on one tile. Fan them out to the side, for a scene in which a follower speaks. */
    spreadFollowers() {
      if (this.trail.length > 3) return;
      const { x, y } = this.p, side = [1, -1].find(d => !this.blocked(x + d, y)); if (!side) return;
      this.trail = [{ x, y }, { x: x + side, y }, { x: x + side, y: y - 4 }]; this.placeFollowers();
    }
    placeFollowers() {
      const p = this.p;
      // the walking party can shrink or grow (a fighter faints or is revived) without a map change
      const n = Math.max(1, this.o.partyKeys().length);
      while (this.party.length > n) this.party.pop();
      while (this.party.length < n) this.party.push({ x: p.x, y: p.y, px: p.px, py: p.py, fx: p.px, fy: p.py });
      Object.assign(this.party[0], { px: p.px, py: p.py, x: p.x, y: p.y });
      let i = 1, need = 0.85, acc = 0, prev = { x: p.px, y: p.py };
      for (const pt of this.trail) {
        if (i >= this.party.length) break;
        const d = Math.hypot(pt.x - prev.x, pt.y - prev.y);
        while (i < this.party.length && acc + d >= need) { const k = (need - acc) / (d || 1); const fx = prev.x + (pt.x - prev.x) * k, fy = prev.y + (pt.y - prev.y) * k; Object.assign(this.party[i], { px: fx, py: fy, x: Math.round(fx), y: Math.round(fy) }); i++; need += 0.85; }
        acc += d; prev = pt;
      }
      for (; i < this.party.length; i++) { const f = this.party[i]; if (f.px == null) Object.assign(f, { px: p.px, py: p.py }); }
    }
    /** Click-to-walk finished (or got stuck): face and interact with the target if adjacent. */
    arrived() {
      const it = this.pendingInteract; if (!it) return;
      this.pendingInteract = null;
      // A person or an animal may have finished a step since the tap: go where they stand now. They wait meanwhile (see the wander code).
      const a = it.who; if (a && this.npcs.includes(a) && (a.x !== it.x || a.y !== it.y)) { this.walkTo(a.x, a.y); return; }
      const dx = it.x - this.p.x, dy = it.y - this.p.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) this.interact(it);
    }
    enterTile() {
      const k = W.key(this.p.x, this.p.y);
      const m = this.map;
      // A red warning has already committed a wild battle; don't let a stage
      // transition discard it before the countdown finishes.
      if (this.wildWarningMs && m.triggers?.[k]?.type === 'stage') {
        this.wildWarningMs = 0; this.encounter(); return;
      }
      const way = m.warps[k]; // one with a `uid` opens with the object of that name
      if (way && !(way.uid && this.o.isGone?.(way.uid))) { this.path = []; this.keys.clear(); this.stick = { x: 0, y: 0 }; this.warpTo(way); return; }
      this.updateGoal();
      const tr = m.triggers && m.triggers[k];
      if (!this.wildWarningMs && this.o.onApproach?.(this)) { this.path = []; this.marching = null; this.pendingInteract = null; this.keys.clear(); this.stick = { x: 0, y: 0 }; this.o.onMove(this.state()); return; }
      if (tr && tr.type === 'stage') { this.path = []; this.marching = null; this.keys.clear(); this.o.onStage(tr.ri, tr.si, this); this.o.onMove(this.state()); return; }
      const encounter = m.fieldEncounters?.[k];
      if (encounter && this.o.onFieldEncounter?.(encounter, this)) {
        this.marching = null; this.path = []; this.pendingInteract = null; this.keys.clear(); this.stick = { x: 0, y: 0 };
        this.o.onMove(this.state());
        return;
      }
      if (this.o.onQuestEnter?.(this.p.x, this.p.y, this)) {
        this.marching = null;
        this.o.onMove(this.state());
        return;
      }
      if (m.kind === 'cave' && m.encounters && !this.ladderAt(this.p.x, this.p.y)) {
        const t = this.tile(this.p.x, this.p.y);
        if (t === K.GROUND) { this.stepsSince++; if (this.stepsSince > ENC().caveGrace && Math.random() < ENC().caveChance) { this.stepsSince = 0; this.path = []; this.keys.clear(); this.encounter(); return; } }
      }
      if (m.kind === 'world') {
        this.lastWorldPosition = { x: this.p.x, y: this.p.y };
        const r = m.regionAt(this.p.x, this.p.y);
        this.biome = m.biomeAt(this.p.x, this.p.y);
        const an = m.areaAt ? m.areaAt(this.p.x, this.p.y) : '';
        if (r !== this.region || an !== this.areaName) { this.region = r; this.areaName = an; this.updateHud(); if (root.AVAudio && !this.o.demo) root.AVAudio.music(this.worldMusic(this.p.x, this.p.y)); this.banner(an || root.AVData.REGIONS[r].name, root.AVData.REGIONS[r].name); }
        const chance = wildChance(this.tile(this.p.x, this.p.y));
        if (chance && !this.marching && !this.wildWarningMs && ++this.stepsSince > WILD_GRACE_STEPS) {
          const roll = this.wildRolls.shift();
          this.wildRolls.push(Math.random());
          if (roll < chance) { this.stepsSince = 0; this.wildWarningMs = WILD_RED_MS; }
        }
      }
      if (m.areaLabels) {
        this.biome = m.biomeAt(this.p.x, this.p.y);
        const area = m.areaAt(this.p.x, this.p.y);
        if (area !== this.areaName) { this.areaName = area; this.updateHud(); this.banner(area, m.name); }
      }
      this.o.onMove(this.state());
    }
    encounter() {
      this.paused = true;
      this.path = []; this.marching = null; this.keys.clear(); this.stick = { x: 0, y: 0 };
      this.o.onMove(this.state());
      // Enter after the current movement frame has finished drawing the world.
      setTimeout(() => { if (!this._dead) this.o.onEncounter(this.region, this.biome, this.map.levelBoost || 0); }, 0);
    }
    update(dt) {
      this.t += dt;
      if (this.wildWarningMs > 0 && !this.paused && !this.dialog && !this.switchingView) {
        this.wildWarningMs = Math.max(0, this.wildWarningMs - dt);
        if (!this.wildWarningMs) this.encounter();
      }
      this.tickDialog(dt);
      // NPC wander
      const now = performance.now();
      for (const n of this.npcs) {
        if (n.mv) {
          n.mv.t += dt / (n.pace || 400);
          if (n.mv.t >= 1) { n.x = n.mv.tx; n.y = n.mv.ty; n.px = n.x; n.py = n.y; n.mv = null; }
          else { n.px = n.mv.fx + (n.mv.tx - n.mv.fx) * n.mv.t; n.py = n.mv.fy + (n.mv.ty - n.mv.fy) * n.mv.t; }
        } else if (n.path?.length) { // sent somewhere by a story scene (js/game.js), whatever else is going on
          const [tx, ty] = n.path[0];
          if (!(tx === this.p.x && ty === this.p.y || tx === this.p.mv?.tx && ty === this.p.mv?.ty)) { n.path.shift(); n.dir = tx > n.x ? 'right' : tx < n.x ? 'left' : ty > n.y ? 'down' : 'up'; n.mv = { fx: n.x, fy: n.y, tx, ty, t: 0 }; }
        } else if (n.home && (n.wander || n.back) && now > n.next && this.pendingInteract?.who !== n && !this.dialog && !this.paused && Math.hypot(n.px - this.p.px, n.py - this.p.py) > HUD.talk.still) {
          // Wanderers stay near home; someone who stepped aside for the player (makeWay) walks back. Story scenes place people with neither.
          n.next = now + 1500 + Math.random() * 3000;
          if (n.back && n.x === n.back.x && n.y === n.back.y) { n.back = null; continue; }
          const w = n.back ? 0 : n.wander, spot = n.back || n.home, away = Math.abs(n.x - spot.x) > w || Math.abs(n.y - spot.y) > w;
          const dirs = Object.entries(DIRS); const [dn, [dx, dy]] = away
            ? dirs.sort(([, a], [, b]) => Math.hypot(n.x + a[0] - spot.x, n.y + a[1] - spot.y) - Math.hypot(n.x + b[0] - spot.x, n.y + b[1] - spot.y))[0]
            : dirs[Math.floor(Math.random() * 4)];
          const tx = n.x + dx, ty = n.y + dy, home = tx === spot.x && ty === spot.y;
          const near = Math.hypot(n.px - this.p.px, n.py - this.p.py) < 2.5; // never walk back into a player who just squeezed by
          if ((away || Math.abs(tx - spot.x) <= w && Math.abs(ty - spot.y) <= w) && !(near && away) && !this.blocked(tx, ty) && (home || !this.narrowAt(tx, ty)) && !(tx === this.p.x && ty === this.p.y) && !(this.p.mv && tx === this.p.mv.tx && ty === this.p.mv.ty) ) {
            n.mv = { fx: n.x, fy: n.y, tx, ty, t: 0 }; n.dir = dn;
          }
        }
      }
      if (this.dialog || this.paused) { this.keys.size && this.keys.clear(); }
      // player: free, omni-directional movement (stick, keys or click-to-walk), tile events on entering a tile
      if (!this.filming) this.movePlayer(dt); // a film places the hero (js/film.js): no tile is entered, nothing is saved
      this.updatePlace();
      // camera
      const f = this.dialogFocus()?.actor || this.camFollow || this.p; // dialogue shots or attract mode
      const tx = f.px * T + 8 - this.VW / 2 + (this.o.camShift || 0) * this.VW, ty = f.py * DP + 6 - this.VH / 2 - 10;
      const lag = this.o.demo ? 520 : 120;
      if (!this.switchingView) {
        this.cam.x += (tx - this.cam.x) * Math.min(1, dt / lag); this.cam.y += (ty - this.cam.y) * Math.min(1, dt / lag);
        this.clampCam();
      }
      if (!this.v3?.active) this.updateParticles(dt); // 3D has its own air (js/world3d_air.js)
    }
    clampCam(snap) {
      const mw = this.map.w * T, mh = this.map.h * DP;
      if (mw <= this.VW) this.cam.x = (mw - this.VW) / 2; else this.cam.x = Math.max(0, Math.min(mw - this.VW, this.cam.x));
      if (mh + 40 <= this.VH) this.cam.y = (mh - this.VH) / 2 - 10; else this.cam.y = Math.max(-36, Math.min(mh - this.VH + 4, this.cam.y));
      if (snap) { this.cam.x = Math.round(this.cam.x); this.cam.y = Math.round(this.cam.y); }
    }

    // ------------------------------------------------------------ particles
    updateParticles(dt) {
      const b = this.map.kind === 'interior' ? 'interior' : this.look;
      const rate = { outskirts: 0.02, ember: 0.05, frost: 0.12, storm: this.map.cityTime && this.map.cityTime !== 'night' ? 0 : 0.25, abyss: 0.04, rift: 0.06, interior: 0.02, cave: 0.03, crypt: 0.03 }[b] || 0;
      if (Math.random() < rate * dt / 16) {
        const P = { x: Math.random() * this.VW, y: -4, life: 6000, size: 1 };
        if (b === 'outskirts') Object.assign(P, { vx: 0.012, vy: 0.012, c: Math.random() < 0.5 ? '#9fdc6a' : '#ffd1e8', sway: 1 });
        if (b === 'ember') Object.assign(P, { y: this.VH + 2, vx: 0.004, vy: -0.02, c: Math.random() < 0.5 ? '#ffb347' : '#ff6a2a', glow: 1 });
        if (b === 'frost') Object.assign(P, { vx: 0.006, vy: 0.022, c: '#ffffff', size: Math.random() < 0.3 ? 2 : 1, sway: 1 });
        if (b === 'storm' && !this.map.air) Object.assign(P, { vx: -0.03, vy: 0.22, c: 'rgba(170,200,255,.55)', rain: 1, life: 1200 });
        if (b === 'abyss' || b === 'crypt') Object.assign(P, { y: Math.random() * this.VH, vx: 0.004, vy: -0.004, c: '#c77dff', glow: 1, life: 4000 });
        if (b === 'rift') Object.assign(P, { y: Math.random() * this.VH, vx: 0, vy: 0.003, c: Math.random() < 0.5 ? '#ffe9a8' : '#9fd0ff', glow: 1, twinkle: 1, life: 3000 });
        if (b === 'cave') Object.assign(P, { y: Math.random() * this.VH, vx: 0.002, vy: 0.004, c: 'rgba(255,220,170,.45)', life: 4000 });
        if (b === 'interior') Object.assign(P, { y: Math.random() * this.VH, vx: 0.002, vy: 0.001, c: 'rgba(255,230,180,.6)', life: 5000 });
        P.vx = P.vx || 0; P.vy = P.vy || 0; P.c = P.c || '#fff'; P.age = 0;
        this.particles.push(P);
      }
      for (const p of this.particles) { p.age += dt; p.x += p.vx * dt + (p.sway ? Math.sin((this.t + p.age) / 400) * 0.08 : 0); p.y += p.vy * dt; }
      this.particles = this.particles.filter(p => p.age < p.life && p.y > -10 && p.y < this.VH + 10).slice(-260);
    }

    // ------------------------------------------------------------ drawing
    frame() {
      if (this._dead || this._still) return;
      const now = performance.now(); const dt = Math.min(50, now - this.last); this.last = now;
      this.update(dt);
      if (this._dead || this._still) return;
      if (root.AVRiftArt?.tick(now)) this.riftFrame = (this.riftFrame || 0) + 1;
      this.draw();
      this.o.onFrame?.(this.v3?.active ? this.v3.drawing : true); // did this frame really reach the screen?
      if (!this._still) this._raf = requestAnimationFrame(() => this.frame());
    }
    /** Stop movement and rendering together while covered. */
    halt(still) {
      if (this._dead || !!still === !!this._still) return;
      this._still = !!still; cancelAnimationFrame(this._raf);
      if (!still && this.resizePending) this.resize();
      if (!still && this._started) { this.last = performance.now(); this._raf = requestAnimationFrame(() => this.frame()); }
    }
    /* The camera is read in 64ths of a pixel. An eased camera can stop a hair beside a half pixel (12.499999999999986); then
     * x * 16 - cam loses that hair for some x and not for others, two neighbour tiles round apart, and a dark line runs down the map. */
    sx(x) { return Math.round(x * T - Math.round(this.cam.x * 64) / 64); }
    sy(y) { return Math.round(y * DP - Math.round(this.cam.y * 64) / 64); }
    heightAt(x, y) { const t = this.tile(x, y); if (t === K.CLIFF) return this.map.height[W.idx(this.map, x, y)] || 2; if (t === K.BLDG) return 3; if (t === K.WALL) return 0; return W.get(this.map, x, y) === K.VOID ? 0 : this.map.height[W.idx(this.map, Math.max(0, Math.min(this.map.w - 1, x)), Math.max(0, Math.min(this.map.h - 1, y)))] || 0; }

    graphicsKey() { const G = root.AVData.GRAPHICS, k = this.o.graphics && this.o.graphics(); return G.presets[k] ? k : G.order[0]; }
    /** Choose a 3D quality preset and re-size the 3D view to it. */
    setGraphics(key) {
      this.o.setGraphics(key);
      if (this.v3) this.v3.resize();
      this.refreshOptions();
    }
    nextViewMode() { return { '2d': 'centered', centered: 'first', offset: 'first', first: HUD.flatView ? '2d' : 'centered' }[this.viewMode]; }

    flatCameraFrame() {
      const width = this.cw2d / (this.scale * T), depth = this.ch2d / (this.scale * DP);
      return { x: this.cam.x / T + width / 2, z: this.cam.y / DP + depth / 2, width, depth };
    }

    /** Go to a view, or to the next one. `viewTarget` names it while the camera is still on its way. */
    changeView(mode) {
      if (this.switchingView || this.paused || this.dialog || !this.o.setViewMode) return;
      const button = this.$('.xview');
      if (button.hidden) return;
      const next = mode || this.nextViewMode();
      if (next === this.viewMode || (next === '2d' && !HUD.flatView)) return;
      this.viewTarget = next;
      if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) { this.finishView(next); return; }
      try {
        this.activate3D().beginViewMove(this.viewMode, next);
        this.switchingView = true; this.size2D();
        if (next === '2d') this.draw2D(this.o.questMarkers?.(this.map) || []);
        if (next === '2d' || this.viewMode === '2d') this.canvas.style.visibility = '';
        if (this.optionsOpen) this.halt(false);
        button.disabled = true;
        this.$('.xreticle').hidden = true;
      } catch (error) {
        console.warn('View transition unavailable', error);
        this.finishView(next);
      }
    }

    finishView(mode) {
      this.v3?.endViewMove();
      this.switchingView = false; this.viewTarget = null;
      this.$('.xview').disabled = false;
      this.o.setViewMode(mode);
      this.sync3D();
      this.draw();
      if (this.optionsOpen) this.halt(true);
    }

    activate3D() {
      if (!this.v3) this.v3 = new root.AVWorld3D(this);
      this.v3.setMap(this.map);
      return this.v3;
    }

    /** Use the 3D renderer for this map. The 2D one is the fallback without WebGL, and a choice while HUD.flatView is on.
     *  Godot: port the 3D views only. */
    sync3D() {
      const V = root.AVWorld3D;
      const can = !!(!this.graphicsLost && V && V.supported() && V.handles(this.map) && this.o.viewMode);
      const previous = this.viewMode;
      this.viewMode = can ? this.o.viewMode(this.map) : '2d';
      if (can && this.viewMode === '2d' && !HUD.flatView) this.viewMode = 'centered'; // chosen in an older save
      this.$('.xw').dataset.view = this.viewMode;
      const button = this.$('.xview');
      button.hidden = !can;
      if (this.viewMode !== '2d') {
        try {
          this.activate3D();
          if (previous !== this.viewMode) { this.v3.camPos = null; this.v3.resetFirstAim(); if (this.peekAim) this.v3.firstAim = this.peekAim; this.peekAim = null; this.v3.resize(); }
          this.canvas.style.visibility = 'hidden';
        } catch (e) {
          console.warn('3D world unavailable', e);
          this.v3?.destroy(); this.v3 = null;
          this.viewMode = '2d';
          this.$('.xw').dataset.view = this.viewMode;
        }
      }
      if (this.viewMode === '2d') {
        this.v3?.hide();
        this.canvas.style.visibility = '';
      }
      this.size2D();
      const label = { '2d': '2D', centered: '3D', first: '1st Person' }[this.nextViewMode()];
      // like the choices in Options, it shows the view you are in; the label says where a tap goes
      button.querySelector('span').textContent = { '2d': '2D', first: '1st' }[this.viewMode] || '3D';
      button.title = `Switch to ${label} (V)`;
      if (!this.$('.xsettings').hidden) this.refreshOptions();
      button.setAttribute('aria-label', button.title);
      this.$('.xreticle').hidden = this.viewMode !== 'first';
      this.$('.xhint').textContent = this.viewMode === 'first' ? 'WASD / Arrows to move and strafe · Drag to look · E to interact · V to switch view' : 'WASD / Arrows to move · Shift to run · Space / Enter to talk · Esc for menu · Click to walk';
    }
    draw() {
      if (this.map.club) this.updateClubVisuals();
      const markers = this.o.questMarkers?.(this.map) || [];
      if (this.v3?.active) {
        // Loss can precede the contextlost event by a frame. Keep the listener
        // alive so it can switch to 2D and rebuild this map on restoration.
        if (!this.v3.drawing) return;
        const done = this.v3.render();
        if (done) { this.finishView(done); return; }
        this.tickMinimap(markers); this.drawMapMarkers(markers); return;
      }
      this.draw2D(markers);
    }

    // Godot: drive emissive floor panels, OmniLights and dancer poses from the music playback position.
    updateClubVisuals() {
      this.clubReduced = (this.clubMotion ||= root.matchMedia('(prefers-reduced-motion: reduce)')).matches;
      const song = root.AVAudio?.nowPlaying?.();
      const clock = song?.playing ? song.time : this.t / 1000;
      this.clubClock = this.clubReduced ? 0 : clock;
      const waves = root.AVMusicWaves;
      const kick = song?.playing && waves?.songs[song.file]?.k;
      const sample = kick?.[Math.floor(clock * (waves?.rate || 1))];
      const strength = sample ? waves.alphabet.indexOf(sample) / 63 : 0.35;
      this.clubPulse = this.clubReduced ? 0.35 : 0.2 + strength * 0.4 + 0.25 * (0.5 + 0.5 * Math.cos(clock * Math.PI * 2 / 0.85));
    }
    clubColor(offset) {
      const colors = ['#eb4caa', '#49dce7', '#9e70ef', '#ffb34f'];
      return colors[(Math.floor((this.clubClock || 0) / 0.85) + offset) % colors.length];
    }
    dancePose(n) {
      if (n.pose) return n.pose; // a film moves this one itself (js/prologue_cinematic.js): { lift, sway, dir, clip, at }
      if (!n.dance || this.clubReduced || this.dialog?.speaker === n) return null;
      const groove = (this.clubClock || 0) * Math.PI * 4 / 0.85 + n.dance * 1.2;
      const sway = Math.sin(groove * 0.5);
      return { sway: sway * 0.16, lift: Math.abs(Math.sin(groove)) * 0.17, dir: sway > 0.35 ? 'right' : sway < -0.35 ? 'left' : 'down' };
    }
    draw2D(markers) {
      const g = this.lctx, m = this.map, VW = this.VW, VH = this.VH;
      g.fillStyle = m.kind === 'interior' ? '#0b0910' : m.areaKey ? '#10131f' : PAL[this.look].water[2];
      g.fillRect(0, 0, VW, VH);
      const x0 = Math.max(0, Math.floor(this.cam.x / T) - 1), x1 = Math.min(m.w - 1, Math.ceil((this.cam.x + VW) / T) + 1);
      const y0 = Math.max(0, Math.floor(this.cam.y / DP) - 1), y1 = Math.min(m.h - 1, Math.ceil((this.cam.y + VH) / DP) + 4);
      const frame = Math.floor(this.t / 450) % 3;
      const warningAura = this.battleWarningAura();
      this.easeLight();
      this.lights = []; this.glowTiles = [];
      if (m.club) m.club.lights.forEach(({ x, y }, i) => this.lights.push({
        x: this.sx(x) + T / 2, y: this.sy(y) + DP / 2, r: 35, c: this.clubColor(i + 1), a: (this.clubPulse ?? 0.5) * 0.85,
      }));
      // actors by row
      const actors = [];
      this.npcs.forEach(n => actors.push({ row: Math.ceil(n.py - 1e-6), y: n.py, x: n.px, key: n.key, dir: n.dir, npc: n, moving: !!n.mv }));
      const pk = this.o.partyKeys();
      for (let i = this.party.length - 1; i >= 1; i--) { const f = this.party[i]; if (f.px === this.p.px && f.py === this.p.py) continue; actors.push({ row: Math.ceil(f.py - 1e-6), y: f.py, x: f.px, key: pk[i], dir: this.p.dir, moving: !!this.p.mv, follower: true }); }
      actors.push({ row: Math.ceil(this.p.py - 1e-6), y: this.p.py, x: this.p.px, key: pk[0], dir: this.p.dir, moving: !!this.p.mv, player: true });
      const actorRows = new Map(); for (const a of actors) { if (!actorRows.has(a.row)) actorRows.set(a.row, []); actorRows.get(a.row).push(a); }

      if (m.tileLook) landArt?.prepare(m, x0, y0, x1, y1, frame);
      if (m.openSea && landArt) for (let y = Math.floor(this.cam.y / DP); y <= (this.cam.y + VH) / DP; y++) for (let x = Math.floor(this.cam.x / T); x <= (this.cam.x + VW) / T; x++) if (x < 0 || y < 0 || x >= m.w || y >= m.h) landArt.tile(g, m, 1 + (x & 3), 1 + (y & 3), this.sx(x), this.sy(y), frame); // an island's sea runs on past its map
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) this.drawTile(g, x, y, frame);
        if (m.tileLook) this.drawFeet(g, y, x0, x1);
        for (const l of m.ladders) if (l.y === y && this.ladderVisible(l)) this.drawLadder(g, l);
        const objs = this.rowObjs.get(y) || [];
        const acts = (actorRows.get(y) || []).sort((a, b) => a.y - b.y);
        // flat objects (rugs, lilies) first
        for (const o of objs) if (o.flat && o.x >= x0 - 2 && o.x <= x1 + 2) this.drawObj(g, o);
        for (const o of objs) if (!o.flat && o.x >= x0 - 2 && o.x <= x1 + 2) this.drawObj(g, o);
        for (const a of acts) this.drawActor(g, a, warningAura);
        // rock in front of someone hides their feet, instead of showing behind them as if they stood in it
        if (m.tileLook && landArt) for (const x of new Set(acts.flatMap(a => [Math.floor(a.x), Math.ceil(a.x)]))) if (!W.BLOCKING.has(this.tile(x, y))) landArt.crag(g, m, x, y, this.sx(x), this.sy(y), E, true);
        for (const b of this.rowBld.get(y) || []) this.drawBuilding(g, b);
      }
      // x-ray silhouette so the player is never lost behind tall scenery
      const pa = actors.find(a => a.player);
      if (pa) { const px = Math.round(pa.x * T - this.cam.x + 8), ph = this.heightAt(Math.round(pa.x), Math.round(pa.y)), pb = Math.round((pa.y + 1) * DP - this.cam.y - 1 - ph * E), artKey = root.AVSpriteAnim.frame(pa.key, pa.moving ? 'walk' : 'idle', this.t, pa.dir); if (!drawLpc(g, pa.key, px, pb, pa.dir, pa.moving, this.t, 1, 0.32)) spr(g, artKey, px, pb - (pa.moving ? Math.floor(this.t / 110) % 2 : 0), 1, { flip: pa.dir === 'left' && artKey === pa.key, alpha: 0.32 }); }
      this.drawParticles(g);
      this.drawLighting(g);
      this.drawGroundGlow(g);
      this.present();
      this.tickMinimap(markers);
      this.drawMapMarkers(markers);
    }

    /** Boulders stand on rock whose nearer rows are drawn later and would cut off their feet along a tile line. Once row y is
     *  down, draw them again over the rock that covered them, and only there.
     *  Godot: not needed; y-sorted sprites on a layer above the rock TileMap. */
    drawFeet(g, y, x0, x1) {
      const m = this.map, rock = (x, row) => x >= 0 && x < m.w && row < m.h && this.tile(x, row) === K.CLIFF;
      for (const back of [1, 2]) for (const o of this.rowObjs.get(y - back) || []) {
        if (!o.onCliff || o.x < x0 - 2 || o.x > x1 + 2) continue;
        const h = this.heightAt(o.x, o.y), covers = x => rock(x, y) && (back === 1 || this.heightAt(x, y) - h > 1), columns = [o.x - 1, o.x, o.x + 1].filter(covers); if (!columns.length) continue;
        const lights = this.lights.length; g.save(); g.beginPath();
        for (const x of columns) { const top = this.sy(y) - this.heightAt(x, y) * E - 4; g.rect(this.sx(x), top, T, this.sy(y + 1) - top); }
        g.clip(); this.drawObj(g, o); g.restore(); this.lights.length = lights;
      }
    }

    drawTile(g, x, y, frame) {
      const m = this.map; const t = this.tile(x, y);
      const sx = this.sx(x), sy = this.sy(y);
      if (t === K.VOID) { g.fillStyle = '#101525'; g.fillRect(sx, sy, T, DP); return; }
      if (m.roomStyle === 'cellar' && t === K.FLOOR) {
        g.drawImage(floorTex(m.floorStyle, (x + y * 3) % 4), sx, sy);
        return;
      }
      if (m.kind === 'interior' && t !== K.WATER) {
        if (t === K.FLOOR) g.drawImage(floorTex(m.floorStyle, m.variant[W.idx(m, x, y)] || (x * 3 + y) % 4), sx, sy);
        else this.drawInteriorWall(g, x, y, sx, sy);
        const floor = m.club?.floor;
        if (floor && x >= floor.x && x < floor.x + floor.w && y >= floor.y && y < floor.y + floor.h) {
          g.fillStyle = '#211830'; g.fillRect(sx, sy, T, DP);
          g.fillStyle = hexA(this.clubColor((x + y * 2) % 4), 0.5 + (this.clubPulse ?? 0.5) * 0.4);
          g.fillRect(sx + 1, sy + 1, T - 2, DP - 2);
          g.fillStyle = 'rgba(255,255,255,.24)'; g.fillRect(sx + 2, sy + 2, T - 4, 1);
        }
        if (t === K.FLOOR && y === m.h - 1 && m.warps[W.key(x, y)]) { g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(sx + 2, sy, 12, DP); g.fillStyle = '#7a3a2a'; g.fillRect(sx + 3, sy + 2, 10, 6); }
        return;
      }
      if (t === K.WALL && m.areaKey) { this.drawTimberWall(g, m, x, y, sx, sy); return; }
      const land = m.tileLook && landArt && t !== K.BLDG && t !== K.WALL;
      const biome = m.tileLook ? m.lookAt(x, y) : m.kind === 'world' || m.areaLabels ? m.biomeAt(x, y) : this.biome;
      const v = m.variant[W.idx(m, x, y)];
      if (land && t === K.WATER) { landArt.tile(g, m, x, y, sx, sy, frame); landArt.crag(g, m, x, y, sx, sy, E); return; }
      if (t === K.WATER) {
        const wb = m.waterBiome || biome;  // a map can draw its water from another biome (Onigashima: sea around a volcanic fortress)
        g.drawImage(groundTex(wb, K.WATER, v % 2, frame), sx, sy);
        const above = this.tile(x, y - 1);
        if (above !== K.WATER && above !== K.BRIDGE) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(sx, sy, T, 3); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(sx, sy + 3 + (Math.floor(this.t / 300) % 2), T, 1); }
        if (PAL[wb].lava && (x + y) % 3 === 0) this.lights.push({ x: sx + 8, y: sy + 6, r: 18, c: '#ff7a2a', a: 0.5 });
        if (PAL[wb].glowWater && (x * 7 + y) % 5 === 0) this.lights.push({ x: sx + 8, y: sy + 6, r: 16, c: PAL[wb].glowWater, a: 0.35 });
        return;
      }
      const h = this.heightAt(x, y), city = m.tileArea?.[W.idx(m, x, y)] === W.CITY_AREA;   // the city's blocks keep square walls
      if (land && t === K.CLIFF && !city) { landArt.tile(g, m, x, y, sx, sy, frame); landArt.crag(g, m, x, y, sx, sy, E); return; }
      const top = sy - h * E;
      const kind = t === K.CLIFF ? K.CLIFF : t === K.GATE ? K.ROAD : t;
      if (t === K.BLDG) { this.drawCityBlock(g, x, y, sx, top, h, biome, v); return; }
      const art = m.groundArt?.[W.idx(m, x, y)];
      const paved = root.AVTownArt?.pavingFor(m, t);
      if (land && t !== K.PLAZA && t !== K.FLOOR) landArt.tile(g, m, x, y, sx, top, frame);
      else if (paved) {
        const n = (x * 7 + y * 13) % 5;
        g.drawImage(tex(`${m.id}|${t}|${n}`, tg => root.AVTownArt.paving(tg, T, DP, paved, n)), sx, top);
      } else if (!root.AVRender.drawGroundArt(g, art, sx, top, T, DP, m.groundArtSet)) {
        g.drawImage(t === K.FLOOR ? floorTex('stone', v) : groundTex(biome, kind, v), sx, top);
      } else if (art && root.AVRender.groundGlowSheet(m.groundArtSet)) this.glowTiles.push({ art, sx, top });
      const own = t === K.PLAZA && m.pave?.[W.idx(m, x, y)]; if (own) root.AVFiveArt.pave(g, sx, top, own, (x * 7 + y * 13) % 5, T, DP);
      if (land && t === K.PLAZA && !own) landArt.wear(g, m, x, y, sx, top);
      if (land && t !== K.CLIFF) landArt.crag(g, m, x, y, sx, sy, E);   // rock beside the tile reaches over its line
      // front face where the tile below is lower
      const hb = this.tile(x, y + 1) === K.WATER ? -0.5 : this.heightAt(x, y + 1);
      if (h > hb) {
        const fh = Math.round((h - Math.max(0, hb)) * E + (hb < 0 ? 3 : 0));
        if (!root.AVRender.drawGroundArt(g, m.wallFaces?.[W.idx(m, x, y)], sx, top + DP, T, fh, m.groundArtSet)) {
          g.drawImage(land ? landArt.face(biome, v, fh) : faceTex(biome, fh, v), sx, top + DP);
        }
      }
      else if (!land && hb === -0.5 && h === 0) g.drawImage(faceTex(biome, 3, v), sx, sy + DP);   // the open world paints its own shore
      // edge shading against higher neighbours
      if (!land && this.heightAt(x, y - 1) > h) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(sx, top, T, 3); }
      if (t === K.CLIFF) {
        g.fillStyle = 'rgba(0,0,0,.35)';
        if (this.tile(x - 1, y) !== K.CLIFF) g.fillRect(sx, top, 2, DP);
        if (this.tile(x + 1, y) !== K.CLIFF) g.fillRect(sx + T - 2, top, 2, DP);
        if (this.tile(x, y - 1) !== K.CLIFF) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(sx, top, T, 1); }
      }
      if (t === K.GATE) this.drawGate(g, x, y, sx, top);
    }
    drawCityBlock(g, x, y, sx, top, h, biome, v) {
      const night = this.darkFor('storm') > 0.3;
      const shade = ['#3a3f58', '#343850', '#41465f'][v % 3];
      g.fillStyle = '#2a2d42'; g.fillRect(sx, top, T, DP);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(sx, top, T, 1);
      if (this.tile(x, y - 1) !== K.BLDG) { g.fillStyle = '#52577a'; g.fillRect(sx, top, T, 2); }
      if (this.tile(x - 1, y) !== K.BLDG) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(sx, top, 1, DP); }
      if (this.tile(x + 1, y) !== K.BLDG) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(sx + T - 1, top, 1, DP); }
      if ((x * 3 + y) % 7 === 0) { g.fillStyle = '#1d2033'; g.fillRect(sx + 4, top + 3, 6, 5); }
      if (this.tile(x, y + 1) !== K.BLDG) {
        const fh = h * E;
        g.fillStyle = shade; g.fillRect(sx, top + DP, T, fh);
        for (let wy = top + DP + 3; wy < top + DP + fh - 4; wy += 7) for (let wx = sx + 2; wx < sx + T - 3; wx += 6) {
          const lit = ((wx * 7 + wy * 13 + x) % 5) < (night ? 3 : 1);
          g.fillStyle = lit ? (night ? '#ffe08a' : '#9fd0ff') : '#1d2033'; g.fillRect(wx, wy, 3, 4);
          if (lit && night) this.lights.push({ x: wx + 1, y: wy + 2, r: 7, c: '#ffe08a', a: 0.35 });
        }
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(sx, top + DP + fh - 2, T, 2);
      }
    }
    /** What the land looks like here. `biome` is the wild-fight table and can differ near a border. */
    get look() { return this.map.kind === 'world' && this.map.lookAt ? this.map.lookAt(this.p.x, this.p.y) : this.biome; }
    /** Shade and tint drift over about a second and a half instead of switching at a border.
     *  Godot: a Tween on CanvasModulate. */
    easeLight() {
      const look = this.look, dark = this.darkFor(look), tint = PAL[look].tint.match(/[\d.]+/g).map(Number), e = this.lightEase, now = performance.now();
      if (!e || e.map !== this.map.id || this.map.kind !== 'world') { this.lightEase = { map: this.map.id, dark, tint, t: now }; return; }
      const k = 1 - Math.exp(-Math.min(100, now - e.t) / 500); e.t = now;
      e.dark += (dark - e.dark) * k; e.tint = e.tint.map((v, i) => v + (tint[i] - v) * k);
    }
    /** Light of an expansion area for this save (js/world_areas.js `hours`): evening, night, or the morning after its last boss. */
    get hour() { return this.map.areaKey ? this.o.hour?.(this.map) : null; }
    darkHere() { const hour = this.hour; if (hour) return hour.dark; return this.map.kind === 'world' && this.lightEase?.map === this.map.id ? this.lightEase.dark : this.darkFor(this.biome); }
    easedTint() { const hour = this.hour; if (hour) return hour.tint; const t = this.lightEase?.tint; return this.map.kind === 'world' && t ? `rgba(${t[0].toFixed(0)},${t[1].toFixed(0)},${t[2].toFixed(0)},${t[3].toFixed(3)})` : PAL[this.biome].tint; }
    darkFor(b) {
      if (this.o.dusk != null) return Math.max(this.o.dusk, (PAL[b] || PAL.outskirts).dark); // attract mode: evening light, lamps glow
      if (b === 'storm' && this.map.cityTime && this.map.cityTime !== 'night') return this.map.cityTime === 'am' ? 0.05 : 0.15;
      return (PAL[b] || PAL.outskirts).dark;
    }
    /** The walls of an indoor expansion area: plank and plaster where the wall faces us, a beam seen from above elsewhere. */
    drawTimberWall(g, m, x, y, sx, sy) {
      const faces = [K.FLOOR, K.WATER, K.BRIDGE].includes(this.tile(x, y + 1)), n = (x * 5 + y * 3) % 4;
      if (!faces) { g.drawImage(tex(`beam|${n}`, q => { q.fillStyle = '#3a2620'; q.fillRect(0, 0, T, DP); q.fillStyle = '#50362b'; q.fillRect(1, 1, T - 2, DP - 2); q.fillStyle = '#66473a'; q.fillRect(2 + n * 2, 3, 6, 1); q.fillRect(4, DP - 4, 7, 1); }), sx, sy); return; }
      const up = 10;
      g.drawImage(tex(`plank|${n}`, q => {
        const H = DP + up; q.fillStyle = '#c9b48f'; q.fillRect(0, 0, T, H); q.fillStyle = '#b8a27c'; for (let i = 0; i < 6; i++) q.fillRect((i * 7 + n * 5) % T, 5 + (i * 5 + n) % (H - 10), 3, 1);
        q.fillStyle = '#50362b'; q.fillRect(0, 0, T, 3); q.fillStyle = '#7d5641'; q.fillRect(0, 0, T, 1); q.fillStyle = '#6b4a38'; q.fillRect(0, H - 7, T, 7); q.fillStyle = '#4a3127'; q.fillRect(0, H - 7, T, 1); q.fillRect(5 + n, H - 6, 1, 6); q.fillRect(12, H - 6, 1, 6);
        if (n === 0) { q.fillStyle = '#50362b'; q.fillRect(0, 0, 3, H); q.fillStyle = '#7d5641'; q.fillRect(0, 0, 1, H); }
        q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(0, H - 1, T, 1);
      }, DP + up), sx, sy - up);
    }
    drawInteriorWall(g, x, y, sx, sy) {
      const m = this.map, theme = W.THEMES[m.theme] || W.THEMES.timber;
      const open = (dx, dy) => {
        const tile = W.get(m, x + dx, y + dy);
        return tile === K.FLOOR || tile === K.WATER;
      };
      const face = open(0, 1);
      const crown = !face && (W.get(m, x, y + 1) === K.WALL && y < m.spawn.y &&
        [K.FLOOR, K.WATER].includes(W.get(m, x, y + 2)));
      g.fillStyle = face || crown ? theme.wall[(x + y) % 2] : '#16121c';
      g.fillRect(sx, sy, T, DP);
      if (face || crown) {
        g.fillStyle = theme.beam;
        if (crown) g.fillRect(sx, sy, T, 3);
        if (x % 4 === 0) g.fillRect(sx, sy, 2, DP);
        g.fillStyle = 'rgba(0,0,0,.12)';
        for (let yy = 3; yy < DP; yy += 4) g.fillRect(sx, sy + yy, T, 1);
        if (face) {
          g.fillStyle = theme.trim; g.fillRect(sx, sy + DP - 3, T, 3);
          g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(sx, sy + DP, T, 3);
        }
      } else {
        g.fillStyle = theme.beam;
        if (open(0, -1)) g.fillRect(sx, sy, T, 2);
        if (open(-1, 0)) g.fillRect(sx, sy, 2, DP);
        if (open(1, 0)) g.fillRect(sx + T - 2, sy, 2, DP);
      }
    }
    drawGate(g, x, y, sx, top) {
      const gt = this.gateAt(x, y); const open = gt && this.o.gateOpen(gt);
      if (gt && gt.type === 'door') return;
      g.fillStyle = '#6b6378'; g.fillRect(sx - 2, top - 18, 4, 22); g.fillRect(sx + T - 2, top - 18, 4, 22);
      g.fillStyle = '#8a8296'; g.fillRect(sx - 3, top - 20, 6, 3); g.fillRect(sx + T - 3, top - 20, 6, 3);
      if (!open) { g.fillStyle = '#7a4e2e'; for (let i = 0; i < 3; i++) g.fillRect(sx, top - 14 + i * 5, T, 2); g.fillStyle = '#ff3d7f'; g.fillRect(sx + 6, top - 16, 4, 4); this.lights.push({ x: sx + 8, y: top - 14, r: 14, c: '#ff3d7f', a: 0.4 }); }
      else { g.fillStyle = '#3be8ff'; g.fillRect(sx + 6, top - 20, 4, 2); }
    }
    drawLadder(g, l) {
      const x = this.sx(l.x), y = this.sy(l.y);
      if (l.secret) { if (this.ladderKnown(l)) { g.fillStyle = '#b98552'; g.fillRect(x + 1, y - 9, 14, 20); g.fillStyle = '#0b0710'; g.fillRect(x + 3, y - 7, 10, 18); g.fillStyle = '#c98338'; g.fillRect(x + 6, y + 5, 4, 6); } return; }
      g.fillStyle = '#493330'; g.fillRect(x + 1, y + 1, 14, 10);
      g.fillStyle = '#171124'; g.fillRect(x + 3, y + 2, 10, 8);
      g.fillStyle = '#c49456'; g.fillRect(x + 5, y + 2, 1, 8); g.fillRect(x + 10, y + 2, 1, 8);
      for (let i = 3; i < 10; i += 2) g.fillRect(x + 5, y + i, 6, 1);
    }
    drawObj(g, o) {
      if (this.map.kind === 'interior' && o.key.startsWith('modern_rug_')) {
        const rug = root.AVRender.interiorRug(this.map), tile = Number(o.key.at(-1));
        const w = rug.width / 3, h = rug.height / 2;
        g.drawImage(rug, tile % 3 * w, Math.floor(tile / 3) * h, w, h, this.sx(o.x), this.sy(o.y), T, DP);
        return;
      }
      if (modernTiles.has(o.key)) {
        const im = modernTiles.get(o.key);
        if (im?.complete && im.naturalWidth) {
          if (o.key.startsWith('modern_rug_')) g.drawImage(im, this.sx(o.x), this.sy(o.y), T, DP);
          else g.drawImage(im, this.sx(o.x) - 2, this.sy(o.y) - 13, 20, 25);
        }
        return;
      }
      if (o.key === 'none') return;
      const x = this.sx(o.x) + 8 + (o.dx || 0) * T, h = this.heightAt(o.x, o.y);  // dx: a landmark centred between two tiles
      const base = this.sy(o.y + 1) - 1 - h * E;
      const dry = W.get(this.map, o.x, o.y) !== K.WATER && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => W.get(this.map, o.x + dx, o.y + dy) !== K.WATER);
      // Godot: an area's scenery can name an Ancient Egypt prop directly (egypt_pyramid, egypt_pillar, egypt_vase); the world map swaps desert scenery for them.
      const art = o.key.startsWith('egypt_') ? o.key.slice(6) : this.map.kind === 'world' && dry && root.AVEgypt.isDesert(this.map.areaAt?.(o.x, o.y)) ? root.AVEgypt.pick(o.key, o.x, o.y) : null;
      if (art) {
        root.AVEgypt.draw(g, art, x, base, art === 'pyramid' ? 29 : art === 'pillar' ? 23 : 14);
        return;
      }
      if (o.key === 'none' || o.hides && this.o.discovered?.(root.AVSecretRooms.flag(o.hides))) return; // sunk into the floor
      if (o.landmark) this.labels.push({ x, y: base - 100, text: o.name, color: '#ffe9a8', size: 6, near: Math.abs(o.x - this.p.x) + Math.abs(o.y - this.p.y) < 9 });
      if (o.key === 'town_marker') { this.drawTownMarker(g, o, x, base); return; }
      if (o.key === 'cave_door') {
        const mouth = !this.map.mapSites && root.AVCaveProps?.mouthFor(this.map.biomeAt(o.x, o.y + 1), o.look);
        if (mouth) spr(g, mouth, x, base, 4); // three tiles wide, like the rock it stands on
        else { g.fillStyle = '#0a0806'; g.beginPath(); g.ellipse(x, base - 6, 7, 9, 0, Math.PI, 0); g.fill(); g.fillRect(x - 7, base - 6, 14, 6);
        g.fillStyle = '#6b5946'; g.fillRect(x - 8, base - 15, 16, 2); }
        const gt = this.gateAt(o.x, o.y);
        if (gt && !this.o.gateOpen(gt)) { g.fillStyle = '#8a6a3a'; for (let i = -6; i <= 6; i += 4) g.fillRect(x + i, base - 13, 2, 13); g.fillStyle = '#ffcf4a'; g.fillRect(x - 1, base - 8, 3, 3); }
        else this.lights.push({ x, y: base - 6, r: 14, c: '#c47aff', a: 0.3 });
        this.labels.push({ x, y: base - 20, text: this.o.caveName ? this.o.caveName(o, this.map) : 'Cave', color: '#d9b8ff', size: 5, near: Math.abs(o.x - this.p.x) + Math.abs(o.y - this.p.y) < 6 });
        return;
      }
      if (o.key === 'site_marker') { this.drawSiteMarker(g, o, x, base); return; }
      if (o.wall) { spr(g, o.key, x, this.sy(2) - 2, o.scale); if (o.light) this.lights.push({ x, y: this.sy(2) - 10, r: o.key === 'f_fireplace' ? 50 : 26, c: o.light, a: 0.6 }); return; }
      if (o.flat) { spr(g, o.key, x, base + 2, o.scale * (o.key === 'f_rug' ? 2 : 1)); return; }
      // shadow
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, base - 1, 5 * o.scale, 2 * o.scale, 0, 0, Math.PI * 2); g.fill();
      const skew = o.sway ? Math.sin(this.t / 900 + o.x * 0.7 + o.y) * 0.04 : 0;
      let alpha = 1;
      // fade tall objects that cover the player
      if (o.scale >= 1.5 && o.y > this.p.py && o.y <= this.p.py + 2.2 && Math.abs(o.x - this.p.px) < 1.3) alpha = 0.5;
      if (o.site) { const done = o.site.si < this.o.cleared(o.site.ri); const ok = o.site.si <= this.o.cleared(o.site.ri) && this.o.regionOpen(o.site.ri); if (!ok && !done) alpha = 0.55; }
      if (o.onCliff) { spr(g, o.key, x, base + 2, o.scale, { alpha }); if (o.light) this.lights.push({ x, y: base - 8, r: 30, c: o.light, a: 0.6 }); return; }
      spr(g, o.key, x, base, o.solid && root.AVAreaProps?.SPAN[o.key] ? root.AVAreaProps.SPAN[o.key] * (o.size || 1) : o.scale, { skew, alpha, flip: o.flipX });
      if (o.act && !o.search && o.act !== 'rival' && Math.floor((this.t + o.x * 97) / 900) % 4 === 0) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + 3, base - 12 * o.scale, 1, 1); g.fillRect(x + 2, base - 12 * o.scale + 1, 3, 1); }
      if (o.act === 'rival') { const near = Math.abs(o.x - this.p.x) + Math.abs(o.y - this.p.y) < 6; this.labels.push({ x, y: base - 16 * o.scale - 4 - Math.abs(Math.sin(this.t / 250)) * 2, text: '!', color: '#ff5a5a', size: 6, bubble: true, near: true }); if (near) this.labels.push({ x, y: base + 7, text: `Rival · ${o.rival.enemy}`, color: '#ffb1b1', size: 4.5, near: true }); }
      if (o.light) {
        this.lights.push({ x, y: base - 10 * o.scale, r: 22 + 10 * o.scale, c: o.light, a: 0.55 });
        // the pool the light throws on the ground around the post (foreshortened: the map is seen from above at an angle)
        if (this.darkHere() > 0.1) this.lights.push({ x, y: base, r: 30 + 14 * o.scale, c: o.light, a: 1, pool: true });
      }
    }
    drawTownMarker(g, o, x, base) {
      const T2 = W.TOWNS[o.town];
      this.labels.push({ x, y: base - 40, text: T2.name, color: '#ffe9a8', size: 6, near: Math.abs(o.x - this.p.x) + Math.abs(o.y - this.p.y) < 14 });
      g.fillStyle = 'rgba(255,233,168,.35)'; g.beginPath(); g.ellipse(x, base - 3, 9, 4, 0, 0, Math.PI * 2); g.fill();
    }
    drawSiteMarker(g, o, x, base) {
      const { ri, si } = o.site;
      const cl = this.o.cleared(ri); const done = si < cl; const next = si === cl && this.o.regionOpen(ri);
      const st = root.AVData.REGIONS[ri].stages[si];
      const pulse = 0.5 + 0.5 * Math.sin(this.t / 250);
      g.strokeStyle = done ? 'rgba(56,212,122,.8)' : next ? `rgba(255,207,74,${0.5 + 0.5 * pulse})` : 'rgba(160,160,160,.5)';
      g.beginPath(); g.ellipse(x, base - 4, 7, 3.5, 0, 0, Math.PI * 2); g.stroke();
      if (next) this.lights.push({ x, y: base - 6, r: 20, c: si === 4 ? '#ff3d7f' : '#ffcf4a', a: 0.35 + 0.2 * pulse });
      const near = Math.abs(o.x - this.p.x) + Math.abs(o.y - this.p.y) < 7;
      this.labels.push({ x, y: base - (si === 4 ? 46 : 38), text: `${st.boss ? '♛ ' : ''}${st.name}${done ? ' ✓' : ''}`, sub: `Lv ${st.level}`, color: done ? '#9ff0b5' : next ? '#ffcf4a' : '#bbb', size: 5.5, near });
      if (done) spr(g, 'ui_flag', x + 8, base - 2, 0.75);
    }
    drawActor(g, a, warningAura) {
      const x = Math.round(a.x * T - this.cam.x + 8);
      const h = this.heightAt(Math.round(a.x), Math.round(a.y));
      const base = Math.round((a.y + 1) * DP - this.cam.y - 1 - h * E);
      const bob = a.moving ? (Math.floor(this.t / 110) % 2) : 0;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, base - 1, 5, 2, 0, 0, Math.PI * 2); g.fill();
      const tall = this.tile(Math.round(a.x), Math.round(a.y)) === K.TALL;
      const dance = a.npc && this.dancePose(a.npc);
      const dir = dance?.dir || a.dir, moving = !!dance || a.moving;
      const px = x + (dance?.sway || 0) * T, py = base - (dance?.lift || 0) * T;
      if (!drawLpc(g, a.key, px, py, dir, moving, this.t, 1, a.npc?.ghost ? 0.7 : undefined)) { // a memory is see-through. Godot: modulate.a
        const artKey = root.AVSpriteAnim.frame(a.key, moving ? 'walk' : 'idle', this.t, dir);
        const C = root.AVCustom, pic = C?.pictureOf?.(a.key) || { quad: 1, foot: 0 }, size = (C?.species?.(a.key)?.world || 1) * (a.npc?.size || 1) * pic.quad * (a.npc && a.npc.animal ? 0.8 * (root.AVWildBulk?.(a.key) || 1) : 1); // as js/world3d.js `actor`
        spr(g, artKey, px, py - bob + T * size * pic.foot, size, { flip: dir === 'left' && artKey === a.key });
      }
      if (tall) { g.drawImage(this.map.tileLook && landArt ? landArt.tuft(this.map.lookAt(Math.round(a.x), Math.round(a.y))) : groundTex(this.map.kind === 'world' ? this.map.biomeAt(Math.round(a.x), Math.round(a.y)) : this.biome, K.TALL, 1), 0, 4, T, 8, x - 8, base - 6, T, 8); }
      if (warningAura && (a.player || a.follower)) {
        const { color, scale, opacity } = warningAura;
        g.save(); g.beginPath(); g.ellipse(x, base, 8 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
        g.strokeStyle = '#12101c'; g.lineWidth = 2; g.globalAlpha = opacity * 0.4; g.stroke();
        g.strokeStyle = color; g.lineWidth = 1; g.globalAlpha = opacity; g.stroke(); g.restore();
      }
      if (a.npc && !a.npc.animal) {
        const near = Math.abs(a.npc.x - this.p.x) + Math.abs(a.npc.y - this.p.y) <= 2;
        if (a.npc.shop || near) this.labels.push({ x, y: base - 21 - Math.abs(Math.sin(this.t / 300)) * 2, text: a.npc.secret ? '?' : a.npc.shop ? '!' : '…', color: a.npc.secret ? '#c77dff' : a.npc.shop ? '#ffcf4a' : '#fff', size: 7, bubble: true, near: true });
        if (near && a.npc.name) this.labels.push({ x, y: base + 7, text: a.npc.name, color: '#fff', size: 4.5, near: true });
      }
      if (a.player && this.map.kind !== 'interior' && this.darkHere() > 0.2) this.lights.push({ x, y: base - 8, r: this.map.kind === 'cave' ? 64 : 40, c: '#ffe9c4', a: 0.3 });
    }
    /** Journey-region architecture, built from the theme's `form` (wall surface, roof shape, extras).
     *  Key light comes from the upper left like the region ground sheets: lit faces get the light ramp step,
     *  the right and lower edges the dark one. */
    drawStyledBuilding(g, b, th) {
      const form = th.form, has = k => form.extras?.includes(k), rr = mulberry(b.x * 7919 + b.y * 131 + 7);
      const sx = this.sx(b.x), w = b.w * T, front = this.sy(b.y + b.d), H = b.wallH;
      const roofTop = this.sy(b.y) - H - 6, roofBot = front - H + 2, top = front - H;
      const night = this.darkHere() > 0.1;
      const px = (c, x, y, ww = 1, hh = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh); };
      // contact + cast shadow (down-right, away from the key)
      px('rgba(0,0,0,.28)', sx + 3, front, w, 4); px('rgba(0,0,0,.28)', sx + w, top + 4, 4, H);
      // ---- wall surface
      px(th.wall[0], sx, top, w, H);
      if (form.wall === 'brick') {
        for (let yy = top, r = 0; yy < front; yy += 3, r++) {
          px('rgba(0,0,0,.16)', sx, yy + 2, w, 1);
          for (let xx = (r % 2) * 4; xx < w; xx += 8) { px('rgba(0,0,0,.16)', sx + xx, yy, 1, 2); if (rr() < 0.18) px(th.wall[1], sx + xx + 1, yy, 6, 2); }
        }
      } else if (form.wall === 'concrete') {
        for (let xx = 0; xx < w; xx += 16) px('rgba(0,0,0,.18)', sx + xx, top, 1, H);
        px('rgba(0,0,0,.12)', sx, top + Math.round(H / 2), w, 1);
        for (let k = 0; k < Math.max(2, b.w); k++) { const x = sx + 2 + Math.floor(rr() * (w - 4)); px('rgba(20,26,36,.22)', x, top + 2, 2, 4 + Math.floor(rr() * (H - 8))); }
      } else if (form.wall === 'adobe') {
        for (let k = 0; k < b.w * 3; k++) px(th.wall[1], sx + Math.floor(rr() * (w - 2)), top + Math.floor(rr() * (H - 3)), 2, 2);
        px('rgba(255,240,210,.35)', sx, top, w, 1);
      } else if (form.wall === 'glass') {
        px(th.beam, sx, top, w, H);
        for (let yy = top + 2; yy < front - 3; yy += 5) for (let xx = sx + 2; xx < sx + w - 2; xx += 6) {
          px(th.wall[(xx + yy) % 3 ? 0 : 1], xx, yy, 5, 4); px('rgba(160,240,255,.18)', xx, yy, 2, 1);
        }
        px(th.trim, sx, top, w, 1); px(th.trim, sx, front - 3, w, 1);
        this.lights.push({ x: sx + w / 2, y: top + H / 2, r: 18 + b.w * 3, c: th.trim, a: 0.3 });
      } else if (form.wall === 'log') {
        for (let yy = top; yy < front; yy += 4) { px(th.wall[1], sx, yy + 3, w, 1); px('rgba(255,230,190,.16)', sx, yy, w, 1); px(th.beam, sx - 1, yy, 2, 3); px(th.beam, sx + w - 1, yy, 2, 3); }
      } else if (form.wall === 'stone') {
        for (let yy = top, r = 0; yy < front; yy += 5, r++) {
          px('rgba(0,0,0,.14)', sx, yy + 4, w, 1);
          for (let xx = (r % 2) * 5; xx < w; xx += 10) px('rgba(0,0,0,.14)', sx + xx, yy, 1, 4);
        }
      } else if (form.wall === 'plank') { // upright boards on a skirt of fieldstone
        for (let xx = 3, k = 0; xx < w; xx += 4, k++) { px(k % 3 ? th.wall[1] : 'rgba(255,220,190,.1)', sx + xx, top, 1, H); }
        px(th.beam, sx, top, 2, H); px(th.beam, sx + w - 2, top, 2, H);
        for (let xx = 0; xx < w; xx += 6) { px(rr() < 0.5 ? '#767c88' : '#686e7b', sx + xx, front - 5, 5, 4); px('#949aa6', sx + xx, front - 5, 4, 1); }
      } else if (form.wall === 'limewash') { // brushed lime over a painted band, standing on short piles
        for (let k = 0; k < b.w * 4; k++) px(th.wall[1], sx + 2 + Math.floor(rr() * (w - 8)), top + 2 + Math.floor(rr() * (H - 12)), 4, 1);
        px(th.trim, sx, front - 10, w, 5); px('rgba(255,255,255,.35)', sx, front - 10, w, 1);
        px('#3a2f33', sx, front - 5, w, 5); for (let xx = 1; xx < w; xx += 7) { px(th.beam, sx + xx, front - 5, 3, 5); px('rgba(255,235,200,.3)', sx + xx, front - 5, 1, 5); }
        px(th.beam, sx - 1, front - 6, w + 2, 2); px(th.beam, sx, top, 1, H - 5); px(th.beam, sx + w - 1, top, 1, H - 5);
      } else { // plaster: corner posts, a sill band and a lime-washed top edge
        px(th.beam, sx, top, 2, H); px(th.beam, sx + w - 2, top, 2, H); px(th.beam, sx, top, w, 2);
        px(th.wall[1], sx + 2, front - 5, w - 4, 3);
      }
      px('rgba(0,0,0,.3)', sx, front - 2, w, 2);
      px('rgba(0,0,0,.14)', sx + w - 3, top, 3, H); // shaded right edge
      // ---- windows (form-shaped)
      const doorX = this.sx(b.door.x), hasDoor = !b.noDoor || b.type === 'owhouse';
      if (form.wall !== 'glass') for (let xx = sx + 5; xx + 9 < sx + w; xx += 16) {
        if (hasDoor && Math.abs(xx + 4 - (doorX + 8)) < 14) continue;
        const wy = top + Math.max(5, Math.round(H * 0.3)), lit = night || form.wall === 'concrete';
        if (form.wall === 'adobe') {  // deep round-topped openings
          px(th.trim, xx + 1, wy, 6, 8); px(th.trim, xx + 2, wy - 1, 4, 1); px(lit ? th.window : '#3a2414', xx + 2, wy + 1, 4, 6);
        } else if (form.wall === 'plank') {  // a tall paper window behind upright slats
          px(th.trim, xx - 2, wy - 1, 12, 11); px(th.window, xx - 1, wy, 10, 9); px('#fff0cf', xx + 1, wy + 2, 5, 4);
          for (let k = 1; k < 10; k += 3) px(th.beam, xx - 1 + k, wy, 1, 9);
        } else if (form.wall === 'limewash') {  // a porthole in a rope ring
          const cx = xx + 4, cy = wy + 4, round = (r, c) => { for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r + r * 0.6 - dy * dy)); px(c, cx - half, cy + dy, half * 2 + 1, 1); } };
          round(5, th.beam); round(4, '#fff8e6'); round(3, night ? '#ffd98a' : th.window); px('rgba(255,255,255,.8)', cx - 2, cy - 2, 2, 1); px('rgba(255,255,255,.55)', cx - 2, cy - 1, 1, 1);
        } else if (form.wall === 'plaster' && form.roof === 'eaves') {  // shoji lattice
          px(th.trim, xx - 1, wy - 1, 10, 10); px(th.window, xx, wy, 8, 8);
          for (let k = 2; k < 8; k += 3) px(th.trim, xx + k, wy, 1, 8);
          px(th.trim, xx, wy + 4, 8, 1);
        } else {
          px(th.trim, xx - 1, wy - 1, 10, 10); px(th.window, xx, wy, 8, 8);
          px('rgba(255,255,255,.45)', xx + 1, wy + 1, 2, 3); px(th.trim, xx + 3, wy, 1, 8); px(th.trim, xx, wy + 4, 8, 1);
        }
        if (has('flowerbox')) { px(th.beam, xx - 1, wy + 9, 10, 2); for (let k = 0; k < 8; k += 2) px(k % 4 ? '#ff7fa0' : '#ffd25a', xx + k, wy + 8, 2, 1); px('#4f8a3f', xx, wy + 8, 8, 1); }
        if (lit) this.lights.push({ x: xx + 4, y: wy + 4, r: 16, c: th.window, a: night ? 0.55 : 0.2 });
      }
      // ---- door, awning
      if (hasDoor) {
        px(th.trim, doorX + 2, front - Math.min(18, H), 12, Math.min(18, H));
        px(th.door, doorX + 3, front - 17, 10, 17); px('rgba(255,255,255,.15)', doorX + 7, front - 17, 1, 17); px('#ffcf4a', doorX + 10, front - 9, 1, 2);
      }
      if (has('awning')) {  // striped cloth over the door, lit on its upper face
        const ax = (hasDoor ? doorX : sx + w / 2 - 8) - 2;
        for (let k = 0; k < 20; k += 4) { px(k % 8 ? '#f1e2c4' : '#c8553d', ax + k, front - 21, 4, 4); }
        px('rgba(0,0,0,.25)', ax, front - 17, 20, 1);
      }
      // ---- roof
      const eaves = form.roof === 'eaves', flat = form.roof === 'flat' || form.roof === 'dome';
      const low = form.roof === 'lowhip', over = eaves ? 7 : low ? 6 : 4, rx = sx - over, rw = w + over * 2;
      const ridge = flat ? roofTop : Math.round(roofTop + (roofBot - roofTop) * 0.42);
      for (let yy = roofTop; yy < roofBot; yy++) {
        const band = Math.floor((yy - roofTop) / 3);
        px(th.roof[band % 2], rx, yy, rw, 1);
        if (!flat && yy < ridge) px('rgba(0,0,0,.24)', rx, yy, rw, 1);
        if (!flat && yy >= ridge) px(`rgba(255,255,255,${(0.12 * (1 - (yy - ridge) / (roofBot - ridge))).toFixed(3)})`, rx, yy, rw, 1);
      }
      if (!flat) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        for (let yy = roofTop, r = 0; yy < roofBot; yy += 3, r++) for (let xx = (r % 2) * 4; xx < rw; xx += 8) g.fillRect(rx + xx, yy, 1, 3);
        px(th.roof[2], rx, ridge - 1, rw, 2); px('rgba(255,255,255,.35)', rx, ridge - 1, rw, 1);
        if (eaves) {  // heavy ridge with end caps and upturned eave tips
          px(th.trim, rx + 2, ridge - 2, rw - 4, 3); px(th.roof[2], rx + 2, ridge - 2, rw - 4, 1);
          px(th.trim, rx, ridge - 4, 3, 4); px(th.trim, rx + rw - 3, ridge - 4, 3, 4);
          for (const ex of [rx - 2, rx + rw]) { px(th.roof[1], ex, roofBot - 5, 2, 3); px(th.roof[2], ex, roofBot - 6, 2, 1); }
        } else { px(th.beam, rx, roofTop, 2, roofBot - roofTop); px(th.beam, rx + rw - 2, roofTop, 2, roofBot - roofTop); }
        if (low) {  // hipped ends: a slanting shaded side at each end, and stones holding the ridge down
          for (let yy = ridge, k = 0; yy < roofBot; yy++, k++) { const in_ = Math.max(0, Math.round((1 - k / (roofBot - ridge)) * 9)); px('rgba(0,0,0,.26)', rx, yy, in_ + 1, 1); px(th.roof[2], rx + in_, yy, 1, 1); px('rgba(0,0,0,.34)', rx + rw - in_ - 1, yy, in_ + 1, 1); px(th.roof[1], rx + rw - in_ - 1, yy, 1, 1); }
          for (let xx = 14; xx < rw - 14; xx += 11) { px('#7c8290', rx + xx, ridge - 3, 4, 3); px('#a2a8b4', rx + xx, ridge - 3, 3, 1); }
        }
      } else {  // flat: parapet with a lit inner lip, roof membrane patches
        px(th.trim, rx, roofTop, rw, 3); px(th.trim, rx, roofTop, 3, roofBot - roofTop); px(th.trim, rx + rw - 3, roofTop, 3, roofBot - roofTop);
        px('rgba(255,255,255,.18)', rx + 3, roofTop + 3, rw - 6, 1); px('rgba(0,0,0,.2)', rx + 3, roofTop + 3, 1, roofBot - roofTop - 3);
        for (let k = 0; k < b.w; k++) px(th.roof[2], rx + 5 + Math.floor(rr() * (rw - 14)), roofTop + 5 + Math.floor(rr() * Math.max(1, roofBot - roofTop - 10)), 5, 3);
      }
      px('rgba(0,0,0,.35)', rx, roofBot - 2, rw, 2); px(th.beam, rx, roofBot - 1, rw, 1);
      if (form.roof === 'canvas') {  // sailcloth over a ridge pole: broad stripes, a sagging fold in each, a scalloped hem
        for (let xx = 0, k = 0; xx < rw; xx += 6, k++) {
          const ww = Math.min(6, rw - xx), hem = 3 + (ww > 4 ? 1 : 0);
          px(th.roof[k % 2], rx + xx, roofTop, ww, roofBot - roofTop); px(th.roof[k % 2 ? 1 : 2], rx + xx + 1, ridge + 2, 1, roofBot - ridge - 2); px('rgba(60,30,50,.12)', rx + xx + ww - 1, roofTop, 1, roofBot - roofTop);
          px(th.roof[k % 2], rx + xx, roofBot, ww, hem - 1); px(th.roof[k % 2], rx + xx + 1, roofBot + hem - 1, Math.max(1, ww - 2), 1); px('rgba(60,30,50,.22)', rx + xx, roofBot, ww, 1);
        }
        px('rgba(50,24,60,.2)', rx, roofTop, rw, ridge - roofTop); px(th.beam, rx - 2, ridge - 1, rw + 4, 2); px('rgba(255,240,210,.5)', rx - 2, ridge - 1, rw + 4, 1);
        px('rgba(60,30,50,.16)', sx, roofBot + 4, w, 2);
      }
      if (form.roof === 'dome') {  // a lit dome: light ramp on the upper left, shade on the lower right
        const r = Math.max(5, Math.min(14, Math.floor(w * 0.28))), cx = sx + w / 2, cy = Math.round((roofTop + roofBot) / 2) + 2;
        for (let dy = -r; dy <= 0; dy++) {
          const half = Math.round(Math.sqrt(r * r - dy * dy));
          for (let dx = -half; dx < half; dx++) { const l = (-dx - dy * 1.2) / r; px(l > 0.6 ? th.roof[2] : l > -0.2 ? th.roof[0] : th.roof[1], cx + dx, cy + dy); }
        }
        px(th.trim, cx - r, cy, r * 2, 2); px(th.beam, cx - 1, cy - r - 3, 2, 3);
      }
      // ---- extras
      const ch = (x, hgt, col) => { px(col, x, roofTop - hgt + 2, 5, hgt); px('rgba(255,255,255,.2)', x, roofTop - hgt + 2, 1, hgt); px('rgba(0,0,0,.35)', x - 1, roofTop - hgt + 1, 7, 2); };
      if (has('chimney')) { ch(sx + w - 14, 9, th.beam); if (Math.random() < 0.04) this.particles.push({ x: sx + w - 12, y: roofTop - 8, vx: 0.004, vy: -0.012, c: 'rgba(220,220,220,.5)', size: 2, life: 2500, age: 0 }); }
      if (has('stack')) { ch(sx + w - 12, 20, '#5c4a44'); px('#8a3c30', sx + w - 12, roofTop - 14, 5, 2); if (Math.random() < 0.08) this.particles.push({ x: sx + w - 10, y: roofTop - 20, vx: 0.006, vy: -0.016, c: 'rgba(120,120,128,.55)', size: 3, life: 3200, age: 0 }); }
      if (has('tank')) { const tx = rx + 6; px('#6b7280', tx, roofTop - 6, 9, 9); px('#8a919c', tx, roofTop - 7, 9, 2); px('rgba(255,255,255,.25)', tx + 1, roofTop - 6, 2, 8); px('#3d434d', tx + 1, roofTop + 3, 1, 3); px('#3d434d', tx + 7, roofTop + 3, 1, 3); }
      if (has('pipes')) for (const x of [sx + 3, sx + w - 6]) { px('#59707a', x, top - 2, 2, H); px('#8fb0b5', x, top - 2, 1, H); px('#3f5058', x - 1, front - 4, 4, 2); }
      if (has('antenna')) { const ax = rx + rw - 10; px('#2b2f3a', ax, roofTop - 12, 1, 13); px('#2b2f3a', ax - 2, roofTop - 8, 5, 1); const on = Math.floor(this.t / 500) % 2; px(on ? '#ff4f6a' : '#6a1d2a', ax - 1, roofTop - 14, 3, 2); if (on) this.lights.push({ x: ax, y: roofTop - 13, r: 9, c: '#ff4f6a', a: 0.6 }); }
      if (has('neon')) { px(th.trim, sx, top, w, 1); px(th.trim, sx, front - 3, w, 1); px(th.trim, rx, roofBot - 2, rw, 1); this.lights.push({ x: sx + w / 2, y: top, r: 30, c: th.trim, a: 0.4 }); }
      if (has('crystal')) {  // a glowing shard set on the ridge
        const cx = sx + Math.round(w / 2), cy = (flat ? roofTop : ridge) - 1;
        px('#2c7f9a', cx - 2, cy - 8, 5, 9); px('#7ef0ff', cx - 1, cy - 9, 3, 9); px('#e6ffff', cx - 1, cy - 8, 1, 5);
        this.lights.push({ x: cx, y: cy - 5, r: 22, c: '#7ef0ff', a: 0.55 });
      }
      if (has('emblem')) { const ex = sx + Math.round(w / 2), ey = roofBot - 5; px(th.trim, ex - 4, ey - 4, 8, 8); px('#f3e2b6', ex - 3, ey - 3, 6, 6); px(th.roof[1], ex - 1, ey - 2, 2, 4); px(th.roof[1], ex - 2, ey - 1, 4, 2); }
      if (has('lamprail')) for (let k = 0, n = Math.max(2, Math.floor(b.w / 1.5)); k < n; k++) {  // a rail under the eave with a row of small lamps
        const lx = Math.round(sx + 5 + k * (w - 12) / (n - 1)); if (!k) px(th.beam, sx, roofBot, w, 1);
        px(th.beam, lx, roofBot, 1, 2); px('#e98a3c', lx - 1, roofBot + 2, 4, 5); px('#ffdf9c', lx, roofBot + 3, 2, 3); px(th.beam, lx - 1, roofBot + 7, 4, 1);
        this.lights.push({ x: lx + 1, y: roofBot + 4, r: 13, c: '#ffb765', a: night ? 0.7 : 0.25 });
      }
      if (has('pennants')) {  // a line of little flags from the ridge pole's end to a mast at the other
        const mx = rx + rw - 5; px(th.beam, mx, ridge - 15, 2, 15); px('#fff4e0', mx, ridge - 16, 2, 1);
        for (let k = 0, n = Math.floor((rw - 12) / 7); k < n; k++) { const q = k / n, fx = Math.round(mx - 6 - k * 7), fy = Math.round(ridge - 13 + q * 9 + Math.sin(q * Math.PI) * 3), c = ['#ff7a62', '#ffd45a', '#3fb3b8', '#fff4e0'][k % 4]; px('#6d5648', fx, fy, 7, 1); px(c, fx + 1, fy + 1, 5, 2); px(c, fx + 2, fy + 3, 3, 1); px(c, fx + 3, fy + 4, 1, 1); }
      }
      if (has('gallery')) for (let k = 0, n = Math.max(2, Math.round(b.w)); k <= n; k++) {  // posts with a slack rope, open at the door
        const gx = Math.round(sx + k * (w - 3) / n); if (hasDoor && gx > doorX - 3 && gx < doorX + 17) continue;
        px(th.beam, gx, front - 7, 3, 9); px('#fff4e0', gx, front - 7, 3, 1);
        const nx = Math.round(sx + (k + 1) * (w - 3) / n); if (k < n && !(hasDoor && nx > doorX - 3 && gx < doorX + 17)) { px('#e8cf9c', gx + 3, front - 5, 3, 1); px('#e8cf9c', gx + 5, front - 4, nx - gx - 7, 1); px('#e8cf9c', nx - 3, front - 5, 3, 1); }
      }
      if (has('lanterns')) for (const lx of [sx + 4, sx + w - 8]) {
        px('#2b1d16', lx + 1, roofBot - 1, 1, 2); px('#d6402f', lx - 1, roofBot + 1, 5, 6); px('#ff8a5c', lx, roofBot + 2, 2, 4); px('#2b1d16', lx - 1, roofBot + 7, 5, 1);
        this.lights.push({ x: lx + 1, y: roofBot + 4, r: 14, c: '#ff8a5c', a: night ? 0.75 : 0.25 });
      }
      if (b.sign || has('sign')) {
        const key = b.sign || 'sign_inn';
        px(th.beam, doorX + 15, top + 2, 9, 1); px('rgba(0,0,0,.4)', doorX + 15, top + 3, 10, 11); spr(g, key, doorX + 20, top + 15, 0.7);
      }
      const near = Math.abs(b.door.x - this.p.x) + Math.abs(b.door.y + 1 - this.p.y) < 5;
      if (b.type !== 'owhouse' && b.type !== 'ruin' && b.type !== 'tower') this.labels.push({ x: sx + w / 2, y: roofTop - 3, text: b.name, color: '#fff', size: 5.5, near: near || b.type !== 'house', faint: !near });
    }
    drawBuilding(g, b) {
      const th = W.THEMES[b.theme];
      if (th.form) return this.drawStyledBuilding(g, b, th);
      if (root.AVRoadProps?.has(b)) return this.drawRuin(g, b);
      const sx = this.sx(b.x), w = b.w * T;
      const front = this.sy(b.y + b.d), H = b.wallH;
      const roofTop = this.sy(b.y) - H - 6, roofBot = front - H + 2;
      // drop shadow
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(sx + 3, front, w, 4); g.fillRect(sx + w, front - H + 4, 4, H);
      // wall
      for (let yy = front - H; yy < front; yy++) { g.fillStyle = th.wall[(yy >> 2) % 2]; g.fillRect(sx, yy, w, 1); }
      g.fillStyle = 'rgba(0,0,0,.15)';
      if (b.theme === 'log') for (let yy = front - H; yy < front; yy += 4) g.fillRect(sx, yy, w, 1);
      if (b.theme === 'sandstone' || b.theme === 'gothic') for (let yy = front - H, r = 0; yy < front; yy += 5, r++) { g.fillRect(sx, yy, w, 1); for (let xx = (r % 2) * 6; xx < w; xx += 12) g.fillRect(sx + xx, yy, 1, 5); }
      if (b.theme === 'timber') { g.fillStyle = th.beam; g.fillRect(sx, front - H, w, 2); for (let xx = 0; xx <= w - 2; xx += 16) g.fillRect(sx + xx, front - H, 2, H); g.fillRect(sx, front - Math.round(H / 2), w, 1); }
      if (b.theme === 'marble') { g.fillStyle = 'rgba(180,170,230,.5)'; for (let xx = 4; xx < w; xx += 16) g.fillRect(sx + xx, front - H, 3, H); }
      if (b.theme === 'neon') { g.fillStyle = th.trim; g.fillRect(sx, front - H, w, 1); g.fillRect(sx, front - 2, w, 1); this.lights.push({ x: sx + w / 2, y: front - H, r: 30, c: th.trim, a: 0.35 }); }
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(sx, front - 2, w, 2);
      // windows
      const doorX = this.sx(b.door.x);
      for (let xx = sx + 5; xx + 9 < sx + w; xx += 16) {
        if (Math.abs(xx + 4 - (doorX + 8)) < 14) continue;
        const wy = front - H + 7;
        g.fillStyle = th.trim; g.fillRect(xx - 1, wy - 1, 10, 10);
        g.fillStyle = th.window; g.fillRect(xx, wy, 8, 8);
        g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(xx + 1, wy + 1, 2, 3);
        g.fillStyle = th.trim; g.fillRect(xx + 3, wy, 1, 8); g.fillRect(xx, wy + 4, 8, 1);
        if (this.darkHere() > 0.1) this.lights.push({ x: xx + 4, y: wy + 4, r: 16, c: th.window, a: 0.55 });
      }
      // door
      if (!b.noDoor || b.type === 'owhouse') {
      g.fillStyle = th.trim; g.fillRect(doorX + 2, front - Math.min(18, H), 12, Math.min(18, H));
      g.fillStyle = th.door; g.fillRect(doorX + 3, front - 17, 10, 17);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(doorX + 7, front - 17, 1, 17);
      g.fillStyle = '#ffcf4a'; g.fillRect(doorX + 10, front - 9, 1, 2);
      }
      // roof: pitched (back slope darker, ridge, sunlit front slope) or flat for desert/neon
      const rx = sx - 4, rw = w + 8;
      const flat = b.theme === 'sandstone' || b.theme === 'neon' || b.theme === 'concrete' || b.tower;
      const ridge = flat ? roofTop : Math.round(roofTop + (roofBot - roofTop) * 0.42);
      for (let yy = roofTop; yy < roofBot; yy++) {
        const band = Math.floor((yy - roofTop) / 3);
        g.fillStyle = th.roof[band % 2]; g.fillRect(rx, yy, rw, 1);
        if (!flat && yy < ridge) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(rx, yy, rw, 1); }
        if (!flat && yy >= ridge) { g.fillStyle = `rgba(255,255,255,${0.10 * (1 - (yy - ridge) / (roofBot - ridge))})`; g.fillRect(rx, yy, rw, 1); }
      }
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (let yy = roofTop, r = 0; yy < roofBot; yy += 3, r++) for (let xx = (r % 2) * 4; xx < rw; xx += 8) g.fillRect(rx + xx, yy, 1, 3);
      if (flat) {
        g.fillStyle = th.trim; g.fillRect(rx, roofTop, rw, 3); g.fillRect(rx, roofTop, 3, roofBot - roofTop); g.fillRect(rx + rw - 3, roofTop, 3, roofBot - roofTop);
        if (b.tower) { // rooftop clutter: AC units, vents, a beacon
          const rr = mulberry(b.x * 31 + b.y);
          for (let k2 = 0; k2 < Math.max(1, Math.floor(rw / 14)); k2++) { const ax = rx + 6 + Math.floor(rr() * (rw - 16)), ay = roofTop + 5 + Math.floor(rr() * Math.max(1, roofBot - roofTop - 12)); g.fillStyle = '#5a5f74'; g.fillRect(ax, ay, 7, 5); g.fillStyle = '#3a3e52'; g.fillRect(ax, ay + 5, 7, 2); g.fillStyle = '#7a7f94'; g.fillRect(ax + 2, ay + 1, 3, 2); }
          if (this.darkFor('storm') > 0.3) { g.fillStyle = Math.floor(this.t / 600) % 2 ? '#ff3d3d' : '#7a1d1d'; g.fillRect(rx + rw - 8, roofTop + 4, 2, 2); this.lights.push({ x: rx + rw - 7, y: roofTop + 5, r: 8, c: '#ff3d3d', a: 0.5 }); }
        }
      }
      else {
        g.fillStyle = th.roof[2]; g.fillRect(rx, ridge - 1, rw, 2);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(rx, ridge - 1, rw, 1);
        // gable ends
        g.fillStyle = th.beam; g.fillRect(rx, roofTop, 2, roofBot - roofTop); g.fillRect(rx + rw - 2, roofTop, 2, roofBot - roofTop);
      }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(rx, roofBot - 2, rw, 2);
      g.fillStyle = th.beam; g.fillRect(rx, roofBot - 1, rw, 1);
      if (b.type === 'inn' || b.type === 'house') { g.fillStyle = th.beam; g.fillRect(sx + w - 14, roofTop - 8, 6, 10); if (Math.random() < 0.04) this.particles.push({ x: sx + w - 11, y: roofTop - 9, vx: 0.004, vy: -0.012, c: 'rgba(220,220,220,.5)', size: 2, life: 2500, age: 0 }); }
      // sign
      if (b.sign) {
        g.fillStyle = th.beam; g.fillRect(doorX + 15, front - H + 2, 9, 1);
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(doorX + 15, front - H + 3, 10, 11);
        spr(g, b.sign, doorX + 20, front - H + 15, 0.7);
      }
      const near = Math.abs(b.door.x - this.p.x) + Math.abs(b.door.y + 1 - this.p.y) < 5;
      if (b.type !== 'owhouse' && b.type !== 'ruin' && b.type !== 'tower') this.labels.push({ x: sx + w / 2, y: roofTop - 3, text: b.name, color: '#fff', size: 5.5, near: near || b.type !== 'house', faint: !near });
    }
    /** A ruin from above: a paved floor inside walls that have lost their tops. */
    drawRuin(g, b) {
      const [c, shade, lit, green, glow] = root.AVRoadProps.STONE[b.stone], sx = this.sx(b.x), w = b.w * T, front = this.sy(b.y + b.d), back = this.sy(b.y), px = (paint, x, y, a, h) => { g.fillStyle = paint; g.fillRect(x, y, a, h); };
      px('rgba(0,0,0,.25)', sx + 3, front, w, 3); px(shade, sx + 2, back + 2, w - 4, front - back - 2); for (let y = back + 6; y < front - 4; y += 8) for (let x = sx + 5 + (y % 16 ? 4 : 0); x < sx + w - 10; x += 12) px(c, x, y, 9, 5);
      const wall = (x, y, h) => { px('#1c1822', x - 1, y - h - 1, 8, h + 2); px(c, x, y - h, 6, h); px(lit, x, y - h, 6, 2); px(shade, x + 4, y - h + 2, 2, h - 2); };
      const n = Math.floor(w / 6); for (let i = 0; i < n; i++) wall(sx + i * 6, back + 8, 9 + (i * 7 + b.x) % 5 * 4); for (let y = back + 14, i = 0; y < front - 6; y += 6, i++) { wall(sx, y, 5 + (i * 5 + b.y) % 4 * 4); wall(sx + w - 6, y, 5 + (i * 3 + b.x) % 4 * 4); }
      const doorX = this.sx(b.door.x) + 8; for (let i = 0; i < n; i++) { const x = sx + i * 6; if (Math.abs(x + 3 - doorX) > 9) wall(x, front, b.ruin === 'archive' ? 24 + (i * 5) % 3 * 5 : 4 + (i * 7 + b.y) % 4 * 3); }
      if (b.ruin === 'archive') { px('#1c1822', doorX - 8, front - 28, 16, 28); px('#0b0810', doorX - 6, front - 20, 12, 20); px(glow, doorX - 3, front - 11, 6, 11); px(lit, doorX - 10, front - 25, 20, 5); this.lights.push({ x: doorX, y: front - 8, r: 18, c: glow, a: 0.5 }); }
      for (const [x, y] of [[4, 10], [w - 9, 16], [w * 0.4, 4]]) { px(green, sx + x, back + y, 6, 4); px(green, sx + x + 1, back + y + 3, 3, 4); }
    }
    drawParticles(g) {
      for (const p of this.particles) {
        if (p.rain) { g.strokeStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 1, p.y + 4); g.stroke(); continue; }
        const a = p.twinkle ? 0.5 + 0.5 * Math.sin(p.age / 120) : Math.min(1, (p.life - p.age) / 600);
        g.globalAlpha = a; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1;
        if (p.glow) this.lights.push({ x: p.x, y: p.y, r: 6, c: p.c, a: 0.4 * a });
      }
    }
    /** Emissive ground px (circuit lines, data streams, crystal shards) shine through the night overlay.
     *  Godot: the TileSet's emission texture on an additive CanvasItem layer above CanvasModulate. */
    drawGroundGlow(g) {
      if (!this.glowTiles.length) return;
      const set = this.map.groundArtSet, pulse = 0.55 + 0.25 * Math.sin(this.t / 700);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = pulse * Math.min(1, 0.12 + this.darkHere() * 1.2);
      for (const { art, sx, top } of this.glowTiles) root.AVRender.drawGroundArt(g, art, sx, top, T, DP, set, true);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    drawLighting(g) {
      const m = this.map;
      const dark = m.kind === 'interior' ? 0.3 : this.darkHere();
      const tint = m.kind === 'interior' ? 'rgba(255,190,120,0.08)' : this.easedTint();
      const clear = m.areaKey && this.hour?.clear; // a bright hour lifts the colours before its tint. Godot: Environment adjustment brightness and saturation
      if (clear) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = clear; g.fillRect(0, 0, this.VW, this.VH); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = tint; g.fillRect(0, 0, this.VW, this.VH);
      if (dark > 0) {
        const L = this.lightG;
        L.globalCompositeOperation = 'source-over';
        L.clearRect(0, 0, this.VW, this.VH);
        L.fillStyle = m.kind === 'interior' ? `rgba(20,10,30,${dark})` : `rgba(8,6,28,${dark})`;
        L.fillRect(0, 0, this.VW, this.VH);
        L.globalCompositeOperation = 'destination-out';
        for (const l of this.lights) {
          // Godot: PointLight2D with a squashed texture for ground pools
          if (l.pool) { L.save(); L.translate(l.x, l.y); L.scale(1, 0.55); }
          const ox = l.pool ? 0 : l.x, oy = l.pool ? 0 : l.y;
          const gr = L.createRadialGradient(ox, oy, 0, ox, oy, l.r);
          gr.addColorStop(0, `rgba(0,0,0,${l.pool ? 0.85 : 1})`); gr.addColorStop(l.pool ? 0.55 : 1, l.pool ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,0)'); if (l.pool) gr.addColorStop(1, 'rgba(0,0,0,0)');
          L.fillStyle = gr; L.fillRect(ox - l.r, oy - l.r, l.r * 2, l.r * 2);
          if (l.pool) L.restore();
        }
        g.drawImage(this.lightC, 0, 0);
      }
      // additive glow
      g.globalCompositeOperation = 'lighter';
      for (const l of this.lights) {
        const r = l.r * 0.8;
        if (l.pool) { g.save(); g.translate(l.x, l.y); g.scale(1, 0.55); }
        const ox = l.pool ? 0 : l.x, oy = l.pool ? 0 : l.y;
        const gr = g.createRadialGradient(ox, oy, 0, ox, oy, r);
        gr.addColorStop(0, hexA(l.c, 0.35 * l.a)); gr.addColorStop(1, hexA(l.c, 0));
        g.fillStyle = gr; g.fillRect(ox - r, oy - r, r * 2, r * 2);
        if (l.pool) g.restore();
      }
      g.globalCompositeOperation = 'source-over';
    }
    present() {
      const c = this.ctx, W2 = this.canvas.width, H2 = this.canvas.height;
      c.imageSmoothingEnabled = false;
      c.drawImage(this.low, 0, 0, this.VW * this.scale, this.VH * this.scale);
      // tilt-shift depth of field (HD-2D): blur the top and bottom bands
      if (this.map.kind !== 'interior') {
        const d = this.dctx;
        d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, this.VW, this.VH);
        // Tilt-shift follows the Graphics preset (Sharp 0.35 … Retro 1) like the 3D view's post shader.
        const G = root.AVData && root.AVData.GRAPHICS, dofK = ((G && G.presets[this.graphicsKey()]) || { dof: 1 }).dof;
        d.filter = `blur(${(0.6 + dofK).toFixed(2)}px)`; d.drawImage(this.low, 0, 0); d.filter = 'none';
        d.globalCompositeOperation = 'destination-in';
        const gr = d.createLinearGradient(0, 0, 0, this.VH);
        const edge = 0.45 + 0.55 * dofK;
        gr.addColorStop(0, `rgba(0,0,0,${edge})`); gr.addColorStop(0.12 + 0.12 * dofK, 'rgba(0,0,0,0)'); gr.addColorStop(0.92 - 0.12 * dofK, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${0.9 * edge})`);
        d.fillStyle = gr; d.fillRect(0, 0, this.VW, this.VH);
        c.imageSmoothingEnabled = true; c.drawImage(this.dof, 0, 0, this.VW * this.scale, this.VH * this.scale); c.imageSmoothingEnabled = false;
      }
      // vignette
      const vg = c.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.35, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
      c.fillStyle = vg; c.fillRect(0, 0, W2, H2);
      // labels
      const sc = this.scale;
      for (const l of this.labels || []) {
        if (!l.near) continue;
        c.font = `800 ${Math.round(l.size * sc)}px Inter, system-ui, sans-serif`; c.textAlign = 'center';
        c.globalAlpha = l.faint ? 0.55 : 1;
        if (l.bubble) { const bw = 9 * sc; c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect ? c.roundRect(l.x * sc - bw / 2, (l.y - 8) * sc, bw, 9 * sc, 3 * sc) : c.rect(l.x * sc - bw / 2, (l.y - 8) * sc, bw, 9 * sc); c.fill(); c.fillStyle = l.color === '#fff' ? '#333' : l.color === '#c77dff' ? '#7a2fc0' : l.color === '#ff5a5a' ? '#c0202a' : '#c47a00'; c.fillText(l.text, l.x * sc, (l.y - 1.5) * sc); c.globalAlpha = 1; continue; }
        c.lineWidth = Math.max(2, sc); c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(l.text, l.x * sc, l.y * sc); c.fillStyle = l.color; c.fillText(l.text, l.x * sc, l.y * sc);
        if (l.sub) { c.font = `600 ${Math.round(4.5 * sc)}px Inter, system-ui, sans-serif`; c.strokeText(l.sub, l.x * sc, (l.y + 6) * sc); c.fillStyle = '#ddd'; c.fillText(l.sub, l.x * sc, (l.y + 6) * sc); }
        c.globalAlpha = 1;
      }
      this.labels = [];
    }

    /** Every panel, menu page and fight over the world pauses it: css `.xw.is-paused` puts the lesson's tip away. */
    pause(covered, owner = 'local') {
      this.covers ||= new Set();
      if (covered) this.covers.add(owner); else this.covers.delete(owner);
      const v = !!this.covers.size;
      this.halt(v || this.optionsOpen && !this.switchingView);
      this.paused = v;
      this.$('.xw')?.classList.toggle('is-paused', v);
      if (v) { this.keys.clear(); this.path = []; this.stick = { x: 0, y: 0 }; }
    }
    /** A landmark changed its look: 2D draws `key` every frame, 3D has to rebuild it. */
    redrawProp(o) { this.v3?.refreshObject(o); }
    removeObj(o) {
      if (this.npcs.includes(o)) { this.npcs = this.npcs.filter(n => n !== o); return; }
      this.v3?.removeObject(o);
      this.objs = this.objs.filter(x => x !== o);
      if (o.rival) { this.rivalSites = this.rivalSites.filter(site => site !== o); this.updateBattleWarning(); }
      const r = this.rowObjs.get(o.y); if (r) this.rowObjs.set(o.y, r.filter(x => x !== o));
      if (o.block && !this.objs.some(x => x.block && x.x === o.x && x.y === o.y)) this.blockObj.delete(W.key(o.x, o.y));
    }
    /** Something that comes and goes with the save (`uid`): put it on the map that is on screen, or take it off. Returns the 3D mesh it stood up, if any. */
    syncObj(uid) {
      const gone = this.o.isGone(uid); let mesh = null;
      for (const o of this.map.objs.filter(o => o.uid === uid)) { // one name can stand for several objects
        const here = this.objs.includes(o); if (gone !== here) continue;
        if (gone) { this.removeObj(o); continue; }
        this.objs.push(o); if (o.block) this.blockObj.add(W.key(o.x, o.y));
        const row = this.rowObjs.get(o.y); if (row) row.push(o); else this.rowObjs.set(o.y, [o]);
        mesh = this.v3?.addObject(o) || mesh;
      }
      if (uid === this.portal?.uid || this.map.objs.some(o => o.uid === uid && isRift(o))) this.portal = this.objs.find(isRift);
      return mesh;
    }
    sparkle(x, y, color = '#ffe08a') { if (this.v3?.active) { this.v3.sparkle(x, y, color); return; } for (let i = 0; i < 14; i++) this.particles.push({ x: x * T + 8 - this.cam.x, y: y * DP - this.cam.y, vx: (Math.random() - 0.5) * 0.08, vy: -Math.random() * 0.08, c: color, size: 1, life: 700, age: 0, glow: 1 }); }
    destroy() {
      this._dead = true; cancelAnimationFrame(this._raf);
      if (root.__AVX === this) root.__AVX = null;
      for (const canvas of [this.canvas, this.low, this.dof, this.lightC, this.$('.xmini'), this.$('.xmap-under'), ...this.mapBases.values()]) if (canvas) canvas.width = canvas.height = 0;
      this.mapBases.clear();
      if (this.v3) { this.v3.destroy(); this.v3 = null; }
      root.removeEventListener('keydown', this._kd); root.removeEventListener('keyup', this._ku);
      root.removeEventListener('blur', this._blur); root.removeEventListener('resize', this._resize);
    }
  }
  function hexA(hex, a) {
    if (hex.startsWith('rgba')) return hex.replace(/[\d.]+\)$/, `${a})`);
    const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  root.AVExplore = { Explorer };
})(window);
