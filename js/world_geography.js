/* ANIME VS+ Adventure — the shape of the open world.
 * One pure pass that runs last in AVWorld's overworld: coast, ridges, rivers, roads and ground looks are moved *around*
 * every fixed point (towns, gates, story fights, quest sites, caves, buildings, saved objects), which never move.
 * It uses its own noise, so the generator's random sequence and the saved object ids stay as they were.
 * `tileBiome` and `tileRegion` set encounter levels and are never written. What the ground looks like is `tileLook`.
 * The 2D view, the 3D view and the World map all read the same arrays: tiles, height, tileLook, tileRoad.
 * Godot: run once in the world autoload, or export the finished arrays as a Resource (tileLook = TileSet terrain id). */
(function (root) {
  'use strict';

  // ==========================================================================
  //  Data: all coordinates are world tiles
  // ==========================================================================
  const CELL = 55, COLS = 9, ROWS = 10;
  const CORE = { x: 110, y: 110, w: 275, h: 330 };
  /** Ground looks. The first fifteen match the biome list; the rest only exist to look at (in-between ground). */
  const LOOKS = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift', 'cave', 'meadow', 'coast', 'highlands', 'grove', 'marsh', 'volcanic', 'crypt', 'ruins', 'heath', 'steppe', 'moor', 'beach',
    'terrace', 'stair', 'moth', 'salt',   // from here on only the expansion areas use them (js/world_areas.js `ground`); new looks go at the end, maps keep their numbers
    'jungle', 'shade', 'city', 'park', 'hex', 'wild', 'cinder', 'bonefield', 'glass', 'glitch', 'vault', 'drift'];   // the five worlds (js/five_worlds.js)
  const L = Object.fromEntries(LOOKS.map((n, i) => [n, i]));
  /** Which ground lies over which at a border: the higher one grows over the lower one. */
  const LOOK_RANK = { beach: 1, storm: 2, ember: 3, volcanic: 4, ruins: 5, steppe: 6, coast: 7, cave: 8, crypt: 9, moor: 10, rift: 11, abyss: 12, marsh: 13, highlands: 14, heath: 15, meadow: 16, outskirts: 17, grove: 18, frost: 19, salt: 20, moth: 21, stair: 22, terrace: 23,
    city: 24, vault: 25, glass: 26, bonefield: 27, cinder: 28, wild: 29, hex: 30, glitch: 31, park: 32, shade: 33, jungle: 34, drift: 35 };
  /** The main look of each 55-tile area, before its borders are bent. */
  const LOOK_GRID = [
    'H H V V V V V V C', 'G H V H V H V V C', 'M M E T R h F C C', 'G M E E S F F m C', 'M H E E O F F C m',
    'G M E E O F h C C', 'G G T T A h m C m', 'M H O O A K A C C', 'G m K K K K K m C', 'G m K k K k K K C'];
  const LETTER = { H: 'highlands', V: 'volcanic', C: 'coast', G: 'grove', M: 'meadow', E: 'ember', T: 'steppe', R: 'rift', h: 'heath', F: 'frost', S: 'storm', m: 'marsh', O: 'outskirts', A: 'abyss', K: 'crypt', k: 'moor' };

  /** Places whose look is certain whatever the borders do: [x, y, radius, look]. */
  const LOOK_SPOTS = [[250, 312, 25, 'outskirts'], [137, 262, 16, 'ember'], [292, 187, 22, 'frost'], [237, 360, 20, 'abyss'], [240, 158, 12, 'rift']];
  /** Water cut into the land: lines of [x, y, radius]. `rim` bodies reach the open sea. */
  const BAYS = [
    { id: 'ferriers-gulf', name: 'Ferrier’s Gulf', at: [188, 366], line: [[0, 384, 9], [44, 383, 6], [92, 376, 9], [128, 386, 17], [172, 372, 30], [196, 392, 22], [182, 424, 17], [140, 440, 9], [106, 424, 9], [100, 396, 9]] },
    { id: 'mourning-bay', name: 'Mourning Bay', at: [330, 366], line: [[495, 388, 8], [446, 385, 7], [400, 380, 11], [346, 352, 32], [318, 376, 28], [306, 408, 19], [326, 438, 11], [362, 446, 9], [392, 424, 10], [398, 396, 9]] },
    { id: 'rime-sound', name: 'Rime Sound', at: [404, 215], line: [[495, 221, 11], [452, 217, 9], [410, 214, 9], [372, 206, 11], [357, 193, 14]] },
    { id: 'gull-bight', name: 'Gull Bight', at: [40, 166], line: [[0, 160, 16], [32, 165, 10], [56, 168, 7], [66, 160, 4]] },
    { id: 'thornmouth', name: 'Thornmouth', at: [22, 277], line: [[0, 280, 13], [28, 275, 7], [44, 270, 4]] },
    { id: 'emberfjord', name: 'Ember Fjord', at: [165, 34], line: [[158, 0, 13], [165, 26, 9], [160, 48, 6], [168, 62, 4]] },
    { id: 'glass-inlet', name: 'Glass Inlet', at: [386, 40], line: [[372, 0, 17], [384, 28, 11], [388, 50, 8], [380, 62, 4]] },
    { id: 'north-roads', line: [[276, 0, 12], [272, 16, 7]] },
    { id: 'pearl-bight', name: 'Pearl Bight', at: [462, 329], line: [[495, 326, 15], [462, 330, 10], [442, 328, 6]] },
    { id: 'seabird-bight', line: [[495, 110, 14], [468, 110, 8], [452, 104, 4]] },
    { id: 'hollow-bight', name: 'Hollow Bight', at: [220, 520], line: [[214, 550, 17], [219, 524, 11], [214, 506, 7], [222, 496, 4]] },
    { id: 'wraith-inlet', name: 'Wraith Inlet', at: [386, 516], line: [[392, 550, 15], [384, 520, 10], [388, 498, 7]] },
    { id: 'fen-sound', name: 'Fen Sound', at: [54, 498], line: [[0, 494, 11], [30, 495, 8], [54, 502, 7], [58, 524, 7], [54, 550, 10]] },
    { id: 'saltgrave-cut', line: [[495, 495, 12], [464, 494, 7], [446, 498, 4]] },
    { id: 'south-roads', line: [[106, 550, 14], [108, 530, 8]] },
    { id: 'skerry-notch', line: [[0, 56, 12], [18, 55, 7]] },
    { id: 'fern-notch', line: [[0, 330, 9], [22, 331, 7]] },
  ];
  const LAKES = [
    { id: 'glasswater', name: 'Glasswater', at: [303, 137], line: [[290, 134, 9], [304, 140, 14], [318, 134, 9]] },
  ];
  /** Land pushed out past the general coastline: [x, y, radius]. */
  const CAPES = [[10, 100, 17], [12, 214, 18], [14, 240, 12], [10, 355, 15], [16, 434, 15], [8, 460, 12], [100, 10, 16], [82, 14, 14], [214, 8, 17], [330, 9, 18], [306, 14, 14], [440, 12, 13], [486, 66, 15], [484, 166, 18], [488, 262, 17], [476, 288, 13], [484, 360, 13], [487, 448, 16], [470, 420, 14], [160, 540, 18], [262, 541, 16], [290, 536, 14], [344, 542, 13], [440, 540, 17]];
  /** Islets off the coast: [x, y, radius]. Scenery only. */
  const ISLETS = [[7, 27, 4], [16, 8, 5], [8, 186, 4], [20, 172, 3.4], [7, 316, 4.5], [6, 506, 4], [130, 6, 4], [176, 9, 3.4], [190, 5, 4], [254, 7, 4.2], [400, 8, 4.5], [482, 6, 4], [487, 128, 5], [476, 104, 3.2], [489, 200, 4.4], [488, 318, 4.6], [476, 336, 3.4], [489, 404, 5], [488, 512, 5], [412, 543, 4.4], [236, 543, 4], [190, 543, 3.6], [72, 543, 4.4], [204, 404, 5], [176, 396, 3.2], [288, 384, 4.6], [326, 340, 4], [376, 344, 3], [170, 34, 3], [390, 30, 3], [214, 534, 3.6]];

  /** Mountain ridges. A sealed ridge is one unbroken wall between two regions, broken only at its gate. */
  const RIDGES = [
    { id: 'sunward-wall-n', seal: true, line: [[218, 215], [217, 226], [219, 245]], sway: 13, w: 2.6 },
    { id: 'sunward-wall-s', seal: true, line: [[219, 249], [219, 300], [219, 341]], sway: 15, w: 3 },
    { id: 'frost-wall-n', seal: true, line: [[276, 215], [277, 226], [275, 265]], sway: 14, w: 2.6 },
    { id: 'frost-wall-s', seal: true, line: [[275, 269], [276, 300], [277, 341]], sway: 15, w: 3 },
    { id: 'grave-wall-w', seal: true, line: [[219, 336], [245, 330]], sway: 8, w: 1.8 },
    { id: 'grave-wall-e', seal: true, line: [[249, 330], [277, 336]], sway: 8, w: 1.8 },
    { id: 'whitetooth-ridge', seal: true, line: [[277, 163], [304, 166], [336, 162]], sway: 8, w: 3 },
    { id: 'rime-shoulder', seal: true, line: [[277, 224], [309, 219]], sway: 6, w: 2 },
    { id: 'rift-rim-w', line: [[220, 166], [214, 140], [222, 112]], sway: 5, w: 4 },
    { id: 'rift-rim-n', line: [[224, 108], [250, 103], [274, 110]], sway: 5, w: 3.4 },
    { id: 'rift-rim-e', line: [[275, 112], [281, 138], [277, 162]], sway: 4, w: 3.6 },
    { id: 'harrowspine-w', name: 'Harrowspine', line: [[36, 66], [70, 50], [112, 62], [146, 74], [186, 56], [222, 70]], sway: 14, w: 7 },
    { id: 'harrowspine-e', line: [[262, 66], [300, 54], [336, 70], [362, 100], [352, 140], [340, 164]], sway: 14, w: 7 },
    { id: 'frost-range', line: [[338, 170], [334, 200], [338, 232], [331, 262], [335, 300], [326, 326]], sway: 8, w: 5 },
    { id: 'copper-rise', line: [[112, 126], [128, 114], [158, 118], [168, 150], [164, 196], [150, 214]], sway: 12, w: 4 },
    { id: 'dune-rocks', line: [[116, 296], [140, 312], [160, 306]], sway: 10, w: 3 },
    { id: 'wildwood-tor', line: [[70, 222], [56, 246], [62, 288], [50, 312]], sway: 10, w: 5 },
    { id: 'march-tor', line: [[96, 330], [70, 346], [60, 362]], sway: 8, w: 4 },
    { id: 'glassfire-ridge', line: [[430, 48], [446, 70], [438, 100], [452, 126]], sway: 10, w: 5 },
    { id: 'grave-cliffs-w', line: [[218, 342], [221, 380], [216, 412], [226, 446]], sway: 13, w: 3.4 },
    { id: 'grave-cliffs-e', line: [[277, 342], [273, 376], [279, 410], [268, 444]], sway: 13, w: 3.4 },
    { id: 'barrow-downs', line: [[300, 482], [330, 492], [352, 478]], sway: 10, w: 3.4 },
    { id: 'mire-tor', line: [[126, 486], [150, 494], [176, 482]], sway: 10, w: 3 },
  ];
  /** Rivers run downhill from the first point to the last: [x, y], starting and ending half-widths. */
  const RIVERS = [
    { id: 'willowrun', name: 'Willowrun', at: [238, 300], line: [[241, 226], [238, 262], [235, 296], [230, 316], [214, 352], [200, 368]], w: [1, 2.2] },
    { id: 'skymelt', name: 'Skymelt', at: [322, 256], line: [[316, 172], [324, 206], [320, 236], [325, 270], [318, 300], [322, 336]], w: [1, 2.4] },
    { id: 'emberwash', name: 'Emberwash', at: [188, 232], line: [[186, 186], [192, 218], [188, 250], [194, 290], [182, 322], [180, 352]], w: [0.9, 2] },
    { id: 'lantern-run', name: 'Lantern Run', at: [152, 304], line: [[133, 240], [144, 262], [150, 288], [142, 316], [152, 344], [160, 366]], w: [0.9, 2] },
    { id: 'bramblewater', name: 'Bramblewater', at: [72, 196], line: [[92, 72], [72, 104], [66, 134], [74, 170], [70, 206], [56, 232], [48, 262], [28, 276]], w: [1, 2.8] },
    { id: 'ashen-beck', name: 'Ashen Beck', at: [288, 494], line: [[262, 446], [276, 478], [300, 508], [310, 528], [316, 549]], w: [1, 2.4] },
    { id: 'saltgrass-run', name: 'Saltgrass Run', at: [424, 164], line: [[404, 96], [428, 122], [420, 164], [432, 190], [438, 214]], w: [0.9, 2.2] },
    { id: 'mangrove-reach', name: 'Mangrove Reach', at: [440, 300], line: [[396, 268], [424, 280], [436, 302], [448, 326]], w: [0.9, 2.4] },
  ];

  /** Outer roads as links between area centres [col, row]. cls 2 = road (two tiles), 1 = trail (one tile). `via` bends one. */
  const ROADS = [
    // the coast road: a loop round the core lands
    [2, [1, 1], [2, 1], [112, 92]], [2, [2, 1], [3, 1], [164, 100]], [2, [3, 1], [4, 1], [222, 92]], [2, [4, 1], [5, 1], [272, 78]], [2, [5, 1], [6, 1], [328, 88]], [2, [6, 1], [7, 1], [386, 92]],
    [2, [7, 1], [7, 2], [402, 108]], [2, [7, 2], [7, 3], [398, 166]], [2, [7, 3], [7, 4], [420, 226]], [2, [7, 4], [7, 5], [402, 276]], [2, [7, 5], [7, 6], [424, 332]], [2, [7, 6], [7, 7], [408, 386]], [2, [7, 7], [7, 8], [424, 440]],
    [2, [7, 8], [6, 8], [386, 474]], [2, [6, 8], [5, 8], [330, 462]], [2, [5, 8], [4, 8], [276, 474]], [2, [4, 8], [3, 8], [216, 460]], [2, [3, 8], [2, 8], [164, 474]], [2, [2, 8], [1, 8], [108, 458]],
    [2, [1, 8], [1, 7], [90, 440]], [2, [1, 7], [1, 6], [72, 386]], [2, [1, 6], [1, 5], [96, 332]], [2, [1, 5], [1, 4], [90, 276]], [2, [1, 4], [1, 3], [100, 220]], [2, [1, 3], [1, 2], [94, 164]], [2, [1, 2], [1, 1], [90, 110]],
    // trails out to the capes
    [1, [0, 0], [0, 1]], [1, [0, 1], [1, 1], [52, 92]], [1, [1, 0], [1, 1], [76, 54]], [1, [2, 0], [2, 1], [130, 56]], [1, [3, 0], [3, 1], [200, 52]], [1, [4, 0], [4, 1], [240, 52]], [1, [5, 0], [5, 1], [308, 56]], [1, [6, 0], [6, 1], [350, 54]],
    [1, [7, 0], [7, 1], [416, 56]], [1, [8, 0], [8, 1], [474, 54]], [1, [8, 1], [7, 1], [442, 88]], [1, [8, 2], [7, 2], [444, 142]], [1, [8, 3], [8, 2], [462, 166]], [1, [8, 4], [7, 4], [442, 242]], [1, [8, 5], [8, 4], [476, 276]], [1, [8, 6], [7, 6], [438, 352]],
    [1, [8, 7], [7, 7], [440, 420]], [1, [8, 8], [7, 8], [444, 462]], [1, [8, 9], [7, 9], [438, 528]], [1, [7, 9], [7, 8], [420, 496]], [1, [6, 9], [6, 8], [350, 498]], [1, [5, 9], [6, 9], [330, 528]], [1, [4, 9], [4, 8], [240, 496]], [1, [3, 9], [3, 8], [184, 494]],
    [1, [2, 9], [3, 9], [164, 526]], [1, [1, 9], [2, 9], [108, 508]], [1, [0, 9], [1, 9], [54, 516]], [1, [0, 8], [1, 8], [56, 474]], [1, [0, 7], [1, 7], [54, 416]], [1, [0, 6], [1, 6], [52, 350]], [1, [0, 5], [1, 5], [56, 306]], [1, [0, 4], [1, 4], [52, 240]],
    [1, [0, 3], [0, 4], [22, 220]], [1, [0, 2], [1, 2], [54, 132]],
  ];
  /** Footpaths that keep an old short way open where a river now runs. */
  const FOOTPATHS = [[[205, 260], [192, 265], [179, 259], [165, 266], [152, 261]]];
  /** The four old roads from the coast loop to a town (their outer ends are fixed). */
  const JOINS = [[247, 82, 5], [412, 247, 2], [247, 467, 4], [82, 247, 1]];
  /** High roads between towns: three tiles wide with edge stones. */
  const HIGH_ROADS = [[0, 1], [0, 2], [0, 3], [0, 4], [3, 5]];
  /** What stands where a trail would otherwise stop at nothing. */
  const TRAIL_ENDS = ['t_signpost', 'lm_campfire', 't_statue', 't_cart', 'lm_obelisk', 't_bench'];

  /** One tall landmark per region, beside its road. Placed on the nearest free ground to `near`. */
  const LANDMARKS = [
    { id: 'heron-arch', name: 'Heron Arch', key: 'wl_heron', near: [241, 292], region: 0, label: [-1, 0] },
    { id: 'sundial-spire', name: 'Sundial Spire', key: 'wl_sundial', near: [172, 252], region: 1, label: [0, 1] },
    { id: 'old-whitetooth', name: 'Old Whitetooth', key: 'wl_whitetooth', near: [306, 232], region: 2, label: [1, 0] },
    { id: 'signal-mast', name: 'Signal Mast', key: 'wl_mast', near: [230, 224], region: 3, label: [1, 0] },
    { id: 'hollow-crown', name: 'Hollow Crown', key: 'wl_crown', near: [240, 384], region: 4, label: [1, 0] },
    { id: 'hung-stones', name: 'Hung Stones', key: 'wl_hung', near: [256, 134], region: 5, label: [1, 0] },
  ];
  /** Names of the lands for the World map: [x, y] is where the label would like to sit. */
  const LANDS = [
    { name: 'Harrowspine', at: [160, 40], big: true, looks: ['volcanic', 'highlands', 'heath'] }, { name: 'Ember Wastes', at: [155, 235], big: true, looks: ['ember', 'steppe'] }, { name: 'Frostpeak Range', at: [312, 288], big: true, looks: ['frost'] },
    { name: 'Wildwood March', at: [58, 170], big: true, looks: ['meadow', 'grove'] }, { name: 'Azure Littoral', at: [436, 150], big: true, looks: ['coast', 'marsh', 'beach'] }, { name: 'Gravewind Reach', at: [196, 478], big: true, looks: ['crypt', 'moor'] },
    { name: 'Cloudbreak Heights', at: [60, 40] }, { name: 'Glassfire Verge', at: [436, 52] }, { name: 'Mirewood Fen', at: [66, 462] }, { name: 'Saltgrave Shore', at: [434, 470] },
    { name: 'Tideglass Isle', at: [137, 412] }, { name: 'Cinderfen', at: [357, 412] },
  ];

  // ==========================================================================
  //  Helpers
  // ==========================================================================
  /** Seeded value noise on [0, 1). Its own tables, so the generator's random sequence is untouched. */
  function noise(seed, scale) {
    const table = new Float32Array(4096); let t = seed >>> 0;
    for (let i = 0; i < 4096; i++) { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); table[i] = ((r ^ (r >>> 14)) >>> 0) / 4294967296; }
    const k = 1 / scale;
    return (x, y) => {
      x *= k; y *= k;
      const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const r0 = Math.imul(yi, 1619) ^ (yi >> 3), r1 = Math.imul(yi + 1, 1619) ^ ((yi + 1) >> 3), c0 = Math.imul(xi, 3547), c1 = Math.imul(xi + 1, 3547);
      const a = table[(c0 + r0) & 4095], b = table[(c1 + r0) & 4095], c = table[(c0 + r1) & 4095], d = table[(c1 + r1) & 4095];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }
  /** The same noise worked out once for every tile (whole coordinates only). About ten times faster to read. */
  function field(seed, scale, w, h) {
    const f = noise(seed, scale), F = new Float32Array(w * h), cell = Math.max(1, Math.floor(scale)), ease = new Float32Array(cell + 1);
    for (let i = 0; i <= cell; i++) { const u = i / cell; ease[i] = u * u * (3 - 2 * u); }
    // the lattice first, each corner once, then row by row
    const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), G = new Float64Array((cols + 1) * (rows + 1));
    for (let b = 0, n = 0; b <= rows; b++) for (let a = 0; a <= cols; a++) G[n++] = f(a * scale + 1e-6, b * scale + 1e-6);
    for (let y = 0, i = 0; y < h; y++) {
      const b = Math.floor(y / cell), v = ease[y - b * cell], top = b * (cols + 1), low = top + cols + 1; let r = G[top] + (G[low] - G[top]) * v;
      for (let a = 0, x = 0; a < cols; a++) { const l = r, stop = Math.min(w, x + cell); r = G[top + a + 1] + (G[low + a + 1] - G[top + a + 1]) * v; for (let k = 0; x < stop; x++, k++) F[i++] = l + (r - l) * ease[k]; }
    }
    const read = (x, y) => F[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
    read.at = F; return read;
  }
  /** Repeatable 0..1 value for one tile. */
  const speck = (x, y, s = 0) => { let h = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 982451 + s * 7919, 374761393); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const DX = [1, -1, 0, 0, -1, 1, -1, 1], DY = [0, 0, 1, -1, 1, 1, -1, -1];
  /** Cheapest-path finder over the whole map with reused typed arrays. */
  function pathfinder(w, h) {
    const N = w * h, dist = new Float32Array(N), prev = new Int32Array(N), stamp = new Int32Array(N), done = new Int32Array(N), toll = new Float64Array(N);   // toll: cost(i), asked once a tile
    let run = 0, heapD = new Float32Array(1 << 15), heapI = new Int32Array(1 << 15), size = 0;
    const push = (d, i) => {
      if (size === heapD.length) { const a = new Float32Array(size * 2), b = new Int32Array(size * 2); a.set(heapD); b.set(heapI); heapD = a; heapI = b; }
      let n = size++; while (n) { const p = (n - 1) >> 1; if (heapD[p] <= d) break; heapD[n] = heapD[p]; heapI[n] = heapI[p]; n = p; } heapD[n] = d; heapI[n] = i;
    };
    const pop = () => {
      const top = heapI[0], d = heapD[--size], i = heapI[size]; let n = 0;
      for (;;) { let c = 2 * n + 1; if (c >= size) break; if (c + 1 < size && heapD[c + 1] < heapD[c]) c++; if (heapD[c] >= d) break; heapD[n] = heapD[c]; heapI[n] = heapI[c]; n = c; }
      heapD[n] = d; heapI[n] = i; return top;
    };
    /** from: index or list. isGoal(i). cost(i) > 0 or Infinity. diag allows eight directions. box limits the search. to + low: the one goal
     *  and the least a step can cost, which lets the search lean towards it without missing the cheapest path. */
    return (from, isGoal, cost, { diag = false, box = null, to = -1, low = 0 } = {}) => {
      run++; size = 0; const gx = to % w, gy = (to - gx) / w, lean = to >= 0 && low > 0, ahead = (a, b) => low * (diag ? a > b ? a + b * 0.414 : b + a * 0.414 : a + b);
      for (const s of [].concat(from)) { dist[s] = 0; prev[s] = -1; stamp[s] = run; push(0, s); }
      const x0 = box ? Math.max(0, box[0]) : 0, y0 = box ? Math.max(0, box[1]) : 0, x1 = box ? Math.min(w - 1, box[2]) : w - 1, y1 = box ? Math.min(h - 1, box[3]) : h - 1;
      while (size) {
        const i = pop(); if (done[i] === run) continue; done[i] = run;
        if (isGoal(i)) { const path = []; for (let c = i; c !== -1; c = prev[c]) path.push(c); return path.reverse(); }
        const x = i % w, y = (i - x) / w, d = dist[i];
        for (let k = 0; k < (diag ? 8 : 4); k++) {
          const nx = x + DX[k], ny = y + DY[k];
          if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
          const j = ny * w + nx; if (done[j] === run) continue;
          let c = toll[j]; if (stamp[j] !== run) { stamp[j] = run; dist[j] = Infinity; toll[j] = c = cost(j); }
          if (c === Infinity) continue;
          const nd = d + (k < 4 ? c : c * 1.414);
          if (nd < dist[j]) { dist[j] = nd; prev[j] = i; push(lean ? nd + ahead(nx > gx ? nx - gx : gx - nx, ny > gy ? ny - gy : gy - ny) : nd, j); }
        }
      }
      return null;
    };
  }
  /** Steps from the start tiles, or -1. Pass d to carry an earlier flood on from new starts. */
  let queueBuffer = new Int32Array(0);
  function flood(w, h, starts, pass, limit = Infinity, d = new Int32Array(w * h).fill(-1)) {
    const N = w * h; if (queueBuffer.length < N) queueBuffer = new Int32Array(N);
    const q = queueBuffer; let tail = 0;
    for (const s of starts) if (d[s] < 0) { d[s] = 0; q[tail++] = s; }
    for (let head = 0; head < tail; head++) {
      const i = q[head], x = i % w, v = d[i] + 1; if (v > limit) break;
      if (x && d[i - 1] < 0 && pass(i - 1)) { d[i - 1] = v; q[tail++] = i - 1; }
      if (x < w - 1 && d[i + 1] < 0 && pass(i + 1)) { d[i + 1] = v; q[tail++] = i + 1; }
      if (i >= w && d[i - w] < 0 && pass(i - w)) { d[i - w] = v; q[tail++] = i - w; }
      if (i < N - w && d[i + w] < 0 && pass(i + w)) { d[i + w] = v; q[tail++] = i + w; }
    }
    return d;
  }
  let spare = new Int32Array(0); const queue2 = N => spare.length < N ? spare = new Int32Array(N) : spare;
  /** Connected groups of tiles with the same class(i) >= 0: calls each(list, cls). */
  function groups(w, h, cls, each) {
    const N = w * h, seen = new Uint8Array(N), q = queue2(N), C = new Int16Array(N); for (let i = 0; i < N; i++) C[i] = cls(i);
    for (let s = 0; s < N; s++) {
      if (seen[s]) continue; const c = C[s]; if (c < 0) continue;
      let tail = 0; q[tail++] = s; seen[s] = 1;
      for (let head = 0; head < tail; head++) {
        const i = q[head], x = i % w;
        if (x && !seen[i - 1] && C[i - 1] === c) { seen[i - 1] = 1; q[tail++] = i - 1; }
        if (x < w - 1 && !seen[i + 1] && C[i + 1] === c) { seen[i + 1] = 1; q[tail++] = i + 1; }
        if (i >= w && !seen[i - w] && C[i - w] === c) { seen[i - w] = 1; q[tail++] = i - w; }
        if (i < N - w && !seen[i + w] && C[i + w] === c) { seen[i + w] = 1; q[tail++] = i + w; }
      }
      each(q.subarray(0, tail), c);
    }
  }
  /** Ruler-straight borders in C (one class per tile, 255 = ignore): calls each(i, side, step, n, a, b) for every run of at
   *  least `min` tiles. i is its first tile on the a side, i + side the first on the b side. */
  function rulers(C, w, h, min, each) {
    for (let way = 0; way < 2; way++) {
      const step = way ? 1 : w, side = way ? w : 1, lanes = way ? h : w, len = way ? w : h;
      for (let a = 2; a < lanes - 3; a++) for (let b = 0, r = 0, id = -1, i = a * side; b <= len; b++, i += step) {
        let now = -1; if (b < len) { const p = C[i], q = C[i + side]; if (p !== q && p !== 255 && q !== 255) now = p << 8 | q; }
        if (now >= 0 && now === id) { r++; continue; }
        if (r >= min) each(i - step * r, side, step, r, id >> 8, id & 255);
        r = now >= 0 ? 1 : 0; id = now;
      }
    }
  }
  const isTreeId = o => typeof o.uid === 'string' && o.uid.startsWith('t:');
  /** Saved objects that may stand somewhere else, because their id does not say where they are. */
  const movable = o => !!o.uid && !o.keep && !isTreeId(o);

  // ==========================================================================
  //  The pass
  // ==========================================================================
  /** Each `yield` ends a slice of the work, for AVWorld.prepare. */
  function* shape(m, { K, BLOCKING, OW_DECO }) {
    const w = m.w, h = m.h, N = w * h, T = m.tiles, H = m.height, old = T.slice(), oldArea = m.tileArea.slice();
    const at = (x, y) => y * w + x, inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const inCore = (x, y) => x >= CORE.x && y >= CORE.y && x < CORE.x + CORE.w && y < CORE.y + CORE.h;
    const find = pathfinder(w, h);
    const paved = t => t === K.ROAD || t === K.BRIDGE || t === K.PLAZA || t === K.GATE;
    const CITY = 2, RIFT = 0;   // area ids (order of AREAS in js/world.js)

    // ---- 1. what may not change. fix: the tile stays as it is. near: no rock or sea here, but a river may pass a road.
    const fix = new Uint8Array(N), near = new Uint8Array(N), points = [];
    const disc = (mask, x, y, r) => { const R = Math.ceil(r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= r * r + 0.5 && inside(x + a, y + b)) mask[at(x + a, y + b)] = 1; };
    const pin = (x, y, r) => { points.push(x, y); disc(fix, x, y, r); disc(near, x, y, r + 1); };
    for (const p of m.pois) { pin(...p.town, 4); pin(p.outside.x, p.outside.y, 3); for (const s of p.stages) pin(...s, 2.4); }
    for (const s of m.willowmereSites) pin(s.x, s.y, 1);
    for (const q of m.sideQuests) for (const s of q.points) pin(s.x, s.y, 1);
    for (const k of [...Object.keys(m.warps), ...Object.keys(m.triggers)]) { const [x, y] = k.split(',').map(Number); pin(x, y, 1.4); }
    for (const v of m.villages) { pin(...v.entry, 2.4); pin(...v.arrival, 1.4); }
    for (const l of m.ladders) pin(l.x, l.y, 1);
    for (const p of m.passages) { pin(p.x, p.y, 2.4); pin(p.x, p.y + 1, 1); }
    for (const c of m.combat) pin(c.x, c.y, 1);
    for (const o of m.objs) if (!inCity(o.x, o.y) && (o.keep || o.act && !movable(o) && !isTreeId(o))) pin(o.x, o.y, 1);
    for (const n of m.npcs) if (!n.animal && !inCity(n.x, n.y)) pin(n.x, n.y, 1);
    for (const b of m.buildings) for (let y = b.y - 1; y <= b.y + b.d; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) if (inside(x, y)) fix[at(x, y)] = near[at(x, y)] = 1;
    function inCity(x, y) { return m.tileArea[at(x, y)] === CITY; }
    const centre = (c, r) => at(c * CELL + 27, r * CELL + 27);
    const outerCells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = c * CELL + 27, y = r * CELL + 27; if (!inCore(x, y)) { outerCells.push([c, r, x, y]); pin(x, y, 1.4); } }
    for (let i = 0; i < N; i++) if (m.tileArea[i] === CITY) fix[i] = near[i] = 1;
    const rim = field(9120, 7, w, h), cellSide = (x, y) => { const a = (x - CORE.x) % CELL, b = (y - CORE.y) % CELL; return Math.min(a, b, CELL - 1 - a, CELL - 1 - b); };
    // roads inside the original areas stay where they are; roads outside them are laid again
    for (let y = CORE.y; y < CORE.y + CORE.h; y++) for (let x = CORE.x; x < CORE.x + CORE.w; x++) {
      const i = at(x, y); if (!paved(old[i])) continue;
      const area = cellHasArea(x, y);
      if (!area) { if (!fix[i]) T[i] = K.GROUND; continue; }
      if (oldArea[i] === RIFT && old[i] === K.PLAZA && !fix[i]) {   // the sanctum's paving is floor, not a road; its square rim breaks up
        if (cellSide(x, y) < 1 + rim(x, y) * 13) T[i] = K.GROUND;
        continue;
      }
      fix[i] = 1; disc(near, x, y, 1.4);
    }
    // the flanks of each gate stay rock
    const gates = m.gates.map(g => g.b);
    for (const [gx, gy] of gates) for (let y = gy - 3; y <= gy + 3; y++) for (let x = gx - 3; x <= gx + 3; x++) if (old[at(x, y)] === K.CLIFF && Math.abs(x - gx) + Math.abs(y - gy) <= 4) fix[at(x, y)] = 1;
    function cellHasArea(x, y) { const c = Math.floor((x - CORE.x) / CELL), r = Math.floor((y - CORE.y) / CELL); return AREA_CELLS.has(r * 5 + c); }

    yield;
    // ---- 2. height above the sea, in tiles from the shore (below zero is water)
    const nA = field(9101, 46, w, h), nB = field(9102, 17, w, h), nC = field(9103, 6, w, h), wx = field(9104, 21, w, h), wy = field(9105, 21, w, h), nD = field(9106, 10, w, h), nE = field(9121, 40, w, h), nF = field(9122, 10, w, h), rv0 = field(9123, 8, w, h), fine = field(9124, 3, w, h);
    const E = new Float32Array(N);
    // distance to a line of [ax, ay, dx, dy, length squared, radius, radius change]
    const capsule = (X, Y, segs) => {
      let best = 1e9;
      for (let j = 0; j < segs.length; j += 7) {
        const px = X - segs[j], py = Y - segs[j + 1], dx = segs[j + 2], dy = segs[j + 3]; let t = (px * dx + py * dy) / segs[j + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const a = px - dx * t, b = py - dy * t, d = Math.sqrt(a * a + b * b) - segs[j + 5] - segs[j + 6] * t; if (d < best) best = d;
      }
      return best;
    };
    const boxed = list => list.map(b => { const xs = b.line.map(p => p[0]), ys = b.line.map(p => p[1]), r = Math.max(...b.line.map(p => p[2] || 0)) + 26; const segs = new Float64Array((b.line.length - 1) * 7); b.line.slice(1).forEach(([x, y, q], j) => { const [ax, ay, ar] = b.line[j]; segs.set([ax, ay, x - ax, y - ay, (x - ax) ** 2 + (y - ay) ** 2, ar, q - ar], j * 7); }); return { segs, x0: Math.min(...xs) - r, x1: Math.max(...xs) + r, y0: Math.min(...ys) - r, y1: Math.max(...ys) + r }; });
    const waters = boxed([...BAYS, ...LAKES]);
    const row = [], capes = new Float64Array(CAPES.flat());
    for (let y = 0, i = 0; y < h; y++) {
      row.length = 0; for (const b of waters) if (y > b.y0 && y < b.y1) row.push(b);
      for (let x = 0; x < w; x++, i++) {
        const X = x + (wx.at[i] - 0.5) * 20, Y = y + (wy.at[i] - 0.5) * 20, rough = (nB.at[i] - 0.5) * 9 + (nC.at[i] - 0.5) * 4 + (fine.at[i] - 0.5) * 5;
        const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
        let e = Math.min(40, edge + 2 - nA.at[i] * 46 + rough);
        if (edge < 40) for (let c = 0; c < capes.length; c += 3) { const a = X - capes[c], b = Y - capes[c + 1]; if (a > 40 || a < -40 || b > 40 || b < -40) continue; const d = capes[c + 2] - Math.sqrt(a * a + b * b) + rough * 0.5; if (d > e) e = d; }
        for (let k = 0; k < row.length; k++) { const b = row[k]; if (x > b.x0 && x < b.x1) { const d = capsule(X, Y, b.segs) + rough * 0.55; if (d < e) e = d; } }
        E[i] = Math.min(e, edge - 3 - nE.at[i] * 13 + rough * 0.8);   // never a ruler line along the map's rim
      }
    }
    const raise = (x, y, r, wob = 0.5) => { const R = Math.ceil(r + 4); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const X = x + a, Y = y + b; if (!inside(X, Y)) continue; const e = Math.min(r - Math.hypot(a, b) + (nC(X, Y) - 0.5) * 6 * wob + (nD(X, Y) - 0.5) * 7 * wob, Math.min(X, Y, w - 1 - X, h - 1 - Y) - 1.5 - nD(X, Y) * 3), i = at(X, Y); if (e > E[i]) E[i] = e; } };
    for (const [x, y, r] of ISLETS) raise(Math.round(x), Math.round(y), r, 0.55);
    for (const [, , x, y] of outerCells) raise(x, y, 12, 0.9);
    for (const b of m.buildings) if (!inCore(b.x, b.y)) raise(b.x + 2, b.y + 3, 7);
    // the two ferry isles keep open water on every side
    const ISLES = [[137, 411, 24.5, 24], [357, 411, 25, 25]];
    const isle = new Uint8Array(N);
    for (const [cx, cy, rx, ry] of ISLES) for (let y = cy - 44; y <= cy + 44; y++) for (let x = cx - 44; x <= cx + 44; x++) {
      const i = at(x, y), d = Math.hypot((x - cx) / rx, (y - cy) / ry), out = (d - 1) * rx;
      if (d < 1) { isle[i] = 1; E[i] = Math.max(-out * 0.6 + (nC(x, y) - 0.5) * 6 - 1, m.tileArea[i] !== 255 && old[i] !== K.WATER && d < 0.86 ? 1 : -9); }
      else if (out < 6 + nB(x, y) * 4) E[i] = Math.min(E[i], -2);
    }

    yield;
    // ---- 3. land and water. The frames of cliff round the old squares go; the ridges below replace them.
    const wood = field(9107, 13, w, h), grove = field(9108, 31, w, h);
    const FORESTED = { grove: 0.47, outskirts: 0.62, meadow: 0.7, highlands: 0.66, heath: 0.7, marsh: 0.72, crypt: 0.73, moor: 0.76, frost: 0.68, steppe: 0.8, coast: 0.79, ember: 9, volcanic: 9, rift: 9, abyss: 0.64, beach: 9 };
    const look = lookLayer(m, { w, h, at, inCore, CITY });
    /** Open ground for a tile whose old use is gone: grass, tall grass or wood, by the look of the land. */
    const wild = (i, x, y) => { const f = wood.at[i] * 0.62 + grove.at[i] * 0.38, n = LOOKS[look[i]]; H[i] = 0; T[i] = f > (FORESTED[n] ?? 9) ? K.FOREST : nF.at[i] > 0.66 ? K.TALL : K.GROUND; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = at(x, y); if (fix[i] || m.bmask[i]) continue;
      const core = inCore(x, y), area = core && cellHasArea(x, y);
      if (E[i] < 0 && !near[i] && !(core && area && old[i] !== K.CLIFF && old[i] !== K.WATER && cellSide(x, y) > 14)) { T[i] = K.WATER; H[i] = 0; continue; }
      if (core && area) {
        const side = cellSide(x, y);
        if (old[i] === K.CLIFF && side < 3 + nB(x, y) * 8) wild(i, x, y);
        else if (old[i] === K.CLIFF) H[i] = clamp(1 + Math.round(nB(x, y) * 3.4), 1, 4);
        else if ((old[i] === K.WATER && E[i] >= 0 || old[i] === K.FOREST) && side < 2 + rim(x, y) * 7) wild(i, x, y);
      } else if (core || old[i] === K.WATER || old[i] === K.CLIFF || paved(old[i])) wild(i, x, y);
      else if (old[i] === K.FOREST || wood(x, y) * 0.62 + grove(x, y) * 0.38 > (FORESTED[LOOKS[look[i]]] ?? 9)) wild(i, x, y);
    }

    yield;
    // ---- 4. ridges. Each is the cheapest way through its own noise, so it bends, and it never touches a fixed tile.
    const rn = field(9109, 9, w, h), rn2 = field(9110, 4, w, h), spine = new Uint8Array(N), seal = new Uint8Array(N);
    for (const R of RIDGES) {
      const path = [];
      for (let j = 1; j < R.line.length; j++) {
        const [ax, ay] = R.line[j - 1], [bx, by] = R.line[j], dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
        const cost = i => {
          const x = i % w, y = (i - x) / w; if (R.seal ? (near[i] && old[i] !== K.CLIFF) || (fix[i] && old[i] !== K.CLIFF) : false) return Infinity;
          const t = clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1), off = Math.hypot(x - ax - dx * t, y - ay - dy * t), room = 1.5 + R.sway * Math.min(1, 5 * t, 5 * (1 - t));
          if (off > room + 3) return R.seal ? 30 + off : Infinity;
          const n = rn.at[i]; return 0.25 + n * n * 9 + (off > room ? 6 : 0) + (near[i] ? 4 : 0);
        };
        const goal = at(bx, by), p = find(path.length ? path[path.length - 1] : at(ax, ay), i => i === goal, cost, { to: goal, low: 0.25, diag: true, box: [Math.min(ax, bx) - 26, Math.min(ay, by) - 26, Math.max(ax, bx) + 26, Math.max(ay, by) + 26] });
        if (!p) { if (R.seal) throw new Error(`Ridge ${R.id} has no way through`); break; }
        for (const i of p) path.push(i);
      }
      path.forEach((i, n) => {
        const x = i % w, y = (i - x) / w;
        if (R.seal) seal[i] = 1;
        const taper = R.seal ? 1 : Math.min(1, n / 9, (path.length - 1 - n) / 9), r = R.w * (0.45 + rv0(x, y) * 0.95) * (0.35 + 0.65 * taper), Q = Math.ceil(r);
        for (let b = -Q; b <= Q; b++) for (let a = -Q; a <= Q; a++) {
          const X = x + a, Y = y + b; if (!inside(X, Y)) continue;
          const j = at(X, Y), d = Math.hypot(a, b) + (rn2(X, Y) - 0.5) * 2.2;
          if (d > r && !(R.seal && !a && !b)) continue;
          if (fix[j] || near[j] || m.bmask[j] || (E[j] < 0.5 && T[j] === K.WATER && !(R.seal && !a && !b))) continue;
          const up = clamp(1 + Math.round((1 - Math.max(0, d) / (r + 0.01)) * (R.w > 4 ? 3 : 2) + nC(X, Y) * 0.9), 1, 4);
          H[j] = T[j] === K.CLIFF && spine[j] ? Math.max(H[j], up) : up; T[j] = K.CLIFF; spine[j] = 1;
        }
      });
    }

    yield;
    // ---- 5. rivers: downhill to the sea, bridged where a road crosses
    const river = new Uint8Array(N), rv = field(9111, 5, w, h);
    const runRiver = (line, w0, w1, id) => {
      const path = [];
      for (let j = 1; j < line.length; j++) {
        const [ax, ay] = line[j - 1], [bx, by] = line[j], goal = at(bx, by);
        const p = find(path.length ? path[path.length - 1] : at(ax, ay), i => i === goal, i => {
          if (m.bmask[i] || T[i] === K.GATE) return i === goal ? 1 : Infinity;
          const x = i % w, y = (i - x) / w, n = rv.at[i];
          return 0.3 + n * n * 15 + (paved(T[i]) ? 5 : fix[i] ? 40 : near[i] ? 2.5 : 0) + (seal[i] ? 60 : 0);
        }, { to: goal, low: 0.3, diag: true, box: [Math.min(ax, bx) - 22, Math.min(ay, by) - 14, Math.max(ax, bx) + 22, Math.max(ay, by) + 14] });
        if (!p) break; for (const i of p) path.push(i);
      }
      path.forEach((i, n) => {
        const x = i % w, y = (i - x) / w, r = w0 + (w1 - w0) * n / path.length + (rv0(x, y) - 0.4) * 0.8 + (fine(x, y) - 0.5) * 0.9, Q = Math.ceil(r);
        for (let b = -Q; b <= Q; b++) for (let a = -Q; a <= Q; a++) {
          const X = x + a, Y = y + b; if (!inside(X, Y) || a * a + b * b > r * r + 0.3) continue;
          const j = at(X, Y); if (m.bmask[j] || seal[j] || T[j] === K.GATE || T[j] === K.WATER) { if (T[j] === K.WATER) river[j] = 1; continue; }
          if (paved(T[j])) { T[j] = K.BRIDGE; H[j] = 0; river[j] = 2; continue; }
          if (fix[j]) continue;
          T[j] = K.WATER; H[j] = 0; river[j] = 1;
        }
      });
      if (id) courses.push({ id, path });
    };
    const courses = [];
    for (const R of RIVERS) runRiver(R.line, R.w[0], R.w[1], R.id);

    yield;
    // ---- 5b. a shore that runs dead straight for five tiles or more gets a bite or a spit; so does a rock face of six
    const bend = field(9130, 4, w, h).at, C = new Uint8Array(N), held = i => fix[i] || near[i] || m.bmask[i] || seal[i] || isle[i];
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) C[i] = T[i] === K.WATER ? 1 : 0;
      rulers(C, w, h, 5, (i, side, step, n, a) => {
        const wet = a ? i : i + side, dry = a ? i + side : i, out = a ? -side : side, mid = 2 + Math.floor(bend[i] * 1.9), from = 1 + Math.floor((n - mid - 1) * bend[i + step * (n - 1)]), upto = Math.min(n - 1, from + Math.max(mid, Math.floor(n * 0.45)));
        for (let k = from; k < upto; k++) {
          const p = wet + step * k, q = dry + step * k;   // three more tiles of open water keep a channel open; if not, the land gives way
          if (T[p + out] === K.WATER && T[p + 2 * out] === K.WATER && T[p + 3 * out] === K.WATER && bend[i + step * k] > 0.42) { if (!held(p) && T[p] === K.WATER) { T[p] = K.GROUND; H[p] = C[p] = 0; } }
          else if (!held(q) && (T[q] === K.GROUND || T[q] === K.TALL || T[q] === K.FOREST)) { T[q] = K.WATER; H[q] = 0; C[q] = 1; }
        }
      });
      for (let i = 0; i < N; i++) C[i] = T[i] === K.CLIFF ? 1 : 0;
      rulers(C, w, h, 6, (i, side, step, n, a) => {
        const rock = a ? i : i + side, open = a ? i + side : i, from = 1 + Math.floor((n - 4) * bend[i + step * (n - 1)]), upto = Math.min(n - 1, from + 2 + Math.floor(n * 0.4));
        for (let k = from; k < upto; k++) { const p = rock + step * k, q = open + step * k; if (!fix[p] && !seal[p] && !m.bmask[p]) { wild(p, p % w, (p / w) | 0); if (T[p] === K.FOREST) T[p] = K.GROUND; C[p] = 0; } else if (!fix[q] && !near[q] && !m.bmask[q] && T[q] !== K.WATER && !paved(T[q])) { T[q] = K.CLIFF; H[q] = C[q] = 1; } }
      });
    }

    yield;
    // ---- 6. ponds: small ones are filled in, so the water left is a sea, a river or a lake with a name
    groups(w, h, i => T[i] === K.WATER ? 1 : -1, list => {
      let rim = false; for (const i of list) { const x = i % w; if (x === 0 || x === w - 1 || i < w || i >= N - w) { rim = true; break; } }
      if (rim || list.length >= 90) return;
      for (const i of list) { const x = i % w; wild(i, x, (i - x) / w); if (T[i] === K.FOREST) T[i] = K.GROUND; }
    });
    // islets smaller than a few tiles go back under water
    groups(w, h, i => T[i] === K.WATER ? -1 : 1, list => { if (list.length < 9) { for (const i of list) if (fix[i] || m.bmask[i]) return; for (const i of list) { T[i] = K.WATER; H[i] = 0; } } });
    // a bridge over ground that is dry now is a road again
    for (let i = w; i < N - w; i++) if (T[i] === K.BRIDGE && T[i - 1] !== K.WATER && T[i + 1] !== K.WATER && T[i - w] !== K.WATER && T[i + w] !== K.WATER && T[i - 1] !== K.BRIDGE && T[i + 1] !== K.BRIDGE && T[i - w] !== K.BRIDGE && T[i + w] !== K.BRIDGE) T[i] = K.ROAD;

    yield;
    // ---- 7. roads. cls: 1 trail, 2 road, 3 high road
    const cls = new Uint8Array(N), solid = new Uint8Array(N), rw = field(9112, 11, w, h), rw2 = field(9113, 5, w, h);
    for (const o of m.objs) if (o.block && !movable(o) && !isTreeId(o) && (o.keep || o.act)) solid[at(o.x, o.y)] = 1;
    for (const k of Object.keys(m.warps)) { const [x, y] = k.split(',').map(Number); solid[at(x, y)] = 1; }
    for (let i = 0; i < N; i++) if (paved(T[i]) && m.tileArea[i] !== CITY) cls[i] = 2;
    const roadCost = i => {
      if (m.bmask[i] || solid[i]) return Infinity;
      if (isle[i]) return Infinity;
      if (seal[i]) return 400;
      const t = T[i]; if (paved(t)) return 0.55;
      const n = rw.at[i], v = rw2.at[i];
      const wander = 0.5 + n * n * 7 + v * v * 2.5;
      return t === K.WATER ? 13 : t === K.CLIFF ? 9 + H[i] * 3 : t === K.FOREST ? wander + 1.6 : wander + (E[i] < 3 ? 2 : 0);
    };
    const pave = (i, c) => { if (m.bmask[i] || T[i] === K.GATE || solid[i]) return; if (!paved(T[i])) { T[i] = T[i] === K.WATER ? K.BRIDGE : K.ROAD; H[i] = 0; } if (cls[i] < c) cls[i] = c; };
    /** Lay a path; diagonal steps get a corner tile so it can be walked in four directions. */
    const lay = (path, c) => {
      if (!path) return false;
      path.forEach((i, n) => {
        pave(i, c); if (!n) return;
        const p = path[n - 1], dx = i % w - p % w, dy = Math.floor(i / w) - Math.floor(p / w);
        if (dx && dy) { const a = p + dx, b = p + dy * w, ok = j => !m.bmask[j] && !solid[j] && T[j] !== K.CLIFF; pave(ok(a) && (paved(T[a]) || !ok(b) || (n & 1)) ? a : ok(b) ? b : a, c); if (solid[a] && solid[b]) pave(a, c); }
      });
      return true;
    };
    const missing = [];
    const link = (from, to, c) => {
      const x = from % w, y = (from - x) / w, X = to % w, Y = (to - X) / w;
      const p = find(from, i => i === to, i => i === to ? 1 : roadCost(i), { to, low: 0.5, diag: true, box: [Math.min(x, X) - 14, Math.min(y, Y) - 14, Math.max(x, X) + 14, Math.max(y, Y) + 14] });
      if (!lay(p, c)) missing.push([x, y, X, Y]);
    };
    for (const [c, a, b, via] of ROADS) {
      const from = centre(...a), to = centre(...b);
      if (via) {   // the bend is a wish: take the nearest dry open tile to it
        let best = -1, bd = 1e9; for (let y = via[1] - 9; y <= via[1] + 9; y++) for (let x = via[0] - 9; x <= via[0] + 9; x++) { if (!inside(x, y)) continue; const i = at(x, y), d = Math.hypot(x - via[0], y - via[1]); if (d < bd && (T[i] === K.GROUND || T[i] === K.TALL) && !solid[i] && !m.bmask[i]) { bd = d; best = i; } }
        if (best >= 0) { link(from, best, c); link(best, to, c); continue; }
      }
      link(from, to, c);
    }
    for (const [x, y, ri] of JOINS) { const o = m.pois[ri].outside, goal = at(o.x, o.y); lay(find(at(x, y), i => i === goal, roadCost, { to: goal, low: 0.5, diag: true }), 2); }
    for (const line of FOOTPATHS) line.slice(1).forEach((b, n) => link(at(...line[n]), at(...b), 1));
    // doors and caves out there: a path from the step to the nearest road
    const onRoad = new Uint8Array(N); const net = flood(w, h, [centre(1, 1)], i => paved(T[i]));
    for (let i = 0; i < N; i++) onRoad[i] = net[i] >= 0 ? 1 : 0;
    const connect = (x, y) => { const s = at(x, y); if (onRoad[s]) return; const p = find(s, i => onRoad[i] === 1, i => onRoad[i] ? 1 : roadCost(i), { diag: true, box: [x - 60, y - 60, x + 60, y + 60] }); if (lay(p, 1)) for (const i of p) onRoad[i] = 1; };
    for (const b of m.buildings) if (!b.noDoor && !cellHasAreaSafe(b.x, b.y)) connect(b.door.x, b.door.y + 1);
    for (const d of Object.values(m.caveDoors)) if (!inCore(d.x, d.y)) connect(d.x, d.y + 1);
    function cellHasAreaSafe(x, y) { return inCore(x, y) && cellHasArea(x, y); }

    yield;
    // ---- 8. everything that could be reached can still be reached
    const blockOld = new Uint8Array(N), blockNew = new Uint8Array(N);
    for (const o of m.objs) if (o.block) { const i = at(o.x, o.y); if (inCity(o.x, o.y)) continue; blockOld[i] = 1; if (solid[i] || o.keep) blockNew[i] = 1; }   // the city's own objects change with the hour
    const wall = new Uint8Array(256); for (const k of BLOCKING) wall[k] = 1;
    const passNew = i => !(wall[T[i]] || m.bmask[i] || blockNew[i]);
    const spawn = at(m.spawn.x, m.spawn.y), starts = [spawn, ...m.passages.map(p => at(p.x, p.y + 1))];
    const was = flood(w, h, starts, i => !(wall[old[i]] || m.bmask[i] || blockOld[i]));
    let now = flood(w, h, starts, passNew);
    const touch = (d, x, y) => d[at(x, y)] >= 0 || x > 0 && d[at(x - 1, y)] >= 0 || x < w - 1 && d[at(x + 1, y)] >= 0 || y > 0 && d[at(x, y - 1)] >= 0 || y < h - 1 && d[at(x, y + 1)] >= 0;
    let mended = 0;
    for (let n = 0; n < points.length; n += 2) {
      const x = points[n], y = points[n + 1]; if (!touch(was, x, y) || touch(now, x, y)) continue;
      const s = at(x, y), p = find(s, i => now[i] >= 0, i => { if (m.bmask[i] || blockNew[i] && i !== s) return Infinity; return seal[i] ? 300 : BLOCKING.has(T[i]) ? (T[i] === K.WATER ? 9 : 6) : 1; });
      if (!p) continue; mended++;
      for (const i of p) if (BLOCKING.has(T[i]) && !blockNew[i]) { T[i] = T[i] === K.WATER ? K.BRIDGE : K.GROUND; H[i] = 0; if (T[i] === K.BRIDGE) cls[i] = 1; }
      flood(w, h, p.filter(passNew), passNew, Infinity, now);   // only what the new way opened
    }

    yield;
    // ---- 9. high roads: the walk between towns, widened onto free ground.
    // Where one crosses wild ground the tile kind stays GROUND and only tileRoad marks it, so wild fights stay as common as before.
    const spine3 = [];
    for (const [a, b] of HIGH_ROADS) {
      const A = m.pois[a].outside, B = m.pois[b].outside, goal = at(B.x, B.y);
      const p = find(at(A.x, A.y), i => i === goal, i => passNew(i) ? (paved(T[i]) ? 1 : 1 + rw(i % w, i / w | 0) ** 2 * 0.4) : river[i] === 1 && T[i] === K.WATER && !m.bmask[i] ? 9 : Infinity, { to: goal, low: 1, box: [Math.min(A.x, B.x) - 45, Math.min(A.y, B.y) - 45, Math.max(A.x, B.x) + 45, Math.max(A.y, B.y) + 45] }); if (!p) continue;
      spine3.push({ towns: [a, b], path: p });
    }
    const free = i => (T[i] === K.GROUND || T[i] === K.TALL) && !m.bmask[i] && !solid[i];
    for (const { path } of spine3) path.forEach((i, n) => {
      if (m.tileArea[i] === CITY) return;
      if (!paved(T[i])) { T[i] = T[i] === K.WATER ? K.BRIDGE : K.GROUND; H[i] = 0; } cls[i] = 3;
      const q = path[Math.min(path.length - 1, n + 1)], p = path[Math.max(0, n - 1)], across = Math.abs(q - p) >= w ? 1 : w;
      for (const j of [i - across, i + across]) if (free(j)) { T[j] = T[i] === K.ROAD ? K.ROAD : K.GROUND; H[j] = 0; cls[j] = 3; } else if (T[j] === K.ROAD) cls[j] = 3;
    });
    // two-tile roads: a second lane on whichever side is free
    const lane = []; for (let i = w; i < N - w - 1; i++) if (cls[i] === 2 && T[i] === K.ROAD && !inCity(i % w, Math.floor(i / w))) { const j = T[i - 1] === K.ROAD || T[i + 1] === K.ROAD ? i + w : i + 1; if (free(j) && cls[j] === 0) lane.push(j); }
    for (const j of lane) { T[j] = K.ROAD; H[j] = 0; cls[j] = 2; }
    // loose ends go, unless a place stands there
    const thing = new Uint8Array(N); for (let n = 0; n < points.length; n += 2) disc(thing, points[n], points[n + 1], 3);
    const roadish = i => paved(T[i]) || cls[i] > 0, degree = i => roadish(i - 1) + roadish(i + 1) + roadish(i - w) + roadish(i + w);
    const queue = []; for (let i = w + 1; i < N - w - 1; i++) if (roadish(i) && degree(i) <= 1) queue.push(i);
    while (queue.length) {
      const i = queue.pop(); if (!roadish(i) || degree(i) > 1 || thing[i] || T[i] === K.GATE || inCity(i % w, Math.floor(i / w))) continue;
      T[i] = T[i] === K.BRIDGE ? K.WATER : K.GROUND; cls[i] = 0;
      for (const j of [i - 1, i + 1, i - w, i + w]) if (roadish(j) && degree(j) <= 1) queue.push(j);
    }

    groups(w, h, i => T[i] === K.WATER ? 1 : -1, list => { if (list.length < 14) for (const i of list) { T[i] = K.GROUND; H[i] = 0; } });

    yield;
    // ---- 9b. planks only where there is water to cross: wet on two sides of the crossing, or they become road
    const dock = new Uint8Array(N); for (const p of m.passages) disc(dock, p.x, p.y, 1.5);
    let laid = 0;
    groups(w, h, i => T[i] === K.BRIDGE ? 1 : -1, list => {
      let n = 0, e = 0, s2 = 0, o = 0; for (const i of list) { if (dock[i]) return; if (T[i - w] === K.WATER) n++; if (T[i + 1] === K.WATER) e++; if (T[i + w] === K.WATER) s2++; if (T[i - 1] === K.WATER) o++; }
      const real = n && s2 || e && o;
      for (const i of list) { let wet = false; if (real) for (let b = -2; b <= 2 && !wet; b++) for (let a = -2; a <= 2; a++) if (T[i + b * w + a] === K.WATER) { wet = true; break; } if (wet) continue; T[i] = K.ROAD; if (!cls[i]) cls[i] = 1; laid++; }
    });

    yield;
    // ---- 10. areas for land that had none, then the ground looks
    const src = new Int32Array(N).fill(-1), bfs = new Int32Array(N); let tail = 0;
    for (let i = 0; i < N; i++) if (m.tileArea[i] !== 255) { src[i] = i; bfs[tail++] = i; }
    for (let head = 0; head < tail; head++) {
      const i = bfs[head], x = i % w, v = src[i];
      if (x && src[i - 1] < 0) { src[i - 1] = v; bfs[tail++] = i - 1; }
      if (x < w - 1 && src[i + 1] < 0) { src[i + 1] = v; bfs[tail++] = i + 1; }
      if (i >= w && src[i - w] < 0) { src[i - w] = v; bfs[tail++] = i - w; }
      if (i < N - w && src[i + w] < 0) { src[i + w] = v; bfs[tail++] = i + w; }
    }
    for (let i = 0; i < N; i++) if (m.tileArea[i] === 255 && T[i] !== K.WATER) m.tileArea[i] = oldArea[src[i]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (T[i] !== old[i]) m.variant[i] = (speck(x, y) * 4) | 0; }
    blendLooks(m, look, { w, h, at, K, T, river, CITY });

    yield;
    // ---- 11. objects follow their ground
    const standable = i => (T[i] === K.GROUND || T[i] === K.TALL) && !m.bmask[i] && !cls[i], used = new Uint8Array(N);
    for (const o of m.objs) if (o.keep || o.act && !movable(o) && !isTreeId(o)) used[at(o.x, o.y)] = 1;
    for (const n of m.npcs) if (!n.animal) used[at(n.x, n.y)] = 1;
    for (let n = 0; n < points.length; n += 2) used[at(points[n], points[n + 1])] = 1;
    const settle = (x, y) => {   // nearest open, reachable, unused tile
      for (let r = 0; r < 60; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || !inside(x + a, y + b)) continue; const i = at(x + a, y + b); if (standable(i) && !used[i] && now[i] >= 0) { used[i] = 1; return [x + a, y + b]; } }
      return null;
    };
    now = flood(w, h, starts, passNew);
    m.objs = m.objs.filter(o => {
      const i = at(o.x, o.y), t = T[i];
      if (o.keep || o.act && !movable(o) && !isTreeId(o)) return true;
      if (movable(o)) { if (standable(i) && !used[i] && now[i] >= 0) { used[i] = 1; return true; } if (oldArea[i] === CITY) return true; const p = settle(o.x, o.y); if (p) [o.x, o.y] = p; return !!p; }
      if (used[i]) return false;
      if (o.onCliff) return t === K.CLIFF;
      if (t === K.WATER || t === K.CLIFF || t === K.BRIDGE || t === K.ROAD && t !== old[i] || cls[i] && t === K.GROUND) return false;
      if (o.block && t !== K.FOREST) used[i] = 1;
      return true;
    });
    for (const n of m.npcs) if (n.animal && !(standable(at(n.x, n.y)) && now[at(n.x, n.y)] >= 0) && oldArea[at(n.x, n.y)] !== CITY) { const p = settle(n.x, n.y); if (p) { [n.x, n.y] = p; n.home = { x: n.x, y: n.y }; } }

    yield;
    // ---- 12. woods, rocks and trail ends
    const taken = new Uint8Array(N); for (const o of m.objs) taken[at(o.x, o.y)] = 1;
    const deco = n => OW_DECO[n] || OW_DECO[{ highlands: 'frost', heath: 'frost', crypt: 'abyss', moor: 'abyss', volcanic: 'ember', coast: 'outskirts', steppe: 'outskirts' }[n]] || OW_DECO.outskirts;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = at(x, y), t = T[i]; if (t === K.WATER || taken[i] || m.bmask[i] || cls[i] || oldArea[i] === CITY) continue;
      const r = speck(x, y, 1), n = LOOKS[m.tileLook[i]];
      if (t === K.FOREST && old[i] !== K.FOREST) {
        const mixed = n === 'grove' || n === 'outskirts' || n === 'meadow' || n === 'steppe', trees = deco(n).trees;
        if (r < 0.62) m.objs.push({ x, y, key: trees[speck(x, y, 2) < (mixed ? 0.72 : 0.6) ? 0 : 1], scale: 1.5 + speck(x, y, 3) * 0.6, block: true, tree: true, sway: mixed });
        else if (r < 0.8) m.objs.push({ x, y, key: BUSH[n] || 'map_outskirts_b', scale: 1, block: true });
      } else if (t === K.CLIFF && old[i] !== K.CLIFF && r < 0.05) m.objs.push({ x, y, key: n === 'frost' ? 'map_frost_b' : 'o_boulder', scale: 1.4 + speck(x, y, 3) * 0.5, block: true, onCliff: true });
      else if (t === K.GROUND && old[i] !== K.GROUND && old[i] !== K.TALL && r < 0.05) { const f = FLOWERS[n]; if (f) m.objs.push({ x, y, key: f[(speck(x, y, 2) * f.length) | 0], scale: 1, block: false }); }
    }
    let endNo = 0;
    const real = new Uint8Array(N);
    for (const o of m.objs) if (o.keep || o.act && !isTreeId(o)) disc(real, o.x, o.y, 3);
    for (const n of m.npcs) if (!n.animal) disc(real, n.x, n.y, 3);
    for (const b of m.buildings) disc(real, b.door.x, b.door.y, 3);
    for (const k of [...Object.keys(m.warps), ...Object.keys(m.triggers)]) { const [x, y] = k.split(',').map(Number); disc(real, x, y, 3); }
    for (const [, , x, y] of outerCells) {   // a trail's last stop always has something standing at it
      let arms = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (paved(T[at(x + a, y + b)])) arms++;
      if (real[at(x, y)] || arms > 1 && speck(x, y) > 0.5) continue;
      for (const [a, b] of [[1, -1], [-1, -1], [2, 0], [-2, 0], [1, 1], [0, -2], [-1, 1]]) { const i = at(x + a, y + b); if (roadish(i) || BLOCKING.has(T[i]) || used[i]) continue; const k = TRAIL_ENDS[endNo++ % TRAIL_ENDS.length]; m.objs.push({ x: x + a, y: y + b, key: k, scale: k.startsWith('lm_') ? 1.3 : 1.1, block: true, light: k === 'lm_campfire' ? '#ff8a3a' : null }); used[i] = 1; break; }
    }
    // the tall landmarks
    m.landmarks = [];
    const crowded = new Uint8Array(N); for (const o of m.objs) if (o.keep || o.act) crowded[at(o.x, o.y)] = 1;
    for (const mark of LANDMARKS) {
      const [nx, ny] = mark.near; let best = null, bd = 1e9;
      for (let y = ny - 16; y <= ny + 16; y++) for (let x = nx - 16; x <= nx + 16; x++) {
        const d = Math.hypot(x - nx, y - ny); if (d >= bd) continue; let ok = true;
        for (let b = -1; b <= 1 && ok; b++) for (let a = -2; a <= 2 && ok; a++) { const i = at(x + a, y + b), t = T[i]; ok = (t === K.GROUND || t === K.TALL || t === K.FOREST || t === K.PLAZA && !fix[i]) && !fix[i] && !crowded[i] && !m.bmask[i] && !cls[i]; }
        if (ok) { best = [x, y]; bd = d; }
      }
      if (!best) continue;
      const [x, y] = best; m.landmarks.push({ ...mark, x, y });
      m.objs = m.objs.filter(o => o.keep || Math.abs(o.x - x) > 2 || Math.abs(o.y - y) > 2 || movable(o) && !(Math.abs(o.x - x) < 2 && o.y === y));
      for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) if (T[at(x + a, y + b)] === K.FOREST) T[at(x + a, y + b)] = K.GROUND;
      for (let a = -1; a <= 1; a++) m.objs.push({ x: x + a, y, key: a ? 'none' : mark.key, scale: a ? 1 : 6, block: true, keep: true, landmark: mark.id, name: mark.name });
    }

    yield;
    // ---- 13. last look: bushes and trees may not close off a place that was open
    const heavy = new Uint8Array(N); for (const o of m.objs) if (o.block && !inCity(o.x, o.y)) heavy[at(o.x, o.y)] = Math.max(heavy[at(o.x, o.y)], o.keep || o.act ? 2 : 1);
    const openEnd = i => !(wall[T[i]] || m.bmask[i] || heavy[i]), gone = new Set();
    const last = flood(w, h, starts, openEnd);
    for (let n = 0; n < points.length; n += 2) {
      const x = points[n], y = points[n + 1]; if (!touch(was, x, y) || touch(last, x, y)) continue;
      const s = at(x, y), p = find(s, i => last[i] >= 0, i => m.bmask[i] || heavy[i] === 2 || T[i] === K.WATER ? Infinity : seal[i] ? 300 : T[i] === K.CLIFF ? 8 : heavy[i] ? 3 : 1); if (!p) continue;
      for (const i of p) { if (i === s) continue; if (heavy[i] === 1) { heavy[i] = 0; gone.add(i); } if (wall[T[i]]) { T[i] = K.GROUND; H[i] = 0; } }
      flood(w, h, p.filter(openEnd), openEnd, Infinity, last);
    }
    if (gone.size) m.objs = m.objs.filter(o => !gone.has(at(o.x, o.y)) || o.keep || o.act);

    // rock steps up from its foot; open ground is level
    for (let i = 0; i < N; i++) if (m.tileArea[i] !== CITY && T[i] !== K.CLIFF) H[i] = 0;
    const foot = []; for (let i = 0; i < N; i++) if (T[i] !== K.CLIFF && (T[i + 1] === K.CLIFF || T[i - 1] === K.CLIFF || T[i + w] === K.CLIFF || T[i - w] === K.CLIFF)) foot.push(i);
    const depth = flood(w, h, foot, i => T[i] === K.CLIFF);
    for (let i = 0; i < N; i++) if (T[i] === K.CLIFF && m.tileArea[i] !== CITY) H[i] = depth[i] < 2 ? 1 : depth[i] < 4 ? 2 : depth[i] < 7 ? 3 : 4;   // wide shelves read as rock, one-tile steps as a chequerboard

    m.tileRoad = cls; m.elevation = E;
    m.lookAt = (x, y) => LOOKS[m.tileLook[at(clamp(x, 0, w - 1), clamp(y, 0, h - 1))]];
    m.geo = { courses, highRoads: spine3, missing, mended };
    return m;
  }
  /** Core grid cells (row * 5 + col) that hold an original area; the rest was open sea. */
  const AREA_CELLS = new Set([[2, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4], [2, 5], [0, 0], [4, 0], [0, 5], [4, 5]].map(([c, r]) => r * 5 + c));
  const BUSH = { frost: 'map_frost_b', abyss: 'map_abyss_c', rift: 'map_rift_b', ember: 'map_ember_c', volcanic: 'o_rubble', highlands: 'map_outskirts_c', heath: 'map_outskirts_c', crypt: 'map_abyss_a', moor: 'map_abyss_a', coast: 'map_outskirts_c' };
  const FLOWERS = { outskirts: ['t_grass', 'map_outskirts_d', 't_fern'], meadow: ['map_outskirts_d', 't_grass', 'map_outskirts_d'], grove: ['t_fern', 't_mushroom', 't_log'], marsh: ['t_reed', 't_tallgrass'], coast: ['t_grass', 't_reed'], highlands: ['t_grass', 'map_outskirts_c'], heath: ['t_grass', 't_fern'], steppe: ['t_reed', 't_grass'], ember: ['map_ember_d', 'map_ember_c'], frost: ['map_frost_e'], volcanic: ['o_rubble'], crypt: ['map_abyss_c', 'map_abyss_d'], moor: ['t_grass', 'map_abyss_c'], abyss: ['map_abyss_c', 't_mushroom'], rift: ['map_rift_d', 'map_rift_b'] };

  /** The main look of every tile: its area's look, with the border between areas bent by smooth noise. */
  function lookLayer(m, { w, h, at, inCore, CITY }) {
    const grid = LOOK_GRID.map(r => r.split(' ').map(c => L[LETTER[c]])), look = new Uint8Array(w * h), lx = field(9201, 34, w, h), ly = field(9202, 34, w, h), sx = field(9203, 8, w, h), sy = field(9207, 8, w, h), tiny = field(9208, 3, w, h), tiny2 = field(9209, 3, w, h), patch = field(9204, 22, w, h);
    const spots = LOOK_SPOTS.map(([a, b, r, n]) => ({ a, b, r, v: L[n] })), row = [], tinyA = tiny.at, tinyB = tiny2.at, sxA = sx.at, syA = sy.at, lxA = lx.at, lyA = ly.at, pA = patch.at;
    const bent = new Uint8Array(LOOKS.length).fill(255); bent[L.outskirts] = L.meadow; bent[L.grove] = L.outskirts; bent[L.meadow] = L.grove; bent[L.highlands] = L.heath; bent[L.crypt] = L.moor;
    for (let y = 0, i = 0; y < h; y++) {
      row.length = 0; for (const s of spots) if (Math.abs(y - s.b) < s.r * 1.2 + 2) row.push(s);
      for (let x = 0; x < w; x++, i++) {
        if (m.tileArea[i] === CITY) { look[i] = L.storm; continue; }
        const A = inCore(x, y) ? 44 : 64, t = tinyA[i], X = x + (lxA[i] - 0.5) * A + (sxA[i] - 0.5) * 9 + (t - 0.5) * 7, Y = y + (lyA[i] - 0.5) * A + (syA[i] - 0.5) * 9 + (tinyB[i] - 0.5) * 7;
        const gy = Math.floor(Y / CELL), gx = Math.floor(X / CELL); let v = grid[gy < 0 ? 0 : gy >= ROWS ? ROWS - 1 : gy][gx < 0 ? 0 : gx >= COLS ? COLS - 1 : gx];
        if (v === L.storm) v = x < 220 ? L.ember : x >= 275 ? L.frost : y < 165 ? L.rift : L.outskirts;
        for (let k = 0; k < row.length; k++) { const s = row[k], dx = x - s.a, dy = y - s.b, reach = s.r * 1.2 + 2; if (dx < reach && dx > -reach && Math.sqrt(dx * dx + dy * dy) < s.r * (0.8 + sxA[i] * 0.4) + (t - 0.5) * 4) v = s.v; }
        if (v === L.abyss && y < 327 + sxA[i] * 6) v = L.outskirts;
        if (pA[i] + (tinyB[i] - 0.5) * 0.12 > 0.72 && bent[v] !== 255) v = bent[v];
        look[i] = v;
      }
    }
    return look;
  }
  /** In-between ground on each hard change, sand along the shore, green beside desert rivers, and no scraps. */
  function blendLooks(m, look, { w, h, at, K, T, river, CITY }) {
    const N = w * h, j7 = field(9205, 7, w, h).at, j2 = field(9206, 3, w, h).at, city = i => m.tileArea[i] === CITY && look[i] === L.storm;
    const start = new Int32Array(N), flag = new Uint8Array(N);
    /** Steps from the tiles whose flag holds `bit`, up to `limit`; 0 inside, -1 beyond. */
    const ring = (bit, limit) => {
      const d = new Int8Array(N); let tail = 0;
      for (let i = 0; i < N; i++) if (!(flag[i] & bit)) d[i] = -1;
      for (let i = w; i < N - w; i++) if (d[i] === 0 && (d[i - 1] < 0 || d[i + 1] < 0 || d[i - w] < 0 || d[i + w] < 0)) start[tail++] = i;   // the rim is open sea, nothing starts there
      for (let head = 0; head < tail; head++) {
        const i = start[head], v = d[i] + 1; if (v > limit) break; if (i < w || i >= N - w) continue;
        if (d[i - 1] < 0) { d[i - 1] = v; start[tail++] = i - 1; }
        if (d[i + 1] < 0) { d[i + 1] = v; start[tail++] = i + 1; }
        if (d[i - w] < 0) { d[i - w] = v; start[tail++] = i - w; }
        if (d[i + w] < 0) { d[i + w] = v; start[tail++] = i + w; }
      }
      return d;
    };
    const warm = new Uint8Array(LOOKS.length); for (const n of ['outskirts', 'meadow', 'grove', 'marsh', 'coast', 'steppe']) warm[L[n]] = 1;
    const base = look.slice();
    for (let i = 0; i < N; i++) { const b = base[i]; flag[i] = (b === L.frost ? 1 : b === L.ember ? 2 : b === L.abyss ? 4 : b === L.volcanic ? 8 : 0) | (T[i] !== K.WATER ? 0 : river[i] ? 32 : 16); }
    const fr = ring(1, 12), em = ring(2, 11), ab = ring(4, 9), vo = ring(8, 8), sea = ring(16, 6), fresh = ring(32, 5);
    const within = (d, i, reach) => d[i] >= 0 && d[i] <= reach;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = at(x, y), b = base[i], n = j7[i] * 0.5 + j2[i] * 0.5; if (T[i] === K.WATER || city(i)) continue;
      let v = b;
      if (b === L.ember && within(fr, i, 6 + n * 6)) v = L.heath;
      else if (warm[b] && within(fr, i, 4 + n * 8)) v = L.heath;
      else if (b === L.abyss && within(fr, i, 3 + n * 5)) v = L.moor;
      else if (b === L.volcanic && within(fr, i, 3 + n * 6)) v = L.highlands;
      else if (warm[b] && b !== L.steppe && within(em, i, 3 + n * 8)) v = L.steppe;
      else if ((b === L.highlands || b === L.heath) && within(em, i, 2 + n * 6)) v = L.steppe;
      else if (warm[b] && within(ab, i, 2 + n * 7)) v = L.moor;
      else if (warm[b] && within(vo, i, 2 + n * 6)) v = L.highlands;
      if (v === L.ember || v === L.volcanic) { if (fresh[i] >= 0 && fresh[i] <= 1.4 + n * 1.6) v = L.meadow; else if (fresh[i] >= 0 && fresh[i] <= 2.6 + n * 3) v = L.steppe; }
      if (sea[i] > 0 && sea[i] <= 0.7 + n * 3.4 && v !== L.frost && v !== L.abyss && v !== L.rift && v !== L.volcanic) v = L.beach;
      look[i] = v;
    }
    const sway = field(9131, 3, w, h).at, R2 = new Uint8Array(N);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) R2[i] = T[i] === K.WATER || city(i) ? 255 : look[i];
      rulers(R2, w, h, 6, (i, side, step, n) => { const e = i + step * (n - 1), from = 1 + Math.floor(sway[e] * (n - 4)), upto = Math.min(n - 1, from + 2 + Math.floor((n - from - 2) * 0.6)), left = sway[i] > 0.5; for (let k = from; k < upto; k++) { const j = i + step * k; if (left) look[j + side] = R2[j + side] = look[j]; else look[j] = R2[j] = look[j + side]; } });
    }
    // scraps under twelve tiles take the look around them
    for (let pass = 0; pass < 2; pass++) {
      let left = 0;
      groups(w, h, i => look[i], (list, c) => {
        if (list.length >= 14) return; left++;
        const count = new Uint16Array(LOOKS.length); let best = c, top = 0;
        for (const i of list) { const x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && look[j] !== c && !city(j) && ++count[look[j]] > top) { top = count[look[j]]; best = look[j]; } }
        for (const i of list) if (!city(i)) look[i] = best;
      });
      if (!left) break;
    }
    m.tileLook = look;
  }

  // ==========================================================================
  //  Edges: one answer for the 2D ground, the 3D ground and the map
  // ==========================================================================
  /** What grows over the edges of tile (x, y): a list of { look, mask } from low to high. Mask bits are the sides the
   *  neighbour ground comes in from: 1 up, 2 right, 4 down, 8 left, and corners 16 up-right, 32 down-right, 64 down-left,
   *  128 up-left when neither side next to them is set. Ground grows over roads and shores; higher looks over lower ones. */
  const SIDES = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]], CORNERS = [[1, -1, 16, 3], [1, 1, 32, 6], [-1, 1, 64, 12], [-1, -1, 128, 9]];
  function edges(m, x, y, K) {
    const t = surface(m, y * m.w + x, K), grassy = k => k === K.GROUND || k === K.TALL || k === K.FOREST;
    if (t === K.BRIDGE || t === K.PLAZA || t === K.GATE || t === K.CLIFF || t === K.VOID || t === K.BLDG) return NONE;
    const own = grassy(t) ? LOOK_RANK[LOOKS[m.tileLook[y * m.w + x]]] : t === K.ROAD ? 0 : -1;
    let found = null;
    const add = (X, Y, bit) => {
      if (X < 0 || Y < 0 || X >= m.w || Y >= m.h) return; const i = Y * m.w + X; if (!grassy(surface(m, i, K))) return;
      const look = m.tileLook[i], rank = LOOK_RANK[LOOKS[look]]; if (rank <= own) return;
      if (!found) found = []; const hit = found.find(f => f.id === look); if (hit) hit.mask |= bit; else found.push({ id: look, look: LOOKS[look], rank, mask: bit });
    };
    for (const [a, b, bit] of SIDES) add(x + a, y + b, bit);
    for (const [a, b, bit] of CORNERS) add(x + a, y + b, bit);
    if (!found) return NONE;
    for (const f of found) for (const [, , bit, sides] of CORNERS) if (f.mask & sides) f.mask &= ~bit;
    return found.filter(f => f.mask).sort((a, b) => a.rank - b.rank);
  }
  const NONE = [];
  /** The tile kind to draw: a road that crosses wild ground is walked as ground but looks like road. */
  const surface = (m, i, K) => m.tileRoad && m.tileRoad[i] && m.tiles[i] === K.GROUND ? K.ROAD : m.tiles[i];

  /** A curve through a tile path: every `step` tiles, averaged with its neighbours. */
  function smoothLine(path, w, step = 5) {
    const pts = []; for (let n = 0; n < path.length; n += step) pts.push(path[n]); if (path.length) pts.push(path[path.length - 1]);
    const at = pts.map(i => [i % w + 0.5, Math.floor(i / w) + 0.5]);
    return at.map((p, n) => n && n < at.length - 1 ? [(at[n - 1][0] + p[0] * 2 + at[n + 1][0]) / 4, (at[n - 1][1] + p[1] * 2 + at[n + 1][1]) / 4] : p);
  }
  /** Everything the World map needs besides the tile arrays: names with their wished places, courses and landmarks.
   *  Godot: a Resource read by the map scene. */
  function mapModel(m) {
    if (m.mapModel) return m.mapModel;
    const water = [...BAYS, ...LAKES, ...RIVERS].filter(b => b.name).map(b => ({ name: b.name, x: b.at[0], y: b.at[1], kind: b.w ? 'river' : 'water' }));
    return m.mapModel = {
      labels: /^five:/.test(m.id || '') ? [] : [...LANDS.map(l => ({ name: l.name, x: l.at[0], y: l.at[1], kind: l.big ? 'land' : 'district', looks: l.looks })), ...water], // those names are the first map's own: a world behind an arch has only its places
      rivers: m.geo.courses.map(c => ({ id: c.id, line: smoothLine(c.path, m.w) })),
      highRoads: m.geo.highRoads.map(r => ({ towns: r.towns, line: smoothLine(r.path, m.w, 4) })),
      landmarks: m.landmarks,
    };
  }

  root.AVWorldGeography = { LOOKS, LOOK_RANK, LANDMARKS, ROADS, RIDGES, RIVERS, BAYS, LAKES, CELL, CORE, shape, edges, surface, mapModel, flood, groups, noise, speck };
})(typeof window !== 'undefined' ? window : globalThis);
