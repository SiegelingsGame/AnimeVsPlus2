'use strict';
const assert = require('node:assert/strict');
const { areas, source, neighbours, canTravel } = require('./gatewatch');
assert.equal(source.length, 10);
const walkable = (a, [x, y]) => /^[.f=:]$/.test(a.rows[y]?.[x]);
for (const data of source) {
  const a = areas[data.key];
  assert.equal(a.rows.join('').match(/[.f=:]/g).length, data.walkable, data.key);
  const doors = a.exits.map(e => e.at[0]), blocks = new Set([...doors, ...a.sites].map(String));
  const jumps = new Map(a.jumps.map(([x, y, u, v]) => [String([x, y]), [u, v]]));
  assert.equal(blocks.size, doors.length + a.sites.length, data.key + ' has overlapping sites');
  for (const [x, y, u, v] of a.jumps) {
    assert.ok(walkable(a, [x, y]) && walkable(a, [u, v]));
    assert.ok(!blocks.has(String([u, v])) && !jumps.has(String([u, v])));
  }
  assert.equal(new Set(a.exits.map(e => String(e.land))).size, a.exits.length);
  for (const e of a.exits) {
    if (e.to !== 'hunterhq') assert.ok(areas[e.to].exits.some(back => back.to === data.key));
    assert.ok(!blocks.has(String(e.land)) && !jumps.has(String(e.land)));
    // Walk from each approach with every occupied tile blocked. Jumps fire on entry.
    const queue = [e.land], seen = new Set([String(e.land)]);
    for (const tile of queue) for (const next of neighbours(tile)) {
      const dest = jumps.get(String(next)) || next;
      if (!walkable(a, dest) || blocks.has(String(dest)) || seen.has(String(dest))) continue;
      seen.add(String(dest)); queue.push(dest);
    }
    for (const site of [...doors, ...a.sites]) {
      assert.ok(walkable(a, site) && neighbours(site).some(p => seen.has(String(p))), data.key + ' from ' + e.to + ' to ' + site);
    }
  }
}
const exit = (key, to) => areas[key].exits.find(e => e.to === to);
const wins = new Set(), gate = to => canTravel(exit('gatewatch', to), wins);
const clear = key => source.find(a => a.key === key).fights.forEach(f => wins.add(key + '/' + f.key));
assert.ok(gate('fernlight') && gate('rustyard') && !gate('coldwell'));
const unrelated = new Set(source.find(a => a.key === 'hive').fights.map(f => 'hive/' + f.key));
assert.ok(!canTravel(exit('gatewatch', 'coldwell'), unrelated));
clear('rustyard');
assert.ok(gate('coldwell') && gate('pipeworks') && !gate('sandglass'));
assert.ok(!canTravel(exit('hive', 'pipeworks'), wins));
clear('coldwell'); clear('hive');
assert.equal(wins.size, 16);
assert.ok(gate('sandglass') && gate('emberworks') && !gate('tower'));
assert.ok(!canTravel(exit('sandglass', 'barracks'), wins));
clear('emberworks');
assert.ok(!gate('tower'));
clear('pipeworks');
assert.ok(gate('tower') && canTravel(exit('hive', 'pipeworks'), wins));
for (const key of ['tower', 'emberworks', 'sandglass']) assert.ok(!canTravel(exit(key, 'barracks'), wins));
clear('tower');
for (const key of ['tower', 'emberworks', 'sandglass']) assert.ok(canTravel(exit(key, 'barracks'), wins));
console.log('Gatewatch draft: 10 maps, all arrivals, jump routes and progression gates passed');
