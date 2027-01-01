/* What the main towns say: how people react to what the player has done, who lives in each house, the short story
 * beats, and the text on signs, stalls and landmarks. Pure data and small lookups (runs in Node).
 *
 * `when` conditions are plain data and every part must hold (letter: the hero has read their sister's letter, sisterHome: she came back, js/unbound.js):
 *   cleared: region id whose boss is beaten · quest: quest id turned in · finished: all six bosses beaten · rift: the portal stands in Willowmere.
 * Rows are checked top to bottom and the first match wins, so rarer news goes higher.
 * Godot: export the tables as Resources; `linesFor` and `nextBeat` become methods on a TownLife autoload. */
(function (root) {
  'use strict';
  const REGIONS = () => root.AVData.REGIONS;

  function holds(when, state) {
    const beaten = id => {
      const region = REGIONS().find(r => r.id === id);
      return (state.progress?.[id] || 0) >= region.stages.length;
    };
    if (when.cleared && !beaten(when.cleared)) return false;
    if (when.quest && !state.quests?.[when.quest]?.done) return false;
    if (when.sisterHome && !root.AVUnbound?.isHome(state)) return false;
    if (when.letter && !root.AVUnbound?.seen(state, 'letter')) return false;
    if (when.rift === true && !root.AVUniverseProgression?.portalFormed(state)) return false;
    if (when.finished && !REGIONS().every(r => beaten(r.id))) return false;
    return true;
  }

  const row = (npc, when, ...lines) => ({ npc, when, lines });
  const quest = id => ({ quest: id }), cleared = id => ({ cleared: id });

  const reactions = [
    // ---- Willowmere
    // the hero's sister is home (js/reunion.js): the biggest news there is
    row('t0n0', { sisterHome: true }, 'Your sister helped me with the fence. She asked it nicely and then moved it with one hand.', 'I’ve started a third row of turnips. Seems we’re more people than we were.'),
    row('t0n1', { sisterHome: true }, 'All those years that letter sat there, dear, and now the two of you walk past it to buy bread.', 'My mother would have liked to know how it ended.'),
    row('t0n2', { sisterHome: true }, 'Your sister taught me the tug code! Two means “I’m here”. I’ve tied one to Maren and she says it’s mostly me.', 'She says you chipped that tooth on a peach stone. You told ME it was a fight.'),
    row('t0n3', { sisterHome: true }, 'No empty lines in the tally tonight. I read it twice.', 'She offered to stand a watch. I said the road’s quiet. She said she’d like to see what that’s like.'),
    row('t0n4', { sisterHome: true }, 'I cut your sister a new length of red cord. She wouldn’t take it. She says the old one still works.', 'So I gave her ribbon for her hair.'),
    row('t0n0', cleared('outskirts'), 'First cart went north before breakfast. Came back empty, too. Sold the lot.', 'Gorran used to take one sack in five. I keep setting the fifth one aside out of habit. Do you want some turnips?'),
    row('t0n0', quest('boar-at-the-boundary'), 'No new prints since you saw to that boar. I’ve mended the fence anyway. A fence is a sort of letter to the next one.', 'Gorran’s lot still camp up the road, mind.'),
    row('t0n1', cleared('outskirts'), 'I heard eleven buckets at the well this morning. We were down to seven while Gorran had the road.', 'Families are coming home, dear. You can hear it.'),
    row('t0n1', quest('a-place-on-the-team'), 'Tessa walks louder now she has somebody to walk with. I mean that kindly.', 'Stamina is everything, dear. An Ultimate costs 80, so spend it and you’ll need to Focus.'),
    row('t0n2', cleared('outskirts'), 'There were nineteen parcels today. Nineteen! Maren let me carry the one with the bow on it.', 'It was socks. But I carried it.'),
    row('t0n3', cleared('outskirts'), 'I crossed the last name off the tally last night. Everybody who went north came home.', 'I’ve started a clean page. Yours is the first name on it, so don’t make me look at it too long.'),
    row('t0n3', quest('broken-mileposts'), 'New arrow’s up at the fork, and I’ve bolted it this time.', 'Somebody turned that sign on purpose. Keep an eye out for Gorran’s people past the boar den.'),
    row('t0n4', cleared('outskirts'), 'The wagon with the blue cloth came in! The driver says Gorran’s camp is just cold ash now.', 'It was ribbon. Eleven weeks I waited for ribbon. I cut you a piece.'),
    row('t0n4', quest('market-charter'), 'The charter’s hanging behind the stall, under glass. Nobody has mentioned a toll since.', 'The Arcana trades in moves, and the Dojo sells named arms. Save a little gold for the road home.'),
    row('t0gate', cleared('outskirts'), 'The north road’s quiet. I can leave the gate on the latch at night, and I’d forgotten it had one.', 'The desert road runs to Sunscar if you’re after your next fight.'),

    // the first days after the letter, until there is bigger news
    row('t0n0', { letter: true }, 'So it was you the letter was for. My father used to say hello to it on his way to market.', 'Bandits on the road again. Gorran’s lot camp past the boar den.'),
    row('t0n1', { letter: true }, 'I was a girl when that letter came, dear, and they were calling it old then. Whoever wrote it never stopped hoping.', 'Stamina is everything. An Ultimate costs 80, so spend it and you’ll need to Focus.'),
    row('t0n2', { letter: true }, 'You’re the letter! I kept it on the top so it wouldn’t get squashed. It said eight years old, though. I’m nearly nine.', 'If you Blitz when you’re low on stamina, you skip the heal, but your next turn comes with full stamina! Neat, huh?'),
    row('t0n3', { letter: true }, 'You’re in the tally. I left a line under your name for your sister.', 'Sunscar and the Ember Wastes are west of here. Carry water.'),
    row('t0n4', { letter: true }, 'I’ve waited eleven weeks for ribbon and thought that was long. I hope you find her.', 'The Arcana trades in moves, and the Dojo sells named arms. Save a little gold for the road home.'),

    // ---- Sunscar
    row('t1n0', quest('the-ninth-well'), 'Nine wells, nine buckets, and I had to have the sign repainted. I’ve never been so pleased to pay for paint.', 'The new one’s the sweetest water on the road. Sefu says it was always there. He says that about everything.'),
    row('t1n0', quest('nine-wells'), 'I tell every driver now: count to eight, then stop counting.', 'Water beats Fire here. The cultists hate it. Bring a water fighter.'),
    row('t1n0', cleared('ember'), 'The temple’s gone dark. I sold four shade cloths to people who only wanted to sit outside and look at it.', 'Steel’s cheap this week. Nobody’s afraid enough to buy any.'),
    row('t1n1', cleared('ember'), 'With Ignis gone the sand is only sand. This will be the last glaze that ever comes out of those fires.', 'I’ve put a bowl of it aside for the shelf. Someone should be able to hold the end of a thing.'),
    row('t1n2', quest('the-ninth-well'), 'I walk my round past the ninth well now. It’s the only stop where people offer me a drink.', 'The road to Frostpeak runs northeast. Fill up before you try it.'),
    row('t1n2', cleared('ember'), 'My whole watch spent years looking at that temple. Last night we all turned our chairs round to face the road.', 'It’s a better view. Things come along it.'),
    row('t1n3', quest('the-ninth-well'), 'I dreamed about that well when I was a boy. Then I grew up and learned to count.', 'Earth moves pierce parries and raise shields. Sturdy, like the dunes.'),
    row('t1n3', cleared('ember'), 'The dunes have stopped walking toward the temple. They were always going there, you know. Nobody asks a dune why.', 'You can pitch a tent now and find it in the same place in the morning. I miss it a little.'),
    row('t1n4', cleared('ember'), 'The rooms cooled down by themselves last night. I didn’t know what to do with my hands.', 'I hung the cloths anyway. They look nice in the window.'),
    row('t1gate', cleared('ember'), 'The caravans sleep in now that the ground doesn’t burn by noon. I open the gate at a civilised hour.', 'Frostpeak’s up the northeast road. Pack a coat. I had to ask what one was.'),

    // ---- Rimehold
    row('t2n0', quest('one-bowl-too-many'), 'I steer by Brynja’s lamp now. Forty years on this lake and I never asked who lit it.', 'We’ve all taken a night on the oil. Mine’s the fourth.'),
    row('t2n0', quest('lamp-on-the-ice'), 'So it’s only Brynja out there. That ought to make me worry less.', 'The White Queen intimidates. Your ATK and DEF get halved for a few turns. Block it out.'),
    row('t2n0', cleared('frost'), 'Hear that? That’s a drip. I haven’t heard the lake drip since Glaciera came down on us.', 'It’ll freeze again tonight, but it’ll be our own ice.'),
    row('t2n1', quest('one-bowl-too-many'), 'I still set the extra bowl. Now somebody always turns up to eat from it. Funny how that goes.', 'Sit down. You’re letting the soup get cold.'),
    row('t2n1', cleared('frost'), 'The Queen’s gone, they tell me. Good. She never once wiped her feet.', 'There’s broth on. There’s always broth on.'),
    row('t2n2', quest('one-bowl-too-many'), 'My round goes out as far as the lamp now, then back. Brynja says I walk too fast.', 'She’s eighty-one. I’m having trouble keeping up.'),
    row('t2n2', cleared('frost'), 'I took down half the red trail cords this week. The snow’s falling straight down, like snow should.', 'I got my scarf back, too. It smells of carrot.'),
    row('t2n3', cleared('frost'), 'The snowman melted a bit so I gave him a chair.', 'He’s not guarding any more. He’s retired.'),
    row('t2n4', quest('one-bowl-too-many'), 'I’ve written his name in the rescue roll, thirty winters late. My hand shook, so it’s a poor bit of lettering.', 'Brynja says it’s the best she’s seen. Fire melts the yetis, by the way.'),
    row('t2n4', cleared('frost'), 'The yetis have moved up to the high rocks and started building something. I believe it’s a wall to keep us out.', 'I find that very encouraging.'),
    row('t2gate', cleared('frost'), 'The innkeeper’s stopped shouting about boots. There’s hardly any snow left on them to shout about.', 'Stormspire’s west of here. Follow the power lines.'),

    // ---- Neon Harbor
    row('t3n0', quest('tide-at-the-door'), 'The blue crane’s on the shift board. I leave it a coffee. I know. I leave it one anyway.', 'Best hand on the dock and it’s never once been late.'),
    row('t3n0', quest('the-empty-shift'), 'I looked down at the hook last night. It comes up wet every time.', 'Director Null strikes before you can blink. Petrified Fear, they call it.'),
    row('t3n0', cleared('storm'), 'Null’s people used to log every box on this quay. Today I moved one just because it was in my way.', 'Nobody wrote it down. I moved it back and did it again.'),
    row('t3n1', quest('the-empty-shift'), 'I shut the stall at two now. The crane needs the power more than I need to sell one more cable.', 'Gravity pins targets so they can’t block. Great against mechs.'),
    row('t3n1', cleared('storm'), 'My customers have started using their real names. I had one fellow down as “Blue Hat” for six years. He’s called Desmond.', 'He’s bought a different hat. I’m all turned around.'),
    row('t3n2', cleared('storm'), 'The checkpoint cameras are still up, but nobody’s behind them. Kids have been dancing at the one by the flyover.', 'I’m supposed to move them along. I’m supposed to do a lot of things.'),
    row('t3n3', quest('tide-at-the-door'), 'I went down at two in the morning to watch it lift. It’s a good clean lift. I taught it that.', 'Psychic moves slip through barriers. Dark moves slip through everything.'),
    row('t3n3', cleared('storm'), 'They tried to buy my step off me, you know. Null’s lot. Said the harbor didn’t need to remember where the water used to be.', 'I’m still sitting on it. So.'),
    row('t3n4', cleared('storm'), 'DJ Nyx played a whole set with no syndicate jamming it. I heard what the middle of a song sounds like!', 'It turns out there’s a middle. It’s the best bit.'),
    row('t3gate', cleared('storm'), 'Freight’s doubled since the syndicate stopped taking its half. The crews want a second gate. I want a chair.', 'The Hollow’s south, a long walk. Take a light of your own.'),

    // ---- Gloamhaven
    row('t4n0', quest('still-here'), 'I’ve taken eleven stones down so far. They’re stacked behind the shed, face to the wall. Seemed politer.', 'One fellow came up and asked to keep his. Said it was the nicest thing anyone had written about him.'),
    row('t4n0', cleared('abyss'), 'Morrigan needed killing twice. I dug two holes, to be thorough.', 'It’s gone quiet down there. Proper quiet, the kind you can sleep in.'),
    row('t4n1', quest('still-here'), 'I’m cutting the ribbons into shorter lengths. We need twice as many now, and for once I don’t mean graves.', 'They wear them on their sleeves, so we know who’s just come up into the light.'),
    row('t4n1', cleared('abyss'), 'The families stayed after dark last night. They brought blankets. Someone brought a cake.', 'I didn’t have a ribbon for that, so I tied one on the cake.'),
    row('t4n2', cleared('abyss'), 'The wind’s stopped. I hadn’t noticed how long I’d been leaning into it.', 'On a clear night I can see the lights of Starfall Sanctum, far to the north.'),
    row('t4n3', quest('still-here'), 'A girl called Wick came up yesterday. She’s my age. She’d never seen a cat, and the cat was very good about it.', 'She’s the one who was ringing on Tuesdays.'),
    row('t4n3', quest('somebody-knocking'), 'Three, then a pause. I’ve been doing it back on the bed frame. I don’t think it carries.', 'Poison hurts whoever attacks while poisoned. So… don’t?'),
    row('t4n3', cleared('abyss'), 'The other noises have stopped since you went down there. It’s only the bell now.', 'I like it better on its own. It sounds less like a warning and more like a person.'),
    row('t4n4', quest('still-here'), 'I taught the children both halves of the ring. You never know who’ll need the second half.', 'Mother would be unbearable about this, if she’d lived to see it.'),
    row('t4n4', cleared('abyss'), 'The low stones were dry this morning. First time since I was married, and I’ve been widowed twice.', 'I took the low path just to say I had. My knees disagreed with me.'),
    row('t4gate', cleared('abyss'), 'The mist hasn’t come in for days. I still light the lamps. People like to be expected.', 'The rift road runs north. All the way north.'),

    // ---- Starfall Sanctum
    row('t5n0', quest('the-hour-between'), 'My charts close now. Every star comes back to where it began, and I can put the slate down and go to bed.', 'I had forgotten that was how nights ended.'),
    row('t5n0', cleared('rift'), 'I drew the sky last night with nothing torn in it. It took no time at all. I sat there holding the chalk.', 'I’d never noticed how many of them there are.'),
    row('t5n1', quest('the-hour-between'), 'I’m thinking of walking home. I’ve done the steps, after all. Somebody ought to go down them.', 'I’ll take it slowly. I’ve only just started having whole days.'),
    row('t5n1', cleared('rift'), 'Seven people came up the steps this morning, and not one of them had a sword.', 'They’d come for the view. I showed them the good stone to stand on.'),
    row('t5n2', cleared('rift'), 'I watched the high road for a dragon for nineteen years. Today I watched it for a delivery of onions.', 'They came at noon. I saluted. It’s a hard habit.'),
    row('t5n3', quest('the-hour-between'), 'I gave Dov all his buttons back. It was the same button two hundred and six times.', 'He let me keep one. It’s the one from tomorrow.'),
    row('t5n3', cleared('rift'), 'A star really did land behind the tower! It was a dragon scale. But it was hot, so it counts.', 'I’m allowed to look at it from here.'),
    row('t5n4', quest('the-hour-between'), 'They struck together at nine. I’d prepared a lecture in case they didn’t, and I had to give it to the cat from Gloamhaven.', 'Energy crits pierce every protection. A fine answer to barriers.'),
    row('t5n4', quest('one-hour-apart'), 'So neither clock is wrong. I’ve written both of them an apology.', 'Energy crits pierce every protection. A fine answer to barriers.'),
    row('t5n4', cleared('rift'), 'With the dragon gone, the days have settled down to roughly one at a time.', 'I’m told that’s how most people do it.'),
    row('t5gate', cleared('rift'), 'Pilgrims still touch the gatepost for luck. I asked one what they needed luck for now, and she said, “Parking the cart.”', 'Go well. All the roads are open.'),
  ];

  // One named resident per town house, keyed by the interior's map id. After the region boss they speak from `after`.
  const resident = (name, sprite, lines, after, region) => ({ name, sprite, lines, after, region });
  const residents = {
    'int:0:house0': resident('Hobb', 'npc_oldman', ['Mind the bread. It’s resting. So am I, but you can talk to me.', 'Roads are safe. Monsters rarely cross a well-trodden path, and I’ve trodden most of them.'], ['The miller’s cart came through on time. I’d got so used to him being late that the bread’s all wrong.'], 'outskirts'),
    'int:0:house1': resident('Lettie', 'npc_villager', ['I take in mending. You can tell who’s been in the tall grass by the knees.', 'Step off the path if you want a fight. Stay on it if you want your trousers.'], ['I’ve had no torn coats since Gorran left. I’m making a quilt out of the ones nobody came back for. They’re all coming back for them.'], 'outskirts'),
    'int:1:house0': resident('Yusra', 'npc_oldwoman', ['Shoes off, please. The floor is the coolest thing in this house and I’d like to keep it that way.', 'Bosses have tactics. My husband did too. Read them before you charge in.'], ['I slept without a wet sheet last night. I kept waking up to check on it.'], 'ember'),
    'int:1:house1': resident('Bashir', 'npc_blacksmith', ['I make bells for camels. A caravan you can hear is a caravan you can find.', 'Listen for a low bell and a high one together. That’s Qasim’s lead animal, and she bites.'], ['Everybody wants bells again. I’m up to the letter M in camels.'], 'ember'),
    'int:2:house0': resident('Oda', 'npc_blacksmith', ['I shape sled runners by the fire. The ash wants to bend. You only have to give it a reason.', 'A frozen fighter loses a turn. A warm one doesn’t. That’s the whole of what I know about fighting.'], ['Somebody ordered a sled for fun. For going down a hill! I made it in red.'], 'frost'),
    'int:2:house1': resident('Per', 'npc_fisherman', ['This was a boat once. I turned it over, put a door in it, and my wife stopped asking when I’d finish it.', 'If the ice sings low, walk. If it sings high, don’t stop to listen.'], ['I might turn her the right way up again, now there’ll be water by summer. Don’t tell my wife.'], 'frost'),
    'int:3:house0': resident('Imani', 'npc_miner', ['I dive for what falls off the freighters. You’d be amazed what floats. You’d be more amazed what doesn’t.', 'Mechs brace before they swing. Hit them with Gravity and they can’t.'], ['I found one of Null’s cameras on the harbor floor. There’s a crab living in it. He’s doing a better job.'], 'storm'),
    'int:3:house1': resident('Grandpa Sook', 'npc_oldman', ['I fix radios. This one gets the club, the port office, and on wet nights a man reading numbers very sadly.', 'If you can’t block it, don’t be there. That goes for traffic as well.'], ['The sad man stopped reading numbers the night you dealt with Null. He read a poem. It wasn’t good. I cried anyway.'], 'storm'),
    'int:4:house0': resident('Mr. Pell', 'npc_scholar', ['I cut the letters on the stones. People always want “beloved”. It’s seven letters, so I’ve got quick at it.', 'Resolve once you’ve focused. You heal and hit harder, but your guard drops.'], ['Nobody has ordered a stone all week. I carved a pumpkin. It says “beloved”.'], 'abyss'),
    'int:4:house1': resident('Nan Tully', 'npc_oldwoman', ['I bake for wakes, mostly. Come in, there’s always some left. People aren’t hungry at them until about four o’clock.', 'Life moves drain vitality, and the dead hate that.'], ['It was a birthday today. A real one! I’d forgotten which way up the candles go.'], 'abyss'),
    'int:5:house0': resident('Brother Ansel', 'npc_librarian', ['I copy the old charts before the chalk fades. The stars move a little each time. I’ve decided not to mention it.', 'Time moves grow stronger the longer a battle runs. Finish early or defend late.'], ['I copied the same chart three nights running and it matched. I had to have a lie-down.'], 'rift'),
    'int:5:house1': resident('Cass', 'npc_blacksmith', ['I grind lenses for the observatory. Spit, ash and patience. The Oracle thinks it’s a secret powder.', 'Look for the shimmer before a barrier goes up. If you see it, save your best hit.'], ['I pointed the big lens at your road last night, to see who was coming. It was only people. It was lovely.'], 'rift'),
  };
  for (const [map, home] of Object.entries(residents)) reactions.push(row(`${map}res`, cleared(home.region), ...home.after));

  function reactionFor(npc, state) {
    return reactions.find(r => r.npc === npc.id && holds(r.when, state))?.lines;
  }
  function linesFor(npc, state) {
    return (reactionFor(npc, state) || npc.lines || []).slice();
  }

  /* Story beats: at most four lines, once each. `arrive` plays on the first walk into a town, `after` on the first
   * walk in once its region boss is beaten. `onward` is added only while that next region still needs beating. */
  const beats = [
    { id: 'arrive:0', map: 'town:0', kind: 'arrive', voice: 'Guard Holt', lines: [
      'You’re the first person through from the south in a week, and I’d like to know how you managed it.',
      'A man called Gorran has the north road. He takes a cut of every cart. Last week he took a smith, leg and all.',
      'I’ve nobody to send. So I’m writing your name in my tally, and I’d take it kindly if you came back to be crossed off.'] },
    { id: 'after:0', map: 'town:0', kind: 'after', when: cleared('outskirts'), voice: 'Guard Holt', lines: [
      'Listen. That’s cartwheels. You can go a year without a sound and only notice when it’s back.',
      'Gorran had burn marks on his coin, did you see? Somebody in the desert was paying him to keep this road shut.'],
      onward: { region: 'ember', line: 'Sunscar would know who. It’s west, over the sand. Your name stays on my page till you’re home.' } },
    { id: 'arrive:1', map: 'town:1', kind: 'arrive', voice: 'Guard Rhea', lines: [
      'Get under the shade. There, now you can talk. Everyone comes in off that road trying to be polite with their mouth full of sand.',
      'That glow behind the dunes isn’t sunset. It’s the temple. Ignis has the fires lit day and night, and every week the wells drop another hand.',
      'Drink first. Then, if you’re the sort who goes and looks at things, go and look at that.'] },
    { id: 'after:1', map: 'town:1', kind: 'after', when: cleared('ember'), voice: 'Guard Rhea', lines: [
      'It’s dark out there. Do you know how long it’s been since we had stars on that side of town?',
      'The odd thing is what we found in the temple stores. Ice. Cut blocks of it, packed in straw, more than any fire-priest should want.'],
      onward: { region: 'frost', line: 'It was cut at Frostpeak. Somebody up there was keeping Ignis cool, and I doubt it was a favor.' } },
    { id: 'arrive:2', map: 'town:2', kind: 'arrive', voice: 'Old Brynja', lines: [
      'In, in, in. Stand by the hearth. We build around it so nobody has to walk far to be warm.',
      'This lake used to open every spring. Then Glaciera sat down on the peak and called it hers, and it’s been one long winter since.',
      'There’s a bowl for you. There’s always one more than I need.'] },
    { id: 'after:2', map: 'town:2', kind: 'after', when: cleared('frost'), voice: 'Old Brynja', lines: [
      'There’s water running under the ice. Put your ear down. I’ll hold your coat.',
      'Sten went through her hall. No throne, he says. A desk, and a wire running west out of the wall, humming.'],
      onward: { region: 'storm', line: 'Follow it to Stormspire, if you’re set on following things. Eat something first.' } },
    { id: 'arrive:3', map: 'town:3', kind: 'arrive', voice: 'Guard Juno', lines: [
      'Smile for the camera. There, on the lamp post. And that one. The syndicate likes to know who’s in its city.',
      'Director Null runs all of it from a room nobody’s seen. The lights, the freight, who gets to be a problem.',
      'I’m port guard. I guard the port. If somebody were to go upstairs and be a problem, I’d be looking at the water.'] },
    { id: 'after:3', map: 'town:3', kind: 'after', when: cleared('storm'), voice: 'Guard Juno', lines: [
      'The whole board went dark at once, and then the ordinary lights came on. I didn’t know we had ordinary lights.',
      'Null kept books. The bandits, the temple, the Queen were all just entries. And every one was paid in the same grave-silver.'],
      onward: { region: 'abyss', line: 'There’s only one place that mints it. South, down in the Hollow. Take a lamp. Take two.' } },
    { id: 'arrive:4', map: 'town:4', kind: 'arrive', voice: 'Gravekeeper Ode', lines: [
      'Evening. It’s always evening. You’ll be wanting the lane, it goes up and up and there’s a bell at the top.',
      'Below us is Morrigan’s court. She doesn’t raise the dead, whatever you’ve heard. She just won’t let anybody finish.',
      'I’ve kept these graves tidy a long time. I’d like the people in them to have some peace. I’d like some myself.'] },
    { id: 'after:4', map: 'town:4', kind: 'after', when: cleared('abyss'), voice: 'Gravekeeper Ode', lines: [
      'I felt it through the spade. Every one of them, all at once, like a house settling at night.',
      'She wasn’t gathering silver for herself. She was paying toll to something above, to keep her kingdom out of time’s reach.'],
      onward: { region: 'rift', line: 'Go north, as far as north goes, where the sky’s come apart. They keep a light on for travelers.' } },
    { id: 'arrive:5', map: 'town:5', kind: 'arrive', voice: 'Oracle Lys', lines: [
      'You came by the road, one step after another. You’ve no idea how rare that is up here.',
      'Aurelion sleeps in the wound in the sky. While it dreams, no ending holds. Bandits, fires, winters, queens: they all bought a little of that dream.',
      'Wake it, and things may end again. So may we, one day. We talked it over. We’d like you to go.'] },
    { id: 'after:5', map: 'town:5', kind: 'after', when: cleared('rift'), voice: 'Oracle Lys', lines: [
      'The tear has closed. It left a scar, a thin bright one. I’ve put it on the chart as a constellation.',
      'I’m calling it the Traveler. It’s walking, if you hold the slate the right way up.'] },
    { id: 'ending', map: 'town:5', kind: 'ending', when: { finished: true }, voice: 'Oracle Lys', lines: [
      'Six roads, and there’s somebody on every one of them tonight. I can see their lamps from here.',
      'A guard in Willowmere has your name on a clean page. An old woman in Rimehold has your bowl out. They’re not waiting for a hero. They’d just like to know you got home.',
      'You changed the ending for all of us, mostly by letting there be one.',
      'Go on. The roads are open. Take the long way.'] },
  ];
  const beatKey = id => `beat:${id}`;
  /** The beat to play on walking into `map`, or null. An arrival beat is skipped once that town's boss is beaten. */
  function nextBeat(map, state) {
    const seen = state.ws?.keys || {};
    return beats.filter(b => b.map === map && !seen[beatKey(b.id)]).find(b => {
      if (b.kind !== 'arrive') return holds(b.when, state);
      return !holds(beats.find(o => o.map === map && o.kind === 'after').when, state);
    }) || null;
  }
  /** The lines to show for a beat, with what the hero's sister left behind there and its onward line only when that region is still to be beaten. */
  function beatLines(beat, state) {
    const { onward } = beat;
    const sister = root.AVUnbound?.roadLine(beat.id, state), lines = sister ? [...beat.lines, sister] : beat.lines.slice();
    return onward && !holds(cleared(onward.region), state) ? [...lines, onward.line] : lines;
  }

  /** Why the current region matters, for the goal picker. */
  const why = {
    outskirts: 'Gorran’s bandits hold the north road, and there’s a smith in his cage who says he can open a door to other worlds.',
    ember: 'Ignis keeps the temple fires burning day and night, and Sunscar’s wells are dropping with every week of it.',
    frost: 'Glaciera has held Rimehold in one long winter. Until she falls, the lake will never open.',
    storm: 'Director Null watches everyone in Stormspire and pays for trouble in every region you’ve crossed.',
    abyss: 'Morrigan keeps the dead from resting and pays grave-silver to whatever sleeps above.',
    rift: 'While Aurelion dreams, nothing that has gone wrong can end. Every other boss bought a piece of that dream.',
    finished: 'All six regions are safe. People on every road would be glad of a visit.',
  };

  // Text on things you can walk up to. Signs name real places in the direction they lie.
  const examine = {
    '0:signpost': ['NORTH: the gate, and the world.', 'SUNSCAR, west. RIMEHOLD, a long way north. Under that, in a child’s hand: PIP’S HOUSE.'],
    '0:mailbox': ['It’s full of parcels tied with eleven different knots. A note says “sorted by knot, ask Pip”.'],
    '0:stall': ['Turnips, onions, and one very confident pumpkin.'],
    '0:stall2': ['There’s a gap on the shelf with a label: RESERVED FOR THE BLUE-CLOTH WAGON.'],
    '0:landmark': ['The water’s cold enough to hurt your teeth. Someone has scratched a line on the rim for each bucket drawn today.'],
    '0:board': ['WANTED: news of the blue-cloth wagon. LOST: one hen, brown, opinionated. FOUND: one hen.', 'At the bottom, in Holt’s square hand: “Tell me which road you’re taking.”'],
    '0:well': ['The rope is new, and the groove in the stone is very old. Someone has left a cup out for strangers.'],
    '0:willow': ['Its branches brush the grass, though there’s no wind. There are names carved on the north side, under the moss. One of them is HOBB.'],
    '0:garden': ['Turnips in straight rows, and cabbages in rows that gave up. The scarecrow is wearing Bram’s good hat.'],
    '1:signpost': ['WATER: 8 wells. The 8 has been changed to a 9, and back, and to a 9 again.', 'RIMEHOLD and the Frostpeak road, northeast. WILLOWMERE, east.'],
    '1:mailbox': ['The letters inside are warm to the touch, and one of them is slightly toasted.'],
    '1:stall': ['Dates, dried limes, and a bowl of water for whoever’s dog that is.'],
    '1:stall2': ['Blue cloth by the arm’s length. The sign says TEST THE SHADE BEFORE YOU BUY. There’s a stool.'],
    '1:landmark': ['Sunscar’s first well, roofed in cloth. The rope has worn a groove in the stone as deep as your thumb.'],
    '1:board': ['WELLS: 8. Someone has written 9 underneath, and someone else has written “no”.', 'At the bottom, in Rhea’s neat hand: “If your water tastes of smoke, tell the gate.”'],
    '1:kiln': ['It’s been cooling since dawn and you still can’t hold a hand near it. The pots inside tick as they shrink.'],
    '1:cloths': ['Three wet cloths. Stand on the shady side and you can feel the evening arriving early.'],
    '1:camels': ['It looks at you the way a landlord looks at a late tenant, and goes on chewing.'],
    '1:bells': ['Every bell has a name scratched inside the rim. The biggest one says SHE BITES.'],
    '2:signpost': ['LAKE: ask Tove first. The words are carved, and then carved again, deeper.', 'STORMSPIRE, west, follow the wires. PINEWATCH, south down the snow road.'],
    '2:mailbox': ['It’s frozen shut. A kettle has been left beside it for the purpose.'],
    '2:stall': ['Wool socks, sold singly. “You’ll only lose one,” says the sign.'],
    '2:stall2': ['Lake char, split and drying. They all face the same way, like they’re waiting for a cart.'],
    '2:broth': ['A pot you could bathe a dog in. The sign reads: TAKE A BOWL. BRING BACK THE BOWL.'],
    '2:fish': ['Char and perch, laid out on the counter to freeze by themselves. Tove calls that “modern”.'],
    '2:lamp': ['The glass is wiped clean every evening. The oil smells of juniper. At its foot is a small bowl, turned over to keep the snow out.'],
    '2:sled': ['The red sled. There’s a dent in the front exactly the size of the inn’s gatepost.'],
    '2:snowman': ['He has a red scarf, a good hat and somebody’s eyebrows. He’s facing the gate, as a guard should.'],
    '2:goat': ['The goat looks at you, looks at the desert road, and lies down in the snow with a sigh.', 'The tag on his bell says SUNSCAR, with a line through it.'],
    '2:cords': ['Red cord at knee height, one knot for every ten steps. The last person to retie it wore very large mittens.'],
    '2:blocks': ['Lake ice, sawn square, for cellars. One block has a perch in it. It looks surprised.'],
    '2:icefish': ['A leaping fish, carved from one block. LIV HELPED, says the base, in letters half as tall as the fish.'],
    '2:board': ['RESCUE ROLL, copied fresh each winter. TRAIL: red cord to the ridge, two knots loose. Someone has added “tied them. – O.”', 'Below it: “FOUND, one mitten, left. LOST, one mitten, left. These are not the same mitten.”'],
    '2:landmark': ['The town hearth has never gone out. Every house keeps a log by its door for whoever is next to pass.'],
    '3:signpost': ['QUAY. CLUB. HOLLOW, SOUTH. Below the lettering, at ankle height, an older arrow in blue paint points straight into a wall.'],
    '3:mailbox': ['A slot, a scanner, and a sticker over the scanner. Letters only, please. No numbers.'],
    '3:stall': ['Batteries, cables, and a tray of small things that make other things fit. A cushion is laid along the counter. It’s warm.'],
    '3:board': ['SHIFT BOARD. Two columns of names in neat chalk, and one line near the bottom where the chalk has been rubbed out and written back many times.', 'Below it: “To whoever takes my gloves: they are TWO LEFT GLOVES. You will be back.”'],
    '3:noodle': ['Broth that’s been on since Tuesday, five lanterns and no menu. “You get what you get,” says the sign. “It’s good.”'],
    '3:fish': ['Everything on the ice is looking at you. A card reads: FRESH. A smaller card reads: MOSTLY.'],
    '3:records': ['Secondhand records. Somebody has filed them by how sad they are. The last box is taped shut.'],
    '3:vending': ['It hums. Half the buttons are for drinks that stopped being made ten years ago. One of them still works.'],
    '3:winch': ['A winch as thick as a barrel, with a chain that goes straight down into the canal. It’s been greased this week. Nobody has signed for it.'],
    '3:step': ['A stone step with no house behind it. Tide marks are cut into the post, and the third one is red. There’s a cushion.'],
    '3:radios': ['Radios, all of them on, very low. One is giving the weather. One is giving yesterday’s weather.'],
    '3:salvage': ['A brass diving helmet, a life ring from a ship nobody’s heard of, and a crate marked PROBABLY FINE.'],
    '3:speaker': ['You put your hand on it. The whole street goes boom, politely, up your arm.'],
    '3:trawler': ['The LATE AGAIN. Her nets are dry, her lamps are lit, and there’s a cat asleep on the wheel.'],
    '3:landmark': ['The blue crane towers over the quay. Its paint is flaking, but the cable is freshly greased, and there’s nobody in the cab.'],
    '4:signpost': ['UP: the bell. DOWN: mind the stones. HOME has been scratched on the back, where you’d see it leaving.'],
    '4:mailbox': ['The letters inside are addressed to people on the hill. Somebody collects them and answers.'],
    '4:stall': ['Candles by the bundle, and an honesty box. The box has more in it than the price of the candles.'],
    '4:stall2': ['Mushrooms, sorted into FOR SOUP and FOR OTHER PEOPLE’S SOUP.'],
    '4:board': ['NOTICES. “Lost: one glove, black.” “Found: one glove, black.” They’ve been pinned side by side for years, and nobody has said anything.', 'Below: “Choir on Thursday. The low voices are covered.”'],
    '4:crypt': ['THE BELLRINGERS. Nine names in the order they pulled the rope. A tenth space has been left, and somebody has drawn a small smiling face in it.'],
    '4:ribbontree': ['Hundreds of white ribbons, all in double knots. One is brand new. One is so old that the bark has grown round it.'],
    '4:raven': ['The raven looks at you, then at your buttons, then at you.'],
    '4:grave': ['The lamp is full, the flowers are from today, and the moss has been brushed out of the letters.', 'It says: BELOVED. The spacing is very good.'],
    '4:stones': ['Eleven names, carved with care. Someone has stood them with their backs to the lane, as if they were waiting for something.'],
    '4:barrow': ['Cut flowers, sorted by how long they last. A card says HELP YOURSELF. IT’S A STEEP HILL.'],
    '4:pumpkins': ['Every one has been given a face. They’re all smiling. One of them is smiling at something behind you.'],
    '4:carving': ['A stone, half lettered, and a pumpkin, entirely finished. The pumpkin has had more work done on it.'],
    '4:bread': ['A table of buns under a cloth, and a cake with candles. The card says WAKE, crossed out, and then WELCOME.'],
    '4:landmark': ['The bell is older than the town. Stand near it and you can feel it hum in your teeth, though nobody has touched the rope.'],
    '5:board': ['TONIGHT: clear. TOMORROW: also tonight, for some of you. Please check with Orin.', 'Below, in crayon: “HAS ANYBODY SEEN A STAR. ABOUT THIS BIG. REWARD: BUTTONS.”'],
    '5:telescope': ['You look. There’s a small lit window, a long way south. Somebody inside is looking for something under a bed.', 'The brass is worn bright at just the height of a child’s hands.'],
    '5:buttons': ['Three jars. The labels say BUTTONS, WARM and READY. The last one is empty, and very clean.'],
    '5:globe': ['Every star is a brass pin. One pin is newer than the rest, and somebody has scratched a small goose beside it.'],
    '5:chart': ['Last night’s sky, in chalk. A corner has been left blank, with a tidy edge drawn all the way round it.'],
    '5:lens': ['A lens the size of a dinner plate. Through it, the far wall is very close, and an ant is enormous and busy.'],
    '5:steps': ['Three stones laid one on another, over and over, until they fit. On the trowel handle: DOV. IF FOUND, I’M ON THE STEPS.'],
    '5:breakfast': ['Three rolls, a pot of tea and a card: FOR WHOEVER GOT HERE LAST. SIT DOWN.'],
    '5:onions': ['A crate of onions, stamped STARFALL, LEFT AT THE LAST CLOUD. Somebody has signed for them with a salute.'],
    '5:sundial': ['It says three. It has said three for as long as anyone remembers. The motto reads: CLOSE ENOUGH.'],
    '5:signpost': ['EARTH: down. SKY: up. Somebody has added BREAKFAST: left, with a star next to it.'],
    '5:mailbox': ['There’s one letter inside, addressed to today’s date. The postmark is tomorrow’s.'],
    '5:stall': ['Slate, chalk, and star maps marked GOOD UNTIL SUNRISE.'],
    '5:stall2': ['Small jars labeled FALLEN. When you hold one to your ear, it’s warm.'],
    '5:landmark': ['Brass rings turn inside one another without a sound. The smallest carries a tiny enamel town with its lights on.'],
    '5:clockWest': ['The west clock ticks a little slowly, like someone counting under their breath.'],
    '5:clockEast': ['The east clock ticks briskly. It is exactly one hour ahead of its twin.'],
  };

  const changes = {
    '0:board': [{ rift: true, lines: ['A new notice, still wet: PORTAL AT THE BOTTOM OF THE MAIN STREET. Do not lean on it. Do not feed it. Ten steps back, Pip.', 'Under it, in smaller writing: “Whose ten steps?”'] },
      { cleared: 'outskirts', lines: ['THE NORTH ROAD IS OPEN. Somebody has drawn a cart on it, and somebody else has drawn a better cart.', 'The wanted poster of Gorran has been turned round and used for a shopping list.'] }],
    '0:well': { rift: true, lines: ['The water shivers in time with the portal. Looking down, you can see stars, and it isn’t night.'] },
    '0:willow': { rift: true, lines: ['Every branch on the side nearest the main street is leaning toward the portal, as if the tree were listening.'] },
    '4:landmark': { quest: 'still-here', lines: ['The dust is gone from the rope. Three rings and one more, and a whole hillside answers.'] },
    '5:clockWest': { quest: 'the-hour-between', lines: ['Both clocks strike together. A little jar of buttons sits on the ledge below the dial.'] },
    '5:clockEast': { quest: 'the-hour-between', lines: ['The hands agree with the west clock. Someone has chalked a single neat tick beside today’s date.'] },
    '3:landmark': { quest: 'tide-at-the-door', lines: ['A new brass plate is bolted to the crane. BLUE · TIDE DUTY · TWO TO FOUR. There’s a cup of coffee beside it.'] },
  };
  function examineFor(key, state) {
    const change = [].concat(changes[key] || []).find(c => holds(c, state));
    return change ? change.lines : examine[key];
  }

  root.AVTownLife = { reactions, residents, linesFor, reactionFor, holds, beats, beatKey, nextBeat, beatLines, why, examine, examineFor };
})(typeof window !== 'undefined' ? window : globalThis);
