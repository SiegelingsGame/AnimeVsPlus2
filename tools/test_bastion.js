#!/usr/bin/env node
/* The Bastion's rules (js/bastion.js): when it opens, the order of its first story, the shops, the map, and that nobody ever mentions Xia. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// every rules and data script of the page, in its order; the ones that draw don't load here and aren't needed
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const B = AVBastion, W = AVWorld, E = AVEngine, J = AVJournal;
const state = (keys = {}) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, shopSeed: 1, roster: [{ level: 3 }], heroId: 'h', settings: {} });
const formed = { 'beat:rift': 1 }, P = AVUniverseProgression;

// ---- the order of things
const act = state(); assert(B.held(act) && !B.freeable(act) && !B.escort(act), 'Boggrin starts in the cage'); assert.equal(B.goal(act), null);
act.progress.outskirts = AVData.REGIONS[0].stages.length; assert(B.freeable(act), 'Gorran is beaten: he can come out'); B.remember(act, 'freed'); assert(!B.held(act) && !B.freeable(act) && B.escort(act));
assert.match(B.goal(act).step, /Old Arch/); assert.equal(J.goals(act, { map: 'world', x: 247, y: 239 })[0].name, 'Take Boggrin home', 'he comes before the next region'); assert.equal(B.marker(act, 'town:0').label, 'Old Arch');
assert(B.atDoor('town:0', 15, 26) && B.atDoor('town:0', 16, 29) && !B.atDoor('town:0', 15, 20) && !B.atDoor('world', 15, 26));
act.ws.keys['beat:rift'] = 1; assert(B.open(act) && !B.escort(act) && B.inside(act), 'the door is open and he takes the hero in'); assert.match(B.goal(act).name, /Boggrin/);
assert.match(B.rescue.door.join(' '), /can’t open it.*sister’s bangle/s, 'his key is gone'); assert.match(B.rescue.troubled.join(' '), /know that cord/); assert(B.rescue.meeting.every(([who, lines]) => B.people[who] && lines.length)); assert.match(JSON.stringify(B.rescue.meeting), /the newest of us/);
for (const words of [B.rescue.door, [B.rescue.told], B.rescue.troubled, B.rescue.come, ...B.rescue.meeting.map(m => m[1])]) assert.doesNotMatch(words.join(' '), /your sister/i, 'nobody guesses whose cord it is yet');
B.remember(act, 'in'); assert(!B.inside(act) && !B.ready(act)); assert.match(B.goal(act).step, /empty chair/); assert.equal(B.visit(act, 'domminus').length, 1, 'only just introduced'); B.remember(act, 'met'); assert(B.ready(act));
assert(B.welcome(act).some(l => /brought Boggrin home/.test(l))); assert.match(B.visit(act, 'boggrin').join(' '), /got me home/); assert.match(B.visit(act, 'domminus').join(' '), /hadn’t told you/);
const older = state({ 'beat:rift': 1 }); assert(!B.held(older) && !B.escort(older)); assert.equal(B.welcome(older), B.greeting, 'a save from before the cage is not told about it');
{ const w = W.overworld(), [gx, gy] = w.pois[0].stages.at(-1), cage = w.objs.find(o => o.uid === B.CAGE.uid), free = (x, y) => !W.BLOCKING.has(W.get(w, x, y)) && !w.objs.some(o => o.block && o.x === x && o.y === y);
  assert.deepEqual([cage.x, cage.y], [B.CAGE.x, B.CAGE.y]); assert(Math.hypot(cage.x - gx, cage.y - gy) < 5 && free(cage.x, cage.y + 1) && free(cage.x - 1, cage.y), 'beside Gorran, and it can be walked up to'); assert.equal(w.objs.filter(o => o.x === cage.x && o.y === cage.y).length, 1); assert(!W.BLOCKING.has(W.get(w, cage.x, cage.y)) && !w.triggers[W.key(cage.x, cage.y)] && !w.npcs.some(n => n.x === cage.x && n.y === cage.y)); }

const s = state(); assert(!B.open(s)); assert.equal(B.goal(s), null);
Object.assign(s.ws.keys, { 'beat:unbound:letter': 1 }); assert(!B.open(s), 'the letter alone does not open it'); Object.assign(s.ws.keys, formed); assert(B.open(s)); assert.match(B.goal(s).step, /Old Arch/); assert.equal(B.marker(s, 'town:0').label, 'Old Arch');
B.remember(s, 'met'); assert.match(B.goal(s).step, /Boggrin/); assert.equal(B.marker(s, B.id), null, 'people carry their own signs');
const first = B.visit(s, 'boggrin'); assert.match(first.join(' '), /Boggrin Azureflame/); assert.match(B.goal(s).step, /Domminus/); assert(!B.ready(s));
assert.match(B.visit(s, 'domminus').join(' '), /hadn’t told you/); assert(B.ready(s)); assert.equal(B.marker(s, B.id).label, 'Empty chair');
B.remember(s, 'promised'); assert.equal(B.goal(s), null); assert.equal(B.marker(s, B.id), null);
for (let i = 0; i < 12; i++) assert(B.visit(s, 'boggrin').length && B.xiaLines(s).length);
assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'plain save data');

// ---- goods: ours, only sold here, and real gear
const names = AVVS.arms.map(a => a.n);
for (const [who, list] of Object.entries(B.goods)) for (const a of list) {
  assert.equal(names.filter(n => n.toLowerCase() === a.n.toLowerCase()).length, 1, a.n + ' is one of a kind');
  const found = E.findArm(a.n); assert.equal(found.u, 'Unbound'); assert.equal(found.av, false, 'never a random drop');
  if (who === 'domminus') { const m = E.moveFromArm(a, 5); assert(m.ap > 0 && AVData.ELEMENTS[m.element]); assert(E.moveShopPrice(m) > 0); } else assert(a.price > 0 && ['SHIELD', 'BARRIER', 'PARRY', 'SIPHON', 'ULTIMAX', 'MANA'].includes(a.k));
}
const shown = new Set();
for (let seed = 0; seed < 12; seed++) { const out = B.stock({ shopSeed: seed }, 'domminus').map(a => a.n); assert.equal(new Set(out).size, 6); out.forEach(n => shown.add(n)); }
assert.equal(shown.size, B.goods.domminus.length, 'everything gets its turn');

// ---- the map: everything can be walked up to, from either door
for (const [id, wants] of [[B.id, null], ['town:0', ['arch']]]) {
  const m = W.getMap(id), shut = new Set([...m.objs.filter(o => o.block), ...m.npcs.filter(n => !n.animal)].map(o => W.key(o.x, o.y)));
  for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) shut.add(W.key(x, y));
  const start = id === B.id ? B.ARRIVE : B.ARCH.back, seen = new Set([W.key(start.x, start.y)]), queue = [[start.x, start.y]];
  assert(!shut.has(W.key(start.x, start.y)), 'you arrive on open ground');
  while (queue.length) { const [x, y] = queue.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = W.key(a, b); if (a < 0 || b < 0 || a >= m.w || b >= m.h || seen.has(k) || shut.has(k) || W.BLOCKING.has(W.get(m, a, b))) continue; seen.add(k); queue.push([a, b]); } }
  const near = o => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(W.key(o.x + a, o.y + b)));
  for (const o of m.objs.filter(o => o.act === 'bastion' && (!wants || wants.includes(o.part)))) if (o.part !== 'table') assert(near(o), `${o.name} can be reached`);
  if (id === B.id) { assert(m.objs.filter(o => o.part === 'table').some(near)); for (const n of m.npcs) assert(near(n), n.name || n.key); for (const o of [...m.objs, ...m.npcs]) assert(W.get(m, o.x, o.y) !== W.K.VOID, `${o.name || o.key} stands on the island`);
    assert.equal(m.objs.filter(o => o.key === 'f_chair').length, 13); assert.equal(m.objs.filter(o => o.key === 'lm_portal').length, 6); assert(near(m.objs.find(o => o.act === 'universePortal')), 'the way to the universes can be reached'); }
  else { // the arch ends the main street, and its opening is walked through; the way inside belongs to the portal
    for (let y = 9; y < B.ARCH.y; y++) for (const x of [15, 16]) assert(y === 13 || seen.has(W.key(x, y)), `the street is open at ${x},${y}`);
    assert.equal([...seen].filter(k => +k.split(',')[1] >= B.ARCH.y).length, 2, 'nobody gets round the back of it');
    const portal = m.objs.find(o => o.uid === P.PORTAL.uid); assert.deepEqual([portal.x, portal.y, portal.block], [B.ARCH.x, B.ARCH.y, false]); assert(!m.objs.some(o => o.act === 'universePortal'));
    for (const x of [15, 16]) { assert(seen.has(W.key(x, B.ARCH.y)) && B.ARCH.y === m.h - 1); const w = m.warps[W.key(x, B.ARCH.y)]; assert.deepEqual([w.to, w.uid], [B.id, P.PORTAL.uid]); }
    assert.deepEqual(Object.keys(m.warps).filter(k => m.warps[k].uid).length, 2); }
}
assert.equal(B.worlds.flatMap(w => w.rangers).length, 10);

// ---- the way there and back
const toArch = J.route(B.goal(state({ ...formed })), { map: 'town:0', x: 15, y: 20 }); assert.equal(toArch.label, 'Old Arch');
const beyond = { where: 'Konoha', targets: [{ map: AVShinobi.id, x: 1, y: 1 }] }, inHall = J.route(beyond, { map: B.id, x: 17, y: 20 }, s); assert.deepEqual([inHall.x, inHall.y], [B.RIFT.x, B.RIFT.y], 'inside, the road to the universes leads to their rift');
assert.equal(J.route({ targets: [{ map: 'world', x: 1, y: 1 }] }, { map: B.id, x: 17, y: 20 }).label, 'Way home'); assert(J.worldSpot(B.id));

// ---- Xia: only she says her name. Everything a player could read is checked, in every script and in the rest of this one.
const quoted = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'bastion.js')) assert.doesNotMatch(quoted(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).replace(/people\.xia\b|\bxiaLines\b/g, ''), /\bxia\b/i, f);
const { greeting, people, xiaLines, ...others } = B, text = JSON.stringify(others); assert.doesNotMatch(text, /\bxia\b/i, 'nobody at the Bastion names her');
assert.equal(people.xia.offMap, true); assert(!people.xia.shop); assert.doesNotMatch(B.examines.table.join(' '), /Xia/);
const words = JSON.stringify([greeting, ...Array.from({ length: 10 }, () => xiaLines(s))]); assert.doesNotMatch(words, /\b(dead|died|ghost|grave)\b/i, 'she gives nothing away outright');
// ---- the world's name is kept for the ending, so no game file has it. It is kept here as a hash to not give it away either.
const hash = w => require('node:crypto').createHash('sha256').update(w).digest('hex');
const all = new Set(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).flatMap(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').toLowerCase().match(/[a-z]+/g).filter(w => w.length === 6)));
for (const w of all) assert.notEqual(hash(w), '65022636bb2517d461da35037dd33bdbc0c1cc96fa08e4f203b24fc5f946f773', 'the name of the world is said too early');
console.log('ok    the Bastion: story order, 24 goods, the map, the way there and back, and the one nobody mentions');
