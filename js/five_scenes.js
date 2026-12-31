/* What happens at each step of a world's trail (js/five_worlds_data.js `level.steps`), as scenes for js/scene_player.js.
 * Pure data, in the step format of js/site_scenes.js: 'enter', 'spring', 'say', 'note', 'jolt', 'ask', 'act', 'edge', 'gift', 'fight'.
 * Keys are '<world>:<step>'. A step with no scene here only reads its lines. A scene that ends in a fight is done when the fight
 * is won; what comes after the fight is the fight step's own `after`.
 * `rise`: levels above the rift's own level, so a trail gets harder as it goes. `boss`: the first foe is one.
 * `joins`: who is free once the step is done, and joins the party (a key of RECRUITS in js/data.js). Everybody who is freed joins,
 * and never two in one step: each gets a moment, and a stretch of the trail beside you. 'aside' is a line from somebody already in the
 * party; it is left out while they sit on the bench, so nothing the player needs may stand only there.
 * Anchors is the first world written out.
 * Godot: a Resource per scene, like the others. */
(function (root) {
  'use strict';
  const enter = (...who) => ['enter', ...who], leave = (...who) => ['leave', ...who], spring = who => ['spring', who], say = (who, line) => ['say', who, line];
  const note = line => ['note', line], jolt = sound => ['jolt', sound], edge = ['edge'];
  const ask = (who, line, ...replies) => ['ask', who, line, ...replies], act = (prompt, hit, miss) => ['act', prompt, hit, miss];
  const gift = (item, count = 1) => ['gift', item, count], aside = (who, line) => ['aside', who, line], fight = (foes, after = []) => ['fight', foes, after];

  const scenes = {
    // ================================================================ Anchors: the trail of Amnus and Raiz
    'anchors:mark': { cast: { tolo: ['npc_boy', 'Tolo'], venn: ['npc_oldman', 'Old Venn'] }, steps: [
      note('A red feather, pinned under a stone. The cord on your wrist goes tight.'),
      enter('tolo'), say('tolo', 'Don’t touch it! The big one said nobody touches it till somebody comes with red on them.'),
      say('tolo', '…Oh. You’ve got red on you.'),
      ask('tolo', 'Are you with them? The two who came through?',
        ['I’m looking for them.', [say('tolo', 'Everybody is. The loud one owes my mum for a net.')]],
        ['Who were they?', [say('tolo', 'One’s wide as a door and talks to the drums. The other one never made a sound. I checked. I threw a nut.')]]),
      enter('venn'), say('venn', 'They went up to Horn Ridge, to ask Mother Gorun for the road. Nobody asks Mother Gorun for anything.'),
      jolt('thud'), note('Far off north-west, something very large rolls over in its sleep. The drums in Junbari answer by themselves.'),
      say('venn', 'Hear that? She let them through. The bars on her den are down. Don’t go alone. …You’re going alone. Take this, then.'),
      gift('potion', 2), leave('tolo', 'venn'),
    ] },
    'anchors:horn': { rise: 1, boss: true, cast: { gorun: ['en_Thornback Boar', 'Mother Gorun'], cub1: ['en_Wyrmling', 'Den Cub'], cub2: ['en_Wyrmling', 'Den Cub'] }, steps: [
      note('A horn, carved with a ship on the rocks, set down in the middle of a nest the size of a house.'),
      note('The nest is warm.'), jolt('thud'), spring('gorun'), enter('cub1', 'cub2'),
      act('Stand still!', [note('You don’t move. She breathes you in, cord and all, and for a moment she looks for somebody behind you.'), note('There isn’t anybody. She doesn’t like that.'), edge], [note('You step back. It’s the wrong thing. Everything in the den is looking at you now.')]),
      fight([['gorun', 'MONSTROSITY', 'EARTH'], ['cub1', 'FIGHTER', 'NATURE'], ['cub2', 'FIGHTER', 'NATURE']], [
        note('She sits down, hard, and the whole den jumps. The cubs climb onto her and pretend they won.'),
        note('She pushes the horn to you with her nose. Two people stood here before you and she let them walk. One of them stood very still.'),
        note('You blow it once. A long way south-west, a ship’s bell answers. The palisade at Karg’s Hold is open.'), gift('herb', 1),
      ]),
    ] },
    'anchors:bell': { rise: 2, boss: true, cast: { karg: ['en_Bandit King Gorran', 'Warlord Karg'], hand: ['en_Hill Bandit', 'Deckhand'], shot: ['en_Bandit Archer', 'Harpooner'] }, steps: [
      note('A red feather under a stone, on the deck of a ship that will never float again.'),
      jolt('zip'), spring('hand'), enter('shot', 'karg'),
      say('karg', 'Third one this month. First two took my chart. What are you here to take?'),
      ask('karg', 'Well?',
        ['Only where they went.', [say('karg', 'Ha! “Only.” That’s the dearest thing aboard.')]],
        ['The chart was yours?', [say('karg', 'I stole it fair. The quiet one stole it fairer. I’m still sore.'), edge]]),
      say('karg', 'Tell you what. Beat my crew and I’ll remember it for free.'),
      fight([['karg', 'SWORDSMAN', 'WATER'], ['hand', 'FIGHTER', 'PHYSICAL'], ['shot', 'RANGER', 'RANGED']], [
        say('karg', 'Enough! Enough. You hit like the big one. Sit down, you’re dripping on my ship.'),
        say('karg', 'They went out over Chain Keys, to the cave that sings. The big one kept asking after a girl. Couldn’t tell me her name. Couldn’t tell me her face. Got angry about it.'),
        say('karg', 'The quiet one just kept looking at the door, like someone was late.'),
        note('Out on the keys, a grate over a sea cave has been lifted.'), gift('potion', 2),
      ]),
    ] },
    'anchors:mask': { rise: 3, joins: 'amnus', cast: { a: ['en_Shade Stalker', 'Drowned Singer'], b: ['en_Shade Stalker', 'Drowned Singer'], c: ['en_Chrono Wraith', 'Choir Master'], amnus: ['npc_captain', 'Amnus'] }, steps: [
      note('A mask of dark wood on the wreck, soaked through. It’s one of a pair.'),
      note('The cave is singing. Somebody very large is sitting in the shallows with a hammer across his knees, singing along. His eyes are open. He doesn’t see you.'),
      jolt('light'), enter('a', 'b', 'c'),
      act('Don’t sing back!', [note('You bite your tongue. The song trips over the gap where your voice should be.'), edge], [note('One note gets out of you before you can stop it. They turn, all together, pleased.')]),
      fight([['c', 'MAGE', 'WATER'], ['a', 'ASSASSIN', 'DARK'], ['b', 'ASSASSIN', 'DARK']], [
        note('The song stops in the middle of a word. One voice carries on alone for a bit, badly, and then notices.'),
        enter('amnus'), say('amnus', '…and a barrel for the — oh. Hello! How long was I…? My beard’s wet. Why’s my beard wet?'),
        say('amnus', 'That was my city’s birthday song. Nobody’s left who knows that song. So when they sang it, I sat down.'),
        ask('amnus', 'You’ve got a red cord on. Where’d you get a red cord?',
          ['It was my sister’s.', [say('amnus', 'Your sister’s. Huh. Huh! Somebody used to laugh at my drumming. Just now, when you said that, I could hear it.')]],
          ['Do you know it?', [say('amnus', 'No. Yes? Somebody used to laugh at my drumming. I don’t know why I’m telling you that. It’s the cord.')]]),
        say('amnus', 'Raiz went for the other mask, to buy me back with it. On his own. He’ll say he was being sensible.'),
        say('amnus', 'Right. I’m Amnus, that’s my hammer, and I’m coming with you.'),
        note('The mask turns in your grip, the way a needle does. East, under the trees. Whatever kept Root Hollow shut is letting go.'), gift('herb', 1),
      ]),
    ] },
    'anchors:twin': { rise: 4, cast: { idol: ['en_Moss Sprite', 'Root Warden'], s1: ['en_Moss Sprite', 'Mask Sprite'], s2: ['en_Moss Sprite', 'Mask Sprite'], amnus: ['npc_captain', 'Amnus'] }, steps: [
      note('The other mask, on a stump in front of the idol. Dry, this one, and warm.'),
      aside('amnus', 'He was here. See that? No footprints at all. That’s how you know.'),
      note('The idol has a face with nothing on it, and two hooks.'),
      ask(null, 'There are two hooks, and you’re holding two masks.',
        ['Hang both.', [note('They fit. The idol looks north with both of them, at one place.'), jolt('thud'), note('Then the roots notice what you did.'), edge]],
        ['Keep them.', [note('You put them in your coat. The roots notice that too.'), jolt('thud')]]),
      spring('idol'), enter('s1', 's2'),
      fight([['idol', 'TANK', 'NATURE'], ['s1', 'MAGE', 'POISON'], ['s2', 'HEALER', 'LIFE']], [
        note('The roots go slack. The little ones run off with their faces on sideways.'),
        aside('amnus', 'So he got the mask, and didn’t come back with it. He always comes back. He’s annoying about it.'),
        note('Both masks look north now, whichever way you hold them: at Ozhar’s Seat.'),
        note('The ring of masks there has turned to let you through.'), gift('potion', 2),
      ]),
    ] },
    'anchors:end': { rise: 5, boss: true, joins: 'raiz', cast: { ozhar: ['en_Psi Agent', 'Grand Ozhar'], m1: ['en_Seraph Sentinel', 'Mask Guard'], m2: ['en_Seraph Sentinel', 'Mask Guard'], amnus: ['npc_captain', 'Amnus'], raiz: ['npc_scholar', 'Raiz'] }, steps: [
      note('A stone chair in a ring of masks. Somebody is sitting in it who was not there a breath ago.'),
      enter('ozhar'), say('ozhar', 'One came to my seat before you, very quietly, and asked where a girl went. I asked him her name. He could not say it. I am keeping him until he can.'),
      aside('amnus', 'RAIZ! You in there? Knock if you’re being sensible!'),
      say('ozhar', 'And you, with her thread on the wrist, and the same hole where the name should be. Sit. There is room.'),
      ask('ozhar', 'Or tell me her name, and you may both walk.',
        ['I don’t know it.', [say('ozhar', 'Honest. That is rarer than you would think. It does not open the door.')]],
        ['Let him go.', [say('ozhar', 'Everything here is tied to something. I only checked the knots.')]]),
      jolt('thud'), enter('m1', 'm2'),
      fight([['ozhar', 'TACTICIAN', 'PSYCHIC'], ['m1', 'TANK', 'LIGHT'], ['m2', 'TANK', 'LIGHT']], [
        say('ozhar', 'So. The thread holds without the name. I did not know it could.'),
        note('The door behind the seat comes open like a held breath. Someone is standing just inside, who had already picked the lock.'),
        enter('raiz'), say('raiz', 'I could have left an hour ago.'),
        note('He looks at your wrist, and stops.'),
        say('raiz', 'I had her name when I came in. I’m careful with names. I’d written it down.'),
        note('He opens his hand. There’s a red feather in it, and a strip of paper with nothing on it.'),
        say('raiz', 'So I stayed to look for it. That isn’t what adventurers do. They don’t get stuck behind a door.'),
        ask('raiz', 'You can say it. I was a poor choice for this.',
          ['You’re a real adventurer.', [note('He doesn’t say anything for a while.'), say('raiz', '“You’re one of us.” Somebody told me that once. In just that voice. It was her. That’s all I have, but it was her.')]],
          ['You’re one of us.', [note('He goes completely still.'), say('raiz', 'Somebody told me that once. Those words. It was her. That’s all I have, but it was her.')]]),
        aside('amnus', 'He’s crying. He’ll say it’s the leaves.'),
        say('raiz', 'The others went on in pairs, through the other rifts. One of them may still have the name. I’d like to come and ask.'),
        note('The cord pulls once, gently, then rests. This is as far as the trail goes in Anchors for now.'), gift('herb', 2),
      ]),
    ] },

    // ---- Sinners (Celesto). You are branded on arrival and have ten days. Lunarion carries a town's marks by Substitution; Gog is reading
    // the Tenets line by line. Shabach strolls about Gloria: lively, charming, and no idea what any of it costs. Lore: docs/SINNERS_LORE.md.
    // Not a step: what comes when the brand's last day is over (`clock` of the level).
    'sinners:judgment': { cast: { judge: ['en_Flame Cultist', 'Cruci Judge'], j1: ['en_Seraph Sentinel', 'Light Bearer'], j2: ['en_Seraph Sentinel', 'Light Bearer'] }, steps: [
      note('The Wheel’s hand comes down on the last mark. You hear it from wherever you are.'),
      enter('judge', 'j1', 'j2'), say('judge', 'Your days are spent, Sinner. Judgment is final.'),
      act('Stand your ground!', [note('You don’t run. That seems to be new to them.'), edge], [note('There is nowhere on this road to run to.')]),
      fight([['judge', 'TACTICIAN', 'LIGHT'], ['j1', 'TANK', 'LIGHT'], ['j2', 'TANK', 'LIGHT']], [
        note('Their staves break like anything else. Under the gold they are Shafir.'),
        note('It buys you one more day on the Wheel, and no more than that.'), gift('herb', 1),
      ]),
    ] },
    'sinners:brand': { cast: { harl: ['npc_guard', 'Cruci Harl'], mercy: ['npc_girl', 'Mercy Vane'] }, steps: [
      note('A red feather, wedged under a lamp bracket. Below it somebody has scratched a row of strokes, counted them, and added one more.'),
      enter('harl'), say('harl', 'Stand still, stranger. Let the light look at you.'),
      jolt('light'), note('Something writes itself on the back of your hand, beside the cord. Ten short strokes. It doesn’t hurt. It’s only heavy.'),
      say('harl', 'There. Now you’re one of ours. Ten days by the Wheel, no more, no less.'),
      ask('harl', 'You may ask one thing, Sinner.',
        ['What did I do?', [say('harl', 'You broke a Tenet. All are equal, so we don’t trouble about which.'), say('harl', 'The mark weighs who you’ve stood beside, too. You’ve stood beside somebody.')]],
        ['How do I pay?', [say('harl', 'In Shafir, to the same weight. It’s out in the dark lands, inside the demons. They don’t hand it over.')]]),
      enter('mercy'), say('mercy', 'A tall man came through. He took the marks off half our street. He just held out his arm and said the word.'),
      say('harl', 'Substitution. It is lawful. The burden passes fully, the innocent are cleared, and the bearer is bound.'),
      say('harl', 'Forty-one marks on one man. He walked out of that gate nine days ago.'),
      note('Nine days ago. The cord pulls out toward the dark. Down the road, the bars on an old way underground come up.'),
    ] },
    'sinners:shafir': { rise: 1, cast: { kiln: ['en_Magma Golem', 'Kiln Demon'], h1: ['en_Cinder Hound', 'Shafir Hound'], h2: ['en_Cinder Hound', 'Shafir Hound'] }, steps: [
      note('Beds cut in the rock, row on row. In the middle a demon is asleep on a heap of something that glows like coals under water.'),
      note('Somebody has set stakes round it for a fight. Four places to stand. Three have been stood in.'),
      enter('kiln', 'h1', 'h2'),
      act('Take the empty place!', [note('You step into the fourth place. The ring closes. Whoever planned this fight planned it with you in it.'), edge], [note('It wakes before you get there.')]),
      fight([['kiln', 'MONSTROSITY', 'FIRE'], ['h1', 'FIGHTER', 'FIRE'], ['h2', 'FIGHTER', 'FIRE']], [
        note('It comes apart into light, and a lump the size of a fist. Shafir. It’s warm, and it hums the wrong note.'),
        note('The mark on your hand eases a little. Not enough.'),
        note('Cut into the stake at the fourth place: HELD FOR, and then nothing. Whoever cut it didn’t have the name.'), gift('potion', 1),
      ]),
    ] },
    'sinners:offer': { rise: 2, joins: 'lunarion', cast: { remit: ['en_Chrono Wraith', 'Remit'], u1: ['en_Shade Stalker', 'The Unpaid'], u2: ['en_Shade Stalker', 'The Unpaid'], lunarion: ['npc_captain', 'Lunarion'] }, steps: [
      note('Bones in rows under a painted wall. A man is kneeling among them with his sleeves rolled. Both his arms are black with strokes, to the shoulder.'),
      note('Something is crouched in front of him, talking low, like a clerk.'),
      enter('remit', 'lunarion'), say('remit', 'Forty-one marks, serpent king, and one day in hand. You can’t kill enough of us by tomorrow. You have counted. I watched you count.'),
      say('remit', 'So here is my offer. I am Shafir enough to pay all of it, and I’ll walk to the scales myself. I only want one thing you carry.'),
      say('remit', 'Hala. Every hour of her. You would be clean, and you wouldn’t even know what it had cost.'),
      note('He doesn’t answer. He is looking at the ground on his left, where nobody is standing.'),
      ask('', 'There is a place on his left.',
        ['Stand in it.', [note('You stand in it. He lets go of a breath he has been holding for nine days.')]],
        ['“He isn’t alone.”', [note('The thing turns its head all the way round to look at you.')]]),
      say('lunarion', 'I refused that bargain once before, from something a great deal bigger than you.'),
      enter('u1', 'u2'),
      fight([['remit', 'MAGE', 'DARK'], ['u1', 'ASSASSIN', 'DARK'], ['u2', 'ASSASSIN', 'DARK']], [
        note('It pays after all. What is left of it is Shafir, and a good deal more than it claimed.'),
        say('lunarion', 'Forty-one, and some over. It lied about its own weight, so that the price would look fair.'),
        note('The strokes run off his arms like ink in rain. The ones on your hand stay.'),
        say('lunarion', 'I plan every fight for one more sword than I have. My captains think it’s a superstition.'),
        ask('lunarion', 'And you stood exactly there. Who taught you to stand there?',
          ['Nobody. It felt right.', [say('lunarion', 'No. Somebody stood there before you, and stood like that. I built my whole line round her, and I can’t see her face.')]],
          ['My sister, maybe.', [say('lunarion', 'A sister. Yes. I built my whole line round somebody, and the gap is the right size for that word.')]]),
        say('lunarion', 'Gog went up to Gloria to read their law. He won’t trust a rule he hasn’t read all the way down.'),
        say('lunarion', 'I am Lunarion. My arms are my own again and your hand is not. Let’s see to that.'),
        note('The bars at Chainfield lift, and the Sinner’s Stair opens behind you.'), gift('elixir', 1),
      ]),
    ] },
    'sinners:policy': { rise: 3, cast: { adj: ['en_Plague Doctor', 'The Adjuster'], b1: ['en_Grave Knight', 'Bailiff'], b2: ['en_Grave Knight', 'Bailiff'], lunarion: ['npc_captain', 'Lunarion'] }, steps: [
      note('Policies, shelved to the roof. One lies open on a desk, with a chalk tick against every line.'),
      note('The ticks stop at a clause near the end. Beside it, in a small square hand: NOT IN THE STONE.'),
      aside('lunarion', 'That’s Gog’s hand. He has read the whole contract. He reads the whole of everything.'),
      enter('adj'), say('adj', 'That file is closed. Last Lamp paid in for eleven years, and the claim was refused. Weather of the soul is not covered.'),
      say('adj', 'You’re marked yourself, I see. We do have a product for that. One signature, and the first month is—'),
      ask('adj', 'Will you sign?',
        ['No.', [say('adj', 'Then you are trespassing in a place of business.')]],
        ['Show me the clause.', [say('adj', 'It’s behind you. It’s the two gentlemen with the hooks.')]]),
      enter('b1', 'b2'),
      fight([['adj', 'TACTICIAN', 'POISON'], ['b1', 'TANK', 'DEATH'], ['b2', 'TANK', 'DEATH']], [
        note('The Adjuster’s seal cracks in two. It is Shafir all the way through. They have been weighing sins on a scale made of the thing itself.'),
        aside('lunarion', 'Forgiveness, sold by the month. I knew a devil who would have admired the paperwork.'),
        note('Gog’s chalk goes on along the shelves, an arrow at a time, toward the Register. That road is unbarred, and the Rib Stair grinds open.'), gift('herb', 2),
      ]),
    ] },
    'sinners:idol': { rise: 4, cast: { z1: ['en_Flame Cultist', 'Idol Breaker'], z2: ['en_Flame Cultist', 'Idol Breaker'], z3: ['en_Flame Cultist', 'Idol Breaker'], lunarion: ['npc_captain', 'Lunarion'] }, steps: [
      note('A red feather in a stone ear. Chalked on the biggest face: a tally of footsteps. Ten strokes, then a ring round an eleventh, and a question mark.'),
      aside('lunarion', 'He counts us on the march. He always comes out one over. Then he checks it again.'),
      enter('z1', 'z2', 'z3'), say('z1', 'That thing on your wrist. You hold it like a prayer. Nothing of form or likeness, the fourth says.'),
      say('z1', 'Give it here, and we’ll break it for you. Kindly.'),
      act('Hold on to it!', [note('Your hand closes over the cord before you’ve thought about it. They take that for an answer.'), edge], [note('One of them has hold of it. It doesn’t break. It hasn’t ever broken.')]),
      fight([['z1', 'FIGHTER', 'LIGHT'], ['z2', 'RANGER', 'FIRE'], ['z3', 'FIGHTER', 'LIGHT']], [
        note('They go. One of them looks back at the stone faces as if he’d like to tell them he was sorry.'),
        note('The eleventh footprint is ringed on the ground as well. It’s small, and always half a step ahead of the others.'),
        note('The prints go on toward the light. Every stair on the road stands open now.'), gift('potion', 2),
      ]),
    ] },
    'sinners:end': { rise: 5, boss: true, joins: 'gog', cast: { shabach: ['npc_merchant', 'Shabach'], sabel: ['en_Director Null', 'High Cruci Sabel'], l1: ['en_Seraph Sentinel', 'Light Bearer'], l2: ['en_Seraph Sentinel', 'Light Bearer'], lunarion: ['npc_captain', 'Lunarion'], gog: ['npc_villager', 'Gog'] }, steps: [
      note('The Tenets are cut into the foot of the spire, every letter taller than you. A man with no beard stands in front of them holding a piece of chalk. Sand has drifted against his heels.'),
      enter('gog', 'sabel'), say('sabel', 'The tenth day, Sinner. You were given ten to atone, and you have spent them reading.'),
      say('gog', 'Seventeen. Then nineteen.'),
      say('gog', 'Twenty. Then twenty-two. I have read it eleven times. Two lines are not in the stone.'),
      say('sabel', 'The stone is whole. The law is unchanging.'),
      say('gog', 'Then read me line eighteen.'),
      aside('lunarion', 'Gog. We’re behind you. Don’t turn round, you’ll lose your place.'),
      ask('sabel', 'You. Marked, and a stranger. Will you speak for him?',
        ['Read him the line.', [say('sabel', 'There is no such line. That is the last time I say it gently.')]],
        ['I’ll take his mark.', [say('gog', 'No. Substitution binds the bearer. I read that one. Keep your arm.')]]),
      jolt('thud'), enter('l1', 'l2'),
      fight([['sabel', 'TACTICIAN', 'LIGHT'], ['l1', 'TANK', 'LIGHT'], ['l2', 'TANK', 'LIGHT']], [
        note('The High Cruci’s staff breaks on the step. Inside the gold it is Shafir, as dark as the far side of the world.'),
        say('gog', 'Proof. Put it on the scale, against both our marks.'),
        note('The strokes on your hand go pale one at a time, and then they aren’t there. The Wheel doesn’t slow down for it.'),
        say('gog', 'I felt you coming up the road. I counted your steps and made it one too many. I always make it one too many.'),
        ask('gog', 'There was an eleventh Ranger. I can prove that much. I can’t prove who. Can you?',
          ['She was my sister.', [say('gog', 'That fits. Light on her feet. Half a step ahead of everybody. I had the count, and now I have the word.')]],
          ['Not yet.', [say('gog', 'Then we hold the same evidence. Light on her feet. Half a step ahead of everybody. That’s all the ground kept.')]]),
        aside('lunarion', 'She stood on my left, and he heard her walk. Between us that’s nearly a person.'),
        say('gog', 'Two lines are missing from a law that calls itself unchanging. I’m not finished here. But I’ll walk with you first.'),
        enter('shabach'), say('shabach', 'Sabel! You’ve dropped your stick. Oh, it’s broken. Never mind, never mind, we’ll have another made.'),
        say('shabach', 'And who are these? Sinners! All paid up? Splendid. I do like it when it works out.'),
        say('gog', 'Line eighteen. What does it say?'),
        say('shabach', 'Eighteen! Goodness. I spoke that one such a long time ago. It was very good, I remember that much.'),
        say('shabach', 'Must dash. There’s a thing on the terrace. You should come! Well. Somebody should bring you.'),
        leave('shabach'), note('He goes off across the plaza, waving at people. The light on the stones follows him. It isn’t warm.'),
        note('The cord pulls once, gently, then rests. This is as far as the trail goes in Sinners for now.'), gift('elixir', 1),
      ]),
    ] },
  };

  root.AVFiveScenes = { scenes, of: (world, step) => scenes[`${world}:${step}`] || null };
  if (typeof module !== 'undefined') module.exports = root.AVFiveScenes;
})(typeof window !== 'undefined' ? window : globalThis);
