/* The one goal the player is following, and which way it lies. Pure (runs in Node): reads the save and the world data,
 * never the screen. The HUD chip and the goal picker (js/explore.js, js/game.js) only draw what this returns.
 * `state.follow` is a goal id, or null for the main story.
 * The main story is act one (the six regions, Boggrin) until the rift opens, and from then on the five worlds behind the Bastion's
 * arches (AVBastion.portals). The six regions and the search through the older universes stay playable as optional goals (`optional`).
 * Godot: a Journal autoload; `route` feeds a HUD label and arrow. */
(function (root) {
  'use strict';

  /** The portal universe a place lies in, or null in the main world. */
  const universe = place => (place && root.AVWorldQuests?.universeOf(place.map)) || null;

  /** Is the rift open? From then on the five worlds are the main story, and what was the main story before is optional. */
  const riftOpen = state => !!root.AVUniverseProgression?.portalFormed(state);
  /** A goal that stopped being the main story when the rift opened: still there to follow, never the default, never marked as the story. */
  const aside = (state, goal, id = goal?.id) => goal && riftOpen(state) ? { ...goal, id, kind: 'side', optional: true } : goal;
  /** How a goal is filed: 'main', 'optional' or 'side'. The words for each are AVData.GOAL_TIERS. */
  const tier = goal => goal.optional ? 'optional' : goal.kind === 'side' ? 'side' : 'main';

  function mainGoal(state) {
    const D = root.AVData, W = root.AVWorld;
    const ri = D.REGIONS.findIndex(r => (state.progress[r.id] || 0) < r.stages.length);
    if (ri < 0) return null;
    const region = D.REGIONS[ri], si = state.progress[region.id] || 0, [x, y] = W.overworld().pois[ri].stages[si];
    const boss = si === region.stages.length - 1;
    return { id: 'main', kind: boss ? 'boss' : 'main', region: region.id, name: region.stages[si].name, where: region.name,
      step: `${boss ? 'Boss' : `Fight ${si + 1} of ${region.stages.length}`} · Lv ${region.stages[si].level}`, ready: false,
      targets: [{ map: 'world', x, y, label: region.stages[si].name }] };
  }

  const REGIONS_ID = 'regions';
  /** Where a person stands: the map they are on and their home tile. */
  function person(mapId, find) {
    const n = root.AVWorld.getMap(mapId).npcs.find(find);
    return { map: mapId, x: n.home.x, y: n.home.y, label: n.name };
  }

  function scoutGoal(state, i) {
    const W = root.AVWorld, quest = W.overworld().sideQuests[i], st = state.quests[i];
    if (!quest || !st || st.done) return null;
    const ready = st.visited.length === quest.points.length;
    const village = W.VILLAGES.find(v => v.questId === i), home = village ? `village:${village.id}` : `town:${i}`;
    return { id: `scout:${i}`, kind: 'side', name: quest.name, where: quest.location, ready,
      step: ready ? `Return to ${quest.giver}` : `${st.visited.length} of ${quest.points.length} sites found`,
      targets: ready ? [person(home, n => n.quest === i)]
        : quest.points.flatMap((p, n) => st.visited.includes(n) ? [] : [{ map: 'world', x: p.x, y: p.y, label: p.label }]) };
  }

  function questGoal(state, id) {
    const W = root.AVWorld, Q = root.AVWillowmere, quest = Q.quests[id], st = state.quests[id];
    if (!quest || !st || st.done) return null;
    const giver = Q.givers[quest.giver], home = giver.map || 'town:0', ready = Q.ready(quest, st);
    // Steps the player may skip only count as a goal while nothing else is open.
    const next = quest.objectives.map((o, i) => Q.open(quest, st, i) ? i : -1).filter(i => i >= 0), must = next.filter(i => !quest.objectives[i].optional);
    const targets = ready ? [person(home, n => n.quest === quest.giver)] : (must.length ? must : next).flatMap(i => {
      const o = quest.objectives[i];
      // A world quest (js/world_quests.js) names the map of every step.
      if (o.map) return o.kind === 'talk' ? [{ ...person(o.map, n => n.id === o.npc), label: o.label }] : [{ map: o.map, x: o.x, y: o.y, label: o.label }];
      if (o.kind === 'talk') return [{ ...person(home, n => n.id === o.npc), label: o.label }];
      if (o.x != null) return [{ map: home, x: o.x, y: o.y, label: o.label }];
      const site = W.overworld().willowmereSites.find(s => s.id === id && s.index === i);
      return [{ map: 'world', x: site.x, y: site.y, label: o.label }];
    });
    return { id: `quest:${id}`, kind: 'side', name: quest.name, where: W.getMap(home).name, ready,
      step: ready ? `Return to ${giver.name}` : targets.map(t => t.label).join(' · '), targets };
  }

  /** The long road of an expanded world (js/world_areas.js), and any fight there the player asked to be shown. */
  function areaGoals(state, local) {
    const AR = root.AVWorldAreas, world = AR?.byUniverse.get(local), out = []; if (!world) return out;
    const title = f => f.name || root.AVMissions.board(local).byId.get(f.mission)?.title || 'Bout Post'; // a bout post goes by its scenario's own title
    const goal = (id, name, mapId, key, step) => { const area = AR.byMap.get(mapId).area, f = area.fights.find(x => x.key === key); return { id, kind: 'side', name, where: area.name, ready: false, step, targets: [{ map: mapId, x: f.at[0], y: f.at[1], label: f.mission ? `${AR.KIND.board}: ${title(f)}` : AR.KIND[f.kind] }] }; };
    const asked = /^area:(.+)\|(.+)$/.exec(state.follow || '');
    if (asked && AR.byMap.has(asked[1]) && !AR.cleared(state, asked[1], asked[2])) { const area = AR.byMap.get(asked[1]).area; const f = area.fights.find(f => f.key === asked[2]); out.push(goal(state.follow, title(f), asked[1], asked[2], f.mission ? `Bout post, ${area.name}` : area.name)); }
    // the universe's first maps can be asked for from the area list too
    const scene = asked && !AR.byMap.has(asked[1]) && root.AVAnimeJourneys?.scenes.get(asked[1]), old = scene?.campaign?.universe === local && scene.fights?.find(f => f.key === asked[2]);
    if (old && !AR.cleared(state, asked[1], asked[2])) { const name = old.title || root.AVAnimeJourneys.fightLabel(old); out.push({ id: state.follow, kind: 'side', name, where: scene.name, ready: false, step: scene.name, targets: [{ map: asked[1], x: old.x, y: old.y, label: name }] }); }
    const next = AR.nextOnRoad(state, world);
    const op = next && root.AVOperations?.status(state, AR.byMap.get(next.mapId).key);
    if (next) out.push(goal(`road:${world.start}`, world.roadName, next.mapId, next.key, op ? `${op.rank} · ${next.area} · ${op.route ? next.fight.name : op.intel ? "Signal or flank" : "Find the runner"} · Alert ${op.alert}` : `${next.area}: ${next.fight.name}`));
    return out;
  }
  /** Every goal that can be followed now: the main story, then quests ready to hand in, then the rest.
   *  In a portal universe (`here`) its own quest comes first, or whoever has one, and the main story waits outside. */
  function goals(state, here) {
    if (root.AVGatewatch?.keyOf(here?.map)) return root.AVGatewatch.goals(state, here.map);
    const local = universe(here);
    if (local) {
      const inside = g => g.targets.some(t => universe(t) === local), rest = goals(state).filter(g => g.kind === 'side' && !g.optional); // the six regions wait outside; the search is added below
      // A quest you took comes first, then the long road out, then somebody you could still meet: the road never points back at them.
      return [...rest.filter(inside), ...areaGoals(state, local), root.AVWorldQuests.localGoal(state, here.map), aside(state, root.AVUnbound?.goal(state, local)), ...rest.filter(g => !inside(g))].filter(Boolean);
    }
    const first5 = root.AVFiveWorlds?.goals(state, here) || []; // in one of the five worlds, its own places come first
    const scouts = root.AVWorld.overworld().sideQuests.map((_, i) => scoutGoal(state, i));
    const quests = root.AVWillowmere.entries.map(([id]) => questGoal(state, id));
    // An older save can hold a portal quest from before the portal was hidden. It waits until there is a way there.
    const wayIn = root.AVUniverseProgression?.portalOpen(state) ?? true;
    const open = [...quests, ...scouts].filter(g => g && (wayIn || !g.targets.every(universe))).sort((a, b) => b.ready - a.ready);
    // With the rift open both of these are optional. The six regions get their own id then: 'main' means "whatever the story is now" (follow()).
    const regions = aside(state, mainGoal(state), REGIONS_ID), sister = aside(state, root.AVUnbound?.goal(state));
    const bastion = root.AVBastion?.goal(state), first = bastion?.kind === 'main'; // Boggrin is waiting to be walked home, or the Bastion is still to see
    const portals = root.AVBastion?.portals?.(state, here); // the five worlds, once the hero has promised to go
    // what a world offers besides its trail and its places (a Badlands outing in Sinners) is optional, and is listed after the story
    return [first && bastion, ...first5.filter(g => !g.optional), portals, !first && bastion, ...first5.filter(g => g.optional), regions, sister, ...open].filter(Boolean);
  }
  /** The followed goal. A finished or unknown one falls back to the main story, then to any open quest.
   *  In a portal universe what is there comes first, so a goal followed elsewhere never greets the player with the way out.
   *  The choice is kept for later, and still wins here if it was made here (`followIn`, see follow()). */
  function followed(state, here) {
    const list = goals(state, here), chosen = list.find(g => g.id === state.follow), local = universe(here);
    if (!local) return chosen || (root.AVFiveWorlds?.parse(here?.map) && list.find(g => g.id.startsWith('five:') && !g.optional)) || list[0] || null; // a Badlands outing is never followed by itself
    const inside = g => g.targets.some(t => universe(t) === local);
    // with one postmark found, the cord leads back out toward the next; a world without one still shows its own road first
    const cord = chosen && chosen.id === root.AVUnbound?.id && root.AVUnbound.isPostmark(local);
    if (chosen && (inside(chosen) || state.followIn === local || cord)) return chosen;
    return list.find(inside) || chosen || null;
  }
  /** Remember a goal the player picked, and the universe they picked it in (null in the main world). */
  function follow(state, id, here) {
    // whoever has a quest is the default of their world, so that pick needs no memory; on an expansion road the road is the default
    const usual = id === 'main' || id === root.AVBastion?.PORTALS.id || id.startsWith('meet:') && !root.AVWorldAreas?.byUniverse.has(universe(here));
    state.follow = usual ? null : id;
    state.followIn = state.follow ? universe(here) : null;
  }

  /** Where a map sits on the overworld, or null if it isn't part of it (portal worlds). */
  function worldSpot(mapId) {
    const W = root.AVWorld, [kind, id, , x, y] = mapId.split(':');
    if (kind === 'bastion') return worldSpot('town:0'); // through the Old Arch (js/bastion.js)
    if (kind === 'five') return worldSpot('town:0');
    if (kind === 'town') { const [tx, ty] = W.overworld().pois[+id].town; return { x: tx, y: ty }; }
    if (kind === 'village') { const [vx, vy] = W.VILLAGES.find(v => v.id === id).entry; return { x: vx, y: vy }; }
    if (kind === 'secret') return worldSpot(root.AVSecretRooms.SECRETS[id].host);
    if (kind === 'int' && x === 'village') return worldSpot(`village:${y}`);
    if (kind === 'int') return x == null ? worldSpot(`town:${id}`) : { x: +x, y: +y };
    return null;
  }
  /** The nearest way out of a town, village, house or cave. */
  function wayOut(m, here) {
    const out = w => w.to === 'world' || m.kind === 'interior';
    const doors = Object.entries(m.warps || {}).filter(([, w]) => out(w)).map(([k]) => k.split(',').map(Number));
    for (const l of m.ladders || []) if (l.warp.to === 'world' || l.climb === 'up') doors.push([l.x, l.y]);
    const far = ([x, y]) => Math.abs(x - here.x) + Math.abs(y - here.y);
    const best = doors.sort((a, b) => far(a) - far(b))[0];
    return best ? { x: best[0], y: best[1] } : null;
  }

  const COMPASS = [['→', 'E'], ['↘', 'SE'], ['↓', 'S'], ['↙', 'SW'], ['←', 'W'], ['↖', 'NW'], ['↑', 'N'], ['↗', 'NE']];
  function bearing(dx, dy) {
    const [arrow, name] = COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
    return { arrow, compass: name };
  }

  /** The way to a goal from `here` ({ map, x, y }): the nearest target on this map, or the way out toward it.
   *  Distance is steps along the grid. `state` is needed when either end is in a portal universe: it says which ways are open. */
  function route(goal, here, state = {}) {
    const W = root.AVWorld, m = W.getMap(here.map);
    if (!goal) return null;
    if (universe(here)) return nearest(root.AVWorldQuests.waypoints(goal.targets, here, state), here);
    const beyond = goal.targets.every(universe);
    if (beyond) {
      const P = root.AVUniverseProgression.PORTAL;
      goal = { ...goal, targets: [here.map === root.AVBastion?.id ? { map: here.map, ...root.AVBastion.RIFT, label: `Rift to ${goal.where}`, via: 'exit' } : { map: 'town:0', x: P.x, y: P.y, label: 'Old Arch', via: 'exit' }] };
    }
    // the Bastion and Willowmere are joined by the Old Arch
    const five = root.AVFiveWorlds?.parse(here.map);
    if (five) {
      const near = goal.targets.filter(t => t.map === here.map).map(t => ({ ...t, via: t.via || null })); if (near.length) return nearest(near, here);
      if (!five.kind) return nearest([{ x: five.world.spawn[0], y: five.world.spawn[1] + 3, label: 'Arch to the Bastion', via: 'exit' }], here);
      const near5 = Object.keys(m.warps).map(k => k.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] - here.x, a[1] - here.y) - Math.hypot(b[0] - here.x, b[1] - here.y))[0], out = near5 && { x: near5[0], y: near5[1] }; return out && nearest([{ ...out, label: `Leave ${m.name}`, via: 'exit' }], here);
    }
    const BA = root.AVBastion, arch = BA && (here.map === BA.id && !goal.targets.some(t => t.map === BA.id) ? { x: BA.ARRIVE.x, y: 27, label: 'Way home' }
      : here.map === 'town:0' && goal.targets.every(t => t.map === BA.id) ? { x: BA.ARCH.x, y: BA.ARCH.y, label: 'Old Arch' } : null);
    if (arch) return nearest([{ ...arch, via: 'exit' }], here);
    if (!(['world', 'town', 'cave'].includes(m.kind) || here.map.startsWith('int:'))) return null;
    const near = goal.targets.filter(t => t.map === here.map).map(t => ({ ...t, via: t.via || null }));
    const spots = near.length ? near : here.map === 'world'
      ? goal.targets.map(t => ({ ...worldSpot(t.map), label: `Enter ${W.getMap(t.map).name}`, via: 'town' }))
      : [wayOut(m, here)].filter(Boolean).map(p => ({ ...p, label: m.kind === 'interior' ? 'Go outside' : `Leave ${m.name}`, via: 'exit' }));
    return nearest(spots, here);
  }
  /** What the HUD shows for the closest of these spots, or null if there are none. */
  function nearest(spots, here) {
    const steps = p => Math.abs(p.x - here.x) + Math.abs(p.y - here.y);
    const best = spots.slice().sort((a, b) => steps(a) - steps(b))[0];
    if (!best) return null;
    const distance = steps(best);
    return { x: best.x, y: best.y, label: best.label, via: best.via, distance, ...(distance ? bearing(best.x - here.x, best.y - here.y) : { arrow: '•', compass: '' }) };
  }
  /** Where the goal is on the overworld map, for drawing its marker. */
  function worldTarget(goal, here, state) {
    if (!goal) return null;
    if (goal.targets.every(universe)) return worldSpot('town:0');
    // The chip chooses the nearest open clue on this map. Project that same clue
    // to its town on the atlas, even when a second clue lies on the road.
    const way = here && route(goal, here, state);
    if (way && here.map === 'world') return { x: way.x, y: way.y };
    if (way && !way.via) return worldSpot(here.map);
    const t = goal.targets.find(t => t.map === 'world') || goal.targets[0];
    return t.map === 'world' ? { x: t.x, y: t.y } : worldSpot(t.map);
  }

  /** Quick move: the free tile next to the followed goal, { map, x, y, dir }, or null when no open road leads there from `here`.
   *  It only skips the walking: a shut gate still has to be opened, and it stops beside a fight or a door, never on it.
   *  closed(trigger): is this gate shut? · gone(object): is this thing not there in this save? Main world only. */
  function quickSpot(goal, here, state, { closed = () => true, gone = () => false } = {}) {
    const W = root.AVWorld;
    if (!goal || universe(here)) return null;
    if (goal.targets.every(universe)) { const P = root.AVUniverseProgression.PORTAL; goal = { targets: [{ map: 'town:0', x: P.x, y: P.y }] }; }
    /** Every tile that can be walked to from (x, y), as steps from it (0 = not reached). */
    const flood = (m, x, y) => {
      const n = m.w * m.h, shut = new Uint8Array(n), steps = new Uint32Array(n), at = (a, b) => b * m.w + a;
      for (const o of m.objs) if (o.block && !gone(o)) shut[at(o.x, o.y)] = 1;
      for (const b of m.buildings) for (let j = b.y; j < b.y + b.d; j++) for (let i = b.x; i < b.x + b.w; i++) shut[at(i, j)] = 1;
      for (const k of Object.keys(m.warps || {})) { const [i, j] = k.split(',').map(Number); shut[at(i, j)] = 1; }
      for (const [k, t] of Object.entries(m.triggers || {})) if (t.type === 'stage' || (t.type === 'gate' || t.type === 'door') && closed(t)) { const [i, j] = k.split(',').map(Number); shut[at(i, j)] = 1; }
      const queue = new Int32Array(n); let end = 0; if (x < 0 || y < 0 || x >= m.w || y >= m.h) return steps;
      queue[end++] = at(x, y); steps[at(x, y)] = 1;
      for (let i = 0; i < end; i++) { const p = queue[i], a = p % m.w; for (const q of [p - m.w, a + 1 < m.w ? p + 1 : -1, p + m.w, a ? p - 1 : -1]) if (q >= 0 && q < n && !steps[q] && !shut[q] && !W.BLOCKING.has(m.tiles[q])) { steps[q] = steps[p] + 1; queue[end++] = q; } }
      return steps;
    };
    const beside = (id, m, steps, t) => {
      const busy = new Set([...m.npcs, ...m.combat || [], t].map(n => `${n.x},${n.y}`)); let best = null, low = Infinity;
      for (let y = t.y - 4; y <= t.y + 4; y++) for (let x = t.x - 4; x <= t.x + 4; x++) {
        if (x < 0 || y < 0 || x >= m.w || y >= m.h || !steps[y * m.w + x] || busy.has(`${x},${y}`)) continue;
        const dx = t.x - x, dy = t.y - y, cost = Math.abs(dx) + Math.abs(dy) + (dy < 0 ? 0 : 0.1) + steps[y * m.w + x] / 1e6; if (cost < low) { low = cost; best = { map: id, x, y, dir: Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up' }; }
      }
      return best;
    };
    const m = W.getMap(here.map), list = goal.targets.filter(t => t.map === here.map), far = t => Math.hypot(t.x - here.x, t.y - here.y);
    if (list.length) { const steps = flood(m, here.x, here.y); for (const t of [...list].sort((a, b) => far(a) - far(b))) { const spot = beside(here.map, m, steps, t); if (spot) return spot; } return null; }
    // another map: out of this one, along the open world, and in at the gate
    const outside = id => { const [kind, n, , x, y] = id.split(':'); if (kind === 'town') return W.overworld().pois[+n].outside; if (kind === 'village') { const [vx, vy] = W.VILLAGES.find(v => v.id === n).arrival; return { x: vx, y: vy }; } return kind === 'int' ? x === 'village' ? outside(`village:${y}`) : x == null ? outside(`town:${n}`) : { x: +x, y: +y + 1 } : null; };
    const from = here.map === 'world' ? here : outside(here.map); if (!from) return null; // in a cave: the way out is part of the cave
    const world = W.overworld(), steps = flood(world, from.x, from.y);
    for (const t of goal.targets) {
      if (t.map === 'world') { const spot = beside('world', world, steps, t); if (spot) return spot; continue; }
      const gate = /^(town|village):/.test(t.map) && outside(t.map); if (!gate || !steps[gate.y * world.w + gate.x]) continue;
      const inside = W.getMap(t.map), spot = beside(t.map, inside, flood(inside, inside.spawn.x, inside.spawn.y), t); if (spot) return spot;
    }
    return null;
  }

  root.AVJournal = { REGIONS_ID, tier, quickSpot, goals, followed, follow, route, worldTarget, worldSpot, bearing };
})(typeof window !== 'undefined' ? window : globalThis);
