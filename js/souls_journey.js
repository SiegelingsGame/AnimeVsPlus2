/* Souls exploration. All locations, route guards, foes and commissions are tile/data records for both engines.
 * Every Souls scenario in the scenario export is a scene: a map you are dropped into with all of its foes on the field.
 * Beat every foe there (the last one, the scene's boss, waits for the rest) and the road to the next scene opens. */
(function (root) {
  'use strict';
  const key = id => 'souls_' + id;
  const campaign = { start: key('cemetery'), name: 'Souls', universe: 'Souls', icon: 'lm_campfire',
    detail: 'Dark Souls III Scenarios · Lands Between Raids · Bloodborne' };

  // Match the Souls route in the imported Discord Tales catalog. Each place below is a terrain, a level and a shop;
  // its scenes come from the scenario export (js/scenario_data.js) in the order js/scenario_quests.js gives.
  // A place with no scenario (Grand Archives) keeps the foes listed here as its one scene.
  // key, label, terrain, atlas row, battle biome, level, foes without a scenario, named shop, title, summon
  const scenarios = [
    ['cemetery', 'Cemetery of Ash', 'grave', 'wood', 'ruins', 2, ['Undead', 'Iudex Gundyr'], 'Ashkeeper’s Stores', 'Unkindled Ash', 'Ashen Estus Flask'],
    ['wall', 'High Wall of Lothric', 'wall', 'palace', 'ruins', 3, ['White Phantoms', 'Lothric Knight', 'Vordt Of The Boreal Valley'], 'High Wall Armory', 'Lothric', 'Phantom Knight'],
    ['settlement', 'Undead Settlement', 'village', 'wood', 'grove', 4, ['Curse Rotted Greatwood', 'Darkwraith'], 'Undead Settlement Market', 'Restless Undead', 'Offhand Buckler'],
    ['sacrifices', 'Road of Sacrifices & Cathedral', 'marsh', 'field', 'grove', 5, ['Crystal Sage', 'Abyss Watchers', 'Deacons Of The Deep'], 'Roadside Trader', 'Hollow One', 'Phantom Sorcerer'],
    ['catacombs', 'Catacombs of Carthus & Smouldering Lake', 'crypt', 'hell', 'volcanic', 6, ['High Lord Wolnir', 'Skeletons', 'Old Demon King'], 'Carthus Reliquary', 'Pyromancer', 'Ashen Estus Flask +10'],
    ['irithyll', 'Irithyll of the Boreal Valley', 'wall', 'sky', 'highlands', 7, ['Sulyvahns Beast', 'Pontiff Knight', 'Fire Witch', 'Pontiff Sulyvahn'], 'Boreal Provisioner', 'Irythyll', 'Phantom Cleric'],
    ['dungeon', 'Irithyll Dungeon & Profaned Capital', 'crypt', 'menos', 'cave', 8, ['Undead', 'Skeletons', 'Unbreakable Patches', 'Darkwraith', 'Onion Knight', 'Yhorm The Giant'], 'Profaned Stores', 'Trained Garrison', 'Estus Flask +1'],
    ['anor', 'Anor Londo', 'hall', 'palace', 'ruins', 9, ['Undead', 'Skeletons', 'Black Knight', 'Aldrich Devourer Of Gods'], 'Silver Knight Armory', 'Cleric', 'Phantom Archer'],
    ['dancer', 'Lothric Castle · Dancer’s Chapel', 'hall', 'palace', 'ruins', 10, ['Red Phantoms', 'Dancer Of The Boreal Valley'], 'Chapel Stores', 'Knight', 'Offhand Weapon'],
    ['garden', 'Consumed King’s Garden & Untended Graves', 'grave', 'menos', 'rift', 11, ['Black Knight', 'Silver Knight', 'Oceiros The Consumed King', 'Undead', 'Champion Gundyr'], 'Untended Cache', 'Ashen Knight', 'Phantom Garrison'],
    ['archives', 'Lothric Castle & Grand Archives', 'hall', 'palace', 'ruins', 12, ['Dragonslayer Armour', 'Silver Knight', 'Lothric Twin Princes'], 'Archives Quartermaster', 'Trained Knight', 'Phantom Knight'],
    ['archdragon', 'Archdragon Peak', 'peak', 'sky', 'highlands', 13, ['Winged Knight', 'Ancient Wyvern', 'Nameless King'], 'Peak Waystation', 'Ashen Wanderer', 'Phantom Wanderer'],
    // The Kiln comes twice, in Dark Souls order: Gwyn's age first, then you return for the Soul of Cinder.
    ['kiln', 'Kiln of the First Flame', 'ash', 'hell', 'volcanic', 14, ['Lord Gwyn'], 'Sunlight Altar Stores', 'The First Flame', 'Estus Flask +7'],
    ['ariandel', 'Painted World of Ariandel', 'grave', 'sky', 'highlands', 15, ['Rekindled', 'Champion Gravetender & Wolf', 'Sister Friede', 'Ariandel and Friede', 'Black Flame Friede'], 'Painted Refuge', 'Rekindled', 'Phantom Berserker'],
    ['ringed', 'The Ringed City', 'ash', 'dunes', 'rift', 16, ['Ringed Knight', 'Demon Prince', 'Dark Eater Midir', 'Slave Knight Gael'], 'Ringed City Salvage', 'Dark Soul', 'Estus Flask +7'],
    ['cinder', 'Kiln of the First Flame', 'ash', 'hell', 'volcanic', 17, ['Soul Of Cinder'], 'Last Flame Forge', 'Soul Of Cinder', 'Estus Flask +7'],
  ];

  // Authored raid set, separate from the story route. The final boss of each raid stays for rematches.
  // The nested atlas controls entrance requirements and return destinations.
  const raids = [
    ['stormveil', 'Limgrave & Stormveil Castle', 'wall', 'field', 'highlands', 17, ['Mounted Tarnished', 'Margit, The Fell Omen', 'Godrick the Grafted'], 'Stormveil Supply', 'Wanderer', 'Phantom Wanderer'],
    ['raya', 'Raya Lucaria Academy', 'marsh', 'palace', 'rift', 18, ['Glintstone Tarnished', 'Rennala, Queen of the Full Moon'], 'Academy Requisitions', 'Ashen Sorcerer', 'Phantom Sorcerer'],
    ['caelid', 'Caelid · Redmane Festival', 'ash', 'hell', 'volcanic', 19, ['Tarnished Archer', 'Starscourge Radahn'], 'Redmane Camp', 'Great Bowman', 'Phantom Archer'],
    ['leyndell', 'Leyndell, Royal Capital', 'hall', 'palace', 'ruins', 20, ['Tarnished Perfumer', 'Morgott, The Omen King'], 'Capital Provisioner', 'Ashen Garrison', 'Phantom Garrison'],
    ['volcano', 'Volcano Manor', 'crypt', 'hell', 'volcanic', 20, ['Bloody Finger Tarnished', 'Praetor Rykard, Lord of Blasphemy'], 'Manor Trader', 'Ashen Pyromancer', 'Ashen Estus Flask +10'],
    ['mountains', 'Mountaintops of the Giants', 'peak', 'sky', 'highlands', 21, ['Fire Giant'], 'Snowfield Outpost', 'Berserker', 'Phantom Berserker'],
    ['farum', 'Crumbling Farum Azula', 'peak', 'menos', 'storm', 22, ['Malekith, The Black Blade', 'Dragon Lord Placidusax'], 'Crumbling Reliquary', 'Trained Wanderer', 'Offhand Weapon'],
    ['haligtree', 'Miquella’s Haligtree', 'marsh', 'field', 'grove', 22, ['Malenia, Blade of Miquella', 'Malenia, Goddess of Rot'], 'Haligtree Armory', 'Trained Cleric', 'Phantom Cleric'],
    ['mohgwyn', 'Mohgwyn Palace', 'crypt', 'hell', 'rift', 21, ['Bloody Finger Tarnished', 'Mohg, Lord of Blood'], 'Dynasty Supply Vault', 'Thief', 'Estus Flask +1'],
    ['erdtree', 'Erdtree · Ashen Capital', 'ash', 'dunes', 'ruins', 23, ['Godfrey, First Elden Lord', 'Hoarah Loux', 'Radagon of The Golden Order', 'The Greater Will'], 'Ashen Capital Cache', 'Lord Of Cinder', 'Estus Flask +7'],
    ['shadowkeep', 'Shadow Keep', 'wall', 'menos', 'ruins', 23, ['Messmer, The Impaler', 'Base Serpent Messmer'], 'Shadow Keep Vault', 'Ashen Thief', 'Offhand Buckler'],
    ['enir', 'Enir-Ilim', 'hall', 'sky', 'rift', 24, ['Radahn, Consort of Miquella'], 'Divine Gate Stores', 'Cinder', 'Estus Flask +7'],
  ];

  // Common navigable spine; each terrain silhouette places the arena, flanks and hazards differently.
  // Background paint never crosses the spine or overlaps the fight/door stations.
  const layouts = {
    grave: { fill: [['GROUND', 3, 3, 25, 25]], props: [['o_rubble',4,7],['o_pillar',6,12],['o_pillar',22,11],['lm_haunted',23,15],['hueco_tree',4,18],['hueco_tree',24,9]] },
    wall: { fill: [['FLOOR', 3, 3, 25, 25], ['WALL', 4, 4, 7, 5], ['WALL', 20, 10, 24, 10], ['WALL', 4, 16, 8, 16]], props: [['o_pillar',6,8],['t_torch',20,7],['o_rubble',23,13],['o_pillar',21,18]] },
    village: { fill: [['GROUND', 3, 4, 25, 25], ['ROAD', 4, 11, 24, 12]], props: [['lm_house',5,8],['lm_camp',24,12],['f_barrel',8,8],['hueco_tree',5,18],['f_crate',23,17]] },
    marsh: { fill: [['WATER', 2, 2, 26, 26], ['GROUND', 5, 4, 23, 16], ['BRIDGE', 9, 15, 19, 22], ['GROUND', 4, 20, 24, 25]], props: [['hueco_tree',6,7],['hueco_tree',22,13],['t_bench',8,22],['o_pillar',21,6]] },
    crypt: { fill: [['FLOOR', 4, 4, 24, 25], ['WALL', 5, 8, 8, 16], ['WALL', 20, 8, 23, 16]], props: [['t_torch',9,11],['t_torch',19,12],['o_rubble',6,18],['f_crate',23,22]] },
    hall: { fill: [['FLOOR', 3, 4, 25, 25], ['WALL', 4, 9, 7, 18], ['WALL', 21, 9, 24, 18]], props: [['o_pillar',9,8],['o_pillar',19,8],['o_pillar',9,16],['o_pillar',19,16],['t_torch',21,22],['t_torch',7,22]] },
    peak: { fill: [['CLIFF', 2, 2, 26, 26], ['GROUND', 4, 19, 24, 25], ['GROUND', 9, 5, 19, 21], ['PLAZA', 5, 3, 23, 8]], props: [['o_rubble',7,7],['o_pillar',21,6],['t_torch',10,13],['o_rubble',23,22]] },
    ash: { fill: [['GROUND', 3, 3, 25, 25], ['CLIFF', 4, 8, 7, 17], ['CLIFF', 21, 8, 24, 17]], props: [['o_rubble',9,8],['o_pillar',23,6],['o_rubble',8,18],['t_torch',19,17],['f_crate',24,22]] },
  };
  // Foe stations on the shared spine of every 29x28 scene, nearest the bonfire first. They sit off the middle
  // columns, so a fought or unfought foe never closes the road; the scene's boss stands at the top of the plaza.
  const stations = [[12,20],[17,20],[12,17],[17,17],[12,14],[17,14],[12,11],[17,11],[11,8],[18,8],[11,5]];
  const bossStation = [15,7];
  // The Yharnam scenes reuse the Night of the Hunt map: foes through the Ward, the boss below the Moonlit Garden.
  const huntStations = [[18,23],[14,21],[24,21],[13,17],[23,17],[10,13],[28,13],[19,11]];
  const huntBoss = [19,6];
  // Rank-and-file foes. Every other foe in a scene counts as a boss (bigger sprite, more health).
  const minion = /^(Undead|Skeletons|Red Phantoms|White Phantoms|Darkwraith|Hollow [A-Za-z]+|(Lothric|Black|Silver|Winged|Pontiff|Ringed) Knight|Fire Witch|Sulyvahns Beast|(Insight |Ranged |Mad |Old )?Hunter|Priest|[A-Za-z ]*Tarnished)$/;
  const raidBoss = n => !minion.test(n);
  const cards = () => root.AVVS?.cards || [];
  // Every Souls card has its own sprite (cd_<card>, baked from sprite builder parts in js/lpc_named_data.js); the
  // stand-ins below are only for a foe with no card. The Greater Will fights as the Elden Beast, a star dragon.
  const sprite = (n, boss) => {
    if (n === 'The Greater Will') return 'en_Star Eater';
    if (cards().some(c => c.n === n && c.u === 'Souls')) return 'cd_' + n;
    if (/Wyvern|Midir|Placidusax/.test(n)) return 'en_Wyrmling';
    if (/Giant|Yhorm|Vordt|Wolnir/.test(n)) return 'en_Bone Colossus';
    if (/Beast|Gravetender/.test(n)) return 'en_Frost Wolf';
    if (/Phantoms|Wraith/i.test(n)) return 'en_Chrono Wraith';
    if (/Undead|Skeletons|Darkwraith/.test(n)) return 'en_Shade Stalker';
    if (/Knight|Gundyr|Armour|Gael|Cinder/.test(n)) return 'en_Grave Knight';
    const cls = cards().find(c => c.n === n && c.u === 'Souls')?.c || 'FIGHTER';
    return boss && cls === 'MONSTROSITY' ? 'en_Bone Colossus' : 'cls_' + cls;
  };

  // The scenario export's Souls scenarios, by area (js/scenario_quests.js). Without that data each place is one scene.
  const Q = root.AVScenarioQuests, quests = Q?.universes?.Souls;
  const exported = new Map((root.AVScenarioData?.universes?.Souls || []).map(m => [m.id, m]));
  const sceneRows = id => (Q?.at(key(id)) || []).map(q => {
    const m = exported.get(q.id);
    return m && { mission: q.id, title: quests.titles?.[q.id] || m.title, foes: m.enemies.slice(), voice: q.voice, line: q.line };
  }).filter(Boolean);
  const sceneId = (id, n) => n > 1 ? `${id}_${n}` : id;

  const areas = {}, services = {}, scenes = [];
  const link = (x, y, label, dest, requires, icon = 'lm_gate') => [x, y, label, key(dest), icon, icon, requires];
  /** The road out of a scene opens once every foe on it is down. */
  const cleared = a => a.fights.length ? { count: a.fights.length, of: a.fights.map(f => f.key),
    hint: `Defeat every foe in ${a.name} to open this road ({left} left).` } : null;
  /** Foes of one scene on its stations. The last foe is the scene's boss and waits until the others are beaten. */
  function sceneFights(list, level, at, bossAt, rematch) {
    const last = list.length - 1;
    return list.map((card, i) => {
      const final = i === last, boss = final || raidBoss(card);
      const [x, y] = final ? bossAt : at[i];
      // The bot's Greater Will card supplies the Elden Beast move kit.
      return { key: final ? 'boss' : 'foe' + (i + 1), card, x, y, level, boss, sprite: sprite(card, boss),
        ...(card === 'The Greater Will' ? { name: 'Elden Beast', title: 'Elden Beast' } : {}),
        ...(final && last ? { requires: list.slice(0, last).map((_, j) => 'foe' + (j + 1)) } : {}),
        ...(final && rematch ? { rematch: true } : {}) };
    });
  }
  const scenario = (s, plays, i) => s.mission ? { mission: s.mission, place: plays.place, scene: i + 1,
    ...(s.line ? { intro: { voice: s.voice, line: s.line } } : {}) } : { place: plays.place, scene: i + 1 };
  /** One place: its scenes in order, chained by local roads. Returns the scene areas. */
  function create(row, kind) {
    const [id,name,layout,look,biome,level,foes,shop,title,summon] = row;
    const raid = kind === 'Raid', terrain = layouts[layout];
    const rows = sceneRows(id), plays = rows.length ? rows : [{ title: name, foes }];
    plays.place = id;
    // Raids keep their Tarnished escort on the field beside the Remembrance's own foes.
    const escorts = raid ? foes.filter(n => !raidBoss(n)) : [];
    const made = plays.map((s, i) => {
      const sid = sceneId(id, i + 1), k = key(sid);
      const list = [...escorts.filter(n => !s.foes.includes(n)), ...s.foes];
      const cast = list.length > stations.length + 1 ? [...list.slice(0, stations.length), list.at(-1)] : list;
      const fights = sceneFights(cast, level, stations, bossStation, raid);
      const a = areas[k] = {
        sid, name: s.title, size:[29,28], spawn:[14,23], look, biome, base:'VOID', soulKind:kind, retryHere:true,
        outdoor:!['crypt','hall'].includes(layout), ...(['crypt','hall'].includes(layout) ? {roomFloor:'stone'} : {}),
        floor:[...terrain.fill, ['ROAD',9,20,19,24], ['ROAD',9,5,19,20], ['PLAZA',10,4,22,8],
          ['FLOOR',5,22,23,24], ['FLOOR',5,5,7,7]],
        scenery:terrain.props, links:[], fights, bonfire:[11,23],
        labels:[[13,24,raid?'Site of Grace':kind === 'Hub'?'Firelink Shrine':'Bonfire'],[15,4,raid?'Raid Arena':s.title]],
        guide:[16,23,raid?'Grace Keeper':'Firelink Wayfarer','npc_scholar',fights.length ? (raid
          ? 'Every foe in this arena must fall. The last one can be challenged again. The waygate returns to the regional map.'
          : 'Rest at the bonfire. Every foe in this place must fall before the road ahead opens.')
          : 'Rest at the bonfire. The road ahead is open.'],
        ...scenario(s, plays, i),
      };
      if (i && raid) a.links.push(link(23,23,'Back to ' + plays[i-1].title, sceneId(id, i), null, 'lm_portal'));
      else if (i) a.links.push(link(6,23,'Back to ' + plays[i-1].title, sceneId(id, i)));
      services[k] = [shop, !fights.length ? 'Read the Firelink Dispatch' : (raid ? 'Clear the Raid: ' : 'Clear the Scenario: ') + s.title,
        title, summon, fights.length ? 'boss' : undefined];
      scenes.push({ key: k, place: id, n: i + 1, mission: s.mission || null, title: s.title });
      return a;
    });
    made.forEach((a, i) => { if (made[i+1]) a.links.push(link(21,5,'Continue to ' + made[i+1].name, made[i+1].sid, cleared(a))); });
    if (id === 'cemetery' || id === 'shrine') made[0].portal = [9,22];
    return made;
  }
  const shrine = ['shrine','Firelink Shrine','hall','palace','ruins',2,[],'Shrine Handmaid','Ashen One','Estus Flask'];
  const story = [scenarios[0],shrine,...scenarios.slice(1)];
  const placed = story.map(row => create(row, row === shrine ? 'Hub' : 'Scenario'));
  placed.forEach((made, i) => {
    const before = placed[i-1]?.at(-1), after = placed[i+1]?.[0];
    if (before) made[0].links.unshift(link(6,23,'Return to ' + before.name, before.sid));
    if (after) made.at(-1).links.push(link(21,5,'Continue to ' + after.name, after.sid, cleared(made.at(-1))));
  });
  // Firelink and the final DLC bonfire are safe exits, not shortcuts that bypass gates.
  const X = root.AVSoulsExpeditions;
  areas[key('shrine')].guide[4] = 'The Hunt leads to Yharnam. Follow the High Wall route to the First Flame, then return to the Kiln after the Ringed City; defeating the Soul of Cinder opens the Lands Between.';
  areas[key('shrine')].links.push(
    link(6,6,'Lands Between · First Step','lands',X.gate('cinder'),'lm_portal'),
    link(23,23,'Bloodborne · Hunter’s Dream','yharnam',null,'lm_haunted'));
  areas[key('kiln')].links.push(link(23,23,'Return to Firelink Shrine','shrine',X.gate('kiln'),'lm_campfire'));
  areas[key('ringed')].links.push(link(23,23,'Return to Firelink Shrine','shrine',X.gate('ringed'),'lm_campfire'));
  areas[key('cinder')].links.push(link(23,23,'Return to Firelink Shrine','shrine',X.gate('cinder'),'lm_campfire'));

  for (const [id,[x,y,card,level]] of Object.entries(X.ambushes)) {
    const phantom = card === 'Red Phantoms';
    areas[key(id)].ambushes = [{ key:'road-ambush', x,y,card,level, sprite:sprite(card,false),
      title: phantom ? 'Red Phantom Invasion' : 'Hollow Ambush · ' + card,
      warning: phantom ? 'A red phantom crosses into your world.' : card + ' springs out from cover.' }];
  }

  const raidKeys = [];
  function attachAtlas(id, atlas, stations, back, commission) {
    areas[key(id)] = { ...atlas, sid: id, atlasParent: { key:key(id), x:atlas.spawn[0], y:atlas.spawn[1] }, links: [back], journeyLegend: ['👑 You', '◉ Raid entrance', '✚ Rest'] };
    services[key(id)] = commission;
    for (const [sub,x,y,rx,ry,name,requires,icon] of stations) {
      areas[key(id)].links.push(link(x,y,name,sub,requires,icon));
      // Each scene's way back goes to the entrance on the overworld, not back to Firelink or the previous raid.
      const raid = raids.find(r => r[0] === sub);
      for (const room of create(raid,'Raid')) {
        room.atlasParent = { key:key(id), x,y };
        room.links.unshift([...link(6,23,'Return to ' + atlas.name,id,null,'lm_portal'),[rx,ry]]);
        raidKeys.push(key(room.sid));
      }
    }
  }
  attachAtlas('lands',X.lands,X.stations,link(29,42,'Return to Firelink Shrine','shrine',null,'lm_campfire'),
    ['Limgrave Provisioner','Survey the First Step','Ashen Archer','Estus Flask']);
  const landsRaids = raidKeys.splice(0);
  attachAtlas('shadow',X.shadow,X.shadowStations,link(22,24,'Return to Mohgwyn Palace','mohgwyn',null,'lm_portal'),
    ['Gravesite Supply','Survey Gravesite Plain','Trained Sorcerer','Ashen Estus Flask']);
  const mohg = Object.values(areas).filter(a => a.place === 'mohgwyn').at(-1);
  mohg.links.push(link(21,5,'Touch the Withered Arm · Realm of Shadow','shadow',
    X.group(2,[X.gate('mohgwyn'),X.gate('caelid')],'Defeat both Mohg and Starscourge Radahn to enter the Realm of Shadow.'),'lm_portal'));

  // Yharnam: one Night of the Hunt map per Bloodborne scenario, from Central Yharnam to the Hunter's Nightmare.
  const hunts = sceneRows('yharnam'), huntKeys = [];
  const firelink = () => link(23,28,'Return to Firelink Shrine','shrine',null,'lm_campfire');
  if (!hunts.length) {
    areas[key('yharnam')] = { ...X.hunt, sid:'yharnam', links:[firelink()] };
    services[key('yharnam')] = ['Dream Bath Messengers','End the Night of the Hunt',"Hunter's Dream",'Phantom Wanderer','moon'];
    huntKeys.push(key('yharnam'));
  }
  hunts.place = 'yharnam';
  hunts.forEach((s, i) => {
    const sid = sceneId('yharnam', i + 1), k = key(sid), level = 11 + Math.round(i * 4 / Math.max(1, hunts.length - 1));
    const cast = s.foes.length > huntStations.length + 1 ? [...s.foes.slice(0, huntStations.length), s.foes.at(-1)] : s.foes;
    // One Yharnam layout, renamed for each scene so the HUD and map labels name the scenario, not the old districts.
    const a = areas[k] = { ...X.hunt, sid, name: s.title, districts: X.hunt.districts.map(([, ...d]) => [s.title, ...d]),
      labels: [[19,24,s.title]], links: [firelink()], fights: sceneFights(cast, level, huntStations, huntBoss),
      guide: [...X.hunt.guide.slice(0, 4), 'Every beast and hunter here must fall before the night moves on. The lamp brings you back to Firelink.'],
      ...scenario(s, hunts, i) };
    if (i) a.links.push(link(8,28,'Back to ' + hunts[i-1].title, sceneId('yharnam', i), null, 'lm_haunted'));
    services[k] = ['Dream Bath Messengers','Hunt: ' + s.title,"Hunter's Dream",'Phantom Wanderer','boss'];
    scenes.push({ key: k, place: 'yharnam', n: i + 1, mission: s.mission, title: s.title });
    huntKeys.push(k);
  });
  huntKeys.forEach((k, i) => { if (huntKeys[i+1]) areas[k].links.push(link(23,5,'Continue to ' + areas[huntKeys[i+1]].name, areas[huntKeys[i+1]].sid, cleared(areas[k]), 'lm_haunted')); });

  /** Saves from before the scenes: a place whose old final fight was won counts every scene there as cleared.
   *  `gone` is S.ws.gone, `uid(areaKey, fightKey)` its key. Returns the scene keys it cleared. */
  const legacy = [
    ...[...story, ...raids].filter(r => r[6].length && r[0] !== 'cinder').map(r => [r[0], 'fight' + r[6].length]),
    ['yharnam','moon'],
  ];
  // Before the scenes the Kiln was one place whose only fight was the Soul of Cinder: that win clears both visits.
  const legacyPlaces = { kiln: ['kiln', 'cinder'] };
  function migrate(gone, uid) {
    const out = [];
    for (const [place, fight] of legacy) {
      if (!gone[uid(key(place), fight)]) continue;
      for (const s of scenes.filter(s => (legacyPlaces[place] || [place]).includes(s.place))) {
        for (const f of areas[s.key].fights) gone[uid(s.key, f.key)] = true;
        out.push(s.key);
      }
    }
    return out;
  }
  root.AVSoulsJourney = { campaign, areas, scenario: k => scenes.find(s => s.key === k) || null, scenes,
    keys:[...placed.flat().map(a=>key(a.sid)),key('lands'),...landsRaids,key('shadow'),...raidKeys,...huntKeys],
    scenarios, raids, services, migrate };
})(typeof window !== 'undefined' ? window : globalThis);
