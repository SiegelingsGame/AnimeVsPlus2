#!/usr/bin/env node
/* That Time I Got Reincarnated as a Slime portal campaign (js/anime_journeys.js): Tempest -> The Forest of Jura -> The Walpurgis Council.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn;
 * link arrivals are walkable; guards and `requires` name real fights; every fight uses a real Slime card and a
 * sprite the renderers can draw (an atlas key, a cls_* key the LPC class sprites resolve, or a drawn mon_slime_* species);
 * Milim Nava is the boss, behind Clayman.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_slime_campaign.js */
const path = require('path'), assert = require('assert'), fs = require('fs');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
// js/custom_sprites.js draws the slime species in code (needs a canvas, so read its variants from the source).
const slimes = (fs.readFileSync(path.join(__dirname, '../js/custom_sprites.js'), 'utf8').match(/SPECIES\.slime = \{ variants: \[([^\]]+)\]/) || [])[1];
assert(slimes, 'custom_sprites.js still draws slimes');
const slimeKeys = new Set([...slimes.matchAll(/'([a-z]+)'/g)].map(m => 'mon_slime_' + m[1]));
const drawable = key => !!sprites[key] || slimeKeys.has(key) || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length);

const U = 'That Time I Got Reincarnated as a Slime';
const AREAS = ['tempest', 'jura', 'walpurgis'];
const se = AJ.campaigns.find(c => c.universe === U);
assert(se, 'Slime has a campaign');
assert.strictEqual(AJ.campaigns.filter(c => c.universe === U).length, 1, 'one Slime campaign');
assert.strictEqual(se.start, 'tempest', 'the campaign starts in Tempest');
assert(AJ.scenes.get(AJ.id('tempest')).portal, 'Tempest has the Willowmere Portal');
assert.strictEqual(AJ.scenes.get(AJ.id('tempest')).guide[3], 'mon_slime_blue', 'Rimuru guides the party as a blue slime');
assert(drawable(se.icon), `campaign icon ${se.icon} can be drawn`);

// every campaign owns its own areas (pushing onto `campaigns` and `grouped` keeps them paired)
for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, se, `${key} belongs to the Slime campaign`);
for (const [, s] of AJ.scenes) assert(s.campaign !== se || AREAS.includes(s.key), `${s.key} is a known Slime area`);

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
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the Slime campaign`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    const card = cards.get(f.card);
    assert(card && card.u === U, `${key}: fight ${f.key} uses a real Slime card (${f.card})`);
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['spar', 'gabiru', 'frey', 'geld', 'laplace', 'clayman', 'milim']);
const chamber = AJ.scenes.get(AJ.id('walpurgis'));
const boss = chamber.fights.find(f => f.boss);
assert(boss && boss.card === 'Milim Nava' && boss.requires === 'clayman', 'the Walpurgis Council ends with Milim Nava as the boss, behind Clayman');
assert.strictEqual(AJ.campaigns.flatMap(c => [...AJ.scenes.values()].filter(s => s.campaign === c && c.universe === U)).flatMap(s => s.fights).filter(f => f.boss).length, 1, 'one boss');
// the route out of each area is guarded by that area's fight
assert.strictEqual(AJ.scenes.get(AJ.id('tempest')).links[0][6], 'gabiru', 'the forest road opens after Gabiru');
assert.strictEqual(AJ.scenes.get(AJ.id('jura')).links[1][6], 'laplace', 'the Walpurgis Council opens after Laplace');
assert.strictEqual(AJ.scenes.get(AJ.id('jura')).fights.find(f => f.key === 'laplace').requires, 'geld', 'Laplace waits behind the Orc Lord');

// Geld repels PHYSICAL, RECKLESS and SWORD, so the forest camp sells Move Arms in other elements; none that Milim absorbs or ignores.
const forest = AJ.scenes.get(AJ.id('jura')), geldCard = cards.get('Geld'), milimCard = cards.get('Milim Nava');
assert(forest.armory && forest.armory.universe === U, 'the Forest of Jura has a Move Arm shop for Slime arms');
for (const e of forest.armory.elements) {
  assert(!geldCard.rp.includes(e), `the forest shop does not sell ${e}, which Geld repels`);
  assert(![...milimCard.ab, ...milimCard.im].includes(e), `the forest shop does not sell ${e}, which Milim absorbs or ignores`);
}
for (const slot of new Set(forest.armory.slots)) assert(AVVS.arms.some(a => a.u === U && a.av !== false && a.k === slot.toUpperCase() && forest.armory.elements.includes(a.e)),
  `the forest shop can stock a ${slot} Move Arm`);

// every foe builds as a battle unit with its card and borrowed sprite
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
for (const key of AREAS) for (const f of AJ.scenes.get(AJ.id(key)).fights) {
  const u = AVEngine.makeEnemy(f, f.level, { isBoss: !!f.boss, hpMult: f.boss ? 0.8 : 0.55, gear: { title: null, arm: null, pet: null } });
  assert(u.hp > 0 && u.moves.basic, `${f.key} builds a battle unit`);
  assert.strictEqual(u.name, f.card, `${f.key} battles with its card`);
  assert.strictEqual(u.sprite, f.sprite, `${f.key} battles with its borrowed sprite`);
}

console.log(`Slime campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
