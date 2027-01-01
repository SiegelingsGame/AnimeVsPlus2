#!/usr/bin/env node
/* The Bastion's rules (js/bastion.js): when it opens, the order of its first story, the shops, the map, and that nobody ever mentions Xia. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// every rules and data script of the page, in its order; the ones that draw don't load here and aren't needed
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const B = AVBastion, W = AVWorld, E = AVEngine, J = AVJournal;
const state = (keys = {}, hero = null) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, shopSeed: 1, roster: [{ id: 'h', level: 3, recruitId: hero, gear: { pet: null } }], heroId: 'h', recruited: hero ? [hero] : [], gear: { titles: [], arms: [], pets: [] }, settings: {} });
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
B.remember(s, 'promised');
// was null here: since 2027-01-01 the hero still has to decide who comes (Vex with Yohan, or Vex with Bobo), so that is the goal until it is made
assert.equal(B.goal(s).name, 'Who comes with you'); assert.match(B.goal(s).step, /Vex/); assert.equal(B.marker(s, B.id), null, 'Vex carries her own sign');
assert.deepEqual(B.applyCompany(s, 'yohan').joins, ['rg_vex', 'yohan']); s.recruited.push('rg_vex', 'yohan'); assert.equal(B.goal(s), null); assert.equal(B.marker(s, B.id), null);
for (let i = 0; i < 12; i++) assert(B.visit(s, 'boggrin').length && B.xiaLines(s).length);
assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'plain save data');

// ---- the road to the cage (owner, 2027-01-01): nobody joins before Boggrin; Bobo at the boat hut after fight 2, the note after fight 3, Yohan at fight 4
{ const R0 = AVData.REGIONS[0], w = W.overworld(), st = state(), go = n => { st.progress[R0.id] = n; };
  assert(R0.stages.every(x => !x.recruit), 'no stage of the first region hands out a fighter'); assert(AVData.RECRUITS.kaede, 'Kaede’s row stays for saves that have her');
  assert.equal(AVWillowmere.quests['a-place-on-the-team'].after, 'boggrin'); assert(!AVWillowmere.available(AVWillowmere.quests['a-place-on-the-team'], { 'boar-at-the-boundary': { done: true }, 'scouts-satchel': { done: true } }, { boggrin: false }), 'Tessa’s quest waits for Boggrin');
  assert(AVWillowmere.available(AVWillowmere.quests['a-place-on-the-team'], { 'boar-at-the-boundary': { done: true }, 'scouts-satchel': { done: true } }, { boggrin: true }));
  for (const n of [0, 1]) { go(n); assert.equal(B.due(st), null); assert.deepEqual(B.followers(st), []); assert.deepEqual(B.waiting(st), []); }
  go(2); assert.equal(B.due(st), 'boboWaits'); const [bobo] = B.waiting(st); assert.equal(bobo.name, 'Bobo'); assert.deepEqual([bobo.x, bobo.y], [B.HUT.door.x, B.HUT.door.y + 1]); assert.equal(bobo.part, 'bobo');
  assert.equal(B.goal(st).name, 'The boat hut'); assert.equal(J.goals(st, { map: 'world', x: 247, y: 300 })[0].name, 'The boat hut', 'the hut comes before the third fight'); assert.equal(B.marker(st, 'world').label, 'Boat Hut');
  // the hut: a building on the shore beside the second fight, with water next to it and open ground at its door
  const hut = w.buildings.find(b => b.uid === B.HUT.uid), [sx, sy] = w.pois[0].stages[1]; assert(hut && hut.noDoor && Math.hypot(hut.x - sx, hut.y - sy) < 8);
  const near = []; for (let y = hut.y - 2; y <= hut.y + hut.d + 1; y++) for (let x = hut.x - 3; x <= hut.x + hut.w + 2; x++) near.push(W.get(w, x, y)); assert(near.includes(W.K.WATER), 'by the water');
  assert(!W.BLOCKING.has(W.get(w, bobo.x, bobo.y)) && !w.objs.some(o => o.block && o.x === bobo.x && o.y === bobo.y) && !w.triggers[W.key(bobo.x, bobo.y)], 'he stands on open ground');
  for (let y = hut.y; y < hut.y + hut.d; y++) for (let x = hut.x; x < hut.x + hut.w; x++) assert(!W.BLOCKING.has(W.get(w, x, y)) && !w.triggers[W.key(x, y)] && !w.objs.some(o => o.x === x && o.y === y), 'the hut stands on plain ground');
  B.remember(st, 'bobo'); assert.equal(B.due(st), null); assert.deepEqual(B.followers(st), ['bobo']); assert.deepEqual(B.waiting(st), []); assert.equal(J.goals(st, { map: 'world', x: 247, y: 300 })[0].name, R0.stages[2].name, 'he leads to the third fight');
  go(3); assert.equal(B.due(st), 'note'); assert.match(B.road.note.text.join(' '), /grove/); B.remember(st, 'note'); assert.equal(B.due(st), null);
  const [yo] = B.waiting(st); assert.equal(yo.name, 'Yohan'); const [fx, fy] = w.pois[0].stages[3]; assert(Math.hypot(yo.x - fx, yo.y - fy) < 4 && !W.BLOCKING.has(W.get(w, yo.x, yo.y)) && !w.triggers[W.key(yo.x, yo.y)] && !w.objs.some(o => o.block && o.x === yo.x && o.y === yo.y), 'Yohan stands by the fourth fight');
  assert.equal(J.goals(st, { map: 'world', x: 247, y: 280 })[0].name, R0.stages[3].name, 'the note points at the fourth fight');
  go(4); assert.equal(B.due(st), 'yohan'); assert.deepEqual(B.waiting(st), []); B.remember(st, 'yohan'); assert.equal(B.due(st), null); assert.deepEqual(B.followers(st), ['bobo', 'yohan']);
  assert(B.road.yohan.meet.every(([who, lines]) => B.people[who] && lines.length) && B.road.freed.every(([who]) => B.people[who]));
  go(5); assert(B.freeable(st) && !B.walking(st)); assert.equal(B.grantSummon(st), false, 'not a summon before Boggrin is out');
  B.remember(st, 'freed'); assert(B.walking(st), 'Boggrin fights on the walk home'); assert.deepEqual(B.followers(st), ['yohan'], 'Bobo stops walking: he is called now');
  assert.equal(B.grantSummon(st), true); assert.deepEqual(st.gear.pets, ['Bobo']); assert.equal(B.grantSummon(st), false, 'once');
  st.ws.keys['beat:rift'] = 1; assert(B.inside(st) && B.walking(st) && !B.inHall(st, 'yohan') && B.inHall(st, 'vex'), 'Yohan walks in with the hero; Vex is in the hall');
  B.remember(st, 'in'); assert(!B.walking(st), 'home: Boggrin is no longer a fighter'); assert.deepEqual(B.followers(st), []); assert(B.inHall(st, 'yohan'));
  assert.match(JSON.stringify(B.rescue.meeting), /Lucius, a Prince of Hell/); assert.equal(B.people.domminus.shop, 'bastion', 'Domminus keeps her table'); assert(!B.people.vex.shop && !B.keepers.vex);
  // a save that skipped ahead hears what it missed, in order; one that is past the cage hears nothing
  const late = state(); late.progress[R0.id] = 5; assert.equal(B.due(late), 'boboLate'); B.remember(late, 'bobo'); assert.equal(B.due(late), 'yohan', 'no note once the fourth fight is won'); B.remember(late, 'yohan'); assert.equal(B.due(late), null);
  const past = state({ 'bastion:freed': 1 }); past.progress[R0.id] = 5; assert.equal(B.due(past), null); assert.deepEqual(B.followers(past), []); assert.equal(B.grantSummon(past), true, 'but Bobo can be called');
  const old = state({ 'beat:rift': 1 }); old.progress[R0.id] = 5; assert.equal(B.due(old), null); assert(B.inHall(old, 'vex') && B.inHall(old, 'yohan')); assert.equal(B.grantSummon(old), false);
  // a hero who is one of them does not meet himself
  const asBobo = state({}, 'bobo'); asBobo.progress[R0.id] = 2; assert.equal(B.due(asBobo), null); asBobo.progress[R0.id] = 4; assert.equal(B.due(asBobo), 'yohan'); assert.deepEqual(B.spoken(asBobo, B.road.yohan.meet).map(r => r[0]), ['yohan', 'yohan', 'yohan']);
  const asYohan = state({}, 'yohan'); asYohan.progress[R0.id] = 3; assert(!B.yohanWaits(asYohan)); asYohan.progress[R0.id] = 4; assert.equal(B.due(asYohan), 'boboLate'); B.remember(asYohan, 'bobo'); assert.equal(B.due(asYohan), null); }

// ---- who leaves with the hero: one decision, stored as a plain string
{ const C = B.company, promised = hero => { const st = state({ 'beat:rift': 1, 'bastion:met': 1, 'bastion:promised': 1 }, hero); st.gear.pets.push('Chick', 'Bobo'); st.roster[0].gear.pet = 'Bobo'; return st; };
  assert.deepEqual(Object.keys(C.options), ['yohan', 'bobo']); assert(C.ask.length && Object.values(C.options).every(o => o.label && o.joins.includes('rg_vex') && o.lines.every(([who, l]) => B.people[who] && l.length)), 'Vex comes either way');
  const a = promised(); assert.deepEqual(B.companyOptions(a), ['yohan', 'bobo']); assert.deepEqual(B.companyPlan(a, 'yohan'), { choice: 'yohan', joins: ['rg_vex', 'yohan'], summon: true }); assert.equal(B.chosen(a), null, 'a plan changes nothing');
  assert.deepEqual(B.applyCompany(a, 'yohan').joins, ['rg_vex', 'yohan']); assert.equal(a.ws.keys['bastion:company'], 'yohan'); assert.deepEqual(a.gear.pets, ['Chick', 'Bobo'], 'option A keeps the Bobo summon'); assert.equal(a.roster[0].gear.pet, 'Bobo');
  assert.deepEqual(B.companyOptions(a), []); assert.equal(B.applyCompany(a, 'bobo'), null, 'it is made once'); assert.equal(B.chosen(a), 'yohan');
  const b = promised(); assert.deepEqual(B.applyCompany(b, 'bobo'), { choice: 'bobo', joins: ['rg_vex', 'bobo'], summon: false }); assert.equal(B.chosen(b), 'bobo'); assert.deepEqual(b.gear.pets, ['Chick'], 'option B: he cannot be both'); assert.equal(b.roster[0].gear.pet, null, 'and is taken off whoever carried him');
  assert.equal(B.grantSummon(Object.assign(b, { ws: { ...b.ws, keys: { ...b.ws.keys, 'bastion:freed': 1 } } })), false, 'he does not come back as a summon');
  b.recruited.push('rg_vex', 'bobo'); assert(!B.inHall(b, 'vex') && B.inHall(b, 'yohan'), 'Yohan stays in the hall'); assert.equal(B.applyCompany(b, 'nobody'), null);
  const none = promised(); none.gear.pets = []; none.roster[0].gear.pet = null; assert.deepEqual(B.applyCompany(none, 'yohan').joins, ['rg_vex', 'yohan']); assert.deepEqual(none.gear.pets, ['Bobo'], 'a save that never had the summon gets it with option A');
  // premade heroes: nobody joins twice
  const vex = promised('rg_vex'); assert.deepEqual(B.companyOptions(vex), ['yohan', 'bobo']); assert.deepEqual(B.companyPlan(vex, 'yohan').joins, ['yohan']); assert.deepEqual(B.companyPlan(vex, 'bobo').joins, ['bobo']); assert(!B.inHall(vex, 'vex'));
  const yo = promised('yohan'); assert.deepEqual(B.companyOptions(yo), ['yohan'], 'Yohan will not walk with Bobo: only the first is offered'); assert.deepEqual(B.applyCompany(yo, 'yohan'), { choice: 'yohan', joins: ['rg_vex'], summon: true }); assert.equal(B.applyCompany(promised('yohan'), 'bobo'), null);
  const bo = promised('bobo'); assert.deepEqual(B.companyOptions(bo), ['bobo']); assert.deepEqual(B.applyCompany(bo, 'bobo'), { choice: 'bobo', joins: ['rg_vex'], summon: false }); assert.deepEqual(bo.gear.pets, ['Chick'], 'Bobo is not his own summon');
  assert.equal(B.grantSummon(state({ 'bastion:freed': 1 }, 'bobo')), false);
  const unpromised = state({ 'beat:rift': 1, 'bastion:met': 1 }); assert.notEqual(B.goal(unpromised).name, 'Who comes with you');
  for (const st of [a, b, vex, yo, bo]) assert.deepEqual(JSON.parse(JSON.stringify(st)), st, 'plain save data'); }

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
console.log('ok    the Bastion: story order, the road to the cage, who leaves with the hero, 24 goods, the map, the way there and back, and the one nobody mentions');
