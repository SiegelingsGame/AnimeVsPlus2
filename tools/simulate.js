#!/usr/bin/env node
/* Balance simulator: runs AI-vs-AI battles for every stage and prints win rates.
 * Usage: node tools/simulate.js [levelBonus] [battlesPerStage] [seed] [rules]
 * rules: 'track' (speed track), 'meter' (Ultimate meter) or 'track+meter'. Left out, the standard rules.
 * With a seed, the whole run is reproducible: the same seed prints identical results every time.
 */
const path = require('path');
require(path.join(__dirname, '../js/data.js'));
require(path.join(__dirname, '../js/vs_data.js'));
require(path.join(__dirname, '../js/original_roster_data.js')); // the names the live game shows; no stat or trait changes
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
const D = globalThis.AVData, E = globalThis.AVEngine;
const bonus = +(process.argv[2] || 1), N = +(process.argv[3] || 50);
const seed = E.seed(process.argv[4] !== undefined ? +process.argv[4] : undefined);
const picked = (process.argv[5] || '').split('+');
const rules = { turnOrder: picked.includes('track') ? 'track' : 'rounds', ultMeter: picked.includes('meter') };
console.log(`seed ${seed}`);
const party = [
  { name: 'Hero', cls: 'FIGHTER', element: 'FIRE' },
  { name: 'Kaede', cls: 'SWORDSMAN', element: 'SWORD' },
  { name: 'Brakk', cls: 'TANK', element: 'EARTH' },
];
function run(reg, st) {
  const pu = party.map(p => E.makeUnit(E.createCharacter({ ...p, level: Math.max(1, st.level + bonus) }), 'party'));
  const eu = st.boss
    ? [E.makeEnemy(st.boss, st.level, { isBoss: true, hpMult: st.boss.hpMult, mechanics: st.boss.mechanics }),
       ...st.boss.minions.map(i => E.makeEnemy(reg.enemies[i], Math.max(1, st.level - 2)))]
    : st.foes.map(i => E.makeEnemy(reg.enemies[i], st.level));
  const B = E.newBattle(pu, eu, { rules });
  for (let g = 0; !B.over && g < 3000; g++) {
    const r = E.nextTurn(B);
    if (!r || B.over || r.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) {
      const c = E.aiChoose(B, r.unit);
      const res = E.act(B, r.unit, c.action, c.target);
      if (!res.ok) { E.act(B, r.unit, 'block'); break; }
      if (!res.keepTurn) break;
    }
  }
  return B;
}
for (const reg of D.REGIONS) reg.stages.forEach((st, i) => {
  let w = 0, rounds = 0;
  for (let k = 0; k < N; k++) { const B = run(reg, st); w += B.winner === 'party'; rounds += B.round; }
  console.log(`${reg.name.padEnd(18)} ${String(i + 1)}. ${st.name.padEnd(30)} win ${String(Math.round(100 * w / N)).padStart(3)}%  avg rounds ${(rounds / N).toFixed(1)}`);
});
