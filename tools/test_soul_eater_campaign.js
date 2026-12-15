#!/usr/bin/env node
/* Soul Eater portal campaign (js/anime_journeys.js): Death City -> The Witch-Hunt Road -> The Kishin's Chamber.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn;
 * link arrivals are walkable; guards and `requires` name real fights; every fight uses a real Soul Eater card and a
 * sprite the renderers can draw (an atlas key, or a cls_* key the LPC class sprites resolve); Asura is the boss, behind Medusa.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_soul_eater_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
const drawable = key => !!sprites[key] || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length);

const AREAS = ['deathcity', 'witchroad', 'kishin'];
const se = AJ.campaigns.find(c => c.universe === 'Soul Eater');
assert(se, 'Soul Eater has a campaign');
assert.strictEqual(AJ.campaigns.filter(c => c.universe === 'Soul Eater').length, 1, 'one Soul Eater campaign');
assert.strictEqual(se.start, 'deathcity', 'the campaign starts in Death City');
assert(AJ.scenes.get(AJ.id('deathcity')).portal, 'Death City has the Willowmere Portal');
assert(drawable(se.icon), `campaign icon ${se.icon} can be drawn`);

// every campaign owns its own areas (pushing onto `campaigns` and `grouped` keeps them paired)
for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, se, `${key} belongs to the Soul Eater campaign`);
for (const [, s] of AJ.scenes) assert(s.campaign !== se || AREAS.includes(s.key), `${s.key} is a known Soul Eater area`);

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
    if (o.act === 'anime_journey_battle') assert(drawable(o.key), `${key}: fight marker ${o.key} can be drawn`);
  }
  for (const n of m.npcs) { reach(n.x, n.y, n.name); assert(drawable(n.key), `${key}: ${n.name} sprite ${n.key} can be drawn`); }
  for (const [x, y, name, target, sprite, , requires, destination] of scene.links || []) {
    assert(AJ.scenes.has(AJ.id(target)), `${key}: link "${name}" goes to a known area (${target})`);
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the Soul Eater campaign`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    const card = cards.get(f.card);
    assert(card && card.u === 'Soul Eater', `${key}: fight ${f.key} uses a real Soul Eater card (${f.card})`);
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['spar', 'ripper', 'eruka', 'free', 'mosquito', 'medusa', 'asura']);
const chamber = AJ.scenes.get(AJ.id('kishin'));
const boss = chamber.fights.find(f => f.boss);
assert(boss && boss.card === 'Asura' && boss.requires === 'medusa', 'the Kishin’s Chamber ends with Asura as the boss, behind Medusa');
assert.strictEqual(chamber.fights.filter(f => f.boss).length, 1, 'one boss');
// the route out of each area is guarded by that area's fight
assert.strictEqual(AJ.scenes.get(AJ.id('deathcity')).links[0][6], 'ripper', 'the witch-hunt road opens after the Ripper');
assert.strictEqual(AJ.scenes.get(AJ.id('witchroad')).links[1][6], 'mosquito', 'the Kishin’s chamber opens after Mosquito');

// every foe builds as a battle unit with its card and borrowed sprite
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
for (const key of AREAS) for (const f of AJ.scenes.get(AJ.id(key)).fights) {
  const u = AVEngine.makeEnemy(f, f.level, { isBoss: !!f.boss, hpMult: f.boss ? 0.8 : 0.55, gear: { title: null, arm: null, pet: null } });
  assert(u.hp > 0 && u.moves.basic, `${f.key} builds a battle unit`);
  assert.strictEqual(u.name, f.card, `${f.key} battles with its card`);
  assert.strictEqual(u.sprite, f.sprite, `${f.key} battles with its borrowed sprite`);
}

console.log(`Soul Eater campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
