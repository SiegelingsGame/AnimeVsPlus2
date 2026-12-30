#!/usr/bin/env node
/* Turns every borrowed fighter card into an original one (plan: docs/ORIGINAL_WORLDS.md).
 *   node tools/build_original_roster.js           write docs/original_roster.csv
 *   node tools/build_original_roster.js --check   fail if the file is stale or a rule below is broken
 * Kept from the old card: class, elements, stats, tier, affinities, enhancer type, where it appears. New: world, chapter, name,
 * trait and all four move names. Each old universe becomes one chapter and keeps its Tale, Dungeon, boss, missions and raid;
 * --check proves every fighter those name has a replacement. The game does not load the result yet.
 * The same card always gets the same draw, so names stay put unless the word lists or the card list change. Put names you
 * have chosen by hand in KEEP ({ 'old name|universe': 'New Name' }). */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'docs', 'original_roster.csv');
global.window = global;
for (const f of ['data', 'vs_data', 'siegeling_data', 'siegelings', 'traits', 'engine', 'universe_progression', 'scenario_data', 'scenario_quests', 'missions']) require(path.join(ROOT, 'js', f));
const KEEP = {};
const w = s => s.trim().split(/\s+/);
// old universe: [chapter, its boss]. The first chapter of each world is where it opens and holds the world's own boss.
const CHAPTERS = {
  Naruto: ['The Five Bells', 'Tolliver Fivebell'], 'Dragon Ball Z': ['Highring Plateau', 'Auric Vantongue'], 'YuYu Hakusho': ['The Undercard', 'Bastion Crull'],
  'One Punch Man': ['Knockout Row', 'Colossa Brund'], Fate: ['The Seven Corners', 'Ozrith the Collector'], '7ds': ['Oathfield', 'Sunmarshal Halewyn'],
  Persona: ['The Late Show', 'Maestro Vant'], 'My Hero Academia': ['Understudy Academy', 'Mister Everyrole'], 'Solo Leveling': ['Stagedoor Gates', 'The Marble Audience'],
  'Jujutsu Kaisen': ['The Hexline', 'Quillfang Asho'], 'Fairy Tail': ['The Rowdy House', 'Mourncroft Bly'], 'League Of Legends': ['Three Lane Park', 'The Gulper Below'],
  'One Piece': ['The Mail Islands', 'The Overdue Notice'], 'Death Note': ['The Ledger Office', 'Inkblot Mumm'], 'Full Metal Alchemist': ['The Exchange', 'The Blank Clerk'],
  'Attack On Titan': ['Highwater Wall', 'The Long Strider'], 'God Of War': ['Thunderhead Steps', 'Skyfather Orn'], Souls: ['The Banked Fires', 'Emberlord Gaspar'],
  Pokemon: ['Copperleaf Trail', 'The Rootmother'], Digimon: ['Packet Woods', 'Overgrowth Engine'], 'That Time I Got Reincarnated as a Slime': ['Puddle Commons', 'Dewdrop Sovereign'], 'Black Clover': ['The Clearing Guilds', 'Vexmaw'],
  'Demon Slayer': ['The Lamp Road', 'The Snuffer'], Bleach: ['Palesand', 'Aurelius Voidwright'], 'Soul Eater': ['Crooked Moon School', 'Shiverskin'], Chainsawman: ['The Bargain Bureau', 'Madame Leash'],
  Overlord: ['The Hollow Throne', 'Bonelord Emeritus'],
  // no portal of their own: their fighters join the chapter named here
  'The Eminence in Shadow': 'Solo Leveling', 'Katekyo Hitman Reborn': 'Fairy Tail', Unbound: 'Persona', 'Crown Rift Slayers': 'Bleach', 'Crown Rift Awakening': 'Overlord',
};
const chapterOf = u => (typeof CHAPTERS[u] === 'string' ? CHAPTERS[CHAPTERS[u]] : CHAPTERS[u])[0];
// world: its two traits, and the classes that suit each. Everyone else is dealt whichever the world has fewer of.
const TRAITS = {
  Bellcourt: { Rival: ['MAGE', 'RANGER', 'TACTICIAN', 'HEALER'], 'Last Stand': ['TANK', 'MONSTROSITY', 'SWORDSMAN'] },
  Encore: { Crescendo: ['MAGE', 'SUMMONER', 'HEALER'], Phases: ['FIGHTER', 'ASSASSIN', 'SWORDSMAN', 'MONSTROSITY'] },
  'The Late Round': { 'Final Hour': ['HEALER', 'TACTICIAN', 'MAGE', 'SUMMONER', 'RANGER'], Counterguard: ['TANK', 'FIGHTER', 'SWORDSMAN'] },
  'Verdant Reach': { Bonded: ['SUMMONER', 'HEALER', 'RANGER', 'TACTICIAN'], 'Link Chain': ['MAGE', 'MONSTROSITY'] },
  'The Lamp Road': { 'Zero Point': ['ASSASSIN', 'SWORDSMAN', 'FIGHTER'], Reservoir: ['HEALER', 'MAGE', 'TANK', 'RANGER', 'SUMMONER', 'TACTICIAN'] },
};

const WORLDS = {
  Bellcourt: {
    from: ['Naruto', 'Dragon Ball Z', 'YuYu Hakusho', 'One Punch Man', 'Fate', '7ds'],
    given: w(`Tam Pella Orrin Wick Hester Dunstan Marnie Corbin Tilda Osric Bettan Jory Lettice Garrick Nessa Hobb Alder Prue Wendell Imke
      Rafferty Sorrel Dace Mabry Thessaly Colm Odette Barnaby Greer Lonan Tibb Ansel Maud Rourke Elspeth Fenwick Gilda Haskel Isolde Joss
      Keir Linnet Merrick Nell Oswin Petra Quill Rosamund Silas Tansy Ulric Verity Wystan Yarrow Aldous Blythe Cedany Drustan Effie Fergus
      Gwenna Hale Idony Jessamy Kester Lorcan Mirabel Niall Orla Piers`),
    front: w('Bell Red Chalk Copper Iron Gate Oak Drum Rope Ring Stone Bright Hard Fair Long Quick Stout Bold Brass Cord'),
    back: w('ward wright man field foot strike hand well hollow bridge croft lock gate mark bourne ridge fall stead ham wick'),
    ult: w('Bell Champion Ring Crowd Challenger Oath Round Count'),
  },
  Encore: {
    from: ['Persona', 'My Hero Academia', 'Solo Leveling', 'Jujutsu Kaisen', 'Fairy Tail', 'League Of Legends', 'The Eminence in Shadow', 'Katekyo Hitman Reborn', 'Unbound'],
    given: w(`Zadie Lux Cass Remy Ivo Juno Dez Mika Orlo Vesper Nico Tatum Bex Cleo Roman Sable Ozzy Pixie Dante Wren Kit Marlow Indigo Rhea
      Jett Lola Milo Noor Piper Rocco Saskia Theo Uma Viggo Xanthe Yaz Zeke Aria Blaise Coco Dario Esme Felix Gigi Hugo Inez Jules Kira
      Leif Margo Nadia Otto Paz Quincy Roxana Stellan Tova Ursa Vance Willa Zola Bram Calliope Dov Ember Fitz Goldie Haze`),
    front: w('Neon Velvet Static Echo Glass Silver Chorus Tempo Night Spot Mirror Studio Vinyl Loud Low High Double Slow Bright Wire'),
    back: w('line light step beat wave drop side fade tone key reel cut break note glow stage croft well man field'),
    ult: w('Encore Curtain Spotlight Chorus Crescendo Overture Applause Finale'),
  },
  'The Late Round': {
    from: ['One Piece', 'Death Note', 'Full Metal Alchemist', 'Attack On Titan', 'God Of War', 'Souls'],
    given: w(`Percival Agnes Horatio Winifred Cornelius Dorothea Ebenezer Philippa Barnabas Henrietta Ignatius Josephine Lemuel Constance
      Mortimer Prudence Obadiah Temperance Phineas Ursuline Reginald Violetta Septimus Wilhelmina Thaddeus Adelaide Augustin Beatrix Bartholomew
      Clementine Cuthbert Delphine Digory Eudora Erasmus Florence Fitzroy Georgiana Gideon Harriet Humphrey Isadora Jasper Jemima Kenelm Lavinia
      Leopold Millicent Magnus Nerissa Nathaniel Octavia Osbert Perpetua Quentin Rowena Rupert Seraphina Silvanus Tabitha Tobias Ulysses Venetia
      Warwick Zachary Zenobia Ambrose Cordelia Crispin Hepzibah`),
    front: w('Penny Tide Clock Salt Anchor Post Quay Wax Seal Harbor Lantern Tick Mast Drift Fog Gull Sand Reef Pewter Letter'),
    back: w('worth wharf bell hand turner side well ferry man low more combe ley ford stock mooring gate brook land wick'),
    ult: w('Hour Tide Midnight Deadline Pendulum Postmark Voyage Chime'),
  },
  'Verdant Reach': {
    from: ['Pokemon', 'Digimon', 'That Time I Got Reincarnated as a Slime', 'Black Clover'], beasts: ['Pokemon', 'Digimon'],
    given: w(`Bracken Ferna Rowan Hazel Moss Juniper Ash Clover Heath Ivy Reed Laurel Birch Willow Thorn Myrtle Linden Poppy Cedar Aspen Sage
      Bramble Fennel Dahlia Basil Marigold Elder Primrose Hawthorn Olive Burdock Saffron Teasel Betony Larch Celandine Yew Lovage`),
    front: w('Moss Thorn Root Leaf Fern Wild Green Brook Stag Otter Hare Badger Wren Acorn Bark River Meadow Glade Timber Briar'),
    back: w('walker foot singer ward keeper friend runner hollow field brook wood dale shaw hurst ley combe mere ridge land well'),
    coat: w(`Mossback Thornmane Dewclaw Barkhide Fernfoot Cloudfleece Emberpaw Frostwhisker Mudbelly Sunspine Pebbletail Duskwing Bramblecoat Rootjaw Stormcrest
      Honeyfur Ripplefin Ashfeather Goldshell Nettleback Shadetail Flintbeak Rainscale Bloomhorn Hollowtooth Glimmerhide Copperleg Reedneck Snowmantle Lichenback
      Quartzeye Berrycheek Gravelhoof Windear Tanglefoot`),
    beast: w(`Fox Hare Otter Stag Badger Heron Toad Lynx Boar Owl Marten Newt Ram Beetle Crane Wolf Tortoise Moth Bear Viper Finch Vole Elk Gecko Magpie Shrew Pike
      Bison Hornet Weasel Raven Ibex Crab Bat Salamander`),
    ult: w('Forest Wildwood Pack Season Canopy Root Harvest Stampede'),
  },
  'The Lamp Road': {
    from: ['Demon Slayer', 'Bleach', 'Soul Eater', 'Chainsawman', 'Overlord', 'Crown Rift Slayers', 'Crown Rift Awakening'],
    given: w(`Aldric Morwen Cael Isaura Vane Sunniva Thane Elowen Corvin Lisbet Edric Maren Ravenna Osk Tindra Hollis Selwyn Brannoch Ysolde Gaunt Mirela
      Dorian Eszter Ludo Annika Varga Odila Stefan Zofia Emeric Katya Leander Nerys Radek Sidonie Tamsin Ulla Viktor Wenna Yorick Zdenka Anselm Brida Casimir
      Doina Evander Frida Gregor Hedda Istvan Jadwiga Konrad Liesel Matthias Noemi Oskar Pavla Quillon Runa Sorin Thora Valko Wanda Bohdan Celeste Darragh
      Eirwen Florin Greta`),
    front: w('Lamp Wick Dusk Ash Cinder Hollow Tallow Moth Grave Candle Smoke Black Pale Still Gloam Ember Soot Veil Dim Frost'),
    back: w('wick bearer ward lit mere walker keeper shade more stone burn well watch hallow fell gate thorn wood man field'),
    ult: w('Lamp Night Dawn Shadow Vigil Eclipse Ember Silence'),
  },
};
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
const V = AVVS, OWN = new Set(['Siegelings']); // already ours: kept as they are, in Verdant Reach
const source = V.cards.filter(c => !OWN.has(c.u) && c.n !== 'Training Dummy');
// A new name may not reuse a borrowed name, or any one word of a borrowed character's name.
const oldNames = new Set(source.map(c => norm(c.n))), oldWords = new Set(source.flatMap(c => norm(c.n).split(/\s+/)).filter(x => x.length > 2 && !['the', 'and'].includes(x)));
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
    // the least-used first names (or coats) of the world come first, so no name crowds the list
    const first = l => { const free = l.filter(clean), low = Math.min(...free.map(x => uses[world + x] || 0)); return pick(free.filter(x => (uses[world + x] || 0) === low)); };
    const boss = bossOf.get(id);
    let name = KEEP[id] || boss;
    for (let i = 0; !name; i++) {
      if (i > 500) throw Error('no name left for ' + id);
      const a = first(beast ? W.coat : W.given), n = beast ? `${a} ${pick(W.beast.filter(clean))}` : `${a} ${pick(W.front)}${pick(W.back)}`;
      const [, last] = n.split(' ');
      if (taken.has(norm(n)) || !clean(n) || !beast && (/(.{3,})\1/i.test(last) || /([a-z])\1\1/i.test(last))) continue;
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
if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== csv) problems.push('docs/original_roster.csv is stale: run node tools/build_original_roster.js'); }
else fs.writeFileSync(OUT, csv);
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
for (const k of Object.keys(WORLDS)) {
  const l = rows.filter(r => r.world === k), by = {}; for (const r of l) by[r.cls] = (by[r.cls] || 0) + 1;
  console.log(`${k}: ${l.length} · ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, n]) => c.slice(0, 4) + ' ' + n).join(' ')} · ${l.filter((_, i) => i % Math.floor(l.length / 7) === 3).map(r => r.name).join(', ')}`);
}
console.log(`${rows.length} fighters. References covered: ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', ')}.`);
if (unknown.size) console.log(`Abyss names with no card today, which the game already skips: ${unknown.size}.`);
const T = {}; for (const r of rows) T[r.trait] = (T[r.trait] || 0) + 1; console.log(T);
