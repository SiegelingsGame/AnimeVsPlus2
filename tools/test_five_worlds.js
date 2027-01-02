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

let maps = 0; const everything = state(Object.fromEntries(F.worlds.flatMap(w => [...(w.metro || []).map(m => [`five:${w.key}:stop:${m[0]}`, 1]), ...w.level.steps.map(q => [`five:${w.key}:did:${q.k}`, 1])]))); // every stop stood at, every step done
for (const w of F.worlds) {
  assert(w.size[0] < 495 && w.size[1] < 550 && w.size[0] * w.size[1] > 30000, w.name + ' is smaller than the main world, and large enough for a long story');
  assert(w.caves.length >= 2 && Object.keys(w.rooms).length >= 6 && w.places.length >= 8, w.name + ' has places, caves and rooms');
  for (const id of F.idsOf(w)) {
    maps++; const m = W.getMap(id), walk = W.reachable({ ...m, objs: m.objs.filter(o => !/^gate:/.test(o.part || '')) }), // with every gate open; the trail below plays them shut
      near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].some(([a, b]) => walk.has(`${x + a},${y + b}`));
    assert.equal(m.id, id); assert(walk.has(`${m.spawn.x},${m.spawn.y}`), id + ': the player can stand where they arrive');
    for (const [at, to] of Object.entries(m.warps)) {
      const [x, y] = at.split(',').map(Number), there = W.getMap(to.to); assert(near(x, y), `${id}: the way to ${to.to} can be reached`);
      assert(!W.BLOCKING.has(W.get(there, to.x, to.y)) && !there.objs.some(o => o.block && o.x === to.x && o.y === to.y), `${id}: the way to ${to.to} ends on open ground`);
    }
    for (const n of m.npcs) assert(near(n.x, n.y), `${id}: ${n.name} can be talked to`);
    for (const o of m.objs) if (o.act) { assert(near(o.x, o.y), `${id}: ${o.act} ${o.part || ''} at ${o.x},${o.y} can be reached`); if (o.act === 'five' && /^look/.test(o.part)) assert(F.look(id, o.part)?.every(Boolean), `${id}: ${o.part} says something`); if (o.act === 'five' && /^(metro|lift)/.test(o.part)) for (const s of F[o.part.split(':')[0]](id, o.part.split(':')[1], everything)) { const q = W.getMap(s.to.to); assert(!W.BLOCKING.has(W.get(q, s.to.x, s.to.y)) && !q.objs.some(k => k.block && k.x === s.to.x && k.y === s.to.y), `${id}: ${s.label} is open ground`); } }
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
for (const p of w.places) F.step(s, id, ...p.at); assert(!F.goals(s, here).some(g => g.id.endsWith(':places')), 'all found'); assert.match(F.goal(s, here).name, /^Trail of /); assert.equal(F.goal(s, { map: 'world', x: 1, y: 1 }), null);

// ---- nobody else's names. The rosters of the old universes are the list of names to stay away from.
const taken = new Set(); (function walk(o) { if (typeof o === 'string') taken.add(o.toLowerCase()); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { Object.values(o).forEach(walk); } })([AVVS.cards.map(c => c.n), AVVS.universes, AVVS.titles.map(t => t.n), AVVS.pets.map(p => p.n)]);
taken.delete('jean'); // the owner's own House Instructor (docs/MAGIK_LORE.md): an ordinary first name that an old borrowed card also has
for (const c of AVVS.cards) if (c.u === 'Siegelings') taken.delete(c.n.toLowerCase()); // the owner's own creatures: they live in Ele, and are named there
assert(taken.size > 100); for (const w of F.worlds) for (const n of [...w.people.map(p => p[3]), ...w.places.map(p => p.name), ...w.caves.map(c => c.name)]) assert(!taken.has(String(n).toLowerCase()), `${w.name}: “${n}” is a name from the old rosters`);
for (const p of F.worlds.flatMap(w => w.people)) assert.notEqual(p[3].toLowerCase(), 'xia', 'she is never anywhere else');

// ---- gates: never two over the same road, and nothing unseen stops the player
for (const w of F.worlds) for (const id of F.idsOf(w)) { const m = W.getMap(id), seen = m.objs.filter(o => o.turn !== undefined).map(o => ({ X: o.x + (o.dx || 0), Y: o.y + (o.dz || 0), wide: +(/_(\d)$/.exec(o.key) || [])[1] || 0 })), gates = seen.filter(o => o.wide);
  gates.forEach((g, n) => gates.slice(n + 1).forEach(q => assert(Math.hypot(g.X - q.X, g.Y - q.Y) > 2, `${id}: two gates at ${g.X},${g.Y}`)));
  for (const o of m.objs) if (o.veil) assert(seen.some(q => Math.hypot(q.X - o.x, q.Y - o.y) < (q.wide ? q.wide / 2 + 1.2 : 1.7)), `${id}: something unseen at ${o.x},${o.y}`); }

// ---- the trail of each world, played by flood fill: every step can be reached when it is its turn and not before, every cave
// keeps what it holds behind a ward until its lever is thrown, and nothing stays shut at the end
function flood(m, state, from) { const seen = new Set(), key = (x, y) => x + ',' + y, shut = new Set(m.objs.filter(o => o.block && !(o.uid && F.gone(state, o.uid))).map(o => key(o.x, o.y)));
  for (const b of m.buildings || []) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) shut.add(key(x, y));
  const q = [from]; seen.add(key(...from)); const hits = new Set();
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const X = x + a, Y = y + b, k = key(X, Y); if (seen.has(k) || X < 0 || Y < 0 || X >= m.w || Y >= m.h) continue;
      if (shut.has(k)) { hits.add(k); continue; } if (m.warps[k]) { hits.add(k); continue; } if (W.BLOCKING.has(W.get(m, X, Y))) continue; seen.add(k); q.push([X, Y]); } }
  return { seen, hits, near: ([x, y]) => seen.has(key(x, y)) || hits.has(key(x, y)) }; }
const say = (ok, ...a) => assert(ok, a.join(' '));
for (const w of F.worlds) { const state = { ws: { keys: {} } }, out = W.getMap(F.idOf(w)); let n = 0;
  for (const s of w.level.steps) { const [kind, key] = s.on.includes(':') ? s.on.split(':') : ['', '']; const f = flood(out, state, [out.spawn.x, out.spawn.y]);
    // later steps must not be reachable yet
    for (const later of w.level.steps.slice(n + 1)) { const [k2, key2] = later.on.includes(':') ? later.on.split(':') : ['', '']; const at = k2 === 'cave' ? [w.caves.find(c => c.key === key2).door.x, w.caves.find(c => c.key === key2).door.y] : k2 ? null : out.five.at['step:' + later.k];
      const gated = w.level.steps.slice(n, w.level.steps.indexOf(later)).some(q => (q.opens || []).some(o => o === (k2 === 'cave' ? 'cave:' + key2 : 'place:' + later.on)));
      if (at && gated) { const door = k2 === 'cave'; const open = door ? !out.objs.some(o => o.x === at[0] && o.y === at[1] && o.block && !F.gone(state, o.uid)) && f.near(at) : f.seen.has(at.join(',')) || [[1,0],[-1,0],[0,1],[0,-1]].some(([a, b]) => f.seen.has((at[0] + a) + ',' + (at[1] + b))); say(!open, w.key, 'step', later.k, 'reachable before', s.k); } }
    if (kind === 'cave') { const c = w.caves.find(q => q.key === key), cm = W.getMap(F.idOf(w, 'cave', key)); say(f.near([c.door.x, c.door.y]) && !out.objs.some(o => o.x === c.door.x && o.y === c.door.y && o.block && !F.gone(state, o.uid)), w.key, 'cave door shut for', s.k);
      let g = flood(cm, state, [cm.spawn.x, cm.spawn.y]); const rel = cm.five.at['step:' + s.k], lev = cm.five.at['lever:' + key]; say(!g.near(rel), w.key, key, 'relic reachable before lever'); say(lev && g.near(lev), w.key, key, 'lever unreachable');
      say(F.use(state, cm.id, 'lever:' + key).opened, 'lever'); g = flood(cm, state, [cm.spawn.x, cm.spawn.y]); say(g.near(rel), w.key, key, 'relic unreachable after lever'); say(F.use(state, cm.id, 'step:' + s.k).opened, w.key, s.k, 'use'); }
    else if (kind === 'in') { const im = W.getMap(F.idOf(w, 'in', key)); const g = flood(im, state, [im.spawn.x, im.spawn.y]); say(g.near(im.five.at['step:' + s.k]), w.key, s.k, 'in room unreachable'); say(F.lift(F.idOf(w, 'in', 'lobby'), 'lobby', state).some(l => l.to.to === im.id), w.key, 'lift not open'); say(F.use(state, im.id, 'step:' + s.k).opened, 'use'); }
    else { const at = out.five.at['step:' + s.k]; say(f.near(at), w.key, 'step', s.k, 'unreachable in turn', at); const g = F.goals(state, { map: out.id, x: out.spawn.x, y: out.spawn.y }).find(q => q.id === `five:${w.key}`); say(g && g.targets[0].x === at[0], w.key, s.k, 'goal'); say(F.use(state, out.id, 'step:' + s.k).opened, 'use'); }
    n++; }
  say(F.trail(state, w).n === w.level.steps.length, w.key, 'not finished'); say(!out.objs.some(o => o.part?.startsWith('gate:') && !F.gone(state, o.uid)), w.key, 'gates left');
}

// ---- the scenes of the trails (js/five_scenes.js): every scene belongs to a step, every speaker and foe is in its cast, and a won fight pays
const FS = require(path.join(ROOT, 'js/five_scenes.js')), CLS = Object.keys(AVData.CLASSES), ELS = Object.keys(AVData.ELEMENTS);
for (const [key, scene] of Object.entries(FS.scenes)) {
  const [wk, sk] = key.split(':'), w = F.worlds.find(q => q.key === wk); assert(w?.level.steps.some(q => q.k === sk) || (sk === 'judgment' && w?.level.clock) || Object.values(w?.level.foes || {}).some(f => f.k === sk), key + ' is a step of a trail, or somebody to fight off it');
  (function walk(steps) { for (const [kind, ...a] of steps) {
    if (['enter', 'leave', 'spring'].includes(kind)) a.forEach(id => assert(scene.cast[id], `${key}: ${id} is in the cast`));
    if (kind === 'aside') assert(AVData.RECRUITS[a[0]]?.ranger && scene.cast[a[0]] && a[1], `${key}: ${a[0]} walks with you`);
    if (kind === 'say') assert(scene.cast[a[0]] && a[1], `${key}: ${a[0]} speaks`);
    if (kind === 'ask') { if (a[0]) assert(scene.cast[a[0]]); a.slice(2).forEach(([reply, then]) => { assert(reply); walk(then); }); }
    if (kind === 'act') { walk(a[1]); walk(a[2]); }
    if (kind === 'fight') { assert(a[0].length && a[1].length, key + ': a fight has foes and an ending'); for (const [id, cls, el] of a[0]) assert(scene.cast[id] && CLS.includes(cls) && ELS.includes(el), `${key}: ${id} can fight`); assert.equal(steps.at(-1)[0], 'fight', key + ': the fight ends its branch'); walk(a[1]); }
  } })(scene.steps);
  for (const [, name] of Object.values(scene.cast)) { assert(!taken.has(name.toLowerCase()), `${name} is nobody else's name`); assert.notEqual(name.toLowerCase(), 'xia'); }
}
assert(F.worlds[0].level.steps.every(q => FS.of('anchors', q.k)), 'every step in Ele is a scene');
// ---- Ele (the world keyed `anchors`): it is shown by that name, every named person is the owner's art or wears kit clothes, every partner Siegeling has a picture and stands by its person
{ const w = F.worlds[0], K = AVLpcKit, sw = (part, id) => K.swatches[part === 'hair' ? 'hair' : (K.materials[part] || {})[id]], named = n => /^(Squire |Lady |Sir |Raidlord |Scout |Smith |Warden )/.test(n) || ['Tweeg', 'Glacia', 'Mira'].includes(n) || / (Tinker|Gale|Cinderrest|Frostpine|Fernwhistle)$/.test(n);
  assert.equal(w.key, 'anchors'); assert.equal(w.name, 'Siegelings'); assert(!/Anchors|Junbari|Makdar|Blackwater|Hollow Oak|Ozhar|Karg|Gorun|\bSer\b/.test(JSON.stringify([w, Object.entries(FS.scenes).filter(([k]) => k.startsWith('anchors:'))])), 'nothing of the old world is left in it, and a Knight is Sir');
  const cast = [...w.people.map(p => p[3]), ...Object.entries(FS.scenes).filter(([k]) => k.startsWith('anchors:')).flatMap(([, sc]) => Object.values(sc.cast).map(c => c[1]))];
  // The owner's own people (sgp_<key>, tools/build_siegeling_people.py): whoever has owner art is drawn with it wherever they stand or fight, and has no kit clothes; everybody else named is dressed from the kit
  const P = AVSiegelingPeopleData, drawn = k => k.startsWith(P.prefix) && !!P.people[k.slice(P.prefix.length)], keyOf = n => [...w.people.filter(p => p[3] === n).map(p => p[4]), ...Object.entries(FS.scenes).filter(([k]) => k.startsWith('anchors:')).flatMap(([, sc]) => Object.values(sc.cast).filter(c => c[1] === n).map(c => c[0]))];
  const OWNER = { 'Squire Bob': 'bob', 'Lady Pyla': 'pyla', Glacia: 'glacia', 'Sir Airek': 'airek', Tweeg: 'tweeg', 'Squire Tessa': 'tessa', 'Squire Kellan': 'kellan', 'Squire Milo': 'milo', 'Squire Nia': 'nia', 'Medic Maddi': 'maddi', Raider: 'raider', 'Raid Captain': 'raider', 'Pip Fernwhistle': 'road_courier' }; // Pip, the hamlet's messenger, is drawn as the owner's road courier
  for (const [n, k] of Object.entries(OWNER)) { const keys = keyOf(n); assert(keys.length && keys.every(q => q === P.prefix + k), `${n} is drawn from the owner's art everywhere: ${keys}`); assert(!w.dressed[n], `${n} has no kit stand-in`); assert(fs.existsSync(path.join(ROOT, P.people[k].sheet)), `${n}'s sheet is there`); }
  for (const [k, sp] of Object.entries(P.people)) { assert(!/\bSer\b|ser-/i.test(k + sp.name), 'a Knight is Sir, and keys are neutral'); for (const st of ['idle', 'walk', 'attack', 'hurt', 'pose']) assert(Object.values(sp.states[st].by).every(([row, cols]) => row >= 0 && cols.length), `${k} can ${st}`); if (!sp.fixed) assert.deepEqual(['down', 'up', 'left', 'right'].filter(d => sp.states.walk.by[d]).length, 4, `${k} walks four ways`); }
  for (const p of w.people) if (p[4].startsWith(P.prefix)) assert(drawn(p[4]), `${p[3]}: ${p[4]} is one of the owner's people`);
  for (const f of Object.values(w.level.folk)) { const r = AVData.RECRUITS[f.id], n = r.name; if (OWNER[n]) assert.equal(r.sprite, P.prefix + OWNER[n], `${n} joins looking as the owner drew them`); else assert(w.dressed[n], `${n} joins in their kit clothes`); }
  { const bob = AVData.RECRUITS.el_bob; assert(!w.dressed['Squire Bob'] && !bob.look, 'Bob has no kit look, so no kit weapon'); assert(!/sword|blade/i.test(bob.blurb.replace('no sword', '') + JSON.stringify(bob.moves)), 'Bob carries no sword'); assert.deepEqual([bob.moves.basic[0], bob.moves.special[0]], ['Shield Practice', 'Pep Talk'], 'his two card moves'); }
  assert.equal(w.dressed['Smith Rowan'].weapon, 'club', 'the smith carries a hammer, not a shield and flail');
  assert(w.people.some(p => p[0] === 'sanctuary' && p[3] === 'Medic Maddi' && p[6] === 'rest'), 'Medic Maddi heals in Sanctuary City');
  for (const n of new Set(cast.filter(named))) assert(w.dressed[n] || OWNER[n], `${n} wears their own clothes`);
  for (const [n, look] of Object.entries(w.dressed)) { assert(cast.includes(n), `${n} is somebody of Ele`);
    for (const [part, v] of Object.entries(look)) if (part === 'colors') { for (const [slot, c] of Object.entries(v)) assert(slot === 'skin' ? K.swatches.body[c] : slot === 'eye' ? K.swatches.eye[c] : sw(slot, look[slot])?.[c], `${n}: ${slot} can be ${c}`); }
      else assert((K.options[part] || K[{ body: 'bodies', build: 'builds', height: 'heights' }[part]]).some(o => o.id === v), `${n}: ${part} ${v}`); }
  const sprites = new Set(Object.keys(AVSiegelingData.sprites).map(id => 'sg_' + id)), stills = new Set(Object.keys(AVSiegelingData.stills.at).map(id => 'sg_' + id)), out = W.getMap(F.idOf(w));
  // every Siegeling with a sheet is somewhere in Ele; a Legendary waits at its temple until that Sigil is won; a creature with one picture is only ever a figure
  { const seen = new Set([...w.people.map(p => p[4]), ...w.wild.map(r => 'sg_' + r[0]), ...Object.entries(FS.scenes).filter(([k]) => k.startsWith('anchors:')).flatMap(([, sc]) => Object.values(sc.cast).map(c => c[0]))]);
    for (const k of sprites) assert(seen.has(k), `${k} is somewhere in Ele`);
    for (const p of w.people) if (p[4].startsWith('sg_')) { assert(sprites.has(p[4]) || stills.has(p[4]), `${p[3]}: ${p[4]} has a picture`); if (stills.has(p[4])) assert(p[7]?.figure && p[7].wander === 0, `${p[3]} is a figure`); if (AVSiegelingData.sprites[p[4].slice(3)]?.legendary) assert(w.level.steps.some(q => q.k === p[7]?.late), `${p[3]} is met after its Sigil`); }
    for (const [k, sc] of Object.entries(FS.scenes)) if (k.startsWith('anchors:')) for (const [key] of Object.values(sc.cast)) assert(!stills.has(key), `${k}: nothing with one picture fights`);
    for (const id of AVSiegelingData.leftOut ? Object.keys(AVSiegelingData.leftOut) : []) assert(!sprites.has('sg_' + id) && !stills.has('sg_' + id), `${id} was left out`); }
  for (const f of Object.values(w.level.folk)) if (f.partner) { const pet = out.npcs.find(n => n.name === f.partner), who = out.npcs.find(n => n.folk === f.id); assert(pet && who && sprites.has(pet.key) && pet.partnerOf === f.id && !pet.folk && Math.hypot(pet.x - who.x, pet.y - who.y) < 3, `${f.partner} stands by its person`); assert.equal(!!pet.late, !!f.late); assert.equal(AVData.RECRUITS[f.id].summon?.n, AVSiegelingData.cards.find(c => 'sg_' + c.id === pet.key).n, 'and fights beside them'); }
  for (const [k, sc] of Object.entries(FS.scenes)) if (k.startsWith('anchors:')) for (const [key] of Object.values(sc.cast)) if (key.startsWith('sg_')) assert(sprites.has(key), `${k}: ${key} is a Siegeling`);
  assert(Object.values(FS.scenes).filter((sc, i) => Object.keys(FS.scenes)[i].startsWith('anchors:')).flatMap(sc => Object.values(sc.cast)).filter(c => c[0].startsWith('sg_')).length >= 8, 'Siegelings are in the scenes and fights');
  // Catching them is what the world is about (`wild`): every fighter is out there, the plain ones by the road in, a Legendary at its temple after its Sigil, and none behind a shut gate or ward.
  { const cards = AVSiegelingData.cards, byId = id => cards.find(c => c.id === id), E = AVEngine, W5 = AVData.WIN_SPIN, fresh = { ...state(), gear: { pets: [] } };
    assert.deepEqual(w.wild.map(r => r[0]).sort(), cards.map(c => c.id).sort(), 'every Siegeling that can fight can be won over');
    const met = F.idsOf(w).flatMap(id => W.getMap(id).npcs.filter(n => n.encounter).map(n => ({ id, n }))), key = 'five:anchors:wild:';
    assert.equal(met.length, w.wild.reduce((n, r) => n + r[2].length, 0)); assert.equal(new Set(met.map(q => q.n.id)).size, met.length);
    for (const { id, n } of met) { const m = W.getMap(id), legend = AVSiegelingData.sprites[n.key.slice(3)].legendary; assert(m.wilds && n.id.startsWith(key) && n.act === 'siegeling_wild' && E.cardById(n.encounter.card).u === 'Siegelings', n.id);
      assert.equal(!!legend, !!n.encounter.boss, n.id); assert.equal(!!legend, !!n.late, n.id); if (n.late) assert(w.level.steps.some(q => q.k === n.late));
      else assert(flood(m, fresh, [m.spawn.x, m.spawn.y]).near([n.x, n.y]), `${n.id} can be walked to from the first visit`); }
    const home = { map: out.id, x: out.spawn.x, y: out.spawn.y }; assert(met.filter(q => q.id === out.id && Math.hypot(q.n.x - home.x, q.n.y - home.y) < 24 && q.n.encounter.level <= 5).length >= 2, 'two plain ones by the road in');
    const g = F.goal(fresh, home); assert.equal(g.id, 'five:anchors:wild'); assert.match(g.step, /^0 of 21 .*nearest: /); assert(J.route(J.followed(fresh, home), home, fresh), 'and the way to the nearest is shown');
    const first = g.targets[0].label; F.bond(fresh, w, first); assert.equal(F.bonds(fresh, w).have, 1); assert.notEqual(F.goal(fresh, home).targets[0].label, first, 'then the next kind'); assert.match(F.bondLine(fresh, out.id), /^1 of 21 /); assert.equal(F.bondLine(fresh, 'five:magik'), '');
    fresh.roster.push({ card: 'Draco', universe: 'Siegelings' }); fresh.gear.pets.push('Cacty'); assert.equal(F.bonds(fresh, w).have, new Set([first, 'Draco', 'Cacty']).size, 'a fighter and a summon both count');
    for (const c of cards) if (!AVSiegelingData.sprites[c.id].legendary) F.bond(fresh, w, c.n); const t = F.goal(fresh, home); assert.equal(t.id, 'five:anchors', 'a Legendary is not asked for before its Sigil');
    fresh.ws.keys['five:anchors:did:horn'] = 1; const d = F.goal(fresh, home); assert.equal(d.targets[0].label, 'Pylord'); assert.equal(d.targets[1].map, out.id, 'the way into its temple'); assert(J.route(d, home, fresh));
    for (const c of cards) F.bond(fresh, w, c.n); assert(!F.goals(fresh, home).some(q => q.id.endsWith(':wild')), 'all of them: the goal is done'); assert(JSON.parse(JSON.stringify(fresh.ws.keys))['five:anchors:bond:Draco'], 'saved as plain data');
    assert(W5.zones.includes('siegeling')); const a = E.cardSummon('Draco', 5), b = E.cardSummon('Pylord', 20); assert.equal(a.n, 'Draco', 'a summon keeps its own name'); assert.equal(E.cardSummon('Squire Bud', 5).n, 'Squire Bud'); assert(a.attack && b.p > a.p * 2, 'and a Legendary answers harder'); assert.match(E.cardSummon('Pikachu', 5)?.n || 'Pikachu Bud', / Bud$|^Pikachu/);
    for (const words of Object.values(W5.words)) for (const k of Object.keys(words)) assert(k === 'full' || k in W5.words.default || k === 'labels', k); }
  assert.deepEqual(Object.values(w.level.folk).map(f => AVData.RECRUITS[f.id].trait).sort(), [...Array(5).fill('bonded'), ...Array(5).fill('linkChain')], 'the world keeps Bonded and Link Chain, five each'); }
// ---- Super City: the ten kinds, the owner's players and villains, and the fights off the trail
{ const w = F.worlds.find(q => q.key === 'supercity'), K = AVLpcKit, sw = (part, id) => K.swatches[part === 'hair' ? 'hair' : (K.materials[part] || {})[id]], L = w.level, out = W.getMap(F.idOf(w)), R = AVData.RECRUITS;
  const mine = Object.entries(FS.scenes).filter(([k]) => k.startsWith('supercity:')), text = JSON.stringify([w, mine, Object.values(R).filter(r => r.world === 'supercity')]);
  assert.deepEqual(w.kinds.map(q => q.name), ['Nova', 'Titan', 'Velocity', 'Shapeshifter', 'Infernalist', 'Mindbreaker', 'Specter', 'Iron Fist', 'Tinker', 'Celestial'], 'the owner\'s ten kinds, in the owner\'s order');
  for (const q of w.kinds) { assert(q.key && q.text && !/\.$/.test(q.text)); assert(w.looks.board.join(' ').includes(q.name), q.name + ' is on the Accord screen'); assert.equal(F.kind(w, q.key), q); }
  assert.equal(F.kind(w, 'nobody'), null); assert.equal(F.kind(F.worlds[0], 'nova'), null, 'only Super City has kinds'); assert.equal(F.kindLine(w, 'Bubba Hogweed', 'infernalist'), 'Bubba Hogweed. Kind: Infernalist. Draws power from infernal realms: chaos and corruption.'); assert.equal(F.kindLine(w, 'Sergeant Cole', undefined), null);
  const folk = Object.entries(L.folk); assert.equal(folk.length, 10, 'ten people can come out');
  for (const [name, f] of folk) { const r = R[f.id]; assert(r && r.name === name && r.world === 'supercity' && out.npcs.concat(F.idsOf(w).flatMap(id => W.getMap(id).npcs)).some(n => n.folk === f.id), name + ' stands somewhere and has a row'); assert(r.kind === undefined || F.kind(w, r.kind), name + ': a kind of the ten'); assert(w.dressed[name], name + ' wears their own clothes'); }
  assert.deepEqual(folk.filter(([, f]) => !R[f.id].kind).map(([n]) => n), ['Sergeant Cole'], 'everybody with a power has a kind'); assert.equal(R.sc_bubba.kind, 'infernalist', 'the owner gave Bubba his');
  for (const id of ['sc_dot', 'sc_gus', 'sc_uri']) assert(!R[id], id + ' made way for the owner\'s players'); assert(!/\bDot\b|\bGus\b|Stoker Uri/.test(text), 'and is named nowhere');
  for (const id of ['sc_bubba', 'sc_zinova', 'sc_croe']) { const m = R[id].moves; assert(m && ['basic', 'special', 'ultimate'].every(s => m[s]?.[0] && AVData.ELEMENTS[m[s][2]]), id + ' has three moves of their own'); }
  assert.deepEqual(folk.map(([, f]) => R[f.id].trait).sort(), [...Array(5).fill('lastStand'), ...Array(5).fill('rival')], 'the world keeps Rival and Last Stand, five each');
  // Bubba's story once quoted a film. None of its names or lines are in the game.
  assert(!/Forrest|Gump|Run, Bubba|Shrimp Shack|Lieutenant Dan|Box of Chocolates|Jenny Toxic’s Tonic|stupid is as|Bubba Gump/i.test(text + fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8')), 'Bubba\'s moves have their own names');
  for (const [n, look] of Object.entries(w.dressed)) { assert(L.folk[n] || L.foes[n], n + ' is somebody of Super City');
    for (const [part, v] of Object.entries(look)) if (part === 'colors') { for (const [slot, c] of Object.entries(v)) assert(slot === 'skin' ? K.swatches.body[c] : slot === 'eye' ? K.swatches.eye[c] : sw(slot, look[slot])?.[c], `${n}: ${slot} can be ${c}`); }
      else assert((K.options[part] || K[{ body: 'bodies', build: 'builds', height: 'heights' }[part]]).some(o => o.id === v), `${n}: ${part} ${v}`); }
  const foes = Object.entries(L.foes); assert(foes.filter(([, f]) => !f.hero).length > foes.filter(([, f]) => f.hero).length, 'more villains than heroes');
  for (const [name, f] of foes) { assert(F.kind(w, f.kind) && w.dressed[name], name + ' has a kind and a look'); const sc = FS.of('supercity', f.k || f.step), said = JSON.stringify(sc.steps); assert(sc && Object.values(sc.cast).some(c => c[1] === name), name + ' is in a scene'); assert(said.toLowerCase().includes('kind: ' + F.kind(w, f.kind).name.toLowerCase()), name + ': the scene says the kind');
    if (!f.k) { assert(L.steps.some(q => q.k === f.step)); continue; }
    const npc = out.npcs.find(q => q.name === name); assert(npc && npc.act === 'five' && npc.part === 'foe:' + f.k && npc.foe === f.k && !npc.wander && !npc.folk, name + ' stands on the map, and stands still'); assert(said.includes('"fight"') && (f.leaves || f.again?.length) && f.gold > 0);
    assert(!f.after || L.steps.some(q => q.k === f.after)); assert(!f.needs || Object.values(L.folk).some(q => q.id === f.needs)); assert(!L.steps.some(q => q.k === f.k), 'not a step of the trail');
    const st = { ws: { keys: {} } }, walking = f.needs ? [f.needs] : []; assert.equal(F.foe(st, w, f.k, walking).status, f.after ? 'wait' : 'ready'); if (f.after) st.ws.keys[`five:supercity:did:${f.after}`] = 1; assert.equal(F.foe(st, w, f.k, walking).status, 'ready'); if (f.needs) assert.equal(F.foe(st, w, f.k, []).status, 'wait', name + ' only fights when ' + f.needs + ' walks with you');
    const was = F.trail(st, w).n, r = F.use(st, out.id, 'foe:' + f.k); assert(r.opened && r.gold === f.gold); assert.equal(F.foe(st, w, f.k, walking).status, 'done'); assert.equal(F.use(st, out.id, 'foe:' + f.k).opened, undefined, 'paid once'); assert.equal(F.trail(st, w).n, was, 'the trail is not moved by it'); assert(JSON.stringify(st)); }
  assert.equal(F.foe({ ws: { keys: {} } }, w, 'nobody'), null); assert.deepEqual(L.steps.map(q => q.k), ['mark', 'fog', 'bout', 'card', 'end'], 'the trail itself is as it was'); }
// the brand's ten days in Sinners: they start with the branding, a day is so many tiles or a night's rest, judgment comes after the last and buys a day, and the trail's end stops it
{ const w = F.worlds.find(q => q.key === 'sinners'), C = w.level.clock, st = { ws: { keys: {} } }, id = F.idOf(w), did = k => { st.ws.keys[`five:sinners:did:${k}`] = 1; };
  assert(FS.of('sinners', 'judgment') && [C.from, C.until].every(k => w.level.steps.some(q => q.k === k)));
  assert.equal(F.clock(st, w), null); assert.equal(F.tick(st, id), null, 'no clock before the brand'); did(C.from); assert.deepEqual(F.clock(st, w), { day: 1, days: 10, left: 9, late: 0, due: false });
  for (let n = 1; n < C.tiles; n++) assert.equal(F.tick(st, id), null); assert(F.tick(st, id).turned); assert.equal(F.clock(st, w).day, 2); assert.equal(F.tick(st, 'town:0'), null, 'only in Celesto');
  assert(F.rest(st, F.idOf(w, 'cave', 'rows')).turned); assert.equal(F.clock(st, w).day, 3, 'a rest costs a day, underground too');
  let last; for (let n = 0; n < C.tiles * 8; n++) { const t = F.tick(st, id); if (t) last = t; } assert(last.judgment && last.late === 1 && !last.due, 'judgment comes once'); assert.equal(F.clock(st, w).left, 0, 'and a day follows it');
  assert.equal(F.use(st, id, 'clock:judgment').gold, C.gold); for (let n = 0; n < C.tiles; n++) last = F.tick(st, id) || last; assert.equal(last.late, 2, 'then again a day later');
  did(C.until); assert.equal(F.clock(st, w), null, 'paid: the clock stops'); assert(JSON.stringify(st)); }
// everybody who is freed joins, one at a time, and nobody speaks as a companion before they have joined
for (const w of F.worlds) { const joined = []; for (const q of w.level.steps) { const sc = FS.of(w.key, q.k); if (!sc) continue; const text = JSON.stringify(sc.steps); for (const [, who] of text.matchAll(/\["aside","(\w+)"/g)) assert(joined.includes(who), `${w.key}:${q.k}: ${who} has joined already`);
  if (sc.joins) { assert.equal(typeof sc.joins, 'string', 'one at a time'); assert(AVData.RECRUITS[sc.joins]?.ranger && sc.cast[sc.joins] && !joined.includes(sc.joins)); joined.push(sc.joins); } }
  if (w.level.steps.every(q => FS.of(w.key, q.k))) assert.deepEqual(joined.map(id => AVData.RECRUITS[id].name).sort(), [...B.worlds.find(b => b.key === w.key).rangers].sort(), w.name + ': both Rangers come along'); }
{ const st = state(), id = F.idOf(F.worlds[0]); assert.equal(F.status(st, id, 'step:mark'), 'next'); assert.equal(F.status(st, id, 'step:bell'), 'early'); assert.equal(F.use(st, id, 'step:bell').opened, undefined);
  const r = F.use(st, id, 'step:mark'); assert(r.opened && r.gold > 0); assert.equal(F.status(st, id, 'step:mark'), 'done'); assert.equal(F.use(st, id, 'step:mark').opened, undefined, 'only once'); assert.deepEqual(F.progress(st, 'anchors'), { done: 1, of: 6 });
  assert.equal(F.gone(st, 'five:anchors:gate:mark:1'), true); assert.equal(F.gone(st, 'five:anchors:gate:horn:3'), false); assert.equal(F.gone(st, 'five:anchors:chest:0'), undefined); assert.equal(F.gone(st, 'ore:1'), undefined);
  const sc = F.worlds[2], cid = F.idOf(sc); assert.equal(F.metro(cid, 'crossing', st).length, 0, 'the metro knows only the stops you have stood at'); F.metro(cid, 'skybreak', st); assert.deepEqual(F.metro(cid, 'pit', st).map(q => q.label).sort(), ['Grand Crossing', 'Pinnacle']);
  assert(!F.lift(F.idOf(sc, 'in', 'lobby'), 'lobby', st).some(l => /120/.test(l.label)), 'floor 120 wants the key card'); }
console.log(`ok    five worlds: ${maps} maps, all reachable; ${F.worlds.reduce((n, w) => n + w.level.steps.length, 0)} trail steps played`);
