/* What happens at a quest marker. Pure data and rules (runs in Node); js/scene_player.js acts the scenes out.
 *
 * A scene belongs to one stop: 'scout:<quest>:<point>' for the scouting quests (js/world.js) or '<quest id>:<step>' for the
 * quests in js/willowmere_quests.js and js/town_quests.js. The universe quests' scenes are in js/rift_scenes.js. It has a cast, { id: [sprite key, name] }, and steps in order:
 *   ['enter', id…]                somebody walks up          ['leave', id…]   and goes again
 *   ['spring', id]                somebody leaps out from behind the stop's place and runs at the party
 *   ['wake', id] / ['fade', id]   a memory: they stand there, see-through, and go out like a light
 *   ['say', id, line]             a cast member speaks       ['note', line]   the narrator does
 *   ['jolt', sound]               the ground or the air shakes
 *   ['clue']                      what the stop has to tell (the point's own `lore`); told at the end when no step does it
 *   ['ask', id or null, line, [reply, steps], …]             the player decides
 *   ['act', prompt, steps in time, steps too late]           tap before the bar runs out. Too late is never a dead end
 *   ['edge']                      the next fight starts with weakened foes (EDGE of their usual HP)
 *   ['gift', item, count]         paid when the stop is done
 *   ['fight', [foe…], steps after the win]                   foe: [cast id, class, element]. The stop is done once it is won
 * A fight is always the last step of its branch. Quest steps that are fights already (`kind: 'fight'`) keep their own foes,
 * and end in ['fight'].
 * 'stage:<region>:<stage>' is an ambush at a story battle (js/data.js names its foes): it starts by itself once the party is
 * within `reach` tiles of the battle ring, and ends in ['fight'].
 * Godot: a Resource per scene, played by a small state machine; 'fight' and the end of the scene are signals. */
(function (root) {
  'use strict';
  const EDGE = 0.75, ACT_MS = 3200;
  const ALONE = 0.3; // a foe's HP share against a lone fighter (0.5 for a party, as everywhere): most players meet the first scenes alone
  // Fight level per scouting quest: the region's own, then the five villages'. Foes rise a little with the party (E.bandLevel).
  const SCOUT_LEVEL = [1, 5, 10, 15, 20, 26, 5, 10, 8, 12, 15];

  const enter = (...who) => ['enter', ...who], leave = (...who) => ['leave', ...who], spring = who => ['spring', who], say = (who, line) => ['say', who, line];
  const note = line => ['note', line], jolt = sound => ['jolt', sound], clue = ['clue'], edge = ['edge'];
  const ask = (who, line, ...replies) => ['ask', who, line, ...replies], act = (prompt, hit, miss) => ['act', prompt, hit, miss];
  const gift = (item, count = 1) => ['gift', item, count], fight = (foes, after = []) => ['fight', foes, after];

  const scenes = {
    // ================================================================ ambushes at story battles
    'stage:0:0': { reach: 3, cast: { bandit: ['en_Hill Bandit', 'Hill Bandit'] }, steps: [
      note('A cart on its side. Apples all over the road. One wheel is still turning.'),
      jolt('zip'), spring('bandit'),
      act('Jump back!', [note('His blade bites the dirt where you were standing. He has to tug it out again.'), edge], [note('You twist away. It takes a button off your coat.')]),
      say('bandit', '“Oh no, a poor broken cart!” Every time! They walk right up to it, every single time!'), fight(),
    ] },
    // ================================================================ scouting: Willowmere
    'scout:0:0': { cast: { cutter: ['en_Hill Bandit', 'Trail Cutter'] }, steps: [
      note('Somebody is crouched by the trail with a knife, humming. There are two old cuts in the post. He is working on a third.'),
      enter('cutter'), say('cutter', 'Oh. A patrol. A very short patrol.'),
      ask('cutter', 'I’m only fixing the sign. This way’s much nicer for travelers. Nice and quiet. Nobody around to hear them.',
        ['Put the knife down.', [say('cutter', 'Put it down? I’ve only just sharpened it!'), fight([['cutter', 'FIGHTER', 'PHYSICAL']], [say('cutter', 'All right! The logging path. The rest of us wait on the logging path!'), leave('cutter'), clue])]],
        ['Look behind you!', [note('He looks. They always look.'), edge, fight([['cutter', 'FIGHTER', 'PHYSICAL']], [say('cutter', 'There wasn’t even anything there!'), leave('cutter'), clue])]]),
    ] },
    'scout:0:1': { cast: { dog: ['npc_dog', 'Muddy Dog'], kid: ['npc_boy', 'Lost Boy'] }, steps: [
      enter('dog'), say('dog', 'Wuf.'), note('The dog has a boot in its mouth. It drops the boot, digs twice, and looks at you as if it’s your turn.'),
      act('Dig!', [jolt('mine'), note('Your fingers hit cold iron. Under the nail is a little oilcloth packet somebody meant to come back for.'), gift('potion')], [note('The dog sighs, digs it up without you, and sits on it.')]),
      clue, enter('kid'), say('kid', 'Biscuit! There you are! Is that my boot?'), say('kid', 'Thanks for finding him. He finds everything except the way home.'), leave('dog', 'kid'),
    ] },
    // ---- Sunscar
    'scout:1:0': { cast: { viper: ['en_Sand Viper', 'Sand Viper'] }, steps: [
      note('You kneel to count the grooves. One. Two. Three. The fourth one moves.'),
      jolt('zip'), act('Jump back!', [note('Fangs snap shut on the air where your hand was. The viper lands in a heap.'), edge], [note('It strikes your bracer hard enough to leave two dents.')]),
      enter('viper'), fight([['viper', 'ASSASSIN', 'POISON']], [note('The viper slides off under the sand to be rude to somebody else.'), leave('viper'), clue]),
    ] },
    'scout:1:1': { cast: { driver: ['npc_merchant', 'Stuck Driver'], camel: ['npc_horse', 'Tired Horse'] }, steps: [
      enter('driver', 'camel'), say('driver', 'Stop! Not another step! It’s soft here. Ask my cart. If you can find my cart.'),
      ask('driver', 'I’ve got one rope and one tired horse. What do we do?',
        ['Pull together, on three', [act('Pull!', [jolt('thud'), say('driver', 'She’s out! Ha! And look what was under the wheel!'), gift('herb', 2)], [jolt('thud'), say('driver', 'Nearly! Again. There she comes. And look what was under the wheel!')])]],
        ['Dig out the wheels first', [note('It takes a while, and most of the sand comes back. Then your spade rings on stone.'), say('driver', 'That’s no rock. Somebody carved that.')]]),
      clue, say('driver', 'So the road goes round! My grandfather always said it did. We thought he was just lost.'), leave('driver', 'camel'),
    ] },
    // ---- Rimehold
    'scout:2:0': { cast: { wolf: ['en_Frost Wolf', 'Frost Wolf'], hiker: ['npc_girl', 'Half-Frozen Hiker'] }, steps: [
      enter('hiker'), say('hiker', 'Don’t run. If you run, it runs. I’ve been holding on to this cord for an hour.'),
      jolt('roar'), enter('wolf'), ask('hiker', 'It’s behind you, isn’t it?',
        ['Get behind me', [say('hiker', 'Gladly!'), fight([['wolf', 'FIGHTER', 'ICE']], [say('hiker', 'You did it! I’m following this cord home, and I’m never letting go of it.'), leave('hiker'), clue])]],
        ['Shake the snow off the branch', [jolt('thud'), note('A whole tree’s worth of snow lands on the wolf. It comes up sneezing.'), edge, fight([['wolf', 'FIGHTER', 'ICE']], [say('hiker', 'I didn’t know you could do that with a tree!'), leave('hiker'), clue])]]),
    ] },
    'scout:2:1': { cast: { old: ['npc_oldman', 'Ice Reader'] }, steps: [
      enter('old'), say('old', 'Shh. Listen.'), jolt('shatter'), say('old', 'Hear that? The ice is talking. Everybody hears it. Hardly anybody listens.'),
      ask('old', 'It cracked long and low. So tell me. Is it getting thicker, or thinner?',
        ['Thicker', [say('old', 'Ha! Yes! It’s stretching its back. High and quick is the one you run from. Here, for good ears.'), gift('herb')]],
        ['Thinner', [say('old', 'No, no. High and quick, that’s thin ice. If you hear high and quick, you’re already swimming.')]]),
      clue, leave('old'),
    ] },
    // ---- Neon Harbor
    'scout:3:0': { cast: { runner: ['en_Volt Runner', 'Volt Runner'] }, steps: [
      note('The street lights dim. The copper at your feet begins to sing.'), jolt('thunder'), enter('runner'),
      say('runner', 'Hey, hey, hey! That’s MY junction. I plug in here. I’ve got a whole thing going.'),
      ask('runner', 'You going to unplug me?',
        ['Yes', [say('runner', 'Rude!'), fight([['runner', 'ASSASSIN', 'ELECTRIC']], [say('runner', 'Okay! Okay. I’ll go and pay for electricity like a normal person.'), leave('runner'), clue])]],
        ['Pull the cable while they talk', [act('Pull it!', [jolt('sizzle'), say('runner', 'Aw. I was only at nine percent!'), edge], [say('runner', 'I SAW that!')]), fight([['runner', 'ASSASSIN', 'ELECTRIC']], [say('runner', 'Low battery. Going home.'), leave('runner'), clue])]]),
    ] },
    'scout:3:1': { cast: { painter: ['npc_girl', 'Wall Painter'], guard: ['npc_police', 'Harbor Officer'] }, steps: [
      enter('painter'), say('painter', 'It wasn’t me! Well. The dragon was me. The blue loop was already there.'), clue,
      enter('guard'), say('guard', 'You there! Have you seen anybody painting dragons on city property?'),
      ask('guard', 'Blue hands. About so tall. Very good at wings.',
        ['She went that way', [say('guard', 'Much obliged!'), leave('guard'), say('painter', 'You’re the best. Take this. It fell off a dragon.'), gift('orb')]],
        ['She’s helping me read this mark', [say('guard', 'Is she? Huh. We’ve been trying to read that thing for six years.'), leave('guard'), say('painter', 'Six years? I could’ve told them in six minutes!')]]),
      leave('painter'),
    ] },
    // ---- Gloamhaven
    'scout:4:0': { cast: { knight: ['en_Grave Knight', 'Grave Knight'] }, steps: [
      note('You touch the hook. Behind you, something in armour clears a throat it doesn’t have.'), jolt('clang'), enter('knight'),
      say('knight', 'The lamp. You have come for the lamp.'),
      ask('knight', 'There is always somebody who comes for the lamp.',
        ['I only want to look', [say('knight', 'Then look well. And guard yourself. I have stood here a long time, and I would like to know that I still can.'), fight([['knight', 'TANK', 'DARK']], [say('knight', 'Good. The road has better guards than me. I can sit down now.'), leave('knight'), clue])]],
        ['When did you last rest?', [note('The sword lowers, just a little.'), say('knight', 'Nobody has asked me that. One bout, then. For old habit’s sake.'), edge, fight([['knight', 'TANK', 'DARK']], [say('knight', 'I will rest now. Thank you for asking.'), leave('knight'), clue])]]),
    ] },
    'scout:4:1': { cast: { woman: ['npc_oldwoman', 'Sailor’s Widow'] }, steps: [
      enter('woman'), say('woman', 'Oh! Don’t mind me. I come up once a year. He’d laugh. He hated hills.'),
      ask('woman', 'My hands aren’t what they were. The ribbon keeps slipping.',
        ['Tie it for her', [act('Hold the knot!', [say('woman', 'That’s it. That’s just how he did it.'), gift('potion')], [say('woman', 'It’s a stubborn one. So was he. There, between us we’ve got it.')])]],
        ['Ask about him', [say('woman', 'He could tie forty knots and couldn’t boil an egg. I’ve still got the pan.')]]),
      clue, leave('woman'),
    ] },
    // ---- Starfall
    'scout:5:0': { cast: { wraith: ['en_Chrono Wraith', 'Chrono Wraith'] }, steps: [
      note('You tap the left half. A clear note. You tap the right half. A lower one. You haven’t touched it again, but you hear a third.'),
      jolt('rumble'), act('Cover the stone!', [note('The third note chokes off. Whatever was coming through is only halfway here.'), edge], [note('The note climbs, and the air between the halves comes open.')]),
      enter('wraith'), say('wraith', 'You were late. You are late. You will be late.'),
      fight([['wraith', 'MAGE', 'TIME']], [say('wraith', 'Ah. You were on time.'), leave('wraith'), clue]),
    ] },
    'scout:5:1': { cast: { me: ['npc_scholar', 'Somebody Familiar'] }, steps: [
      note('Somebody is already here, reading the stone. They turn round before you’ve made a sound.'), enter('me'),
      say('me', 'You’re going to ask me if I’ve been waiting long.'),
      ask('me', 'Go on.',
        ['Have you been waiting long?', [say('me', 'I haven’t arrived yet.')]],
        ['Ask something else', [say('me', 'Oh! You’ve never done that before. Here. You usually need this about now.'), gift('elixir')]]),
      clue, say('me', 'Follow the shadow home. And when you meet somebody at this stone, be kind. They’ll be very surprised.'), leave('me'),
    ] },
    // ================================================================ scouting: the five villages
    'scout:6:0': { cast: { hound: ['en_Cinder Hound', 'Cinder Hound'] }, steps: [
      note('The plate is hot. Not sun-hot. Somebody-has-been-lying-on-this hot.'), jolt('roar'), enter('hound'),
      ask(null, 'The hound looks at you. It looks at your water skin.',
        ['Splash it', [jolt('sizzle'), note('It vanishes in steam and comes out half the size, and twice as cross.'), edge, fight([['hound', 'FIGHTER', 'FIRE']], [note('The hound trots off to find somewhere drier.'), leave('hound'), clue])]],
        ['Stand your ground', [fight([['hound', 'FIGHTER', 'FIRE']], [note('The hound gives you the plate, with great dignity.'), leave('hound'), clue])]]),
    ] },
    'scout:6:1': { cast: { carter: ['npc_farmer', 'Thirsty Carter'], donkey: ['npc_horse', 'Thirsty Donkey'] }, steps: [
      enter('carter', 'donkey'), say('carter', 'Please say that’s a pulley. We’ve been round three wells, and the donkey’s stopped speaking to me.'), clue,
      ask('carter', 'Will it turn?',
        ['Spin it and see', [act('Spin!', [jolt('coin'), say('carter', 'Listen to that! Like a cat purring!'), gift('herb')], [say('carter', 'It squeaks. So do I. It’ll do.')])]],
        ['Give the donkey your water', [say('carter', 'You hear that? That’s a happy donkey. That’s the first nice thing it’s said all week.')]]),
      leave('carter', 'donkey'),
    ] },
    'scout:7:0': { cast: { yeti: ['en_Yeti Brute', 'Yeti'] }, steps: [
      note('The sled tracks run straight and even. Next to them is another set of tracks. Each one is as long as your arm.'), jolt('thud'), jolt('thud'), enter('yeti'),
      say('yeti', 'SLED.'), ask('yeti', 'SLED GO WHERE.',
        ['Home, and you should too', [say('yeti', 'NO. SLED FUN.'), fight([['yeti', 'TANK', 'ICE']], [say('yeti', 'You fun too. Yeti go home.'), leave('yeti'), clue])]],
        ['Throw a snowball', [act('Throw!', [jolt('thud'), say('yeti', 'HA! HA HA! ...COLD.'), edge], [say('yeti', 'MISSED. MY TURN.')]), fight([['yeti', 'TANK', 'ICE']], [say('yeti', 'Good game. Same time next snow.'), leave('yeti'), clue])]]),
    ] },
    'scout:7:1': { cast: { keeper: ['npc_fisherman', 'Trailkeeper Une'] }, steps: [
      enter('keeper'), say('keeper', 'Mind the bucket! Pitch on your boots is pitch on your boots till spring.'), clue,
      ask('keeper', 'Storm’s an hour off, and I’ve one blaze left to paint. Lend a hand?',
        ['Paint the high side', [act('Paint!', [say('keeper', 'Clean as a whistle. They’ll see that from the ridge.'), gift('potion')], [say('keeper', 'It’s a bit wobbly. But the road’s a bit wobbly too.')])]],
        ['Hold the ladder', [say('keeper', 'Best job there is. Nobody thanks the one on the ladder’s bottom, so: thank you.')]]),
      leave('keeper'),
    ] },
    'scout:8:0': { cast: { thief: ['en_Bandit Archer', 'Bolt Thief'] }, steps: [
      note('Clink. Clink. Somebody is unscrewing the road.'), enter('thief'), say('thief', 'Two down, six to go. Oh! Evening. I’m from the city. The, er, bolt department.'),
      ask('thief', 'All above board.',
        ['What’s the department’s name?', [say('thief', 'The Department of... Bolts. And... running away!'), act('Trip him!', [jolt('thud'), note('He goes down in a shower of bolts.'), edge], [note('He skids to a stop, out of breath, and decides to fight instead.')]), fight([['thief', 'RANGER', 'RANGED']], [say('thief', 'I’m resigning from the department.'), leave('thief'), clue])]],
        ['Hand them over', [say('thief', 'Come and get them!'), fight([['thief', 'RANGER', 'RANGED']], [say('thief', 'Fine! They’re heavy anyway.'), leave('thief'), clue])]]),
    ] },
    'scout:8:1': { cast: { driver: ['npc_miner', 'Runaway Cart Driver'] }, steps: [
      jolt('rumble'), note('A cart is coming round the bend. There is nobody holding the brake.'),
      act('Grab the brake!', [jolt('clang'), note('The wheels bite. The cart stops with its nose just touching the violet cord.'), enter('driver'), say('driver', 'You stopped it! With your HANDS! Take something, please, take anything!'), gift('orb')],
        [jolt('thud'), note('The cart takes the soft bank instead, and settles down in the mud like a hen.'), enter('driver'), say('driver', 'She’s fine! She does this. That’s why there’s a cord there now.')]),
      clue, leave('driver'),
    ] },
    'scout:9:0': { cast: { shade: ['en_Shade Stalker', 'Lamp Eater'] }, steps: [
      note('You lift the glass. The last bit of light in it goes out, the way a candle does when somebody blows on it.'), jolt('whoosh'), enter('shade'),
      say('shade', 'Mine. The small lights are mine.'),
      act('Strike a match!', [note('The flame is tiny, and the thing in front of you hates it.'), edge], [note('The match snaps. In the dark, something laughs.')]),
      fight([['shade', 'ASSASSIN', 'DARK']], [say('shade', 'Too bright. Too bright.'), leave('shade'), clue]),
    ] },
    'scout:9:1': { cast: { child: ['npc_child', 'Small Lamplighter'] }, steps: [
      enter('child'), say('child', 'I’m not lost. I’m on duty.'), clue,
      ask('child', 'It’s my turn to do the low lamp. I can reach it. I just can’t reach it and hold the oil.',
        ['Hold the oil', [say('child', 'Steady. Steady. There! Did you see? It lit first time!'), gift('herb', 2)]],
        ['Lift them up', [say('child', 'I can see the WHOLE road from here!'), say('child', 'There’s somebody coming home. We were just in time.')]]),
      leave('child'),
    ] },
    'scout:10:0': { cast: { harpy: ['en_Harpy', 'Chime Harpy'] }, steps: [
      note('One chime is missing. You can still hear it. It’s ringing somewhere above you.'), jolt('whoosh'), enter('harpy'),
      say('harpy', 'Pretty! Shiny! Sings when I fly! MINE!'),
      ask('harpy', 'You want it? Catch it!',
        ['Jump for it', [act('Jump!', [note('You get a hand on the chime. The harpy, who is still holding it, comes down too.'), edge], [note('You land on your knees. She thinks this is the best thing she’s ever seen.')]), fight([['harpy', 'RANGER', 'WIND']], [say('harpy', 'Fine. It was getting heavy.'), leave('harpy'), clue])]],
        ['Whistle its note back', [note('She tilts her head. She forgets, for a moment, to flap.'), edge, fight([['harpy', 'RANGER', 'WIND']], [say('harpy', 'You sing nice. Come back and lose again.'), leave('harpy'), clue])]]),
    ] },
    'scout:10:1': { cast: { rider: ['npc_captain', 'Lost Courier'], horse: ['npc_horse', 'Courier’s Horse'] }, steps: [
      enter('rider', 'horse'), say('rider', 'Whoa! Is this Skyrest? I’ve had the mist in my ears for two hours.'), clue,
      ask('rider', 'I’ve got one letter left, and the ink’s run. What’s that say? “To the Waykeeper, at the...”',
        ['High road', [say('rider', 'High road! That’s it! That’s here! I’m not even late! Well, I’m a bit late.'), gift('potion')]],
        ['High toad', [say('rider', 'High toad.'), say('rider', 'It’s going to be “road”, isn’t it?')]]),
      leave('rider', 'horse'),
    ] },

    // ================================================================ Willowmere’s quests
    'road-watch:0': { cast: { poacher: ['en_Hill Bandit', 'Road Poacher'] }, steps: [
      note('A cart lies on its side across the road. It looks a bit too carefully tipped over.'), enter('poacher'),
      say('poacher', 'Toll road. Hand over your purse and you can walk back the way you came.'),
      ask('poacher', 'Well?', ['Never', [fight()]], ['Toss a stone into the bushes', [jolt('thud'), say('poacher', 'Who’s there? Show yourself!'), edge, fight()]]),
    ] },
    'broken-mileposts:0': { cast: { peddler: ['npc_merchant', 'Turned-Around Peddler'] }, steps: [
      enter('peddler'), say('peddler', 'Excuse me. Is this the way to Willowmere? I’ve asked that tree twice.'), clue,
      ask('peddler', 'There was a sign here yesterday, I’m sure of it.', ['Willowmere’s south', [say('peddler', 'South! Bless you. I’d have been selling pans to squirrels.'), gift('herb')]], ['Who took the sign?', [say('peddler', 'Two fellows with a saw, going north. They were laughing. I thought they were carpenters.')]]), leave('peddler'),
    ] },
    'broken-mileposts:1': { cast: { lookout: ['en_Bandit Archer', 'Sign Turner'] }, steps: [
      note('The sign is propped up neatly. The paint on the arrow is still wet.'), enter('lookout'), say('lookout', 'Hands off! That took me all morning!'),
      act('Duck!', [note('The arrow goes over your head and sticks in his own sign.'), edge], [note('The arrow takes a button off your coat.')]),
      fight([['lookout', 'RANGER', 'RANGED']], [say('lookout', 'You can keep the sign. The spelling was hard anyway.'), leave('lookout'), clue]),
    ] },
    'missing-steel:0': { cast: { rat: ['npc_boy', 'Hungry Runaway'] }, steps: [
      note('The lid of the crate is moving.'), enter('rat'), say('rat', 'Don’t shout! I’m not with them. I only got in because it was raining.'),
      ask('rat', 'They took all the swords and left the crate. It’s a good crate.', ['Give him your lunch', [say('rat', 'All of it? Then I’ll tell you. There’s a captain up the road. Watch for his friend with the bow.')]], ['Send him to Willowmere', [say('rat', 'Do they have beds? With the blanket part?')]]), leave('rat'), clue,
    ] },
    'last-roadblock:0': { cast: { captain: ['en_Hill Bandit', 'Poacher Captain'], lookout: ['en_Bandit Archer', 'Poacher Lookout'] }, steps: [
      enter('captain', 'lookout'), say('lookout', 'Boss. It’s them. The one who’s been beating everybody up.'), say('captain', 'I can see that.'),
      ask('captain', 'My sign. My crate. Now you want my road?', ['It was never yours', [say('captain', 'Then come and take it.'), fight()]], ['Your friend looks ready to run', [say('lookout', 'I’m not! I’m just standing near the exit!'), edge, fight()]]),
    ] },
    'trampled-furrows:0': { cast: { hen: ['npc_chicken', 'Witness'] }, steps: [
      enter('hen'), note('A hen is standing on the one rail that’s left. She has seen things.'), clue,
      act('Catch the hen!', [note('She allows it. There’s a warm egg where she was sitting, and a sprig of something useful.'), gift('herb'), leave('hen')], [note('You are now holding two feathers and some mud. The hen has gone home without you.'), leave('hen')]),
    ] },
    'trampled-furrows:1': { cast: { piglet: ['en_Thornback Boar', 'Young Thornback'] }, steps: [
      note('You follow the prints. The prints stop. Very slowly, you look up.'), jolt('rumble'), enter('piglet'),
      act('Sidestep!', [jolt('thud'), note('It charges straight past you and into a tree.'), edge], [jolt('thud'), note('You find out how the fence felt.')]),
      fight([['piglet', 'FIGHTER', 'NATURE']], [note('The young boar shakes its ears and trots back to the hollow.'), leave('piglet'), clue]),
    ] },
    'boar-at-the-boundary:0': { cast: { boar: ['en_Thornback Boar', 'Bristleback Boar'] }, steps: [
      note('The mud in the wallow is steaming. Then the mud opens one eye.'), jolt('roar'), enter('boar'),
      ask(null, 'It’s much bigger than the prints.', ['Bang your shield and shout', [jolt('clang'), fight()]], ['Roll it a turnip', [note('It eats the turnip. It enjoys the turnip. It has now forgotten where it was going to charge.'), edge, fight()]]),
    ] },
    'scouts-satchel:0': { cast: { stag: ['en_Moss Sprite', 'Moss Sprite'] }, steps: [
      enter('stag'), note('A moss sprite is sitting on the satchel, wearing the strap as a hat.'),
      ask('stag', 'Mine-hat?', ['Swap it for a flower', [say('stag', 'BETTER hat!'), leave('stag')]], ['Bow politely', [note('It bows back. The hat falls off. It is far too embarrassed to pick it up.'), leave('stag')]]), clue,
    ] },
    'a-place-on-the-team:0': { cast: { stag: ['cls_MONSTROSITY', 'Briar Stag'] }, steps: [
      note('Every bird in the clearing stops at the same moment.'), jolt('rumble'), enter('stag'),
      ask(null, 'It lowers its antlers. It’s waiting to see what you’ll do.', ['Lower your head too', [note('It paws the ground, once. That was good manners. This is still its clearing.'), edge, fight()]], ['Draw your weapon', [jolt('clang'), fight()]]),
    ] },
    'whispers-at-the-well:0': { cast: { cat: ['npc_cat', 'Well Cat'] }, steps: [
      enter('cat'), note('A cat sits on the rim of the well and looks down it. It looks at you. It looks down it again.'),
      ask(null, 'Do you look?', ['Look down the well', [jolt('splash'), note('Far below, a ring of ripples opens, and then a second, and then a third. Nobody dropped anything.')]], ['Stroke the cat', [note('It leans into your hand. Its fur stands straight up.')]]), clue, leave('cat'),
    ] },
    'whispers-at-the-well:1': { cast: { girl: ['npc_girl', 'Hopscotch Girl'] }, steps: [
      enter('girl'), say('girl', 'You’re standing on seven.'), ask('girl', 'I didn’t draw the lantern part. It was there when I got up.', ['Hop to the end', [act('Hop!', [say('girl', 'You’re good! Grown-ups always miss the lantern.')], [say('girl', 'You touched the line! Everybody touches the line.')])]], ['Did you see who drew it?', [say('girl', 'No. But I heard a bell.')]]), clue, leave('girl'),
    ] },
    'faint-lanterns:0': { cast: { sprite: ['en_Moss Sprite', 'Curious Sprite'] }, steps: [
      note('The lantern rocks, all by itself. Something inside it says “oof”.'), enter('sprite'),
      ask('sprite', 'Warm went out!', ['Light it again', [say('sprite', 'WARM!'), note('It runs three circles round you and drops something it has clearly been saving.'), gift('orb')]], ['Who carried this?', [say('sprite', 'Bell-person. Sad. Walked to the listening stones.')]]), clue, leave('sprite'),
    ] },
    'faint-lanterns:1': { cast: { shade: ['en_Shade Stalker', 'Listening Shade'] }, steps: [
      note('You step into the ring. All the sound goes away: the wind, your boots, your own breath.'), jolt('whoosh'), enter('shade'),
      act('Clap your hands!', [jolt('clang'), note('Sound comes back all at once, and the shade flinches.'), edge], [note('You try to shout. Nothing comes out.')]),
      fight([['shade', 'ASSASSIN', 'DARK']], [say('shade', 'I was only listening.'), leave('shade'), clue]),
    ] },
    'borrowed-bell:0': { cast: { keeper: ['npc_oldman', 'Old Bell Keeper'] }, steps: [
      enter('keeper'), say('keeper', 'If you’ve come to steal the bell, somebody’s beaten you to it.'), ask('keeper', 'Forty years I rang it. Do you know what I miss?', ['The sound', [say('keeper', 'No. The bit just after.')]], ['The quiet after it', [say('keeper', 'Oh. You’d have made a good keeper.')]]), clue, leave('keeper'),
    ] },
    'pact-in-the-grove:0': { cast: { warden: ['en_Moss Sprite', 'Grove Warden'] }, steps: [
      note('The lamp in your hand burns green. Something small is standing in the middle of the circle. Its shadow is as tall as the trees.'), jolt('rumble'), enter('warden'),
      ask('warden', 'You came with a light and without a bell. Why?', ['To make a pact', [say('warden', 'A pact is a promise with bruises. Begin.'), fight()]], ['To listen first', [note('The wind settles. The shadow gets a little shorter.'), say('warden', 'Then hear me. And hold your ground.'), edge, fight()]]),
    ] },
    'unmarked-parcel:0': { cast: { dog: ['npc_dog', 'Post Dog'] }, steps: [
      enter('dog'), note('A dog sniffs the parcel under your arm, then the wall, then the parcel again. It sits down, very pleased with itself.'), clue, leave('dog'),
    ] },
    'unmarked-parcel:1': { cast: { man: ['npc_villager', 'Man With His Collar Up'] }, steps: [
      enter('man'), say('man', 'Nice weather for lanterns.'), ask('man', 'I said: nice weather for lanterns.', ['Only after dark', [say('man', 'You’re not the usual one. You’re better at it. Look behind the barrel.'), gift('herb')]], ['It’s sunny', [say('man', 'So it is. Good day.')]]), leave('man'), clue,
    ] },
    'wax-seal:0': { cast: { crow: ['en_Harpy', 'Seal Snatcher'] }, steps: [
      note('The seal glints in the grass. You aren’t the only one who’s noticed.'), jolt('whoosh'), enter('crow'), say('crow', 'Shiny! Saw it first!'),
      act('Grab it!', [note('You get the seal. She gets a mouthful of grass.'), edge], [note('She gets the seal. You get a mouthful of feathers.')]),
      fight([['crow', 'RANGER', 'WIND']], [say('crow', 'It doesn’t even taste nice!'), leave('crow'), clue]),
    ] },
    'wax-seal:1': { cast: { courier: ['npc_detective', 'Night Courier'] }, steps: [
      note('You run a thumb over the carving. Behind you, somebody says, very quietly:'), enter('courier'),
      ask('courier', 'Who told you to look on that side?', ['Nobody. I just looked', [say('courier', 'Hm. Most people don’t. The cart’s down the quiet trail. You didn’t hear that from me.')]], ['Pip did', [say('courier', 'The boy? He’s nine! ...He’s good. Take this, and tell him he’s hired in ten years.'), gift('potion')]]), leave('courier'), clue,
    ] },
    'couriers-payday:0': { cast: { ghost: ['en_Hill Bandit', 'Payday Robber'] }, steps: [
      note('The chest is where the keeper said it would be. So is somebody with a crowbar.'), enter('ghost'),
      ask('ghost', 'Finders keepers. I found it five minutes ago.', ['Share the lifting, then', [say('ghost', 'I’m not falling for... actually, it is heavy.'), note('He bends down. You don’t.'), edge, fight([['ghost', 'FIGHTER', 'PHYSICAL']], [leave('ghost'), clue])]], ['Put the crowbar down', [say('ghost', 'Make me!'), fight([['ghost', 'FIGHTER', 'PHYSICAL']], [leave('ghost'), clue])]]),
    ] },
    'market-shortfall:0': { cast: { cow: ['npc_cow', 'Cow'] }, steps: [
      enter('cow'), note('A cow is eating the evidence.'), act('Save the tally!', [note('You win the tally. The cow keeps the straw. Both sides are happy.'), gift('herb')], [note('You win half the tally. It’s the half with the writing on.')]), clue, leave('cow'),
    ] },
    'market-shortfall:1': { cast: { a: ['en_Hill Bandit', 'Crate Lifter'] }, steps: [
      note('The ruts end at a fire, still warm. There’s a pan on it, and nobody holding the pan.'), jolt('clang'), enter('a'), say('a', 'That’s MY pan.'),
      act('Catch the pan!', [jolt('clang'), note('It’s a good pan. It’s a good shield, too.'), edge], [jolt('clang'), note('It’s a very good pan.')]),
      fight([['a', 'FIGHTER', 'PHYSICAL']], [say('a', 'Talk to the tollkeeper. I only carry things!'), leave('a'), clue]),
    ] },
    'toll-collectors:0': { cast: { toll: ['en_Hill Bandit', 'False Tollkeeper'] }, steps: [
      enter('toll'), say('toll', 'Halt. Ten gold for the road. Five for the bridge. Three for the air.'),
      ask('toll', 'Royal orders. I’ve got a hat and everything.', ['Show me the orders', [say('toll', 'They’re... at home. In my other hat.'), edge, fight()]], ['Here’s my payment', [note('You put up your fists.'), fight()]]),
    ] },
    'market-charter:0': { cast: { golem: ['en_Magma Golem', 'Strongbox Guard'] }, steps: [
      note('The strongbox has a keyhole. The rock beside it has two eyes.'), jolt('rumble'), enter('golem'),
      ask('golem', 'WHO OWNS THE ROAD.', ['Everybody who walks it', [note('Stone grinds. That might have been a smile.'), say('golem', 'CORRECT. NOW THE OTHER TEST.'), edge, fight([['golem', 'FIGHTER', 'FIRE']], [say('golem', 'PASS, MERCHANT.'), leave('golem'), clue])]], ['Me', [say('golem', 'INCORRECT.'), fight([['golem', 'FIGHTER', 'FIRE']], [say('golem', 'PERHAPS A LITTLE.'), leave('golem'), clue])]]),
    ] },
    'roads-beyond-willowmere:0': { cast: { hound: ['npc_dog', 'Cart Dog'] }, steps: [
      enter('hound'), note('A cart dog is lying across the freight tag. There’s no cart. It’s still guarding.'),
      ask(null, 'It growls, but only because it’s supposed to.', ['Say “Good dog. Job done.”', [note('The tail goes once, twice, and then all of the dog goes. It gives you the tag, and trots off home down the west road.')]], ['Sit and wait with it', [note('You sit together for a while. By and by it decides you’re a sort of cart, and hands over the tag.')]]), leave('hound'), clue,
    ] },
    'roads-beyond-willowmere:1': { cast: { wolf: ['en_Frost Wolf', 'Far-From-Home Wolf'] }, steps: [
      note('The wax smells of pine. Something else on this road thinks so too.'), jolt('roar'), enter('wolf'),
      act('Hold it off!', [note('You get a branch between you and the teeth.'), edge], [note('It’s fast. It has had a long, hungry walk from the north.')]),
      fight([['wolf', 'FIGHTER', 'ICE']], [note('The wolf turns north again. It’s been following the smell of home.'), leave('wolf'), clue]),
    ] },
    'copperwell-cistern:0': { cast: { kid: ['npc_child', 'Bucket Kid'] }, steps: [
      enter('kid'), say('kid', 'It used to go up to HERE on me. Now it doesn’t go up to anything.'), ask('kid', 'Is it broken?', ['It’s resting', [say('kid', 'Like Grandpa.')]], ['Help me look for more', [act('Lift the lid!', [jolt('thud'), say('kid', 'There’s an arrow! And somebody’s lunch money!'), gift('herb')], [say('kid', 'You nearly had it. I’ll get my cousin.')])]]), clue, leave('kid'),
    ] },
    'copperwell-cistern:1': { cast: { golem: ['en_Sand Viper', 'Cistern Viper'] }, steps: [
      note('Water, in the desert. Of course somebody lives in it.'), jolt('splash'), enter('golem'),
      ask(null, 'The viper has wrapped itself twice round the cover.', ['Drum on the stone', [jolt('thud'), note('Snakes hear with their bellies. This one has just heard an avalanche.'), edge, fight([['golem', 'ASSASSIN', 'POISON']], [leave('golem'), clue])]], ['Pull the cover off', [fight([['golem', 'ASSASSIN', 'POISON']], [leave('golem'), clue])]]),
    ] },
    'pinewatch-whiteout:0': { cast: {}, steps: [
      note('The wind drops the snow like a curtain. You can’t see the road. You can’t see your feet.'), jolt('whoosh'),
      act('Ring the bell!', [jolt('clang'), note('One clear note. Far off, a second bell answers, and you know which way is down.'), gift('potion')], [note('Your glove slips on the ice. The wind rings it for you, in the end, and you follow the sound.')]), clue,
    ] },
    'pinewatch-whiteout:1': { cast: { witch: ['en_Glacier Witch', 'Glacier Witch'] }, steps: [
      note('The ribbon points straight out. So does the wind. Then, all at once, neither of them moves.'), enter('witch'),
      ask('witch', 'I cleared this ridge for me. I like the view.', ['Share it', [say('witch', 'With sleds? With bells? ...Win, and I’ll think about it.'), edge, fight([['witch', 'MAGE', 'ICE']], [say('witch', 'Sleds on Tuesdays.'), leave('witch'), clue])]], ['The sleds need it more', [say('witch', 'How cold of you. I like that.'), fight([['witch', 'MAGE', 'ICE']], [say('witch', 'Very well. But I’m keeping the ribbon stiff.'), leave('witch'), clue])]]),
    ] },
    'harbor-freight-routes:0': { cast: { crew: ['npc_miner', 'Quay Loader'] }, steps: [
      enter('crew'), ask('crew', 'Oi! Is this lot water or wool? The label’s wet.', ['Bucket mark: water', [say('crew', 'Water! That’s why it’s so heavy. And so... splashy.')]], ['Shake it and listen', [jolt('splash'), say('crew', 'Huh. We’ve got a machine for that. You’re quicker.')]]), clue, leave('crew'),
    ] },
    'harbor-freight-routes:1': { cast: { crate: ['en_Riot Mech', 'Loading Mech'] }, steps: [
      jolt('rumble'), enter('crate'), say('crate', 'UNSCHEDULED PERSON IN BAY. PLEASE BE A CRATE.'),
      ask('crate', 'YOU ARE NOT A CRATE.', ['Beep back at it', [say('crate', '...RUDE. REBOOTING.'), edge, fight([['crate', 'TANK', 'ELECTRIC']], [say('crate', 'PERSON ACCEPTED. HAVE A NICE FREIGHT.'), leave('crate'), clue])]], ['Look for the off switch', [fight([['crate', 'TANK', 'ELECTRIC']], [say('crate', 'SWITCH FOUND. GOOD NIGHT.'), leave('crate'), clue])]]),
    ] },

    // ================================================================ the other towns’ quests
    'nine-wells:0': { cast: { goat: ['npc_sheep', 'Well Sheep'] }, steps: [
      enter('goat'), note('A sheep is drinking from the trough. It looks up, dripping, and doesn’t move over.'),
      ask(null, 'You count the cuts out loud. The sheep listens.', ['One to eight', [note('It goes back to drinking. Eight sounds right to a sheep.')]], ['One to nine', [note('It stops. It looks down the road, and then at you. Even the sheep knows.')]]), clue, leave('goat'),
    ] },
    'nine-wells:1': { cast: { hound: ['en_Cinder Hound', 'Dune Hound'] }, steps: [
      clue, jolt('roar'), note('Somebody has left something here to keep people from looking too closely.'), enter('hound'),
      act('Swing the rope!', [note('It’s a useless well, but a perfectly good rope.'), edge], [note('The rope, at least, is real. The hound is already through it.')]),
      fight([['hound', 'FIGHTER', 'FIRE']], [note('It runs off up the road, toward somebody’s campfire.'), leave('hound')]),
    ] },
    'the-ninth-well:0': { cast: { tout: ['en_Bandit Archer', 'Dune Tout'], cask: ['en_Hill Bandit', 'Cask Guard'] }, steps: [
      enter('tout', 'cask'), say('tout', 'Welcome, welcome! Water! Fresh water! Only a hundred gold a cup!'),
      ask('tout', 'You look thirsty, friend.', ['Pour it out on the sand', [note('Everyone watches it go. The guard looks as if he might cry.'), edge, fight()]], ['I’ve seen your well', [say('cask', 'They’ve seen the well, boss.'), say('tout', 'Then they’ve seen too much!'), fight()]]),
    ] },
    'lamp-on-the-ice:1': { cast: { fox: ['npc_cat', 'Snow Cat'] }, steps: [
      enter('fox'), note('A white cat is sitting exactly where the lamp must have stood. The snow under it has melted.'), clue,
      act('Stay very still...', [note('It climbs into your lap, stays for a minute, and leaves you the warm spot.'), leave('fox')], [note('It’s gone. There are only prints, and they stop halfway.'), leave('fox')]),
    ] },
    'one-bowl-too-many:0': { cast: {}, steps: [
      note('The door is under the snow. You can hear the roof thinking about it.'), jolt('rumble'),
      act('Hold the beam!', [jolt('thud'), note('It holds. You breathe out, and so does the hut.')], [jolt('thud'), note('Half the drift comes in with you. The other half was polite enough to wait.')]), clue,
    ] },
    'one-bowl-too-many:1': { cast: { ridge: ['en_Frost Wolf', 'Ridge Wolf'], drift: ['en_Frost Wolf', 'Drift Wolf'] }, steps: [
      note('Two sets of eyes on the path. There’s a small mitten in the snow between you and them.'), jolt('roar'), enter('ridge', 'drift'),
      ask(null, 'They haven’t seen you yet.', ['Snatch the mitten and shout', [fight()]], ['Climb round above them', [note('You come down on them with half the ridge behind you.'), edge, fight()]]),
    ] },
    'one-bowl-too-many:2': { cast: {}, steps: [
      clue, ask(null, 'There’s a flat stone by your boot, just the right size.', ['Add it for those who came this way', [jolt('thud'), note('It fits as though it had been waiting. From up here, very small, you can see a lamp.')]], ['Leave it for them to add', [note('You set it where they’ll find it. From up here, very small, you can see a lamp.')]]),
    ] },
    'the-empty-shift:1': { cast: { mech: ['en_Volt Runner', 'Stray Current'] }, steps: [
      note('The splice sparks. The spark stands up.'), jolt('thunder'), enter('mech'),
      act('Ground it!', [jolt('sizzle'), note('It goes down your spade and into the earth, most of it.'), edge], [note('Your hair will be like this until Thursday.')]),
      fight([['mech', 'ASSASSIN', 'ELECTRIC']], [note('It folds itself back into the cable, where it belongs. The tide duty goes on.'), leave('mech'), clue]),
    ] },
    'tide-at-the-door:0': { cast: { a: ['en_Syndicate Gunner', 'Copper Stripper'], b: ['en_Hill Bandit', 'Line Cutter'] }, steps: [
      enter('a', 'b'), say('b', 'Last cable, and then we’re rich.'), say('a', 'What’s it for, anyway?'), say('b', 'Who cares?'),
      ask(null, 'Behind them, the sea is a good deal higher than the street.', ['It’s holding back the tide!', [say('a', 'It’s WHAT?'), note('One of them looks at the sea. You use the moment.'), edge, fight()]], ['Step away from the line', [say('b', 'Or what?'), fight()]]),
    ] },
    'tide-at-the-door:1': { cast: {}, steps: [
      jolt('rumble'), note('The gate groans. The winch slips one notch. Then another.'),
      act('Lean on the winch!', [jolt('clang'), note('The tooth catches. Somewhere under the street, the sea changes its mind.'), gift('potion')], [note('It slips twice more, and then a hook comes down out of the dark and takes the weight. There’s weed on it.')]), clue,
    ] },
    'somebody-knocking:1': { cast: {}, steps: [
      clue, ask(null, 'Your fist is already resting on the stone.', ['Knock back, three times', [jolt('thud'), jolt('thud'), jolt('thud'), note('Silence. A long one. Then, quick and light and all at once, like somebody running to a door.')]], ['Keep listening', [note('You listen until your ear is numb. It never misses a beat. Whoever it is has been practising.')]]),
    ] },
    'still-here:0': { cast: { creeper: ['en_Shade Stalker', 'Stair Creeper'], rot: ['en_Plague Doctor', 'Cellar Rot'] }, steps: [
      note('The stair goes down, and the smell comes up.'), jolt('whoosh'), enter('creeper', 'rot'), say('creeper', 'They ring. We wait. They get slower.'),
      ask('creeper', 'You are in the way of the waiting.', ['Hold up your lamp', [note('They’ve been down here for a very long time without one.'), edge, fight()]], ['They’re not yours', [say('rot', 'Not yet.'), fight()]]),
    ] },
    'still-here:1': { cast: {}, steps: [
      clue, ask(null, 'You could reach the bell from here.', ['Ring it, once', [jolt('clang'), note('Behind the rubble there’s a scrape, a gasp, and a great many voices all saying “shh” at the same time.')]], ['Whisper through the gap', [note('“Is anybody there?” For a moment there’s nothing. Then, very politely, somebody says: “Are you?”')]]),
    ] },
    'one-hour-apart:2': { cast: { wraith: ['en_Chrono Wraith', 'Stray Minute'] }, steps: [
      note('You reach for the trowel. It’s in your hand already. You haven’t picked it up yet.'), jolt('rumble'), enter('wraith'), say('wraith', 'Spare a minute? I’m one short.'),
      ask('wraith', 'Just one. You’d hardly notice.', ['Which minute?', [note('It has to think about that. It takes about a minute.'), edge, fight([['wraith', 'MAGE', 'TIME']], [say('wraith', 'I’ll ask on the west side.'), leave('wraith'), clue])]], ['No', [say('wraith', 'You said that last time.'), fight([['wraith', 'MAGE', 'TIME']], [say('wraith', 'And that.'), leave('wraith'), clue])]]),
    ] },
    'the-hour-between:2': { cast: { hour: ['en_Chrono Wraith', 'The Borrowed Hour'] }, steps: [
      note('It’s nine o’clock. It’s still nine o’clock. Something is standing in the gap where ten ought to be.'), jolt('rumble'), enter('hour'),
      ask('hour', 'They lent me out, night after night. Nobody ever asked for me back.', ['We’re asking now', [note('The hands on every clock in Starfall twitch, all at once.'), say('hour', 'You’re late. But you did ask.'), edge, fight()]], ['Give it back', [say('hour', 'Which part of it?'), fight()]]),
    ] },
    // ================================================================ the quiet stops inside the towns
    'the-ninth-well:2': { cast: { kid: ['npc_child', 'Bucket Carrier'] }, steps: [
      enter('kid'), say('kid', 'My gran says it’s a dry well. She says it’s a well for show.'),
      act('Dig!', [jolt('mine'), note('You dig like a dog after a bone. Sand goes everywhere, and a good deal of it is on you.')], [jolt('mine'), say('kid', 'You’re doing it wrong. Here. Two hands!')]), clue,
      ask('kid', 'It’s COLD! Is that water? Is that what it does?', ['Go and get everybody', [say('kid', 'EVERYBODY! GRAN! IT’S A REAL ONE!')]], ['Hold my place', [note('The Bucket Carrier puts the bucket down on the exact spot, and sits on it, like a guard.')]]), leave('kid'),
    ] },
    'lamp-on-the-ice:0': { cast: { fisher: ['npc_fisherman', 'Night Fisher'] }, steps: [
      enter('fisher'), say('fisher', 'Careful. It’s thinner there. Whoever that was, they knew to go round.'), clue,
      ask('fisher', 'I fish till late. I see a light, some nights. I never asked.', ['How late?', [say('fisher', 'After the last boat’s bell. There hasn’t been a last boat in years. I ring it all the same.')]], ['Why didn’t you ask?', [say('fisher', 'It didn’t look like the sort of light you shout at.')]]), leave('fisher'),
    ] },
    'the-empty-shift:0': { cast: { hand: ['npc_miner', 'Night Loader'] }, steps: [
      jolt('clang'), note('High above you the hook swings, once, and stops. There isn’t any wind.'), enter('hand'), say('hand', 'It does that. We’ve stopped looking up.'), clue,
      ask('hand', 'We had a vote about who’d go up and check. It was a tie. Nobody, and nobody.', ['Wave at the cab', [jolt('blip'), note('One blue light on the crane blinks. It might have been going to do that anyway.')]], ['Weed? On a crane?', [say('hand', 'Sea weed. And we unload on the dry side. So you tell me.')]]), leave('hand'),
    ] },
    'somebody-knocking:0': { cast: { neighbor: ['npc_girl', 'Doubtful Neighbor'] }, steps: [
      enter('neighbor'), say('neighbor', 'It’s the wind. I tell the child every night. It’s only the wind.'),
      act('Hold your breath', [note('There. Under the wind. Under the street.')], [note('You hear your own heart. Then you hear something else, and it’s not in time with it.')]), clue,
      ask('neighbor', 'Well? It’s the wind, isn’t it?', ['Put your hand here', [note('The neighbor touches the bronze, and takes the hand away again quickly.'), say('neighbor', '…That’s not wind.')]], ['There isn’t any wind', [say('neighbor', 'No. No, there isn’t, is there? I’m going in now.')]]), leave('neighbor'),
    ] },
    'still-here:3': { cast: { a: ['npc_oldman', 'Miner’s Grandson'], b: ['npc_oldwoman', 'Candle Seller'] }, steps: [
      enter('a', 'b'), say('b', 'Who’s ringing? Who’s died?'), say('a', 'Shh. Let them count.'),
      act('Three. And then one.', [jolt('clang'), jolt('clang'), jolt('clang'), note('A breath.'), jolt('clang')], [jolt('clang'), jolt('clang'), note('The rope slips. The old man puts his hands over yours, and you pull the rest together.'), jolt('clang')]), clue,
      say('a', 'That’s my grandfather’s ring. That’s his. I’d know it anywhere, and I never heard it in my life.'), leave('a', 'b'),
    ] },
    'one-hour-apart:0': { cast: { west: ['npc_scholar', 'West Side Clerk'] }, steps: [
      enter('west'), say('west', 'It’s nine. It’s always nine when somebody asks. What’s it like over there? On the EAST side?'), clue,
      ask('west', 'They’re an hour ahead, you know. They think they’re so clever.', ['They say it’s you who’s behind', [say('west', 'They WOULD say that. They’ve had an hour to think of it.')]], ['When did you last go across?', [say('west', 'I set off once. It was yesterday when I got there.')]]), leave('west'),
    ] },
    'one-hour-apart:1': { cast: { east: ['npc_librarian', 'East Side Clerk'] }, steps: [
      enter('east'), say('east', 'You’ve come from the west side. You’ve got that look. Behind.'),
      act('Wipe off the dust', [note('One night’s worth comes off on your sleeve. There’s another one under it.')], [note('You sneeze. Two nights of dust go up, and one of them seems to come down first.')]), clue, say('east', 'Two nights? But I dusted it last night. I dust it every… Oh.'), leave('east'),
    ] },
    'the-hour-between:0': { cast: { mason: ['npc_oldman', 'Old Mason'] }, steps: [
      act('Mind the step!', [note('It tips under you. You’re ready for it. You can’t think why.')], [jolt('thud'), note('It tips, and down you go. It feels like the hundredth time.')]), enter('mason'), say('mason', 'I’ll fix that. I’ll do it tonight. It’s an easy job. It’s funny I never got round to it.'), clue,
      ask('mason', 'What are you looking at my thumb for?', ['Press it here', [note('He does. It goes in like a key.'), say('mason', 'Well, I never.'), note('He has, though. About two hundred times.')]], ['No reason', [say('mason', 'It aches, that thumb. It aches as if I’d been working.')]]), leave('mason'),
    ] },
    'the-hour-between:3': { cast: {}, steps: [
      note('Every window on the square has a face in it. None of them know why they got up.'), act('One, two… stop!', [jolt('click'), note('Both hands stop. It’s the quietest thing you’ve ever done.')], [jolt('click'), note('You’re a hair late. So is Orin, by just the same hair.')]), clue,
      jolt('clang'), jolt('light'), note('It’s one minute past nine. Somebody up at a window begins to clap, and then stops, amazed, because it’s a new sound.'),
    ] },
  };

  /** Every list of steps in a scene: its own, and those behind replies, prompts and fights. */
  function lists(scene) {
    const all = [], walk = steps => { all.push(steps); for (const s of steps) {
      if (s[0] === 'ask') s.slice(3).forEach(([, then]) => walk(then));
      if (s[0] === 'act') { walk(s[2]); walk(s[3]); }
      if (s[0] === 'fight' && s[2]) walk(s[2]);
    } };
    walk(scene.steps); return all;
  }
  /** Foe records for AVEngine.makeEnemy, the first `most` of them: the sprite on the map is the sprite in the battle. */
  const foes = (scene, list, most) => list.slice(0, Math.max(1, most)).map(([id, cls, element]) => ({ name: scene.cast[id][1], cls, element, sprite: scene.cast[id][0], ...(most <= 1 && { hpMult: ALONE }) }));
  /** Sprite of a foe a quest names itself, taken from the scene in front of its fight. */
  const spriteOf = (scene, name) => Object.values(scene?.cast || {}).find(c => c[1] === name)?.[0];

  root.AVSiteScenes = { scenes, EDGE, ALONE, ACT_MS, SCOUT_LEVEL, lists, foes, spriteOf,
    steps: { enter, leave, spring, say, note, jolt, clue, edge, ask, act, gift, fight } }; // js/rift_scenes.js writes its scenes with the same words
})(typeof window !== 'undefined' ? window : globalThis);
