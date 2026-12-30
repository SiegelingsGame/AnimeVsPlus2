'use strict';
/* Maps that fill in as you walk: node tools/test_map_memory.js */
const assert = require('node:assert/strict'), { load, ids } = require('./portal_tiles.js'), W = load(['map_memory']), M = AVMapMemory, T = AVData.MAP_MEMORY;
const save = () => ({ ws: { gone: {}, mapSeen: {} } }), check = (name, fn) => { fn(); console.log('ok  ' + name); };
const portals = ids().map(id => W.getMap(id)), wall = W.getMap('journey:wall-maria');

check('towns, rooms and small caves are always whole', () => {
  for (const m of [W.getMap('town:0'), W.getMap('town:3'), ...portals.filter(m => m.kind === 'cave')]) { assert.equal(M.covers(m), false, m.id); assert.equal(M.reader(save(), m), null); assert.equal(M.see(save(), m, 5, 5), false); }
});
check('a new map is blank, and shows what is in sight', () => {
  const S = save(), { x, y } = wall.spawn; assert.equal(M.reader(S, wall).share, 0); assert.equal(M.see(S, wall, x, y), true);
  const r = M.reader(S, wall), far = T.portal.sight; assert(r.has(x, y) && r.has(x + far - 2, y)); assert(!r.has(x + far + 3, y)); assert(r.share > 0 && r.share < 0.2);
  assert.equal(M.see(S, wall, x, y), false, 'nothing new the second time'); assert.equal(M.reader(S, wall), r, 'the same reader until more is seen');
  assert(M.see(S, wall, x + 4, y)); assert.notEqual(M.reader(S, wall), r);
});
check('it survives saving, and the record is small', () => {
  const S = save(); for (const m of portals) M.see(S, m, m.w / 2, m.h / 2, 999); M.see(S, W.overworld(), 275, 275, 999);
  const text = JSON.stringify(S.ws.mapSeen), back = { ws: { gone: {}, mapSeen: JSON.parse(text) } }; assert(text.length < 30000, `everything seen takes ${text.length} characters`);
  for (const m of portals) if (M.covers(m)) assert.equal(M.reader(back, m).share, 1, `${m.id} is all seen`); console.log(`    all maps: ${text.length} characters`);
});
check('every portal map can be seen whole on foot', () => {
  for (const m of portals) {
    if (!M.covers(m)) continue; const S = save(), open = (x, y) => W.get(m, x, y) !== W.K.VOID && !W.BLOCKING.has(W.get(m, x, y)); let all = 0;
    for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (open(x, y)) { M.see(S, m, x, y); all++; }
    assert(all && M.reader(S, m).share > 0.99, `${m.id}: ${M.reader(S, m).share}`);
  }
});
check('older saves keep the places they have clearly been to', () => {
  const m = portals.find(m => M.covers(m) && m.objs.some(o => o.uid)), o = m.objs.find(o => o.uid), S = save(); S.ws.gone[o.uid] = true; M.open(S, m, [[1, 1]]);
  assert(M.reader(S, m).has(o.x, o.y) && M.reader(S, m).has(1, 1)); const before = JSON.stringify(S); M.open(S, m, [[m.w - 2, m.h - 2]]); assert.equal(JSON.stringify(S), before, 'only the first time');
});
check('a map rebuilt in another size, or a broken record, starts blank', () => {
  const S = save(); M.see(S, wall, 20, 20); for (const bad of [{ ...S.ws.mapSeen[wall.id], w: wall.w + 10 }, { ...S.ws.mapSeen[wall.id], bits: 'ff' }, 7]) { const B = { ws: { gone: {}, mapSeen: { [wall.id]: bad } } }; assert.equal(M.reader(B, wall).share, 0); assert(M.see(B, wall, 20, 20)); }
});
console.log('Map memory checks passed.');
