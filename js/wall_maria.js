/* Wall Maria, the Titan frontier, and Marley. Coordinates are world tiles. */
(function (root) {
  'use strict';
  const id = 'journey:wall-maria';
  const name = 'Wall Maria & Marley';
  const home = { x: 13, y: 26, dir: 'right' };
  const infirmary = { name: 'Garrison Infirmary', x: 11, y: 23, dir: 'left' };
  const titans = [
    { id: 'wanderer', name: 'Wandering Titan', sprite: 'titan_wanderer', x: 34, y: 25, scale: 2.9,
      level: 2, cls: 'MONSTROSITY', element: 'PHYSICAL', hpMult: 0.55, biome: 'meadow' },
    { id: 'ridge', name: 'Ridge Titan', sprite: 'titan_ridge', x: 44, y: 15, scale: 3.4,
      level: 4, cls: 'TANK', element: 'EARTH', hpMult: 0.72, biome: 'grove' },
    { id: 'coast', name: 'Shore Titan', sprite: 'titan_shore', x: 51, y: 33, scale: 3.7,
      level: 6, cls: 'MONSTROSITY', element: 'WIND', hpMult: 0.8, biome: 'coast' },
  ];
  const titanUid = titanId => `${id}:${titanId}`;
  const docks = [
    { x: 58, y: 28, name: 'Sail to Marley', dir: 'left' },
    { x: 70, y: 28, name: 'Sail to Paradis', dir: 'right' },
  ];
  const districts = {
    wall: { name: 'Wall Maria', biome: 'meadow', tiles: 0 },
    breach: { name: 'Maria Breach', biome: 'ruins', tiles: 0 },
    plains: { name: 'Titan Plains', biome: 'meadow', tiles: 12 },
    forest: { name: 'Ridgewood', biome: 'grove', tiles: 12 },
    coast: { name: 'Paradis Landing', biome: 'coast', tiles: 12 },
    sea: { name: 'Paradis Strait', biome: 'coast', tiles: 12 },
    marley: { name: 'Marley', biome: 'coast', tiles: 24 },
  };
  function district(x, y) {
    if (x >= 69) return districts.marley;
    if (x >= 60) return districts.sea;
    if (x >= 54) return districts.coast;
    if (x >= 24 && x <= 30 && y >= 20 && y <= 30) return districts.breach;
    if (x < 27) return districts.wall;
    if (y < 22) return districts.forest;
    return districts.plains;
  }
  function build(W) {
    const { K, makeMap, idx, get, set, key } = W;
    const m = makeMap(id, 88, 49, { name, kind: 'journey', biome: 'meadow' });
    Object.assign(m, {
      region: 0, spawn: home, music: 'field', groundArtSet: 'maria',
      groundArt: new Uint8Array(m.w * m.h), wallFaces: new Uint8Array(m.w * m.h),
      biomeAt: (x, y) => district(x, y).biome, areaAt: (x, y) => district(x, y).name,
      areaLabels: [
        { x: 14, y: 10, name: 'Wall Maria' }, { x: 27, y: 28, name: 'Breach' },
        { x: 41, y: 9, name: 'Ridgewood' }, { x: 41, y: 29, name: 'Titan Plains' },
        { x: 55, y: 21, name: 'Paradis Landing' }, { x: 64, y: 35, name: 'Paradis Strait' },
        { x: 78, y: 16, name: 'Marley' },
      ],
      mapSites: [
        { x: 13, y: 21, kind: 'town', icon: 'lm_keep', name: 'Garrison Square' },
        { x: 27, y: 25, kind: 'ruin', icon: 'o_rubble', name: 'Maria Breach' },
        { x: 39, y: 35, kind: 'ruin', icon: 'lm_house', name: 'Burnt Farm' },
        { x: 58, y: 28, kind: 'tower', icon: 'lm_lighthouse', name: 'Paradis Ferry' },
        { x: 70, y: 28, kind: 'tower', icon: 'lm_lighthouse', name: 'Marley Ferry' },
        { x: 79, y: 24, kind: 'town', icon: 'lm_keep', name: 'Marley Customs House' },
        { x: 9, y: 26, kind: 'tower', icon: 'lm_portal', name: 'Willowmere Portal' },
        { x: 81, y: 33, kind: 'tower', icon: 'lm_portal', name: 'Willowmere Portal' },
      ],
      routes: [
        { x: 27, y: 25, dx: 1, name: 'Maria Breach' },
        ...docks.map(dock => ({ ...dock, dx: dock.dir === 'left' ? 1 : -1 })),
      ],
      journeyLegend: ['👑 You', '♜ City', '✦ Breach or ruins', '◆ Titan', '⚓ Ferry', '◉ Portal'],
    });
    const paint = (x1, y1, x2, y2, tile) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(m, x, y, tile);
    };
    const prop = (x, y, key, scale, opt = {}) => m.objs.push({ x, y, key, scale, block: true, ...opt });
    const npc = (x, y, name, key, opt) => m.npcs.push({ id: `${id}:${x},${y}`, x, y, name, key, wander: 0, ...opt });
    function road(...turns) {
      for (let i = 1; i < turns.length; i++) {
        const [x1, y1] = turns[i - 1], [x2, y2] = turns[i];
        const turn = x1 === x2;
        paint(Math.min(x1, x2) - Number(turn), Math.min(y1, y2) - Number(!turn),
          Math.max(x1, x2) + Number(turn), Math.max(y1, y2) + Number(!turn), K.ROAD);
      }
    }
    function building(x, y, w, d, name, theme = 'timber', wallH = 19, type = 'owhouse') {
      m.buildings.push({ x, y, w, d, name, theme, wallH, type, noDoor: true, door: { x: x + Math.floor(w / 2), y: y + d - 1 } });
    }
    m.tiles.fill(K.GROUND);
    paint(0, 0, 87, 1, K.WATER); paint(0, 47, 87, 48, K.WATER);
    paint(0, 0, 1, 48, K.WATER); paint(86, 0, 87, 48, K.WATER);
    for (let y = 2; y < 47; y++) {
      const coast = y < 10 || y > 40 ? 57 : y < 21 || y > 35 ? 58 : 59;
      paint(coast + 1, y, y < 10 || y > 40 ? 71 : 68, y, K.WATER);
    }
    paint(5, 14, 22, 35, K.PLAZA);
    paint(72, 17, 84, 37, K.PLAZA);
    for (const ridge of [[30, 7, 35, 11], [41, 5, 48, 7], [47, 10, 51, 12], [31, 37, 37, 40],
      [43, 36, 48, 38], [74, 10, 84, 12], [76, 41, 83, 43]]) paint(...ridge, K.CLIFF);
    paint(10, 29, 11, 40, K.WATER); paint(8, 38, 14, 41, K.WATER);

    road([13, 26], [23, 26], [23, 25], [36, 25], [36, 23], [48, 23], [48, 28], [57, 28]);
    road([13, 26], [13, 20], [20, 20]);
    road([13, 26], [13, 33], [18, 33]);
    road([40, 23], [40, 16], [48, 16]);
    road([43, 23], [43, 31], [40, 31], [40, 36]);
    road([51, 28], [51, 35], [55, 35]);
    road([71, 28], [81, 28], [81, 33]);
    road([76, 28], [76, 24], [83, 24]);
    paint(57, 27, 60, 29, K.BRIDGE);
    paint(68, 27, 71, 29, K.BRIDGE);
    paint(71, 38, 84, 38, K.PLAZA);

    // The buttresses step outward toward the breach, with no other land exit.
    const masonry = new Set();
    function wall(x1, y1, x2, y2, height) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
        set(m, x, y, K.CLIFF); m.height[idx(m, x, y)] = height; masonry.add(key(x, y));
      }
    }
    wall(3, 6, 24, 7, 6); wall(3, 7, 4, 42, 6); wall(3, 42, 24, 43, 6);
    wall(23, 7, 25, 16, 6); wall(23, 15, 27, 17, 6); wall(26, 17, 28, 22, 6);
    wall(26, 23, 28, 23, 1);
    wall(26, 27, 28, 27, 1);
    for (let y = 28; y <= 32; y++) wall(26, y, 28, y, y - 26);
    wall(23, 32, 27, 34, 6); wall(23, 34, 25, 42, 6);
    for (const [x, y] of [[5, 9], [5, 20], [5, 32], [12, 8], [20, 8], [25, 18], [25, 31], [9, 41], [17, 41]]) wall(x, y, x, y, 5);
    for (const [x, y] of [[25, 24], [27, 24], [28, 26], [29, 26], [28, 23], [25, 28], [30, 26]]) {
      prop(x, y, 'o_rubble', 1.25 + (x % 3) * 0.35, { block: false });
    }

    building(10, 15, 7, 4, 'Garrison Hall', 'mariaBrick', 27);
    building(6, 20, 4, 3, infirmary.name, 'mariaBrick');
    building(16, 22, 4, 3, 'Market Row', 'mariaBrick');
    building(7, 30, 3, 3, 'Canal House', 'mariaBrick');
    building(15, 30, 4, 3, 'Barracks', 'mariaBrick', 22);
    building(19, 14, 3, 4, 'Clocktower', 'mariaBrick', 32);
    building(18, 36, 4, 3, 'Supply House', 'mariaBrick');
    building(37, 33, 3, 3, 'Burnt Farm', 'gothic', 13, 'ruin');

    building(77, 19, 5, 5, 'Marley Customs House', 'marleyBrick', 34);
    building(72, 19, 3, 4, 'Signal Tower', 'marleyWorks', 41);
    building(82, 26, 3, 3, 'Harbor Offices', 'marleyBrick', 25);
    building(73, 31, 5, 4, 'Marley Warehouse', 'marleyWorks', 26);
    building(82, 33, 3, 4, 'Rail Depot', 'marleyBrick', 24);

    npc(14, 25, 'Scout Liaison', 'npc_captain', { lines: [
      'Head east through the rubble gap in Wall Maria. Titans are outside the wall, so scout the paths before you approach them.',
      'Follow the road to Paradis Landing. The ferry sails across the strait to Marley.',
    ] });
    npc(10, 23, 'Garrison Medic', 'npc_doctor', { act: 'field_rest' });
    npc(78, 26, 'Marley Harbor Clerk', 'npc_merchant', { lines: [
      'This is Marley. The ferry at the west pier returns to Paradis, and the portal by the rail depot leads to Willowmere.',
    ] });
    npc(80, 33, 'Harbor Medic', 'npc_doctor', { act: 'field_rest' });
    for (const [x, y] of [[9, 26], [81, 33]]) prop(x, y, 'lm_portal', 1.55,
      { name: 'Willowmere Portal', act: 'universePortal', light: '#c5a4ff' });
    for (const [i, dock] of docks.entries()) {
      const dest = docks[1 - i];
      prop(dock.x, dock.y, 'maria_ferry', 2.35, { name: dock.name, act: 'maria_ferry',
        destination: { to: id, x: dest.x + (dest.dir === 'left' ? -1 : 1), y: dest.y, dir: dest.dir }, flipX: i === 1 });
    }
    for (const entry of titans) prop(entry.x, entry.y, entry.sprite, entry.scale,
      { uid: titanUid(entry.id), name: entry.name, act: 'maria_titan', titan: entry.id });
    for (const [x, y] of [[56, 26], [57, 30], [72, 25], [73, 25], [71, 31], [72, 32], [81, 37], [84, 37]]) {
      prop(x, y, (x + y) % 2 ? 'f_crate' : 'f_barrel', 1.25);
    }
    for (const [x, y] of [[11, 25], [16, 27], [22, 24], [26, 26], [54, 29], [57, 26], [71, 26], [76, 26], [80, 29], [83, 31]]) {
      prop(x, y, 't_lamp', 1.25, { light: '#ffd390' });
    }

    const occupied = new Set(m.objs.concat(m.npcs).map(o => key(o.x, o.y)));
    const tileArt = { [K.GROUND]: 1, [K.ROAD]: 4, [K.PLAZA]: 7, [K.CLIFF]: 10 };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const tile = get(m, x, y), area = district(x, y), hash = ((x * 79) ^ (y * 193) ^ (x * y * 23)) % 97;
      const i = idx(m, x, y), v = hash % 3;
      m.variant[i] = v;
      if (tileArt[tile]) m.groundArt[i] = area.tiles + tileArt[tile] + v;
      if (tile === K.WATER || tile === K.BRIDGE) m.groundArt[i] = (tile === K.WATER ? 37 : 40) + v;
      if (y === 38 && x >= 71 && x <= 84) m.groundArt[i] = 46 + v;
      if (masonry.has(key(x, y))) m.wallFaces[i] = m.groundArt[i] = 43 + v;
      if (tile !== K.GROUND || occupied.has(key(x, y))) continue;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(m, x + dx, y + dy) !== K.GROUND);
      const chance = area === districts.forest ? 42 : area === districts.plains ? 10 : 5;
      if (!edge && hash < chance) {
        prop(x, y, hash % 3 ? 'map_outskirts_a' : 'map_outskirts_e', 1.45 + v * 0.27, { tree: true, sway: true });
      }
    }
    // Dressing: market stalls, wells and hay carts inside the wall; crates and gas lamps on Marley's docks.
    root.AVRegionProps.scatter(m, W, { pick: (x, y, h) => {
      const d = district(x, y);
      if (d === districts.marley) return h % 2 ? ['marley_crates', 1.2] : ['marley_gaslamp', 1.2, { light: '#ffd27a' }];
      if (d === districts.wall || d === districts.breach) return [['maria_stall', 1.45], ['maria_well', 1.3], ['maria_hay', 1.3]][h % 3];
      return null;
    } });
    return m;
  }

  root.AVWallMaria = { id, name, home, infirmary, titans, titanUid, build };
})(typeof window !== 'undefined' ? window : globalThis);
