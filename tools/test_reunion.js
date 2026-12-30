'use strict';
/* The reunion (js/reunion.js, js/unbound.js): when it is due, where the goal points, both films' tables, the fight's difficulty and life afterwards. */
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['journal', 'reunion', 'site_scenes', 'sister_scenes', 'unbound', 'town_life']);
const R = AVReunion, U = AVUnbound, J = AVJournal, E = AVEngine, D = AVData, T = AVTownLife, here = { map: 'town:5', x: 15, y: 20 };
const s = { quests: {}, progress: {}, heroId: 'h', follow: null, roster: [{ id: 'h', level: 33 }], ws: { keys: {}, gone: {}, visited: [] } };
s.ws.keys[AVUniverseProgression.PORTAL_SCENE.key] = 1;
for (const part of ['origin', 'letter', 'pull', ...U.postmarks]) U.remember(s, part);

// Both halves are needed, in either order: her answer, and all six regions.
const free = () => { for (const r of D.REGIONS) s.progress[r.id] = r.stages.length; };
free(); assert(!U.reunionDue(s)); assert.match(U.goal(s).step, /mailbox/); s.progress = {}; U.remember(s, 'come'); assert(!U.reunionDue(s)); assert.equal(U.goal(s), null); assert.equal(U.marker(s, 'town:5'), null);
free(); assert(U.reunionDue(s)); assert.equal(J.followed(s, here).id, U.id, 'with the regions done it is what comes next');
const orrery = W.getMap('town:5').objs.find(o => o.examine === U.orrery), way = J.route(J.followed(s, here), here, s);
assert.deepEqual([way.x, way.y], [orrery.x, orrery.y]); assert.equal(U.marker(s, 'town:5').x, orrery.x); assert.match(U.journal(s).status, /Orrery/); assert(T.examineFor(U.orrery, s));
assert(J.route(J.followed(s, { map: 'town:0', x: 15, y: 20 }), { map: 'town:0', x: 15, y: 20 }, s), 'Willowmere shows the way');
U.remember(s, 'table'); assert.match(U.goal(s).step, /Face your sister/);
const usual = T.linesFor({ id: 't0n3', lines: ['usual'] }, s);
U.remember(s, 'home'); assert(U.isHome(s) && !U.reunionDue(s)); assert.equal(U.goal(s), null); assert.equal(U.marker(s, 'town:5'), null); assert.match(U.journal(s).status, /home/);
for (const id of ['t0n0', 't0n1', 't0n2', 't0n3', 't0n4']) assert(T.reactionFor({ id }, s), id); assert.notDeepEqual(T.linesFor({ id: 't0n3', lines: ['usual'] }, s), usual);

// The films: words never overlap and stay long enough to read, shots have no gap, and nothing happens after the end.
for (const [key, film] of Object.entries(R.films)) {
  assert.equal(film.key, key); let last = 0;
  for (const [from, to, , words] of film.captions) { assert(from >= last && to <= film.end, words); assert(to - from >= 1200 + words.length * 26 || words.length < 14, `too quick: ${words}`); last = to; }
  film.shots.forEach((shot, i) => assert.equal(shot[0], i ? film.shots[i - 1][1] : 0)); assert.equal(film.shots.at(-1)[1], film.end);
  for (const list of [film.sounds, film.music, film.tugs.map(t => [t])]) list.forEach(([t], i) => assert(t <= film.end && (!i || t >= list[i - 1][0])));
  for (let t = 0; t <= film.end; t += 100) for (const [k, v] of Object.entries(R.at(film, t))) assert(v >= 0 && v <= 1.2, k);
  assert(R.told(film).every(([who, words]) => who !== 'you' && words)); assert(R.told(film).length >= 8);
}
const m = W.getMap(R.MAP), K = W.K; assert.equal(m.tiles[13 * m.w + 13], K.PLAZA); assert.equal(m.tiles[13 * m.w + 23], K.VOID, 'the boy is a world away');

// Her place in Willowmere is a free tile, and so is the walk in beside the hero.
const town = W.getMap('town:0'), taken = (x, y) => town.objs.some(o => o.block && o.x === x && o.y === y) || town.npcs.some(n => n.x === x && n.y === y) || ![K.GROUND, K.ROAD, K.PLAZA].includes(town.tiles[y * town.w + x]);
assert(!taken(...R.person.home)); for (let y = R.arrival.to[1]; y <= R.arrival.sister[1]; y++) assert(!taken(R.arrival.sister[0], y), `16,${y}`);

// The fight: harder than Aurelion, fair for a plain party without gear, at the end of the story and long after it.
E.seed(11);
for (const top of [33, 60]) {
  let wins = 0; const level = E.zoneLevel(R.fight.level, top, true), N = 150;
  for (let i = 0; i < N; i++) {
    const party = [['Hero', 'FIGHTER', 'FIRE'], ['Kaede', 'SWORDSMAN', 'SWORD'], ['Brakk', 'TANK', 'EARTH']].map(([name, cls, element]) => E.makeUnit(E.createCharacter({ name, cls, element, level: top }), 'party'));
    const B = E.newBattle(party, [E.makeEnemy(R.fight, level, { isBoss: true, hpMult: R.fight.hpMult, mechanics: R.fight.mechanics })]);
    for (let g = 0; !B.over && g < 3000; g++) { const r = E.nextTurn(B); if (!r || B.over || r.skipped) continue; for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, r.unit), x = E.act(B, r.unit, c.action, c.target); if (!x.ok) { E.act(B, r.unit, 'block'); break; } if (!x.keepTurn) break; } }
    wins += B.winner === 'party';
  }
  assert(wins / N > 0.6 && wins / N < 0.97, `level ${top}: ${wins} of ${N} won`); console.log(`  level ${top}: ${Math.round(100 * wins / N)}% won`);
}
assert(!/portal/i.test(JSON.stringify([R.films, R.ask, R.arrival, R.person])));
console.log('Reunion: when it is due, both films, a fair fight and a home in Willowmere passed.');
const player = {side:'party', charId:'h',stats:{}};
const wonLines = [{},{focusGains:{}},{resolveGains:{}},{stats:{summons:1}}].map(action => R.victory(s,[{...player,...action}]));
wonLines.push(R.victory(s,[player,{side:'party',charId:'ally',stats:{dealt:1}}]));
assert.equal(new Set(wonLines).size,5);
assert.equal(R.ask.first.lines.length,1);
