#!/usr/bin/env node
/* Earned affinities + Blitz unlock. Run: node tools/test_affinity.js */
const path = require('path');
for (const f of ['data.js', 'vs_data.js', 'creature_summons.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '../js', f));
const D = globalThis.AVData, E = globalThis.AVEngine;
let fails = 0;
const ok = (cond, name) => { if (!cond) fails++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`); };
E.seed(3);

// Created characters start neutral; card fighters keep database affinities.
const hero = E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', level: 10 });
ok(hero.affinity && hero.affinity.weak.length === 0, 'created character starts with no affinities');
const card = E.findCard('Aatrox') && E.createCharacter({ name: 'Aatrox', cls: 'FIGHTER', element: 'DARK', level: 10, card: E.findCard('Aatrox') });
ok(!card || !card.affinity, 'card fighter has no earned-affinity record');

// A critical hit can leave a created character weak to the element.
const foe = E.makeEnemy({ name: 'Foe', cls: 'FIGHTER', element: 'ICE' }, 10);
const me = E.makeUnit(hero, 'party');
const B = E.newBattle([me], [foe]);
const saved = D.AFFINITY.weakChance; D.AFFINITY.weakChance = 1;
me.barrier = me.parry = me.shield = 0; foe.critStrikes = 1; foe.stamina = 100;
E.act(B, foe, 'basic', me.uid);
D.AFFINITY.weakChance = saved;
const el = foe.moves.basic.element;
ok(me.weak.includes(el) && me.grow.weak.includes(el), `crit leaves the hero weak to ${el}`);
let ev = E.recordAffinity(hero, me);
ok(hero.affinity.weak.includes(el) && ev.some(e => e.kind === 'weak'), 'recordAffinity saves the new weakness');

// Prices grow with each fix; resistance costs more.
const rm = E.affinityCost(hero, 'remove'), rs = E.affinityCost(hero, 'resist');
ok(rs === rm * D.AFFINITY.resistMult, `resistance costs ${D.AFFINITY.resistMult}x removal (${rm} vs ${rs})`);
ok(E.trainAffinity(hero, el, 'resist') === rs && hero.affinity.resist.includes(el) && !hero.affinity.weak.includes(el), 'weakness trained into a resistance');
ok(E.affinityCost(hero, 'remove') > rm, 'the next fix costs more');
ok(E.trainAffinity(hero, 'WATER', 'remove') === 0, 'cannot remove a weakness you do not have');

// Resisted damage upgrades to immunity; blocked damage unlocks Repel/Absorb.
const need = D.AFFINITY.immunityDamage(hero.level);
ev = E.recordAffinity(hero, { grow: { weak: [], resisted: { [el]: need - 1 }, blocked: {} } });
ok(hero.affinity.resist.includes(el) && ev[0].kind === 'progress', 'resistance progress below the threshold');
ev = E.recordAffinity(hero, { grow: { weak: [], resisted: { [el]: 1 }, blocked: {} } });
ok(hero.affinity.immune.includes(el) && ev[0].kind === 'immune', 'resistance becomes immunity');
const u2 = E.makeUnit(hero, 'party');
ok(u2.immune.includes(el), 'battle unit carries the immunity');
ev = E.recordAffinity(hero, { grow: { weak: [], resisted: {}, blocked: { [el]: D.AFFINITY.finalDamage(hero.level) } } });
ok(hero.affinity.choose.includes(el) && ev[0].kind === 'choose', 'immunity mastered: choice unlocked');
ok(E.chooseAffinity(hero, el, 'absorb') && hero.affinity.absorb.includes(el) && !hero.affinity.immune.includes(el), 'chose Absorb');

// Blitz unlocks after the first Focus (Assassins from the start).
const f = E.makeUnit(E.createCharacter({ name: 'F', cls: 'FIGHTER', element: 'FIRE', level: 10 }), 'party');
const a = E.makeUnit(E.createCharacter({ name: 'A', cls: 'ASSASSIN', element: 'FIRE', level: 10 }), 'party');
const B2 = E.newBattle([f, a], [E.makeEnemy({ name: 'X', cls: 'FIGHTER', element: 'ICE' }, 10)]);
f.stamina = 40; a.stamina = 40;
const blitz = u => E.actionList(B2, u).find(x => x.action === 'blitz');
ok(!blitz(f).enabled && blitz(f).requiresFocus, 'Fighter cannot Blitz before focusing');
ok(blitz(a).enabled, 'Assassin can Blitz from the start');
f.focusCount = 1;
ok(blitz(f).enabled && !blitz(f).requiresFocus, 'Fighter can Blitz after the first Focus');

const low = E.makeUnit(E.createCharacter({ name: 'L', cls: 'ASSASSIN', element: 'FIRE', level: D.RESOLVE_UNLOCK - 1 }), 'party');
const B3 = E.newBattle([low], [E.makeEnemy({ name: 'X', cls: 'FIGHTER', element: 'ICE' }, 3)]);
low.focusCount = 1; low.stamina = 30;
const la = E.actionList(B3, low);
ok(la.find(x => x.action === 'blitz').requiresLevel && !la.find(x => x.action === 'blitz').enabled, `Blitz locked below Lv ${D.RESOLVE_UNLOCK} (even for Assassins)`);
ok(la.find(x => x.action === 'resolve').requiresLevel && !la.find(x => x.action === 'resolve').enabled, `Resolve locked below Lv ${D.RESOLVE_UNLOCK}`);
f.stamina = 30; const atkBefore = f.atk, turns = B2.turn;
const r = E.act(B2, f, 'blitz');
ok(r.ok && !r.keepTurn && f.stamina === D.FOCUS_RECOVERY && f.atk > atkBefore, 'Blitz focuses at once, raises ATK and ends the turn (without losing the next)');

console.log(fails ? `\n${fails} check(s) failed` : '\nall affinity checks passed');
process.exit(fails ? 1 : 0);
