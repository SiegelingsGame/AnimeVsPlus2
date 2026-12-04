/* Verdant Reach — original Pokémon route, town and interior layouts. */
(function (root) {
  'use strict';
  const id = 'pokemon:verdant';
  const name = 'Verdant Reach';
  const arrival = { to: id, x: 12, y: 40, dir: 'up' };
  const portal = { x: 12, y: 43, key: 'lm_portal', scale: 1.65, light: '#c77dff', act: 'universePortal', block: true };
  const clinic = { x: 8, y: 36, name: 'Alderport Clinic' };
  const cityClinic = { x: 57, y: 17, name: 'Copperleaf Clinic' };
  const gym = { id: 'gym', name: 'Copperleaf Gym', x: 58, y: 11, badge: 'Brassleaf Badge' };
  const caves = [
    { id: 'saltglass', name: 'Saltglass Grotto', x: 7, y: 28 },
    { id: 'flintroot', name: 'Flintroot Cavern', x: 43, y: 8 },
  ];
  const trainers = {
    rowan: { name: 'Scout Rowan', key: 'npc_guard', x: 15, y: 30, level: 2, cards: ['Caterpie'] },
    lin: { name: 'Hiker Lin', key: 'npc_fisherman', x: 41, y: 17, level: 4, cards: ['Geodude', 'Phanpy'] },
    gym: { name: 'Gym Leader Sable', key: 'npc_captain', x: 9, y: 5, level: 6, cards: ['Geodude', 'Onix'] },
  };
  const areas = [
    { name: 'Alderport', biome: 'meadow', x: 12, y: 38 },
    { name: 'Bramblebank Trail', biome: 'meadow', x: 17, y: 28 },
    { name: 'Glimmerwood Forest', biome: 'grove', x: 18, y: 11 },
    { name: 'Slatewater Road', biome: 'highlands', x: 42, y: 13 },
    { name: 'Copperleaf City', biome: 'meadow', x: 57, y: 20 },
    { name: 'Tideglass Shore', biome: 'coast', x: 52, y: 33 },
  ];
  const wild = [
    { card: 'Caterpie', x: 13, y: 29, level: 1 },
    { card: 'Bidoof', x: 20, y: 27, level: 2 },
    { card: 'Shinx', x: 16, y: 14, level: 3 },
    { card: 'Eevee', x: 9, y: 12, level: 4 },
    { card: 'Pikachu', x: 26, y: 10, level: 5 },
    { card: 'Geodude', map: 'saltglass', x: 6, y: 9, level: 4 },
    { card: 'Phanpy', x: 40, y: 22, level: 5 },
    { card: 'Onix', map: 'flintroot', x: 12, y: 5, level: 8 },
    { card: 'Magikarp', x: 59, y: 30, level: 2 },
    { card: 'Psyduck', x: 48, y: 31, level: 4 },
    { card: 'Squirtle', x: 55, y: 26, level: 6 },
    { card: 'Vaporeon', x: 60, y: 36, level: 9 },
  ];
  const submapId = suffix => `${id}:${suffix}`;

  function builders(m, { set }) {
    const paint = (left, top, right, bottom, tile) => {
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) set(m, x, y, tile);
    };
    const prop = (x, y, key, scale, data = {}) => m.objs.push({ x, y, key, scale, block: true, ...data });
    const npc = (x, y, name, key, data = {}) => m.npcs.push({ id: `${m.id}:${x},${y}`, x, y, key, name, wander: 0, ...data });
    return { paint, prop, npc };
  }

  function wildActors(npc, map) {
    for (const encounter of wild.filter(w => w.map === map)) {
      npc(encounter.x, encounter.y, encounter.card, `pk_${encounter.card}`, { act: 'pokemon_wild', encounter });
    }
  }

  function trainerActor(npc, id) {
    const { x, y, name, key } = trainers[id];
    npc(x, y, name, key, { act: 'pokemon_trainer', trainer: id });
  }

  function build(W) {
    const { K, makeMap, get, key, idx } = W;
    const m = makeMap(id, 67, 47, { name, kind: 'sanctuary', biome: 'meadow' });
    Object.assign(m, { region: 0, spawn: { x: arrival.x, y: arrival.y }, areaLabels: areas, pokemonRegion: true });
    const { paint, prop, npc } = builders(m, W);
    const area = (x, y) => x >= 49 && y < 22 ? areas[4] : x >= 36 ? (y >= 25 ? areas[5] : areas[3])
      : y >= 33 ? areas[0] : y >= 26 ? areas[1] : areas[2];
    m.areaAt = (x, y) => area(x, y).name;
    m.biomeAt = (x, y) => area(x, y).biome;
    m.tiles.fill(K.GROUND);
    paint(0, 0, 66, 1, K.WATER); paint(0, 45, 66, 46, K.WATER);
    paint(0, 0, 1, 46, K.WATER); paint(65, 0, 66, 46, K.WATER);
    paint(2, 4, 4, 18, K.WATER);
    paint(33, 34, 46, 44, K.WATER);
    paint(61, 31, 64, 38, K.WATER);
    for (let y = 1; y < 46; y++) {
      const bend = 32 + Math.round(Math.sin(y / 7) * 2);
      paint(bend - 1, y, bend + 1, y, K.WATER);
    }
    for (const patch of [[6, 6, 12, 9], [16, 6, 23, 10], [6, 15, 11, 18], [10, 20, 18, 24],
      [24, 11, 29, 14], [24, 21, 29, 23]]) paint(...patch, K.FOREST);
    for (const patch of [[11, 26, 20, 31], [6, 10, 11, 14], [13, 12, 18, 15], [24, 8, 29, 10],
      [37, 21, 44, 24], [46, 27, 51, 32], [53, 24, 57, 27], [57, 30, 60, 36]]) paint(...patch, K.TALL);
    for (const patch of [[4, 24, 6, 26], [5, 28, 6, 30], [40, 5, 45, 7], [38, 9, 40, 13], [45, 11, 47, 14]]) paint(...patch, K.CLIFF);
    // The main road winds north through the forest before it crosses the river.
    for (const road of [[11, 24, 12, 41], [11, 23, 22, 24], [21, 16, 22, 24],
      [14, 16, 31, 18], [14, 11, 15, 17], [37, 16, 55, 18], [42, 8, 43, 17],
      [54, 12, 55, 30], [49, 28, 59, 29], [48, 28, 49, 32], [9, 28, 11, 29],
      [7, 28, 9, 29]]) paint(...road, K.ROAD);
    paint(31, 16, 36, 18, K.BRIDGE);
    paint(5, 33, 20, 43, K.PLAZA);
    paint(48, 7, 63, 21, K.PLAZA);

    function building(x, y, w, d, name, theme, sign, inside) {
      const door = { x: x + Math.floor(w / 2), y: y + d - 1 };
      m.buildings.push({ x, y, w, d, name, theme, sign, type: 'house', noDoor: !inside, door, wallH: 22 });
      if (inside) m.warps[key(door.x, door.y)] = { to: inside, dir: 'up' };
    }
    building(5, 32, 6, 3, clinic.name, 'reachClinic', 'sign_inn');
    building(15, 34, 5, 3, 'Harbor Office', 'reachBlue');
    building(4, 39, 4, 3, 'Alderport House', 'reachRed');
    building(16, 39, 5, 3, 'Alderport Lodge', 'log');
    building(55, 8, 7, 4, gym.name, 'reachGym', 'fx_SWORD', submapId(gym.id));
    building(48, 9, 5, 3, 'Copperleaf Library', 'reachGreen');
    building(58, 14, 5, 3, cityClinic.name, 'reachClinic', 'sign_inn');
    building(49, 14, 4, 3, 'Bellkeeper House', 'reachRed');
    building(60, 19, 4, 3, 'Overlook Lodge', 'reachGreen');

    const trees = [[7, 5], [9, 9], [6, 13], [5, 17], [8, 21], [10, 23], [17, 19], [19, 13], [25, 8],
      [27, 14], [26, 20], [29, 24], [4, 31], [21, 33], [22, 40], [24, 34], [28, 30], [37, 7], [43, 13],
      [46, 18], [45, 22], [51, 24], [50, 34], [53, 37], [58, 34], [62, 23]];
    for (const [x, y] of trees) prop(x, y, 'map_outskirts_a', 1.85, { tree: true, sway: true });
    const planted = new Set(trees.map(([x, y]) => key(x, y)));
    for (let y = 6; y <= 24; y++) for (let x = 6; x <= 29; x++) {
      if (get(m, x, y) === K.FOREST && (x + y * 5) % 7 < 2 && !planted.has(key(x, y))) {
        prop(x, y, 'map_outskirts_a', 1.45, { tree: true });
      }
    }
    for (const [x, y] of [[10, 35], [14, 38], [18, 39], [51, 13], [57, 14], [62, 18], [42, 18]]) {
      prop(x, y, 't_lamp', 1, { light: '#ffe5b6' });
    }
    prop(53, 19, 't_fountain', 1.55);
    prop(18, 35, 't_mailbox', 1);
    m.objs.push(portal);
    for (const cave of caves) {
      prop(cave.x, cave.y, 'cave_door', 1, { name: cave.name, block: false });
      m.warps[key(cave.x, cave.y)] = { to: submapId(cave.id), dir: 'up' };
    }

    npc(clinic.x, clinic.y, 'Alderport Medic', 'npc_girl', { act: 'pokemon_heal' });
    npc(cityClinic.x, cityClinic.y, 'Copperleaf Medic', 'npc_girl', { act: 'pokemon_heal' });
    npc(14, 37, 'Route Ranger', 'npc_guard', { lines: [
      'Follow Bramblebank Trail through Glimmerwood Forest, then cross the bridge to Copperleaf City.',
      'You can catch wild Pokémon after a win. The two caves are optional, and the clinics heal your party for free.',
    ] });
    trainerActor(npc, 'rowan');
    trainerActor(npc, 'lin');
    wildActors(npc);
    m.routes = [{ ...portal, name: 'Willowmere Portal', dy: 1 },
      { ...clinic, dy: -1 }, { x: 58, y: 13, name: gym.name, dy: -1 }];
    m.mapSites = [
      { ...clinic, kind: 'inn', icon: 'sign_inn' },
      { ...cityClinic, kind: 'inn', icon: 'sign_inn' },
      { ...portal, name: 'Willowmere Portal', kind: 'exit', icon: 'lm_portal' },
      { ...gym, kind: 'town', icon: 'lm_tower' },
      ...caves.map(c => ({ ...c, kind: 'cave', icon: 'lm_cave' })),
    ];

    // Kenney Tiny Town cells with the grass and plazas re-made in tools/build_region_tiles.py
    m.groundArt = new Uint8Array(m.w * m.h); m.groundArtSet = 'reach';
    const softEdge = (x, y) => [K.GROUND, K.TALL, K.FOREST].includes(get(m, x, y));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const i = idx(m, x, y), tile = get(m, x, y), variant = (x * 7 + y * 11 + x * y * 3) % 23;
      if (tile === K.GROUND && m.biomeAt(x, y) !== 'grove') m.groundArt[i] = variant < 2 ? 3 : variant < 9 ? 2 : 1;
      else if (tile === K.PLAZA) m.groundArt[i] = x >= 48 ? 110 : 44;
      else if (tile === K.ROAD) {
        const col = softEdge(x - 1, y) ? 0 : softEdge(x + 1, y) ? 2 : 1;
        const row = softEdge(x, y - 1) ? 1 : softEdge(x, y + 1) ? 3 : 2;
        m.groundArt[i] = row * 12 + col + 1;
      }
    }
    // Dressing: flower beds, berry bushes and route signs around Alderport and Copperleaf.
    root.AVRegionProps.scatter(m, W, { pick: (x, y, h) => [['reach_flowerbed', 1.2], ['reach_berry', 1.2], ['reach_sign', 1.1]][h % 3] });
    return m;
  }

  function buildInterior(suffix, W) {
    const { K, makeMap, get, key, idx } = W;
    const cave = caves.find(c => c.id === suffix);
    if (!cave && suffix !== gym.id) return null;
    const entry = cave || gym;
    const m = makeMap(submapId(suffix), 19, 17, { name: entry.name, kind: cave ? 'cave' : 'interior', biome: cave ? 'cave' : 'outskirts', theme: 'marble', outdoor: false });
    Object.assign(m, { region: 0, biomeAt: () => m.biome, floorStyle: 'stone', spawn: { x: 9, y: 14 }, pokemonRegion: true });
    const { paint, prop, npc } = builders(m, W);
    m.tiles.fill(cave ? K.CLIFF : K.WALL);
    if (suffix === 'saltglass') {
      paint(4, 6, 12, 12, K.FLOOR);
      paint(8, 10, 10, 16, K.FLOOR);
      paint(10, 7, 14, 10, K.WATER);
      prop(5, 7, 'o_crystal', 1, { light: '#82dfec' });
      prop(11, 11, 'o_crystal', 1, { light: '#82dfec' });
    } else if (cave) {
      paint(8, 7, 10, 16, K.FLOOR);
      paint(5, 4, 14, 8, K.FLOOR);
      paint(4, 8, 9, 11, K.FLOOR);
      prop(6, 5, 'o_crystal', 1, { light: '#e6aa82' });
      prop(13, 7, 'o_crystal', 1, { light: '#e6aa82' });
    } else {
      paint(2, 3, 16, 15, K.FLOOR);
      paint(8, 16, 10, 16, K.FLOOR);
      for (const [x, y] of [[4, 5], [14, 5], [4, 10], [14, 10]]) prop(x, y, 'o_pillar', 1.5);
      prop(5, 6, 't_torch', 1, { light: '#ffc07e' });
      prop(13, 6, 't_torch', 1, { light: '#ffc07e' });
      for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
        prop(8 + col, 8 + row, `modern_rug_${row * 3 + col}`, 1, { flat: true, block: false });
      }
      trainerActor(npc, 'gym');
    }
    if (cave) {
      m.groundArt = new Uint8Array(m.w * m.h);
      m.groundArtSet = 'crystalfront';
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (get(m, x, y) === K.FLOOR) m.groundArt[idx(m, x, y)] = get(m, x, y - 1) === K.CLIFF ? 27 : (x + y * 3) % 7 ? 52 : 50;
      }
      wildActors(npc, suffix);
    }
    for (const x of cave ? [9] : [8, 9, 10]) m.warps[key(x, 16)] = { to: id, x: entry.x, y: entry.y + 1, dir: 'down' };
    m.routes = [{ x: 9, y: 16, dy: 1, name: 'Verdant Reach' }];
    return m;
  }

  root.AVPokemonRegion = { id, name, arrival, clinic, cityClinic, gym, trainers, wild, build, buildInterior };
})(typeof window !== 'undefined' ? window : globalThis);
