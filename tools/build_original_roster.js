#!/usr/bin/env node
/* Turns every borrowed fighter card into an original one (plan: docs/ORIGINAL_WORLDS.md).
 *   node tools/build_original_roster.js           write docs/original_roster.csv and js/original_roster_data.js
 *   node tools/build_original_roster.js --check   fail if the file is stale or a rule below is broken
 * Everyday words such as King and Lord are allowed; see oldWords.
 * Kept from the old card: class, elements, stats, tier, affinities, enhancer type, where it appears. New: world, chapter, name,
 * trait and all four move names. Each old universe becomes one chapter and keeps its Tale, Dungeon, boss, missions and raid;
 * --check proves every fighter those name has a replacement. The game loads js/original_roster_data.js (names, move names,
 * world and chapter; AVEngine.applyOriginalRoster) and still ignores the new traits: see docs/ORIGINAL_ROSTER_SWITCH.md.
 * The same card always gets the same draw, so names stay put unless the word lists or the card list change. Put names you
 * have chosen by hand in KEEP ({ 'old name|universe': 'New Name' }). */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'docs', 'original_roster.csv'), DATA = path.join(ROOT, 'js', 'original_roster_data.js');
global.window = global;
for (const f of ['data', 'vs_data', 'siegeling_data', 'siegelings', 'traits', 'engine', 'universe_progression', 'scenario_data', 'scenario_quests', 'missions']) require(path.join(ROOT, 'js', f));
const KEEP = {};
const w = s => s.trim().split(/\s+/);
// old universe: [chapter, its boss]. The first chapter of each world is where it opens and holds the world's own boss.
const CHAPTERS = {
  Pokemon: ['Wildlands', 'The Umbral'], 'One Piece': ['Tideglass', 'Dame Cressida'], Naruto: ['Gloamwood', 'Siegelord Vareth'], // Siegelings (the world): Lands and Siege-mode bosses from docs/SIEGELINGS_LORE.md (which goes where is a draft; 'The Umbral' is its Umbral Titan, shortened to pass the name check below)
  'Jujutsu Kaisen': ['Veris', 'Vorath the Cursed'], 'Fairy Tail': ['Lucrocose', 'Mordane'], 'Black Clover': ['The Scar', 'Vexmaw'], '7ds': ['Thirtyfield', 'Sir Halewyn'],
  Fate: ['Crown Coliseum', 'Ozrith'], 'That Time I Got Reincarnated as a Slime': ['Fangspire', 'King Glorp'], 'Full Metal Alchemist': ['Blackscale', 'The Dealer'],
  'One Punch Man': ['The Fringe', 'Megaton Brund'], 'My Hero Academia': ['Haven', 'Copycat Prime'], 'Dragon Ball Z': ['The Pinnacle', 'Auric'], Persona: ['Nexus', 'Maestro Vant'], 'YuYu Hakusho': ['Lower Districts', 'Bastion Crull'],
  Souls: ['The Scour', 'King Gaspar'], 'Demon Slayer': ['Longshade', 'The Snuffer'], Overlord: ['The Ribs', 'Lord Marrow'], 'Soul Eater': ['Chainfield', 'Shiverskin'], Chainsawman: ['Pardon', 'Madame Leash'],
  'Death Note': ['The Register', 'Mister Ink'], 'God Of War': ['Idol Yard', 'Skyfather Orn'],
  Bleach: ['Gale High', 'Voidwright'], 'League Of Legends': ['Hayes Row', 'The Gulper'], 'Solo Leveling': ['The Facility', 'The Marble King'], 'Attack On Titan': ['The Dock Gate', 'The Strider'], Digimon: ['The New Site', 'Overgrowth'],
  // no portal of their own: their fighters join the chapter named here
  'The Eminence in Shadow': 'Solo Leveling', 'Katekyo Hitman Reborn': 'Fairy Tail', Unbound: 'Persona', 'Crown Rift Slayers': 'Bleach', 'Crown Rift Awakening': 'Overlord',
};
const chapterOf = u => (typeof CHAPTERS[u] === 'string' ? CHAPTERS[CHAPTERS[u]] : CHAPTERS[u])[0];
// world: its two traits, and the classes that suit each. Everyone else is dealt whichever the world has fewer of.
const TRAITS = {
  Siegelings: { Bonded: ['SUMMONER', 'HEALER', 'RANGER', 'TACTICIAN'], 'Link Chain': ['MAGE', 'MONSTROSITY'] },
  'Magik & Curses': { Crescendo: ['MAGE', 'SUMMONER', 'HEALER'], Phases: ['FIGHTER', 'ASSASSIN', 'SWORDSMAN', 'MONSTROSITY'] },
  'Super City': { Rival: ['MAGE', 'RANGER', 'TACTICIAN', 'HEALER'], 'Last Stand': ['TANK', 'MONSTROSITY', 'SWORDSMAN'] },
  Sinners: { 'Final Hour': ['HEALER', 'TACTICIAN', 'MAGE', 'SUMMONER', 'RANGER'], Counterguard: ['TANK', 'FIGHTER', 'SWORDSMAN'] },
  Rifters: { 'Zero Point': ['ASSASSIN', 'SWORDSMAN', 'FIGHTER'], Reservoir: ['HEALER', 'MAGE', 'TANK', 'RANGER', 'SUMMONER', 'TACTICIAN'] },
};

// a: first parts, b: second parts, c: optional endings joined to b. beast: the same for creatures. join: what sits between a and b.
const WORLDS = {
  Siegelings: { // one invented word (the world was shown as Ele until the owner named it Siegelings)
    from: ['Pokemon', 'One Piece', 'Naruto'], beasts: ['Pokemon'], join: '',
    a: w('Jor Kor Zan Mak Dro Bru Gar Tor Vak Jun Ruk Zul Nak Kaz Mor Tar Dak Gor Hak Lun Oru Yan Rok Sha Kel Bal Var Mun Tek Raz'),
    b: w('gra zu dar goro kai tun moa rek vash bari dun zan ko nari grim tala rok shan bo mera'),
    beast: { join: '', a: w('Grum Thud Snag Brak Mung Chomp Kroo Skrit Glub Hork Rumb Zig Fang Bris Moss Tusk Drib Snar Wump Pook Krag Squill Burr Thorn Glim'),
      b: w('bok adon ox ara unga ling ador ik oth maw ursa ern ibble otter hide') },
    ult: w('Anchor Chain Hunt Stampede Oath Tether Fang Warpath'),
  },
  'Magik & Curses': { // a spellcaster's name and the curse they carry
    from: ['Jujutsu Kaisen', 'Fairy Tail', 'Black Clover', '7ds', 'Fate', 'That Time I Got Reincarnated as a Slime', 'Full Metal Alchemist', 'Katekyo Hitman Reborn'], join: ' ',
    a: w(`Morrik Zephra Vexa Kasimir Nyra Draven Sybil Orix Thessa Malakai Isra Corvus Rune Zora Ezrin Lazlo Oberon Quill Ravenna Silas Tamsin Ulric Velda
      Wyck Xara Yorrick Zev Astra Bael Circe Dorian Fable Gideon Hexa Ignis Jorah Kestrel Lyra`),
    b: w('Hex Grim Night Black Bone Witch Moon Raven Blood Spell Thorn Ash Cinder Dread Star Coven'), c: w('wood bane more craft veil mark locke wright shade fell'),
    ult: w('Hex Curse Grimoire Ritual Pentacle Coven Magik Omen'),
  },
  'Super City': { // code names
    from: ['My Hero Academia', 'One Punch Man', 'Dragon Ball Z', 'YuYu Hakusho', 'Persona', 'Unbound'], join: ' ',
    a: w(`Turbo Neon Atomic Sonic Mega Electric Rocket Cosmic Chrome Crimson Midnight Solar Hyper Diamond Thunder Laser Static Velvet Radical Golden Concrete Nitro Magnet
      Plasma Titanium Double Rapid Gamma Silver Infra`),
    b: w(`Bolt Jaguar Comet Knuckle Vandal Ace Rhino Siren Hammer Viper Dynamo Cannon Falcon Bruiser Mirage Brawler Phantom Wrecker Racer Cobra Rebel Bandit Uppercut Maverick
      Tempest Stinger Bulldozer Sentinel Ricochet Blitz`), c: [],
    ult: w('Skyline Headline Knockout Showdown Blackout Uptown Overdrive Spotlight'),
  },
  Sinners: { // a plain name and a sin, a sentence or a stain
    from: ['Souls', 'Demon Slayer', 'Overlord', 'Soul Eater', 'Chainsawman', 'Death Note', 'God Of War', 'Crown Rift Awakening'], join: ' ',
    a: w(`Cain Mercy Abel Delilah Judas Salome Ezekiel Jezebel Lazarus Magdalene Solomon Bathsheba Gideon Ruth Malachi Tabitha Amos Lilith Enoch Naomi Barabbas Vesper Tobias
      Temperance Ezra Chastity Thaddeus Grace Silas Hester Obadiah Patience Jericho Verity Saul Constance Micah Prudence Absalom Dinah`),
    b: w(`Vice Graves Wrath Ruin Crow Gallows Thorne Pyre Sorrow Vane Coffin Malice Ash Penance Slaughter Bones Creed Rot Mourn Hollow Scorn Blackwell Cross Nail Ember
      Debt Perdition Shame Rust Tithe`), c: [],
    ult: w('Sin Judgment Confession Gallows Penance Sermon Damnation Verdict'),
  },
  Rifters: { // short names and call signs
    from: ['Bleach', 'League Of Legends', 'Solo Leveling', 'Attack On Titan', 'Digimon', 'The Eminence in Shadow', 'Crown Rift Slayers'], beasts: ['Digimon'], join: ' ',
    a: w('Kade Jax Nova Zane Ryker Vale Lyra Dax Sable Kira Orion Tess Cole Nyx Rook Mara Zev Juno Axel Rhea Cade Tova Knox Iris Bram Sloane Finn Echo Drex Wren Colt Vera Talon Skye Hale Remy Blaise Zuri Ash Pike'),
    b: w('Null Rift Void Warp Gate Star Flux Edge Drift Shard Vector Break Fall Far Storm'), c: w('walker runner born strider hawk line breaker lock ward cutter'),
    beast: { join: '', a: w('Glitch Byte Volt Null Warp Pixel Static Flux Shard Hex Cyber Ion'), b: w('fang claw wing tail maw horn hound drake crab moth') },
    ult: w('Rift Breach Collapse Horizon Paradox Portal Singularity Rupture'),
  },
};
// Pairs the generator could make that already belong to someone.
const NOT_OURS = new Set(['Silver Falcon', 'Crimson Comet', 'Golden Cobra', 'Silver Phantom', 'Cosmic Ace', 'Atomic Betty', 'Electric Viper', 'Midnight Racer', 'Crimson Viper', 'Captain Falcon', 'Talon Storm', 'Solar Flare', 'Crimson Phantom', 'Judas Cross']);
// [flavour words, nouns] per element; a move is one of each, an Ultimate is a noun and the world's word.
const EL = {
  FIRE: ['Scorching Kindled Blazing Cinder Searing', 'Flare Kindling Blaze Furnace'], ICE: ['Frozen Hoarfrost Glacial Rime Biting', 'Icicle Frost Sleet Glacier'],
  WATER: ['Rushing Brine Rolling Flood Torrent', 'Ripple Current Breaker Undertow'], EARTH: ['Granite Buried Rugged Clay Boulder', 'Slab Quake Landslide Bedrock'],
  WIND: ['Howling Gusting Soaring Whistling Drifting', 'Gale Draft Squall Whirl'], ELECTRIC: ['Crackling Charged Sparking Live Forked', 'Jolt Arc Surge Thunderclap'],
  LIGHT: ['Gleaming Radiant Dazzling Clear Sunlit', 'Glint Beacon Halo Daybreak'], DARK: ['Shrouded Moonless Sunken Murky Lightless', 'Gloom Umbra Nightfall Shroud'],
  PHYSICAL: ['Heavy Swift Squared Crushing Rolling', 'Jab Hook Haymaker Tackle'], SWORD: ['Keen Crossing Drawn Tempered Whetted', 'Edge Slash Riposte Cleave'],
  GUN: ['Hollow Snap Loaded Ricochet Dead-Eye', 'Shot Volley Salvo Barrage'], RANGED: ['Arcing Long Feathered Marked Whirring', 'Arrow Dart Toss Volley'],
  PSYCHIC: ['Bending Waking Tilted Lucid Silent', 'Thought Hunch Trance Vision'], ENERGY: ['Pulsing Humming Overbright Coiled Bursting', 'Pulse Beam Discharge Flux'],
  POISON: ['Bitter Sickly Seeping Tainted Nettled', 'Venom Fume Draught Blight'], ROT: ['Withered Mouldering Crumbling Spoiled Wormy', 'Decay Canker Mildew Ruin'],
  BLEED: ['Jagged Barbed Ragged Raking Crimson', 'Gash Laceration Claw Thorn'], DEATH: ['Final Cold Mourning Tolling Hushed', 'Knell Requiem Epitaph Farewell'],
  LIFE: ['Verdant Tender Budding Waking Hearty', 'Bloom Breath Sapling Renewal'], TIME: ['Borrowed Rewound Overdue Ticking Lagging', 'Second Moment Interval Delay'],
  GRAVITY: ['Sinking Leaden Falling Weighted Crushing', 'Anchor Pull Plunge Collapse'], SLEEP: ['Drowsy Heavy-Lidded Lulling Pillowed Yawning', 'Lullaby Doze Dream Slumber'],
  NATURE: ['Tangled Mossy Thorned Leafy Rooted', 'Bramble Vine Briar Thicket'], RECKLESS: ['Headlong Wild Careless Breakneck Unchecked', 'Charge Rush Gamble Crash'],
  DRACONIC: ['Scaled Ancient Winged Horned Roaring', 'Fang Wyrm Wingbeat Roar'],
};
const ENH = ['Steady Hidden Second Sworn Patient Borrowed Quiet Stubborn Open Lasting', 'Stance Breath Vow Promise Guise Measure Habit Lesson Gift Turn'];

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const norm = s => s.normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, '').toLowerCase().trim();
const V = AVVS, OWN = new Set(['Siegelings']); // already ours (the card universe 'Siegelings'): kept as they are, in the world of the same name
const source = V.cards.filter(c => !OWN.has(c.u) && c.n !== 'Training Dummy');
// A new name may not reuse a borrowed name, or any one word of a borrowed character's name.
const oldNames = new Set(source.map(c => norm(c.n))), oldWords = new Set(source.flatMap(c => norm(c.n).split(/\s+/)).filter(x => x.length > 2 && !w('the and king lord grand prime cursed marble').includes(x)));
const oldMoves = new Set([...source.flatMap(c => [...c.m.map(m => m[0]), c.e?.[0] || '']), ...V.arms.map(a => a.n)].map(norm));
const taken = new Set(V.cards.filter(c => OWN.has(c.u)).map(c => norm(c.n)));
const clean = s => !norm(s).split(/\s+/).some(x => oldWords.has(x));
const worldOf = u => Object.keys(WORLDS).find(k => WORLDS[k].from.includes(u));

function build() {
  const rows = [], uses = {}, dealt = {};
  for (const c of source) {
    const id = `${c.n}|${c.u}`, world = worldOf(c.u), W = WORLDS[world], beast = !!W.beasts?.includes(c.u);
    if (!world) throw Error('no world for ' + c.u);
    const R = rng(hash(id)), pick = l => l[Math.floor(R() * l.length)];
    // the least-used first parts of the world come first, so no name crowds the list
    const first = l => { const free = l.filter(clean), low = Math.min(...free.map(x => uses[world + x] || 0)); return pick(free.filter(x => (uses[world + x] || 0) === low)); };
    const boss = bossOf.get(id), P = beast ? W.beast : W;
    let name = KEEP[id] || boss;
    for (let i = 0; !name; i++) {
      if (i > 500) throw Error('no name left for ' + id);
      const a = first(P.a), b = pick(P.b), n = a + P.join + b + (P.c?.length ? pick(P.c) : '');
      if (taken.has(norm(n)) || NOT_OURS.has(n) || !clean(n) || /([a-z])\1\1/i.test(n) || (P.c?.length && /(.{4,})\1/i.test(n))) continue;
      name = n; uses[world + a] = (uses[world + a] || 0) + 1;
    }
    taken.add(norm(name));
    const used = new Set(), move = make => { for (let i = 0; i < 300; i++) { const n = make(); if (!oldMoves.has(norm(n)) && !used.has(n)) { used.add(n); return n; } } throw Error('no move for ' + id); };
    const words = el => { if (!EL[el]) throw Error('no words for ' + el); return EL[el].map(w); };
    const moves = c.m.map((m, i) => move(() => { const [a, n] = words(m[2]); return i < 2 ? `${pick(a)} ${pick(n)}` : pick([`${pick(a)} ${pick(W.ult)}`, `${pick(W.ult)} ${pick(n)}`]); }));
    const enh = c.e ? move(() => ENH.map(l => pick(w(l))).join(' ')) : '';
    const suits = Object.entries(TRAITS[world]), n = t => dealt[t] || 0;
    const trait = (suits.find(([, l]) => l.includes(c.c)) || suits.slice().sort((a, b) => n(a[0]) - n(b[0]))[0])[0];
    dealt[trait] = n(trait) + 1;
    rows.push({ world, chapter: chapterOf(c.u), name, trait, boss: boss ? 'yes' : '', kind: beast ? 'creature' : 'person', cls: c.c, tier: c.t, role: c.d, hp: c.hp, atk: c.atk, def: c.def, spd: c.spd,
      basic: moves[0], basicEl: c.m[0][2], special: moves[1], specialEl: c.m[1][2], ultimate: moves[2], ultimateEl: c.m[2][2], enhancer: enh, enhancerType: c.e?.[1] || '', baseline: c.n, baselineUniverse: c.u });
  }
  return rows;
}
const P = AVUniverseProgression, bossOf = new Map(P.entries.map(e => [`${e.boss.card}|${e.name}`, CHAPTERS[e.name][1]]));
const rows = build(), cols = Object.keys(rows[0]), cell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v;
const csv = [cols.join(','), ...rows.map(r => cols.map(k => cell(r[k])).join(','))].join('\n') + '\n';
const names = rows.map(r => norm(r.name)), problems = [];
if (new Set(names).size !== rows.length) problems.push('two fighters share a name');
for (const r of rows) { if (oldNames.has(norm(r.name)) || !clean(r.name)) problems.push(`borrowed name: ${r.name}`); for (const k of ['basic', 'special', 'ultimate', 'enhancer']) if (oldMoves.has(norm(r[k])) && r[k]) problems.push(`borrowed move: ${r[k]}`); }
// Every fighter a Tale, Dungeon, boss, mission or raid asks for must have a replacement in the same chapter.
const has = new Set(rows.map(r => `${r.baseline}|${r.baselineUniverse}`)), count = { tales: 0, dungeons: 0, bosses: 0, missions: 0, rounds: 0, raids: 0 };
const need = (n, u, where) => { if (!has.has(`${n}|${u}`)) problems.push(`${where} (${u}) has no replacement for ${n}`); };
for (const e of P.entries) {
  count.bosses++; need(e.boss.card, e.name, 'boss');
  for (const k of ['tale', 'dungeon']) { count[k + 's']++; for (const c of e.towers[k]) need(c.n || c, e.name, k); }
}
count.abyssFloors = V.abyss.length;
// Abyss foes are found the way the game finds them (AVEngine.findCard); the game skips a name that has no card.
const unknown = new Set();
for (const f of V.abyss) {
  const cards = f.en.map(n => AVEngine.findCard(n) || (unknown.add(n), null)).filter(Boolean);
  if (!cards.length) problems.push(`Abyss floor ${f.f} has no fighter at all`);
  for (const c of cards) if (!OWN.has(c.u) && c.n !== 'Training Dummy') need(c.n, c.u, `Abyss floor ${f.f}`);
}
for (const u of AVMissions.universes()) for (const m of AVMissions.board(u).byId.values()) {
  count.missions++; count.rounds += m.rounds.length; if (m.raid) count.raids++;
  for (const f of m.rounds.flatMap(x => x.foes)) { const c = AVMissions.card(u, f); need(c?.n || f, c?.u || u, m.title); }
}
for (const [t, l] of Object.entries(TRAITS).flatMap(([, o]) => Object.entries(o))) if (!AVTraits.NEW_TRAITS[t] || !l.length) problems.push('unknown trait ' + t);
// What the game loads. Keys are the card's stable id, "old name|old universe"; nothing here changes a stat.
// worlds: old universe -> [world, chapter]. cards: id -> [name, basic, special, ultimate, enhancer, trait].
const data = { v: 1, worlds: Object.fromEntries(Object.keys(CHAPTERS).map(u => [u, [worldOf(u), chapterOf(u)]])),
  cards: Object.fromEntries(rows.map(r => [`${r.baseline}|${r.baselineUniverse}`, [r.name, r.basic, r.special, r.ultimate, r.enhancer, r.trait]])) };
if (Object.keys(data.cards).length !== rows.length) problems.push('two cards share a name and universe');
const js = `/* Generated by tools/build_original_roster.js from the plan in docs/ORIGINAL_WORLDS.md. Do not edit by hand.\n * Original names for every borrowed fighter card: applied to AVVS.cards by AVEngine.applyOriginalRoster (js/engine.js). */\n(typeof window !== "undefined" ? window : globalThis).AVOriginalRoster = ${JSON.stringify(data)};\n`;
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== csv) problems.push('docs/original_roster.csv is stale: run node tools/build_original_roster.js');
  if (!fs.existsSync(DATA) || fs.readFileSync(DATA, 'utf8') !== js) problems.push('js/original_roster_data.js is stale: run node tools/build_original_roster.js');
} else { fs.writeFileSync(OUT, csv); fs.writeFileSync(DATA, js); }
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
for (const k of Object.keys(WORLDS)) {
  const l = rows.filter(r => r.world === k), by = {}; for (const r of l) by[r.cls] = (by[r.cls] || 0) + 1;
  console.log(`${k}: ${l.length} · ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, n]) => c.slice(0, 4) + ' ' + n).join(' ')} · ${l.filter((_, i) => i % Math.floor(l.length / 7) === 3).map(r => r.name).join(', ')}`);
}
console.log(`${rows.length} fighters. References covered: ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', ')}.`);
if (unknown.size) console.log(`Abyss names with no card today, which the game already skips: ${unknown.size}.`);
const T = {}; for (const r of rows) T[r.trait] = (T[r.trait] || 0) + 1; console.log(T);
