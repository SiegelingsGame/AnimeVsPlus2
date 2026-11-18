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
  SHEET.src = 'assets/sprites.png';
  const onReady = f => (sheetReady ? f() : readyCbs.push(f));

  const TW = 32, TH = 16, STEP = 5; // tile width/height and elevation step (internal px)
  const flipCache = new Map();

  function frame(key) { return META.frames[key]; }
  function has(key) { return !!META.frames[key]; }
  /** Draw a 16x16 sprite with its bottom-centre at (x, y). */
  function sprite(ctx, key, x, y, scale = 1, opt = {}) {
    const f = frame(key);
    if (!f || !sheetReady) return;
    const s = 16 * scale;
    let src = SHEET, sx = f[0], sy = f[1];
    if (opt.flip || opt.flash) {
      const ck = key + (opt.flip ? '|f' : '') + (opt.flash ? '|w' : '');
      let c = flipCache.get(ck);
      if (!c) {
        c = document.createElement('canvas'); c.width = c.height = 16;
        const g = c.getContext('2d');
        if (opt.flip) { g.translate(16, 0); g.scale(-1, 1); }
        g.drawImage(SHEET, f[0], f[1], 16, 16, 0, 0, 16, 16);
        if (opt.flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16); }
        flipCache.set(ck, c);
      }
      src = c; sx = 0; sy = 0;
    }
    const a = ctx.globalAlpha;
    if (opt.alpha != null) ctx.globalAlpha = a * opt.alpha;
    ctx.drawImage(src, sx, sy, 16, 16, Math.round(x - s / 2), Math.round(y - s), s, s);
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
  /** A display canvas with a low-res backing canvas. */
  function makeSurface(canvas, w, h) {
    const low = document.createElement('canvas'); low.width = w; low.height = h;
    const lctx = low.getContext('2d'); lctx.imageSmoothingEnabled = false;
    const ctx = canvas.getContext('2d');
    const S = { canvas, low, lctx, ctx, w, h, scale: 1, dpr: 1 };
    S.resize = () => {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const p = canvas.parentElement;
      let cw;
      if (p && p.classList.contains('fit')) {
        // Fit inside the parent box (one-screen layouts): as big as possible, aspect kept.
        const cs = root.getComputedStyle(p);
        const pw = (p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) || w;
        const ph = (p.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) || h;
        cw = Math.max(80, Math.floor(Math.min(pw, ph * w / h)));
        canvas.style.width = cw + 'px';
      } else cw = canvas.clientWidth || (p && p.clientWidth) || w;
      const ch = Math.round(cw * h / w);
      canvas.style.height = ch + 'px';
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      S.scale = canvas.width / w; S.dpr = dpr; S.cssScale = cw / w;
      ctx.imageSmoothingEnabled = false;
    };
    S.present = () => { ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(low, 0, 0, canvas.width, canvas.height); };
    S.toInternal = (ev) => { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * w, y: (ev.clientY - r.top) / r.height * h }; };
    S.text = (str, x, y, opt = {}) => {
      const sc = S.scale;
      ctx.font = `${opt.weight || 800} ${Math.round((opt.size || 6) * sc)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = opt.align || 'center'; ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = Math.max(2, sc * 0.9); ctx.strokeStyle = opt.stroke || 'rgba(0,0,0,.85)';
      ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
      ctx.strokeText(str, x * sc, y * sc);
      ctx.fillStyle = opt.color || '#fff'; ctx.fillText(str, x * sc, y * sc);
      ctx.globalAlpha = 1;
    };
    S.bar = (x, y, wdt, hgt, pct, color, back = 'rgba(0,0,0,.65)') => {
      const sc = S.scale;
      ctx.fillStyle = back; ctx.fillRect(Math.round((x - 0.5) * sc), Math.round((y - 0.5) * sc), Math.round((wdt + 1) * sc), Math.round((hgt + 1) * sc));
      ctx.fillStyle = color; ctx.fillRect(Math.round(x * sc), Math.round(y * sc), Math.round(wdt * Math.max(0, Math.min(1, pct)) * sc), Math.round(hgt * sc));
    };
    S.resize();
    return S;
  }

  function sky(ctx, biome, w, h, t) {
    const B = BIOMES[biome];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, B.sky[0]); g.addColorStop(1, B.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(hashStr(biome + 'sky'));
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w, y = rnd() * h * 0.6, tw = (Math.sin(t / 600 + i) + 1) / 2;
      ctx.fillStyle = ['storm', 'abyss', 'rift'].includes(biome) ? `rgba(255,255,255,${0.2 + 0.6 * tw})` : 'rgba(255,255,255,.25)';
      if (['storm', 'abyss', 'rift'].includes(biome)) ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      else if (i < 6) { // clouds
        const cx = (x + t / 80 * (0.3 + rnd() * 0.3)) % (w + 60) - 30;
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.fillRect(Math.round(cx), Math.round(y), 26, 4); ctx.fillRect(Math.round(cx) + 5, Math.round(y) - 3, 14, 3);
      }
    }
  }

  // ======================================================================
  //  Battle scene
  // ======================================================================
  const decoKey = (b, k) => (b === 'cave' ? { a: 'o_boulder', b: 'o_crystal', c: 'o_rubble' }[k] : `map_${b}_${k}`);
  const MELEE = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  const BGRID = 9;
  const PARTY_SLOTS = [[3, 7], [1, 6], [4, 8]];
  const ENEMY_SLOTS = [[7, 3], [6, 1], [8, 4]];

  class BattleScene {
    /** opts: { biome, spriteFor(unit) -> key, onPick(uid) } */
    constructor(canvas, B, opts) {
      this.B = B; this.o = opts; this.biome = opts.biome;
      this.W = 400; this.H = 196;
      this.S = makeSurface(canvas, this.W, this.H);
      this.ox = this.W / 2; this.oy = 40;
      this.fx = []; this.pops = []; this.motion = new Map();
      this.targetable = new Set();
      this.t0 = performance.now();
      const rnd = mulberry(hashStr(this.biome + 'arena'));
      this.floor = [];
      for (let y = 0; y < BGRID; y++) for (let x = 0; x < BGRID; x++) {
        const edge = x === 0 || y === 0;
        this.floor.push({ x, y, h: edge ? 1 + Math.floor(rnd() * 2) : 0, v: Math.floor(rnd() * 3), path: !edge && Math.abs((x - y)) <= 1 && rnd() < 0.5 });
      }
      this.floor.sort((a, b) => (a.x + a.y) - (b.x + b.y));
      this.backDeco = [];
      const BB = BIOMES[this.biome];
      for (let i = 0; i < BGRID; i++) {
        const k = BB.deco[Math.floor(rnd() * BB.deco.length)];
        if (rnd() < 0.7) this.backDeco.push({ x: i, y: 0, key: decoKey(this.biome, k), big: BB.big.includes(k) });
        const k2 = BB.deco[Math.floor(rnd() * BB.deco.length)];
        if (i > 0 && rnd() < 0.6) this.backDeco.push({ x: 0, y: i, key: decoKey(this.biome, k2), big: BB.big.includes(k2) });
      }
      this.place();
      this._dead = false;
      this._click = e => { const u = this.pick(this.S.toInternal(e)); if (u && this.o.onPick) this.o.onPick(u); };
      this._move = e => { const u = this.pick(this.S.toInternal(e)); this.hover = u; canvas.style.cursor = u && this.targetable.has(u) ? 'pointer' : 'default'; };
      this._resize = () => this.S.resize();
      canvas.addEventListener('click', this._click);
      canvas.addEventListener('mousemove', this._move);
      root.addEventListener('resize', this._resize);
      // One-screen battle layout: the arena box changes size as unit cards and actions re-render.
      if (root.ResizeObserver && canvas.parentElement) { this._ro = new ResizeObserver(() => this.S.resize()); this._ro.observe(canvas.parentElement); }
      onReady(() => this.loop());
    }
    iso(x, y, h = 0) { return { x: this.ox + (x - y) * TW / 2, y: this.oy + (x + y) * TH / 2 - h * STEP }; }
    place() {
      this.pos = new Map();
      const party = this.B.units.filter(u => u.side === 'party');
      const foes = this.B.units.filter(u => u.side === 'enemy');
      party.forEach((u, i) => { const [x, y] = PARTY_SLOTS[i % 3]; this.pos.set(u.uid, this.iso(x, y)); });
      foes.forEach((u, i) => { const [x, y] = ENEMY_SLOTS[i % 3]; this.pos.set(u.uid, this.iso(x, y)); });
    }
    scaleOf(u) { return u.isBoss ? 4 : 3; }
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
    /** Pull anims + events from the battle and schedule them. */
    consume() {
      const B = this.B;
      const now = performance.now();
      let impactAt = now;
      for (const a of B.anims.splice(0)) {
        const actor = this.pos.get(a.actor), tgt = a.target ? this.pos.get(a.target) : null;
        if (['basic', 'special', 'ultimate'].includes(a.type) && tgt) {
          const melee = MELEE.includes(a.element);
          const dur = a.type === 'ultimate' ? 560 : 440;
          this.motion.set(a.actor, { kind: melee ? 'dash' : 'cast', t0: now, dur, to: tgt });
          const hit = now + (melee ? dur * 0.45 : dur * 0.7);
          impactAt = Math.max(impactAt, hit);
          if (!melee) this.fx.push({ kind: 'proj', key: `fx_${a.element}`, from: actor, to: tgt, t0: now + dur * 0.15, dur: dur * 0.55, scale: a.type === 'ultimate' ? 2 : 1.5 });
          this.fx.push({ kind: 'burst', key: `fx_${a.element}`, at: tgt, t0: hit, dur: 420, scale: a.type === 'ultimate' ? 3 : a.type === 'special' ? 2.2 : 1.6 });
          if (a.type === 'ultimate') this.fx.push({ kind: 'flash', t0: hit, dur: 160 });
          this.motion.set(a.target, { kind: 'hit', t0: hit, dur: 260 });
        } else if (a.type === 'enhancer') {
          const self = a.side !== 'enemy';
          const at = tgt || actor;
          this.motion.set(a.actor, { kind: 'cast', t0: now, dur: 380, to: at });
          this.fx.push({ kind: 'rise', key: self ? 'fx_buff' : 'fx_dizzy', at, t0: now + 200, dur: 700, scale: 1.5 });
          if (!self) this.motion.set(a.target, { kind: 'hit', t0: now + 250, dur: 220 });
          impactAt = Math.max(impactAt, now + 250);
        } else if (a.type === 'summon') {
          this.fx.push({ kind: 'aura', color: '#c48bff', at: actor, t0: now, dur: 600 });
          this.fx.push({ kind: 'rise', key: 'fx_star', at: actor, t0: now, dur: 600, scale: 1.6 });
          if (tgt && a.side === 'enemy') {
            const hit = now + 420; impactAt = Math.max(impactAt, hit);
            this.fx.push({ kind: 'proj', key: `fx_${a.element || 'ENERGY'}`, from: actor, to: tgt, t0: now + 150, dur: 300, scale: 1.8 });
            this.fx.push({ kind: 'burst', key: `fx_${a.element || 'ENERGY'}`, at: tgt, t0: hit, dur: 420, scale: 2 });
            this.motion.set(a.target, { kind: 'hit', t0: hit, dur: 240 });
          } else if (tgt) this.fx.push({ kind: 'hold', key: 'fx_shield', at: tgt, t0: now + 200, dur: 700, scale: 1.8 });
        } else if (a.type === 'block') {
          this.fx.push({ kind: 'hold', key: 'fx_shield', at: actor, t0: now, dur: 900, scale: 2 });
        } else if (a.type === 'blitz') {
          this.motion.set(a.actor, { kind: 'shake', t0: now, dur: 400 });
          this.fx.push({ kind: 'burst', key: 'fx_RECKLESS', at: actor, t0: now, dur: 500, scale: 2.2 });
        } else if (a.type === 'resolve') {
          this.fx.push({ kind: 'aura', color: '#ffd36b', at: actor, t0: now, dur: 900 });
          this.fx.push({ kind: 'rise', key: 'fx_star', at: actor, t0: now, dur: 800, scale: 2 });
        } else if (a.type === 'focus') {
          this.fx.push({ kind: 'aura', color: a.blitz ? '#ff8f5a' : '#3be8ff', at: actor, t0: now, dur: 700 });
        } else if (a.type === 'ko') {
          this.motion.set(a.actor, { kind: 'ko', t0: impactAt, dur: 500 });
          this.fx.push({ kind: 'rise', key: 'ui_skull', at: actor, t0: impactAt, dur: 900, scale: 1.5 });
        }
      }
      let stack = new Map();
      for (const e of B.events.splice(0)) {
        const p = this.pos.get(e.uid); if (!p) continue;
        const n = stack.get(e.uid) || 0; stack.set(e.uid, n + 1);
        const heal = e.kind === 'heal';
        const label = e.amount === 0 ? ({ miss: 'MISS', barrier: 'NULLIFIED', shield: 'ABSORBED', immune: 'IMMUNE' }[e.kind] || '0') : `${heal ? '+' : '-'}${e.amount.toLocaleString('en-US')}`;
        const color = heal ? '#5cf08f' : e.kind === 'crit' ? '#ffcf4a' : e.amount === 0 ? '#ddd' : e.kind === 'dmg' ? '#ff6b6b' : '#ffa36b';
        const u = this.B.units.find(x => x.uid === e.uid);
        this.pops.push({ x: p.x + (n % 2 ? 8 : -6), y: p.y - 16 * this.scaleOf(u) - 4 - n * 7, text: label, color, size: e.kind === 'crit' ? 11 : 8, t0: impactAt + n * 90, dur: 1100 });
      }
    }
    setTargets(uids) { this.targetable = new Set(uids); }
    loop() {
      if (this._dead) return;
      this.draw(performance.now());
      this._raf = requestAnimationFrame(() => this.loop());
    }
    unitOffset(u, now) {
      const m = this.motion.get(u.uid);
      const base = this.pos.get(u.uid);
      if (!m || now < m.t0) return { x: base.x, y: base.y, flash: false, alpha: u.dead && !m ? 0.0 : 1 };
      const k = Math.min(1, (now - m.t0) / m.dur);
      if (k >= 1 && m.kind !== 'ko') this.motion.delete(u.uid);
      if (m.kind === 'dash') {
        const p = Math.sin(Math.PI * k); const tx = m.to.x + (u.side === 'party' ? -14 : 14);
        return { x: base.x + (tx - base.x) * p * 0.85, y: base.y + (m.to.y - base.y) * p * 0.85 - Math.sin(Math.PI * k) * 6, flash: false, alpha: 1 };
      }
      if (m.kind === 'cast') return { x: base.x + (u.side === 'party' ? 4 : -4) * Math.sin(Math.PI * k), y: base.y - 3 * Math.sin(Math.PI * k), flash: false, alpha: 1 };
      if (m.kind === 'hit') return { x: base.x + (u.side === 'party' ? -1 : 1) * 5 * Math.sin(Math.PI * k) + (Math.random() - 0.5) * 2, y: base.y, flash: k < 0.5, alpha: 1 };
      if (m.kind === 'shake') return { x: base.x + (Math.random() - 0.5) * 4, y: base.y, flash: false, alpha: 1 };
      if (m.kind === 'ko') return { x: base.x, y: base.y + k * 4, flash: k < 0.2, alpha: 1 - k };
      return { x: base.x, y: base.y, flash: false, alpha: 1 };
    }
    draw(now) {
      const g = this.S.lctx, W = this.W, H = this.H, t = now - this.t0;
      sky(g, this.biome, W, H, t);
      for (const f of this.floor) { const s = this.iso(f.x, f.y, f.h); block(g, this.biome, f.path ? 'path' : 'top', s.x, s.y, 8 + f.h * STEP, f.v); }
      const list = [];
      for (const d of this.backDeco) { const s = this.iso(d.x, d.y, 1); list.push({ d: d.x + d.y - 5, f: () => sprite(g, d.key, s.x, s.y + 3, d.big ? 2 : 1.5) }); }
      const cur = this.B.current;
      for (const u of this.B.units) {
        const o = this.unitOffset(u, now);
        if (o.alpha <= 0.01) continue;
        const sc = this.scaleOf(u);
        const bob = u.dead ? 0 : Math.sin(t / 350 + u.uid.length + (u.side === 'enemy' ? 1.5 : 0)) * 1.2;
        list.push({ d: (o.y - this.oy) / (TH / 2) + 0.5, f: () => {
          g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(o.x, o.y + 1, 5 * sc, 2 * sc, 0, 0, Math.PI * 2); g.fill();
          if (cur === u.uid && !this.B.over) { g.strokeStyle = `rgba(255,207,74,${0.6 + 0.4 * Math.sin(t / 150)})`; g.beginPath(); g.ellipse(o.x, o.y + 1, 6 * sc, 2.6 * sc, 0, 0, Math.PI * 2); g.stroke(); }
          if (this.targetable.has(u.uid)) { g.strokeStyle = `rgba(59,232,255,${0.5 + 0.5 * Math.sin(t / 120)})`; g.beginPath(); g.ellipse(o.x, o.y + 1, 6.5 * sc, 3 * sc, 0, 0, Math.PI * 2); g.stroke(); }
          if (u.blocking) { g.fillStyle = 'rgba(120,180,255,.18)'; g.beginPath(); g.ellipse(o.x, o.y - 8 * sc, 8 * sc, 9 * sc, 0, 0, Math.PI * 2); g.fill(); }
          if (u.barrier > 0) { g.strokeStyle = 'rgba(120,220,255,.6)'; g.beginPath(); g.ellipse(o.x, o.y - 8 * sc, 8.5 * sc, 9.5 * sc, 0, 0, Math.PI * 2); g.stroke(); }
          if (u.frozen) { g.fillStyle = 'rgba(160,220,255,.35)'; g.fillRect(o.x - 6 * sc, o.y - 15 * sc, 12 * sc, 15 * sc); }
          sprite(g, this.o.spriteFor(u), o.x, o.y - bob, sc, { flip: u.side === 'enemy', flash: o.flash, alpha: o.alpha * (u.dead ? 0.4 : 1) });
          if (u.stunned) sprite(g, 'fx_dizzy', o.x, o.y - 16 * sc - 2 + Math.sin(t / 100) * 2, 0.75);
          if (u.rest > 0) sprite(g, 'fx_SLEEP', o.x + 6 * sc, o.y - 14 * sc, 0.75);
          if (u.burn > 0 && (Math.floor(t / 150) % 2)) sprite(g, 'fx_FIRE', o.x - 5 * sc, o.y - 4, 0.75);
          if (u.poison > 0) sprite(g, 'fx_POISON', o.x + 5 * sc, o.y - 4, 0.6);
        } });
      }
      list.sort((a, b) => a.d - b.d).forEach(o => o.f());
      // effects
      this.fx = this.fx.filter(f => now < f.t0 + f.dur);
      for (const f of this.fx) {
        if (now < f.t0) continue;
        const k = (now - f.t0) / f.dur;
        if (f.kind === 'proj') { const x = f.from.x + (f.to.x - f.from.x) * k, y = f.from.y - 18 + (f.to.y - f.from.y) * k - Math.sin(Math.PI * k) * 14; sprite(g, has(f.key) ? f.key : 'fx_star', x, y + 8, f.scale, { flip: f.to.x < f.from.x }); }
        else if (f.kind === 'burst') { sprite(g, has(f.key) ? f.key : 'fx_star', f.at.x, f.at.y - 6 + k * -6, f.scale * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.4))), { alpha: 1 - k * k }); }
        else if (f.kind === 'rise') { sprite(g, f.key, f.at.x, f.at.y - 30 - k * 18, f.scale, { alpha: 1 - k }); }
        else if (f.kind === 'hold') { sprite(g, f.key, f.at.x + 12, f.at.y - 14, f.scale, { alpha: 1 - k * k }); }
        else if (f.kind === 'aura') { g.strokeStyle = f.color; g.globalAlpha = 1 - k; g.lineWidth = 2; g.beginPath(); g.ellipse(f.at.x, f.at.y - 2, 8 + k * 16, 3 + k * 6, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; }
        else if (f.kind === 'flash') { g.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`; g.fillRect(0, 0, W, H); }
      }
      this.S.present();
      // HUD over sprites (display resolution)
      for (const u of this.B.units) {
        if (u.dead) continue;
        const p = this.pos.get(u.uid), sc = this.scaleOf(u);
        const top = p.y - 16 * sc - 9;
        const bw = u.isBoss ? 44 : 30;
        this.S.text(u.name.length > 18 ? u.name.slice(0, 17) + '…' : u.name, p.x, top - 1, { size: 5, color: u.side === 'party' ? '#fff' : '#ffc6d6' });
        this.S.bar(p.x - bw / 2, top + 1, bw, 2.2, u.hp / u.maxHp, u.hp / u.maxHp < 0.3 ? '#ff4d4d' : '#38d47a');
        this.S.bar(p.x - bw / 2, top + 4, bw, 1.3, Math.min(1, u.stamina / 100), '#3d9bff');
      }
      this.pops = this.pops.filter(pp => now < pp.t0 + pp.dur);
      for (const pp of this.pops) {
        if (now < pp.t0) continue;
        const k = (now - pp.t0) / pp.dur;
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1;
        this.S.text(pp.text, pp.x, pp.y - k * 14, { size: pp.size * pop, color: pp.color, alpha: k > 0.7 ? (1 - k) / 0.3 : 1 });
      }
    }
    destroy() {
      this._dead = true; cancelAnimationFrame(this._raf);
      this.S.canvas.removeEventListener('click', this._click);
      this.S.canvas.removeEventListener('mousemove', this._move);
      root.removeEventListener('resize', this._resize);
      if (this._ro) this._ro.disconnect();
    }
  }

  /** Draw a sprite into a small standalone canvas (for HTML portraits). */
  function portrait(key, size = 48, flip = false) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    c.style.width = c.style.height = size + 'px'; c.className = 'px';
    const draw = () => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; sprite(g, key, 8, 16, 1, { flip }); };
    onReady(draw);
    return c;
  }
  /** CSS background style for a sprite (used in HTML lists). */
  function spriteCss(key, size = 32) {
    const f = frame(key); if (!f) return '';
    const sc = size / 16;
    return `background-image:url(assets/sprites.png);background-position:-${f[0] * sc}px -${f[1] * sc}px;background-size:${256 * sc}px auto;width:${size}px;height:${size}px;image-rendering:pixelated;`;
  }

  root.AVRender = { BattleScene, portrait, spriteCss, has, onReady, BIOMES };
})(window);
