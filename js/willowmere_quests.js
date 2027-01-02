/* Side quest chains. Willowmere’s nearby sites use walking distance from the town gate.
 * The other main towns' quests join these tables from js/town_quests.js. */
(function (root) {
  'use strict';

  const givers = {
    holt: { npc: 't0n3', name: 'Guard Holt' },
    bram: { npc: 't0n0', name: 'Farmer Bram' },
    wren: { npc: 't0n1', name: 'Old Wren' },
    pip: { npc: 't0n2', name: 'Pip' },
    maren: { npc: 't0n4', name: 'Maren' },
    quartermaster: { name: 'Quartermaster Reed', sprite: 'npc_captain', x: 16, y: 5,
      lines: ['Everything that leaves my stores goes in the ledger. Everything that comes back wet goes by the fire.', 'If anyone offers you a blade with Willowmere’s seal, ask where they got it.'] },
    tracker: { name: 'Scout Tessa', sprite: 'npc_guard', x: 19, y: 17,
      lines: ['Tracks on a dry road tell you who was moving fast. Soft ground tells you what they were carrying.', 'If you take the north trail, mind the mud where it bends.'] },
    binder: { name: 'Spiritkeeper Neri', sprite: 'npc_librarian', x: 23, y: 9,
      lines: ['I light one lamp in the doorway before dawn. The little spirits know they can warm themselves there.', 'In the grove, wait for the wind to settle before you speak. It gives everything else a chance to listen.'] },
    broker: { name: 'Broker Elwin', sprite: 'npc_merchant', x: 23, y: 18,
      lines: ['A good broker learns who’s missing a delivery before asking who has something to sell.', 'If Maren is looking for me, tell her I’m still checking the ledgers.'] },
    rill: { name: 'Water Steward Rill', sprite: 'npc_farmer', map: 'village:copperwell', x: 6, y: 11,
      lines: ['Each district keeps its own water marks. A bucket means anyone may draw a skin.', 'We cover our reserve so the sand stays out. Most travelers walk right past it.'] },
    kest: { name: 'Sledrunner Kest', sprite: 'npc_fisherman', map: 'village:pinewatch', x: 18, y: 15,
      lines: ['Between storms, we send sleds south with pine pitch and wool.', 'When snow covers the markers, I listen for the bells. You can hear the low one a bend away on a clear day.'] },
    vela: { name: 'Dispatcher Vela', sprite: 'npc_scholar', map: 'town:3', x: 22, y: 11,
      lines: ['I keep the freight routes for Neon Harbor. A good road report is worth more to me than a fast cart.', 'The dock crews paint the loading bays by route so nobody has to read a ledger in the rain.'] },
  };

  const trail = (label, distance, lore) => ({ kind: 'clue', label, distance, lore });
  const town = (label, x, y, lore) => ({ kind: 'clue', label, x, y, lore });
  const road = (label, x, y, lore) => ({ kind: 'clue', label, world: { x, y }, lore });
  const fight = (label, distance, level, enemies) => ({ kind: 'fight', label, distance, level, enemies });
  const cache = (label, distance, lore, item, count = 1) => ({ kind: 'cache', label, distance, lore, item, count });
  const shop = (label, distance, lore, stock) => ({ kind: 'shop', label, distance, lore, stock });
  const quest = (name, giver, requires, objectives, reward, start, after) => ({ name, giver, requires, objectives, reward, start, ...(after && { after }) }); // `after`: a point of the story it waits for (`met` in available)

  const quests = {
    'road-watch': quest('Road Watch', 'holt', [], [
      fight('Northern road ambush', 7, 1, [{ name: 'Road Poacher', cls: 'FIGHTER', element: 'PHYSICAL' }]),
    ], { gold: 55 }),
    'broken-mileposts': quest('Broken Mileposts', 'holt', ['road-watch'], [
      trail('Splintered milepost', 13, 'The post was split with a blade. Its Willowmere arrow is missing, so travelers coming from the north would never see the fork.'),
      trail('Discarded road sign', 20, 'The missing arrow has been turned around and propped against a bank. From the road it points directly toward the poachers’ trail.'),
    ], { gold: 65 }),
    'missing-steel': quest('Missing Steel', 'quartermaster', ['road-watch'], [
      cache('Stolen supply crate', 18, 'Quartermaster Reed’s seal is still on the lid. Steel filings in the lining suggest the poachers sorted their haul here before moving the weapons.', 'potion'),
    ], { gold: 40, arms: 'Kunai' }),
    'last-roadblock': quest('The Last Roadblock', 'quartermaster', ['broken-mileposts', 'missing-steel'], [
      fight('Poacher roadblock', 32, 3, [{ name: 'Poacher Captain', cls: 'FIGHTER', element: 'SWORD' }, { name: 'Poacher Lookout', cls: 'RANGER', element: 'RANGED' }]),
    ], { gold: 125, titles: 'Bodyguard' }),

    'trampled-furrows': quest('Trampled Furrows', 'bram', [], [
      trail('Broken field fence', 9, 'The rails bent inward toward the crops. Coarse bristles caught in the wood match the boars that feed along the edge of the forest.'),
      trail('Fresh hoofprints', 15, 'The deepest prints turn back toward a damp hollow. Bram’s field is probably a feeding stop on the herd’s way to its wallow.'),
    ], { gold: 45 }),
    'boar-at-the-boundary': quest('Boar at the Boundary', 'bram', ['trampled-furrows'], [
      fight('Boar wallow', 21, 2, [{ name: 'Bristleback Boar', cls: 'MONSTROSITY', element: 'NATURE' }]),
    ], { gold: 75 }),
    'scouts-satchel': quest('The Scout’s Satchel', 'tracker', ['trampled-furrows'], [
      cache('Tessa’s trail cache', 24, 'Tessa tied the strap in a loop so another scout could open it one-handed. Her notes show where she lost sight of the herd.', 'herb', 2),
    ], { gold: 60, arms: 'Bow of Truth' }),
    'a-place-on-the-team': quest('A Place on the Team', 'tracker', ['boar-at-the-boundary', 'scouts-satchel'], [
      fight('Trailkeeper’s clearing', 30, 3, [{ name: 'Briar Stag', cls: 'MONSTROSITY', element: 'NATURE' }]),
    ], { recruit: 'tessa' }, undefined, 'boggrin'), // she would join: not offered before Boggrin is out of his cage (owner, 2027-01-01)

    'whispers-at-the-well': quest('Whispers at the Well', 'wren', [], [
      town('Wellside scratches', 14, 12, 'The cuts form a bell over three ripples. Old Wren used to chalk that sign when a night patrol was due to pass the well.'),
      town('Chalk beside the eastern lane', 24, 11, 'A faint white line leads away from the well. The small lantern drawn at its end matches the old path out of Willowmere.'),
    ], { gold: 45 }),
    'faint-lanterns': quest('Faint Lanterns', 'binder', ['whispers-at-the-well'], [
      trail('Fallen lantern', 12, 'The glass is cold, but there is fresh wax inside. Whoever came this way was carrying a votive light, like the ones Spiritkeeper Neri tends.'),
      trail('Ring of pale stones', 22, 'The pale stones face inward. One has been moved to leave a narrow entrance where someone recently stood and listened.'),
    ], { gold: 65 }),
    'borrowed-bell': quest('The Borrowed Bell', 'wren', ['whispers-at-the-well'], [
      cache('Bell keeper’s coffer', 17, 'A bell-shaped dip in the velvet is still clean. Whoever borrowed the bell left the keeper’s spirit orb tucked beneath the lining.', 'orb'),
    ], { gold: 65 }),
    'pact-in-the-grove': quest('Pact in the Grove', 'binder', ['faint-lanterns', 'borrowed-bell'], [
      fight('Spirit circle', 34, 4, [{ name: 'Grove Warden', cls: 'MAGE', element: 'NATURE' }]),
    ], { gold: 90, pets: 'Akamaru' }),

    'unmarked-parcel': quest('The Unmarked Parcel', 'pip', [], [
      town('Parcel delivery mark', 19, 19, 'The chalk mark repeats the knot on the parcel. A courier left this sign so the recipient could find the first drop.'),
      town('Second delivery mark', 20, 14, 'The second mark is a small lantern with its wick crossed out. It tells the next courier to make the handoff after the street lamps go dark.'),
    ], { gold: 45 }, town('Unmarked parcel', 12, 18, 'The parcel has no name, only a distinctive knot and a scrap of paper with two chalk symbols. Pip might recognize the delivery marks.')),
    'wax-seal': quest('The Wax Seal', 'maren', ['unmarked-parcel'], [
      trail('Discarded wax seal', 10, 'The broken seal carries a lantern stamped over a crescent. Maren uses plain wax, so this parcel came through a different courier.'),
      trail('Carved courier post', 19, 'The same lantern is carved on the side away from the road. A shallow arrow points down the quieter trail toward the cart.'),
    ], { gold: 70 }),
    'the-hidden-stall': quest('The Hidden Stall', 'broker', ['wax-seal'], [
      shop('The Lantern Cart', 27, 'From the road the cart looks abandoned. On this side a lantern-shaped seal hangs from the flap, and someone inside asks what supplies you need.', [{ item: 'herb', price: 20 }, { item: 'potion', price: 65 }]),
    ], { gold: 40, titles: 'Traveler' }),
    'couriers-payday': quest('Courier’s Payday', 'broker', ['the-hidden-stall'], [
      cache('Courier pay chest', 35, 'The ledger inside lists each completed handoff beside a wax impression. A sealed elixir was set aside for whoever finished the route.', 'elixir'),
    ], { gold: 150 }),

    'market-shortfall': quest('Market Shortfall', 'maren', [], [
      trail('Empty trade crate', 11, 'Maren’s tally is scratched on the side. The crate was pried open from the back while the merchant’s seal was still intact.'),
      trail('Wheel ruts off the road', 16, 'One wheel has a missing rim nail. The uneven track leaves the main road and runs toward a clearing used to unload carts.'),
    ], { gold: 55 }),
    'toll-collectors': quest('The Toll Collectors', 'holt', ['market-shortfall'], [
      fight('False toll station', 25, 3, [{ name: 'False Tollkeeper', cls: 'TANK', element: 'EARTH' }]),
    ], { gold: 90 }),
    'off-the-books': quest('Off the Books', 'broker', ['market-shortfall'], [
      shop('The Canvas Market', 29, 'The awning is made from patched wagon covers. The trader recognizes Maren’s tally and quietly points out the goods that came through here.', [{ item: 'orb', price: 95 }, { item: 'tent', price: 110 }]),
    ], { gold: 60 }),
    'market-charter': quest('A Market Charter', 'maren', ['toll-collectors', 'off-the-books'], [
      cache('Merchant strongbox', 37, 'The old charter is wrapped around the bottles. Its seal proves the merchants paid for passage long before the false toll station appeared.', 'potion', 2),
    ], { gold: 130, titles: 'E Rank Hunter' }),

    'roads-beyond-willowmere': quest('Roads Beyond Willowmere', 'holt', [], [
      trail('Westbound freight tag', 8, 'The tag is punched with Copperwell’s bucket mark. The well road carried Willowmere grain west before the carts stopped coming. Water Steward Rill is listed as the contact.'),
      trail('Northbound freight tag', 14, 'A pine sprig is pressed into the wax. Pinewatch used this route to send winter supplies south. Sledrunner Kest signed the last delivery.'),
    ], { gold: 50 }),
    'copperwell-cistern': quest('The Dry Cistern', 'rill', ['roads-beyond-willowmere'], [
      road('Cistern gauge peg', 213, 244, 'The silt line stops below the lower peg. The old cistern cannot water a whole caravan, but the copper arrow points toward a smaller, covered reserve.'),
      road('Covered reserve inlet', 210, 251, 'The inlet is clear, and the stone cover has kept the runoff clean. Rill can send carts that need water along this shorter road.'),
    ], { gold: 80 }),
    'pinewatch-whiteout': quest('The Whiteout Route', 'kest', ['roads-beyond-willowmere'], [
      road('Half-buried trail bell', 282, 264, 'Snow reaches the bell’s rim. Kest’s note says that when the lower bell falls quiet, sleds should climb to the windward ridge.'),
      road('Windward ridge pennant', 289, 263, 'The ribbon is stiff from wind, but the ridge itself has blown clear. The higher route is open even when snow buries the bell.'),
    ], { gold: 80 }),
    'harbor-freight-routes': quest('Two Roads to Neon Harbor', 'vela', ['copperwell-cistern', 'pinewatch-whiteout'], [
      town('Westbound loading mark', 20, 13, 'The quay uses Copperwell’s bucket mark to sort water barrels. Vela can direct carts to the covered reserve using Rill’s report.'),
      town('Northbound loading mark', 26, 10, 'The pine pennant identifies the winter platform. With Kest’s report, the harbor can send urgent freight by the ridge before the next storm.'),
    ], { gold: 150 }),
  };

  // NPC lines in offer, progress, and turn-in order.
  const dialogue = {
    'road-watch': [
      'Poachers have been stopping carts on the north road. I need someone to clear the ambush before the next delivery leaves. Will you go?',
      'I’m holding the next cart here. The poacher was last seen at the first bend north of town.',
      'That makes the north road safer for tonight. I’ll send the cart out while we still have daylight.',
    ],
    'broken-mileposts': [
      'The poacher may be gone, but travelers still miss the fork. Find the broken milepost and the sign that used to sit on it. I’d like to know where it was pointing.',
      'Check the splintered post and the discarded sign. One might explain why the other was moved.',
      'They turned our own sign against us. I’ll set a new post where the fork can be seen from both ways.',
    ],
    'missing-steel': [
      'My supply crate went missing on the north road. Find the box with my seal on it and see what the poachers left behind.',
      'Look for a crate with the garrison seal. I count what comes back, even if all you find is the box.',
      'Steel filings in the lining? Then they sorted the blades before moving on. Keep this kunai from our reserve.',
    ],
    'last-roadblock': [
      'Holt’s report and your crate give us a good lead. There’s a poacher captain farther up the road. Break up his roadblock and I can reopen the route.',
      'The captain still holds the far stretch of the road. Clear it before we send loaded carts through.',
      'The wagons can leave together now. I’ve entered you on the town roll as a Bodyguard.',
    ],
    'trampled-furrows': [
      'Something has torn through my fence and flattened two rows of beans. Check the broken rails and follow the tracks. I’d like to mend the fence before it comes back.',
      'Have a look at the rails and the prints. I need to know which side to brace when I rebuild.',
      'Boars from the damp hollow. Right, I’ll brace the fence from this side and warn the neighbors.',
    ],
    'boar-at-the-boundary': [
      'Those prints led back to a wallow. The bristleback is still close enough to tear up the fields again. See if you can drive it off.',
      'The wallow is farther along the same trail. Give the boar room until you’re ready for it.',
      'I heard the squealing from here. I can get back to planting without stopping every time the fence shakes.',
    ],
    'scouts-satchel': [
      'I left a satchel on the trail when the boars doubled back. Look for the strap I tied in a loop. There are field notes in it I’d like to see again.',
      'The satchel is off the main track. Take the herbs if you find it. I only need my notes.',
      'There’s the turn I missed. Thanks for bringing the notes back. Take my spare bow on your next trip.',
    ],
    'a-place-on-the-team': [
      'The trailkeeper’s clearing is still blocked by a briar stag. If you’re going that way, clear a path. I’d like to see what we could do with a whole route open.',
      'Give the clearing a wide approach. The stag can hear you long before you see the antlers.',
      'You’ve walked that trail as often as I have now. If you’ll have me, I’d like to join your company.',
    ],
    'whispers-at-the-well': [
      'Someone has been cutting old watch signs beside the well again. Compare the scratches with the chalk on the eastern lane and tell me what you see.',
      'Check both marks. A bell by itself tells me less than the place the chalk line leads.',
      'A bell and a lantern, just as I thought. Someone has been following the old night patrol route.',
    ],
    'faint-lanterns': [
      'Wren told me about the marks. A lantern went missing from my doorway that evening. Look for it along the trail and check the ring of pale stones.',
      'If you find the lantern, look for fresh wax. Then see whether someone has disturbed the stones.',
      'They carried the lamp all the way to the ring. Whatever they heard there, they stopped long enough to listen.',
    ],
    'borrowed-bell': [
      'That old patrol bell has gone missing before. Its keeper used to leave a coffer by the trail. See what’s still inside.',
      'Look for the keeper’s coffer. It should have a bell-shaped lining.',
      'So the bell’s gone and the orb was left behind. Whoever took it must have wanted the sound more than the silver.',
    ],
    'pact-in-the-grove': [
      'We’ve found the lantern and learned where the bell went. The grove’s warden is awake. Meet it in the spirit circle, and take care how you enter.',
      'The circle is deeper in the grove than the lantern. Let the other creatures keep their distance.',
      'The grove is quiet again. Akamaru seems to think you’re worth following. I’m inclined to agree.',
    ],
    'unmarked-parcel': [
      'I know that knot! It’s a handoff parcel. There should be two chalk marks nearby. If you find both, we can work out where it was supposed to go.',
      'I know the knot on that parcel! The drawing shows two chalk marks. Find them both and we can work out where the courier was headed.',
      'A crossed-out wick means after dark. Maren will want to know somebody is still using the old courier signs.',
    ],
    'wax-seal': [
      'Pip showed me the knot on that parcel. The courier dropped a wax seal and marked a post outside town. Find both and I may be able to tell who’s making these deliveries.',
      'Look at the wax and the carved post. A matching stamp would give me something I can take to Elwin.',
      'The lantern over a crescent. That’s the mark Elwin used to see on carts that traded after hours.',
    ],
    'the-hidden-stall': [
      'I know the lantern mark. There’s a cart that sells from the side facing away from the road. Find the flap with the seal and see who’s trading from it.',
      'The cart might look empty from the road. Check the flap on the far side before you give up.',
      'Good, they’re still trading. I’ll leave their flap alone, but you can go back if you need supplies.',
    ],
    'couriers-payday': [
      'The cart keeper told me where the courier wages ended up. Look for the chest and check the ledger before you take anything.',
      'The chest should contain the handoff ledger. The impressions in the wax tell you who was paid.',
      'That ledger closes the route out properly. Keep the elixir and take your share of the courier’s pay.',
    ],
    'market-shortfall': [
      'My stock is three crates short. See whether any of the empty crates carry my tally, then follow the wagon ruts before the next rain wipes them out.',
      'Check the crate tally and the wheel marks. I need enough to recognize the cart if it comes back.',
      'A missing rim nail leaves a track I can recognize. I’ll send the description to Holt and ask Elwin to check the trading stalls.',
    ],
    'toll-collectors': [
      'Maren says she saw the wagon turn off the road. There’s a false toll station ahead. Clear it so we can find out where the cargo went.',
      'The tollkeeper doesn’t answer to Willowmere. Watch for a lookout before you approach the station.',
      'That stops the false tolls. I’ll tell the cart drivers they can use the road again.',
    ],
    'off-the-books': [
      'If Maren’s goods changed hands, someone at the Canvas Market saw them. Look for an awning patched from old wagon covers and show the trader the tally.',
      'Go straight to the trader under the patched awning. The tally is what gets you a real answer.',
      'So the cargo reached the market. Tell Maren we have a witness if anyone disputes the charter.',
    ],
    'market-charter': [
      'Holt cleared the road and Elwin found my goods. The original market charter is still out there. Search the merchant strongbox for the seal that proves what we paid.',
      'Take a close look inside the strongbox. The charter might be wrapped around something to keep it dry.',
      'That seal settles it. Nobody can charge the same toll twice. The merchants owe you for getting the route back.',
    ],
    'roads-beyond-willowmere': [
      'The grain carts from Copperwell and the winter sleds from Pinewatch are overdue. Look for their freight tags outside the north gate. If we can read them, we’ll know who to find at each end.',
      'Look for both freight tags. I need the village marks and the names of the people who signed them.',
      'Water Steward Rill in Copperwell and Sledrunner Kest in Pinewatch. They’ll each have work for you. Follow either road first and tell them Holt sent you.',
    ],
    'copperwell-cistern': [
      'Holt sent you? Good. The old cistern is running low. Check its gauge peg and the inlet to our covered reserve before I send another cart for water.',
      'The old gauge tells us what’s left. The covered inlet tells us whether we have anywhere else to draw it.',
      'Clear water under the cover is enough to keep the carts moving. Take my report to Dispatcher Vela once the Pinewatch route is sorted too.',
    ],
    'pinewatch-whiteout': [
      'We used to take the low road every winter. Now the drifts are swallowing the markers. Check the low trail bell and the pennant up on the ridge.',
      'Listen for the low bell and look for the ridge pennant. I won’t put cargo on either route until I know how the snow is lying.',
      'The wind cleared the ridge after all. I’ll send the sleds that way. Vela in Neon Harbor will want both my report and Copperwell’s.',
    ],
    'harbor-freight-routes': [
      'I have Rill’s water report and Kest’s ridge notes. Check the westbound and northbound marks by the loading bays for me. Once they match the reports, I can give the crews their routes.',
      'Check both loading marks. If we mix up the bays, we’ll send water barrels up a winter ridge for no reason.',
      'Both marks match. The westbound wagons can refill at the reserve, and the winter freight can take the ridge. I’ll let the dock crews know.',
    ],
  };
  const entries = Object.entries(quests);
  for (const [id, quest] of entries) quest.dialogue = dialogue[id];
  const available = (quest, states, met) => quest.requires.every(id => states[id]?.done) && (!quest.after || !met || !!met[quest.after]); // `met`: { boggrin: he is out of his cage }; left out, nothing waits
  const ready = (quest, state) => !!state && !state.done && quest.objectives.every((o, i) => o.optional || state.visited.includes(i));

  /** A step can wait for earlier ones (`after`, used by js/town_quests.js). Willowmere's steps are all open at once. */
  const open = (quest, state, i) => !!state && !state.done && !state.visited.includes(i) &&
    (quest.objectives[i].after || []).every(step => state.visited.includes(step));

  root.AVWillowmere = { givers, quests, entries, available, ready, open };
})(typeof window !== 'undefined' ? window : globalThis);
