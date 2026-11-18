/* ANIME VS+ Adventure — character model and battle engine.
 * Pure logic, no DOM. Works in the browser (window.AVEngine) and in Node (globalThis.AVEngine).
 * The damage pipeline follows card_class.damage_cal from the Discord version:
 *   engagement levels -> 5% variance -> d20 hit roll (+speed accuracy/evasion) ->
 *   element bonuses -> affinities -> protections (barrier, parry, shield) -> element effects.
 */
(function (root) {
  'use strict';
  const D = root.AVData;
  const { COST, ELEMENTS, ENHANCERS, CLASSES } = D;

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let uid = 0;
  const newId = p => `${p}${Date.now().toString(36)}${(uid++).toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

  // =====================================================================
  //  Characters (persistent, saved)
  // =====================================================================
  function xpToNext(level) { return 100 + 45 * level; }

  function generateAttackMove(slot, element, level, known) {
    const tierIdx = slot === 'basic' ? 0 : slot === 'special' ? 1 : 2;
    const names = (D.MOVE_NAMES[element] || [[], [], []])[tierIdx];
    const knownNames = new Set((known || []).map(m => m.name));
    const free = names.filter(n => !knownNames.has(n));
    const base = free.length ? pick(free) : `${pick(names) || element} +${level}`;
    const ap = Math.round(D.moveAP(slot, level) * rand(0.92, 1.08));
    return { id: newId('m'), slot, name: base, element, ap, learnedAt: level };
  }

  function generateEnhancer(type, level, known) {
    const names = D.ENHANCER_NAMES[type] || [type];
    const knownNames = new Set((known || []).map(m => m.name));
    const free = names.filter(n => !knownNames.has(n));
    const name = free.length ? pick(free) : `${pick(names)} +${level}`;
    return { id: newId('m'), slot: 'enhancer', name, type, ap: ENHANCERS[type].ap(level), learnedAt: level };
  }

  function createCharacter({ name, cls, element, level = 1, isHero = false, recruitId = null, enhancer = null }) {
    const ch = { id: newId('c'), name, cls, element, level: 1, xp: 0, moves: [], equipped: {}, isHero, recruitId };
    learnMove(ch, generateAttackMove('basic', element, 1, ch.moves), true);
    ch._preferredEnhancer = enhancer;
    for (let l = 2; l <= level; l++) levelUp(ch, true);
    return ch;
  }

  function learnMove(ch, move, autoEquip) {
    ch.moves.push(move);
    if (autoEquip || !ch.equipped[move.slot]) ch.equipped[move.slot] = move.id;
    return move;
  }

  function slotUnlocked(ch, slot) { return ch.level >= D.SLOT_UNLOCK[slot]; }

  /** Level up; returns array of learned moves. */
  function levelUp(ch, silent) {
    ch.level += 1;
    const learned = [];
    for (const slot of D.SLOT_ORDER) {
      if (D.SLOT_UNLOCK[slot] === ch.level) {
        // New slot unlocked: guaranteed move.
        const mv = slot === 'enhancer'
          ? generateEnhancer(ch._preferredEnhancer || pick(D.COMMON_ENHANCERS), ch.level, ch.moves)
          : generateAttackMove(slot, ch.element, ch.level, ch.moves);
        learned.push(learnMove(ch, mv, true));
      }
    }
    // Slowly gain moves: every 2nd level learn a new move for an unlocked slot.
    if (!learned.length && ch.level % 2 === 0) {
      const open = D.SLOT_ORDER.filter(s => slotUnlocked(ch, s));
      const slot = pick(open);
      const mv = slot === 'enhancer'
        ? generateEnhancer(pick(D.COMMON_ENHANCERS), ch.level, ch.moves)
        : generateAttackMove(slot, ch.element, ch.level, ch.moves);
      learned.push(learnMove(ch, mv, false));
    }
    return learned;
  }

  /** Adds xp; returns {levels: n, learned: [moves]} */
  function gainXp(ch, amount) {
    ch.xp += amount;
    const out = { levels: 0, learned: [] };
    while (ch.xp >= xpToNext(ch.level) && ch.level < 50) {
      ch.xp -= xpToNext(ch.level);
      out.levels++;
      out.learned.push(...levelUp(ch));
    }
    return out;
  }

  /** Base stats for a level plus permanent bonuses (seeds bought from merchants). */
  function charStats(ch) {
    const s = D.baseStats(ch.level, ch.cls, 1);
    const b = ch.bonus || {};
    return { ...s, maxHp: s.maxHp + (b.hp || 0), atk: s.atk + (b.atk || 0), def: s.def + (b.def || 0) };
  }

  /** Moves grow with their user: AP rescales from the level it was learned to the current level. */
  function moveApAt(m, level) {
    if (m.slot === 'enhancer') {
      const f = ENHANCERS[m.type].ap;
      return Math.round(m.ap * f(level) / f(m.learnedAt));
    }
    return Math.round(m.ap * D.moveAP(m.slot, level) / D.moveAP(m.slot, m.learnedAt));
  }
  function equippedMove(ch, slot) {
    if (!slotUnlocked(ch, slot)) return null;
    return ch.moves.find(m => m.id === ch.equipped[slot]) || null;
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
      uid: newId('u'), charId: src.id || null, side, name: src.name, cls: src.cls, element: src.element,
      level: src.level, tier: D.tierForLevel(src.level),
      maxHp, hp: maxHp, baseMaxHp: maxHp, hpMult: mult,
      atk: Math.round(s.atk * statMult), def: Math.round(s.def * statMult), spd: s.spd,
      stamina: 100, moves: {},
      weak: [...(ELEMENTS[src.element].weak)], resist: [...(ELEMENTS[src.element].resist)],
      immune: [], absorb: [], repel: [],
      shield: 0, barrier: 0, parry: 0, sneak: 0, critStrikes: 0, doubleStrikes: 0,
      burn: 0, poison: 0, rest: 0, sleepDmg: 0, lightStored: 0, shock: 0, waterBuff: 0, apBuff: 0,
      counters: {}, blocking: 0, blockDisabled: false, frozen: false, stunned: false, recover: false,
      focusCount: 0, resolved: false, usedBlitz: false, blitzBuff: 0, healStore: 0, healRate: 0, magic: 0,
      intimidate: null, mechanics: opts.mechanics || [], isBoss: !!opts.isBoss, regenUsed: false, enraged: false,
      dead: false, stats: { dealt: 0, taken: 0, healed: 0 },
    };
    // Persistent HP between battles (open world). null/undefined = full health.
    if (src.hp != null) { u.hp = Math.max(0, Math.min(maxHp, Math.round(src.hp))); if (u.hp <= 0) u.dead = true; }
    if (opts.moves) u.moves = opts.moves;
    else for (const slot of D.SLOT_ORDER) { const m = equippedMove(src, slot); if (m) u.moves[slot] = { ...m, ap: moveApAt(m, src.level) }; }
    if (u.mechanics.includes('ABSORB_FIRE')) { u.absorb.push('FIRE'); u.weak = u.weak.filter(e => e !== 'FIRE'); }
    applyClassBuffs(u);
    return u;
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
      case 'SWORDSMAN': u.critStrikes += v.value; break;
      case 'MONSTROSITY': u.doubleStrikes += v.value - 1; break;
    }
  }

  /** Enemy unit from a region template. */
  function makeEnemy(tpl, level, opts = {}) {
    const src = { name: tpl.name, cls: tpl.cls, element: tpl.element, level };
    const moves = {};
    const known = [];
    const atkEl = tpl.element === 'DRACONIC' ? 'FIRE' : tpl.element;
    moves.basic = generateAttackMove('basic', atkEl, level, known);
    if (level >= 2 || opts.isBoss) moves.special = generateAttackMove('special', atkEl, level, known);
    if (level >= 3 || opts.isBoss) moves.enhancer = generateEnhancer(tpl.enhancer || pick(['ATK', 'DEF', 'HLT', 'LIFE', 'FLOG', 'WITHER', 'WAVE', 'RAGE', 'FEAR', 'DRAIN']), level, known);
    if (level >= 4 || opts.isBoss) moves.ultimate = generateAttackMove('ultimate', tpl.element, level, known);
    return makeUnit(src, 'enemy', {
      hpMult: opts.hpMult || tpl.hpMult || 0.5, statMult: opts.isBoss ? 1.08 : 0.88,
      mechanics: opts.mechanics || [], isBoss: !!opts.isBoss, moves,
    });
  }

  // =====================================================================
  //  Battle
  // =====================================================================
  function newBattle(partyUnits, enemyUnits, meta = {}) {
    const B = { units: [...partyUnits, ...enemyUnits], round: 0, turn: 0, queue: [], log: [], events: [], anims: [], wind: 0, over: false, winner: null, current: null, meta };
    log(B, `⚔️ Battle start! ${enemyUnits.map(e => e.name).join(', ')} appear!`, 'sys');
    for (const e of enemyUnits) {
      if (e.mechanics.includes('INTIMIDATION')) {
        for (const p of alive(B, 'party')) {
          const a = Math.round(p.atk * 0.5), d = Math.round(p.def * 0.5);
          p.atk -= a; p.def -= d; p.intimidate = { atk: a, def: d, turns: 3 };
        }
        log(B, `😨 ${e.name}'s INTIMIDATION halves your party's ATK & DEF for 3 turns!`, 'boss');
      }
    }
    return B;
  }

  function log(B, text, cls = '') { B.log.push({ text, cls, turn: B.turn }); }
  function ev(B, unit, amount, kind) { B.events.push({ uid: unit.uid, amount: Math.round(amount), kind }); }
  function anim(B, a) { B.anims.push(a); }
  function alive(B, side) { return B.units.filter(u => !u.dead && (!side || u.side === side)); }
  function foesOf(B, u) { return alive(B, u.side === 'party' ? 'enemy' : 'party'); }
  function alliesOf(B, u) { return alive(B, u.side); }
  function byUid(B, id) { return B.units.find(u => u.uid === id); }

  function buildRound(B) {
    B.round++;
    const order = alive(B).map(u => ({ u, k: u.spd + rand(0, 15) })).sort((a, b) => b.k - a.k).map(x => x.u);
    if (B.round === 1) {
      for (const e of alive(B, 'enemy')) if (e.mechanics.includes('PETRIFIED_FEAR')) {
        const n = randInt(2, 3);
        for (let i = 0; i < n; i++) order.unshift(e);
        log(B, `🗿 PETRIFIED FEAR! ${e.name} takes ${n} turns before you can act!`, 'boss');
      }
    }
    B.queue = order.map(u => u.uid);
  }

  /** Pops next living actor and processes start-of-turn effects.
   *  Returns {unit, skipped} — when skipped the turn is already over. */
  function nextTurn(B) {
    if (B.over) return null;
    let u = null;
    while (!u) {
      if (!B.queue.length) buildRound(B);
      const cand = byUid(B, B.queue.shift());
      if (cand && !cand.dead) u = cand;
    }
    B.current = u.uid;
    B.turn++;
    const skipped = startOfTurn(B, u);
    checkEnd(B);
    return { unit: u, skipped: skipped || u.dead };
  }

  function startOfTurn(B, u) {
    if (u.blocking) { u.def = Math.max(25, Math.round(u.def / u.blocking)); u.blocking = 0; }
    if (u.intimidate) {
      u.intimidate.turns--;
      if (u.intimidate.turns <= 0) { u.atk += u.intimidate.atk; u.def += u.intimidate.def; u.intimidate = null; log(B, `${u.name} shakes off the intimidation.`); }
    }
    if (u.burn > 0) {
      const b = Math.round(u.burn);
      dealRaw(B, null, u, b, '🔥 burn');
      log(B, `🔥 ${u.name} burns for ${fmt(b)}.`, 'dot');
      u.burn = u.burn * 0.5 < 15 ? 0 : u.burn * 0.5;
      if (u.dead) return true;
    }
    if (u.stunned) { u.stunned = false; log(B, `💫 ${u.name} is staggered and loses the turn!`); return true; }
    if (u.frozen) { u.frozen = false; log(B, `❄️ ${u.name} is frozen solid and loses the turn!`); return true; }
    if (u.recover) { u.recover = false; log(B, `♻️ ${u.name} recovers from their reckless attack.`); return true; }
    if (u.stamina < D.FOCUS_THRESHOLD) return focus(B, u);
    return false;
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
    u.focusCount++;
    u.stamina = D.FOCUS_RECOVERY;
    anim(B, { type: 'focus', actor: u.uid, blitz: u.usedBlitz });
    const fortitude = Math.max(50, Math.round(u.hp * 0.1));
    let healAmt = fortitude;
    if (u.healRate && u.healStore > 0) {
      healAmt += u.healStore; u.maxHp += Math.round(u.healStore);
      log(B, `❤️‍🩹 ${u.name}'s stored healing restores ${fmt(u.healStore)} and raises max HP.`, 'heal');
      u.healStore = 0;
    }
    // Stat gain from focus scales with fortitude (10% of HP) but not with boss HP multipliers.
    const statFort = fortitude / u.hpMult;
    let atkG = Math.round(statFort * (u.tier / 20) + 0.05 * u.atk);
    let defG = Math.round(statFort * (u.tier / 20) + 0.05 * u.def);
    if (u.usedBlitz) {
      const bb = Math.round((u.spd + u.blitzBuff + u.tier) / 2) + (u.cls === 'ASSASSIN' ? u.spd : 0);
      atkG += bb; defG += bb;
      u.atk += atkG; u.def += defG;
      u.usedBlitz = false; u.blitzBuff = 0;
      log(B, `💢 ${u.name} focuses from the blitz [+🗡️${atkG} | +🛡️${defG}] and keeps the turn!`, 'focus');
      return false;
    }
    const healed = heal(B, u, healAmt);
    u.atk += atkG; u.def += defG;
    log(B, `🌀 ${u.name} focuses [+❤️${fmt(healed)} | +🗡️${atkG} | +🛡️${defG}] · ST ${u.stamina}`, 'focus');
    return true;
  }

  function heal(B, u, amount) {
    const h = Math.max(0, Math.min(Math.round(amount), u.maxHp - u.hp));
    u.hp += h; u.stats.healed += h;
    if (h > 0) ev(B, u, h, 'heal');
    return h;
  }

  function dealRaw(B, src, t, amount, kind) {
    const a = Math.max(0, Math.round(amount));
    t.hp -= a; t.stats.taken += a;
    if (src) src.stats.dealt += a;
    if (t.healRate) t.healStore += a * t.healRate;
    ev(B, t, a, kind || 'dmg');
    if (t.hp <= 0) handleDeath(B, t);
    return a;
  }

  function handleDeath(B, t) {
    if (t.dead) return;
    if (t.mechanics.includes('REGENERATION') && !t.regenUsed) {
      t.regenUsed = true; t.hp = Math.round(t.maxHp * 0.6);
      anim(B, { type: 'resolve', actor: t.uid });
      log(B, `♾️ REGENERATION! ${t.name} rises again with ${fmt(t.hp)} HP!`, 'boss');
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
  function canResolve(u) { return u.focusCount >= 1 && !u.resolved; }

  function actionList(B, u) {
    const list = [];
    for (const slot of D.SLOT_ORDER) {
      const m = u.moves[slot];
      if (!m) { list.push({ action: slot, locked: true, cost: COST[slot] }); continue; }
      let cost = COST[slot];
      if (slot === 'enhancer' && m.type === 'GAMBLE') cost = Math.max(20, u.stamina);
      const free = slot !== 'enhancer' && u.sneak > 0;
      list.push({ action: slot, move: m, cost: free ? 0 : cost, enabled: u.stamina >= (free ? 0 : cost), target: slot === 'enhancer' ? ENHANCERS[m.type].target : 'enemy' });
    }
    list.push({ action: 'block', cost: COST.block, enabled: u.stamina >= COST.block && !u.blockDisabled, target: 'none' });
    list.push({ action: 'blitz', cost: u.stamina, enabled: u.stamina <= D.BLITZ_MAX || u.cls === 'ASSASSIN', target: 'none' });
    list.push({ action: 'resolve', cost: 0, enabled: canResolve(u), target: 'none' });
    return list;
  }

  /** Perform an action. Returns {ok, msg}. On ok the turn is over. */
  function act(B, u, action, targetUid) {
    if (B.over) return { ok: false, msg: 'Battle is over.' };
    const entry = actionList(B, u).find(a => a.action === action);
    if (!entry || entry.locked) return { ok: false, msg: 'That move is not available.' };
    if (!entry.enabled) return { ok: false, msg: action === 'blitz' ? `You can only blitz at ${D.BLITZ_MAX} stamina or lower.` : 'Not enough stamina!' };
    let target = targetUid ? byUid(B, targetUid) : null;
    if (entry.target === 'enemy' && (!target || target.dead || target.side === u.side)) target = foesOf(B, u)[0];
    if (entry.target === 'ally' && (!target || target.dead || target.side !== u.side)) target = u;
    if (entry.target === 'self') target = u;

    const mv = u.moves[action];
    anim(B, { type: action, actor: u.uid, target: target ? target.uid : null, element: mv ? (mv.element || null) : null, enh: mv && mv.type ? mv.type : null, side: entry.target });
    if (['basic', 'special', 'ultimate'].includes(action)) attack(B, u, action, target);
    else if (action === 'enhancer') enhance(B, u, target);
    else if (action === 'block') block(B, u);
    else if (action === 'blitz') blitz(B, u);
    else if (action === 'resolve') resolve(B, u);
    if (action !== 'block') u.blockDisabled = false;
    checkEnd(B);
    return { ok: true };
  }

  function block(B, u) {
    u.stamina -= COST.block;
    const mult = u.cls === 'TANK' ? 3 : 2;
    u.def = Math.round(u.def * mult); u.blocking = mult;
    u.blockDisabled = false;
    log(B, `🛡️ ${u.name} blocks! DEF x${mult} until their next turn.`, 'block');
  }

  function blitz(B, u) {
    u.blitzBuff = u.stamina + (u.cls === 'ASSASSIN' ? u.spd : 0);
    u.stamina = 0; u.usedBlitz = true;
    if (u.cls === 'ASSASSIN') { u.sneak++; log(B, `🥷 ${u.name} gains a Sneak Attack [${u.sneak}].`); }
    log(B, `💢 ${u.name} BLITZES! Next focus trades healing for +ATK/DEF and keeps the turn.`, 'blitz');
  }

  function resolve(B, u) {
    const fort = Math.round(u.hp * rand(0.25, 0.34)) + Math.round(0.5 * D.RESOLVE_STAMINA * u.tier);
    const atkG = Math.round(u.atk * 0.3), defL = Math.round(u.def * 0.3);
    u.stamina += D.RESOLVE_STAMINA;
    const h = heal(B, u, fort);
    u.atk += atkG; u.def = Math.max(25, u.def - defL); u.resolved = true;
    log(B, `⚡ ${u.name} RESOLVES! [+❤️${fmt(h)} | +🗡️${atkG} | -🛡️${defL} | +🌀${D.RESOLVE_STAMINA}]`, 'resolve');
    if (u.mechanics.includes('OVERWHELMING_POWER')) { u.parry += 6; log(B, `🔄 OVERWHELMING POWER! ${u.name} gains 6 Parries!`, 'boss'); }
    if (u.cls === 'SWORDSMAN') { u.critStrikes += 1; log(B, `⚔️ ${u.name} gains a Critical Strike.`); }
    if (u.cls === 'MONSTROSITY') { u.doubleStrikes += 1; log(B, `👹 ${u.name} gains a Double Strike.`); }
  }

  function speedMod(speed) {
    if (speed <= 10) return 3; if (speed <= 20) return 2; if (speed <= 30) return 1;
    if (speed >= 90) return -3; if (speed >= 80) return -2; if (speed >= 70) return -1; return 0;
  }

  function attack(B, u, slot, t) {
    const m = u.moves[slot];
    const el = m.element;
    let cost = COST[slot];
    let sneak = false;
    if (u.sneak > 0) { sneak = true; u.sneak--; cost = 0; }
    const staminaBefore = u.stamina;
    u.stamina -= cost;
    let ap = m.ap + u.apBuff + u.shock;
    if (el === 'WATER') ap += u.waterBuff;
    if (el === 'TIME') ap += Math.min(300, B.turn * 4);
    if (el === 'DRACONIC') ap += (u.moves.basic ? u.moves.basic.ap : 0) + (u.moves.special ? u.moves.special.ap : 0);
    if (sneak) log(B, `🥷 Sneak Attack! ${u.name}'s move is free and ignores protections [${u.sneak} left].`);
    let hits = 1;
    if (u.doubleStrikes > 0) { hits = 2; u.doubleStrikes--; log(B, `👹 Double Strike! [${u.doubleStrikes} left]`); }
    for (let i = 0; i < hits && !t.dead; i++) strike(B, u, t, m, ap, { slot, sneak, staminaBefore });
    if (el === 'GUN' && !t.dead && Math.random() < 0.4) {
      log(B, '🔫 Double tap!');
      strike(B, u, t, m, ap, { slot, sneak, staminaBefore, gunDouble: true });
    }
    if (u.poison > 0 && !u.dead) {
      const p = Math.round(u.poison);
      dealRaw(B, null, u, p, '🧪 poison');
      log(B, `🧪 ${u.name} takes ${fmt(p)} poison damage while attacking.`, 'dot');
    }
    if (el === 'TIME' && !u.dead && !u.blocking) { u.def = Math.round(u.def * 1.5); u.blocking = 1.5; log(B, `⌛ ${u.name} braces through time.`); }
  }

  function engagement(att, def) {
    if (att >= def * 2) return [1.0, 1.2];
    if (att > def * 1.05) return [0.8, 1.1];
    if (att <= def / 2) return [0.3, 0.6];
    if (att < def * 0.95) return [0.5, 0.8];
    return [0.7, 0.9];
  }

  function strike(B, u, t, m, ap, o) {
    const el = m.element;
    // --- base damage (engagement) ---
    const defensePower = Math.max(0, t.def - u.atk);
    const attackPower = Math.max(25, Math.round(u.atk + ap));
    let dmg = attackPower - defensePower;
    if (dmg <= 0) dmg = ap;
    dmg = clamp(dmg, ap / 3, ap * 2);
    const [lo, hi] = engagement(u.atk, t.def);
    dmg = dmg * rand(lo, hi);
    dmg = Math.max(50, Math.round(dmg * rand(0.95, 1.05)));

    // --- hit roll ---
    let roll = randInt(1, 20) + (speedMod(t.spd) - speedMod(u.spd));
    if (el === 'RANGED') { u.counters.rangedAcc = (u.counters.rangedAcc || 0) + 1; roll += Math.floor(u.counters.rangedAcc / 3); }
    let crit = false, miss = false, mult = 1;
    const forced = u.critStrikes > 0 || (el === 'SWORD' && ((u.counters.SWORD || 0) + 1) % 3 === 0);
    if (u.critStrikes > 0) { u.critStrikes--; }
    if (forced || roll >= 20 || (el === 'ENERGY' && roll >= 16)) { crit = true; mult = 2.5; }
    else if (roll <= 1) { miss = true; }
    else if (roll <= 6) mult = 0.7;
    else if (roll <= 15) mult = 1;
    else mult = 1.2;

    if (miss && el === 'WIND') { miss = false; mult = 1; }
    if (miss) { log(B, `💨 ${u.name}'s ${m.name} misses ${t.name}!`, 'miss'); ev(B, t, 0, 'miss'); return; }
    dmg *= mult;

    // --- element / class bonuses ---
    if (el === 'PHYSICAL' && o.slot === 'ultimate' && o.staminaBefore > 80) dmg *= 1.5;
    if (el === 'RANGED' && (o.slot === 'special' || o.slot === 'ultimate')) dmg *= 1.4;
    if (el === 'RECKLESS') dmg *= u.resolved ? 3 : 2;
    if (u.magic && !D.NON_MAGIC.includes(el)) dmg *= 1 + u.magic;
    if (el === 'WIND') {
      if (crit || roll <= 1) { B.wind += Math.round(dmg * 0.25); log(B, `🌪️ All wind power rises by ${fmt(Math.round(dmg * 0.25))}!`); }
      dmg += B.wind;
    }
    dmg = Math.round(dmg);

    // --- affinities ---
    let tag = '';
    if (t.immune.includes(el)) { log(B, `🚫 ${t.name} is immune to ${el}!`, 'miss'); ev(B, t, 0, 'immune'); return; }
    if (t.absorb.includes(el)) {
      const h = heal(B, t, dmg);
      log(B, `🌀 ${t.name} absorbs ${u.name}'s ${ELEMENTS[el].emoji} ${m.name} and heals ${fmt(h)}!`, 'heal');
      return;
    }
    if (t.weak.includes(el)) { dmg = Math.round(dmg * 1.6); tag = ` (${el.toLowerCase()} weakness!)`; }
    else if (t.resist.includes(el) && !u.isBoss) { dmg = Math.round(dmg * 0.45); tag = ` (${el.toLowerCase()} resisted)`; }

    // --- protections ---
    const penAll = o.sneak || el === 'DARK' || el === 'DRACONIC' || (el === 'ENERGY' && crit);
    const penBarrier = penAll || ['PSYCHIC', 'GRAVITY', 'TIME'].includes(el);
    const penParry = penAll || ['GRAVITY', 'TIME', 'EARTH', 'BLEED', 'POISON', 'SLEEP'].includes(el);
    const penShield = penAll || ['POISON', 'SLEEP', 'GUN'].includes(el);
    const verb = crit ? 'CRITICALLY hits' : 'hits';
    if (t.barrier > 0 && !penBarrier) {
      t.barrier--;
      log(B, `💠 ${t.name}'s barrier nullifies ${u.name}'s ${m.name}! [${t.barrier} left]`, 'prot');
      ev(B, t, 0, 'barrier');
      return;
    }
    if (t.parry > 0 && !penParry) {
      t.parry--;
      const back = Math.round(dmg * 0.25);
      dmg = Math.round(dmg * 0.75);
      dealRaw(B, t, u, back, 'parry');
      log(B, `🔄 ${t.name} parries, returning ${fmt(back)} to ${u.name}! [${t.parry} left]`, 'prot');
    }
    if (t.shield > 0 && !penShield) {
      const abs = Math.min(t.shield, dmg);
      t.shield -= abs; dmg -= abs;
      log(B, `🌐 ${t.name}'s shield absorbs ${fmt(abs)}${t.shield <= 0 ? ' and shatters!' : ` [${fmt(t.shield)} left]`}`, 'prot');
      if (dmg <= 0) { ev(B, t, 0, 'shield'); return; }
    }

    // --- apply ---
    log(B, `${ELEMENTS[el].emoji} ${u.name}'s ${m.name} ${verb} ${t.name} for ${fmt(Math.max(0, dmg))}${tag}`, crit ? 'crit' : (u.side === 'party' ? 'hit' : 'ehit'));
    const dealt = dealRaw(B, u, t, dmg, crit ? 'crit' : 'dmg');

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

    elementEffect(B, u, t, m, dealt, o);
    if (el === 'RECKLESS' && !u.dead) {
      const r = Math.min(Math.round(dealt * (u.resolved ? 0.5 : 0.4)), Math.max(0, u.hp - 1));
      u.hp -= r; u.stats.taken += r; ev(B, u, r, 'recoil');
      u.recover = true;
      log(B, `♻️ ${u.name} takes ${fmt(r)} recoil and must recover next turn.`, 'dot');
    }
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
        if (!t.dead) { t.burn += dmg * (mage ? 0.75 : 0.5); }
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
        u.atk += Math.round(cut * 0.05);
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
      case 'POISON':
        if (!t.dead) t.poison = Math.min(t.poison + dmg * (mage ? 0.5 : 0.35), t.maxHp * 0.3);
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
        if (c % 2 === 0) { t.rest++; log(B, `💤 ${t.name} grows drowsy [+1 Rest → ${t.rest}].`); }
        break;
      case 'BLEED':
        if (c % 2 === 0 && !t.dead) {
          const b = Math.round(10 * B.turn + 0.05 * t.hp) * (mage ? 1.5 : 1);
          dealRaw(B, u, t, b, '🩸 bleed'); log(B, `🩸 ${t.name} bleeds for ${fmt(b)}!`, 'dot');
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
  function enhance(B, u, t) {
    const m = u.moves.enhancer;
    const type = m.type;
    let ap = m.ap;
    const crit = Math.random() < 0.05;
    if (crit) ap *= 2;
    const cost = type === 'GAMBLE' ? u.stamina : COST.enhancer;
    u.stamina -= cost;
    const E = ENHANCERS[type];
    const pre = `${E.emoji} ${crit ? '[Critical] ' : ''}${u.name} uses ${m.name}:`;
    const r = Math.max(1, B.round);
    let msg = '';
    switch (type) {
      case 'ATK': { const g = Math.round(t.atk * ap / 100); t.atk += g; msg = `${t.name} +${g} ATK`; break; }
      case 'DEF': { const g = Math.round(t.def * ap / 100); t.def += g; msg = `${t.name} +${g} DEF`; break; }
      case 'STAM': { const g = Math.min(ap, Math.max(0, 100 - t.stamina)); t.stamina += g; msg = `${t.name} +${g} ST`; break; }
      case 'HLT': { const h = heal(B, t, ap + 0.16 * (t.maxHp - t.hp)); msg = `${t.name} heals ${fmt(h)}`; break; }
      case 'LIFE': {
        const s = Math.round(ap + 0.09 * t.hp);
        const d = dealRaw(B, u, t, s, 'drain'); const h = heal(B, u, d);
        msg = `steals ${fmt(d)} HP from ${t.name} (+${fmt(h)})`; break;
      }
      case 'DRAIN': { const s = Math.min(t.stamina, ap); t.stamina -= s; u.stamina = Math.min(100, u.stamina + s); msg = `steals ${s} ST from ${t.name}`; break; }
      case 'FLOG': { const s = Math.round(Math.min(t.atk, 3000) * ap / 100); t.atk = Math.max(25, t.atk - s); u.atk += s; msg = `steals ${s} ATK from ${t.name}`; break; }
      case 'WITHER': { const s = Math.round(Math.min(t.def, 3000) * ap / 100); t.def = Math.max(25, t.def - s); u.def += s; msg = `steals ${s} DEF from ${t.name}`; break; }
      case 'RAGE': { const s = Math.round(Math.min(u.def, 3000) * ap / 100); u.def = Math.max(25, u.def - s); u.apBuff += s; msg = `-${s} DEF, +${s} AP to all moves`; break; }
      case 'BRACE': { const s = Math.round(Math.min(u.atk, 3000) * ap / 100); u.atk = Math.max(25, u.atk - s); u.apBuff += s; msg = `-${s} ATK, +${s} AP to all moves`; break; }
      case 'BZRK': { const s = Math.round(u.hp * ap / 100); u.hp = Math.max(1, u.hp - s); const g = Math.round(s * 0.25); u.atk += g; msg = `-${fmt(s)} HP, +${g} ATK`; break; }
      case 'CRYSTAL': { const s = Math.round(u.hp * ap / 100); u.hp = Math.max(1, u.hp - s); const g = Math.round(s * 0.25); u.def += g; msg = `-${fmt(s)} HP, +${g} DEF`; break; }
      case 'GROWTH': {
        const l = Math.round(u.maxHp * 0.1); u.maxHp -= l; u.hp = Math.min(u.hp, u.maxHp);
        u.atk += Math.round(ap); u.def += Math.round(ap); u.apBuff += Math.round(ap);
        msg = `-${fmt(l)} max HP, +${Math.round(ap)} ATK/DEF/AP`; break;
      }
      case 'STANCE': { [u.atk, u.def] = [u.def, u.atk]; u.def += Math.round(ap); msg = `swaps ATK/DEF → ATK ${u.atk} / DEF ${u.def}`; break; }
      case 'CONFUSE': { [t.atk, t.def] = [t.def, t.atk]; t.def = Math.max(25, t.def - Math.round(ap)); msg = `${t.name} is confused → ATK ${t.atk} / DEF ${t.def}`; break; }
      case 'FEAR': {
        const l = Math.round(u.maxHp * 0.1); u.maxHp -= l; u.hp = Math.min(u.hp, u.maxHp);
        const a = Math.round(ap);
        t.atk = Math.max(25, t.atk - a); t.def = Math.max(25, t.def - a); t.apBuff -= a;
        msg = `${t.name} trembles [-${a} ATK/DEF/AP]`; break;
      }
      case 'WAVE': { const v = (B.round % 10 === 0) ? ap : ap / (1 + 0.15 * (r - 1)); const d = dealRaw(B, u, t, v, 'wave'); msg = `hits ${t.name} for ${fmt(d)}`; break; }
      case 'BLAST': { const v = Math.min(ap * r, 300 + 60 * u.level); const d = dealRaw(B, u, t, v, 'blast'); msg = `blasts ${t.name} for ${fmt(d)}`; break; }
      case 'CREATION': {
        const v = Math.round((B.round % 10 === 0) ? ap : ap / (1 + 0.15 * (r - 1)));
        t.maxHp += Math.round(v * 0.5); const h = heal(B, t, v);
        msg = `${t.name} +${fmt(Math.round(v * 0.5))} max HP, heals ${fmt(h)}`; break;
      }
      case 'DESTRUCTION': {
        const v = Math.round(Math.min(ap * r, 300 + 60 * u.level));
        t.maxHp = Math.max(1, t.maxHp - v); if (t.hp > t.maxHp) { t.hp = t.maxHp; }
        ev(B, t, v, 'destroy'); msg = `erases ${fmt(v)} of ${t.name}'s max HP`; break;
      }
      case 'SOULCHAIN': { u.stamina = ap; t.stamina = ap; msg = `chains souls — both ST become ${ap}`; break; }
      case 'GAMBLE': { const v = randInt(500, Math.max(500, ap)); u.hp = Math.min(u.maxHp, v); t.hp = Math.min(t.maxHp, v); msg = `rolls the dice — both HP become ${fmt(v)}!`; break; }
    }
    log(B, `${pre} ${msg}`, 'enh');
  }

  // ---------------------------------------------------------------------
  //  AI (adapted from battle_class AI move selection)
  // ---------------------------------------------------------------------
  function aiChoose(B, u) {
    const acts = actionList(B, u);
    const can = a => { const x = acts.find(y => y.action === a); return x && !x.locked && x.enabled; };
    const foes = foesOf(B, u);
    const score = f => {
      let s = Math.random() * 30;
      const el = (u.moves.basic || {}).element;
      if (f.weak.includes(el)) s += 40;
      s += (1 - f.hp / f.maxHp) * 40;
      if (f.barrier) s -= 25;
      return s;
    };
    const target = foes.slice().sort((a, b) => score(b) - score(a))[0];
    const hpPct = u.hp / u.maxHp;
    if (can('resolve') && (hpPct < 0.55 || u.isBoss)) return { action: 'resolve' };
    if (u.stamina >= 80 && can('ultimate')) return { action: 'ultimate', target: target.uid };
    if (can('enhancer') && Math.random() < 0.22) {
      const tt = ENHANCERS[u.moves.enhancer.type].target;
      const allies = alliesOf(B, u);
      const ally = tt === 'ally' ? allies.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] : null;
      return { action: 'enhancer', target: tt === 'enemy' ? target.uid : (ally || u).uid };
    }
    if (hpPct < 0.35 && can('block') && Math.random() < 0.3) return { action: 'block' };
    if (u.stamina >= 30 && can('special') && (u.stamina < 80 || !u.moves.ultimate)) return { action: 'special', target: target.uid };
    if (can('basic')) return { action: 'basic', target: target.uid };
    if (can('blitz')) return { action: 'blitz' };
    return { action: 'block' };
  }

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  root.AVEngine = {
    rand, randInt, pick, newId, fmt,
    xpToNext, generateAttackMove, generateEnhancer, createCharacter, learnMove, levelUp, gainXp,
    slotUnlocked, charStats, equippedMove, moveApAt,
    makeUnit, makeEnemy, newBattle, nextTurn, act, actionList, aiChoose, alive, foesOf, alliesOf, byUid, canResolve,
  };
})(typeof window !== 'undefined' ? window : globalThis);
