/* Original Naruto-inspired region. All coordinates use the world tile grid. */
(function (root) {
  'use strict';
  const id = 'journey:shinobi';
  const name = 'Shinobi Lands';
  const arrival = { to: id, x: 48, y: 39, dir: 'up' };
  const portal = { x: 53, y: 41 };
  const districts = {
    leaf: { name: 'Konoha · Hidden Leaf', biome: 'meadow', tile: 0 },
    rain: { name: 'Amegakure · Hidden Rain', biome: 'storm', tile: 12 },
    sand: { name: 'Sunagakure · Hidden Sand', biome: 'coast', tile: 24 },
    ridge: { name: 'Cedar Ridge', biome: 'grove', tile: 0 },
    outskirts: { name: 'Leaf Outskirts', biome: 'meadow', tile: 0 },
    canal: { name: 'Canal Road', biome: 'marsh', tile: 12 },
    pass: { name: 'Windcut Pass', biome: 'coast', tile: 24 },
    crossing: { name: 'Cedar Crossing', biome: 'grove', tile: 0 },
  };
  const places = {
    hokage: { name: 'Hokage Hall', x: 47, y: 27, theme: 'leafRed', floor: 'tatami', keeper: 'Mission Clerk', sprite: 'npc_scholar',
      lines: ['The west road splits at Cedar Crossing. Take the canal road north to the Hidden Rain or follow the old riverbed west to the Hidden Sand.'] },
    ramen: { name: 'Ichiraku Ramen', x: 42, y: 37, theme: 'leafBlue', floor: 'wood', keeper: 'Ramen Cook', sprite: 'npc_innkeeper' },
    sluice: { name: 'Rain Sluice', x: 24, y: 10, theme: 'rainTower', floor: 'stone', keeper: 'Sluice Keeper', sprite: 'npc_miner',
      lines: ['The high canal spills here during a storm. The walkways above keep the lower market dry.'] },
    kazekage: { name: 'Kazekage Hall', x: 14, y: 35, theme: 'sandAdobe', floor: 'stone', keeper: 'Sand Steward', sprite: 'npc_captain',
      lines: ['The sandstone ridges shelter the village from the wind. Follow the lamps east to find the canyon pass back to Cedar Crossing.'] },
  };
  const roomId = suffix => `${id}:${suffix}`;
  const paint = (m, W, x1, y1, x2, y2, tile) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) W.set(m, x, y, tile);
  };
  const prop = (m, x, y, key, scale, extra = {}) => m.objs.push({ x, y, key, scale, block: true, ...extra });
  const npc = (m, x, y, name, key, extra) => m.npcs.push({ id: `${m.id}:${x},${y}`, x, y, name, key, wander: 0, ...extra });

  function area(x, y) {
    if (x >= 38 && x <= 59 && y >= 24 && y <= 44) return districts.leaf;
    if (x <= 28 && y <= 20) return districts.rain;
    if (x <= 28 && y >= 33) return districts.sand;
    if (x >= 36 && y < 24) return districts.ridge;
    if (x >= 37 && y >= 24) return districts.outskirts;
    if (y < 27) return districts.canal;
    if (x < 30 && y >= 33) return districts.pass;
    return districts.crossing;
  }

  function overworld(W) {
    const { K, makeMap, get, set, key, idx } = W;
    const m = makeMap(id, 65, 51, { name, kind: 'journey', biome: 'meadow' });
    Object.assign(m, {
      region: 0, spawn: { x: arrival.x, y: arrival.y }, music: 'forest',
      biomeAt: (x, y) => area(x, y).biome, areaAt: (x, y) => area(x, y).name,
      groundArt: new Uint8Array(m.w * m.h), groundArtSet: 'shinobi',
      areaLabels: [
        { x: 48, y: 23, name: 'Konoha' }, { x: 17, y: 6, name: 'Hidden Rain' },
        { x: 14, y: 31, name: 'Hidden Sand' }, { x: 49, y: 14, name: 'Cedar Ridge' }, { x: 29, y: 25, name: 'Canal Road' },
        { x: 33, y: 35, name: 'Cedar Crossing' }, { x: 25, y: 46, name: 'Windcut Pass' },
      ],
      mapSites: [
        { x: 47, y: 27, kind: 'town', icon: 'lm_castle', name: 'Hokage Hall' },
        { x: 42, y: 37, kind: 'shop', icon: 'sign_inn', name: 'Ichiraku Ramen' },
        { x: 48, y: 44, kind: 'tower', icon: 'lm_tower', name: 'Leaf Gate' },
        { x: 16, y: 12, kind: 'town', icon: 'lm_castle', name: 'Amegakure' },
        { x: 24, y: 10, kind: 'cave', icon: 'lm_cave', name: 'Rain Sluice' },
        { x: 14, y: 35, kind: 'town', icon: 'lm_castle', name: 'Kazekage Hall' },
        { ...portal, kind: 'tower', icon: 'lm_portal', name: 'Willowmere Portal' },
      ],
      routes: [{ ...portal, dy: -1, name: 'Willowmere Portal' }],
    });
    const fill = (x1, y1, x2, y2, tile) => paint(m, W, x1, y1, x2, y2, tile);
    function road(...points) {
      for (let i = 1; i < points.length; i++) {
        const [x1, y1] = points[i - 1], [x2, y2] = points[i];
        const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
        // Each pair is an axis-aligned segment. Roads are three tiles wide.
        for (let step = 0; step <= Math.abs(x2 - x1) + Math.abs(y2 - y1); step++) {
          const x = x1 + step * dx, y = y1 + step * dy;
          for (let offset = -1; offset <= 1; offset++) {
            const tx = x + offset * Math.abs(dy), ty = y + offset * Math.abs(dx);
            const tile = get(m, tx, ty);
            set(m, tx, ty, tile === K.WATER || tile === K.BRIDGE ? K.BRIDGE : K.ROAD);
          }
        }
      }
    }
    function house(x, y, w, d, theme, label, room, wallH = 19) {
      const door = { x: x + Math.floor(w / 2), y: y + d - 1 };
      m.buildings.push({ x, y, w, d, theme, name: label, door, wallH, type: 'owhouse', noDoor: !room });
      if (room) m.warps[key(door.x, door.y)] = { to: roomId(room), dir: 'up' };
    }
    m.tiles.fill(K.GROUND);
    fill(0, 0, 64, 1, K.CLIFF); fill(0, 49, 64, 50, K.CLIFF);
    fill(0, 0, 1, 50, K.CLIFF); fill(63, 0, 64, 50, K.CLIFF);

    // Rain's two lock basins split the village into canal-side blocks.
    fill(4, 7, 27, 18, K.PLAZA);
    fill(9, 2, 11, 19, K.WATER);
    fill(20, 4, 22, 23, K.WATER);
    fill(10, 15, 22, 17, K.WATER);
    fill(22, 21, 34, 23, K.WATER);
    fill(33, 22, 35, 42, K.WATER);
    fill(34, 40, 36, 48, K.WATER);
    fill(44, 7, 52, 10, K.WATER);
    fill(46, 6, 50, 11, K.WATER);
    fill(58, 5, 60, 9, K.CLIFF);
    fill(49, 16, 56, 19, K.CLIFF);

    // The Sand settlement sits inside a ring of broken sandstone ridges.
    for (const ridge of [[3, 29, 11, 31], [17, 29, 25, 31], [23, 32, 27, 35],
      [3, 32, 5, 45], [5, 46, 22, 47], [26, 40, 30, 47], [30, 30, 32, 32]]) fill(...ridge, K.CLIFF);
    fill(7, 33, 22, 44, K.PLAZA);

    // The Leaf wall leaves the gate at the end of the sandy main street.
    fill(39, 24, 58, 43, K.PLAZA);
    fill(38, 22, 59, 24, K.CLIFF);
    fill(38, 24, 38, 44, K.WALL); fill(59, 24, 59, 44, K.WALL);
    fill(38, 44, 46, 44, K.WALL); fill(50, 44, 59, 44, K.WALL);
    road([16, 12], [25, 12], [25, 25], [30, 25], [30, 34], [32, 34], [32, 47], [48, 47], [48, 28]);
    road([7, 12], [16, 12], [16, 19]);
    road([14, 36], [14, 41], [23, 41], [23, 37], [32, 37]);
    road([27, 12], [37, 12], [37, 15], [61, 15], [61, 47], [48, 47]);
    road([41, 39], [55, 39]);
    road([41, 32], [56, 32]);

    house(44, 25, 7, 3, places.hokage.theme, places.hokage.name, 'hokage', 27);
    house(40, 35, 4, 3, places.ramen.theme, places.ramen.name, 'ramen');
    house(40, 27, 3, 3, 'leafBlue', 'Leaf Supply House');
    house(54, 26, 4, 4, 'leafRed', 'Ninja Academy', null, 22);
    house(54, 35, 4, 3, 'leafBlue', 'Flower Shop');
    house(51, 35, 2, 2, 'leafRed', 'Leaf Residence');

    house(13, 8, 5, 3, 'rainTower', 'Canal Watch', null, 31);
    house(5, 8, 3, 3, 'rainNeon', 'Rain Tower', null, 37);
    house(23, 8, 3, 3, places.sluice.theme, places.sluice.name, 'sluice', 26);
    house(13, 18, 3, 3, 'rainTower', 'Rain Market', null, 24);
    house(17, 18, 3, 3, 'rainNeon', 'Pump House', null, 29);

    house(11, 32, 7, 4, places.kazekage.theme, places.kazekage.name, 'kazekage', 28);
    house(7, 36, 4, 3, 'sandAdobe', 'Pottery Court');
    house(18, 36, 4, 3, 'sandAdobe', 'Puppet Workshop');
    house(8, 42, 4, 3, 'sandAdobe', 'Caravan Post');
    house(17, 42, 4, 3, 'sandAdobe', 'Sand Residence');

    prop(m, 48, 44, 'shinobi_leaf_gate', 5, { block: false });
    prop(m, portal.x, portal.y, 'lm_portal', 1.7, { name: 'Willowmere Portal', light: '#c5a4ff', act: 'universePortal' });
    npc(m, 49, 40, 'Leaf Gate Guard', 'npc_guard', { lines: [
      'Welcome to Konoha. Ichiraku is west of the main street and the Hokage Hall is at the top.',
      'Leave through the south gate, then turn west at the river bridge for the Hidden Rain and Hidden Sand.',
    ] });
    npc(m, 48, 14, 'Cedar Lookout', 'npc_scholar', { lines: [
      'West takes you down to the Hidden Rain. East follows the ridge around the Leaf wall back to the south gate.',
    ] });
    npc(m, 16, 13, 'Rain Patrol', 'npc_guard', { lines: ['The upper bridge links all three canal wards. The sluice entrance is east of here.'] });
    npc(m, 16, 39, 'Sand Guide', 'npc_merchant', { lines: ['Welcome to the Hidden Sand. The Kazekage Hall is just north of the plaza.'] });
    for (const [x, y] of [[40, 41], [57, 41], [41, 31], [56, 32], [46, 30], [52, 29]]) {
      prop(m, x, y, 'map_outskirts_a', 1.7, { tree: true, sway: true });
    }
    for (const [x, y] of [[7, 11], [18, 10], [26, 9], [19, 19]]) prop(m, x, y, 'shinobi_rain_pipe', 2);
    prop(m, 42, 34, 'map_outskirts_d', 1.3, { block: false });
    prop(m, 56, 38, 'map_outskirts_d', 1.3, { block: false });
    for (const [x, y] of [[45, 40], [51, 40], [45, 33], [51, 33], [12, 13], [19, 13], [23, 13], [26, 14], [12, 39], [17, 40], [25, 36], [31, 35]]) {
      prop(m, x, y, 't_lamp', 1.25, { light: y < 24 ? '#89dbe4' : '#ffd08b' });
    }

    const tiles = { [K.GROUND]: 1, [K.ROAD]: 4, [K.PLAZA]: 7, [K.CLIFF]: 10 };
    const occupied = new Set(m.objs.concat(m.npcs).map(o => key(o.x, o.y)));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const tile = get(m, x, y), district = area(x, y), hash = ((x * 71) ^ (y * 137) ^ (x * y * 29)) % 97;
      const variant = hash % 3;
      if (tiles[tile]) m.groundArt[idx(m, x, y)] = district.tile + tiles[tile] + variant;
      if (tile === K.WATER || tile === K.BRIDGE) m.groundArt[idx(m, x, y)] = (tile === K.WATER ? 37 : 40) + variant;
      if (tile === K.WALL) m.groundArt[idx(m, x, y)] = 43 + variant;
      if (tile === K.CLIFF) m.height[idx(m, x, y)] = district.tile === 24 ? 3 : 2;
      if (tile !== K.GROUND || occupied.has(key(x, y))) continue;
      const pathEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(m, x + dx, y + dy) !== K.GROUND);
      if (district.tile === 0 && hash < (pathEdge ? 5 : 37)) {
        prop(m, x, y, hash % 3 ? 'map_outskirts_a' : 'map_outskirts_e', 1.6 + variant * 0.23, { tree: true, sway: true });
      } else if (district.tile === 12 && hash < 15) {
        prop(m, x, y, 'map_outskirts_b', 1.2, { block: false });
      } else if (district.tile === 24 && hash < 9) {
        prop(m, x, y, hash % 2 ? 'map_ember_a' : 'map_ember_c', 1.25, { block: false });
      }
    }
    // Dressing: Konoha's stalls, lanterns and training posts; Amegakure's drums and signal lamps; Suna's pots and awnings.
    const RP = root.AVRegionProps;
    RP.dress(m, W, [[44, 36, 'leaf_stall', 1.5], [53, 30, 'leaf_dummy', 1.2], [55, 30, 'leaf_dummy', 1.2], [57, 30, 'leaf_dummy', 1.2],
      [43, 28, 'leaf_lantern', 1.2, { light: '#ffc46a' }], [51, 28, 'leaf_lantern', 1.2, { light: '#ffc46a' }],
      [46, 35, 'leaf_banner', 1.4], [50, 35, 'leaf_banner', 1.4], [46, 42, 'leaf_banner', 1.4], [50, 42, 'leaf_banner', 1.4]]);
    RP.scatter(m, W, { pick: (x, y, h) => {
      const d = area(x, y);
      if (d === districts.leaf) return [['leaf_planter', 1.1], ['leaf_lantern', 1.2, { light: '#ffc46a' }], ['leaf_banner', 1.35]][h % 3];
      if (d === districts.rain) return h % 2 ? ['rain_drum', 1.1] : ['rain_signal', 1.2, { light: '#4ad9e2' }];
      if (d === districts.sand) return [['sand_pots', 1.1], ['sand_awning', 1.45], ['sand_cactus', 1.2]][h % 3];
      return null;
    } });
    return m;
  }

  function interior(suffix, W) {
    const place = places[suffix];
    if (!place) return null;
    const { K, makeMap, key } = W;
    const wet = suffix === 'sluice';
    const m = makeMap(roomId(suffix), 15, 12, { name: place.name, kind: 'interior',
      theme: place.theme, biome: wet ? 'cave' : 'outskirts', outdoor: false });
    Object.assign(m, { region: 0, spawn: { x: 7, y: 9 }, floorStyle: place.floor, biomeAt: () => m.biome });
    m.tiles.fill(K.WALL);
    paint(m, W, 2, 3, 12, 10, K.FLOOR);
    paint(m, W, 7, 11, 7, 11, K.FLOOR);
    if (wet) {
      paint(m, W, 2, 3, 4, 9, K.WATER);
      paint(m, W, 10, 3, 12, 9, K.WATER);
      for (const x of [5, 9]) prop(m, x, 6, 't_lamp', 1.1, { light: '#89dbe4' });
    } else if (suffix === 'ramen') {
      for (const x of [4, 5, 6, 7, 8, 9, 10]) prop(m, x, 6, 'f_counter', 1.1);
      for (const x of [4, 6, 8, 10]) prop(m, x, 7, 'f_stool', 1, { block: false });
      // Leave the ends of the counter accessible for talking to the cook.
      prop(m, 3, 4, 'f_barrel', 1.25);
    } else {
      for (const x of [4, 10]) {
        prop(m, x, 5, 'o_pillar', 1.35);
        prop(m, x, 8, 't_lamp', 1.2, { light: '#ffd08b' });
      }
    }
    npc(m, 7, suffix === 'ramen' ? 5 : 4, place.keeper, place.sprite,
      place.lines ? { lines: place.lines } : { act: 'shinobi_meal' });
    m.warps[key(7, 11)] = { to: id, x: place.x, y: place.y + 1, dir: 'down' };
    m.routes = [{ x: 7, y: 11, dy: 1, name: `Back to ${name}` }];
    return m;
  }

  root.AVShinobi = { id, name, arrival, overworld, interior };
})(typeof window !== 'undefined' ? window : globalThis);
