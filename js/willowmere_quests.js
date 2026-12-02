/* Side quest chains. Willowmere’s nearby sites use walking distance from the town gate. */
(function (root) {
  'use strict';

  const givers = {
    holt: { npc: 't0n3', name: 'Guard Holt' },
    bram: { npc: 't0n0', name: 'Farmer Bram' },
    wren: { npc: 't0n1', name: 'Old Wren' },
    pip: { npc: 't0n2', name: 'Pip' },
    maren: { npc: 't0n4', name: 'Maren' },
    quartermaster: { name: 'Quartermaster Reed', sprite: 'npc_captain', x: 16, y: 5 },
    tracker: { name: 'Scout Tessa', sprite: 'npc_guard', x: 19, y: 17 },
    binder: { name: 'Spiritkeeper Neri', sprite: 'npc_librarian', x: 23, y: 9 },
    broker: { name: 'Broker Elwin', sprite: 'npc_merchant', x: 23, y: 18 },
    rill: { name: 'Water Steward Rill', sprite: 'npc_farmer', map: 'village:copperwell', x: 5, y: 8,
      line: 'Each district keeps its own water marks. Ask me about the old cistern if you are following Holt’s route.' },
    kest: { name: 'Sledrunner Kest', sprite: 'npc_fisherman', map: 'village:pinewatch', x: 15, y: 8,
      line: 'Between storms, we send sleds south with pine pitch and wool. The markers tell us how much snow we have left to work with.' },
    vela: { name: 'Dispatcher Vela', sprite: 'npc_scholar', map: 'town:3', x: 22, y: 11,
      line: 'I keep the freight routes for Neon Harbor. A good road report is worth more to me than a fast cart.' },
  };

  const trail = (label, distance, lore) => ({ kind: 'clue', label, distance, lore });
  const town = (label, x, y, lore) => ({ kind: 'clue', label, x, y, lore });
  const road = (label, x, y, lore) => ({ kind: 'clue', label, world: { x, y }, lore });
  const fight = (label, distance, level, enemies) => ({ kind: 'fight', label, distance, level, enemies });
  const cache = (label, distance, lore, item, count = 1) => ({ kind: 'cache', label, distance, lore, item, count });
  const shop = (label, distance, lore, stock) => ({ kind: 'shop', label, distance, lore, stock });
  const quest = (name, giver, requires, objectives, reward, start) => ({ name, giver, requires, objectives, reward, start });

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
    ], { recruit: 'tessa' }),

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

  const entries = Object.entries(quests);
  const available = (quest, states) => quest.requires.every(id => states[id]?.done);
  const ready = (quest, state) => !!state && !state.done && quest.objectives.every((_, i) => state.visited.includes(i));

  root.AVWillowmere = { givers, quests, entries, available, ready };
})(typeof window !== 'undefined' ? window : globalThis);
