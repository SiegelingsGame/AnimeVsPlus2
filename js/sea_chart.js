/* The sea chart: travel by boat between the islands of an expansion world that has a `sea` (js/areas_one_piece.js). Pure (runs in Node).
 *  - ports() lists every place on the chart, whether you can sail there now, and the lanes on the way
 *  - sail() is one voyage: where you land, and what you fish out of lanes you had not sailed before
 *  - bearings() and look() are the puzzle on the chart itself: two people point, the lines cross, you tap the square
 * js/sea_chart_view.js draws it. Kept in ws.gone (found, fished) and ws.keys (voyages made). No new save fields.
 * Godot: a SeaChart autoload; the chart is a Control scene that calls it. */
(function (root) {
  'use strict';
  const AR = root.AVWorldAreas;
  const doorOf = world => world.doors.find(d => d.boat), seaOf = mapId => AR.byMap.get(mapId)?.world.sea ? AR.byMap.get(mapId).world : AR.worlds.find(w => w.sea && AR.id(doorOf(w).on) === mapId) || null;
  const keyOf = mapId => mapId.split(':').at(-1), gone = state => state.ws.gone;
  const foundKey = world => `sea:${world.start}:found`, fishedKey = (world, n) => `sea:${world.start}:fished:${n}`, tripKey = world => `sea:${world.start}:trips`;
  const found = (state, world) => !!gone(state)[foundKey(world)];
  /** The lanes that leave a place: [{ to, open, why }]. The first map's only lane is its door. */
  function lanes(state, world, key) {
    if (!world.areas[key]) return world.doors.filter(d => d.boat && d.on === key).map(d => ({ to: d.to, open: true }));
    return AR.exits(AR.id(key)).map((e, n) => {
      const exit = world.areas[key].exits[n], open = !root.AVAnimeJourneys.routeStatus(e.o, (m, k) => AR.cleared(state, m, k)) && (exit.to !== world.sea.hidden?.area || found(state, world));
      return { to: exit.to, open, why: open ? null : world.areas[key].bars.find(b => b.key === exit.bar)?.name };
    });
  }
  /** Where a place lies. A drifting island moves on after every few fights won. */
  function at(state, world, key) {
    const drift = world.sea.drift; if (!drift?.[key]) return world.chart[key];
    return drift[key][Math.floor(AR.wins(state, world) / world.sea.driftEvery) % drift[key].length];
  }
  const known = (state, world, key) => !world.areas[key] ? true : AR.visited(state, AR.id(key));
  /** Shortest way by open lanes. Only places you have been to can be sailed past. */
  function way(state, world, from, to) {
    const queue = [[from]], seen = new Set([from]);
    for (const path of queue) {
      const last = path.at(-1); if (last === to) return path;
      if (last !== from && !known(state, world, last)) continue;
      for (const l of lanes(state, world, last)) if (l.open && !seen.has(l.to)) { seen.add(l.to); queue.push([...path, l.to]); }
    }
    return null;
  }
  /** Every place on the chart as this save knows it: { key, name, at, state: 'here' | 'seen' | 'near' | 'far', path, why }. `why` says
   *  what shuts the lane to a place you can see. The hidden one is left out until it is found. */
  function ports(state, mapId) {
    const world = seaOf(mapId), here = keyOf(mapId), all = [doorOf(world).on, ...Object.keys(world.areas)];
    return all.filter(k => k !== world.sea.hidden?.area || found(state, world)).map(key => {
      const path = key === here ? [key] : way(state, world, here, key), shut = path ? null : all.filter(k => known(state, world, k)).flatMap(k => lanes(state, world, k)).find(l => l.to === key && !l.open);
      return { key, mapId: AR.id(key), name: world.areas[key]?.name || root.AVAnimeJourneys.scenes.get(AR.id(key)).name, at: at(state, world, key), path, why: shut?.why || null, state: key === here ? 'here' : known(state, world, key) ? 'seen' : path || shut ? 'near' : 'far' };
    });
  }
  /** The lanes to draw: [{ from, to, open, glint }], each once. `glint` is something still afloat on it. */
  function drawn(state, mapId) {
    const world = seaOf(mapId), list = ports(state, mapId).filter(p => p.state !== 'far'), on = new Set(list.map(p => p.key)), out = new Map();
    for (const p of list) if (p.state !== 'near') for (const l of lanes(state, world, p.key)) if (on.has(l.to)) { const id = [p.key, l.to].sort().join('|'); if (!out.get(id)?.open) out.set(id, { from: p.key, to: l.to, open: l.open, glint: afloat(state, world, p.key, l.to) >= 0 }); }
    return [...out.values()];
  }
  function afloat(state, world, a, b) { return world.sea.flotsam.findIndex((f, n) => f.lane.includes(a) && f.lane.includes(b) && !gone(state)[fishedKey(world, n)]); }
  /** Sail: { to, landing, path, talk, finds: [{ text, gold, items }] }, or null when no open lane leads there. */
  function sail(state, mapId, key) {
    const world = seaOf(mapId), path = way(state, world, keyOf(mapId), key); if (!path || path.length < 2) return null;
    const trips = state.ws.keys[tripKey(world)] = (state.ws.keys[tripKey(world)] || 0) + 1, finds = [];
    for (let i = 1; i < path.length; i++) { const n = afloat(state, world, path[i - 1], path[i]); if (n >= 0) { gone(state)[fishedKey(world, n)] = true; finds.push(world.sea.flotsam[n]); } }
    return { to: AR.id(key), landing: AR.landing(world, key, path.at(-2)), path, finds, talk: world.sea.talk[(trips - 1) % world.sea.talk.length] };
  }
  /** Lines people have given you: [{ from, dir, who, words, x, y }]. */
  const bearings = (state, world) => (world.sea.hidden?.bearings || []).filter(b => AR.cleared(state, AR.id(b.by[0]), b.by[1])).map(b => ({ ...b, x: world.chart[b.from][0], y: world.chart[b.from][1] }));
  const squareOf = (x, y) => `${String.fromCharCode(65 + Math.floor(x))}${Math.floor(y) + 1}`;
  /** Look at one square of open water: { found, lines, square }. */
  function look(state, mapId, x, y) {
    const world = seaOf(mapId), h = world.sea.hidden, square = squareOf(x, y), [hx, hy] = world.chart[h.area];
    if (square === squareOf(hx, hy) && bearings(state, world).length === h.bearings.length && !found(state, world)) { gone(state)[foundKey(world)] = true; return { found: h.area, square, lines: [h.found] }; }
    return { found: null, square, lines: [world.sea.empty[(Math.floor(x) * 3 + Math.floor(y)) % world.sea.empty.length]] };
  }
  root.AVSeaChart = { seaOf, ports, drawn, sail, bearings, look, found, squareOf, known };
})(typeof window !== 'undefined' ? window : globalThis);
