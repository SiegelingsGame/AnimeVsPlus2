#!/usr/bin/env node
/* Fullmetal Alchemist portal campaign (js/anime_journeys.js): Central City -> Xerxes Ruins -> The Gate of Truth.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn;
 * link arrivals are walkable; guards and `requires` name real fights; every fight uses a real FMA card and a
 * sprite the renderers can draw (an atlas key, a cls_* key the LPC class sprites resolve, or a named card sprite); Truth is the boss.
 * Egypt props (egypt_*) are drawn by js/egypt_assets.js rather than the atlas, so they count as drawable scenery.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_fma_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'lpc_named_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
const EGYPT = new Set(['egypt_pyramid', 'egypt_pillar', 'egypt_vase']);
const drawable = key => !!sprites[key] || EGYPT.has(key) || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length) || !!AVLpcData.sheets[(globalThis.AVLpcAlias || {})[key]];

const AREAS = ['centralcity', 'xerxes', 'truthgate'];
const fma = AJ.campaigns.find(c => c.universe === 'Full Metal Alchemist');
assert(fma, 'Fullmetal Alchemist has a campaign');
assert.strictEqual(AJ.campaigns.filter(c => c.universe === 'Full Metal Alchemist').length, 1, 'one FMA campaign');
assert.strictEqual(fma.start, 'centralcity', 'the campaign starts in Central City');
assert(drawable(fma.icon), `campaign icon ${fma.icon} can be drawn`);

// every campaign owns its own areas (pushing onto `campaigns` and `grouped` keeps them paired)
for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, fma, `${key} belongs to the FMA campaign`);
assert.strictEqual(AJ.scenes.get(AJ.id('shibuya')).campaign.name, 'Demon Slayer', 'Demon Slayer keeps its own Shibuya');
assert.strictEqual(AJ.scenes.get(AJ.id('magnolia')).campaign.universe, 'Fairy Tail', 'Fairy Tail keeps Magnolia');

function blockedSet(m) {
  const b = new Set();
  for (const o of m.objs) if (o.block) b.add(W.key(o.x, o.y));
  for (const n of m.npcs) b.add(W.key(n.x, n.y));
  for (const bl of m.buildings) for (let y = bl.y; y < bl.y + bl.d; y++) for (let x = bl.x; x < bl.x + bl.w; x++)
    if (!(x === bl.door.x && y === bl.door.y)) b.add(W.key(x, y));
  return b;
}
const walkable = (m, blocked, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !W.BLOCKING.has(W.get(m, x, y)) && !blocked.has(W.key(x, y));
const CUSTOM = new Set(['anime_train', 'lm_portal']); // custom-drawn link art (js/anime_journey_art.js)
const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];

let checks = 0;
const fightKeys = [];
for (const key of AREAS) {
  const id = AJ.id(key), scene = AJ.scenes.get(id), m = W.getMap(id);
  assert(m && m.w === scene.size[0] && m.h === scene.size[1], `${key} builds`);
  const blocked = blockedSet(m), { x: sx, y: sy } = m.spawn;
  assert(walkable(m, blocked, sx, sy), `${key}: spawn ${sx},${sy} is walkable`);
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
    assert(near.some(([dx, dy]) => seen.has(W.key(x + dx, y + dy))), `${key}: ${what} at ${x},${y} can be reached from the spawn`);
  };
  for (const o of m.objs) {
    if (o.act) reach(o.x, o.y, o.name || o.key);
    assert(drawable(o.key) || CUSTOM.has(o.key), `${key}: prop ${o.key} can be drawn`);
    if (o.act === 'anime_journey_battle') assert(drawable(o.key), `${key}: fight marker ${o.key} can be drawn`);
  }
  for (const n of m.npcs) { reach(n.x, n.y, n.name); assert(drawable(n.key), `${key}: ${n.name} sprite ${n.key} can be drawn`); }
  for (const [x, y, name, target, sprite, , requires, destination] of scene.links || []) {
    assert(AJ.scenes.has(AJ.id(target)), `${key}: link "${name}" goes to a known area (${target})`);
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the FMA campaign`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    const card = cards.get(f.card);
    assert(card && card.u === 'Full Metal Alchemist', `${key}: fight ${f.key} uses a real FMA card (${f.card})`);
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['spar', 'barry', 'lust', 'zampano', 'scar', 'kimblee', 'father', 'truth']);
const boss = AJ.scenes.get(AJ.id('truthgate')).fights.find(f => f.boss);
assert(boss && boss.card === 'Truth' && boss.requires === 'father', 'the Gate of Truth ends with Truth as the boss, behind Father');
// the route out of each area is guarded by that area's last fight
assert.strictEqual(AJ.scenes.get(AJ.id('centralcity')).links[0][6], 'lust', 'the train to the desert opens after Lust');
assert.strictEqual(AJ.scenes.get(AJ.id('xerxes')).links[1][6], 'kimblee', 'the circle to the Gate opens after Kimblee');
// the desert actually uses the Egypt props
assert(AJ.scenes.get(AJ.id('xerxes')).scenery.some(([k]) => k === 'egypt_pyramid'), 'Xerxes has pyramids');

// the engine keeps a card fight's own sprite on the battle unit
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
const u = AVEngine.makeEnemy(boss, 7, { isBoss: true, gear: { title: null, arm: null, pet: null } });
assert.strictEqual(u.sprite, 'cd_Truth', 'Truth battles with his own sprite');
assert.strictEqual(u.name, 'Truth', 'Truth battles with his card');

console.log(`FMA campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
