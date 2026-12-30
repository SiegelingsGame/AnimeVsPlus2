/* Town layouts: one drawn grid per town, 32 wide with the gate at x 15 and 16 in its last row, with its buildings, props, paving and where people stand.
 * Pure data, read by town() in js/world.js. Willowmere (town 0) keeps the layout in js/world.js, because the
 * tutorial, the Universe Rift and its quest sites are placed on it.
 *
 * Grid letters: T border tree, '.' open ground, '#' paving, '-' second surface (ice, asphalt, mosaic),
 * '=' boardwalk, '~' water, 'h' the layout's `hedge` prop. Doors face south; the path from a door to the nearest paving is painted by town().
 * Props: [x, y, sprite key, scale, blocks, examine id, extra fields]. `examine` ids look up js/town_life.js.
 * Godot: each grid is a TileMap layer, `buildings` and `props` are scene instances on it. */
(function (root) {
  'use strict';

  const layouts = {
    // A ring of shaded stalls round one well, clay houses with roofs people live on, and a yard for the caravans inside the gate.
    // Built like Willowmere: streets and alleys at least two tiles wide with nothing standing in them (tools/test_willowmere.js checks).
    1: {
      paving: {
        plaza: { pattern: 'brick', colors: ['#e0a870', '#d49a60', '#e9b780', '#c98d54'], mortar: '#a9723f' },
        road: { pattern: 'mosaic', colors: ['#2f8f98', '#f4e2bd', '#e0a24c', '#5fb8ba'], mortar: '#c9a877' },
      },
      hedge: 'ss_scrub', surround: 'dunes', waterBiome: 'outskirts', openSouth: 5, fences: [], // 'h' in the grid: low scrub, so the last street can be seen from the south
      grid: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T..............................T',
        'T.......~~~~...................T',
        'T.......~~~~...................T',
        'T..............................T',
        'T..............................T',
        'T##############################T',
        'T##############################T',
        'T##############################T',
        'T.....###.############.###.....T',
        'T.....####...######...####.....T',
        'T.....####...######...####.....T',
        'T#############----#############T',
        'T############------############T',
        'T############------############T',
        'T.......######----######.......T',
        'T........#...######...#........T',
        'T........#...######...#........T',
        'T.........############.........T',
        'T..........##########..........T',
        'T##############################T',
        'T##############################T',
        'T##############################T',
        'T.............####.............T',
        'T.............####.............T',
        'T.............####.............T',
        'Thhhhhhhhhhhhhh##hhhhhhhhhhhhhhT',
      ],
      buildings: [
        { type: 'inn', x: 1, y: 2, w: 7, d: 5, theme: 'sunInn' },
        { type: 'item', x: 12, y: 2, w: 8, d: 5, theme: 'sunShop' },
        { type: 'arcana', x: 24, y: 2, w: 7, d: 5, theme: 'sunArcana' },
        { type: 'dojo', x: 1, y: 16, w: 6, d: 5, theme: 'sunDojo' },
        { type: 'guild', x: 25, y: 16, w: 6, d: 5, theme: 'sunGuild' },
        { type: 'house', house: 0, name: 'Yusra’s House', x: 1, y: 10, w: 5, d: 3, theme: 'sunYusra' },
        { type: 'house', house: 1, name: 'Bashir’s House', x: 26, y: 10, w: 5, d: 3, theme: 'sunBashir' },
      ],
      landmark: { key: 'tp_well', name: 'The First Well', x: 15, y: 14, dx: 0.5, scale: 3, blocks: [[15, 14], [16, 14]], examine: 'landmark' },
      waystone: { x: 8, y: 20, arrive: [8, 21] },
      props: [
        // the four islands of the market ring: a stall each, and what its keeper sells
        [10, 11, 'ss_palms', 1, 1], [11, 11, 'ss_sacks', 1, 1], [12, 11, 'ss_jars', 1, 1], [10, 12, 't_torch', 1.2, 1], [11, 12, 'ss_stall_dates', 1, 1, 'stall'], [12, 12, 'ss_sacks', 1, 1],
        [21, 11, 'ss_palms', 1, 1], [20, 11, 'ss_rugs', 1, 1], [19, 11, 'ss_jars', 1, 1], [21, 12, 't_torch', 1.2, 1], [20, 12, 'ss_stall_cloth', 1, 1, 'stall2'], [19, 12, 'ss_rugs', 1, 1],
        [10, 17, 'ss_palm', 1, 1], [11, 17, 'ss_jars', 1, 1], [12, 17, 'ss_jars', 1, 1], [10, 18, 't_torch', 1.2, 1], [11, 18, 'ss_stall_pots', 1, 1, 'stall'], [12, 18, 'ss_shelf', 1, 1],
        [21, 17, 'ss_palm', 1, 1], [20, 17, 'ss_sacks', 1, 1], [19, 17, 'ss_sacks', 1, 1], [21, 18, 't_torch', 1.2, 1], [20, 18, 'ss_stall_spice', 1, 1, 'stall2'], [19, 18, 'ss_jars', 1, 1],
        // the oasis garden between the inn and the shop
        [8, 2, 'ss_palms', 1, 1], [9, 2, 'ss_reeds', 1, 1], [10, 2, 'ss_reeds', 1, 1], [11, 2, 'ss_palm', 1, 1], [8, 5, 'ss_reeds', 1, 1], [9, 5, 'ss_scrub', 1, 1], [10, 5, 'ss_rock', 1, 1], [11, 5, 'ss_reeds', 1, 1],
        // Ilya's kiln yard between the shop and the Arcana
        [20, 2, 'ss_scrub', 1, 1], [21, 2, 'ss_palm', 1, 1], [22, 2, 'ss_scrub', 1, 1], [23, 2, 'ss_scrub', 1, 1], [20, 3, 'ss_rock', 1, 1], [21, 3, 'ss_scrub', 1, 1], [22, 3, 'ss_rock', 1, 1], [23, 3, 'ss_scrub', 1, 1],
        [20, 4, 'none', 1, 1], [21, 4, 'none', 1, 1], [22, 4, 'none', 1, 1], [23, 4, 'none', 1, 1], [20, 5, 'ss_shelf', 1, 1], [21, 5, 'ss_kiln', 1, 1, 'kiln', { dx: 0.5 }], [22, 5, 'none', 1, 1, 'kiln'], [23, 5, 'ss_jars', 1, 1],
        // against the walls: planters under the windows, Yusra's bench, Bashir's bells, the dojo's yard, the guild's board
        [7, 16, 'ss_cactus', 1, 1], [7, 17, 'wm_dummy', 1, 1], [7, 18, 'wm_dummy', 1, 1], [7, 19, 'wm_rack', 1, 1], [7, 20, 'ss_scrub', 1, 1],
        [24, 16, 'ss_cactus', 1, 1], [24, 17, 'ss_bench', 1, 1], [24, 18, 'ss_scrub', 1, 1], [24, 19, 'ss_board', 1, 1, 'board'], [24, 20, 'ss_planter', 1, 1],
        // the caravan yard: tents, camels and their trough along the scrub
        [1, 26, 'ss_scrub', 1, 1], [2, 26, 'none', 1, 1], [3, 26, 'ss_tent', 1, 1], [4, 26, 'none', 1, 1], [5, 26, 'ss_jars', 1, 1], [6, 26, 'none', 1, 1], [7, 26, 'ss_camel', 1, 1, 'camels'], [8, 26, 'none', 1, 1],
        [9, 26, 'ss_trough', 1, 1], [10, 26, 'none', 1, 1], [11, 26, 'ss_camel_pale', 1, 1, 'camels'], [12, 26, 'ss_palm', 1, 1], [13, 26, 't_signpost', 1.2, 1, 'signpost'],
        [18, 26, 't_mailbox', 1, 1, 'mailbox'], [19, 26, 'ss_palms', 1, 1], [20, 26, 'none', 1, 1], [21, 26, 'ss_cart', 1, 1], [22, 26, 'ss_sacks', 1, 1], [23, 26, 'none', 1, 1], [24, 26, 'ss_cloths', 1, 1, 'cloths'], [25, 26, 'none', 1, 1],
        [26, 26, 'ss_bells', 1, 1, 'bells'], [27, 26, 'none', 1, 1], [28, 26, 'ss_tent', 1, 1], [29, 26, 'none', 1, 1], [30, 26, 'ss_scrub', 1, 1],
        [13, 25, 't_lamp', 1, 1], [18, 25, 't_lamp', 1, 1], [15, 25, 'wm_bunting_5', 1, 0, null, { dx: 0.5 }],
      ],
      people: [[14, 16], [21, 7], [19, 25], [18, 14], [6, 8]],
      animals: [[24, 24], [8, 14]],
      scatter: [['ss_tuft', 1, 0], ['ss_flowers', 1, 0]], density: 0.3,
    },

    // A huddle of longhouses round one hearth, with the lake frozen beside it.
    2: {
      paving: {
        plaza: { pattern: 'plank', colors: ['#a07c58', '#987350', '#a9855f', '#8f6b49'], mortar: '#6d5138' },
        road: { pattern: 'ice', colors: ['#a9d9ee', '#97cbe4', '#c2e8f6', '#e6f8ff'], mortar: '#6fa9c8' },
      },
      hedge: 'rh_drift', surround: 'drifts', openSouth: 5, fences: [], // the swept boardwalks are the streets; '-' is the lake, frozen and safe to walk
      grid: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T..............................T',
        'T..............................T',
        'T..............................T',
        'T..............................T',
        'T..............................T',
        'T##############################T',
        'T##############################T',
        'T##############################T',
        'T.......##...######....------..T',
        'T.......##...######...---------T',
        'T.......#############----------T',
        'T.......#############----------T',
        'T#########...######..----------T',
        'T#########...######..---------.T',
        'T##############################T',
        'T##############################T',
        'T............######............T',
        'T............######............T',
        'T............######............T',
        'T............######............T',
        'T##############################T',
        'T##############################T',
        'T##############################T',
        'T.............####.............T',
        'T.............####.............T',
        'Thhhhhhhhhhhhhh##hhhhhhhhhhhhhhT',
      ],
      buildings: [
        { type: 'inn', x: 1, y: 2, w: 8, d: 5, theme: 'rimeInn' },
        { type: 'item', x: 11, y: 2, w: 7, d: 5, theme: 'rimeShop' },
        { type: 'arcana', x: 20, y: 2, w: 7, d: 5, theme: 'rimeArcana' },
        { type: 'dojo', x: 1, y: 18, w: 7, d: 4, theme: 'rimeDojo' },
        { type: 'guild', x: 20, y: 18, w: 6, d: 4, theme: 'rimeGuild' },
        { type: 'house', house: 0, name: 'Oda’s House', x: 1, y: 11, w: 5, d: 3, theme: 'rimeOda' },
        { type: 'house', house: 1, name: 'Per’s Boat House', x: 27, y: 19, w: 4, d: 3, theme: 'rimePer' },
      ],
      landmark: { key: 'tp_hearth', name: 'Town Hearth', x: 15, y: 13, dx: 0.5, scale: 3, blocks: [[15, 13], [16, 13]], light: '#ff9a3a', examine: 'landmark' },
      waystone: { x: 12, y: 21, arrive: [13, 21] },
      props: [
        // round the hearth: two islands with stalls and log seats, and Tove's corner by the ice
        [10, 10, 'rh_pine', 1, 1], [11, 10, 'rh_barrels', 1, 1], [12, 10, 'rh_logs', 1, 1], [10, 11, 'rh_icelamp', 1, 1], [11, 11, 'rh_stall_wool', 1, 1, 'stall'], [12, 11, 'none', 1, 1],
        [10, 14, 'rh_pine', 1, 1], [11, 14, 'rh_barrels', 1, 1], [12, 14, 'rh_bench', 1, 1], [10, 15, 'rh_icelamp', 1, 1], [11, 15, 'rh_stall_broth', 1, 1, 'broth'], [12, 15, 'none', 1, 1],
        [19, 10, 'rh_barrels', 1, 1], [20, 10, 'rh_rack', 1, 1, 'stall2'], [21, 10, 'none', 1, 1], [22, 10, 'rh_rock', 1, 1], [19, 11, 'none', 1, 1], [20, 11, 'rh_stall_fish', 1, 1, 'fish'], [21, 11, 'none', 1, 1],
        [19, 14, 'rh_bench', 1, 1], [20, 14, 'rh_rock', 1, 1], [19, 15, 'rh_icelamp', 1, 1], [20, 15, 'rh_drift', 1, 1],
        // the lake: Brynja's lamp, the ice holes and a boat waiting for spring
        [26, 10, 'rh_lamp', 1, 1, 'lamp'], [29, 10, 'rh_pine', 1, 1], [30, 10, 'rh_rock', 1, 1], [30, 11, 'rh_drift', 1, 1], [30, 12, 'rh_icehole', 1, 1], [30, 13, 'none', 1, 1], [30, 14, 'rh_boat', 1, 1], [30, 15, 'rh_rock', 1, 1],
        // between the big houses: firs, firewood and cut ice
        [9, 2, 'rh_pines', 1, 1], [10, 2, 'rh_pine', 1, 1], [9, 3, 'rh_drift', 1, 1], [10, 3, 'rh_pine', 1, 1], [9, 4, 'rh_pine', 1, 1], [10, 4, 'rh_drift', 1, 1], [9, 5, 'none', 1, 1], [10, 5, 'none', 1, 1], [9, 6, 'rh_logs', 1, 1], [10, 6, 'rh_logs', 1, 1],
        [18, 2, 'rh_pine', 1, 1], [19, 2, 'rh_pines', 1, 1], [18, 3, 'rh_drift', 1, 1], [19, 3, 'rh_drift', 1, 1], [18, 4, 'rh_pine', 1, 1], [19, 4, 'none', 1, 1], [18, 5, 'none', 1, 1], [19, 5, 'none', 1, 1], [18, 6, 'rh_skis', 1, 1], [19, 6, 'rh_barrels', 1, 1],
        [27, 2, 'rh_pines', 1, 1], [28, 2, 'rh_pine', 1, 1], [29, 2, 'rh_pines', 1, 1], [30, 2, 'rh_pine', 1, 1], [27, 3, 'rh_drift', 1, 1], [28, 3, 'rh_pines', 1, 1], [29, 3, 'rh_drift', 1, 1], [30, 3, 'rh_pines', 1, 1],
        [27, 4, 'none', 1, 1], [28, 4, 'none', 1, 1], [29, 4, 'rh_pine', 1, 1], [30, 4, 'rh_drift', 1, 1], [27, 5, 'none', 1, 1], [28, 5, 'none', 1, 1], [29, 5, 'none', 1, 1], [30, 5, 'none', 1, 1], [27, 6, 'rh_blocks', 1, 1, 'blocks'], [28, 6, 'none', 1, 1], [29, 6, 'rh_icefish', 1, 1, 'icefish'], [30, 6, 'rh_rock', 1, 1],
        // Oda's yard: runners on the bending bench, and the red sled
        [6, 10, 'rh_pine', 1, 1], [7, 10, 'rh_drift', 1, 1], [6, 11, 'none', 1, 1], [7, 11, 'rh_logs', 1, 1], [6, 12, 'rh_bend', 1, 1, null, { dx: 0.4 }], [7, 12, 'none', 1, 1], [6, 13, 'rh_sled', 1, 1, 'sled', { dx: 0.4 }], [7, 13, 'none', 1, 1, 'sled'],
        // the dojo's practice yard, Liv's snow fort and snowman, the board by the guild, Per's nets
        [8, 18, 'rh_pine', 1, 1], [9, 18, 'rh_drift', 1, 1], [8, 19, 'wm_dummy', 1, 1], [8, 20, 'wm_dummy', 1, 1], [8, 21, 'wm_rack', 1, 1], [10, 18, 'none', 1, 1], [11, 18, 'rh_fort', 1, 1], [12, 18, 'none', 1, 1], [9, 19, 'rh_snowman', 1, 1, 'snowman'],
        [19, 18, 'rh_pine', 1, 1], [19, 19, 'rh_drift', 1, 1], [19, 20, 'none', 1, 1], [19, 21, 'rh_board', 1, 1, 'board'], [26, 18, 'rh_drift', 1, 1], [26, 19, 'rh_pine', 1, 1], [26, 20, 'none', 1, 1], [26, 21, 'rh_barrels', 1, 1],
        // along the drifts by the gate: the goat, the trail cords and firs
        [1, 26, 'rh_pine', 1, 1], [2, 26, 'none', 1, 1], [3, 26, 'rh_goat', 1, 1, 'goat'], [4, 26, 'none', 1, 1], [5, 26, 'rh_logs', 1, 1], [6, 26, 'rh_drift', 1, 1], [7, 26, 'none', 1, 1], [8, 26, 'rh_cords', 1, 1, 'cords'], [9, 26, 'none', 1, 1], [10, 26, 'rh_pine', 1, 1], [11, 26, 'rh_rock', 1, 1], [12, 26, 't_signpost', 1.2, 1, 'signpost'], [13, 26, 'rh_drift', 1, 1],
        [18, 26, 't_mailbox', 1, 1, 'mailbox'], [19, 26, 'none', 1, 1], [20, 26, 'rh_drift', 1, 1], [21, 26, 'rh_pine', 1, 1], [22, 26, 'none', 1, 1], [23, 26, 'rh_skis', 1, 1], [24, 26, 'rh_drift', 1, 1], [25, 26, 'none', 1, 1], [26, 26, 'rh_boat', 1, 1], [27, 26, 'none', 1, 1], [28, 26, 'rh_rack', 1, 1, 'stall2'], [29, 26, 'none', 1, 1], [30, 26, 'rh_pine', 1, 1],
        [13, 25, 't_lamp', 1, 1], [18, 25, 't_lamp', 1, 1], [15, 25, 'wm_bunting_5', 1, 0, null, { dx: 0.5 }],
      ],
      people: [[22, 16], [13, 12], [19, 24], [11, 20], [6, 15]],
      animals: [[25, 23], [9, 23], [4, 16]],
      scatter: [['rh_tuft', 1, 0], ['rh_berries', 1, 0]], density: 0.3,
    },

    // A harbor city after dark: lit streets round what is left of the old canal, a night market, and the long quay under the blue crane.
    // Built like Willowmere: streets and alleys at least two tiles wide with nothing standing in them (tools/test_willowmere.js checks).
    3: {
      paving: {
        plaza: { pattern: 'panel', colors: ['#77788f', '#6d6e86', '#83849b', '#64657d'], mortar: '#45465f' },
        road: { pattern: 'asphalt', colors: ['#4b4f6e', '#444865', '#54587a', '#5feaff'], mortar: '#33364f' },
        bridge: { pattern: 'plank', colors: ['#8d6a53', '#7e5c47', '#9c785f', '#6f5040'], mortar: '#3c2b21' },
      },
      hedge: 'nh_rail', surround: 'skyline', openSouth: 5, fences: [], // 'h' in the grid: a low rail, so the last street can be seen from the south
      grid: [
        'TTTTTTTTTTTTTTTTTTTT~~~~~~~~~~~~',
        'TTTTTTTTTTTTTTTTTTTT~~~~~~~~~~~~',
        'T...................=====~~~~~~~',
        'T...................=====~~~~~~~',
        'T...................=====~~~~~~~',
        'T...................=====~~~~~~~',
        'T...................=====~~~~~~~',
        'T###################=====~~~~~~~',
        'T###################=====~~~~~~~',
        'T###################=========~~~',
        'T.....###...###...##=========~~~',
        'T.....###...###...##=========~~~',
        'T.....--------------=====~~~~~~~',
        'T-------------------=====~~~~~~~',
        'T########.~~~~====..=====~~~~~~~',
        'T########~~~~~====~~=====~~~~~~~',
        'T-------------------=====~~~~~~~',
        'T-------------------=====~~~~~~~',
        'T.............####.......=====~~',
        'T.............####.......=====~~',
        'T.............####.......=====~~',
        'T.............####.......#####~~',
        'T#######################======~~',
        'T#######################======~~',
        'T#######################======~~',
        'T.............####......~~~~~~~~',
        'T.............####......~~~~~~~~',
        'Thhhhhhhhhhhhhh##hhhhhhh~~~~~~~~',
      ],
      buildings: [
        { type: 'inn', x: 1, y: 2, w: 6, d: 5, theme: 'harborInn' },
        { type: 'item', x: 8, y: 2, w: 6, d: 5, theme: 'harborShop' },
        { type: 'arcana', x: 15, y: 2, w: 5, d: 5, theme: 'harborArcana' },
        { type: 'club', x: 1, y: 18, w: 6, d: 4, theme: 'harborClub' },
        { type: 'dojo', x: 9, y: 18, w: 5, d: 4, theme: 'harborDojo' },
        { type: 'guild', x: 19, y: 18, w: 5, d: 4, theme: 'harborGuild' },
        { type: 'house', house: 1, name: 'Sook’s Radios', x: 1, y: 10, w: 4, d: 3, theme: 'harborSook' },
        { type: 'house', house: 0, name: 'Imani’s Float', x: 25, y: 18, w: 5, d: 3, theme: 'harborImani' },
      ],
      landmark: { key: 'tp_crane', name: 'Harbor Crane', x: 21, y: 6, dx: 0.5, scale: 4.5, blocks: [[21, 6], [22, 6]], light: '#4fd8ff', examine: 'landmark' },
      waystone: { x: 18, y: 21, arrive: [17, 21] },
      props: [
        // the night market: two islands of stalls in the light of their own signs
        [5, 10, 'none', 1, 1], [5, 11, 'nh_bins', 1, 1], [5, 12, 'nh_radios', 1, 1, 'radios', { dx: 0.1 }],
        [9, 10, 'nh_sign', 1, 1], [10, 10, 'none', 1, 1], [11, 10, 'nh_table', 1, 1], [9, 11, 'none', 1, 1], [10, 11, 'nh_noodle', 1, 1, 'noodle'], [11, 11, 'none', 1, 1],
        [15, 10, 'nh_vending', 1, 1, 'vending'], [16, 10, 'none', 1, 1], [17, 10, 'nh_planter', 1, 1], [15, 11, 'none', 1, 1], [16, 11, 'nh_stall_cable', 1, 1, 'stall'], [17, 11, 'none', 1, 1],
        // behind the crane: the freight that waits for a ship
        [20, 2, 'nh_stack', 1, 1, null, { dx: 0.5 }], [21, 2, 'none', 1, 1], [22, 2, 'nh_stack2', 1, 1, null, { dx: 0.5 }], [23, 2, 'none', 1, 1], [24, 2, 'nh_drums', 1, 1], [20, 3, 'none', 1, 1], [21, 3, 'none', 1, 1], [22, 3, 'none', 1, 1], [23, 3, 'none', 1, 1], [24, 3, 'none', 1, 1],
        [20, 4, 'nh_container', 1, 1, null, { dx: 0.5 }], [21, 4, 'none', 1, 1], [22, 4, 'none', 1, 1], [23, 4, 'nh_stack', 1, 1, null, { dx: 0.5 }], [24, 4, 'none', 1, 1], [20, 5, 'none', 1, 1], [21, 5, 'none', 1, 1], [22, 5, 'none', 1, 1], [23, 5, 'none', 1, 1], [24, 5, 'none', 1, 1],
        [20, 6, 'nh_crates', 1, 1], [23, 6, 'nh_drums', 1, 1], [24, 6, 'nh_bollard', 1, 1],
        // alleys between the big houses
        [7, 2, 'none', 1, 1], [7, 3, 'none', 1, 1], [7, 4, 'nh_coolers', 1, 1], [7, 5, 'none', 1, 1], [7, 6, 'nh_bins', 1, 1], [14, 2, 'none', 1, 1], [14, 3, 'none', 1, 1], [14, 4, 'nh_coolers', 1, 1], [14, 5, 'none', 1, 1], [14, 6, 'nh_scooter', 1, 1],
        [8, 18, 'none', 1, 1], [8, 19, 'nh_coolers', 1, 1], [8, 20, 'none', 1, 1], [8, 21, 'none', 1, 1, 'speaker'], [7, 18, 'none', 1, 1], [7, 19, 'none', 1, 1], [7, 20, 'none', 1, 1], [7, 21, 'nh_speaker', 1, 1, 'speaker', { dx: 0.5 }],
        [18, 18, 'nh_planter', 1, 1], [18, 19, 'none', 1, 1], [18, 20, 'nh_crates', 1, 1], [24, 18, 'none', 1, 1], [24, 19, 'nh_coolers', 1, 1], [24, 20, 'none', 1, 1], [24, 21, 'nh_salvage', 1, 1, 'salvage'],
        // on the water: trawlers and skiffs at their moorings, buoys, and the lamps at the pier's end
        [27, 8, 'nh_trawler', 1, 1, 'trawler'], [27, 14, 'nh_boat', 1, 1], [30, 15, 'nh_buoy', 1, 1], [30, 7, 'nh_buoy', 1, 1], [30, 23, 'nh_boat', 1, 1], [27, 26, 'nh_boat', 1, 1], [11, 15, 'nh_buoy', 1, 1],
        [18, 14, 'nh_winch', 1, 1, 'winch', { dx: 0.5 }], [19, 14, 'none', 1, 1], [9, 14, 'nh_step', 1, 1, 'step'],
        // inside the rail by the gate: the shift board, nets, and one more hot supper before the road
        [1, 26, 'nh_planter', 1, 1], [2, 26, 'none', 1, 1], [3, 26, 'nh_stall_records', 1, 1, 'records'], [4, 26, 'none', 1, 1], [5, 26, 'nh_bench', 1, 1], [6, 26, 'none', 1, 1], [7, 26, 'nh_scooter', 1, 1], [8, 26, 'nh_scooter', 1, 1], [9, 26, 'none', 1, 1], [10, 26, 'nh_sign_fish', 1, 1], [11, 26, 'none', 1, 1], [12, 26, 't_signpost', 1.2, 1, 'signpost'], [13, 26, 'nh_planter', 1, 1],
        [18, 26, 't_mailbox', 1, 1, 'mailbox'], [19, 26, 'nh_board', 1, 1, 'board'], [20, 26, 'none', 1, 1], [21, 26, 'nh_stall_fish', 1, 1, 'fish'], [22, 26, 'none', 1, 1], [23, 26, 'nh_nets', 1, 1],
        [13, 25, 'map_storm_a', 1.5, 1], [18, 25, 'map_storm_a', 1.5, 1],
        [15, 25, 'nh_wire_5', 1, 0, null, { dx: 0.5 }], [15, 13, 'nh_wire_5', 1, 0, null, { dx: 0.5 }],
        // rain that never quite dries
        [4, 8, 'nh_puddle', 1, 0], [12, 9, 'nh_puddle', 1, 0], [3, 16, 'nh_puddle', 1, 0], [16, 19, 'nh_puddle', 1, 0], [11, 23, 'nh_puddle', 1, 0], [21, 23, 'nh_puddle', 1, 0], [7, 11, 'nh_puddle', 1, 0],
      ],
      people: [[23, 13], [17, 12], [13, 23], [8, 13], [6, 23]],
      animals: [[12, 17], [27, 23]],
      scatter: [], density: 0,
    },

    // A town that lives beside its dead: a crooked lane from the gate, between two gardens of stones, up to the bell.
    // Built like Willowmere: streets and alleys at least two tiles wide with nothing standing in them (tools/test_willowmere.js checks).
    4: {
      paving: {
        plaza: { pattern: 'flag', colors: ['#8d8a9a', '#827f90', '#9896a4', '#7f8c86'], mortar: '#575363' },
        road: { pattern: 'flag', colors: ['#b3aca9', '#a7a09f', '#beb7b2', '#a0a89c'], mortar: '#757077' },
      },
      hedge: 'gl_rail', surround: 'gloom', openSouth: 5, fences: [], // 'h' in the grid: iron spears on a low kerb, so the last street can be seen from the south
      grid: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T..............................T',
        'T..............................T',
        'T..............................T',
        'T......##################......T',
        'T......#########--#######......T',
        'T###############--#############T',
        'T##############--##############T',
        'T#############--###############T',
        'T#######......--##......#######T',
        'T....###......--##......##.....T',
        'T....###......#--#......##.....T',
        'T....###......##--......##.....T',
        'T###############--#############T',
        'T###############--#############T',
        'T###############--#############T',
        'T.............##--.............T',
        'T.............##--.............T',
        'T.............#--#.............T',
        'T.............--##.............T',
        'T.............--##.............T',
        'T#############--###############T',
        'T#############--###############T',
        'T##############--##############T',
        'T.............#--#.............T',
        'T.............#--#.............T',
        'Thhhhhhhhhhhhhh--hhhhhhhhhhhhhhT',
      ],
      buildings: [
        { type: 'arcana', x: 1, y: 3, w: 6, d: 4, theme: 'gloamArcana' },
        { type: 'guild', x: 25, y: 3, w: 6, d: 4, theme: 'gloamGuild' },
        { type: 'house', house: 1, name: 'Nan Tully’s Kitchen', x: 1, y: 11, w: 4, d: 3, theme: 'gloamTully' },
        { type: 'house', house: 0, name: 'Pell the Carver', x: 26, y: 11, w: 5, d: 3, theme: 'gloamPell' },
        { type: 'inn', x: 1, y: 17, w: 7, d: 5, theme: 'gloamInn' },
        { type: 'dojo', x: 9, y: 17, w: 5, d: 5, theme: 'gloamDojo' },
        { type: 'item', x: 18, y: 17, w: 6, d: 5, theme: 'gloamShop' },
      ],
      landmark: { key: 'tp_bell', name: 'Bell Tower', x: 16, y: 4, dx: 0.5, scale: 4, blocks: [[16, 4], [17, 4]], examine: 'landmark' },
      waystone: { x: 8, y: 21, arrive: [8, 22] },
      props: [
        // round the bell: the old family's crypt, two keepers with lamps, and the tree for the ribbons
        [1, 2, 'none', 1, 1], [2, 2, 'gl_bare', 1, 1], [3, 2, 'none', 1, 1], [4, 2, 'none', 1, 1], [5, 2, 'none', 1, 1], [6, 2, 'none', 1, 1], [7, 2, 'none', 1, 1], [8, 2, 'gl_bare', 1, 1], [9, 2, 'none', 1, 1], [10, 2, 'none', 1, 1],
        [11, 2, 'none', 1, 1], [12, 2, 'none', 1, 1], [13, 2, 'gl_bare', 1, 1], [14, 2, 'none', 1, 1], [15, 2, 'none', 1, 1], [16, 2, 'none', 1, 1], [17, 2, 'none', 1, 1], [18, 2, 'none', 1, 1], [19, 2, 'none', 1, 1], [20, 2, 'gl_bare', 1, 1],
        [21, 2, 'none', 1, 1], [22, 2, 'none', 1, 1], [23, 2, 'gl_bare', 1, 1], [24, 2, 'none', 1, 1], [25, 2, 'none', 1, 1], [26, 2, 'none', 1, 1], [27, 2, 'none', 1, 1], [28, 2, 'gl_bare', 1, 1], [29, 2, 'none', 1, 1], [30, 2, 'none', 1, 1],
        [7, 3, 'none', 1, 1], [8, 3, 'none', 1, 1], [9, 3, 'none', 1, 1], [10, 3, 'none', 1, 1], [11, 3, 'none', 1, 1], [12, 3, 'none', 1, 1], [13, 3, 'none', 1, 1], [14, 3, 'none', 1, 1], [15, 3, 'none', 1, 1], [16, 3, 'none', 1, 1],
        [17, 3, 'none', 1, 1], [18, 3, 'none', 1, 1], [19, 3, 'none', 1, 1], [20, 3, 'none', 1, 1], [21, 3, 'none', 1, 1], [22, 3, 'gl_ribbons', 1, 1, null, { dx: 0.5 }], [23, 3, 'none', 1, 1], [24, 3, 'none', 1, 1], [7, 4, 'gl_hedge', 1, 1], [8, 4, 'gl_hedge', 1, 1],
        [9, 4, 'gl_crypt', 1, 1, 'crypt', { dx: 1 }], [10, 4, 'none', 1, 1, 'crypt'], [11, 4, 'none', 1, 1, 'crypt'], [12, 4, 'gl_planter', 1, 1], [13, 4, 't_lantern', 1, 1], [14, 4, 'gl_statue', 1, 1], [15, 4, 'gl_hedge', 1, 1], [18, 4, 'gl_hedge', 1, 1], [19, 4, 'gl_statue', 1, 1], [20, 4, 't_lantern', 1, 1],
        [21, 4, 'gl_bench', 1, 1], [22, 4, 'gl_lamps', 1, 1, 'ribbontree'], [23, 4, 'gl_raven', 1, 1, 'raven'], [24, 4, 'gl_hedge', 1, 1],
        // the two gardens of stones, tended
        [8, 10, 'gl_grave', 1, 1], [9, 10, 'gl_grave4', 1, 1], [10, 10, 'gl_bare', 1, 1], [11, 10, 'gl_grave2', 1, 1], [12, 10, 'gl_grave', 1, 1], [13, 10, 't_lantern', 1, 1], [18, 10, 't_lantern', 1, 1], [19, 10, 'gl_grave3', 1, 1], [20, 10, 'gl_grave4', 1, 1], [21, 10, 'gl_bare', 1, 1],
        [22, 10, 'gl_grave2', 1, 1], [23, 10, 'gl_grave3', 1, 1], [8, 11, 'gl_grave3', 1, 1], [9, 11, 'gl_grave3', 1, 1], [10, 11, 'gl_grave3', 1, 1], [11, 11, 'gl_grave4', 1, 1], [12, 11, 'gl_hedge', 1, 1], [13, 11, 'gl_grave4', 1, 1], [18, 11, 'gl_grave', 1, 1], [19, 11, 'gl_grave3', 1, 1],
        [20, 11, 'gl_grave3', 1, 1], [21, 11, 'gl_grave', 1, 1], [22, 11, 'gl_grave', 1, 1], [23, 11, 'gl_grave3', 1, 1], [8, 12, 'gl_grave', 1, 1], [9, 12, 'gl_statue', 1, 1], [10, 12, 'gl_grave4', 1, 1], [11, 12, 'gl_grave2', 1, 1], [12, 12, 'gl_grave3', 1, 1], [13, 12, 'gl_grave', 1, 1],
        [18, 12, 'gl_grave4', 1, 1], [19, 12, 'gl_shrooms', 1, 1], [20, 12, 'gl_grave2', 1, 1], [21, 12, 'gl_grave3', 1, 1], [22, 12, 'gl_grave', 1, 1], [23, 12, 'gl_grave', 1, 1], [8, 13, 't_lantern', 1, 1], [9, 13, 'gl_grave2', 1, 1], [10, 13, 'gl_grave', 1, 1], [11, 13, 'gl_grave', 1, 1, 'grave'],
        [12, 13, 'gl_grave3', 1, 1], [13, 13, 't_lantern', 1, 1], [18, 13, 't_lantern', 1, 1], [19, 13, 'gl_grave', 1, 1], [20, 13, 'gl_grave3', 1, 1, 'grave'], [21, 13, 'gl_barrow', 1, 1, 'barrow'], [22, 13, 'gl_stones', 1, 1, 'stones'], [23, 13, 't_lantern', 1, 1],
        // between the houses, and the mushroom garden behind the shop
        [8, 17, 'none', 1, 1], [24, 17, 'none', 1, 1], [25, 17, 'none', 1, 1], [26, 17, 'gl_bare', 1, 1], [27, 17, 'none', 1, 1], [28, 17, 'gl_shrooms', 1, 1], [29, 17, 'gl_hedge', 1, 1], [30, 17, 'none', 1, 1], [8, 18, 'gl_wood', 1, 1], [24, 18, 'gl_wood', 1, 1],
        [25, 18, 'gl_shrooms', 1, 1], [26, 18, 'none', 1, 1], [27, 18, 'none', 1, 1], [28, 18, 'none', 1, 1], [29, 18, 'none', 1, 1], [30, 18, 'gl_bare', 1, 1], [8, 19, 'none', 1, 1], [24, 19, 'none', 1, 1], [25, 19, 'gl_barrow', 1, 1], [26, 19, 'none', 1, 1],
        [27, 19, 'gl_pumpkins', 1, 1], [28, 19, 'none', 1, 1], [29, 19, 'gl_shrooms', 1, 1], [30, 19, 'none', 1, 1], [8, 20, 'gl_hedge', 1, 1], [24, 20, 'gl_hedge', 1, 1], [25, 20, 'none', 1, 1], [26, 20, 'gl_pumpkins', 1, 1], [27, 20, 'gl_shrooms', 1, 1], [28, 20, 'none', 1, 1],
        [29, 20, 'none', 1, 1], [30, 20, 'gl_hedge', 1, 1], [24, 21, 't_lantern', 1, 1], [25, 21, 'gl_pumpkins', 1, 1, 'pumpkins'], [26, 21, 'none', 1, 1], [27, 21, 'none', 1, 1], [28, 21, 'gl_stall_shroom', 1, 1, 'stall2'], [29, 21, 'none', 1, 1], [30, 21, 'gl_planter', 1, 1],
        // inside the fence by the gate
        [13, 25, 't_lantern', 1, 1], [18, 25, 't_lantern', 1, 1], [1, 26, 'gl_hedge', 1, 1], [2, 26, 'none', 1, 1], [3, 26, 'gl_carving', 1, 1, 'carving'], [4, 26, 'none', 1, 1], [5, 26, 'gl_planter', 1, 1], [6, 26, 'gl_grave2', 1, 1], [7, 26, 'none', 1, 1], [8, 26, 'gl_stall_candle', 1, 1, 'stall'],
        [9, 26, 'none', 1, 1], [10, 26, 'gl_bench', 1, 1], [11, 26, 'gl_lamps', 1, 1], [12, 26, 't_signpost', 1.2, 1, 'signpost'], [13, 26, 'gl_hedge', 1, 1], [18, 26, 't_mailbox', 1, 1, 'mailbox'], [19, 26, 'gl_board', 1, 1, 'board'], [20, 26, 'none', 1, 1], [21, 26, 'gl_bread', 1, 1, 'bread'], [22, 26, 'none', 1, 1],
        [23, 26, 'gl_pumpkins', 1, 1], [24, 26, 'gl_planter', 1, 1], [25, 26, 'none', 1, 1], [26, 26, 'gl_grave3', 1, 1], [27, 26, 'gl_bare', 1, 1], [28, 26, 'gl_grave', 1, 1], [29, 26, 'none', 1, 1], [30, 26, 'gl_hedge', 1, 1],
        // ribbons over the lane, and leaves nobody has swept
        [15, 25, 'gl_line_5', 1, 0, null, { dx: 0.5 }], [15, 9, 'gl_line_5', 1, 0, null, { dx: 0.5 }], [9, 8, 'gl_leaves', 1, 0], [22, 9, 'gl_leaves', 1, 0], [7, 12, 'gl_leaves', 1, 0], [24, 13, 'gl_leaves', 1, 0], [5, 15, 'gl_leaves', 1, 0], [20, 15, 'gl_leaves', 1, 0], [11, 23, 'gl_leaves', 1, 0], [26, 23, 'gl_leaves', 1, 0], [17, 19, 'gl_leaves', 1, 0], [12, 6, 'gl_leaves', 1, 0],
      ],
      people: [[15, 11], [20, 6], [13, 23], [11, 8], [9, 15]],
      animals: [[21, 15]],
      scatter: [], density: 0,
    },

    // A mirrored avenue between star pools, rising to the observatory.
    5: {
      paving: {
        plaza: { pattern: 'marble', colors: ['#a9acd2', '#9c9fc8', '#babde2', '#8d90bd'], mortar: '#6f69a6' },
        road: { pattern: 'mosaic', colors: ['#34408f', '#2c377e', '#3f4da4', '#ffe08a'], mortar: '#c7a955' },
      },
      grid: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T..............................T',
        'T..............................T',
        'T..............................T',
        'T.........############.........T',
        'T...########################...T',
        'T......##################......T',
        'T......##################......T',
        'T.......################.......T',
        'T.........############.........T',
        'T.............#--#.............T',
        'T.............#--#.............T',
        'T...###########--###########...T',
        'T...###########--###########...T',
        'T........-----#--#-----........T',
        'T........-~~~-#--#-~~~-........T',
        'T........-~~~-#--#-~~~-........T',
        'T........-~~~-#--#-~~~-........T',
        'T........-----#--#-----........T',
        'T...###########--###########...T',
        'T...###########--###########...T',
        'T.............#--#.............T',
        'T.............#--#.............T',
        'T.............#--#.............T',
        'TTTTTTTTTTTTTTT##TTTTTTTTTTTTTTT',
      ],
      buildings: [
        { type: 'arcana', name: 'Observatory Arcana', x: 13, y: 3, w: 6, d: 3, theme: 'townObservatory' },
        { type: 'house', house: 0, x: 2, y: 3, w: 4, d: 3, theme: 'townSanctum' },
        { type: 'dojo', x: 26, y: 3, w: 4, d: 3, theme: 'townSanctum' },
        { type: 'inn', x: 3, y: 10, w: 6, d: 3, theme: 'townSanctum' },
        { type: 'guild', x: 23, y: 10, w: 6, d: 3, theme: 'townSanctum' },
        { type: 'item', x: 3, y: 17, w: 5, d: 3, theme: 'townSanctum' },
        { type: 'house', house: 1, x: 24, y: 17, w: 5, d: 3, theme: 'townSanctum' },
      ],
      landmark: { key: 'tp_orrery', name: 'The Orrery', x: 15, y: 9, dx: 0.5, scale: 3, blocks: [[15, 9], [16, 9]], light: '#ffe08a', examine: 'landmark' },
      waystone: { x: 13, y: 22, arrive: [14, 22] },
      props: [
        [9, 8, 'tp_clock', 1.8, 1, 'clockWest'], [22, 8, 'tp_clock', 1.8, 1, 'clockEast'],
        [13, 12, 'tp_starlamp', 1.5, 1], [18, 12, 'tp_starlamp', 1.5, 1], [13, 24, 'tp_starlamp', 1.5, 1], [9, 11, 'tp_starlamp', 1.5, 1], [22, 11, 'tp_starlamp', 1.5, 1], [8, 18, 'tp_starlamp', 1.5, 1], [23, 18, 'tp_starlamp', 1.5, 1],
        [18, 22, 't_signpost', 1.2, 1, 'signpost'], [8, 22, 't_mailbox', 1, 1, 'mailbox'], [11, 12, 'tp_stall_star', 1.5, 1, 'stall'], [20, 12, 'tp_stall_star', 1.5, 1, 'stall2'],
        [11, 17, 't_lily', 0.9, 1], [20, 17, 't_lily', 0.9, 1], [8, 15, 't_bench', 1, 1], [23, 15, 't_bench', 1, 1],
        [4, 23, 'map_rift_a', 2.2, 1], [27, 23, 'map_rift_a', 2.2, 1], [7, 24, 'map_rift_b', 1.4, 1], [24, 24, 'map_rift_b', 1.4, 1], [10, 23, 'map_rift_d', 1.1, 1], [21, 23, 'map_rift_d', 1.1, 1],
        [8, 3, 'map_rift_a', 2.2, 1], [23, 3, 'map_rift_a', 2.2, 1], [2, 8, 'map_rift_c', 1.4, 1], [29, 8, 'map_rift_c', 1.4, 1], [2, 15, 'map_rift_c', 1.4, 1], [29, 15, 'map_rift_c', 1.4, 1],
      ],
      people: [[18, 7], [18, 18], [18, 24], [20, 10], [11, 9]],
      animals: [],
      scatter: [['map_rift_c', 0.9, 1]], density: 0.015,
    },
  };
  root.AVTownLayouts = layouts;
})(typeof window !== 'undefined' ? window : globalThis);
