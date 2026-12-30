/* node tools/area_walk.js [runs] [party] [seed] [all|main|chip]
 * Fight the expansion maps in road order, skipping Mission Board posts. Includes
 * optional fights in "all". "main" includes main fights and all chip stops. Rest before a new fight, never
 * between its parts. No shopping, gear changes or class training. This isolates
 * combat progression, not travel or map locks. Chip mode skips even the side
 * fights a player may need to reach a stop. Levels and winning rounds are medians. */
'use strict';
const { PARTIES } = require('./area_balance.js');
require('./portal_tiles.js').load();
const { AVEngine: E, AVData: D, AVWorldAreas: AR, AVWorldQuests: WQ } = globalThis;

function auto(B) {
  for (let guard = 0; !B.over && guard < 3000; guard++) {
    const turn = E.nextTurn(B);
    if (!turn || B.over || turn.skipped) continue;
    const u = turn.unit;
    for (let action = 0; action < 2 && !B.over; action++) {
      let choice = E.aiChoose(B, u);
      if (action && choice.action === 'summon') choice = { action: 'basic', target: E.foesOf(B, u)[0]?.uid };
      const result = E.act(B, u, choice.action, choice.target);
      if (!result.ok) { E.act(B, u, 'block'); break; }
      if (!result.keepTurn) break;
    }
  }
  if (!B.over) throw Error('Battle exceeded 3000 turns');
}

function route(world, mode) {
  if (mode === 'chip') return world.road;
  const order = new Set([...world.road.map(([key]) => key), ...Object.keys(world.areas)]);
  return [...order].flatMap(key => world.areas[key].fights.filter(f => !f.mission && (mode === 'all' || f.main || world.road.some(([a, k]) => a === key && k === f.key)))
    .sort((a, b) => a.lv - b.lv || (a.kind === 'boss') - (b.kind === 'boss'))
    .map(f => [key, f.key]));
}

function walk(world, base, seed, mode) {
  E.seed(seed);
  const team = base.map(([cls, element], i) => E.createCharacter({ name: 'P' + i, cls, element, level: 6, isHero: !i }));
  const state = { ws: { gone: {}, keys: {} } }, known = {}, rows = [];
  const top = () => Math.max(...team.map(c => c.level));
  for (const [area, key] of route(world, mode)) {
    const map = AR.id(area), row = { id: area + '/' + key, level: top(), losses: 0, rounds: [] };
    for (const c of team) c.hp = null;
    while (!AR.cleared(state, map, key)) {
      if (row.losses >= 30) throw Error('Blocked at ' + row.id + ', seed ' + seed);
      const e = AR.encounter(state, map, key);
      row.boss = e.boss;
      const up = team.filter(c => c.hp !== 0);
      // game.js battlers: only explicit format duels bench anyone. A downed
      // teammate remains in the battle, but does not count for enemy scaling.
      const active = e.step.format === 'duel' ? up.slice(0, 1) : team;
      const foes = WQ.units(e.step, e.foes, E.bandLevel(e.level, top(), e.boss), up.length, E, D.BATTLE_FORMATS);
      if (e.boss && e.last) foes[0].isBoss = true;
      const party = active.map(c => E.makeUnit(c, 'party', { tier: E.classTier(c) }));
      const B = E.newBattle(party, foes, { known });
      auto(B);
      const won = B.winner === 'party';
      for (const u of foes) if (B.intel?.party?.[u.uid]) Object.assign(known[E.creatureKey(u)] ||= {}, B.intel.party[u.uid]);
      party.forEach((u, i) => {
        E.recordAffinity(active[i], u);
        const max = E.charStats(active[i]).maxHp;
        const hp = u.dead ? 0 : Math.max(1, Math.min(max, Math.round(u.hp)));
        active[i].hp = hp === max ? null : hp;
      });
      let xp = Math.round(foes.reduce((sum, u) => sum + E.foeXp(u.level, u.isBoss), 0) * AR.xpRate(e.level, top(), won));
      if (!won) xp = Math.round(xp / 4);
      for (const c of team) {
        const gain = E.gainXp(c, active.includes(c) ? xp : Math.round(xp / 2));
        if (!won || gain.levels) c.hp = null;
      }
      if (won) {
        row.rounds.push(B.round);
        AR.winRound(state, map, key);
      } else row.losses++; // keep cleared parts, just as a retry from the inn does
    }
    rows.push(row);
  }
  return rows;
}

const [runs = '1', party = 'fire+healer', seed = '5', mode = 'all'] = process.argv.slice(2);
if (!Number.isSafeInteger(+runs) || +runs < 1 || !Object.hasOwn(PARTIES, party) || !Number.isSafeInteger(+seed) || !['all', 'main', 'chip'].includes(mode))
  throw Error('Expected: [positive runs] [party from area_balance.js] [integer seed] [all|main|chip]');
const median = values => values.sort((a, b) => a - b)[values.length >> 1];
for (const world of AR.worlds) {
  const walks = Array.from({ length: +runs }, (_, i) => walk(world, PARTIES[party], +seed + i, mode));
  console.log(world.name, mode, party, 'tier 1, level 6 start, seed', seed, 'runs', runs);
  console.log('Fight                       Level  Rounds per part  Total losses');
  walks[0].forEach((row, i) => {
    const rows = walks.map(w => w[i]);
    const parts = row.rounds.map((_, j) => median(rows.map(r => r.rounds[j]))).join('+');
    console.log((row.id + (row.boss ? ' *' : '')).padEnd(28), String(median(rows.map(r => r.level))).padEnd(6), parts.padEnd(16), rows.reduce((t, r) => t + r.losses, 0));
  });
}
