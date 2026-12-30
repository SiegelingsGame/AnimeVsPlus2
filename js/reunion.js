/* The reunion: how the search for the hero's sister ends (pure data and rules, no drawing).
 * Two films on one small map, with a fight between them. The meeting is from The Unbound (PR #135), its confrontation.
 * js/reunion_cinematic.js draws the films, js/unbound.js says when they are due. Godot: two AnimationPlayer scenes and a battle Resource. */
(function (root) {
  'use strict';
  const MAP = 'reunion:table';
  // Times are milliseconds, places are tiles measured from the middle of the island (at), like js/prologue.js.
  // `parts` grow from 0 to 1 between their two times. `you`: the hero's own words (the caption shows the hero's name).
  const table = {
    key: 'table', title: 'The second chair', map: MAP, at: [13.5, 13], you: 'you', sister: 1.45, hero: [-5.5, -1.3], boy: 17,
    parts: { walk: [2600, 6200], call: [21600, 23400], answer: [23200, 25200], stand: [39800, 40600], gold: [44600, 46600] },
    tugs: [], end: 51800,
    captions: [[500, 2900, '', 'The second chair'],
      [3300, 6300, null, 'Past the scar in the sky, somebody had set a table for two.'],
      [6900, 9300, 'Your sister', '“I wondered how tall you’d gotten.”'], [9600, 11600, 'you', '“I’ve been looking for you.”'], [11900, 13300, 'Your sister', '“I know.”'],
      [13700, 16000, 'you', '“Then why didn’t you come home?”'], [16400, 19600, 'Your sister', '“Because every time I tried, somebody else needed me.”'],
      [19700, 23800, 'Your sister', '“That boy with his mother. Do you know what he asked me when she opened her eyes?”'],
      [24000, 27200, 'Your sister', '“Who’s looking after your little one?”'],
      [27400, 31200, 'Your sister', '“Four hundred calls since then. Every time, I left somebody behind. Somebody like you.”'],
      [31500, 35300, 'Your sister', '“Aurelion promised me one world where nobody is ever taken away. No more calls.”'],
      [35700, 38900, 'you', '“And nobody could ever leave. Or choose. Or come home.”'],
      [39400, 42000, 'Your sister', '“I can still finish it. Go home, little one.”'], [42300, 44500, 'you', '“Not without you.”'],
      [45000, 47900, 'Your sister', '“Then breathe. Find your Focus.”'], [48200, 51200, 'Your sister', '“Show me how strong you got.”']],
    sounds: [[500, 'whoosh'], [21600, 'summon'], [22600, 'summon'], [23300, 'thunder'], [39800, 'whoosh'], [44600, 'resolve'], [46200, 'thunder'], [48200, 'focus']],
    music: [[0, 'abyss'], [20000, 'cave'], [27600, 'abyss'], [44600, 'boss']],
    shots: [
      [0, 3000, [-7, 6.5, 14], [-5, 4.6, 11.5], [-1, 1, -1], [-1, 1, -1], 42],
      [3000, 6600, [-3.2, 1.7, 7.4], [-1, 1.5, 6.6], [-2, 0.9, 0], [0, 0.9, 0], 40],
      [6600, 11700, [0.6, 1.35, 5.4], [0.3, 1.25, 4.6], [0.5, 0.85, 0], [0.4, 0.85, 0], 36],
      [11700, 16200, [-0.6, 1.25, 4.6], [-0.4, 1.2, 4.2], [0, 0.85, 0], [-0.1, 0.85, 0], 36],
      [16200, 20000, [1.2, 1.15, 4.2], [1.3, 1.1, 3.5], [1.1, 0.85, 0], [1.3, 0.85, 0], 34],
      [20000, 23500, [16.6, 1.6, 5.6], [16.8, 1.4, 4.8], [17, 0.7, 0], [17, 0.7, 0], 36],
      [23500, 27500, [15.6, 1.5, 5.6], [15.4, 1.7, 6.6], [16.3, 0.9, 0], [16.1, 1, 0], 40],
      [27500, 35500, [0.7, 1.15, 4.4], [1.1, 1.05, 3.6], [0.9, 0.85, 0], [1.2, 0.85, 0], 35],
      [35500, 39200, [-0.9, 1.1, 4.4], [-1, 1.05, 3.8], [-0.7, 0.85, 0], [-0.9, 0.85, 0], 35],
      [39200, 44500, [-0.1, 1.5, 6.4], [0, 1.2, 5.6], [0.1, 0.9, 0], [0.1, 0.95, 0], 38],
      [44500, 51800, [0.2, 0.8, 5.2], [0.1, 1.5, 8.4], [0.3, 1.2, 0], [0.1, 1.4, -1], 42]],
  };
  const home = {
    key: 'home', title: 'Three tugs', map: MAP, at: [13.5, 13], you: 'you', sister: 1.45, hero: [-1.3, 0.55], boy: null,
    // `call`: the circle comes for her again · `lift`: it starts to take her · `walk`: the hero steps in · `burst`: it breaks
    parts: { rise: [6300, 7100], call: [7300, 9000], lift: [10200, 13800], walk: [13600, 14500], burst: [17900, 18900] },
    tugs: [15000, 15900, 16800, 31900, 32500], end: 35200,
    captions: [[700, 3200, 'Your sister', '“When did you get so strong?”'], [3500, 6000, 'you', '“I had a good teacher.”'],
      [7700, 10200, 'Your sister', '“No. Not again. Not now!”'],
      [10600, 13900, null, 'Focus. Beneath the call, you hear her own breath.'],
      [14500, 17800, null, 'Your Resolve holds the circle open. Hers lets her say no.'],
      [19300, 22100, 'Your sister', '“It let go. It’s never let go before.”'], [22500, 25500, 'Your sister', '“Whoever called still needs somebody.”'],
      [25900, 29300, 'you', '“Then we’ll go together. And afterward we’ll come home.”'],
      [29700, 31600, 'Your sister', '“Two tugs?”'], [31900, 34500, 'you', '“Two tugs.”']],
    sounds: [[7300, 'summon'], [8300, 'summon'], [10200, 'rumble'], [12200, 'rumble'], [13700, 'whoosh'], [15000, 'blip'], [15900, 'blip'], [16800, 'blip'], [17900, 'crit'], [18000, 'thunder'], [18600, 'whoosh'], [31900, 'blip'], [32500, 'blip']],
    music: [[0, 'cave'], [7300, 'boss'], [18900, 'home']],
    shots: [
      [0, 3400, [1.6, 1, 4.6], [1.3, 0.9, 3.9], [1, 0.6, 0], [1, 0.6, 0], 36],
      [3400, 7200, [-0.6, 1.3, 4.8], [0, 1.2, 6.4], [-0.9, 0.8, 0], [0.1, 0.8, 0], 36],
      [7200, 10400, [1.9, 4.6, 5.2], [1.4, 3.6, 5], [0.9, 0.3, 0], [0.9, 0.5, 0], 38],
      [10400, 14300, [-0.2, 0.9, 7.6], [0, 0.9, 6.6], [0.1, 1.1, 0], [0.2, 1.15, 0], 40],
      [14300, 17800, [0.9, 1.1, 4.8], [1, 1.1, 3.9], [0.9, 0.95, 0], [1, 1, 0], 36],
      [17800, 22300, [1, 1.3, 5], [0.9, 1.3, 5.6], [0.95, 0.9, 0], [0.9, 0.9, 0], 38],
      [22300, 29500, [0.6, 1.15, 4.8], [0.9, 1.1, 4], [0.8, 0.85, 0], [0.9, 0.85, 0], 36],
      [29500, 35200, [0.9, 1.1, 4.2], [0.4, 5.4, 13], [0.95, 0.8, 0], [0.2, 1.6, -2], 38]],
  };
  const films = { table, home };
  // The people of the vision: nobody the hero could mistake for family.
  const boy = { body: 'male', head: 'human', hair: 'curly', torso: 'shirt', legs: 'pants', feet: 'shoes', weapon: 'wand', colors: { skin: 'bronze', hair: 'black', eye: 'brown', torso: 'forest', legs: 'gray', feet: 'brown' } };
  const mother = { body: 'female', head: 'human', hair: 'long', torso: 'robe', legs: 'pants', feet: 'shoes', weapon: 'wand', colors: { skin: 'bronze', hair: 'black', eye: 'brown', torso: 'white', legs: 'forest', feet: 'brown' } };

  // The last fight. The level follows the party the way every boss does (D.ZONE_SCALE). ALMIGHTY_WILL: she gets up once with her Resolve back.
  const fight = { name: 'Your sister', title: 'Your sister', cls: 'SWORDSMAN', element: 'SWORD', enhancer: 'ATK', level: 33, hpMult: 1.3, mechanics: ['OVERWHELMING_POWER', 'ALMIGHTY_WILL'], ri: 5, biome: 'rift',
    won: 'She lowers the sword first. “You kept breathing,” she says. “I was counting.”', next: 'Go to her' };
  function victory(state, units) {
    const hero = units.find(u => u.side === 'party' && u.charId === state.heroId);
    if (hero?.stats?.summons) return 'She lowers her sword. “When you called, I watched the circle. I was afraid someone else would disappear.”';
    if (hero?.resolveGains) return '“I saw your Resolve flare. For a moment I thought I was watching myself get up.” She lowers her sword.';
    if (hero?.focusGains) return fight.won;
    if (units.some(u => u.side === 'party' && u !== hero && u.stats?.dealt)) return '“You let someone else strike while I watched you. I never learnt to share a fight.” Her sword dips.';
    return 'Her sword touches the ground. “You could have called for someone. You stayed here with me.”';
  }
  const ask = {
    first: { lines: ['The cord points straight up, at the scar Oracle Lys calls the Traveler. The smallest ring of the Orrery has stopped, and there’s a door in it just your size.'], go: 'Go to her' },
    again: { lines: ['The door is still open, and the second chair is still empty. She’s waiting for you to get up.'], go: 'Face her again' }, stay: 'Not yet' };
  // Willowmere, after the walk in: Guard Holt gets to fill in the line he left empty (js/town_life.js).
  // They walk up from the foot of the main street, just north of the Universe Rift (which stands on the last row by then).
  const arrival = { from: [15, 23], to: [15, 20], sister: [16, 23], words: ['That evening', 'Home'],
    lines: ['Hold there. Name, for the tally. Yours I’ve got. Hers I’ve had a line open for.', 'There. Two names, same road, same evening. That’s everybody.', 'Go on in, the pair of you. Somebody’s kept supper.'] };
  // She lives in Willowmere now. `home`: her tile there. She says the next lines each time, then starts over.
  const person = { id: 'sister', name: 'Your sister', home: [17, 20], lines: [
    ['I slept until noon. Nobody called. I kept waiting for the floor to light up, and it was only the baker.'],
    ['Holt asked what I do. I said I answer people. He said he’d put “postal service”.'],
    ['I heard a call while I was kneading bread. I asked who else could go. Three voices answered. I got to finish the loaf.'],
    ['You still breathe out too early before a Resolve. I’m not saying it cost you anything. I’m saying I noticed.']] };

  /** What is happening `t` ms into a film. */
  function at(scene, t) {
    const f = { walk: 0, call: 0, answer: 0, stand: 0, gold: 0, rise: 0, lift: 0, burst: 0 };
    for (const [name, [from, to]] of Object.entries(scene.parts)) f[name] = Math.max(0, Math.min(1, (t - from) / (to - from)));
    const last = scene.tugs.findLast(v => t >= v), since = last == null ? Infinity : t - last;
    f.tug = since < 420 ? 1 - since / 420 : 0; f.taut = scene === home && t >= scene.tugs[0] && f.burst < 1 ? 1 : 0;
    f.quake = Math.max(scene === home ? f.lift * (1 - f.burst) * 0.6 : 0, f.tug * 0.4, f.burst > 0 && f.burst < 1 ? 1.2 * (1 - f.burst) : 0, f.gold > 0 && f.gold < 1 ? 0.4 : 0);
    return f;
  }
  /** The film in words, for whoever plays with cutscenes off: [who, line] in order. The place name at the start is left out. */
  const told = scene => scene.captions.filter(c => c[2] !== '').map(c => [c[2] === scene.you ? 'You' : c[2] || '', c[3]]);

  /** An island in the dark with a table for two, and a second one, far off, with the boy who called. Nobody can walk here. */
  let map = null;
  function build({ K, makeMap, set }) {
    if (map) return map;
    const m = makeMap(MAP, 44, 26, { biome: 'rift', name: 'The second chair', kind: 'town', theme: 'townSanctum' });
    m.biomeAt = () => 'rift'; m.region = 5; m.litStreets = m.island = true; m.spawn = { x: 13, y: 16 };
    m.tiles.fill(K.VOID);
    for (const [cx, cy, rx, ry] of [[13.5, 13, 7.4, 3.9], [30.5, 13, 3.6, 2.6]]) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) < 1) set(m, x, y, K.PLAZA);
    const put = (x, y, key, scale = 1) => m.objs.push({ x, y, key, scale, block: true });
    put(13, 12, 'f_table'); put(12, 12, 'f_chair'); put(14, 12, 'f_chair');
    for (const [x, y] of [[9, 11], [17, 11], [10, 15], [17, 15]]) put(x, y, 'tp_starlamp', 1.5);
    put(32, 12, 'f_bed'); put(29, 12, 'f_lamp');
    return map = m;
  }
  root.AVReunion = { MAP, films, boy, mother, fight, victory, ask, arrival, person, at, told, build };
})(typeof window !== 'undefined' ? window : globalThis);
