#!/usr/bin/env node
/* The six main towns: layouts, reachability, unmoved quest sites, safe spawns, townsfolk lines, story beats,
 * the town quests from offer to reward, and the followed-goal lookup. */
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'traits', 'engine', 'universe_progression', 'adventure_maps', 'willowmere_quests', 'town_quests', 'town_life', 'town_layouts', 'world', 'journal']) require(`../js/${f}.js`);
const W = AVWorld, WQ = AVWillowmere, TL = AVTownLife, TQ = AVTownQuests, J = AVJournal, D = AVData;
const near = (seen, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(W.key(x + dx, y + dy)));
const state = (more = {}) => ({ progress: {}, quests: {}, follow: null, ws: { keys: {} }, ...more });
const cleared = (...ids) => Object.fromEntries(ids.map(id => [id, 5]));
const everyRegion = cleared(...D.REGIONS.map(r => r.id));
/** Where every quest site stood before the towns were rebuilt (save data and the tutorial point at these). */
const BEFORE = {
  world: 'road-watch:0@259,315 broken-mileposts:0@252,312 broken-mileposts:1@261,304 missing-steel:0@255,304 last-roadblock:0@267,298 trampled-furrows:0@254,314 trampled-furrows:1@259,307 boar-at-the-boundary:0@256,300 scouts-satchel:0@258,297 a-place-on-the-team:0@268,301 faint-lanterns:0@250,315 faint-lanterns:1@260,301 borrowed-bell:0@253,307 pact-in-the-grove:0@251,292 wax-seal:0@259,325 wax-seal:1@250,308 the-hidden-stall:0@269,305 couriers-payday:0@269,315 market-shortfall:0@261,323 market-shortfall:1@248,313 toll-collectors:0@264,302 off-the-books:0@270,308 market-charter:0@267,293 roads-beyond-willowmere:0@258,322 roads-beyond-willowmere:1@246,315 copperwell-cistern:0@213,244 copperwell-cistern:1@210,251 pinewatch-whiteout:0@282,264 pinewatch-whiteout:1@289,263',
  willowmere: 'whispers-at-the-well:0@14,12 whispers-at-the-well:1@24,11 unmarked-parcel:-1@12,18 unmarked-parcel:0@19,19 unmarked-parcel:1@20,14',
  neonHarbor: 'harbor-freight-routes:0@20,13 harbor-freight-routes:1@26,10',
  scouting: '257,311/258,303 143,260/150,258 295,182/291,173 233,170/241,169 241,353/243,346 238,150/238,141 213,242/215,245 284,263/287,263 228,226/232,232 247,323/247,327 245,171/249,180',
};
const sites = list => list.map(s => `${s.id}:${s.index}@${s.x},${s.y}`);

// ---- layouts
const shapes = new Set();
for (let ri = 0; ri < 6; ri++) {
  const m = W.getMap(`town:${ri}`), seen = W.reachable(m), at = `${m.name}: `;
  assert.equal(m.w, 32); assert.equal(m.h, ri ? 26 : 30); // Willowmere's street runs on to the Old Arch
  shapes.add([...m.tiles].join(''));
  for (const b of m.buildings) assert(b.noDoor || seen.has(W.key(b.door.x, b.door.y)) || near(seen, b.door.x, b.door.y), `${at}${b.name} door is reachable`);
  for (const type of ['inn', 'item', 'arcana', 'dojo', 'guild']) assert(m.buildings.some(b => b.type === type), `${at}has a ${type}`);
  assert(m.buildings.filter(b => b.type === 'house').length >= 2, `${at}has homes`);
  for (const n of m.npcs) if (n.name && !n.animal) assert(near(seen, n.home.x, n.home.y), `${at}${n.name} can be reached`);
  for (const s of m.willowmereSites || []) assert(seen.has(W.key(s.x, s.y)) || near(seen, s.x, s.y), `${at}${s.label} can be reached`);
  for (const o of m.objs) if (o.act) assert(near(seen, o.x, o.y), `${at}${o.name || o.key} can be reached`);
  const { arrive } = m.waystone;
  assert(seen.has(W.key(arrive.x, arrive.y)), `${at}waystone arrival is open`);
  assert(!m.warps[W.key(arrive.x, arrive.y)], `${at}waystone arrival is not a door`);
  assert.equal(Math.abs(arrive.x - m.waystone.x) + Math.abs(arrive.y - m.waystone.y), 1, `${at}you arrive beside the stone`);
  assert(Object.values(m.warps).some(w => w.to === 'world'), `${at}has a way out`);
  // the saved position never lands in a wall, wherever an old save stood
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const p = W.safeSpot(m, x, y);
    assert(seen.has(W.key(p.x, p.y)), `${at}safeSpot(${x},${y})`);
    if (seen.has(W.key(x, y))) assert.deepEqual({ x: p.x, y: p.y }, { x, y });
  }
}
assert.equal(shapes.size, 6, 'every town has its own ground plan');
const spots = new Map();
for (let ri = 0; ri < 6; ri++) for (const b of W.getMap(`town:${ri}`).buildings) {
  const spot = `${b.x},${b.y},${b.w},${b.d}`;
  assert(!spots.has(spot), `${b.name} stands exactly where ${spots.get(spot)} does`);
  spots.set(spot, `${b.name} in town ${ri}`);
}
assert(new Set([1, 2, 3, 4, 5].map(i => AVTownLayouts[i].landmark.key)).size === 5 && new Set([1, 2, 3, 4, 5].map(i => AVTownLayouts[i].paving.plaza.pattern)).size === 5);

// ---- nothing that existed before moved
const world = W.overworld(), oldIds = new Set(BEFORE.world.split(' ').map(s => s.split('@')[0]));
assert.deepEqual(sites(world.willowmereSites).filter(s => oldIds.has(s.split('@')[0])).sort(), BEFORE.world.split(' ').sort());
for (const [map, list] of [['town:0', BEFORE.willowmere], ['town:3', BEFORE.neonHarbor]]) {
  const now = new Set(sites(W.getMap(map).willowmereSites));
  for (const s of list.split(' ')) assert(now.has(s), `${s} moved in ${map}`);
}
assert.equal(world.sideQuests.map(q => q.points.map(p => `${p.x},${p.y}`).join('/')).join(' '), BEFORE.scouting);
const stages = new Set(world.pois.flatMap(p => p.stages.map(([x, y]) => W.key(x, y))));
for (const s of world.willowmereSites) assert(!stages.has(W.key(s.x, s.y)) && !W.BLOCKING.has(W.get(world, s.x, s.y)), `${s.id} stands on open ground`);

// ---- townsfolk
let reacts = 0;
for (let ri = 0; ri < 6; ri++) for (const n of W.getMap(`town:${ri}`).npcs) {
  if (!n.name || n.animal || !n.lines) continue;
  const before = TL.linesFor(n, state()), after = TL.linesFor(n, state({ progress: everyRegion }));
  assert(before.length && after.length);
  if (JSON.stringify(before) !== JSON.stringify(after)) reacts++;
}
assert(reacts >= 36, `people react to a cleared story (${reacts})`);
const speakers = new Set();
const houseNames = new Set(), houseLines = new Set();
for (let ri = 0; ri < 6; ri++) {
  for (const n of W.town(ri).npcs) speakers.add(n.id);
  for (const h of [0, 1]) {
    const id = `int:${ri}:house${h}`, n = W.getMap(id).npcs.find(n => n.id === id + 'res');
    assert(n && n.name === TL.residents[id].name && !houseNames.has(n.name), id);
    speakers.add(n.id); houseNames.add(n.name);
    const after = TL.linesFor(n, state({ progress: everyRegion }));
    assert.notDeepEqual(after, n.lines);
    for (const line of [...n.lines, ...after]) {
      assert(!houseLines.has(line), id);
      houseLines.add(line);
    }
  }
}
for (const row of TL.reactions) {
  assert(speakers.has(row.npc), row.npc);
  if (row.when.cleared) assert(D.REGIONS.some(r => r.id === row.when.cleared), row.npc);
  if (row.when.quest) assert(WQ.quests[row.when.quest], `${row.npc}: ${row.when.quest}`);
}
for (const id of [...D.REGIONS.map(r => r.id), 'finished']) assert(TL.why[id]?.length > 20, id);
for (let ri = 0; ri < 6; ri++) for (const o of W.getMap(`town:${ri}`).objs) if (o.act === 'examine') assert(TL.examine[o.examine]?.length, o.examine);

// ---- story beats play once, in order
for (let ri = 0; ri < 6; ri++) {
  const map = `town:${ri}`, s = state();
  const first = TL.nextBeat(map, s);
  assert.equal(first.id, `arrive:${ri}`);
  s.ws.keys[TL.beatKey(first.id)] = 1;
  assert.equal(TL.nextBeat(map, s), null, 'an arrival scene plays once');
  s.progress = cleared(D.REGIONS[ri].id);
  const second = TL.nextBeat(map, s);
  assert.equal(second.id, `after:${ri}`);
  s.ws.keys[TL.beatKey(second.id)] = 1;
  assert.equal(TL.nextBeat(map, s), null);
}
for (const beat of TL.beats) {
  const lines = TL.beatLines(beat, state());
  assert(lines.length >= 2 && lines.length <= 4, beat.id);
  assert(W.getMap(beat.map).npcs.some(n => n.name === beat.voice), `${beat.voice} is in ${beat.map}`);
}
const ending = TL.beats.find(b => b.id === 'ending');
assert(!TL.holds(ending.when, state({ progress: cleared('rift') })) && TL.holds(ending.when, state({ progress: everyRegion })));

// ---- town quests, offer to reward
const ids = Object.keys(TQ.quests || TQ);
assert.equal(ids.length, 10);
for (const id of ids) {
  const quest = WQ.quests[id], giver = WQ.givers[quest.giver], town = W.getMap(giver.map);
  assert(town.npcs.some(n => n.quest === quest.giver && n.name === giver.name), `${giver.name} stands in ${town.name}`);
  assert.equal(quest.dialogue.length, 3); assert(quest.reward.gold > 0);
  assert(quest.objectives.filter(o => o.kind !== 'fight').length >= 2 && quest.objectives.filter(o => o.kind === 'fight').length <= 1, `${id} is more than a fight`);
  for (const need of quest.requires) assert(WQ.quests[need], need);
  const st = { visited: [], done: false }, s = state({ quests: { [id]: st }, follow: `quest:${id}` });
  while (!WQ.ready(quest, st)) {
    const open = quest.objectives.map((_, i) => i).filter(i => WQ.open(quest, st, i));
    assert(open.length, `${id} never gets stuck`);
    const goal = J.followed(s);
    assert.equal(goal.id, `quest:${id}`); assert.equal(goal.targets.length, open.length);
    for (const t of goal.targets) assert(Number.isFinite(t.x) && Number.isFinite(t.y) && t.label);
    const o = quest.objectives[open[0]];
    if (o.kind === 'talk') {
      assert(town.npcs.some(n => n.id === o.npc), `${id}: ${o.npc}`);
      if (o.ask) { assert.equal(o.ask.filter(a => a.right).length, 1, id); assert(o.ask.every(a => a.reply), id); }
    } else if (o.x == null) assert(world.willowmereSites.some(p => p.id === id && p.index === open[0]), `${id}:${open[0]} has a place`);
    st.visited.push(open[0]);
  }
  assert(J.followed(s).ready, 'the goal turns into "report back"');
  assert.equal(J.followed(s).targets[0].map, giver.map);
  st.done = true;
  assert.equal(J.followed(s).id, 'main', 'a finished quest hands the chip back to the story');
}

// ---- the followed goal
const fresh = state();
assert.equal(J.followed(fresh).name, D.REGIONS[0].stages[0].name);
assert.equal(J.followed(state({ follow: 'quest:nope' })).id, 'main');
const out = J.route(J.followed(fresh), { map: 'town:0', x: 15, y: 9 });
assert.equal(out.via, 'exit'); assert.equal(out.compass, 'N');
const [sx, sy] = world.pois[0].stages[0];
assert.deepEqual((({ distance, compass }) => ({ distance, compass }))(J.route(J.followed(fresh), { map: 'world', x: sx - 5, y: sy })), { distance: 5, compass: 'E' });
assert.equal(J.route(J.followed(fresh), { map: 'world', x: sx, y: sy }).distance, 0);
for (const map of ['int:0:inn', 'int:1:house0', 'cave:inn_cellar', 'village:pinewatch']) assert(J.route(J.followed(fresh), { map, x: 6, y: 6 }), map);
const boss = J.followed(state({ progress: { outskirts: 4 } }));
assert.equal(boss.kind, 'boss');
assert.equal(J.followed(state({ progress: everyRegion })), null, 'nothing left to follow');
assert.equal(J.route(null, { map: 'world', x: 1, y: 1 }), null);
for (let ri = 0; ri < 6; ri++) assert.deepEqual(J.worldSpot(`town:${ri}`), { x: world.pois[ri].town[0], y: world.pois[ri].town[1] });
// The World pin projects the exact clue selected by the chip, including a clue inside town.
const shift = state({ quests: { 'the-empty-shift': { visited: [], done: false } }, follow: 'quest:the-empty-shift' });
const quay = { map: 'town:3', x: 21, y: 9 };
assert.equal(J.route(J.followed(shift), quay).label, 'Crane log');
assert.deepEqual(J.worldTarget(J.followed(shift), quay), { x: 232, y: 177 });
shift.quests['the-empty-shift'].visited.push(0);
assert.deepEqual(J.worldTarget(J.followed(shift), quay), { x: 236, y: 171 });
const wells = state({ quests: { 'nine-wells': { visited: [], done: false } }, follow: 'quest:nine-wells' });
assert.deepEqual(J.worldTarget(J.followed(wells), { map: 'world', x: 152, y: 261 }), { x: 152, y: 261 });
for (const [key, job, line] of [['4:landmark', 'still-here', /Three rings/], ['5:clockWest', 'the-hour-between', /strike together/],
  ['5:clockEast', 'the-hour-between', /hands agree/], ['3:landmark', 'tide-at-the-door', /TIDE DUTY/]]) {
  const s = state({ quests: { [job]: { done: false } } });
  assert.deepEqual(TL.examineFor(key, s), TL.examine[key]);
  s.quests[job].done = true;
  assert.match(TL.examineFor(key, JSON.parse(JSON.stringify(s)))[0], line);
}
console.log(`Towns test passed: 6 layouts, ${reacts} people who react, ${TL.beats.length} beats, ${ids.length} quests`);
