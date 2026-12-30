/* The Lamp Road: eleven areas that hang off the Demon Slayer maps, one long night walked towards morning.
 * The places, residents and lamps are ours; everyone you fight is one of the game's own Demon Slayer cards, by name.
 * A fight with `mission` plays a Mission Board scenario the game already had, at a bout post; the area round it never stages that
 * scenario's scene.
 * Pure data, read by js/world_areas.js; the ground is js/area_layouts.js. Tiles are [x, y]. Godot: one Resource per area.
 *
 * area   { name, role, shape, look, hour, stage, room, note, exits, houses, people, props, items, fights, bars, jumps, secret, rest }
 *        `stage` names the battle place (see `stages`) its fights are drawn in, at the area's own hour.
 * fight  { key, at, kind, lv, foes | rounds, main, name, mechanics, intro, between, won, opens, leaves, stage } or { key, at, kind: 'board', mission }
 *        Optional `atk` scales attack before party-size scaling, per fight or per part. Longer fights can hit less hard.
 *        `hp` multiplies the usual health of its kind (default 1; a list gives one for each round). A foe is the name of a card of that universe
 *        (js/vs_data.js), never one of our own; the first of the last round leads and stands on the map. `plain` in the world lists the cards without a picture. `main` marks a fight that stands on the way through. `opens` names a bar; `leaves` is an item found where the foe stood.
 * person { at, name, role, sprite, lines, after: [area, fight or 'secret', lines] or a list of those, the last one that has happened is said }
 * bar    { key, at: [tiles], sprite, name, line, by } blocks tiles until the fight, secret or gate that opens it; `by: [area, fight]` when that is elsewhere
 * exit   { to, at: [tiles you walk onto], land: where you arrive when you come from there, face, name, need } */
(function (root) {
  'use strict';
  /* Battle places: what stands round the party when a fight starts (js/battle_places.js draws them in both battle views).
   * wall    what closes the view: houses, trees, terraces, lake, kilns, mill, ridge, cave, peaks, shaft
   * ground, path, side, wallC, accent    its own colours; trees: leaf colours
   * props   things that stand near the fighters, from the area's own set
   * inside  a roof instead of a sky. hour: only when it is not the area's own */
  const stages = {
    fold: { wall: 'houses', ground: ['#6d8a56', '#5f7c4c', '#7c9862', '#536e43'], path: ['#b79a78', '#a68a6b', '#c6aa87'], side: ['#6a4a3a', '#493229'], wallC: ['#5d4038', '#7a5646', '#33415e'], accent: '#ffb765', props: ['nk_lamp', 'nk_well', 'nk_rack', 'nk_lamp'] },
    terraces: { wall: 'terraces', ground: ['#7da24d', '#6d9243', '#90b45c', '#5f8139'], path: ['#c9ac70', '#b89b61', '#d7bb80'], side: ['#7c5a3c', '#5a3f2b'], wallC: ['#6f9a4a', '#86b058', '#4c6f86'], accent: '#e3b75c', props: ['nk_bell', 'nk_bale', 'nk_stonelamp', 'nk_bell'] },
    cedars: { wall: 'trees', ground: ['#7a5f3f', '#6c5337', '#8a6d49', '#5e4830'], path: ['#a9804e', '#98723f', '#b98f5b'], side: ['#51392a', '#38271d'], wallC: ['#4c3527', '#2f5a47', '#24483a'], accent: '#c08a4a', props: ['nk_stonelamp', 't_stump', 't_fern', 't_mushroom'] },
    tarn: { wall: 'lake', ground: ['#5f7f6c', '#53725f', '#6f907b', '#476455'], path: ['#8c7a5c', '#7d6c50', '#9b8969'], side: ['#4a4a3c', '#33342c'], wallC: ['#2f6675', '#3f7f8c', '#38574c'], accent: '#bfe0dc', props: ['nk_boat', 't_reed', 'nk_stonelamp', 't_reed'] },
    kilns: { wall: 'kilns', ground: ['#a97a55', '#9a6c49', '#b98a63', '#8b5f3f'], path: ['#c99a70', '#b98a62', '#d8aa80'], side: ['#7a4634', '#552f25'], wallC: ['#8a5a48', '#6d4639', '#3a4560'], accent: '#ff8a4a', props: ['nk_kiln', 'nk_pot', 'nk_potblue', 'nk_rack'] },
    mill: { wall: 'mill', inside: true, ground: ['#8a6446', '#7c593d', '#997251', '#6f4f36'], path: ['#a57c58', '#97704e', '#b38963'], side: ['#4a3429', '#33241d'], wallC: ['#6e4d38', '#8a6548', '#3a2a24'], accent: '#ffc778', props: ['nk_press', 'nk_stack', 'nk_vat', 'nk_sheet', 'nk_lamp'] },
    row: { wall: 'houses', tall: true, ground: ['#6b6a72', '#5f5e67', '#797883', '#53525b'], path: ['#8b8992', '#7c7a84', '#9a98a2'], side: ['#41404c', '#2c2b36'], wallC: ['#4a3a44', '#5c4752', '#7a8ea6'], accent: '#ffce86', props: ['nk_shutter', 'nk_lamp', 'nk_shutter', 'nk_boat'] },
    stair: { wall: 'ridge', ground: ['#9a9d6b', '#898c5d', '#aeb07f', '#74774d'], path: ['#b3ab92', '#a29a82', '#c4bca3'], side: ['#6a5d50', '#4a4039'], wallC: ['#7a6c60', '#94806a', '#5f7a4e'], accent: '#d96a4a', props: ['nk_cairn', 'nk_stonelamp', 'nk_cairn', 't_banner'] },
    hollow: { wall: 'cave', inside: true, ground: ['#4a7a75', '#3f6b65', '#5b8d86', '#33544f'], path: ['#7b5f62', '#6c5356', '#8a6d70'], side: ['#3c2e3e', '#291f2b'], wallC: ['#64517e', '#8a5f86', '#c98a4a'], accent: '#ffc877', props: ['nk_cocoon', 'nk_wax', 'nk_silk', 'nk_cocoon', 'nk_wax'] },
    pass: { wall: 'peaks', ground: ['#e3ecf8', '#d3e0f0', '#f2f7fd', '#c5d5e8'], path: ['#b4c6da', '#a4b8ce', '#c4d4e5'], side: ['#6d86a5', '#4d6484'], wallC: ['#7e95b5', '#a9bdd6', '#4d6484'], accent: '#ffb765', props: ['nk_horn', 'map_frost_a', 'nk_stonelamp', 'map_frost_a'] },
    salt: { wall: 'shaft', inside: true, ground: ['#a98f98', '#997f8a', '#bba2aa', '#89707b'], path: ['#cbb4b6', '#bba3a6', '#dac5c6'], side: ['#5a4654', '#3d2f3c'], wallC: ['#6b5262', '#8d6c78', '#e8b8b4'], accent: '#ffb7a0', props: ['nk_saltpile', 'nk_saltlamp', 'nk_cart', 'nk_saltpile', 'nk_saltlamp'] },
  };

  const areas = {
    lanternfold: {
      name: 'Lanternfold', role: 'hub', shape: 'court', look: 'meadow', stage: 'fold', hour: 'dusk',
      note: 'The tram line ends here and the lamps begin. Everyone in the fold leaves one burning for somebody.',
      exits: [
        { to: 'shibuya', at: [[6, 26], [6, 27]], land: [9, 26], face: 'right', name: 'Tram path' },
        { to: 'ricebell', at: [[27, 39], [28, 39]], land: [27, 36], face: 'up', name: 'Terrace road' },
        { to: 'cedarhush', at: [[47, 26], [47, 27]], land: [44, 26], face: 'left', name: 'Cedar road' },
        { to: 'shutterhouse', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Shutter lane' },
      ],
      houses: [[17, 16, 5, 3, 'The Early Loaf', 'nightlantern', 17], [31, 16, 6, 3, 'Lampkeeper’s Inn', 'nightlanternTall', 21], [36, 28, 5, 3, 'Tin and Tongs', 'nightlanternRust', 17], [15, 29, 5, 3, 'Hem & Thread', 'nightlantern', 17]],
      people: [
        { at: [18, 23], name: 'Wen', role: 'gate porter', sprite: 'npc_villager', lines: ['I open this gate for people who can close one behind them.', 'Don’t show me. Show him.'], after: ['lanternfold', 'wen', ['Shed’s all yours. Shut it after you.']] },
        { at: [24, 27], name: 'Osen', role: 'lantern mender', sprite: 'npc_oldwoman', lines: ['Blue wick means the road’s been walked tonight. Red means wait for me.', 'You follow the lamps out, one place at a time. Somebody has to get to the end of them.', 'See a post with two crossed staves? That’s a bout post. The old bouts are fought again there, by name. The first one’s just south of my well.'], after: ['saltstair', 'below', ['Every lamp on the road went pale at once. I thought they’d failed. Then I saw why.']] },
        { at: [30, 20], name: 'Tobe', role: 'night cook', sprite: 'npc_innkeeper', lines: ['Eat first. Nobody ever ran well on pride.'] },
        { at: [23, 22], name: 'Mame', role: 'bell child', sprite: 'npc_child', lines: ['I’ve got a song for the lamps. “Water, then bread. Thread, then iron. Then bed.”', 'I ring the bell when somebody comes back. I like ringing it.'] },
      ],
      props: [['nk_well', 27, 24, 2.2], ['t_bench', 23, 26], ['t_bench', 31, 26], ['nk_rack', 14, 20], ['f_barrel', 41, 30], ['t_cart', 19, 34]],
      rest: [31, 22], services: ['Lamp Road Supply', 'Clear the East Gate', 'Mizunoe', 'Kasugai Crow', 'gatecrash'],
      items: [['herb', 19, 12], ['potion', 36, 34], ['wood', 13, 18]],
      fights: [
        { key: 'wen', at: [16, 24], kind: 'duel', lv: 5, hp: 1.11, foes: ['Sakonji Urokodaki'], name: 'A Lesson at the Gate', opens: 'store', intro: 'Wen opens the pond shed for people who can close a gate behind them. Sakonji Urokodaki is standing at this one, to see whether you can.', won: 'Wen hangs the store key on your finger. “The pond shed. It’s been waiting for somebody quick.”' },
        { key: 'gatecrash', at: [41, 24], kind: 'pack', lv: 5, hp: [2.61, 2.61], rounds: [['Temple Demon', 'Tongue Demon'], ['Swamp Demon', 'Tongue Demon']], main: true, name: 'The East Gate Crowd', intro: 'Two demons have come in past the last lamp, and the lamp nearest them has gone out.', between: ['The ground by the gatepost goes soft and dark, and the Swamp Demon comes up out of it.'], won: 'The lamp by the gate catches again, by itself. The road east is clear.' },
        { key: 'post', at: [31, 32], kind: 'board', mission: 's044f898f' },
      ],
      bars: [{ key: 'store', at: [[36, 14]], sprite: 'nk_gate', name: 'Pond Shed Gate', line: 'Locked. A tag on it reads “Ask Wen, if Wen likes you.”' }],
      stash: [['orb', 38, 13]],
      secret: { kind: 'order', name: 'The Lamp Song', hint: 'Light the lamps in the order of the bell child’s song.', parts: [['Well Lamp', 30, 27], ['Baker’s Lamp', 22, 19], ['Tailor’s Lamp', 20, 32], ['Smith’s Lamp', 35, 30], ['Inn Lamp', 37, 19]], sprite: 'nk_lamp', step: 'The wick takes.', wrong: 'All the wicks sigh and go out. That wasn’t how the song went.', done: 'Five lamps, in tune. The well cover slides back, and there is a box on the ledge.', reward: { gold: 120, items: { orb: 1 } } },
    },

    ricebell: {
      name: 'Ricebell Terraces', role: 'wild', shape: 'switchback', look: 'meadow', ground: 'terrace', stage: 'terraces', hour: 'night',
      note: 'Five terraces, one above the other, and a bell over the water on each. They keep the birds off. Mostly.',
      exits: [
        { to: 'lanternfold', at: [[6, 40], [6, 41]], land: [9, 40], face: 'right', name: 'Road to Lanternfold' },
        { to: 'mistwater', at: [[45, 16], [45, 17]], land: [42, 16], face: 'left', name: 'Path over the top' },
      ],
      houses: [[23, 11, 5, 2, 'Seed Store', 'nightlantern', 13]],
      people: [
        { at: [17, 39], name: 'Goro', role: 'terrace farmer', sprite: 'npc_farmer', lines: ['One bell to a terrace. My grandmother hung them. She was careful about everything but counting.', 'If you hear a terrace that doesn’t ring, tell me. I stopped hearing them years ago.'], after: [['ricebell', 'boar', ['One whole row, gone, and as straight as a ruler. I’ve left the string up, so I can copy it.']], ['ricebell', 'secret', ['Five bells again. She’d never have admitted it was the apron.']]] },
        { at: [34, 15], name: 'Fumi', role: 'seed keeper', sprite: 'npc_girl', lines: ['The scarecrow on the second terrace asked me the time yesterday. We don’t have a scarecrow on the second terrace.'], after: ['ricebell', 'scarecrow', ['It left its hat. I’ve put it on a real one.']] },
      ],
      props: [['nk_bell', 31, 38], ['nk_bell', 36, 32], ['nk_bell', 30, 26], ['nk_bell', 20, 14], ['nk_rack', 13, 38], ['t_cart', 33, 27], ['t_hay', 38, 21], ['nk_bale', 14, 32], ['nk_stonelamp', 42, 15]],
      items: [['herb', 25, 32], ['acorn', 16, 12], ['fish', 36, 27]],
      fights: [
        { key: 'boar', at: [33, 39], kind: 'roam', lv: 5, hp: 3.76, foes: ['Hand Demon'], main: true, leaves: 'herb', name: 'Something in the Beans', intro: 'One row has been pulled up neatly from end to end. There are a great many hands in the next one.', won: 'The beans stop shaking. The row it pulled up is the straightest on the terrace. Goro will want to hear about that.' },
        { key: 'bales', at: [23, 38], kind: 'guard', lv: 6, hp: 2.38, foes: ['Rokuro', 'Kamanue'], name: 'Two Demons, One Bale', opens: 'cut1', intro: 'There is a straw bale wedged into the gap between the terraces. Rokuro and Kamanue are in front of it, and neither of them is a farmer.', won: 'The bale rolls free. You can climb straight up to the second terrace now.' },
        { key: 'scarecrow', at: [37, 33], kind: 'duel', lv: 6, hp: 1.7, foes: ['Tongue Demon'], main: true, mechanics: ['ENRAGE'], name: 'The Extra Scarecrow', intro: 'One of these is not stuffed. It is a Tongue Demon, holding its breath, badly.', won: 'It goes over the terrace wall and does not come back. It has left the hat.' },
        { key: 'post', at: [15, 27], kind: 'board', mission: 's020b87de' },
        { key: 'toll', at: [27, 21], kind: 'pack', lv: 7, hp: [3.68, 2.45], rounds: [['Mukago'], ['Wakuraba', 'Mukago']], name: 'The Shortcut Toll', opens: 'cut2', intro: 'There is a rope across the shortcut, and a sign to say so. Mukago is at the other end of the rope.', between: ['Wakuraba has been standing there the whole time.'], won: 'The rope comes down, and so does the sign. The cut between the terraces is open.' },
      ],
      bars: [
        { key: 'cut1', at: [[24, 36], [25, 36]], sprite: 'nk_bale', name: 'Wedged Bale', line: 'Packed in solid. Whoever did this was not thinking about the farmer.' },
        { key: 'cut2', at: [[24, 24], [25, 24]], sprite: 'nk_rope', name: 'Toll Rope', line: 'A rope and a sign: “Short way, pay. Ask above.”' },
        { key: 'cut3', at: [[29, 18]], sprite: 'nk_gate', name: 'Sluice Gate', line: 'The sluice between the top terraces. There is a bell-shaped hole where the handle goes.' },
      ],
      secret: { kind: 'find', name: 'The Terrace With No Bell', hint: 'One terrace has no bell over it. Dig there.', right: 3, parts: [['Loose Earth', 19, 39], ['Loose Earth', 19, 33], ['Loose Earth', 19, 27], ['Loose Earth', 19, 21], ['Loose Earth', 18, 15]], sprite: 'nk_mound', step: 'Only mud. Somewhere on this terrace a bell rings, unimpressed.', done: 'No bell rings here. A hand’s depth down is one, wrapped in a school apron, and it fits the sluice above.', opens: 'cut3', reward: { gold: 90, items: { potion: 2 } } },
    },

    cedarhush: {
      name: 'Cedarhush Wood', role: 'wild', shape: 'field', look: 'grove', stage: 'cedars', hour: 'night',
      note: 'So many needles have come down that nothing here has made a footstep in a hundred years.',
      exits: [
        { to: 'lanternfold', at: [[6, 36], [6, 37]], land: [9, 36], face: 'right', name: 'Road to Lanternfold' },
        { to: 'kilnbreath', at: [[44, 8], [45, 8]], land: [44, 11], face: 'down', name: 'Kiln road' },
        { to: 'papermill', at: [[51, 32], [51, 33]], land: [48, 32], face: 'left', name: 'Mill track' },
        { to: 'mistwater', at: [[31, 43], [32, 43]], land: [31, 39], face: 'up', name: 'Boards to the tarn', bar: 'boards' },
      ],
      people: [
        { at: [15, 34], name: 'Orie', role: 'resin tapper', sprite: 'npc_farmer', lines: ['Walk where the needles are flat. The tall needles are somebody’s ceiling.', 'North clearing has a ring trodden flat. North side, east, south, west. I don’t ask who treads it.'] },
        { at: [41, 32], name: 'Danpei', role: 'charcoal carrier', sprite: 'npc_oldman', lines: ['Mill’s down that way. It still runs. Nobody’s paid to run it, but it runs.'] },
      ],
      props: [['nk_rack', 11, 38], ['t_stump', 22, 29], ['t_stump', 46, 17], ['t_log', 30, 38], ['nk_stonelamp', 13, 35], ['nk_stonelamp', 30, 24], ['nk_stonelamp', 41, 29], ['nk_stonelamp', 45, 14], ['t_mushroom', 19, 28], ['t_mushroom', 36, 22], ['t_fern', 32, 18], ['t_fern', 15, 18]],
      rest: [30, 21],
      items: [['honey', 43, 34], ['acorn', 35, 37], ['tent', 48, 19]],
      fights: [
        { key: 'reed', at: [17, 27], kind: 'roam', lv: 8, hp: 3.88, foes: ['Spider Demon Son'], leaves: 'honey', name: 'The Quiet One', intro: 'You only see him because everything else moved in the wind.', won: 'Something overhead goes slack, and the wood lets its breath out. There is honey in the crook of the tree he was standing by.' },
        { key: 'resin', at: [32, 36], kind: 'guard', lv: 9, hp: 1.98, foes: ['Spider Demon Father', 'Spider Demon Mom'], name: 'Spilled Resin', opens: 'log', intro: 'Every bucket on the south bridge has been tipped over. The Spider Demon Father is standing in the last of it, and the Spider Demon Mom is a little way behind.', won: 'The cedar goes off the south bridge with a long splash. The low road is open to the west.' },
        { key: 'needlefoot', at: [37, 19], kind: 'duel', lv: 10, hp: 1.06, atk: 0.82, foes: ['Rui'], main: true, mechanics: ['PETRIFIED_FEAR'], name: 'Not One Needle', intro: 'Not one needle bends under him. By the time you have understood that, Rui has already moved.', won: 'A thread falls across the path, and it is only a thread. Past it the needles lie flat, and the road goes on.' },
        { key: 'post', at: [47, 15], kind: 'board', mission: 's020b87eb' },
      ],
      bars: [
        { key: 'log', at: [[28, 36], [28, 37]], sprite: 't_log', name: 'Rolled Log', line: 'Somebody has rolled a cedar across the bridge from the far side. Fresh resin on it.' },
        { key: 'boards', at: [[31, 41], [32, 41]], sprite: 'mon_beetle_teal', name: 'Sleeping Shells', line: 'The boards run on to the tarn, and two shells the size of washtubs are asleep across them. They will move when their elder does.', by: ['mistwater', 'elder'] },
      ],
      secret: { kind: 'loop', name: 'The Trodden Ring', hint: 'Walk the ring of flat needles in the north clearing: north, east, south, west.', parts: [['Flat Needles', 18, 15], ['Flat Needles', 21, 17], ['Flat Needles', 17, 19], ['Flat Needles', 14, 17]], sprite: 'nk_needles', flat: true, step: 'The needles give, softly.', wrong: 'The wood goes still. You have stepped out of the ring.', done: 'Something very large and very polite breathes out. When you look round, there is honey on a leaf, and a purse.', reward: { gold: 150, items: { honey: 1, potion: 1 } } },
    },

    mistwater: {
      name: 'Mistwater Tarn', role: 'wild', shape: 'ring', look: 'marsh', stage: 'tarn', hour: 'night',
      note: 'The road goes round. The causeway goes to the middle. Nobody has ever needed to be told which is which.',
      exits: [
        { to: 'ricebell', at: [[27, 41], [28, 41]], land: [27, 38], face: 'up', name: 'Path to the terraces' },
        { to: 'snowhorn', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Pass road' },
        { to: 'cedarhush', at: [[47, 26], [47, 27]], land: [44, 26], face: 'left', name: 'Boards to the wood', bar: 'shells' },
      ],
      houses: [[30, 36, 5, 2, 'Ferry House', 'nightlantern', 13]],
      people: [
        { at: [24, 36], name: 'Ichiyo', role: 'ferrykeeper', sprite: 'npc_oldwoman', lines: ['My lamp’s on the north-west bank. My landing’s on the east spit. One of us was tired that night.', 'A boat will come to any lamp, love. It just has to be on the post.'], after: [['mistwater', 'reeds', ['My second oar! I’d told everyone the tarn ate it. I’ll have to be nice to the tarn now.']], ['mistwater', 'secret', ['There he is, and only eleven years late. I told him the kettle was on.']]] },
        { at: [29, 13], name: 'Riku', role: 'eel catcher', sprite: 'npc_fisherman', lines: ['Tarnbacks are slow until they aren’t. If one asks to be shown something, show it. Hard.'], after: ['mistwater', 'drowned', ['Lights are off on the island. I can see the actual eels now. There are a lot of eels.']] },
      ],
      props: [['nk_boat', 19, 33], ['nk_boat', 37, 20], ['nk_stonelamp', 24, 38], ['nk_stonelamp', 14, 26], ['nk_stonelamp', 41, 24], ['nk_stonelamp', 26, 13], ['t_reed', 16, 28], ['t_reed', 38, 29], ['t_reed', 18, 17], ['nk_rack', 36, 36]],
      items: [['fish', 10, 22], ['fish', 43, 29], ['orb', 30, 23]],
      fights: [
        { key: 'reeds', at: [10, 27], kind: 'pack', lv: 8, hp: 2.24, foes: ['Susamaru', 'Yahaba'], leaves: 'fish', name: 'A Ball in the Reeds', intro: 'A ball comes bouncing out of the reeds by itself, and rolls back in. Susamaru and Yahaba come out after it.', won: 'The reeds stand up straight again. Behind them is a fish, and an oar with ICHIYO burned into the handle.' },
        { key: 'elder', at: [42, 26], kind: 'duel', lv: 9, hp: 0.66, foes: ['Sabito'], main: true, mechanics: ['INTIMIDATION'], name: 'Watched from the Water', opens: 'shells', intro: 'The oldest tarnback has come up on the bank to watch, and so have half the eels. Sabito is waiting at the end of the boards.', won: 'The old tarnback considers you for a long time, and then it moves over. Behind it the little ones wake up and move over too, and there are boards under them, going east.' },
        { key: 'drowned', at: [26, 24], kind: 'pack', lv: 10, hp: 1.25, foes: ['Temple Demon', 'Swamp Demon', 'Hand Demon'], name: 'The Lit Island', intro: 'From the bank it looked like a village. From here it looks like bait.', won: 'The lights wink out. Under them somebody long ago left a very good orb.' },
        { key: 'post', at: [38, 33], kind: 'board', mission: 's9ca6e6ed' },
      ],
      bars: [{ key: 'shells', at: [[45, 26], [45, 27]], sprite: 'mon_beetle_teal', name: 'Sleeping Shells', line: 'Two young tarnbacks, asleep across a boardwalk that runs off east into the trees. They will move when their elder does.' }],
      secret: { kind: 'carry', name: 'The Ferry Lamp', hint: 'Carry the lamp from the north-west bank to the empty post on the east spit.', parts: [['Ferry Lamp', 14, 16], ['Empty Lamp Post', 34, 22]], sprites: ['nk_lamp', 'nk_post'], step: 'You lift the ferry lamp. It is heavier than it looks, and warmer.', wrong: 'An iron post with nothing on it. The hook is worn bright.', done: 'You hang the lamp. Out in the mist, an oar answers. The boat brings a box, and one old man, who does not stop to talk.', reward: { gold: 160, items: { elixir: 1 } } },
    },

    kilnbreath: {
      name: 'Kilnbreath', role: 'town', shape: 'streets', look: 'steppe', stage: 'kilns', hour: 'night',
      note: 'The kilns breathe in at sundown and out at dawn. The town sleeps in between, warm on one side.',
      exits: [
        { to: 'cedarhush', at: [[6, 34], [6, 35]], land: [9, 34], face: 'right', name: 'Road to the wood' },
        { to: 'thousandstep', at: [[47, 14], [47, 15]], land: [44, 14], face: 'left', name: 'Ridge road' },
      ],
      houses: [[19, 19, 5, 3, 'Seconds & Sound Ones', 'nightlanternRust', 17], [26, 20, 6, 3, 'The Drying Hall', 'nightlanternTall', 21], [36, 20, 5, 3, 'Slip House', 'nightlantern', 17], [19, 28, 5, 3, 'Glazer’s Row', 'nightlantern', 17], [27, 29, 5, 3, 'Kiln Inn', 'nightlanternTall', 21], [10, 20, 5, 3, 'Clay Store', 'nightlanternRust', 17]],
      people: [
        { at: [15, 33], name: 'Kiku', role: 'potter', sprite: 'npc_blacksmith', lines: ['Cracked ones go on the wall. They’re the only honest ones.', 'My oven’s been out since spring. A live coal from the top kiln would wake it, if anybody ever got one down the hill before it died.'], after: ['kilnbreath', 'secret', ['It’s warm in here. I’d forgotten what my own hands look like.']] },
        { at: [20, 15], name: 'Sakuzo', role: 'bellows hand', sprite: 'npc_miner', lines: ['If the kiln breathes twice, step back once.'], after: ['kilnbreath', 'bellows', ['Breathing once again. That’s all I ever asked of it.']] },
      ],
      props: [['nk_kiln', 24, 13, 2.6], ['nk_kiln', 30, 12, 2.6], ['nk_kiln', 18, 13, 2.2], ['nk_rack', 13, 27], ['nk_rack', 37, 24], ['nk_pot', 39, 27], ['nk_pot', 18, 23], ['nk_potblue', 42, 24], ['nk_pot', 36, 17], ['nk_potblue', 42, 17], ['nk_pot', 39, 18], ['nk_pot', 35, 19], ['f_barrel', 38, 33], ['t_cart', 12, 32], ['nk_lamp', 18, 33], ['nk_lamp', 32, 33], ['nk_lamp', 32, 24], ['nk_lamp', 18, 27]],
      rest: [30, 27], services: ['Kilnbreath Hardware', 'Cool the Top Kiln', 'Kanoto', 'Kasugai Crow', 'bellows'],
      items: [['shard', 14, 17], ['shard', 42, 19], ['potion', 39, 32]],
      fights: [
        { key: 'shift', at: [22, 24], kind: 'pack', lv: 11, hp: [1.92, 4.15], rounds: [['Wakuraba', 'Rokuro'], ['Kamanue']], leaves: 'shard', name: 'The Night Shift', intro: 'The town sleeps because somebody else stays up. Tonight that is Wakuraba and Rokuro, and they are not here for the pots.', between: ['Kamanue comes out from behind the woodpile.'], won: 'A whole tray of cups has come through it without a crack. You set them somewhere safe, and keep the shard of something much older.' },
        { key: 'crackglaze', at: [41, 21], kind: 'duel', lv: 11, hp: 0.22, atk: 0.55, foes: ['Genya Shinazugawa'], mechanics: ['DAMAGE_CHECK'], leaves: 'shard', name: 'Quiet Among the Cups', intro: 'Every pot on the wall is cracked, and every crack is filled with gold. Genya Shinazugawa is standing with his back to them, which is brave of the pots.', won: 'One last cup rocks on its shelf, thinks about it, and stays. Something has come loose at your feet.' },
        { key: 'bellows', at: [27, 15], kind: 'boss', lv: 12, hp: 0.35, foes: ['Kyojuro Rengoku'], main: true, mechanics: ['ABSORB_FIRE'], name: 'The Top Kiln, Wide Open', opens: 'cold', intro: 'The kiln breathes out, and then it breathes out again. Kyojuro Rengoku is standing in front of the top fire, and it is hard to say which of them is the warmer.', won: 'One breath, then quiet. The cold kiln at the end of the row ticks open.' },
        { key: 'post', at: [12, 29], kind: 'board', mission: 's020b8805' },
      ],
      bars: [{ key: 'cold', at: [[31, 10], [32, 10]], sprite: 'nk_gate', name: 'Cold Kiln Door', line: 'Bricked up from inside, still faintly warm.' }],
      stash: [['elixir', 31, 9]],
      secret: { kind: 'run', name: 'A Live Coal', hint: 'Carry a coal from the top kiln to the potter’s cold oven before it dies.', steps: 48, parts: [['Coal Pan', 21, 14], ['Cold Oven', 12, 34]], sprites: ['nk_hotstone', 'nk_oven'], step: 'You take the reddest coal in the pan. It ticks, quietly, the way hot things do.', out: 'The coal goes grey, then black, then it is only a stone. Back up to the kilns.', wrong: 'A small oven, swept clean, with a cup of cold ash in it. It wants one live coal.', done: 'You tip the coal in. The oven thinks about it, and then it goes, softly, whump. Behind the first loose brick is what the potter was saving for a better oven.', reward: { gold: 170, items: { shard: 2, potion: 1 } } },
    },

    papermill: {
      name: 'The Old Paper Mill', role: 'dungeon', shape: 'rooms', room: 'wood', look: 'grove', stage: 'mill', hour: 'inside',
      note: 'The wheel is turning. The river it stands in went dry in your grandmother’s day.',
      exits: [{ to: 'cedarhush', at: [[9, 35], [9, 36]], land: [11, 35], face: 'right', name: 'Mill door' }],
      people: [{ at: [12, 38], name: 'Nui', role: 'last sheet-maker', sprite: 'npc_oldwoman', lines: ['I left the presses running so it wouldn’t be lonely.', 'Good sheets get a red seal. I only ever sealed the good ones. The ledger in the office will want to know how many.'], after: ['papermill', 'foreman', ['It’s stopped. I didn’t know it could. Listen to that, I can hear the wood again.']] }],
      props: [['nk_press', 26, 32, 1.9], ['nk_press', 32, 32, 1.9], ['nk_press', 32, 38, 1.9], ['nk_vat', 39, 37, 1.6], ['nk_vat', 44, 37, 1.6], ['nk_sheet', 37, 20], ['nk_sheet', 39, 20], ['nk_sheet', 43, 20], ['nk_sheet', 45, 20], ['nk_sheet', 23, 19], ['nk_sheet', 27, 19], ['nk_sheet', 31, 19], ['nk_stack', 10, 21], ['nk_stack', 17, 21], ['nk_stack', 10, 28], ['nk_stack', 17, 28], ['nk_stack', 19, 32], ['nk_stack', 9, 32], ['f_bookshelf', 10, 11], ['f_bookshelf', 12, 11], ['f_bookshelf', 18, 11], ['nk_lamp', 18, 38], ['nk_lamp', 24, 38], ['nk_lamp', 44, 31], ['nk_lamp', 37, 25], ['nk_lamp', 23, 26], ['nk_lamp', 11, 22], ['nk_lamp', 19, 16], ['nk_lamp', 26, 12], ['nk_lamp', 42, 12]],
      items: [['potion', 44, 39], ['orb', 45, 26], ['pelt', 9, 25]],
      fights: [
        { key: 'press', at: [28, 35], kind: 'guard', lv: 11, hp: 2.38, foes: ['Kyogai', 'Swamp Demon'], main: true, leaves: 'potion', name: 'Fresh Off the Press', intro: 'There are pages all over the press room floor. Kyogai is standing in the middle of them. Mind where you tread.', won: 'You pick the pages up and stack them, face up, in order. The presses do not seem to have noticed.' },
        { key: 'dryers', at: [41, 23], kind: 'pack', lv: 12, hp: [3.04, 2.53], rounds: [['Susamaru'], ['Yahaba', 'Kyogai']], name: 'Folded Twice', opens: 'curtain', intro: 'Behind the drying sheets, somebody is bouncing a ball.', between: ['All the sheets pull to the left at once. Yahaba is on that side, and Kyogai is on the other.'], won: 'The last curtain falls, and the way to the long hall is clear.' },
        { key: 'sorter', at: [14, 25], kind: 'duel', lv: 13, hp: 0.67, foes: ['Nakime'], main: true, mechanics: ['STAGGER'], name: 'The Sorting Room', intro: 'Somewhere in the stacks one string is plucked, and the room is a different shape. Nakime is sitting at the far end of it. Then at the near end.', won: 'One more note, and the shelves are back where the mill left them.' },
        { key: 'post', at: [31, 36], kind: 'board', mission: 's9ca6e6f3' },
        { key: 'foreman', at: [35, 13], kind: 'boss', lv: 14, hp: [1.58, 0.41], atk: [0.88, 1], rounds: [['Mukago', 'Wakuraba'], ['Enmu']], main: true, mechanics: ['INTIMIDATION'], name: 'The Blank Pages', opens: 'chute', intro: 'Nobody works in the long hall, and the wheel turns all the same. Mukago and Wakuraba have the door.', between: ['It is very quiet, and you have been standing here a good while. Enmu has been watching you do it.'], won: 'You are properly awake. So is the mill: the wheel slows, and slows, and stops. Under the desk a paper chute hangs open, all the way down to the door.' },
      ],
      bars: [
        { key: 'curtain', at: [[40, 18]], sprite: 'nk_sheet', name: 'Hanging Sheet', line: 'Wet paper, pulled tight as a drum skin. The dryers upstairs would have to let it down.' },
        { key: 'chute', at: [[43, 13]], sprite: 'nk_stack', name: 'Stacked Reams', line: 'Reams of blank paper, stacked to the ceiling in front of something square.' },
      ],
      jumps: [[43, 13, 14, 36, 'Paper chute']],
      secret: { kind: 'count', name: 'The Red Seals', hint: 'Count the sheets with a red seal, then tell the ledger in the office.', answer: 5, choices: [3, 4, 5, 6], parts: [['Sealed Sheet', 25, 19], ['Sealed Sheet', 29, 19], ['Sealed Sheet', 41, 20], ['Sealed Sheet', 15, 21], ['Sealed Sheet', 34, 31], ['Mill Ledger', 14, 12]], sprites: ['nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_ledger'], step: 'A good sheet: even, heavy, sealed in red.', ask: 'The ledger is open at tonight. “Sealed sheets:” and then a blank.', wrong: 'The number fades off the page. The mill disagrees.', done: 'The ink stays. A drawer you had taken for a panel slides out, and it is payday.', reward: { gold: 260, items: { orb: 1, potion: 1 } } },
    },

    shutterhouse: {
      name: 'Shutterhouse Row', role: 'town', shape: 'chain', look: 'heath', stage: 'row', hour: 'deep',
      note: 'Every shutter on the row is closed by the third bell. You have never felt so looked at.',
      exits: [
        { to: 'lanternfold', at: [[6, 23], [6, 24]], land: [9, 23], face: 'right', name: 'Lane to Lanternfold' },
        { to: 'saltstair', at: [[51, 23], [51, 24]], land: [48, 23], face: 'left', name: 'Salt road', bar: 'saltgate' },
        { to: 'thousandstep', at: [[48, 8], [49, 8]], land: [48, 12], face: 'down', name: 'Ridge lane', bar: 'tenth' },
      ],
      houses: [[11, 14, 9, 3, 'First to Third Shutter', 'nightlanternTall', 25], [20, 18, 5, 3, 'Koto’s Shutters', 'nightlantern', 17], [24, 14, 10, 3, 'Fourth to Sixth Shutter', 'nightlanternTall', 25], [34, 18, 5, 3, 'Bell House', 'nightlanternRust', 21], [39, 13, 8, 3, 'Seventh to Ninth Shutter', 'nightlanternTall', 25], [19, 27, 5, 3, 'Row Kitchen', 'nightlanternRust', 17], [35, 28, 6, 3, 'Canal Store', 'nightlantern', 17], [10, 29, 5, 2, 'Boat Shed', 'nightlanternRust', 13]],
      people: [
        { at: [22, 22], name: 'Koto', role: 'shutter-maker', sprite: 'npc_blacksmith', lines: ['Nine shutters on the row, and I hung every one. Every one of mine creaks. It’s how you know it’s a shutter.'] },
        { at: [27, 26], name: 'Shichi', role: 'shutter boy', sprite: 'npc_boy', lines: ['I can tell you who’s home by the creak.', 'There’s one doesn’t creak at all. I don’t knock on that one.'], after: ['shutterhouse', 'eaves', ['You saw my wall? I drew it so I’d remember which one not to knock on. Then the moths liked it.']] },
      ],
      props: [['nk_lamp', 11, 21], ['nk_lamp', 20, 26], ['nk_lamp', 26, 21], ['nk_lamp', 34, 26], ['nk_lamp', 40, 21], ['nk_lamp', 47, 26], ['nk_boat', 23, 33], ['nk_boat', 38, 32], ['t_bench', 14, 26], ['t_bench', 31, 28], ['f_barrel', 34, 27], ['nk_rack', 48, 29], ['nk_rack', 26, 35]],
      rest: [13, 26], services: ['Shutterhouse Sundries', 'See the Ninth Shutter Shut', 'Hinoto', 'Nezuko Companion', 'lady'],
      items: [['potion', 10, 34], ['herb', 48, 34], ['orb', 23, 35]],
      fights: [
        { key: 'towpath', at: [14, 34], kind: 'roam', lv: 12, hp: 2.69, foes: ['Yushiro', 'Kyogai'], leaves: 'herb', name: 'Under the Row', intro: 'Something is walking along the canal at the same pace as you, on the side with no path.', won: 'Upstairs, somebody opens a shutter to see what the noise was, and shuts it again. There is a bunch of herbs on the wall, tied up in paper.' },
        { key: 'bell', at: [23, 23], kind: 'pack', lv: 12, hp: [3.1, 1.42], atk: [0.72, 1], rounds: [['Kanao Tsuyuri'], ['Aoi Kanzaki', 'Kanao Tsuyuri']], main: true, name: 'After the Third Bell', intro: '“Third bell’s gone,” calls somebody from a window. “Row’s shut.” Kanao Tsuyuri is practising in the middle of the lane, and has left room for you.', between: ['Aoi Kanzaki puts the washing down and joins in.'], won: 'The window opens again. “Fine,” it says. “Fourth bell, then.”' },
        { key: 'eaves', at: [30, 28], kind: 'roam', lv: 13, hp: 0.81, atk: 0.62, foes: ['Mitsuri Kanroji', 'Obanai Iguro'], name: 'Under the Eaves', intro: 'Every moth on the row is on this one wall. Mitsuri Kanroji has stopped to look at them, and Obanai Iguro has stopped too.', won: 'The whole wall lifts off and goes. Under it, in chalk, in a child’s hand: nine shutters in a row, and the seventh with a face on it, saying nothing.' },
        { key: 'post', at: [28, 20], kind: 'board', mission: 's020b881f' },
        { key: 'doorman', at: [32, 34], kind: 'guard', lv: 14, hp: 1.01, foes: ['Gyutaro', 'Rokuro'], name: 'Nobody at Home', opens: 'canal', intro: 'The quiet way round goes under the last house, and the last house is not empty. Gyutaro is in the doorway. Rokuro is behind him, keeping well back.', won: 'The hook on the canal gate has been knocked clean off. It swings open.' },
        { key: 'lady', at: [42, 19], kind: 'duel', lv: 15, hp: 0.68, foes: ['Daki'], mechanics: ['ENRAGE'], name: 'The Ninth Shutter', opens: 'tenth', intro: 'The ninth shutter is open. It was not open when you started crossing the court. A sash comes out of it, and keeps coming, and then Daki does.', won: 'The shutter closes, gently, by itself. After a moment, it creaks. Up the lane behind the row a tenth one, that nobody hung, swings open.' },
      ],
      bars: [
        { key: 'canal', at: [[36, 34], [36, 35]], sprite: 'nk_gate', name: 'Canal Gate', line: 'Hooked from the other side. The quiet way round is somebody’s, apparently.' },
        { key: 'tenth', at: [[48, 10], [49, 10]], sprite: 'nk_shutter', name: 'The Tenth Shutter', line: 'There are nine shutters on the row. This one stands across the lane to the ridge, and it is not one of Koto’s.' },
        { key: 'saltgate', at: [[49, 23], [49, 24]], sprite: 'nk_gate', name: 'Salt Road Gate', line: 'The gatekeeper’s slate counts who has kept the road safe tonight.', need: { of: 'road', count: 16, hint: 'The Salt Road opens to people the Lamp Road trusts. Win {left} more fights along it.' } },
      ],
      secret: { kind: 'find', name: 'The Painted Shutter', hint: 'Knock on the shutters. The false one makes no sound.', right: 3, parts: [['Third Shutter', 18, 17], ['Fourth Shutter', 26, 17], ['Sixth Shutter', 32, 17], ['Seventh Shutter', 40, 16], ['Eighth Shutter', 45, 16]], sprite: 'nk_shutter', step: 'You knock. It creaks, and someone behind it stops breathing until you go.', done: 'You knock, and nothing creaks: it is only paint. Your hand goes through into a room no one built, where a very surprised trader gives you things to leave.', reward: { gold: 280, items: { elixir: 1 } } },
    },

    thousandstep: {
      name: 'Thousandstep Ridge', role: 'wild', shape: 'spiral', look: 'highlands', ground: 'stair', stage: 'stair', hour: 'deep',
      note: 'The stair goes once and a half round the hill. People have asked it to stop.',
      exits: [
        { to: 'kilnbreath', at: [[6, 39], [6, 40]], land: [9, 39], face: 'right', name: 'Road to Kilnbreath' },
        { to: 'mothhollow', at: [[26, 24], [27, 24]], land: [26, 26], face: 'down', name: 'Mouth of the hollow' },
        { to: 'shutterhouse', at: [[26, 43], [27, 43]], land: [26, 40], face: 'up', name: 'Lane to the row', bar: 'lane' },
      ],
      people: [
        { at: [35, 27], name: 'The Old Teacher', role: 'mender of one sandal', sprite: 'npc_oldman', lines: ['I had a pupil once with very good manners. I never got the stair finished.', 'The hook’s in my belt. Go and see about that cloud.'], after: ['thousandstep', 'teacher', ['Nine hundred and ninety-eight. I counted while you were busy.']] },
        { at: [14, 38], name: 'Yasu', role: 'step counter', sprite: 'npc_scholar', lines: ['Nine hundred and ninety-eight. I’ve asked it to stop doing that.', 'I’ve lost count of the stone lamps, too. Four to eight, depending on the evening. If you find out, write it in the book by the top.'] },
        { at: [29, 27], name: 'Hoshi', role: 'rope tender', sprite: 'npc_miner', lines: ['It’s a long way down and I built a short one. The old teacher has the hook, and won’t give it to anybody who asks.'], after: ['thousandstep', 'teacher', ['Rope’s down. Mind your hands.']] },
      ],
      props: [['nk_cairn', 18, 38], ['nk_cairn', 42, 31], ['nk_cairn', 39, 15], ['nk_cairn', 14, 13], ['nk_cairn', 22, 34], ['nk_horn', 43, 21], ['t_bench', 28, 37], ['t_banner', 23, 25], ['t_banner', 30, 25]],
      rest: [30, 38],
      items: [['feather', 40, 13], ['arrowhead', 10, 23], ['potion', 18, 20]],
      fights: [
        { key: 'tolls', at: [41, 33], kind: 'pack', lv: 13, hp: [1.85, 0.63], atk: [0.5, 0.56], rounds: [['Inosuke Hashibira'], ['Tanjiro Kamado', 'Nezuko Kamado']], main: true, name: 'Two Bends, One Stair', intro: 'Somebody is coming down the stair three steps at a time. It is Inosuke Hashibira, and he is not going to slow down for the bend.', between: ['Tanjiro Kamado is waiting round the next one, and bows. Nezuko Kamado is with him.'], won: 'Everybody sits down on the same step to get their breath back. Then the stair goes on, because it does.' },
        { key: 'ichibei', at: [26, 13], kind: 'duel', format: 'duel', lv: 14, hp: 0.62, atk: 0.55, foes: ['Tengen Uzui'], main: true, name: 'The Narrow Bend', intro: 'The stair is narrow here, and Tengen Uzui takes up all of it. One of you will have to go first.', won: 'The bend is clear. Every stone lamp on it is still rattling.' },
        { key: 'kettle', at: [11, 21], kind: 'roam', lv: 14, hp: 0.75, atk: 0.55, foes: ['Kanao Tsuyuri', 'Mitsuri Kanroji'], leaves: 'honey', name: 'The Tea Stop', intro: 'Somebody has left a kettle on, and three cups. Kanao Tsuyuri and Mitsuri Kanroji have two of them. The third will have to be earned.', won: 'The kettle comes to the boil. The third cup is yours, and there is honey to go in it.' },
        { key: 'post', at: [21, 19], kind: 'board', mission: 's020b883f' },
        { key: 'teacher', at: [33, 28], kind: 'boss', lv: 16, hp: 0.33, atk: 0.95, foes: ['Muichiro Tokito'], main: true, mechanics: ['INTIMIDATION'], name: 'Cloud on the Last Step', opens: 'rope', intro: 'Cloud has come down over the last step. The old teacher is sat at the edge of it, mending a sandal, and points into it with the needle. Muichiro Tokito is somewhere inside.', won: 'The cloud goes off down the valley. The sandal is finished. “Take the rope,” says the old teacher, unhooking it. “Knees.”' },
      ],
      bars: [
        { key: 'rope', at: [[26, 28]], sprite: 'nk_rope', name: 'Hookless Rope', line: 'A rope over the edge, coiled and useless. The hook is missing.' },
        { key: 'lane', at: [[26, 42], [27, 42]], sprite: 'nk_shutter', name: 'The Tenth Shutter', line: 'A house shutter, with no house, across the lane down to the row. Somebody on the other side is holding it closed.', by: ['shutterhouse', 'lady'] },
      ],
      jumps: [[26, 28, 28, 38, 'Rope down']],
      secret: { kind: 'count', name: 'The Stone Lamps', hint: 'Count the stone lamps on the stair, then write the number in the book near the top.', answer: 6, choices: [5, 6, 7, 8], parts: [['Stone Lamp', 20, 40], ['Stone Lamp', 40, 36], ['Stone Lamp', 40, 19], ['Stone Lamp', 23, 14], ['Stone Lamp', 10, 29], ['Stone Lamp', 28, 31], ['Counter’s Book', 20, 24]], sprites: ['nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_stonelamp', 'nk_ledger'], step: 'A stone lamp, worn smooth on the side people pass.', ask: 'The counter’s book. Under “stone lamps” every number has been crossed out.', wrong: 'You write it down, look back along the stair, and cross it out like everyone else.', done: 'You write it down and it stays. The page behind it is hollow, and someone has been saving for a shorter hill.', reward: { gold: 300, items: { arrowhead: 1, orb: 1 } } },
    },

    mothhollow: {
      name: 'Moth Hollow', role: 'dungeon', shape: 'maze', look: 'moor', ground: 'moth', stage: 'hollow', hour: 'pit',
      note: 'No wind, no water, no way to see. Then a wingbeat, and another, all going the same way as you.',
      exits: [
        { to: 'thousandstep', at: [[6, 34], [6, 35]], land: [9, 34], face: 'right', name: 'Way up to the ridge' },
        { to: 'snowhorn', at: [[40, 8], [41, 8]], land: [40, 11], face: 'down', name: 'Cold draught', bar: 'web' },
      ],
      people: [{ at: [14, 34], name: 'Sute', role: 'candle seller, lost', sprite: 'npc_merchant', lines: ['I’ve sold one candle in here. To myself.', 'There’s a dry sconce up in the north-west corner. A candle would last you that far from the big chamber, if you didn’t stop to look at anything.'], after: ['mothhollow', 'wick', ['It’s dark, isn’t it? Properly dark. Lovely. I’m going to sell so many candles.']] }],
      props: [['nk_cocoon', 12, 20], ['nk_cocoon', 15, 28], ['nk_cocoon', 29, 12], ['nk_cocoon', 35, 20], ['nk_cocoon', 33, 33], ['nk_cocoon', 40, 28], ['nk_cocoon', 21, 25], ['nk_cocoon', 30, 24], ['nk_wax', 22, 20], ['nk_wax', 28, 20], ['nk_wax', 22, 24], ['nk_wax', 28, 24], ['t_mushroom', 11, 27], ['t_mushroom', 39, 33]],
      items: [['honey', 11, 21], ['orb', 41, 35], ['potion', 33, 15]],
      fights: [
        { key: 'pair', at: [16, 29], kind: 'roam', lv: 15, hp: 1.25, foes: ['Shinobu Kocho', 'Kanao Tsuyuri'], main: true, name: 'Wings in the Dark', intro: 'A white moth goes by, and a brown one. The next pair of wings is patterned, and belongs to Shinobu Kocho. Kanao Tsuyuri is a step behind.', won: 'It is only moths again. Sute claps, somewhere behind you, and drops something.' },
        { key: 'dust', at: [26, 13], kind: 'guard', lv: 16, hp: 0.87, foes: ['Enmu', 'Rui', 'Daki'], leaves: 'orb', name: 'No Footprints', intro: 'Nobody has walked on the dust in this gallery for years. Enmu, Rui and Daki are standing in the middle of it.', won: 'The dust comes down again, slowly. When it has, the gallery is empty, and there is an orb on the floor.' },
        { key: 'wick', at: [25, 21], kind: 'boss', lv: 18, hp: 0.38, atk: 0.75, foes: ['Nezuko Kamado'], main: true, mechanics: ['REGENERATION', 'DAMAGE_CHECK'], name: 'Every Lost Lamp', opens: 'web', intro: 'Every lamp that ever went out on the road was brought here, and not one of them is lit. Then there is a pink light, low down between them, and Nezuko Kamado is standing in it.', won: 'The pink fire has gone from wick to wick, and every lamp in the hollow is burning. They go up the north gallery together, a hundred small lights, and the silk there comes down.' },
        { key: 'east', at: [38, 22], kind: 'roam', lv: 16, hp: 0.67, atk: 0.62, foes: ['Tanjiro Kamado', 'Zenitsu Agatsuma'], leaves: 'honey', name: 'One Shadow, Two People', intro: 'It is one shadow on the wall, the size of a cart. Then you walk round it, and it is two people: Tanjiro Kamado and Zenitsu Agatsuma, sharing one lamp.', won: 'The moths settle back on the wall. There is honey on the ledge by the lamp, and nobody has told the moths.' },
        { key: 'post', at: [39, 35], kind: 'board', mission: 's020b8852' },
      ],
      bars: [{ key: 'web', at: [[40, 10], [41, 10]], sprite: 'nk_silk', name: 'Lamp Silk', line: 'Silk, spun wall to wall and warm to the touch. All of it runs back towards the big chamber.' }],
      secret: { kind: 'run', name: 'The Dry Sconce', hint: 'Light the candle in the big chamber and reach the north-west sconce before it burns out.', steps: 44, parts: [['Tall Candle', 23, 24], ['Dry Sconce', 9, 12]], sprites: ['nk_candle', 'nk_sconce'], step: 'The candle is lit. It is burning much faster than it should.', out: 'The candle gutters out. Back to the chamber.', wrong: 'An iron sconce, dry as a bone. It wants a flame.', done: 'The sconce catches. Moths pour past you to the light, and the wall they were sitting on is a shelf.', reward: { gold: 320, items: { elixir: 1, honey: 1 } } },
    },

    snowhorn: {
      name: 'Snowhorn Pass', role: 'wild', shape: 'fork', look: 'frost', stage: 'pass', hour: 'moon',
      note: 'Left is short, right is safe, middle is loud. Something above the pass is holding one long note.',
      exits: [
        { to: 'mistwater', at: [[6, 40], [6, 41]], land: [9, 40], face: 'right', name: 'Road to the tarn' },
        { to: 'mothhollow', at: [[51, 35], [51, 36]], land: [48, 35], face: 'left', name: 'Warm crack in the rock' },
        { to: 'saltstair', at: [[44, 8], [45, 8]], land: [44, 11], face: 'down', name: 'The white road', bar: 'drift' },
      ],
      houses: [[46, 32, 3, 2, 'Pass Hut', 'nightlantern', 13]],
      people: [
        { at: [16, 40], name: 'Aya', role: 'sled driver', sprite: 'npc_captain', lines: ['Left is short, right is safe, middle is loud. I always go loud.', 'My dog’s up the right-hand road. He’s decided he’s in charge. He’s not wrong.'], after: [['snowhorn', 'pack', ['You went loud! What key were they in?']], ['snowhorn', 'leaddog', ['He came back on his own terms, which is how he does everything.']]] },
        { at: [36, 40], name: 'Heita', role: 'spring warden', sprite: 'npc_oldman', lines: ['Take a hot stone from the spring, if you like. There’s a shrine up the left road with ice on it that never got the news about spring.'] },
      ],
      props: [['nk_horn', 30, 34], ['nk_horn', 38, 17], ['nk_horn', 42, 15], ['nk_horn', 47, 15], ['map_frost_a', 16, 36], ['map_frost_a', 42, 18], ['nk_stonelamp', 20, 40], ['nk_stonelamp', 15, 27], ['nk_stonelamp', 44, 33], ['nk_steam', 32, 41]],
      rest: [48, 34],
      items: [['pelt', 30, 29], ['tent', 17, 20], ['ammonite', 47, 21]],
      fights: [
        { key: 'pack', at: [33, 25], kind: 'pack', lv: 17, hp: 0.89, foes: ['Inosuke Hashibira', 'Zenitsu Agatsuma'], main: true, name: 'The Loud Way', intro: 'You were told it was loud. Inosuke Hashibira is at one end of it and Zenitsu Agatsuma is at the other, and the pass is saying everything twice.', won: 'The pass gets the last word. The middle way is only quite loud now.' },
        { key: 'horn', at: [19, 18], kind: 'guard', lv: 17, hp: 1.4, atk: 0.55, foes: ['Mitsuri Kanroji'], leaves: 'pelt', name: 'The Short Way', intro: 'You were told to go left if you were in a hurry. Mitsuri Kanroji has laid a picnic across the whole of it, in the snow.', won: 'The rug is rolled up and the path is clear. There is a pelt left over the wall for whoever comes by cold.' },
        { key: 'leaddog', at: [46, 26], kind: 'duel', lv: 18, hp: 1.01, foes: ['Kanao Tsuyuri'], mechanics: ['DAMAGE_CHECK'], name: 'Two of Few Words', opens: 'sled', intro: 'Aya’s dog is at the top of the right-hand road, with a torn rope and opinions. Kanao Tsuyuri is standing next to him. Neither of them says anything.', won: 'The dog sits. Then he goes and stands by the sled run at the top, and looks at you as if you were late.' },
        { key: 'post', at: [29, 41], kind: 'board', mission: 's020b885f' },
        { key: 'note', at: [44, 14], kind: 'boss', lv: 20, hp: 0.43, atk: 0.9, foes: ['Doma', 'Wakuraba'], main: true, mechanics: ['INTIMIDATION', 'DAMAGE_CHECK'], name: 'The Long Note', opens: 'drift', intro: 'It has been one note since the snow began, and from here you can see what makes it: the wind, going through a bank of ice flowers as tall as you. Doma is standing among them, smiling. Wakuraba is a long way behind him.', won: 'The ice flowers go, one after another, and the note stops. The whole pass leans into the quiet, and the drift on the white road slides away.' },
      ],
      bars: [
        { key: 'drift', at: [[44, 10], [45, 10]], sprite: 'nk_drift', name: 'Singing Drift', line: 'The snow is humming, one note, and packing itself tighter. Whatever holds the note holds the road.' },
        { key: 'sled', at: [[40, 13]], sprite: 'nk_sled', name: 'Tied Sled', line: 'A sled at the top of a very long slope, tied to a post with a knot only a dog could love.' },
      ],
      jumps: [[40, 13, 14, 39, 'Sled run']],
      secret: { kind: 'carry', name: 'News of Spring', hint: 'Carry a hot stone from the spring to the frozen shrine on the left road.', parts: [['Hot Stone', 34, 41], ['Frozen Shrine', 15, 22]], sprites: ['nk_hotstone', 'nk_shrine'], step: 'You wrap a hot stone in your sleeve. It hums a little.', wrong: 'A small shrine in a fist of ice. There is something in its hands.', done: 'The ice lets go with a sigh. The shrine was holding a purse out to you the whole time.', reward: { gold: 360, items: { elixir: 1, pelt: 1 } } },
    },

    saltstair: {
      name: 'The Long Saltstair', role: 'finale', shape: 'shaft', look: 'crypt', ground: 'salt', stage: 'salt', hour: 'pit',
      note: 'The sea was here once. It went down. Nobody ever asked what for.',
      exits: [
        { to: 'snowhorn', at: [[27, 8], [28, 8]], land: [27, 11], face: 'down', name: 'Up to the pass' },
        { to: 'shutterhouse', at: [[45, 13]], land: [42, 13], face: 'left', name: 'Salt road' },
      ],
      people: [{ at: [21, 13], name: 'Mino', role: 'lift hand', sprite: 'npc_miner', lines: ['Lamps down there have a habit. Small, tall, blue, then the one that’s nearly out. It’s how we used to say good night.', 'It isn’t a mine any more. A mine is when you’re the one digging.'], after: [['saltstair', 'sump', ['That was my other glove. Nineteen years. Keep whatever else was in there.']], ['saltstair', 'below', ['Lift’s running. First time I’ve ever sent it down for good news.']]] }],
      props: [['nk_saltpile', 12, 21], ['nk_saltpile', 33, 21], ['nk_saltpile', 34, 32], ['nk_saltpile', 20, 32], ['nk_saltpile', 31, 36], ['nk_saltpile', 20, 43], ['nk_saltpile', 34, 44], ['nk_cart', 24, 12], ['nk_cart', 18, 30], ['nk_cart', 33, 38], ['nk_saltlamp', 31, 13], ['nk_saltlamp', 20, 20], ['nk_saltlamp', 32, 23], ['nk_saltlamp', 42, 30], ['nk_saltlamp', 15, 37], ['nk_saltlamp', 37, 43], ['nk_saltlamp', 23, 43], ['nk_saltlamp', 32, 43]],
      rest: [34, 12],
      items: [['elixir', 10, 33], ['orb', 39, 20], ['potion', 19, 37], ['trilobite', 19, 46]],
      fights: [
        { key: 'diggers', at: [12, 22], kind: 'guard', lv: 20, hp: 0.92, foes: ['Akaza', 'Enmu'], leaves: 'ammonite', name: 'Still Digging', intro: 'The old crew’s picks are still in the wall. One of them has just been driven in up to the handle. Akaza is standing in front of it, and Enmu is sitting on the step behind.', won: 'The pick falls out of the wall, and something very old falls out after it.' },
        { key: 'looks', at: [40, 28], kind: 'duel', lv: 21, hp: 0.35, foes: ['Kokushibo'], main: true, mechanics: ['INTIMIDATION'], name: 'The Lamp That Looks Back', intro: 'You raise your lamp to see better. Six eyes look back at you. Kokushibo had seen you some time ago.', won: 'Your lamp steadies. There is a little salt water on the floor where he was.' },
        { key: 'sump', at: [15, 31], kind: 'pack', lv: 22, hp: 1.08, atk: 0.8, foes: ['Sanemi Shinazugawa', 'Kanao Tsuyuri'], leaves: 'elixir', name: 'What the Sump Kept', intro: 'Everything that ever fell in the water on the Lamp Road came out here. Sanemi Shinazugawa and Kanao Tsuyuri have the step it washed up on.', won: 'You lay it all out to dry: one glove, a bell clapper, a bottle that never opened. The bottle, you keep.' },
        { key: 'shift', at: [27, 38], kind: 'pack', lv: 22, hp: [0.65, 0.48], atk: 0.68, rounds: [['Nakime', 'Gyutaro'], ['Demon King Tanjiro', 'Nakime']], main: true, name: 'The Last Shift', intro: 'A string is plucked, somewhere under you, and the stair has one more landing than it had. Nakime is on it, and so is Gyutaro.', between: ['The string again. This time the landing brings up Demon King Tanjiro.'], won: 'No third note. You find you’ve been listening for one.' },
        { key: 'post', at: [43, 38], kind: 'board', mission: 's9ca6e6e4' },
        { key: 'below', at: [28, 45], kind: 'boss', lv: 24, hp: 0.5, foes: ['Giyu Tomioka'], main: true, mechanics: ['INTIMIDATION', 'DAMAGE_CHECK'], name: 'The Bottom of the Stair', opens: 'lift', intro: 'The stair ends. The sea was here once, and there is a little of it left, as wide as a courtyard and as flat as glass. Giyu Tomioka is standing on the far side of it, and there is no way round.', won: 'The water settles until it is flat again. Far above you, a line of light runs round the edge of the lift shaft. It is not a lamp.' },
      ],
      bars: [{ key: 'lift', at: [[34, 46]], sprite: 'nk_gate', name: 'Lift Cage', line: 'A lift cage, rusted shut. The chain hums as if something below were leaning on it.' }],
      jumps: [[34, 46, 25, 13, 'Lift up']],
      secret: { kind: 'order', name: 'How to Say Good Night', hint: 'Touch the four floor lamps in the lift hand’s order: small, tall, blue, nearly out.', parts: [['Small Lamp', 35, 23], ['Tall Lamp', 37, 32], ['Blue Lamp', 19, 31], ['Guttering Lamp', 20, 39]], sprite: 'nk_saltlamp', step: 'It dims, comfortably.', wrong: 'All four flare up at once. That’s not how you say it.', done: 'Good night, say the lamps, one after another, all the way down. A salt block turns on its pin, and the last crew’s savings are behind it.', reward: { gold: 420, items: { elixir: 1, dinobone: 1 } } },
    },
  };

  root.AVAreaData = {
    /* Share of the usual XP a fight in an area pays (bout posts pay what their scenario pays). At the usual rate the road's 60-odd
     * rounds alone are worth 35 levels, so a party that won everything stood ten levels over the last boss. At this share it gains
     * about as many levels as the road climbs. Measured by `node tools/area_balance.js`. */
    xpShare: 0.5,
    worlds: [{
      universe: 'Demon Slayer', name: 'The Lamp Road', start: 'shibuya', hub: 'lanternfold', stages, areas,
      plain: ['Swamp Demon', 'Temple Demon', 'Tongue Demon', 'Hand Demon', 'Kamanue', 'Kyogai', 'Mukago', 'Rokuro', 'Spider Demon Mom', 'Susamaru', 'Wakuraba', 'Yushiro', 'Sakonji Urokodaki', 'Spider Demon Father', 'Spider Demon Son', 'Yahaba', 'Aoi Kanzaki', 'Rui', 'Daki', 'Genya Shinazugawa', 'Gyutaro', 'Nakime', 'Kanao Tsuyuri', 'Obanai Iguro', 'Demon King Tanjiro', 'Sanemi Shinazugawa'],
      // The one new door on a map that was already there. It is placed after everything else on that map.
      doors: [{ on: 'shibuya', at: [14, 22], land: [14, 23], face: 'down', to: 'lanternfold', name: 'Lamp Road to Lanternfold', sprite: 'nk_waymark' }],
      // Somebody new beside that door who says where it goes. Placed last too, on free tiles.
      greeters: [{ on: 'shibuya', at: [15, 22], name: 'Hatsu', role: 'last tram conductor', sprite: 'npc_captain', lines: ['Last stop. The tram doesn’t go any further, but the lamps do. Take the lit post here and you’re on the Lamp Road.', 'Eleven places out along it, and it’s been night in all of them since I started this job. Osen in Lanternfold will tell you how it works.'], after: ['saltstair', 'below', ['Would you look at that. I’m going to have to learn the morning timetable.']] }],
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
