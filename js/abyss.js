/* The Abyss — roguelike run rules.
 * Pure logic: no DOM, canvas, audio or localStorage. Runs in the browser and in Node.
 * Randomness uses its own mulberry32 stream (same function as the battle engine) so a seed
 * rebuilds the same 100-floor / 8-layer descent. Battle rolls still go through AVEngine.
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

  const protectionArms = () => gearPool('arm').filter(arm => ['SHIELD', 'BARRIER', 'PARRY'].includes(arm.k));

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
    if (out.length > 1 && !out.some(f => ['SHIELD', 'BARRIER', 'PARRY'].includes(E.findArm(f.gear.arm)?.k))) {
      const pool = protectionArms();
      if (pool.length) out[out.length - 1].gear.arm = rngFrom(roomSeed(seed, 0, 249)).pick(pool).n;
    }
    return out;
  }

  function weighted(rng, rows) {
    const total = rows.reduce((n, [, w]) => n + w, 0);
    let roll = rng.random() * total;
    for (const [kind, w] of rows) { roll -= w; if (roll <= 0) return kind; }
    return rows[rows.length - 1][0];
  }

  /** Layer metadata for any 0-based floor depth (0..93 -> Layers 1-8, 94..99 -> Hidden Final Layer). */
  function layerOf(depth) {
    const d = Math.max(0, depth | 0);
    const mainRooms = A().mainRooms || 94;
    if (d >= mainRooms && A().finaleLayer) return A().finaleLayer;
    const layers = A().layers || [];
    return layers.find(l => d >= l.from && d <= l.to) || layers[layers.length - 1] || {
      index: 0, num: 1, id: 'upper', name: 'Upper Chasm', from: 0, to: 11, darkness: [0, 0], lightRadius: [1.2, 1.2],
    };
  }
  const layerIdxOf = depth => layerOf(depth).index;
  const bossProfile = depth => (A().bossProfiles && A().bossProfiles[depth]) || null;
  const isBossFloor = depth => !!bossProfile(depth);

  /** Smooth progressive darkness level (0.0 on Layer 1 -> 1.0 on deep Layer 8). */
  function darknessAt(depth) {
    const l = layerOf(depth);
    const [d0, d1] = l.darkness || [0, 0];
    const span = Math.max(1, l.to - l.from);
    const t = Math.max(0, Math.min(1, (depth - l.from) / span));
    return +(d0 + (d1 - d0) * t).toFixed(4);
  }

  /** Shrinking token light radius fraction (1.2 on Layer 1 -> 0.175 on Floor 98 so only the token is visible). */
  function lightRadiusAt(depth) {
    const l = layerOf(depth);
    const [r0, r1] = l.lightRadius || [1.2, 1.2];
    const span = Math.max(1, l.to - l.from);
    const t = Math.max(0, Math.min(1, (depth - l.from) / span));
    return +(r0 + (r1 - r0) * t).toFixed(4);
  }

  /** Total floors shown to the player without spoiling unreached twists (12 -> 94 -> 100). */
  function visibleTotal(run) {
    const l1 = A().layer1Rooms || 12;
    const main = A().mainRooms || 94;
    const total = run?.rooms?.length || A().rooms || 100;
    if (!run) return Math.min(l1, total);
    if (run.finaleRevealed || (run.depth || 0) >= main) return total;
    if (run.layer1Revealed || (run.depth || 0) >= l1) return Math.min(main, total);
    return Math.min(l1, total);
  }

  /** Upgrade stat value scaled gently by layer depth so late-layer boosts stay meaningful. */
  /** A permanent boost's size: a share of what the party's average level gives in that stat, a little more per layer.
   *  Earlier boosts and class are left out, so boosts never feed on each other and suit any fighter equally. */
  function boostAmount(run, stat, share) {
    const party = partyOf(run).length ? partyOf(run) : run.fighters;
    const level = party.reduce((sum, c) => sum + c.level, 0) / party.length;
    const base = D.baseStats(Math.round(level), 'FIGHTER', 1), cls = D.CLASSES.FIGHTER;
    const flat = stat === 'hp' ? base.maxHp / cls.hp : base[stat] / cls[stat];
    return Math.round(flat * share * (1 + Math.min(7, layerIdxOf(run.depth || 0)) * (A().layerUpgradeScale || 0)));
  }
  const upgradeAmount = (run, stat) => boostAmount(run, stat, A().upgrade[stat]);

  /** An Abyss-only title, move or summon with a random quality. Deeper layers favour better ones. */
  function rollRelic(rng, kind, layer) {
    const R = A().relics;
    const own = rng.chance(R.ownLayer);
    const pool = R[kind].filter(r => own ? r.layer === layer : r.layer <= layer);
    const weights = R.qualities.map((q, i) => q.weight * (i ? 1 + layer * R.luckPerLayer : 1));
    let roll = rng.random() * weights.reduce((a, b) => a + b, 0), q = 0;
    while (q < weights.length - 1 && (roll -= weights[q]) >= 0) q++;
    return R.qualities[q].prefix + rng.pick(pool).n;
  }

  /** Gold payout scaled gently by layer depth. */
  function goldReward(kind, depth) {
    const base = (A().gold && A().gold[kind]) || A().gold.fight;
    const li = Math.min(8, layerIdxOf(depth || 0));
    return Math.round(base * (1 + li * (A().layerGoldScale || 0)));
  }

  /** Fixed predetermined floor indices across the 100-floor Abyss. */
  function fixedStops(n) {
    const fixed = new Set([0, n - 1]);
    for (const z of (A().zones || [])) if (z.to > 0 && z.to < n - 1) fixed.add(z.to);
    for (const bf of (A().bossFloors || [])) if (bf >= 0 && bf < n) fixed.add(bf);
    for (const bnf of (A().boonFloors || [96, 98])) if (bnf >= 0 && bnf < n) fixed.add(bnf);
    for (const l of (A().layers || [])) {
      if (l.index > 0) {
        const mid = Math.floor((l.from + l.to) / 2);
        if (mid > l.from && mid < l.to) fixed.add(mid);
      }
    }
    return fixed;
  }

  function planRooms(seed) {
    const rng = rngFrom(roomSeed(seed, 0, 7));
    const n = A().rooms, kinds = Array(n).fill(null);
    const fixed = fixedStops(n);

    kinds[0] = 'fight';
    // Layer 1 sub-stratum threshold guards (Floors 4 & 8)
    for (const z of (A().zones || [])) {
      if (z.to > 0 && z.to < 11) {
        kinds[z.to] = z.to >= 7 ? 'elite' : (rng.chance(0.5) ? 'elite' : 'fight');
      }
    }
    // Mid-layer combat checkpoints in Layers 2-8
    for (const l of (A().layers || [])) {
      if (l.index > 0) {
        const mid = Math.floor((l.from + l.to) / 2);
        if (mid > l.from && mid < l.to && !isBossFloor(mid)) {
          kinds[mid] = rng.chance(0.65) ? 'elite' : 'fight';
        }
      }
    }
    // Every 12th floor (12..84, 96), Layer 8 Boss (94), and Final Layer bosses (95, 96, 98, 100)
    for (const bf of (A().bossFloors || [])) {
      if (bf >= 0 && bf < n) kinds[bf] = 'boss';
    }
    // Final Layer midpoint Heal & Random Boon sanctuaries (Floors 97 & 99)
    for (const bnf of (A().boonFloors || [96, 98])) {
      if (bnf >= 0 && bnf < n) kinds[bnf] = 'boon';
    }
    kinds[n - 1] = 'boss';

    // Fill flexible stops layer-by-layer so every layer has rich stop variety
    const layers = A().layers || [{ index: 0, from: 0, to: n - 1 }];
    for (const l of layers) {
      const flex = [];
      for (let i = l.from; i <= Math.min(l.to, n - 1); i++) {
        if (kinds[i]) continue;
        kinds[i] = weighted(rng, A().weights);
        flex.push(i);
      }
      const need = l.index === 0
        ? ['rest', 'shop', 'recruit', 'loot', 'summon', 'find', 'minigame']
        : ['rest', 'shop', 'recruit', 'loot', 'shrine'];
      for (const kind of need) {
        const inLayer = [];
        for (let i = l.from; i <= Math.min(l.to, n - 1); i++) if (kinds[i] === kind) inLayer.push(i);
        if (inLayer.length) continue;
        const openSlots = flex.filter(i => !need.includes(kinds[i]) || flex.filter(j => kinds[j] === kinds[i]).length > 1);
        const slot = rng.pick(openSlots.length ? openSlots : flex);
        if (slot != null) kinds[slot] = kind;
      }
    }
    // Fill any stray null slot defensively
    for (let i = 0; i < n; i++) if (!kinds[i]) kinds[i] = fixed.has(i) ? 'fight' : weighted(rng, A().weights);
    return kinds;
  }

  /** Which stops on the unified path are shown upfront (predetermined) vs hidden as "?" mystery rolls. */
  function planRevealed(seed, rooms) {
    const n = rooms.length;
    const rng = rngFrom(roomSeed(seed, 0, 709));
    const share = A().predeterminedShare != null ? A().predeterminedShare : 0.4;
    const fixed = fixedStops(n);
    const rev = rooms.map((_, i) => fixed.has(i) ? true : rng.chance(share));

    // Guarantee a lively mix of predetermined and "?" mystery stops inside every layer
    const layers = A().layers || [{ index: 0, from: 0, to: n - 1 }];
    for (const l of layers) {
      const flex = [];
      for (let i = l.from; i <= Math.min(l.to, n - 1); i++) if (!fixed.has(i)) flex.push(i);
      let shown = flex.filter(i => rev[i]).length;
      let hiddenCount = flex.length - shown;
      const minShown = Math.min(2, flex.length);
      const minHidden = Math.min(l.index === 0 ? 4 : 3, Math.max(0, flex.length - minShown));
      for (const i of flex) {
        if (shown < minShown && !rev[i]) { rev[i] = true; shown++; hiddenCount--; }
      }
      for (const i of flex) {
        if (hiddenCount < minHidden && rev[i]) { rev[i] = false; hiddenCount++; shown--; }
      }
    }
    return rev;
  }

  const stopSeed = (run, salt) => roomSeed(run.seed, run.depth, salt);
  const currentKind = run => run.rooms[run.depth];
  const isCurrentResolved = run => !!run.room.resolved;
  const isMystery = (run, depth) => Array.isArray(run?.revealed) ? !run.revealed[depth] : false;
  function revealFloor(run, depth) {
    const d = depth == null ? run.depth : depth;
    if (Array.isArray(run.revealed) && d >= 0 && d < run.revealed.length) run.revealed[d] = true;
    return { depth: d, kind: run.rooms[d] };
  }
  function resolveCurrent(run) {
    if (run.room.resolved) return;
    const rewards = A().gems;
    run.room.gems = rewards.milestones[run.depth + 1] || rewards[currentKind(run)] || 0;
    if (A().gems.milestones[run.depth + 1] && currentKind(run) !== 'boss') run.room.gems += run.pacts.prism || 0;
    run.earned += run.room.gems;
    run.room.resolved = true;
    run.room.used = true;
    if (Array.isArray(run.revealed)) run.revealed[run.depth] = true;
  }
  function clearTransient(run) {
    run.shop = null; run.recruit = null; run.offers = null;
    run.summon = null; run.find = null; run.minigame = null; run.shrine = null;
    run.layerReward = null; run.boon = null;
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
      let x = p.x, y = p.y;
      while (x !== 5) { map.tiles[idx(map, x, y)] = FLOOR; x += x < 5 ? 1 : -1; }
      while (y !== map.spawn.y) { map.tiles[idx(map, x, y)] = FLOOR; y += y < map.spawn.y ? 1 : -1; }
    }
    return map;
  }

  function foeLevel(depth, kind) {
    const L = A().level;
    const prof = bossProfile(depth);
    const bonus = kind === 'boss'
      ? (prof?.trueFinal ? (L.trueBossBonus ?? L.bossBonus) : (depth === 93 || depth === 97) ? (L.finalBossBonus ?? L.bossBonus) : L.bossBonus)
      : 0;
    return Math.max(1, Math.round(L.base + depth * L.perRoom) + bonus);
  }

  /** Pick a deterministic, non-repeating boss card for each boss floor in a run. */
  function pickBossCard(seed, depth) {
    const pool = bosses();
    const fallback = fighters();
    const list = pool.length ? pool : fallback;
    const used = new Set();
    for (const bf of (A().bossFloors || [])) {
      if (bf >= depth) break;
      const r = rngFrom(roomSeed(seed, bf, 19));
      const avail = list.filter(c => !used.has(c.n));
      const chosen = r.pick(avail.length ? avail : list);
      if (chosen) used.add(chosen.n);
    }
    const rng = rngFrom(roomSeed(seed, depth, 19));
    const avail = list.filter(c => !used.has(c.n));
    return rng.pick(avail.length ? avail : list);
  }

  function roomFoes(run) {
    const kind = run.rooms[run.depth];
    const rng = rngFrom(stopSeed(run, 19));
    const level = foeLevel(run.depth, kind);
    if (kind === 'boss') {
      const card = pickBossCard(run.seed, run.depth);
      const prof = bossProfile(run.depth);
      const mechanics = prof ? prof.mechanics.filter(k => D.MECHANICS && D.MECHANICS[k]) : ['ENRAGE'];
      const gRng = rngFrom(stopSeed(run, 23));
      const slots = prof?.gearSlots || 0;
      const gear = {
        title: slots >= 1 ? pickGear(gRng, 'title') : null,
        arm: slots >= 2 ? pickGear(gRng, 'arm') : null,
        pet: slots >= 3 ? pickGear(gRng, 'pet') : null,
      };
      return [{
        card: card.n,
        level,
        boss: true,
        mechanics,
        hpMult: prof?.hpMult || A().hpMult.boss,
        gear,
      }];
    }
    const tierHi = Math.min(10, 2 + Math.floor(run.depth * 0.35) + (kind === 'elite' ? 2 : 0));
    const tierLo = Math.max(1, tierHi - 2);
    let pool = fighters().filter(c => c.t >= tierLo && c.t <= tierHi);
    if (!pool.length) pool = fighters();
    const count = roomMap(run).foes.length;
    const used = new Set();
    const out = [];
    for (let i = 0; i < count; i++) {
      let card = rng.pick(pool), guard = 0;
      while (used.has(card.n) && guard++ < 12) card = rng.pick(pool);
      used.add(card.n);
      out.push({ card: card.n, level, boss: false, mechanics: [] });
    }
    return out;
  }

  function newRun(seed) {
    seed = (seed == null ? (Date.now() ^ 0xA5A5) : seed) >>> 0;
    const choices = rollChoices(seed, A().choices || 3);
    const hero = choices[0];
    const rooms = planRooms(seed);
    return {
      v: 6, pactRules: 2, pacts: {}, earned: 0, seed, salt: 1, phase: 'build', rerolls: A().rerolls || 0, gold: A().startGold,
      depth: 0, rooms, revealed: planRevealed(seed, rooms), choices, picked: 0, locked: false,
      layer1Revealed: false, finaleRevealed: false, clearedLayers: [], trueVictory: false,
      fighters: [hero], party: [hero.id], heroId: hero.id,
      offers: null, shop: null, recruit: null, summon: null, find: null, minigame: null, shrine: null,
      layerReward: null, boon: null,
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

  // Lifetime earnings are monotone. Replaying a saved checkpoint cannot credit it twice.
  function profile(owner = 'local') {
    return { v: 1, owner, earned: 0, gems: 0, owned: [] };
  }
  function bank(meta, run) {
    if (run.earned > meta.earned) {
      meta.gems += run.earned - meta.earned;
      meta.earned = run.earned;
    }
  }
  function prerequisites(id) {
    const path = A().branches.find(nodes => nodes.some(n => n.id === id));
    if (!path) return [];
    const index = path.findIndex(n => n.id === id);
    return [[], [0], [0], [1, 2], [3]][index].map(i => path[i]);
  }
  function purchase(meta, id) {
    const node = A().branches.flat().find(n => n.id === id);
    if (!node || meta.owned.includes(id) || meta.gems < node.cost ||
        prerequisites(id).some(n => !meta.owned.includes(n.id))) return false;
    meta.gems -= node.cost;
    meta.owned.push(id);
    return true;
  }

  const crossingCount = run => run.room.crossingCount || 0;
  const pending = run => run.phase === 'room' && run.room.resolved &&
    run.depth < run.rooms.length - 1 && crossingCount(run) < A().crossingStops;

  function crossing(seed, depth, index = 0) {
    const pool = A().crossings;
    const rng = rngFrom(roomSeed(seed, depth, 9203 + index * 7919));
    const total = pool.reduce((sum, event) => sum + event.weight, 0);
    let roll = rng.random() * total;
    return pool.find(event => (roll -= event.weight) < 0) || pool[pool.length - 1];
  }
  function acknowledgeCrossing(run) {
    if (!run.room.crossing?.awaitingContinue) return false;
    if (run.room.crossing.recruit) run.recruit = null;
    delete run.room.crossing.awaitingContinue;
    run.room.crossingCount = crossingCount(run) + 1;
    return true;
  }
  function rollCrossing(run) {
    if (!pending(run) || run.room.crossing?.awaitingContinue) return null;
    const event = crossing(run.seed, run.depth, crossingCount(run));
    const hero = living(run)[0];
    const gold = event.toll && run.gold ? -Math.min(run.gold, event.toll) : (event.gold || 0);
    let hp = 0;
    if (hero && (event.heal || event.damage)) {
      const max = E.charStats(hero).maxHp;
      const before = hero.hp == null ? max : hero.hp;
      hero.hp = Math.max(1, Math.min(max, before + (event.heal || -event.damage)));
      hp = hero.hp - before;
    }
    run.gold += gold;
    run.earned += event.gems || 0;
    const next = run.depth + 1;
    const scout = event.scouts && next <= revealedDepth(run);
    const clue = scout ? A().kinds[revealFloor(run, next).kind]?.name : null;
    let xp = 0;
    if (event.xpShare && hero) {
      E.seed(roomSeed(run.seed, run.depth, 9500 + crossingCount(run)));
      xp = Math.ceil(E.xpToNext(hero.level) * event.xpShare);
      for (const fighter of living(run)) {
        E.gainXp(fighter, xp);
        fighter.classTier = Math.max(fighter.classTier || 1, D.tierForLevel(fighter.level));
      }
    }
    run.room.crossing = { name: event.name, gold, hp, gems: event.gems || 0, clue, xp,
      fight: !!event.fight, recruit: !!event.recruit, awaitingContinue: true };

    return run.room.crossing;
  }

  function begin(run, index, meta = profile()) {
    if (run.phase !== 'build') return run;
    if (index != null) selectChoice(run, index);
    run.earned = meta.earned;
    run.pactRules = 2;
    for (const node of A().branches.flat()) {
      if (!meta.owned.includes(node.id)) continue;
      if (node.stat === 'gold') run.gold += node.amount;
      else run.pacts[node.stat] = (run.pacts[node.stat] || 0) + node.amount;
    }
    const starter = run.fighters.find(c => c.id === run.heroId);
    starter.statMul = { ...starter.statMul };
    for (const stat of ['hp', 'atk', 'def']) {
      if (run.pacts[stat]) starter.statMul[stat] = (starter.statMul[stat] || 1) * (1 + run.pacts[stat] / 100);
    }
    let reveals = run.pacts.reveal || 0;
    for (let i = 0; i < run.rooms.length && reveals; i++) {
      if (!run.revealed[i]) { revealFloor(run, i); reveals--; }
    }
    run.locked = true;
    run.choices = null;
    run.rerolls = 0;
    run.phase = 'room';
    run.depth = 0;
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

  function buildOffers(run, rich, recast = false) {
    const rng = rngFrom(stopSeed(run, recast ? 971 : rich ? 41 : 29));
    const upgradeKeys = Object.keys(A().upgrade);
    const stat = rng.pick(upgradeKeys);
    return [
      { kind: 'title', name: pickGear(rng, 'title') },
      { kind: 'arm', name: pickGear(rng, 'arm') },
      { kind: 'pet', name: pickGear(rng, 'pet') },
      { kind: 'upgrade', stat, amount: upgradeAmount(run, stat) },
    ].filter(o => o.kind === 'upgrade' || o.name);
  }

  /** A cleared layer's choices: an Abyss-only title, move and summon, or a large stat boost. */
  function buildLayerOffers(run) {
    const rng = rngFrom(stopSeed(run, 211));
    const layer = Math.min(7, layerIdxOf(run.depth)), stat = rng.pick(Object.keys(A().upgrade));
    return [
      ...['title', 'arm', 'pet'].map(kind => ({ kind, name: rollRelic(rng, kind, layer) })),
      { kind: 'upgrade', stat, amount: boostAmount(run, stat, A().upgrade[stat] * A().layerBoostMult) },
    ];
  }

  function rerollLoot(run) {
    if (run.phase !== 'loot' || !run.pacts.recast) return false;
    run.pacts.recast--;
    return offerLoot(run, false, true);
  }
  function offerLoot(run, rich, recast = false) {
    run.offers = buildOffers(run, rich, recast);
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
    if (run.phase !== 'loot') return run;
    run.gold += run.pacts.skip || 0;
    run.offers = null;
    run.phase = 'room';
    resolveCurrent(run);
    return run;
  }

  function tryExit(run) {
    if (pending(run)) return { run, event: 'crossing' };
    if (!run.room.resolved) return { run, event: 'locked' };
    if (run.depth >= run.rooms.length - 1) {
      run.phase = 'won'; run.won = true; run.trueVictory = true;
      run.cleared = run.rooms.length;
      return { run, event: 'won' };
    }
    run.cleared = run.depth + 1;
    run.depth += 1;
    const map = roomMap(run);
    run.room = { resolved: false, used: false, x: map.spawn.x, y: map.spawn.y };
    clearTransient(run);
    run.phase = 'room';
    return { run, event: 'next' };
  }

  function autoCross(run) {
    if (!pending(run)) return false;
    while (pending(run)) {
      if (!run.room.crossing?.awaitingContinue) rollCrossing(run);
      if (!acknowledgeCrossing(run)) return false;
    }
    return tryExit(run).event === 'next';
  }

  function openShop(run) {
    if (run.shop) return run.shop;
    const rng = rngFrom(stopSeed(run, 53));
    const upgradeKeys = Object.keys(A().upgrade);
    const stat = rng.pick(upgradeKeys);
    const amt = upgradeAmount(run, stat);
    run.shop = [
      { id: 'heal', kind: 'heal', name: 'Field dressing', price: A().shop.heal, line: 'Heal the party.' },
      { id: 'upgrade', kind: 'upgrade', stat, amount: amt, name: stat === 'hp' ? 'Life tonic' : stat === 'atk' ? 'Power seed' : 'Guard seed', price: A().shop.upgrade, line: `+${amt} ${stat.toUpperCase()} for one fighter.` },
      { id: 'title', kind: 'title', name: pickGear(rng, 'title'), price: A().shop.gear, line: 'Replace a title.' },
      { id: 'arm', kind: 'arm', name: pickGear(rng, 'arm'), price: A().shop.gear, line: 'Replace an arm.' },
      { id: 'pet', kind: 'pet', name: pickGear(rng, 'pet'), price: A().shop.gear, line: 'Replace a summon.' },
    ].filter(item => item.kind === 'heal' || item.kind === 'upgrade' || item.name);
    const protections = protectionArms();
    if (protections.length) run.shop.push({ id: 'protection-arm', kind: 'arm', name: rng.pick(protections).n, price: A().shop.gear });
    run.shop.push(
      { id: 'level', kind: 'level', name: 'Level training', price: A().shop.level },
      { id: 'tier', kind: 'tier', name: 'Tier promotion', price: A().shop.tier },
    );
    const taken = new Set(run.fighters.map(f => f.card));
    const recruits = fighters().filter(card => !taken.has(card.n));
    E.seed(stopSeed(run, 54));
    const count = Math.min(recruits.length, rng.random() < 0.5 ? 1 : 2);
    for (let i = 0; i < count; i++) {
      const card = rng.pick(recruits);
      recruits.splice(recruits.indexOf(card), 1);
      const fighter = makeFighter(card, Math.max(A().startLevel, foeLevel(run.depth, 'fight')));
      run.shop.push({ id: 'recruit-' + i, kind: 'recruit', name: fighter.name, fighter, price: A().shop.recruit });
    }
    return run.shop;
  }

  function buy(run, itemId, fighterId) {
    const item = (run.shop || openShop(run)).find(x => x.id === itemId);
    if (!item || item.sold || run.gold < item.price) return { ok: false, why: 'Cannot buy that.' };
    const fighter = partyOf(run).find(member => member.id === (fighterId || run.heroId));
    const full = run.party.length >= A().partyMax;
    if (item.kind === 'recruit' && full && (!fighter || fighter.id === run.heroId)) return { ok: false, why: 'Choose an ally to replace.' };
    if (item.kind === 'recruit' && run.fighters.some(member => member.card === item.fighter.card)) return { ok: false, why: 'Already recruited.' };
    if (item.kind === 'level' && (!fighter || fighter.level >= D.ECONOMY.maxLevel)) return { ok: false, why: 'Level cap reached.' };
    if (item.kind === 'tier' && (!fighter || fighter.classTier >= D.tierForLevel(D.ECONOMY.maxLevel))) return { ok: false, why: 'Tier cap reached.' };
    run.gold -= item.price;
    item.sold = true;
    if (item.kind === 'heal') restParty(run, 1);
    else if (item.kind === 'recruit') {
      run.fighters.push(item.fighter);
      if (full) run.party = run.party.map(id => id === fighter.id ? item.fighter.id : id);
      else run.party.push(item.fighter.id);
    } else if (item.kind === 'level') {
      E.seed(stopSeed(run, 55));
      E.gainXp(fighter, E.xpToNext(fighter.level) - fighter.xp);
      fighter.classTier = Math.max(fighter.classTier || 1, D.tierForLevel(fighter.level));
    } else if (item.kind === 'tier') fighter.classTier = (fighter.classTier || 1) + 1;
    else wear(run, fighterId || run.heroId, item);
    run.phase = 'room';
    run.room.used = true;
    return { ok: true, item };
  }

  /** What buying an item would do: the real purchase on a copy of the run, so it always matches. Gold is not checked. */
  function previewBuy(run, itemId, fighterId) {
    const copy = JSON.parse(JSON.stringify(run));
    const item = (copy.shop || openShop(copy)).find(x => x.id === itemId);
    if (item) copy.gold = Math.max(copy.gold, item.price);
    return { ...buy(copy, itemId, fighterId), run: copy };
  }

  function healStarter(run, amount) {
    const c = living(run).find(f => f.id === run.heroId);
    if (!amount || !c || c.hp == null) return;
    const maxHp = E.charStats(c).maxHp;
    c.hp = Math.min(maxHp, c.hp + (run.pactRules === 2 ? Math.round(maxHp * amount / 100) : amount));
  }

  function preparePacts(run, units) {
    const hero = units.find(u => u.charId === run.heroId);
    if (!hero) return;
    const p = run.pacts, kind = currentKind(run);
    if (hero.abyssPactsPrepared) return;
    hero.abyssPactsPrepared = true;
    const atk = p[kind + 'Atk'] || 0, def = p[kind + 'Def'] || 0;
    hero.atk += run.pactRules === 2 ? Math.round(hero.atk * atk / 100) : atk;
    hero.def += run.pactRules === 2 ? Math.round(hero.def * def / 100) : def;
    if (kind === 'boss') hero.critStrikes += p.crit || 0;
    if (p.revive) hero.abyssRevive = p.revive;
  }

  function leaveShop(run) {
    if (run.room.resolved) return run;
    healStarter(run, run.pacts.rest);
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
    const salt = run.room.crossing?.awaitingContinue && run.room.crossing.recruit ? 300 + crossingCount(run) * 3 : 61;
    const rng = rngFrom(stopSeed(run, salt));
    E.seed(stopSeed(run, salt + 1));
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
    const crossingRecruit = run.room.crossing?.awaitingContinue && run.room.crossing.recruit;
    if (isCurrentResolved(run) && !crossingRecruit) return run;
    const offer = offerRecruit(run);
    const ally = offer.fighter;
    if (run.party.length < A().partyMax) run.party.push(ally.id);
    else {
      const swappable = run.party.filter(id => id !== run.heroId);
      const out = (replaceId && swappable.includes(replaceId)) ? replaceId : (swappable[swappable.length - 1] || run.party[run.party.length - 1]);
      run.party = run.party.map(id => id === out ? ally.id : id);
    }
    if (!run.fighters.some(c => c.id === ally.id)) run.fighters.push(ally);
    run.recruit = null;
    if (crossingRecruit) acknowledgeCrossing(run);
    else resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  function skipRecruit(run) {
    if (run.room.crossing?.awaitingContinue && run.room.crossing.recruit) {
      acknowledgeCrossing(run);
      return run;
    }
    if (isCurrentResolved(run)) return run;
    run.recruit = null;
    resolveCurrent(run);
    return run;
  }

  function takeCache(run) {
    if (currentKind(run) !== 'loot' || isCurrentResolved(run)) return run;
    run.gold += goldReward('loot', run.depth) + (run.pacts.cache || 0);
    run.room.used = true;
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
      const amount = upgradeAmount(run, stat);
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
    if (isCurrentResolved(run)) return run;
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
      amount: upgradeAmount(run, stat),
      settled: false,
      result: null,
    };
    return run.minigame;
  }
  function settleMinigame(run, tier, fighterId) {
    const mg = openMinigame(run);
    if (mg.settled) return mg.result;
    const rewards = A().minigame?.rewards || [{ tier: 0, label: 'Nice Try', gold: 14, heal: 0, boost: false }];
    const i = Math.max(0, Math.min(rewards.length - 1, tier | 0));
    const rw = rewards[i];
    run.gold += rw.gold || 0;
    if (rw.heal > 0) restParty(run, rw.heal);
    if (rw.boost) wear(run, fighterId || run.heroId, { kind: 'upgrade', stat: mg.stat, amount: mg.amount });
    mg.settled = true;
    mg.result = { tier: i, label: rw.label, gold: rw.gold || 0, heal: rw.heal || 0, boost: rw.boost ? { stat: mg.stat, amount: mg.amount } : null };
    resolveCurrent(run);
    run.phase = 'room';
    return mg.result;
  }

  /** Abyssal Altar: trade HP or gold for permanent power, or walk away safely. */
  function openShrine(run) {
    if (run.shrine) return run.shrine;
    const S = A().shrine || { bloodHpShare: 0.25, bloodAtk: 0.14, bloodDef: 0.1, tributeGold: 30, tributeHp: 0.14 };
    run.shrine = {
      bloodHpShare: S.bloodHpShare,
      bloodAtk: boostAmount(run, 'atk', S.bloodAtk),
      bloodDef: boostAmount(run, 'def', S.bloodDef),
      tributeGold: S.tributeGold,
      tributeHp: boostAmount(run, 'hp', S.tributeHp),
      used: false,
    };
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

  /** Final Layer Midpoint Sanctuary (Floors 97 & 99): full party heal + distinct seeded random Mythic Boon. */
  function rollBoon(run) {
    if (run.boon) return run.boon;
    const pool = A().boons || [];
    if (!pool.length) return null;
    const used = new Set();
    for (const bnf of (A().boonFloors || [96, 98])) {
      if (bnf >= run.depth) break;
      const prevRng = rngFrom(roomSeed(run.seed, bnf, 131));
      const availPrev = pool.filter(x => !used.has(x.id));
      const prevPick = prevRng.pick(availPrev.length ? availPrev : pool);
      if (prevPick) used.add(prevPick.id);
    }
    const rng = rngFrom(stopSeed(run, 131));
    const avail = pool.filter(x => !used.has(x.id));
    const picked = rng.pick(avail.length ? avail : pool);
    const gear = picked.gearKind ? { kind: picked.gearKind, name: rollRelic(rng, picked.gearKind, 7) } : null;
    const partyBoost = Object.fromEntries(Object.entries(picked.partyBoost || {}).map(([stat, share]) => [stat, boostAmount(run, stat, share)]));
    run.boon = {
      id: picked.id,
      icon: picked.icon,
      name: picked.name,
      tag: picked.tag,
      desc: picked.desc.replace(/\{(atk|def|hp)\}/g, (_, stat) => partyBoost[stat] || 0),
      partyBoost,
      gold: picked.gold || 0,
      levels: picked.levels || 0,
      gear: gear && gear.name ? gear : null,
      rolled: false,
    };
    return run.boon;
  }

  function claimBoon(run, fighterId) {
    const b = rollBoon(run);
    if (!b) { resolveCurrent(run); run.phase = 'room'; return run; }
    // Every Floor 99 boon revives & fully heals the party before Floor 100
    restParty(run, 1);
    run.gold += b.gold || 0;
    for (const c of partyOf(run)) {
      c.hp = null;
      if (b.partyBoost) {
        for (const stat of ['atk', 'def', 'hp']) {
          if (b.partyBoost[stat]) wear(run, c.id, { kind: 'upgrade', stat, amount: b.partyBoost[stat] });
        }
      }
      if (b.levels > 0) {
        c.level = (c.level || 1) + b.levels;
        c.classTier = Math.max(c.classTier || 1, D.tierForLevel(c.level));
        while (c.pendingChoices?.length) {
          const slot = c.pendingChoices[0], choice = E.standardChoices(c, slot)[0];
          if (!choice || !E.chooseStandardMove(c, slot, choice.type || choice.element)) break;
        }
      }
    }
    if (b.gear) wear(run, fighterId || run.heroId, b.gear);
    run.boon = null;
    resolveCurrent(run);
    run.phase = 'room';
    return run;
  }

  /** Layer Completion Awards: applied when claiming the completion screen after Floors 12, 24..84, or 98. */
  function claimLayerReward(run, fighterId, offer) {
    const rw = run.layerReward;
    if (!rw) return { reveal: null, depth: run.depth, nextLayer: layerIdxOf(run.depth) };
    run.gold += rw.gold || 0;
    restParty(run, 1);
    for (const c of partyOf(run)) {
      c.hp = null;
      if (rw.atk) wear(run, c.id, { kind: 'upgrade', stat: 'atk', amount: rw.atk });
      if (rw.def) wear(run, c.id, { kind: 'upgrade', stat: 'def', amount: rw.def });
      if (rw.hp) wear(run, c.id, { kind: 'upgrade', stat: 'hp', amount: rw.hp });
    }
    if (offer) wear(run, fighterId || run.heroId, offer);
    run.clearedLayers = Array.isArray(run.clearedLayers) ? run.clearedLayers : [];
    if (!run.clearedLayers.includes(rw.layerIndex)) run.clearedLayers.push(rw.layerIndex);
    if (rw.reveal === 'layers') run.layer1Revealed = true;
    if (rw.reveal === 'finale') run.finaleRevealed = true;
    const reveal = rw.reveal || null;
    const fromLayer = rw.layerIndex;
    resolveCurrent(run);
    run.layerReward = null;
    run.offers = null;
    // Stay on the cleared boss so the crossing before the next floor can still roll.
    run.phase = 'room';
    return { reveal, fromLayer, nextLayer: layerIdxOf(Math.min(run.rooms.length - 1, run.depth + 1)), depth: run.depth };
  }

  /** After a battle. `snapshot` is [{id, hp, level, xp, moves, equipped, bonus, gear}]. */
  function finishFight(run, win, snapshot, crossingFight = false) {
    if (run.phase !== 'room') return run;
    if (crossingFight) {
      if (!run.room.crossing?.awaitingContinue || !run.room.crossing.fight) return run;
      acknowledgeCrossing(run);
    } else if (run.room.used || run.room.resolved) return run;
    for (const row of snapshot || []) {
      const c = run.fighters.find(f => f.id === row.id);
      if (!c) continue;
      c.hp = row.hp;
      c.level = row.level; c.xp = row.xp;
      if (row.moves) c.moves = row.moves;
      if (row.equipped) c.equipped = row.equipped;
      if (row.bonus) c.bonus = row.bonus;
      if (row.gear) c.gear = row.gear;
      c.classTier = Math.max(c.classTier || 1, D.tierForLevel(c.level));
    }
    if (!win || !living(run).length) {
      run.phase = 'over';
      return run;
    }
    if (crossingFight) return run;
    const kind = currentKind(run);
    healStarter(run, (run.pacts.heal || 0) + (kind === 'elite' ? run.pacts.feast || 0 : 0));
    run.gold += goldReward(kind, run.depth) + (run.pacts.bounty || 0);
    run.room.resolved = false;
    run.room.used = true;
    const map = roomMap(run);
    if (map.foes[0]) { run.room.x = map.foes[0].x; run.room.y = map.foes[0].y; }

    const prof = bossProfile(run.depth);
    if (kind === 'boss' && prof?.trueFinal) {
      resolveCurrent(run);
      run.cleared = run.rooms.length;
      run.won = true;
      run.trueVictory = true;
      run.phase = 'won';
      return run;
    }
    if (kind === 'boss' && prof?.layerClear) {
      const layer = layerOf(run.depth);
      const aw = layer.award || { trophy: `Layer ${layer.num} Cleared`, gold: 120, boost: 0.08, note: 'Layer cleared!' };
      run.offers = buildLayerOffers(run);
      run.layerReward = {
        depth: run.depth,
        floor: run.depth + 1,
        layerIndex: layer.index,
        layerNum: layer.num,
        layerName: layer.name,
        bossTitle: prof.title,
        trophy: aw.trophy,
        gold: aw.gold,
        atk: boostAmount(run, 'atk', aw.boost),
        def: boostAmount(run, 'def', aw.boost),
        hp: boostAmount(run, 'hp', aw.boost),
        note: aw.note,
        reveal: prof.reveal || null,
      };
      run.phase = 'layerClear';
      return run;
    }
    return offerLoot(run, kind !== 'fight');
  }

  function encounter(run, crossingFight = false) {
    if (crossingFight) {
      const rng = rngFrom(roomSeed(run.seed, run.depth, 9700 + crossingCount(run)));
      const cfg = A().crossingFight;
      const level = Math.max(1, foeLevel(run.depth, 'fight') - cfg.levelOffset);
      const card = rng.pick(fighters().filter(c => c.t <= Math.min(7, 3 + layerIdxOf(run.depth))));
      return { kind: 'crossing', level, foes: [{ card: card.n, level }], hpMult: cfg.hpMult, title: '⚔ Sparring patrol' };
    }
    const kind = run.rooms[run.depth];
    const foes = roomFoes(run);
    const prof = kind === 'boss' ? bossProfile(run.depth) : null;
    const hpMult = prof?.hpMult || A().hpMult[kind] || A().hpMult.fight;
    const mechanics = foes[0]?.mechanics?.slice() || [];
    const floorNum = run.depth + 1;
    const title = kind === 'boss' && prof
      ? `${prof.trueFinal ? '☠️' : '👑'} Floor ${floorNum} ${prof.trueFinal ? 'True Final Boss' : 'Boss'} · ${prof.title}`
      : `${A().kinds[kind].icon} ${A().kinds[kind].name} · Floor ${floorNum}`;
    return {
      kind,
      level: foes[0].level,
      foes,
      hpMult,
      mechanics,
      desc: prof?.desc || '',
      bossTitle: prof?.title || null,
      trueFinal: !!prof?.trueFinal,
      layerClear: !!prof?.layerClear,
      title,
    };
  }

  function zoneOf(depth) {
    const zones = A().zones || [];
    if (depth < (A().layer1Rooms || 12)) {
      return zones.find(z => depth >= z.from && depth <= z.to) || zones[zones.length - 1] || { id: 'ruin', name: 'Ruin Shaft', from: 0, to: 3 };
    }
    const l = layerOf(depth);
    return { id: l.id, name: l.name, from: l.from, to: l.to };
  }

  /** Deepest Layer 1 sub-stratum index (0..2) unveiled so far. */
  function revealedZoneIdx(run) {
    const zones = A().zones || [];
    if (!zones.length || !run) return 0;
    const l1Max = (A().layer1Rooms || 12) - 1;
    const reached = Math.min(l1Max, (run.depth || 0) + (run.room?.resolved ? 1 : 0));
    const idx = zones.findIndex(z => reached >= z.from && reached <= z.to);
    return idx >= 0 ? idx : zones.length - 1;
  }

  /** Highest 0-based floor depth currently revealed (3 -> 7 -> 11 on Layer 1; active layer end on Layers 2-8; 99 in Final Layer). */
  function revealedDepth(run) {
    if (!run) return 3;
    const l1 = A().layer1Rooms || 12;
    const main = A().mainRooms || 94;
    const maxIdx = Math.max(0, (run.rooms?.length || A().rooms) - 1);
    if (run.finaleRevealed || (run.depth || 0) >= main) return maxIdx;
    if (!run.layer1Revealed && (run.depth || 0) < l1) {
      const zones = A().zones || [];
      const z = zones[revealedZoneIdx(run)];
      return z ? z.to : l1 - 1;
    }
    const reached = Math.min(main - 1, (run.depth || 0) + (run.room?.resolved ? 1 : 0));
    return layerOf(reached).to;
  }

  function isFloorRevealed(run, depth) {
    return depth <= revealedDepth(run);
  }

  /** Pure preview of any floor so the point map can show real foes, allies, boons and boss sprites. */
  function floorPreview(run, depth) {
    const kind = run.rooms[depth];
    const mystery = isMystery(run, depth);
    const level = foeLevel(depth, kind);
    const zone = zoneOf(depth);
    const layer = layerOf(depth);
    const prof = kind === 'boss' ? bossProfile(depth) : null;
    let foes = [], lead = null;
    if (!mystery && (kind === 'fight' || kind === 'elite' || kind === 'boss')) {
      foes = roomFoes({ seed: run.seed, rooms: run.rooms, depth });
      const card = foes[0] && E.findCard(foes[0].card);
      if (card) lead = { name: E.cardName(card), card: card.n, universe: card.u, cls: card.c };
    } else if (!mystery && kind === 'recruit') {
      if (depth === run.depth && run.recruit?.fighter) lead = run.recruit.fighter;
      else {
        const rng = rngFrom(roomSeed(run.seed, depth, 61));
        const taken = new Set((run.fighters || []).map(c => c.card));
        let pool = fighters().filter(c => !taken.has(c.n));
        if (!pool.length) pool = fighters();
        const card = pool.length ? rng.pick(pool) : null;
        if (card) lead = { name: E.cardName(card), card: card.n, universe: card.u, cls: card.c };
      }
    }
    return {
      depth, kind, mystery, level, zone, layer, foes, lead,
      mechanics: prof ? prof.mechanics.slice() : [],
      bossTitle: prof?.title || null,
      trueFinal: !!prof?.trueFinal,
    };
  }

  function migrate(saved) {
    if (saved.v === 1) {
      // A resolved v1 room already pointed at the following major stop.
      if (saved.room.resolved) saved.room.crossing = { skipped: true };
      saved.earned = 0;
      saved.v = 2;
    }
    if (saved.v === 2) {
      saved.pacts = {};
      saved.v = 3;
    }
    // Old crossings were already acknowledged. Never replay their rewards.
    if (saved.v === 3) saved.v = 4;
    if (saved.v === 4) {
      const receipt = saved.room.crossing;
      saved.room.crossingCount = receipt?.skipped ? A().crossingStops
        : receipt && !receipt.awaitingContinue ? 1 : 0;
      saved.v = 5;
    }
    if (saved.v === 5) saved.v = 6;
    return saved;
  }
  function restore(saved) {
    if (!saved?.room || ![1, 2, 3, 4, 5, 6].includes(saved.v) || !Array.isArray(saved.rooms) || !saved.fighters?.length) return null;
    migrate(saved);
    // An 18-floor descent from the previous Abyss cannot resume on the 100-floor map.
    if (saved.rooms.length !== (A().rooms || 100)) return null;
    // Original roster: a run saved before the switch takes the new fighter and move names. It only matches old names, so it is safe every load.
    for (const f of saved.fighters) E.adoptOriginalNames(f);
    if (!saved.pacts || typeof saved.pacts !== 'object') saved.pacts = {};
    if (saved.earned == null) saved.earned = 0;
    if (saved.locked == null) saved.locked = saved.phase !== 'build';
    if (!Array.isArray(saved.revealed) || saved.revealed.length !== saved.rooms.length) {
      saved.revealed = saved.rooms.map(() => true);
    }
    if (saved.layer1Revealed == null) saved.layer1Revealed = (saved.depth || 0) >= (A().layer1Rooms || 12);
    if (saved.finaleRevealed == null) saved.finaleRevealed = (saved.depth || 0) >= (A().mainRooms || 94);
    if (!Array.isArray(saved.clearedLayers)) saved.clearedLayers = [];
    if (saved.trueVictory == null) saved.trueVictory = false;
    return saved;
  }

  root.AVAbyss = {
    prerequisites, preparePacts, rerollLoot, profile, bank, purchase, pending, crossing, crossingCount, rollCrossing, acknowledgeCrossing,
    WALL, FLOOR, ROCK, newRun, rollChoices, selectChoice, reroll, begin, roomMap, roomFoes, encounter, step, walkTo, pathTo,
    nearFeature, tryExit, autoCross, currentKind, isCurrentResolved, isMystery, revealFloor,
    offerLoot, applyOffer, skipLoot, openShop, buy, previewBuy, leaveShop, useRest,
    offerRecruit, takeRecruit, skipRecruit, takeCache,
    offerSummons, takeSummon, skipSummon, rollFind, claimFind, openMinigame, settleMinigame, openShrine, useShrine,
    rollBoon, claimBoon, claimLayerReward,
    finishFight, partyOf, living, restore,
    planRooms, planRevealed, rollBuild, foeLevel, tile, open, zoneOf, layerOf, layerIdxOf,
    isBossFloor, bossProfile, darknessAt, lightRadiusAt, visibleTotal, upgradeAmount, boostAmount, rollRelic, goldReward,
    revealedZoneIdx, revealedDepth, isFloorRevealed, floorPreview,
  };
})(typeof window !== 'undefined' ? window : globalThis);
