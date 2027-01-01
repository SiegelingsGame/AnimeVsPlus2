#!/usr/bin/env node
/* Gives every PERSON in the original roster (docs/original_roster.csv) an original look made of sprite-builder parts
 * (plan: docs/ORIGINAL_SPRITES_PLAN.md).
 *   node tools/build_original_looks.js           write js/original_looks_data.js
 *   node tools/build_original_looks.js --check   fail if that file is stale, a look uses an unknown part or colour, a person
 *                                                has no look, two fighters share a look, or a look is on the TOO_CLOSE list
 *   node tools/build_original_looks.js --stats   also print how the parts are spread
 * A look is drawn from four things the new fighter owns: class (weapon, armour weight), elements (colours), tier and role
 * (cape, size, metal) and world and chapter (the cut of the clothes). Nothing about the old character is read except its
 * name and universe, and those only as the seed: the same card always gets the same look, and each part has its own draw,
 * so changing one table below moves only that part. Creatures get no look here: the kit only makes people.
 * Pure: no DOM, no Math.random. Godot: the output is plain data; the same looks dress the same layer sheets there. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), CSV = path.join(ROOT, 'docs', 'original_roster.csv'), OUT = path.join(ROOT, 'js', 'original_looks_data.js');
global.window = global;
require(path.join(ROOT, 'js', 'lpc_kit_data.js'));
const KIT = global.AVLpcKit;

/* THE SWITCH. true: a card with a look below is drawn with it, in battle and in menus (js/original_looks.js).
 * false: the game draws every card as before and this data is only carried. */
const ENABLED = false;

const w = s => s.trim().split(/\s+/);
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- tables: a word repeated is drawn that much more often --------------------------------------------------------
// class: what it carries. `gun`, `blade`, `shot` are used instead when one of the fighter's moves has that element.
const WEAPONS = {
  FIGHTER: { any: 'none none none none none club mace axe spear dualmace dualaxe', gun: 'none pistol', blade: 'none scimitar longsword' },
  SWORDSMAN: { any: 'longsword longsword katana katana rapier scimitar knight duallongsword dualkatana dualscimitar rapierdagger', gun: 'gunsword gunsword longsword' },
  MAGE: { any: 'staff staff crystal crystal wand wand tome tome', blade: 'staff wand energysword' },
  HEALER: { any: 'staff staff wand wand tome crystal none', gun: 'wand pistol' },
  RANGER: { any: 'bow bow crossbow crossbow slingshot boomerang pistol', gun: 'pistol pistol dualpistol dualpistol crossbow', blade: 'bow boomerang gunsword' },
  ASSASSIN: { any: 'dagger dagger dualdagger dualdagger katana scimitar none boomerang rapierdagger', gun: 'pistol dagger dualpistol', shot: 'dagger boomerang crossbow slingshot' },
  TANK: { any: 'knight knight mace mace axe club spear none', gun: 'knight pistol mace' },
  SUMMONER: { any: 'tome tome crystal crystal staff wand none', blade: 'tome staff scythe' },
  TACTICIAN: { any: 'rapier rapier tome spear wand crossbow gunsword pistol', gun: 'pistol pistol gunsword dualpistol' },
  MONSTROSITY: { any: 'none none none club club axe dualaxe scythe trident mace', gun: 'none club', blade: 'scythe scimitar dualscimitar none' },
};
// element: a weapon it suits, tried once in four when the class allows that weapon at all
const ELEMENT_WEAPON = { WATER: 'trident', DEATH: 'scythe', ROT: 'scythe', ENERGY: 'energysword', ELECTRIC: 'energysword', EARTH: 'club', NATURE: 'staff', PSYCHIC: 'crystal', TIME: 'tome', DRACONIC: 'spear' };
// class: how heavily it dresses. Each world's clothes are sorted into these weights below.
const WEIGHT = { FIGHTER: 'light light plain', SWORDSMAN: 'plain plain armour light', MAGE: 'robes robes plain', HEALER: 'robes robes plain', RANGER: 'plain plain light', ASSASSIN: 'light plain plain',
  TANK: 'armour armour armour plain', SUMMONER: 'robes plain plain', TACTICIAN: 'plain plain robes', MONSTROSITY: 'light light plain armour' };
// world: the cut of its clothes. torso lists are per weight; the rest are shared.
const WORLDS = {
  Siegelings: { // the first world's old cast: tribes, crews and beasts
    torso: { light: 'vest scarfvest warrior tee', plain: 'shirt leather vest gi warrior scarfvest', robes: 'robe haori gi scarfvest', armour: 'leather leather chainmail warrior' },
    legs: 'shorts shorts pantaloons pantaloons pants cuffed hakama', feet: 'shoes shoes boots', hands: 'none none none cuffs bracers gloves',
    headwear: 'none none none none headband headband bandana bandana wideband horns', cape: 'none none none none tattered cape',
    heads: 'orc boar rabbit lizard troll goblin dwarf', fancy: 4, skins: 'green fur_tan fur_brown fur_grey',
    neutral: 'tan brown white forest charcoal', metal: 'bronze copper iron brass',
  },
  'Magik & Curses': { // every spell has a price
    torso: { light: 'vest waistcoat shirt', plain: 'waistcoat buttoned coat shirt leather vest', robes: 'robe robe longcloak longcloak coat', armour: 'chainmail plate plate leather' },
    legs: 'pants pants pantaloons leggings cuffed', feet: 'boots boots shoes', hands: 'none none gloves cuffs bracers',
    headwear: 'none none none none hood hood wizard wizard musketeer horns eyepatch', cape: 'none none cape cape trimmed tattered',
    heads: 'elf elf vampire goblin dwarf stitched troll', fancy: 5, skins: 'lavender blue crimson',
    neutral: 'charcoal black navy purple gray maroon', metal: 'silver steel brass iron',
  },
  'Super City': { // heroes, villains and street fighters
    torso: { light: 'tee tee vest gi', plain: 'tee jacket hoodjacket buttoned shirt', robes: 'coat hoodjacket jacket buttoned', armour: 'plate jacket leather chainmail' },
    legs: 'cuffed cuffed pants pants leggings leggings shorts', feet: 'shoes shoes boots', hands: 'gloves gloves gloves none none cuffs bracers',
    headwear: 'none none none none none goggles goggles cap visor headband wideband catears wolfears', cape: 'none none none cape cape trimmed',
    heads: 'android robot alien lizard', fancy: 8, skins: 'steel gold blue lavender',
    neutral: 'charcoal gray navy white black', metal: 'steel silver gold ceramic',
  },
  Sinners: { // Celesto: break a Tenet and you are branded
    torso: { light: 'shirt vest waistcoat', plain: 'coat waistcoat buttoned shirt leather', robes: 'longcloak longcloak robe robe coat', armour: 'chainmail chainmail plate plate' },
    legs: 'pants pants pantaloons cuffed leggings', feet: 'boots boots shoes', hands: 'none none gloves gloves bracers cuffs',
    headwear: 'none none none none hood hood hood eyepatch horns', cape: 'none none tattered tattered cape trimmed',
    heads: 'skull zombie stitched vampire vampire', fancy: 5, skins: 'zombie_green pale_green crimson',
    neutral: 'black charcoal gray maroon white brown', metal: 'iron iron steel silver brass',
  },
  Rifters: { // crews who live between worlds
    torso: { light: 'tee vest tee leather', plain: 'jacket hoodjacket tee leather shirt', robes: 'coat coat hoodjacket longcloak', armour: 'plate leather chainmail jacket' },
    legs: 'cuffed cuffed pants pants leggings shorts', feet: 'boots boots shoes shoes', hands: 'gloves gloves none none bracers cuffs',
    headwear: 'none none none none none goggles goggles cap visor hood wideband', cape: 'none none none none tattered cape',
    heads: 'android android robot alien alien elf', fancy: 6, skins: 'lavender blue steel',
    neutral: 'charcoal gray black navy white teal', metal: 'steel ceramic silver iron',
  },
};
// chapter: what its people add to the world's wardrobe (drawn half the time)
const CHAPTERS = {
  Tideglass: { torso: 'coat vest shirt buttoned', legs: 'pantaloons pantaloons cuffed', headwear: 'bandana bandana pirate admiral none', cape: 'none none cape' }, // seafarers
  Gloamwood: { torso: 'gi haori leather vest', legs: 'hakama pants leggings', headwear: 'ninjaband ninjamask hood wideband none', cape: 'none none tattered' }, // runners and scouts
  Thirtyfield: { torso: 'plate chainmail leather', legs: 'plate pants', feet: 'plate boots', headwear: 'barbuta kettle chain winged plumed none none' }, // sworn knights
  'Crown Coliseum': { torso: 'warrior warrior plate leather', legs: 'shorts plate pantaloons', headwear: 'legion crusader plumed spiked none none', cape: 'cape trimmed none' }, // arena champions
  Blackscale: { torso: 'buttoned coat waistcoat', legs: 'pants cuffed', headwear: 'none none goggles musketeer', hands: 'gloves gloves cuffs' }, // dealers and makers
  Fangspire: { torso: 'leather warrior vest', legs: 'shorts pants', headwear: 'horns horns wolfears none', heads: 'goblin orc lizard troll boar', fancy: 2 }, // a kingdom of monsters
  'The Pinnacle': { torso: 'gi gi warrior vest tee', legs: 'pantaloons pants shorts', headwear: 'none none headband', hands: 'bracers cuffs none' }, // martial artists at the top
  Nexus: { torso: 'buttoned jacket waistcoat coat', legs: 'pants cuffed', headwear: 'none none cap eyepatch' }, // sharp dressers
  'Lower Districts': { torso: 'tee jacket vest hoodjacket', legs: 'cuffed shorts pants', headwear: 'none bandana cap headband' }, // street fighters
  'The Scour': { torso: 'plate chainmail chainmail longcloak', legs: 'plate pants', feet: 'plate boots', headwear: 'greathelm barbuta kettle crusader chain hound hood none', cape: 'tattered tattered none' }, // branded knights
  'The Ribs': { torso: 'robe longcloak plate', legs: 'pants plate', headwear: 'hood horns spiked none', heads: 'skull skull zombie vampire stitched', fancy: 2 }, // the dead and their court
  Longshade: { torso: 'haori haori gi robe', legs: 'hakama hakama pants', headwear: 'none none straw wideband' }, // night hunters
  Chainfield: { torso: 'jacket coat tee buttoned', legs: 'cuffed pants', headwear: 'none cap goggles hood' },
  Pardon: { torso: 'buttoned buttoned coat waistcoat', legs: 'pants cuffed', feet: 'shoes', headwear: 'none none none eyepatch' }, // suits and ties
  'The Register': { torso: 'buttoned waistcoat coat shirt', legs: 'pants cuffed', feet: 'shoes', headwear: 'none none none cap' }, // clerks
  'Idol Yard': { torso: 'warrior warrior robe plate', legs: 'shorts pantaloons plate', headwear: 'legion winged plumed horns none', cape: 'cape trimmed none' }, // broken gods
  'Gale High': { torso: 'buttoned jacket hoodjacket tee', legs: 'cuffed pants shorts', feet: 'shoes', headwear: 'none none none cap goggles' }, // school
  'Hayes Row': { torso: 'leather coat vest plate', legs: 'pants leggings pantaloons', headwear: 'goggles hood ranger none none' },
  'The Facility': { torso: 'coat plate jacket', legs: 'pants plate cuffed', headwear: 'visor visor goggles none', hands: 'gloves bracers' }, // guards and white coats
  'The Dock Gate': { torso: 'jacket leather vest', legs: 'pants cuffed', feet: 'boots', headwear: 'none cap hood', cape: 'cape cape none' }, // wall crews
};
// element: [clothes, hair it may tint, eyes]
const ELEMENTS = {
  FIRE: ['red orange maroon', 'redhead ginger', 'orange red'], ICE: ['white teal lavender', 'white platinum blue', 'blue gray'], WATER: ['blue teal navy', 'blue', 'blue green'],
  EARTH: ['brown tan forest', 'chestnut dark_brown', 'brown green'], WIND: ['green teal white', 'green platinum', 'green gray'], ELECTRIC: ['yellow blue navy', 'blonde blue', 'yellow blue'],
  LIGHT: ['white yellow tan', 'blonde platinum', 'yellow blue'], DARK: ['black purple charcoal', 'violet black', 'purple red'], PHYSICAL: ['gray red brown tan', 'black dark_brown', 'brown gray'],
  SWORD: ['gray navy white', 'gray black', 'gray blue'], GUN: ['charcoal brown tan', 'dark_brown black', 'gray brown'], RANGED: ['forest brown green', 'chestnut ginger', 'green brown'],
  PSYCHIC: ['purple pink lavender', 'purple pink', 'purple'], ENERGY: ['orange yellow teal', 'blonde ginger', 'orange yellow'], POISON: ['green purple', 'green violet', 'green purple'],
  ROT: ['forest brown maroon', 'gray dark_brown', 'yellow gray'], BLEED: ['maroon red black', 'redhead black', 'red'], DEATH: ['black gray white', 'white gray', 'gray red'],
  LIFE: ['green pink white', 'pink green', 'green'], TIME: ['navy tan lavender', 'platinum gray', 'gray yellow'], GRAVITY: ['purple navy charcoal', 'violet', 'purple blue'],
  SLEEP: ['lavender pink blue', 'purple pink', 'blue purple'], NATURE: ['forest green brown', 'green chestnut', 'green'], RECKLESS: ['orange red yellow', 'ginger redhead', 'orange red'],
  DRACONIC: ['maroon forest purple', 'redhead violet', 'yellow red'],
};
const NATURAL_HAIR = w('black black black dark_brown dark_brown chestnut chestnut ginger blonde blonde redhead gray'), OLD_HAIR = w('white gray gray platinum');
const NATURAL_SKIN = w('light amber olive taupe bronze brown black');
const HUMAN_HEADS = w('human human human human human young young elder'), BEARDED_HEADS = w('bearded bearded sage');
const HAIR = { // santa and other joke parts are left out on purpose
  any: w('spiked messy parted buzzcut curly afro short curtains swoop sidebangs oneeye flattop twists cornrows natural dreads topknot samurai tiedtail cowlick superspikes none'),
  long: w('bob ponytail braid highpony long wavy idol page bigcurls longdreads bun halfup giantpony lob longmessy longcurls wildcurls sidebraid flowing xlong xlongwavy'),
};
const BUILDS = { FIGHTER: 'buff buff average hulking', SWORDSMAN: 'average average lean buff', MAGE: 'lean lean average chubby', HEALER: 'average lean chubby round', RANGER: 'lean lean average', ASSASSIN: 'lean lean lean average',
  TANK: 'hulking hulking buff round chubby', SUMMONER: 'average lean chubby round', TACTICIAN: 'average lean average buff', MONSTROSITY: 'hulking hulking buff round chubby' };
const HEIGHTS = { FIGHTER: 'average average tall short', SWORDSMAN: 'average average tall', MAGE: 'average short tall average', HEALER: 'average short short tiny', RANGER: 'average average tall short', ASSASSIN: 'average short short average',
  TANK: 'tall tall average giant', SUMMONER: 'average short tiny tall', TACTICIAN: 'average tall average', MONSTROSITY: 'tall giant giant average' };
// first names that read as a woman's in the worlds whose names are people's names; everyone else is dealt a body
const HER = new Set(w(`Mercy Delilah Salome Jezebel Magdalene Bathsheba Ruth Tabitha Lilith Naomi Vesper Temperance Chastity Grace Hester Patience Verity Constance Prudence Dinah
  Zephra Vexa Nyra Sybil Thessa Isra Zora Ravenna Tamsin Velda Xara Astra Circe Hexa Kestrel Lyra Nova Sable Kira Tess Nyx Mara Juno Rhea Tova Iris Sloane Wren Vera Skye Zuri`));
const HIS = new Set(w(`Cain Abel Judas Ezekiel Lazarus Solomon Gideon Malachi Amos Enoch Barabbas Tobias Ezra Thaddeus Silas Obadiah Jericho Saul Micah Absalom
  Morrik Kasimir Draven Malakai Corvus Lazlo Oberon Ulric Yorrick Dorian Jorah Kade Jax Zane Ryker Dax Orion Cole Axel Cade Knox Bram Finn Drex Colt Talon Hale Blaise`));

/* Looks we will not hand out: each is a well-known character's whole silhouette (hair, colour, outfit and weapon together).
 * No look is built from an old character, so these only stop chance from landing on one. A hit is redrawn. */
const sword = L => /sword|katana|scimitar|rapier|knight/.test(L.weapon), is = (v, list) => list.split(' ').includes(v);
const TOO_CLOSE = [
  ['straw hat, red top and shorts', L => L.headwear === 'straw' && is(L.colors.torso, 'red maroon orange') && L.legs === 'shorts'],
  ['orange gi and black spikes', L => L.torso === 'gi' && is(L.colors.torso, 'orange red') && is(L.hair, 'spiked superspikes messy cowlick') && L.colors.hair === 'black'],
  ['golden great spikes in a gi', L => L.hair === 'superspikes' && L.torso === 'gi'],
  ['blond spikes in orange', L => is(L.hair, 'spiked superspikes messy') && L.colors.hair === 'blonde' && is(L.colors.torso, 'orange')],
  ['blond spikes and a ninja band', L => is(L.headwear, 'ninjaband headband') && L.colors.hair === 'blonde' && is(L.hair, 'spiked superspikes messy')],
  ['green hair and two katana', L => L.colors.hair === 'green' && L.weapon === 'dualkatana'],
  ['orange spikes, black robes and a great sword', L => is(L.colors.hair, 'ginger redhead') && is(L.hair, 'spiked superspikes messy') && is(L.torso, 'haori longcloak robe gi') && L.colors.torso === 'black' && sword(L)],
  ['white spikes in a dark jacket, bare hands', L => is(L.colors.hair, 'white platinum') && is(L.hair, 'spiked superspikes messy') && is(L.torso, 'jacket buttoned hoodjacket') && is(L.colors.torso, 'black navy charcoal')],
  ['green haori, red hair and a katana', L => L.torso === 'haori' && is(L.colors.torso, 'green forest teal') && is(L.colors.hair, 'redhead ginger chestnut') && /katana/.test(L.weapon)],
  ['green curls in a green suit', L => L.colors.hair === 'green' && is(L.colors.torso, 'green teal forest') && is(L.hair, 'messy curly spiked natural')],
  ['bald in yellow with a cape', L => L.hair === 'none' && L.headwear === 'none' && L.colors.torso === 'yellow' && L.cape !== 'none'],
  ['red coat and blond hair', L => is(L.torso, 'coat longcloak') && is(L.colors.torso, 'red maroon') && L.colors.hair === 'blonde'],
  ['pink spikes and a scarfed vest', L => L.colors.hair === 'pink' && is(L.hair, 'spiked messy superspikes') && is(L.torso, 'vest scarfvest waistcoat')],
  ['green tunic, blond hair and a blade or bow', L => is(L.colors.torso, 'green forest') && L.colors.hair === 'blonde' && is(L.headwear, 'ranger hood none') && (sword(L) || L.weapon === 'bow') && is(L.head, 'elf human young')],
  ['bald, bearded and two blades or an axe', L => L.hair === 'none' && L.head === 'bearded' && is(L.weapon, 'axe dualaxe dualscimitar')],
  ['long white hair, a red or black coat and a sword', L => is(L.colors.hair, 'white platinum') && is(L.hair, 'long xlong flowing xlongwavy longmessy') && is(L.torso, 'coat longcloak haori') && is(L.colors.torso, 'red maroon black') && sword(L)],
  ['all in black with two longswords', L => is(L.torso, 'coat longcloak') && L.colors.torso === 'black' && L.colors.hair === 'black' && L.weapon === 'duallongsword'],
  ['red cap, blue jacket and black hair', L => L.headwear === 'cap' && is(L.colors.headwear, 'red white') && is(L.colors.torso, 'blue navy red') && is(L.colors.hair, 'black dark_brown')],
  ['pirate hat, red coat and a hook-straight scimitar', L => L.headwear === 'pirate' && is(L.torso, 'coat') && is(L.colors.torso, 'red maroon') && L.weapon === 'scimitar'],
  ['pink bob in red', L => L.colors.hair === 'pink' && is(L.hair, 'bob short lob') && is(L.colors.torso, 'red maroon')],
  ['black longcloak with a red cape', L => L.torso === 'longcloak' && L.colors.torso === 'black' && L.cape !== 'none' && L.colors.cape === 'red'],
  ['blond twin pistols in a red coat', L => L.weapon === 'dualpistol' && is(L.colors.torso, 'red') && L.torso === 'coat'],
];

// ---- the roster -----------------------------------------------------------------------------------------------------
function readCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const roster = readCsv(fs.readFileSync(CSV, 'utf8'));
const optionOf = (part, id) => KIT.options[part].find(o => o.id === id) || {};
const materialOf = (part, id) => (KIT.materials[part] || {})[id] || 'cloth';

/** One fighter's look. `turn` is 0 unless an earlier draw was taken or too close; then every part is drawn again. */
function lookOf(r, turn) {
  const id = `${r.baseline}|${r.baselineUniverse}`;
  // each part has its own stream, so a change to one table leaves the other parts of every fighter alone
  const draw = part => { const R = rng(hash(`${id}|${part}|${turn}`)); return { R, pick: l => { const a = Array.isArray(l) ? l : w(l); return a[Math.floor(R() * a.length)]; }, chance: p => R() < p }; };
  const W = WORLDS[r.world], C = CHAPTERS[r.chapter] || {}, tier = +r.tier, boss = r.role === 'BOSS' || r.boss === 'yes', grand = boss || tier >= 8;
  const els = [r.ultimateEl, r.specialEl, r.basicEl], main = ELEMENTS[els[0]], second = ELEMENTS[els.find(e => e !== els[0]) || els[0]];
  // where the chapter has its own list for a part it is used half the time, otherwise the world's
  const from = (part, d) => (C[part] && d.chance(0.5) ? C[part] : W[part]);
  const L = { colors: {} };

  let d = draw('body');
  const first = r.name.split(' ')[0];
  L.body = HER.has(first) ? 'female' : HIS.has(first) ? 'male' : d.pick('male female');
  L.build = d.pick(BUILDS[r.cls]); L.height = d.pick(HEIGHTS[r.cls]);
  if (boss && L.height !== 'giant' && d.chance(0.5)) L.height = L.height === 'tall' ? 'giant' : 'tall';
  if (tier <= 2 && L.height === 'giant') L.height = 'tall';

  d = draw('head');
  const fancy = r.cls === 'MONSTROSITY' ? 1.25 : C.fancy || W.fancy; // one in `fancy` is not human; a Monstrosity nearly always
  L.head = d.chance(1 / fancy) ? d.pick(C.heads || W.heads) : L.body === 'male' && d.chance(0.22) ? d.pick(BEARDED_HEADS) : d.pick(HUMAN_HEADS);
  if (L.body === 'female' && L.head === 'dwarf') L.head = 'elf'; // the dwarf head is bearded
  const set = optionOf('head', L.head).skin, strange = r.cls === 'MONSTROSITY' ? 0.4 : 0.04;
  L.colors.skin = set && d.chance(0.7) ? set : d.chance(strange) ? d.pick(W.skins) : set || d.pick(NATURAL_SKIN);
  if (set && !KIT.swatches.body[L.colors.skin]) L.colors.skin = set;
  L.colors.eye = d.chance(0.6) ? d.pick(main[2]) : d.pick(Object.keys(KIT.swatches.eye));

  d = draw('hair');
  const longer = L.body === 'female' ? 0.75 : 0.2;
  L.hair = d.chance(longer) ? d.pick(HAIR.long) : d.pick(HAIR.any);
  if (is(L.head, 'skull robot') || (is(L.head, 'lizard boar') && d.chance(0.7))) L.hair = 'none';
  L.colors.hair = is(L.head, 'elder sage') ? d.pick(OLD_HAIR) : d.chance(0.3) ? d.pick(main[1]) : d.pick(NATURAL_HAIR);

  d = draw('weapon');
  const table = WEAPONS[r.cls], want = els.includes('GUN') && table.gun ? table.gun : els.includes('SWORD') && table.blade ? table.blade : els.includes('RANGED') && table.shot ? table.shot : table.any;
  L.weapon = d.pick(want);
  const suited = ELEMENT_WEAPON[els[0]];
  if (suited && want === table.any && d.chance(0.25) && Object.values(table).some(l => w(l).includes(suited) || is(r.cls, 'MAGE SUMMONER SWORDSMAN MONSTROSITY TANK'))) {
    const fits = { trident: 'TANK MONSTROSITY FIGHTER SWORDSMAN TACTICIAN', scythe: 'MAGE SUMMONER MONSTROSITY ASSASSIN', energysword: 'SWORDSMAN ASSASSIN TACTICIAN', club: 'FIGHTER TANK MONSTROSITY', staff: 'MAGE HEALER SUMMONER', crystal: 'MAGE HEALER SUMMONER', tome: 'MAGE HEALER SUMMONER TACTICIAN', spear: 'TANK FIGHTER SWORDSMAN TACTICIAN MONSTROSITY' }[suited];
    if (is(r.cls, fits)) L.weapon = suited;
  }
  const styles = KIT.styles[L.weapon] || KIT.grips;
  L.grip = styles[styles.length > 1 && d.chance(0.25) ? 1 : 0].id;

  d = draw('dress');
  const weight = d.pick(WEIGHT[r.cls]);
  L.torso = C.torso && d.chance(0.5) ? d.pick(C.torso) : d.pick(W.torso[weight]);
  if (weight !== 'armour' && is(L.torso, 'plate chainmail') && !is(r.cls, 'TANK SWORDSMAN FIGHTER MONSTROSITY TACTICIAN')) L.torso = d.pick(W.torso[weight]); // no plate on a healer
  L.legs = L.torso === 'plate' && d.chance(0.7) ? 'plate' : d.pick(from('legs', d));
  if (L.legs === 'plate' && !is(L.torso, 'plate chainmail')) L.legs = 'pants';
  L.feet = L.legs === 'plate' ? 'plate' : d.pick(from('feet', d));
  if (L.feet === 'plate' && L.legs !== 'plate') L.feet = 'boots';
  L.hands = L.torso === 'plate' ? d.pick('bracers bracers gloves') : d.pick(from('hands', d));

  d = draw('headwear');
  L.headwear = d.pick(from('headwear', d));
  const helm = materialOf('headwear', L.headwear) === 'metal';
  if (helm && !is(L.torso, 'plate chainmail leather warrior')) L.headwear = 'none'; // a helm goes with armour
  if (L.headwear === 'wizard' && !is(r.cls, 'MAGE HEALER SUMMONER')) L.headwear = 'hood';
  if (L.headwear === 'none' && L.hair === 'none' && L.head === 'human' && d.chance(0.6)) L.headwear = d.pick('headband bandana hood');

  d = draw('cape');
  L.cape = d.pick(from('cape', d));
  if (L.cape === 'none' && grand && d.chance(0.45)) L.cape = d.pick('cape trimmed tattered');
  if (L.cape !== 'none' && tier <= 3 && !boss && d.chance(0.7)) L.cape = 'none';
  if (is(L.torso, 'longcloak') && L.cape !== 'none' && d.chance(0.6)) L.cape = 'none';

  d = draw('colour');
  const metal = tier >= 9 ? 'gold gold silver ceramic' : tier >= 6 ? `silver brass ${W.metal}` : W.metal;
  const paint = (part, cloth) => { const m = materialOf(part, L[part]); L.colors[part] = m === 'metal' ? d.pick(metal) : cloth; };
  const mainCloth = d.pick(main[0]), accent = d.pick(second[0]), plain = d.pick(W.neutral), plain2 = d.pick(W.neutral);
  paint('torso', d.chance(0.8) ? mainCloth : plain);
  if (L.headwear !== 'none' && KIT.materials.headwear[L.headwear]) paint('headwear', d.chance(0.5) ? accent : mainCloth);
  if (L.cape !== 'none') paint('cape', accent !== L.colors.torso && d.chance(0.6) ? accent : plain);
  if (L.hands !== 'none') paint('hands', d.chance(0.5) ? plain : accent);
  paint('legs', d.chance(0.75) ? plain2 : accent);
  paint('feet', d.pick(`brown black charcoal tan ${plain}`));
  if (KIT.materials.weapon[L.weapon]) L.colors.weapon = accent; // a shield's field, a book's cover
  return L;
}

const signature = L => JSON.stringify([L.body, L.build, L.height, L.head, L.hair, L.headwear, L.torso, L.cape, L.hands, L.legs, L.feet, L.weapon, L.grip, Object.entries(L.colors).sort()]);
// what you would tell two fighters apart by at a glance: everything but build, height, eyes, grip and boots
const glance = L => [L.body, L.head, L.hair, L.headwear, L.torso, L.cape, L.legs, L.weapon, L.colors.skin, L.colors.hair, L.colors.torso, L.colors.legs].join('|');

const ORDER = ['body', 'build', 'height', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon', 'grip'];
function build() {
  const entries = {}, seen = new Set(), seenGlance = new Set(), redrawn = { taken: 0, close: 0 };
  for (const r of roster) {
    if (r.kind !== 'person') continue;
    if (!WORLDS[r.world] || !WEAPONS[r.cls]) throw Error(`no tables for ${r.name}: ${r.world} / ${r.cls}`);
    let L, turn = 0;
    for (; turn < 40; turn++) {
      L = lookOf(r, turn);
      if (TOO_CLOSE.some(([, test]) => test(L))) { redrawn.close++; continue; }
      if (seen.has(signature(L)) || seenGlance.has(glance(L))) { redrawn.taken++; continue; }
      break;
    }
    if (turn === 40) throw Error('no free look for ' + r.name);
    seen.add(signature(L)); seenGlance.add(glance(L));
    const { colors, ...parts } = L, look = {};
    for (const k of ORDER) look[k] = parts[k];
    look.colors = colors;
    entries[`${r.baseline}|${r.baselineUniverse}`] = { name: r.name, cls: r.cls, look };
  }
  return { entries, redrawn };
}

/** Every part and colour of a look exists in the kit. */
function problemsOf(key, L) {
  const out = [], bad = (what, v) => out.push(`${key}: unknown ${what} "${v}"`);
  if (!KIT.bodies.some(b => b.id === L.body)) bad('body', L.body);
  if (!KIT.builds.some(b => b.id === L.build)) bad('build', L.build);
  if (!KIT.heights.some(b => b.id === L.height)) bad('height', L.height);
  for (const part of ['head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon']) if (!KIT.options[part].some(o => o.id === L[part])) bad(part, L[part]);
  if (!(KIT.styles[L.weapon] || KIT.grips).some(g => g.id === L.grip)) bad('grip', L.grip);
  const S = KIT.swatches;
  if (!S.body[L.colors.skin]) bad('skin', L.colors.skin);
  if (!S.eye[L.colors.eye]) bad('eye colour', L.colors.eye);
  if (!S.hair[L.colors.hair]) bad('hair colour', L.colors.hair);
  for (const part of ['headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon']) { const c = L.colors[part]; if (c != null && !S[materialOf(part, L[part])][c]) bad(`${part} colour (${materialOf(part, L[part])})`, c); }
  if (L.body === 'female' && is(L.head, 'bearded sage dwarf')) out.push(`${key}: a bearded head on a woman's body`);
  for (const [why, test] of TOO_CLOSE) if (test(L)) out.push(`${key}: too close to a known character (${why})`);
  return out;
}

const { entries, redrawn } = build();
const keys = Object.keys(entries);
const text = `/* Generated by tools/build_original_looks.js from docs/original_roster.csv. Do not edit by hand.
 * An original look for every person in the original roster, made of sprite-builder parts (LPC art, see assets/lpc/kit/CREDITS.csv).
 * Keyed like the roster: "<old card name>|<old universe>"; \`name\` is the fighter's new name. Creatures have no entry.
 * \`enabled\` is the switch (ENABLED in the tool): when true, js/original_looks.js draws these in place of the old card art.
 * Pure data. Godot: load as a Dictionary; each look dresses the same layer sheets. */
(function (root) {
  const data = { enabled: ${ENABLED}, looks: {
${keys.map(k => `${JSON.stringify(k)}:${JSON.stringify(entries[k])}`).join(',\n')}
  } };
  root.AVOriginalLooks = data;
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
})(typeof window !== 'undefined' ? window : globalThis);
`;

const problems = keys.flatMap(k => problemsOf(k, entries[k].look));
const people = roster.filter(r => r.kind === 'person');
for (const r of people) if (!entries[`${r.baseline}|${r.baselineUniverse}`]) problems.push(`${r.name}: a person without a look`);
if (new Set(keys.map(k => signature(entries[k].look))).size !== keys.length) problems.push('two fighters share a look');
if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) problems.push('js/original_looks_data.js is stale: run node tools/build_original_looks.js'); }
else if (!problems.length) fs.writeFileSync(OUT, text);

if (process.argv.includes('--stats')) {
  for (const part of ['body', 'build', 'height', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon']) {
    const n = {}; for (const k of keys) n[entries[k].look[part]] = (n[entries[k].look[part]] || 0) + 1;
    console.log(part.padEnd(9), Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
    const unused = (part === 'body' ? KIT.bodies : part === 'build' ? KIT.builds : part === 'height' ? KIT.heights : KIT.options[part]).map(o => o.id).filter(i => !n[i]);
    if (unused.length) console.log('          not used:', unused.join(', '));
  }
}
console.log(`${keys.length} looks for ${people.length} people (${roster.length - people.length} creatures have none). All ${new Set(keys.map(k => glance(entries[k].look))).size} differ at a glance; ` +
  `${redrawn.taken} redrawn because the look was taken, ${redrawn.close} because it was too close to a known character. Switch: ${ENABLED ? 'on' : 'off'}.`);
if (problems.length) { console.error(problems.slice(0, 40).join('\n')); console.error(`${problems.length} problem(s)`); process.exit(1);
}
