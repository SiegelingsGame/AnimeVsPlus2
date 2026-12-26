/* Class deeds: what only some classes notice or can do at a quest marker, and what they earn for it. Pure data and rules
 * (runs in Node); js/site_scenes.js explains the steps, js/scene_player.js shows the reply.
 *
 * A deed belongs to one scene and joins its first question as one more reply:
 *   cls     the classes that can give it. Anybody in the party will do, not only the hero.
 *   label   the reply          steps   what happens
 *   gift    [item, count], paid at once, the first time only
 *   peace   nobody has to fight: the scene simply goes on. Only for foes the scene brought itself. In front of any other
 *           fight a deed always catches the foes off guard (`edge`).
 * Every deed counts for the class that did it. At the counts in NEEDS that class earns a title nobody can buy or find.
 * Save: S.deeds = { CLASS: [scene key, …] }, optional, so no migration.
 * Godot: a Resource per deed; `earn` stays a pure function on the save. */
(function (root) {
  'use strict';
  const { leave, say, note, jolt } = root.AVSiteScenes.steps;
  const NEEDS = [1, 4]; // deeds for a class's first and second title

  // Powers were measured in mirror fights (tools/test_class_deeds.js --table). Titles that give stamina made some classes lose.
  // Same shape as the titles in js/vs_data.js: [effect, power, element, 0]. `av: false` keeps them out of shops and drops.
  const title = (n, ...a) => ({ n, u: 'Class Deeds', a: a.map(([ab, p]) => [ab, p, '', 0]), un: ['CLASS DEEDS', 1], av: false });
  const titles = {
    FIGHTER: [title('Fair Fighter', ['ATK', 12]), title('First Through the Door', ['ATK', 25], ['HLT', 10])],
    MAGE: [title('Reader of Small Signs', ['IQ', 0]), title('Keeper of the Quiet Flame', ['IQ', 0], ['ATK', 22])],
    RANGER: [title('Eyes on the Trail', ['SHARPSHOOTER', 0]), title('One Who Walks Ahead', ['SHARPSHOOTER', 0], ['ATK', 18])],
    TANK: [title('Somebody to Stand Behind', ['DEF', 14]), title('Wall with a Heart', ['IMPENETRABLE SHIELD', 0], ['DEF', 20])],
    HEALER: [title('Steady Hands', ['HLT', 3]), title('Nobody Left Behind', ['HLT', 4], ['ATK', 3])],
    ASSASSIN: [title('Noticer of Small Things', ['FORESIGHT', 0]), title('The Shadow That Waved', ['FORESIGHT', 0], ['ATK', 20])],
    SWORDSMAN: [title('Honest Edge', ['ATK', 8], ['DEF', 6]), title('The Sword Not Drawn', ['PIERCE', 0], ['ATK', 22])],
    MONSTROSITY: [title('Gentle Giant', ['CREATION', 8]), title('Friend to Big Things', ['CREATION', 18], ['ATK', 15])],
    SUMMONER: [title('Good with Animals', ['CREATION', 8]), title('Heard by Every Creature', ['CREATION', 20], ['ATK', 12])],
    TACTICIAN: [title('Three Steps Ahead', ['STRATEGIST', 0]), title('That Was the Plan', ['STRATEGIST', 0], ['DEF', 20])],
  };

  const d = (cls, label, steps, gift, more) => ({ cls: cls.split(' '), label, steps, gift, ...more }), peace = { peace: true };
  const deeds = {
    // ================================================================ scouting
    'scout:0:0': d('SWORDSMAN TACTICIAN', 'Look at how the knife is held', [note('It’s held like a butter knife. You say so, kindly, and show the proper grip. Now it’s being held wrong in a new way.')], ['herb', 1]),
    'scout:1:1': d('MONSTROSITY TANK', 'Lift the cart', [jolt('thud'), note('You get both hands under the axle, and stand up.'), say('driver', 'I… You… That’s got FLOUR in it! That’s ALL flour!')], ['meat', 2]),
    'scout:2:0': d('HEALER', 'Warm the hiker’s hands first', [note('You turn your back on a wolf to do it. The wolf is so surprised that it sits down.'), say('hiker', 'I can feel my fingers. I can feel ALL of them!'), note('The wolf sniffs the hiker’s warm hands, and yours. Then it goes home.'), leave('wolf'), leave('hiker')], ['potion', 1], peace),
    'scout:2:1': d('RANGER', 'Listen the way he does', [note('Long and low, and moving north. You point at the exact spot before it cracks again.'), say('old', 'Well, I’ll be. I’m keeping YOU.')], ['fish', 2]),
    'scout:3:0': d('MAGE', 'Feel where the current goes', [note('It’s in the copper, the rain and the runner. It isn’t in the lamp post. You lean on the lamp post.'), jolt('thunder'), say('runner', 'Ow. That’s my own lightning. That’s MINE.')], ['orb', 1]),
    'scout:3:1': d('ASSASSIN', 'Wipe the paint off her shoes', [note('One pass of your sleeve while the officer looks at the wall. Blue shoes are only shoes now.'), say('guard', 'Clean shoes. Hm. Carry on, then.'), say('painter', 'How did you DO that?')], ['potion', 1]),
    'scout:4:0': d('HEALER SWORDSMAN', 'Salute, and offer to take the watch', [note('The knight looks at you for a long time. The old sword goes slowly back where it belongs.'), say('knight', 'Relieved.'), note('The word sounds as if it hasn’t been used for years. Then there’s only a coat of rust on the step.'), leave('knight')], ['elixir', 1], peace),
    'scout:4:1': d('TACTICIAN RANGER', 'Tie a knot that won’t slip', [note('Twice round and back under itself. The wind tries it, and gives up.'), say('woman', 'That’s his knot. Nobody’s tied me that one since. Where did you learn it?')], ['orb', 1]),
    'scout:6:0': d('SUMMONER HEALER', 'Look at its paw', [note('There’s a splinter of hot glass in it. It lets you. It breathes sparks at the floor the whole time, to be polite.'), jolt('sizzle'), note('It tries the paw. It puts its whole weight on the paw. Then it lies down across your feet, like an oven.'), leave('hound')], ['meat', 2], peace),
    'scout:6:1': d('SUMMONER', 'Have a word with the donkey', [note('It’s a long word. The donkey thinks about it, and then puts its shoulder to the pulley.'), say('carter', 'She’s never done that for ME.')], ['herb', 2]),
    'scout:7:0': d('MONSTROSITY FIGHTER', 'Arm-wrestle for the sled', [jolt('thud'), note('It takes a while. A tree comes down. Nobody ever says who won.'), say('yeti', 'GOOD ARM. HAVE SLED.'), leave('yeti')], ['meat', 3], peace),
    'scout:7:1': d('TANK', 'Stand on the windy side', [note('The storm comes early, and it meets you first. Behind your back the ladder doesn’t even sway.'), say('keeper', 'I’ve worked with walls that let in more wind than you.')], ['tent', 1]),
    'scout:8:0': d('ASSASSIN TACTICIAN', 'Count the bolts behind that back', [note('Six. And a seventh up the left sleeve. You hold out your hand for the sleeve one first.'), say('thief', 'How did you… Nobody ever finds the sleeve one!')], ['potion', 1]),
    'scout:10:0': d('RANGER SUMMONER', 'Hold up your bracelet to the sun', [note('A spot of light runs along the rail. The harpy drops the chime at once and goes after it, singing.'), leave('harpy')], ['herb', 2], peace),
    'scout:10:1': d('MAGE', 'Warm the ink', [note('Ink remembers where it was put. A little heat, held still, and it crawls back into words.'), say('rider', '“To the Waykeeper, at the high road.” You READ it back! It’s all there!')], ['orb', 1]),

    // ================================================================ Willowmere and the towns
    'road-watch:0': d('SWORDSMAN ASSASSIN', 'Cut the purse strings. Theirs.', [note('It takes one very small movement. Somebody else’s coins roll all the way to the ditch.'), say('poacher', 'My TOLLS!')], ['herb', 1]),
    'broken-mileposts:0': d('RANGER', 'Read the moss on the post', [note('Moss grows on the cold side. This post has been turned round, and not long ago. You turn it back.'), say('peddler', 'You asked the MOSS? I asked the wrong tree!')], ['herb', 1]),
    'missing-steel:0': d('HEALER', 'Look at that cough', [note('It’s nothing that soup and a dry coat won’t mend. You leave the coat.'), say('rat', 'It’s warm. You’re only wearing the one yourself, though.')], ['potion', 1]),
    'last-roadblock:0': d('TACTICIAN FIGHTER', 'Ask who gets the captain’s share', [note('There’s a silence. It’s the sort that has arithmetic in it.'), say('lookout', 'You said we don’t DO shares.'), say('captain', 'Not NOW!')], ['herb', 2]),
    'boar-at-the-boundary:0': d('MONSTROSITY TANK', 'Stand in the mud and don’t move', [note('It charges. It stops, with its nose against your belt. Nobody has ever just stood there before.')], ['meat', 2]),
    'scouts-satchel:0': d('SUMMONER', 'Ask it where it lives', [note('It points up, and down, and at you. You carry it as far as its tree, and it pays the fare.')], ['potion', 1]),
    'whispers-at-the-well:0': d('MONSTROSITY SUMMONER', 'Look at it slowly, and blink', [note('The cat blinks back. It shifts over by exactly one paw, and shows you what it’s been sitting on.')], ['fish', 1]),
    'borrowed-bell:0': d('MAGE', 'Ask the bronze', [note('You hum, and wait. The empty beam hums back, very low. It’s been holding the note all this time.'), say('keeper', 'That’s HER. That’s her voice!')], ['orb', 1]),
    'unmarked-parcel:1': d('ASSASSIN', 'Answer with your hands', [note('Two fingers, a fist, a thumb. The collar comes down at once.'), say('man', 'I didn’t know they were still teaching that one.')], ['potion', 1]),
    'couriers-payday:0': d('TANK FIGHTER', 'Sit down on the chest', [jolt('thud'), note('The crowbar goes in under the lid. The crowbar bends.'), say('ghost', 'That’s not fair. How much do you WEIGH?')], ['meat', 1]),
    'toll-collectors:0': d('TACTICIAN', 'Ask for a receipt', [say('toll', 'A what?'), note('You explain receipts. By the time you get to the carbon copy, the hat has come off.')], ['herb', 2]),
    'roads-beyond-willowmere:0': d('SUMMONER HEALER', 'Check it for thorns', [note('Three, all in the same foot. It was limping AND guarding. It licks your ear, quite formally.')], ['meat', 1]),
    'pinewatch-whiteout:1': d('MAGE', 'Ask her how she stopped the wind', [say('witch', 'You NOTICED? It’s all in the wrist. Nobody ever asks about the wrist.'), note('She shows you. She’s proud of it. She leaves her whole left side open.')], ['orb', 1]),
    'harbor-freight-routes:1': d('TACTICIAN MONSTROSITY', 'Climb into a crate', [note('ACKNOWLEDGED: CRATE. It turns round to log you, and there’s the back panel, wide open.')], ['potion', 1]),
    'the-ninth-well:0': d('HEALER RANGER', 'Taste the water', [note('It’s cistern water, three days old, and somebody has washed a sock in it. You say so. Loudly.'), say('tout', 'It was a CLEAN sock!')], ['herb', 2]),
    'one-bowl-too-many:1': d('RANGER ASSASSIN', 'Go downwind, without a sound', [note('The snow doesn’t even creak. You’ve got the mitten, and you’re standing right behind them.')], ['meat', 2]),
    'still-here:0': d('TANK SWORDSMAN', 'Fill the stair', [note('It’s a narrow stair, and now you’re in it. They can only come one at a time, and they can’t agree who’s first.')], ['potion', 1]),
    'still-here:1': d('MONSTROSITY FIGHTER', 'Shift one stone', [jolt('rock'), note('Just the one. A lamp shines through the hole, and a very old hand comes out and feels around until it finds yours.')], ['orb', 1]),
    'the-ninth-well:2': d('MAGE', 'Call the water up', [jolt('splash'), note('It isn’t a spell so much as an invitation. A thread of water stands up out of the sand, as thin as a pencil.'), say('kid', 'DO IT AGAIN!')], ['elixir', 1]),
    'lamp-on-the-ice:0': d('RANGER HEALER', 'Look at the left footprint', [note('The left foot drags. It’s an old hurt that never set right, and it’s been getting better, night by night.'), say('fisher', 'So whoever it is, they’re on the mend. That’s good. I’ll sleep better for that.')], ['fish', 2]),
    'the-hour-between:0': d('FIGHTER TANK', 'Hold the step while he works', [note('You take the weight. It’s the first time in two hundred nights that the old man has had help.'), say('mason', 'It’s straight. Look at that. It was always just a two-person job.')], ['elixir', 1]),

    // ================================================================ the universes
    'nine-lamps:1': d('ASSASSIN', 'Measure the finger marks', [note('Two fingers, from above. It hangs upside down. You’d have done it the same way, and you don’t mention that.'), say('omasa', 'I don’t like how fast you worked that out. Have some broth.')], ['potion', 1]),
    'nine-lamps:3': d('MAGE', 'Light every lamp at once', [jolt('light'), note('Only for a heartbeat. But for that heartbeat there’s nowhere on the whole street for it to stand.')], ['orb', 1]),
    'seven-barrels:2': d('SWORDSMAN TANK', 'Salute him, knight to knight', [note('He drops the axe, he’s in such a hurry to salute back.'), say('f0', 'FINALLY. Somebody was brought up properly.')], ['potion', 1]),
    'heavy-lunch:1': d('MONSTROSITY FIGHTER', 'Lift the lid with one finger', [note('It goes up by a thumb’s width, and down again. It’s the loudest silence you’ve ever caused.'), say('f0', 'Again. Do that AGAIN.')], ['meat', 3]),
    'the-bell-he-waited-for:0': d('HEALER', 'Find his other sandal', [note('It’s under the sand, one lap back. You do up the strap for him.'), say('boy', 'It’s not cold any more. I forgot it was cold.')], ['elixir', 1]),
    'the-island-that-moved:2': d('TACTICIAN', 'Offer them the wrong map', [note('It’s a very good wrong map. All three of them put their heads together over it, with their backs to you.')], ['potion', 1]),
    'the-thank-you-wall:1': d('TANK HEALER', 'Carry the soup out. All of it.', [note('You carry forty litres of leek soup down a shaking street and don’t spill any. People follow you just for the smell.'), say('soup', 'That’s my hero. The one with the POT.')], ['elixir', 1]),
    'forty-years-overdue:2': d('MAGE', 'Read one page aloud', [jolt('light'), note('It’s only the letter A. But it’s been waiting forty years, and it comes out as big as a house.')], ['orb', 1]),
    'table-nine:2': d('RANGER TACTICIAN', 'Work out where it leans', [note('It’s the left shoulder, every time. You tell the voice behind the bags to open the right-hand door.'), say('min', 'We’ve been here six HOURS. Nobody said LEFT.')], ['potion', 1]),
    'the-eighth-umbrella:4': d('SWORDSMAN', 'Lay your weapon down on the road', [note('Nobody carried a blade onto her ferry. She knows the custom, and she’s glad that you do.'), say('f0', 'You may take it up again. But thank you for asking.')], ['orb', 1]),
    'what-it-weighs:2': d('ASSASSIN SWORDSMAN', 'Watch his other hand', [note('The left hand mends. The right hand pockets. You catch it by the wrist, on the way to the coat.')], ['potion', 1]),
    'the-brazen-toll:3': d('SUMMONER MONSTROSITY', 'Lie down, the way he does', [note('Nose on your paws, or near enough. He lies down opposite. For a while there are just two tired animals and a lot of coins.')], ['elixir', 1]),
    'a-town-needs-a-bell:3': d('FIGHTER', 'Teach the lads your stance', [note('Ten minutes. Feet apart, chin down. They’re much better, and they’re so pleased that they’ve forgotten to guard.'), say('f0', 'Hey! Whose side are you on?')], ['meat', 2]),
    'the-man-who-was-never-there:1': d('TACTICIAN ASSASSIN', 'Ask what he was told to remember', [note('Not what he saw. What he was told. The student opens his mouth, and nothing comes out, and he goes quite white.'), say('student', 'He bought me a coffee. He said, “It was 23:40, wasn’t it?” And I said yes.')], ['orb', 1]),
    'the-empty-slot:2': d('FIGHTER SWORDSMAN', 'Bow to the empty corner too', [note('Something bows back. Nishi doesn’t see it. But Nishi suddenly fights as though his coach were watching.'), say('f0', 'Did you feel that? Somebody just fixed my elbow.')], ['potion', 1]),
    'the-file-that-ate:2': d('SUMMONER', 'Teach it to sit', [note('It sits. It sits so hard that it leaves a dent. Then it looks up at you for the next one, with all its guard down.')], ['potion', 1]),
    'three-sealed-notes:2': d('ASSASSIN TACTICIAN', 'Only one of them is getting wet', [note('Rain goes straight through the other two. You walk through them as well, and stop in front of the one with wet hair.'), say('f0', 'How did you… Nobody ever looks at the RAIN.')], ['orb', 1]),
    'the-eleventh-lantern:0': d('HEALER RANGER', 'Look at the footprints again', [note('One foot turns in. It’s an old break, and it’s been walking behind them on it for miles, every night.'), say('rider', 'Then tomorrow we ride slower. I’ll tell them. I’ll tell them why.')], ['potion', 1]),
    'the-unlit-name:2': d('HEALER MAGE', 'Steady its hand', [note('The taper has been shaking for a very long time. You close your hand round the cold one until it stops.')], ['elixir', 1]),
  };

  const askOf = scene => scene.steps.find(s => s[0] === 'ask');
  /** The deed's own steps, followed by what the scene's other replies lead to when that is a fight. */
  function steps(scene, deed) {
    const fight = askOf(scene).slice(3).map(r => r[1].flatMap(s => s[0] === 'act' ? [...s[2], ...s[3]] : [s]).find(s => s[0] === 'fight')).find(Boolean);
    return fight && !deed.peace ? [...deed.steps, ['edge'], fight] : deed.steps;
  }
  /** Who can do it: the first fighter of a fitting class. party: [{ name, cls }], hero first. */
  const doer = (deed, party) => party.find(c => deed.cls.includes(c.cls)) || null;
  const count = (state, cls) => state.deeds?.[cls]?.length || 0;
  /** Write the deed down. Null when this class did it before, else what it earns: { count, gift, title }. */
  function earn(state, cls, key) {
    const done = ((state.deeds ??= {})[cls] ??= []);
    if (Object.values(state.deeds).some(keys => keys.includes(key))) return null;
    done.push(key);
    const n = NEEDS.indexOf(done.length);
    return { count: done.length, gift: deeds[key].gift, title: n < 0 ? null : titles[cls][n].n };
  }
  /** Deeds until the next title, and its name; null when the class has both. */
  function next(state, cls) {
    const n = NEEDS.findIndex(need => count(state, cls) < need);
    return n < 0 ? null : { need: NEEDS[n], title: titles[cls][n].n };
  }
  if (root.AVVS) root.AVVS.titles.push(...Object.values(titles).flat()); // so that E.findTitle knows them
  root.AVClassDeeds = { deeds, titles, NEEDS, askOf, steps, doer, count, earn, next };
})(typeof window !== 'undefined' ? window : globalThis);
