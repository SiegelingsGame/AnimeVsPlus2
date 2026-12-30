/* The five villages' words: conversations (same shape as js/town_talk.js) and what there is to read or look at (same shape as js/town_life.js).
 * Pure data, added to AVTownTalk.people and AVTownLife.examine. Each village has its giver, who stands outside, and two people at home.
 * Godot: export with the towns' conversations; the keys do not clash. */
(function (root) {
  'use strict';
  const T = root.AVTownTalk, TL = root.AVTownLife; if (!T || !TL) return;
  const topic = (id, ask, lines, more = {}) => ({ id, ask, lines: [].concat(lines), ...more });
  const held = region => ({ held: region }), freed = region => ({ cleared: region }), news = rift => ({ when: { rift }, news: true });

  Object.assign(T.people, {
    // ---------------------------------------------------------------- Copperwell: a well, and everybody who depends on it
    'village:copperwell:giver': { back: 'Cup’s on the hook. Drink first, then talk.', still: 'You’re still thirsty for something. Go on.', bye: 'Fill your skin before you leave. That’s not advice, that’s the rule.', brief: 'Just the water, then? Good choice.', topics: [
      topic('well', 'Is that really copper?', ['Every plate of it. Copper keeps the water sweet, or so the first keeper said. He also sold copper.', 'It goes green if I leave it, so I don’t leave it.'], { again: 'Still copper. Still polished. My arms can prove it.' }),
      topic('deep', 'How deep does it go?', ['Sixty turns of the pulley. It was forty when I was a girl.', 'I don’t tell people that. I’ve told you because you’re carrying your own water.'], { after: 'well', again: 'Sixty-one, this week. Keep it to yourself.' }),
      topic('pulley', 'What’s that squeak?', ['That’s the pulley telling me there’s sand in it again. I can tell the hour by how loud it’s got.', 'Olan has a rope trick that would quiet it. He wants a pie for it. We are negotiating.'], { again: 'We’re at half a pie.' }),
      topic('ignis', 'Is the heat worse this year?', ['Worse every year since Ignis lit the south. The caravans drink double and carry half.', 'If it goes on, I’ll have a very handsome hole in the ground.'], { when: held('ember'), from: { deep: 'And you can guess why it’s dropping.' } }),
      topic('cooler', 'Has the water come back?', ['Fifty-two turns this morning! I counted twice, then I made Mina count.', 'She got fifty-three, but she counts like a potter.'], { when: freed('ember'), again: 'Fifty-one. I may cry. I won’t waste it, though.' }),
      topic('rift', 'Have you heard about the portal?', ['A caravan told me. A hole in the air, in Willowmere, with a whole other world behind it.', 'My only question was whether it has a well. Nobody had checked.'], { ...news('open'), again: 'Still nobody has checked about the well.' }),
      topic('been', 'I’ve been through it.', ['And? What do they drink?', 'Hm. Well, you’ve come back with your lips in one piece, so somebody over there is doing my job.'], { ...news('been'), again: 'Bring me a cup of theirs. I’ll know what kind of people they are.' }),
    ] },
    'int:1:house0:village:copperwellres': { back: 'Oh, good. Hold this. No, by the handle.', still: 'You can stay. Clay likes company.', bye: 'Mind the shelf on your way out. And the other shelf.', brief: 'In and out, like the sand.', topics: [
      topic('pots', 'Do you make all these?', ['I make them, the sun bakes them, and Nera’s customers drop them. Everybody has a part.', 'The lids are the clever bit. Anyone can make a hole with clay round it.'], { again: 'Four more since you asked. Two survived.' }),
      topic('lid', 'What’s clever about the lids?', ['They’re a finger too big, so the sand slides off the edge instead of in. My mother’s idea.', 'She said a good lid is a small roof. I say a good roof is a big lid.'], { after: 'pots' }),
      topic('mother', 'Was your mother a potter too?', ['She was the water measurer. She’d read the marks on that copper plate and tell each family their share.', 'Nobody ever argued with her. She made the cups, you see. They were all exactly the same size.'], { again: 'I’ve still got one of the cups. I don’t measure with it. I just like it.' }),
      topic('kiln', 'Doesn’t the heat bother you?', ['I leave pots on the roof now and skip the kiln. It saves wood, and it frightens me.'], { when: held('ember') }),
      topic('kiln2', 'Is it easier to work now?', ['I had to light my kiln again! The roof doesn’t bake them any more. I’ve never been so pleased to buy firewood.'], { when: freed('ember') }),
      topic('rift', 'What do you think about the portal?', ['If it’s a hole, somebody ought to make a lid for it.', 'I’m serious. I’ve done a drawing. It would have to be rather a large kiln.'], { ...news('open'), again: 'The lid’s on paper. It would need nine hundred kilos of clay.' }),
      topic('been', 'I went through the portal.', ['What’s their clay like? Red? Grey? Did you not even touch the ground?', 'You people go to another world and look at the sky.'], { ...news('been'), again: 'A handful. That’s all I ask. Red or grey, I’m not fussy.' }),
    ] },
    'int:1:house1:village:copperwellres': { back: 'Mind the coil. No, the other coil.', still: 'Pull up a rope.', bye: 'If a knot won’t come loose, it’s a good knot or a bad day.', brief: 'Short visit. Loose end.', topics: [
      topic('rope', 'What’s all this rope for?', ['Long coils for the well, short ones for camels, thin ones for tents. That one there is for me, for when I’ve had enough of the other three.'], { again: 'More rope than before. It never gets less. I’ve stopped asking.' }),
      topic('pie', 'Nera says you want a pie.', ['A whole one! I can quiet that pulley with a loop of oiled cord and ten minutes. That’s worth a pie.', 'She’s offered half. I told her which half, and she threw a sponge.'], { again: 'We’re closer. She’s agreed it can be hot.' }),
      topic('desert', 'Have you travelled with the caravans?', ['Eleven years. I’ve crossed the sand forty times, and I’ve been lost in it once.', 'It only takes once. That’s why there are low markers on the rope road. I put them there.'], { from: { rope: 'You learn to respect a rope when it’s the only straight thing for miles.' } }),
      topic('lost', 'What happened when you were lost?', ['Three days. I tied a knot every hour, so I’d know how long. When they found me, I had seventy-one knots and no water.', 'I make the markers low so you can feel for them, lying down.'], { after: 'desert', again: 'I still have that rope. It’s the one by the door I don’t sell.' }),
      topic('smoke', 'Do the caravans still run?', ['At night now, because of Ignis. A camel doesn’t mind the dark. The drivers do.'], { when: held('ember') }),
      topic('day', 'Do the caravans still run?', ['By day again, with singing. I’d forgotten how bad the singing is.'], { when: freed('ember') }),
      topic('rift', 'Heard about the portal?', ['I have. If you go, tie a line on first. I’ll sell you the line.', 'I’m told it goes to another world, so it’ll need to be one of the long ones.'], { ...news('open'), again: 'The offer stands. Long coil, good price.' }),
      topic('been', 'I went through without a rope.', ['Without a... And you came back? Well, don’t tell people. I’ve a living to make.'], { ...news('been'), again: 'You’re bad for business, you know that?' }),
    ] },

    // ---------------------------------------------------------------- Pinewatch: a fire that is never let out
    'village:pinewatch:giver': { back: 'You’ve got snow on you. Good. That means you came by the road.', still: 'Stand closer to the fire. It’s what it’s for.', bye: 'Keep the marks on your right going out, on your left coming home.', brief: 'Warm already? Off you go, then.', topics: [
      topic('fire', 'Does that fire ever go out?', ['Not in sixty-two years. My grandfather lit it to bring one sled home. The sled came, and nobody had the heart to put it out.', 'So we take turns. Tonight’s mine. Most nights are mine.'], { again: 'Sixty-two years and one more day.' }),
      topic('asleep', 'What if you fall asleep?', ['Then Bruno puts his nose in my ear. He’s very reliable, and it’s very cold.'], { after: 'fire' }),
      topic('marks', 'How do you mark the trail?', ['Pine pitch, at the height of a seated driver. After a storm I go round and do them again.', 'You can smell them before you see them. That’s the point. Snow can hide a color, but it can’t hide a smell.'], { again: 'I did them again this morning. It snowed at noon. So.' }),
      topic('queen', 'Is this winter ever going to end?', ['Ask Glaciera. She’s sat on it for so long that some of the children think snow is what the ground is made of.', 'I showed Edda’s nephew a photograph of grass. He asked me who’d painted it.'], { when: held('frost') }),
      topic('thaw', 'Has the thaw reached you?', ['There’s a drip off my roof. I sat under it for an hour. Edda thought I’d had a turn.', 'I’ll keep the fire in, though. Somebody will be out there needing it, thaw or no thaw.'], { when: freed('frost'), again: 'Two drips now.' }),
      topic('rift', 'Did you see the light in the south?', ['The portal? I saw it on the clouds, and I put more wood on. If a stranger comes out of another world, they’ll want to know which way the village is.'], { ...news('open'), again: 'Nobody’s come out so far. I’ve kept a mug warm.' }),
      topic('been', 'I came back through that portal.', ['And you walked all the way up here to say so? Then sit. You’ve earned the good stump.', 'Was there a fire on the other side? There’s always somebody keeping one.'], { ...news('been'), again: 'The good stump’s yours whenever you want it.' }),
    ] },
    'int:2:house0:village:pinewatchres': { back: 'Shoes off, mittens on. That’s how we do it here.', still: 'You can hold the wool if you’re staying.', bye: 'Take the red pair. No, take them. You’ll lose one, and I’ll find it in spring.', brief: 'In for the warm and out again. Just like the cat.', topics: [
      topic('mittens', 'Who are all the mittens for?', ['Whoever comes back with one. Trail folk lose the left. It’s always the left. I’ve started knitting nothing but lefts.'], { again: 'Forty-four lefts. I’m ready.' }),
      topic('rights', 'What happens to the spare right ones?', ['Ivar nails them to the sled posts as flags. From the ridge it looks as if the whole village is waving.'], { after: 'mittens' }),
      topic('soren', 'Is Soren out there every night?', ['He says it’s his turn. It’s been his turn since his wife died.', 'So we go out and sit with him, one at a time, and pretend we couldn’t sleep.'], { again: 'My turn tonight. I’ve got my not-sleeping cap ready.' }),
      topic('cold', 'How do you stand the cold?', ['Soup, wool and spite. The queen up there would like us to leave. I’ve just bought new curtains.'], { when: held('frost') }),
      topic('spring', 'What will you do with the thaw?', ['Knit socks. Mud’s coming. Nobody’s thought about the mud but me.'], { when: freed('frost') }),
      topic('rift', 'What do you make of the portal?', ['It’s a long way off and it’s warm, I hear. Half the village wants to look. The other half wants to dry washing in it.'], { ...news('open'), again: 'Mine would be the blue sheets.' }),
      topic('been', 'I’ve been through the portal.', ['Did you wear a scarf? Did you? You went to another world with a bare neck.', 'Come here. Hold still. There. Now you may go wherever you like.'], { ...news('been'), again: 'Where’s the scarf? Don’t tell me it’s in another world.' }),
    ] },
    'int:2:house1:village:pinewatchres': { back: 'Ho! Close the door, you’re letting the dogs’ dreams out.', still: 'Something else? Ask while the wax is soft.', bye: 'Light load, soft hands, and lean before the bend.', brief: 'Fast one! I like it.', topics: [
      topic('sled', 'Did you build that sled outside?', ['Every one of them. Ash for the runners, pine for the bed, and no nails. Nails sing in the cold, and then they snap.'], { again: 'The new one’s faster. I haven’t told Soren how much faster.' }),
      topic('race', 'How fast does it go?', ['Down Harrow Ridge? I passed a hawk once. It looked at me as if I’d been rude.'], { after: 'sled' }),
      topic('first', 'Do you remember your first sled?', ['That’s the runner, there by the bed. I was nine. I built it from a door. My father’s door.', 'He noticed when the snow came in.'], { again: 'We got a new door. It was never as good a sled.' }),
      topic('ice', 'Is the snow road safe?', ['Safe until the queen’s wolves are hungry. I run the supplies at noon, when they sleep. I sing, so they’ll know it’s only me.'], { when: held('frost') }),
      topic('slush', 'Can you still sled in the thaw?', ['For now. I’m fitting wheels to one. Don’t tell Edda, I used her knitting stool.'], { when: freed('frost') }),
      topic('rift', 'Would you take a sled into the portal?', ['I’ve measured it. Well, I’ve asked a man who’d seen it. It’s wide enough. It’s the landing I can’t plan for.'], { ...news('open'), again: 'I’ve added a brake. That’s how serious I am.' }),
      topic('been', 'I’ve been. There were slopes.', ['There were WHAT? How steep? What was the snow like? Was there snow?', 'I need to sit down. I need to wax something.'], { ...news('been'), again: 'Tell me about the slopes again. Slowly.' }),
    ] },

    // ---------------------------------------------------------------- Switchback: a village on a bend, being measured
    'village:switchback:giver': { back: 'Stop there. Don’t move. All right, now you can move.', still: 'While you’re standing there, are you a meter seventy?', bye: 'Keep left on the bend. If you hear three knocks, keep further left.', brief: 'Very efficient. I’ll note that down.', topics: [
      topic('survey', 'What are you measuring?', ['The bend. The city wants a straight road, but the hill wants a crooked one. I’m finding out which of them is more stubborn.'], { again: 'The hill’s ahead by two meters.' }),
      topic('cord', 'Why is the cord purple?', ['Because the drivers kept tying their tarps down with the white one. Nobody will steal purple. It looks as if it belongs to a wizard.'], { after: 'survey' }),
      topic('bend', 'Is the bend really that bad?', ['Eleven carts last year. No one hurt, but there’s a family of ducks living in a crate of teapots.', 'You can’t see round it, so the drivers knock three times on the side of the cart. It’s not on any map. It ought to be.'], { again: 'Still eleven. I’ve got my fingers crossed and a flag ready.' }),
      topic('gorran', 'Do the bandits come this far?', ['They tried. Then they met the bend. I found a very cross man with a red scarf in the duck crate.', 'Gorran’s people take the flat roads now, down by Willowmere.'], { when: held('outskirts') }),
      topic('traffic', 'Is the road busier now?', ['Twice the carts since Gorran went. Which means twice the knocking. I sleep with a pillow on each side of my head.'], { when: freed('outskirts') }),
      topic('rift', 'Have you surveyed the portal?', ['I went to Willowmere with my longest tape. It has a width and a height. It has no depth. I wrote “no depth” on an official form.', 'I’ve not been right since.'], { ...news('open'), again: 'The office sent the form back. They want a number.' }),
      topic('been', 'I can tell you how deep it is.', ['Can you? Go on. One step? ONE STEP?', 'One step deep, and a world long. They’ll never fit that in the box.'], { ...news('been'), again: 'I wrote “one step”. They’ve promoted me. I think it’s to keep me away from the forms.' }),
    ] },
    'int:0:house0:village:switchbackres': { back: 'Come in, come in. Watch the stakes, they’re behind the door.', still: 'I’ve got time. I’ve got nothing but time and stakes.', bye: 'Take the gentle curve. You’ll get there, and your knees will thank you.', brief: 'In a hurry? That’s how the ducks got their teapots.', topics: [
      topic('stakes', 'Did you use to be a surveyor?', ['I carried for one. Forty years of other people’s stakes. I know this hill better with my shoulders than Tali does with their tape.'], { again: 'My left shoulder says rain.' }),
      topic('mistake', 'Has Tali got the new line right?', ['Nearly. There’s a spring under the third stake. I’ve mentioned it. I’ll mention it again when they’re standing in it.'], { after: 'stakes' }),
      topic('village', 'Why build a village on a bend?', ['Nobody did. A cart broke here, and the driver put a kettle on. Then another cart broke.', 'My house is mostly the second cart.'], { again: 'The door’s from the third cart. That one was carrying doors.' }),
      topic('ducks', 'Is it true about the ducks?', ['Quite true. They were hatched in a teapot. They won’t go near a pond.'], { after: 'village' }),
      topic('rift', 'What do you think of the portal?', ['It’s a road, isn’t it? With a bad bend in the middle, where you can’t see what’s coming.', 'Somebody should knock three times.'], { ...news('open'), again: 'Did anyone knock? You should always knock.' }),
      topic('been', 'I went through. I didn’t knock.', ['You’re young. Next time, three times, on the side. It’s only manners.', 'And did anything come the other way? No? There. You were lucky.'], { ...news('been'), again: 'Three knocks. Promise an old carrier.' }),
    ] },
    'int:0:house1:village:switchbackres': { back: 'Shh. Listen. That’s Berta with the onions. She’s late.', still: 'Quiet a moment... No, only the wind. Go on.', bye: 'If the cups rattle, wait on the step until it’s passed.', brief: 'Light feet. I’d not have known you were here.', topics: [
      topic('listen', 'You know the carts by their sound?', ['By which cup shakes. Blue cup, onions. Tall cup, timber. If the teapot goes, it’s the brewer, and he’s had some.'], { again: 'The tall cup’s been busy today.' }),
      topic('all', 'Has every cup ever shaken at once?', ['Once. That was no cart. That was something very big, a long way north, putting its foot down.', 'I’ve moved the good plates since.'], { after: 'listen' }),
      topic('quiet', 'Don’t you want somewhere quieter?', ['I tried it. I went to my sister’s for a week. Not one rattle. I couldn’t tell what time it was. I couldn’t tell if anyone was all right.'], { again: 'My sister visited here. She lasted a night.' }),
      topic('thieves', 'Do you hear the bandits?', ['Four horses, and one of them limps. They haven’t come up since the ducks. I leave a cup out for them all the same. The cracked one.'], { when: held('outskirts') }),
      topic('safe', 'Does it sound different now?', ['There’s singing in it. When the drivers were frightened, they never sang. I’d not noticed until it came back.'], { when: freed('outskirts') }),
      topic('rift', 'Can you hear the portal from here?', ['I can. One glass, the thin one. It’s been humming since the day it opened, and it’s never hummed before.', 'It’s not a frightening note. It’s a sort of question.'], { ...news('open'), again: 'Still humming. I’ve put a flower in the glass. It seemed to like that.' }),
      topic('been', 'I went through the portal.', ['I know. The glass stopped. I sat here holding it until it started again.', 'So that was you, coming home. I’m glad.'], { ...news('been'), again: 'I’ll listen for you. It’s no trouble.' }),
    ] },

    // ---------------------------------------------------------------- Lantern End: the last lights on the road to Gloamhaven
    'village:lantern-end:giver': { back: 'Ah, you found your way. That means one of them’s working.', still: 'Walk with me, if you like. There are eleven more to do.', bye: 'Count them as you go. When you reach the low one, you’re nearly home.', brief: 'Straight past the light and on? Well, that’s what it’s for.', topics: [
      topic('lamps', 'Do you light every lamp yourself?', ['Every evening, from the bend to the gate. Thirty-one lamps. It takes an hour, or two if people are friendly.'], { again: 'Thirty-one. I checked. I always check.' }),
      topic('low', 'Why is the last one so low?', ['There was a girl who used to help me, and she couldn’t reach the others. So I hung one where she could.', 'She’s grown now. She has a lamp round of her own, in the city. I’ve never moved it up.'], { after: 'lamps', again: 'Children still light it. I pretend I’ve run out of matches.' }),
      topic('mourners', 'Who walks this road at night?', ['People coming back from Gloamhaven, mostly. They go down with flowers and come home with empty hands.', 'It’s hard to see properly after that. So I keep it bright.'], { again: 'Four tonight. I walked the last one to the door.' }),
      topic('mist', 'Is the mist getting closer?', ['It is. It comes from Gloamhaven, and it doesn’t blow about like mist should. It leans on the lamps.', 'So I trim the wicks a bit higher, and I lean back.'], { when: held('abyss') }),
      topic('clear', 'Is the road clearer now?', ['I can see all the way to the bell tower. I’d been lighting a road for twenty years, and I’d never seen where it went.'], { when: freed('abyss') }),
      topic('rift', 'Is the portal brighter than your lamps?', ['Much brighter. I went to look, and I’ll tell you what’s wrong with it. It doesn’t show you anything. It only shows you itself.', 'A proper light is about the road.'], { ...news('open'), again: 'Still bright. Still no use for reading by.' }),
      topic('been', 'I followed the light through it.', ['And you came home again, and you came up this road to do it. I saw you. You were counting.', 'Thirty-one, wasn’t it? Good.'], { ...news('been'), again: 'I leave the low one till last on the nights you’re out.' }),
    ] },
    'int:0:house0:village:lantern-endres': { back: 'You’re late! No, you’re not. I just like saying it to somebody.', still: 'Go on, sit. I’m not going anywhere. I’ve been out all day.', bye: 'Count the lamps. It’s silly, and it works.', brief: 'Early night? Sensible. I’ve never tried it.', topics: [
      topic('late', 'Where do you go so late?', ['The Willowmere inn. I play the fiddle there. Badly until nine, and then everybody agrees I’ve improved.'], { again: 'Two shows tonight. The second one’s for the washing-up.' }),
      topic('song', 'Is there a song about the lamps?', ['There is now! It’s got thirty-one verses. Nobody’s let me finish it.', 'Ossa cried at verse four. Then he asked me to stop.'], { after: 'late', again: 'I’ve cut it to thirty. The one about the drain had to go.' }),
      topic('ossa', 'Is Ossa all right on his own?', ['He’s got thirty-one lamps and everyone who’s ever walked under them. He’s less alone than anybody I know.', 'I bring him soup anyway.'], { again: 'He says the soup’s too thin. Then he brings back the pot, empty.' }),
      topic('afraid', 'Aren’t you afraid of the dark road?', ['Terrified. That’s why I play while I walk. Either the ghosts like it and leave me alone, or they don’t like it and leave me alone.']),
      topic('rift', 'Have you seen the portal at night?', ['Every night, on my way to work! It hums in D. I’ve started tuning to it.', 'If it ever goes flat, I’m going to run.'], { ...news('open'), again: 'Still D. I check every evening.' }),
      topic('been', 'I’ve been to the other side.', ['Do they have music? Don’t just say yes. Hum it.', 'Oh, that’s good. That’s very good. That’s mine now.'], { ...news('been'), again: 'I played your tune at the inn. I said it was about a boat.' }),
    ] },
    'int:0:house1:village:lantern-endres': { back: 'Don’t breathe in too deep. Fresh batch.', still: 'Stir that for me, would you? Slowly. Always the same way.', bye: 'If you smell pine in the fog, walk toward it.', brief: 'It’s the smell, isn’t it? People do leave.', topics: [
      topic('oil', 'What are you making?', ['Lamp oil. Seed oil, a spoon of salt, and pine resin, so that it clings in the wet. It took my family three generations and two sheds.'], { again: 'Same recipe. The shed’s still standing. I consider that a good year.' }),
      topic('shed', 'What happened to the sheds?', ['Too much resin. You could see it from Willowmere. My uncle said it was the finest lamp he’d ever made.'], { after: 'oil' }),
      topic('smell', 'Can you really smell it in fog?', ['A mile off, if the wind’s kind. Fog eats light, but it carries a smell for you like a good dog.', 'When you can’t see the lamp, you can still walk to it.'], { again: 'Try it tonight. Close your eyes at the bend. Then open them, please. There’s a ditch.' }),
      topic('flowers', 'Do you ever go to Gloamhaven?', ['Each month, with a bottle for the bellringer’s lamps. They never ask the price, and I never say it.'], { from: { smell: 'I learned that on the Gloamhaven road.' } }),
      topic('rift', 'What does the portal smell like?', ['You’re the first to ask! Everyone tells me what it looks like. It smells of hot pennies, and after that, very faintly, of somebody’s dinner.'], { ...news('open'), again: 'Dinner was fish yesterday. I’m sure of it.' }),
      topic('been', 'I went through. You were right.', ['About the dinner? I knew it! I KNEW it was a kitchen!', 'You go to the edge of the world, and somebody’s got the onions on. That’s the nicest thing I’ve heard all year.'], { ...news('been'), again: 'I told Ari it was onions. He owes me a tune.' }),
    ] },

    // ---------------------------------------------------------------- Skyrest: where the couriers stop to breathe
    'village:skyrest:giver': { back: 'The third chime told me you were coming. It’s never wrong about boots.', still: 'Rest a while longer. The road doesn’t charge for it.', bye: 'Go when the big chime stops. That’s the lull. It lasts about a hundred steps.', brief: 'You didn’t even sit down! They’ll think I’m a bad host.', topics: [
      topic('chimes', 'What do the chimes say?', ['The small ones say wind. The middle ones say which way. The big one says “get inside”.', 'Couriers learn them before they learn the road.'], { again: 'Just now? East wind, one goat, and somebody’s kettle.' }),
      topic('missing', 'One of them is missing, isn’t it?', ['You’ve good eyes. It’s the sixth. A courier took it the night the towers went dark, to ring from the city roof, so that people could find the way out.', 'She never brought it back. I hope she still has it.'], { after: 'chimes' }),
      topic('name', 'Why is it called Skyrest?', ['Because the sky rests here. The clouds come up against the ridge, find it’s a long way over, and sit down.', 'We do the same. That’s the whole history of the place.'], { again: 'The clouds are sitting on the shop today. Mara’s sweeping round them.' }),
      topic('null', 'Do couriers still go to Neon Harbor?', ['Fewer. Director Null’s machines read every letter first. So now the letters say nothing, and the couriers remember the rest.', 'I’ve met one who carried forty pages in her head. She was very careful on the steps.'], { when: held('storm') }),
      topic('letters', 'Are the letters getting through now?', ['By the sackful. Forty years of people saying what they meant to say. I’ve had two myself.', 'I’ve read one of them. I’m saving the other.'], { when: freed('storm'), again: 'I still haven’t opened it. It’s nice to have one waiting.' }),
      topic('rift', 'Did the chimes hear the portal open?', ['All of them, at once, and there was no wind. I stood here with my hand on the big one until it quieted.', 'I think it was only saying hello. Things that size don’t know how loud they are.'], { ...news('open'), again: 'They ring a little at noon now. I’ve started saying hello back.' }),
      topic('been', 'I went through the portal.', ['Then you’re a courier. You went somewhere, and you brought back word. That’s all it is.', 'Sit there, on that side. That’s the couriers’ side.'], { ...news('been'), again: 'Any letters for the other world? I’ve had someone ask. I said I knew a person.' }),
    ] },
    'int:3:house0:village:skyrestres': { back: 'Come in before the wind does!', still: 'Tied down? Good. Then we can talk.', bye: 'Double knot. And then another, for the ridge.', brief: 'Gone like a hat.', topics: [
      topic('cord', 'What do you use the cord for?', ['Everything. Parcels, roofs, hats, one goat. If it isn’t tied down in Skyrest, it belongs to the next village.'], { again: 'We lost a chair on Tuesday. It was a good chair.' }),
      topic('goat', 'One goat?', ['Marigold. She’s the size of a loaf. We tie her to the big goat, and we’ve told the big goat not to jump.'], { after: 'cord', again: 'Marigold’s well. She’s gained a pound. She’s nearly wind-proof.' }),
      topic('job', 'Are you a courier?', ['I was. Now I check the knots of everyone who still is. I had one bad knot, one time, and I watched a wedding dress go over the ridge.', 'It looked very happy. I retired that evening.'], { again: 'No dresses lost this month. I count them in my sleep.' }),
      topic('chimney', 'Why is there no smoke from your chimney?', ['It’s a cold hearth. Always has been. You get used to it. I wear two shirts and I don’t ask it questions.']),
      topic('rift', 'What have you heard about the portal?', ['That it doesn’t pull! A hole in the world, and not so much as a breeze! Do you know what I’d give for a door like that?'], { ...news('open'), again: 'Not a breeze. I think about it at night, when the shutters go.' }),
      topic('been', 'I went through. Nothing blew away.', ['Nothing? Not even a hat? Then whoever made it has lived somewhere windy. They thought about it.', 'I’d like to shake their hand. Firmly. With a line on.'], { ...news('been'), again: 'I’ve tied a cord on for you, there, by the door. For luck.' }),
    ] },
    'int:3:house1:village:skyrestres': { back: 'Listen! There it goes. That one’s mine.', still: 'You’re a good listener. It’s mostly standing still.', bye: 'If you hear a cracked bell on the road, that’s my door. You’ll be welcome.', brief: 'I’ll ring you out.', topics: [
      topic('chime', 'Is that your cracked chime?', ['It came off the old milepost. It split in a winter storm, and Rei was going to melt it down. I asked for it.', 'It has two notes now. The one it was made for, and the one that happened to it.'], { again: 'It’s in a good mood today. Hear that?' }),
      topic('mend', 'Could it be mended?', ['It could. I had a smith up here with his hammer out. And then the wind blew, and he put his hammer away and sat down.'], { after: 'chime' }),
      topic('sweep', 'What do you do up here all day?', ['I sweep clouds out of the shop. People laugh. Then they see the floor.', 'You have to go gently. If you hurry a cloud, it rains on the flour.'], { again: 'Two small ones this morning. I let them out at the back.' }),
      topic('night', 'Can you see Neon Harbor at night?', ['Like a spilled jewel box. When I was small, I thought that was where they kept the stars in the daytime.'], { again: 'It’s always there. It looks better from here than from inside, the couriers say.' }),
      topic('rift', 'Can you see the portal from the ridge?', ['On a clear night. A little purple spark, right down in the south. The clouds go round it. They’ve never done that for anything.'], { ...news('open'), again: 'I looked last night. The clouds were queuing.' }),
      topic('been', 'I’ve been inside that purple spark.', ['So when I was looking at it, I was looking at you? I waved! I wave at most things, but still.'], { ...news('been'), again: 'I’ll wave tonight as well. Just in case it’s you.' }),
    ] },
  });

  // Read or looked at outside: `<village>:<id>`, placed by js/town_layouts.js.
  Object.assign(TL.examine, {
    'copperwell:copperwell': ['Copper plates run all the way round it, polished until they’re warm to look at. The bucket hangs low enough for a child.', 'A notch is cut in the beam for every dry year. There are a great many notches.'],
    'copperwell:pots': ['Mina’s jars, drying in rows. Each lid is a finger too wide.', 'Someone has drawn a small smiling camel on the one at the back.'],
    'copperwell:board': ['WATER: one skin each, two for camels. PIE: under discussion.', 'A second hand has written “hot” beside “pie”.'],
    'pinewatch:fire': ['The watch fire. The ash underneath it is older than most of the village.', 'There’s a mug keeping warm on the stones, and nobody’s sitting there.'],
    'pinewatch:mittens': ['A post covered in single red mittens. All of them are right hands.', 'In the wind, they wave.'],
    'pinewatch:board': ['TONIGHT’S WATCH: Soren. TOMORROW: Soren. Under it, in three different hands: “Me”, “Me too”, “I can’t sleep anyway”.'],
    'switchback:marker': ['Three stones stacked for the three knocks. Every driver touches the top one on the way past, and it’s worn as smooth as a spoon.', 'A purple cord runs from it, round the bend and out of sight.'],
    'switchback:ducks': ['A smashed crate, full of teapots and straw. A duck looks out of the largest one.', 'It has clearly been told about you.'],
    'switchback:board': ['DAYS SINCE LAST CART: the number has been crossed out and rewritten so often that there’s now a small slate nailed over it. It says 9.'],
    'lantern-end:lowlamp': ['The low lamp. The bracket is at the height of a child’s shoulder.', 'Initials are scratched into the post, dozens of them, all about this far off the ground.'],
    'lantern-end:oil': ['Bess’s barrels. They smell of pine and, a little, of danger.', 'NO MATCHES is painted on the lid. Under it: “This means you, Ari.”'],
    'lantern-end:board': ['LAMPS LIT LAST NIGHT: 31. WALKED HOME: 4.', 'It says the same kind of thing for every night, down to the bottom of the page.'],
    'skyrest:chimes': ['Five brass chimes on a frame, and a hook for a sixth. The hook is polished too.', 'The big one stirs, thinks about it, and settles.'],
    'skyrest:parcels': ['Parcels for the high road, every one tied down with three knots.', 'One is addressed to “Whoever finds my chair”.'],
    'skyrest:board': ['WIND TODAY: some. WIND TOMORROW: more. LOST: one chair, one hat, one wedding dress (happy).'],
  });
})(typeof window !== 'undefined' ? window : globalThis);
