#!/usr/bin/env node
/* Running from an ambush: the chance follows Speed, failed tries help, a failure spends the turn, and only the first story battle asks for it. */
const assert = require('node:assert/strict');
global.window = global; for (const f of ['data', 'vs_data', 'traits', 'engine']) require(`../js/${f}.js`);
const D = AVData, E = AVEngine, at = spd => [{ spd }], pct = (a, b, t) => Math.round(100 * E.runChance(at(a), at(b), t));
assert.equal(pct(50, 50), 50); assert.equal(pct(100, 50), 90); assert.equal(pct(25, 50), 10); assert.equal(pct(50, 50, 2), 70);
assert.equal(pct(900, 10), 95, 'never certain'); assert.equal(pct(1, 200), 10, 'never hopeless');
for (let s = 20; s < 90; s++) assert(E.runChance(at(s + 1), at(50)) >= E.runChance(at(s), at(50)), 'faster is never worse');
assert.deepEqual(D.REGIONS.flatMap(r => r.stages).filter(s => s.ambush).map(s => s.name), ['Road Ambush']);
E.seed(7); let away = 0; for (let i = 0; i < 4000; i++) away += E.rollRun(at(50), at(50), 0); assert(Math.abs(away / 4000 - 0.5) < 0.03, `the roll keeps its word: ${away / 4000}`);
const hero = E.makeUnit(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }), 'party'), B = E.newBattle([hero], [E.makeEnemy(D.REGIONS[0].enemies[1], 1)]);
let turn; do turn = E.nextTurn(B); while (turn.unit !== hero);
const roll = E.rollRun; E.rollRun = () => false; assert.equal(E.tryRun(B, hero), false); assert.equal(B.runs, 1); assert.notEqual(E.nextTurn(B).unit, hero, 'the foe acts next');
E.rollRun = () => true; assert.equal(E.tryRun(B, hero), true); E.rollRun = roll; JSON.stringify(B);
console.log('Running from an ambush: chances, tries and the spent turn pass.');
