#!/usr/bin/env node
/* The five worlds (js/five_worlds.js): every map builds the same way twice, everything on it can be walked to, every door lands on open
 * ground, the arches open when the hero has promised to go, and nothing in them is named after somebody else's work. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const F = AVFiveWorlds, W = AVWorld, B = AVBastion, J = AVJournal, state = (keys = {}) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, roster: [{ level: 3 }], settings: {} });

assert.deepEqual(F.worlds.map(w => [w.key, w.name]), B.worlds.map(w => [w.key, w.name]), 'one world behind every arch');
const print = () => require('node:crypto').createHash('sha256').update(JSON.stringify(F.worlds.flatMap(w => F.idsOf(w)).map(id => { const m = W.getMap(id); return [id, [...m.tiles].join(''), m.objs, m.npcs, m.warps, m.buildings]; }))).digest('hex');
if (process.env.PRINT) { console.log(print()); process.exit(); }
assert.equal(require('node:child_process').execFileSync(process.execPath, [__filename], { env: { ...process.env, PRINT: '1' } }).toString().trim(), print(), 'the same maps every time');

let maps = 0;
for (const w of F.worlds) {
  assert(w.size[0] < 495 && w.size[1] < 550 && w.size[0] * w.size[1] > 30000, w.name + ' is smaller than the main world, and large enough for a long story');
  assert(w.caves.length >= 2 && Object.keys(w.rooms).length >= 6 && w.places.length >= 8, w.name + ' has places, caves and rooms');
  for (const id of F.idsOf(w)) {
    maps++; const m = W.getMap(id), walk = W.reachable(m), near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].some(([a, b]) => walk.has(`${x + a},${y + b}`));
    assert.equal(m.id, id); assert(walk.has(`${m.spawn.x},${m.spawn.y}`), id + ': the player can stand where they arrive');
    for (const [at, to] of Object.entries(m.warps)) {
      const [x, y] = at.split(',').map(Number), there = W.getMap(to.to); assert(near(x, y), `${id}: the way to ${to.to} can be reached`);
      assert(!W.BLOCKING.has(W.get(there, to.x, to.y)) && !there.objs.some(o => o.block && o.x === to.x && o.y === to.y), `${id}: the way to ${to.to} ends on open ground`);
    }
    for (const n of m.npcs) assert(near(n.x, n.y), `${id}: ${n.name} can be talked to`);
    for (const o of m.objs) if (o.act) { assert(near(o.x, o.y), `${id}: ${o.act} ${o.part || ''} at ${o.x},${o.y} can be reached`); if (o.act === 'five' && /^look/.test(o.part)) assert(F.look(id, o.part)?.every(Boolean), `${id}: ${o.part} says something`); if (o.act === 'five' && /^(metro|lift)/.test(o.part)) for (const s of F[o.part.split(':')[0]](id, o.part.split(':')[1])) { const q = W.getMap(s.to.to); assert(!W.BLOCKING.has(W.get(q, s.to.x, s.to.y)) && !q.objs.some(k => k.block && k.x === s.to.x && k.y === s.to.y), `${id}: ${s.label} is open ground`); } }
    if (!m.five.kind) for (const p of w.places) assert(near(...p.at) || [...walk].some(k => { const [x, y] = k.split(',').map(Number); return Math.hypot(x - p.at[0], y - p.at[1]) <= p.r; }), `${p.name} can be walked to`);
    const uids = [...m.objs, ...m.npcs].map(o => o.uid).filter(Boolean); assert.equal(new Set(uids).size, uids.length, id + ': nothing shares a name in the save');
  }
}
assert(maps > 45, maps + ' maps');

// ---- the same map every time, whatever the machine: nothing in the generator is left to chance
const code = fs.readFileSync(path.join(ROOT, 'js/five_worlds.js'), 'utf8'); assert(!/Math\.random|Date\.now|document|localStorage|THREE/.test(code + fs.readFileSync(path.join(ROOT, 'js/five_worlds_data.js'), 'utf8')), 'rules and data only');

// ---- finding places, and the goal
const s = state(), w = F.worlds[2], id = F.idOf(w), start = F.arrival('supercity'); assert.equal(start.to, id);
assert.equal(F.step(s, id, ...w.places[0].at).key, w.places[0].key); assert.equal(F.step(s, id, ...w.places[0].at), null, 'only the first time'); assert.equal(F.found(s, w).length, 1);
const here = { map: id, x: start.x, y: start.y }, goal = J.followed(s, here); assert.equal(goal.id, 'five:supercity'); assert(J.route(goal, here, s).steps > 0 || J.route(goal, here, s));
const inside = { map: F.idOf(w, 'in', 'lobby'), x: 10, y: 8 }; assert(J.route(J.followed(s, inside), inside, s), 'the way out of a room is shown');
for (const p of w.places) F.step(s, id, ...p.at); assert.equal(F.goal(s, here), null, 'all found'); assert.equal(F.goal(s, { map: 'world', x: 1, y: 1 }), null);

// ---- nobody else's names. The rosters of the old universes are the list of names to stay away from.
const taken = new Set(); (function walk(o) { if (typeof o === 'string') taken.add(o.toLowerCase()); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { Object.values(o).forEach(walk); } })([AVVS.cards.map(c => c.n), AVVS.universes, AVVS.titles.map(t => t.n), AVVS.pets.map(p => p.n)]);
assert(taken.size > 100); for (const w of F.worlds) for (const n of [...w.people.map(p => p[3]), ...w.places.map(p => p.name), ...w.caves.map(c => c.name)]) assert(!taken.has(String(n).toLowerCase()), `${w.name}: “${n}” is a name from the old rosters`);
for (const p of F.worlds.flatMap(w => w.people)) assert.notEqual(p[3].toLowerCase(), 'xia', 'she is never anywhere else');
console.log(`ok    five worlds: ${maps} maps, all reachable`);
