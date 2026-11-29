/*
 * Subclass fighter sprites: one look per Lv 2 subclass (MOVE_TREES in js/data.js), as plain data.
 * tools/build_subclass_sprites.js turns each spec into animated 16x16 frames (idle, walk, attack,
 * hurt, pose x 4 directions) and packs them into the sprite atlas as `sc_<id>`.
 *
 * Fields
 *   id, cls, el, name        atlas key sc_<id>; class + Special element pick the subclass (SUBCLASS_SPRITES)
 *   build                    slim | normal | bulky | hulk
 *   skin, eyes               skin colour; eye colour (glowing eyes for monsters)
 *   hair [base, shade], hairStyle   short | spiky | long | ponytail | topknot | wild | bald
 *   head [base, shade], headgear    none | headband | hood | wizard | helm | horns | cowboy | fedora | bicorne |
 *                                   circlet | nightcap | plaguemask (+ mask / goggles / glasses / plume flags)
 *   body [base, shade], trim, legs [base, shade], boots, cape [base, shade]
 *   weapon {type, c: [main, dark], glow}   gauntlet | greataxe | rapier | staff | trident | bow | pistol | crossbow |
 *                                          hammer | mace | greatshield | wand | scythe | daggers | claws | rifle |
 *                                          katana | greatsword | sword | fists | orb | tome | hourglass | sabre | bomb | cane
 *   off                      shield | none (held in the other hand)
 *   attack                   punch | slam | thrust | cast | shoot | bow | swing | slash | throw | bash
 *   fx                       accent colour for smears, muzzle flashes and spell sparks
 * Godot: build input only; the port imports the same atlas frames as SpriteFrames.
 */
'use strict';
const W = { steel: ['#e6ebf2', '#8a94a6'], dark: ['#4a4a5a', '#23232e'], wood: ['#9a6a3a', '#5e3c1e'], gold: ['#ffd76a', '#b8862a'] };

const SPECS = [
  // ── Fighter ────────────────────────────────────────────────────────────
  { id: 'brawler', cls: 'FIGHTER', el: 'PHYSICAL', name: 'Brawler', build: 'bulky', skin: '#e8b07a', hair: ['#6a3c1c', '#3e2210'], hairStyle: 'spiky', headgear: 'headband', head: ['#e0303a', '#8a1418'],
    body: ['#f4efe4', '#c4b9a4'], trim: '#e0303a', legs: ['#2e3348', '#1c2030'], boots: '#4a2a14', weapon: { type: 'gauntlet', c: ['#e0303a', '#8a1418'], glow: '#ffd76a' }, attack: 'punch', fx: '#ffd76a' },
  { id: 'vanguard', cls: 'FIGHTER', el: 'RECKLESS', name: 'Vanguard', build: 'bulky', skin: '#d9a070', hair: ['#9a4a1a', '#5e2a0c'], hairStyle: 'short', headgear: 'helm', head: ['#c88a3a', '#7a4e1a'], horns: true,
    body: ['#d86a08', '#8a3a00'], trim: '#8a94a6', legs: ['#4a3a2e', '#2a1e16'], boots: '#2a1e16', cape: ['#a8281c', '#5e140c'], weapon: { type: 'greataxe', c: W.steel, glow: '#ff9f1c' }, attack: 'slam', fx: '#ff9f1c' },
  { id: 'duelist', cls: 'FIGHTER', el: 'SWORD', name: 'Duelist', build: 'slim', skin: '#f0c8a0', hair: ['#22222e', '#0e0e16'], hairStyle: 'ponytail', headgear: 'none',
    body: ['#2e5aa8', '#1a3466'], trim: '#ffd76a', legs: ['#e8e4d8', '#b0a890'], boots: '#3a2414', cape: ['#7a1c2e', '#44101a'], weapon: { type: 'rapier', c: W.steel, glow: '#ffffff' }, attack: 'thrust', fx: '#e0f0ff' },
  // ── Mage ───────────────────────────────────────────────────────────────
  { id: 'pyromancer', cls: 'MAGE', el: 'FIRE', name: 'Pyromancer', build: 'slim', skin: '#f2c49a', hair: ['#d8401c', '#8a2010'], hairStyle: 'long', headgear: 'wizard', head: ['#c0241c', '#6e1010'],
    body: ['#c0241c', '#6e1010'], trim: '#ffb02e', legs: ['#6e1010', '#3e0808'], boots: '#3e1a10', weapon: { type: 'staff', c: W.wood, glow: '#ff7a1c' }, attack: 'cast', fx: '#ffb02e' },
  { id: 'tidecaller', cls: 'MAGE', el: 'WATER', name: 'Tidecaller', build: 'slim', skin: '#e9c4a4', hair: ['#2a8fb8', '#145a7a'], hairStyle: 'long', headgear: 'hood', head: ['#1a6aa8', '#0e3e66'],
    body: ['#2a8fd8', '#145a8a'], trim: '#8ef0ff', legs: ['#145a8a', '#0a3456'], boots: '#0e2a40', weapon: { type: 'trident', c: ['#8ef0ff', '#2a8fb8'], glow: '#8ef0ff' }, attack: 'cast', fx: '#8ef0ff' },
  { id: 'geomancer', cls: 'MAGE', el: 'EARTH', name: 'Geomancer', build: 'normal', skin: '#c68a5a', hair: ['#5a4a32', '#33291a'], hairStyle: 'short', headgear: 'hood', head: ['#7a5a32', '#4a3418'],
    body: ['#5a7a32', '#33481a'], trim: '#d8a84a', legs: ['#4a3418', '#2a1c0c'], boots: '#2a1c0c', weapon: { type: 'staff', c: W.wood, glow: '#d8a84a' }, attack: 'slam', fx: '#d8a84a' },
  // ── Ranger ─────────────────────────────────────────────────────────────
  { id: 'marksman', cls: 'RANGER', el: 'RANGED', name: 'Marksman', build: 'slim', skin: '#eec09a', hair: ['#a86a2a', '#6a3e14'], hairStyle: 'short', headgear: 'hood', head: ['#3a7a32', '#1e4a1a'],
    body: ['#4a8a3a', '#2a5420'], trim: '#a86a2a', legs: ['#5a4228', '#362614'], boots: '#362614', cape: ['#2e5e28', '#163414'], weapon: { type: 'bow', c: W.wood, glow: '#ffffff' }, attack: 'bow', fx: '#fff4c8' },
  { id: 'gunslinger', cls: 'RANGER', el: 'GUN', name: 'Gunslinger', build: 'normal', skin: '#dba67a', hair: ['#3a2414', '#1e120a'], hairStyle: 'short', headgear: 'cowboy', head: ['#7a4e26', '#4a2c12'],
    body: ['#c8a46a', '#8a6a3a'], trim: '#e0303a', legs: ['#3a4a6a', '#222c42'], boots: '#4a2c12', weapon: { type: 'pistol', c: W.dark, glow: '#ffd76a' }, attack: 'shoot', fx: '#ffd76a' },
  { id: 'trapper', cls: 'RANGER', el: 'SLEEP', name: 'Trapper', build: 'slim', skin: '#e2b894', hair: ['#4a3a6a', '#2a2040'], hairStyle: 'short', headgear: 'hood', head: ['#3a4a8a', '#202a54'], mask: '#5a6fd6',
    body: ['#4a5a9a', '#2a3462'], trim: '#d0dbff', legs: ['#2a3462', '#161c38'], boots: '#161c38', weapon: { type: 'crossbow', c: W.wood, glow: '#8ea6ff' }, attack: 'shoot', fx: '#b8c8ff' },
  // ── Tank ───────────────────────────────────────────────────────────────
  { id: 'juggernaut', cls: 'TANK', el: 'PHYSICAL', name: 'Juggernaut', build: 'bulky', skin: '#d8a878', hair: ['#4a4a4a', '#2a2a2a'], hairStyle: 'short', headgear: 'helm', head: ['#a6aeb8', '#5b6470'],
    body: ['#a6aeb8', '#5b6470'], trim: '#ffd76a', legs: ['#5b6470', '#363c44'], boots: '#2a2e36', weapon: { type: 'hammer', c: W.steel, glow: '#ffd76a' }, off: 'shield', offC: ['#8a94a6', '#4a5260'], attack: 'slam', fx: '#ffe8a0' },
  { id: 'warden', cls: 'TANK', el: 'LIFE', name: 'Warden', build: 'bulky', skin: '#f0c8a0', hair: ['#d8c08a', '#9a8250'], hairStyle: 'short', headgear: 'helm', head: ['#eef2f4', '#9aa6ae'], plume: '#38c46a',
    body: ['#eef2f4', '#9aa6ae'], trim: '#38c46a', legs: ['#7a8890', '#4a545a'], boots: '#4a3a2a', weapon: { type: 'mace', c: W.gold, glow: '#ff6fa5' }, off: 'shield', offC: ['#38c46a', '#1e7a3e'], attack: 'swing', fx: '#ffc2d9' },
  { id: 'bulwark', cls: 'TANK', el: 'EARTH', name: 'Bulwark', build: 'bulky', skin: '#b8865a', hair: ['#3a2e22', '#1e1610'], hairStyle: 'bald', headgear: 'helm', head: ['#9aa0aa', '#5b6470'],
    body: ['#8a6a42', '#54401e'], trim: '#d8a84a', legs: ['#544636', '#2e261c'], boots: '#2e261c', weapon: { type: 'greatshield', c: ['#c8c0b0', '#7a7266'], glow: '#ffb02e' }, attack: 'bash', fx: '#d8a84a' },
  // ── Healer ─────────────────────────────────────────────────────────────
  { id: 'restorer', cls: 'HEALER', el: 'LIFE', name: 'Restorer', build: 'slim', skin: '#f6d2b4', hair: ['#ffd76a', '#c89a2a'], hairStyle: 'long', headgear: 'hood', head: ['#fbf4f8', '#d8c4d0'],
    body: ['#fbf4f8', '#d8c4d0'], trim: '#ff6fa5', legs: ['#d8c4d0', '#a68a9a'], boots: '#a68a9a', weapon: { type: 'wand', c: W.gold, glow: '#ff6fa5' }, attack: 'cast', fx: '#ffc2d9' },
  { id: 'soulmender', cls: 'HEALER', el: 'DEATH', name: 'Soulmender', build: 'slim', skin: '#d8d4cc', eyes: '#7af0c8', hair: ['#e8e8f0', '#a6a6b8'], hairStyle: 'long', headgear: 'hood', head: ['#4a4a66', '#2a2a3e'],
    body: ['#4a4a66', '#2a2a3e'], trim: '#5ad8b0', legs: ['#2a2a3e', '#16161e'], boots: '#16161e', weapon: { type: 'scythe', c: ['#c8d0d8', '#6a7480'], glow: '#5ad8b0' }, attack: 'swing', fx: '#8af0d0' },
  { id: 'dreamkeeper', cls: 'HEALER', el: 'SLEEP', name: 'Dreamkeeper', build: 'slim', skin: '#f0d0b8', hair: ['#c8b8ff', '#8a78d6'], hairStyle: 'long', headgear: 'nightcap', head: ['#3a4aa8', '#1e2866'],
    body: ['#2c3a8a', '#161e54'], trim: '#ffe89a', legs: ['#161e54', '#0c1030'], boots: '#0c1030', weapon: { type: 'staff', c: ['#ffe89a', '#b89a3a'], glow: '#ffe89a', moon: true }, attack: 'cast', fx: '#d0dbff' },
  // ── Assassin ───────────────────────────────────────────────────────────
  { id: 'shadowblade', cls: 'ASSASSIN', el: 'SWORD', name: 'Shadowblade', build: 'slim', skin: '#e0b896', hair: ['#1e1e28', '#0c0c12'], hairStyle: 'short', headgear: 'hood', head: ['#3a3a4e', '#20202c'], mask: '#3a3a4e',
    body: ['#3a3a4e', '#20202c'], trim: '#d8283a', legs: ['#2a2a38', '#16161e'], boots: '#0e0e14', scarf: '#d8283a', weapon: { type: 'daggers', c: W.steel, glow: '#ffffff' }, attack: 'slash', fx: '#e8eeff' },
  { id: 'venomist', cls: 'ASSASSIN', el: 'POISON', name: 'Venomist', build: 'slim', skin: '#c8d8a0', eyes: '#c8ff5a', hair: ['#4a2a6a', '#2a1440'], hairStyle: 'short', headgear: 'hood', head: ['#3a5a2a', '#1e3414'], mask: '#6a2a8a',
    body: ['#3a5a2a', '#1e3414'], trim: '#a85ad8', legs: ['#2a1440', '#160a22'], boots: '#160a22', weapon: { type: 'claws', c: ['#b8ff5a', '#5a9a1a'], glow: '#b8ff5a' }, attack: 'slash', fx: '#c8ff5a' },
  { id: 'hitman', cls: 'ASSASSIN', el: 'GUN', name: 'Hitman', build: 'slim', skin: '#e8bc96', hair: ['#1e1e1e', '#0a0a0a'], hairStyle: 'short', headgear: 'fedora', head: ['#1e1e24', '#0a0a10'],
    body: ['#1e1e24', '#0a0a10'], trim: '#f0f0f0', tie: '#d8283a', legs: ['#1e1e24', '#0a0a10'], boots: '#0a0a10', weapon: { type: 'rifle', c: W.dark, glow: '#ffd76a' }, attack: 'shoot', fx: '#ffd76a' },
  // ── Swordsman ──────────────────────────────────────────────────────────
  { id: 'swordsaint', cls: 'SWORDSMAN', el: 'SWORD', name: 'Sword Saint', build: 'slim', skin: '#f0c8a0', hair: ['#f0f0f6', '#b0b0c0'], hairStyle: 'topknot', headgear: 'none',
    body: ['#f4f4fa', '#b8bccc'], trim: '#3a5ad8', legs: ['#2a3a8a', '#16205a'], boots: '#3a2a1e', weapon: { type: 'katana', c: W.steel, glow: '#bcd8ff' }, attack: 'slash', fx: '#dce8ff' },
  { id: 'ravager', cls: 'SWORDSMAN', el: 'RECKLESS', name: 'Ravager', build: 'normal', skin: '#d89c6a', hair: ['#ff8a1c', '#b84e08'], hairStyle: 'wild', headgear: 'none',
    body: ['#8a2a1c', '#4e140c'], trim: '#c8a46a', legs: ['#4a3a2e', '#2a1e16'], boots: '#2a1e16', weapon: { type: 'greatsword', c: ['#d0d4dc', '#7a7e88'], glow: '#ff9f1c' }, attack: 'slam', fx: '#ffb84a' },
  { id: 'bloodknight', cls: 'SWORDSMAN', el: 'BLEED', name: 'Blood Knight', build: 'normal', skin: '#e0b090', hair: ['#5a0a14', '#2e040a'], hairStyle: 'short', headgear: 'helm', head: ['#5a141e', '#2e080e'],
    body: ['#7a1420', '#3e0810'], trim: '#1e1e24', legs: ['#2e080e', '#16040a'], boots: '#16040a', cape: ['#b81c2e', '#600c16'], weapon: { type: 'sword', c: ['#ff4a5a', '#8a1420'], glow: '#ff4a5a' }, attack: 'swing', fx: '#ff6a7a' },
  // ── Monstrosity ────────────────────────────────────────────────────────
  { id: 'behemoth', cls: 'MONSTROSITY', el: 'PHYSICAL', name: 'Behemoth', build: 'hulk', skin: '#7a9a6a', eyes: '#ffd76a', hair: ['#3a3a2a', '#1e1e14'], hairStyle: 'bald', headgear: 'horns', head: ['#e8dcc0', '#9a8a6a'],
    body: ['#7a9a6a', '#4a6a3a'], trim: '#6a4a2a', legs: ['#5a3a22', '#3a2412'], boots: '#3a2a1a', weapon: { type: 'fists', c: ['#7a9a6a', '#4a6a3a'], glow: '#ffd76a' }, attack: 'slam', fx: '#e8d8a0' },
  { id: 'nightmare', cls: 'MONSTROSITY', el: 'DARK', name: 'Nightmare', build: 'hulk', skin: '#4a3a7a', eyes: '#ff4af0', hair: ['#1d1436', '#0a0618'], hairStyle: 'wild', headgear: 'horns', head: ['#9a86d6', '#5b4b8a'],
    body: ['#2a1e4a', '#140c2a'], trim: '#9a86d6', legs: ['#140c2a', '#07040f'], boots: '#07040f', cape: ['#1d1436', '#07040f'], weapon: { type: 'claws', c: ['#c8a8ff', '#6a4ac8'], glow: '#c8a8ff' }, attack: 'slash', fx: '#c8a8ff' },
  { id: 'ravener', cls: 'MONSTROSITY', el: 'BLEED', name: 'Ravener', build: 'hulk', skin: '#a83a3a', eyes: '#ffe85a', hair: ['#4a0a0a', '#2a0404'], hairStyle: 'wild', headgear: 'horns', head: ['#f0e0c8', '#a89070'],
    body: ['#8a2424', '#4e1010'], trim: '#f0e0c8', legs: ['#4e1010', '#2a0606'], boots: '#2a0606', weapon: { type: 'claws', c: ['#f0e0c8', '#a89070'], glow: '#ff4a5a' }, attack: 'slash', fx: '#ff5a6a' },
  // ── Summoner ───────────────────────────────────────────────────────────
  { id: 'mindbinder', cls: 'SUMMONER', el: 'PSYCHIC', name: 'Mindbinder', build: 'slim', skin: '#f2d0c0', eyes: '#ff8af0', hair: ['#d86ad8', '#8a2a8a'], hairStyle: 'long', headgear: 'circlet', head: ['#ffd76a', '#b8862a'],
    body: ['#7a2a9a', '#46145a'], trim: '#ff8af0', legs: ['#46145a', '#260a32'], boots: '#260a32', weapon: { type: 'orb', c: ['#ff9aff', '#b84ad8'], glow: '#ff9aff' }, attack: 'cast', fx: '#ffb4ff' },
  { id: 'arcanist', cls: 'SUMMONER', el: 'ENERGY', name: 'Arcanist', build: 'slim', skin: '#eac8a8', hair: ['#e8f0ff', '#9aa8c8'], hairStyle: 'short', headgear: 'wizard', head: ['#1a3a6a', '#0c1e3a'],
    body: ['#1a3a6a', '#0c1e3a'], trim: '#3be8ff', legs: ['#0c1e3a', '#06101e'], boots: '#06101e', weapon: { type: 'tome', c: ['#3be8ff', '#0a5a70'], glow: '#3be8ff' }, attack: 'cast', fx: '#9af6ff' },
  { id: 'chronomancer', cls: 'SUMMONER', el: 'TIME', name: 'Chronomancer', build: 'slim', skin: '#e8c8a0', hair: ['#c8c8c8', '#8a8a8a'], hairStyle: 'long', headgear: 'hood', head: ['#b0903e', '#6b5020'],
    body: ['#6b5020', '#3a2a10'], trim: '#e6c36a', legs: ['#3a2a10', '#1e1408'], boots: '#1e1408', cape: ['#e6c36a', '#b0903e'], weapon: { type: 'hourglass', c: W.gold, glow: '#fff0c0' }, attack: 'cast', fx: '#fff0c0' },
  // ── Tactician ──────────────────────────────────────────────────────────
  { id: 'strategist', cls: 'TACTICIAN', el: 'TIME', name: 'Strategist', build: 'normal', skin: '#f0c8a0', hair: ['#5a3a1e', '#3a2410'], hairStyle: 'short', headgear: 'bicorne', head: ['#1a2a5a', '#0c1430'],
    body: ['#1a2a5a', '#0c1430'], trim: '#ffd76a', legs: ['#f0ece0', '#b8b0a0'], boots: '#16100c', cape: ['#a81c2e', '#600c16'], weapon: { type: 'sabre', c: W.steel, glow: '#ffd76a' }, attack: 'thrust', fx: '#fff0c0' },
  { id: 'saboteur', cls: 'TACTICIAN', el: 'POISON', name: 'Saboteur', build: 'normal', skin: '#d8a880', hair: ['#6a5a2a', '#3e3414'], hairStyle: 'short', headgear: 'goggles', head: ['#5a6a2a', '#343e14'], goggles: '#7af0a0',
    body: ['#5a6a2a', '#343e14'], trim: '#a85ad8', legs: ['#3e3414', '#221c0a'], boots: '#221c0a', weapon: { type: 'bomb', c: ['#3a3a48', '#16161e'], glow: '#b8ff5a' }, attack: 'throw', fx: '#c8ff5a' },
  { id: 'controller', cls: 'TACTICIAN', el: 'SLEEP', name: 'Controller', build: 'slim', skin: '#f0d0b0', hair: ['#4a4a8a', '#2a2a54'], hairStyle: 'short', headgear: 'none', glasses: '#d0dbff',
    body: ['#5a3a8a', '#321e54'], trim: '#d0dbff', legs: ['#321e54', '#1a0e30'], boots: '#1a0e30', weapon: { type: 'cane', c: ['#2a2a3a', '#14141c'], glow: '#8ea6ff' }, attack: 'cast', fx: '#b8c8ff' },
];

module.exports = { SPECS };
