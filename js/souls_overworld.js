/* Nested Souls expeditions. Original tile layouts inspired by the games, not traced map art.
 * Gate stations and arrivals share coordinates so expeditions return to the right district. */
(function (root) {
  'use strict';
  const key = id => 'souls_' + id;
  // A gate opens once a scene's boss falls. Scene 1 is the place's own map; scene 2 and on are `place_2`, `place_3`…
  const gate = (area, scene = 1) => ({ area: key(scene > 1 ? `${area}_${scene}` : area), key: 'boss' });
  const group = (count, of, hint) => ({ count, of, hint });
  // id, entrance x/y, return x/y, name, gate, map sprite.
  const stations = [
    ['stormveil',20,32,20,33,'Stormveil Castle',null,'lm_castle'],
    ['raya',16,24,16,25,'Raya Lucaria Academy',null,'lm_tower'],
    ['caelid',42,38,41,38,'Redmane Festival',null,'lm_keep'],
    ['volcano',11,15,12,15,'Volcano Manor',null,'lm_haunted'],
    ['leyndell',34,17,34,18,'Leyndell, Royal Capital',
      group(2,[gate('stormveil'),gate('raya'),gate('caelid'),gate('volcano')],
        'Bring any two Great Runes: Godrick, Rennala, Radahn or Rykard.'),'lm_castle'],
    ['mountains',53,11,53,12,'Forge of the Giants',gate('leyndell'),'lm_campfire'],
    ['haligtree',54,5,53,5,'Miquella’s Haligtree',gate('leyndell'),'hueco_tree'],
    ['mohgwyn',48,9,48,10,'Waygate to Mohgwyn Palace',gate('leyndell'),'lm_portal'],
    ['farum',56,16,55,16,'Cross to Farum Azula',gate('mountains'),'lm_portal'],
    ['erdtree',36,14,36,15,'The Erdtree · Ashen Capital',gate('farum',2),'lm_gate'],
  ];
  const shadowStations = [
    ['shadowkeep',17,10,17,11,'Shadow Keep',null,'lm_keep'],
    ['enir',9,8,9,9,'Enir-Ilim',gate('shadowkeep',2),'lm_tower'],
  ];
  // Public regional guide: Limgrave/Stormveil, Liurnia's lake and Caelid to the east.
  // Altus and the capital lead into the snowfields; Farum and Mohgwyn are off-map warps.
  const lands = {
    name:'Lands Between',size:[63,48],spawn:[26,40],look:'field',waterLook:'sea',waterBiome:'coast',
    biome:'meadow',base:'WATER',soulKind:'Elden Ring',retryHere:true,checkpointName:'First Step · Site of Grace',
    bonfire:[24,40],
    floor:[
      ['GROUND',12,29,31,43], ['GROUND',15,42,32,45], ['GROUND',10,32,16,39], // Limgrave peninsula
      ['GROUND',31,33,45,43], ['GROUND',41,31,48,39], ['GROUND',37,40,44,44], // Caelid
      ['GROUND',8,20,28,32], ['GROUND',7,23,11,29], ['GROUND',11,18,26,22], // Liurnia coast
      ['WATER',13,22,21,27], ['WATER',11,25,18,28], ['GROUND',15,24,17,26], // academy island
      ['GROUND',10,13,22,19], ['GROUND',16,11,34,21], ['GROUND',22,20,32,24], // Gelmir and Altus
      ['GROUND',30,12,39,21], ['GROUND',32,11,38,13], // capital shelf
      ['CLIFF',18,11,26,12], ['CLIFF',29,13,32,15], ['CLIFF',33,9,39,11],
      ['GROUND',44,5,54,16], ['GROUND',49,9,57,17], ['GROUND',51,4,56,7], // northern snowfields
      ['CLIFF',45,6,46,13], ['CLIFF',55,8,57,10],
      ['ROAD',15,36,41,38], ['ROAD',39,36,44,38], ['ROAD',24,36,29,40],
      ['ROAD',19,30,20,36], ['ROAD',22,19,23,31], ['ROAD',18,26,23,27], ['BRIDGE',17,25,21,26],
      ['ROAD',12,16,27,18], ['ROAD',22,17,35,18], ['ROAD',33,15,37,18],
      ['BRIDGE',38,15,49,16], ['ROAD',49,10,51,16], ['ROAD',47,9,50,11],
      ['ROAD',51,6,53,12], ['ROAD',52,15,55,16],
      ['PLAZA',24,39,28,41], ['PLAZA',32,15,35,17], ['PLAZA',36,14,38,16],
    ],
    districts:[
      ['Liurnia of the Lakes','wood','grove',7,20,28,31], ['Mt. Gelmir','hell','volcanic',9,12,18,19],
      ['Altus Plateau','dunes','highlands',18,11,32,23], ['Leyndell','palace','ruins',32,11,39,21],
      ['Caelid','hell','volcanic',32,31,49,44], ['Mountaintops','sky','highlands',44,4,57,18],
    ],
    atlasColors:{ land:'#a2ad78', sea:'#2c4958', 'Liurnia of the Lakes':'#77938e', 'Mt. Gelmir':'#966e59',
      'Altus Plateau':'#c9ac70','Leyndell':'#bda382','Caelid':'#b36d52','Mountaintops':'#d8d9c8' },
    labels:[[22,43,'Limgrave'],[15,34,'Stormveil'],[13,21,'Liurnia'],[11,12,'Mt. Gelmir'],[25,13,'Altus'],[36,12,'Leyndell'],
      [42,35,'Caelid'],[52,14,'Mountaintops'],[51,4,'Snowfield']],
    scenery:[['hueco_tree',17,40],['hueco_tree',21,41],['hueco_tree',28,43],['hueco_tree',10,26],['hueco_tree',24,23],
      ['o_rubble',43,36],['o_pillar',44,39],['t_lamp',28,15],['o_rubble',54,14],['hueco_tree',51,7],['t_torch',14,14]],
    guide:[28,40,'Wayfarer','npc_scholar','Stormveil is northwest. Liurnia lies beyond the lake road, and Caelid is east. Earn two Great Runes to enter Leyndell.'],
    fights:[],
  };
  const shadow = {
    name:'Realm of Shadow',size:[32,28],spawn:[19,23],look:'menos',waterLook:'sea',biome:'rift',base:'WATER',
    soulKind:'Elden Ring',retryHere:true,checkpointName:'Gravesite Plain · Site of Grace',bonfire:[17,23],
    floor:[['GROUND',6,18,24,25],['GROUND',13,11,26,22],['FLOOR',12,6,22,13],['GROUND',6,5,12,11],
      ['CLIFF',8,12,12,16],['ROAD',16,8,18,23],['BRIDGE',10,8,16,9],['PLAZA',16,21,21,24]],
    districts:[['Gravesite Plain','field','meadow',6,18,24,25],['Scadu Altus','dunes','highlands',13,12,26,19]],
    atlasColors:{land:'#897d69',sea:'#3a4248','Gravesite Plain':'#939078','Scadu Altus':'#b5a178'},
    labels:[[19,25,'Gravesite Plain'],[23,13,'Scadu Altus'],[19,6,'Shadow Keep'],[8,6,'Enir-Ilim']],
    scenery:[['hueco_tree',13,21],['hueco_tree',23,20],['o_rubble',23,14],['t_torch',15,10],['o_pillar',13,8]],
    guide:[21,23,'Grace Keeper','npc_scholar','Follow Scadu Altus to Shadow Keep. Clear Shadow Keep through Messmer to open the road to Enir-Ilim.'],
    fights:[],
  };

  const hunt = {
    name:'Yharnam · Night of the Hunt',size:[39,33],spawn:[19,28],look:'city',biome:'ruins',base:'VOID',
    soulKind:'Bloodborne',retryHere:true,checkpointName:'Hunter’s Dream · Lamp',bonfire:[16,28],
    floor:[['GROUND',5,23,33,30],['ROAD',15,10,24,27],['PLAZA',9,17,28,25],['FLOOR',7,12,16,17],
      ['ROAD',7,8,12,15],['FLOOR',24,10,32,17],['FLOOR',12,4,27,12],['PLAZA',15,4,24,8],
      ['WALL',9,20,12,21],['WALL',25,22,28,24],['BRIDGE',13,13,16,15],['BRIDGE',23,11,27,12]],
    districts:[['Hunter’s Dream','sky','grove',5,26,33,30],['Cathedral Ward','palace','ruins',8,12,27,20],
      ['Nightmare of Mensis','menos','rift',12,4,27,11]],
    labels:[[20,30,'Hunter’s Dream'],[19,24,'Central Yharnam'],[9,11,'Great Bridge'],[15,16,'Cathedral Ward'],
      [30,10,'Byrgenwerth'],[17,10,'Nightmare of Mensis'],[17,4,'Moonlit Garden']],
    scenery:[['lm_haunted',11,25],['t_lamp',14,23],['t_lamp',25,20],['o_pillar',11,16],['o_rubble',28,15],
      ['t_torch',15,8],['t_torch',25,8],['hueco_tree',27,28],['t_bench',13,27]],
    guide:[21,28,'Dream Attendant','npc_scholar','Gascoigne guards the way into the Ward. The Cleric Beast on the bridge is optional. Follow the hunt into the Nightmare, then return when the moon falls.'],
    // The bridge fight is optional; the main hunt is locally gated through the garden finale.
    fights:[
      { key:'cleric',card:'Cleric Beast',x:10,y:13,level:11,boss:true,sprite:'en_Bone Colossus' },
      { key:'gascoigne',card:'Father Gascoigne',x:18,y:23,level:11,boss:true,sprite:'cls_FIGHTER' },
      { key:'amelia',card:'Vicar Amelia',x:13,y:17,level:12,boss:true,sprite:'en_Frost Wolf',requires:'gascoigne' },
      { key:'shadow',card:'Shadow of Yharnam',x:23,y:17,level:12,boss:true,sprite:'en_Shade Stalker',requires:'amelia' },
      { key:'rom',card:'Rom The Vaccous Spider',x:28,y:13,level:13,boss:true,sprite:'en_Bone Colossus',requires:'shadow' },
      { key:'nurse',card:"Mergo's Wet Nurse",x:19,y:11,level:13,boss:true,sprite:'en_Chrono Wraith',requires:'rom' },
      { key:'gehrman',card:'Gehrman, The First Hunter',x:19,y:6,level:14,boss:true,sprite:'en_Grave Knight',requires:'nurse' },
      { key:'moon',card:'Moon Presence',x:23,y:5,level:15,boss:true,sprite:'en_Star Eater',requires:'gehrman' },
    ],
  };

  const ambushes = {
    cemetery:[19,18,'Hollow Wanderer',2], wall:[10,16,'Hollow Knight',3], settlement:[6,13,'Hollow Thief',4],
    sacrifices:[15,14,'Hollow Archer',5], catacombs:[10,13,'Hollow Pyromancer',6], irithyll:[18,12,'Red Phantoms',7],
    dungeon:[11,18,'Hollow Garrison',8], anor:[8,20,'Red Phantoms',9], dancer:[18,14,'Hollow Berserker',10],
    garden:[8,14,'Hollow Sorcerer',11], archives:[12,13,'Hollow Greatbow',12], archdragon:[10,16,'Red Phantoms',13],
    ariandel:[19,13,'Hollow Cleric',15], ringed:[10,14,'Red Phantoms',16],
  };

  root.AVSoulsExpeditions = { lands, shadow, hunt, stations, shadowStations, gate, group, ambushes };
})(typeof window !== 'undefined' ? window : globalThis);
