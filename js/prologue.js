/* ANIME VS+ — the prologue of a new game: "The last night" (pure data and rules, no drawing).
 * The player's big sister, the strongest fighter in their world, is summoned away the moment before she wins.
 * Their universe ends, and years later they walk into Willowmere. The story comes from The Unbound (PR #135).
 * js/prologue_cinematic.js draws it. Godot: this table drives an AnimationPlayer; the map is a small TileMap scene. */
(function (root) {
  'use strict';
  const MAP = 'prologue:home';
  // Times are milliseconds from the start. Places are tiles measured from the sister (SCENE.at).
  const SCENE = {
    key: 'beat:unbound:origin', title: 'The last night', map: MAP, at: [15.5, 13], child: [13.9, 13.15], color: '#ff5a8f',
    tear: [1.2, 5.4, -7], // where the sky opens: right, up, away
    // each part grows from 0 to 1 between its two times
    parts: { tear: [9000, 11400], loom: [10600, 13800], fall: [16700, 17300], focus: [19000, 20600], resolve: [21900, 23600], rise: [23000, 23900], charge: [24800, 27800],
      circle: [28000, 29600], taken: [33900, 35400], ruin: [39000, 45600], stars: [45600, 50200] },
    blows: [[13300, 1], [14400, 1], [15500, 1], [16700, 0]], // when a blow lands; 1: she cuts it down
    calm: [6000, 6700], // two tugs in the quiet: I'm here
    tugs: [31700, 32500, 33300], // three: come get me
    end: 50600,
    captions: [[600, 3000, '', 'The last night'],
      [3400, 6000, 'Your sister', '“Two tugs on the cord means I’m here.”'], [6300, 8800, 'Your sister', '“Three means come get me.”'],
      [9600, 12400, null, 'You were eight when the sky split open.'],
      [12900, 16300, null, 'Your sister was the strongest fighter in your world. She stood in front of you.'],
      [19200, 21500, 'Your sister', '“Breathe. Find your Focus.”'], [21900, 24300, 'Your sister', '“And hold on to your Resolve!”'],
      [24800, 27800, null, 'She got up. For one beautiful second, you knew you were going to win.'],
      [28500, 31000, 'Your sister', '“A summoning circle? No. Not now!”'], [31500, 34400, null, 'You pulled the cord. One. Two. Three.'],
      [35700, 38700, null, 'The loose end fell into your hand.'], [39800, 44800, null, 'Without her, there was nobody left to hold up the sky.'],
      [46200, 50100, null, 'That was the last night of your universe. You were the only one who made it out.']],
    sounds: [[6000, 'blip'], [6700, 'blip'], [9000, 'thunder'], [9700, 'rumble'], [10600, 'thunder'], [11600, 'rumble'], [12600, 'rumble'], [13300, 'crit'], [14400, 'crit'], [15500, 'crit'], [16700, 'thunder'], [16800, 'ko'],
      [19000, 'focus'], [21900, 'resolve'], [23500, 'whoosh'], [24900, 'focus'], [26800, 'thunder'], [28000, 'summon'], [28900, 'summon'], [29800, 'summon'], [31700, 'blip'], [32500, 'blip'], [33300, 'blip'], [33900, 'summon'], [35300, 'whoosh'],
      [39000, 'rumble'], [40000, 'rumble'], [41000, 'thunder'], [42000, 'rumble'], [43000, 'rumble'], [44000, 'thunder'], [44800, 'rumble']],
    music: [[0, 'home'], [9000, 'boss'], [28000, 'abyss'], [35400, 'cave']],
    // [from, until, camera from, camera to, look from, look to, field of view]
    shots: [
      [0, 3200, [-5, 7.5, 15], [-2.5, 4.4, 11], [-0.4, 1, 0], [-0.6, 1, 0], 38],
      [3200, 6200, [-0.2, 1.5, 5.6], [-0.4, 1.35, 4.9], [-0.7, 0.75, 0], [-0.75, 0.75, 0], 36],
      [6200, 9000, [-1.4, 1.25, 4.6], [-1.1, 1.15, 4.1], [-0.85, 0.7, 0], [-0.8, 0.7, 0], 34],
      [9000, 13000, [-1.2, 1, 7.6], [-0.6, 0.9, 7.6], [0, 1.6, -1], [0.6, 3.1, -7], 46],
      [13000, 16700, [-0.6, 1.5, 7.2], [-0.2, 1.9, 8.2], [0.3, 2.3, -2], [0.3, 2.5, -2], 46],
      [16700, 21700, [1.5, 1, 4.6], [1, 0.85, 3.7], [0.1, 0.75, 0], [0.05, 0.65, 0], 36],
      [21700, 24600, [0.5, 0.8, 4.6], [0.2, 1, 6.2], [0, 0.9, 0], [0.1, 1.5, -1], 40],
      [24600, 28000, [-2.2, 1.2, 7], [-1.2, 1, 6.6], [0.1, 1.4, -2], [0.3, 1.9, -3], 46],
      [28000, 31300, [1.4, 5.4, 5.4], [0.7, 4.4, 5], [-0.2, 0.3, 0], [-0.3, 0.4, 0], 38],
      [31300, 34600, [-0.7, 1.2, 5.6], [-0.75, 1.15, 4.8], [-0.75, 0.9, 0], [-0.75, 0.95, 0], 36],
      [34600, 39000, [-1.2, 1.4, 5.4], [-1.5, 1.05, 3.8], [-1.2, 0.8, 0], [-1.5, 0.6, 0], 36],
      [39000, 45600, [-1.4, 1.8, 7], [-3, 12, 21], [-1, 1.6, -1], [0.4, 3.2, -4], 46]],
    // The last part plays in the real Willowmere, so nothing has to load between the story and the first step.
    // `camera` and `look` are where the shot starts, in tiles from arrival.to.
    arrival: { map: 'town:0', from: [15, 24], to: [15, 20], meet: { name: 'Guard Holt', at: [15, 18] }, // who is standing in the road
      later: 'Years later', place: 'Willowmere', black: 2300, pan: 5200, camera: [0.6, 6.2, 11.5], look: [0.4, 1.2, -6] },
  };
  /** The big sister takes after the player: same skin and hair colour. `look` is the hero's own (js/lpc_custom.js), or nothing. */
  function family(look) {
    const { skin = 'light', hair = 'chestnut', eye = 'brown' } = look?.colors || {}, face = { skin, hair, eye };
    return {
      sister: { body: 'female', head: look?.head || 'human', hair: 'highpony', torso: 'leather', cape: 'cape', legs: 'pants', feet: 'boots', weapon: 'katana', colors: { ...face, torso: 'charcoal', cape: 'red', legs: 'charcoal', feet: 'brown' } },
      child: { body: look?.body || 'male', head: look?.head || 'human', hair: look?.hair || 'messy', torso: 'shirt', legs: 'shorts', feet: 'shoes', weapon: 'wand', colors: { ...face, torso: 'yellow', legs: 'navy', feet: 'brown' } },
    };
  }
  /** What is happening `t` ms in: every part from 0 to 1, plus the ground's shaking, how far she is down, and the last blow and tug. */
  function at(t) {
    const S = SCENE, f = {};
    for (const [name, [from, to]] of Object.entries(S.parts)) f[name] = Math.max(0, Math.min(1, (t - from) / (to - from)));
    const since = list => { const last = list.findLast(v => t >= v); return last == null ? Infinity : t - last; };
    const blow = since(S.blows.map(b => b[0])), tug = Math.min(since(S.calm), since(S.tugs));
    f.down = f.fall * (1 - f.rise);
    f.hit = blow < 500 ? 1 - blow / 500 : 0; f.tug = tug < 420 ? 1 - tug / 420 : 0;
    f.dark = Math.max(f.tear, 0);
    f.quake = Math.max(f.tear * (1 - f.loom) * 0.8, f.hit, f.charge > 0 && f.circle < 1 ? f.charge * 0.25 : 0, f.ruin * 1.2, f.taken > 0 && f.taken < 1 ? 0.7 : 0);
    return f;
  }
  /** Only a new game sees it, once. Marked before it plays, so a reload in the middle never brings it back. */
  const due = state => !state.ws.keys[SCENE.key] && state.settings.cutscenes !== 'off';
  const mark = state => { state.ws.keys[SCENE.key] = 1; };

  /** The village the player grew up in. Nobody can walk to it. `tools` come from js/world.js. */
  let home = null;
  function build({ K, makeMap, set }) {
    if (home) return home;
    const m = makeMap(MAP, 32, 26, { biome: 'outskirts', name: 'Home', kind: 'town', theme: 'leafRed' });
    m.biomeAt = () => 'outskirts'; m.region = 0; m.litStreets = true; m.spawn = { x: 15, y: 20 };
    m.tiles.fill(K.GROUND); for (let i = 0; i < m.tiles.length; i++) m.variant[i] = i * 7 % 4;
    for (let y = 9; y <= 17; y++) for (let x = 8; x <= 23; x++) if (Math.hypot((x - 15.5) / 7.6, (y - 13) / 4.4) < 1) set(m, x, y, K.PLAZA);
    for (let y = 17; y < 26; y++) for (const x of [15, 16]) set(m, x, y, K.PLAZA);
    for (const [x, y, theme] of [[5, 5, 'leafRed'], [20, 4, 'leafBlue'], [2, 13, 'leafBlue'], [25, 12, 'leafRed'], [11, 2, 'timber']])
      m.buildings.push({ type: 'house', x, y, w: 5, d: 3, theme, wallH: 22, door: { x: x + 2, y: y + 2 } });
    for (const [x, y] of [[10, 10], [21, 10], [10, 16], [21, 16]]) m.objs.push({ x, y, key: 't_lamp', scale: 1, block: true });
    for (const [x, y, key] of [[8, 8, 't_bench'], [18, 7, 'f_barrel'], [19, 7, 'f_crate'], [9, 18, 't_cart'], [22, 18, 't_hay']]) m.objs.push({ x, y, key, scale: 1, block: true });
    return home = m;
  }
  root.AVPrologue = { MAP, SCENE, at, due, mark, family, build };
})(typeof window !== 'undefined' ? window : globalThis);
