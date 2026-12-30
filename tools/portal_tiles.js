/* A fingerprint of every portal map's existing tiles: doors, caches, fights, links, people and scenery.
 * `node tools/portal_tiles.js` rewrites tools/fixtures/portal_tiles.json. Only do that when a portal layout is meant to
 * change: tools/test_world_quests.js compares against it so that world quests never move what was already there.
 * The committed file was generated from commit 415b96e, before world quests existed. */
'use strict';
const path = require('path'), crypto = require('crypto');
const MODULES = ['data', 'vs_data', 'traits', 'engine', 'universe_progression', 'scenario_data', 'scenario_quests', 'missions', 'adventure_maps',
  'willowmere_quests', 'region_props', 'pokemon_region', 'crystalfront', 'shinobi_region', 'wall_maria', 'digital_world', 'souls_overworld',
  'souls_journey', 'area_layouts', 'areas_demon_slayer', 'areas_one_piece', 'areas_naruto', 'shinobi_operations', 'world_geography', 'world_caves', 'secret_rooms', 'world_areas', 'sea_chart', 'anime_journeys', 'region_services', 'town_quests', 'town_life', 'town_layouts', 'world_quest_data', 'world_quests', 'gatewatch_data', 'gatewatch'];
function load(extra = []) {
  globalThis.window ??= globalThis;
  globalThis.AVCustom ??= { registerSpecies() {} };
  for (const file of [...MODULES, ...extra, 'world']) require(path.join(__dirname, '../js', `${file}.js`));
  return globalThis.AVWorld;
}
function ids() {
  const { AVAnimeJourneys: AJ, AVPokemonRegion: PK, AVCrystalfront: CF, AVShinobi: SH, AVWallMaria: WM, AVDigital: DW } = globalThis;
  return [...[...AJ.scenes].filter(([, s]) => !s.areaMap).map(([id]) => id), PK.id, `${PK.id}:saltglass`, `${PK.id}:flintroot`, CF.id, ...CF.camps.map(c => CF.caveId(c)), SH.id, WM.id, DW.id, DW.caveId];
}
/** Everything that stood on the map before world quests, one line each. `wq` marks what they added, `areaDoor` what the expansion areas did (js/world_areas.js, finish). */
function lines(m) {
  const objs = m.objs.filter(o => !o.wq && !o.areaDoor).map(o => `o ${o.x},${o.y} ${o.key} ${o.act === 'examine' && o.wqLook ? '' : o.act || ''} ${!!o.block} ${o.uid || ''}`);
  const npcs = m.npcs.filter(n => !n.wq && !n.areaDoor).map(n => `n ${n.x},${n.y} ${n.id} ${n.name} ${n.key}`);
  const warps = Object.entries(m.warps).map(([k, w]) => `w ${k} ${w.to} ${w.x},${w.y}`);
  return [`m ${m.w}x${m.h} spawn ${m.spawn.x},${m.spawn.y} door ${m.serviceDoor?.x},${m.serviceDoor?.y}`, ...[...objs, ...npcs, ...warps].sort(), `t ${[...m.tiles].join('')}`];
}
const print = m => crypto.createHash('sha1').update(lines(m).join('\n')).digest('hex').slice(0, 16);
module.exports = { load, ids, lines, print };
if (require.main === module) {
  const W = load(), out = {};
  for (const id of ids()) out[id] = print(W.getMap(id));
  require('fs').writeFileSync(path.join(__dirname, 'fixtures/portal_tiles.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`${Object.keys(out).length} portal maps recorded`);
}
