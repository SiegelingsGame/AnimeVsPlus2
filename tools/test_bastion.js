#!/usr/bin/env node
/* The Bastion's rules (js/bastion.js): when it opens, the order of its first story, the shops, the map, and that nobody ever mentions Xia. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// every rules and data script of the page, in its order; the ones that draw don't load here and aren't needed
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const B = AVBastion, W = AVWorld, E = AVEngine, J = AVJournal;
const state = (keys = {}) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, shopSeed: 1, roster: [{ level: 3 }], heroId: 'h', settings: {} });
const letter = { 'beat:unbound:letter': 1, 'beat:unbound:origin': 1 };

// ---- the order of things
const s = state(); assert(!B.open(s)); assert.equal(B.goal(s), null);
Object.assign(s.ws.keys, letter); assert(B.open(s)); assert.match(B.goal(s).step, /Old Arch/); assert.equal(B.marker(s, 'town:0').label, 'Old Arch');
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
    assert.equal(m.objs.filter(o => o.key === 'f_chair').length, 13); assert.equal(m.objs.filter(o => o.key === 'lm_portal').length, 5); }
}
assert.equal(B.worlds.flatMap(w => w.rangers).length, 10);

// ---- the way there and back
const toArch = J.route(B.goal(state({ ...letter })), { map: 'town:0', x: 15, y: 20 }); assert.equal(toArch.label, 'Old Arch');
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
