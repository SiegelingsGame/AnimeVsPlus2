/* Hidden rooms: a bookcase, a wardrobe, a hearth or a cracked wall that opens, and the small room behind it with one named prize.
 * Pure data and rules: no DOM, runs in Node. js/world.js calls hide() on every finished map and build() for the rooms;
 * js/explore.js shows the eye that says to look in first person; js/world3d.js draws the furniture, the light round it and the way in.
 * Godot: one Resource per secret; the furniture is a scene with an Area3D and an "open" animation. */
(function (root) {
  'use strict';
  // host, x, y: the map and the wall tile it is on; you stand one tile south of it. as: what hides it (LOOKS). room: how it is furnished
  // (ROOMS). prize: [list of js/vs_data.js, name]; an attack among the arms arrives as a Move Arm at the party's level.
  // Never rename one or change its prize key: saves remember what was found and taken by these names. tools/test_secrets.js checks them all.
  const SECRETS = {
    // Willowmere
    hobbs_den:       { host: 'int:0:house0', x: 10, y: 1, as: 'wardrobe', name: 'Hobb’s Fishing Den', room: 'den', prize: ['arms', 'Samehada'] },
    letties_nook:    { host: 'int:0:house1', x: 2, y: 1, as: 'bookcase', name: 'Lettie’s Reading Nook', room: 'study', prize: ['pets', 'Gamakichi'] },
    sealed_stacks:   { host: 'int:0:arcana', x: 3, y: 1, as: 'bookcase', name: 'The Sealed Stacks', room: 'study', prize: ['arms', 'Rasengan'] },
    remedy_store:    { host: 'int:0:item', x: 9, y: 1, as: 'potions', name: 'The Old Remedy Store', room: 'store', prize: ['pets', 'Estus Flask'] },
    founders_room:   { host: 'int:0:guild', x: 7, y: 1, as: 'hearth', name: 'The Founders’ Room', room: 'vault', prize: ['arms', 'Straw Hat'] },
    // Sunscar, Rimehold, Neon Harbor, Gloamhaven, Starfall Sanctum
    ember_stacks:    { host: 'int:1:arcana', x: 10, y: 1, as: 'bookcase', name: 'The Ember Stacks', room: 'study', prize: ['arms', 'Gomu Gomu no Red Hawk'] },
    bashirs_clinic:  { host: 'int:1:house1', x: 11, y: 1, as: 'clock', name: 'Bashir’s Back Room', room: 'store', prize: ['pets', 'Chopper'] },
    frozen_stacks:   { host: 'int:2:arcana', x: 3, y: 1, as: 'bookcase', name: 'The Frozen Stacks', room: 'study', prize: ['arms', 'Shikai Hyoketsu'] },
    odas_larder:     { host: 'int:2:house0', x: 10, y: 1, as: 'wardrobe', name: 'Oda’s Cold Larder', room: 'store', prize: ['pets', 'Black Frost'] },
    neon_stacks:     { host: 'int:3:arcana', x: 10, y: 1, as: 'bookcase', name: 'The Phantom Stacks', room: 'study', prize: ['arms', 'Rebellion Blade'] },
    sooks_workshop:  { host: 'int:3:house1', x: 2, y: 1, as: 'bookcase', name: 'Grandpa Sook’s Workshop', room: 'den', prize: ['pets', 'Pochita'] },
    grave_stacks:    { host: 'int:4:arcana', x: 3, y: 1, as: 'bookcase', name: 'The Grave Stacks', room: 'shrine', prize: ['arms', 'Black Nichirin Blade'] },
    midnight_room:   { host: 'int:4:house1', x: 11, y: 1, as: 'clock', name: 'The Room at Midnight', room: 'shrine', prize: ['pets', 'Ryuk Lite'] },
    star_stacks:     { host: 'int:5:arcana', x: 10, y: 1, as: 'bookcase', name: 'The Star Stacks', room: 'vault', prize: ['arms', 'Supreme Kamehameha'] },
    sanctum_ashes:   { host: 'int:5:guild', x: 7, y: 1, as: 'hearth', name: 'Under the Sanctum Ashes', room: 'shrine', prize: ['pets', 'Liebe'] },
    // villages
    copperwell_hide: { host: 'int:1:house1:village:copperwell', x: 2, y: 1, as: 'bookcase', name: 'The Smuggler’s Hide', room: 'den', prize: ['arms', 'Poke Ball'] },
    pinewatch_roost: { host: 'int:2:house0:village:pinewatch', x: 10, y: 1, as: 'wardrobe', name: 'The Messenger Roost', room: 'den', prize: ['pets', 'Kasugai Crow'] },
    switchback_cache:{ host: 'int:0:item:village:switchback', x: 9, y: 1, as: 'potions', name: 'The Scouts’ Cache', room: 'store', prize: ['arms', 'Kunai Barrage'] },
    lantern_spark:   { host: 'int:0:house1:village:lantern-end', x: 11, y: 1, as: 'clock', name: 'The Lamplighter’s Room', room: 'den', prize: ['pets', 'Pikachu Bud'] },
    skyrest_hollow:  { host: 'int:3:house0:village:skyrest', x: 3, y: 1, as: 'hearth', name: 'The Spirit Hollow', room: 'shrine', prize: ['arms', 'Spirit Gun'] },
    // houses, shops and ruins on the road
    tidal_locker:    { host: 'int:0:sgeneral:422:183', x: 4, y: 1, as: 'bookcase', name: 'The Shipwright’s Locker', room: 'store', prize: ['pets', 'Going Merry'] },
    hunters_wall:    { host: 'int:2:house0:70:73', x: 10, y: 1, as: 'wardrobe', name: 'The Frost Hunter’s Wall', room: 'vault', prize: ['arms', 'Leviathan Axe'] },
    velvet_room:     { host: 'int:1:house0:345:73', x: 10, y: 1, as: 'wardrobe', name: 'The Blue Velvet Room', room: 'study', prize: ['pets', 'Izanagi'] },
    blackstone_vault:{ host: 'int:1:ruin:400:73', x: 10, y: 1, as: 'bookcase', name: 'The Blackstone Vault', room: 'vault', prize: ['arms', 'Blades Of Chaos'] },
    kings_archive:   { host: 'int:0:ruin:400:293', x: 3, y: 1, as: 'bookcase', name: 'The King’s Archive', room: 'vault', prize: ['arms', 'Excalibur Strike'] },
    quiet_archive:   { host: 'int:4:ruin:180:513', x: 10, y: 1, as: 'bookcase', name: 'The Quiet Archive', room: 'shrine', prize: ['pets', 'Thanatos'] },
    reapers_archive: { host: 'int:4:ruin:290:513', x: 3, y: 1, as: 'bookcase', name: 'The Reaper’s Archive', room: 'shrine', prize: ['arms', 'Zangetsu'] },
    // cracked walls in the mines
    burrow_kennel:   { host: 'cave:burrow_hollow', x: 10, y: 4, as: 'wall', name: 'The Hidden Burrow', room: 'den', prize: ['pets', 'Akamaru'] },
    millstone_cell:  { host: 'cave:millstone_cut', x: 37, y: 5, as: 'wall', name: 'The Walled-up Cell', room: 'vault', prize: ['arms', 'Barukas Dagger'] },
    tidewater_pool:  { host: 'cave:tidewater_grotto', x: 22, y: 3, as: 'wall', name: 'The Pearl Chamber', room: 'shrine', prize: ['pets', 'Princess Shirahoshi'] },
    frostvein_tomb:  { host: 'cave:frostvein_hollow', x: 9, y: 6, as: 'wall', name: 'The Ice Tomb', room: 'shrine', prize: ['arms', 'Shikai-Itegumo'] },
    glassfire_lab:   { host: 'cave:glassfire_seam', x: 12, y: 3, as: 'wall', name: 'The Alchemist’s Lab', room: 'store', prize: ['arms', 'Philosophers Stone'] },
    weeping_page:    { host: 'cave:weeping_vault', x: 15, y: 5, as: 'wall', name: 'The Last Page', room: 'study', prize: ['arms', 'Death Note'] },
    saltgrave_deep:  { host: 'cave:saltgrave_hollow', x: 35, y: 7, as: 'wall', name: 'The Drowned Hall', room: 'shrine', prize: ['pets', 'Sea Kings'] },
  };
  // What hides a room. key: the furniture it replaces on its map (null: a bare wall); model: js/secret_props.js; hint: the chip in first
  // person; opens: what is read when it gives way.
  const LOOKS = {
    bookcase: { key: 'f_bookshelf', model: 'hs_books', hint: 'Light between the books', opens: ['One book has no title, and no dust.', 'You pull it. The whole bookcase sinks into the floor!'] },
    potions:  { key: 'f_potionshelf', model: 'hs_potions', hint: 'A draught behind the jars', opens: ['One jar is painted on. You press it.', 'The shelf drops out of sight!'] },
    wardrobe: { key: 'f_wardrobe', model: 'hs_wardrobe', hint: 'Light under the doors', opens: ['Behind the coats there is no back, only a lever.', 'The wardrobe sinks into the floor!'] },
    clock:    { key: 'f_clock', model: 'hs_clock', hint: 'It never ticks', opens: ['You turn the hands to midnight. Something clicks.', 'The clock slides down into the floor!'] },
    hearth:   { key: 'f_fireplace', model: 'hs_hearth', hint: 'A fire with no heat', opens: ['The flames are cold. You push the back stone.', 'The whole hearth sinks away!'] },
    wall:     { key: null, model: 'hs_wall', hint: 'Light through the cracks', opens: ['The rock sounds hollow. You lean on it.', 'The slab grinds down into the ground!'] },
  };
  // Furniture: [key, x, y, solid = 1, on the wall = 0]. The prize stands at PRIZE, the chest at 8, 5.
  const ROOMS = {
    den:    [['f_bed', 2, 3], ['f_table', 8, 3], ['f_barrel', 1, 6], ['f_crate', 9, 6], ['f_lamp', 1, 2], ['f_lamp', 9, 2]],
    study:  [['f_bookshelf', 1, 1, 1, 1], ['f_bookshelf', 2, 1, 1, 1], ['f_bookshelf', 8, 1, 1, 1], ['f_bookshelf', 9, 1, 1, 1], ['f_candle', 3, 3, 0], ['f_candle', 7, 3, 0], ['f_table', 2, 5], ['f_lamp', 1, 6]],
    store:  [['f_potionshelf', 2, 1, 1, 1], ['f_potionshelf', 8, 1, 1, 1], ['f_barrel', 1, 3], ['f_barrel', 1, 4], ['f_crate', 9, 3], ['f_sack', 2, 6], ['f_lamp', 1, 2], ['f_lamp', 9, 2]],
    vault:  [['o_pillar', 2, 3], ['o_pillar', 8, 3], ['o_pillar', 2, 6], ['t_torch', 3, 2], ['t_torch', 7, 2], ['f_crate', 9, 6]],
    shrine: [['t_torch', 3, 3], ['t_torch', 7, 3], ['o_pillar', 1, 2], ['o_pillar', 9, 2], ['f_candle', 4, 2, 0], ['f_candle', 6, 2, 0]],
  };
  const WOOD = { den: 1, study: 1 };
  const W = 11, H = 9, DOOR = { x: 5, y: H - 1 }, PRIZE = { x: 5, y: 3 };
  const PRIZE_KEY = { arms: 'sr_arm', pets: 'sr_summon' };
  const byHost = {}; for (const [id, s] of Object.entries(SECRETS)) (byHost[s.host] ||= []).push(id);
  const flag = id => `secret:${id}`;   // the key in ws.discovered

  /** Hide this map's secrets in it. A secret is a ladder nobody can see until it is inspected in first person. */
  function hide(m) {
    if (m.secrets) return m;
    m.secrets = byHost[m.id] || [];
    for (const id of m.secrets) {
      const s = SECRETS[id], look = LOOKS[s.as], old = look.key && m.objs.find(o => o.key === look.key && o.x === s.x && o.y === s.y);
      if (old) { old.hides = id; old.light = undefined; }
      m.ladders.push({ x: s.x, y: s.y, name: s.name, climb: 'in', discovery: flag(id), secret: id, warp: { to: flag(id), x: DOOR.x, y: DOOR.y - 1, dir: 'up' } });
    }
    return m;
  }

  /** The room behind it. The way out leads back to the tile in front of the furniture. */
  function build(id, { K, makeMap, set, idx, key, lights }) {
    const s = SECRETS[id], m = makeMap(flag(id), W, H, { outdoor: false, name: s.name, kind: 'interior', biome: 'cave' });
    Object.assign(m, { biomeAt: () => 'cave', region: 0, floorStyle: WOOD[s.room] ? 'wood' : 'stone', spawn: { x: DOOR.x, y: DOOR.y - 1 }, secretRoom: id, secrets: [] });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { set(m, x, y, y <= 1 || x === 0 || x === W - 1 || y === H - 1 ? K.WALL : K.FLOOR); m.variant[idx(m, x, y)] = (x * 7 + y * 13) % 4; }
    set(m, DOOR.x, DOOR.y, K.FLOOR); m.warps[key(DOOR.x, DOOR.y)] = { to: s.host, x: s.x, y: s.y + 1, dir: 'down' };
    for (const [k, x, y, solid = 1, wall = 0] of ROOMS[s.room]) m.objs.push({ x, y, key: k, scale: 1, block: !!solid && !wall, wall: !!wall, light: lights[k] });
    m.objs.push({ ...PRIZE, key: PRIZE_KEY[s.prize[0]], scale: 1, block: true, act: 'secret_prize', secret: id, uid: `${flag(id)}:prize` },
      { x: 8, y: 5, key: 'f_chest', scale: 1, block: true, act: 'chest', uid: `${flag(id)}:chest` });
    return m;
  }
  /** How many of them this save has found. */
  const found = discovered => Object.keys(SECRETS).filter(id => discovered?.[flag(id)]).length;

  root.AVSecretRooms = { SECRETS, LOOKS, ROOMS, DOOR, PRIZE, hide, build, found, flag, count: Object.keys(SECRETS).length };
})(typeof window !== 'undefined' ? window : globalThis);
