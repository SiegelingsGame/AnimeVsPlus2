#!/usr/bin/env node
/* The scenes at quest markers (js/site_scenes.js): every stop has one, every step is well formed, and the new fights are fair.
 * --table prints how often a plain party wins each fight. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis;
require('./portal_tiles.js').load(['site_scenes', 'rift_scenes']); // every universe, then the scenes
const S = AVSiteScenes, D = AVData, E = AVEngine, WQ = AVWillowmere;
const atlas = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/sprites.json'), 'utf8')), art = atlas.frames || atlas;
const sounds = fs.readFileSync(path.join(__dirname, '../js/audio.js'), 'utf8'), items = AVWorld.ITEMS;
const VERBS = { enter: 1, spring: 1, leave: 1, say: 2, note: 1, jolt: 1, clue: 0, ask: 4, act: 3, edge: 0, gift: 2, fight: 0 };

// every stop has a scene, and every scene has a stop
const points = new Map();
AVWorld.overworld().sideQuests.forEach((q, i) => q.points.forEach((p, k) => points.set(`scout:${i}:${k}`, p)));
for (const [id, q] of WQ.entries) q.objectives.forEach((o, k) => points.set(`${id}:${k}`, o));
D.REGIONS.forEach((r, ri) => r.stages.forEach((st, si) => { const key = `stage:${ri}:${si}`; if (!S.scenes[key]) return; // an ambush at a story battle, whose foes are the battle's own
  points.set(key, { kind: 'fight', label: st.name, level: st.level, enemies: st.foes.map(i => r.enemies[i]) }); assert(S.scenes[key].reach >= 2 && S.scenes[key].reach <= 5, `${key}: springs before the ring, in sight of its place`); }));
for (const key of Object.keys(S.scenes)) assert(points.has(key), `${key} belongs to a quest stop`);
const quiet = // conversations and shops are played with their owner
  [...points].filter(([key, o]) => !S.scenes[key] && !['talk', 'shop'].includes(o.kind)).map(([key]) => key);
assert.deepEqual(quiet, [], 'every stop needs a scene');
const ours = new Set(AVWorldQuestData.worlds.flatMap(w => [w.giver, ...Object.values(w.people || {})]).filter(Boolean).map(p => p.name)), ART = key => art[key] || /^(mon_|w_|en_)/.test(key); // drawn in code: the browser test asks the renderer
assert.equal(S.SCOUT_LEVEL.length, AVWorld.overworld().sideQuests.length);

let fights = 0, prompts = 0, choices = 0;
const seen = new Set();
for (const [key, scene] of Object.entries(S.scenes)) {
  const universe = WQ.quests[key.split(':')[0]]?.universe, point = points.get(key), own = point.kind === 'fight', lists = S.lists(scene);
  for (const [id, [sprite, name]] of Object.entries(scene.cast)) {
    assert(ART(sprite), `${key}: ${name} (${id}) has art: ${sprite}`);
    assert(JSON.stringify(scene.steps).includes(`"${id}"`), `${key}: ${name} does something`);
    const there = universe && AVWorld.getMap(point.map).npcs.some(n => n.name === name);
    assert(!there || ours.has(name), `${key}: ${name} is not ours to give lines to`);
  }
  // a quest's own foes join the cast as f0, f1, f2, in every version the player's answers can make
  const versions = universe && own ? [point, ...(point.variants || [])].filter(v => v.rounds).map(v => v.rounds[0].length) : [], cast = { ...scene.cast };
  for (let i = 0; i < Math.min(...versions, 3) && versions.length; i++) cast['f' + i] = true;
  if (versions.length) for (let i = 0; i < Math.max(...versions); i++) assert(JSON.stringify(scene.steps).includes(`"f${i}"`), `${key}: foe ${i} is on the stage before the fight`);
  if (point.ask) assert(!lists.flat().some(s => s[0] === 'clue'), `${key}: the answer is told after the question`);
  const has = lists.flat().map(s => s[0]);
  assert(has.some(k => ['ask', 'act', 'fight', 'enter'].includes(k)), `${key}: something happens`);
  if (has.includes('fight')) fights++; if (has.includes('act')) prompts++; if (has.includes('ask')) choices++;
  for (const steps of lists) steps.forEach((s, i) => {
    const [kind, ...a] = s, at = `${key} ${kind}`;
    assert(kind in VERBS && a.length >= VERBS[kind], `${at}: known step with its parts`);
    if (['enter', 'leave', 'spring'].includes(kind)) a.forEach(id => assert(cast[id], `${at}: ${id} is in the cast`));
    if (kind === 'say') assert(cast[a[0]], `${at}: ${a[0]} is in the cast`);
    if (['say', 'note', 'ask'].includes(kind)) { const text = kind === 'note' ? a[0] : a[1]; assert(text.length <= 190, `${at}: fits the dialog: ${text}`); assert(!/['"]/.test(text), `${at}: curly quotes: ${text}`); seen.add(text); }
    if (kind === 'ask') { assert(!a[0] || cast[a[0]]); assert(a.length >= 4); a.slice(2).forEach(([label, then]) => { assert(label.length <= 40, `${at}: ${label}`); assert(Array.isArray(then)); }); }
    if (kind === 'act') assert(a[0].length <= 22 && a[1].length && a[2].length, `${at}: both outcomes`);
    if (kind === 'jolt') assert(new RegExp(`\\b${a[0]}\\b`).test(sounds), `${at}: sound ${a[0]}`);
    if (kind === 'gift') assert(items[a[0]], `${at}: item ${a[0]}`);
    if (kind === 'fight') {
      assert.equal(i, steps.length - 1, `${at}: ends its branch`);
      assert.equal(!a[0], own, `${at}: ${own ? 'the quest names the foes' : 'the scene names the foes'}`);
      a[0]?.forEach(([id, cls, el]) => assert(scene.cast[id] && D.CLASSES[cls] && D.ELEMENTS[el], `${at}: ${id} ${cls} ${el}`));
    }
  });
  if (has.includes('fight')) assert(!lists.flat().some(s => s[0] === 'gift'), `${key}: gifts are paid at the end of a scene, so not in one that can fight`);
  if (own && !universe) for (const foe of point.enemies) assert(S.spriteOf(scene, foe.name), `${key}: ${foe.name} is on the stage before the fight`);
  const last = steps => { const s = steps.at(-1); return s && (s[0] === 'fight' || s[0] === 'ask' && s.slice(3).every(r => last(r[1]))); };
  if (own) assert(last(scene.steps), `${key}: every way through ends in the fight`);
}
assert(fights >= 30 && prompts >= 20 && choices >= 30, `a mix: ${fights} fights, ${prompts} prompts, ${choices} choices`);

// ---- the new fights, fought by the AI for both sides
const TEAM = [['FIGHTER', 'FIRE'], ['MAGE', 'ICE'], ['SWORDSMAN', 'SWORD'], ['RANGER', 'RANGED'], ['TANK', 'EARTH'], ['ASSASSIN', 'DARK']]; // a different one leads each battle
const win = (key, level, size, n = 60) => {
  const scene = S.scenes[key], steps = S.lists(scene).flat().find(s => s[0] === 'fight'); let won = 0;
  for (let i = 0; i < n; i++) {
    E.seed(1000 + i);
    const party = Array.from({ length: size }, (_, k) => TEAM[(i + k) % TEAM.length]).map(([cls, element], k) => E.createCharacter({ name: `P${k}`, cls, element, level, isHero: !k }));
    const foes = S.foes(scene, steps[1], size).map(f => E.makeEnemy(f, E.bandLevel(key.startsWith('scout') ? S.SCOUT_LEVEL[key.split(':')[1]] : levelOf(key), level)));
    if (fight(party, foes)) won++;
  }
  return won / n;
};
const levelOf = key => { const q = WQ.quests[key.split(':')[0]], r = WQ.givers[q.giver].region || 0; return r ? D.REGIONS[r].minLevel : Math.max(1, Math.min(4, q.requires.length)); };
function fight(party, foes) {
  const B = E.newBattle(party.map(c => E.makeUnit(c, 'party', { tier: E.classTier(c) })), foes);
  for (let guard = 0; !B.over && guard < 3000; guard++) {
    const turn = E.nextTurn(B);
    if (!turn || B.over || turn.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) {
      const c = E.aiChoose(B, turn.unit), done = E.act(B, turn.unit, c.action, c.target);
      if (!done.ok) { E.act(B, turn.unit, 'block'); break; }
      if (!done.keepTurn) break;
    }
  }
  return B.winner === 'party';
}
const rows = [];
for (const [key, scene] of Object.entries(S.scenes)) {
  if (points.get(key).kind === 'fight' || !S.lists(scene).flat().some(s => s[0] === 'fight')) continue;
  const base = key.startsWith('scout') ? S.SCOUT_LEVEL[key.split(':')[1]] : levelOf(key), size = base < 5 ? 1 : 3, rate = win(key, base, size);
  rows.push([key, base, size, rate]);
}
if (process.argv.includes('--table')) for (const [key, l, n, r] of rows) console.log(`${key.padEnd(30)} level ${l}, party of ${n}: ${Math.round(r * 100)}%`);
for (const [key, l, n, r] of rows) assert(r >= 0.6, `${key}: a level ${l} party of ${n} wins ${Math.round(r * 100)}%`);
console.log(`site scenes OK: ${Object.keys(S.scenes).length} scenes, ${fights} with a fight, ${prompts} with a prompt, ${choices} with a choice`);
