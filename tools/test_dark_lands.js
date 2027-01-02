#!/usr/bin/env node
/* The Dark Lands, the Outlands and the Badlands outings of Sinners (js/five_worlds.js, `dark`, `outer` and `level.badlands` in
 * js/five_worlds_data.js). Owner, 2027-01-02: "Add the dark lands as an area in Sinners where you can either go up the spire or out to
 * the outlands and then from there quest out to rng badlands areas".
 * The Dark Lands are a place on the Sinners map, joined to the road that winds up to the spire and to the gate of the Outlands. The
 * Outlands give out outings: one seed is one area, always the same; every area can be walked from its way in to each fight, the lode and
 * the way out. None of it is the main story, and the trail of Sinners never needs it. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const F = AVFiveWorlds, W = AVWorld, J = AVJournal, B = AVBastion, D = AVData, FS = AVFiveScenes, EN = AVEnding;
const state = (keys = {}) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, shopSeed: 1, roster: [{ id: 'h', level: 3, gear: { pet: null } }], heroId: 'h', recruited: [],
  gear: { titles: [], arms: [], pets: [] }, settings: {}, follow: null, followIn: null });
const w = F.worlds.find(q => q.key === 'sinners'), L = w.level.badlands, main = W.getMap(F.idOf(w)), key = (x, y) => `${x},${y}`;
const near = (walk, x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([a, b]) => walk.has(key(x + a, y + b)));
const fingerprint = m => JSON.stringify([m.w, m.h, [...m.tiles].join(''), m.objs, m.npcs, m.warps, m.five]);

// ---- the Dark Lands: a place of Sinners, past the rim, open from the start
const dark = w.places.find(p => p.key === w.dark.place), lamp = w.places.find(p => p.key === w.dark.road), gloria = w.places.find(p => p.key === 'gloria'), out = w.outer.find(c => c.key === w.dark.out);
assert.equal(dark.name, 'The Dark Lands'); assert.equal(out.name, 'The Outlands');
assert(Math.hypot(dark.at[0] - 100, dark.at[1] - 100) > w.spiral.rim + w.spiral.wide, 'the Dark Lands lie outside the spiral, past the rim');
const walk = W.reachable(main); // gates shut, nothing done: the first visit
assert(walk.has(key(main.spawn.x, main.spawn.y)) && near(walk, ...dark.at) && near(walk, ...lamp.at), 'the Dark Lands can be walked to from the arch before anything is done');
assert(main.areaLabels.some(a => a.name === dark.name) && main.mapSites.some(s => s.name === dark.name), 'it is named on the map');
assert.equal(main.areaAt(...dark.at), dark.name); assert.equal(main.airAt(...dark.at), w.air.dark);
assert(main.npcs.filter(n => Math.hypot(n.x - dark.at[0], n.y - dark.at[1]) < dark.r + 2).length >= 2, 'somebody stands at the fork');
const stone = main.objs.find(o => o.part === 'look:waystone'); assert(stone && near(walk, stone.x, stone.y) && F.look(main.id, stone.part).length === 3 && F.look(main.id, stone.part).join(' ').match(/spire/) && F.look(main.id, stone.part).join(' ').match(/Outlands/), 'a waystone names both ways');
// the way up the spire is the road that was already there: with every gate open, the Dark Lands and the foot of the spire are one walk
const open = W.reachable({ ...main, objs: main.objs.filter(o => !/^gate:/.test(o.part || '')) });
assert(near(open, ...dark.at) && near(open, ...gloria.at) && near(open, 100, 105), 'the road from the Dark Lands winds up to the spire');
assert.equal(w.places.filter(p => /spire/i.test(p.text) && p.key !== dark.key).length, 1, 'there is still one foot of the spire, not a second one');
// the way out: a gate in the Dark Lands to the Outlands, and back again
const gate = Object.entries(main.warps).find(([, v]) => v.to === F.idOf(w, 'cave', out.key)); assert(gate, 'a way out to the Outlands');
const [gx, gy] = gate[0].split(',').map(Number); assert.deepEqual([gx, gy], w.dark.gate); assert(near(walk, gx, gy) && Math.hypot(gx - dark.at[0], gy - dark.at[1]) < 40, 'the gate stands in the Dark Lands');
const lands = W.getMap(gate[1].to), lwalk = W.reachable(lands); assert.equal(lands.name, 'The Outlands'); assert(lwalk.has(key(gate[1].x, gate[1].y)), 'you arrive on open ground');
const back = Object.values(lands.warps); assert.equal(back.length, 1); assert.equal(back[0].to, main.id); assert(walk.has(key(back[0].x, back[0].y)) && Math.hypot(back[0].x - gx, back[0].y - gy) < 3, 'the way back sets you down by the gate');
assert(F.idsOf(w).includes(lands.id), 'the Outlands are one of the maps of Sinners');
assert(!lands.objs.some(o => /^(lever|step|gate)/.test(o.part || '')), 'no ward, lever or trail step in the Outlands');

// ---- the board in the Outlands
const scale = lands.objs.find(o => o.part === 'board'), ketch = lands.npcs.find(n => n.part === 'board');
assert(scale && ketch && near(lwalk, scale.x, scale.y) && near(lwalk, ketch.x, ketch.y), 'the Lode Scale and its keeper can be reached');
const s = state(), first = F.outings(s, w); assert(first && !first.open && !first.carry && first.done === 0 && first.fights >= L.fights[0] && first.fights <= L.fights[1]);
assert.deepEqual(F.outings(state(), w), first, 'the same save is offered the same outing');
for (const q of F.worlds) if (q !== w) assert.equal(F.outings(state(), q), null, q.name + ' gives none out');

// ---- one seed, one area
const idOfRun = seed => F.idOf(w, 'cave', `bad-${seed}`), seeds = [first.seed, 7, 4242, 99991, 250000, 612345, 31, 777777, 123, 5005, 88, 400400];
assert.deepEqual(F.outing(w, 7), F.outing(w, 7)); assert.equal(JSON.stringify(F.outing(w, 7)), JSON.stringify(JSON.parse(JSON.stringify(F.outing(w, 7)))), 'an outing is plain data');
const child = seed => require('node:child_process').execFileSync(process.execPath, [__filename], { env: { ...process.env, PRINT: String(seed) } }).toString().trim();
const hash = seed => require('node:crypto').createHash('sha256').update(fingerprint(W.getMap(idOfRun(seed)))).digest('hex');
if (process.env.PRINT) { console.log(hash(+process.env.PRINT)); process.exit(); }
assert.equal(child(first.seed), hash(first.seed), 'the same seed builds the same area in another process');
assert.notEqual(hash(7), hash(8), 'another seed builds another area'); assert.equal(new Set(seeds.map(hash)).size, seeds.length, 'twelve seeds, twelve areas');
assert(new Set(seeds.map(n => F.outing(w, n).name)).size > 6 && new Set(seeds.map(n => F.outing(w, n).look)).size > 2, 'they differ in name and in ground');

// ---- every area can be walked: way in, every fight, the lode, the way out
let fights = 0;
for (const seed of seeds) {
  const o = F.outing(w, seed), m = W.getMap(idOfRun(seed)), rw = W.reachable(m), id = m.id;
  assert.equal(m.five.run, seed); assert.match(m.name, /^Badlands · /); assert(rw.has(key(m.spawn.x, m.spawn.y)), id + ': the way in is open ground');
  assert(o.size[0] >= L.size[0][0] && o.size[0] <= L.size[0][1] && o.size[1] >= L.size[1][0] && o.size[1] <= L.size[1][1] && o.fights.length >= L.fights[0] && o.fights.length <= L.fights[1], id + ': inside the numbers in the data');
  const foes = m.npcs.filter(n => n.run != null); assert.equal(foes.length, o.fights.length); assert.equal(new Set(foes.map(n => n.name)).size, foes.length, id + ': no two leaders share a name');
  foes.forEach((n, i) => {
    assert.equal(n.part, `run:${i}`); assert(near(rw, n.x, n.y), `${id}: ${n.name} can be walked up to`); assert.deepEqual(m.five.at[`run:${i}`], [n.x, n.y]); fights++;
    const sc = F.outingScene(id, n.part), fight = sc.steps.find(q => q[0] === 'fight'); assert(fight && sc.cast.lead[1] === n.name && sc.cast.lead[0] === n.key, id + ': the one who stands there is the one fought');
    assert(fight[1].length >= 1 + L.pack[0] && fight[1].length <= 1 + L.pack[1]); for (const [who, cls, el] of fight[1]) assert(sc.cast[who] && D.CLASSES[cls] && D.ELEMENTS[el], `${id}: ${who} ${cls} ${el} is a real fighter`);
    assert.equal(!!sc.boss, i === foes.length - 1, 'the last fight is the big one'); assert(sc.steps.every(q => q[0] !== 'gift' && q[0] !== 'note' || q[1]), 'every line says something');
    for (const q of Object.values(sc.cast)) assert(!foes.some((f, k) => k !== i && f.name === q[1]), id + ': nobody in a pack shares a name with another leader on the map');
  });
  const lode = m.objs.find(q => q.part === 'run:lode'); assert(lode && near(rw, lode.x, lode.y), id + ': the lode can be walked up to'); assert.deepEqual(m.five.at['run:lode'], [lode.x, lode.y]);
  assert(!m.objs.some(q => q.act === 'chest' || /^(lever|step|gate)/.test(q.part || '')), id + ': no chests to farm, no ward');
  const ways = Object.entries(m.warps); assert.equal(ways.length, 1); const [wx, wy] = ways[0][0].split(',').map(Number); assert(near(rw, wx, wy), id + ': the way out can be reached');
  assert.equal(ways[0][1].to, lands.id); assert(lwalk.has(key(ways[0][1].x, ways[0][1].y)) && !lands.objs.some(q => q.block && q.x === ways[0][1].x && q.y === ways[0][1].y) && !lands.npcs.some(n => n.x === ways[0][1].x && n.y === ways[0][1].y), id + ': it leads back to the Lode Scale');
  assert(F.look(id, m.objs.find(q => /^look:cave/.test(q.part || '')).part)[0], id + ': the heart says something');
  for (const [a, b] of [o.look, ...o.props, o.heart].entries()) assert(b, `${id}: ${a}`);
}
assert(fights >= seeds.length * L.fights[0]);

// ---- an outing, played through the rules
const go = F.outingStart(s, w); assert.equal(go.to, first.map); let q = F.outings(s, w); assert(q.open && q.seed === first.seed && q.left === q.fights);
assert.deepEqual(F.outingStart(s, w), go, 'going back out goes to the same area'); assert.equal(s.ws.keys['five:sinners:run:n'], 1);
const run = W.getMap(go.to), lode = run.objs.find(o => o.part === 'run:lode');
assert.equal(F.gone(s, lode.uid), false); assert.deepEqual(F.use(s, run.id, 'run:lode').lines, L.lode.guarded, 'the lode is watched while anybody is left');
for (let i = 0; i < q.fights; i++) { assert.equal(F.outingBeaten(s, run.id, i), false); const r = F.use(s, run.id, `run:${i}`); assert(r.opened && r.gold === L.gold.fight); assert.equal(F.outingBeaten(s, run.id, i), true); assert.equal(F.use(s, run.id, `run:${i}`).opened, undefined, 'a fight pays once'); }
assert.equal(F.outings(s, w).left, 0); assert.equal(F.outingPay(s, w), null, 'nothing to weigh yet');
const took = F.use(s, run.id, 'run:lode'); assert(took.opened && !took.gold, 'the lode is carried, not paid for on the spot'); assert.equal(F.gone(s, lode.uid), true);
q = F.outings(s, w); assert(q.carry && !q.open); assert.deepEqual(F.use(s, run.id, 'run:lode').lines, L.lode.gone);
const paid = F.outingPay(s, w); assert.equal(paid.gold, L.gold.lode + L.gold.each * first.fights); assert.equal(paid.gems, 0); assert.equal(paid.gifts.length, 1); assert(W.ITEMS[paid.gifts[0][0]] && paid.gifts[0][1] > 0); for (const [item] of L.items) assert(W.ITEMS[item], item + " is an item");
assert.equal(F.outingPay(s, w), null, 'a lode is weighed once'); q = F.outings(s, w); assert(!q.open && !q.carry && q.done === 1 && q.seed !== first.seed, 'the next outing is another one');
// repeatable, and each one different: twelve in a row
const seen = new Set([first.seed]); let gems = 0;
for (let n = 2; n <= 13; n++) { const o = F.outings(s, w); assert(!seen.has(o.seed), 'outing ' + n + ' is a new area'); seen.add(o.seed); const to = F.outingStart(s, w); for (let i = 0; i < o.fights; i++) F.use(s, to.to, `run:${i}`); assert(F.use(s, to.to, 'run:lode').opened); gems += F.outingPay(s, w).gems; }
assert.equal(F.outings(s, w).done, 13); assert.equal(gems, Math.floor(13 / L.gemEvery) * L.gems, 'gems come with every ' + L.gemEvery + 'th lode');
// giving one up
const given = F.outings(s, w); F.outingStart(s, w); F.use(s, given.map, 'run:0'); F.outingDrop(s, w); q = F.outings(s, w); assert(!q.open && q.seed !== given.seed && q.done === 13, 'a dropped outing is gone, and pays nothing');
assert.equal(F.outingBeaten(s, given.map, 1), true, 'nobody waits in an outing that is over');
// the save: a handful of plain numbers however many outings there were
const kept = Object.entries(s.ws.keys).filter(([k]) => k.startsWith('five:sinners:run:')); assert(kept.length <= 5 && kept.every(([, v]) => typeof v === 'number'), 'outings leave five numbers in the save, not one per outing');
assert.deepEqual(JSON.parse(JSON.stringify(s.ws.keys)), s.ws.keys);

// ---- optional: never the main story, never needed for the trail, the Rangers or the ending
assert(!w.level.steps.some(st => /darklands|outlands|bad-/i.test(JSON.stringify([st.on, st.opens || []]))), 'no step of the trail is in the Dark Lands, the Outlands or the Badlands');
for (const st of w.level.steps) assert.notEqual(st.on, dark.key);
const trailOnly = state(Object.fromEntries(w.level.steps.map(st => [`five:sinners:did:${st.k}`, 1]))); assert.deepEqual(F.progress(trailOnly, 'sinners'), { done: w.level.steps.length, of: w.level.steps.length }, 'the trail is walked without an outing');
const scenes = Object.keys(FS.scenes).filter(k => k.startsWith('sinners:')); assert(scenes.every(k => !/run|lode|board/.test(k)), 'no written scene of the trail belongs to an outing');
assert.equal(F.outingScene(main.id, 'step:brand'), null); assert.equal(F.outingScene(run.id, 'step:brand'), null);
const here = [{ map: main.id, x: dark.at[0], y: dark.at[1] }, { map: lands.id, x: lands.spawn.x, y: lands.spawn.y }];
const promised = () => { const p = state(); p.ws.keys[AVUniverseProgression.PORTAL_SCENE.key] = 1; for (const k of ['in', 'met', 'promised']) B.remember(p, k); return p; };
{ const p = promised(); assert.equal(B.portals(p).id, 'portals'); const before = J.goals(p, here[0]).map(g => g.id);
  assert(!before.includes('five:sinners:badlands'), 'no goal until an outing is taken'); const o = F.outings(p, w), to = F.outingStart(p, w), inside = { map: to.to, x: to.x, y: to.y };
  for (const at of [...here, inside]) {
    const g = J.goals(p, at).find(x => x.id === 'five:sinners:badlands'); assert(g, 'an outing that is out is in the tracker'); assert.equal(J.tier(g), 'optional'); assert.equal(D.GOAL_TIERS[J.tier(g)], 'Optional'); assert.notEqual(g.kind, 'main');
    assert.deepEqual(J.goals(p, at).filter(x => J.tier(x) === 'main').map(x => x.id), ['portals'], 'the portals are still the one main story'); assert.notEqual(J.followed(p, at).id, g.id, 'and it is not followed by itself');
    assert(J.route(g, at, p), 'the tracker can point the way from ' + at.map);
  }
  assert.equal(J.route(J.goals(p, inside).find(x => x.id === 'five:sinners:badlands'), inside, p).label, F.outing(w, o.seed).fights[0].lead[1]);
  // the trail done and every place found: still not followed unasked, and the world is done without it
  for (const st of w.level.steps) p.ws.keys[`five:sinners:did:${st.k}`] = 1; for (const pl of w.places) p.ws.keys[`five:sinners:found:${pl.key}`] = 1;
  assert.notEqual(J.followed(p, here[0]).id, 'five:sinners:badlands'); assert.equal(J.tier(J.followed(p, here[0])), 'main');
  for (let i = 0; i < o.fights; i++) F.use(p, to.to, `run:${i}`); F.use(p, to.to, 'run:lode');
  const carry = J.goals(p, here[1]).find(x => x.id === 'five:sinners:badlands'); assert(carry.ready && carry.step === L.goal.carry && J.tier(carry) === 'optional'); F.outingPay(p, w);
  assert(!J.goals(p, here[1]).some(x => x.id === 'five:sinners:badlands'), 'paid: the goal is gone');
}
{ const p = promised(), rows = () => B.portalsJournal(p).rows.find(r => /Sinners/.test(r.name)); // the world counts as done by its trail and its two Rangers alone
  for (const st of w.level.steps) p.ws.keys[`five:sinners:did:${st.k}`] = 1; const names = B.worlds.find(x => x.key === 'sinners').rangers; p.recruited = EN.RANGERS.filter(id => names.includes(D.RECRUITS[id].name));
  assert.equal(p.recruited.length, 2); assert(rows().done, 'Sinners is done with no outing taken'); assert.equal(F.outings(p, w).done, 0); assert.equal(EN.due(p), false); }

console.log(`ok    dark lands: the fork, the Outlands, ${seeds.length} Badlands areas (${fights} fights) walked, ${F.outings(s, w).done} outings played, all optional`);
