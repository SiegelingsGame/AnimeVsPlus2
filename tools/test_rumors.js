/* What people have heard about the hidden rooms (js/rumors.js): node tools/test_rumors.js */
'use strict';
const assert = require('node:assert/strict'), W = require('./portal_tiles.js').load(['journal', 'rumors']);
const M = globalThis.AVRumors, { SECRETS, LOOKS, flag } = globalThis.AVSecretRooms, C = globalThis.AVWorldCaves.CAVES;
const check = (name, fn) => { fn(); console.log('ok  ' + name); }, all = Object.entries(M.RUMORS);
const homes = {}; // person -> the map they stand on
for (const id of [...W.TOWNS.flatMap((_, i) => [`town:${i}`, `int:${i}:house0`, `int:${i}:house1`]), ...W.VILLAGES.map(v => `village:${v.id}`)]) for (const n of W.getMap(id).npcs) if (n.name) homes[n.id] = id;
const town = s => /^int:(\d):[a-z0-9]+$/.exec(SECRETS[s].host)?.[1], village = s => /village:(.+)$/.exec(SECRETS[s].host)?.[1];
const save = () => ({ ws: { keys: {}, discovered: {} } });

check('every hidden room is known to somebody who is really there to ask', () => {
  for (const [npc] of all) assert.ok(homes[npc], `${npc} stands nowhere`);
  for (const id of Object.keys(SECRETS)) assert.ok(all.some(([npc, rows]) => homes[npc] !== SECRETS[id].host && rows.some(r => r.secret === id)), `nobody else knows of ${id}`);
  for (let t = 0; t < 6; t++) assert.ok(all.some(([npc]) => homes[npc] === `town:${t}`), `town ${t}`);
  for (const [npc, rows] of all) assert.equal(new Set(rows.map(r => r.secret)).size, rows.length, npc);
});
check('each hint says where to go and what to look at, fits the box, and keeps the prize a surprise', () => {
  const look = { bookcase: /bookcase|shel(f|ves)|books|Arcana/i, potions: /shelf/i, wardrobe: /wardrobe/i, clock: /clock/i, hearth: /hearth|fire/i, wall: /wall|rock/i };
  for (const [npc, rows] of all) for (const r of rows) {
    const s = SECRETS[r.secret], text = r.lines.join(' '), at = `${npc} on ${r.secret}`, here = homes[npc];
    for (const l of [...r.lines, r.found]) assert.ok(l && l.length <= 190, `${at}: ${l?.length} long`);
    assert.match(text, look[s.as], at); assert.ok(LOOKS[s.as]); assert.ok(!text.includes(s.prize[1]), `${at} gives the prize away`);
    const near = here === `town:${town(r.secret)}` || here.startsWith(`int:${town(r.secret)}:`) || here === `village:${village(r.secret)}`;
    assert.equal(text.includes('{way}'), !near, `${at}: a direction for places elsewhere, and only those`); assert.ok(!r.found.includes('{'));
    if (!near) {
      const place = s.host.startsWith('cave:') ? C[s.host.slice(5)].name : village(r.secret) ? W.VILLAGES.find(v => v.id === village(r.secret)).name : W.getMap(s.host).name.split(' · ')[0];
      assert.ok(text.includes(place), `${at} does not name ${place}`);
    }
  }
});
check('the direction is the real one', () => {
  assert.equal(M.way('town:0', 'burrow_kennel'), 'a short walk north of here'); assert.equal(M.way('town:1', 'millstone_cell'), 'a short walk north-west of here');
  assert.equal(M.way('town:4', 'reapers_archive'), 'far to the south'); assert.equal(M.way('int:0:house0', 'tidal_locker'), 'far to the north-east');
  for (const [npc, rows] of all) for (const r of rows) for (const l of M.tell(npc, save(), homes[npc])) assert.ok(!/[{}]|undefined/.test(l), `${npc} ${r.secret}: ${l}`);
});
check('new rumors first, found places never, one thank-you, and it survives a save', () => {
  const s = save(), [a, b] = M.RUMORS.t0n1; assert.equal(M.next('nobody', s), null); assert.deepEqual(M.tell('nobody', s, 'town:0'), []);
  assert.equal(M.next('t0n1', {}).heard, false, 'an old save without any memory');
  assert.deepEqual(M.tell('t0n1', s, 'town:0'), a.lines); assert.deepEqual(M.tell('t0n1', s, 'town:0'), b.lines); assert.equal(M.next('t0n1', s).heard, true); assert.equal(M.next('t0n1', s).rumor, a);
  s.ws.discovered[flag(a.secret)] = true; assert.equal(M.next('t0n1', s).kind, 'found'); assert.deepEqual(M.tell('t0n1', s, 'town:0'), [a.found]);
  assert.equal(M.next('t0n1', s).rumor, b); s.ws.discovered[flag(b.secret)] = true; M.tell('t0n1', s, 'town:0'); assert.equal(M.next('t0n1', s), null);
  const t = save(); t.ws.discovered[flag(a.secret)] = true; assert.equal(M.next('t0n1', t).rumor, b, 'no thanks for what they never mentioned'); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
console.log(`${all.length} people, ${all.reduce((n, [, r]) => n + r.length, 0)} rumors, ${Object.keys(SECRETS).length} rooms`);
