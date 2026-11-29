/* ANIME VS+ — per-weapon attack styles (presentation only).
 *
 * Every fighter used to play the same motion for a ranged attack: the battle view picked the clip from the
 * move's ELEMENT alone, so any non-melee element fell back to the sheet's `cast` clip, which is plain
 * 'spellcast' on almost every LPC sheet. The weapon's own attack clip (the bow's draw-and-release 'shoot',
 * the crossbow's 'thrust' reload-and-fire, a blade's swing) was never used, and every missile was the same
 * generic streak.
 *
 * This module answers one question for the renderers: "this sprite, attacking with this element, how does it
 * move and what leaves its hand?" It reads the weapon off the LPC sheet (js/lpc_data.js) and returns a
 * descriptor; it owns no state and draws no frames.
 *
 *   const st = AVAttackStyle.of(spriteKey, element, type);
 *   st.clip        'attack' | 'cast'  — which LPC clip the body plays
 *   st.move        movement style for battle3d's moveOffset (lunge/charge/leap/blink/hover/channel/recoil/step)
 *   st.release     0..1 point of the attack where the missile leaves the hand
 *   st.pace        timing multiplier (heavy weapons wind up longer, daggers snap)
 *   st.projectile  null, or {kind, spin, arc, returns, size} for the weapon's own missile
 *   st.sfx         'swing' | 'arrow' | 'gun' | 'cast'
 *
 * Projectile art is drawn here as pixel canvases (AVAttackStyle.projectile('arrow')) so weapon missiles need
 * no new assets; the renderers wrap them in a texture.
 * Godot: the table maps to a WeaponStyle resource per weapon id; `projectile` picks the missile scene.
 */
(function (root) {
  'use strict';

  // Elements the game treats as hand-to-hand; everything else travels (mirrors MELEE in js/battle3d.js).
  const MELEE_ELEMENTS = ['PHYSICAL', 'SWORD', 'RECKLESS', 'BLEED', 'DRACONIC', 'EARTH', 'NATURE', 'DEATH', 'GRAVITY'];

  // Missiles: thrown or fired weapons that put their own object in the air.
  const P = {
    arrow: { kind: 'arrow', spin: 0, arc: 0.35, returns: false, size: 0.95 },
    bolt: { kind: 'bolt', spin: 0, arc: 0.18, returns: false, size: 0.8 },
    stone: { kind: 'stone', spin: 6, arc: 1.5, returns: false, size: 0.6 },
    bullet: { kind: 'bullet', spin: 0, arc: 0.05, returns: false, size: 0.7 },
    dagger: { kind: 'dagger', spin: 14, arc: 0.7, returns: false, size: 0.8 },
    boomerang: { kind: 'boomerang', spin: 22, arc: 0.9, returns: true, size: 0.9 }
  };

  /*
   * One entry per weapon id in js/lpc_data.js. `ranged` is the style used when the move travels, `melee` when
   * it is swung; a weapon with no missile of its own (a sword casting a fire move) keeps the cast clip and the
   * element's own effect.
   */
  const WEAPONS = {
    // ── ranged weapons: their attack clip IS the firing motion ──────────
    bow: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing' },
      ranged: { clip: 'attack', move: 'recoil', release: 0.66, pace: 1.05, sfx: 'arrow', projectile: P.arrow } },
    crossbow: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing' },
      ranged: { clip: 'attack', move: 'recoil', release: 0.5, pace: 0.95, sfx: 'arrow', projectile: P.bolt } },
    slingshot: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing' },
      ranged: { clip: 'attack', move: 'step', release: 0.6, pace: 1, sfx: 'arrow', projectile: P.stone } },
    gun: { melee: { clip: 'attack', move: 'step', pace: 0.9, sfx: 'gun' },
      ranged: { clip: 'attack', move: 'recoil', release: 0.38, pace: 0.85, sfx: 'gun', projectile: P.bullet } },
    // thrown: the weapon leaves the hand on the swing, and the boomerang comes back
    boomerang: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing', release: 0.5, projectile: P.boomerang },
      ranged: { clip: 'attack', move: 'step', release: 0.5, pace: 1.05, sfx: 'swing', projectile: P.boomerang } },
    dagger: { melee: { clip: 'attack', move: 'blink', pace: 0.8, sfx: 'swing' },
      ranged: { clip: 'attack', move: 'recoil', release: 0.52, pace: 0.85, sfx: 'swing', projectile: P.dagger } },

    // ── blades: quick lunges, no missile of their own ───────────────────
    katana: { melee: { clip: 'attack', move: 'charge', pace: 0.9, sfx: 'swing' } },
    longsword: { melee: { clip: 'attack', move: 'lunge', pace: 1.05, sfx: 'swing' } },
    longsword_alt: { melee: { clip: 'attack', move: 'lunge', pace: 1.05, sfx: 'swing' } },
    rapier: { melee: { clip: 'attack', move: 'charge', pace: 0.85, sfx: 'swing' } },
    scimitar: { melee: { clip: 'attack', move: 'lunge', pace: 0.95, sfx: 'swing' } },
    glowsword: { melee: { clip: 'attack', move: 'blink', pace: 0.9, sfx: 'swing' } },
    sword: { melee: { clip: 'attack', move: 'lunge', pace: 1, sfx: 'swing' } },

    // ── heavy: slow wind-up, a rushing body behind the blow ─────────────
    mace: { melee: { clip: 'attack', move: 'charge', pace: 1.15, sfx: 'swing' } },
    club: { melee: { clip: 'attack', move: 'leap', pace: 1.2, sfx: 'swing' } },

    // ── staves and wands: the stave thrust is their attack, casts hover ─
    staff: { melee: { clip: 'attack', move: 'step', pace: 1.05, sfx: 'swing' }, ranged: { clip: 'cast', move: 'channel', pace: 1.1, sfx: 'cast' } },
    wand: { melee: { clip: 'attack', move: 'step', pace: 0.9, sfx: 'swing' }, ranged: { clip: 'cast', move: 'hover', pace: 1, sfx: 'cast' } },
    crystal: { melee: { clip: 'attack', move: 'step', pace: 1.05, sfx: 'swing' }, ranged: { clip: 'cast', move: 'hover', pace: 1.1, sfx: 'cast' } },
    diamond: { melee: { clip: 'attack', move: 'step', pace: 1.05, sfx: 'swing' }, ranged: { clip: 'cast', move: 'hover', pace: 1.1, sfx: 'cast' } },
    loop: { melee: { clip: 'attack', move: 'step', pace: 1.05, sfx: 'swing' }, ranged: { clip: 'cast', move: 'channel', pace: 1.1, sfx: 'cast' } },
    gnarled: { melee: { clip: 'attack', move: 'step', pace: 1.1, sfx: 'swing' }, ranged: { clip: 'cast', move: 'channel', pace: 1.15, sfx: 'cast' } },
    simple: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing' }, ranged: { clip: 'cast', move: 'channel', pace: 1.05, sfx: 'cast' } }
  };

  /*
   * Subclass and speciality sheets name their weapon after the element they fight with ('fire', 'ranged',
   * 'bleed', ...), so the weapon id says nothing about the motion. Their attack clip's LPC animation does:
   * fall back to the family that animation belongs to.
   */
  const BY_ANIM = {
    shoot: { melee: { clip: 'attack', move: 'step', pace: 1, sfx: 'swing' },
      ranged: { clip: 'attack', move: 'recoil', release: 0.66, pace: 1.05, sfx: 'arrow', projectile: P.arrow } },
    thrust: { melee: { clip: 'attack', move: 'charge', pace: 0.95, sfx: 'swing' } },
    thrust_oversize: { melee: { clip: 'attack', move: 'step', pace: 1.1, sfx: 'swing' }, ranged: { clip: 'cast', move: 'channel', pace: 1.1, sfx: 'cast' } },
    slash: { melee: { clip: 'attack', move: 'lunge', pace: 0.95, sfx: 'swing' } },
    slash_128: { melee: { clip: 'attack', move: 'charge', pace: 1, sfx: 'swing' } },
    halfslash_128: { melee: { clip: 'attack', move: 'blink', pace: 0.9, sfx: 'swing' } },
    backslash_128: { melee: { clip: 'attack', move: 'lunge', pace: 1.05, sfx: 'swing' } },
    slash_oversize: { melee: { clip: 'attack', move: 'charge', pace: 1.12, sfx: 'swing' } },
    slash_reverse_oversize: { melee: { clip: 'attack', move: 'leap', pace: 1.12, sfx: 'swing' } },
    spellcast: { melee: { clip: 'cast', move: 'step', pace: 1, sfx: 'cast' }, ranged: { clip: 'cast', move: 'hover', pace: 1.05, sfx: 'cast' } }
  };

  const DEFAULT = {
    melee: { clip: 'attack', move: null, pace: 1, sfx: 'swing' },
    ranged: { clip: 'cast', move: null, pace: 1, sfx: 'cast' }
  };

  function isMelee(element) { return MELEE_ELEMENTS.includes(element); }

  function sheetOf(key) {
    const L = root.AVLpc;
    if (!L || !L.resolve) return null;
    const id = L.resolve(key);
    return id ? L.sheet(id) : null;
  }

  /**
   * How `key` attacks with `element`. `type` ('basic' | 'special' | 'ultimate') only stretches the timing.
   * Returns a frozen-ish plain descriptor; never null, so callers can use it unconditionally.
   */
  function of(key, element, type) {
    const sh = sheetOf(key);
    const weapon = sh ? sh.weapon : null;
    const anim = sh && sh.clips && sh.clips.attack ? sh.clips.attack.anim : null;
    const ranged = !isMelee(element);
    const entry = (weapon && WEAPONS[weapon]) || (anim && BY_ANIM[anim]) || null;
    const lane = ranged ? 'ranged' : 'melee';
    // a weapon with no ranged lane (a sword casting a fire move) keeps the cast fallback
    const base = (entry && (entry[lane] || (ranged ? DEFAULT.ranged : entry.melee))) || DEFAULT[lane];
    const st = {
      weapon, anim, ranged,
      clip: base.clip || DEFAULT[lane].clip,
      move: base.move || (sh && sh.move) || null,
      release: base.release == null ? 0.5 : base.release,
      pace: (base.pace || 1) * (type === 'ultimate' ? 1.08 : type === 'special' ? 1.03 : 1),
      projectile: base.projectile || null,
      sfx: base.sfx || (ranged ? 'cast' : 'swing')
    };
    // The sheet's own designed movement style wins over the weapon default, so tools/lpc_designs.js keeps
    // the last word on how a subclass carries itself.
    if (sh && sh.move) st.move = sh.move;
    return st;
  }

  /** The movement style only (used where the renderer has no element in hand). */
  function moveStyle(key, element) { return of(key, element || 'PHYSICAL').move; }

  // ── projectile pixel art ────────────────────────────────────────────────
  // Each missile is drawn once into a 32x32 canvas, pointing right (+x); renderers rotate it along its path.
  const canvases = new Map();
  function px(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }

  function draw(kind, g) {
    const C = 16; // centre line
    if (kind === 'arrow') {
      px(g, 5, C - 1, 20, 2, '#b98a4a');              // shaft
      px(g, 24, C - 3, 5, 6, '#d8dde6');              // head
      px(g, 28, C - 1, 3, 2, '#f2f5fa');
      px(g, 3, C - 4, 2, 9, '#e8e3d2');               // fletching
      px(g, 5, C - 3, 2, 7, '#c9c0a6');
    } else if (kind === 'bolt') {
      px(g, 9, C - 1, 14, 3, '#6f5637');
      px(g, 22, C - 3, 6, 7, '#aeb6c2');
      px(g, 27, C - 1, 3, 3, '#e6ebf2');
      px(g, 8, C - 3, 2, 7, '#3d3326');
    } else if (kind === 'stone') {
      px(g, C - 4, C - 4, 8, 8, '#8a8176');
      px(g, C - 2, C - 3, 4, 3, '#b3a899');
      px(g, C - 5, C - 1, 2, 3, '#5f594f');
      px(g, C + 2, C, 3, 3, '#5f594f');
    } else if (kind === 'bullet') {
      px(g, 2, C - 1, 20, 2, '#ffd98a');              // tracer
      px(g, 20, C - 2, 7, 4, '#fff2c4');
      px(g, 26, C - 1, 4, 2, '#ffffff');
    } else if (kind === 'dagger') {
      px(g, 6, C - 1, 8, 3, '#7a5a34');               // grip
      px(g, 13, C - 4, 2, 9, '#c9a227');              // guard
      px(g, 15, C - 2, 12, 4, '#cfd7e2');             // blade
      px(g, 15, C - 2, 12, 1, '#f4f8ff');
      px(g, 26, C - 1, 4, 2, '#eef3fa');
    } else { // boomerang: a stubby V, bright edge on the outside
      px(g, C - 7, C - 7, 4, 4, '#8c5a2b');
      px(g, C - 4, C - 4, 4, 4, '#a9703a');
      px(g, C - 1, C - 1, 5, 5, '#c98c4c');
      px(g, C + 3, C - 4, 4, 4, '#a9703a');
      px(g, C + 6, C - 7, 4, 4, '#8c5a2b');
      px(g, C - 6, C - 6, 2, 2, '#e2b887');
      px(g, C + 8, C - 6, 2, 2, '#e2b887');
    }
  }

  /** Canvas for a missile kind, drawn once and cached. Returns null outside a document (tests, Node). */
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

  root.AVAttackStyle = { of, moveStyle, projectile, isMelee, MELEE_ELEMENTS, WEAPONS, BY_ANIM };
})(typeof window !== 'undefined' ? window : globalThis);
