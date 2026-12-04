/* Crystalfront layout and encounter data. Coordinates are tile centers. */
(function (root) {
  'use strict';
  const id = 'rift:crystalfront';
  const name = 'Crystalfront';
  const azure = { x: 9, y: 39 };
  const home = { x: 9, y: 44, dir: 'up' };
  const returnPortal = { x: 8, y: 45 };
  const boss = { name: 'The Siege Regent', x: 61, y: 10, level: 6, cls: 'TACTICIAN', element: 'GRAVITY', hpMult: 0.62 };
  const sealsRequired = 3;
  const camps = [
    { id: 'mossback', town: 'Mossback Hollow', foe: 'Mossback', x: 13, y: 13, level: 1, cls: 'MONSTROSITY', element: 'NATURE', tint: '#a8ef91' },
    { id: 'moonfang', town: 'Moonfang Den', foe: 'Moonfang', x: 23, y: 24, level: 2, cls: 'ASSASSIN', element: 'DARK', tint: '#c99bff' },
    { id: 'graniteback', town: 'Graniteback Quarry', foe: 'Graniteback', x: 23, y: 42, level: 3, cls: 'TANK', element: 'EARTH', tint: '#e3c89a' },
    { id: 'sapphire', town: 'Sapphire Ward', foe: 'Sapphire Keeper', x: 39, y: 11, level: 4, cls: 'MAGE', element: 'WATER', tint: '#78e8ff' },
    { id: 'emberthorn', town: 'Emberthorn Camp', foe: 'Emberthorn', x: 49, y: 29, level: 5, cls: 'FIGHTER', element: 'FIRE', tint: '#ffb26c' },
    { id: 'cinderbeak', town: 'Cinderbeak Roost', foe: 'Cinderbeak', x: 58, y: 38, level: 6, cls: 'RANGER', element: 'WIND', tint: '#fdd18d' },
  ];
  const caveId = camp => `${id}:${camp.id}`;
  const caveEntrance = camp => ({ x: camp.x + 3, y: camp.y - 1 });

  function builders(m, W) {
    const { K, idx, set } = W;
    const paint = (x1, y1, x2, y2, t) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(m, x, y, t);
    };
    const prop = (x, y, key, scale, extra = {}) => m.objs.push({ x, y, key, scale, block: true, ...extra });
    const npc = (x, y, name, key, extra = {}) => m.npcs.push({ id: `${m.id}:${x},${y}`, x, y, name, key, wander: 0, ...extra });
    const building = (x, y, w, d, name, theme) => m.buildings.push({ x, y, w, d, name, theme,
      type: 'house', noDoor: true, wallH: 20, door: { x: x + Math.floor(w / 2), y: y + d - 1 } });
    const art = (x, y, tile) => { m.groundArt[idx(m, x, y)] = tile; };
    return { K, paint, prop, npc, building, art };
  }

  function overworld(W) {
    const { K, makeMap, key, get } = W;
    const m = makeMap(id, 69, 51, { name, kind: 'expedition', biome: 'meadow' });
    Object.assign(m, { region: 0, spawn: home, music: 'field', groundArt: new Uint8Array(m.w * m.h), groundArtSet: 'rift', routes: [], caveDoors: {} });
    const { paint, prop, npc, building, art } = builders(m, W);
    const factions = [{ name: 'Azure Nexus', ...azure }, { name: 'Enemy Nexus', x: boss.x, y: boss.y }];
    const districts = [...factions, ...camps.map(camp => ({ ...camp, name: camp.town }))];
    m.areaLabels = [
      { ...factions[0], y: azure.y - 3 }, { ...factions[1], x: 60, y: 5 },
      ...camps.map(c => ({ x: c.x, y: c.y + 3, name: c.town })),
    ];
    function district(x, y) {
      return districts.reduce((near, current) => Math.hypot(x - current.x, y - current.y) < Math.hypot(x - near.x, y - near.y) ? current : near);
    }
    m.areaAt = (x, y) => district(x, y).name;
    m.biomeAt = (x, y) => x >= 57 && y <= 16 ? 'ruins' : 'meadow';
    m.mapSites = [
      { ...azure, kind: 'town', icon: 'lm_castle', name: 'Azure Nexus' },
      { x: boss.x, y: boss.y, kind: 'tower', icon: 'lm_tower', name: 'Enemy Nexus' },
    ];

    m.tiles.fill(K.GROUND);
    paint(0, 0, 68, 1, K.WATER); paint(0, 49, 68, 50, K.WATER);
    paint(0, 0, 1, 50, K.WATER); paint(67, 0, 68, 50, K.WATER);
    for (let i = 2; i < 7; i++) {
      const edge = Math.max(1, 7 - i);
      paint(2, i, 2 + edge, i, K.WATER); paint(66 - edge, i, 66, i, K.WATER);
      paint(2, 50 - i, 2 + edge, 50 - i, K.WATER); paint(66 - edge, 50 - i, 66, 50 - i, K.WATER);
    }
    for (const p of [[7, 5, 20, 7], [17, 11, 24, 15], [5, 28, 14, 35], [17, 40, 27, 46], [38, 5, 46, 9],
      [43, 17, 51, 23], [32, 36, 41, 42], [56, 42, 64, 46]]) paint(...p, K.TALL);
    for (const p of [[26, 4, 31, 7], [13, 19, 16, 23], [25, 33, 30, 36], [38, 29, 41, 34], [49, 5, 54, 7],
      [56, 22, 61, 25], [61, 44, 65, 47]]) paint(...p, K.CLIFF);
    for (let y = 1; y < 50; y++) {
      const bend = Math.round(15 + 0.79 * y + Math.sin((y + 1) / 8) * 3);
      const width = y >= 31 && y <= 39 ? 4 : 2;
      paint(bend - width, y, bend + width, y, K.WATER);
    }
    paint(2, 17, 6, 23, K.WATER);
    paint(65, 31, 66, 38, K.WATER);
    const trail = (...points) => {
      for (let i = 1; i < points.length; i++) {
        const [[x1, y1], [x2, y2]] = points.slice(i - 1, i + 1);
        const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
        for (let step = 0; step <= steps; step++) {
          const x = Math.round(x1 + (x2 - x1) * step / steps);
          const y = Math.round(y1 + (y2 - y1) * step / steps);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const tile = get(m, x + dx, y + dy);
            W.set(m, x + dx, y + dy, tile === K.WATER || tile === K.BRIDGE ? K.BRIDGE : K.ROAD);
          }
        }
      }
    };
    trail([9, 39], [9, 16], [16, 15], [16, 10], [39, 10], [45, 13], [52, 13], [59, 11]);
    trail([9, 39], [17, 34], [25, 25], [35, 25], [47, 24], [53, 19], [59, 17], [60, 13]);
    trail([9, 44], [24, 44], [27, 46], [53, 46], [58, 41], [58, 35], [63, 30], [63, 17], [61, 14]);
    trail([49, 25], [49, 30], [54, 33], [58, 35]);
    paint(4, 36, 13, 46, K.PLAZA);
    paint(56, 7, 64, 15, K.PLAZA);

    for (const camp of camps) {
      const { x, y, town, tint } = camp;
      paint(x - 3, y - 2, x + 4, y + 2, K.PLAZA);
      building(x - 3, y - 3, 3, 2, `${town} Lodge`, camp.level < 4 ? 'riftLodge' : 'riftHall');
      npc(x - 2, y + 1, `${camp.foe} Campkeeper`, 'npc_guard', { act: 'rift_rest' });
      const entry = caveEntrance(camp);
      prop(entry.x, entry.y, 'cave_door', 1, { name: `${town} Cave`, block: false, light: tint });
      prop(entry.x + 1, entry.y + 1, 't_lamp', 1, { light: tint });
      m.warps[key(entry.x, entry.y)] = { to: caveId(camp), dir: 'up' };
      m.caveDoors[camp.id] = entry;
      m.mapSites.push({ ...entry, kind: 'cave', icon: 'lm_cave', name: `${town} Cave` });
    }
    building(4, 36, 4, 3, 'Azure Infirmary', 'riftHall');
    building(11, 42, 3, 3, 'Supply Hall', 'riftLodge');
    prop(azure.x, azure.y, 'azure_nexus', 2.65, { light: '#79e9ff' });
    prop(boss.x, boss.y, 'ember_nexus', 2.65, { light: '#ff775e', act: 'rift_challenge', challenge: 'enemy' });
    for (const [x, y, color] of [[6, 42, '#89dcff'], [12, 39, '#89dcff'], [55, 11, '#ff7869'], [65, 12, '#ff7869'],
      [30, 12, '#79e3ce'], [44, 22, '#79e3ce'], [43, 44, '#79e3ce']]) prop(x, y, 'lm_obelisk', 1.55, { light: color });
    npc(7, 42, 'Azure Quartermaster', 'npc_scholar', { act: 'rift_rest' });
    npc(11, 38, 'Azure Marshal', 'npc_captain', { lines: [
      `Recover ${sealsRequired} seals from the jungle caves to challenge the Siege Regent at the Enemy Nexus.`,
      'Campkeepers restore your party for free. Open the Region map for cave entrances and bridges.',
    ] });
    prop(returnPortal.x, returnPortal.y, 'lm_portal', 1.45, { light: '#c5a4ff', act: 'universePortal' });
    m.routes.push({ ...returnPortal, dx: -1, name: 'Willowmere Portal' });

    const occupied = new Set(m.objs.concat(m.npcs).map(o => key(o.x, o.y)));
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) occupied.add(key(x, y));
    for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < m.w - 2; x++) {
      const tile = get(m, x, y), hash = (x * 191 + y * 131 + x * y * 17) % 97;
      if (tile === K.GROUND) {
        art(x, y, hash < 7 ? 3 : hash < 44 ? 2 : 1);
        const nearRoad = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => get(m, x + dx, y + dy) === K.ROAD);
        if (!occupied.has(key(x, y)) && !nearRoad && hash < 11) prop(x, y, 'map_outskirts_a', 1.45 + (hash % 3) / 5, { tree: true, sway: true });
      } else if (tile === K.PLAZA) art(x, y, 44);
      else if (tile === K.ROAD) {
        const edge = (dx, dy) => [K.GROUND, K.TALL].includes(get(m, x + dx, y + dy));
        const column = edge(-1, 0) ? 0 : edge(1, 0) ? 2 : 1;
        const row = edge(0, -1) ? 1 : edge(0, 1) ? 3 : 2;
        art(x, y, row * 12 + column + 1);
      }
    }
    // Dressing: crystal clusters and field tents around the lodges and the Azure Nexus.
    root.AVRegionProps.scatter(m, W, { density: 50, pick: (x, y, h) => h % 3 ? ['rift_crystals', 1.25, { light: '#7ef0ff' }] : ['rift_tent', 1.4] });
    return m;
  }

  function cave(camp, W) {
    const { K, makeMap, get, key } = W, entrance = caveEntrance(camp);
    const m = makeMap(caveId(camp), 19, 17, { name: `${camp.town} Cave`, kind: 'cave', biome: 'cave', outdoor: false });
    Object.assign(m, { region: 0, spawn: { x: 9, y: 15 }, biomeAt: () => 'cave', floorStyle: 'stone',
      groundArt: new Uint8Array(m.w * m.h), groundArtSet: 'crystalfront' });
    const { paint, prop, art } = builders(m, W);
    m.tiles.fill(K.CLIFF);
    paint(6, 11, 12, 15, K.FLOOR);
    paint(8, 6, 10, 11, K.FLOOR);
    paint(4, 3, 14, 7, K.FLOOR);
    const side = camp.level % 2 ? 1 : -1;
    const wing = 9 + side * 6;
    paint(Math.min(9, wing), 9, Math.max(9, wing), 10, K.FLOOR);
    paint(wing - 1, 7, wing + 1, 11, K.FLOOR);
    paint(9, 16, 9, 16, K.FLOOR);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (get(m, x, y) === K.FLOOR) {
        const edge = get(m, x, y - 1) === K.CLIFF;
        art(x, y, edge ? 27 : (x * 7 + y * 3) % 11 < 2 ? 50 : 52);
      }
    }
    for (const [x, y] of [[6, 13], [12, 13], [5, 5], [13, 5], [wing, 8]]) prop(x, y, 'o_crystal', 1, { light: camp.tint });
    prop(9, 4, 'lm_obelisk', 1.75, { light: camp.tint, act: 'rift_challenge', challenge: camp.id });
    m.warps[key(9, 16)] = { to: id, x: entrance.x, y: entrance.y + 1, dir: 'down' };
    m.routes = [{ x: 9, y: 4, dy: -1, name: camp.foe }, { x: 9, y: 16, dy: 1, name: camp.town }];
    return m;
  }

  root.AVCrystalfront = { id, name, home, boss, camps, sealsRequired, caveId, overworld, cave };
})(typeof window !== 'undefined' ? window : globalThis);
