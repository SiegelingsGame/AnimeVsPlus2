/* ANIME VS+ — the prologue of a new game: "The last night" (pure data and rules, no drawing).
 * Something is coming for their universe. The player's big sister jumps into the portal to stop it and is winning when a summoning circle
 * takes her. Outside, the child feels three tugs, the cord breaks, and the thing comes through.
 * Their universe ends, and years later they walk into Willowmere. The story comes from The Unbound (PR #135).
 * js/prologue_cinematic.js draws it. Godot: this table drives an AnimationPlayer; the map is a small TileMap scene. */
(function (root) {
  'use strict';
  const MAP = 'prologue:home';
  // Times are milliseconds from the start. Places are tiles measured from the sister (SCENE.at).
  const SCENE = {
    key: 'beat:unbound:origin', title: 'The last night', map: MAP, at: [15.5, 13], child: [13.9, 13.15], color: '#ff5a8f',
    tear: [1.2, 5.4, -7], // where the sky opens: right, up, away
    window: [-5.2, 2.1, -3.4], // inside the portal: the way she came in, with home on the other side
    // each part grows from 0 to 1 between its two times. From `inside[0]` to `inside[1]` we are in the portal with her; the rest is outside, with the child.
    inside: [20500, 38900],
    parts: { tear: [9000, 11400], loom: [11800, 14600], leap: [18900, 20500], fall: [25300, 25900], focus: [27400, 29000], resolve: [30200, 31900], rise: [31300, 32200], charge: [32900, 35300],
      circle: [35500, 37000], taken: [37200, 42600], snap: [42700, 43600], emerge: [46300, 49400], ruin: [49800, 56400], stars: [56400, 61000] },
    blows: [[22200, 1], [23200, 1], [24200, 1], [25300, 0]], // when a blow lands; 1: she cuts it down
    calm: [6000, 6700], // two tugs in the quiet: I'm here
    tugs: [39700, 40700, 41700], // three, from the other end: come get me
    end: 61400,
    captions: [[600, 3000, '', 'The last night'],
      [3400, 6000, 'Your sister', '“Two tugs on the cord means I’m here.”'], [6300, 8800, 'Your sister', '“Three means come get me.”'],
      [9400, 11900, null, 'You were eight when the sky split open.'],
      [12100, 15100, null, 'Something on the other side was coming for your whole universe.'],
      [15400, 18600, 'Your sister', '“Hold the cord. I’m going in there to stop it.”'],
      [21000, 24600, null, 'She jumped into the portal and fought it on the other side.'],
      [27400, 29700, 'Your sister', '“Breathe. Find your Focus.”'], [30000, 32500, 'Your sister', '“And hold on to your Resolve!”'],
      [32800, 35400, null, 'She got back up. She was winning.'],
      [35700, 38700, 'Your sister', '“A summoning circle? No. Not now!”'], [39100, 42300, null, 'Three tugs on the cord. Come get me.'],
      [42900, 45900, null, 'Then the cord broke. Somebody had pulled her into another world.'],
      [46400, 49600, null, 'With her gone, nothing was left to stop it coming through.'], [50400, 55600, null, 'It tore your universe apart.'],
      [57000, 60900, null, 'That was the last night of your universe. You were the only one who made it out.']],
    sounds: [[6000, 'blip'], [6700, 'blip'], [9000, 'thunder'], [9700, 'rumble'], [11800, 'rumble'], [12600, 'thunder'], [13600, 'rumble'], [18900, 'whoosh'], [20300, 'summon'],
      [22200, 'crit'], [23200, 'crit'], [24200, 'crit'], [25300, 'thunder'], [25400, 'ko'], [27400, 'focus'], [30200, 'resolve'], [31800, 'whoosh'], [33000, 'focus'], [34400, 'thunder'],
      [35500, 'summon'], [36400, 'summon'], [37300, 'summon'], [39700, 'blip'], [40700, 'blip'], [41700, 'blip'], [42700, 'whoosh'], [42800, 'thunder'], [46300, 'rumble'], [47200, 'thunder'], [48100, 'rumble'], [49000, 'rumble'],
      [49800, 'rumble'], [50800, 'rumble'], [51800, 'thunder'], [52800, 'rumble'], [53800, 'rumble'], [54800, 'thunder'], [55600, 'rumble']],
    music: [[0, 'home'], [9000, 'boss'], [35500, 'abyss'], [43000, 'cave'], [46300, 'boss']],
    // [from, until, camera from, camera to, look from, look to, field of view]
    shots: [
      [0, 3200, [-5, 7.5, 15], [-2.5, 4.4, 11], [-0.4, 1, 0], [-0.6, 1, 0], 38],
      [3200, 6200, [-0.2, 1.5, 5.6], [-0.4, 1.35, 4.9], [-0.7, 0.75, 0], [-0.75, 0.75, 0], 36],
      [6200, 9000, [-1.4, 1.25, 4.6], [-1.1, 1.15, 4.1], [-0.85, 0.7, 0], [-0.8, 0.7, 0], 34],
      [9000, 11800, [-1.2, 1, 7.6], [-0.6, 0.9, 7.6], [0, 1.6, -1], [0.6, 3.1, -7], 46],
      [11800, 15300, [-0.6, 0.9, 7.2], [0.4, 1.6, 3.4], [0.6, 3.6, -7], [1.1, 4.8, -7], 44],
      [15300, 18700, [0.4, 1.3, 5.4], [0.1, 1.15, 4.7], [-0.7, 0.85, 0], [-0.65, 0.85, 0], 38],
      [18700, 20500, [-2.6, 1.3, 6.4], [-1.6, 1.6, 5], [0.1, 1.6, -2], [0.9, 3.6, -7], 46],
      // inside
      [20500, 25300, [-3.6, 1.9, 8.4], [-1, 1.5, 7.4], [-0.6, 2.2, -2], [0.4, 2.5, -2], 48],
      [25300, 29900, [1.5, 1, 4.6], [1, 0.85, 3.7], [0.1, 0.75, 0], [0.05, 0.65, 0], 36],
      [29900, 32700, [0.5, 0.8, 4.6], [0.2, 1, 6.2], [0, 0.9, 0], [0.1, 1.5, -1], 40],
      [32700, 35500, [-2.2, 1.2, 7], [-1.2, 1, 6.6], [0.1, 1.4, -2], [0.3, 2.1, -3], 46],
      [35500, 38900, [1.8, 4.6, 6], [2.2, 2.3, 7], [-0.2, 0.4, 0], [-1.3, 1.3, -1], 42],
      // outside again: the child, the cord and the portal
      [38900, 42700, [-4.6, 1.5, 3.4], [-4.2, 1.4, 3], [-0.2, 1.5, -2.2], [-0.4, 1.45, -2.2], 46],
      [42700, 46200, [-0.4, 1.3, 4.4], [-0.9, 1, 3.4], [-1.4, 0.7, 0], [-1.5, 0.55, 0], 36],
      [46200, 49800, [-3, 1, 6.6], [-2.6, 0.8, 7.4], [0.3, 2.6, -5], [0.6, 3.5, -5], 48],
      [49800, 56400, [-1.4, 1.8, 7], [-3, 12, 21], [-1, 1.6, -1], [0.4, 3.2, -4], 46]],
    // The last part plays in the real Willowmere, so nothing has to load between the story and the first step.
    // They come in under the Old Arch and its ruined towers. `camera` and `look` are where the shot starts, in tiles from arrival.to.
    arrival: { map: 'town:0', from: [15, 28], to: [15, 20], meet: { name: 'Guard Holt', at: [15, 18] }, // who is standing in the road
      later: 'Years later', place: 'Willowmere', black: 2300, pan: 6600, camera: [0.5, 1.5, 15.2], look: [0.5, 1.75, 8] },
  };
  /** The big sister takes after the player: same skin and hair colour. `look` is the hero's own (js/lpc_custom.js), or nothing. */
  function family(look) {
    const { skin = 'light', hair = 'chestnut', eye = 'brown' } = look?.colors || {}, face = { skin, hair, eye };
    return {
      sister: { body: 'female', head: look?.head || 'human', hair: 'highpony', torso: 'leather', cape: 'cape', legs: 'pants', feet: 'boots', weapon: 'katana', colors: { ...face, torso: 'charcoal', cape: 'red', legs: 'charcoal', feet: 'brown' } },
      child: { body: look?.body || 'male', head: look?.head || 'human', hair: look?.hair || 'messy', torso: 'shirt', legs: 'shorts', feet: 'shoes', weapon: 'wand', colors: { ...face, torso: 'yellow', legs: 'navy', feet: 'brown' } },
    };
  }
  /** What is happening `t` ms in: every part from 0 to 1, plus the ground's shaking, how far she is down, the last blow and tug, and
   *  `inside`: 1 while we are in the portal with her. `held` is the cord still running from wrist to wrist. */
  function at(t) {
    const S = SCENE, f = {};
    for (const [name, [from, to]] of Object.entries(S.parts)) f[name] = Math.max(0, Math.min(1, (t - from) / (to - from)));
    const since = list => { const last = list.findLast(v => t >= v); return last == null ? Infinity : t - last; };
    const blow = since(S.blows.map(b => b[0])), tug = Math.min(since(S.calm), since(S.tugs));
    f.inside = t >= S.inside[0] && t < S.inside[1] ? 1 : 0; f.held = f.snap ? 0 : 1;
    f.down = f.fall * (1 - f.rise);
    f.hit = blow < 500 ? 1 - blow / 500 : 0; f.tug = tug < 420 ? 1 - tug / 420 : 0;
    f.dark = f.tear;
    f.quake = Math.max(f.tear * (1 - f.loom) * 0.8, f.hit, f.charge > 0 && f.circle < 1 ? f.charge * 0.25 : 0, f.snap > 0 && f.snap < 1 ? 0.8 : 0, f.emerge * (1 - f.ruin) * 0.7, f.ruin * 1.2);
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
