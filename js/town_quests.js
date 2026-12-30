/* Two linked quests for each main town past Willowmere, added to the same lookup as js/willowmere_quests.js.
 * Pure data (runs in Node). Three things are new next to Willowmere's quests:
 *   after: [i, …]   this step opens once those steps are done
 *   talk            a step finished by speaking to a townsperson; `ask` lets them check what the player worked out.
 *                   A wrong answer earns a hint and can be tried again.
 *   reward.items    items for the Bag
 * World sites use walking distance from that town's gate (js/world.js places them after Willowmere's, which must not move).
 * Godot: the same Quest Resources as Willowmere, with `after` as an int array. */
(function (root) {
  'use strict';
  const WQ = root.AVWillowmere;

  const giver = (region, npc, name) => ({ region, npc, name, map: `town:${region}` });
  const givers = {
    qasim: giver(1, 't1n0', 'Trader Qasim'), rhea: giver(1, 't1n2', 'Guard Rhea'),
    tove: giver(2, 't2n0', 'Fisher Tove'), brynja: giver(2, 't2n1', 'Old Brynja'),
    raz: giver(3, 't3n0', 'Dockhand Raz'), moss: giver(3, 't3n3', 'Old Moss'),
    ashling: giver(4, 't4n3', 'Ashling'), ode: giver(4, 't4n0', 'Gravekeeper Ode'),
    orin: giver(5, 't5n4', 'Sage Orin'), dov: giver(5, 't5n1', 'Pilgrim Dov'),
  };

  const trail = (label, distance, lore, after = []) => ({ kind: 'clue', label, distance, lore, after });
  // `at` reuses the tile of an earlier quest's step, for coming back to the same place
  const again = (label, at, lore, after = []) => ({ kind: 'clue', label, at, lore, after });
  const spot = (label, x, y, lore, after = []) => ({ kind: 'clue', label, x, y, lore, after });
  const fight = (label, distance, level, enemies, after = []) => ({ kind: 'fight', label, distance, level, enemies, after });
  const cache = (label, distance, lore, item, count, after = []) => ({ kind: 'cache', label, distance, lore, item, count, after });
  const talk = (npc, label, after, lines, ask, lore) => ({ kind: 'talk', npc, label, after, lines, ask, lore });
  const yes = (label, reply) => ({ label, reply, right: true }), no = (label, reply) => ({ label, reply });
  const quest = (name, giver, requires, dialogue, objectives, reward) => ({ name, giver, requires, dialogue, objectives, reward });

  const quests = {
    // ---- Sunscar: a road with one well too many
    'nine-wells': quest('Nine Wells', 'qasim', [], [
      'There are eight wells on the temple road. I’ve paid for the buckets, so I know. But every driver this month has sworn to me there are nine. Go and count for me, would you?',
      'Eight stones, eight wells. Look at the last stone, and at whatever comes after it. Then ask Sefu. He walked that road before it was a road.',
      'A fake well. So a tired driver counts nine, thinks he’s one ahead, and rolls straight past the last real water. That isn’t a mistake. Somebody did that.',
    ], [
      trail('Eighth well stone', 10, 'Eight cuts in the stone, worn smooth by hands. Under them is a ninth, so fresh it catches your thumbnail.'),
      trail('A well with no bucket', 17, 'A neat stone rim, and a neat coil of rope. You drop a pebble in and hear it land straight away. The hole is about as deep as your ankle.'),
      talk('t1n3', 'Tell Old Sefu what you found', [0, 1], ['Nine, is it? I walked that road for forty years and drank from eight. So tell me, clever feet. What’s the ninth one?'], [
        no('A well that dried up', 'A dry well is still a hole, child. How deep did you say your pebble went?'),
        yes('Something built to look like a well', 'Ha! A rim and a rope and no water. It isn’t there to be drunk from. It’s there to be counted.'),
        no('A mirage', 'You put your hand on the rim, didn’t you? I never met a mirage with corners.'),
      ], 'The ninth well was built to be counted, so drivers would pass the eighth without filling up.'),
    ], { gold: 130 }),
    'the-ninth-well': quest('The Ninth Well', 'rhea', ['nine-wells'], [
      'Qasim told me. There’s a crew parked past that sham well selling water at ten times the price to people who’ve run dry. I can’t leave my post. You can.',
      'Deal with the water sellers first. Then come and find Nadia. She said something about that patch of sand that I can’t get out of my head.',
      'We dug where you marked it, only to fill the thing in. We hit water at dusk. So there are nine wells after all. The drivers were right. They were just early.',
    ], [
      fight('Water sellers’ camp', 23, 7, [{ name: 'Dune Tout', cls: 'RANGER', element: 'RANGED' }, { name: 'Cask Guard', cls: 'TANK', element: 'EARTH' }]),
      talk('t1n4', 'Ask Nadia about the sand', [0], ['You’ve been out by the false well? I hung a wet cloth on that rim once, waiting for the caravan. It took all day to dry. Everywhere else takes an hour. Why would that be?'], [
        no('The rim gives shade', 'It’s knee-high! It wouldn’t shade a cat.'),
        yes('The ground under it is damp', 'That’s what I think. I hang cloth all day, and nobody ever asks me about cloth. Go and put your hand in the sand!'),
        no('It was a cooler day', 'In Sunscar? Bless you.'),
      ], 'Nadia’s cloth dried slowly on the false rim. The air there is damp.'),
      again('Damp sand under the rim', ['nine-wells', 1], 'You dig with both hands. An elbow down, the sand turns dark, then cold, then sticks to your fingers. Whoever built the false well never thought to check.', [1]),
    ], { gold: 210, items: { potion: 2 } }),

    // ---- Rimehold: a light on the lake, a bowl on the table
    'lamp-on-the-ice': quest('The Lamp on the Ice', 'tove', [], [
      'There’s a lamp out on the lake, most nights. It goes out slowly, it stops a while, and it comes back slowly. The young ones say it’s a ghost. I say ghosts don’t need lamps. Have a look, will you?',
      'Start with the marks on the lake ice, right here in town. Then try the shore outside the gate. Sten walks the late round, so he’ll want to hear what you make of it.',
      'Brynja! At her age, on that ice, in the dark. And there’s me telling everyone it was the ghost of a fisherman. Don’t tell her I said fisherman.',
    ], [
      spot('Marks on the lake ice', 22, 15, 'Small boots, close together, the left one dragging a little. They go out and come back along the same line, night over night, until it’s nearly a path.'),
      trail('Burned-out wick', 11, 'It’s a wick, trimmed short by someone careful. The oil on it smells of juniper and, very faintly, of soup.'),
      talk('t2n2', 'Tell Guard Sten who carries the lamp', [0, 1], ['I see that light every night and I’ve never once caught it. By the time I’ve got my boots on it’s home again. So who is it?'], [
        no('One of the children', 'Liv’s asleep by six, and she stamps. You said those prints were careful.'),
        no('Fisher Tove', 'Tove’s boots are like barrels. And he’d have sung.'),
        yes('Old Brynja', 'The left foot. The juniper. The soup. I’ve walked past her door every night for ten years wondering why the kettle was still warm.'),
      ], 'Old Brynja carries the lamp out onto the lake each night and brings it home again.'),
    ], { gold: 170 }),
    'one-bowl-too-many': quest('One Bowl Too Many', 'brynja', ['lamp-on-the-ice'], [
      'So you’ve found me out. My brother Ebbe went over the lake thirty winters ago, in a white-out, to fetch some people off the ridge. I said I’d keep a lamp out so he’d find the shore. I never said for how long. Would you look for his hut? My hip won’t do the hill.',
      'The hut’s under the drifts beyond the gate. If he left it, he’d have left word. He never could leave a room without explaining himself.',
      'Four people. He walked four people home by my lamp, and went back up in case there was a fifth. Well, that’s Ebbe. I’ll keep the lamp out, then. Somebody’s always still walking. And I’ll keep setting the bowl, only tonight you’re sitting at it.',
    ], [
      cache('Hut under the drift', 16, 'There’s a table laid for two, and a carved spoon with an E on it. A note reads: “Ice too loud. Taking them round by the ridge. If the lamp’s lit I’ll see it from up there.”', 'potion', 2),
      fight('Wolves on the ridge path', 23, 12, [{ name: 'Ridge Wolf', cls: 'ASSASSIN', element: 'ICE' }, { name: 'Drift Wolf', cls: 'FIGHTER', element: 'ICE' }], [0]),
      trail('Ridge cairn', 27, 'It’s a tall cairn, one stone for everyone who has passed. The lowest are the oldest, and scratched on the first are four sets of initials and a drawing of a lamp.', [1]),
      talk('t2n4', 'Ask Scholar Arvid about the cairn', [2], ['Four sets of initials, that winter? Wait, it’s in the rescue roll. “Four came down from the ridge at dawn. Said a man had led them toward a light, then turned back up.” There’s no name. There’s only a gap where one should be. Do you know what goes there?'], [
        yes('Ebbe, Brynja’s brother', 'E, B, B, E. There. It’s been thirty years, and it fits the gap exactly. You should be the one to tell her.'),
        no('Nobody knows', 'Somebody does. There was a spoon in that hut, wasn’t there?'),
      ], 'Ebbe led four people off the ridge by the light of Brynja’s lamp, then went back for more.'),
    ], { gold: 270, items: { potion: 1, orb: 1 } }),

    // ---- Neon Harbor: a crane that works a shift nobody is on
    'the-empty-shift': quest('The Empty Shift', 'raz', [], [
      'You see the blue crane? She works two till four in the morning. She swings, drops, lifts and swings back. Only there’s no two-till-four shift. I make up the board, and I’ve never put anyone on it. Go and see what she’s up to.',
      'Look at the crane’s log, down on the quay. Then find where she’s drawing her power. Kiko loses her lights every night at two, so she’ll have an opinion.',
      'She lifts nothing, twelve times a night, and she puts it in the harbor. I’ve worked with people like that. But a crane doesn’t get bored. Something told her to.',
    ], [
      spot('Crane log', 21, 8, 'Twelve lifts between two and four, every night. OPERATOR is blank. LOAD is zero, twelve times. The hook is wet and there’s weed on it.'),
      trail('Spliced power line', 11, 'An old cable, patched into a new one with great care. The tag on the old end reads HARBOR WORKS, TIDE DUTY. It’s older than the streetlights.'),
      talk('t3n1', 'Tell Vendor Kiko what the crane lifts', [0, 1], ['Two o’clock, and there go my lights. I’ve sold batteries by candle, do you know how that looks? You’ve seen the log. What’s it hauling that’s so important?'], [
        no('Smuggled freight', 'With a load of zero? Those would be some very thin smugglers.'),
        yes('Nothing. It dips an empty hook in the water', 'Hm. So it’s not carrying. It’s pulling at something down there, twelve times. Tide duty. Old Moss used to say those words in his sleep. He naps on my stall.'),
        no('It’s testing itself', 'Every night, for years? And it needs weed on the hook for that?'),
      ], 'The crane lowers an empty hook into the harbor twelve times each night, on an old order called tide duty.'),
    ], { gold: 210 }),
    'tide-at-the-door': quest('Tide at the Door', 'moss', ['the-empty-shift'], [
      'Tide duty. Nobody’s said that to me in thirty-one years. There’s a gate under this quay. It wants lifting twelve notches every night or the tide comes up the street and in at my door. We taught the crane to do it, the week before they let us all go. I thought they’d switched it off.',
      'Somebody’s been cutting copper off the old line. If they cut one more yard there’ll be boats on the flyover. See to them, look in on the winch, and then talk to Juno. She’ll want to pull the plug. They always do.',
      'It’s on the shift board, is it? Two till four, Tide Duty. I taught it that lift by hand, you know, the first hundred times. It kept coming in. All that time it just kept coming in to work.',
    ], [
      fight('Copper strippers', 18, 17, [{ name: 'Copper Stripper', cls: 'FIGHTER', element: 'ELECTRIC' }, { name: 'Line Cutter', cls: 'ASSASSIN', element: 'SWORD' }]),
      trail('Tide gate winch', 24, 'A winch as tall as you are, wet to the twelfth notch. Every tooth is polished. Beside it, painted by hand: IF YOU CAN READ THIS, IT’S STILL HOLDING.', [0]),
      talk('t3n2', 'Settle the crane with Guard Juno', [1], ['So there’s an unlicensed machine on my quay, drawing power it doesn’t pay for, with nobody at the controls. Regulations say I pull the plug. Tell me why I shouldn’t.'], [
        no('Pull it. Rules are rules', 'And at four o’clock, when the tide’s in Moss’s kitchen? Try again. I’d like to be talked out of this.'),
        yes('It holds the tide back. Put it on the board', 'If it’s on the board it isn’t unlicensed. It’s staff. Fine. Two till four. What do I write under “name”? …Blue. I’ll put Blue.'),
        no('Nobody would notice', 'I’d notice. Noticing is the job.'),
      ], 'The crane lifts the tide gate that keeps the harbor from flooding. Juno has put it on the shift board.'),
    ], { gold: 330, items: { orb: 1, elixir: 1 } }),

    // ---- Gloamhaven: a bell, and somebody answering it
    'somebody-knocking': quest('Somebody Knocking', 'ashling', [], [
      'You’ll listen, won’t you? Everyone else says it’s the wind. When the town bell hums, it’s not humming by itself. It’s humming after something. Somebody’s knocking underground, I know it. Go and put your hand on things.',
      'Try the bell at the top of the lane, and then the low stones outside the gate. Don’t listen with your ears. Then go and tell Sister Vale, because she’ll have to believe you. You’re tall.',
      'It’s real? It’s a real call? I’ve been saying goodnight to it since I was six. I only did it to be polite.',
    ], [
      spot('The town bell', 16, 6, 'The rope is tied off and furred with dust. No one has rung this. Even so, the bronze hums under your palm. It’s faint and regular, half a beat behind something else.'),
      trail('The low stones', 10, 'You lie down with your cheek on the rock. Knock, knock, knock. Then nothing, for one long breath. Knock, knock, knock. Then nothing again.'),
      talk('t4n1', 'Describe the knocking to Sister Vale', [0, 1], ['Ashling again? That child and her knocking. …You heard it as well. All right. Tell me exactly. How does it go?'], [
        no('One slow knock, like a toll', 'That would be a funeral bell, and I ring those myself. Go over it again. Was there a gap?'),
        yes('Three knocks, then a pause', 'Oh. That’s not a haunting. That’s the diggers’ call. My grandfather’s crew used it when a tunnel came down. Three and a pause. It means “still here”.'),
        no('There’s no pattern', 'You felt it through the stone, didn’t you? Count it on your fingers.'),
      ], 'Three knocks and a pause is the old diggers’ call. It means “still here”.'),
    ], { gold: 250 }),
    'still-here': quest('Still Here', 'ode', ['somebody-knocking'], [
      'The lower galleries fell in when my father was a boy. Eleven were lost. I keep their stones. And now Vale tells me somebody’s down there ringing for an answer. If I’ve had flowers on an empty grave all this time I’ll be furious. Go and see. Please.',
      'There’s an old stair past the gate, and things have nested in it. Beyond that there’s an arch. If you find a way to call back, ask Hester how it’s done. Then use the bell.',
      'They sent up a list of names, eleven families’ worth. They thought it was us who’d been buried. Every night for sixty years they’ve been ringing to see if we were all right. I’ve never been so glad to be wrong about my work.',
    ], [
      fight('The choked stair', 17, 22, [{ name: 'Stair Creeper', cls: 'ASSASSIN', element: 'DARK' }, { name: 'Cellar Rot', cls: 'HEALER', element: 'ROT' }]),
      trail('The blocked arch', 22, 'A hand bell hangs on this side of the rubble, and through a gap you can see the hook for its twin. Chalk tallies cover the wall. The newest one is from last night. The dust on it is still settling.', [0]),
      talk('t4n4', 'Ask Old Hester for the answering ring', [1], ['Mother taught me both halves. She said one was for the lost and the other was for the finders, and never to mix them up. They ring three, for “still here”. What do you suppose we ring back?'], [
        no('Three, the same as theirs', 'Then you’re only asking them the question back! They’d be there till doomsday, the pair of you.'),
        yes('Three, and then one more', 'Three for “still here”. And one for “so are we”. Go on up, quick, before I get silly about it.'),
        no('Ring until they stop', 'That’s the fire bell, dear. You’d empty the town.'),
      ], 'The answer to three knocks is three and one more: “still here”, and “so are we”.'),
      spot('Ring the town bell', 16, 6, 'You untie the rope. Three. A breath. One. The sound goes down through the hill and nothing comes back, for so long that you start to tie the rope up again. Then, from under your feet, there are bells. Dozens of them, all out of time, nobody waiting for anybody.', [2]),
    ], { gold: 390, items: { orb: 2, elixir: 1 } }),

    // ---- Starfall Sanctum: one hour that only half the town has
    'one-hour-apart': quest('One Hour Apart', 'orin', [], [
      'I have two clocks. They’re the same maker and the same oil, and I wind them with the same hand. Each night they part company by exactly one hour, and by morning they agree again. I’ve taken both of them to pieces twice. Would you look at them with somebody else’s eyes?',
      'West clock, east clock, either side of the court. Then have a look at the pilgrim steps outside the gate. When you’ve an idea, try it on Lys. She has a way of making wrong ideas feel it.',
      'It’s not the clocks that disagree. It’s the evening. There’s an hour in it that only half the town gets. I find I’m relieved. I’d started to take it personally.',
    ], [
      spot('The west clock', 9, 9, 'There’s dust on the case, and it’s a night’s worth. The hand has a tiny scratch at nine o’clock, where it has stopped and started again a great many times.'),
      spot('The east clock', 22, 9, 'It’s the same case, and the same scratch at nine. But there are two nights’ dust on this one.'),
      trail('Pilgrim steps', 11, 'One step has fresh mortar on it, still wet. Next to it lies a trowel, a lunch, and a candle burned exactly one hour down. There’s nobody about.'),
      talk('t5n0', 'Tell Oracle Lys which clock is wrong', [0, 1, 2], ['Orin’s clocks. I hear them through the wall, arguing. You’ve looked at both. Which one’s wrong?'], [
        no('The west clock is slow', 'My star chart agrees with the west clock, right up to nine. Try again.'),
        no('The east clock is fast', 'It has two nights’ dust on it, you said. A fast clock doesn’t gather dust any quicker.'),
        yes('Neither. The hour itself is happening twice', 'Yes. At nine o’clock the night takes a step back and does the hour again, and only some of us are carried along. Now ask yourself who’s been working through it.'),
      ], 'Each night at nine, one hour happens twice for part of the Sanctum.'),
    ], { gold: 290 }),
    'the-hour-between': quest('The Hour Between', 'dov', ['one-hour-apart'], [
      'I’ll be honest with you, I’m tired. I mend a step, and I sit down to look at it, and it’s broken again. I came up for a blessing and I thought I’d stay a week to help. How long have I been here? Nobody’ll quite say. Would you look at that step for me?',
      'It’s the loose one on the pilgrim road, past the gate. And Nim’s been following me about with a jar. I’d ask what’s in it, but I’m always just about to finish.',
      'I slept, all night, straight through. And this morning the step held. I stood on it for a good while. I don’t know what a pilgrim’s supposed to do once he’s arrived. Breakfast, I think. Would you like some breakfast?',
    ], [
      again('The loose step', ['one-hour-apart', 2], 'There’s fresh mortar on dry mortar, on older mortar under that. There must be two hundred layers. Every one of them has the same thumbprint in it.'),
      talk('t5n3', 'Ask Child Nim about the jar', [0], ['I found a button behind the tower! I found it yesterday as well. And the day before. It’s always the same button, and it’s always warm. I’ve got two hundred and five. Whose do you think they are?'], [
        no('They fell off a star', 'I thought that! But they’ve got thread on them. Stars don’t have thread.'),
        yes('Pilgrim Dov’s, from the same coat', 'He’s only got one coat! So he loses it, and then it’s not lost yet, and then he loses it again. …He’s been doing the same hour, hasn’t he? He doesn’t know.'),
        no('Sage Orin’s', 'He uses pins. He sat on one once. I learned a word.'),
      ], 'Nim has 205 copies of the same button. Dov has been living one hour over and over.'),
      fight('The Borrowed Hour', 24, 28, [{ name: 'The Borrowed Hour', cls: 'MAGE', element: 'TIME', hpMult: 0.8 }], [1]),
      spot('Set the clocks together', 9, 9, 'You stop the west hand at nine, and Orin stops the east. “On three,” he says, and then, “We’ve never had a three before.” Both clocks strike. A minute passes. Then, for the first time in a long while, so does another one.', [2]),
    ], { gold: 450, items: { elixir: 2 } }),
  };

  Object.assign(WQ.givers, givers);
  Object.assign(WQ.quests, quests);
  WQ.entries.push(...Object.entries(quests));
  root.AVTownQuests = { givers, quests, entries: Object.entries(quests) };
})(typeof window !== 'undefined' ? window : globalThis);
