/* How hard each fight of the expansion areas is (js/world_areas.js): automatic battles, rounds in one chain with no rest between
 * them, the same way tools/world_quest_balance.js does it. Bout posts play Mission Board scenarios, which tools/simulate.js and
 * the mission tests already measure, so they are not here.
 * Six parties of three: three plain ones and three awkward ones (a fire fighter with a healer, a wall that hardly hits, all one
 * element). An average hides a party that cannot win, so the worst party is always named.
 * Each fight is measured at two levels: the one on its data, and the one a party really has when it gets there after winning
 * everything before it (walk()).
 * `node tools/area_balance.js [battles]` prints the table; test_world_areas.js uses measure(), parties() and walk(). */
'use strict';
const PARTIES = {
  plain: [['FIGHTER', 'FIRE'], ['SWORDSMAN', 'SWORD'], ['TANK', 'EARTH']], mixed: [['MAGE', 'WATER'], ['HEALER', 'LIFE'], ['RANGER', 'RANGED']], sharp: [['ASSASSIN', 'DARK'], ['MAGE', 'ELECTRIC'], ['FIGHTER', 'PHYSICAL']],
  'fire+healer': [['FIGHTER', 'FIRE'], ['MAGE', 'ICE'], ['HEALER', 'LIFE']], wall: [['TANK', 'EARTH'], ['HEALER', 'LIFE'], ['TANK', 'WATER']], 'all fire': [['FIGHTER', 'FIRE'], ['MAGE', 'FIRE'], ['RANGER', 'FIRE']],
};
const PLAIN = Object.values(PARTIES).slice(0, 3);

/** One whole fight. marked: the first fighter has been left weak to these foes' elements by earlier battles, as happens on a long
 *  road. `rounds` holds the battle rounds of each of its parts. */
function play(mapId, key, partyLevel, base, from, fighters, marked) {
  const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis;
  const team = Array.from({ length: fighters }, (_, i) => base[(from + i) % 3]).map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, level: partyLevel }));
  const state = { ws: { gone: {}, keys: {} } }, rounds = [];
  for (;;) {
    const e = AR.encounter(state, mapId, key); let up = team.filter(c => c.hp == null || c.hp > 0); if (e.step.format === 'duel') up = up.slice(0, 1); // one of you, as the player picks
    if (!up.length) return { win: false, rounds };
    const foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, partyLevel, e.boss), up.length, E, D.BATTLE_FORMATS); if (e.boss && e.last) foes[0].isBoss = true;
    if (marked) for (const el of new Set(foes.map(u => u.element))) if (team[0].affinity.weak.length < 2 && !team[0].affinity.weak.includes(el)) team[0].affinity.weak.push(el);
    const party = up.map(c => { const u = E.makeUnit(c, 'party'); u.hp = Math.min(u.maxHp, c.hp ?? u.maxHp); return u; }), B = E.newBattle(party, foes);
    for (let guard = 0; !B.over && guard < 3000; guard++) {
      const turn = E.nextTurn(B); if (!turn || B.over || turn.skipped) continue;
      for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, turn.unit), done = E.act(B, turn.unit, c.action, c.target); if (!done.ok) { E.act(B, turn.unit, 'block'); break; } if (!done.keepTurn) break; }
    }
    party.forEach((u, i) => { up[i].hp = Math.max(0, u.hp); }); rounds.push(B.round);
    if (B.winner !== 'party') return { win: false, rounds };
    if (AR.winRound(state, mapId, key)) return { win: true, rounds };
  }
}
const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;
/** Win rate, the middle number of battle rounds, and the same for each part of the fight (won battles only). */
function sum(runs) {
  const won = runs.filter(r => r.win), of = won.length ? won : runs;
  return { win: won.length / runs.length, turns: middle(runs.map(r => r.rounds.reduce((a, b) => a + b, 0))), parts: of[0].rounds.map((_, i) => middle(of.map(r => r.rounds[i]).filter(Boolean))) };
}
/** The three plain parties in turn, with one to three fighters. */
function measure(mapId, key, partyLevel, battles = 45, fighters = 3, seed = 11) {
  globalThis.AVEngine.seed(seed);
  return sum(Array.from({ length: battles }, (_, n) => play(mapId, key, partyLevel, PLAIN[n % 3], Math.floor(n / 3) % 3, fighters)));
}
/** Every party of three on its own: { name: { win, turns, parts } }, and `worst`, the name of the one that wins least. */
function parties(mapId, key, partyLevel, battles = 40, seed = 11, marked = false) {
  const each = {}; for (const [name, base] of Object.entries(PARTIES)) { globalThis.AVEngine.seed(seed); each[name] = sum(Array.from({ length: battles }, (_, n) => play(mapId, key, partyLevel, base, n % 3, 3, marked))); }
  return { each, worst: Object.keys(each).reduce((a, b) => each[b].win < each[a].win ? b : a) };
}
/** The level of a party that wins everything on the road in order, area by area, easiest fight first: { 'area/fight': level }.
 *  Uses the game's own XP (AVEngine.foeXp, xpToNext) and the area share. A bout post is left out: it only makes a party stronger. */
function walk(world, from = 8) {
  const { AVEngine: E, AVWorldAreas: AR } = globalThis, me = { level: from, xp: 0 }, levels = {};
  for (const [area] of world.road) for (const f of [...world.areas[area].fights].filter(f => !f.mission).sort((a, b) => a.lv - b.lv || (a.kind === 'boss') - (b.kind === 'boss'))) {
    levels[`${area}/${f.key}`] = me.level;
    AR.roundsOf(f).forEach((foes, n, all) => {
      const level = E.bandLevel(f.lv, me.level, f.kind === 'boss'); me.xp += Math.round(foes.reduce((t, _, i) => t + E.foeXp(level, f.kind === 'boss' && n === all.length - 1 && !i), 0) * AR.xpShare);
      while (me.xp >= E.xpToNext(me.level)) { me.xp -= E.xpToNext(me.level); me.level++; }
    });
  }
  return { levels, end: me.level };
}
/** Parties that really walk: the same three fighters from the first fight to the last, with the XP they earn, the weaknesses that
 *  critical hits leave on them (AVEngine.recordAffinity) and no visit to a trainer. They rest before every fight and try again after
 *  a loss, up to `tries` times. A fresh party has no weaknesses, so measure() and parties() alone flatter the later fights.
 *  Returns { party: { 'area/fight': { level, tries } } } with the middle level and the mean number of tries over `runs`. */
function lived(world, runs = 8, from = 8, seed = 5, tries = 12, list = PARTIES) {
  const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis, out = {};
  for (const [name, base] of Object.entries(list)) {
    E.seed(seed); const rows = {}; out[name] = {};
    for (let run = 0; run < runs; run++) {
      const team = base.map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, isHero: !i, level: from })), state = { ws: { gone: {}, keys: {} } };
      for (const [area] of world.road) for (const f of [...world.areas[area].fights].filter(f => !f.mission).sort((a, b) => a.lv - b.lv || (a.kind === 'boss') - (b.kind === 'boss'))) {
        const row = rows[`${area}/${f.key}`] ||= { level: [], tries: [], rounds: [] }, mapId = AR.id(area); row.level.push(team[0].level); let n = 0, done = false, turns = []; for (const c of team) c.hp = null;
        while (!done && n < tries) {
          const e = AR.encounter(state, mapId, f.key), foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, Math.max(...team.map(c => c.level)), e.boss), 3, E, D.BATTLE_FORMATS), boss = e.boss && e.last; if (boss) foes[0].isBoss = true;
          const party = team.map(c => { const u = E.makeUnit(c, 'party'); u.hp = Math.min(u.maxHp, c.hp || u.maxHp); return u; }), B = E.newBattle(party, foes);
          for (let guard = 0; !B.over && guard < 3000; guard++) {
            const turn = E.nextTurn(B); if (!turn || B.over || turn.skipped) continue;
            for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, turn.unit), did = E.act(B, turn.unit, c.action, c.target); if (!did.ok) { E.act(B, turn.unit, 'block'); break; } if (!did.keepTurn) break; }
          }
          const won = B.winner === 'party', xp = Math.round(foes.reduce((t, u) => t + E.foeXp(u.level, u.isBoss), 0) * AR.xpShare * (won ? 1 : 0.25));
          team.forEach((c, i) => { E.recordAffinity(c, party[i]); c.hp = won ? Math.max(0, party[i].hp) : null; if (E.gainXp(c, xp).levels) c.hp = null; });
          if (won) { turns.push(B.round); done = AR.winRound(state, mapId, f.key); } else { n++; turns = []; }
        }
        row.tries.push(n + 1); row.rounds.push(turns); if (!done) for (let k = 0; k < 4 && !AR.winRound(state, mapId, f.key); k++);
      }
      (out[name].end ||= []).push(team[0].level);
    }
    for (const [key, r] of Object.entries(rows)) out[name][key] = { level: middle(r.level), tries: r.tries.reduce((a, b) => a + b, 0) / runs, rounds: (r.rounds.find(x => x.length) || []).map((_, i) => middle(r.rounds.map(x => x[i]).filter(Boolean))) };
    out[name].end = middle(out[name].end);
  }
  return out;
}
module.exports = { measure, parties, walk, lived, PARTIES };

if (require.main === module && process.argv[2] === 'road') {   // node tools/area_balance.js road [runs]
  require('./portal_tiles.js').load(); const runs = +process.argv[3] || 8;
  for (const world of globalThis.AVWorldAreas.worlds) {
    const all = lived(world, runs), names = Object.keys(all); console.log(`${world.name}: the same party from level 8 to the end, ${runs} times each. Mean tries until the win; bosses with rounds a part.`); console.log(`${''.padEnd(26)}${names.map(n => n.padEnd(17)).join('')}`);
    for (const key of Object.keys(all.plain).filter(k => k !== 'end')) console.log(`${key.padEnd(26)}${names.map(n => { const r = all[n][key]; return `${r.tries.toFixed(1)} lv${r.level} ${r.rounds.join('+')}`.padEnd(17); }).join('')}`);
    console.log(`${'level at the end'.padEnd(26)}${names.map(n => String(all[n].end).padEnd(17)).join('')}`);
  }
} else if (require.main === module) {
  require('./portal_tiles.js').load(); const AR = globalThis.AVWorldAreas, battles = +process.argv[2] || 40, only = process.argv[3], pc = v => `${String(Math.round(v * 100)).padStart(3)}%`;
  for (const world of AR.worlds) {
    const real = walk(world); console.log(`${world.name}: a party that starts at level 8 and wins everything ends at level ${real.end}`);
    console.log(`${''.padEnd(48)}lv   average, worst party at lv          real lv  average, worst party there       two  one at lv`);
    for (const [area] of world.road) for (const f of world.areas[area].fights) if (!f.mission && (!only || only === f.kind || `${area}/${f.key}`.includes(only))) {
      const id = AR.id(area), row = lv => { const p = parties(id, f.key, lv, battles), all = Object.values(p.each); return `${pc(all.reduce((t, x) => t + x.win, 0) / all.length)} ${all.map(x => x.parts.join('+')).join(' ').padEnd(f.kind === 'boss' ? 23 : 0)} ${pc(p.each[p.worst].win)} ${p.worst}`.padEnd(f.kind === 'boss' ? 46 : 36); };
      const at = real.levels[`${area}/${f.key}`];
      console.log(`${`${area}/${f.key}`.padEnd(26)}${`${f.kind}${f.rounds ? ` x${f.rounds.length}` : ''} ${(f.mechanics || []).join(',')}`.slice(0, 21).padEnd(22)}${String(f.lv).padEnd(4)} ${row(f.lv)}${String(at).padEnd(4)} ${row(at)}${pc(measure(id, f.key, f.lv, battles, 2).win)} ${pc(measure(id, f.key, f.lv, battles, 1).win)}`);
    }
  }
}
