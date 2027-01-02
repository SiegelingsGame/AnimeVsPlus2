#!/usr/bin/env node
/* Counts what is still borrowed from other franchises (plan: docs/ORIGINAL_WORLDS.md, results: docs/ORIGINAL_IP_AUDIT.md).
 *   node tools/audit_borrowed.js            counts per category and per file
 *   node tools/audit_borrowed.js --list     every match: file:line  kind  term
 *   node tools/audit_borrowed.js --json     the same as JSON (used by tools/test_original_ip.js)
 *   node tools/audit_borrowed.js --gear     also look for the names of borrowed arms, titles and summons
 *   node tools/audit_borrowed.js --skipped  the names it does not look for because they are everyday words
 * The borrowed terms come from the data, not from a list kept here: the old card names, their move and enhancer names and
 * the universe names in AVVS (js/vs_data.js), the CHAPTERS keys of tools/build_original_roster.js, and a short list of
 * franchise words found in file names (EXTRA). Matching is by whole words; camelCase and snake_case are split first, so
 * `areas_naruto` and `AVSouls` count. Everyday words (King, Light, Fate…) are not looked for on their own: see EVERYDAY.
 * A word also counts as everyday when the already original files use it in lower case.
 * Not scanned: tools/ apart from file names and asset_manifest.json, and the baseline columns of docs/original_roster.csv.
 * Rules only: no DOM, no network, nothing written. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const w = s => s.trim().split(/\s+/);

// ---- hand lists
// Franchise words that the data does not hold: short forms and place names used in file names and ids.
const EXTRA = w(`Pokémon Konoha Shinobi Digimon Digivolution Digivolve Dragonball DBZ MHA JJK FMA Fullmetal OPM AOT Hogwarts Shibuya Namek
  Hueco Marley Yharnam Lordran Shippuden Jujutsu Shinigami Hollows Zanpakuto Bankai Saiyan Hokage Jinchuriki Chakra Nomu Titan`)
  .concat(['Wall Maria', 'Seven Deadly Sins', 'Dark Souls', 'Elden Ring', 'Bloodborne', 'Hidden Leaf', 'Mount Olympus', 'Soul Society', 'Survey Corps', 'Demon Slayer Corps', 'Hunter x Hunter', 'Code Geass', 'Sword Art Online', 'Spy x Family', 'Shaman King', 'God of Highschool']);
// The owner's own: never borrowed, whatever the data says.
const OWN_UNIVERSES = new Set(['Unbound', 'Siegelings', 'Crown Rift Awakening', 'Crown Rift Madness', 'Crown Rift Slayers']);
// One-word universe names that are also ordinary words: only counted with a capital, or in a file name.
const CAPITAL_ONLY = new Set(w('souls fate persona overlord bleach titan hollows'));
// Words that are not a franchise's on their own. Names made only of these need their capitals to count ("All For One").
const EVERYDAY = new Set(w(`the and for from with all one two three four five six seven eight nine ten first second third last new old young adult
  king queen prince princess lord lady sir master captain general commander chief boss leader emperor empress knight guard soldier hero villain
  grand prime great super ultra mega giga hyper true final full half mid base form mode perfect ultimate awakened cursed sacred holy divine
  black white red blue green gold golden silver gray grey pink purple yellow brown dark light shadow night day sun moon star stars sky cloud storm
  fire flame blaze water ice frost snow wind air earth stone rock sand iron steel metal wood leaf tree flower rose lily thorn poison acid thunder
  lightning bolt spark wave tide sea ocean river lake mist rain
  dragon wolf fox cat dog bird hawk eagle crow raven snake serpent spider bear tiger lion monkey ape horse bull boar ram rat mouse bat toad frog
  turtle shark whale fish crab bee wasp ant moth worm beast monster demon devil angel god goddess ghost spirit soul souls death reaper zombie
  skeleton vampire witch wizard mage sage priest monk ninja samurai pirate hunter slayer killer assassin thief rogue warrior fighter archer
  ranger doctor nurse teacher student kid boy girl man woman men women father mother brother sister son daughter baby child twin twins uncle
  sword blade knife dagger axe spear lance bow arrow gun cannon shield armor armour hammer fist punch kick slash strike smash crush blast beam
  ball bomb shot wall gate tower castle city town village forest mountain island cave world land realm kingdom empire heaven hell abyss void
  time space fate destiny power force energy magic spell curse blood bone heart mind eye eyes hand hands arm arms leg head body wing wings tail
  tails fang claw horn skin hair face mask crown ring chain key note book card ace joker jack big little small tiny tall long short fat thin
  strong weak fast slow mad crazy wild lost lone fallen rising broken iron cyber mecha robot machine bot armored armoured mark number zero
  alpha beta gamma delta epsilon zeta eta omega sigma max rex nova luna sol terra aqua ignis lux nox echo ash ember dawn dusk winter summer
  spring autumn hope grace faith joy mercy law order chaos war peace love hate rage fury wrath pride greed envy lust sloth gluttony sin sins
  ban near power mob all might best top hat cap lady miss mister mrs doc pop tea pain bug bugs boa kid bang jet gin wiz ray may will
  mark bill bob tom tim jim joe sam max ben dan ken ron don ted amy ann eve ivy jade ruby pearl amber iris violet daisy holly robin rob art
  roy leo guy lee rock brook chopper law smoker speed blade tank hound puppet bubble candy sugar cookie pudding
  cracker oven smoothie pound dragon ace viola bell beet carrot tomato pepper melon lemon peach apple berry cherry
  mountain lady death arms uncle tiger atomic metal bat child emperor watchdog pig sweet mask flashy flash sonic blast
  class level rank type stage part side back front left right up down high low deep far inner outer upper lower north south east west center
  mount olympus atlas kraken hydra phoenix griffin golem slime goblin orc ogre troll elf dwarf giant titan colossal female armored cart jaw
  war hammer attack founding gold experience requiem stone free ocean heaven door hand sticky fingers moody blues purple haze sex pistols
  hanged emperor magician chariot hermit tower world strength wheel fortune justice temperance judgment lovers hierophant fool
  `));

// Ordinary words that some card or move happens to be called. Found by looking at what the first runs matched.
const EVERYDAY_2 = w(`phantoms corona curses swarm charm overload reaping afterimage clones swipes statue salute minions strut wolves greater magma
  deflect decay engage swallow dancer absorption backup territory earthquake valley scream stalk deacons princes consort reflection kneel
  electricity intimidation dancing study unleashed wither garrison gum garlic onion undead nameless collapse mounted winged aurora waterfall
  splash resonance retreat tusk execution brothers elder kunai thrust rod teleport gust consume crawl psychic swipe starburst sturdy natural
  pleasure feast rider claws reckless grind whirlwind backstab tumble endless skeletons consumed wiggle bind future fireflies ancient volley
  rush collect wish dive system creation dismantle stripes cardinal shockwave luck lunge absorb repel reeds uppercut bubbles unknown boom shout
  damp peck drive freeze flight brace revival shine recover flying trap weakness present combo blitz parry cosmic shoot woods dig paths ambush
  scratch pierce healing counter attract sting ranged double hollow arc slam team dance temple capture darkness copy expansion aura original
  cell split rot flick clay charge flare host delete enhancer lore transform heal tier wrap draw normal actor solid
  infinity chrono fairy tempest fisher nightmare bud truth detective jab saint eternity merry sorcerer pyromancer tyrant berserker blight cleric
  wanderer swamp mom granny celestial bloodlust supreme scarlet barrage drake toxin frenzied frenzy enrage wyvern explosion android architect
  mosquito gown santa stare salamander inferno endgame dread insight omen impaler gentle brain younger ripper pantheon supernova crocodile
  sniper blizzard stomp rend rampage cleave lullaby almighty reborn investigate trident slave vicar presence bloody bodyguard bounce watchers
  rotted christmas valentine clown jewelry discharge merciful overpower coyote galactic rocket lotus riptide tsunami thunderclap hurricane ego
  railgun yawn hemorrhage tackle stab devour howl crystallize confusion erase baron regeneration gorilla sealing patience backhand mimic
  scythe ark stinger messiah crunch centipede orphan regal ancestor snatch unbreakable devourer dragonslayer grafted blasphemy untouchable
  greatbow perfumer stormcaller clover eater tarnished
  alex jean louis barry tony morgan rebecca jones roger marco pedro stephen simon annie amelia charlotte levi misty brock basil caesar
  marigold nana maria claus levy anya dale silva kai jin rom sakura haru heath van kin sid kenny miguel noah august dante han
  tornado manifest zap grab observe weave substitute regenerate deduction platinum glare construction adjust preparation judgement judgment
  successor cobra panda hawks muscular valkyrie hammerhead overhaul spinner endeavor psychokinesis carrion move lick trunks slug cooler dong oars shoji speech illumination corruption gang swift blackout`);
for (const x of EVERYDAY_2) EVERYDAY.add(x);
// The owner's own names and terms that happen to share a word or a whole name with a borrowed card or move.
// Collisions worth a decision are listed in docs/ORIGINAL_IP_AUDIT.md.
const OWN_TERMS = new Set(['nia', 'aurelion', 'pell', 'rill', 'final hour', 'last stand', 'link chain', 'zero point', 'bonded', 'crescendo', 'phases', 'rival', 'counterguard', 'reservoir', 'titan', 'iron fist', 'shadow punch']); // titan and iron fist are two of Super City's ten kinds (owner, 2027-01-01); Shadow Punch is Sprocket's special (owner, 2027-01-02)

// ---- words
const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const WORD = /\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\d+/gu;
const words = s => (s.match(WORD) || []).map(fold);

// ---- the borrowed terms
function terms(opts = {}) {
  global.window = global;
  if (!global.AVVS) require(path.join(ROOT, 'js', 'vs_data.js'));
  const V = global.AVVS, src = fs.readFileSync(path.join(__dirname, 'build_original_roster.js'), 'utf8');
  const CHAPTERS = new Function('return ' + src.match(/const CHAPTERS = (\{[\s\S]*?\});/)[1])();
  const everyday = new Set(EVERYDAY);
  for (const f of ORIGINAL) for (const x of fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/[A-Za-z]+_[A-Za-z_]+/g, ' ').match(/(?<![A-Za-z])[a-z]{3,}(?![A-Za-z])/g) || []) everyday.add(x);
  const cards = V.cards.filter(c => c.u !== 'Siegelings' && c.n !== 'Training Dummy'); // as the roster tool: everything but the owner's Siegelings
  const table = new Map(), owned = new Set(), skipped = { card: [], move: [], gear: [], word: [] };
  const plain = t => t.every(x => everyday.has(x.toLowerCase()) || /^\d+$/.test(x) || x.length < 3);
  const add = (kind, name, force) => {
    const t = words(name); if (t.join('').replace(/\d/g, '').length < 3) return; // "C4", "L": too short to mean anything
    const lw = t.map(x => x.toLowerCase()), key = lw.join(' ');
    if (OWN_TERMS.has(key)) { owned.add(kind + ': ' + name); return; }
    let caps = false;
    if (force === 'capital') caps = true;
    else if (!force && plain(t)) { if (t.length < 2 || kind === 'word') { if (skipped[kind]) skipped[kind].push(name); return; } caps = true; }
    const had = table.get(key); if (had && RANK[had.kind] <= RANK[kind]) return;
    table.set(key, { kind, term: name, lw, caps });
  };
  const universes = new Set([...Object.keys(CHAPTERS), ...V.universes.map(u => u.n), ...V.cards.map(c => c.u)].filter(u => !OWN_UNIVERSES.has(u)));
  for (const u of universes) add('universe', u, words(u).length === 1 && CAPITAL_ONLY.has(u.toLowerCase()) ? 'capital' : 'yes');
  for (const x of EXTRA) add('universe', x, CAPITAL_ONLY.has(x.toLowerCase()) ? 'capital' : 'yes');
  for (const c of cards) { add('card', c.n); for (const x of words(c.n)) if (x.length > 2 && !/^\d+$/.test(x)) add('word', x); }
  for (const u of V.universes) if (!OWN_UNIVERSES.has(u.n)) for (const n of [u.boss, ...(u.tales || [])]) if (n) add('card', n);
  for (const c of cards) for (const n of [...c.m.map(m => m[0]), c.e && c.e[0]]) if (n) add('move', n);
  if (opts.gear) for (const a of [...V.arms, ...V.titles, ...V.pets]) if (!OWN_UNIVERSES.has(a.u)) { add('gear', a.n); if (a.an) add('gear', a.an); }
  const first = new Map(); let longest = 1;
  for (const t of table.values()) { (first.get(t.lw[0]) || first.set(t.lw[0], []).get(t.lw[0])).push(t); longest = Math.max(longest, t.lw.length); }
  for (const list of first.values()) list.sort((a, b) => b.lw.length - a.lw.length || RANK[a.kind] - RANK[b.kind]);
  return { first, longest, skipped, owned: [...owned], count: [...table.values()].reduce((n, t) => (n[t.kind] = (n[t.kind] || 0) + 1, n), {}), cards: cards.length, universes: [...universes] };
}
const RANK = { universe: 0, card: 1, move: 2, gear: 3, word: 4 };
// The parts that are already ours. Their lower-case words are everyday words; tools/test_original_ip.js holds them to zero.
const ORIGINAL = ['js/five_worlds_data.js', 'js/five_scenes.js', 'js/ending.js', 'js/bastion.js'];

// Packed data (waveforms, base64) is not words: the [start, end) of every run of 120 or more letters, digits and + = _ -.
function blobs(text) {
  const out = []; let start = -1;
  for (let i = 0; i <= text.length; i++) {
    const c = text.charCodeAt(i), in_ = c > 47 && c < 58 || c > 64 && c < 91 || c > 96 && c < 123 || c === 43 || c === 61 || c === 95 || c === 45;
    if (in_) { if (start < 0) start = i; } else { if (start >= 0 && i - start >= 120) out.push([start, i]); start = -1; }
  }
  return out;
}

// ---- finding them. names: true for file names, where capitals mean nothing
function find(text, T, names) {
  const out = [], toks = [], at = [];
  const packed = names ? [] : blobs(text);
  WORD.lastIndex = 0;
  let p = 0;
  for (let m; (m = WORD.exec(text));) {
    while (p < packed.length && packed[p][1] <= m.index) p++;
    if (p < packed.length && packed[p][0] <= m.index) continue; toks.push(/[^\x00-\x7f]/.test(m[0]) ? fold(m[0]) : m[0]); at.push(m.index); }
  const lw = toks.map(x => x.toLowerCase());
  for (let i = 0; i < toks.length; i++) {
    const list = T.first.get(lw[i]); if (!list) continue;
    for (const t of list) {
      const n = t.lw.length; if (i + n > toks.length) continue;
      let ok = true;
      for (let k = 1; k < n && ok; k++) ok = lw[i + k] === t.lw[k];
      if (ok && n > 1) ok = at[i + n - 1] - at[i] < t.term.length + 3 * n + 4 && !/[\n;{}()=<>]/.test(text.slice(at[i], at[i + n - 1])); // one phrase, not words that happen to follow each other
      if (ok && t.caps && !names) ok = /^[A-Z]/.test(toks[i]) && (n === 1 || /^[A-Z0-9]/.test(toks[i + n - 1]));
      if (!ok) continue;
      out.push({ kind: t.kind, term: t.term, at: at[i] }); i += n - 1; break;
    }
  }
  return out;
}

// ---- what is scanned, and which category a file belongs to
const CATEGORIES = ['card data', 'move names', 'universe/region code', 'scenario and quest text', 'UI text', 'asset files', 'docs', 'tools and tests (file names)'];
const REGION = /^js\/(areas_|area_|pokemon_|shinobi_|wall_maria|digital_|souls_|anime_journey|universe_progression|world|battle_(places|locations|city)|crystalfront|adventure_maps|town_layouts|portal_|sea_chart|secret_|quest_places|region_|site_|rift_|village_props|egypt_|[a-z]+_props)/;
const STORY = /^js\/(scenario_|missions|[a-z_]*quests?|cutscene|campaign_beats|companion_|sister_|rumors|town_talk|town_life|village_talk|reunion|prologue|unbound|intro|film|memory_stage|journal|abyss|five_|ending|bastion|gatewatch|siegeling|class_deeds|path_titles|combat_tutorial)/;
const CARD = /^(js\/(vs_data|lpc_|roster_bodies|custom_sprites|animated_cast|sprite_|creatures_hd|attack_styles|fx_data|pfx_data|emblem|device_data|companion_art|digital_art|shinobi_art|wall_maria_art|anime_journey_art)|data\/)/;
function category(file, kind) {
  if (/^assets\/|^tools\/asset_manifest\.json$|^shots\/|^favicon|^pixelforge\//.test(file)) return 'asset files';
  if (/^tools\//.test(file)) return 'tools and tests (file names)';
  if (/\.(md|csv|jsonl|txt)$/.test(file) || /^docs\//.test(file)) return 'docs';
  if (/^data\/scenarios\//.test(file)) return 'scenario and quest text';
  if (kind === 'move' || kind === 'gear') return 'move names';
  if (/^js\/.*_art\.js$/.test(file) && !CARD.test(file)) return 'universe/region code';
  if (CARD.test(file)) return file === 'js/vs_data.js' || /^data\//.test(file) || /^js\/(lpc_|roster_|custom_|animated_)/.test(file) ? 'card data' : REGION.test(file) ? 'universe/region code' : 'card data';
  if (/^js\/[a-z_]*(quest|scene|talk|rumor)/.test(file) && !/_(props|models|places)\.js$/.test(file)) return 'scenario and quest text';
  if (REGION.test(file)) return 'universe/region code';
  if (STORY.test(file)) return 'scenario and quest text';
  return 'UI text';
}
const TEXT = /\.(js|cjs|mjs|css|html|md|json|jsonl|csv|txt|webmanifest|svg)$/;
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules' || e.name === '__pycache__' || e.name === '.claude' || e.name === 'vendor') continue;
    const p = path.join(dir, e.name); e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}
// Reads the roster without its "baseline" columns: those are the old names on purpose.
function rosterText(text) {
  const [head, ...rows] = text.split('\n'), cols = head.split(','), keep = cols.map(c => !/^baseline/.test(c));
  return [head, ...rows.map(r => { const cells = r.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g) || []; return cells.filter((_, i) => keep[i]).join(''); })].join('\n');
}
function audit(opts = {}) {
  const T = terms(opts), hits = [], sizes = {};
  const note = (file, found, text, name) => { for (const h of found) hits.push({ file, kind: h.kind, term: h.term, name: !!name, line: name ? 0 : line(text, h.at), category: category(file, h.kind) }); };
  const lines = new Map(), line = (text, at) => { let l = lines.get(text); if (!l) { l = [0]; for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) l.push(i + 1); lines.set(text, l); } let a = 0, b = l.length - 1; while (a < b) { const m = a + b + 1 >> 1; l[m] <= at ? a = m : b = m - 1; } return a + 1; };
  const top = fs.readdirSync(ROOT).filter(f => /\.(html|md|webmanifest)$/.test(f)).map(f => path.join(ROOT, f));
  const contents = [...walk(path.join(ROOT, 'js')), ...walk(path.join(ROOT, 'css')), ...walk(path.join(ROOT, 'docs')), ...(fs.existsSync(path.join(ROOT, 'data')) ? walk(path.join(ROOT, 'data')) : []), ...top,
    ...fs.readdirSync(path.join(ROOT, 'assets')).filter(f => /\.(json|js|md)$/.test(f)).map(f => path.join(ROOT, 'assets', f)), path.join(ROOT, 'tools', 'asset_manifest.json')].filter(f => TEXT.test(f));
  const named = [...new Set([...contents, ...walk(path.join(ROOT, 'assets')), ...walk(path.join(ROOT, 'tools')), ...(fs.existsSync(path.join(ROOT, 'shots')) ? walk(path.join(ROOT, 'shots')) : [])])];
  for (const f of named) {
    const file = rel(f), found = find(path.basename(file).replace(/\.[a-z0-9]+$/i, '') + ' / ' + path.dirname(file).split('/').slice(1).join(' / '), T, true);
    if (found.length) { note(file, [found[0]], '', true); sizes[file] = fs.statSync(f).size; } // a file counts once for its name
  }
  for (const f of contents) {
    const file = rel(f); if (file === 'docs/ORIGINAL_IP_AUDIT.md' && !opts.self) continue; // this audit's own report names what it found
    let text = fs.readFileSync(f, 'utf8'); if (file === 'docs/original_roster.csv') text = rosterText(text);
    note(file, find(text, T), text);
  }
  const perFile = {}, perCategory = Object.fromEntries(CATEGORIES.map(c => [c, { matches: 0, files: new Set() }])), perKind = {};
  for (const h of hits) { perFile[h.file] = (perFile[h.file] || 0) + 1; perCategory[h.category].matches++; perCategory[h.category].files.add(h.file); perKind[h.kind] = (perKind[h.kind] || 0) + 1; }
  for (const c of CATEGORIES) perCategory[c].files = perCategory[c].files.size;
  return { hits, perFile, perCategory, perKind, total: hits.length, files: Object.keys(perFile).length, scanned: contents.length, named: named.length, sizes, terms: T };
}

module.exports = { audit, terms, find, words, category, ORIGINAL, CATEGORIES, ROOT };

if (require.main === module) {
  const args = new Set(process.argv.slice(2)), t0 = Date.now(), R = audit({ gear: args.has('--gear'), self: args.has('--self') });
  if (args.has('--skipped')) { for (const [k, v] of Object.entries(R.terms.skipped)) console.log(`${k} (${new Set(v).size}): ${[...new Set(v)].sort().join(', ')}\n`); process.exit(0); }
  if (args.has('--json')) { console.log(JSON.stringify({ total: R.total, files: R.files, perCategory: R.perCategory, perKind: R.perKind, perFile: R.perFile, hits: args.has('--list') ? R.hits.map(({ file, line, kind, term }) => ({ file, line, kind, term })) : undefined })); process.exit(0); }
  if (args.has('--list')) { for (const h of R.hits) console.log(`${h.file}${h.name ? ' (file name)' : ':' + h.line}\t${h.kind}\t${h.term}`); process.exit(0); }
  const pad = (s, n) => String(s).padEnd(n), num = n => String(n).padStart(8);
  console.log(`Borrowed terms looked for: ${Object.entries(R.terms.count).map(([k, n]) => `${n} ${k}`).join(', ')} (from ${R.terms.cards} cards in ${R.terms.universes.length} universes)`);
  console.log(`Scanned ${R.scanned} files and ${R.named} file names in ${Date.now() - t0} ms\n`);
  console.log(pad('Category', 32) + num('matches') + num('files'));
  for (const c of CATEGORIES) console.log(pad(c, 32) + num(R.perCategory[c].matches) + num(R.perCategory[c].files));
  console.log(pad('TOTAL', 32) + num(R.total) + num(R.files) + '\n');
  console.log('By kind of term: ' + Object.entries(R.perKind).map(([k, n]) => `${k} ${n}`).join(', ') + '\n');
  const n = args.has('--all') ? Infinity : 40, files = Object.entries(R.perFile).sort((a, b) => b[1] - a[1]);
  console.log(pad('File', 52) + num('matches')); for (const [f, c] of files.slice(0, n)) console.log(pad(f, 52) + num(c));
  if (files.length > n) console.log(`… and ${files.length - n} more files (--all shows them, --list shows every match)`);
}
