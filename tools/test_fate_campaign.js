#!/usr/bin/env node
/* Fate portal campaign (js/anime_journeys.js): Fuyuki City -> Ryuudou Temple -> The Vaults of Babylon.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn;
 * link arrivals are walkable; guards and `requires` name real fights; every fight uses a real Fate card and a
 * sprite the renderers can draw (an atlas key, or a cls_* key the LPC class sprites resolve); Gilgamesh is the boss.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_fate_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
const drawable = key => !!sprites[key] || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length);

const AREAS = ['fuyuki', 'ryuudou', 'babylon'];
const fate = AJ.campaigns.find(c => c.universe === 'Fate');
assert(fate, 'Fate has a campaign');
assert.strictEqual(fate.start, 'fuyuki', 'the campaign starts in Fuyuki City');
assert(drawable(fate.icon), `campaign icon ${fate.icon} can be drawn`);
assert.strictEqual(AJ.campaigns.filter(c => c.universe === 'Fate').length, 1, 'Fate has one campaign');

// every campaign owns its own areas (pushing onto `campaigns` and `grouped` keeps them paired)
for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, fate, `${key} belongs to the Fate campaign`);
assert.strictEqual(new Set(AJ.campaigns.map(c => c.start)).size, AJ.campaigns.length, 'every campaign has its own start area');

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
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the Fate campaign`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    const card = cards.get(f.card);
    assert(card && card.u === 'Fate', `${key}: fight ${f.key} uses a real Fate card (${f.card})`);
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['spar', 'kirei', 'lancer', 'kojirou', 'medea', 'iskandar', 'lancelot', 'gilgamesh']);
const bosses = AREAS.flatMap(k => AJ.scenes.get(AJ.id(k)).fights.filter(f => f.boss));
assert.strictEqual(bosses.length, 1, 'the campaign has one boss');
const boss = bosses[0];
assert(boss.card === 'Gilgamesh' && AJ.scenes.get(AJ.id('babylon')).fights.includes(boss), 'the Vaults of Babylon end with Gilgamesh as the boss');
assert.strictEqual(boss.requires, 'lancelot', 'Gilgamesh waits until Lancelot is beaten');
// the route out of each area is guarded by that area's fight, and the gates come in order
assert.strictEqual(AJ.scenes.get(AJ.id('fuyuki')).links[0][6], 'lancer', 'the temple steps open after Lancer');
assert.strictEqual(AJ.scenes.get(AJ.id('ryuudou')).links[1][6], 'medea', 'the golden gate opens after Caster');
assert.strictEqual(AJ.scenes.get(AJ.id('ryuudou')).fights.find(f => f.key === 'medea').requires, 'kojirou', 'Caster waits behind Assassin');
// the campaign's last boss matches the Fate universe boss in the Universe Portal
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/universe_progression.js'));
const portalBoss = AVUniverseProgression.entries.find(e => e.name === 'Fate')?.boss;
assert.strictEqual(portalBoss?.card, boss.card, 'the campaign boss is the Fate portal boss');
assert.strictEqual(portalBoss.domain, AJ.scenes.get(AJ.id('babylon')).name, 'the boss map is named after his domain');
assert.deepStrictEqual(boss.mechanics, portalBoss.tactics, 'Gilgamesh brings his portal-boss tactics to the campaign fight');
assert(boss.hpMult > 0.8, 'Gilgamesh has more HP than the default campaign boss (0.8)');

// the engine keeps a card fight's borrowed sprite on the battle unit
require(path.join(__dirname, '../js/engine.js'));
const u = AVEngine.makeEnemy(boss, 7, { isBoss: true, gear: { title: null, arm: null, pet: null } });
assert.strictEqual(u.sprite, 'cls_SUMMONER', 'Gilgamesh battles with his borrowed sprite');
assert.strictEqual(u.name, 'Gilgamesh', 'Gilgamesh battles with his card');
assert.deepStrictEqual(u.mechanics, boss.mechanics, 'the battle unit carries his tactics');
const plain = AVEngine.makeEnemy({ card: 'Gilgamesh' }, 7, { isBoss: true, hpMult: 0.8, gear: { title: null, arm: null, pet: null } });
const tuned = AVEngine.makeEnemy(boss, 7, { isBoss: true, hpMult: boss.hpMult, gear: { title: null, arm: null, pet: null } });
assert(tuned.maxHp > plain.maxHp, `the campaign Gilgamesh has more HP (${tuned.maxHp} vs ${plain.maxHp})`);

console.log(`Fate campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
