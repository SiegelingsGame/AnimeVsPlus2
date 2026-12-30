/* Conversations with the people of Willowmere: what they can be asked, what follows from it, and what they remember.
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
