/* Souls exploration. All locations, route guards, foes and commissions are tile/data records for both engines. */
(function (root) {
  'use strict';
  const key = id => 'souls_' + id;
  const campaign = { start: key('cemetery'), name: 'Souls', universe: 'Souls', icon: 'lm_campfire',
    detail: 'Dark Souls III Scenarios · Lands Between Raids · Bloodborne' };

  // Match the Souls route in the imported Discord Tales catalog. The scenario export's Souls scenarios are
  // played as quests in these areas: js/scenario_quests.js places each giver (Dark Souls III, Bloodborne, Elden Ring).
  // key, label, terrain, atlas row, battle biome, level, ordered foes, named shop, title, summon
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
    ['kiln', 'Kiln of the First Flame', 'ash', 'hell', 'volcanic', 14, ['Soul Of Cinder'], 'Last Flame Forge', 'Soul Of Cinder', 'Estus Flask +7'],
    ['ariandel', 'Painted World of Ariandel', 'grave', 'sky', 'highlands', 15, ['Rekindled', 'Champion Gravetender & Wolf', 'Sister Friede', 'Ariandel and Friede', 'Black Flame Friede'], 'Painted Refuge', 'Rekindled', 'Phantom Berserker'],
    ['ringed', 'The Ringed City', 'ash', 'dunes', 'rift', 16, ['Ringed Knight', 'Demon Prince', 'Dark Eater Midir', 'Slave Knight Gael'], 'Ringed City Salvage', 'Dark Soul', 'Estus Flask +7'],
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
  const stations = [[12,20],[17,18],[12,15],[17,13],[13,10],[15,7]];
  const bossCards = new Set(['Iudex Gundyr','Vordt Of The Boreal Valley','Curse Rotted Greatwood','Crystal Sage','Abyss Watchers',
    'Deacons Of The Deep','High Lord Wolnir','Old Demon King','Pontiff Sulyvahn','Yhorm The Giant','Aldrich Devourer Of Gods',
    'Dancer Of The Boreal Valley','Oceiros The Consumed King','Champion Gundyr','Dragonslayer Armour','Lothric Twin Princes',
    'Ancient Wyvern','Nameless King','Soul Of Cinder','Champion Gravetender & Wolf','Sister Friede','Ariandel and Friede',
    'Black Flame Friede','Demon Prince','Dark Eater Midir','Slave Knight Gael']);
  const raidBoss = n => !['Mounted Tarnished','Glintstone Tarnished','Tarnished Archer','Tarnished Perfumer','Bloody Finger Tarnished'].includes(n);
  const cards = () => root.AVVS?.cards || [];
  const sprite = (n, boss) => {
    if (n === 'The Greater Will') return 'en_Star Eater';
    if (/Wyvern|Midir|Placidusax/.test(n)) return 'en_Wyrmling';
    if (/Giant|Yhorm|Vordt|Wolnir/.test(n)) return 'en_Bone Colossus';
    if (/Beast|Gravetender/.test(n)) return 'en_Frost Wolf';
    if (/Phantoms|Wraith/i.test(n)) return 'en_Chrono Wraith';
    if (/Undead|Skeletons|Darkwraith/.test(n)) return 'en_Shade Stalker';
    if (/Knight|Gundyr|Armour|Gael|Cinder/.test(n)) return 'en_Grave Knight';
    const cls = cards().find(c => c.n === n && c.u === 'Souls')?.c || 'FIGHTER';
    return boss && cls === 'MONSTROSITY' ? 'en_Bone Colossus' : 'cls_' + cls;
  };

  const areas = {}, services = {};
  const link = (x, y, label, dest, requires, icon = 'lm_gate') => [x, y, label, key(dest), icon, icon, requires];
  function create(row, kind, back, forward) {
    const [id,name,layout,look,biome,level,foes,shop,title,summon] = row;
    const k = key(id), raid = kind === 'Raid';
    const terrain = layouts[layout], last = foes.length - 1;
    const fights = foes.map((card,i) => {
      const boss = raid ? raidBoss(card) : bossCards.has(card);
      const [x,y] = i === last && foes.length < 6 ? stations[5] : stations[i];
      // The bot's Greater Will card supplies the Elden Beast move kit.
      return { key: 'fight' + (i+1), card, x, y, level, boss, sprite: sprite(card,boss),
        ...(card === 'The Greater Will' ? {name:'Elden Beast', title:'Elden Beast'} : {}),
        ...(i ? { requires: 'fight' + i } : {}), ...(raid && i === last ? { rematch:true } : {}) };
    });
    const links = [];
    if (back) links.push(link(6,23,'Return to ' + back[1],back[0]));
    if (forward) links.push(link(21,5,'Continue to ' + forward[1],forward[0],fights.at(-1)?.key));
    areas[k] = {
      name, size:[29,28], spawn:[14,23], look, biome, base:'VOID', soulKind:kind, retryHere:true,
      outdoor:!['crypt','hall'].includes(layout), ...(['crypt','hall'].includes(layout) ? {roomFloor:'stone'} : {}),
      floor:[...terrain.fill, ['ROAD',9,20,19,24], ['ROAD',9,5,19,20], ['PLAZA',10,4,22,8],
        ['FLOOR',5,22,23,24], ['FLOOR',5,5,7,7]],
      scenery:terrain.props, links, fights, bonfire:[11,23], labels:[[13,24,raid?'Site of Grace':kind === 'Hub'?'Firelink Shrine':'Bonfire'],[15,4,raid?'Raid Arena':name]],
      guide:[16,23,raid?'Grace Keeper':'Firelink Wayfarer','npc_scholar',raid
        ? 'Clear the guardians in order. The last boss can be challenged again. The waygate returns to the regional map.'
        : 'Rest at the bonfire, then face the guardians in order. The next route opens with the last victory.'],
    };
    if (id === 'cemetery' || id === 'shrine') areas[k].portal = [9,22];
    services[k] = [shop, last < 0 ? 'Read the Firelink Dispatch' : (raid ? 'Clear the Raid: ' : 'Clear the Scenario: ') + name, title, summon, fights.at(-1)?.key];
    return areas[k];
  }
  const shrine = ['shrine','Firelink Shrine','hall','palace','ruins',2,[],'Shrine Handmaid','Ashen One','Estus Flask'];
  const story = [scenarios[0],shrine,...scenarios.slice(1)];
  story.forEach((row,i)=>create(row,row===shrine?'Hub':'Scenario',story[i-1],story[i+1]));
  // Firelink and the final DLC bonfire are safe exits, not shortcuts that bypass gates.
  const X = root.AVSoulsExpeditions;
  areas[key('shrine')].guide[4] = 'The Hunt leads to Yharnam. Follow the High Wall route to the First Flame; defeating the Soul of Cinder opens the Lands Between.';
  areas[key('shrine')].links.push(
    link(6,6,'Lands Between · First Step','lands',X.gate('kiln',1),'lm_portal'),
    link(23,23,'Bloodborne · Hunter’s Dream','yharnam',null,'lm_haunted'));
  areas[key('kiln')].links.push(link(23,23,'Return to Firelink Shrine','shrine','fight1','lm_campfire'));
  areas[key('ringed')].links.push(link(23,23,'Return to Firelink Shrine','shrine','fight4','lm_campfire'));

  for (const [id,[x,y,card,level]] of Object.entries(X.ambushes)) {
    const phantom = card === 'Red Phantoms';
    areas[key(id)].ambushes = [{ key:'road-ambush', x,y,card,level, sprite:sprite(card,false),
      title: phantom ? 'Red Phantom Invasion' : 'Hollow Ambush · ' + card,
      warning: phantom ? 'A red phantom crosses into your world.' : card + ' springs out from cover.' }];
  }

  function attachAtlas(id, atlas, stations, back, commission) {
    areas[key(id)] = { ...atlas, atlasParent: { key:key(id), x:atlas.spawn[0], y:atlas.spawn[1] }, links: [back], journeyLegend: ['👑 You', '◉ Raid entrance', '✚ Rest'] };
    services[key(id)] = commission;
    for (const [sub,x,y,rx,ry,name,requires,icon] of stations) {
      areas[key(id)].links.push(link(x,y,name,sub,requires,icon));
      // The route back goes to the entrance on the overworld, not back to Firelink or the previous raid.
      const raid = raids.find(r => r[0] === sub);
      const room = create(raid,'Raid',null,null);
      room.atlasParent = { key:key(id), x,y };
      room.links.push([...link(6,23,'Return to ' + atlas.name,id,null,'lm_portal'),[rx,ry]]);
    }
  }
  attachAtlas('lands',X.lands,X.stations,link(29,42,'Return to Firelink Shrine','shrine',null,'lm_campfire'),
    ['Limgrave Provisioner','Survey the First Step','Ashen Archer','Estus Flask']);
  attachAtlas('shadow',X.shadow,X.shadowStations,link(22,24,'Return to Mohgwyn Palace','mohgwyn',null,'lm_portal'),
    ['Gravesite Supply','Survey Gravesite Plain','Trained Sorcerer','Ashen Estus Flask']);
  areas[key('mohgwyn')].links.push(link(21,5,'Touch the Withered Arm · Realm of Shadow','shadow',
    X.group(2,[X.gate('mohgwyn',2),X.gate('caelid',2)],'Defeat both Mohg and Starscourge Radahn to enter the Realm of Shadow.'),'lm_portal'));

  areas[key('yharnam')] = { ...X.hunt, links:[link(23,28,'Return to Firelink Shrine','shrine',null,'lm_campfire')] };
  services[key('yharnam')] = ['Dream Bath Messengers','End the Night of the Hunt',"Hunter's Dream",'Phantom Wanderer','moon'];
  root.AVSoulsJourney = { campaign, areas, keys:[...story.map(r=>key(r[0])),key('lands'),...raids.map(r=>key(r[0])),key('shadow'),key('yharnam')], scenarios, raids, services };
})(typeof window !== 'undefined' ? window : globalThis);
