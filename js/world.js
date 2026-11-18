/* ANIME VS+ Adventure — open world data.
 * Builds (deterministically) the overworld, the six towns and their building interiors.
 * Maps are plain data consumed by js/explore.js.
 */
(function (root) {
  'use strict';
  const D = root.AVData;

  // Tile kinds
  const K = { VOID: 0, GROUND: 1, TALL: 2, ROAD: 3, WATER: 4, CLIFF: 5, FLOOR: 6, WALL: 7, PLAZA: 8, BRIDGE: 9, GATE: 10 };
  const BLOCKING = new Set([K.VOID, K.WATER, K.CLIFF, K.WALL]);

  function mulberry(seed) {
    let t = seed >>> 0;
    return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  // 2D value noise
  function noise2(seed, scale) {
    const rnd = mulberry(seed); const perm = []; for (let i = 0; i < 512; i++) perm.push(rnd());
    const h = (x, y) => perm[((x * 73856093) ^ (y * 19349663)) & 511];
    const sm = t => t * t * (3 - 2 * t);
    return (x, y) => {
      x /= scale; y /= scale;
      const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
  }

  function makeMap(id, w, h, opt = {}) {
    return {
      id, w, h, tiles: new Uint8Array(w * h), height: new Int8Array(w * h), variant: new Uint8Array(w * h),
      objs: [], npcs: [], buildings: [], warps: {}, triggers: {}, outdoor: opt.outdoor !== false,
      biome: opt.biome || 'outskirts', biomeAt: null, name: opt.name || '', kind: opt.kind || 'world', theme: opt.theme || null,
      encounters: !!opt.encounters, spawn: { x: 1, y: 1 },
    };
  }
  const idx = (m, x, y) => y * m.w + x;
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const get = (m, x, y) => (inb(m, x, y) ? m.tiles[idx(m, x, y)] : K.VOID);
  const set = (m, x, y, k) => { if (inb(m, x, y)) m.tiles[idx(m, x, y)] = k; };
  const key = (x, y) => `${x},${y}`;

  // ==========================================================================
  //  Towns (names, flavour, NPC lines)
  // ==========================================================================
  const TOWNS = [
    { name: 'Willowmere', theme: 'timber', lines: [
      ['Farmer Bram', 'npc_farmer', 'Bandits on the road again. Gorran\'s lot camp past the boar den.'],
      ['Old Wren', 'npc_oldwoman', 'Stamina is everything, dear. An Ultimate costs 80 — spend it and you\'ll need to Focus.'],
      ['Pip', 'npc_child', 'If you Blitz when you\'re low on stamina, you skip the heal but you keep your turn! Neat, huh?'],
      ['Guard Holt', 'npc_guard', 'The eastern pass to the Ember Wastes stays sealed until the Bandit King falls.'],
      ['Maren', 'npc_girl', 'The Arcana sells move scrolls. Any element, any fighter — as long as the slot is unlocked.'],
    ], animals: ['npc_chicken', 'npc_chicken', 'npc_sheep', 'npc_dog'] },
    { name: 'Sunscar', theme: 'sandstone', lines: [
      ['Trader Qasim', 'npc_merchant', 'Water beats Fire here. The cultists hate it. Bring a water fighter.'],
      ['Scholar Ilya', 'npc_scholar', 'Ignis absorbs fire. Hitting it with flames only heals the tyrant.'],
      ['Guard Rhea', 'npc_guard', 'North-east lies Frostpeak. The pass opens once Ignis is ash.'],
      ['Old Sefu', 'npc_oldman', 'Earth moves pierce parries and raise shields. Sturdy, like the dunes.'],
      ['Nadia', 'npc_girl', 'The inn here has the coolest beds in the desert. Rest before the temple!'],
    ], animals: ['npc_horse', 'npc_cat'] },
    { name: 'Rimehold', theme: 'log', lines: [
      ['Fisher Tove', 'npc_fisherman', 'The White Queen intimidates. Your ATK and DEF get halved for a few turns. Block it out.'],
      ['Old Brynja', 'npc_oldwoman', 'Ice freezes on every third strike. A frozen foe loses its turn.'],
      ['Guard Sten', 'npc_guard', 'South of here is Stormspire. The pass stays shut till Glaciera falls.'],
      ['Liv', 'npc_child', 'I built a snowman! It\'s not an enemy. Probably.'],
      ['Scholar Arvid', 'npc_scholar', 'Fire melts the yetis. Crit hits deal two and a half times damage.'],
    ], animals: ['npc_dog', 'npc_dog', 'npc_sheep'] },
    { name: 'Neon Harbor', theme: 'neon', lines: [
      ['Dockhand Raz', 'npc_fisherman', 'Director Null strikes before you can blink. Petrified Fear, they call it.'],
      ['Vendor Kiko', 'npc_merchant', 'Gravity pins targets so they can\'t block. Great against mechs.'],
      ['Guard Juno', 'npc_guard', 'West is the Abyssal Hollow. Nobody goes there till Null is gone.'],
      ['Old Moss', 'npc_oldman', 'Psychic moves slip through barriers. Dark moves slip through everything.'],
      ['Tam', 'npc_boy', 'Neon looks better at night. It\'s always night here.'],
    ], animals: ['npc_cat', 'npc_cat'] },
    { name: 'Gloamhaven', theme: 'gothic', lines: [
      ['Gravekeeper Ode', 'npc_oldman', 'Morrigan regenerates once. Kill her twice. Simple, really.'],
      ['Sister Vale', 'npc_librarian', 'Life moves drain vitality — the dead hate that.'],
      ['Guard Morne', 'npc_guard', 'Beyond the western ridge, the sky tears open. The Celestial Rift.'],
      ['Ashling', 'npc_girl', 'Poison hurts whoever attacks while poisoned. So... don\'t?'],
      ['Old Hester', 'npc_oldwoman', 'Resolve once you\'ve focused. Heal, hit harder, but your guard drops.'],
    ], animals: ['npc_cat'] },
    { name: 'Starfall Sanctum', theme: 'marble', lines: [
      ['Oracle Lys', 'npc_librarian', 'Aurelion is weak to ice and to dragons. Few have either.'],
      ['Pilgrim Dov', 'npc_villager', 'Time moves grow stronger the longer the battle runs.'],
      ['Sentinel Ara', 'npc_captain', 'Only the strongest reach the Dragon of Eternity. Rest first.'],
      ['Child Nim', 'npc_child', 'The stars fall here every night! Make a wish!'],
      ['Sage Orin', 'npc_scholar', 'Energy crits pierce every protection. A fine answer to barriers.'],
    ], animals: [] },
  ];

  const THEMES = {
    timber:    { wall: ['#efe3c6', '#d9c9a3'], beam: '#6b4a2b', roof: ['#b5473a', '#963629', '#c95a49'], door: '#5a3a20', window: '#8fd3ff', trim: '#4a3220' },
    sandstone: { wall: ['#e8c48a', '#d4ab6c'], beam: '#a8743e', roof: ['#d9823f', '#b86a2f', '#e8954f'], door: '#6b3d1e', window: '#ffd27a', trim: '#8a5a2b' },
    log:       { wall: ['#8a5a36', '#734a2b'], beam: '#5a3a20', roof: ['#f2f8ff', '#d6e6f5', '#ffffff'], door: '#4a2f18', window: '#ffe39a', trim: '#3e2614' },
    neon:      { wall: ['#3a3f58', '#30344a'], beam: '#1d2033', roof: ['#2a2d42', '#22253a', '#33374f'], door: '#15172a', window: '#3be8ff', trim: '#ff3d7f' },
    gothic:    { wall: ['#4a4458', '#3d3849'], beam: '#26222f', roof: ['#5a2d6b', '#47215a', '#6b3a7d'], door: '#1d1a24', window: '#ffb347', trim: '#1a1720' },
    marble:    { wall: ['#eef0ff', '#dcdff5'], beam: '#b8a2f5', roof: ['#4a5fc9', '#3a4db0', '#6a7fe0'], door: '#3a2f6b', window: '#ffe9a8', trim: '#c9b6ff' },
  };

  // ==========================================================================
  //  Overworld
  // ==========================================================================
  const OW = { W: 120, H: 72, ZW: 40, ZH: 36 };
  const ZONES = [[0, 1, 2], [5, 4, 3]]; // region index by zone (row, col)
  const ZONE_POS = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]]; // region -> [col,row]
  // Gates between consecutive regions: tile pair across the border.
  const GATES = [
    { from: 0, to: 1, a: [39, 18], b: [40, 18] },
    { from: 1, to: 2, a: [79, 16], b: [80, 16] },
    { from: 2, to: 3, a: [100, 35], b: [100, 36] },
    { from: 3, to: 4, a: [80, 54], b: [79, 54] },
    { from: 4, to: 5, a: [40, 52], b: [39, 52] },
  ];
  // Local (zone) coords: town, stages 1-5.
  const POIS = [
    { town: [9, 9], stages: [[17, 14], [10, 24], [20, 28], [29, 23], [31, 11]] },
    { town: [8, 11], stages: [[14, 24], [22, 29], [29, 22], [21, 8], [32, 6]] },
    { town: [8, 8], stages: [[18, 6], [30, 9], [32, 21], [22, 23], [12, 28]] },
    { town: [27, 7], stages: [[33, 15], [30, 27], [20, 30], [11, 25], [8, 11]] },
    { town: [31, 8], stages: [[26, 17], [30, 28], [18, 30], [9, 24], [12, 8]] },
    { town: [30, 26], stages: [[25, 12], [14, 8], [7, 18], [14, 29], [5, 30]] },
  ];
  const REGION_IDS = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift'];
  const LANDMARK = {
    outskirts: ['lm_camp', 'lm_house', 'lm_well', 'lm_gate', 'lm_castle'],
    ember: ['lm_camp', 'lm_cave', 'lm_pyramid', 'lm_tower', 'lm_keep'],
    frost: ['lm_igloo', 'lm_cave', 'lm_house', 'lm_lighthouse', 'lm_castle'],
    storm: ['lm_house', 'lm_lighthouse', 'lm_tower', 'lm_gate', 'lm_keep'],
    abyss: ['lm_gate', 'lm_haunted', 'lm_obelisk', 'lm_haunted', 'lm_keep'],
    rift: ['lm_obelisk', 'lm_tower', 'lm_portal', 'lm_obelisk', 'lm_portal'],
  };
  const TOWN_LM = { outskirts: ['lm_house', 'lm_castle'], ember: ['lm_pyramid', 'lm_cave'], frost: ['lm_igloo', 'lm_house'], storm: ['lm_lighthouse', 'lm_tower'], abyss: ['lm_haunted', 'lm_keep'], rift: ['lm_tower', 'lm_obelisk'] };
  // Overworld decoration sets per biome: [key, scale, blocks, weight]
  const OW_DECO = {
    outskirts: { trees: ['map_outskirts_a', 'map_outskirts_e'], small: [['map_outskirts_b', 1, 1], ['map_outskirts_c', 1, 1], ['map_outskirts_d', 1, 0], ['t_fern', 1, 0], ['t_stump', 1, 1], ['t_mushroom', 1, 0], ['t_log', 1, 1]] },
    ember: { trees: ['map_ember_a', 'map_ember_b'], small: [['map_ember_c', 1, 1], ['map_ember_d', 1, 0], ['map_ember_e', 1, 1], ['t_reed', 1, 0]] },
    frost: { trees: ['map_frost_a', 'map_frost_a'], small: [['map_frost_b', 1, 1], ['map_frost_c', 1, 1], ['map_frost_d', 1, 1], ['map_frost_e', 1, 0]] },
    storm: { trees: ['map_storm_a', 'map_storm_c'], small: [['map_storm_b', 1, 1], ['map_storm_d', 1, 0], ['map_storm_e', 1, 1], ['t_mailbox', 1, 1]] },
    abyss: { trees: ['map_abyss_b', 'map_abyss_e'], small: [['map_abyss_a', 1, 1], ['map_abyss_c', 1, 0], ['map_abyss_d', 1, 0], ['t_mushroom', 1, 0]] },
    rift: { trees: ['map_rift_a', 'map_rift_c'], small: [['map_rift_b', 1, 1], ['map_rift_d', 1, 0], ['map_rift_e', 1, 1]] },
  };
  const LIGHT_KEYS = { map_ember_e: '#ff8a3a', map_storm_a: '#ffe08a', map_storm_d: '#3be8ff', map_abyss_e: '#ffb347', map_rift_c: '#c9b6ff', map_rift_b: '#9fd0ff', map_frost_c: '#bfe8ff', t_lamp: '#ffe08a', t_torch: '#ff9a3a', t_lantern: '#ff7a5a', f_candle: '#ffcf6a', f_fireplace: '#ff8a3a', f_lamp: '#ffe9a8', f_forge: '#ff6a2a', lm_campfire: '#ff8a3a', lm_portal: '#c77dff', lm_lighthouse: '#fff2a8' };

  let OVERWORLD = null;
  function overworld() {
    if (OVERWORLD) return OVERWORLD;
    const m = makeMap('world', OW.W, OW.H, { encounters: true, name: 'World' });
    m.kind = 'world';
    const zoneOf = (x, y) => ZONES[Math.min(1, Math.floor(y / OW.ZH))][Math.min(2, Math.floor(x / OW.ZW))];
    m.regionAt = (x, y) => zoneOf(Math.max(0, Math.min(OW.W - 1, x)), Math.max(0, Math.min(OW.H - 1, y)));
    m.biomeAt = (x, y) => REGION_IDS[m.regionAt(x, y)];
    const rnd = mulberry(1337);
    const nCoast = noise2(11, 5), nForest = noise2(23, 6), nGrass = noise2(37, 4), nLake = noise2(41, 7), nHill = noise2(53, 8);
    m.tiles.fill(K.GROUND);
    // coast
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const d = Math.min(x, y, m.w - 1 - x, m.h - 1 - y);
      if (d < 2 + Math.floor(nCoast(x, y) * 3)) set(m, x, y, K.WATER);
    }
    // zone borders (mountain ridges)
    const ridge = (x, y) => { set(m, x, y, K.CLIFF); };
    for (let y = 0; y < m.h; y++) for (const bx of [39, 40, 79, 80]) ridge(bx, y);
    for (let x = 0; x < m.w; x++) for (const by of [35, 36]) ridge(x, by);
    for (let y = 0; y < m.h; y++) for (const bx of [38, 41, 78, 81]) if (nHill(bx, y) > 0.55) ridge(bx, y);
    for (let x = 0; x < m.w; x++) for (const by of [34, 37]) if (nHill(x, by) > 0.55) ridge(x, by);
    // lakes
    for (let y = 3; y < m.h - 3; y++) for (let x = 3; x < m.w - 3; x++) if (get(m, x, y) === K.GROUND && nLake(x, y) > 0.8) set(m, x, y, K.WATER);

    // Points of interest in global coords
    const pois = POIS.map((p, ri) => {
      const [zc, zr] = ZONE_POS[ri];
      const g = ([x, y]) => [zc * OW.ZW + x, zr * OW.ZH + y];
      return { town: g(p.town), stages: p.stages.map(g) };
    });
    m.pois = pois;
    const protect = new Set();
    const roadSet = new Set();
    const carve = (a, b, hFirst) => {
      let [x, y] = a; const [tx, ty] = b;
      const mark = () => {
        const t = get(m, x, y);
        if (t === K.WATER) set(m, x, y, K.BRIDGE); else if (t !== K.BRIDGE) set(m, x, y, K.ROAD);
        roadSet.add(key(x, y));
      };
      mark();
      const sx = () => { while (x !== tx) { x += Math.sign(tx - x); mark(); } };
      const sy = () => { while (y !== ty) { y += Math.sign(ty - y); mark(); } };
      if (hFirst) { sx(); sy(); } else { sy(); sx(); }
    };
    pois.forEach((p, ri) => {
      const pts = [];
      const entry = GATES.find(g => g.to === ri);
      const exit = GATES.find(g => g.from === ri);
      if (entry) pts.push(entry.b);
      pts.push(p.town, ...p.stages);
      if (exit) pts.push(exit.a);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        // stay inside the zone: approach border points perpendicular to the border
        const toGate = exit && b === exit.a, fromGate = entry && a === entry.b;
        const vertBorder = (g) => g && g.a[1] === g.b[1];
        let hFirst = i % 2 === 0;
        if (toGate) hFirst = !vertBorder(exit) ? true : false;
        if (fromGate) hFirst = vertBorder(entry);
        carve(a, b, hFirst);
      }
    });
    // gates
    m.gates = GATES.map(g => ({ ...g }));
    for (const g of GATES) {
      set(m, g.a[0], g.a[1], K.ROAD); set(m, g.b[0], g.b[1], K.GATE);
      roadSet.add(key(...g.a)); roadSet.add(key(...g.b));
      // widen the pass so ridge noise never seals it
      const [dx, dy] = [g.b[0] - g.a[0], g.b[1] - g.a[1]];
      for (let k = -2; k <= 3; k++) { const x = g.a[0] - dx * k, y = g.a[1] - dy * k; if (get(m, x, y) === K.CLIFF && !(x === g.b[0] && y === g.b[1])) { set(m, x, y, K.ROAD); roadSet.add(key(x, y)); } }
      m.triggers[key(...g.b)] = { type: 'gate', from: g.from, to: g.to };
    }
    for (const k of roadSet) { const [x, y] = k.split(',').map(Number); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) protect.add(key(x + i, y + j)); }

    // Towns and stage sites
    pois.forEach((p, ri) => {
      const biome = REGION_IDS[ri];
      const [tx, ty] = p.town;
      m.warps[key(tx, ty)] = { to: `town:${ri}`, x: 15, y: 23, dir: 'up' };
      const lm = TOWN_LM[biome];
      const deco = [[tx - 1, ty - 1, lm[0]], [tx + 1, ty - 1, lm[0]], [tx, ty - 2, lm[1]], [tx - 2, ty, 't_banner'], [tx + 2, ty, 't_banner']];
      for (const [x, y, k] of deco) {
        if (roadSet.has(key(x, y))) continue;
        set(m, x, y, K.GROUND);
        m.objs.push({ x, y, key: k, scale: k.startsWith('lm_') ? 2 : 1, block: true, light: LIGHT_KEYS[k] });
      }
      for (let j = -3; j <= 2; j++) for (let i = -3; i <= 3; i++) protect.add(key(tx + i, ty + j));
      m.objs.push({ x: tx, y: ty, key: 'town_marker', town: ri, scale: 1, block: false });
      p.stages.forEach(([sx, sy], si) => {
        m.triggers[key(sx, sy)] = { type: 'stage', ri, si };
        const k = LANDMARK[biome][si];
        if (!roadSet.has(key(sx, sy - 1))) {
          set(m, sx, sy - 1, K.GROUND);
          m.objs.push({ x: sx, y: sy - 1, key: k, scale: si === 4 ? 2.5 : 2, block: true, site: { ri, si }, light: LIGHT_KEYS[k] });
        } else m.objs.push({ x: sx, y: sy, key: k, scale: 1.5, block: false, site: { ri, si } });
        m.objs.push({ x: sx, y: sy, key: 'site_marker', site: { ri, si }, scale: 1, block: false });
        for (let j = -2; j <= 1; j++) for (let i = -2; i <= 2; i++) protect.add(key(sx + i, sy + j));
      });
    });
    // spawn just south of Willowmere
    m.spawn = { x: pois[0].town[0], y: pois[0].town[1] + 1 };

    // Vegetation, tall grass, hills
    const occupied = new Set(m.objs.map(o => key(o.x, o.y)));
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const t = get(m, x, y);
      const k = key(x, y);
      m.variant[idx(m, x, y)] = Math.floor(rnd() * 4);
      if (t !== K.GROUND) continue;
      if (nHill(x * 1.3, y * 1.3) > 0.68 && !protect.has(k)) m.height[idx(m, x, y)] = 1;
      if (protect.has(k) || occupied.has(k)) { if (!roadSet.has(k) && nGrass(x, y) > 0.62) set(m, x, y, K.TALL); continue; }
      const biome = m.biomeAt(x, y);
      const deco = OW_DECO[biome];
      const f = nForest(x, y);
      if (f > 0.62 && rnd() < 0.75) {
        const tk = deco.trees[rnd() < 0.6 ? 0 : 1];
        m.objs.push({ x, y, key: tk, scale: 2, block: true, light: LIGHT_KEYS[tk], sway: biome === 'outskirts' || biome === 'frost' });
        continue;
      }
      if (nGrass(x, y) > 0.6) { set(m, x, y, K.TALL); continue; }
      if (rnd() < 0.05) {
        const [sk, sc, bl] = deco.small[Math.floor(rnd() * deco.small.length)];
        m.objs.push({ x, y, key: sk, scale: sc, block: !!bl, light: LIGHT_KEYS[sk] });
      }
    }
    // rocky peaks along the mountain ridges
    const PEAK = { outskirts: 'map_outskirts_c', ember: 'map_ember_c', frost: 'map_frost_b', storm: 'map_outskirts_c', abyss: 'map_ember_c', rift: 'map_rift_b' };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (get(m, x, y) !== K.CLIFF || rnd() > 0.45) continue;
      if (GATES.some(g => Math.abs(g.a[0] - x) + Math.abs(g.a[1] - y) <= 3)) continue;
      m.objs.push({ x, y, key: PEAK[m.biomeAt(x, y)], scale: rnd() < 0.5 ? 2 : 1.5, block: true });
    }
    // lily pads / reeds on lakes
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      if (get(m, x, y) !== K.WATER) continue;
      const b = m.biomeAt(x, y);
      if ((b === 'outskirts' || b === 'abyss') && rnd() < 0.03 && Math.min(x, y, m.w - 1 - x, m.h - 1 - y) > 4) m.objs.push({ x, y, key: 't_lily', scale: 1, block: false, flat: true });
    }
    OVERWORLD = m;
    return m;
  }

  // ==========================================================================
  //  Towns
  // ==========================================================================
  const BUILDINGS = [
    { type: 'inn', name: 'Inn', x: 2, y: 3, w: 7, d: 4, sign: 'sign_inn' },
    { type: 'item', name: 'Item Shop', x: 12, y: 3, w: 8, d: 4, sign: 'sign_item' },
    { type: 'arcana', name: 'Arcana', x: 23, y: 3, w: 7, d: 4, sign: 'ui_scroll' },
    { type: 'dojo', name: 'Dojo', x: 2, y: 12, w: 7, d: 5, sign: 'fx_SWORD' },
    { type: 'guild', name: 'Guild Hall', x: 23, y: 12, w: 7, d: 5, sign: 'sign_guild' },
    { type: 'house', name: 'House', x: 3, y: 20, w: 5, d: 3, sign: null, house: 0 },
    { type: 'house', name: 'House', x: 24, y: 20, w: 5, d: 3, sign: null, house: 1 },
  ];
  const townCache = {};
  function town(ri) {
    if (townCache[ri]) return townCache[ri];
    const T = TOWNS[ri];
    const biome = REGION_IDS[ri];
    const m = makeMap(`town:${ri}`, 32, 26, { biome, name: T.name, kind: 'town', theme: T.theme });
    m.biomeAt = () => biome;
    m.region = ri;
    const rnd = mulberry(900 + ri);
    m.tiles.fill(K.GROUND);
    for (let i = 0; i < m.tiles.length; i++) m.variant[i] = Math.floor(rnd() * 4);
    // streets
    const paint = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(m, x, y, K.PLAZA); };
    paint(15, 9, 16, 25);           // main street
    paint(2, 9, 29, 10);            // upper avenue
    paint(2, 18, 29, 18);           // lower avenue
    paint(12, 11, 19, 16);          // fountain plaza
    paint(3, 23, 28, 23);           // back lane
    // borders: hedge/trees, exit gap at the bottom
    const border = OW_DECO[biome].trees;
    for (let x = 0; x < m.w; x++) for (const y of [0, 1]) m.objs.push({ x, y, key: border[(x + y) % 2], scale: 2, block: true, light: LIGHT_KEYS[border[(x + y) % 2]] });
    for (let y = 2; y < m.h; y++) for (const x of [0, 31]) m.objs.push({ x, y, key: border[y % 2], scale: 2, block: true, light: LIGHT_KEYS[border[y % 2]] });
    for (let x = 1; x < 31; x++) if (x !== 15 && x !== 16) m.objs.push({ x, y: 25, key: border[x % 2], scale: 2, block: true });
    m.warps[key(15, 25)] = { to: 'world', town: ri };
    m.warps[key(16, 25)] = { to: 'world', town: ri };
    // buildings
    for (const b of BUILDINGS) {
      const door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.d - 1 };
      m.buildings.push({ ...b, door, theme: T.theme, wallH: b.type === 'house' ? 22 : 28 });
      m.warps[key(door.x, door.y)] = { to: `int:${ri}:${b.type}${b.house != null ? b.house : ''}`, x: 7, y: 10, dir: 'up', building: b.type };
      for (let y = door.y + 1; y <= (b.y < 9 ? 9 : b.y < 18 ? 18 : 23); y++) set(m, door.x, y, K.PLAZA);
    }
    // fountain + props
    const prop = (x, y, k, block = true, scale = 1, extra = {}) => m.objs.push({ x, y, key: k, scale, block, light: LIGHT_KEYS[k], ...extra });
    prop(15, 13, 't_fountain', true, 2); prop(16, 13, 'none', true);
    for (const [x, y] of [[14, 9], [17, 9], [14, 18], [17, 18], [2, 9], [29, 9], [2, 18], [29, 18], [14, 23], [17, 23]]) prop(x, y - 1 < 2 ? y : y - 1, biome === 'abyss' ? 't_torch' : biome === 'storm' ? 'map_storm_a' : 't_lamp');
    prop(12, 15, 't_bench'); prop(19, 15, 't_bench');
    prop(11, 19, 't_stall'); prop(20, 19, 't_stall');
    prop(10, 6, 'f_barrel'); prop(10, 7, 'f_crate'); prop(21, 6, 'f_barrel'); prop(21, 7, 'f_sack');
    prop(9, 15, 'f_crate'); prop(22, 15, 'f_barrel');
    prop(13, 21, 't_signpost'); prop(9, 21, 't_mailbox');
    prop(18, 21, 'f_flowerpot'); prop(13, 7, 'f_flowerpot', true); prop(19, 7, 'f_flowerpot', true);
    if (biome === 'outskirts') { prop(10, 21, 't_hay'); prop(21, 21, 't_cart'); prop(4, 15, 'none', false); }
    if (biome === 'storm') { prop(10, 21, 'map_storm_b'); prop(21, 21, 'map_storm_e'); }
    if (biome === 'frost') { prop(10, 21, 'map_frost_d'); prop(21, 21, 'map_frost_b'); }
    if (biome === 'ember') { prop(10, 21, 'map_ember_a'); prop(21, 21, 't_cart'); }
    if (biome === 'abyss') { prop(10, 21, 'map_abyss_a'); prop(21, 21, 'map_abyss_a'); }
    if (biome === 'rift') { prop(10, 21, 'map_rift_b'); prop(21, 21, 'map_rift_c'); }
    // scattered greenery on remaining ground
    const used = new Set(m.objs.map(o => key(o.x, o.y)));
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) used.add(key(x, y));
    for (let y = 2; y < 24; y++) for (let x = 1; x < 31; x++) {
      if (get(m, x, y) !== K.GROUND || used.has(key(x, y))) continue;
      if (rnd() < 0.07) { const [sk, sc, bl] = OW_DECO[biome].small[Math.floor(rnd() * OW_DECO[biome].small.length)]; prop(x, y, sk, !!bl, sc); }
      else if (rnd() < 0.05) prop(x, y, OW_DECO[biome].trees[0], true, 2);
    }
    // NPCs
    const spots = [[8, 10], [22, 10], [13, 17], [18, 12], [6, 18], [25, 18], [20, 23]];
    T.lines.forEach(([name, spr, text], i) => {
      const [x, y] = spots[i % spots.length];
      m.npcs.push({ id: `t${ri}n${i}`, x, y, home: { x, y }, key: spr, name, lines: [text], wander: name.startsWith('Guard') ? 0 : 2 });
    });
    // gate guard by the exit
    m.npcs.push({ id: `t${ri}gate`, x: 17, y: 24, home: { x: 17, y: 24 }, key: 'npc_guard', name: 'Gatekeeper', lines: [`Welcome to ${T.name}. Leave through the south road to reach the wilds.`], wander: 0 });
    T.animals.forEach((k, i) => { const x = 6 + i * 6, y = 21; m.npcs.push({ id: `t${ri}a${i}`, x, y, home: { x, y }, key: k, name: '', lines: [k === 'npc_cat' ? 'Mrrp.' : k === 'npc_dog' ? 'Woof!' : k === 'npc_chicken' ? 'Bawk!' : k === 'npc_sheep' ? 'Baa.' : '...'], wander: 3, animal: true }); });
    m.spawn = { x: 15, y: 23 };
    townCache[ri] = m;
    return m;
  }

  // ==========================================================================
  //  Interiors
  // ==========================================================================
  const intCache = {};
  const INTERIOR_DEF = {
    inn: { title: 'Inn', keeper: ['npc_innkeeper', 'Innkeeper'], shop: 'inn', floor: 'wood', furniture: [
      ['f_fireplace', 2, 1, 1, 1], ['f_painting', 5, 1, 0, 1], ['f_clock', 11, 1, 1, 1],
      ['f_bed', 10, 3], ['f_bed', 10, 5], ['f_bed', 10, 7], ['f_rug', 6, 7, 0], ['f_table', 3, 8], ['f_chair', 2, 8], ['f_chair', 4, 8], ['f_plant', 1, 3], ['f_lamp', 12, 9]] },
    item: { title: 'Item Shop', keeper: ['npc_shopkeeper', 'Shopkeeper'], shop: 'item', floor: 'wood', furniture: [
      ['f_potionshelf', 2, 1, 1, 1], ['f_potionshelf', 4, 1, 1, 1], ['f_potionshelf', 9, 1, 1, 1], ['f_potionshelf', 11, 1, 1, 1],
      ['f_barrel', 1, 7], ['f_barrel', 1, 8], ['f_crate', 12, 7], ['f_crate', 12, 8], ['f_sack', 11, 8], ['f_rug', 7, 7, 0], ['f_cauldron', 2, 3], ['f_plant', 12, 3]] },
    arcana: { title: 'Arcana', keeper: ['npc_librarian', 'Arcanist'], shop: 'arcana', floor: 'stone', furniture: [
      ['f_bookshelf', 1, 1, 1, 1], ['f_bookshelf', 2, 1, 1, 1], ['f_bookshelf', 3, 1, 1, 1], ['f_bookshelf', 10, 1, 1, 1], ['f_bookshelf', 11, 1, 1, 1], ['f_bookshelf', 12, 1, 1, 1],
      ['f_candle', 2, 3], ['f_candle', 11, 3], ['f_chest', 12, 8], ['f_rug', 7, 8, 0], ['f_table', 3, 8], ['f_stool', 2, 8], ['f_painting', 7, 1, 0, 1]] },
    dojo: { title: 'Dojo', keeper: ['npc_captain', 'Dojo Master'], shop: 'dojo', floor: 'tatami', furniture: [
      ['t_banner', 2, 1, 0, 1], ['t_banner', 11, 1, 0, 1], ['sign_guild', 7, 1, 0, 1], ['f_anvil', 2, 4], ['f_forge', 1, 3], ['f_barrel', 12, 4], ['f_crate', 12, 5],
      ['f_rug', 6, 7, 0], ['f_rug', 8, 7, 0], ['t_torch', 1, 8], ['t_torch', 12, 8]] },
    guild: { title: 'Guild Hall', keeper: ['npc_barmaid', 'Guildmistress'], shop: 'guild', floor: 'wood', furniture: [
      ['t_banner', 3, 1, 0, 1], ['t_banner', 10, 1, 0, 1], ['f_fireplace', 7, 1, 1, 1], ['f_table', 3, 7], ['f_stool', 2, 7], ['f_stool', 4, 7], ['f_table', 10, 7], ['f_stool', 9, 7], ['f_stool', 11, 7],
      ['f_barrel', 12, 3], ['f_barrel', 1, 3], ['f_piano', 12, 9], ['f_candle', 3, 6, 0], ['f_candle', 10, 6, 0]] },
    house0: { title: 'House', keeper: ['npc_oldwoman', 'Resident'], shop: null, floor: 'wood', furniture: [
      ['f_fireplace', 3, 1, 1, 1], ['f_wardrobe', 10, 1, 1, 1], ['f_bed', 11, 4], ['f_table', 5, 6], ['f_chair', 4, 6], ['f_chair', 6, 6], ['f_rug', 7, 8, 0], ['f_plant', 1, 3], ['npc_cat', 9, 8, 0]] },
    house1: { title: 'House', keeper: ['npc_oldman', 'Resident'], shop: null, floor: 'wood', furniture: [
      ['f_bookshelf', 2, 1, 1, 1], ['f_clock', 11, 1, 1, 1], ['f_bed', 2, 4], ['f_table', 8, 6], ['f_chair', 7, 6], ['f_candle', 8, 5, 0], ['f_rug', 6, 8, 0], ['f_chest', 12, 8], ['npc_dog', 4, 8, 0]] },
  };
  const COUNTER = { inn: true, item: true, arcana: true, guild: true, dojo: false };
  const HOUSE_LINES = [
    ['You look like an adventurer. Mind the tall grass — monsters love it.', 'Roads are safe. Monsters rarely cross a well-trodden path.'],
    ['When I was young I blitzed everything. Now my knees blitz me.', 'Bosses have tactics. Read them before you charge in.'],
  ];
  function interior(id) {
    if (intCache[id]) return intCache[id];
    const [, ris, kindRaw] = id.split(':');
    const ri = +ris;
    const def = INTERIOR_DEF[kindRaw];
    const T = TOWNS[ri];
    const m = makeMap(id, 14, 12, { outdoor: false, biome: REGION_IDS[ri], name: `${T.name} · ${def.title}`, kind: 'interior', theme: T.theme });
    m.biomeAt = () => REGION_IDS[ri];
    m.region = ri; m.floorStyle = def.floor; m.shop = def.shop;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const wall = y <= 1 || x === 0 || x === m.w - 1 || y === m.h - 1;
      set(m, x, y, wall ? K.WALL : K.FLOOR);
      m.variant[idx(m, x, y)] = (x * 7 + y * 13) % 4;
    }
    set(m, 7, 11, K.FLOOR);
    m.warps[key(7, 11)] = { to: `town:${ri}`, exitFrom: kindRaw };
    for (const [k, x, y, block = 1, wall = 0] of def.furniture) {
      if (k.startsWith('npc_')) { m.npcs.push({ id: `${id}pet`, x, y, home: { x, y }, key: k, name: '', lines: [k === 'npc_cat' ? 'The cat ignores you magnificently.' : 'Woof! *tail wag*'], wander: 2, animal: true }); continue; }
      m.objs.push({ x, y, key: k, scale: 1, block: !!block && !wall, wall: !!wall, light: LIGHT_KEYS[k], flat: k === 'f_rug' });
    }
    if (COUNTER[def.shop]) {
      for (let x = 3; x <= 8; x++) m.objs.push({ x, y: 5, key: def.shop === 'guild' ? 'f_barcounter' : 'f_counter', scale: 1, block: true, counter: true });
      m.npcs.push({ id: `${id}keeper`, x: 5, y: 4, home: { x: 5, y: 4 }, key: def.keeper[0], name: def.keeper[1], shop: def.shop, lines: [], wander: 0 });
    } else if (def.shop === 'dojo') {
      m.npcs.push({ id: `${id}keeper`, x: 7, y: 3, home: { x: 7, y: 3 }, key: def.keeper[0], name: def.keeper[1], shop: 'dojo', lines: [], wander: 0 });
    } else {
      const lines = HOUSE_LINES[kindRaw === 'house0' ? 0 : 1];
      m.npcs.push({ id: `${id}res`, x: 6, y: 4, home: { x: 6, y: 4 }, key: def.keeper[0], name: def.keeper[1], lines, wander: 1 });
    }
    m.spawn = { x: 7, y: 10 };
    intCache[id] = m;
    return m;
  }

  function getMap(id) {
    if (id === 'world') return overworld();
    if (id.startsWith('town:')) return town(+id.split(':')[1]);
    if (id.startsWith('int:')) return interior(id);
    return overworld();
  }

  // ==========================================================================
  //  Items (sold in Item Shops, used from the Bag)
  // ==========================================================================
  const ITEMS = {
    herb:   { name: 'Healing Herb', icon: 'i_herb', price: 30, desc: 'Restores 30% HP to every conscious ally.', heal: 0.3 },
    potion: { name: 'Hi-Potion', icon: 'i_potion', price: 90, desc: 'Restores 60% HP to every conscious ally.', heal: 0.6 },
    orb:    { name: 'Spirit Orb', icon: 'i_ether', price: 140, desc: 'Revives knocked-out allies with 50% HP.', revive: 0.5 },
    elixir: { name: 'Elixir', icon: 'i_elixir', price: 320, desc: 'Fully restores and revives the whole party.', heal: 1, revive: 1 },
    tent:   { name: 'Tent', icon: 'i_tent', price: 160, desc: 'Camp in the wild: fully restores the party. Overworld only.', heal: 1, revive: 1, overworldOnly: true },
  };

  root.AVWorld = { K, BLOCKING, getMap, overworld, town, interior, TOWNS, THEMES, ITEMS, REGION_IDS, OW, LIGHT_KEYS, BUILDINGS, idx, get, key };
})(typeof window !== 'undefined' ? window : globalThis);
