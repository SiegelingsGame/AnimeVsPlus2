/*
 * Hand-authored LPC designs for the 30 subclasses and their 90 Lv 4 specialities.
 * Every entry is chosen for its theme: weapon (from the commercially usable LPC set), its attack motion
 * (the weapon's own swing / thrust / shot, or a bare-handed body motion), the battle movement style,
 * the outfit colour, the aura shape and any extras. tools/lpc_subclasses.js and tools/lpc_specialities.js
 * apply these on top of the subclass looks; tools/build_lpc.js composes them.
 *
 * Weapon shorthand  'name:variant' (+ '+shield:variant'); null = bare hands. Motions each weapon supports:
 *   arming       slash_128 | backslash_128 | halfslash_128        longsword  slash_oversize | slash_reverse_oversize | thrust_oversize
 *   katana / longsword_alt / scimitar   slash_128                 rapier / mace / glowsword   slash_oversize
 *   club / boomerang  slash_reverse_oversize                      dagger  slash | thrust      wand  slash
 *   crystal / diamond / gnarled / loop / s (staves)  thrust_oversize   simple  thrust | spellcast
 *   bow / slingshot  shoot      crossbow  thrust                  bare hands  slash | thrust | spellcast
 * Movement (battle3d): melee  lunge | charge (run-up, swing at contact) | leap (high arc) | blink (vanish, strike, return)
 *                      ranged/cast  hover (float up) | channel (rooted) | recoil (shot kicks back) | step (step into it)
 * Aura (specialities): crown | flares | crescent | none.   Colours are hex; cape/sash take the Ultimate colour.
 */
'use strict';

// [weapon, motion, movement, top colour, aura?, extras?]
const S = (w, m, mv, top, aura, extras, tint) => ({ w, m, mv, top, aura, extras: extras || [], tint });
const BAT = ['wings_bat', 'raven'], DRAGON = ['wings_bat', 'red'], ANGEL = ['wings_feathered', 'white'];
const RED = { hex: '#d0102a', amount: 0.85 };

module.exports = {
  // subclass: base design + its three specialities keyed by Ultimate element
  brawler: { base: S(null, 'thrust', 'charge'), spec: {
    PHYSICAL: S(null, 'thrust', 'charge', '#8a94a6', 'flares'),                       // Iron Fist: straight punches, steel gi
    RANGED: S('bow:light', 'shoot', 'step', '#5a7a32', 'crescent', [['quiver', null]]), // Battle Archer
    RECKLESS: S('club', 'slash_reverse_oversize', 'leap', '#d86a08', 'flares') } },     // Berserker: leaping club smash
  vanguard: { base: S('longsword', 'slash_oversize', 'charge'), spec: {
    RECKLESS: S('longsword', 'slash_reverse_oversize', 'leap', '#d86a08', 'flares'),    // Warbringer
    SWORD: S('arming:steel+heater', 'backslash_128', 'lunge', '#3a5aa8', 'crown'),      // Blade Vanguard: sword & board
    BLEED: S('longsword', 'thrust_oversize', 'charge', '#7a1c2e', 'crescent', [], RED) } }, // Blood Vanguard: red impaler
  duelist: { base: S('rapier', 'slash_oversize', 'lunge'), spec: {
    SWORD: S('arming:silver', 'halfslash_128', 'blink', '#f4efe4', 'crown'),            // Blademaster: precise half-cuts
    PHYSICAL: S('dagger', 'thrust', 'charge', '#6e4a2a', 'crescent'),                   // Close Quarters Expert
    BLEED: S('rapier', 'slash_oversize', 'lunge', '#6e1028', 'crescent', [], RED) } },  // Blood Duelist
  pyromancer: { base: S('gnarled:red', 'thrust_oversize', 'hover'), spec: {
    FIRE: S('crystal:orange', 'thrust_oversize', 'channel', '#c0241c', 'flares'),       // Inferno Mage
    ELECTRIC: S('crystal:yellow', 'thrust_oversize', 'hover', '#2a2a6e', 'crown'),      // Stormcaller: navy & yellow
    LIGHT: S('diamond:gold', 'thrust_oversize', 'hover', '#f4efe4', 'crown', [ANGEL]) } }, // Sun Mage
  tidecaller: { base: S('s:light', 'thrust_oversize', 'channel'), spec: {
    WATER: S('crystal:blue', 'thrust_oversize', 'channel', '#1a5aa8', 'crescent'),      // Tide Master
    ICE: S('diamond:ceramic', 'thrust_oversize', 'hover', '#bfe8ff', 'crown'),          // Frostweaver: pale ice robes
    LIFE: S('loop:brass', 'thrust_oversize', 'channel', '#e86a9a', 'crescent') } },     // Springkeeper
  geomancer: { base: S('simple', 'thrust', 'channel'), spec: {
    EARTH: S('gnarled:dark', 'thrust_oversize', 'channel', '#7a5a32', 'crescent'),      // Stone Shaper
    NATURE: S('crystal:green', 'thrust_oversize', 'hover', '#38873a', 'flares'),        // Grove Mage
    WIND: S('s:light', 'thrust_oversize', 'hover', '#bfe8d0', 'crown') } },             // Sky Shaper: floats
  marksman: { base: S('bow:medium', 'shoot', 'recoil'), spec: {
    RANGED: S('bow:light', 'shoot', 'step', '#5e5232', 'none', [['quiver', null]]),     // Eagle Eye
    GUN: S('crossbow', 'thrust', 'recoil', '#4a5563', 'crown'),                         // Sharpshooter
    ENERGY: S('bow:gold', 'shoot', 'step', '#0a5a70', 'flares', [], { hex: '#3be8ff', amount: 0.5 }) } }, // Arcane Sniper
  gunslinger: { base: S('crossbow', 'thrust', 'recoil'), spec: {
    GUN: S('crossbow', 'thrust', 'step', '#c8a46a', 'crown'),                           // Deadeye
    RANGED: S('slingshot', 'shoot', 'recoil', '#8a6236', 'crescent'),                   // Trail Shooter
    RECKLESS: S('crossbow', 'thrust', 'recoil', '#a8281c', 'flares', [['hat_bandana', '#a8281c']]) } }, // Outlaw
  trapper: { base: S('crossbow', 'thrust', 'step'), spec: {
    SLEEP: S('crossbow', 'thrust', 'step', '#3a4a8a', 'crescent', [], { hex: '#8ea6ff', amount: 0.5 }), // Dream Hunter
    POISON: S('slingshot', 'shoot', 'recoil', '#4f8a2a', 'flares'),                     // Venom Trapper
    RANGED: S('boomerang', 'slash_reverse_oversize', 'blink', '#5e5232', 'crescent') } }, // Ambusher
  juggernaut: { base: S('mace+heater', 'slash_oversize', 'charge'), spec: {
    PHYSICAL: S('mace+scutum', 'slash_oversize', 'lunge', '#a6aeb8', 'crown'),          // Iron Wall: tower shield
    RECKLESS: S('longsword', 'slash_reverse_oversize', 'charge', '#d86a08', 'flares'),  // Rampart Breaker: 2-handed sweep
    LIFE: S('arming:gold+heater', 'slash_128', 'lunge', '#eef2f4', 'crescent') } },     // Life Guard
  warden: { base: S('mace+heater', 'slash_oversize', 'lunge'), spec: {
    LIFE: S('mace+heater', 'slash_oversize', 'lunge', '#eef2f4', 'crown'),              // Vital Warden
    DEATH: S('longsword_alt', 'slash_128', 'blink', '#3a4a4a', 'crescent', [BAT]),      // Grave Warden: reaper blade
    DARK: S('arming:iron+heater', 'backslash_128', 'lunge', '#2a1c3a', 'flares', [BAT]) } }, // Night Warden
  bulwark: { base: S('club+scutum', 'slash_reverse_oversize', 'charge'), spec: {
    EARTH: S('mace+scutum', 'slash_oversize', 'charge', '#8a6236', 'crescent'),         // Stone Bulwark
    GRAVITY: S('club', 'slash_reverse_oversize', 'leap', '#4a3aa8', 'crown'),           // Gravity Anchor: crashing slam
    LIFE: S('mace+heater', 'slash_oversize', 'lunge', '#38873a', 'flares') } },         // Living Bastion
  restorer: { base: S('wand', 'slash', 'hover'), spec: {
    LIFE: S('loop:gold', 'thrust_oversize', 'hover', '#fbf4f8', 'crown'),               // Life Weaver
    NATURE: S('simple', 'thrust', 'channel', '#5a7a32', 'crescent'),                    // Herbalist
    SLEEP: S('crystal:purple', 'thrust_oversize', 'hover', '#2c3a8a', 'crescent') } },  // Dream Healer
  soulmender: { base: S('longsword_alt', 'slash_128', 'blink'), spec: {
    DEATH: S('longsword_alt', 'slash_128', 'blink', '#3a3a4a', 'crescent', [BAT]),      // Reaper Medic
    BLEED: S('dagger', 'thrust', 'lunge', '#7a1c2e', 'flares', [], RED),                // Blood Mender: scalpel
    POISON: S('dagger', 'slash', 'lunge', '#3a5a2a', 'crescent', [['facial_mask_plain', null]], { hex: '#7ecb4d', amount: 0.6 }) } }, // Toxic Surgeon
  dreamkeeper: { base: S('loop:medium', 'thrust_oversize', 'hover'), spec: {
    SLEEP: S('loop:gold', 'thrust_oversize', 'hover', '#2c3a8a', 'crown'),              // Dream Guardian
    DEATH: S('diamond:dark', 'thrust_oversize', 'channel', '#1a1a24', 'crescent', [BAT]), // Last Rites
    ROT: S('simple', 'thrust', 'channel', '#5a5428', 'flares', [['facial_mask_plain', null]]) } }, // Plague Doctor
  shadowblade: { base: S('dagger', 'slash', 'blink'), spec: {
    SWORD: S('katana', 'slash_128', 'blink', '#4a4a5a', 'crescent'),                    // Silent Blade: iaido draw
    BLEED: S('dagger', 'thrust', 'lunge', '#6e1028', 'flares', [], RED),                // Bloodblade
    DARK: S('scimitar', 'slash_128', 'blink', '#1d1436', 'crescent', [BAT], { hex: '#5b4b8a', amount: 0.5 }) } }, // Nightblade
  venomist: { base: S('dagger', 'thrust', 'lunge'), spec: {
    POISON: S('dagger', 'thrust', 'lunge', '#2a5a2a', 'flares', [], { hex: '#7bd148', amount: 0.6 }), // Toxin Master
    ROT: S('scimitar', 'slash_128', 'blink', '#5a5428', 'crescent', [], { hex: '#9a8a4a', amount: 0.5 }), // Blight Stalker
    DEATH: S('dagger', 'slash', 'blink', '#22222e', 'crown', [BAT]) } },                // Death Dealer
  hitman: { base: S('crossbow', 'thrust', 'step'), spec: {
    GUN: S('crossbow', 'thrust', 'step', '#22222e', 'none'),                            // Quickdraw
    RANGED: S('bow:dark', 'shoot', 'recoil', '#2e3348', 'crown'),                       // Longshot
    SWORD: S('arming:steel', 'halfslash_128', 'blink', '#22222e', 'crescent') } },      // Gunblade
  swordsaint: { base: S('katana', 'slash_128', 'blink'), spec: {
    SWORD: S('arming:silver', 'backslash_128', 'blink', '#f4efe4', 'crown'),            // Master of Blades
    RECKLESS: S('longsword', 'slash_reverse_oversize', 'leap', '#d86a08', 'flares'),    // Frenzied Blade
    BLEED: S('katana', 'slash_128', 'lunge', '#7a1028', 'crescent', [], RED) } },       // Crimson Blade
  ravager: { base: S('longsword', 'slash_oversize', 'charge'), spec: {
    RECKLESS: S('longsword', 'slash_reverse_oversize', 'leap', '#a8281c', 'flares'),    // Wild Edge
    SWORD: S('longsword', 'thrust_oversize', 'lunge', '#5b6470', 'crown'),              // Tempered Edge
    BLEED: S('longsword', 'slash_oversize', 'charge', '#5c0a14', 'crescent', [], RED) } }, // Blood Edge
  bloodknight: { base: S('glowsword:red', 'slash_oversize', 'charge'), spec: {
    BLEED: S('crystal:red', 'thrust_oversize', 'hover', '#5c0a14', 'flares'),           // Hemomancer: blood magic
    RECKLESS: S('club', 'slash_reverse_oversize', 'leap', '#8a1c12', 'flares'),         // Blood Frenzy
    SWORD: S('arming:steel', 'backslash_128', 'lunge', '#7a1028', 'crown', [], RED) } }, // Scarlet Sword
  behemoth: { base: S(null, 'slash', 'charge'), spec: {
    PHYSICAL: S('club', 'slash_reverse_oversize', 'charge', '#6e4a2a', 'crown'),        // Colossus
    RECKLESS: S('mace', 'slash_oversize', 'leap', '#a8281c', 'flares'),                 // Rampager
    BLEED: S(null, 'slash', 'leap', '#5c0a14', 'crescent') } },                         // Rending Beast: claws
  nightmare: { base: S(null, 'slash', 'blink'), spec: {
    DARK: S(null, 'spellcast', 'blink', '#1d1436', 'flares', [BAT]),                    // Abyssal Horror
    LIFE: S(null, 'slash', 'blink', '#4a1028', 'crescent'),                             // Life Eater
    DEATH: S('longsword_alt', 'slash_128', 'leap', '#22222e', 'crown', [BAT]) } },      // Doombringer: reaper
  ravener: { base: S(null, 'slash', 'leap'), spec: {
    BLEED: S(null, 'slash', 'leap', '#5c0a14', 'crescent'),                             // Blood Beast
    POISON: S('dagger', 'thrust', 'lunge', '#2a5a2a', 'flares', [], { hex: '#7bd148', amount: 0.6 }), // Venom Beast
    ROT: S('club', 'slash_reverse_oversize', 'charge', '#5a5428', 'crescent') } },      // Blight Beast
  mindbinder: { base: S('crystal:purple', 'thrust_oversize', 'hover'), spec: {
    PSYCHIC: S('crystal:purple', 'thrust_oversize', 'hover', '#4a1f6e', 'crown'),       // Mind Sovereign
    ENERGY: S('crystal:blue', 'thrust_oversize', 'hover', '#0a3a5a', 'flares'),         // Astral Conjurer
    DRACONIC: S('diamond:red', 'thrust_oversize', 'channel', '#5a0a2a', 'flares', [DRAGON]) } }, // Dragon Caller
  arcanist: { base: S('diamond:light', 'thrust_oversize', 'hover'), spec: {
    ENERGY: S('diamond:light', 'thrust_oversize', 'hover', '#0a3a5a', 'crown'),         // Arcane Master
    ELECTRIC: S('crystal:yellow', 'thrust_oversize', 'hover', '#2a2a6e', 'flares'),     // Storm Conjurer
    NATURE: S('gnarled:medium', 'thrust_oversize', 'channel', '#38873a', 'crescent') } }, // Grove Conjurer
  chronomancer: { base: S('loop:medium', 'thrust_oversize', 'channel'), spec: {
    TIME: S('loop:gold', 'thrust_oversize', 'channel', '#6b5020', 'crown'),             // Time Weaver
    GRAVITY: S('s:dark', 'thrust_oversize', 'hover', '#231a5c', 'crescent'),            // Void Conjurer
    DARK: S('diamond:dark', 'thrust_oversize', 'hover', '#1d1436', 'flares', [BAT]) } }, // Shadow Conjurer
  strategist: { base: S('scimitar', 'slash_128', 'lunge'), spec: {
    TIME: S('arming:gold', 'halfslash_128', 'lunge', '#2a3466', 'crown'),               // Grand Strategist
    GRAVITY: S('longsword', 'thrust_oversize', 'charge', '#231a5c', 'crescent'),        // Gravity Marshal
    DARK: S('scimitar', 'slash_128', 'blink', '#1d1436', 'flares', [], { hex: '#5b4b8a', amount: 0.5 }) } }, // Shadow Marshal
  saboteur: { base: S('boomerang', 'slash_reverse_oversize', 'step'), spec: {
    POISON: S('slingshot', 'shoot', 'recoil', '#3a5a2a', 'flares'),                     // Toxin Strategist: lobs vials
    ROT: S('boomerang', 'slash_reverse_oversize', 'step', '#5a5428', 'crescent', [], { hex: '#9a8a4a', amount: 0.6 }), // Blight Planner
    SLEEP: S('dagger', 'thrust', 'blink', '#2c3a8a', 'crown') } },                      // Silent Schemer
  controller: { base: S('simple', 'spellcast', 'channel'), spec: {
    SLEEP: S('crystal:purple', 'thrust_oversize', 'hover', '#2c3a8a', 'crown'),         // Dream Strategist
    BLEED: S('rapier', 'slash_oversize', 'lunge', '#6e1028', 'crescent', [], RED),      // Crimson Planner
    DEATH: S('diamond:dark', 'thrust_oversize', 'channel', '#1a1a24', 'flares', [BAT]) } } // Endgame Master
};
