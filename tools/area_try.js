#!/usr/bin/env node
/* Try other foes, tactics or health for one area fight without editing the data.
 * node tools/area_try.js <area>/<fight> <foes|-> <tactics|-> <health> [more healths]
 *   foes: "A+B/C" is A with B, then C in the next round. tactics: "ENRAGE+STAGGER", or "" for none. health: "1.2" or "1.2+0.5" per round.
 *   `-` keeps what the data has. Example: node tools/area_try.js papermill/foreman - INTIMIDATION 1.4+0.4
 * Prints wins and rounds per part for six parties at three training levels, then wins with 3, 2 and 1 fighters. */
'use strict';
require('./portal_tiles.js').load();
const { parties, measure, walk } = require('./area_balance.js'), AR = globalThis.AVWorldAreas;
const [at, cards, tactics, ...healths] = process.argv.slice(2), [area, key] = (at || '').split('/');
const world = AR.worlds.find(w => w.areas[area]), f = world?.areas[area].fights.find(f => f.key === key && !f.mission);
if (!f || !healths.length) { console.error('usage: node tools/area_try.js <area>/<fight> <foes|-> <tactics|-> <health> [more healths]'); process.exit(1); }
const real = walk(world).levels[at], id = AR.id(area);
if (cards !== '-') { const rounds = cards.split('/').map(r => r.split('+')); delete f.foes; delete f.rounds; if (rounds.length > 1) f.rounds = rounds; else f.foes = rounds[0]; }
if (tactics !== '-') { if (tactics) f.mechanics = tactics.split('+'); else delete f.mechanics; }
for (const h of healths) {
  f.hp = h.split('+').map(Number); console.log(`${at} health ${h}`);
  for (const level of new Set([f.lv, real])) for (const training of ['untrained', 'half', 'trained']) {
    const { each } = parties(id, key, level, 40, 11, false, training);
    console.log(`  lv ${level} ${training.padEnd(10)}${Object.entries(each).map(([who, r]) => `${who} ${Math.round(r.win * 100)}% (${r.parts.join('+')})`).join('  ')}`);
  }
  console.log(`  3/2/1 fighters: ${[3, 2, 1].map(n => Math.round(100 * measure(id, key, f.lv, 100, n).win)).join('/')}%`);
}
