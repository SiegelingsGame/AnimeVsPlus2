/* ANIME VS+ Adventure — ground art for the open world.
 * One pixel painter for both views: js/explore.js draws its tiles one by one, js/world3d.js paints each 16x16 chunk once
 * onto a texture. Borders come from AVWorldGeography.edges, so grass, sand and snow grow over each other the same way in
 * 2D, in 3D and on the World map.
 * Godot: a TileSet with one terrain per look; `fringe` is its terrain-peering overlay, `water` an animated tile. */
(function (root) {
  'use strict';
  const GEO = root.AVWorldGeography, W = root.AVWorld;
  if (!GEO || !W) return;
  const K = W.K;

  /** g: main, dark speck, light speck, border. tall: tufts dark, mid, light. rock: top, light, side, dark side. */
  const COLORS = {
    outskirts: { g: ['#6fae4e', '#5f9d43', '#86c05c', '#437a36'], tall: ['#3d7a35', '#55963f', '#8cc75a'], road: ['#cfae78', '#b9955f', '#e2c793'], rock: ['#8d8a72', '#a9a68a', '#7d6c57', '#5f5143'], mark: 'grass' },
    meadow: { g: ['#8fc058', '#7eb04b', '#a6d169', '#5c9140'], tall: ['#5e9a3e', '#76ad48', '#b5d970'], road: ['#d9bb82', '#c4a268', '#ead09c'], rock: ['#98947a', '#b3ae92', '#87745c', '#665747'], mark: 'grass' },
    grove: { g: ['#4b8a54', '#3e7a49', '#5f9d62', '#2c5f3c'], tall: ['#28593a', '#3b7447', '#6cab66'], road: ['#b99f70', '#a38a5d', '#cdb486'], rock: ['#7a816c', '#949b83', '#69604f', '#4f483c'], mark: 'grass' },
    heath: { g: ['#9aa86f', '#87965f', '#aebb82', '#6d7a4d'], tall: ['#6d7848', '#8c8d5a', '#b99bb0'], road: ['#cbb184', '#b4996d', '#dcc59b'], rock: ['#93917f', '#adab98', '#7c7262', '#5d564b'], mark: 'grass' },
    steppe: { g: ['#c6b766', '#b3a357', '#d6c97d', '#92853f'], tall: ['#8f8a3e', '#aaa04a', '#dccb7c'], road: ['#d6b579', '#c09c61', '#e7cb95'], rock: ['#a8946b', '#c0ad82', '#92754f', '#6f583c'], mark: 'grass' },
    moor: { g: ['#747d6a', '#66705e', '#858e79', '#515a4b'], tall: ['#4d5848', '#647058', '#98a17f'], road: ['#b5a184', '#9d8a70', '#c8b698'], rock: ['#77766d', '#8f8e84', '#645d57', '#494440'], mark: 'grass' },
    coast: { g: ['#c2c47c', '#aeb36c', '#d3d592', '#8c9455'], tall: ['#7f9450', '#9bab60', '#d3d98c'], road: ['#dcc290', '#c7ab78', '#ecd6a8'], rock: ['#a69c82', '#bfb59b', '#8d7c65', '#6c5e4d'], mark: 'grass' },
    beach: { g: ['#ecd9a4', '#e0ca92', '#f6e8bd', '#c9ae78'], tall: ['#a8a25c', '#c0b56c', '#e2d795'], road: ['#dcc290', '#c7ab78', '#ecd6a8'], rock: ['#b0a184', '#c9ba9c', '#967f63', '#725f4a'], mark: 'sand' },
    highlands: { g: ['#8f9f7f', '#7e8e71', '#a3b192', '#64745b'], tall: ['#627659', '#7a8c69', '#b4c19c'], road: ['#c0ad8c', '#a99676', '#d2c1a1'], rock: ['#8e928c', '#a9ada6', '#747470', '#565653'], mark: 'grass' },
    marsh: { g: ['#64865e', '#567752', '#779a6d', '#3f5f43'], tall: ['#395f40', '#4f7a4e', '#93b378'], road: ['#ae9a72', '#98845f', '#c2ae86'], rock: ['#77806c', '#8f9983', '#645f50', '#4a473d'], mark: 'grass' },
    ember: { g: ['#e7bf78', '#dcb069', '#f1d092', '#c39551'], tall: ['#a88f45', '#c0a552', '#dfc877'], road: ['#cf9f63', '#bb8a50', '#dfb57c'], rock: ['#c78f5c', '#dda874', '#a9683f', '#7f4b30'], mark: 'sand' },
    volcanic: { g: ['#6d5b54', '#5e4e49', '#7d6a61', '#483b39'], tall: ['#5a4038', '#7d5140', '#a8694a'], road: ['#b08a66', '#997553', '#c29e79'], rock: ['#655752', '#7e6e66', '#4d4140', '#352d2e'], mark: 'ash' },
    frost: { g: ['#eaf3fb', '#dbe8f4', '#fbfeff', '#b3cbe0'], tall: ['#9db9d0', '#bdd3e5', '#ffffff'], road: ['#cbbfae', '#b7aa99', '#ddd3c4'], rock: ['#e8f0f7', '#ffffff', '#8b9db3', '#66788f'], mark: 'snow' },
    storm: { g: ['#646a80', '#585e73', '#72788f', '#454a5e'], tall: ['#486a4c', '#5b8059', '#7ba46e'], road: ['#4a4f66', '#41465b', '#565c74'], rock: ['#5c6178', '#71778f', '#454a5e', '#323648'], mark: 'ash' },
    abyss: { g: ['#554a66', '#4a4059', '#625776', '#383046'], tall: ['#3f3650', '#63506f', '#8a739a'], road: ['#a897a8', '#917f94', '#bcacbb'], rock: ['#574d68', '#6c617f', '#413850', '#2e273a'], mark: 'ash' },
    crypt: { g: ['#666679', '#59596b', '#747488', '#454556'], tall: ['#4c4d5c', '#6a6a77', '#8e8d97'], road: ['#b1a3a4', '#998b8f', '#c5b8b7'], rock: ['#6b6b79', '#83838f', '#54535f', '#3d3c47'], mark: 'ash' },
    rift: { g: ['#5b58a3', '#4e4b94', '#6b68b5', '#3b3876'], tall: ['#4b6fb8', '#679ada', '#9cc8f2'], road: ['#d2c6f2', '#bcaee4', '#e6dffc'], rock: ['#5d5a9c', '#7572b6', '#443f82', '#2f2c61'], mark: 'star' },
    cave: { g: ['#7a7268', '#6d655c', '#898176', '#564f48'], tall: ['#5c5a4a', '#74705c', '#928c72'], road: ['#b8a78c', '#a19176', '#cabaa0'], rock: ['#7d766c', '#969085', '#635b53', '#49433d'], mark: 'ash' },
    ruins: { g: ['#8d8b7a', '#7e7c6d', '#9e9c8a', '#636254'], tall: ['#68704f', '#828a63', '#a8ae82'], road: ['#bfae8d', '#a99878', '#d2c2a2'], rock: ['#8a887a', '#a3a193', '#6f6a5e', '#524e46'], mark: 'ash' },
  };
  const WATER = [{ c: '#5fb7cf', d: '#54a9c4', l: '#8fd6e0' }, { c: '#3f93bd', d: '#3886b0', l: '#5facd0' }, { c: '#2f7aa9', d: '#2a709d', l: '#4590bc' }];
  const FOAM = '#e4f6f2';

  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const code = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  /** Painter for tiles of w x h pixels. */
  function painter(w, h) {
    const cache = new Map();
    const make = (key, paint) => {
      let c = cache.get(key); if (c) return c;
      c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      paint((color, x, y, a = 1, b = 1) => { g.fillStyle = color; g.fillRect(x, y, a, b); }, rng(code(key)), g); cache.set(key, c); return c;
    };
    const specks = (put, r, P, kind, few = 1) => {
      const spot = () => [Math.floor(r() * (w - 2)), 1 + Math.floor(r() * (h - 3))];
      const n = kind === 'grass' ? 7 : 5;
      for (let i = 0; i < n * few; i++) {
        const [x, y] = spot();
        if (kind === 'grass') { put(P.g[1], x, y, 1, 2); if (i % 2) put(P.g[2], x + 1, y - 1, 1, 2); }
        else if (kind === 'sand') put(i % 2 ? P.g[1] : P.g[2], x, y, 3 + Math.floor(r() * 3), 1);
        else if (kind === 'snow') put(i % 3 ? P.g[1] : P.g[2], x, y, 2 + Math.floor(r() * 3), 1);
        else if (kind === 'star') put(i % 3 ? P.g[1] : '#c9c4ff', x, y, i % 3 ? 2 : 1, 1);
        else { put(P.g[1], x, y, 2, 1); if (i % 2) put(P.g[2], x + 1, y - 1, 1, 1); }
      }
    };
    /** Open ground, tall grass or a woodland floor. */
    const ground = (look, kind, v) => make(`g|${look}|${kind}|${v}`, (put, r) => {
      const P = COLORS[look]; put(P.g[0], 0, 0, w, h);
      if (v || kind !== K.GROUND) specks(put, r, P, P.mark, v === 3 ? 0.4 : 1);
      if (kind === K.TALL) for (let i = 0; i < 6; i++) { const x = 1 + (i % 3) * 5 + Math.floor(r() * 3), y = Math.floor(h * (i < 3 ? 0.42 : 0.9)) - Math.floor(r() * 2); put(P.tall[0], x, y - 3, 1, 4); put(P.tall[1], x + 1, y - 5, 1, 6); put(P.tall[2], x + 2, y - 3, 1, 3); put(P.tall[0], x + 3, y - 1, 1, 2); }
      if (kind === K.FOREST) for (let i = 0; i < 9; i++) put(i % 3 ? P.tall[0] : P.g[1], Math.floor(r() * (w - 2)), Math.floor(r() * (h - 1)), 2, 1);
    });
    const road = (look, cls, v) => make(`r|${look}|${cls}|${v}`, (put, r) => {
      const c = COLORS[look].road; put(c[0], 0, 0, w, h);
      for (let i = 0; i < 6; i++) put(i % 3 ? c[1] : c[2], Math.floor(r() * (w - 3)), Math.floor(r() * (h - 1)), 1 + Math.floor(r() * 3), 1);
      if (cls === 3 && v % 2) { const x = 2 + Math.floor(r() * 8), y = 2 + Math.floor(r() * (h - 7)); put(c[1], x, y + 1, 5, 3); put(c[2], x, y, 5, 3); }
    });
    const water = (band, v, frame) => make(`w|${band}|${v}|${frame}`, (put, r) => {
      const c = WATER[band]; put(c.c, 0, 0, w, h);
      for (let i = 0; i < 3; i++) put(c.d, Math.floor(r() * (w - 5)), Math.floor(r() * h), 5, 1);
      if (v < 2) for (let i = 0; i < 2 - v; i++) put(c.l, (Math.floor(r() * (w - 4)) + frame * 2) % (w - 3), 1 + Math.floor(r() * (h - 2)), 3, 1);
    });
    const bridge = (across, v) => make(`b|${across}|${v}`, (put) => {   // boards lie across the way you walk
      put('#a9794c', 0, 0, w, h);
      if (across) { for (let x = 0; x < w; x += 4) { put('#7d5233', x, 0, 1, h); put('#c08f5e', x + 1, 0, 1, h); } put('#5e3d27', 0, 0, w, 1); put('#5e3d27', 0, h - 2, w, 2); put('#d3a572', 0, 1, w, 1); }
      else { for (let y = 0; y < h; y += 4) { put('#7d5233', 0, y, w, 1); put('#c08f5e', 0, y + 1, w, 1); } put('#5e3d27', 0, 0, 2, h); put('#5e3d27', w - 2, 0, 2, h); }
    });
    const rock = (look, v) => make(`c|${look}|${v}`, (put, r) => {
      const c = COLORS[look].rock; put(c[0], 0, 0, w, h);
      for (let i = 0; i < 3; i++) { const x = Math.floor(r() * (w - 5)), y = Math.floor(r() * (h - 2)); put(c[1], x, y, 4 + Math.floor(r() * 3), 1); put(c[2], x + 1, y + 1, 3, 1); }
    });
    /** Layered rock face, any height. */
    const face = (look, v, tall) => { const key = `f|${look}|${v}|${tall}`; let c = cache.get(key); if (c) return c; c = document.createElement('canvas'); c.width = w; c.height = tall; const g = c.getContext('2d'), r = rng(code(key)), P = COLORS[look].rock; g.fillStyle = P[2]; g.fillRect(0, 0, w, tall); for (let y = 2; y < tall; y += 4) { g.fillStyle = P[3]; g.fillRect(Math.floor(r() * 5), y + Math.floor(r() * 2), 6 + Math.floor(r() * 8), 1); } g.fillStyle = P[1]; g.fillRect(0, 0, w, 1); cache.set(key, c); return c; };

    /** Is pixel (x, y) covered by ground growing in from the sides in `mask`? */
    const reach = (mask, wave, deep, x, y) => {
      const X = x + 0.5, Y = y + 0.5, d = (t, s) => deep + wave[(t + s * 5) & 15];
      if (mask & 1 && Y < d(x, 0) || mask & 4 && h - Y < d(x, 1) || mask & 8 && X < d(y, 2) || mask & 2 && w - X < d(y, 3)) return true;
      const R = deep + 1.6, round = (a, b) => (a - R - 1) ** 2 + (b - R - 1) ** 2 > (R + 1) ** 2 && a < R + 1 && b < R + 1;   // fills the inside of a corner
      if ((mask & 9) === 9 && round(X - 1, Y - 1) || (mask & 3) === 3 && round(w - X - 1, Y - 1) || (mask & 12) === 12 && round(X - 1, h - Y - 1) || (mask & 6) === 6 && round(w - X - 1, h - Y - 1)) return true;
      const q = (a, b) => a * a + b * b < (deep + 1) ** 2;
      return !!(mask & 128 && q(X, Y) || mask & 16 && q(w - X, Y) || mask & 64 && q(X, h - Y) || mask & 32 && q(w - X, h - Y));
    };
    const WAVES = [0, 1, 2, 3].map(v => { const r = rng(77 + v), a = Array.from({ length: 16 }, () => r() * 2.6 - 0.9); return a.map((n, i) => i < 2 || i > 13 ? 0.3 : (n + a[(i + 1) & 15]) / 2); });
    /** Ground of one look growing over the tile's edges. kind: 'over' land, 'road', 'shore'. */
    const fringe = (look, mask, v, kind) => make(`e|${look}|${mask}|${v}|${kind}`, (put, r) => {
      const P = COLORS[look], deep = kind === 'trail' ? 3.6 : kind === 'road' ? 1.8 : kind === 'shore' ? 1.4 : 3, wave = WAVES[v];
      const on = (x, y) => x < 0 || y < 0 || x >= w || y >= h || reach(mask, wave, deep, x, y);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!on(x, y)) continue; const lip = !on(x, y + 1) || !on(x + 1, y) || !on(x - 1, y) || !on(x, y - 1);
        put(lip ? kind === 'shore' ? P.g[3] : P.g[1] : r() < 0.1 ? P.g[2] : P.g[0], x, y);
        if (lip && kind !== 'shore' && !on(x, y + 1) && y + 1 < h) put('rgba(40,30,30,.16)', x, y + 1);
      }
    });
    /** Surf outside the shore; it breathes over three frames. */
    const surf = (mask, v, frame) => make(`s|${mask}|${v}|${frame}`, (put) => {
      const wave = WAVES[v], out = 3.6 + frame * 0.7;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (reach(mask, wave, out, x, y)) put(!reach(mask, wave, out - 1, x, y) ? FOAM : 'rgba(150,220,222,.55)', x, y);
    });
    const deepen = (band, mask, v) => make(`d|${band}|${mask}|${v}`, (put) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (reach(mask, WAVES[v], 3.4, x, y)) put(WATER[band].c, x, y); });
    const shade = (mask, v) => make(`t|${mask}|${v}`, (put) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!mask || !reach(mask, WAVES[v], 2.4, x, y)) put('rgba(18,34,38,.26)', x, y); });
    const kerb = (mask, v) => make(`k|${mask}|${v}`, (put, r) => {   // edge stones of a high road
      const stone = (x, y) => { put('rgba(50,40,40,.35)', x, y + 1, 3, 2); put('#d9d2c2', x, y, 3, 2); put('#f3eee0', x, y, 2, 1); };
      if (mask & 1) stone(3 + Math.floor(r() * 8), 2); if (mask & 4) stone(3 + Math.floor(r() * 8), h - 5); if (mask & 8) stone(2, 2 + Math.floor(r() * (h - 6))); if (mask & 2) stone(w - 5, 2 + Math.floor(r() * (h - 6)));
    });

    /** Everything on the ground at tile (x, y), drawn at (px, py). frame animates water. */
    function tile(g, m, x, y, px, py, frame = 0) {
      const i = y * m.w + x, info = facts(m, i, x, y), look = info.look, v = info.v;
      if (info.t === K.WATER) {
        g.drawImage(water(info.band, v, frame), px, py);
        if (info.shoal) g.drawImage(deepen(info.band - 1, info.shoal, v), px, py);
        if (info.land) g.drawImage(surf(info.land, v, frame), px, py);
      } else if (info.t === K.ROAD || info.t === K.GATE) g.drawImage(road(look, info.cls, v), px, py);
      else if (info.t === K.BRIDGE) g.drawImage(bridge(info.across, 0), px, py);
      else if (info.t === K.CLIFF) g.drawImage(rock(look, v), px, py);
      else { g.drawImage(ground(look, info.t, v), px, py); }
      const kind = info.t === K.WATER ? 'shore' : info.t === K.ROAD ? info.cls === 1 ? 'trail' : 'road' : 'over';
      for (const e of info.edges) g.drawImage(fringe(e.look, e.mask, v, kind), px, py);
      if (info.kerb) g.drawImage(kerb(info.kerb, v), px, py);
      if (info.t === K.FOREST) g.drawImage(shade(info.clear, v), px, py);
    }
    /** Loose blades that cover the feet of someone standing in tall grass. */
    const tuft = look => make(`u|${look}`, (put, r) => { const P = COLORS[look].tall; for (let i = 0; i < 5; i++) { const x = 2 + i * 3, y = 6 + Math.floor(r() * 3); put(P[0], x, y, 1, h - y); put(P[i % 2 + 1], x + 1, y + 1, 1, h - y - 1); } });
    return { tile, ground, face, rock, tuft };
  }

  /** What a tile needs for drawing, worked out once per tile. */
  function facts(m, i, x, y) {
    const store = m.groundFacts || (m.groundFacts = new Array(m.tiles.length)); if (store[i]) return store[i];
    const w = m.w, t = GEO.surface(m, i, K), at = (a, b) => a < 0 || b < 0 || a >= w || b >= m.h ? -1 : b * w + a, kind = (a, b) => { const j = at(a, b); return j < 0 ? K.WATER : GEO.surface(m, j, K); };
    const f = { t, look: GEO.LOOKS[m.tileLook[i]], v: m.variant[i] & 3, cls: m.tileRoad[i], edges: GEO.edges(m, x, y, K), band: 0, shoal: 0, land: 0, kerb: 0, clear: 0, across: false };
    const mask = test => { let b = 0; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, c], n) => { if (test(x + a, y + c)) b |= 1 << n; }); [[1, -1, 3], [1, 1, 6], [-1, 1, 12], [-1, -1, 9]].forEach(([a, c, sides], n) => { if (!(b & sides) && test(x + a, y + c)) b |= 16 << n; }); return b; };
    if (t === K.WATER) {
      const band = j => j < 0 ? 2 : m.elevation[j] < -9 ? 2 : m.elevation[j] < -3.5 ? 1 : 0;
      f.band = band(i); f.land = mask((a, b) => { const k = kind(a, b); return k !== K.WATER && k !== K.BRIDGE; });
      if (f.band) f.shoal = mask((a, b) => kind(a, b) === K.WATER && band(at(a, b)) < f.band);
    } else if (t === K.BRIDGE) { const way = (a, b) => { const k = kind(a, b); return k === K.ROAD || k === K.BRIDGE || k === K.PLAZA; }; f.across = way(x - 1, y) || way(x + 1, y); }
    else if (t === K.FOREST) f.clear = mask((a, b) => kind(a, b) !== K.FOREST && kind(a, b) !== K.CLIFF);
    else if (t === K.ROAD && f.cls === 3 && (x * 7 + y * 3) % 2 === 0) f.kerb = mask((a, b) => { const k = kind(a, b); return k === K.GROUND || k === K.TALL || k === K.FOREST; }) & 15;
    return store[i] = f;
  }

  root.AVWorldGround = { COLORS, WATER, FOAM, painter, facts };
})(window);
