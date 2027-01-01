/* How hard each fight of the expansion areas is (js/world_areas.js): automatic battles, rounds in one chain with no rest between
 * them, the same way tools/world_quest_balance.js does it. Bout posts play Mission Board scenarios, which tools/simulate.js and
 * the mission tests already measure, so they are not here.
 * Six parties of three: three plain ones and three awkward ones (a fire fighter with a healer, a wall that hardly hits, all one
 * element). An average hides a party that cannot win, so the worst party is always named.
 * Each fight is measured at two levels (the one on its data, and the one a party really has when it gets there after winning
 * everything before it, walk()) and for three kinds of class training (TRAINING).
 * `node tools/area_balance.js [battles] [filter]` prints the table for every fight and `node tools/area_balance.js road [runs]` the
 * parties that walk. These are the long runs; test_world_areas.js uses the same functions with fewer battles. */
'use strict';
const PARTIES = {
  plain: [['FIGHTER', 'FIRE'], ['SWORDSMAN', 'SWORD'], ['TANK', 'EARTH']], mixed: [['MAGE', 'WATER'], ['HEALER', 'LIFE'], ['RANGER', 'RANGED']], sharp: [['ASSASSIN', 'DARK'], ['MAGE', 'ELECTRIC'], ['FIGHTER', 'PHYSICAL']],
  'fire+healer': [['FIGHTER', 'FIRE'], ['MAGE', 'ICE'], ['HEALER', 'LIFE']], wall: [['TANK', 'EARTH'], ['HEALER', 'LIFE'], ['TANK', 'WATER']], 'all fire': [['FIGHTER', 'FIRE'], ['MAGE', 'FIRE'], ['RANGER', 'FIRE']],
};
const PLAIN = Object.values(PARTIES).slice(0, 3);
/* Class training. A battle takes a fighter's class tier from E.classTier(), as js/game.js does: tier 1 until the player pays the
 * Specialist, who asks for gems that the road's own fights do not give. So a fighter is nearly always behind the tier that fits
 * the level, and every fight is measured for three kinds of party. Leave the tier out and makeUnit() assumes a trained fighter. */
const TRAINING = {
  untrained: () => 1,                                                              // never met the Specialist
  half: level => Math.ceil(globalThis.AVData.tierForLevel(level) / 2),
  trained: level => globalThis.AVData.tierForLevel(level),                         // every tier the level allows
};
/** A battle unit made the way the game makes it. */
const unit = (E, c) => { const u = E.makeUnit(c, 'party', { tier: E.classTier(c) }); u.hp = Math.min(u.maxHp, c.hp ?? u.maxHp); return u; };

/** One whole fight. marked: the first fighter has been left weak to these foes' elements by earlier battles, as happens on a long
 *  road. `rounds` holds the battle rounds of each of its parts. */
function play(mapId, key, partyLevel, base, from, fighters, marked, training) {
  const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis;
  const team = Array.from({ length: fighters }, (_, i) => base[(from + i) % 3]).map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, level: partyLevel })); for (const c of team) c.classTier = TRAINING[training](partyLevel);
  const state = { ws: { gone: {}, keys: {} } }, rounds = [];
  for (;;) {
    const e = AR.encounter(state, mapId, key); let up = team.filter(c => c.hp == null || c.hp > 0); if (e.step.format === 'duel') up = up.slice(0, 1); // one of you, as the player picks
    if (!up.length) return { win: false, rounds };
    const foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, partyLevel, e.boss), up.length, E, D.BATTLE_FORMATS); if (e.boss && e.last) foes[0].isBoss = true;
    if (marked) for (const el of new Set(foes.map(u => u.element))) if (team[0].affinity.weak.length < 2 && !team[0].affinity.weak.includes(el)) team[0].affinity.weak.push(el);
    const party = up.map(c => unit(E, c)), B = E.newBattle(party, foes);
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
function measure(mapId, key, partyLevel, battles = 45, fighters = 3, seed = 11, training = 'half') {
  globalThis.AVEngine.seed(seed);
  return sum(Array.from({ length: battles }, (_, n) => play(mapId, key, partyLevel, PLAIN[n % 3], Math.floor(n / 3) % 3, fighters, false, training)));
}
/** Every party of three on its own: { name: { win, turns, parts } }, and `worst`, the name of the one that wins least. */
function parties(mapId, key, partyLevel, battles = 40, seed = 11, marked = false, training = 'half', names = Object.keys(PARTIES)) {
  const each = {}; for (const name of names) { const base = PARTIES[name]; globalThis.AVEngine.seed(seed); each[name] = sum(Array.from({ length: battles }, (_, n) => play(mapId, key, partyLevel, base, n % 3, 3, marked, training))); }
  return { each, worst: Object.keys(each).reduce((a, b) => each[b].win < each[a].win ? b : a) };
}
/** The areas in the order a party comes to them: each once, by its first stop on the road, then any the road does not name. */
const order = world => [...new Set([...world.road.map(([a]) => a), ...Object.keys(world.areas)])];
/** The level of a party that wins everything on the road in order, area by area, easiest fight first: { 'area/fight': level }.
 *  Uses the game's own XP (AVEngine.foeXp, xpToNext) and the area share. A bout post is left out: it only makes a party stronger. */
function walk(world, from = 8) {
  const { AVEngine: E, AVWorldAreas: AR } = globalThis, me = { level: from, xp: 0 }, levels = {};
  for (const area of order(world)) for (const f of [...world.areas[area].fights].filter(f => !f.mission).sort((a, b) => a.lv - b.lv || (a.kind === 'boss') - (b.kind === 'boss'))) {
    levels[`${area}/${f.key}`] = me.level;
    AR.roundsOf(f).forEach((foes, n, all) => {
      const level = E.bandLevel(f.lv, me.level, f.kind === 'boss'); me.xp += Math.round(foes.reduce((t, _, i) => t + E.foeXp(level, f.kind === 'boss' && n === all.length - 1 && !i), 0) * AR.xpRate(f.lv, me.level, true));
      while (me.xp >= E.xpToNext(me.level)) { me.xp -= E.xpToNext(me.level); me.level++; }
    });
  }
  return { levels, end: me.level };
}
/** Parties that really walk: the same three fighters from the first fight to the last, with the XP they earn, the weaknesses that
 *  critical hits leave on them (AVEngine.recordAffinity) and no visit to a trainer. They rest before every fight and try again after
 *  a loss, up to `tries` times. A fresh party has no weaknesses, so measure() and parties() alone flatter the later fights.
 *  Returns { party: { 'area/fight': { level, tries } } } with the middle level and the mean number of tries over `runs`. */
function lived(world, runs = 8, from = 8, seed = 5, tries = 12, list = PARTIES, training = 'half') {
  const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis, out = {};
  for (const [name, base] of Object.entries(list)) {
    E.seed(seed); const rows = {}; out[name] = {};
    for (let run = 0; run < runs; run++) {
      const team = base.map(([cls, element], i) => E.createCharacter({ name: `P${i}`, cls, element, isHero: !i, level: from })), state = { ws: { gone: {}, keys: {} } };
      for (const area of order(world)) for (const f of [...world.areas[area].fights].filter(f => !f.mission).sort((a, b) => a.lv - b.lv || (a.kind === 'boss') - (b.kind === 'boss'))) {
        const row = rows[`${area}/${f.key}`] ||= { level: [], tries: [], rounds: [] }, mapId = AR.id(area); row.level.push(team[0].level); let n = 0, done = false, turns = []; for (const c of team) c.hp = null;
        while (!done && n < tries) {
          const e = AR.encounter(state, mapId, f.key), foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, Math.max(...team.map(c => c.level)), e.boss), 3, E, D.BATTLE_FORMATS), boss = e.boss && e.last; if (boss) foes[0].isBoss = true;
          for (const c of team) c.classTier = TRAINING[training](c.level);
          const party = team.map(c => unit(E, c)), B = E.newBattle(party, foes);
          for (let guard = 0; !B.over && guard < 3000; guard++) {
            const turn = E.nextTurn(B); if (!turn || B.over || turn.skipped) continue;
            for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, turn.unit), did = E.act(B, turn.unit, c.action, c.target); if (!did.ok) { E.act(B, turn.unit, 'block'); break; } if (!did.keepTurn) break; }
          }
          const won = B.winner === 'party', xp = Math.round(foes.reduce((t, u) => t + E.foeXp(u.level, u.isBoss), 0) * AR.xpRate(e.level, Math.max(...team.map(c => c.level)), won) * (won ? 1 : 0.25));
          team.forEach((c, i) => { E.recordAffinity(c, party[i]); c.hp = won ? Math.max(0, party[i].hp) : null; if (E.gainXp(c, xp).levels) c.hp = null; });
          if (won) { turns.push(B.round); done = AR.winRound(state, mapId, f.key); } else { n++; turns = []; }
        }
        row.tries.push(n + 1); row.rounds.push(turns); if (!done) for (let k = 0; k < 4 && !AR.winRound(state, mapId, f.key); k++);
      }
      (out[name].end ||= []).push(team[0].level);
    }
    for (const [key, r] of Object.entries(rows)) out[name][key] = { level: middle(r.level), tries: r.tries.reduce((a, b) => a + b, 0) / runs, all: r.tries, rounds: (r.rounds.find(x => x.length) || []).map((_, i) => middle(r.rounds.map(x => x[i]).filter(Boolean))) };
    out[name].end = middle(out[name].end);
  }
  return out;
}
/* The fights that take a party too many tries on the road. 20 walks swing by 0.4 tries or more, so they only pick out who needs a longer look:
 * anyone within a fifth of the limit walks again on fresh seeds, up to `most` times. A fight is `over` when the mean of all those walks is
 * above the limit by more than two standard errors, so luck alone rarely fails it and a fight that is really too hard still does. */
function tooManyTries(world, limitOf, { from = 6, seed = 5, first = 20, batch = 100, most = 400 } = {}) {
  const quick = lived(world, first, from, seed), rows = [];
  for (const [name, r] of Object.entries(quick)) {
    const keys = Object.keys(r).filter(k => k !== 'end'), near = keys.filter(k => r[k].tries > limitOf(k) * 0.8), long = Object.fromEntries(near.map(k => [k, []]));
    const stat = k => { const t = long[k], n = t.length, mean = t.reduce((a, b) => a + b, 0) / n; return { n, mean, se: Math.sqrt(t.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) / n) }; };
    for (let walks = 0; near.length && walks < most; walks += batch) {
      const again = lived(world, batch, from, seed + 1000 + walks, 12, { [name]: PARTIES[name] })[name]; for (const k of near) long[k].push(...again[k].all);
      if (near.every(k => { const s = stat(k); return s.mean + 2 * s.se < limitOf(k); })) break;   // clearly fine: stop early. A failure always takes every walk.
    }
    for (const key of keys) { const s = near.includes(key) ? stat(key) : { n: first, mean: r[key].tries, se: 0 }; rows.push({ key, name, ...s, limit: limitOf(key), over: near.includes(key) && s.mean - 2 * s.se > limitOf(key) }); }
  }
  return rows.sort((a, b) => b.mean - a.mean);
}
/* The same second look for a win rate. A few dozen battles swing by 7% or more, so a rate under its floor is played again, `battles` times on a
 * fresh seed (`again(battles, seed)` gives the new rate), and is too low only when that rate is under the floor by more than two standard errors. */
function winCheck(win, floor, again, battles = 800) {
  if (win >= floor) return { ok: true, win };
  const rate = again(battles, 2011); return { ok: rate + 2 * Math.sqrt(rate * (1 - rate) / battles) >= floor, win: rate };
}
module.exports = { measure, parties, walk, lived, tooManyTries, winCheck, PARTIES, TRAINING };

if (require.main === module && process.argv[2] === 'road') {   // node tools/area_balance.js road [runs]
  require('./portal_tiles.js').load(); const runs = +process.argv[3] || 8;
  for (const world of globalThis.AVWorldAreas.worlds) for (const training of Object.keys(TRAINING)) {
    const all = lived(world, runs, 8, 5, 12, PARTIES, training), names = Object.keys(all); console.log(`${world.name}, ${training}: the same party from level 8 to the end, ${runs} times each. Mean tries until the win; bosses with rounds a part.`); console.log(`${''.padEnd(26)}${names.map(n => n.padEnd(17)).join('')}`);
    for (const key of Object.keys(all.plain).filter(k => k !== 'end')) console.log(`${key.padEnd(26)}${names.map(n => { const r = all[n][key]; return `${r.tries.toFixed(1)} lv${r.level} ${r.rounds.join('+')}`.padEnd(17); }).join('')}`);
    console.log(`${'level at the end'.padEnd(26)}${names.map(n => String(all[n].end).padEnd(17)).join('')}`);
  }
} else if (require.main === module) {
  require('./portal_tiles.js').load(); const AR = globalThis.AVWorldAreas, battles = +process.argv[2] || 40, only = process.argv[3], pc = v => `${String(Math.round(v * 100)).padStart(3)}%`;
  for (const world of AR.worlds) {
    const real = walk(world), all = Object.fromEntries(Object.keys(TRAINING).map(t => [t, []])), names = Object.keys(PARTIES);
    console.log(`${world.name}: a party that starts at level 8 and wins everything ends at level ${real.end}. ${battles} battles for each number.`);
    console.log(`Each party's wins, then the middle number of rounds a part. Untrained: class tier 1. Half: half the tiers the level allows. Trained: all of them.`);
    console.log(`${''.padEnd(48)}${'training'.padEnd(11)}lv  ${names.map(n => n.padEnd(12)).join('')}| two  one`);
    for (const area of order(world)) for (const f of world.areas[area].fights) if (!f.mission && (!only || only === f.kind || `${area}/${f.key}`.includes(only))) {
      const id = AR.id(area), at = `${area}/${f.key}`; let head = `${at.padEnd(26)}${`${f.kind}${f.rounds ? ` x${f.rounds.length}` : ''} ${(f.mechanics || []).join(',')}`.slice(0, 21).padEnd(22)}`;
      for (const [place, lv] of [['listed', f.lv], ['real', real.levels[at]]]) for (const training of Object.keys(TRAINING)) {
        const { each } = parties(id, f.key, lv, battles, 11, false, training); names.forEach(n => all[training].push([each[n].win, `${n}, ${at} at the ${place} level ${lv}`]));
        console.log(`${head.padEnd(48)}${training.padEnd(11)}${String(lv).padEnd(4)}${names.map(n => `${pc(each[n].win)} ${each[n].parts.join('+')}`.padEnd(12)).join('')}|${[2, 1].map(n => pc(measure(id, f.key, lv, battles, n, 11, training).win)).join(' ')}`); head = '';
      }
    }
    for (const [training, rows] of Object.entries(all)) { rows.sort((a, b) => a[0] - b[0]); console.log(`${training}: ${rows.length} party results, ${rows.filter(r => r[0] < 0.6).length} under 60%, ${rows.filter(r => r[0] < 0.8).length} under 80%. Lowest: ${rows.slice(0, 5).map(r => `${pc(r[0]).trim()} ${r[1]}`).join('; ')}`); }
  }
}
