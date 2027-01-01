#!/usr/bin/env node
// Bobo the summon (js/bastion.js `company.pet`, AVData.SUMMON_MIX, AVEngine doSummon): his hit is the caller's own Basic and Special
// fused into one Draconic strike at a share of their power. Seeded, so the numbers are the reference for the Godot port.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const D = AVData, E = AVEngine, B = AVBastion, pet = B.company.pet;

assert.equal(pet.n, 'Bobo'); assert.equal(pet.ty, 'DRACONIC'); assert(pet.mix && pet.attack && pet.av === false, 'a Draconic summon that mixes, never a random drop');
assert.equal(E.findPet('Bobo'), AVVS.pets.find(p => p.n === 'Bobo'), 'owned by name, like any summon'); assert(D.SUMMON_MIX.share > 0 && D.SUMMON_MIX.share < 1);

/** One fighter with Bobo equipped against one sturdy foe; `resolved` so a non-Summoner may call him. */
function fight(cls, element, seed, tweak) {
  E.seed(seed);
  const hero = E.createCharacter({ name: 'Nara', cls, element, level: 8, gear: { title: null, arm: null, pet: 'Bobo' } });
  const me = E.makeUnit(hero, 'party'), foe = E.makeUnit(E.createCharacter({ name: 'Post', cls: 'TANK', element: 'EARTH', level: 8 }), 'enemy');
  foe.hp = foe.maxHp = 1e6; foe.shield = foe.barrier = foe.parry = 0; me.resolved = true; if (tweak) tweak(me, foe);
  const battle = E.newBattle([me], [foe]); me.resolved = true; me.summonUses = 1;
  return { battle, me, foe, hero };
}
const hit = b => b.log.map(l => l.text || l).find(t => /Mixed Breath .*fixed damage/.test(t));
// what the hit itself dealt, read from its log line: the fused elements' own effects (burn, a share of HP) come after it
const dealtBy = b => +hit(b).match(/for ([\d,]+) fixed damage/)[1].replace(/,/g, '');

{ const { battle, me, foe } = fight('FIGHTER', 'FIRE', 11), basic = me.moves.basic, special = me.moves.special;
  assert(me.summon && me.summon.mix && me.summon.name === 'Bobo'); assert(basic && special, 'level 8 has both moves');
  let tries = 0, line;
  // a Draconic hit rolls to hit: take the first seed that neither misses nor crits, so the number is the plain share
  E.act(battle, me, 'summon', foe.uid); line = hit(battle);
  for (let seed = 12; (!line || /CRITICALLY/.test(line)) && tries++ < 20; seed++) { const f = fight('FIGHTER', 'FIRE', seed); E.act(f.battle, f.me, 'summon', f.foe.uid); line = hit(f.battle); if (line && !/CRITICALLY/.test(line)) { Object.assign(battle, { probe: f }); break; } }
  const f = battle.probe || { battle, me, foe }, dealt = dealtBy(f.battle), want = Math.round((f.me.moves.basic.ap + f.me.moves.special.ap) * D.SUMMON_MIX.share);
  assert(line, 'the mixed hit is logged'); assert.equal(dealt, want, `fixed damage = share × (Basic ${f.me.moves.basic.ap} + Special ${f.me.moves.special.ap})`);
  assert.match(line, new RegExp(`\\(${f.me.moves.basic.element} \\+ ${f.me.moves.special.element}\\)`), 'it names the two elements it mixed');
  assert.equal(f.me.summonUses, 0, 'the usual one call');
  assert(f.battle.anims.some(a => a.type === 'summon' && a.element === 'DRACONIC' && a.name === 'Mixed Breath'), 'the renderer is told through the summon anim');
  console.log(`ok    Bobo mixes ${f.me.moves.basic.element} + ${f.me.moves.special.element}: ${dealt} fixed damage = ${D.SUMMON_MIX.share} × (${f.me.moves.basic.ap} + ${f.me.moves.special.ap})`); }

// the same seed gives the same battle: plain, reproducible state
{ const run = () => { const f = fight('MAGE', 'ICE', 5); E.act(f.battle, f.me, 'summon', f.foe.uid); return [f.foe.hp, f.battle.log.length]; }; assert.deepEqual(run(), run()); }

// a Summoner may call him without Resolve, twice, and at 1.5× the share
{ const f = fight('SUMMONER', 'DARK', 3, me => { me.resolved = false; }); f.me.resolved = false; f.me.summonUses = 2;
  let n = 0; for (let seed = 3; seed < 40 && !n; seed++) { const g = fight('SUMMONER', 'DARK', seed); g.me.summonUses = 2; E.act(g.battle, g.me, 'summon', g.foe.uid); const line = hit(g.battle);
    if (line && !/CRITICALLY/.test(line)) { n = 1; assert.equal(dealtBy(g.battle), Math.round((g.me.moves.basic.ap + g.me.moves.special.ap) * D.SUMMON_MIX.share * 1.5)); assert.equal(g.me.summonUses, 1); } }
  assert(n, 'a plain hit was found'); }

// a stored Critical Strike and a Reckless source stay the caller's own: the summon neither spends the one nor pays for the other
{ let seen = 0; for (let seed = 1; seed < 40 && !seen; seed++) { const f = fight('FIGHTER', 'RECKLESS', seed, me => { me.critStrikes = 2; }); f.me.critStrikes = 2; const hp = f.me.hp; E.act(f.battle, f.me, 'summon', f.foe.uid);
    if (hit(f.battle)) { seen = 1; assert.equal(f.me.critStrikes, 2); assert.equal(f.me.hp, hp, 'no recoil from a summon'); assert(!f.me.recover, 'and no turn lost'); assert(f.me.moves.basic.element === 'RECKLESS' || f.me.moves.special?.element === 'RECKLESS', 'a Reckless move was in the mix'); } } assert(seen); }

// before the Special is learned he mixes the Basic alone
{ let seen = 0; for (let seed = 1; seed < 40 && !seen; seed++) { E.seed(seed); const hero = E.createCharacter({ name: 'Pip', cls: 'SUMMONER', element: 'FIRE', level: 2, gear: { title: null, arm: null, pet: 'Bobo' } });
    const me = E.makeUnit(hero, 'party'), foe = E.makeUnit(E.createCharacter({ name: 'Post', cls: 'TANK', element: 'EARTH', level: 2 }), 'enemy'); foe.hp = foe.maxHp = 1e6; foe.shield = foe.barrier = foe.parry = 0;
    const battle = E.newBattle([me], [foe]); assert(!me.moves.special); me.summonUses = 2; E.act(battle, me, 'summon', foe.uid); const line = hit(battle);
    if (line && !/CRITICALLY/.test(line)) { seen = 1; assert.equal(dealtBy(battle), Math.round(me.moves.basic.ap * D.SUMMON_MIX.share * 1.5)); } } assert(seen); }

// an ordinary summon is untouched by the new path
{ const f = fight('FIGHTER', 'FIRE', 9); f.me.summon = { name: 'Chick', ability: 'Peck', power: 40, type: 'PHYSICAL', universe: 'Unbound', attack: true }; f.me.summonUses = 1; E.act(f.battle, f.me, 'summon', f.foe.uid);
  assert(!hit(f.battle)); assert(f.battle.log.some(l => /summons Chick/.test(l.text || l))); }
console.log('ok    Bobo the summon: share of Basic + Special as one Draconic hit, seeded, Summoner boost, no Special yet, and the caller keeps their crits');
