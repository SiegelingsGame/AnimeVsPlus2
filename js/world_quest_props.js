/* Art for the 27 world-quest landmarks (js/world_quest_data.js). Each is our own design, drawn in code with the brushes of
 * js/town_props.js, and has three looks: 0 before its quest, 1 while it is open, 2 after. Keys are `wl_<quest id>_<stage>`.
 * The same landmarks as 3D part lists are in js/world_quest_models.js.
 * Godot: bake each key to a texture; the three looks are three child sprites of one landmark scene. */
(function (root) {
  'use strict';
  const { rect, box, tube, oval, line, ring } = root.AVTownArt.brush;
  // ramps: [shade, base, light, highlight]
  const WOOD = ['#4a2f1f', '#6e4a30', '#946640', '#b98552'], DARK = ['#2c1e16', '#443022', '#5f4531', '#7d5d42'], IRON = ['#1d2029', '#333846', '#4d5569', '#7a86a0'];
  const STONE = ['#55524f', '#77736c', '#9a958b', '#bfb9ab'], SLATE = ['#1c2430', '#2b3745', '#3d4d5e', '#5e7288'], PAPER = ['#b8a988', '#dccfae', '#f1e7cc', '#fffaf0'];
  const GOLD = ['#8a6420', '#c4952f', '#edc65a', '#fff0a8'], RED = ['#7a2430', '#b03a42', '#d85d5a', '#f08f7c'], GREEN = ['#2d5a2c', '#417a38', '#67a24b', '#9acb68'];
  const BLUE = ['#1f4a80', '#2f6fb0', '#559bdc', '#a5d4ff'], WHITE = ['#9aa3b5', '#c9d0dc', '#eaeef5', '#ffffff'], BRONZE = ['#1f5148', '#2f7564', '#4c9d84', '#8fd6b8'];
  const COPPER = ['#7a3a1c', '#a9562a', '#d2793e', '#f3b070'], MARBLE = ['#9a95ab', '#c5c0d2', '#e4e0ec', '#ffffff'], ASH = ['#393a3f', '#55575c', '#74767a', '#9b9d9f'], INK = '#2a2430';
  const SAND = ['#8a5730', '#b9793f', '#dba05a', '#f3c982'], CLOTH = ['#8c7d62', '#b5a484', '#d6c8a8', '#f0e6cc'];

  const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  /** 3x5 pixel digits. */
  function digits(g, c, text, x, y) {
    [...String(text)].forEach((d, n) => [...DIGITS[d]].forEach((on, i) => { if (on === '1') rect(g, c, x + n * 4 + i % 3, y + Math.floor(i / 3)); }));
  }
  /** Lines of handwriting: `n` short strokes, never real letters. */
  const scrawl = (g, c, x, y, w, seed = 0) => { for (let i = 0, at = 0; at < w; i++) { const n = 2 + (seed + i * 3) % 4; rect(g, c, x + at, y, Math.min(n, w - at), 1); at += n + 1; } };
  const flame = (g, x, y, f, big = 1) => {
    rect(g, '#ff8a2a', x - 1, y - 2 * big, 3, 3 * big); rect(g, '#ffd76a', x, y - 3 * big - f, 1, 3 * big + f); rect(g, '#fff6cf', x, y - 1, 1, 1);
  };
  const glow = (g, c, x, y, r) => { g.globalAlpha = 0.16; oval(g, c, x, y, r, r, true); g.globalAlpha = 0.22; oval(g, c, x, y, Math.round(r * 0.6), Math.round(r * 0.6), true); g.globalAlpha = 1; };
  const paper = (g, x, y, w, h, tint = PAPER, lines = 1) => { rect(g, tint[2], x, y, w, h); rect(g, tint[3], x, y, w, 1); rect(g, tint[0], x, y + h - 1, w, 1); for (let i = 0; i < lines; i++) rect(g, '#8b7a92', x + 1, y + 2 + i * 2, w - 2 - i % 2, 1); };
  const bell = (g, r, cx, y, w, h) => {
    for (let i = 0; i < h; i++) { const t = i / (h - 1), half = w * (t < 0.2 ? 0.45 + t : t < 0.75 ? 0.68 + t * 0.16 : 0.8 + (t - 0.75) * 0.8); for (let x = -half; x <= half; x++) { const s = x / half; rect(g, r[s < -0.55 ? 2 : s < -0.2 ? 3 : s < 0.3 ? 2 : s < 0.7 ? 1 : 0], cx + x, y + i); } }
    rect(g, r[0], cx - w, y + h - 2, w * 2 + 1, 1); rect(g, r[0], cx - 1, y + h, 3, 2);
  };

  // quest id: [size in pixels, draw(g, stage, frame)]
  const art = {
    'nine-lamps': [56, (g, s, f) => {  // a crooked iron post, nine paper lamps on uneven arms
      for (let y = 6; y < 53; y++) { const x = 27 + Math.round(Math.sin(y / 9) * 1.6); rect(g, IRON[1], x, y, 3, 1); rect(g, IRON[3], x, y); rect(g, IRON[0], x + 2, y); }
      box(g, STONE, 20, 50, 17, 5); rect(g, STONE[3], 21, 50, 9, 1);
      const lamps = [[28, 2, 0], [14, 9, 1], [42, 8, 1], [7, 20, 2], [21, 20, 2], [36, 19, 2], [49, 21, 2], [13, 33, 3], [43, 33, 3]];
      for (const [x, y] of lamps.slice(1)) { const top = y - 3; line(g, IRON[2], 28, top + 3, x, top); line(g, IRON[0], 28, top + 4, x, top + 1); rect(g, IRON[2], x, top, 1, 3); }
      lamps.forEach(([x, y], i) => {
        const lit = s === 2 || s === 1 && i === 8, c = lit ? (f + i) % 2 ? ['#d9642a', '#ffab4a', '#ffd98a', '#fffbe0'] : ['#e0702e', '#ffb75c', '#ffe3a0', '#fffbe8'] : ['#6a6070', '#8d8494', '#b0a7b4', '#d3ccd4'];
        if (lit) glow(g, '#ffb347', x, y + 5, 8);
        rect(g, IRON[0], x - 2, y - 1, 5, 1); oval(g, c, x, y + 4, 3, 4); for (const dy of [2, 5]) rect(g, c[0], x - 3, y + dy, 7, 1);
        if (lit) rect(g, '#fffbe0', x - 1, y + 3, 2, 3);
        rect(g, IRON[0], x - 1, y + 9, 3, 1); rect(g, lit ? RED[2] : RED[0], x, y + 10, 1, 2);
      });
      if (s === 2) { paper(g, 40, 46, 7, 5); rect(g, RED[1], 43, 45, 1, 1); }
    }],
    'seven-barrels': [48, (g, s) => {  // the tavern slate on two ale barrels
      for (const x of [3, 32]) { oval(g, WOOD, x + 6, 40, 6, 6); box(g, WOOD, x, 36, 13, 9); for (const y of [36, 40, 44]) rect(g, IRON[2], x, y, 13, 1); oval(g, WOOD[3], x + 6, 34, 5, 1, true); rect(g, GOLD[2], x + 6, 41, 2, 2); }
      box(g, WOOD, 8, 1, 32, 36); box(g, SLATE, 11, 4, 26, 30);
      for (let i = 0; i < 6; i++) { scrawl(g, '#e9eef0', 13, 7 + i * 3, 12 + (i * 5) % 7, i * 2); rect(g, '#e9eef0', 32, 6 + i * 3, 1, 2); rect(g, '#e9eef0', 34, 6 + i * 3, 1, 2); }
      rect(g, '#ffffff', 13, 26, 20, 2); line(g, '#0f141b', 27, 23, 34, 32); line(g, '#0f141b', 30, 27, 26, 33);
      if (s === 1) { rect(g, '#ffd24f', 19, 30, 9, 1); rect(g, '#ffd24f', 19, 29, 2, 3); for (const [x, y] of [[30, 28], [31, 28], [32, 29], [31, 30], [31, 32]]) rect(g, '#ffd24f', x, y); }
      if (s === 2) {
        rect(g, '#7ef0a0', 13, 29, 16, 1); rect(g, '#7ef0a0', 13, 31, 14, 1);
        oval(g, '#ffb0c8', 34, 30, 2, 2, true); rect(g, '#ffd24f', 32, 26, 5, 1); for (const x of [32, 34, 36]) rect(g, '#ffd24f', x, 25); rect(g, INK, 33, 30); rect(g, INK, 35, 30);
        for (let i = 0; i < 6; i++) { box(g, IRON, 2 + i * 7 + (i > 2 ? 1 : 0), 42, 5, 5); rect(g, '#fff4c8', 2 + i * 7 + (i > 2 ? 1 : 0), 41, 5, 2); } box(g, COPPER, 43, 37, 5, 10); rect(g, '#fff4c8', 43, 36, 5, 2); // six tankards and a bucket
      }
    }],
    'heavy-lunch': [56, (g, s) => {  // post-office scales losing to a lunchbox
      box(g, IRON, 18, 50, 21, 5); tube(g, RED, 26, 12, 5, 39); oval(g, GOLD, 28, 9, 4, 4); rect(g, INK, 28, 7, 1, 3);
      const t = [9, 6, 0][s]; line(g, IRON[3], 8, 14 + t, 48, 14 - t, 2); line(g, IRON[1], 8, 16 + t, 48, 16 - t);
      const pan = (x, y) => { line(g, IRON[2], x, y, x - 7, y + 14); line(g, IRON[2], x, y, x + 7, y + 14); oval(g, GOLD, x, y + 15, 9, 2); rect(g, GOLD[0], x - 6, y + 17, 13, 1); };
      pan(9, 15 + t); pan(47, 15 - t);
      const y = 21 + t; box(g, BLUE, 3, y, 13, 8); rect(g, BLUE[3], 3, y + 2, 13, 1); box(g, WHITE, 7, y - 2, 5, 2); rect(g, '#ffd24f', 8, y + 4, 3, 2);
      const stack = s ? 6 : 4; for (let i = 0; i < stack; i++) box(g, i % 2 ? IRON : ASH, 41 + i % 2, 27 - t - i * 3, 13 - i % 2 * 2, 3);
      if (s === 1) { box(g, WOOD, 45, 6, 4, 5); rect(g, WOOD[1], 48, 9, 4, 2); }
      if (s === 2) { for (let i = 0; i < 9; i++) rect(g, '#ffe9c4', 27, 20 + i * 3, i % 3 ? 2 : 3, 1); rect(g, '#ffe08a', 34, 44); rect(g, '#ffe08a', 38, 44); line(g, '#ffe08a', 34, 47, 36, 48); line(g, '#ffe08a', 36, 48, 38, 47); }
    }],
    'the-bell-he-waited-for': [48, (g, s, f) => {  // a ledger stone with three columns
      box(g, SLATE, 4, 43, 40, 5); box(g, SLATE, 7, 5, 34, 39); rect(g, SLATE[3], 7, 5, 34, 1);
      for (let y = 0; y < 5; y++) rect(g, SLATE[y ? 2 : 3], 11 + (4 - y) * 2, y + 1, 26 - (4 - y) * 4, 1);
      for (const x of [9, 20, 31]) { box(g, ['#131a24', '#1c2632', '#25313f'], x, 9, 8, 32); rect(g, SLATE[3], x, 8, 8, 1); }
      for (const x of [10, 21]) for (let i = 0; i < 9; i++) scrawl(g, '#a9bfd2', x, 12 + i * 3, 4 + (i + x) % 3, i + x);
      if (s < 2) { const c = s ? '#6d8298' : '#dfeaf4'; for (const [x, y, w] of [[33, 14, 4], [36, 15, 1], [35, 17, 2], [34, 18, 1], [34, 21, 1]]) rect(g, c, x, y, w, 1); }
      if (s) { rect(g, GOLD[2], 34, 26, 2, 1); rect(g, GOLD[1], 35, 27, 1, 2); }
      if (s === 2) { const w = f ? 1 : 0; line(g, RED[2], 34, 12, 34 + w, 24, 1); line(g, RED[1], 35, 12, 35 + w, 24, 1); bell(g, GOLD, 34 + w, 24, 5, 10); glow(g, '#ffe08a', 34, 29, 9); }
      rect(g, '#dcd8cc', 5, 45, 9, 2); rect(g, '#f2efe4', 33, 46, 10, 1);
    }],
    'the-island-that-moved': [56, (g, s, f) => {  // a striped buoy with a palm on top
      const b = f; rect(g, '#8fdcec', 6, 50 + b, 42, 1); rect(g, '#c9f4fa', 13, 52, 26, 1);
      for (let i = 0; i < 4; i++) for (let y = 0; y < 5; y++) { const w = 15 - Math.abs(i * 5 + y - 9) * 0.35; for (let x = -w; x <= w; x++) { const t = x / w, r = i % 2 ? WHITE : RED; rect(g, r[t < -0.6 ? 2 : t < -0.2 ? 3 : t < 0.4 ? 2 : t < 0.75 ? 1 : 0], 27 + x, 31 + b + i * 5 + y); } }
      box(g, IRON, 18, 28 + b, 19, 3); oval(g, GREEN, 27, 27 + b, 8, 2);
      for (let y = 10; y < 27; y++) { const x = 25 + Math.round((26 - y) ** 1.5 / 12); rect(g, y % 3 ? WOOD[2] : WOOD[0], x, y + b, 3, 1); rect(g, WOOD[3], x, y + b); }
      for (const [dx, dy, c] of [[-13, 5, 0], [12, 7, 0], [-14, -2, 1], [13, -1, 1], [-7, -7, 2], [7, -7, 1]]) for (let i = 0; i <= 13; i++) { const t = i / 13, x = 31 + dx * t, y = 10 + b + dy * t + t * t * 5; rect(g, GREEN[c], x - 1, y, 3, 2); rect(g, GREEN[c + 1], x - 1, y, 2, 1); }
      const slack = s ? 6 : 0; for (let i = 0; i <= 14; i++) { const t = i / 14; rect(g, '#d8b87a', 40 + t * 15, 36 + b + t * 8 + Math.sin(t * 3.1) * slack, 2, 1); }
      tube(g, GOLD, 25, 24 + b, 5, 5); rect(g, GOLD[0], 27, 29 + b, 1, 1);
      if (s === 2) {
        line(g, WOOD[1], 31, 1, 31, 12); box(g, SLATE, 32, 1, 17, 11);
        for (let i = 0; i < 5; i++) { rect(g, i % 2 ? '#fffaf0' : '#e8dcc0', 34 + i * 3, 3 + Math.abs(2 - i), 3, 6); rect(g, i % 2 ? RED[1] : INK, 35 + i * 3, 5 + Math.abs(2 - i)); }
        oval(g, GREEN, 46, 43, 4, 3); ring(g, GREEN[0], 46, 43, 2, 1); rect(g, RED[2], 42, 38, 3, 2); rect(g, RED[2], 47, 38, 3, 2);
      }
    }],
    'threat-level-pending': [48, (g, s, f) => {  // NOW SERVING
      box(g, WHITE, 12, 16, 24, 28); rect(g, RED[1], 12, 16, 24, 3); rect(g, RED[2], 12, 16, 12, 1); box(g, IRON, 8, 43, 32, 5);
      box(g, IRON, 2, 1, 44, 16); rect(g, '#0f0c14', 4, 3, 40, 12); for (let x = 6; x < 42; x += 4) rect(g, '#7a4a30', x, 4, 2, 1);
      const n = s === 0 ? 1 : s === 1 ? 1 + f : 3, c = s === 2 ? '#7dff9a' : '#ff6b5e';
      digits(g, c, `000${n}`, 17, 8); glow(g, c, 24, 10, 10);
      box(g, ['#241a22', '#3a2b38', '#574054'], 17, 23, 14, 4); paper(g, 20, 25, 8, s === 2 ? 14 : 5, PAPER, 1);
      if (s === 2) { digits(g, INK, 3, 22, 31); rect(g, '#3f9d5a', 21, 37, 6, 1); }
      box(g, s === 2 ? GREEN : RED, 21, 34 + (s === 2 ? 7 : 0), 6, s === 2 ? 1 : 5); rect(g, '#ffd24f', 13, 41, 22, 1);
      for (const x of [4, 41]) { tube(g, GOLD, x, 34, 3, 12); oval(g, GOLD, x + 1, 33, 1, 1); } rect(g, RED[1], 7, 36, 5, 2); rect(g, RED[1], 36, 36, 5, 2);
    }],
    'the-thank-you-wall': [56, (g, s, f) => {  // a tiled wall nobody has used, then everybody
      box(g, STONE, 1, 48, 54, 6); box(g, BLUE, 2, 14, 52, 35); rect(g, WHITE[2], 0, 11, 56, 4); rect(g, WHITE[3], 0, 11, 30, 1); rect(g, WHITE[0], 0, 14, 56, 1);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const c = (x + y) % 2 ? ['#cfe3f4', '#e8f3fb'] : ['#b9d3ea', '#d6e7f5']; rect(g, c[0], 3 + x * 6.3, 16 + y * 6.3, 5, 5); rect(g, c[1], 3 + x * 6.3, 16 + y * 6.3, 5, 1); }
      for (const x of [13, 41]) { box(g, WOOD, x, 6, 2, 6); } box(g, RED, 11, 1, 34, 8); scrawl(g, '#fff4c8', 14, 3, 28, 1); scrawl(g, '#ffd24f', 18, 6, 20, 3);
      const tint = [['#c9a43a', '#e8c65a', '#ffe58e', '#fffbd8'], ['#b9607e', '#e088a6', '#ffb8cc', '#ffe6ee'], ['#5f9c5a', '#8cc47e', '#bdeaa8', '#eaffdf'], PAPER, ['#5a83c0', '#86aee4', '#b9d6ff', '#eef6ff']];
      const notes = s === 0 ? 0 : s === 1 ? 3 : 26;
      for (let i = 0; i < notes; i++) { const x = s === 1 ? [8, 24, 39][i] : 4 + (i % 6) * 8 + (i * 5) % 3 - 1, y = s === 1 ? [20, 29, 22][i] : 16 + Math.floor(i / 6) * 6.5 + (i * 7) % 4, t = tint[i % 5]; paper(g, x, y, 7, 6, t, 2); rect(g, RED[2], x + 3, y); }
      if (s === 2) { oval(g, '#fff6cf', 28, 30, 6, 5, true); rect(g, IRON[2], 28, 24, 1, 2); oval(g, GOLD, 28, 30, 3, 3); rect(g, GOLD[2], 29, 27, 6, 3); rect(g, INK, 31, 27, 2, 1); }
      for (let i = 0; i < 4; i++) if (s) { const c = (i + f) % 2 ? '#fff6a8' : '#ffd24f'; oval(g, c, 8 + i * 11, 51 + i % 2, 2, 1, true); rect(g, c, 11 + i * 11, 50 + i % 2, 1, 1); }
      box(g, ['#6b7078', '#9aa1ab', '#c5ccd4', '#eef2f6'], 46, 43, 6, 5);
    }],
    'forty-years-overdue': [56, (g, s) => {  // a date stamp taller than you, standing on its own ink pad
      const OX = ['#4e1420', '#7b2333', '#a83a49', '#dc7d80'], NAVY = ['#141b33', '#222d52', '#344476', '#6275ad'];
      box(g, DARK, 4, 47, 48, 8); rect(g, OX[1], 7, 47, 42, 4); rect(g, OX[3], 7, 47, 42, 1); for (let x = 9; x < 48; x += 4) rect(g, OX[0], x, 49, 2, 1);
      box(g, NAVY, 11, 24, 34, 22); rect(g, NAVY[3], 11, 24, 34, 1); rect(g, GOLD[1], 13, 44, 30, 2); rect(g, GOLD[3], 13, 44, 12, 1); // the housing, and the plate that prints
      for (const [x, y] of [[13, 26], [42, 26], [13, 41], [42, 41]]) rect(g, GOLD[2], x, y);
      rect(g, '#0c1020', 16, 27, 24, 12); // the window: two number wheels with teeth
      for (const x of [17, 29]) { rect(g, PAPER[2], x, 28, 10, 10); rect(g, PAPER[3], x, 31, 10, 3); rect(g, PAPER[0], x, 28, 10, 1); rect(g, PAPER[0], x, 37, 10, 1); }
      const big = (d, x) => { g.save(); g.translate(x, 28); g.scale(2, 2); digits(g, s === 2 ? '#22304f' : '#b02a34', d, 0, 0); g.restore(); };
      if (s === 2) big(0, 31); else { big(4, 19); big(0, 31); }
      for (const x of [9, 45]) { rect(g, GOLD[1], x, 28, 2, 10); for (let y = 28; y < 38; y += 2) rect(g, GOLD[3], x, y, 2, 1); } // thumb wheels
      box(g, GOLD, 19, 40, 18, 3); rect(g, '#1b120a', 21, 41, 14, 1); // the slot for returns
      tube(g, GOLD, 25, 14, 7, 10); for (const y of [16, 20]) rect(g, GOLD[0], 24, y, 9, 1); oval(g, OX, 28, 8, 11, 7); rect(g, OX[3], 21, 4, 5, 2); rect(g, OX[0], 20, 13, 17, 1);
      if (s === 1) { rect(g, '#ffe9a8', 12, 33, 1, 5); rect(g, '#ffe9a8', 44, 34, 1, 4); line(g, WOOD[2], 50, 50, 46, 41, 1); for (let i = 0; i < 5; i++) rect(g, ['#f0b04a', '#ffd98a'][i % 2], 43 + i, 34 + i % 2, 1, 7); }
      if (s === 2) for (let i = 0; i < 7; i++) { const x = 46 + i % 2, y = 9 + i * 6; paper(g, x, y, 9, 5, PAPER, 1); rect(g, '#b02a34', x + 3, y + 3, 5, 1); }
    }],
    'the-2510': [56, (g, s, f) => {  // a shelter with its roof on upside down, full of old rain
      box(g, IRON, 4, 50, 48, 4); for (const x of [6, 47]) box(g, IRON, x, 17, 3, 34);
      rect(g, 'rgba(150,220,215,.22)', 9, 20, 38, 22); for (let i = 0; i < 5; i++) line(g, 'rgba(220,255,250,.35)', 12 + i * 8, 22, 9 + i * 8, 38);
      for (let y = 0; y < 10; y++) { const w = 27 - Math.max(0, y - 3) * 2; rect(g, IRON[y < 2 ? 3 : y < 7 ? 1 : 0], 28 - w, 8 + y, w * 2, 1); }
      const calm = s === 2; oval(g, calm ? ['#1b3f4a', '#2c6672', '#4a93a0', '#b8ece8'] : ['#122a33', '#1e4a55', '#357580', '#8fd0cc'], 28, 8, 24, 2); if (s === 1) for (let i = 0; i < 4; i++) ring(g, '#c9fff4', 12 + i * 11, 8, 2 + f, 1);
      box(g, WOOD, 11, 40, 34, 3); box(g, WOOD, 11, 35, 34, 2); for (const x of [13, 41]) rect(g, IRON[1], x, 43, 2, 8);
      oval(g, IRON, 28, 26, 8, 8); oval(g, calm ? '#fff6dc' : '#d6efe6', 28, 26, 6, 6, true); for (let a = 0; a < 13; a++) rect(g, INK, 28 + Math.cos(a / 13 * 6.28) * 5.4, 26 + Math.sin(a / 13 * 6.28) * 5.4);
      if (calm) { line(g, INK, 28, 26, 30, 23); line(g, INK, 28, 26, 32, 27); } else { const a = f ? 2.2 : 2.9; line(g, INK, 28, 26, 28 + Math.cos(a) * 4, 26 + Math.sin(a) * 4); line(g, RED[1], 28, 26, 28 - Math.cos(a) * 3, 26 - Math.sin(a) * 3); }
      box(g, GOLD, 41, 18, 7, 9); rect(g, INK, 43, 20, 3, 4);
      if (calm) { paper(g, 11, 22, 10, 12, PAPER, 3); rect(g, RED[2], 13, 30, 3, 2); rect(g, RED[2], 17, 30, 3, 2); glow(g, '#ffe9b0', 28, 26, 13); }
      else { glow(g, '#7ef0d0', 28, 26, 11); for (let i = 0; i < 3; i++) rect(g, '#8fd0cc', 10 + i * 17, 19 + (f * 4 + i * 3) % 14, 1, 2); }
    }],
    'table-nine': [56, (g, s, f) => {  // a table laid for four, under a lantern
      line(g, WOOD[1], 47, 4, 47, 52, 2); line(g, WOOD[2], 28, 5, 48, 4); rect(g, INK, 28, 6, 1, 3);
      const c = ['#c8482a', '#f07a3a', '#ffab5c', '#ffe0a0']; oval(g, c, 28, 13, 7, 5); for (const x of [23, 28, 33]) rect(g, c[0], x, 9, 1, 9); rect(g, INK, 25, 7, 7, 1); rect(g, INK, 25, 18, 7, 1); rect(g, RED[1], 28, 19, 1, 3); glow(g, '#ffb066', 28, 14, 14);
      const chair = (x, y, r = RED) => { box(g, r, x, y - 8, 7, 7); box(g, r, x - 1, y, 9, 3); rect(g, WOOD[0], x, y + 3, 1, 6); rect(g, WOOD[0], x + 6, y + 3, 1, 6); };
      chair(5, 36); chair(43, 36); chair(13, 31); chair(35, 31);
      tube(g, DARK, 25, 38, 6, 13); oval(g, DARK, 28, 51, 9, 2); oval(g, WOOD, 28, 36, 19, 6); oval(g, WOOD[3], 28, 35, 16, 4, true); rect(g, WOOD[2], 14, 36, 28, 1);
      for (const [x, y] of [[15, 34], [23, 32], [33, 32], [41, 34]]) { oval(g, WHITE, x, y, 3, 2); if (s === 1) { oval(g, IRON, x, y - 2, 3, 1); box(g, COPPER, x - 2, y - 5, 5, 3); } else if (s === 2) { oval(g, '#e0883a', x, y - 1, 2, 1, true); rect(g, '#8fd66a', x, y - 1); rect(g, 'rgba(255,255,255,.7)', x + (f ? 1 : 0), y - 5, 1, 2); rect(g, 'rgba(255,255,255,.4)', x - (f ? 1 : 0), y - 8, 1, 2); } else { for (let i = 1; i < 3; i++) oval(g, WHITE, x, y - i * 2, 3, 1); } }
      if (s < 2) { paper(g, 24, 38, 9, 5, PAPER, 1); }
      else { chair(24, 43, GREEN); scrawl(g, '#fff6cf', 25, 38, 5, 1); box(g, GOLD, 1, 16, 14, 13); paper(g, 3, 18, 5, 9, PAPER, 3); paper(g, 9, 18, 4, 9, PAPER, 2); rect(g, RED[2], 10, 24, 2, 2); }
    }],
    'the-eighth-umbrella': [64, (g, s, f) => {  // eight brass hooks, seven dark umbrellas and one made of sail
      g.save(); g.translate(4, 8);
      box(g, WOOD, 2, 50, 52, 4); box(g, WOOD, 3, 8, 3, 43); box(g, WOOD, 50, 8, 3, 43); box(g, WOOD, 1, 6, 54, 6); rect(g, WOOD[3], 1, 6, 30, 1); for (let y = 0; y < 4; y++) rect(g, BLUE[y ? 1 : 2], 4 - y, 2 + y, 48 + y * 2, 1);
      for (let i = 0; i < 8; i++) {
        const x = 8 + Math.round(i * 5.4), last = i === 7; rect(g, GOLD[2], x, 12, 2, 2); rect(g, GOLD[1], x - 1, 13, 1, 2);
        const r = last ? CLOTH : i % 3 === 0 ? ['#141b2c', '#22304a', '#364a6c', '#5a7298'] : i % 3 === 1 ? ['#1e1424', '#33233c', '#4e385a', '#735a80'] : ['#122420', '#1f3b34', '#31574d', '#55807a'];
        paper(g, x - 2, 43, 5, 4, PAPER, last ? (s === 2 ? 1 : 0) : 1); if (last && s === 2) continue; // it is up on the roof, open
        ring(g, WOOD[2], x + 1, 15, 1, 2, 2.6, 6.5); for (let y = 0; y < 22; y++) { const w = y < 3 ? 1 : last ? 3.6 - y * 0.1 : 2.8 - y * 0.09; for (let d = -w; d <= w; d++) rect(g, r[d < -w * 0.4 ? 2 : d < w * 0.4 ? 1 : 0], x + d, 17 + y); } rect(g, IRON[3], x, 39, 1, 3);
        rect(g, r[3], x - 1, 27, 3, 1);
        if (last) { rect(g, '#7a94a8', x - 2, 21, 3, 3); rect(g, RED[1], x + 1, 31, 2, 3); line(g, CLOTH[0], x - 2, 25, x + 2, 23); }
      }
      if (s < 2) { oval(g, '#2f6c8c', 46, 53, 7, 2, true); rect(g, '#8fe0e6', 43, 52, 4, 1); rect(g, '#8fe0e6', 46, 45 + (f * 5), 1, 2); if (s) { rect(g, '#ffa04a', 48 + f, 53, 3, 1); rect(g, '#ffd08a', 47 + f, 52, 1, 2); } }
      g.restore();
      if (s === 2) { // the eighth umbrella: open, dry, and big enough for the whole rack
        rect(g, WOOD[2], 31, 12, 2, 6); glow(g, '#ffe9b0', 32, 20, 12);
        for (let y = 0; y < 13; y++) { const w = Math.sqrt(1 - ((12.5 - y) / 13) ** 2) * 31; for (let x = -Math.round(w); x <= w; x++) { const t = x / (w + 0.01), seg = Math.floor((t + 1) * 4); if (y > 10 && Math.abs((t + 1) * 4 - seg - 0.5) < (y - 10) * 0.16) continue; rect(g, seg % 2 ? CLOTH[t < 0.3 ? 3 : 2] : CLOTH[t < 0.3 ? 2 : 1], 32 + x, 1 + y); } }
        for (const x of [-20, -9, 9, 20]) line(g, CLOTH[0], 32, 1, 32 + x, 12); rect(g, GOLD[2], 31, 0, 2, 2);
        rect(g, '#7a94a8', 15, 7, 6, 4); rect(g, RED[1], 42, 6, 5, 4); rect(g, GOLD[2], 29, 6, 4, 3); for (const [x, y] of [[14, 6], [21, 11], [41, 5], [47, 10]]) rect(g, INK, x, y);
        oval(g, WHITE, 50, 60, 2, 1); rect(g, GOLD[3], 50, 59);
      }
    }],
    'job-number-nought': [56, (g, s) => {  // sixty years of job papers on two tree trunks
      for (const x of [5, 44]) { tube(g, WOOD, x, 12, 7, 42); for (let y = 16; y < 52; y += 6) rect(g, WOOD[0], x + 2 + y % 3, y, 2, 3); oval(g, GREEN, x + 3, 9, 6, 4); oval(g, GREEN, x + (x > 20 ? 6 : 0), 12, 3, 2); }
      box(g, WOOD, 7, 13, 42, 32); rect(g, DARK[0], 9, 15, 38, 28);
      const tint = [PAPER, ['#a58a5a', '#cdb07a', '#e6cf9c', '#fff2cf'], ['#9a8f86', '#c4b9ae', '#ded6cc', '#f8f4ee'], ['#a86a4a', '#d09068', '#eab890', '#ffe2c6']];
      for (let i = 0; i < 34; i++) paper(g, 8 + (i * 13) % 33, 21 + (i * 7) % 20, 7 + i % 3, 6, tint[i % 4], 2);
      box(g, GOLD, 17, 8, 23, 16); paper(g, 19, 10, 19, 12, PAPER, 0); for (let a = 0; a < 40; a++) rect(g, INK, 28 + Math.round(Math.cos(a / 6.36) * 3), 14 + Math.round(Math.sin(a / 6.36) * 3), 2, 1); rect(g, RED[1], 20, 11, 2, 1); rect(g, RED[1], 35, 11, 2, 1);
      rect(g, s === 2 ? '#3f9d5a' : s ? '#d8892a' : RED[1], 22, 19, 13, 1);
      if (s === 1) { oval(g, '#c98a3a', 37, 24, 2, 2, true); line(g, INK, 30, 25, 42, 24); rect(g, GOLD[2], 42, 23, 3, 2); }
      if (s === 2) { line(g, '#3f9d5a', 21, 22, 35, 12, 2); line(g, INK, 28, 44, 28, 46); tube(g, COPPER, 26, 46, 5, 9); rect(g, COPPER[3], 27, 46, 1, 8); rect(g, RED[2], 22, 45, 5, 3); rect(g, RED[2], 30, 45, 5, 3); rect(g, RED[3], 27, 45, 3, 3); }
    }],
    'the-seat-by-the-window': [48, (g, s, f) => {  // a message board full of "maybe later"
      for (const x of [6, 39]) box(g, ['#1a2a4a', '#28406c', '#3d5e98', '#7aa0dc'], x, 10, 4, 36); box(g, STONE, 3, 44, 42, 4);
      for (let y = 0; y < 7; y++) rect(g, ['#8ab4f0', '#5480c4', '#3d62a0', '#3d62a0', '#2f4d82', '#2f4d82', '#223a66'][y], 6 - y, 2 + y, 36 + y * 2, 1);
      box(g, ['#3a4a6a', '#e4ebf4', '#f6f9fd', '#ffffff'], 8, 12, 32, 28); rect(g, '#c4d2e4', 9, 13, 30, 26);
      const tint = [['#c9a43a', '#e8c65a', '#ffe58e', '#fffbd8'], ['#b9607e', '#e088a6', '#ffb8cc', '#ffe6ee'], ['#5f9c5a', '#8cc47e', '#bdeaa8', '#eaffdf'], ['#5a83c0', '#86aee4', '#d2e6ff', '#ffffff'], ['#b8743a', '#e09a5a', '#ffc894', '#ffeedd']];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
        const x = 10 + c * 6, y = 14 + r * 6.4, i = r * 5 + c, open = s === 2 || s === 1 && i === 7;
        if (open) { paper(g, x, y, 5, 5, tint[(i * 2 + r) % 5], 2); rect(g, RED[1], x + 2, y); } else { rect(g, '#8c9ab0', x, y + 1, 5, 4); rect(g, '#b4c0d2', x, y + 1, 5, 2); line(g, '#6d7c94', x, y + 1, x + 2, y + 3); line(g, '#6d7c94', x + 4, y + 1, x + 2, y + 3); }
      }
      const lit = s === 2 ? '#fff0b0' : '#7ec4ff'; oval(g, lit, 24, 11, 3, 2, true); glow(g, lit, 24, 13, s === 2 ? 15 : 8 + f);
      box(g, WOOD, 14, 41, 20, 2); if (s === 2) { oval(g, COPPER, 19, 39, 3, 2); oval(g, COPPER, 26, 39, 3, 2); rect(g, '#fff0c0', 18, 38, 2, 1); rect(g, '#fff0c0', 25, 38, 2, 1); } else { oval(g, COPPER, 23, 39, 3, 2); rect(g, '#fff0c0', 22, 38, 2, 1); }
    }],
    'what-it-weighs': [56, (g, s) => {  // the empty dish is the heavy one
      box(g, IRON, 17, 50, 23, 5); tube(g, IRON, 26, 11, 5, 40); for (const y of [20, 32, 44]) rect(g, GOLD[1], 25, y, 7, 2);
      const t = [-7, -9, 0][s]; line(g, GOLD[2], 8, 12 + t, 48, 12 - t, 2); line(g, GOLD[0], 8, 14 + t, 48, 14 - t); oval(g, GOLD, 28, 12, 3, 3);
      const dish = (x, y) => { line(g, IRON[3], x, y, x - 7, y + 17); line(g, IRON[3], x, y, x + 7, y + 17); for (let i = 0; i < 4; i++) { const w = 9 - i * 1.8; rect(g, GOLD[3 - i] || GOLD[0], x - w, y + 18 + i, w * 2 + 1, 1); } };
      const L = 13 + t, R = 13 - t; dish(9, L); dish(47, R);
      box(g, BLUE, 3, L + 11, 5, 6); oval(g, RED, 14, L + 14, 2, 3); box(g, GREEN, 8, L + 13, 4, 4); rect(g, IRON[3], 4, L + 9, 3, 2); oval(g, COPPER, 9, L + 7, 3, 3); oval(g, COPPER, 6, L + 4, 1, 1); oval(g, COPPER, 12, L + 4, 1, 1); rect(g, INK, 8, L + 6); rect(g, s === 2 ? INK : '#fff', 10, L + 6, s === 2 ? 1 : 2, s === 2 ? 1 : 2);
      if (s) { box(g, COPPER, 43, R + 11, 9, 7); rect(g, COPPER[3], 51, R + 13, 3, 2); ring(g, INK, 47, R + 10, 4, 3, 3.1, 6.3); }
      if (s === 2) { for (let i = 0; i < 3; i++) box(g, ASH, 44 + i * 2, R + 8 - i * 2, 7 - i * 2, 2); rect(g, '#fff0a8', 48, R + 11, 1, 7); paper(g, 34, 34, 14, 14, PAPER, 5); rect(g, IRON[1], 31, 36, 4, 1); }
      else paper(g, 34, 38, 10, 7, PAPER, 0);
    }],
    'half-of-a-pair': [64, (g, s, f) => {  // two tuning forks, twice your height, leaning apart
      const V = ['#3f2470', '#6a3fb0', '#9a6ce0', '#d9b8ff'], A = ['#7a4a10', '#b8761c', '#eda83a', '#ffe08a'];
      box(g, STONE, 8, 57, 48, 6); rect(g, STONE[3], 8, 57, 26, 1);
      const fork = (r, x, lean) => {
        for (let y = 4; y < 57; y++) { const dx = Math.round((57 - y) * lean), put = (o, w) => { rect(g, r[1], x + dx + o, y, w, 1); rect(g, r[3], x + dx + o, y); rect(g, r[0], x + dx + o + w - 1, y); }; if (y < 33) { put(-7, 4); put(4, 4); } else if (y < 38) { put(-7 + (y - 33) * 0.9, 15 - (y - 33) * 1.8); } else put(-2, 5); }
        oval(g, r, x, 55, 5, 2);
      };
      const lean = s === 2 ? 0 : 0.13; fork(V, s === 2 ? 17 : 21, -lean); fork(A, s === 2 ? 46 : 43, lean);
      if (s === 1) for (let i = 0; i < 3; i++) { ring(g, '#c79bff', 14, 18, 9 + i * 3 + f, 4 + i, 2.6, 3.7); ring(g, '#ffcf6a', 50, 18, 9 + i * 3 + f, 4 + i, -0.5, 0.6); }
      if (s === 2) { for (const [r, c] of [[0, '#ffffff'], [1, '#ffd0f0'], [-1, '#c9fff0']]) ring(g, c, 32, 22, 27 + r, 7 + r); const a = f * 3.1; oval(g, '#ffffff', Math.round(32 + Math.cos(a) * 26), Math.round(22 + Math.sin(a) * 7), 2, 2, true); }
    }],
    'the-brazen-toll': [56, (g, s, f) => {  // a stair of giant coins that goes nowhere
      oval(g, STONE, 28, 50, 25, 4); tube(g, COPPER, 26, 3, 5, 44);
      const coin = (x, y) => {  // a thick rim, a sunk face, a stamped wave and a square hole; verdigris where the rain sits
        oval(g, '#3a2412', x, y + 4, 11, 3, true); oval(g, '#6b4420', x, y + 3, 11, 3, true); for (let i = -10; i < 11; i += 2) rect(g, '#a87434', x + i, y + 4 - Math.round(Math.abs(i) / 5), 1, 2);
        oval(g, '#e6bd6a', x, y, 11, 3, true); oval(g, '#a87a38', x, y, 9, 2, true); oval(g, '#c99a4c', x, y, 8, 1, true); rect(g, '#3a2412', x - 1, y, 3, 1); rect(g, '#fff0b8', x - 6, y - 2, 6, 1); rect(g, '#5aa88c', x + 5, y + 1, 4, 1); rect(g, '#5aa88c', x + 8, y + 4, 2, 2);
      };
      const coins = [[41, 43], [28, 38], [15, 33], [28, 26], [41, 21], [28, 14], [16, 9]];
      coins.forEach(([x, y]) => coin(x, y));
      [[5, 46], [17, 51], [39, 51], [51, 46]].forEach(([x, y], i) => { oval(g, GOLD, x, y, 4, 2); oval(g, s ? '#5a3a10' : '#1a1410', x, y - 1, 3, 1, true); rect(g, GOLD[0], x - 1, y + 2, 3, 2); if (s === 1 && i === 1) oval(g, '#caa04a', x, y - 1, 3, 1, true); if (s === 2) { flame(g, x, y - 2, (f + i) % 2, 2); glow(g, '#ffb347', x, y - 4, 7); } });
      if (s === 2) { box(g, COPPER, 30, 40, 7, 4); rect(g, COPPER[2], 35, 37, 3, 3); rect(g, COPPER[3], 36, 35, 1, 2); rect(g, COPPER[0], 31, 44, 1, 2); rect(g, COPPER[0], 35, 44, 1, 2); }
      if (s === 1) for (let i = 0; i < 4; i++) { g.globalAlpha = 0.28 + f * 0.08; oval(g, '#bff0e6', 9 + i * 6, 40 - i % 2, 1, 2, true); rect(g, '#bff0e6', 8 + i * 6, 42, 3, 6); g.globalAlpha = 1; }
    }],
    'a-town-needs-a-bell': [56, (g, s, f) => {  // two posts and a promise
      box(g, STONE, 3, 51, 50, 4); for (const x of [6, 45]) { tube(g, WOOD, x, 10, 5, 42); rect(g, WOOD[0], x, 22, 5, 1); rect(g, GOLD[1], x, 24, 5, 1); } box(g, WOOD, 2, 7, 52, 6); rect(g, WOOD[3], 2, 7, 30, 1);
      for (let y = 0; y < 6; y++) rect(g, y % 2 ? GREEN[1] : GREEN[2], 28 - y * 4.6, y + 1, y * 9.2 + 2, 1);
      if (s === 0) { box(g, IRON, 27, 13, 1, 9); oval(g, IRON, 27, 26, 6, 4); rect(g, IRON[2], 32, 25, 10, 2); rect(g, IRON[3], 23, 23, 5, 1); box(g, PAPER, 14, 36, 28, 11); scrawl(g, INK, 17, 39, 14, 2); scrawl(g, '#b98552', 17, 43, 20, 4); rect(g, WOOD[1], 27, 47, 2, 5); }
      if (s === 1) { const M = ['#7a4a30', '#a5684a', '#c98a64', '#e6b08a']; for (let y = 0; y < 32; y++) { const w = 7 + y * 0.42 + (y > 26 ? 2 : 0); for (let x = -w; x <= w; x++) { const t = x / w; rect(g, M[t < -0.5 ? 2 : t < -0.1 ? 3 : t < 0.5 ? 1 : 0], 28 + x, 19 + y); } } for (const [x, y] of [[21, 34], [30, 27], [35, 38], [26, 44], [19, 45], [33, 47]]) { oval(g, M[0], x, y, 1, 1, true); rect(g, M[3], x - 1, y + 1); } rect(g, '#d8b87a', 16, 30, 25, 1); rect(g, '#d8b87a', 14, 40, 29, 1); }
      if (s === 2) { const dx = f ? 1 : 0; rect(g, IRON[1], 26, 13, 5, 4); bell(g, COPPER, 28 + dx, 16, 17, 30); for (const [x, y, r] of [[18, 34, 2], [30, 26, 1], [37, 35, 2], [25, 41, 1], [33, 40, 1], [21, 27, 1]]) { oval(g, COPPER[0], x + dx, y, r, r, true); rect(g, COPPER[3], x + dx - r, y + r); } box(g, ['#4f7d74', '#6fa89a', '#9ad0c0', '#d6f4ea'], 31 + dx, 29, 6, 5); line(g, '#e9d3a0', 28 + dx, 48, 28 + dx, 52, 1); glow(g, '#ffcf7a', 28, 32, 16); }
    }],
    'the-man-who-was-never-there': [56, (g, s, f) => {  // one giant filing drawer, open
      const M = ['#38465a', '#56687f', '#7d91a8', '#b9c8d8']; box(g, M, 10, 4, 34, 48); rect(g, M[3], 10, 4, 20, 1); rect(g, M[0], 12, 8, 30, 14); rect(g, '#1a222e', 13, 9, 28, 12);
      if (s < 2) for (let i = 0; i < 7; i++) { const x = 15 + i * 3.6; paper(g, x, 7 - i % 3 + (s === 0 ? f * (i % 2) : 0), 5, 14, PAPER, 4); }
      else { for (let i = 0; i < 4; i++) { paper(g, 15 + i * 6, 5 + i % 2, 6, 15, PAPER, 5); rect(g, ['#c8473f', '#3d61cf', '#5b8a52', '#c59a3c'][i], 15 + i * 6, 4 + i % 2, 4, 2); } line(g, '#d8b87a', 14, 14, 40, 14); rect(g, '#d8b87a', 26, 12, 3, 4); }
      box(g, M, 5, 21, 44, 22); rect(g, M[3], 5, 21, 44, 2); rect(g, M[0], 5, 42, 44, 1);
      box(g, GOLD, 17, 26, 20, 7); rect(g, s === 2 ? '#fff6cf' : '#241f28', 19, 28, 16, 3); if (s === 2) scrawl(g, INK, 21, 29, 12, 0); box(g, IRON, 20, 36, 14, 3); box(g, M, 10, 45, 34, 7); rect(g, M[0], 12, 46, 30, 1);
      if (s === 0) { paper(g, 1, 10 + f, 7, 6, PAPER, 1); paper(g, 46, 14 - f, 7, 6, PAPER, 1); paper(g, 47, 47, 7, 5, PAPER, 1); }
      if (s === 1) for (let i = 0; i < 3; i++) { paper(g, 6 + i * 3, 24 + i, 9, 12, [PAPER, WHITE, PAPER][i], 4); rect(g, IRON[3], 9 + i * 3, 23 + i, 3, 2); }
      if (s === 2) { box(g, WOOD, 50, 3, 2, 49); rect(g, GOLD[2], 47, 7, 4, 2); const C = ['#4c5058', '#6e737c', '#92979f', '#b9bdc3']; for (let y = 0; y < 30; y++) { const w = y < 4 ? 2 + y : 5 + y * 0.08; for (let x = -w; x <= w; x++) rect(g, C[x < -w * 0.4 ? 2 : x < w * 0.4 ? 1 : 0], 48 + x, 10 + y); } line(g, C[0], 48, 13, 48, 38); rect(g, WHITE[3], 50, 28, 3, 3); rect(g, COPPER[1], 50, 28, 3, 1); }
    }],
    'the-complaint': [48, (g, s, f) => {  // a desk bell the size of a cauldron
      box(g, MARBLE, 6, 42, 36, 5); box(g, MARBLE, 11, 28, 26, 14); rect(g, MARBLE[3], 11, 28, 15, 1); for (const x of [15, 22, 29]) { rect(g, MARBLE[0], x, 31, 1, 9); rect(g, MARBLE[3], x + 1, 31, 1, 9); } box(g, MARBLE, 7, 25, 34, 4);
      box(g, DARK, 11, 22, 26, 3); const r = GOLD; for (let y = 0; y < 13; y++) { const w = Math.sqrt(1 - ((12 - y) / 13) ** 2) * 13; for (let x = -w; x <= w; x++) { const t = x / Math.max(1, w); rect(g, r[t < -0.6 ? 1 : t < -0.15 ? 3 : t < 0.35 ? 2 : t < 0.7 ? 1 : 0], 24 + x, 9 + y); } } tube(g, IRON, 23, 5, 3, 4); oval(g, IRON, 24, 4, 3, 1);
      if (s === 0) for (let x = -9; x < 9; x++) { const y = Math.round((x / 9) ** 2 * 4); rect(g, 'rgba(214,208,220,.75)', 24 + x, 9 + y, 1, 2); }
      if (s) for (let i = 0; i < 2; i++) { ring(g, '#fff6cf', 24, 12, 16 + i * 4 + f, 7 + i * 2, 3.7, 5.7); }
      paper(g, 17, 32, 14, 8, WHITE, 2);
      if (s === 1) for (const [x, y] of [[6, 5], [40, 3], [44, 9]]) { rect(g, '#8a8f9c', x, y, 2, 1); rect(g, '#8a8f9c', x - 1, y - 1 + f, 1, 1); rect(g, '#8a8f9c', x + 2, y - 1 + f, 1, 1); }
      if (s === 2) { box(g, ['#5a2a7a', '#8a4ab0', '#b878dc', '#e6c4ff'], 1, 27, 15, 14); paper(g, 3, 29, 11, 10, PAPER, 2); oval(g, RED, 11, 37, 1, 1); paper(g, 33, 33, 11, 8, PAPER, 2); oval(g, WHITE, 43, 24, 3, 3); rect(g, INK, 42, 24); rect(g, INK, 44, 24); rect(g, INK, 43, 26); }
    }],
    'the-empty-slot': [64, (g, s, f) => {  // tournament bracket, red lacquer and gold
      const L = ['#5a1018', '#8f1e28', '#c23a3a', '#f07a62']; for (const x of [6, 54]) box(g, DARK, x, 52, 4, 11); box(g, GOLD, 1, 8, 62, 46); box(g, L, 3, 10, 58, 42); box(g, GOLD, 24, 1, 16, 8); rect(g, L[1], 26, 3, 12, 4);
      const slot = (x, y, w, on) => { rect(g, INK, x, y, w, 5); rect(g, on || '#f6ead0', x, y, w, 4); };
      for (let i = 0; i < 5; i++) for (const [x, side] of [[6, 0], [44, 1]]) {
        const y = 13 + i * 7.6, empty = side && i === 2;
        if (!empty) { slot(x, y, 14); scrawl(g, INK, x + 1, y + 1, 9 + i % 3, i + side * 2); }
        else if (s === 2) { slot(x - 1, y - 1, 16, GOLD[2]); rect(g, GOLD[3], x - 1, y - 1, 16, 1); scrawl(g, L[0], x + 1, y + 1, 11, 2); }
        else slot(x, y, 14, s === 1 ? '#ffffff' : f ? '#ffe58e' : '#5a3a30');
        const ex = side ? 43 : 20, tx = side ? 38 : 25; line(g, GOLD[2], ex, y + 2, tx, y + 2); }
      for (const x of [25, 38]) line(g, GOLD[2], x, 15, x, 45); line(g, GOLD[2], 25, 30, 38, 30); oval(g, GOLD, 32, 30, 5, 5); rect(g, L[1], 30, 28, 5, 5); rect(g, GOLD[3], 32, 27, 1, 7); rect(g, GOLD[3], 29, 30, 7, 1);
      if (s === 1) { rect(g, '#f4efe6', 49, 34, 5, 4); rect(g, '#cfc6b8', 49, 36, 5, 1); }
      if (s === 2) { glow(g, '#ffe08a', 51, 30, 11); box(g, DARK, 42, 53, 18, 2); for (let i = 0; i < 4; i++) { oval(g, ['#c4681f', '#f2922a', '#ffb85c', '#ffe0a0'], 45 + i * 4, 51, 1, 1); } }
    }],
    'exact-change': [56, (g, s, f) => {  // a washing machine with a jar on top as big as a barrel
      const P = ['#a03070', '#d8509a', '#ff8fc8', '#ffd0e8']; box(g, STONE, 6, 51, 44, 4); box(g, WHITE, 11, 24, 34, 28); rect(g, WHITE[3], 11, 24, 20, 1); box(g, P, 11, 24, 34, 6); rect(g, '#7dff9a', 38, 26, 4, 2); for (const x of [14, 19, 24]) oval(g, WHITE, x, 27, 1, 1);
      oval(g, IRON, 28, 41, 9, 9); oval(g, '#1b2a44', 28, 41, 7, 7, true); const a = s === 1 ? 0.6 : f * 1.5; for (let i = 0; i < 4; i++) oval(g, ['#ff8fc8', '#7ec4ff', '#ffd76a', '#9acb68'][i], Math.round(28 + Math.cos(a + i * 1.57) * 4), Math.round(41 + Math.sin(a + i * 1.57) * 4), 2, 1, true); line(g, 'rgba(255,255,255,.7)', 23, 38, 26, 35, 1);
      rect(g, 'rgba(190,235,245,.35)', 17, 4, 23, 20); rect(g, 'rgba(255,255,255,.75)', 19, 6, 2, 14); rect(g, '#bfe6f0', 17, 4, 1, 20); rect(g, '#7fa8b8', 39, 4, 1, 20); rect(g, '#7fa8b8', 17, 23, 23, 1); box(g, IRON, 16, 1, 25, 3);
      const coins = [0, 1, 46][s]; for (let i = 0; i < coins; i++) { const x = s === 1 ? 28 : 19 + (i * 7) % 19, y = 21 - (s === 1 ? 0 : Math.floor(i / 6) * 2); oval(g, i % 3 ? GOLD : i % 2 ? COPPER : WHITE, x, y, 1, 1); rect(g, GOLD[3], x - 1, y - 1); }
      if (s === 2) { paper(g, 2, 32, 14, 12, PAPER, 0); scrawl(g, RED[1], 4, 34, 9, 1); scrawl(g, INK, 4, 37, 10, 3); scrawl(g, INK, 4, 40, 8, 2); glow(g, '#ffe08a', 28, 13, 13); }
      glow(g, '#ff8fc8', 28, 27, 11);
    }],
    'the-route-that-sings': [64, (g, s, f) => {  // the bench nobody has ever sat on
      const L = ['#2f6a3c', '#469653', '#74c270', '#b9ec9c']; tube(g, WOOD, 48, 14, 3, 46);
      for (let i = 0; i < 26; i++) { const t = i / 25, w = Math.sin(t * 3.14) * 7; rect(g, L[1], 32 + i, 14 - Math.sin(t * 2.6) * 11, 1, 2 + w); rect(g, L[2], 32 + i, 14 - Math.sin(t * 2.6) * 11, 1, 2); } line(g, L[3], 34, 13, 56, 9); for (let i = 0; i < 4; i++) line(g, L[0], 37 + i * 5, 12 - i, 40 + i * 5, 17 - i);
      line(g, IRON[1], 41, 12, 41, 19); bell(g, COPPER, 41 + (s === 2 ? f : 0), 19, 5, 9);
      const seat = (y, h, r) => { for (let x = 3; x < 58; x++) { const c = Math.round(((x - 30) / 28) ** 2 * 6); rect(g, r[1], x, y - c, 1, h); rect(g, r[3], x, y - c, 1, 1); rect(g, r[0], x, y - c + h - 1, 1, 1); if (x % 14 === 2) rect(g, r[0], x, y - c, 1, h); } };
      for (const [x, y] of [[8, 46], [27, 50], [50, 46]]) { box(g, DARK, x, y - 12, 3, 21); } seat(38, 4, WOOD); seat(44, 3, WOOD); seat(51, 5, WOOD);
      for (const x of [5, 14, 22, 36, 46, 56]) { rect(g, L[1], x, 57, 1, 4); rect(g, L[2], x + 1, 58, 1, 3); rect(g, L[1], x + 2, 56, 1, 5); }
      if (s === 1) { oval(g, L, 12, 47, 4, 1); oval(g, RED, 12, 45, 2, 2); rect(g, '#fff', 11, 44); }
      if (s === 2) {
        [[13, 47, RED, 4], [22, 49, BLUE, 3], [30, 50, GOLD, 2]].forEach(([x, y, r, w]) => oval(g, r, x, y - 1, w, 2)); for (const [x, y] of [[29, 48], [31, 48], [30, 47]]) rect(g, '#fff2dc', x, y);
        box(g, WHITE, 42, 43, 5, 4); rect(g, WHITE[1], 47, 44, 2, 2); rect(g, 'rgba(255,255,255,.75)', 44 + f, 39, 1, 3); for (const [x, y] of [[8, 20], [22, 12], [58, 30]]) { rect(g, '#fff0a8', x, y + f, 1, 4); rect(g, '#fff0a8', x - 2, y + 3 + f, 2, 2); rect(g, '#fff0a8', x, y + f, 3, 1); }
      }
    }],
    'the-file-that-ate': [56, (g, s, f) => {  // a folder on its edge, open a crack
      const F = ['#a8701c', '#d99a30', '#f6c458', '#ffeeb0']; box(g, IRON, 6, 51, 44, 4); for (let x = 8; x < 48; x += 5) rect(g, '#35e0f2', x, 52, 2, 1);
      const open = [4, 7, 12][s]; box(g, F, 10, 6, 37, 45); box(g, F, 28, 1, 17, 6); rect(g, F[3], 29, 2, 9, 1); box(g, PAPER, 13, 9, 33, 40);
      rect(g, s === 2 ? '#fff2b8' : '#241a30', 13, 9, open + 3, 40); if (s === 2) glow(g, '#ffe08a', 19, 32, 14 + f);
      for (let x = 0; x < 34; x++) { const skew = Math.round(x * (0.02 + s * 0.06)); rect(g, F[x < 2 ? 3 : x < 12 ? 2 : 1], 13 + open + x * (1 - s * 0.06), 12, 1, 39 - skew); } rect(g, F[3], 13 + open, 12, 30, 1); rect(g, F[0], 13 + open, 50 - s, 28, 1);
      if (s < 2) { const y = 30, blink = s === 0 && f; if (!blink) { rect(g, '#7ef0ff', 14, y, 2, 3); rect(g, '#7ef0ff', 14 + open - 1, y, 2, 3); } }
      else { oval(g, ['#2f7fb0', '#55b4e0', '#9ae0fa', '#e0faff'], 19, 41, 6, 5 + f); line(g, INK, 15, 40, 17, 40); line(g, INK, 20, 40, 22, 40); rect(g, '#ffb0c8', 18, 43, 2, 1); for (let i = 0; i < 2; i++) { rect(g, '#ffffff', 21 + i * 3, 31 - i * 5 - f, 3, 1); rect(g, '#ffffff', 22 + i * 3, 32 - i * 5 - f); rect(g, '#ffffff', 21 + i * 3, 33 - i * 5 - f, 3, 1); } scrawl(g, '#6a3f0a', 31, 4, 11, 1); }
      if (s === 1) { box(g, WHITE, 6, 34, 11, 9); rect(g, '#7ec4ff', 8, 36, 7, 5); oval(g, '#ffd76a', 11, 38, 1, 1, true); rect(g, '#241a30', 6, 34, 2, 2); rect(g, '#241a30', 9, 33, 2, 2); }
      rect(g, '#35e0f2', 41, 45, 2, 2); rect(g, '#35e0f2', 38, 45, 2, 2);
    }],
    'three-sealed-notes': [56, (g, s) => {  // three letter slots at three heights, under three painted oars
      const oar = (x0, y0, x1, y1, c) => { line(g, WOOD[0], x0, y0 + 1, x1, y1 + 1, 2); line(g, WOOD[2], x0, y0, x1, y1, 2); for (let i = 0; i < 8; i++) { const t = i / 26; rect(g, c[i % 4 < 2 ? 1 : 2], x0 + (x1 - x0) * t - 2, y0 + (y1 - y0) * t, 6, 2); } };
      oar(6, 1, 40, 27, BLUE); oar(48, 1, 14, 27, RED); oar(26, 0, 27, 26, GREEN); if (s === 2) { box(g, GOLD, 22, 14, 12, 3); rect(g, GOLD[2], 20, 16, 3, 6); rect(g, GOLD[2], 33, 16, 3, 6); }
      box(g, WOOD, 15, 21, 26, 30); rect(g, WOOD[3], 15, 21, 15, 1); for (let y = 0; y < 4; y++) rect(g, y ? RED[1] : RED[2], 14 - y, 18 + y, 28 + y * 2, 1); box(g, STONE, 11, 50, 34, 5);
      [[18, 25, BLUE], [28, 31, GREEN], [18, 37, SAND]].forEach(([x, y, r], i) => { box(g, GOLD, x, y, 11, 5); rect(g, '#1b120a', x + 2, y + 2, 7, 1); const up = s === 2 || s === 1 && i < 2, fx = x > 20 ? 41 : 13; rect(g, IRON[2], fx, up ? y - 4 : y, 1, up ? 8 : 4); box(g, r, x > 20 ? fx + 1 : fx - 5, up ? y - 4 : y + 2, 5, 4); });
      box(g, DARK, 19, 43, 18, 7); rect(g, '#1b120a', 20, 44, 16, 5); if (s === 2) { oval(g, ['#7a3e22', '#a5552f', '#d08a5a', '#f0b88a'], 28, 46, 3, 3); rect(g, '#3a2418', 26, 43, 5, 1); rect(g, '#f0dcc0', 25, 47, 6, 1); }
    }],
    'the-eleventh-lantern': [56, (g, s, f) => {  // ten lanterns in two rows, and a hook set apart
      for (const x of [2, 40]) box(g, DARK, x, 6, 4, 47); box(g, DARK, 0, 4, 56, 5); box(g, DARK, 2, 26, 42, 4); box(g, STONE, 0, 51, 46, 4); rect(g, IRON[2], 3, 9, 2, 1); line(g, DARK[2], 6, 20, 12, 9, 2); line(g, DARK[2], 39, 20, 33, 9, 2);
      const lantern = (x, y, on, mended) => { rect(g, IRON[3], x, y - 3, 1, 3); rect(g, IRON[2], x - 2, y, 5, 1); rect(g, IRON[1], x - 3, y + 1, 7, 8); rect(g, on ? f ? '#ffd98a' : '#ffc25c' : '#3a4250', x - 2, y + 2, 5, 6); if (on) { rect(g, '#fff6cf', x, y + 4, 1, 3); glow(g, '#ffb347', x, y + 5, mended ? 9 : 6); } rect(g, IRON[0], x - 3, y + 9, 7, 2); if (mended) { rect(g, '#dfe6ee', x + 1, y + 2, 2, 3); rect(g, '#aab4c0', x + 2, y + 5); } };
      for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) lantern(9 + i * 7, 13 + r * 21, true);
      rect(g, IRON[3], 50, 9, 1, 4); rect(g, s === 1 ? GOLD[3] : IRON[3], 48, 13, 3, 1); rect(g, s === 1 ? GOLD[2] : IRON[2], 48, 11, 1, 2); if (s === 2) lantern(50, 17, true, true); else if (s === 1) rect(g, '#ffffff', 52, 11, 1, 1);
    }],
    'recruit-forty': [64, (g, s) => {  // six helmets on six posts
      box(g, STONE, 1, 57, 62, 5); const LATE = ['#7a2a22', '#a8412f', '#d26a42', '#f5a774'], H = [COPPER, GOLD, LATE, GOLD, COPPER];
      H.forEach((r, i) => { const x = 6 + i * 9, y = 33 + i % 2 * 2; tube(g, WOOD, x, y + 8, 3, 24 - i % 2 * 2); for (let k = 0; k < 7; k++) { const w = Math.sqrt(1 - ((6 - k) / 7) ** 2) * 5; for (let d = -w; d <= w; d++) rect(g, r[d < -1 ? 3 : d < 2 ? 2 : 1], x + 1 + d, y + k); } rect(g, r[0], x - 4, y + 7, 11, 2); rect(g, r === GOLD ? RED[1] : GOLD[3], x + 1, y - 2, 1, 7); rect(g, INK, x - 1, y + 9, 5, 2); });
      const x = 53, y = 38; tube(g, WOOD, x, y + 7, 3, 13); for (let k = 0; k < 7; k++) { const w = Math.sqrt(1 - (k / 7) ** 2) * 6; for (let d = -w; d <= w; d++) rect(g, LATE[d < -1 ? 3 : d < 2 ? 2 : 1], x + 1 + d, y + 1 + k); } rect(g, LATE[0], x - 5, y - 1, 13, 2);
      if (s === 0) rect(g, '#141a26', x - 4, y - 1, 11, 1); if (s === 1) { rect(g, '#7ec4ff', x - 4, y - 1, 11, 1); rect(g, GREEN[3], x + 1, y - 2, 2, 1); }
      if (s === 2) {
        rect(g, '#4a2f1f', x - 4, y - 2, 11, 2); line(g, WOOD[1], 58, 4, 58, 56, 2); for (let k = 0; k < 6; k++) rect(g, IRON[3], 59 - k / 2, k, k + 1, 1);
        for (let k = 0; k < 16; k++) { const yy = 54 - k * 3, xx = 59 + Math.round(Math.sin(k * 1.3) * 3); rect(g, GREEN[1], xx, yy, 2, 3); oval(g, GREEN, xx + (k % 2 ? 2 : -2), yy, 2, 1); if (k % 4 === 1) rect(g, GREEN[3], xx - 1, yy + 1, 1, 4); }
        for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) oval(g, '#ffffff', 59 + a, 6 + b, 1, 1, true); rect(g, '#ffd24f', 59, 6, 1, 1); oval(g, GREEN, 50, 34, 3, 2);
      }
    }],
    'the-unlit-name': [48, (g, s, f) => {  // a blank headstone with three taper holes
      const PALE = ['#6f6c68', '#9a968e', '#b9b4a8', '#d6d0c0']; oval(g, ASH, 24, 44, 19, 3); for (let y = 0; y < 30; y++) { const w = y < 7 ? 8 + Math.sqrt(49 - (7 - y) ** 2) * 0.75 : 13; for (let x = -w; x <= w; x++) { const t = x / w; rect(g, PALE[t < -0.75 ? 2 : t < -0.55 ? 3 : t < 0.55 ? 1 : 0], 24 + x, 14 + y); } } rect(g, PALE[3], 16, 23, 17, 13); rect(g, '#f4f0e4', 16, 23, 17, 1); rect(g, PALE[0], 16, 35, 17, 1);
      line(g, PALE[0], 13, 32, 17, 40); line(g, PALE[0], 35, 20, 33, 27); rect(g, '#4d5a44', 11, 39, 5, 4); rect(g, '#64735a', 32, 41, 5, 2); rect(g, '#64735a', 11, 38, 2, 1);
      [[17, 15], [24, 13], [31, 15]].forEach(([x, y], i) => { const lit = i < 2 || s === 2, h = i === 2 ? s === 2 ? 6 : 0 : 5 - i; rect(g, '#1c1c20', x - 1, y, 3, 1); if (h) { rect(g, '#cfc8b4', x - 1, y - h, 3, h); rect(g, '#efe9d8', x - 1, y - h, 1, h); rect(g, '#cfc8b4', x + 1, y, 1, 2); } if (lit) { flame(g, x, y - h - 1, (f + i) % 2); glow(g, '#ffb873', x, y - h - 2, 6); } });
      if (s === 1) { rect(g, '#cfc8b4', 28, 41, 5, 1); }
      if (s === 2) { g.globalAlpha = 0.75 + f * 0.2; scrawl(g, '#b0702c', 18, 27, 13, 2); scrawl(g, '#b0702c', 19, 30, 10, 5); g.globalAlpha = 1; }
    }],
  };

  /** A dark edge round the finished sprite, so it reads against any paving. */
  function edged(draw, size) {
    return g => {
      const sheet = document.createElement('canvas'); sheet.width = sheet.height = size;
      const s = sheet.getContext('2d', { willReadFrequently: true }); draw(s);
      const px = s.getImageData(0, 0, size, size).data, solid = (x, y) => x >= 0 && y >= 0 && x < size && y < size && px[(y * size + x) * 4 + 3] > 150;
      g.fillStyle = '#1a1420';
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
      g.drawImage(sheet, 0, 0);
    };
  }
  const keys = [];
  for (const [id, [size, draw]] of Object.entries(art)) for (const stage of [0, 1, 2]) {
    const key = `wl_${id}_${stage}`; keys.push(key);
    root.AVCustom.registerSpecies(key, { size, frames: { idle: 2 }, durations: { idle: [560, 560] }, sideOnly: true, draw: (g, st, i) => edged(c => draw(c, stage, i), size)(g) });
    root.AVTownArt.keys.push(key);
  }
  root.AVWorldQuestArt = { keys, size: id => art[id]?.[0] };
})(window);
