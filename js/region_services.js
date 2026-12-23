/* Portal exploration: local service rooms, stock and one-time commissions. Godot: TileMap rooms and quest Resources. */
(function (root) {
  'use strict';
  const records = new Map();
  const add = (map, universe, [shop, quest, title, summon, target, summonCard]) => {
    const seed = [...map].reduce((hash, c) => (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0, 0);
    records.set(map, { map, universe, shop, quest, title, summon, target, summonCard, seed, room: 'services:' + map });
  };
  // Each destination (including field/dungeon maps) has a room and its own commission.
  const campaigns = {
    tempest: ['Tempest Smithy', 'Answer Gabiru’s Challenge', 'Oni King', 'Lesser Element', 'gabiru'],
    jura: ['Jura Forest Outpost', 'Stop the Orc Lord', 'Orc King', 'Sylphide', 'geld'],
    walpurgis: ['Walpurgis Antechamber', 'Survive Walpurgis', 'True Demon Lord', 'Charybdis', 'milim'],
    taskforcehq: ['Task Force Equipment Room', 'Catch the Third Kira', 'Kira Task Force', 'Ryuk Lite', 'higuchi'],
    kantonight: ['Sakura TV Prop Room', 'Corner Kira at the Warehouse', 'Disciple Of L', null, 'light', 'Halle Lidne'],
    shinigamirealm: ['Shinigami Bone Trader', 'Outlast the God of Death', 'God of Shinigami Realm', 'Ryuk', 'ryuk'],
    erantel: ['E-Rantel Guild Supply', 'Stop the Cemetery Cult', 'Controller of Undead Armies', 'Variable Talisman', 'khajiit'],
    nazarick: ['Tomb Requisition Room', 'Clear the Bloodfallen Hall', 'Guardian of the Dark Realm', 'Pestonya Shortcake Wanko', 'shalltear'],
    throneroom: ['Treasury Antechamber', 'Face the Supreme One', 'Sorcerer King', 'Ulbert Alain Odle', 'ainz'],
    sarayashiki: ['Sarayashiki Corner Shop', 'Pass Genkai’s Trial', 'Spirit Detective', 'Pu', 'rando'],
    mazecastle: ['Maze Castle Gatehouse Stores', 'Break the Four Saint Beasts', 'Spirit Wave User', 'Demon World insects', 'suzaku'],
    hangingneck: ['Hotel Fighters’ Lounge', 'Win the Dark Tournament', 'Dark Tournament Champion', 'Koenma', 'toguro'],
    publicsafety: ['Division 4 Equipment Room', 'Put Down the Zombie Devil', 'Public Safety Devil Hunters', 'Pochita', 'zombie'],
    tokyonight: ['Café Back Room', 'Stop the Bomb Devil', 'Special Division 4', 'Kobenis Car', 'reze'],
    csmhell: ['Hell’s Door Stash', 'Break the Control Devil’s Hold', 'Control Devil', 'Cosmo', 'makima'],
    shibuya: ['Station Supply', 'Check the Evacuation Notice', 'Mizunoto', 'Kasugai Crow'],
    train: ['Conductor’s Supply Car', 'Clear the Sleeping Train', 'Demon Slayer', 'Nezuko Companion', 'enmu'],
    infinity: ['Hidden Wisteria Room', 'Break the Castle Guard', 'Hashira', 'Nezuko Companion', 'akaza'],
    britannia: ['Liones Quartermaster', 'Read the Royal Dispatch', 'Holy Knight', 'Hawk'],
    battlefield: ['Vanguard Supply Tent', 'Push Back the Vanguard', 'Giant Race', 'Tall Albion', 'vanguard'],
    hell: ['Demon Realm Cache', 'Silence the Sentinel', 'Demon Race', 'Wild', 'sentinel'],
    earth: ['Mount Paozu Trading Post', 'Survey the Mountain Trail', 'Kaioken', 'Flying Nimbus'],
    paozu: ['Paozu Storehouse', 'Check the Capsule Stock', 'Saiyan', 'Icarus'],
    namek: ['Namek Refuge Supply', 'Free Namek', 'Namekian', 'Icarus', 'frieza'],
    kingkai: ['King Kai’s Supply Room', 'Train With King Kai', 'Supreme Kai', 'Shu', 'spar'],
    hueco: ['White Sands Salvage', 'Secure the White Sands', 'Arrancar', 'Nel', 'dune'],
    menos: ['Menos Shelter', 'Clear the Forest Watch', 'Hollow', 'Kon', 'guardian'],
    lasnoches: ['Las Noches Requisition', 'Break the Palace Command', 'Espada', 'Yoruichi', 'aizen'],
    loguetown: ['East Pier Chandlery', 'Sweep the Plaza', 'Marine Captain', 'Going Merry', 'buggy'],
    merry: ['Going Merry Locker', 'Clear the Foredeck', 'Strawhat Pirate', 'Chopper', 'arlong'],
    wano: ['Ebisu Forge', 'Open the Onigashima Crossing', 'Wano Samurai', 'Thousand Sunny', 'queen'],
    onigashima: ['Skull Dock Stash', 'Storm the Stronghold', 'Yonko', 'Zunesha', 'kaido'],
    herohq: ['Association Equipment Desk', 'Check the Dispatch Board', 'B Rank Hero', 'Lightning Max'],
    acity: ['A-City Rescue Supplies', 'Secure the Landing Beam', 'A Rank Hero', 'Stinger', 'melzargard'],
    mothership: ['Mothership Salvage Bay', 'Take the Command Bridge', 'S Rank Hero', 'Atomic Samurai', 'boros'],
    uahigh: ['U.A. Support Workshop', 'Pass the Training Spar', 'UA 1st Year', 'Nezu', 'spar'],
    herostreets: ['Downtown Agency Supply', 'Secure the Factory Gate', 'Hero Intern', 'Recovery Girl', 'dabi'],
    nomufactory: ['Factory Service Room', 'Shut Down the Factory', 'Plus Ultra', 'Vestiges', 'afo'],
    clovercapital: ['Magic Knights Outfitter', 'Pass the Knights Exam', 'Magic Knight', 'Sylph Wind Spirit', 'exam'],
    forsaken: ['Hage Supply House', 'Open the Palace Road', 'Black Bull', 'Salamander Fire Spirit', 'fana'],
    shadowpalace: ['Shadow Palace Reliquary', 'Exorcise the Palace', 'Devil-Binding Ritualist', 'Liebe', 'zagred'],
    jujutsuhigh: ['Cursed Tool Storehouse', 'Clear the Courtyard', 'Jujutsu Sorcerer', 'Finger Bearer Summon', 'finger'],
    shibuyanight: ['Shibuya Emergency Cache', 'Break the Shibuya Curse', 'Curse Breaker', 'Mahito Summon', 'mahito'],
    shrine: ['Shrine Outer Store', 'End the Shrine’s Reign', 'Jujutsu Domain Master', 'Sukuna Summon', 'sukuna'],
    magnolia: ['Magnolia Guild Outfitter', 'Win the Guild Brawl', 'Salamander', 'Happy', 'brawl'],
    magnoliawoods: ['Trailhead Supply Lodge', 'Clear the Dark Guild Camp', 'Fairy Tactician', 'Carla', 'zancrow'],
    alvarez: ['Alvarez Palace Stores', 'End the Alvarez Siege', 'S-Class Mage', 'Frosch', 'zeref'],
    hunterhq: ['Hunter Association Supply', 'Open the Double Dungeon', 'E Rank Hunter', 'Iron Shadow', 'dongsuk'],
    doubledungeon: ['Dungeon Requisition Room', 'Clear the Inner Door', 'A Rank Hunter', 'Tank Shadow', 'kang'],
    cartenon: ['Temple Supply Cache', 'Defeat the Statue', 'S Rank Hunter', 'Idris Shadow', 'statue'],
    // FMA has cards but no imported summons; commissions reuse the engine’s card-summon system.
    centralcity: ['Central Command Armory', 'Clear Central Station', 'State Alchemist', null, 'lust', 'Alex Louis Armstrong'],
    xerxes: ['Xerxes Field Supply', 'Unlock the Old Circle', 'Hero of Ishval', null, 'kimblee', 'Scar'],
    truthgate: ['Gate Requisition Room', 'Face the Truth', 'The Truth Seeker', null, 'truth', 'Truth'],
    iwatodai: ['Paulownia Mall Supply', 'Banish the Magician Shadow', 'Persona User', 'Black Frost', 'magician'],
    tartarus: ['Tartarus Entrance Cache', 'Clear the Arqa Block', 'Night Queen', 'Thanatos', 'strega'],
    summit: ['Last Stair Stores', 'Stand Against Nyx', 'Velvet Room', 'Messiah', 'nyx'],
    deathcity: ['DWMA Weapon Locker', 'Hunt Down the Ripper', 'Meister', 'Soul', 'ripper'],
    witchroad: ['Witch-Hunt Field Supply', 'Recapture Free', 'Witch Hunter', 'Tsubaki', 'free'],
    kishin: ['Chamber Relic Cache', 'Seal Away the Kishin', 'Shinigami', 'Thompson Sisters', 'asura'],
    fuyuki: ['Miyama Tool Shop', 'Drive Lancer from the Steps', 'Fate Master', 'Lesser Grail', 'lancer'],
    ryuudou: ['Temple Storehouse', 'Break the Caster’s Bounded Field', 'Caster Class', 'Greater Grail', 'medea'],
    babylon: ['Treasury Annex', 'Win the Holy Grail War', 'Fate Victor', 'Moon Cell Holy Grail', 'gilgamesh'],
    aegean: ['Spartan Armory', 'Break Medusa’s Gaze', 'Blessed', 'Brok', 'medusa'],
    mountainpath: ['Hephaestus’ Forge Stock', 'Drive Hades Below', 'Hades Born', 'Sindri', 'hades'],
    olympus: ['Olympian Treasury', 'Topple the King of the Gods', 'God Slayer', 'Fenrir', 'zeus'],

  };
  for (const [map, area] of root.AVAnimeJourneys.scenes) {
    const entry = campaigns[area.key] || root.AVWorldAreas?.byMap.get(map)?.area.services || root.AVSoulsJourney?.services[area.key];
    if (entry) add(map, area.campaign.universe, entry);
  }

  const PK = root.AVPokemonRegion, CF = root.AVCrystalfront, SH = root.AVShinobi, WM = root.AVWallMaria, DW = root.AVDigital;
  // An array target names a milestone in an existing save system, rather than adding another counter.
  add(PK.id, 'Pokemon', ['Alderport Move Market', 'Earn the Brassleaf Badge', 'Rock Gym Leader', 'Pikachu Bud', ['trainer', 'gym', 'Beat Gym Leader Sable at Copperleaf Gym.']]);
  add(PK.id + ':saltglass', 'Pokemon', ['Saltglass Trail Cache', 'Survey Saltglass', 'Rock Trainer', 'Bronzor Bud']);
  add(PK.id + ':flintroot', 'Pokemon', ['Flintroot Field Station', 'Survey Flintroot', 'Ground Trainer', 'Grotle Bud']);
  add(CF.id, 'League Of Legends', ['Azure Quartermaster', 'Break the Crystalfront Siege', 'Demacian', 'Elder Dragon', ['siege', '', 'Defeat the Siege Regent in Crystalfront.']]);
  const riftRewards = [
    ['Ixtal Cub', 'Blue Buff'], ['Lost Soul', 'Scuttle Krab'], ['Ionian Monk', 'Earth Drake'],
    ['Silver 1', 'Ocean Drake'], ['Citizen Of Zaun', 'Red Buff'], ['Grandmaster', 'Fire Drake'],
  ];
  CF.camps.forEach((camp, i) => add(CF.caveId(camp), 'League Of Legends',
    [camp.town + ' Quartermaster', 'Recover the ' + camp.foe + ' Seal', ...riftRewards[i], ['seal', camp.id, 'Defeat ' + camp.foe + ' in this cave.']]));
  add(SH.id, 'Naruto', ['Hidden Leaf Tool Depot', 'Check the Shinobi Dispatch', 'Chunin', 'Pakkun']);
  add(WM.id, 'Attack On Titan', ['Garrison Supply Depot', 'Scout the Titan Coast', 'Survey Corps', 'Titan Pack', ['gone', WM.titanUid('coast'), 'Defeat the Shore Titan on the Paradis coast.']]);
  add(DW.id, 'Digimon', ['Boot Village Data Shop', 'Restore the Network', 'Digi Defender', 'Agumon Bud', ['gone', DW.fightUid('core'), 'Defeat Diaboromon at the Core Spire.']]);
  add(DW.caveId, 'Digimon', ['Cache Cavern Supply Room', 'Restore the Cache Relay', 'Digimon Digital Rookie', 'Tentomon Bud', ['gone', DW.fightUid('cache'), 'Defeat Keramon at the Cache Cavern Relay.']]);

  const rooms = new Map([...records.values()].map(r => [r.room, r]));
  const stateKey = (r, kind) => 'region-service:' + kind + ':' + r.map;
  const attack = ['BASIC', 'SPECIAL', 'ULTIMATE'];
  function stock(r, vs, data) {
    const hidden = new Set(data.HIDDEN_ARMS || []);
    const own = vs.arms.filter(a => a.u === r.universe && a.av !== false && !hidden.has(a.n)
      && (attack.includes(a.k) ? !!data.ELEMENTS[a.e] && (a.e !== 'DRACONIC' || a.k === 'ULTIMATE') : vs.arms.find(first => first.n === a.n) === a));
    const choose = (pool, n) => Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[(r.seed * n + i) % pool.length]);
    return [...attack.flatMap((k, i) => choose(own.filter(a => a.k === k), i === 2 ? 1 : 2)),
      ...choose(own.filter(a => !attack.includes(a.k)), 1)];
  }
  function rewardSummon(r, engine) {
    if (!r.summonCard) return engine.findPet(r.summon);
    const fight = root.AVAnimeJourneys.scenes.get(r.map)?.fights.find(f => f.key === r.target);
    return engine.cardSummon(r.summonCard, fight?.level);
  }
  function goal(r, state) {
    const target = r.target;
    if (!target) return { done: !!state.ws.keys[stateKey(r, 'survey')], text: 'Inspect the marked survey cache, then report back here.' };
    if (typeof target === 'string') {
      const aj = root.AVAnimeJourneys, f = aj.scenes.get(r.map).fights.find(f => f.key === target);
      return { done: !!(state.ws.gone[aj.uid(r.map, target)] || state.ws.keys[stateKey(r, 'battle')]),
        text: 'Defeat ' + aj.fightLabel(f) + ' in this area, then report back here.' };
    }
    const [kind, id, text] = target;
    const done = kind === 'gone' ? state.ws.gone[id] : kind === 'seal' ? state.crystalfront.seals[id] : kind === 'siege' ? state.crystalfront.won : state.pokemonTrainers[id];
    return { done: !!done, text };
  }

  function decorate(r, m, W) {
    if (m.serviceDoor) return m;
    const { K, get, key, BLOCKING } = W;
    const neighbors = ([x, y]) => [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]];
    const occupied = new Set([...m.objs, ...m.npcs, ...m.ladders].map(o => key(o.x, o.y)));
    const footprints = new Set();
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) footprints.add(key(x, y));
    const safe = ([x, y]) => {
      const k = key(x, y), t = get(m, x, y);
      return !BLOCKING.has(t) && t !== K.GATE && !occupied.has(k) && !footprints.has(k) && !m.warps[k] && !m.triggers[k];
    };
    // Keep an entry on the reachable side of any gate and off existing travel/encounter points.
    const start = [m.spawn.x, m.spawn.y], seen = new Set([key(...start)]), cells = [start];
    for (let i = 0; i < cells.length; i++) for (const p of neighbors(cells[i])) {
      const k = key(...p);
      if (seen.has(k) || !safe(p)) continue;
      seen.add(k); cells.push(p);
    }
    const distance = ([x, y]) => Math.abs(start[0] - x) + Math.abs(start[1] - y);
    const legalHouse = b => {
      const d = b.door;
      if (!d || !b.noDoor || !m.outdoor) return false;
      const k = key(d.x, d.y);
      return !BLOCKING.has(get(m, d.x, d.y)) && !occupied.has(k) && !m.warps[k] && !m.triggers[k]
        && seen.has(key(d.x, d.y + 1)) && safe([d.x, d.y + 1]);
    };
    const b = m.buildings.filter(legalHouse).sort((a, b) => distance([a.door.x, a.door.y]) - distance([b.door.x, b.door.y]))[0];
    const nearby = cells.slice(1).filter(p => distance(p) >= 2);
    const leaf = nearby.find(p => neighbors(p).filter(safe).length === 1);
    const doorway = b ? [b.door.x, b.door.y] : leaf || nearby.find(p => neighbors(p).filter(safe).length >= 3) || nearby[0];
    if (!doorway) throw new Error('No safe service entrance in ' + m.id);
    const [x, y] = doorway;
    const [rx, ry] = b ? [x, y + 1] : neighbors(doorway).find(safe);
    const back = { to: m.id, x: rx, y: ry, dir: ry < y ? 'up' : ry > y ? 'down' : rx < x ? 'left' : 'right' };
    const entry = { to: r.room, x: 6, y: 9, dir: 'up' };
    m.serviceDoor = { x, y, back, entry };
    if (b) {
      m.warps[key(x, y)] = entry;
      b.noDoor = false; b.sign = 'ui_scroll';
    } else {
      m.objs.push({ x, y, key: 'cave_door', name: r.shop, act: 'region_service_door', target: entry, scale: 1.05, block: false, light: '#ffc77f' });
    }
    const stops = m.mapSites ??= [];
    stops.push({ x, y, name: r.shop, icon: 'ui_scroll', kind: 'questShop' });
    if (!r.target) {
      const options = cells.slice(1).filter(([sx, sy]) => key(sx, sy) !== key(x, y) && key(sx, sy) !== key(rx, ry) && neighbors([sx, sy]).filter(safe).length >= 2);
      const [sx, sy] = options.find(p => distance(p) >= 8) || options.at(-1);
      // The cache is walkable; it never blocks a narrow or authored route.
      m.objs.push({ x: sx, y: sy, key: 'f_crate', name: 'Survey Cache', act: 'region_service_survey', block: false, scale: 1 });
      stops.push({ x: sx, y: sy, name: 'Survey Cache', icon: 'ui_scroll', kind: 'side' });
    }
    return m;
  }

  function buildRoom(r, parent, W) {
    const { K, makeMap, set, key, idx } = W;
    const theme = parent.theme || parent.buildings[0]?.theme || 'timber';
    const stone = !parent.outdoor || ['cave', 'ruins', 'rift', 'storm'].includes(parent.biome);
    const m = makeMap(r.room, 13, 11, { name: r.shop, outdoor: false, kind: 'interior', biome: parent.biome, theme });
    Object.assign(m, { region: 0, spawn: { x: 6, y: 9 }, shop: 'regionalArms', floorStyle: stone ? 'stone' : 'wood', biomeAt: () => m.biome, service: r.map });
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      set(m, x, y, x === 0 || x === 12 || y < 2 || y === 10 ? K.WALL : K.FLOOR);
      m.variant[idx(m, x, y)] = (x * 7 + y * 13) % 4;
    }
    set(m, 6, 10, K.FLOOR);
    m.warps[key(6, 10)] = parent.serviceDoor.back;
    m.routes = [{ x: 6, y: 10, name: 'Return to ' + parent.name }];
    for (const [x, y, sprite, block, counter] of [
      [2, 2, 'modern_shop_shelf', false], [10, 2, 'modern_shop_cabinet', false],
      [3, 5, 'f_counter', true, true], [4, 5, 'f_counter', true, true], [5, 5, 'f_counter', true, true],
      [9, 4, 'f_table', true], [10, 7, 'f_crate', true], [1, 7, 'f_barrel', true], [6, 7, 'f_rug', false],
    ]) m.objs.push({ x, y, key: sprite, block, counter, scale: 1 });
    m.npcs.push(
      { x: 4, y: 4, id: r.room + ':merchant', name: 'Arms Merchant', key: 'npc_blacksmith', shop: 'regionalArms', lines: [], wander: 0 },
      { x: 9, y: 6, id: r.room + ':quest', name: 'Regional Steward', key: 'npc_scholar', act: 'region_service_quest', lines: [], wander: 0 },
    );
    // The universe's Mission Board (js/missions.js), run by an NPC named for the universe's story.
    if (root.AVMissions && root.AVMissions.board(r.universe)) {
      m.npcs.push({ x: 8, y: 8, id: r.room + ':missions', name: root.AVMissions.theme(r.universe).captain, key: 'npc_captain', act: 'scenario_missions', universe: r.universe, lines: [], wander: 0 });
    }
    return m;
  }

  root.AVRegionServices = { records, rooms, stateKey, stock, rewardSummon, goal, decorate, buildRoom };
})(typeof window !== 'undefined' ? window : globalThis);
