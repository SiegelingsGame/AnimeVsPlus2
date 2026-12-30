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
  // ---- One Piece: the Late Post Round. Every one of these is an island in open water, so the rim is sea.
  // horseshoe: a harbour town bent round its own basin, with the way out to sea at the bottom.
  pennywharf: () => brush(44, 34, '~', 101)
    .blob('.', 22, 15, 19, 12.5, 0.16).blob('~', 22, 21, 9, 8, 0.08).rect('~', 15, 25, 29, 33).blob(':', 22, 9, 12, 3, 0).path(':', [[11, 10], [9, 16], [11, 23]], 3).path(':', [[33, 10], [35, 16], [33, 23]], 3)
    .path('b', [[21, 12], [21, 17]], 2).path('b', [[12, 20], [15, 20]], 2).path('b', [[29, 19], [32, 19]], 2).scatter(',', '.', 0.22).scatter('T', '.', 0.13, 0, 0, 43, 6).rows(),
  // isles: seven cays on one lagoon. The sandbars between them are never the shortest way.
  thimblecays: () => {
    const b = brush(48, 34, '~', 103);
    for (const [x, y, r, q] of [[7, 26, 5, 4], [18, 20, 4, 3.4], [9, 10, 5, 4], [23, 7, 4, 3], [29, 26, 5, 3.4], [37, 14, 6, 5], [42, 27, 3.4, 3]]) b.blob('.', x, y, r, q, 0.22);
    b.path('.', [[7, 26], [18, 20], [29, 26], [42, 27]], 2, 1).path('.', [[18, 20], [9, 10], [23, 7], [37, 14]], 2, 1).path('.', [[29, 26], [37, 14]], 2, 1).path('=', [[7, 29], [8, 25], [18, 20], [29, 26], [37, 14], [37, 11]], 1);
    return b.rect('b', 7, 30, 8, 32).rect('b', 43, 14, 45, 15).scatter(',', '.', 0.16).blob('T', 9, 8, 2, 1, 0.2).blob('T', 40, 11, 1, 1, 0).rows();
  },
  // field: open down with a stream through it. Nothing stands in the way but the wind.
  puffclock: () => {
    const b = brush(50, 38, '~', 107).blob('.', 25, 19, 22, 16, 0.2);
    b.path('~', [[30, 0], [29, 9], [33, 16], [29, 24], [32, 37]], 2, 1).path('b', [[28, 13], [35, 13]], 2).path('b', [[27, 26], [33, 26]], 2);
    b.path('=', [[6, 25], [13, 23], [20, 14], [28, 13], [36, 13], [42, 19], [34, 26], [27, 26], [17, 30], [13, 23]], 1).path('=', [[20, 14], [16, 8]], 1);
    return b.rect('b', 2, 25, 4, 26).rect('b', 45, 16, 47, 17).path('.', [[5, 25], [8, 25]], 2).scatter(',', '.', 0.4).blob('T', 9, 14, 3, 3, 0.4).blob('T', 41, 27, 3, 2, 0.4).blob('T', 24, 20, 2, 2, 0.3).blob('T', 23, 5, 3, 1, 0.3).rect('T', 32, 4, 37, 4, '.').put('.', [35, 4]).rows();
  },
  // ring: a walk round the lip of a hot crater. A causeway goes in to the middle; the outer shelves cool off in the sea.
  simmerdown: () => brush(44, 38, '~', 109)
    .blob('.', 22, 19, 19, 16, 0.14).blob('#', 22, 18, 12, 9.5, 0.12).blob('~', 22, 18, 10, 7.5, 0.1).blob('.', 22, 18, 4.4, 3, 0.1).path('.', [[22, 27], [22, 20]], 2).path('.', [[8, 17], [18, 18]], 1)
    .path('=', [[22, 34], [22, 30], [11, 28], [6, 19], [11, 9], [22, 6], [33, 9], [38, 19], [33, 28], [23, 30]], 1).path('=', [[22, 30], [22, 20]], 1).rect('b', 22, 34, 23, 36).blob('~', 7, 26, 1.4, 1, 0).blob('~', 35, 11, 1.4, 1, 0).blob('#', 29, 32, 2, 1, 0.2).scatter(',', '.', 0.12).rows(),
  // chain: five old hulls laid end to end on a sandbank. You walk in at one stern and out at the next bow.
  ribhollow: () => {
    const b = brush(58, 26, '~', 113).path('.', [[2, 15], [14, 12], [28, 15], [42, 11], [54, 14]], 4, 1.4);
    for (const [x, y, r, q] of [[9, 14, 6, 3], [21, 12, 5, 4], [33, 15, 6, 3], [45, 11, 6, 4]]) b.blob('b', x, y, r, q, 0);
    return b.path('=', [[4, 15], [14, 13], [28, 14], [39, 13], [54, 14]], 1, 0, '.').blob('.', 21, 21, 6, 2, 0.2).path('.', [[21, 15], [21, 20]], 1).blob('.', 36, 6, 5, 1.6, 0.2).path('.', [[34, 7], [34, 12]], 1).rect('b', 54, 14, 55, 15).rect('b', 1, 15, 3, 16).put('~', [41, 7]).scatter(',', '.', 0.2).rows();
  },
  // streets: nine ships tied side by side until the ropes became streets. Decks are squares, planks are lanes.
  hitchmarket: () => {
    const b = brush(48, 36, '~', 127), deck = (x1, y1, x2, y2) => { b.rect('b', x1, y1, x2, y2); b.put('~', [x1, y1], [x2, y1], [x1, y2], [x2, y2]); };
    for (const d of [[17, 13, 30, 22], [3, 15, 13, 21], [4, 3, 14, 10], [19, 2, 28, 9], [33, 3, 44, 9], [35, 14, 45, 21], [32, 26, 44, 32], [17, 26, 27, 33], [3, 25, 12, 32]]) deck(...d);
    for (const l of [[14, 17, 16, 18], [31, 16, 34, 17], [23, 10, 24, 12], [22, 23, 22, 25], [15, 6, 18, 6], [29, 5, 32, 6], [40, 10, 40, 13], [38, 22, 39, 25], [28, 29, 31, 30], [13, 28, 16, 28], [8, 11, 8, 14], [46, 28, 46, 30], [45, 29, 45, 29]]) b.rect('b', ...l); // the last two: a raft on one plank, behind the court
    return b.rows();
  },
  // switchback: four green ledges, one above the other, and a flight of steps at alternate ends.
  kitestring: () => {
    const b = brush(40, 44, '~', 131).blob('.', 20, 22, 17, 19.5, 0.1);
    for (const [y, x1, x2] of [[31, 2, 30], [22, 9, 38], [13, 2, 30]]) b.rect('#', x1, y, x2, y + 1, '.');
    return b.path('=', [[20, 39], [20, 37], [33, 35], [33, 28], [7, 27], [6, 18], [33, 17], [33, 10], [20, 6]], 1).path('.', [[32, 35], [32, 28]], 3).path('.', [[6, 27], [6, 18]], 3).path('.', [[32, 17], [32, 10]], 3).path('=', [[33, 35], [33, 28]], 1).path('=', [[7, 27], [6, 18]], 1).path('=', [[33, 17], [33, 10]], 1)
      .rect('b', 20, 40, 21, 42).rect('b', 35, 24, 37, 25).scatter(',', '.', 0.28).blob('T', 11, 37, 2, 1, 0.3).blob('T', 27, 25, 1.4, 1, 0.2).blob('T', 14, 9, 2, 1, 0.3).rect('b', 34, 9, 35, 9).rows();
  },
  // fork: a floe that split. The left arm is short and thin, the right one wide and slow; they meet at the frozen stern.
  wanderingnell: () => {
    const b = brush(46, 36, '~', 137).blob('.', 23, 29, 8, 4, 0.2).blob('.', 9, 17, 6, 5, 0.24).blob('.', 36, 18, 7, 6, 0.24).blob('.', 23, 6, 9, 3.6, 0.2);
    b.path('.', [[19, 28], [10, 20]], 3, 1).path('.', [[9, 14], [17, 7]], 3, 1).path('.', [[27, 28], [36, 22]], 4, 1).path('.', [[36, 14], [28, 7]], 4, 1).blob('#', 37, 17, 2, 1.4, 0.2).blob('#', 23, 3, 5, 1, 0.1).blob('~', 8, 17, 1.4, 1, 0);
    return b.path('=', [[23, 32], [23, 29], [10, 19], [10, 14], [18, 6], [23, 7]], 1).path('=', [[23, 29], [33, 24], [33, 14], [27, 7]], 1).rect('b', 23, 32, 24, 34).scatter(',', '.', 0.14).blob('T', 40, 21, 1.4, 1, 0.2).blob('T', 29, 30, 1, 1, 0.1).rows();
  },
  // maze: boards nailed over glowing water, between pillars that hold the roof up.
  sayagain: () => {
    const b = brush(44, 36, '~', 139), hall = pts => b.path('b', pts, 2, 0);
    for (const [x, y, r, q] of [[11, 11, 3, 2.4], [22, 14, 2.4, 3], [33, 12, 3, 2.6], [12, 22, 3, 2.4], [24, 24, 3, 2], [35, 23, 2.6, 3], [18, 5, 2, 1], [29, 31, 3, 1.4]]) b.blob('#', x, y, r, q, 0.3);
    hall([[5, 32], [5, 27], [18, 27], [18, 18], [7, 17], [7, 7]]); hall([[7, 7], [15, 8], [15, 13]]); hall([[18, 18], [28, 18], [28, 8], [38, 7]]); hall([[28, 18], [28, 27], [39, 28], [39, 17]]); hall([[15, 27], [18, 32], [24, 32]]); hall([[28, 8], [22, 6]]); hall([[5, 27], [5, 22]]);
    return b.blob('.', 7, 5, 3, 2, 0.2).blob('.', 5, 21, 2.4, 1.6, 0.1).blob('.', 38, 6, 3.4, 2.4, 0.2).blob('.', 39, 15, 2.6, 2, 0.2).blob('.', 23, 32, 2.6, 1.4, 0.1).blob('.', 15, 14, 1.6, 1.2, 0).blob('.', 22, 5, 2.4, 1.4, 0.1).rect('b', 5, 34, 6, 34).put('b', [42, 6]).rows();
  },
  // rooms: the inside of one long ship, stern at the bottom, bow at the top.
  finalnotice: () => {
    const b = brush(34, 52, ' ', 5);
    for (const r of [[9, 42, 24, 49], [5, 31, 15, 38], [18, 31, 28, 38], [5, 20, 28, 27], [5, 11, 13, 16], [20, 11, 28, 16], [11, 3, 22, 9]]) b.rect('f', ...r);
    for (const r of [[11, 39, 12, 41], [21, 39, 22, 41], [9, 28, 10, 30], [24, 28, 25, 30], [9, 17, 10, 19], [23, 17, 24, 19], [16, 10, 17, 19], [16, 34, 17, 35]]) b.rect('f', ...r);
    return b.rows();
  },
  // spiral: one white bar of salt that winds in on itself over still water.
  standstill: () => {
    const way = [[22, 41], [7, 37], [4, 21], [9, 7], [23, 4], [37, 9], [40, 22], [35, 33], [23, 34], [13, 29], [12, 18], [20, 11], [30, 14], [32, 23], [24, 27], [21, 21]];
    const b = brush(46, 46, '~', 149).path('.', way, 3, 0.8).path('=', way, 1).blob('.', 22, 20, 4.4, 3.2, 0.1).blob('.', 5, 21, 3, 3, 0.2).blob('.', 37, 9, 3.4, 3, 0.2).blob('.', 23, 35, 3.4, 2.4, 0.2).blob('.', 12, 19, 2.6, 2.6, 0.2);
    return b.rect('b', 22, 41, 23, 44).rows();
  },
  // islet: what the chart leaves out.
  blankspot: () => brush(26, 22, '~', 151).blob('.', 13, 10, 9, 7, 0.24).path('=', [[13, 18], [13, 13], [9, 9], [15, 6]], 1).rect('b', 13, 17, 14, 19).blob('T', 18, 7, 2, 2, 0.3).blob('~', 8, 12, 1, 1, 0).scatter(',', '.', 0.4).rows(),
};
/* Every map gets a rim you can see but not walk on, so the camera never looks past the end of the world. Drawings above are
 * in their own coordinates; js/areas_*.js use the finished ones: add RIM to a tile read off a drawing above. */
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
