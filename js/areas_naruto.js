/* Fivegate. Original courier routes and residents. Mission IDs stay fixed even if the board changes order.
 * Godot: export the assembled plain area records alongside the other WorldAreas resources. */
(function (root) {
  'use strict';
  const data = root.AVAreaData, stages = {}, areas = {}, road = [];
  const exit = (to, x, y, dx, dy, name, bar) => ({ to, at: [[x, y]], land: [x + dx, y + dy], face: dy ? dy > 0 ? 'down' : 'up' : dx > 0 ? 'right' : 'left', name, bar });
  const gate = (e, line, by) => ({ key: e.bar, at: e.at, sprite: 'nk_gate', name: e.name, line, by });
  const courier = { name: 'Pip Reed', role: 'bell runner', sprite: 'npc_girl' };
  const guide = { name: 'Clerk Sedge', role: 'route keeper', sprite: 'npc_scholar' };
  const hub = areas.fivegate = {
    name: 'Fivegate Market', role: 'hub', shape: 'court', look: 'meadow', stage: 'fivegate', hour: 'dawn',
    note: 'Five bells above a stack of red roofs. Four are tied shut with strips of school uniform.',
    exits: [exit('shinobi', 21, 30, 0, -2, 'Hidden Leaf')], bars: [],
    houses: [[10, 13, 5, 3, 'Dispatch Hall', 'leafRed', 34], [26, 13, 6, 3, 'Ink Kitchen', 'leafBlue', 24],
      [27, 21, 4, 3, 'Kite Loft', 'leafRed', 28], [11, 21, 4, 3, 'Bell School', 'leafBlue', 36]],
    people: [
      { ...guide, at: [19, 27], lines: ['Somebody sent evacuation orders to both banks of the river. Each bank is supposed to cross to the other.', 'Take the far left gate north. Ask the runner for the bell count before crossing the patrol line. Or slip around its ends.'],
        after: [['lowmoss', 'seal', ['The ferry is safe. Second gate from the left for the exam route.']], ['inkwell', 'seal', ['Our own stamp! Take the fourth gate to the lake. Follow the paper upstream.']], ['quietground', 'seal', ['Nobody had to leave home. Come listen to five bells strike noon.']]] },
      { ...courier, at: [11, 11], lines: ['See the posts? Those are board bouts. Our courier work starts through this gate.'], after: ['bellcourt', 'seal', ['I passed! I get to carry the blank paper. The important kind.']] },
      { at: [23, 12], name: 'Twill', role: 'silk dyer', sprite: 'npc_oldman', lines: ['Light the red lamp first, then blue, then gold. I dye the shades in that order to save water.'] },
    ],
    rest: [24, 26], services: ['Fivegate Tool Loft', 'Restore the courier line', 'Shinobi', 'Gamakichi', 'relay'],
    props: [['nk_lamp', 16, 14], ['nk_lamp', 25, 14], ['nk_well', 16, 22], ['nk_rack', 26, 23]],
    secret: { kind: 'order', name: 'The Dyer’s Round', hint: 'Ask Twill about the order of the lamps.', parts: [['Red Lamp', 13, 18], ['Blue Lamp', 30, 26], ['Gold Lamp', 9, 25]], sprite: 'nk_lamp',
      step: 'The silk glows.', wrong: 'The shades go dark. Try red first.', done: 'Three pools of light cross on a little lacquer chest.', reward: { gold: 90, items: { potion: 2 } } },
    fights: [{ key: 'relay', at: [17, 12], kind: 'pack', lv: 6, foes: ['Konohamaru', 'Iruka Sensei'], hp: 1.2, name: 'Baton Drill', intro: 'A relay baton rests across the chalk line. Beat the practice pair to it.', won: 'The relay team lines up for work at the loft.', leaves: 'potion' }],
  };
  // Each path runs south to north. Its final gate returns to a different entrance in the market.
  const routes = [['hollowlog', 'lowmoss'], ['rainhook', 'kitefall', 'bellcourt'], ['glassdune', 'emberleaf', 'inkwell'],
    ['frostreed', 'paperlantern', 'watchbell'], ['quietground', 'echovault']];
  const chart = { shinobi: [2, 5], fivegate: [2, 4] };
  const stage = (key, base, accent, prop) => {
    const model = data.worlds[0].stages[base];
    stages[key] = { ...model, accent, wallC: [model.wallC[0], accent, model.wallC[2]], props: [prop, model.props[1], prop, model.props[3]] };
  };
  stage('fivegate', 'row', '#d85337', 'nk_lamp');
  function operation(key, name, look, shape, base, accent, prop, hour, note, resident, clue, code, brief, ambush, fight, room) {
    const i = routes.findIndex(path => path.includes(key)), path = routes[i], j = path.indexOf(key), rank = 'DCBAS'[i];
    const main = key !== 'echovault', previous = path[j - 1] || 'fivegate';
    chart[key] = [i, 3 - j];
    stage(key, base, accent, prop);
    const area = areas[key] = { name, role: room ? 'dungeon' : key === 'emberleaf' ? 'town' : key === 'quietground' ? 'finale' : 'wild',
      look, shape, stage: key, hour, room, note, exits: [exit(previous, 21, 30, 0, -2, areas[previous].name)], bars: [],
      operation: { rank, clue, code, brief, ambush, target: 'seal', zone: [21, 19] },
      people: [{ ...resident, at: [[19, 26], [23, 27], [18, 24], [24, 23], [21, 25]][(i + j * 2) % 5], lines: [brief, clue], after: [key, 'seal', [fight.won]] }],
      rest: [j % 2 ? 27 : 15, 27], props: [[prop, 17, 16], [prop, 25, 16]],
      fights: [{ key: 'seal', main, ...fight }] };
    if (main) road.push([key, 'seal']);
    if (!j) {
      const last = i && routes[i - 1].at(-1);
      const e = exit(key, 9 + i * 6, 8, 0, 2, rank + ' · ' + name, i ? 'rank' + rank : undefined);
      hub.exits.push(e);
      if (last) hub.bars.push(gate(e, 'Finish the operation at ' + areas[last].name + ' first.', [last, 'seal']));
    } else {
      const before = areas[previous], e = exit(key, 21, 8, 0, 2, name, 'pass');
      before.exits.push(e);
      before.bars.push(gate(e, 'Win ' + before.fights[0].name + ' to pass.'));
      before.fights[0].opens = 'pass';
    }
    if (j === path.length - 1 && i < 4) {
      const shortcut = exit(key, i < 2 ? 6 : 36, i % 2 ? 23 : 17, i < 2 ? 2 : -2, 0, rank + ' · ' + name, 'return' + rank);
      hub.exits.push(shortcut);
      hub.bars.push(gate(shortcut, 'Open this shortcut from ' + name + '.', [key, 'seal']));
      const e = exit('fivegate', 21, 8, 0, 2, 'Shortcut to Fivegate', 'pass');
      area.exits.push(e);
      area.bars.push(gate(e, 'Win ' + fight.name + ' to open the return path.'));
      area.fights[0].opens = 'pass';
    }
    return area;
  }
  operation('hollowlog', 'Hollow Log Trail', 'grove', 'fork', 'cedars', '#85c653', 'nk_lamp', 'dawn',
    'A split cedar carries whispers from end to end. Two sets of tracks vanish under the bark.', courier,
    'One tap for each footprint in a pair. That means two bells here.', '2', 'Retrieve the ferry dispatch. Try the flank if the patrol hears you.', 'TenTen',
    { name: 'Under the Bark', at: [15, 13], lv: 6, kind: 'guard', foes: ['Kiba Inuzuka'], hp: 2.35,
      intro: 'A tracking drill blocks the hollow cedar. Watch for the rush.', won: 'You find two orders in the same tube, both signed at noon.' });
  operation('lowmoss', 'Lowmoss Ferry', 'marsh', 'isles', 'tarn', '#47cfcd', 't_reed', 'dusk',
    'Every punt is loaded. A line of families waits on each bank for someone to blink first.', { name: 'Puntmaster Wick', sprite: 'npc_captain', role: 'ferryman' },
    'One crossing, one bell. Keep the other boat tied up.', '1', 'Stop the false crossing at the north bank.', 'Suigetsu Hozuki',
    { name: 'Mist on the Towline', at: [26, 13], lv: 8, kind: 'boss', foes: ['Zabuza'], hp: 0.5, mechanics: ['INTIMIDATION'],
      intro: 'Mist rolls over the river. A blade strikes the mooring post.', won: 'Both boats stay put. Exam paper lines the forged envelope. Take the shortcut home for rank C.' });
  operation('rainhook', 'Rainhook Gorge', 'storm', 'switchback', 'stair', '#7894d9', 'nk_stonelamp', 'moon',
    'Rain falls in long slanting sheets. Dry rectangles on the cliff mark missing exam notices.', guide,
    'Count the dry corners of a sheet with one corner torn off.', '3', 'Recover the missing notices.', 'Zabuza',
    { name: 'Crosswind Pair', at: [22, 13], lv: 9, kind: 'pack', foes: ['Sakon', 'Tayuya'], hp: 1.52,
      intro: 'A flute note cuts through the rain. Two shadows meet at the bend.', won: 'A kite string is sewn through the scraps. Climb to the launch point.' });
  operation('kitefall', 'Kitefall Cliffs', 'highlands', 'spiral', 'pass', '#fabf52', 'nk_rack', 'dawn',
    'Broken kites skate uphill on a rising wind. Their tails are made of numbered paper.', courier,
    'A kite has two sticks. Sound one bell per stick.', '2', 'Catch a kite before the papers scatter.', 'Sai',
    { name: 'Wind at Your Back', at: [28, 13], lv: 9, kind: 'duel', foes: ['Temari'], hp: 1.39,
      intro: 'A folding fan opens across the trail. Brace for the gust.', won: 'The exam numbers repeat. Somebody is printing extra passes.' });
  operation('bellcourt', 'Bellcourt Exams', 'meadow', 'ring', 'terraces', '#cf432d', 'nk_lamp', 'dawn',
    'The chalk ring is swept clean between heats. Nobody has swept the footprints off the roof.', { name: 'Examiner Flax', sprite: 'npc_captain', role: 'timekeeper' },
    'Ring for the winner alone. No second place today.', '1', 'Pass both rounds and compare the entry slips.', 'Neji Hyuga',
    { name: 'Noon Qualifier', at: [21, 13], lv: 9, kind: 'boss', rounds: [['TenTen'], ['Rock Lee']], hp: [0.62, 0.45], mechanics: ['ENRAGE'],
      intro: 'A weapons trial, then a race against a close-range specialist.', between: ['The last kunai falls point down. The speed trial begins.'], won: 'A duplicate pass points to the dunes. Rank B opens back at Fivegate.' });
  operation('glassdune', 'Glassdune Flats', 'steppe', 'field', 'terraces', '#de983b', 'o_rubble', 'dusk',
    'Sand has fused into a glass road. Under it lie the red roofs of a much older village.', { name: 'Kilnhand Tassel', role: 'glass cutter', sprite: 'npc_miner' },
    'One for each pane in a three-panel screen.', '3', 'Trace the sheets of glass used to copy stamps.', 'Kankuro',
    { name: 'Cut Glass', at: [16, 13], lv: 10, kind: 'guard', foes: ['Kimimaro', 'Jirobo'], hp: 1.25,
      intro: 'A bone blade and a wall of earth cut off the glass road.', won: 'Steam clouds the glass. The bathhouse mark appears in reverse.' });
  operation('emberleaf', 'Emberleaf Baths', 'ember', 'streets', 'fold', '#ed7935', 'nk_stonelamp', 'dusk',
    'Steam rolls from a row of bathhouses. Scarlet ink trickles from a drain that should run clear.', { name: 'Twill', role: 'silk dyer', sprite: 'npc_oldman' },
    'One bell for the hot tap, one for the cold.', '2', 'Find the drain carrying the stolen ink.', 'Kurenai Yuhi',
    { name: 'Steam Screen', at: [21, 13], lv: 11, kind: 'duel', foes: ['Sakura Haruno'], hp: 0.84, mechanics: ['REGENERATION'],
      intro: 'The medic across the pool can recover between blows. Keep up the pressure.', won: 'The drain runs uphill into a library that closed last winter.' });
  areas.emberleaf.houses = [[10, 10, 5, 3, 'Steam Works', 'leafBlue', 22], [27, 10, 6, 3, 'Red Pool', 'leafRed', 30], [26, 20, 4, 3, 'Bath Tokens', 'leafRed', 20]];
  areas.emberleaf.people.push({ ...courier, at: [24, 25], lines: ['I followed the pipes. Two valves, two notes. The dry route skirts the patrol.'] });
  areas.emberleaf.services = ['Steam Works', 'Trace the ink', 'Medical Ninja', 'Katsuyu', 'seal'];
  operation('inkwell', 'Inkwell Library', 'grove', 'rooms', 'mill', '#ac4969', 'nk_ledger', 'inside',
    'The books have no pages. Every shelf hides a block for printing the same order.', guide,
    'One copy survived the wash. Ring for the survivor.', '1', 'Steal back the master stamp.', 'Anbu Kakashi Hatake',
    { name: 'The Borrowed Seal', at: [25, 13], lv: 11, kind: 'boss', foes: ['Jiraiya'], hp: 0.28, mechanics: ['INTIMIDATION'],
      intro: 'A veteran guards the stamp from the top of a shelf.', won: 'Our own stamp. The paper smells of lake reeds. Return to Fivegate for rank A.' }, 'tatami');
  operation('frostreed', 'Frostreed Lake', 'frost', 'ring', 'tarn', '#91dbed', 't_reed', 'moon',
    'Reeds frozen in the ice bend toward a hole in the shore. Warm air whistles through it.', courier,
    'Three reeds in a bundle. Tap once for each.', '3', 'Follow the reeds to the hidden press.', 'Kisame',
    { name: 'Reed Cutters', at: [14, 13], lv: 12, kind: 'pack', foes: ['Shino Aburame', 'Hinata Hyuga'], hp: 1.25,
      intro: 'A swarm crosses the ice. Beyond it a second challenger waits in a low stance.', won: 'The ice breaks in a neat square. A paper lantern shines below.' });
  operation('paperlantern', 'Paper Lantern Caves', 'crypt', 'maze', 'hollow', '#ffa848', 'nk_lamp', 'deep',
    'Hundreds of lanterns dry above the press. Each shade bears the name of a family at the ferry.', { name: 'Puntmaster Wick', role: 'ferryman', sprite: 'npc_captain' },
    'One flame survives in the wet. All the others are painted.', '1', 'Find the list of families marked for evacuation.', 'Sasori',
    { name: 'Folded Wings', at: [27, 13], lv: 13, kind: 'duel', foes: ['Konan'], hp: 0.36, mechanics: ['INTIMIDATION'],
      intro: 'A sheet unfolds into a wing. More paper lifts from the press.', won: 'Each family has a departure time. All point to the tower bell at noon.' });
  operation('watchbell', 'Watchbell Tower', 'ruins', 'shaft', 'salt', '#e75a43', 'nk_candle', 'inside',
    'The tower ropes vanish into the ceiling. Each is tied to a gate in a different village.', guide,
    'Ring for both banks of the river.', '2', 'Cut the false alarm before both banks empty.', 'Itachi Uchiha',
    { name: 'The Bell Pull', at: [21, 13], lv: 13, kind: 'boss', foes: ['Tsunade'], hp: 0.43, mechanics: ['INTIMIDATION'],
      intro: 'A pull from the platform draws the ropes tight. Dislodge the guard before the stroke.', won: 'The ropes fall slack. A second bell answers from the proving ground. Rank S is open.' }, 'wood');
  operation('quietground', 'Quiet Proving Ground', 'moor', 'fork', 'stair', '#fc965e', 'nk_stonelamp', 'night',
    'The school ring, the ferry ropes and the missing notices meet here. Someone has built a full-size rehearsal of the evacuation.', courier,
    'The ferry rang once. The tower rang twice. Give their sum.', '3', 'Replace the false order with an all-clear for both banks.', 'EMS Sasuke',
    { name: 'The Countermand', at: [24, 13], lv: 14, kind: 'boss', foes: ['Might Guy'], hp: 0.56, mechanics: ['ENRAGE', 'DAMAGE_CHECK'],
      intro: 'The bell is already swinging. A green blur guards the last order. Hold through the surge.', won: 'The all-clear travels faster than fear. On both banks, families unpack in the sun. The Echo Vault accepts challengers.' });
  operation('echovault', 'Echo Vault', 'crypt', 'rooms', 'salt', '#cbb3ff', 'nk_candle', 'inside',
    'A bronze bell lies on its side. In its mouth even a whisper sounds like a thousand runners.', { name: 'Examiner Flax', role: 'keeper of records', sprite: 'npc_captain' },
    'Cancel the echo. Of two identical sounds count only the first.', '1', 'Optional mastery trial. Beat the vault record.', 'Kakashi Hatake',
    { name: 'Beyond the Echo', at: [19, 13], lv: 15, kind: 'boss', foes: ['Six paths Sage Naruto'], hp: 0.21, mechanics: ['INTIMIDATION', 'DAMAGE_CHECK'],
      intro: 'A golden glow races along the bronze. Stand your ground through the last exchange.', won: 'The examiner files the first silent finish in the history of the vault.', leaves: 'orb' }, 'stone');
  areas.hollowlog.fights.push({ key: 'spar', name: 'Split Log Spar', at: [28, 22], kind: 'duel', foes: ['Naruto Uzumaki'], lv: 7, hp: 0.89, intro: 'A practice circle, a single opponent and far too many shadows.', won: 'The hollow trunk spills a hidden parcel.', leaves: 'shard' });
  areas.inkwell.fights.push({ key: 'ambush', name: 'Between Shelves', at: [12, 14], kind: 'pack', rounds: [['Sai'], ['Shikamaru Nara', 'Asuma Sarutobi']], lv: 11, hp: [3.2,1.15], intro: 'An ink drawing peels off a page.', between: ['The shelves swing apart and a shadow stretches down the aisle.'], won: 'A bookmark falls out of the ledger.', leaves: 'orb' });
  areas.lowmoss.secret = { kind: 'carry', name: 'Lost in Transit', hint: 'Take the letter from the west bank to the east.', parts: [['Wet Letter', 10, 24], ['Ferry Box', 32, 16]], sprites: ['nk_sheetred', 'nk_post'],
    step: 'You tuck the letter inside your coat.', wrong: 'A letter is missing from the west bank.', done: 'A reply waits inside. A small girl thanks you for finding her cat.', reward: { gold: 115, items: { shard: 1 } } };
  areas.paperlantern.secret = { kind: 'count', name: 'Hidden in the Folds', hint: 'Count the sealed sheets beside the lamps.', answer: 3, choices: [1, 2, 3, 4],
    parts: [['Sealed Sheet', 11, 22], ['Sealed Sheet', 24, 10], ['Sealed Sheet', 30, 17], ['Ledger', 16, 25]], sprites: ['nk_sheetred', 'nk_sheetred', 'nk_sheetred', 'nk_ledger'],
    step: 'Another family has made it home.', ask: 'How many homes are safe?', wrong: 'The ledger does not balance.', done: 'The ledger snaps shut. Behind it lies the emergency fund.', reward: { gold: 190, items: { elixir: 1 } } };
  areas.watchbell.secret = { kind: 'run', name: 'Last Wick', hint: 'Rush a spark from the lower brazier to the lookout lamp in 38 steps.', steps: 38,
    parts: [['Lower Brazier', 16, 26], ['Lookout Lamp', 27, 11]], sprites: ['nk_hotstone', 'nk_lamp'], step: 'You cup a spark against the draft.',
    out: 'The spark dies. Fetch another at the lower brazier.', wrong: 'The lookout lamp needs a spark.', done: 'A second light answers from the lake. A runner left supplies for you.', reward: { gold: 180, items: { shard: 2 } } };
  areas.quietground.secret = { kind: 'order', name: 'The Roll Call', hint: 'Signal the villages in courier order. Ferry first, then baths, then lake.',
    parts: [['Ferry Lamp', 13, 23], ['Bathhouse Lamp', 30, 15], ['Lake Lamp', 16, 10]], sprite: 'nk_lamp', step: 'One more village answers.',
    wrong: 'The chain broke. Go back to the ferry lamp.', done: 'Three safe villages send their thanks in one parcel.', reward: { gold: 225, items: { orb: 1 } } };
  const posts = {
    fivegate: ['s022fc2e3'],
    hollowlog: ['s022fc2f0'],
    lowmoss: ['s022fc2fd'],
    rainhook: ['s02301b0d'],
    kitefall: ['s02d2ae5c'],
    bellcourt: ['s02d2ae69', 's02ffe254', 's02455e50'],
    glassdune: ['s9ca6e6b6', 's02d2ae76', 's02d2ae83'],
    emberleaf: ['s020a8117', 's02d2ae90', 's9ca6e6b0'],
    inkwell: ['s02455e36', 's9ca6e6b4', 's02455e0c', 's02301ac4'],
    frostreed: ['s02455e5d', 's02455e7f', 's020cdc4f', 's9ca6e6bb'],
    paperlantern: ['s020a8124', 's02ffe261', 's9ca6e6b9', 's020a8131'],
    watchbell: ['s02455ea0', 's9ca6e6ba', 's02301b29', 's02455e43', 's02301ae0'],
    quietground: ['s9ca6e6aa', 's020cdc5c', 's72815369', 's72815360', 's7281536d', 's7281536e'],
    echovault: ['s7281536a', 's7281536b', 's72815361', 's02fc28fd', 's02fc28f0', 's7281536c', 's02fc28a6'],
  };
  const spots = [[9, 16], [32, 25], [12, 28], [32, 12], [9, 23], [25, 28], [14, 10]];
  Object.entries(posts).forEach(([key, list], i) => list.forEach((mission, j) => {
    const at = key === 'fivegate' ? [9, 20] : spots[(j + i) % spots.length];
    areas[key].fights.push({ key: mission, kind: 'board', at, mission });
  }));
  data.worlds.push({
    universe: 'Naruto', name: 'The Five Bells', hub: 'fivegate', start: 'shinobi', chart, stages, areas, plain: [], flowers: { storm: ['t_reed'], ember: ['o_rubble'], ruins: ['o_rubble'] }, road, roadName: 'Shinobi Operations',
    finale: { area: 'quietground', key: 'seal' }, ending: { line: '🔔 The five bells sound the all-clear.', hour: 'dawn' },
    doors: [{ on: 'shinobi', at: [50, 37], land: [48, 39], face: 'down', to: 'fivegate', name: 'Shinobi Operations · Fivegate', sprite: 'nk_waymark' }],
    greeters: [{ ...courier, on: 'shinobi', at: [49, 36], lines: ['Take this post to Fivegate Market. Ask the runners for the bell count. You can distract a patrol or skirt its edges.'] }],
  });
})(typeof window !== 'undefined' ? window : globalThis);
