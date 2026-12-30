/* Willowmere, and Sunscar, Rimehold, Neon Harbor, Gloamhaven and Starfall Sanctum built to the same rules, in Node: every door can be reached and nothing stands before it, conversations hold together, and quick move lands on open ground. */
const assert = require('assert');
const W = require('./portal_tiles').load(['town_life', 'town_talk', 'village_talk', 'journal', 'site_scenes', 'sister_scenes', 'unbound']);
const { AVTownTalk: T, AVTownLife: TL, AVJournal: J, AVData: D, AVWorldQuests: Q, AVUniverseProgression: P } = globalThis;

// ---- the towns
const key = W.key, BUILT = ['town:0', 'town:1', 'town:2', 'town:3', 'town:4', 'town:5', ...W.VILLAGES.map(v => `village:${v.id}`)]; let doors = 0;
for (const id of BUILT) {
  const m = W.getMap(id), reach = (() => { const seen = new Set([key(m.spawn.x, m.spawn.y)]), q = [m.spawn], shut = new Set(m.objs.filter(o => o.block).map(o => key(o.x, o.y))); for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) shut.add(key(x, y)); for (const p of q) for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const x = p.x + dx, y = p.y + dy, k = key(x, y); if (x < 0 || y < 0 || x >= m.w || y >= m.h || seen.has(k) || shut.has(k) || W.BLOCKING.has(W.get(m, x, y))) continue; seen.add(k); q.push({ x, y }); } return seen; })();
  for (const b of m.buildings) {
    const x = b.door.x, y = b.door.y + 1, step = W.get(m, x, y);
    assert([W.K.ROAD, W.K.PLAZA].includes(step), `${m.name}: a path at the door of ${b.name}: ${step}`);
    assert(reach.has(key(x, y)), `${b.name} can be reached`);
    for (const o of m.objs) assert(!(o.block && Math.abs(o.x - b.door.x) <= 0 && o.y > b.door.y && o.y <= b.door.y + 2), `${o.key} stands before ${b.name}`);
    for (const [ax, ay, bx, by] of m.fences) {
      const dx = b.door.x + 0.5, across = ay === by && ay > b.door.y && ay <= b.door.y + 3 && Math.min(ax, bx) < dx && Math.max(ax, bx) > dx;
      assert(!across, `a fence crosses the way to ${b.name}`);
    }
  }

  { // room to walk: every tile one can stand on is part of an open square of two by two, and the streets are clear
    const open = (x, y) => reach.has(key(x, y)), tight = [];
    for (const k of reach) { const [x, y] = k.split(',').map(Number); if (y < 2) continue; if (![[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([c, d]) => open(x + a + c, y + b + d)))) tight.push(k); }
    assert.deepEqual(tight, [], `nowhere in ${m.name} is one tile wide`);
    for (const o of m.objs) if (o.block && !['t_fountain', 'tp_well', 'tp_hearth', 'none', 'lm_portal'].includes(o.key) && o.y > 1) assert.notEqual(W.get(m, o.x, o.y), W.K.PLAZA, `${o.key} stands in the street of ${m.name} at ${o.x},${o.y}`);
  }
  doors += m.buildings.length;
}
const m = W.getMap('town:0');

// ---- conversations
const hero = level => ({ heroId: 'h', roster: [{ id: 'h', level }] });
const state = (over = {}) => ({ progress: {}, quests: {}, ws: { keys: {} }, ...hero(1), ...over });
const opened = () => state({ ...hero(30), ws: { keys: { [P.PORTAL_SCENE.key]: 1 } } });
const away = () => { const s = opened(); s.ws.keys[Q.seenKey([...Q.byUniverse.keys()][0])] = 1; return s; };
assert.deepEqual([state(), opened(), away()].map(T.rift), ['before', 'open', 'been']);
const speakers = new Set([0, 1, 2, 3, 4, 5].flatMap(ri => [`town:${ri}`, `int:${ri}:house0`, `int:${ri}:house1`]).concat(W.VILLAGES.flatMap(v => [`village:${v.id}`, `int:${v.region}:house0:village:${v.id}`, `int:${v.region}:house1:village:${v.id}`])).flatMap(id => W.getMap(id).npcs.map(n => n.id)));
let lines = 0;
for (const [id, who] of Object.entries(T.people)) {
  assert(speakers.has(id), `${id} lives in a built town`);
  const ids = who.topics.map(t => t.id); assert.equal(new Set(ids).size, ids.length, id);
  for (const k of ['back', 'still', 'bye', 'brief']) assert(who[k], `${id}.${k}`);
  for (const t of who.topics) {
    assert(t.ask.length <= 60 && t.lines.length, `${id}.${t.id}`); lines += t.lines.length;
    for (const l of [...t.lines, t.again || 'x', ...Object.values(t.from || {})]) assert(l.length <= 190, `${id}.${t.id} is ${l.length} long`);
    for (const other of [t.after, ...Object.keys(t.from || {})]) assert(!other || ids.includes(other), `${id}.${t.id} → ${other}`);
  }
  for (const make of [state, opened, away]) { // ask everything there is to ask: always a next thing or a goodbye, and everyone has something on the portal
    const s = make(), first = T.open(id, s, { usual: ['Usual words.', 'More.'] }); let last = first.topic;
    assert.equal(!!last, make !== state, `${id} brings up the portal`);
    for (let i = 0; i < 60; i++) { const c = T.choices(id, s, last); assert(c.length <= 5); if (i < 2) assert(c.length, `${id} has something to talk about`); if (!c.length) break; const next = c[0]; assert(T.ask(id, next.id, s, last).every(Boolean)); last = next.id; }
    const could = who.topics.filter(t => T.fits(t.when, s)); assert(could.every(t => s.ws.keys[T.key(id, t.id)]), `${id}: never offered ${could.filter(t => !s.ws.keys[T.key(id, t.id)]).map(t => t.id)}`);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
}
{ // memory and context
  const s = state(), usual = ['Morning.', 'Carry water.']; assert.deepEqual(T.open('t0n3', s, { usual }).lines, usual);
  assert.equal(T.open('t0n3', s, { usual, atOnce: true }).lines[0], T.people.t0n3.still); assert.equal(T.open('t0n3', s, { usual }).lines[0], T.people.t0n3.back);
  assert.deepEqual(T.open('t0n3', s, { usual: ['News!'] }).lines, ['News!'], 'news about your deeds comes first');
  assert(!T.choices('t0n3', s, null).some(c => c.id === 'lost')); T.ask('t0n3', 'tally', s, null); assert.equal(T.choices('t0n3', s, 'tally')[0].id, 'lost', 'a follow-up comes first');
  assert.match(T.ask('t0n3', 'north', s, 'tally')[0], /page is so full/); assert.match(T.ask('t0n3', 'tally', s, 'north')[0], /same as before/i);
  assert.notEqual(T.leave('t0n3', 0), T.leave('t0n3', 2));
  const o = opened(); assert.equal(T.open('t0n2', o).topic, 'rift'); assert.equal(T.open('t0n2', o).topic, null, 'only once'); assert(T.choices('t0n2', o, 'rift').some(c => c.id === 'riftparcel'));
}
assert.notDeepEqual(TL.examineFor('0:board', state()), TL.examineFor('0:board', opened()));

// ---- the towns on the world map
const world = W.overworld();
for (const [ri, model] of [[0, 'wm_town'], [1, 'ss_town'], [2, 'rh_town'], [3, 'nh_town'], [4, 'gl_town'], [5, 'sf_town']]) {
  const [tx, ty] = world.pois[ri].town, near = world.objs.filter(o => Math.abs(o.x - tx) < 8 && Math.abs(o.y - ty) < 6);
  assert(near.some(o => o.key === model) && !near.some(o => /^lm_(house|castle|pyramid|cave)$|^t_banner$/.test(o.key)), 'built, not icons');
  assert(world.triggers[key(tx, ty)] || world.warps[key(tx, ty)] || world.objs.some(o => o.key === 'town_marker' && o.town === ri));
}

{ // the villages stand by the road as themselves: a gate one can walk up to, and one comes out right before it
  const open = W.reachable(world), taken = new Set();
  for (const v of W.VILLAGES) {
    const [vx, vy] = v.entry, [ax, ay] = v.arrival, m = W.getMap(`village:${v.id}`);
    assert(world.objs.some(o => o.key === `vl_${v.id}` && o.x === vx && o.y === vy && o.title === v.name), v.id); assert(!world.objs.some(o => o.key === 'lm_house' && o.x === vx && o.y === vy), 'built, not an icon');
    assert(world.objs.some(o => o.act === 'village' && o.village === v.id && o.x === vx && o.y === vy)); assert(ax === vx && ay === vy + 1 && open.has(key(ax, ay)), `${v.id}: the gate can be reached`);
    for (const [x, y] of v.points) assert(open.has(key(x, y)), `${v.id}: quest spot ${x},${y}`);
    assert(Object.values(m.warps).some(w => w.to === 'world' && w.x === ax && w.y === ay)); const at = J.route({ id: 'x', targets: [{ map: `village:${v.id}`, x: 11, y: 10 }] }, { map: 'world', x: ax, y: ay }); assert(at, `${v.id} can be routed to`);
    for (const o of m.objs) if (o.act === 'examine') { assert(o.name, o.examine); assert(TL.examine[o.examine]?.length, o.examine); taken.add(o.examine); const near = W.reachable(m); assert([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => near.has(key(o.x + dx, o.y + dy))) || m.objs.some(q => q !== o && q.examine === o.examine), `${o.examine} can be reached`); }
  }
  for (const id of Object.keys(TL.examine)) if (W.VILLAGES.some(v => id.startsWith(`${v.id}:`))) assert(taken.has(id), `${id} is placed`);
}

// ---- quick move
const opt = { closed: () => false }, free = (id, p) => { const q = W.getMap(id); return !W.BLOCKING.has(W.get(q, p.x, p.y)) && !q.objs.some(o => o.block && o.x === p.x && o.y === p.y) && !q.npcs.some(n => n.x === p.x && n.y === p.y) && !q.warps[key(p.x, p.y)]; };
const from = { map: 'world', ...world.pois[0].outside };
const busy = state({ quests: Object.fromEntries(AVWillowmere.entries.map(([id]) => [id, { visited: [], done: false }])) });
let moved = 0; for (const here of [from, { map: 'town:0', ...m.spawn }]) for (const goal of J.goals(busy, here)) { const spot = J.quickSpot(goal, here, busy, opt); if (!spot) continue; moved++; assert(free(spot.map, spot), goal.id); }
assert(moved >= 6, `quick move works (${moved})`);
assert.equal(J.quickSpot(null, from, state(), opt), null);
{ // it goes no further than the player could walk
  const box = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => ({ x: from.x + dx, y: from.y + dy, block: true, key: 'none' })); world.objs.push(...box);
  assert.equal(J.quickSpot({ id: 'x', targets: [{ map: 'world', x: from.x, y: from.y - 40 }] }, from, state(), opt), null); world.objs.splice(-4);
}
console.log(`Built towns test passed: ${doors} doors, ${Object.keys(T.people).length} people with ${lines} lines, ${moved} quick moves`);
