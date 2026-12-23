/* The Lamp Road: eleven areas that hang off the Demon Slayer maps, one long night walked towards morning.
 * Everything here is ours: places, people, foes and bosses. A fight with `mission` plays a Mission Board scenario the game
 * already had, at a bout post; the area round it never stages that scenario's scene.
 * Pure data, read by js/world_areas.js; the ground is js/area_layouts.js. Tiles are [x, y]. Godot: one Resource per area.
 *
 * area   { name, role, shape, look, hour, room, note, exits, houses, people, props, items, fights, bars, jumps, secret, rest }
 * fight  { key, at, kind, lv, foes | rounds, main, name, mechanics, intro, between, won, opens } or { key, at, kind: 'board', mission }
 *        `hp` multiplies the usual health of its kind (default 1). A foe is 'type' or 'type:Own Name'. `main` marks a fight that stands on the way through. `opens` names a bar.
 * bar    { key, at: [tiles], sprite, name, line } blocks tiles until the fight, secret or gate that opens it
 * exit   { to, at: [tiles you walk onto], land: where you arrive when you come from there, face, name, need } */
(function (root) {
  'use strict';
  const foes = {
    lantern: { name: 'Hollow Lantern', cls: 'MAGE', element: 'FIRE', sprite: 'mon_wisp_red' },
    ronin: { name: 'Toll Ronin', cls: 'SWORDSMAN', element: 'SWORD', sprite: 'en_Hill Bandit' },
    boar: { name: 'Thorn-Coat Boar', cls: 'MONSTROSITY', element: 'NATURE', sprite: 'en_Thornback Boar' },
    straw: { name: 'Straw Hand', cls: 'FIGHTER', element: 'NATURE', sprite: 'mon_shroom_brown' },
    reed: { name: 'Reed Walker', cls: 'ASSASSIN', element: 'WATER', sprite: 'en_Moss Sprite' },
    tarnback: { name: 'Tarnback', cls: 'TANK', element: 'WATER', sprite: 'mon_beetle_teal' },
    husk: { name: 'Kiln Husk', cls: 'TANK', element: 'FIRE', sprite: 'mon_golem_brown' },
    shade: { name: 'Paper Shade', cls: 'ASSASSIN', element: 'DARK', sprite: 'mon_ghost_white' },
    ink: { name: 'Inkblot', cls: 'MAGE', element: 'DARK', sprite: 'mon_slime_purple' },
    moth: { name: 'Dust Moth', cls: 'RANGER', element: 'WIND', sprite: 'nk_moth' },
    howler: { name: 'Snow Howler', cls: 'ASSASSIN', element: 'ICE', sprite: 'en_Frost Wolf' },
    horn: { name: 'Horn Giant', cls: 'TANK', element: 'ICE', sprite: 'en_Yeti Brute' },
    brine: { name: 'Brine Digger', cls: 'FIGHTER', element: 'EARTH', sprite: 'en_Grave Knight' },
    salt: { name: 'Salt Eye', cls: 'MAGE', element: 'ICE', sprite: 'mon_eye_gold' },
  };

  const areas = {
    lanternfold: {
      name: 'Lanternfold', role: 'hub', shape: 'court', look: 'meadow', hour: 'dusk',
      note: 'The tram line ends here and the lamps begin. Everyone in the fold leaves one burning for somebody.',
      exits: [
        { to: 'shibuya', at: [[6, 26], [6, 27]], land: [9, 26], face: 'right', name: 'Tram path' },
        { to: 'ricebell', at: [[27, 39], [28, 39]], land: [27, 36], face: 'up', name: 'Terrace road' },
        { to: 'cedarhush', at: [[47, 26], [47, 27]], land: [44, 26], face: 'left', name: 'Cedar road' },
        { to: 'shutterhouse', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Shutter lane' },
      ],
      houses: [[17, 16, 5, 3, 'The Early Loaf', 'nightlantern', 17], [31, 16, 6, 3, 'Lampkeeper’s Inn', 'nightlanternTall', 21], [36, 28, 5, 3, 'Tin and Tongs', 'nightlanternRust', 17], [15, 29, 5, 3, 'Hem & Thread', 'nightlantern', 17]],
      people: [
        { at: [24, 27], name: 'Osen', role: 'lantern mender', sprite: 'npc_oldwoman', lines: ['Blue wick means the road’s been walked tonight. Red means wait for me.', 'You follow the lamps out, one place at a time. Somebody has to get to the end of them.'], after: ['saltstair', 'below', ['Every lamp on the road went pale at once. I thought they’d failed. Then I saw why.']] },
        { at: [30, 20], name: 'Tobe', role: 'night cook', sprite: 'npc_innkeeper', lines: ['Eat first. Nobody ever ran well on pride.'] },
        { at: [23, 22], name: 'Mame', role: 'bell child', sprite: 'npc_child', lines: ['I’ve got a song for the lamps. “Water, then bread. Thread, then iron. Then bed.”', 'I ring the bell when somebody comes back. I like ringing it.'] },
      ],
      props: [['nk_well', 27, 24, 2.2], ['t_bench', 23, 26], ['t_bench', 31, 26], ['nk_rack', 14, 20], ['f_barrel', 41, 30], ['t_cart', 19, 34]],
      rest: [31, 22], services: ['Lamp Road Supply', 'Clear the East Gate', 'Mizunoe', 'Kasugai Crow', 'gatecrash'],
      items: [['herb', 19, 12], ['potion', 36, 34], ['wood', 13, 18]],
      fights: [
        { key: 'wen', at: [16, 24], kind: 'duel', lv: 5, foes: ['ronin:Wen the Gate Porter'], name: 'Wen the Gate Porter', opens: 'store', intro: '“I open this gate for people who can close one behind them. Show me.”', won: 'Wen hangs the store key on your finger. “The pond shed. It’s been waiting for somebody quick.”' },
        { key: 'gatecrash', at: [41, 24], kind: 'pack', lv: 5, rounds: [['lantern', 'lantern'], ['ronin', 'lantern']], main: true, name: 'The East Gate Crowd', intro: 'Two lamps have come loose from their posts and are looking for a face to wear.', between: ['A man in a borrowed collar steps out from behind them. “They work for me. Sort of.”'], won: 'The lamps drift back to their posts. The collar turns out to be a tablecloth.' },
        { key: 'post', at: [31, 32], kind: 'board', mission: 's044f898f' },
      ],
      bars: [{ key: 'store', at: [[36, 14]], sprite: 'nk_gate', name: 'Pond Shed Gate', line: 'Locked. A tag on it reads “Ask Wen, if Wen likes you.”' }],
      stash: [['orb', 38, 13]],
      secret: { kind: 'order', name: 'The Lamp Song', hint: 'Light the lamps in the order of the bell child’s song.', parts: [['Well Lamp', 30, 27], ['Baker’s Lamp', 22, 19], ['Tailor’s Lamp', 20, 32], ['Smith’s Lamp', 35, 30], ['Inn Lamp', 37, 19]], sprite: 'nk_lamp', step: 'The wick takes.', wrong: 'All the wicks sigh and go out. That wasn’t how the song went.', done: 'Five lamps, in tune. The well cover slides back, and there is a box on the ledge.', reward: { gold: 120, items: { orb: 1 } } },
    },

    ricebell: {
      name: 'Ricebell Terraces', role: 'wild', shape: 'switchback', look: 'meadow', hour: 'night',
      note: 'Five terraces, one above the other, and a bell over the water on each. They keep the birds off. Mostly.',
      exits: [
        { to: 'lanternfold', at: [[6, 40], [6, 41]], land: [9, 40], face: 'right', name: 'Road to Lanternfold' },
        { to: 'mistwater', at: [[45, 16], [45, 17]], land: [42, 16], face: 'left', name: 'Path over the top' },
      ],
      houses: [[23, 11, 5, 2, 'Seed Store', 'nightlantern', 13]],
      people: [
        { at: [17, 39], name: 'Goro', role: 'terrace farmer', sprite: 'npc_farmer', lines: ['One bell to a terrace. My grandmother hung them. She was careful about everything but counting.', 'If you hear a terrace that doesn’t ring, tell me. I stopped hearing them years ago.'] },
        { at: [34, 15], name: 'Fumi', role: 'seed keeper', sprite: 'npc_girl', lines: ['The scarecrow on the second terrace asked me the time yesterday. We don’t have a scarecrow on the second terrace.'], after: ['ricebell', 'scarecrow', ['It left its hat. I’ve put it on a real one.']] },
      ],
      props: [['nk_bell', 31, 38], ['nk_bell', 36, 32], ['nk_bell', 30, 26], ['nk_bell', 20, 14], ['nk_rack', 13, 38], ['t_cart', 33, 27], ['t_hay', 38, 21], ['nk_bale', 14, 32], ['nk_stonelamp', 42, 15]],
      items: [['herb', 25, 32], ['acorn', 16, 12], ['fish', 36, 27]],
      fights: [
        { key: 'boar', at: [33, 39], kind: 'roam', lv: 5, hp: 2.2, foes: ['boar'], main: true, name: 'A Boar in the Beans', intro: 'It has eaten one row neatly from end to end and is about to start the next.' },
        { key: 'bales', at: [23, 38], kind: 'guard', lv: 6, hp: 1.4, foes: ['boar', 'boar'], name: 'Two Boars, One Bale', opens: 'cut1', intro: 'They have wedged a straw bale into the gap between the terraces and are extremely proud of it.', won: 'The bale rolls free. You can climb straight up to the second terrace now.' },
        { key: 'scarecrow', at: [37, 33], kind: 'duel', lv: 6, foes: ['straw:The Extra Scarecrow'], mechanics: ['ENRAGE'], main: true, name: 'The Extra Scarecrow', intro: 'One of these is not stuffed. It is holding its breath, badly.', won: 'It bows, takes itself apart into a tidy heap, and leaves the hat.' },
        { key: 'post', at: [15, 27], kind: 'board', mission: 's020b87de' },
        { key: 'toll', at: [27, 21], kind: 'pack', lv: 7, rounds: [['ronin'], ['ronin', 'straw']], name: 'The Shortcut Toll', opens: 'cut2', intro: '“Shortcut’s ours. Long way’s free. We’re not monsters.”', between: ['“All right. Both of us, then.”'], won: 'They untie their rope and take the sign down. The cut between the terraces is open.' },
      ],
      bars: [
        { key: 'cut1', at: [[24, 36], [25, 36]], sprite: 'nk_bale', name: 'Wedged Bale', line: 'Packed in solid. Whoever did this had tusks.' },
        { key: 'cut2', at: [[24, 24], [25, 24]], sprite: 'nk_rope', name: 'Toll Rope', line: 'A rope and a sign: “Short way, pay. See the men above.”' },
        { key: 'cut3', at: [[29, 18]], sprite: 'nk_gate', name: 'Sluice Gate', line: 'The sluice between the top terraces. There is a bell-shaped hole where the handle goes.' },
      ],
      secret: { kind: 'find', name: 'The Terrace With No Bell', hint: 'One terrace has no bell over it. Dig there.', right: 3, parts: [['Loose Earth', 19, 39], ['Loose Earth', 19, 33], ['Loose Earth', 19, 27], ['Loose Earth', 19, 21], ['Loose Earth', 18, 15]], sprite: 'nk_mound', step: 'Only mud. Somewhere on this terrace a bell rings, unimpressed.', done: 'No bell rings here. A hand’s depth down is one, wrapped in a school apron, and it fits the sluice above.', opens: 'cut3', reward: { gold: 90, items: { potion: 2 } } },
    },

    cedarhush: {
      name: 'Cedarhush Wood', role: 'wild', shape: 'field', look: 'grove', hour: 'night',
      note: 'So many needles have come down that nothing here has made a footstep in a hundred years.',
      exits: [
        { to: 'lanternfold', at: [[6, 36], [6, 37]], land: [9, 36], face: 'right', name: 'Road to Lanternfold' },
        { to: 'kilnbreath', at: [[44, 8], [45, 8]], land: [44, 11], face: 'down', name: 'Kiln road' },
        { to: 'papermill', at: [[51, 32], [51, 33]], land: [48, 32], face: 'left', name: 'Mill track' },
      ],
      people: [
        { at: [15, 34], name: 'Orie', role: 'resin tapper', sprite: 'npc_farmer', lines: ['Walk where the needles are flat. The tall needles are somebody’s ceiling.', 'North clearing has a ring trodden flat. North side, east, south, west. I don’t ask who treads it.'] },
        { at: [41, 32], name: 'Danpei', role: 'charcoal carrier', sprite: 'npc_oldman', lines: ['Mill’s down that way. It still runs. Nobody’s paid to run it, but it runs.'] },
      ],
      props: [['nk_rack', 11, 38], ['t_stump', 22, 29], ['t_stump', 46, 17], ['t_log', 30, 38], ['nk_stonelamp', 13, 35], ['nk_stonelamp', 30, 24], ['nk_stonelamp', 41, 29], ['nk_stonelamp', 45, 14], ['t_mushroom', 19, 28], ['t_mushroom', 36, 22], ['t_fern', 32, 18], ['t_fern', 15, 18]],
      rest: [30, 21],
      items: [['honey', 43, 34], ['acorn', 35, 37], ['tent', 48, 19]],
      fights: [
        { key: 'reed', at: [17, 27], kind: 'roam', lv: 6, hp: 2.2, foes: ['reed'], name: 'The Quiet One', intro: 'You only see it because everything else moved in the wind.' },
        { key: 'resin', at: [32, 36], kind: 'guard', lv: 8, hp: 1.4, foes: ['ronin', 'reed'], name: 'Resin Thieves', opens: 'log', intro: '“We’re not stealing it. We’re relocating it. In buckets.”', won: 'They roll their log off the south bridge on the way out. The low road is open to the west.' },
        { key: 'needlefoot', at: [37, 19], kind: 'duel', lv: 8, foes: ['reed:Needlefoot'], mechanics: ['PETRIFIED_FEAR'], main: true, name: 'Needlefoot', intro: 'Not one needle bends under it. By the time you have understood that, it has already moved.', won: 'It leaves one deep footprint, on purpose, so you’ll know it was there.' },
        { key: 'post', at: [47, 15], kind: 'board', mission: 's020b87eb' },
      ],
      bars: [{ key: 'log', at: [[28, 36], [28, 37]], sprite: 't_log', name: 'Rolled Log', line: 'Somebody has rolled a cedar across the bridge from the far side. Fresh resin on it.' }],
      secret: { kind: 'loop', name: 'The Trodden Ring', hint: 'Walk the ring of flat needles in the north clearing: north, east, south, west.', parts: [['Flat Needles', 18, 15], ['Flat Needles', 21, 17], ['Flat Needles', 17, 19], ['Flat Needles', 14, 17]], sprite: 'nk_needles', flat: true, step: 'The needles give, softly.', wrong: 'The wood goes still. You have stepped out of the ring.', done: 'Something very large and very polite breathes out. When you look round, there is honey on a leaf, and a purse.', reward: { gold: 150, items: { honey: 1, potion: 1 } } },
    },

    mistwater: {
      name: 'Mistwater Tarn', role: 'wild', shape: 'ring', look: 'marsh', hour: 'night',
      note: 'The road goes round. The causeway goes to the middle. Nobody has ever needed to be told which is which.',
      exits: [
        { to: 'ricebell', at: [[27, 41], [28, 41]], land: [27, 38], face: 'up', name: 'Path to the terraces' },
        { to: 'snowhorn', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Pass road' },
      ],
      houses: [[30, 36, 5, 2, 'Ferry House', 'nightlantern', 13]],
      people: [
        { at: [24, 36], name: 'Ichiyo', role: 'ferrykeeper', sprite: 'npc_oldwoman', lines: ['My lamp’s on the north-west bank. My landing’s on the east spit. One of us was tired that night.', 'A boat will come to any lamp, love. It just has to be on the post.'], after: ['mistwater', 'secret', ['There he is, and only eleven years late. I told him the kettle was on.']] },
        { at: [29, 13], name: 'Riku', role: 'eel catcher', sprite: 'npc_fisherman', lines: ['Tarnbacks are slow until they aren’t. If one asks to be shown something, show it. Hard.'] },
      ],
      props: [['nk_boat', 19, 33], ['nk_boat', 37, 20], ['nk_stonelamp', 24, 38], ['nk_stonelamp', 14, 26], ['nk_stonelamp', 41, 24], ['nk_stonelamp', 26, 13], ['t_reed', 16, 28], ['t_reed', 38, 29], ['t_reed', 18, 17], ['nk_rack', 36, 36]],
      items: [['fish', 10, 22], ['fish', 43, 29], ['orb', 30, 23]],
      fights: [
        { key: 'reeds', at: [10, 27], kind: 'pack', lv: 8, foes: ['reed', 'reed'], name: 'Reeds, Walking', intro: 'You count nine reeds. You look away. Seven.' },
        { key: 'elder', at: [42, 26], kind: 'duel', lv: 9, foes: ['tarnback:Elder Tarnback'], mechanics: ['DAMAGE_CHECK'], main: true, name: 'Elder Tarnback', intro: 'It has seen four hundred autumns and would like to be shown something new.', won: 'It considers you for a long time, and then it moves over.' },
        { key: 'drowned', at: [26, 24], kind: 'pack', lv: 10, foes: ['lantern', 'tarnback', 'lantern'], name: 'The Lit Island', intro: 'From the bank it looked like a village. From here it looks like bait.', won: 'The lights wink out. Under them somebody long ago left a very good orb.' },
        { key: 'post', at: [38, 33], kind: 'board', mission: 's9ca6e6ed' },
      ],
      secret: { kind: 'carry', name: 'The Ferry Lamp', hint: 'Carry the lamp from the north-west bank to the empty post on the east spit.', parts: [['Ferry Lamp', 14, 16], ['Empty Lamp Post', 34, 22]], sprites: ['nk_lamp', 'nk_post'], step: 'You lift the ferry lamp. It is heavier than it looks, and warmer.', wrong: 'An iron post with nothing on it. The hook is worn bright.', done: 'You hang the lamp. Out in the mist, an oar answers. The boat brings a box, and one old man, who does not stop to talk.', reward: { gold: 160, items: { elixir: 1 } } },
    },

    kilnbreath: {
      name: 'Kilnbreath', role: 'town', shape: 'streets', look: 'steppe', hour: 'night',
      note: 'The kilns breathe in at sundown and out at dawn. The town sleeps in between, warm on one side.',
      exits: [
        { to: 'cedarhush', at: [[6, 34], [6, 35]], land: [9, 34], face: 'right', name: 'Road to the wood' },
        { to: 'thousandstep', at: [[47, 14], [47, 15]], land: [44, 14], face: 'left', name: 'Ridge road' },
      ],
      houses: [[19, 19, 5, 3, 'Seconds & Sound Ones', 'nightlanternRust', 17], [26, 20, 6, 3, 'The Drying Hall', 'nightlanternTall', 21], [36, 20, 5, 3, 'Slip House', 'nightlantern', 17], [19, 28, 5, 3, 'Glazer’s Row', 'nightlantern', 17], [27, 29, 5, 3, 'Kiln Inn', 'nightlanternTall', 21], [10, 20, 5, 3, 'Clay Store', 'nightlanternRust', 17]],
      people: [
        { at: [15, 33], name: 'Kiku', role: 'potter', sprite: 'npc_blacksmith', lines: ['Cracked ones go on the wall. They’re the only honest ones.', 'They ring, if you knock. Fat one, then blue, then the chipped one. The plain one always answers last.'] },
        { at: [20, 15], name: 'Sakuzo', role: 'bellows hand', sprite: 'npc_miner', lines: ['If the kiln breathes twice, step back once.'], after: ['kilnbreath', 'bellows', ['Breathing once again. That’s all I ever asked of it.']] },
      ],
      props: [['nk_kiln', 24, 13, 2.6], ['nk_kiln', 30, 12, 2.6], ['nk_kiln', 18, 13, 2.2], ['nk_rack', 13, 27], ['nk_rack', 37, 24], ['nk_pot', 39, 27], ['nk_pot', 18, 23], ['nk_potblue', 42, 24], ['f_barrel', 38, 33], ['t_cart', 12, 32], ['nk_lamp', 18, 33], ['nk_lamp', 32, 33], ['nk_lamp', 32, 24], ['nk_lamp', 18, 27]],
      rest: [30, 27], services: ['Kilnbreath Hardware', 'Still the Second Breath', 'Kanoto', 'Kasugai Crow', 'bellows'],
      items: [['shard', 14, 17], ['shard', 42, 19], ['potion', 39, 32]],
      fights: [
        { key: 'shift', at: [22, 24], kind: 'pack', lv: 10, rounds: [['husk', 'lantern'], ['husk']], name: 'The Night Shift', intro: 'The town sleeps because something else has agreed to stay up.', between: ['The last one puts down its tray very carefully first.'], won: 'It hands you its tray. The cups on it are perfect.' },
        { key: 'crackglaze', at: [41, 21], kind: 'duel', lv: 10, foes: ['husk:Crackglaze'], mechanics: ['OVERWHELMING_POWER'], name: 'Crackglaze', intro: 'Every crack in it has been filled with gold. It would like more gold.', won: 'It cools with a sound like far-off cutlery.' },
        { key: 'bellows', at: [27, 15], kind: 'boss', lv: 11, foes: ['husk:The Second Breath', 'lantern'], mechanics: ['ABSORB_FIRE'], main: true, name: 'The Second Breath', opens: 'cold', intro: 'The kiln breathes out. Then, from behind it, something else does.', won: 'One breath, then quiet. The cold kiln at the end of the row ticks open.' },
        { key: 'post', at: [12, 29], kind: 'board', mission: 's020b8805' },
      ],
      bars: [{ key: 'cold', at: [[31, 10], [32, 10]], sprite: 'nk_gate', name: 'Cold Kiln Door', line: 'Bricked up from inside, still faintly warm.' }],
      stash: [['elixir', 31, 9]],
      secret: { kind: 'order', name: 'The Pot Wall', hint: 'Ring the four cracked pots in the potter’s order.', parts: [['Fat Pot', 36, 17], ['Blue Pot', 42, 17], ['Chipped Pot', 39, 18], ['Plain Pot', 35, 19]], sprites: ['nk_pot', 'nk_potblue', 'nk_pot', 'nk_pot'], step: 'It rings, low and clear.', wrong: 'A flat clack. The whole wall goes sour, and you start again.', done: 'Four notes, and the plain pot answers with a fifth. There is a purse inside it, and a scrap of fired clay with a thumbprint.', reward: { gold: 170, items: { shard: 2, potion: 1 } } },
    },

    papermill: {
      name: 'The Old Paper Mill', role: 'dungeon', shape: 'rooms', room: 'wood', look: 'grove', hour: 'inside',
      note: 'The wheel is turning. The river it stands in went dry in your grandmother’s day.',
      exits: [{ to: 'cedarhush', at: [[9, 35], [9, 36]], land: [11, 35], face: 'right', name: 'Mill door' }],
      people: [{ at: [12, 38], name: 'Nui', role: 'last sheet-maker', sprite: 'npc_oldwoman', lines: ['I left the presses running so it wouldn’t be lonely.', 'Good sheets get a red seal. I only ever sealed the good ones. The ledger in the office will want to know how many.'], after: ['papermill', 'foreman', ['It’s stopped. I didn’t know it could. Listen to that, I can hear the wood again.']] }],
      props: [['nk_press', 26, 32, 1.9], ['nk_press', 32, 32, 1.9], ['nk_press', 32, 38, 1.9], ['nk_vat', 39, 37, 1.6], ['nk_vat', 44, 37, 1.6], ['nk_sheet', 37, 20], ['nk_sheet', 39, 20], ['nk_sheet', 43, 20], ['nk_sheet', 45, 20], ['nk_sheet', 23, 19], ['nk_sheet', 27, 19], ['nk_sheet', 31, 19], ['nk_stack', 10, 21], ['nk_stack', 17, 21], ['nk_stack', 10, 28], ['nk_stack', 17, 28], ['nk_stack', 19, 32], ['nk_stack', 9, 32], ['f_bookshelf', 10, 11], ['f_bookshelf', 12, 11], ['f_bookshelf', 18, 11], ['nk_lamp', 18, 38], ['nk_lamp', 24, 38], ['nk_lamp', 44, 31], ['nk_lamp', 37, 25], ['nk_lamp', 23, 26], ['nk_lamp', 11, 22], ['nk_lamp', 19, 16], ['nk_lamp', 26, 12], ['nk_lamp', 42, 12]],
      items: [['potion', 44, 39], ['orb', 45, 26], ['pelt', 9, 25]],
      fights: [
        { key: 'press', at: [28, 35], kind: 'guard', lv: 11, hp: 1.5, foes: ['shade', 'ink'], main: true, name: 'Fresh Off the Press', intro: 'The top sheet peels itself off the pile and stands up. It is still a little damp.' },
        { key: 'dryers', at: [41, 23], kind: 'pack', lv: 12, rounds: [['shade'], ['shade', 'shade']], name: 'Folded Twice', opens: 'curtain', intro: 'A sheet on the drying line has a shoulder.', between: ['It tears down the middle. Now there are two, and both are offended.'], won: 'They fold themselves up small. The last curtain falls, and the way to the long hall is clear.' },
        { key: 'sorter', at: [14, 25], kind: 'duel', lv: 13, foes: ['shade:The Sorter'], mechanics: ['BLOODLUST'], main: true, name: 'The Sorter', intro: '“Good. Good. Spoiled. Good.” It looks up at you. “Spoiled.”', won: '“...Good,” it says, and puts itself on that pile.' },
        { key: 'post', at: [31, 36], kind: 'board', mission: 's9ca6e6f3' },
        { key: 'foreman', at: [35, 13], kind: 'boss', lv: 14, rounds: [['ink', 'shade'], ['ink:The Foreman of Blank Pages']], mechanics: ['REGENERATION'], main: true, name: 'The Foreman of Blank Pages', opens: 'chute', intro: 'Two clerks bar the hall. Behind them somebody who was never hired is writing nobody’s name, over and over.', between: ['The Foreman puts the pen down. “You’re not in the book,” it says. “Blot me out if you like. I keep copies.”'], won: 'The wheel slows, and slows, and stops. Under the desk a paper chute hangs open, all the way down to the door.' },
      ],
      bars: [
        { key: 'curtain', at: [[40, 18]], sprite: 'nk_sheet', name: 'Hanging Sheet', line: 'Wet paper, pulled tight as a drum skin. The dryers upstairs would have to let it down.' },
        { key: 'chute', at: [[43, 13]], sprite: 'nk_stack', name: 'Stacked Reams', line: 'Reams of blank paper, stacked to the ceiling in front of something square.' },
      ],
      jumps: [[43, 13, 14, 36, 'Paper chute']],
      secret: { kind: 'count', name: 'The Red Seals', hint: 'Count the sheets with a red seal, then tell the ledger in the office.', answer: 5, choices: [3, 4, 5, 6], parts: [['Sealed Sheet', 25, 19], ['Sealed Sheet', 29, 19], ['Sealed Sheet', 41, 20], ['Sealed Sheet', 15, 21], ['Sealed Sheet', 34, 31], ['Mill Ledger', 14, 12]], sprites: ['nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_ledger'], step: 'A good sheet: even, heavy, sealed in red.', ask: 'The ledger is open at tonight. “Sealed sheets:” and then a blank.', wrong: 'The number fades off the page. The mill disagrees.', done: 'The ink stays. A drawer you had taken for a panel slides out, and it is payday.', reward: { gold: 260, items: { orb: 1, potion: 1 } } },
    },

    shutterhouse: {
      name: 'Shutterhouse Row', role: 'town', shape: 'chain', look: 'heath', hour: 'deep',
      note: 'Every shutter on the row is closed by the third bell. You have never felt so looked at.',
      exits: [
        { to: 'lanternfold', at: [[6, 23], [6, 24]], land: [9, 23], face: 'right', name: 'Lane to Lanternfold' },
        { to: 'saltstair', at: [[51, 23], [51, 24]], land: [48, 23], face: 'left', name: 'Salt road', bar: 'saltgate' },
      ],
      houses: [[11, 14, 9, 3, 'First to Third Shutter', 'nightlanternTall', 25], [20, 18, 5, 3, 'Koto’s Shutters', 'nightlantern', 17], [24, 14, 10, 3, 'Fourth to Sixth Shutter', 'nightlanternTall', 25], [34, 18, 5, 3, 'Bell House', 'nightlanternRust', 21], [39, 13, 8, 3, 'Seventh to Ninth Shutter', 'nightlanternTall', 25], [19, 27, 5, 3, 'Row Kitchen', 'nightlanternRust', 17], [35, 28, 6, 3, 'Canal Store', 'nightlantern', 17], [10, 29, 5, 2, 'Boat Shed', 'nightlanternRust', 13]],
      people: [
        { at: [22, 22], name: 'Koto', role: 'shutter-maker', sprite: 'npc_blacksmith', lines: ['Nine shutters on the row, and I hung every one. Every one of mine creaks. It’s how you know it’s a shutter.'] },
        { at: [27, 26], name: 'Shichi', role: 'shutter boy', sprite: 'npc_boy', lines: ['I can tell you who’s home by the creak.', 'There’s one doesn’t creak at all. I don’t knock on that one.'] },
      ],
      props: [['nk_lamp', 11, 21], ['nk_lamp', 20, 26], ['nk_lamp', 26, 21], ['nk_lamp', 34, 26], ['nk_lamp', 40, 21], ['nk_lamp', 47, 26], ['nk_boat', 23, 33], ['nk_boat', 38, 32], ['t_bench', 14, 26], ['t_bench', 31, 28], ['f_barrel', 34, 27], ['nk_rack', 48, 29], ['nk_rack', 26, 35]],
      rest: [13, 26], services: ['Shutterhouse Sundries', 'See the Ninth Shutter Shut', 'Hinoto', 'Nezuko Companion', 'lady'],
      items: [['potion', 10, 34], ['herb', 48, 34], ['orb', 23, 35]],
      fights: [
        { key: 'bell', at: [23, 23], kind: 'pack', lv: 12, rounds: [['ronin', 'reed'], ['lantern', 'ronin']], main: true, name: 'The Third Bell Boys', intro: '“Third bell’s gone. Row’s shut.” There are four of them, and they take it in turns to be brave.', between: ['The brave ones sit down. The other two discover it’s their turn.'], won: '“Fine. Fourth bell, then.”' },
        { key: 'eaves', at: [30, 28], kind: 'roam', lv: 13, foes: ['moth', 'moth'], name: 'Under the Eaves', intro: 'Every moth on the row is on this one wall, and they all open their eyes together. The ones on their wings.' },
        { key: 'post', at: [28, 20], kind: 'board', mission: 's020b881f' },
        { key: 'doorman', at: [32, 34], kind: 'guard', lv: 14, hp: 1.4, foes: ['ronin:The Ninth Shutter’s Doorman', 'shade'], name: 'The Ninth Shutter’s Doorman', opens: 'canal', intro: '“She is not at home.” Something behind him, thin as paper, nods.', won: 'He unhooks the canal gate for you. “If she asks, you were taller.”' },
        { key: 'lady', at: [42, 19], kind: 'duel', lv: 15, hp: 1.3, foes: ['shade:The Lady of the Ninth Shutter'], mechanics: ['INTIMIDATION'], name: 'The Lady of the Ninth Shutter', intro: 'The ninth shutter is open. It was not open when you started crossing the court.', won: 'The shutter closes, gently, by itself. After a moment, it creaks.' },
      ],
      bars: [
        { key: 'canal', at: [[36, 34], [36, 35]], sprite: 'nk_gate', name: 'Canal Gate', line: 'Hooked from the other side. The quiet way round is somebody’s, apparently.' },
        { key: 'saltgate', at: [[49, 23], [49, 24]], sprite: 'nk_gate', name: 'Salt Road Gate', line: 'The gatekeeper’s slate counts who has kept the road safe tonight.', need: { of: 'road', count: 16, hint: 'The Salt Road opens to people the Lamp Road trusts. Win {left} more fights along it.' } },
      ],
      secret: { kind: 'find', name: 'The Painted Shutter', hint: 'Knock on the shutters. The false one makes no sound.', right: 3, parts: [['Third Shutter', 18, 17], ['Fourth Shutter', 26, 17], ['Sixth Shutter', 32, 17], ['Seventh Shutter', 40, 16], ['Eighth Shutter', 45, 16]], sprite: 'nk_shutter', step: 'You knock. It creaks, and someone behind it stops breathing until you go.', done: 'You knock, and nothing creaks: it is only paint. Your hand goes through into a room no one built, where a very surprised trader gives you things to leave.', reward: { gold: 280, items: { elixir: 1 } } },
    },

    thousandstep: {
      name: 'Thousandstep Ridge', role: 'wild', shape: 'spiral', look: 'highlands', hour: 'deep',
      note: 'The stair goes once and a half round the hill. People have asked it to stop.',
      exits: [
        { to: 'kilnbreath', at: [[6, 39], [6, 40]], land: [9, 39], face: 'right', name: 'Road to Kilnbreath' },
        { to: 'mothhollow', at: [[26, 24], [27, 24]], land: [26, 26], face: 'down', name: 'Mouth of the hollow' },
      ],
      people: [
        { at: [14, 38], name: 'Yasu', role: 'step counter', sprite: 'npc_scholar', lines: ['Nine hundred and ninety-eight. I’ve asked it to stop doing that.', 'I’ve lost count of the stone lamps, too. Four to eight, depending on the evening. If you find out, write it in the book by the top.'] },
        { at: [29, 27], name: 'Hoshi', role: 'rope tender', sprite: 'npc_miner', lines: ['It’s a long way down and I built a short one. The old teacher has the hook, and won’t give it to anybody who asks.'], after: ['thousandstep', 'teacher', ['Rope’s down. Mind your hands.']] },
      ],
      props: [['nk_cairn', 18, 38], ['nk_cairn', 42, 31], ['nk_cairn', 39, 15], ['nk_cairn', 14, 13], ['nk_cairn', 22, 34], ['nk_horn', 43, 21], ['t_bench', 28, 37], ['t_banner', 23, 25], ['t_banner', 30, 25]],
      rest: [30, 38],
      items: [['feather', 40, 13], ['arrowhead', 10, 23], ['potion', 18, 20]],
      fights: [
        { key: 'tolls', at: [41, 33], kind: 'pack', lv: 13, rounds: [['ronin'], ['reed'], ['reed', 'ronin']], main: true, name: 'Three Tolls, One Stair', intro: '“First toll.” He holds out a hand.', between: ['Around the bend, a second hand.', 'The third hand is both of them again, out of breath from running round.'], won: '“You could have just paid,” says one. “We’d have had to make change,” says the other.' },
        { key: 'ichibei', at: [26, 13], kind: 'duel', format: 'duel', lv: 14, foes: ['ronin:Ichibei of the Lower Steps'], main: true, name: 'Ichibei of the Lower Steps', intro: '“One of you. One of me. The stair is narrow, and I was taught manners.”', won: 'Ichibei bows so low the topknot sweeps a step. “My teacher is above. My teacher will not have manners.”' },
        { key: 'kettle', at: [11, 21], kind: 'roam', lv: 14, hp: 1.4, foes: ['lantern', 'husk'], name: 'The Tea Stop', intro: 'Somebody has left a kettle on. Then you notice what it has been left on.' },
        { key: 'post', at: [21, 19], kind: 'board', mission: 's020b883f' },
        { key: 'teacher', at: [33, 28], kind: 'boss', lv: 16, foes: ['ronin:Ichibei’s Teacher'], mechanics: ['OVERWHELMING_POWER', 'STAGGER'], main: true, name: 'Ichibei’s Teacher', opens: 'rope', intro: 'Sat on the last step, mending a sandal. “All of you at once. I haven’t got all night. Well. I have.”', won: 'The sandal is finished. “Take the rope,” says the teacher, unhooking it. “Knees.”' },
      ],
      bars: [{ key: 'rope', at: [[26, 28]], sprite: 'nk_rope', name: 'Hookless Rope', line: 'A rope over the edge, coiled and useless. The hook is missing.' }],
      jumps: [[26, 28, 28, 38, 'Rope down']],
      secret: { kind: 'count', name: 'The Stone Lamps', hint: 'Count the stone lamps on the stair, then write the number in the book near the top.', answer: 6, choices: [5, 6, 7, 8], parts: [['Stone Lamp', 20, 40], ['Stone Lamp', 40, 36], ['Stone Lamp', 40, 19], ['Stone Lamp', 23, 14], ['Stone Lamp', 10, 29], ['Stone Lamp', 28, 31], ['Counter’s Book', 20, 24]], sprites: ['nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_ledger'], step: 'A stone lamp, worn smooth on the side people pass.', ask: 'The counter’s book. Under “stone lamps” every number has been crossed out.', wrong: 'You write it down, look back along the stair, and cross it out like everyone else.', done: 'You write it down and it stays. The page behind it is hollow, and someone has been saving for a shorter hill.', reward: { gold: 300, items: { arrowhead: 1, orb: 1 } } },
    },

    mothhollow: {
      name: 'Moth Hollow', role: 'dungeon', shape: 'maze', look: 'moor', hour: 'pit',
      note: 'No wind, no water, no way to see. Then a wingbeat, and another, all going the same way as you.',
      exits: [
        { to: 'thousandstep', at: [[6, 34], [6, 35]], land: [9, 34], face: 'right', name: 'Way up to the ridge' },
        { to: 'snowhorn', at: [[40, 8], [41, 8]], land: [40, 11], face: 'down', name: 'Cold draught', bar: 'web' },
      ],
      people: [{ at: [14, 34], name: 'Sute', role: 'candle seller, lost', sprite: 'npc_merchant', lines: ['I’ve sold one candle in here. To myself.', 'There’s a dry sconce up in the north-west corner. A candle would last you that far from the big chamber, if you didn’t stop to look at anything.'], after: ['mothhollow', 'wick', ['It’s dark, isn’t it? Properly dark. Lovely. I’m going to sell so many candles.']] }],
      props: [['nk_cocoon', 12, 20], ['nk_cocoon', 15, 28], ['nk_cocoon', 29, 12], ['nk_cocoon', 35, 20], ['nk_cocoon', 33, 33], ['nk_cocoon', 40, 28], ['nk_cocoon', 21, 25], ['nk_cocoon', 30, 24], ['nk_wax', 22, 20], ['nk_wax', 28, 20], ['nk_wax', 22, 24], ['nk_wax', 28, 24], ['t_mushroom', 11, 27], ['t_mushroom', 39, 33]],
      items: [['honey', 11, 21], ['orb', 41, 35], ['potion', 33, 15]],
      fights: [
        { key: 'pair', at: [16, 29], kind: 'roam', lv: 15, foes: ['moth', 'lantern'], main: true, name: 'Moth and Flame', intro: 'It’s an old story. You are standing in the middle of it.' },
        { key: 'dust', at: [26, 13], kind: 'guard', lv: 16, foes: ['shade', 'moth', 'ink'], name: 'The Dust Keepers', intro: 'They sweep the gallery towards you, very slowly, and do not stop when they arrive.', won: 'They lean their brooms on the wall and hold the gallery open.' },
        { key: 'wick', at: [25, 21], kind: 'boss', lv: 18, foes: ['lantern:Wick-Eater', 'moth'], mechanics: ['ABSORB_FIRE', 'ENRAGE'], main: true, name: 'Wick-Eater', opens: 'web', intro: 'Every lamp that ever went out on the road went somewhere. It opens its mouth, and it is noon in there.', won: 'It breathes out a hundred small lights. They go up the north gallery together, and the silk there comes down.' },
        { key: 'post', at: [39, 35], kind: 'board', mission: 's020b8852' },
      ],
      bars: [{ key: 'web', at: [[40, 10], [41, 10]], sprite: 'nk_silk', name: 'Lamp Silk', line: 'Silk, spun wall to wall and warm to the touch. All of it runs back towards the big chamber.' }],
      secret: { kind: 'run', name: 'The Dry Sconce', hint: 'Light the candle in the big chamber and reach the north-west sconce before it burns out.', steps: 44, parts: [['Tall Candle', 23, 24], ['Dry Sconce', 9, 12]], sprites: ['nk_candle', 'nk_sconce'], step: 'The candle is lit. It is burning much faster than it should.', out: 'The candle gutters out. Back to the chamber.', wrong: 'An iron sconce, dry as a bone. It wants a flame.', done: 'The sconce catches. Moths pour past you to the light, and the wall they were sitting on is a shelf.', reward: { gold: 320, items: { elixir: 1, honey: 1 } } },
    },

    snowhorn: {
      name: 'Snowhorn Pass', role: 'wild', shape: 'fork', look: 'frost', hour: 'moon',
      note: 'Left is short, right is safe, middle is loud. Something above the pass is holding one long note.',
      exits: [
        { to: 'mistwater', at: [[6, 40], [6, 41]], land: [9, 40], face: 'right', name: 'Road to the tarn' },
        { to: 'mothhollow', at: [[51, 35], [51, 36]], land: [48, 35], face: 'left', name: 'Warm crack in the rock' },
        { to: 'saltstair', at: [[44, 8], [45, 8]], land: [44, 11], face: 'down', name: 'The white road', bar: 'drift' },
      ],
      houses: [[46, 32, 3, 2, 'Pass Hut', 'nightlantern', 13]],
      people: [
        { at: [16, 40], name: 'Aya', role: 'sled driver', sprite: 'npc_captain', lines: ['Left is short, right is safe, middle is loud. I always go loud.', 'My dog’s up the right-hand road. He’s decided he’s in charge. He’s not wrong.'], after: ['snowhorn', 'leaddog', ['He came back on his own terms, which is how he does everything.']] },
        { at: [36, 40], name: 'Heita', role: 'spring warden', sprite: 'npc_oldman', lines: ['Take a hot stone from the spring, if you like. There’s a shrine up the left road with ice on it that never got the news about spring.'] },
      ],
      props: [['nk_horn', 30, 34], ['nk_horn', 38, 17], ['nk_horn', 42, 15], ['nk_horn', 47, 15], ['map_frost_a', 16, 36], ['map_frost_a', 42, 18], ['nk_stonelamp', 20, 40], ['nk_stonelamp', 15, 27], ['nk_stonelamp', 44, 33], ['nk_steam', 32, 41]],
      rest: [48, 34],
      items: [['pelt', 30, 29], ['tent', 17, 20], ['ammonite', 47, 21]],
      fights: [
        { key: 'pack', at: [33, 25], kind: 'pack', lv: 17, hp: 1.8, foes: ['howler', 'howler'], main: true, name: 'The Loud Way', intro: 'You were told it was loud. You were not told it was in harmony.' },
        { key: 'horn', at: [19, 18], kind: 'guard', lv: 17, hp: 1.6, foes: ['horn', 'howler'], name: 'The Short Way', intro: 'The giant is asleep across the path. The wolf on its shoulder is not.', won: 'The giant rolls over, politely, still asleep.' },
        { key: 'leaddog', at: [46, 26], kind: 'duel', lv: 18, hp: 2.6, foes: ['howler:Lead Dog'], mechanics: ['BLOODLUST'], name: 'Lead Dog', opens: 'sled', intro: 'He has a harness, a torn rope and opinions.', won: 'He sits. Then he goes and stands by the sled run at the top, and looks at you as if you were late.' },
        { key: 'post', at: [29, 41], kind: 'board', mission: 's020b885f' },
        { key: 'note', at: [44, 14], kind: 'boss', lv: 20, hp: 1.15, foes: ['horn:The Long Note'], mechanics: ['INTIMIDATION'], main: true, name: 'The Long Note', opens: 'drift', intro: 'It has been blowing the same note since the snow began. It draws breath, and for three heartbeats you forget how hands work.', won: 'The note stops. The whole pass leans into the quiet, and the drift on the white road slides away.' },
      ],
      bars: [
        { key: 'drift', at: [[44, 10], [45, 10]], sprite: 'nk_drift', name: 'Singing Drift', line: 'The snow is humming, one note, and packing itself tighter. Whatever holds the note holds the road.' },
        { key: 'sled', at: [[40, 13]], sprite: 'nk_sled', name: 'Tied Sled', line: 'A sled at the top of a very long slope, tied to a post with a knot only a dog could love.' },
      ],
      jumps: [[40, 13, 14, 39, 'Sled run']],
      secret: { kind: 'carry', name: 'News of Spring', hint: 'Carry a hot stone from the spring to the frozen shrine on the left road.', parts: [['Hot Stone', 34, 41], ['Frozen Shrine', 15, 22]], sprites: ['nk_hotstone', 'nk_shrine'], step: 'You wrap a hot stone in your sleeve. It hums a little.', wrong: 'A small shrine in a fist of ice. There is something in its hands.', done: 'The ice lets go with a sigh. The shrine was holding a purse out to you the whole time.', reward: { gold: 360, items: { elixir: 1, pelt: 1 } } },
    },

    saltstair: {
      name: 'The Long Saltstair', role: 'finale', shape: 'shaft', look: 'crypt', hour: 'pit',
      note: 'The sea was here once. It went down. Nobody ever asked what for.',
      exits: [
        { to: 'snowhorn', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Up to the pass' },
        { to: 'shutterhouse', at: [[45, 13]], land: [42, 13], face: 'left', name: 'Salt road' },
      ],
      people: [{ at: [21, 13], name: 'Mino', role: 'lift hand', sprite: 'npc_miner', lines: ['Lamps down there have a habit. Small, tall, blue, then the one that’s nearly out. It’s how we used to say good night.', 'It isn’t a mine any more. A mine is when you’re the one digging.'], after: ['saltstair', 'below', ['Lift’s running. First time I’ve ever sent it down for good news.']] }],
      props: [['nk_saltpile', 12, 21], ['nk_saltpile', 33, 21], ['nk_saltpile', 34, 32], ['nk_saltpile', 20, 32], ['nk_saltpile', 31, 36], ['nk_saltpile', 20, 43], ['nk_saltpile', 34, 44], ['nk_cart', 24, 12], ['nk_cart', 18, 30], ['nk_cart', 33, 38], ['nk_saltlamp', 31, 13], ['nk_saltlamp', 20, 20], ['nk_saltlamp', 32, 23], ['nk_saltlamp', 42, 30], ['nk_saltlamp', 15, 37], ['nk_saltlamp', 37, 43], ['nk_saltlamp', 23, 43], ['nk_saltlamp', 32, 43]],
      rest: [34, 12],
      items: [['elixir', 10, 33], ['orb', 39, 20], ['potion', 19, 37], ['trilobite', 19, 46]],
      fights: [
        { key: 'diggers', at: [12, 22], kind: 'guard', lv: 20, hp: 1.3, foes: ['brine', 'brine'], name: 'Still Digging', intro: 'Their shift ended before there was a word for hour. No one has been down to tell them.', won: 'You tell them. They put down their picks and stand there, not sure what comes next.' },
        { key: 'looks', at: [40, 28], kind: 'duel', lv: 21, hp: 3.2, foes: ['salt:The Lamp That Looks Back'], mechanics: ['STAGGER'], main: true, name: 'The Lamp That Looks Back', intro: 'You raise your lamp to see it better. It does the same.', won: 'It blinks, and there is a little salt water on the floor where it was.' },
        { key: 'sump', at: [15, 31], kind: 'pack', lv: 22, foes: ['tarnback', 'ink', 'reed'], name: 'What the Sump Kept', intro: 'Everything that ever fell in the water on the Lamp Road came out here, and has been making friends.' },
        { key: 'shift', at: [27, 38], kind: 'pack', lv: 22, rounds: [['brine', 'husk'], ['brine', 'horn']], main: true, name: 'The Last Shift', intro: 'A bell goes, somewhere under you. The next shift is coming up to work.', between: ['The bell goes again. So does the wall.'], won: 'No third bell. You find you’ve been listening for one.' },
        { key: 'post', at: [43, 38], kind: 'board', mission: 's9ca6e6e4' },
        { key: 'below', at: [28, 45], kind: 'boss', lv: 24, rounds: [['salt', 'brine'], ['brine:The One Below the Stair']], mechanics: ['DEATH_BLOW', 'ENRAGE'], main: true, name: 'The One Below the Stair', opens: 'lift', intro: 'The stair ends. Something at the bottom has been asking the sea to come down to it, politely, for a thousand years.', between: ['“It never answered,” it says, getting up. It takes some time, because there is a lot of it. “You did.”'], won: 'It sits back down, smaller, and for once it is listening. Far above you, a line of light runs round the edge of the lift shaft. It is not a lamp.' },
      ],
      bars: [{ key: 'lift', at: [[34, 46]], sprite: 'nk_gate', name: 'Lift Cage', line: 'A lift cage, rusted shut. The chain hums as if something below were leaning on it.' }],
      jumps: [[34, 46, 25, 13, 'Lift up']],
      secret: { kind: 'order', name: 'How to Say Good Night', hint: 'Touch the four floor lamps in the lift hand’s order: small, tall, blue, nearly out.', parts: [['Small Lamp', 35, 23], ['Tall Lamp', 37, 32], ['Blue Lamp', 19, 31], ['Guttering Lamp', 20, 39]], sprite: 'nk_saltlamp', step: 'It dims, comfortably.', wrong: 'All four flare up at once. That’s not how you say it.', done: 'Good night, say the lamps, one after another, all the way down. A salt block turns on its pin, and the last crew’s savings are behind it.', reward: { gold: 420, items: { elixir: 1, dinobone: 1 } } },
    },
  };

  root.AVAreaData = {
    worlds: [{
      universe: 'Demon Slayer', name: 'The Lamp Road', start: 'shibuya', hub: 'lanternfold', foes, areas,
      // The one new door on a map that was already there. It is placed after everything else on that map.
      doors: [{ on: 'shibuya', at: [2, 17], to: 'lanternfold', name: 'Lamp Road to Lanternfold', sprite: 'nk_lamp' }],
      finale: { area: 'saltstair', key: 'below' }, // after this fight it is morning in every area
      /* The long way through, for the goal chip: the next one of these that still stands. */
      road: [['lanternfold', 'gatecrash'], ['ricebell', 'scarecrow'], ['mistwater', 'elder'], ['cedarhush', 'needlefoot'], ['kilnbreath', 'bellows'], ['papermill', 'foreman'], ['shutterhouse', 'lady'], ['thousandstep', 'teacher'], ['mothhollow', 'wick'], ['snowhorn', 'note'], ['saltstair', 'below']],
      roadName: 'Walk the Lamp Road',
      /* Where the areas sit on the area list, in columns and rows. */
      chart: { train: [0, 2], infinity: [0, 1], shibuya: [0, 3], lanternfold: [1, 3], ricebell: [1, 5], cedarhush: [2, 3], mistwater: [2, 5], shutterhouse: [1, 1], kilnbreath: [3, 2], papermill: [3, 4], thousandstep: [4, 2], mothhollow: [4, 3], snowhorn: [3, 5], saltstair: [3, 0] },
    }],
    /* The light of an area, from evening to dawn: how dark the 2D map gets and its tint, and the air of the 3D one. */
    hours: {
      dusk: { dark: 0.2, tint: 'rgba(255,150,90,0.10)', sky: '#6a5a86', sun: '#ffc9a0', sunI: 0.62, hemiS: '#c9b6d8', hemiG: '#5d5470', hemiI: 0.66, night: 0.36, lampI: 1.5 },
      night: { dark: 0.32, tint: 'rgba(70,90,190,0.14)', sky: '#27305c', sun: '#b9c8ff', sunI: 0.52, hemiS: '#93a6dc', hemiG: '#3f4468', hemiI: 0.7, night: 0.52, lampI: 1.9 },
      deep: { dark: 0.4, tint: 'rgba(60,60,160,0.16)', sky: '#1a2046', sun: '#a9b8ff', sunI: 0.48, hemiS: '#8894cf', hemiG: '#38395c', hemiI: 0.7, night: 0.58, lampI: 2.1 },
      pit: { dark: 0.44, tint: 'rgba(110,80,130,0.14)', sky: '#1a1626', sun: '#d0b8ff', sunI: 0.46, hemiS: '#a493c4', hemiG: '#453a50', hemiI: 0.74, night: 0.55, lampI: 2.3 },
      moon: { dark: 0.26, tint: 'rgba(110,140,220,0.14)', sky: '#3d4f86', sun: '#e2ecff', sunI: 0.55, hemiS: '#b4c6f0', hemiG: '#5b6690', hemiI: 0.62, night: 0.42, lampI: 1.6 },
      inside: { dark: 0.3, tint: 'rgba(255,190,120,0.08)', sky: '#15121d', sun: '#f4dcc6', sunI: 0.42, hemiS: '#cfc0c4', hemiG: '#4a3d48', hemiI: 0.62, night: 0.5, lampI: 1.9 },
      dawn: { dark: 0, tint: 'rgba(255,170,120,0.12)', sky: '#ffc7a0', sun: '#ffe2b8', sunI: 0.85, hemiS: '#ffe6d6', hemiG: '#8a7a8a', hemiI: 0.62, night: 0.08, lampI: 0.5 },
    },
    /* Health per foe by kind of fight and number of foes standing (measured in tools/area_balance.js). */
    hp: { roam: [0.75, 0.6, 0.48], guard: [0.9, 0.62, 0.5], pack: [0.8, 0.6, 0.48], duel: [2.2], boss: [2.4, 1.5] },
  };
})(typeof window !== 'undefined' ? window : globalThis);
