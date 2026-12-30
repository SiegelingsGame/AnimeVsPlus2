#!/usr/bin/env node
/* Fairy Tail portal campaign (js/anime_journeys.js): Magnolia → Magnolia Woods → The Alvarez Throne.
 * Every area builds, the spawn is walkable, and every travel link, fight, guide, medic and portal can be
 * reached on foot from the spawn. Link arrivals are walkable, gates name real fights, foe sprites exist,
 * and every foe builds as a battle unit (Dark Zeref is the boss, behind Invel Yura).
 * Walking follows explore.js: blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_fairy_tail_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'engine', 'lpc_data', 'lpc_named_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, E = AVEngine, D = AVData;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
// an atlas sprite, or a named character's own card art (js/lpc_named_data.js)
const drawable = key => !!sprites[key] || !!AVLpcData.sheets[(globalThis.AVLpcAlias || {})[key]];

const ft = AJ.campaigns.find(c => c.universe === 'Fairy Tail');
assert(ft, 'Fairy Tail has a campaign');
assert.equal(AJ.campaigns.filter(c => c.universe === 'Fairy Tail').length, 1, 'one Fairy Tail campaign');
assert(sprites[ft.icon], `campaign icon ${ft.icon} exists`);
const keys = ['magnolia', 'magnoliawoods', 'alvarez'];
for (const k of keys) assert.equal(AJ.scenes.get(AJ.id(k))?.campaign, ft, `${k} belongs to the Fairy Tail campaign`);
for (const [, s] of AJ.scenes) assert(s.campaign.universe !== 'Fairy Tail' || keys.includes(s.key), `${s.key} is a known Fairy Tail area`);
assert.equal(AJ.scenes.get(AJ.id(ft.start)).name, 'Magnolia', 'the portal lands in Magnolia');
// Other campaigns keep their own areas (the push-style block must not shift them).
for (const [universe, start] of [['Demon Slayer', 'shibuya'], ['7ds', 'britannia'], ['Dragon Ball Z', 'earth'], ['Bleach', 'hueco']]) {
  assert.equal(AJ.scenes.get(AJ.id(start)).campaign.universe, universe, `${start} still belongs to ${universe}`);
}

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
for (const k of keys) {
  const id = AJ.id(k), scene = AJ.scenes.get(id), m = W.getMap(id);
  assert(m && m.w === scene.size[0] && m.h === scene.size[1], `${k} builds`);
  const blocked = blockedSet(m);
  const { x: sx, y: sy } = m.spawn;
  assert(walkable(m, blocked, sx, sy), `${k}: spawn ${sx},${sy} is walkable`);
  const seen = new Set([W.key(sx, sy)]), queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of near) {
      const nx = x + dx, ny = y + dy, kk = W.key(nx, ny);
      if (!seen.has(kk) && walkable(m, blocked, nx, ny)) { seen.add(kk); queue.push([nx, ny]); }
    }
  }
  const reach = (x, y, what) => {
    checks++;
    assert(near.some(([dx, dy]) => seen.has(W.key(x + dx, y + dy))), `${k}: ${what} at ${x},${y} can be reached from the spawn`);
  };
  for (const o of m.objs) {
    if (o.act) reach(o.x, o.y, o.name || o.key);
    assert(drawable(o.key), `${k}: prop sprite ${o.key} exists`);
  }
  for (const n of m.npcs) { reach(n.x, n.y, n.name); assert(sprites[n.key], `${k}: NPC sprite ${n.key} exists`); }
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(AJ.scenes.has(AJ.id(target)), `${k}: link "${name}" goes to a known area (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${k}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${k}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    // Named foes and the card fight (Dark Zeref) use their own sprites; the Forest Vulcan uses an atlas monster.
    assert(drawable(f.sprite), `${k}: fight ${f.key} sprite ${f.sprite} exists`);
    if (f.card) assert(AVVS.cards.some(c => c.n === f.card), `${k}: fight ${f.key} uses a real card (${f.card})`);
    else assert(D.CLASSES[f.cls] && D.ELEMENTS[f.element], `${k}: fight ${f.key} has a real class and element`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${k}: ${f.key} requires a fight here (${f.requires})`);
    const u = E.makeEnemy(f, f.level, { isBoss: !!f.boss, hpMult: f.boss ? 0.8 : 0.55, gear: { title: null, arm: null, pet: null } });
    assert(u.hp > 0 && u.moves.basic && u.sprite === f.sprite, `${k}: ${f.key} builds a battle unit`);
    checks++;
  }
}
const all = keys.flatMap(k => AJ.scenes.get(AJ.id(k)).fights || []);
const zeref = all.find(f => f.key === 'zeref');
assert(zeref?.boss && AJ.fightLabel(zeref) === 'Dark Zeref' && zeref.requires === 'invel', 'the campaign ends with Dark Zeref behind Invel Yura');
// Dark Zeref fights as his own card: its class, signature moves, enhancer and affinities, not a generic mage.
{
  const card = AVVS.cards.find(c => c.n === 'Dark Zeref');
  assert.equal(zeref.card, 'Dark Zeref', 'the Dark Zeref fight uses his card');
  const u = E.makeEnemy(zeref, zeref.level, { isBoss: true, hpMult: 0.8, gear: { title: null, arm: null, pet: null } });
  assert.equal(u.name, 'Dark Zeref', 'the battle names Dark Zeref');
  assert.equal(u.card, 'Dark Zeref', 'the boss unit carries his card');
  assert.equal(u.universe, 'Fairy Tail', 'the boss unit is from Fairy Tail (universe trait and gear drops)');
  assert.equal(u.cls, card.c, 'the boss uses the card class');
  assert.deepEqual(['basic', 'special', 'ultimate'].map(s => u.moves[s].name), card.m.map(m => m[0]), 'the boss uses his card moves');
  assert.deepEqual(['basic', 'special', 'ultimate'].map(s => u.moves[s].element), card.m.map(m => m[2]), 'the card moves keep their elements');
  assert.equal(u.moves.enhancer.name, card.e[0], 'the boss uses his card enhancer');
  assert.deepEqual([u.absorb, u.immune], [card.ab, card.im], 'the boss has his card affinities');
}
assert(AJ.scenes.get(AJ.id('magnoliawoods')).links.some(l => l[3] === 'alvarez' && l[6] === 'zancrow'), 'Zancrow guards the road to Alvarez');
console.log(`Fairy Tail campaign OK: ${keys.length} areas, ${all.length} fights, ${checks} reach/link/fight checks`);
