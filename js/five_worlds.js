/* The five worlds beyond the Bastion's arches (pure rules, no drawing). Data: js/five_worlds_data.js.
 * Each world is one large map built from a fixed seed, plus its caves and the rooms behind its doors:
 *   five:<world> · five:<world>:cave:<key> · five:<world>:in:<key>
 * Everything is worked out in tiles; the same seed always gives the same map, so saves and quests can point at a tile.
 * Godot: run this once in an editor tool and keep the result as TileMap / GridMap scenes. */
(function (root) {
  'use strict';
  const worlds = root.AVFiveWorldData.worlds, PREFIX = 'five:', byKey = new Map(worlds.map(w => [w.key, w]));
  const idOf = (w, kind, key) => `${PREFIX}${w.key}${kind ? `:${kind}:${key}` : ''}`;
  /** { world, kind: '' | 'cave' | 'in', key } for one of these maps, or null. */
  function parse(id) { const [p, w, kind = '', key = ''] = String(id || '').split(':'); const world = p + ':' === PREFIX && byKey.get(w); return world ? { world, kind, key } : null; }
  const BASTION = { to: 'bastion:hall', x: 17, y: 20, dir: 'up' };

  // ------------------------------------------------------------------ drawing on a map
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  /** Tools for one map under construction. `free(x, y)`: nothing stands or will stand here. */
  function sheet(T, id, w, h, opt) {
    const GEO = root.AVWorldGeography, { K, makeMap } = T, m = makeMap(id, w, h, { kind: 'journey', ...opt }), used = new Uint8Array(w * h), lane = new Uint8Array(w * h);
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h, i = (x, y) => y * w + x, speck = GEO.speck;
    m.tileLook = new Uint8Array(w * h); m.tileRoad = new Uint8Array(w * h); m.elevation = new Float32Array(w * h).fill(0.5); m.pave = new Uint8Array(w * h);
    m.lookAt = (x, y) => GEO.LOOKS[m.tileLook[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]];
    m.geo = { courses: [], highRoads: [] }; m.landmarks = [];
    Object.assign(m, { mapSites: [], routes: [], areaLabels: [], fieldEncounters: {}, richRock: true });
    for (let n = 0; n < w * h; n++) m.variant[n] = (speck(n % w, (n / w) | 0) * 4) | 0;
    const S = { T, K, m, w, h, GEO, speck, inside, i, used, lane, spine: [], stairs: [],
      get: (x, y) => inside(x, y) ? m.tiles[i(x, y)] : K.VOID, set: (x, y, k) => { if (inside(x, y)) m.tiles[i(x, y)] = k; }, look: (x, y, name) => { if (inside(x, y)) m.tileLook[i(x, y)] = GEO.LOOKS.indexOf(name); },
      each: f => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(x, y, y * w + x); }, open: (x, y) => inside(x, y) && !T.BLOCKING.has(m.tiles[i(x, y)]),
      free: (x, y) => inside(x, y) && !used[i(x, y)], take: (x, y, r = 0) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inside(x + a, y + b)) used[i(x + a, y + b)] = 1; },
      disk: (cx, cy, rx, ry, f) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inside(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) f(x, y); },
      prop: (x, y, key, o = {}) => { if (!inside(x, y)) return null; used[i(x, y)] = 1; const p = { x, y, key, scale: 1, size: 1, solid: true, many: true, block: true, ...o }; m.objs.push(p); return p; } };
    return S;
  }
  /** Clear a round place, so scenes and fights have room. */
  function clearing(S, x, y, r, kind = S.K.GROUND, over = () => true) { S.disk(x, y, r, r * 0.86, (a, b) => { if (over(S.get(a, b)) && !S.used[S.i(a, b)]) S.set(a, b, kind); }); }
  /** A road from a to b that wanders a little. Water and gaps get a bridge, rock is cut away on both sides. */
  function road(S, a, b, { wide = 1.4, bend = 7, kind = S.K.ROAD, seed = 1, pave = 0, lit = false } = {}) {
    const { K } = S, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, s1 = (S.speck(seed, 3) - 0.5) * 2, s2 = (S.speck(seed, 7) - 0.5) * 2;
    for (let n = 0; n <= len * 2; n++) {
      const t = n / (len * 2), off = (Math.sin(t * Math.PI) * s1 + Math.sin(t * Math.PI * 2) * s2 * 0.6) * Math.min(bend, len * 0.16), X = a[0] + dx * t + nx * off, Y = a[1] + dy * t + ny * off;
      if (lit && n % 18 === 9) S.spine.push([X, Y, nx, ny, wide]);
      for (let y = Math.floor(Y - wide - 1); y <= Y + wide + 1; y++) for (let x = Math.floor(X - wide - 1); x <= X + wide + 1; x++) {
        if (x < 1 || y < 1 || x >= S.w - 1 || y >= S.h - 1) continue; const d = Math.hypot(x - X, y - Y), k = S.get(x, y); if (d > wide + 1) continue;
        if (d > wide) { if (k === K.CLIFF || k === K.FOREST) S.set(x, y, K.GROUND); continue; }
        if (S.used[S.i(x, y)] || k === K.PLAZA || k === K.BLDG) continue; S.lane[S.i(x, y)] = 1;
        if (k === K.WATER || k === K.VOID || k === K.BRIDGE) { S.set(x, y, pave ? K.PLAZA : K.BRIDGE); if (pave) S.m.pave[S.i(x, y)] = pave; } else { S.set(x, y, kind); if (kind === K.ROAD) S.m.tileRoad[S.i(x, y)] = 2; }
      }
    }
  }
  /** A house with a door to the south and a clear step in front of it. */
  function house(S, w, x, y, bw, bd, style, name, room, extra = {}) {
    const { K, m } = S, door = { x: x + Math.floor(bw / 2), y: y + bd - 1 };
    for (let b = y - 1; b <= y + bd; b++) for (let a = x - 1; a <= x + bw; a++) { const inner = a >= x && a < x + bw && b >= y && b < y + bd; if (inner) { S.set(a, b, K.BLDG); m.objs = m.objs.filter(o => o.x !== a || o.y !== b); } else if (S.T.BLOCKING.has(S.get(a, b)) && S.get(a, b) !== K.BLDG) S.set(a, b, K.GROUND); S.used[S.i(a, b)] = 1; }
    const b = { x, y, w: bw, d: bd, name, theme: STYLE_THEME[style] || 'timber', five: style, wallH: 24, type: 'owhouse', noDoor: !room, door, ...extra }; m.buildings.push(b);
    if (room) { S.set(door.x, door.y, K.PLAZA); m.warps[S.T.key(door.x, door.y)] = { to: idOf(w, 'in', room), ...landing(w, room) }; m.mapSites.push({ x: door.x, y: door.y, name, icon: 'sign_guild', kind: w.places.some(() => false) ? '' : 'house' }); }
    return b;
  }
  const STYLE_THEME = { longhouse: 'log', hut: 'timber', shiphouse: 'timber', treehouse: 'timber', library: 'marble', witchhouse: 'gothic', guildhall: 'timber', ironhouse: 'concrete', keep: 'gothic', hull: 'concrete', pod: 'concrete', tent: 'sandstone', bunker: 'concrete', tally: 'gothic', burnt: 'gothic', lamphouse: 'gothic', bureau: 'concrete', bonehall: 'marble', glass: 'neon', spire: 'neon', neon: 'neon', brick: 'concrete', plant: 'concrete', marble: 'marble' };
  /** A cave mouth: a low hill with the dark way in at its foot. */
  function mouth(S, w, cave, x, y, sprite = 'cv_mouth') {
    const { K, m } = S; for (let b = y - 5; b <= y + 2; b++) for (let a = x - 4; a <= x + 4; a++) { const far = Math.hypot((a - x) / 4.4, (b - y + 2) / 3.4); if (b <= y && !(a === x && b === y) && far < 1.05) { S.set(a, b, K.CLIFF); S.used[S.i(a, b)] = 1; } else if (b >= y && Math.abs(a - x) < 3) { S.set(a, b, a === x ? K.ROAD : K.GROUND); S.used[S.i(a, b)] = 1; } }
    m.objs = m.objs.filter(o => S.get(o.x, o.y) !== K.CLIFF || o.onCliff); S.prop(x, y, sprite, { block: false, name: cave.name, cave: cave.key }); door(S, w, cave, x, y);
  }
  function door(S, w, cave, x, y) { cave.door = { x, y }; S.m.warps[S.T.key(x, y)] = { to: idOf(w, 'cave', cave.key), ...caveEntry(cave) }; S.m.mapSites.push({ x, y, name: cave.name, icon: cave.icon || 'lm_cave', kind: 'cave' }); }
  const caveEntry = c => ({ x: c.size[0] >> 1, y: c.size[1] - 5, dir: 'up' }), heartOf = c => [c.size[0] >> 1, 9];

  // ------------------------------------------------------------------ open country and Badlands outings (a world's `outer` and `level.badlands`)
  const RUN = /^bad-(\d+)$/, made = new Map();
  /** The area one seed gives: a cave's fields, picked from the tables of `level.badlands`, with who is fought there. The same seed gives the same area, always. */
  function outing(w, seed) {
    const id = `${w.key}:${seed}`; if (made.has(id)) return made.get(id); if (made.size > 40) made.clear();
    const B = w.level.badlands, speck = root.AVWorldGeography.speck, r = n => speck(seed, n, 57), pick = (list, n) => list[Math.floor(r(n) * list.length)], span = ([a, b], n) => a + Math.floor(r(n) * (b - a + 1));
    const count = span(B.fights, 4), leads = B.leads.slice(), fights = [];
    for (let i = 0; i < count; i++) { const last = i === count - 1; fights.push({ last, lead: last ? pick(B.lords, 10) : leads.splice(Math.floor(r(11 + i) * leads.length), 1)[0], pack: Array.from({ length: span(B.pack, 20 + i) }, (_, k) => pick(B.packs, 30 + i * 4 + k)) }); }
    const o = { ...pick(B.grounds, 1), key: `bad-${seed}`, run: seed, name: `${B.name} · ${pick(B.first, 2)} ${pick(B.second, 3)}`, shape: 'cavern', size: [span(B.size[0], 5), span(B.size[1], 6)], seed: 1 + seed % 9973, fights, item: pick(B.items, 7) };
    made.set(id, o); return o;
  }
  /** A cave of a world by its key: one of its own, a piece of open country, or a Badlands outing (`bad-<seed>`). */
  const caveOf = (w, key) => w.caves.find(c => c.key === key) || (w.outer || []).find(c => c.key === key) || (RUN.test(key) && w.level.badlands ? outing(w, +RUN.exec(key)[1]) : null);
  const boardOf = w => (w.outer || []).find(c => c.board);

  // ------------------------------------------------------------------ dressing shared by every world
  const place = (w, key) => w.places.find(p => p.key === key), spot = (w, key) => key === 'spawn' ? w.spawn : place(w, key).at;
  /** Things that stand on open ground here and there. `pick(x, y, r)` names one, or nothing. */
  function scatter(S, chance, pick) {
    S.each((x, y) => { if (!S.free(x, y) || S.lane[S.i(x, y)] || S.speck(x, y, 41) > chance) return; const k = S.get(x, y); if (k !== S.K.GROUND && k !== S.K.TALL) return; const got = pick(x, y, S.speck(x, y, 42)); if (!got) return; const [key, o = {}] = [].concat(got); S.prop(x, y, key, { size: 0.85 + S.speck(x, y, 43) * 0.35, ...o }); });
  }
  /** Trees on every wood tile; bushes and stones on some rock. `kinds(look)`: [usual, sometimes]. */
  function woods(S, kinds) {
    S.each((x, y) => { const k = S.get(x, y), r = S.speck(x, y, 1); if (S.used[S.i(x, y)] && k !== S.K.CLIFF) return; const set = kinds(S.m.lookAt(x, y)); if (!set) return;
      if (k === S.K.FOREST) { if (r < 0.66) S.m.objs.push({ x, y, key: set[S.speck(x, y, 2) < 0.7 ? 0 : 1], scale: 1.6 + S.speck(x, y, 3) * 0.8, block: true, tree: true, sway: true }); }
      else if (k === S.K.CLIFF && r < 0.1 && !S.used[S.i(x, y)]) S.m.objs.push({ x, y, key: r < 0.04 ? 'o_boulder' : set[1], scale: 1.1 + S.speck(x, y, 3) * 0.5, block: true, tree: r >= 0.04, onCliff: true }); });
  }
  /** Rock rises away from open ground, slowest where it stands south of a path and would hide whoever walks there. */
  function heights(S, top = 4) {
    const { m, K, w, h } = S, far = new Uint8Array(w * h).fill(9), wet = new Uint8Array(w * h).fill(20), q = [], p = [];
    S.each((x, y, i) => { if (m.tiles[i] !== K.CLIFF) { far[i] = 0; q.push(i); } if (m.tiles[i] !== K.WATER) { wet[i] = 0; p.push(i); } });
    for (const [list, dist, most] of [[q, far, 6], [p, wet, 14]]) for (const i of list) { const x = i % w, y = (i / w) | 0; if (dist[i] >= most) continue; for (const [a, b] of N4) if (S.inside(x + a, y + b) && dist[S.i(x + a, y + b)] > dist[i] + 1) { dist[S.i(x + a, y + b)] = dist[i] + 1; list.push(S.i(x + a, y + b)); } }
    S.each((x, y, i) => {
      if (m.tiles[i] === K.CLIFF) { let south = 0; while (south < 4 && S.get(x, y - 1 - south) === K.CLIFF) south++; m.height[i] = m.square ? 2 : Math.max(1, Math.min(top, 1 + Math.floor(south * 0.75), 1 + Math.floor((far[i] - 1 + S.speck(x, y, 5)) * 0.8))); }
      else if (m.tiles[i] === K.WATER) m.elevation[i] = wet[i] <= 3 ? 0.2 : wet[i] <= 7 ? -5 : -10;
    });
  }
  /** Any part of the map that can't be walked to is closed, so nobody sees a place they can't reach. */
  function sealed(S) {
    const { m, K } = S, seen = new Uint8Array(S.w * S.h), start = S.i(m.spawn.x, m.spawn.y), q = [start]; seen[start] = 1;
    for (const i of q) { const x = i % S.w, y = (i / S.w) | 0; for (const [a, b] of N4) if (S.open(x + a, y + b) && !seen[S.i(x + a, y + b)]) { seen[S.i(x + a, y + b)] = 1; q.push(S.i(x + a, y + b)); } }
    return seen;
  }
  /** Water, rock or wood too thin to read as anything goes; then unreachable pockets become wood or rock. */
  function tidy(S, fill = S.K.FOREST) { const seen = sealed(S); S.each((x, y, i) => { if (!seen[i] && S.open(x, y) && !S.used[i]) S.set(x, y, fill); }); }
  const uid = (w, ...rest) => ['five', w.key, ...rest].join(':');
  const chest = (S, w, x, y, tag) => S.prop(x, y, 'fw_chest', { act: 'chest', uid: uid(w, 'chest', tag), name: 'Chest' });
  /** The way home, what stands on every world's map, and who lives there. */
  function finish(S, w) {
    const { m } = S, [sx, sy] = w.spawn;
    for (const p of w.places) { m.mapSites.push({ x: p.at[0], y: p.at[1], name: p.name, icon: p.kind === 'town' ? 'sign_guild' : p.kind === 'ground' ? 'lm_tower' : 'lm_obelisk', kind: p.kind === 'town' ? 'town' : 'tower' }); m.areaLabels.push({ x: p.at[0], y: p.at[1], name: p.name }); }
    S.prop(sx, sy + 3, 'lm_portal', { scale: 1.7, solid: false, many: false, act: 'five', part: 'home', name: 'Back to the Bastion', landmark: false, model: 'arch', look: { light: root.AVBastion?.worlds.find(b => b.key === w.key)?.light || '#c0a0ff' } });
    m.mapSites.push({ x: sx, y: sy + 3, name: 'The Bastion', icon: 'lm_portal', kind: 'tower' }); m.routes.push({ x: sx, y: sy + 3, name: 'The Bastion' });
    m.five = { world: w.key, kind: '', at: {} }; level(S, w);
    people(S.m, w, '', (at, dx, dy) => { const p = place(w, at); return p && [p.at[0] + dx, p.at[1] + dy]; }, S);
    const airs = w.places.map(p => ({ x: p.at[0], y: p.at[1], air: w.air[p.air] }));
    m.airAt = m.airAt || ((x, y) => { let best = airs[0], d = 1e9; for (const a of airs) { const n = (a.x - x) ** 2 + (a.y - y) ** 2; if (n < d) { d = n; best = a; } } return best.air; });
    m.areaAt = (x, y) => { let name = w.name, d = 1e9; for (const p of w.places) { const n = Math.hypot(p.at[0] - x, p.at[1] - y); if (n < p.r * 2.4 && n < d) { d = n; name = p.name; } } return name; };
    m.biomeAt = (x, y) => m.lookAt(x, y);
  }
  // ------------------------------------------------------------------ the level: what is shut, and what opens it
  const opener = (w, target) => w.level.steps.find(s => (s.opens || []).includes(target))?.k;
  /* What shuts a way is drawn apart from what stops the player. Each shut tile holds an unseen blocker (`veil`), and over them stand one
   * gate as wide as its road, square across it, and a single line of fence that follows the wall's curve. */
  function veil(S, w, x, y, by, name) {
    S.gateN = (S.gateN || 0) + 1;
    return S.prop(x, y, 'none', { veil: true, ...(by && { uid: uid(w, 'gate', by, S.gateN), act: 'five', part: `gate:${by}`, name: name || 'Barred way' }) });
  }
  /** Something seen but not felt, at any point and angle. With `by` it goes when the way opens. */
  function sight(S, w, X, Y, key, turn, by) {
    S.gateN = (S.gateN || 0) + 1; const x = Math.floor(X), y = Math.floor(Y), n = v => Math.round(v * 1000) / 1000;
    return S.prop(x, y, key, { block: false, turn: n(turn), dx: n(X - x - 0.5), dz: n(Y - y - 0.5), ...(by && { uid: uid(w, 'gate', by, S.gateN) }) });
  }
  /** One gate over a bunch of shut road tiles. It stands square to the road; where the road's run can't be told, along `turn`. Returns what it covers. */
  function gateway(S, w, tiles, by, name, turn, fixed) {
    for (const [x, y] of tiles) veil(S, w, x, y, by, name);
    const cx = tiles.reduce((n, t) => n + t[0] + 0.5, 0) / tiles.length, cy = tiles.reduce((n, t) => n + t[1] + 0.5, 0) / tiles.length;
    let n = 0, xx = 0, yy = 0, xy = 0, mx = 0, my = 0; const run = []; S.disk(Math.floor(cx), Math.floor(cy), 5.5, 5.5, (x, y) => { if (S.lane[S.i(x, y)]) run.push([x + 0.5, y + 0.5]); });
    for (const [x, y] of run) { n++; mx += x; my += y; } mx /= n || 1; my /= n || 1; for (const [x, y] of run) { xx += (x - mx) ** 2; yy += (y - my) ** 2; xy += (x - mx) * (y - my); }
    const mid = (xx + yy) / 2, off = Math.hypot((xx - yy) / 2, xy); if (!fixed && n > 12 && mid + off > 2.2 * (mid - off)) turn = -(Math.atan2(2 * xy, xx - yy) / 2 + Math.PI / 2); // across the longest run of road
    turn -= Math.PI * Math.round(turn / Math.PI); // its good side faces south
    const ux = Math.cos(turn), uy = -Math.sin(turn), along = tiles.map(([x, y]) => (x + 0.5 - cx) * ux + (y + 0.5 - cy) * uy), lo = Math.min(...along), hi = Math.max(...along), wide = Math.max(2, Math.min(8, Math.round(hi - lo + 1))), X = cx + ux * (lo + hi) / 2, Y = cy + uy * (lo + hi) / 2;
    sight(S, w, X, Y, `${w.level.gate}_${wide}`, turn, by); return { X, Y, half: wide / 2 };
  }
  /** Shut tiles that touch, together. */
  function bunches(tiles) {
    const left = new Set(tiles), out = []; for (const t of tiles) { if (!left.delete(t)) continue; const b = [t]; for (const a of b) for (const c of [...left]) if (Math.abs(a[0] - c[0]) < 2 && Math.abs(a[1] - c[1]) < 2) { left.delete(c); b.push(c); } out.push(b); } return out;
  }
  /** A wall all the way round [x, y, half width, half depth]: thick enough that no step crosses it. Each road through it gets one gate.
   *  `all`: the whole of it goes when the way opens (the ward in a cave), with its gate in front. */
  function ring(S, w, [cx, cy, rx, ry], by, name, shut, all) {
    const t = 1.25 / Math.min(rx, ry), { K } = S, tiles = [], ways = [], gates = [], angle = ([x, y]) => Math.atan2((y - cy) / ry, (x - cx) / rx), tangent = a => -Math.atan2(ry * Math.cos(a), -rx * Math.sin(a));
    S.disk(cx, cy, rx * (1 + t) + 1, ry * (1 + t) + 1, (x, y) => {
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry), i = S.i(x, y); if (e < 1 || e >= 1 + t || !S.open(x, y) || shut.has(i) || S.m.warps[S.T.key(x, y)]) return;
      const k = S.get(x, y); shut.add(i); const q = [x, y]; tiles.push(q); if (!all && (S.lane[i] || k === K.ROAD || k === K.PLAZA || k === K.BRIDGE || S.m.pave[i] > 0)) ways.push(q);
    });
    const held = new Set(tiles.map(([x, y]) => S.i(x, y))), front = b => b.reduce((a, c) => (c[1] - Math.abs(c[0] - cx) * 0.5 > a[1] - Math.abs(a[0] - cx) * 0.5 ? c : a));
    if (all) { if (tiles.length) { const f = front(tiles), a = angle(f), b = tiles.filter(q => Math.abs(q[0] - f[0]) < 2 && Math.abs(q[1] - f[1]) < 2); gates.push(gateway(S, w, b, by, name, tangent(a), true)); for (const q of tiles) if (!b.includes(q)) veil(S, w, ...q, by, name); } }
    else { const open = new Set(); for (let b of bunches(ways)) { if (b.length > 14) { const f = front(b); b = b.filter(q => Math.hypot(q[0] - f[0], q[1] - f[1]) < 2.6); } // a whole paved square: one gate in it, not a wall of them
      b.forEach(q => open.add(q)); gates.push(gateway(S, w, b, by, name, tangent(angle(b[b.length >> 1])))); }
      for (const q of tiles) if (!open.has(q)) veil(S, w, ...q); }
    const step = 1 + t * 0.5, size = Math.hypot(rx, ry) * 9; let last = null, room = 0; const put = []; // the fence, a panel every tile of the way round
    for (let n = 0; n <= size; n++) { const a = n / size * Math.PI * 2, X = cx + 0.5 + Math.cos(a) * rx * step, Y = cy + 0.5 + Math.sin(a) * ry * step; if (last) room += Math.hypot(X - last[0], Y - last[1]); last = [X, Y];
      if (room < 1 && n) continue; room = 0; if (n === size || !held.has(S.i(Math.floor(X), Math.floor(Y))) || gates.some(g => Math.hypot(g.X - X, g.Y - Y) < g.half + 0.45)) continue; put.push([X, Y]); sight(S, w, X, Y, w.level.fence, tangent(a), all && by); }
    for (const q of tiles) { const X = q[0] + 0.5, Y = q[1] + 0.5; if (gates.some(g => Math.hypot(g.X - X, g.Y - Y) < g.half + 1) || put.some(p => Math.hypot(p[0] - X, p[1] - Y) < 1.6)) continue; put.push([X, Y]); sight(S, w, X, Y, w.level.fence, tangent(angle(q)), all && by); } // no corner stops the player without showing why
  }
  /** The nearest tile to (x, y) where something can stand without closing a road. */
  function nearFree(S, x, y, shut) {
    for (const lanes of [false, true]) for (let r = 0; r < 7; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Y = y + b, i = S.i(X, Y);
      if (Math.max(Math.abs(a), Math.abs(b)) === r && S.open(X, Y) && S.free(X, Y) && !shut.has(i) && !S.m.warps[S.T.key(X, Y)] && (lanes || !S.lane[i])) return [X, Y]; }
    return [x, y];
  }
  /** On a world's own map: lamps along the roads, what each step looks for, bars on the caves and stairs, and walls round the places that open later. */
  function level(S, w) {
    const L = w.level, { m } = S, shut = new Set(m.objs.filter(o => o.block).map(o => S.i(o.x, o.y)));
    for (const [on, dx, dy, key] of L.dress || []) { const p = place(w, on), [x, y] = nearFree(S, p.at[0] + dx, p.at[1] + dy, shut); if (!shut.has(S.i(x, y)) && !S.lane[S.i(x, y)]) { S.prop(x, y, key); shut.add(S.i(x, y)); } }
    // one gate a village, over the road in from the south (or the lowest there is), where it crosses the edge of the clearing
    for (const on of L.villages || []) { const p = place(w, on), [cx, cy] = p.at, hit = new Map();
      S.disk(cx, cy, p.r + 1.5, p.r + 1.5, (x, y) => { const d = Math.hypot(x - cx, y - cy); if (Math.abs(d - p.r) < 0.8 && S.lane[S.i(x, y)]) { const a = Math.round(Math.atan2(y - cy, x - cx) / (Math.PI / 4)) & 7, h = hit.get(a) || [0, 0, 0]; hit.set(a, [h[0] + x, h[1] + y, h[2] + 1]); } });
      const best = [...hit].filter(([a]) => a % 2 === 0).sort((a, b) => b[1][1] / b[1][2] - a[1][1] / a[1][2])[0]; for (const [a, [sx, sy, n]] of best ? [best] : []) { const x = Math.round(sx / n), y = Math.round(sy / n); S.prop(x, y, L.arch[a % 4 ? 0 : 1], { block: false, name: p.name }); } }
    if (L.lamp) S.spine.forEach(([X, Y, nx, ny, wide], n) => { const side = n % 2 ? 1 : -1, x = Math.round(X + nx * side * (wide + 1.6)), y = Math.round(Y + ny * side * (wide + 1.6)), i = S.i(x, y); if (S.open(x, y) && S.free(x, y) && !S.lane[i] && !shut.has(i) && S.get(x, y) !== S.K.PLAZA) { S.prop(x, y, L.lamp); shut.add(i); } });
    for (const s of L.steps) if (!s.on.includes(':')) { const p = place(w, s.on), [x, y] = nearFree(S, p.at[0] + s.d[0], p.at[1] + s.d[1], shut); S.prop(x, y, s.prop, { act: 'five', part: `step:${s.k}`, name: s.title }); shut.add(S.i(x, y)); m.five.at[`step:${s.k}`] = [x, y]; }
    { const marks = Object.values(m.five.at); m.objs = m.objs.filter(o => o.act || o.uid || !marks.some(([x, y]) => Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1 && (o.x !== x || o.y !== y))); } // nothing stands round a mark
    for (const c of w.caves) { m.five.at[`cave:${c.key}`] = [c.door.x, c.door.y + 1]; const k = opener(w, `cave:${c.key}`); if (k) { const v = veil(S, w, c.door.x, c.door.y, k, c.name); v.veil = false; v.key = L.gate; } }
    for (const p of w.places) { const k = opener(w, `place:${p.key}`); if (k) ring(S, w, L.ring?.[p.key] || [p.at[0], p.at[1], p.r + 2.5, p.r + 2.5], k, p.name, shut); }
    S.stairs.forEach(([x, y], n) => { const k = opener(w, `stair:${n}`), tiles = []; if (!k) return; S.disk(x, y, 1.7, 1.7, (a, b) => { if (S.open(a, b) && !shut.has(S.i(a, b))) { shut.add(S.i(a, b)); tiles.push([a, b]); } }); if (tiles.length) { m.objs = m.objs.filter(o => o.key !== 'sn_gate' || Math.hypot(o.x - x, o.y - y) > 2); gateway(S, w, tiles, k, w.gates[n][1], 0); } });
  }
  /** In a cave: a ward round the heart, what the trail is after inside it, and far from the way in, the lever that drops the ward. */
  function dungeon(S, w, cave, entry, heart) {
    const L = w.level, { m } = S, st = L.steps.find(s => s.on === `cave:${cave.key}`), lv = `lever:${cave.key}`, shut = new Set(m.objs.filter(o => o.block).map(o => S.i(o.x, o.y))), rel = [heart[0] + 3, heart[1] + 2];
    if (st) { S.prop(...rel, st.prop || 'fw_relic', { act: 'five', part: `step:${st.k}`, name: st.title, uid: uid(w, 'relic', st.k) }); m.five.at[`step:${st.k}`] = rel; } else chest(S, w, ...rel, `${cave.key}:heart`);
    shut.add(S.i(...rel)); ring(S, w, [heart[0], heart[1], 6.2, 4.4], lv, 'Ward', shut, true); // all of it goes when the lever is thrown: a cave may run on behind its heart
    const far = new Int32Array(S.w * S.h).fill(-1), q = [S.i(entry.x, entry.y)]; far[q[0]] = 0; let best = null;
    for (const i of q) { const x = i % S.w, y = (i / S.w) | 0; for (const [a, b] of N4) { const j = S.i(x + a, y + b); if (S.open(x + a, y + b) && far[j] < 0 && !shut.has(j)) { far[j] = far[i] + 1; q.push(j); } }
      if (S.free(x, y) && !S.lane[i] && Math.hypot(x - heart[0], y - heart[1]) > 10 && N4.filter(([a, b]) => S.open(x + a, y + b) && !shut.has(S.i(x + a, y + b))).length > 2 && (!best || far[i] > far[best])) best = i; }
    if (best != null) { const at = [best % S.w, (best / S.w) | 0]; S.prop(...at, 'fw_lever', { act: 'five', part: lv, name: L.lever.name }); m.five.at[lv] = at; }
  }
  function people(m, w, where, at, S) {
    for (const [on, dx, dy, name, key, lines, does, more] of w.people) { // `more` is laid over the NPC: { size, wander, late: the step they come after }
      const p = at(on, dx, dy); if (!p) continue; let [x, y] = p; const with_ = Object.values(w.level.folk || {}).find(f => f.partner === name); // a Siegeling that stands beside one of the folk, and goes when they go
      const taken = (a, b) => !S.open(a, b) || S.m.objs.some(o => o.block && o.x === a && o.y === b) || S.m.warps[S.T.key(a, b)] || S.m.npcs.some(n => n.x === a && n.y === b), owner = S && with_ && m.npcs.find(n => n.folk === with_.id);
      if (owner) [x, y] = [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1], [2, 0], [-2, 0]].map(([a, b]) => [owner.x + a, owner.y + b]).find(t => !taken(...t)) || [x, y]; // beside its person, wherever they ended up
      else if (S) for (let r = 0; r < 7 && (!S.open(x, y) || S.m.objs.some(o => o.block && o.x === x && o.y === y) || S.m.warps[S.T.key(x, y)] || S.m.npcs.some(n => n.x === x && n.y === y)); r++) { const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, 2], [2, 0], [-2, 0], [0, 3]][r]; [x, y] = [p[0] + a, p[1] + b]; }
      const foe = w.level.foes?.[name]?.k && w.level.foes[name]; // somebody to fight off the trail: they stand still
      m.npcs.push({ id: uid(w, 'who', name), name, key, x, y, home: { x, y }, dir: 'down', wander: dx === null || does || foe || with_ ? 0 : 1, ...(foe && { act: 'five', part: 'foe:' + foe.k, foe: foe.k }), lines: lines.slice(), brief: true, fiveRest: does === 'rest', ...(does === 'rest' && { act: 'five', part: 'rest' }), ...(!does && w.level.folk?.[name] && { act: 'five', part: 'folk:' + name, folk: w.level.folk[name].id, ...(w.level.folk[name].late && { late: w.level.folk[name].after }) }) , ...(with_ && { partnerOf: with_.id, ...(with_.late && { late: with_.after }) }), ...more });
    }
  }

  // ------------------------------------------------------------------ the five maps
  const start = (T, w) => { const S = sheet(T, idOf(w), ...w.size, { name: w.name, biome: w.biome }); Object.assign(S.m, { region: 0, journeyTitle: w.land || w.name, spawn: { x: w.spawn[0], y: w.spawn[1] }, journeyLegend: w.legend, music: w.music, hourAir: Object.values(w.air)[0], backdrop: w.backdrop }); return S; };
  const roads = (S, w, o) => w.roads.forEach(([a, b], n) => road(S, spot(w, a), spot(w, b), { seed: w.seed + n, lit: true, ...o }));
  const houses = (S, w) => { for (const [on, dx, dy, bw, bd, style, name, room] of w.houses || []) { const [x, y] = place(w, on).at; house(S, w, x + dx, y + dy, bw, bd, style, name, room); } };
  /** From every door to the middle of its place, so no house stands behind its own garden. */
  const paths = (S, w) => { for (const [on, dx, dy, bw, bd] of w.houses || []) { const [x, y] = place(w, on).at; road(S, [x + dx + (bw >> 1), y + dy + bd], [x, y], { wide: 0.7, bend: 1, seed: dx + 99 }); } };
  const around = (S, x, y, r, n, f, turn = 0) => { for (let k = 0; k < n; k++) { const a = turn + k / n * Math.PI * 2, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * 0.86); if (S.open(X, Y) && S.free(X, Y) && !S.lane[S.i(X, Y)]) f(X, Y, k); } };

  /* Ele (the world keyed `anchors`): Sanctuary City in the middle, the Wildlands round it, and a Land out along each road. Each Land has its own ground. */
  function buildEle(T, w) {
    const S = start(T, w), { K, m, GEO } = S, mid = GEO.noise(w.seed, 15), fine = GEO.noise(w.seed + 1, 5), [cx, cy] = w.middle, [W, H] = w.size, q = k => spot(w, k);
    const angle = w.lands.map(([, x, y]) => Math.atan2(y - cy, x - cx)), turn = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
    S.each((x, y) => {
      const r = Math.hypot(x - cx, y - cy) + (mid(x, y) - 0.5) * 9, a = Math.atan2(y - cy, x - cx) + (mid(x + 70, y) - 0.5) * 0.24, order = angle.map((b, i) => [turn(a, b), i]).sort((p, q) => p[0] - q[0]), land = w.lands[order[0][1]];
      const wild = r < w.wilds, look = wild ? 'meadow' : land[0], f = mid(x + 30, y + 30) * 0.5 + fine(x, y) * 0.5, stream = !wild && r < 70 && w.lands[order[1][1]][0] !== land[0] && (order[1][0] - order[0][0]) * r / 2 < 1.9;
      S.look(x, y, look); const rim = x < 5 + mid(3, y) * 7 || y < 5 + mid(x, 3) * 7 || x > W - 6 - mid(4, y) * 6 || y > H - 6 - mid(x, 4) * 6;
      S.set(x, y, rim ? K.CLIFF : stream ? K.WATER : r < 20 ? K.GROUND : f > (look === 'highlands' ? 0.64 : 0.7) ? K.CLIFF : f < (wild ? 0.34 : land[3]) ? K.FOREST : fine(x + 60, y) > 0.64 ? K.TALL : K.GROUND);
    });
    S.disk(...q('mirrorlake'), 7, 5, (x, y) => { if (Math.hypot(x - q('mirrorlake')[0], (y - q('mirrorlake')[1] + 3) * 1.3) < 6) S.set(x, y, K.WATER); });
    for (const p of w.places) clearing(S, ...p.at, p.r, K.GROUND, k => !(p.key === 'mirrorlake' && k === K.WATER)); clearing(S, ...w.spawn, 6); clearing(S, w.spawn[0], w.spawn[1] + 3, 5);
    S.disk(cx, cy, 7.5, 6.2, (x, y) => { S.set(x, y, K.PLAZA); const d = Math.hypot((x - cx) / 7.5, (y - cy) / 6.2); m.pave[S.i(x, y)] = d > 0.86 ? PAVE.sunstone : PAVE.slab; }); // the fountain square
    for (const key of ['emberfall', 'frostveil', 'zephyr', 'rootwild']) S.disk(...q(key), 4.6, 3.6, (x, y) => { S.set(x, y, K.PLAZA); m.pave[S.i(x, y)] = PAVE.slab; });
    houses(S, w); roads(S, w, { wide: 1.5, bend: 5 }); paths(S, w); for (const c of w.caves) mouth(S, w, c, ...c.at, c.key === 'drowned' ? 'cv_mouth_sand' : c.key === 'roots' ? 'cv_mouth_dark' : 'cv_mouth'); for (const c of w.caves) road(S, [c.at[0], c.at[1] + 2], spot(w, c.from), { seed: c.seed, wide: 1.1 });
    tidy(S);
    const see = (x, y, key, part, name) => { const [a, b] = nearFree(S, x, y, new Set()); return S.prop(a, b, key, { act: 'five', part: `look:${part}`, name }); }, ring = (key, r, n, list, t = 0) => around(S, ...q(key), r, n, (x, y, k) => S.prop(x, y, list[k % list.length]), t);
    S.prop(cx, cy, 'el_fountain', { act: 'five', part: 'look:fountain', name: 'The fountain' }); see(cx - 4, cy - 2, 'mg_monolith', 'charter', 'The Charter stone'); see(cx + 5, cy + 8, 'el_sign', 'lands', 'A board of twelve Lands');
    ring('sanctuary', 11, 12, ['el_banner', 'an_torch', 'an_pot'], 0.3); see(w.spawn[0] + 3, w.spawn[1] - 5, 'el_sign', 'south', 'Road sign'); see(w.spawn[0] - 4, w.spawn[1] - 9, 'el_cage', 'trap', 'A sprung cage trap'); see(w.spawn[0] + 5, w.spawn[1] - 16, 'el_cage', 'trap', 'A sprung cage trap');
    see(q('crossgate')[0] + 1, q('crossgate')[1] - 2, 'el_sign', 'cross', 'The painted arrows'); see(q('mirrorlake')[0] - 2, q('mirrorlake')[1] + 4, 'el_sign', 'lake', 'Lake sign'); see(q('tinker')[0] - 1, q('tinker')[1] - 2, 'el_wagon', 'wagon', 'A tinker’s wagon'); S.prop(q('tinker')[0] + 3, q('tinker')[1] - 3, 'el_wagon');
    ring('emberfall', 9, 10, ['mg_brazier', 'el_banner_fire', 'mg_brazier', 'an_crate']); ring('frostveil', 9, 10, ['el_lantern', 'el_banner_ice', 'mg_crystal']); ring('zephyr', 9, 10, ['el_vane', 'el_banner_wind']); ring('rootwild', 9, 10, ['an_fern', 'el_banner_earth', 'an_flower', 'an_root']);
    ring('skyspire', 6, 10, ['mg_column', 'el_vane']); S.prop(q('skyspire')[0], q('skyspire')[1] + 1, 'el_altar_wind'); ring('raidcamp', 7, 9, ['el_cage', 'an_crate', 'an_torch']); see(q('raidcamp')[0] + 3, q('raidcamp')[1] + 2, 'el_banner_raid', 'banner', 'The raid banner'); S.prop(q('raidcamp')[0] - 3, q('raidcamp')[1] - 1, 'an_firepit');
    scatter(S, 0.05, (x, y, r) => ({ meadow: r < 0.6 ? 'an_flower' : null, ember: r < 0.3 ? 'mg_brazier' : r < 0.5 ? 'an_crate' : null, frost: r < 0.45 ? 'mg_crystal' : r < 0.6 ? 'el_lantern' : null, highlands: r < 0.3 ? 'el_vane' : r < 0.6 ? 'an_fern' : null, grove: r < 0.4 ? 'an_fern' : r < 0.65 ? 'an_glowcap' : r < 0.85 ? 'an_root' : 'an_flower', steppe: r < 0.25 ? 'el_cage' : r < 0.4 ? 'an_crate' : null })[m.lookAt(x, y)]);
    woods(S, look => ({ meadow: ['map_outskirts_a', 'map_outskirts_e'], ember: ['fw_flame', 'map_outskirts_a'], frost: ['map_outskirts_e', 'map_outskirts_e'], highlands: ['map_outskirts_a', 'map_outskirts_e'], grove: ['fw_giant', 'map_outskirts_e'], steppe: ['fw_dead', 'o_boulder'] })[look]);
    return done(S, w, [[70, 112], [128, 100], [184, 110], [84, 44], [150, 66], [60, 60], [120, 158]]);
  }

  function buildMagik(T, w) {
    const S = start(T, w), { K, m, GEO } = S, mid = GEO.noise(w.seed, 15), fine = GEO.noise(w.seed + 1, 5), cx = 100, cy = 100, schools = w.places.slice(1), names = { veris: 'hex', lucrocose: 'wild', scar: 'crypt', thirty: 'heath', coliseum: 'salt', blackscale: 'volcanic', fangspire: 'moth' }, woodsAt = { hex: 0.42, wild: 0.36, crypt: 0.5, heath: 0.34, salt: 0.3, volcanic: 0.33, moth: 0.4 };
    const angle = schools.map(p => Math.atan2(p.at[1] - cy, p.at[0] - cx)), turn = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
    S.each((x, y) => {
      const r = Math.hypot(x - cx, y - cy) + (mid(x, y) - 0.5) * 9, a = Math.atan2(y - cy, x - cx) + (mid(x + 70, y) - 0.5) * 0.24, order = angle.map((b, i) => [turn(a, b), i]).sort((p, q) => p[0] - q[0]), school = schools[order[0][1]].key, edge = (order[1][0] - order[0][0]) * r / 2, look = r < 27 ? 'hex' : names[school], f = mid(x + 30, y + 30) * 0.5 + fine(x, y) * 0.5;
      S.look(x, y, look); const river = r > 36 && r < 90 && edge < 2.2;
      S.set(x, y, r > 92 ? K.CLIFF : river || school === 'fangspire' && r > 34 && f > 0.66 ? K.WATER : r < 24 ? K.GROUND : f > 0.69 ? K.CLIFF : f < woodsAt[names[school]] ? K.FOREST : fine(x + 60, y) > 0.64 ? K.TALL : K.GROUND);
    });
    for (const p of w.places) clearing(S, ...p.at, p.r); clearing(S, ...w.spawn, 5); clearing(S, w.spawn[0], w.spawn[1] + 3, 4);
    S.disk(cx, cy, 14.5, 12, (x, y) => { S.set(x, y, K.PLAZA); const d = Math.hypot((x - cx) / 14.5, (y - cy) / 12); m.pave[S.i(x, y)] = d > 0.9 || d > 0.46 && d < 0.54 ? PAVE.rune : PAVE.violet; });
    for (const key of ['veris', 'blackscale', 'lucrocose']) { const [x, y] = spot(w, key); S.disk(x, y, 6, 4.6, (a, b) => { S.set(a, b, K.PLAZA); m.pave[S.i(a, b)] = PAVE.violet; }); }
    houses(S, w); roads(S, w, { wide: 1.5, bend: 5 }); paths(S, w); for (const c of w.caves.slice(1)) mouth(S, w, c, ...c.at, 'cv_mouth_dark'); for (const c of w.caves.slice(1)) road(S, [c.at[0], c.at[1] + 2], spot(w, c.from), { seed: c.seed, wide: 1.1 });
    { const c = w.caves[0], [x, y] = [cx + 12, cy - 9]; clearing(S, x, y + 1, 3); S.set(x, y, K.PLAZA); S.prop(x, y, 'mg_stair', { block: false, name: c.name }); door(S, w, c, x, y); road(S, [x, y + 1], [cx + 6, cy], { wide: 0.8, bend: 1 }); }
    tidy(S);
    S.prop(cx, cy, 'mg_chronolock', { act: 'five', part: 'look:chronolock', name: 'The Aeternum Chronolock' }); S.prop(cx - 11, cy - 13, 'mg_spire', { act: 'five', part: 'look:spire', name: 'The Chronos Spire' }); around(S, cx, cy, 9, 14, (x, y, k) => S.prop(x, y, k % 2 ? 'mg_lamp' : 'mg_rune')); const at = k => spot(w, k);
    around(S, ...at('veris'), 7, 10, (x, y, k) => S.prop(x, y, k % 2 ? 'mg_lamp' : 'mg_cauldron')); around(S, ...at('lucrocose'), 8, 9, (x, y, k) => S.prop(x, y, k % 3 ? 'mg_brazier' : 'mg_banner')); around(S, ...at('scar'), 8, 8, (x, y, k) => S.prop(x, y, k % 2 ? 'mg_deadtree' : 'mg_monolith')); S.prop(...at('scar'), 'mg_eye', { act: 'five', part: 'look:eye', name: 'Closed eye' });
    { const [x, y] = at('coliseum'); S.disk(x, y, 7, 5.6, (a, b) => { S.set(a, b, K.PLAZA); const d = Math.hypot((a - x) / 7, (b - y) / 5.6); m.pave[S.i(a, b)] = d > 0.86 ? PAVE.rune : PAVE.slab; }); }
    S.disk(...at('thirty'), 13, 10, (x, y) => { if (S.free(x, y) && S.open(x, y) && !S.lane[S.i(x, y)] && S.speck(x, y, 8) < 0.2) S.prop(x, y, 'mg_sword'); }); around(S, ...at('coliseum'), 9, 12, (x, y, k) => S.prop(x, y, k % 2 ? 'mg_crownspire' : 'mg_banner')); around(S, ...at('blackscale'), 7, 9, (x, y, k) => S.prop(x, y, ['mg_anvil', 'mg_lamp', 'mg_crystal'][k % 3])); around(S, ...at('fangspire'), 8, 10, (x, y, k) => S.prop(x, y, k % 3 ? 'mg_slime' : 'mg_mushroom')); S.prop(at('fangspire')[0], at('fangspire')[1] - 3, 'mg_statue', { act: 'five', part: 'look:fox', name: 'A fox, in stone' });
    scatter(S, 0.05, (x, y, r) => ({ hex: r < 0.4 ? 'mg_lamp' : r < 0.7 ? 'mg_mushroom' : 'mg_crystal', wild: r < 0.4 ? 'mg_brazier' : 'mg_column', crypt: r < 0.5 ? 'mg_deadtree' : 'mg_monolith', heath: 'mg_sword', salt: r < 0.4 ? 'mg_column' : r < 0.7 ? 'mg_hand' : 'mg_statue', volcanic: r < 0.6 ? 'mg_crystal' : 'mg_anvil', moth: r < 0.5 ? 'mg_mushroom' : 'mg_slime' })[m.lookAt(x, y)]);
    woods(S, look => ({ hex: ['fw_twist', 'fw_twist'], wild: ['fw_flame', 'map_outskirts_a'], crypt: ['fw_dead', 'fw_dead'], heath: ['map_outskirts_e', 'map_outskirts_a'], salt: ['fw_dead', 'o_boulder'], volcanic: ['fw_dead', 'o_boulder'], moth: ['fw_puff', 'fw_puff'] })[look]);
    return done(S, w, [[128, 34], [172, 84], [150, 144], [100, 178], [48, 144], [26, 76], [74, 52]]);
  }

  // Paving that js/five_worlds_3d.js (and the 2D view) draw: what a K.PLAZA tile is made of. 0 is the plain stone every map has.
  const PAVE = { none: 0, asphalt: 1, laneV: 2, laneH: 3, cross: 4, walk: 5, neon: 6, planks: 7, violet: 8, rune: 9, light: 10, metal: 11, slab: 12, grid: 13, tiles: 14, quay: 15, crossH: 16, sunstone: 17, gilt: 18 };

  function buildSuperCity(T, w) {
    const S = start(T, w), { K, m } = S, [W, H] = w.size, A = w.avenues, R = w.streets, spec = Object.fromEntries(w.blocks.map(([c, r, what]) => [`${c},${r}`, what])), home = new Map(); Object.values(w.districts).forEach(d => d.cells.forEach(c => home.set(c.join(), d)));
    m.square = true; const paint = (x, y, p, kind = K.PLAZA) => { S.set(x, y, kind); if (S.inside(x, y)) m.pave[S.i(x, y)] = p; };
    S.each((x, y) => { S.look(x, y, 'city'); paint(x, y, PAVE.walk); });
    const endX = A.at(-1)[0] + A.at(-1)[1], endY = R.at(-1)[0] + R.at(-1)[1];
    for (const [x0, n] of A) for (let y = R[0][0]; y < endY; y++) for (let a = 0; a < n; a++) paint(x0 + a, y, a === n >> 1 && y % 4 < 2 ? PAVE.laneV : PAVE.asphalt);
    for (const [y0, n] of R) for (let x = A[0][0]; x < endX; x++) for (let b = 0; b < n; b++) { const mid = A.find(([ax, an]) => x >= ax && x < ax + an); paint(x, y0 + b, mid ? PAVE.asphalt : A.some(([ax, an]) => x === ax - 1 || x === ax + an) ? PAVE.crossH : b === n >> 1 && x % 4 < 2 ? PAVE.laneH : PAVE.asphalt); }
    for (const [x0, n] of A) for (const [y0, k] of R) for (let a = 0; a < n; a++) for (const y of [y0 - 1, y0 + k]) if (y >= R[0][0] && y < endY) paint(x0 + a, y, PAVE.cross);
    for (let y = endY + 1; y < H; y++) for (let x = 0; x < W; x++) { paint(x, y, PAVE.quay, y >= w.harbor + 1 ? K.WATER : K.PLAZA); if (y >= w.harbor + 1) m.pave[S.i(x, y)] = 0; }
    const doors = []; let n = 0; const rnd = (a, b) => S.speck(a, b, 77);
    /** One building on its lot. Wide enough for a door in the middle; `up` is its height in tiles. */
    const raise = (x, y, bw, bd, d, seed) => { const style = d.styles[Math.floor(rnd(seed, 1) * d.styles.length)], up = d.low + rnd(seed, 2) * (d.high - d.low); return house(S, w, x, y, bw, bd, style, d.name, null, { up: +up.toFixed(2), tint: Math.floor(rnd(seed, 3) * 6), wallH: Math.min(60, Math.round(up * 5)) }); };
    const towers = (x0, y0, x1, y1, d, cell) => { // two rows of buildings, back to back, with an alley between them
      const depth = y1 - y0 + 1, rowD = Math.floor((depth - 5) / 2), rows = [[y0 + 1, rowD], [y1 - rowD, rowD]], at = [];
      rows.forEach(([y, bd], row) => { let x = x0 + 1; while (x1 - x >= 5) { let bw = 5 + Math.floor(rnd(x, y + row) * 4); if (x1 - x - bw < 6) bw = x1 - x; if (bw > 10) bw = 6; at.push([raise(x, y, bw, Math.max(4, bd), d, ++n), row]); x += bw + (rnd(x + 9, y) < 0.3 ? 2 : 1); } });
      for (let y = y0 + rowD + 1; y < y1 - rowD; y++) for (let x = x0; x <= x1; x++) if (S.get(x, y) !== K.BLDG) { m.pave[S.i(x, y)] = PAVE.asphalt; S.used[S.i(x, y)] = 0; }
      doors.push([cell, at.filter(a => a[1] === 1).map(a => a[0])]);
      for (let k = 0; k < 5; k++) { const x = x0 + 2 + Math.floor(rnd(n, k + 20) * (x1 - x0 - 4)), y = y0 + rowD + 2 + Math.floor(rnd(n, k + 40) * Math.max(1, depth - rowD * 2 - 4)); if (S.free(x, y) && S.open(x, y)) S.prop(x, y, ['sc_dumpster', 'sc_crates', 'sc_vend', 'sc_pipe', 'sc_neonsign'][k]); }
    };
    const fill = (x0, y0, x1, y1, p) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (S.get(x, y) !== K.BLDG) m.pave[S.i(x, y)] = p; };
    const landmark = (x, y, bw, bd, style, name, room, extra) => house(S, w, x, y, bw, bd, style, name, room, extra);
    for (let c = 0; c < A.length - 1; c++) for (let r = 0; r < R.length - 1; r++) {
      const x0 = A[c][0] + A[c][1], x1 = A[c + 1][0] - 1, y0 = R[r][0] + R[r][1], y1 = R[r + 1][0] - 1, d = home.get(`${c},${r}`) || w.districts.core, mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1, what = spec[`${c},${r}`], edge = (gap, f) => { for (let x = x0 + 2; x < x1 - 1; x += gap) { f(x, y0); f(x, y1); } };
      if (!what) towers(x0, y0, x1, y1, d, `${c},${r}`);
      else if (what === 'park') { for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { S.look(x, y, 'park'); S.set(x, y, K.GROUND); m.pave[S.i(x, y)] = 0; } S.disk(mx, my, 4.4, 3, (x, y) => { S.set(x, y, K.WATER); }); for (let x = x0; x <= x1; x++) if (S.get(x, my + 5) === K.GROUND) { S.set(x, my + 5, K.PLAZA); m.pave[S.i(x, my + 5)] = PAVE.walk; } for (let k = 0; k < 26; k++) { const x = x0 + 2 + Math.floor(rnd(k, c * 9 + r) * (x1 - x0 - 3)), y = y0 + 2 + Math.floor(rnd(k + 50, c * 9 + r) * (y1 - y0 - 3)); if (S.get(x, y) === K.GROUND && S.free(x, y) && S.free(x - 1, y) && S.free(x + 1, y)) S.prop(x, y, k % 5 ? 'sc_tree' : 'sc_bench'); } }
      else if (what === 'academy') { fill(x0, y0, x1, y1, PAVE.tiles); landmark(x0 + 2, y0 + 1, x1 - x0 - 3, 6, 'marble', 'Haven School', 'academy', { up: 5.2, wallH: 40, grand: true }); S.prop(mx, y1 - 3, 'sc_hero', { act: 'five', part: 'look:hero', name: 'Generation One' }); edge(4, (x, y) => S.free(x, y) && y === y1 && S.prop(x, y, 'sc_tree')); }
      else if (what === 'tower') { fill(x0, y0, x1, y1, PAVE.grid); landmark(mx - 6, y0 + 1, 13, 8, 'spire', 'The Pinnacle', 'lobby', { up: 24, wallH: 90, tint: 1, grand: true }); const cave = w.caves[1]; S.prop(x1 - 2, y1 - 2, 'sc_stair', { block: false, name: cave.name }); door(S, w, cave, x1 - 2, y1 - 2); edge(5, (x, y) => y === y1 && S.free(x, y) && S.prop(x, y, 'sc_holo')); }
      else if (what === 'arena') { fill(x0, y0, x1, y1, PAVE.neon); landmark(x0 + 2, y0 + 1, x1 - x0 - 3, 7, 'arena', 'The Pit', null, { up: 5.5, wallH: 40, grand: true }); S.prop(mx, y1 - 3, 'sc_ring', { act: 'five', part: 'look:ring', name: 'The Pit’s ring' }); for (const x of [x0 + 1, x1 - 1]) S.prop(x, y1 - 1, 'sc_holo'); }
      else if (what === 'market') { fill(x0, y0, x1, y1, PAVE.tiles); for (let y = y0 + 2; y < y1 - 1; y += 4) for (let x = x0 + 2; x < x1 - 1; x += 4) if (Math.abs(x - mx) > 1) S.prop(x, y, (x + y) % 3 ? 'sc_stall' : 'sc_neonsign'); }
      else if (what === 'arcade') { towers(x0, y0, x1, y1 - 7, d, 'none'); landmark(x0 + 3, y1 - 6, 9, 5, 'neon', 'Nexus Arcade', 'arcade', { up: 4, tint: 2, wallH: 30, grand: true }); landmark(x0 + 14, y1 - 6, 6, 5, 'neon', d.name, null, { up: 6, tint: 4, wallH: 34 }); }
      else if (what === 'stage') { fill(x0, y0, x1, y1, PAVE.neon); S.prop(mx, y0 + 4, 'sc_stage', { act: 'five', part: 'look:stage', name: 'The Nexus Stage' }); for (const a of [-3, -2, -1, 1, 2, 3]) S.prop(mx + a, y0 + 4, 'none', { solid: false, many: false }); for (const [x, y] of [[x0 + 2, y0 + 4], [x1 - 2, y0 + 4], [x0 + 2, y1 - 3], [x1 - 2, y1 - 3]]) S.prop(x, y, 'sc_holo'); }
      else if (what === 'pit') { fill(x0, y0, x1, y1, PAVE.metal); S.disk(mx, my - 2, 6, 4, (x, y) => { S.set(x, y, K.CLIFF); S.used[S.i(x, y)] = 1; }); S.disk(mx, my - 2, 4.6, 2.8, (x, y) => S.set(x, y, K.WATER)); const cave = w.caves[0]; S.set(mx, my + 4, K.PLAZA); S.prop(mx, my + 4, 'sc_stair', { block: false, name: cave.name }); door(S, w, cave, mx, my + 4); for (const x of [x0 + 2, x1 - 2]) for (const y of [y0 + 2, y1 - 3]) S.prop(x, y, 'sc_pipe'); }
      else if (what === 'square') { fill(x0, y0, x1, y1, PAVE.grid); S.prop(mx, my, 'sc_globe', { act: 'five', part: 'look:board', name: 'The Accord screen' }); for (const [a, b] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) S.prop(mx + a, my + b, 'sc_holo'); for (const a of [-4, 4]) for (const b of [-5, 5]) S.prop(mx + a, my + b, 'sc_bench'); edge(4, (x, y) => S.free(x, y) && S.prop(x, y, 'sc_tree')); }
      else if (what === 'yard') { fill(x0, y0, x1, y1, PAVE.quay); for (let y = y0 + 2; y < y1; y += 4) for (let x = x0 + 2; x < x1 - 1; x += 4) if (rnd(x, y) < 0.75) S.prop(x, y, 'sc_container', { look2: (x + y) % 3 }); S.prop(x1 - 2, y1 - 1, 'sc_crane'); }
    }
    // the edge of the map: the city goes on behind a line of barriers
    const wall = (x, y, bw, bd) => raise(x, y, bw, bd, { ...w.districts.core, low: 6, high: 14 }, ++n);
    for (let x = 1; x < W - 8; x += 8) wall(x, 1, 7, 6); for (let y = 9; y < 158; y += 8) { wall(1, y, 6, 6); wall(W - 8, y, 6, 6); }
    for (let x = 8; x < W - 8; x += 1) for (const y of [8]) if (S.get(x, y) !== K.BLDG && x % 2) S.prop(x, y, 'sc_barrier'); else S.used[S.i(x, y)] = 1;
    S.each((x, y) => { if (x < 8 || x > W - 10 || y < 9) { if (S.get(x, y) !== K.BLDG && !S.used[S.i(x, y)]) S.set(x, y, K.BLDG); } });
    // shops behind real doors, the metro, lamps, cars, the rail
    for (const [c, r, k, name, room] of w.shops) { const list = doors.find(d => d[0] === `${c},${r}`)?.[1] || [], b = list[Math.min(k, list.length - 1)]; if (!b) throw new Error(`no house for ${name}`); Object.assign(b, { name, noDoor: false, up: Math.min(b.up, 6), shop: true }); S.set(b.door.x, b.door.y, K.PLAZA); m.warps[T.key(b.door.x, b.door.y)] = { to: idOf(w, 'in', room), ...landing(w, room) }; m.mapSites.push({ x: b.door.x, y: b.door.y, name, icon: 'sign_guild', kind: 'shop' }); }
    for (const [key, name, x, y] of w.metro) { S.prop(x, y, 'sc_metro', { act: 'five', part: `metro:${key}`, name: `Metro · ${name}` }); m.mapSites.push({ x, y, name: `Metro · ${name}`, icon: 'lm_tower', kind: 'tower' }); }
    for (const [x0, k] of A) for (let y = R[0][0] + 7; y < endY; y += 9) for (const x of [x0 - 1, x0 + k]) if (S.free(x, y) && S.open(x, y) && m.pave[S.i(x, y)] === PAVE.walk) S.prop(x, y, 'sc_lamp', { flipX: x < x0 }); for (const [y0, k] of R) for (let x = A[0][0] + 9; x < endX; x += 9) for (const y of [y0 - 1, y0 + k]) if (S.open(x, y) && !m.objs.some(o => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2) && m.pave[S.i(x, y)] === PAVE.walk && !m.warps[T.key(x, y - 1)]) S.prop(x, y, 'sc_lamp');
    for (const [x0, k] of A) for (let y = R[0][0] + 10; y < endY - 6; y += 13) { const x = rnd(x0, y) < 0.5 ? x0 : x0 + k - 1; if (S.free(x, y) && !R.some(([ry, rn]) => y >= ry - 3 && y < ry + rn + 3)) S.prop(x, y, 'sc_car', { look2: Math.floor(rnd(y, x0) * 4) }); }
    for (let x = 16; x < endX; x += 12) if (!A.some(([ax, an]) => x >= ax - 1 && x <= ax + an)) S.prop(x, w.rail + 1, 'sc_pylon');
    for (let x = 12; x < endX; x += 6) if (S.get(x, w.harbor) === K.PLAZA) S.prop(x, w.harbor, x % 4 ? 'sc_barrier' : 'sc_lamp');
    m.traffic = { rail: { y: w.rail + 1.5, up: 7.6, from: 10, to: W - 12, every: 12 }, lanes: [...A.map(([x, k]) => ({ x: x + k / 2, from: 12, to: endY, up: 3.4 })), ...R.map(([y, k]) => ({ y: y + k / 2, from: 12, to: endX, up: 4.3 }))] };
    const districtAt = (x, y) => { let c = A.length - 2, r = R.length - 2; while (c > 0 && x < A[c][0] + 1) c--; while (r > 0 && y < R[r][0] + 1) r--; return home.get(`${c},${r}`) || w.districts.core; };
    m.airAt = (x, y) => w.air[districtAt(x, y).air]; const out = done(S, w, []), named = m.areaAt; m.areaAt = (x, y) => { const near = named(x, y); return near === w.name ? districtAt(x, y).name : near; };
    { let k = 0; for (const [cell, list] of doors) if (cell !== 'none' && k < 9 && rnd(cell.length + k, list.length) < 0.8) { const b = list[0], x = b.x + 1, y = b.y - 2; if (S.open(x, y) && !m.objs.some(o => o.x === x && o.y === y)) { chest(S, w, x, y, k); k++; } } }
    return out;
  }

  function buildSinners(T, w) {
    const S = start(T, w), { K, m, GEO } = S, mid = GEO.noise(w.seed, 14), fine = GEO.noise(w.seed + 1, 5), cx = 100, cy = 100, C = w.spiral, looks = { lastlamp: 'cinder', scour: 'volcanic', ribs: 'bonefield', longshade: 'cinder', chainfield: 'steppe', pardon: 'steppe', register: 'ember', idolyard: 'ember' }; // dark ground at the rim, gold sand under the light
    const at = t => { const a = (C.start + t * C.turns * 360) * Math.PI / 180, r = C.rim + (C.core - C.rim) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }; const steps = 900, line = Array.from({ length: steps + 1 }, (_, n) => at(n / steps));
    for (const p of w.places) if (p.t != null) p.at = at(p.t).map(Math.round);
    S.each((x, y) => { S.set(x, y, K.CLIFF); let d = 1e9, best = 0; for (let n = 0; n <= steps; n += 3) { const q = (line[n][0] - x) ** 2 + (line[n][1] - y) ** 2; if (q < d) { d = q; best = n; } }
      const t = best / steps; d = Math.sqrt(d) + (fine(x, y) - 0.5) * 2.4; let near = w.places[0]; for (const p of w.places) if (p.t != null && Math.abs(p.t - t) < Math.abs(near.t - t)) near = p; const inner = Math.hypot(x - cx, y - cy); S.look(x, y, inner < 13 ? 'ember' : looks[near.key]);
      if (inner < 12) S.set(x, y, K.PLAZA); else if (d < C.wide) { const f = mid(x, y) * 0.5 + fine(x + 30, y) * 0.5; S.set(x, y, d > 3 && f < 0.36 ? K.FOREST : d > 3.4 && f > 0.66 && near.key !== 'scour' ? K.WATER : fine(x + 60, y) > 0.68 ? K.TALL : K.GROUND); } });
    // The Dark Lands: the corner outside the spiral, past the rim. Its road leaves Last Lamp (the way in, and up to the spire) and runs on to the gate of the Outlands.
    const D = w.dark, dl = place(w, D.place), [gx, gy] = D.gate, O = w.outer.find(c => c.key === D.out);
    S.each((x, y) => { if (Math.hypot(x - cx, y - cy) < D.from || x > D.box[0] || y < D.box[1] || x < 4 || y > S.h - 5) return; const f = mid(x + 90, y) * 0.5 + fine(x, y + 40) * 0.5; S.look(x, y, 'cinder'); S.set(x, y, f < D.wood ? K.FOREST : f > D.rock ? K.CLIFF : fine(x + 60, y) > 0.66 ? K.TALL : K.GROUND); });
    for (const p of w.places) if (p.t != null) clearing(S, ...p.at, p.r + 1); clearing(S, ...w.spawn, 5); clearing(S, w.spawn[0], w.spawn[1] + 3, 5); clearing(S, ...dl.at, dl.r + 1); clearing(S, gx, gy, 3);
    S.disk(cx, cy, 12, 11, (x, y) => { S.set(x, y, K.PLAZA); const d = Math.hypot((x - cx) / 12, (y - cy) / 11); m.pave[S.i(x, y)] = d > 0.86 && d < 0.95 ? PAVE.gilt : PAVE.sunstone; });
    houses(S, w); for (let n = 0; n < steps; n += 12) road(S, line[n], line[Math.min(steps, n + 12)], { wide: 1.5, bend: 0, lit: true }); road(S, at(1), [cx, cy + 5], { wide: 1.5, bend: 0 }); road(S, w.spawn, at(0), { wide: 1.5, bend: 0 }); paths(S, w);
    road(S, spot(w, D.road), dl.at, { wide: 1.4, bend: 3, seed: w.seed + 40 }); road(S, dl.at, [gx, gy], { wide: 1.2, bend: 2, seed: w.seed + 41 }); // no lamps on these two: it is dark out here
    for (const [t, name] of w.gates) { const a = at(t), b = at(Math.min(1, t + 1 / C.turns)), half = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(Math.round); road(S, a, b, { wide: 1, bend: 0 }); if (S.free(...half)) S.prop(...half, 'sn_gate', { block: false, name }); m.mapSites.push({ x: half[0], y: half[1], name, icon: 'lm_gate', kind: 'tower' }); S.stairs.push(half); }
    for (const c of w.caves) { const [a, b] = at(c.t), out = Math.atan2(b - cy, a - cx); let [x, y] = [Math.round(a), Math.round(b - 5)]; // the way in is cut into the wall on the north side of the road
      mouth(S, w, c, x, y, 'cv_mouth_dark'); road(S, [x, y + 2], [a, b], { wide: 1, bend: 0 }); void out; }
    tidy(S, K.CLIFF);
    S.set(gx, gy, K.ROAD); S.prop(gx, gy, 'sn_gate', { block: false, name: D.gateName }); m.warps[T.key(gx, gy)] = { to: idOf(w, 'cave', O.key), ...caveEntry(O) }; m.mapSites.push({ x: gx, y: gy, name: O.name, icon: 'lm_gate', kind: 'cave' });
    { const [x, y] = nearFree(S, dl.at[0] + D.stone[0], dl.at[1] + D.stone[1], new Set()); S.prop(x, y, 'sn_column', { act: 'five', part: 'look:waystone', name: 'Waystone' }); }
    S.prop(cx, cy - 8, 'sn_spire', { act: 'five', part: 'look:spire', name: 'The spire of Gloria' }); for (const a of [-3, -2, -1, 1, 2, 3]) for (const b of [-9, -8, -7]) if (S.free(cx + a, cy + b)) S.prop(cx + a, cy + b, 'none', { solid: false, many: false }); for (const a of [-5, 5]) S.prop(cx + a, cy - 3, 'sn_tenets', { act: 'five', part: 'look:tenets', name: 'The Tenets' });
    S.prop(cx, cy - 1, 'sn_bigclock', { act: 'five', part: 'look:clock', name: 'The Day Wheel' }); for (const a of [-1, 1]) S.prop(cx + a, cy - 1, 'none', { solid: false, many: false }); around(S, cx, cy, 8, 12, (x, y, k) => { if (k % 3) S.prop(x, y, 'sn_lamp'); }); const q = k => spot(w, k);
    const ring = (key, n, list, r = 6) => around(S, ...q(key), r, n, (x, y, k) => S.prop(x, y, list[k % list.length])); ring('lastlamp', 8, ['sn_lamp', 'sn_scale', 'sn_lamp']); ring('scour', 9, ['sn_brazier', 'sn_ruin', 'sn_brazier']); ring('ribs', 10, ['sn_bones', 'sn_ribs', 'sn_ribs']); ring('longshade', 12, ['sn_lamp']); ring('chainfield', 7, ['sn_chain', 'sn_grave', 'sn_chain']); ring('pardon', 8, ['sn_coins', 'sn_lamp', 'sn_scale']); ring('register', 8, ['sn_ledgers', 'sn_lamp']); ring('idolyard', 8, ['sn_godhead', 'sn_godhand', 'sn_column']); ring(D.place, 9, ['sn_deadtree', 'sn_bones', 'sn_ruin', 'sn_deadtree', 'sn_grave'], 7);
    S.prop(q('ribs')[0], q('ribs')[1] + 1, 'sn_throne', { act: 'five', part: 'look:throne', name: 'The demons’ seat' }); S.prop(...q('chainfield'), 'sn_moon', { act: 'five', part: 'look:moon', name: 'The chained orb' }); S.prop(q('idolyard')[0], q('idolyard')[1] - 1, 'sn_fallen', { act: 'five', part: 'look:god', name: 'A broken god' });
    scatter(S, 0.075, (x, y, r) => ({ cinder: r < 0.3 ? 'sn_lamp' : r < 0.65 ? 'sn_ruin' : 'sn_bones', ember: r < 0.5 ? 'sn_column' : r < 0.8 ? 'sn_ruin' : 'sn_godhand', volcanic: r < 0.5 ? 'sn_brazier' : 'sn_ruin', bonefield: r < 0.6 ? 'sn_bones' : 'sn_ribs', crypt: r < 0.6 ? 'sn_lamp' : 'sn_grave', moor: r < 0.5 ? 'sn_grave' : 'sn_deadtree', hex: r < 0.4 ? 'sn_coins' : 'sn_cage', steppe: r < 0.5 ? 'sn_column' : 'sn_godhand' })[m.lookAt(x, y)]);
    woods(S, look => ({ cinder: ['o_boulder', 'fw_dead'], ember: ['o_boulder', 'o_boulder'], volcanic: ['fw_dead', 'fw_flame'], bonefield: ['fw_dead', 'o_boulder'], crypt: ['fw_dead', 'fw_dead'], moor: ['map_outskirts_e', 'fw_dead'], hex: ['fw_twist', 'fw_dead'], steppe: ['map_outskirts_a', 'fw_dead'] })[look]);
    // All of the corner is the Dark Lands, by name and by light, and none of the spiral is: its road keeps the air and the names it had.
    const out = (x, y) => Math.hypot(x - cx, y - cy) >= D.from && x <= D.box[0] && y >= D.box[1], inner = w.places.filter(p => p !== dl);
    m.airAt = (x, y) => { if (out(x, y)) return w.air[dl.air]; let best = inner[0], d = 1e9; for (const p of inner) { const n = (p.at[0] - x) ** 2 + (p.at[1] - y) ** 2; if (n < d) { d = n; best = p; } } return w.air[best.air]; };
    done(S, w, [...[0.07, 0.2, 0.33, 0.46, 0.585, 0.71, 0.83, 0.95].map(t => at(t).map(Math.round)), D.chest]);
    m.five.at[`out:${O.key}`] = [gx + 1, gy - 1]; // where the way back from the Outlands sets you down
    const named = m.areaAt; m.areaAt = (x, y) => { const n = named(x, y); return out(x, y) ? dl.name : n === dl.name ? w.name : n; };
    for (const o of m.objs) if (o.key === 'sn_lamp' && out(o.x, o.y)) o.key = 'sn_deadtree'; // past the last lamp: none stand out here
    return m;
  }

  function buildRifters(T, w) {
    const S = start(T, w), { K, m, GEO } = S, mid = GEO.noise(w.seed, 12), fine = GEO.noise(w.seed + 1, 4.5); 
    for (const [n, [ix, iy, rx, ry, look]] of w.islands.entries()) S.disk(ix, iy, rx + 3, ry + 3, (x, y) => {
      const e = Math.hypot((x - ix) / rx, (y - iy) / ry) + (mid(x + n * 31, y) - 0.5) * 0.34, f = mid(x, y + 50) * 0.45 + fine(x, y) * 0.55; if (e > 0.98 || x < 3 || y < 3 || x > S.w - 4 || y > S.h - 6) return; S.look(x, y, look); if (rx < 12) return S.set(x, y, K.GROUND);
      S.set(x, y, e > 0.9 ? K.GROUND : f > 0.68 ? K.CLIFF : f < ({ meadow: 0.3, park: 0.26, coast: 0.2, city: 0.12 })[look] ? K.FOREST : fine(x + 60, y) > 0.7 ? K.TALL : K.GROUND); });
    for (const p of w.places) clearing(S, ...p.at, p.r, K.GROUND, k => k !== K.VOID); clearing(S, ...w.spawn, 6, K.GROUND, k => k !== K.VOID);
    S.disk(106, 92, 9, 7, (x, y) => { S.set(x, y, K.PLAZA); m.pave[S.i(x, y)] = (x + y) % 6 ? PAVE.walk : PAVE.tiles; }); S.disk(178, 114, 8, 6.6, (x, y) => { S.set(x, y, K.PLAZA); m.pave[S.i(x, y)] = (x + y) & 1 ? PAVE.slab : PAVE.violet; });
    for (let x = 64; x <= 148; x++) for (let y = 151; y <= 152; y++) if (S.get(x, y) !== K.VOID && Math.abs(x - 106) > 3) { S.set(x, y, K.CLIFF); S.used[S.i(x, y)] = 1; } // the wall itself
    houses(S, w); roads(S, w, { wide: 1.5, bend: 3, pave: PAVE.asphalt }); paths(S, w); for (const c of w.caves) mouth(S, w, c, ...c.at, 'cv_mouth_dark'); for (const c of w.caves) road(S, [c.at[0], c.at[1] + 2], spot(w, c.from), { seed: c.seed, wide: 1.1, pave: PAVE.asphalt });
    S.each((x, y) => { if (S.get(x, y) === K.FOREST && N4.some(([a, b]) => S.get(x + a, y + b) === K.VOID)) S.set(x, y, K.GROUND); }); tidy(S);
    const q = k => spot(w, k), ring = (key, n, list, r = 7) => around(S, ...q(key), r, n, (x, y, k) => S.prop(x, y, list[k % list.length])); S.prop(...q('waystation'), 'sc_neonsign', { act: 'five', part: 'look:pastadog', name: 'The Van Lilo’s sign' }); ring('waystation', 10, ['sc_lamp', 'sc_bench', 'sc_tree', 'sc_car'], 8); ring('paledesert', 8, ['sc_tree', 'sc_bench', 'sc_locker']); ring('threefronts', 10, ['sc_lamp', 'sc_dumpster', 'sc_vend']); ring('trench', 7, ['sc_lamp', 'sc_crates'], 6); ring('gatebreak', 10, ['sc_lamp', 'rf_crate', 'sc_lamp', 'sc_car'], 9); ring('lastwall', 8, ['sc_container', 'sc_lamp'], 6); ring('glitchwood', 9, ['sc_container', 'rf_crate', 'sc_dumpster']); ring('signal', 6, ['sc_holo', 'sc_bench'], 5); ring('hollowcamp', 6, ['sc_tree', 'sc_lamp'], 6);
    S.prop(...q('gatebreak'), 'sc_car', { size: 2, act: 'five', part: 'look:truck', name: 'A moving truck' }); S.prop(q('paledesert')[0], q('paledesert')[1] - 2, 'sc_hero', { act: 'five', part: 'look:defenders', name: 'The Defenders' }); S.prop(q('signal')[0], q('signal')[1] - 1, 'sc_globe', { act: 'five', part: 'look:ranking', name: 'The hero ranking' }); S.prop(q('lastwall')[0] + 6, q('lastwall')[1] - 1, 'sc_crane');
    for (let x = 66; x <= 146; x += 8) if (Math.abs(x - 106) > 4 && S.get(x, 153) === K.GROUND && S.free(x, 153)) S.prop(x, 153, 'sc_lamp');
    scatter(S, 0.035, (x, y, r) => ({ park: r < 0.5 ? 'sc_tree' : r < 0.8 ? 'sc_bench' : 'sc_lamp', meadow: r < 0.6 ? 'sc_tree' : 'sc_lamp', city: r < 0.4 ? 'sc_dumpster' : r < 0.7 ? 'sc_crates' : 'sc_lamp', coast: r < 0.5 ? 'sc_container' : 'sc_lamp' })[m.lookAt(x, y)]);
    woods(S, look => ({ park: ['map_outskirts_a', 'map_outskirts_e'], meadow: ['map_outskirts_a', 'map_outskirts_a'], city: ['map_outskirts_e', 'o_boulder'], coast: ['map_outskirts_e', 'o_boulder'] })[look]);
    S.each((x, y) => { if (S.get(x, y) === K.VOID) S.set(x, y, K.WATER); }); // Gale City stands on a bay: what was nothing is water
    return done(S, w, [[72, 92], [140, 80], [136, 140], [70, 152], [22, 62], [186, 56], [48, 142]]);
  }

  /** Chests near the named spots, then heights, people and names. */
  function done(S, w, chests) {
    chests.forEach(([x, y], n) => { for (let r = 0; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && S.open(x + a, y + b) && S.free(x + a, y + b) && !S.lane[S.i(x + a, y + b)] && N4.filter(([i, j]) => S.open(x + a + i, y + b + j)).length > 2) { chest(S, w, x + a, y + b, n); return; } });
    heights(S); finish(S, w); return S.m;
  }
  const BUILD = { anchors: buildEle, magik: buildMagik, supercity: buildSuperCity, sinners: buildSinners, rifters: buildRifters };

  // ------------------------------------------------------------------ caves
  function buildCave(T, w, cave) {
    const S = sheet(T, idOf(w, 'cave', cave.key), ...cave.size, { name: cave.name, biome: cave.look, outdoor: false }), { K, m } = S, [W, H] = cave.size, entry = caveEntry(cave), rnd = n => S.speck(cave.seed, n, 3), floor = cave.shape === 'halls' ? K.PLAZA : K.GROUND, pave = cave.techno ? PAVE.metal : cave.shape === 'halls' ? PAVE.slab : 0;
    S.each((x, y) => { S.look(x, y, cave.look); S.set(x, y, cave.shape === 'shards' ? K.VOID : K.CLIFF); }); m.square = cave.shape === 'halls'; m.techno = !!cave.techno; m.hangs = cave.shape === 'shards';
    const heart = heartOf(cave), carve = (x, y) => { if (x > 1 && y > 1 && x < W - 2 && y < H - 2) { S.set(x, y, floor); m.pave[S.i(x, y)] = pave; } };
    if (cave.shape === 'halls') { // rooms on a loose grid, each joined to the next, with a few loops
      const cols = 4, rows = 4, cw = Math.floor((W - 6) / cols), ch = Math.floor((H - 8) / rows), room = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const n = r * cols + c, rw = 4 + Math.floor(rnd(n) * (cw / 2 - 4)), rh = 3 + Math.floor(rnd(n + 30) * (ch / 2 - 3)); room.push([3 + c * cw + (cw >> 1), 4 + r * ch + (ch >> 1), rw, rh]); }
      for (const [x, y, rw, rh] of room) for (let b = -rh; b <= rh; b++) for (let a = -rw; a <= rw; a++) carve(x + a, y + b);
      const hall = (a, b) => { const [x0, y0] = a, [x1, y1] = b; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (const d of [-1, 0, 1]) carve(x, y0 + d); for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (const d of [-1, 0, 1]) carve(x1 + d, y); };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const n = r * cols + c; if (c && (rnd(n + 60) < 0.72 || r === rows - 1)) hall(room[n - 1], room[n]); if (r && (rnd(n + 90) < 0.72 || c === (r % 2 ? 0 : cols - 1))) hall(room[n - cols], room[n]); }
      hall([entry.x, entry.y], room[(rows - 1) * cols + 2]); hall(heart, room[1]); for (let b = -4; b <= 4; b++) for (let a = -7; a <= 7; a++) carve(heart[0] + a, heart[1] + b); for (let b = -2; b <= 3; b++) for (let a = -3; a <= 3; a++) carve(entry.x + a, entry.y + b);
      room.forEach(([x, y, rw, rh], n) => { for (let a = -rw + 1; a < rw; a += 2) if (rnd(n * 40 + a + 200) < 0.7 && S.free(x + a, y - rh) && S.get(x + a, y - rh - 1) === K.CLIFF) S.prop(x + a, y - rh, cave.line); for (const [a, b] of [[-rw, rh], [rw, rh]]) if (rnd(n * 9 + a) < 0.6 && S.free(x + a, y + b)) S.prop(x + a, y + b, cave.props[n % cave.props.length]); });
    } else if (cave.shape === 'shards') { // pieces of floor in nothing, tied together with light
      const spots = [[entry.x, entry.y, 6, 4]]; for (let k = 0; k < 15; k++) spots.push([8 + Math.floor(rnd(k) * (W - 16)), 9 + Math.floor((k + rnd(k + 40)) / 15 * (H - 20)), 3.4 + rnd(k + 80) * 3.4, 2.8 + rnd(k + 120) * 2.4]); spots.push([...heart, 8, 5.4]);
      for (const [x, y, rx, ry] of spots) S.disk(x, y, rx, ry, carve); const order = spots.slice().sort((a, b) => b[1] - a[1]); for (let n = 1; n < order.length; n++) { road(S, order[n - 1], order[n], { wide: 1, bend: 0, kind: K.GROUND, pave: PAVE.light }); if (n > 3 && n % 4 === 0) road(S, order[n - 3], order[n], { wide: 1, bend: 0, kind: K.GROUND, pave: PAVE.light }); }
    } else { // a cavern: noise worn smooth, then joined up
      let g = new Uint8Array(W * H); S.each((x, y, i) => { g[i] = x < 3 || y < 3 || x > W - 4 || y > H - 4 || S.speck(x + cave.seed * 7, y, 9) < 0.45 ? 1 : 0; });
      for (let n = 0; n < 5; n++) { const next = g.slice(); S.each((x, y, i) => { if (x < 2 || y < 2 || x > W - 3 || y > H - 3) return; let c = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) c += g[S.i(x + a, y + b)]; next[i] = c >= 5 ? 1 : 0; }); g = next; }
      S.each((x, y, i) => { if (!g[i]) carve(x, y); }); S.disk(...heart, 9, 6, carve); S.disk(entry.x, entry.y, 6, 4, carve); road(S, [entry.x, entry.y], [W * (0.25 + rnd(1) * 0.1), H * 0.55], { wide: 1.6, seed: 5, kind: K.GROUND }); road(S, [W * 0.3, H * 0.55], heart, { wide: 1.6, seed: 6, kind: K.GROUND }); road(S, [entry.x, entry.y], [W * 0.76, H * 0.5], { wide: 1.6, seed: 7, kind: K.GROUND }); road(S, [W * 0.76, H * 0.5], heart, { wide: 1.6, seed: 8, kind: K.GROUND });
      if (cave.water) { const wet = S.GEO.noise(cave.seed, 8); S.each((x, y, i) => { if (m.tiles[i] === K.GROUND && !S.lane[i] && Math.hypot(x - heart[0], y - heart[1]) > 8 && Math.hypot(x - entry.x, y - entry.y) > 6 && wet(x, y) < cave.water + 0.08) S.set(x, y, K.WATER); }); }
    }
    Object.assign(m, { region: 0, journeyTitle: w.land || w.name, spawn: { x: entry.x, y: entry.y }, hourAir: cave.air, music: w.caveMusic, journeyLegend: w.legend, biomeAt: () => cave.look, areaAt: () => cave.name, backdrop: cave.backdrop || (cave.shape === 'shards' ? 'shards' : null), five: { world: w.key, kind: 'cave', at: {}, ...(cave.run && { run: cave.run }) } });
    tidy(S, cave.shape === 'shards' ? K.VOID : K.CLIFF); S.take(entry.x, entry.y, 2); S.prop(...heart, cave.heart, { act: 'five', part: cave.board ? 'board' : `look:cave:${cave.key}`, name: cave.heartName || cave.name }); S.take(...heart, 3);
    // the way out: a lit gap in the south wall, or a rift where there is no wall
    const out = [entry.x, entry.y + 2]; if (!S.open(...out)) carve(...out); S.prop(...out, 'fw_exit', { block: false, name: 'Way out' }); m.warps[T.key(...out)] = wayBack(T, w, cave); m.routes.push({ x: out[0], y: out[1], name: 'Way out' }); m.mapSites.push({ x: out[0], y: out[1], name: 'Way out', icon: 'lm_gate', kind: 'tower' });
    if (cave.shape !== 'halls') S.each((x, y) => { if (!S.free(x, y) || m.tiles[S.i(x, y)] !== K.GROUND || S.lane[S.i(x, y)] || S.speck(x, y, 41) > 0.07) return; if ([-1, 0, 1].some(b => [-1, 0, 1].some(a => !S.open(x + a, y + b) && S.get(x + a, y + b) !== K.CLIFF)) && cave.shape === 'shards') return; S.prop(x, y, cave.props[Math.floor(S.speck(x, y, 42) * cave.props.length)], { size: 0.85 + S.speck(x, y, 43) * 0.35 }); });
    // chests in the far corners
    const seen = sealed(S), far = []; S.each((x, y, i) => { if (seen[i] && S.free(x, y) && !S.lane[i] && N4.filter(([a, b]) => S.open(x + a, y + b) && S.free(x + a, y + b)).length > 1) far.push([x, y]); });
    const taken = [[entry.x, entry.y], heart], apart = () => far.reduce((a, b) => { const s = p => Math.min(...taken.map(t => Math.hypot(t[0] - p[0], t[1] - p[1]))); return s(b) > s(a) ? b : a; });
    if (cave.run) { // a Badlands outing: no chests and no ward. Whoever is to be fought stands far apart, the last of them by the lode.
      const B = w.level.badlands, rel = [heart[0] + 3, heart[1] + 2];
      cave.fights.forEach((f, i) => { const at = f.last || !far.length ? [heart[0], heart[1] + 2] : apart(); taken.push(at); m.five.at[`run:${i}`] = at;
        m.npcs.push({ id: uid(w, 'run', i), name: f.lead[1], key: f.lead[0], x: at[0], y: at[1], home: { x: at[0], y: at[1] }, dir: 'down', wander: 0, act: 'five', part: `run:${i}`, run: i, lines: [], brief: true }); });
      S.prop(...rel, B.lode.prop, { act: 'five', part: 'run:lode', name: B.lode.name, uid: uid(w, 'run', cave.run, 'lode') }); m.five.at['run:lode'] = rel;
    } else { for (let n = 0; n < 3 && far.length; n++) { const best = apart(); chest(S, w, ...best, `${cave.key}:${n}`); taken.push(best); } if (!cave.open) dungeon(S, w, cave, entry, heart); }
    heights(S, 3); people(m, w, cave.key, (at, dx, dy) => at === cave.key && [entry.x + dx, entry.y - dy], S); return m;
  }
  const doorOf = (T, w, cave) => { build(idOf(w), T); return cave.door; };
  /** Where a cave's way out leads: its door on the map; from open country, its gate; from a Badlands outing, the board that gave it out. */
  function wayBack(T, w, cave) {
    if (cave.run) { const b = boardOf(w), h = heartOf(b); return { to: idOf(w, 'cave', b.key), x: h[0], y: h[1] + 2, dir: 'down' }; }
    if (cave.open) { const [x, y] = build(idOf(w), T).five.at[`out:${cave.key}`]; return { to: idOf(w), x, y, dir: 'up' }; }
    const d = cave.door || doorOf(T, w, cave); return { to: idOf(w), x: d.x, y: d.y + 1, dir: 'down' };
  }

  // ------------------------------------------------------------------ rooms
  const SAME = { noodles2: 'noodles', flat2: 'flat', clinic2: 'clinic' }, drawing = (w, key) => w.rooms[SAME[key] || key];
  const find = (rows, c) => { for (let y = 0; y < rows.length; y++) { const x = rows[y].indexOf(c); if (x >= 0) return { x, y }; } return null; };
  /** Where you stand after coming in: by the door, or beside the lift. */
  function landing(w, room) { const rows = drawing(w, room), d = find(rows, 'D'); if (d) return { x: d.x, y: d.y - 1, dir: 'up' }; const l = find(rows, 'L'); return { x: l.x - 1, y: l.y, dir: 'left' }; }
  function buildRoom(T, w, key) {
    const rows = drawing(w, key); if (!rows) return null; const { K, makeMap } = T, m = makeMap(idOf(w, 'in', key), rows[0].length, rows.length, { kind: 'interior', biome: w.biome, outdoor: false, theme: 'timber' }), outside = build(idOf(w), T), here = outside.buildings.find(b => outside.warps[T.key(b.door.x, b.door.y)]?.to === m.id);
    m.name = here?.name || w.lifts?.lobby.find(l => l[0] === key)?.[1].replace(/^.*· /, '') || w.name; Object.assign(m, { region: 0, journeyTitle: w.land || w.name, floorStyle: w.roomLook.floor, wallStyle: w.roomLook.wall, trim: w.roomLook.trim, roomAir: w.roomLook.air, biomeAt: () => w.biome, areaAt: () => m.name, routes: [], music: w.music, five: { world: w.key, kind: 'in', at: {} } });
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      m.tiles[T.idx(m, x, y)] = c === '#' ? K.WALL : K.FLOOR; m.variant[T.idx(m, x, y)] = (x * 7 + y * 13) % 4; const prop = w.room[c];
      if (c === 'D') m.warps[T.key(x, y)] = { to: outside.id, x: here.door.x, y: here.door.y + 1, dir: 'down' };
      else if (c === 'L') m.objs.push({ x, y, key: 'sc_lift', scale: 1, size: 1, solid: true, many: true, block: true, act: 'five', part: `lift:${key}`, name: 'Lift' });
      else if (prop === 'fw_chest') m.objs.push({ x, y, key: prop, scale: 1, size: 1, solid: true, many: true, block: true, act: 'chest', uid: uid(w, 'chest', key), name: 'Chest' });
      else if (prop) m.objs.push({ x, y, key: prop, scale: 1, size: 1, solid: true, many: true, block: !/_(rug|mat)$/.test(prop) });
    }));
    const st = w.level.steps.find(s => s.on === `in:${key}`); if (st) { m.objs.push({ x: st.d[0], y: st.d[1], key: st.prop, scale: 1, size: 1, solid: true, many: true, block: true, act: 'five', part: `step:${st.k}`, name: st.title }); m.five.at[`step:${st.k}`] = st.d; }
    Object.assign(m.spawn, landing(w, key)); const k = find(rows, 'K'), at = { academy: 'academy_in', arcade: 'arcade_in' }[key] || key; if (k) people(m, w, at, (on, dx) => on === at && dx === null && [k.x, k.y]); if (here) m.routes.push({ x: find(rows, 'D').x, y: find(rows, 'D').y, name: `Back to ${w.name}` });
    return m;
  }

  // ------------------------------------------------------------------ for the game
  const kept = new Map();
  function build(id, T) {
    if (kept.has(id)) return kept.get(id); const p = parse(id); if (!p) return null; const { world: w, kind, key } = p, cave = kind === 'cave' && caveOf(w, key);
    const m = !kind ? BUILD[w.key](T, w) : cave ? buildCave(T, w, cave) : kind === 'in' ? buildRoom(T, w, key) : null; if (!m) return m;
    if (cave?.run) for (const old of [...kept.keys()].filter(k => kept.get(k).five?.run).slice(0, -3)) kept.delete(old); // outings come and go: only the last few are kept
    kept.set(id, m); return m;
  }
  /** Every map id of a world, its own first. */
  const idsOf = w => [idOf(w), ...[...w.caves, ...(w.outer || [])].map(c => idOf(w, 'cave', c.key)), ...[...new Set([...(w.houses || []).map(h => h[7]), ...(w.shops || []).map(s => s[4]), ...(w.key === 'supercity' ? ['academy', 'arcade', 'lobby', 'office', 'penthouse'] : [])])].filter(Boolean).map(r => idOf(w, 'in', r))];
  const arrival = key => { const w = byKey.get(key); return { to: idOf(w), x: w.spawn[0], y: w.spawn[1], dir: 'up' }; };
  const foundKey = (w, p) => uid(w, 'found', p.key), found = (state, w) => w.places.filter(p => state.ws.keys[foundKey(w, p)]);
  /** Walking into a place for the first time writes it down. Returns that place. */
  function step(state, mapId, x, y) { const p = parse(mapId); if (!p || p.kind) return null; const at = p.world.places.find(q => q.at && Math.hypot(q.at[0] - x, q.at[1] - y) <= q.r + 1); if (!at || state.ws.keys[foundKey(p.world, at)]) return null; state.ws.keys[foundKey(p.world, at)] = 1; return at; }
  // ------------------------------------------------------------------ the trail: rules
  const did = (state, w, key) => !!state.ws.keys[uid(w, 'did', key)];
  /** How far along a world's trail the player is: { n done, of, step: the next one or null }. */
  function trail(state, w) { const steps = w.level.steps, n = steps.findIndex(s => !did(state, w, s.k)); return { n: n < 0 ? steps.length : n, of: steps.length, step: steps[n] || null }; }
  const progress = (state, key) => { const t = trail(state, byKey.get(key)); return { done: t.n, of: t.of }; };
  /** A world's countdown (`clock` of its level), which runs from one step of the trail to another: { day, days, left, late, due }, or null when none runs.
   *  It counts tiles walked in that world; `late` is how many times judgment has already come, each of which bought one more day. */
  function clock(state, w) {
    const C = w.level.clock; if (!C || !did(state, w, C.from) || did(state, w, C.until)) return null;
    const late = state.ws.keys[uid(w, 'clock', 'late')] || 0, day = 1 + Math.floor((state.ws.keys[uid(w, 'clock', 'tiles')] || 0) / C.tiles), days = C.days + late;
    return { day, days, left: days - day, late, due: day > days };
  }
  /** `n` tiles walked on a map of a world. Null if nothing came of it, else the clock with `turned` (a new day) or `judgment` (the last day is over). */
  function tick(state, mapId, n = 1) {
    const w = parse(mapId)?.world, before = w && clock(state, w); if (!before || !n) return null;
    const key = uid(w, 'clock', 'tiles'); state.ws.keys[key] = (state.ws.keys[key] || 0) + n; const now = clock(state, w);
    if (now.due) { state.ws.keys[uid(w, 'clock', 'late')] = now.late + 1; return { ...clock(state, w), judgment: true }; }
    return now.day > before.day ? { ...now, turned: true } : null;
  }
  /** A night's rest costs a day where a clock runs. */
  const rest = (state, mapId) => tick(state, mapId, parse(mapId)?.world.level.clock?.tiles || 0);
  /** Has this gate opened, or this find been taken? Undefined for anything that isn't one of them. */
  function gone(state, id) {
    const part = String(id).split(':'); if (part[0] + ':' === PREFIX && part[2] === 'run' && part[4] === 'lode') return runAt(state, byKey.get(part[1]), 'seed') !== +part[3]; // the lode of an outing that is over
    if (part[0] + ':' !== PREFIX || (part[2] !== 'gate' && part[2] !== 'relic')) return undefined;
    const w = byKey.get(part[1]); return did(state, w, part[2] === 'gate' ? part.slice(3, -1).join(':') : part[3]);
  }
  /** A step of the trail as it stands: 'done', 'early' (an earlier one is still open) or 'next'. Null for anything else. */
  function status(state, mapId, part) {
    const w = parse(mapId).world, [kind, key] = part.split(':'), n = w.level.steps.findIndex(q => q.k === key); if (kind !== 'step' || n < 0) return null;
    return did(state, w, key) ? 'done' : w.level.steps.slice(0, n).some(q => !did(state, w, q.k)) ? 'early' : 'next';
  }
  // ------------------------------------------------------------------ Badlands outings: rules. All of it is off the trail (optional).
  // In the save: five:<world>:run:n (outings given out), :seed (the one that is out, or 0), :won (its fights won, one bit each), :lode (the seed of a lode being carried), :done (lodes paid for).
  const runAt = (state, w, k) => state.ws.keys[uid(w, 'run', k)] || 0, runSet = (state, w, k, v) => { state.ws.keys[uid(w, 'run', k)] = v; };
  const seedOf = (w, n) => 1 + Math.floor(root.AVWorldGeography.speck(n, w.level.badlands.seed, 5) * 899999);
  const lodeGold = (w, o) => w.level.badlands.gold.lode + w.level.badlands.gold.each * o.fights.length;
  /** How things stand at a world's board: the outing that is out (`open`) or the next one on offer, a lode being carried (`carry`), and how many were brought back.
   *  { open, carry, seed, key, map, name, fights, left, gold, done }. Null where a world gives none out. */
  function outings(state, w) {
    if (!w?.level.badlands || !boardOf(w)) return null; const out = runAt(state, w, 'seed'), seed = out || seedOf(w, runAt(state, w, 'n') + 1), o = outing(w, seed), won = out ? runAt(state, w, 'won') : 0;
    return { open: !!out, carry: !!runAt(state, w, 'lode'), seed, key: o.key, map: idOf(w, 'cave', o.key), name: o.name, fights: o.fights.length, left: o.fights.filter((_, i) => !(won >> i & 1)).length, gold: lodeGold(w, o), done: runAt(state, w, 'done') };
  }
  /** Go out: the outing on offer becomes the one that is out (or the one that is out is gone back to). Returns where to set the player down. */
  function outingStart(state, w) {
    const q = outings(state, w); if (!q.open) { runSet(state, w, 'n', runAt(state, w, 'n') + 1); runSet(state, w, 'seed', q.seed); runSet(state, w, 'won', 0); }
    return { to: q.map, ...caveEntry(outing(w, q.seed)) };
  }
  /** Give up the outing that is out. The next one on offer is a new one. */
  function outingDrop(state, w) { runSet(state, w, 'seed', 0); runSet(state, w, 'won', 0); }
  /** A carried lode is weighed at the board: { lines, opened, gold, gems, gifts: [[item, count]] }, or null when none is carried. */
  function outingPay(state, w) {
    const B = w.level.badlands, seed = runAt(state, w, 'lode'); if (!seed) return null; const o = outing(w, seed), done = runAt(state, w, 'done') + 1; runSet(state, w, 'lode', 0); runSet(state, w, 'done', done);
    return { lines: B.board.paid, opened: true, gold: lodeGold(w, o), gems: done % B.gemEvery ? 0 : B.gems, gifts: [o.item] };
  }
  const runOf = mapId => { const p = parse(mapId), o = p?.kind === 'cave' && RUN.test(p.key) && caveOf(p.world, p.key); return o ? { w: p.world, o } : null; };
  /** Is fight `i` of this outing over? Also true of every fight of an outing that is no longer the one out. */
  function outingBeaten(state, mapId, i) { const r = runOf(mapId); return !r || runAt(state, r.w, 'seed') !== r.o.run || !!(runAt(state, r.w, 'won') >> i & 1); }
  /** The scene of one fight of an outing (`part` 'run:<i>'), in the format of js/five_scenes.js, made from the tables. Null for anything else. */
  function outingScene(mapId, part) {
    const r = runOf(mapId), [kind, i] = String(part).split(':'), f = r && kind === 'run' && r.o.fights[i]; if (!f) return null;
    const B = r.w.level.badlands, cast = { lead: [f.lead[0], f.lead[1]] }, fill = s => s.replace('{lead}', f.lead[1]); f.pack.forEach((p, k) => { cast['p' + k] = [p[0], p[1]]; });
    return { rise: B.rise[f.last ? 1 : 0], boss: f.last, cast, steps: [...(f.last ? B.lord : B.meet).map(l => ['note', fill(l)]), ['enter', ...Object.keys(cast)],
      ['fight', [['lead', f.lead[2], f.lead[3]], ...f.pack.map((p, k) => ['p' + k, p[2], p[3]])], (f.last ? B.wonLast : B.won).map(l => ['note', l])]] };
  }
  /** A won fight of an outing (`what` is its number), or the lode ('lode'): it can be taken when every fight is won, and is then carried back to the board. */
  function runUse(state, w, mapKey, what) {
    const B = w.level.badlands, o = caveOf(w, mapKey), live = !!o?.run && runAt(state, w, 'seed') === o.run, won = runAt(state, w, 'won');
    if (what === 'lode') { if (!live) return { lines: B.lode.gone }; if (o.fights.some((_, i) => !(won >> i & 1))) return { lines: B.lode.guarded };
      runSet(state, w, 'lode', o.run); runSet(state, w, 'seed', 0); runSet(state, w, 'won', 0); return { lines: B.lode.taken, opened: true }; }
    const i = +what; if (!live || !o.fights[i] || won >> i & 1) return { lines: [] }; runSet(state, w, 'won', won | 1 << i); return { lines: [], opened: true, gold: B.gold.fight };
  }
  /** An outing that is out, or a lode on the way back, as a goal: optional, and never the main story. */
  function runGoal(state, w) {
    const q = outings(state, w); if (!q || (!q.open && !q.carry)) return null; const G = w.level.badlands.goal, b = boardOf(w), h = heartOf(b), gate = w.dark?.gate, fill = s => s.replace('{name}', q.name.replace(/^.* · /, '')).replace('{left}', q.left);
    const home = [{ map: idOf(w, 'cave', b.key), x: h[0], y: h[1] + 1, label: G.scale }, ...(gate ? [{ map: idOf(w), x: gate[0], y: gate[1], label: G.gate }] : [])], base = { id: `five:${w.key}:badlands`, kind: 'side', optional: true, name: G.name, where: w.name };
    if (q.carry) return { ...base, ready: true, step: G.carry, targets: home };
    const at = root.AVWorld.getMap(q.map).five.at, won = runAt(state, w, 'won'), next = outing(w, q.seed).fights.findIndex((_, i) => !(won >> i & 1)), spot = at[next < 0 ? 'run:lode' : `run:${next}`];
    return { ...base, ready: false, step: fill(next < 0 ? G.lode : G.fight), targets: [{ map: q.map, x: spot[0], y: spot[1], label: next < 0 ? w.level.badlands.lode.name : outing(w, q.seed).fights[next].lead[1] }, ...home] };
  }
  /** The name of the place a step belongs to: its cave, its room or its village. */
  function where(mapId, part) { const { world: w, kind } = parse(mapId), s = w.level.steps.find(q => q.k === part.split(':')[1]); return kind ? root.AVWorld.getMap(mapId).name : place(w, s?.on)?.name || w.name; }
  /** The player uses a step, a lever or a gate (`part` of the object). Marks it in the save and returns what to show:
   *  { lines, opened: true if something on the map changed, gold, gems, last: the trail's end }. */
  function use(state, mapId, part) {
    const w = parse(mapId).world, L = w.level, [kind, ...rest] = part.split(':'), key = rest.join(':'), set = k => { state.ws.keys[uid(w, 'did', k)] = 1; };
    if (kind === 'gate') { const s = L.steps.find(q => q.k === key); return { lines: s ? [...L.shut, `First: ${s.name.charAt(0).toLowerCase()}${s.name.slice(1)}.`] : [...L.ward, `There will be a ${L.lever.name.toLowerCase()} somewhere in here.`] }; }
    if (kind === 'run') return runUse(state, w, parse(mapId).key, key);
    if (kind === 'clock') return { lines: [], opened: true, gold: L.clock.gold }; // judgment was beaten: what its Shafir was worth
    if (kind === 'foe') { const f = foeRow(w, key); if (!f || did(state, w, part)) return { lines: f?.again || [] }; set(part); return { lines: [], opened: true, gold: f.gold || 0 }; } // a fight off the trail, won: paid once
    if (kind === 'lever') { if (did(state, w, part)) return { lines: L.lever.again }; set(part); return { lines: L.lever.say, opened: true }; }
    const n = L.steps.findIndex(q => q.k === key), s = L.steps[n], at = status(state, mapId, part); if (at === 'done') return { lines: L.again };
    if (at === 'early') return { lines: L.early };
    set(key); const last = n === L.steps.length - 1; return { lines: s.say, opened: true, gold: L.gold, gems: last ? L.gems : 0, last, world: w.name, trail: L.trail };
  }
  /** Somebody to fight off the trail (`foes` of a level, by `k`), and how things stand with them: 'done' (beaten), 'wait' (their step of the trail is not done, or whoever
   *  they are after is not walking with you: `walking` is the recruit ids in the party) or 'ready'. Null if there is nobody by that key. */
  const foeRow = (w, k) => Object.values(w.level.foes || {}).find(f => f.k === k) || null;
  function foe(state, w, k, walking = []) { const f = foeRow(w, k); if (!f) return null; return { ...f, status: did(state, w, 'foe:' + k) ? 'done' : (f.after && !did(state, w, f.after)) || (f.needs && !walking.includes(f.needs)) ? 'wait' : 'ready' }; }
  /** One of a world's kinds (Super City's ten kinds of hero or villain), and the line that introduces somebody by it. Null where the world has none. */
  const kind = (w, key) => (w?.kinds || []).find(q => q.key === key) || null;
  const kindLine = (w, name, key) => { const q = kind(w, key); return q && w.kindLine ? w.kindLine.replace('{name}', name).replace('{kind}', q.name).replace('{text}', q.text) : null; };
  /** Where a step is to be found: the lever first, if the ward round it still stands. */
  function seek(state, w, s) {
    const [kind, key] = s.on.includes(':') ? s.on.split(':') : ['', ''], map = idOf(w, kind, key), at = root.AVWorld.getMap(map).five.at, lever = kind === 'cave' && !did(state, w, `lever:${key}`) && at[`lever:${key}`];
    const out = lever ? { map, at: lever, label: w.level.lever.name, text: `Find the ${w.level.lever.name.toLowerCase()} in ${root.AVWorld.getMap(map).name}` } : { map, at: at[`step:${s.k}`], label: s.title, text: s.name };
    if (!kind) return out; const outside = root.AVWorld.getMap(idOf(w)), way = Object.entries(outside.warps).find(([, v]) => v.to === map) || Object.entries(outside.warps).find(([, v]) => v.to === idOf(w, 'in', 'lobby'));
    out.door = kind === 'cave' ? outside.five.at[`cave:${key}`] : way[0].split(',').map(Number); out.doorName = kind === 'cave' ? root.AVWorld.getMap(map).name : outside.buildings.find(b => `${b.door.x},${b.door.y}` === way[0])?.name || 'Door'; return out;
  }
  /** What to do next in the world the player stands in (js/journal.js): the next step of the trail, then the places not seen yet. */
  function goals(state, here) {
    const p = parse(here?.map); if (!p) return []; const w = p.world, t = trail(state, w), out = [];
    if (t.step) { const q = seek(state, w, t.step); out.push({ id: `five:${w.key}`, kind: 'side', name: `Trail of ${w.level.trail}`, where: w.name, ready: false, step: `${t.n + 1} of ${t.of} · ${q.text}`,
      targets: [{ map: q.map, x: q.at[0], y: q.at[1], label: q.label }, ...(q.door ? [{ map: idOf(w), x: q.door[0], y: q.door[1], label: q.doorName }] : [])] }); }
    const run = runGoal(state, w); if (run) out.push(run);
    const left = w.places.filter(q => q.at && !state.ws.keys[foundKey(w, q)]); if (!left.length) return out;
    const near = p.kind ? left[0] : left.reduce((a, b) => Math.hypot(b.at[0] - here.x, b.at[1] - here.y) < Math.hypot(a.at[0] - here.x, a.at[1] - here.y) ? b : a);
    out.push({ id: `five:${w.key}:places`, kind: 'side', name: `Explore ${w.name}`, where: w.name, ready: false, step: `${found(state, w).length} of ${w.places.length} places found · ${near.name}`, targets: [{ map: idOf(w), x: near.at[0], y: near.at[1], label: near.name }] });
    return out;
  }
  const goal = (state, here) => goals(state, here)[0] || null;
  /** Where the metro goes from this stop: the stops the player has stood at. Using a stop adds it. [{ label, to }] */
  function metro(id, key, state) { const w = parse(id).world, known = k => state.ws.keys[uid(w, 'stop', k)]; state.ws.keys[uid(w, 'stop', key)] = 1; return (w.metro || []).filter(s => s[0] !== key && known(s[0])).map(([, name, x, y]) => ({ label: name, to: { to: id, x, y: y + 1, dir: 'down' } })); }
  /** The floors this lift goes to. One that needs a step of the trail isn't listed until then. */
  const lift = (id, key, state) => { const w = parse(id).world; return (w.lifts[key] || []).filter(([, , needs]) => !needs || did(state, w, needs)).map(([room, label]) => ({ label, to: { to: idOf(w, 'in', room), ...landing(w, room), ...(find(drawing(w, room), 'L') && { x: find(drawing(w, room), 'L').x - 1, y: find(drawing(w, room), 'L').y }) } })); };
  const LOOKS = {
    chronolock: ['The Aeternum Chronolock. White stone, four gold faces, and hands made of something that glows.', 'It keeps the whole city on one time. Up there, behind the faces, is where Londra is decided.'], spire: ['The Chronos Spire. The stair goes round the outside, and the top is in the cloud.', 'First-years are sent out from here for two weeks. They don’t all come back the same.'], eye: ['A stone eye as big as a cart. It’s shut.', 'It was here before the trees went black.'], fox: ['A fox with more tails than you can count from here. Somebody has left prayer beads on its paws.', 'Mihu, the Great Fox Spirit. The stone is cracked where a curse went in.'],
    hero: ['GENERATION ONE. “They held the line in 2130.”', 'There are a great many names. They all end on the same day.'], ring: ['Four ropes, one spotlight. The walls are scarred from fights that got out of the ring.'], stage: ['The lights are on and nobody’s playing. A holo-ad fills the gap: Paragon, smiling, forty feet tall.'], board: ['THE SOVEREIGN ACCORD. Paragon. Warbrand. Psyphon. Seraphim.', 'Under it, a ticker: 11,204 calls for a hero today. 4 answered.'],
    clock: ['The Day Wheel. One hand and ten marks. The sun never sets here, so this is what they have for days.', 'Every brand in Celesto keeps time by it.'], spire: ['Gloria. It goes up until you can’t see it, and the top is shaped like a hammer.', 'The light up there is very bright. It isn’t warm.'], tenets: ['“All Tenets are equal, and the breaking of one is the breaking of all.”', '“The penalty for sin is death, for death restores balance where law has failed.”', '“You are given ten days to atone, no more, no less.”', 'The numbers run down the side of the stone: 16, 17, 19, 20, 22.'],
    throne: ['A seat between the ribs, worn smooth. The demons took turns.'], moon: ['Raw Shafir as big as a house, on a chain. It’s cold, and it pulls.', 'The Tenets call it chaos. From here it looks more like something asleep.'], god: ['A face the size of a house, half in the sand. Fresh flowers in the crook of its nose.'],
    pastadog: ['VAN LILO’S, in pink and orange. A cartoon pasta dog twirls spaghetti like a lasso.', 'Half the letters flicker. Nobody has ever fixed it, and nobody wants it fixed.'], truck: ['A moving truck with the back open. Steel crates, stacked and strapped.', 'Each one says RIFT EXTRACTION UNIT.'], defenders: ['THE DEFENDERS. A hero for every colour.', 'Somebody has scratched one word into the base: “where?”'], ranking: ['THE HERO RANKING. Two hundred names, and the top five are in gold.', 'A name has just dropped out of the five. The crowd under the screen is arguing about whose fault it was.'],
  };
  /** What a thing says when it is looked at. */
  const look = (id, part) => { const [, a, key] = part.split(':'), w = parse(id).world; if (a !== 'cave') return w.looks?.[a] || LOOKS[a]; return [caveOf(w, key).note]; }; // a world's own `looks` (data) come first

  root.AVFiveWorlds = { worlds, PAVE, PREFIX, BASTION, parse, idOf, idsOf, build, cave: caveOf, outing, outings, outingStart, outingDrop, outingPay, outingBeaten, outingScene, arrival, step, found, goal, goals, metro, lift, look, trail, progress, gone, use, did, status, where, clock, tick, rest, foe, kind, kindLine };
  if (typeof module !== 'undefined') module.exports = root.AVFiveWorlds;
})(typeof window !== 'undefined' ? window : globalThis);
