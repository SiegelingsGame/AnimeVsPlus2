#!/usr/bin/env node
/* My Hero Academia portal campaign (js/anime_journeys.js): the three areas build, the spawn is walkable,
 * and every travel link, fight, guide, medic and portal can be reached on foot from the spawn.
 * Link arrival tiles must be walkable, guards and `requires` must name real fights, and every fight
 * uses a real card with art on the map (its own card sprite or a named stand-in).
 * Walking follows explore.js: blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_mha_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const cards = new Set(AVVS.cards.filter(c => c.u === 'My Hero Academia').map(c => c.n));
const CUSTOM = new Set(['mha_tank', 'anime_train', 'anime_neon']); // drawn in js/anime_journey_art.js
const hasArt = key => !!sprites[key] || CUSTOM.has(key);

function blockedSet(m) {
  const b = new Set();
  for (const o of m.objs) if (o.block) b.add(W.key(o.x, o.y));
  for (const n of m.npcs) b.add(W.key(n.x, n.y));
  for (const bl of m.buildings) for (let y = bl.y; y < bl.y + bl.d; y++) for (let x = bl.x; x < bl.x + bl.w; x++)
    if (!(x === bl.door.x && y === bl.door.y)) b.add(W.key(x, y));
  return b;
}
const walkable = (m, blocked, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !W.BLOCKING.has(W.get(m, x, y)) && !blocked.has(W.key(x, y));
const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const campaign = AJ.campaigns.find(c => c.universe === 'My Hero Academia');
assert(campaign, 'My Hero Academia has a campaign');
assert.equal(campaign.start, 'uahigh');
const scenes = [...AJ.scenes.entries()].filter(([, s]) => s.campaign === campaign);
assert.deepEqual(scenes.map(([, s]) => s.key), ['uahigh', 'herostreets', 'nomufactory'], 'campus, streets, factory');
assert(scenes[0][1].portal && scenes[0][1].medic, 'the campus has the Willowmere Portal and a medic');
assert(hasArt(campaign.icon), 'campaign icon exists');

let checks = 0;
for (const [id, scene] of scenes) {
  const m = W.getMap(id);
  assert(m && m.w === scene.size[0] && m.h === scene.size[1], `${id} builds`);
  const blocked = blockedSet(m);
  const { x: sx, y: sy } = m.spawn;
  assert(walkable(m, blocked, sx, sy), `${id}: spawn ${sx},${sy} is walkable`);
  const seen = new Set([W.key(sx, sy)]), queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of near) {
      const nx = x + dx, ny = y + dy, k = W.key(nx, ny);
      if (!seen.has(k) && walkable(m, blocked, nx, ny)) { seen.add(k); queue.push([nx, ny]); }
    }
  }
  const reach = (x, y, what) => {
    checks++;
    assert(near.some(([dx, dy]) => seen.has(W.key(x + dx, y + dy))), `${id}: ${what} at ${x},${y} can be reached from the spawn`);
  };
  for (const o of m.objs) {
    if (o.act) reach(o.x, o.y, o.name || o.key);
    assert(hasArt(o.key), `${id}: prop ${o.key} at ${o.x},${o.y} has art`);
  }
  for (const n of m.npcs) reach(n.x, n.y, n.name);
  for (const b of m.buildings) assert(b.x >= 2 && b.y >= 2 && b.x + b.w <= m.w - 2 && b.y + b.d <= m.h - 2, `${id}: ${b.name} sits inside the map`);
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(AJ.scenes.has(AJ.id(target)), `${id}: link "${name}" goes to a known area (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${id}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${id}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    assert(cards.has(f.card), `${id}: fight ${f.key} uses a real My Hero Academia card (${f.card})`);
    assert(sprites[f.sprite || `cd_${f.card}`], `${id}: fight ${f.key} has map art (${f.sprite || `cd_${f.card}`})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${id}: ${f.key} requires a fight here (${f.requires})`);
    checks++;
  }
  if (scene.guide) assert(sprites[scene.guide[3]], `${id}: guide sprite ${scene.guide[3]} exists`);
}
const factory = AJ.scenes.get(AJ.id('nomufactory'));
assert(factory.fights.some(f => f.card === 'All For One' && f.boss && f.requires === 'nomu'), 'the campaign ends with All For One, after the Nomu');
// Every other campaign keeps its own areas and order (the block only appends).
assert.deepEqual(AJ.campaigns.slice(0, 4).map(c => c.start), ['shibuya', 'britannia', 'earth', 'hueco']);
console.log(`My Hero Academia campaign OK: ${scenes.length} areas, ${checks} reach/link/fight checks`);
