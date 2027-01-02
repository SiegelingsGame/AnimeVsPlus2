/* ANIME VS+ Adventure — character model and battle engine.
 * Pure logic, no DOM. Works in the browser (window.AVEngine) and in Node (globalThis.AVEngine).
 * The damage pipeline follows card_class.damage_cal from the Discord version:
 *   move AP × engagement (ATK ÷ DEF on D.ENGAGEMENT.curve) -> 5% variance -> d20 hit roll (+speed accuracy/evasion) ->
 *   element bonuses -> affinities -> protections (barrier, parry, shield) -> element effects.
 */
(function (root) {
  'use strict';
  const D = root.AVData;
  const { COST, ELEMENTS, ENHANCERS, CLASSES } = D;

  // ---- Randomness: every game-logic roll goes through random() so battles can be replayed from a seed.
  // mulberry32: tiny 32-bit generator, easy to port exactly (Godot: GDScript port of the same function,
  // not RandomNumberGenerator, so seeded web and Godot runs match roll for roll).
  const mulberry32 = s => { s >>>= 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  let rngSeed = 0, random = null;
  /** Reseed the battle RNG. No argument picks a random seed (normal play). Returns the seed in use. */
  function seed(n) {
    rngSeed = (n === undefined || n === null ? Math.floor(Math.random() * 4294967296) : Number(n)) >>> 0;
    random = mulberry32(rngSeed);
    return rngSeed;
  }
  seed();
  const rand = (a, b) => a + random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const chance = p => random() < p;
  const pick = arr => arr[Math.floor(random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // IDs use their own stream so creating units or moves never shifts the battle rolls.
  let uid = 0;
  const idRandom = mulberry32(Math.floor(Math.random() * 4294967296));
  const newId = p => `${p}${Date.now().toString(36)}${(uid++).toString(36)}${Math.floor(idRandom() * 1e4).toString(36)}`;

  // =====================================================================
  //  Characters (persistent, saved)
  // =====================================================================
  function xpToNext(level) { return 100 + 45 * level; }
  /** XP one beaten foe is worth. */
  const foeXp = (level, boss) => (30 + level * 22) * (boss ? 3 : 1);

  // ---- Original roster (docs/ORIGINAL_WORLDS.md, docs/ORIGINAL_ROSTER_SWITCH.md) ----
  // js/original_roster_data.js gives every borrowed card an original name and move names. They are laid over AVVS.cards
  // once, here, the first time the cards are read. A card's `n` and `u` stay as they were: they are its id, and saves,
  // sprites, missions, Abyss floors and traits all look cards up by them. What a player reads is `dn` (name), `dw` (world),
  // `dch` (chapter) and the move names; `om` keeps the old move names so saves can be moved across. No stat is touched.
  const ROSTER_SLOTS = ['basic', 'special', 'ultimate', 'enhancer'];
  function applyOriginalRoster() {
    const v = root.AVVS, R = root.AVOriginalRoster;
    if (!v || !R || v.originalRoster === R.v) return !!(v && v.originalRoster);
    for (const c of v.cards) {
      const r = R.cards[c.n + '|' + c.u];
      if (!r || c.dn) continue;
      c.dn = r[0]; c.om = [c.m[0][0], c.m[1][0], c.m[2][0], c.e ? c.e[0] : null];
      for (let i = 0; i < 3; i++) c.m[i][0] = r[i + 1];
      if (c.e && r[4]) c.e[0] = r[4];
      const w = R.worlds[c.u]; if (w) { c.dw = w[0]; c.dch = w[1]; }
    }
    v.originalRoster = R.v;
    return true;
  }
  const VS = () => { if (root.AVOriginalRoster) applyOriginalRoster(); return root.AVVS || null; };
  applyOriginalRoster(); // in the browser the data is already loaded, so code that reads AVVS.cards directly sees the names too
  const KIND = { basic: 'BASIC', special: 'SPECIAL', ultimate: 'ULTIMATE' };
  let armIdx = null;
  /** Arms grouped by "KIND|ELEMENT" (attack arms are the game's move pool). */
  function armPool(slot, element) {
    if (!VS()) return [];
    // placeholder records (D.HIDDEN_ARMS) are never handed out
    if (!armIdx) { armIdx = {}; for (const a of VS().arms) if (!(D.HIDDEN_ARMS || []).includes(a.n)) (armIdx[a.k + '|' + a.e] = armIdx[a.k + '|' + a.e] || []).push(a); }
    return armIdx[KIND[slot] + '|' + element] || [];
  }
  /** A move built from an arm record: AP follows the level curve, scaled by how strong the arm is. */
  function moveFromArm(a, level, id = newId('m')) {
    const slot = a.k.toLowerCase();
    const ratio = a.relic ? a.v / VS().medians.arm[a.k] : clamp(a.v / VS().medians.arm[a.k], 0.85, 1.2);
    return { id, slot, name: a.n, element: a.e, ap: Math.round(D.moveAP(slot, level) * ratio), learnedAt: level, universe: a.u, arm: true };
  }
  // Abyss catalog Arms are stable replacements, without Adventure training state.
  function abyssArmMove(ch, arm) {
    const slot = arm?.k?.toLowerCase();
    if (!Object.hasOwn(KIND, slot) || !Object.hasOwn(ELEMENTS, arm.e) || !slotUnlocked(ch, slot)) return null;
    return { ...moveFromArm(arm, growthLevels(ch).tech, 'abyss-arm:' + arm.n), abyssArm: true };
  }
  /** A class's signature name for a standard move (D.CLASS_MOVE_NAMES), or null. */
  function classMoveName(cls, slot, element) { return (cls && D.CLASS_MOVE_NAMES && D.CLASS_MOVE_NAMES[cls]?.[slot]?.[element]) || null; }
  /** cls: when given (a created fighter's standard Basic / Special / Ultimate), the move takes its class's signature
   *  name for that element if it is free; otherwise it comes from the VS+ move pool. */
  function generateAttackMove(slot, element, level, known, universe, cls) {
    if (element === 'DRACONIC' && slot !== 'ultimate') element = 'FIRE';
    const knownNames = new Set((known || []).map(m => m.name));
    const sig = classMoveName(cls, slot, element);
    if (sig && !knownNames.has(sig)) return { id: newId('m'), slot, name: sig, element, ap: Math.round(D.moveAP(slot, level) * rand(0.96, 1.04)), learnedAt: level, signature: true };
    const pool = armPool(slot, element).filter(a => !knownNames.has(a.n));
    if (pool.length) {
      // an Unbound fighter has no universe of its own to favour
      const own = universe && universe !== 'Unbound' ? pool.filter(a => a.u === universe) : [];
      const a = own.length && chance(0.6) ? pick(own) : pick(pool);
      const m = moveFromArm(a, level); m.ap = Math.round(m.ap * rand(0.96, 1.04)); return m;
    }
    const tierIdx = slot === 'basic' ? 0 : slot === 'special' ? 1 : 2;
    const names = (D.MOVE_NAMES[element] || [[], [], []])[tierIdx];
    const free = names.filter(n => !knownNames.has(n));
    const base = free.length ? pick(free) : `${pick(names) || element} +${level}`;
    const ap = Math.round(D.moveAP(slot, level) * rand(0.92, 1.08));
    return { id: newId('m'), slot, name: base, element, ap, learnedAt: level };
  }

  /** cls: a class enhancer picked by that class takes the class's own name (D.CLASS_ENHANCER_NAMES) when free. */
  function generateEnhancer(type, level, known, cls) {
    const knownNames = new Set((known || []).map(m => m.name));
    const sig = cls && D.CLASS_ENHANCER_NAMES && D.CLASS_ENHANCER_NAMES[cls]?.[type];
    if (sig && !knownNames.has(sig)) return { id: newId('m'), slot: 'enhancer', name: sig, type, ap: ENHANCERS[type].ap(level), learnedAt: level, signature: true };
    const names = D.ENHANCER_NAMES[type] || [type];
    const free = names.filter(n => !knownNames.has(n));
    const name = free.length ? pick(free) : `${pick(names)} +${level}`;
    return { id: newId('m'), slot: 'enhancer', name, type, ap: ENHANCERS[type].ap(level), learnedAt: level };
  }

  /**
   * Shop / Dojo stock: a random *actual* attack arm from the VS+ database (not a generic
   * slot+element roll). Falls back to generateAttackMove only if the arm table is empty.
   * opts: { slot?, slots?, elements?, known?, universe? }
   */
  function generateShopMove(level, opts = {}) {
    const slot = opts.slot || pick(opts.slots || ['basic', 'special', 'ultimate']);
    if (slot === 'enhancer') {
      return generateEnhancer(pick(opts.enhancers || D.COMMON_ENHANCERS), level, opts.known);
    }
    if (!VS()) return generateAttackMove(slot, pick(opts.elements || D.PLAYABLE_ELEMENTS), level, opts.known, opts.universe);
    const kind = KIND[slot];
    const knownNames = new Set((opts.known || []).map(m => m.name));
    const els = opts.elements && opts.elements.length ? new Set(opts.elements) : null;
    let pool = VS().arms.filter(a => a.k === kind && a.av !== false && D.ELEMENTS[a.e] && !knownNames.has(a.n));
    if (els) {
      const narrowed = pool.filter(a => els.has(a.e));
      if (narrowed.length) pool = narrowed;
    }
    if (opts.universe) {
      const own = pool.filter(a => a.u === opts.universe);
      if (own.length && chance(0.35)) pool = own;
    }
    if (!pool.length) {
      const el = pick(opts.elements || D.PLAYABLE_ELEMENTS);
      return generateAttackMove(slot, el === 'DRACONIC' && slot !== 'ultimate' ? 'FIRE' : el, level, opts.known, opts.universe);
    }
    return moveFromArm(pick(pool), level);
  }

  /**
   * Gold cost for a shop/Dojo move. Scales with slot tier and the move's AP so strong
   * Ultimates are the most expensive listings.
   */
  function moveShopPrice(m) {
    const slotBase = { basic: 30, special: 70, ultimate: 160, enhancer: 90 }[m.slot] || 50;
    const apMul = { basic: 0.45, special: 0.55, ultimate: 0.7, enhancer: 0.5 }[m.slot] || 0.5;
    return Math.max(20, Math.round(slotBase + (m.ap || 0) * apMul));
  }

  function createCharacter({ name, cls, element, level = 1, isHero = false, recruitId = null, enhancer = null, universe = 'Unbound', card = null, gear = null, moves = null }) {
    const unboundStarter = isHero && !card;
    if (unboundStarter) universe = 'Unbound';
    const ch = { id: newId('c'), name, cls, element, level: 1, xp: 0, moves: [], equipped: {}, isHero, recruitId, universe, gear: gear || { title: null, arm: null, pet: null }, growth: { pts: { atk: 0, def: 0, spd: 0, tech: 0, enh: 0 }, plan: D.GROWTH.defaultPlan } };
    if (unboundStarter) ch.unboundStarter = true;
    if (card) applyCardTemplate(ch, card);
    else if (moves) ch.cardMoves = { basic: moves.basic, special: moves.special, ultimate: moves.ultimate, enhancer: moves.enhancer || null }; // a recruit's own signature moves (RECRUITS[id].moves): [name, AP or null, element]
    else ch.affinity = newAffinity(); // created characters earn their affinities in play
    learnMove(ch, cardMove(ch, 'basic', 1) || generateAttackMove('basic', element, 1, ch.moves, universe, ch.cls), true);
    ch._preferredEnhancer = enhancer || (ch.cardMoves && ch.cardMoves.enhancer ? ch.cardMoves.enhancer[1] : null) || pick(D.CLASS_ENHANCERS[ch.cls] || D.COMMON_ENHANCERS);
    for (let l = 2; l <= level; l++) levelUp(ch, true);
    return ch;
  }

  /** A recruit's own clothes, if they wear any: RECRUITS[id].look, or their world's `dressed` row (js/five_worlds_data.js). Plain data or null. */
  function recruitLook(id) {
    const def = D.RECRUITS[id]; if (!def) return null;
    const worlds = (root.AVFiveWorldData && root.AVFiveWorldData.worlds) || [], w = def.world && worlds.find(x => x.key === def.world);
    return def.look || (w && w.dressed && w.dressed[def.name]) || null;
  }
  /** A recruit's trait as AVTraits names it: RECRUITS rows hold the tuning key ('linkChain'), the trait table its name ('Link Chain'). Null if there is none. */
  function recruitTrait(id) {
    const key = D.RECRUITS[id] && D.RECRUITS[id].trait, all = (root.AVTraits && root.AVTraits.NEW_TRAITS) || {};
    return (key && Object.keys(all).find(name => name.replace(/\s+/g, '').toLowerCase() === key.toLowerCase())) || null;
  }
  /**
   * A recruit as the player's hero (Select A Premade, AVData.PREMADES.source 'recruits'): built like a recruit who joins
   * (own class, element, signature moves, sprite and clothes), at o.level (default PREMADE_LEVEL) with o.gear. `recruitId` stays,
   * so their look, partner summon and story resolve. The trait is stored under its AVTraits name, so it works in battle.
   */
  function heroFromRecruit(id, o = {}) {
    const def = D.RECRUITS[id]; if (!def) return null;
    // not `isHero` while it is built: that is the Unbound starter's path (no world, move trees from level 1)
    const ch = createCharacter({ name: o.name || def.name, cls: def.cls, element: def.element, level: o.level || D.PREMADE_LEVEL, recruitId: id,
      universe: def.universe || 'Unbound', gear: o.gear || null, moves: def.moves || null });
    ch.isHero = true;
    const trait = recruitTrait(id), look = recruitLook(id);
    if (trait) ch.testTrait = trait;
    if (def.sprite) ch.sprite = def.sprite;
    if (look) { ch.look = JSON.parse(JSON.stringify(look)); ch.spriteMode = 'custom'; }
    return ch;
  }

  // ---------------- Cards (ANIME VS+ database presets) ----------------
  const SLOT_IDX = { basic: 0, special: 1, ultimate: 2 };
  const cardCache = {};
  /** Card by name; boss and Abyss records sometimes use short names ("Madara" → "Madara Uchiha"). */
  function findCard(name) {
    if (!VS() || !name) return null;
    if (name in cardCache) return cardCache[name];
    const cs = VS().cards, low = name.toLowerCase().trim();
    const c = cs.find(x => x.n === name) || cs.find(x => x.dn === name) || cs.find(x => x.n.toLowerCase() === low)
      || cs.find(x => x.n.toLowerCase().startsWith(low + ' ')) || cs.find(x => x.n.toLowerCase().endsWith(' ' + low))
      || cs.find(x => x.n.toLowerCase().includes(low)) || null;
    return (cardCache[name] = c);
  }
  /** A card by its id: its old name, and its old universe when two cards share a name. */
  function cardById(name, universe) {
    if (!VS() || !name) return null;
    const cs = VS().cards;
    return (universe && cs.find(x => x.n === name && x.u === universe)) || cs.find(x => x.n === name) || null;
  }
  /** The name a player reads for a card (or a card id): the original one when the roster is loaded. */
  function cardName(card, universe) {
    const c = typeof card === 'string' ? cardById(card, universe) : card;
    return c ? c.dn || c.n : (typeof card === 'string' ? card : '');
  }
  // Universe keys read as chapters through D.universeName (js/data.js).
  const universeLabel = u => D.universeName(u);
  /** Save migration: a fighter or battle unit made from a card takes the card's original name and move names.
   *  A name the player typed is kept. Moves are matched by slot and old name, so taught and generated moves stay. */
  function adoptOriginalNames(ch) {
    const card = ch && ch.card && cardById(ch.card, ch.universe);
    if (!card || !card.dn || !card.om) return false;
    const now = i => (i === 3 ? card.e && card.e[0] : card.m[i][0]);
    if (ch.name === card.n) ch.name = card.dn;
    if (ch.cardMoves) ROSTER_SLOTS.forEach((slot, i) => { const cm = ch.cardMoves[slot]; if (cm && cm[0] === card.om[i] && now(i)) cm[0] = now(i); });
    const list = Array.isArray(ch.moves) ? ch.moves : Object.values(ch.moves || {});
    for (const m of list) { const i = m ? ROSTER_SLOTS.indexOf(m.slot) : -1; if (i >= 0 && m.signature && m.name === card.om[i] && now(i)) m.name = now(i); }
    return true;
  }
  /** Abyss-only gear (D.ABYSS.relics): the name's prefix is its quality, so the record is rebuilt from the table. */
  function abyssRelic(kind, name) {
    const R = D.ABYSS?.relics;
    if (!R || typeof name !== 'string') return null;
    for (const q of R.qualities) {
      const base = name.startsWith(q.prefix) && R[kind].find(r => q.prefix + r.n === name);
      if (!base) continue;
      const rec = { n: name, u: R.universe, relic: q.id, layer: base.layer };
      if (kind === 'title') return { ...rec, a: base.a.map(([ab, p, el]) => [ab, Math.round(p * q.mult), el || null, 0]) };
      if (kind === 'arm') return { ...rec, k: base.k, e: base.e, v: Math.round(VS().medians.arm[base.k] * R.armPower * q.mult) };
      return { ...rec, an: base.an, ty: base.ty, attack: true, p: Math.round((R.petPower + R.petPowerPerLayer * base.layer) * q.mult) };
    }
    return null;
  }
  function findArm(name) { return VS() && name ? VS().arms.find(a => a.n === name) || abyssRelic('arm', name) : null; }
  function findTitle(name) { return VS() && name ? VS().titles.find(a => a.n === name) || abyssRelic('title', name) : null; }
  // Summons built from cards (win spin) live beside VS.pets: plain records, saved in S.cardSummons and re-registered on load.
  const extraPets = {};
  function registerPets(list) { for (const pet of list || []) if (pet && pet.n && !extraPets[pet.n]) extraPets[pet.n] = pet; }
  function findPet(name, chickMode) {
    const pet = VS() && name ? VS().pets.find(a => a.n === name) || extraPets[name] || abyssRelic('pet', name) : null;
    return pet?.n === 'Chick' && chickMode !== 'attack' ? { ...pet, an: 'Healing Chirp', ty: 'HLT' } : pet;
  }
  /** The card's main element: its most used move element. */
  function cardElement(card) {
    const cnt = {}; for (const m of card.m) cnt[m[2]] = (cnt[m[2]] || 0) + 1 + (m === card.m[0] ? 0.5 : 0);
    let best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    if (best === 'DRACONIC') best = 'FIRE';
    return D.ELEMENTS[best] ? best : 'PHYSICAL';
  }
  function cardStatMul(card) {
    const M = VS().medians, t = card.t;
    const r = (k) => clamp(card[k] / (M[k][t] || M[k][Object.keys(M[k])[0]]), 0.8, 1.25);
    return { hp: +r('hp').toFixed(3), atk: +r('atk').toFixed(3), def: +r('def').toFixed(3) };
  }
  /** Copy a card's identity onto a character: class, universe, element, affinities, stats and signature moves. */
  function applyCardTemplate(ch, card) {
    ch.card = card.n; ch.universe = card.u; ch.cls = card.c; ch.element = cardElement(card);
    ch.statMul = cardStatMul(card); ch.spd = card.spd;
    ch.aff = { w: card.w, r: card.r, rp: card.rp, im: card.im, ab: card.ab };
    ch.cardMoves = { basic: card.m[0], special: card.m[1], ultimate: card.m[2], enhancer: card.e };
  }
  /** The card's signature move for a slot, rebuilt at `level`. */
  function cardMove(ch, slot, level) {
    const cm = ch.cardMoves && ch.cardMoves[slot];
    if (!cm) return null;
    if (cm[0] == null) // only the element (or enhancer type) is set in data: the name is generated until the owner gives one
      return slot === 'enhancer' ? generateEnhancer(D.ENHANCERS[cm[1]] ? cm[1] : 'ATK', level, ch.moves, null) : generateAttackMove(slot, cm[2], level, ch.moves, ch.universe, ch.cls);
    if (slot === 'enhancer') { const type = D.ENHANCERS[cm[1]] ? cm[1] : 'ATK'; return { id: newId('m'), slot, name: cm[0], type, ap: ENHANCERS[type].ap(level), learnedAt: level, signature: true }; }
    const t = Math.min(10, Math.max(1, D.tierForLevel(level)));
    const med = VS().medians.ap[SLOT_IDX[slot]];
    const ratio = cm[1] ? clamp(cm[1] / (med[t] || med[Object.keys(med).pop()]), 0.85, 1.25) : 1; // no AP given: the slot's standard power
    const el = cm[2] === 'DRACONIC' && slot !== 'ultimate' ? 'FIRE' : cm[2];
    return { id: newId('m'), slot, name: cm[0], element: el, ap: Math.round(D.moveAP(slot, level) * ratio), learnedAt: level, signature: true };
  }
  /** A new persistent character modeled on a database card. */
  function charFromCard(card, o = {}) {
    return createCharacter({ name: o.name || cardName(card), cls: card.c, element: cardElement(card), level: o.level || 1, isHero: !!o.isHero, recruitId: o.recruitId || null, card, gear: o.gear });
  }

  /**
   * The creature cards a "Select A Premade" tile offers after its people (AVData.PREMADES.creatures[key]): every card of that
   * universe whose sprite sheet is animated (AVSiegelings.animated, read from the sheet data), in card order. Stills have no card.
   */
  function premadeCreatures(key) {
    const cfg = D.PREMADES.creatures && D.PREMADES.creatures[key], v = VS(), A = root.AVSiegelings;
    if (!cfg || !v || !A || D.PREMADES.source !== 'recruits' || !D.PREMADES.worlds.includes(key)) return [];
    return v.cards.filter(c => c.u === cfg.universe && A.animated(c.n));
  }
  /** How many heroes "Select A Premade" offers on one tile (people and creatures), or on all of them without a key. */
  function premadeHeroCount(key) {
    return key ? D.premadeWorldIds(key).length + premadeCreatures(key).length : D.PREMADES.worlds.reduce((n, k) => n + premadeHeroCount(k), 0);
  }
  /** A card as the player's hero (a creature from Select A Premade): the card's own moves, stats and universe, at o.level (default PREMADE_LEVEL) with o.gear. */
  function heroFromCard(card, o = {}) {
    return card ? charFromCard(card, { name: o.name, isHero: true, level: o.level || D.PREMADE_LEVEL, gear: o.gear }) : null;
  }

  function learnMove(ch, move, autoEquip) {
    ch.moves.push(move);
    if (autoEquip || !ch.equipped[move.slot]) ch.equipped[move.slot] = move.id;
    return move;
  }

  function slotUnlocked(ch, slot) { return ch.level >= D.SLOT_UNLOCK[slot]; }

  function standardChoices(ch, slot, unlocked) {
    if (ch.cardMoves) return [];
    if (slot === 'enhancer') return classEnhancers(ch.cls, unlocked).map(type => ({ type, name: D.CLASS_ENHANCER_NAMES?.[ch.cls]?.[type] || D.ENHANCER_NAMES[type]?.[0] || type }));
    const tree = D.MOVE_TREES[ch.cls];
    if (!tree) return [];
    if (slot === 'special') return Object.entries(tree).map(([element, [name]]) => ({ element, name }));
    if (slot !== 'ultimate') return [];
    const branch = tree[ch.subclass?.element || equippedMove(ch, 'special')?.element] || Object.values(tree)[0];
    return branch[1].map(([element, name]) => ({ element, name }));
  }

  function chooseStandardMove(ch, slot, key, unlocked) {
    if (!slotUnlocked(ch, slot) || ch.pendingChoices?.[0] !== slot) return null;
    const choice = standardChoices(ch, slot, unlocked).find(c => (c.type || c.element) === key);
    if (!choice) return null;
    const { element, type } = choice;
    const learnedAt = D.SLOT_UNLOCK[slot];
    const move = type
      ? generateEnhancer(type, learnedAt, ch.moves, ch.cls)
      : generateAttackMove(slot, element, learnedAt, ch.moves, ch.universe, ch.cls);
    move.standard = true;
    learnMove(ch, move, true);
    if (slot === 'special') {
      ch.subclass = { element, name: choice.name };
      ch.sprite = D.SUBCLASS_SPRITES[ch.cls]?.[element] || ch.sprite;
    }
    else if (slot === 'ultimate') ch.speciality = { element, name: choice.name };
    ch.pendingChoices.shift();
    return move;
  }

  /** Fill slots newly available to characters created before the unlock levels changed. */
  function ensureUnlockedMoves(ch) {
    ch.moves = ch.moves || [];
    ch.equipped = ch.equipped || {};
    ch.pendingChoices = (ch.pendingChoices || []).filter(slot => slotUnlocked(ch, slot));
    const learned = [];
    for (const slot of ['basic', 'enhancer', 'special', 'ultimate']) {
      if (!slotUnlocked(ch, slot) || ch.pendingChoices?.includes(slot)) continue;
      if (equippedMove(ch, slot)) continue;
      let moves = ch.moves.filter(m => m.slot === slot && !D.SLOT_ORDER.some(other => other !== slot && ch.equipped[other] === m.id));
      if (!moves.length) {
        if (ch.isHero && !ch.cardMoves && D.MOVE_TREES[ch.cls] && slot !== 'basic') {
          ch.pendingChoices.push(slot);
          continue;
        }
        const mv = cardMove(ch, slot, D.SLOT_UNLOCK[slot]) || (slot === 'enhancer'
          ? generateEnhancer(ch._preferredEnhancer || pick(D.CLASS_ENHANCERS[ch.cls] || D.COMMON_ENHANCERS), D.SLOT_UNLOCK[slot], ch.moves, ch.cardMoves ? null : ch.cls)
          : generateAttackMove(slot, ch.element, D.SLOT_UNLOCK[slot], ch.moves, ch.universe, ch.cardMoves ? null : ch.cls));
        learned.push(learnMove(ch, mv, true));
        moves = [mv];
      }
      ch.equipped[slot] = moves[0].id;
    }
    ch.pendingChoices.sort((a, b) => D.SLOT_UNLOCK[a] - D.SLOT_UNLOCK[b]);
    return learned;
  }

  /** Enhancers a class may pick at level 2 and train at the Dojo: its two starting ones plus any it has mastered. */
  function classEnhancers(cls, unlocked) {
    return [...new Set([...(D.CLASS_ENHANCERS[cls] || D.COMMON_ENHANCERS), ...((unlocked && unlocked[cls]) || [])])];
  }
  /** Record a battle's enhancer uses for one class. prog = { uses: {cls: {type: n}}, unlocked: {cls: [type]} } (plain,
   *  saved in the player profile). Off-class enhancers used ENHANCER_MASTERY times become unlocked for the class.
   *  Returns { unlocked: [{cls, type}], progress: [{cls, type, uses}] }. */
  function recordEnhancerUses(prog, cls, counts) {
    prog.uses ||= {}; prog.unlocked ||= {};
    const start = D.CLASS_ENHANCERS[cls] || [], done = (prog.unlocked[cls] ||= []), out = { unlocked: [], progress: [] };
    for (const [type, n] of Object.entries(counts || {})) {
      if (!n || !D.ENHANCERS[type] || start.includes(type) || done.includes(type)) continue;
      const uses = (prog.uses[cls] ||= {}); uses[type] = (uses[type] || 0) + n;
      if (uses[type] >= D.ENHANCER_MASTERY) { done.push(type); out.unlocked.push({ cls, type }); }
      else out.progress.push({ cls, type, uses: uses[type] });
    }
    return out;
  }

  /** Level up; returns array of learned moves. */
  function levelUp(ch, silent) {
    ch.level += 1;
    if (ch.growth && ch.growth.plan !== 'manual') autoGrowth(ch);
    const learned = [];
    for (const slot of D.SLOT_ORDER) {
      if (D.SLOT_UNLOCK[slot] === ch.level) {
        if (!ch.cardMoves && D.MOVE_TREES[ch.cls] && (slot !== 'enhancer' || ch.isHero)) {
          if (ch.moves.some(move => move.slot === slot)) continue;
          const pending = ch.pendingChoices ||= [];
          if (!pending.includes(slot)) pending.push(slot);
          if (silent) {
            const choices = standardChoices(ch, slot);
            const choice = choices.find(c => c.type && c.type === ch._preferredEnhancer) || choices[0];
            if (choice) learned.push(chooseStandardMove(ch, slot, choice.type || choice.element));
          }
          continue;
        }
        // New slot unlocked: guaranteed move.
        const mv = cardMove(ch, slot, ch.level) || (slot === 'enhancer'
          ? generateEnhancer(ch._preferredEnhancer || pick(D.CLASS_ENHANCERS[ch.cls] || D.COMMON_ENHANCERS), ch.level, ch.moves)
          : generateAttackMove(slot, ch.element, ch.level, ch.moves, ch.universe));
        learned.push(learnMove(ch, mv, true));
      }
    }
    // Slowly gain moves: every 2nd level learn a new move for an unlocked slot.
    if (!learned.length && ch.level % 2 === 0 && !ch.pendingChoices?.length) {
      const open = D.SLOT_ORDER.filter(s => slotUnlocked(ch, s));
      const slot = pick(open);
      const mv = slot === 'enhancer'
        ? generateEnhancer(pick(D.COMMON_ENHANCERS), ch.level, ch.moves)
        : generateAttackMove(slot, moveElementFor(ch), ch.level, ch.moves, ch.universe);
      learned.push(learnMove(ch, mv, false));
    }
    return learned;
  }

  /** Card characters also learn moves in their signature moves' elements. */
  function moveElementFor(ch) {
    if (!ch.cardMoves || chance(0.5)) return ch.element;
    const el = pick(['basic', 'special', 'ultimate'].map(k => ch.cardMoves[k] ? ch.cardMoves[k][2] : ch.element)); // a slot the row leaves out counts as their own element
    return D.ELEMENTS[el] && el !== 'DRACONIC' ? el : ch.element;
  }

  /** Adds xp; returns {levels: n, learned: [moves]} */
  function gainXp(ch, amount) {
    ch.xp += amount;
    const out = { levels: 0, learned: [] };
    while (ch.xp >= xpToNext(ch.level) && ch.level < D.ECONOMY.maxLevel) {
      ch.xp -= xpToNext(ch.level);
      out.levels++;
      out.learned.push(...levelUp(ch));
    }
    return out;
  }

  // ---- Trainers and essence (prices in D.ECONOMY). The caller pays from its own wallet. ----
  /** Class tier of a roster fighter: trained with the Specialist; fighters from older saves keep their level tier. */
  function classTier(ch) { return ch.classTier || 1; }
  /** Gems for the General trainer to add one level, or null at the level cap. */
  function levelTrainCost(ch) {
    const X = D.ECONOMY;
    return ch.level >= X.maxLevel ? null : Math.round(X.levelGems.base + X.levelGems.perLevel * ch.level);
  }
  /** Train one level: same as levelling up through XP (keeps current XP). Returns learned moves, or null at the cap. */
  function trainLevel(ch) {
    if (levelTrainCost(ch) == null) return null;
    return levelUp(ch);
  }
  /** Next tier's price and level requirement, or null at max tier. */
  function tierTrainInfo(ch) {
    const X = D.ECONOMY, next = classTier(ch) + 1;
    if (next > X.maxTier) return null;
    return { tier: next, gems: X.tierGems[next], level: 1 + X.tierLevelStep * (next - 1) };
  }
  function trainTier(ch) {
    const info = tierTrainInfo(ch);
    if (!info || ch.level < info.level) return false;
    ch.classTier = info.tier;
    return true;
  }
  /** Essence to teach a move (from a scroll or an arm). */
  function teachCost(m) {
    const X = D.ECONOMY;
    return Math.round((X.teachEssence[m.slot] || X.teachEssence.basic) + X.teachPerLevel * (m.learnedAt || 1));
  }
  /** Essence returned by distilling a scroll or a learned move. */
  function distillValue(m) { return Math.max(1, Math.round(teachCost(m) * D.ECONOMY.distillShare)); }
  /** Why a learned move can't be distilled ('equipped' | 'signature' | 'missing'), or null when it can. */
  function distillBlock(ch, id) {
    const m = ch.moves.find(x => x.id === id);
    if (!m) return 'missing';
    if (Object.values(ch.equipped).includes(id)) return 'equipped';
    if (m.signature) return 'signature';
    return null;
  }
  /** Remove a learned move for Essence. Returns the Essence gained (the caller adds it to its wallet), or 0. */
  function distillMove(ch, id) {
    if (distillBlock(ch, id)) return 0;
    const m = ch.moves.find(x => x.id === id);
    ch.moves = ch.moves.filter(x => x.id !== id);
    return distillValue(m);
  }
  /** Essence dropped by a won battle. */
  function battleEssence(ri, boss, rival) {
    const B = D.ECONOMY.battleEssence;
    return B.base + B.perRegion * (ri || 0) + (boss ? B.boss : 0) + (rival ? B.rival : 0);
  }


  // ---------- Field work (pure rules; tables in AVData.WILDLIFE / FIELD / FIELD_ITEMS) ----------
  /** Which tool catches this animal: 'net' (small), 'trap' (medium) or null (large: hunt only). */
  function catchTool(species) { const w = D.WILDLIFE[species]; return !w ? null : w.size === 'small' ? 'net' : w.size === 'medium' ? 'trap' : null; }
  /** Roll a catch with a net or trap. */
  function rollCatch(tool) { return chance(D.FIELD.catchChance[tool] || 0); }
  /** Roll a hunt: null if the animal escapes, else the material / food ids it gives. */
  function rollHunt(species) { const w = D.WILDLIFE[species]; if (!chance(D.FIELD.huntChance)) return null; return w ? w.drops.filter((d, i) => i === 0 || chance(0.6)) : ['meat']; }
  /** Weighted pick of an archaeological find id (FIELD_ITEMS kind 'find'). */
  function rollFind() {
    const list = Object.entries(D.FIELD_ITEMS).filter(([, f]) => f.kind === 'find');
    let r = rand(0, list.reduce((a, [, f]) => a + f.weight, 0));
    for (const [id, f] of list) { r -= f.weight; if (r < 0) return id; }
    return list[0][0];
  }
  /** Level a tool unlocks at in shops, or 0 if it is already available at this level. */
  function toolLockLevel(id, level) { const t = D.TOOLS[id]; return t && level < t.level ? t.level : 0; }
  /** What to tell a player who lacks a tool: which one, what for, and where to get it at this party level. */
  function toolNeed(id, level) {
    const t = D.TOOLS[id], lock = toolLockLevel(id, level);
    return `You need a ${t.name} to ${t.use}. Outfitters (🏯) sell it${lock ? ` once a fighter in your party is Lv ${lock}` : ''}${t.also ? `, or ${t.also}` : ''}.`;
  }
  /** Gold price of a tool; consumables scale with the region multiplier. */
  function toolPrice(id, regionMult = 1) { const t = D.TOOLS[id]; return Math.round(t.gold * (t.consumable ? regionMult : 1)); }
  /** Wood from one chopped tree. */
  function rollWood() { return randInt(D.FIELD.woodPerChop[0], D.FIELD.woodPerChop[1]); }

  // ---- Growth points (tables in D.GROWTH). ch.growth = { pts: { atk, def, spd, tech, enh }, plan }. ----
  // Points earned = level - 1; unspent = earned - spent, so nothing else needs storing or migrating.
  function growthOf(ch) {
    const g = ch.growth || (ch.growth = { pts: {}, plan: D.GROWTH.defaultPlan });
    for (const k of D.GROWTH.order) g.pts[k] = g.pts[k] || 0;
    if (!D.GROWTH.plans[g.plan]) g.plan = D.GROWTH.defaultPlan;
    return g;
  }
  function growthSpent(ch) { const p = growthOf(ch).pts; return D.GROWTH.order.reduce((a, k) => a + p[k], 0); }
  function growthFree(ch) { return Math.max(0, (ch.level - 1) - growthSpent(ch)); }
  /** How many more points this track can take (Infinity when uncapped). */
  function growthRoom(ch, track) { const t = D.GROWTH.tracks[track]; return t.maxPoints ? Math.max(0, t.maxPoints - growthOf(ch).pts[track]) : Infinity; }
  /** Spend up to n free points on a track; returns how many were spent. */
  function spendGrowth(ch, track, n = 1) {
    if (!D.GROWTH.tracks[track]) return 0;
    const k = Math.max(0, Math.min(n, growthFree(ch), growthRoom(ch, track)));
    growthOf(ch).pts[track] += k;
    return k;
  }
  /** Take back a point just spent (the battle summary's Undo; the Dojo's paid respec is respecGrowth). */
  function unspendGrowth(ch, track) {
    const p = growthOf(ch).pts;
    if (!(p[track] > 0)) return 0;
    p[track]--;
    return 1;
  }
  /** Spend every free point by the fighter's plan (always the track furthest below its weight). */
  function autoGrowth(ch) {
    const g = growthOf(ch), w = D.GROWTH.plans[g.plan].weights;
    const tracks = D.GROWTH.order.filter(k => w[k] > 0);
    let spent = 0;
    while (growthFree(ch) > 0) {
      const open = tracks.filter(k => growthRoom(ch, k) > 0);
      const pool = open.length ? open : D.GROWTH.order.filter(k => growthRoom(ch, k) > 0 && g.plan !== 'manual');
      if (!pool.length || g.plan === 'manual') break;
      const t = pool.reduce((a, k) => ((g.pts[k] + 1) / (w[k] || 1) < (g.pts[a] + 1) / (w[a] || 1) ? k : a));
      g.pts[t]++; spent++;
    }
    return spent;
  }
  /** Refund every point (the caller charges the Dojo price, D.GROWTH.respecGems). */
  function respecGrowth(ch) { const g = growthOf(ch); for (const k of D.GROWTH.order) g.pts[k] = 0; }
  function respecCost(ch) { const r = D.GROWTH.respecGems; return r.base + r.perPoint * growthSpent(ch); }
  /** Effective levels each growth track grows at, plus the SPD bonus. */
  function growthLevels(ch) {
    const T = D.GROWTH.tracks, p = (ch.growth && ch.growth.pts) || {}, L = ch.level;
    return {
      atk: L + T.atk.levels * (p.atk || 0), def: L + T.def.levels * (p.def || 0), hp: L + T.def.hpLevels * (p.def || 0),
      tech: L + T.tech.levels * (p.tech || 0), enh: L + T.enh.levels * (p.enh || 0), spd: Math.floor(T.spd.spdPerPoint * Math.min(p.spd || 0, T.spd.maxPoints)),
    };
  }

  /** Base stats for a level plus growth points and permanent bonuses (seeds bought from merchants). */
  function charStats(ch) {
    const g = growthLevels(ch);
    const s = D.baseStats(ch.level, ch.cls, 1);
    const atk = D.baseStats(g.atk, ch.cls, 1).atk, def = D.baseStats(g.def, ch.cls, 1).def, hp = D.baseStats(g.hp, ch.cls, 1).maxHp;
    const b = ch.bonus || {}, m = ch.statMul || {};
    return { ...s, spd: (ch.spd || s.spd) + g.spd, maxHp: Math.round(hp * (m.hp || 1)) + (b.hp || 0), atk: Math.round(atk * (m.atk || 1)) + (b.atk || 0), def: Math.round(def * (m.def || 1)) + (b.def || 0) };
  }

  const A = D.MOVE_ARMS, MAX_ARM_LEVEL = A.maxLevel;
  const armApMultiplier = m => 1 + ((m.armLevel || 1) - 1) * A.apPerLevel;
  const armXpToNext = m => A.xpBase[m.slot]
    + Math.ceil(m.ap / A.xpApDiv[m.type ? 'enhancer' : 'attack']) + A.xpPerLevel * (m.armLevel - 1);
  const armLearnCost = m => A.learnBase[m.slot]
    + Math.ceil(m.ap / A.learnApDiv[m.type ? 'enhancer' : 'attack']) + A.learnPerLevel * (m.armLevel - 1);
  const armEssence = m => Math.floor(armLearnCost(m) * A.dismantleShare);
  const armUsesToLearn = m => A.learnUses[m.slot] || A.learnUses.basic;
  const gearArmEssence = arm => A.gearEssenceBase + Math.min(A.gearEssenceCap, Math.ceil(arm.v / A.gearPowerDiv));

  /** Moves grow with their user; an arm's level provides an additional AP bonus. */
  function moveApAt(m, level) {
    if (m.slot === 'enhancer') {
      const f = ENHANCERS[m.type].ap;
      return Math.round(m.ap * f(level) / f(m.learnedAt) * armApMultiplier(m));
    }
    return Math.round(m.ap * D.moveAP(m.slot, level) / D.moveAP(m.slot, m.learnedAt) * armApMultiplier(m));
  }
  /** A fighter's AP for a move: its level plus Technique (attacks) or Spirit (enhancers) growth. */
  function moveApFor(ch, m) { const g = growthLevels(ch); return moveApAt(m, m.slot === 'enhancer' ? g.enh : g.tech); }
  const canEquipMove = (ch, m, slot) => !!m && slotUnlocked(ch, slot) && (slot === m.slot || m.armLevel === MAX_ARM_LEVEL);
  function equippedMove(ch, slot) {
    const m = ch.moves.find(m => m.id === ch.equipped[slot]);
    return canEquipMove(ch, m, slot) ? m : null;
  }
  /**
   * The move a fighter actually uses in a slot: a Move Arm worn as gear takes over its own slot,
   * exactly as applyGear does in battle. Returns { move, arm } (arm: true when it's the worn arm).
   */
  function loadoutMove(ch, slot, armMove) {
    if (armMove?.slot === slot && slotUnlocked(ch, slot)) return { move: armMove, arm: true };
    const move = equippedMove(ch, slot);
    return move ? { move, arm: false } : null;
  }

  const draconicSources = u => {
    const { basic, special } = u.tr?.phaseMoves || u.moves;
    return [basic, special].filter(m => m?.element && m.element !== 'DRACONIC');
  };
  // `m.share`: a summon's mixed hit (D.SUMMON_MIX) carries only part of the two moves' power
  const draconicAp = (u, m) => Math.round(draconicSources(u).reduce((ap, source) => ap + source.ap, 0) * armApMultiplier(m) * (u.tr?.power || 1) * (m.share == null ? 1 : m.share));

  // =====================================================================
  //  Earned affinities (created characters). Thresholds and prices in D.AFFINITY.
  // =====================================================================
  function newAffinity() {
    return { weak: [], resist: [], immune: [], repel: [], absorb: [], resisted: {}, blocked: {}, removed: 0, choose: [] };
  }
  /** After a battle: add new weaknesses and progress resistances toward immunity, immunities toward Repel/Absorb.
   *  Returns events: {kind: 'weak'|'immune'|'choose'|'progress', el, n?, need?, toward?}. */
  function recordAffinity(ch, u) {
    const a = ch.affinity, A = D.AFFINITY, out = [];
    if (!a || !u.grow) return out;
    for (const el of u.grow.weak) if (!a.weak.includes(el)) { a.weak.push(el); out.push({ kind: 'weak', el }); }
    for (const [el, n] of Object.entries(u.grow.resisted)) {
      if (!a.resist.includes(el) || !n) continue;
      const need = A.immunityDamage(ch.level);
      a.resisted[el] = (a.resisted[el] || 0) + n;
      if (a.resisted[el] >= need) { a.resist = a.resist.filter(e => e !== el); a.immune.push(el); delete a.resisted[el]; out.push({ kind: 'immune', el }); }
      else out.push({ kind: 'progress', el, n: a.resisted[el], need, toward: 'immunity' });
    }
    for (const [el, n] of Object.entries(u.grow.blocked)) {
      if (!a.immune.includes(el) || a.choose.includes(el) || !n) continue;
      const need = A.finalDamage(ch.level);
      a.blocked[el] = (a.blocked[el] || 0) + n;
      if (a.blocked[el] >= need) { a.choose.push(el); delete a.blocked[el]; out.push({ kind: 'choose', el }); }
      else out.push({ kind: 'progress', el, n: a.blocked[el], need, toward: 'Repel / Absorb' });
    }
    return out;
  }
  /** Gold to fix a weakness: 'remove' (back to neutral) or 'resist' (turn it into a resistance). Grows with each fix. */
  function affinityCost(ch, action) {
    const A = D.AFFINITY, removed = (ch.affinity && ch.affinity.removed) || 0;
    const base = Math.round((A.removeBase + A.removePerLevel * ch.level) * (1 + A.removeGrowth * removed));
    return action === 'resist' ? base * A.resistMult : base;
  }
  /** Train away a weakness. Returns the gold spent, or 0 if not allowed (the caller checks the purse). */
  function trainAffinity(ch, el, action) {
    const a = ch.affinity;
    if (!a || !a.weak.includes(el) || !['remove', 'resist'].includes(action)) return 0;
    const cost = affinityCost(ch, action);
    a.weak = a.weak.filter(e => e !== el); a.removed++;
    if (action === 'resist') a.resist.push(el);
    return cost;
  }
  /** Final upgrade: a mastered immunity becomes Repel or Absorb. */
  function chooseAffinity(ch, el, kind) {
    const a = ch.affinity;
    if (!a || !a.choose.includes(el) || !['repel', 'absorb'].includes(kind)) return false;
    a.choose = a.choose.filter(e => e !== el); a.immune = a.immune.filter(e => e !== el); a[kind].push(el);
    return true;
  }

  // =====================================================================
  //  Battle units
  // =====================================================================
  function makeUnit(src, side, opts = {}) {
    const mult = opts.hpMult || 1;
    const s = charStats(src);
    const maxHp = Math.round(s.maxHp * mult);
    const statMult = opts.statMult || 1;
    const u = {
      uid: newId('u'), charId: src.id || null, side, name: src.name, cls: src.cls, element: src.element, subclass: src.subclass ? src.subclass.name : null,
      // presentation only: the fighter's Character Studio choices (fighting style, finisher, aura colour) for js/attack_styles.js
      fightStyle: src.fightStyle || null,
      level: src.level, tier: opts.tier || src.classTier || D.tierForLevel(src.level),
      maxHp, hp: maxHp, baseMaxHp: maxHp, hpMult: mult,
      atk: Math.round(s.atk * statMult), def: Math.round(s.def * statMult), spd: s.spd,
      stamina: 100, moves: {},
      weak: [...(ELEMENTS[src.element].weak)], resist: [...(ELEMENTS[src.element].resist)],
      immune: [], absorb: [], repel: [],
      shield: 0, barrier: 0, parry: 0, sneak: 0, critStrikes: 0, doubleStrikes: 0,
      // bleedHits / sleepHits: BLEED and SLEEP hits taken from anyone (the status lives on the target, so allies share it)
      burn: 0, poison: 0, rest: 0, sleepDmg: 0, bleedHits: 0, sleepHits: 0, lightStored: 0, shock: 0, reap: 0, waterBuff: 0, apBuff: 0,
      counters: {}, blocking: 0, blockDisabled: false, lastTurnAction: null, frozen: false, stunned: false, recover: false,
      waveDecay: 0, focusCount: 0, resolved: false, usedBlitz: false, blitzBuff: 0, healStore: 0, healRate: 0, magic: 0,
      focusGains: null, resolveGains: null,
      intimidate: null, mechanics: opts.mechanics || [], isBoss: !!opts.isBoss, regenUsed: false, enraged: false,
      dead: false, stats: { dealt: 0, taken: 0, healed: 0, mended: 0, summons: 0 }, // healed: HP this fighter got back; mended: HP it gave, to anyone
      // a playtest trait (AVTraits.NEW_TRAITS) takes the universe trait's place for this battle only
      universe: (root.AVTraits?.NEW_TRAITS[src.testTrait] && src.testTrait) || src.universe || 'Unbound', card: src.card || null, tr: {}, rot: 0, strategy: 0, siphon: 0, mana: 0,
      unboundStarter: src.unboundStarter === true,
      title: null, arm: null, summon: null, summonUses: 0, blitzCount: 0, dmgCheck: null,
    };
    if (src.aff) {
      const ok = l => (l || []).filter(e => ELEMENTS[e]);
      u.weak = ok(src.aff.w); u.resist = ok(src.aff.r); u.repel = ok(src.aff.rp); u.immune = ok(src.aff.im); u.absorb = ok(src.aff.ab);
    }
    if (src.affinity) {
      const a = src.affinity;
      u.weak = [...a.weak]; u.resist = [...a.resist]; u.immune = [...a.immune]; u.repel = [...a.repel]; u.absorb = [...a.absorb];
      u.grow = { weak: [], resisted: {}, blocked: {} }; // what this battle adds; applied by recordAffinity afterwards
    }
    // Persistent HP between battles (open world). null/undefined = full health.
    if (src.hp != null) { u.hp = Math.max(0, Math.min(maxHp, Math.round(src.hp))); if (u.hp <= 0) u.dead = true; }
    if (opts.moves) u.moves = opts.moves;
    else for (const slot of D.SLOT_ORDER) { const m = equippedMove(src, slot); if (m) u.moves[slot] = { ...m, ap: moveApFor(src, m) }; }
    if (u.mechanics.includes('ABSORB_FIRE')) { u.absorb.push('FIRE'); u.weak = u.weak.filter(e => e !== 'FIRE'); }
    applyClassBuffs(u);
    applyGear(u, opts.gear || src.gear, src, opts.abyssArms);
    if (side === 'party' && !u.summon && !opts.noInnateSummon) { // a Summoner's familiar, or a recruit's own summon (RECRUITS[id].summon)
      const ownPet = src.recruitId && D.RECRUITS[src.recruitId] && D.RECRUITS[src.recruitId].summon; // a Summoner with a summon of their own (Lunarion's Balgura) calls it, not the class familiar
      const pet = starterSummon(u.cls === 'SUMMONER' && !ownPet ? u : src);
      if (pet) {
        u.summon = { name: pet.n, ability: pet.an, power: pet.p, type: pet.ty, universe: pet.u, attack: true, innate: true };
        refreshSummon(u);
      }
    }
    return u;
  }

  /** The summon a fighter has when none is equipped: a recruit's own (data), else a Summoner's elemental familiar. Always deals elemental damage of its type. */
  function starterSummon(src) {
    const own = src && src.recruitId && D.RECRUITS[src.recruitId] && D.RECRUITS[src.recruitId].summon;
    if (own) return { ...own, u: src.universe || 'Unbound', attack: true, innate: true };
    if (!src || src.cls !== 'SUMMONER') return null;
    const F = D.SUMMONER_FAMILIAR;
    if (!F) return null;
    const el = ELEMENTS[src.element] && src.element !== 'DRACONIC' ? src.element : 'ENERGY';
    const pair = F.byElement && F.byElement[el];
    const label = el[0] + el.slice(1).toLowerCase();
    return { n: pair ? pair[0] : `${label} Familiar`, u: src.universe || 'Unbound', an: pair ? pair[1] : `${label} Burst`, p: F.power, ty: el, attack: true, innate: true };
  }

  /** AP scale for gear values recorded in the Discord game's numbers (special-move median 220). */
  const gearScale = u => D.moveAP('special', u.level) / 220;
  /** Equip the fighter's title, arm, summon, and elemental talisman. */
  function applyGear(u, gear, src, abyssArms) {
    if (!gear || !VS()) return;
    const rec = (v, f) => (v && typeof v === 'object') ? v : f(v);
    const title = rec(gear.title, findTitle), arm = rec(gear.arm, findArm);
    const pet = (typeof gear.pet === 'object' && gear.pet?.n !== 'Chick') ? gear.pet : findPet(gear.pet?.n || gear.pet, gear.chickMode);
    if (D.PLAYABLE_ELEMENTS.includes(gear.talisman)) u.talisman = gear.talisman;
    if (title) {
      u.title = title;
      const has = ab => title.a.find(x => x[0] === ab);
      if (has('SPELL SHIELD')) u.barrier += 1;
      if (has('IMPENETRABLE SHIELD')) u.shield += Math.round(u.maxHp * 0.15);
    }
    if (arm?.move) {
      u.arm = arm;
      const m = arm.move;
      if (slotUnlocked(u, m.slot)) {
        const growth = growthLevels(src);
        u.armApLevel = m.type ? growth.enh : growth.tech;
        u.moves[m.slot] = { ...m, ap: moveApAt(m, u.armApLevel) };
      }
    } else if (arm) {
      u.arm = arm;
      const v = arm.v, sc = gearScale(u);
      switch (arm.k) {
        case 'SHIELD': u.shield += Math.round(Math.min(v, 2000) * 0.6 * (u.baseMaxHp / u.hpMult / 2000)); break;
        case 'BARRIER': u.barrier += Math.min(3, Math.ceil(v / 3)); break;
        case 'PARRY': u.parry += Math.min(5, v); break;
        case 'SIPHON': u.siphon = Math.round(v * sc * 0.5); break;
        case 'ULTIMAX': u.apBuff += Math.round(v * sc * 0.15); u.atk += Math.round(v * 0.15); u.def += Math.round(v * 0.15); break;
        case 'MANA': u.mana = v; break;
        default: // Abyss catalog attack Arms replace the move. Legacy gear retains its bonus.
          if (abyssArms) {
            const move = abyssArmMove(src, arm);
            if (move) u.moves[move.slot] = move;
            break;
          }
          if (u.moves[arm.k.toLowerCase()]) {
            const slot = arm.k.toLowerCase(), m = u.moves[slot];
            const bonus = Math.round(D.moveAP(slot, u.level) * 0.15 * clamp(v / VS().medians.arm[arm.k], 0.5, 1.5));
            u.moves[slot] = { ...m, ap: m.ap + bonus };
          }
      }
    }
    if (pet) {
      u.summon = { name: pet.n, ability: pet.an, power: pet.p, type: pet.ty, universe: pet.u, attack: !!pet.attack };
      if (pet.mix) u.summon.mix = true; // strikes with the caller's Basic and Special fused (D.SUMMON_MIX)
      refreshSummon(u);
    }
  }
  const resolveLevelUnlocked = u => u.side !== 'party' || u.level >= D.RESOLVE_UNLOCK;
  const summonLevelUnlocked = u => u.side !== 'party' || u.cls === 'SUMMONER' || u.level >= D.RESOLVE_UNLOCK;
  const summonUnlocked = u => !u.tr?.summonSealed && summonLevelUnlocked(u) && (u.cls === 'SUMMONER' || u.resolved);
  function refreshSummon(u) {
    u.summonUses = u.summon && summonUnlocked(u) ? (u.cls === 'SUMMONER' ? 2 : 1) : 0;
  }

  function applyClassBuffs(u) {
    const v = D.classValues(u.side === 'enemy' ? Math.min(u.tier, 4) : u.tier);
    switch (u.cls) {
      case 'FIGHTER': u.parry += v.p; break;
      case 'MAGE': u.magic = v.mage; break;
      case 'RANGER': u.barrier += v.value; break;
      case 'TANK': u.shield += u.tier * 250 + u.level * 20; break;
      case 'HEALER': u.healRate = v.heal; break;
      case 'ASSASSIN': u.sneak += v.value; break;
      case 'SWORDSMAN':
      case 'MONSTROSITY': break; // offensive charges unlock on Resolve
      case 'SUMMONER': break; // handled when summoning
      case 'TACTICIAN': break; // strategy points on a Block-triggered Focus
    }
  }

  /** Enemy unit from a region template. */
  function makeEnemy(tpl, level, opts = {}) {
    if (tpl.card) {
      const u = makeCardUnit(typeof tpl.card === 'string' ? findCard(tpl.card) : tpl.card, level, { ...opts, hpMult: opts.hpMult || tpl.hpMult, mechanics: opts.mechanics || tpl.mechanics, name: tpl.name, gear: opts.gear || tpl.gear });
      if (tpl.sprite) u.sprite = tpl.sprite;  // presentation: a card without art of its own can borrow a sprite
      return u;
    }
    const src = { name: tpl.name, cls: tpl.cls, element: tpl.element, level, universe: tpl.universe, gear: opts.gear || tpl.gear };
    const moves = {};
    const known = [];
    const atkEl = tpl.element === 'DRACONIC' ? 'FIRE' : tpl.element;
    moves.basic = generateAttackMove('basic', atkEl, level, known);
    if (level >= 2 || opts.isBoss) moves.special = generateAttackMove('special', atkEl, level, known);
    if (level >= 3 || opts.isBoss) moves.enhancer = generateEnhancer(tpl.enhancer || pick(['ATK', 'DEF', 'HLT', 'LIFE', 'FLOG', 'WITHER', 'WAVE', 'RAGE', 'FEAR', 'DRAIN']), level, known);
    if (level >= 4 || opts.isBoss) moves.ultimate = generateAttackMove('ultimate', tpl.element, level, known);
    const u = makeUnit(src, 'enemy', {
      hpMult: opts.hpMult || tpl.hpMult || 0.5, statMult: opts.isBoss ? 1.08 : 0.88,
      mechanics: opts.mechanics || [], isBoss: !!opts.isBoss, moves,
    });
    // presentation: a template may name its sprite (the animated monsters in js/custom_sprites.js)
    if (tpl.sprite) u.sprite = tpl.sprite;
    return u;
  }

  /** Battle unit from a database card (enemies, bosses, Abyss floors). */
  /** Scale a freshly built enemy for a battle format (D.BATTLE_FORMATS[format].foe[kind]: hp / atk / def multipliers). */
  function applyFormat(u, mods) {
    if (!mods) return u;
    const hp = Math.max(1, Math.round(u.maxHp * (mods.hp || 1)));
    u.maxHp = hp; u.hp = hp; u.baseMaxHp = Math.max(1, Math.round(u.baseMaxHp * (mods.hp || 1)));
    u.atk = Math.round(u.atk * (mods.atk || 1)); u.def = Math.round(u.def * (mods.def || 1));
    return u;
  }
  function makeCardUnit(card, level, opts = {}) {
    // A template's own name is kept, unless it is only this card's old name or a short form of it ("Madara").
    const alias = opts.name && card.dn && (opts.name === card.n || findCard(opts.name) === card);
    const ch = { name: (!alias && opts.name) || cardName(card), level, isBoss: !!opts.isBoss };
    applyCardTemplate(ch, card);
    const moves = {};
    for (const slot of ['basic', 'special', 'ultimate', 'enhancer']) {
      if (opts.side !== 'party' && !opts.isBoss && level < D.SLOT_UNLOCK[slot] - 1) continue;
      moves[slot] = cardMove(ch, slot, level);
    }
    const side = opts.side || 'enemy';
    return makeUnit({ ...ch, cls: ch.cls, gear: opts.gear || null }, side, {
      hpMult: side === 'party' ? 1 : (opts.hpMult || 0.5), statMult: side === 'party' ? 1 : (opts.isBoss ? 1.08 : 0.88),
      mechanics: opts.mechanics || [], isBoss: !!opts.isBoss, moves, gear: opts.gear,
    });
  }

  // =====================================================================
  //  Battle
  // =====================================================================
  /** Helpers given to trait hooks. */
  const H = {
    log: (B, t, c) => log(B, t, c), heal: (B, u, a) => heal(B, u, a), dealRaw: (B, s, t, a, k) => dealRaw(B, s, t, a, k),
    trait: (B, u, name) => anim(B, { type: 'trait', actor: u.uid, name }),
    foesOf: (B, u) => foesOf(B, u), alliesOf: (B, u) => alliesOf(B, u), fmt: n => fmt(n),
    kill: (B, t) => { t.hp = 0; t._final = true; handleDeath(B, t); },
    strikeWith: (B, u, t, m, ap, o = {}) => { if (!t || t.dead || u.dead) return; strike(B, u, t, m, ap, { slot: m.slot, staminaBefore: u.stamina, follow: true, ...o }); },
    summon: (B, u, t, free) => doSummon(B, u, t, free),
    summonUnlocked, refreshSummon,
    /** Cast the strongest attack the fighter has unlocked, for free. */
    castBest: (B, u, t) => {
      const slot = ['ultimate', 'special', 'basic'].find(s => u.moves[s]?.element && !moveAction(u, s).locked), m = u.moves[slot];
      if (!m || !t || t.dead) return;
      anim(B, { type: slot, actor: u.uid, target: t.uid, element: m.element, comboElements: m.element === 'DRACONIC' ? draconicSources(u).map(x => x.element) : null, side: 'enemy', name: m.name });
      strike(B, u, t, m, attackPower(B, u, m), { slot, staminaBefore: u.stamina, follow: true });
    },
    /** Add a temporary copy of `u` to its side: it has no Focus, Blitz, Resolve or summon, and fades once it can't pay for a move.
     *  It carries no charId, so nothing that happens to it is saved to the real fighter. */
    copy: (B, u, o) => {
      const c = JSON.parse(JSON.stringify(u));
      Object.assign(c, { uid: newId('u'), charId: null, grow: null, arm: null, summon: null, summonUses: 0, name: `${u.name}'s copy`, universe: 'Copy',
        hp: o.hp, maxHp: o.hp, baseMaxHp: o.hp, stamina: o.stamina, resolved: true, shield: 0, barrier: 0, parry: 0, mechanics: [], isBoss: false,
        burn: 0, poison: 0, rot: 0, rest: 0, lightStored: 0, frozen: false, stunned: false, recover: false, intimidate: null,
        tr: { copyOf: u.uid, power: o.power, base: { ...u.tr.base } }, stats: { dealt: 0, taken: 0, healed: 0, summons: 0 } });
      B.units.push(c);
      B.initiative[c.uid] = B.initiative[u.uid];
      anim(B, { type: 'join', actor: c.uid, from: u.uid });
      return c;
    },
    rand, randInt, chance, pick, // the only randomness traits may use (seedable)
  };
  function hook(B, name, u, x) {
    if (!root.AVTraits || u.dead && name !== 'death') return x;
    return root.AVTraits.run(B, name, u, x, H);
  }
  const trait = u => (root.AVTraits && root.AVTraits.get(u.universe)) || null;
  const titleHas = (u, ab) => (u.title ? u.title.a.find(x => x[0] === ab) : null);

  /** Stat multipliers for a foe `gap` levels above (+) or below (-) the party, from D.LEVEL_GAP. */
  /** Level for a portal-zone foe: never below its authored level, rising with the party's top fighter (D.ZONE_SCALE). */
  function zoneLevel(base, top, boss) {
    const Z = D.ZONE_SCALE;
    return Math.max(base, Math.min(Z.cap, Math.round(top + Z.offset + (boss ? Z.bossOffset : 0))));
  }
  /** Level for a fight in an expansion area: it rises with the party like zoneLevel, but only so far above its authored level,
   *  so early areas can be outgrown (D.ZONE_SCALE.areaBand; null there gives them the old rule). */
  function bandLevel(base, top, boss) {
    const level = zoneLevel(base, top, boss), band = D.ZONE_SCALE.areaBand;
    return band ? Math.min(level, base + (boss ? band.boss : band.foe)) : level;
  }
  /** The summon a card grants: its own VS.pets entry ("<card>" or "<card> Bud"), else one built from the card's
   *  strongest damaging move, with power from D.WIN_SPIN. Returns a plain pet record. */
  function cardSummon(cardName, level) {
    const card = findCard(cardName); if (!card) return null;
    const W = D.WIN_SPIN, U = W.universes[card.u] || {}, name = card.n + (U.suffix ?? ' Bud');
    const own = findPet(name) || findPet(card.n);
    if (own) return own;
    const moves = card.m.filter(m => D.ELEMENTS[m[2]] && !D.STACK_ELEMENTS[m[2]]);
    const move = moves.sort((a, b) => b[1] - a[1])[0] || card.m[0];
    const ty = D.ELEMENTS[move[2]] ? move[2] : cardElement(card);
    return { n: name, u: card.u, an: move[0], p: Math.min(W.summonMax, Math.round(W.summonBase + W.summonPerLevel * (level || 1) + (U.perTier || 0) * (card.t - 1))),
      ty, d: 'TALES', av: true, fromCard: card.n, attack: true };
  }
  /** Win spin: roll the reel for a defeated zone card. owned = already a fighter (rerolls 'fighter' to 'summon'),
   *  hasSummon = summon already owned (rerolls 'summon' to 'fighter', or 'none' if both are owned). */
  function rollWinSpin({ boss, owned, hasSummon } = {}) {
    const W = D.WIN_SPIN;
    const weights = W.outcomes.map(o => o.weight + (boss ? W.bossBonus[o.key] || 0 : 0));
    let r = random() * weights.reduce((a, b) => a + b, 0), i = 0;
    while (i < weights.length - 1 && r >= weights[i]) r -= weights[i++];
    let key = W.outcomes[i].key;
    if (key === 'fighter' && owned) key = hasSummon ? 'none' : 'summon';
    else if (key === 'summon' && hasSummon) key = owned ? 'none' : 'fighter';
    return { index: W.outcomes.findIndex(o => o.key === key), key };
  }

  function levelGapMult(gap) {
    const G = D.LEVEL_GAP, g = clamp(gap, -G.maxGap, G.maxGap), out = {};
    for (const k of ['hp', 'atk', 'def', 'ap']) {
      out[k] = g > 0 ? 1 + G.above[k] * g : Math.max(G.minMult, 1 - G.below[k] * Math.max(0, -g - G.graceBelow));
    }
    return out;
  }
  /** Scale each foe by its level gap to the party's average level: HP, ATK, DEF and move AP. */
  function applyLevelGap(B, partyUnits, enemyUnits) {
    if (!partyUnits.length || B.meta.noLevelGap) return;
    const ref = partyUnits.reduce((a, u) => a + u.level, 0) / partyUnits.length;
    let top = null;
    for (const u of enemyUnits) {
      const gap = Math.round(u.level - ref);
      if (!gap) continue;
      const m = levelGapMult(gap);
      if (m.hp === 1 && m.atk === 1) continue;
      u.maxHp = Math.round(u.maxHp * m.hp); u.hp = u.maxHp; u.baseMaxHp = Math.round(u.baseMaxHp * m.hp);
      u.atk = Math.round(u.atk * m.atk); u.def = Math.round(u.def * m.def);
      for (const slot of Object.keys(u.moves)) { const mv = u.moves[slot]; if (mv && mv.ap) u.moves[slot] = { ...mv, ap: Math.round(mv.ap * m.ap) }; }
      u.levelGap = gap;
      if (!top || gap > top.levelGap) top = u;
    }
    if (top && top.levelGap > 0) log(B, `⚠️ ${top.name} is ${top.levelGap} level${top.levelGap > 1 ? 's' : ''} above your party: +${Math.round((levelGapMult(top.levelGap).hp - 1) * 100)}% HP, +${Math.round((levelGapMult(top.levelGap).atk - 1) * 100)}% ATK, DEF and AP.`, 'boss');
  }

  /** Scaling for early-game non-boss foes while the party is still unlocking abilities (D.EARLY_BATTLE). */
  function earlyBattleScale(partyAvg, enemyLevel, partyCount, enemyCount) {
    const E = D.EARLY_BATTLE;
    if (!E) return null;
    const lv = Math.max(1, Math.round(partyAvg));
    if (lv > E.maxLevel || enemyLevel > E.maxLevel) return null;
    const row = E.byLevel[lv];
    if (!row) return null;
    const extraFoes = Math.max(0, (enemyCount || 1) - (partyCount || 1));
    const hp = Math.max(E.minHpMult, row.hp * (1 - E.perExtraFoeHp * extraFoes));
    return { ...row, hp };
  }
  function applyEarlyScale(B, partyUnits, enemyUnits) {
    if (!partyUnits.length || !enemyUnits.length || B.meta.noEarlyScale) return;
    const ref = partyUnits.reduce((a, u) => a + u.level, 0) / partyUnits.length;
    for (const u of enemyUnits) {
      if (u.isBoss) continue;
      const s = earlyBattleScale(ref, u.level, partyUnits.length, enemyUnits.length);
      if (!s) continue;
      u.maxHp = Math.max(1, Math.round(u.maxHp * s.hp));
      u.hp = Math.min(u.hp, u.maxHp);
      u.baseMaxHp = Math.max(1, Math.round(u.baseMaxHp * s.hp));
      u.atk = Math.max(25, Math.round(u.atk * s.atk));
      u.def = Math.max(25, Math.round(u.def * s.def));
      for (const slot of Object.keys(u.moves)) {
        const mv = u.moves[slot];
        if (mv && mv.ap) u.moves[slot] = { ...mv, ap: Math.max(1, Math.round(mv.ap * s.ap)) };
      }
      if (u.shield > 0) u.shield = Math.round(u.shield * s.shield);
      if (u.barrier > s.guardCap) u.barrier = s.guardCap;
      if (u.parry > s.guardCap) u.parry = s.guardCap;
    }
  }

  function newBattle(partyUnits, enemyUnits, meta = {}) {
    const { known, rules, ...rest } = meta;
    meta = rest;
    const B = { units: [...partyUnits, ...enemyUnits], round: 0, turn: 0, queue: [], log: [], events: [], anims: [], wind: { party: 0, enemy: 0 }, over: false, winner: null, current: null, meta };
    B.rules = { ...D.BATTLE_RULES.defaults, ...(rules || {}) };
    if (B.rules.turnOrder === 'track') { B.track = Object.fromEntries(B.units.map(u => [u.uid, 0])); B.trackTurns = 0; }
    if (B.rules.ultMeter) for (const u of B.units) u.ult = 0; // no `ult` field means the meter rule is off
    // What the party already knows about these creatures from earlier fights (save: S.affinityLog, by creatureKey).
    if (known) for (const u of enemyUnits) {
      const k = known[creatureKey(u)];
      if (k && Object.keys(k).length) ((B.intel ||= {}).party ||= {})[u.uid] = { ...k };
    }
    const startSnap = statSnap(B);
    log(B, `⚔️ Battle start! ${enemyUnits.map(e => e.name).join(', ')} appear!`, 'sys');
    applyLevelGap(B, partyUnits, enemyUnits);
    applyEarlyScale(B, partyUnits, enemyUnits);
    for (const e of enemyUnits) {
      if (e.mechanics.includes('INTIMIDATION')) {
        for (const p of alive(B, 'party')) {
          const a = Math.round(p.atk * 0.5), d = Math.round(p.def * 0.5);
          p.atk -= a; p.def -= d; p.intimidate = { atk: a, def: d, turns: 3 };
        }
        log(B, `😨 ${e.name}'s INTIMIDATION halves your party's ATK & DEF for 3 turns!`, 'boss');
      }
      if (e.mechanics.includes('DAMAGE_CHECK')) e.dmgCheck = { start: 0, turns: 0, need: 0 };
    }
    let traitIntro = 0;
    for (const u of B.units) {
      u.tr.base = { atk: u.atk, def: u.def };
      const T = trait(u);
      if (T && !u.dead) {
        log(B, `✴️ ${u.name} · ${T.name === u.universe ? 'trait' : `${universeLabel(u.universe)} trait`}: ${T.name}`, 'trait');
        anim(B, { type: 'trait', actor: u.uid, name: T.name, delay: traitIntro++ * 350 });
      }
      hook(B, 'battleStart', u);
    }
    // Resolve exact Speed ties once per battle so initiative does not flip between rounds.
    B.initiative = Object.fromEntries(B.units.map(u => [u.uid, random()]));
    statEvents(B, startSnap);
    return B;
  }

  function log(B, text, cls = '') { B.log.push({ text, cls, turn: B.turn }); }
  function ev(B, unit, amount, kind) { B.events.push({ uid: unit.uid, amount: Math.round(amount), kind }); }
  // Stat changes (FLOG stealing ATK, Block doubling DEF, FEAR, traits, boss mechanics...) are reported as 'stat'
  // events by diffing every unit's stats around an engine step, so each effect needn't report its own change.
  // amount is signed: +ATK on the thief, -ATK on the victim. Godot: same event, a stat_changed signal.
  const POP_STATS = ['atk', 'def', 'spd', 'apBuff'];
  function statSnap(B) { return B.units.map(u => [u, POP_STATS.map(k => u[k] || 0)]); }
  function statEvents(B, snap) {
    for (const [u, before] of snap) {
      if (u.dead) continue;
      POP_STATS.forEach((k, i) => {
        const d = Math.round((u[k] || 0) - before[i]);
        if (d) B.events.push({ uid: u.uid, amount: d, kind: 'stat', stat: k === 'apBuff' ? 'ap' : k });
      });
    }
  }
  /** Run one engine step and report the stat changes it made. */
  function withStatEvents(B, fn) { const snap = statSnap(B); const r = fn(); statEvents(B, snap); return r; }
  function anim(B, a) { B.anims.push(a); }
  function alive(B, side) { return B.units.filter(u => !u.dead && (!side || u.side === side)); }
  function foesOf(B, u) { return alive(B, u.side === 'party' ? 'enemy' : 'party'); }
  function alliesOf(B, u) { return alive(B, u.side); }
  function byUid(B, id) { return B.units.find(u => u.uid === id); }

  /** Living fighters in normal initiative order. Read-only; forecasting must never advance the RNG. */
  function roundOrder(B) {
    return alive(B).sort((a, b) => b.spd - a.spd || (B.initiative?.[b.uid] || 0) - (B.initiative?.[a.uid] || 0));
  }

  function buildRound(B) {
    B.round++;
    const order = roundOrder(B);
    if (B.round === 1) {
      for (const e of alive(B, 'enemy')) if (e.mechanics.includes('PETRIFIED_FEAR')) {
        const n = randInt(2, 3);
        for (let i = 0; i < n; i++) order.unshift(e);
        log(B, `🗿 PETRIFIED FEAR! ${e.name} takes ${n} turns before you can act!`, 'boss');
      }
    }
    B.queue = order.map(u => u.uid);
  }

  // ---- Speed track (rule turnOrder 'track', tuning D.BATTLE_RULES.track). B.track = { uid: 0..goal }. ----
  const onTrack = B => B.rules?.turnOrder === 'track';
  /** Speed as the track counts it: SPD held to minSpeed..maxSpeed, and never less than the fastest standing fighter's
   *  divided by maxTurnRatio, so nobody waits more than that many turns of any one opponent for their own. */
  function trackSpeed(B, u) {
    const T = D.BATTLE_RULES.track, held = x => clamp(x.spd, T.minSpeed, T.maxSpeed);
    return Math.max(held(u), Math.max(...alive(B).map(held)) / T.maxTurnRatio);
  }
  /** Move everyone along `track` until someone reaches the goal; that fighter goes back to the start. Returns the unit. */
  function advanceTrack(B, track) {
    const goal = D.BATTLE_RULES.track.goal, order = roundOrder(B);
    const speed = Object.fromEntries(order.map(u => [u.uid, trackSpeed(B, u)]));
    const wait = u => Math.max(0, goal - (track[u.uid] || 0)) / speed[u.uid];
    // roundOrder is already fastest first with ties settled, so the first of the shortest waits wins a dead heat.
    const next = order.reduce((a, u) => (wait(u) < wait(a) - 1e-9 ? u : a)), time = wait(next);
    for (const u of order) track[u.uid] = Math.min(goal, (track[u.uid] || 0) + speed[u.uid] * time);
    track[next.uid] = 0;
    return next;
  }
  /** Why a fighter's next turn will be lost, as a key of D.TURN_SKIPS, or null. Same order as startOfTurn. Read-only. */
  function turnSkip(u) {
    return u.stunned ? 'stunned' : u.frozen ? 'frozen' : u.recover ? 'recover' : needsFocus(u) ? (u.rest > 0 ? 'rest' : 'focus') : null;
  }
  /** The next n turns at current Speed, in order. Read-only: plain rows for a turn-order display.
   *  { uid, round, first, skip, charge }: `first` marks a fighter's soonest turn in the list, and only that row can carry
   *  `skip` (see turnSkip). `charge` is how full its track is now, 0..1, or null when the fight is played in rounds. */
  function turnTimeline(B, n) {
    const rows = [], seen = {}, standing = alive(B).length, track = { ...B.track };
    const add = (uid, round) => {
      const u = byUid(B, uid), first = !seen[uid];
      seen[uid] = true;
      rows.push({ uid, round, first, skip: first ? turnSkip(u) : null, charge: onTrack(B) ? Math.min(1, (B.track[uid] || 0) / D.BATTLE_RULES.track.goal) : null });
    };
    let round = B.round, taken = B.trackTurns || 0;
    for (const uid of B.queue) if (!byUid(B, uid).dead) add(uid, round);
    if (B.over || !standing) return rows.slice(0, n);
    while (rows.length < n) {
      if (onTrack(B)) {
        if (!round || taken >= standing) { round++; taken = 0; } // as countTrackTurn does
        add(advanceTrack(B, track).uid, round); taken++;
      } else { round++; for (const u of roundOrder(B)) add(u.uid, round); }
    }
    return rows.slice(0, n);
  }
  /** The next n turns, as uids. Read-only. */
  const turnForecast = (B, n) => turnTimeline(B, n).map(t => t.uid);
  /** Track rule: start the next round once every standing fighter's worth of turns has been taken. */
  function countTrackTurn(B) {
    if (B.round && B.trackTurns < alive(B).length) return;
    B.trackTurns = 0;
    buildRound(B);
    B.queue = B.queue.slice(0, B.queue.length - alive(B).length); // keep only extra opening turns (Petrified Fear)
  }

  // ---- Ultimate meter (rule ultMeter, tuning D.BATTLE_RULES.ultMeter). u.ult = 0..max, absent when the rule is off. ----
  const ultReady = u => u.ult == null || u.ult >= D.BATTLE_RULES.ultMeter.max;
  /** Has an Ultimate it could use once it has the stamina. */
  const ultArmed = u => !!u.moves.ultimate && ultReady(u);
  function chargeUlt(B, u, amount) {
    if (u.ult == null || u.dead || ultReady(u) || !(amount > 0)) return;
    u.ult = Math.min(D.BATTLE_RULES.ultMeter.max, u.ult + amount);
    if (!ultReady(u) || !D.SLOT_ORDER.some(slot => moveAction(u, slot).ult)) return;
    log(B, `🌟 ${u.name}'s Ultimate is charged!`, 'eff');
    B.events.push({ uid: u.uid, amount: 0, kind: 'ultReady' });
  }

  /** Pops next living actor and processes start-of-turn effects.
   *  Returns {unit, skipped} — when skipped the turn is already over. */
  function nextTurn(B) { return withStatEvents(B, () => nextTurnInner(B)); }
  function nextTurnInner(B) {
    if (B.over) return null;
    let u = null;
    while (!u) {
      if (onTrack(B)) {
        if (!B.queue.length) countTrackTurn(B);
        if (!B.queue.length) { u = advanceTrack(B, B.track); B.trackTurns++; break; }
      } else if (!B.queue.length) buildRound(B);
      const cand = byUid(B, B.queue.shift());
      if (cand && !cand.dead) u = cand;
    }
    B.current = u.uid;
    B.turn++;
    const priorFocus = u.focusCount;
    const skipped = startOfTurn(B, u);
    if (skipped && !u.dead && u.focusCount === priorFocus) decayWave(u);
    checkEnd(B);
    return { unit: u, skipped: skipped || u.dead };
  }

  function startOfTurn(B, u) {
    if (u.tr.copyOf && needsFocus(u)) { log(B, `⭕ ${u.name} fades away.`, 'eff'); H.kill(B, u); return true; }
    if (u.blocking) { u.def = Math.max(25, Math.round(u.def / u.blocking)); u.blocking = 0; }
    if (hook(B, 'turnStart', u) === 'skip' || u.dead) return true;
    if (u.tr.exposed) u.tr.exposed--;
    if (u.tr.fearDef) { if (--u.tr.fearDef.turns <= 0) { u.def += u.tr.fearDef.amt; u.tr.fearDef = null; log(B, `${u.name} overcomes their fear.`); } }
    if (u.tr.domain) {
      const d = u.tr.domain; d.turns--;
      dealRaw(B, null, u, u.maxHp * 0.05, '🏯 domain');
      if (!u.dead && d.start - u.hp >= d.need) { u.tr.domain = null; log(B, `🏯 ${u.name} breaks free of the Domain!`, 'eff'); }
      else if (!u.dead && d.turns <= 0) {
        u.tr.domain = null;
        if (u.isBoss) { dealRaw(B, null, u, u.hp * 0.25, 'crit'); log(B, `🏯 The Domain closes on ${u.name}!`, 'boss'); }
        else { log(B, `🏯 The Domain consumes ${u.name}!`, 'boss'); H.kill(B, u); }
      }
      if (u.dead) return true;
    }
    if (u.dmgCheck && u.dmgCheck.turns > 0) {
      const c = u.dmgCheck; c.turns--;
      if (c.turns <= 0) {
        const done = c.start - u.hp;
        if (done < c.need) {
          log(B, `⏱️ DAMAGE CHECK FAILED! ${u.name} heals and grows stronger.`, 'boss');
          heal(B, u, c.need); u.atk += Math.round(u.tr.base.atk * 0.15); u.def += Math.round(u.tr.base.def * 0.15);
        } else log(B, `⏱️ Damage check passed!`, 'eff');
      }
    }
    if (u.mechanics.includes('DAMAGE_CHECK') && u.dmgCheck && u.dmgCheck.turns <= 0 && B.round > 1 && B.round % 4 === 0 && u.dmgCheck.round !== B.round) {
      u.dmgCheck = { start: u.hp, turns: 3, need: Math.round(u.maxHp * 0.15), round: B.round };
      log(B, `⏱️ DAMAGE CHECK! Deal ${fmt(u.dmgCheck.need)} to ${u.name} within 3 of its turns!`, 'boss');
    }
    if (u.mechanics.includes('DEATH_BLOW') && B.round > 0 && B.round % 6 === 0 && u.tr.deathBlow !== B.round) {
      u.tr.deathBlow = B.round;
      const t = foesOf(B, u).sort((a, b) => b.hp - a.hp)[0];
      if (t) {
        anim(B, { type: 'ultimate', actor: u.uid, target: t.uid, element: 'DEATH', side: 'enemy', name: 'Death Blow' });
        const d = dealRaw(B, u, t, t.blocking ? t.hp * 0.35 : t.hp * 0.75 + 1, 'crit');
        if (!d) log(B, `☠️ ${t.name} dodges Death Blow!`, 'boss');
        else if (t.blocking) log(B, `☠️ DEATH BLOW! ${t.name} blocks and survives, taking ${fmt(d)}.`, 'boss');
        else log(B, `☠️ DEATH BLOW! ${u.name} strikes ${t.name} for ${fmt(d)}! (Block to soften the next one)`, 'boss');
        checkEnd(B);
        return true;
      }
    }
    if (u.mechanics.includes('DEATH_BLOW') && B.round > 0 && B.round % 6 === 5 && u.tr.warned !== B.round) {
      u.tr.warned = B.round; log(B, `☠️ ${u.name} is gathering a DEATH BLOW for next round — Block to survive it!`, 'boss');
    }
    if (u.intimidate) {
      u.intimidate.turns--;
      if (u.intimidate.turns <= 0) { u.atk += u.intimidate.atk; u.def += u.intimidate.def; u.intimidate = null; log(B, `${u.name} shakes off the intimidation.`); }
    }
    if (u.burn > 0) {
      const b = Math.round(u.burn);
      dealRaw(B, null, u, b, '🔥 burn');
      log(B, `🔥 ${u.name} burns for ${fmt(b)}.`, 'dot');
      // The burn halves every turn the target takes and only goes out once the next tick would be 5 or less.
      u.burn = u.burn * 0.5 <= D.BURN_END ? 0 : u.burn * 0.5;
      if (u.dead) return true;
    }
    if (u.stunned) { u.stunned = false; log(B, `💫 ${u.name} is staggered and loses the turn!`); return true; }
    if (u.frozen) { u.frozen = false; log(B, `❄️ ${u.name} is frozen solid and loses the turn!`); return true; }
    if (u.recover) { u.recover = false; log(B, `♻️ ${u.name} recovers from their reckless attack.`); return true; }
    if (needsFocus(u)) return focus(B, u);
    u.blockFocus = false; // Stamina was restored before this turn, so Block did not cause Focus.
    return false;
  }

  const EFFECT_FIELDS = ['atk', 'def', 'stamina', 'maxHp', 'apBuff', 'shield', 'barrier', 'parry', 'critStrikes', 'doubleStrikes', 'summonUses'];
  function effectSnapshot(u) {
    const values = { healed: u.stats.healed, hp: u.hp };
    for (const field of EFFECT_FIELDS) values[field] = u[field] || 0;
    return values;
  }
  function recordEffectGains(u, key, before, B, logStart) {
    const gains = u[key] || { healed: 0, hp: 0, notes: [] };
    gains.healed += u.stats.healed - before.healed;
    gains.hp += u.hp - before.hp;
    for (const field of EFFECT_FIELDS) gains[field] = (gains[field] || 0) + (u[field] || 0) - before[field];
    if (key === 'resolveGains') gains.notes = B.log.slice(logStart).filter(entry => entry.cls !== 'resolve' || !entry.text.includes('RESOLVES!')).map(entry => entry.text).slice(0, 5);
    u[key] = gains;
  }

  /** Focus: returns true if the turn is consumed. */
  function focus(B, u) {
    if (u.rest > 0) {
      u.rest--;
      const sd = Math.round(u.sleepDmg);
      if (sd > 0) dealRaw(B, null, u, sd, '💤 sleep');
      log(B, `💤 ${u.name} must rest before focusing${sd ? ` and takes ${fmt(sd)} sleep damage` : ''} [${u.rest} rest left].`, 'dot');
      if (u.rest <= 0) u.sleepDmg = 0;
      return true;
    }
    if (u.lightStored > 0) {
      const l = Math.round(u.lightStored); u.lightStored = 0;
      dealRaw(B, null, u, l, '🌕 light');
      log(B, `🌕 Stored light detonates on ${u.name} as they focus for ${fmt(l)}!`, 'dot');
      if (u.dead) return true;
    }
    const before = effectSnapshot(u), logStart = B.log.length;
    u.focusCount++;
    const firstDigiFocus = u.universe === 'Digimon' && !u.tr.digiResolved && !u.tr.digiFocusRound &&
      B.round >= (u.tr.digiStartRound || 1);
    if (firstDigiFocus) u.tr.digiFocusRound = digiRound(B, u);
    u.waveDecay = Math.max(0, (u.waveDecay || 0) - 1);
    u.stamina = D.FOCUS_RECOVERY;
    chargeUlt(B, u, D.BATTLE_RULES.ultMeter.focus);
    refreshSummon(u);
    if (u.mana) { u.apBuff += Math.round(u.mana * gearScale(u) * 0.2); }
    anim(B, { type: 'focus', actor: u.uid, blitz: u.usedBlitz });
    const FR = D.FOCUS_RULES, fortitude = Math.max(FR.fortitudeMin, Math.round(u.maxHp * FR.fortitudeShare));
    let healAmt = fortitude;
    if (u.healRate && u.healStore > 0) {
      healAmt += u.healStore; u.maxHp += Math.round(u.healStore);
      log(B, `❤️‍🩹 ${u.name}'s stored healing restores ${fmt(u.healStore)} and raises max HP.`, 'heal');
      u.healStore = 0;
    }
    // Stat gain from focus scales with fortitude (a share of max HP) but not with boss HP multipliers.
    const statFort = fortitude / u.hpMult;
    const iq = titleHas(u, 'IQ') || titleHas(u, 'HIGH IQ') ? 1.5 : 1;
    let atkG = Math.round((statFort * (u.tier / FR.tierDiv) + FR.statShare * u.atk) * iq);
    let defG = Math.round((statFort * (u.tier / FR.tierDiv) + FR.statShare * u.def) * iq);
    if (titleHas(u, 'SYNTHESIS')) healAmt += u.stats.taken * 0.2;
    // Blitz-focus skips your own trait's focus effect unless the trait says it keeps it (data flag blitzKeepsFocus).
    const blitzMutesTrait = u.usedBlitz && !(trait(u) && trait(u).blitzKeepsFocus);
    focusHooks(B, u, blitzMutesTrait);
    if (blitzMutesTrait && trait(u) && trait(u).focus) log(B, `💢 Blitz skips ${u.name}'s ${trait(u).name.split(' · ')[0]} focus effect.`, 'eff');
    if (u.usedBlitz) {
      u.blockFocus = false;
      const bb = Math.round((u.spd + u.blitzBuff + u.tier) / 2) + (u.cls === 'ASSASSIN' ? u.spd : 0);
      atkG += bb; defG += bb;
      u.atk += atkG; u.def += defG;
      u.usedBlitz = false; u.blitzBuff = 0;
      log(B, `💢 ${u.name} focuses from the blitz [+🗡️${atkG} | +🛡️${defG}] — ready to act next turn.`, 'focus');
      finishFocus(B, u, before, logStart, firstDigiFocus);
      return false;
    }
    const healed = heal(B, u, healAmt);
    u.atk += atkG; u.def += defG;
    // A real Focus works some of the poison and rot out (a Blitz returned above, so it keeps both stacks whole).
    for (const S of Object.values(D.STACK_ELEMENTS)) if (u[S.key] > 0) {
      u[S.key] = Math.floor(u[S.key] * S.focusKeep);
      const icon = S.key === 'poison' ? '🧪' : '🩻';
      log(B, u[S.key] > 0 ? `${icon} ${u.name}'s ${S.key} fades to ${fmt(u[S.key])} as they focus.` : `${icon} ${u.name} focuses the ${S.key} out.`, 'eff');
    }
    log(B, `🌀 ${u.name} focuses [+❤️${fmt(healed)} | +🗡️${atkG} | +🛡️${defG}] · ST ${u.stamina}`, 'focus');
    if (u.cls === 'TACTICIAN' && u.blockFocus) {
      u.blockFocus = false;
      craftStrategy(B, u);
    }
    finishFocus(B, u, before, logStart, firstDigiFocus);
    return true;
  }

  function finishFocus(B, u, before, logStart, firstDigiFocus) {
    recordEffectGains(u, 'focusGains', before, B, logStart);
    if (firstDigiFocus && u.tr.digiFocusRound <= D.DIGIVOLUTION.freeFocusRound && canResolve(u)) {
      resolve(B, u);
    }
  }

  function focusHooks(B, u, skipOwn) {
    if (!skipOwn) hook(B, 'focus', u);
    for (const f of foesOf(B, u)) hook(B, 'oppFocus', f);
  }

  /** by: who did the healing, for the battle report (the fighter itself unless given). */
  function heal(B, u, amount, by = u) {
    const h = Math.max(0, Math.min(Math.round(amount), u.maxHp - u.hp));
    u.hp += h; u.stats.healed += h; by.stats.mended = (by.stats.mended || 0) + h;
    if (h > 0) ev(B, u, h, 'heal');
    return h;
  }

  function substituted(B, target, damage) {
    if (damage <= 0 || hook(B, 'substitute', target, damage) !== true) return false;
    ev(B, target, 0, 'miss');
    return true;
  }

  /** A trait copy hits for a share of the damage. */
  const damageShare = u => u.tr?.power || 1;
  function dealRaw(B, src, t, amount, kind) {
    const damage = Math.round(amount * (src && src !== t ? damageShare(src) : 1));
    if (src && src !== t && substituted(B, t, damage)) return 0;
    return applyDamage(B, src, t, damage, kind);
  }

  function applyDamage(B, src, t, amount, kind) {
    const a = Math.max(0, Math.round(amount));
    t.hp -= a; t.stats.taken += a;
    if (src) src.stats.dealt += a;
    if (t.ult != null) {
      const M = D.BATTLE_RULES.ultMeter, share = Math.min(1, a / t.maxHp);
      if (t.hp > 0) chargeUlt(B, t, M.taken * share);
      if (src && src !== t && src.side !== t.side) chargeUlt(B, src, M.dealt * share);
    }
    if (t.healRate) t.healStore += a * t.healRate;
    ev(B, t, a, kind || 'dmg');
    if (t.hp <= 0) handleDeath(B, t);
    return a;
  }

  function handleDeath(B, t) {
    if (t.dead) return;
    if (!t._final && hook(B, 'death', t, false) === true && t.hp > 0) return;
    if (t.mechanics.includes('ALMIGHTY_WILL') && !t._final && !t.tr.will) {
      t.tr.will = 1; t.hp = Math.round(t.maxHp * 0.25); t.resolved = false; t.focusCount = Math.max(1, t.focusCount);
      hook(B, 'endResolve', t);
      t.atk = Math.round(t.atk * 1.25); t.def = Math.round(t.def * 1.25);
      anim(B, { type: 'resolve', actor: t.uid });
      log(B, `👁️ ALMIGHTY WILL! ${t.name} refuses to fall and can Resolve again!`, 'boss');
      return;
    }
    if (t.mechanics.includes('REGENERATION') && !t.regenUsed && !t._final) {
      t.regenUsed = true; t.hp = Math.round(t.maxHp * 0.6);
      anim(B, { type: 'resolve', actor: t.uid });
      log(B, `♾️ REGENERATION! ${t.name} rises again with ${fmt(t.hp)} HP!`, 'boss');
      return;
    }
    if (t.abyssRevive && !t._final) {
      t.hp = Math.max(1, Math.round(t.maxHp * t.abyssRevive));
      t.abyssRevive = 0;
      t.abyssRevived = true;
      anim(B, { type: 'resolve', actor: t.uid });
      log(B, `Deathless! ${t.name} returns with ${fmt(t.hp)} HP.`, 'eff');
      return;
    }
    t.hp = 0; t.dead = true;
    anim(B, { type: 'ko', actor: t.uid });
    log(B, `💀 ${t.name} has fallen!`, 'ko');
  }

  function checkEnd(B) {
    if (B.over) return true;
    if (!alive(B, 'enemy').length) { B.over = true; B.winner = 'party'; log(B, '🏆 Victory!', 'sys'); }
    else if (!alive(B, 'party').length) { B.over = true; B.winner = 'enemy'; log(B, '☠️ Your party has been defeated...', 'sys'); }
    return B.over;
  }

  // ---------------------------------------------------------------------
  //  Actions
  // ---------------------------------------------------------------------
  function moveAction(u, slot) {
    const m = u.moves[slot];
    if (!m || (u.side === 'party' && !slotUnlocked(u, slot))) {
      return { action: slot, locked: true, cost: COST[slot], unlockLevel: D.SLOT_UNLOCK[slot] };
    }
    const sourceSlot = m.slot || (m.type ? 'enhancer' : slot);
    const unbound = sourceSlot === 'basic' && u.unboundStarter && u.universe === 'Unbound';
    let cost = COST[m.phaseSlot || sourceSlot];
    if (m.type === 'GAMBLE') cost = Math.max(cost, u.stamina);
    if (!m.type && (u.sneak > 0 || (unbound && u.stamina > D.UNBOUND.staminaThreshold))) cost = 0;
    // `ult` marks an Ultimate under the meter rule: { now, max }. It stays disabled until the meter is full.
    const ult = u.ult != null && !m.type && (m.phaseSlot || sourceSlot) === 'ultimate' ? { now: Math.floor(u.ult), max: D.BATTLE_RULES.ultMeter.max } : null;
    return { action: slot, move: m, cost, ...(ult && { ult, needsCharge: !ultReady(u) }), enabled: u.stamina >= cost && (!ult || ultReady(u)), target: m.type ? ENHANCERS[m.type].target : 'enemy' };
  }

  const needsFocus = u => !D.SLOT_ORDER.some(slot => moveAction(u, slot).enabled);

  /** Resolve and Blitz share a level lock (D.RESOLVE_UNLOCK). */
  const focusMovesUnlocked = u => (u.level || 1) >= D.RESOLVE_UNLOCK;
  const digiRound = (B, u) => Math.max(1, B.round - (u.tr.digiStartRound || 1) + 1);
  function digivolutionCountdown(B, u) {
    if (B.over || u.dead || u.universe !== 'Digimon' || !focusMovesUnlocked(u) ||
        u.tr.digiResolved || u.tr.digiFocusRound || (u.resolved && !u.tr.digivolvedForm)) return 0;
    return Math.max(0, D.DIGIVOLUTION.freeFocusRound - digiRound(B, u) + 1);
  }
  function canResolve(u) {
    if (!focusMovesUnlocked(u)) return false;
    if (u.universe === 'Digimon') {
      if (u.tr.digiResolved || (u.resolved && !u.tr.digivolvedForm)) return false;
      return u.tr.digivolvedForm ? !!u.tr.digiFocusRound : u.focusCount >= 1;
    }
    const T = trait(u);
    if (T && T.resolves > 1) return u.focusCount >= 1 && (u.tr.res || 0) < T.resolves && (!u.resolved || u.tr.res === 1);
    return u.focusCount >= 1 && !u.resolved;
  }

  function actionList(B, u) {
    const list = D.SLOT_ORDER.map(slot => moveAction(u, slot));
    list.push({ action: 'block', cost: COST.block, enabled: u.stamina >= COST.block && !u.blockDisabled, target: 'none' });
    if (u.tr?.copyOf) return list; // a trait copy only spends the stamina it was given
    // Blitz and Resolve unlock at D.RESOLVE_UNLOCK. In battle, Blitz also needs a first Focus (Assassins: from the start).
    const levelOk = focusMovesUnlocked(u);
    const blitzReady = levelOk && (u.cls === 'ASSASSIN' || u.focusCount >= 1);
    list.push({ action: 'blitz', cost: u.stamina, enabled: blitzReady && (u.stamina <= D.BLITZ_MAX || u.cls === 'ASSASSIN' || !!titleHas(u, 'BLITZ')), requiresLevel: !levelOk, requiresFocus: levelOk && !blitzReady, target: 'none' });
    list.push({ action: 'resolve', cost: 0, enabled: canResolve(u), requiresLevel: !levelOk, target: 'none' });
    const summonLocked = !summonLevelUnlocked(u);
    const unlockLevel = summonLocked ? D.RESOLVE_UNLOCK : undefined;
    if (u.summon) {
      const sealed = !!u.tr?.summonSealed;
      const requiresResolve = !summonLocked && !sealed && !summonUnlocked(u);
      list.push({ action: 'summon', cost: 0, enabled: !summonLocked && !sealed && !requiresResolve && u.summonUses > 0, locked: summonLocked, unlockLevel, requiresResolve, sealed, target: summonTarget(u.summon), free: true, summon: u.summon });
    }
    return list;
  }

  function penetration(u, el, crit, sneak) {
    // Draconic fuses the Basic and Special, so it penetrates whatever either of those two elements penetrates.
    if (el === 'DRACONIC') {
      const parts = draconicSources(u).map(source => penetration(u, source.element, crit, sneak));
      return { barrier: parts.some(p => p.barrier), parry: parts.some(p => p.parry), shield: parts.some(p => p.shield) };
    }
    const all = sneak || el === 'DARK' || (el === 'ENERGY' && crit);
    return {
      barrier: all || ['PSYCHIC', 'GRAVITY', 'TIME'].includes(el),
      parry: all || !!titleHas(u, 'OBLITERATE') || ['GRAVITY', 'TIME', 'EARTH', 'BLEED', 'POISON', 'SLEEP', 'ROT'].includes(el),
      shield: all || !!titleHas(u, 'PIERCE') || ['POISON', 'SLEEP', 'GUN', 'ROT'].includes(el),
    };
  }

  /** Read-only move preview, using the same protection rules as strike(). */
  /** Battle intel: each side remembers how a foe's affinities answered its elements (immune / absorb / repel / resist /
   *  weak), so the AI stops feeding a repel and leans on known weaknesses. Plain data on B.intel[side][uid][element].
   *  // Godot: Dictionary on the battle state; the log line maps to an "intel_learned" signal. */
  const BLOCKING = ['immune', 'absorb', 'repel'];
  const AFFINITY_KINDS = ['weak', 'resist', 'immune', 'absorb', 'repel'];
  const affinityVerb = (kind, el) => `${kind === 'weak' ? 'is weak to' : kind === 'immune' ? 'is immune to' : kind + 's'} ${el}`;
  /** Who a creature is across battles: its card, else its name. The party's knowledge is saved under this key. */
  function creatureKey(u) { return u.card || u.name; }
  /** Every affinity a unit really has, as [element, kind] pairs. */
  //  One per element, by the precedence attackAffinity uses (immune > absorb > repel > weak > resist).
  function affinityPairs(t) {
    const seen = new Set(), out = [];
    for (const kind of ['immune', 'absorb', 'repel', 'weak', 'resist']) for (const el of t[kind] || []) if (!seen.has(el)) { seen.add(el); out.push([el, kind]); }
    return out;
  }
  /** Record that `side` now knows t's `kind` for `el`. Returns true when it is new. */
  function noteAffinity(B, side, t, el, kind) {
    const known = ((B.intel ||= {})[side] ||= {})[t.uid] ||= {};
    if (known[el] === kind) return false;
    known[el] = kind;
    return true;
  }
  function learnAffinity(B, u, t, el, affinity) {
    if (!affinity || affinity === 'pierce' || !u || !t || u.side === t.side) return;
    if (affinity === 'weak' && !t.weak.includes(el)) return; // Exposed isn't an element weakness
    if (!noteAffinity(B, u.side, t, el, affinity)) return;
    // The party learns every affinity it runs into; the enemy's learning is only told when it matters (a block).
    if (u.side === 'party' || BLOCKING.includes(affinity)) {
      log(B, `🧠 ${u.side === 'party' ? 'Learned' : 'The enemy learns'}: ${t.name} ${affinityVerb(affinity, el)}.`, 'eff');
      ev(B, t, 0, 'learn');
    }
  }
  /** Psychic insight: every Psychic attack that reaches its target reveals one affinity the attacker's side
   *  doesn't know yet (seeded pick), whether or not the Psychic effect triggers. */
  function psychicInsight(B, u, t) {
    const unknown = affinityPairs(t).filter(([el, kind]) => knownAffinity(B, u.side, t, el) !== kind);
    if (!unknown.length) return;
    const [el, kind] = pick(unknown);
    noteAffinity(B, u.side, t, el, kind);
    log(B, `🔮 Psychic insight: ${t.name} ${affinityVerb(kind, el)}.`, 'eff');
    ev(B, t, 0, 'learn');
  }
  function knownAffinity(B, side, t, el) { return ((B.intel && B.intel[side] || {})[t.uid] || {})[el] || null; }

  function attackAffinity(u, t, element, reflected = false) {
    const blocked = t.immune.includes(element) ? 'immune'
      : t.absorb.includes(element) ? 'absorb' : !reflected && t.repel.includes(element) ? 'repel' : null;
    if (t.tr?.strategyWeak?.includes(u.uid)) return 'weak';
    if (!u.tr?.talismanSealed && u.tr?.strategyTalisman) {
      return blocked || t.resist.includes(element) ? 'pierce' : null;
    }
    const talisman = !u.tr?.talismanSealed && u.talisman === element;
    if (blocked && !talisman) return blocked;
    if (t.weak.includes(element) || t.tr.exposed) return 'weak';
    const resisted = t.resist.includes(element) && !u.isBoss;
    if (!talisman && resisted) return 'resist';
    return talisman && (blocked || resisted) ? 'pierce' : null;
  }

  function moveMatchup(u, t, m) {
    if (!u || !t || !m?.element) return { affinity: null, defenses: [], engagement: null };
    const el = m.element, defenses = [];
    const engagement = el === 'DRACONIC' ? null : engagementInfo(u.atk, t.def);
    if (el === 'DRACONIC') return { affinity: { text: 'FIXED AP', tone: 'strong' }, defenses: (pierce => ['Barrier', 'Parry', 'Shield'].filter((_, i) => [t.barrier, t.parry, t.shield][i] > 0).map(name => pierce[name.toLowerCase()] ? { text: `Pierces ${name}`, tone: 'pierce' } : { text: `${name} ${{ Barrier: 'blocks', Parry: 'counters', Shield: 'absorbs' }[name]}`, tone: 'guard' }))(penetration(u, el, !!(u.tr.cursed || u.critStrikes > 0), u.sneak > 0)) };
    const affinity = ({
      immune: { text: 'IMMUNE', tone: 'danger' }, absorb: { text: 'ABSORBS', tone: 'danger' },
      repel: { text: 'REPELS', tone: 'danger' }, weak: { text: 'WEAK ×1.6', tone: 'strong' },
      resist: { text: 'RESISTS ×0.45', tone: 'resist' }, pierce: { text: 'TALISMAN PIERCE', tone: 'pierce' },
    })[attackAffinity(u, t, el)] || null;
    if (affinity?.tone === 'danger') return { affinity, defenses, engagement };
    const pierce = penetration(u, el, !!(u.tr.cursed || u.critStrikes > 0), u.sneak > 0);
    if (t.barrier > 0) defenses.push({ text: pierce.barrier ? 'Pierces Barrier' : el === 'ENERGY' ? 'Crit pierces Barrier' : 'Barrier blocks', tone: pierce.barrier ? 'pierce' : 'guard' });
    if (t.parry > 0) defenses.push({ text: pierce.parry ? 'Bypasses Parry' : el === 'ENERGY' ? 'Crit bypasses Parry' : 'Parry counters', tone: pierce.parry ? 'pierce' : 'guard' });
    if (t.shield > 0) defenses.push({ text: pierce.shield ? 'Pierces Shield' : el === 'ENERGY' ? 'Crit pierces Shield' : 'Shield absorbs', tone: pierce.shield ? 'pierce' : 'guard' });
    if (t.blocking && el === 'GRAVITY') defenses.push({ text: 'Disables Block on hit', tone: 'pierce' });
    return { affinity, defenses, engagement };
  }

  /** Perform an action. Returns {ok, msg}. On ok the turn is over. */
  function act(B, u, action, targetUid) {
    return withStatEvents(B, () => {
      const priorFocus = u.focusCount;
      const wave = u.moves[action]?.type === 'WAVE' ? u.moves[action] : null;
      const spent = wave ? wavePower(u, wave) : 0;
      const result = actInner(B, u, action, targetUid);
      if (result.ok && !result.keepTurn && action !== 'summon' && u.focusCount === priorFocus) {
        decayWave(u);
        if (wave) {
          result.waveSpent = { from: spent, to: wavePower(u, wave) };
          log(B, `🌊 ${u.name}'s Wave charge: ${fmt(spent)} → ${fmt(result.waveSpent.to)} AP.`, 'enh');
        }
      }
      return result;
    });
  }
  /** Chance (0..1) that a party gets away from an ambush: average Speed against average Speed. Anything with `spd` will do. */
  function runChance(party, foes, tries = 0) {
    const mean = list => list.reduce((sum, x) => sum + Math.max(1, x.spd), 0) / Math.max(1, list.length), R = D.RUN;
    return clamp(R.even + R.perDouble * Math.log2(mean(party) / mean(foes)) + R.perTry * tries, R.min, R.max);
  }
  const rollRun = (party, foes, tries) => chance(runChance(party, foes, tries));
  /** The acting fighter leads a run from the fight. True: the party is away and the caller leaves the battle. False: the turn is spent. */
  function tryRun(B, u) {
    if (root.AVEngine.rollRun(alliesOf(B, u), foesOf(B, u), B.runs || 0)) { log(B, '🏃 The party gets away!', 'eff'); return true; }
    B.runs = (B.runs || 0) + 1; u.lastTurnAction = 'run'; decayWave(u);
    log(B, `🏃 ${u.name} looks for a way out, but there is none. The turn is lost.`);
    return false;
  }
  function actInner(B, u, action, targetUid) {
    if (B.over) return { ok: false, msg: 'Battle is over.' };
    const entry = actionList(B, u).find(a => a.action === action);
    if (!entry || entry.locked) return { ok: false, msg: entry?.unlockLevel ? `Unlocks at level ${entry.unlockLevel}.` : 'That move is not available.' };
    if (entry.sealed) return { ok: false, msg: 'Strategy sealed this Summon for this battle.' };
    if (entry.requiresResolve) return { ok: false, msg: 'Use Resolve to unlock your summon.' };
    if (entry.requiresLevel) return { ok: false, msg: `${action === 'blitz' ? 'Blitz' : 'Resolve'} unlocks at Lv ${D.RESOLVE_UNLOCK}.` };
    if (entry.requiresFocus) return { ok: false, msg: 'Blitz unlocks after your first Focus this battle (Assassins can Blitz from the start).' };
    if (entry.needsCharge) return { ok: false, msg: `Ultimate ${entry.ult.now}% charged. Focus and fight to fill it.` };
    if (!entry.enabled) return { ok: false, msg: action === 'blitz' ? `You can only blitz at ${D.BLITZ_MAX} stamina or lower.` : action === 'focus' ? `Focus becomes available at ${D.UNBOUND.staminaThreshold} ST or less.` : action === 'summon' ? 'Your summon needs you to Focus before it can be called again.' : 'Not enough stamina!' };
    if (action === 'focus') {
      const consumed = focus(B, u);
      u.blockDisabled = false;
      checkEnd(B);
      return { ok: true, keepTurn: !consumed && !B.over && !u.dead };
    }
    let target = targetUid ? byUid(B, targetUid) : null;
    if (entry.target === 'enemy' && (!target || target.dead || target.side === u.side)) target = foesOf(B, u)[0];
    if (entry.target === 'ally' && (!target || target.dead || target.side !== u.side)) target = u;
    if (entry.target === 'any' && (!target || target.dead || target === u)) target = foesOf(B, u)[0];
    if (entry.target === 'all' && (!target || target.dead)) target = u;
    if (entry.target === 'self') target = u;

    const mv = u.moves[action];
    const animSide = entry.target === 'any' || entry.target === 'all' ? (target && target.side !== u.side ? 'enemy' : 'ally') : entry.target;
    if (action !== 'summon') anim(B, { type: mv?.slot || action, actor: u.uid, target: target ? target.uid : null, element: mv ? (mv.element || null) : null, comboElements: mv?.element === 'DRACONIC' ? draconicSources(u).map(m => m.element) : null, enh: mv && mv.type ? mv.type : null, arm: !!mv && u.arm?.move?.id === mv.id, side: animSide, name: mv ? mv.name : action === 'resolve' ? 'Resolve' : action === 'blitz' ? 'Blitz' : action === 'block' ? 'Block' : null });
    if (entry.ult) u.ult = 0;
    if (mv?.type) enhance(B, u, target, mv, entry.cost);
    else if (mv) attack(B, u, action, target, entry.cost);
    else if (action === 'block') block(B, u);
    else if (action === 'blitz') {
      // Speed blitz: spend all stamina and Focus at once (bigger ATK/DEF gains, no heal). It ends this turn, but unlike
      // a normal Focus it doesn't cost the next one: you come back with Focus stamina and act.
      // Poison and Rot go off on a Blitz too, so it can't be used to sit out a stack. Knocked out by poison: no Focus.
      blitz(B, u);
      stackTick(B, u, 'blitzing');
      if (!u.dead) focus(B, u);
      checkEnd(B);
      return { ok: true, keepTurn: false };
    }
    else if (action === 'resolve') resolve(B, u);
    else if (action === 'summon') { doSummon(B, u, target, false); checkEnd(B); return { ok: true, keepTurn: !B.over && !u.dead }; }
    const arm = u.arm?.move;
    const armUsed = !!arm && mv?.id === arm.id;
    // Using a Move Arm counts toward learning it: after MOVE_ARMS.learnUses[slot] uses the wearer learns it for good
    // (the game moves it into their moves after the battle). No Essence is spent.
    if (armUsed && !arm.learned) {
      arm.armUses = (arm.armUses || 0) + 1;
      if (arm.armUses >= armUsesToLearn(arm)) {
        arm.learned = true;
        log(B, `📘 ${u.name} learned ${arm.name}!`, 'eff');
        B.events.push({ uid: u.uid, amount: 0, kind: 'armLearned', id: arm.id });
      }
    }
    const armTrained = armUsed && (arm.armLevel < MAX_ARM_LEVEL || arm.armUses === armUsesToLearn(arm));
    if (armUsed && arm.armLevel < MAX_ARM_LEVEL) {
      const previousAp = moveApAt(arm, u.armApLevel);
      arm.armXp += A.xpPerUse;
      const needed = armXpToNext(arm);
      if (arm.armXp >= needed) {
        arm.armLevel++;
        arm.armXp = arm.armLevel === MAX_ARM_LEVEL ? 0 : arm.armXp - needed;
        mv.ap += moveApAt(arm, u.armApLevel) - previousAp;
        mv.armLevel = arm.armLevel;
        log(B, `🦾 ${arm.name} reached Lv ${arm.armLevel}!`, 'eff');
      }
      mv.armXp = arm.armXp;
    }
    u.lastTurnAction = action;
    if (action !== 'block') u.blockDisabled = false;
    checkEnd(B);
    const keepTurn = action === 'resolve' && !!trait(u)?.resolveKeepsTurn && !B.over && !u.dead;
    return { ok: true, armTrained, ...(keepTurn && { keepTurn }) };
  }

  // ---------------- Summons (pets) ----------------
  const PROT = ['SHIELD', 'BARRIER', 'PARRY'];
  function summonTarget(s) {
    if (PROT.includes(s.type)) return 'self';
    if (!s.attack && ENHANCERS[s.type]) return ENHANCERS[s.type].target;
    return 'enemy';
  }
  /** Call an unlocked summon without spending the turn. Trait calls can waive the charge. */
  function doSummon(B, u, t, free) {
    const s = u.summon; if (!s || !summonUnlocked(u) || (!free && u.summonUses <= 0)) return;
    u.stats.summons++;
    if (!free) u.summonUses--;
    const boost = (u.cls === 'SUMMONER' ? 1.5 : 1) * (s.universe === 'Soul Eater' && u.universe === 'Soul Eater' ? 2 : 1);
    const sc = gearScale(u);
    const side = summonTarget(s);
    const animSide = side === 'any' || side === 'all' ? (t && t.side !== u.side ? 'enemy' : 'ally') : side;
    anim(B, { type: 'summon', actor: u.uid, target: t ? t.uid : null, element: ELEMENTS[s.type] ? s.type : null, side: animSide, name: s.ability || s.name });
    if (PROT.includes(s.type)) {
      if (s.type === 'SHIELD') { const v = Math.round(s.power * sc * 2 * boost); u.shield += v; log(B, `🧬 ${s.name} uses ${s.ability}: +${fmt(v)} Shield for ${u.name}.`, 'summon'); }
      if (s.type === 'BARRIER') { const v = u.cls === 'SUMMONER' ? 2 : 1; u.barrier += v; log(B, `🧬 ${s.name} uses ${s.ability}: +${v} Barrier.`, 'summon'); }
      if (s.type === 'PARRY') { const v = u.cls === 'SUMMONER' ? 3 : 2; u.parry += v; log(B, `🧬 ${s.name} uses ${s.ability}: +${v} Parry.`, 'summon'); }
    } else if (!s.attack && ENHANCERS[s.type]) {
      const saved = u.moves.enhancer, st = u.stamina;
      u.moves.enhancer = { name: `${s.name}'s ${s.ability}`, type: s.type, ap: Math.round(ENHANCERS[s.type].ap(u.level) * 0.6 * boost) };
      enhance(B, u, t || (side === 'all' ? u : foesOf(B, u)[0]));
      u.moves.enhancer = saved; u.stamina = st;
    } else if (s.mix) { // the caller's own Basic and Special in one fused hit, at D.SUMMON_MIX.share of their power (a Summoner's boost applies)
      if (!t || t.dead || t.side === u.side) t = foesOf(B, u)[0];
      if (!t) return;
      log(B, `🧬 ${u.name} summons ${s.name}!`, 'summon');
      strike(B, u, t, { name: s.ability, element: 'DRACONIC', slot: 'summon', share: D.SUMMON_MIX.share * boost }, 0, { slot: 'summon', staminaBefore: u.stamina, summon: true });
    } else {
      if (!t || t.dead || t.side === u.side) t = foesOf(B, u)[0];
      if (!t) return;
      const ap = Math.round(s.power * sc * 0.85 * boost);
      log(B, `🧬 ${u.name} summons ${s.name}!`, 'summon');
      strike(B, u, t, { name: s.ability, element: s.type, slot: 'summon' }, ap, { slot: 'summon', staminaBefore: u.stamina, summon: true, forceCrit: s.universe === 'Soul Eater' && u.universe === 'Soul Eater' });
    }
    hook(B, 'summon', u, { t });
  }

  function block(B, u) {
    u.stamina -= COST.block;
    const mult = u.cls === 'TANK' ? 3 : 2;
    u.def = Math.round(u.def * mult); u.blocking = mult;
    u.blockDisabled = false;
    log(B, `🛡️ ${u.name} blocks! DEF x${mult} until their next turn.`, 'block');
    if (titleHas(u, 'STRATEGIST')) u.parry++;
    if (u.cls === 'TACTICIAN' && u.strategy < D.TACTICIAN_STRATEGY.max) {
      u.blockFocus = needsFocus(u);
      if (u.blockFocus) log(B, `♟️ ${u.name} will craft a Strategy Point when they enter Focus.`, 'eff');
    }
    hook(B, 'block', u);
    stackTick(B, u, 'blocking', 'block');
  }

  function strategyProtection(tier) {
    const T = D.TACTICIAN_STRATEGY;
    const n = clamp(tier || 1, 1, T.protections.length);
    return { parry: T.protections[n - 1], barrier: T.protections[n - 1], shield: n * T.shieldPerTier };
  }

  function craftStrategy(B, u) {
    if (u.strategy >= D.TACTICIAN_STRATEGY.max) return;
    const foes = foesOf(B, u);
    u.strategy++;
    const prefix = `♟️ ${u.name} crafted Strategy Point ${u.strategy}:`;
    let result;
    switch (u.strategy) {
      case 1: {
        const p = strategyProtection(u.tier);
        u.shield += p.shield; u.barrier += p.barrier; u.parry += p.parry;
        result = `+${p.shield} Shield, +${p.barrier} Barrier, +${p.parry} Parry.`;
        break;
      }
      case 2: foes.forEach(f => { f.tr.talismanSealed = true; }); result = 'enemy Talismans disabled.'; break;
      case 3: u.tr.strategyTalisman = true; result = 'crafted a Tactician Talisman to bypass affinities.'; break;
      case 4:
        u.critStrikes++;
        foes.forEach(f => { f.shield = f.barrier = f.parry = 0; });
        result = '+1 Critical Strike and enemy protections destroyed.';
        break;
      case 5:
        foes.forEach(f => {
          f.tr.summonSealed = true; f.summonUses = 0;
          (f.tr.strategyWeak ||= []).push(u.uid);
        });
        result = 'enemy Summons disabled and foes are weak to your damage.';
        break;
    }
    log(B, `${prefix} ${result}`, 'eff');
  }

  function blitz(B, u) {
    u.blitzBuff = u.stamina + (u.cls === 'ASSASSIN' ? u.spd : 0);
    u.stamina = 0; u.usedBlitz = true;
    if (u.cls === 'ASSASSIN') { u.sneak++; log(B, `🥷 ${u.name} gains a Sneak Attack [${u.sneak}].`); }
    log(B, `💢 ${u.name} BLITZES, pouring ${fmt(u.blitzBuff)} stamina into a speed Focus!`, 'blitz');
    u.blitzCount++;
    hook(B, 'blitz', u);
  }

  function resolve(B, u) {
    const before = effectSnapshot(u), logStart = B.log.length;
    const RR = D.RESOLVE_RULES;
    const fort = Math.round(u.maxHp * rand(RR.healMin, RR.healMax)) + Math.round(0.5 * D.RESOLVE_STAMINA * u.tier);
    const missing = Math.max(0, Math.min(1, 1 - u.hp / u.maxHp));  // measured before Resolve heals
    const atkG = Math.round(u.atk * (RR.atkBase + RR.atkMissing * missing)), defL = Math.round(u.def * RR.defLoss);
    u.stamina += D.RESOLVE_STAMINA;
    const h = heal(B, u, fort * (titleHas(u, 'SINGULARITY') ? 1.5 : 1));
    const unlocksSummon = u.summon && !summonUnlocked(u);
    u.atk += atkG; u.def = Math.max(25, u.def - defL); u.resolved = true;
    log(B, `⚡ ${u.name} RESOLVES! [+❤️${fmt(h)} | +🗡️${atkG} | -🛡️${defL} | +🌀${D.RESOLVE_STAMINA}]`, 'resolve');
    if (unlocksSummon) {
      refreshSummon(u);
      log(B, `🧬 ${u.name} can now summon ${u.summon.name}!`, 'summon');
    }
    if (u.mechanics.includes('OVERWHELMING_POWER')) { u.parry += 6; log(B, `🔄 OVERWHELMING POWER! ${u.name} gains 6 Parries!`, 'boss'); }
    const classValue = D.classValues(u.side === 'enemy' ? Math.min(u.tier, 4) : u.tier).value;
    if (u.cls === 'SWORDSMAN') { u.critStrikes += classValue + 1; log(B, `⚔️ ${u.name} gains ${classValue + 1} Critical Strikes.`); }
    if (u.cls === 'MONSTROSITY') { u.doubleStrikes += classValue; log(B, `👹 ${u.name} gains ${classValue} Double Strikes.`); }
    hook(B, 'resolve', u);
    recordEffectGains(u, 'resolveGains', before, B, logStart);
  }

  function speedMod(speed) {
    if (speed <= 10) return 3; if (speed <= 20) return 2; if (speed <= 30) return 1;
    if (speed >= 90) return -3; if (speed >= 80) return -2; if (speed >= 70) return -1; return 0;
  }

  function attackPower(B, u, m) {
    const el = m.element;
    const ap = m.ap + (u.apBuff || 0) + (u.shock || 0)
      + (el === 'WATER' ? u.waterBuff || 0 : 0) + (el === 'DEATH' ? u.reap || 0 : 0)
      + (el === 'TIME' ? Math.min(300, B.turn * 4) : 0);
    return hook(B, 'attackAp', u, ap);
  }

  function decayWave(u) {
    // Mastered Move Arms can equip an enhancer outside the Enhancer slot.
    if (D.SLOT_ORDER.some(slot => u.moves[slot]?.type === 'WAVE') || u.summon?.type === 'WAVE') u.waveDecay = (u.waveDecay || 0) + 1;
  }

  // Store half-steps, not rounded damage, so a Focus can fully undo a turn's decay.
  /** Barrier, Parry and Shield answer a hit unless it penetrates them. Returns the damage left, or -1 when the hit is stopped. */
  function throughProtections(B, u, t, m, dmg, pierce) {
    if (t.barrier > 0 && !pierce.barrier) {
      t.barrier--;
      log(B, `💠 ${t.name}'s barrier nullifies ${u.name}'s ${m.name}! [${t.barrier} left]`, 'prot');
      ev(B, t, 0, 'barrier');
      return -1;
    }
    if (t.parry > 0 && !pierce.parry) {
      t.parry--;
      const back = Math.round(dmg * 0.25);
      dmg = Math.round(dmg * 0.75);
      applyDamage(B, t, u, back, 'parry');
      log(B, `🔄 ${t.name} parries, returning ${fmt(back)} to ${u.name}! [${t.parry} left]`, 'prot');
    }
    if (t.shield > 0 && !pierce.shield) {
      const abs = Math.min(t.shield, dmg);
      t.shield -= abs; dmg -= abs;
      log(B, `🌐 ${t.name}'s shield absorbs ${fmt(abs)}${t.shield <= 0 ? ' and shatters!' : ` [${fmt(t.shield)} left]`}`, 'prot');
      if (dmg <= 0) { ev(B, t, 0, 'shield'); return -1; }
    }
    return dmg;
  }
  /** The price of a Reckless attack is a toss-up (D.RECKLESS): recoil damage from `base`, or the next turn lost. Never both. */
  function recklessCost(B, u, base) {
    const R = D.RECKLESS;
    if (chance(R.recoilChance)) {
      const r = Math.min(Math.round(base * (u.resolved ? R.recoilResolved : R.recoil)), Math.max(0, u.hp - 1));
      u.hp -= r; u.stats.taken += r; ev(B, u, r, 'recoil');
      log(B, `♻️ ${u.name} takes ${fmt(r)} recoil.`, 'dot');
    } else {
      u.recover = true;
      log(B, `♻️ ${u.name} overreaches and must recover next turn.`, 'dot');
    }
  }
  /** Wind power built up this battle by the unit's side. Every Wind attack from that side adds it as damage. */
  const windOf = (B, u) => (B.wind && B.wind[u.side]) || 0;
  function wavePower(u, m) {
    return m.ap > 0 ? Math.max(1, Math.floor(m.ap * 0.5 ** (u.waveDecay || 0))) : 0;
  }

  // Scale the enhancer before applying target-dependent effects. The crit roll
  // changes the input, not the rules for the ramp or cap.
  function enhancerPower(B, u, m, ap = m.ap) {
    const round = Math.max(1, B.round);
    if (m.type === 'DESTRUCTION' || m.type === 'BLAST') return Math.min(ap * round, 300 + 60 * u.level);
    if (m.type === 'WAVE') return wavePower(u, m);
    if (m.type === 'CREATION') return B.round % 10 === 0 ? ap : ap / (1 + 0.15 * (round - 1));
    return ap;
  }

  /** Live card numbers before critical rolls, engagement or target defenses.
   * Wind is added after engagement, so keep it separate rather than treating it as attack AP. */
  function movePower(B, u, m) {
    const ap = m.type ? enhancerPower(B, u, m) : m.element === 'DRACONIC' ? draconicAp(u, m) : attackPower(B, u, m);
    const power = { ap, wind: m.element === 'WIND' ? windOf(B, u) : 0 };
    if (m.type === 'WAVE') power.atCap = !u.waveDecay;
    return power;
  }

  /** What a Poison / Rot stack (`el`) sets off when `u` acts: the whole stack on an attack or Blitz; on a Block a share
   *  of it with a floor (D.STACK_ELEMENTS blockShare / blockMin). 0 without a stack. */
  function stackHarm(u, el, action) {
    const S = D.STACK_ELEMENTS[el], stack = u[S.key];
    if (!(stack > 0)) return 0;
    return action === 'block' ? Math.max(S.blockMin, Math.round(stack * S.blockShare)) : Math.round(stack);
  }
  const poisonHarm = (u, action) => stackHarm(u, 'POISON', action);
  /** Poison and Rot go off each time their carrier attacks, Blitzes or Blocks (`doing` names which, for the log). */
  function stackTick(B, u, doing, action) {
    if (u.poison > 0 && !u.dead) {
      const p = poisonHarm(u, action);
      dealRaw(B, null, u, p, '🧪 poison');
      log(B, `🧪 ${u.name} takes ${fmt(p)} poison damage while ${doing}.`, 'dot');
    }
    if (u.rot > 0 && !u.dead) {
      // Rot only eats max HP: it lowers max HP (never below 1); current HP falls only if it is above the new maximum.
      // Rot alone can't knock a fighter out.
      const cut = Math.min(stackHarm(u, 'ROT', action), Math.max(0, u.maxHp - 1));
      if (cut > 0) {
        u.maxHp -= cut; ev(B, u, cut, 'maxhp');
        const over = u.hp - u.maxHp;
        if (over > 0) { u.hp = u.maxHp; u.stats.taken += over; }
        log(B, `🩻 ${u.name}'s body rots while ${doing}: max HP −${fmt(cut)} (now ${fmt(u.maxHp)}).`, 'dot');
      }
    }
  }

  function attack(B, u, slot, t, cost) {
    const m = u.moves[slot];
    slot = m.slot || slot;
    const el = m.element;
    let sneak = false;
    if (u.sneak > 0) { sneak = true; u.sneak--; }
    const staminaBefore = u.stamina;
    u.stamina -= cost;
    const ap = attackPower(B, u, m);
    // Shock powers the move it rides on, then a non-Electric move discharges it: Electric fighters keep
    // the charge only by staying Electric.
    if (u.shock > 0 && el !== 'ELECTRIC') {
      log(B, `🌩️ ${u.name}'s shock discharges into ${m.name} (+${fmt(u.shock)} AP) and drops to 0.`, 'eff');
      u.shock = 0;
    }
    if (sneak) log(B, `🥷 Sneak Attack! ${u.name}'s move ${cost === 0 ? 'is free and ' : ''}ignores protections [${u.sneak} left].`);
    let hits = 1;
    if (el !== 'DRACONIC' && u.doubleStrikes > 0) { hits = 2; u.doubleStrikes--; log(B, `👹 Double Strike! [${u.doubleStrikes} left]`); }
    for (let i = 0; i < hits && !t.dead; i++) strike(B, u, t, m, ap, { slot, sneak, staminaBefore, cost });
    if (el === 'GUN' && !t.dead && chance(0.4)) {
      log(B, '🔫 Double tap!');
      strike(B, u, t, m, ap, { slot, sneak, staminaBefore, gunDouble: true });
    }
    // Once per chosen attack, outside Double Strike, gun repeats and nested strikes.
    if (u.resolved) hook(B, 'afterAttack', u, t);
    stackTick(B, u, 'attacking');
    if (el === 'TIME' && !u.dead && !u.blocking) { u.def = Math.round(u.def * 1.5); u.blocking = 1.5; log(B, `⌛ ${u.name} braces through time.`); }
  }

  // ---- Engagement: the heart of damage. Base damage = move AP × engagementMult(ATK, DEF). ----
  function engagementRatio(atk, def) { return Math.max(0, atk) / Math.max(1, def); }
  /** Multiplier on move AP for this ATK vs DEF: linear between the points of D.ENGAGEMENT.curve. */
  function engagementMult(atk, def) {
    const c = D.ENGAGEMENT.curve, r = engagementRatio(atk, def);
    if (r <= c[0][0]) return c[0][1];
    for (let i = 1; i < c.length; i++) {
      if (r <= c[i][0]) { const [x0, y0] = c[i - 1], [x1, y1] = c[i]; return y0 + (y1 - y0) * (r - x0) / (x1 - x0); }
    }
    return c[c.length - 1][1];
  }
  /** Named band for this ATK vs DEF (UI and log label only; damage uses engagementMult). */
  function engagementBand(atk, def) {
    const r = engagementRatio(atk, def);
    let band = D.ENGAGEMENT.bands[0];
    for (const b of D.ENGAGEMENT.bands) if (r >= b.from) band = b;
    return band;
  }
  function engagementInfo(atk, def) { const b = engagementBand(atk, def); return { key: b.key, name: b.name, emoji: b.emoji, ratio: engagementRatio(atk, def), mult: engagementMult(atk, def) }; }
  /** The engagement the party has against a foe right now, for name plates: measured from the party fighter whose
   *  turn it is, else from the first party fighter still standing. Null when nobody is. `by` is that fighter's uid. */
  function engagementAgainst(B, foe) {
    const now = B.units.find(u => u.uid === B.current);
    const from = now && now.side === 'party' && !now.dead ? now : B.units.find(u => u.side === 'party' && !u.dead);
    return from && foe ? { ...engagementInfo(from.atk, foe.def), by: from.uid } : null;
  }
  function baseDamage(ap, atk, def) { return Math.max(0, ap) * engagementMult(atk, def); }

  function strike(B, u, t, m, ap, o) {
    const el = m.element;
    if (el === 'DRACONIC') {
      const sources = draconicSources(u);
      // Draconic has no damage roll, but it rolls to hit like any attack, and the fused elements bring their own rules:
      // Wind never misses, Ranged builds accuracy, Energy crits from 16.
      const fused = name => sources.some(source => source.element === name);
      let roll = randInt(1, 20) + (speedMod(t.spd) - speedMod(u.spd));
      if (fused('RANGED')) { u.counters.rangedAcc = (u.counters.rangedAcc || 0) + 1; roll += Math.floor(u.counters.rangedAcc / 3); }
      // a summon's mixed hit (o.summon) leaves the caller's curse and stored Critical Strikes for their own attacks, as any summon does
      const cursed = u.tr.cursed && !o.summon; if (cursed) u.tr.cursed = false;
      const forced = o.forceCrit || cursed || (!o.summon && u.critStrikes > 0);
      if (!o.summon && u.critStrikes > 0) u.critStrikes--;
      if (titleHas(u, 'SHARPSHOOTER') && roll <= 1) roll = 2;
      let crit = forced || roll >= 20 || (fused('ENERGY') && roll >= 16);
      const saved = !crit && roll <= 1 && fused('WIND');   // Wind turned a miss into a hit
      let miss = !crit && roll <= 1 && !fused('WIND');
      if (miss && hook(B, 'miss', u, false) === true) { miss = false; crit = true; log(B, `🗡️ Feint! ${u.name}'s miss becomes a critical hit.`, 'eff'); }
      if (!miss && titleHas(t, 'FORESIGHT') && chance(0.1)) miss = true;
      if (miss) { log(B, `💨 ${u.name}'s ${m.name} misses ${t.name}!`, 'miss'); ev(B, t, 0, 'miss'); return; }
      const critMult = crit ? (trait(u)?.critMult || 2.5) : 1;
      // With Wind fused in, the fusion feeds and uses the side's Wind power, as a Wind move does.
      let fixed = Math.round(draconicAp(u, m) * critMult);
      if (fused('WIND')) {
        if (crit || saved) { const gain = Math.round(fixed * D.WIND.share[u.side]); B.wind[u.side] = windOf(B, u) + gain; log(B, `🌪️ Wind power rises by ${fmt(gain)} for ${u.name}'s whole side!`); }
        fixed += windOf(B, u);
      }
      const damage = throughProtections(B, u, t, m, fixed, penetration(u, el, crit, o.sneak));
      if (damage < 0) return;
      log(B, `🐲 ${u.name}'s ${m.name} ${crit ? 'CRITICALLY hits' : 'hits'} ${t.name} for ${fmt(damage)} fixed damage (${sources.map(source => source.element).join(' + ')})!`, u.side === 'party' ? 'hit' : 'ehit');
      const dealt = applyDamage(B, u, t, damage, crit ? 'crit' : 'dmg');
      if (u.siphon && !u.dead) { const h = heal(B, u, u.siphon + dealt * 0.1); if (h) log(B, `🩸 ${u.arm.n} siphons ${fmt(h)} HP.`, 'heal'); }
      hook(B, 'afterHit', u, { t, dealt, el, cost: o.cost, follow: o.follow });
      const share = m.share == null ? 1 : m.share;
      for (const source of sources) elementEffect(B, u, t, source, Math.round(source.ap * share), o);
      if (!o.summon) for (const source of sources) { // Time's brace and Reckless's price belong to the caller's own attacks
        if (source?.element === 'TIME' && !u.dead && !u.blocking) { u.def = Math.round(u.def * 1.5); u.blocking = 1.5; log(B, `⌛ ${u.name} braces through time.`, 'eff'); }
        if (source?.element === 'RECKLESS' && !u.dead) {
          recklessCost(B, u, source.ap);
        }
      }
      return;
    }
    // --- base damage: move AP × engagement ---
    const engage = engagementBand(u.atk, t.def);
    const vr = D.ENGAGEMENT.variance;
    let dmg = Math.max(D.MIN_DAMAGE, Math.round(baseDamage(ap, u.atk, t.def) * rand(1 - vr, 1 + vr)));

    // --- hit roll ---
    let roll = randInt(1, 20) + (speedMod(t.spd) - speedMod(u.spd));
    if (el === 'RANGED') { u.counters.rangedAcc = (u.counters.rangedAcc || 0) + 1; roll += Math.floor(u.counters.rangedAcc / 3); }
    let crit = false, miss = false, mult = 1;
    const cursed = u.tr.cursed && !o.summon;
    if (cursed) u.tr.cursed = false;
    const forced = o.forceCrit || cursed || (!o.summon && u.critStrikes > 0) || (el === 'SWORD' && ((u.counters.SWORD || 0) + 1) % 3 === 0);
    if (u.critStrikes > 0 && !o.summon) { u.critStrikes--; }
    if (titleHas(u, 'SHARPSHOOTER') && roll <= 1) roll = 2;
    const T = trait(u);
    if (forced || roll >= 20 || (el === 'ENERGY' && roll >= 16)) { crit = true; mult = T && T.critMult ? T.critMult : 2.5; }
    else if (roll <= 1) { miss = true; }
    else if (roll <= 6) mult = 0.7;
    else if (roll <= 15) mult = 1;
    else mult = 1.2;

    if (miss && el === 'WIND') { miss = false; mult = 1; }
    if (miss && hook(B, 'miss', u, false) === true) { miss = false; crit = true; mult = 2.5; log(B, `🗡️ Feint! ${u.name}'s miss becomes a critical hit.`, 'eff'); }
    if (!miss && titleHas(t, 'FORESIGHT') && chance(0.1)) miss = true;
    if (miss) { log(B, `💨 ${u.name}'s ${m.name} misses ${t.name}!`, 'miss'); ev(B, t, 0, 'miss'); return; }
    if (el === 'PSYCHIC' && u.side !== t.side) psychicInsight(B, u, t);
    dmg *= mult;

    // --- element / class bonuses ---
    if (el === 'PHYSICAL' && o.slot === 'ultimate' && o.staminaBefore > 80) dmg *= 1.5;
    if (el === 'RANGED' && (o.slot === 'special' || o.slot === 'ultimate')) dmg *= 1.4;
    if (el === 'RECKLESS') dmg *= u.resolved ? 3 : 2;
    if (u.magic && !D.NON_MAGIC.includes(el)) dmg *= 1 + u.magic;
    if (el === 'WIND') {
      if (crit || roll <= 1) { const gain = Math.round(dmg * D.WIND.share[u.side]); B.wind[u.side] = windOf(B, u) + gain; log(B, `🌪️ Wind power rises by ${fmt(gain)} for ${u.name}'s whole side!`); }
      dmg += windOf(B, u);
    }
    const tb = titleHas(u, 'ELEMENTAL BUFF');
    if (tb && (!tb[2] || tb[2] === el)) dmg *= 1 + (tb[1] || 20) / 100;
    const td = titleHas(t, 'ELEMENTAL DEBUFF');
    if (td && (!td[2] || td[2] === el)) dmg *= 1 - Math.min(35, td[1] || 20) / 100;
    if (t.blocking && titleHas(t, 'ENHANCED GUARD')) dmg *= 0.5;
    const r1 = hook(B, 'dmgOut', u, { dmg, el, crit, t, staminaBefore: o.staminaBefore, slot: o.slot });
    if (typeof r1 === 'number') dmg = r1;
    dmg = Math.round(dmg * damageShare(u));

    // --- affinities ---
    let tag = '';
    const affinity = attackAffinity(u, t, el, o.reflected);
    if (affinity === 'immune') { if (t.grow) t.grow.blocked[el] = (t.grow.blocked[el] || 0) + dmg; log(B, `🚫 ${t.name} is immune to ${el}!`, 'miss'); ev(B, t, 0, 'immune'); learnAffinity(B, u, t, el, affinity); return; }
    if (affinity === 'absorb') {
      const h = heal(B, t, dmg);
      log(B, `🌀 ${t.name} absorbs ${u.name}'s ${ELEMENTS[el].emoji} ${m.name} and heals ${fmt(h)}!`, 'heal');
      learnAffinity(B, u, t, el, affinity);
      return;
    }
    if (affinity === 'repel') {
      log(B, `↩️ ${t.name} repels ${u.name}'s ${m.name}!`, 'prot');
      ev(B, t, 0, 'repel');
      learnAffinity(B, u, t, el, affinity);
      strike(B, t, u, m, ap, { ...o, reflected: true, slot: o.slot, staminaBefore: t.stamina, summon: true });
      return;
    }
    if (affinity === 'weak') { dmg = Math.round(dmg * 1.6); tag = ` (${t.weak.includes(el) ? el.toLowerCase() : 'exposed'} weakness!)`; }
    if (affinity === 'resist') { dmg = Math.round(dmg * 0.45); tag = ` (${el.toLowerCase()} resisted)`; ev(B, t, 0, 'resist'); if (t.grow) t.grow.resisted[el] = (t.grow.resisted[el] || 0) + dmg; }
    if (affinity === 'pierce') tag = ' (Talisman pierce!)';
    learnAffinity(B, u, t, el, affinity);

    // --- protections ---
    if (substituted(B, t, dmg)) return;
    const r2 = hook(B, 'dmgIn', t, { dmg, el, crit, u });
    if (typeof r2 === 'number') dmg = Math.round(r2);
    if (dmg <= 0) { ev(B, t, 0, 'miss'); return; }
    const pierce = penetration(u, el, crit, o.sneak);
    const verb = crit ? 'CRITICALLY hits' : 'hits';
    dmg = throughProtections(B, u, t, m, dmg, pierce);
    if (dmg < 0) return;

    // --- Poison / Rot: no direct damage; the hit's damage becomes a stack (elementEffect → addStack) ---
    if (D.STACK_ELEMENTS[el]) {
      log(B, `${ELEMENTS[el].emoji} ${u.name}'s ${m.name} ${crit ? 'critically ' : ''}infects ${t.name}${tag}`, u.side === 'party' ? 'hit' : 'ehit');
      hook(B, 'afterHit', u, { t, dealt: 0, el, cost: o.cost, follow: o.follow });
      elementEffect(B, u, t, m, dmg, o);
      return;
    }

    // --- apply ---
    const engageTag = engage.key === 'EVEN' ? '' : ` ${engage.emoji}`;
    log(B, `${ELEMENTS[el].emoji} ${u.name}'s ${m.name} ${verb} ${t.name} for ${fmt(Math.max(0, dmg))}${engageTag}${tag}`, crit ? 'crit' : (u.side === 'party' ? 'hit' : 'ehit'));
    const dealt = applyDamage(B, u, t, dmg, crit ? 'crit' : 'dmg');
    if (u.siphon && !u.dead) { const h = heal(B, u, u.siphon + dealt * 0.1); if (h) log(B, `🩸 ${u.arm.n} siphons ${fmt(h)} HP.`, 'heal'); }
    hook(B, 'afterHit', u, { t, dealt, el, cost: o.cost, follow: o.follow });
    // Earned affinities: a critical hit of an element you have no affinity with may leave you weak to it.
    if (crit && t.grow && !t.dead && dealt > 0 && ELEMENTS[el] && ![t.weak, t.resist, t.immune, t.repel, t.absorb].some(l => l.includes(el)) && chance(D.AFFINITY.weakChance)) {
      t.weak.push(el); t.grow.weak.push(el);
      log(B, `⚠️ The critical hit leaves ${t.name} WEAK to ${ELEMENTS[el].emoji} ${el}!`, 'eff');
    }

    // --- boss mechanics on damage dealt ---
    if (u.mechanics.includes('BLOODLUST') && u.hp < u.baseMaxHp * 0.75 && !u.dead) {
      const h = heal(B, u, dealt * 0.35);
      if (h) log(B, `🩸 BLOODLUST! ${u.name} heals ${fmt(h)}.`, 'boss');
    }
    if (crit && u.mechanics.includes('STAGGER') && !t.dead) { t.stunned = true; log(B, `💫 STAGGER! ${t.name} will lose their next turn!`, 'boss'); }
    if (t.mechanics.includes('ENRAGE') && !t.enraged && !t.dead && t.hp < t.baseMaxHp * 0.6) {
      t.enraged = true; t.atk = Math.round(t.atk * 1.5); t.def = Math.round(t.def * 1.5);
      log(B, `😤 ENRAGE! ${t.name}'s ATK and DEF surge!`, 'boss');
    }

    if (ELEMENTS[el]) elementEffect(B, u, t, m, dealt, o);
    if (el === 'RECKLESS' && !u.dead) {
      recklessCost(B, u, dealt);
    }
  }

  /** Poison / Rot: add a share of `dmg` to the target's stack (D.STACK_ELEMENTS); it hurts them each time they attack. */
  function addStack(B, t, el, dmg, mage) {
    const S = D.STACK_ELEMENTS[el]; if (!S || t.dead) return 0;
    const before = t[S.key] || 0, after = Math.min(before + dmg * (mage ? S.mageMult : S.mult), t.maxHp * S.cap), added = Math.round(after - before);
    t[S.key] = after;
    if (added > 0) {
      ev(B, t, added, S.key);
      log(B, el === 'POISON' ? `🧪 ${t.name}'s poison builds to ${fmt(Math.round(after))} — they take it every time they attack or Blitz, and half when they Block.`
        : `🩻 ${t.name}'s rot builds to ${fmt(Math.round(after))} — they take it every time they attack or Blitz, and half when they Block.`, 'eff');
    }
    return added;
  }

  function elementEffect(B, u, t, m, dmg, o) {
    const el = m.element;
    const c = u.counters[el] = (u.counters[el] || 0) + 1;
    const mage = u.cls === 'MAGE';
    const lowerStat = (unit, stat, amt) => { const a = Math.round(Math.min(amt, unit[stat] - 25)); if (a > 0) unit[stat] -= a; return Math.max(0, a); };
    switch (el) {
      case 'PHYSICAL':
        if (c % 3 === 0) { u.parry++; log(B, `🔄 ${u.name} gains a Parry from relentless strikes.`); }
        break;
      case 'FIRE':
        if (!t.dead) { const first = t.burn <= 0; t.burn += dmg * (mage ? 0.75 : 0.5); if (first) log(B, `🔥 ${t.name} is burning — damage at the start of each turn.`, 'eff'); }
        break;
      case 'ICE':
        if (c % 3 === 0 && !t.dead) {
          t.frozen = true;
          const a = lowerStat(t, 'atk', dmg * 0.1), d = lowerStat(t, 'def', dmg * 0.1);
          log(B, `❄️ ${t.name} is FROZEN! [-🗡️${a} | -🛡️${d}]`, 'eff');
        }
        break;
      case 'WATER': {
        u.waterBuff += mage ? 60 : 30;
        if (c % 3 === 0) { const s = Math.round(dmg * 0.5); u.shield += s; log(B, `💧 ${u.name} gains a ${fmt(s)} water shield.`); }
        break;
      }
      case 'EARTH': {
        const s = Math.round(dmg * (mage ? 0.5 : 0.3)); u.shield += s;
        u.def += Math.round(dmg * 0.05);
        log(B, `⛰️ ${u.name} gains a ${fmt(s)} earth shield.`);
        break;
      }
      case 'ELECTRIC':
        u.shock = Math.min(u.shock + Math.round(dmg * (mage ? 0.2 : 0.12)), 60 * u.level + 100);
        break;
      case 'PSYCHIC': {
        if (!t.dead) { const a = lowerStat(t, 'atk', dmg * 0.08), d = lowerStat(t, 'def', dmg * 0.08); if (a || d) log(B, `🔮 ${t.name}'s mind falters [-🗡️${a} | -🛡️${d}]`); }
        if (c % 3 === 0) { u.barrier++; log(B, `💠 ${u.name} gains a psychic Barrier.`); }
        break;
      }
      case 'DEATH': {
        if (t.dead) break;
        const cut = Math.round(dmg * (mage ? 0.3 : 0.2));
        t.maxHp = Math.max(1, t.maxHp - cut); t.hp = Math.min(t.hp, t.maxHp);
        // Reaping: damage dealt feeds your Death AP (like Water's tide), capped like Shock.
        const reaped = Math.round(dmg * (mage ? D.DEATH_REAP.mageMult : D.DEATH_REAP.mult));
        const capR = D.DEATH_REAP.capPerLevel * u.level + D.DEATH_REAP.capBase, gain = Math.max(0, Math.min(reaped, capR - u.reap));
        if (gain > 0) { u.reap += gain; log(B, `☠️ ${u.name} reaps ${fmt(gain)} — Death moves +${fmt(u.reap)} AP.`, 'eff'); }
        if (t.hp <= t.baseMaxHp * 0.1 && !t.isBoss) { log(B, `☠️ ${u.name} EXECUTES ${t.name}!`, 'boss'); dealRaw(B, u, t, t.hp, 'execute'); }
        break;
      }
      case 'LIFE': {
        if (!t.dead) { const cut = Math.round(dmg * 0.1); t.maxHp = Math.max(1, t.maxHp - cut); t.hp = Math.min(t.hp, t.maxHp); u.maxHp += cut; }
        const h = heal(B, u, dmg * (mage ? 0.6 : 0.4));
        if (h) log(B, `❤️‍🔥 ${u.name} drains ${fmt(h)} life.`, 'heal');
        break;
      }
      case 'LIGHT':
        u.atk += Math.round(dmg * (mage ? 0.08 : 0.05));
        if (!t.dead) t.lightStored += dmg * 0.4;
        break;
      case 'DARK': {
        if (t.dead) break;
        const s = Math.min(t.stamina, mage ? 20 : 15); t.stamina -= s;
        if (s) log(B, `🌑 ${t.name} loses ${s} stamina.`);
        break;
      }
      case 'POISON': case 'ROT':
        addStack(B, t, el, dmg, mage);
        break;
      case 'NATURE': {
        if (!t.dead) { lowerStat(t, 'atk', dmg * 0.06); lowerStat(t, 'def', dmg * 0.06); }
        const amt = Math.round(dmg * (mage ? 0.5 : 0.35)); u.maxHp += Math.round(amt * 0.3);
        const h = heal(B, u, amt); if (h) log(B, `🌿 ${u.name} saps ${fmt(h)} vitality.`, 'heal');
        break;
      }
      case 'SLEEP':
        if (t.dead) break;
        t.sleepDmg += dmg * 0.5;
        // counted on the target: every 2nd SLEEP hit it takes, from any attacker, adds a Rest
        t.sleepHits = (t.sleepHits || 0) + 1;
        if (t.sleepHits % 2 === 0) { t.rest++; log(B, `💤 ${t.name} grows drowsy [+1 Rest → ${t.rest}].`); }
        else log(B, `💤 ${t.name} is drowsy [1/2] — one more SLEEP hit from anyone adds a Rest.`, 'eff');
        break;
      case 'BLEED':
        // counted on the target: every 2nd BLEED hit it takes, from any attacker, opens the wound
        if (t.dead) break;
        t.bleedHits = (t.bleedHits || 0) + 1;
        if (t.bleedHits % 2 === 1) log(B, `🩸 ${t.name} is bleeding [1/2] — the next BLEED hit from anyone opens the wound.`, 'eff');
        if (t.bleedHits % 2 === 0) {
          const b = Math.round(10 * B.turn + 0.05 * t.hp) * (mage ? 1.5 : 1);
          applyDamage(B, u, t, b, '🩸 bleed'); log(B, `🩸 ${t.name} bleeds for ${fmt(b)}!`, 'dot');
        }
        break;
      case 'SWORD':
        if (c % 3 === 0) { const g = Math.round(dmg * 0.1); u.atk += g; log(B, `⚔️ ${u.name}'s blade sharpens [+🗡️${g}].`); }
        break;
      case 'GRAVITY': {
        if (t.dead) break;
        const d = lowerStat(t, 'def', dmg * 0.1);
        if (t.blocking) { t.def = Math.max(25, Math.round(t.def / t.blocking)); t.blocking = 0; log(B, `🪐 ${t.name}'s block is crushed!`); }
        t.blockDisabled = true;
        log(B, `🪐 ${t.name} is pinned by gravity [-🛡️${d}, cannot block].`);
        break;
      }
      case 'GUN':
        if (o.gunDouble && !t.dead) { const d = lowerStat(t, 'def', t.def * 0.15); log(B, `🔫 ${t.name}'s defense is shredded [-🛡️${d}].`); }
        break;
    }
  }

  // ---------------------------------------------------------------------
  //  Enhancers
  // ---------------------------------------------------------------------
  function enhance(B, u, t, m = u.moves.enhancer, cost = m.type === 'GAMBLE' ? u.stamina : COST.enhancer) {
    const type = m.type;
    (u.stats.enh ||= {})[type] = (u.stats.enh[type] || 0) + 1; // counted toward class mastery after the battle
    let ap = m.ap;
    const crit = chance(0.05) && (type !== 'WAVE' || wavePower(u, m) < m.ap);
    if (crit) ap *= 2;
    u.stamina -= cost;
    const E = ENHANCERS[type];
    const pre = `${E.emoji} ${crit ? '[Critical] ' : ''}${u.name} uses ${m.name}:`;
    let msg = '';
    switch (type) {
      case 'ATK': { const g = Math.round(t.atk * ap / 100); t.atk += g; msg = `${t.name} +${g} ATK`; break; }
      case 'DEF': { const g = Math.round(t.def * ap / 100); t.def += g; msg = `${t.name} +${g} DEF`; break; }
      case 'STAM': { const g = Math.min(ap, Math.max(0, 100 - t.stamina)); t.stamina += g; msg = `${t.name} +${g} ST`; break; }
      case 'HLT': { const h = heal(B, t, ap + 0.16 * (t.maxHp - t.hp), u); msg = `${t.name} heals ${fmt(h)}`; break; }
      case 'LIFE': {
        // Steals HP from the target (foe or ally) and heals the caster by what was taken (D.LIFE_STEAL).
        // A foe loses it past shields and blocks, never more than they have left; an ally keeps at least 1 HP.
        if (!t || t === u) { msg = 'has no target to steal life from'; break; }
        const LS = D.LIFE_STEAL, want = Math.round(ap + LS.hpShare * t.hp);
        let stolen;
        if (t.side === u.side) {
          stolen = Math.min(want, Math.max(0, t.hp - 1));
          t.hp -= stolen; t.stats.taken += stolen;
          if (stolen) ev(B, t, stolen, 'drain');
        } else {
          stolen = dealRaw(B, u, t, Math.min(want, Math.max(0, t.hp)), 'drain');
        }
        const h = heal(B, u, stolen * LS.heal);
        msg = `steals ${fmt(stolen)} HP from ${t.name}${h ? ` and heals ${fmt(h)}` : ''}`; break;
      }
      case 'DRAIN': {
        // Takes stamina from a foe or ally for yourself. Left under the Focus line, the target Focuses on their next turn.
        if (!t || t === u) { msg = 'has no target to drain'; break; }
        const s = Math.min(t.stamina, ap); t.stamina -= s; u.stamina = Math.min(100, u.stamina + s);
        msg = `takes ${s} ST from ${t.name}${needsFocus(t) ? ` — ${t.name} will Focus next turn` : ''}`; break;
      }
      case 'FLOG': {
        if (!t || t === u) { msg = 'has no target to steal ATK from'; break; }
        const s = Math.round(Math.min(t.atk, 3000) * ap / 100); t.atk = Math.max(25, t.atk - s); u.atk += s; msg = `steals ${s} ATK from ${t.name}`; break;
      }
      case 'WITHER': {
        if (!t || t === u) { msg = 'has no target to steal DEF from'; break; }
        const s = Math.round(Math.min(t.def, 3000) * ap / 100); t.def = Math.max(25, t.def - s); u.def += s; msg = `steals ${s} DEF from ${t.name}`; break;
      }
      case 'RAGE': { const tgt = t || u, s = Math.round(Math.min(tgt.def, 3000) * ap / 100); tgt.def = Math.max(25, tgt.def - s); tgt.apBuff += s; msg = `${tgt.name} -${s} DEF, +${s} AP to all moves`; break; }
      case 'BRACE': { const tgt = t || u, s = Math.round(Math.min(tgt.atk, 3000) * ap / 100); tgt.atk = Math.max(25, tgt.atk - s); tgt.apBuff += s; msg = `${tgt.name} -${s} ATK, +${s} AP to all moves`; break; }
      case 'BZRK': { const tgt = t || u, s = Math.round(tgt.hp * ap / 100); tgt.hp = Math.max(1, tgt.hp - s); const g = Math.round(s * 0.25); tgt.atk += g; msg = `${tgt.name} -${fmt(s)} HP, +${g} ATK`; break; }
      case 'CRYSTAL': { const tgt = t || u, s = Math.round(tgt.hp * ap / 100); tgt.hp = Math.max(1, tgt.hp - s); const g = Math.round(s * 0.25); tgt.def += g; msg = `${tgt.name} -${fmt(s)} HP, +${g} DEF`; break; }
      case 'GROWTH': {
        const tgt = t || u, l = Math.round(tgt.maxHp * 0.1); tgt.maxHp = Math.max(1, tgt.maxHp - l); tgt.hp = Math.min(tgt.hp, tgt.maxHp);
        tgt.atk += Math.round(ap); tgt.def += Math.round(ap); tgt.apBuff += Math.round(ap);
        msg = `${tgt.name} -${fmt(l)} max HP, +${Math.round(ap)} ATK/DEF/AP`; break;
      }
      case 'STANCE': { const tgt = t || u; [tgt.atk, tgt.def] = [tgt.def, tgt.atk]; tgt.def += Math.round(ap); msg = `${tgt.name} swaps ATK/DEF → ATK ${tgt.atk} / DEF ${tgt.def}`; break; }
      case 'CONFUSE': { [t.atk, t.def] = [t.def, t.atk]; t.def = Math.max(25, t.def - Math.round(ap)); msg = `${t.name} is confused → ATK ${t.atk} / DEF ${t.def}`; break; }
      case 'FEAR': {
        const l = u.universe === 'Chainsawman' ? 0 : Math.round(u.maxHp * 0.1); u.maxHp -= l; u.hp = Math.min(u.hp, u.maxHp);
        const a = Math.round(ap);
        t.atk = Math.max(25, t.atk - a); t.def = Math.max(25, t.def - a); t.apBuff -= a;
        msg = `${t.name} trembles [-${a} ATK/DEF/AP]`; break;
      }
      case 'WAVE': {
        const v = Math.min(Math.floor(m.ap), wavePower(u, m) * (crit ? 2 : 1));
        const d = dealRaw(B, u, t, v, 'wave'); msg = `hits ${t.name} for ${fmt(d)}`; break;
      }
      case 'BLAST': { const v = enhancerPower(B, u, m, ap); const d = dealRaw(B, u, t, v, 'blast'); msg = `blasts ${t.name} for ${fmt(d)}`; break; }
      case 'CREATION': {
        const v = Math.round(enhancerPower(B, u, m, ap));
        t.maxHp += Math.round(v * 0.5); const h = heal(B, t, v, u);
        msg = `${t.name} +${fmt(Math.round(v * 0.5))} max HP, heals ${fmt(h)}`; break;
      }
      case 'DESTRUCTION': {
        const v = Math.round(enhancerPower(B, u, m, ap));
        t.maxHp = Math.max(1, t.maxHp - v); if (t.hp > t.maxHp) { t.hp = t.maxHp; }
        ev(B, t, v, 'destroy'); msg = `erases ${fmt(v)} of ${t.name}'s max HP`; break;
      }
      case 'SOULCHAIN': {
        if (!t || t === u) { msg = 'has no target to chain'; break; }
        u.stamina = ap; t.stamina = ap; msg = `chains souls with ${t.name} — both ST become ${ap}`; break;
      }
      case 'GAMBLE': {
        if (!t || t === u) { msg = 'has no target to gamble with'; break; }
        const v = randInt(500, Math.max(500, ap)); u.hp = Math.min(u.maxHp, v); t.hp = Math.min(t.maxHp, v); msg = `rolls the dice with ${t.name} — both HP become ${fmt(v)}!`; break;
      }
    }
    log(B, `${pre} ${msg}`, 'enh');
  }

  // ---------------------------------------------------------------------
  //  AI: rule-based move choice, modelled on the Discord bot's battle AI.
  //  Every choice carries `why` (a rule key) so tests and the Godot port can check decisions.
  //  Thresholds live in D.AI. Pure: reads battle state only, randomness via the seeded helpers.
  // ---------------------------------------------------------------------
  /** Deterministic damage estimate for one hit (average roll, no crits), mirroring strike(). */
  function estimateHit(B, u, t, slot, defOverride) {
    const m = u.moves[slot]; if (!m?.element || !t) return 0;
    const el = m.element;
    if (el === 'DRACONIC') {
      const pierce = penetration(u, el, u.critStrikes > 0, u.sneak > 0);
      if (t.barrier > 0 && !pierce.barrier) return 0;
      let fixed = draconicAp(u, m) * (u.critStrikes > 0 ? trait(u)?.critMult || 2.5 : 1);
      if (t.parry > 0 && !pierce.parry) fixed *= 0.75;
      if (t.shield > 0 && !pierce.shield) fixed = Math.max(0, fixed - t.shield);
      return Math.round(fixed);
    }
    if (D.STACK_ELEMENTS[el]) return 0; // Poison / Rot deal no direct damage
    const affinity = attackAffinity(u, t, el);
    if (['immune', 'absorb', 'repel'].includes(affinity)) return 0;
    const sneak = u.sneak > 0;
    const pierce = penetration(u, el, u.critStrikes > 0, sneak);
    if (t.barrier > 0 && !pierce.barrier) return 0;
    const ap = attackPower(B, u, m);
    const def = defOverride === undefined ? t.def : defOverride;
    let dmg = Math.max(D.MIN_DAMAGE, baseDamage(ap, u.atk, def));
    if (u.critStrikes > 0) dmg *= 2.5;
    if (el === 'RANGED' && slot !== 'basic') dmg *= 1.4;
    if (el === 'RECKLESS') dmg *= u.resolved ? 3 : 2;
    if (el === 'PHYSICAL' && slot === 'ultimate' && u.stamina > 80) dmg *= 1.5;
    if (u.magic && !D.NON_MAGIC.includes(el)) dmg *= 1 + u.magic;
    if (el === 'WIND') dmg += windOf(B, u);
    if (affinity === 'weak') dmg *= 1.6;
    if (affinity === 'resist') dmg *= 0.45;
    dmg *= damageShare(u);
    if (t.parry > 0 && !pierce.parry) dmg *= 0.75;
    if (t.shield > 0 && !pierce.shield) dmg = Math.max(0, dmg - t.shield);
    if (el !== 'DRACONIC' && u.doubleStrikes > 0) dmg *= 2;
    return Math.round(dmg);
  }
  /** Boss tactic state the AI reads (see MECHANICS in js/data.js). */
  function bossState(f) {
    const m = f.mechanics || [];
    return {
      bloodlust: m.includes('BLOODLUST') && f.hp < f.baseMaxHp * 0.75,          // its hits heal it 35%
      revive: (m.includes('REGENERATION') && !f.regenUsed) || (m.includes('ALMIGHTY_WILL') && !f.tr.will), // falling is not the end
      enraged: !!f.enraged,
      checking: !!(f.dmgCheck && f.dmgCheck.turns > 0),                        // a Damage Check is running on it
    };
  }
  /** True when the unit's next turn is lost to a focus, rest, stun, freeze or recovery. */
  function losesNextTurn(f) {
    return needsFocus(f) || f.rest > 0 || f.stunned || f.frozen || f.recover;
  }
  /** A foe's likely next move, judged by its stamina. */
  function likelySlot(f) {
    return ultArmed(f) && f.stamina >= D.AI.ultStamina ? 'ultimate' : f.moves.special && f.stamina >= COST.special ? 'special' : 'basic';
  }
  /** Stat enhancers: what the change is worth over the next few turns (damage gained plus damage prevented,
   *  minus any HP it costs), from estimateHit on copies of the two units. Pure: the real units are untouched. */
  function statValue(B, u, t, me, foe, hpCost) {
    const mine = estimateHit(B, me, foe, 'basic') + estimateHit(B, me, foe, u.moves.special ? 'special' : 'basic');
    const base = estimateHit(B, u, t, 'basic') + estimateHit(B, u, t, u.moves.special ? 'special' : 'basic');
    const ts = t.moves.special ? 'special' : 'basic';
    const theirs = (estimateHit(B, t, u, 'basic') + estimateHit(B, t, u, ts) - estimateHit(B, foe, me, 'basic') - estimateHit(B, foe, me, ts)) / 2;
    return D.AI.statHorizon * ((mine - base) / 2 + theirs) - (hpCost || 0);
  }
  function statChange(u, t, type, ap) {
    const me = { ...u }, foe = { ...t };
    switch (type) {
      case 'ATK': me.atk += Math.round(u.atk * ap / 100); break;
      case 'DEF': me.def += Math.round(u.def * ap / 100); break;
      case 'FLOG': { const x = Math.round(Math.min(t.atk, 3000) * ap / 100); foe.atk = Math.max(25, t.atk - x); me.atk += x; break; }
      case 'WITHER': { const x = Math.round(Math.min(t.def, 3000) * ap / 100); foe.def = Math.max(25, t.def - x); me.def += x; break; }
      case 'RAGE': { const x = Math.round(Math.min(u.def, 3000) * ap / 100); me.def = Math.max(25, u.def - x); me.apBuff += x; break; }
      case 'BRACE': { const x = Math.round(Math.min(u.atk, 3000) * ap / 100); me.atk = Math.max(25, u.atk - x); me.apBuff += x; break; }
      case 'BZRK': { const x = Math.round(u.hp * ap / 100); me.atk += Math.round(x * 0.25); return { me, foe, hpCost: x }; }
      case 'CRYSTAL': { const x = Math.round(u.hp * ap / 100); me.def += Math.round(x * 0.25); return { me, foe, hpCost: x }; }
      case 'GROWTH': me.atk += Math.round(ap); me.def += Math.round(ap); me.apBuff += Math.round(ap); return { me, foe, hpCost: Math.max(0, u.hp - (u.maxHp - Math.round(u.maxHp * 0.1))) };
      case 'STANCE': me.atk = u.def; me.def = u.atk + Math.round(ap); break;
      case 'CONFUSE': foe.atk = t.def; foe.def = Math.max(25, t.atk - Math.round(ap)); break;
      case 'FEAR': foe.atk = Math.max(25, t.atk - Math.round(ap)); foe.def = Math.max(25, t.def - Math.round(ap)); foe.apBuff -= Math.round(ap);
        return { me, foe, hpCost: u.universe === 'Chainsawman' ? 0 : Math.max(0, u.hp - (u.maxHp - Math.round(u.maxHp * 0.1))) };
      default: return null;
    }
    return { me, foe, hpCost: 0 };
  }

  /** Rules per enhancer type: returns a target uid when the enhancer is worth using now, else null.
   *  DRAIN against an incoming Ultimate returns { uid, urgent: true }: it outranks blocking. */
  function enhancerPlan(B, u, foes, target, m) {
    const A = D.AI, type = m.type, ap = m.ap, r = Math.max(1, B.round);
    const hpPct = u.hp / u.maxHp, hasUlt = ultArmed(u);
    const after = u.stamina - COST.enhancer;           // stamina left once the enhancer is paid
    const maxBy = (list, f) => list.slice().sort((a, b) => f(b) - f(a))[0];
    const allies = alliesOf(B, u);
    const hurt = allies.filter(a => a.hp / a.maxHp < A.healAllyBelow).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    const fullTurn = B.round === 1 || B.round % 10 === 0;  // CREATION hits at full power
    const ramped = ap * r >= 300 + 60 * u.level;            // BLAST / DESTRUCTION reached their cap
    // The enhancer replaces this turn's attack, so it has to be worth more than that hit.
    const bestHit = Math.max(estimateHit(B, u, target, 'basic'), estimateHit(B, u, target, u.stamina >= COST.special ? 'special' : 'basic'));
    const ultGain = hasUlt ? estimateHit(B, u, target, 'ultimate') - estimateHit(B, u, target, u.moves.special ? 'special' : 'basic') : 0;
    const worth = (tgt, v) => v > bestHit * (A.enhancerWorthBy[type] || A.enhancerWorth) ? tgt.uid : null;
    // Stat enhancers: the stat swap has to pay for the turn. The class rules pick who to aim it at.
    const statPlan = (tgt, foe) => { const c = statChange(u, foe, type, ap); return c ? worth(tgt, statValue(B, u, foe, c.me, c.foe, c.hpCost)) : null; };
    switch (type) {
      case 'DRAIN': {
        // 1. Urgent: steal stamina from a foe poised to Ultimate when denying it saves more than attacking (outranks blocking).
        const ultFoe = maxBy(foes.filter(f => {
          if (losesNextTurn(f) || !ultArmed(f) || f.stamina < A.ultStamina) return false;
          const left = f.stamina - Math.min(f.stamina, ap);
          if (left >= A.ultStamina) return false;
          const ultHit = estimateHit(B, f, u, 'ultimate');
          const nextHit = estimateHit(B, f, u, likelySlot({ ...f, stamina: left }));
          return ultHit >= u.hp || (ultHit - nextHit) / allies.length >= bestHit * A.blockWorth;
        }), f => estimateHit(B, f, u, 'ultimate'));
        if (ultFoe) return { uid: ultFoe.uid, urgent: true };
        // 2. Push a hurt ally into Focus (it heals them).
        const others = allies.filter(a => a !== u && a.stamina > 0);
        const toFocus = others.filter(a => a.hp / a.maxHp < A.healAllyBelow && a.stamina - Math.min(a.stamina, ap) < D.FOCUS_THRESHOLD).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (toFocus) return toFocus.uid;
        // 3. Steal stamina (preferring a foe, else an ally) to reach your own Ultimate.
        const foeRich = maxBy(foes.filter(f => f.stamina > 0), f => f.stamina);
        const allyRich = maxBy(others, a => a.stamina);
        const pick = (foeRich && after + Math.min(foeRich.stamina, ap) >= A.ultStamina) ? foeRich
          : (allyRich && after + Math.min(allyRich.stamina, ap) >= A.ultStamina) ? allyRich : null;
        if (pick && hasUlt && after < A.ultStamina) return worth(pick, ultGain);
        return null;
      }
      case 'STAM': {
        if (hasUlt && u.stamina < A.ultStamina && after + ap >= A.ultStamina) return worth(u, ultGain);
        const ally = allies.find(a => a !== u && ultArmed(a) && a.stamina < A.ultStamina && a.stamina + ap >= A.ultStamina);
        return ally ? ally.uid : null;
      }
      case 'FLOG': { const f = maxBy(foes.filter(f => f.atk > u.atk), f => f.atk); return f ? statPlan(f, f) : null; }
      case 'WITHER': {
        // Steal DEF so your ATK beats theirs: aim at the foe whose DEF stands in the way.
        const f = maxBy(foes.filter(f => u.atk <= f.def * 1.05), f => -f.def) || target;
        return statPlan(f, f);
      }
      case 'CONFUSE': case 'FEAR': { const f = maxBy(foes, f => f.atk); return statPlan(f, f); }
      case 'ATK': case 'DEF': case 'RAGE': case 'BRACE': case 'BZRK': case 'CRYSTAL': case 'GROWTH': case 'STANCE':
        return statPlan(u, likelySlot(target) === 'basic' ? maxBy(foes, f => f.atk) : target);
      case 'HLT': return hurt ? hurt.uid : null;
      case 'CREATION': {
        const low = allies.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        return fullTurn || B.round <= A.earlyRounds || low.hp / low.maxHp < A.creationAllyBelow ? low.uid : null;
      }
      case 'LIFE': {
        // Steal HP from a foe when the heal would be used and drain + heal beats the hit it replaces.
        // (Stealing whenever hurt made bosses with Life, like Marco and Muichiro, far harder than their tuning.)
        const d = Math.min(target.hp, Math.round(ap + D.LIFE_STEAL.hpShare * target.hp));
        return u.maxHp - u.hp >= d * D.LIFE_STEAL.heal ? worth(target, d + d * D.LIFE_STEAL.heal) : null;
      }
      case 'WAVE': {
        const v = wavePower(u, m);
        if (!u.waveDecay || v >= bestHit) return target.uid;
        const kill = foes.find(f => f.hp <= v);              // a decayed wave can still finish someone
        return kill ? kill.uid : null;
      }
      case 'BLAST': case 'DESTRUCTION': return ramped || Math.min(ap * r, 300 + 60 * u.level) >= bestHit ? target.uid : null;
      case 'SOULCHAIN': { const f = maxBy(foes, f => f.stamina); return f && u.stamina < ap && f.stamina > ap ? f.uid : null; }
      case 'GAMBLE': {
        const avg = (500 + ap) / 2, f = maxBy(foes, f => f.hp);
        return f && hpPct < A.gambleHp && u.hp < avg && f.hp > avg ? f.uid : null;
      }
    }
    return null;
  }

  function aiChoose(B, u) {
    const A = D.AI;
    const acts = actionList(B, u);
    // Poison goes off on an attack or Blitz (all of it) and on a Block (part of it): never Blitz or Block into a fatal tick.
    const selfHarm = poisonHarm(u), fatal = a => (a === 'blitz' || a === 'block') && poisonHarm(u, a) >= u.hp;
    const can = a => { const x = acts.find(y => y.action === a); return x && !x.locked && x.enabled && !fatal(a); };
    const foes = foesOf(B, u);
    const choose = (action, target, why) => ({ action, target: target ? target.uid || target : undefined, why });
    const hpPct = u.hp / u.maxHp;
    const attacks = acts.filter(a => a.enabled && a.move?.element).sort((a, b) => a.cost - b.cost).map(a => a.action);
    const canAttack = slot => attacks.includes(slot);
    // Affinities are learned by fighting (B.intel, carried between battles for the party) or by Psychic insight:
    // the AI plans against a view of each foe that holds only the affinities its side knows.
    const elOf = sl => (u.moves[sl] || {}).element;
    const views = {};
    const view = f => views[f.uid] ||= (() => {
      const known = (B.intel && B.intel[u.side] || {})[f.uid] || {}, v = { ...f };
      for (const kind of AFFINITY_KINDS) v[kind] = Object.keys(known).filter(el => known[el] === kind);
      return v;
    })();
    const blockedOn = (f, sl) => !!u.moves[sl] && BLOCKING.includes(attackAffinity(u, view(f), elOf(sl)));
    const weakOn = (f, sl) => !!u.moves[sl] && attackAffinity(u, view(f), elOf(sl)) === 'weak';
    const hit = (f, sl) => !u.moves[sl] || blockedOn(f, sl) ? 0 : estimateHit(B, u, view(f), sl);
    const score = f => {
      let s = random() * A.targetJitter;
      const best = attacks.length ? Math.max(...attacks.map(sl => hit(f, sl))) : 0;
      if (best >= f.hp) s += 100;                       // can be finished this turn
      if (best === 0 && attacks.length) s -= 60;        // known immune / absorbs / repels, or barrier
      if (attacks.some(sl => weakOn(f, sl))) s += A.weakTarget;
      if (attacks.length && attacks.every(sl => blockedOn(f, sl))) s -= A.blockedTarget;
      s += (1 - f.hp / f.maxHp) * 40;
      if (f.barrier) s -= 25;
      if (f.blocking) s -= 20;
      return s;
    };
    const target = foes.slice().sort((a, b) => score(b) - score(a))[0];
    if (!target) return { action: 'block', why: 'none' };

    // 1. Free actions first: summons never spend the turn.
    if (can('summon')) {
      const side = summonTarget(u.summon);
      const recipient = side === 'ally' || side === 'all'
        ? (['HLT', 'CREATION'].includes(u.summon.type)
            ? alliesOf(B, u).filter(ally => ally.hp < ally.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
            : u)
        : side === 'enemy' || side === 'any' ? target : u;
      if (recipient) return choose('summon', recipient, 'summon');
    }
    // 2. Boss Death Blow: be blocking when it lands (it hits on every 6th round, warned a round early).
    //    It strikes the healthiest fighter, so only they need to block.
    const deathBlow = foes.find(f => f.mechanics.includes('DEATH_BLOW'));
    const healthiest = alliesOf(B, u).every(a => a.hp <= u.hp);
    if (deathBlow && healthiest && can('block') && (B.round % 6 === 5 || (B.round % 6 === 0 && (onTrack(B) ? deathBlow.tr.deathBlow !== B.round : B.queue.includes(deathBlow.uid))))) return choose('block', null, 'deathBlow');
    // 3. Resolve when hurt (bosses resolve as soon as they can).
    //    Resolve adds stamina, so time it to land an Ultimate next (unless HP is critical).
    //    Classes whose Resolve grants Crit or Double Strikes resolve at once.
    const resolveReachesUlt = !ultArmed(u) || A.resolveNow.includes(u.cls) || u.stamina + D.RESOLVE_STAMINA >= A.ultStamina;
    if (can('resolve') && (u.isBoss || (hpPct < A.lowHpResolve && (resolveReachesUlt || hpPct < A.criticalHp)))) return choose('resolve', null, 'resolve');
    // Boss tactics, used by the boss itself:
    //  - Damage Check about to be passed: block its last turn so the party falls short and it powers up.
    //  - Bloodlust (its hits heal it), Enrage, or a revive still in hand: all-out offence, no defensive turns.
    const me = bossState(u);
    if (me.checking && can('block') && u.dmgCheck.turns === 1) {
      // Only on the check's last turn, when the party is close: one hit's worth from passing.
      const left = u.dmgCheck.need - (u.dmgCheck.start - u.hp);
      const reach = Math.max(0, ...foes.map(f => estimateHit(B, f, u, likelySlot(f))));
      if (left > 0 && left <= reach * foes.length) return choose('block', null, 'boss:stallCheck');
    }
    const bossAllIn = me.bloodlust || me.enraged || me.revive && u.isBoss;

    // 4. Poison would kill you if you attack: the player's side (A.poisonHoldSides) blocks or buffs instead, while a
    //    Block's smaller tick is survivable. Enemies attack anyway and go down to it: holding back used to stall the battle (poison
    //    only fades on a Focus). (Rot only lowers max HP, so it can't kill.)
    const attackSafe = selfHarm < u.hp || !A.poisonHoldSides.includes(u.side) || !can('block');
    // 5. Finish a foe with the cheapest attack that kills.
    if (attackSafe) for (const sl of attacks) {
      const kill = foes.find(f => hit(f, sl) >= f.hp);
      if (kill) return choose(sl, kill, 'finish');
    }
    // 6. Burst windows: free Sneak Attacks, stored Crit/Double Strikes, exposed foes (Checkmate), a damage check.
    const burst = u.sneak > 0 || u.critStrikes > 0 || u.doubleStrikes > 0 || !!target.tr.exposed || !!target.tr.strategyWeak?.includes(u.uid) || bossState(target).checking
      || foes.some(f => f.intimidate && f.intimidate.turns > 0);            // a boss presses while your party is intimidated
    // Barriers nullify a hit unless the element pierces them.
    const barred = sl => !!u.moves[sl] && target.barrier > 0 && !penetration(u, u.moves[sl].element, u.critStrikes > 0, u.sneak > 0).barrier;
    // Ultimate at 80+ stamina, but not into a block (pick an unblocking foe, or wait).
    //    Into a barrier: hold it only for a last barrier that a Basic can pop while keeping 80 stamina; against a stack of
    //    barriers, firing anyway spends the stamina and brings the next Focus sooner.
    const holdUlt = barred('ultimate') && target.barrier <= A.holdUltBarriers && u.stamina - moveAction(u, 'basic').cost >= A.ultStamina;
    // aim(slots): the first listed slot the target hasn't shown it blocks, preferring one it is weak to; else the foe
    // that takes the most from a slot it doesn't block. null when every foe is known to block every listed slot.
    const aim = slots => {
      const open = slots.filter(sl => !blockedOn(target, sl));
      const weak = open.find(sl => weakOn(target, sl));
      if (weak || open.length) return { slot: weak || open[0], target, why: weak ? 'weakness' : null };
      let best = null;
      for (const f of foes) for (const sl of slots) {
        const d = hit(f, sl);
        if (d > 0 && (!best || d > best.d)) best = { slot: sl, target: f, d };
      }
      return best && { slot: best.slot, target: best.target, why: 'learned' };
    };
    if (attackSafe && canAttack('ultimate') && (u.stamina >= A.ultStamina || u.sneak > 0) && !holdUlt) {
      if ((!target.blocking || burst) && !blockedOn(target, 'ultimate')) return choose('ultimate', target, weakOn(target, 'ultimate') ? 'ultimate:weak' : 'ultimate');
      const open = foes.find(f => !f.blocking && hit(f, 'ultimate') > 0);
      if (open) return choose('ultimate', open, blockedOn(target, 'ultimate') ? 'ultimate:learned' : 'ultimate');
    }
    if (attackSafe && burst && canAttack('special') && !barred('special')) {
      const shot = aim(['special', 'basic'].filter(canAttack));
      if (shot) return choose(shot.slot, shot.target, 'burst');
    }
    // Pop a barrier with a Special when you can: stamina spent brings the next Focus (and its stat gains) sooner.
    if (attackSafe && target.barrier > 0 && (barred('special') || barred('ultimate'))) {
      const popper = !holdUlt && canAttack('special') ? 'special' : canAttack('basic') ? 'basic' : null;
      if (popper) return choose(popper, target, 'popBarrier');
    }

    // Spend the tail of the stamina bar on Block when it will actually trigger
    // a Strategy milestone. Don't trade away an available finisher above.
    if (u.cls === 'TACTICIAN' && u.strategy < D.TACTICIAN_STRATEGY.max && can('block')
      && needsFocus({ ...u, stamina: u.stamina - COST.block })) return choose('block', null, 'strategy');

    // Speed blitz: with too little stamina for anything but a Basic, Blitz into Focus now: it ends this turn but, unlike
    // falling below 10 ST (auto Focus spends the next turn), you come back at Focus stamina and act.
    if (can('blitz') && u.stamina < COST.enhancer && !u.recover) return choose('blitz', null, 'blitz:lowStamina');

    // 7. Tempo: if the foe loses its next turn (focus, rest, stun...), keep enough stamina to hit twice.
    //    With 20–29 stamina a basic leaves 10+, so you strike again instead of focusing alongside them.
    const foeSkips = foes.length && foes.every(losesNextTurn);
    if (attackSafe && foeSkips && canAttack('basic') && u.stamina - COST.enhancer < D.FOCUS_THRESHOLD && u.stamina - moveAction(u, 'basic').cost >= D.FOCUS_THRESHOLD) return choose('basic', target, 'doubleTurn');

    // 8. DRAIN a foe's Ultimate away before it lands (better than blocking it).
    const plans = acts.filter(a => a.enabled && a.move?.type)
      .map(a => ({ action: a.action, why: 'enh:' + a.move.type, plan: enhancerPlan(B, u, foes, target, a.move) }))
      .filter(a => a.plan);
    const urgent = plans.find(a => a.plan.urgent);
    if (urgent) return choose(urgent.action, urgent.plan.uid, urgent.why);

    // Ordinary guards alternate with other actions. Free summons and skipped turns don't clear the previous guard.
    // Enemies also stay aggressive: they only guard when low on both HP and stamina (D.AI.enemyPassiveHp / Stamina).
    const mayGuard = u.side !== 'enemy' || (hpPct < A.enemyPassiveHp && u.stamina < A.enemyPassiveStamina);
    const canGuard = can('block') && !bossAllIn && mayGuard && u.lastTurnAction !== 'block' && u.barrier === 0;
    const mult = u.cls === 'TANK' ? 3 : 2;
    if (canGuard) {
      const threats = foes.filter(f => !losesNextTurn(f) && f.stamina >= A.dangerStamina).map(foe => {
        const slot = likelySlot(foe);
        return { foe, hit: estimateHit(B, foe, u, slot), guarded: estimateHit(B, foe, u, slot, u.def * mult) };
      }).filter(threat => threat.hit > threat.guarded).sort((a, b) => b.hit - a.hit);
      const threat = threats[0];
      if (threat) {
        const { foe, hit, guarded } = threat;
        if (hit >= u.hp && guarded < u.hp) return choose('block', null, 'surviveHit');
        // Allies split the risk. Against Bloodlust, a guard can also deny the boss healing.
        // On the speed track a guard lasts through every turn a faster foe takes before yours, so it is worth more.
        const hits = onTrack(B) ? Math.max(1, trackSpeed(B, foe) / trackSpeed(B, u)) : 1;
        const saved = hits * (hit - guarded) / alliesOf(B, u).length * (bossState(foe).bloodlust ? 1 + A.bloodlustHeal : 1);
        const myHit = Math.max(0, ...attacks.map(slot => estimateHit(B, u, target, slot)));
        if (u.def < foe.atk && u.def * mult > foe.atk && saved >= myHit * A.blockWorth) return choose('block', null, 'block');
      }
    }

    // 9. Enhancer: only when its rule says this is the right moment.
    if (plans.length) return choose(plans[0].action, plans[0].plan, plans[0].why);
    if (!attackSafe) return choose('block', null, 'poisoned');

    // 10. Attacks: Special unless saving for the Ultimate; then Basic; Blitz when out of stamina.
    const saving = ultArmed(u) && u.stamina >= A.ultStamina;
    const slots = [canAttack('special') && !saving && !barred('special') && 'special', canAttack('basic') && 'basic'].filter(Boolean);
    if (!slots.length && attacks.length) slots.push(attacks[0]);
    const shot = aim(slots);
    if (shot) return choose(shot.slot, shot.target, shot.why ? shot.slot + ':' + shot.why : ['special', 'basic'].includes(shot.slot) ? shot.slot : 'attack');
    if (slots.length && can('block') && u.lastTurnAction !== 'block') return choose('block', null, 'learned:noOpening');
    const support = acts.find(a => a.enabled && a.move?.type);
    if (support) return choose(support.action, support.target === 'ally' || support.target === 'all' ? u : target, 'enh:' + support.move.type);
    if (can('blitz')) return choose('blitz', null, 'blitz');
    return choose('block', null, 'fallback');
  }

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  root.AVEngine = {
    seed, getSeed: () => rngSeed, random: () => random(), rand, randInt, chance, pick, newId, fmt,
    xpToNext, foeXp, classTier, levelTrainCost, trainLevel, tierTrainInfo, trainTier, teachCost, distillValue, distillBlock, distillMove, battleEssence, catchTool, rollCatch, rollHunt, rollFind, rollWood, toolLockLevel, toolNeed, toolPrice, levelGapMult, earlyBattleScale, classMoveName, generateAttackMove, generateEnhancer, generateShopMove, moveShopPrice, createCharacter, learnMove, levelUp, gainXp, classEnhancers, recordEnhancerUses, newAffinity, recordAffinity, affinityCost, trainAffinity, chooseAffinity,
    slotUnlocked, ensureUnlockedMoves, standardChoices, chooseStandardMove, charStats, applyFormat, equippedMove, loadoutMove, canEquipMove, moveApAt, moveApFor, growthOf, growthSpent, growthFree, growthRoom, spendGrowth, unspendGrowth, autoGrowth, respecGrowth, respecCost, growthLevels,
    MAX_ARM_LEVEL, armXpToNext, armLearnCost, armUsesToLearn, armEssence, gearArmEssence, draconicAp,
    makeUnit, makeEnemy, makeCardUnit, charFromCard, heroFromRecruit, heroFromCard, premadeCreatures, premadeHeroCount, recruitLook, recruitTrait, applyCardTemplate, cardElement, findCard, cardById, cardName, universeLabel, applyOriginalRoster, adoptOriginalNames, findArm, abyssArmMove, findTitle, findPet, starterSummon, registerPets, cardSummon, rollWinSpin, zoneLevel, bandLevel, moveFromArm, armPool,
    penetration, newBattle, nextTurn, roundOrder, turnForecast, turnTimeline, ultReady, runChance, rollRun, tryRun, act, actionList, movePower, strategyProtection, engagementAgainst, moveMatchup, aiChoose, estimateHit, knownAffinity, creatureKey, affinityPairs, engagementInfo, engagementMult, losesNextTurn, alive, foesOf, alliesOf, byUid, canResolve, digivolutionCountdown, summonLevelUnlocked, summonUnlocked,
  };
})(typeof window !== 'undefined' ? window : globalThis);
