/* How hard each fight of the expansion areas is (js/world_areas.js): automatic battles with plain parties, rounds in one chain
 * with no rest between them, the same way tools/world_quest_balance.js does it. Bout posts play Mission Board scenarios, which
 * tools/simulate.js and the mission tests already measure, so they are not here.
 * `node tools/area_balance.js [battles]` prints the table; test_world_areas.js uses measure(). */
'use strict';
const PARTIES = [[['FIGHTER', 'FIRE'], ['SWORDSMAN', 'SWORD'], ['TANK', 'EARTH']], [['MAGE', 'WATER'], ['HEALER', 'LIFE'], ['RANGER', 'RANGED']], [['ASSASSIN', 'DARK'], ['MAGE', 'ELECTRIC'], ['FIGHTER', 'PHYSICAL']]];

function play(mapId, key, partyLevel, n, fighters) {
  const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis, base = PARTIES[n % 3], from = Math.floor(n / 3) % 3;
  const team = Array.from({ length: fighters }, (_, i) => base[(from + i) % 3]).map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, level: partyLevel }));
  const state = { ws: { gone: {}, keys: {} } }; let turns = 0;
  for (;;) {
    const e = AR.encounter(state, mapId, key); let up = team.filter(c => c.hp == null || c.hp > 0); if (e.step.format === 'duel') up = up.slice(0, 1); // one of you, as the player picks
    if (!up.length) return { win: false, turns };
    const foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, partyLevel, e.boss), up.length, E, D.BATTLE_FORMATS); if (e.boss && e.last) foes[0].isBoss = true;
    const party = up.map(c => { const u = E.makeUnit(c, 'party'); u.hp = Math.min(u.maxHp, c.hp ?? u.maxHp); return u; }), B = E.newBattle(party, foes);
    for (let guard = 0; !B.over && guard < 3000; guard++) {
      const turn = E.nextTurn(B); if (!turn || B.over || turn.skipped) continue;
      for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, turn.unit), done = E.act(B, turn.unit, c.action, c.target); if (!done.ok) { E.act(B, turn.unit, 'block'); break; } if (!done.keepTurn) break; }
    }
    party.forEach((u, i) => { up[i].hp = Math.max(0, u.hp); }); turns += B.round;
    if (B.winner !== 'party') return { win: false, turns };
    if (AR.winRound(state, mapId, key)) return { win: true, turns };
  }
}
/** Win rate and the middle number of battle rounds. */
function measure(mapId, key, partyLevel, battles = 45, fighters = 3, seed = 11) {
  globalThis.AVEngine.seed(seed);
  const runs = Array.from({ length: battles }, (_, n) => play(mapId, key, partyLevel, n, fighters)), turns = runs.map(r => r.turns).sort((a, b) => a - b);
  return { win: runs.filter(r => r.win).length / battles, turns: turns[battles >> 1] };
}
module.exports = { measure };

if (require.main === module) {
  require('./portal_tiles.js').load(); const AR = globalThis.AVWorldAreas, battles = +process.argv[2] || 45;
  console.log(`${''.padEnd(52)}lv   three at lv     three at lv+12  two at lv       one at lv`);
  for (const world of AR.worlds) for (const [key, a] of Object.entries(world.areas)) for (const f of a.fights) if (!f.mission) {
    const show = (up, n) => { const m = measure(AR.id(key), f.key, f.lv + up, battles, n); return `${String(Math.round(m.win * 100)).padStart(3)}% ${String(m.turns).padStart(2)} rounds   `; };
    console.log(`${`${key}/${f.key}`.padEnd(30)}${`${f.kind}${f.rounds ? ` x${f.rounds.length}` : ''} ${(f.mechanics || []).join(',')}`.slice(0, 21).padEnd(22)}${String(f.lv).padEnd(4)} ${show(0, 3)}${show(12, 3)}${show(0, 2)}${show(0, 1)}`);
  }
}
