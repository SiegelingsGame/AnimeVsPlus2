/* The Unbound: the player's search for the sister taken in the prologue (js/prologue.js). Pure data and rules, no drawing.
 * Story and most of the writing come from PR #135. What has happened is one flag per part in state.ws.keys (`beat:unbound:<part>`),
 * so saves need no migration: origin (the prologue), letter, pull, two per world (see `worlds`), here/come (the answer), focus, resolve, summon,
 * table (she has been found) and home (she came back; both js/reunion.js).
 * Each world's memory of her sits at that world quest's landmark and never touches the quest.
 * Godot: a story Resource; `goal` feeds the Journal autoload. */
(function (root) {
  'use strict';
  const id = 'unbound', title = 'Find your sister', mailbox = '0:mailbox';
  const key = part => `beat:unbound:${part}`;
  const seen = (state, part) => !!state.ws?.keys?.[key(part)];
  const remember = (state, part) => { state.ws.keys[key(part)] = 1; };
  /** The search is on once the prologue or Willowmere's first scene has played, so older saves can pick it up at the mailbox. */
  const begun = state => seen(state, 'origin') || !!state.ws?.keys?.['beat:arrive:0'];

  // Guard Holt, meeting the hero at the end of the prologue. Without the prologue he says what js/town_life.js has for him.
  const meeting = [
    'Hold there, friend. Name, for the tally. Nobody’s come up that road in a week, and you look like you’ve walked all of it.',
    'That red cord on your wrist. There’s a letter in our mailbox tied up with the same one. It was here before I was.',
    'We never found who it’s for. The box is just west of here. Go on. I think it’s been waiting for you.'];
  // The prologue in words, for whoever opens the letter with cutscenes off.
  const told = ['You know this red cord. Your big sister tied it, from her wrist to yours. Two tugs meant “I’m here.” Three meant “Come get me.”',
    'When you were eight, the sky split open. She jumped through to stop what was coming. She was winning when a summoning circle took her. Three tugs, and the cord broke. Your universe ended that night.'];
  const letter = {
    title: 'Missing', postmarks: 4,
    lines: ['Eight years old. Front tooth chipped down the middle. Will tell you it was a fight. It was a peach stone.',
      'Please keep this notice up. I don’t know how fast time goes where you are.',
      'If this is you: I’m worlds away, and I can’t hold a door open from here. Get strong. When you’re strong enough, the sky will let you through.'],
    sign: 'Two tugs. Your sister', button: 'Keep the letter' };
  const plan = [`It’s her handwriting. She’s looking for you, too.`,
    `Four postmarks, from worlds you’ve never heard of. Gorran’s bandits took a smith who swears he has a door to other worlds. Start there: the north road, and Gorran.`];
  const ready = ['It’s her handwriting. She’s looking for you, too. Four postmarks, from four worlds past the Universe Rift.'];

  // What each region's boss leaves behind, said in that town's own scene after the boss falls. Index: region.
  const road = [
    'This was nailed up in Gorran’s camp. It’s your notice, chipped tooth and all. Your sister’s been up that road.',
    'Our oldest driver swears a woman with a red cord once pulled nine children out of a dry well here. It was his grandmother’s story, mind.',
    'You sit like her. The one with the red cord. She asked for a second bowl and never touched it. “It’s for somebody small.” I’ve set one extra ever since.',
    'One name in Null’s books was never paid. “Red Cord. Answers every call.” There are four hundred calls.',
    'There’s a red cord on one of my markers. Don’t look like that, it’s empty. People she’d saved wanted somewhere to say thank you.',
    'There were two chairs at Aurelion’s table. A red cord was tied to the second one, and the cut was fresh. She was there.'];
  const roadLine = (beatId, state) => {
    const [, ri] = /^after:(\d)$/.exec(beatId) || [];
    return ri && seen(state, 'letter') ? road[ri] : null;
  };
  const clearedRegion = (state, ri) => { const r = root.AVData.REGIONS[ri]; return (state.progress?.[r.id] || 0) >= r.stages.length; };

  // Once the letter is read and the Universe Rift is there, the cord shows the way.
  const pull = ['The cord on your wrist goes tight. It’s pulling toward Willowmere’s Old Arch, and somewhere past it.', 'Two tugs. She’s there.'];
  const riftFormed = state => root.AVUniverseProgression.portalFormed(state);
  const pullDue = state => seen(state, 'letter') && riftFormed(state) && !seen(state, 'pull') && !answer(state);

  // She was in every world past the rift (js/sister_scenes.js). Her letter carries four of the postmarks: those lead to her answer, the rest are for whoever wants to know her.
  // Two flags each: the world's own name (its clue counts, as it did before there were scenes) and `with:<world>` (its scene has been played).
  const worlds = root.AVSisterScenes.worlds, universes = Object.keys(worlds), postmarks = ['Naruto', 'Demon Slayer', 'Solo Leveling', 'Souls'];
  const met = (state, universe) => seen(state, `with:${universe}`), known = (state, universe) => met(state, universe) || seen(state, universe);
  const meet = (state, universe) => { remember(state, universe); remember(state, `with:${universe}`); };
  /** Is there still a memory of her to wake in this world? */
  const waiting = (state, universe) => !!worlds[universe] && seen(state, 'letter') && !met(state, universe);
  const returnLine = 'The four postmarks run together. The ink draws a line straight back to Willowmere’s mailbox.';
  const replyPrompt = 'The cord feeds through the mail slot. Something on the other side takes up the slack. What do you tell her?';
  const reply = {
    here: { label: 'Two tugs · I’m here', lines: [
      'You pull twice. For a long time, nothing. Then two answering tugs, so hard they bruise your wrist.',
      'A scrap slips through the slot. “I’ve been doing that every night.”'] },
    come: { label: 'Three tugs · Come get me', lines: [
      'You pull three times. This time she pulls back. Once. Twice. A long pause. A third time.',
      'You say it aloud to be sure. “Come get me.” For the first time in your life, she’s asking you.'] },
  };
  const closing = 'There’s a fresh postmark on the envelope: a dragon curled around six stars. One over each region on your map.';
  const answer = state => Object.keys(reply).find(k => seen(state, k));
  /** The end of the search: she has answered, and all six regions are free. The way to her is the Orrery in Starfall Sanctum. */
  const orrery = '5:landmark', orreryMap = 'town:5';
  const isHome = state => seen(state, 'home');
  const reunionDue = state => !!answer(state) && !isHome(state) && root.AVData.REGIONS.every((_, ri) => clearedRegion(state, ri));
  const orreryAt = () => root.AVWorld.getMap(orreryMap).objs.find(o => o.examine === orrery);
  const missing = state => postmarks.filter(u => !seen(state, u));
  const isPostmark = universe => postmarks.includes(universe);
  const landmark = universe => root.AVWorldQuests.byUniverse.get(universe).landmark;
  /** The world whose memory waits at this landmark, or null: nothing shows there before the letter. */
  const traceAt = (state, examine) => universes.find(u => examine === `wq:${root.AVWorldQuests.byUniverse.get(u).id}` && waiting(state, u)) || null;
  const memoryAt = (state, mapId) => universes.find(u => landmark(u).map === mapId && waiting(state, u)) || null;

  /** The search as a goal to follow. Null while it can't lead anywhere: between the letter and the rift the main story is the way to get strong. */
  function goal(state, local) {
    if (local && waiting(state, local)) {
      const at = landmark(local);
      return { id, name: title, where: local, kind: 'main', ready: false, step: `She was here. Look at ${at.name}`, targets: [{ map: at.map, x: at.x, y: at.y, label: at.name }] };
    }
    if (reunionDue(state)) {
      const at = orreryAt();
      return { id, name: title, where: 'Starfall Sanctum', kind: 'main', ready: false, step: seen(state, 'table') ? 'Face your sister at the Orrery' : 'Follow the cord to the Orrery', targets: [{ map: orreryMap, x: at.x, y: at.y, label: at.name }] };
    }
    if (answer(state) || !begun(state) || seen(state, 'letter') && !riftFormed(state)) return null;
    const left = missing(state), trace = seen(state, 'letter') && left[0];
    const site = trace ? landmark(trace) : root.AVWorld.getMap('town:0').objs.find(o => o.examine === mailbox);
    return { id, name: title, where: trace || 'Willowmere', kind: 'main', ready: false,
      step: trace ? `Look at ${site.name} · ${postmarks.length - left.length} of ${postmarks.length} postmarks` : seen(state, 'letter') ? 'Answer her at the mailbox' : 'Open the letter in the mailbox',
      targets: [{ map: site.map || 'town:0', x: site.x, y: site.y, label: site.name }] };
  }

  /** The sign over whatever the search points at on this map: the mailbox, or a landmark with a postmark. */
  function marker(state, mapId) {
    if (mapId === orreryMap && reunionDue(state)) { const at = orreryAt(); return { x: at.x, y: at.y, kind: 'questClue', label: 'Red cord', action: 'Look' }; }
    const memory = memoryAt(state, mapId);
    if (memory) return { x: landmark(memory).x, y: landmark(memory).y, kind: 'questClue', label: 'Red cord', action: 'Look' };
    if (!begun(state) || answer(state)) return null;
    if (mapId === 'town:0') { const g = goal(state), at = g?.targets[0]; return at?.map === mapId && at.label ? { x: at.x, y: at.y, kind: 'questClue', label: seen(state, 'letter') ? 'Red cord' : 'A letter', action: 'Look' } : null; }
    return null;
  }

  // The first time the hero does in a real battle what she did that night.
  const memories = [
    { part: 'focus', label: 'Focus', line: '“Breathe. Find your Focus.” You used to count her breaths, waiting for her to stand up. Now you know what they were for.' },
    { part: 'resolve', label: 'Resolve', line: '“Hold on to your Resolve!” So this is what she felt when she got up.' },
    { part: 'summon', label: 'Summon', line: 'It’s the same circle. This time you’re the one who called. Who was standing beside them when they left?' },
  ];
  /** The memories this battle woke, marked as seen. Only for the hero, and only for somebody who was there that night. */
  function battleMemories(state, units) {
    const hero = seen(state, 'origin') && units.find(u => u.side === 'party' && u.charId === state.heroId);
    if (!hero) return [];
    const done = { focus: hero.focusGains, resolve: hero.resolveGains, summon: hero.stats.summons };
    const fresh = memories.filter(m => done[m.part] && !seen(state, m.part));
    for (const m of fresh) remember(state, m.part);
    return fresh.map(m => m.line);
  }

  /** Everything found so far, for the Quests tab, and what to do next. Null before the search begins. */
  function journal(state) {
    if (!begun(state)) return null;
    const sent = answer(state), read = seen(state, 'letter'), left = missing(state), notes = [];
    if (read) road.forEach((line, ri) => { if (clearedRegion(state, ri)) notes.push({ label: root.AVData.REGIONS[ri].name, line }); });
    for (const m of memories) if (seen(state, m.part)) notes.push(m);
    const found = universes.filter(u => known(state, u)), more = universes.filter(u => waiting(state, u)).length;
    for (const u of found) notes.push({ label: u, line: worlds[u].line });
    if (sent) notes.push({ label: reply[sent].label, line: [...reply[sent].lines, closing].join(' ') });
    if (seen(state, 'table')) notes.push({ label: 'The second chair', line: 'A frightened boy in another world wished for anybody, and your sister was who came. She has answered four hundred calls since.' });
    if (isHome(state)) notes.push({ label: 'Three tugs', line: 'The circle came for her again. This time you held on.' });
    const status = isHome(state) ? `She’s home. You’ll find her by the south road in Willowmere.${more ? ` ${more} world${more > 1 ? 's' : ''} past the rift still remember${more > 1 ? '' : 's'} her.` : ''}` : !read ? 'A letter is waiting in Willowmere’s mailbox, west of the south road.'
      : sent && root.AVData.REGIONS.every((_, ri) => clearedRegion(state, ri)) ? seen(state, 'table') ? 'She’s waiting past the Orrery in Starfall Sanctum. Get up and try again.' : 'She was at Aurelion’s table, and the cord is pulling again. Follow it to the Orrery in Starfall Sanctum.'
      : sent ? 'She answered. Whatever is behind the six regions, she’s near it.'
      : !riftFormed(state) ? root.AVBastion?.escort(state) ? 'Boggrin’s front door leads to other worlds. Walk him to the Old Arch in Willowmere.' : 'The smith in Gorran’s cage says his front door leads to other worlds. Beat Gorran and let him out.'
      : left.length ? `Follow the postmarks through the Universe Rift, past the Old Arch: ${left.join(', ')}.` : returnLine;
    return { notes, status, read, home: isHome(state), progress: isHome(state) ? 'Found' : read ? `${postmarks.length - left.length} / ${postmarks.length}` : 'Letter',
      trail: read && (riftFormed(state) || found.length) ? { found: universes.length - more, total: universes.length } : null };
  }
  /** What she says about the worlds the hero has met her memory in, once she is home. */
  const homeLines = state => universes.filter(u => met(state, u)).map(u => [`You found ${landmark(u).name.replace(/^The /, 'the ')}?`, worlds[u].home]);
  /** Why the followed main story matters to the hero, for the goal picker. */
  const why = state => seen(state, 'letter') && !answer(state) && !riftFormed(state) ? 'Your sister said to get strong. ' : '';

  root.AVUnbound = { id, title, mailbox, seen, remember, begun, meeting, told, letter, plan, ready, road, roadLine, pull, pullDue, worlds, universes, postmarks, isPostmark, waiting, met, meet, landmark, traceAt, homeLines,
    returnLine, replyPrompt, reply, closing, answer, orrery, isHome, reunionDue, missing, goal, marker, battleMemories, journal, why };
})(typeof window !== 'undefined' ? window : globalThis);
