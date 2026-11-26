// Builds patched copies of the game's data files using WORLD_BIBLE.md rules.
// Output goes to ./patched/ (served instead of the originals by the screenshot script).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'patched');

// ---- Cultures (universe -> culture, region) ----
const CULT = {
  'Souls': ['The Ashen Reach', 'ash'], 'Overlord': ['The Tomb Dominion', 'ash'], 'God Of War': ['The Fallen Pantheon', 'ash'],
  'Bleach': ['The Pale Wardens', 'thr'], 'Jujutsu Kaisen': ['The Hollow Wards', 'thr'], 'YuYu Hakusho': ['The Underpass', 'thr'],
  'Soul Eater': ['The Wielder Academy', 'thr'], 'Death Note': ['The Ledger', 'thr'], 'Chainsawman': ['The Pact Market', 'thr'],
  'Attack On Titan': ['The Last Ramparts', 'ram'], 'League Of Legends': ['The Bastion Fronts', 'ram'],
  'Naruto': ['The Veiled Provinces', 'cla'], 'Demon Slayer': ['The Lantern Road', 'cla'], 'Dragon Ball Z': ['The Ascendant Steppe', 'cla'],
  'Black Clover': ['Tomeborne Kingdom', 'cro'], 'Fairy Tail': ['The Guildlands', 'cro'], '7ds': ['The Seven Penances', 'cro'],
  'Fate': ['The Heir War', 'cro'], 'Full Metal Alchemist': ['The Transmuted Republic', 'cro'],
  'My Hero Academia': ['Brightline City', 'iro'], 'One Punch Man': ['Hazard Metro', 'iro'], 'Solo Leveling': ['The Gatehunter Bureau', 'iro'],
  'Persona': ['The Mirrorward', 'iro'], 'The Eminence in Shadow': ['The Shade Court', 'iro'], 'Katekyo Hitman Reborn': ['The Shade Court', 'iro'],
  'One Piece': ['The Tidewake Isles', 'sea'],
  'Pokemon': ['The Wildbloom', 'wil'], 'Digimon': ['The Signal Verge', 'wil'], 'That Time I Got Reincarnated as a Slime': ['The Reborn March', 'wil'],
};
// ---- Arts (trait display names) ----
const ARTS = {
  'Evolution · Mega · Gigantamax': 'Molt · Greatmolt · Titanbloom',
  'Combo Recognition · Second Phase': 'Pattern Reading · Second Rising',
  'Haki': 'Stormheart',
  'Spiritual Pressure · Shikai': 'Soul Pressure · First Waking',
  'Substitution · Hashirama Cells · Chakra Control': 'Husk Swap · Rootgraft · Thread Control',
  'Quirk Awakening · Plus Ultra': 'Surge · Beyond Limit',
  'Final Stand · Saiyan Energy': 'Last Stand · Inner Flame',
  'Turret Shot · Pentakill': 'Tower Volley · Rampage',
  'Heroes & Monsters': 'Rank & Threat',
  'Cursed Energy · Domain Expansion': 'Grudge Energy · Sanctum Unfolding',
  'Unison Raid · Concentration': 'Bond Burst · Concentration',
  'Grimoire · Mana Zone': 'Grimoire · Mana Tide',
  'Increase Power Level · Power of Friendship': 'Rising Power · Oath of Fellowship',
  "Ruler\\'s Authority": "Sovereign\\'s Decree",
  'Summon Persona · Summon Blitz': 'Call the Mask · Mask Blitz',
  'Total Concentration Breathing · Constant': 'Kindled Breath · Steadfast',
  'Command Seal': 'Binding Sigil',
  'Equivalent Exchange · Philosopher\\\'s Stone': 'Fair Trade · Crimson Stone',
  'Rally · Titan Mode': 'Rally · Colossus Form',
  'Feint Attack · Meister': 'Feint · Wielder',
  'Digivolve · Mega Digivolution': 'Upload · Overclock',
  'Fearful · Contracts · Devilization': 'Fearless · Pacts · Fiendshift',
  'Skill Evolution · Gift · Beelzebub': 'Skill Growth · Boon · Devourer',
  'Scheduled Death · Shinigami Eyes': 'Appointed Hour · Reaper\\\'s Sight',
  'Energy Resolved · Meditation': 'Spirit Resolve · Meditation',
  'Fear · Fear Aura': 'Dread · Dread Aura',
  'Blood Orb · Ascension': 'Blood Ember · Apotheosis',
};
const DESC_WORDS = [['Titan', 'Colossus'], ['Hashirama Cells', 'Rootgraft'], ['Mega-evolve', 'Greatmolt'], ['Gigantamax', 'Titanbloom'],
  ['Mega Digivolve', 'Overclock'], ['Devilize', 'Fiendshift'], ['Pentakill', 'Rampage'], ['Shikai', 'First Waking'], ['Spiritual Pressure', 'Soul Pressure'],
  ['Domain', 'Sanctum'], ['Haki', 'Stormheart'], ['Observation', 'Weathersense'], ['Armament', 'Ironhull'], ["Conqueror\\'s", 'Crownwind'],
  ['Blood Orb', 'Blood Ember'], ['Philosopher', 'Crimson'], ['Hashirama', 'Rootgraft'], ['Meister', 'Wielder'], ['Persona', 'Mask'], ['Digivolve', 'Upload']];

// ---- Hand-written sample renames from WORLD_BIBLE.md section 13 ----
const HAND = {
  'Eren Jaeger': ['Kael Varro', ['Hookline Slash', 'Crossing Cut', 'Colossus Fist']],
  'Future Eren': ['Kael Varro, Ten Winters On', ['Feral Strike', 'Unwinding Rush', 'The Razing']],
  'Attack Titan': ['The Varro Colossus', ['Crushing Blow', 'Earthfall', 'Devour']],
  'Captain Levi': ['Captain Isra Dane', ['Blinkstep', "Captain's Due", 'Gyre of Blades']],
  'Meliodas': ['Corin Vael, the Wrath-Bearer', ['Hiltbreak', 'Ashvane, the Mercy Blade', 'Wrathborn']],
  'Escanor': ['Solmund, the Pride-Bearer', ['Noon-Edge', 'Zenith Spear', 'The Last Sun']],
  'Asta': ['Wren Ashgrave', ['Hollow Gale', 'Nullfall', 'Severance']],
  'Yuno': ['Talis Ardmere', ['Spire Gale', 'Sylph Tempest', 'Breath of the Westwind']],
  'Aoi Kanzaki': ['Sister Ilsa of the Lantern House', ['Lantern Cut', 'Mending Hand', 'Unbroken Heart']],
  'Choso': ['Sereth the Ninefold', ['Bloodweave', 'Red Nova', 'Crimson Scale']],
  'Aizawa Shuichi': ['Inspector Hale Morrow', ['Hard Questioning', 'Service Pistol', 'Last Warning']],
  'Aarlong': ['Brann "Sawjaw" Mor', ['Reefdart Volley', 'Sawtooth Cleave', 'Drowning Court']],
  'Brain Unglaus': ['Brannoch the Unbowed', ['Fourfold Light', 'Flashstep', 'Sixfold Light']],
  '10 Tails': ['The Tenfold Husk', ['Husk-Arm Grasp', 'Sealbreak Tremor', 'Black Moon Maw']],
  'Abyss Watchers': ['Wardens of the Sunken Pact', ['Pact Thrust', 'Wolfstride Cut', 'Cinder Oath']],
  'Abra': ['Blinkmoth', ['Mindsting', 'Flicker', 'Thoughtburn']],
  'Alakazam': ['Elder Blinkmoth', ['Unravel', 'Thoughtburn', 'Sundermind']],
  'Aatrox': ['Riftbound Warblade', ['Blood Tithe', 'Darkening Edge', 'Wallbreaker']],
  'Daki': ['Silk Fiend', ['Sash Lash', 'Sash Pierce', 'Eightfold Binding']],
  'Cursed Naoya': ['Grudgeborn Heir', ['Grudge Lash', 'Quickened Blow', 'Sanctum: The Frozen Hour']],
  'Bat Devil': ['Wingdread', ['Bite', 'Wingbeat', 'Skyfall']],
  'Abaddon': ['Gorgemask', ['Ruin Slam', 'Rotdream', 'Miasma Breath']],
  'Armageddemon': ['Endecho', ['Devouring Echo', 'Full Unravelling', "Fate's End"]],
};
const HAND_ARMS = { 'Full Power Energy Wave': 'Steppe-Breaker Wave', 'Deadly Sentencing': "Ledger's Verdict" };
const HAND_TITLES = { 'Blaze Dragon Lord': 'Ardwyrm-Named', 'Chimera Lord': 'Many-Bodied' };

// ---- Generators (deterministic, seeded by a string hash) ----
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (arr, s, salt = '') => arr[hash(s + '|' + salt) % arr.length];
const SYL = {
  ash: [['Al', 'Mor', 'Ses', 'Hol', 'Gar', 'Ys', 'Cor', 'Ot', 'Mae', 'Ru', 'Ven', 'Drav', 'Ul', 'Bran'], ['dren', 'vaine', 'ka', 'lis', 'ran', 'olde', 'vin', 'trin', 'lis', 'the', 'mar', 'oc', 'ric', 'wen']],
  thr: [['Ha', 'Mi', 'Se', 'Ves', 'Ca', 'Ne', 'Or', 'Tam', 'Il', 'Do', 'Lu', 'Sa', 'Mor', 'Pell'], ['le', 'ra', 'reth', 'per', 'el', 'll', 'rin', 'sin', 'ya', 'v', 'cia', 'bel', 'wen', 'ix']],
  ram: [['Ka', 'Is', 'Do', 'Ves', 'Te', 'Jos', 'Ro', 'An', 'Bri', 'Ma', 'Kas', 'Var', 'Hen', 'Tor'], ['el', 'ra', 'ran', 'sa', 'o', 's', 'ok', 'sel', 'sa', 'ren', 'ten', 'ric', 'na', 've']],
  cla: [['Il', 'Ren', 'So', 'Ke', 'Ta', 'Yu', 'Ha', 'Or', 'Se', 'Li', 'Ith', 'Ka', 'Mi', 'Ae'], ['sa', 'n', 'ra', 'sh', 'ren', 'el', 'na', 'iel', 'nn', 'o', 'ri', 'ko', 'ane', 'shi']],
  cro: [['Co', 'Ta', 'Wre', 'Elo', 'Gar', 'Sol', 'Ald', 'Mer', 'Lie', 'Bra', 'Cyr', 'Vael', 'Ros', 'Ed'], ['rin', 'lis', 'n', 'wen', 'eth', 'enne', 'ric', 'rin', 'sel', 'm', 'ia', 'ys', 'alind', 'mund']],
  iro: [['Ju', 'Da', 'Ma', 'Rhe', 'The', 'Ki', 'Na', 'So', 'Re', 'A', 'Jax', 'Ve', 'Co', 'Mi'], ['n', 'na', 'x', 'a', 'o', 't', 'dia', 'l', 'my', 'da', '', 'ra', 'le', 'ka']],
  sea: [['Bra', 'Te', 'Mar', 'Qui', 'Del', 'Fe', 'Ru', 'Su', 'Na', 'Gi', 'Cal', 'Ro', 'Pip', 'Wy'], ['nn', 'ss', 'lo', 'n', 'la', 'nn', 'by', 'lly', 'o', 'l', 'ico', 'wan', 'pa', 'att']],
};
const given = (region, seed, i) => { const [a, b] = SYL[region] || SYL.ram; return pick(a, seed, 'ga' + i) + pick(b, seed, 'gb' + i); };
const LAST = {
  ash: ['the Unbowed', 'the Pale Warden', 'Oathkept', 'the Last Knight', 'of the Sunken Gate', 'the Cinderborn', 'the Hollowed', 'of the Ninth Pyre'],
  thr: ['Morrow', 'the Unwritten', 'Holloway', 'Gravesend', 'Pallmere', 'Duskward', 'Blackwell', 'Ashby', 'of the Ledger', 'Crane'],
  ram: ['Kastell', 'Ironvale', 'Hollin', 'Brennick', 'Stonewatch', 'Vardane', 'Greyhelm', 'Marrow', 'Holt', 'Ostrander'],
  cla: ['of the Ninth Lantern', 'of the Lantern House', 'of the Veil', ', Debt-Keeper', 'of the High Steppe', ', Threadwalker', 'of Clan Ith', 'the Ascendant'],
  cro: ['Cyrwell', 'Rosefall', 'Penhallow', 'Westmarch', 'Thornwick', 'Vaelmont', 'Ardleigh', 'Greymantle', 'Silvane', 'Hartmoor'],
  iro: ['"Static"', '"Halfmask"', '"Overclock"', '"Rank-C"', '"Gatekeeper"', '"Blackout"', '"Calamity"', '"Brightline"'],
  sea: ['Mor', '"Saltwake"', '"Drowned Saint"', '"Brinehook"', '"Ironkeel"', '"Squall"', '"Tidecaller"', '"Redsail"'],
  wil: ['', ''],
};
const BEAST_A = { wil: ['Blink', 'Ember', 'Thorn', 'Moss', 'Rime', 'Storm', 'Dusk', 'Brine', 'Stone', 'Gloam', 'Spark', 'Fen', 'Ash', 'Glim', 'Bramble', 'Cinder', 'Hush', 'Mire', 'Petal', 'Quill', 'Shale', 'Tumble', 'Wisp', 'Coral', 'Frost', 'Gale'],
  ash: ['Hollow', 'Ashen', 'Pyre', 'Grave', 'Cinder'], thr: ['Grudge', 'Wing', 'Pact', 'Pale', 'Shade'], ram: ['Riftbound', 'Breach', 'Wall'],
  cla: ['Silk', 'Lantern', 'Husk', 'Veil'], cro: ['Tome', 'Rose', 'Crown'], iro: ['Gorge', 'Static', 'Gate'], sea: ['Reef', 'Brine', 'Drowned'] };
const BEAST_B = { wil: ['moth', 'ling', 'maw', 'hound', 'drake', 'crest', 'wing', 'back', 'horn', 'shell', 'tail', 'fang', 'bloom', 'echo', 'pup', 'stag', 'wyrm', 'claw', 'scale', 'kit', 'beak', 'mane', 'hopper', 'shade'],
  ash: [' Knight', ' Warden', 'wyrm', ' Revenant', ' Husk'], thr: ['dread', ' Fiend', ' Shade', 'born Heir', ' Wraith'], ram: [' Warblade', ' Colossus', ' Brute'],
  cla: [' Fiend', ' Beast', ' Stalker', 'wight'], cro: [' Golem', ' Chimera', ' Wraith'], iro: ['mask', ' Unit', ' Anomaly'], sea: [' Leviathan', ' Kraken', ' Serpent'] };
const EL = { FIRE: ['Cinder', 'Ember', 'Ard'], WATER: ['Tide', 'Brine', 'Dren'], DARK: ['Hollow', 'Moon', 'Void'], LIGHT: ['Dawn', 'Vael', 'Radiant'],
  DEATH: ['Mor', 'Grave', 'Rite'], BLEED: ['Red', 'Sere', 'Crimson'], PSYCHIC: ['Mind', 'Thought', 'Dream'], WIND: ['Gale', 'Zephyr', 'Squall'],
  EARTH: ['Kast', 'Stone', 'Quake'], ICE: ['Rime', 'Frost', 'Hoar'], ELECTRIC: ['Storm', 'Spark', 'Thunder'], POISON: ['Rot', 'Miasma', 'Blight'],
  LIFE: ['Mending', 'Bloom', 'Verdant'], TIME: ['Hour', 'Unwinding', 'Still'], ENERGY: ['Surge', 'Zenith', 'Pulse'], RECKLESS: ['Fury', 'Razing', 'Wild'],
  GUN: ['Shot', 'Pistol', 'Volley'], PHYSICAL: ['Iron', 'Heavy', 'Swift'] };
const SLOT = {
  ash: [['Thrust', 'Cut', 'Slam'], ['Oath', 'Pact', 'Vigil'], ['Pyre', 'Last Rite', 'Requiem']],
  thr: [['Lash', 'Touch', 'Shot'], ['Grudge', 'Verdict', 'Bargain'], ['Sanctum', 'Appointed Hour', 'Judgement']],
  ram: [['Strike', 'Hookline', 'Volley'], ['Rally', 'Breach', 'Charge'], ['Earthfall', 'Razing', 'Siege']],
  cla: [['Cut', 'Palm', 'Thread'], ['Lantern Form', 'Seal', 'Husk Art'], ['Black Moon', 'Tenfold', 'Ascent']],
  cro: [['Gale', 'Edge', 'Spark'], ['Tome', 'Sylph', 'Penance'], ['Last Sun', 'Crownfall', 'Westwind']],
  iro: [['Jab', 'Burst', 'Slam'], ['Surge', 'Rank Strike', 'Mask'], ['Beyond Limit', 'Calamity', 'Decree']],
  sea: [['Dart', 'Cleave', 'Shot'], ['Reef', 'Squall', 'Boarding'], ['Drowning Court', 'Maelstrom', 'Deep Call']],
  wil: [['Sting', 'Bite', 'Flicker'], ['Molt', 'Thorn', 'Echo'], ['Titanbloom', 'Sunder', 'Wild Hunt']],
};
const ULT_FMT = [(e, w) => `${w} of ${e}`, (e, w) => `${e} ${w}`, (e, w) => `${w}: ${e}`];
function moveName(region, slotIdx, el, seed) {
  const e = pick(EL[el] || EL.PHYSICAL, seed, 'e'), w = pick(SLOT[region][slotIdx], seed, 'w');
  return slotIdx === 0 ? `${e} ${w}` : slotIdx === 1 ? `${w} of ${e}`.replace(' of ', pick([' of ', ' · '], seed, 'j')) : pick(ULT_FMT, seed, 'f')(e, w);
}
const used = new Set();
function personName(region, seed) {
  if (region === 'wil') return beastName(region, seed);
  for (let i = 0; i < 20; i++) { const n = `${given(region, seed, i)} ${pick(LAST[region], seed, 'l' + i)}`.replace(' ,', ',').trim(); if (!used.has(n)) return n; }
  return `${given(region, seed, 99)} ${pick(LAST[region], seed)}`;
}
function beastName(region, seed) {
  for (let i = 0; i < 40; i++) { const n = pick(BEAST_A[region], seed, 'a' + i) + pick(BEAST_B[region], seed, 'b' + i); if (!used.has(n)) return n; }
  return pick(BEAST_A[region], seed) + pick(BEAST_B[region], seed) + ' ' + (hash(seed) % 9 + 2);
}
const ENH_PRE = { ash: ['Pyre', 'Oathbound', 'Ashen'], thr: ['Grudge', 'Ledger', 'Pale'], ram: ['Rampart', 'Colossus', 'Wall'], cla: ['Lantern', 'Husk', 'Veiled'],
  cro: ['Tome', 'Penitent', 'Crowned'], iro: ['Licensed', 'Overclocked', 'Masked'], sea: ['Brine', 'Corsair', 'Tidewake'], wil: ['Molting', 'Feral', 'Wild'] };
const ENH_WORD = { DEF: 'Guard', ATK: 'Fury', HLT: 'Mending', BRACE: 'Brace', LIFE: 'Vigor', CREATION: 'Making', RAGE: 'Rage', BZRK: 'Frenzy', STAM: 'Second Wind',
  FEAR: 'Dread', WITHER: 'Wither', DRAIN: 'Drain', CONFUSE: 'Haze', SOULCHAIN: 'Soulchain', CRYSTAL: 'Stoneskin', POISON: 'Venom', BLEED: 'Bloodletting' };
const HAND_ENH = { 'Eren Jaeger': 'Colossus Hide' };
const SLOT_IDX = { BASIC: 0, SPECIAL: 1, ULTIMATE: 2 };

// ---- Apply to AVVS ----
const vsSrc = fs.readFileSync(path.join(ROOT, 'js/vs_data.js'), 'utf8');
const j0 = vsSrc.indexOf('{', vsSrc.indexOf('AVVS')), j1 = vsSrc.lastIndexOf('}');
const V = JSON.parse(vsSrc.slice(j0, j1 + 1));
const cardMap = {};
for (const c of V.cards) {
  const cu = CULT[c.u]; if (!cu) continue; const region = cu[1];
  let name, moves;
  if (HAND[c.n]) [name, moves] = HAND[c.n];
  else {
    const beast = region === 'wil' || (c.c === 'MONSTROSITY' && c.d === 'DUNGEON');
    name = beast ? beastName(region, c.n) : personName(region, c.n);
    moves = c.m.map((m, i) => moveName(region, Math.min(i, 2), m[2], c.n + i));
  }
  used.add(name); cardMap[c.n] = name;
  if (c.e && c.e[0]) c.e = [HAND_ENH[c.n] || `${pick(ENH_PRE[region], c.n, 'ep')} ${ENH_WORD[c.e[1]] || pick(['Rite', 'Art', 'Form'], c.n, 'ew')}`, c.e[1]];
  c.m = c.m.map((m, i) => [moves[i] || m[0], m[1], m[2]]);
}
const armMap = {};
for (const a of V.arms) {
  const cu = CULT[a.u]; if (!cu) continue;
  armMap[a.n] = HAND_ARMS[a.n] || (SLOT_IDX[a.k] != null ? moveName(cu[1], SLOT_IDX[a.k], a.e, 'arm' + a.n) : a.n);
}
const titleMap = {}, petMap = {};
for (const t of V.titles) { const cu = CULT[t.u]; if (cu) titleMap[t.n] = HAND_TITLES[t.n] || t.n; }
for (const p of V.pets) { if (p.u === 'Naruto' && / Tails$/.test(p.n)) petMap[p.n] = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'][parseInt(p.n) - 1] + ' Husk-Shard'; }
const rn = (map, s) => (typeof s === 'string' && map[s]) || s;
const renU = u => (CULT[u] ? CULT[u][0] : u);
V.cards.forEach(c => { c.n = rn(cardMap, c.n); c.u = renU(c.u); });
V.arms.forEach(a => { a.n = rn(armMap, a.n); a.u = renU(a.u); });
V.titles.forEach(t => { t.n = rn(titleMap, t.n); t.u = renU(t.u); });
V.pets.forEach(p => { p.n = rn(petMap, p.n); p.u = renU(p.u); });
const seenU = new Set();
V.universes = V.universes.filter(u => { const n = renU(u.n); if (seenU.has(n)) return false; seenU.add(n); return true; });
V.universes.forEach(u => { u.n = renU(u.n); u.boss = rn(cardMap, u.boss); u.tales = (u.tales || []).map(x => rn(cardMap, x));
  u.utitle = rn(titleMap, u.utitle); u.dtitle = rn(titleMap, u.dtitle); u.uarm = rn(armMap, u.uarm); u.darm = rn(armMap, u.darm); u.upet = rn(petMap, u.upet); u.dpet = rn(petMap, u.dpet); });
V.bosses.forEach(b => { b.n = rn(cardMap, b.n); b.card = rn(cardMap, b.card); b.u = renU(b.u); b.title = rn(titleMap, b.title); b.arm = rn(armMap, b.arm); b.pet = rn(petMap, b.pet); });
V.abyss.forEach(f => { f.en = f.en.map(x => rn(cardMap, x)); f.title = rn(titleMap, f.title); f.arm = rn(armMap, f.arm); f.pet = rn(petMap, f.pet); });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'js/vs_data.js'), vsSrc.slice(0, j0) + JSON.stringify(V) + vsSrc.slice(j1 + 1));

// ---- traits.js: universe keys -> culture, trait names -> Arts, licensed words in descriptions ----
let tr = fs.readFileSync(path.join(ROOT, 'js/traits.js'), 'utf8');
for (const [u, [c]] of Object.entries(CULT)) tr = tr.split(`'${u}'`).join(`'${c}'`);
for (const [a, b] of Object.entries(ARTS)) tr = tr.split(`name: '${a}'`).join(`name: '${b}'`);
tr = tr.replace(/desc: '((?:[^'\\]|\\.)*)'/g, (m, d) => { for (const [a, b] of DESC_WORDS) d = d.split(a).join(b); return `desc: '${d}'`; });
fs.writeFileSync(path.join(OUT, 'js/traits.js'), tr);

// ---- data.js / game.js / other presentation: universe strings and branding ----
const quoteSwap = s => { for (const [u, [c]] of Object.entries(CULT)) { s = s.split(`'${u}'`).join(`'${c}'`).split(`"${u}"`).join(`"${c}"`); } return s; };
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && !['vs_data.js', 'traits.js'].includes(f))) {
  let s = quoteSwap(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'));
  for (const [k, v] of Object.entries(cardMap)) { if (k.length > 3) s = s.split(`'${k}'`).join(`'${v.replace(/'/g, "\\'")}'`); }
  s = s.split('ANIME VS+ / ').join('THE SHATTERED CROWN / ').split('Select A Universe').join('Select A Culture').split('← Universes').join('← Cultures')
    .split('Choose a universe to browse its fighters.').join('Choose a culture to browse its fighters.').split('Search universes').join('Search cultures')
    .split('This universe has no trait.').join('This culture has no Art.');
  if (f === 'game.js') s = s.replace(/\n  titleScreen\(\);\n\}\)\(\);\s*$/, `\n  window.__dbg = { startBattle, cardFoe, grantGear, hub, partyChars, get S() { return S; }, E };\n  titleScreen();\n})();\n`);
  fs.writeFileSync(path.join(OUT, 'js', f), s);
}
// ---- sprites: alias renamed card keys so portraits still resolve ----
let sp = fs.readFileSync(path.join(ROOT, 'assets/sprites.js'), 'utf8');
sp += `\n;(function(){var S=window.AVSprites,M=${JSON.stringify(cardMap)};for(var o in M){['pk_','en_','rec_'].forEach(function(p){if(S.frames[p+o])S.frames[p+M[o]]=S.frames[p+o];if(S.pokemonAnimationFor&&S.pokemonAnimationFor[p+o])S.pokemonAnimationFor[p+M[o]]=S.pokemonAnimationFor[p+o];});}})();\n`;
fs.writeFileSync(path.join(OUT, 'assets/sprites.js'), sp);
fs.writeFileSync(path.join(OUT, 'map.json'), JSON.stringify({ cardMap, armMap }, null, 1));
console.log('cards renamed', Object.keys(cardMap).length, 'arms', Object.keys(armMap).length, 'unique names', new Set(Object.values(cardMap)).size);
