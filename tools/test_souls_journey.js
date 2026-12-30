#!/usr/bin/env node
/* Souls scenes (js/souls_journey.js): every Souls scenario is a scene you stand inside. All its foes are on
 * the map, the final foe waits until the others fall, and the road onward opens only once every foe there is
 * beaten. Places chain in story order, the Lands Between and Realm of Shadow keep their rune gates (now on the
 * boss of the scene that names it), raids return to their atlas entrance, and old saves carry over.
 * Usage: node tools/test_souls_journey.js */
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const name of ['data','vs_data','traits','engine','lpc_data','lpc_named_data','world','scenario_data','scenario_quests','missions','souls_overworld','souls_journey','anime_journeys']) require('../js/'+name);
const S = AVSoulsJourney, J = AVAnimeJourneys, W = AVWorld, E = AVEngine, M = AVMissions, SRC = AVScenarioData;
const k = id => 'souls_' + id;
const map = id => J.scenes.get(J.id(k(id)));
const campaign = J.campaigns.find(c=>c.universe==='Souls');
assert.equal(campaign.start,k('cemetery'));
assert.equal(S.raids.length,12);

// Every Souls scenario is exactly one scene, and the scene fields that scenario's foes.
const souls = SRC.universes.Souls;
const withMission = S.scenes.filter(s=>s.mission);
assert.equal(withMission.length, souls.length, 'every Souls scenario is a scene');
assert.equal(new Set(withMission.map(s=>s.mission)).size, souls.length, 'no scenario is used twice');
const board = M.board('Souls');
for (const s of withMission) {
  const a = J.scenes.get(J.id(s.key)), m = board.byId.get(s.mission);
  assert(a.mission === s.mission && a.intro?.line && a.intro?.voice, s.key+' carries its scenario and arrival line');
  assert.equal(m.place.scene, s.key, s.title+' board points at its scene');
  const want = souls.find(x=>x.id===s.mission).enemies.length;
  assert(a.fights.length >= want, `${s.key} fields every foe of ${s.title} (${a.fights.length}/${want})`);
}

// Inside a scene: the boss waits for every other foe, and the road onward needs every foe.
const cleared = new Set();
const route = (area, target) => W.getMap(J.id(area.key)).objs.find(o=>o.target?.to===J.id(target));
const open = (area, target) => { const o = route(area,target); assert(o, area.name+' route to '+target); return !J.routeStatus(o,(mapId,key)=>cleared.has(J.scenes.get(mapId).key+':'+key)); };
const links = area => area.links.filter(l=>open(area,l[3])).map(l=>l[3]);
const clearAll = area => area.fights.forEach(f=>cleared.add(area.key+':'+f.key));
for (const id of S.keys) {
  const a = J.scenes.get(J.id(id));
  if (!a.fights.length) continue;
  const boss = a.fights.at(-1), others = a.fights.slice(0,-1);
  assert.equal(boss.key,'boss',a.name+' ends with its boss');
  assert.deepEqual([].concat(boss.requires||[]), others.map(f=>f.key), a.name+' boss waits for every other foe');
  others.forEach(f=>assert.equal(f.requires,undefined,a.name+' '+f.key+' can be fought in any order'));
  for (const l of a.links) if (l[6]?.of?.every(g=>typeof g==='string'))
    assert.deepEqual([...l[6].of].sort(), a.fights.map(f=>f.key).sort(), a.name+' road onward needs every foe');
}

// Story order: Cemetery → Firelink → … → Kiln (Gwyn) → Ariandel → Ringed City → back to the Kiln (Soul of Cinder),
// each road opening only once the scene is clear.
const story = S.keys.slice(0, S.keys.indexOf(k('lands')));
assert.deepEqual(story.slice(-4), [k('kiln'),k('ariandel'),k('ringed'),k('cinder')], 'Gwyn first, the Soul of Cinder last');
assert.equal(map('kiln').fights.at(-1).card, 'Lord Gwyn');
assert.equal(map('cinder').fights.at(-1).card, 'Soul Of Cinder');
assert.equal(map('kiln').name, 'Dawn of Sunlight');
assert.equal(map('cinder').name, 'Kiln of the First Flame', 'you come back to the Kiln for the Soul of Cinder');
// Revisited places keep the games' order: Farum Azula's dragon before Maliketh, the Nightmare before the Dream's end.
assert.equal(map('farum').fights.at(-1).card, 'Dragon Lord Placidusax');
assert.equal(map('farum_2').fights.at(-1).card, 'Malekith, The Black Blade');
assert.equal(map('yharnam_6').name, 'Hunter’s Nightmare');
assert.equal(map('yharnam_7').fights.at(-1).card, 'Moon Presence');
for (let i=0;i<story.length;i++) {
  const a = J.scenes.get(J.id(story[i])), next = story[i+1] && J.scenes.get(J.id(story[i+1]));
  assert(a.retryHere && a.bonfire, a.name+' local checkpoint');
  if (!next || a.key===k('shrine')) { clearAll(a); continue; }
  assert(!links(a).includes(next.key), a.name+' road to '+next.name+' is closed while foes stand');
  for (const f of a.fights.slice(0,-1)) { assert(!links(a).includes(next.key)); cleared.add(a.key+':'+f.key); }
  assert(!links(a).includes(next.key), a.name+' road waits for the boss too');
  clearAll(a);
  assert(links(a).includes(next.key), a.name+' road opens once every foe is beaten');
  assert(links(next).includes(a.key), next.name+' can go back');
}
const shrine = map('shrine');
assert(links(shrine).includes(k('wall')) && links(shrine).includes(k('yharnam')), 'Firelink sends you on to Lothric and Yharnam');

// Lands Between: Firelink opens it after the Soul of Cinder; rune gates sit on the boss of each scene.
cleared.clear();
assert(!links(shrine).includes(k('lands')));
cleared.add(k('kiln')+':boss');
assert(!links(shrine).includes(k('lands')), 'Gwyn alone does not open the Lands Between');
cleared.add(k('cinder')+':boss');
assert(links(shrine).includes(k('lands')), 'the Soul of Cinder opens the Lands Between');
assert(links(shrine).includes(k('yharnam')), 'the Hunt never needs Cinder');
const atlas = map('lands'), lands = W.getMap(J.id(atlas.key));
assert(lands.w > 55 && lands.h > 40 && lands.areaAt(42,38)==='Caelid');
const available = id => links(atlas).includes(k(id));
const win = id => cleared.add(k(id)+':boss');
for (const early of ['stormveil','raya','caelid','volcano']) assert(available(early),'exploration starts nonlinearly');
assert(!available('leyndell')); win('stormveil');
assert(!available('leyndell'), 'one Great Rune is not enough'); win('raya');
assert(available('leyndell'), 'two Great Runes open Leyndell');
assert(!available('mountains') && !available('haligtree') && !available('mohgwyn'));
win('leyndell'); assert(available('mountains') && available('haligtree') && available('mohgwyn'));
assert(!available('farum') && !available('erdtree'));
win('mountains'); assert(available('farum'));
win('farum'); assert(!available('erdtree'), 'Placidusax alone does not open the Erdtree');
cleared.add(k('farum_2')+':boss'); assert(available('erdtree'), 'Maliketh opens the Erdtree');
const mohgLast = J.scenes.get(J.id(S.keys.filter(x=>x.startsWith(k('mohgwyn'))).at(-1)));
win('mohgwyn'); assert(!links(mohgLast).includes(k('shadow')),'Mohg alone does not open the DLC');
win('caelid'); assert(links(mohgLast).includes(k('shadow')),'Mohg and Radahn open the DLC');
const shadow = map('shadow');
assert(links(shadow).includes(k('shadowkeep')) && !links(shadow).includes(k('enir')));
cleared.add(k('shadowkeep_2')+':boss'); assert(links(shadow).includes(k('enir')), 'Messmer opens Enir-Ilim');
for (const [atlasId,stations] of [['lands',AVSoulsExpeditions.stations],['shadow',AVSoulsExpeditions.shadowStations]]) {
  for (const [id,,,rx,ry] of stations) {
    assert.equal(S.raids.find(r=>r[0]===id)?.[0],id);
    const back = route(map(id),k(atlasId));
    assert.deepEqual(back.target,{to:J.id(k(atlasId)),x:rx,y:ry,dir:'up'},id+' returns to its atlas entrance');
    for (const s of S.scenes.filter(s=>s.place===id)) {
      const a = J.scenes.get(J.id(s.key));
      assert(links(a).includes(k(atlasId)), a.name+' has an unconditional return');
      assert(a.fights.at(-1).rematch, a.name+' boss can be replayed');
    }
  }
}
assert.equal(J.scenes.get(J.id(S.keys.filter(x=>x.startsWith(k('erdtree'))).at(-1))).fights.at(-1).title,'Elden Beast');

// Old saves: a place whose old last fight was won counts every scene there as cleared.
const gone = { [J.uid(J.id(k('sacrifices')),'fight3')]: true, [J.uid(J.id(k('yharnam')),'moon')]: true };
const migrated = S.migrate(gone,(area,fight)=>J.uid(J.id(area),fight));
assert(migrated.includes(k('sacrifices')) && migrated.includes(k('sacrifices_2')) && migrated.includes(k('yharnam_7')));
assert(map('sacrifices_2').fights.every(f=>gone[J.uid(J.id(k('sacrifices_2')),f.key)]), 'every foe of a migrated scene counts as beaten');
assert(!migrated.includes(k('cemetery')), 'unfinished places stay unfinished');
const kilnSave = { [J.uid(J.id(k('kiln')),'fight1')]: true };
assert.deepEqual(S.migrate(kilnSave,(area,fight)=>J.uid(J.id(area),fight)).sort(), [k('cinder'),k('kiln')], 'an old Soul of Cinder win clears both Kiln visits');

// Every scene: rest, services, valid foes and sprites, and side ambushes that never block the way.
const sprites = require('../assets/sprites.json').frames;
// an atlas sprite, or a Souls card's own sprite (js/lpc_named_data.js)
const drawable = k => !!sprites[k] || !!AVLpcData.sheets[(globalThis.AVLpcAlias || {})[k]];
let ambushes = 0, fights = 0;
for (const id of S.keys) {
  const a = J.scenes.get(J.id(id)), m = W.getMap(J.id(id));
  assert(m.objs.some(o=>o.act==='field_rest'&&o.key==='lm_campfire'),a.name+' usable rest');
  assert(a.links.every(l=>J.scenes.get(J.id(l[3]))?.campaign.universe==='Souls'));
  assert(S.services[id],a.name+' shop/commission data');
  for (const f of a.ambushes || []) {
    ambushes++;
    const pos = W.key(f.x,f.y);
    assert(m.fieldEncounters[pos]===f && !m.warps[pos] && !W.BLOCKING.has(W.get(m,f.x,f.y)),id+' walkable ambush tile');
    assert(!(m.spawn.x===f.x && m.spawn.y===f.y));
  }
  for (const f of [...a.fights,...a.ambushes||[]]) {
    const card = E.findCard(f.card);
    assert(card?.u==='Souls' && drawable(f.sprite) && (f.card==='The Greater Will' || f.sprite==='cd_'+f.card),a.name+' '+f.card+' uses a valid Souls card and sprite');
    const foe = E.makeEnemy(f,f.level,{isBoss:f.boss});
    assert(foe.hp>0 && foe.sprite===f.sprite);
  }
  fights += a.fights.length;
}
console.log(`Souls: ${withMission.length} scenario scenes, ${fights} foes on the maps, boss-last and clear-to-advance in every scene, rune gates, raid returns, ${ambushes} ambushes and save migration verified.`);
