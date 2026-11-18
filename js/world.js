/* ANIME VS+ Adventure — open world data.
 * Builds (deterministically) the overworld, the six towns and their building interiors.
 * Maps are plain data consumed by js/explore.js.
 */
(function (root) {
  'use strict';
  const D = root.AVData;

  // Tile kinds
  const K = { VOID: 0, GROUND: 1, TALL: 2, ROAD: 3, WATER: 4, CLIFF: 5, FLOOR: 6, WALL: 7, PLAZA: 8, BRIDGE: 9, GATE: 10, BLDG: 11 };
  const BLOCKING = new Set([K.VOID, K.WATER, K.CLIFF, K.WALL, K.BLDG]);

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
  //  Overworld — stitched from the Discord adventure-mode maps (js/adventure_maps.js)
  // ==========================================================================
  const F = 3;                 // each emoji cell becomes a 3x3 block of tiles
  const AREA = 11 * F;         // 33 tiles per area
  const REGION_IDS = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift'];
  const BIOME_LIST = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift', 'cave'];
  const BI = Object.fromEntries(BIOME_LIST.map((b, i) => [b, i]));
  // Area placement on the world grid (col,row), story region, base biome.
  const AREAS = {
    boss_room_1:     { col: 2, row: 0, region: 5, biome: 'rift' },
    ancient_ruins:   { col: 1, row: 1, region: 1, biome: 'ember' },
    city:            { col: 2, row: 1, region: 3, biome: 'storm' },
    north_pole:      { col: 3, row: 1, region: 2, biome: 'frost' },
    oasis:           { col: 0, row: 2, region: 1, biome: 'ember' },
    scorched_lands:  { col: 1, row: 2, region: 1, biome: 'ember' },
    pocket_dimension:{ col: 2, row: 2, region: 0, biome: 'outskirts' },
    frosty_peaks:    { col: 3, row: 2, region: 2, biome: 'frost' },
    winter_forest:   { col: 4, row: 2, region: 2, biome: 'frost' },
    deep_desert:     { col: 1, row: 3, region: 1, biome: 'ember' },
    damp_woodlands:  { col: 2, row: 3, region: 0, biome: 'outskirts' },
    frozen_lake:     { col: 3, row: 3, region: 2, biome: 'frost' },
    eerie_graveyard: { col: 2, row: 4, region: 4, biome: 'abyss' },
    cemetery_of_ash: { col: 2, row: 5, region: 4, biome: 'abyss' },
  };
  // Connections from the Discord map graph (north/south/east/west exits). `lock` = region that must be cleared.
  const LINKS = [
    ['damp_woodlands', 'pocket_dimension', null], ['damp_woodlands', 'eerie_graveyard', 3], ['eerie_graveyard', 'cemetery_of_ash', null],
    ['pocket_dimension', 'scorched_lands', 0], ['scorched_lands', 'ancient_ruins', null], ['scorched_lands', 'deep_desert', null], ['scorched_lands', 'oasis', null],
    ['pocket_dimension', 'frosty_peaks', 1], ['frosty_peaks', 'north_pole', null], ['frosty_peaks', 'frozen_lake', null], ['frosty_peaks', 'winter_forest', null],
    ['pocket_dimension', 'city', 2], ['city', 'boss_room_1', 4],
  ];
  // Story battles (area, row, col in the 11x11 grid) and town gates, 5 stages per region.
  const STAGE_AT = [
    [['damp_woodlands', 7, 5], ['damp_woodlands', 4, 6], ['damp_woodlands', 2, 1], ['pocket_dimension', 8, 5], ['pocket_dimension', 3, 5]],
    [['scorched_lands', 4, 3], ['deep_desert', 2, 3], ['deep_desert', 8, 5], ['ancient_ruins', 4, 5], ['oasis', 6, 2]],
    [['frosty_peaks', 2, 3], ['frozen_lake', 4, 4], ['winter_forest', 6, 7], ['north_pole', 6, 7], ['frosty_peaks', 8, 4]],
    [['city', 9, 2], ['city', 5, 2], ['city', 7, 9], ['city', 1, 8], ['city', 5, 6]],
    [['eerie_graveyard', 3, 4], ['eerie_graveyard', 8, 5], ['cemetery_of_ash', 3, 5], ['cemetery_of_ash', 6, 6], ['cemetery_of_ash', 9, 8]],
    [['boss_room_1', 8, 1], ['boss_room_1', 8, 9], ['boss_room_1', 2, 1], ['boss_room_1', 2, 9], ['boss_room_1', 3, 5]],
  ];
  const TOWN_AT = [['damp_woodlands', 9, 7], ['oasis', 8, 5], ['north_pole', 4, 3], ['city', 2, 2], ['eerie_graveyard', 5, 3], ['boss_room_1', 9, 3]];
  // Caves behind 🚪 doors: [area with the door, cave map id, required key or null]
  const CAVE_DOORS = { damp_woodlands: ['large_tunnel', null], frosty_peaks: ['mountain_mines', null], scorched_lands: ['desert_dunes', 'vault'] };
  const CAVES = {
    large_tunnel:   { name: 'Large Tunnel', region: 0, boost: 2, up: 'crystal_caverns' },
    crystal_caverns:{ name: 'Crystal Caverns', region: 0, boost: 6, down: 'large_tunnel' },
    mountain_mines: { name: 'Mountain Mines', region: 2, boost: 2 },
    desert_dunes:   { name: 'Desert Vault', region: 1, boost: 3 },
  };
  const EXTRA_KEYS = [['ancient_ruins', 4, 9, 'vault']]; // where keys are hidden

  const LANDMARK = {
    outskirts: ['lm_camp', 'lm_house', 'lm_well', 'lm_gate', 'lm_castle'],
    ember: ['lm_camp', 'lm_cave', 'lm_pyramid', 'lm_tower', 'lm_keep'],
    frost: ['lm_igloo', 'lm_cave', 'lm_house', 'lm_lighthouse', 'lm_castle'],
    storm: ['lm_house', 'lm_lighthouse', 'lm_tower', 'lm_gate', 'lm_keep'],
    abyss: ['lm_gate', 'lm_haunted', 'lm_obelisk', 'lm_haunted', 'lm_keep'],
    rift: ['lm_obelisk', 'lm_tower', 'lm_portal', 'lm_obelisk', 'lm_portal'],
  };
  const TOWN_LM = { outskirts: ['lm_house', 'lm_castle'], ember: ['lm_pyramid', 'lm_cave'], frost: ['lm_igloo', 'lm_house'], storm: ['lm_lighthouse', 'lm_tower'], abyss: ['lm_haunted', 'lm_keep'], rift: ['lm_tower', 'lm_obelisk'] };
  const OW_DECO = {
    outskirts: { trees: ['map_outskirts_a', 'map_outskirts_e'], small: [['map_outskirts_b', 1, 1], ['map_outskirts_c', 1, 1], ['map_outskirts_d', 1, 0], ['t_fern', 1, 0], ['t_stump', 1, 1], ['t_mushroom', 1, 0], ['t_log', 1, 1]] },
    ember: { trees: ['map_ember_a', 'map_ember_b'], small: [['map_ember_c', 1, 1], ['map_ember_d', 1, 0], ['map_ember_e', 1, 1], ['t_reed', 1, 0]] },
    frost: { trees: ['map_frost_a', 'map_frost_a'], small: [['map_frost_b', 1, 1], ['map_frost_c', 1, 1], ['map_frost_d', 1, 1], ['map_frost_e', 1, 0]] },
    storm: { trees: ['map_storm_a', 'map_storm_c'], small: [['map_storm_b', 1, 1], ['map_storm_d', 1, 0], ['map_storm_e', 1, 1], ['t_mailbox', 1, 1]] },
    abyss: { trees: ['map_abyss_b', 'map_abyss_e'], small: [['map_abyss_a', 1, 1], ['map_abyss_c', 1, 0], ['map_abyss_d', 1, 0], ['t_mushroom', 1, 0]] },
    rift: { trees: ['map_rift_a', 'map_rift_c'], small: [['map_rift_b', 1, 1], ['map_rift_d', 1, 0], ['map_rift_e', 1, 1]] },
    cave: { trees: ['o_boulder', 'o_rubble'], small: [['o_rubble', 1, 1], ['t_mushroom', 1, 0], ['o_bone', 1, 0]] },
  };
  const LIGHT_KEYS = { map_ember_e: '#ff8a3a', map_storm_a: '#ffe08a', map_storm_d: '#3be8ff', map_abyss_e: '#ffb347', map_rift_c: '#c9b6ff', map_rift_b: '#9fd0ff', map_frost_c: '#bfe8ff', t_lamp: '#ffe08a', t_torch: '#ff9a3a', t_lantern: '#ff7a5a', f_candle: '#ffcf6a', f_fireplace: '#ff8a3a', f_lamp: '#ffe9a8', f_forge: '#ff6a2a', lm_campfire: '#ff8a3a', lm_portal: '#c77dff', lm_lighthouse: '#fff2a8', o_sconce: '#ffb04a', o_crystal: '#9fe8ff', o_diamond: '#e0f4ff', o_xp: '#ffd36b', o_heart: '#ff7aa8', o_pumpkin: '#ff9a3a' };

  // ---- emoji legend (from rpg_class.py) ----
  const GROUND_EMOJI = { '🟩': 'outskirts', '🟨': 'ember', '⬜': 'frost', '🟪': 'rift', '◼️': 'storm', '🟫': null };
  const MERCHANTS = { '🏪': ['general', 'npc_merchant', 'Traveling Merchant'], '🧙': ['wizard', 'npc_wizard', 'Hermit Wizard'], '🕴️': ['black', 'npc_dealer', 'Black Market Dealer'], '🏯': ['outfitter', 'npc_blacksmith', 'Outfitter'], '🏥': ['healer', 'npc_doctor', 'Field Medic'] };
  const WILD = { '🦌': 'w_deer', '🐇': 'w_rabbit', '🦊': 'w_fox', '🦇': 'w_bat', '🐍': 'w_snake', '🦂': 'w_scorpion' };
  const LOOT = { '🎁': ['o_chest', 'chest'], '🎒': ['o_backpack', 'pack'], '💰': ['o_sack', 'sack'], '👛': ['o_purse', 'purse'], '🪙': ['o_coins', 'coins'], '💀': ['ui_skull', 'body'], '🦴': ['o_bone', 'bones'], '☠️': ['o_skeleton', 'skeleton'], '🎃': ['o_pumpkin', 'pumpkin'], '🆙': ['o_xp', 'xp'], '💗': ['o_heart', 'heart'] };
  const PASSABLE_EMOJI = new Set(['🟩', '🟫', '🟨', '⬜', '🟪', '◼️', '🌉']);
  const SPECIAL_EMOJI = new Set(['🚪', '🏪', '🧙', '🕴️', '🏯', '🏥', '🆚', '⚔️', '👹', '🎁', '🎒', '💎', '🪨', '🧱', '🕵️‍♂️', '💈', '🆙', '💗']);
  const emojiCost = e => (PASSABLE_EMOJI.has(e) ? 0 : SPECIAL_EMOJI.has(e) ? Infinity : (e === '🟦' || e === '🌊') ? 1 : 2);

  function gridOf(areaKey) {
    const AM = root.AVAdventureMaps;
    if (areaKey === 'city') {
      const h = new Date().getHours();
      const variant = h >= 5 && h < 12 ? 'concrete_jungle_am' : h >= 12 && h < 19 ? 'concrete_jungle' : 'concrete_jungle_pm';
      return { ...AM[variant], key: variant, cityTime: variant === 'concrete_jungle_am' ? 'am' : variant === 'concrete_jungle' ? 'pm' : 'night', grid: AM[variant].grid.map(r => r.slice()) };
    }
    return { ...AM[areaKey], key: areaKey, grid: AM[areaKey].grid.map(r => r.slice()) };
  }
  function standingOn(grid) {
    const c = {}; for (const r of grid) for (const e of r) if (GROUND_EMOJI[e] !== undefined) c[e] = (c[e] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }

  /** Carve a passage between two adjacent areas at emoji resolution, honouring the Discord layouts. */
  function carveLink(A, B, dir) {
    // dir: 'v' (A above B) or 'h' (A left of B)
    let best = null;
    for (let i = 0; i < 11; i++) {
      const pathA = [], pathB = [];
      let cost = 0;
      for (let k = 0; k < 11; k++) {
        const [r, c] = dir === 'v' ? [10 - k, i] : [i, 10 - k];
        const e = A.grid[r][c]; const ec = emojiCost(e);
        if (ec === 0) break; cost += ec; pathA.push([r, c]);
      }
      for (let k = 0; k < 11; k++) {
        const [r, c] = dir === 'v' ? [k, i] : [i, k];
        const e = B.grid[r][c]; const ec = emojiCost(e);
        if (ec === 0) break; cost += ec; pathB.push([r, c]);
      }
      cost += Math.abs(i - 5) * 0.15;
      if (!best || cost < best.cost) best = { i, cost, pathA, pathB };
    }
    const fill = (G, cells) => { const so = standingOn(G.grid); for (const [r, c] of cells) G.grid[r][c] = (G.grid[r][c] === '🟦' || G.grid[r][c] === '🌊') ? '🌉' : so; };
    fill(A, best.pathA); fill(B, best.pathB);
    return best.i;
  }

  /** Materialise an 11x11 emoji area into tiles/objects of map m at tile offset (ox, oy). */
  function paintArea(m, G, ox, oy, region, baseBiome, rnd, opts = {}) {
    const so = standingOn(G.grid);
    const dirtIsRoad = so !== '🟫';
    const nGrass = noise2(77 + ox * 3 + oy, 3);
    const tb = (x, y, b) => { m.tileBiome[idx(m, x, y)] = BI[b]; };
    const obj = o => { m.objs.push(o); return o; };
    const uid = (r, c, tag = '') => `${G.key}:${r}:${c}${tag}`;
    for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) {
      const e = G.grid[r][c];
      const x0 = ox + c * F, y0 = oy + r * F, cx = x0 + 1, cy = y0 + 1;
      const groundBiome = GROUND_EMOJI[e] || (GROUND_EMOJI[so] || baseBiome);
      const biome = opts.cave ? 'cave' : (GROUND_EMOJI[e] ? groundBiome : (GROUND_EMOJI[so] || baseBiome));
      const B = biome === 'cave' ? 'cave' : biome;
      // base fill
      for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) {
        const x = x0 + i, y = y0 + j;
        tb(x, y, B);
        m.tileRegion[idx(m, x, y)] = region;
        m.variant[idx(m, x, y)] = Math.floor(rnd() * 4);
        let k = K.GROUND;
        if (e === '◼️' || (e === '🟫' && dirtIsRoad)) k = K.ROAD;
        else if (e === '🟪') k = K.PLAZA;
        else if (e === '🟩' && !opts.cave && nGrass(x, y) > 0.62) k = K.TALL;
        else if ((e === '⬜' || e === '🟨') && !opts.cave && nGrass(x, y) > 0.72) k = K.TALL;
        set(m, x, y, k);
      }
      const fillKind = k => { for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) set(m, x0 + i, y0 + j, k); };
      const deco = OW_DECO[B] || OW_DECO.outskirts;
      if (e === '🟦' || e === '🌊') { fillKind(K.WATER); if (B === 'ember' && G.key !== 'scorched_lands') for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) tb(x0 + i, y0 + j, 'outskirts'); }
      else if (e === '🌉') fillKind(K.BRIDGE);
      else if (e === '⬛' || e === '🌀') {
        fillKind(K.CLIFF);
        if (opts.cave && rnd() < 0.18) obj({ x: cx, y: cy, key: 'o_sconce', scale: 1, block: true, light: LIGHT_KEYS.o_sconce, onCliff: true });
      }
      else if (e === '🏔️') { fillKind(K.CLIFF); obj({ x: cx, y: cy, key: B === 'frost' ? 'map_frost_b' : 'o_boulder', scale: 2, block: true, onCliff: true }); }
      else if (e === '🏢' || e === '🌆' || e === '🌃') fillKind(K.BLDG);
      else if (e === '🌳' || e === '🌲' || e === '🎄') {
        const tk = e === '🎄' ? 'map_frost_a' : B === 'frost' ? 'map_frost_a' : B === 'abyss' ? (e === '🌲' ? 'map_abyss_b' : 'map_abyss_e') : B === 'ember' ? 'map_outskirts_a' : e === '🌲' ? 'map_outskirts_e' : 'map_outskirts_a';
        for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) {
          obj({ x: x0 + i, y: y0 + j, key: tk, scale: 1.75, block: true, sway: B === 'outskirts' || B === 'frost', light: LIGHT_KEYS[tk], act: e === '🎄' ? 'fruit' : 'tree', uid: uid(r, c, `t${i}${j}`), search: true });
        }
      }
      else if (e === '🌵') obj({ x: cx, y: cy, key: 'map_ember_a', scale: 1.5, block: true, act: 'cactus', uid: uid(r, c), search: true });
      else if (e === '🪦') { obj({ x: cx, y: cy, key: 'map_abyss_a', scale: 1, block: true }); for (const [i, j] of [[0, 0], [2, 2], [2, 0], [0, 2]]) if (rnd() < 0.45) obj({ x: x0 + i, y: y0 + j, key: 'map_abyss_a', scale: 1, block: true }); }
      else if (e === '🏛️') { for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) obj({ x: x0 + i, y: y0 + j, key: (i + j) % 2 === 0 ? 'o_pillar' : 'o_rubble', scale: (i + j) % 2 === 0 ? 1.5 : 1, block: true }); }
      else if (e === '🏠' || e === '🏚️') {
        const house = e === '🏠';
        const b = { type: house ? 'owhouse' : 'ruin', name: house ? 'House' : 'Ruined House', x: x0, y: y0, w: 3, d: 2, sign: null, theme: house ? (B === 'frost' ? 'log' : B === 'ember' ? 'sandstone' : 'timber') : 'gothic', wallH: 18, door: { x: cx, y: y0 + 1 }, noDoor: !house };
        m.buildings.push(b);
        if (house) { const hid = `int:${region}:house${(c + r) % 2}:${cx}:${y0 + 1}`; m.warps[key(cx, y0 + 1)] = { to: hid, x: 7, y: 10, dir: 'up' }; }
      }
      else if (e === '🚪') {
        fillKind(K.CLIFF); set(m, cx, cy, K.ROAD); set(m, cx, y0 + 2, K.ROAD);
        const door = opts.doorTo;
        if (door) {
          if (door.lock) { set(m, cx, cy, K.GATE); m.triggers[key(cx, cy)] = { type: 'door', lock: door.lock, name: CAVES[door.cave].name }; }
          m.warps[key(cx, cy)] = { to: `cave:${door.cave}`, x: 16, y: 31, dir: 'up' };
          obj({ x: cx, y: cy, key: 'cave_door', scale: 1, block: false, door: true, locked: !!door.lock });
          m.caveDoors[door.cave] = { x: cx, y: cy };
        }
      }
      else if (e === '🪨') obj({ x: cx, y: cy, key: 'o_ore', scale: 1.5, block: true, act: 'ore', uid: uid(r, c), regrow: true });
      else if (e === '💎') obj({ x: cx, y: cy, key: opts.cave && G.key === 'mountain_mines' ? 'o_diamond' : 'o_crystal', scale: 1.5, block: true, act: 'crystal', uid: uid(r, c), regrow: true, light: LIGHT_KEYS.o_crystal });
      else if (e === '🧱') obj({ x: cx, y: cy, key: 'o_brick', scale: 2, block: true, act: 'brick', uid: uid(r, c) });
      else if (LOOT[e]) obj({ x: cx, y: cy, key: LOOT[e][0], scale: 1, block: true, act: LOOT[e][1], uid: uid(r, c), light: LIGHT_KEYS[LOOT[e][0]] });
      else if (e === '☃️') obj({ x: cx, y: cy, key: 'map_frost_d', scale: 1.5, block: true });
      else if (e === '🚗' || e === '🚓') obj({ x: cx, y: cy, key: e === '🚗' ? 'o_car' : 'o_police', scale: 2, block: true });
      else if (MERCHANTS[e]) {
        const [shop, spr, name] = MERCHANTS[e];
        m.npcs.push({ id: uid(r, c), x: cx, y: cy, home: { x: cx, y: cy }, key: spr, name, shop, region, lines: [], wander: 0, secret: shop === 'wizard' || shop === 'black' });
        const prop = { general: 't_stall', outfitter: 'f_anvil', healer: 'sign_item', wizard: 'f_cauldron', black: 'f_crate' }[shop];
        obj({ x: cx + 1, y: cy, key: prop, scale: 1, block: true });
      }
      else if (e === '🕵️‍♂️') m.npcs.push({ id: uid(r, c), x: cx, y: cy, home: { x: cx, y: cy }, key: 'npc_detective', name: 'Detective Marlowe', lines: ['Psst. The city hides things. A cracked brick wall can be smashed with a hammer — the Outfitter sells them.', 'Word is a Black Market dealer trades in rare goods for anyone who finds him. Graveyards, frozen forests, desert towns...', 'And the deepest caves? Crystals. Bring a pickaxe.'], wander: 0 });
      else if (e === '💈') m.npcs.push({ id: uid(r, c), x: cx, y: cy, home: { x: cx, y: cy }, key: 'npc_villager', name: 'Barber Nils', lines: ['A fine cut for a fine fighter! ...Business is slow at the North Pole.'], wander: 0 });
      else if (WILD[e]) m.npcs.push({ id: uid(r, c), x: cx, y: cy, home: { x: cx, y: cy }, key: WILD[e], name: '', lines: [], wander: 2, animal: true, act: 'hunt', uid: uid(r, c) });
      else if (e === '🆚' || e === '⚔️' || e === '👹') m.combat.push({ x: cx, y: cy, r, c, area: G.key, region, boss: e === '👹' });
    }
  }

  let OVERWORLD = null;
  function overworld() {
    if (OVERWORLD) return OVERWORLD;
    const cols = 5, rows = 6;
    const m = makeMap('world', cols * AREA, rows * AREA, { encounters: true, name: 'World' });
    m.kind = 'world';
    m.tileBiome = new Uint8Array(m.w * m.h).fill(BI.outskirts);
    m.tileRegion = new Uint8Array(m.w * m.h).fill(0);
    m.combat = []; m.caveDoors = {};
    m.biomeAt = (x, y) => BIOME_LIST[m.tileBiome[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]];
    m.regionAt = (x, y) => m.tileRegion[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))];
    m.tiles.fill(K.WATER);
    const rnd = mulberry(4242);
    // 1. load grids, 2. carve links between areas
    const G = {}; for (const k of Object.keys(AREAS)) G[k] = gridOf(k);
    m.cityTime = G.city.cityTime;
    m.gates = [];
    const linkInfo = [];
    for (const [a, b, lock] of LINKS) {
      const A = AREAS[a], B = AREAS[b];
      let top = a, bot = b, dir;
      if (A.col === B.col) { dir = 'v'; if (A.row > B.row) { top = b; bot = a; } }
      else { dir = 'h'; if (A.col > B.col) { top = b; bot = a; } }
      const i = carveLink(G[top], G[bot], dir);
      linkInfo.push({ top, bot, dir, i, lock, dest: lock == null ? null : (AREAS[a].region > AREAS[b].region ? a : b) });
    }
    // 3. paint every area
    for (const [k, A] of Object.entries(AREAS)) {
      const ox = A.col * AREA, oy = A.row * AREA;
      const door = CAVE_DOORS[k] ? { cave: CAVE_DOORS[k][0], lock: CAVE_DOORS[k][1] } : null;
      paintArea(m, G[k], ox, oy, A.region, A.biome, rnd, { doorTo: door });
      // region tiles also cover water/void inside this area
    }
    // 4. seal non-linked shared borders, place gates on locked links
    const linked = new Set(linkInfo.map(l => [l.top, l.bot].sort().join('|')));
    const areaAt = (c, r) => Object.keys(AREAS).find(k => AREAS[k].col === c && AREAS[k].row === r);
    for (const [k, A] of Object.entries(AREAS)) {
      for (const [dc, dr] of [[1, 0], [0, 1]]) {
        const n = areaAt(A.col + dc, A.row + dr); if (!n || linked.has([k, n].sort().join('|'))) continue;
        for (let t = 0; t < AREA; t++) {
          const x = dc ? (A.col + 1) * AREA - 1 : A.col * AREA + t, y = dr ? (A.row + 1) * AREA - 1 : A.row * AREA + t;
          const x2 = dc ? x + 1 : x, y2 = dr ? y + 1 : y;
          for (const [xx, yy] of [[x, y], [x2, y2]]) if (!BLOCKING.has(get(m, xx, yy))) set(m, xx, yy, K.CLIFF);
        }
      }
    }
    for (const l of linkInfo) {
      if (l.lock == null) continue;
      const D2 = AREAS[l.dest];
      const destIsBot = l.dest === l.bot;
      let tiles;
      if (l.dir === 'v') { const y = destIsBot ? D2.row * AREA : (D2.row + 1) * AREA - 1; tiles = [0, 1, 2].map(i => [D2.col * AREA + l.i * F + i, y]); }
      else { const x = destIsBot ? D2.col * AREA : (D2.col + 1) * AREA - 1; tiles = [0, 1, 2].map(i => [x, D2.row * AREA + l.i * F + i]); }
      const [gx, gy] = tiles[1];
      set(m, tiles[0][0], tiles[0][1], K.CLIFF); set(m, tiles[2][0], tiles[2][1], K.CLIFF);
      set(m, gx, gy, K.GATE);
      m.objs = m.objs.filter(o => !(tiles.some(([x, y]) => o.x === x && o.y === y)));
      const g = { type: 'gate', from: l.lock, to: AREAS[l.dest].region };
      m.triggers[key(gx, gy)] = g; m.gates.push({ ...g, b: [gx, gy] });
    }
    // 5. towns and story battles
    const at = (a, r, c) => [AREAS[a].col * AREA + c * F + 1, AREAS[a].row * AREA + r * F + 1];
    const clearAt = (x, y) => { m.objs = m.objs.filter(o => !(o.x === x && o.y === y)); m.npcs = m.npcs.filter(n => !(n.x === x && n.y === y)); m.combat = m.combat.filter(cp => !(cp.x === x && cp.y === y)); };
    m.pois = REGION_IDS.map(() => ({ town: null, stages: [] }));
    TOWN_AT.forEach(([a, r, c], ri) => {
      const [tx, ty] = at(a, r, c);
      clearAt(tx, ty);
      m.pois[ri].town = [tx, ty];
      m.warps[key(tx, ty)] = { to: `town:${ri}`, x: 15, y: 23, dir: 'up' };
      const lm = TOWN_LM[REGION_IDS[ri]];
      for (const [x, y, k, sc] of [[tx - 1, ty - 1, lm[0], 2], [tx + 1, ty - 1, lm[1], 2]]) {
        if (get(m, x, y) === K.WATER || get(m, x, y) === K.BRIDGE) continue;
        clearAt(x, y); m.objs.push({ x, y, key: k, scale: sc, block: true, light: LIGHT_KEYS[k] });
      }
      m.objs.push({ x: tx, y: ty, key: 'town_marker', town: ri, scale: 1, block: false });
    });
    STAGE_AT.forEach((list, ri) => list.forEach(([a, r, c], si) => {
      const [sx, sy] = at(a, r, c);
      clearAt(sx, sy); clearAt(sx, sy - 1);
      if (get(m, sx, sy) !== K.ROAD && get(m, sx, sy) !== K.PLAZA) set(m, sx, sy, K.GROUND);
      m.pois[ri].stages.push([sx, sy]);
      m.triggers[key(sx, sy)] = { type: 'stage', ri, si };
      const lk = LANDMARK[REGION_IDS[ri]][si];
      m.objs.push({ x: sx, y: sy - 1, key: lk, scale: si === 4 ? 2.5 : 2, block: true, site: { ri, si }, light: LIGHT_KEYS[lk] });
      m.objs.push({ x: sx, y: sy, key: 'site_marker', site: { ri, si }, scale: 1, block: false });
    }));
    // houses whose door faces a wall/another building keep a decorative door only
    const bt = new Set(); for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) bt.add(key(x, y));
    for (const b of m.buildings) if (!b.noDoor) { const k2 = key(b.door.x, b.door.y + 1); if (BLOCKING.has(get(m, b.door.x, b.door.y + 1)) || bt.has(k2)) { b.noDoor = true; delete m.warps[key(b.door.x, b.door.y)]; } }
    // 6. remaining combat points become rivals (optional elite fights)
    placeRivals(m, m.combat);
    // 7. hidden keys
    for (const [a, r, c, kname] of EXTRA_KEYS) { const [x, y] = at(a, r, c); clearAt(x, y); m.objs.push({ x, y, key: 'o_key', scale: 1, block: true, act: 'key', keyName: kname, uid: `key:${kname}`, light: '#ffd36b' }); }
    // 8. scatter wildlife and loose loot (place_wildlife_emojis / place_loot_emojis)
    scatter(m, rnd, (x, y) => true);
    const sp = m.pois[0].town; m.spawn = { x: sp[0], y: sp[1] + 1 };
    m.areaAt = (x, y) => { const c = Math.floor(x / AREA), r = Math.floor(y / AREA); const k = Object.keys(AREAS).find(a => AREAS[a].col === c && AREAS[a].row === r); return k ? G[k].name : ''; };
    OVERWORLD = m;
    return m;
  }

  function placeRivals(m, points) {
    const R = D.REGIONS;
    for (const p of points) {
      const reg = R[p.region];
      const tpl = reg.enemies[(p.r * 7 + p.c) % reg.enemies.length];
      m.objs.push({ x: p.x, y: p.y, key: `en_${tpl.name}`, scale: 1.5, block: true, act: 'rival', uid: `rival:${p.area}:${p.r}:${p.c}`, rival: { region: p.region, enemy: tpl.name, boost: (m.levelBoost || 0) + 2 }, flipX: true });
    }
  }
  function scatter(m, rnd, ok) {
    const occupied = new Set([...m.objs.map(o => key(o.x, o.y)), ...m.npcs.map(n => key(n.x, n.y)), ...Object.keys(m.warps), ...Object.keys(m.triggers)]);
    const spot = () => { for (let t = 0; t < 400; t++) { const x = 2 + Math.floor(rnd() * (m.w - 4)), y = 2 + Math.floor(rnd() * (m.h - 4)); const k = get(m, x, y); if ((k === K.GROUND || k === K.TALL) && !occupied.has(key(x, y)) && ok(x, y)) { occupied.add(key(x, y)); return [x, y]; } } return null; };
    const wildFor = { outskirts: ['w_deer', 'w_rabbit', 'w_fox'], ember: ['w_snake', 'w_scorpion'], frost: ['w_deer', 'w_rabbit'], storm: ['npc_cat', 'npc_dog'], abyss: ['w_bat', 'w_snake'], rift: ['w_fox'], cave: ['w_bat'] };
    const nWild = Math.round(m.w * m.h / 900), nLoot = Math.round(m.w * m.h / 700);
    for (let i = 0; i < nWild; i++) { const s = spot(); if (!s) break; const list = wildFor[m.biomeAt(s[0], s[1])] || wildFor.outskirts; m.npcs.push({ id: `wild${i}`, x: s[0], y: s[1], home: { x: s[0], y: s[1] }, key: list[Math.floor(rnd() * list.length)], name: '', lines: [], wander: 3, animal: true, act: 'hunt', uid: `${m.id}:wild${i}` }); }
    const lootKinds = [['o_coins', 'coins'], ['o_coins', 'coins'], ['o_purse', 'purse'], ['o_sack', 'sack'], ['o_backpack', 'pack']];
    for (let i = 0; i < nLoot; i++) { const s = spot(); if (!s) break; const [k, act] = lootKinds[Math.floor(rnd() * lootKinds.length)]; m.objs.push({ x: s[0], y: s[1], key: k, scale: 1, block: true, act, uid: `${m.id}:loot${i}` }); }
  }

  // ==========================================================================
  //  Caves (Large Tunnel, Crystal Caverns, Mountain Mines, Desert Vault)
  // ==========================================================================
  const caveCache = {};
  function cave(id) {
    if (caveCache[id]) return caveCache[id];
    const def = CAVES[id];
    const ow = overworld();
    const m = makeMap(`cave:${id}`, AREA, AREA, { name: def.name, kind: 'cave', biome: 'cave' });
    m.kind = 'cave'; m.region = def.region; m.levelBoost = def.boost; m.encounters = true;
    m.tileBiome = new Uint8Array(m.w * m.h).fill(BI.cave); m.tileRegion = new Uint8Array(m.w * m.h).fill(def.region);
    m.combat = []; m.caveDoors = {};
    m.biomeAt = () => 'cave'; m.regionAt = () => def.region;
    const G = gridOf(id);
    const rnd = mulberry(900 + id.length * 31);
    paintArea(m, G, 0, 0, def.region, 'cave', rnd, { cave: true });
    // exits: bottom opening back outside (or to the lower cave); top opening deeper
    const bottom = [15, 16, 17].map(x => [x, AREA - 1]);
    const outside = def.down ? { to: `cave:${def.down}`, x: 16, y: 1, dir: 'down' } : (() => { const ent = Object.keys(CAVE_DOORS).find(k => CAVE_DOORS[k][0] === id); const d = ow.caveDoors[CAVE_DOORS[ent][0]]; return { to: 'world', x: d.x, y: d.y + 1, dir: 'down' }; })();
    for (const [x, y] of bottom) if (!BLOCKING.has(get(m, x, y))) m.warps[key(x, y)] = { ...outside };
    if (def.up) for (const x of [15, 16, 17]) if (!BLOCKING.has(get(m, x, 0))) m.warps[key(x, 0)] = { to: `cave:${def.up}`, x: 16, y: 31, dir: 'up' };
    placeRivals(m, m.combat);
    scatter(m, rnd, () => rnd() < 0.5);
    m.spawn = { x: 16, y: 31 };
    caveCache[id] = m;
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
    const [, ris, kindRaw, wx, wy] = id.split(':');
    const ri = +ris;
    const fromWorld = wx != null;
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
    m.warps[key(7, 11)] = fromWorld ? { to: 'world', x: +wx, y: +wy + 1, dir: 'down' } : { to: `town:${ri}`, exitFrom: kindRaw };
    if (fromWorld) m.name = `${D.REGIONS[ri].name} · House`;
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
    if (id.startsWith('cave:')) return cave(id.slice(5));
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
    meat:   { name: 'Roast Meat', icon: 'i_meat', price: 0, desc: 'From a successful hunt. Restores 25% HP to every conscious ally.', heal: 0.25, noShop: true },
    fish:   { name: 'Grilled Fish', icon: 'i_fish', price: 0, desc: 'Fresh from the water. Restores 40% HP to every conscious ally.', heal: 0.4, noShop: true },
  };

  root.AVWorld = { K, BLOCKING, getMap, overworld, town, interior, cave, TOWNS, THEMES, ITEMS, REGION_IDS, LIGHT_KEYS, BUILDINGS, CAVES, AREAS, idx, get, key };
})(typeof window !== 'undefined' ? window : globalThis);
