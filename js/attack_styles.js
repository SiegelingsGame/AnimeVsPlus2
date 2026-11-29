/* ANIME VS+ — per-weapon attack styles (presentation only).
 *
 * How a fighter attacks is decided by the weapon the character actually holds (js/lpc_held.js, read from the
 * hand-authored designs), the move's element and the fighter's class — never by the element alone, which made
 * every ranged move the same 'spellcast'.
 *
 * Weapon families: blade, dagger, blunt, hands (melee) · bow, crossbow, sling, boomerang (ranged) · staff (casters).
 *
 *   PHYSICAL / SWORD /     melee with the weapon. Ranged weapons strike with it too (a bow is swung, a crossbow
 *   BLEED / DRACONIC       rammed) instead of firing; BLEED and DRACONIC glow in the weapon (imbued).
 *   RECKLESS               melee weapons spin: a whirlwind, or a leaping spin for heavy weapons and ranged
 *                          weapons; casters overload instead — blink in and detonate at point blank.
 *   RANGED                 the weapon flies: arrows, bolts, sling stones, thrown daggers and boomerangs; swords
 *                          and maces are hurled and recalled (the only time a melee weapon is thrown); fists throw a rock.
 *   GUN                    a pistol is drawn, aimed and fired (crossbows, the designs' gun stand-in, fire it themselves).
 *   TIME                   time stops — the camera freezes and the fighter teleports behind the target to strike.
 *   GRAVITY                melee (imbued) for melee wielders; ranged for casters and ranged weapons. The target
 *                          is crushed flat for a moment (battle3d).
 *   other elements         casters cast them through the staff; ranged weapons fire them as imbued arrows/bolts/
 *                          stones; melee wielders either imbue the weapon and strike, or cast from the hands —
 *                          per class (CLASS_IMBUE): a Swordsman imbues Death, Life, Light, Dark, Poison and Rot,
 *                          a Fighter imbues Fire, Ice, Water, Electric, Poison and Rot, and both cast the rest.
 *                          Other melee classes imbue the hand-to-hand elements (Earth, Nature, Death, Gravity) and
 *                          cut the rest from the blade (or cast from the hands without a blade).
 *
 *   const st = AVAttackStyle.of(spriteKey, element, type, cls);
 *   st.melee       true = the body goes to the target (battle3d 'dash'); false = it stays and sends something
 *   st.clip        'attack' | 'cast' | 'idle'  — which LPC clip the body plays (idle = standing aim with a prop)
 *   st.move        movement style for battle3d's moveOffset (incl. whirl, leapspin, warp)
 *   st.release     0..1 point of the attack where the missile/element leaves the weapon
 *   st.pace        timing multiplier
 *   st.projectile  null, or the weapon's own missile {kind, spin, arc, returns, size}
 *   st.carry       the element rides along with the missile (a fire arrow)
 *   st.catalyst    null, or {at: 'tip'|'blade'|'hand'} — a flare of the element where it leaves the weapon
 *   st.imbue       the weapon glows with the element through a melee strike
 *   st.overload    a caster's point-blank detonation (RECKLESS)
 *   st.timeStop    freeze the camera for the attack (TIME)
 *   st.prop        null, or 'gun' — a weapon drawn just for this attack
 *   st.sfx         'swing' | 'arrow' | 'gun' | 'cast'
 *
 * All weapon art here is drawn as pixel canvases (AVAttackStyle.projectile(kind)), so it needs no new assets.
 * Godot: the family table maps to a WeaponStyle resource; `projectile`/`prop` pick small scenes.
 */
(function (root) {
  'use strict';

  // Elements the game treats as hand-to-hand when no weapon decides (mirrors MELEE in js/battle3d.js / render.js).
  const MELEE_ELEMENTS = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  // Weapon damage that is always a strike with the weapon itself.
  const PHYSICAL = ['PHYSICAL', 'SWORD', 'BLEED', 'DRACONIC'];
  // Elements a melee class without its own list fights hand-to-hand with (imbued) rather than casting.
  const CLOSE = ['EARTH', 'NATURE', 'DEATH', 'GRAVITY'];
  // Melee classes that imbue some elements into the weapon and cast the rest from their hands.
  const CLASS_IMBUE = {
    SWORDSMAN: ['DEATH', 'LIFE', 'LIGHT', 'DARK', 'POISON', 'ROT'],
    FIGHTER: ['FIRE', 'ICE', 'WATER', 'ELECTRIC', 'POISON', 'ROT']
  };

  // Weapon missiles. arc = height of the flight curve, spin = turns (radians) over the flight.
  const P = {
    arrow: { kind: 'arrow', spin: 0, arc: 0.35, size: 0.95 },
    bolt: { kind: 'bolt', spin: 0, arc: 0.18, size: 0.8 },
    stone: { kind: 'stone', spin: 6, arc: 1.5, size: 0.6 },
    rock: { kind: 'stone', spin: 5, arc: 1.2, size: 0.8 },
    bullet: { kind: 'bullet', spin: 0, arc: 0.04, size: 0.7 },
    dagger: { kind: 'dagger', spin: 14, arc: 0.7, size: 0.8 },
    boomerang: { kind: 'boomerang', spin: 22, arc: 0.9, size: 0.9, returns: true }
  };
  // thrown big weapons spin end over end and are recalled to the hand (the sprite never lets go of them)
  const hurl = (kind, size, spin, arc) => ({ kind, spin, arc, size, returns: true });
  const THROWN = {
    arming: hurl('sword', 1.05, 18, 0.6), katana: hurl('katana', 1.15, 18, 0.5), scimitar: hurl('scimitar', 1.05, 18, 0.6),
    rapier: hurl('rapier', 1.1, 16, 0.45), glowsword: hurl('glowsword', 1.1, 18, 0.55), longsword: hurl('longsword', 1.3, 14, 0.7),
    longsword_alt: hurl('scythe', 1.3, 14, 0.7), mace: hurl('mace', 1.1, 12, 1.1), club: hurl('club', 1.15, 11, 1.2)
  };

  const FAMILY = {
    bow: 'bow', crossbow: 'crossbow', slingshot: 'sling', boomerang: 'boomerang', dagger: 'dagger',
    arming: 'blade', katana: 'blade', rapier: 'blade', scimitar: 'blade', glowsword: 'blade', longsword: 'blade', longsword_alt: 'blade',
    mace: 'blunt', club: 'blunt',
    staff: 'staff', crystal: 'staff', diamond: 'staff', gnarled: 'staff', loop: 'staff', s: 'staff', simple: 'staff', wand: 'staff'
  };
  const RANGED_FAMILIES = ['bow', 'crossbow', 'sling', 'boomerang'];
  const HEAVY = ['mace', 'club', 'longsword', 'longsword_alt'];

  // Melee approach per weapon: quick blades charge or blink, heavy weapons rush or leap.
  const MELEE = {
    katana: ['charge', 0.9], rapier: ['charge', 0.85], arming: ['lunge', 0.95], scimitar: ['lunge', 0.95], glowsword: ['blink', 0.9],
    longsword: ['lunge', 1.05], longsword_alt: ['leap', 1.1], mace: ['charge', 1.15], club: ['leap', 1.2],
    dagger: ['blink', 0.8], boomerang: ['lunge', 1], bow: ['lunge', 1], crossbow: ['charge', 1], slingshot: ['lunge', 1],
    wand: ['lunge', 0.9], hands: ['charge', 0.9]
  };
  // the clip that reads as a hit with the weapon: a bow or sling is swung overhead (the cast pose), a crossbow
  // rammed forward (its thrust), everything else uses its own attack swing
  const STRIKE_CLIP = { bow: 'cast', sling: 'cast' };

  const RANGED_MOVES = ['hover', 'channel', 'recoil', 'step'], MELEE_MOVES = ['lunge', 'charge', 'leap', 'blink'];
  const GUN = { melee: false, clip: 'idle', move: 'recoil', release: 0.45, pace: 0.9, sfx: 'gun', projectile: P.bullet, prop: 'gun', force: true };

  function isMelee(element) { return MELEE_ELEMENTS.includes(element); }

  function sheetIdOf(key) {
    const L = root.AVLpc;
    return L && L.resolve ? L.resolve(key) : null;
  }
  /** The weapon the sprite holds: { name, variant } (name 'hands' for none), or null for non-LPC sprites. */
  function heldOf(key) {
    const id = sheetIdOf(key);
    if (!id) return null;
    const H = root.AVLpcHeld || {};
    const raw = id in H ? H[id] : (root.AVLpc.sheet(id) || {}).weapon;
    if (!raw) return { id, name: 'hands', variant: null };
    const [name, variant] = raw.split(':');
    return { id, name, variant: variant || null };
  }

  /** The descriptor for a known weapon (`name` in `family`) attacking with `el` as class `cls`. */
  function decide(family, name, el, cls) {
    const ranged = RANGED_FAMILIES.includes(family), caster = family === 'staff';
    const [approach, pace] = MELEE[name] || (caster ? ['lunge', 1.05] : ['lunge', 1]);
    const strikeClip = STRIKE_CLIP[family] || 'attack';
    const strike = extra => Object.assign({ melee: true, clip: strikeClip, move: approach, pace, sfx: 'swing' }, extra);

    if (el === 'GUN') return name === 'crossbow' ? { melee: false, clip: 'attack', move: 'recoil', release: 0.45, pace: 0.9, sfx: 'gun', projectile: P.bullet } : GUN;
    if (el === 'TIME') return strike({ move: 'warp', imbue: true, timeStop: true, pace: 1.15, force: true });
    if (el === 'RECKLESS') {
      if (caster) return strike({ move: 'blink', overload: true, catalyst: { at: 'tip' }, release: 0.62, pace: 1.1, force: true });
      return strike({ move: ranged || HEAVY.includes(name) ? 'leapspin' : 'whirl', pace: 1.15, force: true });
    }
    if (PHYSICAL.includes(el)) return strike({ imbue: el === 'BLEED' || el === 'DRACONIC' });
    if (el === 'RANGED') {
      switch (family) {
        case 'bow': return { melee: false, clip: 'attack', move: 'recoil', release: 0.66, pace: 1.05, sfx: 'arrow', projectile: P.arrow };
        case 'crossbow': return { melee: false, clip: 'attack', move: 'recoil', release: 0.5, pace: 0.95, sfx: 'arrow', projectile: P.bolt };
        case 'sling': return { melee: false, clip: 'attack', move: 'step', release: 0.6, pace: 1, sfx: 'arrow', projectile: P.stone };
        case 'boomerang': return { melee: false, clip: 'attack', move: 'step', release: 0.5, pace: 1.05, sfx: 'swing', projectile: P.boomerang };
        case 'dagger': return { melee: false, clip: 'attack', move: 'recoil', release: 0.52, pace: 0.85, sfx: 'swing', projectile: P.dagger };
        case 'blade': case 'blunt': return { melee: false, clip: 'attack', move: 'step', release: 0.55, pace: 1.1, sfx: 'swing', projectile: THROWN[name] };
        case 'staff': return { melee: false, clip: 'cast', move: 'channel', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'tip' } };
        default: return { melee: false, clip: 'attack', move: 'step', release: 0.5, pace: 0.95, sfx: 'swing', projectile: P.rock };
      }
    }
    // ── elements (including GRAVITY, EARTH, NATURE, DEATH) ──
    // casters cast every element through the staff
    if (caster) return { melee: false, clip: 'cast', move: name === 'wand' ? 'hover' : 'channel', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'tip' } };
    // ranged weapons fire the element as an imbued arrow, bolt, stone or boomerang
    if (ranged) return Object.assign({}, decide(family, name, 'RANGED', cls), { carry: true });
    // melee wielders: imbue the weapon and strike, or cast from the hands — per class
    const list = CLASS_IMBUE[cls];
    const imbues = list ? list.includes(el) : CLOSE.includes(el);
    if (imbues) return strike({ imbue: true });
    if (!list && (family === 'blade' || family === 'dagger')) return { melee: false, clip: 'attack', move: 'step', release: 0.55, pace: 1, sfx: 'swing', catalyst: { at: 'blade' } };
    return { melee: false, clip: 'cast', move: 'step', release: 0.55, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } };
  }

  /**
   * How `key` attacks with `element` as class `cls` (falls back to the sprite sheet's class). `type`
   * ('basic' | 'special' | 'ultimate') only stretches the timing. Never null: non-LPC sprites keep the plain
   * melee/cast behaviour they always had (plus the time stop and the gun draw).
   */
  function of(key, element, type, cls) {
    const held = heldOf(key);
    const sh = held && root.AVLpc.sheet(held.id);
    let base;
    if (!held) {
      const melee = isMelee(element) || element === 'TIME';
      base = element === 'GUN' ? Object.assign({}, GUN, { clip: 'cast' })
        : { melee, clip: melee ? 'attack' : 'cast', move: element === 'TIME' ? 'warp' : null, timeStop: element === 'TIME', force: element === 'TIME',
          sfx: melee ? 'swing' : element === 'RANGED' ? 'arrow' : 'cast' };
    } else base = decide(FAMILY[held.name] || 'hands', held.name, element, cls || (sh && sh.cls) || null);
    const melee = !!base.melee;
    // the sheet's designed movement style (tools/lpc_designs.js) keeps the last word when it fits the lane, unless
    // the attack has its own signature motion (spins, time warp, the gun stance)
    const designed = !base.force && sh && sh.move && (melee ? MELEE_MOVES : RANGED_MOVES).includes(sh.move) ? sh.move : null;
    return {
      weapon: held ? held.name : null, variant: held ? held.variant : null, melee, ranged: !melee,
      clip: base.clip || 'attack',
      move: designed || base.move || null,
      release: base.release == null ? 0.5 : base.release,
      pace: (base.pace || 1) * (type === 'ultimate' ? 1.08 : type === 'special' ? 1.03 : 1),
      projectile: base.projectile ? Object.assign({ returns: false }, base.projectile) : null,
      carry: !!base.carry,
      catalyst: base.catalyst || null,
      imbue: !!base.imbue,
      overload: !!base.overload,
      timeStop: !!base.timeStop,
      prop: base.prop || null,
      sfx: base.sfx || (melee ? 'swing' : 'cast')
    };
  }

  // ── pixel art ──────────────────────────────────────────────────────────
  // Every piece is drawn once into a 32x32 canvas pointing right (+x), handle at the left; renderers rotate it.
  const canvases = new Map();
  function px(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }
  const STEEL = ['#7d8796', '#cfd7e2', '#f4f8ff'];

  function blade(g, from, to, w, colors, curve) {
    for (let x = from; x <= to; x++) {
      const bend = curve ? Math.round(curve * Math.pow((x - from) / (to - from), 2)) : 0;
      const taper = x > to - 3 ? Math.max(1, w - (x - (to - 3))) : w;
      px(g, x, 16 - Math.ceil(taper / 2) - bend, 1, taper, colors[1]);
      px(g, x, 16 - Math.ceil(taper / 2) - bend, 1, 1, colors[2]);
      px(g, x, 16 - Math.ceil(taper / 2) - bend + taper - 1, 1, 1, colors[0]);
    }
  }
  function hilt(g, x, grip, guard, gripLen) {
    px(g, x, 15, gripLen, 3, grip);
    px(g, x - 1, 15, 1, 3, '#c9a227');                 // pommel
    if (guard) px(g, x + gripLen, 12, 2, 9, guard);
  }

  function draw(kind, g) {
    const C = 16;
    switch (kind) {
      case 'arrow':
        px(g, 5, C - 1, 20, 2, '#b98a4a'); px(g, 24, C - 3, 5, 6, '#d8dde6'); px(g, 28, C - 1, 3, 2, '#f2f5fa');
        px(g, 3, C - 4, 2, 9, '#e8e3d2'); px(g, 5, C - 3, 2, 7, '#c9c0a6'); break;
      case 'bolt':
        px(g, 9, C - 1, 14, 3, '#6f5637'); px(g, 22, C - 3, 6, 7, '#aeb6c2'); px(g, 27, C - 1, 3, 3, '#e6ebf2'); px(g, 8, C - 3, 2, 7, '#3d3326'); break;
      case 'stone':
        px(g, C - 4, C - 4, 8, 8, '#8a8176'); px(g, C - 2, C - 3, 4, 3, '#b3a899'); px(g, C - 5, C - 1, 2, 3, '#5f594f'); px(g, C + 2, C, 3, 3, '#5f594f'); break;
      case 'bullet':
        px(g, 2, C - 1, 20, 2, '#ffd98a'); px(g, 20, C - 2, 7, 4, '#fff2c4'); px(g, 26, C - 1, 4, 2, '#ffffff'); break;
      case 'dagger':
        hilt(g, 6, '#7a5a34', '#c9a227', 7); blade(g, 15, 29, 4, STEEL); break;
      case 'boomerang':
        px(g, C - 7, C - 7, 4, 4, '#8c5a2b'); px(g, C - 4, C - 4, 4, 4, '#a9703a'); px(g, C - 1, C - 1, 5, 5, '#c98c4c');
        px(g, C + 3, C - 4, 4, 4, '#a9703a'); px(g, C + 6, C - 7, 4, 4, '#8c5a2b'); px(g, C - 6, C - 6, 2, 2, '#e2b887'); px(g, C + 8, C - 6, 2, 2, '#e2b887'); break;
      case 'sword':
        hilt(g, 2, '#5a3a22', '#c9a227', 6); blade(g, 10, 30, 4, STEEL); break;
      case 'katana':
        hilt(g, 1, '#2a2a3a', '#3a3a3a', 8); blade(g, 11, 31, 3, STEEL, 3); break;
      case 'scimitar':
        hilt(g, 2, '#6a3a1a', '#c9a227', 6); blade(g, 10, 29, 5, STEEL, 4); break;
      case 'rapier':
        hilt(g, 2, '#4a2a1a', null, 6); px(g, 7, 11, 4, 11, '#c9a227'); px(g, 8, 12, 2, 9, '#8a6a17'); blade(g, 11, 31, 2, STEEL); break;
      case 'glowsword':
        hilt(g, 2, '#2a3a5a', '#7fe8ff', 6); blade(g, 10, 30, 4, ['#2fb8e8', '#9ff4ff', '#ffffff']); break;
      case 'longsword':
        hilt(g, 0, '#4a3020', '#9aa3b0', 8); blade(g, 10, 31, 5, STEEL); break;
      case 'scythe':
        px(g, 1, C - 1, 22, 3, '#5a3a22');                                   // haft
        for (let i = 0; i < 9; i++) px(g, 22 - i, Math.round(C - 2 - i * 1.2), Math.round(3 + i * 0.6), 2, i < 2 ? '#f4f8ff' : '#cfd7e2'); break;
      case 'mace':
        px(g, 2, C - 1, 17, 3, '#6a4a2a'); px(g, 1, C - 2, 2, 5, '#c9a227');
        px(g, 18, C - 5, 9, 10, '#8b939e'); px(g, 19, C - 4, 7, 4, '#c5ccd6');
        px(g, 22, C - 8, 2, 3, '#aab2bd'); px(g, 22, C + 5, 2, 3, '#aab2bd'); px(g, 27, C - 1, 3, 2, '#aab2bd'); break;
      case 'club':
        for (let x = 3; x < 29; x++) { const h = 3 + Math.round((x - 3) / 26 * 6); px(g, x, C - Math.ceil(h / 2), 1, h, x % 7 === 0 ? '#6a4524' : '#8a5c32'); px(g, x, C - Math.ceil(h / 2), 1, 1, '#b07a46'); } break;
      case 'gun':
        // a flintlock-style pistol, grip down-left, barrel pointing right
        px(g, 9, 12, 18, 4, '#4a4f58'); px(g, 9, 12, 18, 1, '#8b939e'); px(g, 26, 13, 3, 2, '#2a2d33');
        px(g, 7, 13, 4, 5, '#6a4426'); px(g, 5, 16, 5, 8, '#7a4e2a'); px(g, 5, 16, 2, 8, '#5a361a');
        px(g, 12, 16, 3, 3, '#2a2d33'); px(g, 11, 11, 3, 2, '#c9a227'); break;
      case 'flare': {
        // soft white star; renderers tint it with the element colour
        const grd = g.createRadialGradient(16, 16, 0, 16, 16, 15);
        grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.75)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
        px(g, 15, 1, 2, 30, 'rgba(255,255,255,0.8)'); px(g, 1, 15, 30, 2, 'rgba(255,255,255,0.8)'); break;
      }
    }
  }

  /** Canvas for a missile/prop kind, drawn once and cached. Null outside a document (tests, Node). */
  function projectile(kind) {
    if (canvases.has(kind)) return canvases.get(kind);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(kind, g);
    canvases.set(kind, c);
    return c;
  }

  root.AVAttackStyle = { of, heldOf, projectile, isMelee, MELEE_ELEMENTS, FAMILY, CLASS_IMBUE };
})(typeof window !== 'undefined' ? window : globalThis);
