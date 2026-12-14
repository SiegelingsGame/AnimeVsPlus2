#!/usr/bin/env node
/* Black Clover portal campaign (js/anime_journeys.js): the campaign is registered for the Black Clover universe,
 * its three areas build, the spawn is walkable, and every travel link, fight, guide, medic and portal can be
 * reached on foot from the spawn. Links arrive on walkable tiles, guards and `requires` name real fights,
 * card fights use real cards with sprites, and the run ends with the Zagred boss.
 * Walking follows explore.js: blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_black_clover_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const cards = new Set(AVVS.cards.map(c => c.n));
const AREAS = ['clovercapital', 'forsaken', 'shadowpalace'];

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

const bc = AJ.campaigns.find(c => c.universe === 'Black Clover');
assert(bc, 'Black Clover has a campaign');
assert.equal(bc.start, 'clovercapital', 'Black Clover starts in the Royal Capital');
assert(sprites[bc.icon], `campaign icon ${bc.icon} exists`);
const ours = [...AJ.scenes.values()].filter(s => s.campaign === bc).map(s => s.key);
assert.deepEqual(ours, AREAS, 'Black Clover areas are the capital, the Forsaken Realm and the Shadow Palace');
// Every campaign must still pair with its own areas (blocks from other campaigns push in the same way).
for (const c of AJ.campaigns) assert.equal(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} start area belongs to it`);

let checks = 0;
for (const key of AREAS) {
  const id = AJ.id(key), scene = AJ.scenes.get(id), m = W.getMap(id);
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
  for (const o of m.objs) if (o.act) reach(o.x, o.y, o.name || o.key);
  for (const n of m.npcs) reach(n.x, n.y, n.name);
  // Nothing stands on top of anything else: props, people and building footprints each get their own tiles.
  const taken = new Map();
  for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) taken.set(W.key(x, y), b.name);
  for (const t of [...m.objs, ...m.npcs]) {
    const k = W.key(t.x, t.y), what = t.name || t.key;
    assert(!taken.has(k), `${key}: ${what} at ${t.x},${t.y} overlaps ${taken.get(k)}`);
    taken.set(k, what);
  }
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the campaign (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    if (f.card) {
      assert(cards.has(f.card), `${key}: fight ${f.key} uses a real card (${f.card})`);
      assert(sprites[`cd_${f.card}`], `${key}: fight ${f.key} has a sprite (cd_${f.card})`);
    } else assert(sprites[f.sprite], `${key}: fight ${f.key} has a sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    checks++;
  }
  if (scene.guide) assert(sprites[scene.guide[3]], `${key}: guide sprite ${scene.guide[3]} exists`);
}
const palace = AJ.scenes.get(AJ.id('shadowpalace'));
assert(palace.fights.some(f => f.card === 'Zagred' && f.boss && f.requires === 'langris'), 'Zagred is the boss, after Langris');
assert(AJ.scenes.get(AJ.id('forsaken')).links.some(l => l[3] === 'shadowpalace' && l[6] === 'fana'), 'Fana guards the palace gate');
assert(AJ.scenes.get(AJ.id('clovercapital')).portal, 'the Royal Capital has a Willowmere Portal');
console.log(`black clover campaign OK: ${AREAS.length} areas, ${checks} reach/link/fight checks`);
