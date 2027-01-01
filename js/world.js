/* ANIME VS+ Adventure — open world data.
 * Builds (deterministically) the overworld, the six towns and their building interiors.
 * Maps are plain data consumed by js/explore.js.
 */
(function (root) {
  'use strict';
  const D = root.AVData;
  const P = root.AVUniverseProgression;
  // The shape of the open world (js/world_geography.js). Node tools that load this file alone still get it.
  if (!root.AVWorldGeography && typeof module === 'object' && typeof require === 'function') require('./world_geography.js');
  const GEO = root.AVWorldGeography;

  // Tile kinds
  const K = { VOID: 0, GROUND: 1, TALL: 2, ROAD: 3, WATER: 4, CLIFF: 5, FLOOR: 6, WALL: 7, PLAZA: 8, BRIDGE: 9, GATE: 10, BLDG: 11, FOREST: 12 };
  const BLOCKING = new Set([K.VOID, K.WATER, K.CLIFF, K.WALL, K.BLDG, K.FOREST]);

  function mulberry(seed) {
    let t = seed >>> 0;
    return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  }
  // 2D value noise
  function noise2(seed, scale) {
    const rnd = mulberry(seed); const perm = []; for (let i = 0; i < 512; i++) perm.push(rnd());
    const h = (x, y) => perm[((x * 73856093) ^ (y * 19349663)) & 511];
    const sm = t => t * t * (3 - 2 * t);
    let X = NaN, Y = NaN, a = 0, b = 0, c = 0, d = 0;   // the last cell's corners: scans stay in one cell for `scale` tiles
    return (x, y) => {
      x /= scale; y /= scale;
      const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      if (xi !== X || yi !== Y) { X = xi; Y = yi; a = h(xi, yi); b = h(xi + 1, yi); c = h(xi, yi + 1); d = h(xi + 1, yi + 1); }
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
  }

  function makeMap(id, w, h, opt = {}) {
    return {
      id, w, h, tiles: new Uint8Array(w * h), height: new Int8Array(w * h), variant: new Uint8Array(w * h),
      objs: [], npcs: [], buildings: [], ladders: [], warps: {}, triggers: {}, outdoor: opt.outdoor !== false,
      biome: opt.biome || 'outskirts', biomeAt: null, name: opt.name || '', kind: opt.kind || 'world', theme: opt.theme || null,
      encounters: !!opt.encounters, spawn: { x: 1, y: 1 },
    };
  }
  const idx = (m, x, y) => y * m.w + x;
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const get = (m, x, y) => (inb(m, x, y) ? m.tiles[idx(m, x, y)] : K.VOID);
  const set = (m, x, y, k) => { if (inb(m, x, y)) m.tiles[idx(m, x, y)] = k; };
  const key = (x, y) => `${x},${y}`;
  function ladder(m, x, y, name, to, tx, ty, dir, climb, discovery = null) {
    m.ladders.push({ x, y, name, climb, discovery, warp: { to, x: tx, y: ty, dir, ladder: climb } });
  }

  // ==========================================================================
  //  Towns (names, flavour, NPC lines)
  // ==========================================================================
  const TOWNS = [
    { name: 'Willowmere', theme: 'timber', lines: [
      ['Farmer Bram', 'npc_farmer', "I used to send a cart north before breakfast. These days I check the road before I hitch the horse.", 'Bandits on the road again. Gorran\'s lot camp past the boar den.'],
      ['Old Wren', 'npc_oldwoman', "Sit by the well long enough and you’ll know every family by the sound of their bucket.", 'Stamina is everything, dear. An Ultimate costs 80 — spend it and you\'ll need to Focus.'],
      ['Pip', 'npc_child', "I sort the deliveries by their knots. Maren says I’m almost old enough to carry them myself.", 'If you Blitz when you\'re low on stamina, you skip the heal, but your next turn comes with full stamina! Neat, huh?'],
      ['Guard Holt', 'npc_guard', "Morning. If you’re headed north, tell me which road you’re taking. I keep a tally until travelers come home.", "Sunscar and the Ember Wastes are west of here. Carry water."],
      ['Maren', 'npc_girl', "If you see a wagon with a blue cloth on the handle, send it my way. I’ve been waiting on that delivery all morning.", "The Arcana trades in moves, and the Dojo sells named arms. Save a little gold for the road home."],
    ], animals: ['npc_chicken', 'npc_chicken', 'npc_sheep', 'npc_dog', 'npc_cat'] },
    { name: 'Sunscar', theme: 'sandstone', lines: [
      ['Trader Qasim', 'npc_merchant', "I buy water before I buy steel. Steel can wait in the sun. A caravan can’t.", 'Water beats Fire here. The cultists hate it. Bring a water fighter.'],
      ['Scholar Ilya', 'npc_scholar', "The glaze on these pots comes from sand the temple fires fused overnight.", 'Ignis absorbs fire. Hitting it with flames only heals the tyrant.'],
      ['Guard Rhea', 'npc_guard', "Fill your skins here. Once the rock turns pale, the wells get scarce.", "The road to Frostpeak runs northeast. You can feel the temperature change long before you see snow."],
      ['Old Sefu', 'npc_oldman', "Dunes move while you sleep. Pick out a stone on the horizon before you make camp.", 'Earth moves pierce parries and raise shields. Sturdy, like the dunes.'],
      ['Nadia', 'npc_girl', "I help hang damp cloth at the inn so the rooms cool before sundown.", 'The inn here has the coolest beds in the desert. Rest before the temple!'],
    ], animals: ['npc_horse', 'npc_cat'] },
    { name: 'Rimehold', theme: 'log', lines: [
      ['Fisher Tove', 'npc_fisherman', "Hear that little cracking sound? It means the lake is shifting. Fish from the shore today.", 'The White Queen intimidates. Your ATK and DEF get halved for a few turns. Block it out.'],
      ['Old Brynja', 'npc_oldwoman', "Come inside if you lose feeling in your fingers. I always keep broth on.", 'Ice freezes on every third strike. A frozen foe loses its turn.'],
      ['Guard Sten', 'npc_guard', "Check the red trail cords when the snow starts coming down sideways.", "Stormspire is west of here. First you’ll see the power lines, then you’ll hear them."],
      ['Liv', 'npc_child', "I gave the snowman Sten’s scarf. He didn’t notice until I gave it his eyebrows.", 'I built a snowman! It\'s not an enemy. Probably.'],
      ['Scholar Arvid', 'npc_scholar', "I’ve been charting where the yetis bed down. They choose the south side of the rocks, same as we do.", 'Fire melts the yetis. Crit hits deal two and a half times damage.'],
    ], animals: ['npc_dog', 'npc_dog', 'npc_sheep'] },
    { name: 'Neon Harbor', theme: 'neon', lines: [
      ['Dockhand Raz', 'npc_fisherman', "The blue crane sticks when it rains. Give its operator a wide berth if you’re walking the quay.", 'Director Null strikes before you can blink. Petrified Fear, they call it.'],
      ['Vendor Kiko', 'npc_merchant', "The lights on my stall run off a dock battery. If they go out, just ask for me by name.", 'Gravity pins targets so they can\'t block. Great against mechs.'],
      ['Guard Juno', 'npc_guard', "It’s easy to take a wrong turn under the flyover. The old lanes are painted at ankle height.", "The Abyssal Hollow is a long way south. Check your supplies while you can still see the harbor lights."],
      ['Old Moss', 'npc_oldman', "Before they paved the harbor, the tide used to come right up to my front step.", 'Psychic moves slip through barriers. Dark moves slip through everything.'],
      ['Tam', 'npc_boy', "Pulse Club is down the lower lane. You can hear the bass from the steps when the door opens.", 'Neon looks better at night. It\'s always night here.'],
    ], animals: ['npc_cat', 'npc_cat'] },
    { name: 'Gloamhaven', theme: 'gothic', lines: [
      ['Gravekeeper Ode', 'npc_oldman', "I leave the little lanterns burning for the families who come after work.", 'Morrigan regenerates once. Kill her twice. Simple, really.'],
      ['Sister Vale', 'npc_librarian', "The white ribbons mark graves whose families still live in town. Please leave them where they are.", 'Life moves drain vitality — the dead hate that.'],
      ['Guard Morne', 'npc_guard', "Wind coming down from the rift sounds like a cart that never quite arrives.", 'Far to the north, the sky tears open. The Celestial Rift.'],
      ['Ashling', 'npc_girl', "Can you hear the bells from here? I used to think each one was somebody knocking underground.", 'Poison hurts whoever attacks while poisoned. So... don\'t?'],
      ['Old Hester', 'npc_oldwoman', "Come up to the high path after rain. The low stones get slick long before they look wet.", 'Resolve once you\'ve focused. Heal, hit harder, but your guard drops.'],
    ], animals: ['npc_cat'] },
    { name: 'Starfall Sanctum', theme: 'marble', lines: [
      ['Oracle Lys', 'npc_librarian', "We draw the star charts on slate. Paper tears when the rift wind blows through the windows.", 'Aurelion is weak to ice and to dragons. Few have either.'],
      ['Pilgrim Dov', 'npc_villager', "I started up here for a blessing and stayed to mend the pilgrim steps. There’s always another loose stone.", 'Time moves grow stronger the longer the battle runs.'],
      ['Sentinel Ara', 'npc_captain', "Leave a light at the gate for the next traveler. It can be hard to see town from the high road.", 'Only the strongest reach the Dragon of Eternity. Rest first.'],
      ['Child Nim', 'npc_child', "If the stars land anywhere, I think they fall behind the tower. I checked twice, though, and only found a button.", 'The stars fall here every night! Make a wish!'],
      ['Sage Orin', 'npc_scholar', "Two clocks near the rift can disagree about which one struck first. At my age I’m happy if either works.", 'Energy crits pierce every protection. A fine answer to barriers.'],
    ], animals: [] },
  ];

  const THEMES = {
    huecoStone: { wall: ['#e4e3e8', '#c1c9d8'], beam: '#7f8da6', roof: ['#d6ddec', '#b5c3db', '#ecedf7'], door: '#344664', window: '#b6e7fc', trim: '#6d7d9b' },
    namekDome: { wall: ['#e0dfba', '#abbba6'], beam: '#739c94', roof: ['#93b7a9', '#658898', '#a9cbb6'], door: '#435c68', window: '#ddfff0', trim: '#597a7c' },
    wanoHouse: { wall: ['#efe4cc', '#d3c4a6'], beam: '#3a2a26', roof: ['#3f3b48', '#2d2a35', '#57525f'], door: '#7a2c24', window: '#f6d68a', trim: '#b0342a' },
    digitalHub: { wall: ['#9dbfc6', '#7399b0'], beam: '#3c566e', roof: ['#387987', '#2b6077', '#4f9ba5'], door: '#334362', window: '#a3fff0', trim: '#425a81' },
    mariaBrick: { wall: ['#dcbd90', '#ba9b74'], beam: '#795b46', roof: ['#ac604b', '#8d4639', '#c07557'], door: '#694d3b', window: '#f1c981', trim: '#5d4639' },
    marleyBrick: { wall: ['#a3a7a4', '#888f90'], beam: '#544c4c', roof: ['#53616a', '#414f5c', '#677780'], door: '#434a4c', window: '#f5cf92', trim: '#41434a' },
    leafRed:   { wall: ['#efd3a2', '#d6a872'], beam: '#925a44', roof: ['#cf613e', '#b64b34', '#e6844e'], door: '#6a493a', window: '#ffe3a4', trim: '#693b34' },
    leafBlue:  { wall: ['#f1e0bd', '#d4c4a3'], beam: '#8b775b', roof: ['#5594ad', '#41738f', '#70b5bf'], door: '#5a483b', window: '#c4eef0', trim: '#435363' },
    /* Willowmere's own houses. `cottage` marks a house built in full (js/world3d.js addCottage): frame, door, steps, windows, roof.
     * shutters/doorAccent: colours · porch: 'hood' | 'posts' · dormers: windows in the roof · thatch · awning: [stripe, stripe]
     * tower: a round turret with this roof colour · banner: cloth beside the door · smoke: the hearth is lit. */
    willowInn:    { wall: ['#f3e6c8', '#e6d5b0'], beam: '#6d4a2e', roof: ['#b8503f', '#9c3d33', '#cb6a53'], door: '#3f7a4d', window: '#a9dcf2', trim: '#4a3220', cottage: { shutters: '#3f7a4d', porch: 'posts', dormers: 2, smoke: true, flowers: true, lamps: true } },
    willowShop:   { wall: ['#f0e0c4', '#dfcaa6'], beam: '#7a5233', roof: ['#3f8088', '#326a74', '#55989c'], door: '#b0533a', window: '#b6e4f0', trim: '#4b3524', cottage: { shutters: '#b0533a', porch: 'none', awning: ['#e8604c', '#fff1d6'], flowers: false, lamps: true } },
    willowArcana: { wall: ['#e9e0ea', '#d5c8dc'], beam: '#4f3f63', roof: ['#6b54a0', '#574388', '#8068b8'], door: '#5a3f8f', window: '#c3b8ff', trim: '#3b2f4d', cottage: { shutters: '#6b54a0', porch: 'hood', tower: '#574388', flowers: true, lamps: true } },
    willowDojo:   { wall: ['#efe2c6', '#ddcba6'], beam: '#4b2d22', roof: ['#4d5563', '#3e4552', '#626b7a'], door: '#a03a2e', window: '#ffe2a6', trim: '#33221b', cottage: { shutters: null, porch: 'posts', postColor: '#a8402f', eaves: 0.55, banner: '#a8402f', lamps: true } },
    willowGuild:  { wall: ['#dcd6cc', '#c6beb1'], beam: '#53412f', roof: ['#3f5f96', '#334f80', '#5476ad'], door: '#7b4a26', window: '#ffe0a0', trim: '#3a2c20', cottage: { shutters: '#33507f', porch: 'posts', dormers: 3, banner: '#33507f', smoke: true, lamps: true } },
    willowHobb:   { wall: ['#f2e4c0', '#e2d0a4'], beam: '#71502f', roof: ['#c9a254', '#b48c42', '#d9b76c'], door: '#2f7f86', window: '#a9dcf2', trim: '#54391f', cottage: { shutters: '#2f7f86', porch: 'hood', thatch: true, smoke: true, flowers: true, lamps: false } },
    willowLettie: { wall: ['#f0d9cb', '#e0c2b2'], beam: '#6d4a36', roof: ['#7a8f4b', '#667a3c', '#90a65e'], door: '#d2862f', window: '#a9dcf2', trim: '#51382a', cottage: { shutters: '#6d8a42', porch: 'hood', dormers: 1, smoke: true, flowers: true, lamps: false } },
    timber:    { wall: ['#efe3c6', '#d9c9a3'], beam: '#6b4a2b', roof: ['#b5473a', '#963629', '#c95a49'], door: '#5a3a20', window: '#8fd3ff', trim: '#4a3220' },
    sandstone: { wall: ['#e8c48a', '#d4ab6c'], beam: '#a8743e', roof: ['#d9823f', '#b86a2f', '#e8954f'], door: '#6b3d1e', window: '#ffd27a', trim: '#8a5a2b' },
    log:       { wall: ['#8a5a36', '#734a2b'], beam: '#5a3a20', roof: ['#f2f8ff', '#d6e6f5', '#ffffff'], door: '#4a2f18', window: '#ffe39a', trim: '#3e2614' },
    neon:      { wall: ['#3a3f58', '#30344a'], beam: '#1d2033', roof: ['#2a2d42', '#22253a', '#33374f'], door: '#15172a', window: '#3be8ff', trim: '#ff3d7f' },
    gothic:    { wall: ['#4a4458', '#3d3849'], beam: '#26222f', roof: ['#5a2d6b', '#47215a', '#6b3a7d'], door: '#1d1a24', window: '#ffb347', trim: '#1a1720' },
    concrete:  { wall: ['#9aa0b4', '#8a90a6'], beam: '#5a5f74', roof: ['#6a6f84', '#5f6479', '#7a7f94'], door: '#2a2d3a', window: '#9fd0ff', trim: '#4a4f64' },
    marble:    { wall: ['#eef0ff', '#dcdff5'], beam: '#b8a2f5', roof: ['#4a5fc9', '#3a4db0', '#6a7fe0'], door: '#3a2f6b', window: '#ffe9a8', trim: '#c9b6ff' },
    // Journey-region architecture. `form` picks the wall surface, roof shape and extras that the 2D and 3D renderers
    // build from (explore.js drawStyledBuilding, world3d.js addStyledBuilding); themes without it keep the classic house.
    rainTower:   { wall: ['#7e8796', '#6d7584'], beam: '#3d4450', roof: ['#4c5361', '#434a57', '#59606e'], door: '#1f242d', window: '#9fe4ff', trim: '#353b47', form: { wall: 'concrete', roof: 'flat', extras: ['pipes', 'tank'] } },
    rainNeon:    { wall: ['#4a5165', '#3f4558'], beam: '#262a37', roof: ['#343a4b', '#2d3242', '#3d4356'], door: '#15182a', window: '#7af4ff', trim: '#ff4f9a', form: { wall: 'concrete', roof: 'flat', extras: ['pipes', 'neon', 'antenna'] } },
    sandAdobe:   { wall: ['#e2b67c', '#cf9f66'], beam: '#9b6a3c', roof: ['#d9a868', '#c79558', '#ecc185'], door: '#5f3a1f', window: '#ffcf7a', trim: '#a8743e', form: { wall: 'adobe', roof: 'dome', extras: ['awning'] } },
    leafRed:     { wall: ['#efd9b0', '#dcc195'], beam: '#7d4a34', roof: ['#c5553a', '#a8432f', '#df7348'], door: '#5d3a2c', window: '#ffe1a0', trim: '#5c3326', form: { wall: 'plaster', roof: 'eaves', extras: ['emblem', 'lanterns'] } },
    leafBlue:    { wall: ['#f2e5c7', '#dccfae'], beam: '#6f5a43', roof: ['#4f8ca6', '#3e7189', '#6aaebd'], door: '#4f3e30', window: '#cdeef0', trim: '#3f4b58', form: { wall: 'plaster', roof: 'eaves', extras: ['lanterns'] } },
    mariaBrick:  { wall: ['#c98f68', '#b27a56'], beam: '#6c4c39', roof: ['#9b5443', '#7f4135', '#b46a52'], door: '#5c3f2f', window: '#f1c981', trim: '#55392b', form: { wall: 'brick', roof: 'pitched', extras: ['chimney', 'flowerbox'] } },
    marleyBrick: { wall: ['#8e9293', '#7b8082'], beam: '#474146', roof: ['#4b5860', '#404c55', '#5d6a72'], door: '#3a3f42', window: '#f5cf92', trim: '#3a3c42', form: { wall: 'brick', roof: 'flat', extras: ['stack'] } },
    marleyWorks: { wall: ['#7d7f84', '#6d6f74'], beam: '#3f4247', roof: ['#565b62', '#4c5157', '#62676e'], door: '#2c2f34', window: '#f0c27d', trim: '#34373c', form: { wall: 'concrete', roof: 'flat', extras: ['stack', 'pipes'] } },
    digitalHub:  { wall: ['#1d3a4c', '#18303f'], beam: '#0f2230', roof: ['#21495a', '#1b3d4c', '#2a5869'], door: '#0b1a26', window: '#7ff6ff', trim: '#4ae3f0', form: { wall: 'glass', roof: 'flat', extras: ['antenna', 'neon'] } },
    digitalPress:{ wall: ['#4a4f5c', '#3f4450'], beam: '#262a33', roof: ['#383d48', '#31353f', '#424754'], door: '#1a1d24', window: '#ffb45a', trim: '#ff9a3c', form: { wall: 'concrete', roof: 'flat', extras: ['stack', 'neon'] } },
    reachClinic: { wall: ['#f6f2ea', '#e4ded2'], beam: '#c24a3c', roof: ['#d9503f', '#bb3f31', '#ec6d58'], door: '#5b3a2f', window: '#bfe9ff', trim: '#a8392d', form: { wall: 'plaster', roof: 'pitched', extras: ['flowerbox', 'sign'] } },
    reachRed:    { wall: ['#f3ead8', '#e1d6c0'], beam: '#8a5a3c', roof: ['#c45a45', '#a84837', '#d9745b'], door: '#5c3c29', window: '#bfe5ff', trim: '#7b4b33', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney', 'flowerbox'] } },
    reachBlue:   { wall: ['#eef0ea', '#dadfd6'], beam: '#516b80', roof: ['#4f7fae', '#3f6a95', '#6b9ac4'], door: '#3c4b5a', window: '#fff1b8', trim: '#3f5568', form: { wall: 'plaster', roof: 'pitched', extras: ['flowerbox'] } },
    reachGreen:  { wall: ['#f1ecdc', '#ddd6c2'], beam: '#5f6e45', roof: ['#5f9152', '#4c7a42', '#7aad66'], door: '#46512f', window: '#d8f3ff', trim: '#4d5a36', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney', 'flowerbox'] } },
    reachGym:    { wall: ['#e4e1da', '#cfcbc2'], beam: '#6b5a48', roof: ['#b9822f', '#9c6b25', '#d39d42'], door: '#3f3125', window: '#fff0c2', trim: '#7a5a2e', form: { wall: 'stone', roof: 'eaves', extras: ['emblem', 'sign'] } },
    riftLodge:   { wall: ['#7d5639', '#6a482f'], beam: '#4a321f', roof: ['#2f6a6a', '#255858', '#3e8282'], door: '#3a2616', window: '#9ff3ff', trim: '#2c1d12', form: { wall: 'log', roof: 'pitched', extras: ['crystal', 'chimney'] } },
    riftHall:    { wall: ['#dfe6f2', '#c9d2e2'], beam: '#6f84a8', roof: ['#3a5f9c', '#2f4f86', '#5179ba'], door: '#2a3558', window: '#a8f6ff', trim: '#5a6f96', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] } },
    // The Lamp Road (js/areas_demon_slayer.js): long low houses of dark plank on a stone skirt, a drawn-down roof, paper slats and a rail of lamps.
    nightlantern:     { wall: ['#59453f', '#4a3935'], beam: '#2b2428', roof: ['#3f4a63', '#343e55', '#56637f'], door: '#7a8ea6', window: '#ffce8a', trim: '#2b2f3f', form: { wall: 'plank', roof: 'lowhip', extras: ['lamprail'] } },
    nightlanternTall: { wall: ['#4c4048', '#3f353d'], beam: '#262129', roof: ['#33405e', '#2a3550', '#4b5a7c'], door: '#93a6bd', window: '#ffdca0', trim: '#23273a', form: { wall: 'plank', roof: 'lowhip', extras: ['lamprail', 'chimney'] } },
    nightlanternRust: { wall: ['#6b4a3c', '#5a3d32'], beam: '#33252a', roof: ['#6e4540', '#5c3935', '#8a5b52'], door: '#4f5c74', window: '#ffc070', trim: '#2f2a35', form: { wall: 'plank', roof: 'lowhip', extras: ['lamprail', 'chimney'] } },
    // The Late Round (js/areas_one_piece.js): lime-washed boat-builders' houses on short piles, portholes, striped sailcloth for a roof, a rope rail and pennants.
    saltbright:     { wall: ['#fdf4e2', '#f1e3c9'], beam: '#8a6848', roof: ['#f27a64', '#fff4e0', '#ffa694'], door: '#1f7f86', window: '#9fe2ee', trim: '#e2604e', form: { wall: 'limewash', roof: 'canvas', extras: ['gallery', 'pennants'] } },
    saltbrightTeal: { wall: ['#f6f4e6', '#e5e4d0'], beam: '#7c6450', roof: ['#2fa3a8', '#f4fbf2', '#66c8c6'], door: '#d9583f', window: '#ffe7a6', trim: '#22858c', form: { wall: 'limewash', roof: 'canvas', extras: ['gallery', 'pennants'] } },
    saltbrightYolk: { wall: ['#fff6e6', '#f3e4c4'], beam: '#86603f', roof: ['#f2b53c', '#fff6dc', '#ffd273'], door: '#3b5f9c', window: '#a9e4ec', trim: '#d08f22', form: { wall: 'limewash', roof: 'canvas', extras: ['gallery', 'pennants'] } },
    /* Sunscar's clay houses, built in full like Willowmere's. `adobe` gives them thick plain walls, an arched and tiled doorway and a flat roof
     *  people live on: roof: 'dome' | 'shade' (a cloth on poles), wind: the inn's wind tower, tower: the Arcana's round one, tiles: the painted band.
     *  `form` is how the 2D view draws them. */
    sunInn:    { wall: ['#f0dfc0', '#e0cca6'], beam: '#7d5433', roof: ['#3f9aa0', '#338388', '#5fb8ba'], door: '#2f6f78', window: '#ffe1a0', trim: '#7d5433', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#2f8f98', roof: 'shade', cloth: ['#2f8f98', '#fbe8c4'], wind: true }, shutters: '#3f9aa0', porch: 'posts', flowers: true, lamps: true } },
    sunShop:   { wall: ['#e3ae6c', '#cf9654'], beam: '#6e4527', roof: ['#cf5238', '#a93f2b', '#e27a5c'], door: '#a5452f', window: '#ffe1a0', trim: '#6e4527', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#cf5238', roof: 'shade', cloth: ['#cf5238', '#fbe8c4'] }, shutters: '#a5452f', porch: 'none', awning: ['#cf5238', '#fbe8c4'], lamps: true } },
    sunArcana: { wall: ['#f3e9d6', '#dfd0b4'], beam: '#6b5540', roof: ['#3d56a8', '#31468c', '#6f86d0'], door: '#33458f', window: '#cfd4ff', trim: '#4a3c30', form: { wall: 'adobe', roof: 'dome', extras: ['awning'] }, cottage: { adobe: { tiles: '#3d56a8', roof: 'dome' }, shutters: '#3d56a8', porch: 'hood', tower: '#3d56a8', lamps: true } },
    sunDojo:   { wall: ['#d99a5c', '#c28247'], beam: '#5a3520', roof: ['#8f3a26', '#76301f', '#b25a40'], door: '#7a2f20', window: '#ffe1a0', trim: '#4e2f1c', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#8f3a26', roof: 'shade', cloth: ['#8f3a26', '#f2b63f'] }, shutters: null, porch: 'posts', banner: '#8f3a26', lamps: true } },
    sunGuild:  { wall: ['#e8c48c', '#d3aa6d'], beam: '#6e4a30', roof: ['#d79a35', '#b97f26', '#edbb62'], door: '#6e4a30', window: '#ffe1a0', trim: '#5c3d26', form: { wall: 'adobe', roof: 'dome', extras: ['awning'] }, cottage: { adobe: { tiles: '#2f8f98', roof: 'dome' }, shutters: '#2f7f86', porch: 'posts', banner: '#2f7f86', lamps: true } },
    sunYusra:  { wall: ['#f3e3c6', '#e2cda8'], beam: '#7d5433', roof: ['#d8588f', '#b94476', '#e98bb3'], door: '#2f8f98', window: '#ffe1a0', trim: '#7d5433', form: { wall: 'adobe', roof: 'dome', extras: [] }, cottage: { adobe: { tiles: '#d8588f', roof: 'dome' }, shutters: '#2f8f98', porch: 'hood', flowers: true } },
    sunBashir: { wall: ['#dda668', '#c78d50'], beam: '#6e4527', roof: ['#3d56a8', '#31468c', '#6f86d0'], door: '#d18a2c', window: '#ffe1a0', trim: '#5c3d26', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#3d56a8', roof: 'shade', cloth: ['#3d56a8', '#fbe8c4'] }, shutters: '#3d56a8', porch: 'hood', smoke: true } },

    /* Rimehold's lodges. `log`: round logs, a painted board under the eave (paint), slates (slate) under deep snow, icicles and
     *  crossed gable boards. hull: Per's house, a boat turned over. porch 'gable': a steep roof on two carved posts. */
    rimeInn:    { wall: ['#c08a50', '#a87440'], beam: '#5c3a22', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#33628f', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#33628f', slate: ['#5b6b7c', '#667789', '#50606f'] }, shutters: '#33628f', porch: 'gable', dormers: 2, smoke: true, flowers: true, lamps: true } },
    rimeShop:   { wall: ['#a8402f', '#933526'], beam: '#4a2118', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#2d5a49', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#f0e2c6', slate: ['#4f5a68', '#5a6675', '#454f5c'] }, shutters: '#f0e2c6', porch: 'none', awning: ['#2d5a49', '#f7ecd6'], smoke: true, lamps: true } },
    rimeArcana: { wall: ['#5b7da0', '#4d6d8f'], beam: '#2f435c', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#5a3f8f', window: '#dcd2ff', trim: '#efe6ff', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#6b54a0', slate: ['#544a78', '#5f5586', '#4a416b'] }, shutters: '#6b54a0', porch: 'hood', tower: '#6b54a0', lamps: true } },
    rimeDojo:   { wall: ['#6b4a35', '#5c3e2b'], beam: '#33221a', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#a8402f', window: '#ffe0a0', trim: '#f2cf6e', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#a8402f', slate: ['#3f4753', '#4a5360', '#363e49'] }, shutters: null, porch: 'gable', banner: '#a8402f', smoke: true, lamps: true } },
    rimeGuild:  { wall: ['#4d7a63', '#416a55'], beam: '#294438', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#b5762c', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#e0a93c', slate: ['#5b6b7c', '#667789', '#50606f'] }, shutters: '#e0a93c', porch: 'gable', banner: '#2f6350', smoke: true, lamps: true } },
    rimeOda:    { wall: ['#d8a24a', '#c48f3c'], beam: '#6d4520', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#b8402f', window: '#ffe0a0', trim: '#fbf2de', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#b8402f', slate: ['#5b6b7c', '#667789', '#50606f'] }, shutters: '#b8402f', porch: 'hood', flowers: true, smoke: true } },
    rimePer:    { wall: ['#a67a50', '#926a44'], beam: '#4a3020', roof: ['#33628f', '#2a5278', '#ffffff'], door: '#e9b03c', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#e9b03c', slate: ['#33628f', '#2a5278', '#3b6f9f'], hull: true }, shutters: '#33628f', porch: 'none', smoke: false } },

    // Town architecture: each main town past Willowmere builds its own way (js/town_layouts.js names the theme per building).
    townAdobe:       { wall: ['#dba568', '#c99355'], beam: '#8d5a30', roof: ['#d08a4a', '#bd7a3e', '#e2a162'], door: '#3f6f78', window: '#ffcf7a', trim: '#9a5f33', form: { wall: 'adobe', roof: 'dome', extras: ['awning'] } },
    townAdobeWhite:  { wall: ['#f0dfc0', '#e0cca6'], beam: '#9b6a3c', roof: ['#3f9aa0', '#338388', '#5fb8ba'], door: '#2f6f78', window: '#ffcf7a', trim: '#b98450', form: { wall: 'adobe', roof: 'dome', extras: ['awning'] } },
    // Neon Harbor: cottage.neon is its house style (light/second tube colours, wall skin, the sign's mark, what stands on the flat roof)
    harborInn:     { wall: ['#6b5a86', '#5d4d76'], beam: '#33294a', roof: ['#4a4166', '#3f3759', '#564c76'], door: '#c8405f', window: '#ffd98a', trim: '#ff5fa8', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#ff5fa8', second: '#ffc35a', skin: 'tile', mark: 'moon', roof: 'tank', balcony: true, lanterns: true }, porch: 'canopy' } },
    harborShop:    { wall: ['#9a6250', '#885444'], beam: '#46302c', roof: ['#4c5470', '#424a64', '#586180'], door: '#2f7f92', window: '#ffe0a0', trim: '#5feaff', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#5feaff', second: '#7dffb8', skin: 'brick', mark: 'cup', roof: 'coolers' }, porch: 'canopy', awning: ['#2f9aa6', '#eef2fa'] } },
    harborArcana:  { wall: ['#33648a', '#2b5677'], beam: '#1b3a54', roof: ['#2c4a68', '#264059', '#365878'], door: '#5a3f9f', window: '#b9f4ff', trim: '#b48aff', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#b48aff', second: '#5feaff', skin: 'glass', mark: 'star', roof: 'mast' }, porch: 'canopy' } },
    harborClub:    { wall: ['#3f3766', '#363058'], beam: '#221d3e', roof: ['#322c54', '#2a2548', '#3b3463'], door: '#ff4f9a', window: '#ff9ad0', trim: '#ff4f9a', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#ff4f9a', second: '#5feaff', skin: 'panel', mark: 'bars', roof: 'bars', equal: true }, porch: 'canopy' } },
    harborDojo:    { wall: ['#a86a58', '#955c4b'], beam: '#4a322d', roof: ['#4c5470', '#424a64', '#586180'], door: '#b8402f', window: '#ffe0a0', trim: '#ff6a5a', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#ff6a5a', second: '#ffc35a', skin: 'brick', mark: 'fist', roof: 'yard', lanterns: true }, porch: 'canopy' } },
    harborGuild:   { wall: ['#5a6c94', '#4e5f85'], beam: '#2c3853', roof: ['#3e4a6a', '#35405d', '#4a5779'], door: '#f0b93e', window: '#ffe0a0', trim: '#ffc35a', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#ffc35a', second: '#5feaff', skin: 'panel', mark: 'anchor', roof: 'mast', balcony: true }, porch: 'canopy' } },
    harborSook:    { wall: ['#94745e', '#836552'], beam: '#46352c', roof: ['#565e78', '#4b536c', '#626b88'], door: '#4d7a63', window: '#ffd98a', trim: '#7dffb8', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#7dffb8', second: '#ffc35a', skin: 'brick', mark: 'wave', roof: 'aerials' }, porch: 'canopy' } },
    harborImani:   { wall: ['#2f9aa6', '#28858f'], beam: '#1c5a63', roof: ['#c8405f', '#ae3551', '#d85a76'], door: '#f0b93e', window: '#ffe0a0', trim: '#eef2fa', form: { wall: 'concrete', roof: 'flat', extras: ['neon', 'tank'] }, cottage: { neon: { light: '#7dffb8', second: '#ff8a5a', skin: 'crate', mark: 'fish', roof: 'finds' }, porch: 'canopy' } },
    gloamInn:     { wall: ['#a79fbe', '#958dad'], beam: '#4a4260', roof: ['#7b5fb0', '#6a509c', '#8d72c0'], door: '#8f3f5a', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#d6cfe4', crest: true, gables: true }, dormers: 2, porch: 'hood', smoke: true, flowers: true, lamps: true } },
    gloamShop:    { wall: ['#b0a9b4', '#9d95a3'], beam: '#4a4260', roof: ['#5c9478', '#4e8269', '#6ca688'], door: '#5c3b7c', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#ddd6dc' }, awning: ['#efe6d2', '#7a4f9c'], smoke: true, lamps: true, dormers: 1 } },
    gloamArcana:  { wall: ['#a79fbe', '#958dad'], beam: '#4a4260', roof: ['#7b5fb0', '#6a509c', '#8d72c0'], door: '#33507c', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#d6cfe4', crest: true }, tower: '#6b4f9a', porch: 'hood', lamps: true } },
    gloamDojo:    { wall: ['#9ba8a2', '#89978f'], beam: '#4a4260', roof: ['#5a6f9c', '#4d6089', '#6b81ad'], door: '#7a3a34', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#d3dcd6' }, banner: '#7a4f9c', porch: 'hood', lamps: true } },
    gloamGuild:   { wall: ['#b0a9b4', '#9d95a3'], beam: '#4a4260', roof: ['#a5546c', '#91465d', '#b8677f'], door: '#2f5a52', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#ddd6dc', crest: true, gables: true }, porch: 'hood', smoke: true, lamps: true, dormers: 2 } },
    gloamTully:   { wall: ['#9ba8a2', '#89978f'], beam: '#4a4260', roof: ['#a5546c', '#91465d', '#b8677f'], door: '#a8683a', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#d3dcd6' }, porch: 'hood', smoke: true, flowers: true, lamps: true } },
    gloamPell:    { wall: ['#a79fbe', '#958dad'], beam: '#4a4260', roof: ['#5a6f9c', '#4d6089', '#6b81ad'], door: '#4e7a62', window: '#ffc870', trim: '#3a3350', form: { wall: 'stone', roof: 'pitched', extras: ['chimney', 'lanterns'] }, cottage: { gothic: { arch: '#d6cfe4', pumpkins: true }, porch: 'hood', smoke: true, lamps: true } },
    starInn:     { wall: ['#d2cede', '#c1bcd2'], beam: '#8f89b8', roof: ['#4f6fd6', '#4260c2', '#6484e4'], door: '#7a4a8f', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: { stars: true }, dormers: 2, porch: 'temple', flowers: true, lamps: true } },
    starShop:    { wall: ['#d2cede', '#c1bcd2'], beam: '#8f89b8', roof: ['#4699ac', '#3c8799', '#58aabd'], door: '#3b4a9a', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: {}, awning: ['#fbf3df', '#4f6fd6'], lamps: true, dormers: 1, flowers: true } },
    starArcana:  { wall: ['#d8d4e4', '#c7c2d8'], beam: '#8f89b8', roof: ['#3f5cc4', '#354fb0', '#5270d6'], door: '#4a3f9a', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: { stars: true, dome: 1.35, telescope: true }, porch: 'temple', lamps: true } },
    starDojo:    { wall: ['#d2cede', '#c1bcd2'], beam: '#8f89b8', roof: ['#8168cc', '#7058b8', '#947cdc'], door: '#33557f', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: {}, banner: '#4f6fd6', porch: 'temple', lamps: true } },
    starGuild:   { wall: ['#d8d4e4', '#c7c2d8'], beam: '#8f89b8', roof: ['#4f6fd6', '#4260c2', '#6484e4'], door: '#2f6a6a', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: { stars: true, dome: 0.8 }, porch: 'temple', lamps: true } },
    starAnsel:   { wall: ['#d2cede', '#c1bcd2'], beam: '#8f89b8', roof: ['#4699ac', '#3c8799', '#58aabd'], door: '#7a4a5f', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: {}, dormers: 1, flowers: true, lamps: true } },
    starCass:    { wall: ['#d2cede', '#c1bcd2'], beam: '#8f89b8', roof: ['#8168cc', '#7058b8', '#947cdc'], door: '#3f6a9a', window: '#ffe9a8', trim: '#5a5488', form: { wall: 'stone', roof: 'pitched', extras: ['crystal'] }, cottage: { marble: { stars: true }, dormers: 2, flowers: true, lamps: true } },
    // The five villages: the towns' ways of building in their own colours
    copperShop: { wall: ['#e6b57c', '#d39f64'], beam: '#6e4527', roof: ['#5fae98', '#4d9a85', '#7cc4b0'], door: '#a5532f', window: '#ffe1a0', trim: '#6e4527', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#5fae98', roof: 'shade', cloth: ['#d27d45', '#fbe8c4'] }, shutters: '#a5532f', porch: 'none', awning: ['#5fae98', '#fbe8c4'], lamps: true } },
    copperMina: { wall: ['#f1dfbf', '#e0cba5'], beam: '#7d5433', roof: ['#d27d45', '#b8632f', '#e69a68'], door: '#3f8f7c', window: '#ffe1a0', trim: '#7d5433', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#d27d45', roof: 'dome' }, shutters: '#3f8f7c', porch: 'hood', flowers: true } },
    copperOlan: { wall: ['#d99f63', '#c4894e'], beam: '#6e4527', roof: ['#e0b24a', '#c69a36', '#ecc76e'], door: '#7a3f27', window: '#ffe1a0', trim: '#5c3d26', form: { wall: 'adobe', roof: 'flat', extras: ['awning'] }, cottage: { adobe: { tiles: '#c69a36', roof: 'shade', cloth: ['#e0b24a', '#fbe8c4'], wind: true }, shutters: '#7a3f27', porch: 'hood', smoke: true } },
    pineShop: { wall: ['#8d5a37', '#7a4c2d'], beam: '#40281a', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#2f6f5a', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#2f6f5a', slate: ['#4f5a68', '#5a6675', '#454f5c'] }, shutters: '#2f6f5a', porch: 'none', awning: ['#b8402f', '#f7ecd6'], smoke: true, lamps: true } },
    pineEdda: { wall: ['#b8503f', '#a34435'], beam: '#4a2118', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#33628f', window: '#ffe0a0', trim: '#fbf2de', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#f0e2c6', slate: ['#5b6b7c', '#667789', '#50606f'] }, shutters: '#f0e2c6', porch: 'hood', dormers: 1, flowers: true, smoke: true } },
    pineIvar: { wall: ['#b88a55', '#a47845'], beam: '#4a3020', roof: ['#f3f9ff', '#dcebf8', '#ffffff'], door: '#b8402f', window: '#ffe0a0', trim: '#f7ecd6', form: { wall: 'log', roof: 'pitched', extras: ['chimney'] }, cottage: { log: { paint: '#33628f', slate: ['#5b6b7c', '#667789', '#50606f'] }, shutters: '#33628f', porch: 'gable', smoke: true, lamps: true } },
    bendShop: { wall: ['#f0e0c0', '#dfcba5'], beam: '#6d4a2e', roof: ['#4f7f8f', '#41707f', '#6696a5'], door: '#a5452f', window: '#b6e4f0', trim: '#4b3524', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: '#a5452f', porch: 'none', awning: ['#8a4fd0', '#fff1d6'], dormers: 2, smoke: true, lamps: true } },
    bendAnya: { wall: ['#ecd4b0', '#dcc19a'], beam: '#6d4a2e', roof: ['#c9693f', '#b05730', '#d98259'], door: '#33628f', window: '#a9dcf2', trim: '#4a3220', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: '#33628f', porch: 'hood', smoke: true, flowers: true } },
    bendLio: { wall: ['#dfe2d4', '#cbcfbf'], beam: '#53412f', roof: ['#7a8f4b', '#667a3c', '#90a65e'], door: '#d2862f', window: '#a9dcf2', trim: '#3a2c20', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: '#6d8a42', porch: 'posts', dormers: 1, smoke: true, flowers: true, lamps: true } },
    lampShop: { wall: ['#efdcb8', '#dfc89e'], beam: '#5c3d26', roof: ['#a5613f', '#8f5033', '#b97955'], door: '#2f7f86', window: '#ffd98a', trim: '#4a3020', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: '#2f7f86', porch: 'none', awning: ['#e0a93c', '#fff1d6'], dormers: 2, smoke: true, lamps: true } },
    lampAri: { wall: ['#ead0b4', '#d8ba9a'], beam: '#5c3d26', roof: ['#c4a050', '#ae8b3f', '#d6b56c'], door: '#8f3f5a', window: '#ffd98a', trim: '#4a3020', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { thatch: true, shutters: '#8f3f5a', porch: 'hood', smoke: true, flowers: true, lamps: true } },
    lampBess: { wall: ['#e4dcc8', '#d0c6ae'], beam: '#5c3d26', roof: ['#b89346', '#a28038', '#cba85e'], door: '#3f7a4d', window: '#ffd98a', trim: '#4a3020', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { thatch: true, shutters: '#3f7a4d', porch: 'hood', smoke: true, lamps: true } },
    skyShop: { wall: ['#e4dfd2', '#d0cabb'], beam: '#4b2d22', roof: ['#3f6f80', '#335f6f', '#558696'], door: '#a8402f', window: '#ffe2a6', trim: '#33221b', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: null, porch: 'posts', postColor: '#a8402f', eaves: 0.55, banner: '#a8402f', lamps: true } },
    skyJin: { wall: ['#d9d6cc', '#c5c1b5'], beam: '#4b2d22', roof: ['#8a5a45', '#754a38', '#a0705a'], door: '#35616f', window: '#ffe2a6', trim: '#33221b', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: null, porch: 'posts', postColor: '#35616f', eaves: 0.5, lamps: true } },
    skyMara: { wall: ['#ebe3d0', '#d8cfb9'], beam: '#4b2d22', roof: ['#4f8a7e', '#41776c', '#68a094'], door: '#c69a36', window: '#ffe2a6', trim: '#33221b', form: { wall: 'plaster', roof: 'pitched', extras: ['chimney'] }, cottage: { shutters: null, porch: 'posts', postColor: '#a8402f', eaves: 0.5, flowers: true, smoke: true, lamps: true } },
    townSanctum:     { wall: ['#f0f0fc', '#dcddf2'], beam: '#9d95cf', roof: ['#4a5fc9', '#3a4db0', '#6a7fe0'], door: '#3a2f6b', window: '#ffe9a8', trim: '#c7a955', form: { wall: 'stone', roof: 'eaves', extras: ['crystal'] } },
  };

  // ==========================================================================
  //  Overworld — stitched from the Discord adventure-mode maps (js/adventure_maps.js)
  // ==========================================================================
  const REGION_IDS = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift'];
  const BIOME_LIST = ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift', 'cave', 'meadow', 'coast', 'highlands', 'grove', 'marsh', 'volcanic', 'crypt', 'ruins'];
  const BI = Object.fromEntries(BIOME_LIST.map((b, i) => [b, i]));
  const BIOME_DIFFICULTY = {
    meadow: { name: 'Meadow', minLevel: 1 },
    coast: { name: 'Coast', minLevel: 7 },
    highlands: { name: 'Highlands', minLevel: 12 },
    grove: { name: 'Ancient Grove', minLevel: 4 },
    marsh: { name: 'Tidal Marsh', minLevel: 10 },
    volcanic: { name: 'Volcanic Crown', minLevel: 16 },
    crypt: { name: 'Cryptlands', minLevel: 23 },
    ruins: { name: 'Ancient Ruins', minLevel: 18 },
  };
  // Area placement on the world grid (col,row), story region, base biome.
  const AREAS = {
    boss_room_1:     { col: 2, row: 0, region: 5, biome: 'rift' },
    ancient_ruins:   { col: 1, row: 1, region: 1, biome: 'ember' },
    city:            { col: 2, row: 1, region: 3, biome: 'storm' },
    north_pole:      { col: 3, row: 1, region: 2, biome: 'frost' },
    oasis:           { col: 0, row: 2, region: 1, biome: 'ember' },
    scorched_lands:  { col: 1, row: 2, region: 1, biome: 'ember' },
    pocket_dimension:{ col: 2, row: 2, region: 0, biome: 'outskirts' },
    frosty_peaks:    { col: 3, row: 2, region: 2, biome: 'frost' },
    winter_forest:   { col: 4, row: 2, region: 2, biome: 'frost' },
    deep_desert:     { col: 1, row: 3, region: 1, biome: 'ember' },
    damp_woodlands:  { col: 2, row: 3, region: 0, biome: 'outskirts' },
    frozen_lake:     { col: 3, row: 3, region: 2, biome: 'frost' },
    eerie_graveyard: { col: 2, row: 4, region: 4, biome: 'abyss' },
    cemetery_of_ash: { col: 2, row: 5, region: 4, biome: 'abyss' },
    copperleaf:      { col: 0, row: 0, region: 1, biome: 'ember' },
    aurora_flats:    { col: 4, row: 0, region: 2, biome: 'frost' },
    tideglass_isle:  { col: 0, row: 5, region: 1, biome: 'outskirts' },
    cinderfen:       { col: 4, row: 5, region: 4, biome: 'abyss' },
  };
  const FRONTIERS = {
    copperleaf: { name: 'Copperleaf Highlands', ground: '🟨', from: ['ancient_ruins', 2, 2], entry: [8, 8], grid: [
      '^^^^^^^^^^^', '^^..^......', '^.t...t....', '^..^.o.....', '...^^..t...', '..t...^....', '........t..', '.^...^.....', '...$...t...', '^^..t.....^', '^^^^^^^^^^^',
    ] },
    aurora_flats: { name: 'Aurora Flats', ground: '⬜', from: ['north_pole', 2, 8], entry: [8, 2], grid: [
      '^^^^~^^^^^^', '^...~~~...^', '^...~~~.*.^', '^.t..~....^', '^....=....^', '^....=..t.^', '^....~....^', '^.$.~~~...^', '^....~....^', '^..t......^', '^^^^^^^^^^^',
    ] },
    tideglass_isle: { name: 'Tideglass Isle', ground: '🟩', ferry: true, from: ['oasis', 5, 4], entry: [1, 5], grid: [
      '~~~~~~~~~~~', '~~~~===~~~~', '~~~.....~~~', '~~.t..t..~~', '~~.....$..~', '~..t......~', '~...^..t..~', '~~.....*..~', '~~~......~~', '~~~~...~~~~', '~~~~~~~~~~~',
    ] },
    cinderfen: { name: 'Cinderfen Marsh', ground: '🟫', from: ['cemetery_of_ash', 8, 9], entry: [3, 2], grid: [
      '~~~~^^^~~~~', '~~..t...~~~', '~..~~~....~', '~..~...t..~', '~..=..~~..~', '~..=.$~~..~', '~..~..=...~', '~.t~~~....~', '~.........~', '~~.t...*.~~', '~~~~~~~~~~~',
    ] },
  };
  // Connections from the Discord map graph (north/south/east/west exits). `lock` = region that must be cleared.
  const LINKS = [
    ['damp_woodlands', 'pocket_dimension', null], ['damp_woodlands', 'eerie_graveyard', 3], ['eerie_graveyard', 'cemetery_of_ash', null],
    ['pocket_dimension', 'scorched_lands', 0], ['scorched_lands', 'ancient_ruins', null], ['scorched_lands', 'deep_desert', null], ['scorched_lands', 'oasis', null],
    ['pocket_dimension', 'frosty_peaks', 1], ['frosty_peaks', 'north_pole', null], ['frosty_peaks', 'frozen_lake', null], ['frosty_peaks', 'winter_forest', null],
    ['pocket_dimension', 'city', 2], ['city', 'boss_room_1', 4],
  ];
  // Story battles (area, row, col in the 11x11 grid) and town gates, 5 stages per region.
  const STAGE_AT = [
    [['damp_woodlands', 7, 5], ['damp_woodlands', 4, 6], ['damp_woodlands', 2, 1], ['pocket_dimension', 8, 5], ['pocket_dimension', 3, 5]],
    [['scorched_lands', 4, 3], ['deep_desert', 2, 3], ['deep_desert', 8, 5], ['ancient_ruins', 4, 5], ['oasis', 6, 2]],
    [['frosty_peaks', 2, 3], ['frozen_lake', 4, 4], ['winter_forest', 6, 7], ['north_pole', 6, 7], ['frosty_peaks', 8, 4]],
    [['city', 9, 2], ['city', 5, 2], ['city', 7, 9], ['city', 1, 8], ['city', 5, 6]],
    [['eerie_graveyard', 3, 4], ['eerie_graveyard', 8, 5], ['cemetery_of_ash', 3, 5], ['cemetery_of_ash', 6, 6], ['cemetery_of_ash', 9, 8]],
    [['boss_room_1', 8, 1], ['boss_room_1', 8, 9], ['boss_room_1', 2, 1], ['boss_room_1', 2, 9], ['boss_room_1', 3, 5]],
  ];
  const TOWN_AT = [['damp_woodlands', 9, 7], ['oasis', 8, 5], ['north_pole', 4, 3], ['city', 2, 2], ['eerie_graveyard', 5, 3], ['boss_room_1', 9, 3]];
  // Caves behind 🚪 doors: [area with the door, cave map id, required key or null]
  const CAVE_DOORS = { damp_woodlands: ['large_tunnel', null], frosty_peaks: ['mountain_mines', null], scorched_lands: ['desert_dunes', 'vault'] };
  const CAVES = {
    large_tunnel:   { name: 'Large Tunnel', look: 'tunnel', region: 0, boost: 2, up: 'crystal_caverns' },
    crystal_caverns:{ name: 'Crystal Caverns', region: 0, boost: 6, down: 'large_tunnel' },
    mountain_mines: { name: 'Mountain Mines', region: 2, boost: 2 },
    desert_dunes:   { name: 'Desert Vault', look: 'vault', region: 1, boost: 3 },
    volcano_cave:   { name: 'Heart of the Volcano', look: 'volcano', region: 1, boost: 11, biome: 'volcanic' },
    crypt_cave:     { name: 'Sunken Crypt', look: 'crypt', region: 4, boost: 6, biome: 'crypt' },
    ...root.AVWorldCaves?.CAVES,   // the mines with their own plans (js/world_caves.js)
  };
  const EXTRA_KEYS = [['ancient_ruins', 4, 9, 'vault']]; // where keys are hidden

  const LANDMARK = {
    outskirts: ['lm_camp', 'lm_house', 'lm_well', 'lm_gate', 'lm_castle'],
    ember: ['lm_camp', 'lm_cave', 'lm_pyramid', 'lm_tower', 'lm_keep'],
    frost: ['lm_igloo', 'lm_cave', 'lm_house', 'lm_lighthouse', 'lm_castle'],
    storm: ['lm_house', 'lm_lighthouse', 'lm_tower', 'lm_gate', 'lm_keep'],
    abyss: ['lm_gate', 'lm_haunted', 'lm_obelisk', 'lm_haunted', 'lm_keep'],
    rift: ['lm_obelisk', 'lm_tower', 'lm_portal', 'lm_obelisk', 'lm_portal'],
  };
  const TOWN_LM = { outskirts: ['lm_house', 'lm_castle'], ember: ['lm_pyramid', 'lm_cave'], frost: ['lm_igloo', 'lm_house'], storm: ['lm_lighthouse', 'lm_tower'], abyss: ['lm_haunted', 'lm_keep'], rift: ['lm_tower', 'lm_obelisk'] };
  const OW_DECO = {
    outskirts: { trees: ['map_outskirts_a', 'map_outskirts_e'], small: [['map_outskirts_b', 1, 1], ['map_outskirts_c', 1, 1], ['map_outskirts_d', 1, 0], ['t_fern', 1, 0], ['t_stump', 1, 1], ['t_mushroom', 1, 0], ['t_log', 1, 1]] },
    ember: { trees: ['map_ember_a', 'map_ember_b'], small: [['map_ember_c', 1, 1], ['map_ember_d', 1, 0], ['map_ember_e', 1, 1], ['t_reed', 1, 0]] },
    frost: { trees: ['map_frost_a', 'map_frost_a'], small: [['map_frost_b', 1, 1], ['map_frost_c', 1, 1], ['map_frost_d', 1, 1], ['map_frost_e', 1, 0]] },
    storm: { trees: ['map_storm_a', 'map_storm_c'], small: [['map_storm_b', 1, 1], ['map_storm_d', 1, 0], ['map_storm_e', 1, 1], ['t_mailbox', 1, 1]] },
    abyss: { trees: ['map_abyss_b', 'map_abyss_e'], small: [['map_abyss_a', 1, 1], ['map_abyss_c', 1, 0], ['map_abyss_d', 1, 0], ['t_mushroom', 1, 0]] },
    rift: { trees: ['map_rift_a', 'map_rift_c'], small: [['map_rift_b', 1, 1], ['map_rift_d', 1, 0], ['map_rift_e', 1, 1]] },
    cave: { trees: ['o_boulder', 'o_rubble'], small: [['o_rubble', 1, 1], ['t_mushroom', 1, 0], ['o_bone', 1, 0]] },
  };
  const LIGHT_KEYS = { map_ember_e: '#ff8a3a', map_storm_a: '#ffe08a', map_storm_d: '#3be8ff', map_abyss_e: '#ffb347', map_rift_c: '#c9b6ff', map_rift_b: '#9fd0ff', map_frost_c: '#bfe8ff', t_lamp: '#ffe08a', t_torch: '#ff9a3a', t_lantern: '#ff7a5a', f_candle: '#ffcf6a', f_fireplace: '#ff8a3a', f_lamp: '#ffe9a8', f_forge: '#ff6a2a', lm_campfire: '#ff8a3a', lm_portal: '#c77dff', lm_lighthouse: '#fff2a8', o_sconce: '#ffb04a', o_crystal: '#9fe8ff', o_diamond: '#e0f4ff', o_xp: '#ffd36b', o_heart: '#ff7aa8', o_pumpkin: '#ff9a3a', tp_starlamp: '#c9a45a', tp_noodle: '#ff7ab0', tp_stall_grave: '#ffb347', tp_buoy: '#ffe08a' };

  // ---- emoji legend (from rpg_class.py) ----
  const GROUND_EMOJI = { '🟩': 'outskirts', '🟨': 'ember', '⬜': 'frost', '🟪': 'rift', '◼️': 'storm', '🟫': null };
  const SHOPS = { '🏪': ['general', 'sign_item', 'General Store'], '🏯': ['outfitter', 'fx_SWORD', 'Outfitter'], '🏥': ['healer', 'o_heart', 'Clinic'] };
  const SECRET = { '🧙': ['wizard', 'npc_wizard', 'Hermit Wizard', 'f_cauldron'], '🕴️': ['black', 'npc_dealer', 'Black Market Dealer', 'f_crate'] };
  const WILD = { '🦌': 'w_deer', '🐇': 'w_rabbit', '🦊': 'w_fox', '🦇': 'w_bat', '🐍': 'w_snake', '🦂': 'w_scorpion' };
  const LOOT = { '🎁': ['o_chest', 'chest'], '🎒': ['o_backpack', 'pack'], '💰': ['o_sack', 'sack'], '👛': ['o_purse', 'purse'], '🪙': ['o_coins', 'coins'], '💀': ['ui_skull', 'body'], '🦴': ['o_bone', 'bones'], '☠️': ['o_skeleton', 'skeleton'], '🎃': ['o_pumpkin', 'pumpkin'], '🆙': ['o_xp', 'xp'], '💗': ['o_heart', 'heart'] };
  const PASSABLE_EMOJI = new Set(['🟩', '🟫', '🟨', '⬜', '🟪', '◼️', '🌉']);
  const SPECIAL_EMOJI = new Set(['🚪', '🏪', '🧙', '🕴️', '🏯', '🏥', '🆚', '⚔️', '👹', '🎁', '🎒', '💎', '🪨', '🧱', '🕵️‍♂️', '💈', '🆙', '💗', '🏠']);
  const emojiCost = e => (PASSABLE_EMOJI.has(e) ? 0 : SPECIAL_EMOJI.has(e) ? Infinity : (e === '🟦' || e === '🌊') ? 1 : 2);

  function gridOf(areaKey) {
    const AM = root.AVAdventureMaps;
    const frontier = FRONTIERS[areaKey];
    if (frontier) {
      const legend = { '.': frontier.ground, '^': '🏔️', '~': '🟦', '=': '🌉', t: '🌲', o: '🪨', '*': '💎', '$': '🎁' };
      return { name: frontier.name, grid: frontier.grid.map(row => Array.from(row, c => legend[c])) };
    }
    if (areaKey === 'city') {
      const h = new Date().getHours();
      const variant = h >= 5 && h < 12 ? 'concrete_jungle_am' : h >= 12 && h < 19 ? 'concrete_jungle' : 'concrete_jungle_pm';
      return { ...AM[variant], key: variant, cityTime: variant === 'concrete_jungle_am' ? 'am' : variant === 'concrete_jungle' ? 'pm' : 'night', grid: AM[variant].grid.map(r => r.slice()) };
    }
    return { ...AM[areaKey], key: areaKey, grid: AM[areaKey].grid.map(r => r.slice()) };
  }
  function standingOn(grid) {
    const c = {}; for (const r of grid) for (const e of r) if (GROUND_EMOJI[e] !== undefined) c[e] = (c[e] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }
  /** Open a passage between two linked areas at emoji resolution (cheapest column/row), as in the Discord exits. */
  function carveLink(A, B, dir) {
    let best = null;
    for (let i = 1; i < 10; i++) {
      const pathA = [], pathB = []; let cost = 0;
      for (let k = 0; k < 11; k++) { const [r, c] = dir === 'v' ? [10 - k, i] : [i, 10 - k]; const ec = emojiCost(A.grid[r][c]); if (ec === 0) break; cost += ec; pathA.push([r, c]); }
      for (let k = 0; k < 11; k++) { const [r, c] = dir === 'v' ? [k, i] : [i, k]; const ec = emojiCost(B.grid[r][c]); if (ec === 0) break; cost += ec; pathB.push([r, c]); }
      cost += Math.abs(i - 5) * 0.15;
      if (!best || cost < best.cost) best = { i, cost, pathA, pathB };
    }
    const fill = (G, cells) => { const so = standingOn(G.grid); for (const [r, c] of cells) G.grid[r][c] = (G.grid[r][c] === '🟦' || G.grid[r][c] === '🌊') ? '🌉' : so; };
    fill(A, best.pathA); fill(B, best.pathB);
    return best.i;
  }

  // ---- terrain categories ----
  const CAT = { OCEAN: 0, GROUND: 1, ROAD: 2, PLAZA: 3, WATER: 4, BRIDGE: 5, CLIFF: 6, MOUNTAIN: 7, FOREST: 8, GRAVE: 9, CITY: 10, HOUSE: 11, RUIN: 12, TEMPLE: 13, CACTUS: 14, DOOR: 15, SHOP: 16 };
  const STRUCT = new Set([CAT.CITY, CAT.HOUSE, CAT.RUIN, CAT.DOOR, CAT.BRIDGE, CAT.SHOP]);
  function catOf(e, info) {
    if (e == null) return CAT.OCEAN;
    switch (e) {
      case '🟩': case '🟨': case '⬜': return CAT.GROUND;
      case '🟫': return info.dirtIsRoad ? CAT.ROAD : CAT.GROUND;
      case '◼️': return CAT.ROAD;
      case '🟪': return CAT.PLAZA;
      case '🟦': case '🌊': return CAT.WATER;
      case '🌉': return CAT.BRIDGE;
      case '⬛': case '🌀': return CAT.CLIFF;
      case '🏔️': return CAT.MOUNTAIN;
      case '🌳': case '🌲': case '🎄': return CAT.FOREST;
      case '🪦': return CAT.GRAVE;
      case '🏢': case '🌆': case '🌃': return info.ak === 'boss_room_1' ? CAT.MOUNTAIN : CAT.CITY;
      case '🏠': return CAT.HOUSE;
      case '🏚️': return CAT.RUIN;
      case '🏛️': return CAT.TEMPLE;
      case '🌵': return CAT.CACTUS;
      case '🚪': return CAT.DOOR;
      case '🏪': case '🏯': case '🏥': return CAT.SHOP;
      default: return catOf(info.so, info);
    }
  }
  const TREE_FOR = (biome, e, r) => {
    if (e === '🎄' || biome === 'frost') return 'map_frost_a';
    if (biome === 'abyss') return r < 0.5 ? 'map_abyss_b' : 'map_abyss_e';
    if (e === '🌲') return r < 0.8 ? 'map_outskirts_e' : 'map_outskirts_a';
    return r < 0.75 ? 'map_outskirts_a' : 'map_outskirts_e';
  };
  const BUSH_FOR = { outskirts: 'map_outskirts_b', ember: 'map_outskirts_b', frost: 'map_frost_b', storm: 'map_outskirts_b', abyss: 'map_abyss_c', rift: 'map_rift_b', cave: 'o_rubble' };
  const FLORA = { outskirts: ['t_grass', 'map_outskirts_d', 't_fern', 't_mushroom'], ember: ['map_ember_d', 't_reed', 'map_ember_c'], frost: ['map_frost_e', 'map_frost_c'], storm: ['t_grass'], abyss: ['map_abyss_c', 'map_abyss_d', 't_mushroom'], rift: ['map_rift_d', 'map_rift_b'], cave: ['t_mushroom', 'o_bone', 'o_rubble'] };

  /**
   * Realise a grid of emoji cells as a full-size 2.5D map.
   * cellAt(cx, cy) -> { e, ak, region, base, so, dirtIsRoad, r, c } | null (ocean)
   */
  function realize(m, CW, CH, cellAt, rnd, opts = {}) {
    const W = m.w, H = m.h, cave = !!opts.cave;
    const nWx = noise2(101 + (opts.seed || 0), 6), nWy = noise2(202 + (opts.seed || 0), 6), nFx = noise2(303, 2.5), nFy = noise2(404, 2.5);
    const nGrass = noise2(505, 3.5), nHill = noise2(606, 9), nTree = noise2(707, 2);
    const A = cave ? 1.6 : 2.2;
    m.tileArea = new Uint8Array(W * H).fill(255);
    m.bmask = new Uint8Array(W * H);
    const cat = new Uint8Array(W * H), tcell = new Int32Array(W * H).fill(-1);
    const cellIdx = (cx, cy) => cy * CW + cx;
    const infoCache = new Map();
    const info = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= CW || cy >= CH) return null; const k = cellIdx(cx, cy); if (!infoCache.has(k)) infoCache.set(k, cellAt(cx, cy)); return infoCache.get(k); };
    const biomeOf = inf => (cave ? 'cave' : inf ? (GROUND_EMOJI[inf.e] || GROUND_EMOJI[inf.so] || inf.base) : 'outskirts');
    // 1. classify every tile through a warped lookup (organic edges), structures stay crisp
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const ux = Math.floor(x / S), uy = Math.floor(y / S);
      const U = info(ux, uy);
      const wx = x + (nWx(x, y) - 0.5) * 2 * A + (nFx(x, y) - 0.5) * A * 0.6;
      const wy = y + (nWy(x, y) - 0.5) * 2 * A + (nFy(x, y) - 0.5) * A * 0.6;
      const vx = Math.floor(wx / S), vy = Math.floor(wy / S);
      const V = info(vx, vy) || (U && opts.clampWarp ? U : null);
      const cu = U ? catOf(U.e, U) : CAT.OCEAN, cv = V ? catOf(V.e, V) : CAT.OCEAN;
      let c = cv, src = V, srcIdx = V ? cellIdx(vx, vy) : -1;
      if (STRUCT.has(cu)) { c = cu; src = U; srcIdx = cellIdx(ux, uy); if (cu === CAT.BRIDGE) c = cv === CAT.WATER || cv === CAT.OCEAN ? CAT.BRIDGE : CAT.ROAD; }
      else if (STRUCT.has(cv) || (U && V && U.ak !== V.ak)) { c = cu; src = U; srcIdx = cellIdx(ux, uy); }
      cat[i] = c; tcell[i] = srcIdx;
      if (U) { m.tileArea[i] = U.areaId != null ? U.areaId : 0; m.tileRegion[i] = U.region; }
      const b = c === CAT.WATER || c === CAT.OCEAN ? ((src && !cave && (biomeOf(src) !== 'ember' || src.ak === 'scorched_lands')) ? biomeOf(src) : cave ? 'cave' : 'outskirts') : biomeOf(src || U);
      m.tileBiome[i] = BI[b];
      m.variant[i] = Math.floor(rnd() * 4);
    }
    // 2. smooth tiny specks of water / forest
    for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, c = cat[i];
      if (STRUCT.has(c) || STRUCT.has(cat[i - 1]) || STRUCT.has(cat[i + 1]) || STRUCT.has(cat[i - W]) || STRUCT.has(cat[i + W])) continue;
      const same = (cat[i - 1] === c) + (cat[i + 1] === c) + (cat[i - W] === c) + (cat[i + W] === c);
      if (same <= 1 && (c === CAT.WATER || c === CAT.FOREST || c === CAT.CLIFF || c === CAT.MOUNTAIN)) cat[i] = cat[i - 1] !== c ? cat[i - 1] : cat[i + 1];
    }
    // 3. fill tiles + natural objects
    const O = o => { m.objs.push(o); return o; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, c = cat[i];
      const src = tcell[i] >= 0 ? info(tcell[i] % CW, Math.floor(tcell[i] / CW)) : null;
      const biome = BIOME_LIST[m.tileBiome[i]];
      let k = K.GROUND;
      switch (c) {
        case CAT.OCEAN: case CAT.WATER: k = K.WATER; break;
        case CAT.ROAD: k = K.ROAD; break;
        case CAT.PLAZA: case CAT.CITY: k = K.PLAZA; break;
        case CAT.BRIDGE: k = K.BRIDGE; break;
        case CAT.CLIFF: k = K.CLIFF; m.height[i] = 2; break;
        case CAT.MOUNTAIN: k = K.CLIFF; m.height[i] = nHill(x, y) > 0.55 ? 3 : 2; if (rnd() < 0.08) O({ x, y, key: biome === 'frost' ? 'map_frost_b' : biome === 'rift' ? 'map_rift_c' : 'o_boulder', scale: 1.5 + rnd() * 0.5, block: true, onCliff: true, light: biome === 'rift' ? LIGHT_KEYS.map_rift_c : null }); break;
        case CAT.TEMPLE: k = K.CLIFF; m.height[i] = 1; if (rnd() < 0.3) O({ x, y, key: rnd() < 0.6 ? 'o_pillar' : 'o_rubble', scale: 1.3, block: true, onCliff: true }); break;
        case CAT.FOREST: {
          k = K.FOREST;
          const r = nTree(x, y) + rnd() * 0.25;
          if (r > 0.42) O({ x, y, key: TREE_FOR(biome, src && src.e, rnd()), scale: 1.55 + rnd() * 0.55, block: true, tree: true, fruit: src && src.e === '🎄', sway: biome === 'outskirts' || biome === 'frost' });
          else if (rnd() < 0.6) O({ x, y, key: BUSH_FOR[biome] || 'map_outskirts_b', scale: 1, block: true });
          break;
        }
        case CAT.GRAVE: k = K.FOREST; if (rnd() < 0.45) O({ x, y, key: 'map_abyss_a', scale: 1, block: true }); else if (rnd() < 0.25) O({ x, y, key: 'map_abyss_b', scale: 1.5, block: true }); break;
        default: {
          // ground-ish (GROUND, CACTUS, HOUSE, RUIN, SHOP, DOOR base)
          const so = src ? catOf(src.so, src) : CAT.GROUND;
          k = so === CAT.ROAD && (c === CAT.HOUSE || c === CAT.SHOP) ? K.ROAD : so === CAT.PLAZA ? K.PLAZA : K.GROUND;
          if (c === CAT.ROAD) k = K.ROAD;
        }
      }
      if (k === K.GROUND && !cave && nGrass(x, y) > (biome === 'outskirts' ? 0.6 : 0.7) && c !== CAT.HOUSE && c !== CAT.SHOP && c !== CAT.RUIN) k = K.TALL;
      if (k === K.GROUND && !cave && nHill(x * 1.4, y * 1.4) > 0.72 && c === CAT.GROUND) m.height[i] = 1;
      m.tiles[i] = k;
    }
    // 4. cell-level structures and points of interest
    const bld = (b) => { m.buildings.push(b); for (let yy = b.y; yy < b.y + b.d; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) { m.bmask[yy * W + xx] = 1; } return b; };
    const clear = (x, y, r = 1) => { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) { if (!inb(m, xx, yy) || m.bmask[yy * W + xx]) continue; const t = get(m, xx, yy); if (BLOCKING.has(t)) set(m, xx, yy, t === K.WATER ? K.BRIDGE : K.GROUND); m.height[idx(m, xx, yy)] = Math.min(m.height[idx(m, xx, yy)], 1); } m.objs = m.objs.filter(o => !(Math.abs(o.x - x) <= r && Math.abs(o.y - y) <= r && !o.keep)); };
    m.clearAt = clear;
    const cityUsed = new Set();
    for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
      const inf = info(cx, cy); if (!inf) continue;
      const e = inf.e, c0 = catOf(e, inf);
      const x0 = cx * S, y0 = cy * S, mx = x0 + 2, my = y0 + 2;
      const biome = cave ? 'cave' : (GROUND_EMOJI[inf.so] || inf.base);
      const uid = (tag = '') => `${inf.ak}:${inf.r}:${inf.c}${tag}`;
      const theme = biome === 'frost' ? 'log' : biome === 'ember' ? 'sandstone' : biome === 'abyss' ? 'gothic' : biome === 'rift' ? 'marble' : biome === 'storm' ? (opts.cityTime === 'night' ? 'neon' : 'concrete') : 'timber';
      if (c0 === CAT.HOUSE || c0 === CAT.RUIN || c0 === CAT.SHOP) {
        const bx = x0 + (rnd() < 0.5 ? 0 : 1), house = c0 === CAT.HOUSE, shop = c0 === CAT.SHOP;
        const sh = shop ? SHOPS[e] : null;
        const b = bld({ type: shop ? 'shop' : house ? 'owhouse' : 'ruin', name: shop ? sh[2] : house ? 'House' : 'Ruined House', x: bx, y: y0, w: 4, d: 3, sign: shop ? sh[1] : null, theme: house || shop ? theme : 'gothic', wallH: shop ? 24 : 20, door: { x: bx + 2, y: y0 + 2 }, noDoor: c0 === CAT.RUIN });
        for (let xx = x0; xx < x0 + S; xx++) for (const yy of [y0 + 3, y0 + 4]) if (BLOCKING.has(get(m, xx, yy))) set(m, xx, yy, K.GROUND);
        if (!b.noDoor) {
          const kind = shop ? `s${sh[0]}` : `house${(inf.r + inf.c) % 2}`;
          m.warps[key(b.door.x, b.door.y)] = { to: `int:${inf.region}:${kind}:${b.door.x}:${b.door.y}`, x: 7, y: 10, dir: 'up' };
        } else { O({ x: x0 + 4, y: y0 + 4, key: 'o_rubble', scale: 1, block: true }); }
        continue;
      }
      if (c0 === CAT.DOOR) {
        for (let yy = y0; yy < y0 + S; yy++) for (let xx = x0; xx < x0 + S; xx++) { set(m, xx, yy, K.CLIFF); m.height[idx(m, xx, yy)] = 2; }
        const dx = mx, dy = y0 + S - 1;
        set(m, dx, dy, K.ROAD); m.height[idx(m, dx, dy)] = 0;
        if (inb(m, dx, dy + 1) && BLOCKING.has(get(m, dx, dy + 1))) set(m, dx, dy + 1, K.GROUND);
        const door = opts.doorTo;
        if (door) {
          if (door.lock) { set(m, dx, dy, K.GATE); m.triggers[key(dx, dy)] = { type: 'door', lock: door.lock, name: CAVES[door.cave].name }; }
          m.warps[key(dx, dy)] = { to: `cave:${door.cave}`, x: 27, y: 52, dir: 'up' };
          O({ x: dx, y: dy, key: 'cave_door', scale: 1, block: false, door: true, keep: true });
          m.caveDoors[door.cave] = { x: dx, y: dy };
        }
        continue;
      }
      if (c0 === CAT.CITY && !cityUsed.has(cellIdx(cx, cy))) {
        // merge with the city cell to the right sometimes for wide towers
        const isCity = (a, b) => { const q = info(a, b); return q && catOf(q.e, q) === CAT.CITY && q.ak === inf.ak; };
        let span = 1; if (isCity(cx + 1, cy) && !cityUsed.has(cellIdx(cx + 1, cy)) && rnd() < 0.5) span = 2;
        for (let s2 = 0; s2 < span; s2++) cityUsed.add(cellIdx(cx + s2, cy));
        const L = isCity(cx - 1, cy) ? 0 : 1, Rr = isCity(cx + span, cy) ? 0 : 1, Tp = isCity(cx, cy - 1) ? 0 : 1, Bt = isCity(cx, cy + 1) ? 0 : 1;
        const b = bld({ type: 'tower', name: 'Building', x: x0 + L, y: y0 + Tp, w: S * span - L - Rr, d: S - Tp - Bt, sign: null, theme: opts.cityTime === 'night' ? 'neon' : 'concrete', wallH: 34 + Math.floor(rnd() * 3) * 10, door: { x: x0 + Math.floor((S * span) / 2), y: y0 + S - 1 - Bt }, noDoor: true, tower: true });
        if (Bt && rnd() < 0.55) { b.noDoor = false; m.warps[key(b.door.x, b.door.y)] = { to: `int:${inf.region}:house${(cx + cy) % 2}:${b.door.x}:${b.door.y}`, x: 7, y: 10, dir: 'up' }; }
        continue;
      }
      if (c0 === CAT.CACTUS) {
        const n = 2 + Math.floor(rnd() * 2);
        for (let j = 0; j < n; j++) { const px = x0 + 1 + Math.floor(rnd() * 3), py = y0 + 1 + Math.floor(rnd() * 3); if (px === mx && py === my) continue; O({ x: px, y: py, key: 'map_ember_a', scale: 1.3 + rnd() * 0.4, block: true, act: 'cactus', uid: `c:${m.id}:${px}:${py}`, search: true }); }
        continue;
      }
      // points of interest at the cell centre
      const point = () => clear(mx, my, 1);
      if (SECRET[e]) { point(); const [shop, spr, name, prop] = SECRET[e]; m.npcs.push({ id: uid(), x: mx, y: my, home: { x: mx, y: my }, key: spr, name, shop, region: inf.region, lines: [], wander: 0, secret: true }); O({ x: mx + 1, y: my, key: prop, scale: 1, block: true, keep: true }); }
      else if (LOOT[e]) { point(); O({ x: mx, y: my, key: LOOT[e][0], scale: 1, block: true, act: LOOT[e][1], uid: uid(), light: LIGHT_KEYS[LOOT[e][0]], keep: true }); }
      else if (e === '🪨') { point(); O({ x: mx, y: my, key: 'o_ore', scale: 1.5, block: true, act: 'ore', uid: uid(), regrow: true, keep: true }); if (cave) for (const [ox, oy] of [[-2, 1], [2, -1]]) if (!BLOCKING.has(get(m, mx + ox, my + oy))) O({ x: mx + ox, y: my + oy, key: 'o_ore', scale: 1.2, block: true, act: 'ore', uid: uid(`o${ox}${oy}`), regrow: true, keep: true }); }
      else if (e === '💎') { point(); const dk = inf.ak === 'mountain_mines' ? 'o_diamond' : 'o_crystal'; O({ x: mx, y: my, key: dk, scale: 1.5, block: true, act: 'crystal', uid: uid(), regrow: true, light: LIGHT_KEYS.o_crystal, keep: true }); if (cave) for (const [ox, oy] of [[-2, -1], [1, 2]]) if (!BLOCKING.has(get(m, mx + ox, my + oy))) O({ x: mx + ox, y: my + oy, key: dk, scale: 1.1, block: true, act: 'crystal', uid: uid(`c${ox}${oy}`), regrow: true, light: LIGHT_KEYS.o_crystal, keep: true }); }
      else if (e === '🧱') { point(); O({ x: mx, y: my, key: 'o_brick', scale: 2, block: true, act: 'brick', uid: uid(), keep: true }); }
      else if (e === '☃️') { point(); O({ x: mx, y: my, key: 'map_frost_d', scale: 1.5, block: true, keep: true }); }
      else if (e === '🚗' || e === '🚓') { point(); O({ x: mx, y: my, key: e === '🚗' ? 'o_car' : 'o_police', scale: 2, block: true, keep: true }); }
      else if (e === '🕵️‍♂️') { point(); m.npcs.push({ id: uid(), x: mx, y: my, home: { x: mx, y: my }, key: 'npc_detective', name: 'Detective Marlowe', lines: ['Psst. The city hides things. A cracked brick wall can be smashed with a hammer — Outfitters sell them.', 'Word is a Black Market dealer trades rare goods to anyone who finds him. Graveyards, frozen forests, desert towns...', 'And the deepest caves? Crystals. Bring a pickaxe.'], wander: 1 }); }
      else if (e === '💈') { point(); m.npcs.push({ id: uid(), x: mx, y: my, home: { x: mx, y: my }, key: 'npc_villager', name: 'Barber Nils', lines: ['A fine cut for a fine fighter! ...Business is slow at the North Pole.'], wander: 0 }); }
      else if (WILD[e]) { point(); m.npcs.push({ id: uid(), x: mx, y: my, home: { x: mx, y: my }, key: WILD[e], name: '', lines: [], wander: 3, animal: true, act: 'hunt', uid: uid() }); }
      else if (e === '🆚' || e === '⚔️' || e === '👹') { point(); m.combat.push({ x: mx, y: my, r: inf.r, c: inf.c, area: inf.ak, region: inf.region, boss: e === '👹' }); }
    }
    // 5. ground flora
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const t = m.tiles[y * W + x]; if ((t !== K.GROUND && t !== K.TALL) || m.bmask[y * W + x]) continue;
      if (rnd() < (cave ? 0.025 : 0.035)) { const list = FLORA[BIOME_LIST[m.tileBiome[y * W + x]]] || FLORA.outskirts; const k2 = list[Math.floor(rnd() * list.length)]; O({ x, y, key: k2, scale: 1, block: false, flat: k2 === 't_grass' }); }
    }
  }

  /** A* / Dijkstra on tiles. cost(i) -> number|Infinity. Returns path indices from a source to the first goal. */
  let dist = new Float64Array(0), prev = new Int32Array(0);   // shared by every search; only the tiles touched are reset
  function dijkstra(m, sources, isGoal, cost, limit = 60000) {
    const W = m.w, N = m.w * m.h, touched = [];
    if (dist.length < N) { dist = new Float64Array(N).fill(Infinity); prev = new Int32Array(N).fill(-1); }
    const finish = path => { for (const i of touched) { dist[i] = Infinity; prev[i] = -1; } return path; };
    const heapD = [], heapI = [];
    const swap = (a, b) => { const d = heapD[a], i = heapI[a]; heapD[a] = heapD[b]; heapI[a] = heapI[b]; heapD[b] = d; heapI[b] = i; };
    const push = (i, d) => { let n = heapD.push(d) - 1; heapI.push(i); while (n > 0) { const p = (n - 1) >> 1; if (heapD[p] <= heapD[n]) break; swap(p, n); n = p; } };
    const drop = () => { const d = heapD.pop(), i = heapI.pop(), size = heapD.length; if (!size) return; heapD[0] = d; heapI[0] = i; let n = 0; for (;;) { const l = 2 * n + 1, r = l + 1; let s2 = n; if (l < size && heapD[l] < heapD[s2]) s2 = l; if (r < size && heapD[r] < heapD[s2]) s2 = r; if (s2 === n) break; swap(s2, n); n = s2; } };
    for (const s2 of sources) { dist[s2] = 0; touched.push(s2); push(s2, 0); }
    let seen = 0;
    while (heapD.length && seen++ < limit) {
      const d = heapD[0], i = heapI[0]; drop(); if (d > dist[i]) continue;
      if (isGoal(i)) { const path = []; let c = i; while (c !== -1) { path.push(c); c = prev[c]; } return finish(path.reverse()); }
      const x = i % W, y = (i - x) / W;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0); if (nx < 0 || ny < 0 || nx >= W || ny >= m.h) continue;
        const j = ny * W + nx, c = cost(j); if (c === Infinity) continue;
        const nd = d + c; if (nd < dist[j]) { if (dist[j] === Infinity) touched.push(j); dist[j] = nd; prev[j] = i; push(j, nd); }
      }
    }
    return finish(null);
  }
  const walkable = (m, i) => !BLOCKING.has(m.tiles[i]) && !m.bmask[i];

  /** Lay dirt footpaths between the important places of each area (Octopath-style roads). */
  function layRoads(m, nodesByArea) {
    for (const nodes of nodesByArea) {
      if (nodes.length < 2) continue;
      const area = m.tileArea[nodes[0]];
      const inTree = new Uint8Array(m.w * m.h); inTree[nodes[0]] = 1; const tree = [nodes[0]];
      const left = new Set(nodes.slice(1));
      const cost = j => { if (m.tileArea[j] !== area || !walkable(m, j)) return Infinity; const t = m.tiles[j]; return t === K.ROAD || t === K.BRIDGE || t === K.PLAZA ? 1 : t === K.TALL ? 2.6 : 2.2; };
      let guard = 0;
      while (left.size && guard++ < 40) {
        const path = dijkstra(m, tree, i => left.has(i), cost, 20000);
        if (!path) break;
        const goal = path[path.length - 1]; left.delete(goal);
        for (const i of path) { if (m.tiles[i] === K.GROUND || m.tiles[i] === K.TALL) { m.tiles[i] = K.ROAD; m.height[i] = 0; } if (!inTree[i]) { inTree[i] = 1; tree.push(i); } }
      }
    }
    // remove flora sitting on new roads
    m.objs = m.objs.filter(o => !(m.tiles[o.y * m.w + o.x] === K.ROAD && !o.block && !o.keep));
  }

  /** Make sure every important target is reachable from the spawn (carving through scenery if needed). */
  function ensureReachable(m, spawn, targets, forbidden, entrances = []) {
    const W = m.w, N = W * m.h;
    const blockObj = () => { const s2 = new Uint8Array(N); for (const o of m.objs) if (o.block) s2[o.y * W + o.x] = 1; return s2; };
    let ob = blockObj();
    const pass = i => (!BLOCKING.has(m.tiles[i]) || m.tiles[i] === K.GATE) && !m.bmask[i] && !ob[i];
    const reach = new Uint8Array(N);
    const flood = starts => { const q = starts.slice(); for (const s2 of starts) reach[s2] = 1; while (q.length) { const i = q.pop(); const x = i % W, y = (i - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= m.h) continue; const j = ny * W + nx; if (!reach[j] && (pass(j) || m.warps[key(nx, ny)])) { reach[j] = 1; if (pass(j)) q.push(j); } } } };
    flood([spawn, ...entrances].map(({ x, y }) => idx(m, x, y)));
    let carved = 0;
    for (const t of targets) {
      const ti = t.y * W + t.x;
      const adj = [ti, ti - 1, ti + 1, ti - W, ti + W].filter(j => j >= 0 && j < N);
      if (adj.some(j => reach[j] && (j === ti || pass(j)))) continue;
      const starts = t.adjacent ? adj.filter(j => j !== ti && !m.bmask[j]) : [ti];
      const path = dijkstra(m, starts, i => reach[i] === 1 && pass(i), j => {
        if (m.bmask[j] || (forbidden && forbidden[j])) return Infinity;
        const tt = m.tiles[j];
        if (tt === K.VOID) return Infinity;
        if (!BLOCKING.has(tt) && !ob[j]) return 1;
        if (tt === K.WATER) return m.tileArea[j] === 255 ? Infinity : 14;
        return tt === K.CLIFF ? 12 : 9;
      }, 120000);
      if (!path) continue;
      for (const i of path) {
        if (reach[i] && pass(i)) continue;
        const tt = m.tiles[i];
        if (tt === K.WATER) m.tiles[i] = K.BRIDGE; else if (BLOCKING.has(tt) && tt !== K.GATE) { m.tiles[i] = K.GROUND; m.height[i] = 0; }
        if (ob[i]) { const x = i % W, y = (i - x) / W; m.objs = m.objs.filter(o => !(o.x === x && o.y === y && o.block && !o.keep)); ob[i] = 0; }
        carved++;
      }
      flood(path.filter(i => pass(i)));
    }
    return carved;
  }

  const S = 5;                 // tiles per emoji cell
  const CELLS = 11;            // emoji cells per side of a Discord map
  const AREA_TILES = S * CELLS;
  let OVERWORLD = null, building = null;
  /** The whole world, built on first use. That takes a second or so on a phone, so the menus build it ahead with prepare(). */
  function overworld() { while (!OVERWORLD) prepare(); return OVERWORLD; }
  /** Do the next slice of the build. True once the world is ready. The slices never change what is built.
   *  Godot: the same steps with `await get_tree().process_frame`, or a WorkerThreadPool task. */
  function prepare() {
    if (OVERWORLD) return true;
    building ||= buildOverworld();
    try { const step = building.next(); if (step.done) { OVERWORLD = step.value; building = null; root.AVBastion?.decorateCamp(OVERWORLD); } } catch (error) { building = null; throw error; }
    return !!OVERWORLD;
  }
  function* buildOverworld() {
    const cols = 5, rows = 6;
    const m = makeMap('world', cols * AREA_TILES, rows * AREA_TILES, { encounters: true, name: 'World' });
    m.kind = 'world';
    m.tileBiome = new Uint8Array(m.w * m.h).fill(BI.outskirts);
    m.tileRegion = new Uint8Array(m.w * m.h).fill(0);
    m.combat = []; m.caveDoors = {};
    m.biomeAt = (x, y) => BIOME_LIST[m.tileBiome[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]];
    m.regionAt = (x, y) => m.tileRegion[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))];
    const rnd = mulberry(4242);
    const keys = Object.keys(AREAS);
    const G = {}; for (const k of keys) G[k] = gridOf(k);
    m.cityTime = G.city.cityTime;
    const linkInfo = [];
    for (const [a, b, lock] of LINKS) {
      const A2 = AREAS[a], B2 = AREAS[b];
      let top = a, bot = b, dir;
      if (A2.col === B2.col) { dir = 'v'; if (A2.row > B2.row) { top = b; bot = a; } } else { dir = 'h'; if (A2.col > B2.col) { top = b; bot = a; } }
      const i = carveLink(G[top], G[bot], dir);
      linkInfo.push({ top, bot, dir, i, lock, dest: lock == null ? null : (AREAS[a].region > AREAS[b].region ? a : b) });
    }
    const areaAtCell = (cx, cy) => keys.find(k => AREAS[k].col === Math.floor(cx / CELLS) && AREAS[k].row === Math.floor(cy / CELLS));
    const cellAt = (cx, cy) => {
      const ak = areaAtCell(cx, cy); if (!ak) return null;
      const g = G[ak], r = cy % CELLS, c = cx % CELLS, so = standingOn(g.grid);
      return { e: g.grid[r][c], ak, areaId: keys.indexOf(ak), region: AREAS[ak].region, base: AREAS[ak].biome, so, dirtIsRoad: so !== '🟫', r, c };
    };
    realize(m, cols * CELLS, rows * CELLS, cellAt, rnd, { cityTime: m.cityTime, doorTo: null });
    yield;
    // cave doors (doorTo depends on area) — realise them separately
    for (const [ak, [caveId, lock]] of Object.entries(CAVE_DOORS)) {
      const g = G[ak]; const A2 = AREAS[ak];
      for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) if (g.grid[r][c] === '🚪') {
        const x0 = (A2.col * CELLS + c) * S, y0 = (A2.row * CELLS + r) * S, dx = x0 + 2, dy = y0 + S - 1;
        if (lock) { set(m, dx, dy, K.GATE); m.triggers[key(dx, dy)] = { type: 'door', lock, name: CAVES[caveId].name }; }
        m.warps[key(dx, dy)] = { to: `cave:${caveId}`, x: 27, y: 52, dir: 'up' };
        m.objs.push({ x: dx, y: dy, key: 'cave_door', scale: 1, block: false, door: true, keep: true });
        m.caveDoors[caveId] = { x: dx, y: dy };
      }
    }
    // seal borders between areas that are not linked, and locked links except at their gate
    const forbidden = new Uint8Array(m.w * m.h);
    const linkedPairs = new Map(linkInfo.map(l => [[l.top, l.bot].sort().join('|'), l]));
    const sealTile = (x, y) => { const i = y * m.w + x; if (m.tiles[i] === K.WATER) return; m.tiles[i] = K.CLIFF; m.height[i] = 3; forbidden[i] = 1; sealed.add(i); boulders.delete(i); if (rnd() < 0.15) boulders.set(i, { x, y, key: 'o_boulder', scale: 1.6, block: true, onCliff: true }); };
    const sealed = new Set(), boulders = new Map();   // applied once after the loop: filtering the list for every tile was slow
    m.gates = []; m.routes = []; m.passages = [];
    const routeTiles = new Set();
    for (const k of keys) {
      const A2 = AREAS[k];
      for (const [dc, dr] of [[1, 0], [0, 1]]) {
        const n = keys.find(q => AREAS[q].col === A2.col + dc && AREAS[q].row === A2.row + dr); if (!n) continue;
        const l = linkedPairs.get([k, n].sort().join('|'));
        const gateAlong = l ? l.i * S + 2 : -1;
        if (!l || l.lock != null) for (let t = 0; t < AREA_TILES; t++) {
          if (l && Math.abs(t - gateAlong) <= 1) continue;
          for (const off of [-2, -1, 0, 1]) {
            const x = dc ? (A2.col + 1) * AREA_TILES + off : A2.col * AREA_TILES + t;
            const y = dr ? (A2.row + 1) * AREA_TILES + off : A2.row * AREA_TILES + t;
            sealTile(x, y);
          }
        }
        if (l) {
          const bx = dc ? (A2.col + 1) * AREA_TILES : A2.col * AREA_TILES + gateAlong;
          const by = dr ? (A2.row + 1) * AREA_TILES : A2.row * AREA_TILES + gateAlong;
          const gateOffset = l.dest === l.top ? -1 : 0;
          const gate = l.lock == null ? null : { type: 'gate', from: l.lock, to: AREAS[l.dest].region };
          for (let along = -6; along <= 5; along++) for (let lane = -1; lane <= 1; lane++) {
            const x = bx + dc * along + dr * lane, y = by + dr * along + dc * lane, i = idx(m, x, y);
            if (m.bmask[i] || m.warps[key(x, y)]) continue;
            const gated = gate && along === gateOffset;
            const wet = m.tiles[i] === K.WATER || m.tiles[i] === K.BRIDGE;
            set(m, x, y, gated ? K.GATE : wet ? K.BRIDGE : K.PLAZA);
            m.height[i] = 0; routeTiles.add(key(x, y));
            if (gated) m.triggers[key(x, y)] = gate;
          }
          if (gate) m.gates.push({ ...gate, b: [bx + dc * gateOffset, by + dr * gateOffset] });
          m.routes.push({ x: bx - dc * 5, y: by - dr * 5, name: G[n].name, level: D.REGIONS[AREAS[n].region].minLevel, gate, dx: dc, dy: dr },
            { x: bx + dc * 4, y: by + dr * 4, name: G[k].name, level: D.REGIONS[A2.region].minLevel, gate, dx: -dc, dy: -dr });
        }
      }
    }
    m.objs = [...m.objs.filter(o => o.keep || !sealed.has(o.y * m.w + o.x)), ...boulders.values()].filter(o => o.keep || !routeTiles.has(key(o.x, o.y)));
    yield;
    // towns and story battles at their Discord-map cells
    const at = (a, r, c) => [(AREAS[a].col * CELLS + c) * S + 2, (AREAS[a].row * CELLS + r) * S + 2];
    m.pois = REGION_IDS.map(() => ({ town: null, stages: [] }));
    TOWN_AT.forEach(([a, r, c], ri) => {
      const [tx, ty] = at(a, r, c);
      m.clearAt(tx, ty, 2); m.npcs = m.npcs.filter(n => !(Math.abs(n.x - tx) <= 2 && Math.abs(n.y - ty) <= 2));
      m.pois[ri].town = [tx, ty];
      m.pois[ri].outside = { x: tx, y: ty + (ri === 0 ? -2 : 1), dir: ri === 0 ? 'up' : 'down' };
      const lm = TOWN_LM[REGION_IDS[ri]];
      // landmarks flank the gate but leave the columns beside it open so paths never funnel into the town
      m.objs.push({ x: tx - 2, y: ty - 1, key: lm[0], scale: 2, block: true, light: LIGHT_KEYS[lm[0]], keep: true });
      m.objs.push({ x: tx + 2, y: ty - 1, key: lm[1], scale: 2, block: true, light: LIGHT_KEYS[lm[1]], keep: true });
      m.objs.push({ x: tx + (ri === 0 ? 1 : 0), y: ty - 1, key: 't_banner', scale: 1, block: true, keep: true });
      m.objs.push({ x: tx, y: ty, key: 'town_marker', town: ri, scale: 1, block: false, keep: true });
      for (let yy = ri === 0 ? ty - 2 : ty; yy <= ty + 2; yy++) { set(m, tx, yy, K.ROAD); }
    });
    STAGE_AT.forEach((list, ri) => list.forEach(([a, r, c], si) => {
      const [sx, sy] = at(a, r, c);
      m.clearAt(sx, sy, 1); m.combat = m.combat.filter(cp => !(cp.x === sx && cp.y === sy)); m.npcs = m.npcs.filter(n => !(n.x === sx && n.y === sy));
      m.pois[ri].stages.push([sx, sy]);
      m.triggers[key(sx, sy)] = { type: 'stage', ri, si };
      const lk = LANDMARK[REGION_IDS[ri]][si];
      m.objs.push({ x: sx, y: sy - 1, key: lk, scale: si === 4 ? 2.5 : 2, block: true, site: { ri, si }, light: LIGHT_KEYS[lk], keep: true });
      m.objs.push({ x: sx, y: sy, key: 'site_marker', site: { ri, si }, scale: 1, block: false, keep: true });
    }));
    placeRivals(m, m.combat);
    for (const [a, r, c, kname] of EXTRA_KEYS) { const [x, y] = at(a, r, c); m.clearAt(x, y, 1); m.objs.push({ x, y, key: 'o_key', scale: 1, block: true, act: 'key', keyName: kname, uid: `key:${kname}`, light: '#ffd36b', keep: true }); }
    m.spawn = m.pois[0].outside;
    const arrivals = [];
    for (const [area, data] of Object.entries(FRONTIERS)) {
      const [sx, sy] = at(...data.from), [dx, dy] = at(area, ...data.entry);
      for (const [x, y, tx, ty, name] of [[sx, sy, dx, dy, data.name], [dx, dy, sx, sy, G[data.from[0]].name]]) {
        m.clearAt(x, y, 1);
        set(m, x, y, data.ferry ? K.BRIDGE : K.PLAZA);
        m.warps[key(x, y)] = { to: 'world', x: tx, y: ty + 1, dir: 'down' };
        m.passages.push({ x, y, label: `${data.ferry ? 'Ferry' : 'Trail'} to ${name}` });
      }
      arrivals.push({ x: dx, y: dy + 1 });
    }
    // footpaths between the places that matter in each area
    const nodes = keys.map(() => []);
    const addNode = (x, y) => { const i = y * m.w + x; const a = m.tileArea[i]; if (a !== 255 && walkable(m, i)) nodes[a].push(i); };
    m.pois.forEach(p => { addNode(p.outside.x, p.outside.y); p.stages.forEach(([x, y]) => addNode(x, y)); });
    for (const d of Object.values(m.caveDoors)) addNode(d.x, d.y + 1);
    for (const p of m.passages) addNode(p.x, p.y + 1);
    for (const b of m.buildings) if (b.type === 'shop') addNode(b.door.x, b.door.y + 1);
    for (const g of m.gates) { const [x, y] = g.b; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) addNode(x + dx * 2, y + dy * 2); }
    for (const l of linkInfo) if (l.lock == null) {
      const A2 = AREAS[l.top];
      const x = l.dir === 'v' ? A2.col * AREA_TILES + l.i * S + 2 : (A2.col + 1) * AREA_TILES, y = l.dir === 'v' ? (A2.row + 1) * AREA_TILES : A2.row * AREA_TILES + l.i * S + 2;
      addNode(l.dir === 'v' ? x : x - 2, l.dir === 'v' ? y - 2 : y); addNode(l.dir === 'v' ? x : x + 1, l.dir === 'v' ? y + 1 : y);
    }
    const skipRoads = new Set([keys.indexOf('city'), keys.indexOf('boss_room_1')]);
    layRoads(m, nodes.filter((n, a) => !skipRoads.has(a)));
    yield;
    // every warp, story site, merchant, treasure and Discord path cell must be reachable
    const targets = [];
    for (const p of m.pois) { const [x, y] = p.town; targets.push({ x, y }, p.outside); }
    for (const k2 of Object.keys(m.warps)) { const [x, y] = k2.split(',').map(Number); targets.push({ x, y, adjacent: true }); }
    for (const k2 of Object.keys(m.triggers)) { const [x, y] = k2.split(',').map(Number); targets.push({ x, y }); }
    for (const o of m.objs) if (o.act) targets.push({ x: o.x, y: o.y, adjacent: true });
    for (const n of m.npcs) targets.push({ x: n.x, y: n.y, adjacent: true });
    for (let cy = 0; cy < rows * CELLS; cy++) for (let cx = 0; cx < cols * CELLS; cx++) { const inf = cellAt(cx, cy); if (inf && PASSABLE_EMOJI.has(inf.e)) targets.push({ x: cx * S + 2, y: cy * S + 2 }); }
    m.carved = ensureReachable(m, m.spawn, targets, forbidden, arrivals);
    yield;
    pruneDoors(m);
    finishTrees(m);
    scatter(m, rnd, () => true);
    m.sideQuests = sideQuests(m);
    const far = m.sideQuests[0].points.at(-1);
    const hatch = [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([dx, dy]) => ({ x: far.x + dx, y: far.y + dy }))
      .find(({ x, y }) => walkable(m, idx(m, x, y)) && !m.warps[key(x, y)] && !m.triggers[key(x, y)] && !m.npcs.some(n => n.x === x && n.y === y) && !m.objs.some(o => o.x === x && o.y === y));
    if (hatch) ladder(m, hatch.x, hatch.y, 'Survey hatch', 'cave:survey_cache', 3, 9, 'right', 'down', 'woodlands-hatch');
    m.areaAt = (x, y) => { const a = m.tileArea[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]; return a === 255 ? '' : G[keys[a]].name; };
    // Base biome of the area under (x, y) (ignores patches like meadow/coast); drives area music.
    m.areaBiomeAt = (x, y) => { const a = m.tileArea[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]; return a === 255 ? null : AREAS[keys[a]].biome; };
    m.willowmereSites = REGION_IDS.flatMap((_, ri) => willowmereWorldSites(m, ri));
    yield;
    return yield* expandCardinal(m);
  }

  const WORLD_OFFSET = 110;
  const CARDINAL_REGIONS = [
    { id: 'northwest', label: 'Cloudbreak Heights', x: 0, y: 0, cols: 2, rows: 2, region: 2,
      areas: ['Cloudbreak Pass', 'Pinecrest Rise', 'Mossy Escarpment', 'Silverleaf Grove'],
      biomes: ['highlands', 'highlands', 'grove', 'grove'] },
    { id: 'north', label: 'Cinder Crown', x: 110, y: 0, cols: 5, rows: 2, region: 1,
      areas: ['Ashfall Steps', 'Basalt Reach', 'Sulfur Basin', 'Obsidian Ruins', 'Volcano Rim', 'Cinder Orchard', 'Blackglass Trail', 'Magma Flats', 'Ember Watch', 'Broken Caldera'],
      biomes: ['volcanic', 'highlands', 'volcanic', 'ruins', 'volcanic', 'volcanic', 'highlands', 'volcanic', 'highlands', 'ruins'] },
    { id: 'northeast', label: 'Glassfire Verge', x: 385, y: 0, cols: 2, rows: 2, region: 1,
      areas: ['Glassfire Ridge', 'Cinder Coast', 'Blackstone Ruins', 'Sea Cliff Trail'],
      biomes: ['volcanic', 'coast', 'ruins', 'highlands'] },
    { id: 'east', label: 'Azure Littoral', x: 385, y: 110, cols: 2, rows: 6, region: 0,
      areas: ['Saltgrass Coast', 'Coral Strand', 'Tidal Marsh', 'Seabird Point', 'Azure Port', 'Flooded Gardens', 'Shattered Pier', 'Pearl Flats', 'Old Lighthouse', 'Mangrove Reach', 'Lagoon Steps', 'Drowned Arcade'],
      biomes: ['coast', 'coast', 'marsh', 'coast', 'coast', 'marsh', 'ruins', 'coast', 'coast', 'marsh', 'coast', 'ruins'] },
    { id: 'south', label: 'Gravewind Reach', x: 110, y: 440, cols: 5, rows: 2, region: 4,
      areas: ['Dusk Fields', 'Gravewind Moor', 'Crypt Approach', 'Weeping Stones', 'Old Necropolis', 'Buried Road', 'Ashen Orchard', 'Sunken Crypt', 'Forgotten Ruins', 'Wraith Hollow'],
      biomes: ['crypt', 'crypt', 'crypt', 'ruins', 'crypt', 'crypt', 'ruins', 'crypt', 'ruins', 'crypt'] },
    { id: 'southeast', label: 'Saltgrave Shore', x: 385, y: 440, cols: 2, rows: 2, region: 4,
      areas: ['Drowned Causeway', 'Saltgrave Strand', 'Mourning Marsh', 'Tideworn Ruins'],
      biomes: ['marsh', 'coast', 'crypt', 'ruins'] },
    { id: 'west', label: 'Wildwood March', x: 0, y: 110, cols: 2, rows: 6, region: 0,
      areas: ['Windmill Fields', 'Bluebell Farms', 'Thornwood Edge', 'Mossroot Hamlet', 'Blooming Vale', 'Old Stone Road', 'Fern Hollow', 'Sunflower Basin', 'Ancient Grove', 'Briar Run', 'Oakfall Ruins', 'Western Watch'],
      biomes: ['meadow', 'meadow', 'grove', 'meadow', 'meadow', 'ruins', 'grove', 'meadow', 'grove', 'grove', 'ruins', 'highlands'] },
    { id: 'southwest', label: 'Mirewood Fen', x: 0, y: 440, cols: 2, rows: 2, region: 0,
      areas: ['Mirewood Crossing', 'Sunken Orchard', 'Fenwatch Ruins', 'Willow Bog'],
      biomes: ['grove', 'marsh', 'ruins', 'marsh'] },
  ];

  /** Keep the original 5×6 adventure grid intact, then attach four smaller area grids. */
  function* expandCardinal(core) {
    const ox = WORLD_OFFSET, oy = WORLD_OFFSET, m = makeMap('world', 495, 550, { encounters: true, name: 'World' });
    m.kind = 'world'; m.cityTime = core.cityTime;
    m.tileBiome = new Uint8Array(m.w * m.h).fill(BI.outskirts);
    m.tileRegion = new Uint8Array(m.w * m.h);
    m.tileArea = new Uint8Array(m.w * m.h).fill(255);
    m.bmask = new Uint8Array(m.w * m.h);
    for (let y = 0; y < core.h; y++) for (const field of ['tiles', 'height', 'variant', 'tileBiome', 'tileRegion', 'tileArea', 'bmask'])
      m[field].set(core[field].subarray(y * core.w, (y + 1) * core.w), (y + oy) * m.w + ox);
    const shift = p => ({ ...p, x: p.x + ox, y: p.y + oy });
    m.objs = core.objs.map(shift);
    m.npcs = core.npcs.map(n => ({ ...shift(n), home: n.home ? shift(n.home) : n.home }));
    m.buildings = core.buildings.map(b => ({ ...shift(b), door: b.door ? shift(b.door) : b.door }));
    m.ladders = core.ladders.map(shift);
    m.routes = core.routes.map(shift); m.passages = core.passages.map(shift);
    m.gates = core.gates.map(g => ({ ...g, b: [g.b[0] + ox, g.b[1] + oy] }));
    m.combat = core.combat.map(shift);
    m.caveDoors = Object.fromEntries(Object.entries(core.caveDoors).map(([id, p]) => [id, shift(p)]));
    m.pois = core.pois.map(p => ({ town: [p.town[0] + ox, p.town[1] + oy], outside: shift(p.outside), stages: p.stages.map(([x, y]) => [x + ox, y + oy]) }));
    m.sideQuests = core.sideQuests.map(q => ({ ...q, returnAt: [q.returnAt[0] + ox, q.returnAt[1] + oy], points: q.points.map(shift) }));
    m.willowmereSites = core.willowmereSites.map(shift);
    m.spawn = shift(core.spawn); m.carved = core.carved;
    const shiftKey = k => { const [x, y] = k.split(',').map(Number); return key(x + ox, y + oy); };
    m.triggers = Object.fromEntries(Object.entries(core.triggers).map(([k, v]) => [shiftKey(k), v]));
    m.warps = Object.fromEntries(Object.entries(core.warps).map(([k, w]) => {
      const next = { ...w };
      if (w.to === 'world') { next.x += ox; next.y += oy; }
      if (w.to.startsWith('int:')) { const parts = w.to.split(':'); parts[3] = String(+parts[3] + ox); parts[4] = String(+parts[4] + oy); next.to = parts.join(':'); }
      return [shiftKey(k), next];
    }));
    // Grow existing mainland into the old grid's empty sea cells. Each new tile
    // inherits the nearest original area's identity and has a land path home.
    const coastNoise = noise2(1711, 18), shoreQueue = [], distance = new Uint8Array(m.w * m.h).fill(255);
    const shoreSource = new Uint8Array(m.w * m.h).fill(255), shoreParent = new Int32Array(m.w * m.h).fill(-1);
    for (let y = oy; y < oy + core.h; y++) for (let x = ox; x < ox + core.w; x++) {
      const i = idx(m, x, y);
      if (m.tileArea[i] !== 255 && !BLOCKING.has(m.tiles[i]) && !m.bmask[i]) { distance[i] = 0; shoreQueue.push(i); }
    }
    // Store source area rather than an index; every source already has a named area.
    for (const i of shoreQueue) shoreSource[i] = m.tileArea[i];
    for (let head = 0; head < shoreQueue.length; head++) {
      const i = shoreQueue[head], x = i % m.w, y = Math.floor(i / m.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < ox || nx >= ox + core.w || ny < oy || ny >= oy + core.h) continue;
        const j = idx(m, nx, ny);
        if (m.tileArea[j] !== 255 || distance[j] !== 255) continue;
        distance[j] = distance[i] + 1; shoreSource[j] = shoreSource[i]; shoreParent[j] = i; shoreQueue.push(j);
      }
    }
    for (const i of shoreQueue) {
      if (m.tileArea[i] !== 255) continue;
      const x = i % m.w, y = Math.floor(i / m.w), p = shoreParent[i];
      if (distance[i] > 20 + Math.round(coastNoise(x, y) * 26) || p < 0 || m.tiles[p] === K.WATER) continue;
      m.tiles[i] = coastNoise(x + 29, y + 41) > 0.68 ? K.TALL : K.GROUND;
      m.tileArea[i] = shoreSource[i]; m.tileBiome[i] = m.tileBiome[p]; m.tileRegion[i] = m.tileRegion[p]; m.variant[i] = (x * 7 + y * 11) & 3;
    }
    m.biomeAt = (x, y) => BIOME_LIST[m.tileBiome[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]];
    m.regionAt = (x, y) => m.tileRegion[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))];
    const areaNames = Object.keys(AREAS).map(k => core.areaAt(AREAS[k].col * AREA_TILES + 27, AREAS[k].row * AREA_TILES + 27));
    m.areaAt = (x, y) => areaNames[m.tileArea[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]] || '';
    const areaBiomes = Object.keys(AREAS).map(k => AREAS[k].biome);
    m.areaBiomeAt = (x, y) => areaBiomes[m.tileArea[idx(m, Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y)))]] || null;
    yield;
    const field = noise2(1401, 24), patches = noise2(3901, 7), shore = noise2(5309, 11), rnd = mulberry(77431);
    const cells = [];
    for (const region of CARDINAL_REGIONS) for (let row = 0; row < region.rows; row++) for (let col = 0; col < region.cols; col++) {
      const n = row * region.cols + col, left = region.x + col * AREA_TILES, top = region.y + row * AREA_TILES;
      const cx = left + 27, cy = top + 27, biome = region.biomes[n], areaId = 18 + cells.length;
      areaNames[areaId] = region.areas[n];
      areaBiomes[areaId] = biome;
      cells.push({ region, n, left, top, cx, cy, biome, areaId });
      for (let y = top; y < top + AREA_TILES; y++) for (let x = left; x < left + AREA_TILES; x++) {
        const i = idx(m, x, y), shape = field(x, y), p = patches(x, y);
        const pocket = p > 0.79 && Math.abs(x - cx) + Math.abs(y - cy) > 14;
        const subBiome = pocket ? ({ meadow: 'grove', grove: 'ruins', coast: 'marsh', marsh: 'coast', volcanic: 'ruins', crypt: 'ruins', highlands: 'grove', ruins: 'crypt' }[biome] || biome) : biome;
        m.tileArea[i] = areaId; m.tileBiome[i] = BI[subBiome]; m.tileRegion[i] = region.region; m.variant[i] = Math.floor(rnd() * 4);
        const waterline = { coast: 0.53, marsh: 0.49, meadow: 0.62, grove: 0.63, volcanic: 0.57, crypt: 0.64, ruins: 0.62, highlands: 0.70 }[biome] ?? 0.62;
        const wet = shape * 0.72 + shore(x, y) * 0.28 > waterline;
        const steep = (biome === 'highlands' || biome === 'ruins' || biome === 'crypt') && shape > 0.81;
        m.tiles[i] = wet ? K.WATER : steep ? K.CLIFF : biome === 'grove' && p > 0.76 ? K.FOREST : p > 0.64 ? K.TALL : K.GROUND;
        if (steep) m.height[i] = 2;
      }
    }
    const cellAt = new Map(cells.map(c => [key(c.left, c.top), c]));
    const bendX = noise2(8123, 19), bendY = noise2(9681, 19);
    for (const c of cells) for (let y = c.top; y < c.top + AREA_TILES; y++) for (let x = c.left; x < c.left + AREA_TILES; x++) {
      const wx = x + Math.round((bendX(x, y) - 0.5) * 22), wy = y + Math.round((bendY(x, y) - 0.5) * 22);
      const lx = Math.floor(wx / AREA_TILES) * AREA_TILES, ly = Math.floor(wy / AREA_TILES) * AREA_TILES; if (lx === c.left && ly === c.top) continue; const neighbor = cellAt.get(key(lx, ly));
      if (neighbor && neighbor !== c) m.tileBiome[idx(m, x, y)] = BI[neighbor.biome];
    }
    yield;
    // Let the original coast, snow and wasteland continue across the seam.
    const coreEdge = m.tiles.slice(), seamNoise = noise2(11217, 5);
    for (const c of cells) for (let y = c.top; y < c.top + AREA_TILES; y++) for (let x = c.left; x < c.left + AREA_TILES; x++) {
      const nx = Math.max(ox, Math.min(ox + core.w - 1, x)), ny = Math.max(oy, Math.min(oy + core.h - 1, y));
      const dist = Math.abs(x - nx) + Math.abs(y - ny);
      if (dist > 12 || seamNoise(x, y) < dist / 15) continue;
      const i = idx(m, x, y), edge = idx(m, nx, ny);
      m.tileBiome[i] = m.tileBiome[edge];
      if (coreEdge[edge] === K.WATER && dist < 8 && field(x, y) > 0.43) m.tiles[i] = K.WATER;
    }
    const road = (x, y) => {
      if (!inb(m, x, y) || m.tiles[idx(m, x, y)] === K.VOID || m.bmask[idx(m, x, y)]) return;
      const i = idx(m, x, y); m.tiles[i] = m.tiles[i] === K.WATER ? K.BRIDGE : K.ROAD; m.height[i] = 0;
    };
    const keep = new Uint8Array(m.w * m.h);
    for (const o of m.objs) if (o.keep && o.block) keep[idx(m, o.x, o.y)] = 1;
    const trail = (a, b, via) => {
      const route = (start, goal) => dijkstra(m, [idx(m, ...start)], i => i === idx(m, ...goal), i => {
        const x = i % m.w, y = (i - x) / m.w;
        if (x < Math.min(a.cx, b.cx) - 13 || x > Math.max(a.cx, b.cx) + 13 || y < Math.min(a.cy, b.cy) - 13 || y > Math.max(a.cy, b.cy) + 13 || m.bmask[i] || keep[i]) return Infinity;
        const t = m.tiles[i];
        return t === K.ROAD || t === K.BRIDGE ? 0.8 : t === K.GROUND ? 1 : t === K.TALL ? 1.7 : t === K.WATER ? 7 : t === K.CLIFF || t === K.FOREST ? 11 : 2;
      }, 20000);
      const p1 = route([a.cx, a.cy], via), p2 = route(via, [b.cx, b.cy]);
      if (!p1 || !p2) throw new Error(`Outer trail missing: ${a.region.id} to ${b.region.id}`);
      for (const i of [...p1, ...p2]) road(i % m.w, Math.floor(i / m.w));
    };
    for (const c of cells) for (const [dx, dy] of [[AREA_TILES, 0], [0, AREA_TILES]]) {
      const next = cellAt.get(key(c.left + dx, c.top + dy));
      if (!next) continue;
      if (dx && c.n % 2 === 0) yield;
      const wiggle = Math.round((field(c.cx + dx / 2, c.cy + dy / 2) - 0.5) * 20);
      const via = dx ? [c.left + AREA_TILES, c.cy + wiggle] : [c.cx + wiggle, c.top + AREA_TILES];
      trail(c, next, via);
    }
    const joins = [
      [[247, 82], m.pois[5].outside], [[412, 247], m.pois[2].outside],
      [[247, 467], m.pois[4].outside], [[82, 247], m.pois[1].outside],
    ];
    for (const [start, goal] of joins) {
      yield;
      const path = dijkstra(m, [idx(m, ...start)], i => i === idx(m, goal.x, goal.y), i => {
        if (m.tiles[i] === K.VOID || m.bmask[i] || keep[i]) return Infinity;
        return BLOCKING.has(m.tiles[i]) ? 12 : 1;
      }, 180000);
      if (!path) throw new Error(`Cardinal route to ${goal.x},${goal.y} failed`);
      for (const i of path) { const x = i % m.w, y = (i - x) / m.w; road(x, y); }
    }
    m.objs = m.objs.filter(o => o.keep || m.tiles[idx(m, o.x, o.y)] !== K.ROAD);
    yield;
    for (const c of cells) populateCardinalArea(m, c, rnd, road);
    // Wildlife and dig spots for the four outer areas (the core grid got its own in scatter()).
    const outer = (x, y) => x < ox || y < oy || x >= ox + core.w || y >= oy + core.h;
    scatter(m, rnd, outer, { tag: 'out', inLand: outer, loot: false });
    m.villages = VILLAGES;
    for (const v of VILLAGES) {
      const [x, y] = v.entry;
      m.objs.push({ x, y, key: 'lm_house', name: v.name, act: 'village', village: v.id, scale: 1.4, block: true });
      m.sideQuests[v.questId] = {
        name: v.quest, location: v.name, giver: v.giver, returnAt: v.entry, gold: v.gold, dialogue: SCOUTING_DIALOGUE[v.questId],
        points: v.points.map(([x, y, label, lore]) => ({ x, y, label, lore })),
      };
    }
    for (const [id, quest] of root.AVWillowmere?.entries || []) quest.objectives.forEach((point, index) => {
      if (point.world) m.willowmereSites.push({ id, index, ...point.world });
    });
    pruneDoors(m);
    // Last: quest sites, ids and the random sequence above are settled, so the land can be reshaped around them.
    yield;
    const shaped = yield* GEO.shape(m, { K, BLOCKING, OW_DECO });
    for (const ri of Object.keys(TOWN_SITES)) standTown(shaped, +ri);
    for (const [id, d] of Object.entries(shaped.caveDoors)) { const o = shaped.objs.find(o => o.key === 'cave_door' && o.x === d.x && o.y === d.y); if (o) Object.assign(o, { name: CAVES[id].name, look: CAVES[id].look });
      // the older caves: their rock is solid too, or one walks into its face from beside the door
      for (const [a, b] of root.AVWorldCaves?.FOOT || []) if (!BLOCKING.has(get(shaped, d.x + a, d.y + b))) { shaped.objs = shaped.objs.filter(o => o.x !== d.x + a || o.y !== d.y + b || o.act || o.uid || o.keep); shaped.objs.push({ x: d.x + a, y: d.y + b, key: 'none', scale: 1, block: true, keep: true }); }
    }
    root.AVWorldCaves?.open(shaped, { key });
    showOre(shaped); buildRoads(shaped);
    if (shaped.tileLook) { standSites(shaped); standVillages(shaped); bendRoads(shaped); }
    return shaped;
  }

  /** Towns that stand on the world map as themselves: a built model instead of icons beside the road (models: js/willow_props.js, js/sunscar_props.js, js/rimehold_props.js, js/harbor_props.js, js/gloam_props.js, js/star_props.js).
   *  wood: the trees the houses take the place of, [x0, y0, x1, y1] from the gate. Their tiles stay closed, so no path changes.
   *  solid: open tiles the houses need, one by one or as a block (built: [x0, y0, x1, y1]), which also clears tall grass. paved: the ground before the gate. The next town is one more row and one more model. */
  const TOWN_SITES = { 0: { key: 'wm_town', wood: [-7, -4, -2, 4], solid: [[2, -2], [3, -2], [3, -1]], paved: [-1, -2, 1, 1] },
    1: { key: 'ss_town', wood: [-7, -5, 3, -1], solid: [[-5, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-1, -1]], paved: [-1, -1, 1, 1] },
    2: { key: 'rh_town', wood: [-7, -5, 2, -1], built: [-6, -4, 2, -1], solid: [], paved: [-1, 0, 1, 1] },
    3: { key: 'nh_town', wood: [-7, -5, 3, -1], built: [-6, -4, 3, -1], solid: [], paved: [-1, 0, 1, 1] },
    4: { key: 'gl_town', wood: [-7, -5, 3, -1], built: [-6, -4, 3, -1], solid: [], paved: [-1, 0, 1, 1] },
    5: { key: 'sf_town', wood: [-7, -5, 3, -1], built: [-6, -4, 3, -1], solid: [], paved: [-1, 0, 1, 1] } };
  function standTown(m, ri) {
    const site = TOWN_SITES[ri], [tx, ty] = m.pois[ri].town, icons = TOWN_LM[REGION_IDS[ri]];
    const inWood = o => o.x >= tx + site.wood[0] && o.x <= tx + site.wood[2] && o.y >= ty + site.wood[1] && o.y <= ty + site.wood[3];
    for (const o of m.objs) {
      if (o.tree && inWood(o)) Object.assign(o, { key: 'none', tree: false, light: undefined, fruit: undefined });
      else if (Math.abs(o.x - tx) <= 2 && o.y === ty - 1 && (icons.includes(o.key) || o.key === 't_banner')) Object.assign(o, { key: 'none', light: undefined });
      else if (o.key === 'town_marker' && o.town === ri) o.built = true;
    }
    const solid = [...site.solid], [bx0, by0, bx1, by1] = site.built || [0, 0, -1, -1];
    for (let dy = by0; dy <= by1; dy++) for (let dx = bx0; dx <= bx1; dx++) { solid.push([dx, dy]); if (m.tileLook && get(m, tx + dx, ty + dy) === K.TALL) set(m, tx + dx, ty + dy, K.GROUND); }
    for (const [dx, dy] of solid) m.objs.push({ x: tx + dx, y: ty + dy, key: 'none', scale: 1, block: true, keep: true });
    m.objs.push({ x: tx, y: ty, key: site.key, scale: 1, block: false, keep: true, solid: true, title: TOWNS[ri].name });
    if (m.tileLook) for (let y = ty + site.paved[1]; y <= ty + site.paved[3]; y++) for (let x = tx + site.paved[0]; x <= tx + site.paved[2]; x++) if (!BLOCKING.has(get(m, x, y))) set(m, x, y, K.PLAZA);
  }

  /** How large each story battle's place stands, by region and stage: a cart is a cart, a castle fills the view. From 1.25 on it takes 5 x 3 tiles. */
  const PLACE_SIZE = [[1, 1.15, 1.1, 1.15, 1.3], [1, 1.2, 1.1, 1.3, 1.3], [1.15, 1.25, 1.15, 1.25, 1.3], [1.2, 1.15, 1.3, 1.25, 1.3], [1.2, 1.2, 1.2, 1.25, 1.3], [1.2, 1.15, 1.2, 1.2, 1.3]];
  /** The story battles' places (models qp_<region>_<stage>, js/quest_places.js) on the 3 x 2 or 5 x 3 tiles behind each battle ring, in place of its icon.
   *  A place moves a tile aside to leave the road free. A tile that somebody uses, or that is the only way past, stays open. */
  function standSites(m) {
    m.places = [];
    const used = new Set([...m.npcs, ...m.objs.filter(o => o.act || o.site || o.town != null)].map(o => key(o.x, o.y)));
    const shut = new Set(m.objs.filter(o => o.block).map(o => key(o.x, o.y))), open = (x, y) => walkable(m, idx(m, x, y)) && !m.bmask?.[idx(m, x, y)] && !shut.has(key(x, y));
    const icons = m.objs.filter(o => o.site && o.block), spots = m.pois.flatMap(p => p.stages), by = new Map(); // only what lies around a ring, by tile
    for (const o of m.objs) if (spots.some(([x, y]) => Math.abs(o.x - x) <= 4 && Math.abs(o.y - y) <= 6)) { const k = key(o.x, o.y); if (by.has(k)) by.get(k).push(o); else by.set(k, [o]); }
    const around = (x0, x1, y0, y1) => { const list = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) list.push(...by.get(key(x, y)) || []); return list; };
    m.pois.forEach((p, ri) => p.stages.forEach(([sx, sy], si) => {
      const size = PLACE_SIZE[ri][si], big = size >= 1.25, plot = dx => (big ? [-2, -1, 0, 1, 2] : [-1, 0, 1]).flatMap(i => (big ? [1, 2, 3] : [1, 2]).map(j => [sx + dx + i, sy - j])), taken = ([x, y]) => used.has(key(x, y)) && !(x === sx && y === sy - 1) || m.warps[key(x, y)] || m.triggers[key(x, y)];
      const cost = dx => plot(dx).reduce((sum, t) => sum + (taken(t) || m.bmask?.[idx(m, ...t)] ? 9 : m.tileRoad[idx(m, ...t)] || get(m, ...t) === K.ROAD ? 2 : [K.CLIFF, K.WATER].includes(get(m, ...t)) ? 3 : 0), Math.abs(dx)), dx = [0, 1, -1].sort((a, b) => cost(a) - cost(b))[0];
      const icon = icons.find(o => o.site.ri === ri && o.site.si === si); Object.assign(icon, { key: 'none', light: undefined }); // still what a tap finds
      for (const o of around(sx - 1, sx + 1, sy, sy + 3)) if (!o.act && !o.site && !o.keep && o.town == null && !/marker/.test(o.key)) { Object.assign(o, { key: 'none', tree: false, block: false, light: undefined }); shut.delete(key(o.x, o.y)); } // nothing between the camera and the door
      for (const o of around(sx, sx, sy + 1, sy + 5)) if (o.act && o.uid && !o.uid.startsWith('t:') && !o.keep) { // a plant to search steps aside
        const to = [2, -2, 3, -3].map(i => sx + i).find(x => open(x, o.y) && !used.has(key(x, o.y)) && !m.warps[key(x, o.y)] && !m.triggers[key(x, o.y)]); if (!to) continue;
        const was = key(o.x, o.y); o.x = to; used.add(key(to, o.y)); if (o.block) { shut.add(key(to, o.y)); if (!by.get(was).some(q => q.block && key(q.x, q.y) === was)) shut.delete(was); }
      }
      const REACH = 8, near = () => { const seen = new Set([key(sx, sy)]), q = [[sx, sy]]; for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b, k = key(x, y); if (seen.has(k) || Math.abs(x - sx) > REACH || Math.abs(y - sy) > REACH || !open(x, y)) continue; seen.add(k); q.push([x, y]); } return seen; };
      for (const t of plot(dx)) {
        const [x, y] = t, k = key(x, y);
        for (const o of by.get(k) || []) if (key(o.x, o.y) === k && !o.act && !o.site && o.town == null) Object.assign(o, { key: 'none', tree: false, light: undefined, fruit: undefined });
        if (get(m, x, y) === K.TALL) set(m, x, y, K.GROUND);
        if (taken(t) || !open(x, y)) continue;
        const before = near(); shut.add(k); const after = near();
        if (before.size - after.size > (before.has(k) ? 1 : 0)) { shut.delete(k); continue; }
        m.objs.push({ x, y, key: 'none', scale: 1, block: true, keep: true });
      }
      const place = { x: sx + dx, y: sy - 1, key: `qp_${ri}_${si}`, size, ri, si }; m.places.push(place);
      m.objs.push({ x: place.x, y: place.y, key: place.key, size, scale: 1, block: false, keep: true, solid: true });
    }));
  }

  /** The villages by the road (models vl_<id>, js/village_props.js): a gate at `entry`, houses on the 5 x 3 tiles behind it, open ground before it.
   *  A tile that somebody uses stays open. The gate and the tile either side of it are the way in. */
  function standVillages(m) {
    const used = new Set([...m.npcs, ...m.objs.filter(o => o.act && o.act !== 'village' || o.site || o.town != null)].map(o => key(o.x, o.y)));
    const by = new Map(); for (const o of m.objs) { const k = key(o.x, o.y); if (by.has(k)) by.get(k).push(o); else by.set(k, [o]); }
    const free = (x, y) => { for (const o of by.get(key(x, y)) || []) if (!o.act && !o.site && !o.solid && o.town == null) Object.assign(o, { key: 'none', tree: false, light: undefined, fruit: undefined }); };
    for (const v of VILLAGES) {
      const [vx, vy] = v.entry; m.objs.find(o => o.act === 'village' && o.village === v.id).key = 'none';
      for (const [cx0, cy0, cx1, cy1] of v.clear || []) for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) { free(x, y); for (const o of by.get(key(x, y)) || []) if (o.key === 'none' && !o.keep) o.block = false; set(m, x, y, K.PLAZA); m.height[idx(m, x, y)] = 0; }
      for (let y = vy + 1; y <= vy + 4; y++) for (let x = vx - 2; x <= vx + 2; x++) for (const o of (by.get(key(x, y)) || []).slice()) { // what can be gathered steps aside from the gate, and loose plants go
        if (!o.act) { if (!o.keep && !o.site && !o.solid && o.town == null) free(x, y); if (o.key === 'none' && !o.keep) o.block = false; continue; }
        if (o.keep || !o.uid || o.uid.startsWith('t:')) continue;
        const to = [3, -3, 4, -4].map(i => vx + i).find(x => walkable(m, idx(m, x, y)) && !by.has(key(x, y)) && !m.warps[key(x, y)] && !m.triggers[key(x, y)] && !used.has(key(x, y))); if (to) { by.set(key(to, y), [o]); used.add(key(to, y)); used.delete(key(x, y)); o.x = to; }
      }
      for (let dy = -3; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = vx + dx, y = vy + dy, k = key(x, y); if (!dy && Math.abs(dx) > 1) continue;
        free(x, y); if ([K.TALL, K.ROAD].includes(get(m, x, y))) set(m, x, y, K.GROUND);
        if (used.has(k) || m.warps[k] || m.triggers[k] || !dx && !dy) continue;
        m.objs.push({ x, y, key: 'none', scale: 1, block: true, keep: true, ...(!dy && { act: 'village', village: v.id }) });
      }
      for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = vx + dx, y = vy + dy; if (dy) for (const o of by.get(key(x, y)) || []) if (o.tree) Object.assign(o, { key: 'none', tree: false, block: false }); if (!BLOCKING.has(get(m, x, y))) set(m, x, y, K.PLAZA); }
      m.objs.push({ x: vx, y: vy, key: `vl_${v.id}`, scale: 1, block: false, keep: true, solid: true, title: v.name });
    }
  }

  /** Roads go round what was built on them: a story battle's place, a cave's rock, a village. The road leaves the footprint and
   *  gets a two-tile bend on the cheaper side, joined to both its ends. Nothing solid is added and nobody is moved, so every way stays open. */
  function bendRoads(m) {
    const shut = new Map(), at = (x, y) => idx(m, x, y);
    for (const o of m.objs) { const k = at(o.x, o.y), fixed = o.keep && o.block || o.solid || o.act && !o.tree ? 2 : 1; shut.set(k, Math.max(shut.get(k) || 0, fixed)); }
    for (const n of m.npcs) shut.set(at(n.x, n.y), 2);
    const roadish = (x, y) => m.tileRoad[at(x, y)] > 0 || get(m, x, y) === K.ROAD || get(m, x, y) === K.BRIDGE;
    // what it takes to pave a tile: nothing on a road, not at all through rock, water, a wall or a thing with a purpose
    const price = (x, y) => { const t = get(m, x, y), i = at(x, y); return roadish(x, y) || t === K.PLAZA && !shut.get(i) ? 0 : m.bmask[i] || shut.get(i) === 2 || m.warps[key(x, y)] || m.triggers[key(x, y)] || BLOCKING.has(t) && t !== K.FOREST ? 60 : t === K.FOREST ? 4 : 1; };
    const cleared = new Set(), pave = (x, y, kind, cls) => {
      const i = at(x, y); if (price(x, y) >= 60 || get(m, x, y) === K.BRIDGE) return;
      if (shut.get(i) === 1) cleared.add(i);
      if (kind === K.ROAD || ![K.ROAD, K.PLAZA].includes(get(m, x, y))) m.tiles[i] = kind; m.height[i] = 0; m.tileRoad[i] = Math.max(m.tileRoad[i], cls);
    };
    const solidAt = new Set(m.objs.filter(o => o.key === 'none' && o.keep && o.block).map(o => at(o.x, o.y)));
    const spots = [...m.places.map(p => { const big = p.size >= 1.25; return [p.x - (big ? 2 : 1), p.y - (big ? 2 : 1), p.x + (big ? 2 : 1), p.y]; }),
      ...Object.values(m.caveDoors).map(d => { const foot = (root.AVWorldCaves?.FOOT || []).filter(([a, b]) => solidAt.has(at(d.x + a, d.y + b)) || BLOCKING.has(get(m, d.x + a, d.y + b))), xs = foot.map(f => f[0]), ys = foot.map(f => f[1]), y0 = d.y + Math.min(0, ...ys), x0 = d.x + Math.min(0, ...xs), x1 = d.x + Math.max(0, ...xs);
        // the rock is drawn wider than it is solid: a tile more on each side where the road has room to move over
        const room = x => { for (let y = y0 - 1; y <= d.y + 1; y++) if (price(x, y) >= 60) return 0; return 1; };
        return [x0 - room(x0 - 3), y0, x1 + room(x1 + 3), d.y]; }),
      ...VILLAGES.map(({ entry: [x, y] }) => [x - 2, y - 3, x + 2, y - 1])];
    for (const [x0, y0, x1, y1] of spots) {
      const off = []; let cls = 0, kind = K.GROUND;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (roadish(x, y) && !m.warps[key(x, y)] && get(m, x, y) !== K.BRIDGE) off.push([x, y]);
      if (!off.length) continue;
      const above = [], street = m.tileArea[at(x0, y0)] === 2; // 2: the ruined city, whose streets lie in pavement
      for (let x = x0; x <= x1; x++) if (roadish(x, y0) && roadish(x, y0 - 1)) above.push(x);
      for (const [x, y] of off) { const i = at(x, y); cls = Math.max(cls, m.tileRoad[i]); if (get(m, x, y) === K.ROAD) { kind = K.ROAD; m.tiles[i] = street ? K.PLAZA : K.GROUND; } m.tileRoad[i] = 0; }
      cls ||= 2;
      const beside = side => (side < 0 ? [x0 - 1, x0 - 2] : [x1 + 1, x1 + 2]);
      if (above.length || off.some(([, y]) => y < y1)) { // it ran in at the back: down one side and in again at the front
        const lanes = side => {
          const [near, far] = beside(side), tiles = [], join = above.length ? above : [near];
          for (let y = y0 - 1; y <= y1 + 1; y++) tiles.push([near, y], [far, y]);
          for (let x = Math.min(near, far, ...join); x <= Math.max(near, far, ...join); x++) if (above.length) tiles.push([x, y0 - 1], [x, y0 - 2]);
          for (let x = Math.min(near, x0 + x1 >> 1); x <= Math.max(near, x0 + x1 >> 1); x++) tiles.push([x, y1 + 1]);
          return tiles;
        };
        const runs = side => { let n = 0; for (let y = y0; y <= y1; y++) if (beside(side).some(x => roadish(x, y))) n++; return n > (y1 - y0 + 1) / 2 && off.every(([x]) => (2 * x - x0 - x1) * side > 0); }; // it runs past and only clipped this side: it stays there
        const cost = side => lanes(side).reduce((sum, [x, y]) => sum + price(x, y), 0) - (runs(side) ? 1000 : 0), side = cost(-1) <= cost(1) ? -1 : 1;
        for (const [x, y] of lanes(side)) pave(x, y, kind, cls);
      } else for (let x = x0 - 1; x <= x1 + 1; x++) for (const y of [y1 + 1, y1 + 2]) pave(x, y, kind, cls); // it ran along the front: a tile further out
    }
    // loose ore and cacti on a road step to its side (what has `keep` was set there on purpose: boss rooms, rivals). They keep their uid, so what a save has taken stays taken.
    const full = new Set([...m.objs, ...m.npcs].map(o => at(o.x, o.y))), bare = (x, y) => inb(m, x, y) && !BLOCKING.has(get(m, x, y)) && !m.bmask[at(x, y)] && !full.has(at(x, y)) && !m.warps[key(x, y)] && !m.triggers[key(x, y)];
    for (const o of m.objs) if (o.block && !o.keep && ['ore', 'cactus'].includes(o.act) && roadish(o.x, o.y)) {
      let to = null, best = 1e9;
      for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) {
        const x = o.x + a, y = o.y + b, d = Math.hypot(a, b); if (d >= best || !bare(x, y) || roadish(x, y)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([c, e]) => bare(x + c, y + e))) { best = d; to = [x, y]; } // open all round, so it closes no way
      }
      if (to) { full.delete(at(o.x, o.y)); [o.x, o.y] = to; full.add(at(...to)); }
    }
    if (cleared.size) m.objs = m.objs.filter(o => !(cleared.has(at(o.x, o.y)) && (!o.act || o.tree) && !o.keep && !o.solid && o.town == null)); // a tree is cut, never moved: saves know it by its tile
  }

  function populateCardinalArea(m, c, rnd, road) {
    const { region, n, cx, cy, biome } = c;
    const theme = biome === 'volcanic' ? 'sandstone' : biome === 'crypt' || biome === 'ruins' ? 'gothic' : biome === 'highlands' ? 'log' : 'timber';
    const propKey = biome === 'volcanic' ? 'map_ember_a' : biome === 'crypt' ? 'map_abyss_a' : biome === 'ruins' ? 'o_pillar' : biome === 'marsh' ? 't_reed' : biome === 'highlands' ? 'map_frost_a' : 'map_outskirts_a';
    const center = { x: cx, y: cy };
    for (let i = 0; i < 23; i++) {
      const x = c.left + 3 + Math.floor(rnd() * 49), y = c.top + 3 + Math.floor(rnd() * 49);
      if (get(m, x, y) !== K.GROUND && get(m, x, y) !== K.TALL) continue;
      m.objs.push({ x, y, key: propKey, scale: biome === 'ruins' ? 1.4 : 1, block: biome === 'ruins' || i % 3 === 0, tree: biome === 'grove' });
    }
    const building = (bx, by, kind, label) => {
      const door = { x: bx + 2, y: by + 3 }, shop = kind === 'shop';
      m.buildings.push({ type: shop ? 'shop' : kind === 'ruin' || kind === 'ruins_entry' ? 'ruin' : 'owhouse', name: label, x: bx, y: by, w: 5, d: 4, door, theme, wallH: shop ? 24 : 20, noDoor: kind === 'ruin', sign: shop ? 'sign_item' : null });
      for (let y = by; y < by + 4; y++) for (let x = bx; x < bx + 5; x++) { m.bmask[idx(m, x, y)] = 1; m.tiles[idx(m, x, y)] = K.GROUND; }
      m.objs = m.objs.filter(o => o.x < bx - 1 || o.x > bx + 5 || o.y < by - 1 || o.y > by + 4);
      for (let y = Math.min(door.y + 1, cy - 1); y <= Math.max(door.y + 1, cy - 1); y++) road(door.x, y);
      const approachY = door.y < cy ? cy - 1 : cy + 1;
      for (let x = Math.min(door.x, cx); x <= Math.max(door.x, cx); x++) road(x, approachY);
      m.objs = m.objs.filter(o => !((o.x === door.x && o.y > door.y && o.y < cy) || (o.y === approachY && o.x >= Math.min(door.x, cx) && o.x <= Math.max(door.x, cx))));
      if (kind !== 'ruin') m.warps[key(door.x, door.y)] = { to: `int:${region.region}:${kind === 'ruins_entry' ? 'ruin' : shop ? 'sgeneral' : 'house0'}:${door.x}:${door.y}`, x: 7, y: 10, dir: 'up' };
    };
    if (n % 3 === 0 && !(biome === 'ruins' && n % 2 === 0)) building(cx - 14, cy - 12, 'house', `${region.areas[n]} House`);
    if (n === 2 || n === 7) building(cx + 8, cy - 12, 'shop', `${region.label} Supply Shop`);
    if (region.id === 'east' && n === 4) {
      building(cx + 8, cy - 12, 'shop', 'Azure Port Market');
      building(cx - 14, cy - 12, 'house', 'Harbor House');
      building(cx + 8, cy + 5, 'house', 'Dockside House');
      m.objs.push({ x: cx - 7, y: cy + 6, key: 'sign_item', scale: 1, block: false });
    }
    if (region.id === 'west' && (n === 1 || n === 4)) {
      for (let y = cy + 5; y <= cy + 17; y += 3) for (let x = cx + 9; x <= cx + 20; x++) {
        if (get(m, x, y) === K.GROUND || get(m, x, y) === K.TALL) { set(m, x, y, K.TALL); if (x % 4 === 0) m.objs.push({ x, y, key: 't_hay', scale: 0.8, block: false }); }
      }
      m.objs.push({ x: cx + 8, y: cy + 4, key: 't_signpost', scale: 1, block: false });
    }
    if (biome === 'ruins') {
      building(cx + 8, cy + 7, 'ruin', 'Collapsed Hall');
      if (n % 2 === 0) building(cx - 14, cy - 12, 'ruins_entry', 'Ruined Archive');
    }
    if (region.id === 'north' && n === 2 || region.id === 'south' && n === 7) {
      const id = region.id === 'north' ? 'volcano_cave' : 'crypt_cave', x = cx, y = cy + 11;
      road(x, y); m.warps[key(x, y)] = { to: `cave:${id}`, x: 27, y: 52, dir: 'up' };
      m.caveDoors[id] = { x, y }; m.objs.push({ x, y, key: 'cave_door', scale: 1.08, block: false, door: true, keep: true });
    }
    m.routes.push({ ...center, name: region.areas[n], level: BIOME_DIFFICULTY[biome]?.minLevel || D.REGIONS[region.region].minLevel, dx: region.id === 'west' ? -1 : region.id === 'east' ? 1 : 0, dy: region.id === 'north' ? -1 : region.id === 'south' ? 1 : 0 });
    if (n % 2 === 0) m.npcs.push({ id: `cardinal:${region.id}:${n}`, x: cx + 5, y: cy + 1, home: { x: cx + 5, y: cy + 1 }, key: biome === 'crypt' ? 'npc_oldman' : 'npc_villager', name: 'Traveler', lines: [`Welcome to ${region.areas[n]}. The creatures here start around level ${BIOME_DIFFICULTY[biome]?.minLevel || D.REGIONS[region.region].minLevel}.`], wander: 1 });
  }

  const SCOUTING = [
    ['Scout the Woodlands', [
      ['Notches on the trail', 'The double cuts are Willowmere patrol marks. A fresh third cut points away from the road. Someone wants travelers to take the old logging path.'],
      ['Old survey line', 'A survey nail sits flush with the packed earth. Before the road was laid, Willowmere’s surveyors used iron nails to mark the line above their supply shelters.'],
    ]],
    ['Mark the Desert Road', [
      ['Water tally', 'Three short grooves beside a cup mark mean a caravan can draw three skins at the next well. A fourth groove has been scratched out.'],
      ['Buried guide stone', 'Only the tip of the guide stone shows above the drift. The old road bent toward the oasis here so laden carts could avoid the soft sand.'],
    ]],
    ['Check the Frost Trail', [
      ['Red trail cord', 'Travelers from Rimehold tie red cord at knee height. In a whiteout, following the knots gets you down the slope without crossing the ice.'],
      ['Ice gauge', 'The top notch is still dry. The melt has slowed this week, and the trail hollow should stay firm through the next crossing.'],
    ]],
    ['Survey the Neon District', [
      ['Field junction', 'A hot copper lead runs beneath the pavement. Neon Harbor used to power its quay from this branch before the district put up its first towers.'],
      ['Painted circuit mark', 'The blue loop is a maintenance mark for the old lighting circuit. Most of the feeds are dead, but one still runs toward the waterfront.'],
    ]],
    ['Patrol the Graveyard', [
      ['Iron lantern hook', 'The hook is polished on the inside. Gloamhaven’s caretakers still hang a lamp here when they make the evening rounds.'],
      ['Fresh memorial ribbon', 'Someone tied the ribbon with a sailor’s knot. The quiet path between the graves doubles as a route home for families from the coast.'],
    ]],
    ['Trace the Rift', [
      ['Split paving stone', 'The two halves ring at different pitches when tapped. Starfall’s masons used paired stones to hear a rift opening before they could see it.'],
      ['Clockless inscription', 'The last line reads “Count the shadows, not the hours.” The eastern shadow points back toward the sanctum even as the light shifts.'],
    ]],
  ];
  // NPC lines in offer, progress, and turn-in order.
  const SCOUTING_DIALOGUE = [
    [
      'I’ve got a patrol short a pair of boots. Look at the trail notches and the old survey line north of Willowmere, then tell me who’s been using the woods.',
      'Look for fresh cuts among the old trail marks. The survey line is farther out. From eye level you might even see the latch of an old supply hatch.',
      'Fresh cuts beside the logging trail and a nail on the old survey line. That gives my patrol two places to start. Thanks for walking it.',
    ],
    [
      'Caravans coming from the oasis have started missing the water stops. Read the water tally and check the guide stone so we can mark the safe road again.',
      'Check the number of grooves on the tally and which way the guide stone used to point. A wrong turn means running short of water.',
      'Three skins at the next well, and the old road curves toward the oasis. I’ll have the next caravan follow your marks.',
    ],
    [
      'I haven’t had a trail report since the melt started. Check the red cord and read the ice gauge before I put people on the path.',
      'Look at the cord first if the snow comes down. The upper notch on the gauge tells me whether the trail hollow is still firm.',
      'The top notch stayed dry? Good. I can leave the lower trail open until the weather turns again.',
    ],
    [
      'The old street lights have been flickering. Check the field junction and the circuit mark outside town. I need to tell the repair crew which branch is still powered.',
      'Read the paint by the circuit and look at where the copper runs. The quay crew can trace the rest once they know which branch to follow.',
      'So one feed still runs to the waterfront. I’ll send a crew along the old branch and tell them which junction to isolate.',
    ],
    [
      'We’ve seen fresh signs of visitors near the graves. Look at the lantern hook and the memorial ribbon. I’d like to know whether it’s caretakers or somebody lost.',
      'Check whether someone still uses the lamp hook. Whatever the ribbon tells you, leave it where you find it.',
      'Caretakers still make the rounds, and families are taking the quiet path. I’ll keep the lamps lit a little longer for them.',
    ],
    [
      'Our measurements disagree near the rift. Check the split stone and read the old inscription before we send another pilgrim up there.',
      'Listen to both halves of the stone and pay attention to the shadows near the inscription. You can’t count on a clock up there.',
      'Two notes from the stone and a shadow back toward town. I’ll tell the pilgrims to follow the shadow line home.',
    ],
    [
      'A caravan asked me where it could refill. Check the old copper plate and look for the spare well pulley before I send them down the well road.',
      'The plate should show a bucket and two arrows. If the pulley is still wrapped, it’ll be fit to use.',
      'That’s our old public well plate, and the pulley still fits. I’ll walk the caravan out myself.',
    ],
    [
      'Our supply sled is late reporting in. Check its runner grooves and the pitch blaze outside Pinewatch. I want to know whether it stayed on the road.',
      'Look at how deep the runners cut. Then check whether somebody renewed the pitch blaze after the snowfall.',
      'Shallow tracks and fresh pitch. The sled stayed on a firm stretch and someone’s still tending the marks.',
    ],
    [
      'The city wants us to reopen the freight approach. Check the old curb anchors and find my violet survey cord. I’ll make another pass with the crew after your report.',
      'Tell me which anchors hold and where the new line bends around the wash. The last thing I want is a loaded cart sliding down there.',
      'Two loose bolts and a clear line around the wash. That’s enough to start the work. I’ll bring a wrench for the curb.',
    ],
    [
      'The last lamp on the road has been going out early. Check my spare wick and the low bracket. People coming home after dusk rely on that light.',
      'See if anyone opened the wick bundle, and tell me whether the bracket still has a place for the lamp.',
      'Someone used a wick already. I’ll take fresh oil and light the low lamp before the evening walk home.',
    ],
    [
      'Couriers have been missing Skyrest in the mist. Check the wind chimes and the old rest mark. I’d like to know what they can still hear or see from the road.',
      'Listen for a missing chime and see whether the hand on the mile plate is still legible.',
      'I’ll replace the missing chime and clean the rest mark. That should give the next rider enough to find us.',
    ],
  ];
  const GATE_LINES = [
    'Most folks use my gate to reach the north road. If you’re headed into the woods, come back before the lanterns burn down.',
    'I open the gate early so the caravans can get out before the sand heats up.',
    'Wipe the snow from your boots before you go inside. The innkeeper will thank you.',
    'The dock gates stay busy after dark. Give the freight crews room to turn their carts.',
    'Follow the lamps if the mist comes in. There’s a stretch of old road where all the stones look alike.',
    'Touch the gatepost for luck if you like. Most pilgrims do, even the ones who say they don’t.',
  ];

  function sideQuests(m) {
    const occupied = new Set([...m.objs, ...m.npcs].map(o => key(o.x, o.y)));
    const reserved = new Set();
    return m.pois.map((poi, ri) => {
      const [name, clues] = SCOUTING[ri];
      const queue = [{ x: poi.outside.x, y: poi.outside.y, distance: 0 }];
      const seen = new Set([key(poi.outside.x, poi.outside.y)]), candidates = [];
      for (let i = 0; i < queue.length; i++) {
        const { x, y, distance } = queue[i], tile = get(m, x, y), loc = key(x, y);
        if (distance >= 6 && distance <= 26 && [K.ROAD, K.GROUND, K.PLAZA].includes(tile) && !occupied.has(loc) && !reserved.has(loc)) candidates.push({ x, y, distance });
        if (distance >= 26) continue;
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
          const nx = x + dx, ny = y + dy, pos = key(nx, ny);
          if (!inb(m, nx, ny) || seen.has(pos) || m.regionAt(nx, ny) !== ri || !walkable(m, idx(m, nx, ny)) || m.warps[pos] || m.triggers[pos] || occupied.has(pos)) continue;
          seen.add(pos); queue.push({ x: nx, y: ny, distance: distance + 1 });
        }
      }
      const points = [];
      for (const [i, desired] of [9, 18].entries()) {
        const candidate = candidates.filter(p => points.every(q => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) >= 4))
          .sort((a, b) => Math.abs(a.distance - desired) - Math.abs(b.distance - desired))[0];
        if (!candidate) break;
        const [label, lore] = clues[i];
        points.push({ x: candidate.x, y: candidate.y, label, lore }); reserved.add(key(candidate.x, candidate.y));
      }
      return { name, location: TOWNS[ri].name, giver: 'Gatekeeper', returnAt: poi.town, points, gold: 60 + ri * 35, dialogue: SCOUTING_DIALOGUE[ri] };
    });
  }

  /** Overworld sites for one region's quests, by walking distance from its town gate. Region 0 must keep giving
   *  Willowmere's quests the same tiles, because players carry those quests in their saves. */
  function willowmereWorldSites(m, ri) {
    const content = root.AVWillowmere;
    if (!content) return [];
    const occupied = new Set([...m.objs, ...m.npcs, ...m.ladders].map(p => key(p.x, p.y)));
    const reserved = [...m.sideQuests[ri].points];
    const { x, y } = m.pois[ri].outside;
    const queue = [{ x, y, distance: 0 }], seen = new Set([key(x, y)]);
    const candidates = [];
    for (const point of queue) {
      const { x, y, distance } = point;
      const tile = get(m, x, y);
      if (distance >= 5 && [K.ROAD, K.GROUND, K.PLAZA].includes(tile)) candidates.push(point);
      if (distance >= 46) continue;
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
        const nx = x + dx, ny = y + dy, loc = key(nx, ny);
        if (seen.has(loc) || !inb(m, nx, ny) || m.regionAt(nx, ny) !== ri ||
            !walkable(m, idx(m, nx, ny)) || m.warps[loc] || m.triggers[loc] || occupied.has(loc)) continue;
        seen.add(loc);
        queue.push({ x: nx, y: ny, distance: distance + 1 });
      }
    }
    const sites = [];
    for (const [id, quest] of content.entries) quest.objectives.forEach((objective, index) => {
      if ((content.givers[quest.giver].region || 0) !== ri) return;
      if (objective.at) {
        const { x, y } = sites.find(s => s.id === objective.at[0] && s.index === objective.at[1]);
        sites.push({ id, index, x, y }); return;
      }
      if (objective.distance == null) return;
      const point = candidates.reduce((best, candidate) => {
        const offset = Math.abs(candidate.distance - objective.distance);
        if (best && offset >= Math.abs(best.distance - objective.distance)) return best;
        const separated = reserved.every(p => Math.abs(p.x - candidate.x) + Math.abs(p.y - candidate.y) >= 4);
        return separated ? candidate : best;
      }, null);
      if (!point) throw new Error(`No world site for ${id} objective ${index}`);
      reserved.push(point);
      sites.push({ id, index, x: point.x, y: point.y });
    });
    return sites;
  }

  function addQuestGivers(m) {
    const content = root.AVWillowmere;
    if (!content) return;
    for (const [id, giver] of Object.entries(content.givers)) {
      if ((giver.map || 'town:0') !== m.id) continue;
      const npc = m.npcs.find(n => n.id === giver.npc);
      if (npc) npc.quest = id;
      else m.npcs.push({
        id: `willowmere:${id}`, x: giver.x, y: giver.y, home: { x: giver.x, y: giver.y },
        key: giver.sprite, name: giver.name, quest: id, lines: giver.lines, wander: 0,
      });
    }
    m.willowmereSites = [];
    for (const [id, quest] of content.entries) {
      if ((content.givers[quest.giver].map || 'town:0') !== m.id) continue;
      if (quest.start) m.willowmereSites.push({ id, index: -1, x: quest.start.x, y: quest.start.y });
      quest.objectives.forEach((point, index) => {
        if (point.x != null) m.willowmereSites.push({ id, index, x: point.x, y: point.y });
      });
    }
  }

  /** Building doors that open onto a sealed band or wall stay decorative. */
  function pruneDoors(m) {
    const W = m.w, N = W * m.h, reach = new Uint8Array(N), ob = new Uint8Array(N);
    for (const o of m.objs) if (o.block) ob[o.y * W + o.x] = 1;
    const pass = i => (!BLOCKING.has(m.tiles[i]) || m.tiles[i] === K.GATE) && !m.bmask[i] && !ob[i];
    const steps = GEO.flood(W, m.h, [m.spawn.y * W + m.spawn.x], pass); for (let i = 0; i < N; i++) if (steps[i] >= 0) reach[i] = 1;
    for (const b of m.buildings) {
      if (b.noDoor) continue;
      const below = (b.door.y + 1) * W + b.door.x;
      if (!reach[below]) { b.noDoor = true; delete m.warps[key(b.door.x, b.door.y)]; }
    }
  }

  /** Trees along walkable edges can be searched (rpg_class tree searching). */
  function finishTrees(m) {
    const W = m.w;
    for (const o of m.objs) {
      if (!o.tree) continue;
      const i = o.y * W + o.x;
      const edge = [i - 1, i + 1, i - W, i + W].some(j => j >= 0 && j < m.tiles.length && !BLOCKING.has(m.tiles[j]) && !m.bmask[j]);
      if (edge) { o.act = o.fruit ? 'fruit' : 'tree'; o.uid = `t:${m.id}:${o.x}:${o.y}`; o.search = true; }
    }
  }

  /** A tree that is only scenery: towns, portal worlds and deep woods. finishTrees gives the others something to do. */
  const TREE_ART = new Set(['map_outskirts_a', 'map_outskirts_e', 'map_frost_a']);
  const sceneryTree = o => !o.act && !!(o.tree || TREE_ART.has(o.key));

  function placeRivals(m, points) {
    const R = D.REGIONS;
    for (const p of points) {
      const reg = R[p.region];
      const tpl = reg.enemies[(p.r * 7 + p.c) % reg.enemies.length];
      m.objs.push({ x: p.x, y: p.y, key: tpl.sprite || `en_${tpl.name}`, scale: 1.5, block: true, act: 'rival', uid: `rival:${p.area}:${p.r}:${p.c}`, rival: { region: p.region, enemy: tpl.name, boost: (m.levelBoost || 0) + 2 }, flipX: true, keep: true });
    }
  }
  function scatter(m, rnd, ok, opts = {}) {
    const tag = opts.tag || '', inLand = opts.inLand || (() => true);
    const occupied = new Set([...m.objs.map(o => key(o.x, o.y)), ...m.npcs.map(n => key(n.x, n.y)), ...Object.keys(m.warps), ...Object.keys(m.triggers)]);
    const spot = () => { for (let t = 0; t < 400; t++) { const x = 2 + Math.floor(rnd() * (m.w - 4)), y = 2 + Math.floor(rnd() * (m.h - 4)); const k = get(m, x, y); if ((k === K.GROUND || k === K.TALL) && !m.bmask[idx(m, x, y)] && !occupied.has(key(x, y)) && ok(x, y)) { occupied.add(key(x, y)); return [x, y]; } } return null; };
    // Wildlife comes from AVData.WILDLIFE by biome; the old per-biome lists are the fallback.
    const wildFor = { outskirts: ['w_deer', 'w_rabbit', 'w_fox'], ember: ['w_snake', 'w_scorpion'], frost: ['w_deer', 'w_rabbit'], storm: ['npc_cat', 'npc_dog'], abyss: ['w_bat', 'w_snake'], rift: ['w_fox'], cave: ['w_bat'] };
    const WL = (D && D.WILDLIFE) || {}, F = (D && D.FIELD) || { wildPerLand: 700, digPerLand: 900 };
    const speciesFor = b => { const l = Object.keys(WL).filter(s => WL[s].biomes.includes(b)); return l.length ? l : null; };
    const land = m.tiles.reduce((a, t, i) => a + ((t === K.GROUND || t === K.TALL) && inLand(i % m.w, Math.floor(i / m.w)) ? 1 : 0), 0);
    const nWild = Math.round(land / F.wildPerLand), nLoot = Math.round(land / 600), nDig = Math.round(land / F.digPerLand);
    for (let i = 0; i < nWild; i++) {
      const s2 = spot(); if (!s2) break;
      const b = m.biomeAt(s2[0], s2[1]), sp = speciesFor(b) || speciesFor('outskirts');
      let species = null, k;
      if (sp) { species = sp[Math.floor(rnd() * sp.length)]; k = WL[species].key; } else { const list = wildFor[b] || wildFor.outskirts; k = list[Math.floor(rnd() * list.length)]; }
      m.npcs.push({ id: `${tag}wild${i}`, x: s2[0], y: s2[1], home: { x: s2[0], y: s2[1] }, key: k, species, name: '', lines: [], wander: 3, animal: true, act: 'hunt', uid: `${m.id}:${tag}wild${i}` });
    }
    // Dirt mounds for the shovel; they refill when you rest at an inn (like ore).
    for (let i = 0; i < nDig; i++) { const s2 = spot(); if (!s2) break; m.objs.push({ x: s2[0], y: s2[1], key: 'o_dig', scale: 1, block: true, act: 'dig', regrow: true, uid: `${m.id}:${tag}dig${i}` }); }
    const lootKinds = [['o_coins', 'coins'], ['o_coins', 'coins'], ['o_purse', 'purse'], ['o_sack', 'sack'], ['o_backpack', 'pack']];
    if (opts.loot !== false) for (let i = 0; i < nLoot; i++) { const s2 = spot(); if (!s2) break; const [k, act] = lootKinds[Math.floor(rnd() * lootKinds.length)]; m.objs.push({ x: s2[0], y: s2[1], key: k, scale: 1, block: true, act, uid: `${m.id}:loot${i}` }); }
  }

  // ==========================================================================
  //  Caves (Large Tunnel, Crystal Caverns, Mountain Mines, Desert Vault)
  // ==========================================================================
  const caveCache = {};
  /** Rocks that hold ore look like it: each old plain rock gets a kind and its picture (js/cave_props.js). Same rock, same kind, every time. */
  function showOre(m) {
    const kinds = root.AVWorldCaves?.OLD_ORE[m.id.slice(5)] || ['iron', 'copper', 'iron']; if (!root.AVWorldCaves) return;
    let n = 0;
    for (const o of m.objs) if (!o.ore && (o.act === 'ore' || o.act === 'crystal')) { o.ore = o.act === 'crystal' ? 'crystal' : kinds[n++ % kinds.length]; o.key = `ore_${o.ore}`; o.scale = Math.min(1.2, o.scale); o.light = undefined; }
  }
  function cave(id) {
    if (caveCache[id]) return caveCache[id];
    const def = CAVES[id];
    if (def.at) {
      const rnd = mulberry(5200 + Object.keys(CAVES).indexOf(id) * 97), m = root.AVWorldCaves.build(id, { K, makeMap, set, get, idx, key, rnd, BI });
      placeRivals(m, m.combat); scatter(m, rnd, (x, y) => root.AVWorldCaves.roomy(m, x, y, { K, get }));
      return (caveCache[id] = m);
    }
    const ow = overworld();
    const N = AREA_TILES;
    const m = makeMap(`cave:${id}`, N, N, { name: def.name, kind: 'cave', biome: def.biome || 'cave' });
    m.kind = 'cave'; m.region = def.region; m.levelBoost = def.boost; m.encounters = true;
    m.tileBiome = new Uint8Array(N * N).fill(BI.cave); m.tileRegion = new Uint8Array(N * N).fill(def.region);
    m.combat = []; m.caveDoors = {};
    m.biomeAt = () => def.biome || 'cave'; m.regionAt = () => def.region;
    const G = gridOf(id);
    const so = standingOn(G.grid);
    const rnd = mulberry(900 + id.length * 31);
    realize(m, CELLS, CELLS, (cx, cy) => ({ e: G.grid[cy][cx], ak: id, areaId: 0, region: def.region, base: 'cave', so, dirtIsRoad: false, r: cy, c: cx }), rnd, { cave: true, seed: id.length * 7, clampWarp: true });
    if (def.biome) m.tileBiome.fill(BI[def.biome]);
    // torches on walls next to the floor
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (get(m, x, y) === K.CLIFF && !BLOCKING.has(get(m, x, y + 1)) && rnd() < 0.06) m.objs.push({ x, y, key: 'o_sconce', scale: 1, block: true, light: LIGHT_KEYS.o_sconce, onCliff: true });
    // A floor ladder connects the two cave levels. Keep their original arrival lanes.
    const exitCol = 5 * S + 2;
    const carveV = (y1, y2) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (const x of [exitCol - 1, exitCol, exitCol + 1]) { if (BLOCKING.has(get(m, x, y))) set(m, x, y, K.GROUND); m.objs = m.objs.filter(o => !(o.x === x && o.y === y && !o.keep)); } };
    carveV(N - 7, N - 1);
    if (def.down) ladder(m, exitCol, N - 2, CAVES[def.down].name, `cave:${def.down}`, exitCol, 2, 'down', 'up');
    else {
      const d = ow.caveDoors[id];
      for (const x of [exitCol - 1, exitCol, exitCol + 1]) m.warps[key(x, N - 1)] = { to: 'world', x: d.x, y: d.y + 1, dir: 'down' };
    }
    if (def.up) { carveV(0, 6); ladder(m, exitCol, 1, CAVES[def.up].name, `cave:${def.up}`, exitCol, N - 3, 'up', 'down'); }
    placeRivals(m, m.combat);
    m.spawn = { x: exitCol, y: N - 3 };
    const targets = [];
    for (const l of m.ladders) targets.push({ x: l.x, y: l.y });
    for (const k2 of Object.keys(m.warps)) { const [x, y] = k2.split(',').map(Number); targets.push({ x, y, adjacent: true }); }
    for (const o of m.objs) if (o.act) targets.push({ x: o.x, y: o.y, adjacent: true });
    for (const n of m.npcs) targets.push({ x: n.x, y: n.y, adjacent: true });
    for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) if (PASSABLE_EMOJI.has(G.grid[cy][cx])) targets.push({ x: cx * S + 2, y: cy * S + 2 });
    ensureReachable(m, m.spawn, targets, null);
    scatter(m, rnd, () => rnd() < 0.5);
    showOre(m);
    caveCache[id] = m;
    return m;
  }

  function cellar(id) {
    if (caveCache[id]) return caveCache[id];
    const survey = id === 'survey_cache', m = makeMap(`cave:${id}`, 17, 12, {
      name: survey ? 'Woodlands Survey Cache' : 'Willowmere Inn Cellar', kind: 'cave', biome: 'cave', outdoor: false,
    });
    m.region = 0; m.levelBoost = 0; m.biomeAt = () => 'cave';
    if (!survey) { m.roomStyle = 'cellar'; m.floorStyle = 'stone'; }
    m.tiles.fill(K.CLIFF);
    m.height.fill(2);
    for (const [left, top, width, depth] of [[1, 6, 5, 5], [4, 8, 6, 2], [8, 2, 3, 8], [9, 1, 7, 5], [12, 5, 4, 5]]) {
      for (let y = top; y < top + depth; y++) for (let x = left; x < left + width; x++) {
        set(m, x, y, K.FLOOR);
        m.height[idx(m, x, y)] = 0;
      }
    }
    m.spawn = { x: 3, y: 9 };
    if (survey) {
      const source = overworld().ladders.find(l => l.discovery === 'woodlands-hatch');
      ladder(m, 3, 10, 'Damp Woodlands', 'world', source.x, source.y, 'down', 'up');
    } else ladder(m, 3, 10, 'Willowmere Inn', 'int:0:inn', 11, 9, 'up', 'up');
    m.objs.push({ x: 14, y: 3, key: 'f_chest', scale: 1, block: true, act: 'chest', uid: `${id}:chest` },
      { x: 5, y: 8, key: 't_torch', scale: 1, block: false, light: '#ffb268' },
      { x: 10, y: 3, key: 't_torch', scale: 1, block: false, light: '#ffb268' },
      { x: 13, y: 8, key: survey ? 'o_crystal' : 'f_barrel', scale: 1, block: true, light: survey ? '#a7a3ff' : null });
    return (caveCache[id] = m);
  }

  // ==========================================================================
  //  Towns
  // ==========================================================================
  const BUILDINGS = [
    { type: 'inn', name: 'Inn', x: 2, y: 3, w: 7, d: 4, sign: 'sign_inn' },
    { type: 'item', name: 'Item Shop', x: 12, y: 3, w: 8, d: 4, sign: 'sign_item' },
    { type: 'arcana', name: 'Arcana', x: 23, y: 3, w: 7, d: 4, sign: 'ui_scroll' },
    { type: 'dojo', name: 'Dojo', x: 2, y: 12, w: 7, d: 5, sign: 'fx_SWORD' },
    { type: 'guild', name: 'Guild Hall', x: 23, y: 12, w: 7, d: 5, sign: 'sign_guild' },
    { type: 'house', name: 'House', x: 3, y: 20, w: 5, d: 3, sign: null, house: 0 },
    { type: 'house', name: 'House', x: 24, y: 20, w: 5, d: 3, sign: null, house: 1 },
  ];
  const TOWN_TILES = { '.': K.GROUND, T: K.GROUND, '#': K.PLAZA, '-': K.ROAD, '=': K.BRIDGE, '~': K.WATER, h: K.GROUND };
  const ANIMAL_LINES = { npc_cat: 'Mrrp.', npc_dog: 'Woof!', npc_chicken: 'Bawk!', npc_sheep: 'Baa.' };
  const EXAMINE_NAMES = { copperwell: 'The Copper Well', pots: 'Mina’s Jars', fire: 'The Watch Fire', mittens: 'The Mitten Post', marker: 'The Three Knocks', ducks: 'The Teapot Ducks', lowlamp: 'The Low Lamp', oil: 'Bess’s Barrels', chimes: 'The High Road Chimes', parcels: 'Parcels', telescope: 'The Long Telescope', buttons: 'Nim’s Jars', globe: 'Star Globe', chart: 'Tonight’s Sky', lens: 'Cass’s Bench', steps: 'Dov’s Practice Step', breakfast: 'Pilgrims’ Breakfast', onions: 'A Crate of Onions', sundial: 'Sundial', crypt: 'The Bellringers’ Crypt', ribbontree: 'The Ribbon Tree', raven: 'A Raven', grave: 'A Kept Grave', stones: 'Eleven Stones', barrow: 'Flower Barrow', pumpkins: 'Pumpkins', carving: 'Pell’s Bench', bread: 'Nan Tully’s Table', signpost: 'Signpost', mailbox: 'Mailbox', stall: 'Market Stall', stall2: 'Market Stall', landmark: 'Fountain', board: 'Notice Board', well: 'Old Well', kiln: 'Ilya’s Kiln', cloths: 'Damp Cloths', camels: 'Resting Camels', broth: 'Brynja’s Broth', fish: 'Tove’s Stall', lamp: 'Brynja’s Lamp', sled: 'Red Sled', snowman: 'Liv’s Snowman', goat: 'A Goat', cords: 'Trail Cords', blocks: 'Lake Ice', icefish: 'Ice Fish', noodle: 'Noodle Stall', records: 'Record Stall', vending: 'Vending Machines', winch: 'Old Winch', step: 'Moss’s Step', radios: 'Sook’s Radios', salvage: 'Imani’s Finds', speaker: 'Club Speakers', trawler: 'Moored Trawler', bells: 'Camel Bells', willow: 'The Willow', garden: 'Bram’s Turnips', clockWest: 'West Clock', clockEast: 'East Clock' };
  /** Townspeople, animals and the gatekeeper, shared by every main town. */
  function addTownsfolk(m, ri, people, animals, gate) {
    const T = TOWNS[ri];
    T.lines.forEach(([name, spr, ...lines], i) => {
      const [x, y] = people[i % people.length];
      m.npcs.push({ id: `t${ri}n${i}`, x, y, home: { x, y }, key: spr, name, lines, wander: name.startsWith('Guard') ? 0 : 2 });
    });
    m.npcs.push({ id: `t${ri}gate`, ...gate, home: { ...gate }, key: 'npc_guard', name: 'Gatekeeper', quest: ri, lines: [`Welcome to ${T.name}. Leave through the ${m.exitNorth ? 'north' : 'south'} road to reach the wilds.`, GATE_LINES[ri]], wander: 0 });
    T.animals.forEach((k, i) => { const [x, y] = animals[i]; m.npcs.push({ id: `t${ri}a${i}`, x, y, home: { x, y }, key: k, name: '', lines: [ANIMAL_LINES[k] || '...'], wander: 3, animal: true }); });
  }
  /** A waystone: `arrive` is the tile a traveler steps out on. */
  function addWaystone(m, { x, y, arrive }) {
    m.waystone = { x, y, arrive: { x: arrive[0], y: arrive[1] } };
    m.objs.push({ x, y, key: 'tp_waystone', scale: 1.625, block: true, act: 'waystone', name: 'Waystone', light: '#7ef0d0' });
  }
  const readable = (home, id) => id ? { act: 'examine', examine: `${home}:${id}`, name: EXAMINE_NAMES[id] } : {};
  /** Build a main town from its drawn layout (js/town_layouts.js). */
  function layoutTown(ri, L) {
    const T = TOWNS[ri], biome = REGION_IDS[ri];
    const m = makeMap(`town:${ri}`, L.grid[0].length, L.grid.length, { biome, name: T.name, kind: 'town', theme: T.theme });
    m.biomeAt = () => biome;
    m.region = ri; m.exitNorth = false; m.paving = L.paving; m.fences = L.fences; m.openSouth = L.openSouth; m.surround = L.surround; if (L.waterBiome) m.waterBiome = L.waterBiome;
    if (ri === 3) m.music = D.MUSIC.biome.storm;
    const rnd = mulberry(900 + ri), border = OW_DECO[biome].trees;
    L.grid.forEach((row, y) => [...row].forEach((c, x) => {
      set(m, x, y, TOWN_TILES[c]);
      m.variant[idx(m, x, y)] = Math.floor(rnd() * 4);
      if (c === 'h') m.objs.push({ x, y, key: L.hedge, scale: 1, block: true });
      if (c === 'T') m.objs.push({ x, y, key: border[(x + y) % 2], scale: 2, block: true, light: (y === 1 || y === m.h - 2) && x % 4 < 2 ? LIGHT_KEYS[border[(x + y) % 2]] : undefined });
    }));
    for (const x of [15, 16]) m.warps[key(x, m.h - 1)] = { to: 'world', town: ri };
    const used = new Set(m.objs.map(o => key(o.x, o.y)));
    const names = Object.fromEntries([...BUILDINGS, CLUB].map(b => [b.type, b]));
    for (const plan of L.buildings) {
      const b = { name: names[plan.type].name, sign: names[plan.type].sign, ...plan };
      const door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.d - 1 };
      m.buildings.push({ ...b, door, wallH: b.type === 'house' ? 22 : 28 });
      m.warps[key(door.x, door.y)] = { to: `int:${ri}:${b.type}${b.house ?? ''}`, x: 7, y: 10, dir: 'up', building: b.type };
      for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) used.add(key(x, y));
      for (let y = door.y + 1; get(m, door.x, y) === K.GROUND; y++) set(m, door.x, y, K.PLAZA);
    }
    const prop = (x, y, k, scale = 1, block = 1, extra = {}) => { m.objs.push({ x, y, key: k, scale, block: !!block, light: LIGHT_KEYS[k], ...extra }); used.add(key(x, y)); };
    const mark = L.landmark;
    mark.blocks.forEach(([x, y], i) => prop(x, y, i ? 'none' : mark.key, i ? 1 : mark.scale, 1, { ...readable(ri, mark.examine), name: mark.name, ...(i ? {} : { dx: mark.dx, light: mark.light }) }));
    for (const [x, y, k, scale, block, examine, extra] of L.props) prop(x, y, k, scale, block, { ...readable(ri, examine), ...extra });
    addWaystone(m, L.waystone); used.add(key(L.waystone.x, L.waystone.y));
    // Loose scenery keeps clear of paving, doors, people, quest sites and the spot travelers arrive on.
    const content = root.AVWillowmere, keep = new Set([...L.people, ...L.animals, L.waystone.arrive].map(([x, y]) => key(x, y)));
    if (content) for (const [, quest] of content.entries) if (content.givers[quest.giver].map === m.id) for (const o of quest.objectives) if (o.x != null) keep.add(key(o.x, o.y));
    const soft = (x, y) => get(m, x, y) === K.GROUND;
    for (let y = 2; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      if (!L.scatter.length || !soft(x, y) || used.has(key(x, y)) || keep.has(key(x, y))) continue;
      const roll = rnd(), pickOne = L.scatter[Math.floor(rnd() * L.scatter.length)];
      if (roll < L.density && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => soft(x + dx, y + dy) && !used.has(key(x + dx, y + dy)))) prop(x, y, ...pickOne);
    }
    addTownsfolk(m, ri, L.people, L.animals, { x: 17, y: m.h - 2 });
    m.spawn = { x: 15, y: m.h - 3 };
    addQuestGivers(m);
    return m;
  }

  /** Tiles of a map that can be walked to from its spawn: no blocking tiles, props, buildings or warps on the way. */
  function reachable(m) {
    const shut = new Set(m.objs.filter(o => o.block).map(o => key(o.x, o.y)));
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) shut.add(key(x, y));
    const seen = new Set([key(m.spawn.x, m.spawn.y)]), queue = [m.spawn];
    for (const { x, y } of queue) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (!inb(m, nx, ny) || seen.has(k) || shut.has(k) || m.warps[k] || BLOCKING.has(get(m, nx, ny))) continue;
      seen.add(k); queue.push({ x: nx, y: ny });
    }
    return seen;
  }
  /** Portal maps have parts that only a ferry or a stair joins, so a save there never goes back to the spawn. If someone or
   *  something from a world quest now stands on the saved tile, the player takes the nearest free one. */
  function stepAside(m, x, y) {
    const taken = new Set([...m.npcs, ...m.objs.filter(o => o.block)].map(o => key(o.x, o.y)));
    if (!taken.has(key(x, y))) return { x, y };
    const free = (tx, ty) => inb(m, tx, ty) && !taken.has(key(tx, ty)) && !m.warps[key(tx, ty)] && !BLOCKING.has(get(m, tx, ty)) &&
      !m.buildings.some(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.d);
    for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) === r && free(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    }
    return { x: m.spawn.x, y: m.spawn.y };
  }
  /** Where a saved position should load. Town layouts change between versions, so a spot that is now inside a wall,
   *  a prop or the water moves to the nearest tile that can still walk to the gate. Other maps are left alone. */
  function safeSpot(m, x, y) {
    if (m.id === 'world') return safeWorldSpot(m, x, y);
    if (!Number.isInteger(x) || !Number.isInteger(y)) return { x, y };
    if (m.worldQuestsPlaced) return stepAside(m, x, y);
    if (m.kind !== 'town') return { x, y };
    const open = reachable(m);
    if (open.has(key(x, y))) return { x, y };
    const people = new Set(m.npcs.map(n => key(n.x, n.y)));
    let best = m.spawn, close = Infinity;
    for (const k of open) {
      if (people.has(k)) continue;
      const [tx, ty] = k.split(',').map(Number), distance = Math.abs(tx - x) + Math.abs(ty - y);
      if (distance < close) { close = distance; best = { x: tx, y: ty }; }
    }
    return { x: best.x, y: best.y };
  }

  /** The open world was reshaped once, so an old saved position can be in new sea or rock. A spot that is still open and
   *  still leads to a town or a ferry stays put; any other goes to the nearest one that does. */
  function safeWorldSpot(m, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return { x: m.spawn.x, y: m.spawn.y };
    const w = m.w, h = m.h;
    if (!m.safeTiles) {
      const shut = new Uint8Array(w * h); for (const o of m.objs) if (o.block) shut[o.y * w + o.x] = 1;
      m.safeTiles = GEO.flood(w, h, [m.spawn, ...m.passages.map(p => ({ x: p.x, y: p.y + 1 }))].map(p => p.y * w + p.x), i => !shut[i] && !m.bmask[i] && !BLOCKING.has(m.tiles[i]));
    }
    const ok = (a, b) => a >= 0 && b >= 0 && a < w && b < h && m.safeTiles[b * w + a] >= 0;
    if (ok(x, y)) return { x, y };
    const taken = (a, b) => !!m.warps[key(a, b)] || !!m.triggers[key(a, b)] || m.npcs.some(n => n.x === a && n.y === b);
    const cx = Math.max(0, Math.min(w - 1, x)), cy = Math.max(0, Math.min(h - 1, y));
    for (let r = 0, best = null, close = Infinity; r < Math.max(w, h); r++) {
      if (r > close) return best;
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : Math.max(1, 2 * r)) {
        const d = Math.hypot(a, b); if (d < close && ok(cx + a, cy + b) && !taken(cx + a, cy + b)) { close = d; best = { x: cx + a, y: cy + b }; }
      }
    }
    return { x: m.spawn.x, y: m.spawn.y };
  }

  const CLUB = { type: 'club', name: 'Pulse Club', sign: 'fx_ELECTRIC' };
  const townCache = {};
  /** Main towns. Willowmere is laid out here; the others are drawn in js/town_layouts.js. */
  function town(ri) {
    if (townCache[ri]) return townCache[ri];
    if (ri) return townCache[ri] = layoutTown(ri, root.AVTownLayouts[ri]);
    const T = TOWNS[ri];
    const biome = REGION_IDS[ri];
    const m = makeMap(`town:${ri}`, 34, 29, { biome, name: T.name, kind: 'town', theme: T.theme });
    m.biomeAt = () => biome;
    m.region = ri;
    m.exitNorth = true;
    m.southRoad = [10, 21]; // the main street runs on past the Old Arch, out of reach; no trees between these columns there
    const rnd = mulberry(900 + ri);
    m.tiles.fill(K.GROUND);
    for (let i = 0; i < m.tiles.length; i++) m.variant[i] = Math.floor(rnd() * 4);
    // streets
    const paint = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(m, x, y, K.PLAZA); };
    // Every street and alley is two to four tiles wide with nothing standing in it (tools/test_willowmere.js checks); what a neighbour leaves outside goes against a wall.
    paint(15, 0, 17, 8); paint(14, 17, 17, 27); // main street, from the north gate to the back lane
    paint(2, 8, 31, 10);            // upper avenue
    paint(12, 11, 21, 17);          // fountain plaza
    paint(2, 18, 31, 20);           // lower avenue
    paint(2, 25, 31, 27);           // back lane
    paint(15, 28, 16, P.PORTAL.y);  // and out through the Old Arch in the last row (js/bastion.js)
    // Keep a two-tile opening at the town's exit.
    const border = OW_DECO[biome].trees;
    const gateLane = x => x === 15 || x === 16, east = m.w - 1, south = m.h - 1;
    for (let x = 0; x < m.w; x++) if (!gateLane(x)) for (const y of [0, 1]) m.objs.push({ x, y, key: border[(x + y) % 2], scale: 2, block: true, light: LIGHT_KEYS[border[(x + y) % 2]] });
    for (let y = 2; y < m.h; y++) for (const x of [0, east]) m.objs.push({ x, y, key: border[y % 2], scale: 2, block: true, light: LIGHT_KEYS[border[y % 2]] });
    for (let x = 1; x < east; x++) if (x < P.PORTAL.x - 5 || x > P.PORTAL.x + 6) m.objs.push({ x, y: south, key: 'wm_bush', scale: 1, block: true }); // a hedge, low enough to see the back lane over; the Old Arch and its walls stand in the middle of it
    m.openSouth = 5;
    for (const x of [15, 16]) m.warps[key(x, 0)] = { to: 'world', town: ri };
    // buildings: each has its own look, and a flagstone path (ROAD) from the street up to its doorstep
    // The former Item Shop footprint covered the north road and hid the exit.
    const looks = { inn: 'willowInn', item: 'willowShop', arcana: 'willowArcana', dojo: 'willowDojo', guild: 'willowGuild', house0: 'willowHobb', house1: 'willowLettie' };
    m.paving = { road: { pattern: 'flag', colors: ['#d8c39a', '#c9b184', '#e3d2ac', '#f0e3c4'], mortar: '#7f7a4a' } };
    const path = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (get(m, x, y) === K.GROUND) set(m, x, y, K.ROAD); };
    const lots = { inn: { w: 6 }, item: { x: 10, w: 5 }, arcana: { x: 25 }, dojo: { w: 6 }, guild: { x: 25 }, house0: { y: 22 }, house1: { x: 26, y: 22 } }; // where they differ from the usual plan
    const townBuildings = BUILDINGS.map(b => ({ ...b, ...lots[`${b.type}${b.house ?? ''}`] }));
    for (const b of townBuildings) {
      const door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.d - 1 }, id = `${b.type}${b.house != null ? b.house : ''}`;
      m.buildings.push({ ...b, name: { house0: 'Hobb’s House', house1: 'Lettie’s House' }[id] || b.name, door, theme: looks[id], wallH: b.type === 'house' ? 23 : 28 });
      m.warps[key(door.x, door.y)] = { to: `int:${ri}:${id}`, x: 7, y: 10, dir: 'up', building: b.type };
      path(door.x, door.y, door.x, b.y < 9 ? 8 : b.y < 18 ? 17 : 24);
      if (b.type !== 'house') path(door.x - 1, door.y + 1, door.x + 1, door.y + 1); // a forecourt wide enough to stop and talk on
    }
    path(8, 3, 9, 7); path(8, 21, 9, 24); path(22, 21, 24, 24); // the alley by the inn, and the two ways to the back lane
    // Low fences, in tile corners [x0, y0, x1, y1]. They stand on tiles nobody can enter and always stop short of a doorway.
    m.fences = [[3, 24.9, 4.75, 24.9], [6.25, 24.9, 8, 24.9], [26, 24.9, 27.75, 24.9], [29.25, 24.9, 31, 24.9],
      [10, 22.05, 13, 22.05], [10, 23.95, 13, 23.95], [10.05, 22, 10.05, 24], [12.95, 22, 12.95, 24]];
    const readable = id => ({ act: 'examine', examine: `${ri}:${id}`, name: EXAMINE_NAMES[id] });
    const prop = (x, y, k, block = true, scale = 1, extra = {}) => m.objs.push({ x, y, key: k, scale, block, light: LIGHT_KEYS[k], ...extra });
    // the square
    prop(15, 13, 't_fountain', true, 2, readable('landmark')); prop(16, 13, 'none', true, 1, readable('landmark'));
    prop(8, 14, 'wm_bench'); prop(24, 14, 'wm_bench'); prop(24, 15, 'wm_crates');
    // street lamps, with bunting strung over the main street between two pairs of them
    for (const [x, y] of [[14, 7], [18, 7], [11, 17], [22, 17], [1, 9], [32, 9], [1, 19], [32, 19], [13, 21], [18, 21]]) prop(x, y, 't_lamp');
    prop(16, 7, 'wm_bunting_4', false); prop(15, 21, 'wm_bunting_5', false, 1, { dx: 0.5 });
    // north road
    prop(14, 2, 't_signpost', true, 1.3, readable('signpost'));
    m.routes = [{ x: 15.5, y: 1, name: 'North Gate · World Exit', dx: 0, dy: -1 }];
    // the green: the willow the town is named after, its bench, and the well Wren listens to
    prop(21, 3, 'wm_willow', true, 1, readable('willow')); prop(20, 3, 'wm_bench'); prop(24, 7, 'wm_well', true, 1, readable('well'));
    // what stands outside each door
    prop(7, 7, 'wm_table'); prop(8, 3, 'wm_wood'); prop(9, 3, 'f_barrel');                 // inn
    prop(10, 7, 'wm_crates');                                                             // shop
    prop(8, 13, 'wm_dummy'); prop(8, 15, 'wm_dummy'); prop(8, 16, 'wm_rack');             // dojo
    prop(24, 16, 'wm_board', true, 1, readable('board'));                                // guild
    prop(2, 22, 'wm_bush'); prop(2, 23, 'f_barrel'); prop(2, 24, 'wm_wood');              // Hobb's house
    prop(31, 22, 'wm_laundry', true, 1, { dx: 0.5 }); prop(32, 22, 'none'); prop(31, 23, 'wm_bush'); prop(31, 24, 'wm_hive'); // Lettie's house
    for (const [x, y] of [[2, 7], [3, 7], [25, 7], [26, 7], [30, 7], [31, 7], [2, 17], [3, 17], [7, 17], [25, 17], [26, 17], [30, 17], [31, 17]]) prop(x, y, 'wm_bed');
    // the market along the lower avenue: stalls, Pip's parcels, the cart, and Bram's vegetable patch behind them
    prop(10, 21, 'wm_crates'); prop(11, 21, 'wm_stall', true, 1, readable('stall')); prop(12, 21, 'wm_parcels');
    prop(19, 21, 'f_sack'); prop(20, 21, 'wm_stall_cloth', true, 1, readable('stall2')); prop(20, 22, 'wm_cart'); prop(19, 22, 't_hay');
    prop(18, 22, 't_signpost', true, 1, readable('signpost')); prop(13, 22, 't_mailbox', true, 1, readable('mailbox'));
    for (const [x, y, k] of [[10, 22, 'wm_cabbage'], [11, 22, 'wm_cabbage'], [12, 22, 'wm_cabbage'], [10, 23, 'wm_turnip'], [11, 23, 'wm_scarecrow'], [12, 23, 'wm_turnip']]) prop(x, y, k, true, 1, y === 23 ? readable('garden') : {}); // read from the back lane side
    // greenery is placed by hand, so a tree never hides a door; hedges close the slivers behind and beside the houses, where one could only get stuck
    const taken = new Set(m.objs.map(o => key(o.x, o.y))), hedge = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!taken.has(key(x, y))) prop(x, y, 'wm_bush'); };
    hedge(1, 2, 13, 2); hedge(20, 2, 32, 2); hedge(1, 3, 1, 8); hedge(32, 3, 32, 8); hedge(24, 3, 24, 6);
    hedge(1, 10, 1, 18); hedge(32, 10, 32, 18); hedge(1, 20, 1, 24); hedge(32, 20, 32, 24);
    // wild flowers and tufts of grass, only where they can be walked over
    const used = new Set(m.objs.map(o => key(o.x, o.y)));
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) used.add(key(x, y));
    for (let y = 2; y < south; y++) for (let x = 1; x < east; x++) {
      if (get(m, x, y) !== K.GROUND || used.has(key(x, y)) || rnd() >= 0.26) continue;
      prop(x, y, rnd() < 0.4 ? 'wm_flowers' : 'wm_grass', false);
    }
    addTownsfolk(m, ri, [[8, 10], [22, 10], [13, 17], [18, 12], [6, 18]], [[11, 26], [13, 24], [19, 25], [10, 15], [21, 7]], { x: 18, y: 2 });
    addWaystone(m, { x: 11, y: 12, arrive: [12, 12] });
    root.AVBastion?.decorateHome(m, key);
    m.spawn = { x: 15, y: 2 };
    addQuestGivers(m);
    townCache[ri] = m;
    return m;
  }

  // Quest IDs are part of the save data. Entries and waypoints use expanded world coordinates.
  // entry: the gate on the world map, its houses on the tiles behind it (standVillages). arrival: the tile in front, where one comes out.
  // clear: blocks of tiles [x0, y0, x1, y1] opened and paved between the gate and its road.
  const VILLAGES = [
    { id: 'copperwell', name: 'Copperwell', region: 1, entry: [211, 249], arrival: [211, 250], questId: 6, quest: 'Check the Well Road', giver: 'Wellkeeper Nera', gold: 75, residents: ['Mina', 'Olan'], points: [
      [213, 242, 'Copper well plate', 'The plate shows a bucket and two arrows. The people of Copperwell used it to direct caravans to a public well during the dry months.'],
      [215, 245, 'Spare pulley', 'Someone wrapped the pulley in oiled cloth and tucked it beside the track. Its axle matches the spare parts hanging at Copperwell’s well.'],
    ] },
    { id: 'pinewatch', name: 'Pinewatch', region: 2, entry: [288, 268], arrival: [288, 269], questId: 7, quest: 'Scout the Snow Road', giver: 'Trailkeeper Soren', gold: 105, residents: ['Edda', 'Ivar'], points: [
      [284, 263, 'Sled runner grooves', 'The grooves are shallow and even. Pinewatch’s supply sled took this road after the last snowfall, and the runners never sank through.'],
      [287, 263, 'Pine pitch blaze', 'The pitch is still tacky. Trailkeepers renew this mark after each storm so travelers know which bend leads back to the village.'],
    ] },
    { id: 'switchback', name: 'Switchback', region: 0, entry: [224, 225], arrival: [224, 226], questId: 8, quest: 'Survey the City Approach', giver: 'Surveyor Tali', gold: 125, residents: ['Anya', 'Lio'], points: [
      [228, 226, 'Old curb anchors', 'The bolts were spaced for a handrail, back when workers hauled crates up the city approach on foot. Two of the bolts are loose.'],
      [232, 232, 'Road survey stake', 'Tali’s violet survey cord is caught on the stake. The new line curves around this patch of ground to keep loaded carts out of the wash.'],
    ] },
    { id: 'lantern-end', name: 'Lantern End', region: 0, entry: [243, 324], arrival: [243, 325], clear: [[242, 325, 245, 326], [245, 322, 245, 324]], questId: 9, quest: 'Walk the Lantern Road', giver: 'Lamplighter Ossa', gold: 150, residents: ['Ari', 'Bess'], points: [
      [247, 323, 'Spare lantern wick', 'Ossa leaves dry wicks in waxed bundles along the road. This one has been opened recently. The glass beside it still smells of lamp oil.'],
      [247, 327, 'Low lantern bracket', 'The bracket hangs low enough for a child to reach. Lantern End’s last lamp was set here so mourners could find the road home after dusk.'],
    ] },
    { id: 'skyrest', name: 'Skyrest', region: 3, entry: [244, 177], arrival: [244, 178], questId: 10, quest: 'Watch the High Road', giver: 'Waykeeper Rei', gold: 180, residents: ['Jin', 'Mara'], points: [
      [245, 171, 'Wind-chime post', 'One of the brass chimes is missing. Skyrest hangs them along the high road so couriers can follow the route when mist rolls in.'],
      [249, 180, 'Courier’s rest mark', 'A hand punched into the old mile plate means a rider can stop here and ask for water. The mark predates the city road paint.'],
    ] },
  ];
  const villageCache = {};
  const VILLAGE_GREETING = {
    copperwell: ['Draw a skin at the well before you leave. We keep the bucket low enough for anyone to reach.', 'If you hear the pulley squeak, let me know. Sand works its way into everything out here.'],
    pinewatch: ['Come warm your hands before you go back out. I’ve been watching the snow come down since morning.', 'We keep a sled ready by the road. Even an empty one can make the trip easier for a tired traveler.'],
    switchback: ['Watch the wheels if a cart comes down the bend. Drivers can’t see the bottom from the top.', 'That purple cord is mine. If you find any loose pieces, bring them by and I’ll put them back.'],
    'lantern-end': ['If you come back after dark, look for the low lamp. I keep it lit for anyone walking home.', 'The oil smells a little sweet this time of year. Bess mixes pine resin into every batch.'],
    skyrest: ['Stay a minute if the wind is up. Skyrest was built right where the high road needed a place to breathe.', 'The chimes on the road all sound different. I can tell which way a courier is coming before I see them.'],
  };
  const VILLAGE_HOME_LINES = {
    copperwell: [
      ['I keep clay lids by the door. Leave a jar uncovered and it collects more sand than water.', 'If Nera sends you to the well, ask about the old copper plate. My mother used to measure water by the marks on it.'],
      ['I mend ropes for the caravans. The long coils by the door are for drawing water, so please leave them dry.', 'If you’re headed east, take the rope road before the afternoon wind buries the low markers.'],
    ],
    pinewatch: [
      ['I leave mittens by the stove because someone always loses one on the trail.', 'I knit the larger ones in red so they stand out even if you drop them in fresh snow.'],
      ['That old runner by the bed came off my first sled. You can still see where it dragged on the ridge.', 'On hard snow, a light sled will carry you farther than a strong horse.'],
    ],
    switchback: [
      ['I used to help Tali carry survey stakes before the city widened the road.', 'The old curve is gentler on the legs. The new one will be easier on the carts when it’s finished.'],
      ['When a cart rattles down the hill, I know who’s driving by which boards shake in my kitchen.', 'If you hear three knocks, step clear. That’s how the drivers warn each other about the blind bend.'],
    ],
    'lantern-end': [
      ['Ossa lights the road every night, even when it looks like rain.', 'When I come home late, I count the lamps from the bend. The low one means I can stop counting.'],
      ['I mix a little pine resin into the lamp oil. It sticks to the wick when the road gets damp.', 'The smell travels farther than the light on a foggy evening. That’s how we find the last post.'],
    ],
    skyrest: [
      ['Carriers stop here to tie down their loads. The first gust on the high road can lift a poor knot right off a parcel.', 'I keep a basket of spare cord by the window. There’s enough for one more delivery.'],
      ['The chime outside my door came from the old milepost. It cracked in a winter storm and never sounded the same afterward.', 'Rei says the cracks give it a note nobody can mistake for one of the road bells.'],
    ],
  };
  /** A village from its drawn layout (js/town_layouts.js `villages`). */
  function village(v) {
    if (villageCache[v.id]) return villageCache[v.id];
    const id = `village:${v.id}`, biome = REGION_IDS[v.region], theme = TOWNS[v.region].theme, L = root.AVTownLayouts.villages[v.id];
    const m = makeMap(id, L.grid[0].length, L.grid.length, { biome, name: v.name, kind: 'town', theme });
    Object.assign(m, { region: v.region, biomeAt: () => biome, worldPosition: { x: v.entry[0], y: v.entry[1] }, paving: L.paving, fences: [], openSouth: L.openSouth, surround: L.surround, air: L.air, spawn: { x: 11, y: m.h - 3 } });
    const prop = (x, y, k, scale = 1, block = 1, extra = {}) => m.objs.push({ x, y, key: k, scale, block: !!block, light: LIGHT_KEYS[k], ...extra }), trees = OW_DECO[biome].trees;
    L.grid.forEach((row, y) => [...row].forEach((c, x) => {
      set(m, x, y, TOWN_TILES[c]); m.variant[idx(m, x, y)] = (x * 3 + y) % 4;
      if (c === 'h') prop(x, y, L.hedge); if (c === 'T') prop(x, y, trees[(x + y) % 2], 2, 1, { light: undefined });
    }));
    for (const lane of [11, 12]) m.warps[key(lane, m.h - 1)] = { to: 'world', x: v.arrival[0], y: v.arrival[1], dir: 'down' };
    for (const b of L.buildings) {
      const door = { x: b.x + Math.floor(b.w / 2), y: b.y + b.d - 1 };
      m.buildings.push({ ...b, door, wallH: b.type === 'house' ? 22 : 26 });
      m.warps[key(door.x, door.y)] = { to: `int:${v.region}:${b.kind}:village:${v.id}`, x: 7, y: 10, dir: 'up' };
      for (let y = door.y + 1; get(m, door.x, y) === K.GROUND; y++) set(m, door.x, y, K.PLAZA);
    }
    const mark = L.landmark, [sx, sy] = L.save, [gx, gy] = L.giver;
    mark.blocks.forEach(([x, y], i) => prop(x, y, i ? 'none' : mark.key, i ? 1 : mark.scale, 1, { ...readable(v.id, mark.examine), name: mark.name, ...(i ? {} : { dx: mark.dx, light: mark.light }) }));
    for (const [x, y, k, scale, block, examine, extra] of L.props) prop(x, y, k, scale, block, { ...readable(v.id, examine), ...extra });
    prop(sx, sy, 'o_crystal', 1.35, 1, { act: 'savePoint', name: 'Save Point', light: '#79efd8' });
    const person = (n, x, y, more) => m.npcs.push({ id: `${id}:${n}`, x, y, home: { x, y }, ...more });
    person('giver', gx, gy, { key: 'npc_villager', name: v.giver, quest: v.questId, lines: VILLAGE_GREETING[v.id], wander: 0 });
    L.neighbors.forEach(([x, y, k, name, lines], i) => person(`n${i}`, x, y, { key: k, name, lines, wander: 2 }));
    L.animals.forEach(([x, y, k], i) => person(`a${i}`, x, y, { key: k, name: '', lines: [ANIMAL_LINES[k] || '...'], wander: 3, animal: true }));
    addQuestGivers(m);
    return (villageCache[v.id] = m);
  }

  // ==========================================================================
  //  Interiors
  // ==========================================================================
  // What each place is for: shown when the player taps the location plate (HUD place panel).
  // Keyed by building type, then by overworld shop name. icon = sprite atlas key.
  // The buildings along the roads: which house (THEMES) a shop or home of each land gets. Names win over types; homes take turns.
  const ROAD_HOUSES = {
    timber: { shop: 'bendShop', Outfitter: 'willowDojo', Clinic: 'willowInn', owhouse: ['willowLettie', 'lampAri', 'bendAnya'] },
    sandstone: { shop: 'sunShop', Outfitter: 'sunDojo', Clinic: 'sunInn', owhouse: ['sunBashir', 'copperMina'] },
    log: { shop: 'pineShop', Outfitter: 'rimeShop', Clinic: 'rimeInn', owhouse: ['pineEdda', 'rimeOda', 'pineIvar'] },
    neon: { shop: 'harborShop', Outfitter: 'harborDojo', Clinic: 'harborInn', owhouse: ['harborImani', 'harborSook'] },
    gothic: { shop: 'gloamShop', Outfitter: 'gloamDojo', Clinic: 'gloamInn', owhouse: ['gloamTully', 'gloamPell'] },
    marble: { shop: 'starShop', Outfitter: 'starDojo', Clinic: 'starInn', owhouse: ['starAnsel', 'starCass'] },
  };
  ROAD_HOUSES.concrete = ROAD_HOUSES.neon;
  const RUIN_KIND = { 'Collapsed Hall': 'hall', 'Ruined Archive': 'archive' }, RUIN_STONE = { ember: 'sand', volcanic: 'ash', crypt: 'dark', abyss: 'dark' }; // the rest are houses, in mossy stone (js/road_props.js)
  /** Shops and homes become houses like the towns', and ruins look ruined. Only how they look: tiles, doors and rooms stay. */
  function buildRoads(m) {
    m.buildings.forEach((b, i) => {
      if (b.type === 'ruin') { b.ruin = RUIN_KIND[b.name] || 'house'; b.stone = RUIN_STONE[m.biomeAt(b.door.x, b.door.y + 1)] || 'moss'; return; }
      const set = ROAD_HOUSES[b.theme], pick = set && (set[b.name] || set[b.type]); if (!pick) return;
      b.theme = Array.isArray(pick) ? pick[i % pick.length] : pick; if (b.type === 'shop') b.wallH = 27; // room for the name between the awning and the eaves
    });
  }
  const PLACE_INFO = {
    inn: { icon: 'sign_inn', blurb: 'Rest to fully heal and revive your party.' },
    item: { icon: 'sign_item', blurb: 'Herbs, Hi-Potions, Spirit Orbs and Elixirs.' },
    arcana: { icon: 'ui_scroll', blurb: 'New moves to learn: basics, specials, ultimates and enhancers.' },
    dojo: { icon: 'fx_SWORD', blurb: 'Named arms for your fighters and affinity training.' },
    guild: { icon: 'sign_guild', blurb: 'Join for 1000 gold. Members manage the party, climb the Abyss Tower, open the Crown Rifts and trade gold for gems.' },
    club: { icon: 'fx_ELECTRIC', blurb: 'Dance floor and city music.' },
    house: { icon: 'lm_house', blurb: 'A local home. Residents share tips.' },
    owhouse: { icon: 'lm_house', blurb: 'A local home. Residents share tips.' },
    ruin: { icon: 'o_pillar', blurb: 'Old ruins. Search them for loot.' },
    tower: { icon: 'lm_castle', blurb: 'A watchtower on the road.' },
    shop: { icon: 'sign_item', blurb: 'Supplies for the road.' },
    'General Store': { icon: 'sign_item', blurb: 'Power, Guard and Life Seeds, herbs and tents.' },
    Outfitter: { icon: 'tool_pickaxe', blurb: 'Tools: pickaxe for gems, fishing rod and hammer.' },
    Clinic: { icon: 'o_heart', blurb: 'Full treatment for the party, potions and Spirit Orbs.' },
  };
  const placeInfo = b => PLACE_INFO[b.name] || PLACE_INFO[b.type] || PLACE_INFO.shop;
  const intCache = {};
  const INTERIOR_DEF = {
    club: { title: 'Pulse Club', floor: 'stone', furniture: [
      ['f_piano', 7, 3], ['f_barcounter', 6, 4], ['f_barcounter', 7, 4], ['f_barcounter', 8, 4],
      ['map_storm_d', 3, 1, 0, 1], ['map_storm_d', 10, 1, 0, 1], ['fx_ELECTRIC', 7, 1, 0, 1],
      ['f_table', 2, 6], ['f_stool', 1, 6], ['f_table', 11, 6], ['f_stool', 12, 6],
      ['f_stool', 2, 8], ['f_stool', 11, 8], ['f_plant', 1, 9], ['f_plant', 12, 9],
    ] },
    inn: { title: 'Inn', keeper: ['npc_innkeeper', 'Innkeeper'], shop: 'inn', floor: 'wood', furniture: [
      ['f_fireplace', 2, 1, 1, 1], ['f_painting', 5, 1, 0, 1], ['f_clock', 11, 1, 1, 1],
      ['f_bed', 10, 3], ['f_bed', 10, 5], ['f_bed', 10, 7], ['f_rug', 6, 7, 0], ['f_table', 3, 8], ['f_chair', 2, 8], ['f_chair', 4, 8], ['f_plant', 1, 3], ['f_lamp', 12, 9]] },
    item: { title: 'Item Shop', keeper: ['npc_shopkeeper', 'Shopkeeper'], shop: 'item', floor: 'wood', furniture: [
      ['f_potionshelf', 2, 1, 1, 1], ['f_potionshelf', 4, 1, 1, 1], ['f_potionshelf', 9, 1, 1, 1], ['f_potionshelf', 11, 1, 1, 1],
      ['f_barrel', 1, 7], ['f_barrel', 1, 8], ['f_crate', 12, 7], ['f_crate', 12, 8], ['f_sack', 11, 8], ['f_rug', 7, 7, 0], ['f_cauldron', 2, 3], ['f_plant', 12, 3]] },
    arcana: { title: 'Arcana', keeper: ['npc_librarian', 'Arcanist'], shop: 'arcana', floor: 'stone', furniture: [
      ['f_bookshelf', 1, 1, 1, 1], ['f_bookshelf', 2, 1, 1, 1], ['f_bookshelf', 3, 1, 1, 1], ['f_bookshelf', 10, 1, 1, 1], ['f_bookshelf', 11, 1, 1, 1], ['f_bookshelf', 12, 1, 1, 1],
      ['f_candle', 2, 3], ['f_candle', 11, 3], ['f_chest', 12, 8], ['f_rug', 7, 8, 0], ['f_table', 3, 8], ['f_stool', 2, 8], ['f_painting', 7, 1, 0, 1]] },
    dojo: { title: 'Dojo', keeper: ['npc_captain', 'Dojo Master'], shop: 'dojo', floor: 'tatami', furniture: [
      ['t_banner', 2, 1, 0, 1], ['t_banner', 11, 1, 0, 1], ['sign_guild', 7, 1, 0, 1], ['f_anvil', 2, 4], ['f_forge', 1, 3], ['f_barrel', 12, 4], ['f_crate', 12, 5],
      ['f_rug', 6, 7, 0], ['f_rug', 8, 7, 0], ['t_torch', 1, 8], ['t_torch', 12, 8]] },
    guild: { title: 'Guild Hall', keeper: ['npc_barmaid', 'Guildmistress'], shop: 'guild', floor: 'wood', furniture: [
      ['t_banner', 3, 1, 0, 1], ['t_banner', 10, 1, 0, 1], ['f_fireplace', 7, 1, 1, 1], ['f_table', 3, 7], ['f_stool', 2, 7], ['f_stool', 4, 7], ['f_table', 10, 7], ['f_stool', 9, 7], ['f_stool', 11, 7],
      ['f_barrel', 12, 3], ['f_barrel', 1, 3], ['f_piano', 12, 9], ['f_candle', 3, 6, 0], ['f_candle', 10, 6, 0]] },
    sgeneral: { title: 'General Store', keeper: ['npc_merchant', 'Shopkeep Tamsin'], shop: 'general', floor: 'wood', furniture: [
      ['f_potionshelf', 2, 1, 1, 1], ['f_bookshelf', 4, 1, 1, 1], ['f_potionshelf', 10, 1, 1, 1], ['f_barrel', 1, 7], ['f_sack', 1, 8], ['f_crate', 12, 7], ['f_crate', 12, 8], ['f_rug', 7, 8, 0], ['f_plant', 12, 3], ['t_hay', 2, 3]] },
    soutfitter: { title: 'Outfitter', keeper: ['npc_blacksmith', 'Outfitter Brann'], shop: 'outfitter', floor: 'stone', furniture: [
      ['f_forge', 2, 1, 1, 1], ['t_banner', 6, 1, 0, 1], ['t_banner', 9, 1, 0, 1], ['f_anvil', 2, 3], ['f_barrel', 12, 3], ['f_crate', 12, 4], ['o_minecart', 11, 8], ['f_rug', 6, 8, 0], ['t_torch', 1, 8]] },
    shealer: { title: 'Clinic', keeper: ['npc_doctor', 'Doctor Ilse'], shop: 'healer', floor: 'stone', furniture: [
      ['f_potionshelf', 3, 1, 1, 1], ['f_clock', 10, 1, 1, 1], ['f_bed', 10, 3], ['f_bed', 10, 5], ['f_bed', 10, 7], ['f_plant', 1, 3], ['f_lamp', 1, 9], ['f_rug', 6, 8, 0]] },
    house0: { title: 'House', keeper: ['npc_oldwoman', 'Resident'], shop: null, floor: 'wood', furniture: [
      ['f_fireplace', 3, 1, 1, 1], ['f_wardrobe', 10, 1, 1, 1], ['f_bed', 11, 4], ['f_table', 5, 6], ['f_chair', 4, 6], ['f_chair', 6, 6], ['f_rug', 7, 8, 0], ['f_plant', 1, 3], ['npc_cat', 9, 8, 0]] },
    house1: { title: 'House', keeper: ['npc_oldman', 'Resident'], shop: null, floor: 'wood', furniture: [
      ['f_bookshelf', 2, 1, 1, 1], ['f_clock', 11, 1, 1, 1], ['f_bed', 2, 4], ['f_table', 8, 6], ['f_chair', 7, 6], ['f_candle', 8, 5, 0], ['f_rug', 6, 8, 0], ['f_chest', 12, 8], ['npc_dog', 4, 8, 0]] },
    ruin: { title: 'Ruined Archive', keeper: ['npc_scholar', 'Archivist'], shop: null, floor: 'stone', furniture: [
      ['o_pillar', 2, 2], ['o_pillar', 11, 2], ['o_rubble', 2, 7], ['o_rubble', 11, 8], ['f_bookshelf', 3, 1, 1, 1], ['f_bookshelf', 10, 1, 1, 1], ['f_candle', 3, 5, 0], ['f_candle', 10, 5, 0], ['f_chest', 11, 7]] },
  };
  const COUNTER = { inn: true, item: true, arcana: true, guild: true, dojo: false, general: true, outfitter: true, healer: true };
  // Houses out on the road. Every house in a main town has its own resident in js/town_life.js.
  const HOUSE_LINES = [
    ['You look like an adventurer. Mind the tall grass — monsters love it.', 'Roads are safe. Monsters rarely cross a well-trodden path.'],
    ['When I was young I blitzed everything. Now my knees blitz me.', 'Bosses have tactics. Read them before you charge in.'],
  ];
  function interior(id) {
    if (intCache[id]) return intCache[id];
    const [, ris, kindRaw, wx, wy] = id.split(':');
    const ri = +ris;
    const v = wx === 'village' ? VILLAGES.find(v => v.id === wy) : null;
    const fromWorld = wx != null && !v;
    const def = INTERIOR_DEF[kindRaw];
    const T = TOWNS[ri];
    const m = makeMap(id, 14, 12, { outdoor: false, biome: REGION_IDS[ri], name: `${T.name} · ${def.title}`, kind: 'interior', theme: T.theme });
    m.biomeAt = () => REGION_IDS[ri];
    m.region = ri; m.floorStyle = def.floor; m.shop = def.shop;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const wall = y <= 1 || x === 0 || x === m.w - 1 || y === m.h - 1;
      set(m, x, y, wall ? K.WALL : K.FLOOR);
      m.variant[idx(m, x, y)] = (x * 7 + y * 13) % 4;
    }
    set(m, 7, 11, K.FLOOR);
    m.warps[key(7, 11)] = fromWorld ? { to: 'world', x: +wx, y: +wy + 1, dir: 'down' } : { to: `town:${ri}`, exitFrom: kindRaw };
    if (fromWorld) m.name = `${overworld().areaAt(+wx, +wy) || D.REGIONS[ri].name} · ${def.title}`;
    if (v) {
      const parent = village(v), b = parent.buildings.find(b => b.kind === kindRaw);
      m.worldPosition = parent.worldPosition;
      m.name = `${v.name} · ${b.name}`;
      m.warps[key(7, 11)] = { to: parent.id, x: b.door.x, y: b.door.y + 1, dir: 'down' };
    }
    const hasWovenRug = !['club', 'soutfitter', 'ruin'].includes(kindRaw);
    for (const [k, x, y, block = 1, wall = 0] of def.furniture) {
      if (k === 'f_rug' && hasWovenRug) continue;
      if (k.startsWith('npc_')) { m.npcs.push({ id: `${id}pet`, x, y, home: { x, y }, key: k, name: '', lines: [k === 'npc_cat' ? 'The cat ignores you magnificently.' : 'Woof! *tail wag*'], wander: 2, animal: true }); continue; }
      m.objs.push({ x, y, key: k, scale: 1, block: !!block && !wall, wall: !!wall, light: LIGHT_KEYS[k], flat: k === 'f_rug' });
    }
    // Give each room a runner or rug where its layout has an open floor.
    const rugs = { inn: [6, 7], guild: [6, 7], dojo: [6, 6], arcana: [6, 7], house0: [9, 7], house1: [4, 6], shealer: [5, 7] };
    const [rugX, rugY] = rugs[kindRaw] || [6, 7];
    if (hasWovenRug) {
      for (let ry = 0; ry < 2; ry++) for (let rx = 0; rx < 3; rx++)
        m.objs.push({ x: rugX + rx, y: rugY + ry, key: 'modern_rug_' + (ry * 3 + rx), scale: 1, block: false, flat: true });
    }
    if (def.shop && def.shop !== 'dojo') {
      for (const [asset, x, y, wall] of [['shelf', 2, 2, true], ['shelf', 11, 2, true], ['cabinet', 11, 4, true], ['wares', 2, 4, false], ['counter', 9, 5, false]])
        m.objs.push({ x, y, key: `modern_shop_${asset}`, scale: 1.25, block: false, wall });
    }
    if (kindRaw === 'club') {
      m.music = D.MUSIC.biome.storm;
      m.club = {
        floor: { x: 4, y: 5, w: 6, h: 5 },
        lights: [{ x: 2, y: 3 }, { x: 11, y: 3 }, { x: 4, y: 9 }, { x: 9, y: 9 }],
      };
      const performers = [
        [7, 2, 'npc_barmaid', 'DJ Nyx', 'This is the Neon Harbor set. Head down to the floor!', false],
        [5, 6, 'npc_villager', 'Nova', 'I’ve been waiting for this track all night.', true],
        [8, 6, 'npc_merchant', 'Sable', 'Give it a few beats. The whole floor changes color.', true],
        [6, 8, 'npc_villager', 'Kite', 'I’m trying a new step. How does it look?', true],
        [9, 8, 'npc_villager', 'Mica', 'There’s room on the floor. Come dance!', true],
        [4, 8, 'npc_villager', 'Lumen', 'Best sound system on the waterfront.', true],
      ];
      performers.forEach(([x, y, key, name, line, dance], i) => {
        m.npcs.push({ id: `${id}:performer:${i}`, x, y, home: { x, y }, key, name, lines: [line], wander: 0, dance: dance ? i : 0 });
      });
    } else if (COUNTER[def.shop]) {
      for (let x = 3; x <= 8; x++) m.objs.push({ x, y: 5, key: def.shop === 'guild' ? 'f_barcounter' : 'f_counter', scale: 1, block: true, counter: true });
      m.npcs.push({ id: `${id}keeper`, x: 5, y: 4, home: { x: 5, y: 4 }, key: def.keeper[0], name: def.keeper[1], shop: def.shop, lines: [], wander: 0 });
    } else if (def.shop === 'dojo') {
      m.npcs.push({ id: `${id}keeper`, x: 7, y: 3, home: { x: 7, y: 3 }, key: def.keeper[0], name: def.keeper[1], shop: 'dojo', lines: [], wander: 0 });
    } else {
      const lines = kindRaw === 'ruin' ? ['These archives survived the collapse. The deeper chambers may still hold secrets.']
        : (v ? VILLAGE_HOME_LINES[v.id] : HOUSE_LINES)[kindRaw === 'house0' ? 0 : 1];
      const local = !v && !fromWorld && root.AVTownLife?.residents[id];
      const name = v ? v.residents[Number(kindRaw.at(-1))] : local ? local.name : def.keeper[1];
      m.npcs.push({ id: `${id}res`, x: 6, y: 4, home: { x: 6, y: 4 }, key: local ? local.sprite : def.keeper[0], name, lines: local ? local.lines : lines, wander: 1 });
    }
    m.spawn = { x: 7, y: 10 };
    if (id === 'int:0:inn') ladder(m, 11, 8, 'Inn Cellar', 'cave:inn_cellar', 3, 9, 'right', 'down');
    intCache[id] = m;
    return m;
  }

  const domainCache = new Map();
  function universeDomain(universe) {
    if (domainCache.has(universe.id)) return domainCache.get(universe.id);
    const id = `domain:${universe.id}`, boss = universe.boss;
    const map = makeMap(id, 15, 13, { outdoor: false, biome: universe.biome, name: boss.domain, kind: 'interior', theme: TOWNS[5].theme });
    map.region = 5;
    map.floorStyle = 'stone';
    map.biomeAt = () => universe.biome;
    map.universe = universe.name;
    map.spawn = { x: 7, y: 10 };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const wall = x === 0 || y < 2 || x === map.w - 1 || y === map.h - 1;
      set(map, x, y, wall ? K.WALL : K.FLOOR);
      map.variant[idx(map, x, y)] = (x * 5 + y * 7) % 4;
    }
    set(map, 7, 12, K.FLOOR);
    map.warps[key(7, 12)] = { to: 'town:0', x: P.PORTAL.returnX, y: P.PORTAL.returnY, dir: 'up' };
    map.objs.push({ x: 7, y: 12, key: 'lm_portal', name: 'Return to Willowmere', scale: 1.2, block: false });
    for (const [x, y] of [[3, 3], [11, 3], [3, 8], [11, 8]]) {
      map.objs.push({ x, y, key: 'lm_obelisk', scale: 1.5, block: true, light: LIGHT_KEYS.lm_obelisk });
    }
    const card = root.AVEngine.findCard(boss.card);
    const cardKey = `cd_${boss.card}`;
    const sprite = root.AVSprites?.frames[cardKey] ? cardKey : root.AVSprites?.frames[`en_${boss.card}`] ? `en_${boss.card}` : `cls_${card.c}`;
    map.npcs.push({ id: `${id}:boss`, name: boss.name, key: sprite, x: 7, y: 4, home: { x: 7, y: 4 }, wander: 0,
      shop: 'universeBoss', lines: [] });
    domainCache.set(universe.id, map);
    return map;
  }

  const pokemonMaps = new Map();
  const crystalfrontMaps = new Map();
  const shinobiMaps = new Map();
  let wallMariaMap = null;
  const digitalMaps = new Map();
  const animeJourneyMaps = new Map();
  const serviceMaps = new Map();
  function getMap(id) {
    const services = root.AVRegionServices;
    const tools = { K, BLOCKING, makeMap, get, set, key, idx };
    const room = services?.rooms.get(id);
    if (room) {
      if (!serviceMaps.has(id)) serviceMaps.set(id, services.buildRoom(room, getMap(room.map), tools));
      return serviceMaps.get(id);
    }
    const map = getBaseMap(id);
    const region = services?.records.get(id);
    const m = region ? services.decorate(region, map, tools) : map;
    // World quests go on last, once everything else on the map has its place.
    if (root.AVWorldQuests) root.AVWorldQuests.place(m, reachable);
    if (m.kind === 'journey') { root.AVWorldAreas?.finish(m); trimJourneys(id); }
    return m;
  }
  /** Portal maps are cheap to build again, so only the last few are kept. The map being walked is held by the explorer, and the
   *  one asked for last is never dropped. Godot: free a region scene once it is this many regions behind. */
  const JOURNEY_MAPS_KEPT = 12;
  function trimJourneys(asked) {
    for (const id of animeJourneyMaps.keys()) { if (animeJourneyMaps.size <= JOURNEY_MAPS_KEPT) return; if (id !== asked && id !== heldMap) animeJourneyMaps.delete(id); }
  }
  let heldMap = null;
  /** The explorer says which map it is on, so that map keeps being the same object. */
  const holdMap = id => { heldMap = id; };

  const roomCache = {};
  /** Every map comes through here, so this is where hidden rooms are put in (js/secret_rooms.js). */
  function getBaseMap(...args) { const m = plainMap(...args); return root.AVSecretRooms ? root.AVSecretRooms.hide(m) : m; }
  function plainMap(id) {
    const Rooms = root.AVSecretRooms, room = Rooms && String(id).startsWith('secret:') && id.slice(7);
    if (room && Rooms.SECRETS[room]) return (roomCache[room] ??= Rooms.build(room, { K, makeMap, set, idx, key, lights: LIGHT_KEYS }));
    if (id === root.AVPrologue?.MAP) return root.AVPrologue.build({ K, makeMap, set }); // the hero's lost home, seen only in the prologue
    if (id === root.AVReunion?.MAP) return root.AVReunion.build({ K, makeMap, set }); // where she is found, seen only in the films
    if (id === root.AVBastion?.id) return root.AVBastion.build({ K, makeMap, set });
    if (root.AVFiveWorlds?.parse(id)) return root.AVFiveWorlds.build(id, { K, BLOCKING, makeMap, get, set, key, idx }) || overworld(); // beyond the Bastion's arches
    const journeys = root.AVAnimeJourneys;
    if (journeys?.scenes.has(id)) {
      const map = animeJourneyMaps.get(id) || journeys.build(id, { K, makeMap, get, set, key, idx });
      animeJourneyMaps.delete(id); animeJourneyMaps.set(id, map); // newest last
      return map;
    }
    const digital = root.AVDigital;
    if (digital && (id === digital.id || id === digital.caveId)) {
      if (!digitalMaps.has(id)) {
        const tools = { K, makeMap, get, set, key, idx };
        digitalMaps.set(id, id === digital.id ? digital.overworld(tools) : digital.cave(tools));
      }
      return digitalMaps.get(id);
    }
    const maria = root.AVWallMaria;
    if (maria && id === maria.id) return wallMariaMap ||= maria.build({ K, makeMap, get, set, key, idx });
    const shinobi = root.AVShinobi;
    if (shinobi && (id === shinobi.id || id.startsWith(shinobi.id + ':'))) {
      if (shinobiMaps.has(id)) return shinobiMaps.get(id);
      const tools = { K, makeMap, get, set, key, idx };
      const map = id === shinobi.id ? shinobi.overworld(tools) : shinobi.interior(id.slice(shinobi.id.length + 1), tools);
      if (map) { shinobiMaps.set(id, map); return map; }
    }
    const rift = root.AVCrystalfront;
    if (rift && (id === rift.id || id.startsWith(rift.id + ':'))) {
      if (crystalfrontMaps.has(id)) return crystalfrontMaps.get(id);
      const tools = { K, makeMap, get, set, key, idx };
      const camp = rift.camps.find(c => rift.caveId(c) === id);
      const map = id === rift.id ? rift.overworld(tools) : camp && rift.cave(camp, tools);
      if (map) { crystalfrontMaps.set(id, map); return map; }
    }
    const pokemon = root.AVPokemonRegion;
    if (pokemon && (id === pokemon.id || id.startsWith(pokemon.id + ':'))) {
      if (pokemonMaps.has(id)) return pokemonMaps.get(id);
      const tools = { K, makeMap, get, set, key, idx };
      const map = id === pokemon.id ? pokemon.build(tools) : pokemon.buildInterior(id.slice(pokemon.id.length + 1), tools);
      if (map) { pokemonMaps.set(id, map); return map; }
    }
    if (id === 'world') return overworld();
    if (id.startsWith('town:')) return town(+id.split(':')[1]);
    if (id.startsWith('village:')) {
      const v = VILLAGES.find(v => v.id === id.slice(8));
      if (v) return village(v);
    }
    if (id.startsWith('int:')) return interior(id);
    if (id.startsWith('domain:') && P.byId.has(id.slice(7))) return universeDomain(P.byId.get(id.slice(7)));
    if (id === 'cave:survey_cache' || id === 'cave:inn_cellar') return cellar(id.slice(5));
    if (id.startsWith('cave:')) return cave(id.slice(5));
    return overworld();
  }

  // ==========================================================================
  //  Items (sold in Item Shops, used from the Bag)
  // ==========================================================================
  const ITEMS = {
    herb:   { name: 'Healing Herb', icon: 'i_herb', price: 30, desc: 'Restores 30% HP to every conscious ally.', heal: 0.3 },
    potion: { name: 'Hi-Potion', icon: 'i_potion', price: 90, desc: 'Restores 60% HP to every conscious ally.', heal: 0.6 },
    orb:    { name: 'Spirit Orb', icon: 'i_ether', price: 140, desc: 'Revives knocked-out allies with 50% HP.', revive: 0.5 },
    elixir: { name: 'Elixir', icon: 'i_elixir', price: 320, desc: 'Fully restores and revives the whole party.', heal: 1, revive: 1 },
    tent:   { name: 'Tent', icon: 'i_tent', price: 160, desc: 'Camp in the wild: fully restores the party. Overworld only.', heal: 1, revive: 1, overworldOnly: true },
    meat:   { name: 'Roast Meat', icon: 'i_meat', price: 0, desc: 'From a successful hunt. Restores 25% HP to every conscious ally.', heal: 0.25, noShop: true },
    fish:   { name: 'Grilled Fish', icon: 'i_fish', price: 0, desc: 'Fresh from the water. Restores 40% HP to every conscious ally.', heal: 0.4, noShop: true },
  };

  root.AVWorld = { sceneryTree, VILLAGES, OW_DECO, K, BLOCKING, getMap, prepare, holdMap, JOURNEY_MAPS_KEPT, journeyMapsHeld: () => animeJourneyMaps.size, overworld, ready: () => !!OVERWORLD, CITY_AREA: 2, town, reachable, safeSpot, interior, cave, TOWNS, THEMES, ITEMS, PLACE_INFO, placeInfo, REGION_IDS, BIOME_DIFFICULTY, LIGHT_KEYS, BUILDINGS, CAVES, AREAS, idx, get, key, AREA_TILES: 55 };
})(typeof window !== 'undefined' ? window : globalThis);
