/* ANIME VS+ — battle places (presentation only): where a fight in an expansion area is drawn, in both battle views.
 * The place itself is data: `stages` and `hours` in the world's file (js/areas_*.js), picked by AVWorldAreas.battlePlace().
 * This file turns that into a palette (an entry of AVRender.BIOMES), a wall of scenery and the area's own props.
 * Scenery is written once, as part lists in the format of js/town_props.js: js/battle3d.js stands them round the arena as
 * solid models, and js/render.js draws the same lists from the front along the horizon, so the two views always match.
 * Godot: one PackedScene per wall kind, a WorldEnvironment per hour, both named by the same keys.
 */
(function (root) {
  'use strict';
  const R = root.AVRender, L = root.AVWorldLandmarks;
  const box = (w, h, d, c, x, y, z = 0, o) => ['box', [w, h, d], c, x, y, z, o || {}], cyl = (a, b, h, c, x, y, z = 0, o, n = 8) => ['cyl', [a, b, h, n], c, x, y, z, o || {}];
  const ball = (r, c, x, y, z = 0, o) => ['ball', r, c, x, y, z, o || {}], cone = (r, h, n, c, x, y, z = 0, o) => ['cone', [r, h, n], c, x, y, z, o || {}];
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat(1), LIT = { glow: 0.9 };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };

  /* Each kind of wall: `parts(colours, accent)` gives a few pieces of scenery (units: tiles, foot at 0, 0, 0). In 3D `n` of them stand
   * `far` tiles out at `size`; `rows` more rings stand behind. `floor` is the pattern on the ground, `motes` what drifts through the air. */
  const WALLS = {
    houses: { n: 17, far: 25, size: 2.3, rows: 1, floor: 'dust', motes: ['#ffd9a0', 'dust'], parts: ([wall, beam, roof], lit) => [0, 1, 2].map(k => [
      box(4.4 - k * 0.5, 2.2, 2.4, wall, 0, 1.1), ...each(5, i => [box(0.12, 2.2, 0.1, beam, (i - 2) * (1.05 - k * 0.12), 1.1, 1.22)]), box(4.6 - k * 0.5, 0.14, 0.2, beam, 0, 2.1, 1.25),
      box(3.3, 0.22, 3.4, roof, -1.35, 2.85, 0, { rz: 0.42 }), box(3.3, 0.22, 3.4, roof, 1.35, 2.85, 0, { rz: -0.42 }), box(0.4, 0.3, 3.5, beam, 0, 3.5), ...each(2, i => [box(0.8, 1.0, 0.06, i === k % 2 ? lit : mix(lit, wall, 0.55), i * 1.9 - 0.95, 1.15, 1.26, LIT), box(0.06, 1.0, 0.08, beam, i * 1.9 - 0.95, 1.15, 1.3)]),
      box(1.1, 0.5, 0.08, mix(roof, lit, 0.3), 0, 1.78, 1.36)]) },
    row: { n: 24, far: 23, size: 2.4, rows: 1, floor: 'cobble', motes: ['#ffd9a0', 'dust'], parts: ([wall, beam, blind], lit) => [0, 1, 2].map(k => [
      box(3.2, 4.8 + k * 0.6, 2.2, wall, 0, 2.4 + k * 0.3), box(3.9, 0.2, 3.0, '#2c2b36', 0, 2.35), box(4.0, 0.26, 3.1, '#2c2b36', 0, 4.9 + k * 0.6), box(3.0, 0.2, 2.4, beam, 0, 5.2 + k * 0.6),
      ...each(3, i => [box(0.86, 1.7, 0.08, (i + k) % 3 ? blind : lit, (i - 1) * 1.0, 1.15, 1.13, (i + k) % 3 ? {} : LIT), ...each(5, j => [box(0.86, 0.06, 0.1, '#2c2b36', (i - 1) * 1.0, 0.5 + j * 0.32, 1.16)]), box(0.72, 1.2, 0.08, (i * 2 + k) % 3 ? blind : lit, (i - 1) * 1.0, 3.6 + k * 0.2, 1.13, (i * 2 + k) % 3 ? {} : LIT), box(0.06, 1.2, 0.1, '#2c2b36', (i - 1) * 1.0, 3.6 + k * 0.2, 1.17)]),
      ball(0.24, lit, -1.75, 2.0, 1.4, LIT)]) },
    terraces: { n: 13, far: 25, size: 3, rows: 0, floor: 'furrows', motes: ['#e6f0a8', 'leaf'], parts: ([low, high, water], lit) => [0, 1].map(k => [
      ...each(4, i => [box(6.4 - i * 0.7, 0.75, 3.4 - i * 0.8, i % 2 ? high : low, i % 2 * 0.3, 0.37 + i * 0.75, -i * 0.5), box(6.42 - i * 0.7, 0.16, 3.42 - i * 0.8, '#8d7a5c', i % 2 * 0.3, 0.08 + i * 0.75, -i * 0.5), box(5.2 - i * 0.7, 0.06, 0.6, water, i % 2 * 0.3, 0.78 + i * 0.75, 1.2 - i * 0.7)]),
      ...each(7, i => [cone(0.09, 0.5, 4, lit, (i - 3) * 0.7, 1.0 + (i % 3) * 0.75, 1.1 - (i % 3) * 0.6)]), cyl(0.05, 0.07, 1.2, '#5a3f2b', 1.6 - k * 3, 3.5, -1.5), box(0.7, 0.08, 0.08, '#5a3f2b', 1.6 - k * 3, 3.9, -1.5)]) },
    trees: { n: 30, far: 17, size: 2.2, rows: 3, floor: 'needles', motes: ['#d8a860', 'leaf'], parts: ([bark, leaf, deep]) => [0, 1, 2].map(k => [
      cyl(0.24, 0.42, 5.4, bark, 0, 2.7), ...each(3, i => [cone(0.28, 0.7, 5, bark, [-0.36, 0.38, 0.05][i], 0.2, [0.1, 0.05, 0.4][i], { rz: [0.5, -0.5, 0][i] })]),
      ...each(5, i => [cone(1.7 - i * 0.28, 1.35, 7, (i + k) % 2 ? leaf : deep, (i % 2 - 0.5) * 0.16, 2.6 + k * 0.3 + i * 0.85)]), box(0.7, 0.07, 0.07, bark, 0.45, 1.7, 0, { rz: 0.4 })]) },
    lake: { n: 26, far: 21, size: 1.8, rows: 1, water: 13, floor: 'boards', motes: ['#e6f4f2', 'dust'], parts: ([, , land], lit) => [
      [...each(9, i => [cyl(0.03, 0.05, 1.5 + (i % 4) * 0.35, '#7d8a55', (i - 4) * 0.22, 0.8 + (i % 4) * 0.16, (i % 3) * 0.2, { rz: (i - 4) * 0.03 }, 5), cyl(0.07, 0.07, 0.3, '#5d4336', (i - 4) * 0.24, 1.55 + (i % 4) * 0.3, (i % 3) * 0.2, {}, 5)])],
      [ball(1.7, land, 0, -0.5), ball(1.2, mix(land, '#8fae8a', 0.4), 1.2, -0.3), cyl(0.12, 0.18, 1.8, '#4a3a30', -0.2, 1.6), ball(0.9, '#4d7362', -0.2, 2.8), ball(0.7, '#5f8670', 0.5, 2.5), ball(0.16, lit, 1.1, 1.2, 0.5, LIT)],
      [...each(4, i => [cyl(0.09, 0.09, 1.3, '#4a3a30', (i - 1.5) * 0.9, 0.5)]), box(3.6, 0.12, 0.7, '#8c7a5c', 0, 1.0), box(0.06, 1.0, 0.06, '#4a3a30', 1.4, 1.5), ball(0.15, lit, 1.4, 2.0, 0.1, LIT)]] },
    kilns: { n: 15, far: 22, size: 2.4, rows: 1, floor: 'dust', motes: ['#ff9a4a', 'ember'], parts: ([clay, brick, night], lit) => [
      [cyl(1.5, 1.7, 0.9, brick, 0, 0.45, 0, {}, 12), cyl(1.1, 1.5, 0.8, clay, 0, 1.3, 0, {}, 12), cyl(0.5, 1.1, 0.6, mix(clay, '#ffffff', 0.12), 0, 2.0, 0, {}, 12), cyl(0.34, 0.42, 1.5, brick, 0, 3.0, 0, {}, 8), box(0.95, 1.0, 0.3, '#33211f', 0, 0.55, 1.5), box(0.7, 0.75, 0.32, lit, 0, 0.45, 1.53, LIT), ball(0.3, '#cfc4c0', 0.1, 4.1), ball(0.42, '#a79c9c', 0.4, 4.7)],
      [box(4.2, 1.6, 0.8, brick, 0, 0.8), ...each(3, j => [box(4.24, 0.05, 0.84, mix(brick, '#1c1622', 0.4), 0, 0.4 + j * 0.42)]), ...each(6, i => [cyl(0.26, 0.17, 0.5, i % 2 ? '#4d6d9c' : '#c08a62', (i - 2.5) * 0.66, 1.86, 0, {}, 8)])],
      [box(3.6, 2.0, 2.0, night, 0, 1.0), box(4.2, 0.2, 2.6, brick, 0, 2.1, 0, { rz: 0.1 }), cyl(0.3, 0.4, 3.6, clay, 1.2, 1.9, -0.6), box(0.7, 0.8, 0.06, lit, -0.7, 1.0, 1.02, LIT), ball(0.34, '#a79c9c', 1.3, 4.1, -0.6)]] },
    mill: { n: 20, far: 18.6, size: 1.98, rows: 0, tight: true, roof: true, floor: 'planks', motes: ['#fff0cf', 'dust'], parts: ([wall, beam, dark], lit) => [
      [box(3, 5, 0.24, wall, 0, 2.5), ...each(6, i => [box(0.05, 5, 0.26, dark, (i - 2.5) * 0.5, 2.5)]), box(0.34, 5.2, 0.5, beam, -1.5, 2.6, 0.1), box(0.34, 5.2, 0.5, beam, 1.5, 2.6, 0.1), box(3.2, 0.32, 0.5, beam, 0, 3.4, 0.12), box(3.2, 0.3, 0.44, beam, 0, 0.15, 0.1), box(1.5, 1.3, 0.1, lit, 0, 2.35, 0.14, LIT), box(0.08, 1.3, 0.14, dark, 0, 2.35, 0.18), box(1.5, 0.08, 0.14, dark, 0, 2.35, 0.18)],
      [box(3, 5, 0.24, wall, 0, 2.5), ...each(6, i => [box(0.05, 5, 0.26, dark, (i - 2.5) * 0.5, 2.5)]), box(0.34, 5.2, 0.5, beam, -1.5, 2.6, 0.1), box(0.34, 5.2, 0.5, beam, 1.5, 2.6, 0.1), box(3.2, 0.32, 0.5, beam, 0, 3.4, 0.12), box(3.2, 0.3, 0.44, beam, 0, 0.15, 0.1), ...each(3, i => [box(0.82, 1.7, 0.05, i % 2 ? '#e2d5b4' : '#f3ead2', (i - 1) * 0.92, 2.4 - (i % 2) * 0.15, 0.5)])],
      [box(3, 5, 0.24, wall, 0, 2.5), box(0.34, 5.2, 0.5, beam, -1.5, 2.6, 0.1), box(0.34, 5.2, 0.5, beam, 1.5, 2.6, 0.1), box(3.2, 0.32, 0.5, beam, 0, 3.4, 0.12), ...each(3, j => [box(2.6, 0.1, 0.6, beam, 0, 0.7 + j * 0.85, 0.4), ...each(5, i => [box(0.4, 0.42 + (i + j) % 3 * 0.1, 0.4, ['#f3ead2', '#d9c9a2', '#8a4a4a', '#53637f'][(i * 3 + j) % 4], (i - 2) * 0.5, 1.0 + j * 0.85, 0.45)])])]] },
    ridge: { n: 13, far: 25, size: 2.6, rows: 1, floor: 'paving', motes: ['#f0a070', 'leaf'], parts: ([rock, pale, moss], lit) => [
      [cone(2.6, 4.6, 7, rock, 0, 2.2), cone(1.8, 3.2, 6, pale, 1.6, 1.5, 0.4), cone(1.5, 2.2, 6, moss, -1.7, 1.0, 0.6), ...each(9, i => [box(0.9, 0.2, 0.5, i % 2 ? '#c9c0a8' : '#aea68f', -0.9 + i * 0.2, 0.2 + i * 0.36, 2.2 - i * 0.2)])],
      [cyl(1.6, 2.2, 1.5, rock, 0, 0.7, 0, {}, 7), cyl(1.3, 1.6, 0.3, moss, 0, 1.55, 0, {}, 7), cyl(0.12, 0.2, 1.7, '#5a4034', 0.2, 2.4), ball(0.9, lit, 0.1, 3.5), ball(0.7, mix(lit, '#f0c060', 0.45), 0.8, 3.2, 0.2), ball(0.65, mix(lit, '#7a2f2a', 0.3), -0.6, 3.2, 0.2)],
      [...each(3, i => [box(2.8 - i * 0.6, 0.7, 1.8, i % 2 ? pale : rock, i * 0.2, 0.35 + i * 0.7)]), box(0.08, 1.7, 0.08, '#5a4034', -0.8, 2.8, 0.4), box(0.62, 1.1, 0.05, lit, -0.45, 3.0, 0.4)]] },
    cave: { n: 22, far: 19, size: 2.3, rows: 1, dome: true, floor: 'dust', motes: ['#ffdca0', 'spark'], parts: ([rock, warm, lit]) => [
      [cyl(0.7, 1.5, 3.2, rock, 0, 1.6, 0, {}, 7), cyl(1.4, 0.6, 2.6, warm, 0, 4.3, 0, {}, 7), ball(0.8, '#cfc8d8', 1.2, 1.0, 0.6), ball(0.55, '#e6e0ec', 1.2, 1.8, 0.6), ...each(3, i => [box(0.05, 2.8, 0.05, '#d8d2e4', -0.9 + i * 0.35, 3.0, 0.9, { rz: 0.3 - i * 0.25 })])],
      [ball(1.7, warm, 0, 0.6), ball(1.2, rock, 1.1, 0.4, 0.4), ...each(4, i => [cyl(0.13, 0.17, 0.6 + (i % 3) * 0.3, '#f0dcae', (i - 1.5) * 0.5, 2.3 + (i % 2) * 0.1, 0.6), ball(0.13, '#ffd27a', (i - 1.5) * 0.5, 2.75 + (i % 3) * 0.3, 0.6, LIT)])],
      [cone(1.3, 4.4, 6, rock, 0, 2.2), cone(0.8, 2.6, 6, warm, 1.0, 1.2, 0.3), cone(0.5, 1.6, 5, lit, -0.9, 0.8, 0.6)]] },
    peaks: { n: 11, far: 32, size: 4, rows: 1, floor: 'snow', motes: ['#ffffff', 'snow'], parts: ([rock, ice, deep]) => [
      [cone(2.6, 5.2, 6, rock, 0, 2.6), cone(1.35, 2.72, 6, '#f4f8ff', 0, 3.9, 0.02), cone(1.8, 3.2, 6, deep, 1.9, 1.6, 0.4), cone(0.9, 1.6, 6, '#e6eefa', 1.9, 2.42, 0.42), ball(1.2, '#eaf1fb', -1.7, 0, 0.8)],
      [cone(1.9, 3.8, 5, ice, 0, 1.9), cone(0.95, 1.9, 5, '#ffffff', 0, 2.88, 0.02), ...each(3, i => [cyl(0.07, 0.1, 0.6, '#4d3a34', (i - 1) * 1.1, 0.3, 1.6, {}, 5), cone(0.5, 1.1, 6, '#48637a', (i - 1) * 1.1, 1.0, 1.6), cone(0.34, 0.7, 6, '#eef4fd', (i - 1) * 1.1, 1.35, 1.62)])]] },
    shaft: { n: 18, far: 19.5, size: 2.4, rows: 0, tight: true, dome: true, floor: 'slabs', motes: ['#ffd6cc', 'dust'], parts: ([rock, mid, salt], lit) => [0, 1, 2].map(k => [
      ...each(5, j => [box(3.3, 1.12, 1.4 - j * 0.12, [rock, mid, mix(mid, salt, 0.5), rock, mix(rock, salt, 0.3)][(j + k) % 5], 0, 0.55 + j * 1.1, -0.2 - j * 0.1)]), ...each(6, i => [box(0.62, 0.16, 0.9, '#e6d4d2', (i - 2.5) * 0.56, 0.5 + k * 1.7 + i * 0.28, 0.8)]),
      ...each(3, i => [cone(0.3 + i * 0.06, 1.1 + i * 0.3, 5, i === k ? lit : salt, (i - 1) * 1.1, 0.5, 1.1, i === k ? { glow: 0.6 } : {})])]) },
  };
  const wallOf = p => WALLS[p.wall === 'houses' && p.tall ? 'row' : p.wall];

  /** The place's palette as an entry of AVRender.BIOMES, in the light of its hour. Returns the entry's name. */
  function biome(p) {
    const name = `place:${p.id}:${p.hour}`; if (R.BIOMES[name]) return name;
    const h = p.light, dim = c => mix(c, h.sky, h.dark * 0.9), day = h.dark < 0.1;
    R.BIOMES[name] = { top: (wallOf(p).floor === 'boards' ? p.path : p.ground).map(dim), path: p.path.map(dim), side: p.side.map(dim), sky: [mix(h.sky, day ? '#8fb0e0' : '#000010', day ? 0.45 : 0.25), mix(h.sky, h.hemiS, p.inside ? 0.12 : 0.4)], water: mix('#4f93a8', h.sky, h.dark), deco: ['a'], big: [], dark: !day, inside: !!p.inside, motes: wallOf(p).motes };
    return name;
  }
  const seeded = seed => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
  const seedOf = p => [...p.id].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261);

  // ------------------------------------------------------------------ 2D
  const drawn = new Map(), UNIT = 11;
  /** One piece of scenery, or a prop, drawn from the front in the place's light. */
  function picture(p, k) {
    const id = `${p.id}|${p.hour}|${k}`; if (drawn.has(id)) return drawn.get(id);
    const kind = wallOf(p), list = kind.parts(p.wallC, p.accent), size = 96, c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), dim = p.light.dark * 0.9;
    L.draw(g, list[k % list.length].map(([s, d, col, ...rest]) => [s, d, rest[3]?.glow ? col : mix(col, p.light.sky, dim), ...rest]), size, UNIT, 3);
    drawn.set(id, c); return c;
  }
  /** Behind the island of the 2D view: the wall of the place along the horizon, far row first. */
  function paint(g, p, W, H, horizon) {
    const rnd = seeded(seedOf(p)), kind = wallOf(p), n = kind.parts(p.wallC, p.accent).length, P = R.BIOMES[biome(p)];
    if (p.inside) { // no sky in here: a dark ceiling, and beams across it where there is a roof
      g.fillStyle = P.side[1]; g.fillRect(0, 0, W, horizon + 2);
      if (kind.roof) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? P.side[0] : mix(P.side[0], '#000000', 0.25); g.fillRect(0, i * 17 - 4, W, 7); }
    }
    if (kind.water) { g.fillStyle = P.water; g.fillRect(0, horizon, W, 26); g.fillStyle = mix(P.water, '#ffffff', 0.35); for (let i = 0; i < 40; i++) g.fillRect(rnd() * W | 0, horizon + rnd() * 24 | 0, 5 + rnd() * 9, 1); }
    const step = kind.tight ? 33 : p.tall ? 36 : p.wall === 'trees' ? 17 : 44;
    for (const [row, up] of [[0, 3], [1, 14]]) for (let x = -20 + row * step / 2, i = row; x < W + 30; x += step * (0.85 + (kind.tight ? 0.15 : rnd() * 0.4)), i++) {
      const c = picture(p, i % 3 === 2 ? (rnd() * n | 0) : i % n);
      if (row && !kind.tight && x > W * 0.3 && x < W * 0.7) continue; // room behind the fighters
      g.drawImage(c, Math.round(x - 48), Math.round(horizon + up - 93));
    }
  }
  /** What stands on the 2D island: the area's own props. */
  const deco = p => p.props.map(key => ({ key, big: /^(nk|op)_/.test(key) }));

  // ------------------------------------------------------------------ 3D
  /** Part lists as two geometries with their colours baked in: what is lit, and what shines. */
  function mold(THREE, lists) {
    const make = { box: d => new THREE.BoxGeometry(...d), cyl: ([a, b, h, n]) => new THREE.CylinderGeometry(a, b, h, n), ball: r => new THREE.IcosahedronGeometry(r, 1), cone: ([r, h, n]) => new THREE.ConeGeometry(r, h, n), ring: ([r, t]) => new THREE.TorusGeometry(r, t, 5, 18) };
    const out = [[[], [], []], [[], [], []]], c = new THREE.Color(), e = new THREE.Euler();
    for (const { parts, at } of lists) for (const [shape, d, colour, x, y, z, o = {}] of parts) {
      let geo = make[shape](d); if (geo.index) geo = geo.toNonIndexed();
      geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z)); geo.applyMatrix4(at); geo.computeVertexNormals(); c.set(colour);
      const [P, N, C] = out[o.glow ? 1 : 0], { position, normal } = geo.attributes; for (let i = 0; i < position.count; i++) { P.push(position.getX(i), position.getY(i), position.getZ(i)); N.push(normal.getX(i), normal.getY(i), normal.getZ(i)); C.push(c.r, c.g, c.b); }
      geo.dispose();
    }
    return out.map(([P, N, C]) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return geo; });
  }
  /** Lines on the ground texture (128 x 128, repeated), over its speckle. */
  function floor(g, p, rnd) {
    const kind = wallOf(p).floor, dark = 'rgba(20,12,28,.34)', pale = 'rgba(255,240,215,.16)', line = (x, y, w, h, c = dark) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (kind === 'planks' || kind === 'boards') for (let y = 0; y < 128; y += 16) { line(0, y, 128, 2); line(0, y + 2, 128, 1, pale); for (let x = (y * 5) % 64; x < 128; x += 64) line(x, y, 2, 16); }
    else if (kind === 'cobble' || kind === 'paving' || kind === 'slabs') { const s = { cobble: 8, paving: 16, slabs: 32 }[kind]; for (let y = 0; y < 128; y += s) { line(0, y, 128, 1); for (let x = (y / s % 2) * s / 2; x < 128; x += s) { line(x, y, 1, s); line(x + 1, y + 1, s - 2, 1, pale); if (rnd() < 0.25) line(x + 1, y + 1, s - 1, s - 1, 'rgba(255,255,255,.07)'); } } }
    else if (kind === 'furrows') for (let y = 0; y < 128; y += 16) { line(0, y, 128, 3); line(0, y + 3, 128, 1, pale); }
    else for (let i = 0; i < 90; i++) line(rnd() * 124 | 0, rnd() * 126 | 0, kind === 'needles' ? 5 : 3, kind === 'needles' ? 1 : 2, i % 2 ? dark : pale);
  }
  /** Stand the place round the arena. Returns look(camera): it takes away the stretch of wall the camera has backed into, and a
   *  prop right in front of it, so the view stays open from every side. Godot: the same test on each MeshInstance3D's `visible`. */
  function build(THREE, scene, p, rnd, { spriteTex }) {
    const kind = wallOf(p), list = kind.parts(p.wallC, p.accent), far = Array.from({ length: 12 }, () => []), views = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = R.BIOMES[biome(p)];
    const put = (parts, angle, r, size) => ({ parts, at: m.clone().compose(new THREE.Vector3(Math.sin(angle) * r, 0, Math.cos(angle) * r), q.clone().setFromAxisAngle(up, angle + Math.PI), new THREE.Vector3(size, size, size)) });
    const stand = (list, angle, r, reach) => { if (list.length) mold(THREE, list).forEach((geo, i) => { if (!geo.attributes.position.count) return; const mesh = new THREE.Mesh(geo, i ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); scene.add(mesh); views.push({ mesh, x: Math.sin(angle), z: Math.cos(angle), r, reach }); }); };
    for (let row = 0; row <= kind.rows; row++) { const n = Math.round(kind.n * (1 + row * 0.35)); for (let i = 0; i < n; i++) { const loose = kind.tight ? 0 : 1; const angle = (i + loose * (rnd() - 0.5) * 0.5 + row * 0.5) * Math.PI * 2 / n; far[Math.floor(((angle / Math.PI / 2 + 1) % 1) * 12)].push(put(list[(i + row) % list.length], angle, kind.far + row * 8 + loose * rnd() * 4, kind.size * (1 + loose * (rnd() - 0.4) * 0.3 + row * 0.25))); } }
    far.forEach((set, i) => stand(set, (i + 0.5) * Math.PI / 6, kind.far - 4, 0));
    // the area's own props, close enough to know them and out of the fighters' way
    const N = p.props.length * 2; p.props.concat(p.props).forEach((key, i) => {
      const angle = (i + 0.5) * Math.PI * 2 / N, r = 8.6 + (i % 3) * 1.5, parts = root.AVTownArt?.models[key];
      if (parts) stand([put(parts, angle, r, 1.35)], angle, r, 0.9);
      else { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(key), alphaTest: 0.5, transparent: true })); s.center.set(0.5, 0); s.position.set(Math.sin(angle) * r, 0, Math.cos(angle) * r); s.scale.set(2.2, 2.2, 1); s.material.color.set(p.light.hemiS); scene.add(s); views.push({ mesh: s, x: Math.sin(angle), z: Math.cos(angle), r, reach: 0.9 }); }
    });
    if (kind.dome || kind.roof) { const top = new THREE.Mesh(new THREE.SphereGeometry(46, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: P.side[1], side: THREE.DoubleSide, flatShading: true })); top.scale.y = 0.62; scene.add(top); }
    if (kind.water) { const water = new THREE.Mesh(new THREE.RingGeometry(kind.water, 90, 56), new THREE.MeshLambertMaterial({ color: P.water, transparent: true, opacity: 0.9 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.02; scene.add(water); const rim = new THREE.Mesh(new THREE.RingGeometry(kind.water - 0.5, kind.water + 0.2, 56), new THREE.MeshLambertMaterial({ color: p.path[1] })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.03; scene.add(rim); }
    for (const [x, z] of [[-9, -8], [9, 7]]) { const lamp = new THREE.PointLight(p.accent, p.light.lampI * 0.55, 19, 1.4); lamp.position.set(x, 3, z); scene.add(lamp); }
    return camera => {
      const { x, z } = camera.position, d = Math.hypot(x, z) || 1;
      for (const v of views) { const along = x * v.x + z * v.z; v.mesh.visible = !(v.reach ? along > v.r * 0.6 && along / d > v.reach : along > v.r - 2 && along / d > 0.3); }
    };
  }
  root.AVBattlePlaces = { tools: { box, cyl, ball, cone, each, mix, LIT, mold }, WALLS, biome, paint, deco, floor, build };
})(window);
