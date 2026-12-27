/* The Abyss — roguelike run rules.
 * Pure logic: no DOM, canvas, audio or localStorage. Runs in the browser and in Node.
 * Randomness uses its own mulberry32 stream (same function as the battle engine) so a seed
 * rebuilds the same descent. Battle rolls still go through AVEngine.
 * Godot: AbyssRun.gd reading ABYSS from data, with the same seed and room list.
 */
(function (root) {
  'use strict';
  const D = root.AVData, E = root.AVEngine, V = () => root.AVVS;
  const A = () => D.ABYSS;

  const mulberry32 = s => { s >>>= 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function rngFrom(seed) {
    const random = mulberry32(seed);
    return {
      random,
      get seed() { return seed >>> 0; },
      set seed(n) { seed = n >>> 0; },
      randInt(a, b) { return a + Math.floor(random() * (b - a + 1)); },
      chance(p) { return random() < p; },
      pick(arr) { return arr[Math.floor(random() * arr.length)]; },
    };
  }
  /** Mix the run seed with a room index so each room's map is stable without storing the tiles. */
  const roomSeed = (seed, depth, salt) => (Math.imul(seed ^ (depth + 1) * 0x9E3779B9, 0x85EBCA6B) ^ (salt || 0)) >>> 0;

  const hidden = u => (D.HIDDEN_UNIVERSES || []).includes(u);
  const playable = c => c && D.cardAvailable(c, null) && c.d !== 'BOSS' && c.d !== 'SKIN' && !hidden(c.u);
  const bosses = () => V().cards.filter(c => c.d === 'BOSS' && !hidden(c.u) && E.findCard(c.n));
  const fighters = () => V().cards.filter(playable);
  const gearPool = kind => {
    const src = kind === 'title' ? V().titles : kind === 'arm' ? V().arms : V().pets;
    return src.filter(x => x.av && x.n && !(kind === 'arm' && (D.HIDDEN_ARMS || []).includes(x.n)));
  };

  function pickGear(rng, kind) {
    const pool = gearPool(kind);
    return pool.length ? rng.pick(pool).n : null;
  }

  function makeFighter(card, level, gear) {
    const ch = E.charFromCard(card, { level, gear: gear || { title: null, arm: null, pet: null } });
    ch.classTier = D.tierForLevel(ch.level);
    ch.hp = null;
    return ch;
  }

  function rollBuild(seed, salt, takenCards) {
    const rng = rngFrom(roomSeed(seed, 0, salt || 1));
    E.seed(roomSeed(seed, 0, (salt || 1) + 99));
    let pool = fighters();
    if (takenCards && takenCards.size) {
      const fresh = pool.filter(c => !takenCards.has(c.n));
      if (fresh.length) pool = fresh;
    }
    const card = rng.pick(pool);
    const hero = makeFighter(card, A().startLevel, {
      title: pickGear(rng, 'title'),
      arm: pickGear(rng, 'arm'),
      pet: pickGear(rng, 'pet'),
    });
    hero.isHero = true;
    return hero;
  }

  /** Roll N distinct starter builds from one seed for the pre-descent draft. */
  function rollChoices(seed, count) {
    const n = Math.max(1, count || A().choices || 3);
    const seen = new Set(), out = [];
    for (let i = 0; i < n; i++) {
      const h = rollBuild(seed, 1 + i * 37, seen);
      seen.add(h.card);
      out.push(h);
    }
    return out;
  }

  function weighted(rng, rows) {
    const total = rows.reduce((n, [, w]) => n + w, 0);
    let roll = rng.random() * total;
    for (const [kind, w] of rows) { roll -= w; if (roll <= 0) return kind; }
    return rows[rows.length - 1][0];
  }

  function planRooms(seed) {
    const rng = rngFrom(roomSeed(seed, 0, 7));
    const n = A().rooms, kinds = Array(n).fill(null);
    // Floor 1, each stratum end (Floors 4 & 8), and Floor 12 Boss are guaranteed combat stops.
    kinds[0] = 'fight';
    kinds[n - 1] = 'boss';
    const endFights = new Set([0, n - 1]);
    for (const z of (A().zones || [])) {
      if (z.to > 0 && z.to < n - 1) {
        kinds[z.to] = rng.chance(z.to >= 7 ? 0.6 : 0.4) ? 'elite' : 'fight';
        endFights.add(z.to);
      }
    }
    const flex = [];
    for (let i = 1; i < n - 1; i++) {
      if (endFights.has(i)) continue;
      kinds[i] = weighted(rng, A().weights);
      flex.push(i);
    }
    const need = ['rest', 'shop', 'recruit', 'loot'];
    for (const kind of need) {
      if (kinds.includes(kind)) continue;
      const openSlots = flex.filter(i => !need.includes(kinds[i]) || kinds.filter(k => k === kinds[i]).length > 1);
      const slot = rng.pick(openSlots.length ? openSlots : flex);
      kinds[slot] = kind;
    }
    return kinds;
  }

  /** Plan stepping-stone trail nodes between every pair of numbered milestones (depth 0..n-2). */
  function planTrail(seed) {
    const n = A().rooms, perLeg = Math.max(1, A().trailNodes || 2);
    const predShare = A().trailPredetermined != null ? A().trailPredetermined : 0.35;
    const legs = [];
    for (let d = 0; d < n - 1; d++) {
      const leg = [];
      for (let s = 0; s < perLeg; s++) {
        const rng = rngFrom(roomSeed(seed, d, 701 + s * 37));
        const predetermined = rng.chance(predShare);
        const kind = weighted(rng, A().trailWeights || A().weights);
        leg.push({ predetermined, kind, revealed: predetermined, resolved: false });
      }
      legs.push(leg);
    }
    // Guarantee at least one trail ambush fight and one of each new specialty stop across the trail.
    const flat = legs.flat();
    const ensure = ['fight', 'minigame', 'summon', 'find'];
    const rng = rngFrom(roomSeed(seed, 0, 991));
    for (const want of ensure) {
      if (flat.some(node => node.kind === want)) continue;
      const pick = flat[rng.randInt(0, flat.length - 1)];
      if (pick) pick.kind = want;
    }
    return legs;
  }

  const stopSeed = (run, salt) => roomSeed(run.seed, run.depth, salt + (run.step >= 0 ? (run.step + 1) * 1009 : 0));
  const currentNode = run => (run && run.step >= 0 && run.trail?.[run.depth]?.[run.step]) || null;
  const currentKind = run => { const n = currentNode(run); return n ? n.kind : run.rooms[run.depth]; };
  const isCurrentResolved = run => { const n = currentNode(run); return n ? !!n.resolved : !!run.room.resolved; };
  function resolveCurrent(run) {
    const n = currentNode(run);
    if (n) { n.revealed = true; n.resolved = true; }
    else { run.room.resolved = true; run.room.used = true; }
  }
  function clearTransient(run) {
    run.shop = null; run.recruit = null; run.offers = null;
    run.summon = null; run.find = null; run.minigame = null; run.shrine = null;
  }

  const WALL = 1, FLOOR = 0, ROCK = 2;
  function idx(map, x, y) { return y * map.w + x; }
  function tile(map, x, y) { return x < 0 || y < 0 || x >= map.w || y >= map.h ? WALL : map.tiles[idx(map, x, y)]; }
  function open(map, x, y) { const t = tile(map, x, y); return t === FLOOR; }

  function carve(map, layout, rng) {
    const { w, h } = map;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      map.tiles[idx(map, x, y)] = edge ? WALL : FLOOR;
    }
    const put = (x, y, t) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1) map.tiles[idx(map, x, y)] = t; };
    if (layout === 'pillars') {
      for (const [x, y] of [[3, 3], [7, 3], [3, 9], [7, 9], [5, 6]]) put(x, y, ROCK);
    } else if (layout === 'alcoves') {
      for (let y = 3; y <= 9; y++) { put(3, y, ROCK); put(7, y, ROCK); }
      put(3, 6, FLOOR); put(7, 6, FLOOR);
    } else if (layout === 'split') {
      for (let x = 2; x <= 8; x++) put(x, 6, ROCK);
      put(5, 6, FLOOR);
    } else if (layout === 'rubble') {
      for (let i = 0; i < 8; i++) put(rng.randInt(2, w - 3), rng.randInt(2, h - 3), ROCK);
    }
  }

  function reachable(map, sx, sy) {
    const seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen.has(k) || !open(map, nx, ny)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return seen;
  }

  function placeOpen(map, rng, taken) {
    for (let n = 0; n < 80; n++) {
      const x = rng.randInt(1, map.w - 2), y = rng.randInt(2, map.h - 3);
      if (!open(map, x, y) || taken.has(x + ',' + y)) continue;
      return { x, y };
    }
    return { x: 5, y: 6 };
  }

  /** Build the walkable room for this depth. Same seed and depth always give the same map. */
  function roomMap(run) {
    const depth = run.depth, kind = run.rooms[depth], layout = A().layouts[roomSeed(run.seed, depth, 3) % A().layouts.length];
    const rng = rngFrom(roomSeed(run.seed, depth, 11));
    const map = { w: A().map.w, h: A().map.h, tiles: [], kind, layout, depth };
    map.tiles = Array(map.w * map.h).fill(WALL);
    carve(map, layout, rng);
    map.spawn = { x: 5, y: map.h - 2 };
    map.exit = { x: 5, y: 1 };
    map.tiles[idx(map, map.spawn.x, map.spawn.y)] = FLOOR;
    map.tiles[idx(map, map.exit.x, map.exit.y)] = FLOOR;
    // Keep a north-south lane so spawn, feature and exit stay linked even after rubble.
    for (let y = 1; y < map.h - 1; y++) map.tiles[idx(map, 5, y)] = FLOOR;
    const taken = new Set([map.spawn.x + ',' + map.spawn.y, map.exit.x + ',' + map.exit.y]);
    map.feature = placeOpen(map, rng, taken);
    taken.add(map.feature.x + ',' + map.feature.y);
    map.foes = [];
    if (kind === 'fight' || kind === 'elite' || kind === 'boss') {
      const count = kind === 'boss' ? 1 : kind === 'elite' ? Math.min(3, 2 + (depth > 6 ? 1 : 0)) : rng.randInt(A().foeCount[0], Math.min(A().foeCount[1], 1 + Math.floor(depth / 3)));
      for (let i = 0; i < count; i++) {
        const spot = placeOpen(map, rng, taken);
        taken.add(spot.x + ',' + spot.y);
        map.foes.push(spot);
      }
    }
    const seen = reachable(map, map.spawn.x, map.spawn.y);
    const need = [map.exit, map.feature, ...map.foes];
    for (const p of need) if (!seen.has(p.x + ',' + p.y)) {
      // Open a straight link if a rock sealed the spot.
      let x = p.x, y = p.y;
      while (x !== 5) { map.tiles[idx(map, x, y)] = FLOOR; x += x < 5 ? 1 : -1; }
      while (y !== map.spawn.y) { map.tiles[idx(map, x, y)] = FLOOR; y += y < map.spawn.y ? 1 : -1; }
    }
    return map;
  }

  function foeLevel(depth, kind) {
    const L = A().level;
    return Math.max(1, L.base + depth * L.perRoom + (kind === 'boss' ? L.bossBonus : 0));
  }

  function roomFoes(run) {
    const node = currentNode(run);
    const kind = node ? node.kind : run.rooms[run.depth];
    const rng = rngFrom(stopSeed(run, 19));
    const level = foeLevel(run.depth, kind);
    if (kind === 'boss') {
      const pool = bosses();
      const card = pool.length ? rng.pick(pool) : rng.pick(fighters());
      return [{ card: card.n, level, boss: true }];
    }
    const tierHi = Math.min(10, 2 + Math.floor(run.depth * 0.7) + (kind === 'elite' ? 2 : 0));
    const tierLo = Math.max(1, tierHi - 2);
    let pool = fighters().filter(c => c.t >= tierLo && c.t <= tierHi);
    if (!pool.length) pool = fighters();
    const count = node
      ? rng.randInt(1, Math.min(2, 1 + Math.floor(run.depth / 4)))
      : roomMap(run).foes.length;
    const used = new Set();
    const out = [];
    for (let i = 0; i < count; i++) {
      let card = rng.pick(pool), guard = 0;
      while (used.has(card.n) && guard++ < 12) card = rng.pick(pool);
      used.add(card.n);
      out.push({ card: card.n, level, boss: false });
    }
    return out;
  }

  function newRun(seed) {
    seed = (seed == null ? (Date.now() ^ 0xA5A5) : seed) >>> 0;
    const choices = rollChoices(seed, A().choices || 3);
    const hero = choices[0];
    return {
      v: 1, seed, salt: 1, phase: 'build', rerolls: A().rerolls || 0, gold: A().startGold,
      depth: 0, step: -1, rooms: planRooms(seed), trail: planTrail(seed), choices, picked: 0, locked: false,
      fighters: [hero], party: [hero.id], heroId: hero.id,
      offers: null, shop: null, recruit: null, summon: null, find: null, minigame: null, shrine: null,
      cleared: 0, won: false,
      room: { resolved: false, used: false, x: 5, y: A().map.h - 2 },
    };
  }

  function selectChoice(run, index) {
    if (!run || run.phase !== 'build' || run.locked || !Array.isArray(run.choices) || !run.choices.length) return run;
    const i = Math.max(0, Math.min(run.choices.length - 1, index | 0));
    const hero = run.choices[i];
    run.picked = i;
    run.fighters = [hero];
    run.party = [hero.id];
    run.heroId = hero.id;
    return run;
  }

  function reroll(run) {
    if (run.phase !== 'build' || run.locked || run.rerolls <= 0) return run;
    run.salt += 1;
    run.rerolls -= 1;
    const hero = rollBuild(run.seed, run.salt);
    run.fighters = [hero]; run.party = [hero.id]; run.heroId = hero.id;
    return run;
  }

  function begin(run, index) {
    if (run.phase !== 'build') return run;
    if (index != null) selectChoice(run, index);
    run.locked = true;
    run.choices = null;
    run.rerolls = 0;
    run.phase = 'room';
    run.depth = 0;
    run.step = -1;
    const map = roomMap(run);
    run.room = { resolved: false, used: false, x: map.spawn.x, y: map.spawn.y };
    return run;
  }

  const partyOf = run => run.party.map(id => run.fighters.find(c => c.id === id)).filter(Boolean);
  const living = run => partyOf(run).filter(c => c.hp == null || c.hp > 0);

  function step(run, dx, dy) {
    if (run.phase !== 'room') return { run, event: null };
    const map = roomMap(run);
    const x = run.room.x + dx, y = run.room.y + dy;
    if (tile(map, x, y) !== FLOOR) return { run, event: 'block' };
    if (!run.room.resolved && map.foes.some(f => f.x === x && f.y === y)) return { run, event: 'fight' };
    run.room.x = x; run.room.y = y;
    if (x === map.exit.x && y === map.exit.y) return tryExit(run);
    if (x === map.feature.x && y === map.feature.y) return { run, event: 'feature' };
    return { run, event: 'move' };
  }

  function pathTo(run, tx, ty) {
    const map = roomMap(run);
    const start = run.room.x + ',' + run.room.y;
    const prev = new Map([[start, null]]);
    const q = [[run.room.x, run.room.y]];
    const goalFoe = !run.room.resolved && map.foes.some(f => f.x === tx && f.y === ty);
    while (q.length) {
      const [x, y] = q.shift();
      if (x === tx && y === ty) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (prev.has(k)) continue;
        const foe = map.foes.some(f => f.x === nx && f.y === ny);
        if (tile(map, nx, ny) !== FLOOR) continue;
        if (foe && !run.room.resolved && !(nx === tx && ny === ty)) continue;
        prev.set(k, [x, y]); q.push([nx, ny]);
      }
    }
    const end = tx + ',' + ty;
    if (!prev.has(end) && !goalFoe) return [];
    if (!prev.has(end)) return [];
    const path = [];
    let cur = [tx, ty];
    while (cur) { path.push(cur); const p = prev.get(cur[0] + ',' + cur[1]); cur = p; }
    return path.reverse().slice(1);
  }

  function walkTo(run, tx, ty) {
    const path = pathTo(run, tx, ty);
    let last = { run, event: null };
    for (const [x, y] of path) {
      last = step(run, x - run.room.x, y - run.room.y);
      if (last.event && last.event !== 'move') return last;
    }
    return last.event ? last : { run, event: path.length ? 'move' : 'block' };
  }

  function nearFeature(run) {
    const map = roomMap(run);
    return Math.abs(run.room.x - map.feature.x) + Math.abs(run.room.y - map.feature.y) <= 1
      || (run.room.x === map.feature.x && run.room.y === map.feature.y);
  }

  function offerLoot(run, rich) {
    const rng = rngFrom(stopSeed(run, rich ? 41 : 29));
    const upgradeKeys = Object.keys(A().upgrade);
    const stat = rng.pick(upgradeKeys);
    const offers = [
      { kind: 'title', name: pickGear(rng, 'title') },
      { kind: 'arm', name: pickGear(rng, 'arm') },
      { kind: 'pet', name: pickGear(rng, 'pet') },
      { kind: 'upgrade', stat, amount: A().upgrade[stat] },
    ];
    run.offers = offers.filter(o => o.kind === 'upgrade' || o.name);
    run.phase = 'loot';
    return run;
  }

  function wear(run, fighterId, offer) {
    const c = run.fighters.find(f => f.id === fighterId);
    if (!c || !offer) return run;
    if (offer.kind === 'upgrade') {
      c.bonus = c.bonus || {};
      c.bonus[offer.stat] = (c.bonus[offer.stat] || 0) + offer.amount;
      if (offer.stat === 'hp') c.hp = null;
    } else if (offer.kind === 'title' || offer.kind === 'arm' || offer.kind === 'pet') {
      c.gear = c.gear || { title: null, arm: null, pet: null };
      c.gear[offer.kind] = offer.name;
    }
    return run;
  }

  function applyOffer(run, fighterId, offer) {
    wear(run, fighterId, offer);
    run.offers = null;
    run.phase = 'room';
    resolveCurrent(run);
    return run;
  }

  function skipLoot(run) {
    run.offers = null;
    run.phase = 'room';
    resolveCurrent(run);
    return run;
  }

  /** Step forward along the chasm trail: Floor d -> Trail (d,0) -> Trail (d,1) -> Floor d+1. */
  function advance(run) {
    if (!isCurrentResolved(run)) return { run, event: 'locked' };
    if (run.step < 0) {
      if (run.depth >= run.rooms.length - 1) {
        run.phase = 'won'; run.won = true;
        return { run, event: 'won' };
      }
      const leg = run.trail?.[run.depth];
      if (leg && leg.length) {
        run.step = 0;
        clearTransient(run);
        run.phase = 'room';
        return { run, event: 'node', node: leg[0] };
      }
      return tryExit(run);
    }
    const leg = run.trail?.[run.depth] || [];
    if (run.step + 1 < leg.length) {
      run.step += 1;
      clearTransient(run);
      run.phase = 'room';
      return { run, event: 'node', node: leg[run.step] };
    }
    run.cleared = run.depth + 1;
    run.depth += 1;
    run.step = -1;
    const map = roomMap(run);
    run.room = { resolved: false, used: false, x: map.spawn.x, y: map.spawn.y };
    clearTransient(run);
    run.phase = 'room';
    return { run, event: 'floor' };
  }

  /** Reveal the mystery trail node the player is standing on. */
  function revealNode(run) {
    const n = currentNode(run);
    if (!n) return null;
    n.revealed = true;
    return { kind: n.kind, node: n };
  }

  /** Pure lookahead of the next active stop (current if unresolved, else the next step on the trail). */
  function nextStop(run) {
    if (!isCurrentResolved(run)) {
      const n = currentNode(run);
      return { depth: run.depth, step: run.step, isNode: !!n, node: n, kind: n ? n.kind : run.rooms[run.depth], revealed: n ? !!n.revealed : true, isNext: false };
    }
    if (run.step < 0) {
      if (run.depth >= run.rooms.length - 1) return { depth: run.depth, step: -1, isNode: false, node: null, kind: run.rooms[run.depth], revealed: true, isNext: true, final: true };
      const leg = run.trail?.[run.depth];
      if (leg && leg.length) return { depth: run.depth, step: 0, isNode: true, node: leg[0], kind: leg[0].kind, revealed: !!leg[0].revealed, isNext: true };
      return { depth: run.depth + 1, step: -1, isNode: false, node: null, kind: run.rooms[run.depth + 1], revealed: true, isNext: true };
    }
    const leg = run.trail?.[run.depth] || [];
    if (run.step + 1 < leg.length) {
      const n = leg[run.step + 1];
      return { depth: run.depth, step: run.step + 1, isNode: true, node: n, kind: n.kind, revealed: !!n.revealed, isNext: true };
    }
    return { depth: run.depth + 1, step: -1, isNode: false, node: null, kind: run.rooms[run.depth + 1], revealed: true, isNext: true };
  }

  function tryExit(run) {
    if (!run.room.resolved) return { run, event: 'locked' };
    if (run.depth >= run.rooms.length - 1) {
      run.phase = 'won'; run.won = true;
      return { run, event: 'won' };
    }
    run.cleared = run.depth + 1;
    run.depth += 1;
    run.step = -1;
    const map = roomMap(run);
    run.room = { resolved: false, used: false, x: map.spawn.x, y: map.spawn.y };
    clearTransient(run);
    run.phase = 'room';
    return { run, event: 'next' };
  }

  function openShop(run) {
    if (run.shop) return run.shop;
    const rng = rngFrom(stopSeed(run, 53));
    const upgradeKeys = Object.keys(A().upgrade);
    const stat = rng.pick(upgradeKeys);
    run.shop = [
      { id: 'heal', kind: 'heal', name: 'Field dressing', price: A().shop.heal, line: 'Heal the party.' },
      { id: 'upgrade', kind: 'upgrade', stat, amount: A().upgrade[stat], name: stat === 'hp' ? 'Life tonic' : stat === 'atk' ? 'Power seed' : 'Guard seed', price: A().shop.upgrade, line: `+${A().upgrade[stat]} ${stat.toUpperCase()} for one fighter.` },
      { id: 'title', kind: 'title', name: pickGear(rng, 'title'), price: A().shop.gear, line: 'Replace a title.' },
      { id: 'arm', kind: 'arm', name: pickGear(rng, 'arm'), price: A().shop.gear, line: 'Replace an arm.' },
      { id: 'pet', kind: 'pet', name: pickGear(rng, 'pet'), price: A().shop.gear, line: 'Replace a summon.' },
    ].filter(item => item.kind === 'heal' || item.kind === 'upgrade' || item.name);
    return run.shop;
  }

  function buy(run, itemId, fighterId) {
    const item = (run.shop || openShop(run)).find(x => x.id === itemId);
    if (!item || item.sold || run.gold < item.price) return { ok: false, why: 'Cannot buy that.' };
    run.gold -= item.price;
    item.sold = true;
    if (item.kind === 'heal') restParty(run, 1);
    else wear(run, fighterId || run.heroId, item);
    run.phase = 'room';
    if (run.step < 0) run.room.used = true;
    return { ok: true, item };
  }

  function leaveShop(run) {
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  function restParty(run, share) {
    for (const c of partyOf(run)) {
      const max = E.charStats(c).maxHp;
      if (share >= 1 || c.hp == null) { c.hp = null; continue; }
      const now = c.hp <= 0 ? 0 : c.hp;
      const next = Math.min(max, Math.round(now + (max - now) * share));
      c.hp = next >= max ? null : Math.max(1, next);
    }
  }

  function useRest(run) {
    if (currentKind(run) !== 'rest' || isCurrentResolved(run)) return run;
    restParty(run, A().restHeal);
    resolveCurrent(run);
    return run;
  }

  function offerRecruit(run) {
    if (run.recruit) return run.recruit;
    const rng = rngFrom(stopSeed(run, 61));
    E.seed(stopSeed(run, 62));
    const taken = new Set(run.fighters.map(c => c.card));
    let pool = fighters().filter(c => !taken.has(c.n));
    if (!pool.length) pool = fighters();
    const card = rng.pick(pool);
    const level = Math.max(A().startLevel, foeLevel(run.depth, 'fight'));
    const ally = makeFighter(card, level, { title: pickGear(rng, 'title'), arm: null, pet: null });
    run.recruit = { fighter: ally };
    return run.recruit;
  }

  function takeRecruit(run, replaceId) {
    const offer = offerRecruit(run);
    const ally = offer.fighter;
    if (run.party.length < A().partyMax) run.party.push(ally.id);
    else {
      // Never replace the locked starter champion (heroId); only swap a non-hero ally.
      const swappable = run.party.filter(id => id !== run.heroId);
      const out = (replaceId && swappable.includes(replaceId)) ? replaceId : (swappable[swappable.length - 1] || run.party[run.party.length - 1]);
      run.party = run.party.map(id => id === out ? ally.id : id);
    }
    if (!run.fighters.some(c => c.id === ally.id)) run.fighters.push(ally);
    run.recruit = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  function skipRecruit(run) {
    run.recruit = null;
    resolveCurrent(run);
    return run;
  }

  function takeCache(run) {
    if (currentKind(run) !== 'loot' || isCurrentResolved(run)) return run;
    run.gold += A().gold.loot;
    if (run.step < 0) run.room.used = true;
    return offerLoot(run, false);
  }

  /** Summon Shrine: roll 3 distinct Abyss summons and let the player bind one to any party fighter. */
  function offerSummons(run) {
    if (run.summon) return run.summon;
    const rng = rngFrom(stopSeed(run, 83));
    const pool = gearPool('pet');
    const seen = new Set(), choices = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      let pick = rng.pick(pool), guard = 0;
      while (seen.has(pick.n) && guard++ < 15) pick = rng.pick(pool);
      seen.add(pick.n);
      choices.push({ kind: 'pet', name: pick.n });
    }
    run.summon = { choices };
    return run.summon;
  }
  function takeSummon(run, fighterId, petName) {
    wear(run, fighterId || run.heroId, { kind: 'pet', name: petName });
    run.summon = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }
  function skipSummon(run) {
    run.gold += A().summonSkipGold || 15;
    run.summon = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  /** Item Found: uncover a seeded gold vein, healing elixir, permanent stat crystal, or lost gear relic. */
  function rollFind(run) {
    if (run.find) return run.find;
    const rng = rngFrom(stopSeed(run, 97));
    const F = A().find || { goldBase: 28, goldPerDepth: 4, elixirHeal: 0.5, elixirGold: 15, salvageGold: 30 };
    const roll = rng.pick(['gold', 'elixir', 'crystal', 'relic']);
    if (roll === 'gold') {
      const amount = F.goldBase + run.depth * F.goldPerDepth + rng.randInt(0, 14);
      run.find = { type: 'gold', title: 'Hidden Gold Vein', desc: `A cracked pouch of Abyssal coins gleams in the dust (+${amount} gold).`, gold: amount };
    } else if (roll === 'elixir') {
      run.find = { type: 'elixir', title: 'Abyssal Elixir', desc: `Restores ${Math.round(F.elixirHeal * 100)}% of missing HP across your party and adds +${F.elixirGold} gold.`, heal: F.elixirHeal, gold: F.elixirGold };
    } else if (roll === 'crystal') {
      const stat = rng.pick(Object.keys(A().upgrade));
      const amount = A().upgrade[stat];
      const label = stat === 'hp' ? 'MAX HP' : stat.toUpperCase();
      run.find = { type: 'crystal', title: `${label} Soul Crystal`, desc: `Absorb its light for a permanent +${amount} ${label} boost on one fighter.`, offer: { kind: 'upgrade', stat, amount } };
    } else {
      const gearKind = rng.pick(['title', 'arm', 'pet']);
      const name = pickGear(rng, gearKind);
      run.find = { type: 'relic', title: 'Lost Abyssal Relic', desc: `Equip this found ${gearKind} on a fighter, or salvage it for +${F.salvageGold} gold.`, offer: { kind: gearKind, name }, salvageGold: F.salvageGold };
    }
    return run.find;
  }
  function claimFind(run, fighterId, salvage) {
    const f = rollFind(run);
    if (f.type === 'gold') run.gold += f.gold;
    else if (f.type === 'elixir') { restParty(run, f.heal); run.gold += f.gold; }
    else if (f.type === 'crystal') wear(run, fighterId || run.heroId, f.offer);
    else if (f.type === 'relic') {
      if (salvage) run.gold += f.salvageGold || 30;
      else wear(run, fighterId || run.heroId, f.offer);
    }
    run.find = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  /** Trial Mini-Game: seeded quick arcade game (timing / shells) awarding gold, heal, or stat boost by tier (0..2). */
  function openMinigame(run) {
    if (run.minigame) return run.minigame;
    const rng = rngFrom(stopSeed(run, 107));
    const games = A().minigame?.games || ['timing', 'shells'];
    const stat = rng.pick(Object.keys(A().upgrade));
    run.minigame = {
      game: rng.pick(games),
      seed: stopSeed(run, 109),
      stat,
      amount: A().upgrade[stat],
      settled: false,
      result: null,
    };
    return run.minigame;
  }
  function settleMinigame(run, tier, fighterId) {
    const mg = openMinigame(run);
    if (mg.settled) return mg.result;
    const rewards = A().minigame?.rewards || [{ tier: 0, label: 'Nice Try', gold: 14, heal: 0, boost: false }];
    const idx = Math.max(0, Math.min(rewards.length - 1, tier | 0));
    const rw = rewards[idx];
    run.gold += rw.gold || 0;
    if (rw.heal > 0) restParty(run, rw.heal);
    if (rw.boost) wear(run, fighterId || run.heroId, { kind: 'upgrade', stat: mg.stat, amount: mg.amount });
    mg.settled = true;
    mg.result = { tier: idx, label: rw.label, gold: rw.gold || 0, heal: rw.heal || 0, boost: rw.boost ? { stat: mg.stat, amount: mg.amount } : null };
    resolveCurrent(run);
    run.phase = 'room';
    return mg.result;
  }

  /** Abyssal Altar: trade HP or gold for permanent power, or walk away safely. */
  function openShrine(run) {
    if (run.shrine) return run.shrine;
    const S = A().shrine || { bloodHpShare: 0.25, bloodAtk: 14, bloodDef: 10, tributeGold: 30, tributeHp: 110 };
    run.shrine = { ...S, used: false };
    return run.shrine;
  }
  function useShrine(run, choice, fighterId) {
    const sh = openShrine(run);
    const c = run.fighters.find(f => f.id === (fighterId || run.heroId)) || partyOf(run)[0];
    if (choice === 'blood' && c) {
      const max = E.charStats(c).maxHp;
      const cur = c.hp == null ? max : Math.max(1, c.hp);
      const loss = Math.max(1, Math.floor(cur * sh.bloodHpShare));
      c.hp = Math.max(1, cur - loss);
      wear(run, c.id, { kind: 'upgrade', stat: 'atk', amount: sh.bloodAtk });
      wear(run, c.id, { kind: 'upgrade', stat: 'def', amount: sh.bloodDef });
    } else if (choice === 'tribute' && c && run.gold >= sh.tributeGold) {
      run.gold -= sh.tributeGold;
      restParty(run, 1);
      wear(run, c.id, { kind: 'upgrade', stat: 'hp', amount: sh.tributeHp });
    }
    sh.used = true;
    run.shrine = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  /** After a battle. `party` is the living snapshot: [{id, hp, level, xp, moves, equipped, bonus, gear}]. */
  function finishFight(run, win, snapshot) {
    for (const row of snapshot || []) {
      const c = run.fighters.find(f => f.id === row.id);
      if (!c) continue;
      c.hp = row.hp;
      c.level = row.level; c.xp = row.xp;
      if (row.moves) c.moves = row.moves;
      if (row.equipped) c.equipped = row.equipped;
      if (row.bonus) c.bonus = row.bonus;
      if (row.gear) c.gear = row.gear;
      c.classTier = D.tierForLevel(c.level);
    }
    if (!win || !living(run).length) {
      run.phase = 'over';
      return run;
    }
    const kind = currentKind(run);
    run.gold += A().gold[kind] || A().gold.fight;
    if (run.step < 0) {
      run.room.resolved = false;
      run.room.used = true;
      const map = roomMap(run);
      if (map.foes[0]) { run.room.x = map.foes[0].x; run.room.y = map.foes[0].y; }
    }
    return offerLoot(run, kind !== 'fight');
  }

  function encounter(run) {
    const node = currentNode(run);
    const kind = node ? node.kind : run.rooms[run.depth];
    const foes = roomFoes(run);
    const hpMult = A().hpMult[kind] || A().hpMult.fight;
    const place = node ? `Trail ${run.depth + 1}·${run.step + 1}` : `Room ${run.depth + 1}`;
    return { kind, level: foes[0].level, foes, hpMult, title: `${A().kinds[kind].icon} ${A().kinds[kind].name} · ${place}` };
  }

  function zoneOf(depth) {
    const zones = A().zones || [];
    return zones.find(z => depth >= z.from && depth <= z.to) || zones[zones.length - 1] || { id: 'ruin', name: 'The Abyss', from: 0, to: 11 };
  }

  /** Deepest stratum index (0..zones.length-1) unveiled so far. Crossing a stratum's last floor reveals the next area. */
  function revealedZoneIdx(run) {
    const zones = A().zones || [];
    if (!zones.length || !run) return 0;
    const maxIdx = Math.max(0, (run.rooms?.length || A().rooms) - 1);
    const reached = Math.min(maxIdx, (run.depth || 0) + ((run.step >= 0 || run.room?.resolved) ? 1 : 0));
    const idx = zones.findIndex(z => reached >= z.from && reached <= z.to);
    return idx >= 0 ? idx : zones.length - 1;
  }

  /** Highest 0-based floor depth currently revealed (3 -> 7 -> 11 as strata unlock). */
  function revealedDepth(run) {
    const zones = A().zones || [];
    const z = zones[revealedZoneIdx(run)];
    return z ? z.to : Math.max(0, (run?.rooms?.length || A().rooms) - 1);
  }

  function isFloorRevealed(run, depth) {
    return depth <= revealedDepth(run);
  }

  /** Pure preview of any floor so the point map can show real foes, allies and boss sprites. */
  function floorPreview(run, depth) {
    const kind = run.rooms[depth];
    const level = foeLevel(depth, kind);
    const zone = zoneOf(depth);
    let foes = [], lead = null;
    if (kind === 'fight' || kind === 'elite' || kind === 'boss') {
      foes = roomFoes({ seed: run.seed, rooms: run.rooms, depth, step: -1 });
      const card = foes[0] && E.findCard(foes[0].card);
      if (card) lead = { name: card.n, card: card.n, universe: card.u, cls: card.c };
    } else if (kind === 'recruit') {
      if (depth === run.depth && run.step < 0 && run.recruit?.fighter) lead = run.recruit.fighter;
      else {
        const rng = rngFrom(roomSeed(run.seed, depth, 61));
        const taken = new Set((run.fighters || []).map(c => c.card));
        let pool = fighters().filter(c => !taken.has(c.n));
        if (!pool.length) pool = fighters();
        const card = pool.length ? rng.pick(pool) : null;
        if (card) lead = { name: card.n, card: card.n, universe: card.u, cls: card.c };
      }
    }
    return { depth, kind, level, zone, foes, lead };
  }

  function restore(saved) {
    if (!saved || saved.v !== 1 || !Array.isArray(saved.rooms) || !saved.fighters?.length) return null;
    if (saved.locked == null) saved.locked = saved.phase !== 'build';
    if (!Array.isArray(saved.trail)) saved.trail = planTrail(saved.seed);
    if (typeof saved.step !== 'number') saved.step = -1;
    return saved;
  }

  root.AVAbyss = {
    WALL, FLOOR, ROCK, newRun, rollChoices, selectChoice, reroll, begin, roomMap, roomFoes, encounter, step, walkTo, pathTo,
    nearFeature, tryExit, advance, revealNode, nextStop, currentNode, currentKind, isCurrentResolved,
    offerLoot, applyOffer, skipLoot, openShop, buy, leaveShop, useRest,
    offerRecruit, takeRecruit, skipRecruit, takeCache,
    offerSummons, takeSummon, skipSummon, rollFind, claimFind, openMinigame, settleMinigame, openShrine, useShrine,
    finishFight, partyOf, living, restore,
    planRooms, planTrail, rollBuild, foeLevel, tile, open, zoneOf, revealedZoneIdx, revealedDepth, isFloorRevealed, floorPreview,
  };
})(typeof window !== 'undefined' ? window : globalThis);
