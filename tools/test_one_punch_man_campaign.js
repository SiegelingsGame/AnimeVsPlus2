#!/usr/bin/env node
/* One Punch Man portal campaign (js/anime_journeys.js): Hero Association HQ → ruined A-City → alien mothership.
 * Every area builds, the spawn is walkable, and every travel link, fight, guide, medic and portal can be
 * reached on foot from the spawn. Link arrival tiles are walkable, guards name real fights, card fights use
 * real One Punch Man cards, and every map sprite exists (card fights use their card's own sprite, js/lpc_named_data.js).
 * Walking follows explore.js: blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_one_punch_man_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'lpc_named_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const custom = new Set(['anime_capsule', 'anime_screen', 'anime_neon', 'anime_train', 'anime_stair']); // drawn in js/anime_journey_art.js
const hasSprite = k => !!sprites[k] || custom.has(k) || !!AVLpcData.sheets[(globalThis.AVLpcAlias || {})[k]];
const cards = new Map(AVVS.cards.map(c => [c.n, c]));

const campaign = AJ.campaigns.find(c => c.universe === 'One Punch Man');
assert(campaign, 'One Punch Man has a portal campaign');
assert.equal(campaign.start, 'herohq', 'the campaign starts at Hero Association HQ');
const keys = ['herohq', 'acity', 'mothership'];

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

let checks = 0;
for (const key of keys) {
  const id = AJ.id(key), scene = AJ.scenes.get(id);
  assert(scene, `${key} is a campaign area`);
  assert.equal(scene.campaign, campaign, `${key} belongs to the One Punch Man campaign`);
  const m = W.getMap(id);
  assert(m && m.w === scene.size[0] && m.h === scene.size[1], `${key} builds`);
  const blocked = blockedSet(m);
  const { x: sx, y: sy } = m.spawn;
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
    assert(hasSprite(o.key), `${key}: sprite ${o.key} at ${o.x},${o.y} exists`);
    if (o.act) reach(o.x, o.y, o.name || o.key);
  }
  for (const n of m.npcs) { assert(hasSprite(n.key), `${key}: NPC sprite ${n.key} exists`); reach(n.x, n.y, n.name); }
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(keys.includes(target), `${key}: link "${name}" stays in the campaign (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    if (f.card) {
      assert(cards.has(f.card), `${key}: fight ${f.key} uses a real card (${f.card})`);
      assert.equal(cards.get(f.card).u, 'One Punch Man', `${key}: ${f.card} is a One Punch Man card`);
      assert.equal(f.sprite, `cd_${f.card}`, `${key}: ${f.card} uses its own sprite`);
    }
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    checks++;
  }
}
// Each area links back the way it came, so the player is never stranded.
for (const [from, to] of [['herohq', 'acity'], ['acity', 'herohq'], ['acity', 'mothership'], ['mothership', 'acity']]) {
  assert(AJ.scenes.get(AJ.id(from)).links.some(l => l[3] === to), `${from} links to ${to}`);
}
const ship = AJ.scenes.get(AJ.id('mothership'));
assert(ship.fights.some(f => f.card === 'Lord Boros' && f.boss && f.requires === 'geryuganshoop'), 'Lord Boros is the boss, after Geryuganshoop');
assert(AJ.scenes.get(AJ.id('acity')).links.find(l => l[3] === 'mothership')[6] === 'melzargard', 'Melzargard guards the way to the ship');
// Campaign groups no longer depend on array order: every area's campaign starts its own group.
for (const s of AJ.scenes.values()) assert(s.campaign && AJ.scenes.has(AJ.id(s.campaign.start)), `${s.name} has a campaign`);
assert.equal(AJ.scenes.get(AJ.id('hueco')).campaign.universe, 'Bleach', 'Hueco Mundo keeps its own campaign');
console.log(`One Punch Man campaign OK: ${keys.length} areas, ${checks} reach/link/fight checks`);
