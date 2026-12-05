/* An original Digital World with two network relays and a quarantined Core. */
(function (root) {
  'use strict';
  const id = 'journey:digital-world';
  const name = 'Digital World';
  const gateLock = 'digital-core-airlock';
  const caveId = `${id}:cache`;
  const home = { x: 10, y: 33, dir: 'up' };
  const clinic = { name: 'Boot Clinic', x: 9, y: 32, dir: 'up' };
  const partners = ['Agumon', 'Gabumon'];
  const partnerKey = `${id}:partner`;
  const caveEntry = { x: 25, y: 9 };
  const fights = {
    grove: { name: 'Packet Woods', card: 'Tentomon', x: 18, y: 17, level: 2, biome: 'grove' },
    cache: { name: 'Cache Cavern Relay', card: 'Keramon', x: 9, y: 5, level: 3, biome: 'cave', relay: true },
    factory: { name: 'Stackworks Relay', card: 'Infermon', x: 36, y: 32, level: 4, biome: 'storm', relay: true },
    core: { name: 'Core Spire', card: 'Diaboromon', x: 50, y: 12, level: 6, biome: 'rift', boss: true },
  };
  const relayIds = Object.keys(fights).filter(key => fights[key].relay);
  const fightUid = key => `${id}:${key}`;
  const biomes = [
    { name: 'Boot Village', biome: 'meadow', row: 0 },
    { name: 'Packet Woods', biome: 'grove', row: 12 },
    { name: 'Stackworks', biome: 'storm', row: 24 },
    { name: 'Core Spire', biome: 'rift', row: 36 },
    { name: 'Signal Causeway', biome: 'highlands', row: 0 },
  ];
  function district(x, y) {
    if (x >= 44) return biomes[3];
    if (x >= 30 && y >= 24) return biomes[2];
    if (x < 26 && y < 25) return biomes[1];
    if (x < 22 && y >= 25) return biomes[0];
    return biomes[4];
  }
  function paint(m, W, x1, y1, x2, y2, tile) {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) W.set(m, x, y, tile);
  }
  const prop = (m, x, y, key, scale, data = {}) => m.objs.push({ x, y, key, scale, block: true, ...data });
  const npc = (m, x, y, name, key, data) => m.npcs.push({ id: `${m.id}:${x},${y}`, x, y, name, key, wander: 0, ...data });
  function opponent(m, key) {
    const f = fights[key];
    // The Core terminal remains in place to report the result after the boss is beaten.
    prop(m, f.x, f.y, f.boss ? 'digital_core' : `cd_${f.card}`, f.boss ? 3 : 1.8,
      { uid: f.boss ? undefined : fightUid(key), name: f.boss ? f.name : f.card, act: 'digital_battle', fight: key,
        light: f.relay ? '#ff87c3' : f.boss ? '#b997fd' : null });
  }
  function texture(m, W, getRow) {
    const { K, idx, get } = W;
    const terrain = { [K.GROUND]: 1, [K.ROAD]: 4, [K.PLAZA]: 7, [K.CLIFF]: 10, [K.WALL]: 10, [K.FLOOR]: 7, [K.GATE]: 4 };
    m.groundArt = new Uint8Array(m.w * m.h);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const type = get(m, x, y), index = idx(m, x, y), v = ((x * 89) ^ (y * 97) ^ (x * y * 13)) % 3;
      if (terrain[type]) m.groundArt[index] = getRow(x, y) + terrain[type] + v;
      if (type === K.WATER) m.groundArt[index] = 49 + v;
      if (type === K.BRIDGE) m.groundArt[index] = 52 + v;
      m.variant[index] = v;
    }
  }
  function overworld(W) {
    const { K, makeMap, get, key } = W;
    const m = makeMap(id, 61, 43, { name, kind: 'journey', biome: 'meadow' });
    const gate = { x: 49, y: 19 };
    Object.assign(m, {
      region: 0, spawn: home, music: 'rift', groundArtSet: 'digital',
      areaAt: (x, y) => district(x, y).name, biomeAt: (x, y) => district(x, y).biome,
      journeyLegend: ['👑 You', '♜ Recovery hub', '✦ Relay or cavern', '◆ Encounter', '◉ Portal'],
      areaLabels: [
        { x: 11, y: 27, name: 'Boot Village' }, { x: 15, y: 12, name: 'Packet Woods' },
        { x: 24, y: 6, name: 'Cache Cavern' }, { x: 33, y: 23, name: 'Signal Causeway' },
        { x: 35, y: 35, name: 'Stackworks' }, { x: 50, y: 7, name: 'Core Spire' },
      ],
      mapSites: [
        { x: 9, y: 31, kind: 'town', icon: 'lm_house', name: clinic.name },
        { ...caveEntry, kind: 'cave', icon: 'lm_cave', name: 'Cache Cavern' },
        { x: 36, y: 28, kind: 'tower', icon: 'lm_tower', name: 'Stackworks Relay' },
        { x: 50, y: 12, kind: 'tower', icon: 'lm_obelisk', name: 'Core Spire' },
        { x: 7, y: 35, kind: 'tower', icon: 'lm_portal', name: 'Willowmere Portal' },
      ],
      routes: [
        { ...caveEntry, dy: -1, name: 'Cache Cavern' },
        { ...gate, dy: -1, name: 'Core Airlock' },
      ],
    });
    const fill = (x1, y1, x2, y2, tile) => paint(m, W, x1, y1, x2, y2, tile);
    const path = (...points) => {
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i];
        const dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
        for (let n = 0; n <= Math.abs(bx - ax) + Math.abs(by - ay); n++) {
          for (let side = -1; side <= 1; side++) {
            const x = ax + dx * n + side * Math.abs(dy);
            const y = ay + dy * n + side * Math.abs(dx);
            const wet = [K.WATER, K.BRIDGE].includes(get(m, x, y));
            W.set(m, x, y, wet ? K.BRIDGE : K.ROAD);
          }
        }
      }
    };
    const house = (x, y, w, d, label, theme, wallH) => m.buildings.push({ x, y, w, d, name: label,
      theme, wallH, type: 'owhouse', noDoor: true, door: { x: x + Math.floor(w / 2), y: y + d - 1 } });

    m.tiles.fill(K.WATER);
    fill(3, 7, 27, 26, K.GROUND); fill(7, 4, 22, 7, K.GROUND);
    fill(5, 25, 20, 38, K.GROUND); fill(7, 38, 16, 39, K.GROUND);
    fill(22, 17, 39, 26, K.GROUND); fill(28, 26, 42, 38, K.GROUND);
    fill(40, 7, 56, 18, K.GROUND); fill(44, 4, 53, 6, K.GROUND);
    fill(45, 18, 54, 20, K.GROUND);

    for (const box of [[4, 8, 13, 9], [3, 10, 5, 15], [21, 5, 25, 8], [7, 19, 11, 22],
      [18, 21, 22, 23], [29, 18, 33, 19], [28, 28, 30, 35], [39, 28, 42, 35],
      [40, 7, 43, 20], [54, 7, 56, 18], [44, 8, 51, 9], [44, 18, 47, 20], [51, 18, 54, 20]]) fill(...box, K.CLIFF);
    fill(7, 28, 18, 36, K.PLAZA); fill(31, 27, 38, 36, K.PLAZA); fill(46, 10, 53, 17, K.PLAZA);
    path([10, 35], [10, 25], [15, 25], [15, 17], [25, 17], [25, 9]);
    path([15, 25], [26, 25], [26, 21], [34, 21], [34, 33], [37, 33]);
    path([34, 21], [49, 21], [49, 13], [50, 13]);
    // The narrow airlock accepts access only after the two relay guardians fall.
    for (let x = 48; x <= 50; x++) {
      W.set(m, x, gate.y, K.GATE);
      m.triggers[key(x, gate.y)] = { type: 'gate', lock: gateLock, name: 'Core Airlock' };
    }

    prop(m, gate.x, gate.y, 'digital_barrier', 3.15, { block: false, hideWhenGateOpen: true });
    house(7, 28, 4, 3, clinic.name, 'digitalHub', 22);
    house(14, 29, 4, 3, 'Partner Station', 'digitalHub', 27);
    house(31, 27, 3, 3, 'Data Press', 'digitalPress', 32);
    house(36, 27, 3, 3, 'Stackworks Relay', 'digitalHub', 31);
    prop(m, caveEntry.x, caveEntry.y, 'cave_door', 1, { block: false, name: 'Cache Cavern' });
    m.warps[key(caveEntry.x, caveEntry.y)] = { to: caveId, dir: 'up' };
    prop(m, 7, 35, 'lm_portal', 1.6, { name: 'Willowmere Portal', act: 'universePortal', light: '#c5a4ff' });
    npc(m, 9, 31, 'Boot Medic', 'cd_Gatomon', { act: 'field_rest' });
    npc(m, 14, 32, 'Partner Guide', 'cd_Patamon', {
      act: 'digital_partner',
      lines: [
        'The routes beyond Boot Village have been rough since the relays went down.',
        'Agumon and Gabumon both offered to go with you. Who would you like me to introduce?',
      ],
    });
    npc(m, 11, 33, 'Boot Village Scout', 'cd_Palmon', { lines: [
      'The Partner Guide can introduce you to Agumon or Gabumon. The clinic can restore your party.',
      'Defeat Keramon in Cache Cavern and Infermon at Stackworks to open the Core Airlock.',
    ] });
    for (const [x, y, tint] of [[9, 35, '#67f4df'], [13, 29, '#67f4df'], [13, 20, '#aff7a3'], [23, 11, '#aff7a3'],
      [27, 22, '#729bec'], [32, 23, '#729bec'], [32, 31, '#fac37f'], [37, 35, '#fac37f'],
      [47, 17, '#c8a3ff'], [51, 17, '#c8a3ff'], [48, 11, '#c8a3ff'], [52, 12, '#c8a3ff']]) {
      prop(m, x, y, 'digital_node', 1.4, { light: tint });
    }
    for (const key of ['grove', 'factory', 'core']) opponent(m, key);

    const occupied = new Set(m.npcs.concat(m.objs).map(o => key(o.x, o.y)));
    for (let y = 7; y <= 24; y++) for (let x = 5; x <= 23; x++) {
      const hash = ((x * 83) ^ (y * 163) ^ (x * y * 11)) % 97;
      if (get(m, x, y) === K.GROUND && hash < 27 && !occupied.has(key(x, y))) prop(m, x, y, hash % 2 ? 'digital_tree' : 'map_outskirts_e',
        1.35 + (hash % 5) * 0.1, { tree: true, sway: true });
    }
    texture(m, W, (x, y) => district(x, y).row);
    // Dressing: holo terminals and relay pylons around the hubs; data cubes hover in the Core.
    root.AVRegionProps.scatter(m, W, { density: 55, pick: (x, y, h) => {
      const d = district(x, y);
      if (d.biome === 'rift') return ['dw_cube', 1.2, { light: '#ea5cbd' }];
      return h % 2 ? ['dw_terminal', 1.25, { light: '#4ad9e2' }] : ['dw_pylon', 1.3, { light: '#4ad9e2' }];
    } });
    return m;
  }

  function cave(W) {
    const { K, makeMap, key } = W;
    const m = makeMap(caveId, 19, 17, { name: 'Cache Cavern', kind: 'cave', biome: 'cave', outdoor: false });
    Object.assign(m, { region: 0, spawn: { x: 9, y: 14 }, biomeAt: () => 'cave', groundArtSet: 'digital',
      routes: [{ x: 9, y: 16, dy: 1, name: 'Packet Woods' }] });
    m.tiles.fill(K.CLIFF);
    paint(m, W, 3, 3, 15, 11, K.FLOOR);
    paint(m, W, 8, 11, 10, 16, K.FLOOR);
    paint(m, W, 3, 6, 6, 9, K.WATER);
    paint(m, W, 12, 6, 15, 9, K.WATER);
    for (const [x, y] of [[6, 4], [12, 4], [7, 10], [11, 10]]) prop(m, x, y, 'digital_node', 1.45, { light: '#85e5fd' });
    opponent(m, 'cache');
    m.warps[key(9, 16)] = { to: id, x: caveEntry.x, y: caveEntry.y + 1, dir: 'down' };
    texture(m, W, () => 36);
    return m;
  }
  root.AVDigital = { id, name, home, clinic, partners, partnerKey, fights, relayIds, fightUid, gateLock, caveId, overworld, cave };
})(typeof window !== 'undefined' ? window : globalThis);
