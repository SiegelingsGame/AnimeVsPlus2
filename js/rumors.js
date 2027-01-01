/* What people have heard about hidden rooms (js/secret_rooms.js): who knows what, and what they say once you have found it.
 * Pure data and small lookups (runs in Node). js/game.js offers the reply, js/explore.js shows it with "Where is…?".
 * {way} becomes the direction from where the speaker stands ("a short walk north of here"), so a hint never points the wrong way.
 * Memory is state.ws.keys['rumor:<npc>:<secret>'] (times told) and the same with ':found' (thanked).
 * Godot: export RUMORS as a Resource; next/tell become methods on a Rumors autoload. */
(function (root) {
  'use strict';
  const rumor = (secret, lines, found) => ({ secret, lines: [].concat(lines), found });

  // Keyed by the person's id. A rumor names the place and what to look at, never the prize. tools/test_rumors.js checks them.
  const RUMORS = {
    // ---- Willowmere
    t0n0: [
      rumor('burrow_kennel', ['There’s a cave {way}, Burrow Hollow. I sheltered there once, and something whined at me from behind the back wall.', 'Solid rock, I thought. But the rock had a crack in it, and the crack had a light in it.'], 'So it was a dog! I’ve been telling people it was the wind. I’ll have to go round and correct them.'),
      rumor('founders_room', ['The Guild never buys firewood. I’d know, my cart brings everybody’s. Yet there’s always a fire in that hearth.'], 'A whole room behind the Guild fire? And there I was offering them a discount on logs.'),
    ],
    t0n1: [
      rumor('hobbs_den', ['Hobb says his wardrobe is full of coats, dear. He owns one coat. He’s wearing it.', 'Look at those doors with your own eyes, close up. Light has no business under a wardrobe.'], 'You found where he goes when it’s quiet. Don’t tell him it was me. He knows it was me.'),
      rumor('letties_nook', ['Lettie walks to her bookcase every evening, and then I don’t hear her walk back.'], 'So that’s where the footsteps go. Thank you, dear. It was spoiling my evenings.'),
    ],
    t0n2: [
      rumor('sealed_stacks', ['I delivered a parcel to the Arcana marked FOR THE SEALED STACKS. The Arcanist went bright red and said there’s no such thing!', 'But I saw a bookcase there with light between the books. It looked different right up close.'], 'I KNEW it! There IS such a thing! I’m going to deliver there. Properly. With a knot.'),
      rumor('remedy_store', ['One of the jars at the Item Shop is painted on! I tried to pick it up. Reed says I’m not to touch the potion shelf now.'], 'It was a DOOR? I was so close! I had my hand on it!'),
    ],
    t0n3: [
      rumor('founders_room', ['Stand by the hearth in the Guild and hold your hand out. No heat. I’ve reported it twice.', 'The Guildmistress told me to stop inspecting her fireplace. That’s not a no.'], 'Behind the hearth. I’ll put it in the tally under “told them so”.'),
      rumor('kings_archive', ['I had a patrol {way} once, at Shattered Pier. There’s a ruined archive by the water, with an old king’s seal on the floor.', 'The scratches on the stone stop at a bookcase. Furniture that heavy doesn’t move without a reason.'], 'You went all the way to Shattered Pier? Then I can finally close that report.'),
    ],
    t0n4: [
      rumor('remedy_store', ['The Item Shop orders more jars than that shelf could ever hold. I carry them in. So where do they go?', 'I’d take a good close look at the potion shelf, if the shopkeeper weren’t watching me.'], 'A back store! No wonder. I’ve carried two hundred jars into that shop and seen thirty.'),
      rumor('letties_nook', ['I bring Lettie a new book every week. Her bookcase never gets any fuller.'], 'She reads them in there? I’d do the same. I’ll start leaving biscuits with the books.'),
    ],
    t0gate: [
      rumor('burrow_kennel', ['The miners at Burrow Hollow, {way}, won’t dig near one wall. They say it’s been put there, not grown there.'], 'So the wall was a door. I’ll tell the miners. They’ll pretend they knew.'),
      rumor('copperwell_hide', ['A trader kept coming through here with empty carts and full pockets. He always slept at Copperwell, {way}.', 'Same house each time. He was very fond of the bookcase, for a man who couldn’t read.'], 'A smuggler, in Copperwell! And I waved to him every week.'),
    ],
    'int:0:house0res': [
      rumor('letties_nook', ['Lettie next door has a bookcase she dusts on one side only. I noticed because I notice things. I’m resting, not blind.'], 'Good for her. Everybody needs a door nobody knocks on.'),
      rumor('tidal_locker', ['I fished with a shipwright once. He kept a store at Tidal Marsh, {way}, and he never let me lean on the bookcase.', 'He said it was load-bearing. It was a bookcase.'], 'He’d have liked you. He’d have charged you as well.'),
    ],
    'int:0:house1res': [
      rumor('hobbs_den', ['I’ve mended Hobb’s one coat eleven times. So what’s that great wardrobe of his for?', 'There’s a draught under its doors, too. It smells of the river.'], 'A fishing den! That explains the knees on those trousers.'),
      rumor('lantern_spark', ['My cousin lives in Lantern End, {way}. One of the houses there has a clock that never ticks, and nobody will say why.'], 'I’ll write to my cousin tonight. She’s going to be furious she never looked.'),
    ],

    // ---- Sunscar
    t1n0: [
      rumor('blackstone_vault', ['No caravan stops at Blackstone Ruins, {way}. The camels won’t. But I met a man who came back from there rich.', 'He said to read the archive’s shelves from the side, not the front. Then he bought my best camel.'], 'Then he was telling the truth. I should have asked more for the camel.'),
    ],
    t1n1: [
      rumor('ember_stacks', ['Our Arcana lists ninety-one scrolls on fire. I have counted the shelves. There are sixty.', 'One bookcase is warm to the touch. I suggest you look at it closely, and don’t tell them who sent you.'], 'Thirty-one scrolls behind a bookcase. I do so enjoy being right.'),
      rumor('glassfire_lab', ['Glass like ours is made in only one other place: Glassfire Seam, {way}. An alchemist worked in the mine there.', 'Nobody ever found his workshop. They did find a wall with fresh mortar.'], 'You stood in his workshop? What did the furnace look like? No, wait. Let me get my slate.'),
    ],
    t1n2: [
      rumor('blackstone_vault', ['We lost a patrol’s pay chest at Blackstone Ruins, {way}. The tracks go into the archive and stop at a bookcase.'], 'So it was a vault all along. Keep the pay. That patrol retired years ago.'),
    ],
    t1n3: [
      rumor('millstone_cell', ['When I was a boy they walled a man up in Millstone Cut, {way}. Or they walled up what he stole. The story changes.', 'The wall doesn’t. It’s cracked now, and I’m told it shines.'], 'Only a dagger, was it? Good. I always preferred that version.'),
      rumor('bashirs_clinic', ['Bashir makes bells, and yet people go in with a limp and come out without one. Ask yourself what’s behind that clock.'], 'A healer’s room. I thought as much. My knee says thank you.'),
    ],
    t1n4: [
      rumor('bashirs_clinic', ['Bashir’s clock always says the same time. I told him it was broken and he said, “Good.”', 'Who says that about a clock?'], 'Behind the clock! So THAT’S why he never fixed it.'),
    ],
    'int:1:house0res': [
      rumor('ember_stacks', ['The Arcana wall behind the books is hotter than my kitchen. My husband used to dry his socks on it.'], 'I’d wondered what was back there. He always said it was the good socks wall.'),
    ],
    'int:1:house1res': [
      rumor('velvet_room', ['I sold a bell to a house in Broken Caldera, {way}. Small order. The bell was for a door, they said, but the house had only the one, and it had a bell.', 'They hung it inside a wardrobe.'], 'Blue all over, you say? And did the bell sound right? Good. That’s all I wanted to know.'),
    ],

    // ---- Rimehold
    t2n0: [
      rumor('frostvein_tomb', ['You can see down through the ice at Frostvein Hollow, {way}. There’s a hall down there. It isn’t a cave, it’s got corners.', 'I found no way in, only a cracked wall with cold light coming through.'], 'A tomb. Then I’ll fish somewhere else, out of manners.'),
    ],
    t2n1: [
      rumor('odas_larder', ['Oda never buys meat in winter and never runs out. And that wardrobe has frost on the handles, indoors, beside a fire.'], 'A cold larder! She might have said. I’ve been lending her salt for twelve years.'),
      rumor('hunters_wall', ['My uncle hunted at Silverleaf Grove, {way}. The house still stands. He hung his best kill behind the wardrobe, where my aunt wouldn’t see it.'], 'It was an axe, and not a kill? Then he lied to both of us. That’s Uncle.'),
    ],
    t2n2: [
      rumor('pinewatch_roost', ['The crows at Pinewatch, {way}, carry messages. I’ve watched them land on a roof there and not come off again.', 'Somebody lets them in. I’d start with the house that has too much wardrobe for one coat.'], 'A messenger roost. Right. I’ll stop shooing them off the wall.'),
    ],
    t2n3: [
      rumor('odas_larder', ['I hid in Oda’s wardrobe once and my nose nearly froze off! Wardrobes aren’t meant to be colder than OUTSIDE.'], 'I was in the secret and I didn’t even KNOW it was the secret!'),
    ],
    t2n4: [
      rumor('frozen_stacks', ['The Arcana here lost a third of its library in the great freeze. “Lost”, note. Not “ruined”.', 'If I had to look, I’d look very closely at a bookcase that has no dust on it.'], 'Intact? All of it? Forgive me. I need to sit down in the snow for a moment.'),
      rumor('glassfire_lab', ['An alchemist wrote to this town for forty years from Glassfire Seam, {way}. The mine is mapped. His workshop isn’t on it.', 'He signed every letter “from behind the wall”. I had taken it for a joke.'], 'He meant it literally. Forty years of letters, and not one of us thought to ask.'),
    ],
    'int:2:house0res': [
      rumor('hunters_wall', ['I made a runner for a hunter at Silverleaf Grove, {way}. He paid me from inside his wardrobe. Leaned in, came out with gold.'], 'I knew no coat had pockets that deep.'),
    ],
    'int:2:house1res': [
      rumor('tidewater_pool', ['I took this boat to Tidewater Grotto once, {way}, before she was a house. There’s singing in that cave, behind the rock.', 'My wife says I imagined it. My wife wasn’t there. The wall was cracked and it glowed like a pearl.'], 'So there WAS singing. Would you mind telling my wife? Slowly, if you can.'),
    ],

    // ---- Neon Harbor
    t3n0: [
      rumor('tidal_locker', ['A shipwright retired to Tidal Marsh, {way}. Runs in the family, that store. He shipped himself a whole figurehead and it never got unpacked.', 'I carried it in. He had me leave it by the bookcase and go.'], 'You saw the figurehead? I’ve still got the splinter from it.'),
      rumor('tidewater_pool', ['Boats go quiet passing Tidewater Grotto, {way}. There’s a pool in there behind a cracked wall, they say, and somebody lives in it.'], 'A princess. In a pool. I’ll tell the crew, and they’ll say I’ve been drinking.'),
    ],
    t3n1: [
      rumor('sooks_workshop', ['I hear a little motor running at Grandpa Sook’s, and it isn’t a radio. It barks.', 'He keeps the manuals on the bookcase, and he’s never once opened a manual.'], 'It DID bark! Does it eat noodles? I’ve always got some left over.'),
    ],
    t3n2: [
      rumor('neon_stacks', ['The Arcana’s back wall is two meters thicker on the plans than it is inside. I check plans. It’s a long shift.', 'It’s behind a bookcase. The one with light coming through it that nobody mentions.'], 'Two meters. I’ll file that as solved, and nobody will read it.'),
    ],
    t3n3: [
      rumor('saltgrave_deep', ['The sea took a whole hall at Saltgrave, {way}. The mine at Saltgrave Hollow broke through to it, and they sealed the wall in a hurry.', 'You can’t seal the sea. That wall will have cracked by now.'], 'Still standing, down there in the dark? Good. I like to hear of something the tide didn’t win.'),
      rumor('sooks_workshop', ['Sook and I built things, once. He told me he’d put all that away. He didn’t say where. He just looked at his bookcase.'], 'He kept it, then. The old fool. I’m glad.'),
    ],
    t3n4: [
      rumor('neon_stacks', ['Everyone thinks the Pulse Club’s got the secret room. Wrong! It’s the Arcana. You can hear the bass bounce off it.'], 'Told you! Best ears in the harbor.'),
      rumor('skyrest_hollow', ['My friend from Skyrest, {way}, says there’s a fireplace in a house there that you can put your hand IN.', 'She didn’t get burned. She got told off.'], 'You put your hand in it too, right? Everyone puts their hand in it.'),
    ],
    'int:3:house0res': [
      rumor('saltgrave_deep', ['I dived off Saltgrave once, {way}. Saw windows. Underwater. The dry way in is through Saltgrave Hollow, if you can find the wall that gives.'], 'So those were windows! I never went back down to check. I’m not sorry.'),
    ],

    // ---- Gloamhaven
    t4n0: [
      rumor('quiet_archive', ['There is an archive in the Ashen Orchard, {way}. Every name I’ve ever carved is written there already. I went once. I didn’t look myself up.', 'One of the bookcases breathes. That’s the only way I can put it.'], 'Was my name there? No. Don’t say. It’s a nice evening.'),
      rumor('weeping_page', ['The stones cry at Weeping Vault, {way}. They walled up a book in the mine there. Not because it was valuable.'], 'You’ve read it? Then close it, and wash your hands, and have some supper.'),
    ],
    t4n1: [
      rumor('grave_stacks', ['The Arcana has a shelf we were asked to bless and never to open. I blessed it. I also saw candlelight between the books.'], 'A shrine, then. I’m glad it was a shrine. I’d imagined much worse.'),
    ],
    t4n2: [
      rumor('reapers_archive', ['Somebody walks out of the Forgotten Ruins, {way}, with a sword as long as I am. I’ve never seen them walk in.', 'There’s an archive there. If there’s another way through it, it’ll be behind the shelves.'], 'You’ve got the sword? Then who have I been saluting?'),
    ],
    t4n3: [
      rumor('midnight_room', ['Nan Tully’s clock doesn’t tick. I sat next to it for a whole wake. I think it’s holding its breath.'], 'I told you it wasn’t a clock! Well, I told the cat.'),
      rumor('reapers_archive', ['They say Death keeps his books in the Forgotten Ruins, {way}. There’s a gap in the shelves with a light in it. I’m not going. You can go.'], 'Were they in order? I bet he keeps them in order.'),
    ],
    t4n4: [
      rumor('midnight_room', ['Turn Nan Tully’s clock to midnight and you’ll see why she serves cake at four. I’ll say no more. I’ve said it all.'], 'And did you wipe your feet? Good. She’d never forgive me.'),
      rumor('weeping_page', ['My second husband dug at Weeping Vault, {way}. He said one wall was newer than the rest, and he came home early that day. He never came home early.'], 'So that was the wall. He was a sensible man, my second. The first would have opened it.'),
    ],
    'int:4:house0res': [
      rumor('grave_stacks', ['I cut a small stone for the Arcana. No name on it, only an arrow. They’ve set it into the wall behind a bookcase.'], 'Did the arrow line up? It did? I was worried about that arrow.'),
    ],

    // ---- Starfall Sanctum
    t5n0: [
      rumor('velvet_room', ['I drew a chart that wouldn’t close. It pointed at a house in Broken Caldera, {way}. A wardrobe, of all things.', 'The stars are rarely so specific. I thought somebody ought to know.'], 'A blue room between one door and the next. Yes. That closes the chart.'),
    ],
    t5n1: [
      rumor('sanctum_ashes', ['I swept the Guild hearth as a penance. There were no ashes. There’s a fire in it day and night, and no ashes.'], 'Under it! And I spent a month looking for the ash bucket.'),
    ],
    t5n2: [
      rumor('skyrest_hollow', ['Skyrest lies {way}. I sheltered there on my first watch, beside a fire that gave no warmth. I was too proud to mention it.'], 'So it wasn’t only me. Nineteen years I’ve been thinking I had a fever.'),
    ],
    t5n3: [
      rumor('star_stacks', ['There’s a star stuck behind the books in the Arcana! You can see it shining through! Nobody believes me because of the last time.'], 'I was right! That’s one. That’s one time I was right!'),
    ],
    t5n4: [
      rumor('star_stacks', ['The Arcana’s catalog lists a room by the hour instead of the shelf. It took me a decade to see that this was not a mistake.', 'Look for a bookcase with light where there should be wall.'], 'Splendid. Now I can return a book I borrowed from there. Next year, I think.'),
      rumor('sanctum_ashes', ['The Guild hearth here is older than the Guild. So who lit it? I’d put the question to the hearth.'], 'So the hearth answered. At my age I’m only ever surprised by the polite ones.'),
    ],
    'int:5:house1res': [
      rumor('frostvein_tomb', ['I buy clear ice from Frostvein Hollow, {way}, for lenses. One wall there bends light the wrong way. There’s a hollow behind it.'], 'A tomb! And I’ve been grinding its front door into spectacles.'),
    ],

    // ---- the villages
    'village:copperwell:giver': [
      rumor('copperwell_hide', ['Olan’s house was a smuggler’s before it was his. He’ll tell you the bookcase came with it. He won’t tell you why it’s bolted down.'], 'You found the hide! Olan owes me a bucket. We had a bet on it.'),
      rumor('millstone_cell', ['Water goes missing in Millstone Cut, {way}. It runs up to a wall and through it. Rock doesn’t drink.'], 'A cell. So that’s where the water went. I’ll mark it on the well chart.'),
    ],
    'village:pinewatch:giver': [
      rumor('pinewatch_roost', ['There are feathers under Edda’s wardrobe. Black ones. She says it’s an old coat.'], 'Messenger crows! I’ve been feeding those birds for years, and nobody told me they were working.'),
      rumor('frostvein_tomb', ['Mind Frostvein Hollow, {way}. My dog sat down in front of a cracked wall there and wouldn’t leave until I bowed.'], 'A tomb. Good dog. I’ll tell him.'),
    ],
    'village:switchback:giver': [
      rumor('switchback_cache', ['I measured every building in Switchback. The Item Shop is a whole room longer outside than in.', 'It’s behind the potion shelf. I’ve left it off the map, but I haven’t left it off my mind.'], 'There! Three meters by four. I’ll put it on the map in pencil.'),
    ],
    'village:lantern-end:giver': [
      rumor('lantern_spark', ['The lamplighter before me lived where Bess lives now. He left behind a clock with no works in it. I looked. There’s only a gap, and a glow.'], 'You found his room. Was the little lamp still lit? He’d be so pleased.'),
    ],
    'village:skyrest:giver': [
      rumor('skyrest_hollow', ['Birds won’t nest on Jin’s chimney, and it’s the best chimney in Skyrest. No smoke, no heat. Look into that hearth and tell me it’s a fire.'], 'A spirit hollow, under Jin’s house. That explains the birds. And Jin.'),
    ],
  };

  const has = id => Object.hasOwn(RUMORS, id);
  const key = (npc, secret, part) => `rumor:${npc}:${secret}${part ? ':' + part : ''}`;
  const told = (state, npc, r) => state.ws?.keys?.[key(npc, r.secret)] || 0;
  const isFound = (state, r) => !!state.ws?.discovered?.[root.AVSecretRooms.flag(r.secret)];
  /** What this person would say next, or null: { kind: 'found', rumor } to thank the player once for a place they told about,
   *  else { kind: 'rumor', rumor, heard }: places never mentioned first, then the one told least often. Found places are never told. */
  function next(npc, state) {
    if (!has(npc)) return null;
    const rows = RUMORS[npc], thank = rows.find(r => told(state, npc, r) && isFound(state, r) && !state.ws.keys[key(npc, r.secret, 'found')]);
    if (thank) return { kind: 'found', rumor: thank };
    const [first] = rows.filter(r => !isFound(state, r)).sort((a, b) => told(state, npc, a) - told(state, npc, b));
    return first ? { kind: 'rumor', rumor: first, heard: told(state, npc, first) > 0 } : null;
  }
  /** Say it, and remember that it was said. here: the id of the map they stand on. */
  function tell(npc, state, here) {
    const now = next(npc, state); if (!now) return [];
    const keys = (state.ws ??= {}).keys ??= {}, { rumor: r } = now;
    if (now.kind === 'found') { keys[key(npc, r.secret, 'found')] = 1; return [r.found]; }
    keys[key(npc, r.secret)] = told(state, npc, r) + 1;
    return r.lines.map(l => l.replace('{way}', () => way(here, r.secret)));
  }
  /** Where a secret is on the world map: a mine by its door, anything else by its house or town. */
  function spot(secret) {
    const { host } = root.AVSecretRooms.SECRETS[secret];
    if (!host.startsWith('cave:')) return root.AVJournal.worldSpot(host);
    const [x, y] = root.AVWorldCaves.CAVES[host.slice(5)].at; return { x, y };
  }
  /** "a short walk north of here", "north of here" or "far to the north", from the map the speaker stands on. */
  function way(here, secret) {
    const T = root.AVData.WORLD_HUD.talk, from = root.AVJournal.worldSpot(here), to = spot(secret), dx = to.x - from.x, dy = to.y - from.y;
    const dir = T.dirs[['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]], far = Math.hypot(dx, dy);
    const { ways } = T.rumor; return ways.find(w => far <= (w.upTo ?? Infinity)).say.replace('{dir}', dir);
  }

  root.AVRumors = { RUMORS, has, next, tell, spot, way, key };
})(typeof window !== 'undefined' ? window : globalThis);
