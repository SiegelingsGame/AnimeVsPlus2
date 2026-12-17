#!/usr/bin/env node
/* Scenario quests (js/scenario_quests.js): the Souls scenarios played as quests inside the Souls maps.
 * Every Souls scenario is placed exactly once, in an area that exists, with a giver standing on a walkable,
 * free tile that the giver's area actually builds as a scenario_quest NPC. Each arc opens in order, the board
 * turns into a quest log (arcs run side by side), and a finished quest points at the next one.
 * Usage: node tools/test_scenario_quests.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'world', 'scenario_data', 'scenario_quests', 'missions', 'souls_overworld', 'souls_journey', 'anime_journeys'])
  require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, M = AVMissions, Q = AVScenarioQuests, SRC = AVScenarioData;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;

const souls = SRC.universes.Souls;
const placed = Q.universes.Souls.arcs.flatMap(a => a.quests.map(q => q[0]));
assert.strictEqual(new Set(placed).size, placed.length, 'no Souls scenario is placed twice');
assert.deepStrictEqual([...placed].sort(), souls.map(m => m.id).sort(), 'every Souls scenario is placed in the world');
assert.deepStrictEqual(Q.universes.Souls.arcs.map(a => a.game), ['Dark Souls III', 'Bloodborne', 'Elden Ring', 'Elden Ring · Shadow of the Erdtree']);

// Board: a quest log of four arcs, side by side, each quest waiting on the one before it.
const b = M.board('Souls');
assert(b.quests, 'the Souls board is a quest log');
assert.strictEqual(b.chapters.length, 4);
assert.strictEqual(b.missions.length, souls.length);
assert(b.missions.every(m => m.place), 'every Souls quest has a place');
const keys = {};
for (const ch of b.chapters) {
  assert(ch.name && ch.intro, `${ch.name} has a name and intro`);
  assert(M.chapterOpen(keys, b, ch.number), `${ch.name} is open from the start (the world gates it)`);
  assert.strictEqual(M.status(keys, ch.missions[0]).state, 'open', `${ch.name} first quest is open`);
  ch.missions.slice(1).forEach((m, i) => {
    assert.strictEqual(M.status(keys, m).state, 'locked', `${m.title} waits for the quest before it`);
    assert.deepStrictEqual(m.requires, [ch.missions[i].id]);
  });
}
const [first, second] = b.chapters[0].missions;
for (let r = 0; r < first.rounds.length; r++) M.winRound(keys, first, r);
assert.strictEqual(M.status(keys, second).state, 'open', 'finishing a quest opens the next in its arc');
assert.strictEqual(M.nextQuest(first), second);
assert.strictEqual(M.nextQuest(b.chapters[0].missions.at(-1)), null);
assert(!b.missions.some(m => /Brygenwerth|Remeberance|Hoarax/.test(m.title)), 'export misspellings are put right');
assert(!M.board('Naruto').quests, 'universes without quests keep the plain board');

// World: each giver is built in its area on a walkable tile nobody else stands on, with a real sprite.
const blockedBy = (m, self) => {
  const b = new Set();
  for (const o of m.objs) if (o.block !== false) b.add(W.key(o.x, o.y));
  for (const n of m.npcs) if (n !== self) b.add(W.key(n.x, n.y));
  for (const f of Object.keys(m.fieldEncounters || {})) b.add(f);
  return b;
};
let givers = 0;
for (const area of Q.areas()) {
  const scene = AJ.scenes.get(AJ.id(area));
  assert(scene, `${area} is a journey area`);
  const m = W.getMap(AJ.id(area));
  const wanted = Q.at(area);
  for (const q of wanted) {
    const npc = m.npcs.find(n => n.act === 'scenario_quest' && n.quest === q.id);
    assert(npc, `${area}: ${q.giver} stands in the area`);
    assert(sprites[npc.key], `${q.giver} sprite ${npc.key} exists`);
    assert(!W.BLOCKING.has(W.get(m, npc.x, npc.y)), `${area}: ${q.giver} at ${npc.x},${npc.y} stands on open ground`);
    assert(!blockedBy(m, npc).has(W.key(npc.x, npc.y)), `${area}: ${q.giver} at ${npc.x},${npc.y} shares no tile`);
    assert(Math.abs(npc.x - m.spawn.x) + Math.abs(npc.y - m.spawn.y) > 1, `${area}: ${q.giver} does not crowd the arrival tile`);
    const mission = b.byId.get(q.id);
    assert.strictEqual(mission.place.area, area);
    assert(q.line.length > 40 && !/database/i.test(q.line), `${q.giver} has a story line`);
    givers++;
  }
}
assert.strictEqual(givers, souls.length);
console.log(`Scenario quests: ${givers} Souls quests in ${Q.areas().length} areas across ${b.chapters.length} arcs (${b.chapters.map(c => `${c.name} ${c.missions.length}`).join(', ')}).`);
