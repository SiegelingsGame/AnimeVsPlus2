/* Verdant Reach — original Pokémon region layout and encounter data. */
(function (root) {
  'use strict';
  const id = 'pokemon:verdant';
  const name = 'Verdant Reach';
  const arrival = { to: id, x: 23, y: 35, dir: 'up' };
  const portals = {
    verdant: { x: 23, y: 37, key: 'lm_portal', scale: 1.65, light: '#c77dff', act: 'universePortal', block: true },
  };
  const clinic = { x: 16, y: 31, name: 'Field Clinic' };
  const areas = [
    { name: 'Aspenwood', biome: 'grove', x: 13, y: 4 },
    { name: 'Flintstep Ridge', biome: 'highlands', x: 12, y: 24 },
    { name: 'Glasswater Bay', biome: 'coast', x: 38, y: 13 },
    { name: 'Verdant Station', biome: 'meadow', x: 25, y: 33 },
  ];
  const wild = [
    { card: 'Caterpie', x: 21, y: 27, level: 1 },
    { card: 'Bidoof', x: 25, y: 23, level: 2 },
    { card: 'Shinx', x: 16, y: 11, level: 3 },
    { card: 'Eevee', x: 8, y: 8, level: 4 },
    { card: 'Pikachu', x: 22, y: 6, level: 5 },
    { card: 'Geodude', x: 11, y: 21, level: 4 },
    { card: 'Phanpy', x: 6, y: 27, level: 5 },
    { card: 'Onix', x: 6, y: 17, level: 8 },
    { card: 'Magikarp', x: 35, y: 29, level: 2 },
    { card: 'Psyduck', x: 39, y: 20, level: 4 },
    { card: 'Squirtle', x: 34, y: 10, level: 6 },
    { card: 'Vaporeon', x: 41, y: 6, level: 9 },
  ];

  function build({ K, makeMap, get, set, idx }) {
    const m = makeMap(id, 47, 39, { name, kind: 'sanctuary', biome: 'meadow' });
    m.region = 0;
    m.spawn = { x: arrival.x, y: arrival.y };
    m.areaLabels = areas;
    const area = (x, y) => x >= 32 ? areas[2] : y >= 26 && x >= 13 ? areas[3] : y < 15 || x >= 19 ? areas[0] : areas[1];
    m.areaAt = (x, y) => area(x, y).name;
    m.biomeAt = (x, y) => area(x, y).biome;
    const paint = (x1, y1, x2, y2, tile) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(m, x, y, tile);
    };
    const prop = (x, y, sprite, scale, extra = {}) => m.objs.push({ x, y, key: sprite, scale, block: true, ...extra });
    const npc = (x, y, actorName, sprite, data) => m.npcs.push({ id: `${id}:${x},${y}`, x, y, key: sprite, name: actorName, wander: 0, ...data });
    m.tiles.fill(K.GROUND);
    for (const [x1, y1, x2, y2] of [[4, 4, 13, 9], [11, 10, 20, 12], [20, 4, 24, 8], [3, 16, 8, 19],
      [4, 26, 12, 29], [18, 22, 26, 27], [33, 7, 36, 11], [35, 19, 42, 23], [34, 28, 42, 31]]) paint(x1, y1, x2, y2, K.TALL);

    // The river links the north cove to the southern estuary. Two bridges close the route loop.
    paint(0, 0, 46, 1, K.WATER);
    paint(0, 38, 46, 38, K.WATER);
    paint(0, 0, 1, 38, K.WATER);
    paint(45, 0, 46, 38, K.WATER);
    for (let y = 1; y < 38; y++) {
      const x = 29 + Math.round(1.5 * Math.sin(y / 5));
      paint(x - 1, y, x + 1, y, K.WATER);
    }
    paint(33, 2, 44, 4, K.WATER);
    paint(38, 5, 44, 5, K.WATER);
    paint(42, 6, 44, 12, K.WATER);
    paint(36, 32, 44, 37, K.WATER);
    paint(33, 34, 35, 37, K.WATER);

    paint(22, 8, 23, 36, K.ROAD);
    paint(9, 12, 22, 13, K.ROAD);
    paint(9, 13, 10, 31, K.ROAD);
    paint(9, 30, 35, 31, K.ROAD);
    paint(22, 14, 36, 15, K.ROAD);
    paint(34, 14, 35, 31, K.ROAD);
    paint(34, 10, 40, 11, K.ROAD);
    paint(22, 8, 26, 9, K.ROAD);
    for (const y of [14, 15, 30, 31]) paint(27, y, 32, y, K.BRIDGE);
    paint(14, 30, 26, 35, K.PLAZA);
    paint(22, 36, 24, 37, K.PLAZA);
    paint(36, 13, 41, 17, K.PLAZA);
    paint(3, 21, 7, 23, K.CLIFF);
    paint(3, 14, 6, 15, K.CLIFF);
    paint(4, 31, 7, 33, K.CLIFF);

    for (const [x, y, w, d, buildingName, theme, sign] of [
      [14, 26, 5, 4, clinic.name, 'marble', 'sign_inn'],
      [17, 34, 5, 3, 'Ranger Station', 'timber', null],
      [38, 9, 4, 3, 'Bay Lookout', 'concrete', null],
    ]) m.buildings.push({ x, y, w, d, name: buildingName, theme, sign, type: 'house', noDoor: true,
      door: { x: x + Math.floor(w / 2), y: y + d - 1 }, wallH: 20 });
    for (const [x, y] of [[3, 5], [4, 10], [5, 6], [6, 10], [8, 4], [10, 5], [12, 7], [14, 6], [15, 9],
      [16, 4], [18, 6], [19, 8], [20, 11], [25, 5], [26, 12], [15, 15], [16, 18], [13, 23], [28, 20],
      [4, 35], [7, 36], [11, 34], [43, 16], [43, 23], [41, 27]]) prop(x, y, 'map_outskirts_a', 1.9, { tree: true, sway: true });
    for (const [x, y] of [[5, 20], [8, 22], [11, 18], [13, 20], [7, 28], [12, 28], [26, 21]]) prop(x, y, 'o_boulder', 1);
    for (const [x, y] of [[15, 33], [20, 32], [25, 33], [36, 16], [41, 16]]) prop(x, y, 't_lamp', 1, { light: '#ffe5b6' });
    prop(39, 15, 't_fountain', 1.55);
    m.objs.push(portals.verdant);
    npc(clinic.x, clinic.y, 'Field Medic', 'npc_girl', { act: 'pokemon_heal' });
    npc(24, 34, 'Field Ranger', 'npc_guard', { lines: [
      'Welcome to Verdant Reach! Approach a wild Pokémon and interact to challenge it. Win the battle to catch it.',
      'Caterpie is just north of the station. The Field Medic can restore your whole party.',
    ] });
    for (const encounter of wild) npc(encounter.x, encounter.y, encounter.card, `pk_${encounter.card}`, { act: 'pokemon_wild', encounter });
    m.routes = [{ x: 23, y: 37, name: 'Willowmere Portal', dy: 1 }, { ...clinic, dy: -1 }];

    // Tiny Town atlas cells, row-major. Zero keeps the renderer's biome terrain.
    m.groundArt = new Uint8Array(m.w * m.h);
    const road = (x, y) => ![K.GROUND, K.TALL, K.VOID].includes(get(m, x, y));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const i = idx(m, x, y), tile = get(m, x, y), variant = (x * 7 + y * 11 + x * y * 3) % 23;
      if (tile === K.GROUND) m.groundArt[i] = variant < 2 ? 3 : variant < 9 ? 2 : 1;
      else if (tile === K.PLAZA) m.groundArt[i] = 44;
      else if (tile === K.ROAD) {
        const col = !road(x - 1, y) ? 0 : !road(x + 1, y) ? 2 : 1;
        const row = !road(x, y - 1) ? 1 : !road(x, y + 1) ? 3 : 2;
        m.groundArt[i] = row * 12 + col + 1;
      }
    }
    return m;
  }

  root.AVPokemonRegion = { id, name, arrival, portals, clinic, wild, build };
})(typeof window !== 'undefined' ? window : globalThis);
