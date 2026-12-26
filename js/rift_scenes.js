/* What happens at the stops of the universe quests (js/world_quest_data.js). Same steps as js/site_scenes.js, which explains
 * them, and the scenes are added to its table. Pure data (runs in Node). Three things are particular to these quests:
 *   - f0, f1, f2 are the foes of the fight the quest is about to start. Nobody has to list them, and they follow the player's
 *     earlier answers, so their lines must suit every version of the foe.
 *   - A cast member who lives on the map is that person, not a copy: they speak from where they stand, or walk over with
 *     ['enter'] and go home afterwards. Our own people only: famous characters are never given lines.
 *   - A stop that ends in a question of its own (`ask` in the quest) asks it when the scene is over, so its scene has no ['clue'].
 * The line on the fight's panel is the quest's own `intro`. A scene leads up to it and doesn't repeat it.
 * Godot: part of the same scene Resources. */
(function (root) {
  'use strict';
  const { enter, leave, say, note, jolt, clue, edge, ask, act, gift, fight } = root.AVSiteScenes.steps;
  const go = fight();

  Object.assign(root.AVSiteScenes.scenes, {
    // ================================================================ Demon Slayer · Nine Lamps to Morning
    'nine-lamps:0': { cast: {}, steps: [
      note('You stand by the lamp. One minute. Two. Then the flame leans over, as if somebody had breathed in.'), jolt('whoosh'),
      act('Shield the flame!', [note('Your hands close round the glass. Something cold taps on your knuckles, politely. Then less politely.'), edge], [note('The flame is down to a thread, and somebody is holding the other end.')]), enter('f0'), go,
    ] },
    'nine-lamps:1': { cast: { omasa: ['npc_oldwoman', 'Omasa'] }, steps: [
      say('omasa', 'Is it gone? Don’t tell me what it looked like. Was it tall? Don’t tell me.'), clue,
      ask('omasa', 'So it wasn’t the wind.', ['It has cold hands', [say('omasa', 'Then it wants soup. I’m joking. I’m mostly joking. Go and ask Kinu.')]], ['It went over the roofs', [say('omasa', 'Forty years I’ve swept under those roofs, and I never once thought to look up.')]]),
    ] },
    'nine-lamps:3': { cast: {}, steps: [
      note('This is the end of the carpet. The last lamp behind you goes out. Then the one beside you.'), jolt('whoosh'), enter('f0'),
      ask(null, 'It walks down the dark like somebody coming home. It hasn’t seen you yet.', ['Strike a match', [jolt('sizzle'), note('It screams at a flame the size of a fingernail.'), edge, go]], ['Block the way', [note('It stops. It isn’t used to there being an end.'), go]]),
    ] },
    'nine-lamps:4': { cast: { omasa: ['npc_oldwoman', 'Omasa'], kid: ['npc_girl', 'Girl in a Nightgown'] }, steps: [
      act('Strike the match', [jolt('sizzle'), note('First time. Your hands aren’t even shaking.')], [jolt('sizzle'), note('It goes out. So does the next one. The third one is feeling generous.')]), jolt('light'), clue,
      enter('kid'), say('kid', 'I counted them from my window. There’s nine! There’s never nine!'), leave('kid'), say('omasa', 'Well, early bird? Are you going to stand there, or are you going to eat?'),
    ] },

    // ================================================================ 7ds · Seven Barrels, Six Names
    'seven-barrels:0': { cast: { tosk: ['npc_villager', 'Name Number Four'] }, steps: [
      enter('tosk'), say('tosk', 'That’s me, fourth one down! I paid. I paid most of it. Put down that I paid most of it.'), clue,
      ask('tosk', 'That last one’s not from round here. Look at that handwriting!', ['Did you see who wrote it?', [say('tosk', 'I saw his boots. I was hiding at the time, so I saw them very well. Try the old battlefield.')]], ['He pressed very hard', [say('tosk', 'He pressed politely. He’d have gone through the wall otherwise.')]]), leave('tosk'),
    ] },
    'seven-barrels:2': { cast: {}, steps: [
      jolt('thud'), note('The bridge goes up and down. Then you see that it isn’t the bridge.'), jolt('thud'), enter('f0'), say('f0', 'Halt. Kindly. There is a toll. There has always been a toll.'),
      ask('f0', 'I forget what it is, however. Nobody has ever stayed to pay.', ['Is it a riddle?', [note('He thinks so hard that he lowers his shield.'), edge, go]], ['Is it a fight?', [say('f0', 'That’s it! Thank you. It was on the tip of my axe.'), go]]),
    ] },
    'seven-barrels:3': { cast: { knight: ['mon_golem_brown', 'The Toll-Knight'] }, steps: [
      note('You sit down on the footstool to catch your breath. The footstool sloshes.'), enter('knight'), say('knight', 'Not on that! That one is for best.'), clue, say('knight', 'I have never been to a sharing. Do I bring my own mug?'), leave('knight'),
    ] },
    'seven-barrels:4': { cast: { wenna: ['npc_farmer', 'Wenna Tull'], tosk: ['npc_villager', 'Name Number Four'] }, steps: [
      enter('tosk'), say('tosk', 'He’s HUGE. Is he with you? Don’t answer that. Does he sing?'), clue,
      act('Raise your tankard!', [jolt('clang'), note('Eight tankards meet over the table. One of them is the size of a bucket, and it’s the most careful of all.')], [jolt('clang'), note('You’re a beat behind. The Toll-Knight waits for you, so everybody else does too.')]), say('wenna', 'Seven barrels, seven names. Look at that. It adds up.'),
    ] },

    // ================================================================ Dragon Ball Z · A Lunch Too Heavy to Lift
    'heavy-lunch:0': { cast: {}, steps: [
      note('The radish has leaves, and the leaves are all you can see. You take hold. The radish takes hold back.'),
      act('Heave!', [jolt('thud'), note('POP. You sit down in the river, holding the biggest one.')], [jolt('thud'), note('Your hands come up without a radish in them. You ask it nicely. POP.')]), clue,
    ] },
    'heavy-lunch:1': { cast: {}, steps: [
      note('A very large man is kneeling in front of a very small lunchbox. The veins on his neck are spelling something.'), enter('f0'), say('f0', 'Nobody touch it. I’ve nearly got the corner up.'),
      ask('f0', 'You’re from the kitchen. You’ve come to take it BACK.', ['I’ve brought you radishes', [say('f0', 'RADISHES!'), note('He lets go with both hands to look. The lid comes down on his thumb.'), edge, go]], ['Let me try the lid', [say('f0', 'Over my dead lunch!'), go]]),
    ] },
    'heavy-lunch:3': { cast: {}, steps: [
      enter('f0'), say('f0', 'Stand back. One. Two…'), jolt('thunder'), note('The lid goes straight up. It doesn’t come down again for some time.'), say('f0', 'Egg. She put in an EGG. Hold on.'),
      act('Wait for him to chew', [note('You let him finish. He bows, and puts down two hundred kilos of wristbands to make it fair.'), edge], [note('You twitch. He eats the rest in one go, rice, box paper and all.')]), go,
    ] },

    // ================================================================ Bleach · The Bell He Was Waiting For
    'the-bell-he-waited-for:0': { cast: { boy: ['npc_boy', 'Boy with One Sandal'] }, steps: [
      note('You put your foot in the first print, and then the next. It’s a slow walk. It’s somebody making a minute last.'), clue,
      ask('boy', 'Are you lining up too?', ['Yes. Behind you.', [say('boy', 'You have to leave a gap for the big ones. That’s the rule.')]], ['What’s the line for?', [say('boy', 'Home time. It’s nearly home time. It’s been nearly home time for a while.')]]),
    ] },
    'the-bell-he-waited-for:2': { cast: {}, steps: [
      note('Something glints in the sand, down by the roots. As you reach for it, the sand starts to slide.'),
      act('Grab the cord!', [note('You have it. The sand closes where your wrist was.')], [note('It’s gone. You dig, elbow deep, until something chewed and red comes up between your fingers.')]), jolt('coin'), clue, jolt('clang'),
    ] },
    'the-bell-he-waited-for:3': { cast: {}, steps: [
      jolt('clang'), note('It’s close. It’s the sound of the end of the day, and it’s coming out of something’s throat.'), enter('f0'),
      ask(null, 'It lifts its head at the sound of the keys on your belt.', ['Shake the keys', [note('It knows them. For three whole seconds it stands quite still, like somebody at a gate.'), edge, go]], ['“Mr. Oku?”', [jolt('clang'), note('The name goes in. The bell answers. The rest of it isn’t listening.'), go]]),
    ] },

    // ================================================================ One Piece · The Island That Moved
    'the-island-that-moved:0': { cast: { pella: ['npc_girl', 'Pella Voss'] }, steps: [
      say('pella', 'Mind the pins! That one’s Tuesday.'), clue,
      ask('pella', 'Well? What sort of island has a favourite kind of weather?', ['One with somebody steering', [say('pella', 'I KNEW it! I didn’t know it. I had a feeling, and I drew the feeling to scale.'), gift('herb')]], ['One that’s drifting', [say('pella', 'Drifting things hit storms. That’s most of what they do. No, something’s dodging.')]]),
    ] },
    'the-island-that-moved:2': { cast: {}, steps: [
      jolt('splash'), note('Three hooks come over the rail, and then three hats.'), enter('f0', 'f1', 'f2'), say('f0', 'Evening! Don’t get up. We’re here for the map.'), say('f1', 'And the pencil. The map’s not finished.'),
      ask('f0', 'Nobody has to get wet.', ['Throw the pencil overboard', [note('It’s a different pencil. All three of them lean out to watch it go.'), edge, go]], ['Somebody’s getting wet', [say('f2', 'Is it us? It’s usually us.'), go]]),
    ] },

    // ================================================================ One Punch Man · Threat Level: Pending
    'threat-level-pending:0': { cast: { monster: ['en_Yeti Brute', 'Ticket 0002'], man: ['npc_villager', 'Ticket 0003'] }, steps: [
      enter('monster', 'man'), say('man', 'Excuse me, the queue starts behind me. I’m behind HIM.'), clue,
      ask('man', 'I’ve been here since breakfast. I only want to renew my library card. What do I do?', ['Go home. Quickly.', [say('man', 'And lose my place?')]], ['Let it go first', [say('man', 'I did. He insisted. He’s got lovely manners, for a landslide.')]]), leave('man', 'monster'),
    ] },
    'threat-level-pending:2': { cast: {}, steps: [
      jolt('blip'), note('Above the window, a little red number changes from 0001 to 0002.'), jolt('rumble'), enter('f0'),
      act('Get off the line!', [jolt('rock'), note('Where you were, there’s now a hole the shape of a hand. It has caught its elbow in it.'), edge], [jolt('rock'), note('The road jumps. You land three numbers further back.')]), go,
    ] },
    'threat-level-pending:3': { cast: { man: ['npc_villager', 'Ticket 0003'] }, steps: [
      enter('man'), say('man', 'Is he finished? Is it me now?'), clue, jolt('thud'), say('man', 'One word? I’ve written four pages about a library card.'), leave('man'),
    ] },

    // ================================================================ My Hero Academia · The Thank-You Wall
    'the-thank-you-wall:1': { cast: { soup: ['npc_shopkeeper', 'Soup Man'] }, steps: [
      enter('soup'), jolt('rumble'), say('soup', 'That’s only the drains.'), jolt('rumble'),
      ask('soup', 'Those are very big drains. All the same. I can’t leave the soup.', ['Bring the lid. Come on.', [say('soup', 'The lid. Yes. The lid can come.')]], ['Is it good soup?', [say('soup', 'It’s… It’s fine. It’s leek. You’re right. Nobody should go like that for leek.')]]), clue, leave('soup'),
    ] },
    'the-thank-you-wall:2': { cast: { a: ['npc_oldwoman', 'Front Seat'], b: ['npc_boy', 'Back Seat'] }, steps: [
      enter('a', 'b'), say('b', 'Is this the bus to the park?'), say('a', 'There’s no driver, dear. We’re waiting for the driver to tell us there’s no driver.'),
      act('“Everybody out!”', [note('It comes out in exactly the right voice. You didn’t know you had one.')], [note('It comes out as a squeak. They look at the footprints, and at you, and decide that’ll do.')]), clue, say('a', 'What a nice clear young person.'), leave('a', 'b'),
    ] },
    'the-thank-you-wall:3': { cast: { cat: ['npc_cat', 'Cat'] }, steps: [
      note('The drainpipe creaks. Halfway up, it says something about its bolts.'),
      act('Hold on!', [jolt('clang'), note('A bracket goes past your ear. You don’t. You go up.')], [jolt('clang'), note('You slide down a metre, say a word, and start again.')]), clue, enter('cat'), say('cat', 'Mrow.'), leave('cat'),
    ] },
    'the-thank-you-wall:4': { cast: {}, steps: [
      jolt('rock'), enter('f0', 'f1', 'f2'), say('f0', 'Beautiful, isn’t it? Not a soul about. We can really open up.'), say('f2', 'Boss, there were meant to be people. There’s always people.'),
      ask('f0', 'Where’s everybody GONE?', ['Follow the footprints', [note('He looks down. They all look down. The footprints glow at them, helpfully.'), edge, go]], ['They were told the way', [say('f0', 'By who? You? You’re not even in the costume!'), go]]),
    ] },

    // ================================================================ Black Clover · Forty Years Overdue
    'forty-years-overdue:0': { cast: { fen: ['npc_scholar', 'Fenwick Loam'] }, steps: [
      note('The drawer is as long as a cart, and it’s stuck.'), act('Pull!', [jolt('thud'), note('Forty years of cards come out at once. You catch the right one.')], [jolt('thud'), note('Forty years of cards come out at once. You find the right one on your head.')]), say('fen', '(whispering) Shhh!'), clue,
      say('fen', '(whispering) To somebody who can. Well. That’s what it’s FOR.'),
    ] },
    'forty-years-overdue:2': { cast: {}, steps: [
      note('There’s a smell of smoke, and it’s old paper. Someone is feeding a campfire one page at a time.'), enter('f0', 'f1', 'f2'), say('f0', 'Spells are for people who were BORN to them. The rest is kindling.'), say('f1', 'This one had pictures.'), say('f0', 'Mend. We talked about this.'),
      ask('f0', 'And what’s that under your arm?', ['Your overdue notice', [note('All three of them pat their pockets.'), edge, go]], ['Nothing you can read', [say('f2', 'Ooooh.'), say('f0', 'Don’t say ooooh, Bracket!'), go]]),
    ] },
    'forty-years-overdue:3': { cast: { kid: ['npc_girl', 'Reader Two Hundred and Seven'] }, steps: [
      enter('kid'), say('kid', 'You can’t take that one! I’m only on the letter G!'), clue,
      ask('kid', 'It says it’s for whoever’s next. I’M next.', ['Then it has to be renewed', [say('kid', 'You can DO that? You can just have it AGAIN?')]], ['What’s after G?', [say('kid', 'H. That’s us! Hage! I looked ahead.')]]), leave('kid'),
    ] },
    'forty-years-overdue:4': { cast: { fen: ['npc_scholar', 'Fenwick Loam'] }, steps: [
      say('fen', '(whispering) In the slot. Spine first. It likes to be introduced.'),
      act('Slide it in', [jolt('thud'), note('It goes in like a key.')], [jolt('thud'), note('It sticks, thinks about it, and goes in with a gulp.')]), clue, say('fen', '(not whispering at all) RENEWED! …(whispering) Sorry. Sorry, everyone.'),
    ] },

    // ================================================================ Jujutsu Kaisen · The 25:10
    'the-2510:0': { cast: { crow: ['npc_villager', 'Late Commuter'] }, steps: [
      enter('crow'), say('crow', 'Don’t bother with the nine. The nine was cut. Ten years back.'), clue,
      ask('crow', 'Funny. I could have sworn I just heard it change gear.', ['Which way did it go?', [say('crow', 'That’s what’s funny. Down.')]], ['Go home', [say('crow', 'Do you know, that’s exactly what it says on the board.')]]), leave('crow'),
    ] },
    'the-2510:1': { cast: {}, steps: [
      note('Somebody has left a gap in the queue of gloves and tickets. It’s about your size.'),
      ask(null, 'It would be rude not to do something about it.', ['Stand in the gap', [jolt('whoosh'), note('Everything shuffles forward by one place. You didn’t see it move.')]], ['Put down a glove of your own', [note('The queue seems pleased. You couldn’t say how a queue does that.')]]), clue,
    ] },
    'the-2510:3': { cast: {}, steps: [
      note('Your watch says ten past one. The stop says ten past twenty-five. The stop seems surer.'), jolt('rumble'), note('Headlights. Two, and then a good many more, all blinking.'),
      act('Put out your arm!', [note('It brakes for you. It has to. That was always the rule.'), edge], [jolt('whoosh'), note('It goes by, stops with a scream, and backs up. It has been a long time since it had a passenger.')]), enter('f0'), go,
    ] },

    // ================================================================ Solo Leveling · Reserved: Table Nine
    'table-nine:0': { cast: { bae: ['npc_oldwoman', 'Granny Bae'] }, steps: [
      say('bae', 'Two years. Not one night missed. They moan about the kimchi and then they ask for more kimchi.'), clue,
      ask('bae', 'You’re going down there, aren’t you? You’ve got the shoes on.', ['What do they like?', [say('bae', 'Hot. They like it hot. So walk fast, and don’t spill the one with no onion.')]], ['They’ll be fine', [say('bae', 'Of course they will. They’ve got a booking.')]]),
    ] },
    'table-nine:1': { cast: {}, steps: [
      note('Step. Step. The pot is heavy, the stair is steep, and there isn’t a rail.'), jolt('rock'),
      act('Save the soup!', [note('A step goes. The pot doesn’t. You’re standing on one leg with your chin on the lid.')], [note('A step goes. You lose a ladle of broth and one sock. The bowls are all right.')]), clue,
    ] },
    'table-nine:2': { cast: { min: ['npc_miner', 'Voice Behind the Bags'] }, steps: [
      jolt('thud'), say('min', 'Who’s that? If you’re a monster, we’re full!'), jolt('thud'), enter('f0'),
      ask('min', 'It leans on the door every ninety seconds. We’ve been counting. You can count, can’t you?', ['Go on ninety', [say('min', 'Eighty-eight. Eighty-nine. DOOR!'), note('The door goes the other way for once. It falls right through.'), edge, go]], ['Go now', [say('min', 'Now? Now! Everybody, NOW!'), go]]),
    ] },

    // ================================================================ Fate · Eight Umbrellas
    'the-eighth-umbrella:0': { cast: { mio: ['npc_girl', 'Mio Hayashi'] }, steps: [
      say('mio', 'It was in the drip tray. I nearly gave it to somebody as change.'), clue,
      act('Flip the coin', [jolt('coin'), note('It turns over slowly, like something on water. Boat side up.')], [jolt('coin'), note('It rolls under the counter. When you find it, it’s lying boat side up.')]),
    ] },
    'the-eighth-umbrella:1': { cast: { rider: ['npc_boy', 'Paper Boy'] }, steps: [
      enter('rider'), say('rider', 'It’s a horse, isn’t it? I told everyone it’s a horse.'), clue,
      ask('rider', 'Is it a horse?', ['It’s a boat', [say('rider', 'On the ROAD? That’s so much better than a horse!')]], ['It was heading for the bridge', [say('rider', 'I do the bridge at six. I’m swapping with my brother.')]]), leave('rider'),
    ] },
    'the-eighth-umbrella:2': { cast: {}, steps: [
      note('It’s lying palm up in the middle of the road, as if it had just let go of somebody.'),
      ask(null, 'You could try it on.', ['Put it on', [jolt('splash'), note('For a moment the ground rocks, and somebody small has hold of your other hand. Then it’s only a road again.')]], ['Pick it up by the cuff', [note('River water runs out of it. The nearest river is an hour away.')]]), clue,
    ] },
    'the-eighth-umbrella:4': { cast: {}, steps: [
      note('It starts to rain. It’s raining upwards.'), jolt('splash'), enter('f0'), say('f0', 'You’ve been following me. That’s all right. People do, when they need to be somewhere.'),
      ask('f0', 'Have you got the fare?', ['Give back her coin', [note('She closes her hand on it, and for a moment she forgets the pole.'), edge, go]], ['Only an umbrella', [say('f0', 'Then we’ll have to come to some arrangement.'), go]]),
    ] },

    // ================================================================ Fairy Tail · Job No. 0
    'job-number-nought:0': { cast: { bram: ['npc_blacksmith', 'Bram Tockley'] }, steps: [
      say('bram', 'READ THE BACK! I can’t! I got as far as “furniture” and I had to go and stand in the yard!'), clue,
      ask('bram', 'WELL?', ['I’ll take the job', [jolt('thud'), say('bram', 'SOMEBODY’S TAKEN IT! SIXTY YEARS! Oh, I’ve got to go and stand in the yard.')]], ['What falls over best?', [say('bram', 'Tables! No contest! I’ve made two hundred, and I’ve seen most of them go!')]]),
    ] },
    'job-number-nought:2': { cast: {}, steps: [
      jolt('rock'), note('A chair goes past at head height. It’s followed by an apology, and then another chair.'), enter('f0', 'f1', 'f2'), say('f2', 'Coasters! Would it kill anybody to use a coaster?'),
      act('Duck!', [jolt('thud'), note('The table goes over you and takes the legs from under two of them.'), edge], [jolt('thud'), note('It’s a good table. You can tell from close up.')]), say('f0', 'Right! Who wants the next one?'), go,
    ] },

    // ================================================================ Persona · The Seat by the Window
    'the-seat-by-the-window:0': { cast: {}, steps: [
      note('A notebook is lying open on the wall. The wind is reading it, and it’s about to lose the place.'),
      act('Catch the page!', [note('Your hand comes down flat on tonight’s date.')], [note('Three pages turn over by themselves. It’s the same tower on every one.')]), clue,
      ask(null, 'There’s a pencil in the spine.', ['Write “I’d like to know”', [note('You write it small, under her line, and leave the book just where it was.')]], ['Put it back, quietly', [note('You lay a pebble on the page. Whoever drew this will know that somebody stopped.')]]),
    ] },
    'the-seat-by-the-window:2': { cast: { chiyo: ['npc_girl', 'Chiyo'] }, steps: [
      enter('chiyo'), say('chiyo', 'You came back. People mostly say they will.'),
      ask('chiyo', 'What’s seven times eight? It’s not for the tower. It’s for tomorrow.', ['Fifty-six', [say('chiyo', 'That’s what I got! I just wanted somebody to check.')]], ['Fifty-four', [say('chiyo', '…It’s fifty-six. But thank you for guessing with me.')]]), jolt('thunder'), clue, say('chiyo', 'It’s two floors from the bottom. Will you come tomorrow as well?'), leave('chiyo'),
    ] },
    'the-seat-by-the-window:3': { cast: {}, steps: [
      note('Every clock in the tower ticks once, and then none of them do.'), jolt('whoosh'), enter('f0', 'f1', 'f2'),
      act('Hold your breath!', [note('The lamplight slides over you, and stops, and goes on. It thinks you’re already asleep.'), edge], [note('The lamplight finds your face. Somewhere above you, a window goes dark.')]), go,
    ] },

    // ================================================================ Full Metal Alchemist · What It Weighs
    'what-it-weighs:0': { cast: { owner: ['npc_oldwoman', 'Kettle Owner'] }, steps: [
      enter('owner'), say('owner', 'It’s as good as new! It’s better than new. It doesn’t half whistle, though.'), clue,
      ask('owner', 'What? What is it? You’ve gone quiet.', ['Something’s been taken out', [say('owner', 'From MY kettle? But he was so polite. He called me madam!')]], ['May I borrow this?', [say('owner', 'Bring it back by four. I’m not myself without it.')]]), leave('owner'),
    ] },
    'what-it-weighs:2': { cast: {}, steps: [
      jolt('sizzle'), note('Blue light under a doorway. A small crowd is clapping, and holding out its saucepans.'), enter('f0', 'f1'), say('f0', 'Next! Pots, prams, pocket watches! Free, free, and free!'),
      ask('f0', 'And what can we take off you? Off your HANDS, I mean.', ['Hand him the kettle', [say('f1', 'Boss. That’s one of ours. That’s a WEIGHED one.'), edge, go]], ['Two pounds, wasn’t it?', [say('f0', 'Tare. Shut the door.'), go]]),
    ] },
    'what-it-weighs:3': { cast: {}, steps: [
      note('His coat is still lying in the road. You go to pick it up, and it stays where it is.'), act('Lift with your knees', [jolt('coin'), note('It comes up chiming like a clock shop.')], [jolt('coin'), note('A seam goes. An ounce of trumpet rolls into the gutter.')]), clue,
    ] },
    'what-it-weighs:4': { cast: { ilse: ['npc_blacksmith', 'Ilse Brandt'] }, steps: [
      enter('ilse'), say('ilse', 'Hold it still. Stiller. Breathe out, and don’t breathe in till I say.'), act('Hold it steady', [jolt('sizzle'), say('ilse', 'Lovely. You’ve got mender’s hands.')], [jolt('sizzle'), say('ilse', 'You jumped. Everybody jumps. That’s why it’s got that wiggle.')]), clue, say('ilse', 'There. Now it’s been mended, and you can see that it has.'),
    ] },

    // ================================================================ Soul Eater · Half of a Pair
    'half-of-a-pair:0': { cast: { wren: ['npc_child', 'Wren Ashgrove'] }, steps: [
      jolt('blip'), say('wren', 'There! There it goes again. I’ve put it under a cushion. I’ve put it under TWO cushions.'), clue,
      ask('wren', 'It doesn’t do that for me. What did you do?', ['I turned towards the gate', [say('wren', 'Then the other one’s out there. Twenty-two! I knew it was twenty-two!')]], ['I think it’s lonely', [say('wren', 'It’s a fork. …Is it? Oh, now I feel dreadful about the cushions.')]]),
    ] },
    'half-of-a-pair:2': { cast: {}, steps: [
      note('Both ends of the street are humming, and they aren’t humming the same thing. Your back teeth disagree with each other.'), jolt('shatter'), enter('f0'),
      act('Strike your fork!', [jolt('clang'), note('One clear note. The thing flinches, as if you’d called it by its name.'), edge], [jolt('clang'), note('You hit it early. It’s flat. The thing likes that. It gets bigger.')]), go,
    ] },
    'half-of-a-pair:3': { cast: { cat: ['npc_cat', 'Street Cat'] }, steps: [
      enter('cat'), note('There’s a cat sitting on it. The cat has been purring at it, a little sharp.'), ask(null, 'The cat looks at you. It has all day.', ['Ask politely', [say('cat', 'Prrp.'), note('It gets up, turns round once, and leaves you the warm bit.')]], ['Hum along', [note('You hum. The cat joins in. It’s the worst sound in Death City, and all three of you enjoy it.')]]), leave('cat'), clue,
    ] },

    // ================================================================ God Of War · The Toll Before the Toll
    'the-brazen-toll:0': { cast: { widow: ['npc_oldwoman', 'Widow with a Lamp'] }, steps: [
      enter('widow'), say('widow', 'Mine’s the fourth. I put the coin under his tongue myself. I know I did.'), clue,
      ask('widow', 'Without it he’ll be standing on the wrong bank. He hates to wait.', ['I’ll bring it back', [say('widow', 'Then I’ll keep the lamp lit. So he can see where the bank is.')]], ['Whose peg is this?', [say('widow', 'Theirs. The ones up there. They dropped a mountain on us, and then they sent the bill.')]]), leave('widow'),
    ] },
    'the-brazen-toll:2': { cast: {}, steps: [
      note('The path goes round a hill. You’ve come this way before. There wasn’t a hill.'), jolt('rumble'),
      act('Off the hill, now!', [jolt('rock'), note('You jump. The hill shakes itself, and misses you by the width of a tree.'), edge], [jolt('rock'), note('The hill stands up with you on it. It’s a long way down, and you see all of it.')]), enter('f0'), go,
    ] },
    'the-brazen-toll:3': { cast: { mattock: ['w_badger', 'Old Mattock'] }, steps: [
      enter('mattock'), note('Old Mattock stands across the hollow, with his fur on end. Then he sniffs your hands. They smell of the harbour.'),
      ask(null, 'He’s waiting for something.', ['Kneel to the coins', [note('He sees that you know what they are. The fur goes down.')]], ['Mend the clay goat’s wall', [note('You put one fallen pebble back. He breathes out, and it moves your hair.')]]), clue, leave('mattock'),
    ] },

    // ================================================================ Slime · A Town Needs a Bell
    'a-town-needs-a-bell:0': { cast: { gob: ['npc_child', 'Small Volunteer'] }, steps: [
      enter('gob'), say('gob', 'I brought a spoon. Is a spoon enough?'),
      ask('gob', 'It’s only a small spoon.', ['It’s just what we needed', [jolt('clang'), say('gob', 'Then I’m IN the bell! When it rings, that’ll be ME!')]], ['Which bit should it be?', [say('gob', 'The bit that goes ding.')]]), clue, leave('gob'),
    ] },
    'a-town-needs-a-bell:3': { cast: {}, steps: [
      say('f0', 'You don’t have to. But the lads have been stacking posts all week, and they’re getting bouncy.'), enter('f1', 'f2'), say('f1', 'Is it time? Boss, is it time?'),
      ask('f0', 'Friendly rules. What’s first?', ['“Is that your oak falling?”', [note('They all look round. It isn’t. By then you’ve got the good footing.'), edge, go]], ['Shake hands', [jolt('clang'), say('f0', 'Good grip! Oh, this is going to be fun.'), go]]),
    ] },
    'a-town-needs-a-bell:4': { cast: { mudge: ['npc_miner', 'Mudge'], gob: ['npc_child', 'Small Volunteer'] }, steps: [
      enter('gob'), say('gob', 'Don’t miss! That’s my spoon up there!'), say('mudge', 'I can’t look. Tell me if it falls off.'),
      act('Pull the rope!', [jolt('clang'), note('One long, clean pull.')], [jolt('clang'), note('It catches, and swings, and goes when it’s ready.')]), clue, say('gob', 'That was the ding! Did you hear? That bit was me!'), leave('gob'),
    ] },

    // ================================================================ Death Note · The Man Who Was Never There
    'the-man-who-was-never-there:0': { cast: { baker: ['npc_innkeeper', 'The Baker'] }, steps: [
      enter('baker'), say('baker', 'I’ve told the police three times. Grey coat. Tall. A cup.'), say('baker', 'It’s funny. It gets clearer every time I say it.'), leave('baker'), note('You go and stand where the man stood.'),
    ] },
    'the-man-who-was-never-there:1': { cast: { student: ['npc_boy', 'The Student'] }, steps: [
      enter('student'), say('student', 'I checked my phone. It was 23:40. I remember checking.'), clue,
      ask('student', 'What? Why are you looking at the bag?', ['Whose phone is that?', [say('student', 'It’s… mine. So how did I…? Somebody said 23:40. Somebody said it to ME.')]], ['What colour was the cup?', [say('student', 'White. No. He never said. I mean, I never saw. What did I just say?')]]), leave('student'),
    ] },
    'the-man-who-was-never-there:2': { cast: { driver: ['npc_miner', 'The Driver'] }, steps: [
      enter('driver'), say('driver', 'I only signed it. It was all written down very nicely already.'), act('Tilt it to the light', [jolt('light'), note('The ink shines. The ring doesn’t. One of them was here first.')], [note('It’s only a coffee ring. You nearly put it down. Then you turn it once more.')]), clue, leave('driver'),
    ] },

    // ================================================================ Overlord · To Whom It May Concern
    'the-complaint:0': { cast: { hobart: ['npc_scholar', 'Hobart Quill'] }, steps: [
      say('hobart', 'I’ve read it aloud to the whole office. Nobody laughed. Then everybody did.'), clue,
      ask('hobart', 'I have to tick a box. Would you call it a grievance, or a compliment?', ['Grievance', [say('hobart', 'Then somebody has to go and look. I’m so sorry. It’s you.')]], ['Compliment', [say('hobart', 'We haven’t got a box for that. We’ve never needed one. It’ll have to be you, I’m afraid.')]]),
    ] },
    'the-complaint:1': { cast: {}, steps: [
      note('There’s whispering behind the pillar. “Is it now?” “Not yet.” “Is it NOW?”'),
      act('Say “Boo” first!', [note('Something falls over. It sounds like a drawer of cutlery.'), edge], [note('“It’s now,” says the pillar.')]), jolt('blip'), enter('f0', 'f1', 'f2'), say('f2', 'It’s my first day.'), go,
    ] },
    'the-complaint:3': { cast: {}, steps: [
      note('A small sign by the door says: PATRONS OF A NERVOUS DISPOSITION ARE VERY WELCOME.'), jolt('cave'),
      ask(null, 'Far off in the dark, somebody clears their throat.', ['Hold on to a torch', [note('One torch stays lit. There’s a pause, and a rustling of script pages.'), jolt('whoosh'), enter('f0'), edge, go]], ['Shut your eyes', [note('That’s much worse. That’s so much worse.'), jolt('whoosh'), enter('f0'), go]]),
    ] },
    'the-complaint:4': { cast: { sk: ['en_Grave Knight', 'Apologetic Skeleton'] }, steps: [
      enter('sk'), say('sk', 'You forgot your bag. I mean, we hadn’t given it to you yet. So we forgot your bag.'), clue,
      ask('sk', 'I’m not supposed to ask, but. Out of five?', ['Five', [say('sk', 'FIVE! He’ll cry. He hasn’t got the eyes for it, but he’ll cry.')]], ['Four. There was a step.', [say('sk', 'We KNOW about the step.')]]), leave('sk'),
    ] },

    // ================================================================ YuYu Hakusho · The Empty Slot
    'the-empty-slot:0': { cast: { tatsu: ['npc_dealer', 'Tatsu'] }, steps: [
      say('tatsu', 'I’m not touching it. You touch it.'), act('Open the zip', [jolt('zip'), note('One pull. It smells of liniment and lost Saturdays.')], [jolt('zip'), note('It sticks halfway. Then the zip goes the rest of the way by itself.')]), clue, say('tatsu', 'He looks like he wants to hit the camera. He looks AMAZING.'),
    ] },
    'the-empty-slot:2': { cast: {}, steps: [
      note('Somebody has chalked a ring on the ground. Somebody else has been sweeping it for nineteen years.'), jolt('clang'), enter('f0'), say('f0', 'First bout’s me! I’m a lefty. I’m not supposed to say that.'),
      ask('f0', 'Do we bow? I always forget if we bow.', ['Bow, and watch his feet', [note('He bows right foot first. Now you know where the left is coming from.'), edge, go]], ['Touch gloves', [jolt('thud'), say('f0', 'Ow. Okay. OKAY!'), go]]),
    ] },
    'the-empty-slot:3': { cast: { tatsu: ['npc_dealer', 'Tatsu'] }, steps: [
      say('tatsu', 'I wrote his name in. Look. It’s been an hour. It’s STAYED.'), clue,
      ask('tatsu', 'So do I put “winner” or what?', ['Put “fought”', [say('tatsu', 'Yeah. Yeah, that’s the one. In the good red.')]], ['Put “not reserve”', [say('tatsu', 'I’m doing it in letters THIS big.')]]),
    ] },

    // ================================================================ Chainsawman · Exact Change
    'exact-change:0': { cast: { tsuda: ['npc_shopkeeper', 'Mrs. Tsuda'] }, steps: [
      say('tsuda', 'You’re the one with the knees. You look under it.'), note('It’s dark under there. It’s warm. Your fingers touch metal, and then something that isn’t.'),
      act('Pull your hand out!', [jolt('coin'), note('Something snaps shut. You have all five fingers and a fistful of coins.')], [jolt('coin'), note('Something counts your fingers. “Four,” it says. You count again. It’s five. You think it’s five.')]), clue,
    ] },
    'exact-change:2': { cast: {}, steps: [
      jolt('coin'), note('A single coin rolls out of the dark, goes round you once, and lies down at your feet.'),
      ask(null, 'It’s exactly what you were missing.', ['Kick it back', [jolt('coin'), note('There’s a yelp, and a sound like a dropped till.'), edge, enter('f0'), go]], ['Leave it lying there', [note('You don’t look at it. The dark waits. Then it loses patience.'), jolt('roar'), enter('f0'), go]]),
    ] },
    'exact-change:3': { cast: { man: ['npc_villager', 'Man with One Sock'] }, steps: [
      enter('man'), say('man', 'Is there a green one? With ducks?'), clue, ask('man', 'I’ve been wearing just the one since March.', ['Here. Ducks.', [say('man', 'DUCKS! Oh, that’s two ducks. That’s a PAIR of ducks!')]], ['Check with Mrs. Tsuda', [say('man', 'She’ll charge me for it. It’s fair. It’s worth it.')]]), leave('man'),
    ] },

    // ================================================================ Pokemon · The Route That Sings
    'the-route-that-sings:0': { cast: {}, steps: [
      note('Every nest is still warm. Whoever was here left in a hurry, about as long ago as your last footstep.'),
      ask(null, 'There’s that one gap in the half circle.', ['Sit down in it', [note('You sit. A long way off in the grass, something small sings one note, and stops, embarrassed.')]], ['Walk round it', [note('You go the long way about. Behind you, the grass closes again.')]]), clue,
    ] },
    'the-route-that-sings:1': { cast: {}, steps: [
      act('Tap it: three times', [jolt('thud'), jolt('thud'), jolt('thud'), note('You rest. From somewhere up in the wood: tap, tap, tap.')], [jolt('thud'), jolt('thud'), note('Two. The whole wood seems to lean in, waiting for the other one. You give it the other one.')]), clue,
    ] },
    'the-route-that-sings:2': { cast: {}, steps: [
      jolt('splash'), note('The sea comes up and rubs it all out. It goes back, and there’s nothing but wet sand.'), ask(null, 'You remember how the line went.', ['Draw it again', [note('You draw the wave with one finger. Out past the rocks, something claps.')]], ['Wait for the artist', [note('You wait. There’s a nose in the water, and it’s waiting too. You turn your back, to be polite.')]]), clue,
    ] },
    'the-route-that-sings:4': { cast: { isolde: ['npc_oldwoman', 'Isolde'] }, steps: [
      say('isolde', 'There’s an hour till dusk, and I’m no good at sitting. These two are worse.'), enter('f0', 'f1'),
      ask('isolde', 'I always let the visitor choose. Heads or tails?', ['Tails', [note('Two tails go up. Both of them turn round to look at their own.'), edge, go]], ['Heads', [note('Two heads come up, with four very bright eyes in them.'), go]]),
    ] },
    'the-route-that-sings:5': { cast: { isolde: ['npc_oldwoman', 'Isolde'] }, steps: [
      say('isolde', 'I’ve always just rung it and gone in. There’s supper. There was always supper.'), act('Stay very still', [note('You stay. She stays. The light goes, a little at a time.')], [note('Your foot’s gone to sleep. You move it. Isolde puts one finger to her lips.')]), clue,
    ] },

    // ================================================================ Digimon · The File That Got Bigger
    'the-file-that-ate:0': { cast: {}, steps: [
      jolt('blip'), note('Something blue goes behind a pylon. It’s left most of itself sticking out.'),
      ask(null, 'It has its eyes shut. So you can’t see it.', ['“Where has it GONE?”', [note('The pylon giggles so hard that it falls over.'), edge, enter('f0'), go]], ['“Found you.”', [note('It’s outraged. Then it’s delighted. Then it wants another go.'), enter('f0'), go]]),
    ] },
    'the-file-that-ate:1': { cast: {}, steps: [
      note('The nest is on top of a stack of old folders. The stack leans when you do.'), act('Steady the stack!', [note('You get a shoulder to it. Nothing falls. Something small, somewhere, lets out its breath.')], [jolt('thud'), note('A birthday slides out and opens. It’s somebody’s fourth. You put it back where it was.')]), clue,
    ] },
    'the-file-that-ate:2': { cast: {}, steps: [
      jolt('blip'), enter('f0'), note('It bows, just as you did. It wipes its nose, just as you did. It waits to see what you do next.'),
      ask(null, 'It’ll copy anything.', ['Trip over, on purpose', [jolt('thud'), note('It trips over, magnificently, with a full roll and a finish on its back.'), edge, go]], ['Take your stance', [note('It takes your stance. It looks better on you. It knows that.'), go]]),
    ] },
    'the-file-that-ate:4': { cast: {}, steps: [
      note('It’s been waiting for you. It’s been practising waiting, too, and it isn’t good at that yet.'), jolt('light'), enter('f0'),
      act('Wave!', [note('It waves back with everything it’s got. It takes a moment to find its feet again.'), edge], [note('It waves first. It’s been looking forward to that all day.')]), go,
    ] },

    // ================================================================ Naruto · Three Sealed Notes
    'three-sealed-notes:0': { cast: {}, steps: [
      jolt('thud'), note('You knock. The shutter goes up by the width of one eye.'), ask(null, 'The eye looks at the note, and then at you.', ['Hold it out', [note('You hold it in the rain until your sleeve is wet to the elbow. The eye seems to approve.')]], ['“Did you order a letter?”', [note('The eye narrows. It might be a smile. There’s only the one eye to go by.')]]), clue,
    ] },
    'three-sealed-notes:1': { cast: { frog: ['mon_slime_green', 'Something in the Canal'] }, steps: [
      act('Mind the wet step!', [note('Your heel goes and your hand finds the rail. The note stays dry.')], [jolt('splash'), note('One leg goes in to the knee. You’re holding the note over your head, though. It’s dry.')]), clue,
      enter('frog'), note('Something green looks up out of the water at the dish, and at you, and goes back to keeping watch.'), leave('frog'),
    ] },
    'three-sealed-notes:2': { cast: {}, steps: [
      note('Footsteps behind you. You stop, and they stop. All six of them.'), enter('f0', 'f1', 'f2'),
      ask(null, 'Three faces, one expression. It’s raining hard, and one of them has to be the real one.', ['Go for the one in the middle', [note('Your hand goes straight through a face. It’s like slapping a wet curtain.'), go]], ['Hide the note', [note('Three hands go out for it at once.'), go]]),
    ] },

    // ================================================================ Attack On Titan · The Eleventh Lantern
    'the-eleventh-lantern:0': { cast: { rider: ['npc_guard', 'Tenth Rider'] }, steps: [
      enter('rider'), say('rider', 'I ride last. So it’s me it walks behind. I’ve never once turned round.'), clue,
      ask('rider', 'Is it… is it a bad thing?', ['It’s been guarding you', [say('rider', 'All those nights I rode faster. It must have had to run.')]], ['I don’t know yet', [say('rider', 'It hums. A bad thing wouldn’t hum, would it?')]]), leave('rider'),
    ] },
    'the-eleventh-lantern:1': { cast: {}, steps: [
      note('The door’s been oiled. It opens without a sound, and that’s worse than a creak.'), jolt('clang'), act('Catch the shovel!', [note('You catch it a finger above the floor. Nothing out on the plain looks round.')], [jolt('clang'), note('It rings like a dinner bell. You stand very still for quite some time. Nothing comes.')]), clue,
    ] },
    'the-eleventh-lantern:2': { cast: {}, steps: [
      note('It’s dark enough now to need the lantern. The trees at the edge of the light are very thick, and there are two of them.'), jolt('thud'), jolt('thud'), enter('f0'),
      ask(null, 'They aren’t trees.', ['Swing the lantern wide', [note('It turns its head to follow the light. It keeps turning, and its feet don’t.'), edge, go]], ['Cover the light', [note('It stops. It sniffs. It puts its hand down flat, just where you were standing.'), go]]),
    ] },

    // ================================================================ League Of Legends · Recruit Forty
    'recruit-forty:0': { cast: { r: ['npc_child', 'Recruit Forty-One'] }, steps: [
      enter('r'), say('r', 'Left. Right. Left. I can’t stop. We don’t stop. Are you looking for Forty?'), clue,
      ask('r', 'Forty said, “Look at that,” and I said, “At what?” And then it was the bend.', ['What was there to look at?', [say('r', 'I don’t know. I was in step.')]], ['You could stop too', [say('r', '…Left.'), note('It’s very quiet. The foot doesn’t come down for a whole second.')]]), leave('r'),
    ] },
    'recruit-forty:2': { cast: {}, steps: [
      jolt('march'), note('The lane has started to hum. It’s small boots, and there are a lot of them, and they’re coming to where the garden is.'),
      act('Drag the log across!', [jolt('thud'), note('The front rank falls over the log. The second rank falls over the front rank, in step.'), edge], [jolt('thud'), note('It’s a big log. It moves about as far as you’d expect.')]), enter('f0', 'f1', 'f2'), go,
    ] },
    'recruit-forty:3': { cast: {}, steps: [
      note('Behind the brush somebody is humming a marching song, much too slowly.'), act('Mind the seedlings!', [note('Your boot stops an inch above a row of green. The humming stops as well.')], [note('Crunch. “That was a radish,” says the bush, not angrily. “It’s all right. There are others.”')]),
    ] },

    // ================================================================ Souls · The Unlit Name
    'the-unlit-name:0': { cast: {}, steps: [
      note('A niche, too narrow for a hand.'), ask(null, 'Something pale lies at the back of it.', ['Reach in', [note('The stone is cold. Then, where the wax is, it is not.')]], ['Bow first', [note('No one sees it. It was not for anyone to see.')]]), clue,
    ] },
    'the-unlit-name:1': { cast: {}, steps: [
      note('The wall is scored to the height of a kneeling man.'), act('Follow the last mark', [note('Your thumb fits the groove. The hand that made it was no larger than yours.')], [note('The light shifts, and you lose it. You find it again by touch.')]), clue,
    ] },
    'the-unlit-name:2': { cast: {}, steps: [
      note('No wind reaches this place. The dust is moving.'), jolt('cave'), enter('f0'),
      ask(null, 'It holds out an open hand, palm up.', ['Show it the stub', [note('It looks for a long time. Its guard sinks by the width of a taper.'), edge, go]], ['Raise your guard', [note('It nods, slowly, as if this too were part of the rite.'), go]]),
    ] },
    'the-unlit-name:3': { cast: {}, steps: [
      note('You have carried it up every stair. It weighs nothing. You had not noticed that until now.'), act('Shelter the flames', [note('The two old flames stand straight behind your hand.')], [note('One of them gutters. The other leans across, and it is whole again.')]),
    ] },
  });
})(typeof window !== 'undefined' ? window : globalThis);
