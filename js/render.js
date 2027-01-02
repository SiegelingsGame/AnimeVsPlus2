/* ANIME VS+ Adventure — 2.5D (isometric pixel-art) renderer.
 * Sprites: Angais/pixel-art-atlas-1.4m (CC0), packed into assets/sprites.png by tools/build_assets.py.
 * The scene is drawn at a low internal resolution and scaled up with nearest-neighbour for crisp pixels;
 * text, bars and damage numbers are drawn on top at display resolution.
 */
(function (root) {
  'use strict';
  const META = root.AVSprites;
  const SHEET = new Image();
  let sheetReady = false;
  const readyCbs = [];
  SHEET.onload = () => { sheetReady = true; readyCbs.splice(0).forEach(f => f()); };
  window.AVSprites.load(SHEET);
  const onReady = f => (sheetReady ? f() : readyCbs.push(f));

  const verdantTiles = new Image();
  verdantTiles.src = 'assets/verdant-tilemap.png';
  const crystalfrontTiles = new Image();
  crystalfrontTiles.src = 'assets/crystalfront-dungeon.png';
  // Region sheets are built by tools/build_region_tiles.py (computed light, snapped to ramps); the *-glow sheets
  // hold only their emissive px, used by the 3D view as an emissive map. Godot: TileSet + emission texture.
  const sheetImage = src => { const image = new Image(); image.src = src; return image; };
  const shinobiTiles = sheetImage('assets/shinobi-tiles.png?v=lit1');
  const mariaTiles = sheetImage('assets/maria-tiles.png?v=lit1');
  const digitalTiles = sheetImage('assets/digital-tiles.png?v=lit1');
  const reachTiles = sheetImage('assets/reach-tiles.png?v=lit1');
  const riftTiles = sheetImage('assets/rift-tiles.png?v=lit1');
  const campaignTiles = sheetImage('assets/campaign-tiles.png?v=onepiece1');
  const groundArtSets = { crystalfront: crystalfrontTiles, shinobi: shinobiTiles, maria: mariaTiles,
    digital: digitalTiles, campaigns: campaignTiles, reach: reachTiles, rift: riftTiles };
  const glowSheets = { digital: sheetImage('assets/digital-tiles-glow.png?v=lit1'), rift: sheetImage('assets/rift-tiles-glow.png?v=lit1') };
  /** The emissive sheet of a ground set, or null when the set has none. */
  const groundGlowSheet = set => glowSheets[set] || null;
  const groundArtSheet = set => groundArtSets[set] || verdantTiles;
  function drawGroundArt(g, tile, x, y, w, h, set, glow = false) {
    const sheet = glow ? groundGlowSheet(set) : groundArtSheet(set);
    if (!sheet) return false;
    if (!tile || !sheet.naturalWidth) return false;
    const i = tile - 1;
    g.drawImage(sheet, i % 12 * 16, Math.floor(i / 12) * 16, 16, 16, x, y, w, h);
    return true;
  }

  const TW = 32, TH = 16, STEP = 5; // tile width/height and elevation step (internal px)
  const flipCache = new Map();

  function frame(key) { return META.frames[key]; }
  const LPC = () => root.AVLpc && root.AVLpc.resolve ? root.AVLpc : null;
  // Sprites drawn in code (js/custom_sprites.js): NPC variants and animated monsters.
  const CUSTOM = () => root.AVCustom || null;
  /** A custom key's canvas once it can be drawn; NPC variants fall back to their base sprite until the atlas loads. */
  function customSrc(key) { const C = CUSTOM(); if (!C || !C.has(key)) return null; return C.baseOf(key) && !C.isReady() ? null : C.source(key); }
  const atlasKey = key => (CUSTOM() && CUSTOM().baseOf(key)) || key;
  function has(key) { return !!META.frames[key] || !!(LPC() && LPC().resolve(key)) || !!(CUSTOM() && CUSTOM().has(key)); }
  /** Draw a 16x16 sprite with its bottom-centre at (x, y). */
  function sprite(ctx, key, x, y, scale = 1, opt = {}) {
    // LPC class sprites: standing frame, scaled so the character matches a 16px atlas sprite's height
    const lpcId = LPC() && LPC().resolve(key);
    if (lpcId) {
      const fr = LPC().frame(lpcId, opt.clip || 'idle', opt.flip ? 'left' : 'right', opt.progress || 0, opt.time || 0), c = LPC().canvas(fr, opt.flash);
      if (!c) return;
      const k = scale * 16 / LPC().BODY_PX, a0 = ctx.globalAlpha;
      if (opt.alpha != null) ctx.globalAlpha = a0 * opt.alpha;
      ctx.drawImage(c, Math.round(x - fr.f * k / 2), Math.round(y - fr.feet * k), Math.round(fr.f * k), Math.round(fr.f * k));
      ctx.globalAlpha = a0;
      return;
    }
    const cust = customSrc(key);
    if (!cust) key = atlasKey(key);
    const f = cust ? [0, 0] : frame(key);
    if (!f || (!cust && !sheetReady)) return;
    const s = 16 * scale;
    // custom canvases (32px creatures) are drawn at their own resolution into the same 16px footprint
    const sw = cust ? cust.width : 16;
    let src = cust || SHEET, sx = f[0], sy = f[1];
    if (opt.flip || opt.flash) {
      const ck = key + (opt.flip ? '|f' : '') + (opt.flash ? '|w' : '');
      let c = flipCache.get(ck);
      if (!c) {
        c = document.createElement('canvas'); c.width = c.height = sw;
        const g = c.getContext('2d');
        if (opt.flip) { g.translate(sw, 0); g.scale(-1, 1); }
        g.drawImage(cust || SHEET, f[0], f[1], sw, sw, 0, 0, sw, sw);
        if (opt.flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, sw, sw); }
        flipCache.set(ck, c);
      }
      src = c; sx = 0; sy = 0;
    }
    const a = ctx.globalAlpha;
    if (opt.alpha != null) ctx.globalAlpha = a * opt.alpha;
    ctx.drawImage(src, sx, sy, sw, sw, Math.round(x - s / 2), Math.round(y - s), s, s);
    ctx.globalAlpha = a;
  }

  // ---------------------------------------------------------------- RNG
  function mulberry(seed) {
    let t = seed >>> 0;
    return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ---------------------------------------------------------------- Biomes
  const BIOMES = {
    outskirts: { top: ['#5aa646', '#4f9a3c', '#67b34f', '#478c36'], side: ['#7a5533', '#5e3f25'], path: ['#d6b47a', '#c9a56a', '#e0c08a'], sky: ['#7ec8ff', '#d9f1ff'], water: '#3c8ee0', deco: ['a', 'b', 'c', 'd', 'e'], big: ['a', 'e'] },
    ember:     { top: ['#e0b469', '#d4a55a', '#ebc27a', '#c99650'], side: ['#9a5a2e', '#73401d'], path: ['#8f4a2c', '#7d3e24', '#a35634'], sky: ['#ff8a4c', '#ffd9a0'], water: '#ff5a1f', deco: ['a', 'b', 'c', 'd', 'e'], big: ['a', 'b'] },
    frost:     { top: ['#eaf6ff', '#d9ecfa', '#f6fbff', '#cfe3f3'], side: ['#7fa6c7', '#5f86a8'], path: ['#a9c6dd', '#9bb9d2', '#b7d2e7'], sky: ['#9fc8ff', '#eef6ff'], water: '#6fb6ff', deco: ['a', 'b', 'c', 'd', 'e'], big: ['a', 'd'] },
    storm:     { top: ['#4b4f63', '#43475a', '#545970', '#3c4052'], side: ['#2b2e3d', '#202230'], path: ['#7c7f92', '#6f7286', '#888ba0'], sky: ['#241a4a', '#5a3d8c'], water: '#3be8ff', deco: ['a', 'b', 'c', 'd', 'e'], big: ['a', 'c'] },
    abyss:     { top: ['#3b3348', '#342d40', '#433a52', '#2d2738'], side: ['#1f1a28', '#16121d'], path: ['#5a4d6b', '#4f435f', '#665879'], sky: ['#0b0812', '#3a1d3f'], water: '#7a2b8f', deco: ['a', 'b', 'c', 'd', 'e'], big: ['b', 'e'] },
    cave:      { top: ['#4a4038', '#41382f', '#544840', '#3a322b'], side: ['#2e2620', '#221c17'], path: ['#5f5448', '#54493e', '#6a5e52'], sky: ['#0a0806', '#2a1f18'], water: '#24476b', deco: ['a', 'b', 'c'], big: ['a'] },
    rift:      { top: ['#3d3a7a', '#35326e', '#4a468f', '#2f2c63'], side: ['#211e4d', '#18163a'], path: ['#c9b6ff', '#b8a2f5', '#dccdff'], sky: ['#120f3a', '#6b3fb0'], water: '#ffd36b', deco: ['a', 'b', 'c', 'd', 'e'], big: ['a', 'c'] },
  };
  BIOMES.meadow = { ...BIOMES.outskirts, top: ['#83b94f', '#74ac43', '#9aca62', '#68a13b'], sky: ['#80cfff', '#d8f3ff'] };
  BIOMES.coast = { ...BIOMES.outskirts, top: ['#c9c486', '#b8b878', '#dad097', '#a9ae70'], water: '#329fc7', sky: ['#7acde5', '#dbf3ef'] };
  BIOMES.highlands = { ...BIOMES.frost, top: ['#87997d', '#778b72', '#9aab8e', '#6d8268'], sky: ['#9ab9d2', '#e3eaf2'] };
  BIOMES.grove = { ...BIOMES.outskirts, top: ['#39764a', '#306b40', '#498756', '#285f38'], sky: ['#73af87', '#c8e3cd'] };
  BIOMES.marsh = { ...BIOMES.coast, top: ['#627e63', '#56735a', '#728c6d', '#4b6851'], water: '#397d85', sky: ['#729e9d', '#c5dcd2'] };
  BIOMES.volcanic = { ...BIOMES.ember, top: ['#514540', '#453b39', '#62514a', '#393333'], water: '#ec5b22', sky: ['#9b473d', '#e9aa6e'] };
  BIOMES.crypt = { ...BIOMES.abyss, top: ['#4b4b59', '#40414e', '#5a5865', '#373943'], sky: ['#342c45', '#786683'] };
  BIOMES.ruins = { ...BIOMES.cave, top: ['#77766c', '#68685f', '#8a897c', '#5e6059'], sky: ['#a39c86', '#d9cbb0'] };
  const tileCache = new Map();
  /** Pre-rendered 32x16 diamond top texture with dithered noise. */
  function topTile(biome, kind, v) {
    const k = `${biome}|${kind}|${v}`;
    if (tileCache.has(k)) return tileCache.get(k);
    const B = BIOMES[biome];
    const pal = kind === 'path' ? B.path : B.top;
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    const rnd = mulberry(hashStr(k));
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const dx = Math.abs(x + 0.5 - TW / 2) / (TW / 2), dy = Math.abs(y + 0.5 - TH / 2) / (TH / 2);
      if (dx + dy > 1) continue;
      const r = rnd();
      g.fillStyle = r < 0.62 ? pal[0] : r < 0.82 ? pal[1] : r < 0.95 ? pal[2] : (pal[3] || pal[1]);
      g.fillRect(x, y, 1, 1);
    }
    // light top-left edge, dark bottom-right edge for depth
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, 0, TW, 3);
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, TH - 3, TW, 3);
    tileCache.set(k, c);
    return c;
  }
  /** Draw an isometric block; (cx, cy) = centre of the top face. */
  function block(ctx, biome, kind, cx, cy, depth, v) {
    const B = BIOMES[biome];
    const hw = TW / 2, hh = TH / 2;
    if (depth > 0) {
      ctx.fillStyle = B.side[0];
      ctx.beginPath(); ctx.moveTo(cx - hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx, cy + hh + depth); ctx.lineTo(cx - hw, cy + depth); ctx.closePath(); ctx.fill();
      ctx.fillStyle = B.side[1];
      ctx.beginPath(); ctx.moveTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx, cy + hh + depth); ctx.lineTo(cx + hw, cy + depth); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      for (let d = 4; d < depth; d += 5) { ctx.fillRect(cx - hw + 2, cy + d, hw - 2, 1); ctx.fillRect(cx + 1, cy + d + 2, hw - 2, 1); }
    }
    ctx.drawImage(topTile(biome, kind, v), cx - hw, cy - hh);
  }

  // ---------------------------------------------------------------- Canvas helper
  /** A display canvas with a low-res backing canvas and a camera (pan + zoom).
   *  opts.need = [w, h]: the internal resolution adapts to the box's aspect so the scene fills it
   *  (wide boxes show more scenery left/right, tall boxes more sky/fog) without letterboxing. */
  function makeSurface(canvas, w, h, opts = {}) {
    const low = document.createElement('canvas'); low.width = w; low.height = h;
    const lctx = low.getContext('2d'); lctx.imageSmoothingEnabled = false;
    const ctx = canvas.getContext('2d');
    const S = { canvas, low, lctx, ctx, w, h, scale: 1, dpr: 1, cam: { x: w / 2, y: h / 2, z: 1 }, onResize: null };
    S.resize = () => {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const p = canvas.parentElement;
      const cs = p ? root.getComputedStyle(p) : null;
      const pw = p ? (p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) : 0;
      const ph = p ? (p.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) : 0;
      let cw, ch;
      if (opts.need && pw > 40 && ph > 40) {
        cw = Math.floor(pw - Math.min(pw * 0.55, S.rightInset || 0)); ch = Math.floor(ph);
        const [nw, nh] = opts.need, a = cw / ch;
        const vw = a > nw / nh ? Math.round(nh * a) : nw, vh = a > nw / nh ? nh : Math.round(nw / a);
        if (vw !== S.w || vh !== S.h) { S.w = low.width = vw; S.h = low.height = vh; lctx.imageSmoothingEnabled = false; }
      } else {
        cw = canvas.clientWidth || pw || S.w; ch = Math.round(cw * S.h / S.w);
      }
      canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      S.scale = canvas.width / S.w; S.dpr = dpr; S.cssScale = cw / S.w;
      ctx.imageSmoothingEnabled = false;
      if (S.onResize) S.onResize();
    };
    /** Visible source rectangle of the low-res canvas for the current camera. */
    S.view = () => {
      const z = Math.max(1, S.cam.z), sw = S.w / z, sh = S.h / z;
      const sx = Math.max(0, Math.min(S.w - sw, S.cam.x - sw / 2)), sy = Math.max(0, Math.min(S.h - sh, S.cam.y - sh / 2));
      return { sx, sy, sw, sh, k: canvas.width / sw };
    };
    S.present = () => {
      const v = S.v = S.view();
      ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(low, v.sx, v.sy, v.sw, v.sh, 0, 0, canvas.width, canvas.height);
    };
    const V = () => S.v || S.view();
    /** Internal (world) coords → display canvas pixels. */
    S.map = (x, y) => { const v = V(); return [(x - v.sx) * v.k, (y - v.sy) * v.k]; };
    S.toInternal = (ev) => {
      const r = canvas.getBoundingClientRect(), v = V();
      return { x: v.sx + (ev.clientX - r.left) / r.width * v.sw, y: v.sy + (ev.clientY - r.top) / r.height * v.sh };
    };
    S.text = (str, x, y, opt = {}) => {
      const v = V(), [dx, dy] = S.map(x, y), sc = Math.min(v.k, S.scale * 1.25);
      ctx.font = `${opt.weight || 800} ${Math.round((opt.size || 6) * sc)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = opt.align || 'center'; ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = Math.max(2, sc * 0.9); ctx.strokeStyle = opt.stroke || 'rgba(0,0,0,.85)';
      ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
      ctx.strokeText(str, dx, dy);
      ctx.fillStyle = opt.color || '#fff'; ctx.fillText(str, dx, dy);
      ctx.globalAlpha = 1;
    };
    S.bar = (x, y, wdt, hgt, pct, color, back = 'rgba(0,0,0,.65)') => {
      const v = V(), [dx, dy] = S.map(x, y), k = v.k;
      ctx.fillStyle = back; ctx.fillRect(Math.round(dx - 0.5 * k), Math.round(dy - 0.5 * k), Math.round((wdt + 1) * k), Math.round((hgt + 1) * k));
      ctx.fillStyle = color; ctx.fillRect(Math.round(dx), Math.round(dy), Math.round(wdt * Math.max(0, Math.min(1, pct)) * k), Math.round(hgt * k));
    };
    S.resize();
    return S;
  }

  // ---------------------------------------------------------------- Backdrop (parallax layers, cached per size)
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))))); return `rgb(${c[0]},${c[1]},${c[2]})`; };
  const DARK_SKY = ['storm', 'abyss', 'rift', 'cave'], isDark = b => DARK_SKY.indexOf(b) >= 0 || !!BIOMES[b].dark;
  /** Ridge line: mountains drawn as a jagged silhouette. */
  function ridge(g, rnd, w, base, amp, step, color) {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, base + 40);
    let y = base - rnd() * amp;
    for (let x = 0; x <= w + step; x += step) {
      y = Math.max(base - amp, Math.min(base, y + (rnd() - 0.5) * amp * 0.9));
      g.lineTo(x, Math.round(y)); if (rnd() < 0.3) g.lineTo(x + step / 2, Math.round(y - amp * 0.25 * rnd()));
    }
    g.lineTo(w, base + 400); g.lineTo(0, base + 400); g.closePath(); g.fill();
  }
  function backdrop(biome, w, h, horizon) {
    const B = BIOMES[biome];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, horizon + 30);
    sky.addColorStop(0, B.sky[0]); sky.addColorStop(1, B.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const rnd = mulberry(hashStr(biome + 'back' + w));
    // sun / moon glow
    const sx = w * 0.72, sy = horizon * 0.45;
    const glow = g.createRadialGradient(sx, sy, 2, sx, sy, horizon * 0.8);
    glow.addColorStop(0, isDark(biome) ? 'rgba(220,200,255,.55)' : 'rgba(255,250,220,.85)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.fillStyle = isDark(biome) ? '#f4ecff' : '#fffbe6'; g.beginPath(); g.arc(sx, sy, 7, 0, Math.PI * 2); g.fill();
    if (isDark(biome)) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; g.fillRect(Math.round(rnd() * w), Math.round(rnd() * horizon), 1, 1); }
    // three mountain layers, far → near; far layers blurred for depth of field
    const far = B.side[1], mid = B.side[0], near = B.top[3] || B.top[1];
    const layers = [[horizon - 6, 46, 14, shade(B.sky[1], -0.25), 2.2], [horizon + 4, 34, 10, shade(mid, 0.15), 1.4], [horizon + 14, 22, 7, shade(near, -0.35), 0.6]];
    for (const [base, amp, step, color, blur] of B.inside ? [] : layers) {
      const l = document.createElement('canvas'); l.width = w; l.height = h;
      const lg = l.getContext('2d'); ridge(lg, rnd, w, base, amp, step, color);
      // atmospheric haze on each layer
      const haze = lg.createLinearGradient(0, base - amp, 0, base + 30); haze.addColorStop(0, 'rgba(255,255,255,0)'); haze.addColorStop(1, `rgba(${isDark(biome) ? '40,30,70' : '230,240,255'},.35)`);
      lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = haze; lg.fillRect(0, 0, w, h);
      if ('filter' in g) { g.filter = `blur(${blur}px)`; g.drawImage(l, 0, 0); g.filter = 'none'; } else g.drawImage(l, 0, 0);
    }
    // valley fog below the island
    const fog = g.createLinearGradient(0, horizon + 10, 0, h);
    fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(0.35, shade(B.sky[1], isDark(biome) ? -0.4 : -0.05)); fog.addColorStop(1, shade(B.sky[0], -0.55));
    g.fillStyle = fog; g.fillRect(0, horizon + 10, w, h);
    return c;
  }
  const PARTICLES = { outskirts: ['#cfe8a0', 'leaf'], ember: ['#ffb35a', 'ember'], frost: ['#ffffff', 'snow'], storm: ['#7af0ff', 'spark'], abyss: ['#c08aff', 'spark'], cave: ['#e8d7a8', 'dust'], rift: ['#ffe58a', 'spark'] };

  // ======================================================================
  //  Battle scene — a floating 2.5D diorama with a cinematic camera
  // ======================================================================
  const decoKey = (b, k) => (b === 'cave' || b === 'ruins' ? { a: 'o_boulder', b: 'o_crystal', c: 'o_rubble', d: 'o_pillar', e: 'o_rubble' }[k] : `map_${({ grove: 'outskirts', marsh: 'outskirts', volcanic: 'ember', crypt: 'abyss' }[b] || b)}_${k}`);
  const MELEE = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  const BGRID = 11, CLIFF = 44;
  // Staggered formations (grid coords may be fractional): leader in the middle, one behind, one in front.
  const PARTY_SLOTS = [[1.75, 8.75], [0.5, 5.5], [5, 9], [0.5, 9.5]]; // fourth: a trait's temporary copy
  const ENEMY_SLOTS = [[8.75, 1.75], [5.5, 0.5], [9, 5]];
  const NEED = [430, 262]; // internal px the arena needs; extra space becomes scenery
  const SND = { basic: 'swing', special: 'swing', ultimate: 'swing', block: 'block', blitz: 'blitz', resolve: 'resolve', focus: 'focus', summon: 'summon' };
  const sfx = (n, d) => root.AVAudio && root.AVAudio.sfx(n, d);
  const ATTACK_NAME_MS = 1000;
  // Floating stat-change numbers ('stat' events): ▲ gains in the stat's colour, ▼ losses in a curse purple.
  const STAT_POP = { atk: { label: 'ATK', up: '#ff9f43' }, def: { label: 'DEF', up: '#5ab8ff' }, spd: { label: 'SPD', up: '#7affe0' }, ap: { label: 'AP', up: '#ffd36b' } };
  function statPop(e) {
    const S = STAT_POP[e.stat] || { label: String(e.stat).toUpperCase(), up: '#ffffff' };
    const up = e.amount > 0;
    return { text: `${up ? '▲' : '▼'} ${Math.abs(e.amount).toLocaleString('en-US')} ${S.label}`, color: up ? S.up : '#c08cff' };
  }
  function attackNameHold(a) {
    return a.name && (['basic', 'special', 'ultimate'].includes(a.type) || (a.type === 'summon' && a.side === 'enemy')) ? ATTACK_NAME_MS : 0;
  }
  const battleVitals = B => new Map(B.units.map(u => [u.uid, {
    hp: u.hp, maxHp: u.maxHp, dead: u.dead, barrier: u.barrier, shield: u.shield, parry: u.parry,
  }]));
  const shownVitals = (scene, unit, now) => (now < scene.revealAt && scene.beforeImpact?.get(unit.uid)) || unit;
  function updateHoveredUnit(scene, uid, source) {
    const input = scene.hoverInput || (scene.hoverInput = {});
    input[source] = uid;
    const next = input.card || input.arena || null;
    scene.hoverUid = next;
  }
  const DEFENSE_COLOR = { barrier: '#69ddff', shield: '#ffc06c', parry: '#e1a1ff', siphon: '#ff4f7a' };
  const SHIELD_PROFILE = [[-0.55, 0.52], [0, 0.64], [0.55, 0.52], [0.48, -0.15], [0.29, -0.44], [0, -0.62], [-0.29, -0.44], [-0.48, -0.15]];
  const BARRIER_SHELL = [[0, -21], [8, -18], [11, -10], [8, -2], [0, 2], [-8, -2], [-11, -10], [-8, -18]];
  const BARRIER_BELT = [[0, -15], [6, -14], [8, -10], [6, -6], [0, -4], [-6, -6], [-8, -10], [-6, -14]];

  // 2D fallback of js/defense_fx.js: same four auras drawn in sprite pixels (a fighter is 16 px tall).
  function drawDefense(g, x, y, scale, time, side, protection, siphon) {
    if (protection.dead || (!protection.barrier && !protection.shield && !protection.parry && !(siphon > 0))) return;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    const forward = side === 'party' ? 1 : -1;
    // Same nesting as js/defense_fx.js: barrier shell innermost, shield just outside it on the
    // enemy side, parry ring outside both, siphon sigil widest on the ground.
    const hasB = protection.barrier > 0, hasS = protection.shield > 0;
    const parryR = hasB ? 14 : hasS ? 12 : 10, sigilR = hasB || hasS ? 13 : 10;
    if (siphon > 0) {
      // drain sigil + motes spiralling inward and up into the fighter
      g.fillStyle = g.strokeStyle = DEFENSE_COLOR.siphon;
      g.lineWidth = 0.8;
      g.globalAlpha = 0.6;
      g.setLineDash([2.5, 2]); g.lineDashOffset = -time / 60;
      g.beginPath(); g.ellipse(0, 0, sigilR, 3, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      for (let i = 0; i < 10; i++) {
        const ph = (time / 1500 + i / 10) % 1, ang = i * 2.399 + ph * 4.2, r = (hasB ? 10 : 0.5) + (1 - ph) * (sigilR + 1 - (hasB ? 10 : 0.5));
        g.globalAlpha = Math.sin(Math.PI * ph);
        g.fillRect(Math.round(Math.cos(ang) * r), Math.round(-ph * 9 + Math.sin(ang) * r * 0.3), 1, 1);
      }
    }
    if (protection.parry > 0) {
      // crescent blades orbiting at chest height, one per charge (up to 3)
      g.strokeStyle = DEFENSE_COLOR.parry;
      g.lineWidth = 1;
      for (let i = 0; i < Math.min(3, protection.parry); i++) {
        const a0 = -time / 380 + i * 2.1, tilt = [0, -1.5, 1.5][i];
        for (let k = 0; k < 6; k++) {
          const a = a0 + k * 0.3;
          g.globalAlpha = (k + 1) / 6;
          g.strokeStyle = k === 5 ? '#ffffff' : DEFENSE_COLOR.parry;
          const tl = hasB ? tilt * 0.25 : tilt; // flatten into a ring around the bubble
          g.beginPath(); g.moveTo(Math.cos(a) * parryR, -9 + tl + Math.sin(a) * 3); g.lineTo(Math.cos(a + 0.3) * parryR, -9 + tl + Math.sin(a + 0.3) * 3); g.stroke();
        }
      }
    }
    if (protection.barrier > 0) {
      // mesh sphere: outer shell, inner belt and the struts between them
      g.strokeStyle = g.fillStyle = DEFENSE_COLOR.barrier;
      g.lineWidth = 0.6;
      g.beginPath(); BARRIER_SHELL.forEach(([sx, sy]) => g.lineTo(sx, sy)); g.closePath();
      g.globalAlpha = 0.12; g.fill();
      if (siphon > 0) { g.fillStyle = DEFENSE_COLOR.siphon; g.globalAlpha = 0.12 + 0.05 * Math.sin(time / 350); g.fill(); g.fillStyle = DEFENSE_COLOR.barrier; }
      g.globalAlpha = 0.62; g.stroke();
      g.beginPath(); BARRIER_BELT.forEach(([bx, by]) => g.lineTo(bx, by)); g.closePath();
      BARRIER_SHELL.forEach(([sx, sy], i) => {
        g.moveTo(sx, sy); g.lineTo(...BARRIER_BELT[i]);
        g.moveTo(sx, sy); g.lineTo(...BARRIER_BELT[(i + 1) % BARRIER_BELT.length]);
      });
      g.stroke();
    }
    if (protection.shield > 0) {
      // mesh shield wrapped round the enemy side: outside the barrier shell when both are up
      const off = hasB ? 11 : 8;
      g.strokeStyle = g.fillStyle = DEFENSE_COLOR.shield;
      g.lineWidth = 1;
      g.beginPath();
      for (const [sx, sy] of SHIELD_PROFILE) g.lineTo(forward * (off + sx * 5 + (0.3 - sx * sx) * 4 + sy * 1.7), -8.5 - sy * 11);
      g.closePath();
      g.globalAlpha = 0.35; g.fill();
      g.globalAlpha = 0.95; g.stroke();
    }
    g.restore();
  }

  // Godot: suspend the arena node until the last covering layer leaves.
  function pauseArena(scene, covered, owner) {
    if (scene._dead) return;
    const covers = scene.covers ||= new Set();
    const wasCovered = covers.size > 0;
    if (covered) covers.add(owner); else covers.delete(owner);
    if (wasCovered === !!covers.size) return;
    cancelAnimationFrame(scene._raf);
    if (!covers.size && scene.started) {
      scene.last = performance.now();
      scene._raf = requestAnimationFrame(() => scene.loop());
    }
  }

  class BattleScene {
    /** opts: { biome, spriteFor(unit) -> key, onPick(uid) } */
    constructor(canvas, B, opts) {
      this.B = B; this.o = opts; this.stage = opts.place || null; // an expansion area's battle place (js/battle_places.js)
      this.biome = this.stage ? root.AVBattlePlaces.biome(this.stage) : BIOMES[opts.biome] ? opts.biome : 'outskirts';
      this.S = makeSurface(canvas, NEED[0], NEED[1], { need: NEED });
      this.fx = []; this.pops = []; this.callouts = []; this.motion = new Map(); this.parts = [];
      this.speed = 1; this.busyUntil = 0;
      this.vitals = battleVitals(B);
      this.targetable = new Set();
      this.t0 = performance.now(); this.last = this.t0;
      this.cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, until: 0, shake: 0 };
      const rnd = mulberry(hashStr(this.biome + 'arena'));
      const occupied = new Set([...PARTY_SLOTS, ...ENEMY_SLOTS].flatMap(([x, y]) => [[Math.floor(x), Math.floor(y)], [Math.ceil(x), Math.ceil(y)], [Math.round(x), Math.round(y)]]).map(([x, y]) => x + ',' + y));
      this.floor = [];
      for (let y = 0; y < BGRID; y++) for (let x = 0; x < BGRID; x++) {
        const back = (x === 0 || y === 0) && !occupied.has(x + ',' + y), back2 = (x === 1 || y === 1) && !occupied.has(x + ',' + y);
        const h = back ? 1 + Math.floor(rnd() * 3) : back2 && rnd() < 0.35 ? 1 : 0;
        const diag = Math.abs(x - y) <= 1 || (Math.abs(x + y - 11) <= 1 && rnd() < 0.5);
        this.floor.push({ x, y, h, v: Math.floor(rnd() * 3), path: !back && diag && rnd() < 0.65 });
      }
      this.floor.sort((a, b) => (a.x + a.y) - (b.x + b.y));
      this.heights = new Map(this.floor.map(f => [f.x + ',' + f.y, f.h]));
      this.deco = [];
      const BB = BIOMES[this.biome];
      const own = this.stage && root.AVBattlePlaces.deco(this.stage);
      const pickDeco = () => { if (own) return own[Math.floor(rnd() * own.length)]; const k = BB.deco[Math.floor(rnd() * BB.deco.length)]; return { key: decoKey(this.biome, k), big: BB.big.includes(k) }; };
      for (let i = 0; i < BGRID; i++) {
        if (rnd() < 0.75 && !occupied.has(`${i},0`) && !occupied.has(`${i},1`)) this.deco.push({ x: i, y: 0, ...pickDeco() });
        if (i > 0 && rnd() < 0.7 && !occupied.has(`0,${i}`) && !occupied.has(`1,${i}`)) this.deco.push({ x: 0, y: i, ...pickDeco() });
        if (i > 1 && i < BGRID - 2 && rnd() < 0.18 && !occupied.has(`1,${i}`)) this.deco.push({ x: 1, y: i, ...pickDeco() });
        if (i > 1 && i < BGRID - 2 && rnd() < 0.18 && !occupied.has(`${i},1`)) this.deco.push({ x: i, y: 1, ...pickDeco() });
      }
      // side props on the right/left flanks of the island (not in front of fighters)
      for (const [x, y] of [[BGRID - 1, 0], [0, BGRID - 1], [BGRID - 2, 0], [0, BGRID - 2]]) if (rnd() < 0.8) this.deco.push({ x, y, ...pickDeco() });
      this.S.onResize = () => this.layout();
      this.layout();
      this._dead = false;
      this._click = e => { const u = this.pick(this.S.toInternal(e)); if (u && this.o.onPick) this.o.onPick(u); };
      this._move = e => { const u = this.pick(this.S.toInternal(e)); this.hoverUnit(u); canvas.style.cursor = u ? 'pointer' : 'default'; };
      this._leave = () => this.hoverUnit(null);
      this._resize = () => { this.S.resize(); this.o.onResize?.(); };
      canvas.addEventListener('click', this._click);
      canvas.addEventListener('mousemove', this._move);
      canvas.addEventListener('mouseleave', this._leave);
      root.addEventListener('resize', this._resize);
      if (root.ResizeObserver && canvas.parentElement) { this._ro = new ResizeObserver(this._resize); this._ro.observe(canvas.parentElement); }
      onReady(() => { this.started = true; this.loop(); });
    }
    get W() { return this.S.w; }
    get H() { return this.S.h; }
    /** Re-centre the island when the internal size changes. */
    layout() {
      const W = this.S.w, H = this.S.h;
      const islandH = (BGRID - 1) * TH + TH + CLIFF;
      this.ox = Math.round(W / 2);
      // Keep the island in the open strip above the portrait cards while retaining scenery beneath.
      // A rotation can deliver the old rail insets for one resize. Keep the sky above the island.
      const lift = Math.min(Math.max(0, (H - islandH) / 2), (this.cardInset || 0) / (2 * this.S.cssScale * this.baseZoom()));
      this.oy = Math.round(H / 2 - islandH / 2 + 22 - lift);
      this.horizon = this.oy + 18;
      this.back = backdrop(this.biome, W, H, this.horizon);
      this.landback = this.makeLandscape();
      this.place();
      // Rest the camera on the fighters (not the box centre) so they stay in the middle of the view.
      const ys = [...this.pos.values()].map(p => p.y);
      this.homeY = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 - 20 + lift : H / 2;
      this.cam.x = this.cam.tx = W / 2; this.cam.y = this.cam.ty = this.homeY; this.cam.z = this.cam.tz = this.baseZoom();
    }
    /** Narrow (portrait) boxes zoom in a little so fighters stay big. */
    baseZoom() { const a = this.S.w / this.S.h; return a < 0.95 ? 1.32 : a < 1.25 ? 1.15 : 1; }
    iso(x, y, h = 0) { return { x: this.ox + (x - y) * TW / 2, y: this.oy + (x + y) * TH / 2 - h * STEP }; }
    place() {
      this.pos = new Map();
      const party = this.B.units.filter(u => u.side === 'party');
      const foes = this.B.units.filter(u => u.side === 'enemy');
      party.forEach((u, i) => { const [x, y] = PARTY_SLOTS[i % PARTY_SLOTS.length]; this.pos.set(u.uid, this.iso(x, y)); });
      foes.forEach((u, i) => { const [x, y] = ENEMY_SLOTS[i % 3]; this.pos.set(u.uid, this.iso(x, y)); });
    }
    scaleOf(u) { return (u.isBoss ? 4 : 3) * (root.AVCustom?.bulkOf(this.o.spriteFor(u)) || 1); }
    pick(p) {
      let best = null, bd = Infinity;
      for (const u of this.B.units) {
        if (u.dead) continue;
        const s = this.pos.get(u.uid); const sc = this.scaleOf(u);
        const top = s.y - 16 * sc, l = s.x - 8 * sc, r = s.x + 8 * sc;
        if (p.x >= l && p.x <= r && p.y >= top && p.y <= s.y + 4) { const d = Math.abs(p.x - s.x); if (d < bd) { bd = d; best = u.uid; } }
      }
      return best;
    }
    /** Point the camera at a spot for a while (attack close-ups). */
    focusCam(a, b, zoom, ms, start = performance.now()) {
      const mx = b ? (a.x + b.x) / 2 : a.x, my = (b ? (a.y + b.y) / 2 : a.y) - 18;
      this.cam.next = { start, tx: mx, ty: my, tz: this.baseZoom() * zoom, until: start + ms };
    }
    setSpeed(speed) { this.speed = speed || 1; }
    remainingActionMs() { return Math.max(0, this.busyUntil - performance.now()); }
    /** Pull anims + events from the battle and schedule them (with sound). */
    consume() {
      const B = this.B;
      const now = performance.now();
      if (B.units.length !== this.pos.size) this.place();
      let impactAt = now;
      let announced = false;
      const outcomes = new Map();
      for (const e of B.events) {
        if (!outcomes.has(e.uid)) outcomes.set(e.uid, new Set());
        outcomes.get(e.uid).add(e.kind);
      }
      for (const a of B.anims.splice(0)) {
        const actor = this.pos.get(a.actor), tgt = a.target ? this.pos.get(a.target) : null;
        const hold = attackNameHold(a), start = now + hold;
        announced ||= !!hold;
        const cue = a.name === 'Substitution' ? impactAt : now;
        if (a.name && a.type !== 'ko') this.callouts.push({ uid: a.actor, text: a.arm ? `🦾 ${a.name}` : a.name, trait: a.type === 'trait', t0: cue + (a.type === 'trait' ? 260 : 0) + (a.delay || 0), dur: a.type === 'trait' ? 1300 : hold || 1050 });
        if (a.type === 'trait') {
          this.fx.push({ kind: 'aura', color: '#c48bff', at: actor, t0: cue + 180 + (a.delay || 0), dur: 900 });
          this.fx.push({ kind: 'rise', key: 'fx_star', at: actor, t0: cue + 180 + (a.delay || 0), dur: 850, scale: 1.5 });
          this.busyUntil = Math.max(this.busyUntil, cue + 1350 + (a.delay || 0));
        } else if (['basic', 'special', 'ultimate'].includes(a.type) && tgt) {
          const actorUnit = B.units.find(u => u.uid === a.actor);
          // the weapon decides how this attack is played (see js/attack_styles.js)
          const style = root.AVAttackStyle && actorUnit ? root.AVAttackStyle.of(this.o.spriteFor(actorUnit), a.comboElements ? a.comboElements[0] : a.element, a.type, actorUnit.cls) : null;
          const melee = style ? style.melee : (a.comboElements ? a.comboElements.every(element => MELEE.includes(element)) : MELEE.includes(a.element));
          const spd = Math.max(10, Math.min(100, actorUnit?.spd || 50));
          const pace = Math.max(0.9, Math.min(1.28, 1.28 - (spd - 10) * 0.004));
          const dur = Math.round(({ basic: 960, special: 1170, ultimate: 1450 })[a.type] * pace / Math.sqrt(this.speed));
          const result = outcomes.get(a.target) || new Set();
          const miss = result.has('miss'), defended = ['immune', 'barrier', 'shield', 'repel'].some(k => result.has(k)), resisted = result.has('resist');
          this.motion.set(a.actor, { kind: melee ? 'dash' : 'cast', t0: start, dur, to: tgt, style });
          const hit = start + (melee ? dur * 0.7 : dur * 0.86);
          impactAt = Math.max(impactAt, hit);
          const visualElements = a.comboElements || [a.element];
          visualElements.forEach((element, i) => {
            if (element !== 'GUN') this.fx.push({ kind: 'burst', key: `fx_${element}`, at: actor, t0: start - 130 + i * 120, dur: 260, scale: 0.65 });
            if (!MELEE.includes(element)) this.fx.push({ kind: 'proj', key: `fx_${element}`, from: actor, to: tgt, t0: start + dur * 0.18 + i * 120, dur: dur * 0.68 - i * 20, scale: element === 'GUN' ? 0.5 : a.type === 'ultimate' ? 2 : 1.5 });
            if (element === 'GUN') this.fx.push({ kind: 'burst', key: 'muzzle_GUN', at: actor, t0: start + dur * 0.18 + i * 120, dur: 210, scale: 1.1 });
            if (!miss && !defended) this.fx.push({ kind: 'burst', key: `fx_${element}`, at: tgt, t0: hit + i * 100, dur: 550, scale: resisted ? 1.2 : a.type === 'ultimate' ? 3 : a.type === 'special' ? 2.2 : 1.6 });
          });
          if (defended || B.units.find(u => u.uid === a.target)?.blocking) this.fx.push({ kind: 'hold', key: 'fx_shield', at: tgt, t0: hit - 60, dur: 650, scale: 2 });
          if (a.type === 'ultimate' && !miss && !defended) { this.fx.push({ kind: 'flash', t0: hit, dur: 160 }); this.fx.push({ kind: 'ring', at: tgt, t0: hit, dur: 500, color: ELEMENT_COLOR(a.element) }); }
          this.motion.set(a.target, { kind: miss ? 'dodge' : defended || B.units.find(u => u.uid === a.target)?.blocking ? 'guard' : resisted ? 'resist' : 'hit', t0: hit - (miss ? 100 : 0), dur: 480 });
          const hp = B.units.find(u => u.uid === a.target)?.maxHp;
          if (cameraHit(B, a.target, hp) && now >= (this.nextCameraHit || 0)) {
            this.nextCameraHit = hit + 6500;
            this.focusCam(actor, tgt, 1.22, dur + 300, start);
          }
          this.busyUntil = Math.max(this.busyUntil, hit + 800);
          if (a.type !== 'basic' && !miss && !defended && !resisted) this.cam.shakeAt = hit;
          sfx((style && style.sfx) || (melee ? 'swing' : a.element === 'GUN' ? 'gun' : a.element === 'RANGED' ? 'arrow' : 'cast'), hold + (melee ? 0 : dur * 0.18));
        } else if (a.type === 'enhancer') {
          const self = a.side !== 'enemy';
          const at = tgt || actor;
          this.motion.set(a.actor, { kind: 'cast', t0: now, dur: 380, to: at });
          this.fx.push({ kind: 'rise', key: self ? 'fx_buff' : 'fx_dizzy', at, t0: now + 200, dur: 700, scale: 1.5 });
          if (!self) this.motion.set(a.target, { kind: 'hit', t0: now + 250, dur: 220 });
          impactAt = Math.max(impactAt, now + 250);
          sfx(self ? 'enhance' : 'debuff');
        } else if (a.type === 'summon') {
          this.fx.push({ kind: 'aura', color: '#c48bff', at: actor, t0: now, dur: 600 });
          this.fx.push({ kind: 'rise', key: 'fx_star', at: actor, t0: now, dur: 600, scale: 1.6 });
          if (tgt && a.side === 'enemy') {
            const hit = start + 450; impactAt = Math.max(impactAt, hit);
            this.fx.push({ kind: 'proj', key: `fx_${a.element || 'ENERGY'}`, from: actor, to: tgt, t0: start + 150, dur: 300, scale: 1.8 });
            this.fx.push({ kind: 'burst', key: `fx_${a.element || 'ENERGY'}`, at: tgt, t0: hit, dur: 420, scale: 2 });
            this.motion.set(a.target, { kind: 'hit', t0: hit, dur: 240 });
            this.busyUntil = Math.max(this.busyUntil, hit + 650);
          } else if (tgt) this.fx.push({ kind: 'hold', key: 'fx_shield', at: tgt, t0: now + 200, dur: 700, scale: 1.8 });
          sfx('summon');
        } else if (a.type === 'block') {
          this.motion.set(a.actor, { kind: 'guard', t0: now, dur: 850 });
          this.fx.push({ kind: 'hold', key: 'fx_shield', at: actor, t0: now, dur: 900, scale: 2 }); sfx('block');
        } else if (a.type === 'blitz') {
          this.motion.set(a.actor, { kind: 'shake', t0: now, dur: 400 });
          this.fx.push({ kind: 'burst', key: 'fx_RECKLESS', at: actor, t0: now, dur: 500, scale: 2.2 }); sfx('blitz');
        } else if (a.type === 'resolve') {
          this.fx.push({ kind: 'aura', color: '#ffd36b', at: actor, t0: now, dur: 900 });
          this.fx.push({ kind: 'pillar', color: '#ffd36b', at: actor, t0: now, dur: 900 });
          this.fx.push({ kind: 'rise', key: 'fx_star', at: actor, t0: now, dur: 800, scale: 2 });
          sfx('resolve');
        } else if (a.type === 'focus') {
          this.fx.push({ kind: 'aura', color: a.blitz ? '#ff8f5a' : '#3be8ff', at: actor, t0: now, dur: 700 }); sfx('focus');
        } else if (a.type === 'ko') {
          this.motion.set(a.actor, { kind: 'ko', t0: impactAt, dur: 500 });
          this.fx.push({ kind: 'rise', key: 'ui_skull', at: actor, t0: impactAt, dur: 900, scale: 1.5 });
          sfx('ko', impactAt - now + 120);
        }
      }
      const stack = new Map();
      let snd = null;
      for (const e of B.events.splice(0)) {
        const p = this.pos.get(e.uid); if (!p) continue;
        const n = stack.get(e.uid) || 0; stack.set(e.uid, n + 1);
        if (e.kind === 'stat') {
          const sp = statPop(e), su = this.B.units.find(x => x.uid === e.uid);
          this.pops.push({ x: p.x + (n % 2 ? 8 : -6), y: p.y - 16 * this.scaleOf(su) - 4 - n * 7, text: sp.text, color: sp.color, size: 7, t0: impactAt + n * 90, dur: 1300 });
          continue;
        }
        const heal = e.kind === 'heal';
        // Poison / Rot stacks (no direct damage): show what was added to the stack, in the element's colour
        const stackKind = e.kind === 'poison' || e.kind === 'rot';
        const label = e.kind === 'maxhp' ? `-${e.amount.toLocaleString('en-US')} MAX HP` : stackKind ? `+${e.amount.toLocaleString('en-US')} ${e.kind.toUpperCase()}` : e.amount === 0 ? ({ miss: 'DODGE', barrier: 'NULLIFIED', shield: 'ABSORBED', immune: 'IMMUNE', repel: 'REPEL', resist: 'RESIST', learn: 'NOTED', armLearned: 'LEARNED!', ultReady: 'ULT READY!' }[e.kind] || '0') : `${heal ? '+' : '-'}${e.amount.toLocaleString('en-US')}`;
        const color = e.kind === 'maxhp' ? '#b8a25a' : stackKind ? (e.kind === 'poison' ? '#7bd148' : '#b8a25a') : heal ? '#5cf08f' : ['crit', 'ultReady'].includes(e.kind) ? '#ffcf4a' : e.amount === 0 ? '#ddd' : e.kind === 'dmg' ? '#ff6b6b' : '#ffa36b';
        const u = this.B.units.find(x => x.uid === e.uid);
        this.pops.push({ x: p.x + (n % 2 ? 8 : -6), y: p.y - 16 * this.scaleOf(u) - 4 - n * 7, text: label, color, size: e.kind === 'crit' ? 11 : 8, t0: impactAt + n * 90, dur: 1100 });
        if (String(e.kind).includes('bleed')) {
          this.pops.push({ x: p.x + 8, y: p.y - 16 * this.scaleOf(u) - 12, text: 'BLEED', color: '#ff4565', size: 9, t0: impactAt + n * 90, dur: 1000 });
          this.fx.push({ kind: 'burst', key: 'fx_BLEED', at: p, t0: impactAt, dur: 650, scale: 1.5 });
        }
        const s = heal ? 'heal' : e.kind === 'crit' ? 'crit' : e.kind === 'miss' ? 'miss' : ['barrier', 'shield', 'immune', 'repel', 'resist'].includes(e.kind) ? 'barrier' : e.amount > 0 ? 'hit' : null;
        if (s && (!snd || s === 'crit')) snd = s;
        if (e.kind === 'crit') this.cam.shakeAt = impactAt;
      }
      if (snd) sfx(snd, impactAt - now);
      if (announced) { this.beforeImpact = this.vitals; this.revealAt = impactAt; }
      this.vitals = battleVitals(B);
      return announced ? impactAt : null;
    }
    setTargets(uids) { this.targetable = new Set(uids); }
    hoverUnit(uid, source = 'arena') { updateHoveredUnit(this, uid, source); }
    setInsets(ins) {
      this.insets = ins;
      // The full-screen 2D fallback otherwise places enemies behind the landscape action rail.
      const right = Math.max(0, Math.round(ins.right || 0));
      const cards = right ? 0 : Math.max(0, Math.round(ins.bottom - ins.top));
      if (right === (this.S.rightInset || 0) && cards === (this.cardInset || 0)) return;
      this.cardInset = cards;
      this.S.rightInset = right;
      this.S.resize();
    }
    inspectUnit(uid) { this.inspectUid = uid && this.pos.has(uid) ? uid : null; this.inspectAt = performance.now(); }
    pause(covered, owner) { pauseArena(this, covered, owner); }
    loop() {
      if (this._dead || this.covers?.size) return;
      const now = performance.now();
      this.update(now, Math.min(0.05, (now - this.last) / 1000)); this.last = now;
      this.draw(now);
      this.o.onFrame?.(true);
      this._raf = requestAnimationFrame(() => this.loop());
    }
    update(now, dt) {
      const c = this.cam;
      if (c.next && now >= c.next.start) { Object.assign(c, c.next); c.next = null; }
      if (now > c.until) {
        c.tx = this.S.w / 2;
        c.ty = this.homeY;
        c.tz = this.baseZoom();
      }
      if (this.inspectUid && now > c.until) {
        const p = this.pos.get(this.inspectUid);
        const phase = Math.floor((now - this.inspectAt) / 5000) % 3;
        c.tz = this.baseZoom() * [1.38, 1.12, 1.25][phase];
        c.tx = p.x - (this.insets?.left || 0) / (2 * c.tz);
        c.ty = p.y - 20;
      }
      const k = Math.min(1, dt * 3.2);
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.z += (c.tz - c.z) * k;
      let sx = 0, sy = 0;
      if (c.shakeAt && now >= c.shakeAt && now < c.shakeAt + 260) { const a = 2.5 * (1 - (now - c.shakeAt) / 260); sx = (Math.random() - 0.5) * a * 2; sy = (Math.random() - 0.5) * a * 2; }
      const sway = Math.sin((now - this.t0) / 2600) * 1.5;
      this.S.cam.x = c.x + sx + sway; this.S.cam.y = c.y + sy; this.S.cam.z = c.z;
      // drifting particles (leaves, embers, snow, sparks)
      const [col, kind] = PARTICLES[this.biome] || BIOMES[this.biome].motes || PARTICLES.outskirts;
      if (this.parts.length < 28 && Math.random() < dt * 14) this.parts.push({ x: Math.random() * this.S.w, y: kind === 'ember' ? this.S.h : -4, vx: (Math.random() - 0.3) * 10, vy: kind === 'ember' ? -(8 + Math.random() * 10) : 6 + Math.random() * 10, ph: Math.random() * 6, col, kind });
      for (const p of this.parts) { p.x += (p.vx + Math.sin(now / 600 + p.ph) * 6) * dt; p.y += p.vy * dt; }
      this.parts = this.parts.filter(p => p.y > -10 && p.y < this.S.h + 10 && p.x > -10 && p.x < this.S.w + 10);
    }
    unitOffset(u, now) {
      const m = this.motion.get(u.uid);
      const base = this.pos.get(u.uid);
      if (!m || now < m.t0) return { x: base.x, y: base.y, flash: false, alpha: u.dead && !m ? 0.0 : 1 };
      const k = Math.min(1, (now - m.t0) / m.dur);
      if (k >= 1 && m.kind !== 'ko') this.motion.delete(u.uid);
      if (m.kind === 'dash') {
        const p = Math.sin(Math.PI * k); const tx = m.to.x + (u.side === 'party' ? -14 : 14);
        return { x: base.x + (tx - base.x) * p * 0.85, y: base.y + (m.to.y - base.y) * p * 0.85 - Math.sin(Math.PI * k) * 8, flash: false, alpha: 1, air: Math.sin(Math.PI * k) * 8 };
      }
      if (m.kind === 'cast') return { x: base.x + (u.side === 'party' ? 4 : -4) * Math.sin(Math.PI * k), y: base.y - 3 * Math.sin(Math.PI * k), flash: false, alpha: 1 };
      if (m.kind === 'hit') return { x: base.x + (u.side === 'party' ? -1 : 1) * 6 * Math.sin(Math.PI * k) + (Math.random() - 0.5) * 2, y: base.y, flash: k < 0.5, alpha: 1 };
      if (m.kind === 'dodge') return { x: base.x + (u.side === 'party' ? -1 : 1) * 16 * Math.sin(Math.PI * k), y: base.y - 5 * Math.sin(Math.PI * k), flash: false, alpha: 1 };
      if (m.kind === 'guard') return { x: base.x + (u.side === 'party' ? -1 : 1) * 3 * Math.sin(Math.PI * k), y: base.y - 3 * Math.sin(Math.PI * k), flash: false, alpha: 1 };
      if (m.kind === 'resist') return { x: base.x, y: base.y - 2 * Math.sin(Math.PI * k), flash: k < 0.2, alpha: 1 };
      if (m.kind === 'shake') return { x: base.x + (Math.random() - 0.5) * 4, y: base.y, flash: false, alpha: 1 };
      if (m.kind === 'ko') return { x: base.x, y: base.y + k * 4, flash: k < 0.2, alpha: 1 - k };
      return { x: base.x, y: base.y, flash: false, alpha: 1 };
    }
    drawIsland(g) {
      const B = BIOMES[this.biome], hw = TW / 2, hh = TH / 2, G = BGRID - 1;
      // cliff faces under the front edges: a floating diorama
      const L = this.iso(0, G), Rt = this.iso(G, 0), F = this.iso(G, G);
      const fl = { x: L.x - hw, y: L.y }, fb = { x: F.x, y: F.y + hh }, fr = { x: Rt.x + hw, y: Rt.y };
      const grad = (x0, y0, x1, y1, c0, c1) => { const gg = g.createLinearGradient(x0, y0, x1, y1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); return gg; };
      const face = (pts, fill) => {
        g.save();
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) g.lineTo(x, y); g.closePath();
        g.fillStyle = fill; g.fill(); g.clip();
        // strata lines, clipped to the face
        g.fillStyle = 'rgba(0,0,0,.16)';
        for (let d = 6; d < CLIFF + 20; d += 7) g.fillRect(Math.round(fl.x), Math.round(Math.min(fl.y, fr.y) + d), Math.round(fr.x - fl.x), 1);
        g.restore();
      };
      face([[fl.x, fl.y], [fb.x, fb.y], [fb.x, fb.y + CLIFF + 14], [fb.x - 30, fb.y + CLIFF - 2], [fl.x + 12, fl.y + CLIFF * 0.55], [fl.x, fl.y + 10]], grad(0, fl.y, 0, fb.y + CLIFF + 20, B.side[0], shade(B.side[1], -0.5)));
      face([[fr.x, fr.y], [fb.x, fb.y], [fb.x, fb.y + CLIFF + 14], [fb.x + 34, fb.y + CLIFF - 6], [fr.x - 10, fr.y + CLIFF * 0.5], [fr.x, fr.y + 10]], grad(0, fr.y, 0, fb.y + CLIFF + 20, B.side[1], shade(B.side[1], -0.65)));
      // tiles
      for (const f of this.floor) { const s = this.iso(f.x, f.y, f.h); block(g, this.biome, f.path ? 'path' : 'top', s.x, s.y, 6 + f.h * STEP, f.v); }
      // soft light from the top-left, darker toward the front edge
      const lg = g.createLinearGradient(this.iso(0, 0).x, this.iso(0, 0).y, F.x, F.y + hh);
      lg.addColorStop(0, 'rgba(255,250,220,.10)'); lg.addColorStop(1, 'rgba(0,0,20,.18)');
      g.fillStyle = lg;
      g.beginPath(); g.moveTo(this.iso(0, 0).x, this.iso(0, 0).y - hh); g.lineTo(fr.x, fr.y); g.lineTo(fb.x, fb.y); g.lineTo(fl.x, fl.y); g.closePath(); g.fill();
    }
    makeLandscape() {
      const W = this.S.w, H = this.S.h, P = BIOMES[this.biome], site = this.o.site || 'wild';
      const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d'), rnd = mulberry(hashStr(this.biome + site + 'land'));
      g.fillStyle = P.top[0]; g.fillRect(0, this.horizon, W, H - this.horizon);
      g.save(); g.beginPath(); g.rect(0, this.horizon, W, H - this.horizon); g.clip();
      const tiles = [];
      for (let x = -22; x <= 32; x++) for (let y = -22; y <= 32; y++) {
        const p = this.iso(x, y);
        if (p.x < -TW || p.x > W + TW || p.y < this.horizon - TH || p.y > H + TH) continue;
        tiles.push({ x, y, p });
      }
      tiles.sort((a, b) => a.x + a.y - b.x - b.y);
      for (const { x, y, p } of tiles) block(g, this.biome, site === 'town' && Math.abs(x - y) < 2 ? 'path' : 'top', p.x, p.y, 2, (Math.abs(x * 7 + y * 11) % 3));
      g.restore();
      if (this.stage) { root.AVBattlePlaces.paint(g, this.stage, W, H, this.horizon); return canvas; }
      if (site === 'town' || site === 'castle') {
        const wall = site === 'castle';
        g.fillStyle = P.side[1];
        if (wall) {
          g.fillRect(0, this.horizon - 43, W, 47);
          for (let x = 0; x < W; x += 13) g.fillRect(x, this.horizon - 49, 8, 7);
        }
        for (let i = 0; i < (wall ? 6 : 18); i++) {
          const x = Math.round(i * W / (wall ? 5 : 17) - 8), width = wall ? 32 : 19 + rnd() * 15, height = wall ? 46 + rnd() * 9 : 28 + rnd() * 37;
          g.fillStyle = wall ? (i % 3 ? '#66677a' : '#51566c') : P.side[i % 3 ? 0 : 1]; g.fillRect(x, this.horizon - height, width, height + 7);
          g.fillStyle = wall ? '#303348' : '#794537';
          g.beginPath(); g.moveTo(x - 3, this.horizon - height); g.lineTo(x + width / 2, this.horizon - height - (wall ? 16 : 12)); g.lineTo(x + width + 3, this.horizon - height); g.fill();
          g.fillStyle = wall ? '#d4c5a0' : '#ffe39b'; for (let wy = this.horizon - height + 11; wy < this.horizon - 4; wy += wall ? 25 : 14) for (let wx = x + 5; wx < x + width - 3; wx += wall ? 24 : 10) g.fillRect(wx, wy, wall ? 2 : 3, 5);
        }
      } else if (site === 'cave') {
        g.fillStyle = '#17131b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, this.horizon - 25);
        for (let x = W; x >= 0; x -= 19) g.lineTo(x, this.horizon - 22 + rnd() * 34);
        g.closePath(); g.fill();
        g.fillStyle = P.side[1];
        for (let i = 0; i < 26; i++) { const x = rnd() * W, y = this.horizon + rnd() * 37, w = 6 + rnd() * 12; g.beginPath(); g.moveTo(x - w, y + 12); g.lineTo(x, y - 12 - rnd() * 20); g.lineTo(x + w, y + 12); g.fill(); }
      } else {
        const dense = this.biome === 'grove' || this.biome === 'outskirts';
        const count = dense ? 72 : ['meadow', 'marsh', 'coast', 'frost', 'highlands'].includes(this.biome) ? 36 : 18;
        for (let i = 0; i < count; i++) {
          const x = rnd() * W, y = this.horizon + 2 + rnd() * (dense ? 76 : 48);
          if (y > this.horizon + 45 && x > W * 0.25 && x < W * 0.75) continue;
          sprite(g, decoKey(this.biome, BIOMES[this.biome].deco[i % BIOMES[this.biome].deco.length]), x, y, y > this.horizon + 35 ? 1.5 : 0.9);
        }
      }
      return canvas;
    }
    draw(now) {
      const g = this.S.lctx, W = this.S.w, H = this.S.h, t = now - this.t0;
      g.drawImage(this.back, 0, 0);
      // clouds drifting behind the island
      if (!isDark(this.biome) && !BIOMES[this.biome].inside) {
        g.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < 5; i++) { const cx = ((i * 97 + t / (60 + i * 15)) % (W + 80)) - 40, cy = 14 + i * 13; g.fillRect(Math.round(cx), cy, 30, 4); g.fillRect(Math.round(cx) + 6, cy - 3, 16, 3); }
      }
      g.drawImage(this.landback, 0, 0);
      if (this.o.site === 'river') {
        const y = this.horizon + 13;
        g.fillStyle = BIOMES[this.biome].water;
        g.beginPath();
        for (let x = 0; x <= W; x += 4) g.lineTo(x, y + Math.sin(x / 31) * 6);
        for (let x = W; x >= 0; x -= 4) g.lineTo(x, y + 19 + Math.sin(x / 31) * 6);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(215,247,255,.55)';
        for (let i = 0; i < 17; i++) g.fillRect(((i * 41 + t / 33) % (W + 24)) - 12, y + 5 + i % 3 * 4, 9 + i % 5 * 3, 1);
      }
      const list = [];
      for (const d of this.deco) { if (this.o.site === 'castle') continue; const s = this.iso(d.x, d.y, this.heights.get(d.x + ',' + d.y) || 0); list.push({ d: d.x + d.y - 0.5, f: () => { if (this.biome === 'ember' && /map_ember_[ab]/.test(d.key)) root.AVEgypt.draw(g, d.key.endsWith('_a') ? 'pyramid' : 'pillar', s.x, s.y + 3, d.big ? 34 : 24); else sprite(g, d.key, s.x, s.y + 3, d.big ? 2.2 : 1.6); } }); }
      const cur = this.B.current;
      for (const u of this.B.units) {
        const o = this.unitOffset(u, now);
        if (o.alpha <= 0.01) continue;
        const sc = this.scaleOf(u);
        const bob = u.dead ? 0 : Math.sin(t / 350 + u.uid.length + (u.side === 'enemy' ? 1.5 : 0)) * 1.2;
        const base = this.pos.get(u.uid);
        list.push({ d: (base.y - this.oy) / (TH / 2) + 0.5, f: () => {
          // long soft shadow cast away from the light (down-right), shrinking while airborne
          const air = o.air || 0;
          g.fillStyle = 'rgba(0,0,0,.30)'; g.beginPath(); g.ellipse(o.x + 3, o.y + 1 + air, (6 - air * 0.3) * sc, (2.2 - air * 0.1) * sc, -0.25, 0, Math.PI * 2); g.fill();
          if (cur === u.uid && !this.B.over) { g.strokeStyle = `rgba(255,207,74,${0.6 + 0.4 * Math.sin(t / 150)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(o.x, o.y + 1, 6.5 * sc, 2.8 * sc, 0, 0, Math.PI * 2); g.stroke(); }
          if (this.targetable.has(u.uid)) { g.strokeStyle = `rgba(59,232,255,${0.5 + 0.5 * Math.sin(t / 120)})`; g.beginPath(); g.ellipse(o.x, o.y + 1, 7 * sc, 3.2 * sc, 0, 0, Math.PI * 2); g.stroke(); }
          if (u.blocking) { g.fillStyle = 'rgba(120,180,255,.18)'; g.beginPath(); g.ellipse(o.x, o.y - 8 * sc, 8 * sc, 9 * sc, 0, 0, Math.PI * 2); g.fill(); }
          const statuses = root.AVStatus.list(u);
          const buffed = statuses.some(s => s.tone === 'buff' && !['shield', 'barrier', 'parry'].includes(s.id));
          const debuffed = statuses.some(s => s.tone === 'debuff' && s.id !== 'frozen');
          if (buffed || debuffed) {
            g.strokeStyle = buffed && debuffed ? '#e3b8ff' : buffed ? '#63ffc0' : '#ff6a83';
            g.globalAlpha = 0.45 + 0.25 * Math.sin(t / 240);
            g.lineWidth = 1.5;
            g.beginPath(); g.ellipse(o.x, o.y + 1, 8.5 * sc, 3.4 * sc, 0, 0, Math.PI * 2); g.stroke();
            g.globalAlpha = 1; g.lineWidth = 1;
          }
          const protection = shownVitals(this, u, now);
          const baseKey = this.o.spriteFor(u);
          const motion = this.motion.get(u.uid);
          const active = motion && now >= motion.t0 && now < motion.t0 + motion.dur;
          const state = active && ['dash', 'cast'].includes(motion.kind) ? 'attack' : active && motion.kind === 'hit' ? 'hurt' : active && motion.kind === 'guard' ? 'pose' : 'idle';
          const once = state === 'attack' || state === 'hurt';
          const artKey = root.AVSpriteAnim.frame(baseKey, state, once ? now - motion.t0 : t, u.side === 'enemy' ? 'left' : 'right', once);
          // LPC sheets have their own clips: the weapon's firing/swing motion, the cast, the fall
          const mStyle = motion && motion.style;
          const lpcClip = motion && motion.kind === 'ko' ? 'ko' : active && motion.kind === 'dash' ? 'attack'
            : active && motion.kind === 'cast' ? ((mStyle && mStyle.clip) || 'cast') : 'idle';
          let lpcProgress = motion && (active || motion.kind === 'ko') ? Math.max(0, Math.min(1, (now - motion.t0) / motion.dur)) : 0;
          // a GUN move: the weapon is put away and the drawn pistol(s) are aimed from empty hands (as in js/battle3d.js)
          const gunOut = active && mStyle && mStyle.prop === 'gun' && motion.kind === 'cast';
          const lpcId = gunOut && mStyle.holster && root.AVLpc && root.AVLpc.resolve(baseKey);
          const aim = lpcId && root.AVAttackStyle.gunPose(root.AVLpc.sheet(lpcId), mStyle.guns, lpcProgress, lpcId);
          const pic = root.AVCustom?.pictureOf(baseKey) || { quad: 1, foot: 0 }; // a Siegeling's picture may be larger than its body
          sprite(g, artKey, o.x, o.y - bob + 16 * sc * pic.quad * pic.foot, sc * pic.quad, { flip: u.side === 'enemy' && artKey === baseKey, flash: o.flash, alpha: o.alpha * (protection.dead ? 0.4 : 1), clip: aim ? aim.clip : lpcClip, progress: aim ? aim.progress : lpcProgress, time: t });
          const pistol = gunOut && root.AVAttackStyle.projectile('gun');
          if (pistol) {
            const face = u.side === 'enemy' ? -1 : 1, s = 9 * sc, k = Math.min(1, lpcProgress / 0.16) * (lpcProgress > 0.86 ? (1 - lpcProgress) / 0.14 : 1);
            for (let h = Math.max(1, mStyle.guns || 1) - 1; h >= 0; h--) {
              g.save(); g.globalAlpha = o.alpha * k; g.translate(o.x + face * (h ? 2.5 : 5) * sc, o.y - bob - (h ? 7.5 : 8.5) * sc); g.scale(face, 1);
              g.drawImage(pistol, -s / 2, -s / 2, s, s); g.restore();
            }
          }
          if (u.frozen) {
            g.fillStyle = 'rgba(120,220,255,.24)'; g.fillRect(o.x - 6 * sc, o.y - 16 * sc, 12 * sc, 16 * sc);
            g.strokeStyle = 'rgba(205,250,255,.9)'; g.lineWidth = 1;
            g.strokeRect(o.x - 6 * sc, o.y - 16 * sc, 12 * sc, 16 * sc);
            g.beginPath(); g.moveTo(o.x - 5 * sc, o.y - 8 * sc); g.lineTo(o.x + 4 * sc, o.y - 14 * sc); g.moveTo(o.x - 2 * sc, o.y - 3 * sc); g.lineTo(o.x + 5 * sc, o.y - 7 * sc); g.stroke();
          }
          drawDefense(g, o.x, o.y - bob, sc, t, u.side, protection, u.siphon);
          if (u.stunned) sprite(g, 'fx_dizzy', o.x, o.y - 16 * sc - 2 + Math.sin(t / 100) * 2, 0.75);
          if (u.rest > 0) sprite(g, 'fx_SLEEP', o.x + 6 * sc, o.y - 14 * sc, 0.75);
          if (u.burn > 0 && (Math.floor(t / 150) % 2)) sprite(g, 'fx_FIRE', o.x - 5 * sc, o.y - 4, 0.75);
          if (u.poison > 0) sprite(g, 'fx_POISON', o.x + 5 * sc, o.y - 4, 0.6);
          if (u.rot > 0) sprite(g, 'fx_ROT', o.x - 5 * sc, o.y - 10 * sc, 0.6);
        } });
      }
      list.sort((a, b) => a.d - b.d).forEach(o => o.f());
      // effects
      this.fx = this.fx.filter(f => now < f.t0 + f.dur);
      for (const f of this.fx) {
        if (now < f.t0) continue;
        const k = (now - f.t0) / f.dur;
        if (f.kind === 'proj') { const x = f.from.x + (f.to.x - f.from.x) * k, y = f.from.y - 18 + (f.to.y - f.from.y) * k - Math.sin(Math.PI * k) * 16; if (!root.AVExpansionFx.draw(g, f.key, 'proj', x, y, 34 * f.scale, now - f.t0, 1, Math.atan2(f.to.y - f.from.y, f.to.x - f.from.x))) sprite(g, has(f.key) ? f.key : 'fx_star', x, y + 8, f.scale, { flip: f.to.x < f.from.x }); }
        else if (f.kind === 'burst') { if (!root.AVExpansionFx.draw(g, f.key, 'burst', f.at.x, f.at.y - 10, 42 * f.scale, now - f.t0, 1 - k * k)) sprite(g, has(f.key) ? f.key : 'fx_star', f.at.x, f.at.y - 6 + k * -6, f.scale * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.4))), { alpha: 1 - k * k }); }
        else if (f.kind === 'rise') { sprite(g, f.key, f.at.x, f.at.y - 30 - k * 18, f.scale, { alpha: 1 - k }); }
        else if (f.kind === 'hold') { sprite(g, f.key, f.at.x + 12, f.at.y - 14, f.scale, { alpha: 1 - k * k }); }
        else if (f.kind === 'aura') { g.strokeStyle = f.color; g.globalAlpha = 1 - k; g.lineWidth = 2; g.beginPath(); g.ellipse(f.at.x, f.at.y - 2, 8 + k * 16, 3 + k * 6, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; }
        else if (f.kind === 'ring') { g.strokeStyle = f.color; g.globalAlpha = 1 - k; g.lineWidth = 2; g.beginPath(); g.ellipse(f.at.x, f.at.y, 6 + k * 40, 2 + k * 14, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; }
        else if (f.kind === 'pillar') { const a = Math.sin(Math.PI * k) * 0.45; const gg = g.createLinearGradient(0, f.at.y - 90, 0, f.at.y); gg.addColorStop(0, 'rgba(255,211,107,0)'); gg.addColorStop(1, `rgba(255,211,107,${a})`); g.fillStyle = gg; g.fillRect(f.at.x - 10, f.at.y - 90, 20, 92); }
        else if (f.kind === 'flash') { g.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`; g.fillRect(0, 0, W, H); }
      }
      // particles
      for (const p of this.parts) { g.fillStyle = p.col; g.globalAlpha = p.kind === 'snow' ? 0.9 : 0.7; g.fillRect(Math.round(p.x), Math.round(p.y), p.kind === 'leaf' ? 2 : 1, 1); }
      g.globalAlpha = 1;
      // lighting: warm key light + vignette (HD-2D look)
      if (!this.vig || this.vig.width !== W || this.vig.height !== H) {
        const v = this.vig = document.createElement('canvas'); v.width = W; v.height = H;
        const vg = v.getContext('2d');
        const r = vg.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
        r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,10,.45)');
        vg.fillStyle = r; vg.fillRect(0, 0, W, H);
        const warm = vg.createRadialGradient(W * 0.72, H * 0.15, 4, W * 0.72, H * 0.15, Math.max(W, H) * 0.6);
        warm.addColorStop(0, isDark(this.biome) ? 'rgba(170,140,255,.12)' : 'rgba(255,230,170,.16)'); warm.addColorStop(1, 'rgba(255,230,170,0)');
        vg.fillStyle = warm; vg.fillRect(0, 0, W, H);
      }
      g.drawImage(this.vig, 0, 0);
      this.S.present();
      // HUD over sprites (display resolution)
      for (const u of this.B.units) {
        const { hp, maxHp, dead } = shownVitals(this, u, now);
        if (dead) continue;
        const o = this.unitOffset(u, now), sc = this.scaleOf(u);
        const top = o.y - 16 * sc - 9;
        const bw = u.isBoss ? 44 : 30;
        const count = root.AVEngine.digivolutionCountdown(this.B, u);
        if (count) this.S.text(`⚡ ${count}`, o.x, Math.max(5, top - 9), { size: 6, color: '#ffe066' });
        this.S.text(u.name.length > 18 ? u.name.slice(0, 17) + '…' : u.name, o.x, top - 1, { size: 5, color: u.side === 'party' ? '#fff' : '#ffc6d6' });
        this.S.bar(o.x - bw / 2, top + 1, bw, 2.2, hp / maxHp, hp / maxHp < 0.3 ? '#ff4d4d' : '#38d47a');
        this.S.bar(o.x - bw / 2, top + 4, bw, 1.3, Math.min(1, u.stamina / 100), '#3d9bff');
      }
      this.pops = this.pops.filter(pp => now < pp.t0 + pp.dur);
      for (const pp of this.pops) {
        if (now < pp.t0) continue;
        const k = (now - pp.t0) / pp.dur;
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1;
        this.S.text(pp.text, pp.x, pp.y - k * 14, { size: pp.size * pop, color: pp.color, alpha: k > 0.7 ? (1 - k) / 0.3 : 1 });
      }
      this.callouts = this.callouts.filter(c => now < c.t0 + c.dur);
      for (const c of this.callouts) {
        if (now < c.t0) continue;
        const u = this.B.units.find(x => x.uid === c.uid); if (!u) continue;
        const o = this.unitOffset(u, now), k = (now - c.t0) / c.dur;
        const text = c.text.length > 28 ? c.text.slice(0, 27) + '…' : c.text;
        this.S.text(text, o.x, o.y - 16 * this.scaleOf(u) - (c.trait ? 26 : 17) - Math.sin(Math.PI * k) * 5, { size: c.trait ? 8 : 9, color: c.trait ? '#dcb3ff' : '#fff2a6', alpha: Math.min(1, k * 5, (1 - k) * 4) });
      }
    }
    destroy() {
      this._dead = true; cancelAnimationFrame(this._raf);
      this.S.canvas.removeEventListener('click', this._click);
      this.S.canvas.removeEventListener('mousemove', this._move);
      this.S.canvas.removeEventListener('mouseleave', this._leave);
      root.removeEventListener('resize', this._resize);
      if (this._ro) this._ro.disconnect();
    }
  }
  const ELEMENT_COLOR = el => (root.AVData && root.AVData.ELEMENTS[el] ? root.AVData.ELEMENTS[el].color : '#ffffff');

  /** Draw a sprite into a small standalone canvas (for HTML portraits). */
  function portrait(key, size = 48, flip = false) {
    if (LPC() && LPC().resolve(key)) {
      const c = document.createElement('canvas'); c.width = c.height = 50;
      c.style.width = c.style.height = size + 'px'; c.className = 'px';
      let tries = 0;
      const draw = () => { const src = LPC().portraitCanvas(key, flip ? 'left' : 'right'); if (src) c.getContext('2d').drawImage(src, 0, 0); else if (tries++ < 40) setTimeout(draw, 100); };
      draw();
      return c;
    }
    const c = document.createElement('canvas'); c.width = c.height = 16;
    c.style.width = c.style.height = size + 'px'; c.className = 'px';
    const draw = () => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; sprite(g, key, 8, 16, 1, { flip }); };
    onReady(draw);
    return c;
  }
  /* One atlas frame cut out into its own 16x16 image. iPhones drew big sprite icons as sliced strips of the wrong
   * frames: a CSS background that scales the whole 1024x6544 sheet up (6x for a 96px icon) and points deep into it
   * loses precision in WebKit. A small per-frame image avoids that at every size.
   * Godot: not needed; an AtlasTexture region draws one frame. */
  const frameUrls = new Map();
  function frameUrl(key) {
    if (!sheetReady) return null;
    if (frameUrls.has(key)) return frameUrls.get(key);
    const f = frame(key), n = META.cell || 16;
    let url = null;
    if (f) {
      try {
        const c = document.createElement('canvas'); c.width = c.height = n;
        c.getContext('2d').drawImage(SHEET, f[0], f[1], n, n, 0, 0, n, n);
        url = c.toDataURL();
      } catch (e) { url = null; }  // a tainted canvas (page opened from file://) keeps the sheet background
    }
    frameUrls.set(key, url);
    return url;
  }
  /* Icons drawn before the sheet loaded used the whole-sheet background; swap them to their own frame image.
   * pxIcon in game.js marks them with data-px (atlas key) and data-px-size. */
  onReady(() => {
    if (!root.document) return;
    root.document.querySelectorAll('.pxi[data-px]').forEach(el => {
      if (!/sprites\.png/.test(el.style.backgroundImage || '')) return;
      const key = atlasKey(el.dataset.px), url = frameUrl(key), size = +el.dataset.pxSize || 32;
      if (!url) return;
      el.style.backgroundImage = `url(${url})`; el.style.backgroundPosition = '0 0';
      el.style.backgroundSize = `${size}px ${size}px`; el.style.backgroundRepeat = 'no-repeat';
    });
  });
  /** CSS background style for a sprite (used in HTML lists). */
  function spriteCss(key, size = 32) {
    const lpc = LPC() && LPC().css(key, size);
    if (lpc) return lpc;
    const cust = customSrc(key);
    if (cust) return `background-image:url(${cust.toDataURL()});background-size:${size}px ${size}px;width:${size}px;height:${size}px;image-rendering:pixelated;`;
    key = atlasKey(key);
    const f = frame(key); if (!f) return '';
    const own = frameUrl(key);
    if (own) return `background-image:url(${own});background-position:0 0;background-size:${size}px ${size}px;background-repeat:no-repeat;width:${size}px;height:${size}px;image-rendering:pixelated;`;
    const sc = size / 16;
    return `background-image:url(${META.url});background-position:-${f[0] * sc}px -${f[1] * sc}px;background-size:${(META.width || 256) * sc}px auto;width:${size}px;height:${size}px;image-rendering:pixelated;`;
  }

  function cameraHit(battle, target, maxHp) {
    return maxHp > 0 && battle.events.some(e => e.uid === target && e.kind === 'crit' && e.amount >= maxHp * 0.35);
  }
  const rugTextures = new Map();
  function interiorRug(m) {
    const style = m.floorStyle === 'tatami' || m.shop === 'healer' ? 'teal' : (m.floorStyle || 'wood');
    if (rugTextures.has(style)) return rugTextures.get(style);
    const [field, border, stitch] = {
      teal: ['#2d4d50', '#588380', '#d1aa73'],
      stone: ['#343951', '#565579', '#cfab7b'],
      wood: ['#562e38', '#8a4a46', '#cba06b'],
    }[style];
    const canvas = document.createElement('canvas');
    const w = canvas.width = 120, h = canvas.height = 80, g = canvas.getContext('2d');
    g.fillStyle = field; g.fillRect(0, 0, w, h);
    g.strokeStyle = stitch;
    for (const inset of [3, 10]) g.strokeRect(inset + 0.5, inset + 0.5, w - 2 * inset - 1, h - 2 * inset - 1);
    g.fillStyle = border;
    g.fillRect(5, 5, w - 10, 4); g.fillRect(5, h - 9, w - 10, 4);
    g.fillRect(5, 9, 4, h - 18); g.fillRect(w - 9, 9, 4, h - 18);
    for (const x of [28, 60, 92]) {
      for (const [r, color] of [[14, border], [10, stitch], [7, field], [3, border]]) {
        g.fillStyle = color;
        g.beginPath(); g.moveTo(x, 40 - r); g.lineTo(x + r * 1.16, 40);
        g.lineTo(x, 40 + r); g.lineTo(x - r * 1.16, 40); g.fill();
      }
    }
    g.fillStyle = 'rgba(17,11,24,.12)';
    for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
    rugTextures.set(style, canvas);
    return canvas;
  }
  root.AVRender = { pauseArena, drawSprite: sprite, statPop, interiorRug, groundArtSheet, groundGlowSheet, drawGroundArt, BattleScene, portrait, spriteCss, has, onReady, BIOMES, attackNameHold, battleVitals, shownVitals, updateHoveredUnit, cameraHit, DEFENSE_COLOR, SHIELD_PROFILE };
})(window);
