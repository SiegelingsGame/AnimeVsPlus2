/* Walkable scenario and raid operations. Pure campaign records; export as Godot TileMaps + encounter Resources.
   The Discord Scenario collection is not in the source export. CROWN_TALES is an ordered roster;
   SCENARIO/RAID are source card tags, not evidence of the original encounter or its unlock rules. */
(function (root) {
  'use strict';
  const V = root.AVVS, P = root.AVUniverseProgression;
  const chapterSize = 6;
  const names = { '7ds': 'Seven Deadly Sins', Chainsawman: 'Chainsaw Man', Pokemon: 'Pokémon',
    'Attack On Titan': 'Attack on Titan', 'God Of War': 'God of War', 'League Of Legends': 'League of Legends',
    'Full Metal Alchemist': 'Fullmetal Alchemist' };
  // Short original briefings, not legacy Discord story or raid titles.
  const themes = {
    '7ds': ['The Liones Dispatch', 'The border outposts went quiet. Carry the royal dispatch and rally anyone still holding the road.'],
    'Attack On Titan': ['Beyond the Garrison', 'A scouting patrol missed its return signal. Follow the last flare and get the route open.'],
    'Black Clover': ['The Grimoire Dispatch', 'A trail of broken grimoires leads out of the capital. Follow the Magic Knights’ reports.'],
    Bleach: ['The Broken Passage', 'A missing patrol left a trail of spirit pressure. Investigate the reports before the passage closes.'],
    Chainsawman: ['Public Safety Case Files', 'Public Safety matched several devil sightings to open cases. Follow the reports in order and close the marked contracts.'],
    'Death Note': ['The Kira Evidence Trail', 'Trace the reports from witnesses to the source of the killings without losing the trail.'],
    'Demon Slayer': ['Orders of the Kasugai Crow', 'A crow brings night patrol orders. Work through the sightings before the route goes dark.'],
    Digimon: ['Lost Network Signals', 'Recover the missing signals one relay at a time. The last one points past the network boundary.'],
    'Dragon Ball Z': ['Signals Across the Stars', 'A chain of readings keeps moving farther from Earth. Follow each signal before it disappears.'],
    'Fairy Tail': ['The Guild Request Board', 'Requests from the guild’s outposts have piled up. Follow them to the source of the disturbances.'],
    Fate: ['The Fractured Grail', 'Each severed contract leaves an echo. Trace the echoes before someone claims what’s left of the Grail.'],
    'Full Metal Alchemist': ['The Red Seal Dossier', 'Matching seals turned up at different posts. Trace them to the lab that supplied them.'],
    'God Of War': ['The Oaths of Olympus', 'Broken offerings mark a route up the mountain. Follow them to the one still answering the prayers.'],
    'Jujutsu Kaisen': ['Reports from the Veil', 'The barriers went up out of sequence. Investigate the marked cases before the strongest veil seals.'],
    'League Of Legends': ['The Frontline Reports', 'Supply convoys have gone missing. Follow the field reports to find what is cutting the roads.'],
    'My Hero Academia': ['Agency Dispatch', 'The agency is tracking linked incidents. Clear the calls in order to find where the next one starts.'],
    Naruto: ['The Shinobi Orders', 'Several mission teams reported the same signal. Follow their routes and look for the source.'],
    'One Piece': ['A Trail of Log Poses', 'The Log Pose is pointing away from the charted route. Follow the sightings until the crew finds out why.'],
    'One Punch Man': ['Association Emergency Calls', 'The Association has more calls than heroes. Work through the reports to uncover what links them.'],
    Overlord: ['The Tomb’s Outer Orders', 'The scouts aren’t returning from the outer gates. Follow the orders down to their source.'],
    Persona: ['Echoes after Midnight', 'The same signal keeps returning after midnight. Follow it upward before morning.'],
    Pokemon: ['Ranger Recon', 'A string of unusual sightings brought the rangers here. Follow their notes from one habitat to the next.'],
    'Solo Leveling': ['Hunter Association Alerts', 'The gate readings disagree with the field reports. Follow the alerts until you find the gate hiding the real threat.'],
    'Soul Eater': ['DWMA Case Notes', 'Several patrols reported the same wavelength. Follow the notes from the street to the source.'],
    Souls: ['Echoes Along the Road', 'The old march left a route marked in ash. Follow the recorded encounters or take Firelink’s authored path through the realms.'],
    'That Time I Got Reincarnated as a Slime': ['The Tempest Patrol', 'Tempest’s envoys reported trouble on the trade road. Follow their notes before the route cuts off.'],
    'YuYu Hakusho': ['Spirit World Casebook', 'Spirit World is tracking disturbances along several thresholds. Close the cases before something crosses.'],
  };
  // The last raid closes the original field briefing for each verse, independent of its main campaign.
  const endings = {
    '7ds':'The last outpost relights its beacon. The Liones dispatch finally reaches the border.',
    'Attack On Titan':'The scouts fire a green flare. The road is clear long enough to bring the patrol home.',
    'Black Clover':'The broken grimoires belonged to one missing unit. The Magic Knights can bring them home now.',
    Bleach:'The last spirit signature fades. The missing patrol steps through before the passage seals.',
    Chainsawman:'Public Safety stamps the last case closed. Kishibe slides the next blank report across the desk.',
    'Death Note':'The witness statements finally line up. The task force seals the evidence and clears the watch.',
    'Demon Slayer':'The crow calls off the warning. Dawn reaches the patrol road without another sighting.',
    Digimon:'The isolated relay answers. The missing signals return to the network one by one.',
    'Dragon Ball Z':'The last reading stops moving. For the first time since Earth, the scanner is quiet.',
    'Fairy Tail':'The guild stamps the whole stack complete. The outposts send their own thanks.',
    Fate:'The last contract echo dissolves. Nothing remains for another claimant to follow.',
    'Full Metal Alchemist':'The lab ledger matches the seals. Central can trace each missing shipment.',
    'God Of War':'The voices fall silent at the summit. A final offering marks the way back down.',
    'Jujutsu Kaisen':'The final veil falls from the inside. The report marks every trapped district clear.',
    'League Of Legends':'The blocked route reopens. The next convoy brings supplies instead of another warning.',
    'My Hero Academia':'The agency connects the incidents and closes the last dispatch. The evacuation route is safe.',
    Naruto:'The signal stops repeating. The mission teams check in from all along the road.',
    'One Piece':'The Log Pose settles on a steady heading. The crew charts a way home from the new waters.',
    'One Punch Man':'The Association clears the last emergency call. Every linked district reports safe.',
    Overlord:'The missing scouts report in at the outer gates. The tomb strikes the search from its orders.',
    Persona:'The signal fades before morning. The clock ticks forward for the first time tonight.',
    Pokemon:'The last ranger posts an all-clear. The habitats are open to travellers again.',
    'Solo Leveling':'The final gate collapses, and the readings agree at last. The Association files the corrected ranks.',
    'Soul Eater':'The shared wavelength falls silent. The patrols can put their case notes away.',
    Souls:'Ash settles over the last marker. The old route is quiet again.',
    'That Time I Got Reincarnated as a Slime':'The envoys arrive in Tempest with their cargo. The road can reopen.',
    'YuYu Hakusho':'Spirit World closes the final threshold. The disturbances vanish from the casebook.',
  };
  // Reuse the existing campaign art rows. Dimensions and layout are in world tiles.
  const style = { grove:'wood', coast:'sea', meadow:'field', crypt:'palace', highlands:'field', ember:'hell', marsh:'wood',
    abyss:'hell', storm:'city', ruins:'dunes', cave:'palace', rift:'alien' };
  const slug = value => encodeURIComponent(value).replaceAll('%','_');
  const areas = {}, routes = new Map(), campaignByArea = new Map();
  const card = (universe, name) => V.cards.find(c => c.u === universe && c.n === name && c.d !== 'SKIN');
  const visible = V.universes.filter(meta => root.AVTraits.TRAITS[meta.n] && meta.n !== 'Unbound'
    && !root.AVData.HIDDEN_UNIVERSES.includes(meta.n));
  const fallbackSprite = c => ['FIGHTER','MAGE','RANGER','TANK','HEALER','ASSASSIN','SWORDSMAN','MONSTROSITY','SUMMONER','TACTICIAN'].includes(c.c)
    ? 'cls_' + c.c : 'cls_FIGHTER';
  for (const meta of visible) {
    const trial = P.byName.get(meta.n), display = names[meta.n] || meta.n, biome = trial?.biome || 'rift';
    const [title, brief] = themes[meta.n] || [display+' Field Dispatch', 'Follow the local reports and close the operation.'];
    const same = V.cards.filter(c => c.u === meta.n && c.d !== 'SKIN');
    const byCard = new Map(same.map(c => [c.n,c])), boss = byCard.get(trial?.boss.card || meta.boss);
    const all = list => [...new Set(list)].map(name => byCard.get(name)).filter(Boolean);
    const tagged = same.filter(c => c.d === 'SCENARIO').sort((a,b) => a.t-b.t);
    const story = all([...meta.tales, ...tagged.map(c => c.n)]).filter(c => c.n !== boss?.n && c.d !== 'RAID' && c.d !== 'BOSS');
    if (!story.length) continue;
    const explicitRaid = same.filter(c => c.d === 'RAID' && c.n !== boss?.n).sort((a,b) => a.t-b.t);
    const adapted = same.filter(c => c.d === 'DUNGEON' && c.n !== boss?.n && !story.includes(c)).sort((a,b) => b.t-a.t).slice(0,2).reverse();
    const raid = all((explicitRaid.length ? explicitRaid : adapted).concat(boss || []).map(c=>c.n))
      .filter(c => !story.includes(c));
    const fallbackRaid = !raid.length ? story.slice(-1) : raid;
    const prefix = 'ops-' + slug(meta.n) + '-';
    const partition = (cards,lane) => Array.from({length:Math.ceil(cards.length/chapterSize)},(_,i)=>({
      key:prefix+lane+'-'+(i+1), lane, number:i+1, cards:cards.slice(i*chapterSize,(i+1)*chapterSize),
      offset:i*chapterSize, total:Math.ceil(cards.length/chapterSize),
    }));
    const stages = [...partition(story,'scenario'), ...partition(fallbackRaid,'raid')];
    const first=stages[0], firstRaid=stages.find(s=>s.lane==='raid');
    const campaign = { name:title, universe:meta.n, start:first.key };
    const fightKey = (s,c) => s.lane + '-' + slug(c.n);
    for (let i=0;i<stages.length;i++) {
      const chapter = stages[i], next=stages[i+1], prev=stages[i-1], isRaid=chapter.lane==='raid';
      const laneName = isRaid ? 'Raid' : 'Scenario';
      const back = chapter===firstRaid ? first : prev;
      const lastCard = chapter.cards.at(-1), titleAt = s => (s.lane==='raid'?'Raid sector ':'Scenario chapter ')+s.number;
      const fights = chapter.cards.map((card,j) => {
        const finalRaid = isRaid && !next && card===lastCard;
        const finished = card===lastCard;
        return {
          x:j%2===0?7:13, y:21-j*3, key:fightKey(chapter,card), card:card.n, cardUniverse:meta.n, sprite:fallbackSprite(card),
          title:laneName+' · '+card.n, level:isRaid?Math.min(20,9+chapter.offset+j):Math.min(15,4+chapter.offset+j),
          ...(j ? {requires:fightKey(chapter,chapter.cards[j-1])}:{}),
          ...(finalRaid ? {boss:true,hpMult:1.15,...(boss===card&&trial?.boss.tactics ? {mechanics:trial.boss.tactics}: {})}:{}),
          victory:finished ? (!next ? endings[meta.n] || 'The final raid target is down. Report back through the Willowmere portal.'
            : next.lane!==chapter.lane ? 'Scenario dossier complete. Follow the dispatch into the raid.'
            : 'This sweep is complete. The next sector is open.') : 'The next field target is marked. Follow the route.',
        };
      });
      areas[chapter.key]={
        worldOperation:true, operationLane:chapter.lane, retryHere:true,
        name:display+' · '+titleAt(chapter), size:[21,29], spawn:[10,24], look:style[biome]||'palace', biome, base:'GROUND',
        floor:[['ROAD',9,3,11,25],['PLAZA',5,23,15,25],['PLAZA',5,3,15,6],
          ...fights.map(f=>['FLOOR',f.x-1,f.y-1,f.x+1,f.y+1])],
        scenery:[['t_torch',8,4],['t_torch',12,4],['f_crate',5,15],['o_pillar',15,15]],
        portal:[5,25], medic:[14,24],
        guide:[7,24,isRaid?'Raid Coordinator':'Field Liaison','npc_scholar',
          (i===0 ? brief+' ' : '') + (isRaid ? 'The targets inside are the strongest on this docket. Recovery is available before you move in.'
            : 'Clear the marked targets in order. The last victory opens the next gate.')],
        labels:[[10,26,'Operations Camp'],[10,7,isRaid?'Raid Approach':'Field Targets']], fights,
        links:[...(back?[[8,25,'Back to '+titleAt(back),back.key,'lm_gate','lm_tower',null,[10,5]]]:[]),
          ...(!isRaid?[[16,23,'Raid Dispatch Gate',firstRaid.key,'lm_gate','lm_tower',{area:first.key,key:fightKey(first,first.cards.at(-1))}]]:[]),
          ...(next?[[10,3,'Open '+titleAt(next),next.key,'lm_gate','lm_tower',fightKey(chapter,lastCard)]]:[])],
      };
      campaignByArea.set(chapter.key,campaign);
    }
    routes.set(meta.n,{title, name:display, start:campaign.start, biography:brief, chapters:stages.length,
      scenarios:story.length, raidTargets:fallbackRaid.length, raidSource:explicitRaid.length?'catalog raid tags':'adapted raid roster',
      // These fields stay useful for swapping in verified source rows later.
      scenarioSource:'ordered Crown Tales + catalog scenario tags', stages:stages.map(s=>({area:s.key,last:fightKey(s,s.cards.at(-1))}))});
  }
  function resume(universe, cleared) {
    const stages=routes.get(universe)?.stages;
    return stages && (stages.find(s=>!cleared(s.area,s.last)) || stages.at(-1)).area;
  }
  root.AVWorldOperations = {areas,routes,campaignByArea,card,resume};
})(typeof window !== 'undefined' ? window : globalThis);
