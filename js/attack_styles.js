/* ANIME VS+ — per-weapon attack styles (presentation only).
 *
 * The battle view used to choose a fighter's motion from the move's ELEMENT alone, so every ranged move fell
 * back to the sheet's plain 'spellcast' and every missile was the same elemental streak — a mace fighter
 * "cast" a gun shot. Here the weapon the character actually holds (js/lpc_held.js, read from the hand-authored
 * designs) decides how an attack looks:
 *
 *   melee move           the weapon's own swing/thrust, with an approach that suits it (katana charges, club leaps)
 *   RANGED move          the weapon itself flies: arrows, bolts, sling stones, thrown daggers, boomerangs; swords
 *                        and maces are hurled spinning and recalled to the hand; bare hands throw a rock
 *   GUN move             the fighter draws a pistol (a held prop), aims, fires a bullet, holsters it
 *   elemental move       the weapon is the catalyst: staves and wands flare at the tip and release the element,
 *                        blades cut a wave of it, fists push it out; thrown/fired weapons carry the element along
 *
 *   const st = AVAttackStyle.of(spriteKey, element, type);
 *   st.clip        'attack' | 'cast' | 'idle'  — which LPC clip the body plays (idle = standing aim with a prop)
 *   st.move        movement style for battle3d's moveOffset
 *   st.release     0..1 point of the attack where the missile/element leaves the hand
 *   st.pace        timing multiplier
 *   st.projectile  null, or the weapon's own missile {kind, spin, arc, returns, size}
 *   st.carry       true when the element's own effect rides with the weapon missile (a fire arrow)
 *   st.catalyst    null, or {at: 'tip'|'blade'|'hand'} — a flare of the element where it leaves the weapon
 *   st.prop        null, or 'gun' — a weapon drawn just for this attack
 *   st.sfx         'swing' | 'arrow' | 'gun' | 'cast'
 *
 * All weapon art here is drawn as pixel canvases (AVAttackStyle.projectile(kind)), so it needs no new assets.
 * Godot: the family table maps to a WeaponStyle resource; `projectile`/`prop` pick small scenes.
 */
(function (root) {
  'use strict';

  // Elements the game treats as hand-to-hand (mirrors MELEE in js/battle3d.js and js/render.js).
  const MELEE_ELEMENTS = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];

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

  // Melee approach per weapon: quick blades charge or blink, heavy weapons rush or leap.
  const MELEE = {
    katana: ['charge', 0.9], rapier: ['charge', 0.85], arming: ['lunge', 0.95], scimitar: ['lunge', 0.95], glowsword: ['blink', 0.9],
    longsword: ['lunge', 1.05], longsword_alt: ['leap', 1.1], mace: ['charge', 1.15], club: ['leap', 1.2],
    dagger: ['blink', 0.8], boomerang: ['step', 1], bow: ['step', 1], crossbow: ['step', 1], slingshot: ['step', 1],
    wand: ['step', 0.9], hands: ['charge', 0.9]
  };

  const RANGED_MOVES = ['hover', 'channel', 'recoil', 'step'], MELEE_MOVES = ['lunge', 'charge', 'leap', 'blink'];
  const GUN = { clip: 'idle', move: 'recoil', release: 0.45, pace: 0.9, sfx: 'gun', projectile: P.bullet, prop: 'gun' };

  /** Ranged descriptor for a weapon family. `magic` = an elemental move (not RANGED/GUN). */
  function rangedFor(family, name, magic) {
    switch (family) {
      case 'bow': return { clip: 'attack', move: 'recoil', release: 0.66, pace: 1.05, sfx: 'arrow', projectile: P.arrow, carry: magic };
      case 'crossbow': return { clip: 'attack', move: 'recoil', release: 0.5, pace: 0.95, sfx: 'arrow', projectile: P.bolt, carry: magic };
      case 'sling': return { clip: 'attack', move: 'step', release: 0.6, pace: 1, sfx: 'arrow', projectile: P.stone, carry: magic };
      case 'dagger': return { clip: 'attack', move: 'recoil', release: 0.52, pace: 0.85, sfx: 'swing', projectile: P.dagger, carry: magic };
      case 'boomerang': return { clip: 'attack', move: 'step', release: 0.5, pace: 1.05, sfx: 'swing', projectile: P.boomerang, carry: magic };
      case 'blunt':
        // maces and clubs are hurled either way; an elemental move sets the weapon alight on its way
        return { clip: 'attack', move: 'step', release: 0.55, pace: 1.1, sfx: 'swing', projectile: THROWN[name], carry: magic };
      case 'blade':
        // a plain ranged move throws the sword; an elemental one cuts a wave of the element from where it stands
        return magic ? { clip: 'attack', move: 'step', release: 0.55, pace: 1, sfx: 'swing', catalyst: { at: 'blade' } }
          : { clip: 'attack', move: 'step', release: 0.55, pace: 1.05, sfx: 'swing', projectile: THROWN[name] };
      case 'staff':
        // staves and wands are the catalyst: the element gathers at the tip and is released from it
        return { clip: 'cast', move: name === 'wand' ? 'hover' : 'channel', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'tip' } };
      default:
        // bare hands: throw a rock, or push the element out of the palm
        return magic ? { clip: 'attack', move: 'step', release: 0.5, pace: 0.95, sfx: 'cast', catalyst: { at: 'hand' } }
          : { clip: 'attack', move: 'step', release: 0.5, pace: 0.95, sfx: 'swing', projectile: P.rock };
    }
  }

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

  /**
   * How `key` attacks with `element`. `type` ('basic' | 'special' | 'ultimate') only stretches the timing.
   * Never null: non-LPC sprites get the plain melee/cast behaviour they always had.
   */
  function of(key, element, type) {
    const held = heldOf(key);
    const sh = held && root.AVLpc.sheet(held.id);
    const ranged = !isMelee(element);
    let base;
    if (!held) base = ranged ? { clip: 'cast', sfx: element === 'GUN' ? 'gun' : element === 'RANGED' ? 'arrow' : 'cast' } : { clip: 'attack', sfx: 'swing' };
    else if (!ranged) {
      const [move, pace] = MELEE[held.name] || (FAMILY[held.name] === 'staff' ? ['step', 1.05] : ['lunge', 1]);
      base = { clip: 'attack', move, pace, sfx: 'swing' };
    } else if (element === 'GUN') {
      // crossbows stand in for guns in the LPC designs (no usable gun art), so they fire the bullet themselves
      base = held.name === 'crossbow' ? { clip: 'attack', move: 'recoil', release: 0.45, pace: 0.9, sfx: 'gun', projectile: P.bullet } : GUN;
    } else base = rangedFor(FAMILY[held.name] || 'hands', held.name, element !== 'RANGED');
    const st = {
      weapon: held ? held.name : null, variant: held ? held.variant : null, ranged,
      clip: base.clip || 'attack',
      // the sheet's designed movement style (tools/lpc_designs.js) keeps the last word when it fits the lane:
      // a melee approach (charge, leap) means nothing to a throw, and nobody hovers while aiming a gun
      move: (!base.prop && sh && sh.move && (ranged ? RANGED_MOVES : MELEE_MOVES).includes(sh.move) ? sh.move : base.move) || null,
      release: base.release == null ? 0.5 : base.release,
      pace: (base.pace || 1) * (type === 'ultimate' ? 1.08 : type === 'special' ? 1.03 : 1),
      projectile: base.projectile ? Object.assign({ returns: false }, base.projectile) : null,
      carry: !!base.carry,
      catalyst: base.catalyst || null,
      prop: base.prop || null,
      sfx: base.sfx || (ranged ? 'cast' : 'swing')
    };
    return st;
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

  root.AVAttackStyle = { of, heldOf, projectile, isMelee, MELEE_ELEMENTS, FAMILY };
})(typeof window !== 'undefined' ? window : globalThis);
