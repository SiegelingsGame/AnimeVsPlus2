/* Willowmere side quests. World sites use walking distance from the town gate. */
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
  };

  const trail = (label, distance) => ({ kind: 'clue', label, distance });
  const town = (label, x, y) => ({ kind: 'clue', label, x, y });
  const fight = (label, distance, level, enemies) => ({ kind: 'fight', label, distance, level, enemies });
  const cache = (label, distance, item, count = 1) => ({ kind: 'cache', label, distance, item, count });
  const shop = (label, distance, stock) => ({ kind: 'shop', label, distance, stock });
  const quest = (name, giver, requires, objectives, reward, start) => ({ name, giver, requires, objectives, reward, start });

  const quests = {
    'road-watch': quest('Road Watch', 'holt', [], [
      fight('Northern road ambush', 7, 1, [{ name: 'Road Poacher', cls: 'FIGHTER', element: 'PHYSICAL' }]),
    ], { gold: 55 }),
    'broken-mileposts': quest('Broken Mileposts', 'holt', ['road-watch'], [
      trail('Splintered milepost', 13), trail('Discarded road sign', 20),
    ], { gold: 65 }),
    'missing-steel': quest('Missing Steel', 'quartermaster', ['road-watch'], [
      cache('Stolen supply crate', 18, 'potion'),
    ], { gold: 40, arms: 'Kunai' }),
    'last-roadblock': quest('The Last Roadblock', 'quartermaster', ['broken-mileposts', 'missing-steel'], [
      fight('Poacher roadblock', 32, 3, [{ name: 'Poacher Captain', cls: 'FIGHTER', element: 'SWORD' }, { name: 'Poacher Lookout', cls: 'RANGER', element: 'RANGED' }]),
    ], { gold: 125, titles: 'Bodyguard' }),

    'trampled-furrows': quest('Trampled Furrows', 'bram', [], [
      trail('Broken field fence', 9), trail('Fresh hoofprints', 15),
    ], { gold: 45 }),
    'boar-at-the-boundary': quest('Boar at the Boundary', 'bram', ['trampled-furrows'], [
      fight('Boar wallow', 21, 2, [{ name: 'Bristleback Boar', cls: 'MONSTROSITY', element: 'NATURE' }]),
    ], { gold: 75 }),
    'scouts-satchel': quest('The Scout’s Satchel', 'tracker', ['trampled-furrows'], [
      cache('Tessa’s trail cache', 24, 'herb', 2),
    ], { gold: 60, arms: 'Bow of Truth' }),
    'a-place-on-the-team': quest('A Place on the Team', 'tracker', ['boar-at-the-boundary', 'scouts-satchel'], [
      fight('Trailkeeper’s clearing', 30, 3, [{ name: 'Briar Stag', cls: 'MONSTROSITY', element: 'NATURE' }]),
    ], { recruit: 'tessa' }),

    'whispers-at-the-well': quest('Whispers at the Well', 'wren', [], [
      town('Wellside scratches', 14, 12), town('Chalk beside the eastern lane', 24, 11),
    ], { gold: 45 }),
    'faint-lanterns': quest('Faint Lanterns', 'binder', ['whispers-at-the-well'], [
      trail('Fallen lantern', 12), trail('Ring of pale stones', 22),
    ], { gold: 65 }),
    'borrowed-bell': quest('The Borrowed Bell', 'wren', ['whispers-at-the-well'], [
      cache('Bell keeper’s coffer', 17, 'orb'),
    ], { gold: 65 }),
    'pact-in-the-grove': quest('Pact in the Grove', 'binder', ['faint-lanterns', 'borrowed-bell'], [
      fight('Spirit circle', 34, 4, [{ name: 'Grove Warden', cls: 'MAGE', element: 'NATURE' }]),
    ], { gold: 90, pets: 'Akamaru' }),

    'unmarked-parcel': quest('The Unmarked Parcel', 'pip', [], [
      town('Parcel delivery mark', 19, 19), town('Second delivery mark', 20, 14),
    ], { gold: 45 }, town('Unmarked parcel', 12, 18)),
    'wax-seal': quest('The Wax Seal', 'maren', ['unmarked-parcel'], [
      trail('Discarded wax seal', 10), trail('Carved courier post', 19),
    ], { gold: 70 }),
    'the-hidden-stall': quest('The Hidden Stall', 'broker', ['wax-seal'], [
      shop('The Lantern Cart', 27, [{ item: 'herb', price: 20 }, { item: 'potion', price: 65 }]),
    ], { gold: 40, titles: 'Traveler' }),
    'couriers-payday': quest('Courier’s Payday', 'broker', ['the-hidden-stall'], [
      cache('Courier pay chest', 35, 'elixir'),
    ], { gold: 150 }),

    'market-shortfall': quest('Market Shortfall', 'maren', [], [
      trail('Empty trade crate', 11), trail('Wheel ruts off the road', 16),
    ], { gold: 55 }),
    'toll-collectors': quest('The Toll Collectors', 'holt', ['market-shortfall'], [
      fight('False toll station', 25, 3, [{ name: 'False Tollkeeper', cls: 'TANK', element: 'EARTH' }]),
    ], { gold: 90 }),
    'off-the-books': quest('Off the Books', 'broker', ['market-shortfall'], [
      shop('The Canvas Market', 29, [{ item: 'orb', price: 95 }, { item: 'tent', price: 110 }]),
    ], { gold: 60 }),
    'market-charter': quest('A Market Charter', 'maren', ['toll-collectors', 'off-the-books'], [
      cache('Merchant strongbox', 37, 'potion', 2),
    ], { gold: 130, titles: 'E Rank Hunter' }),
  };

  const entries = Object.entries(quests);
  const available = (quest, states) => quest.requires.every(id => states[id]?.done);
  const ready = (quest, state) => !!state && !state.done && quest.objectives.every((_, i) => state.visited.includes(i));

  root.AVWillowmere = { givers, quests, entries, available, ready };
})(typeof window !== 'undefined' ? window : globalThis);
