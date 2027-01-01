/* ANIME VS+ Adventure — the open world drawn as a paper map, and the layout of names on every map.
 * The sheet is drawn from the same tiles the player walks on, so it can't disagree with the world. Names come from
 * AVWorldGeography.mapModel. js/explore.js puts pins, the goal and the player on top.
 * Godot: draw the sheet once into an ImageTexture for a TextureRect; names are Labels placed by the same `layout`. */
(function (root) {
  'use strict';
  const GEO = root.AVWorldGeography, W = root.AVWorld, Ground = root.AVWorldGround;
  if (!GEO || !W || !Ground) return;
  const K = W.K, INK = '#2a0f4a', PAPER = '#fbf1d9';
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return p.map((v, i) => Math.round(v + (q[i] - v) * k)); };
  const css = c => `rgb(${c.join()})`;

  // ---------------------------------------------------------------- what each tile is on paper
  const WET = 250, TOWN = 249, HOUSE = 248, BRIDGE = 247, GATE = 246, NONE = 245;
  const facts = new WeakMap();
  /** Once per map: a colour class and the distance to land for each tile, and the inks. */
  function read(m) {
    if (facts.has(m)) return facts.get(m);
    const n = m.w * m.h, kind = new Uint8Array(n), off = new Float32Array(n), inks = [];
    GEO.LOOKS.forEach((name, i) => {
      const c = Ground.COLORS[name] || Ground.COLORS.outskirts;
      inks[i * 4] = mix(c.g[0], PAPER, 0.3); inks[i * 4 + 1] = mix(c.rock[0], PAPER, 0.22); inks[i * 4 + 2] = mix(c.tall[1], PAPER, 0.24); inks[i * 4 + 3] = mix(c.road[0], PAPER, 0.4);
    });
    inks[WET] = rgb('#9fd6dc'); inks[TOWN] = rgb('#d9cdea'); inks[HOUSE] = rgb('#8f7fae'); inks[BRIDGE] = rgb('#b98755'); inks[GATE] = rgb('#ff4fa7'); inks[NONE] = rgb('#5a4a72');
    for (let i = 0; i < n; i++) {
      const t = m.tiles[i], look = (m.tileLook[i] || 0) * 4;
      kind[i] = t === K.WATER ? WET : t === K.VOID ? NONE : t === K.CLIFF ? look + 1 : t === K.FOREST ? look + 2 : t === K.ROAD || m.tileRoad[i] ? look + 3 : t === K.PLAZA || t === K.FLOOR ? TOWN : t === K.BLDG || t === K.WALL ? HOUSE : t === K.BRIDGE ? BRIDGE : t === K.GATE ? GATE : look;
      off[i] = t === K.WATER || t === K.BRIDGE ? 99 : 0;
    }
    // two sweeps give each water tile its distance to land
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = y * m.w + x; if (!off[i]) continue; if (x) off[i] = Math.min(off[i], off[i - 1] + 1); if (y) { off[i] = Math.min(off[i], off[i - m.w] + 1); if (x) off[i] = Math.min(off[i], off[i - m.w - 1] + 1.4); if (x < m.w - 1) off[i] = Math.min(off[i], off[i - m.w + 1] + 1.4); } }
    for (let y = m.h - 1; y >= 0; y--) for (let x = m.w - 1; x >= 0; x--) { const i = y * m.w + x; if (!off[i]) continue; if (x < m.w - 1) off[i] = Math.min(off[i], off[i + 1] + 1); if (y < m.h - 1) { off[i] = Math.min(off[i], off[i + m.w] + 1); if (x) off[i] = Math.min(off[i], off[i + m.w - 1] + 1.4); if (x < m.w - 1) off[i] = Math.min(off[i], off[i + m.w + 1] + 1.4); } }
    const trees = new Uint8Array(n); for (const o of m.objs) if (o.tree) trees[o.y * m.w + o.x] = 1;
    const f = { kind, off, inks, trees, sheets: new Map() }; facts.set(m, f); return f;
  }

  // ---------------------------------------------------------------- the sheet
  /** Flat inked ground for a window of the world, `s` pixels per tile. Borders are rounded by weighing the four nearest tiles. */
  function wash(m, view, s) {
    const { kind, off, inks } = read(m), w = view.w * s, h = view.h * s, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), out = new Uint32Array(img.data.buffer), wet = new Uint8Array(w * h);
    const pack = q => (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0, flat = new Uint32Array(256); inks.forEach((q, i) => { flat[i] = pack(q); });
    const SEA = ['#a9dce0', '#93cdd8', '#7fbdce'].map(x => pack(rgb(x))), LINE = pack(rgb('#6aa9bd')), COAST = pack(rgb(INK)), SURF = pack(rgb('#d9f1ee'));
    const xs = new Int32Array(w), us = new Float32Array(w);
    for (let x = 0; x < w; x++) { const t = view.x + (x + 0.5) / s - 0.5; xs[x] = Math.floor(t); us[x] = t - xs[x]; }
    const at = (x, y) => (y < 0 ? 0 : y >= m.h ? m.h - 1 : y) * m.w + (x < 0 ? 0 : x >= m.w ? m.w - 1 : x);
    for (let y = 0; y < h; y++) {
      const ty = view.y + (y + 0.5) / s - 0.5, yi = Math.floor(ty), v = ty - yi;
      for (let x = 0; x < w; x++) {
        const xi = xs[x], u = us[x], p = y * w + x, i0 = at(xi, yi), i1 = at(xi + 1, yi), i2 = at(xi, yi + 1), i3 = at(xi + 1, yi + 1);
        const a = kind[i0], b = kind[i1], d = kind[i2], e = kind[i3], wa = (1 - u) * (1 - v), wb = u * (1 - v), wd = (1 - u) * v, we = u * v;
        if (a === b && b === d && d === e && a !== WET) { out[p] = flat[a]; continue; }
        const sea = (a === WET ? wa : 0) + (b === WET ? wb : 0) + (d === WET ? wd : 0) + (e === WET ? we : 0);
        if (sea > 0.5) {
          wet[p] = 1; const q = off[i0] * wa + off[i1] * wb + off[i2] * wd + off[i3] * we;
          out[p] = Math.abs(q - 3.2) < 0.55 / s || Math.abs(q - 5.6) < 0.5 / s ? LINE : q < 1.1 ? SURF : SEA[q < 3.2 ? 0 : q < 9 ? 1 : 2]; continue;
        }
        let best = -1, pick = 0; const K4 = [a, b, d, e], W4 = [wa, wb, wd, we];
        for (let j = 0; j < 4; j++) { if (K4[j] === WET) continue; let sum = 0; for (let k = 0; k < 4; k++) if (K4[k] === K4[j]) sum += W4[k]; if (sum > best) { best = sum; pick = K4[j]; } }
        out[p] = flat[pick];
      }
    }
    const thick = s > 5 ? 2 : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (wet[p]) continue; if ((x >= thick && wet[p - thick]) || (x < w - thick && wet[p + thick]) || (y >= thick && wet[p - thick * w]) || (y < h - thick && wet[p + thick * w])) out[p] = COAST; }
    g.putImageData(img, 0, 0); return c;
  }

  function peak(g, x, y, r, col, snow) {
    const ink = Math.max(1, r * 0.13); g.lineJoin = 'round';
    g.fillStyle = css(mix(css2hex(col), '#ffffff', 0.22)); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * 0.1, y - r * 1.35); g.lineTo(x + r, y); g.closePath(); g.fill();
    g.fillStyle = css(mix(css2hex(col), INK, 0.3)); g.beginPath(); g.moveTo(x - r * 0.1, y - r * 1.35); g.lineTo(x + r, y); g.lineTo(x + r * 0.15, y); g.lineTo(x + r * 0.22, y - r * 0.6); g.closePath(); g.fill();
    if (snow) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - r * 0.1, y - r * 1.35); g.lineTo(x - r * 0.45, y - r * 0.82); g.lineTo(x - r * 0.12, y - r * 0.92); g.lineTo(x + r * 0.28, y - r * 0.8); g.closePath(); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = ink; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * 0.1, y - r * 1.35); g.lineTo(x + r, y); g.stroke();
  }
  const css2hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  function tree(g, x, y, r, col, pine) {
    g.fillStyle = INK; g.fillRect(x - r * 0.14, y - r * 0.5, Math.max(1, r * 0.28), r * 0.5);
    g.lineWidth = Math.max(1, r * 0.2); g.strokeStyle = INK; g.fillStyle = css(col); g.beginPath();
    if (pine) { g.moveTo(x - r * 0.65, y - r * 0.4); g.lineTo(x, y - r * 1.9); g.lineTo(x + r * 0.65, y - r * 0.4); g.closePath(); } else g.arc(x, y - r * 1.1, r * 0.72, 0, 7);
    g.stroke(); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - r * 0.35, y - r * 1.45, r * 0.32, r * 0.32);
  }
  /** Peaks, trees and road lines over the wash. One glyph stands for a block of tiles; close up, for each tree. */
  function glyphs(g, m, view, s) {
    const { kind, inks, trees } = read(m), near = GEO.noise(77, 1), step = s < 4 ? 7 : s < 9 ? 4 : 3, copse = s < 4 ? 5 : s < 9 ? 3 : 1, frost = GEO.LOOKS.indexOf('frost'), X = x => (x - view.x + 0.5) * s, Y = y => (y - view.y + 0.5) * s;
    // high roads and trails: a cream line on ink
    g.lineJoin = g.lineCap = 'round';
    for (const [color, wide] of [[INK, 2.6], ['#ffeec2', 1.3]]) { g.strokeStyle = color; g.lineWidth = wide * (s < 4 ? 1.15 : s < 9 ? 2 : 3.4); for (const { line } of GEO.mapModel(m).highRoads) { g.beginPath(); line.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); } }
    const all = [];
    const scan = (size, fn) => { for (let y = Math.floor(view.y / size) * size; y < view.y + view.h; y += size) for (let x = Math.floor(view.x / size) * size; x < view.x + view.w; x += size) fn(x, y); };
    const count = (x, y, size, test) => { let n = 0, last = -1; for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) { if (i < 0 || j < 0 || i >= m.w || j >= m.h) continue; const t = j * m.w + i; if (test(t)) { n++; last = t; } } return [n / size / size, last]; };
    scan(step, (x, y) => {
      const [share, i] = count(x, y, step, t => kind[t] < 200 && (kind[t] & 3) === 1); if (share < 0.42) return;
      const r = near(x + 3.5, y + 1.5); all.push([y + step * 0.95, () => peak(g, X(x + step * (0.35 + r * 0.3)), Y(y + step * 0.9), step * s * (0.4 + r * 0.22), inks[kind[i]], kind[i] >> 2 === frost || share > 0.9 && r > 0.6)]);
    });
    scan(copse, (x, y) => {
      const [share, i] = count(x, y, copse, t => trees[t] || kind[t] < 200 && (kind[t] & 3) === 2 && (copse > 1 || t % 3 === 0)); if (share < (copse > 3 ? 0.36 : copse > 1 ? 0.3 : 0.5)) return;
      const r = near(x + 9.5, y + 4.5), look = m.tileLook[i], name = GEO.LOOKS[look]; all.push([y + copse * 0.8, () => tree(g, X(x + copse * (0.3 + r * 0.4)), Y(y + copse * 0.8), Math.max(2.6, copse * s * (copse > 1 ? 0.34 : 0.6)), inks[look * 4 + 2], ['frost', 'grove', 'highlands', 'abyss', 'crypt'].includes(name))]);
    });
    all.sort((a, b) => a[0] - b[0]); for (const [, draw] of all) draw();
    const size = s < 4 ? 58 : s < 9 ? 84 : 6 * s;
    // the story battles' places. The World map marks only the ones that matter now, on top
    if (s >= 4) { const own = s < 9 ? 68 : 5.6 * s; for (const p of m.places || []) { const art = root.AVCustom?.source(p.key); if (!art) continue; const w = own * p.size; g.drawImage(art, X(p.x) - w / 2, Y(p.y) + own * 0.1 - w, w, w); } }
    for (const l of m.landmarks) { const art = root.AVCustom?.source(l.key); if (art) g.drawImage(art, X(l.x) - size / 2, Y(l.y) - size * 0.94, size, size); }
  }
  /** A finished sheet for a window. The World sheet is kept; the last few closer ones too. */
  function sheet(m, view, s) {
    const { sheets } = read(m), key = `${view.x},${view.y},${view.w},${view.h}:${s}`; let c = sheets.get(key);
    if (!c) { c = wash(m, view, s); glyphs(c.getContext('2d'), m, view, s); sheets.set(key, c); const close = [...sheets.keys()].filter(k => !k.startsWith(`0,0,${m.w},`)); if (close.length > 3) sheets.delete(close[0]); }
    return c;
  }
  /** Ground without glyphs for the corner map, two pixels a tile. */
  function base(m) { const f = read(m); return f.base ||= wash(m, { x: 0, y: 0, w: m.w, h: m.h }, 2); }

  // ---------------------------------------------------------------- the unseen part
  const fogs = new Map(), ragged = GEO.noise(9401, 1);
  /** Blank parchment over what the player has not seen (reader: AVMapMemory.reader), with a torn, inked edge. Transparent elsewhere.
   *  Works for any map, open or in the corner. Godot: one ImageTexture over the sheet, redrawn when the reader changes. */
  function fog(m, reader, view, width, height, key = width > 200 ? 'open' : 'corner') {
    const old = fogs.get(key), stamp = `${m.id}:${view.x},${view.y},${view.w},${view.h}:${width}x${height}`;
    if (old && old.stamp === stamp && old.reader === reader) return old.c;
    const w = Math.min(width, 440), h = Math.max(1, Math.round(height * w / width)), c = old?.c || document.createElement('canvas'); c.width = width; c.height = height;
    const small = document.createElement('canvas'); small.width = w; small.height = h; const q = small.getContext('2d'), img = q.createImageData(w, h), out = new Uint32Array(img.data.buffer), blank = new Uint8Array(w * h);
    const { cell, wide, high, seen, veil } = reader, at = (x, y) => seen[Math.max(0, Math.min(high - 1, y)) * wide + Math.max(0, Math.min(wide - 1, x))], tile = view.w / w;
    for (let y = 0, p = 0; y < h; y++) {
      const v = (view.y + (y + 0.5) * tile) / cell - 0.5, yi = Math.floor(v), b = v - yi;
      for (let x = 0; x < w; x++, p++) {
        const u = (view.x + (x + 0.5) * tile) / cell - 0.5, xi = Math.floor(u), a = u - xi, s0 = at(xi, yi), s1 = at(xi + 1, yi), s2 = at(xi, yi + 1), s3 = at(xi + 1, yi + 1), sum = s0 + s1 + s2 + s3;
        blank[p] = sum === 4 ? 0 : !sum ? 1 : s0 * (1 - a) * (1 - b) + s1 * a * (1 - b) + s2 * (1 - a) * b + s3 * a * b + (ragged(u * 1.7, v * 1.7) - 0.5) * 0.5 < 0.5 ? 1 : 0;
      }
    }
    const pack = ([r, g, b], alpha) => (Math.round(alpha * 255) << 24 | b << 16 | g << 8 | r) >>> 0, paper = pack(rgb('#f1e2bf'), veil), fibre = pack(rgb('#e3cf9f'), veil), rim = pack(rgb('#c9ab74'), Math.max(veil, 0.9)), ink = pack(rgb(INK), 1);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
      if (!blank[p]) continue; const open = (dx, dy) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < w && Y < h && !blank[Y * w + X]; };
      const X = Math.round(view.x / tile) + x, Y = Math.round(view.y / tile) + y;   // the grain belongs to the map, so it does not crawl as you walk
      out[p] = open(1, 0) || open(-1, 0) || open(0, 1) || open(0, -1) ? ink : open(2, 0) || open(-2, 0) || open(0, 2) || open(0, -2) || open(3, 0) || open(0, 3) ? rim : GEO.speck(X >> 2, Y, 5) > 0.93 ? fibre : paper;
    }
    q.putImageData(img, 0, 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, width, height);
    fogs.set(key, { stamp, reader, c }); return c;
  }

  // ---------------------------------------------------------------- towns
  const pictures = new Map(), PLACES = {
    0: (px, house) => { // Willowmere: its willow, the round Arcana tower, and coloured roofs behind the gate
      px('#8fbf5a', 3, 20, 38, 9); px('#7aad4a', 6, 27, 32, 3); px('#e3cf9f', 20, 21, 4, 9);
      px(INK, 3, 14, 3, 9); px('#7b5a3a', 4, 14, 1, 8); for (const [x, y, w, h] of [[1, 5, 8, 9], [0, 7, 10, 9], [0, 14, 2, 4], [8, 14, 2, 4], [3, 14, 1, 3], [6, 14, 1, 3]]) px(INK, x, y, w, h); for (const [c, x, y, w, h] of [['#7fae4e', 1, 7, 8, 8], ['#9ac765', 2, 6, 4, 4], ['#86b653', 1, 14, 1, 3], ['#86b653', 8, 14, 1, 3]]) px(c, x, y, w, h);
      house(10, 9, 10, 6, 5, '#c95a49', '#f3e6c8', '#3f7a4d'); house(25, 8, 10, 6, 5, '#4a6fae', '#e6e0d6', '#7b4a26');
      px(INK, 34, 7, 7, 15); px('#e9e0ea', 35, 11, 5, 10); px('#cdbfd6', 38, 11, 2, 10); for (let i = 0; i < 6; i++) { px(INK, 37 - i / 1.6 - 1, 2 + i, 1 + i * 1.25 + 2, 1); px('#6b54a0', 37 - i / 1.6, 2 + i, 1 + i * 1.25, 1); } px('#ffdf96', 36, 13, 2, 3);
      house(8, 17, 9, 5, 5, '#d9b04e', '#f2e4c0', '#2f7f86'); house(27, 17, 9, 5, 5, '#4a949c', '#f0e0c4', '#b0533a');
      for (const x of [18, 24]) { px(INK, x, 16, 3, 13); px('#a97a4a', x + 1, 17, 1, 11); } px(INK, 16, 14, 13, 5); px('#c95a49', 17, 15, 11, 1); px('#f3e3bd', 18, 16, 9, 2);
    },
    1: (px, house, clay) => { // Sunscar: flat clay houses, the inn's wind tower, blue domes and a palm behind the gate
      px('#e9c27e', 2, 20, 38, 9); px('#d6a860', 6, 27, 32, 3); px('#f4dba6', 20, 21, 4, 9);
      px(INK, 12, 1, 6, 9); px('#f0dfc0', 13, 2, 4, 8); for (const x of [13, 15]) px('#4a2f1d', x, 3, 1, 4);
      clay(9, 8, 11, 9, '#f0dfc0', '#2f8f98', '#2f6f78'); clay(24, 9, 12, 8, '#f3e9d6', '#3d56a8', '#33458f', 5);
      px(INK, 2, 12, 5, 15); px('#8a5c34', 4, 12, 2, 14); for (const [x, y, w] of [[0, 8, 5], [5, 8, 5], [1, 5, 4], [5, 5, 4], [3, 4, 4]]) { px(INK, x, y - 1, w + 1, 4); px(y > 6 ? '#5f9a4a' : '#83b95c', x + (x ? 0 : 1), y, w - (x ? 0 : 1), 2); }
      clay(7, 17, 10, 8, '#dba064', '#cf5238', '#a5452f'); clay(27, 17, 10, 8, '#e8c48c', '#2f8f98', '#6e4a30', 4);
      for (const x of [17, 24]) { px(INK, x, 15, 4, 14); px('#e6bd80', x + 1, 16, 2, 12); px('#2f8f98', x + 1, 18, 2, 1); } px(INK, 20, 17, 5, 4); for (let i = 0; i < 5; i++) px(i % 2 ? '#fbe8c4' : '#cf5238', 20 + i, 18, 1, 2);
    },
    2: px => { // Rimehold: steep snowy lodges with smoke, the Arcana's tower, firs, the frozen lake and a lit gate
      const lodge = (x, y, wide, wall, face, door) => { const mid = x + (wide >> 1), roof = (wide >> 1) - 1;
        for (let i = 0; i < roof; i++) { px(INK, mid - i - 2, y + i, i * 2 + 4, 1); px(i > roof - 2 ? '#5b6b7c' : '#f6fbff', mid - i - 1, y + i, i * 2 + 2, 1); if (i && i < roof - 1) px('#cfe0f0', mid + i - 1, y + i, 2, 1); }
        px(INK, x, y + roof, wide, wall + 1); px(face, x + 1, y + roof, wide - 2, wall); for (let i = 1; i < wall; i += 2) px('rgba(0,0,0,.2)', x + 1, y + roof + i, wide - 2, 1);
        px(door, mid - 1, y + roof + wall - 3, 2, 3); px('#ffdf96', x + 2, y + roof + 1, 1, 2); px('#ffdf96', x + wide - 3, y + roof + 1, 1, 2); };
      const fir = (x, y) => { px(INK, x + 2, y + 9, 3, 3); for (const [i, w] of [[0, 1], [1, 3], [2, 5], [3, 3], [4, 5], [5, 7], [6, 5], [7, 7], [8, 7]]) { px(INK, x + 3 - (w >> 1) - 1, y + i, w + 2, 1); px([1, 3, 6].includes(i) || !i ? '#f6fbff' : '#3f7a5e', x + 3 - (w >> 1), y + i, w, 1); } };
      px('#eaf4fc', 1, 20, 40, 9); px('#cfe0f0', 5, 27, 33, 3); px('#b98a5f', 20, 21, 4, 9);
      px('#8fcbe6', 31, 23, 10, 6); px('#c4ecf8', 32, 24, 5, 1); px('#c4ecf8', 35, 26, 5, 1);
      fir(0, 11); for (const [x, y] of [[14, 0], [15, 2], [14, 4]]) px('rgba(255,255,255,.85)', x, y, 2, 2);
      lodge(6, 5, 12, 6, '#c08a50', '#33628f'); lodge(22, 6, 12, 6, '#5b7da0', '#5a3f8f');
      px(INK, 34, 8, 6, 14); px('#5b7da0', 35, 11, 4, 10); for (let i = 0; i < 6; i++) { px(INK, 37 - i / 2 - 1.5, 3 + i, i + 3, 1); px(i < 3 ? '#f6fbff' : '#6b54a0', 37 - i / 2 - 0.5, 3 + i, i + 1, 1); } px('#dcd2ff', 36, 13, 2, 3);
      lodge(5, 15, 10, 5, '#a8402f', '#2d5a49'); lodge(27, 14, 10, 5, '#d8a24a', '#b8402f');
      for (const x of [17, 24]) { px(INK, x, 16, 3, 13); px('#7a5233', x + 1, 17, 1, 11); px('#b8402f', x + 1, 20, 1, 1); } px(INK, 15, 14, 14, 4); px('#f6fbff', 16, 14, 12, 1); px('#7a5233', 16, 16, 12, 1); px('#ffb04a', 21, 18, 2, 3); px('#ffe9a8', 21, 19, 1, 1);
    },
    3: px => { // Neon Harbor: lit blocks with signs, the blue crane over the quay, a boat in the bay, and the gate's lights
      px('#5d6488', 1, 20, 29, 9); px('#4a5074', 5, 27, 27, 3); px('#2a62a8', 27, 14, 14, 14); px('#8d6a53', 26, 19, 4, 8); for (const [x, y, c] of [[31, 17, '#ff5fa8'], [36, 20, '#5feaff'], [32, 26, '#ffc35a'], [38, 25, '#ff5fa8']]) px(c, x, y, 3, 1);
      const block = (x, y, wide, wall, face, line, door) => { px(INK, x, y, wide, wall + 1); px(face, x + 1, y + 1, wide - 2, wall - 1); px(line, x + 1, y + 1, wide - 2, 1); for (let b = y + 3; b < y + wall - 3; b += 3) for (let a = x + 2; a < x + wide - 2; a += 3) px((a + b) % 4 ? '#ffd98a' : '#7fe6ff', a, b, 1, 2); px(door, x + (wide >> 1) - 1, y + wall - 3, 2, 3); };
      block(2, 6, 9, 15, '#6b5a86', '#ff5fa8', '#c8405f'); block(11, 1, 9, 19, '#33648a', '#5feaff', '#5a3f9f'); block(19, 7, 8, 13, '#5a4f86', '#b48aff', '#5a3f9f');
      px(INK, 8, 4, 4, 9); px('#ff5fa8', 9, 5, 2, 7); px('#fff', 9, 6, 2, 1); px('#fff', 9, 9, 2, 1); px(INK, 15, -1, 1, 2);
      for (const x of [28, 35]) { px(INK, x, 5, 4, 17); px('#4f86dc', x + 1, 6, 2, 15); } px(INK, 25, 3, 17, 4); px('#6fa6f5', 26, 4, 15, 2); px(INK, 31, 1, 3, 3); px('#ff5566', 32, 1, 1, 1); px(INK, 38, 7, 1, 4); px(INK, 36, 11, 6, 5); px('#c8573a', 37, 12, 4, 3);
      block(3, 17, 9, 9, '#9a6250', '#ffc35a', '#2f7f92'); px(INK, 31, 22, 10, 5); px('#eef2fa', 35, 21, 4, 3); px('#2f9aa6', 32, 24, 8, 2);
      for (const x of [17, 24]) { px(INK, x, 16, 3, 13); px(x < 20 ? '#ff5fa8' : '#5feaff', x + 1, 17, 1, 11); } px(INK, 15, 14, 14, 4); px('#ff5fa8', 16, 15, 12, 2); px('#ffe0f0', 18, 15, 8, 1); for (const x of [20, 22]) px('#ffc35a', x, 18, 1, 1);
    },
    4: px => { // Gloamhaven: the bell tower over steep violet and moss roofs, stones with their lights, a bare tree and the lychgate
      px('#77808a', 1, 20, 40, 9); px('#5f6874', 5, 27, 33, 3); px('#c4bbca', 20, 21, 4, 9);
      const steep = (x, y, wide, roof, wall, top, top2, face, door) => { const mid = x + (wide >> 1); for (let i = 0; i < roof; i++) { const a = Math.round((i + 1) * (wide / 2) / roof); px(INK, mid - a - 1, y + i, a * 2 + 2, 1); if (i) px(i % 2 ? top : top2, mid - a, y + i, a * 2, 1); } px(INK, mid - 0.5, y - 3, 1, 3);
        px(INK, x, y + roof, wide, wall + 1); px(face, x + 1, y + roof, wide - 2, wall); px(door, mid - 1, y + roof + wall - 3, 2, 3); for (const a of [x + 2, x + wide - 3]) px('#ffc46a', a, y + roof + 1, 1, 2); };
      px(INK, 17, 6, 9, 16); px('#a29dba', 18, 7, 7, 14); px('#827c9c', 18, 11, 7, 1); px('#827c9c', 18, 15, 7, 1); px(INK, 19, 7, 5, 4); px('#e0a94e', 20, 8, 3, 3); for (let i = 0; i < 6; i++) { px(INK, 21 - i * 0.8 - 1, i, i * 1.6 + 3, 1); px('#7a4f9c', 21 - i * 0.8, i, i * 1.6 + 1, 1); } px('#ffc46a', 21, 13, 1, 2);
      steep(4, 5, 11, 7, 6, '#7b5fb0', '#6a509c', '#a79fbe', '#8f3f5a'); steep(27, 5, 11, 7, 6, '#a5546c', '#91465d', '#b0a9b4', '#2f5a52');
      px(INK, 1, 11, 2, 11); px('#6d5b70', 1, 12, 1, 9); px(INK, 0, 9, 1, 3); px(INK, 3, 8, 1, 4);
      steep(5, 15, 10, 5, 5, '#5c9478', '#4e8269', '#9ba8a2', '#5c3b7c');
      for (const [x, y] of [[28, 20], [32, 19], [36, 20], [30, 24], [34, 24]]) { px(INK, x - 1, y, 4, 4); px('#bdb8d0', x, y + 1, 2, 3); px('#ffc46a', x + 3, y + 3, 1, 1); }
      for (const x of [17, 24]) { px(INK, x, 17, 3, 12); px('#a29dba', x + 1, 18, 1, 10); px('#ffc46a', x + 1, 21, 1, 1); } for (let i = 0; i < 4; i++) { px(INK, 21 - i * 2 - 1, 13 + i, i * 4 + 4, 1); if (i) px('#7a4f9c', 21 - i * 2, 13 + i, i * 4 + 2, 1); } px(INK, 14, 17, 16, 1);
    },
    5: px => { // Starfall Sanctum: white houses and blue roofs on an island in the clouds, the observatory's dome with its star, and the gold arch
      for (const [x, y, w] of [[0, 25, 42], [2, 23, 38], [4, 28, 34], [0, 21, 8], [35, 21, 7]]) px('#c4c6ee', x, y, w, 3); for (const [x, y, w] of [[1, 24, 9], [31, 24, 10], [8, 29, 9], [26, 29, 8]]) px('#eef0ff', x, y, w, 2);
      px('#8d88b8', 3, 21, 36, 4); px('#4f64b0', 20, 21, 4, 9); for (const [x, y] of [[21, 24], [22, 27]]) px('#ffe08a', x, y, 1, 1);
      const temple = (x, y, wide, wall, roof, roof2, door) => { const mid = x + (wide >> 1); for (let i = 0; i < 4; i++) { const a = Math.round((i + 1.5) * (wide / 2 + 1) / 5); px(INK, mid - a - 1, y + i, a * 2 + 2, 1); if (i) px(i % 2 ? roof : roof2, mid - a, y + i, a * 2, 1); }
        px(INK, x, y + 4, wide, wall + 1); px('#efedfa', x + 1, y + 4, wide - 2, wall); px('#e0b24a', x + 1, y + 4, wide - 2, 1); px(door, mid - 1, y + wall + 1, 2, 3); for (const a of [x + 2, x + wide - 3]) px('#ffcf6a', a, y + 6, 1, 2); };
      px(INK, 13, 11, 17, 10); px('#efedfa', 14, 12, 15, 8); px('#e0b24a', 14, 11, 15, 1); for (const x of [16, 19, 24, 27]) px('#ffcf6a', x, 14, 1, 3);
      for (const [i, a] of [2, 4, 5, 6, 6].entries()) { px(INK, 21 - a - 1, 5 + i, a * 2 + 2, 1); px(i === 1 ? '#7f9cf0' : '#4260c2', 21 - a, 5 + i, a * 2, 1); } px(INK, 17, 4, 8, 1); px('#e0b24a', 15, 10, 12, 1); px('#252b58', 22, 5, 2, 4); px('#e0b24a', 24, 4, 2, 2); px(INK, 20, 0, 2, 4); px('#ffe08a', 20, 1, 2, 1); px('#ffe08a', 19, 1, 4, 1);
      temple(2, 7, 11, 7, '#8168cc', '#7058b8', '#33557f'); temple(30, 7, 11, 7, '#4f6fd6', '#4260c2', '#2f6a6a'); temple(4, 15, 10, 6, '#4699ac', '#3c8799', '#7a4a5f'); temple(29, 15, 10, 6, '#4f6fd6', '#4260c2', '#7a4a8f');
      for (const x of [17, 24]) { px(INK, x, 17, 3, 12); px('#efedfa', x + 1, 18, 1, 10); } px(INK, 16, 15, 12, 3); px('#e0b24a', 17, 16, 10, 1); px(INK, 20, 12, 4, 4); px('#ffe08a', 21, 13, 2, 2);
    },
    // ---- the villages: two houses and what each is known for. 42 x 31 like the towns, drawn lower and smaller
    copperwell: (px, house, clay) => {
      px('#e9c27e', 4, 21, 34, 8); px('#d6a860', 8, 27, 26, 3); px('#f4dba6', 20, 23, 4, 7);
      clay(5, 11, 12, 10, '#eed8b2', '#5fae98', '#8a4a2a'); clay(26, 12, 12, 9, '#dca76c', '#b8632f', '#2f7f78', 4);
      px(INK, 16, 12, 1, 13); px(INK, 27, 12, 1, 13); px(INK, 15, 10, 14, 3); px('#8a5c34', 16, 11, 12, 1); px(INK, 21, 13, 2, 5); px('#d8bd86', 21, 13, 1, 5); px(INK, 17, 18, 10, 9); px('#d27d45', 18, 20, 8, 6); px('#eda06a', 18, 19, 8, 1); px('#5aa9d6', 19, 19, 6, 1); for (const x of [19, 22, 25]) px('#b8632f', x, 21, 1, 5);
    },
    pinewatch: px => {
      px('#eaf4fc', 2, 21, 38, 8); px('#cfe0f0', 6, 27, 30, 3);
      for (const [x, y] of [[0, 10], [35, 11]]) { px(INK, x + 2, y + 9, 3, 3); for (const [i, w] of [[0, 1], [1, 3], [2, 5], [3, 3], [4, 5], [5, 7], [6, 5], [7, 7], [8, 7]]) { px(INK, x + 3 - (w >> 1) - 1, y + i, w + 2, 1); px([1, 3, 6].includes(i) || !i ? '#f6fbff' : '#3f7a5e', x + 3 - (w >> 1), y + i, w, 1); } }
      for (const [x, y, face, door] of [[6, 7, '#a8643c', '#33628f'], [24, 8, '#c4924f', '#b8402f']]) { for (let i = 0; i < 6; i++) { px(INK, x + 6 - i - 2, y + i, i * 2 + 4, 1); if (i) px('#f6fbff', x + 6 - i - 1, y + i, i * 2 + 2, 1); } px(INK, x, y + 6, 12, 8); px(face, x + 1, y + 6, 10, 7); for (let i = 1; i < 7; i += 2) px('rgba(0,0,0,.2)', x + 1, y + 6 + i, 10, 1); px(door, x + 5, y + 9, 2, 4); px('#ffdf96', x + 2, y + 8, 1, 2); px('#ffdf96', x + 9, y + 8, 1, 2); }
      px(INK, 17, 24, 8, 3); px('#8d9cab', 18, 25, 6, 1); px(INK, 18, 18, 6, 6); px(INK, 19, 15, 4, 3); px('#ff8a3a', 19, 18, 4, 6); px('#ffb347', 20, 16, 2, 4); px('#fff0b8', 20, 20, 2, 3);
    },
    switchback: (px, house) => {
      px('#8fbf5a', 3, 20, 36, 9); px('#7aad4a', 7, 27, 28, 3); for (const [x, y, w, h] of [[20, 26, 4, 4], [10, 24, 14, 3], [10, 21, 4, 4], [12, 20, 20, 2]]) px('#e3cf9f', x, y, w, h);
      house(4, 8, 13, 6, 6, '#c9693f', '#f0e0c0', '#33628f'); house(25, 8, 13, 6, 6, '#4f7f8f', '#e8d2ae', '#a5452f');
      px(INK, 17, 17, 9, 8); px('#a59c90', 18, 21, 7, 3); px('#c4bbac', 19, 19, 5, 2); px('#bdb4a6', 20, 18, 3, 1); px('#8a4fd0', 18, 20, 7, 1); px(INK, 28, 18, 1, 8); px('#8a4fd0', 29, 19, 4, 2);
    },
    'lantern-end': (px, house) => {
      px('#7fae55', 3, 20, 36, 9); px('#6b9b48', 7, 27, 28, 3); px('#dcc7a0', 19, 18, 5, 12);
      house(4, 8, 12, 6, 6, '#c4a050', '#efdcb8', '#2f7f86'); house(26, 8, 12, 6, 6, '#a5613f', '#ead0b4', '#3f7a4d');
      for (const [x, y, h] of [[16, 15, 12], [25, 11, 12], [28, 20, 7]]) { px(INK, x, y, 2, h); px(INK, x - 2, y - 1, 6, 6); px('#ffc46a', x - 1, y, 4, 4); px('#fff0b8', x, y + 1, 2, 2); }
    },
    skyrest: px => {
      px('#9db58c', 3, 20, 36, 9); px('#8aa27a', 7, 27, 28, 3); px('#b7c2cc', 19, 22, 5, 8); for (const [x, y, w] of [[1, 25, 9], [33, 26, 8], [5, 28, 10]]) { px('#c8d9e6', x, y, w, 3); px('#f2f8fd', x + 1, y, w - 2, 2); }
      for (const [x, y, roof, door] of [[4, 9, '#3f6f80', '#a8402f'], [25, 8, '#35616f', '#c69a36']]) { px(INK, x + 2, y, 10, 1); px(INK, x, y + 1, 14, 2); px(INK, x - 1, y + 3, 16, 2); px(roof, x + 2, y + 1, 10, 2); px(roof, x, y + 3, 14, 1); px('rgba(255,255,255,.35)', x + 3, y + 1, 8, 1); px(INK, x + 1, y + 5, 12, 8); px('#e4dfd2', x + 2, y + 5, 10, 7); for (const a of [x + 2, x + 11]) px('#a8402f', a, y + 5, 1, 7); px(door, x + 6, y + 8, 2, 4); px('#ffdf96', x + 4, y + 7, 1, 2); px('#ffdf96', x + 9, y + 7, 1, 2); }
      px(INK, 14, 11, 15, 3); px('#a8402f', 15, 12, 13, 1); for (const x of [15, 26]) { px(INK, x, 13, 3, 14); px('#a8402f', x + 1, 14, 1, 12); } for (const [i, h] of [5, 7, 9].entries()) { px(INK, 18 + i * 3 - 0.5, 14, 2.5, h + 1); px('#e0b24a', 18 + i * 3, 14, 2, h); }
    },
  };
  /** A town (by its number) or village (by its id) drawn for the map as what it is, not as a symbol: { url, w, h }, or null while a town has no picture yet. */
  // Cave entrances by look, keyed as AVCaveProps.mouthFor names them: a hill in the colour of its rock, a dark way in, and what tells it apart.
  const cavern = (px, [rock, shade, lit], cap, door = '#140d18') => {
    const rows = [[13, 16], [10, 22], [8, 26], [6, 30], [5, 32], [4, 34], [3, 36], [3, 36], [2, 38], [2, 38], [1, 40], [1, 40]];
    rows.forEach(([x, w], i) => { const y = 4 + i * 2; px(INK, x - 1, y - 1, w + 2, 3); }); rows.forEach(([x, w], i) => { const y = 4 + i * 2; px(rock, x, y, w, 2); px(shade, x + w * 0.72, y, w * 0.28, 2); px(lit, x + 1, y, 3, 1); if (cap && i < 3) px(cap, x, y, w, 2); });
    px(INK, 1, 28, 40, 1); px(INK, 14, 12, 14, 17); px(door, 15, 13, 12, 15); px(INK, 14, 12, 2, 2); px(INK, 26, 12, 2, 2);
  };
  const mine = (rock, cap, ore) => px => {
    cavern(px, rock, cap); px('#7a5233', 14, 13, 2, 15); px('#7a5233', 26, 13, 2, 15); px('#a8794a', 13, 11, 16, 3); px('#ffd56a', 23, 15, 2, 3); px('#565c6b', 18, 24, 1, 5); px('#565c6b', 23, 24, 1, 5);
    for (const [i, [x, y]] of [[7, 17], [9, 23], [32, 16], [35, 22]].entries()) px(ore[i % 2], x, y, 3, 3);
  };
  Object.assign(PLACES, {
    cv_mouth: mine(['#8d8478', '#6f675d', '#b3aa9c'], '#6f9c4b', ['#e8772e', '#5fd8ff']), cv_mouth_sand: mine(['#cf9b62', '#ab7a47', '#ecc592'], null, ['#ffd23d', '#e8772e']),
    cv_mouth_snow: mine(['#7f8da3', '#64728a', '#a9b7cb'], '#f2f8ff', ['#5fd8ff', '#ffffff']), cv_mouth_dark: mine(['#5a5068', '#443b52', '#7d718e'], null, ['#c77dff', '#ffd23d']),
    cv_tunnel: px => { cavern(px, ['#8d8478', '#6f675d', '#b3aa9c'], '#6f9c4b'); for (let i = 0; i < 5; i++) for (const x of [11, 27]) px(i % 2 ? '#d5cec0' : '#b0a898', x, 14 + i * 3, 4, 3); px('#d5cec0', 13, 11, 16, 3); px('#b0a898', 18, 10, 6, 4); px('#ffd56a', 8, 17, 2, 3); px('#ffd56a', 32, 17, 2, 3); px('#cbb891', 16, 26, 10, 3); },
    cv_den: px => { cavern(px, ['#7a5f45', '#5d4732', '#9c7d5c'], '#6f9c4b', '#1d120c'); for (const [x, y, w, h] of [[12, 13, 3, 16], [27, 13, 3, 16], [13, 11, 16, 2], [18, 13, 1, 5], [24, 13, 1, 4]]) px('#553a24', x, y, w, h); px('#ffe27a', 18, 20, 2, 2); px('#ffe27a', 22, 20, 2, 2); px(INK, 28, 0, 7, 6); px('#7b5a3a', 29, 1, 5, 5); px('#d0a871', 29, 1, 5, 1); },
    cv_crypt: px => {
      px(INK, 3, 10, 36, 19); px('#6b6480', 4, 11, 34, 17); px('#534c66', 28, 11, 10, 17); for (let i = 0; i < 7; i++) { px(INK, 3 + i * 2.4, 9 - i, 36 - i * 4.8, 2); px('#8a83a2', 5 + i * 2.4, 9 - i, 32 - i * 4.8, 1); }
      for (const x of [6, 11, 28, 33]) { px(INK, x - 1, 12, 5, 16); px('#b3acc6', x, 13, 3, 14); } px(INK, 16, 13, 10, 16); px('#33204a', 17, 14, 8, 14); px('#e9e2d2', 19, 5, 4, 4); px(INK, 19, 6, 1, 1); px(INK, 22, 6, 1, 1); for (const x of [15, 26]) px('#c77dff', x, 19, 2, 4); px('#77708c', 13, 28, 16, 2); },
    cv_barrow: px => { cavern(px, ['#7c8862', '#5f6a4c', '#a0ad80'], '#8a9a62', '#1f2a33'); px('#a3a1ae', 12, 13, 4, 15); px('#a3a1ae', 26, 13, 4, 15); px('#8b8996', 11, 10, 20, 4); for (const [x, y, h] of [[4, 15, 14], [34, 14, 15]]) { px(INK, x - 1, y - 1, 6, h + 1); px('#918f9c', x, y, 4, h - 1); px('#8fd8ff', x + 1, y + 3, 2, 5); } },
    cv_volcano: px => { cavern(px, ['#4b4350', '#322b36', '#6d6374'], null, '#ff9a3a'); px('#ffe08a', 18, 20, 6, 8); px(INK, 15, 1, 12, 4); px('#ff7a2a', 16, 2, 10, 3); for (const [x, y, h] of [[17, 4, 7], [24, 4, 6], [8, 14, 14], [33, 15, 13]]) px('#ff7a2a', x, y, 2, h); px('#ffb03a', 8, 18, 1, 8); px('#ffb03a', 33, 18, 1, 8); },
    cv_vault: px => {
      px(INK, 8, 8, 26, 21); px('#d9aa6c', 9, 9, 24, 19); for (const x of [2, 28]) { px(INK, x, 4, 12, 25); px('#e3b87a', x + 1, 5, 10, 23); px('#c98f4e', x + 8, 5, 3, 23); px('#c98f4e', x, 3, 12, 2); px('#2f7f98', x + 1, 10, 10, 2); px('#b8432f', x + 1, 13, 10, 1); }
      px(INK, 16, 13, 10, 16); px('#2a190c', 17, 14, 8, 14); px(INK, 17, 2, 8, 8); px('#ffd23d', 18, 3, 6, 6); px('#fff0a0', 19, 4, 2, 2); px('#c98f4e', 14, 28, 14, 2); },
    cv_ice: px => { cavern(px, ['#a5c4dc', '#7a9dbd', '#d8ecf8'], '#f4faff', '#2f6f9c'); for (const [x, y, w] of [[4, 13, 3], [9, 9, 4], [29, 8, 4], [35, 14, 3]]) { px(INK, x - 1, y - 1, w + 2, 30 - y); px('#c4f0ff', x, y, w, 28 - y); px('#ffffff', x, y, 1, 28 - y); } for (let i = 0; i < 4; i++) px('#ffffff', 16 + i * 3, 13, 1, 3 + i % 2 * 2); },
    cv_grotto: px => { cavern(px, ['#d8c39c', '#b89f76', '#f0e2c2'], null, '#2f9fae'); px('#8fe6ee', 16, 24, 10, 4); px('#5aa9d6', 10, 28, 22, 2); for (const [x, c] of [[6, '#e8756a'], [34, '#f0a04a']]) { px(c, x, 19, 2, 9); px(c, x - 2, 20, 2, 4); px(c, x + 2, 18, 2, 4); } px('#f6b8c0', 18, 8, 6, 3); px('#fff4fb', 20, 9, 2, 1); px('#4f9b7a', 8, 10, 6, 2); px('#4f9b7a', 28, 11, 7, 2); },
  });
  function townPicture(ri) {
    if (!PLACES[ri]) return null;
    if (!pictures.has(ri)) {
      const c = document.createElement('canvas'), w = 42, h = 31; c.width = w; c.height = h; const g = c.getContext('2d');
      const px = (color, x, y, a, b) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
      const house = (x, y, wide, roof, wall, top, face, door) => {
        for (let i = 0; i < roof; i++) { const inset = Math.max(0, 3 - i); px(INK, x + inset - 1, y + i, wide - inset * 2 + 2, 1); if (i) px(top, x + inset, y + i, wide - inset * 2, 1); } px('rgba(255,255,255,.35)', x + 3, y + 1, wide - 6, 1); px('rgba(0,0,0,.18)', x, y + roof - 1, wide, 1);
        px(INK, x, y + roof, wide, wall + 1); px(face, x + 1, y + roof, wide - 2, wall); const mid = x + Math.floor(wide / 2); px(door, mid - 1, y + roof + wall - 3, 2, 3); px('#ffdf96', x + 2, y + roof + 1, 1, 2); px('#ffdf96', x + wide - 3, y + roof + 1, 1, 2);
      };
      const clay = (x, y, wide, wall, face, band, door, dome = 0) => { // a flat roof with raised corners, and a dome on some
        for (let i = 0; i < dome; i++) { const a = Math.round(Math.sqrt(1 - ((dome - i - 0.5) / dome) ** 2) * dome), X = x + Math.floor(wide / 2); px(INK, X - a - 1, y - dome + i, a * 2 + 2, 1); px(band, X - a, y - dome + i, a * 2, 1); if (i === 1) px('rgba(255,255,255,.5)', X - a + 1, y - dome + i, 1, 1); }
        px(INK, x, y, wide, wall + 1); px(INK, x, y - 1, 3, 1); px(INK, x + wide - 3, y - 1, 3, 1); px(face, x + 1, y + 1, wide - 2, wall - 1); px(face, x + 1, y, 1, 1); px(face, x + wide - 2, y, 1, 1); px(band, x + 1, y + 2, wide - 2, 1);
        const mid = x + Math.floor(wide / 2); px(door, mid - 1, y + wall - 3, 2, 3); px('#ffdf96', x + 2, y + 4, 1, 2); px('#ffdf96', x + wide - 3, y + 4, 1, 2);
      };
      PLACES[ri](px, house, clay); pictures.set(ri, { url: c.toDataURL(), w, h });
    }
    return pictures.get(ri);
  }

  /** A shop, inn, house or ruin as it stands on the ground, 24 x 19, in its own walls and roof. { type, name, theme } or { ruin, stone }. Godot: baked to an AtlasTexture per key. */
  const SIGNS = { potion: ['#e8447a', '#ffd9e6'], tool: ['#8f98a8', '#7a4d2c'], heart: ['#e8343f', '#ffb0b0'], bed: ['#4f86c6', '#fff6e0'], blade: ['#d8e0ea', '#8a5a2b'], star: ['#8a63d8', '#ffe27a'], crest: ['#e0a93c', '#33507f'] };
  const SIGN_OF = { inn: 'bed', item: 'potion', arcana: 'star', dojo: 'blade', guild: 'crest', club: 'star', shop: 'potion', 'General Store': 'potion', Outfitter: 'tool', Clinic: 'heart' };
  function buildingPicture(b) {
    const id = b.ruin ? `ruin:${b.ruin}:${b.stone}` : `house:${b.theme}:${SIGN_OF[b.name] || SIGN_OF[b.type] || ''}:${b.type === 'tower'}`;
    if (!pictures.has(id)) {
      const c = document.createElement('canvas'), w = 24, h = 19; c.width = w; c.height = h; const g = c.getContext('2d'), px = (color, x, y, a, b) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
      if (b.ruin) {
        const [face, shade, lit, green, glow] = root.AVRoadProps.STONE[b.stone], post = (x, y, wide) => { px(INK, x - 1, y - 1, wide + 2, 19 - y); px(face, x, y, wide, 17 - y); px(lit, x, y, wide, 1); px(shade, x + wide - 1, y + 1, 1, 16 - y); };
        if (b.ruin === 'house') { for (const [x, y, wide] of [[1, 6, 4], [5, 10, 4], [9, 13, 4], [13, 11, 3], [19, 7, 4]]) post(x, y, wide); post(16, 2, 4); px('#5b412c', 4, 14, 9, 1); px(green, 1, 8, 2, 3); }
        else if (b.ruin === 'hall') { for (const [x, y] of [[1, 4], [6, 9], [15, 7], [20, 2]]) post(x, y, 3); px(INK, 9, 13, 7, 5); px(lit, 10, 14, 5, 2); px(face, 10, 16, 5, 1); px(INK, 18, 1, 6, 2); px(lit, 19, 1, 4, 1); px(INK, 0, 3, 5, 2); px(lit, 1, 3, 3, 1); px(green, 20, 6, 2, 3); }
        else { post(3, 8, 18); px(INK, 9, 9, 6, 9); px('#120d18', 10, 10, 4, 7); px(glow, 11, 12, 2, 5); post(1, 5, 3); post(5, 5, 3); post(16, 8, 3); post(20, 11, 3); px(INK, 0, 2, 11, 4); px(lit, 1, 3, 9, 1); px(face, 1, 4, 9, 1); px(INK, 2, 0, 6, 3); px(face, 3, 1, 4, 2); px(green, 1, 9, 2, 3); }
      } else {
        const t = W.THEMES[b.theme] || W.THEMES.timber, k = t.cottage || {}, flat = k.adobe || k.neon || b.type === 'tower' || ['neon', 'concrete', 'sandstone'].includes(b.theme), snow = !!k.log || b.theme === 'log', glow = k.neon ? k.neon.light : '#ffe39a', sign = SIGN_OF[b.name] || SIGN_OF[b.type];
        const top = b.type === 'tower' ? 2 : k.neon ? 4 : 8, tile = k.adobe ? k.adobe.tiles : k.neon ? k.neon.light : null;
        px(INK, 2, top - 1, 20, 19 - top); px(t.wall[0], 3, top, 18, 17 - top); px(t.wall[1], 17, top, 4, 17 - top);
        if (flat) { px(INK, 1, top - 2, 22, 3); px(k.neon ? t.wall[0] : t.wall[0], 2, top - 1, 20, 1); if (k.adobe?.roof === 'dome') { px(INK, 7, top - 6, 10, 5); px(INK, 9, top - 7, 6, 1); px(tile, 8, top - 5, 8, 4); px('#ffffff66', 9, top - 5, 2, 2); } else if (tile) px(tile, 3, top, 18, 1); if (k.neon) { px(INK, 15, top - 4, 5, 3); px('#7a86a8', 16, top - 3, 3, 2); } }
        else { const steep = k.gothic ? 1.1 : 1; for (let y = 0; y < 8; y++) { const inset = Math.max(0, Math.round((k.gothic ? 6 : 4) - y * steep)); px(INK, inset, y, 24 - inset * 2, 2); } for (let y = 1; y < 8; y++) { const inset = Math.max(0, Math.round((k.gothic ? 6 : 4) - y * steep)); px(snow && y < 6 ? (y % 3 ? '#f5fbff' : '#d5e4f2') : t.roof[y % 3 === 2 ? 1 : 0], inset + 1, y, 22 - inset * 2, 1); } if (k.smoke) { px(INK, 16, 0, 4, 3); px('#958a7c', 17, 0, 2, 2); } if (k.marble) px('#e0b85a', 4, 1, 16, 1); }
        if (b.type === 'tower') for (let y = 4; y < 12; y += 3) for (let x = 5; x < 18; x += 4) px(glow, x, y, 2, 1);
        px(INK, 9, 11, 6, 7); px(t.door, 10, 12, 4, 5); px(glow, 4, 12, 3, 3); if (!sign) px(glow, 17, 12, 3, 3);
        if (k.awning) for (let x = 3; x < 21; x += 2) px(k.awning[(x - 3) / 2 % 2], x, 9, 2, 2);
        if (sign) { const [a, d] = SIGNS[sign]; px(INK, 15, 9, 9, 9); px('#fff6e0', 16, 10, 7, 7);
          if (sign === 'potion') { px(d, 19, 11, 1, 2); px(a, 18, 13, 3, 3); } else if (sign === 'heart') { px(a, 17, 11, 2, 3); px(a, 20, 11, 2, 3); px(a, 18, 12, 3, 3); px(a, 19, 15, 1, 1); } else if (sign === 'tool') { px(a, 17, 11, 5, 2); px(d, 19, 13, 1, 3); }
          else if (sign === 'bed') { px(a, 17, 13, 5, 2); px(INK, 17, 11, 1, 5); px(INK, 21, 14, 1, 2); } else if (sign === 'blade') { px('#5f6b7c', 19, 11, 1, 4); px(d, 18, 14, 3, 1); } else { px(a, 18, 12, 3, 3); px(a, 19, 11, 1, 5); px(d, 19, 13, 1, 1); } }
      }
      px(INK, 1, 17, 22, 1); pictures.set(id, { url: c.toDataURL(), w, h });
    }
    return pictures.get(id);
  }

  // ---------------------------------------------------------------- names
  /** The names a view can show, most important first. */
  function names(m, mode, view) {
    const inside = q => q.x > view.x && q.x < view.x + view.w && q.y > view.y && q.y < view.y + view.h, list = GEO.mapModel(m).labels.filter(q => mode === 'world' || q.kind !== 'land').map(q => ({ ...q }));
    if (mode === 'region' && m.five) return []; // a world behind an arch: every place is a pin and the pin carries the name (js/explore.js), so no district is sampled and the world's own name is not written on it
    if (mode === 'region') { const size = W.AREA_TILES; for (let y = Math.floor(view.y / size) * size + 27; y < view.y + view.h; y += size) for (let x = Math.floor(view.x / size) * size + 27; x < view.x + view.w; x += size) { const name = m.areaAt(x, y); if (name && !list.some(q => q.name === name)) list.push({ name, x, y, kind: 'district' }); } }
    if (mode === 'region') for (const l of m.landmarks) list.push({ name: l.name, x: l.x, y: l.y + 4, kind: 'mark' });
    const order = { land: 0, mark: 1, district: 2, water: 3, river: 4 }; return list.filter(inside).sort((a, b) => order[a.kind] - order[b.kind]);
  }
  // ---- laying out pins and names. Pixels in, pixels out, so any renderer can use it
  const touch = (a, b) => Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);
  const boxOf = (x, y, w, h, air) => [x - w / 2 - air, y - h / 2 - air, x + w / 2 + air, y + h / 2 + air];
  const RING = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
  /** Push pins { x, y, r } that touch a few pixels apart, along the line between them. Moves x and y. */
  function part(pins, gap) {
    for (let n = 0; n < 12; n++) pins.forEach((a, i) => pins.slice(i + 1).forEach(b => {
      const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1, over = a.r + b.r + gap - Math.max(Math.abs(dx), Math.abs(dy)); if (over <= 0) return;
      const k = over / 2 / far; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
    }));
  }
  /** Badges { x, y, r } that must be seen (the goal, the player): moved to the nearest place that touches no pin and not each other. */
  function beside(badges, pins, width, height) {
    const set = [...pins];
    for (const f of badges) {
      const free = (x, y) => set.every(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) >= p.r + f.r - 1), { x, y } = f;
      for (let far = 4; !free(f.x, f.y) && far <= 52; far += 2) for (const [a, b] of RING) {
        const X = x + a * far, Y = y + b * far; if (X < f.r || Y < f.r || X > width - f.r || Y > height - f.r || !free(X, Y)) continue; f.x = X; f.y = Y; break;
      }
      set.push(f);
    }
  }
  /** Move pin { x, y, r } up to `far` px to the nearest place clear of every box in `taken`. False if there is none.
   *  cross: px it will go further rather than have the straight way back to its true spot run over those boxes. */
  function nudge(pin, taken, far, width, height, cross = 0) {
    const free = (x, y) => x >= pin.r && y >= pin.r && x <= width - pin.r && y <= height - pin.r && !taken.some(t => touch(t, [x - pin.r, y - pin.r, x + pin.r, y + pin.r]));
    const { x, y } = pin; let best = null, low = Infinity;
    for (let d = 0; d <= far && d < low; d += 2) for (const [a, b] of d ? RING : [[0, 0]]) {
      if (!free(x + a * d, y + b * d)) continue; let over = 0;
      if (cross) for (let k = 0; k < d; k += 2) if (taken.some(t => x + a * k > t[0] && x + a * k < t[2] && y + b * k > t[1] && y + b * k < t[3])) over += 2 / d;
      const cost = d + over * cross; if (cost < low) { low = cost; best = [x + a * d, y + b * d]; }
    }
    if (best) [pin.x, pin.y] = best; return !!best;
  }
  const GAPS = [3, 6, 10, 14, 20, 28], EIGHT = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]];
  /** Names of pins { x, y, r, w, h, must }: each one next to its own pin, so none needs a line. A place is no good if it covers
   *  something in `taken`, or is not clearly (5 px) nearer its own pin than any other town's. The towns (must) are solved
   *  together, the rest one by one. A town with no clear place may cover boxes that have a `cost`; the caller then moves what
   *  they stand for. Returns [dx, dy, covered boxes] of the name's centre from its pin, or null. Adds the boxes to `taken`. */
  function pinNames(items, taken, towns, width, height) {
    const away = (box, p) => { const v = p.tall || p.r; return Math.hypot(Math.max(box[0] - p.x - p.r, 0, p.x - p.r - box[2]), Math.max(box[1] - p.y - v, 0, p.y - v - box[3])); }; // to the pin's edge: a drawn town is wider than a badge
    const places = (q, clear = 5) => {
      const list = [];
      GAPS.forEach((gap, g) => EIGHT.forEach(([ux, uy], side) => {
        const corner = ux && uy, slides = corner ? q.must ? [0, -0.15 * ux, -0.3 * ux] : [0] : q.must ? [0, -0.2, 0.2, -0.4, 0.4] : [0, -0.4, 0.4];
        for (const slide of slides) {   // a name beside a pin may slide along it a little, one at its corner towards it
          const x = q.x + ux * (q.w / 2 + q.r + (uy ? -q.r * 0.3 : gap)) + (ux && !uy ? 0 : slide * q.w), y = q.y + uy * (q.h / 2 + (q.tall || q.r) + (corner ? slide ? 1.6 : -2 : gap)) + (uy ? 0 : slide * q.h), box = boxOf(x, y, q.w, q.h, 1.5);
          if (box[0] < 1 || box[1] < 1 || box[2] > width - 1 || box[3] > height - 1) continue;
          const under = taken.filter(t => touch(t, box)); if (under.some(t => !q.must || !t.cost)) continue;
          const own = away(box, q); if (towns.some(p => (p.x !== q.x || p.y !== q.y) && away(box, p) < own + clear)) continue;
          list.push({ x, y, box, under, cost: g * 3 + side * 0.6 + Math.abs(slide) * 2 + under.reduce((sum, t) => sum + t.cost, 0) });
        }
      }));
      return list.length || !q.must || clear < 5 ? list.sort((a, b) => a.cost - b.cost).slice(0, 40) : places(q, 1);
    };
    const result = items.map(() => null), settle = (i, spot) => { if (spot) { taken.push(spot.box); result[i] = [spot.x - items[i].x, spot.y - items[i].y, spot.under]; } };
    const search = items.map((q, i) => ({ i, spots: q.must ? places(q) : null })).filter(t => t.spots).sort((a, b) => a.spots.length - b.spots.length), pick = [];
    const least = search.map((_, n) => search.slice(n).reduce((sum, t) => sum + (t.spots.length ? t.spots[0].cost : 200), 0)).concat(0);   // what the towns still open cost at best
    let best = [], low = Infinity, tries = 0;
    const next = (n, cost) => {
      if (cost + least[n] >= low || ++tries > 60000) return;
      if (n === search.length) { low = cost; best = [...pick]; return; }
      for (const spot of search[n].spots) if (!pick.some(p => p && touch(p.box, spot.box))) { pick.push(spot); next(n + 1, cost + spot.cost); pick.pop(); }
      pick.push(null); next(n + 1, cost + 200); pick.pop();   // no room: better one name missing than all in a heap
    };
    next(0, 0); search.forEach((t, n) => settle(t.i, best[n]));
    items.forEach((q, i) => { if (!q.must) settle(i, places(q)[0]); });
    return result;
  }
  /** Names of lands and waters { x, y, w, h, wide, flat, on }: at their spot or the nearest free one. A land is large, so its
   *  name (wide) may drift further, or lie on one line, flat = [w, h], when that keeps it clearly nearer home. on(x, y, w):
   *  does a name of this width lie on its land there? If it never does, it is left out. Returns [dx, dy, lies flat] or null. */
  function layout(items, taken, width, height) {
    const boxes = [...taken];
    const nearest = (q, w, h) => {
      const step = q.on ? 3 : 4, inside = (v, half, size) => Math.max(half + 4, Math.min(size - half - 4, v));
      for (let far = 0; far <= (q.wide ? 150 : 26); far += step) for (let n = 0, all = !far ? 1 : q.on ? Math.max(8, Math.round(far * 0.8)) : 16; n < all; n++) {
        const turn = n / all * Math.PI * 2; let x = q.x + Math.cos(turn) * far * 1.3, y = q.y + Math.sin(turn) * far; if (q.on) x = inside(x, w / 2, width);
        const box = boxOf(x, y, w, h, 2);
        if (box[0] >= 2 && box[1] >= 2 && box[2] <= width - 2 && box[3] <= height - 2 && !boxes.some(t => touch(t, box)) && (!q.on || q.on(x, y, w))) return { x, y, box, far };
      }
      return null;
    };
    return items.map(q => {
      let best = nearest(q, q.w, q.h), flat = false;
      if (q.flat && (!best || best.far > 12)) { const other = nearest(q, ...q.flat); if (other && (!best || other.far < best.far - 8)) { best = other; flat = true; } }
      if (!best) return null; boxes.push(best.box); return [best.x - q.x, best.y - q.y, flat];
    });
  }
  root.AVWorldMap = { townPicture, buildingPicture, sheet, base, fog, names, part, beside, nudge, pinNames, layout };
})(window);
