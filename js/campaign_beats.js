/* Godot: story Resources queried from existing progress. Only mark writes a beat. */
(function (root) {
  'use strict';
  const U = root.AVUnbound;
  const hero = s => s.roster?.find(c => c.id === s.heroId);
  const trait = u => root.AVTraits.TRAITS[u]?.name || u;
  const hands = {
    FIGHTER: 'You wrap your knuckles twice. She used to finish the knot with her teeth.',
    MAGE: 'Your first spell was a light under the blankets. She read until dawn.',
    RANGER: 'You check the wind with a wet finger. She always checked with both ears.',
    TANK: 'You turn your shield sideways to let someone else under it.',
    HEALER: 'Your thumb finds a pulse before you even know whose hand you’re holding.',
    ASSASSIN: 'You know how to cross a room unheard. She always left one floorboard loose.',
    SWORDSMAN: 'Your hand knows the weight of the blade. It remembers the wooden one, too.',
    MONSTROSITY: 'You fold your claws into your palms. The red thread is still intact.',
    SUMMONER: 'You trace a second circle beside the first. This one is for the journey back.',
    TACTICIAN: 'You count the exits. She used to make you count the people first.'
  };
  const dreams = [
    ['The last wheel', 'A cart rolls back on Gorran’s road. A sleeping dragon puts one claw behind the wheel.',
      'The driver frees his daughter. “What do I owe you?”', 'Aurelion breathes on her scraped knee until she stops crying. Then he lifts his claw.',
      'You wake sliding down the bank. A golden wing catches you and sets you gently back on the road.',
      '“Wait. What do you want from me?” A voice like distant cartwheels. “For you to get there safely.”'],
    ['Nine cups', 'At the dry well in the Ember Wastes, Aurelion tips a cloud into nine little cups.',
      'In the well lining you find two cities’ seals. “We called the river west,” reads one. “We called it east,” reads the other.',
      '“Both prayers worked,” he says. “Resolve split the river down to the bed. I carried both cities here.”',
      'Far below you, morning bells. Nine towers answer from each bank.',
      'A girl drinks hers and runs. The water rises again.', '“She might come back thirsty.” The dragon waits until the dunes cover his feet.'],
    ['The second bowl', 'At Frostpeak, a cook asks Aurelion to keep one bowl warm until her son returns.',
      'He cups it in his wings. Steam hangs motionless above the broth.', 'Years later the boy comes home to an old woman. Neither can lift the spoon.'],
    ['Overtime', 'In Stormspire a night nurse sleeps standing up. Aurelion pinches the wire to the factory whistle.',
      '“Five minutes,” she begs. He gives her five minutes over and over.', 'Outside, her little girl keeps starting the first bar of a song for her.'],
    ['The last word', 'In the Hollow, a man at an empty marker whispers, “Give me one more minute to say goodbye.”',
      'Aurelion holds the sun below the rim of the grave. The man opens his mouth.', '“Why won’t he speak?” asks the dragon. You know. The minute will end.'],
    ['The blanket', 'In the Rift you find a memory caught on a scale. Aurelion is covering the stars with a blanket.',
      'Underneath, a thousand frightened voices go quiet. One small hand throws a corner back.',
      '“I know,” he murmurs. “I used to be afraid of the dark.” He tucks it in again.']
  ];
  function scenes(s) {
    const out = [], h = hero(s);
    if (!U.seen(s, 'origin') && !U.seen(s, 'letter')) return out;
    const add = (id, title, art, ...lines) => out.push({ id, title, art, lines });
    const wins = root.AVData.REGIONS.map(r => (s.progress?.[r.id] || 0) >= r.stages.length);
    const marks = U.postmarks.length - U.missing(s).length;
    if (U.seen(s, 'summon')) add('summon', 'The other side', 'summon',
      'For one breath you can see through the circle you called. A kitchen. A door swinging wide.',
      '“You’re letting the cold in,” a child calls. “Shut the door.”', '“Hello?”',
      'You stay beside the fading circle until you hear the latch click.',
      'Next time you’ll ask. A summons should be a question. Whoever hears it should get to choose.');
    if (marks >= 2) add('ink', 'How tall?', 'ink',
      'Two postmarks bleed together. A pen scratches on the other side.', '“Height?”',
      'Your sister holds a hand above her elbow. “Just here.”',
      '“We’ve been copying this notice for eleven years.”', 'Her hand drops. “Then leave that part blank.”');
    if (marks >= 2 && wins.filter(Boolean).length >= 3) add('boy', 'The one who called', 'boy',
      'Through the cord you see the night your world fell. This time you’re under a kitchen table.',
      '“Mum, I put both hands on it. It won’t stop bleeding.”', '“Please. Anybody.” Your sister answers, “I hear you.”',
      'In the morning his mother cuts the crusts off his toast.', 'The boy swings his feet beneath the chair. They don’t reach the floor.');
    if (wins.every(Boolean) && U.answer(s)) add('chair', 'The empty chair', 'chair',
      U.answer(s) === 'here' ? 'Two tugs. A memory slips through the knot.' : 'Three tugs. Her plea pulls you into a memory.',
      'Aurelion sets a table among the stars. “My brother asked for five more minutes. I gave him daylight. At dusk he died.”',
      '“And the nurse you gave the same five minutes over and over in Stormspire?” she asks. “Her daughter never finished her song.”',
      '“I heard her start it a thousand times. I’d give anything to hear my brother start his.” He sets down two plates. “One world. Nobody leaves.”',
      'Your sister reaches to trim the crusts off the boy’s toast. Her hand goes straight through him.',
      '“I’ve saved so many people. I’ve never stayed long enough to make breakfast.”',
      '“And if we want to leave?” Aurelion bends his head. “You won’t.”',
      'She dips the pen. A drop falls where she ought to sign. For a long time, that’s all. Then she writes her name.',
      'She draws up a second chair. “Can you make it a little lower?”');
    wins.forEach((won, i) => {
      if (won) add('region' + i, dreams[i][0], 'dragon', ...dreams[i].slice(1));
    });
    const first = h?.unboundStarter && h.learnedTraits?.[0];
    if (first) add('law', 'What your hands remember', 'law',
      'When your universe ended, its laws lost their hold on you. That’s what Unbound means. You can learn another world’s traits.',
      'The first law you learned beyond the Rift has a name. ' + trait(first) + '.',
      hands[h.cls] || 'You turn your hands over. The red cord is still there.',
      'For a moment you fear that learning another world has cost you the old one. Then you whistle through the gap in your teeth.');
    else if (h?.cardMoves && !h.unboundStarter && U.seen(s, 'focus')) add('law', 'An old rhythm', 'law',
      'When you Focus, your hands settle into a form you knew before Willowmere.',
      hands[h.cls] || 'Your first move still comes as easily as breathing.',
      'Somewhere in that rhythm you hear her counting you in.');
    return out;
  }
  const pending = s => U.seen(s, 'table') || U.isHome(s) ? null :
    scenes(s).find(b => !U.seen(s, 'campaign:' + b.id)) || null;
  function mark(s, id) {
    if (scenes(s).some(b => b.id === id)) U.remember(s, 'campaign:' + id);
  }
  function hint(s, npc) {
    const h = hero(s);
    if (!h || (!U.begun(s) && !U.seen(s, 'letter'))) return null;
    if (npc?.id === 't0n1') {
      if (h.unboundStarter && h.learnedTraits?.length) return 'You learned ' + trait(h.learnedTraits[0]) + '. Even if you set it down, you can pick it up again without paying Essence.';
      if (h.unboundStarter) return 'A world can teach you its law. Beat its guardian beyond the Rift and watch what your hands do.';
      if (h.cardMoves) return 'You brought your moves with you. Even if you attune another trait, those moves are yours.';
    }
    if (npc?.id === 't0n0' && U.seen(s, 'focus')) return 'I saw you stop and breathe till your strength came back. My old plough horse knows Focus better than I do.';
    if (npc?.id === 't0n4' && U.seen(s, 'resolve')) return 'I thought I knew how that fight ended. Then you found your Resolve. Fate must hate having to start a page over.';
    if (npc?.id === 't0n2' && U.seen(s, 'summon')) return 'When you call somebody, do you ever hear the room they left?';
    if (npc?.id === 't0n3' && U.seen(s, 'campaign:region0')) return 'I crossed that driver and his girl off my tally. Had to leave a whole line for the name of the one who saved them.';
    return null;
  }
  function approach(s) {
    const h = hero(s);
    const last = s.ws.keys['beat:relief:source'];
    const from = u => U.met(s,u) && (!last || last === u);
    const memory = from('Naruto') && U.seen(s, 'held-pass') ? 'At the pass you planted your feet beside hers. She couldn’t see you. She stood a little straighter.'
      : from('Naruto') ? 'At the pass she counted sixty-two children. This time there’s one more person to count. Her.'
      : from('Demon Slayer') ? 'A sandal between her teeth, a boy on her back. She only wanted to see him through the door.'
      : from('Solo Leveling') ? 'You remember the gate in the photograph. The scratches at its edge. She was trying to stay.'
      : from('Souls') ? 'You remember the wooden tooth in the burial record. She carried a piece of home.'
      : U.universes.includes(last) && U.met(s,last) ? U.worlds[last].line
      : 'Four postmarks. Underneath them, the same little chip in a front tooth.';
    const training = h?.unboundStarter ? 'Being Unbound lets you learn another world’s laws. You can bring more than one answer to this door.'
      : 'You came here with a fighting style of your own. She hasn’t seen what you can do with it yet.';
    return [memory, training, (U.answer(s) === 'come' ? 'Three tugs. Come get me.' : 'Two tugs. I’m here.') +
      ' Focus buys a breath. Resolve can hold a call open long enough to ask who wants to answer.'];
  }
  // A voluntary second shift. Re-reading the letter never orders a second rescue.
  function relief(s) {
    const last = s.ws.keys['beat:relief:source'];
    const world = U.universes.includes(last) && U.met(s, last) ? last : U.universes.find(u => U.met(s, u));
    const where = world ? U.landmark(world).name : 'the other side of the Rift';
    const choices = [
      { key: 'watch', label: 'Take the first watch', reply: ['“Can you take over at dawn?”', 'Your sister shakes her head. “Market day. I can do noon.”', 'You cross out dawn. A third hand fills the gap.'], later: 'You were asleep at the desk by noon. I left the pears in your coat.' },
      { key: 'ask', label: 'Ask her when she’s free', reply: ['“Tonight. Until the bread rises.”', 'By midnight three people have written their names below hers. At the first smell of yeast she puts down the pen.'], later: 'The loaf came out crooked. First time in years I got to eat the heel hot.' }
    ];
    return { lines: ['A request from ' + where + '. “We need somebody to keep the crossing lit. How long can you stay?”', 'There’s room for a dozen names.'], choices,
      answered: choices.find(c => U.seen(s, 'relief:' + c.key)) };
  }
  root.AVBeats = { relief, scenes, pending, mark, hint, approach };
})(typeof window !== 'undefined' ? window : globalThis);
