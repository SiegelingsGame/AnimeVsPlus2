/* The Late Round: twelve islands that hang off the One Piece maps, sailed in a mail boat called the Tuesday.
 * Everything here is ours: places, boats, people, foes, bosses and the letters. A fight with `mission` plays a Mission Board
 * scenario the game already had, at a bout post; the island round it never stages that scenario's scene.
 * Pure data, read by js/world_areas.js in the format js/areas_demon_slayer.js describes, and by js/sea_chart.js for `sea`.
 * Only boats join these islands: an exit made by to() is a lane on the sea chart, and its tile is where the boat lies.
 * Godot: one Resource per area, one for the chart. */
(function (root) {
  'use strict';
  const foes = {
    gull: { name: 'Toll Gull', cls: 'RANGER', element: 'WIND', sprite: 'op_gull' },
    crab: { name: 'Pinchpot', cls: 'TANK', element: 'WATER', sprite: 'op_crab' },
    hand: { name: 'Notice Hand', cls: 'FIGHTER', element: 'PHYSICAL', sprite: 'op_hand' },
    gunner: { name: 'Notice Gunner', cls: 'RANGER', element: 'GUN', sprite: 'en_Syndicate Gunner' },
    puff: { name: 'Clockhead', cls: 'MAGE', element: 'NATURE', sprite: 'op_puff' },
    boar: { name: 'Thistleback', cls: 'MONSTROSITY', element: 'NATURE', sprite: 'en_Thornback Boar' },
    clinker: { name: 'Clinker', cls: 'TANK', element: 'FIRE', sprite: 'mon_golem_brown' },
    scald: { name: 'Scald', cls: 'MAGE', element: 'FIRE', sprite: 'mon_slime_red' },
    drift: { name: 'Driftwood Hand', cls: 'SWORDSMAN', element: 'DEATH', sprite: 'en_Grave Knight' },
    bilge: { name: 'Bilge Light', cls: 'MAGE', element: 'DARK', sprite: 'mon_wisp_green' },
    updraught: { name: 'Updraught', cls: 'ASSASSIN', element: 'WIND', sprite: 'en_Harpy' },
    floe: { name: 'Floe Pup', cls: 'ASSASSIN', element: 'ICE', sprite: 'en_Frost Wolf' },
    rime: { name: 'Rime Hauler', cls: 'TANK', element: 'ICE', sprite: 'mon_golem_ice' },
    echo: { name: 'Repeater Bat', cls: 'MAGE', element: 'PSYCHIC', sprite: 'mon_bat_purple' },
    calm: { name: 'Patch of Calm', cls: 'MAGE', element: 'LIGHT', sprite: 'mon_ghost_teal' },
    tuppence: { name: 'Tuppence Grieve', cls: 'FIGHTER', element: 'WATER', sprite: 'op_tuppence' },
    lid: { name: 'The Lid', cls: 'MONSTROSITY', element: 'FIRE', sprite: 'op_lid' },
    heron: { name: 'The Figurehead That Left', cls: 'MONSTROSITY', element: 'WIND', sprite: 'op_heron' },
    halfprice: { name: 'Auntie Halfprice', cls: 'ASSASSIN', element: 'PHYSICAL', sprite: 'op_halfprice' },
    lou: { name: 'Ledger Lou', cls: 'RANGER', element: 'GUN', sprite: 'op_lou' },
    hush: { name: 'Hush Winterborn', cls: 'ASSASSIN', element: 'ICE', sprite: 'op_hush' },
    snap: { name: 'Old Say-Again', cls: 'FIGHTER', element: 'WATER', sprite: 'op_snap' },
    arrears: { name: 'Madam Arrears', cls: 'RANGER', element: 'SWORD', sprite: 'op_arrears' },
    unclaimed: { name: 'The Unclaimed', cls: 'MONSTROSITY', element: 'WATER', sprite: 'op_unclaimed' },
    nobody: { name: 'Nobody Much', cls: 'MAGE', element: 'TIME', sprite: 'op_nobody' },
  };

  /* Battle places (js/battle_places_sea.js draws the walls). */
  const stages = {
    pennyquay: { wall: 'quay', ground: ['#d9c39a', '#c9b288', '#e6d3ae', '#b8a078'], path: ['#b98f64', '#a87f56', '#c9a075'], side: ['#7a5a44', '#54402f'], wallC: ['#f3ead8', '#ff8f73', '#2fa9ad'], accent: '#ffc65c', props: ['op_bollard', 'op_net', 'op_postbox', 'f_barrel'] },
    lagoon: { wall: 'lagoon', ground: ['#f3dfa9', '#e8d197', '#fbecc4', '#d8bd80'], path: ['#e6cf98', '#d9c088', '#f2deb0'], side: ['#c9a86c', '#97794c'], wallC: ['#e9d49c', '#5fa84f', '#7d5a3c'], accent: '#ff8f73', props: ['op_shell', 'op_palm', 'op_net', 'op_palm'] },
    clockdown: { wall: 'down', ground: ['#c9b458', '#b8a34a', '#dac86f', '#9c8a3c'], path: ['#d8bd80', '#c8ab6c', '#e6cd95'], side: ['#8a6f42', '#5f4c2e'], wallC: ['#b7a24a', '#8d9c4a', '#f7f2e2'], accent: '#fff6dc', props: ['op_clock', 'op_clock', 't_tallgrass', 'op_windsock'] },
    crater: { wall: 'crater', ground: ['#5c4a46', '#50403d', '#6b5751', '#433533'], path: ['#8a6a55', '#7a5c49', '#9a7962'], side: ['#38292a', '#241b1d'], wallC: ['#4a3a3a', '#6d5650', '#e9eef0'], accent: '#ff8242', props: ['op_oven', 'op_valve', 'op_oven', 'o_boulder'] },
    hulls: { wall: 'hulls', ground: ['#9a8a70', '#8b7b62', '#aa9a80', '#786952'], path: ['#8d7355', '#7d6449', '#9d8264'], side: ['#5d5148', '#423a35'], wallC: ['#6d5a49', '#86705a', '#8fa3a6'], accent: '#d8e6e4', props: ['op_rib', 'op_shipbell', 'op_rib', 'op_net'] },
    nightmarket: { wall: 'decks', ground: ['#8a6446', '#7b583c', '#9a7354', '#694a33'], path: ['#a87c55', '#986e4a', '#b98c64'], side: ['#4c3527', '#33241c'], wallC: ['#5a3f2e', '#d9d2c0', '#25424f'], accent: '#ffb45c', props: ['op_stall', 'op_lantern', 'op_stall', 'f_crate'] },
    ledges: { wall: 'kites', ground: ['#7fb457', '#70a44a', '#92c66a', '#5b8a3b'], path: ['#d2b684', '#c2a572', '#e0c798'], side: ['#8f7354', '#65503b'], wallC: ['#b59a74', '#7fb457', '#f4ead2'], accent: '#ff6f61', props: ['op_kite', 'op_windsock', 'op_kite', 't_signpost'] },
    floe: { wall: 'floes', ground: ['#dcecf6', '#cbdfee', '#eef7fc', '#b7d0e4'], path: ['#b5cfe0', '#a5c0d4', '#c6dcea'], side: ['#6d93b0', '#48698a'], wallC: ['#a9cfe6', '#dff1fb', '#5fe0b4'], accent: '#7dffc8', props: ['op_ice', 'op_brazier', 'op_ice', 'op_sled'] },
    echoes: { wall: 'grotto', ground: ['#3f5a78', '#364e69', '#4c6a8b', '#2b4059'], path: ['#7b6a5a', '#6c5c4e', '#8b796a'], side: ['#2a3550', '#1b233a'], wallC: ['#3b4470', '#57649a', '#4fe3e0'], accent: '#5cf0e6', props: ['op_coral', 'op_chime', 'op_coral', 'op_bollard'] },
    hold: { wall: 'hold', inside: true, ground: ['#7d5a40', '#6f4f37', '#8c674b', '#5f432f'], path: ['#96704f', '#876343', '#a67e5c'], side: ['#43302a', '#2d2120'], wallC: ['#5a4034', '#7c5a44', '#c9b48c'], accent: '#ffcf7a', props: ['op_parcels', 'op_safe', 'op_desk', 'op_parcels'] },
    stillwater: { wall: 'mirror', ground: ['#eee8ea', '#e0d8dd', '#f9f5f5', '#cfc5cd'], path: ['#dcd2d8', '#cdc2ca', '#e9e1e5'], side: ['#a99cae', '#7d7288'], wallC: ['#e9e2e8', '#c4d3e2', '#8f86a3'], accent: '#ffd9c0', props: ['op_spire', 'op_postbox', 'op_spire', 'op_buoy'] },
    unfinished: { wall: 'sketch', ground: ['#efe6cf', '#e6dcc2', '#f7f0de', '#d8ccb0'], path: ['#d9cba8', '#cbbc98', '#e5d9ba'], side: ['#b9a988', '#8d7f64'], wallC: ['#f4ecd8', '#3d3548', '#e2574c'], accent: '#e2574c', props: ['op_easel', 'op_easel', 'op_buoy', 't_fern'] },
  };

  /** A lane of the sea chart: `dock` is [boat's tile, where you stand, the way you face]. */
  const to = (key, [at, land, face], name, bar) => ({ to: key, boat: true, at: [at], land, face, name, ...(bar && { bar }) });
  const PEN = [[27, 27], [27, 25], 'up'], CAY1 = [[13, 41], [13, 39], 'up'], CAY2 = [[52, 22], [50, 22], 'left'], PUF1 = [[7, 33], [9, 33], 'right'], PUF2 = [[54, 24], [52, 24], 'left'], SIM = [[28, 45], [28, 43], 'up'],
    RIB1 = [[6, 23], [8, 23], 'right'], RIB2 = [[62, 22], [60, 22], 'left'], HIT1 = [[8, 36], [10, 36], 'right'], HIT2 = [[52, 25], [50, 25], 'left'], KIT1 = [[26, 51], [26, 49], 'up'], KIT2 = [[44, 32], [42, 32], 'left'],
    NEL = [[29, 43], [29, 41], 'up'], SAY = [[11, 43], [11, 41], 'up'], SAY2 = [[49, 14], [47, 14], 'left'], NOT = [[23, 57], [23, 55], 'up'], STI = [[28, 53], [28, 51], 'up'], BLA = [[19, 28], [19, 26], 'up'];

  const areas = {
    pennywharf: {
      name: 'Pennywharf', role: 'hub', shape: 'horseshoe', look: 'coast', stage: 'pennyquay', hour: 'morning', music: 'forest',
      note: 'Whoever lands here nails a penny to a post, so there is always a fare home. Nobody has ever needed to pull one out.',
      exits: [to('loguetown', PEN, 'Back to Loguetown'), to('thimblecays', PEN, 'To the Thimble Cays'), to('puffclock', PEN, 'To Puffclock Down')],
      houses: [[20, 12, 5, 3, 'Penny & Daughters, Chandlers', 'saltbright', 26], [31, 12, 6, 3, 'The Dry Sock Inn', 'saltbrightTeal', 34], [12, 19, 3, 3, 'Letter Shed', 'saltbrightYolk', 22], [43, 24, 4, 3, 'Net Loft', 'saltbright', 28]],
      people: [
        { at: [30, 20], name: 'Dilly Wren', role: 'postmistress of the Tuesday', sprite: 'npc_captain', lines: ['Eleven letters nobody else would carry. Every one is on your way, if you go the long way.', 'Tap the Tuesday any time you’re at a jetty and I’ll put the chart in front of you. She goes where you point.', 'White posts with two crossed oars? Bout posts. You’ll know the people who fight there. This one by the pier is a favourite.'], after: [['pennywharf', 'gulls', ['One quay, clear. The Cays and Puffclock are both open water now. Go where you like the look of.']], ['standstill', 'unclaimed', ['An empty bag. I keep putting my hand in it. I have never once seen the bottom of this bag.']]] },
        { at: [33, 19], name: 'Tamsin Oake', role: 'chart painter', sprite: 'npc_scholar', lines: ['I paint what people tell me and leave white what they don’t. There’s one white square nobody will talk about.', 'If two people ever point at the same bit of sea from two different islands, draw both lines. That’s all a chart is.'], after: ['sayagain', 'snap', ['Two lines, and they cross. Well, go on. I’ve been holding this brush since I was nine.']] },
        { at: [15, 28], name: 'Old Fennimore', role: 'penny counter', sprite: 'npc_oldman', lines: ['One penny to a post, that’s the rule. The book by the Harbour steps wants to know how many. I lose my place at five.'] },
        { at: [22, 22], name: 'Biddy', role: 'gull watcher', sprite: 'npc_girl', lines: ['That gull owes me a sandwich.'], after: ['pennywharf', 'gulls', ['It brought back HALF a sandwich. Not my half.']] },
      ],
      props: [['op_signal', 38, 14], ['op_net', 17, 25], ['op_buoy', 12, 28], ['f_barrel', 26, 13], ['f_crate', 38, 21], ['op_postbox', 15, 20], ['op_palm', 14, 14], ['op_palm', 40, 14], ['op_palm', 20, 34]],
      rest: [22, 16], services: ['Penny & Daughters, Chandlers', 'Clear the Quay', 'Marineford War Hero', 'Going Merry', 'gulls'],
      items: [['fish', 13, 29], ['potion', 33, 11], ['wood', 42, 30]],
      fights: [
        { key: 'gulls', at: [27, 16], kind: 'pack', lv: 5, hp: 1.9, rounds: [['gull', 'gull'], ['hand', 'gull']], main: true, name: 'The Toll Gulls', intro: 'Two gulls in little brass collars. The sign round the bigger one’s neck says LANDING FEE: LUNCH.', between: ['A man in a grey coat closes his notebook. “Those are licensed gulls. Now you’ve obstructed them.”'], won: 'The gulls resign. The man in grey stamps your sleeve FINAL NOTICE and leaves at a brisk walk. Dilly rubs it off with her thumb. “Collectors. They buy up other people’s debts and then go looking for more.”' },
        { key: 'inspector', at: [39, 22], kind: 'duel', lv: 6, main: true, hp: 1.1, foes: ['hand:The Inspector of Stamps'], name: 'The Inspector of Stamps', opens: 'customs', intro: '“Every letter needs a stamp. Every stamp needs an inspection. Every inspection needs a fee.”', won: 'He inspects the ground for a while. When he goes, the key to the customs rail is still in the lock.' },
        { key: 'pots', at: [17, 31], kind: 'guard', lv: 6, hp: 1.5, foes: ['crab', 'gull'], leaves: 'fish', name: 'Pots That Pinch Back', intro: 'One of these crab pots has got up. It is wearing the pot.', won: 'It trades you its supper for some privacy.' },
        { key: 'post', at: [24, 18], kind: 'board', mission: 's024a4159' },
        { key: 'post2', at: [38, 17], kind: 'board', mission: 's024a43ff' },
      ],
      bars: [{ key: 'customs', at: [[37, 27], [37, 28]], sprite: 'op_gate', name: 'Customs Rail', line: 'CLOSED FOR INSPECTION. The Inspector is by the big houses, inspecting them.' }],
      stash: [['orb', 35, 27]],
      secret: { kind: 'count', name: 'A Penny to a Post', hint: 'Count the pennies nailed to posts round the harbour, then tell the harbour book.', answer: 6, choices: [4, 5, 6, 7], parts: [['Penny Post', 11, 23], ['Penny Post', 15, 31], ['Penny Post', 21, 28], ['Penny Post', 39, 31], ['Penny Post', 43, 29], ['Penny Post', 29, 12], ['Harbour Book', 36, 19]], sprites: ['op_bollard', 'op_bollard', 'op_bollard', 'op_bollard', 'op_bollard', 'op_bollard', 'op_book'], step: 'A penny, nailed flat, worn blank by thumbs.', ask: 'The harbour book. “Pennies, all told:” and a column of crossings-out.', wrong: 'You write it down. It looks wrong straight away, and you cross it out.', done: 'You write it down and it looks right. Under the book is a tin: FOR WHOEVER GETS PAST FIVE.', reward: { gold: 140, items: { potion: 1 } } },
    },

    thimblecays: {
      name: 'The Thimble Cays', role: 'wild', shape: 'isles', look: 'beach', stage: 'lagoon', hour: 'noon', music: 'forest',
      note: 'Seven thimbles of sand and one very large glass of water. At noon you can see your boat’s shadow on the bottom.',
      exits: [to('pennywharf', CAY1, 'To Pennywharf'), to('simmerdown', CAY2, 'To Simmerdown', 'reef')],
      people: [
        { at: [11, 35], name: 'Oona Bask', role: 'shell diver', sprite: 'npc_girl', lines: ['The sandbars go the long way round on purpose. Sandbars aren’t in a hurry.', 'There’s a moonfish stuck in the pool up on the palm cay. I’d carry it to the deep side myself, but I’ve just had my hair dried.'], after: [['thimblecays', 'moult', ['They moved the net! There’s a cay behind there I haven’t stood on since I was six.']], ['thimblecays', 'tuppence', ['Was that Tuppence Grieve you put on her back? She taught me to swim. She was nicer before the coat.']]] },
        { at: [44, 17], name: 'Bas Corrie', role: 'sandbar surveyor', sprite: 'npc_scholar', lines: ['I measured this cay on Monday. I measured it again today. Same cay, different everything.'] },
      ],
      props: [['op_palm', 20, 20], ['op_palm', 31, 14], ['op_palm', 28, 25], ['op_palm', 46, 24], ['op_palm', 47, 36], ['op_shell', 38, 34], ['op_shell', 29, 30], ['op_net', 19, 34], ['op_buoy', 40, 23], ['op_postbox', 48, 21]],
      items: [['fish', 34, 17], ['herb', 13, 18], ['ammonite', 36, 36]],
      fights: [
        { key: 'moult', at: [28, 15], kind: 'guard', lv: 6, main: true, hp: 1.4, foes: ['crab', 'crab'], name: 'Moulting Season', opens: 'net', intro: 'Two crabs, no pots, very embarrassed. They have pulled a fishing net across the sandbar to change behind.', won: 'You hand them their pots. They hand you the net. Everyone looks somewhere else.' },
        { key: 'toll', at: [25, 26], kind: 'pack', lv: 7, hp: 1.35, rounds: [['crab'], ['crab', 'gull', 'gull']], leaves: 'potion', name: 'The Sideways Toll', intro: 'A crab has built a gate. It has not noticed the sea on both sides of the gate.', between: ['It whistles. It has staff.'], won: 'It takes its gate down, thinks, and carries it off to try on another sandbar.' },
        { key: 'tuppence', at: [42, 20], kind: 'duel', lv: 7, hp: 1.15, format: 'duel', foes: ['tuppence'], main: true, mechanics: ['ENRAGE'], name: 'Tuppence Grieve', opens: 'reef', intro: '“Tuppence Grieve, bosun, the good ship Final Notice. I don’t dislike you. I just get a penny for everyone I turn round.”', won: 'She sits in the shallows and laughs until she hiccups. “Go on, then. The reef’s open.” She looks at the letter in your hand a moment too long. “Is there one for—no. Never mind.”' },
        { key: 'post', at: [17, 32], kind: 'board', mission: 's024a41b5' },
      ],
      bars: [{ key: 'net', at: [[43, 34], [43, 35]], sprite: 'op_net', name: 'Net Across the Bar', line: 'A fishing net, hung up like a curtain. From somewhere north, a voice says “Occupied.”' }, { key: 'reef', at: [], sprite: 'op_gate', name: 'The Reef Passage', line: 'A chain across the reef, with a grey coat hung on it. Tuppence Grieve is on the east cay.' }],
      stash: [['tooth', 48, 34]],
      secret: { kind: 'carry', name: 'The Stranded Moonfish', hint: 'Carry the moonfish from the pool on the palm cay to the deep water south of the big cay.', parts: [['Stranded Moonfish', 14, 20], ['Deep Edge', 40, 28]], sprites: ['op_moonfish', 'op_buoy'], step: 'You lift it. It is the size of a dinner plate and has the face of a disappointed uncle.', wrong: 'The bottom drops away here, blue on blue. Something could live in that.', done: 'It hangs in the water for a moment, looking at you, and goes down like a coin. A minute later things begin to float up. It has been collecting.', reward: { gold: 130, items: { ammonite: 1, potion: 1 } } },
    },

    puffclock: {
      name: 'Puffclock Down', role: 'wild', shape: 'field', look: 'steppe', ground: 'stair', stage: 'clockdown', hour: 'gold', music: 'highlands',
      note: 'The dandelions here grow taller than doors. When the wind turns, the whole hill tells the time at once.',
      exits: [to('pennywharf', PUF1, 'To Pennywharf'), to('ribhollow', PUF2, 'To Ribhollow', 'fog')],
      houses: [[24, 28, 4, 3, 'The Clock Hut', 'saltbrightYolk', 18]],
      people: [
        { at: [17, 30], name: 'Hob Tansy', role: 'clock keeper', sprite: 'npc_farmer', lines: ['One puff, one o’clock. Two puffs, two o’clock. Nobody’s ever got past four without sitting down.', 'There’s a sleeping clock down in the south hollow. It only wants one fresh seed off the north rise, but the fluff doesn’t last. You’d have to move.'], after: ['puffclock', 'keeper', ['You stood on top while it struck? I’ve worked here thirty years and I was always indoors.']] },
        { at: [42, 18], name: 'Wilhelmina Pip', role: 'letter: a birthday, eleven years late', sprite: 'npc_oldwoman', lines: ['For me? Oh, he remembered. He’d have been so cross about the post.'] },
      ],
      props: [['op_clock', 18, 24], ['op_clock', 27, 20], ['op_clock', 32, 17], ['op_clock', 20, 35], ['op_clock', 33, 31], ['op_clock', 44, 14], ['op_clock', 47, 28], ['op_clock', 41, 36], ['op_clock', 24, 40], ['op_windsock', 13, 35], ['op_windsock', 48, 22], ['op_postbox', 13, 32], ['t_bench', 40, 17]],
      rest: [34, 18],
      items: [['honey', 21, 16], ['herb', 49, 32], ['acorn', 12, 28]],
      fights: [
        { key: 'truffle', at: [23, 38], kind: 'roam', lv: 8, hp: 4.2, foes: ['boar'], leaves: 'honey', name: 'A Thistleback, Digging', intro: 'It is digging a hole to put another hole in.', won: 'It gives you the better of the two holes. There is honey in it.' },
        { key: 'seedlings', at: [45, 19], kind: 'pack', lv: 8, hp: 1.3, foes: ['puff', 'puff', 'boar'], name: 'It’s Always Four O’Clock', opens: 'gate', intro: 'Two walking clocks are arguing over the time. The boar is there as a witness.', won: 'They agree on “late”. The boar opens the paddock on its way out.' },
        { key: 'keeper', at: [29, 16], kind: 'duel', lv: 9, hp: 1.05, foes: ['puff:The Noon Clock'], main: true, mechanics: ['REGENERATION'], name: 'The Noon Clock', opens: 'fog', intro: 'The oldest clock on the down pulls up its roots, one at a time, like a man taking off his boots. It has been noon for a hundred years. It is not ready for one o’clock.', won: 'Every seed lets go together. The wind goes round to the west, the fog off the north lanes lifts, and all over the hill it is, at last, five past twelve.' },
        { key: 'post', at: [15, 36], kind: 'board', mission: 's024a440c' },
      ],
      bars: [{ key: 'gate', at: [[41, 12]], sprite: 'op_gate', name: 'Paddock Gate', line: 'A paddock gate with a boar-shaped dent. The latch is on the boar’s side.' }, { key: 'fog', at: [], sprite: 'op_gate', name: 'The Fog on the North Lane', line: 'Fog on the lane to Ribhollow. It will not lift until the wind turns, and the wind here waits for the clocks.' }],
      stash: [['elixir', 41, 11]],
      secret: { kind: 'run', name: 'Four O’Clock Seed', hint: 'Take a seed from the north rise and plant it by the sleeping clock in the south hollow before the fluff is gone.', steps: 50, parts: [['Fresh Seed', 24, 15], ['Sleeping Clock', 27, 41]], sprites: ['op_seed', 'op_stem'], step: 'It pulls at your fingers like a small dog. Every step, some of it blows away.', out: 'You open your hand. One bare stalk. Back to the rise.', wrong: 'A clock with no face, just the stem, nodding. It wants a seed.', done: 'You push it in with a thumb. Up it comes, up past your knee, up past your hat, and it strikes. In the bare patch under it is somebody’s picnic money.', reward: { gold: 180, items: { honey: 1, orb: 1 } } },
    },

    simmerdown: {
      name: 'Simmerdown', role: 'dungeon', shape: 'ring', look: 'volcanic', stage: 'crater', hour: 'ember', music: 'volcanic',
      note: 'A mountain with its top off and the kettle on. The whole island bakes, so the island bakes bread.',
      exits: [to('thimblecays', SIM, 'To the Thimble Cays'), to('hitchmarket', SIM, 'To Hitchmarket', 'smoke')],
      houses: [[20, 38, 5, 3, 'The Hot Loaf', 'saltbright', 22], [38, 34, 4, 2, 'Salt and Stoker', 'saltbrightYolk', 20]],
      people: [
        { at: [26, 40], name: 'Marta Crumb', role: 'steam baker', sprite: 'npc_innkeeper', lines: ['Mind the ground, it’s rye.', 'Four valves round the rim keep my ovens even. Smallest first, then the loud one, then the leaning one, then the one with the hat on.'], after: ['simmerdown', 'lid', ['So THAT’S what it was. I’d been writing to the landlord about the draught.']] },
        { at: [14, 32], name: 'Sorrel Ash', role: 'letter: “I’m sorry about the ladder”', sprite: 'npc_miner', lines: ['Twelve years I’ve waited for that. It’s a good letter. It was a good ladder.', 'You want the middle? The crust’s shut where the stokers sit. Or go in by the west lip, if you can move what’s asleep there.'] },
      ],
      props: [['op_oven', 20, 42], ['op_oven', 34, 38], ['op_oven', 17, 14], ['op_oven', 42, 23], ['o_boulder', 12, 21], ['o_boulder', 25, 13], ['op_postbox', 31, 41], ['op_net', 24, 42]],
      rest: [32, 36],
      items: [['potion', 13, 22], ['shard', 37, 15], ['meat', 43, 27]],
      fights: [
        { key: 'bun', at: [42, 28], kind: 'roam', lv: 8, hp: 4.6, foes: ['scald'], leaves: 'meat', name: 'A Bun That Got Away', intro: 'It was a bun. It has been in the vent since Thursday.', won: 'It settles back into being warm. Behind it is a pie nobody has mentioned.' },
        { key: 'stokers', at: [27, 36], kind: 'guard', lv: 9, hp: 1.3, foes: ['clinker', 'scald'], main: true, name: 'The Union of Stokers', opens: 'crust', intro: 'They are on their break. They have been on their break since the island was built.', won: 'They vote, two to nothing, to go back to work. The crust over the causeway cracks and slides aside.' },
        { key: 'sleepers', at: [14, 25], kind: 'pack', lv: 9, main: true, hp: [2.4, 1.15], rounds: [['clinker'], ['clinker', 'clinker']], name: 'Warm on One Side', opens: 'west', intro: 'A Clinker is asleep in the west pass, toasting. It will want turning.', between: ['It was the small one. The rest of the bed sits up.'], won: 'They roll over and go back to sleep a yard to the left. The west pass is clear.' },
        { key: 'lid', at: [28, 24], kind: 'boss', lv: 10, hp: 0.8, foes: ['lid'], main: true, mechanics: ['ENRAGE'], name: 'The Lid', opens: 'smoke', intro: 'What you took for the crater floor has rivets. No, not rivets: knees. It uncurls plate by plate, and all the steam it has been sitting on comes up with it.', won: 'It curls up a little to one side, so the kettle can breathe. The smoke over the north lanes goes straight up at last, and away. All round the rim, the ovens go whump, whump, whump.' },
        { key: 'post', at: [38, 39], kind: 'board', mission: 's024a4431' },
      ],
      bars: [{ key: 'crust', at: [[28, 34], [29, 34]], sprite: 'op_crust', name: 'Baked Crust', line: 'The causeway has baked shut. The stokers could shift it. The stokers are on their break.' }, { key: 'west', at: [[17, 25]], sprite: 'o_boulder', name: 'Something Asleep', line: 'Warm, round, snoring. There are more of them outside.' }, { key: 'smoke', at: [], sprite: 'op_gate', name: 'The Smoke over the Lanes', line: 'You can’t see your own bowsprit. Something in the crater is making this island cough.' }],
      stash: [],
      secret: { kind: 'order', name: 'Four Valves, One Oven', hint: 'Turn the rim valves in the baker’s order: smallest, loud, leaning, the one with the hat.', parts: [['Smallest Valve', 18, 38], ['Loud Valve', 14, 17], ['Leaning Valve', 33, 13], ['Valve With a Hat', 41, 30]], sprite: 'op_valve', step: 'Psssh. Somewhere, bread rises.', wrong: 'Every valve on the island goes off at once. Down at the ovens somebody says a word.', done: 'The hiss evens out into one long note. By the last valve a tray slides out of the rock with your name iced on it, spelt wrong.', reward: { gold: 190, items: { meat: 1, orb: 1 } } },
    },

    ribhollow: {
      name: 'Ribhollow', role: 'dungeon', shape: 'chain', look: 'ruins', stage: 'hulls', hour: 'mist', music: 'grave',
      note: 'Four old ships, end to end on one sandbank. They were not wrecked. They were tired, and this was a good place to sit.',
      exits: [to('puffclock', RIB1, 'To Puffclock Down'), to('hitchmarket', RIB2, 'To Hitchmarket', 'plinth')],
      people: [
        { at: [12, 21], name: 'Nan Ropewalk', role: 'keeper of the hulls', sprite: 'npc_oldwoman', lines: ['Each hull still has its bell. Three of them are only polite about it. One has its tongue in, and that’s the one to ring.', 'The one at the far end lost her figurehead. Not lost. It got down.'], after: ['ribhollow', 'heron', ['Back on its bow, is it? I’ll take it up some varnish. It only ever wanted asking.']] },
        { at: [29, 29], name: 'Ezra Holt', role: 'letter: a bill, marked PAID', sprite: 'npc_fisherman', lines: ['Paid? Who by? Forty years I’ve been hiding down here. I’ve got a garden!'] },
      ],
      props: [['op_rib', 12, 20], ['op_rib', 18, 20], ['op_rib', 12, 25], ['op_rib', 26, 17], ['op_rib', 31, 18], ['op_rib', 25, 23], ['op_rib', 37, 21], ['op_rib', 42, 21], ['op_rib', 38, 25], ['op_rib', 47, 17], ['op_rib', 55, 17], ['op_net', 24, 28], ['op_buoy', 45, 14], ['op_postbox', 14, 25], ['op_signal', 58, 21]],
      rest: [31, 23],
      items: [['wood', 23, 30], ['potion', 34, 25], ['skull', 57, 20]],
      fights: [
        { key: 'watch', at: [19, 23], kind: 'pack', lv: 10, hp: [1.5, 1.4], rounds: [['bilge', 'bilge'], ['drift', 'bilge']], leaves: 'potion', name: 'The Dog Watch', intro: 'Two green lights, going round a deck nobody has stood watch on for sixty years.', between: ['“Who goes there?” says the deck. Then it gets up and draws a sword made of itself.'], won: 'They salute, and hand over the watch. It is yours now. It seems to come with a flask.' },
        { key: 'cooper', at: [28, 20], kind: 'duel', lv: 10, hp: 1.45, foes: ['drift:The Second-Best Swordsman'], main: true, name: 'The Second-Best Swordsman', intro: '“I was the second best on this ship,” it says, through a knot-hole. “I was waiting for the best one to come back.”', won: '“Oh,” it says. “There you are.” It gives you its place in the line and sits down in the sun.' },
        { key: 'garden', at: [38, 23], kind: 'guard', lv: 11, hp: 1.1, foes: ['bilge', 'crab', 'bilge'], name: 'Something in the Marrows', opens: 'plank', intro: 'Ezra’s marrows are glowing. Ezra’s marrows are walking off.', won: 'You put the marrows back. A crab, very sorry, lays down the plank it was using as a ramp.' },
        { key: 'heron', at: [51, 20], kind: 'boss', lv: 12, hp: 0.9, foes: ['heron'], main: true, mechanics: ['BLOODLUST'], name: 'The Figurehead That Left', opens: 'plinth', intro: 'Every ship here has something carved at the bow. The last one has a splintered bracket, and wet prints, three toes each. Behind you, wood creaks, politely, and an anchor chain begins to slide.', won: 'It stands a while with its chain in the shallows. Then it climbs back up, one creak at a time, turns its long blue face to the open sea, and is a figurehead. The lane past it looks a good deal friendlier.' },
        { key: 'post', at: [24, 21], kind: 'board', mission: 's026d7d33' },
      ],
      bars: [{ key: 'plank', at: [[40, 18]], sprite: 'op_gate', name: 'Drawn-Up Plank', line: 'The plank to the north spit has been drawn up from the other side. There is marrow on it.' }, { key: 'plinth', at: [], sprite: 'op_gate', name: 'The Lane Past the Last Hull', line: 'Dilly won’t take the Tuesday past the last hull. “Not with that thing loose. It looks at her bow.”' }],
      stash: [['elixir', 46, 14]],
      secret: { kind: 'find', name: 'The Bell With Its Tongue In', hint: 'Every hull has a bell. Only one still has its clapper. Ring it.', right: 2, parts: [['First Hull’s Bell', 16, 20], ['Second Hull’s Bell', 28, 17], ['Third Hull’s Bell', 41, 25], ['Fourth Hull’s Bell', 48, 21]], sprite: 'op_shipbell', step: 'You swing it. It says “tok”, out of politeness.', done: 'It rings, and it goes on ringing, down the whole sandbank. In the third hull a panel that has waited sixty years for eight bells falls open.', reward: { gold: 210, items: { amphora: 1, potion: 1 } } },
    },

    hitchmarket: {
      name: 'Hitchmarket', role: 'town', shape: 'streets', look: 'coast', stage: 'nightmarket', hour: 'lantern', music: 'city',
      note: 'Nine ships tied up side by side one night to share a lamp. That was a hundred years ago. There are streets now.',
      exits: [to('simmerdown', HIT1, 'To Simmerdown'), to('ribhollow', HIT1, 'To Ribhollow'), to('kitestring', HIT2, 'To Kitestring Stair', 'sold'), to('wanderingnell', HIT2, 'To Wandering Nell', 'sold')],
      houses: [[24, 21, 4, 3, 'Ropes and Sundries', 'saltbrightTeal', 28], [32, 22, 4, 3, 'The Other Leg, Tailors', 'saltbright', 32], [12, 11, 5, 3, 'Hot Eels, Cold Eels', 'saltbrightYolk', 26], [40, 11, 5, 3, 'The Knot Inn', 'saltbrightTeal', 36], [40, 34, 5, 3, 'Court of Knots', 'saltbright', 34], [24, 34, 4, 3, 'Second-Hand Sea', 'saltbrightYolk', 24]],
      people: [
        { at: [14, 35], name: 'Dilly Wren', role: 'postmistress of no boat at all', sprite: 'npc_captain', lines: ['I turned round for ONE pie. She’s been sold. Somebody has sold the Tuesday!', 'It’s Auntie Halfprice, on the big deck in the middle. She only ever sells a thing once a day, so there’s still time.'], after: ['hitchmarket', 'halfprice', ['A receipt. I have a receipt for my own boat. I am going to frame it. East mooring, when you’re ready.']] },
        { at: [43, 38], name: 'Judge Barnaby Splice', role: 'judge of the Court of Knots', sprite: 'npc_oldman', lines: ['Any quarrel in Hitchmarket is settled with one rope. If you can both undo it, you were never really quarrelling.', 'My letter? It’s from me. I posted it to see how long it would take.'] },
        { at: [21, 25], name: 'Percival', role: 'sells one shoe', sprite: 'npc_merchant', lines: ['One shoe. Left. I’m not a shoe shop, I’m a story.'], after: ['hitchmarket', 'touts', ['You found the RIGHT one? No. Keep it. If I sell the pair I’ve got nothing to say.']] },
        { at: [29, 13], name: 'Lamp Annie', role: 'lantern lighter', sprite: 'npc_barmaid', lines: ['Three red crates on the north deck, and the shuffler swears your prize is under one. He’s honest. It’s under the one he doesn’t look at.', 'He looks at the left one a lot, that lad. And the middle one.'] },
      ],
      props: [['op_lantern', 23, 22], ['op_lantern', 36, 22], ['op_lantern', 23, 28], ['op_lantern', 36, 28], ['op_lantern', 11, 24], ['op_lantern', 18, 28], ['op_lantern', 42, 23], ['op_lantern', 49, 23], ['op_lantern', 26, 12], ['op_lantern', 33, 16], ['op_lantern', 10, 34], ['op_lantern', 17, 34], ['op_stall', 11, 27], ['op_stall', 15, 24], ['op_stall', 45, 27], ['op_stall', 47, 24], ['op_stall', 13, 16], ['op_stall', 30, 39], ['f_barrel', 40, 39], ['f_crate', 49, 39], ['op_postbox', 11, 38], ['op_signal', 33, 27]],
      rest: [46, 15], services: ['Ropes and Sundries', 'Buy Back the Tuesday', 'Supernova', 'Thousand Sunny', 'halfprice'],
      items: [['potion', 16, 38], ['fish', 18, 12], ['shard', 48, 35]],
      fights: [
        { key: 'touts', at: [19, 26], kind: 'pack', lv: 12, rounds: [['hand', 'crab'], ['gunner', 'hand']], leaves: 'potion', name: 'Everything Must Go', intro: '“You look like somebody who needs a lamp.” You have a lamp. “You look like somebody who HAD a lamp.”', between: ['His cousin has the matching pair. His cousin has a gun, also for sale.'], won: 'They sell you your lamp back at cost, which is nice of them, and leave behind a purse and one right shoe.' },
        { key: 'appeal', at: [47, 37], kind: 'guard', lv: 12, hp: 1.15, foes: ['gunner', 'drift'], name: 'An Appeal Against the Court', opens: 'court', intro: 'Two people have lost a case at the Court of Knots and have decided the knot was biased.', won: 'The knot’s decision is final. Judge Splice unlocks the evidence deck, since you’re passing.' },
        { key: 'halfprice', at: [30, 26], kind: 'duel', lv: 13, hp: 1.28, foes: ['halfprice'], main: true, mechanics: ['STAGGER'], name: 'Auntie Halfprice', opens: 'sold', intro: '“One mail boat, one careful owner, currently shouting. Half price! Double or nothing, dear. You put up the boat you haven’t got, and I put up the one I have.”', won: '“Sold,” says Auntie Halfprice from the floor, delighted, and writes you a receipt. “No refunds. I never liked how she looked at me anyway.” The Tuesday is back at the east mooring with a ribbon on.' },
        { key: 'post', at: [28, 23], kind: 'board', mission: 's026d7d84' },
        { key: 'post2', at: [36, 13], kind: 'board', mission: 's9ca6e7b0' },
      ],
      bars: [{ key: 'court', at: [[51, 37]], sprite: 'op_gate', name: 'Evidence Deck', line: 'EVIDENCE. NO ENTRY. The Court has the key, and the Court is having trouble with an appeal.' }, { key: 'sold', at: [], sprite: 'op_gate', name: 'The Tuesday, Sold', line: 'There is a SOLD sign on the Tuesday’s mast. Auntie Halfprice, big deck, middle of the market. Dilly has borrowed a rowing boat, but it won’t go north.' }],
      stash: [['elixir', 52, 36]],
      secret: { kind: 'find', name: 'The Honest Shuffler', hint: 'Three red crates on the north deck. It is under the one the shuffler never looks at.', right: 2, parts: [['Left Crate', 26, 15], ['Middle Crate', 29, 16], ['Right Crate', 32, 13]], sprite: 'op_redcrate', step: 'A very small fish looks up at you. “Ooh, bad luck,” says somebody, and means it.', done: 'It’s there. It was always going to be there. The shuffler shakes your hand with tears in his eyes. Eleven years, and nobody has ever just watched him.', reward: { gold: 260, items: { elixir: 1 } } },
    },

    kitestring: {
      name: 'Kitestring Stair', role: 'wild', shape: 'switchback', look: 'highlands', ground: 'terrace', stage: 'ledges', hour: 'breeze', music: 'highlands',
      note: 'Four green ledges in a wind that never sits down. People here don’t post letters. They let out string.',
      exits: [to('hitchmarket', KIT1, 'To Hitchmarket'), to('blankspot', KIT2, 'To the white square', 'white'), to('sayagain', KIT1, 'To the Say-Again Caves', 'guns')],
      houses: [[17, 25, 5, 3, 'String and Sons', 'saltbrightTeal', 22], [28, 13, 4, 3, 'The Top House', 'saltbright', 24]],
      people: [
        { at: [24, 46], name: 'Jory Fetch', role: 'kite boy', sprite: 'npc_boy', lines: ['Chair kites come down from the top. Only down! I’ve asked.', 'Walk the flag ring on the second ledge the way the wind goes, and the wind notices. North, east, south, west.'], after: ['kitestring', 'lou', ['They shot at my kite. MY kite. And you went up there and—can I carry something? Anything? I can carry the bag.']] },
        { at: [34, 14], name: 'Granny Updike', role: 'letter: a kite pattern', sprite: 'npc_oldwoman', lines: ['He drew it from memory, bless him. It’ll fly like a brick. I’ll make it tonight.', 'The white square? I can see it from up here, some evenings. Due west, straight as a plumb line. I never told the chart girl. It looked private.'] },
      ],
      props: [['op_kite', 21, 45], ['op_kite', 33, 45], ['op_kite', 14, 36], ['op_kite', 30, 38], ['op_kite', 41, 28], ['op_kite', 13, 24], ['op_kite', 24, 18], ['op_kite', 34, 16], ['op_windsock', 36, 41], ['op_windsock', 14, 28], ['op_windsock', 36, 24], ['op_postbox', 29, 47]],
      rest: [28, 28],
      items: [['feather', 20, 47], ['potion', 19, 33], ['herb', 37, 27]],
      fights: [
        { key: 'updraughts', at: [16, 37], kind: 'pack', lv: 12, hp: 2, foes: ['updraught', 'updraught'], leaves: 'feather', name: 'Two Updraughts', intro: 'The wind has got into the washing. The washing has got ideas.', won: 'You peg them back out. One of them leaves you a feather by way of thanks.' },
        { key: 'cutters', at: [22, 28], kind: 'guard', lv: 13, hp: 0.97, foes: ['hand', 'updraught', 'gunner'], main: true, name: 'The String Cutters', opens: 'chair1', intro: 'Grey coats, long scissors. “Unlicensed messages. Every one of these strings is an unpaid stamp.”', won: 'They run for it, straight off the ledge, and the wind catches their coats and takes them out to sea quite gently. The first chair kite is clear.' },
        { key: 'lou', at: [26, 15], kind: 'duel', lv: 13, hp: 0.95, foes: ['lou'], main: true, mechanics: ['INTIMIDATION'], name: 'Ledger Lou', opens: 'guns', intro: '“Lou. Gunner on the Final Notice.” She doesn’t get up. She has a rifle on her knee as long as the ledge, and a pencil behind her ear. “I write down every shot. This page is you.”', won: 'She turns to a clean page, writes MISSED, and underlines it. “Haven’t written that in a while.” She looks out over the string, all the way down. “You could see her from here, you know. Madam. Before she got the ship. She had a kite.”' },
        { key: 'post', at: [36, 34], kind: 'board', mission: 's9ca6e7b7' },
      ],
      bars: [{ key: 'chair1', at: [[40, 17]], sprite: 'op_gate', name: 'Cut String', line: 'The rail to the chair kite is shut. Somebody has been at the string with scissors, one ledge down.' }, { key: 'guns', at: [], sprite: 'op_gate', name: 'Under Lou’s Gun', line: 'The lane north goes right under the top ledge, and Ledger Lou is up there with her pencil.' }, { key: 'white', at: [], sprite: 'op_gate', name: 'The White Square', line: 'There is nothing on the chart there. That’s rather the point.', by: ['sayagain', 'snap'] }],
      jumps: [[41, 17, 24, 47, 'Chair kite, down to the landing']],
      secret: { kind: 'loop', name: 'The Way the Wind Goes', hint: 'On the second ledge, walk the ring of flags the way the wind goes: north, east, south, west.', parts: [['North Flag', 24, 33], ['East Flag', 27, 35], ['South Flag', 24, 37], ['West Flag', 21, 35]], sprite: 'op_ringstone', flat: true, step: 'Your coat lifts, a little.', wrong: 'The wind drops. You have gone against it.', done: 'For one moment you weigh nothing at all. When your feet come down, there is a parcel under them that somebody let go of, one island and many years away.', reward: { gold: 280, items: { feather: 2, elixir: 1 } } },
    },

    wanderingnell: {
      name: 'Wandering Nell', role: 'wild', shape: 'fork', look: 'frost', stage: 'floe', hour: 'aurora', music: 'frost',
      note: 'Nell is an ice floe. She was over there yesterday. The people on her say it is everybody else who keeps moving.',
      exits: [to('hitchmarket', NEL, 'To Hitchmarket')],
      houses: [[33, 13, 4, 3, 'Fourth Winter House', 'saltbrightTeal', 22]],
      people: [
        { at: [27, 39], name: 'Hettie Fay', role: 'ice pilot', sprite: 'npc_miner', lines: ['Left arm’s short and thin. Right arm’s long and nobody falls in. I don’t give advice, I give arms.', 'The stove house by the right arm has gone out. There’s live coals in the brazier here, if you’re quick over the ice.'], after: ['wanderingnell', 'hush', ['Hush let you by? She’s not let ME by, and I steer.']] },
        { at: [37, 34], name: 'Little Osk', role: 'letter: “Come home, all is forgiven”', sprite: 'npc_boy', lines: ['Home’s coming HERE, though. We’re nearly at it. Hettie says Thursday.'] },
      ],
      props: [['op_ice', 22, 34], ['op_ice', 13, 21], ['op_ice', 20, 24], ['op_ice', 46, 22], ['op_ice', 38, 31], ['op_ice', 40, 17], ['op_ice', 21, 14], ['op_ice', 24, 12], ['op_sled', 34, 36], ['op_signal', 26, 13], ['op_postbox', 32, 39]],
      rest: [38, 16],
      items: [['pelt', 12, 27], ['fish', 45, 27], ['potion', 27, 17]],
      fights: [
        { key: 'pups', at: [19, 29], kind: 'pack', lv: 13, hp: 1.1, foes: ['floe', 'floe', 'floe'], leaves: 'pelt', name: 'Three Wet Dogs', intro: 'They would like you to throw something. They would like it to be you.', won: 'You throw the stick. All three bring back a different stick.' },
        { key: 'haulers', at: [42, 29], kind: 'guard', lv: 14, hp: 1.75, foes: ['rime', 'floe'], leaves: 'potion', name: 'Hauling Nell Home', intro: 'It has a rope round the whole island and is pulling. It has been pulling since the thaw. Nell has not noticed.', won: 'It puts the rope down, looks at how far there is to go, and accepts a sandwich.' },
        { key: 'hush', at: [29, 14], kind: 'duel', lv: 14, hp: 1.33, foes: ['hush'], main: true, mechanics: ['PETRIFIED_FEAR'], name: 'Hush Winterborn', intro: 'Hettie said there was somebody at the stern. There isn’t. There is snow, and a line of footprints that stops. Then the snow stands up, puts one finger to its lips, and is already behind you.', won: 'Hush sits down so that you can see her. She takes her letter, reads it, and folds it small. It is the longest anyone has heard her not say anything. Then she points: north-west, the caves, and a finger to her lips. Listen.' },
        { key: 'post', at: [39, 21], kind: 'board', mission: 's02cc015e' },
      ],
      bars: [],
      secret: { kind: 'run', name: 'A Coal for the Stove House', hint: 'Take a coal from the brazier by the landing to the cold stove on the right arm before it goes out.', steps: 46, parts: [['Live Brazier', 25, 37], ['Cold Stove', 41, 19]], sprites: ['op_brazier', 'op_stove'], step: 'You take a coal in the tongs. Out here you can hear it cooling.', out: 'It ticks, and goes grey. The snow hisses where you drop it. Back to the brazier.', wrong: 'A round iron stove, stone cold, with a kettle frozen to the top.', done: 'The stove takes it. The kettle thaws, then sings, and three people you hadn’t seen climb out of the snowbank to thank you and press things on you.', reward: { gold: 320, items: { pelt: 1, elixir: 1 } } },
    },

    sayagain: {
      name: 'The Say-Again Caves', role: 'dungeon', shape: 'maze', look: 'rift', stage: 'echoes', hour: 'glow', music: 'cave',
      note: 'The cave repeats the last thing you said. It has been doing it for so long that it has started to have opinions.',
      exits: [to('kitestring', SAY, 'To Kitestring Stair'), to('finalnotice', SAY2, 'To the Final Notice', 'mouth')],
      people: [
        { at: [12, 29], name: 'Lachlan Pool', role: 'echo listener', sprite: 'npc_scholar', lines: ['Boards are sound. Mind the edges. Mind the edges. Sorry, that second one was the cave.', 'Four chimes, hung low to high. The cave hums it all day: the deep one by the split, the one by the west wall, the one on the north shelf, then the little one by the far door.'], after: ['sayagain', 'snap', ['It’s quiet. It’s so quiet. Hello? …Oh, it’s just me. How nice.']] },
        { at: [30, 41], name: 'Wen Tidey', role: 'letter: “What did you say?”', sprite: 'npc_oldman', lines: ['Ha! She never did hear a word I said in here. Neither did I.'] },
      ],
      props: [['op_coral', 9, 30], ['op_coral', 14, 13], ['op_coral', 12, 11], ['op_coral', 30, 12], ['op_coral', 46, 15], ['op_coral', 41, 16], ['op_coral', 47, 22], ['op_coral', 31, 40], ['op_coral', 22, 22], ['op_coral', 27, 40], ['op_postbox', 13, 30]],
      rest: [46, 24],
      items: [['potion', 28, 14], ['trilobite', 11, 13], ['fish', 22, 21]],
      fights: [
        { key: 'chorus', at: [24, 30], kind: 'pack', lv: 14, hp: 0.86, rounds: [['echo', 'echo'], ['echo', 'echo', 'bilge']], leaves: 'potion', name: 'A Chorus of Repeaters', intro: '“What was that?” What was that? What was that? What—there are bats, and they are doing your voice.', between: ['That was that, that was that. More of them have come to hear it.'], won: 'They leave in good order, each saying “after you” to the next.' },
        { key: 'lurker', at: [34, 21], kind: 'roam', lv: 15, hp: 3.2, foes: ['echo:The Bat That Says It First'], main: true, name: 'The Bat That Says It First', intro: '“What are you?” it says, just before you do.', won: '“Well fought,” you say. “I was going to say that,” it says, and goes off to think.' },
        { key: 'pool', at: [46, 32], kind: 'guard', lv: 15, hp: 0.92, foes: ['crab', 'echo', 'crab'], name: 'Sideways in the Dark', opens: 'shelf', intro: 'Two crabs and a bat, blocking the boards. They are holding a meeting about you.', won: 'Motion carried: you may pass. The crabs winch up the grille on the west shelf as they go.' },
        { key: 'snap', at: [45, 13], kind: 'boss', lv: 16, hp: 0.85, foes: ['snap'], main: true, mechanics: ['PETRIFIED_FEAR'], name: 'Old Say-Again', opens: 'mouth', intro: 'Everything anyone ever said in here ended up somewhere. It ended up in a white shrimp as long as a longboat, blind as the dark, with one claw drawn back like a door. It says your name. The claw shuts, and THEN you hear it.', won: 'The last snap runs away down the tunnels and does not come back. After it, very small, come all the voices, one each, going home. The biggest shelf of rock over the sea mouth has cracked clean through, and you can see the lane. And one old sailor’s voice, over your shoulder: “South-west, mind. South-west, the white square.”' },
        { key: 'post', at: [18, 25], kind: 'board', mission: 's02cc0178' },
      ],
      bars: [{ key: 'shelf', at: [[11, 28], [12, 28]], sprite: 'op_gate', name: 'Iron Grille', line: 'A grille on a winch. The winch says “heave”. Nobody has heaved it.' }, { key: 'mouth', at: [], sprite: 'op_gate', name: 'The Sea Mouth', line: 'Dilly won’t go out by the sea mouth while the rock is shaking. “Every time it claps, a bit falls off. I have a bit. I kept it.”' }],
      secret: { kind: 'order', name: 'What the Cave Hums', hint: 'Ring the four chimes from low to high, as the listener tells it.', parts: [['Deep Chime', 28, 39], ['West Chime', 13, 23], ['Shelf Chime', 27, 13], ['Little Chime', 43, 22]], sprite: 'op_chime', step: 'The note stays where you left it.', wrong: 'The cave says it back wrong, on purpose, and all the notes fall in the water.', done: 'Low, and higher, and higher, and small. The cave is so pleased to be got right for once that it gives you something it had been keeping for itself.', reward: { gold: 340, items: { trilobite: 1, elixir: 1 } } },
    },

    finalnotice: {
      name: 'The Final Notice', role: 'dungeon', shape: 'rooms', look: 'coast', room: 'planks', stage: 'hold', hour: 'hold', music: 'grave',
      note: 'The collectors’ ship, stern to bow. She is far too big, she is mostly shelves, and every parcel on them is addressed to someone else.',
      exits: [to('sayagain', NOT, 'To the Say-Again Caves'), to('standstill', NOT, 'To the Standstill', 'anchor')],
      people: [
        { at: [27, 53], name: 'Tuppence Grieve', role: 'bosun, thinking about it', sprite: 'op_tuppence', lines: ['I didn’t see you. I’m looking at this wall. It’s a good wall. The port store’s got a loose shelf, if you like shelves.', 'She wasn’t always like this, Madam. She waited for a letter once. You’d be surprised what that does.'], after: ['finalnotice', 'arrears', ['She’s crying. She’s sat on the safe and she’s crying, and she says it’s a RELIEF. I’ve put the kettle on. Go and finish your round.']] },
        { at: [31, 45], name: 'Mr. Pinch', role: 'purser, tied to a chair by himself', sprite: 'npc_villager', lines: ['I resigned, but there’s a notice period, so I tied myself up. Count the cannon for me? I’m sure we’ve been charged for more than there are.'] },
      ],
      props: [['op_parcels', 16, 51], ['op_parcels', 29, 51], ['op_parcels', 12, 40], ['op_parcels', 20, 40], ['op_parcels', 33, 46], ['op_parcels', 12, 29], ['op_parcels', 33, 29], ['op_parcels', 12, 34], ['op_parcels', 28, 20], ['op_safe', 27, 12], ['op_desk', 19, 13], ['op_desk', 31, 21], ['op_lamp', 19, 53], ['op_lamp', 17, 30], ['op_lamp', 29, 33], ['op_lamp', 18, 16], ['op_lamp', 27, 16], ['op_postbox', 25, 28]],
      rest: [29, 41],
      items: [['potion', 33, 23], ['orb', 12, 46], ['shard', 33, 35]],
      fights: [
        { key: 'boarders', at: [18, 44], kind: 'pack', lv: 16, hp: 0.95, rounds: [['hand', 'hand'], ['hand', 'gunner', 'hand']], leaves: 'potion', name: 'Second Reminder', intro: '“This is your second reminder,” says the first. “I’m the first reminder,” says the second. They argue about it.', between: ['“And THIS is your—” “No, that’s us as well.”'], won: 'They remind each other, all the way down the companionway.' },
        { key: 'dogs', at: [23, 31], kind: 'guard', lv: 17, hp: 0.92, foes: ['clinker', 'gunner'], main: true, name: 'The Furnace Accounts', opens: 'bow', intro: 'Here is where the letters go that nobody pays for. There is a furnace, and it is well fed. It looks at the bag on your shoulder.', won: 'The furnace goes out and stays out. Down the whole gun deck, in the quiet, thousands of envelopes settle. The bow stair is open.' },
        { key: 'stores', at: [14, 32], kind: 'roam', lv: 17, hp: 1.4, foes: ['bilge', 'scald', 'bilge'], name: 'Lost in the Port Store', opens: 'chest', intro: 'Something has nested in Returns.', won: 'You readdress the nest. Behind it, as somebody told the wall, is a loose shelf.' },
        { key: 'arrears', at: [22, 13], kind: 'boss', lv: 18, hp: [0.6, 0.58], rounds: [['gunner', 'hand'], ['arrears']], main: true, mechanics: ['INTIMIDATION'], name: 'Madam Arrears', opens: 'anchor', intro: '“You’re late,” says Madam Arrears. She has a coat the colour of rain and a sword as thin as a ruled line. “Everyone is always late. I decided somebody ought to charge for it. See to them.”', between: ['She caps her pen. She stands up, and up. “I see. Then I shall have to add it up myself.”'], won: 'The sword goes into the desk to the hilt and stays there. Dilly has come up the stair, out of breath, holding an envelope gone soft with age. “It was under the lining of the bag. It’s been under the lining for thirty years. It’s for you.” Madam Arrears reads it standing up, and then she has to sit down. After a while she says, “Bring up the anchor. Let them by.”' },
        { key: 'post', at: [26, 45], kind: 'board', mission: 's0285258b' },
      ],
      bars: [{ key: 'bow', at: [[22, 26], [23, 26]], sprite: 'op_gate', name: 'Bow Stair', line: 'STAFF ONLY. It is warm to the touch. Something on this deck is being burnt.' }, { key: 'chest', at: [[15, 27], [16, 27]], sprite: 'op_gate', name: 'Loose Shelf', line: 'A shelf across the doorway, stuffed with Returns. It’s wedged from the port store.' }, { key: 'anchor', at: [], sprite: 'op_gate', name: 'The Great Anchor', line: 'The Final Notice lies right across the last lane at anchor. Only her captain can move her.' }],
      stash: [['elixir', 13, 21]],
      secret: { kind: 'count', name: 'Mr. Pinch’s Cannon', hint: 'Count the cannon on board, then tell the invoice on the stern wall. Some of them may be painted wood; count them all.', answer: 5, choices: [4, 5, 6, 12], parts: [['Cannon', 12, 32], ['Cannon', 34, 31], ['Cannon', 11, 42], ['Cannon', 34, 43], ['Cannon', 34, 21], ['The Invoice', 20, 50]], sprites: ['op_cannon', 'op_cannon', 'op_cannon', 'op_cannon', 'op_cannon', 'op_book'], step: 'You knock on it. It is made of wood, and painted, quite well.', ask: 'The invoice: “To cannon, iron, best quality:” and a number rubbed out so often there’s a hole.', wrong: '“That’s not what we were charged for,” says a voice from a chair.', done: '“FIVE!” cries Mr. Pinch. “We paid for twelve!” He is so happy he unties himself, and gives you the difference.', reward: { gold: 480, items: { orb: 1 } } },
    },

    standstill: {
      name: 'The Standstill', role: 'finale', shape: 'spiral', look: 'beach', ground: 'salt', stage: 'stillwater', hour: 'white', music: 'rift',
      note: 'No wind. No tide. One white path goes round and in, and round and in, and the sea lies beside it like something put down for a moment.',
      exits: [to('finalnotice', STI, 'To the Final Notice')],
      people: [
        { at: [27, 50], name: 'Dilly Wren', role: 'postmistress of the Tuesday', sprite: 'npc_captain', lines: ['One left in the bag. It just says “To Whoever Is at the End.” In my mother’s writing.', 'She could never find who it was for. Everything that ever went missing on this route went missing here.'], after: ['standstill', 'unclaimed', ['Did you see? It’s using the Wednesday as a hat. That was my mother’s boat. I thought I’d mind.']] },
      ],
      props: [['op_spire', 15, 14], ['op_spire', 32, 13], ['op_spire', 47, 16], ['op_spire', 9, 30], ['op_spire', 13, 44], ['op_spire', 45, 28], ['op_spire', 18, 26], ['op_spire', 34, 20], ['op_spire', 24, 41], ['op_spire', 36, 43], ['op_buoy', 24, 25], ['op_buoy', 33, 29], ['op_postbox', 26, 28], ['op_postbox', 31, 26], ['op_shell', 44, 18]],
      rest: [45, 17],
      items: [['orb', 9, 29], ['amphora', 30, 43], ['potion', 16, 27]],
      fights: [
        { key: 'calms', at: [11, 27], kind: 'pack', lv: 18, hp: 2.2, foes: ['calm', 'calm'], leaves: 'orb', name: 'A Dead Calm', intro: 'Two pieces of the quiet get up. They would like you to sit down now. You’ve come such a long way.', won: 'You did not sit down. Something puts an orb by your foot, as one might for a guest who can’t stay.' },
        { key: 'kept', at: [42, 16], kind: 'guard', lv: 19, hp: 1.28, foes: ['calm', 'drift', 'puff'], main: true, name: 'Things That Never Arrived', intro: 'A sailor who was due back in spring. A clock sent as a present. They have been together so long that they have forgotten which of them is the post.', won: 'You read them their labels. They stand a little straighter. They know where they were going now, which is the main thing.' },
        { key: 'unclaimed', at: [28, 27], kind: 'boss', lv: 20, hp: 0.57, foes: ['unclaimed'], main: true, mechanics: ['ALMIGHTY_WILL'], name: 'The Unclaimed', intro: 'The wreck in the middle has a name on its bow: WEDNESDAY. Then the wreck looks at you. It wears the boat like a shell, and all down its great pale arms are parcels and bottles and rings and one small shoe: everything ever lost, all of it dusted, all of it kept. Nobody has ever sent it anything. It lifts a claw as wide as a door over the last thing you’ve got.', won: 'You hold up the envelope. It is a very big claw, and it takes it very gently. It cannot read, so Dilly reads it out: “Dear Whoever, I hope you’re well. Thank you for looking after our things.” For a long time it doesn’t move. Then the wind gets up.' },
        { key: 'post', at: [20, 45], kind: 'board', mission: 's02515438' },
      ],
      bars: [],
      secret: { kind: 'carry', name: 'One Small Shoe', hint: 'Carry the small shoe from the outer bend to the postbox-shaped rock on the inner ring.', parts: [['Small Shoe', 10, 34], ['Rock Like a Postbox', 38, 27]], sprites: ['op_shoe', 'op_rockbox'], step: 'A child’s shoe, cleaned and stuffed with moss so it would keep its shape.', wrong: 'A rock with a slot worn in it, just wide enough for a letter, or a hand.', done: 'You post it. A long way down something says “thank you” in no particular language, and the slot returns, with interest, a kindness.', reward: { gold: 560, items: { elixir: 2 } } },
    },

    blankspot: {
      name: 'The White Square', role: 'wild', shape: 'islet', look: 'meadow', stage: 'unfinished', hour: 'paper', music: 'forest',
      note: 'It isn’t on the chart because the man who drew the first chart lives here, and he wanted one place left to wonder about.',
      exits: [to('kitestring', BLA, 'To Kitestring Stair')],
      people: [{ at: [23, 22], name: 'Nobody Much', role: 'he says', sprite: 'op_nobody', lines: ['You drew the lines, then. Both of them. Most people only draw the one and call it a day.', 'Tell the girl with the brush she can paint it in if she likes. Or not. I should think about “not”.'] }],
      props: [['op_easel', 18, 13], ['op_easel', 24, 18], ['op_easel', 14, 20], ['op_buoy', 13, 23], ['t_bench', 20, 13], ['op_postbox', 22, 24]],
      rest: [17, 21],
      items: [['orb', 14, 15], ['dinobone', 25, 21], ['elixir', 20, 11]],
      fights: [
        { key: 'draft', at: [21, 14], kind: 'duel', lv: 19, hp: 1.2, foes: ['nobody:The First Draft'], mechanics: ['DAMAGE_CHECK'], leaves: 'elixir', name: 'The First Draft', intro: '“It’s only a sketch,” says Nobody Much. He holds up the drawing and lets go of it, and it doesn’t fall down. It looks like him, only taller, the way one does draw oneself. “I’ve been meaning to rub him out.”', won: 'It bows, folds itself in four, and gets back on the easel. In the corner of the paper, where there was nothing, is a very good likeness of you.' },
        { key: 'post', at: [16, 17], kind: 'board', mission: 's025153fc' },
      ],
      bars: [],
    },
  };

  const world = {
    universe: 'One Piece', name: 'The Late Round', start: 'loguetown', hub: 'pennywharf', foes, faces: { 'The First Draft': 'op_nobody' }, stages, areas,
    legend: ['👑 You', '⛵ The Tuesday', '◆ Battle', '✚ Recovery'], post: 'op_post', jump: 'op_chair',
    lights: { op_lantern: '#ffb45c', op_lamp: '#ffcf7a', op_coral: '#4fe3e0', op_oven: '#ff8a4a', op_brazier: '#ff9a4a' },
    trees: { coast: ['op_palm', 'map_outskirts_b'], beach: ['op_palm', 'op_palm'], highlands: ['map_outskirts_e', 'map_outskirts_a'], steppe: ['map_outskirts_a', 'map_outskirts_b'], frost: ['map_frost_a', 'map_frost_a'], meadow: ['map_outskirts_a', 'map_outskirts_a'] },
    flowers: { coast: ['t_tallgrass', 'map_outskirts_c'], beach: ['t_tallgrass', 'o_rubble'], steppe: ['op_seedling', 't_tallgrass', 'op_seedling'], highlands: ['map_outskirts_c', 't_tallgrass'], volcanic: ['o_rubble'], ruins: ['t_reed', 'o_rubble'], rift: ['o_rubble'], frost: ['o_rubble'], meadow: ['map_outskirts_c', 't_fern', 't_lily'] },
    /* The mail boat at the quay, two steps from where you arrive in Loguetown, and the postmistress beside it. */
    doors: [{ on: 'loguetown', at: [13, 24], land: [13, 23], face: 'up', to: 'pennywharf', name: 'The Tuesday, mail boat', sprite: 'op_tuesday', boat: true, light: null }],
    greeters: [{ on: 'loguetown', at: [12, 23], name: 'Dilly Wren', role: 'postmistress of the Tuesday', sprite: 'npc_captain', lines: ['Mail boat’s in. She’s called the Tuesday, because that’s when she’s meant to leave.', 'Eleven letters, eleven islands, and I can’t lift the bag and hold the wheel. Step aboard and pick a place off the chart. Pennywharf first: it’s closest, and they do pie.'], after: ['standstill', 'unclaimed', ['Round’s done. First time in thirty years. There’s a new bag already, of course, but there’s no hurry about it.']] }],
    finale: { area: 'standstill', key: 'unclaimed' },
    ending: { line: '📬 The last letter is delivered. The wind is back at the Standstill.', hour: 'breeze', areas: ['standstill'] },
    /* The voyage, for the goal chip: the next one of these that still stands. Both ways out of Pennywharf come before Hitchmarket. */
    road: [['pennywharf', 'gulls'], ['pennywharf', 'inspector'], ['thimblecays', 'moult'], ['thimblecays', 'tuppence'], ['puffclock', 'keeper'], ['simmerdown', 'stokers'], ['simmerdown', 'sleepers'], ['simmerdown', 'lid'], ['ribhollow', 'cooper'], ['ribhollow', 'heron'], ['hitchmarket', 'halfprice'], ['kitestring', 'cutters'], ['kitestring', 'lou'], ['wanderingnell', 'hush'], ['sayagain', 'lurker'], ['sayagain', 'snap'], ['finalnotice', 'dogs'], ['finalnotice', 'arrears'], ['standstill', 'kept'], ['standstill', 'unclaimed']],
    roadName: 'Sail the Late Round',
    /* The sea chart, in squares: columns A to F, rows 1 to 8, north at the top. Also where each place sits on the list of areas. */
    chart: { loguetown: [1.1, 7.3], merry: [2.5, 7.6], wano: [3.9, 7.4], onigashima: [5.3, 7.6], pennywharf: [1.2, 6.0], thimblecays: [3.1, 6.3], simmerdown: [5.0, 5.9], puffclock: [0.8, 4.5], ribhollow: [0.9, 3.0], hitchmarket: [3.4, 4.8], kitestring: [5.2, 3.5], wanderingnell: [5.4, 2.3], sayagain: [4.5, 1.5], finalnotice: [2.7, 1.5], standstill: [1.2, 0.7], blankspot: [2.5, 3.5] },
    sea: {
      cols: 6, rows: 8, boat: 'the Tuesday',
      /** The wash each island gets on the chart. */
      tones: { loguetown: '#d9c9a6', pennywharf: '#f4d28e', thimblecays: '#ffe9b0', simmerdown: '#c8785c', puffclock: '#bcd86e', ribhollow: '#b7c8c0', hitchmarket: '#c98a5a', kitestring: '#8fcf9a', wanderingnell: '#f2fbff', sayagain: '#a48fe0', finalnotice: '#b06a4c', standstill: '#fbe6de', blankspot: '#ffffff' },
      /** An island that will not keep still: where it lies after every few fights won. */
      drift: { wanderingnell: [[5.4, 2.3], [3.6, 3.0], [5.5, 0.8]] }, driftEvery: 3,
      /** The white square: two people on two islands each point at it. A line is on the chart once the fight is won. */
      hidden: { area: 'blankspot', bearings: [{ from: 'kitestring', dir: [-1, 0], by: ['kitestring', 'lou'], who: 'Granny Updike, Kitestring Stair', words: 'due west' }, { from: 'sayagain', dir: [-1, 1], by: ['sayagain', 'snap'], who: 'A voice in the Say-Again Caves', words: 'south-west' }],
        found: 'The water goes the colour of paper. There is an island here, small and green, and a man on it, waving with a paintbrush.' },
      empty: ['Only water. A good square of it, though.', 'Dilly looks, politely, for quite a while. “No.”', 'A gull is sitting on the sea here. It has nothing to say.', 'Deep, blue and empty. You feel you’ve disturbed it.'],
      /** What people have lost along the lanes. The first time you sail one, you fish it out. */
      flotsam: [
        { lane: ['loguetown', 'pennywharf'], text: 'A crate of pies, floating, still warm.', gold: 40, items: { meat: 1 } }, { lane: ['pennywharf', 'thimblecays'], text: 'A hat box with a fish in it. The fish seems happy. You take the ribbon.', gold: 60 },
        { lane: ['pennywharf', 'puffclock'], text: 'A raft of dandelion fluff with a jar aboard.', items: { honey: 1 } }, { lane: ['thimblecays', 'simmerdown'], text: 'A bottle. The note says “Never mind, found it.”', gold: 80 },
        { lane: ['puffclock', 'ribhollow'], text: 'An oar with somebody’s good-luck charm tied to it.', items: { feather: 1 } }, { lane: ['hitchmarket', 'simmerdown'], text: 'A barrel marked NOT PIES. It is potions.', items: { potion: 2 } },
        { lane: ['hitchmarket', 'ribhollow'], text: 'A door. You knock. You keep the brass knocker.', gold: 110 }, { lane: ['hitchmarket', 'wanderingnell'], text: 'A block of ice with something old in it.', items: { trilobite: 1 } },
        { lane: ['hitchmarket', 'kitestring'], text: 'The other end of a very long piece of string. You tug it. Something tugs back, and lets go of a parcel.', items: { orb: 1 } }, { lane: ['kitestring', 'sayagain'], text: 'A cork, and under the cork a bottle, and in the bottle a very small storm. It gets out.', items: { shard: 1 } },
        { lane: ['sayagain', 'finalnotice'], text: 'A whole sack of letters, dumped. Dilly sorts them on the deck, in silence. One was full of old coins for the finder.', gold: 220 }, { lane: ['finalnotice', 'standstill'], text: 'Nothing floats here. It just waits. You pick up an elixir as you might from a table.', items: { elixir: 1 } },
        { lane: ['kitestring', 'blankspot'], text: 'A paintbrush, still wet.', gold: 200 },
      ],
      /** One line for the way over, said in turn. */
      talk: ['The Tuesday finds her wind and leans on it.', 'Dilly hums something with no tune in it at all.', 'Somebody has to hold the bag. It is you.', 'A lamp goes by a long way off, and does not answer.', 'You eat something out of paper with your feet over the side.', '“Left a bit,” says Dilly. There is nothing to the left.', 'The gulls keep up for an hour, for the company.', 'For a while there is no land anywhere, and nobody minds.'],
    },
  };

  /* The light of each island. dark and tint are the 2D view's, the rest is the 3D view's. */
  Object.assign(root.AVAreaData.hours, {
    morning: { dark: 0, clear: 'rgba(255,246,214,0.55)', tint: 'rgba(255,236,190,0.06)', sky: '#a9dcf2', sun: '#fff3d6', sunI: 0.9, hemiS: '#eaf6ff', hemiG: '#b3a98c', hemiI: 0.62, night: 0.05, lampI: 0.4 },
    noon: { dark: 0, clear: 'rgba(226,255,250,0.6)', tint: 'rgba(120,240,240,0.05)', sky: '#6fd0ee', sun: '#ffffff', sunI: 0.95, hemiS: '#d8f8ff', hemiG: '#c9b98a', hemiI: 0.62, night: 0, lampI: 0.3 },
    gold: { dark: 0.03, clear: 'rgba(255,226,150,0.6)', tint: 'rgba(255,176,64,0.15)', sky: '#ffcf86', sun: '#ffd890', sunI: 0.95, hemiS: '#ffeac4', hemiG: '#9a8450', hemiI: 0.6, night: 0.12, lampI: 0.7 },
    ember: { dark: 0.2, clear: 'rgba(255,190,150,0.35)', tint: 'rgba(255,96,40,0.14)', sky: '#b4604c', sun: '#ffb98a', sunI: 0.62, hemiS: '#f0b9a4', hemiG: '#6a4038', hemiI: 0.68, night: 0.34, lampI: 1.5 },
    mist: { dark: 0.05, tint: 'rgba(198,216,218,0.2)', sky: '#c3d0d0', sun: '#eef4f0', sunI: 0.45, hemiS: '#e6efee', hemiG: '#8d9490', hemiI: 0.85, night: 0.16, lampI: 0.9 },
    lantern: { dark: 0.3, clear: 'rgba(255,220,180,0.3)', tint: 'rgba(38,58,120,0.16)', sky: '#24375c', sun: '#ffdcae', sunI: 0.44, hemiS: '#b5bfe6', hemiG: '#5d4a4c', hemiI: 0.66, night: 0.55, lampI: 1.9 },
    breeze: { dark: 0, clear: 'rgba(236,250,255,0.5)', tint: 'rgba(190,240,255,0.06)', sky: '#92ccf4', sun: '#fff8e2', sunI: 0.92, hemiS: '#e2f2ff', hemiG: '#8fa56a', hemiI: 0.6, night: 0.04, lampI: 0.4 },
    aurora: { dark: 0.2, clear: 'rgba(170,255,226,0.4)', tint: 'rgba(60,220,170,0.12)', sky: '#24566b', sun: '#c9fff0', sunI: 0.5, hemiS: '#a6ecdc', hemiG: '#52709c', hemiI: 0.7, night: 0.42, lampI: 1.6 },
    glow: { dark: 0.3, clear: 'rgba(150,240,255,0.4)', tint: 'rgba(30,190,210,0.14)', sky: '#16304a', sun: '#a9f0f4', sunI: 0.4, hemiS: '#8fd6ea', hemiG: '#3a3f72', hemiI: 0.78, night: 0.55, lampI: 1.8 },
    hold: { dark: 0.24, tint: 'rgba(255,196,120,0.09)', sky: '#1d1418', sun: '#ffe2b8', sunI: 0.46, hemiS: '#e0c8b0', hemiG: '#4c3a34', hemiI: 0.68, night: 0.45, lampI: 1.8 },
    white: { dark: 0, clear: 'rgba(255,250,255,0.55)', tint: 'rgba(246,232,240,0.16)', sky: '#ece4ea', sun: '#fff4ec', sunI: 0.62, hemiS: '#fbf4f8', hemiG: '#b9b1c4', hemiI: 0.7, night: 0.04, lampI: 0.4 },
    paper: { dark: 0, tint: 'rgba(255,240,205,0.16)', sky: '#f3e8cf', sun: '#fff6e0', sunI: 0.75, hemiS: '#fff8ea', hemiG: '#b8b088', hemiI: 0.68, night: 0, lampI: 0.4 },
  });
  root.AVAreaData.worlds.push(world);
})(typeof window !== 'undefined' ? window : globalThis);
