/* How hard each world-quest fight is: automatic battles with three plain parties, at the quest's own level, 15 and 40.
 * Run directly for the table (`node tools/world_quest_balance.js [battles]`), or use measure() from a test.
 * The parties have no arms, titles, pets or card tricks, so a player with a built party does better than these numbers. */
'use strict';
const PARTIES = [[['FIGHTER', 'FIRE'], ['SWORDSMAN', 'SWORD'], ['TANK', 'EARTH']], [['MAGE', 'WATER'], ['HEALER', 'LIFE'], ['RANGER', 'RANGED']], [['ASSASSIN', 'DARK'], ['MAGE', 'ELECTRIC'], ['FIGHTER', 'PHYSICAL']]];
const GEAR = { title: null, arm: null, pet: null };

/** Every fight of a quest: plain and each variant, one entry per round. */
function fights(world) {
  const out = [];
  world.steps.forEach((step, index) => {
    if (step.kind !== 'fight') return;
    for (const variant of [null, ...(step.variants || [])]) {
      const s = { ...step, ...variant };
      if (variant && !variant.rounds && !variant.mechanics) continue;
      s.rounds.forEach((foes, round) => out.push({ index, step: s, round, foes, pick: variant?.pick || null, last: round === s.rounds.length - 1 }));
    }
  });
  return out;
}
/** Play one battle out. Returns the battle and the mechanics that fired. */
function battle(fight, partyLevel, n) {
  const E = globalThis.AVEngine, D = globalThis.AVData, { step } = fight, level = E.zoneLevel(step.level, partyLevel, false);
  let party = PARTIES[n % 3].map(([cls, element], i) => E.makeUnit(E.createCharacter({ name: `P${i}`, cls, element, level: partyLevel }), 'party'));
  const foes = fight.foes.map((f, i) => {
    const u = E.makeEnemy(f, level, { hpMult: f.hpMult, mechanics: i === 0 && fight.last ? step.mechanics || f.mechanics || [] : f.mechanics || [], gear: GEAR });
    return i === 0 && step.format ? E.applyFormat(u, D.BATTLE_FORMATS[step.format].foe.boss) || u : u;
  });
  if (step.format === 'duel') party = [party[Math.floor(n / 3) % 3]];
  const B = E.newBattle(party, foes);
  for (let guard = 0; !B.over && guard < 3000; guard++) {
    const turn = E.nextTurn(B);
    if (!turn || B.over || turn.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) {
      const c = E.aiChoose(B, turn.unit), done = E.act(B, turn.unit, c.action, c.target);
      if (!done.ok) { E.act(B, turn.unit, 'block'); break; }
      if (!done.keepTurn) break;
    }
  }
  return B;
}
function measure(fight, partyLevel, battles = 60, seed = 11) {
  globalThis.AVEngine.seed(seed);
  let wins = 0; const rounds = [], logs = [];
  for (let n = 0; n < battles; n++) { const B = battle(fight, partyLevel, n); wins += B.winner === 'party'; rounds.push(B.round); logs.push(B); }
  rounds.sort((a, b) => a - b);
  return { win: wins / battles, rounds: rounds[battles >> 1], logs };
}
module.exports = { fights, measure };

if (require.main === module) {
  const { load } = require('./portal_tiles.js'); load();
  const battles = Number(process.argv[2]) || 60;
  for (const w of globalThis.AVWorldQuestData.worlds) for (const f of fights(w)) {
    const at = [f.step.level, 15, 40].map(level => { const m = measure(f, level, battles); return `${String(Math.round(m.win * 100)).padStart(3)}% ${String(m.rounds).padStart(2)}r`; });
    console.log(`${w.id.padEnd(28)}${`${f.step.label} ${f.round + 1}/${f.step.rounds.length}${f.pick ? ` (${f.pick})` : ''}`.slice(0, 44).padEnd(46)}L${String(f.step.level).padEnd(4)}${at.join('   ')}`);
  }
}
