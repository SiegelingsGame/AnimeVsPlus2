/* ANIME VS+ — per-weapon attack styles (presentation only).
 *
 * How a fighter attacks is decided by the weapon the character actually holds (js/lpc_held.js, read from the
 * hand-authored designs), the move's element and the fighter's class — never by the element alone, which made
 * every ranged move the same 'spellcast'.
 *
 * Weapon families: blade, dagger, blunt, hands (melee; spears and tridents fight as blades and are thrown like javelins) ·
 * bow, crossbow, sling, boomerang, gun (ranged) · staff (casters, the floating spell book too).
 *
 *   PHYSICAL / SWORD /     melee with the weapon. Ranged weapons strike with it too (a bow is swung, a crossbow
 *   BLEED / DRACONIC       rammed) instead of firing; BLEED and DRACONIC glow in the weapon (imbued).
 *   RECKLESS               melee weapons spin: a whirlwind, or a leaping spin for heavy weapons and ranged
 *                          weapons; casters overload instead — blink in and detonate at point blank.
 *   RANGED                 the weapon flies: arrows, bolts, sling stones, thrown daggers and boomerangs; swords
 *                          and maces are hurled and recalled (the only time a melee weapon is thrown); fists throw a rock.
 *   GUN                    every fighter puts its own weapon away, draws a pistol (two with a two-weapon set), aims and
 *                          fires, then holsters it and takes its weapon back (gunPose picks the empty-handed aim frames).
 *                          A fighter holding pistols (Pistol, Twin pistols) fires them in its own attack clip instead,
 *                          and so does Sword & pistol (its shot ends the combo; Ranged moves fire it too).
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
 * Specials and Ultimates can also play a signature COMBO for a specific weapon + element pair (a katana's
 * lightning quick-draw, a bow's fire volley, a staff's meteor); basics always follow the general rules above.
 * Each class adds its PERSONALITY on top (CLASS_FLAVOR): Fighter combos, Swordsman gleam, Assassin backstab,
 * Mage rune circle, Healer sky beams, Summoner familiar, Monstrosity roar, Tactician target mark, ...
 * A fighter's own preferences (Character Studio / party menu) can change the imbue/cast choice, pick the Ultimate
 * finisher and recolour the weapon aura. Fighters drawn without an LPC weapon (most enemies) still imbue their
 * strikes and cast through their hands, and on Ultimates — and on Specials for bosses — play an element
 * signature (ELEMENT_COMBOS). Ultimates of every combo play a bigger version (battle3d).
 *
 *   const st = AVAttackStyle.of(spriteKey, element, type, cls, prefs);   // prefs = { fight, finisher, aura }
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
 *   st.holster     the held weapon is put away while the prop is out (the sprite plays gunPose's empty-handed aim)
 *   st.guns        pistols drawn: 1, or 2 for a fighter holding two weapons (they fire in turn)
 *   st.shots       bullets fired: 1 / 2 / 3 per pistol for basic / special / ultimate
 *   st.combo       null, or the signature combo id (see COMBOS) battle3d plays for this weapon + element
 *   st.hits        strikes in a melee flurry (the swing clip replays once per hit)
 *   st.swings      times the swing clip plays (hits, except that one two-weapon swing holds two of them)
 *   st.spins       the swing clip turns the body itself (two weapons held forward), so 'whirl' need not flip the sprite
 *   st.flavor      the class personality id (CLASS_FLAVOR), st.aura an optional aura colour override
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

  /*
   * Signature combos for Specials and Ultimates, keyed 'weapon+ELEMENT' (most specific), 'family+ELEMENT' or
   * 'weapon+*'. Each overrides the general descriptor; `combo` tells battle3d which extra choreography to play.
   */
  const COMBOS = {
    // katana lightning quick-draw: blink past the target, freeze, the lightning lands a beat later
    'katana+ELECTRIC': { combo: 'iai', melee: true, clip: 'attack', move: 'iai', imbue: true, pace: 1.1, force: true },
    // a crescent of wind cut from the blade flies through the target
    'blade+WIND': { combo: 'crescent', melee: false, clip: 'attack', move: 'step', release: 0.5, pace: 1, sfx: 'swing', force: true },
    // ground slam: rocks erupt in a line from the impact to the target
    'blunt+EARTH': { combo: 'quake', melee: false, clip: 'attack', move: 'leap', release: 0.6, pace: 1.15, sfx: 'swing', force: true },
    // thunder hammer: the blow calls a lightning bolt down from the sky
    'mace+ELECTRIC': { combo: 'thunder', melee: true, clip: 'attack', move: 'leap', imbue: true, pace: 1.1, force: true },
    // rapier flurry of rapid thrusts
    'rapier+LIGHT': { combo: 'flurry', melee: true, clip: 'attack', move: 'charge', imbue: true, hits: 5, pace: 1.15, force: true },
    'rapier+ICE': { combo: 'flurry', melee: true, clip: 'attack', move: 'charge', imbue: true, hits: 5, pace: 1.15, force: true },
    // a fan of three dripping daggers
    'dagger+POISON': { combo: 'fan', melee: false, clip: 'attack', move: 'recoil', release: 0.5, pace: 0.95, sfx: 'swing', projectile: 'dagger', carry: true, force: true },
    'dagger+BLEED': { combo: 'fan', melee: false, clip: 'attack', move: 'recoil', release: 0.5, pace: 0.95, sfx: 'swing', projectile: 'dagger', carry: true, force: true },
    // sink into a shadow puddle, rise out of the target's shadow
    'dagger+DARK': { combo: 'shadow', melee: true, clip: 'attack', move: 'shadowstep', imbue: true, pace: 1.1, force: true },
    // the scythe's reaping spin leaves ghostly afterimages
    'longsword_alt+DEATH': { combo: 'reap', melee: true, clip: 'attack', move: 'whirl', imbue: true, pace: 1.2, force: true },
    // a greatsword that is its bearer's catalyst (Lunarion): death leaves the runes as one great crescent
    'greatsword+DEATH': { combo: 'crescent', melee: false, clip: 'attack', move: 'hover', release: 0.5, pace: 1.2, sfx: 'cast', catalyst: { at: 'blade' }, force: true },
    // bows: a fire volley rains down, an ice arrow shatters, a lightning arrow chains through every foe
    'bow+FIRE': { combo: 'volley', melee: false, clip: 'attack', move: 'recoil', release: 0.55, pace: 1.15, sfx: 'arrow', force: true },
    'bow+ICE': { combo: 'shatter', melee: false, clip: 'attack', move: 'recoil', release: 0.66, pace: 1.05, sfx: 'arrow', projectile: 'arrow', carry: true, force: true },
    'bow+ELECTRIC': { combo: 'chain', melee: false, clip: 'attack', move: 'recoil', release: 0.6, pace: 1.1, sfx: 'arrow', projectile: 'arrow', carry: true, force: true },
    // a boulder instead of a pebble
    'slingshot+EARTH': { combo: 'boulder', melee: false, clip: 'attack', move: 'step', release: 0.6, pace: 1.1, sfx: 'arrow', projectile: 'boulder', carry: true, force: true },
    // the boomerang loops a figure eight before it strikes
    'boomerang+WIND': { combo: 'figure8', melee: false, clip: 'attack', move: 'step', release: 0.45, pace: 1.2, sfx: 'swing', projectile: 'boomerang', carry: true, force: true },
    // staves: meteor from above, geyser from the ground, vines that bind the target
    'staff+FIRE': { combo: 'meteor', melee: false, clip: 'cast', move: 'hover', release: 0.5, pace: 1.2, sfx: 'cast', catalyst: { at: 'tip' }, force: true },
    'staff+WATER': { combo: 'geyser', melee: false, clip: 'cast', move: 'channel', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'tip' }, force: true },
    'staff+NATURE': { combo: 'vines', melee: false, clip: 'cast', move: 'channel', release: 0.5, pace: 1.15, sfx: 'cast', catalyst: { at: 'tip' }, force: true },
    // wands snap off three quick bolts instead of one big cast
    'wand+*': { combo: 'triple', melee: false, clip: 'cast', move: 'step', release: 0.4, pace: 1, sfx: 'cast', catalyst: { at: 'tip' }, force: true },
    // bare-handed psychics lift the target into the air and slam it down
    'hands+PSYCHIC': { combo: 'lift', melee: false, clip: 'cast', move: 'hover', release: 0.45, pace: 1.15, sfx: 'cast', catalyst: { at: 'hand' }, force: true }
  };
  // A fighter with wings (the look's `cape` is 'wings'): its wind Specials and Ultimates are flown, up and then down on the target.
  const WINGED = { WIND: { combo: null, melee: true, clip: 'attack', move: 'swoop', imbue: true, pace: 1.25, force: true } };
  // Signatures for fighters with no LPC weapon (enemies, Pokémon, atlas heroes): Ultimates, and boss Specials.
  const ELEMENT_COMBOS = {
    FIRE: { combo: 'meteor', melee: false, clip: 'cast', move: 'hover', release: 0.5, pace: 1.2, sfx: 'cast', catalyst: { at: 'hand' } },
    DRACONIC: { combo: 'meteor', melee: false, clip: 'cast', move: 'hover', release: 0.5, pace: 1.2, sfx: 'cast', catalyst: { at: 'hand' } },
    ELECTRIC: { combo: 'thunder', melee: true, clip: 'attack', move: 'leap', imbue: true, pace: 1.1 },
    EARTH: { combo: 'quake', melee: false, clip: 'attack', move: 'leap', release: 0.6, pace: 1.15, sfx: 'swing' },
    GRAVITY: { combo: 'quake', melee: false, clip: 'attack', move: 'leap', release: 0.6, pace: 1.15, sfx: 'swing' },
    WATER: { combo: 'geyser', melee: false, clip: 'cast', move: 'channel', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'hand' } },
    NATURE: { combo: 'vines', melee: false, clip: 'cast', move: 'channel', release: 0.5, pace: 1.15, sfx: 'cast', catalyst: { at: 'hand' } },
    WIND: { combo: 'crescent', melee: false, clip: 'attack', move: 'step', release: 0.5, pace: 1, sfx: 'swing' },
    ICE: { combo: 'shatter', melee: false, clip: 'cast', move: 'channel', release: 0.55, pace: 1.05, sfx: 'cast', catalyst: { at: 'hand' } },
    PSYCHIC: { combo: 'lift', melee: false, clip: 'cast', move: 'hover', release: 0.45, pace: 1.15, sfx: 'cast', catalyst: { at: 'hand' } },
    DARK: { combo: 'shadow', melee: true, clip: 'attack', move: 'shadowstep', imbue: true, pace: 1.1 },
    DEATH: { combo: 'reap', melee: true, clip: 'attack', move: 'whirl', imbue: true, pace: 1.2 },
    BLEED: { combo: 'reap', melee: true, clip: 'attack', move: 'whirl', imbue: true, pace: 1.2 },
    LIGHT: { combo: 'beam', melee: false, clip: 'cast', move: 'hover', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'hand' } },
    LIFE: { combo: 'beam', melee: false, clip: 'cast', move: 'hover', release: 0.55, pace: 1.1, sfx: 'cast', catalyst: { at: 'hand' } },
    POISON: { combo: 'triple', melee: false, clip: 'cast', move: 'step', release: 0.4, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } },
    ROT: { combo: 'triple', melee: false, clip: 'cast', move: 'step', release: 0.4, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } },
    SLEEP: { combo: 'triple', melee: false, clip: 'cast', move: 'step', release: 0.4, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } },
    ENERGY: { combo: 'triple', melee: false, clip: 'cast', move: 'step', release: 0.4, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } },
    RECKLESS: { melee: true, clip: 'attack', move: 'leapspin', pace: 1.15 },
    PHYSICAL: { melee: true, clip: 'attack', move: 'leapspin', pace: 1.15 },
    SWORD: { combo: 'iai', melee: true, clip: 'attack', move: 'iai', imbue: true, pace: 1.1 }
  };
  const MAGIC = ['FIRE', 'ICE', 'WATER', 'EARTH', 'ELECTRIC', 'WIND', 'PSYCHIC', 'DEATH', 'LIFE', 'LIGHT', 'DARK', 'ROT', 'POISON', 'NATURE', 'SLEEP', 'GRAVITY', 'ENERGY'];

  /*
   * Class personalities, layered over every attack of that class (battle3d reads them):
   *   FIGHTER      combos — 1 / 2 / 3 strikes for basic / special / ultimate, the last an uppercut that launches
   *   SWORDSMAN    a gleam along the blade before the strike; critical hits slash lines across the screen
   *   RANGER       a slowed, deliberate draw on specials; an arrow rain on ultimates
   *   TANK         physical attacks are shield bashes that shove the target back; ultimates end in a shockwave
   *   ASSASSIN     melee strikes come from behind (a smoke-puff shadow step); backstab criticals
   *   MAGE         a rotating rune circle under the feet while casting, larger for specials and ultimates
   *   HEALER       ranged attacks are beams of light from above instead of projectiles
   *   SUMMONER     a familiar appears beside them and fires the element
   *   MONSTROSITY  a roar and a tremor before attacking; melee is a three-swipe claw flurry
   *   TACTICIAN    marks the target with a crosshair first, then strikes precisely
   */
  const CLASS_FLAVOR = { FIGHTER: 1, SWORDSMAN: 1, RANGER: 1, TANK: 1, ASSASSIN: 1, MAGE: 1, HEALER: 1, SUMMONER: 1, MONSTROSITY: 1, TACTICIAN: 1 };

  // Weapon missiles. arc = height of the flight curve, spin = turns (radians) over the flight.
  const P = {
    arrow: { kind: 'arrow', spin: 0, arc: 0.35, size: 0.95 },
    bolt: { kind: 'bolt', spin: 0, arc: 0.18, size: 0.8 },
    stone: { kind: 'stone', spin: 6, arc: 1.5, size: 0.6 },
    rock: { kind: 'stone', spin: 5, arc: 1.2, size: 0.8 },
    bullet: { kind: 'bullet', spin: 0, arc: 0.04, size: 0.7 },
    dagger: { kind: 'dagger', spin: 14, arc: 0.7, size: 0.8 },
    boomerang: { kind: 'boomerang', spin: 22, arc: 0.9, size: 0.9, returns: true },
    boulder: { kind: 'stone', spin: 4, arc: 1.3, size: 1.45 }
  };
  // thrown big weapons spin end over end and are recalled to the hand; while one is out the fighter is drawn
  // empty-handed (the battle view switches to the weaponless cast frames until the catch)
  const hurl = (kind, size, spin, arc) => ({ kind, spin, arc, size, returns: true });
  const THROWN = {
    arming: hurl('sword', 1.05, 18, 0.6), katana: hurl('katana', 1.15, 18, 0.5), scimitar: hurl('scimitar', 1.05, 18, 0.6),
    rapier: hurl('rapier', 1.1, 16, 0.45), glowsword: hurl('glowsword', 1.1, 18, 0.55), longsword: hurl('longsword', 1.3, 14, 0.7),
    longsword_alt: hurl('scythe', 1.3, 14, 0.7), mace: hurl('mace', 1.1, 12, 1.1), club: hurl('club', 1.15, 11, 1.2),
    greatsword: hurl('longsword', 1.6, 12, 0.7), oakblade: hurl('longsword', 1.6, 12, 0.8), bloodblade: hurl('longsword', 1.4, 15, 0.6),
    // polearms fly point first, like a javelin, and come back to the hand
    spear: hurl('spear', 1.35, 0, 0.3), trident: hurl('trident', 1.35, 0, 0.3),
    // the axe spins end over end and is called back to the hand
    axe: hurl('axe', 1.15, 14, 0.9)
  };

  const FAMILY = {
    bow: 'bow', crossbow: 'crossbow', slingshot: 'sling', boomerang: 'boomerang', dagger: 'dagger', pistol: 'gun',
    arming: 'blade', katana: 'blade', rapier: 'blade', scimitar: 'blade', glowsword: 'blade', longsword: 'blade', longsword_alt: 'blade',
    greatsword: 'blade', oakblade: 'blade', bloodblade: 'blade',
    spear: 'blade', trident: 'blade', gunsword: 'blade', tome: 'staff',
    mace: 'blunt', club: 'blunt', axe: 'blunt',
    staff: 'staff', crystal: 'staff', diamond: 'staff', gnarled: 'staff', loop: 'staff', s: 'staff', simple: 'staff', wand: 'staff'
  };
  const RANGED_FAMILIES = ['bow', 'crossbow', 'sling', 'boomerang', 'gun'];
  const HEAVY = ['mace', 'club', 'axe', 'longsword', 'longsword_alt', 'greatsword', 'oakblade'];

  // Melee approach per weapon: quick blades charge or blink, heavy weapons rush or leap.
  const MELEE = {
    katana: ['charge', 0.9], rapier: ['charge', 0.85], arming: ['lunge', 0.95], scimitar: ['lunge', 0.95], glowsword: ['blink', 0.9],
    longsword: ['lunge', 1.05], longsword_alt: ['leap', 1.1], mace: ['charge', 1.15], club: ['leap', 1.2], axe: ['leap', 1.15],
    dagger: ['blink', 0.8], boomerang: ['lunge', 1], bow: ['lunge', 1], crossbow: ['charge', 1], slingshot: ['lunge', 1],
    greatsword: ['leap', 1.15], oakblade: ['leap', 1.15], bloodblade: ['charge', 1],
    spear: ['charge', 0.95], trident: ['lunge', 1], gunsword: ['lunge', 0.95],
    wand: ['lunge', 0.9], hands: ['charge', 0.9]
  };
  // the clip that reads as a hit with the weapon: a bow or sling is swung overhead (the cast pose), a crossbow
  // rammed forward (its thrust), everything else uses its own attack swing
  const STRIKE_CLIP = { bow: 'cast', sling: 'cast' };

  const RANGED_MOVES = ['hover', 'channel', 'recoil', 'step'], MELEE_MOVES = ['lunge', 'charge', 'leap', 'blink'];
  // where a held pistol's shot lands in its attack clip (tools/build_lpc_kit.js GUNPLAY: the shot frame of the Pistol's 11
  // frames, the last of Twin pistols' four alternating shots in 12)
  const GUN_FIRE = [7.5 / 11, 9.5 / 12];
  // Sword & pistol (tools/build_lpc_kit.js GUNSWORD): the shot in its 11-frame cut-cut-shoot clip
  const GUNSWORD_FIRE = 8.5 / 11;
  const GUN = { melee: false, clip: 'idle', move: 'recoil', release: 0.45, pace: 0.9, sfx: 'gun', projectile: P.bullet, prop: 'gun', holster: true, force: true };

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

  /** The shield in the sprite's off hand ('round' | 'heater' | 'scutum'), or null. */
  function shieldOf(key) {
    const id = sheetIdOf(key);
    return (id && ((root.AVLpcShield && root.AVLpcShield[id]) || (root.AVLpc.sheet(id) || {}).shield)) || null;
  }

  /** The descriptor for a known weapon (`name` in `family`) attacking with `el` as class `cls`. */
  function decide(family, name, el, cls, fight) {
    const ranged = RANGED_FAMILIES.includes(family), caster = family === 'staff';
    const [approach, pace] = MELEE[name] || (caster ? ['lunge', 1.05] : ['lunge', 1]);
    const strikeClip = STRIKE_CLIP[family] || 'attack';
    const strike = extra => Object.assign({ melee: true, clip: strikeClip, move: approach, pace, sfx: 'swing' }, extra);

    // every weapon, bows and crossbows too, is put away for a drawn pistol (owner: a gun attack swaps the weapon sprite);
    // a fighter already holding pistols fires them in its own attack (arm out, shot, recoil; twin pistols in turn)
    if (el === 'GUN') return family === 'gun' || name === 'gunsword' ? Object.assign(decide(family, name, 'RANGED', cls), { force: true }) : GUN;
    // Sword & pistol: its ranged moves are the pistol's shot at the end of its combo
    if (el === 'RANGED' && name === 'gunsword') return { melee: false, clip: 'attack', move: 'recoil', release: GUNSWORD_FIRE, pace: 0.95, sfx: 'gun', projectile: P.bullet };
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
        // a held pistol (sprite builder): it fires its own bullet from the shoot pose, arm out
        case 'gun': return { melee: false, clip: 'attack', move: 'recoil', release: GUN_FIRE[0], pace: 0.95, sfx: 'gun', projectile: P.bullet };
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
    // melee wielders: imbue the weapon and strike, or cast from the hands — per class, unless the fighter chose
    // a fighting style of their own in the Character Studio ('imbue' everything / 'cast' everything)
    const list = CLASS_IMBUE[cls];
    const imbues = fight === 'imbue' ? true : fight === 'cast' ? false : list ? list.includes(el) : CLOSE.includes(el);
    if (imbues) return strike({ imbue: true });
    if ((!list || fight === 'cast') && (family === 'blade' || family === 'dagger')) return { melee: false, clip: 'attack', move: 'step', release: 0.55, pace: 1, sfx: 'swing', catalyst: { at: 'blade' } };
    return { melee: false, clip: 'cast', move: 'step', release: 0.55, pace: 1, sfx: 'cast', catalyst: { at: 'hand' } };
  }

  /**
   * How `key` attacks with `element` as class `cls` (falls back to the sprite sheet's class). `type`
   * ('basic' | 'special' | 'ultimate') only stretches the timing. Never null: non-LPC sprites keep the plain
   * melee/cast behaviour they always had (plus the time stop and the gun draw).
   */
  function of(key, element, type, cls, prefs) {
    const held = heldOf(key);
    const sh = held && root.AVLpc.sheet(held.id);
    prefs = prefs || {};
    cls = cls || (sh && sh.cls) || null;
    let base;
    if (!held) {
      const melee = isMelee(element) || element === 'TIME';
      base = element === 'GUN' ? Object.assign({}, GUN, { clip: 'cast' })
        : { melee, clip: melee ? 'attack' : 'cast', move: element === 'TIME' ? 'warp' : null, timeStop: element === 'TIME', force: element === 'TIME',
          sfx: melee ? 'swing' : element === 'RANGED' ? 'arrow' : 'cast',
          // no weapon to read, but the element still burns on their strikes or gathers in their hands
          imbue: melee && MAGIC.includes(element), catalyst: !melee && MAGIC.includes(element) ? { at: 'hand' } : null };
      const sig = ELEMENT_COMBOS[element];
      if (sig && (type === 'ultimate' || (type === 'special' && prefs.boss))) base = Object.assign({ projectile: null, catalyst: null, imbue: false, carry: false, hits: 0, prop: null, force: true }, sig);
    } else base = decide(FAMILY[held.name] || 'hands', held.name, element, cls, prefs.fight);
    // signature combos on Specials and Ultimates (basics keep the general rules)
    if (held && type !== 'basic') {
      const fam = FAMILY[held.name] || 'hands';
      const combo = COMBOS[held.name + '+' + element] || (sh && sh.wings && WINGED[element]) || COMBOS[fam + '+' + element] || (MAGIC.includes(element) && COMBOS[held.name + '+*']);
      if (combo) {
        base = Object.assign({ projectile: null, catalyst: null, imbue: false, carry: false, hits: 0, prop: null }, combo);
        if (typeof combo.projectile === 'string') base.projectile = P[combo.projectile];
        // the Ultimate version of a flurry keeps going
        if (combo.hits && type === 'ultimate') base.hits = combo.hits + 3;
      }
    }
    // class personality tweaks to the descriptor itself (the rest is choreography in battle3d)
    if (held && cls === 'ASSASSIN' && base.melee && !base.force) base = Object.assign({}, base, { move: 'shadowstep', force: true });
    if (held && cls === 'MONSTROSITY' && base.melee && !base.combo && PHYSICAL.includes(element)) base = Object.assign({}, base, { hits: 3 });
    if (held && cls === 'FIGHTER' && base.melee && !base.combo && !base.hits) base = Object.assign({}, base, { hits: type === 'ultimate' ? 3 : type === 'special' ? 2 : 1 });
    if (held && cls === 'TANK' && base.melee && !base.force && element === 'PHYSICAL') base = Object.assign({}, base, { clip: 'move', move: 'charge', bash: true });
    // a Fighter carrying a shield leads a physical Special with a shield bash
    if (held && cls === 'FIGHTER' && shieldOf(key) && base.melee && !base.combo && element === 'PHYSICAL' && type === 'special') base = Object.assign({}, base, { clip: 'move', move: 'charge', bash: true, hits: 1 });
    if (held && cls === 'RANGER' && type === 'special' && base.projectile && FAMILY[held.name] !== 'gun') base = Object.assign({}, base, { pace: (base.pace || 1) * 1.3, release: Math.min(0.75, (base.release || 0.5) + 0.08) });
    // the fighter's chosen Ultimate finisher replaces the approach of a melee Ultimate
    if (held && type === 'ultimate' && base.melee && !base.combo && prefs.finisher && prefs.finisher !== 'auto') {
      base = Object.assign({}, base, { move: prefs.finisher, force: true, combo: prefs.finisher === 'iai' ? 'iai' : base.combo });
    }
    // two weapons: the swing clip already holds a strike from each hand, so it lands one more hit without an extra replay
    // (it only shows; damage is the engine's)
    if (sh && sh.dual && base.melee && !base.bash) base = Object.assign({}, base, { swings: base.hits || 1, hits: (base.hits || 1) + 1, pace: (base.pace || 1) * 1.2 });
    // both weapons held forward: every melee swing is a whirlwind (one clip, however many hits), rushing in unless the attack
    // has an approach of its own
    if (sh && sh.spins && base.melee && !base.bash) base = Object.assign({}, base, { swings: 1, spins: true }, base.force ? {} : { move: 'whirl', force: true });
    // twin pistols: the bullet that shows leaves with the last of their shots
    if (sh && sh.dual && FAMILY[held.name] === 'gun' && base.clip === 'attack' && base.sfx === 'gun' && !base.combo) base = Object.assign({}, base, { release: GUN_FIRE[1] });
    // a firing style picked in the sprite builder (rapid fire, the pistol first) says where its last shot leaves
    if (sh && sh.fire != null && base.clip === 'attack' && base.sfx === 'gun' && !base.combo) base = Object.assign({}, base, { release: sh.fire });
    const melee = !!base.melee;
    // a drawn pistol: two of them, fired in turn, for a fighter that holds two weapons; more shots on bigger moves
    const guns = base.prop === 'gun' ? (sh && sh.dual ? 2 : 1) : 0;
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
      holster: !!(base.holster && held),
      guns,
      shots: guns * (GUN_SHOTS[type] || 1),
      combo: base.combo || null,
      hits: base.hits || 1,
      swings: base.swings || base.hits || 1,
      spins: !!base.spins,
      bash: !!base.bash,
      // fired into the air (volleys, an Ultimate arrow rain, a meteor call): the body aims upward
      aimUp: base.combo === 'volley' || base.combo === 'meteor' || (cls === 'RANGER' && type === 'ultimate' && !!base.projectile),
      shield: shieldOf(key),
      flavor: cls && CLASS_FLAVOR[cls] ? cls : null,
      aura: prefs.aura || null,
      sfx: base.sfx || (melee ? 'swing' : 'cast')
    };
  }

  /*
   * The gun stance (presentation data). While a pistol is out the fighter's own weapon is put away: the sprite plays
   * empty-handed frames instead of its weapon clips. Every LPC fighter sheet carries a 'gun' clip, the LPC shoot row
   * stacked without its weapon and shield (tools/build_lpc.js, tools/build_lpc_cast.py, js/lpc_custom.js). A sheet
   * without one falls back to its spellcast row, which LPC also draws without weapons. `draw` is the path from standing
   * to the aim (reversed to put it away), `aim` the frame held for one pistol and for two.
   * Godot: an 'aim' SpriteFrames animation per sheet, or hide the weapon layer while the Gun prop scene is shown.
   */
  const GUN_SHOTS = { basic: 1, special: 2, ultimate: 3 };
  const GUN_POSE = {
    // shoot row: 11 holds the front arm out at the shoulder (a second pistol is drawn just under the first)
    gun: { draw: [0, 2, 3], aim: [11, 11] },
    cast: { draw: [0, 1, 2, 3], aim: [4, 4] },
    drawPart: 0.16, awayPart: 0.14
  };
  /**
   * The empty-handed frame while a pistol is out. `record` is the AVLpcData sheet, `guns` 1 or 2, `k` 0..1 across the
   * time the pistol is out (draw, aim, put away). Returns { clip, progress } for AVLpc.frame, or null when the sheet has
   * no empty-handed frames (then it keeps its own weapon in view). Pass the sheet `id` where its picture may be loading.
   */
  function gunPose(record, guns, k, id) {
    if (!record || !record.clips) return null;
    // `id` (the sheet id) lets an older cached picture without the gun row fall back to the spellcast row
    const L = root.AVLpc, gunRow = record.clips.gun && (!id || !L || !L.holds || L.holds(id, 'gun'));
    const clip = gunRow ? 'gun' : record.clips.cast && record.clips.cast.anim === 'spellcast' ? 'cast' : null;
    if (!clip) return null;
    const pose = GUN_POSE[clip], n = record.clips[clip].right.n, aim = pose.aim[guns > 1 ? 1 : 0];
    if (aim >= n) return null;
    const path = pose.draw.concat(aim), d = GUN_POSE.drawPart, a = GUN_POSE.awayPart;
    k = Math.max(0, Math.min(1, k));
    const step = k < d ? Math.floor(k / d * path.length) : k > 1 - a ? Math.floor((1 - k) / a * path.length) : path.length - 1;
    const i = path[Math.max(0, Math.min(path.length - 1, step))];
    return { clip, progress: (i + 0.5) / n, frame: i };
  }

  /*
   * Particles per element (battle3d 'motes'): which little shape, how it moves and its colour.
   * rise (embers, leaves, sparkles), fall (drips, chips), orbit (crystals, wind), jitter (sparks), drift (smoke),
   * rays (light).
   */
  const MOTES = {
    FIRE: ['ember', 'rise', '#ff8a3a'], DRACONIC: ['ember', 'rise', '#ff4a3a'], ICE: ['crystal', 'orbit', '#bff2ff'],
    ELECTRIC: ['spark', 'jitter', '#fff27a'], ENERGY: ['spark', 'jitter', '#7ff6ff'], POISON: ['drop', 'fall', '#8be04e'],
    ROT: ['drop', 'fall', '#a8864a'], BLEED: ['drop', 'fall', '#ff3a55'], WATER: ['drop', 'fall', '#6cc4ff'],
    DARK: ['puff', 'drift', '#3a2a55'], DEATH: ['puff', 'drift', '#7a5aa8'], LIGHT: ['ray', 'rays', '#fff6b0'],
    WIND: ['puff', 'orbit', '#e8fff4'], EARTH: ['chip', 'fall', '#a07a4a'], NATURE: ['leaf', 'rise', '#5fd46a'],
    LIFE: ['sparkle', 'rise', '#7affc0'], PSYCHIC: ['sparkle', 'orbit', '#ff8ae8'], SLEEP: ['sparkle', 'rise', '#a8b8ff'],
    GRAVITY: ['sparkle', 'orbit', '#9a6aff'], TIME: ['sparkle', 'orbit', '#ffe08a'], SWORD: ['spark', 'jitter', '#e8eef8'],
    RECKLESS: ['ember', 'rise', '#ffb04a'], PHYSICAL: ['chip', 'fall', '#d8d0c0'], RANGED: ['spark', 'jitter', '#e8e0c8'], GUN: ['spark', 'jitter', '#ffd27a']
  };
  function motes(element) { const m = MOTES[element] || MOTES.ENERGY; return { shape: m[0], pattern: m[1], color: m[2] }; }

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
      case 'axe':
        px(g, 2, C - 1, 20, 3, '#5a3820'); px(g, 2, C - 1, 20, 1, '#8a5a34');                  // haft
        px(g, 17, C - 3, 5, 6, '#4f5868'); px(g, 18, C - 2, 3, 4, '#8d98aa');                   // eye
        for (let i = 0; i < 6; i++) px(g, 16 - i * 0.4 | 0, C + 3 + i, 6 + i, 1, i > 3 ? '#c9d3df' : '#8d98aa'); // the blade, flaring down
        px(g, 13, C + 9, 12, 1, '#f4f8fc'); px(g, 22, C - 1, 2, 3, '#5a3820'); break;
      case 'spear':
        px(g, 1, C - 1, 22, 2, '#6a4426'); px(g, 1, C - 1, 22, 1, '#8a5a34');            // shaft
        for (let i = 0; i < 9; i++) { const h = i < 3 ? 1 + i : Math.max(1, Math.round((9 - i) * 0.7)); px(g, 22 + i, C - h, 1, 2 * h, i > 5 ? '#f4f8fc' : '#aab2bd'); }
        px(g, 21, C - 2, 2, 4, '#3a3f48'); break;
      case 'trident':
        px(g, 1, C - 1, 20, 2, '#6a4426'); px(g, 1, C - 1, 20, 1, '#8a5a34');
        px(g, 20, C - 6, 2, 12, '#8b939e'); px(g, 22, C - 6, 7, 2, '#aab2bd'); px(g, 22, C + 4, 7, 2, '#aab2bd'); px(g, 22, C - 1, 9, 2, '#c5ccd6');
        px(g, 28, C - 6, 2, 2, '#f4f8fc'); px(g, 28, C + 4, 2, 2, '#f4f8fc'); px(g, 30, C - 1, 2, 2, '#ffffff'); break;
      case 'club':
        for (let x = 3; x < 29; x++) { const h = 3 + Math.round((x - 3) / 26 * 6); px(g, x, C - Math.ceil(h / 2), 1, h, x % 7 === 0 ? '#6a4524' : '#8a5c32'); px(g, x, C - Math.ceil(h / 2), 1, 1, '#b07a46'); } break;
      case 'gun':
        // a flintlock-style pistol, grip down-left, barrel pointing right
        px(g, 9, 12, 18, 4, '#4a4f58'); px(g, 9, 12, 18, 1, '#8b939e'); px(g, 26, 13, 3, 2, '#2a2d33');
        px(g, 7, 13, 4, 5, '#6a4426'); px(g, 5, 16, 5, 8, '#7a4e2a'); px(g, 5, 16, 2, 8, '#5a361a');
        px(g, 12, 16, 3, 3, '#2a2d33'); px(g, 11, 11, 3, 2, '#c9a227'); break;
      case 'crescent': {
        // a white crescent; renderers tint it with the element colour
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.arc(9, 16, 13, -1.1, 1.1); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(6, 16, 13, -1.0, 1.0); g.stroke(); break;
      }
      case 'bolt_sky': {
        // a jagged vertical lightning bolt (top to bottom)
        const pts = [[16, 0], [12, 7], [18, 11], [11, 18], [17, 22], [13, 31]];
        g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 7; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); break;
      }
      case 'vine':
        for (let y = 31; y > 2; y--) { const x = 16 + Math.round(Math.sin(y * 0.45) * 5); px(g, x, y, 3, 1, '#3e9a3a'); if (y % 6 === 0) { px(g, x + 3, y - 1, 3, 2, '#6fd25a'); px(g, x - 3, y + 1, 3, 2, '#6fd25a'); } } break;
      case 'reticle':
        g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.stroke();
        px(g, 15, 0, 2, 9, '#ffffff'); px(g, 15, 23, 2, 9, '#ffffff'); px(g, 0, 15, 9, 2, '#ffffff'); px(g, 23, 15, 9, 2, '#ffffff'); px(g, 15, 15, 2, 2, '#ffffff'); break;
      case 'runes': {
        // a rune circle seen from above (drawn on a ground plane)
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + Math.PI * 2 / 3; g.beginPath(); g.moveTo(16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11); g.lineTo(16 + Math.cos(b) * 11, 16 + Math.sin(b) * 11); g.stroke(); }
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; px(g, Math.round(16 + Math.cos(a) * 13), Math.round(16 + Math.sin(a) * 13), 1, 1, '#ffffff'); } break;
      }
      // particle shapes, white (tinted per element)
      case 'm_ember': px(g, 14, 14, 4, 4, '#ffffff'); px(g, 15, 12, 2, 2, 'rgba(255,255,255,0.6)'); break;
      case 'm_crystal': px(g, 15, 10, 2, 12, '#ffffff'); px(g, 12, 14, 8, 4, '#ffffff'); px(g, 13, 12, 6, 8, 'rgba(255,255,255,0.7)'); break;
      case 'm_spark': px(g, 15, 9, 2, 14, '#ffffff'); px(g, 9, 15, 14, 2, '#ffffff'); break;
      case 'm_drop': px(g, 15, 11, 2, 3, '#ffffff'); px(g, 14, 14, 4, 5, '#ffffff'); break;
      case 'm_puff': { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 12); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); break; }
      case 'm_ray': px(g, 15, 2, 2, 28, '#ffffff'); px(g, 14, 10, 4, 12, 'rgba(255,255,255,0.5)'); break;
      case 'm_chip': px(g, 13, 13, 6, 5, '#ffffff'); px(g, 14, 12, 3, 2, 'rgba(255,255,255,0.7)'); break;
      case 'm_leaf': px(g, 12, 15, 8, 3, '#ffffff'); px(g, 14, 13, 4, 7, '#ffffff'); break;
      case 'm_sparkle': px(g, 15, 10, 2, 12, '#ffffff'); px(g, 10, 15, 12, 2, '#ffffff'); px(g, 14, 14, 4, 4, '#ffffff'); break;
      case 'shard': px(g, 10, 14, 14, 3, '#e8fbff'); px(g, 22, 13, 4, 5, '#ffffff'); px(g, 10, 15, 6, 1, '#9fdcff'); break;
      case 'shield_round':
        g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#8a5a2e'; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.fill();
        for (let y = 7; y < 26; y += 4) px(g, 6, y, 20, 1, '#6e4624');
        g.fillStyle = '#aeb6c2'; g.beginPath(); g.arc(16, 16, 4, 0, Math.PI * 2); g.fill(); px(g, 14, 14, 2, 2, '#eef3fa'); break;
      case 'shield_heater':
        g.fillStyle = '#7d8796'; g.beginPath(); g.moveTo(5, 4); g.lineTo(27, 4); g.lineTo(27, 15); g.quadraticCurveTo(27, 25, 16, 30); g.quadraticCurveTo(5, 25, 5, 15); g.closePath(); g.fill();
        g.fillStyle = '#3a5aa8'; g.beginPath(); g.moveTo(7, 6); g.lineTo(25, 6); g.lineTo(25, 15); g.quadraticCurveTo(25, 23, 16, 28); g.quadraticCurveTo(7, 23, 7, 15); g.closePath(); g.fill();
        px(g, 15, 7, 2, 19, '#e8eef8'); px(g, 9, 12, 14, 2, '#e8eef8'); break;
      case 'shield_scutum':
        px(g, 7, 2, 18, 28, '#8a7a5a'); px(g, 8, 3, 16, 26, '#a8281c'); px(g, 8, 3, 16, 2, '#d8b84a'); px(g, 8, 27, 16, 2, '#d8b84a');
        g.fillStyle = '#c9a227'; g.beginPath(); g.arc(16, 16, 3, 0, Math.PI * 2); g.fill(); px(g, 15, 5, 2, 8, '#d8b84a'); px(g, 15, 20, 2, 7, '#d8b84a'); break;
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

  root.AVAttackStyle = { of, heldOf, shieldOf, gunPose, GUN_POSE, projectile, motes, isMelee, MELEE_ELEMENTS, FAMILY, CLASS_IMBUE, COMBOS, ELEMENT_COMBOS, CLASS_FLAVOR };
})(typeof window !== 'undefined' ? window : globalThis);
