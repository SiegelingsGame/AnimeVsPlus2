#!/usr/bin/env node
/* Solo Leveling portal campaign (js/anime_journeys.js): Hunter Association -> Double Dungeon -> Cartenon Temple.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn;
 * link arrivals are walkable; guards and `requires` name real fights; every fight uses a real JJK card and a
 * sprite the renderers can draw (an atlas key, or a cls_* key the LPC class sprites resolve); the Statue of God is the boss.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_solo_leveling_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
const drawable = key => !!sprites[key] || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length);

const AREAS = ['hunterhq', 'doubledungeon', 'cartenon'];
const sl = AJ.campaigns.find(c => c.universe === 'Solo Leveling');
assert(sl, 'Solo Leveling has a campaign');
assert.strictEqual(sl.start, 'hunterhq', 'the campaign starts at the Hunter Association');
assert(drawable(sl.icon), `campaign icon ${sl.icon} can be drawn`);

// every campaign owns its own areas (pushing onto `campaigns` and `grouped` keeps them paired)
for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, sl, `${key} belongs to the Solo Leveling campaign`);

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
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the Solo Leveling campaign`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    const card = cards.get(f.card);
    assert(card && card.u === 'Solo Leveling', `${key}: fight ${f.key} uses a real Solo Leveling card (${f.card})`);
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['rankcheck', 'dongsuk', 'cerberus', 'kang', 'architect', 'statue']);
const boss = AJ.scenes.get(AJ.id('cartenon')).fights.find(f => f.boss);
assert(boss && boss.card === 'Statue Of God', 'Cartenon Temple ends with the Statue of God as the boss');
assert.strictEqual(boss.card, AVVS.universes.find(u => u.n === 'Solo Leveling').boss, 'the campaign boss is the universe boss');
assert.strictEqual(boss.requires, 'architect', 'the Statue of God waits for the Architect');
// the Statue repels physical hits, so the dungeon's armory sells only elements it takes, and the Architect drops his Ultimate
// (both read by the journey armory / armDrop code of the Zagred tuning PR; inert data on main until then)
const statue = cards.get('Statue Of God'), blocked = new Set([...statue.rp, ...statue.im, ...statue.ab, ...statue.r]);
const armory = AJ.scenes.get(AJ.id('doubledungeon')).armory;
assert(armory && armory.elements.length >= 6, 'the Double Dungeon has an armory');
for (const el of armory.elements) {
  assert(AVData.ELEMENTS[el], `armory element ${el} is a real element`);
  assert(!blocked.has(el), `armory element ${el} is one the Statue of God takes`);
}
assert(drawable(armory.sprite), `armory sprite ${armory.sprite} can be drawn`);
const architect = AJ.scenes.get(AJ.id('cartenon')).fights.find(f => f.key === 'architect');
assert.strictEqual(architect.armDrop, 'ultimate', 'the Architect drops his Ultimate');
assert(!blocked.has(cards.get('Architect').m[2][2]), 'the Architect’s Ultimate is an element the Statue takes');

// the route out of each area is guarded by that area's fight
assert.strictEqual(AJ.scenes.get(AJ.id('hunterhq')).links[0][6], 'dongsuk', 'the dungeon gate opens after Hwang Dongsuk');
assert.strictEqual(AJ.scenes.get(AJ.id('doubledungeon')).links[1][6], 'kang', 'the temple opens after Kang Tae Shik');

// the engine keeps a card fight's borrowed sprite on the battle unit
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
const u = AVEngine.makeEnemy(boss, 7, { isBoss: true, gear: { title: null, arm: null, pet: null } });
assert.strictEqual(u.sprite, 'en_Seraph Sentinel', 'the Statue of God battles with its stand-in sprite');
assert.strictEqual(u.name, 'Statue Of God', 'the Statue of God battles with its card');

console.log(`Solo Leveling campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
