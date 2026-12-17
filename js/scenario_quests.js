/* Scenario quests: where each Mission Board scenario lives inside its universe's own maps.
 * A universe listed here turns its board into a quest log: its scenarios are grouped into story arcs, each one
 * waits with a quest giver in a named area, and a quest opens once the one before it in its arc is finished.
 * Pure data, no DOM: js/missions.js reads the arcs, js/anime_journeys.js places the givers when it builds an area.
 * Godot: export as a JSON Resource next to the scenario data; areas are journey area keys, `at` is a tile.
 *
 * Quest row: [scenario id, area key, giver, giver sprite, giver line, level, at?]
 * Rows without `at` take the area's next free quest spot from `spots` (the shared Souls room layout). */
(function (root) {
  'use strict';
  const souls = id => 'souls_' + id;
  const arcs = [
    { id: 'lothric', name: 'Age of Fire · Lothric', game: 'Dark Souls III',
      intro: 'The bells toll and the Lords of Cinder leave their thrones. Follow the road from the Cemetery of Ash to the Kiln.',
      quests: [
        ['s02b6e066', souls('cemetery'), 'Hollow Pilgrim', 'npc_oldman', 'The bell has tolled and the Unkindled climb out of their graves. Iudex Gundyr waits by the coiled sword to judge whether you are fit to link the fire.', 6],
        ['s043f897f', souls('wall'), 'Greirat the Thief', 'npc_dealer', 'They locked me in a cell on the High Wall, but I saw what came through the gate. Lothric’s knights still march, and Vordt of the Boreal Valley guards the way down.', 7],
        ['s043f898e', souls('settlement'), 'Yoel of Londor', 'npc_wizard', 'The settlement sends its unwanted down the well. Something rots beneath the tree they worship. Put it to rest and I will serve you, Lord of Hollows.', 8],
        ['s043f8999', souls('sacrifices'), 'Hawkwood the Deserter', 'npc_guard', 'I left the Undead Legion when the Abyss took Farron. The Watchers still fight in the keep, and the Crystal Sage hides on the road above it.', 9],
        ['s043f89c1', souls('sacrifices'), 'Patches', 'npc_shopkeeper', 'The cathedral is perfectly safe, friend, trust me. Only a few deacons praying over Archbishop McDonnell, and a Winged Knight or two on the roof.', 9],
        ['s043f89af', souls('catacombs'), 'Anri of Astora', 'npc_girl', 'Carthus sleeps under the sand. High Lord Wolnir still clutches the bones of the dead, and the skeletons rise again whenever you look away.', 10],
        ['s0262f6fd', souls('catacombs'), 'Great Swamp Cornyx', 'npc_oldman', 'Under the catacombs lies a lake of fire where the old Chaos of Izalith still smoulders. The Old Demon King keeps the last of that flame.', 10],
        ['s0262f744', souls('irithyll'), 'Sirris of the Sunless Realms', 'npc_barmaid', 'Irithyll sleeps under its frozen moon. Pontiff Sulyvahn rules from the cathedral, and his beasts guard the bridge into the city.', 11],
        ['s02b6e02f', souls('dungeon'), 'Siegward of Catarina', 'npc_blacksmith', 'My old friend Yhorm sits alone on a throne in the Profaned Capital. I promised him an end, and I mean to keep that promise.', 12],
        ['s02b6e0e0', souls('anor'), 'Ringfinger Leonhard', 'npc_detective', 'Aldrich has devoured the god Gwyndolin and sleeps in Anor Londo. The Silver Knights still guard their dead lord’s halls.', 13],
        ['s02b6e100', souls('dancer'), 'Emma, High Priestess', 'npc_oldwoman', 'The princes refuse their duty, so the castle must go on without them. When I am gone, the Dancer will wake, and the way to the Twin Princes will open.', 14],
        ['s02b6e13d', souls('garden'), 'Dark Fire Keeper', 'npc_librarian', 'Past the Consumed King lies a Firelink with no fire. Champion Gundyr waits in those untended graves, from an age before the lords.', 15],
        ['s02b6e1b2', souls('archdragon'), 'Dragon Pilgrim', 'npc_scholar', 'Climb to the peak where the dragons once ruled. The Nameless King, Gwyn’s firstborn, still rides with his storm.', 17],
        ['s02b6e14a', souls('kiln'), 'Fire Keeper', 'npc_girl', 'Every lord who linked the fire waits in the Soul of Cinder. Face them all, Ashen One, then choose what becomes of the flame.', 18],
        ['s02b6e565', souls('ariandel'), 'The Painter', 'npc_child', 'This world is rotting and must burn so a new one can be painted. Sister Friede and Father Ariandel keep it cold. Bring me fire.', 19],
        ['s02734f15', souls('ringed'), 'Shira, Knight of Filianore', 'npc_guard', 'At the end of the world lies the Ringed City, where the pygmy lords hid their dark soul. Slave Knight Gael hunts for it too.', 20],
        ['s02734f22', souls('kiln'), 'Solaire of Astora', 'npc_captain', 'Before Lothric there was Gwyn, who lit the first age with the lords who stood beside him. Show them your strength, and praise the sun with me.', 22],
      ] },
    { id: 'yharnam', name: 'Night of the Hunt · Yharnam', game: 'Bloodborne',
      intro: 'The blood healing city burns with the scourge of beasts. Hunt through the night until the moon falls.',
      quests: [
        ['s02e84a31', souls('yharnam'), 'Gilbert', 'npc_oldman', 'Hunters are mad tonight. The Cleric Beast stalks the bridge and Father Gascoigne no longer knows man from beast. Please be careful out there.', 12, [21, 24]],
        ['s02e84a3c', souls('yharnam'), 'Djura', 'npc_guard', 'Old Yharnam burned long ago, and the beasts who live there mean no harm. Still, Vicar Amelia and the Blood-starved Beast wait in the ashes.', 13, [11, 23]],
        ['s02e84a47', souls('yharnam'), 'Eileen the Crow', 'npc_detective', 'Byrgenwerth lies past the Forbidden Woods. Logarius keeps his watch, and Rom guards the lake where the scholars first found the Great Ones.', 14, [30, 15]],
        ['s02e84a52', souls('yharnam'), 'Arianna', 'npc_barmaid', 'The kidnappers dragged people to Yahar’gul, the village that is not on any map. The Choir’s Ebrietas waits beneath it.', 15, [14, 16]],
        ['s02e84a72', souls('yharnam'), 'Master Willem', 'npc_scholar', 'The School of Mensis dreamed of the Great Ones and woke in a nightmare. Micolash hides behind its mirrors, and the Wet Nurse rocks the child.', 16, [16, 10]],
        ['s02e84a7d', souls('yharnam'), 'The Doll', 'npc_girl', 'Hunter, the night is nearly over. Gehrman waits in the garden, and the Moon Presence holds the dream together. May you find your worth in the waking world.', 17, [13, 28]],
        ['s02e84a88', souls('yharnam'), 'Simon the Harrowed', 'npc_wizard', 'The Hunter’s Nightmare traps the hunters who drank too deeply. Laurence, Lady Maria and the Orphan of Kos keep its secret. Bring an end to it.', 19, [28, 27]],
      ] },
    { id: 'lands', name: 'The Shattering · Lands Between', game: 'Elden Ring',
      intro: 'The Elden Ring is broken and the demigods fight over its shards. Claim their Great Runes and become Elden Lord.',
      quests: [
        ['s0208eefb', souls('stormveil'), 'Gatekeeper Gostoc', 'npc_guard', 'Godrick grafts the limbs of the fallen onto his own body. Stormveil’s gate is closed to you, but I know another way in.', 21],
        ['s0208ef53', souls('stormveil'), 'Blaidd the Half-Wolf', 'npc_captain', 'Below Limgrave lie the eternal cities, where the Regal Ancestor Spirit still haunts the hallowed ground. Lady Ranni wants it laid to rest.', 21],
        ['s0208ef1f', souls('raya'), 'Sorceress Sellen', 'npc_wizard', 'Rennala, Queen of the Full Moon, cradles her amber egg in the Grand Library. Raya Lucaria will not open its doors until she is beaten.', 22],
        ['s0208ef12', souls('raya'), 'Ranni the Witch', 'npc_girl', 'Astel, Naturalborn of the Void, fell from the stars into the Lake of Rot. My path to the dark moon runs past it.', 22],
        ['s0208ef2c', souls('caelid'), 'Witch-Hunter Jerren', 'npc_captain', 'The Radahn Festival has begun! Starscourge Radahn holds back the stars themselves. Every warrior in the Lands Between is called to fight him.', 23],
        ['s0208ef39', souls('volcano'), 'Tanith', 'npc_oldwoman', 'Welcome to Volcano Manor. Lord Rykard has fed himself to the serpent, and he still hungers. Prove yourself to the house.', 24],
        ['s0208ef46', souls('leyndell'), 'Sir Gideon Ofnir', 'npc_scholar', 'The Omen King has guarded Leyndell from the shadows since Margit first stopped you at Stormveil. Now he waits beneath the Erdtree.', 24],
        ['s0208ef87', souls('leyndell'), 'Fia, the Deathbed Companion', 'npc_barmaid', 'Deep under the capital lie the roots of the Erdtree, where Lichdragon Fortissax fights the Death of Godwyn. Help me give the dead their rest.', 24],
        ['s0208ef60', souls('mountains'), 'Melina', 'npc_girl', 'The Fire Giant guards the Forge of the Giants at the top of the world. Only that fire can burn the thorns around the Erdtree.', 25],
        ['s0208eeee', souls('mohgwyn'), 'White Mask Varré', 'npc_detective', 'Lord Mohg dreams of a dynasty of blood beneath the Lands Between. Bathe in his gift, or bring him down.', 25],
        ['s0208ef6d', souls('farum'), 'Gurranq, Beast Clergyman', 'npc_oldman', 'Maliketh, the Black Blade, keeps the Rune of Death sealed in his blade at Farum Azula. Give me deathroot, and face him when you are ready.', 26],
        ['s0208ef7a', souls('farum'), 'Knight Bernahl', 'npc_blacksmith', 'Farum Azula crumbles out of time. Dragonlord Placidusax waits there for a god who will never return.', 26],
        ['s0208efa1', souls('haligtree'), 'Millicent', 'npc_girl', 'Malenia sleeps in the roots of the Haligtree. Her rot bloomed once already and nearly destroyed Caelid. I have to face her.', 26],
        ['s0208ef94', souls('erdtree'), 'Finger Reader Enia', 'npc_oldwoman', 'Godfrey, the first Elden Lord, has returned to the ashen capital. Beneath the crown is Hoarah Loux, the warrior he was before.', 27],
        ['s0208efae', souls('erdtree'), 'Goldmask', 'npc_scholar', 'Radagon and Marika are one and the same. Behind them waits the Elden Beast, the will of the Greater Will. Mend the Ring.', 28],
      ] },
    { id: 'shadow', name: 'Realm of Shadow', game: 'Elden Ring · Shadow of the Erdtree',
      intro: 'Miquella crossed into the Land of Shadow and left his flesh behind. Follow him through Messmer’s realm to the Divine Gate.',
      quests: [
        ['s0208bb77', souls('shadowkeep'), 'Redmane Freyja', 'npc_guard', 'Rellana, the Twin Moon Knight, guards Castle Ensis for her brother Messmer. Cross the castle and the road to Scadu Altus opens.', 27],
        ['s0208bb50', souls('shadowkeep'), 'Sir Ansbach', 'npc_captain', 'Messmer the Impaler burned the Hornsent and their lands. He waits in Shadow Keep with his serpent. I served him once.', 27],
        ['s0208bb5d', souls('shadowkeep'), 'Count Ymir', 'npc_wizard', 'In the Abyssal Woods the Frenzied Flame took Midra. Seek out his manse, and see what the flame left of the lord.', 28],
        ['s0208bb6a', souls('shadowkeep'), 'Igon', 'npc_oldman', 'Bayle the Dread waits on the Jagged Peak. I swore an oath against that dragon long ago. Fight beside me.', 28],
        ['s0208bb84', souls('enir'), 'Thiollier', 'npc_scholar', 'Romina, Saint of the Bud, keeps the Church of the Bud in the ruins of Rauh. Past her lies the stair to Enir-Ilim.', 28],
        ['s0208bb91', souls('enir'), 'Needle Knight Leda', 'npc_girl', 'Lord Miquella waits at the Divine Gate with Radahn as his consort, and Mohg’s blood still stains the ground. This is the last stand.', 30],
      ] },
  ];
  /** Quest spots in the shared Souls scenario/raid room (29x28): off the spine, clear of fights, links and props. */
  const spots = [[19, 23], [21, 24], [8, 24], [17, 21]];
  // The export's own spellings, put right for the quest log.
  const titles = {
    s02b6e066: 'Cemetery of Ash', s043f897f: 'High Wall of Lothric', s02e84a47: 'Road to Byrgenwerth',
    s02e84a72: 'Nightmare of Mensis', s02e84a7d: 'Hunter’s Dream', s02e84a88: 'Hunter’s Nightmare',
    s02b6e14a: 'Kiln of the First Flame', s0208bb5d: 'Remembrance of the Lord of Frenzied Flame',
    s0208bb50: 'Remembrance of the Impaler', s0208ef94: 'Remembrance of Hoarah Loux', s0208ef2c: 'Remembrance of the Starscourge',
  };
  const universes = { Souls: { arcs, titles } };
  /** Quest givers to place in a journey area: [{ id, universe, giver, sprite, line, x, y }]. */
  const byArea = new Map();
  for (const [universe, u] of Object.entries(universes)) {
    for (const arc of u.arcs) for (const [id, area, giver, sprite, line, level, at] of arc.quests) {
      const list = byArea.get(area) || [];
      const [x, y] = at || spots[list.filter(q => !q.at).length];
      list.push({ id, universe, arc: arc.id, area, giver, sprite, line, level, x, y, at: !!at });
      byArea.set(area, list);
    }
  }
  root.AVScenarioQuests = { universes, spots, at: area => byArea.get(area) || [], areas: () => [...byArea.keys()] };
})(typeof window !== 'undefined' ? window : globalThis);
