/* Conversations with the people of Willowmere, Sunscar, Rimehold and Neon Harbor: what they can be asked, what follows from it, and what they remember.
 * Pure data and small lookups (runs in Node); js/game.js townChat puts them on screen, choice by choice, until the player leaves.
 *
 * person: { back: lines on a later visit, still: line when spoken to again at once, bye, brief: goodbye when nothing was asked, topics }
 * topic(id, ask, lines, more): ask = what the player says. more:
 *   when   conditions as in js/town_life.js `holds`, plus rift: 'before' | 'open' | 'been' (no portal yet, portal open, a universe visited)
 *   after  only offered as a follow-up, straight after that topic
 *   from   { topic id: line } said first when the talk comes from that topic
 *   again  the answer when it was already asked (without it, the lines are told again)
 *   news   said unasked, once, as soon as its condition holds: how people bring up the portal themselves
 * Memory is state.ws.keys['talk:<npc>'] (met) and ['talk:<npc>:<topic>'].
 * Godot: export `people` as a Resource; open/choices/ask/leave become methods on a TownTalk autoload. */
(function (root) {
  'use strict';
  const topic = (id, ask, lines, more = {}) => ({ id, ask, lines: [].concat(lines), ...more });
  const before = { rift: 'before' }, open = { rift: 'open' }, been = { rift: 'been' }, free = { cleared: 'outskirts' }, held = { held: 'outskirts' };
  const burning = { held: 'ember' }, dark = { cleared: 'ember' }; // Sunscar, before and after Ignis
  const winter = { held: 'frost' }, thaw = { cleared: 'frost' }; // Rimehold, before and after Glaciera
  const wired = { held: 'storm' }, unplugged = { cleared: 'storm' }; // Neon Harbor, before and after Director Null
  const grieving = { held: 'abyss' }, atRest = { cleared: 'abyss' }; // Gloamhaven, before and after Morrigan
  const news = when => ({ when, news: true });

  const people = {
    t0n0: { back: 'There you are. Pull up a fence post.', still: 'Still here? Good. The turnips don’t answer back.', bye: 'Go steady. If you see my gate open, shut it.', brief: 'Busy, are you? So’s the soil.', topics: [
      topic('garden', 'How’s the garden?', ['Turnips up front, cabbages behind, and one scarecrow who does less work than I do.', 'I put the fence where the hedge gave up. It keeps out hens and nothing else.'], { again: 'Same turnips as before. A bit bigger, if you squint.' }),
      topic('hens', 'The hens get in anyway?', ['Every morning. Pip lets them out to say hello, then forgets which side they came from.'], { after: 'garden', again: 'They’re in there now. I’ve stopped looking.' }),
      topic('recipe', 'What do you do with all those turnips?', ['Soup. Then more soup. Lettie next door mends my shirts for a sack a month, and I think she’s started hiding them.'], { after: 'garden' }),
      topic('road', 'What’s the road like?', ['Bad. Gorran’s lot camp past the boar den, and they take one sack in five.', 'They used to say please. That’s how I knew it would get worse.'], { when: held, from: { garden: 'Growing them is the easy half. Selling them needs a road.' }, again: 'No better since you asked. Past the boar den, that’s where they sit.' }),
      topic('gorran', 'Tell me about Gorran.', ['He drove a cart himself once. He knows which wheel squeaks and which driver is frightened.', 'Don’t let him set the pace. He likes a fight where only he gets to swing.'], { after: 'road', when: held }),
      topic('market', 'Is the cart running again?', ['Before breakfast, every day. I came home with an empty cart and full pockets and didn’t know what to do with either.'], { when: free, from: { garden: 'And now I can actually sell them.' } }),
      topic('rift', 'What do you make of the portal?', ['It hums. My hens have moved to the far side of the garden and I can’t blame them.', 'My father told me never to buy land next to a pub. He never mentioned this.'], { ...news(open), again: 'Still humming. The hens have voted to stay where they are.' }),
      topic('riftcrop', 'Has it done anything to the crops?', ['The row nearest the main street came up blue. Tasted fine. I’ve not told anybody but you.'], { after: 'rift', when: open }),
      topic('been', 'I went through the portal.', ['You’ve got foreign dirt on your boots. Don’t wipe it. Let me see.', 'Hm. Good drainage. Somebody over there could grow something, if they were let.'], { ...news(been), again: 'Bring me a pinch of soil next time. A pinch! Not a quest.' }),
    ] },
    t0n1: { back: 'Sit down, dear. I kept your half of the bench.', still: 'Yes, dear? You had another question in you. I could see it.', bye: 'Off you go. Walk like you mean to come back.', brief: 'Just passing? The bench doesn’t mind.', topics: [
      topic('well', 'What can you hear from here?', ['Everybody. The Hobb bucket has a dent in it. The inn’s goes down fast and comes up slow.', 'There’s one rope I don’t know yet. I expect it’ll be yours.'], { again: 'The same buckets, dear. That’s the pleasure of it.' }),
      topic('willow', 'Is the willow very old?', ['Older than the well. The mere it was named for dried up when my grandmother was small, but nobody told the tree.', 'Couples carve their names on the north side. I won’t say whose are under the moss.'], { again: 'Still old. We’re in a race, that tree and I.' }),
      topic('names', 'Whose names are under the moss?', ['One of them is Hobb’s. The other one is why he bakes for two.'], { after: 'willow' }),
      topic('hobb', 'Does Hobb ever talk about it?', ['Ask him about bread. If he tells you it’s resting, he means himself.'], { after: 'names' }),
      topic('advice', 'Any advice for a fight?', ['Stamina is everything. An Ultimate costs 80, so don’t spend it to feel big.', 'When you’ve nothing left, Focus. Nobody ever lost by breathing.'], { from: { well: 'You draw a fight like you draw a bucket. Slowly.' }, again: 'Breathe, dear. I’ll go on saying it until you do.' }),
      topic('sky', 'Is something wrong with the air down the main street?', ['You feel it too? The water in my cup makes rings when nobody’s walking.', 'Something is leaning on the other side of the day. It isn’t strong enough to come in. Or we’re not strong enough to open.'], { when: before }),
      topic('rift', 'You’ve been watching the portal.', ['I said the sky was tearing, and it was. But a tear lets things out, and this one has only let things in. You, for a start.', 'It sounds like a bucket going down a very deep well. I’m waiting to hear it touch water.'], { ...news(open), from: { well: 'Now, there’s one new sound since you came.' }, again: 'It hasn’t touched water yet, dear. I’m still listening.' }),
      topic('riftsafe', 'Should I go through?', ['You’ll go whatever I say. So go rested, and learn one thing from each world before you try to win it.', 'They’re whole worlds, dear, not cupboards. Wipe your feet.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been to the other side.', ['I know. You’re standing like someone who has seen a different moon.', 'Tell me one small thing about it. Not the fighting. What did it smell of?'], news(been)),
      topic('smell', 'Rain on warm stone.', ['Then it’s a real place, and there are people in it who shut their windows. Good. I was worried it was only a story.'], { after: 'been', when: been }),
      topic('smoke', 'Smoke. Everywhere.', ['Then somebody there needs a well, or a friend. You’d know which better than I would.'], { after: 'been', when: been }),
    ] },
    t0n2: { back: 'You came back! I’ve got news. Well, I’ve got parcels.', still: 'Did you forget something? I forget things ALL the time.', bye: 'Bye! If you find a knot I don’t know, bring it!', brief: 'Okay! I’m busy too. Really busy.', topics: [
      topic('knots', 'How do you sort by knots?', ['Everyone ties differently! Reed ties his like he’s angry at the box. Maren does a bow, even on nails.', 'There are eleven kinds. Twelve if you count Hobb, who just uses more string.'], { again: 'Eleven kinds! Do you want me to do them all? I can do them all.' }),
      topic('best', 'Which is your favorite?', ['There’s one with two loops that came from really far away. I don’t undo that one. I just look at it.'], { after: 'knots' }),
      topic('hens', 'Did you let the hens out?', ['They wanted to see the well! Farmer Bram says they’re not allowed opinions, but they’ve got loads.'], { again: 'It was ONE time. Today.' }),
      topic('dog', 'Whose dog is that?', ['Everybody’s. The inn feeds it, Holt pretends he doesn’t, and it sleeps at the Guild because of the rug.'], { from: { hens: 'The dog’s supposed to watch the hens. The dog likes the hens.' } }),
      topic('blitz', 'Know any tricks?', ['If you Blitz when you’re low on stamina you skip the heal, but your next turn starts FULL. Holt says it’s reckless. That’s how you know it’s good.'], { again: 'Blitz when you’re low! Then boom! Full!' }),
      topic('hum', 'What are you looking at over there?', ['The bottom of the main street. If you put your ear on the stones, they buzz! Maren says it’s bees.', 'It’s not bees. I asked the bees.'], { when: before }),
      topic('rift', 'You saw the portal first!', ['I SAW IT FIRST! The air went all glowy and I shouted and nobody could say I made it up!', 'Holt says I have to stay ten steps back. My steps, not his. We measured.'], { ...news(open), again: 'Ten steps! I’m at eleven! I’m being SO good.' }),
      topic('riftparcel', 'Would you deliver a parcel in there?', ['I’ve thought about it. How do you know which world? There isn’t a number on it.', 'I tied a string on a stone and rolled it in. The string came back with a DIFFERENT KNOT.'], { after: 'rift', when: open }),
      topic('knot', 'What kind of knot?', ['Two loops. Same as the parcel I never undid.'], { after: 'riftparcel', when: open }),
      topic('been', 'I went in!', ['You went IN? Did it tickle? Were there children? Did they have a post?', 'I’m going to be the first courier who goes there. You can carry the heavy ones.'], { ...news(been), again: 'Did you ask about the post? You have to ask about the post!' }),
    ] },
    t0n3: { back: 'You’re back. I’ll put a tick by that.', still: 'Something else? Go on. I’m on till sundown either way.', bye: 'Tell me which road, and I’ll look for you on it.', brief: 'Move along, then. Safe road.', topics: [
      topic('tally', 'What’s in the tally?', ['Names going out, a line through them coming home. It isn’t clever, but nobody has been forgotten since I started it.'], { again: 'The same as before. More lines through it, which is how I like it.' }),
      topic('lost', 'Has anyone not come home?', ['One page. I don’t turn past it quickly.', 'Tessa’s father is on it. She checks it when she thinks I’m on my rounds, so I leave the book open.'], { after: 'tally' }),
      topic('north', 'What’s on the north road?', ['Wild things in the tall grass, then the boar den, then Gorran’s camp. In that order, if you keep to the road.', 'Clear one before you go looking for the next. He counts on people arriving tired.'], { when: held, from: { tally: 'The north road is why the page is so full.' } }),
      topic('ready', 'How will I know I’m ready for Gorran?', ['When the boar is easy. Fill your stamina first, keep a potion back, and Block when he winds up.'], { after: 'north', when: held }),
      topic('west', 'What’s beyond Willowmere now?', ['Sunscar, west over the sand. Someone there was paying Gorran to keep this road shut.', 'Take water. And take somebody with you, if you’ve found somebody.'], { when: free }),
      topic('town', 'Anything I should know about town?', ['Inn’s the red roof. Guild’s blue. The purple one with the tower is the Arcana, for moves, and the Dojo’s at the far side for arms.', 'Follow the paving. Every path in Willowmere ends at a door.'], { again: 'Red for beds, blue for the Guild, purple for the Arcana. Follow the paving.' }),
      topic('rift', 'What are your orders about the portal?', ['There aren’t any. I wrote to ask, and they wrote back asking what a portal is.', 'So, my own orders. Nobody goes near it alone, nobody goes in untold, and Pip stays ten steps back.'], { ...news(open), from: { tally: 'I’ve had to rule a new column. OUT, HOME, and THROUGH.' }, again: 'Same orders. Tell me before you go through, and tell me when you’re back.' }),
      topic('riftguard', 'Has anything come out of it?', ['Wind. Once, a leaf from no tree I know. I’ve pressed it in the back of the book.', 'If something does come out, I’d sooner say good morning than draw first. But I’ll have a hand free.'], { after: 'rift', when: open }),
      topic('been', 'Cross me off. I’m back from the other side.', ['Gladly. That’s the first line I’ve ever put through a name in that column.', 'You came home from another world, and you still have mud from my road on your boots. That settles me, somehow.'], { ...news(been), again: 'You’re crossed off. Go again and I’ll write you in again. That’s what the page is for.' }),
    ] },
    t0n4: { back: 'Oh good, someone with hands. Hold this. No, never mind, I’ve got it.', still: 'Changed your mind? People do. That’s why I don’t put things away.', bye: 'Mind the crates on your way out!', brief: 'Just looking is free. Just looking is always free.', topics: [
      topic('stall', 'How’s the stall?', ['Thin. I’ve spread four things out so they look like nine.', 'There’s a gap on the shelf for the blue-cloth wagon. I dust it.'], { when: held, again: 'Still four things. I’ve moved them round, did you notice?' }),
      topic('stallfull', 'The stall looks full!', ['Isn’t it lovely? I had to say “sorry, no room” to a turnip.'], { when: free }),
      topic('wagon', 'What’s on the wagon?', ['You’ll laugh. Ribbon. Everyone orders flour and nails, and they need them. But nobody ever stood up straighter because of a nail.'], { after: 'stall', when: held }),
      topic('lights', 'Did you hang the bunting?', ['I did the flags, Lettie sewed them, and Pip did the knots, so they’re never coming down.', 'It was meant to be for one feast day. Then the road shut, and it felt wrong to take down the only cheerful thing.'], { again: 'It stays up. I’ve decided every day is close enough to a feast day.' }),
      topic('gold', 'Where should I spend my gold?', ['Potions first. Then one good move from the Arcana, or a named arm from the Dojo. Not both on the same day.', 'And keep back the price of a bed. The inn’s kind, but it isn’t that kind.'], { from: { stall: 'Not here, sadly. I’d only be selling you the same turnip twice.' } }),
      topic('rift', 'Is the portal good for business?', ['I sold out of lamp oil in an hour. Everybody wants to look at it, and nobody wants to look at it in the dark.', 'I’m calling it the Rift Market. Elwin says I can’t name a hole. Watch me.'], { ...news(open), again: 'The Rift Market’s still open! It’s this table. I’ve turned it round.' }),
      topic('riftbuy', 'What would you buy from another world?', ['Buttons. You can tell everything about a place from its buttons. Who has time, who has money, who has cold hands.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been shopping. In another universe.', ['You have NOT. What did they have? What did it COST? Did they do change?', 'Next time take a ribbon through and give it to somebody. Don’t sell it. I want to be first, not rich.'], news(been)),
    ] },
    t0gate: { back: 'Back at the gate, I see. It swings both ways.', still: 'Gate’s where you left it.', bye: 'Mind the latch. It bites.', brief: 'Through you go.', topics: [
      topic('gate', 'Is it quiet out here?', ['I oil the hinge so it only creaks for strangers. You’ve stopped creaking.'], { again: 'Quiet enough to hear the hinge. It isn’t creaking.' }),
      topic('outside', 'What’s just outside?', ['Road to the left and right, trees behind the houses, and grass that’s taller than it needs to be. Things live in it.', 'Stay on the path if you’re tired. Step off it if you want the practice.'], { from: { gate: 'Quiet on this side, anyway.' } }),
      topic('rift', 'So there’s a second gate now.', ['Thirty years I’ve kept this one, and they put another at the bottom of the main street without so much as a hinge.', 'No latch, no bell, no sign. I’m not jealous. I’m professionally concerned.'], { ...news(open), again: 'I’ve offered to paint it a sign. MIND THE UNIVERSE.' }),
      topic('been', 'I used the other gate.', ['And you came back in by it, so it works both ways. That’s all I ask of a gate.'], news(been)),
    ] },
    'willowmere:quartermaster': { back: 'You again. Good. You’re in the ledger under “reliable”, in pencil.', still: 'Stores haven’t changed in the last minute. I’d know.', bye: 'Sign out anything you’re carrying. That’s a joke. Mostly.', brief: 'Then don’t block the door.', topics: [
      topic('ledger', 'What’s in the ledger?', ['Every nail and every blanket. If it isn’t written down, it’s a rumor.', 'My predecessor kept it in his head. Then he retired, and so did half the blankets.'], { again: 'Nails and blankets. Two more blankets than last week. I’m looking into it.' }),
      topic('seal', 'What does Willowmere’s seal look like?', ['A willow with nine branches. The fakes have eight. Nobody who forges a thing ever loves it enough to count.'], { from: { ledger: 'Anything that matters gets the seal as well.' } }),
      topic('rift', 'Are you supplying the portal?', ['I’ve opened a page for it. RIFT, ONE. CONDITION: OPEN. OWNER: UNKNOWN.', 'I left a blanket by it overnight to see if it would be taken. It was folded in the morning. I fold them in three. This was in four.'], { ...news(open), again: 'Folded in four again. I’ve left a pencil out as well.' }),
      topic('riftpack', 'What should I pack for it?', ['Potions, something for poison, and one thing that has no use at all. You’ll want it on the third night.'], { after: 'rift', when: open }),
      topic('been', 'Reporting back from the other side.', ['Losses? None? Then I’ve nothing to write, and that’s the best page in the book.'], news(been)),
    ] },
    'willowmere:tracker': { back: 'Heard you coming. You’ve stopped dragging your left heel.', still: 'Your tracks go in a circle, you know that?', bye: 'Step where it’s dry.', brief: 'I’ll be here. Or I won’t, and you can practice finding me.', topics: [
      topic('tracks', 'What do my tracks say?', ['That you look up more than down. Fine for birds. Bad for mud.', 'And you stop at every crossing. You’re looking for somebody. So am I.'], { again: 'Same as last time. Bit deeper. You’re carrying more.' }),
      topic('father', 'Who are you looking for?', ['My dad. He was six steps behind me on the north trail, and then he wasn’t.', 'I still walk with a gap behind me. It’s a habit now. It’s about his size.'], { after: 'tracks', again: 'Still him. Thanks for asking twice. Most people only ask once.' }),
      topic('wilds', 'Any tips for the tall grass?', ['Go in with your stamina full. If the grass moves against the wind, it’s already seen you.'], { from: { father: 'Let’s talk about something with an answer.' } }),
      topic('rift', 'Can you track through the portal?', ['I tried. There are prints up to the edge, and then the ground stops having an opinion.', 'But here’s the thing. Some of those prints are facing out.'], { ...news(open), again: 'Still facing out. Small ones, light on the heel. I haven’t told Holt yet.' }),
      topic('riftdad', 'Do you think your dad went that way?', ['I think I’ve looked everywhere that has a north. So maybe.', 'If you see a big man who whistles through a split reed, tell him I waited at the bend.'], { after: 'rift', when: open }),
      topic('been', 'I left tracks on the other side.', ['Then there’s a trail there now, and it leads home. That’s more than there was yesterday.', 'You’d be amazed how much it matters, having one set of prints to follow.'], news(been)),
    ] },
    'willowmere:binder': { back: 'The lamp dipped a moment ago. I thought it might be you.', still: 'You’ve hardly left. They like that. They’re shy of doors closing.', bye: 'Go softly. Something small may follow you as far as the well.', brief: 'Silence is an answer too.', topics: [
      topic('lamp', 'Why light a lamp at dawn?', ['Because the night has just been brave for eight hours and nobody ever thanks it.', 'And because the little ones who missed the dark need somewhere to wait.'], { again: 'For the same reason as yesterday. That’s what makes it a promise.' }),
      topic('spirits', 'What are the spirits like?', ['Imagine a thought someone had once and didn’t finish. They’re kind, mostly. They’re only looking for the end of the sentence.'], { after: 'lamp' }),
      topic('restless', 'Are the spirits quiet?', ['No. They’ve all turned to face the foot of the main street, like flowers. There’s nothing there. I’ve looked.', 'I don’t think they’re afraid. I think they’re listening for a knock.'], { when: before }),
      topic('rift', 'What do the spirits say about the portal?', ['They’ve stopped facing it. They’ve started queuing for it.', 'It isn’t a wound, whatever people say. A wound closes. This is a doorway, and doorways only ask that you know why you’re crossing.'], { ...news(open), again: 'They’re still queuing. Very politely. One of them brought a leaf.' }),
      topic('riftwhy', 'What if I don’t know why?', ['Then look for the thing you’d be sorry to leave behind. You’re crossing for that, whichever way you walk.'], { after: 'rift', when: open }),
      topic('been', 'I crossed over.', ['Yes. There’s a second shadow at your heel, a very faint one. It isn’t harmful. Some part of that world was sorry to see you go.'], { ...news(been), again: 'The second shadow is still there. It has started copying your walk.' }),
    ] },
    'willowmere:broker': { back: 'Ah. My favorite sort of customer: one I haven’t worked out yet.', still: 'Second thoughts are free. Third thoughts, I charge for.', bye: 'Pleasure doing no business with you.', brief: 'No deal? That’s a kind of deal.', topics: [
      topic('trade', 'What do you actually sell?', ['Introductions. A man has rope, a woman has a boat, and neither knows it. I stand in between and look surprised.'], { again: 'Introductions, still. I haven’t got any of them in stock today.' }),
      topic('maren', 'Is Maren looking for you?', ['Always. She thinks I’m late with the ledgers. I’m early with the excuses, which nobody ever credits.'], { again: 'If she asks, you saw me counting. Holding a pen. Looking tired.' }),
      topic('rift', 'What’s the portal worth?', ['I tried to work it out. No customs, no toll, no owner. Do you know how much paper that saves? I felt faint.', 'Then I stood in front of it and forgot every number I had. First time that’s ever happened. I went home early.'], { ...news(open), again: 'I went back with a longer pencil. It didn’t help.' }),
      topic('rifttoll', 'You’re not going to charge for it?', ['I had a sign painted, yes. Then Old Wren looked at me. Not a word. Just looked.', 'It makes a very good shelf, that sign.'], { after: 'rift', when: open }),
      topic('been', 'I made some contacts over there.', ['Names? No, don’t tell me. Tell them about me. Say “a man who knows a man”. It works in every language.'], news(been)),
    ] },
    'int:0:house0res': { back: 'Come in, come in. Wipe your feet, or don’t. The floor’s only flour.', still: 'You’ve not even let the door cool.', bye: 'Pull it to behind you. The loaf doesn’t like a draft.', brief: 'Smelled the bread, did you? Everyone does.', topics: [
      topic('bread', 'What are you baking?', ['Two loaves. I only eat the one, but the recipe’s for two and I never had the heart to halve it.'], { again: 'Two loaves, same as ever. Take the heel. Go on.' }),
      topic('two', 'Who’s the other one for?', ['Her name was Ada. She carved ours on the willow with my good bread knife. I was furious for a week, and I’ve been grateful for forty years.'], { after: 'bread', again: 'Ada. Say it again if you like. It’s nice to hear it in someone else’s voice.' }),
      topic('house', 'It’s a fine house.', ['Built it myself. That’s why the stair creaks and the window sticks. A house with nothing wrong with it is just a box with opinions.'], { from: { two: 'She picked the shutters. I’d have gone with brown.' } }),
      topic('rift', 'Did you hear the portal open?', ['Hear it? It flattened a sponge.', 'I went to the door with a rolling pin. You do feel foolish, afterwards, waving a rolling pin at the sky. But I’d do it again.'], { ...news(open), again: 'It’s behaving itself now. Bread’s rising on the side that faces it, mind. Twice as high.' }),
      topic('been', 'I’ve been through it.', ['And you came back hungry, I’d say. Sit. Other worlds can wait for a crust.'], news(been)),
    ] },
    'int:0:house1res': { back: 'Let’s see those knees. Hm. You’ve been in the grass again.', still: 'Forgotten something? Check your pockets. No, your other pockets.', bye: 'Off you go. And lift your feet!', brief: 'In and out. Like a needle.', topics: [
      topic('mending', 'Whose coat is that?', ['Guard Holt’s. He leans on the same post every day and thinks I don’t know why it’s always the left elbow.'], { again: 'Still Holt’s. Other elbow now. He’s started leaning the other way to spare me.' }),
      topic('flags', 'Did you sew the flags outside?', ['From everybody’s leftovers. The red’s an old inn curtain. The blue’s off a cloak Reed swears was never his.', 'So when they flap, that’s the whole town out there, making a fuss.'], { from: { mending: 'Holt’s old lining is in the bunting too, if you look.' }, again: 'All leftovers. Bring me a scrap and I’ll put you up there with us.' }),
      topic('cat', 'Is that your cat outside?', ['She’s nobody’s. She has six names and answers to supper.'], {}),
      topic('rift', 'You’re the seamstress. Can it be sewn up?', ['I did look at it. The edges are clean. That’s not a rip, love. Somebody cut a buttonhole.', 'You don’t sew up a buttonhole. You wait and see what it’s meant to fasten.'], { ...news(open), again: 'Still a buttonhole. Beautiful work, too. I’d like to meet whoever cut it.' }),
      topic('been', 'What do you think of this tear? It’s from another world.', ['Give it here. Oh, now that’s a proper rip. Whatever did that had manners once.', 'There. I’ve used red thread, so you’ll always know which one it was.'], { ...news(been), again: 'The red thread’s holding. Of course it is.' }),
    ] },

    // ---- Sunscar
    t1n0: { back: 'Back again. Stand in the shade, it’s free. Everything else has a price.', still: 'Still buying, or still looking? Both are allowed.', bye: 'Fill your skins before you go. I’ll know if you didn’t.', brief: 'Time is water. Off you go.', topics: [
      topic('trade', 'What do you sell?', ['Shade, mostly. Cloth, dates, and the names of honest well-keepers.', 'Steel too, but only to people who already have water.'], { again: 'Same as before, a little dearer. It’s got hotter.' }),
      topic('water', 'Is water really worth that much?', ['I’ve seen a man swap a ring for a cup. I gave him the cup and the ring back. He still sends me dates.'], { after: 'trade' }),
      topic('camel', 'Is that your camel by the gate?', ['The one glaring at you? My lead animal. She has crossed that sand sixty times and never once been wrong.', 'She bites. It’s how she says you’re standing in the wrong place.'], { from: { trade: 'The best thing I own isn’t for sale.' }, again: 'She’s still there. She’s still right.' }),
      topic('wells', 'Can’t anybody count the wells?', ['I thought I could! Then every driver on the road told me I was wrong, and they can’t all be drunk.'], { from: { water: 'That’s why a number matters out here.' }, again: 'I count them in my sleep now. It isn’t restful.' }),
      topic('ignis', 'How do I fight in this heat?', ['Bring Water. The cultists can’t stand it. And don’t throw Fire at Ignis. You’d only be feeding him.'], { when: burning, from: { camel: 'Better than she does, I hope. She only kicks.' } }),
      topic('after', 'How’s trade without the temple fires?', ['Terrible. Nobody’s frightened, so nobody overpays. I’ve never been so happy to lose money.'], { when: dark }),
      topic('rift', 'Have you heard about the Willowmere Rift?', ['Heard? I’ve had three people try to sell me maps of it. One was a map of Rimehold with the lake colored in.', 'If you find a road through that doesn’t eat the wagon, come to me before you go to anyone.'], { ...news(open), again: 'I’ve bought no maps. I’m rather proud of that.' }),
      topic('riftgoods', 'What would you sell to another world?', ['Shade. Everybody’s got a sun. Well. I assume. Check that for me.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been through the Rift.', ['And? What do they use for money? No, don’t tell me. What do they run short of? That’s the real question.'], { ...news(been), again: 'Find out what they run short of. Then we’ll talk.' }),
      topic('short', 'People they can trust.', ['Ha! Then it’s the same trade as here. I’ll pack a wagon.'], { after: 'been', when: been }),
    ] },
    t1n1: { back: 'Mind the shelf. The last visitor took a glaze off with an elbow.', still: 'Yes? I’m listening. I’m also watching the kiln.', bye: 'Walk softly past the pots.', brief: 'Later, then. Clay is patient. I’m learning.', topics: [
      topic('glaze', 'How do you get that glaze?', ['The temple fires melt the dunes at night, and I sweep up the glass in the morning. Ground fine, it turns the blue of deep water.', 'It’s the only good thing Ignis ever made, and he doesn’t know he made it.'], { again: 'Swept, ground, painted, fired. And then I hold my breath.' }),
      topic('kiln', 'Is the kiln always this hot?', ['Always. The trick isn’t making it hot. Anyone can make a thing hot. The trick is letting it cool as slowly as it likes.'], { again: 'As hot as it was. Please don’t touch the door.' }),
      topic('crack', 'What if it cools too fast?', ['Then it cracks, and you learn something. I have a whole wall of things I’ve learned.'], { after: 'kiln' }),
      topic('study', 'You’re a scholar who makes pots?', ['A pot is a book that holds soup. This one says who dug the clay, how hot the fire was, and whether the potter was in a temper.'], { from: { glaze: 'It’s the same work, really.' } }),
      topic('ignis', 'What do you know about Ignis?', ['Fire feeds him. I’ve seen the scorch marks: they run toward the throne, not away from it.', 'So put your fires out before you go in. All of them, tempers included.'], { when: burning, from: { glaze: 'More than I’d like. I sweep up after him.' } }),
      topic('after', 'What will you do without the temple’s glass?', ['Run out. I have two jars of the powder left. I’ve decided I like knowing which pot will be the last.'], { when: dark }),
      topic('rift', 'What do you think the Willowmere Rift is?', ['I asked a driver to bring me a stone from beside it. It rang like a fired pot. Something heated that ground very quickly and then took the heat away.', 'And it didn’t crack. I’ve been awake for two nights about that.'], { ...news(open), again: 'It didn’t crack. I don’t have anything better than that yet.' }),
      topic('riftmade', 'You think somebody made it?', ['I think somebody was careful. Accidents are never that round.'], { after: 'rift', when: open }),
      topic('been', 'I’ve walked on another world.', ['What was the ground like? Red? Grey? Did it hold a footprint? You can’t have not looked down.'], { ...news(been), again: 'Next time, look down. Please.' }),
      topic('ground', 'It held a footprint.', ['Clay, then. Oh, good. Wherever there’s clay, somebody has made a cup for somebody.'], { after: 'been', when: been }),
    ] },
    t1n2: { back: 'You’re upright and you’re not sunburned. That’s a good report.', still: 'Something you forgot to tell me?', bye: 'Drink before you’re thirsty. That’s an order.', brief: 'Keep to the shade.', topics: [
      topic('post', 'Do you ever leave the gate?', ['Twice a day, to walk the wells. If a gate guard doesn’t know how much water there is, she’s only guarding a door.'], { again: 'Twice a day, still. My boots know the way without me.' }),
      topic('wells', 'How low are the wells?', ['A hand a week while the temple burns. I tie a knot in the rope where the water was. There are a lot of knots.'], { after: 'post', when: burning }),
      topic('wellsnow', 'Are the wells filling up again?', ['Two knots’ worth, and rising. I untie one each time. It’s the best part of my day and I’ll deny I said so.'], { after: 'post', when: dark }),
      topic('road', 'How should I cross the sand?', ['Early, or late. Wrap your neck. And if the rock turns pale, turn round, because there’s no water past it.'], { from: { wells: 'With more water than you think you need.' }, again: 'Early or late. Never noon. Noon is for lizards.' }),
      topic('temple', 'What’s between here and the temple?', ['Scorpions, then vipers, then people who should know better. They get worse in that order.', 'Rest at the inn first. He’s been burning for years. He’ll still be burning after breakfast.'], { when: burning, from: { road: 'If you’re asking for the reason I think you are, listen.' } }),
      topic('stars', 'What do you watch for, now it’s dark out there?', ['Carts. Lamps. My own people coming off shift. I hadn’t noticed how long I’d been looking at only one thing.'], { when: dark }),
      topic('rift', 'Is the Rift a worry for you?', ['It’s at Willowmere, and Holt has it. If anything comes out that he can’t handle, it’ll have to cross my desert, and good luck to it.', 'He wrote to me about it. Four pages. The man never writes more than a line.'], { ...news(open), again: 'No word from Holt today. From Holt, that’s good news.' }),
      topic('riftholt', 'What did Holt write?', ['Mostly about who has gone in, and at what hour. Your name was in it. He’d underlined it.'], { after: 'rift', when: open }),
      topic('been', 'I came back from the other side.', ['Then write to Holt, or go and stand where he can see you. Some of us sleep better for a line through a name.'], { ...news(been), again: 'Have you shown Holt your face yet? Go on, then.' }),
    ] },
    t1n3: { back: 'Ah, the clever feet. They’ve brought you round again.', still: 'You haven’t gone. Good. Neither has the shade.', bye: 'Go well. Pick a stone and walk to it. Then pick another.', brief: 'In a hurry? The sand isn’t.', topics: [
      topic('dunes', 'Do the dunes really move?', ['Every night. I’ve gone to bed behind one and woken up on top of it.', 'You don’t have to worry about them. You only have to not believe them when they look like yesterday.'], { again: 'They moved again last night. I waved.' }),
      topic('stone', 'So how do you find your way?', ['By things that can’t walk. Stones. Stars. The smell of the inn.'], { after: 'dunes' }),
      topic('forty', 'How long did you walk that road?', ['Forty years, with camels, and one summer with a goat who thought he was one. He was better at it than I was.'], { from: { stone: 'Long enough to stop looking at my feet.' }, again: 'Forty years. It’s not got any shorter since you asked.' }),
      topic('goat', 'What happened to the goat?', ['Retired. Opened an inn. No, no. He slept under a cart in Rimehold one night and wouldn’t come home. He liked the snow.'], { after: 'forty' }),
      topic('earth', 'Teach me something about fighting.', ['Fight like a dune. Earth moves go straight through a parry and leave you with a shield. You needn’t be quick if you can’t be shifted.'], { from: { dunes: 'You already know it, then.' }, again: 'Be a dune. I can’t put it shorter.' }),
      topic('after', 'Where are the dunes going now?', ['Nowhere. They’ve sat down. After forty years I could draw a map of this place, and it’d be true for a week.'], { when: dark }),
      topic('rift', 'They’ve found a door to other worlds.', ['Found? The old drivers always said there was one road too many out there. You’d count the tracks at dusk, and one set only went one way.', 'I thought it was a story to make boys behave. It never worked on me.'], { ...news(open), again: 'One road too many. I should’ve counted roads and not wells.' }),
      topic('riftgo', 'Would you go through?', ['At my age? Tomorrow, if somebody carried the chair.'], { after: 'rift', when: open }),
      topic('been', 'I walked one of those roads.', ['Then you’ve walked further than I have, and you did it in an afternoon. I’ll be annoyed about that until supper.', 'Did you pick a stone to walk to?'], { ...news(been), again: 'I’ve stopped being annoyed. Mostly.' }),
      topic('yes', 'I did. It was still there when I came back.', ['Then you’ll be all right. That’s the whole of what I know, and now you know it too.'], { after: 'been', when: been }),
    ] },
    t1n4: { back: 'You’re back! Don’t lean on that, it’s wet. That’s the point of it.', still: 'What else, what else? I’ve got both hands free for once.', bye: 'Bye! Walk on the shady side!', brief: 'Okay! Come back when it’s cooler!', topics: [
      topic('cloth', 'Why do you hang wet cloth?', ['The wind goes through it hot and comes out cold! It’s not magic. I checked. I asked Ilya and got a very long answer.'], { again: 'Hot wind in, cold wind out. I still think it’s a bit magic.' }),
      topic('tower', 'What’s the tower on the inn for?', ['It catches wind! The slots are up high, where the breeze is, and it falls all the way down into the bedrooms.', 'If you sleep in the end room you can hear it breathing.'], { from: { cloth: 'That’s the other half of the trick!' }, again: 'It catches wind. It’s caught loads today.' }),
      topic('roof', 'Do people really live on the roofs?', ['At night, everybody does! You can talk to the whole street lying down. Yusra tells stories, and Bashir falls asleep before the end and then argues about it.'], { after: 'tower' }),
      topic('rest', 'Is it worth staying the night?', ['The coolest beds in the desert! And it’s the only inn in the desert, so nobody can say we’re wrong.'], { from: { roof: 'You should! Then you’d hear one of the stories.' } }),
      topic('after', 'Is there less to do, now it’s cooler?', ['Loads less! I learned to juggle. I learned to juggle two things. That’s just throwing, isn’t it.'], { when: dark }),
      topic('hot', 'Which is the hottest day you remember?', ['The day the temple bell melted. It went dong, and then it went dunnnng, and then it didn’t go.'], { when: burning }),
      topic('rift', 'Did you hear about the Rift?', ['A driver told me! He said the air there goes all wobbly. Like over a hot road, but COLD. That’s backwards! Nobody can do that!', 'I want to hang a cloth on it.'], { ...news(open), again: 'One cloth. Just to see. I’d ask first.' }),
      topic('riftcloth', 'What would happen to the cloth?', ['Either it’d dry, or it’d get wetter, or it’d come out in a different color. I’ve got a cloth ready for each.'], { after: 'rift', when: open }),
      topic('been', 'I went through it!', ['What was the wind like? Everybody asks what you saw. Nobody ever asks about the wind!'], { ...news(been), again: 'I told everybody about your wind. They said “is that all?” They don’t understand.' }),
      topic('wind', 'It smelled of somewhere else.', ['I KNEW it. That’s the best answer anybody’s ever given me about anything.'], { after: 'been', when: been }),
    ] },
    t1gate: { back: 'Gate’s open. Mind the camels. Mostly mind the one with the opinion.', still: 'It’s still that way.', bye: 'Safe sand.', brief: 'Through you go.', topics: [
      topic('gate', 'Is it a quiet post?', ['At noon, yes. Nobody sane walks at noon. At dusk it’s all bells and shouting and somebody’s lost a shoe.'], { again: 'Quiet now. Ask me at dusk.' }),
      topic('camels', 'Are the camels always here?', ['They come in, they fold up, and they look at me like I’m the one in the way. I’ve started saying sorry.'], { from: { gate: 'Quieter than them, anyway.' } }),
      topic('ways', 'Where do the roads go?', ['East to Willowmere, northeast to Frostpeak. Anything else is a camel track, and they don’t always agree.'], { again: 'East, northeast, or lost.' }),
      topic('rift', 'Any news from Willowmere?', ['Only the Rift. Every cart that comes in from there has seen it bigger than the last cart did. By now it must be the size of the moon.'], { ...news(open), again: 'Today’s cart says it’s the size of two moons.' }),
      topic('been', 'It’s about as wide as a barn door.', ['You’ve stood that close? You’ve been IN? Huh. Well, I’m not telling the carts. They’re enjoying themselves.'], news(been)),
    ] },
    'int:1:house0res': { back: 'Shoes. Thank you. Now come in properly.', still: 'You may as well sit down. The floor won’t mind.', bye: 'Go gently. Shut the door before the heat notices.', brief: 'In and out! You’ve let the warm in.', topics: [
      topic('floor', 'How do you keep it so cool in here?', ['Thick walls, small windows, and nobody running about. Half of staying cool is not arguing with the day.'], { again: 'Thick walls. No arguing. It hasn’t changed.' }),
      topic('stories', 'I hear you tell stories on the roof.', ['Somebody has to, or Bashir talks about bells. I only know nine. I change the names and nobody has caught me yet.'], { again: 'Nine stories, forty names. Don’t tell the children.' }),
      topic('story', 'Tell me a short one.', ['A woman dug for water and found a door. She shut it again and dug somewhere else, because she was thirsty, not curious.', 'The children always hate that ending. The mothers never do.'], { after: 'stories' }),
      topic('husband', 'What was your husband like?', ['He planned everything. He even planned what I should say when he was gone. I didn’t say it. I said something better.'], { from: { story: 'He hated that one too.' } }),
      topic('rift', 'What do you make of the Rift at Willowmere?', ['A door in the ground? I’ve been telling that story for thirty years, and nobody warned me it was a true one.', 'Now they all want to know what was behind it. I never thought that far.'], { ...news(open), again: 'I’m working on the second half of that story. It’s slow.' }),
      topic('been', 'I know what’s behind the door.', ['Then you’ll sit on my roof tonight and tell it, and I shall listen for once. Bring a cushion.'], news(been)),
    ] },
    'int:1:house1res': { back: 'I heard you coming. It’s your left boot. It squeaks.', still: 'Hm? Say it again, I had a bell in my ear.', bye: 'Walk loudly. It’s good manners in a desert.', brief: 'Off already? Mind the big bell. Everybody hits the big bell.', topics: [
      topic('bells', 'Why does every camel need a bell?', ['Sand gets in your eyes. It never gets in your ears. When you can’t see the caravan, you can still walk to it.'], { again: 'Because of the sand. And because camels like to be noticed.' }),
      topic('names', 'Do the bells have names?', ['Each one has its camel’s name inside the rim. You can’t see it when it’s hanging. The camel knows.'], { after: 'bells' }),
      topic('tune', 'Can you tell them apart by ear?', ['Every one. Low and high together is Qasim’s lead. If I hear that one coming fast, I open the gate and stand well back.'], { from: { names: 'I don’t need to read them.' } }),
      topic('yusra', 'Yusra says you fall asleep in her stories.', ['I close my eyes to listen. She does the same names every week, you know. I’ve been too polite to say.'], { again: 'My eyes were closed. My ears were wide open.' }),
      topic('rift', 'Does the Rift make a sound?', ['A driver hummed it for me. One low note that never stops. You can’t make a bell do that. A bell always stops.', 'I’ve been trying to cast one that doesn’t. The neighbors are being very kind about it.'], { ...news(open), again: 'Bell number six stopped after an hour. I’m getting closer.' }),
      topic('been', 'It sounds different from the other side.', ['Higher or lower? No. Don’t say. Hum it to me next time, when I’ve got my good ear free.'], news(been)),
    ] },

    // ---- Rimehold
    t2n0: { back: 'You’re back, and both your boots are dry. You’re learning.', still: 'Shh. You’ll frighten the fish. No, that’s a joke. They’re deaf.', bye: 'Walk flat-footed. Penguins know what they’re about.', brief: 'Right you are. The fish weren’t talking either.', topics: [
      topic('ice', 'Is the lake safe to walk on?', ['Here by the town, yes. It’s as thick as I am tall. Out past the bend it hums, and I don’t go where it hums.', 'If you hear a crack like a whip, that’s only the lake turning over in bed.'], { again: 'Safe as it was. Flat feet, and stay this side of the bend.' }),
      topic('hum', 'What does the humming mean?', ['Low is thick. High is thin. Per sings it back to them, and I swear they change the note.'], { after: 'ice' }),
      topic('catch', 'What do you catch in there?', ['Char. Perch. Once, a boot with a char in it. I threw back the char and kept the boot.'], { from: { hum: 'Nothing that sings, thank goodness.' }, again: 'Char and perch. I’m still looking for the other boot.' }),
      topic('summer', 'What’s the lake like in summer?', ['Blue. You wouldn’t believe the blue. My boat’s been frozen to the shore for so many winters the children think it’s a bench.'], { after: 'catch', when: winter }),
      topic('queen', 'How do I face the White Queen?', ['Behind a good block. She stares, and half your strength goes out through your boots for a few turns. Wait it out, then hit back.'], { when: winter, from: { summer: 'You want your summer back? So do I.' } }),
      topic('after', 'Will the ice open this spring?', ['There’s a drip under it already. I’ve started painting the boat. Blue, so she’ll match.'], { when: thaw }),
      topic('rift', 'Heard about the hole at Willowmere?', ['A hole with light in it, and nobody’s dropped a line down? Sixty people standing round it and not one with a hook. Farmers.'], { ...news(open), again: 'Has anyone tried a line yet? No? Farmers.' }),
      topic('riftbait', 'What would you use for bait?', ['A good question. Something nobody over there has seen before. Brynja’s dumplings.'], { after: 'rift', when: open }),
      topic('been', 'I went down the hole.', ['And came up again! That’s better than most of my hooks. Was there water? Is there water anywhere in there?'], { ...news(been), again: 'Next time, take a line with you. I’m serious.' }),
      topic('water', 'There was. It was the wrong color.', ['Blue’s the wrong color too, if all you’ve ever known is white. I’d fish it.'], { after: 'been', when: been }),
    ] },
    t2n1: { back: 'Ah, there you are. Your bowl’s still warm. I’ve turned it so the crack faces away.', still: 'You’re letting the warm out, standing there thinking. Ask me.', bye: 'Go on, then. Scarf. No, properly.', brief: 'In and out, like a draught. Mind the step.', topics: [
      topic('broth', 'What’s in the broth?', ['Bones, barley, juniper, and whatever’s been handed over the counter that day. Yesterday it was an apology and two carrots.'], { again: 'Bones, barley, juniper. Today it was a turnip and a love letter. I gave back the letter.' }),
      topic('hearth', 'Has the hearth really never gone out?', ['Never. Everyone who passes puts on a log. You don’t have to be from here. You only have to have been cold once.', 'It’s why there are logs by all the doors. They’re not ours. They’re whoever’s next.'], { from: { broth: 'It’s cooked on that fire, so mind your manners toward it.' }, again: 'Never yet. There’s a log by the door if you’ve a hand free.' }),
      topic('log', 'Can I put on a log?', ['You just did. I saw you looking for a place to. There. Now you’re part of it, and it’ll know you next time.'], { after: 'hearth', again: 'Another? You’ll have us in summer by supper.' }),
      topic('young', 'Have you always lived here?', ['Eighty-one winters. I went to Sunscar once, for a day. Everybody lay down at noon. I thought they’d all died.'], { from: { hearth: 'I’ve fed it since I had to be lifted up to reach.' } }),
      topic('ice', 'What should I know about fighting in the cold?', ['Count. Ice bites on every third strike, and a frozen body loses its turn. So hit twice, breathe, and make the third one matter.'], { again: 'Every third strike. Count aloud if you have to. I do, on the stairs.' }),
      topic('queen', 'Did you ever see Glaciera?', ['Once, across the lake, the year she came. She looked at our fire for a long time. I don’t think she was angry. I think she was working out what it was for.'], { when: winter }),
      topic('after', 'Is it strange, with the Queen gone?', ['It’s loud! Dripping, cracking, children. I’d forgotten how much noise a warm day makes. I keep the window open for it.'], { when: thaw }),
      topic('rift', 'What do you say to a door between worlds?', ['I say somebody ought to stand by it with something hot. People will be coming out of there who haven’t eaten.', 'I’ve sent a pot down with the last cart. If it comes back empty, we’ll know they have spoons.'], { ...news(open), again: 'The pot came back empty. And washed! I like them already.' }),
      topic('riftfear', 'Doesn’t it frighten you?', ['Child, every winter something comes out of the dark up here, and nine times in ten it’s only cold and hungry.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been through that door.', ['Sit. Eat. Then tell me. In that order. You’ve got the look of someone who’s been brave on an empty stomach.'], { ...news(been), again: 'Did they feed you, over there? Hm. I’ll send more dumplings.' }),
      topic('home', 'It’s good to be somewhere warm.', ['That’s what the lamp’s for, and the hearth, and me. Go as far as you like. We’ll keep it lit.'], { after: 'been', when: been }),
    ] },
    t2n2: { back: 'Good, you’re in one piece. I count you now, you know.', still: 'Was there something else? I’ve a round to walk.', bye: 'Keep a hand on the cord.', brief: 'Then I’ll walk on. Cold feet.', topics: [
      topic('cords', 'What are the red cords for?', ['For the days you can’t see your own hands. A knot every ten steps, tied at the knee. You follow them by feel, and they bring you to this gate.'], { again: 'A knot every ten steps. If you find one loose, tie it. Everybody does.' }),
      topic('storm', 'Have you ever been lost out there?', ['Once. Four hours. I was forty steps from the gate the whole time, going round and round the same rock.', 'I’ve never laughed at anyone for being lost since.'], { after: 'cords' }),
      topic('scarf', 'Where’s your scarf?', ['Stolen. By a snowman. I’m told he needs it more than I do, and I’m told by somebody who comes up to my belt, so I didn’t argue.'], { from: { storm: 'That was the same week I lost the scarf.' }, again: 'He’s still wearing it. It looks better on him, which is annoying.' }),
      topic('yetis', 'Do the yetis come near the town?', ['They sit on the ridge and watch the hearth. I used to think they were waiting for it to go out. Now I think they just like looking at it.'], { from: { scarf: 'No, that was not the yetis. I did check.' } }),
      topic('road', 'Where does the west road go?', ['Stormspire. You’ll see the wires first, then you’ll hear them, and then your hair stands up. That’s how you know you’ve arrived.'], { again: 'West, under the wires. Hats don’t help with the hair.' }),
      topic('after', 'What do you guard against now?', ['Slush. I’m not joking. Three people down on the inn steps this week. Glaciera never got three in one week.'], { when: thaw }),
      topic('rift', 'Are you worried about the Rift?', ['I sent Guard Holt forty steps of red cord for it. He tied one end to his post. Anyone who goes in can hold the other.', 'It’s not long enough, of course. But it’s a direction.'], { ...news(open), again: 'Holt says the cord’s still tied. He checks it every hour. He would.' }),
      topic('riftin', 'Would you go in after somebody?', ['Yes. That’s the entire job. It’s just usually snow.'], { after: 'rift', when: open }),
      topic('been', 'I saw your cord by the portal.', ['You did? Was it tight? Did you touch it, on the way back? …Good. Then it works. It’s the longest rescue line anybody’s ever tied.'], { ...news(been), again: 'I’ve made him another forty steps. Just in case you go further.' }),
    ] },
    t2n3: { back: 'You came back! Do you want to see it again? It’s the same but bigger!', still: 'Did you forget where the snowman is? He’s RIGHT there.', bye: 'Bye! Don’t step on the fort!', brief: 'Okay! I’m very busy anyway. It’s a big fort.', topics: [
      topic('snowman', 'Who’s your friend with the hat?', ['Captain Cold! He’s not an enemy. He guards the gate when Sten goes for soup. He’s never once let anybody bad in.'], { again: 'Captain Cold! He’s still on duty. He doesn’t even take a lunch.' }),
      topic('brows', 'Are those real eyebrows?', ['They’re off the old broom! Sten looked at him for ages and then he touched his own ones to check.'], { after: 'snowman' }),
      topic('fort', 'What’s the fort for?', ['For DEFENDING. There are six of us, and Tove, but he has to be the enemy because he can’t get down behind the wall.'], { from: { brows: 'We made the fort after that because he wanted them back.' }, again: 'We’re doing a second row. Tove says it’s not fair. That’s how you know it’s good.' }),
      topic('goat', 'Whose goat is that by the gate?', ['Nobody’s! He came with a caravan and wouldn’t go home. A man pulled the rope, and the goat just lay DOWN.', 'I call him Sir. He has a red bell strap and he’s eaten two mittens. Not a pair.'], { from: { fort: 'He’s on our side. He ate Tove’s snowballs.' }, again: 'Sir’s fine! He ate a third mitten. Now it IS a pair.' }),
      topic('sefu', 'I think I know who he belonged to.', ['Is he going to ask for him back? You can tell him Sir’s very happy, and he has a job, and the job is lying down.'], { after: 'goat', from: { goat: 'Oh no.' } }),
      topic('sled', 'Have you tried the red sled?', ['Oda made it for ME. Well, for anybody. But I went first! I went all the way down and through the inn door and Brynja gave me a bun.'], { again: 'You can have a go! Lean BACK. That’s all I know. I found it out after.' }),
      topic('after', 'Is Captain Cold melting?', ['Only his tummy. He’s had a long winter. When he’s all gone he’ll be in the lake, and then he can swim, and that’s better, really.'], { when: thaw }),
      topic('rift', 'Did you hear about the magic door?', ['EVERYBODY heard! Is it true you can go in one side and come out somewhere with TWO moons? Can I build a snowman there? Do they have snow?'], { ...news(open), again: 'Did you ask them about snow yet? You said you’d ask. You didn’t say it, but you looked like it.' }),
      topic('riftsnow', 'What if there’s no snow there?', ['Then I’ll bring some in a bucket. Per has a bucket. I’ve thought about this a LOT.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been through the magic door!', ['You HAVE? What was it like? Were they nice? Did you say hello from me? You can still go back and say hello from me!'], { ...news(been), again: 'Did you say hello from me THIS time?' }),
      topic('hello', 'I’ll say hello from you next time.', ['And from Captain Cold! And Sir! That’s three hellos. Don’t get them mixed up.'], { after: 'been', when: been }),
    ] },
    t2n4: { back: 'Oh, good, you. Hold this end of the measuring string. No, never mind, I’ve finished.', still: 'Yes? My ink’s freezing. Talk quickly.', bye: 'Go carefully. I’d hate to have to write you down.', brief: 'No? Then I’ll get back to my charts before my fingers stop.', topics: [
      topic('yetis', 'You study the yetis?', ['I chart where they sleep. Always the south side of a rock, out of the wind, in a ring, with the small ones in the middle.', 'Which is precisely how this town is laid out. I haven’t told anyone. I think they’d be offended. The yetis, I mean.'], { again: 'South side, out of the wind, small ones in the middle. Still true. Still a little embarrassing.' }),
      topic('friend', 'Do you think they’re like us?', ['One of them left a fish on my notes last month. Either it’s a gift or it’s a correction.'], { after: 'yetis' }),
      topic('roll', 'What’s the rescue roll?', ['Everyone who was lost on the mountain and found again. It goes back two hundred winters. I copy it out each year, so somebody has read every name.'], { from: { friend: 'I keep a more serious book too, you know.' }, again: 'Two hundred winters of names. I’m up to the year of the long fog.' }),
      topic('unfound', 'And the ones who weren’t found?', ['There’s a gap left on the page. Not a mark. Just room. You’d be surprised how often, thirty years on, somebody walks in and I get to fill it.'], { after: 'roll' }),
      topic('fire', 'How do I fight a yeti, if I must?', ['With fire. They hate it more than you’d think, for creatures who sit and look at ours. And a clean critical hit does two and a half times the harm, so take your time.'], { from: { yetis: 'I’d rather you didn’t. But since you ask.' } }),
      topic('after', 'What are you writing, now the Queen’s gone?', ['The date of every first thing. First drip. First bare rock. First complaint about mud. It’s the happiest page I’ve ever had to fill.'], { when: thaw }),
      topic('rift', 'What does a scholar make of the Rift?', ['I’ve started a new roll. Everyone who goes in, with a gap beside each name for the day they come out.', 'I don’t mind saying I’ve ruled the gaps very narrow. I expect to need them soon.'], { ...news(open), again: 'No empty gaps this week. I check before breakfast.' }),
      topic('riftcold', 'Could it be something to do with Glaciera?', ['I thought of that. But she takes heat and keeps it. The Rift, by all accounts, gives something back. That’s a very different sort of cold.'], { after: 'rift', when: open }),
      topic('been', 'You can fill in my gap.', ['Already? Let me… there. With the date, and the hour. It’s dry. No, it’s frozen, but it’ll do. Welcome home.'], { ...news(been), again: 'Going again? Then I’ll rule you another gap. A narrow one.' }),
    ] },
    t2gate: { back: 'Boots! Knock them on the post. Not that post, that one’s mine.', still: 'Still boots. It’s always about boots.', bye: 'Follow the cord, both ways.', brief: 'In you go. Boots.', topics: [
      topic('boots', 'Why does everyone here care about boots?', ['Because snow comes in on them, and then it’s water, and then it’s ice, and then it’s the innkeeper on her back shouting my name.'], { again: 'Snow, water, ice, shouting. In that order, every time.' }),
      topic('quiet', 'Is it a cold post?', ['The hearth’s behind me and somebody brings soup at dusk. I’ve had warm posts that were colder.'], { from: { boots: 'You stop noticing. You notice boots.' } }),
      topic('ways', 'Where do the roads go?', ['West to Stormspire, under the wires. South down the snow road to Pinewatch. Up is the ridge, and you’ll want the cord for that.'], { again: 'West for wires, south for Pinewatch, up for trouble.' }),
      topic('rift', 'Any travelers from the Rift?', ['One man, who said he’d come from another world. He’d come from Pinewatch. He’d just been walking a long time.'], { ...news(open), again: 'Nobody yet. I’ve put a mat out, though. For the boots.' }),
      topic('been', 'I’ve come from another world. Really.', ['Then you’ve got its mud on you. Hold still. I’m going to keep a bit of that. All right, NOW knock them on the post.'], news(been)),
    ] },
    'int:2:house0res': { back: 'Come in, sit by the shavings. Not on them. They’re sorted.', still: 'One more thing? Hand me that clamp while you say it.', bye: 'Steer with your weight, not your hands.', brief: 'Quick visit. Mind the runners, they bite ankles.', topics: [
      topic('bend', 'How do you bend wood like that?', ['Steam it, clamp it, and wait a night. Hurry it and it snaps. Ash is like people. It wants to know you’re not going to let go halfway.'], { again: 'Steam, clamp, wait. There’s no fourth step. People always ask for the fourth step.' }),
      topic('red', 'Why did you paint the sled red?', ['So we can find it. It goes where it likes. Liv took it through the inn last week and didn’t spill a single bowl.'], { from: { bend: 'That one was all hurry, and it shows.' }, again: 'Red. I’ve had to fix the front twice. It’s very well loved.' }),
      topic('rescue', 'Do you build the rescue sleds too?', ['All of them. Long, low, and wide enough for two to lie down. I make each one hoping it’ll rot in the shed from boredom.'], { after: 'red' }),
      topic('per', 'What do you think of Per’s house?', ['It’s the only house in Rimehold that would float. I did the door. He wanted it round. I said, Per, it’s a boat, not a barrel.'], { from: { rescue: 'Happier subject.' } }),
      topic('rift', 'Could a sled go through the Rift?', ['Depends what the ground’s like on the other side, and nobody will tell me! They all come back with stories. Not one of them has brought me a pinch of dirt.'], { ...news(open), again: 'Snow, sand or grass? That’s all I’m asking. The runners are different.' }),
      topic('been', 'I can tell you about the ground over there.', ['Go on. …Hm. …Hard, and then soft? Then it wants a wide runner with a turned-up nose. Thank you. You’re the first person who’s made any sense.'], { ...news(been), again: 'I’ve cut the runners. Wide, turned-up nose. She’s ready when you are.' }),
    ] },
    'int:2:house1res': { back: 'Welcome aboard. Mind your head, that’s the floor.', still: 'You’re still aboard? Then you may as well be crew.', bye: 'Fair winds. Or no wind. I’d settle for no wind.', brief: 'Over the side already? Mind the step. It’s a rib.', topics: [
      topic('boat', 'You really live in a boat?', ['Under one. She’s the same boat, she’s only resting. Eleven years I fished in her. She’s kept me dry the whole time. We’ve just swapped who’s on top.'], { again: 'Same boat. Same leak, too. It used to come up and now it comes down.' }),
      topic('wife', 'What did your wife say?', ['She said, “Per, it’s upside down.” I said, “So’s the weather.” She came in, sat down, and asked where the shelves would go. That’s how I knew.'], { after: 'boat' }),
      topic('song', 'Is it true you sing to the ice?', ['It sings first. It’d be rude not to answer. Low note, good thick ice. High note, thin, and you go home. I only hum along so I can hear when it changes.'], { from: { boat: 'You learn to listen, under a hull.' }, again: 'Low’s thick, high’s thin. It was in a lovely mood this morning.' }),
      topic('turn', 'Will you ever turn her over again?', ['If the lake opens. I’ve kept the oars. My wife thinks they’re curtain rails.'], { after: 'song', when: winter }),
      topic('turnnow', 'The lake’s opening. Will you launch her?', ['I’ve got one oar down. The curtain’s on the floor. I haven’t thought of what to say yet, so if she asks, you and I were talking about shelves.'], { when: thaw }),
      topic('rift', 'What do you think is under that Rift?', ['Another lake, I’d say. We’re all fishing through holes in the ice, and somebody on the other side has looked up and seen the light.'], { ...news(open), again: 'If a hook comes down out of the sky, don’t bite it. That’s my advice.' }),
      topic('been', 'I’ve been to the other side of it.', ['Then you’ve seen us from underneath! What do we look like? …Small, I expect. And warm. I hope we look warm.'], { ...news(been), again: 'Small and warm. I told my wife. She was very pleased.' }),
    ] },

    // ---- Neon Harbor
    t3n0: { back: 'You’re back. Good. Stand there and look like freight.', still: 'Still on my quay? I’ll have to log you.', bye: 'Keep off the yellow lines. They’re yellow for a reason.', brief: 'Off you go, then. Mind the ropes.', topics: [
      topic('crane', 'What’s the story with the blue crane?', ['She was here before me and she’ll be here after. She sticks in the rain. I don’t shout at her. You don’t shout at somebody that size.'], { again: 'Same crane, same rain. Same not shouting.' }),
      topic('cab', 'Who sits up in the cab?', ['Now that’s a question. There’s a coat on the seat. I’ve never seen anyone take it off or put it on.'], { after: 'crane' }),
      topic('freight', 'What comes through here?', ['Glass from Sunscar, wool from Rimehold, noodles from everywhere. And boxes with no name on. I put those down very gently.'], { from: { cab: 'Let’s talk about something that weighs something.' }, again: 'Glass, wool, noodles. Fewer boxes with no name than there were.' }),
      topic('boxes', 'What’s in the boxes with no name?', ['I’ve never asked. They’re Null’s. One of them ticked. I moved it with a very long pole.'], { after: 'freight', when: wired }),
      topic('null', 'How do I get to Director Null?', ['Up through the city, past the Neon Den. Null hits first and you stand there like a post. Bring somebody who can hit back while you’re stuck.'], { when: wired, from: { boxes: 'You want to post one back? I like you.' } }),
      topic('after', 'What’s the quay like without the syndicate?', ['Quiet. Then loud. Then I noticed the loud was people talking. I’d thought it was the engines all these years.'], { when: unplugged }),
      topic('rift', 'Heard about the Rift at Willowmere?', ['Heard? I’ve had four captains ask what the mooring fee is. I said, it’s in a field. They said, that wasn’t the question.'], { ...news(open), again: 'No mooring fee. It’s a field. I’ve put up a sign.' }),
      topic('riftload', 'Would you ship things through it?', ['Send a crate in, you’d want one back. Else you’re only throwing boxes down a hole. I’ve worked for people like that.'], { after: 'rift', when: open }),
      topic('been', 'I’ve been through it myself.', ['And you walked back onto my quay with both arms. Then it’s a route. Two trips make it a route. Go again and I’ll paint a line for it.'], { ...news(been), again: 'I painted the line. It’s yellow. You’re allowed on that one.' }),
    ] },
    t3n1: { back: 'Hello again! Nothing’s off. That’s a joke. Everything’s off after two.', still: 'Forgot the adapter? Everybody forgets the adapter.', bye: 'Keep it dry and it’ll outlive the pair of us.', brief: 'Just looking? Looking’s free. Touching’s about four.', topics: [
      topic('sell', 'What do you sell?', ['Cables, batteries, lamps, and the small thing you need to make the first three fit each other. That’s where the money is. The small thing.'], { again: 'Cables, batteries, lamps, and the small thing.' }),
      topic('stool', 'Why is there a cushion on your counter?', ['That’s Old Moss’s. He naps on the stall between lunch and supper. I’ve sold around him for years. One time I sold a man the cushion.'], { after: 'sell' }),
      topic('lights', 'Doesn’t all this light keep you awake?', ['When I was little we had one lamp and you had to share it. Now I can’t sleep unless something’s humming.'], { from: { sell: 'Every one of these is mine, by the way. The signs. I bent the glass.' }, again: 'Pink’s the easy one. Blue takes nerve.' }),
      topic('bend', 'You bend the neon yourself?', ['You heat the tube, you blow, and you’ve got about two breaths to make a letter. I’m good at S. Nobody’s good at S.'], { after: 'lights' }),
      topic('names', 'Do you know all your customers?', ['By their hats. People here don’t give you a name while the cameras are up. I’ve got Blue Hat, No Hat, and Sorry About The Hat.'], { when: wired }),
      topic('namesnow', 'Do people give their names now?', ['All of them, at once! I had a queue of people introducing themselves. I sold nothing for an hour. Best hour I’ve had.'], { when: unplugged }),
      topic('rift', 'Could you light a sign for the Rift?', ['It lights itself, I’m told, and it doesn’t pay for the power. I’d want a word with whoever wired it.'], { ...news(open), again: 'If you find out who wired it, ask what they use for the purple.' }),
      topic('riftsign', 'What would the sign say?', ['MIND THE STEP. You’d be amazed how many times I’ve been asked for that one. It works on everything.'], { after: 'rift', when: open }),
      topic('been', 'I went through. The lights are different there.', ['Different how? Warmer? Do they buzz? …You don’t know if they buzz. You went to another world and you didn’t listen to the lights.'], { ...news(been), again: 'Next time. Ear right up against it. Buzz or no buzz.' }),
    ] },
    t3n2: { back: 'You again. Anything to declare?', still: 'You’re loitering. It’s allowed. I’m only noting it.', bye: 'Move along. In your own time.', brief: 'That was efficient. I appreciate that.', topics: [
      topic('job', 'What does a port guard do?', ['I guard the port. It’s big and it’s wet and it hasn’t gone anywhere on my watch.'], { again: 'Same port. Still here. I’d call that a record.' }),
      topic('lost', 'Do people get lost here?', ['Every night. The new signs point to shops. The old arrows point to places. They’re down at your ankles, in blue. Follow those.'], { from: { job: 'Mostly I tell people which way is up.' }, again: 'Ankle height. Blue paint. Trust the paint.' }),
      topic('arrows', 'Who painted the arrows?', ['The dock crews, before there were streetlights. They painted them low because that’s where the lantern was. I’ve touched up a few. That’s not in the report.'], { after: 'lost' }),
      topic('cameras', 'Are we being watched right now?', ['Smile. There. That one, the one on the lamp, and the pigeon. I’m not sure about the pigeon.'], { when: wired }),
      topic('null', 'Why don’t you arrest Null?', ['Because I have a whistle, and Null has a building. You look like somebody with more than a whistle. The building’s north.'], { when: wired, after: 'cameras' }),
      topic('after', 'What will you do with the cameras?', ['Leave them up, off. People stand straighter. And the pigeon’s been cleared. It was a pigeon.'], { when: unplugged }),
      topic('rift', 'What’s the rule about the Rift?', ['There isn’t one. I looked. There’s a rule about doors, and a rule about holes, and it’s been argued both ways at the office since Tuesday.'], { ...news(open), again: 'It’s down as “opening, other”.' }),
      topic('riftform', 'Is there a form for it?', ['There’s always a form. Where are you going, for how long, any fruit. Under “where” I’d put a question mark, and I’d stamp it.'], { after: 'rift', when: open }),
      topic('been', 'I came back from another world.', ['Any fruit? …Then welcome home. That’s the first time I’ve got to say that and mean it. Next.'], { ...news(been), again: 'Still no fruit? Good. Go on through.' }),
    ] },
    t3n3: { back: 'Ah, it’s you. Sit. That step’s older than both of us.', still: 'Eh? Oh, still you. Good. Sit back down.', bye: 'Go easy. The tide’s got all night.', brief: 'Too busy to sit? I was, too. Look where it got me. Here. It got me here.', topics: [
      topic('step', 'What’s so special about this step?', ['It was my front step. The water came right up to the third mark. You’d open the door and there’d be a boat looking in.'], { again: 'Third mark, there. That’s where the boats looked in.' }),
      topic('door', 'What happened to the door?', ['They paved up to it, and then over it. The house went, and the step wouldn’t. So I come and sit on it. Somebody ought to.'], { after: 'step' }),
      topic('canal', 'Is that why there’s water down the street?', ['That’s the last of the old harbor. They wanted to fill it in and a dozen of us stood in it up to here. You can’t pour concrete on a dozen people. It’s bad for the finish.'], { from: { door: 'You see that water behind you?' }, again: 'A dozen of us, up to here. It was November.' }),
      topic('kiko', 'Kiko says you sleep on her stall.', ['I’m not sleeping. I’m minding it with my eyes shut. She’s a good girl. She turns the pink one down when I nod off.'], { again: 'Eyes shut. Minding.' }),
      topic('young', 'What was the city like when you were young?', ['Dark. You could see the stars in the water. I like the neon, mind. It’s the same idea. Somebody just got impatient.'], { from: { canal: 'Before all that? Well.' } }),
      topic('after', 'Will they leave your step alone now?', ['The office sent a boy with a brass plate for it. MOSS’S STEP. I told him to spell it wrong, so they’d have to come back and visit.'], { when: unplugged }),
      topic('rift', 'What do you make of the Rift?', ['A door in a field with no house round it? I had a step with no house round it. Give it time. Someone will sit on it.'], { ...news(open), again: 'Has anyone sat by it yet? It’ll be lonely.' }),
      topic('been', 'I’ve stepped through it, and back.', ['And was there a tide? There’s always a tide. If it goes out one side, it’s coming in at the other. You remember that when you’re over there.'], { ...news(been), again: 'Out one side, in at the other. Mind your feet.' }),
      topic('tide', 'I think there was something like a tide.', ['There you are, then. Same water. It’s only been round the houses.'], { after: 'been', when: been }),
    ] },
    t3n4: { back: 'You came back! Did you hear it? You can hear it from HERE.', still: 'What? Sorry. I was listening with my feet.', bye: 'Boom, boom, boom. See you!', brief: 'Okay! Bye! Boom!', topics: [
      topic('club', 'Why are you outside the club?', ['I’m not allowed in till I’m sixteen. I’m allowed on the pavement. The pavement’s got the bass, and the bass is the best bit.'], { again: 'Four more years. I’ve worked it out in Fridays.' }),
      topic('nyx', 'Who’s playing tonight?', ['DJ Nyx! She waved at me. She waved at the whole street, but I was in the street, so.'], { after: 'club' }),
      topic('dance', 'Can you show me how you dance to it?', ['Put your foot flat. Feel that? Now wait. You don’t move till the floor asks you to. …THERE. See? It asked.'], { from: { nyx: 'You’ll need to know this for when she waves at you.' }, again: 'Foot flat. Wait for the floor. You’re getting better.' }),
      topic('lane', 'What’s the best bit of the harbor?', ['The canal, after rain. All the signs are upside down in it. I read them that way. There’s a shop called ELBAC.'], { again: 'ELBAC. It’s CABLE backwards. It took me a year.' }),
      topic('jam', 'Why does the music keep cutting out?', ['That’s Null’s people. They push their numbers over the top of it. You get half a song, and then a lady saying SEVEN. I hate SEVEN.'], { when: wired }),
      topic('after', 'Is the music better now?', ['It has an END! Songs have ends! I thought they just got tired and a lady came on.'], { when: unplugged }),
      topic('rift', 'Do you want to see the Rift?', ['YES. Does it have a beat? Everything that glows has a beat. Kiko’s signs go sixty times a second. I can nearly count it.'], { ...news(open), again: 'Find out its beat. Put your foot flat next to it. Not IN it.' }),
      topic('been', 'The Rift has a beat. I felt it.', ['I KNEW it. Fast or slow? …Slow? Like something big? Oh, that’s so good. I’m telling Nyx. She’s going to wave at me on PURPOSE.'], { ...news(been), again: 'I told her. She’s putting it in a song. It’s the bit before the good bit.' }),
    ] },
    t3gate: { back: 'Back through the lights, I see. They suit you.', still: 'Gate’s that way. It’s the thing with the lights on.', bye: 'Road’s dark after the last lantern. Count them.', brief: 'In or out, but not in the middle. There’s freight.', topics: [
      topic('lanterns', 'Who lights the lanterns on the gate?', ['I do. Five of them. If you see four, I’m on my break. If you see three, run.'], { again: 'Five. I counted this evening. You’re fine.' }),
      topic('three', 'Has it ever been three?', ['Once. A gull. We don’t talk about it. The gull doesn’t, either.'], { after: 'lanterns' }),
      topic('ways', 'Where do the roads go?', ['East and up for Rimehold, you follow the wires. South-east to Willowmere and its turnips. A long way south there’s Gloamhaven, past the Hollow.'], { from: { three: 'Let me tell you about roads instead.' }, again: 'Wires to Rimehold. Turnips to Willowmere. Hollow to Gloamhaven.' }),
      topic('freight', 'Is the gate always this busy?', ['Two carts wide and three carts want it. I settle it by asking who’s got fish. Fish goes first.'], { again: 'Fish first. Then glass. Then people with opinions.' }),
      topic('rift', 'Any trade from the Rift yet?', ['A fellow tried to bring me a “genuine Rift stone”. It had SUNSCAR stamped on the bottom. I let him in. He’d made an effort.'], { ...news(open), again: 'No stones, please. I’ve a drawer full.' }),
      topic('been', 'I’ve come from the other side of it.', ['Have you? Which queue would that be? …You know what, stand in with the fish. You’ve earned it.'], news(been)),
    ] },
    'int:3:house0res': { back: 'Come in. Drip on the left, I’ve got things drying on the right.', still: 'One more? Go on, I’m only waiting for the tide.', bye: 'If it floats, leave it. If it sinks, tell me where.', brief: 'Quick dip. Fair enough.', topics: [
      topic('home', 'Is this really a shipping container?', ['Two of them. One for sleeping, one for finds. They rock a bit when a trawler goes by. My mugs all live on hooks.'], { again: 'Two boxes and a lot of hooks. I wouldn’t swap it.' }),
      topic('dive', 'What’s it like under the harbor?', ['Green, then black, and then it’s pink. The signs shine down through the water. I’ve read a whole menu from the bottom of the bay.'], { from: { home: 'And I’ve got the best garden in town. It’s only wet.' }, again: 'Green, black, pink. Bring a lamp and you’ll miss the pink.' }),
      topic('best', 'What’s the best thing you’ve found?', ['A door. Standing up, in the sand, with its number still on. I knocked. You have to knock.'], { after: 'dive' }),
      topic('moss', 'Could it be Old Moss’s door?', ['…Number eleven. Oh. Oh, don’t tell him yet. Let me get the barnacles off first.'], { after: 'best' }),
      topic('rift', 'Would you dive into the Rift?', ['With a line round my waist and a friend on the other end, I’d dive into anything. It’s never the hole that gets you. It’s having nobody holding the rope.'], { ...news(open), again: 'Line, friend, then hole. In that order.' }),
      topic('been', 'I went in without a rope.', ['Then somebody was holding one and you didn’t see it. Go and find out who. And buy them noodles.'], { ...news(been), again: 'Did you find out who? Then noodles, at least.' }),
    ] },
    'int:3:house1res': { back: 'Shh. …No, carry on. It was only the weather.', still: 'Speak up, I’ve got three stations on. The left one’s you.', bye: 'Over and out. I always wanted to say that to a person.', brief: 'Short message. The best ones are.', topics: [
      topic('radios', 'How many radios do you have?', ['Nineteen that work, and one that works when it’s Thursday. I don’t ask. I just have it on, on Thursdays.'], { again: 'Nineteen and Thursday.' }),
      topic('hear', 'What’s the furthest you’ve ever heard?', ['Starfall Sanctum, on a clear night. A bell, and somebody counting very slowly. I counted along. We finished together.'], { from: { radios: 'It’s not the number. It’s the wire on the roof.' }, again: 'All the way from Starfall. I still count along.' }),
      topic('sad', 'Who is the man reading the numbers?', ['He never says. He gets to nine and he sighs. I said good night to him once, down the wire. It was a long time before he read the next one.'], { after: 'hear', when: wired }),
      topic('poem', 'Did the sad man ever come back on?', ['Every wet night. It’s all poems now. There’s one about a stapler. I’ve asked him for it twice.'], { when: unplugged }),
      topic('fix', 'How did you learn to fix them?', ['By breaking them. You take it apart, you put it back, there’s a screw left over. I’ve a whole jar of those. They all still work without it.'], { again: 'Take it apart, put it back, keep the screw.' }),
      topic('rift', 'Can you pick up the Rift on those?', ['Between two stations, very faint. It isn’t words. It’s like when somebody’s about to speak. I’ve got a pencil ready.'], { ...news(open), again: 'Still about to speak. Still got the pencil.' }),
      topic('been', 'Did you hear me when I went through?', ['There was a click, and for a moment it was perfectly quiet. All nineteen. Then it went on again. I wrote it down. It says: “Oh! There they go.”'], { ...news(been), again: 'It’s in the book. “Oh! There they go.” And under it, “Back.”' }),
    ] },
    // ---- Gloamhaven
    t4n0: { back: 'Back again, and upright. Best way to visit.', still: 'Still here? So are they. Good company, though.', bye: 'Mind the lane. Left at the ribbons, right at the lamp.', brief: 'No time for an old man? They all come back in the end.', topics: [
      topic('lamps', 'Why light a lamp for every grave?', ['People finish work and come up here in the dark. Nobody should have to hunt for their mother by feel.'], { again: 'For the ones who come after work. It’s a long day, and then it’s a hill.' }),
      topic('oil', 'Doesn’t that take a lot of oil?', ['Half a barrel a week. I’ve never bought any. It’s on the step every Monday. I’ve stopped wondering and started saying thank you to the step.'], { after: 'lamps' }),
      topic('job', 'How did you become the gravekeeper?', ['My father had the shovel. I was holding it when he sat down for a rest. That’s how it’s done, mostly.'], { again: 'I was holding the shovel. Mind what you hold, that’s my advice.' }),
      topic('stones', 'Which stone is your favorite?', ['Third row. It says “I told you I was cold.” She had. She’d told everybody.'], { from: { job: 'You want to see the good ones?' }, again: '“I told you I was cold.” I put a scarf on it in winter.' }),
      topic('eleven', 'What will you do with the eleven stones?', ['Pell’s turning one into a doorstep and one into a cheese board. The fellow on the third kept his. He says it’s the best review he’s had.'], { when: { quest: 'still-here' } }),
      topic('morrigan', 'What’s down in the Hollow?', ['Morrigan. She gets up again, the first time. It’s bad manners in a place like this. Keep something back for the second go.'], { when: grieving }),
      topic('after', 'Is it a quieter job these days?', ['I raked leaves for a whole afternoon and nothing raked back. I sat down on my own bench. I’d forgotten it was a bench.'], { when: atRest }),
      topic('rift', 'What do you make of the Rift?', ['I’ve spent my life telling people nobody comes back through a door like that. I’ll have to have some cards reprinted.'], { ...news(open), again: 'I’m still working on the wording. “Usually” is a good word.' }),
      topic('been', 'I went through and came back.', ['Then you’re the first I’ve ever had to cross OUT of the book. Hold still. There. That’s the nicest line I’ve drawn in years.'], { ...news(been), again: 'You’re crossed out. It’s a compliment. Ask anyone.' }),
    ] },
    t4n1: { back: 'Hello again. You’ve brought the night air in with you.', still: 'I’m still tying. I can listen and tie.', bye: 'Go gently. If a ribbon’s come loose, tie it back.', brief: 'Of course. The ribbons will keep.', topics: [
      topic('ribbons', 'What are the white ribbons for?', ['A ribbon means the family still lives in town. So if you see somebody sitting by one, you don’t ask. You just nod, and go round.'], { again: 'Ribbon means family. Nod, and go round.' }),
      topic('none', 'What about graves without a ribbon?', ['I sit with those. It’s Tuesdays and Fridays. I read them the notices. They’re very up to date.'], { after: 'ribbons' }),
      topic('tree', 'Why does the tree have ribbons too?', ['That’s for people who aren’t anywhere. Lost at sea, or under the hill, or only gone. You can’t put a lamp on a maybe. You can tie a ribbon to one.'], { from: { none: 'You’ve seen the tree up by the bell?' }, again: 'For the maybes. There’s always room for another.' }),
      topic('tie', 'Could I tie one for somebody?', ['You don’t have to tell me who. Double knot, so the wind can’t have it. There. Now somebody’s expected.'], { after: 'tree', again: 'It’s held. I check it every morning.' }),
      topic('sleeve', 'Why do some people wear ribbons now?', ['They came up out of the hill, and they squint. So if you see a ribbon on a sleeve, you walk on the sunny side for them.'], { when: { quest: 'still-here' } }),
      topic('fear', 'Are you ever frightened up here?', ['Of the dead? No. They’re very considerate. It’s what’s been waking them that I don’t care for. That’s Morrigan, and that’s down, not here.'], { when: grieving }),
      topic('after', 'Do people stay later in the evenings?', ['They bring supper. There’s a man who plays cards with his brother’s stone. The stone is winning.'], { when: atRest }),
      topic('rift', 'Should I be worried about the Rift?', ['I tied a ribbon near it, to see. In the morning it was tied to the other side, in a better bow than mine. So I wouldn’t say worried.'], { ...news(open), again: 'A better bow than mine! I’ve been practicing since.' }),
      topic('been', 'I think I’ve met whoever tied that bow.', ['Oh! Then would you take them this one? It’s blue. I thought they’d like a change.'], { ...news(been), again: 'Did they like the blue?' }),
    ] },
    t4n2: { back: 'All quiet. I say that every night. Tonight it’s nearly true.', still: 'Still quiet. Quieter with you talking, oddly.', bye: 'Stay where the lamps can see you.', brief: 'Move along, then. Slowly. Nothing chases a slow walker.', topics: [
      topic('watch', 'What do you watch for?', ['Things coming out of the fog. It’s mostly fog. I challenged a bush last week. It didn’t have the password.'], { again: 'Fog. Bushes. No change on the bush.' }),
      topic('password', 'What’s the password?', ['“Good evening.” You’d be amazed. Nothing that wants to eat you ever says good evening first.'], { after: 'watch' }),
      topic('cart', 'What’s that sound on the wind?', ['Like a cart that never quite arrives? That’s the wind off the far north. I used to wait up for it. I’d put the kettle on and everything.'], { again: 'That cart’s still not here. The kettle’s on, though.' }),
      topic('hollow', 'Which way is the Hollow?', ['Out of the gate and down. When your lamp burns purple, you’re close. When it goes out, you’re there.'], { when: grieving, from: { cart: 'If you’re going out in it, listen.' } }),
      topic('morrigan', 'Any advice on Morrigan?', ['Don’t cheer. Everybody cheers. She falls down, and they cheer, and then she gets up.'], { after: 'hollow', when: grieving }),
      topic('after', 'What will you guard, now it’s over?', ['The same bush. I’ve got attached. I’ve trimmed it into a guard. We do shifts.'], { when: atRest }),
      topic('rift', 'Could something come out of the Rift?', ['Could do. So I’ve written “Good evening?” on a card, big letters, and sent it to the guard at Willowmere. Best I can do from here.'], { ...news(open), again: 'Holt says the card’s up. No replies so far.' }),
      topic('been', 'I said good evening on the other side.', ['And? They said it back? …Then that’s that. Open the gate. That’s the whole test. It’s always been the whole test.'], { ...news(been), again: 'Good evening. See? Works every time.' }),
    ] },
    t4n3: { back: 'It’s you! I saved you the good listening stone.', still: 'Shh a second. …No. It was my own tummy.', bye: 'If you hear anything, knock back. It’s only polite.', brief: 'Okay. I’ll listen for both of us.', topics: [
      topic('bells', 'Can you really hear bells from here?', ['Put your ear on the wall. Not that ear, that one’s for talking. There. It’s like when a cup’s still ringing after you’ve put it down.'], { again: 'Other ear! Everyone gets it wrong the first time.' }),
      topic('games', 'What do you play up here?', ['Hide and seek. It’s the best town in the WORLD for hide and seek. You’re not allowed in the crypt. I’m not saying how I know.'], { again: 'Not the crypt. Behind the crypt is allowed. I asked a lawyer.' }),
      topic('crypt', 'What’s in the crypt?', ['The Bellringers. Nine of them. They’re buried in the order they pull the rope, so nobody has to swap. I say hello by number.'], { after: 'games' }),
      topic('raven', 'Is that your raven?', ['He’s Button. He’s not mine, he’s his own. He brings me a button and I bring him a crust. I’ve got forty-one buttons and no coat.'], { from: { crypt: 'Button sits up there by them. He’s the raven.' }, again: 'Forty-two now! It’s a gold one. I don’t ask.' }),
      topic('wick', 'How’s your friend from under the hill?', ['Wick! She sleeps over. She can’t sleep if it’s too quiet, so I tap on the bedframe. Three and one. She taps it back.'], { when: { quest: 'still-here' } }),
      topic('scared', 'Do the noises scare you?', ['The knocking doesn’t. It’s the OTHER one. It goes up the stairs, and we haven’t got stairs.'], { when: grieving }),
      topic('after', 'Is it still noisy at night?', ['Only the nice ones are left. I had to make up a scary one to go to sleep. It’s a duck.'], { when: atRest }),
      topic('rift', 'Have you listened to the Rift?', ['Not yet! Nobody’ll take me. Would you put your ear on it and tell me? Not IN. On.'], { ...news(open), again: 'Did you put your ear on it? ON it?' }),
      topic('been', 'I listened. Somebody was humming.', ['A nice hum or a stairs hum? …A NICE one. I knew it. I’m going to hum back. It’ll get there. Things do.'], { ...news(been), again: 'I hummed all of supper. I think it’s about halfway.' }),
    ] },
    t4n4: { back: 'There you are, dear. I kept my good shoes on in case.', still: 'Still nattering? Lovely. So am I.', bye: 'High path, dear. Always the high path.', brief: 'Off you trot. I’ve only said it all before.', topics: [
      topic('path', 'What’s wrong with the low path?', ['It’s slick before it looks wet. My first husband went down it whistling. My second went down it looking for him. Both fine! Both furious.'], { again: 'Slick before it’s wet, dear. Like my second husband.' }),
      topic('husbands', 'Tell me about your husbands.', ['Arlo could sing, and Bram could cook. If I’d met them the other way round I’d have been thin and deaf.'], { after: 'path', again: 'Arlo sang. Bram cooked. I sat down and enjoyed it.' }),
      topic('town', 'Have you lived here all your life?', ['So far. I went away once, to Sunscar. Lovely. Dry. Nobody knew when to be quiet. I came home on the next cart.'], { again: 'So far! Ask me again in ten years.' }),
      topic('sunny', 'Isn’t it sad, living by the graves?', ['Other towns put theirs outside the wall and don’t mention it. We say good morning to ours. I know which one I’d call sad.'], { from: { town: 'People do ask me that.' } }),
      topic('ring', 'How did your mother know the ring?', ['Her mother, and hers. Nobody could remember what it was for. We only knew you mustn’t lose half of it. That’s most of what mothers are for.'], { when: { quest: 'still-here' } }),
      topic('low', 'Why is the low path so wet?', ['It’s been weeping since Morrigan sat down in the Hollow. Ground knows when there’s a bad guest in the house.'], { when: grieving }),
      topic('after', 'Is the low path safe now?', ['Bone dry. I walked it in my slippers, dear. I’d been careful for forty years, and it turned out I was quite good at it.'], { when: atRest }),
      topic('rift', 'Would you go through the Rift, Hester?', ['At my age you don’t go through doors unless there’s a chair on the other side. Go and look for a chair, dear. Then come and tell me.'], { ...news(open), again: 'Did you find a chair? With arms?' }),
      topic('been', 'There was a chair. It had arms.', ['…Did it, now. Well. Don’t tell Ode, he’ll want me to fill in something. I’ll get my good shoes.'], { ...news(been), again: 'I’ve got the shoes on. I’m only waiting for a dry day.' }),
    ] },
    t4gate: { back: 'Welcome in. You were expected. Everybody is.', still: 'In, out, or leaning? Leaning’s fine.', bye: 'There’ll be a lamp here when you come back.', brief: 'On you go. Lamp’s lit.', topics: [
      topic('lamp', 'Do you light that lamp every night?', ['Every night since I got the job. If it’s lit, somebody’s expected. If somebody’s expected, they turn up. It works out better than you’d think.'], { again: 'Lit. You’re expected. See how it works?' }),
      topic('missed', 'Has it ever gone out?', ['Once, in a storm. I stood here and held up a match. And then another match. A woman walked in at the ninety-first.'], { after: 'lamp' }),
      topic('ways', 'Where do the roads go?', ['North, past the Hollow, and it’s a long way to Neon Harbor. Willowmere’s nearer. If you smell turnips you’re on the right road.'], { from: { missed: 'You’ll want to know the roads, in the dark.' }, again: 'North for the harbor. Turnips for Willowmere.' }),
      topic('hollow', 'How bad is the Hollow?', ['People go in talking and come out whispering. Take food. Take somebody louder than you are.'], { when: grieving }),
      topic('after', 'Do more people come through now?', ['Visitors! With a map! One asked me what there is to DO here. I said, well, you could sit down. She stayed a week.'], { when: atRest }),
      topic('rift', 'Do you get people asking for the Rift?', ['All day. I point at the road, I say “north, turnips, big purple hole.” Then I light a second lamp, in case they come back the long way.'], { ...news(open), again: 'North, turnips, big purple hole. You can’t miss it.' }),
      topic('been', 'I went through. Your lamp was lit.', ['…You could see it from THERE? Right. I’m getting a bigger lamp.'], { ...news(been), again: 'It’s on order. It’s enormous.' }),
    ] },
    'int:4:house0res': { back: 'Mind the dust. It’s mostly other people’s names.', still: 'Still here. Good. Hold this end.', bye: 'I’ve got your name written down. For a mug! For a mug.', brief: 'Quick visit. I’ll put “briefly”.', topics: [
      topic('carve', 'What’s the hardest word to carve?', ['“Forever.” Two Rs and two Es, and you start thinking about it halfway. I once had to go for a walk in the middle of “forever”.'], { again: 'Still “forever”. I take a flask.' }),
      topic('mistake', 'What if you make a mistake?', ['There’s one up there that says BELOVED HUSBAND AND FARTHER. She said leave it. She said he always was.'], { after: 'carve' }),
      topic('pumpkin', 'Why the pumpkins?', ['They’re soft, they’re orange, and nobody cries. I do one after every stone. It’s like a biscuit after medicine.'], { from: { mistake: 'You need something for your hands, after that.' }, again: 'One stone, one pumpkin. It keeps me level.' }),
      topic('busy', 'Has it been busy lately?', ['Since Morrigan? I’ve worn out three chisels. I’d like to be a man who wears out no chisels.'], { when: grieving }),
      topic('after', 'What are you carving, now it’s quiet?', ['House signs! Mugs! A duck for young Ashling. She said to make it frightening. I’ve given it eyebrows.'], { when: atRest }),
      topic('rift', 'What would you carve for the Rift?', ['I went to measure it. Couldn’t find the edge. So I’ll do a little stone for beside it. MIND THE STEP. That’s always true.'], { ...news(open), again: 'MIND THE STEP. I’m on the second M.' }),
      topic('been', 'I did mind the step. It helped.', ['Did it? …Nobody’s ever told me one of mine helped. They’re not usually in a position to. Thank you.'], { ...news(been), again: 'It helped, you said. I wrote that down.' }),
    ] },
    'int:4:house1res': { back: 'Sit, sit. There’s a slice with your name on it. I’ve iced it.', still: 'More? That’s what I like to hear.', bye: 'Take one for the road. Take one for the gate, too.', brief: 'Not even a bun? Take a bun.', topics: [
      topic('bake', 'What’s that wonderful smell?', ['Seed cake. It’s for a wake at four. They’ll say they can’t eat a thing. Then somebody tells a story, and it’s gone in ten minutes.'], { again: 'Seed cake again. It’s always seed cake at four.' }),
      topic('secret', 'What’s your secret ingredient?', ['You bake it for the person who isn’t there. Then everyone who IS there can taste them. That, and a lot of butter.'], { after: 'bake' }),
      topic('mushrooms', 'Do you cook with the local mushrooms?', ['The ones from the left basket. The stall’s very clear. There’s a third basket, with no label. That’s for the raven. Don’t ask him, either.'], { from: { secret: 'And I’ll tell you what I don’t use.' }, again: 'Left basket. LEFT.' }),
      topic('tired', 'Don’t you get tired of wakes?', ['I get tired of not having anything else to bake for. I’ve got a tin shaped like a star in that cupboard. It’s never been out.'], { when: grieving }),
      topic('after', 'Did you ever use the star tin?', ['Twice this week! A birthday, and a girl from under the hill who’d never had a cake. She ate it with her eyes shut.'], { when: atRest }),
      topic('rift', 'Would you send a cake through the Rift?', ['I’ve thought about it. You don’t turn up at a new neighbor’s with your hands empty. What do they like? Find out what they like.'], { ...news(open), again: 'Have you found out what they like? Nuts? Everybody’s funny about nuts.' }),
      topic('been', 'They looked like they’d enjoy a cake.', ['Then that’s settled. I’ll do two. One plain, in case. You’ll carry it level, won’t you, dear? Both hands.'], { ...news(been), again: 'Both hands, mind. Level.' }),
    ] },
  };

  const key = (id, part) => `talk:${id}${part ? ':' + part : ''}`;
  const has = id => Object.hasOwn(people, id);
  const knows = (state, id, part) => !!state.ws?.keys?.[key(id, part)];
  function remember(state, id, part) { ((state.ws ??= {}).keys ??= {})[key(id, part)] = 1; }
  /** Where the town stands with the portal: before it, open, or used. */
  function rift(state) {
    const P = root.AVUniverseProgression, Q = root.AVWorldQuests;
    if (!P.portalFormed(state)) return 'before';
    return [...Q.byUniverse.keys()].some(u => Q.visited(u, state)) ? 'been' : 'open';
  }
  function fits(when, state) {
    if (!when) return true;
    if (when.rift) { const now = rift(state); if (when.rift === 'open' ? now === 'before' : now !== when.rift) return false; }
    if (when.held && root.AVTownLife.holds({ cleared: when.held }, state)) return false;
    return root.AVTownLife.holds(when, state);
  }
  const find = (id, part) => people[id].topics.find(t => t.id === part);
  /** The first words of a talk. usual: what this person says anyway (js/town_life.js), news about the hero's deeds included; at once: they have only just spoken.
   *  Returns { lines, topic }: topic is set when they bring something up themselves, so its follow-ups are offered. */
  function open_(id, state, { usual = [], atOnce = false } = {}) {
    const who = people[id], met = knows(state, id), fresh = usual[0] && !knows(state, id, 'said:' + usual[0].slice(0, 24));
    const told = [...who.topics].reverse().find(t => t.news && fits(t.when, state) && !knows(state, id, t.id));
    if (told) { // the latest about the portal is what everybody wants to talk about; older news about it is no longer news
      for (const t of who.topics) if (t.news && fits(t.when, state)) remember(state, id, t.id);
      remember(state, id); return { lines: told.lines.slice(), topic: told.id };
    }
    remember(state, id);
    if (!met || fresh) { if (usual[0]) remember(state, id, 'said:' + usual[0].slice(0, 24)); return { lines: usual.length ? usual.slice() : [who.back], topic: null }; }
    return { lines: [atOnce ? who.still : who.back], topic: null };
  }
  /** What the player can say now: follow-ups to the topic just discussed first, then what was never asked, then the rest. [{ id, ask, heard, follow }] */
  function choices(id, state, last, most = 5) {
    const rows = people[id].topics.filter(t => t.id !== last && fits(t.when, state) && (!t.after || t.after === last)).map(t => ({ id: t.id, ask: t.ask, heard: knows(state, id, t.id), follow: !!t.after }));
    const lead = part => people[id].topics.some(t => t.after === part && fits(t.when, state) && (!knows(state, id, t.id) || lead(t.id))); // something under it was never asked
    const rank = r => r.heard ? lead(r.id) ? 2 : 3 : r.follow ? 0 : 1;
    return rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j).slice(0, most).map(([r]) => r);
  }
  /** Ask about a topic: the answer, which remembers what was asked before and what the talk was just about. */
  function ask(id, part, state, last) {
    const t = find(id, part), heard = knows(state, id, part), lead = !heard && t.from?.[last];
    remember(state, id, part);
    return heard && t.again ? [t.again] : [...(lead ? [lead] : []), ...t.lines];
  }
  /** The goodbye: another one when nothing was asked. */
  const leave = (id, asked) => asked ? people[id].bye : people[id].brief;

  root.AVTownTalk = { people, has, rift, fits, open: open_, choices, ask, leave, key };
})(typeof window !== 'undefined' ? window : globalThis);
