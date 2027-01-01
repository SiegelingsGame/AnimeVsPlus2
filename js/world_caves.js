/* Caves dug into the open world, and the ore that shows on the ground: where they are, what is in them, and the plan of each one.
 * Pure data and rules: no DOM, runs in Node, same caves every time. js/world.js opens the doors and asks build() for the inside;
 * js/cave_props.js has the looks; D.MINING (js/data.js) says what each ore pays. Godot: one Resource per cave, build() fills a GridMap. */
(function (root) {
  'use strict';
  // at: the door's tile on the world map, found and checked by tools/place_caves.js (tools/test_caves.js fails if one is no longer good).
  // Never move or rename one: what a player has mined and where they saved are kept by these names.
  // look: what the entrance is (js/cave_props.js LOOKS, js/world_map_art.js); without one it is a mine, in the rock of its land.
  // level: added to the region's own level. ore: how often each kind turns up. guard: a strong optional foe by the chest.
  const CAVES = {
    burrow_hollow:   { name: 'Burrow Hollow', look: 'den', area: 'Damp Woodlands', region: 0, boost: 0, ore: { copper: 6, iron: 3, crystal: 1 } },
    pondside_cut:    { name: 'Pondside Cut', area: 'Pocket Dimension', region: 0, boost: 2, ore: { copper: 5, iron: 4, crystal: 1 } },
    thornroot_den:   { name: 'Thornroot Den', look: 'den', area: 'Thornwood Edge', region: 0, boost: 3, ore: { copper: 5, iron: 4, gold: 1 }, guard: true },
    millstone_cut:   { name: 'Millstone Cut', area: 'Old Stone Road', region: 0, boost: 6, ore: { iron: 6, copper: 3, gold: 2 }, guard: true },
    watchmans_drift: { name: 'Watchman’s Drift', area: 'Western Watch', region: 0, boost: 11, ore: { iron: 5, gold: 3, crystal: 2 }, guard: true },
    bogiron_pit:     { name: 'Bogiron Pit', area: 'Sunken Orchard', region: 0, boost: 9, ore: { iron: 8, copper: 2, gold: 1 } },
    tidewater_grotto:{ name: 'Tidewater Grotto', look: 'grotto', area: 'Seabird Point', region: 0, boost: 6, ore: { copper: 5, crystal: 4, iron: 2 } },
    pearlshell_cave: { name: 'Pearlshell Cave', look: 'grotto', area: 'Lagoon Steps', region: 0, boost: 8, ore: { crystal: 5, copper: 4, diamond: 1 }, guard: true },
    cloudbreak_adit: { name: 'Cloudbreak Adit', area: 'Cloudbreak Pass', region: 2, boost: 2, ore: { iron: 5, crystal: 3, gold: 2 } },
    pinecrest_mine:  { name: 'Pinecrest Mine', area: 'Pinecrest Rise', region: 2, boost: 3, ore: { iron: 5, gold: 4, crystal: 1 }, guard: true },
    frostvein_hollow:{ name: 'Frostvein Hollow', look: 'ice', area: 'Frozen Lake', region: 2, boost: 1, ore: { crystal: 6, iron: 3, diamond: 1 } },
    aurora_geode:    { name: 'Aurora Geode', look: 'ice', area: 'Aurora Flats', region: 2, boost: 4, ore: { crystal: 7, diamond: 2, iron: 2 }, guard: true },
    dunebreak_shaft: { name: 'Dunebreak Shaft', area: 'Deep Desert', region: 1, boost: 2, ore: { gold: 5, copper: 4, iron: 2 } },
    copperleaf_dig:  { name: 'Copperleaf Diggings', area: 'Copperleaf Highlands', region: 1, boost: 3, ore: { copper: 8, gold: 3, iron: 1 } },
    basalt_vein:     { name: 'Basalt Vein', look: 'volcano', area: 'Basalt Reach', region: 1, boost: 8, ore: { iron: 5, gold: 4, crystal: 2 }, guard: true },
    glassfire_seam:  { name: 'Glassfire Seam', look: 'volcano', area: 'Glassfire Ridge', region: 1, boost: 11, ore: { gold: 5, crystal: 4, diamond: 2 }, guard: true },
    gravewind_barrow:{ name: 'Gravewind Barrow', look: 'barrow', area: 'Gravewind Moor', region: 4, boost: 3, ore: { iron: 5, gold: 3, diamond: 1 } },
    weeping_vault:   { name: 'Weeping Vault', look: 'crypt', area: 'Weeping Stones', region: 4, boost: 4, ore: { gold: 5, crystal: 4, diamond: 2 }, guard: true },
    saltgrave_hollow:{ name: 'Saltgrave Hollow', look: 'grotto', area: 'Saltgrave Strand', region: 4, boost: 2, ore: { crystal: 5, copper: 3, diamond: 1 } },
    cinderfen_sump:  { name: 'Cinderfen Sump', area: 'Cinderfen Marsh', region: 4, boost: 3, ore: { gold: 4, iron: 4, diamond: 2 }, guard: true },
  };
  const AT = {
    burrow_hollow: [258, 279], pondside_cut: [228, 238], thornroot_den: [32, 180], millstone_cut: [101, 233], watchmans_drift: [60, 407],
    bogiron_pit: [81, 457], tidewater_grotto: [456, 167], pearlshell_cave: [420, 434], cloudbreak_adit: [33, 23], pinecrest_mine: [86, 27],
    frostvein_hollow: [315, 278], aurora_geode: [362, 134], dunebreak_shaft: [189, 297], copperleaf_dig: [176, 110], basalt_vein: [198, 41],
    glassfire_seam: [408, 23], gravewind_barrow: [170, 459], weeping_vault: [277, 470], saltgrave_hollow: [459, 463], cinderfen_sump: [352, 410],
  };
  // Ore in the open, [x, y] on the world map: two beside every cave door, so it can be seen for what it is, and the rest across the land.
  const OUTCROPS = {
    copper: [[255,279],[231,241],[29,180],[98,236],[78,459],[453,168],[417,433],[186,296],[179,111],[462,465],[244,288],[174,227],[244,41],[250,531],[477,14],[52,98],[75,89],[108,98],[23,132],[35,103],[85,133],[121,131],[161,103],[189,125],[456,135],[32,142],[60,137],[87,146],[102,162],[137,155],[192,143],[309,152],[452,157],[24,201],[64,183],[125,191],[175,183],[218,199],[371,194],[405,191],[465,196],[476,177],[32,223],[141,235],[209,234],[371,219],[404,229],[422,232],[464,231],[162,252],[185,268],[413,254],[67,285],[179,282],[237,275],[476,282],[134,329],[155,323],[196,312],[237,322],[346,310],[429,335],[476,335],[126,342],[141,348],[407,359],[425,349],[450,358],[476,359],[147,398],[405,407],[420,377],[105,438],[285,440],[432,420],[75,475],[406,467],[476,462],[96,519]],
    iron: [[255,276],[231,238],[29,183],[98,233],[57,407],[84,457],[30,24],[89,27],[312,276],[201,42],[167,459],[355,408],[250,284],[174,232],[244,38],[250,534],[14,23],[41,33],[147,28],[189,24],[206,21],[290,23],[365,32],[395,17],[421,31],[42,46],[141,47],[237,55],[255,40],[300,36],[406,39],[421,50],[456,65],[481,56],[33,70],[145,91],[227,90],[326,92],[431,87],[461,84],[481,71],[289,108],[319,117],[353,135],[419,116],[276,169],[361,145],[388,146],[95,179],[311,192],[418,191],[44,232],[92,218],[254,222],[29,239],[39,244],[251,241],[344,271],[470,266],[480,269],[88,287],[256,298],[305,291],[360,272],[415,298],[63,314],[75,322],[294,306],[49,347],[88,357],[237,350],[247,357],[284,370],[21,401],[63,397],[74,406],[127,396],[277,391],[372,407],[468,407],[476,395],[30,417],[50,421],[140,419],[192,434],[227,410],[377,421],[453,413],[476,417],[31,470],[55,468],[129,458],[192,471],[204,463],[337,462],[431,460],[65,476],[101,509],[169,508],[241,505],[292,483],[348,503],[451,509],[65,514],[235,518],[253,511],[298,522],[327,511],[359,514],[476,514],[273,544]],
    gold: [[63,407],[83,31],[186,299],[173,111],[195,41],[405,24],[173,460],[274,471],[355,411],[76,20],[135,31],[251,17],[310,28],[31,51],[73,63],[121,66],[185,47],[311,65],[360,52],[203,77],[265,82],[289,75],[349,68],[405,97],[220,103],[238,112],[231,156],[254,163],[148,187],[108,230],[196,213],[96,256],[118,240],[209,268],[133,272],[149,272],[407,277],[406,309],[191,340],[86,408],[161,475],[244,463],[291,463],[366,466],[10,509],[111,508],[183,504],[234,489],[307,479],[407,503],[418,504],[122,519],[151,524],[184,520],[405,519],[425,524],[464,527]],
    crystal: [[459,169],[417,436],[36,23],[312,279],[365,135],[411,23],[280,471],[456,464],[468,32],[404,128],[477,135],[434,140],[479,163],[294,194],[296,227],[319,235],[478,225],[284,253],[320,262],[402,252],[306,301],[464,298],[250,339],[306,332],[469,308],[235,374],[246,398],[339,404],[266,424],[339,415],[366,423],[446,470]],
    diamond: [[365,132]],
  };
  for (const id of Object.keys(CAVES)) if (AT[id]) CAVES[id].at = AT[id];

  // The older caves used one plain rock for every ore. Which kinds they show now, by map and by what the rock was.
  const OLD_ORE = { large_tunnel: ['copper', 'iron', 'iron'], crystal_caverns: ['iron', 'crystal', 'crystal'] };
  const TINT = { copper: '#ff9a5a', iron: '#ff7a5a', gold: '#ffd76a', crystal: '#8fe0ff', diamond: '#dff6ff' };

  const W = 44, H = 42, DOOR = { x: 22, y: H - 3 };   // the inside of every cave; DOOR: where you arrive
  /** tiles: which K each ground is; rnd: a seeded generator. Returns the map; rivals and wildlife are added by js/world.js. */
  function build(id, { K, makeMap, set, get, idx, key, rnd, BI }) {
    const def = CAVES[id], m = makeMap(`cave:${id}`, W, H, { name: def.name, kind: 'cave', biome: 'cave' }), pick = a => a[Math.floor(rnd() * a.length)];
    Object.assign(m, { region: def.region, levelBoost: def.boost, encounters: true, combat: [], caveDoors: {}, biomeAt: () => 'cave', regionAt: () => def.region, spawn: { ...DOOR } });
    m.tileBiome = new Uint8Array(W * H).fill(BI.cave); m.tileRegion = new Uint8Array(W * H).fill(def.region); m.bmask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { m.tiles[i] = K.CLIFF; m.height[i] = 2; m.variant[i] = Math.floor(rnd() * 4); }
    const inside = (x, y) => x > 1 && y > 1 && x < W - 2 && y < H - 2, open = (x, y) => get(m, x, y) === K.GROUND || get(m, x, y) === K.ROAD;
    const dig = (x, y, k = K.GROUND) => { if (inside(x, y) && (k === K.ROAD || get(m, x, y) === K.CLIFF)) { set(m, x, y, k); m.height[idx(m, x, y)] = 0; } };
    const room = (cx, cy, rx, ry) => { const a = rnd() * 6, b = rnd() * 6; for (let y = -8; y <= 8; y++) for (let x = -9; x <= 9; x++) { const t = Math.atan2(y, x), edge = 1 + 0.13 * Math.sin(t * 3 + a) + 0.1 * Math.sin(t * 5 + b); if (Math.hypot(x / rx, y / ry) < edge) dig(cx + x, cy + y); } };
    const tunnel = (from, to) => { const bend = (rnd() - 0.5) * 9, n = 60; for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * bend, dx = to.x - from.x, dy = to.y - from.y, l = Math.hypot(dx, dy) || 1, x = Math.round(from.x + dx * t - dy / l * s), y = Math.round(from.y + dy * t + dx / l * s); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) dig(x + a, y + b); } };
    // a hall by the way in, then four or five more, each deeper than the last
    const jog = n => Math.round((rnd() - 0.5) * n), flip = rnd() < 0.5, side = x => flip ? W - 1 - x : x;
    const halls = [{ x: 22, y: 33 }, { x: side(9), y: 28 + jog(3) }, { x: side(20) + jog(3), y: 20 + jog(3) }, { x: side(35), y: 25 + jog(3) }, { x: side(34) + jog(2), y: 10 + jog(2) }, { x: side(13) + jog(3), y: 9 + jog(2) }];
    if (rnd() < 0.35) halls.splice(3, 1);
    halls.forEach((h, i) => { room(h.x, h.y, 4.4 + rnd() * 1.9, 3.1 + rnd() * 1.4); if (i) tunnel(halls[i - 1], h); });
    if (rnd() < 0.6) tunnel(halls[2], halls.at(-1)); // a second way round
    for (let y = 33; y < H; y++) for (const x of [21, 22, 23]) { set(m, x, y, K.ROAD); m.height[idx(m, x, y)] = 0; }
    for (const x of [21, 22, 23]) m.warps[key(x, H - 1)] = { to: 'world', x: def.at[0], y: def.at[1] + 1, dir: 'down' };
    const deep = halls.at(-1), taken = new Set(), put = (x, y, o) => { taken.add(key(x, y)); m.objs.push({ x, y, scale: 1, block: true, ...o }); };
    const lane = (x, y) => Math.abs(x - 22) < 2 && y > 32; // the way in stays clear
    /** Can everything still be walked to with these tiles shut? */
    const whole = shut => { let all = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y) && !shut.has(key(x, y))) all++; const seen = new Set([key(DOOR.x, DOOR.y)]), q = [[DOOR.x, DOOR.y]]; for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, y + b); if (!seen.has(k) && open(x + a, y + b) && !shut.has(k)) { seen.add(k); q.push([x + a, y + b]); } } return seen.size === all; };
    /** Place something solid, if every tile can still be walked to and everything keeps a free side to stand on. */
    const solid = (x, y, o) => { const k = key(x, y); if (!open(x, y) || taken.has(k) || lane(x, y) || !whole(new Set([...taken, k])) || ![...taken, k].every(t => { const [a, b] = t.split(',').map(Number); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, d]) => open(a + c, b + d) && !taken.has(key(a + c, b + d)) && key(a + c, b + d) !== k); })) return false; put(x, y, o); return true; };
    // a pool in one of the middle halls
    const wet = halls[2]; for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x / 2.3, y / 1.4) < 1) taken.add(key(wet.x + x, wet.y + y));
    if (whole(taken)) for (const k of taken) { const [x, y] = k.split(',').map(Number); set(m, x, y, K.WATER); } taken.clear();
    // the chest at the far end, and who watches it
    solid(deep.x, deep.y - 1, { key: 'f_chest', act: 'chest', uid: `vein:${id}:chest`, keep: true });
    if (def.guard && open(deep.x + 1, deep.y + 1)) { taken.add(key(deep.x + 1, deep.y + 1)); m.combat.push({ x: deep.x + 1, y: deep.y + 1, r: 1, c: Object.keys(CAVES).indexOf(id), area: id, region: def.region }); }
    // ore along the walls: more of it, and better, the deeper you go
    const bag = Object.entries(def.ore).flatMap(([k, n]) => Array(n).fill(k)), fine = bag.filter(k => ['gold', 'crystal', 'diamond'].includes(k)); let vein = 0;
    halls.forEach((h, i) => {
      const spots = []; for (let y = h.y - 5; y <= h.y + 5; y++) for (let x = h.x - 7; x <= h.x + 7; x++) if (open(x, y) && [[0, -1], [-1, 0], [1, 0]].some(([a, b]) => get(m, x + a, y + b) === K.CLIFF)) spots.push([x, y]);
      for (let n = i ? 3 + Math.min(2, i >> 1) : 3, tries = 0; n > 0 && spots.length && tries < 40; tries++) {
        const [x, y] = spots.splice(Math.floor(rnd() * spots.length), 1)[0]; if (m.objs.some(o => o.ore && Math.abs(o.x - x) + Math.abs(o.y - y) < 2)) continue;
        const ore = i > 2 && fine.length && rnd() < 0.5 ? pick(fine) : pick(bag);
        if (solid(x, y, { key: `ore_${ore}`, ore, act: 'ore', uid: `vein:${id}:${vein}`, regrow: true, keep: true, scale: 0.95 + rnd() * 0.3 })) { vein++; n--; }
      }
    });
    // miners' things: rails from the door, a cart, lamps, crates, and what caves grow by themselves
    for (let y = 34; y < H - 1; y++) m.objs.push({ x: 22, y, key: 'cv_rail', scale: 1, block: false, upright: true });
    solid(20, 34, { key: 'cv_cart' }) || solid(24, 34, { key: 'cv_cart' });
    halls.forEach((h, i) => { for (const [a, b] of [[-3, -2], [3, -2], [-3, 1], [3, 1]]) if (solid(h.x + a, h.y + b, { key: 'cv_lamp', light: '#ffb867' })) break; if (i % 2) solid(h.x + 2, h.y + 2, { key: 'cv_crates' }); });
    for (let i = 0; i < 70; i++) { const x = 2 + Math.floor(rnd() * (W - 4)), y = 2 + Math.floor(rnd() * (H - 4)), r = rnd(); if (!open(x, y) || taken.has(key(x, y)) || lane(x, y)) continue; if (r < 0.35) solid(x, y, { key: 'cv_spike', scale: 0.8 + rnd() * 0.5 }); else if (r < 0.55) solid(x, y, { key: 'o_rubble' }); else m.objs.push({ x, y, key: r < 0.8 ? 't_mushroom' : 'o_bone', scale: 0.8, block: false }); }
    return m;
  }

  /** Floor all round and nothing solid beside it: something put here can box nothing in. */
  function roomy(m, x, y, { K, get }) {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (![K.GROUND, K.ROAD].includes(get(m, x + a, y + b))) return false;
    return !m.objs.some(o => o.block && Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2);
  }

  /** Put the doors and the ore on the finished world map. Every spot was checked for room by tools/place_caves.js. */
  function open(m, { key }) {
    const clear = new Set();
    for (const [id, def] of Object.entries(CAVES)) if (def.at) {
      const [x, y] = def.at; m.warps[key(x, y)] = { to: `cave:${id}`, x: DOOR.x, y: DOOR.y, dir: 'up' }; m.caveDoors[id] = { x, y };
      m.objs.push({ x, y, key: 'cave_door', name: def.name, look: def.look, scale: 1, block: false, door: true, keep: true });
      for (const [a, b] of FOOT) { clear.add(key(x + a, y + b)); m.objs.push({ x: x + a, y: y + b, key: 'none', scale: 1, block: true, keep: true }); }
      clear.add(key(x, y)); for (let b = 1; b <= 2; b++) for (let a = -1; a <= 1; a++) clear.add(key(x + a, y + b)); // nothing loose in front of the way in
    }
    for (const [ore, spots] of Object.entries(OUTCROPS)) for (const [x, y] of spots) { clear.add(key(x, y)); m.objs.push({ x, y, key: `ore_${ore}`, ore, act: 'ore', uid: `vein:world:${x}:${y}`, regrow: true, keep: true, block: true, scale: 1.15 }); }
    m.objs = m.objs.filter(o => o.keep || o.uid || !clear.has(key(o.x, o.y))); // grass and flowers under a rock
  }
  const FOOT = [[-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1], [-1, -2], [0, -2], [1, -2]]; // tiles the mouth's rock stands on, from its door

  root.AVWorldCaves = { CAVES, OUTCROPS, OLD_ORE, TINT, FOOT, DOOR, build, open, roomy };
})(typeof window !== 'undefined' ? window : globalThis);
