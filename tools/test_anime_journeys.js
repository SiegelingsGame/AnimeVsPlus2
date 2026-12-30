#!/usr/bin/env node
/* Portal campaign maps (js/anime_journeys.js): every area builds, the spawn is walkable, and every
 * travel link, fight, guide, medic and portal can be reached on foot from the spawn. Link arrival
 * tiles must be walkable and every guard or `requires` must name a real fight.
 * Walking follows explore.js (shifting-stair warps included): blocking tiles, building footprints (except the door) and blocking props.
 * Usage: node tools/test_anime_journeys.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'lpc_data', 'lpc_named_data', 'world', 'scenario_data', 'scenario_quests', 'souls_overworld', 'souls_journey', 'anime_journeys']) require(path.join(__dirname, '../js/' + f + '.js'));
const W = AVWorld, AJ = AVAnimeJourneys, K = W.K;
const sprites = require(path.join(__dirname, '../assets/sprites.json')).frames;
const cards = new Set(AVVS.cards.map(c => c.n));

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

let areas = 0, checks = 0;
for (const [id, scene] of AJ.scenes) {
  const m = W.getMap(id);
  assert(m && m.w === scene.size[0] && m.h === scene.size[1], `${id} builds`);
  const blocked = blockedSet(m);
  const { x: sx, y: sy } = m.spawn;
  assert(walkable(m, blocked, sx, sy), `${id}: spawn ${sx},${sy} is walkable`);
  const seen = new Set([W.key(sx, sy)]), queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of near) {
      const nx = x + dx, ny = y + dy, k = W.key(nx, ny);
      if (!seen.has(k) && walkable(m, blocked, nx, ny)) { seen.add(k); queue.push([nx, ny]); }
    }
    const warp = m.warps[W.key(x, y)]; // shifting stairs jump within the same area
    if (warp && warp.to === id && !seen.has(W.key(warp.x, warp.y))) { seen.add(W.key(warp.x, warp.y)); queue.push([warp.x, warp.y]); }
  }
  const reach = (x, y, what) => {
    checks++;
    assert(near.some(([dx, dy]) => seen.has(W.key(x + dx, y + dy))), `${id}: ${what} at ${x},${y} can be reached from the spawn`);
  };
  for (const o of m.objs) if (o.act) reach(o.x, o.y, o.name || o.key);
  for (const n of m.npcs) reach(n.x, n.y, n.name);
  for (const [x, y, name, target, , , requires, destination] of scene.links || []) {
    assert(AJ.scenes.has(AJ.id(target)), `${id}: link "${name}" goes to a known area (${target})`);
    const t = W.getMap(AJ.id(target)), [tx, ty] = destination || [t.spawn.x, t.spawn.y];
    assert(walkable(t, blockedSet(t), tx, ty), `${id}: link "${name}" arrives on a walkable tile ${tx},${ty} in ${target}`);
    if (requires?.of) {
      assert(requires.count >= 1 && requires.count <= requires.of.length, `${id}: sensible gate count`);
      for (const g of requires.of) assert(typeof g === 'string' ? scene.fights.some(f => f.key === g) : AJ.scenes.get(AJ.id(g.area))?.fights.some(f => f.key === g.key), `${id}: compound gate names a real fight`);
    } else if (typeof requires === 'string') assert(scene.fights.some(f => f.key === requires), `${id}: link "${name}" guard ${requires} is a fight here`);
    else if (requires) assert(AJ.scenes.get(AJ.id(requires.area))?.fights.some(f => f.key === requires.key), `${id}: link "${name}" guard is a real fight`);
    checks++;
  }
  for (const f of scene.fights || []) {
    if (f.card) {
      assert(cards.has(f.card), `${id}: fight ${f.key} uses a real card (${f.card})`);
      // A fight may name its own sprite (JJK cards have no art yet); then that sprite must be drawable instead.
      // an atlas sprite, a class sprite, or a named character's own card art (js/lpc_named_data.js)
      if (f.sprite) assert(sprites[f.sprite] || f.sprite.startsWith('cls_') || AVLpcData.sheets[(globalThis.AVLpcAlias || {})[f.sprite]], `${id}: fight ${f.key} has a sprite (${f.sprite})`);
      else assert(sprites[`cd_${f.card}`], `${id}: fight ${f.key} has a sprite (cd_${f.card})`);
    }
    for (const r of [].concat(f.requires || [])) assert(scene.fights.some(g => g.key === r), `${id}: ${f.key} requires a fight here (${r})`);
    checks++;
  }
  if (scene.guide && scene.guide[3].startsWith('cd_')) assert(sprites[scene.guide[3]] || AVLpcData.sheets[(globalThis.AVLpcAlias || {})[scene.guide[3]]], `${id}: guide sprite ${scene.guide[3]} exists`);
  areas++;
}
for (const c of AJ.campaigns) {
  assert(AJ.scenes.has(AJ.id(c.start)), `campaign ${c.name} starts in a known area`);
  assert(AJ.scenes.get(AJ.id(c.start)).portal, `campaign ${c.name} start area has a Willowmere Rift`);
  assert(c.icon.startsWith('cd_') ? sprites[c.icon] : true, `campaign ${c.name} icon exists`);
}
const op = AJ.campaigns.find(c => c.universe === 'One Piece');
assert(op, 'One Piece has a campaign');
assert([...AJ.scenes.values()].some(s => s.campaign === op && s.fights?.some(f => f.card === 'Kaido' && f.boss)), 'One Piece ends with the Kaido boss');
// Alex's rule for this world: every crossing between One Piece maps is by boat.
const boats = new Set(['anime_ship', 'anime_helm', 'wano_ferry']);
for (const scene of AJ.scenes.values()) {
  if (scene.campaign !== op) continue;
  for (const [x, y, name, , sprite] of scene.links || []) assert(boats.has(sprite), `${scene.name}: ${name} at ${x},${y} travels by boat (${sprite})`);
}
console.log(`anime journeys OK: ${AJ.campaigns.length} campaigns, ${areas} areas, ${checks} reach/link/fight checks`);
