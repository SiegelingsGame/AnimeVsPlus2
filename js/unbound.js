/* The Unbound. Godot: a story Resource and journal queries over the
 * existing beat flags. A postmark points at a world quest's landmark, not a copy
 * of its coordinates. Reading it never accepts or advances the local quest. */
(function (root) {
  'use strict';

  const id = 'unbound', title = 'Find your sister', mailbox = '0:mailbox';
  const key = part => `beat:unbound:${part}`;
  const seen = (state, part) => !!state.ws?.keys?.[key(part)];
  const remember = (state, part) => { state.ws.keys[key(part)] = 1; };

  const waking = hero => hero.unboundStarter
    ? 'Years later, you wake in Willowmere, between universes. With no world left to bind you, you can learn the powers of others. You’re Unbound.'
    : 'Years later, you wake in Willowmere, between universes. The power of another world runs through you. Around your wrist, the cord has worn thin.';
  const letter = [
    'One envelope is tied shut with the other end of your cord. Four postmarks. No date.',
    '“Missing. Eight years old. Front tooth chipped down the middle. Will tell you it was a fight. It was a peach stone.”',
    'You run your tongue along the chip. It’s her handwriting.',
    '“Please keep this notice up. I don’t know how fast time goes where you are.”',
    'She’s looking for you, too. Take the four postmarks through Willowmere’s portal. Look for the matching landmarks.'
  ];
  const traces = [
    { universe: 'Naruto', lines: [
      'Under the brass lip of the post, a mission slip tied with red cord. A whole village signed as witnesses.',
      '“She held the pass until the last child was out. We offered her anything in the treasury.”',
      'Payment requested: one missing-child notice in every village. Rank: D. Renewed every morning for eleven years.'
    ] },
    { universe: 'Demon Slayer', lines: [
      'There’s a little shrine inside the lamp. The goddess has your sister’s crooked nose. Somebody’s even got the bump right.',
      'Parents tie red threads here when a child goes missing. A prayer is scratched into the iron.',
      '“Lady of the Cord, may someone be looking for you, too.”'
    ] },
    { universe: 'Solo Leveling', lines: [
      'Taped under the table: a porter’s old photograph. Your sister, red cord trailing, stepping into a circle of light.',
      'On the back: “The monster who left our gate open. Two thousand dead.”',
      'A second hand has written, “I was there. She was trying to claw her way back through.”'
    ] },
    { universe: 'Souls', lines: [
      'A burial record pressed into the wax. “Unknown warrior. Red cord at the wrist. Buried here three centuries ago.”',
      'The keeper drew the contents of her pocket. A little wooden tooth, chipped down the middle.',
      'You carved it for her the day she taught you how to whistle through the gap.'
    ] }
  ];
  const returnLine = 'The four postmarks run together. The ink draws a line straight back to Willowmere’s mailbox.';
  const reply = {
    here: { label: 'Two tugs · I’m here', lines: [
      'You pull twice. For a long time, nothing. Then two answering tugs, so hard they bruise your wrist.',
      'A scrap slips through the slot. “I’ve been doing that every night.”'
    ] },
    come: { label: 'Three tugs · Come get me', lines: [
      'You pull three times. This time she pulls back. Once. Twice. A long pause. A third time.',
      'You say it aloud to be sure. “Come get me.” For the first time in your life, she’s asking you.'
    ] }
  };
  const replyPrompt = 'The cord feeds through the mail slot. Something on the other side takes up the slack. What do you tell her?';
  const closing = 'On the back of the envelope, a fresh postmark: a dragon curled around six stars. One over each region on your map.';
  const answer = state => Object.keys(reply).find(k => seen(state, k));
  const missing = state => traces.filter(t => !seen(state, t.universe));
  const hasTrace = universe => traces.some(t => t.universe === universe);
  const landmark = trace => root.AVWorldQuests.byUniverse.get(trace.universe).landmark;
  function traceAt(state, examine) {
    if (!seen(state, 'letter')) return null;
    return missing(state).find(t => examine === `wq:${root.AVWorldQuests.byUniverse.get(t.universe).id}`) || null;
  }

  function goal(state, local) {
    if (answer(state) || !(seen(state, 'origin') || state.ws?.keys?.['beat:arrive:0'])) return null;
    const left = missing(state);
    const trace = seen(state, 'letter') && (left.find(t => t.universe === local) || left[0]);
    const site = trace ? landmark(trace) : root.AVWorld.getMap('town:0').objs.find(o => o.examine === mailbox);
    const where = trace ? trace.universe : 'Willowmere';
    const step = trace ? `Inspect ${site.name} · ${traces.length - left.length}/${traces.length}`
      : left.length ? 'Check the mailbox' : 'Answer your sister at the mailbox';
    return { id, name: title, where, step, kind: 'main', ready: false,
      targets: [{ map: site.map || 'town:0', x: site.x, y: site.y, label: site.name }] };
  }

  const memories = [
    { part: 'focus', label: 'Focus', line: 'My breathing slows. I used to count her breaths like this, waiting for her to stand up.' },
    { part: 'resolve', label: 'Resolve', line: 'So this is what she felt. I could hear someone calling through the roar of my own blood.' },
    { part: 'summon', label: 'Summon', line: 'The same circle. This time I’m the one who called. Who was standing beside them when they left?' }
  ];
  function battleMemories(state, units) {
    const hero = units.find(u => u.side === 'party' && u.charId === state.heroId);
    if (!hero) return [];
    const happened = { focus: hero.focusGains, resolve: hero.resolveGains, summon: hero.stats.summons };
    const fresh = memories.filter(m => happened[m.part] && !seen(state, m.part));
    for (const m of fresh) remember(state, m.part);
    return fresh.map(m => m.line);
  }

  // A page is [illustration, voice, line]. Read progress in either order: a
  // player can clear the six regions before ever opening the letter.
  const scenes = {
    origin: { title: 'The last night', pages: [
      ['together', 'Your sister', '“Two tugs means I’m here. Three means come get me.” Your big sister ties a red cord from her wrist to yours.'],
      ['rift', 'Home', 'You’re eight. The sky has split open. The strongest fighter in your world is on her knees, trying to get one good breath.'],
      ['rift', 'Home', 'She finds her Focus. Then her Resolve. She gets up, and for one beautiful second you know you’re going to win.'],
      ['circle', 'Home', 'A summoning circle opens under her feet. You pull three times.'],
      ['alone', 'Home', 'The loose end of the cord falls into your hand.'],
      ['alone', 'Home', 'That was the last night of your world. You’re the only one who made it out.']
    ] },
    ink: { title: 'How tall?', pages: [
      ['letter', 'The second postmark', 'The ink is still wet. When you touch it, you hear a pen scratching on the other side.'],
      ['letter', 'A clerk', '“Height?”'],
      ['together', 'Your sister', '“Just here. See? A little above my elbow.”'],
      ['letter', 'A clerk', '“Ma’am, I’ve been copying this notice for eleven years.”'],
      ['alone', 'Your sister', '“Then leave that part blank.”']
    ] },
    summon: { title: 'The other side', pages: [
      ['window', 'Your first summon', 'For a second you can see through the circle you opened. There’s a kitchen on the other side.'],
      ['window', 'A child', '“You’re letting the cold in. Shut the door.”'],
      ['window', 'A child', '“Hello?”'],
      ['alone', 'You', 'You hold the circle open until you hear the door shut. Only then do you let yourself breathe.']
    ] },
    wish: { title: 'The one who called', pages: [
      ['seal', 'The third star', 'Light spills from the dragon seal. You see your sister’s last battle from the other side of the circle.'],
      ['window', 'A boy', '“Mum, I did what you said. I put both hands on it. It won’t stop bleeding.”'],
      ['circle', 'A boy', '“Please. Anybody.”'],
      ['rift', 'Your sister', '“I hear you.”'],
      ['window', 'The following morning', 'His mother is alive. She’s cutting the crusts off his toast.'],
      ['alone', 'You', 'I spent all those years trying to decide what I’d do to the person who took her. He was younger than me.']
    ] },
    pact: { title: 'The empty chair', pages: [
      ['seal', 'The sixth star', 'The seal opens on a memory. Aurelion has set a table for two in the middle of the stars.'],
      ['together', 'Aurelion', '“In one world the boy gets his mother back. In another you make it home for supper.”'],
      ['window', 'Your sister', '“I want both.”'],
      ['seal', 'Aurelion', '“Then help me make one world. One supper. Nobody ever has to leave that table again.”'],
      ['window', 'Your sister', '“And if we want to?”'],
      ['seal', 'Aurelion', '“You won’t.”'],
      ['letter', 'The agreement', 'Your sister signed first. She left the other chair for you.']
    ] }
  };

  function moments(state) {
    if (!seen(state, 'origin')) return [];
    const hero = state.roster?.find(c => c.id === state.heroId);
    const list = [{ ...scenes.origin, id: 'origin', pages: [...scenes.origin.pages, ['letter', 'Willowmere', waking(hero || {})]] }];
    if (seen(state, 'summon')) list.push({ ...scenes.summon, id: 'summon' });
    if (traces.length - missing(state).length >= 2) list.push({ ...scenes.ink, id: 'ink' });
    const sent = answer(state);
    if (!sent) return list;
    list.push({ id: 'reply', title: reply[sent].label, pages: [
      ['letter', 'Willowmere', reply[sent].lines[0]], ['together', 'Across the cord', reply[sent].lines[1]], ['seal', 'The postmark', closing]
    ] });
    const regions = root.AVData.REGIONS;
    const cleared = regions.filter(r => (state.progress[r.id] || 0) >= r.stages.length).length;
    if (cleared >= 3) list.push({ ...scenes.wish, id: 'wish' });
    if (cleared === regions.length) list.push({ ...scenes.pact, id: 'pact' });
    return list;
  }
  // The opening and answer play directly at their interactions. The others
  // wait for the next safe break, never between rounds of a battle or tower.
  const pendingMoment = state => moments(state).find(m =>
    m.id !== 'origin' && m.id !== 'reply' && !seen(state, `moment:${m.id}`));

  function journal(state) {
    const sent = answer(state), started = seen(state, 'letter'), left = missing(state);
    const notes = [{ label: 'The last night', line: 'Someone summoned my sister just before our world fell. Two tugs means “I’m here.” Three means “Come get me.”' }];
    if (started) notes.push({ label: 'Missing', line: 'She’s still circulating my childhood description. Four worlds stamped the envelope.' });
    for (const m of memories) if (seen(state, m.part)) notes.push(m);
    if (started) for (const t of traces) notes.push({ label: t.universe, line: left.includes(t)
      ? `Inspect ${landmark(t).name}` : t.lines.join(' ') });
    if (sent) notes.push({ label: reply[sent].label, line: [...reply[sent].lines, closing].join(' ') });
    const status = seen(state, 'moment:pact') ? 'My sister signed Aurelion’s agreement. I need to hear why.'
      : seen(state, 'moment:wish') ? 'I know who called her. Clear the remaining regions to open the seal.'
      : sent ? 'She answered. Clear three regions to read the dragon seal.' : !started ? 'Check the mailbox in Willowmere.'
      : left.length ? 'Follow the postmarks through Willowmere’s portal in any order.' : returnLine;
    return { notes, status, done: !!sent, progress: started ? `${traces.length - left.length} / ${traces.length}` : 'Letter' };
  }

  root.AVUnbound = { id, title, mailbox, seen, remember, letter, hasTrace, traceAt, returnLine, replyPrompt,
    reply, answer, missing, goal, battleMemories, journal, moments, pendingMoment };
})(typeof window !== 'undefined' ? window : globalThis);
