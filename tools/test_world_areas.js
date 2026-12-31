/* Expansion areas: everything in docs/research/WORLD_EXPANSION_PLAN.md section 5. Prints the counts by the plan's rule. */
'use strict';
const assert = require('node:assert/strict'), { load } = require('./portal_tiles.js');
const W = load(), AR = globalThis.AVWorldAreas, AJ = globalThis.AVAnimeJourneys, WQS = globalThis.AVWorldQuests, MS = globalThis.AVMissions, E = globalThis.AVEngine, D = globalThis.AVData;
const { FIELD_ITEMS } = D, STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const blank = () => ({ ws: { gone: {}, keys: {} }, quests: {}, progress: {} });
/** Every tile you can stand on from `start`, with foes, people and closed bars solid. Follows jumps. */
function flood(m, start, state = blank(), solidFights = true) {
  const shut = new Set(m.npcs.map(n => `${n.x},${n.y}`));
  for (const o of m.objs) if (o.block && !(o.uid && AR.isGone(state, o.uid)) && (solidFights || o.act !== 'anime_journey_battle')) shut.add(`${o.x},${o.y}`);
  for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) if (x !== b.door.x || y !== b.door.y) shut.add(`${x},${y}`);
  const seen = new Set([start.join()]), queue = [start];
  for (const [x, y] of queue) {
    const warp = m.warps[`${x},${y}`], next = warp ? warp.to === m.id ? [[warp.x, warp.y]] : [] : STEPS.map(([a, b]) => [x + a, y + b]);
    for (const [a, b] of next) { const k = `${a},${b}`; if (!seen.has(k) && !shut.has(k) && !W.BLOCKING.has(W.get(m, a, b))) { seen.add(k); queue.push([a, b]); } }
  }
  return seen;
}
const beside = (seen, x, y) => STEPS.some(([a, b]) => seen.has(`${x + a},${y + b}`));
/** Where you can walk once every bar that a fight you can reach opens has been opened, one after another. */
const grown = (world, key, m) => { const s = blank(), a = world.areas[key]; for (;;) { const seen = flood(m, [m.spawn.x, m.spawn.y], s), next = a.fights.find(f => f.opens && !s.ws.gone[AR.uid(key, f.key)] && beside(seen, ...f.at)); if (!next) return seen; s.ws.gone[AR.uid(key, next.key)] = true; } };
const everything = world => { const s = blank(); for (const [a, k] of AR.fightsOf(world)) s.ws.gone[AR.uid(a, k)] = true; for (const a of Object.keys(world.areas)) s.ws.gone[AR.uid(a, 'secret')] = true; return s; };

const { RIM } = require('./draw_areas');
/** One character with several cards counts as one. */
const SELF = { 'Tankman Luffy': 'Luffy', 'Bounceman Luffy': 'Luffy', 'Snakeman Luffy': 'Luffy', 'Gear 5 Luffy': 'Luffy', 'Monkey D. Luffy': 'Luffy', 'X Drake': 'X-Drake', 'Demon King Tanjiro': 'Tanjiro Kamado' }, self = n => SELF[n] || n;
const ART = new Set(Object.keys(require('../assets/sprites.json').frames));
const problems = [], check = (ok, text) => { if (!ok) problems.push(text); };
for (const world of AR.worlds) {
  const lineups = new Map(), leads = {}, bosses = [], names = new Set(), stagesUsed = new Map(), secretKinds = {};
  let onRoad = 0, total = 0;
  for (const [key, a] of Object.entries(world.areas)) {
    const mapId = AR.id(key), m = W.getMap(mapId), fresh = flood(m, [m.spawn.x, m.spawn.y]), open = flood(m, [m.spawn.x, m.spawn.y], everything(world)), t = (...args) => check(args[0], `${key}: ${args[1]}`);
    const rows = globalThis.AVAreaLayouts[key]; t(rows.every(r => r.length === rows[0].length && [...r].every(c => AR.LEGEND[c])), 'ragged or unknown letters in its drawing');
    // --- 1. reach
    for (const k of open) { const [x, y] = k.split(',').map(Number); t(x >= RIM[0] && y >= RIM[1] && x < m.w - RIM[0] && y < m.h - RIM[1], `the rim can be walked on at ${k}`); }
    const taken = new Map();
    for (const o of m.objs) { if (o.tree || o.onCliff || !o.act && !o.block || o.key === 'nk_drop') continue; const k = `${o.x},${o.y}`; if (o.uid?.includes(':left:')) { const foe = m.objs.find(f => f.uid === o.uid.replace(':left:', ':')); t(foe.x === o.x && foe.y === o.y && AR.isGone(blank(), o.uid) && !AR.isGone(everything(world), o.uid), `${o.name} is not there exactly from the win on`); continue; } t(!taken.has(k), `${o.name || o.key} shares ${k} with ${taken.get(k)}`); taken.set(k, o.name || o.key); t(!W.BLOCKING.has(W.get(m, o.x, o.y)) || o.act === 'sea_chart' || !o.act && W.get(m, o.x, o.y) === W.K.WATER, `${o.name || o.key} stands in rock, wood or water at ${k}`); }
    for (const n of m.npcs) { const k = `${n.x},${n.y}`; t(!taken.has(k), `${n.name} shares ${k} with ${taken.get(k)}`); taken.set(k, n.name); t(beside(fresh, n.x, n.y) && !W.BLOCKING.has(W.get(m, n.x, n.y)), `cannot walk up to ${n.name}`); }
    for (const b of m.buildings) for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) { t(!W.BLOCKING.has(W.get(m, x, y)), `${b.name} hangs over rock, wood or water at ${x},${y}`); t(!taken.has(`${x},${y}`), `${b.name} covers ${taken.get(`${x},${y}`)}`); }
    for (const e of a.exits) {
      const shut = e.bar;
      if (e.boat) { // a lane on the sea chart: the boat lies where you can step up to it, and lands you on your feet
        t(m.objs.some(o => o.act === 'sea_chart' && o.x === e.at[0][0] && o.y === e.at[0][1]) && beside(fresh, ...e.at[0]) && Math.abs(e.land[0] - e.at[0][0]) + Math.abs(e.land[1] - e.at[0][1]) === 2 && fresh.has(e.land.join()), `no boat to ${e.to}`);
        if (shut) t(a.bars.some(b => b.key === shut && !b.at.length && b.line && (b.by || a.fights.some(f => f.opens === shut))), `the lane to ${e.to} says nothing about how it opens`);
      } else {
      t(e.at.some(([x, y]) => (shut ? open : fresh).has(`${x},${y}`)), `no way to the exit to ${e.to}`); if (shut) t(!e.at.some(([x, y]) => fresh.has(`${x},${y}`)), `the gate to ${e.to} can be walked round`);
      }
      const back = AR.landing(world, e.to, key), there = W.getMap(AR.id(e.to)); t(!W.BLOCKING.has(W.get(there, back.x, back.y)) && !there.warps[`${back.x},${back.y}`] && !there.objs.some(o => o.block && o.x === back.x && o.y === back.y), `lands badly in ${e.to}`);
      t(flood(there, [there.spawn.x, there.spawn.y]).has(`${back.x},${back.y}`) || !world.areas[e.to], `${e.to} is in two parts seen from here`);
    }
    const far = grown(world, key, m); for (const o of m.objs.filter(o => ['anime_journey_battle', 'area_secret', 'field_rest'].includes(o.act))) t(o.block ? beside(far, o.x, o.y) : far.has(`${o.x},${o.y}`), `cannot reach ${o.name} at ${o.x},${o.y} with fights solid`);
    const stash = (a.stash || []).map(([, x, y]) => `${x},${y}`);
    for (const o of m.objs.filter(o => o.act === 'area_item')) { t(W.ITEMS[o.item] || FIELD_ITEMS[o.item], `${o.item} is no item`); if (stash.includes(`${o.x},${o.y}`)) t(beside(open, o.x, o.y) && !beside(fresh, o.x, o.y), `the stash at ${o.x},${o.y} is not behind its bar`); else t(beside(fresh, o.x, o.y), `cannot reach the ${o.item} at ${o.x},${o.y}`); }
    for (const b of (a.bars || []).filter(b => b.at.length || !a.exits.some(e => e.boat && e.bar === b.key))) t(b.at.every(([x, y]) => beside(open, x, y)) && b.at.some(([x, y]) => beside(fresh, x, y)), `bar ${b.key} cannot be seen or opened`);
    for (const [x, y, tx, ty, name] of a.jumps || []) t(open.has(`${x},${y}`) && !fresh.has(`${x},${y}`) && fresh.has(`${tx},${ty}`), `${name} is not earned or lands badly`);
    // --- quality rules
    const own = a.fights.filter(f => !f.mission);
    for (const f of own) {
      // everybody you fight is one of that universe's own cards, bosses too: no exceptions (docs/AI_MEMORY.md, the owner's preferences)
      const who = AR.roundsOf(f), cards = globalThis.AVVS.cards.filter(c => c.u === world.universe); t(who.length && who.every(r => r.length), `${f.key} has nobody in it`);
      for (const x of who.flat()) t(cards.some(c => c.n === x), `${x} in ${f.key} is no ${world.universe} card`);
      AR.roundsOf(f).forEach((r, i) => { const s = blank(); s.ws.keys[`area-rounds:${mapId}:${f.key}`] = i; for (const u of AR.encounter(s, mapId, f.key).foes) { const made = E.makeEnemy(u, f.lv, { gear: { title: null, arm: null, pet: null } }); t(made.card === u.name && made.universe === world.universe && made.moves.basic, `${u.name} does not fight as the card`); } });
      const line = who.map(r => [...r].sort().join('+')).join('/'), lead = self(who.at(-1)[0]);
      t(!lineups.has(line), `${f.key} repeats the line-up of ${lineups.get(line)}`); lineups.set(line, `${key}/${f.key}`); leads[lead] = (leads[lead] || 0) + 1;
      if (f.kind === 'boss') bosses.push([f.lv, cards.find(c => c.n === who.at(-1)[0])]);
      for (const x of f.mechanics || []) t(D.MECHANICS[x], `${x} is no mechanic`); t(f.intro && (AR.roundsOf(f).length === 1 || f.between.length === AR.roundsOf(f).length - 1), `${f.key} misses its words`);
      if (f.kind === 'boss') t(f.mechanics?.length, `boss ${f.key} has no tactic`); if (f.opens) t(a.bars.some(b => b.key === f.opens), `${f.key} opens nothing`);
      t(!names.has(f.name), `two fights called ${f.name}`); names.add(f.name);
    }
    // every fight changes something: a gate, a thing left where the foe stood, somebody's words, a clue, or the road itself
    for (const f of own) t(f.won && (f.opens || f.leaves || f.main || [...Object.values(world.areas)].flatMap(x => x.people || []).some(p => p.after?.flat(1).includes(f.key))), `${f.key} has no result`);
    t(world.stages[a.stage] && a.fights.every(f => !f.stage || world.stages[f.stage]), 'has no battle place'); for (const p of world.stages[a.stage]?.props || []) t(/^(nk_|op_|t_|f_|o_|map_)/.test(p), `${p} is no prop`);
    t(!stagesUsed.has(a.stage), `fights in the same place as ${stagesUsed.get(a.stage)}`); stagesUsed.set(a.stage, key);
    if (a.secret) secretKinds[a.secret.kind] = (secretKinds[a.secret.kind] || 0) + 1;
    for (const f of a.fights.filter(f => f.mission)) t(MS.board(world.universe).byId.get(f.mission), `no scenario ${f.mission}`);
    total += a.fights.length; onRoad += a.fights.filter(f => f.main).length;
    const kinds = [a.fights.some(f => f.kind === 'boss' || f.mechanics), a.people?.length, a.secret, (a.bars || []).some(b => !b.need), a.rest || a.services].filter(Boolean).length; t(kinds >= 3, 'has fewer than three things to do');
    const seen = [...fresh], off = seen.filter(k => { const [x, y] = k.split(',').map(Number); return !(rows[y][x] === '=' || STEPS.some(([p, q]) => rows[y + q]?.[x + p] === '=')); }).length; if (!a.room && a.shape !== 'chain') t(off / seen.length >= 0.25, `only ${Math.round(off / seen.length * 100)}% off the road`);
  }
  for (const [lead, n] of Object.entries(leads)) check(n <= 3, `${lead} leads ${n} fights`);
  { // nobody leads two fights in a row, by place or along the road; bosses rise with the level; a card without art is on the list of plain ones
    const row = AR.fightsOf(world).map(([a, k]) => [a, world.areas[a].fights.find(f => f.key === k)]), leader = f => self(AR.roundsOf(f).at(-1)[0]), pairs = list => list.slice(1).forEach((f, i) => check(leader(f) !== leader(list[i]), `${leader(f)} leads ${list[i].key} and then ${f.key}`));
    for (const a of Object.values(world.areas)) pairs(a.fights.filter(f => !f.mission)); pairs(world.road.map(([a, k]) => world.areas[a].fights.find(f => f.key === k)));
    bosses.sort((x, y) => x[0] - y[0]).slice(1).forEach(([, c], i) => check(c.t >= bosses[i][1].t, `${c.n} (tier ${c.t}) comes after ${bosses[i][1].n} (tier ${bosses[i][1].t})`)); check(bosses.at(-1)[1].t === 10, 'the last boss is not of the top tier');
    for (const n of new Set(row.filter(([, f]) => !f.mission).flatMap(([, f]) => AR.roundsOf(f).flat()))) check(ART.has(`cd_${n}`) !== (world.plain || []).includes(n), `${n} is on the wrong side of the list of cards without art`);
  }
  for (const [kind, n] of Object.entries(secretKinds)) check(n <= 2, `${n} secrets of the kind "${kind}"`);
  check(onRoad / total <= 0.4, `${Math.round(onRoad / total * 100)}% of fights stand on the way`);
  if (process.argv[2] === '-v') console.log(leads, `${onRoad}/${total} on the way`);
  // --- 2. gates from an empty save
  const s = blank(), reached = new Set([AR.id(world.start)]);
  for (let grew = true; grew;) {
    grew = false;
    for (const mapId of reached) {
      for (const to of mapId === AR.id(world.start) ? world.doors.map(d => AR.id(d.to)) : AR.exits(mapId).filter(e => !AJ.routeStatus(e.o, (a, k) => AR.cleared(s, a, k))).map(e => e.to.to)) if (!reached.has(to)) { reached.add(to); grew = true; }
      for (const f of AR.byMap.get(mapId)?.area.fights || []) if (!AR.cleared(s, mapId, f.key)) { s.ws.gone[`${mapId}:${f.key}`] = true; grew = true; }
    }
  }
  check(Object.keys(world.areas).every(k => reached.has(AR.id(k))), 'an area cannot be reached from an empty save');
  for (const [key, a] of Object.entries(world.areas)) for (const e of a.exits) check(!world.areas[e.to] || world.areas[e.to].exits.some(b => b.to === key), `${key} to ${e.to} is one way`);
  for (const [a, k] of world.road) check(world.areas[a].fights.some(f => f.key === k), `the road names ${a}/${k}`);
  // --- the road as a walk: levels never fall along it, and no leg crosses more than 60 steps already walked
  {
    const s = { ...blank(), follow: null }, J = globalThis.AVJournal || (require('../js/journal.js'), globalThis.AVJournal), walked = new Set(); let here = { map: AR.id(world.start), ...W.getMap(AR.id(world.start)).spawn }, last = 0; const legs = [];
    /** Steps from one tile to another on a map, as the player walks it now. */
    const steps = (m, a, b) => {
      const shut = new Set([...m.objs.filter(o => o.block && !(o.uid && AR.isGone(s, o.uid))), ...m.npcs].map(o => `${o.x},${o.y}`)), from = new Map([[a.join(), null]]), queue = [a]; let end = null;
      for (const b0 of m.buildings) for (let y = b0.y; y < b0.y + b0.d; y++) for (let x = b0.x; x < b0.x + b0.w; x++) shut.add(`${x},${y}`);
      for (const [x, y] of queue) {
        const k = `${x},${y}`; if (k === b.join() || !m.warps[b.join()] && Math.abs(x - b[0]) + Math.abs(y - b[1]) <= 1) { end = k; break; }
        if (m.warps[k] && k !== a.join()) continue;
        for (const [c, d] of STEPS) { const n = `${x + c},${y + d}`; if (!from.has(n) && !shut.has(n) && !W.BLOCKING.has(W.get(m, x + c, y + d))) { from.set(n, k); queue.push([x + c, y + d]); } }
      }
      const path = []; for (let k = end; k; k = from.get(k)) path.unshift(k); return path;
    };
    for (let next; (next = AR.nextOnRoad(s, world));) {
      let leg = 0, again = 0;
      for (let hop = 0; hop < 40 && !AR.cleared(s, next.mapId, next.key); hop++) {
        const goal = J.goals(s, here).find(g => g.id === `road:${world.start}`), way = WQS.waypoints(goal.targets, here, s)[0], m = W.getMap(here.map), path = steps(m, [here.x, here.y], [way.x, way.y]);
        if (!path.length) { check(false, `no path to ${next.key} on ${here.map}`); break; }
        for (const k of path.slice(1)) { leg++; if (walked.has(m.id + k)) again++; walked.add(m.id + k); }
        if (m.objs.some(o => o.act === 'sea_chart' && o.x === way.x && o.y === way.y) && !globalThis.AVSeaChart.ports(s, m.id).find(p => p.mapId === next.mapId)?.path) { check(false, `no lane to ${next.key} from ${here.map}`); break; }
        const [x, y] = path.at(-1).split(',').map(Number), boat = m.objs.find(o => o.act === 'sea_chart' && o.x === way.x && o.y === way.y), port = boat && globalThis.AVSeaChart.sail(s, m.id, next.mapId.split(':').at(-1)), door = boat ? port && { to: port.to, ...port.landing } : m.warps[`${x},${y}`] || m.objs.find(o => o.areaDoor && o.x === way.x && o.y === way.y)?.target, foe = m.objs.find(o => o.fight && o.x === way.x && o.y === way.y);
        if (door) { here = { map: door.to, x: door.x, y: door.y }; AR.visit(s, here.map); } else { here = { map: m.id, x, y }; if (foe) s.ws.gone[`${m.id}:${foe.fight}`] = true; }
      }
      legs.push(`${leg}${again ? ` (${again} again)` : ''}`); check(again <= 60, `the way to ${next.key} goes back over ${again} steps`); check(leg <= 200, `the way to ${next.key} is ${leg} steps`);
      check(next.fight.lv >= last, `the road falls from level ${last} to ${next.fight.lv} at ${next.key}`); last = next.fight.lv; if (!AR.cleared(s, next.mapId, next.key)) break;
    }
    console.log(`steps between the stops of ${world.name}: ${legs.join(', ')}`);
  }
  // --- 4. look-alikes, on a 12 x 12 map of open floor
  const small = Object.keys(world.areas).map(k => { const r = globalThis.AVAreaLayouts[k].slice(RIM[1], -RIM[1]).map(l => l.slice(RIM[0], -RIM[0])); return [k, Array.from({ length: 144 }, (_, i) => { const x0 = i % 12, y0 = (i / 12) | 0; let n = 0, on = 0; for (let y = (y0 * r.length / 12) | 0; y < Math.max(1, ((y0 + 1) * r.length / 12) | 0); y++) for (let x = (x0 * r[0].length / 12) | 0; x < ((x0 + 1) * r[0].length / 12 | 0); x++) { n++; on += /[.,=:bf]/.test(r[y][x]); } return n ? on / n : 0; })]; });
  let worst = [0];
  small.forEach(([a, p], i) => small.slice(i + 1).forEach(([b, q]) => { const mean = v => v.reduce((x, y) => x + y) / v.length, mp = mean(p), mq = mean(q); let top = 0, l = 0, r = 0; p.forEach((v, n) => { top += (v - mp) * (q[n] - mq); l += (v - mp) ** 2; r += (q[n] - mq) ** 2; }); const c = top / Math.sqrt(l * r); if (c > worst[0]) worst = [c, a, b]; check(c <= 0.88, `${a} and ${b} look alike (${c.toFixed(2)})`); }));
  console.log(`most alike pair: ${worst[1]} and ${worst[2]} at ${worst[0].toFixed(2)} (limit 0.88)`);
}

check(AR.xpRate(12, 10, true) === 1.5 && AR.xpRate(12, 6, true) === 1.5 && AR.xpRate(12, 11, true) === AR.xpShare &&
  AR.xpRate(12, 10, false) === AR.xpShare, 'area catch-up XP requires a win two or more levels below the listing');
// --- 3. every fight builds and is fair: three plain parties of its level, and one or two fighters are never shut out
const { measure, parties, walk, tooManyTries, winCheck, TRAINING } = require('./area_balance.js'), hard = [];
/* Bosses whose Life enhancer steals HP (Marco, Muichiro). They were tuned while Life did nothing for a lone foe; the owner chose
 * (Dec 27, PR #183) to keep the full drain and let them stay harder. Their awkward-party floors, round count and walk tries are looser. */
const LIFE_STEAL_HARD = { 'simmerdown/lid': { win: 0.15, marked: 0.15, mostAdd: 2, tries: 9 }, 'thousandstep/teacher': { win: 0.15, marked: 0.15, mostAdd: 2, tries: 9 } };
/* Six parties, awkward ones too, at the level written down and at the level a party has after winning everything before it.
 * No party of three may be shut out, and a boss lasts long enough to be one: 4 to 7 rounds a part for the usual party. */
for (const world of AR.worlds) {
  // Class training is part of it: a fighter who never paid the Specialist is tier 1 at any level (E.classTier), so untrained and half trained parties are
  // measured too. They get a short run, and any party that looks weak in it a longer one; `node tools/area_balance.js` is the long run for all.
  const real = walk(world).levels, weak = [], long = [];
  for (const [key, a] of Object.entries(world.areas)) for (const f of a.fights) if (!f.mission) for (const lv of [f.lv, real[`${key}/${f.key}`]]) {
    const at = `${key}/${f.key} at level ${lv}`;
    for (const [training, floor, most] of [['trained', 0.6, 7], ['half', 0.6, 7], ['untrained', 0.55, 8]]) {
      let { each, worst } = parties(AR.id(key), f.key, lv, training === 'trained' ? 40 : 10, 11, false, training);
      if (training !== 'trained') { const low = Object.keys(each).filter(n => each[n].win < 0.86); if (low.length || f.kind === 'boss') Object.assign(each, parties(AR.id(key), f.key, lv, 45, 11, false, training, f.kind === 'boss' ? undefined : low).each); worst = Object.keys(each).reduce((p, q) => each[q].win < each[p].win ? q : p); }
      weak.push([each[worst].win, at, worst, training]);
      const loose = LIFE_STEAL_HARD[`${key}/${f.key}`];
      for (const [name, { win }] of Object.entries(each)) { // every party under the floor, not just the one a small sample puts last
        const sure = winCheck(win, loose ? loose.win : floor, (n, seed) => parties(AR.id(key), f.key, lv, n, seed, false, training, [name]).each[name].win);
        check(sure.ok, `${at} is won ${Math.round(sure.win * 100)}% of the time by the party "${name}", ${training}`);
      }
      if (f.kind === 'boss') AR.roundsOf(f).forEach((_, i) => { const turns = Object.values(each).map(e => e.parts[i]).sort((x, y) => x - y), usual = (turns[2] + turns[3]) / 2; long.push(usual); check(usual >= 3.5 && usual <= most + (loose ? loose.mostAdd : 0) && turns[5] <= 13 + (loose ? loose.mostAdd : 0), `${at}, part ${i + 1}, lasts ${turns.join('/')} rounds, ${training}`); });
    }
    if (f.mechanics) { const s = blank(), n = AR.roundsOf(f).length, e = AR.encounter(s, AR.id(key), f.key); check([...e.mechanics, ...e.later].join() === f.mechanics.join() && (n === 1) === !e.later.length, `${at}: its tactics are not told before round one`); }
  }
  // A long road leaves weaknesses on a party: the same parties with their first fighter weak to these very foes, and parties that walk it from level 6
  const marked = []; for (const [key, a] of Object.entries(world.areas)) for (const f of a.fights) if (!f.mission) { for (const training of f.format === 'duel' ? ['trained'] : ['trained', 'half']) { // in a duel the player can send somebody else
    const { each, worst } = parties(AR.id(key), f.key, f.lv, training === 'trained' ? 60 : 30, 11, true, training); marked.push([each[worst].win, `${key}/${f.key}`, worst]);
    for (const [name, { win }] of Object.entries(each)) { const sure = winCheck(win, LIFE_STEAL_HARD[`${key}/${f.key}`]?.marked ?? 0.5, (n, seed) => parties(AR.id(key), f.key, f.lv, n, seed, true, training, [name]).each[name].win); check(sure.ok, `${key}/${f.key} is won ${Math.round(sure.win * 100)}% of the time by the party "${name}" once it is weak to its foes, ${training}`); } } }
  const walked = tooManyTries(world, k => LIFE_STEAL_HARD[k]?.tries ?? 2.2);
  for (const w of walked) check(!w.over, `${w.key} takes the party "${w.name}" ${w.mean.toFixed(2)} tries over ${w.n} walks of the road from level 6; the limit is ${w.limit}`);
  marked.sort((a, b) => a[0] - b[0]); console.log(`weak to its foes: ${marked.slice(0, 3).map(([w, at, who]) => `${Math.round(w * 100)}% ${who}, ${at}`).join('; ')}. Walking from level 6, most tries: ${walked.slice(0, 3).map(w => `${w.mean.toFixed(2)} ${w.name}, ${w.key} (${w.n} walks)`).join('; ')}`);
  weak.sort((a, b) => a[0] - b[0]); for (const t of Object.keys(TRAINING)) console.log(`worst of six parties: ${weak.filter(w => w[3] === t).slice(0, 3).map(([w, at, who]) => `${Math.round(w * 100)}% ${who}, ${at}`).join('; ')} (${t})`);
  console.log(`a boss lasts ${Math.min(...long)} to ${Math.max(...long)} rounds a part for the usual party; the road ends at level ${walk(world).end}`);
}
for (const world of AR.worlds) for (const [key, a] of Object.entries(world.areas)) for (const f of a.fights) if (!f.mission) {
  const [three, two, one] = [3, 2, 1].map(n => measure(AR.id(key), f.key, f.lv, 36, n).win); hard.push([three, two, one, `${key}/${f.key}`]);
  check(three >= 0.6, `${key}/${f.key} is won ${Math.round(three * 100)}% of the time by three`); check(two >= 0.45 && one >= 0.3, `${key}/${f.key} shuts out a small party (two ${Math.round(two * 100)}%, one ${Math.round(one * 100)}%)`);
}
hard.sort((a, b) => a[0] - b[0] || a[2] - b[2]); console.log(`hardest: ${hard.slice(0, 4).map(h => `${h[3]} ${h.slice(0, 3).map(v => Math.round(v * 100)).join('/')}%`).join(', ')} (parties of 3/2/1 at its level)`);
// the level band: rises with the party, then stops; null gives the old rule
const band = D.ZONE_SCALE.areaBand;
check(E.bandLevel(5, 1) === 5 && E.bandLevel(5, 10) === 9 && E.bandLevel(5, 60) === 13 && E.bandLevel(5, 60, true) === 15, 'the level band is off');
D.ZONE_SCALE.areaBand = null; check(E.bandLevel(5, 60) === E.zoneLevel(5, 60), 'the band cannot be switched off'); D.ZONE_SCALE.areaBand = band;

// --- 5. a bout post and its scenario are one fight: won in either place it is won in both, and pays its first prize once
for (const world of AR.worlds) for (const [key, a] of Object.entries(world.areas)) for (const f of a.fights) if (f.mission) {
  const m = MS.board(world.universe).byId.get(f.mission), s = blank(), id = AR.id(key), uid = AR.uid(key, f.key); let last;
  check(!AR.cleared(s, id, f.key) && !AR.isGone(s, uid), `${f.mission} starts won`);
  for (let r = MS.roundsWon(s.ws.keys, m); !MS.isDone(s.ws.keys, m.id); r = MS.roundsWon(s.ws.keys, m)) last = MS.winRound(s.ws.keys, m, r);
  check(last.first && AR.cleared(s, id, f.key) && AR.isGone(s, uid) && MS.status(s.ws.keys, m).state === 'done', `${f.mission} is not won in both places`);
  for (let r = 0; r < m.rounds.length; r++) last = MS.winRound(s.ws.keys, m, r); check(!last.first, `${f.mission} pays its first prize twice`);
  const at = AR.placeOf(f.mission); check(at.mapId === id && at.key === f.key, `${f.mission} does not know where it stands`);
}

// --- secrets: solved as their hint says, never by the wrong answer, and once
for (const world of AR.worlds) for (const [key, a] of Object.entries(world.areas)) if (a.secret) {
  const x = a.secret, s = blank(), n = x.parts.length - 1; let paid = 0; const do_ = (part, choice) => { const r = AR.touch(s, key, part, choice); if (r.reward) paid++; return r; };
  if (x.kind === 'order' || x.kind === 'loop') { do_(n); check(!paid, `${key}: the last part alone solves it`); do_(0); if (n > 1) do_(2); check(!Object.keys(s.ws.keys).length, `${key}: a wrong step is forgiven`); for (let i = 0; i <= n; i++) do_(i); }
  else if (x.kind === 'find') { for (let i = 0; i <= n; i++) if (i !== x.right) do_(i); check(!paid, `${key}: any part solves it`); do_(x.right); }
  else if (x.kind === 'count') { check(x.choices.includes(x.answer) && do_(n).choices.length > 2, `${key}: cannot be answered`); do_(n, x.choices.find(c => c !== x.answer)); check(!paid, `${key}: a wrong count pays`); do_(n, x.answer); }
  else { do_(n); check(!paid, `${key}: pays with empty hands`); do_(0); if (x.kind === 'run') { for (let i = 0; i < x.steps; i++) AR.step(s, AR.id(key), {}, 0, 0); check(!AR.carrying(s, AR.id(key)), `${key}: the candle never burns out`); do_(0); } do_(n); }
  check(paid === 1 && AR.solved(s, key), `${key}: its secret cannot be solved`); do_(n, x.answer); do_(x.right ?? n); check(paid === 1, `${key}: its secret pays twice`);
  check(x.hint && Object.keys(x.reward.items || {}).every(i => W.ITEMS[i] || FIELD_ITEMS[i]), `${key}: reward or hint is missing`);
  if (x.kind === 'run') { // the way with the candle is short enough, with steps to spare
    const m = W.getMap(AR.id(key)), [[, ax, ay], [, bx, by]] = [x.parts[0], x.parts[n]], solid = new Set(m.objs.filter(o => o.block).map(o => `${o.x},${o.y}`)), dist = new Map([[`${ax},${ay}`, 0]]), q = [[ax, ay]];
    for (const [px, py] of q) for (const [c, d] of STEPS) { const k = `${px + c},${py + d}`; if (dist.has(k)) continue; if (px + c === bx && py + d === by) { dist.set('end', dist.get(`${px},${py}`)); q.length = 0; break; } if (solid.has(k) || W.BLOCKING.has(W.get(m, px + c, py + d))) continue; dist.set(k, dist.get(`${px},${py}`) + 1); q.push([px + c, py + d]); }
    console.log(`${key}: ${dist.get('end')} steps with the candle, ${x.steps} allowed`); check(dist.get('end') * 1.15 <= x.steps, `${key}: the candle is too short`);
  }
}

// --- 6. a save made before the areas (tools/fixtures/save_before_areas.json, written by that version of the game)
{
  const s = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures/save_before_areas.json'), 'utf8')), before = JSON.stringify(s);
  check(s.v === 22 && AR.cleared(s, 'journey:anime:train', 'enmu') && !AR.cleared(s, 'journey:anime:infinity', 'akaza'), 'an old save lost a clear');
  check(AR.cleared(s, AR.id('ricebell'), 'post') && AR.cleared(s, AR.id('mistwater'), 'post') && AR.wins(s, AR.worlds[0]) === 2, 'scenarios won on the board before are not won in the world');
  check(!W.BLOCKING.has(W.get(W.getMap(s.world.map), s.world.x, s.world.y)), 'an old save stands in a wall');
  check(AR.isGone(s, 'journey:anime:train:enmu') === null && JSON.stringify(s) === before, 'reading an old save changes it');
}

// --- the goal chip can lead to every fight, from the first map, and needs no map built to find the way
for (const world of AR.worlds) {
  const J = globalThis.AVJournal || (require('../js/journal.js'), globalThis.AVJournal), s = { ...blank(), follow: null }, quest = WQS.byUniverse.get(world.universe).id, mine = [...AR.byMap].filter(([, a]) => a.world === world);
  const here = { map: AR.id(world.start), ...W.getMap(AR.id(world.start)).spawn };
  for (const [a, k] of AR.fightsOf(world)) { s.follow = `area:${AR.id(a)}|${k}`; const g = J.goals(s, here).find(x => x.id === s.follow); check(g, `${a}/${k} cannot be followed`); if (!g) continue; const way = WQS.waypoints(g.targets, here, s); check(way?.length && way.every(p => p.x >= 0 && p.y >= 0), `no way shown to ${a}/${k}`); }
  // nothing taken or followed: the road leads, from the first map and in every new area. A quest that was taken or picked still wins.
  s.follow = null; for (const map of [here.map, ...mine.map(([k]) => k)]) check(J.followed(s, { ...here, map })?.id === `road:${world.start}`, `the chip on ${map} does not follow the road`);
  s.quests[quest] = { step: 0, done: false, progress: [], visited: [] }; check(J.followed(s, here)?.id === `quest:${quest}`, `${quest}: a quest that was taken gives way to the road`);
  s.quests[quest] = { done: true }; check(J.followed(s, here)?.id === `road:${world.start}`, `${quest} done, the chip does not follow the road`);
  for (const [mapId, { area }] of mine) for (const f of area.fights) if (f.mission) { s.follow = `area:${mapId}|${f.key}`; check(J.followed(s, here)?.name === MS.board(world.universe).byId.get(f.mission).title, `the chip does not name the bout at ${mapId}`); }
  s.follow = null;
  const walked = []; for (let g; (g = AR.nextOnRoad(s, world)) && walked.length < 99;) { walked.push(g.area); s.ws.gone[`${g.mapId}:${g.key}`] = true; }
  check(walked.length === world.road.length && AR.dawn(s, world), `${world.name}: the road does not reach its end`);
  // the way in: a few steps from where the portal sets you down, with one of our own people beside it
  const first = W.getMap(here.map), door = first.objs.find(o => o.areaDoor), far = Math.abs(door.x - first.spawn.x) + Math.abs(door.y - first.spawn.y);
  check(far <= 5 && world.greeters.some(g => Math.abs(g.at[0] - door.x) + Math.abs(g.at[1] - door.y) <= 2), `${world.name}: the way in is ${far} steps from where you arrive`);
  check(AR.standing(s, world).at(-1) === (world.ending?.line || `🌅 It is morning on ${world.name}.`) && AR.hourOf(s, AR.id(world.finale.area)) !== AR.hourOf(blank(), AR.id(world.finale.area)), `${world.name}: nothing changes at the end`);
}
{ const s = blank(); s.ws.gone[AR.uid('saltstair', 'below')] = true; check(AR.hourOf(s, AR.id('ricebell')).dark < 0.1 && AR.hourOf(blank(), AR.id('ricebell')).dark > 0.2, 'morning never comes'); }

// --- the sea chart (js/sea_chart.js)
for (const world of AR.worlds.filter(w => w.sea)) {
  const SC = globalThis.AVSeaChart, s = blank(), from = AR.id(world.start), { sea } = world, keys = Object.keys(world.areas), port = (key, at = from) => SC.ports(s, at).find(p => p.key === key);
  check(keys.every(k => world.areas[k].exits.every(e => e.boat)), `${world.name}: somebody walks between islands`);
  for (const [k, [x, y]] of Object.entries(world.chart)) check(x >= 0.4 && y >= 0.4 && x <= sea.cols - 0.4 && y <= sea.rows - 0.3, `${k} is off the chart`);
  const lie = [...Object.entries(world.chart).filter(([k]) => !sea.drift[k] && k !== sea.hidden.area), ...Object.entries(sea.drift).flatMap(([k, all]) => all.map(at => [k, at]))];
  for (const [i, [a, p]] of lie.entries()) for (const [b, q] of lie.slice(i + 1)) if (a !== b) check(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.85, `${a} and ${b} lie on top of each other`);
  check(port(world.hub).path?.length === 2 && port(sea.hidden.area) === undefined && SC.ports(s, from).filter(p => p.path).length === 2, 'a new save can sail anywhere but the hub');
  // every lane has one thing to fish out, once
  const lanes = new Set(keys.flatMap(k => world.areas[k].exits.map(e => [k, e.to].sort().join('|')))); check(lanes.size === sea.flotsam.length && sea.flotsam.every(f => lanes.has([...f.lane].sort().join('|')) && f.text && (f.gold || f.items)), 'a lane has nothing afloat, or something floats on no lane');
  for (const f of sea.flotsam) for (const i of Object.keys(f.items || {})) check(W.ITEMS[i] || FIELD_ITEMS[i], `${i} is no item`);
  const one = SC.sail(s, from, world.hub), two = SC.sail(s, from, world.hub); check(one.finds.length === 1 && !two.finds.length && one.to === AR.id(world.hub), 'a lane pays twice');
  check(SC.sail(s, from, world.finale.area) === null, 'the end can be sailed to at once');
  // a far island is one voyage once everything between has been visited, and lands at its own mooring
  const all = everything(world); for (const k of keys) AR.visit(all, AR.id(k)); const long = SC.sail(all, from, world.finale.area); check(long && long.path.length > 4 && long.finds.length === long.path.length - 1 && !W.BLOCKING.has(W.get(W.getMap(long.to), long.landing.x, long.landing.y)), 'no long voyage');
  // the white square: nothing without both bearings, where the two lines cross with them, and only there
  const h = sea.hidden, spot = world.chart[h.area]; check(!SC.look(s, from, ...spot).found && !SC.bearings(s, world).length, 'the white square is found without being told');
  s.ws.gone[AR.uid(...h.bearings[0].by)] = true; check(SC.bearings(s, world).length === 1 && !SC.look(s, from, ...spot).found, 'one line is enough');
  s.ws.gone[AR.uid(...h.bearings[1].by)] = true; const lines = SC.bearings(s, world), squares = [];
  for (let y = 0; y < sea.rows; y++) for (let x = 0; x < sea.cols; x++) if (lines.every(b => { for (let t = 0.05; t < 8; t += 0.02) { const px = b.x + b.dir[0] * t, py = b.y + b.dir[1] * t; if (Math.floor(px) === x && Math.floor(py) === y && px % 1 > 0.1 && px % 1 < 0.9 && py % 1 > 0.1 && py % 1 < 0.9) return true; } return false; })) squares.push(SC.squareOf(x, y));
  check(squares.length === 1 && squares[0] === SC.squareOf(...spot), `the two lines cross in ${squares}`); check(!SC.look(s, from, 0.5, 0.5).found && SC.look(s, from, ...spot).found === h.area && SC.found(s, world), 'the crossing is not the white square');
  check(!SC.look(s, from, ...spot).found, 'the white square is found twice');
}
// --- maps let go of
for (const id of AR.byMap.keys()) W.getMap(id); for (const id of AJ.scenes.keys()) W.getMap(id);
check(W.journeyMapsHeld() <= 12, `${W.journeyMapsHeld()} portal maps kept in memory`);

// --- 7. honest counts
for (const world of AR.worlds) {
  const old = [...AJ.scenes].filter(([, s]) => !s.areaMap && s.campaign.universe === world.universe).map(([mapId, s]) => ({ mapId, fights: s.fights || [] })), n = AR.count(world, old), rounds = Object.values(world.areas).flatMap(a => a.fights).reduce((t, f) => t + (f.mission ? MS.board(world.universe).byId.get(f.mission).rounds.length : AR.roundsOf(f).length), 0);
  console.log(`${world.universe}: ${n.areas} areas (${Object.keys(world.areas).length} new), ${n.fights} fights (${AR.fightsOf(world).length} new, ${n.posts} of them at bout posts, ${rounds} battle rounds), ${n.boardOnly} scenarios on the Mission Board only`);
}
if (problems.length) console.log(problems.join('\n'));
assert.equal(problems.length, 0);
