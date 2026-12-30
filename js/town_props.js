/* Art for the six towns (layouts in js/town_layouts.js): the landmarks and waystone, street props, and the paving under
 * them. Drawn in code like js/region_props.js, with the same key light from the upper left. Sprites are registered as
 * AVCustom species at the size they show in 2D; `models` holds the same landmarks as part lists for the 3D view.
 * Godot: bake each species to a texture; build each model once as a scene; paving becomes TileMap atlas tiles. */
(function (root) {
  'use strict';
  const rect = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /** A box lit from the upper left. Ramps are [shade, base, light, highlight]. */
  function box(g, r, x, y, w, h) {
    rect(g, r[1], x, y, w, h);
    rect(g, r[2], x, y, w, 1); rect(g, r[2], x, y, 1, h);
    rect(g, r[0], x + w - 1, y + 1, 1, h - 1); rect(g, r[0], x + 1, y + h - 1, w - 1, 1);
    if (r[3] && w > 3) rect(g, r[3], x, y, Math.ceil(w / 3), 1);
  }
  /** An upright cylinder: light falls off from left to right. */
  function tube(g, r, x, y, w, h) {
    for (let i = 0; i < w; i++) { const t = i / Math.max(1, w - 1); rect(g, t < 0.12 ? r[1] : t < 0.35 ? r[3] || r[2] : t < 0.55 ? r[2] : t < 0.8 ? r[1] : r[0], x + i, y, 1, h); }
  }
  /** A filled ellipse, lit from the upper left unless `flat`. */
  function oval(g, r, cx, cy, rx, ry, flat = false) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      if ((x / (rx + 0.35)) ** 2 + (y / (ry + 0.35)) ** 2 > 1) continue;
      const l = -x / rx - y / ry;
      rect(g, flat ? r : l > 0.95 ? r[3] || r[2] : l > 0.3 ? r[2] : l > -0.6 ? r[1] : r[0], cx + x, cy + y);
    }
  }
  function line(g, c, x0, y0, x1, y1, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) rect(g, c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w);
  }
  function ring(g, c, cx, cy, rx, ry, from = 0, to = 6.3) {
    for (let a = from; a < to; a += 0.6 / Math.max(rx, ry)) rect(g, c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  const WOOD = ['#4a2f1f', '#6e4a30', '#946640', '#b98552'], DARKWOOD = ['#2c1e16', '#443022', '#5f4531', '#7d5d42'];
  const STONE = ['#55524f', '#77736c', '#9a958b', '#bfb9ab'], SAND = ['#8a5730', '#b9793f', '#dba05a', '#f3c982'];
  const COLD = ['#4d5666', '#6d7889', '#94a1b2', '#c4d0dc'], GRAVE = ['#39344a', '#554e68', '#776f8c', '#9d95b2'];
  const PALE = ['#8f91bd', '#bfc1e4', '#dfe0f6', '#ffffff'], GOLD = ['#8a6420', '#c4952f', '#edc65a', '#fff0a8'];
  const STEEL = ['#252a38', '#3c4459', '#5a6580', '#8996b4'], RED = ['#7a2430', '#b03a42', '#d85d5a', '#f08f7c'];
  const TEAL = ['#1c5560', '#2b7f8a', '#46aab0', '#86d8d4'], WATER = ['#1f5f86', '#2f86b0', '#56b4d6', '#b8ecf6'];
  const PALM = ['#2d5a2c', '#417a38', '#67a24b', '#9acb68'], CLAY = ['#7a3e22', '#a5552f', '#c8743f', '#e39a5c'];

  /** Striped market awning over a counter. */
  function stall(g, cloth, pale, counter) {
    box(g, WOOD, 2, 9, 2, 14); box(g, WOOD, 20, 9, 2, 14);
    rect(g, 'rgba(0,0,0,.35)', 4, 9, 16, 6);
    for (let i = 0; i < 7; i++) {
      const c = i % 2 ? [pale[0], pale[1]] : [cloth[1], cloth[0]], x = 1 + i * 3 + (i > 5 ? 1 : 0);
      rect(g, i % 2 ? pale[1] : cloth[2], x, 3, 3, 2); rect(g, c[i % 2 ? 1 : 0], x, 5, 3, 4); rect(g, c[i % 2 ? 0 : 1], x, 9, 3, 2);
      rect(g, c[i % 2 ? 0 : 1], x + 1, 11, 1, 1);
    }
    rect(g, cloth[3], 1, 3, 8, 1);
    box(g, WOOD, 1, 15, 22, 8); rect(g, WOOD[3], 1, 15, 22, 1);
    counter(g);
  }
  function container(g, r) {  // ribbed shipping container, end doors on the right
    box(g, r, 1, 10, 30, 20); rect(g, r[2], 1, 10, 30, 3); rect(g, r[3], 1, 10, 12, 1);
    for (let x = 3; x < 20; x += 3) { rect(g, r[0], x, 14, 1, 14); rect(g, r[2], x + 1, 14, 1, 14); }
    rect(g, r[0], 21, 13, 1, 16); rect(g, r[0], 26, 13, 1, 16);
    for (const x of [23, 28]) { rect(g, '#c9d2e2', x, 14, 1, 14); rect(g, '#c9d2e2', x - 1, 21, 3, 1); }
    rect(g, '#f3f5fb', 6, 17, 9, 5); rect(g, r[1], 7, 18, 5, 1); rect(g, r[1], 7, 20, 7, 1);
    rect(g, r[0], 1, 30, 30, 1);
  }

  // [size in pixels, draw(g, frame), frames]
  const props = {
    // ---- landmarks
    tp_well: [48, g => {  // Sunscar's shaded well
      box(g, WOOD, 7, 14, 3, 27); box(g, WOOD, 38, 14, 3, 27);
      for (let i = 0; i < 8; i++) { const x = 3 + i * 5.25; rect(g, i % 2 ? '#f6e3bd' : '#cf5238', x, 6 + Math.abs(i - 3.5) * 0.7, 6, 7); rect(g, i % 2 ? '#d9bd8c' : '#9d3527', x, 13 + Math.abs(i - 3.5) * 0.7, 6, 3); rect(g, i % 2 ? '#d9bd8c' : '#9d3527', x + 1, 16 + Math.abs(i - 3.5) * 0.7, 3, 1); }
      rect(g, '#ff9b74', 9, 8, 5, 1); box(g, WOOD, 7, 19, 34, 2);
      line(g, '#e9d3a0', 23, 21, 23, 29); box(g, CLAY, 20, 28, 7, 5); rect(g, '#7a3e22', 20, 30, 7, 1);
      oval(g, SAND, 24, 33, 18, 5); oval(g, '#5d3a1f', 24, 33, 14, 3, true); oval(g, WATER[0], 24, 34, 13, 2, true); rect(g, WATER[3], 15, 34, 6, 1); rect(g, WATER[2], 25, 35, 8, 1);
      for (let y = 35; y < 46; y++) { const w = y < 38 ? 18 : 18 - (y > 43 ? y - 43 : 0); for (let x = -w; x <= w; x++) { if (y < 38 && Math.abs(x) < 15 - (y - 35) * 5) continue; const t = (x + 18) / 36; rect(g, SAND[t < 0.3 ? 2 : t < 0.7 ? 1 : 0], 24 + x, y); } }
      for (let r = 0; r < 3; r++) { rect(g, '#8a5730', 7, 38 + r * 3, 34, 1); for (let x = 9 + r % 2 * 4; x < 41; x += 8) rect(g, '#8a5730', x, 39 + r * 3, 1, 2); }
      for (let x = 9; x < 38; x += 6) rect(g, TEAL[2], x, 36, 2, 2);
    }],
    tp_hearth: [48, (g, f) => {  // Rimehold's fire bowl under a timber frame
      box(g, DARKWOOD, 4, 8, 4, 35); box(g, DARKWOOD, 40, 8, 4, 35); box(g, DARKWOOD, 1, 7, 46, 4);
      rect(g, '#f4fbff', 1, 5, 46, 2); for (const x of [4, 13, 22, 35, 43]) { rect(g, '#f4fbff', x, 7, 2, 2); rect(g, '#c3e6f6', x, 9, 1, 2); }
      line(g, '#20242e', 14, 11, 18, 21); line(g, '#20242e', 34, 11, 30, 21); box(g, STEEL, 17, 20, 14, 7); oval(g, '#1b1e28', 24, 20, 6, 1, true);
      rect(g, '#dfeaf2', 21, 16 - f, 1, 3); rect(g, '#dfeaf2', 26, 14 + f, 1, 3);
      const flame = [[24, 12], [19, 7], [29, 8], [15, 4], [33, 5]];
      for (const [x, h] of flame) for (let y = 0; y < h; y++) { const w = Math.max(1, (1 - y / h) * 5), sway = Math.round(Math.sin(y * 0.8 + f * 2 + x)); rect(g, y < h * 0.3 ? '#fff0a8' : y < h * 0.65 ? '#ffb13a' : '#f2652a', x - w / 2 + sway, 38 - y, w, 1); }
      oval(g, COLD, 24, 39, 17, 3); oval(g, '#3a2420', 24, 38, 13, 1, true); rect(g, '#ff7a2a', 15, 38, 18, 1); rect(g, '#ffd05a', 19, 38, 10, 1);
      for (let y = 40; y < 47; y++) { const w = 17 - (y - 40) * 0.6; for (let x = -w; x <= w; x++) { const t = (x + w) / (2 * w); rect(g, COLD[t < 0.3 ? 2 : t < 0.7 ? 1 : 0], 24 + x, y); } }
      for (const [x, y] of [[12, 42], [20, 43], [29, 42], [36, 43], [16, 45], [26, 45]]) rect(g, COLD[0], x, y, 4, 1);
      box(g, WOOD, 1, 42, 5, 5); box(g, WOOD, 42, 42, 5, 5);
    }, 2],
    tp_crane: [72, g => {  // Neon Harbor's gantry crane
      const Y = ['#1f4aa0', '#2f6fd6', '#55a0f5', '#a5d4ff'];
      box(g, Y, 17, 20, 5, 48); box(g, Y, 40, 20, 5, 48); for (let y = 24; y < 62; y += 12) { line(g, Y[0], 22, y, 39, y + 11); line(g, Y[1], 39, y, 22, y + 11); }
      box(g, STEEL, 13, 66, 13, 5); box(g, STEEL, 36, 66, 13, 5); for (const x of [15, 21, 38, 44]) rect(g, '#11141f', x, 69, 3, 2);
      box(g, Y, 3, 14, 66, 6); for (let x = 5; x < 68; x += 6) line(g, Y[0], x, 15, x + 3, 18);
      line(g, '#2c3040', 31, 2, 6, 14); line(g, '#2c3040', 31, 2, 66, 14); box(g, Y, 29, 1, 5, 14);
      box(g, STEEL, 24, 20, 14, 10); rect(g, '#6ff0ff', 26, 22, 10, 4); rect(g, '#d6fbff', 26, 22, 4, 2);
      line(g, '#20242e', 56, 20, 56, 32); line(g, '#20242e', 63, 20, 63, 32); box(g, RED, 50, 32, 19, 11); for (let x = 53; x < 68; x += 3) rect(g, RED[0], x, 35, 1, 7);
      rect(g, '#ff4f6a', 31, 0, 2, 2); rect(g, '#ff4f6a', 3, 12, 2, 2); rect(g, '#ff4f6a', 67, 12, 2, 2);
      for (let i = 0; i < 4; i++) { rect(g, '#22252f', 17, 58 + i * 3, 5, 1); rect(g, '#22252f', 40, 58 + i * 3, 5, 1); }
    }],
    tp_bell: [64, g => {  // Gloamhaven's bell tower
      box(g, GRAVE, 14, 22, 36, 41); for (let y = 27; y < 62; y += 5) { rect(g, GRAVE[0], 15, y, 34, 1); for (let x = 18 + y % 2 * 4; x < 49; x += 9) rect(g, GRAVE[0], x, y + 1, 1, 4); }
      for (const [x, y] of [[17, 29], [36, 34], [24, 49], [41, 54]]) rect(g, GRAVE[2], x, y, 5, 2);
      for (let y = 0; y < 14; y++) { const w = 3 + y * 1.55; rect(g, y % 3 ? '#3b2f57' : '#2b2143', 32 - w, 8 + y, w * 2, 1); rect(g, '#5d4b85', 32 - w, 8 + y, w * 0.6, 1); }
      rect(g, '#c9b06a', 31, 1, 2, 8); rect(g, '#c9b06a', 29, 3, 6, 2);
      for (let y = 24; y < 44; y++) { const w = y < 30 ? Math.sqrt(36 - (30 - y) ** 2) * 1.5 : 9; rect(g, '#171225', 32 - w, y, w * 2, 1); }
      rect(g, DARKWOOD[2], 23, 28, 18, 2); for (let y = 0; y < 11; y++) { const w = y < 3 ? 3 : y < 8 ? 4 : 6; for (let x = -w; x < w; x++) rect(g, GOLD[x < -w * 0.3 ? 2 : x < w * 0.4 ? 1 : 0], 32 + x, 30 + y); } rect(g, GOLD[0], 31, 41, 2, 2);
      for (let y = 50; y < 63; y++) { const w = y < 54 ? Math.sqrt(25 - (54 - y) ** 2) : 5; rect(g, '#221a30', 32 - w, y, w * 2, 1); } rect(g, '#ffb347', 30, 55, 1, 1); rect(g, '#6d9c50', 14, 57, 6, 6); rect(g, '#4a7340', 16, 51, 3, 7); rect(g, '#4a7340', 45, 25, 4, 9); rect(g, '#6d9c50', 47, 23, 3, 5);
      rect(g, GRAVE[3], 13, 21, 38, 2); rect(g, GRAVE[0], 11, 62, 42, 2);
    }],
    tp_orrery: [48, (g, f) => {  // Starfall's brass star clock
      box(g, PALE, 11, 41, 26, 6); box(g, PALE, 15, 37, 18, 4); tube(g, GOLD, 22, 27, 4, 10);
      ring(g, GOLD[0], 24, 19, 21, 7, 3.2, 6.3); ring(g, GOLD[1], 24, 19, 14, 16, 1.5, 4.8);
      oval(g, ['#c4681f', '#f2a53a', '#ffd76a', '#fff6cf'], 24, 19, 6, 6);
      ring(g, GOLD[2], 24, 19, 14, 16, 4.7, 7.9); ring(g, GOLD[3], 24, 19, 14, 16, 5.0, 5.6); ring(g, GOLD[2], 24, 19, 21, 7, 0, 3.2); ring(g, GOLD[1], 24, 20, 21, 7, 0, 3.2);
      const orb = (a, rx, ry, r, c) => oval(g, c, Math.round(24 + Math.cos(a) * rx), Math.round(19 + Math.sin(a) * ry), r, r);
      orb(0.7 + f * 0.35, 21, 7, 3, ['#24398f', '#3d61cf', '#6f97f2', '#cfe0ff']); orb(3.5 + f * 0.35, 21, 7, 2, ['#7a2f6d', '#b94fa2', '#e989cd', '#ffd8f2']); orb(5.3 + f * 0.25, 14, 16, 2, TEAL);
      rect(g, '#34408f', 13, 43, 22, 2); for (let x = 14; x < 34; x += 4) rect(g, GOLD[2], x, 43, 2, 2);
    }, 4],
    tp_waystone: [26, (g, f) => {  // a leaning marker stone with a lit spiral
      for (let y = 3; y < 23; y++) { const w = y < 6 ? 2 + (y - 3) : 5 + (y > 15 ? 1 : 0); for (let x = -w; x <= w; x++) { const t = x / w; rect(g, COLD[t < -0.5 ? 3 : t < 0.1 ? 2 : t < 0.65 ? 1 : 0], 13 + x + (y < 10 ? 1 : 0), y); } }
      const c = f ? '#c9fff4' : '#62e6cf';
      for (const [x, y, w, h] of [[11, 8, 6, 1], [16, 9, 1, 5], [11, 13, 5, 1], [10, 10, 1, 3], [12, 10, 3, 1], [13, 11, 1, 1], [13, 15, 1, 3], [12, 16, 3, 1]]) rect(g, c, x, y, w, h);
      rect(g, COLD[0], 5, 22, 17, 3); rect(g, COLD[2], 5, 22, 10, 1); rect(g, '#5d8a4a', 5, 21, 4, 2); rect(g, '#7fae5e', 18, 22, 3, 1);
    }, 2],
    // ---- Sunscar
    tp_awning: [24, g => stall(g, RED, ['#e0c491', '#fbe8c4'], h => { for (const [x, c] of [[4, '#ff8a4a'], [8, '#f2c23a'], [12, '#7fae4e'], [16, '#c4508a']]) { oval(h, c, x + 1, 14, 2, 1, true); rect(h, '#fff3', x, 13, 1, 1); } rect(h, WOOD[0], 4, 18, 16, 1); })],
    tp_awning_blue: [24, g => stall(g, TEAL, ['#e0c491', '#fbe8c4'], h => { for (const [x, c] of [[4, '#c8473f'], [9, '#e6b13f'], [14, '#3d61cf']]) { rect(h, c, x, 12, 4, 3); rect(h, '#fff5', x, 12, 4, 1); } rect(h, WOOD[0], 4, 18, 16, 1); })],
    tp_jars: [18, g => { oval(g, CLAY, 6, 11, 4, 5); rect(g, CLAY[2], 4, 4, 5, 3); rect(g, CLAY[0], 4, 6, 5, 1); rect(g, '#f3c982', 3, 10, 7, 1); oval(g, SAND, 13, 13, 3, 3); rect(g, SAND[2], 12, 8, 3, 2); rect(g, '#4a2f1f', 12, 8, 3, 1); }],
    tp_palm: [38, g => {
      for (let y = 12; y < 37; y++) { const x = 18 + Math.round(Math.sin((y - 12) / 13) * 2); rect(g, y % 3 ? WOOD[2] : WOOD[0], x, y, 4, 1); rect(g, WOOD[3], x, y, 1, 1); rect(g, WOOD[0], x + 3, y, 1, 1); }
      for (const [dx, dy, c] of [[-16, 8, 0], [16, 8, 0], [-17, 0, 1], [17, 0, 1], [-11, -8, 2], [11, -8, 1], [0, -10, 2], [-6, 12, 0], [7, 12, 0]]) for (let i = 0; i <= 18; i++) { const t = i / 18, x = 20 + dx * t, y = 12 + dy * t + t * t * 6; rect(g, PALM[c], x - 1, y, 3, 2); if (i % 2) rect(g, PALM[Math.max(0, c - 1)], x, y + 2, 1, 2); rect(g, PALM[c + 1], x - 1, y, 2, 1); }
      for (const [x, y] of [[17, 14], [21, 15], [19, 16]]) oval(g, CLAY, x, y, 1, 1);
    }],
    // ---- Rimehold
    tp_woodpile: [19, g => { for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) { const x = 1 + i * 3.6 + r * 1.8, y = 14 - r * 3; oval(g, WOOD[0], x + 1.5, y + 1, 1, 1, true); rect(g, '#d8ac74', x + 1, y, 2, 2); rect(g, '#a8763f', x + 2, y + 1, 1, 1); } rect(g, '#f4fbff', 6, 3, 7, 2); rect(g, '#cfeaf6', 4, 5, 3, 1); rect(g, '#cfeaf6', 13, 5, 2, 1); }],
    tp_fishrack: [24, g => { box(g, WOOD, 2, 4, 2, 19); box(g, WOOD, 20, 4, 2, 19); box(g, WOOD, 1, 5, 22, 2); box(g, WOOD, 1, 13, 22, 1); rect(g, '#f4fbff', 1, 4, 22, 1); for (const [x, y] of [[5, 7], [9, 7], [13, 7], [17, 7], [7, 14], [12, 14], [16, 14]]) { rect(g, '#8fb0c8', x, y, 2, 5); rect(g, '#d3e6f0', x, y, 1, 4); rect(g, '#5c7c96', x - 0.4, y + 5, 3, 1); } }],
    tp_icehole: [19, g => { oval(g, ['#8fc0d8', '#b9def0', '#e2f6ff', '#fff'], 9, 13, 8, 4); oval(g, '#17405e', 9, 13, 5, 2, true); rect(g, '#5a9ac0', 6, 12, 3, 1); line(g, WOOD[2], 16, 3, 10, 9); line(g, '#e8f4ff', 10, 9, 10, 13); rect(g, '#e0503f', 10, 11, 1, 2); }],
    // ---- Neon Harbor
    tp_noodle: [24, g => { box(g, STEEL, 2, 14, 20, 9); rect(g, '#1a1424', 3, 7, 18, 7); rect(g, '#ffcf7a', 4, 8, 16, 5); rect(g, '#7a3d2a', 9, 9, 3, 4); rect(g, '#f0c49a', 9, 8, 3, 2); box(g, ['#8a1f55', '#d13378', '#ff5fa0', '#ffb0d2'], 0, 2, 24, 5); for (const x of [3, 8, 13, 18]) rect(g, '#fff4c8', x, 4, 3, 1); rect(g, '#35e0f2', 0, 7, 24, 1); rect(g, '#e8ecf6', 14, 12, 4, 2); rect(g, '#fff', 15, 9, 1, 2); rect(g, '#35e0f2', 2, 18, 20, 1); }],
    tp_container: [32, g => container(g, TEAL)],
    tp_container_red: [32, g => container(g, RED)],
    tp_boat: [38, g => {  // moored skiff with a small wheelhouse
      for (let y = 22; y < 34; y++) { const w = y < 25 ? 18 : 18 - (y - 24) * 0.9; for (let x = -w; x <= w; x++) { const t = (x + w) / (2 * w); rect(g, y < 25 ? WOOD[t < 0.4 ? 3 : 2] : y < 27 ? '#e8ecf6' : (t < 0.35 ? TEAL[2] : t < 0.7 ? TEAL[1] : TEAL[0]), 19 + x, y); } }
      rect(g, '#2a1d18', 6, 23, 26, 2); box(g, ['#a9b1c6', '#d5dbe8', '#f3f5fb', '#ffffff'], 20, 13, 11, 10); rect(g, '#ffcf7a', 22, 15, 3, 4); rect(g, '#ffcf7a', 26, 15, 3, 4); box(g, RED, 19, 11, 13, 2);
      line(g, STEEL[1], 12, 6, 12, 22); line(g, STEEL[2], 12, 7, 5, 21); rect(g, '#ff5fa0', 11, 4, 3, 3); rect(g, WATER[3], 4, 34, 9, 1); rect(g, WATER[3], 22, 34, 11, 1);
    }],
    tp_bollard: [16, g => { tube(g, STEEL, 5, 6, 6, 9); box(g, STEEL, 4, 4, 8, 3); rect(g, '#ffbf45', 5, 9, 6, 1); rect(g, '#caa577', 3, 12, 10, 1); rect(g, '#9a7850', 3, 13, 10, 1); }],
    tp_buoy: [19, g => { oval(g, RED, 9, 13, 6, 4); rect(g, '#f3f5fb', 4, 12, 11, 2); box(g, STEEL, 7, 4, 5, 6); rect(g, '#ffe08a', 8, 2, 3, 2); }],
    // ---- Gloamhaven
    tp_stall_grave: [24, g => stall(g, ['#33264e', '#4d3a72', '#6d579a', '#9a85c6'], ['#8f86a6', '#b5acc9'], h => { for (const [x, l] of [[4, 5], [8, 3], [12, 6], [16, 4]]) { rect(h, '#f1ead2', x, 15 - l, 2, l); rect(h, '#ffb347', x, 13 - l, 1, 2); } rect(h, WOOD[0], 4, 18, 16, 1); })],
    // ---- Starfall
    tp_clock: [29, g => { box(g, PALE, 6, 4, 17, 24); rect(g, PALE[3], 4, 26, 21, 2); for (let y = 0; y < 4; y++) rect(g, '#34408f', 6 + (3 - y) * 2, y + 1, 17 - (3 - y) * 4, 1); oval(g, GOLD, 14, 12, 6, 6); oval(g, '#fdfdff', 14, 12, 4, 4, true); line(g, '#2c377e', 14, 12, 14, 9); line(g, '#2c377e', 14, 12, 17, 13); rect(g, '#34408f', 11, 21, 7, 5); rect(g, GOLD[2], 14, 22, 1, 3); rect(g, GOLD[2], 13, 25, 3, 1); }],
    tp_starlamp: [24, g => { tube(g, GOLD, 11, 11, 2, 12); rect(g, GOLD[0], 8, 22, 8, 2); rect(g, '#fff6cf', 11, 1, 2, 10); rect(g, '#fff6cf', 7, 5, 10, 2); for (const [x, y] of [[9, 3], [14, 3], [9, 7], [14, 7]]) rect(g, '#ffd76a', x, y, 2, 2); rect(g, '#fff', 11, 5, 2, 2); }],
    tp_stall_star: [24, g => stall(g, ['#2c377e', '#3f4da4', '#6474d0', '#a9b5f4'], ['#c3c5e6', '#eeeefc'], h => { for (const [x, c] of [[4, '#7ef0ff'], [9, '#ffb0ea'], [14, '#ffe08a']]) { rect(h, c, x + 1, 11, 2, 4); rect(h, c, x, 12, 4, 2); rect(h, '#fff', x + 1, 12, 1, 1); } rect(h, GOLD[1], 4, 18, 16, 1); })],
  };
  for (const [key, [size, draw, frames = 1]] of Object.entries(props)) root.AVCustom.registerSpecies(key, {
    size, frames: { idle: frames }, durations: frames > 1 ? { idle: Array(frames).fill(key === 'tp_hearth' ? 180 : 620) } : undefined, sideOnly: true, draw: (g, st, i) => draw(g, i),
  });

  // ------------------------------------------------------------------ 3D landmarks
  /* Parts: [shape, dimensions, colour, x, y, z, options]. Units are tiles, x/z from the landmark's centre, y up.
   * box: [w, h, d] · cyl: [top radius, bottom radius, height, sides] · ball: radius · ring: [radius, tube] · cone: [radius, height, sides]
   * options: glow (emissive), stone (laid-stone texture), rx/ry/rz (radians), spin (turns slowly). */
  // A park bench, as in the handheld monster games: chunky wooden slats on dark iron ends, facing the camera (south).
  const BENCH_WOOD = ['#c98746', '#b8743a', '#d99a55'], BENCH_IRON = '#353a4a', BENCH_IRON_LIT = '#4c5368';
  const bench = [
    ...[-0.53, 0.53].flatMap(x => [
      ['box', [0.08, 0.44, 0.08], BENCH_IRON, x, 0.22, 0.15], ['box', [0.08, 0.86, 0.08], BENCH_IRON, x, 0.43, -0.2],  // front leg, back leg up to the backrest
      ['box', [0.08, 0.06, 0.5], BENCH_IRON_LIT, x, 0.58, -0.02], ['box', [0.08, 0.06, 0.42], BENCH_IRON, x, 0.1, -0.03],  // armrest, foot rail
      ['box', [0.14, 0.04, 0.12], BENCH_IRON, x, 0.02, 0.15], ['box', [0.14, 0.04, 0.12], BENCH_IRON, x, 0.02, -0.2],     // feet
    ]),
    ...[0.12, 0, -0.12].map((z, i) => ['box', [1.0, 0.055, 0.1], BENCH_WOOD[i], 0, 0.44, z]),                              // seat slats
    ...[0.6, 0.76].map((y, i) => ['box', [1.0, 0.11, 0.045], BENCH_WOOD[i ? 2 : 1], 0, y, -0.215, { rx: -0.12 }]),           // backrest slats
  ];
  const models = {
    t_bench: bench,
    tp_boat: [
      ['box', [2.0, 0.34, 0.95], '#2b7f8a', 0, 0.16, 0], ['cone', [0.67, 0.8, 4], '#2b7f8a', -1.36, 0.16, 0, { rz: Math.PI / 2, rx: Math.PI / 4 }], ['box', [2.06, 0.1, 1.02], '#e8ecf6', 0, 0.36, 0], ['box', [1.86, 0.04, 0.8], '#6e4a30', 0, 0.42, 0],
      ['box', [0.75, 0.62, 0.7], '#d5dbe8', 0.45, 0.74, 0], ['box', [0.5, 0.24, 0.04], '#ffcf7a', 0.45, 0.8, 0.36, { glow: 0.8 }], ['box', [0.88, 0.08, 0.84], '#b03a42', 0.45, 1.09, 0],
      ['box', [0.05, 1.3, 0.05], '#3c4459', -0.45, 1.0, 0], ['ball', 0.08, '#ff5fa0', -0.45, 1.68, 0, { glow: 1 }],
    ],
    tp_well: [
      ['cyl', [1.15, 1.25, 0.6, 18], '#e0a05c', 0, 0.3, 0, { stone: 1 }], ['cyl', [1.02, 1.02, 0.04, 18], '#e8bd78', 0, 0.61, 0], ['cyl', [0.82, 0.82, 0.05, 18], '#2f86b0', 0, 0.62, 0, { glow: 0.25 }],
      ...[[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]].map(([x, z]) => ['box', [0.12, 2.3, 0.12], '#6e4a30', x, 1.15, z]),
      ...[...Array(6)].map((_, i) => ['box', [0.46, 0.06, 1.5], i % 2 ? '#f6e3bd' : '#cf5238', -1.15 + i * 0.46, 2.36 + (2.5 - Math.abs(i - 2.5)) * 0.07, 0]),
      ...[...Array(6)].map((_, i) => ['box', [0.46, 0.26, 0.05], i % 2 ? '#e8cf9f' : '#b8432f', -1.15 + i * 0.46, 2.22 + (2.5 - Math.abs(i - 2.5)) * 0.07, 0.76]),
      ['box', [2.2, 0.08, 0.08], '#6e4a30', 0, 2.1, 0], ['box', [0.03, 0.8, 0.03], '#e9d3a0', 0.1, 1.7, 0], ['cyl', [0.18, 0.14, 0.26, 10], '#a5552f', 0.1, 1.2, 0],
    ],
    tp_hearth: [
      ['cyl', [1.1, 0.95, 0.55, 16], '#94a1b2', 0, 0.28, 0, { stone: 1 }], ['cyl', [0.92, 0.92, 0.05, 16], '#ff7a2a', 0, 0.56, 0, { glow: 1 }],
      ['cone', [0.42, 1.0, 7], '#ff9a2a', 0, 1.0, 0, { glow: 0.75, flame: 1 }], ['cone', [0.28, 0.66, 6], '#f2552a', -0.42, 0.85, 0.12, { glow: 0.6, flame: 1 }], ['cone', [0.3, 0.72, 6], '#ff6a2a', 0.4, 0.88, -0.1, { glow: 0.6, flame: 1 }],
      ...[-1.25, 1.25].flatMap(x => [['box', [0.22, 2.5, 0.22], '#443022', x, 1.25, 0], ['box', [0.4, 0.4, 0.4], '#6e4a30', x, 0.2, 0.75]]),
      ['box', [3, 0.24, 0.3], '#5f4531', 0, 2.55, 0], ['box', [3.05, 0.12, 0.38], '#f4fbff', 0, 2.73, 0],
      ['box', [0.04, 0.6, 0.04], '#20242e', -0.3, 2.15, 0], ['box', [0.04, 0.6, 0.04], '#20242e', 0.3, 2.15, 0], ['cyl', [0.44, 0.34, 0.4, 12], '#3c4459', 0, 1.72, 0],
    ],
    tp_crane: [
      ...[-0.85, 0.85].flatMap(x => [-0.6, 0.6].flatMap(z => [['box', [0.2, 4, 0.2], '#328fea', x, 2, z, { glow: 0.42 }], ['box', [0.5, 0.25, 0.4], '#252a38', x, 0.12, z]])),
      ...[-0.85, 0.85].flatMap(x => [['box', [0.1, 1.7, 0.1], '#1f4aa0', x, 1.2, 0, { rx: 0.75 }], ['box', [0.1, 1.7, 0.1], '#1f4aa0', x, 2.6, 0, { rx: -0.75 }]]),
      ['box', [1.9, 0.2, 0.2], '#2f6fd6', 0, 3, 0.6], ['box', [1.9, 0.2, 0.2], '#2f6fd6', 0, 3, -0.6],
      ['box', [6.2, 0.34, 0.5], '#58baff', 1.0, 4.15, 0, { glow: 0.65 }], ['box', [0.24, 1.1, 0.24], '#4a92ea', 0, 4.85, 0], ['box', [3.3, 0.05, 0.05], '#2c3040', 1.6, 4.85, 0, { rz: -0.33 }], ['box', [2.1, 0.05, 0.05], '#2c3040', -1.0, 4.85, 0, { rz: 0.5 }],
      ['box', [0.9, 0.7, 0.8], '#3c4459', -0.2, 3.62, 0], ['box', [0.7, 0.34, 0.04], '#6ff0ff', -0.2, 3.66, 0.42, { glow: 0.9 }],
      ['box', [0.04, 1.3, 0.04], '#20242e', 2.7, 3.4, 0], ['box', [0.04, 1.3, 0.04], '#20242e', 3.5, 3.4, 0], ['box', [1.5, 0.8, 0.7], '#b03a42', 3.1, 2.4, 0], ['box', [1.52, 0.08, 0.72], '#ffbf45', 3.1, 2.8, 0],
      ['ball', 0.09, '#ff4f6a', 0, 5.45, 0, { glow: 1 }], ['ball', 0.09, '#ff4f6a', 4.05, 4.4, 0, { glow: 1 }],
    ],
    tp_bell: [
      ['box', [2.1, 2.2, 1.7], '#8d84a8', 0, 1.1, -0.2, { stone: 1 }], ['box', [2.3, 0.3, 1.9], '#39344a', 0, 0.15, -0.2], ['box', [2.3, 0.16, 1.9], '#8a82a0', 0, 2.24, -0.2],
      ['box', [0.62, 1.05, 0.06], '#221a30', 0, 0.62, 0.66], ['box', [0.5, 0.4, 0.05], '#4a7340', -0.8, 0.45, 0.67], ['box', [0.3, 0.7, 0.05], '#6d9c50', -0.9, 0.9, 0.67],
      ...[-0.85, 0.85].flatMap(x => [-0.85, 0.45].map(z => ['box', [0.32, 1.5, 0.32], '#8d84a8', x, 3.0, z, { stone: 1 }])),
      ['box', [2.3, 0.2, 1.9], '#776f8c', 0, 3.8, -0.2], ['cone', [1.6, 1.7, 4], '#3b2f57', 0, 4.75, -0.2, { ry: Math.PI / 4 }], ['box', [0.07, 0.6, 0.07], '#c9b06a', 0, 5.8, -0.2], ['box', [0.34, 0.07, 0.07], '#c9b06a', 0, 5.85, -0.2],
      ['cyl', [0.22, 0.46, 0.76, 12], '#f0ae39', 0, 3.1, 0.02, { glow: 0.84 }],
      ['cyl', [0.46, 0.58, 0.14, 12], '#ffdc74', 0, 2.68, 0.02, { glow: 1 }],
      ['ball', 0.12, '#ffa83a', 0, 2.52, 0.02, { glow: 0.84 }],
    ],
    tp_orrery: [
      ['cyl', [1.15, 1.25, 0.3, 16], '#bfc1e4', 0, 0.15, 0], ['cyl', [0.85, 0.95, 0.25, 16], '#eeeefc', 0, 0.42, 0], ['cyl', [0.08, 0.14, 1.0, 10], '#c4952f', 0, 1.0, 0],
      ['ball', 0.42, '#ffd76a', 0, 1.95, 0, { glow: 0.85 }],
      ['ring', [1.25, 0.035], '#edc65a', 0, 1.95, 0, { rx: 1.35 }], ['ring', [0.95, 0.035], '#edc65a', 0, 1.95, 0, { ry: 0.5 }], ['ring', [0.7, 0.03], '#c4952f', 0, 1.95, 0, { rx: 0.7, ry: 0.8 }],
      ['ball', 0.17, '#3d61cf', 1.25, 1.95, 0, { glow: 0.3, orbit: 1 }], ['ball', 0.12, '#e989cd', -0.95, 2.1, 0.1, { glow: 0.3, orbit: 1.7 }], ['ball', 0.1, '#46aab0', 0.45, 2.45, -0.45, { glow: 0.3, orbit: 2.4 }],
    ],
    tp_waystone: [
      ['cyl', [0.48, 0.56, 0.16, 9], '#6d7889', 0, 0.08, 0], ['box', [0.56, 1.35, 0.3], '#94a1b2', 0, 0.8, 0, { rz: 0.05 }], ['box', [0.38, 0.22, 0.28], '#a9b5c4', -0.03, 1.55, 0, { rz: 0.05 }],
      ['ring', [0.15, 0.03], '#62e6cf', -0.01, 1.05, 0.17, { glow: 1 }], ['box', [0.05, 0.34, 0.04], '#62e6cf', 0.01, 0.62, 0.16, { glow: 1 }],
    ],
  };

  // ------------------------------------------------------------------ paving
  const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const speck = (g, r, w, h, n, c) => { for (let i = 0; i < n; i++) rect(g, c, Math.floor(r() * w), Math.floor(r() * h)); };
  const patterns = {
    brick(g, w, h, { colors, mortar }, r) {
      const rh = h / 4; rect(g, mortar, 0, 0, w, h);
      for (let row = 0; row < 4; row++) for (let i = -1; i < 2; i++) { const x = i * 8 + (row % 2 ? 4 : 0), edge = x < 0 || x + 8 > w; rect(g, edge ? colors[row % 4] : pick(r, colors), x, row * rh, 7, rh - 1); }
      for (let i = 0; i < 4; i++) rect(g, 'rgba(255,240,210,.22)', Math.floor(r() * w), Math.floor(r() * 4) * rh, 3, 1);
    },
    plank(g, w, h, { colors, mortar }, r) {
      const bh = h / 4;
      for (let row = 0; row < 4; row++) {
        rect(g, colors[row], 0, row * bh, w, bh); rect(g, mortar, 0, row * bh + bh - 1, w, 1); rect(g, 'rgba(255,235,200,.13)', 0, row * bh, w, 1);
        if (r() < 0.55) { const x = 3 + Math.floor(r() * (w - 6)); rect(g, mortar, x, row * bh, 1, bh); rect(g, mortar, x - 2, row * bh + 1); }
        rect(g, 'rgba(0,0,0,.14)', Math.floor(r() * 9), row * bh + 1, 6, 1);
      }
    },
    ice(g, w, h, { colors, mortar }, r) {
      rect(g, colors[0], 0, 0, w, h); for (let i = 0; i < 5; i++) rect(g, colors[1 + i % 2], Math.floor(r() * w), Math.floor(r() * h), 3 + r() * 5, 1);
      const x = 2 + r() * (w - 8), y = 1 + r() * (h - 6); line(g, colors[3], x, y, x + 5, y + 4); if (r() < 0.4) { line(g, mortar, x + 2, y + 1, x + 7, y); }
    },
    panel(g, w, h, { colors, mortar }, r) {
      rect(g, colors[0], 0, 0, w, h); speck(g, r, w, h, 12, colors[1]); speck(g, r, w, h, 6, colors[2]);
      rect(g, mortar, 0, h - 1, w, 1); rect(g, mortar, w - 1, 0, 1, h); rect(g, colors[2], 0, 0, w - 1, 1); rect(g, colors[2], 0, 0, 1, h - 1); if (r() < 0.4) rect(g, colors[3], 4 + r() * 4, 4 + r() * 3, 5, 2);
    },
    asphalt(g, w, h, { colors }, r) {
      rect(g, colors[0], 0, 0, w, h); speck(g, r, w, h, 26, colors[1]); speck(g, r, w, h, 16, colors[2]);
      const pink = r() < 0.5; g.globalAlpha = 0.34; if (r() < 0.7) { const x = 2 + r() * 6, y = 2 + r() * (h - 6); rect(g, pink ? '#ff5fa0' : colors[3], x, y, 6, 1); rect(g, pink ? '#ff5fa0' : colors[3], x + 1, y + 2, 4, 1); } g.globalAlpha = 1;
    },
    flag(g, w, h, { colors, mortar }, r) {
      const pts = [...Array(5)].map((_, i) => [((i * 6.7) % w + r() * 3), ((i * 5.3) % h + r() * 2), i === 4 && r() < 0.5 ? colors[3] : colors[i % 3]]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let a = 1e9, b = 1e9, c = null;
        for (const p of pts) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const d = (p[0] + ox - x) ** 2 + (p[1] + oy - y) ** 2 * 1.5; if (d < a) { b = a; a = d; c = p[2]; } else if (d < b) b = d; }
        rect(g, Math.sqrt(b) - Math.sqrt(a) < 1 ? mortar : c, x, y);
      }
      speck(g, r, w, h, 4, colors[3]);
    },
    marble(g, w, h, { colors, mortar }, r) {
      const hw = w / 2, hh = h / 2;
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { rect(g, (i + j) % 2 ? colors[3] : colors[0], i * hw, j * hh, hw, hh); rect(g, (i + j) % 2 ? colors[1] : colors[2], i * hw, j * hh, hw, 1); }
      g.globalAlpha = 0.45; rect(g, mortar, 0, h - 1, w, 1); rect(g, mortar, w - 1, 0, 1, h); g.globalAlpha = 0.3; const x = r() * 8, y = r() * 4; line(g, mortar, x, y, x + 6, y + 5); g.globalAlpha = 1;
    },
    mosaic(g, w, h, { colors, mortar }, r) {
      rect(g, colors[1], 0, 0, w, h); const ch = h / 4;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) rect(g, r() < 0.06 ? colors[3] : colors[(x + y) % 2 ? 0 : 2], x * 4, y * ch, 3, ch - 1);
      if (r() < 0.3) { rect(g, mortar, 7, h / 2 - 3, 2, 6); rect(g, mortar, 5, h / 2 - 1, 6, 2); }
    },
  };
  /** Paint one w x h tile of a town's paving (js/town_layouts.js `paving`). Tiles join seamlessly; `seed` varies them. */
  function paving(g, w, h, spec, seed) { patterns[spec.pattern](g, w, h, spec, rng(seed + 7)); }
  const KINDS = { [root.AVWorld?.K.PLAZA ?? 8]: 'plaza', [root.AVWorld?.K.ROAD ?? 3]: 'road', [root.AVWorld?.K.BRIDGE ?? 9]: 'bridge' };
  /** The paving a map wants for a tile kind, or null for the biome's own ground. */
  function pavingFor(m, tile) { return m.paving && KINDS[tile] ? m.paving[KINDS[tile]] || (tile === 3 ? m.paving.plaza : null) : null; }

  root.AVTownArt = { keys: Object.keys(props), models, paving, pavingFor, brush: { rect, box, tube, oval, line, ring } };
})(window);
