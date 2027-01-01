#!/usr/bin/env node
// Select A Premade offers the people who can be recruited (AVData.PREMADES, AVEngine.heroFromRecruit): fifty, ten a world,
// each a whole hero at the premade level with their own moves, trait and look. The old cast stays one value away.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'); global.window = global;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const D = AVData, E = AVEngine, TR = AVTraits, F = AVFiveWorlds, W = AVWorld, R = D.RECRUITS;

assert.equal(D.PREMADES.source, 'recruits', 'the picker offers the recruits for now');
const ids = D.premadeRecruits(), worlds = D.PREMADES.worlds;
assert.equal(ids.length, 50); assert.deepEqual(worlds, ['anchors', 'magik', 'supercity', 'sinners', 'rifters']);
for (const key of worlds) {
  const mine = ids.filter(id => R[id].world === key), w = F.worlds.find(x => x.key === key);
  assert.equal(mine.length, 10, `${key}: ten heroes`); assert(w && w.name, `${key} is a world`); assert(D.PREMADES.colors[key]?.length === 3, `${key} has tile colours`);
  assert.equal(new Set(mine.map(id => E.recruitTrait(id))).size, 2, `${key}: two traits`);
  assert(mine.every(id => R[id].universe === w.name), `${key}: its people belong to ${w.name}`);
}
assert(ids.filter(id => R[id].world === 'anchors').every(id => id.startsWith('el_')), 'Siegelings (key anchors) is the el_ people');
assert(ids.every(id => !R[id].ranger), 'no Rangers');
for (const old of ['kaede', 'brakk', 'lumi', 'riko', 'vex', 'garrow', 'onimaru', 'seren', 'tessa']) assert(!ids.includes(old), `${old} is not offered`);
console.log('ok    fifty premade heroes, ten in each of the five worlds, two traits a world');

E.seed(7);
for (const id of ids) {
  const def = R[id], gear = { title: 'Starter', arm: 'Stock', pet: null, talisman: null }, h = E.heroFromRecruit(id, { gear });
  assert.equal(h.name, def.name); assert.equal(h.cls, def.cls); assert.equal(h.element, def.element); assert.equal(h.universe, def.universe);
  assert.equal(h.isHero, true); assert.equal(h.recruitId, id); assert.equal(h.level, D.PREMADE_LEVEL); assert.equal(h.xp, 0); assert(!h.unboundStarter, `${id} is not an Unbound starter`);
  assert.deepEqual(h.gear, gear); assert(!h.pendingChoices?.length, `${id}: nothing is left to choose`);
  const moves = ['basic', 'special', 'ultimate'].map(slot => h.moves.find(m => m.id === h.equipped[slot]));
  assert(moves.every(m => m && m.name && D.ELEMENTS[m.element] && m.ap > 0), `${id}: three moves`); assert(h.moves.find(m => m.id === h.equipped.enhancer), `${id}: an enhancer`);
  if (def.moves) assert.deepEqual(moves.map(m => m.name), [def.moves.basic[0], def.moves.special[0], def.moves.ultimate[0]], `${id}: their own three moves`);
  const trait = TR.NEW_TRAITS[h.testTrait]; assert(trait, `${id}: a trait that exists`);
  assert.equal(h.testTrait.replace(/\s+/g, '').toLowerCase(), def.trait.toLowerCase(), `${id}: the right trait`);
  const u = E.makeUnit(h, 'party'); assert.equal(u.universe, h.testTrait, `${id}: the trait works in battle`); assert(u.maxHp > 0);
  assert.equal(h.sprite, def.sprite);
  const look = E.recruitLook(id);
  if (look) { assert.deepEqual(h.look, look); assert.notEqual(h.look, look, 'a copy, not the table row'); assert.equal(h.spriteMode, 'custom'); } else assert(!h.look);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(h)), 'plain data');
}
const ele = ids.filter(id => R[id].world === 'anchors');
assert.deepEqual(ele.filter(id => R[id].sprite.startsWith('sgp_')).length, 6, 'six of Siegelings wear the owner’s art'); assert(ele.filter(id => !R[id].sprite.startsWith('sgp_')).every(id => E.recruitLook(id)), 'the other four wear their own clothes');
const plain = ids.filter(id => !E.recruitLook(id) && !R[id].sprite.startsWith('sgp_'));
assert.deepEqual(plain, ['mk_joce', 'mk_marcis', 'rf_zahra', 'rf_rowan', 'rf_bianca'], 'who still wears a stand-in sprite');
assert.equal(E.heroFromRecruit('nobody'), null);
console.log('ok    each builds a hero at the premade level: three moves, enhancer, working trait, own sprite or clothes');

// A Squire's partner stands by them in Ele, and leaves with them: the world takes both away once the Squire is in `recruited`.
{ const w = F.worlds.find(x => x.key === 'anchors'), all = F.idsOf(w).flatMap(id => W.getMap(id).npcs);
  assert(all.some(n => n.folk === 'el_bob'), 'Squire Bob stands in Ele'); assert(all.some(n => n.partnerOf === 'el_bob'), 'with his partner');
  assert(D.RECRUITS.el_bob.summon, 'who fights beside him'); }
// The switch: the old cast is untouched and one value away.
assert(AVVS.cards.length > 1000); assert(D.START_CARDS.premade.cards.line.includes('universes') && D.START_CARDS.premade.cards.trio.length === 3);
assert(D.START_CARDS.premade.line.includes('worlds') && D.START_CARDS.premade.trio.every(a => a.key.startsWith('sgp_')));
console.log('Premade recruits passed.');
