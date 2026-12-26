#!/usr/bin/env node
/* Class deeds (js/class_deeds.js): every deed fits its scene, every class has enough of them, and the titles work in a battle. */
const assert = require('node:assert/strict');
require('./portal_tiles.js').load(['site_scenes', 'rift_scenes', 'class_deeds']);
const CD = AVClassDeeds, S = AVSiteScenes, D = AVData, E = AVEngine, WQ = AVWillowmere, per = {};
const curly = text => { assert(text.length <= 190, `fits the dialog: ${text}`); assert(!/['"]/.test(text), `curly quotes: ${text}`); };
for (const [key, deed] of Object.entries(CD.deeds)) {
  const scene = S.scenes[key], point = WQ.quests[key.split(':')[0]]?.objectives[key.split(':')[1]];
  assert(scene && CD.askOf(scene), `${key}: has a scene with a question`);
  assert(deed.cls.length && deed.cls.length < 3); deed.cls.forEach(c => { assert(D.CLASSES[c], `${key}: ${c}`); per[c] = (per[c] || 0) + 1; });
  assert(deed.label.length <= 40, `${key}: ${deed.label}`); curly(deed.label);
  assert(AVWorld.ITEMS[deed.gift[0]] && deed.gift[1] >= 1 && deed.gift[1] <= 3, `${key}: gift`);
  const cast = { ...scene.cast, ...(point?.kind === 'fight' && WQ.quests[key.split(':')[0]].universe && { f0: 1 }) };
  for (const [kind, ...a] of deed.steps) { assert(['say', 'note', 'jolt', 'leave'].includes(kind)); if (kind === 'say') curly(a[1]); if (kind === 'note') curly(a[0]); if (kind === 'say' || kind === 'leave') assert(cast[a[0]], `${key}: ${a[0]} is there`); }
  const all = CD.steps(scene, deed), fights = S.lists(scene).flat().some(s => s[0] === 'fight');
  if (deed.peace) { assert(fights && point?.kind !== 'fight', `${key}: only a scene's own foes can be talked round`); assert(all.every(s => s[0] !== 'fight')); }
  else assert.equal(all.at(-1)[0] === 'fight', fights, `${key}: ends as the other replies do`);
}
for (const c of Object.keys(D.CLASSES)) {
  assert(per[c] >= CD.NEEDS.at(-1) + 1, `${c}: ${per[c]} deeds are enough for both titles, with one to spare`);
  assert.equal(CD.titles[c].length, CD.NEEDS.length);
  for (const t of CD.titles[c]) {
    assert.equal(AVVS.titles.filter(x => x.n === t.n).length, 1, `${t.n}: its own name`); assert.equal(E.findTitle(t.n), t);
    assert(!t.av, 'never sold or dropped'); for (const [ab] of t.a) assert(AVTraits.TITLE_FX[ab] || AVTraits.TITLE_RULES[ab], `${t.n}: ${ab}`);
    assert(AVTraits.titleDesc(t).length > 10);
  }
}
// earning: once per scene, whoever does it; titles at the right counts
const state = {}, mine = Object.keys(CD.deeds).filter(k => CD.deeds[k].cls.includes('ASSASSIN'));
assert.equal(CD.earn(state, 'ASSASSIN', mine[0]).title, CD.titles.ASSASSIN[0].n);
assert.equal(CD.earn(state, 'ASSASSIN', mine[0]), null); assert.equal(CD.earn(state, 'TACTICIAN', mine[0]), null);
assert.deepEqual(mine.slice(1, 4).map(k => CD.earn(state, 'ASSASSIN', k).title), [null, null, CD.titles.ASSASSIN[1].n]);
assert.equal(CD.next(state, 'ASSASSIN'), null); assert.equal(CD.next(state, 'MAGE').need, 1);
assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
assert.equal(CD.doer({ cls: ['HEALER'] }, [{ name: 'a', cls: 'MAGE' }, { name: 'b', cls: 'HEALER' }]).name, 'b');

// a title helps, and doesn't win on its own: mirror fights, the wearer on one side
const duel = (cls, name, n = 120) => { let won = 0; for (let i = 0; i < n; i++) { E.seed(500 + i);
  const mk = title => { const c = E.createCharacter({ name: 'x', cls, element: 'WIND', level: 20 }); c.gear = { ...c.gear, title }; return c; };
  const B = E.newBattle([E.makeUnit(mk(name), 'party', { tier: 2 })], [E.makeUnit(mk(null), 'enemy', { tier: 2 })]);
  for (let g = 0; !B.over && g < 2000; g++) { const t = E.nextTurn(B); if (!t || B.over || t.skipped) continue; for (let k = 0; k < 4 && !B.over; k++) { const a = E.aiChoose(B, t.unit), r = E.act(B, t.unit, a.action, a.target); if (!r.ok) { E.act(B, t.unit, 'block'); break; } if (!r.keepTurn) break; } }
  if (B.winner === 'party') won++; } return won / n; };
const rows = Object.keys(D.CLASSES).map(c => [c, duel(c, null), ...CD.titles[c].map(t => duel(c, t.n))]);
if (process.argv.includes('--table')) for (const [c, ...r] of rows) { if (c) console.log(c.padEnd(12), r.map(v => `${Math.round(v * 100)}%`.padStart(5)).join(' ')); }
for (const [c, base, ...with_] of rows) with_.forEach((v, i) => assert(v > base - 0.08 && v < base + 0.3, `${c}, ${CD.titles[c][i].n}: ${Math.round(base * 100)}% without, ${Math.round(v * 100)}% with it`));
console.log(`class deeds OK: ${Object.keys(CD.deeds).length} deeds, ${Object.values(CD.deeds).filter(d => d.peace).length} settle a fight; ${Object.entries(per).map(([c, n]) => `${c} ${n}`).join(', ')}`);
