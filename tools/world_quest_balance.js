/* How hard each world-quest fight is: automatic battles with plain parties, played the way the game plays them. A fight in
 * several rounds is one chain: damage carries over, a fighter who falls stays down, and nobody rests in between.
 * Run directly for the table (`node tools/world_quest_balance.js [battles]`), or use measure() from a test.
 * The parties have no arms, titles, pets or card tricks, so a player with a built party does better than these numbers. */
'use strict';
const PARTIES = [[['FIGHTER', 'FIRE'], ['SWORDSMAN', 'SWORD'], ['TANK', 'EARTH']], [['MAGE', 'WATER'], ['HEALER', 'LIFE'], ['RANGER', 'RANGED']], [['ASSASSIN', 'DARK'], ['MAGE', 'ELECTRIC'], ['FIGHTER', 'PHYSICAL']]];
const ENTRY = 6; // Willowmere's portal opens at this level (AVUniverseProgression.PORTAL_LEVEL)

/** Every quest fight: plain, and once for each answer that changes it. */
function fights(world) {
  const out = [];
  world.steps.forEach((step, index) => {
    if (step.kind !== 'fight') return;
    for (const variant of [null, ...(step.variants || [])]) if (!variant || variant.rounds || variant.mechanics) out.push({ index, step: { ...step, ...variant }, pick: variant?.pick || null });
  });
  return out;
}
/** Play one round out. */
function battle(step, round, chars, partyLevel) {
  const E = globalThis.AVEngine, D = globalThis.AVData, level = E.zoneLevel(step.level, partyLevel, false), last = round === step.rounds.length - 1;
  const foes = step.rounds[round].map((f, i) => ({ ...f, mechanics: last && !i ? step.mechanics || [] : [] }));
  const party = chars.map(c => { const u = E.makeUnit(c, 'party'); u.hp = Math.min(u.maxHp, c.hp ?? u.maxHp); return u; });
  const B = E.newBattle(party, globalThis.AVWorldQuests.units(step, foes, level, chars.standing, E, D.BATTLE_FORMATS));
  for (let guard = 0; !B.over && guard < 3000; guard++) {
    const turn = E.nextTurn(B);
    if (!turn || B.over || turn.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) {
      const c = E.aiChoose(B, turn.unit), done = E.act(B, turn.unit, c.action, c.target);
      if (!done.ok) { E.act(B, turn.unit, 'block'); break; }
      if (!done.keepTurn) break;
    }
  }
  party.forEach((u, i) => { chars[i].hp = Math.max(0, u.hp); });
  return B;
}
/** Play a whole fight with one of the plain parties (or one or two of its fighters). Returns the battles played. */
function play(step, partyLevel, n, fighters = 3) {
  const E = globalThis.AVEngine, from = Math.floor(n / 3) % 3, base = PARTIES[n % 3];
  const team = Array.from({ length: fighters }, (_, i) => base[(from + i) % 3]).map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, level: partyLevel }));
  const logs = [];
  for (let round = 0; round < step.rounds.length; round++) {
    let up = team.filter(c => c.hp == null || c.hp > 0); if (!up.length) break;
    const standing = up.length;
    if (step.format === 'duel') up = [team[round % team.length]].filter(c => up.includes(c)).concat(up).slice(0, 1); // a fresh fighter each time
    up.standing = standing;
    const B = battle(step, round, up, partyLevel); logs.push(B);
    if (B.winner !== 'party') break;
  }
  return logs;
}
/** Win rate of the whole fight, and the middle number of battle rounds it took. */
function measure(fight, partyLevel, battles = 60, seed = 11, fighters = 3) {
  globalThis.AVEngine.seed(seed);
  let wins = 0; const rounds = [], runs = [];
  for (let n = 0; n < battles; n++) {
    const logs = play(fight.step, partyLevel, n, fighters); runs.push(logs);
    wins += logs.length === fight.step.rounds.length && logs[logs.length - 1].winner === 'party'; rounds.push(logs.reduce((t, B) => t + B.round, 0));
  }
  rounds.sort((a, b) => a - b);
  return { win: wins / battles, rounds: rounds[battles >> 1], runs };
}
module.exports = { fights, measure, ENTRY };

if (require.main === module) {
  const { load } = require('./portal_tiles.js'); load();
  const battles = Number(process.argv[2]) || 60;
  console.log(`${''.padEnd(66)}three: lv ${ENTRY}      lv 15      lv 40      | two: lv ${ENTRY}   | one: lv ${ENTRY}    lv 15`);
  for (const w of globalThis.AVWorldQuestData.worlds) for (const f of fights(w)) {
    const show = (level, fighters) => { const m = measure(f, level, battles, 11, fighters); return `${String(Math.round(m.win * 100)).padStart(3)}% ${String(m.rounds).padStart(2)}r`; };
    console.log(`${w.id.padEnd(28)}${`${f.step.label}${f.pick ? ` (${f.pick})` : ''}`.slice(0, 34).padEnd(36)}  ${show(ENTRY, 3)}   ${show(15, 3)}   ${show(40, 3)}   |  ${show(ENTRY, 2)}   |  ${show(ENTRY, 1)}   ${show(15, 1)}`);
  }
}
