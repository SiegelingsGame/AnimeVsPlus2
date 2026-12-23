/* Draws the expansion areas and writes js/area_layouts.js. `node tools/draw_areas.js [area]` prints maps instead.
 * Each area keeps one of the shapes in docs/research/WORLD_EXPANSION_PLAN.md and is then dressed by hand here.
 * Redrawing an area that has shipped can move ground under a saved player, so treat a shipped map as fixed. */
'use strict';
const fs = require('fs'), path = require('path'), { brush } = require('./area_brush.js');
const maps = {
  // court: a sunken market round a well, four lanes out. The lanes bend, so no gate is seen from the well.
  lanternfold: () => brush(42, 32, 'T', 3)
    .blob('.', 21, 16, 17, 12, 0.22).blob('.', 6, 17, 4, 3).blob('.', 36, 17, 4, 3)
    .blob(':', 21, 16, 7, 5, 0).blob('.', 21, 16, 1, 0, 0)
    .path('=', [[2, 18], [8, 18], [14, 16]], 2).path('=', [[28, 16], [34, 18], [39, 18]], 2).path('=', [[21, 21], [20, 25], [21, 29]], 2).path('=', [[21, 11], [22, 7], [21, 3]], 2)
    .path('.', [[21, 29], [21, 31]], 2).path('.', [[0, 18], [3, 18]], 2).path('.', [[38, 18], [41, 18]], 2).path('.', [[21, 0], [21, 4]], 2)
    .blob('~', 33, 9, 3, 2, 0.3).put('.', [29, 7], [30, 7], [30, 6], [30, 5], [31, 5], [32, 5], [31, 4]).scatter(',', '.', 0.26).scatter('T', '.', 0.13, 3, 24, 16, 30).rows(),
  // switchback: five paddies, one above the other. The road zigzags; three cuts between them open as you win.
  ricebell: () => {
    const b = brush(40, 36, '#', 11);
    for (const [y, a, z] of [[31, 3, 36], [25, 3, 35], [19, 4, 36], [13, 3, 35], [7, 5, 36]]) { b.rect('.', a, y - 1, z, y + 1).rect('~', a + 4, y - 2, z - 4, y - 1).rect('.', 17, y - 2, 20, y - 1); }
    b.path('=', [[2, 32], [35, 32], [35, 26], [4, 26], [4, 20], [35, 20], [35, 14], [4, 14], [4, 8], [36, 8]], 1).path('.', [[34, 32], [34, 26]], 3).path('.', [[5, 26], [5, 20]], 3).path('.', [[34, 20], [34, 14]], 3).path('.', [[5, 14], [5, 8]], 3)
      .path('=', [[35, 32], [35, 26]], 1).path('=', [[4, 26], [4, 20]], 1).path('=', [[35, 20], [35, 14]], 1).path('=', [[4, 14], [4, 8]], 1)
      .path('.', [[0, 32], [3, 32]], 2).path('.', [[35, 8], [39, 8]], 2).blob('.', 20, 4, 6, 2, 0.2).rect('.', 18, 4, 19, 8).blob('.', 10, 4, 3, 1, 0.2).rect('.', 9, 4, 10, 8);
    return b.rect('.', 18, 27, 19, 28).rect('.', 18, 15, 19, 16).rect('.', 23, 9, 23, 10).rect('b', 23, 11, 23, 12).scatter(',', '.', 0.24).rows();
  },
  // field: a deep wood with seven clearings. The straight track is short; the clearings are where things are.
  cedarhush: () => {
    const b = brush(46, 36, 'T', 23);
    for (const [x, y, r] of [[6, 28, 4], [15, 21, 5], [11, 9, 4], [25, 28, 4], [27, 13, 6], [38, 24, 5], [38, 8, 4]]) b.blob('.', x, y, r, r * 0.8, 0.4);
    b.path('.', [[6, 28], [15, 21], [27, 13], [38, 8]], 3, 1.5).path('.', [[15, 21], [11, 9], [27, 13]], 2, 2).path('.', [[6, 28], [25, 28], [38, 24], [27, 13]], 2, 2)
      .path('=', [[1, 28], [6, 28], [15, 21], [27, 13], [38, 8], [38, 3]], 1, 0).path('=', [[27, 13], [33, 20], [38, 24], [44, 24]], 1).path('.', [[0, 28], [3, 28]], 2).path('.', [[38, 0], [38, 5]], 2).path('.', [[42, 24], [45, 24]], 2).path('.', [[25, 29], [25, 35]], 2).path('=', [[25, 30], [25, 35]], 1)
      .path('~', [[19, 0], [20, 7], [19, 14], [21, 20], [19, 27], [18, 35]], 2, 0).path('b', [[18, 18], [22, 18]], 2).path('b', [[17, 11], [22, 11]], 1).path('b', [[17, 28], [21, 28]], 2).scatter(',', '.', 0.36);
    return b.rows();
  },
  // ring: one walk round a tarn, one causeway to the island, and an outer spit most people pass.
  mistwater: () => brush(42, 34, 'T', 31)
    .blob('.', 21, 17, 19, 14.5, 0.12).blob('~', 21, 17, 13, 9, 0.22).blob('.', 21, 16, 4, 2.6, 0.25).path('b', [[21, 27], [21, 18]], 1)
    .path('=', [[21, 31], [20, 28], [9, 24], [6, 17], [9, 10], [21, 6], [33, 10], [36, 17], [33, 24], [22, 28]], 1, 0).path('.', [[21, 29], [21, 33]], 2).path('.', [[21, 0], [21, 6]], 2).path('=', [[21, 2], [21, 6]], 1)
    .path('.', [[33, 13], [28, 14]], 2, 0, '~').path('.', [[35, 18], [41, 18]], 2).path('=', [[36, 18], [41, 18]], 1).scatter(',', '.', 0.3).rows(),
  // streets: a potters' town on a grid that has slipped downhill. The kilns stand at the top.
  kilnbreath: () => brush(42, 32, '#', 41)
    .blob('.', 21, 16, 19, 14, 0.12).path(':', [[2, 26], [38, 26]], 2).path(':', [[5, 17], [36, 17]], 2).path(':', [[10, 27], [10, 9]], 2).path(':', [[27, 27], [28, 8]], 2).path(':', [[10, 9], [28, 9], [38, 6]], 2)
    .path('.', [[0, 26], [4, 26]], 2).path('.', [[36, 6], [41, 6]], 2).blob(':', 19, 18, 3, 2, 0).blob('~', 35, 22, 2, 1, 0.2).scatter('=', '.', 0.2).rect('#', 20, 1, 31, 3).rect('.', 25, 1, 26, 3).rows(),
  // rooms: a paper mill. Hanging sheets are doors here, and two rooms have no other way in.
  papermill: () => {
    const b = brush(42, 34, ' ', 5);
    for (const [x1, y1, x2, y2] of [[3, 24, 13, 31], [17, 23, 28, 31], [32, 22, 39, 31], [30, 12, 39, 18], [16, 11, 26, 19], [3, 13, 12, 20], [3, 3, 14, 9], [18, 3, 38, 8]]) b.rect('f', x1, y1, x2, y2);
    return b.rect('f', 14, 27, 16, 28).rect('f', 29, 26, 31, 27).rect('f', 35, 19, 36, 21).rect('f', 27, 14, 29, 15).rect('f', 20, 20, 21, 22).rect('f', 13, 16, 15, 17).rect('f', 7, 10, 8, 12).rect('f', 15, 5, 17, 6).rect('f', 34, 9, 34, 11)
      .rect('~', 18, 13, 19, 17).rect('~', 23, 13, 24, 17).rect('~', 33, 25, 38, 26).put('b', [35, 25], [35, 26], [36, 25], [36, 26]).rows();
  },
  // spiral: the stair goes once and a half round the hill. Rope drops lead down the middle, so nobody walks it twice.
  thousandstep: () => {
    const b = brush(40, 36, '#', 7), way = [[3, 31], [34, 31], [35, 21], [34, 6], [20, 4], [6, 6], [5, 22], [10, 25], [27, 24], [28, 13], [14, 11], [13, 18], [20, 18]];
    return b.path('.', way, 3, 0.6).path('=', way, 1).blob('.', 21, 18, 4, 2.6, 0.2).blob('.', 34, 7, 3, 2, 0.3).blob('.', 6, 14, 3, 3, 0.3).blob('.', 20, 30, 5, 2, 0.3).blob('.', 14, 11, 3, 2, 0.3)
      .path('.', [[0, 31], [4, 31]], 2).blob('.', 37, 14, 1, 2, 0.1).path('.', [[35, 14], [38, 14]], 1).path('.', [[20, 31], [20, 35]], 2).path('=', [[20, 32], [20, 35]], 1).scatter(',', '.', 0.22).rows();
  },
  // maze: a hollow of short crooked galleries round one lit chamber. Every dead end holds something.
  mothhollow: () => {
    const b = brush(38, 30, '#', 17), hall = pts => b.path('.', pts, 2, 0.5);
    hall([[3, 26], [10, 26], [10, 20], [4, 19], [4, 12], [11, 11]]); hall([[10, 26], [19, 26], [19, 21], [26, 21], [26, 26], [34, 26]]); hall([[34, 26], [34, 19], [30, 16], [34, 11], [34, 4]]);
    hall([[11, 11], [11, 4], [4, 4]]); hall([[11, 4], [20, 4], [20, 9]]); hall([[20, 4], [27, 5], [27, 10], [30, 16]]); hall([[10, 20], [15, 17]]); hall([[19, 21], [19, 18]]);
    return b.blob('.', 19, 14, 6, 4, 0.2).blob('~', 28, 27, 1, 1, 0).path('.', [[0, 26], [4, 26]], 2).path('.', [[34, 0], [34, 5]], 2).blob('.', 4, 4, 2, 1, 0).blob('.', 34, 26, 2, 1, 0).blob('.', 4, 13, 2, 1, 0.2).rows();
  },
  // fork: left is short, right is safe, the middle is loud. They meet at the top.
  snowhorn: () => brush(46, 38, '#', 29)
    .blob('.', 7, 32, 5, 3, 0.2).blob('.', 38, 6, 5, 3, 0.2).path('.', [[7, 32], [8, 18], [16, 7], [38, 6]], 4, 1.5).path('.', [[7, 32], [22, 24], [27, 14], [38, 6]], 4, 1.5).path('.', [[7, 32], [26, 33], [39, 26], [40, 14], [38, 6]], 4, 1.5)
    .blob('.', 39, 27, 4, 3, 0.2).blob('.', 23, 22, 4, 3, 0.2).blob('.', 10, 14, 3, 3, 0.2).blob('.', 27, 32, 4, 2, 0.2)
    .path('=', [[3, 32], [7, 32], [22, 24], [27, 14], [38, 6], [38, 2]], 1).path('=', [[7, 32], [26, 33], [39, 26], [40, 14], [38, 6]], 1)
    .path('.', [[0, 32], [4, 32]], 2).path('.', [[38, 0], [38, 5]], 2).path('.', [[42, 27], [45, 27]], 2).blob('T', 20, 32, 2, 1, 0.3).blob('T', 31, 22, 2, 2, 0.3).path('~', [[14, 21], [19, 13]], 2, 0).path('.', [[12, 18], [20, 17]], 1).scatter(',', '.', 0.16).scatter('T', '#', 0.24).rows(),
  // chain: a long street of courts, each with one way on. The canal behind it is the quiet way round.
  shutterhouse: () => brush(46, 30, '#', 37)
    .rect('.', 2, 5, 43, 26).rect(':', 2, 14, 43, 17).rect(':', 6, 10, 13, 20).rect(':', 19, 11, 27, 22).rect(':', 33, 9, 40, 19)
    .rect('~', 3, 24, 42, 25).put('b', [11, 24], [11, 25], [12, 24], [12, 25], [23, 24], [23, 25], [24, 24], [24, 25], [38, 24], [38, 25]).rect('.', 2, 26, 43, 27).rect(':', 11, 20, 12, 23).rect(':', 23, 22, 24, 23).rect(':', 38, 19, 38, 23)
    .rect('.', 0, 15, 2, 16).rect('.', 43, 15, 45, 16).rect('.', 42, 0, 43, 5).rows(),
  // shaft: down the salt, floor by floor. The lift shaft in the middle is the way back up.
  saltstair: () => {
    const b = brush(42, 42, '#', 43);
    b.blob('.', 21, 5, 9, 2.6, 0.2).blob('.', 10, 13, 7, 3, 0.25).blob('.', 31, 14, 7, 3, 0.25).blob('.', 32, 23, 6, 3, 0.25).blob('.', 10, 23, 7, 3.4, 0.25).blob('.', 21, 30, 9, 2.6, 0.25).blob('.', 21, 37, 9, 2.6, 0.15)
      .path('.', [[21, 5], [10, 7], [10, 13], [31, 14]], 3, 1).path('.', [[31, 14], [35, 19], [32, 23], [10, 23]], 3, 1).path('.', [[10, 23], [8, 30], [21, 30], [32, 31], [31, 37], [21, 37]], 3, 1)
      .path('=', [[21, 2], [21, 5], [10, 7], [10, 13], [31, 14], [35, 19], [32, 23], [10, 23], [8, 30], [21, 30], [32, 31], [31, 37], [21, 37]], 1)
      .path('.', [[21, 0], [21, 4]], 2).blob('~', 21, 18.5, 2, 1, 0.1).blob('~', 5, 22, 2, 1.4, 0.2).blob('~', 35, 13, 1, 1, 0.2).blob('~', 16, 37, 2, 1, 0.1).blob('.', 37, 30, 2, 1.4, 0).blob('.', 37, 5, 2, 1.4, 0.1).path('.', [[29, 5], [37, 5]], 1).path('.', [[32, 30], [37, 30]], 1);
    return b.rows();
  },
};
/* Every map gets a rim you can see but not walk on, so the camera never looks past the end of the world. Drawings above are
 * in their own coordinates; js/areas_demon_slayer.js uses the finished ones: add RIM to a tile read off a drawing above. */
const RIM = [6, 8], noise = (x, y) => { let h = Math.imul(x + 5, 374761393) ^ Math.imul(y + 9, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function framed(rows) {
  const [X, Y] = RIM, w = rows[0].length, h = rows.length, solid = c => '#T~ '.includes(c), edge = [...rows[0], ...rows.at(-1), ...rows.map(r => r[0] + r.at(-1)).join('')], mass = edge.filter(c => c === 'T').length * 2 > edge.filter(c => c === '#').length ? 'T' : '#', clamp = (v, top) => Math.max(0, Math.min(top - 1, v));
  const at = (x, y) => {
    if (x >= 0 && y >= 0 && x < w && y < h) return rows[y][x];
    const straight = rows[clamp(y, h)][clamp(x, w)];
    if (!solid(straight)) return 'f' === straight ? ' ' : straight; // the road goes on
    const depth = Math.max(-x, x - w + 1, -y, y - h + 1); // past the first tiles the rim is all of one kind, not stripes
    if ('#T'.includes(straight) && depth + noise(x, y) * 2 > 2) return mass;
    const slip = Math.round((noise(x, y) - 0.5) * 4), c = rows[clamp(y + (y >= 0 && y < h ? slip : 0), h)][clamp(x + (x >= 0 && x < w ? slip : 0), w)];
    return solid(c) ? c : straight;
  };
  return Array.from({ length: h + Y * 2 }, (_, y) => Array.from({ length: w + X * 2 }, (_, x) => at(x - X, y - Y)).join(''));
}
module.exports = { maps, framed, RIM };
if (require.main === module) {
  const only = process.argv[2];
  if (only) for (const key of only === 'all' ? Object.keys(maps) : [only]) { const rows = framed(maps[key]()); console.log(`${key}\n    ${rows[0].split('').map((_, i) => i % 10 ? i % 5 ? ' ' : '5' : i / 10 % 10).join('')}\n${rows.map((r, y) => `${String(y).padStart(3)} ${r}`).join('\n')}`); }
  else fs.writeFileSync(path.join(__dirname, '../js/area_layouts.js'), `/* The ground of every expansion area, one letter a tile (AVWorldAreas.LEGEND). Written by tools/draw_areas.js: edit there.
 * Pure data. Godot: import each block as a TileMap; the letters are the terrain ids. */
(function (root) {
  'use strict';
  root.AVAreaLayouts = {
${Object.entries(maps).map(([key, make]) => `    ${key}: [\n${framed(make()).map(r => `      '${r}',`).join('\n')}\n    ],`).join('\n')}
  };
})(typeof window !== 'undefined' ? window : globalThis);
`);
}
