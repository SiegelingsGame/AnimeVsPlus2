/* ANIME VS+ — the land outside a town's walls, by map id. Only for the eye: nobody can walk there, and no rule reads it.
 * Plain numbers in tiles, `y` counted from the town's last row, so js/world3d.js (or a Godot scene) can place them as they are.
 * Godot: one PackedScene per town, a Path3D for the road and a MultiMesh for trees, grass and flowers.
 */
(function (root) {
  'use strict';
  const WOOD = '#8a6040', DARK = '#5e4129', PALE = '#b98a58', STONE = '#a79a8a', STONE2 = '#8e8376', CREAM = '#efe2c4', ROOF = '#9c4a38', WHEAT = '#d8bf7a', WHEAT2 = '#bfa05c', LEAF = '#5f9a44';
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const box = (w, h, d, c, x, y, z, o = {}) => ['box', [w, h, d], c, x, y, z, o], cyl = (a, b, h, c, x, y, z, o = {}, n = 8) => ['cyl', [a, b, h, n], c, x, y, z, o], ball = (r, c, x, y, z) => ['ball', r, c, x, y, z], cone = (r, h, n, c, x, y, z, o = {}) => ['cone', [r, h, n], c, x, y, z, o];

  const MODELS = {
    post: [box(0.13, 0.62, 0.13, WOOD, 0, 0.31, 0), box(0.17, 0.06, 0.17, DARK, 0, 0.64, 0)],
    rail: [box(0.07, 0.08, 2, PALE, 0, 0.48, 1), box(0.07, 0.08, 2, PALE, 0, 0.25, 1)],
    railx: [box(2, 0.08, 0.07, PALE, 1, 0.48, 0), box(2, 0.08, 0.07, PALE, 1, 0.25, 0)],
    milestone: [box(0.42, 0.55, 0.24, STONE, 0, 0.27, 0), cyl(0.21, 0.21, 0.24, STONE, 0, 0.55, 0, { rx: Math.PI / 2 }, 12), box(0.26, 0.05, 0.02, STONE2, 0, 0.42, 0.13)],
    fingerpost: [cyl(0.06, 0.08, 1.7, DARK, 0, 0.85, 0), box(0.85, 0.2, 0.06, PALE, 0.36, 1.45, 0, { ry: 0.3 }), box(0.7, 0.2, 0.06, WOOD, -0.3, 1.2, 0, { ry: -0.4 }), cone(0.12, 0.16, 4, DARK, 0, 1.77, 0)],
    rocks: [ball(0.32, STONE, 0, 0.12, 0), ball(0.22, STONE2, 0.36, 0.08, 0.14), ball(0.14, STONE, -0.3, 0.05, 0.2)],
    wheat: [...range(9, i => box(0.05, 0.62 + (i % 3) * 0.07, 0.05, i % 2 ? WHEAT : WHEAT2, (i % 3 - 1) * 0.3 + (i % 2) * 0.08, 0.32, (Math.floor(i / 3) - 1) * 0.3, { rz: (i % 5 - 2) * 0.06 })), ...range(9, i => box(0.1, 0.2, 0.1, WHEAT, (i % 3 - 1) * 0.3 + (i % 2) * 0.08, 0.68 + (i % 3) * 0.07, (Math.floor(i / 3) - 1) * 0.3))],
    furrow: [box(1, 0.09, 0.42, '#7a5539', 0, 0.045, 0), ...range(3, i => ball(0.13, i % 2 ? LEAF : '#7cb456', (i - 1) * 0.32, 0.17, 0))],
    hay: [cyl(0.5, 0.5, 0.85, WHEAT2, 0, 0.5, 0, { rz: Math.PI / 2, ry: 0.4 }, 14), cyl(0.3, 0.3, 0.88, WHEAT, 0, 0.5, 0, { rz: Math.PI / 2, ry: 0.4 }, 14)],
    bridge: [...range(9, i => box(2.7, 0.12, 0.42, i % 2 ? PALE : '#a97a4a', 0, 0.16 + 0.2 * Math.sin((i + 0.5) / 9 * Math.PI), (i - 4) * 0.45)), ...[-1.35, 1.35].flatMap(x => [...range(4, i => box(0.14, 0.8, 0.14, DARK, x, 0.55, (i - 1.5) * 1.25)), box(0.1, 0.1, 4.1, WOOD, x, 0.95, 0)])],
    farm: [box(3.4, 1.7, 2.4, CREAM, 0, 0.85, 0), ...range(3, i => box(0.12, 1.7, 0.08, DARK, (i - 1) * 1.6, 0.85, -1.2)), ...[-1, 1].map(s => box(3.9, 0.14, 1.85, ROOF, 0, 2.25, s * 0.7, { rx: s * 0.72 })), box(3.9, 0.16, 0.2, DARK, 0, 2.86, 0), ...range(4, i => box(3.3 - 0, 0.28, 2.2 * (1 - (i + 0.5) / 4), CREAM, 0, 1.84 + i * 0.26, 0)), box(0.5, 1.5, 0.5, STONE, 1, 2.8, 0.4), box(0.6, 1.1, 0.06, DARK, -0.4, 0.55, -1.22), ...[-1.2, 0.8].map(x => box(0.5, 0.5, 0.06, '#ffd98a', x, 1.0, -1.23, { glow: 0.4 }))],
    mill: [cyl(1.0, 1.55, 3.6, CREAM, 0, 1.8, 0, {}, 12), cyl(1.6, 1.7, 0.4, STONE, 0, 0.2, 0, {}, 12), cyl(1.12, 1.12, 0.14, DARK, 0, 3.6, 0, {}, 12), cone(1.2, 1.2, 12, ROOF, 0, 4.25, 0), box(0.6, 1.1, 0.1, DARK, 0, 0.7, -1.42), box(0.36, 0.42, 0.1, '#ffd98a', 0, 2.4, -1.22, { glow: 0.4 }), cyl(0.12, 0.12, 0.9, DARK, 0, 3.6, -1.3, { rx: Math.PI / 2 })],
    sails: range(4, i => { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [box(0.1, 2.5, 0.08, DARK, -s * 1.25, c * 1.25, 0, { rz: a }), box(0.5, 1.8, 0.04, CREAM, -s * 1.55 + c * 0.28, c * 1.55 + s * 0.28, 0, { rz: a })]; }).flat(),
  };

  const LAND = {
    'town:0': { // Willowmere: farmland either side of the south road, a brook, and wooded hills where the road goes out of sight
      seed: 4107, reach: 78,
      road: [[16, 8], [16, 13], [17.2, 18], [19.6, 23], [21, 29], [19.6, 35], [15.6, 41], [13.6, 47], [15, 54]],
      brook: { from: [-34, 19.5], to: [66, 15.5], bend: 1.5, wide: 1.7 },
      put: [['fingerpost', 18.6, 3.4], ['milestone', 13.2, 7], ['milestone', 19, 12.4], ['rocks', 12.4, 2.6], ['rocks', 20.4, 6.6], ['rocks', 9.4, 13.6], ['wm_flowers', 13.7, 1.7], ['wm_flowers', 12.7, 2.0], ['wm_flowers', 13.4, 4.2], ['wm_flowers', 18.5, 1.8], ['wm_flowers', 19.6, 2.2], ['wm_flowers', 20.3, 4.4], ['wm_grass', 14.2, 2.7], ['wm_grass', 12.9, 3.2], ['wm_grass', 13.9, 5.4], ['wm_grass', 18, 2.6], ['wm_grass', 19.2, 3.2], ['wm_grass', 18.1, 5.2], ['wm_bush', 11.4, 1.8], ['wm_bush', 21.4, 1.9],
        ['bridge', 16.9, 17.2, 0.24], ['hay', 23.4, 13.6], ['hay', 25.6, 14.6], ['farm', 31, 25], ['mill', 6.4, 27]],
      sails: [6.4, 3.6, 25.2],
      fences: [[13.4, 8, 13.4, 14], [18.6, 8, 18.6, 12], [2, 5, 12, 5], [2, 13, 12, 13], [2, 5, 2, 13], [12, 5, 12, 13]],
      fields: [['wheat', 22, 4, 33, 11], ['furrow', -10, 4, 0, 12], ['furrow', 36, 4, 44, 12]],
      low: { grass: 120, flowers: 70, bush: 22, area: [-6, 1, 40, 16] },
      trees: [[-16, 0, -11, 30, 0.34], [46, 0, 52, 30, 0.34], [-8, 21, 2, 30, 0.2], [10, 21, 15, 25, 0.22], [24, 20, 28, 30, 0.2], [35, 21, 46, 30, 0.24]],
      far: { rows: [[33, 0.55], [36, 0.6], [39, 0.6], [43, 0.6], [47, 0.6], [51, 0.6]], from: -40, to: 72, gap: 2.4 },
      hills: [[-24, 44, 20, 5.5], [2, 50, 17, 4.2], [30, 47, 18, 5], [56, 46, 20, 6.5], [-34, 16, 15, 4.5], [66, 14, 15, 5], [15, 66, 26, 7]],
      animals: [['npc_sheep', 5, 8, 0.95], ['npc_sheep', 8.4, 10.4, 0.95], ['npc_sheep', 9.6, 7, 0.8], ['npc_cow', 4, 11, 1.2], ['w_rabbit', 20.6, 3, 0.55], ['w_rabbit', 11, 2.4, 0.5], ['w_duck', 13.4, 17.4, 0.5], ['w_duck', 22, 17, 0.5], ['w_deer', 27, 19.6, 1.1], ['w_butterfly', 14, 4.4, 0.35, 0.8], ['w_butterfly', 19.6, 9, 0.35, 0.9], ['w_butterfly', 7, 2.6, 0.35, 0.7]],
    },
  };
  /** Height of the hills at x, y. */
  const height = (land, x, y) => land.hills.reduce((most, [hx, hy, r, h]) => Math.max(most, h * Math.sqrt(Math.max(0, 1 - ((x - hx) ** 2 + (y - hy) ** 2) / r ** 2)) - 0.25), 0);
  /** How far x, y is from the middle of the road. */
  const offRoad = (land, x, y) => { let best = Math.abs(x - 16) + Math.max(0, y - 9); const R = land.road; for (let i = 1; i < R.length; i++) { const [ax, ay] = R[i - 1], [bx, by] = R[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return best; };
  const brookAt = (b, x) => { const t = (x - b.from[0]) / (b.to[0] - b.from[0]); return b.from[1] + (b.to[1] - b.from[1]) * t + Math.sin(x * 0.21) * b.bend * Math.min(1, Math.abs(x - 17) / 6); };
  /** Everything with a place of its own: { props: [[model, x, y, turn]], trees: [[x, y, size]], far: [[x, y, height, size]] }. `rnd` is the caller's seeded generator. */
  function layout(land, rnd) {
    const props = land.put.slice(), trees = [], far = [], spots = [];
    const inField = (x, y) => land.fields.some(([, a, b, c, d]) => x > a - 0.6 && x < c + 0.6 && y > b - 0.6 && y < d + 0.6), wet = (x, y, by = 1.3) => Math.abs(y - brookAt(land.brook, x)) < by;
    for (const [x0, y0, x1, y1] of land.fences) { const along = x0 === x1, n = Math.round((along ? y1 - y0 : x1 - x0) / 2); for (let i = 0; i <= n; i++) { const x = along ? x0 : x0 + i * 2, y = along ? y0 + i * 2 : y0; props.push(['post', x, y]); if (i < n) props.push([along ? 'rail' : 'railx', x, y]); } }
    for (const [what, x0, y0, x1, y1] of land.fields) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) props.push([what, x + 0.5, y + 0.5]);
    const [lx, ly, hx, hy] = land.low.area;
    for (const what of ['bush', 'flowers', 'grass']) for (let i = 0, tries = 0; i < land.low[what] && tries < 2000; tries++) {
      const x = lx + rnd() * (hx - lx), y = ly + rnd() * (hy - ly), clear = what === 'bush' ? 2.6 : 1.35;
      if (offRoad(land, x, y) < clear || inField(x, y) || wet(x, y) || (what === 'bush' && spots.some(([a, b]) => Math.hypot(a - x, b - y) < 1.6))) continue;
      props.push(['wm_' + what, x, y]); spots.push([x, y]); i++;
    }
    for (const [x0, y0, x1, y1, chance] of land.trees) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (rnd() < chance && offRoad(land, x, y) > 3 && !wet(x, y, 1.8) && !land.put.some(p => Math.hypot(p[1] - x, p[2] - y) < 3.4)) trees.push([x + rnd() * 0.6, y + rnd() * 0.6, 2 + rnd() * 1.6]);
    for (const [y, chance] of land.far.rows) for (let x = land.far.from; x < land.far.to; x += land.far.gap) { const px = x + rnd() * 1.6, py = y + rnd() * 2.4; if (rnd() < chance && offRoad(land, px, py) > 3.4) far.push([px, py, height(land, px, py), 1.5 + rnd() * 1.2]); }
    return { props, trees, far };
  }
  root.AVOutskirts = { LAND, MODELS, layout, height, offRoad, brookAt };
})(typeof window !== 'undefined' ? window : globalThis);
