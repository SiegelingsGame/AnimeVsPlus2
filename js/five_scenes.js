/* What happens at each step of a world's trail (js/five_worlds_data.js `level.steps`), as scenes for js/scene_player.js.
 * Pure data, in the step format of js/site_scenes.js: 'enter', 'spring', 'say', 'note', 'jolt', 'ask', 'act', 'edge', 'gift', 'fight'.
 * Keys are '<world>:<step>'. A step with no scene here only reads its lines. A scene that ends in a fight is done when the fight
 * is won; what comes after the fight is the fight step's own `after`.
 * `rise`: levels above the rift's own level, so a trail gets harder as it goes. `boss`: the first foe is one.
 * Anchors is the first world written out. Its two Rangers stand in with town sprites until they have their own.
 * Godot: a Resource per scene, like the others. */
(function (root) {
  'use strict';
  const enter = (...who) => ['enter', ...who], leave = (...who) => ['leave', ...who], spring = who => ['spring', who], say = (who, line) => ['say', who, line];
  const note = line => ['note', line], jolt = sound => ['jolt', sound], edge = ['edge'];
  const ask = (who, line, ...replies) => ['ask', who, line, ...replies], act = (prompt, hit, miss) => ['act', prompt, hit, miss];
  const gift = (item, count = 1) => ['gift', item, count], fight = (foes, after = []) => ['fight', foes, after];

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
    'anchors:mask': { rise: 3, cast: { a: ['en_Shade Stalker', 'Drowned Singer'], b: ['en_Shade Stalker', 'Drowned Singer'], c: ['en_Chrono Wraith', 'Choir Master'] }, steps: [
      note('A mask of dark wood on the wreck, soaked through. It’s one of a pair.'),
      note('The cave is singing. It has been singing the whole time. You only now notice that you know the tune.'),
      jolt('light'), enter('a', 'b', 'c'),
      act('Don’t sing back!', [note('You bite your tongue. The song trips over the gap where your voice should be.'), edge], [note('One note gets out of you before you can stop it. They turn, all together, pleased.')]),
      fight([['c', 'MAGE', 'WATER'], ['a', 'ASSASSIN', 'DARK'], ['b', 'ASSASSIN', 'DARK']], [
        note('The song stops in the middle of a word. The water goes down a hand’s width.'),
        note('Hold the mask up and it turns in your grip, the way a needle does. East. Under the trees.'),
        note('Whatever kept Root Hollow shut is letting go.'), gift('herb', 1),
      ]),
    ] },
    'anchors:twin': { rise: 4, cast: { idol: ['en_Moss Sprite', 'Root Warden'], s1: ['en_Moss Sprite', 'Mask Sprite'], s2: ['en_Moss Sprite', 'Mask Sprite'] }, steps: [
      note('The other mask, on a stump in front of the idol. Dry, this one, and warm.'),
      note('The idol has a face with nothing on it, and two hooks.'),
      ask(null, 'There are two hooks, and you’re holding two masks.',
        ['Hang both.', [note('They fit. The idol looks north with both of them, at one place.'), jolt('thud'), note('Then the roots notice what you did.'), edge]],
        ['Keep them.', [note('You put them in your coat. The roots notice that too.'), jolt('thud')]]),
      spring('idol'), enter('s1', 's2'),
      fight([['idol', 'TANK', 'NATURE'], ['s1', 'MAGE', 'POISON'], ['s2', 'HEALER', 'LIFE']], [
        note('The roots go slack. The little ones run off with their faces on sideways.'),
        note('Both masks look north now, whichever way you hold them: at Ozhar’s Seat.'),
        note('The ring of masks there has turned to let you through.'), gift('potion', 2),
      ]),
    ] },
    'anchors:end': { rise: 5, boss: true, cast: { ozhar: ['en_Psi Agent', 'Grand Ozhar'], m1: ['en_Seraph Sentinel', 'Mask Guard'], m2: ['en_Seraph Sentinel', 'Mask Guard'], amnus: ['npc_captain', 'Amnus'], raiz: ['npc_scholar', 'Raiz'] }, steps: [
      note('A stone chair in a ring of masks. Somebody is sitting in it who was not there a breath ago.'),
      enter('ozhar'), say('ozhar', 'Two came to my seat and asked where a girl went. I asked them her name. They could not say it. I kept them, until they can.'),
      say('ozhar', 'Now a third, with her thread on the wrist, and the same hole where the name should be. Sit. There is room.'),
      ask('ozhar', 'Or tell me her name, and all three of you walk.',
        ['I don’t know it.', [say('ozhar', 'Honest. That is rarer than you would think. It does not open the door.')]],
        ['Let them go.', [say('ozhar', 'Everything here is tied to something. I only checked the knots.')]]),
      jolt('thud'), enter('m1', 'm2'),
      fight([['ozhar', 'TACTICIAN', 'PSYCHIC'], ['m1', 'TANK', 'LIGHT'], ['m2', 'TANK', 'LIGHT']], [
        say('ozhar', 'So. The thread holds without the name. I did not know it could.'),
        note('The door behind the seat comes open like a held breath. Two people fall out of it, tied wrist to wrist with the same rope.'),
        enter('amnus', 'raiz'),
        say('amnus', 'HA! Told you somebody’d come. Didn’t I say? Raiz. Didn’t I say.'),
        note('The quiet one isn’t listening. The quiet one is looking at your wrist.'),
        say('amnus', 'That cord. Where did you…? No. Doesn’t matter. It matters. Raiz, why does it matter?'),
        note('Raiz opens a hand. There’s a red feather in it, and a place on the palm where a second thing used to be held.'),
        say('amnus', 'We came for somebody. We had her name on the way in. Both of us. I’d swear to it.'),
        say('amnus', 'She laughed at my drumming. That, I’ve still got. Whoever she was, she thought I was terrible at it.'),
        say('amnus', 'The others went on ahead, two by two, through the other rifts. If one of us still has her name, it’s one of them.'),
        say('amnus', 'We’ll see you at the Bastion. Boggrin will want to hear this. Boggrin will hate this.'),
        leave('amnus', 'raiz'),
        note('The cord pulls once, gently, then rests. This is as far as the trail goes in Anchors for now.'), gift('herb', 2),
      ]),
    ] },
  };

  root.AVFiveScenes = { scenes, of: (world, step) => scenes[`${world}:${step}`] || null };
  if (typeof module !== 'undefined') module.exports = root.AVFiveScenes;
})(typeof window !== 'undefined' ? window : globalThis);
