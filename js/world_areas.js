/* Expansion areas: the rules for the new places that hang off a universe's portal maps. Pure (runs in Node).
 * Content is one data file per world (js/areas_demon_slayer.js, js/areas_one_piece.js) plus drawn ground (js/area_layouts.js).
 *  - scenes(world) turns areas into the scene records js/anime_journeys.js keeps, so fights, links and saves work as before
 *  - build(scene, W) makes the map; AVWorld.getMap calls finish(map) last, for the new door on a map that already existed
 *  - encounter(), winRound() and opens() run a fight: several foes, several rounds, and what it changes in the area
 *  - touch() and step() run the six kinds of secret
 *  - an exit with `boat` is a lane on the world's sea chart (js/sea_chart.js): its tile holds the boat, and nothing is walked off
 *  - exits() is the ready-made graph of all areas, so finding a route never has to build a map
 * Everything a player has done is in ws.gone (won, opened, taken) and ws.keys (rounds, secrets under way). No new save fields.
 * Godot: a WorldAreas autoload; an area is a scene with a TileMap, and a bar is a node that frees itself on `opened`. */
(function (root) {
  'use strict';
  const LIGHTS = { nk_lamp: '#ffb765', nk_stonelamp: '#ffcf8a', nk_saltlamp: '#ffb7a0', nk_kiln: '#ff8a4a', nk_wax: '#ffc877', nk_candle: '#ffc877' };
  const { worlds, hours, hp, xpShare } = root.AVAreaData, layouts = root.AVAreaLayouts;
  const id = key => key === 'shinobi' ? 'journey:shinobi' : `journey:anime:${key}`, uid = (key, thing) => `${id(key)}:${thing}`;
  /** Letters of a drawn map -> tile kinds (AVWorld.K). `=` is a road painted on open ground. */
  const LEGEND = { '#': 'CLIFF', T: 'FOREST', '~': 'WATER', '.': 'GROUND', ',': 'TALL', '=': 'GROUND', ':': 'PLAZA', b: 'BRIDGE', f: 'FLOOR', ' ': 'VOID' };
  const OPEN = new Set(['GROUND', 'TALL', 'PLAZA', 'BRIDGE', 'FLOOR']);
  /** How many tiles wide each of our own props is drawn (js/area_props.js); the pictures load later than this file. */
  const SPAN = () => root.AVAreaProps?.SPAN || {};
  const byUniverse = new Map(worlds.map(w => [w.universe, w])), byMap = new Map();
  for (const w of worlds) for (const [key, area] of Object.entries(w.areas)) byMap.set(id(key), { world: w, key, area, rows: layouts[key] });
  const speck = (x, y, n = 0) => { let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(n + 3, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  // ------------------------------------------------------------------ fights
  /** A foe, written as the name of one of the universe's own cards, as AVEngine.makeEnemy wants it. */
  function foe(world, name) {
    const card = root.AVMissions?.card(world.universe, name); if (!card) throw new Error(`${name} is no ${world.universe} card`);
    return { card, name };
  }
  /** The picture on the map: the card's own, or the plain one of its class, which is what battles fall back to as well. */
  const pictureOf = (world, card) => (world.plain || []).includes(card.n) ? `cls_${card.c}` : `cd_${card.n}`;
  const roundsOf = f => f.rounds || (f.foes ? [f.foes] : []);
  const KIND = { roam: 'Roaming', guard: 'Guard', pack: 'Pack', duel: 'Challenger', boss: 'Area boss', board: 'Bout post' };
  const missionOf = (world, f) => root.AVMissions?.board(world.universe)?.byId.get(f.mission);
  function fightRecord(world, f) {
    const m = f.mission && missionOf(world, f), lead = f.mission ? null : foe(world, roundsOf(f).at(-1)[0]);
    return { key: f.key, x: f.at[0], y: f.at[1], area: true, kind: f.kind, main: !!f.main, level: m ? m.level : f.lv, boss: f.kind === 'boss', opens: f.opens,
      ...(f.mission ? { mission: f.mission, title: m?.title || 'Bout Post', sprite: world.post || 'nk_post' } : { title: f.name, name: lead.name, card: lead.name, cls: lead.card.c, sprite: pictureOf(world, lead.card) }) };
  }

  // ------------------------------------------------------------------ scenes for js/anime_journeys.js
  function scenes(world, campaign) {
    return Object.entries(world.areas).map(([key, a]) => {
      const rows = layouts[key], first = a.exits[0];
      return [id(key), {
        key, name: a.name, campaign, areaMap: true, size: [rows[0].length, rows.length], spawn: first.land, retryHere: true,
        look: 'field', biome: a.look, outdoor: !a.room, labels: [], fights: a.fights.map(f => fightRecord(world, f)), links: [],
      }];
    });
  }

  // ------------------------------------------------------------------ building a map
  const TREES = { grove: ['map_outskirts_e', 'map_outskirts_a'], marsh: ['map_outskirts_a', 'map_outskirts_e'], frost: ['map_frost_a', 'map_frost_a'], moor: ['map_outskirts_e', 'map_outskirts_e'], heath: ['map_outskirts_e', 'map_outskirts_a'] };
  const FLOWERS = { meadow: ['t_tallgrass', 't_lily', 'map_outskirts_c'], grove: ['t_fern', 't_mushroom', 't_fern'], marsh: ['t_reed', 't_fern'], steppe: ['t_tallgrass', 't_tallgrass'], highlands: ['t_tallgrass', 'o_rubble'], heath: ['t_tallgrass'], frost: ['o_rubble'], moor: ['t_mushroom', 'o_rubble'], crypt: ['o_rubble'] };
  const person = (key, p) => ({ x: p.at[0], y: p.at[1], home: { x: p.at[0], y: p.at[1] }, id: uid(key, `who:${p.name}`), name: p.name, key: p.sprite, lines: p.lines, after: p.after && (Array.isArray(p.after[0]) ? p.after : [p.after]), role: p.role, wander: 0, areaTalk: true });
  function build(scene, W, record = byMap.get(id(scene.key))) {
    const { world, key, area: a, rows } = record, { K, makeMap, idx, key: at } = W, GEO = root.AVWorldGeography;
    const [w, h] = scene.size, m = makeMap(id(key), w, h, { kind: 'journey', name: a.name, biome: a.look, outdoor: !a.room });
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h, letter = (x, y) => inside(x, y) ? rows[y][x] : '#';
    Object.assign(m, { region: 0, areaKey: key, openSea: !!world.sea && a.hour !== 'hold', journeyTitle: world.name, spawn: { x: scene.spawn[0], y: scene.spawn[1] }, biomeAt: () => a.look, areaAt: () => a.name, hour: a.hour,
      areaLabels: a.exits.filter(e => !e.boat).map(e => ({ x: e.land[0], y: e.land[1], name: e.name })), mapSites: [], routes: [], fieldEncounters: {}, secretTiles: {},
      journeyLegend: world.legend || ['👑 You', '◉ Travel', '◆ Battle', '✚ Recovery'], sceneIntro: a.note,
      music: a.music || { frost: 'frost', crypt: 'grave', moor: 'grave', highlands: 'highlands' }[a.look] || (a.hour === 'deep' ? 'grave' : 'forest') });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { m.tiles[idx(m, x, y)] = K[LEGEND[rows[y][x]]]; m.variant[idx(m, x, y)] = (speck(x, y) * 4) | 0; }
    const open = (x, y) => inside(x, y) && OPEN.has(LEGEND[rows[y][x]]);
    if (a.room) {
      // the empty tiles round the floor become walls: nobody could walk on either
      const floor = (x, y) => inside(x, y) && rows[y][x] !== ' ';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!floor(x, y) && [-1, 0, 1].some(j => [-1, 0, 1].some(i => floor(x + i, y + j)))) m.tiles[idx(m, x, y)] = K.WALL;
      m.roomStyle = 'journey'; m.floorStyle = a.room;
      m.groundArtSet = 'campaigns'; m.groundArt = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) m.groundArt[i] = m.tiles[i] === K.FLOOR ? 17 + i % 2 : m.tiles[i] === K.WATER ? 21 : m.tiles[i] === K.BRIDGE ? 23 : 0;
    } else {
      // The same fields the open world has, so both views paint this ground with the open world's brushes.
      m.tileLook = new Uint8Array(w * h).fill(GEO.LOOKS.indexOf(a.ground || a.look)); m.tileRoad = new Uint8Array(w * h); m.elevation = new Float32Array(w * h).fill(0.5);
      m.lookAt = (x, y) => GEO.LOOKS[m.tileLook[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]];
      m.geo = { courses: [], highRoads: [] }; m.landmarks = [];
      const far = (x, y, test, most) => { for (let r = 1; r <= most; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && inside(x + i, y + j) && test(x + i, y + j)) return r; return most; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = idx(m, x, y), c = letter(x, y);
        if (c === '=') m.tileRoad[i] = 2;
        else if (c === '#') { // hills rise away from the path, and slowest to the south of it, where they would hide whoever walks there
          let south = 0; while (south < 4 && letter(x, y - 1 - south) === '#') south++;
          m.height[i] = Math.min(4, 1 + Math.floor(south * 0.75), 1 + Math.floor((far(x, y, (p, q) => rows[q][p] !== '#', 4) + speck(x, y, 5)) * 0.8));
        }
        else if (c === '~') m.elevation[i] = 0.42 - 0.06 * far(x, y, open, 4);
      }
    }

    const lights = { ...LIGHTS, ...world.lights }, used = new Set(), prop = (x, y, sprite, config = {}) => { used.add(at(x, y)); m.objs.push({ x, y, key: sprite, scale: 1.25, block: true, ...config, ...(SPAN()[sprite] && { scale: SPAN()[sprite] }) }); };
    const site = (x, y, name, icon, kind) => m.mapSites.push({ x, y, name, icon, kind });
    for (const [x, y, bw, d, name, theme, wallH] of a.houses || []) {
      m.buildings.push({ x, y, w: bw, d, name, theme, wallH, type: 'owhouse', noDoor: true, door: { x: x + Math.floor(bw / 2), y: y + d - 1 } });
      for (let j = y; j < y + d; j++) for (let i = x; i < x + bw; i++) used.add(at(i, j));
    }
    for (const p of a.people || []) {
      used.add(at(...p.at));
      m.npcs.push(person(key, p));
    }
    const lit = s => lights[s] && { light: lights[s] };
    for (const [sprite, x, y, scale] of a.props || []) prop(x, y, sprite, { ...(scale && { scale }), ...lit(sprite), ...(TREE.has(sprite) && { tree: true, scale: 1.75 }) });
    if (a.operation) {
      const [x,y] = a.operation.zone, drop = a.operation.drop;
      if (drop) {
        prop(drop.x,drop.y,'nk_sheetred',{name:'Hidden orders',act:'field_orders',light:'#ff9159'});
        site(drop.x,drop.y,'Hidden orders','nk_sheetred','tower');
      }
      for(let i=-2;i<=2;i++) prop(x+i,y,'leaf_banner',{block:false,scale:0.85,light:'#ff5938',name:'Patrol · cross outside the flags'});
      site(x,y,'Patrol · flank or signal','lm_tower','tower');
    }
    if (key === 'fivegate') {
      prop(18,18,'leaf_stall',{act:'field_arms',name:'Tool stall',scale:1.6});
      prop(21,18,'nk_post',{act:'scenario_missions',universe:'Naruto',name:'Mission Board'});
      prop(24,18,'npc_captain',{act:'operations',name:'Shinobi Operations'});
      site(18,18,'Tool stall','leaf_stall','shop');
      site(21,18,'Mission Board','nk_post','tower');
      site(24,18,'Shinobi Operations','npc_captain','tower');
    }
    if (a.rest) { prop(...a.rest, 'lm_campfire', { name: 'Warm Embers', act: 'field_rest', light: '#ffb873', scale: 1.3 }); site(...a.rest, 'Warm Embers', 'lm_campfire', 'inn'); }
    for (const e of a.exits.filter(e => e.boat)) { // one boat to a mooring, whatever lanes leave from it
      if (!used.has(at(...e.at[0]))) { prop(...e.at[0], world.doors[0].sprite, { name: world.sea.boat.replace(/^t/, 'T'), act: 'sea_chart' }); site(...e.at[0], 'Mooring', 't_boat', 'tower'); m.routes.push({ x: e.at[0][0], y: e.at[0][1], name: 'The sea chart' }); }
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) used.add(at(e.land[0] + i, e.land[1] + j));
    }
    for (const e of a.exits.filter(e => !e.boat)) {
      const back = landing(world, e.to, key);
      for (const [x, y] of e.at) { m.warps[at(x, y)] = { to: id(e.to), x: back.x, y: back.y, dir: back.dir }; used.add(at(x, y)); }
      site(...e.at[0], e.name, 'lm_tower', 'tower'); m.routes.push({ x: e.at[0][0], y: e.at[0][1], name: e.name });
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) used.add(at(e.land[0] + i, e.land[1] + j));
    }
    for (const [x, y, tx, ty, name] of a.jumps || []) {
      prop(x, y, world.jump || 'nk_drop', { name, block: false }); m.warps[at(x, y)] = { to: id(key), x: tx, y: ty, dir: 'down' }; site(x, y, name, 'lm_tower', 'tower'); used.add(at(tx, ty));
    }
    for (const b of a.bars || []) for (const [x, y] of b.at) prop(x, y, b.sprite, { name: b.name, act: 'area_bar', bar: b.key, uid: uid(key, `bar:${b.key}`), scale: 1.4 });
    for (const f of scene.fights) prop(f.x, f.y, f.sprite, { name: f.title, uid: uid(key, f.key), act: 'anime_journey_battle', fight: f.key, scale: f.mission ? 1.5 : (f.boss ? 2.1 : f.kind === 'duel' ? 1.7 : 1.45), ...(f.mission && { light: '#ffe9b0' }) });
    for (const [n, [item, x, y]] of [...(a.items || []), ...(a.stash || [])].entries()) prop(x, y, root.AVWorld?.ITEMS?.[item] ? 'o_chest' : 'o_sack', { name: 'Something left behind', act: 'area_item', item, uid: uid(key, `item:${n}`), scale: 1 });
    // what a beaten foe leaves lies where it stood, and is there from the win until it is picked up
    for (const f of a.fights) if (f.leaves) prop(f.at[0], f.at[1], 'o_sack', { name: `Left behind: ${f.name}`, act: 'area_item', item: f.leaves, uid: uid(key, `left:${f.key}`), scale: 1 });
    const s = a.secret;
    s?.parts.forEach(([name, x, y], n) => {
      const sprite = s.sprites?.[n] || s.sprite;
      prop(x, y, sprite, { name, act: 'area_secret', part: n, secretOf: key, ...(n === 0 && (s.kind === 'carry' || s.kind === 'run') && { uid: uid(key, 'lifted') }), block: !s.flat, scale: s.flat ? 1.1 : 1.35, ...lit(sprite) });
      if (s.kind === 'loop') m.secretTiles[at(x, y)] = n;
    });

    // Trees on the drawn woods, a few flowers and stones on open ground. Only on tiles nothing else uses.
    if (!a.room) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = letter(x, y), r = speck(x, y, 1); if (used.has(at(x, y))) continue;
      const trees = world.trees?.[a.look] || TREES[a.look] || ['map_outskirts_a', 'map_outskirts_e'];
      if (c === 'T') { if (r < 0.62) m.objs.push({ x, y, key: trees[speck(x, y, 2) < 0.66 ? 0 : 1], scale: 1.5 + speck(x, y, 3) * 0.6, block: true, tree: true, sway: a.look !== 'frost' }); else if (r < 0.8) m.objs.push({ x, y, key: a.look === 'frost' ? 'o_boulder' : 'map_outskirts_b', scale: 1, block: true, tree: true }); }
      else if (c === '#' && r < 0.14) { // underground only stones lie on the rock, outside shrubs and trees grow on it too
        const stone = r < 0.05, pit = a.hour === 'pit'; if (pit && r > 0.09) continue;
        m.objs.push({ x, y, key: stone ? 'o_boulder' : pit ? 'o_rubble' : r < 0.11 ? 'map_outskirts_b' : trees[0], scale: stone ? 1.4 + speck(x, y, 3) * 0.5 : pit ? 0.9 : r < 0.11 ? 1.1 : 1.3, block: true, onCliff: true, tree: !stone && !pit });
      }
      else if ((c === '.' || c === ',') && r < 0.055) { const f = world.flowers?.[a.look] || FLOWERS[a.look] || FLOWERS.highlands; m.objs.push({ x, y, key: f[(speck(x, y, 2) * f.length) | 0], scale: 0.9, block: false }); }
    }
    // snow and salt throw lamplight back, so every light burns lower there
    const pale = { frost: 0.42, crypt: 0.5 }[a.look];
    if (pale) for (const o of m.objs) if (o.light) o.light = '#' + [1, 3, 5].map(i => Math.round(parseInt(o.light.slice(i, i + 2), 16) * pale).toString(16).padStart(2, '0')).join('');
    return m;
  }
  const TREE = new Set(['map_frost_a', 'map_outskirts_a', 'map_outskirts_e']); // the round and pointed trees both views have a model for
  /** Where you stand after walking from `from` into area `to`. Maps that were already there give their spawn. */
  function landing(world, to, from) {
    const area = world.areas[to], e = area?.exits.find(x => x.to === from), door = !area && (world.doors.find(d => d.on === to && d.to === from) || world.doors.find(d => d.on === to));
    if (!e && area) { const [x, y] = area.exits[0].land; return { x, y, dir: area.exits[0].face }; } // by boat, from further off than the next island
    if (e) return { x: e.land[0], y: e.land[1], dir: e.face };
    return { x: door.land[0], y: door.land[1], dir: door.face };
  }
  /** The new doors on maps that were already there. Runs last, so nothing on those maps can move for it. */
  function finish(m) {
    for (const w of worlds) for (const d of w.doors) {
      if (id(d.on) !== m.id || m.objs.some(o => o.areaDoor)) continue;
      const back = landing(w, d.to, d.on);
      m.objs.push({ x: d.at[0], y: d.at[1], key: d.sprite, name: d.name, act: d.boat ? 'sea_chart' : 'anime_journey', guard: null, target: { to: id(d.to), x: back.x, y: back.y, dir: back.dir }, ...(d.light !== null && { light: d.light || '#ffb765' }), scale: 1.5, block: true, areaDoor: true });
      (m.mapSites ??= []).push({ x: d.at[0], y: d.at[1], name: d.name, icon: 'lm_tower', kind: 'tower' });
    }
    for (const w of worlds) for (const g of w.greeters || []) if (id(g.on) === m.id && !m.npcs.some(n => n.name === g.name)) m.npcs.push({ ...person(g.on, g), areaDoor: true });
    root.AVGatewatch?.attach(m);
    return m;
  }

  // ------------------------------------------------------------------ progress
  const gone = state => state.ws?.gone || {}, keys = state => state.ws?.keys || {};
  /** The one answer to "has this fight been won?". A bout post is won wherever its scenario was won, here or on the board. */
  function cleared(state, mapId, key) {
    if (gone(state)[`${mapId}:${key}`]) return true;
    const f = byMap.get(mapId)?.area.fights.find(x => x.key === key);
    return !!(f?.mission && root.AVMissions.isDone(keys(state), f.mission));
  }
  const areaCleared = (state, key, fight) => cleared(state, id(key), fight);
  /** Every counted fight of a world: [[area, fight]]. The maps that were there before are counted by `before`. */
  const fightsOf = world => Object.entries(world.areas).flatMap(([key, a]) => a.fights.map(f => [key, f.key]));
  const wins = (state, world) => fightsOf(world).filter(([a, k]) => areaCleared(state, a, k)).length;
  /** Is a bar open? By the fight that opens it, by the secret that opens it, or by enough wins on the road. */
  function barOpen(state, key, barKey) {
    const { world, area } = byMap.get(id(key)), bar = area.bars.find(b => b.key === barKey);
    if (bar.need) return wins(state, world) >= bar.need.count;
    if (bar.by) return areaCleared(state, ...bar.by);
    const f = area.fights.find(x => x.opens === barKey);
    return f ? areaCleared(state, key, f.key) : area.secret?.opens === barKey && solved(state, key);
  }
  /** Things on an area map that are no longer there: beaten foes, opened bars, taken items. Null for anything else. */
  function isGone(state, thing) {
    const hit = /^(journey:anime:[^:]+):(.+)$/.exec(thing); if (!hit || !byMap.has(hit[1])) return null;
    const [, mapId, rest] = hit, key = byMap.get(mapId).key;
    if (byMap.get(mapId).area.operation?.target === rest && root.AVOperations.active(state,key)) return false;
    if (rest.startsWith('left:')) return !cleared(state, mapId, rest.slice(5)) || !!gone(state)[thing];
    if (rest === 'lifted') return solved(state, key) || !!carrying(state, mapId);
    return rest.startsWith('bar:') ? barOpen(state, key, rest.slice(4)) : cleared(state, mapId, rest);
  }
  /** What somebody says once something has happened here: the last of their `after` lines that is true, or null. */
  const wordsOf = (state, npc) => npc.after?.filter(([area, thing]) => thing === 'secret' ? solved(state, area) : areaCleared(state, area, thing)).at(-1)?.[2] || null;
  function barLine(state, key, barKey) {
    const { world, area } = byMap.get(id(key)), bar = area.bars.find(b => b.key === barKey);
    return bar.need ? [bar.line, bar.need.hint.replace('{left}', bar.need.count - wins(state, world))] : [bar.line];
  }
  const dawn = (state, world) => areaCleared(state, world.finale.area, world.finale.key);
  /** What changes when a world's last boss is down: { line, hour, areas }. Without `areas` it is everywhere that is not indoors. */
  const endingOf = world => world.ending || { line: `🌅 It is morning on ${world.name}.`, hour: 'dawn' };
  const hourNow = (state, world, key, own) => { const end = endingOf(world); return own !== 'inside' && (!end.areas || end.areas.includes(key)) && dawn(state, world) ? end.hour : own; };
  /** What stands open on a world's road, as lines to tell. The result screen shows the ones a win has added. */
  const standing = (state, world) => [...Object.entries(world.areas).flatMap(([key, a]) => (a.bars || []).filter(b => !b.by && barOpen(state, key, b.key)).map(b => `🔓 Open now: ${b.name}, ${a.name}.`)), ...(dawn(state, world) ? [endingOf(world).line] : [])];
  /** The light of a map for this save: its own hour, or morning once the world's last boss is down. Null off the areas. */
  function hourOf(state, mapId) {
    const hit = byMap.get(mapId); if (!hit) return null;
    return hours[hourNow(state, hit.world, hit.key, hit.area.hour)];
  }

  // ------------------------------------------------------------------ battles
  // Boost XP only for wins below the listed level. Never count boss scaling as a gap.
  const xpRate = (listed, top, won) => won && listed - top >= root.AVData.ZONE_SCALE.areaCatchUpGap ? root.AVData.ZONE_SCALE.areaCatchUpRate : xpShare;
  const roundKey = (mapId, key) => `area-rounds:${mapId}:${key}`;
  const roundsWon = (state, mapId, key) => keys(state)[roundKey(mapId, key)] || 0;
  /** One round of a fight as plain values. Tactics belong to the last round's lead. `mechanics` are the ones at work this round and
   *  `later` the ones still to come, so the whole fight is told before its first round. */
  function encounter(state, mapId, key) {
    const { world, area } = byMap.get(mapId), f = area.fights.find(x => x.key === key), rounds = roundsOf(f);
    const n = Math.min(roundsWon(state, mapId, key), rounds.length - 1), last = n === rounds.length - 1, health = hp[f.kind];
    const foes = rounds[n].map((text, i) => {
      const table = last || f.kind !== 'boss' ? health : hp.pack, lone = i === 0 ? table[Math.min(rounds[n].length, table.length) - 1] : (table.length > 2 ? table[Math.min(rounds[n].length, table.length) - 1] : 0.5);
      return { ...foe(world, text), hpMult: lone * ([].concat(f.hp || 1)[n] ?? [].concat(f.hp || 1)[0]), mechanics: last && i === 0 ? f.mechanics || [] : [] };
    });
    const op = area.operation?.target === key && root.AVOperations.status(state, byMap.get(mapId).key);
    const ambush = op && op.alert === 2 && !n && foes.length < 3 && f.format !== 'duel';
    if (ambush) foes.push({ ...foe(world,op.ambush), hpMult: root.AVData.SHINOBI.backupHP, mechanics: [] });
    return { fight: f, step: { format: f.format, areaAtk: Array.isArray(f.atk) ? f.atk[n] : f.atk }, number: n, total: rounds.length, last, foes, level: f.lv, boss: f.kind === 'boss', mechanics: last ? f.mechanics || [] : [], later: last ? [] : f.mechanics || [], intro: n ? f.between[n - 1] : (ambush ? 'Alarm! Reinforcements arrive. ' : '') + f.intro, title: `${f.name}${rounds.length > 1 ? ` · Round ${n + 1} of ${rounds.length}` : ''}` };
  }
  /** Where a fight is drawn, for both battle views: the area's battle place (or the fight's own) in the light it stands in now.
   *  Plain data: { id, hour, light, ...one of `stages` in the world's file }. Null off the areas. */
  function battlePlace(state, mapId, key) {
    const hit = byMap.get(mapId); if (!hit) return null;
    const { world, area } = hit, name = area.fights.find(f => f.key === key)?.stage || area.stage, stage = world.stages[name];
    const hour = stage.hour || hourNow(state, world, hit.key, area.hour);
    return { id: name, hour, light: hours[hour], look: area.look, ...stage };
  }
  /** Record a won round. True when the fight is over. */
  function winRound(state, mapId, key) {
    const e = encounter(state, mapId, key);
    if (e.last) { delete state.ws.keys[roundKey(mapId, key)]; state.ws.gone[`${mapId}:${key}`] = true; return true; }
    state.ws.keys[roundKey(mapId, key)] = e.number + 1;
    return false;
  }

  // ------------------------------------------------------------------ secrets
  /* Six kinds. Parts are touched (or, for a loop, walked over) and the answer is always `reward` once and maybe a bar.
   *   order  touch every part in order            find   one part is the right one (`right`)
   *   count  look at things, then tell the last   carry  take the first part to the last one
   *   loop   walk the parts in order              run    like carry, but only so many `steps` */
  const secretKey = key => `area-secret:${key}`;
  const solved = (state, key) => !!gone(state)[uid(key, 'secret')];
  const finishSecret = (state, key, s) => { delete state.ws.keys[secretKey(key)]; state.ws.gone[uid(key, 'secret')] = true; return { lines: [s.done], solved: true, reward: s.reward, opens: s.opens || null }; };
  function touch(state, key, part, choice = null) {
    const s = byMap.get(id(key)).area.secret, store = state.ws.keys, k = secretKey(key), last = s.parts.length - 1;
    if (solved(state, key)) return { lines: ['Nothing more here. It did what it was for.'] };
    if (s.kind === 'order' || s.kind === 'loop') {
      const at = store[k] || 0;
      if (part === at) { if (at === last) return finishSecret(state, key, s); store[k] = at + 1; return { lines: [s.step], tick: at + 1, of: last + 1 }; }
      if (s.kind === 'loop' && part === at - 1) return { lines: [] }; // still standing on the last one
      if (part === 0) { store[k] = 1; return { lines: [s.step], tick: 1, of: last + 1 }; }
      const lost = at > 0; delete store[k]; return { lines: lost ? [s.wrong] : s.kind === 'loop' ? [] : [s.wrong], lost };
    }
    if (s.kind === 'find') return part === s.right ? finishSecret(state, key, s) : { lines: [s.step] };
    if (s.kind === 'count') {
      if (part < last) return { lines: [s.step] };
      if (choice == null) return { lines: [s.ask], choices: s.choices };
      return choice === s.answer ? finishSecret(state, key, s) : { lines: [s.wrong] };
    }
    if (part === 0) { store[k] = s.kind === 'run' ? s.steps : 1; return { lines: [s.step], carrying: true }; }
    return store[k] ? finishSecret(state, key, s) : { lines: [s.wrong] };
  }
  /** One tile walked on an area map. Returns what to say, or null. Steps count, not seconds, so nobody is rushed on a phone. */
  function step(state, mapId, tiles, x, y) {
    const hit = byMap.get(mapId), s = hit?.area.secret; if (!s || solved(state, hit.key)) return null;
    if (s.kind === 'loop') { const part = tiles?.[`${x},${y}`]; if (part == null) return null; const r = touch(state, hit.key, part); return r.lines.length ? r : null; }
    const k = secretKey(hit.key);
    if (s.kind !== 'run' || !state.ws.keys[k]) return null;
    if (--state.ws.keys[k] > 0) return { left: state.ws.keys[k] };
    delete state.ws.keys[k]; return { lines: [s.out], lost: true };
  }
  /** What the player is carrying for a secret on this map: { name, left } or null. */
  function carrying(state, mapId) {
    const hit = byMap.get(mapId), s = hit?.area.secret, left = s && keys(state)[secretKey(hit.key)];
    return left && (s.kind === 'run' || s.kind === 'carry') ? { name: s.parts[0][0], left: s.kind === 'run' ? left : null } : null;
  }

  // ------------------------------------------------------------------ the graph of areas
  /** Exits of an area as js/world_quests.js reads them, from data alone. `o` carries the lock in the form routeStatus takes. */
  const graph = new Map();
  function exits(mapId) {
    const hit = byMap.get(mapId); if (!hit) return null;
    if (!graph.has(mapId)) graph.set(mapId, hit.area.exits.map(e => {
      const bar = e.bar && hit.area.bars.find(b => b.key === e.bar), back = landing(hit.world, e.to, hit.key), opener = bar && !bar.by && hit.area.fights.find(f => f.opens === bar.key);
      const o = !bar ? {} : bar.need ? { guardSet: { of: fightsOf(hit.world).map(([a, k]) => ({ mapId: id(a), key: k })), count: bar.need.count, hint: bar.need.hint } } : { guard: bar.by ? { mapId: id(bar.by[0]), key: bar.by[1] } : { mapId, key: opener.key } };
      // A return shortcut unlocked at its own destination cannot explain how to reach it.
      if (bar?.by?.[0] === e.to) o.returnShortcut = true;
      return { x: e.at[0][0], y: e.at[0][1], label: e.name, to: { to: id(e.to), x: back.x, y: back.y }, o };
    }));
    return graph.get(mapId);
  }
  const neighbours = mapId => { const hit = byMap.get(mapId); return hit ? hit.area.exits.map(e => id(e.to)) : worlds.flatMap(w => w.doors.filter(d => id(d.on) === mapId).map(d => id(d.to))); };

  /** The next stop on a world's long road, for the goal chip: { area, fight } or null when it is all walked. */
  function nextOnRoad(state, world) {
    const next = world.road.find(([a, k]) => !areaCleared(state, a, k)); if (!next) return null;
    const area = world.areas[next[0]];
    return { mapId: id(next[0]), key: next[1], area: area.name, fight: area.fights.find(f => f.key === next[1]) };
  }

  // ------------------------------------------------------------------ the area list, and honest counting
  const seenKey = mapId => `area-seen:${mapId}`;
  const visit = (state, mapId) => { if (byMap.has(mapId)) state.ws.keys[seenKey(mapId)] = 1; };
  const visited = (state, mapId) => !!keys(state)[seenKey(mapId)] || Object.keys(gone(state)).some(k => k.startsWith(`${mapId}:`));
  /** One card per area: { mapId, name, role, at, state: 'here' | 'seen' | 'near' | 'far', won, fights, bosses, secret }. `old` are
   *  the world's maps from before: [{ mapId, key, name, fights, exits }]. */
  function list(state, world, here, old = []) {
    const known = mapId => mapId === here || visited(state, mapId) || !byMap.has(mapId);
    return [...old.map(o => ({ ...o, area: null })), ...Object.entries(world.areas).map(([key, area]) => ({ mapId: id(key), key, name: area.name, area, fights: area.fights }))].map(({ mapId, key, name, area, fights, exits = [] }) => {
      const lost = world.sea?.hidden?.area === key && !(state.ws.gone || {})[`sea:${world.start}:found`], near = !lost && neighbours(mapId).some(known), won = fights.filter(f => cleared(state, mapId, f.key)), bosses = fights.filter(f => f.boss || f.kind === 'boss');
      return { mapId, key, name, role: area?.role || 'first', at: world.chart[key], state: mapId === here ? 'here' : known(mapId) ? 'seen' : near ? 'near' : 'far', won: won.length, fights: fights.length,
        bosses: bosses.map(f => ({ name: f.name || f.title, won: cleared(state, mapId, f.key) })), posts: fights.filter(f => f.mission).map(f => ({ name: root.AVMissions?.board(world.universe).byId.get(f.mission)?.title || f.title, won: cleared(state, mapId, f.key) })), next: fights.find(f => !cleared(state, mapId, f.key) && ![].concat(f.requires || []).some(k => !cleared(state, mapId, k)))?.key || null, secret: area ? solved(state, key) : null, exits: area ? area.exits.map(e => e.to) : [...exits, ...world.doors.filter(d => d.on === key).map(d => d.to)] };
    });
  }
  /** Fights by the counting rule: one placed encounter that is won once, however many foes or rounds it has. */
  function count(world, old = []) {
    const fights = fightsOf(world).length + old.reduce((n, o) => n + o.fights.filter(f => !f.repeat && !f.rematch).length, 0);
    const placed = new Set(Object.values(world.areas).flatMap(a => a.fights.map(f => f.mission)).filter(Boolean));
    const board = root.AVMissions?.board(world.universe), all = board ? [...board.byId.keys()] : [];
    return { areas: Object.keys(world.areas).length + old.length, fights, posts: placed.size, boardOnly: all.filter(m => !placed.has(m)).length };
  }
  /** Where a Mission Board scenario also stands in the world: { mapId, key, area, x, y } or null. */
  const placeOf = missionId => { for (const [mapId, { area }] of byMap) { const f = area.fights.find(x => x.mission === missionId); if (f) return { mapId, key: f.key, area: area.name, x: f.at[0], y: f.at[1] }; } return null; };

  root.AVWorldAreas = {
    worlds, byUniverse, byMap, xpShare, xpRate, LEGEND, KIND, id, uid, scenes, build, finish, landing, cleared, wordsOf, isGone, barOpen, barLine, wins, dawn, standing, hourOf, battlePlace, encounter, roundsWon, winRound, roundsOf,
    solved, touch, step, carrying, exits, neighbours, nextOnRoad, visit, visited, list, count, fightsOf, placeOf,
  };
})(typeof window !== 'undefined' ? window : globalThis);
