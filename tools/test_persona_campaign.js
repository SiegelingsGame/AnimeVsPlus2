#!/usr/bin/env node
/* Persona portal campaign (js/anime_journeys.js): Iwatodai -> Tartarus -> Tartarus Summit.
 * Every area builds; every link, fight, guide, medic and portal can be reached on foot from the spawn
 * (Tartarus's shifting stairs included); link arrivals are walkable; guards and `requires` name real fights;
 * card fights use real Persona cards; every fight sprite can be drawn (atlas key, cls_* LPC key, or a
 * persona_* prop registered in js/anime_journey_art.js); Nyx is the boss behind Thanatos.
 * Also checks that every campaign is still paired with its own areas (the block is pushed onto shared tables).
 * Usage: node tools/test_persona_campaign.js */
const path = require('path'), assert = require('assert'), fs = require('fs');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, D = AVData;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const lpcClasses = AVLpcData.byClass;
const art = fs.readFileSync(path.join(__dirname, '../js/anime_journey_art.js'), 'utf8');
const custom = new Set([...art.matchAll(/registerSpecies\('([^']+)'/g)].map(m => m[1]));
const cards = new Map(AVVS.cards.map(c => [c.n, c]));
const drawable = key => !!sprites[key] || custom.has(key) || (key.startsWith('cls_') && !!lpcClasses[key.slice(4)]?.length);

const AREAS = ['iwatodai', 'tartarus', 'summit'];
const p3 = AJ.campaigns.find(c => c.universe === 'Persona');
assert(p3, 'Persona has a campaign');
assert.strictEqual(AJ.campaigns.filter(c => c.universe === 'Persona').length, 1, 'one Persona campaign');
assert.strictEqual(p3.start, 'iwatodai', 'the campaign starts in Iwatodai');
assert(drawable(p3.icon), `campaign icon ${p3.icon} can be drawn`);
for (const key of ['persona_coffin', 'persona_moon']) assert(custom.has(key), `${key} prop is registered`);

for (const c of AJ.campaigns) assert.strictEqual(AJ.scenes.get(AJ.id(c.start))?.campaign, c, `${c.name} starts in one of its own areas`);
for (const key of AREAS) assert.strictEqual(AJ.scenes.get(AJ.id(key))?.campaign, p3, `${key} belongs to the Persona campaign`);
for (const [, s] of AJ.scenes) assert(s.campaign !== p3 || AREAS.includes(s.key), `${s.key} is a known Persona area`);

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
    const warp = m.warps[W.key(x, y)]; // shifting stairs jump within the same area
    if (warp && warp.to === id && !seen.has(W.key(warp.x, warp.y))) { seen.add(W.key(warp.x, warp.y)); queue.push([warp.x, warp.y]); }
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
    assert(drawable(o.key), `${key}: prop ${o.key} can be drawn`);
  }
  for (const n of m.npcs) { reach(n.x, n.y, n.name); assert(drawable(n.key), `${key}: ${n.name} sprite ${n.key} can be drawn`); }
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(AREAS.includes(target), `${key}: link "${name}" stays inside the Persona campaign (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${key}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires) assert(scene.fights.some(f => f.key === requires), `${key}: link "${name}" guard ${requires} is a fight here`);
    checks++;
  }
  for (const f of scene.fights || []) {
    if (f.card) {
      const card = cards.get(f.card);
      assert(card && card.u === 'Persona', `${key}: fight ${f.key} uses a real Persona card (${f.card})`);
    } else {
      assert(D.CLASSES[f.cls] && D.ELEMENTS[f.element], `${key}: fight ${f.key} has a real class and element`);
    }
    assert(f.sprite && drawable(f.sprite), `${key}: fight ${f.key} names a drawable sprite (${f.sprite})`);
    if (f.requires) assert(scene.fights.some(g => g.key === f.requires), `${key}: ${f.key} requires a fight here (${f.requires})`);
    fightKeys.push(f.key);
    checks++;
  }
}
assert.deepStrictEqual(fightKeys, ['spar', 'magician', 'maya', 'strega', 'reaper', 'thanatos', 'nyx']);
const fight = (area, k) => AJ.scenes.get(AJ.id(area)).fights.find(f => f.key === k);
const nyx = fight('summit', 'nyx');
assert(nyx.boss && nyx.card === 'Nyx' && nyx.requires === 'thanatos', 'the summit ends with Nyx behind Thanatos');
assert(AJ.scenes.get(AJ.id('summit')).fights.filter(f => f.boss).length === 1, 'Nyx is the only boss');
assert.strictEqual(AJ.scenes.get(AJ.id('iwatodai')).links[0][6], 'magician', 'Tartarus opens after the Magician Shadow');
assert(AJ.scenes.get(AJ.id('tartarus')).links.some(l => l[3] === 'summit' && l[6] === 'strega'), 'Strega guards the climb to the summit');
assert(!fight('tartarus', 'reaper').requires, 'the Reaper is an optional fight');

// every fight builds as a battle unit, and card fights keep their borrowed sprite
require(path.join(__dirname, '../js/traits.js'));
require(path.join(__dirname, '../js/engine.js'));
for (const area of AREAS) for (const f of AJ.scenes.get(AJ.id(area)).fights) {
  const u = AVEngine.makeEnemy(f, f.level, { isBoss: !!f.boss, hpMult: f.boss ? 0.8 : 0.55, gear: { title: null, arm: null, pet: null } });
  assert(u.hp > 0 && u.moves.basic, `${area}: ${f.key} builds a battle unit`);
  assert.strictEqual(u.sprite, f.sprite, `${area}: ${f.key} battles with its sprite`);
  if (f.card) assert.strictEqual(u.name, f.card, `${area}: ${f.key} battles with its card`);
}

console.log(`Persona campaign OK: ${AREAS.length} areas, ${fightKeys.length} fights, ${checks} reach/link/fight checks`);
