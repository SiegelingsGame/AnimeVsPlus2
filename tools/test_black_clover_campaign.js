#!/usr/bin/env node
/* Black Clover portal campaign (js/anime_journeys.js): the campaign is registered for the Black Clover universe,
 * its three areas build, the spawn is walkable, and every travel link, fight, guide, medic and portal can be
 * reached on foot from the spawn. Links arrive on walkable tiles, guards and `requires` name real fights,
 * card fights use real cards with sprites, and the run ends with the Zagred boss. Zagred absorbs physical hits, so the
 * palace armory only sells Move Arms he can't absorb, block or repel, Langris drops one, and a seeded simulation checks
 * that a fist party wearing such arms can win where the same party without them can't.
 * Walking follows explore.js: blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_black_clover_campaign.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'traits', 'engine', 'world', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, E = AVEngine, D = AVData;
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
assert(AJ.scenes.get(AJ.id('clovercapital')).portal, 'the Royal Capital has a Willowmere Rift');
// Zagred absorbs PHYSICAL and RECKLESS: the palace armory and the Langris drop give sword and fist parties other elements.
{
  const zagred = palace.fights.find(f => f.key === 'zagred'), card = AVVS.cards.find(c => c.n === 'Zagred');
  const boss = E.makeEnemy(zagred, 11, { isBoss: true, hpMult: 0.8, gear: { title: null, arm: null, pet: null } });
  assert.deepEqual(boss.absorb, ['PHYSICAL', 'RECKLESS'], 'Zagred still absorbs physical and reckless hits');
  const blocked = el => [boss.absorb, boss.immune, boss.repel].some(list => list.includes(el));
  const armory = palace.armory;
  assert(armory, 'the Shadow Palace has an armory');
  const npc = W.getMap(AJ.id('shadowpalace')).npcs.find(n => n.act === 'journey_armory');
  assert(npc && npc.x === armory.at[0] && npc.y === armory.at[1], 'the armory keeper stands in the palace (reach is checked above)');
  assert(sprites[armory.sprite], `armory sprite ${armory.sprite} exists`);
  assert(/Gear/.test(armory.line) && /Move Arm/.test(armory.line), 'the armory keeper explains Move Arms');
  assert(armory.priceMult > 0 && armory.priceMult <= 1, 'the armory price multiplier is a discount');
  assert(armory.slots.length && armory.slots.every(slot => ['basic', 'special', 'ultimate'].includes(slot)), 'the armory sells attack Move Arms');
  assert(armory.slots.filter(slot => slot === 'ultimate').length >= 2, 'the armory stocks Ultimates, the arms that turn the fight');
  for (const el of armory.elements) {
    assert(D.PLAYABLE_ELEMENTS.includes(el), `armory element ${el} is a playable element`);
    assert(!blocked(el), `Zagred can't absorb, block or repel the armory's ${el}`);
  }
  for (const slot of armory.slots) {
    const kind = slot.toUpperCase();
    assert(AVVS.arms.some(a => a.k === kind && a.av !== false && armory.elements.includes(a.e)), `real ${slot} arms exist in the armory's elements`);
  }
  // Langris always drops his Ultimate as a Move Arm, in an element Zagred takes damage from.
  const langris = palace.fights.find(f => f.key === 'langris');
  assert.equal(langris.armDrop, 'ultimate', 'Langris drops his Ultimate');
  const lu = E.makeEnemy(langris, 9, { hpMult: 0.55, gear: { title: null, arm: null, pet: null } });
  assert(lu.moves.ultimate && !blocked(lu.moves.ultimate.element), 'Langris drops an Ultimate Zagred can be hit with');
  // Seeded simulation (AI on both sides): a level-10 fist party loses to Zagred, and wins once each fighter wears an
  // armory-element Ultimate Move Arm. Same seed, same party, same boss.
  const fight = (arm, n) => {
    E.seed(42);
    let wins = 0;
    for (let i = 0; i < n; i++) {
      const party = [['FIGHTER', 'PHYSICAL'], ['FIGHTER', 'PHYSICAL'], ['TANK', 'PHYSICAL']].map(([cls, element], j) =>
        E.makeUnit(E.createCharacter({ name: `${cls}${j}`, cls, element, level: 10 }), 'party', arm ? { gear: { arm: { move: E.moveFromArm(arm, 10) } } } : {}));
      const foe = E.makeEnemy(zagred, E.zoneLevel(zagred.level, 10, true), { isBoss: true, hpMult: 0.8, gear: { title: null, arm: null, pet: null } });
      const B = E.newBattle(party, [foe]);
      for (let g = 0; !B.over && g < 3000; g++) {
        const r = E.nextTurn(B); if (!r || B.over || r.skipped) continue;
        for (let k = 0; k < 4 && !B.over; k++) {
          const c = E.aiChoose(B, r.unit), res = E.act(B, r.unit, c.action, c.target);
          if (!res.ok) { E.act(B, r.unit, 'block'); break; }
          if (!res.keepTurn) break;
        }
      }
      wins += B.winner === 'party';
    }
    return wins / n;
  };
  const arm = AVVS.arms.find(a => a.u === 'Black Clover' && a.k === 'ULTIMATE' && a.e === 'FIRE' && a.av !== false);
  assert(armory.elements.includes(arm.e), `${arm.n} is an armory element`);
  const bare = fight(null, 30), armed = fight(arm, 30);
  assert(bare <= 0.2, `a fist party without arms rarely beats Zagred (${Math.round(bare * 100)}%)`);
  // Zagred's Life enhancer steals HP (restored Dec 27, PR #183); the owner chose to keep him harder, so an armed party needs half, not 60%.
  assert(armed >= 0.5, `the same party wearing ${arm.n} beats Zagred at least half the time (${Math.round(armed * 100)}%)`);
  console.log(`zagred sim: fist party ${Math.round(bare * 100)}% bare, ${Math.round(armed * 100)}% with ${arm.n}`);
}
console.log(`black clover campaign OK: ${AREAS.length} areas, ${checks} reach/link/fight checks`);
