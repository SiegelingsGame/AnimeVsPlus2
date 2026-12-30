/* Portal campaign maps. Rectangles are inclusive grid coordinates. */
(function (root) {
  'use strict';
  const id = key => `journey:anime:${key}`;
  const campaigns = [
    { start: 'shibuya', name: 'Demon Slayer', universe: 'Demon Slayer', icon: 'cd_Tanjiro Kamado', detail: 'Shibuya · Mugen Train · Infinity Castle' },
    { start: 'britannia', name: 'Seven Deadly Sins', universe: '7ds', icon: 'lm_keep', detail: 'Britannia · Battlefields · Hell' },
    { start: 'earth', name: 'Dragon Ball Z', universe: 'Dragon Ball Z', icon: 'cd_Goku', detail: 'Earth · Paozu House · Namek · King Kai’s Planet' },
    { start: 'hueco', name: 'Hueco Mundo', universe: 'Bleach', icon: 'cd_Ichigo Kurosaki', detail: 'Bleach · White Sands · Forest of Menos · Las Noches' },
    { start: 'loguetown', name: 'One Piece', universe: 'One Piece', icon: 'cd_Monkey D. Luffy', detail: 'Loguetown · Going Merry · Wano Country · Onigashima' },
    { start: 'herohq', name: 'One Punch Man', universe: 'One Punch Man', icon: 'lm_tower', detail: 'Hero Association HQ · Ruined A-City · Alien Mothership' },
  ];
  const lights = { city: '#afddff', wood: '#ffbe8a', field: '#ffe4aa', hell: '#ff8b65', alien: '#86ffca', sky: '#ffeeb5', dunes: '#aedaff', menos: '#83ddeb', palace: '#cee0ff', sea: '#ffe2a8', wano: '#ffc98f' };
  const areas = {
    shibuya: {
      name: 'Shibuya', size: [37, 30], spawn: [13, 24], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 3, 3, 33, 26], ['ROAD', 16, 2, 20, 28], ['ROAD', 3, 15, 33, 19],
        ['ROAD', 22, 9, 31, 11], ['BRIDGE', 30, 4, 31, 24]],
      houses: [[5, 5, 8, 6, 'Station Annex', 'concrete', 34], [23, 5, 5, 4, 'Shibuya Station', 'neon', 30],
        [5, 20, 5, 4, 'Clinic', 'concrete', 24], [23, 21, 5, 4, 'Market Arcade', 'neon', 28],
        [23, 12, 5, 3, 'Rail Offices', 'concrete', 25]],
      portal: [11, 25], medic: [11, 23], guide: [16, 23, 'Rail Scout', 'cd_Tanjiro Kamado',
        'Head northeast to Shibuya Station. Board the Mugen Train from the platform.'],
      scenery: [['t_lamp', 14, 16], ['t_lamp', 22, 16], ['t_lamp', 14, 20], ['t_lamp', 29, 11],
        ['anime_neon', 16, 21], ['anime_neon', 21, 20], ['anime_neon', 25, 9], ['anime_neon', 10, 12],
        ['t_bench', 28, 10], ['t_bench', 28, 23], ['f_crate', 29, 6]],
      links: [[28, 11, 'Board the Mugen Train', 'train', 'anime_train', 'lm_tower']],
      labels: [[25, 4, 'Shibuya Station'], [17, 18, 'Station Crossing']],
    },
    train: {
      name: 'Mugen Train', roomFloor: 'wood', size: [15, 35], spawn: [7, 31], look: 'wood', biome: 'outskirts', base: 'VOID',
      floor: [['FLOOR', 3, 3, 11, 32], ['ROAD', 6, 4, 8, 32],
        ['WALL', 3, 3, 3, 32], ['WALL', 11, 3, 11, 32], ['WALL', 4, 3, 10, 3],
        ['WALL', 4, 12, 5, 12], ['WALL', 9, 12, 10, 12], ['WALL', 4, 23, 5, 23], ['WALL', 9, 23, 10, 23]],
      scenery: [
        ...[8, 10, 15, 17, 20, 26, 28].flatMap(y => [['f_chair', 5, y], ['f_chair', 9, y]]),
        ['t_lamp', 4, 6], ['t_lamp', 10, 13], ['t_lamp', 4, 24], ['t_lamp', 10, 30], ['f_crate', 5, 5]],
      guide: [5, 30, 'Train Guard', 'cd_Kyojuro Rengoku', 'Enmu is in the engine car. Clear the train before heading to the castle.'],
      links: [[7, 32, 'Return to Shibuya', 'shibuya', 'lm_portal', 'lm_portal', null, [27, 11]],
        [7, 4, 'Enter Infinity Castle', 'infinity', 'lm_portal', 'lm_portal', 'enmu']],
      fights: [{ key: 'enmu', x: 7, y: 8, card: 'Enmu', level: 3, victory: 'The way to Infinity Castle is open.' }],
      labels: [[7, 6, 'Engine'], [7, 16, 'Passenger Cars'], [7, 29, 'Rear Car']],
    },
    infinity: {
      name: 'Infinity Castle', roomFloor: 'wood', size: [37, 33], spawn: [8, 26], look: 'wood', biome: 'rift', base: 'VOID',
      floor: [['FLOOR', 4, 21, 13, 28], ['FLOOR', 15, 13, 23, 19], ['FLOOR', 25, 5, 33, 12],
        ['ROAD', 7, 23, 11, 27], ['ROAD', 17, 15, 21, 18], ['ROAD', 27, 7, 31, 11],
        ['WALL', 4, 21, 7, 21], ['WALL', 11, 21, 13, 21], ['WALL', 15, 13, 17, 13], ['WALL', 25, 5, 28, 5]],
      scenery: [['anime_screen', 5, 22], ['anime_screen', 12, 22], ['anime_screen', 16, 14],
        ['anime_screen', 20, 14], ['anime_screen', 26, 6], ['anime_screen', 32, 6],
        ['o_pillar', 5, 23], ['o_pillar', 12, 25], ['t_lamp', 5, 26], ['t_lamp', 12, 23],
        ['t_lamp', 16, 18], ['t_lamp', 22, 16], ['o_pillar', 26, 9], ['o_pillar', 32, 9], ['t_lamp', 27, 6], ['t_lamp', 31, 6]],
      links: [[8, 28, 'Return to the train', 'train', 'lm_portal', 'lm_portal', null, [7, 6]]],
      jumps: [[11, 22, 18, 17], [18, 18, 11, 23], [22, 14, 29, 10], [29, 11, 22, 15]],
      fights: [{ key: 'akaza', x: 30, y: 7, card: 'Akaza', level: 6, boss: true }],
      labels: [[8, 20, 'Arrival Hall'], [19, 12, 'Turning Hall'], [29, 4, 'Upper Chamber']],
    },
    britannia: {
      name: 'Britannia', size: [37, 30], spawn: [10, 23], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 5, 5, 19, 23], ['WATER', 22, 2, 25, 27], ['BRIDGE', 22, 16, 25, 18],
        ['ROAD', 10, 14, 21, 18], ['ROAD', 26, 16, 33, 18], ['ROAD', 9, 15, 12, 25], ['CLIFF', 28, 6, 33, 11]],
      houses: [[7, 6, 8, 5, 'Liones Keep', 'marble', 34], [5, 17, 3, 4, 'Liones Infirmary', 'timber', 22],
        [15, 19, 4, 4, 'Boar Hat Outpost', 'timber', 21]],
      portal: [8, 24], medic: [8, 22], guide: [13, 21, 'Liones Captain', 'npc_captain',
        'Cross the east bridge to the battlefields. The Demon Realm gate is guarded beyond the trenches.'],
      scenery: [['map_outskirts_a', 20, 10], ['map_outskirts_a', 19, 24], ['map_outskirts_a', 27, 13],
        ['map_outskirts_a', 28, 22], ['map_outskirts_e', 31, 23], ['sign_guild', 7, 12], ['t_lamp', 14, 14], ['lm_well', 16, 16]],
      links: [[33, 17, 'March to the Battlefields', 'battlefield', 'lm_obelisk', 'lm_tower']],
      labels: [[11, 4, 'Liones Keep'], [12, 17, 'Liones Square'], [29, 14, 'East Road']],
    },
    battlefield: {
      name: 'Britannia Battlefields', size: [39, 29], spawn: [6, 22], look: 'field', biome: 'ruins', base: 'GROUND',
      floor: [['PLAZA', 4, 19, 10, 25], ['ROAD', 5, 20, 17, 22], ['ROAD', 15, 12, 17, 22],
        ['ROAD', 17, 12, 33, 14], ['ROAD', 30, 7, 33, 14], ['CLIFF', 6, 8, 12, 14],
        ['CLIFF', 19, 6, 27, 10], ['CLIFF', 21, 17, 29, 20], ['CLIFF', 29, 21, 35, 25]],
      houses: [[6, 14, 4, 3, 'Broken Watchpost', 'gothic', 18], [25, 15, 4, 2, 'Shattered Barracks', 'gothic', 16]],
      scenery: [['lm_campfire', 8, 24], ['f_crate', 9, 22], ['o_rubble', 12, 21], ['o_rubble', 18, 17],
        ['o_rubble', 19, 14], ['o_pillar', 29, 10], ['o_pillar', 34, 10], ['t_torch', 30, 8], ['t_torch', 34, 8]],
      links: [[5, 23, 'Return to Britannia', 'britannia', 'lm_portal', 'lm_portal', null, [32, 17]],
        [32, 7, 'Cross into Hell', 'hell', 'lm_portal', 'lm_portal', 'vanguard']],
      fights: [{ key: 'vanguard', x: 25, y: 13, name: 'Demon Vanguard', cls: 'FIGHTER', element: 'DARK', level: 3,
        sprite: 'en_Grave Knight', victory: 'The gate to Hell is open.' }],
      labels: [[8, 18, 'Field Camp'], [20, 15, 'Broken Line'], [32, 5, 'Demon Gate']],
    },
    hell: {
      name: 'Hell · Demon Realm', size: [35, 29], spawn: [8, 22], look: 'hell', biome: 'volcanic', base: 'WATER',
      floor: [['GROUND', 4, 18, 11, 25], ['GROUND', 13, 12, 22, 19], ['PLAZA', 23, 5, 30, 14],
        ['BRIDGE', 10, 20, 17, 22], ['BRIDGE', 16, 17, 18, 20], ['BRIDGE', 21, 13, 25, 15],
        ['CLIFF', 4, 18, 5, 24], ['CLIFF', 15, 12, 20, 13], ['CLIFF', 26, 5, 30, 6]],
      scenery: [['t_torch', 7, 19], ['o_crystal', 9, 24], ['o_crystal', 16, 15], ['t_torch', 20, 17],
        ['o_pillar', 24, 9], ['o_pillar', 29, 9], ['t_torch', 26, 8], ['t_torch', 29, 13]],
      links: [[7, 24, 'Return to the Battlefields', 'battlefield', 'lm_portal', 'lm_portal', null, [32, 9]]],
      fights: [{ key: 'sentinel', x: 27, y: 9, name: 'Demon Gate Sentinel', cls: 'MONSTROSITY', element: 'FIRE', level: 6, boss: true, sprite: 'en_Grave Knight' }],
      labels: [[8, 17, 'Ember Landing'], [17, 11, 'Scorched Crossing'], [27, 4, 'Demon Court']],
    },
    earth: {
      name: 'Earth · Mount Paozu', size: [39, 30], spawn: [16, 23], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['WATER', 3, 17, 9, 26], ['WATER', 8, 22, 12, 25],
        ['CLIFF', 4, 4, 11, 8], ['CLIFF', 22, 5, 26, 12], ['CLIFF', 6, 9, 9, 13], ['CLIFF', 30, 16, 35, 21],
        ['PLAZA', 12, 11, 19, 17], ['PLAZA', 28, 6, 35, 14], ['ROAD', 15, 14, 17, 24], ['ROAD', 17, 15, 30, 17],
        ['ROAD', 27, 10, 29, 16], ['ROAD', 18, 22, 27, 24]],
      houses: [[12, 9, 6, 5, 'Paozu House', 'timber', 24], [30, 7, 5, 4, 'Capsule Landing', 'marble', 26]],
      portal: [14, 24], medic: [13, 15], guide: [17, 22, 'Paozu Guide', 'cd_Goku',
        'The house is just up the trail. The Capsule ship flies to Namek. Take the east trail to the Snake Way transfer.'],
      scenery: [['map_outskirts_a', 11, 8], ['map_outskirts_a', 11, 18], ['map_outskirts_a', 18, 8],
        ['map_outskirts_e', 21, 10], ['map_outskirts_e', 31, 25], ['map_outskirts_a', 25, 25],
        ['t_lamp', 29, 13], ['t_lamp', 30, 11], ['o_boulder', 20, 20], ['t_lamp', 25, 22]],
      links: [[15, 14, 'Enter Paozu House', 'paozu', 'lm_house', 'lm_house'],
        [32, 13, 'Fly to Namek', 'namek', 'anime_capsule', 'lm_tower'],
        [27, 23, 'Travel to King Kai’s Planet', 'kingkai', 'lm_portal', 'lm_portal']],
      labels: [[15, 8, 'Paozu House'], [32, 5, 'Capsule Landing'], [26, 26, 'Snake Way Transfer']],
    },
    paozu: {
      name: 'Paozu House', roomFloor: 'wood', size: [17, 15], spawn: [8, 11], look: 'wood', biome: 'outskirts', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 3, 3, 13, 12], ['WALL', 3, 3, 13, 3], ['WALL', 3, 3, 3, 12], ['WALL', 13, 3, 13, 12]],
      scenery: [['f_table', 6, 7], ['f_chair', 5, 7], ['f_chair', 7, 7], ['f_barrel', 11, 5], ['f_lamp', 5, 5]],
      medic: [10, 8],
      links: [[8, 12, 'Return to Mount Paozu', 'earth', 'lm_portal', 'lm_portal', null, [15, 15]]],
      labels: [[8, 5, 'Paozu House']],
    },
    namek: {
      name: 'Namek', size: [39, 31], spawn: [7, 24], look: 'alien', biome: 'coast', base: 'WATER',
      floor: [['GROUND', 3, 18, 15, 27], ['GROUND', 9, 7, 19, 19], ['GROUND', 21, 14, 31, 24],
        ['PLAZA', 27, 5, 35, 13], ['ROAD', 7, 21, 14, 24], ['BRIDGE', 17, 15, 23, 17],
        ['BRIDGE', 29, 12, 31, 16], ['CLIFF', 9, 7, 16, 8], ['CLIFF', 22, 19, 26, 21], ['CLIFF', 32, 6, 35, 7]],
      houses: [[11, 10, 4, 3, 'Namek Village', 'namekDome', 20]],
      scenery: [['digital_tree', 6, 20], ['digital_tree', 12, 15], ['digital_tree', 16, 9], ['digital_tree', 24, 15],
        ['digital_tree', 26, 22], ['digital_tree', 29, 20], ['o_crystal', 17, 12], ['o_crystal', 32, 12], ['t_lamp', 9, 20]],
      guide: [9, 23, 'Namek Watch', 'cd_Piccolo', 'Ginyu is across the first bridge. Clear his patrol before challenging Frieza.'],
      links: [[6, 25, 'Fly back to Earth', 'earth', 'anime_capsule', 'lm_tower', null, [31, 13]]],
      fights: [{ key: 'ginyu', x: 24, y: 17, card: 'Captain Ginyu', level: 4, victory: 'Frieza’s landing is open to a challenge.' },
        { key: 'frieza', x: 31, y: 9, card: 'Frieza', level: 7, boss: true, requires: 'ginyu' }],
      labels: [[8, 18, 'Landing Shore'], [14, 9, 'Namek Village'], [31, 4, 'Frieza’s Landing']],
    },
    kingkai: {
      name: 'King Kai’s Planet', size: [28, 23], spawn: [12, 16], look: 'sky', biome: 'rift', base: 'VOID',
      floor: [['GROUND', 8, 4, 18, 19], ['GROUND', 5, 8, 21, 16], ['GROUND', 7, 6, 19, 18],
        ['ROAD', 12, 10, 14, 17], ['PLAZA', 15, 9, 18, 14]],
      houses: [[8, 8, 4, 3, 'King Kai’s House', 'namekDome', 20]],
      scenery: [['map_outskirts_a', 7, 12], ['map_outskirts_a', 18, 7], ['map_outskirts_a', 18, 16],
        ['map_outskirts_a', 10, 18], ['o_boulder', 8, 15], ['t_lamp', 15, 14]],
      guide: [11, 12, 'King Kai', 'npc_scholar', 'Train with Goku on the east side. The Snake Way transfer returns to Mount Paozu.'],
      medic: [10, 13],
      links: [[13, 18, 'Return to Earth', 'earth', 'lm_portal', 'lm_portal', null, [26, 23]]],
      fights: [{ key: 'spar', x: 17, y: 11, card: 'Goku', title: 'Training with Goku', level: 4, repeat: true }],
      labels: [[13, 5, 'King Kai’s Planet'], [17, 8, 'Training Ring'], [13, 19, 'Snake Way']],
    },
    hueco: {
      name: 'Hueco Mundo · White Sands', size: [59, 38], spawn: [10, 29], look: 'dunes', biome: 'hueco', base: 'GROUND',
      floor: [['PLAZA', 6, 25, 17, 33], ['ROAD', 10, 28, 31, 30], ['ROAD', 28, 21, 31, 29],
        ['ROAD', 29, 20, 47, 22], ['ROAD', 45, 13, 48, 22], ['PLAZA', 42, 9, 50, 16],
        ['ROAD', 17, 15, 19, 29], ['ROAD', 12, 14, 18, 16],
        ['CLIFF', 4, 5, 12, 8], ['CLIFF', 4, 9, 7, 14], ['CLIFF', 18, 5, 23, 10],
        ['CLIFF', 24, 9, 31, 13], ['CLIFF', 29, 14, 36, 16], ['CLIFF', 39, 5, 51, 7],
        ['CLIFF', 50, 15, 54, 23], ['CLIFF', 37, 27, 45, 31], ['CLIFF', 29, 33, 36, 35]],
      houses: [[6, 25, 5, 3, 'Desert Refuge', 'huecoStone', 21], [40, 8, 5, 6, 'Las Noches West Tower', 'huecoStone', 42],
        [48, 8, 5, 6, 'Las Noches East Tower', 'huecoStone', 42], [44, 8, 5, 3, 'Las Noches Battlement', 'huecoStone', 34]],
      portal: [7, 31], medic: [9, 28], guide: [13, 29, 'Desert Scout', 'cd_Rukia Kuchiki',
        'Follow the pale trail north into the Forest of Menos. Defeat its guardian to open Las Noches. The palace lies northeast beyond the dunes.'],
      scenery: [
        ...[[8, 17], [9, 13], [13, 12], [16, 11], [21, 15], [22, 24], [24, 26], [24, 32], [27, 17],
          [34, 23], [38, 17], [41, 24], [52, 26], [48, 27], [14, 34]].map(([x,y]) => ['hueco_tree', x, y]),
        ['hueco_lantern', 10, 31], ['hueco_lantern', 16, 27], ['hueco_lantern', 14, 16],
        ['hueco_lantern', 44, 15], ['hueco_lantern', 48, 15], ['hueco_moon', 46, 11],
        ['o_rubble', 24, 23], ['o_rubble', 37, 19], ['o_rubble', 42, 26],
      ],
      links: [
        [12, 15, 'Descend to the Forest of Menos', 'menos', 'lm_cave', 'lm_cave'],
        [46, 13, 'Enter Las Noches', 'lasnoches', 'hueco_arch', 'lm_keep', { area: 'menos', key: 'guardian' }],
      ],
      fights: [{ key: 'dune', x: 30, y: 25, name: 'Dune Hollow', cls: 'MONSTROSITY', element: 'DARK', level: 2, sprite: 'hueco_hollow' }],
      labels: [[11, 24, 'Desert Refuge'], [13, 11, 'Forest of Menos'], [31, 18, 'White Sands'], [46, 4, 'Las Noches']],
    },
    menos: {
      name: 'Forest of Menos', size: [35, 29], spawn: [7, 24], look: 'menos', biome: 'cave', base: 'CLIFF', outdoor: false,
      floor: [['FLOOR', 4, 20, 11, 26], ['FLOOR', 8, 12, 10, 22], ['FLOOR', 8, 10, 18, 15],
        ['FLOOR', 16, 6, 18, 11], ['FLOOR', 15, 4, 28, 10], ['FLOOR', 21, 12, 30, 19],
        ['FLOOR', 24, 9, 27, 14], ['PLAZA', 22, 5, 27, 8], ['WATER', 21, 15, 24, 18], ['WATER', 13, 11, 15, 13]],
      scenery: [
        ...[[5, 21], [10, 24], [9, 16], [11, 11], [17, 12], [16, 7], [20, 5], [26, 11], [28, 14], [29, 18]].map(([x,y]) => ['hueco_tree', x, y]),
        ['hueco_lantern', 6, 23], ['hueco_lantern', 12, 14], ['hueco_lantern', 16, 8], ['hueco_lantern', 24, 6], ['hueco_lantern', 27, 8],
        ['o_crystal', 20, 6], ['o_crystal', 28, 6], ['o_crystal', 27, 17],
      ],
      links: [[6, 25, 'Climb back to the White Sands', 'hueco', 'lm_cave', 'lm_cave', null, [13, 15]]],
      fights: [{ key: 'guardian', x: 24, y: 7, name: 'Menos Guardian', cls: 'TANK', element: 'DARK', level: 4,
        sprite: 'hueco_hollow', victory: 'The guardian’s seal has opened Las Noches.' }],
      labels: [[7, 19, 'Descent'], [13, 9, 'Quartz Roots'], [24, 3, 'Menos Guardian']],
    },
    lasnoches: {
      name: 'Las Noches', roomFloor: 'stone', size: [37, 31], spawn: [18, 25], look: 'palace', biome: 'hueco', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 11, 21, 25, 27], ['FLOOR', 16, 12, 20, 24], ['FLOOR', 7, 12, 29, 18],
        ['FLOOR', 9, 5, 27, 11], ['PLAZA', 15, 6, 21, 10], ['FLOOR', 15, 9, 21, 14],
        ['CLIFF', 7, 12, 9, 14], ['CLIFF', 27, 12, 29, 14], ['CLIFF', 11, 20, 15, 21],
        ['CLIFF', 21, 20, 25, 21], ['CLIFF', 9, 5, 12, 8], ['CLIFF', 24, 5, 27, 8]],
      scenery: [
        ...[[12, 24], [24, 24], [16, 19], [20, 19], [12, 13], [24, 13], [10, 16], [26, 16],
          [13, 7], [23, 7]].map(([x,y]) => ['o_pillar', x, y]),
        ...[[14, 22], [22, 22], [13, 16], [23, 16], [15, 7], [21, 7]].map(([x,y]) => ['hueco_lantern', x, y]),
        ['hueco_moon', 18, 5],
      ],
      links: [[18, 27, 'Return to the White Sands', 'hueco', 'hueco_arch', 'lm_keep', null, [46, 14]]],
      fights: [
        { key: 'sentry', x: 18, y: 15, name: 'Arrancar Sentry', cls: 'SWORDSMAN', element: 'PHYSICAL', level: 5, sprite: 'en_Grave Knight' },
        { key: 'aizen', x: 18, y: 8, card: 'Sosuke Aizen', level: 7, requires: 'sentry', boss: true, victory: 'Aizen defeated. Las Noches is clear.' },
      ],
      labels: [[18, 22, 'Entrance Court'], [19, 12, 'Pillar Hall'], [18, 3, 'Throne Chamber']],
    },
    loguetown: {
      name: 'Loguetown', size: [37, 30], spawn: [13, 22], look: 'field', biome: 'coast', base: 'GROUND',
      floor: [['WATER', 26, 2, 34, 27], ['WATER', 2, 24, 25, 27], ['PLAZA', 5, 8, 20, 21],
        ['ROAD', 12, 3, 14, 23], ['ROAD', 4, 12, 25, 14], ['BRIDGE', 26, 12, 32, 14]],
      houses: [[4, 3, 6, 4, 'Marine Base', 'marble', 30], [16, 3, 6, 4, 'Loguetown Tavern', 'timber', 24],
        [5, 17, 5, 4, 'Shipwright', 'timber', 22], [18, 17, 5, 4, 'Harbor Office', 'marble', 24]],
      portal: [9, 22], medic: [17, 22], guide: [16, 21, 'Marine Recruit', 'cd_Coby',
        'Buggy is causing trouble on the execution square. The Going Merry is moored at the end of the east pier.'],
      scenery: [['o_pillar', 8, 9], ['o_pillar', 10, 9], ['t_lamp', 11, 11], ['t_lamp', 15, 11], ['t_lamp', 11, 15], ['t_lamp', 15, 15],
        ['f_barrel', 25, 11], ['f_crate', 24, 11], ['f_barrel', 25, 15], ['f_crate', 22, 15],
        ['map_outskirts_a', 3, 9], ['map_outskirts_a', 22, 9], ['map_outskirts_e', 3, 21], ['map_outskirts_a', 23, 22]],
      links: [[32, 13, 'Board the Going Merry', 'merry', 'anime_ship', 'lm_tower']],
      fights: [{ key: 'buggy', x: 9, y: 11, card: 'Buggy', level: 2, victory: 'Buggy fled the execution square.' }],
      labels: [[7, 2, 'Marine Base'], [10, 8, 'Execution Square'], [29, 11, 'East Pier']],
    },
    merry: {
      name: 'Going Merry · Open Sea', size: [19, 33], spawn: [10, 26], look: 'sea', biome: 'coast', base: 'WATER',
      floor: [['FLOOR', 5, 5, 13, 28], ['FLOOR', 7, 3, 11, 4], ['ROAD', 8, 3, 10, 28],
        ['WALL', 4, 5, 4, 29], ['WALL', 14, 5, 14, 29], ['WALL', 5, 29, 13, 29],
        ['WALL', 6, 2, 12, 2], ['WALL', 6, 3, 6, 4], ['WALL', 12, 3, 12, 4], ['WALL', 5, 4, 5, 4], ['WALL', 13, 4, 13, 4],
        ['WALL', 5, 12, 6, 12], ['WALL', 12, 12, 13, 12], ['WALL', 5, 21, 6, 21], ['WALL', 12, 21, 13, 21]],
      scenery: [['f_barrel', 5, 6], ['f_barrel', 13, 6], ['f_crate', 5, 23], ['f_crate', 13, 23], ['o_pillar', 9, 16],
        ['t_lamp', 5, 14], ['t_lamp', 13, 14], ['t_lamp', 5, 27], ['t_lamp', 13, 27]],
      guide: [7, 26, 'Navigator', 'cd_Nami', 'Arlong’s crew took the bow. Clear them and we can sail on to Wano Country.'],
      medic: [11, 26],
      links: [[9, 28, 'Sail back to Loguetown', 'loguetown', 'anime_helm', 'lm_tower', null, [31, 13]],
        [9, 3, 'Set sail for Wano Country', 'wano', 'anime_helm', 'lm_tower', 'arlong']],
      fights: [{ key: 'krieg', x: 6, y: 17, card: 'Don Krieg', level: 3 },
        { key: 'arlong', x: 9, y: 9, card: 'Aarlong', level: 4, victory: 'Arlong’s crew is overboard. The course to Wano is clear.' }],
      labels: [[9, 1, 'Bow'], [9, 15, 'Main Mast'], [9, 30, 'Stern']],
    },
    wano: {
      name: 'Wano Country', size: [39, 30], spawn: [7, 23], look: 'wano', biome: 'highlands', base: 'GROUND',
      floor: [['WATER', 2, 25, 36, 27], ['WATER', 22, 2, 25, 24], ['PLAZA', 4, 18, 12, 24], ['BRIDGE', 6, 25, 8, 27],
        ['ROAD', 8, 9, 10, 18], ['PLAZA', 5, 3, 19, 10], ['ROAD', 10, 7, 31, 9], ['BRIDGE', 22, 7, 25, 9],
        ['PLAZA', 28, 3, 35, 12], ['WATER', 14, 14, 18, 18], ['CLIFF', 29, 16, 33, 20],
        ['ROAD', 34, 13, 35, 24], ['BRIDGE', 34, 25, 35, 26]],
      houses: [[12, 2, 7, 3, 'Flower Capital Castle', 'wanoHouse', 34], [5, 3, 4, 3, 'Teahouse', 'wanoHouse', 20],
        [4, 19, 4, 3, 'Ebisu Inn', 'wanoHouse', 20], [29, 3, 5, 3, 'Ferry House', 'wanoHouse', 22]],
      medic: [5, 23], guide: [10, 22, 'Samurai Guide', 'cd_Kin\'emon',
        'The Flower Capital is up the north path. Queen guards the ferry to Onigashima past the red bridge.'],
      scenery: [
        ...[[3, 6], [3, 10], [12, 13], [20, 13], [27, 14], [35, 14], [17, 22], [20, 22], [5, 13]].map(([x, y]) => ['wano_blossom', x, y]),
        ['anime_torii', 9, 17], ['t_lamp', 7, 17], ['t_lamp', 11, 17], ['t_lamp', 21, 6], ['t_lamp', 26, 6], ['t_lamp', 21, 10], ['t_lamp', 26, 10]],
      links: [[7, 26, 'Board the Going Merry', 'merry', 'anime_ship', 'lm_tower', null, [9, 4]],
        [34, 27, 'Take the ferry to Onigashima', 'onigashima', 'wano_ferry', 'lm_keep', 'queen']],
      fights: [{ key: 'orochi', x: 15, y: 5, card: 'Kurozumi Orochi', level: 3 },
        { key: 'queen', x: 34, y: 19, card: 'Queen', level: 5, victory: 'Queen is down. The ferry to Onigashima is open.' }],
      labels: [[8, 16, 'Ebisu Landing'], [12, 11, 'Flower Capital'], [23, 6, 'Red Bridge'], [31, 23, 'Onigashima Ferry']],
    },
    onigashima: {
      name: 'Onigashima', roomFloor: 'wood', size: [37, 31], spawn: [18, 26], look: 'hell', waterLook: 'sea', waterBiome: 'coast', biome: 'volcanic', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 12, 22, 24, 28], ['FLOOR', 16, 14, 20, 23], ['FLOOR', 7, 11, 29, 17], ['FLOOR', 16, 8, 20, 12],
        ['PLAZA', 11, 3, 25, 9], ['CLIFF', 7, 11, 9, 13], ['CLIFF', 27, 11, 29, 13], ['CLIFF', 12, 21, 15, 22],
        ['CLIFF', 21, 21, 24, 22], ['CLIFF', 11, 3, 13, 5], ['CLIFF', 23, 3, 25, 5], ['WATER', 10, 29, 26, 30]],
      scenery: [['o_pillar', 13, 25], ['o_pillar', 23, 25], ['t_torch', 14, 23], ['t_torch', 22, 23],
        ['o_pillar', 12, 12], ['o_pillar', 24, 12], ['t_torch', 15, 15], ['t_torch', 21, 15],
        ['o_pillar', 14, 7], ['o_pillar', 22, 7], ['t_torch', 16, 4], ['t_torch', 20, 4]],
      links: [[18, 29, 'Take the ferry back to Wano', 'wano', 'wano_ferry', 'lm_keep', null, [34, 24]]],
      fights: [{ key: 'jack', x: 9, y: 16, card: 'Jack', level: 5 },
        { key: 'king', x: 18, y: 15, card: 'King', level: 6 },
        { key: 'kaido', x: 18, y: 5, card: 'Kaido', level: 7, boss: true, requires: 'king', victory: 'Kaido is defeated. Wano is free.' }],
      labels: [[18, 27, 'Skull Dock'], [10, 10, 'Live Floor'], [18, 2, 'Rooftop']],
    },
    // One Punch Man: Hero Association HQ, the ruined city around it, then the invaders' ship.
    // No One Punch Man fighter has a sprite yet, so each card fight names its class sprite
    // (`sprite`), the same one the battle falls back to. Drop `sprite` once cd_ art exists.
    herohq: {
      name: 'Hero Association HQ', size: [37, 30], spawn: [13, 23], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 5, 13, 23, 25], ['ROAD', 12, 8, 14, 25], ['ROAD', 14, 18, 33, 20], ['PLAZA', 24, 4, 31, 11]],
      houses: [[9, 3, 9, 6, 'Hero Association HQ', 'rainTower', 44], [25, 5, 5, 4, 'Hero Registry', 'concrete', 26],
        [5, 14, 4, 3, 'Medical Wing', 'concrete', 22], [19, 22, 5, 3, 'Training Hall', 'rainNeon', 26]],
      portal: [8, 24], medic: [10, 22], guide: [16, 23, 'Association Clerk', 'npc_police',
        'Something huge came down over A-City. Head east through the city gate, and keep your guard up in the ruins.'],
      scenery: [['t_statue', 9, 18], ['t_banner', 11, 10], ['t_banner', 15, 10], ['t_lamp', 11, 15], ['t_lamp', 15, 15],
        ['t_lamp', 20, 17], ['t_lamp', 28, 17], ['t_bench', 18, 15], ['t_bench', 7, 21], ['t_signpost', 31, 17],
        ['map_outskirts_a', 4, 10], ['map_outskirts_a', 22, 9], ['map_outskirts_e', 33, 23], ['o_car', 27, 13], ['o_police', 24, 13]],
      links: [[33, 19, 'Head into ruined A-City', 'acity', 'lm_gate', 'lm_tower']],
      labels: [[13, 2, 'Hero Association HQ'], [14, 12, 'Front Plaza'], [28, 3, 'Hero Registry'], [30, 21, 'City Gate']],
    },
    acity: {
      name: 'Ruined A-City', size: [41, 32], spawn: [6, 16], look: 'city', biome: 'ruins', base: 'GROUND',
      floor: [['ROAD', 3, 15, 37, 17], ['ROAD', 27, 9, 29, 17], ['PLAZA', 23, 3, 36, 9],
        ['CLIFF', 6, 4, 11, 9], ['CLIFF', 14, 5, 19, 11], ['CLIFF', 7, 21, 13, 27], ['CLIFF', 17, 20, 22, 24],
        ['CLIFF', 31, 21, 37, 26], ['CLIFF', 32, 11, 37, 13], ['WATER', 24, 22, 28, 27]],
      houses: [[20, 11, 4, 3, 'Collapsed Tower', 'rainTower', 20], [3, 18, 3, 3, 'Shelter', 'concrete', 18]],
      medic: [8, 18], guide: [9, 14, 'Rescue Hero', 'npc_guard',
        'Survivors are in the shelter behind me. One of the invaders guards the light beam up to the ship, north of the main road.'],
      scenery: [['o_rubble', 13, 14], ['o_rubble', 19, 18], ['o_rubble', 24, 14], ['o_rubble', 31, 18], ['o_rubble', 34, 15],
        ['o_rubble', 25, 8], ['o_rubble', 33, 5], ['o_boulder', 12, 12], ['o_boulder', 22, 19], ['o_boulder', 35, 8],
        ['o_car', 17, 14], ['o_police', 30, 14], ['t_lamp', 11, 14], ['t_lamp', 26, 14], ['t_signpost', 5, 14],
        ['o_crystal', 24, 4], ['o_crystal', 35, 4], ['map_outskirts_e', 3, 26], ['map_outskirts_e', 15, 27]],
      links: [[3, 16, 'Return to Hero Association HQ', 'herohq', 'lm_gate', 'lm_tower', null, [32, 19]],
        [30, 5, 'Ride the beam up to the mothership', 'mothership', 'anime_capsule', 'lm_tower', 'melzargard']],
      fights: [{ key: 'raider', x: 16, y: 16, name: 'Dark Matter Raider', cls: 'FIGHTER', element: 'DARK', level: 3, sprite: 'en_Riot Mech' },
        { key: 'melzargard', x: 28, y: 8, card: 'Melzargard', sprite: 'cls_MAGE', level: 4,
          victory: 'Melzargard is down. The beam up to the mothership is open.' }],
      labels: [[8, 13, 'West Shelter'], [20, 18, 'Main Road'], [29, 2, 'Landing Beam'], [26, 21, 'Flooded Crater']],
    },
    mothership: {
      name: 'Alien Mothership', roomFloor: 'stone', size: [37, 33], spawn: [18, 28], look: 'menos', biome: 'rift', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 11, 24, 25, 30], ['FLOOR', 16, 15, 20, 25], ['FLOOR', 6, 11, 30, 17], ['FLOOR', 16, 7, 20, 12],
        ['PLAZA', 11, 3, 25, 8], ['ROAD', 17, 4, 19, 29],
        ['CLIFF', 6, 11, 8, 12], ['CLIFF', 28, 11, 30, 12], ['CLIFF', 11, 24, 13, 25], ['CLIFF', 23, 24, 25, 25],
        ['CLIFF', 11, 3, 12, 4], ['CLIFF', 24, 3, 25, 4]],
      scenery: [['anime_screen', 12, 27], ['anime_screen', 24, 27], ['o_crystal', 13, 29], ['o_crystal', 23, 29],
        ['t_lamp', 16, 26], ['t_lamp', 20, 26], ['o_pillar', 9, 15], ['o_pillar', 27, 15], ['o_crystal', 7, 14], ['o_crystal', 29, 14],
        ['anime_screen', 10, 12], ['anime_screen', 26, 12], ['t_lamp', 15, 9], ['t_lamp', 21, 9],
        ['anime_screen', 14, 4], ['anime_screen', 22, 4], ['o_pillar', 13, 7], ['o_pillar', 23, 7]],
      links: [[18, 30, 'Drop back down to A-City', 'acity', 'anime_capsule', 'lm_tower', null, [28, 10]]],
      fights: [{ key: 'geryuganshoop', x: 13, y: 14, card: 'Geryuganshoop', sprite: 'cls_MAGE', level: 5 },
        { key: 'boros', x: 18, y: 5, card: 'Lord Boros', sprite: 'cls_FIGHTER', level: 7, boss: true, requires: 'geryuganshoop',
          victory: 'Lord Boros is beaten. A-City can start rebuilding.' }],
      labels: [[18, 31, 'Boarding Deck'], [8, 10, 'Engine Hall'], [18, 1, 'Command Bridge']],
    },
  };

  const grouped = [
    ['shibuya', 'train', 'infinity'], ['britannia', 'battlefield', 'hell'], ['earth', 'paozu', 'namek', 'kingkai'], ['hueco', 'menos', 'lasnoches'],
    ['loguetown', 'merry', 'wano', 'onigashima'],
    ['herohq', 'acity', 'mothership'],
  ];

  // ---- My Hero Academia campaign (self-contained: adds its campaign, its areas and its group together,
  // so it merges beside other campaign blocks). Hero school campus → city streets (Dabi) → Nomu Factory (All For One).
  // A fight's `sprite` stands in on the map and in battle when the card has no art yet (USJ Nomu, All For One).
  campaigns.push({ start: 'uahigh', name: 'My Hero Academia', universe: 'My Hero Academia', icon: 'cd_Deku', detail: 'U.A. High · City Streets · Nomu Factory' });
  grouped.push(['uahigh', 'herostreets', 'nomufactory']);
  Object.assign(areas, {
    uahigh: {
      name: 'U.A. High Campus', size: [37, 30], spawn: [18, 25], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 11, 26, 22], ['ROAD', 17, 10, 19, 27], ['ROAD', 4, 15, 33, 16],
        ['ROAD', 6, 10, 8, 14], ['ROAD', 29, 10, 31, 14], ['PLAZA', 27, 18, 33, 24], ['ROAD', 26, 20, 27, 21]],
      houses: [[12, 4, 13, 6, 'U.A. Main Building', 'marble', 38], [27, 5, 6, 5, 'Gym Gamma', 'concrete', 30],
        [5, 5, 5, 5, 'Heights Alliance Dorms', 'concrete', 28], [5, 18, 5, 4, 'Nurse’s Office', 'timber', 22]],
      portal: [13, 25], medic: [11, 21], guide: [20, 24, 'Homeroom Mentor', 'cd_All Might',
        'Welcome to the hero course. Spar with Bakugo on the training ground if you like, then take the train downtown. Villains have been spotted near the old warehouses.'],
      scenery: [
        ...[[3, 9], [3, 13], [11, 24], [24, 24], [21, 26], [14, 27], [34, 11], [34, 25], [10, 9], [25, 9]].map(([x, y]) => ['map_outskirts_a', x, y]),
        ['t_fountain', 14, 19], ['t_bench', 12, 19], ['t_bench', 22, 19], ['t_lamp', 16, 13], ['t_lamp', 20, 13],
        ['t_lamp', 16, 18], ['t_lamp', 20, 18], ['t_statue', 22, 13], ['t_banner', 28, 18], ['t_banner', 32, 18], ['sign_guild', 24, 17]],
      links: [[33, 15, 'Ride the train downtown', 'herostreets', 'anime_train', 'lm_tower']],
      fights: [{ key: 'spar', x: 30, y: 21, card: 'Bakugo', title: 'Training with Bakugo', level: 3, repeat: true }],
      labels: [[18, 3, 'Main Building'], [18, 12, 'Campus Quad'], [30, 25, 'Training Ground'], [7, 17, 'Nurse’s Office']],
    },
    herostreets: {
      name: 'City Streets', size: [39, 30], spawn: [6, 16], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 3, 12, 8, 19], ['ROAD', 4, 14, 35, 16], ['ROAD', 11, 4, 13, 26], ['ROAD', 26, 4, 28, 26],
        ['PLAZA', 15, 19, 24, 25], ['ROAD', 13, 21, 15, 22], ['ROAD', 24, 21, 26, 22], ['PLAZA', 30, 3, 35, 10], ['ROAD', 28, 6, 30, 8]],
      houses: [[15, 4, 5, 4, 'Hero Agency', 'concrete', 32], [20, 4, 5, 4, 'Game Arcade', 'neon', 26],
        [15, 9, 9, 4, 'Shopping Arcade', 'neon', 28], [3, 4, 7, 5, 'Station Tower', 'concrete', 36],
        [3, 21, 6, 4, 'Ramen Shop', 'timber', 22], [30, 18, 5, 4, 'Old Warehouse', 'gothic', 24], [30, 24, 5, 3, 'Storage Shed', 'gothic', 20]],
      guide: [9, 13, 'Hero Classmate', 'cd_Deku',
        'A villain is burning the warehouse block. Stop him and the road to the hidden factory opens up.'],
      scenery: [['t_lamp', 10, 13], ['t_lamp', 14, 13], ['t_lamp', 25, 13], ['t_lamp', 29, 13], ['t_lamp', 14, 17], ['t_lamp', 25, 17],
        ['anime_neon', 20, 13], ['anime_neon', 16, 18], ['anime_neon', 23, 18], ['anime_neon', 10, 8],
        ['o_car', 18, 15], ['o_police', 33, 15], ['t_bench', 17, 24], ['t_bench', 22, 24], ['t_stall', 19, 21],
        ['o_rubble', 29, 17], ['o_rubble', 25, 24], ['f_crate', 31, 9], ['f_crate', 34, 4], ['lm_campfire', 29, 23]],
      links: [[4, 13, 'Ride the train back to campus', 'uahigh', 'anime_train', 'lm_tower', null, [32, 15]],
        [35, 6, 'Enter the Nomu Factory', 'nomufactory', 'lm_gate', 'lm_keep', 'dabi']],
      fights: [{ key: 'dabi', x: 27, y: 20, card: 'Dabi', level: 4, victory: 'Dabi retreats into the smoke. The factory gate is open.' }],
      labels: [[6, 11, 'Station Plaza'], [19, 18, 'Market Square'], [32, 22, 'Warehouse Block'], [32, 2, 'Factory Gate']],
    },
    nomufactory: {
      name: 'Nomu Factory', roomFloor: 'stone', size: [37, 31], spawn: [18, 26], look: 'hell', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 12, 22, 24, 28], ['FLOOR', 16, 14, 20, 23], ['FLOOR', 6, 12, 30, 18], ['FLOOR', 10, 4, 26, 11],
        ['PLAZA', 15, 5, 21, 9], ['ROAD', 17, 10, 19, 27], ['WALL', 6, 12, 9, 12], ['WALL', 27, 12, 30, 12],
        ['WALL', 12, 22, 15, 22], ['WALL', 21, 22, 24, 22], ['WALL', 10, 4, 13, 4], ['WALL', 23, 4, 26, 4]],
      scenery: [
        ...[[7, 14], [7, 17], [11, 13], [25, 13], [29, 14], [29, 17], [13, 24], [23, 24], [11, 6], [25, 6]].map(([x, y]) => ['mha_tank', x, y]),
        ['o_pillar', 13, 27], ['o_pillar', 23, 27], ['o_pillar', 14, 10], ['o_pillar', 22, 10],
        ['t_lamp', 15, 25], ['t_lamp', 21, 25], ['t_lamp', 10, 15], ['t_lamp', 26, 15], ['t_lamp', 16, 6], ['t_lamp', 20, 6],
        ['f_crate', 8, 16], ['f_barrel', 28, 16], ['o_minecart', 12, 17]],
      links: [[18, 28, 'Return to the streets', 'herostreets', 'lm_gate', 'lm_keep', null, [34, 7]]],
      fights: [
        { key: 'nomu', x: 18, y: 15, card: 'USJ Nomu', sprite: 'en_Bone Colossus', level: 5, victory: 'The Nomu collapses. The lab doors slide open.' },
        { key: 'afo', x: 18, y: 7, card: 'All For One', sprite: 'en_Plague Doctor', level: 7, boss: true, requires: 'nomu',
          victory: 'All For One is defeated. The factory goes dark.' },
      ],
      labels: [[18, 21, 'Loading Bay'], [18, 11, 'Specimen Hall'], [18, 2, 'Control Room']],
    },
  });
  // ── Black Clover campaign: Clover Royal Capital → Forsaken Realm → Shadow Palace (Zagred) ──
  // This block keeps the campaign and its maps together. Scenes link the group to its campaign by its
  // start area, so campaign insertion order does not matter. Reuses existing tile rows and
  // scenery only (no new art). Godot: one more campaign Resource with three TileMaps.
  campaigns.push({ start: 'clovercapital', name: 'Black Clover', universe: 'Black Clover', icon: 'cd_Asta', detail: 'Royal Capital · Forsaken Realm · Shadow Palace' });
  Object.assign(areas, {
    clovercapital: {
      name: 'Clover Royal Capital', size: [37, 30], spawn: [10, 23], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 5, 5, 19, 23], ['WATER', 22, 2, 25, 27], ['BRIDGE', 22, 16, 25, 18],
        ['ROAD', 10, 14, 21, 18], ['ROAD', 26, 16, 33, 18], ['ROAD', 9, 15, 12, 25], ['CLIFF', 28, 5, 33, 10]],
      houses: [[7, 6, 8, 5, 'Clover Castle', 'marble', 36], [5, 17, 3, 4, 'Healers’ Hall', 'timber', 22],
        [15, 19, 4, 4, 'Black Bull Hideout', 'timber', 24], [27, 21, 5, 4, 'Magic Knights HQ', 'marble', 28]],
      portal: [8, 24], medic: [8, 22], guide: [13, 21, 'Black Bull Captain', 'cd_Yami Sukehiro',
        'Something has woken under the Forsaken Realm. Take the east road past the river and see what it is.'],
      scenery: [['map_outskirts_a', 20, 10], ['map_outskirts_a', 19, 25], ['map_outskirts_a', 27, 13],
        ['map_outskirts_e', 33, 23], ['map_outskirts_a', 3, 13], ['sign_guild', 14, 24], ['t_lamp', 14, 13],
        ['t_lamp', 19, 13], ['lm_well', 16, 16], ['t_lamp', 27, 15], ['t_lamp', 31, 19]],
      links: [[33, 17, 'Travel to the Forsaken Realm', 'forsaken', 'lm_obelisk', 'lm_tower']],
      fights: [{ key: 'exam', x: 17, y: 9, card: 'Yuno', title: 'Magic Knights Exam', level: 2, repeat: true }],
      labels: [[11, 4, 'Clover Castle'], [12, 17, 'Castle Square'], [30, 14, 'East Road'], [29, 26, 'Magic Knights HQ']],
    },
    forsaken: {
      name: 'Forsaken Realm · Village Edge', size: [39, 29], spawn: [6, 22], look: 'field', biome: 'ruins', base: 'GROUND',
      floor: [['PLAZA', 4, 18, 12, 25], ['ROAD', 5, 21, 18, 23], ['ROAD', 16, 12, 18, 23],
        ['ROAD', 18, 12, 33, 14], ['ROAD', 30, 5, 33, 14], ['CLIFF', 6, 6, 12, 10],
        ['CLIFF', 20, 4, 27, 9], ['CLIFF', 21, 17, 29, 20], ['CLIFF', 30, 20, 35, 25], ['WATER', 35, 8, 36, 16]],
      houses: [[6, 12, 4, 3, 'Hage Church', 'timber', 22], [9, 18, 3, 3, 'Village Hut', 'timber', 16],
        [24, 15, 4, 2, 'Broken Watchtower', 'gothic', 18]],
      medic: [5, 24], guide: [8, 22, 'Hage Villager', 'cd_Asta',
        'Bandits have moved into the old ruins, and their leader serves a stranger who guards the palace gate to the northeast.'],
      scenery: [['lm_campfire', 11, 24], ['f_crate', 12, 20], ['o_rubble', 14, 20], ['o_rubble', 19, 16],
        ['o_rubble', 22, 11], ['map_outskirts_a', 14, 10], ['map_outskirts_a', 3, 16], ['map_outskirts_e', 28, 24],
        ['o_pillar', 29, 6], ['o_pillar', 34, 6], ['t_torch', 29, 8], ['t_torch', 34, 8]],
      links: [[5, 23, 'Return to the Royal Capital', 'clovercapital', 'lm_portal', 'lm_portal', null, [32, 17]],
        [31, 5, 'Enter the Shadow Palace', 'shadowpalace', 'lm_portal', 'lm_keep', 'fana']],
      fights: [{ key: 'bandit', x: 17, y: 16, name: 'Forsaken Bandit', cls: 'FIGHTER', element: 'EARTH', level: 3, sprite: 'en_Hill Bandit' },
        { key: 'fana', x: 31, y: 10, card: 'Fana', level: 4, victory: 'Fana pulls back into the ruins. The Shadow Palace gate is open.' }],
      labels: [[8, 17, 'Hage Village'], [20, 11, 'Ruined Road'], [31, 3, 'Palace Gate']],
    },
    shadowpalace: {
      name: 'The Shadow Palace', roomFloor: 'stone', size: [37, 31], spawn: [18, 26], look: 'hell', biome: 'rift', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 12, 22, 24, 28], ['FLOOR', 16, 14, 20, 23], ['FLOOR', 6, 10, 30, 16],
        ['FLOOR', 16, 4, 20, 11], ['PLAZA', 12, 3, 24, 8],
        ['CLIFF', 6, 10, 8, 12], ['CLIFF', 28, 10, 30, 12], ['CLIFF', 12, 21, 15, 22],
        ['CLIFF', 21, 21, 24, 22], ['CLIFF', 12, 3, 14, 5], ['CLIFF', 22, 3, 24, 5]],
      scenery: [['o_pillar', 13, 25], ['o_pillar', 23, 25], ['t_torch', 14, 23], ['t_torch', 22, 23],
        ['o_pillar', 10, 13], ['o_pillar', 26, 13], ['t_torch', 9, 15], ['t_torch', 27, 15],
        ['o_crystal', 7, 14], ['o_crystal', 29, 14], ['o_pillar', 15, 6], ['o_pillar', 21, 6], ['t_torch', 16, 4], ['t_torch', 20, 4]],
      links: [[18, 28, 'Leave the Shadow Palace', 'forsaken', 'lm_portal', 'lm_portal', null, [31, 6]]],
      // Zagred absorbs PHYSICAL and RECKLESS hits, so sword and fist parties need other elements. Finral sells Move Arms
      // in elements Zagred can't absorb, block or repel (wear one; enough uses teach it for good), and Langris always
      // drops his Ultimate as a Move Arm. Tuning: the stock list, slots and priceMult below.
      armory: { at: [15, 26], name: 'Finral Roulacase', sprite: 'cd_Finral', title: 'Black Bull Armory',
        line: 'Zagred drinks in punches and reckless blows and heals from them. Grab a Move Arm with another element and wear it in Gear → Arms. Use it enough and you keep the move for good.',
        universe: 'Black Clover', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'ultimate', 'special', 'special', 'basic'],
        elements: ['FIRE', 'WIND', 'WATER', 'EARTH', 'LIGHT', 'DARK', 'ICE', 'ENERGY', 'TIME', 'SWORD', 'BLEED', 'POISON'] },
      fights: [{ key: 'langris', x: 18, y: 13, card: 'Langris', title: 'Possessed Langris', level: 5, armDrop: 'ultimate' },
        { key: 'zagred', x: 18, y: 6, card: 'Zagred', level: 7, boss: true, requires: 'langris',
          victory: 'Zagred is beaten and the Shadow Palace falls quiet. The Clover Kingdom is safe.' }],
      labels: [[18, 27, 'Entry Hall'], [9, 9, 'Hall of Shadows'], [18, 2, 'Throne of the Devil']],
    },
  });
  grouped.push(['clovercapital', 'forsaken', 'shadowpalace']);

  // Jujutsu Kaisen: Tokyo Jujutsu High -> Shibuya at night -> Malevolent Shrine.
  // One self-contained block (pushed onto the shared tables) so other campaigns can be added beside it without merge conflicts.
  // JJK card fights use each card's own sprite (cd_<card>, baked from sprite builder parts in js/lpc_named_data.js).
  Object.assign(areas, {
    jujutsuhigh: {
      name: 'Tokyo Jujutsu High', size: [37, 30], spawn: [18, 26], look: 'field', biome: 'highlands', base: 'GROUND',
      floor: [['CLIFF', 3, 3, 9, 9], ['CLIFF', 28, 3, 34, 8], ['PLAZA', 10, 4, 26, 12], ['ROAD', 17, 12, 19, 27],
        ['PLAZA', 4, 15, 14, 22], ['ROAD', 14, 17, 17, 19], ['ROAD', 19, 21, 31, 23], ['PLAZA', 28, 18, 34, 25],
        ['WATER', 23, 14, 27, 17]],
      houses: [[11, 4, 6, 4, 'Main Hall', 'timber', 30], [20, 4, 6, 4, 'Dormitory', 'timber', 26],
        [5, 15, 4, 3, 'Training Hall', 'timber', 22], [29, 18, 5, 3, 'Station House', 'concrete', 22]],
      portal: [15, 26], medic: [21, 26], guide: [16, 24, 'First-year Student', 'cls_SUMMONER',
        'A curse got loose in the courtyard and it is carrying a cursed finger. Seal it, then catch the train to Shibuya at the east platform.'],
      scenery: [
        ...[[3, 12], [3, 24], [10, 24], [13, 13], [22, 13], [27, 11], [33, 12], [24, 26], [34, 27], [6, 26]].map(([x, y]) => ['map_outskirts_a', x, y]),
        ['map_outskirts_e', 12, 26], ['map_outskirts_e', 29, 15],
        ['t_lantern', 16, 13], ['t_lantern', 20, 13], ['t_lantern', 16, 20], ['t_lantern', 20, 20],
        ['t_statue', 13, 10], ['t_statue', 23, 10], ['t_bench', 10, 20], ['t_bench', 22, 18], ['t_banner', 4, 19]],
      links: [[31, 23, 'Take the train to Shibuya', 'shibuyanight', 'anime_train', 'lm_tower', 'finger']],
      fights: [
        { key: 'spar', x: 9, y: 19, card: 'Maki Zenin', title: 'Training with Maki', level: 2, repeat: true, sprite: 'cd_Maki Zenin' },
        { key: 'finger', x: 24, y: 10, card: 'Finger Bearer', level: 2, sprite: 'cd_Finger Bearer', victory: 'The finger is sealed. The train to Shibuya is waiting.' },
      ],
      labels: [[14, 3, 'Main Hall'], [9, 14, 'Training Field'], [31, 17, 'Station'], [18, 21, 'Campus Path']],
    },
    shibuyanight: {
      // the Shibuya streets of the Demon Slayer campaign (same floor and buildings), on the night the veil comes down
      name: 'Shibuya at Night', size: areas.shibuya.size, spawn: [29, 12], look: 'city', biome: 'storm', base: 'GROUND',
      floor: areas.shibuya.floor, houses: areas.shibuya.houses,
      medic: [7, 24], guide: [30, 14, 'Grade 1 Sorcerer', 'cls_FIGHTER',
        'A veil has sealed off the station district. Clear the curses on the crossing. Mahito holds the west road, and the shrine opens behind him.'],
      scenery: [['anime_neon', 16, 21], ['anime_neon', 21, 20], ['anime_neon', 25, 9], ['anime_neon', 10, 12], ['anime_neon', 22, 25],
        ['t_lamp', 14, 16], ['t_lamp', 22, 16], ['t_lamp', 14, 20], ['t_lamp', 29, 10],
        ['o_car', 24, 16], ['o_car', 11, 19], ['o_police', 26, 18], ['f_crate', 29, 6], ['t_bench', 28, 23], ['o_rubble', 13, 15], ['o_rubble', 20, 9]],
      links: [[28, 11, 'Take the train back to Jujutsu High', 'jujutsuhigh', 'anime_train', 'lm_tower', null, [30, 23]],
        [5, 17, 'Enter the Malevolent Shrine', 'shrine', 'lm_portal', 'lm_portal', 'mahito']],
      fights: [
        { key: 'hanami', x: 18, y: 25, card: 'Hanami', level: 3, sprite: 'cd_Hanami' },
        { key: 'jogo', x: 30, y: 21, card: 'Jogo', level: 4, sprite: 'cd_Jogo' },
        { key: 'mahito', x: 9, y: 17, card: 'Mahito', level: 5, requires: 'jogo', sprite: 'cd_Mahito',
          victory: 'Mahito slipped away into the dark. The way into the domain is open.' },
      ],
      labels: [[25, 4, 'Shibuya Station'], [17, 18, 'Scramble Crossing'], [6, 14, 'Edge of the Veil']],
    },
    shrine: {
      name: 'Malevolent Shrine', size: [33, 29], spawn: [16, 24], look: 'hell', biome: 'volcanic', base: 'WATER',
      floor: [['GROUND', 13, 21, 19, 26], ['BRIDGE', 15, 15, 17, 20], ['GROUND', 8, 11, 24, 16], ['BRIDGE', 15, 8, 17, 10],
        ['PLAZA', 10, 2, 22, 7], ['CLIFF', 8, 11, 9, 12], ['CLIFF', 23, 11, 24, 12]],
      houses: [[13, 2, 7, 3, 'Malevolent Shrine', 'gothic', 40]],
      scenery: [['o_skull', 13, 21], ['o_skull', 19, 21], ['o_bone', 14, 26], ['o_bone', 18, 26], ['o_skeleton', 10, 15], ['o_skeleton', 23, 15],
        ['o_bone', 20, 13], ['o_skull', 8, 14], ['o_pillar', 11, 6], ['o_pillar', 21, 6], ['t_torch', 12, 5], ['t_torch', 20, 5],
        ['t_torch', 14, 22], ['t_torch', 18, 22], ['o_skull', 10, 3], ['o_skull', 22, 3]],
      links: [[16, 26, 'Leave the domain', 'shibuyanight', 'lm_portal', 'lm_portal', null, [6, 17]]],
      fights: [
        { key: 'uraume', x: 12, y: 13, card: 'Uraume', level: 6, sprite: 'cd_Uraume' },
        { key: 'sukuna', x: 16, y: 6, card: 'Ryomen Sukuna (Heian)', title: 'Ryomen Sukuna', level: 7, boss: true, requires: 'uraume',
          sprite: 'cd_Ryomen Sukuna (Heian)', victory: 'Sukuna’s domain collapses. Shibuya is quiet again.' },
      ],
      labels: [[16, 19, 'Pool of Blood'], [16, 10, 'Rib Bridge'], [16, 1, 'Shrine Steps']],
    },
  });
  campaigns.push({ start: 'jujutsuhigh', name: 'Jujutsu Kaisen', universe: 'Jujutsu Kaisen', icon: 'lm_gate', detail: 'Jujutsu High · Shibuya at Night · Malevolent Shrine' });
  grouped.push(['jujutsuhigh', 'shibuyanight', 'shrine']);

  // ── Solo Leveling campaign: Hunter Association → Double Dungeon → Cartenon Temple (Statue of God) ──
  // Self-contained: it pushes its own campaign, area group and areas together, so it merges beside other
  // campaign blocks in any order. Solo Leveling has no cd_ fighter art yet, so card fights borrow a class
  // sprite (cls_*) or a monster sprite (en_*) through `sprite`. Godot: one more campaign Resource, three TileMaps.
  campaigns.push({ start: 'hunterhq', name: 'Solo Leveling', universe: 'Solo Leveling', icon: 'lm_cave', detail: 'Hunter Association · Double Dungeon · Cartenon Temple' });
  grouped.push(['hunterhq', 'doubledungeon', 'cartenon']);
  Object.assign(areas, {
    hunterhq: {
      name: 'Hunter Association', size: [37, 30], spawn: [18, 25], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 4, 10, 32, 26], ['ROAD', 17, 9, 19, 27], ['ROAD', 3, 16, 33, 18], ['PLAZA', 24, 20, 32, 26]],
      houses: [[12, 4, 12, 5, 'Korean Hunter Association', 'concrete', 36], [4, 4, 6, 4, 'Hunter Guild Office', 'neon', 28],
        [4, 20, 5, 3, 'Hunter Clinic', 'concrete', 22], [26, 4, 6, 4, 'Gate Watch Post', 'concrete', 26]],
      portal: [15, 25], medic: [21, 25], guide: [16, 23, 'Woo Jin-Cheol', 'npc_detective',
        'A double dungeon opened on the east plaza. Hwang Dongsuk is holding the gate and taking a cut from every raid party. Beat him and the gate is yours.'],
      scenery: [['t_lamp', 16, 11], ['t_lamp', 20, 11], ['t_lamp', 16, 15], ['t_lamp', 20, 15], ['t_lamp', 10, 19], ['t_lamp', 26, 15],
        ['anime_neon', 11, 11], ['anime_neon', 25, 11], ['anime_neon', 6, 9], ['t_banner', 13, 9], ['t_banner', 22, 9],
        ['t_bench', 11, 14], ['t_bench', 23, 14], ['o_car', 7, 17], ['o_car', 30, 12], ['o_police', 24, 21], ['o_police', 31, 21],
        ['o_rubble', 31, 25], ['o_rubble', 25, 26], ['t_signpost', 23, 19], ['f_crate', 10, 24]],
      links: [[29, 23, 'Enter the Double Dungeon gate', 'doubledungeon', 'lm_portal', 'lm_cave', 'dongsuk']],
      fights: [
        { key: 'rankcheck', x: 7, y: 13, card: 'Yoo Jinho', title: 'Hunter Rank Check', level: 2, repeat: true, sprite: 'cls_TANK' },
        { key: 'dongsuk', x: 26, y: 22, card: 'Hwang Dongsuk', level: 3, sprite: 'cls_FIGHTER',
          victory: 'Hwang Dongsuk steps aside. The Double Dungeon gate is open.' },
      ],
      labels: [[18, 3, 'Hunter Association'], [7, 12, 'Rank Check'], [18, 20, 'Association Plaza'], [28, 27, 'Gate Plaza']],
    },
    doubledungeon: {
      name: 'Double Dungeon', roomFloor: 'stone', size: [33, 33], spawn: [16, 29], look: 'palace', biome: 'cave', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 14, 24, 18, 31], ['FLOOR', 6, 16, 26, 23], ['FLOOR', 15, 9, 17, 15], ['FLOOR', 11, 3, 21, 8],
        ['CLIFF', 6, 16, 8, 17], ['CLIFF', 24, 16, 26, 17], ['CLIFF', 11, 3, 12, 4], ['CLIFF', 20, 3, 21, 4]],
      scenery: [
        ...[[9, 17], [12, 17], [20, 17], [23, 17]].map(([x, y]) => ['o_statue', x, y]),
        ...[[14, 26], [18, 26], [7, 20], [25, 20], [14, 12], [18, 12]].map(([x, y]) => ['t_torch', x, y]),
        ['o_pillar', 13, 5], ['o_pillar', 19, 5], ['o_skull', 7, 22], ['o_bone', 25, 22], ['o_skeleton', 11, 22],
        ['o_crystal', 6, 18], ['o_crystal', 26, 18], ['o_crystal', 14, 30], ['o_rubble', 18, 30]],
      // The Statue of God repels PHYSICAL, FIRE, ICE, RANGED and WIND and ignores DEATH and LIFE, so fist and sword
      // parties need other elements (Alex's rule for Zagred: use arms or learn other moves). The quartermaster sells Move
      // Arms only in elements the Statue takes, and the Architect always drops his DARK Ultimate. Both fields are read by the
      // journey armory / armDrop code from the Zagred tuning PR (#98); until that merges they are inert data.
      armory: { at: [14, 28], name: 'Association Quartermaster', sprite: 'npc_merchant', title: 'Hunter Supply Depot',
        line: 'The thing at the bottom of this dungeon shrugs off punches, blades of fire and ice, and arrows. Take a Move Arm in another element and wear it in Gear → Arms. Use it enough and you keep the move.',
        universe: 'Solo Leveling', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'ultimate', 'special', 'special', 'basic'],
        elements: ['DARK', 'LIGHT', 'ENERGY', 'ELECTRIC', 'WATER', 'EARTH', 'SWORD', 'BLEED', 'POISON', 'TIME'] },
      guide: [9, 21, 'Song Chi-Yul', 'cls_SWORDSMAN',
        'Those statues are watching us. Put down the hound in the east hall, then deal with Kang Tae Shik. He is waiting at the inner doors.'],
      links: [[16, 31, 'Return to the Hunter Association', 'hunterhq', 'lm_portal', 'lm_portal', null, [28, 24]],
        [16, 3, 'Enter Cartenon Temple', 'cartenon', 'lm_gate', 'lm_keep', 'kang']],
      fights: [
        { key: 'cerberus', x: 22, y: 20, card: 'Cerberus', level: 3, sprite: 'en_Cinder Hound' },
        { key: 'kang', x: 16, y: 6, card: 'Kang Tae Shik', level: 4, requires: 'cerberus', sprite: 'cls_ASSASSIN',
          victory: 'Kang Tae Shik falls. The doors of Cartenon Temple grind open.' },
      ],
      labels: [[16, 32, 'Gate Mouth'], [16, 15, 'Hall of Statues'], [16, 2, 'Inner Doors']],
    },
    cartenon: {
      name: 'Cartenon Temple', roomFloor: 'stone', size: [37, 31], spawn: [18, 27], look: 'palace', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 14, 22, 22, 29], ['FLOOR', 6, 9, 30, 21], ['FLOOR', 13, 2, 23, 8], ['PLAZA', 15, 3, 21, 7],
        ['CLIFF', 6, 9, 8, 10], ['CLIFF', 28, 9, 30, 10], ['CLIFF', 13, 2, 14, 3], ['CLIFF', 22, 2, 23, 3]],
      scenery: [
        ...[[9, 12], [9, 15], [9, 18], [27, 12], [27, 15], [27, 18], [13, 10], [23, 10]].map(([x, y]) => ['o_statue', x, y]),
        ...[[15, 23], [21, 23], [11, 20], [25, 20], [14, 6], [22, 6]].map(([x, y]) => ['t_torch', x, y]),
        ['o_pillar', 15, 26], ['o_pillar', 21, 26], ['o_pillar', 16, 9], ['o_pillar', 20, 9],
        ['o_rune', 18, 19], ['t_statue', 13, 5], ['t_statue', 23, 5], ['o_skull', 8, 20], ['o_bone', 28, 20]],
      links: [[18, 29, 'Return to the Double Dungeon', 'doubledungeon', 'lm_gate', 'lm_portal', null, [16, 4]]],
      fights: [
        { key: 'architect', x: 18, y: 14, card: 'Architect', level: 6, sprite: 'en_Director Null', armDrop: 'ultimate',
          victory: 'The Architect fades. At the end of the hall, the Statue of God turns its head.' },
        { key: 'statue', x: 18, y: 4, card: 'Statue Of God', title: 'The Statue of God', level: 7, boss: true, requires: 'architect',
          sprite: 'en_Seraph Sentinel', victory: 'The Statue of God crumbles. The temple goes quiet.' },
      ],
      labels: [[18, 30, 'Temple Steps'], [18, 8, 'Hall of Commandments'], [18, 1, 'Altar of God']],
    },
  });
  // ── end Solo Leveling campaign ──

  // ── Fate campaign: Fuyuki City → Ryuudou Temple → The Vaults of Babylon (Gilgamesh) ──
  // Self-contained: it pushes its own campaign, area group and areas together, so it merges beside other campaigns
  // in any order. Fate has no cd_ fighter art yet: every fight is a real Fate card that borrows a class sprite
  // (cls_*) or a subclass sprite (sc_*) through `sprite`. Reuses existing tile rows and scenery (no new art).
  // Godot: one more campaign Resource with three TileMaps.
  campaigns.push({ start: 'fuyuki', name: 'Fate', universe: 'Fate', icon: 'lm_castle', detail: 'Fuyuki City · Ryuudou Temple · The Vaults of Babylon' });
  grouped.push(['fuyuki', 'ryuudou', 'babylon']);
  Object.assign(areas, {
    fuyuki: {
      // Miyama Town on the west bank, the Mion River and Fuyuki Bridge, Shinto on the east bank, at night
      name: 'Fuyuki City', size: [39, 30], spawn: [12, 24], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 4, 4, 20, 26], ['ROAD', 11, 4, 13, 26], ['ROAD', 4, 14, 36, 16],
        ['WATER', 22, 2, 25, 27], ['BRIDGE', 22, 14, 25, 16],
        ['PLAZA', 27, 4, 35, 12], ['ROAD', 30, 12, 32, 14], ['PLAZA', 27, 18, 35, 25], ['ROAD', 30, 16, 32, 18]],
      houses: [[5, 5, 5, 4, 'Tohsaka Manor', 'marble', 32], [15, 5, 5, 4, 'Homurahara Academy', 'concrete', 30],
        [5, 19, 5, 4, 'Emiya Residence', 'timber', 24], [15, 20, 5, 3, 'Miyama Shops', 'neon', 26],
        [28, 5, 4, 4, 'Kotomine Church', 'gothic', 34]],
      portal: [9, 25], medic: [15, 25], guide: [10, 23, 'Shirou Emiya', 'cls_FIGHTER',
        'The Holy Grail War has started. Lancer prowls Fuyuki Park across the bridge, and past him the steps climb to Ryuudou Temple.'],
      scenery: [['t_lamp', 10, 13], ['t_lamp', 14, 13], ['t_lamp', 10, 17], ['t_lamp', 14, 17], ['t_lamp', 21, 13], ['t_lamp', 26, 17],
        ['anime_neon', 14, 21], ['anime_neon', 20, 21], ['o_car', 18, 15], ['t_bench', 17, 11], ['t_signpost', 21, 17],
        ['t_lamp', 29, 11], ['t_lamp', 33, 11], ['t_statue', 34, 7],
        ['t_fountain', 30, 21], ['t_bench', 28, 24], ['map_outskirts_a', 28, 19], ['map_outskirts_a', 35, 19], ['map_outskirts_e', 34, 25]],
      links: [[34, 23, 'Climb the steps to Ryuudou Temple', 'ryuudou', 'anime_torii', 'lm_gate', 'lancer']],
      fights: [
        { key: 'spar', x: 8, y: 11, card: 'Rin Toshaka', title: 'Magecraft lesson with Rin', level: 2, repeat: true, sprite: 'cls_MAGE' },
        { key: 'kirei', x: 30, y: 10, card: 'Kirei Kotomine', level: 3, sprite: 'sc_brawler' },
        { key: 'lancer', x: 32, y: 21, card: 'Cu Chulainn', title: 'Lancer · Cu Chulainn', level: 3, sprite: 'sc_vanguard',
          victory: 'Lancer pulls back into the night. The steps to Ryuudou Temple are open.' },
      ],
      labels: [[7, 3, 'Tohsaka Manor'], [17, 3, 'Homurahara Academy'], [23, 12, 'Fuyuki Bridge'], [30, 3, 'Kotomine Church'],
        [31, 26, 'Fuyuki Park'], [7, 17, 'Miyama Town']],
    },
    ryuudou: {
      // the long stairway up Mount Enzou, the mountain gate (Assassin), then the temple grounds (Caster)
      name: 'Ryuudou Temple', size: [35, 33], spawn: [17, 29], look: 'field', biome: 'highlands', base: 'GROUND',
      floor: [['ROAD', 16, 16, 18, 30], ['PLAZA', 13, 13, 21, 16], ['PLAZA', 5, 3, 29, 12], ['ROAD', 16, 7, 18, 13],
        ['WATER', 6, 9, 10, 12], ['CLIFF', 3, 18, 12, 26], ['CLIFF', 22, 18, 31, 26]],
      houses: [[13, 3, 9, 4, 'Main Hall', 'wanoHouse', 34], [6, 4, 5, 3, 'Monks’ Quarters', 'wanoHouse', 22],
        [24, 4, 4, 3, 'Bell Tower', 'wanoHouse', 26]],
      medic: [20, 29], guide: [14, 28, 'Temple Acolyte', 'npc_oldman',
        'A swordsman guards the mountain gate at the top of the stairs, and the witch of the temple waits by the Main Hall. Beat them both and the way to the golden vaults opens.'],
      scenery: [
        ...[[14, 18], [20, 18], [14, 22], [20, 22], [14, 26], [20, 26], [4, 28], [30, 28], [24, 30], [9, 30], [32, 15], [3, 15]].map(([x, y]) => ['map_outskirts_a', x, y]),
        ...[[11, 14], [23, 14], [4, 10], [30, 10]].map(([x, y]) => ['wano_blossom', x, y]),
        ['anime_torii', 17, 14], ['t_lantern', 15, 17], ['t_lantern', 19, 17], ['t_lantern', 15, 24], ['t_lantern', 19, 24],
        ['t_lantern', 15, 9], ['t_lantern', 19, 9], ['t_statue', 12, 7], ['t_statue', 22, 7], ['lm_well', 26, 11], ['t_banner', 28, 7]],
      links: [[17, 30, 'Walk back down to Fuyuki City', 'fuyuki', 'lm_portal', 'lm_portal', null, [33, 22]],
        [27, 9, 'Step through the golden gate to Babylon', 'babylon', 'lm_portal', 'lm_keep', 'medea']],
      fights: [
        { key: 'kojirou', x: 14, y: 14, card: 'Sasaki Kojirou', title: 'Assassin · Sasaki Kojirou', level: 4, sprite: 'sc_swordsaint',
          victory: 'Kojirou lowers his long blade. The mountain gate is yours to pass.' },
        { key: 'medea', x: 17, y: 10, card: 'Medea', title: 'Caster · Medea', level: 5, requires: 'kojirou', sprite: 'sc_arcanist',
          victory: 'Caster’s spells unravel. A golden gate shimmers open in the temple courtyard.' },
      ],
      labels: [[17, 31, 'Mountain Stairway'], [17, 12, 'Mountain Gate'], [17, 2, 'Ryuudou Temple'], [8, 8, 'Temple Pond']],
    },
    babylon: {
      // a golden treasury: the gate hall, a long gallery with a vault on each side, then the King's throne
      name: 'The Vaults of Babylon', size: [37, 33], spawn: [18, 28], look: 'wano', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 14, 24, 22, 30], ['FLOOR', 16, 17, 20, 24], ['FLOOR', 4, 13, 32, 19], ['FLOOR', 4, 6, 10, 12],
        ['FLOOR', 26, 6, 32, 12], ['FLOOR', 13, 3, 23, 12], ['PLAZA', 15, 4, 21, 8],
        ['CLIFF', 4, 13, 5, 14], ['CLIFF', 31, 13, 32, 14], ['CLIFF', 13, 3, 14, 5], ['CLIFF', 22, 3, 23, 5],
        ['WATER', 14, 29, 15, 30], ['WATER', 21, 29, 22, 30]],
      scenery: [
        ...[[15, 25], [21, 25], [16, 20], [20, 20], [9, 17], [27, 17], [14, 10], [22, 10]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[17, 25], [19, 25], [12, 14], [24, 14], [15, 9], [21, 9]].map(([x, y]) => ['t_torch', x, y]),
        ['o_chest', 5, 7], ['o_coins', 7, 7], ['o_gold_ore', 9, 8], ['o_diamond', 5, 11], ['o_crystal', 9, 11], ['o_statue', 6, 9],
        ['o_chest', 31, 7], ['o_coins', 29, 7], ['o_gold_ore', 27, 8], ['o_diamond', 31, 11], ['o_crystal', 27, 11], ['o_statue', 30, 9],
        ['t_statue', 7, 16], ['t_statue', 29, 16], ['o_coins', 12, 18], ['o_coins', 24, 18], ['t_banner', 16, 3], ['t_banner', 20, 3]],
      links: [[18, 30, 'Return to Ryuudou Temple', 'ryuudou', 'lm_portal', 'lm_portal', null, [26, 10]]],
      fights: [
        { key: 'iskandar', x: 29, y: 10, card: 'Iskandar', title: 'Rider · Iskandar', level: 5, sprite: 'sc_juggernaut' },
        { key: 'lancelot', x: 18, y: 15, card: 'Lancelot', title: 'Berserker · Lancelot', level: 6, sprite: 'sc_bloodknight',
          victory: 'The Black Knight falls. The King’s throne room is open.' },
        { key: 'gilgamesh', x: 18, y: 6, card: 'Gilgamesh', title: 'Gilgamesh, King of Heroes', level: 7, boss: true, requires: 'lancelot',
          // Gilgamesh is a tier 7 card, so on his own he falls in a round or two; his portal-boss tactics and extra HP
          // (hpMult, read by buildEncounter) put him near Sukuna and Kaido in AI-vs-AI runs.
          mechanics: ['DAMAGE_CHECK', 'ENRAGE', 'OVERWHELMING_POWER'], hpMult: 1.4,
          sprite: 'cls_SUMMONER', victory: 'Gilgamesh closes the Gate of Babylon. The golden vaults fall quiet.' },
      ],
      labels: [[18, 31, 'Gate of Babylon'], [18, 20, 'Treasury Gallery'], [7, 5, 'West Vault'], [29, 5, 'East Vault'], [18, 2, 'Throne of the King']],
    },
  });
  // ── end Fate campaign ──


  // ── Fairy Tail campaign: Magnolia → Magnolia Woods → The Alvarez Throne ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. Natsu, Zancrow, Invel Yura and Zeref use their cards' own sprites (cd_<card>, js/lpc_named_data.js);
  // the Forest Vulcan is a plain monster and keeps an atlas sprite.
  campaigns.push({ start: 'magnolia', name: 'Fairy Tail', universe: 'Fairy Tail', icon: 'sign_guild', detail: 'Magnolia · Magnolia Woods · The Alvarez Throne' });
  grouped.push(['magnolia', 'magnoliawoods', 'alvarez']);
  Object.assign(areas, {
    magnolia: {
      name: 'Magnolia', size: [37, 30], spawn: [12, 23], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 5, 12, 24, 24], ['PLAZA', 10, 4, 20, 10], ['ROAD', 13, 4, 15, 24], ['ROAD', 4, 17, 33, 19],
        ['WATER', 26, 2, 28, 16], ['WATER', 26, 20, 28, 27], ['BRIDGE', 26, 17, 28, 19]],
      houses: [[11, 4, 9, 5, 'Fairy Tail Guild Hall', 'timber', 34], [4, 5, 5, 5, 'Kardia Cathedral', 'marble', 32],
        [5, 20, 4, 3, 'Guild Infirmary', 'timber', 22], [19, 20, 5, 3, 'Magnolia Market', 'timber', 24],
        [30, 6, 4, 4, 'Canal Street Rooms', 'timber', 24]],
      portal: [10, 24], medic: [10, 21], guide: [14, 22, 'Guild Bartender', 'npc_barmaid',
        'A dark guild has set up camp in Magnolia Woods, past the east bridge. Beat their leader and the road to Alvarez opens.'],
      scenery: [['t_lamp', 12, 13], ['t_lamp', 18, 13], ['t_lamp', 12, 16], ['t_lamp', 18, 16], ['t_fountain', 17, 14],
        ['t_banner', 11, 9], ['t_banner', 19, 9], ['sign_guild', 12, 10], ['t_bench', 21, 15], ['f_crate', 24, 21],
        ['map_outskirts_a', 3, 13], ['map_outskirts_a', 23, 11], ['map_outskirts_a', 31, 13], ['map_outskirts_e', 32, 23],
        ['map_outskirts_a', 24, 6], ['t_lamp', 25, 16], ['t_lamp', 29, 16]],
      links: [[33, 18, 'Take the east road into Magnolia Woods', 'magnoliawoods', 'lm_gate', 'lm_tower']],
      fights: [{ key: 'brawl', x: 17, y: 10, name: 'Natsu Dragneel', title: 'Guild Hall Brawl', cls: 'MAGE', element: 'FIRE', level: 3,
        sprite: 'cd_Natsu Dragneel', repeat: true }],
      labels: [[15, 3, 'Fairy Tail Guild'], [6, 4, 'Kardia Cathedral'], [15, 15, 'Magnolia Square'], [31, 16, 'East Bridge']],
    },
    magnoliawoods: {
      name: 'Magnolia Woods', size: [39, 29], spawn: [5, 22], look: 'field', biome: 'grove', base: 'GROUND',
      floor: [['PLAZA', 3, 19, 8, 25], ['ROAD', 4, 21, 18, 23], ['ROAD', 16, 10, 18, 23], ['ROAD', 16, 10, 31, 12],
        ['PLAZA', 27, 5, 35, 12], ['WATER', 20, 15, 26, 22], ['CLIFF', 6, 5, 13, 9], ['CLIFF', 21, 3, 25, 7], ['CLIFF', 30, 16, 35, 22]],
      scenery: [
        ...[[10, 13], [12, 16], [6, 14], [3, 10], [19, 5], [28, 15], [33, 25], [25, 25], [14, 26], [36, 15],
          [20, 25], [10, 26], [14, 6], [3, 4], [36, 4], [24, 12]].map(([x, y], i) => [`map_outskirts_${'abac'[i % 4]}`, x, y]),
        ['lm_campfire', 6, 24], ['f_crate', 3, 20], ['t_torch', 28, 6], ['t_torch', 35, 6], ['t_torch', 28, 11], ['o_boulder', 19, 19]],
      guide: [8, 22, 'Guild Scout', 'npc_guard',
        'The dark guild’s leader holds the clearing to the northeast. Beat him and the border crossing to Alvarez is ours.'],
      links: [[4, 23, 'Return to Magnolia', 'magnolia', 'lm_portal', 'lm_portal', null, [32, 18]],
        [34, 8, 'Cross the border into Alvarez', 'alvarez', 'lm_portal', 'lm_keep', 'zancrow']],
      fights: [{ key: 'vulcan', x: 12, y: 21, name: 'Forest Vulcan', cls: 'MONSTROSITY', element: 'PHYSICAL', level: 2, sprite: 'en_Yeti Brute' },
        { key: 'zancrow', x: 30, y: 8, name: 'Zancrow', cls: 'MAGE', element: 'DARK', level: 4, sprite: 'cd_Zancrow',
          victory: 'Zancrow is beaten. The border crossing to Alvarez is open.' }],
      labels: [[6, 18, 'Trailhead'], [23, 14, 'Woodland Pond'], [31, 4, 'Dark Guild Camp']],
    },
    alvarez: {
      name: 'The Alvarez Throne', roomFloor: 'stone', size: [37, 31], spawn: [18, 26], look: 'palace', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 13, 22, 23, 28], ['FLOOR', 16, 14, 20, 23], ['FLOOR', 8, 13, 28, 18], ['FLOOR', 12, 4, 24, 12],
        ['PLAZA', 15, 5, 21, 9], ['CLIFF', 8, 13, 10, 14], ['CLIFF', 26, 13, 28, 14], ['CLIFF', 12, 4, 14, 6], ['CLIFF', 22, 4, 24, 6]],
      scenery: [
        ...[[14, 24], [22, 24], [16, 20], [20, 20], [11, 16], [25, 16], [14, 11], [22, 11]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[15, 23], [21, 23], [12, 14], [24, 14], [14, 8], [22, 8]].map(([x, y]) => ['t_torch', x, y]),
        ['t_banner', 16, 4], ['t_banner', 20, 4]],
      links: [[18, 28, 'Return to Magnolia Woods', 'magnoliawoods', 'lm_portal', 'lm_portal', null, [33, 9]]],
      fights: [{ key: 'invel', x: 18, y: 16, name: 'Invel Yura', cls: 'MAGE', element: 'ICE', level: 5, sprite: 'cd_Invel Yura',
          victory: 'The emperor’s shield has fallen. The throne room is open.' },
        // Dark Zeref fights as his own card (stats, Death Orb moves, Ankhseram enhancer, affinities); the knight sprite is a stand-in.
        { key: 'zeref', x: 18, y: 6, card: 'Dark Zeref', level: 7, boss: true, requires: 'invel',
          sprite: 'cd_Dark Zeref', victory: 'Zeref is defeated. The Alvarez Throne stands empty.' }],
      labels: [[18, 29, 'Imperial Gate'], [18, 19, 'Hall of the Shields'], [18, 3, 'The Alvarez Throne']],
    },
  });
  // ── end Fairy Tail campaign ──
  // ── Persona campaign: Iwatodai → Tartarus → Tartarus Summit (Nyx) ──
  // One self-contained block (pushed onto the shared tables) so other campaigns can be added beside it in any order.
  // Persona has no cd_ fighter art yet: card fights borrow a monster sprite (en_*) or a class sprite (cls_*) through `sprite`.
  // Tartarus reuses the Infinity Castle idea: separate floor blocks joined by shifting stairs (`jumps`).
  campaigns.push({ start: 'iwatodai', name: 'Persona', universe: 'Persona', icon: 'f_clock', detail: 'Iwatodai · Tartarus · Tartarus Summit' });
  grouped.push(['iwatodai', 'tartarus', 'summit']);
  Object.assign(areas, {
    iwatodai: {
      name: 'Iwatodai', size: [37, 30], spawn: [18, 25], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 11, 3, 25, 11], ['WATER', 27, 3, 34, 10], ['PLAZA', 3, 12, 10, 23], ['PLAZA', 24, 13, 34, 24],
        ['PLAZA', 13, 24, 23, 27], ['ROAD', 17, 11, 19, 27], ['ROAD', 3, 18, 33, 20]],
      houses: [[13, 3, 11, 4, 'Gekkoukan High', 'concrete', 36], [4, 12, 5, 4, 'Iwatodai Dorm', 'concrete', 28],
        [27, 13, 6, 4, 'Paulownia Mall', 'neon', 26], [28, 22, 4, 3, 'Iwatodai Station', 'concrete', 22]],
      portal: [15, 25], medic: [21, 25], guide: [16, 23, 'S.E.E.S. Leader', 'cls_SWORDSMAN',
        'At midnight the Dark Hour begins and everyone else turns into a coffin. A shadow is clawing at the dorm. Beat it, and the school gate opens onto Tartarus.'],
      scenery: [['t_lamp', 16, 13], ['t_lamp', 20, 13], ['t_lamp', 16, 21], ['t_lamp', 20, 21], ['f_clock', 12, 4],
        ['persona_coffin', 12, 9], ['persona_coffin', 24, 9], ['persona_coffin', 14, 22], ['persona_coffin', 22, 22],
        ['persona_coffin', 26, 22], ['persona_coffin', 9, 22], ['anime_neon', 26, 17], ['anime_neon', 33, 17],
        ['t_bench', 22, 12], ['t_bench', 10, 21],
        ...[[4, 4], [7, 7], [9, 10], [3, 26], [8, 26], [26, 27], [33, 27], [31, 11]].map(([x, y]) => ['map_outskirts_a', x, y])],
      links: [[18, 8, 'Enter Tartarus at the Dark Hour', 'tartarus', 'lm_tower', 'lm_tower', 'magician']],
      fights: [
        { key: 'spar', x: 8, y: 21, card: 'Akihiko Sanada', title: 'Training with Akihiko', level: 2, repeat: true, sprite: 'cls_FIGHTER' },
        { key: 'magician', x: 9, y: 14, name: 'Magician Shadow', cls: 'MONSTROSITY', element: 'DARK', level: 3, sprite: 'en_Shade Stalker',
          victory: 'The shadow fades. Midnight strikes, and Tartarus rises where Gekkoukan High stood.' },
      ],
      labels: [[18, 2, 'Gekkoukan High'], [6, 11, 'Iwatodai Dorm'], [30, 12, 'Paulownia Mall'], [30, 25, 'Iwatodai Station'], [24, 19, 'Main Street']],
    },
    tartarus: {
      name: 'Tartarus', roomFloor: 'stone', size: [37, 33], spawn: [8, 27], look: 'alien', biome: 'cave', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 4, 21, 14, 29], ['ROAD', 7, 23, 11, 28], ['FLOOR', 16, 12, 25, 19], ['ROAD', 18, 14, 23, 17],
        ['FLOOR', 26, 3, 34, 11], ['ROAD', 28, 5, 32, 9], ['FLOOR', 3, 3, 11, 10],
        ['WALL', 4, 21, 6, 21], ['WALL', 12, 21, 14, 21], ['WALL', 16, 12, 17, 12], ['WALL', 24, 12, 25, 12],
        ['WALL', 26, 3, 27, 3], ['WALL', 33, 3, 34, 3], ['WALL', 3, 3, 4, 3], ['WALL', 10, 3, 11, 3]],
      scenery: [['f_clock', 9, 22], ['o_pillar', 5, 23], ['o_pillar', 13, 25], ['o_pillar', 5, 27], ['t_torch', 6, 22], ['t_torch', 12, 22],
        ['o_pillar', 16, 14], ['o_pillar', 25, 18], ['t_torch', 20, 12], ['persona_coffin', 25, 15],
        ['t_torch', 28, 4], ['t_torch', 34, 8], ['o_pillar', 26, 7], ['o_pillar', 34, 5],
        ['o_skull', 4, 9], ['o_bone', 7, 4], ['t_torch', 3, 5]],
      links: [[8, 29, 'Leave Tartarus', 'iwatodai', 'lm_portal', 'lm_portal', null, [18, 9]],
        [33, 5, 'Climb to the summit', 'summit', 'lm_portal', 'lm_portal', 'strega']],
      jumps: [[13, 22, 17, 17], [16, 18, 12, 23], [24, 13, 28, 10], [27, 11, 23, 13], [17, 13, 9, 9], [10, 10, 18, 13]],
      fights: [
        { key: 'maya', x: 21, y: 15, name: 'Cowardly Maya', cls: 'ASSASSIN', element: 'DARK', level: 3, sprite: 'en_Chrono Wraith' },
        { key: 'strega', x: 30, y: 7, card: 'Strega', level: 5, requires: 'maya', sprite: 'en_Syndicate Gunner',
          victory: 'Strega pulls back into the dark. The stairs to the summit are open.' },
        { key: 'reaper', x: 6, y: 6, card: 'The Reaper', level: 8, sprite: 'en_Grave Knight',
          victory: 'The Reaper is beaten, and the rattling chains go quiet.' },
      ],
      labels: [[9, 20, 'Entrance Hall'], [20, 11, 'Thebel Block'], [30, 2, 'Arqa Block'], [7, 2, 'Reaper’s Corridor']],
    },
    summit: {
      name: 'Tartarus Summit', roomFloor: 'stone', size: [31, 27], spawn: [15, 23], look: 'palace', biome: 'rift', base: 'VOID',
      floor: [['FLOOR', 11, 19, 19, 25], ['BRIDGE', 14, 13, 16, 18], ['PLAZA', 7, 4, 23, 12], ['CLIFF', 7, 4, 8, 5], ['CLIFF', 22, 4, 23, 5]],
      scenery: [['persona_moon', 15, 2], ['t_torch', 9, 11], ['t_torch', 21, 11], ['o_pillar', 10, 7], ['o_pillar', 20, 7],
        ['persona_coffin', 12, 21], ['persona_coffin', 18, 21], ['t_torch', 12, 24], ['t_torch', 18, 24]],
      links: [[15, 25, 'Descend into Tartarus', 'tartarus', 'lm_portal', 'lm_portal', null, [32, 6]]],
      fights: [
        { key: 'thanatos', x: 15, y: 10, card: 'Thanatos', level: 6, sprite: 'en_Bone Colossus',
          victory: 'Death steps aside. Nyx is coming down from the moon.' },
        { key: 'nyx', x: 15, y: 6, card: 'Nyx', level: 7, boss: true, requires: 'thanatos', sprite: 'en_Morrigan, Queen of Ends',
          victory: 'Nyx is sealed away. The Dark Hour ends, and the moon shrinks back to its normal size.' },
      ],
      labels: [[15, 18, 'Last Stair'], [15, 3, 'Tartarus Summit']],
    },
  });
  // ── end Persona campaign ──

  // ── Fullmetal Alchemist campaign: Central City → Xerxes Ruins → The Gate of Truth ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. FMA card fights use each card's own sprite (cd_<card>, baked from sprite builder parts in js/lpc_named_data.js).
  // The desert uses the field look's sand road as open ground, and egypt_* props draw the Ancient Egypt pack art.
  campaigns.push({ start: 'centralcity', name: 'Fullmetal Alchemist', universe: 'Full Metal Alchemist', icon: 'lm_obelisk',
    detail: 'Central City · Xerxes Ruins · The Gate of Truth' });
  grouped.push(['centralcity', 'xerxes', 'truthgate']);
  Object.assign(areas, {
    centralcity: {
      name: 'Central City', size: [37, 30], spawn: [18, 26], look: 'city', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 3, 26, 10], ['ROAD', 17, 8, 19, 27], ['ROAD', 3, 15, 33, 17], ['PLAZA', 4, 19, 13, 25],
        ['ROAD', 13, 21, 17, 22], ['ROAD', 19, 23, 27, 24], ['PLAZA', 27, 19, 34, 25]],
      houses: [[12, 4, 13, 4, 'Central Command', 'marleyBrick', 38], [4, 9, 5, 4, 'State Military Library', 'mariaBrick', 28],
        [28, 9, 5, 4, 'Central Hotel', 'mariaBrick', 26], [29, 20, 5, 3, 'Central Station', 'concrete', 24]],
      portal: [15, 26], medic: [21, 26], guide: [16, 24, 'Military Police Officer', 'npc_police',
        'A suit of armor has been attacking people on the west street, and a woman in black was seen by the station. Stop them both and the train east to the desert is yours.'],
      scenery: [
        ...[[3, 4], [7, 4], [28, 4], [33, 5], [3, 20], [24, 20], [33, 12], [10, 13], [24, 13], [3, 27], [33, 27], [12, 27]]
          .map(([x, y]) => ['map_outskirts_a', x, y]),
        ['t_fountain', 18, 12], ['t_statue', 13, 9], ['t_statue', 23, 9], ['t_banner', 12, 8], ['t_banner', 24, 8],
        ['t_lamp', 16, 14], ['t_lamp', 20, 14], ['t_lamp', 16, 18], ['t_lamp', 20, 18], ['t_lamp', 8, 14], ['t_lamp', 28, 14],
        ['t_bench', 6, 24], ['f_crate', 27, 21], ['f_barrel', 34, 24], ['t_signpost', 26, 22]],
      links: [[31, 24, 'Take the train east to the desert', 'xerxes', 'anime_train', 'lm_tower', 'lust']],
      fights: [
        { key: 'spar', x: 9, y: 21, card: 'Alex Louis Armstrong', title: 'Sparring with Major Armstrong', level: 2, repeat: true, sprite: 'cd_Alex Louis Armstrong' },
        { key: 'barry', x: 6, y: 16, card: 'Barry the Chopper', level: 2, sprite: 'cd_Barry the Chopper',
          victory: 'Barry’s armor falls apart in the street. The west side of the city is safe again.' },
        { key: 'lust', x: 30, y: 16, card: 'Lust', level: 3, requires: 'barry', sprite: 'cd_Lust',
          victory: 'Lust is gone. The station platform is clear, and the train east is waiting.' },
      ],
      labels: [[18, 2, 'Central Command'], [6, 8, 'State Military Library'], [11, 16, 'Central Avenue'], [31, 18, 'Central Station'], [8, 18, 'Training Yard']],
    },
    xerxes: {
      name: 'Xerxes Ruins', size: [39, 31], spawn: [6, 24], look: 'field', biome: 'ember', waterBiome: 'coast', base: 'GROUND',
      floor: [['ROAD', 2, 2, 36, 28], ['PLAZA', 3, 21, 10, 27], ['GROUND', 14, 20, 21, 26], ['WATER', 16, 22, 19, 24],
        ['PLAZA', 22, 3, 34, 14], ['CLIFF', 22, 3, 24, 4], ['CLIFF', 32, 3, 34, 5], ['CLIFF', 22, 12, 23, 14], ['CLIFF', 33, 12, 34, 14],
        ['CLIFF', 3, 9, 5, 11], ['CLIFF', 12, 9, 13, 12], ['CLIFF', 30, 19, 34, 23]],
      medic: [9, 26], guide: [8, 22, 'Xingese Traveller', 'npc_scholar',
        'This whole city was once turned into one giant transmutation circle. Scar is hunting alchemists in the ruins, and Kimblee holds the old circle at the center. Get past them and the circle will open.'],
      scenery: [
        ['egypt_pyramid', 7, 5], ['egypt_pyramid', 15, 4], ['egypt_pillar', 26, 6], ['egypt_pillar', 30, 6], ['egypt_pillar', 26, 11],
        ['egypt_pillar', 30, 11], ['egypt_pillar', 4, 22], ['egypt_vase', 10, 22], ['egypt_vase', 25, 13], ['egypt_vase', 31, 4],
        ['map_ember_a', 12, 17], ['map_ember_a', 3, 16], ['map_ember_a', 35, 17], ['map_ember_a', 24, 26], ['map_ember_a', 33, 27],
        ['map_ember_c', 9, 14], ['map_ember_c', 19, 10], ['map_ember_c', 27, 17], ['map_ember_d', 21, 15], ['map_ember_d', 13, 27],
        ['map_outskirts_e', 15, 21], ['map_outskirts_e', 20, 25], ['o_rubble', 28, 13], ['o_rubble', 24, 9], ['o_rubble', 33, 9],
        ['lm_campfire', 5, 26], ['f_crate', 3, 27]],
      links: [[4, 25, 'Take the train back to Central City', 'centralcity', 'anime_train', 'lm_tower', null, [31, 23]],
        [28, 6, 'Step into the old transmutation circle', 'truthgate', 'lm_portal', 'lm_portal', 'kimblee']],
      fights: [
        { key: 'zampano', x: 13, y: 15, card: 'Zampano', level: 3, sprite: 'cd_Zampano' },
        { key: 'scar', x: 24, y: 18, card: 'Scar', level: 4, sprite: 'cd_Scar' },
        { key: 'kimblee', x: 28, y: 9, card: 'Solf J. Kimblee', level: 5, requires: 'scar', sprite: 'cd_Solf J. Kimblee',
          victory: 'Kimblee is down. Under your feet, the old circle in the ruins starts to glow.' },
      ],
      labels: [[6, 20, 'Rail Camp'], [17, 19, 'Oasis'], [28, 2, 'Xerxes Ruins'], [11, 3, 'Old Tombs']],
    },
    truthgate: {
      name: 'The Gate of Truth', size: [33, 29], spawn: [16, 24], look: 'dunes', biome: 'frost', base: 'GROUND',
      floor: [['PLAZA', 15, 6, 17, 25], ['PLAZA', 11, 12, 21, 18], ['PLAZA', 12, 5, 20, 7]],
      houses: [[13, 2, 7, 3, 'The Gate of Truth', 'marleyBrick', 46]],
      scenery: [['o_rune', 11, 12], ['o_rune', 21, 12], ['o_rune', 11, 18], ['o_rune', 21, 18], ['o_rune', 13, 15], ['o_rune', 19, 15],
        ['o_pillar', 12, 5], ['o_pillar', 20, 5], ['o_crystal', 6, 8], ['o_crystal', 26, 8], ['o_crystal', 6, 22], ['o_crystal', 26, 22]],
      links: [[16, 26, 'Return to the Xerxes Ruins', 'xerxes', 'lm_portal', 'lm_portal', null, [28, 8]]],
      fights: [
        { key: 'father', x: 16, y: 15, card: 'Father', level: 6, sprite: 'cd_Father',
          victory: 'Father’s body cracks apart. Behind him, the gate stands open.' },
        { key: 'truth', x: 16, y: 7, card: 'Truth', level: 7, boss: true, requires: 'father', sprite: 'cd_Truth',
          victory: 'Truth grins and steps aside. The gate closes, and you leave with everything you brought.' },
      ],
      labels: [[16, 27, 'Edge of the White'], [16, 11, 'Transmutation Circle'], [16, 1, 'The Gate of Truth']],
    },
  });
  // ── end Fullmetal Alchemist campaign ──

  const souls = root.AVSoulsJourney;
  if (souls) {
    campaigns.push(souls.campaign);
    grouped.push(souls.keys);
    Object.assign(areas, souls.areas);
  }

  // ── Soul Eater campaign: Death City → The Witch-Hunt Road → The Kishin's Chamber ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. Soul Eater has no cd_ fighter art yet, so its card fights borrow a class sprite (cls_*)
  // or a monster sprite (en_*) through `sprite`.
  campaigns.push({ start: 'deathcity', name: 'Soul Eater', universe: 'Soul Eater', icon: 'o_skull', detail: 'Death City · The Witch-Hunt Road · The Kishin’s Chamber' });
  grouped.push(['deathcity', 'witchroad', 'kishin']);
  Object.assign(areas, {
    deathcity: {
      name: 'Death City', size: [37, 30], spawn: [12, 23], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 10, 2, 26, 9], ['ROAD', 17, 9, 19, 27], ['ROAD', 4, 15, 33, 17],
        ['PLAZA', 4, 19, 14, 25], ['PLAZA', 22, 19, 32, 25], ['CLIFF', 3, 3, 8, 8], ['CLIFF', 28, 3, 33, 8]],
      houses: [[12, 3, 13, 4, 'Death Weapon Meister Academy', 'gothic', 40], [5, 11, 5, 3, 'Maka and Soul’s Apartment', 'concrete', 24],
        [24, 11, 5, 3, 'Deathbucks Café', 'concrete', 22], [5, 19, 4, 3, 'Academy Infirmary', 'concrete', 22],
        [27, 20, 5, 3, 'Death City Market', 'concrete', 24]],
      portal: [11, 25], medic: [10, 22], guide: [14, 23, 'Death the Kid', 'cls_RANGER',
        'A Kishin egg is loose in the market alley. Collect its soul, then take the east gate out to the witch-hunt road.'],
      scenery: [['hueco_moon', 6, 5], ['t_statue', 11, 8], ['t_statue', 25, 8], ['o_skull', 14, 8], ['o_skull', 22, 8],
        ...[[16, 10], [20, 10], [16, 13], [20, 13], [16, 20], [20, 20], [16, 24], [20, 24]].map(([x, y]) => ['t_lantern', x, y]),
        ['t_lamp', 8, 14], ['t_lamp', 28, 14], ['t_bench', 12, 20], ['t_bench', 24, 24], ['f_crate', 31, 24], ['f_crate', 23, 20],
        ['o_rubble', 30, 19], ['t_banner', 13, 9], ['t_banner', 23, 9]],
      links: [[33, 16, 'Head out on the witch-hunt road', 'witchroad', 'lm_gate', 'lm_tower', 'ripper']],
      fights: [
        { key: 'spar', x: 9, y: 16, card: 'Black Star', title: 'Sparring with Black Star', level: 2, repeat: true, sprite: 'cls_ASSASSIN' },
        { key: 'ripper', x: 29, y: 24, card: 'The Ripper', level: 2, sprite: 'en_Shade Stalker',
          victory: 'The Kishin egg’s soul is collected. The east gate is open.' },
      ],
      labels: [[18, 1, 'Death Weapon Meister Academy'], [18, 12, 'Academy Stairs'], [9, 18, 'West Square'], [27, 18, 'Market Street'], [32, 14, 'City Gate']],
    },
    witchroad: {
      name: 'The Witch-Hunt Road', size: [39, 29], spawn: [5, 22], look: 'sea', biome: 'ruins', base: 'GROUND',
      floor: [['PLAZA', 3, 19, 8, 25], ['ROAD', 4, 21, 20, 23], ['ROAD', 18, 9, 20, 23], ['ROAD', 18, 9, 33, 11],
        ['PLAZA', 28, 4, 35, 12], ['CLIFF', 7, 5, 13, 10], ['CLIFF', 23, 15, 27, 20], ['CLIFF', 30, 17, 35, 23]],
      houses: [[29, 4, 5, 3, 'Witches’ Hideout', 'gothic', 26]],
      medic: [6, 24], guide: [7, 21, 'Maka Albarn', 'cls_FIGHTER',
        'Medusa’s coven is camped where this road ends. Get past Free and Mosquito and we can stop them before they wake the Kishin.'],
      scenery: [['lm_campfire', 4, 20], ['f_crate', 3, 24], ['o_boulder', 14, 19], ['o_boulder', 22, 25], ['o_skeleton', 10, 25],
        ['o_bone', 15, 25], ['o_skull', 22, 7], ['o_skull', 26, 13], ['o_rubble', 16, 13], ['o_boulder', 3, 13], ['o_boulder', 36, 15],
        ['map_outskirts_e', 12, 15], ['map_outskirts_e', 24, 4], ['map_outskirts_e', 33, 26], ['map_outskirts_e', 5, 4],
        ['f_cauldron', 31, 9], ['o_rune', 34, 11], ['t_torch', 28, 7], ['t_torch', 35, 7], ['t_torch', 28, 12]],
      links: [[4, 23, 'Return to Death City', 'deathcity', 'lm_portal', 'lm_portal', null, [32, 16]],
        [34, 8, 'Descend into the Kishin’s Chamber', 'kishin', 'lm_portal', 'lm_tower', 'mosquito']],
      fights: [
        { key: 'eruka', x: 12, y: 22, card: 'Eruka Frog', level: 3, sprite: 'cls_SUMMONER' },
        { key: 'free', x: 19, y: 15, card: 'Free', level: 4, sprite: 'en_Frost Wolf' },
        { key: 'mosquito', x: 26, y: 10, card: 'Mosquito', level: 5, requires: 'free', sprite: 'en_Harpy',
          victory: 'Mosquito falls back to the hideout. The way down to the Kishin’s chamber is open.' },
      ],
      labels: [[5, 18, 'Trailhead Camp'], [19, 7, 'Dry Wash'], [31, 2, 'Coven Camp']],
    },
    kishin: {
      name: 'The Kishin’s Chamber', roomFloor: 'stone', size: [33, 30], spawn: [16, 25], look: 'hell', biome: 'rift', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 12, 22, 20, 27], ['FLOOR', 15, 16, 17, 22], ['FLOOR', 7, 10, 25, 16], ['FLOOR', 12, 3, 20, 10],
        ['PLAZA', 14, 4, 18, 8], ['CLIFF', 7, 10, 9, 11], ['CLIFF', 23, 10, 25, 11], ['CLIFF', 12, 3, 13, 4], ['CLIFF', 19, 3, 20, 4]],
      scenery: [
        ...[[13, 23], [19, 23], [10, 14], [22, 14], [13, 9], [19, 9]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[14, 26], [18, 26], [11, 12], [21, 12], [14, 6], [18, 6]].map(([x, y]) => ['t_torch', x, y]),
        ['o_skull', 8, 15], ['o_skull', 24, 15], ['o_bone', 12, 15], ['o_bone', 20, 15], ['o_rune', 15, 4], ['o_rune', 17, 4]],
      links: [[16, 27, 'Climb back to the witch-hunt road', 'witchroad', 'lm_portal', 'lm_portal', null, [32, 9]]],
      fights: [
        { key: 'medusa', x: 16, y: 12, card: 'Medusa Gorgon', level: 6, sprite: 'en_Morrigan, Queen of Ends',
          victory: 'Medusa’s snakes go still. Only the Kishin is left.' },
        { key: 'asura', x: 16, y: 5, card: 'Asura', level: 7, boss: true, requires: 'medusa', sprite: 'en_Star Eater',
          victory: 'Asura is sealed again, and the madness drains out of the chamber. Death City sleeps under a grinning moon.' },
      ],
      labels: [[16, 21, 'Black Blood Stair'], [16, 17, 'Hall of Madness'], [16, 2, 'The Kishin’s Seal']],
    },
  });
  // ── end Soul Eater campaign ──
  // ── God of War campaign: The Aegean Shore → The Mountain Path → Mount Olympus ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. Every fight shows its own card art (`cd_<card>`, built from the sprite builder's parts by
  // tools/build_named_sprites.js), and the guides are named sprites too (`nm_*`). Ares and Cronos shrug off plain
  // blows, so both sit off the main road as optional fights; Hades holds the stair and Poseidon guards Zeus.
  campaigns.push({ start: 'aegean', name: 'God of War', universe: 'God Of War', icon: 'o_statue', detail: 'The Aegean Shore · The Mountain Path · Mount Olympus' });
  grouped.push(['aegean', 'mountainpath', 'olympus']);
  Object.assign(areas, {
    aegean: {
      name: 'The Aegean Shore', size: [37, 30], spawn: [10, 21], look: 'sea', biome: 'coast', base: 'GROUND',
      floor: [['PLAZA', 10, 3, 26, 9], ['ROAD', 17, 9, 19, 19], ['ROAD', 4, 17, 34, 19], ['PLAZA', 4, 20, 13, 23],
        ['WATER', 2, 24, 34, 27], ['BRIDGE', 8, 24, 9, 26], ['BRIDGE', 32, 24, 33, 26], ['CLIFF', 3, 3, 8, 8], ['CLIFF', 28, 3, 33, 8]],
      houses: [[13, 3, 11, 4, 'Temple of Athena', 'marble', 40], [4, 11, 5, 3, 'Oracle’s House', 'sandstone', 24],
        [27, 11, 5, 3, 'Spartan Barracks', 'timber', 24], [26, 20, 5, 3, 'Fishermen’s Market', 'timber', 22]],
      portal: [5, 22], medic: [7, 21], guide: [12, 21, 'Athena', 'nm_Athena',
        'Medusa has turned the mountain road to stone. Break her gaze, then climb to Olympus. Zeus will not let you in without a fight.'],
      scenery: [['egypt_pillar', 11, 4], ['egypt_pillar', 25, 4], ['egypt_pillar', 11, 8], ['egypt_pillar', 25, 8],
        ['t_statue', 15, 8], ['t_statue', 21, 8], ['t_torch', 16, 10], ['t_torch', 20, 10], ['t_torch', 16, 16], ['t_torch', 20, 16],
        ['egypt_vase', 13, 23], ['egypt_vase', 4, 23], ['egypt_vase', 9, 14], ['f_crate', 31, 23], ['f_crate', 25, 22],
        ['o_statue', 32, 15], ['o_boulder', 33, 13], ['o_boulder', 24, 13], ['map_outskirts_a', 3, 13], ['map_outskirts_a', 14, 13],
        ['map_outskirts_e', 22, 23], ['map_outskirts_e', 33, 10]],
      links: [[34, 18, 'Take the mountain path to Olympus', 'mountainpath', 'lm_gate', 'lm_tower', 'medusa']],
      fights: [
        { key: 'spar', x: 6, y: 18, card: 'God Of War', title: 'Sparring with Kratos', level: 2, repeat: true, sprite: 'cd_God Of War' },
        { key: 'medusa', x: 30, y: 15, card: 'Medusa', level: 3, sprite: 'cd_Medusa',
          victory: 'Medusa’s gaze breaks. The stone travellers on the road wake up, and the mountain gate is open.' },
      ],
      labels: [[18, 1, 'Temple of Athena'], [18, 12, 'Temple Steps'], [8, 19, 'Harbor Road'], [30, 10, 'Gorgon’s Rocks'], [33, 16, 'Mountain Gate']],
    },
    mountainpath: {
      name: 'The Mountain Path', size: [39, 31], spawn: [5, 25], look: 'field', biome: 'highlands', base: 'GROUND',
      floor: [['PLAZA', 3, 23, 9, 27], ['ROAD', 4, 24, 24, 26], ['ROAD', 22, 16, 24, 26], ['ROAD', 10, 16, 24, 18],
        ['ROAD', 10, 8, 12, 18], ['ROAD', 10, 8, 30, 10], ['PLAZA', 28, 3, 35, 11],
        ['CLIFF', 3, 12, 8, 20], ['CLIFF', 14, 11, 20, 14], ['CLIFF', 14, 20, 20, 22], ['CLIFF', 27, 13, 35, 19]],
      houses: [[4, 3, 5, 3, 'Hephaestus’ Forge', 'sandstone', 24]],
      medic: [7, 24], guide: [8, 25, 'Hephaestus', 'nm_Hephaestus',
        'Ares and Cronos both shrug off plain blows. Bring magic or fire for them, or just walk past. Hades holds the stair to Olympus.'],
      scenery: [['lm_campfire', 5, 23], ['f_crate', 3, 27], ['o_boulder', 13, 21], ['o_boulder', 26, 21], ['o_boulder', 21, 6],
        ['map_frost_a', 15, 5], ['map_frost_a', 20, 4], ['map_frost_b', 34, 23], ['map_frost_a', 30, 27], ['map_frost_c', 13, 28],
        ['map_frost_a', 3, 10], ['map_frost_b', 25, 3], ['egypt_pillar', 26, 12], ['egypt_pillar', 13, 6], ['o_rubble', 25, 6],
        ['t_torch', 29, 7], ['t_torch', 29, 11], ['t_torch', 31, 4], ['t_torch', 35, 4], ['o_statue', 32, 9], ['o_rune', 6, 9]],
      links: [[3, 26, 'Return to the Aegean shore', 'aegean', 'lm_portal', 'lm_portal', null, [32, 18]],
        [33, 4, 'Climb the stair to Mount Olympus', 'olympus', 'lm_gate', 'lm_tower', 'hades']],
      fights: [
        { key: 'cronos', x: 30, y: 24, card: 'Cronos', level: 4, sprite: 'cd_Cronos',
          victory: 'Cronos sinks back into the rock. The titan will sleep a while longer.' },
        { key: 'ares', x: 6, y: 7, card: 'Ares', level: 5, sprite: 'cd_Ares',
          victory: 'Ares falls, and his altar fire goes out.' },
        { key: 'hades', x: 26, y: 9, card: 'Hades', level: 5, sprite: 'cd_Hades',
          victory: 'Hades drops his chains and sinks back to the Underworld. The stair to Olympus is open.' },
      ],
      labels: [[6, 22, 'Trailhead Camp'], [23, 15, 'Switchbacks'], [6, 10, 'Ares’ Altar'], [31, 22, 'Titan’s Hollow'], [32, 2, 'Olympus Stair']],
    },
    olympus: {
      name: 'Mount Olympus', size: [33, 29], spawn: [16, 24], look: 'dunes', biome: 'frost', base: 'GROUND',
      floor: [['PLAZA', 15, 6, 17, 25], ['PLAZA', 10, 12, 22, 18], ['PLAZA', 11, 4, 21, 8]],
      houses: [[12, 2, 9, 3, 'Pantheon of Zeus', 'marble', 46]],
      scenery: [['egypt_pillar', 11, 6], ['egypt_pillar', 21, 6], ['egypt_pillar', 10, 12], ['egypt_pillar', 22, 12],
        ['egypt_pillar', 10, 18], ['egypt_pillar', 22, 18], ['egypt_pillar', 14, 21], ['egypt_pillar', 18, 21],
        ['t_statue', 13, 15], ['t_statue', 19, 15], ['t_torch', 14, 9], ['t_torch', 18, 9], ['t_torch', 14, 24], ['t_torch', 18, 24],
        ['o_statue', 6, 8], ['o_statue', 26, 8], ['o_statue', 6, 22], ['o_statue', 26, 22], ['egypt_vase', 12, 8], ['egypt_vase', 20, 8]],
      links: [[16, 26, 'Descend the mountain path', 'mountainpath', 'lm_portal', 'lm_portal', null, [31, 7]]],
      fights: [
        { key: 'poseidon', x: 16, y: 15, card: 'Poseidon', level: 6, sprite: 'cd_Poseidon',
          victory: 'Poseidon’s tide breaks against the marble. Only the King of the Gods is left.' },
        { key: 'zeus', x: 16, y: 7, card: 'Zeus', level: 7, boss: true, requires: 'poseidon', sprite: 'cd_Zeus',
          victory: 'Zeus falls from his throne, and the storm over Olympus goes quiet.' },
      ],
      labels: [[16, 27, 'Gates of Olympus'], [16, 11, 'Court of the Gods'], [16, 1, 'Pantheon of Zeus']],
    },
  });
  // ── end God of War campaign ──
  // Each group starts at its campaign's start area, so the order of `grouped` and `campaigns` need not match.
  // ── That Time I Got Reincarnated as a Slime campaign: Tempest → The Forest of Jura → The Walpurgis Council ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. Slime has no cd_ fighter art yet, so its card fights borrow a class sprite (cls_*) or a
  // monster sprite (en_*) through `sprite`; Rimuru, the guide, is the drawn blue slime (mon_slime_blue).
  campaigns.push({ start: 'tempest', name: 'Tempest', universe: 'That Time I Got Reincarnated as a Slime', icon: 'o_crystal',
    detail: 'Tempest · The Forest of Jura · The Walpurgis Council' });
  grouped.push(['tempest', 'jura', 'walpurgis']);
  Object.assign(areas, {
    tempest: {
      name: 'Tempest', size: [37, 30], spawn: [12, 23], look: 'wood', biome: 'grove', base: 'GROUND',
      floor: [['PLAZA', 10, 11, 26, 19], ['ROAD', 17, 8, 19, 27], ['ROAD', 4, 15, 33, 17],
        ['PLAZA', 4, 23, 15, 26], ['WATER', 29, 2, 30, 27], ['BRIDGE', 29, 15, 30, 17], ['CLIFF', 3, 3, 4, 6], ['CLIFF', 32, 3, 33, 8]],
      houses: [[13, 3, 10, 4, 'Rimuru’s Residence', 'wanoHouse', 36], [5, 7, 5, 3, 'Kaijin’s Smithy', 'timber', 24],
        [23, 7, 5, 3, 'Shuna’s Weaving Hall', 'wanoHouse', 22], [5, 19, 4, 3, 'Tempest Hot Spring', 'wanoHouse', 22],
        [22, 21, 5, 3, 'Goblin Quarter', 'timber', 22]],
      portal: [11, 25], medic: [10, 22], guide: [14, 23, 'Rimuru Tempest', 'mon_slime_blue',
        'Welcome to Tempest! Gabiru is waiting at the east bridge to prove himself. Get past him and the road leads into the Forest of Jura, where Clayman’s schemes are stirring up trouble.'],
      scenery: [['t_fountain', 14, 13], ['t_statue', 22, 13], ['t_banner', 16, 9], ['t_banner', 20, 9],
        ...[[16, 10], [20, 10], [16, 20], [20, 20], [16, 25], [20, 25]].map(([x, y]) => ['t_lantern', x, y]),
        ['t_stall', 24, 18], ['t_stall', 12, 18], ['f_barrel', 10, 8], ['f_anvil', 11, 9], ['t_bench', 13, 19], ['f_crate', 27, 24],
        ['map_outskirts_a', 6, 4], ['map_outskirts_b', 27, 4], ['map_outskirts_a', 33, 22], ['map_outskirts_c', 6, 13],
        ['map_outskirts_a', 25, 27], ['map_outskirts_b', 3, 27], ['map_outskirts_e', 33, 12], ['t_reed', 28, 10], ['t_reed', 28, 22]],
      links: [[33, 16, 'Take the road into the Forest of Jura', 'jura', 'lm_gate', 'lm_tower', 'gabiru']],
      fights: [
        { key: 'spar', x: 9, y: 16, card: 'Benimaru', title: 'Sparring with Benimaru', level: 2, repeat: true, sprite: 'cls_SWORDSMAN' },
        { key: 'gabiru', x: 26, y: 19, card: 'Gabiru', level: 2, sprite: 'en_Sand Viper',
          victory: 'Gabiru admits defeat with a flourish. The east bridge into the forest is open.' },
      ],
      labels: [[18, 1, 'Rimuru’s Residence'], [18, 12, 'Central Square'], [9, 22, 'Hot Spring Lane'], [29, 13, 'East Bridge']],
    },
    jura: {
      name: 'The Forest of Jura', size: [39, 29], spawn: [5, 22], look: 'wood', biome: 'grove', base: 'GROUND',
      floor: [['PLAZA', 3, 19, 8, 25], ['ROAD', 4, 21, 20, 23], ['ROAD', 18, 9, 20, 23], ['ROAD', 18, 9, 33, 11],
        ['PLAZA', 28, 4, 35, 12], ['CLIFF', 7, 5, 13, 10], ['WATER', 23, 15, 27, 20], ['CLIFF', 30, 17, 35, 23]],
      houses: [[29, 4, 5, 3, 'Orc Encampment', 'timber', 22]],
      // Geld's Full Body Armorize repels PHYSICAL, RECKLESS and SWORD hits, so the camp sells Move Arms in other elements
      // (owner's rule for Zagred: "the character should use arms or learn different moves"). No ENERGY, PSYCHIC or TIME:
      // Milim absorbs or ignores those.
      armory: { at: [8, 24], name: 'Kaijin', sprite: 'npc_blacksmith', title: 'Kaijin’s Field Forge',
        line: 'Geld’s armor throws punches and sword cuts straight back at you. Take a Move Arm in another element and wear it in Gear → Arms. Use it enough and you keep the move.',
        universe: 'That Time I Got Reincarnated as a Slime', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'special', 'special', 'special', 'basic'],
        elements: ['FIRE', 'ELECTRIC', 'LIFE', 'DEATH', 'DARK', 'WIND', 'WATER', 'EARTH', 'NATURE', 'ROT', 'LIGHT'] },
      medic: [6, 24], guide: [7, 21, 'Treyni', 'cls_HEALER',
        'The Orc Lord’s army has trampled half my forest. Stop Geld, then catch the masked spy who has been feeding Clayman our secrets.'],
      scenery: [['lm_campfire', 4, 20], ['f_crate', 3, 24], ['t_mushroom', 14, 19], ['t_mushroom', 9, 26], ['t_fern', 15, 25],
        ['t_stump', 22, 25], ['t_log', 11, 18], ['t_reed', 22, 15], ['t_reed', 28, 20], ['t_lily', 25, 17],
        ['map_outskirts_a', 12, 15], ['map_outskirts_b', 24, 4], ['map_outskirts_a', 33, 26], ['map_outskirts_c', 5, 4],
        ['map_outskirts_a', 15, 4], ['map_outskirts_b', 3, 13], ['map_outskirts_e', 26, 24], ['map_outskirts_a', 36, 15],
        ['map_outskirts_c', 14, 13], ['map_outskirts_b', 22, 6], ['t_torch', 28, 7], ['t_torch', 35, 7], ['t_torch', 28, 12], ['o_skull', 31, 9]],
      links: [[4, 23, 'Return to Tempest', 'tempest', 'lm_portal', 'lm_portal', null, [32, 16]],
        [34, 8, 'Travel to the Walpurgis Council', 'walpurgis', 'lm_portal', 'lm_tower', 'laplace']],
      fights: [
        { key: 'frey', x: 12, y: 22, card: 'Frey', level: 3, sprite: 'en_Harpy' },
        { key: 'geld', x: 19, y: 15, card: 'Geld', title: 'Geld, the Orc Lord', level: 4, sprite: 'en_Thornback Boar' },
        { key: 'laplace', x: 26, y: 10, card: 'Laplace', level: 5, requires: 'geld', sprite: 'en_Plague Doctor',
          victory: 'Laplace drops a forged invitation and vanishes in a puff of smoke. It names the Walpurgis Council.' },
      ],
      labels: [[5, 18, 'Treyni’s Glade'], [19, 7, 'Orc Trail'], [25, 14, 'Sealed Lake'], [31, 2, 'Orc Encampment']],
    },
    walpurgis: {
      name: 'The Walpurgis Council', roomFloor: 'stone', size: [33, 30], spawn: [16, 25], look: 'palace', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 12, 22, 20, 27], ['FLOOR', 15, 16, 17, 22], ['FLOOR', 7, 10, 25, 16], ['FLOOR', 12, 3, 20, 10],
        ['PLAZA', 14, 4, 18, 8], ['CLIFF', 7, 10, 9, 11], ['CLIFF', 23, 10, 25, 11], ['CLIFF', 12, 3, 13, 4], ['CLIFF', 19, 3, 20, 4]],
      scenery: [
        ...[[13, 23], [19, 23], [10, 14], [22, 14], [13, 9], [19, 9]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[14, 26], [18, 26], [11, 12], [21, 12], [14, 6], [18, 6]].map(([x, y]) => ['t_torch', x, y]),
        ...[[8, 13], [8, 15], [24, 13], [24, 15]].map(([x, y]) => ['f_chair', x, y]),
        ['t_statue', 12, 15], ['t_statue', 20, 15], ['t_banner', 15, 4], ['t_banner', 17, 4]],
      links: [[16, 27, 'Return to the Forest of Jura', 'jura', 'lm_portal', 'lm_portal', null, [32, 9]]],
      fights: [
        { key: 'clayman', x: 16, y: 12, card: 'Clayman', level: 6, sprite: 'en_Director Null',
          victory: 'Clayman’s puppet strings snap. Milim stands up from her seat, and she is grinning.' },
        { key: 'milim', x: 16, y: 5, card: 'Milim Nava', level: 7, boss: true, requires: 'clayman', sprite: 'en_Aurelion, Dragon of Eternity',
          victory: 'Milim laughs, dusts herself off and calls you her best friend. Walpurgis ends with one fewer Demon Lord and a party back in Tempest.' },
      ],
      labels: [[16, 21, 'Council Stair'], [16, 17, 'Hall of Demon Lords'], [16, 2, 'Milim’s Seat']],
    },
  });
  // ── end Slime campaign ──

  // ── Death Note campaign: Kira Task Force HQ → Kanto at Night → The Shinigami Realm (Ryuk) ──
  // Self-contained: it pushes its own campaign, area group and areas together, so it merges beside other campaign
  // blocks in any order. Every card fight and both guides show their own card art (`cd_<card>`, built from the sprite
  // builder's parts by tools/build_named_sprites.js). Godot: one more campaign Resource with three TileMaps.
  campaigns.push({ start: 'taskforcehq', name: 'Death Note', universe: 'Death Note', icon: 'lm_haunted', detail: 'Task Force HQ · Kanto at Night · The Shinigami Realm' });
  grouped.push(['taskforcehq', 'kantonight', 'shinigamirealm']);
  Object.assign(areas, {
    taskforcehq: {
      name: 'Kira Task Force HQ', size: [37, 30], spawn: [18, 26], look: 'city', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 3, 26, 10], ['ROAD', 17, 8, 19, 27], ['ROAD', 3, 15, 33, 17], ['PLAZA', 4, 19, 13, 25],
        ['PLAZA', 23, 19, 33, 25], ['ROAD', 19, 23, 23, 24]],
      houses: [[11, 3, 15, 4, 'Kira Investigation Headquarters', 'concrete', 44], [4, 9, 5, 4, 'National Police Agency', 'concrete', 30],
        [28, 9, 5, 4, 'To-Oh University', 'marble', 28], [5, 19, 4, 3, 'Yagami Residence', 'timber', 22], [28, 19, 5, 2, 'Yotsuba Car Park Office', 'concrete', 20]],
      portal: [15, 26], medic: [21, 26], guide: [16, 24, 'L', 'cd_L',
        'The Yotsuba executive Higuchi is our third Kira, and he is making a run for his car in the east lot. Stop him and the police car can take you into the city.'],
      scenery: [
        ...[[3, 4], [7, 4], [29, 4], [33, 5], [3, 13], [33, 12], [10, 13], [24, 13], [3, 27], [33, 27], [12, 27], [25, 27]]
          .map(([x, y]) => ['map_outskirts_a', x, y]),
        ['t_fountain', 18, 12], ['t_statue', 12, 9], ['t_statue', 24, 9], ['t_banner', 14, 8], ['t_banner', 22, 8],
        ['t_lamp', 16, 14], ['t_lamp', 20, 14], ['t_lamp', 16, 18], ['t_lamp', 20, 18], ['t_lamp', 8, 14], ['t_lamp', 28, 14],
        ['o_car', 25, 22], ['o_car', 32, 24], ['o_police', 26, 25], ['t_bench', 5, 24], ['t_signpost', 22, 18]],
      links: [[33, 16, 'Ride the police car into the city', 'kantonight', 'o_police', 'lm_gate', 'higuchi']],
      fights: [
        { key: 'spar', x: 11, y: 22, card: 'Matsuda Touta', title: 'Drills with Matsuda', level: 2, repeat: true, sprite: 'cd_Matsuda Touta' },
        { key: 'higuchi', x: 30, y: 22, card: 'Higuchi Kyosuke', level: 2, sprite: 'cd_Higuchi Kyosuke',
          victory: 'Higuchi is in handcuffs and his notebook is in an evidence bag. The police car is ready to take you into the city.' },
      ],
      labels: [[18, 2, 'Kira Investigation HQ'], [6, 8, 'National Police Agency'], [30, 8, 'To-Oh University'], [8, 18, 'Yagami Street'],
        [28, 18, 'East Car Park'], [32, 14, 'Expressway']],
    },
    kantonight: {
      name: 'Kanto at Night', size: [39, 30], spawn: [6, 22], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 3, 18, 9, 25], ['ROAD', 4, 21, 33, 23], ['ROAD', 18, 7, 20, 23], ['ROAD', 20, 7, 26, 9],
        ['PLAZA', 26, 3, 35, 12], ['PLAZA', 9, 10, 16, 16], ['ROAD', 16, 13, 18, 14], ['PLAZA', 26, 24, 34, 26]],
      houses: [[10, 10, 6, 3, 'Sakura TV', 'concrete', 32], [28, 3, 6, 3, 'Yellow Box Warehouse', 'gothic', 28],
        [23, 16, 5, 3, 'Yotsuba Group Tower', 'concrete', 40], [4, 10, 4, 3, 'Teru Mikami’s Apartment', 'concrete', 26],
        [28, 24, 5, 2, 'Aoyama Club', 'neon', 22]],
      medic: [6, 25], guide: [8, 21, 'Soichiro Yagami', 'cd_Soichiro Yagami',
        'Kira’s spokeswoman is broadcasting from Sakura TV, and the man who does his killing is on the avenue. Get past them both and meet Kira at the Yellow Box Warehouse.'],
      scenery: [['hueco_moon', 35, 16], ['anime_neon', 12, 17], ['anime_neon', 22, 19], ['anime_neon', 31, 20], ['anime_neon', 9, 8],
        ['t_lamp', 10, 20], ['t_lamp', 16, 20], ['t_lamp', 24, 20], ['t_lamp', 30, 20], ['t_lamp', 17, 10], ['t_lamp', 21, 12],
        ['o_car', 14, 24], ['o_car', 27, 21], ['o_police', 4, 19], ['o_police', 25, 11], ['f_crate', 34, 4], ['f_crate', 27, 4],
        ['f_barrel', 35, 11], ['o_rubble', 33, 26], ['t_bench', 13, 16]],
      links: [[3, 23, 'Drive back to Task Force HQ', 'taskforcehq', 'o_police', 'lm_gate', null, [31, 16]],
        [34, 9, 'Follow Ryuk into the Shinigami Realm', 'shinigamirealm', 'lm_portal', 'lm_portal', 'light']],
      fights: [
        { key: 'takada', x: 14, y: 14, card: 'Kiyomi Takada', level: 3, sprite: 'cd_Kiyomi Takada' },
        { key: 'mikami', x: 24, y: 22, card: 'Teru Mikami', level: 4, sprite: 'cd_Teru Mikami' },
        { key: 'light', x: 30, y: 9, card: 'Light Yagami', level: 5, requires: 'mikami', sprite: 'cd_Light Yagami',
          victory: 'Light’s plan falls apart in the warehouse. Ryuk laughs, and a crack into the Shinigami Realm opens behind the crates.' },
      ],
      labels: [[13, 8, 'Sakura TV'], [25, 14, 'Yotsuba Group'], [31, 1, 'Yellow Box Warehouse'], [6, 16, 'Police Lot'], [30, 27, 'Aoyama'],
        [11, 20, 'Main Avenue']],
    },
    shinigamirealm: {
      name: 'The Shinigami Realm', size: [33, 29], spawn: [16, 24], look: 'dunes', biome: 'abyss', base: 'GROUND',
      floor: [['PLAZA', 13, 21, 19, 26], ['ROAD', 15, 8, 17, 21], ['PLAZA', 8, 12, 24, 17], ['PLAZA', 11, 5, 21, 8],
        ['CLIFF', 8, 12, 9, 13], ['CLIFF', 23, 12, 24, 13], ['CLIFF', 4, 20, 8, 25], ['CLIFF', 24, 19, 28, 24]],
      houses: [[13, 2, 7, 3, 'Throne of the Shinigami King', 'gothic', 44]],
      scenery: [
        ...[[5, 6], [27, 6], [4, 15], [28, 15], [10, 22], [22, 26], [6, 27], [27, 27]].map(([x, y]) => ['map_abyss_e', x, y]),
        ['o_skull', 13, 21], ['o_skull', 19, 21], ['o_bone', 14, 26], ['o_bone', 18, 26], ['o_skeleton', 10, 16], ['o_skeleton', 22, 16],
        ['o_bone', 20, 13], ['o_skull', 11, 13], ['o_pillar', 11, 5], ['o_pillar', 21, 5], ['o_rune', 14, 9], ['o_rune', 18, 9],
        ['t_torch', 12, 7], ['t_torch', 20, 7], ['o_rubble', 7, 9], ['o_rubble', 25, 9]],
      links: [[16, 26, 'Climb back to the human world', 'kantonight', 'lm_portal', 'lm_portal', null, [33, 10]]],
      // Ryuk ignores PHYSICAL, DARK, DEATH, POISON, PSYCHIC, RECKLESS and TIME and heals from BLEED and LIFE, so fist
      // parties need other elements (Alex's rule for Zagred: use arms or learn other moves). This trader sells Move Arms
      // only in elements Ryuk takes in full. No armDrop here: every Death Note foe's Ultimate is DEATH, which Ryuk ignores.
      armory: { at: [19, 23], name: 'Shinigami Bone Trader', sprite: 'npc_merchant', title: 'Shinigami Arms Bazaar',
        line: 'Ryuk laughs off punches and anything with death or darkness in it. Buy a Move Arm in another element and wear it in Gear → Arms. Use it enough and you keep the move.',
        universe: 'Death Note', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'ultimate', 'special', 'special', 'basic'],
        elements: ['FIRE', 'WIND', 'WATER', 'EARTH', 'LIGHT', 'ICE', 'ELECTRIC', 'SWORD', 'GUN', 'RANGED', 'GRAVITY'] },
      fights: [
        { key: 'sidoh', x: 10, y: 15, card: 'Sidoh', level: 5, sprite: 'cd_Sidoh' },
        { key: 'rem', x: 22, y: 14, card: 'Rem', level: 6, sprite: 'cd_Rem',
          victory: 'Rem lowers her notebook and steps aside. Ryuk is waiting by the throne.' },
        { key: 'ryuk', x: 16, y: 6, card: 'Ryuk', level: 7, boss: true, requires: 'rem', sprite: 'cd_Ryuk',
          victory: 'Ryuk tosses you an apple and laughs. “Humans really are interesting.” The notebook stays in the Shinigami Realm.' },
      ],
      labels: [[16, 19, 'Bone Path'], [16, 11, 'Gamblers’ Ring'], [16, 1, 'Dream World']],
    },
  });
  // ── end Death Note campaign ──

  // ── Overlord campaign: E-Rantel → The Great Tomb of Nazarick → The Throne Room of Nazarick ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. Overlord has no cd_ fighter art yet, so its card fights borrow a class sprite (cls_*),
  // a subclass sprite (sc_*) or a monster sprite (en_*) through `sprite`.
  campaigns.push({ start: 'erantel', name: 'Overlord', universe: 'Overlord', icon: 'o_skull',
    detail: 'E-Rantel · The Great Tomb of Nazarick · The Throne Room' });
  grouped.push(['erantel', 'nazarick', 'throneroom']);
  Object.assign(areas, {
    erantel: {
      name: 'E-Rantel', size: [37, 30], spawn: [12, 23], look: 'field', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 2, 26, 9], ['ROAD', 17, 9, 19, 27], ['ROAD', 4, 15, 33, 17],
        ['PLAZA', 4, 19, 14, 25], ['PLAZA', 22, 19, 32, 25], ['CLIFF', 3, 3, 8, 8], ['CLIFF', 28, 3, 33, 8]],
      houses: [[12, 3, 13, 4, 'Adventurers’ Guild', 'timber', 34], [5, 11, 5, 3, 'Bareare Apothecary', 'timber', 24],
        [24, 11, 5, 3, 'Shining Golden Pavilion', 'marble', 26], [5, 19, 4, 3, 'Temple Infirmary', 'marble', 24],
        [27, 20, 5, 3, 'Cemetery Chapel', 'gothic', 24]],
      portal: [11, 25], medic: [10, 22], guide: [14, 23, 'Nfirea Bareare', 'npc_scholar',
        'Zurrernorn cultists are raising the dead in the cemetery. Stop Khajiit, then get past Clementine at the gate. The road east leads to an old tomb nobody comes back from.'],
      scenery: [['t_fountain', 18, 13], ['t_banner', 13, 9], ['t_banner', 23, 9], ['sign_guild', 14, 8],
        ...[[16, 10], [20, 10], [16, 14], [20, 14], [16, 20], [20, 20], [16, 24], [20, 24]].map(([x, y]) => ['t_lamp', x, y]),
        ['t_bench', 12, 20], ['f_crate', 23, 20], ['f_barrel', 31, 19], ['t_statue', 24, 24], ['o_skull', 30, 25], ['o_bone', 26, 25],
        ['map_outskirts_a', 5, 5], ['map_outskirts_a', 30, 5], ['t_lamp', 8, 14], ['t_lamp', 28, 14]],
      links: [[33, 16, 'Take the east road to the Great Tomb of Nazarick', 'nazarick', 'lm_gate', 'lm_tower', 'clementine']],
      fights: [
        { key: 'spar', x: 9, y: 16, card: 'Brain Unglaus', title: 'Sparring with Brain Unglaus', level: 2, repeat: true, sprite: 'sc_swordsaint' },
        { key: 'khajiit', x: 29, y: 24, card: 'Khajiit Dale Badantel', level: 2, sprite: 'en_Flame Cultist',
          victory: 'Khajiit’s Death Pearl goes dark and the cemetery dead fall still.' },
        { key: 'clementine', x: 29, y: 16, card: 'Clementine', level: 3, requires: 'khajiit', sprite: 'sc_shadowblade',
          victory: 'Clementine runs from the gate. The east road to the tomb is open.' },
      ],
      labels: [[18, 1, 'Adventurers’ Guild'], [18, 12, 'Central Plaza'], [9, 18, 'West Square'], [27, 26, 'E-Rantel Cemetery'], [32, 14, 'East Gate']],
    },
    nazarick: {
      name: 'The Great Tomb of Nazarick', roomFloor: 'stone', size: [39, 29], spawn: [5, 23], look: 'palace', biome: 'crypt', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 3, 19, 9, 26], ['FLOOR', 4, 21, 21, 23], ['FLOOR', 17, 8, 21, 23], ['FLOOR', 9, 4, 21, 12],
        ['FLOOR', 21, 19, 24, 21], ['FLOOR', 24, 15, 34, 25], ['FLOOR', 21, 8, 30, 11], ['FLOOR', 27, 3, 36, 12],
        ['PLAZA', 30, 4, 35, 8], ['CLIFF', 9, 4, 10, 5], ['CLIFF', 33, 24, 34, 25]],
      medic: [6, 25], guide: [7, 21, 'Evileye', 'cls_MAGE',
        'This is no ruin. Every floor has a guardian, and every guardian answers to one master. Get past the vampire who keeps these upper floors and we can reach his throne.'],
      scenery: [
        ...[[4, 20], [8, 20], [16, 21], [22, 21], [16, 13], [22, 13], [28, 13], [35, 13]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[3, 22], [9, 22], [17, 7], [21, 7], [27, 4], [36, 4]].map(([x, y]) => ['t_torch', x, y]),
        ['o_skeleton', 11, 11], ['o_skull', 12, 5], ['o_bone', 14, 11], ['o_rune', 19, 5], ['o_skull', 5, 26],
        ['o_crystal', 25, 16], ['o_crystal', 33, 16], ['o_crystal', 25, 24], ['o_crystal', 31, 24], ['o_statue', 29, 20],
        ['t_banner', 31, 3], ['t_banner', 34, 3], ['o_rune', 32, 9]],
      links: [[4, 24, 'Return to E-Rantel', 'erantel', 'lm_portal', 'lm_portal', null, [32, 16]],
        [35, 6, 'Descend to the Throne Room', 'throneroom', 'lm_portal', 'lm_tower', 'shalltear']],
      fights: [
        { key: 'entoma', x: 13, y: 8, card: 'Entoma Vasilissa Zeta', level: 3, sprite: 'sc_venomist' },
        // Cocytus always drops his Ultimate (an ICE Move Arm), which the throne room's guardians cannot absorb or resist.
        { key: 'cocytus', x: 30, y: 20, card: 'Cocytus', level: 4, requires: 'entoma', sprite: 'en_Yeti Brute', armDrop: 'ultimate',
          victory: 'Cocytus lowers his halberd and steps aside, as a warrior should.' },
        { key: 'shalltear', x: 31, y: 9, card: 'Shalltear Bloodfallen', level: 5, requires: 'cocytus', sprite: 'sc_bloodknight',
          victory: 'Shalltear fades into a cloud of bats. The stairs down to the throne room are open.' },
      ],
      labels: [[6, 18, 'Tomb Entrance'], [15, 3, 'Hive of the Pleiades'], [29, 26, 'Glacier of Cocytus'], [31, 2, 'Bloodfallen Hall']],
    },
    throneroom: {
      name: 'Throne Room of Nazarick', roomFloor: 'stone', size: [37, 31], spawn: [18, 26], look: 'palace', biome: 'crypt', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 13, 22, 23, 28], ['FLOOR', 16, 14, 20, 23], ['FLOOR', 8, 13, 28, 18], ['FLOOR', 12, 4, 24, 12],
        ['PLAZA', 15, 5, 21, 9], ['CLIFF', 8, 13, 10, 14], ['CLIFF', 26, 13, 28, 14], ['CLIFF', 12, 4, 14, 6], ['CLIFF', 22, 4, 24, 6]],
      scenery: [
        ...[[14, 24], [22, 24], [16, 20], [20, 20], [11, 16], [25, 16], [14, 11], [22, 11]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[15, 23], [21, 23], [12, 14], [24, 14], [14, 8], [22, 8]].map(([x, y]) => ['t_torch', x, y]),
        ...[[16, 4], [17, 4], [19, 4], [20, 4]].map(([x, y]) => ['t_banner', x, y]), ['o_crystal', 9, 16], ['o_crystal', 27, 16]],
      links: [[18, 28, 'Climb back to the upper floors', 'nazarick', 'lm_portal', 'lm_portal', null, [33, 6]]],
      // Ainz resists PHYSICAL, SWORD and RANGED and absorbs DEATH, and the optional Albedo absorbs PHYSICAL and EARTH, so fist and
      // sword parties do better with other elements (the same answer as Black Clover's Shadow Palace). Pandora’s Actor sells
      // Move Arms in elements neither of them absorbs, resists or is immune to; Cocytus already dropped an ICE Ultimate.
      armory: { at: [15, 26], name: 'Pandora’s Actor', sprite: 'sc_strategist', title: 'Treasury of Nazarick',
        line: 'Lady Albedo drinks in blows, and the Supreme One shrugs them off. Wear an Arm of fire, wind, water, ice, lightning or light in Gear → Arms. Use it enough and you keep the move for good.',
        universe: 'Overlord', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'ultimate', 'special', 'special', 'basic'],
        elements: ['FIRE', 'WIND', 'WATER', 'ICE', 'ELECTRIC', 'LIGHT'] },
      fights: [
        { key: 'demiurge', x: 18, y: 16, card: 'Demiurge', level: 6, sprite: 'en_Ignis, Ash Tyrant',
          victory: 'Demiurge adjusts his glasses and bows. “Do go on. His Majesty is expecting you.” The way to the throne is open.' },
        // Optional: Albedo absorbs PHYSICAL and EARTH (a sim wall for fist and sword parties), so she stands beside the throne
        // as a side challenge instead of a gate. The armory and Cocytus's ICE drop are the way through her.
        { key: 'albedo', x: 21, y: 8, card: 'Albedo', title: 'Overseer of the Guardians', level: 6, requires: 'demiurge', sprite: 'en_Grave Knight',
          victory: 'Albedo kneels, furious, and lets the Supreme One’s guests pass.' },
        { key: 'ainz', x: 18, y: 6, card: 'Ainz Ooal Gown', level: 7, boss: true, requires: 'demiurge', sprite: 'en_Chrono Wraith',
          victory: 'The Sorcerer King sets down his staff and laughs. “Splendid. Few have ever reached this room, and fewer leave it.” Nazarick lets you go.' },
      ],
      labels: [[18, 29, 'Lemegeton Hall'], [18, 19, 'Demiurge’s Watch'], [18, 3, 'Throne of the Supreme One']],
    },
  });
  // ── end Overlord campaign ──

  // ── YuYu Hakusho campaign: Sarayashiki → Maze Castle → Hanging Neck Island (Dark Tournament) ──
  // Self-contained: it pushes its own campaign and area group together, so it merges beside other campaigns
  // in any order. YuYu Hakusho has no cd_ fighter art yet, so its card fights borrow a class sprite (cls_*)
  // or a monster sprite (en_*) through `sprite`.
  campaigns.push({ start: 'sarayashiki', name: 'YuYu Hakusho', universe: 'YuYu Hakusho', icon: 'lm_gate',
    detail: 'Sarayashiki · Maze Castle · Hanging Neck Island' });
  grouped.push(['sarayashiki', 'mazecastle', 'hangingneck']);
  Object.assign(areas, {
    sarayashiki: {
      name: 'Sarayashiki', size: [37, 30], spawn: [12, 23], look: 'city', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 2, 26, 9], ['ROAD', 17, 9, 19, 27], ['ROAD', 4, 15, 33, 17],
        ['PLAZA', 4, 19, 14, 25], ['PLAZA', 22, 19, 32, 25], ['CLIFF', 3, 3, 8, 8], ['CLIFF', 28, 3, 33, 8]],
      houses: [[12, 3, 13, 4, 'Sarayashiki Junior High', 'concrete', 34], [5, 11, 5, 3, 'Urameshi Apartment', 'concrete', 24],
        [24, 11, 5, 3, 'Game Center', 'neon', 24], [5, 19, 4, 3, 'Sarayashiki Clinic', 'concrete', 22],
        [27, 20, 5, 3, 'Genkai’s Temple', 'wanoHouse', 26]],
      portal: [11, 25], medic: [10, 22], guide: [14, 23, 'Botan', 'npc_girl',
        'Koenma has a case for you, Spirit Detective. Pass Genkai’s trial at the temple and the gate to the Maze Castle opens.'],
      scenery: [
        ...[[4, 4], [7, 7], [29, 4], [32, 7], [3, 13], [33, 13], [3, 26], [33, 26]].map(([x, y]) => ['wano_blossom', x, y]),
        ['t_lamp', 16, 14], ['t_lamp', 20, 14], ['t_lamp', 16, 18], ['t_lamp', 20, 18], ['t_lamp', 8, 14], ['t_lamp', 28, 14],
        ['anime_neon', 23, 14], ['anime_neon', 29, 14], ['t_fountain', 11, 7], ['t_bench', 12, 20], ['t_bench', 23, 24],
        ['anime_torii', 25, 21], ['t_lantern', 31, 24], ['t_signpost', 32, 18], ['f_crate', 31, 19], ['t_banner', 13, 8], ['t_banner', 23, 8]],
      links: [[33, 16, 'Cross into the Maze Castle', 'mazecastle', 'lm_gate', 'lm_tower', 'rando']],
      fights: [
        { key: 'spar', x: 9, y: 16, card: 'Kuwabara', title: 'Sparring with Kuwabara', level: 2, repeat: true, sprite: 'cls_SWORDSMAN' },
        { key: 'rando', x: 29, y: 24, card: 'Rando', level: 3, sprite: 'en_Psi Agent',
          victory: 'Rando’s stolen techniques are spent. Genkai nods, and the gate to the Maze Castle opens.' },
      ],
      labels: [[18, 1, 'Sarayashiki Junior High'], [9, 18, 'Town Square'], [27, 18, 'Temple Steps'], [32, 14, 'Spirit Gate']],
    },
    mazecastle: {
      name: 'Maze Castle', roomFloor: 'stone', size: [37, 33], spawn: [18, 29], look: 'palace', biome: 'ruins', base: 'VOID', outdoor: false,
      floor: [['FLOOR', 14, 26, 22, 31], ['FLOOR', 17, 21, 19, 26], ['FLOOR', 4, 16, 32, 21], ['FLOOR', 17, 11, 19, 16],
        ['FLOOR', 8, 6, 28, 11], ['FLOOR', 15, 2, 21, 6], ['PLAZA', 16, 3, 20, 5],
        ['CLIFF', 4, 16, 6, 16], ['CLIFF', 30, 16, 32, 16], ['CLIFF', 8, 6, 10, 7], ['CLIFF', 26, 6, 28, 7]],
      medic: [16, 28], guide: [20, 28, 'Kurama', 'cls_ASSASSIN',
        'The Four Saint Beasts hold the castle, one hall above the next. Beat Genbu, then Byakko, then Seiryu, and Suzaku waits at the top.'],
      scenery: [
        ...[[15, 27], [21, 27], [8, 19], [28, 19], [11, 9], [25, 9], [16, 4], [20, 4]].map(([x, y]) => ['o_pillar', x, y]),
        ...[[15, 30], [21, 30], [12, 17], [24, 17], [14, 8], [22, 8]].map(([x, y]) => ['t_torch', x, y]),
        ['o_rune', 18, 18], ['o_crystal', 5, 20], ['o_crystal', 31, 20], ['t_banner', 17, 10], ['t_banner', 19, 10], ['o_skull', 9, 10], ['o_skull', 27, 10]],
      links: [[18, 31, 'Return to Sarayashiki', 'sarayashiki', 'lm_portal', 'lm_portal', null, [32, 16]],
        [18, 3, 'Step through Koenma’s portal to Hanging Neck Island', 'hangingneck', 'lm_portal', 'lm_tower', 'suzaku']],
      fights: [
        { key: 'genbu', x: 7, y: 18, card: 'Genbu', level: 3, sprite: 'en_Magma Golem' },
        { key: 'byakko', x: 29, y: 18, card: 'Byakko', level: 4, requires: 'genbu', sprite: 'en_Cinder Hound' },
        { key: 'seiryu', x: 18, y: 8, card: 'Seiryu', level: 4, requires: 'byakko', sprite: 'en_Wyrmling' },
        { key: 'suzaku', x: 18, y: 5, card: 'Suzaku', level: 5, requires: 'seiryu', sprite: 'en_Volt Runner',
          victory: 'Suzaku falls, and the Saint Beasts are beaten. Koenma opens a portal to the Dark Tournament.' },
      ],
      labels: [[18, 32, 'Castle Gate'], [18, 22, 'Hall of Genbu and Byakko'], [18, 12, 'Hall of Seiryu'], [18, 1, 'Suzaku’s Tower']],
    },
    hangingneck: {
      name: 'Hanging Neck Island', size: [39, 31], spawn: [7, 23], look: 'field', biome: 'coast', base: 'GROUND',
      floor: [['WATER', 2, 27, 36, 28], ['PLAZA', 3, 20, 11, 26], ['ROAD', 11, 22, 20, 23], ['ROAD', 18, 12, 20, 23],
        ['PLAZA', 13, 2, 34, 12], ['FLOOR', 20, 5, 28, 10], ['CLIFF', 13, 2, 15, 3], ['CLIFF', 32, 2, 34, 3],
        ['CLIFF', 24, 15, 28, 20], ['CLIFF', 30, 17, 35, 23], ['CLIFF', 3, 8, 8, 12]],
      houses: [[4, 13, 6, 3, 'Hotel Hanging Neck', 'marble', 30], [21, 2, 7, 2, 'Dark Tournament Stadium', 'marble', 40]],
      medic: [9, 24], guide: [8, 21, 'Koenma', 'npc_child',
        'Team Urameshi fights in the stadium up the hill. Win through Rinku and Jin, beat Karasu, and the Toguro brothers are all that is left.'],
      scenery: [
        ...[[3, 4], [10, 4], [3, 17], [12, 18], [22, 13], [31, 13], [35, 9], [14, 25], [23, 25], [34, 25]].map(([x, y]) => ['map_outskirts_a', x, y]),
        ['lm_campfire', 4, 25], ['f_crate', 3, 21], ['f_barrel', 10, 20], ['o_boulder', 16, 19], ['o_boulder', 29, 24],
        ['t_banner', 19, 4], ['t_banner', 29, 4], ['t_torch', 19, 7], ['t_torch', 29, 7], ['t_torch', 19, 10], ['t_torch', 29, 10],
        ['o_pillar', 17, 11], ['o_pillar', 31, 11], ['t_signpost', 17, 21]],
      links: [[5, 22, 'Return through Koenma’s portal to the Maze Castle', 'mazecastle', 'lm_portal', 'lm_portal', null, [18, 4]]],
      fights: [
        { key: 'rinku', x: 14, y: 22, card: 'Rinku', level: 4, sprite: 'cls_RANGER' },
        { key: 'jin', x: 19, y: 16, card: 'Jin', level: 5, sprite: 'cls_MAGE' },
        { key: 'karasu', x: 24, y: 9, card: 'Karasu', level: 6, requires: 'jin', sprite: 'en_Plague Doctor',
          victory: 'Karasu’s bombs go quiet. Younger Toguro steps into the ring.' },
        { key: 'toguro', x: 24, y: 6, card: 'Younger Brother Toguro', level: 7, boss: true, requires: 'karasu', sprite: 'en_Yeti Brute',
          victory: 'Toguro’s 120% falls short. Team Urameshi wins the Dark Tournament.' },
      ],
      labels: [[7, 19, 'Island Dock'], [7, 12, 'Hotel Hanging Neck'], [19, 14, 'Forest Path'], [24, 1, 'Dark Tournament Stadium']],
    },
  });
  // ── end YuYu Hakusho campaign ──

  // ── Chainsaw Man campaign: Public Safety Tokyo HQ → Tokyo at Night → Hell (Makima) ──
  // Self-contained: it pushes its own campaign, area group and areas together, so it merges beside other campaign
  // blocks in any order. The card universe is 'Chainsawman'. Denji, Reze and Makima have cd_ fighter art; the other
  // card fights borrow a class sprite (cls_*) or a monster sprite (en_*) through `sprite`. Godot: one more campaign
  // Resource with three TileMaps.
  campaigns.push({ start: 'publicsafety', name: 'Chainsaw Man', universe: 'Chainsawman', icon: 'cd_Denji', detail: 'Public Safety HQ · Tokyo at Night · Hell' });
  grouped.push(['publicsafety', 'tokyonight', 'csmhell']);
  Object.assign(areas, {
    publicsafety: {
      name: 'Public Safety Tokyo HQ', size: [37, 30], spawn: [18, 26], look: 'city', biome: 'meadow', base: 'GROUND',
      floor: [['PLAZA', 10, 3, 26, 10], ['ROAD', 17, 8, 19, 27], ['ROAD', 3, 15, 33, 17], ['PLAZA', 4, 19, 13, 25],
        ['PLAZA', 23, 19, 33, 25], ['ROAD', 19, 23, 23, 24]],
      houses: [[11, 3, 15, 4, 'Public Safety Devil Extermination HQ', 'concrete', 44], [4, 9, 5, 4, 'Special Division 4 Office', 'concrete', 30],
        [28, 9, 5, 4, 'Aki’s Apartment', 'concrete', 28], [5, 19, 4, 3, 'Denji’s Old Shack', 'timber', 22], [28, 19, 5, 2, 'Yakuza Warehouse', 'concrete', 20]],
      portal: [15, 26], medic: [21, 26], guide: [16, 24, 'Denji', 'cd_Denji',
        'Makima says I get a real breakfast if we finish this job. The Zombie Devil is holed up by the warehouse in the east lot. Beat it and the Public Safety van takes us into the city.'],
      scenery: [
        ...[[3, 4], [7, 4], [29, 4], [33, 5], [3, 13], [33, 12], [10, 13], [24, 13], [3, 27], [33, 27], [12, 27], [25, 27]]
          .map(([x, y]) => ['map_outskirts_a', x, y]),
        ['t_fountain', 18, 12], ['t_statue', 12, 9], ['t_statue', 24, 9], ['t_banner', 14, 8], ['t_banner', 22, 8],
        ['t_lamp', 16, 14], ['t_lamp', 20, 14], ['t_lamp', 16, 18], ['t_lamp', 20, 18], ['t_lamp', 8, 14], ['t_lamp', 28, 14],
        ['o_car', 25, 22], ['o_car', 32, 24], ['o_police', 26, 25], ['t_bench', 5, 24], ['t_signpost', 22, 18],
        ['f_crate', 31, 21], ['f_barrel', 24, 20], ['o_skull', 29, 24]],
      links: [[33, 16, 'Take the Public Safety van into the city', 'tokyonight', 'o_police', 'lm_gate', 'zombie']],
      fights: [
        { key: 'spar', x: 11, y: 22, card: 'Power', title: 'Sparring with Power', level: 2, repeat: true, sprite: 'cls_FIGHTER' },
        { key: 'zombie', x: 30, y: 22, card: 'Zombie Devil', level: 2, sprite: 'en_Grave Knight',
          victory: 'The Zombie Devil falls apart in the warehouse lot. The Public Safety van is ready to take you into the city.' },
      ],
      labels: [[18, 2, 'Public Safety HQ'], [6, 8, 'Division 4'], [30, 8, 'Aki’s Apartment'], [8, 18, 'Back Alley'],
        [28, 18, 'Warehouse Lot'], [32, 14, 'Expressway']],
    },
    tokyonight: {
      name: 'Tokyo at Night', size: [39, 30], spawn: [6, 22], look: 'city', biome: 'storm', base: 'GROUND',
      floor: [['PLAZA', 3, 18, 9, 25], ['ROAD', 4, 21, 33, 23], ['ROAD', 18, 7, 20, 23], ['ROAD', 20, 7, 26, 9],
        ['PLAZA', 26, 3, 35, 12], ['PLAZA', 9, 10, 16, 16], ['ROAD', 16, 13, 18, 14], ['PLAZA', 26, 24, 34, 26]],
      houses: [[10, 10, 6, 3, 'The Eighth-Floor Hotel', 'concrete', 32], [28, 3, 6, 3, 'Reze’s Café', 'timber', 24],
        [23, 16, 5, 3, 'Public Safety Tokyo Branch', 'concrete', 40], [4, 10, 4, 3, 'Yakuza Hideout', 'concrete', 26],
        [28, 24, 5, 2, 'Summer Festival Stalls', 'neon', 22]],
      medic: [6, 25], guide: [8, 21, 'Aki Hayakawa', 'cls_SWORDSMAN',
        'The Eternity Devil has the hotel sealed, and the Katana Devil’s yakuza are out on the avenue. Reze is waiting by the café. Get past all three and Makima will see us.'],
      scenery: [['hueco_moon', 35, 16], ['anime_neon', 12, 17], ['anime_neon', 22, 19], ['anime_neon', 31, 20], ['anime_neon', 9, 8],
        ['t_lamp', 10, 20], ['t_lamp', 16, 20], ['t_lamp', 24, 20], ['t_lamp', 30, 20], ['t_lamp', 17, 10], ['t_lamp', 21, 12],
        ['o_car', 14, 24], ['o_car', 27, 21], ['o_police', 4, 19], ['o_police', 25, 11], ['f_crate', 34, 4], ['f_crate', 27, 4],
        ['f_barrel', 35, 11], ['o_rubble', 33, 26], ['t_bench', 13, 16], ['t_lantern', 29, 26], ['t_lantern', 32, 26]],
      links: [[3, 23, 'Drive back to Public Safety HQ', 'publicsafety', 'o_police', 'lm_gate', null, [31, 16]],
        [34, 9, 'Answer Makima’s summons and step through Hell’s door', 'csmhell', 'lm_portal', 'lm_portal', 'reze']],
      fights: [
        { key: 'eternity', x: 14, y: 14, card: 'Eternity Devil', level: 3, sprite: 'en_Bone Colossus' },
        { key: 'katana', x: 24, y: 22, card: 'Katana Devil', level: 4, sprite: 'cls_SWORDSMAN' },
        { key: 'reze', x: 30, y: 9, card: 'Reze', level: 5, requires: 'katana', sprite: 'cd_Reze',
          victory: 'Reze’s last blast fades over the café roof. A door to Hell opens in the alley, and Makima’s voice comes through it.' },
      ],
      labels: [[13, 8, 'The Eighth-Floor Hotel'], [25, 14, 'Tokyo Branch'], [31, 1, 'Reze’s Café'], [6, 16, 'Yakuza Hideout'],
        [30, 27, 'Festival'], [11, 20, 'Main Avenue']],
    },
    csmhell: {
      name: 'Hell', size: [33, 29], spawn: [16, 24], look: 'hell', biome: 'abyss', base: 'GROUND',
      floor: [['PLAZA', 13, 21, 19, 26], ['ROAD', 15, 8, 17, 21], ['PLAZA', 8, 12, 24, 17], ['PLAZA', 11, 5, 21, 8],
        ['CLIFF', 8, 12, 9, 13], ['CLIFF', 23, 12, 24, 13], ['CLIFF', 4, 20, 8, 25], ['CLIFF', 24, 19, 28, 24]],
      houses: [[13, 2, 7, 3, 'The Control Devil’s Gate', 'gothic', 44]],
      guide: [14, 23, 'Power', 'cls_FIGHTER',
        'This place smells like the Darkness Devil. Leave it alone if you are smart! Santa Claus is up the path, the Gun Devil is past her, and Makima is at the gate. Punches do nothing to Makima, so buy something better from the stall.'],
      scenery: [
        ...[[5, 6], [27, 6], [4, 15], [28, 15], [10, 22], [22, 26], [6, 27], [27, 27]].map(([x, y]) => ['map_abyss_e', x, y]),
        ['o_skull', 13, 21], ['o_skull', 19, 21], ['o_bone', 14, 26], ['o_bone', 18, 26], ['o_skeleton', 10, 16], ['o_skeleton', 22, 16],
        ['o_bone', 20, 13], ['o_skull', 11, 13], ['o_pillar', 11, 5], ['o_pillar', 21, 5], ['o_rune', 14, 9], ['o_rune', 18, 9],
        ['t_torch', 12, 7], ['t_torch', 20, 7], ['o_rubble', 7, 9], ['o_rubble', 25, 9]],
      links: [[16, 26, 'Climb back out to Tokyo', 'tokyonight', 'lm_portal', 'lm_portal', null, [33, 10]]],
      // Makima ignores PHYSICAL, DEATH, GRAVITY, LIFE, POISON, RANGED and TIME, resists BLEED and reflects PSYCHIC, so
      // fist parties need other elements (Alex's rule for Zagred: use arms or learn other moves). This stall sells Move
      // Arms only in elements she takes in full, and the Gun Devil drops its GUN Ultimate as a Move Arm.
      armory: { at: [19, 23], name: 'Devil Contract Broker', sprite: 'npc_merchant', title: 'Hell’s Contract Stall',
        line: 'Makima shrugs off punches, poison, bullets and anything that touches life or death. Buy a Move Arm in another element and wear it in Gear → Arms. Use it enough and you keep the move.',
        universe: 'Chainsawman', priceMult: 0.5, slots: ['ultimate', 'ultimate', 'ultimate', 'special', 'special', 'basic'],
        elements: ['FIRE', 'ICE', 'WATER', 'EARTH', 'ELECTRIC', 'WIND', 'LIGHT', 'DARK', 'ENERGY', 'SWORD', 'GUN'] },
      fights: [
        { key: 'santa', x: 10, y: 15, card: 'Santa Claus', level: 5, sprite: 'en_Morrigan, Queen of Ends' },
        { key: 'darkness', x: 13, y: 6, card: 'Darkness Devil', title: 'The Darkness Devil (optional)', level: 6, sprite: 'en_Shade Stalker',
          victory: 'The Darkness Devil sinks back into the dark. Nothing else in Hell will bother you now.' },
        { key: 'gun', x: 22, y: 14, card: 'Gun Devil', level: 6, requires: 'santa', sprite: 'en_Syndicate Gunner', armDrop: 'ultimate',
          victory: 'The Gun Devil comes apart in a hail of spent shells. One of its guns is yours now. Makima is waiting at the gate.' },
        // Makima is a tier 10 card that shrugs off physical and most elements, so at the
        // usual 0.8 boss HP she beat a level 5 mixed party 7 times in 10 in AI-vs-AI runs.
        // hpMult 0.65 (read by buildEncounter, like Gilgamesh) puts her near Ryuk: about
        // 4 wins in 10 at level 5 mixed, 8 in 10 for magic, fists need a bought arm.
        { key: 'makima', x: 16, y: 6, card: 'Makima', level: 7, boss: true, requires: 'gun', sprite: 'cd_Makima', hpMult: 0.65,
          victory: 'Makima falls, and the hold she had on everyone breaks. Pochita’s roar echoes through Hell, and Denji finally gets his breakfast.' },
      ],
      labels: [[16, 19, 'Hell’s Door'], [16, 11, 'Field of Doors'], [16, 1, 'The Control Devil’s Gate']],
    },
  });
  // ── end Chainsaw Man campaign ──


  const scenes = new Map(grouped.flatMap(keys => keys.map(key => [id(key), { ...areas[key], key, campaign: campaigns.find(c => c.start === keys[0]) }])));
  // Expansion areas (js/world_areas.js) are scenes too: same fights, saves and travel, their own maps.
  for (const w of root.AVWorldAreas?.worlds || []) for (const [mapId, scene] of root.AVWorldAreas.scenes(w, campaigns.find(c => c.universe === w.universe) || { universe: w.universe, start: w.start })) scenes.set(mapId, scene);
  const artRows = { city: 0, wood: 12, field: 24, hell: 36, alien: 48, sky: 60, dunes: 84, menos: 96, palace: 108, sea: 120, wano: 132 }; // rows of assets/campaign-tiles.png (tools/build_campaign_rows.py adds sea and wano)
  const uid = (mapId, key) => `${mapId}:${key}`;
  const warp = (target, pos = areas[target].spawn) => ({ to: id(target), x: pos[0], y: pos[1], dir: 'up' });
  const fightLabel = f => f.title || f.card || f.name;
  const guard = (mapId, requires) => typeof requires === 'string' ? { mapId, key: requires } :
    requires && { mapId: id(requires.area), key: requires.key };
  const routeStatus = (o, cleared) => {
    if (o.guardSet) {
      const { of, count, hint } = o.guardSet;
      const earned = of.filter(g => cleared(g.mapId,g.key)).length;
      return earned >= count ? null : { hint: hint.replace('{left}', count-earned), remaining: count-earned };
    }
    return o.guard && !cleared(o.guard.mapId,o.guard.key) ? o.guard : null;
  };

  function build(mapId, W) {
    const a = scenes.get(mapId);
    if (!a) return null;
    if (a.surveyKey) return root.AVGatewatch.build(a, W);
    if (a.areaMap) return root.AVWorldAreas.build(a, W);
    const { K, makeMap, set, idx, key } = W;
    const [width, height] = a.size, [x, y] = a.spawn;
    const m = makeMap(mapId, width, height, { kind: 'journey', name: a.name, biome: a.biome, outdoor: a.outdoor });
    const district = (x,y) => a.districts?.findLast(([, , ,x1,y1,x2,y2]) => x>=x1 && x<=x2 && y>=y1 && y<=y2);
    if (a.waterBiome) m.waterBiome = a.waterBiome;  // Godot: per-map water material override
    Object.assign(m, { region: 0, journeyTitle: a.soulKind ? `${a.campaign.name} · ${a.soulKind}` : a.campaign.name, spawn: { x, y }, biomeAt: (x,y) => district(x,y)?.[2] || a.biome, areaAt: (x,y) => district(x,y)?.[0] || a.name,
      groundArtSet: 'campaigns', groundArt: new Uint8Array(width * height), routes: [], mapSites: [],
      areaLabels: a.labels.map(([x, y, name]) => ({ x, y, name })),
      journeyLegend: a.journeyLegend || ['👑 You', '◉ Travel', '◆ Battle', '✚ Recovery'],
      fieldEncounters: Object.fromEntries((a.ambushes || []).map(f => [key(f.x,f.y),f])),
      music: { storm: 'city', ruins: 'grave', abyss: 'grave', rift: 'rift', volcanic: 'volcanic', hueco: 'rift', cave: 'cave' }[a.biome] || 'forest',
    });
    if (a.atlasColors) m.atlasColors = a.atlasColors;
    if (a.atlasParent) m.atlasParent = { id:id(a.atlasParent.key), x:a.atlasParent.x, y:a.atlasParent.y };
    if (a.roomFloor) { m.roomStyle = 'journey'; m.floorStyle = a.roomFloor; }
    const prop = (x, y, key, config = {}) => m.objs.push({ x, y, key, scale: 1.25, block: true, ...config });
    const npc = (x, y, name, key, config) => m.npcs.push({ x, y, name, key, id: uid(mapId, `${x},${y}`), wander: 0, ...config });
    const site = (x, y, name, icon, kind) => m.mapSites.push({ x, y, name, icon, kind });
    m.tiles.fill(K[a.base]);
    if (a.base === 'GROUND') {
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        if (x < 2 || y < 2 || x >= width - 2 || y >= height - 2) set(m, x, y, K.CLIFF);
      }
    }
    for (const [tile, x1, y1, x2, y2] of a.floor) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(m, x, y, K[tile]);
    }
    for (const [x, y, w, d, name, theme, wallH] of a.houses || []) {
      m.buildings.push({ x, y, w, d, name, theme, wallH, type: 'owhouse', noDoor: true, door: { x: x + Math.floor(w / 2), y: y + d - 1 } });
    }
    if (a.guide) {
      const [x, y, name, sprite, line] = a.guide;
      npc(x, y, name, sprite, { lines: [line] });
    }
    // A scenario scene (js/souls_journey.js): which Mission Board scenario this map plays, and the line that greets you.
    if (a.mission) m.scenario = { id: a.mission, universe: a.campaign.universe, title: a.name };
    if (a.intro) m.sceneIntro = a.intro;
    if (a.armory) {
      const { at: [x, y], name, sprite, line, title } = a.armory;
      npc(x, y, name, sprite, { act: 'journey_armory', lines: [line] });
      site(x, y, title, 'sign_item', 'shop');
    }
    if (a.medic) {
      const [x, y] = a.medic;
      npc(x, y, 'Recovery Attendant', 'npc_doctor', { act: 'field_rest' });
      site(x, y, 'Recovery', 'sign_inn', 'inn');
    }
    if (a.bonfire) {
      const [x,y] = a.bonfire;
      const name = a.checkpointName || (a.soulKind === 'Raid' ? 'Site of Grace' : 'Bonfire');
      prop(x,y,'lm_campfire',{ name, act:'field_rest', light:'#ffb873', scale:1.4 });
      site(x,y,name,'lm_campfire','inn');
    }
    if (a.portal) {
      const [x, y] = a.portal;
      prop(x, y, 'lm_portal', { name: 'Willowmere Rift', act: 'universePortal', light: '#c5a4ff', scale: 1.6 });
      site(x, y, 'Willowmere Rift', 'lm_portal', 'tower');
    }
    for (const [sprite, x, y] of a.scenery || []) {
      const isTree = sprite.startsWith('map_outskirts_') || sprite === 'digital_tree' || sprite === 'hueco_tree' || sprite === 'wano_blossom';
      const isLight = sprite === 'anime_neon' || sprite === 'hueco_lantern' || sprite === 'hueco_moon' || sprite === 't_lamp' || sprite === 't_torch' || sprite === 'lm_campfire';
      prop(x, y, sprite, { tree: isTree, sway: isTree, scale: isTree ? 1.75 : sprite === 'hueco_moon' ? 2.25 : 1.25,
        ...(isLight ? { light: sprite === 'anime_neon' ? '#f391d4' : lights[a.look] } : {}) });
    }
    for (const [x, y, name, target, sprite, icon, requires, destination] of a.links || []) {
      const guardSet = requires?.of && { ...requires, of: requires.of.map(g => guard(mapId,g)) };
      prop(x, y, sprite, { name, act: 'anime_journey', ...(guardSet ? { guardSet } : { guard: guard(mapId,requires) }), target: warp(target, destination), light: lights[a.look],
        scale: sprite.startsWith('anime_') || sprite === 'hueco_arch' || sprite === 'wano_ferry' ? 2.3 : 1.4 });
      site(x, y, name, icon, 'tower');
      m.routes.push({ x, y, name });
    }
    for (const [x, y, tx, ty] of a.jumps || []) {
      prop(x, y, 'anime_stair', { block: false, light: '#ffb477' });
      m.warps[key(x, y)] = { to: mapId, x: tx, y: ty, dir: 'up' };
      site(x, y, 'Shifting Stair', 'lm_tower', 'tower');
    }
    for (const f of a.fights || []) prop(f.x, f.y, f.card && !f.sprite ? `cd_${f.card}` : f.sprite, {
      name: fightLabel(f), uid: f.repeat || f.rematch ? undefined : uid(mapId, f.key), act: 'anime_journey_battle', fight: f.key, scale: f.boss ? 1.75 : 1.45,
    });

    const tiles = { [K.GROUND]: 1, [K.ROAD]: 3, [K.PLAZA]: 5, [K.FLOOR]: 5, [K.CLIFF]: 7, [K.WALL]: 7, [K.WATER]: 9, [K.BRIDGE]: 11 };
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = idx(m, x, y), tile = m.tiles[i];
      const row = tile === K.WATER && a.waterLook ? artRows[a.waterLook] : artRows[district(x,y)?.[1] || a.look];  // e.g. sea water around a fortress
      if (tiles[tile]) m.groundArt[i] = row + tiles[tile] + (x * 3 + y * 5 + x * y) % 2;
      if (a.key === 'shibuya') {
        if (x >= 16 && x <= 20 && (y === 14 || y === 20)) m.groundArt[i] = 73;
        if (y >= 15 && y <= 19 && (x === 15 || x === 21)) m.groundArt[i] = 74;
      }
    }
    return m;
  }

  root.AVAnimeJourneys = { id, campaigns, scenes, build, warp, uid, fightLabel, routeStatus };
})(typeof window !== 'undefined' ? window : globalThis);
