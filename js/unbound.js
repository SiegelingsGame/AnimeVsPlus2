/* The Unbound, chapter one. Godot: a story Resource and journal queries over the
 * existing beat flags. A postmark points at a world quest's landmark, not a copy
 * of its coordinates. Reading it never accepts or advances the local quest. */
(function (root) {
  'use strict';

  const id = 'unbound', title = 'Find your sister', mailbox = '0:mailbox';
  const key = part => `beat:unbound:${part}`;
  const seen = (state, part) => !!state.ws?.keys?.[key(part)];
  const remember = (state, part) => { state.ws.keys[key(part)] = 1; };

  const opening = [
    '“Two tugs means I’m here. Three means come get me.” Your big sister ties a red cord from her wrist to yours.',
    'You’re eight. The sky has split open. The strongest fighter in your world is on her knees, trying to get one good breath.',
    'She finds her Focus. Then her Resolve. She gets up, and for one beautiful second you know you’re going to win.',
    'A summoning circle opens under her feet. You pull three times.',
    'The loose end of the cord falls into your hand.',
    'That was the last night of your world. You’re the only one who made it out.'
  ];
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

  function journal(state) {
    const sent = answer(state), started = seen(state, 'letter'), left = missing(state);
    const notes = [{ label: 'The last night', line: 'Someone summoned my sister just before our world fell. Two tugs means “I’m here.” Three means “Come get me.”' }];
    if (started) notes.push({ label: 'Missing', line: 'She’s still circulating my childhood description. Four worlds stamped the envelope.' });
    for (const m of memories) if (seen(state, m.part)) notes.push(m);
    if (started) for (const t of traces) notes.push({ label: t.universe, line: left.includes(t)
      ? `Inspect ${landmark(t).name}` : t.lines.join(' ') });
    if (sent) notes.push({ label: reply[sent].label, line: [...reply[sent].lines, closing].join(' ') });
    const status = sent ? 'She answered. What does the dragon seal mean?' : !started ? 'Check the mailbox in Willowmere.'
      : left.length ? 'Follow the postmarks through Willowmere’s portal in any order.' : returnLine;
    return { notes, status, done: !!sent, progress: started ? `${traces.length - left.length} / ${traces.length}` : 'Letter' };
  }

  root.AVUnbound = { id, title, mailbox, seen, remember, opening, waking, letter, hasTrace, traceAt, returnLine, replyPrompt,
    reply, closing, answer, missing, goal, battleMemories, journal };
})(typeof window !== 'undefined' ? window : globalThis);
