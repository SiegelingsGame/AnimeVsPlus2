/* ANIME VS+ Adventure — static game data.
 * Element / enhancer rules are adapted from the Discord version of ANIME VS+
 * (crown_utilities.element_mapping / enhancer_mapping), rescaled for this game.
 */
(function (root) {
  'use strict';

  // ---------- Stamina costs (the 80/30/10 system) ----------
  const COST = { basic: 10, special: 30, ultimate: 80, enhancer: 20, block: 20 };
  const MAX_STAMINA = 100;
  const FOCUS_THRESHOLD = 10;   // standard Basic cost used in guides and AI heuristics
  const FOCUS_RECOVERY = 90;    // stamina after focusing
  const UNBOUND = { staminaThreshold: 15, traitLevel: 6 };
  // Siegelings universe trait (js/traits.js): Notch Link counts living allies, Reactions reward switching elements.
  const SIEGELING = { maxLinks: 3, linkDmg: 0.08, linkGuard: 0.05, reaction: 0.25, shieldEvery: 3, shieldPct: 0.04, resolveAp: 10 };
  // The ten original traits being playtested beside the universe traits (rules: NEW_TRAITS in js/traits.js).
  // on: offer them in Gear. Flat numbers (ap, bank, link) are multiplied by the fighter's tier and level scale where noted.
  const NEW_TRAITS = {
    on: true,
    crescendo: { ap: 4 },                                  // AP per Focus: ap x tier x Focus count
    counterguard: { base: 5, gain: 15 },                   // Resolve: (base + gain x Blocks made) x tier, to ATK and DEF
    reservoir: { bank: 4, block: 2, cap: 0 },              // AP banked a turn (x tier x level scale); Block banks `block` times that; cap 0 = none
    phases: { combo: 0.1, lowHp: 0.5 },
    rival: { tierPct: 1, hp: 50 },                         // foe Focus: tier x tierPct % ATK and DEF; Resolve: hp x every Focus in the battle
    zeroPoint: { focusST: 100, copyPower: 0.5, copyHp: 1 },
    lastStand: { hp: 0.01 },
    finalHour: { clock: 12, turn: 1, block: 2, blockHp: 0.1, bossHp: 0.5 },
    linkChain: { link: 0.08, same: 0.25, ap: 10 },
  };
  const WIND = { share: { party: 0.4, enemy: 0.25 } };   // a Wind crit or saved miss adds this share of its damage to that side's wind power for the battle
  const RECKLESS = { recoilChance: 0.5, recoil: 0.4, recoilResolved: 0.5 };   // after a Reckless hit: this chance of recoil (share of the damage), otherwise the next turn is lost
  const BLITZ_MAX = 50;         // can only blitz at or below this stamina
  const RESOLVE_STAMINA = 60;
  const RESOLVE_UNLOCK = 4;     // Resolve and Blitz both unlock at this level (and only after a Focus in battle)
  // Max HP drives Focus, Blitz and Resolve. Fortitude = share of max HP (at least `fortitudeMin`).
  // Focus heals fortitude and adds fortitude × tier / tierDiv + statShare of current ATK/DEF (Blitz: same stats, no heal,
  // plus (Speed + ST spent + tier) / 2). Resolve heals healMin–healMax of max HP + ½ × RESOLVE_STAMINA × tier.
  const FOCUS_RULES = { fortitudeShare: 0.1, fortitudeMin: 50, tierDiv: 20, statShare: 0.05 };
  // Resolve ATK gain = ATK × (atkBase + atkMissing × share of max HP missing before the heal): the more hurt, the harder it hits back.
  const DIGIVOLUTION = {
    freeFocusRound: 3, doubleFocusRound: 2, skipFocusRound: 2,
    // Next available card in each line represented in the roster.
    next: {
      Agumon: 'Metal Greymon', Gabumon: 'Weregarurumon', Biyomon: 'Garudamon',
      Gatomon: 'Magnadramon', Gomamon: 'Zudomon', Palmon: 'Lillymon',
      Patamon: 'Magnaangemon', Tentomon: 'Megakabuterimon', Wendigomon: 'Cherubimon',
      Kuramon: 'Tsumemon', Tsumemon: 'Keramon', Keramon: 'Chrysalimon',
      Chrysalimon: 'Infermon', Infermon: 'Diaboromon', Diaboromon: 'Armageddemon',
      Omnimon: 'Omnimon Merciful Mode',
    },
  };
  const RESOLVE_RULES = { healMin: 0.25, healMax: 0.34, atkBase: 0.1, atkMissing: 0.5, defLoss: 0.3 };

  // Engagement is the core of damage: base damage = move AP × engagement multiplier.
  // The multiplier comes from the attacker's ATK ÷ the target's DEF, read off `curve`
  // (points [ratio, multiplier], straight lines between them, flat past both ends).
  // `bands` only name stretches of the curve for the UI and log (lowest `from` first).
  // Godot: `curve` maps to a Curve resource sampled at ATK/DEF.
  const ENGAGEMENT = {
    curve: [[0.25, 0.28], [0.5, 0.5], [0.75, 0.87], [1, 1.3], [1.5, 1.7], [2, 2.0], [3, 2.3]],
    variance: 0.05,             // ± spread on every hit before the d20 roll
    bands: [
      { key: 'OUTMATCHED',   name: 'Outmatched',   emoji: '🧱', from: 0 },
      { key: 'DISADVANTAGE', name: 'Disadvantage', emoji: '⬇️', from: 0.5 },
      { key: 'EVEN',         name: 'Even',         emoji: '⚖️', from: 0.95 },
      { key: 'ADVANTAGE',    name: 'Advantage',    emoji: '⬆️', from: 1.05 },
      { key: 'OVERPOWER',    name: 'Overpower',    emoji: '💪', from: 2 },
    ],
  };
  // Level gap: on top of the per-level growth in baseStats / moveAP, foes above the party's average level
  // get stronger for every level of difference, and foes well below it get weaker. Applied once at battle start.
  const LEVEL_GAP = {
    above: { hp: 0.08, atk: 0.045, def: 0.045, ap: 0.045 },   // per level the foe is above the party
    below: { hp: 0.03, atk: 0.02, def: 0.02, ap: 0.02 },       // per level below, after the grace levels
    graceBelow: 3,      // foes up to this many levels below are not weakened (boss minions sit 2-3 below)
    maxGap: 30,         // gap is capped here
    minMult: 0.55,      // weakest a far-below foe can get
  };
  // Early-battle scaling while the party is still unlocking abilities (levels 1–4, before Ultimate at SLOT_UNLOCK.ultimate).
  // Applied once at battle start to non-boss foes at or below maxLevel so the first few fights stay snappy while learning moves.
  // Godot: Array/Dictionary Resource keyed by rounded party average level.
  const EARLY_BATTLE = {
    maxLevel: 4,
    byLevel: {
      1: { hp: 0.45, atk: 0.80, def: 0.80, ap: 0.85, guardCap: 0, shield: 0.25 },
      2: { hp: 0.56, atk: 0.86, def: 0.86, ap: 0.90, guardCap: 1, shield: 0.45 },
      3: { hp: 0.68, atk: 0.91, def: 0.91, ap: 0.94, guardCap: 1, shield: 0.65 },
      4: { hp: 0.78, atk: 0.95, def: 0.95, ap: 0.97, guardCap: 2, shield: 0.85 },
    },
    perExtraFoeHp: 0.16,
    minHpMult: 0.35,
  };
  // Portal zones (Pokémon, Digital World, Wall Maria, Crystalfront, Anime Journeys) and universe domain bosses
  // scale to the party's highest fighter: a foe is never below its authored level, and rises to
  // top + offset (+ bossOffset for bosses), capped at cap. See AVEngine.zoneLevel.
  // areaBand: expansion-area foes stop rising this many levels above their authored level. Set it to null to switch the band off.
  const ZONE_SCALE = { areaCatchUpGap: 2, areaCatchUpRate: 1.5, offset: -1, bossOffset: 2, cap: 100, areaBand: { foe: 8, boss: 10 } };
  // Win spin: beating a card that doubles as a summon in its own zone (wild Pokémon, Digital World Digimon) spins a reel.
  // weights pick the outcome with the seeded RNG; a card you already own as a fighter rerolls 'fighter' to 'summon'.
  // Summons for cards without one in VS.pets are built from the card: power = summonBase + summonPerLevel × foe level.
  const WIN_SPIN = {
    zones: ['pokemon', 'digital'],
    outcomes: [
      { key: 'none', label: 'No capture', icon: '💨', weight: 45 },
      { key: 'fighter', label: 'Joins as fighter', icon: '⚔️', weight: 25 },
      { key: 'summon', label: 'Joins as summon', icon: '✨', weight: 30 },
    ],
    bossBonus: { fighter: 15, summon: 10 },   // extra weight when the foe was a zone boss
    summonBase: 40, summonPerLevel: 1.5, summonMax: 300,
  };
  const MIN_DAMAGE = 50;        // every landed hit deals at least this much before the roll

  // Level at which each move slot unlocks.
  // A premade fighter starts here: every move slot, Resolve, summons and training are open, and level 6 opens the Tales and universe bosses.
  const PREMADE_LEVEL = 5;
  // Who "Select A Premade" offers. source 'recruits': the people of the five worlds who can be recruited (RECRUITS rows whose
  // `world` is listed here and who are not Rangers), ten a world, and on the sixth tile (`unbound.key`) the Phoenix Rangers (eighteen: the ten who went out, then the eight with `home` in RECRUITS; after them the `bonus` heroes)
  // (RECRUITS rows with `ranger`). source 'cards': the old cast (AVVS.cards), as before.
  // `colors` paint a world's tile: [dark, main, glow]. Godot: one Resource; the picker scene reads `source`.
  // `unbound`: the sixth tile. `name` is what it is called until the story tells the world's own name; `named` is that name, which
  // is deliberately NOT written in clear anywhere in this repo (tools/test_bastion.js checks it by hash). Read it only through
  // unboundName(revealed). `line` stands where the other tiles list two traits; `self` is said when a step frees the Ranger you are.
  const PREMADES = { source: 'recruits', worlds: ['anchors', 'magik', 'supercity', 'sinners', 'rifters', 'unbound'],
    colors: { anchors: ['#173a2a', '#2f9e62', '#ffe066'], magik: ['#2a0f4a', '#6a3fd6', '#ff4fa7'], supercity: ['#0f2a4a', '#2f7fd6', '#7be0ff'], sinners: ['#3a1410', '#b5482a', '#ffb347'], rifters: ['#10303a', '#1f9aa8', '#9dff6a'], unbound: ['#3a1030', '#d64a6a', '#ffd166'] },
    // `creatures`: a tile that also offers creature cards as heroes, after its people: every card of `universe` whose sprite sheet is
    // animated (AVEngine.premadeCreatures; nothing is listed by hand, so a creature that gains animations appears by itself).
    // `heading` and `people` name the two groups on the hero screen; `about` is the creature's blurb ({rarity} {element}).
    creatures: { anchors: { universe: 'Siegelings', heading: 'Siegelings', people: 'People', about: 'A {rarity} {element} Siegeling, one of the creatures the Knights and squires bond with. It fights as itself: its own three moves and the Notch Link trait.' } },
    unbound: { key: 'unbound', name: 'Unbound', named: [14, 18, 26, 230, 252, 250], line: 'The Phoenix Rangers', self: '{name} is free. That is you: nobody new joins here.' } };
  /** The sixth world's name as a player may read it: 'Unbound' until the story has told its own name (`revealed`), then that name. */
  const unboundName = revealed => revealed ? String.fromCharCode(...PREMADES.unbound.named.map((n, i) => n ^ (90 + i * 13))) : PREMADES.unbound.name;
  // A summon whose record has `mix` (Bobo, js/bastion.js) strikes with the caller's own Basic and Special fused, as a Draconic hit does:
  // fixed damage = `share` × (Basic power + Special power), with both elements' effects at the same share. A caller with no Special yet mixes the Basic alone.
  const SUMMON_MIX = { share: 0.4 };
  const SLOT_UNLOCK = { basic: 1, special: 3, enhancer: 2, ultimate: 5 };
  const TALISMAN_PRICE = 120;
  const MOVE_ARMS = {
    maxLevel: 10, apPerLevel: 0.05, xpPerUse: 4,
    xpBase: { basic: 8, special: 12, ultimate: 18, enhancer: 12 },
    xpApDiv: { attack: 40, enhancer: 12 }, xpPerLevel: 3,
    // Uses in battle before the wearer learns the arm for good (no Essence cost).
    learnUses: { basic: 12, special: 10, ultimate: 6, enhancer: 8 },
    // learnBase/learnApDiv/learnPerLevel set an arm's Essence value; dismantling returns dismantleShare of it.
    learnBase: { basic: 100, special: 160, ultimate: 240, enhancer: 140 },
    learnApDiv: { attack: 8, enhancer: 2 }, learnPerLevel: 15,
    dismantleShare: 0.25, gearEssenceBase: 25, gearEssenceCap: 75, gearPowerDiv: 20,
  };
  // Three currencies. Gold buys goods. Gems pay trainers: the General trainer sells levels (+1 level for
  // base + perLevel × current level gems, up to maxLevel) and the Specialist raises class tier (tierGems[t] to reach
  // tier t; tier t also needs level 1 + tierLevelStep × (t − 1)). Essence crafts talismans
  // and attunes traits (Move Arms are learned by using them). Battles, dismantled arms, and distilled unused moves provide Essence.
  const ECONOMY = {
    maxLevel: 999, maxTier: 10,
    levelGems: { base: 8, perLevel: 1.2 },
    tierGems: [0, 0, 40, 80, 150, 250, 400, 600, 900, 1300, 2000],
    tierLevelStep: 4,
    teachEssence: { basic: 10, special: 20, ultimate: 40, enhancer: 15 }, teachPerLevel: 0.5,
    talismanEssence: 60,
    battleEssence: { base: 2, perRegion: 2, boss: 10, rival: 8 },
    distillShare: 0.5,   // distilling a learned move returns this share of its teach cost as Essence
    startEssence: 20, migrateEssence: 50,
    // Guild Hall (openGuild/guildTrade in js/game.js): guildFee in gold (paid once), gemTradeGold in gold per gem, gemTradePacks in gems.
    guildFee: 1000, gemTradeGold: 40, gemTradePacks: [5, 10, 25, 50],
  };
  // ---------- Field work: wildlife, tools, digging ----------
  // size: 'small' = 🥅 Net, 'medium' = 🪤 Trap, 'large' = hunt only. drops = item ids (FIELD_ITEMS / AVWorld.ITEMS).
  // biomes use the world biome keys (AVWorld biomeAt). Godot: export as a Resource table.
  const WILDLIFE = {
    rabbit:     { name: 'Rabbit', key: 'w_rabbit', size: 'small', biomes: ['outskirts', 'meadow', 'frost'], drops: ['meat'], desc: 'Quick and skittish. Common in grassland.' },
    hare:       { name: 'Hare', key: 'w_hare', size: 'small', biomes: ['meadow', 'highlands'], drops: ['meat', 'pelt'], desc: 'A long-eared runner of open fields.' },
    squirrel:   { name: 'Squirrel', key: 'w_squirrel', size: 'small', biomes: ['grove', 'outskirts'], drops: ['acorn'], desc: 'Hoards acorns in hollow trees.' },
    hedgehog:   { name: 'Hedgehog', key: 'w_hedgehog', size: 'small', biomes: ['meadow', 'grove'], drops: ['herb'], desc: 'Rolls into a spiky ball when startled.' },
    butterfly:  { name: 'Butterfly', key: 'w_butterfly', size: 'small', biomes: ['meadow', 'grove'], drops: ['honey'], desc: 'Drifts between wildflowers.' },
    frog:       { name: 'Frog', key: 'w_frog', size: 'small', biomes: ['marsh', 'coast'], drops: ['herb'], desc: 'Croaks loudly at dusk.' },
    toad:       { name: 'Toad', key: 'w_toad', size: 'small', biomes: ['marsh'], drops: ['herb'], desc: 'Warty and slow, it hides under logs.' },
    crab:       { name: 'Crab', key: 'w_crab', size: 'small', biomes: ['coast'], drops: ['meat'], desc: 'Scuttles sideways along the shore.' },
    mouse:      { name: 'Field Mouse', key: 'w_mouse', size: 'small', biomes: ['outskirts', 'ruins', 'meadow'], drops: ['acorn'], desc: 'Small, fast and everywhere.' },
    firefly:    { name: 'Firefly', key: 'w_firefly', size: 'small', biomes: ['grove', 'marsh', 'rift'], drops: ['honey'], desc: 'Glows softly in dark places.' },
    dragonfly:  { name: 'Dragonfly', key: 'w_dragonfly', size: 'small', biomes: ['marsh', 'coast'], drops: ['feather'], desc: 'Darts over still water.' },
    lizard:     { name: 'Lizard', key: 'w_lizard', size: 'small', biomes: ['ember', 'volcanic', 'ruins'], drops: ['meat'], desc: 'Basks on hot stones.' },
    salamander: { name: 'Salamander', key: 'w_salamander', size: 'small', biomes: ['volcanic', 'ember'], drops: ['herb'], desc: 'Said to be born from flame.' },
    bat:        { name: 'Bat', key: 'w_bat', size: 'small', biomes: ['abyss', 'cave', 'crypt'], drops: ['feather'], desc: 'Hangs in caves and crypts by day.' },
    scorpion:   { name: 'Scorpion', key: 'w_scorpion', size: 'small', biomes: ['ember'], drops: ['meat'], desc: 'Its sting packs a punch. Catch it carefully.' },
    snake:      { name: 'Snake', key: 'w_snake', size: 'medium', biomes: ['ember', 'abyss', 'marsh'], drops: ['meat', 'pelt'], desc: 'Coils in the shade and strikes fast.' },
    fox:        { name: 'Fox', key: 'w_fox', size: 'medium', biomes: ['outskirts', 'rift', 'grove'], drops: ['pelt'], desc: 'Clever and curious about travellers.' },
    arcticfox:  { name: 'Arctic Fox', key: 'w_arcticfox', size: 'medium', biomes: ['frost'], drops: ['pelt'], desc: 'White as snow and hard to spot.' },
    badger:     { name: 'Badger', key: 'w_badger', size: 'medium', biomes: ['grove', 'highlands'], drops: ['pelt'], desc: 'Digs deep burrows and fears nothing.' },
    raccoon:    { name: 'Raccoon', key: 'w_raccoon', size: 'medium', biomes: ['outskirts', 'ruins'], drops: ['acorn'], desc: 'A masked bandit who raids camps.' },
    owl:        { name: 'Owl', key: 'w_owl', size: 'medium', biomes: ['grove', 'crypt'], drops: ['feather'], desc: 'Watches the woods all night.' },
    snowyowl:   { name: 'Snowy Owl', key: 'w_snowyowl', size: 'medium', biomes: ['frost'], drops: ['feather'], desc: 'A silent hunter of the tundra.' },
    crow:       { name: 'Crow', key: 'w_crow', size: 'medium', biomes: ['crypt', 'ruins', 'storm'], drops: ['feather'], desc: 'Collects shiny things from old ruins.' },
    duck:       { name: 'Duck', key: 'w_duck', size: 'medium', biomes: ['marsh', 'coast', 'meadow'], drops: ['meat', 'feather'], desc: 'Paddles in ponds and reeds.' },
    heron:      { name: 'Heron', key: 'w_heron', size: 'medium', biomes: ['marsh', 'coast'], drops: ['feather'], desc: 'Stands perfectly still, then strikes.' },
    turtle:     { name: 'Turtle', key: 'w_turtle', size: 'medium', biomes: ['coast', 'marsh'], drops: ['meat'], desc: 'Slow and patient, it lives a century.' },
    beaver:     { name: 'Beaver', key: 'w_beaver', size: 'medium', biomes: ['marsh', 'grove'], drops: ['pelt', 'wood'], desc: 'Builds dams from felled branches.' },
    armadillo:  { name: 'Armadillo', key: 'w_armadillo', size: 'medium', biomes: ['ember', 'ruins'], drops: ['meat'], desc: 'Armoured from snout to tail.' },
    penguin:    { name: 'Penguin', key: 'w_penguin', size: 'medium', biomes: ['frost'], drops: ['feather'], desc: 'Waddles on land, flies underwater.' },
    vulture:    { name: 'Vulture', key: 'w_vulture', size: 'medium', biomes: ['ember', 'volcanic'], drops: ['feather'], desc: 'Circles patiently over the wastes.' },
    peacock:    { name: 'Peacock', key: 'w_peacock', size: 'medium', biomes: ['highlands', 'rift'], drops: ['feather'], desc: 'Shows off a tail of a hundred eyes.' },
    deer:       { name: 'Deer', key: 'w_deer', size: 'large', biomes: ['outskirts', 'meadow', 'grove', 'frost'], drops: ['meat', 'meat', 'pelt'], desc: 'Graceful and alert. A prized hunt.' },
    boar:       { name: 'Wild Boar', key: 'w_boar', size: 'large', biomes: ['grove', 'highlands', 'outskirts'], drops: ['meat', 'meat', 'pelt'], desc: 'Tusked and bad-tempered.' },
    coyote:     { name: 'Coyote', key: 'w_coyote', size: 'large', biomes: ['ember', 'ruins'], drops: ['pelt', 'meat'], desc: 'Howls at the desert moon.' },
    wolf:       { name: 'Wolf', key: 'w_wolf', size: 'large', biomes: ['frost', 'highlands', 'storm', 'abyss'], drops: ['pelt', 'meat'], desc: 'Hunts in packs through the cold.' },
    camel:      { name: 'Camel', key: 'w_camel', size: 'large', biomes: ['ember'], drops: ['meat', 'pelt'], desc: 'Crosses the dunes for days without water.' },
    reindeer:   { name: 'Reindeer', key: 'w_reindeer', size: 'large', biomes: ['frost'], drops: ['meat', 'pelt'], desc: 'Antlered herder of the snowfields.' },
    polarbear:  { name: 'Polar Bear', key: 'w_polarbear', size: 'large', biomes: ['frost'], drops: ['meat', 'meat', 'pelt'], desc: 'The great white lord of the ice.' },
    bear:       { name: 'Brown Bear', key: 'w_bear', size: 'large', biomes: ['grove', 'highlands'], drops: ['meat', 'meat', 'pelt', 'honey'], desc: 'Loves honey. Do not get between it and a hive.' },
    moose:      { name: 'Moose', key: 'w_moose', size: 'large', biomes: ['marsh', 'frost'], drops: ['meat', 'meat', 'pelt'], desc: 'Towering and wading in cold bogs.' },
    bison:      { name: 'Bison', key: 'w_bison', size: 'large', biomes: ['meadow', 'highlands', 'storm'], drops: ['meat', 'meat', 'pelt'], desc: 'Thunders across the plains in herds.' },
  };
  // Biome lore for the Codex (keys match AVWorld biomeAt). Godot: Resource table.
  const BIOMES = {
    outskirts: { name: 'Verdant Outskirts', icon: '🌿', desc: 'Rolling green hills around Willowmere. Bandits work the roads and boars root in the hedges.' },
    meadow:    { name: 'Meadow', icon: '🌼', desc: 'Open flower fields full of rabbits, butterflies and grazing bison. The gentlest land in the realm.' },
    grove:     { name: 'Ancient Grove', icon: '🌳', desc: 'Old trees with hollow trunks. Owls, squirrels and bears share the shade, and treasure hides in the bark.' },
    coast:     { name: 'Coast', icon: '🏖️', desc: 'Sandy shores and tide pools where crabs, turtles and herons feed.' },
    marsh:     { name: 'Tidal Marsh', icon: '🪷', desc: 'Reeds and black water. Frogs croak, dragonflies dart and moose wade through the bog.' },
    highlands: { name: 'Highlands', icon: '⛰️', desc: 'Windy ridges above the treeline. Wolves and boars roam, and peacocks strut on the cliffs.' },
    ember:     { name: 'Ember Wastes', icon: '🔥', desc: 'Dunes and scorched rock around Sunscar. Scorpions, camels and coyotes survive the heat.' },
    volcanic:  { name: 'Volcanic Crown', icon: '🌋', desc: 'Lava fields under ash skies. Salamanders bask on hot stone while vultures circle.' },
    ruins:     { name: 'Ancient Ruins', icon: '🏛️', desc: 'Toppled columns of a lost empire. Dig here for shards, arrowheads and amphorae.' },
    frost:     { name: 'Frostpeak Range', icon: '❄️', desc: 'Snowfields and frozen forests near Rimehold. Home to penguins, reindeer and the mighty polar bear.' },
    storm:     { name: 'Stormspire City', icon: '🌩️', desc: 'Neon streets and thunderheads around Neon Harbor. Crows nest on the rooftops.' },
    abyss:     { name: 'Abyssal Hollow', icon: '🌑', desc: 'A sunken land of mist and graves around Gloamhaven. Bats and wolves hunt in the dark.' },
    crypt:     { name: 'Cryptlands', icon: '⚰️', desc: 'Tombs and bone fields. Crows and owls keep watch over the dead.' },
    rift:      { name: 'Celestial Rift', icon: '🌕', desc: 'Starlit islands torn from the sky above Starfall Sanctum. Fireflies glow like little stars.' },
    cave:      { name: 'Caves', icon: '🕳️', desc: 'Tunnels, crystal caverns and mines below the world. Bring a pickaxe; bats roost in the dark.' },
  };
  // Catching and hunting rules, plus tuning numbers. Godot: plain Resource.
  const FIELD = {
    wildPerLand: 340,          // one wild animal per this many walkable tiles (overworld + caves)
    digPerLand: 900,           // one dirt mound per this many walkable tiles
    catchChance: { net: 0.7, trap: 0.85 },
    huntChance: 0.6,
    catchEssence: { small: 4, medium: 8, large: 0 },
    firstCatchGold: { small: 30, medium: 60, large: 0 },
    woodPerChop: [1, 3],
    trapWood: 3,               // wood needed to craft one trap at the Bag
    digFindChance: 0.8,        // chance a dirt mound gives a find (else gold or nothing)
    boneFindChance: 0.55,      // with a shovel, chance bones / skeletons also give a fossil
  };
  // Mining (js/game.js mineOre): what each ore pays, in [least, most] before the region's multiplier. `chance` = how often gold comes with
  // the gems; `orb` = chance of a Spirit Orb; `skin` = may hide a boombox skin. An old rock with no kind counts as iron, an old crystal as
  // crystal. Looks: js/cave_props.js ore_<kind>. Godot: Resource table.
  const MINING = {
    copper:  { name: 'copper', gems: [4, 12], gold: [10, 30], chance: 1, spark: '#ff9a5a' },
    iron:    { name: 'iron', gems: [8, 30], gold: [30, 90], chance: 0.18, spark: '#ff8a6b' },
    gold:    { name: 'gold', gems: [6, 16], gold: [40, 110], chance: 1, spark: '#ffd76a' },
    crystal: { name: 'crystal', gems: [20, 60], orb: 0.08, skin: true, spark: '#c9f4ff' },
    diamond: { name: 'diamond', gems: [35, 85], orb: 0.12, skin: true, spark: '#ffffff' },
  };
  // Tools: sold at Outfitters in this order. Each unlocks at a party level (highest fighter) and costs more than the last.
  // `use` ends the sentence "You need a <name> to ..." and `also` is another way to get it (AVEngine.toolNeed).
  // 'consumable' tools are counted (S.ws.tools[id] = number); their price also scales with the region. Godot: Resource table.
  const TOOLS = {
    rod:     { name: 'Fishing Rod', icon: 'tool_rod', level: 1, gold: 120, use: 'fish here', desc: 'Fish at any water.' },
    pickaxe: { name: 'Pickaxe', icon: 'tool_pickaxe', level: 3, gold: 200, use: 'break this', also: 'the first 🪨 rock you inspect may hide one', desc: 'Mine 🪨 ore and 💎 crystals for gems. The first rock you inspect may hand you one for free.' },
    net:     { name: 'Bug Net', icon: 'tool_net', level: 5, gold: 300, use: 'catch it', desc: 'Catch small animals (rabbits, frogs, bats...). Reusable.' },
    axe:     { name: 'Woodcutter Axe', icon: 'tool_axe', level: 8, gold: 450, use: 'chop it down', desc: 'Chop trees for wood. Stumps regrow when you rest at an inn.' },
    shovel:  { name: 'Shovel', icon: 'tool_shovel', level: 12, gold: 650, use: 'dig here', desc: 'Dig up dirt mounds, bones and remains for fossils and relics.' },
    trap:    { name: 'Cage Trap', icon: 'tool_trap', level: 15, gold: 80, consumable: true, use: 'catch it', also: 'you can craft one from wood in the Bag', desc: 'Catch medium animals (foxes, owls, ducks...). Used up when it springs. Craft one from wood in the Bag.' },
    hammer:  { name: 'Hammer', icon: 'tool_hammer', level: 20, gold: 900, use: 'break this wall', desc: 'Smash cracked 🧱 brick walls to find secret stashes.' },
  };
  // Field materials and finds (sellable). value = gold when sold at a shop. Godot: item Resources.
  const FIELD_ITEMS = {
    wood:      { name: 'Firewood', icon: 'i_wood', value: 6, kind: 'mat', desc: 'Chopped with an axe. Craft traps from it.' },
    pelt:      { name: 'Animal Pelt', icon: 'i_pelt', value: 25, kind: 'mat', desc: 'A soft hide from a hunt.' },
    feather:   { name: 'Feather', icon: 'i_feather', value: 12, kind: 'mat', desc: 'A fine plume.' },
    honey:     { name: 'Honeycomb', icon: 'i_honey', value: 18, kind: 'mat', desc: 'Sweet and sticky.' },
    acorn:     { name: 'Acorn', icon: 'i_acorn', value: 4, kind: 'mat', desc: 'A squirrel\'s treasure.' },
    fern:      { name: 'Fern Fossil', icon: 'i_fossil_fern', value: 40, kind: 'find', weight: 20, desc: 'A leaf pressed into stone millions of years ago.' },
    ammonite:  { name: 'Ammonite', icon: 'i_fossil_ammonite', value: 60, kind: 'find', weight: 16, desc: 'A spiral shell from an ancient sea.' },
    trilobite: { name: 'Trilobite', icon: 'i_fossil_trilobite', value: 75, kind: 'find', weight: 12, desc: 'One of the first creatures with eyes.' },
    tooth:     { name: 'Megatooth', icon: 'i_fossil_tooth', value: 90, kind: 'find', weight: 10, desc: 'A giant shark tooth, sharp even now.' },
    dinobone:  { name: 'Dinosaur Bone', icon: 'i_dinobone', value: 120, kind: 'find', weight: 7, desc: 'A thigh bone longer than your arm.' },
    skull:     { name: 'Dino Skull', icon: 'i_fossil_skull', value: 260, kind: 'find', weight: 3, desc: 'A complete fossil skull. Museums would kill for it.' },
    shard:     { name: 'Pottery Shard', icon: 'i_shard', value: 20, kind: 'find', weight: 22, desc: 'Painted clay from a lost village.' },
    arrowhead: { name: 'Flint Arrowhead', icon: 'i_arrowhead', value: 35, kind: 'find', weight: 16, desc: 'Knapped by hand long ago.' },
    amphora:   { name: 'Ancient Amphora', icon: 'i_amphora', value: 150, kind: 'find', weight: 5, desc: 'An unbroken jar, still sealed.' },
  };

  // ---------- Growth points: one per level gained, spent on a growth track ----------
  // A point is worth `levels` extra levels of growth in its track only, so investing every point in one track makes it
  // grow (1 + levels) times as fast as standard. Effects use the same curves as levelling (baseStats, moveAP,
  // enhancer AP), so they stay in proportion from level 2 to 999. Godot: Resource table.
  const GROWTH = {
    tracks: {
      atk:  { name: 'Power', icon: '⚔️', levels: 0.3, desc: 'ATK grows faster.' },
      def:  { name: 'Guard', icon: '🛡️', levels: 0.3, hpLevels: 0.2, desc: 'DEF and max HP grow faster.' },
      spd:  { name: 'Speed', icon: '💨', spdPerPoint: 0.5, maxPoints: 40, desc: 'SPD: act earlier, win more d20 clashes, stronger Blitz. Caps at 40 points (+20 SPD).' },
      tech: { name: 'Technique', icon: '💥', levels: 0.3, desc: 'Basic, Special and Ultimate attack AP grow faster.' },
      enh:  { name: 'Spirit', icon: '✨', levels: 0.6, desc: 'Enhancer AP (buffs, heals, debuffs) grows faster.' },
    },
    order: ['atk', 'def', 'spd', 'tech', 'enh'],
    // Auto plans spend new points on level up by these weights (a capped track is skipped). 'manual' banks them.
    plans: {
      balanced: { name: 'Balanced', weights: { atk: 2, def: 2, spd: 1, tech: 2, enh: 1 } },
      offense:  { name: 'Offense', weights: { atk: 3, tech: 3, spd: 1 } },
      defense:  { name: 'Defense', weights: { def: 4, atk: 1, enh: 1 } },
      speed:    { name: 'Speed', weights: { spd: 3, atk: 2, tech: 1 } },
      support:  { name: 'Support', weights: { enh: 4, def: 2 } },
      manual:   { name: 'Manual', weights: {} },
    },
    defaultPlan: 'balanced',   // engine default: enemies, sims and fighters built off-roster
    playerPlan: 'manual',      // roster fighters: the player picks each point on level up
    respecGems: { base: 20, perPoint: 1 },   // Dojo respec price: base + points spent
  };
  const TRAIN_UNLOCK = 5;
  const SLOT_ORDER = ['basic', 'special', 'ultimate', 'enhancer'];
  const SLOT_LABEL = { basic: 'Basic', special: 'Special', ultimate: 'Ultimate', enhancer: 'Enhancer' };
  // Colors for slot badges / ST tags so Basic / Special / Ultimate / Enhancer are easy to spot.
  const SLOT_COLOR = { basic: '#3d9bff', special: '#ff9f1c', ultimate: '#ff3d7f', enhancer: '#7bd148' };

  // ---------- Elements ----------
  // weak = takes 1.6x from these, resist = takes 0.45x from these.
  const ELEMENTS = {
    PHYSICAL: { emoji: '👊', color: '#d9a066', short: 'Stronger Ultimates at high stamina. Builds Parries.', desc: 'Ultimates used above 80 ST deal 1.5× damage.\nEvery 3rd strike gives you a Parry.', weak: ['PSYCHIC', 'GUN'], resist: ['RECKLESS'] },
    FIRE:     { emoji: '🔥', color: '#ff5a36', short: 'Burns the target for Fire damage each turn.', desc: 'Burn: at the start of each of the target\'s turns, it takes 50% of the damage you dealt. Each burn is half the last, until it would be 5 or less.\nBurn penetrates Shields and stacks.', weak: ['WATER', 'EARTH'], resist: ['ICE', 'NATURE'] },
    ICE:      { emoji: '❄️', color: '#8fd8ff', short: 'Freezes the target every 3rd hit.', desc: 'Every 3rd Ice strike freezes the target, so it loses a turn, and lowers its ATK and DEF.', weak: ['FIRE', 'PHYSICAL'], resist: ['WATER', 'WIND'] },
    WATER:    { emoji: '💧', color: '#3d8bff', short: 'Each hit boosts your Water moves. Builds Shields.', desc: 'Each strike raises the power of all your Water moves.\nEvery 3rd strike gives you a Shield.', weak: ['ELECTRIC', 'NATURE'], resist: ['FIRE', 'ICE'] },
    EARTH:    { emoji: '⛰️', color: '#a0783c', short: 'Penetrates Parries. Gives you a Shield.', desc: 'Penetrates Parries.\nGives you a Shield worth 50% of the damage and raises your DEF.', weak: ['WATER', 'NATURE', 'ICE'], resist: ['ELECTRIC', 'POISON'] },
    ELECTRIC: { emoji: '🌩️', color: '#ffd93d', short: 'Builds Shock to power up your moves.', desc: 'Each hit adds part of its damage to Shock.\nShock raises the power of your moves.\nUsing a move that is not Electric resets Shock to 0.', weak: ['EARTH', 'GRAVITY'], resist: ['WIND', 'GUN'] },
    WIND:     { emoji: '🌪️', color: '#9be8c8', short: 'Never misses. Wind damage grows all battle, for all allies.', desc: 'Never misses.\nEach time a Wind attack crits or would have missed, 40% of its damage is added to every Wind attack your side makes for the rest of the battle.\nThe bonus keeps stacking and is shared by all allies.', weak: ['ICE', 'ELECTRIC'], resist: ['EARTH', 'NATURE'] },
    PSYCHIC:  { emoji: '🔮', color: '#c77dff', short: 'Penetrates Barriers. Lowers ATK and DEF.', desc: 'Penetrates Barriers.\nLowers the target\'s ATK and DEF.\nEvery 3rd hit gives you a Barrier.', weak: ['DARK', 'BLEED'], resist: ['PHYSICAL', 'PSYCHIC'] },
    DEATH:    { emoji: '☠️', color: '#7a7a8c', short: 'Cuts max HP. Executes weak targets.', desc: 'Cuts the target\'s max HP.\nThe damage dealt raises the power of your Death moves.\nExecutes a target at or below 10% of its max HP.', weak: ['LIFE', 'LIGHT'], resist: ['POISON', 'DEATH'] },
    LIFE:     { emoji: '❤️‍🔥', color: '#ff6fa5', short: 'Steals max HP and heals you.', desc: 'Steals max HP from the target.\nHeals you for 40% of the damage.', weak: ['DEATH', 'POISON'], resist: ['LIFE', 'NATURE'] },
    LIGHT:    { emoji: '🌕', color: '#fff2a8', short: 'Raises ATK. Stored Light bursts when the target Focuses.', desc: 'Raises your ATK.\n40% of the damage is stored on the target as Light. When the target Focuses, the stored Light hits it all at once.', weak: ['DARK', 'DEATH'], resist: ['LIGHT', 'LIFE'] },
    DARK:     { emoji: '🌑', color: '#5b4b8a', short: 'Penetrates all protections. Drains stamina.', desc: 'Penetrates Shields, Barriers and Parries.\nDrains 15 ST from the target.', weak: ['LIGHT', 'ENERGY'], resist: ['DARK', 'PSYCHIC', 'DEATH'] },
    ROT:      { emoji: '🩻', color: '#9a8a4a', short: 'Rots the target. Rot eats away its max HP.', desc: 'The hit itself deals no damage. It adds Rot instead, and penetrates Shields and Parries.\nEach hit adds Rot: 45% of the hit, up to 25% of the target\'s max HP.\nEach time the target attacks or Blitzes, its max HP drops by the Rot stored. Current HP only drops if it is above the new max.\nBlocking sets off half of it, and never less than 10.\nEach Focus halves the Rot stored. A Blitz does not.', weak: ['FIRE', 'LIFE'], resist: ['ROT', 'POISON'] },
    POISON:   { emoji: '🧪', color: '#7bd148', short: 'Poisons the target. Hurts it when it attacks or Blitzes.', desc: 'The hit itself deals no damage. It adds Poison instead, and penetrates Shields and Parries.\nEach hit adds Poison: 60% of the hit, up to 30% of the target\'s max HP.\nPoison hurts the target each time it attacks or Blitzes.\nBlocking sets off half of it, and never less than 10.\nEach Focus halves the Poison stored. A Blitz does not.', weak: ['PSYCHIC', 'LIFE'], resist: ['POISON', 'NATURE'] },
    RANGED:   { emoji: '🏹', color: '#c2b280', short: 'Ranged Specials and Ultimates hit harder. Gains accuracy.', desc: 'Ranged Specials and Ultimates deal 1.4× damage. Ranged Basics do not.\nEvery 3rd Ranged attack gains accuracy.', weak: ['WIND', 'SWORD'], resist: ['GUN'] },
    GUN:      { emoji: '🔫', color: '#9aa5b1', short: 'Penetrates Shields. Can strike twice.', desc: 'Penetrates Shields.\n40% chance to strike twice. A double strike also lowers the target\'s DEF.', weak: ['SWORD', 'WIND'], resist: ['RANGED'] },
    NATURE:   { emoji: '🌿', color: '#4caf50', short: 'Saps ATK and DEF. Heals you.', desc: 'Lowers the target\'s ATK and DEF.\nHeals you and raises your max HP by 35% of the damage.', weak: ['FIRE', 'POISON'], resist: ['WATER', 'EARTH'] },
    SLEEP:    { emoji: '💤', color: '#8ea6ff', short: 'Penetrates Shields and Parries. Puts the target to sleep.', desc: 'Penetrates Shields and Parries.\nEvery 2nd hit adds Rest: the target must sleep through turns before it can Focus, and takes damage while asleep.', weak: ['ELECTRIC', 'RECKLESS'], resist: ['PSYCHIC'] },
    BLEED:    { emoji: '🩸', color: '#b3001b', short: 'Penetrates Parries. Every 2nd hit deals bonus Bleed damage.', desc: 'Penetrates Parries.\nEvery 2nd hit deals bonus Bleed damage: 10 × the turn number plus 5% of the target\'s HP.', weak: ['LIFE', 'ICE'], resist: ['POISON'] },
    SWORD:    { emoji: '⚔️', color: '#e0e0e0', short: 'Every 3rd attack is a Critical Strike.', desc: 'Every 3rd attack is a Critical Strike and raises your ATK.', weak: ['GUN', 'GRAVITY'], resist: ['PHYSICAL', 'BLEED'] },
    GRAVITY:  { emoji: '🪐', color: '#6f5bd6', short: 'Stops Blocks. Penetrates Barriers and Parries.', desc: 'Stops the target from Blocking and lowers its DEF.\nPenetrates Barriers and Parries.', weak: ['TIME', 'PSYCHIC'], resist: ['PHYSICAL', 'RANGED'] },
    TIME:     { emoji: '⌛', color: '#e6c36a', short: 'Penetrates Barriers and Parries. Grows stronger each turn.', desc: 'Penetrates Barriers and Parries.\nAfter you strike, your DEF is ×1.5 until your next turn.\nPower grows with the turn count.', weak: ['DARK', 'GRAVITY'], resist: ['TIME'] },
    ENERGY:   { emoji: '🧿', color: '#3be8ff', short: 'Crits far more often. Crits penetrate all protections.', desc: 'Much higher chance to crit.\nCritical hits penetrate Shields, Barriers and Parries.', weak: ['DARK', 'GRAVITY'], resist: ['ELECTRIC'] },
    RECKLESS: { emoji: '♻️', color: '#ff9f1c', short: 'Double damage. Then a toss-up: take recoil or lose a turn.', desc: 'Deals 2× damage, or 3× once you have Resolved.\nAfter each hit it is a toss-up: you take 40% of the damage as recoil, or you lose your next turn. Never both.\nRecoil cannot kill you.', weak: ['SLEEP', 'GRAVITY'], resist: ['PHYSICAL'] },
    DRACONIC: { emoji: '🐲', color: '#ff3d7f', short: 'Ultimate only. Fuses your Basic and Special into one hit.', desc: 'Ultimate only.\nFuses your Basic and Special: deals their base power added together, and applies both of their element effects.\nThe damage is fixed. Your ATK and the target\'s DEF do not change it.\nIt penetrates whatever either of the two elements penetrates. Fire with Poison penetrates Shields and Parries, but not Barriers.\nIt can miss and can crit for 2.5× damage, and the fused elements bring their own rules: with Wind it never misses, with Ranged it gains accuracy, and with Energy it crits more often and those crits penetrate everything.', weak: ['ICE', 'DRACONIC'], resist: ['FIRE', 'WATER', 'ELECTRIC', 'EARTH'] },
  };
  // The Crown Rift universes are not part of normal play: no premades, recruits, region foes, trials, rift bosses or
  // guide entries. Their fighters and gear still turn up on a few Abyss floors as an Easter egg.
  const HIDDEN_UNIVERSES = ['Crown Rift Slayers', 'Crown Rift Madness', 'Crown Rift Awakening'];
  // Cards the database export marks unavailable (av: false) that the game offers anyway, by universe. Every Pokémon
  // card (starters like Charmander, Squirtle and Bulbasaur, their evolutions and the raid legendaries) is playable
  // and recruitable; the human trainers and teams keep the export's flag. BOSS and SKIN cards stay excluded everywhere.
  const CARD_UNLOCKS = {
    Pokemon: { except: ['Ash Ketchum', 'Blue', 'Brock', 'Dawn', 'May', 'Misty', 'Red', 'Stephen Stone', 'Team Aqua', 'Team Galactic', 'Team Magma', 'Team Rocket', 'Zinnia'] },
  };
  const cardUnlockedByRule = c => !!CARD_UNLOCKS[c.u] && !CARD_UNLOCKS[c.u].except.includes(c.n);
  // Fighters the export marks unavailable and no rule above unlocks are the original game's Dungeon, Scenario, Destiny,
  // Raid and Tales characters. They start hidden in the premade picker; each one you meet in battle joins the player
  // profile's found list (`found` below: a Set of cardKey values) and becomes playable and recruitable. BOSS and SKIN
  // cards are never playable. Names repeat across universes ("King"), so the key includes the universe.
  const cardKey = c => `${c.u}|${c.n}`;
  // Which universes' fighters roam each region as foes, and the card tiers that appear there (index = region).
  const REGION_FOES = {
    unis: [
      ['Naruto', 'Pokemon', 'One Piece', 'My Hero Academia', 'Black Clover', 'Demon Slayer'],
      ['Dragon Ball Z', 'Fairy Tail', 'Fate', 'Bleach', 'League Of Legends', 'Attack On Titan'],
      ['7ds', 'Souls', 'Digimon', 'Pokemon', 'Black Clover', 'Bleach'],
      ['Persona', 'Solo Leveling', 'One Punch Man', 'Death Note', 'Overlord', 'Chainsawman'],
      ['Jujutsu Kaisen', 'Soul Eater', 'God Of War', 'YuYu Hakusho', 'That Time I Got Reincarnated as a Slime', 'Full Metal Alchemist'],
      ['Dragon Ball Z', 'Souls', 'Jujutsu Kaisen', 'Bleach'],
    ],
    tiers: [[1, 3], [2, 4], [3, 6], [4, 7], [5, 9], [6, 10]],
  };
  const tierFitsRegion = (c, ri) => c.t >= REGION_FOES.tiers[ri][0] && c.t <= REGION_FOES.tiers[ri][1];
  /** A card roams a region when its universe is there and its tier fits. A hidden fighter whose tier fits none of its
   *  universe's regions would never be met, so it roams the last region that lists its universe instead. Card tier
   *  barely changes an enemy's strength (stats are scaled against the median of its own tier), so this is safe. */
  const cardRoamsRegion = (c, ri) => {
    if (!REGION_FOES.unis[ri].includes(c.u)) return false;
    if (tierFitsRegion(c, ri)) return true;
    if (!cardFindable(c)) return false;
    const regions = REGION_FOES.unis.map((us, r) => us.includes(c.u) ? r : -1).filter(r => r >= 0);
    return !regions.some(r => tierFitsRegion(c, r)) && ri === regions[regions.length - 1];
  };
  const cardFindable = c => !!c && !c.av && !cardUnlockedByRule(c) && c.d !== 'BOSS' && c.d !== 'SKIN';
  const cardAvailable = (c, found) => !!c && (c.av || cardUnlockedByRule(c) || (!!found && cardFindable(c) && found.has(cardKey(c))));
  // Death: share of damage dealt that becomes Death-move AP ("reap"), capped at capPerLevel * level + capBase.
  const DEATH_REAP = { mult: 0.1, mageMult: 0.15, capPerLevel: 60, capBase: 100 };
  // Burn halves at the start of each of the burning fighter's turns and ends once the next tick would be <= this.
  const BURN_END = 5;
  const PLAYABLE_ELEMENTS = Object.keys(ELEMENTS).filter(e => e !== 'DRACONIC');
  const STARTER_ELEMENTS = {
    FIGHTER: ['PHYSICAL', 'RECKLESS', 'SWORD', 'ENERGY', 'RANGED', 'BLEED'],
    MAGE: ['FIRE', 'EARTH', 'WIND', 'WATER', 'ELECTRIC', 'ICE'],
    RANGER: ['RANGED', 'GUN', 'SLEEP', 'NATURE', 'POISON', 'ENERGY'],
    TANK: ['PHYSICAL', 'RECKLESS', 'WATER', 'EARTH', 'LIFE', 'GRAVITY'],
    ASSASSIN: ['GUN', 'SLEEP', 'BLEED', 'POISON', 'SWORD', 'DARK'],
    HEALER: ['LIFE', 'NATURE', 'LIGHT', 'SLEEP', 'PSYCHIC', 'DEATH'],
    SUMMONER: ['LIFE', 'DARK', 'LIGHT', 'DEATH', 'PSYCHIC', 'NATURE'],
    SWORDSMAN: ['SWORD', 'BLEED', 'PHYSICAL', 'DEATH', 'RECKLESS', 'LIGHT'],
    TACTICIAN: ['TIME', 'GRAVITY', 'SLEEP', 'ENERGY', 'POISON', 'PSYCHIC'],
    MONSTROSITY: ['RECKLESS', 'BLEED', 'POISON', 'ROT', 'DARK', 'DEATH'],
  };
  // Each class chooses a Special branch at Lv 3, then an Ultimate specialty at Lv 5.
  // Entries are [subclass name, [[ultimate element, speciality name], ...]].
  const MOVE_TREES = {
    FIGHTER: {
      PHYSICAL: ['Brawler', [['PHYSICAL', 'Iron Fist'], ['RANGED', 'Battle Archer'], ['RECKLESS', 'Berserker']]],
      RECKLESS: ['Vanguard', [['RECKLESS', 'Warbringer'], ['SWORD', 'Blade Vanguard'], ['BLEED', 'Blood Vanguard']]],
      SWORD: ['Duelist', [['SWORD', 'Blademaster'], ['PHYSICAL', 'Close Quarters Expert'], ['BLEED', 'Blood Duelist']]],
    },
    MAGE: {
      FIRE: ['Pyromancer', [['FIRE', 'Inferno Mage'], ['ELECTRIC', 'Stormcaller'], ['LIGHT', 'Sun Mage']]],
      WATER: ['Tidecaller', [['WATER', 'Tide Master'], ['ICE', 'Frostweaver'], ['LIFE', 'Springkeeper']]],
      EARTH: ['Geomancer', [['EARTH', 'Stone Shaper'], ['NATURE', 'Grove Mage'], ['WIND', 'Sky Shaper']]],
    },
    RANGER: {
      RANGED: ['Marksman', [['RANGED', 'Eagle Eye'], ['GUN', 'Sharpshooter'], ['ENERGY', 'Arcane Sniper']]],
      GUN: ['Gunslinger', [['GUN', 'Deadeye'], ['RANGED', 'Trail Shooter'], ['RECKLESS', 'Outlaw']]],
      SLEEP: ['Trapper', [['SLEEP', 'Dream Hunter'], ['POISON', 'Venom Trapper'], ['RANGED', 'Ambusher']]],
    },
    TANK: {
      PHYSICAL: ['Juggernaut', [['PHYSICAL', 'Iron Wall'], ['RECKLESS', 'Rampart Breaker'], ['LIFE', 'Life Guard']]],
      LIFE: ['Warden', [['LIFE', 'Vital Warden'], ['DEATH', 'Grave Warden'], ['DARK', 'Night Warden']]],
      EARTH: ['Bulwark', [['EARTH', 'Stone Bulwark'], ['GRAVITY', 'Gravity Anchor'], ['LIFE', 'Living Bastion']]],
    },
    HEALER: {
      LIFE: ['Restorer', [['LIFE', 'Life Weaver'], ['NATURE', 'Herbalist'], ['SLEEP', 'Dream Healer']]],
      DEATH: ['Soulmender', [['DEATH', 'Reaper Medic'], ['BLEED', 'Blood Mender'], ['POISON', 'Toxic Surgeon']]],
      SLEEP: ['Dreamkeeper', [['SLEEP', 'Dream Guardian'], ['DEATH', 'Last Rites'], ['ROT', 'Plague Doctor']]],
    },
    ASSASSIN: {
      SWORD: ['Shadowblade', [['SWORD', 'Silent Blade'], ['BLEED', 'Bloodblade'], ['DARK', 'Nightblade']]],
      POISON: ['Venomist', [['POISON', 'Toxin Master'], ['ROT', 'Blight Stalker'], ['DEATH', 'Death Dealer']]],
      GUN: ['Hitman', [['GUN', 'Quickdraw'], ['RANGED', 'Longshot'], ['SWORD', 'Gunblade']]],
    },
    SWORDSMAN: {
      SWORD: ['Sword Saint', [['SWORD', 'Master of Blades'], ['RECKLESS', 'Frenzied Blade'], ['BLEED', 'Crimson Blade']]],
      RECKLESS: ['Ravager', [['RECKLESS', 'Wild Edge'], ['SWORD', 'Tempered Edge'], ['BLEED', 'Blood Edge']]],
      BLEED: ['Blood Knight', [['BLEED', 'Hemomancer'], ['RECKLESS', 'Blood Frenzy'], ['SWORD', 'Scarlet Sword']]],
    },
    MONSTROSITY: {
      PHYSICAL: ['Behemoth', [['PHYSICAL', 'Colossus'], ['RECKLESS', 'Rampager'], ['BLEED', 'Rending Beast']]],
      DARK: ['Nightmare', [['DARK', 'Abyssal Horror'], ['LIFE', 'Life Eater'], ['DEATH', 'Doombringer']]],
      BLEED: ['Ravener', [['BLEED', 'Blood Beast'], ['POISON', 'Venom Beast'], ['ROT', 'Blight Beast']]],
    },
    SUMMONER: {
      PSYCHIC: ['Mindbinder', [['PSYCHIC', 'Mind Sovereign'], ['ENERGY', 'Astral Conjurer'], ['DRACONIC', 'Dragon Caller']]],
      ENERGY: ['Arcanist', [['ENERGY', 'Arcane Master'], ['ELECTRIC', 'Storm Conjurer'], ['NATURE', 'Grove Conjurer']]],
      TIME: ['Chronomancer', [['TIME', 'Time Weaver'], ['GRAVITY', 'Void Conjurer'], ['DARK', 'Shadow Conjurer']]],
    },
    TACTICIAN: {
      TIME: ['Strategist', [['TIME', 'Grand Strategist'], ['GRAVITY', 'Gravity Marshal'], ['DARK', 'Shadow Marshal']]],
      POISON: ['Saboteur', [['POISON', 'Toxin Strategist'], ['ROT', 'Blight Planner'], ['SLEEP', 'Silent Schemer']]],
      SLEEP: ['Controller', [['SLEEP', 'Dream Strategist'], ['BLEED', 'Crimson Planner'], ['DEATH', 'Endgame Master']]],
    },
  };
  // Animated subclass fighters generated by tools/build_subclass_sprites.js (specs in tools/subclass_sprites.js).
  const SUBCLASS_SPRITES = {
    FIGHTER: { PHYSICAL: 'sc_brawler', RECKLESS: 'sc_vanguard', SWORD: 'sc_duelist' },
    MAGE: { FIRE: 'sc_pyromancer', WATER: 'sc_tidecaller', EARTH: 'sc_geomancer' },
    RANGER: { RANGED: 'sc_marksman', GUN: 'sc_gunslinger', SLEEP: 'sc_trapper' },
    TANK: { PHYSICAL: 'sc_juggernaut', LIFE: 'sc_warden', EARTH: 'sc_bulwark' },
    HEALER: { LIFE: 'sc_restorer', DEATH: 'sc_soulmender', SLEEP: 'sc_dreamkeeper' },
    ASSASSIN: { SWORD: 'sc_shadowblade', POISON: 'sc_venomist', GUN: 'sc_hitman' },
    SWORDSMAN: { SWORD: 'sc_swordsaint', RECKLESS: 'sc_ravager', BLEED: 'sc_bloodknight' },
    MONSTROSITY: { PHYSICAL: 'sc_behemoth', DARK: 'sc_nightmare', BLEED: 'sc_ravener' },
    SUMMONER: { PSYCHIC: 'sc_mindbinder', ENERGY: 'sc_arcanist', TIME: 'sc_chronomancer' },
    TACTICIAN: { TIME: 'sc_strategist', POISON: 'sc_saboteur', SLEEP: 'sc_controller' },
  };
  // Moves that are "physical" for the Mage bonus.
  const NON_MAGIC = ['PHYSICAL', 'RANGED', 'RECKLESS', 'SWORD', 'GUN'];

  const PROTECTION_EMOJI = { shield: '🌐', barrier: '💠', parry: '🔄' };

  // Move names per element: [basic[], special[], ultimate[]]
  const MOVE_NAMES = {
    PHYSICAL: [['Iron Jab', 'Rising Knee', 'Palm Strike'], ['Hundred Fists', 'Meteor Drop', 'Crushing Hook'], ['Titan Breaker', 'World Splitting Fist', 'Final Impact']],
    FIRE:     [['Ember Jab', 'Flame Palm', 'Cinder Kick'], ['Blazing Arc', 'Inferno Wheel', 'Searing Lance'], ['Phoenix Cataclysm', 'Hellfire Requiem', 'Solar Pyre']],
    ICE:      [['Frost Bite', 'Chill Shard', 'Rime Kick'], ['Glacier Spear', 'Blizzard Fang', 'Frozen Lotus'], ['Absolute Zero', 'Eternal Winter', 'Crystal Coffin']],
    WATER:    [['Splash Lash', 'Tide Palm', 'Ripple Shot'], ['Riptide Spiral', 'Hydro Lance', 'Torrent Blade'], ['Tsunami Requiem', 'Abyssal Maelstrom', 'Ocean\'s Wrath']],
    EARTH:    [['Stone Fist', 'Pebble Burst', 'Quake Stomp'], ['Boulder Crash', 'Fault Line', 'Granite Spire'], ['Continental Drift', 'Tectonic Fury', 'Mountain King']],
    ELECTRIC: [['Spark Tap', 'Static Jolt', 'Volt Kick'], ['Thunder Chain', 'Plasma Edge', 'Storm Rail'], ['Raijin\'s Judgment', 'Gigavolt Lance', 'Heaven\'s Thunderclap']],
    WIND:     [['Gale Slice', 'Breeze Step', 'Air Palm'], ['Cyclone Edge', 'Vacuum Blade', 'Tempest Kick'], ['Heavenly Hurricane', 'Skyrender', 'Eye of the Storm']],
    PSYCHIC:  [['Mind Flick', 'Psi Pulse', 'Thought Spike'], ['Mental Crush', 'Psionic Lance', 'Dream Shatter'], ['Cosmic Mind', 'Ego Collapse', 'Astral Annihilation']],
    DEATH:    [['Grave Touch', 'Soul Nip', 'Bone Rattle'], ['Reaper\'s Cut', 'Wither Hex', 'Coffin Nail'], ['Requiem of Ends', 'Last Rites', 'Underworld Gate']],
    LIFE:     [['Vital Tap', 'Pulse Palm', 'Bloom Strike'], ['Lifeblood Drain', 'Heartseeker', 'Verdant Pulse'], ['Genesis Bloom', 'Eternal Spring', 'Soul Harvest']],
    LIGHT:    [['Glint Shot', 'Radiant Jab', 'Halo Kick'], ['Prism Lance', 'Dawnbreaker', 'Holy Arc'], ['Supernova', 'Judgment of Dawn', 'Celestial Ray']],
    DARK:     [['Shade Claw', 'Umbral Jab', 'Night Slash'], ['Void Fang', 'Eclipse Edge', 'Abyss Grip'], ['Black Moon Requiem', 'Endless Night', 'Oblivion Gate']],
    ROT:      [['Decay Touch', 'Blight Jab', 'Mold Spore'], ['Rotting Grasp', 'Wither Bloom', 'Putrid Wave'], ['Necrotic Plague', 'Grave Rot', 'Ashen Decay']],
    POISON:   [['Toxic Jab', 'Venom Spit', 'Acid Flick'], ['Miasma Wave', 'Viper Fang', 'Plague Lance'], ['Pandemic Bloom', 'Hydra Venom', 'Death Cap Storm']],
    RANGED:   [['Quick Shot', 'Pin Arrow', 'Snap Volley'], ['Piercing Arrow', 'Arrow Rain', 'Hunter\'s Mark'], ['Starfall Barrage', 'Thousand Arrows', 'Skypiercer']],
    GUN:      [['Snap Fire', 'Double Tap', 'Hip Shot'], ['Bullet Storm', 'Ricochet Round', 'Dead Eye'], ['Full Metal Barrage', 'Railgun Finale', 'Last Bullet']],
    NATURE:   [['Vine Whip', 'Thorn Jab', 'Leaf Blade'], ['Bramble Snare', 'Root Crush', 'Petal Storm'], ['World Tree\'s Fury', 'Overgrowth', 'Gaia\'s Embrace']],
    SLEEP:    [['Drowsy Tap', 'Yawn Pulse', 'Lull Strike'], ['Dream Eater', 'Slumber Wave', 'Nightmare Hook'], ['Eternal Slumber', 'Morpheus Gate', 'Lucid Nightmare']],
    BLEED:    [['Nick', 'Paper Cut', 'Serrated Jab'], ['Crimson Rend', 'Hemorrhage', 'Blood Lance'], ['Scarlet Massacre', 'Crimson Requiem', 'Thousand Cuts']],
    SWORD:    [['Quick Draw', 'Slash', 'Iai Cut'], ['Crescent Moon', 'Dragon Fang Slash', 'Twin Blade Dance'], ['Heaven Splitter', 'Thousand Blade Requiem', 'One Sword Style: Void']],
    GRAVITY:  [['Weight Tap', 'Press Down', 'Mass Jab'], ['Gravity Well', 'Crushing Field', 'Orbit Slam'], ['Event Horizon', 'Singularity', 'Planet Fall']],
    TIME:     [['Tick Strike', 'Second Hand', 'Rewind Jab'], ['Clockwork Arc', 'Chrono Lance', 'Paradox Kick'], ['Time Stop: Zero', 'Eternity\'s End', 'Epoch Collapse']],
    ENERGY:   [['Ki Blast', 'Spirit Jab', 'Aura Pulse'], ['Spirit Cannon', 'Aura Burst', 'Chakra Lance'], ['Spirit Bomb Requiem', 'Limit Break Wave', 'Aura Overdrive']],
    RECKLESS: [['Head Butt', 'Wild Swing', 'Body Slam'], ['Kamikaze Rush', 'Berserk Charge', 'Rampage'], ['Suicide Dive', 'All-or-Nothing', 'Mad Blood Finale']],
    DRACONIC: [[], [], ['Dragon Emperor\'s Roar', 'Wyrm Cataclysm', 'Draconic Ascension']],
  };

  // Signature move names for created (custom) fighters, by class. A custom fighter's standard moves are named from
  // here: the Basic by its starting element (STARTER_ELEMENTS), the Lv 3 Special by its subclass element and the
  // Lv 5 Ultimate by its speciality element (MOVE_TREES). Moves learned later still come from the VS+ move pool.
  const CLASS_MOVE_NAMES = {
    FIGHTER: {
      basic: { PHYSICAL: 'Haymaker', RECKLESS: 'Headlong Tackle', SWORD: 'Hilt Bash', ENERGY: 'Ki Knuckle', RANGED: 'Rock Toss', BLEED: 'Knuckle Gash' },
      special: { PHYSICAL: 'Iron Fist Barrage', RECKLESS: 'Vanguard Charge', SWORD: 'Duelist\'s Riposte' },
      ultimate: { PHYSICAL: 'Thousand Fist Finale', RANGED: 'Javelin Storm', RECKLESS: 'Warlord\'s Rampage', SWORD: 'Champion\'s Cleave', BLEED: 'Red Fist Requiem' },
    },
    MAGE: {
      basic: { FIRE: 'Fire Bolt', EARTH: 'Stone Bolt', WIND: 'Wind Bolt', WATER: 'Water Bolt', ELECTRIC: 'Spark Bolt', ICE: 'Frost Bolt' },
      special: { FIRE: 'Fireball', WATER: 'Tidal Orb', EARTH: 'Rock Spire' },
      ultimate: { FIRE: 'Meteor Swarm', ELECTRIC: 'Thunder Sovereign', LIGHT: 'Arcane Sunburst', WATER: 'Grand Deluge', ICE: 'Absolute Blizzard', LIFE: 'Verdant Rebirth', EARTH: 'Earthshaker', NATURE: 'Ancient Grove', WIND: 'Archmage\'s Tempest' },
    },
    RANGER: {
      basic: { RANGED: 'Quick Arrow', GUN: 'Snap Shot', SLEEP: 'Lullaby Dart', NATURE: 'Thorn Arrow', POISON: 'Venom Dart', ENERGY: 'Spirit Arrow' },
      special: { RANGED: 'Volley', GUN: 'Trick Shot', SLEEP: 'Dreamcatcher Shot' },
      ultimate: { RANGED: 'Rain of Arrows', GUN: 'Bullet Hell', ENERGY: 'Star Arrow', RECKLESS: 'Kamikaze Arrow', SLEEP: 'Sandman Barrage', POISON: 'Hydra Volley' },
    },
    TANK: {
      basic: { PHYSICAL: 'Shield Bash', RECKLESS: 'Bulldoze', WATER: 'Tidewall Slam', EARTH: 'Bedrock Punch', LIFE: 'Guardian Pulse', GRAVITY: 'Heavy Slam' },
      special: { PHYSICAL: 'Bulwark Smash', LIFE: 'Aegis Pulse', EARTH: 'Fortress Quake' },
      ultimate: { PHYSICAL: 'Colossus Crush', RECKLESS: 'Juggernaut', LIFE: 'Undying Bastion', DEATH: 'Iron Coffin', DARK: 'Black Fortress', EARTH: 'Mountain Fall', GRAVITY: 'Unmovable Object' },
    },
    HEALER: {
      basic: { LIFE: 'Vital Palm', NATURE: 'Herb Strike', LIGHT: 'Mending Ray', SLEEP: 'Soothing Tap', PSYCHIC: 'Calm Mind', DEATH: 'Last Breath' },
      special: { LIFE: 'Lifebloom', DEATH: 'Mercy Stroke', SLEEP: 'Healing Dream' },
      ultimate: { LIFE: 'Miracle', NATURE: 'Sacred Grove', SLEEP: 'Eternal Rest', DEATH: 'Requiem Bell', BLEED: 'Bloodletting', POISON: 'Bitter Remedy', ROT: 'Plague Doctor' },
    },
    ASSASSIN: {
      basic: { GUN: 'Silenced Shot', SLEEP: 'Sleep Needle', BLEED: 'Throat Nick', POISON: 'Poisoned Blade', SWORD: 'Backstab', DARK: 'Shadow Stab' },
      special: { SWORD: 'Phantom Cut', POISON: 'Viper\'s Kiss', GUN: 'Executioner\'s Shot' },
      ultimate: { SWORD: 'Thousand Shadows', BLEED: 'Crimson Silence', DARK: 'Night Eternal', POISON: 'Black Widow', ROT: 'Silent Plague', DEATH: 'Death Mark', GUN: 'One Shot, One Kill', RANGED: 'Phantom Knives' },
    },
    SWORDSMAN: {
      basic: { SWORD: 'Iaido Slash', BLEED: 'Edge Draw', PHYSICAL: 'Pommel Strike', DEATH: 'Soul Cleave', RECKLESS: 'Wild Blade', LIGHT: 'Gleaming Edge' },
      special: { SWORD: 'Flowing Blade', RECKLESS: 'Berserk Blade', BLEED: 'Crimson Edge' },
      ultimate: { SWORD: 'Sword Saint\'s Verdict', RECKLESS: 'Thousand Blade Storm', BLEED: 'Scarlet Moon Slash' },
    },
    MONSTROSITY: {
      basic: { RECKLESS: 'Savage Lunge', BLEED: 'Rending Claw', POISON: 'Venom Bite', ROT: 'Rotting Maw', DARK: 'Shadow Fang', DEATH: 'Grave Claw' },
      special: { PHYSICAL: 'Brute Smash', DARK: 'Nightmare Maw', BLEED: 'Frenzy Rend' },
      ultimate: { PHYSICAL: 'Titan Stomp', RECKLESS: 'Unchained Beast', BLEED: 'Feeding Frenzy', DARK: 'Abyss Devour', LIFE: 'Regenerating Horror', DEATH: 'Doom Howl', POISON: 'Toxic Hydra', ROT: 'Plague Behemoth' },
    },
    SUMMONER: {
      basic: { LIFE: 'Spirit Spark', DARK: 'Shade Call', LIGHT: 'Wisp Ray', DEATH: 'Wraith Touch', PSYCHIC: 'Familiar Pulse', NATURE: 'Sprout Call' },
      special: { PSYCHIC: 'Astral Familiar', ENERGY: 'Spirit Surge', TIME: 'Echo Summon' },
      ultimate: { PSYCHIC: 'Mind Colossus', ENERGY: 'Spirit Legion', DRACONIC: 'Dragon Covenant', ELECTRIC: 'Thunderbird Call', NATURE: 'Forest Guardian', TIME: 'Eon Beast', GRAVITY: 'Star Behemoth', DARK: 'Shadow Legion' },
    },
    TACTICIAN: {
      basic: { TIME: 'Tempo Strike', GRAVITY: 'Pressure Point', SLEEP: 'Feint', ENERGY: 'Calculated Jab', POISON: 'Bitter Gambit', PSYCHIC: 'Mind Game' },
      special: { TIME: 'Chrono Gambit', POISON: 'Poisoned Chalice', SLEEP: 'Stalemate' },
      ultimate: { TIME: 'Checkmate', GRAVITY: 'Zugzwang', DARK: 'Endgame', POISON: 'Grand Poison Plan', ROT: 'War of Attrition', SLEEP: 'Dream Gambit', BLEED: 'Thousand Cuts Gambit', DEATH: 'Final Move' },
    },
  };
  // Placeholder records in the VS+ database (no real name); never handed out as moves, renamed in old saves.
  const HIDDEN_ARMS = ['MOVE1', 'MOVE2', 'C1', 'C3', 'C4', 'MH5'];

  // LIFE enhancer: drains flat AP + hpShare of the target's current HP (past shields and blocks) and heals `heal` of what it drains.
  const LIFE_STEAL = { hpShare: 0.09, heal: 1 };

  // ---------- Enhancers (20 stamina) ----------
  // target: 'all' (any living fighter: self, ally or foe) | 'any' (any other living fighter: foe or ally).
  // ap(level) returns AP for a move learned at that level.
  // armLabel is the short effect shown beside the type in Gear. Keep desc for full rules.
  // tag is the keyword players see instead of the code (HLT reads Heal), the same word on every screen.
  // does is the one-line effect with this move's own power in {ap}; enhancerDoes() fills it in.
  const ENHANCERS = {
    ATK:      { tag: 'Attack Up', does: '+{ap}% ATK', armLabel: 'Increase Attack', emoji: '🗡️', target: 'all',  desc: 'Raises the target\'s ATK by a percent equal to this move\'s power.', rule: 'Raises the target\'s ATK by {ap}%.', ap: l => 18 + Math.floor(l / 2) },
    DEF:      { tag: 'Defense Up', does: '+{ap}% DEF', armLabel: 'Increase Defense', emoji: '🛡️', target: 'all',  desc: 'Raises the target\'s DEF by a percent equal to this move\'s power.', rule: 'Raises the target\'s DEF by {ap}%.', ap: l => 18 + Math.floor(l / 2) },
    STAM:     { tag: 'Stamina', does: 'Restores {ap} ST', armLabel: 'Restore Stamina', emoji: '🌀', target: 'all',  desc: 'Restores stamina to the target equal to this move\'s power, up to 100 ST.', rule: 'Restores {ap} ST to the target, up to 100 ST.', ap: l => 35 + Math.floor(l / 2) },
    HLT:      { tag: 'Heal', does: 'Heals {ap} HP', armLabel: 'Heal', emoji: '❤️', target: 'all',  desc: 'Heals the target for this move\'s power plus 16% of their missing HP.', rule: 'Heals the target for {ap} HP plus 16% of their missing HP.', ap: l => 220 + 25 * l },
    LIFE:     { tag: 'Life Steal', does: 'Steals {ap} HP', armLabel: 'Steal HP', emoji: '💗', target: 'any',  desc: 'Steals HP from a foe or ally and heals you with it. Takes this move\'s power plus 9% of their current HP. An ally keeps at least 1 HP.', rule: 'Steals {ap} HP plus 9% of the target\'s current HP and heals you with it. Works on a foe or ally. An ally keeps at least 1 HP.', ap: l => 150 + 18 * l },
    DRAIN:    { tag: 'Drain', does: 'Steals {ap} ST', armLabel: 'Steal Stamina', emoji: '🔋', target: 'any',  desc: 'Steals stamina from a foe or ally, up to this move\'s power. A target left with too little stamina to act must Focus on their next turn.', rule: 'Steals up to {ap} ST from a foe or ally. A target left with too little stamina to act must Focus on their next turn.', ap: l => 25 + Math.floor(l / 2) },
    FLOG:     { tag: 'Attack Steal', does: 'Steals {ap}% ATK', armLabel: 'Steal Attack', emoji: '🩹', target: 'any',  desc: 'Steals a percent of the target\'s ATK equal to this move\'s power. You gain what they lose.', rule: 'Steals {ap}% of the target\'s ATK. You gain what they lose.', ap: l => 15 + Math.floor(l / 3) },
    WITHER:   { tag: 'Defense Steal', does: 'Steals {ap}% DEF', armLabel: 'Steal Defense', emoji: '🥀', target: 'any',  desc: 'Steals a percent of the target\'s DEF equal to this move\'s power. You gain what they lose.', rule: 'Steals {ap}% of the target\'s DEF. You gain what they lose.', ap: l => 15 + Math.floor(l / 3) },
    RAGE:     { tag: 'Rage', does: '−{ap}% DEF, +{ap} AP', armLabel: 'Trade Defense for AP', emoji: '😡', target: 'all',  desc: 'The target loses a percent of DEF equal to this move\'s power. All their moves gain power equal to the DEF lost.', rule: 'The target loses {ap}% of their DEF. All their moves gain power equal to the DEF lost.', ap: l => 30 + Math.floor(l / 2) },
    BRACE:    { tag: 'Brace', does: '−{ap}% ATK, +{ap} AP', armLabel: 'Trade Attack for AP', emoji: '🧱', target: 'all',  desc: 'The target loses a percent of ATK equal to this move\'s power. All their moves gain power equal to the ATK lost.', rule: 'The target loses {ap}% of their ATK. All their moves gain power equal to the ATK lost.', ap: l => 30 + Math.floor(l / 2) },
    BZRK:     { tag: 'Berserk', does: '−{ap}% HP, more ATK', armLabel: 'Trade HP for Attack', emoji: '🩸', target: 'all',  desc: 'The target loses a percent of current HP equal to this move\'s power. They gain ATK equal to a quarter of the HP lost.', rule: 'The target loses {ap}% of their current HP. They gain ATK equal to a quarter of the HP lost.', ap: l => 12 + Math.floor(l / 4) },
    CRYSTAL:  { tag: 'Crystal', does: '−{ap}% HP, more DEF', armLabel: 'Trade HP for Defense', emoji: '💎', target: 'all',  desc: 'The target loses a percent of current HP equal to this move\'s power. They gain DEF equal to a quarter of the HP lost.', rule: 'The target loses {ap}% of their current HP. They gain DEF equal to a quarter of the HP lost.', ap: l => 12 + Math.floor(l / 4) },
    GROWTH:   { tag: 'Growth', does: '+{ap} to all stats', armLabel: 'Trade HP for Stats', emoji: '🌱', target: 'all',  desc: 'The target loses 10% of max HP. Their ATK, their DEF and the power of all their moves each rise by this move\'s power.', rule: 'The target loses 10% of max HP. They gain {ap} ATK, {ap} DEF and {ap} power on all their moves.', ap: l => 30 + 3 * l },
    STANCE:   { tag: 'Stance', does: 'Swap stats, +{ap} DEF', armLabel: 'Swap Attack and Defense', emoji: '🔃', target: 'all',  desc: 'Swaps the target\'s ATK and DEF, then raises their DEF by this move\'s power.', rule: 'Swaps the target\'s ATK and DEF, then raises their DEF by {ap}.', ap: l => 30 + 3 * l },
    CONFUSE:  { tag: 'Confuse', does: 'Swap stats, −{ap} DEF', armLabel: 'Swap Target Stats', emoji: '😵', target: 'any',  desc: 'Swaps the target\'s ATK and DEF, then lowers their DEF by this move\'s power.', rule: 'Swaps the target\'s ATK and DEF, then lowers their DEF by {ap}.', ap: l => 30 + 3 * l },
    FEAR:     { tag: 'Fear', does: '−{ap} to all stats', armLabel: 'Weaken Target', emoji: '😱', target: 'any',  desc: 'You lose 10% of your max HP. The target\'s ATK, DEF and the power of all their moves each drop by this move\'s power.', rule: 'You lose 10% of your max HP. The target loses {ap} ATK, {ap} DEF and {ap} power on all their moves.', ap: l => 25 + 3 * l },
    WAVE:     { tag: 'Wave', does: 'Deals {ap} damage', armLabel: 'Fading Damage', emoji: '🌊', target: 'any',  desc: 'Deals damage equal to this move\'s power. The damage halves after each turn you take without Focusing, including the turn you cast it. Each Focus doubles it again, up to the full amount.', rule: 'Deals {ap} damage. The damage halves after each turn you take without Focusing, including the turn you cast it. Each Focus doubles it again, up to {ap}.', ap: l => 400 + 40 * l },
    BLAST:    { tag: 'Blast', does: 'Deals {ap} damage', armLabel: 'Growing Damage', emoji: '💥', target: 'any',  desc: 'Deals damage equal to this move\'s power multiplied by the round number. The cap rises with your level.', rule: 'Deals {ap} damage multiplied by the round number. The cap rises with your level.', ap: l => 30 + 3 * l },
    CREATION: { tag: 'Creation', does: 'Heals {ap}, max HP up', armLabel: 'Raise Max HP and Heal', emoji: '✨', target: 'all',  desc: 'Heals the target for this move\'s power and raises their max HP by half that. The amount shrinks as the battle goes on and is back to full every 10th round.', rule: 'Heals the target for {ap} HP and raises their max HP by half that. The amount shrinks as the battle goes on and is back to full every 10th round.', ap: l => 400 + 40 * l },
    DESTRUCTION: { tag: 'Destruction', does: '−{ap} max HP', armLabel: 'Lower Max HP', emoji: '🕳️', target: 'any',  desc: 'Lowers the target\'s max HP by this move\'s power multiplied by the round number. The cap rises with your level.', rule: 'Lowers the target\'s max HP by {ap} multiplied by the round number. The cap rises with your level.', ap: l => 25 + 3 * l },
    SOULCHAIN: { tag: 'Soul Chain', does: 'Sets both ST to {ap}', armLabel: 'Set Both Stamina Levels', emoji: '⛓️', target: 'any',  desc: 'Sets your stamina and the target\'s stamina to this move\'s power.', rule: 'Sets your stamina and the target\'s stamina to {ap} ST.', ap: l => 90 },
    GAMBLE:   { tag: 'Gamble', does: 'Random HP, up to {ap}', armLabel: 'Randomize Both HP Totals', emoji: '🎲', target: 'any',  desc: 'Costs all your stamina. Sets your HP and the target\'s HP to the same random number between 500 and this move\'s power.', rule: 'Costs all your stamina. Sets your HP and the target\'s HP to the same random number between 500 and {ap}.', ap: l => 2500 + 60 * l },
  };
  /** An enhancer's rule with its own numbers, from its `rule` text. `desc` says the same without numbers. */
  const enhancerWords = (type, ap) => ENHANCERS[type].rule.replaceAll('{ap}', Math.round(ap).toLocaleString('en-US'));
  /** The player-facing keyword for an enhancer code ("HLT" -> "Heal"). Unknown keys come back unchanged. */
  const enhancerTag = type => ENHANCERS[type]?.tag || type;
  /** The short effect line for a move card: "Heals 245 HP". */
  const enhancerDoes = (type, ap) => ENHANCERS[type].does.replaceAll('{ap}', Math.round(ap).toLocaleString('en-US'));
  const ENHANCER_NAMES = {
    ATK: ['Battle Cry', 'Power Up', 'Warrior Spirit'], DEF: ['Iron Skin', 'Guard Up', 'Stone Wall'],
    STAM: ['Second Wind', 'Deep Breath', 'Adrenaline'], HLT: ['First Aid', 'Healing Light', 'Mend'],
    LIFE: ['Life Leech', 'Vampiric Touch', 'Soul Siphon'], DRAIN: ['Exhaust', 'Stamina Thief', 'Energy Sap'],
    FLOG: ['Disarm', 'Power Steal', 'Break Will'], WITHER: ['Armor Break', 'Guard Steal', 'Corrode'],
    RAGE: ['Berserker Rage', 'Bloodboil', 'Fury'], BRACE: ['Brace', 'Focus Strike', 'Steady Hand'],
    BZRK: ['Berserk', 'Blood Pact', 'Pain to Power'], CRYSTAL: ['Crystallize', 'Diamond Body', 'Petrify Self'],
    GROWTH: ['Growth Spurt', 'Awaken', 'Overgrow'], STANCE: ['Stance Swap', 'Counter Stance', 'Turtle Stance'],
    CONFUSE: ['Confusion', 'Mind Twist', 'Disorient'], FEAR: ['Terror', 'Dread Aura', 'Killing Intent'],
    WAVE: ['Shock Wave', 'Opening Wave', 'Sonic Boom'], BLAST: ['Charged Blast', 'Late Bloomer', 'Time Bomb'],
    CREATION: ['Creation', 'Genesis', 'Rebirth'], DESTRUCTION: ['Destruction', 'Erase', 'Unmake'],
    SOULCHAIN: ['Soul Chain', 'Bound Fate'], GAMBLE: ['All In', 'Coin Flip'],
  };
  // Each class's own names for its two class enhancers (the Lv 2 pick). Mastered off-class enhancers use ENHANCER_NAMES.
  const CLASS_ENHANCER_NAMES = {
    FIGHTER: { ATK: 'Fighting Spirit', RAGE: 'Brawler\'s Rage' }, MAGE: { STAM: 'Mana Surge', WAVE: 'Arcane Wave' },
    RANGER: { BLAST: 'Powder Keg', CONFUSE: 'Smoke Arrow' }, TANK: { GROWTH: 'Titan Growth', DEF: 'Fortify' },
    ASSASSIN: { FLOG: 'Sap Strength', WITHER: 'Expose Weakness' }, HEALER: { HLT: 'Healing Hands', CRYSTAL: 'Crystal Ward' },
    SUMMONER: { CREATION: 'Spirit Bond', LIFE: 'Soul Feast' }, SWORDSMAN: { STANCE: 'Kata Shift', BRACE: 'Focused Edge' },
    TACTICIAN: { DRAIN: 'Tempo Steal', DESTRUCTION: 'Scorched Earth' }, MONSTROSITY: { FEAR: 'Dread Roar', BZRK: 'Blood Hunger' },
  };
  // Enhancers available from level-ups / dojo (GAMBLE and SOULCHAIN are rare drops).
  // Starting enhancer choices per class (character creation and the Dojo). Other enhancers are learned in the
  // world (level-ups, Move Arms, quests, stories); using one ENHANCER_MASTERY times with a class unlocks it for that
  // class forever (profile-wide, see recordEnhancerUses in js/engine.js).
  const CLASS_ENHANCERS = {
    FIGHTER: ['ATK', 'RAGE'], MAGE: ['STAM', 'WAVE'], RANGER: ['BLAST', 'CONFUSE'], TANK: ['GROWTH', 'DEF'],
    ASSASSIN: ['FLOG', 'WITHER'], HEALER: ['HLT', 'CRYSTAL'], SUMMONER: ['CREATION', 'LIFE'], SWORDSMAN: ['STANCE', 'BRACE'],
    TACTICIAN: ['DRAIN', 'DESTRUCTION'], MONSTROSITY: ['FEAR', 'BZRK'],
  };
  const ENHANCER_MASTERY = 10;

  // ---------- Earned affinities (created characters) ----------
  // Card fighters keep their database affinities. Created characters start neutral and earn them:
  //   a critical hit of an element may leave you WEAK to it -> pay at the Dojo to remove the weakness, or (much more)
  //   to turn it into a RESISTANCE -> resisting enough damage of that element upgrades it to IMMUNITY -> blocking
  //   enough damage while immune lets you pick REPEL or ABSORB for it (the final upgrade).
  const AFFINITY = {
    weakChance: 0.25,          // chance a critical hit of a new element leaves you weak to it
    removeBase: 300,           // gold to remove a weakness: base + perLevel * level, then x(1 + growth * weaknesses removed before)
    removePerLevel: 60,
    removeGrowth: 0.5,
    resistMult: 4,             // a resistance costs this many times the removal price
    immunityDamage: lvl => 2000 + 250 * lvl,   // damage resisted (after the cut) to upgrade a resistance to immunity
    finalDamage: lvl => 3000 + 400 * lvl,      // damage blocked by an immunity to unlock Repel / Absorb
  };
  // ---------- Battle AI tuning (used by aiChoose in js/engine.js) ----------
  // Thresholds for the rule-based AI, which picks moves the way the Discord bot did.
  // Poison and Rot deal no direct damage: a hit adds this share of the damage it would have dealt (Mages more) to a
  // stack on the target, capped at cap × max HP, and the target takes the whole stack every time they attack.
  // Both also go off in full on a Blitz, and on a Block for blockShare of the stack (never less than blockMin).
  // A Focus (not a Blitz) leaves focusKeep of each stack, rounded down, so they wear off.
  const STACK_ELEMENTS = {
    POISON: { key: 'poison', mult: 0.6, mageMult: 0.8, cap: 0.3, blockShare: 0.5, blockMin: 10, focusKeep: 0.5 },
    ROT: { key: 'rot', mult: 0.45, mageMult: 0.6, cap: 0.25, blockShare: 0.5, blockMin: 10, focusKeep: 0.5 },
  };

  // Maps that fill in as you walk (js/map_memory.js). cell: tiles per square of memory. sight: how far you see, in tiles.
  // veil: how strongly the unseen part is covered, 0 to 1. kinds: which map kinds take part, and with which row.
  const MAP_MEMORY = {
    world: { cell: 5, sight: 16, veil: 0.8 },
    portal: { cell: 2, sight: 9, veil: 1 },
    kinds: { world: 'world', journey: 'portal', sanctuary: 'portal', expedition: 'portal' },
  };
  // Random encounters (js/explore.js). Overworld: after `grace` safe steps, each step rolls the tile's chance.
  // Quick move: the party walks to the goal at `speed` tiles a second. A walk of more than `whole` steps shows its first `out` and last `back` and skips the middle.
  const QUICK_MOVE = { speed: 8, whole: 60, out: 12, back: 16 };
  // Caves: after `caveGrace` safe steps, each ground step rolls `caveChance`.
  const ENCOUNTERS = { grace: 27, tall: 0.028125, ground: 0.0140625, road: 0.0050625, caveGrace: 24, caveChance: 0.02 };

  // Battle rules under playtest. Both are off by default and chosen in Settings; newBattle({ rules }) copies the choice
  // onto the battle, so a fight in progress never changes rules halfway.
  //   turnOrder 'track': every fighter moves along a track by its Speed and acts on reaching `goal`. Faster fighters get
  //     more turns (and burn stamina sooner). One round passes once as many turns are taken as there are fighters standing.
  //   ultMeter: an Ultimate also needs a full meter. Focus fills most of it; damage dealt and taken add their share of the
  //     target's max HP. Using the Ultimate empties it.
  const BATTLE_RULES = {
    defaults: { turnOrder: 'rounds', ultMeter: false },
    // maxTurnRatio: the most turns any fighter gets for one of another's, however far apart their Speeds are.
    track: { goal: 100, minSpeed: 10, maxSpeed: 100, maxTurnRatio: 3 },
    ultMeter: { max: 100, focus: 60, dealt: 50, taken: 50 },
  };

  // Running from an ambush (a stage with `ambush: true`): shares of 1. `even` is the chance at the same average Speed as the foes; being
  // twice as fast adds `perDouble`, half as fast takes it away. Each failed try in the same fight adds `perTry`. Read by E.runChance.
  const RUN = { even: 0.5, perDouble: 0.4, perTry: 0.1, min: 0.1, max: 0.95 };

  // Turn timeline: how many coming turns to forecast, and the badge on a turn that will be lost (keys from E.turnTimeline).
  const TURN_TIMELINE = { turns: 14 };
  const TURN_SKIPS = {
    stunned: { icon: '💫', label: 'staggered, loses the turn' },
    frozen: { icon: '❄️', label: 'frozen, loses the turn' },
    recover: { icon: '♻️', label: 'recovering, loses the turn' },
    rest: { icon: '💤', label: 'must rest' },
    focus: { icon: '🧘', label: 'out of stamina, will Focus' },
  };

  const AI = {
    ultStamina: 80,          // stamina an Ultimate costs; DRAIN/STAM are used to reach it
    holdUltBarriers: 2,      // hold the Ultimate while the target has at most this many barriers left (pop them first)
    dangerStamina: 30,       // a foe at or above this can Special or Ultimate next turn (worth blocking)
    blockWorth: 1,           // block only if the damage it saves is at least this share of the hit you'd land instead
    lowHpResolve: 0.55,      // Resolve below this HP share, on a turn where its stamina lets you Ultimate next
    criticalHp: 0.3,         // ...or at once below this HP share
    resolveNow: ['SWORDSMAN', 'MONSTROSITY'], // their Resolve grants Crit / Double Strikes, so no waiting
    enemyPassiveHp: 0.4,     // enemies stay aggressive: they only block when BOTH their HP share is below this...
    enemyPassiveStamina: 40, // ...and their stamina is below this (boss mechanics and Tactician points aside)
    healAllyBelow: 0.5,      // HLT targets an ally under this HP share
    creationAllyBelow: 0.75, // CREATION also raises max HP, so it is used earlier
    statHorizon: 3,          // stat enhancers: turns of better trades counted against the hit you skip
    enhancerWorth: 1,        // an enhancer must be worth this share of the hit it replaces
    enhancerWorthBy: { RAGE: 2.5, BRACE: 1.5, STAM: 1.5 }, // trades that cost a stat or a turn need a bigger edge
    gambleHp: 0.3,           // GAMBLE when your HP share is below this and the foe is healthier
    earlyRounds: 2,          // CREATION is also used in the first rounds
    targetJitter: 10,        // random tie-break when ranking targets
    weakTarget: 40,          // target bonus when one of your attacks hits a weakness
    blockedTarget: 40,       // target penalty when the foe is known to block all your attacks (B.intel)
    bloodlustHeal: 0.35,     // Bloodlust heals the boss for this share of its damage, so blocking it is worth more
    poisonHoldSides: ['party'], // sides whose AI blocks (half the poison) rather than make an attack its own poison would make
                             // fatal. Enemies attack anyway: holding back used to stall the battle (poison only fades on a Focus)
  };
  const COMMON_ENHANCERS = ['ATK', 'DEF', 'STAM', 'HLT', 'LIFE', 'DRAIN', 'FLOG', 'WITHER', 'RAGE', 'BRACE', 'BZRK', 'CRYSTAL', 'GROWTH', 'STANCE', 'CONFUSE', 'FEAR', 'WAVE', 'BLAST', 'CREATION', 'DESTRUCTION'];

  // Strategy is battle-local. Protection entries are indexed by numeric class tier (1–10).
  const TACTICIAN_STRATEGY = {
    max: 5,
    protections: [1, 1, 1, 2, 2, 3, 3, 4, 4, 5],
    shieldPerTier: 100,
    desc: 'Block when low on stamina to enter Focus and earn a Strategy Point, up to 5 per battle.\nPoint 1: gain a Shield, a Barrier and a Parry.\nPoint 2: enemy Talismans stop working.\nPoint 3: your attacks penetrate enemy resistances and immunities.\nPoint 4: gain a Critical Strike and destroy enemy Shields, Barriers and Parries.\nPoint 5: enemy Summons stop working and foes become weak to your damage.',
  };

  // ---------- Classes ----------
  // Stat multipliers & battle-start buffs (from card_class.set_class_buffs).
  const CLASSES = {
    FIGHTER:    { emoji: '🥊', hp: 1.05, atk: 1.05, def: 1.0, spd: 50, desc: 'Starts each battle with 3 Parries, more at higher tiers.\nParry: sends 25% of a hit\'s damage back at the attacker.' },
    MAGE:       { emoji: '🔅', hp: 0.9, atk: 1.1, def: 0.9, spd: 50, desc: 'Elemental moves deal 35% more damage, up to 60% at higher tiers.\nNo bonus for Physical, Ranged, Reckless, Sword or Gun moves.' },
    RANGER:     { emoji: '🎯', hp: 0.95, atk: 1.0, def: 0.95, spd: 60, desc: 'Starts each battle with 2 Barriers, more at higher tiers.\nBarrier: cancels one attack completely.' },
    TANK:       { emoji: '🛡️', hp: 1.25, atk: 0.9, def: 1.15, spd: 35, desc: 'Starts each battle with a Shield that absorbs damage. It is bigger at higher tiers and levels.\nBlock triples DEF instead of doubling it.' },
    HEALER:     { emoji: '❤️‍🩹', hp: 1.0, atk: 0.9, def: 1.0, spd: 50, desc: 'Saves up 30% of the damage they take, up to 70% at higher tiers.\nOn Focus: heals for the saved amount and adds it to max HP.' },
    ASSASSIN:   { emoji: '🥷', hp: 0.85, atk: 1.15, def: 0.85, spd: 75, desc: 'Starts each battle with 2 Sneak Attacks, more at higher tiers.\nSneak Attack: an attack that costs no stamina and ignores Shields, Barriers and Parries.\nCan Blitz at any stamina. Each Blitz gives 1 Sneak Attack.' },
    SWORDSMAN:  { emoji: '🗡️', hp: 1.0, atk: 1.1, def: 0.95, spd: 55, desc: 'On Resolve: gains 3 Critical Strikes, more at higher tiers.\nCritical Strike: the next attack is a guaranteed critical hit.' },
    MONSTROSITY:{ emoji: '👹', hp: 1.15, atk: 1.05, def: 0.95, spd: 40, desc: 'On Resolve: gains 2 Double Strikes, more at higher tiers.\nDouble Strike: the next attack hits twice.' },
    SUMMONER:   { emoji: '🧬', hp: 0.95, atk: 1.0, def: 0.95, spd: 50, desc: 'Has an elemental summon from level 1 and can call it before Resolve.\nSummons hit 50% harder.\nEach Focus gives 2 summon charges instead of 1.' },
    TACTICIAN:  { emoji: '♟️', hp: 1.0, atk: 0.95, def: 1.05, spd: 50, desc: TACTICIAN_STRATEGY.desc },
  };
  // Innate starter summon for Summoners when no other summon is equipped. Deals elemental damage matching the Summoner's element.
  const SUMMONER_FAMILIAR = {
    power: 65,
    byElement: {
      LIFE:     ['Vital Wisp', 'Vital Pulse'],
      DARK:     ['Shade Familiar', 'Umbral Fang'],
      LIGHT:    ['Dawn Wisp', 'Radiant Spark'],
      DEATH:    ['Wraith Familiar', 'Soul Lash'],
      PSYCHIC:  ['Astral Familiar', 'Mind Pulse'],
      NATURE:   ['Grove Sprite', 'Thorn Burst'],
      FIRE:     ['Ember Familiar', 'Cinder Burst'],
      ICE:      ['Frost Familiar', 'Rime Shard'],
      WATER:    ['Tide Familiar', 'Ripple Surge'],
      EARTH:    ['Stone Familiar', 'Pebble Crash'],
      ELECTRIC: ['Spark Familiar', 'Volt Jolt'],
      WIND:     ['Gale Familiar', 'Breeze Slice'],
      ENERGY:   ['Arcane Familiar', 'Spirit Bolt'],
      TIME:     ['Echo Familiar', 'Chrono Pulse'],
      GRAVITY:  ['Void Familiar', 'Gravity Pull'],
      PHYSICAL: ['Iron Familiar', 'Spirit Strike'],
      SWORD:    ['Blade Familiar', 'Spirit Slash'],
      RANGED:   ['Hawk Familiar', 'Feather Shot'],
      GUN:      ['Turret Familiar', 'Spirit Shot'],
      POISON:   ['Venom Familiar', 'Toxic Spit'],
      ROT:      ['Blight Familiar', 'Decay Touch'],
      SLEEP:    ['Dream Familiar', 'Lullaby Pulse'],
      BLEED:    ['Fang Familiar', 'Crimson Claw'],
      RECKLESS: ['Fury Familiar', 'Wild Charge'],
    },
  };

  // Class tier values by tier (from set_class_buffs).
  function classValues(tier) {
    if (tier <= 3) return { value: 2, p: 3, mage: 0.35, heal: 0.30 };
    if (tier <= 5) return { value: 3, p: 4, mage: 0.45, heal: 0.40 };
    if (tier <= 7) return { value: 4, p: 5, mage: 0.50, heal: 0.50 };
    if (tier <= 9) return { value: 5, p: 6, mage: 0.55, heal: 0.60 };
    return { value: 6, p: 7, mage: 0.60, heal: 0.70 };
  }
  function tierForLevel(level) { return Math.min(10, 1 + Math.floor((level - 1) / 4)); }

  // Base stats for a level.
  function baseStats(level, cls, mult) {
    const c = CLASSES[cls];
    const m = mult || 1;
    return {
      maxHp: Math.round((2000 + 160 * (level - 1)) * c.hp * m),
      atk: Math.round((150 + 13 * (level - 1)) * c.atk * (m > 1 ? 1 + (m - 1) / 4 : m)),
      def: Math.round((150 + 13 * (level - 1)) * c.def * (m > 1 ? 1 + (m - 1) / 4 : m)),
      spd: c.spd,
    };
  }
  // AP for an attack move learned at a given level.
  function moveAP(slot, level) {
    if (slot === 'basic') return 90 + 8 * level;
    if (slot === 'special') return 200 + 16 * level;
    return 440 + 32 * level;
  }

  // ---------- Recruits ----------
  const RECRUITS = {
    tessa: { name: 'Scout Tessa', cls: 'RANGER', element: 'RANGED', blurb: 'A Willowmere scout who knows the trails by heart.' },
    kaede: { name: 'Kaede Hoshiro', cls: 'SWORDSMAN', element: 'SWORD', universe: 'Demon Slayer', blurb: 'A wandering swordswoman searching for a worthy rival.' },
    brakk: { name: 'Brakk Ironhide', cls: 'TANK', element: 'EARTH', universe: 'Attack On Titan', blurb: 'A mountain of a man who never takes a step back.' },
    lumi:  { name: 'Lumi Sorel', cls: 'HEALER', element: 'LIFE', universe: 'Fairy Tail', blurb: 'A field medic who heals with a warm, stubborn smile.' },
    riko:  { name: 'Riko Tempest', cls: 'MAGE', element: 'ELECTRIC', universe: 'Black Clover', blurb: 'Storm-touched prodigy. Hair permanently frizzy.' },
    vex:   { name: 'Nim', cls: 'ASSASSIN', element: 'DARK', universe: 'Jujutsu Kaisen', blurb: 'Nobody knows where Nim came from. Nim likes it that way.' },
    garrow:{ name: 'Garrow Quill', cls: 'RANGER', element: 'GUN', universe: 'One Piece', blurb: 'A bounty hunter with a six-shooter and a soft spot for strays.' },
    onimaru:{ name: 'Onimaru', cls: 'MONSTROSITY', element: 'RECKLESS', universe: 'Chainsawman', blurb: 'A horned brawler who fights like there\'s no tomorrow.' },
    // People of the five worlds who can come out with you (`folk` in js/five_worlds_data.js). Whoever has not joined when the doors go dark is lost with their world (js/ending.js).
    // Siegelings (the world keyed `anchors`; its land is Ele, docs/ELE_LORE.md). `universe` is the world's shown name, which is also the owner's Siegelings card universe. A squire has one partner Siegeling: it is their `summon` when none is equipped, and stands beside them in the world.
    el_bob: { name: "Squire Bob", cls: 'TANK', element: 'PHYSICAL', universe: 'Siegelings', world: 'anchors', trait: 'bonded', sprite: 'sgp_bob', blurb: "A squire with one partner, a yellow beanie and no sword of his own yet. He cleans the Arena steps.", moves: {"basic": ["Shield Practice", null, "PHYSICAL"], "special": ["Pep Talk", null, "LIFE"], "ultimate": ["Knight of Nothing Yet", null, "PHYSICAL"]}, summon: { n: "Cacty", an: "Boulder", p: 110, ty: 'EARTH' } },
    el_tessa: { name: "Squire Tessa", cls: 'SWORDSMAN', element: 'FIRE', universe: 'Siegelings', world: 'anchors', trait: 'linkChain', sprite: 'sgp_tessa', blurb: "Lady Pyla’s squire, the duelist. Best blade on the Cinderwood Road, give or take a Knight.", moves: {"basic": ["Practice Cut", null, "SWORD"], "special": ["Cinderwood Lunge", null, "FIRE"], "ultimate": ["Best Blade on the Road", null, "FIRE"]}, summon: { n: "Sundile", an: "Lava Wave", p: 110, ty: 'FIRE' } },
    el_kellan: { name: "Squire Kellan", cls: 'TANK', element: 'EARTH', universe: 'Siegelings', world: 'anchors', trait: 'bonded', sprite: 'sgp_kellan', blurb: "Tweeg’s squire, the defender. He carries the shield and all the snacks.", moves: {"basic": ["Buckler Bash", null, "PHYSICAL"], "special": ["Dig In", null, "EARTH"], "ultimate": ["All the Snacks", null, "LIFE"]}, summon: { n: "Squire Bud", an: "Boulder", p: 110, ty: 'EARTH' } },
    el_milo: { name: "Squire Milo", cls: 'ASSASSIN', element: 'ICE', universe: 'Siegelings', world: 'anchors', trait: 'linkChain', sprite: 'sgp_milo', blurb: "Glacia’s squire, the trickster. Silver hair, amber goggles, and “Gotcha!”", moves: {"basic": ["Gotcha!", null, "ICE"], "special": ["Slip Ice", null, "ICE"], "ultimate": ["The Long Trick", null, "ICE"]}, summon: { n: "Fawny", an: "Hailstorm", p: 110, ty: 'ICE' } },
    el_nia: { name: "Squire Nia", cls: 'TACTICIAN', element: 'WIND', universe: 'Siegelings', world: 'anchors', trait: 'linkChain', sprite: 'sgp_nia', blurb: "Sir Airek’s squire, the tactician. She studies everyone she might fight. So, everyone.", moves: {"basic": ["Field Notes", null, "WIND"], "special": ["Read the Wind", null, "WIND"], "ultimate": ["Page Forty", null, "WIND"]}, summon: { n: "Breezee", an: "Storm Front", p: 110, ty: 'WIND' } },
    el_tweeg: { name: "Tweeg", cls: 'MAGE', element: 'EARTH', universe: 'Siegelings', world: 'anchors', trait: 'bonded', sprite: 'sgp_tweeg', blurb: "The Knight of Rootwild. Goggles, jokes, snacks, and the Moss Mantle.", moves: {"basic": ["Pebble Joke", null, "EARTH"], "special": ["Moss Mantle", null, "NATURE"], "ultimate": ["Dig In, Squire", null, "EARTH"]}, summon: { n: "Flora Knight", an: "Flora Knight Rootbind", p: 110, ty: 'EARTH' } },
    el_rowan: { name: "Smith Rowan", cls: 'FIGHTER', element: 'FIRE', universe: 'Siegelings', world: 'anchors', trait: 'linkChain', sprite: 'npc_blacksmith', blurb: "The smith of Ember & Anvil in Sanctuary City. Everything on the walls was made by hand.", moves: {"basic": ["Hammer Blow", null, "PHYSICAL"], "special": ["Quench", null, "FIRE"], "ultimate": ["Ember and Anvil", null, "FIRE"]} },
    el_iona: { name: "Scout Iona", cls: 'RANGER', element: 'WIND', universe: 'Siegelings', world: 'anchors', trait: 'bonded', sprite: 'npc_scholar', blurb: "Keeper of the Scout Lodge. Maps, rumours and a warm fire.", moves: {"basic": ["Trail Shot", null, "RANGED"], "special": ["Beacon Fire", null, "FIRE"], "ultimate": ["Every Rumour", null, "WIND"]} },
    el_hobb: { name: "Warden Hobb", cls: 'TACTICIAN', element: 'EARTH', universe: 'Siegelings', world: 'anchors', trait: 'bonded', sprite: 'npc_guard', blurb: "The keeper of Crossgate Stop. Halt, rest, and keep to the right of the road.", moves: {"basic": ["Halt", null, "PHYSICAL"], "special": ["Standard Rules", null, "EARTH"], "ultimate": ["Painted Arrows", null, "EARTH"]} },
    el_tilda: { name: "Tilda Tinker", cls: 'HEALER', element: 'LIFE', universe: 'Siegelings', world: 'anchors', trait: 'linkChain', sprite: 'npc_merchant', blurb: "A wagon trader. Pots, pans, maps, miracles. Two of those are real.", moves: {"basic": ["Good Pan", null, "PHYSICAL"], "special": ["Patch It Up", null, "LIFE"], "ultimate": ["Small Miracle", null, "LIGHT"]} },
    // House Sloth of Magik & Curses (owner, docs/MAGIK_LORE.md). Their clothes are `dressed` in js/five_worlds_data.js.
    mk_casmos: { name: "Casmos", cls: 'SWORDSMAN', element: 'FIRE', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_guard', blurb: "Of House Sloth. Hellfire and swords. When it’s time to fight: “I Up Pole!”", moves: {"basic": ["Twin Cut", null, "SWORD"], "special": ["Hellfire", null, "FIRE"], "ultimate": ["I Up Pole!", null, "FIRE"]} },
    mk_johnathon: { name: "Johnathon", cls: 'FIGHTER', element: 'PHYSICAL', universe: "Magik & Curses", world: 'magik', trait: 'phases', sprite: 'npc_captain', blurb: "The leader of House Sloth. There is a dragon inside him.", moves: {"basic": ["Leader’s Fist", null, "PHYSICAL"], "special": ["Hold the Line", null, "PHYSICAL"], "ultimate": ["Dragon Within", null, "DRACONIC"]} },
    mk_lucas: { name: "Lucas", cls: 'RANGER', element: 'DARK', universe: "Magik & Curses", world: 'magik', trait: 'phases', sprite: 'npc_boy', blurb: "Of House Sloth. A prince, an archer, the House’s cook, and a quiet one with a curse.", moves: {"basic": ["Hexed Arrow", null, "DARK"], "special": ["Kitchen Knife", null, "BLEED"], "ultimate": ["Quiet Curse", null, "DARK"]} },
    mk_myra: { name: "Myra", cls: 'MONSTROSITY', element: 'LIFE', universe: "Magik & Curses", world: 'magik', trait: 'phases', sprite: 'npc_girl', blurb: "Of House Sloth. She mends. Her wolf Sol died and was put inside her, and she can become him, grown huge.", moves: {"basic": ["Sol’s Bite", null, "PHYSICAL"], "special": ["Mending Light", null, "LIFE"], "ultimate": ["Sol", null, "PHYSICAL"]} },
    mk_ezrael: { name: "Ezrael", cls: 'HEALER', element: 'LIGHT', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_scholar', blurb: "Of House Sloth. The tall twin. He heals." },
    mk_azreal: { name: "Azreal", cls: 'MAGE', element: 'TIME', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_child', blurb: "Of House Sloth. The other twin: time, mending, and far too fond of curses.", moves: {"basic": ["Hex Mark", null, "DARK"], "special": ["Borrowed Hour", null, "TIME"], "ultimate": ["Favourite Curse", null, "DARK"]} },
    mk_alphreid: { name: "Alphreid", cls: 'SWORDSMAN', element: 'LIGHT', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_guard', blurb: "Of House Sloth. A young knight with a sword that smites, and vows he means to keep.", moves: {"basic": ["Knight’s Cut", null, "SWORD"], "special": ["Vow", null, "LIGHT"], "ultimate": ["Smiting Sword", null, "LIGHT"]} },
    mk_jean: { name: "Jean", cls: 'RANGER', element: 'GUN', universe: "Magik & Curses", world: 'magik', trait: 'phases', sprite: 'npc_captain', blurb: "House Sloth’s Instructor. She carries a pistol and counts her students." },
    mk_joce: { name: "Father Joce", cls: 'HEALER', element: 'LIGHT', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_oldman', blurb: "He kept the vigil at Nine for a spirit nobody would name." },
    mk_marcis: { name: "Gerald Marcis", cls: 'TACTICIAN', element: 'EARTH', universe: "Magik & Curses", world: 'magik', trait: 'crescendo', sprite: 'npc_dealer', blurb: "He owned the Crown’s champion, until the champion left." },
    // Super City (the owner's world, docs/SUPERCITY_LORE.md). `kind`: one of the world's ten kinds of hero or villain (`kinds` in js/five_worlds_data.js): a label, not a rule. Sergeant Cole has none.
    // Bubba, Zinova and Croe are the owner's players' characters (2027-01-01). Move names: Zinova's are the owner's; Bubba's are the owner's moves under new draft names; Croe's are drafts.
    sc_mira: { name: "Mira Vox", cls: 'MAGE', element: 'PSYCHIC', universe: "Super City", world: 'supercity', kind: 'mindbreaker', trait: 'rival', sprite: 'npc_girl', blurb: "A rogue telepath who tested you first, and then took you on." },
    sc_lila: { name: "Lila Grayson", cls: 'MAGE', element: 'WATER', universe: "Super City", world: 'supercity', kind: 'nova', trait: 'lastStand', sprite: 'npc_villager', blurb: "She does the weather for the academy gardens." },
    sc_ibby: { name: "Coach Ibby", cls: 'FIGHTER', element: 'PHYSICAL', universe: "Super City", world: 'supercity', kind: 'ironfist', trait: 'rival', sprite: 'npc_captain', blurb: "Everybody is born with a punch. He teaches when." },
    sc_po: { name: "Auntie Po", cls: 'HEALER', element: 'LIFE', universe: "Super City", world: 'supercity', kind: 'celestial', trait: 'lastStand', sprite: 'npc_oldwoman', blurb: "Eat first. Trouble keeps." },
    sc_pipes: { name: "Pipes", cls: 'ASSASSIN', element: 'POISON', universe: "Super City", world: 'supercity', kind: 'specter', trait: 'rival', sprite: 'npc_miner', blurb: "He knows every way down, and what not to breathe." },
    sc_cole: { name: "Sergeant Cole", cls: 'RANGER', element: 'GUN', universe: "Super City", world: 'supercity', trait: 'rival', sprite: 'npc_detective', blurb: "One desk and one form for the whole city." },
    sc_kai: { name: "Kai Soto", cls: 'ASSASSIN', element: 'GRAVITY', universe: "Super City", world: 'supercity', kind: 'nova', trait: 'rival', sprite: 'npc_boy', blurb: "He fixes the towers. Gravity is a suggestion." },
    sc_bubba: { name: "Bubba Hogweed", cls: 'TANK', element: 'FIRE', universe: "Super City", world: 'supercity', kind: 'infernalist', trait: 'lastStand', sprite: 'npc_fisherman', blurb: "Coriander “Bubba” Hogweed, called Fender. A bayou cook wreathed in swampfire, with a flaming skillet. He feeds people, friend or foe.", moves: {"basic": ["Flash in the Pan", null, "FIRE"], "special": ["Cast-Iron Dinner Bell", null, "PHYSICAL"], "ultimate": ["Gator King: Swamp Song", null, "FIRE"]} },
    sc_zinova: { name: "Zinova Yazara", cls: 'FIGHTER', element: 'PSYCHIC', universe: "Super City", world: 'supercity', kind: 'mindbreaker', trait: 'lastStand', sprite: 'npc_girl', blurb: "A Talo’ra from the planet Drarop, twenty years old. She reads emotions, learned Earth from a guard’s television, and came to help with the hero shortage.", moves: {"basic": ["High Five", null, "PHYSICAL"], "special": ["Friendly Embrace", null, "PSYCHIC"], "ultimate": ["Heartfelt Blow", null, "PSYCHIC"]} },
    sc_croe: { name: "Croe", cls: 'FIGHTER', element: 'RECKLESS', universe: "Super City", world: 'supercity', kind: 'specter', trait: 'lastStand', sprite: 'npc_boy', blurb: "From the lower districts. He swaps places with anything he touches, fights with a crowbar, and no one tells him what to do.", moves: {"basic": ["Crowbar Swing", null, "PHYSICAL"], "special": ["Trade Places", null, "RECKLESS"], "ultimate": ["Can’t Be Held", null, "RECKLESS"]} },
    sn_mercy: { name: "Mercy Vane", cls: 'RANGER', element: 'LIGHT', universe: "Sinners", world: 'sinners', trait: 'finalHour', sprite: 'npc_girl', blurb: "She saw the brand come. Nobody puts it on you." },
    sn_saul: { name: "Saul", cls: 'TACTICIAN', element: 'EARTH', universe: "Sinners", world: 'sinners', trait: 'counterguard', sprite: 'npc_merchant', blurb: "Rope, water, lamp oil. Pay him when you come back." },
    sn_tallow: { name: "Tallow", cls: 'ASSASSIN', element: 'WIND', universe: "Sinners", world: 'sinners', trait: 'finalHour', sprite: 'npc_child', blurb: "The child who knows the wind in the Scour is not wind." },
    sn_brand: { name: "Old Brand", cls: 'TANK', element: 'FIRE', universe: "Sinners", world: 'sinners', trait: 'counterguard', sprite: 'npc_oldman', blurb: "Marked nine times, and paid nine times." },
    sn_vale: { name: "Sexton Vale", cls: 'SUMMONER', element: 'DEATH', universe: "Sinners", world: 'sinners', trait: 'finalHour', sprite: 'npc_villager', blurb: "He tends the Ribs. A demon is only Shafir that stood up." },
    sn_wick: { name: "Wick", cls: 'MAGE', element: 'LIGHT', universe: "Sinners", world: 'sinners', trait: 'finalHour', sprite: 'npc_girl', blurb: "She hands out lamps where the dark starts." },
    sn_howe: { name: "Howe", cls: 'FIGHTER', element: 'EARTH', universe: "Sinners", world: 'sinners', trait: 'counterguard', sprite: 'npc_farmer', blurb: "When the chain hums, he goes indoors." },
    sn_toby: { name: "Toby", cls: 'SWORDSMAN', element: 'BLEED', universe: "Sinners", world: 'sinners', trait: 'finalHour', sprite: 'npc_boy', blurb: "His pa paid for Forgiveness every month for eleven years." },
    sn_4471: { name: "Number 4471", cls: 'FIGHTER', element: 'PHYSICAL', universe: "Sinners", world: 'sinners', trait: 'counterguard', sprite: 'npc_villager', blurb: "He came to ask which Tenet he broke, and is still waiting." },
    sn_picker: { name: "Bone Picker", cls: 'TANK', element: 'DEATH', universe: "Sinners", world: 'sinners', trait: 'counterguard', sprite: 'npc_guard', blurb: "He guards the bones of the beast Shabach is said to have felled." },
    rf_quick: { name: "Quick Step", cls: 'ASSASSIN', element: 'WIND', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_captain', blurb: "A hero of the Association. His rift is speed, and he spends it on getting people out.", moves: {"basic": ["Rift Dash", null, "WIND"], "special": ["Afterimage", null, "WIND"], "ultimate": ["Intercept", null, "PHYSICAL"]} },
    rf_toyo: { name: "Toyo", cls: 'TACTICIAN', element: 'LIGHT', universe: "Rifters", world: 'rifters', trait: 'reservoir', sprite: 'npc_girl', blurb: "One of the Rift Twins. She weaves fortune, and things go her way.", moves: {"basic": ["Lucky Break", null, "LIGHT"], "special": ["Open Door", null, "LIGHT"], "ultimate": ["Fortune Weaver", null, "LIGHT"]} },
    rf_soyo: { name: "Soyo", cls: 'MAGE', element: 'DARK', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_girl', blurb: "One of the Rift Twins. She weaves misfortune, and things go wrong for somebody else.", moves: {"basic": ["Bad Break", null, "DARK"], "special": ["Slip", null, "DARK"], "ultimate": ["Misfortune Weaver", null, "DARK"]} },
    rf_ivey: { name: "Ivey Oak", cls: 'MAGE', element: 'POISON', universe: "Rifters", world: 'rifters', trait: 'reservoir', sprite: 'npc_oldman', blurb: "Old Growth. A botanist of sixty-three, and a hero with a poison garden.", moves: {"basic": ["Gentleman’s Grasp", null, "NATURE"], "special": ["Widow’s Kiss", null, "POISON"], "ultimate": ["Sleeping Garden", null, "SLEEP"]} },
    rf_bonnet: { name: "Bonnet Man", cls: 'ASSASSIN', element: 'DARK', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_dealer', blurb: "A vigilante. From his bare hand he draws living silk, and it becomes whatever he wills.", moves: {"basic": ["Silk Line", null, "RANGED"], "special": ["Bind", null, "DARK"], "ultimate": ["Lace Moth", null, "DARK"]} },
    rf_zahra: { name: "Zahra", cls: 'HEALER', element: 'ENERGY', universe: "Rifters", world: 'rifters', trait: 'reservoir', sprite: 'npc_scholar', blurb: "She worked in the lab, and on the other side in secret." },
    rf_rowan: { name: "Rowan", cls: 'FIGHTER', element: 'ELECTRIC', universe: "Rifters", world: 'rifters', trait: 'reservoir', sprite: 'npc_villager', blurb: "He wanted to be a hero, and took the wrong job." },
    rf_bianca: { name: "Bianca", cls: 'MAGE', element: 'TIME', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_girl', blurb: "One of the Bestketeers. Her rift is stasis." },
    rf_rachel: { name: "Rachel", cls: 'RANGER', element: 'RANGED', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_girl', blurb: "One of the Bestketeers. Her rift makes threads. Food first.", moves: {"basic": ["Thread Shot", null, "RANGED"], "special": ["Stitch", null, "BLEED"], "ultimate": ["Cat’s Cradle", null, "RANGED"]} },
    rf_bailey: { name: "Bailey", cls: 'FIGHTER', element: 'ENERGY', universe: "Rifters", world: 'rifters', trait: 'zeroPoint', sprite: 'npc_girl', blurb: "She fought as a dud. Zahra’s amplifier woke the rift that had been held down all her life. It is neon.", moves: {"basic": ["Cast Swing", null, "PHYSICAL"], "special": ["Neon Flare", null, "ENERGY"], "ultimate": ["Neon Surge", null, "ENERGY"]} },
    // The Rangers of the five worlds: they join when they are freed (`joins` in js/five_scenes.js). `trait`: their world's own; `look`: the sprite builder's parts.
    // Lunarion Summoner, York Swordsman, Sprocket Monstrosity and Gog Fighter are the owner's; Mace Tactician is a draft. (The ten held one class each until York became a Swordsman beside Telani, 2027-01-02.)
    // Moves: [name, AP or null, element]; a null name is generated. The elements per Ranger are the owner's; which slot holds which is a draft where he did not say.
    amnus: { name: 'Amnus', cls: 'TANK', element: 'EARTH', ranger: true, trait: 'bonded', blurb: 'Loud and kind. The last of a city lost on his birthday. His hammer stores anger.',
      moves: { basic: [null, null, 'PHYSICAL'], special: [null, null, 'EARTH'], ultimate: ['Core Hammer', null, 'ENERGY'] }, // his ultimate is a spirit attack; ENERGY is the closest element (draft)
      look: { body: 'male', build: 'buff', height: 'short', head: 'young', hair: 'afro', headwear: 'none', torso: 'vest', cape: 'cape', hands: 'bracers', legs: 'pantaloons', feet: 'boots', weapon: 'club', colors: { skin: 'brown', eye: 'orange', hair: 'black', torso: 'black', cape: 'black', hands: 'white', legs: 'white', feet: 'brown' } } },
    raiz: { name: 'Raiz', cls: 'HEALER', element: 'LIFE', ranger: true, trait: 'linkChain', blurb: 'Raised to be a spy, and thrown out for refusing to hurt anyone. Wants to be a real adventurer.',
      moves: { basic: [null, null, 'PSYCHIC'], special: [null, null, 'LIFE'], ultimate: [null, null, 'PSYCHIC'] }, // psychic and life
      look: { body: 'male', build: 'lean', height: 'average', head: 'human', hair: 'bob', headwear: 'horns', torso: 'vest', cape: 'none', hands: 'none', legs: 'leggings', feet: 'boots', weapon: 'dagger', colors: { skin: 'light', eye: 'purple', hair: 'pink', torso: 'black', legs: 'black', feet: 'charcoal' } } },
    eralos: { name: 'Eralos', cls: 'ASSASSIN', element: 'DARK', ranger: true, trait: 'reservoir', blurb: 'Raised by pirates, searching for his father. Finishes what he starts.',
      moves: { basic: ['Dagger', null, 'PHYSICAL'], special: ['Bow', null, 'RANGED'], ultimate: ['Shadow Dagger', null, 'DARK'] }, // the owner's three
      look: { body: 'male', build: 'lean', height: 'tall', head: 'elf', hair: 'sidebraid', headwear: 'none', torso: 'coat', cape: 'tattered', hands: 'gloves', legs: 'pants', feet: 'boots', weapon: 'dualdagger', colors: { skin: 'brown', eye: 'yellow', hair: 'white', torso: 'black', cape: 'black', hands: 'black', legs: 'black', feet: 'black' } } },
    talani: { name: 'Telani', cls: 'SWORDSMAN', element: 'WIND', ranger: true, trait: 'zeroPoint', blurb: 'The samurai who gave the Phoenix Rangers their name.',
      moves: { basic: [null, null, 'SWORD'], special: [null, null, 'WIND'], ultimate: [null, null, 'ELECTRIC'] }, // wind, electric and sword
      look: { body: 'female', build: 'average', height: 'tall', head: 'human', hair: 'samurai', headwear: 'none', torso: 'haori', cape: 'cape', hands: 'bracers', legs: 'hakama', feet: 'shoes', weapon: 'katana', colors: { skin: 'olive', eye: 'brown', hair: 'black', torso: 'blue', cape: 'navy', hands: 'charcoal', legs: 'navy', feet: 'tan' } } },
    mace: { name: 'Mace', cls: 'TACTICIAN', element: 'LIFE', ranger: true, trait: 'lastStand', blurb: 'A mercenary betrayed on his last job. Fights with fists and gauntlets, and mends what he can reach.',
      moves: { basic: [null, null, 'LIFE'], special: [null, null, 'NATURE'], ultimate: [null, null, 'LIFE'], enhancer: [null, 'GROWTH'] }, // life and nature, with a growth enhancer
      look: { body: 'male', build: 'buff', height: 'tall', head: 'bearded', hair: 'spiked', headwear: 'none', torso: 'vest', cape: 'none', hands: 'gloves', legs: 'pants', feet: 'boots', weapon: 'none', colors: { skin: 'olive', eye: 'brown', hair: 'black', torso: 'white', hands: 'gray', legs: 'black', feet: 'charcoal' } } },
    york: { name: 'York', cls: 'SWORDSMAN', element: 'DARK', ranger: true, trait: 'rival', blurb: 'A hunter who has worn so many faces that his own is slipping away. His blood sword is bonded to him.',
      moves: { basic: [null, null, 'BLEED'], special: [null, null, 'SWORD'], ultimate: [null, null, 'BLEED'], enhancer: [null, 'WITHER'] }, // two blood attacks, a sword special, a wither
      look: { body: 'male', build: 'lean', height: 'average', head: 'elf', hair: 'messy', headwear: 'hood', torso: 'longcloak', cape: 'none', hands: 'gloves', legs: 'leggings', feet: 'boots', weapon: 'bloodblade', colors: { skin: 'blue', eye: 'gray', hair: 'blue', headwear: 'charcoal', torso: 'charcoal', hands: 'charcoal', legs: 'charcoal', feet: 'charcoal' } } },
    sprocket: { name: 'Sprocket', cls: 'MONSTROSITY', element: 'RECKLESS', ranger: true, trait: 'crescendo', blurb: 'Goblin arena champion and elected chief. Fists and gauntlets. Vain, greedy, and feeds his people first.',
      moves: { basic: ['Furious Combo', null, 'PHYSICAL'], special: ['Shadow Punch', null, 'DARK'], ultimate: ['Battle Arena Blitz', null, 'RECKLESS'] }, // the owner's three
      look: { body: 'male', build: 'average', height: 'short', head: 'goblin', hair: 'none', headwear: 'bandana', torso: 'shirt', cape: 'tattered', hands: 'gloves', legs: 'pantaloons', feet: 'boots', weapon: 'none', colors: { skin: 'green', eye: 'green', headwear: 'red', torso: 'blue', cape: 'red', hands: 'yellow', legs: 'blue', feet: 'red' } } },
    cora: { name: 'Cora', cls: 'RANGER', element: 'NATURE', ranger: true, trait: 'phases', blurb: 'A duke’s unwanted twin, and a knight anyway, with a druid sword, a blessed gold blade and the Moonweaver bow. Hates being rescued.',
      moves: { basic: ['Druid Sword', null, 'NATURE'], special: ['Blessed Gold Blade', null, 'BLEED'], ultimate: ['Moonweaver', null, 'DARK'] }, // her own three moves, one weapon each. What she carries is the druid sword, burning (owner)
      look: { body: 'female', build: 'lean', height: 'average', head: 'elf', hair: 'bob', headwear: 'headband', torso: 'vest', cape: 'none', hands: 'gloves', legs: 'shorts', feet: 'boots', weapon: 'oakblade', colors: { skin: 'amber', eye: 'red', hair: 'white', headwear: 'red', torso: 'red', hands: 'brown', legs: 'black', feet: 'maroon' } } },
    lunarion: { name: 'Lunarion', cls: 'SUMMONER', element: 'DARK', ranger: true, trait: 'finalHour', blurb: 'Serpent king and captain, who calls the Balgura to his side. Wants a world where nobody needs a devil’s bargain.',
      moves: { basic: ['Coil Blast', null, 'DARK'], ultimate: [null, null, 'DEATH'] }, // the owner's: a dark black blast, and a death ultimate; names left null are generated until he gives them. He casts through his greatsword (js/attack_styles.js)
      summon: { n: 'Balgura', an: 'Rending Leap', p: 110, ty: 'DARK' }, // his own summon when none is equipped; the usual summon rules apply
      look: { body: 'male', build: 'lean', height: 'tall', head: 'elf', hair: 'sidebraid', headwear: 'none', torso: 'robe', cape: 'trimmed', hands: 'cuffs', legs: 'pants', feet: 'boots', weapon: 'greatsword', colors: { skin: 'pale_green', eye: 'green', hair: 'white', torso: 'black', cape: 'black', hands: 'gold', legs: 'black', feet: 'black' } } },
    gog: { name: 'Gog', cls: 'FIGHTER', element: 'EARTH', ranger: true, trait: 'counterguard', blurb: 'A quiet monk who feels footsteps through the ground. Trusts only what can be proved.',
      moves: { basic: [null, null, 'FIRE'], special: [null, null, 'WATER'], ultimate: [null, null, 'EARTH'] }, // an elemental monk: fire, water and earth
      look: { body: 'male', build: 'buff', height: 'average', head: 'young', hair: 'natural', headwear: 'none', torso: 'gi', cape: 'none', hands: 'bracers', legs: 'pantaloons', feet: 'shoes', weapon: 'staff', colors: { skin: 'brown', eye: 'red', hair: 'blonde', torso: 'orange', hands: 'white', legs: 'black', feet: 'navy' } } },
    // The Rangers who stayed or came later: `home`. First Vex, Yohan and Bobo (owner, 2027-01-01), who did not go out into the five worlds: `home`. They are on the Unbound premade tile, and
    // Vex and either Yohan or Bobo join at the Bastion when the hero promises to go (AVBastion.company). Classes and traits are drafts;
    // there are more Rangers than classes. The old recruit keyed `vex` is Nim, so this Vex is `rg_vex`.
    rg_vex: { name: 'Vex', cls: 'MAGE', element: 'FIRE', ranger: true, home: true, trait: 'crescendo', blurb: 'Daughter of Lucius, a Prince of Hell. A fire savant: everything she throws burns, and her shadow throws the rest.',
      moves: { basic: ['Shadow Flame', null, 'DARK'], special: ['Fireball', null, 'FIRE'], ultimate: ['Great Fireball', null, 'FIRE'] }, // the owner's: all fire, with a darkness basic
      look: { body: 'female', build: 'lean', height: 'tall', head: 'human', hair: 'short', headwear: 'horns', torso: 'coat', cape: 'tattered', hands: 'gloves', legs: 'pants', feet: 'boots', weapon: 'none', colors: { skin: 'light', eye: 'orange', hair: 'green', torso: 'purple', cape: 'purple', hands: 'black', legs: 'black', feet: 'black' } } },
    yohan: { name: 'Yohan', cls: 'MONSTROSITY', element: 'BLEED', ranger: true, home: true, trait: 'phases', blurb: 'A blood hunter and a warden, half elf and half vampire, with a great axe. There is a grey wolf in him, and he lets it out last.',
      moves: { basic: ['Blood Wolf', null, 'BLEED'], special: ['Great Axe', null, 'PHYSICAL'], ultimate: ['Wolf Form', null, 'BLEED'] }, // the owner's (2027-01-02); his ultimate is his change into the wolf (a move by that name: there is no change of shape in the rules yet)
      look: { body: 'male', build: 'buff', height: 'tall', head: 'bearded', hair: 'xlong', headwear: 'none', torso: 'plate', cape: 'tattered', hands: 'bracers', legs: 'plate', feet: 'plate', weapon: 'axe', colors: { skin: 'light', eye: 'red', hair: 'gray', torso: 'steel', cape: 'maroon', hands: 'steel', legs: 'steel', feet: 'steel' } } },
    bobo: { name: 'Bobo', cls: 'FIGHTER', element: 'FIRE', ranger: true, home: true, trait: 'bonded', blurb: 'A stunted kobold: a lizard of a little dragon, and sure he is a big one. Bites, breathes fire, and does both at once when it counts.',
      moves: { basic: ['Bite', null, 'PHYSICAL'], special: ['Hot Breath', null, 'FIRE'], ultimate: ['Dragon Roar', null, 'DRACONIC'] }, // the owner's: Draconic ultimate, with fire and physical
      look: { body: 'male', build: 'lean', height: 'tiny', head: 'lizard', hair: 'none', headwear: 'none', torso: 'vest', cape: 'none', hands: 'none', legs: 'shorts', feet: 'shoes', weapon: 'none', colors: { skin: 'green', eye: 'yellow', torso: 'red', legs: 'tan', feet: 'brown' } } },
    // Five more (owner, 2027-01-02). Boggrin and Domminus hold the rifts in the story, so nobody meets them on the road as fighters except
    // Boggrin on the walk home from Gorran's camp (boggrinFights, js/game.js: never kept). Soren, Aradia and Aero are heroes only, so far:
    // the story does not bring them in. Elements, Domminus's, Aradia's and Aero's classes, Boggrin's Manifest and Zephyr are the owner's;
    // so is Soren's (Mage); the traits and the other names are drafts.
    boggrin: { name: 'Boggrin', cls: 'TANK', element: 'FIRE', ranger: true, home: true, trait: 'reservoir', blurb: 'A devout smith with a steel leg of his own making. What he can picture, he can Manifest: a shield, a wall, a hammer of light.',
      moves: { basic: ['Dawn Hammer', null, 'LIGHT'], special: ['Shield Shove', null, 'PHYSICAL'], ultimate: ['Azure Flame', null, 'FIRE'], enhancer: ['Manifest', 'CREATION'] },
      look: { body: 'male', build: 'buff', height: 'short', head: 'dwarf', hair: 'none', headwear: 'none', torso: 'plate', cape: 'none', hands: 'gloves', legs: 'plate', feet: 'plate', weapon: 'knight', colors: { skin: 'olive', eye: 'brown', hair: 'dark_brown', torso: 'steel', hands: 'brown', legs: 'steel', feet: 'steel' } } },
    domminus: { name: 'Domminus', cls: 'MAGE', element: 'DEATH', ranger: true, home: true, trait: 'finalHour', blurb: 'A curious, reckless witch who talks to animals and holds back a hunger. Where you come from isn’t who you are.',
      moves: { basic: ['Bramble Hex', null, 'NATURE'], special: ['Raven’s Toll', null, 'DEATH'], ultimate: ['The Hunger', null, 'DEATH'] },
      look: { body: 'female', build: 'average', height: 'average', head: 'human', hair: 'wavy', headwear: 'hood', torso: 'robe', cape: 'tattered', hands: 'none', legs: 'pants', feet: 'shoes', weapon: 'none', colors: { skin: 'light', eye: 'purple', hair: 'blonde', headwear: 'purple', torso: 'tan', cape: 'purple', legs: 'brown', feet: 'brown' } } },
    soren: { name: 'Soren', cls: 'MAGE', element: 'LIGHT', ranger: true, home: true, trait: 'zeroPoint', blurb: 'Son of Cera, and the winged brother of darkness who chose the light.',
      moves: { basic: ['Black Feather', null, 'DARK'], special: ['Skyfall', null, 'WIND'], ultimate: ['The Light I Chose', null, 'LIGHT'] }, // his special is flown: wings in the look make wind a dive (js/attack_styles.js WINGED)
      look: { body: 'male', build: 'lean', height: 'tall', head: 'human', hair: 'messy', headwear: 'none', torso: 'coat', cape: 'wings', hands: 'gloves', legs: 'pants', feet: 'boots', weapon: 'none', colors: { skin: 'light', eye: 'red', hair: 'black', torso: 'black', cape: 'black', hands: 'black', legs: 'black', feet: 'black' } } },
    aradia: { name: 'Aradia', cls: 'TANK', element: 'NATURE', ranger: true, home: true, trait: 'counterguard', blurb: 'A pink druid, part nymph and part devil, who knows every flower by name. She has picked a great many of them for Eralos, and given him none.',
      moves: { basic: ['Petal Lash', null, 'NATURE'], special: ['Nectar Bloom', null, 'LIFE'], ultimate: ['Garden of Aradia', null, 'NATURE'], enhancer: ['Deep Roots', 'GROWTH'] },
      look: { body: 'female', build: 'average', height: 'average', head: 'elf', hair: 'cloudcurls', headwear: 'darkhorns', torso: 'frills', cape: 'none', hands: 'cuffs', legs: 'leggings', feet: 'socks', weapon: 'staff', colors: { skin: 'pink', eye: 'red', hair: 'peach', torso: 'navy', hands: 'purple', legs: 'navy', feet: 'purple' } } },
    aero: { name: 'Aero', cls: 'SUMMONER', element: 'RANGED', ranger: true, home: true, trait: 'bonded', blurb: 'A changeling ranger with an easy laugh. Some nights there is one wolf at the fire, some nights two.',
      moves: { basic: ['Trail Shot', null, 'RANGED'], special: ['Pack Volley', null, 'RANGED'], ultimate: ['Two Wolves', null, 'RANGED'] }, // the owner's: a summoner whose three attacks are all ranged. Taking the wolf's shape is a name here, as Yohan's is: the rules have no change of shape yet
      summon: { n: 'Zephyr', an: 'Gale Pounce', p: 110, ty: 'RANGED' }, // the wolf beside him, when no other summon is equipped
      look: { body: 'male', build: 'lean', height: 'average', head: 'elf', hair: 'longmessy', headwear: 'none', torso: 'leather', cape: 'cape', hands: 'bracers', legs: 'pants', feet: 'boots', weapon: 'bow', colors: { skin: 'brown', eye: 'yellow', hair: 'white', torso: 'forest', cape: 'forest', hands: 'brown', legs: 'brown', feet: 'brown' } } },
    // A bonus hero (owner, 2027-01-02): on the Unbound tile after the Rangers, and not one of them (`bonus`). Nobody meets him in the story yet.
    // Water, the trident and who he is are the owner's; so is his class (Tactician); trait and move names are drafts.
    velnos: { name: 'Velnos Morze', cls: 'TACTICIAN', element: 'WATER', bonus: true, trait: 'linkChain', blurb: 'A Corussi knight of the sea, born to the phalanx. Captain of the Sapphire Reign, a great privateer of the island nation of Seelin.',
      moves: { basic: ['Trident Drive', null, 'WATER'], special: ['Breaking Phalanx', null, 'WATER'], ultimate: ['The Sapphire Reign', null, 'WATER'] },
      look: { body: 'male', build: 'buff', height: 'tall', head: 'elf', hair: 'coral', headwear: 'none', torso: 'plate', cape: 'none', hands: 'bracers', legs: 'plate', feet: 'plate', weapon: 'coraltrident', colors: { skin: 'deep_blue', eye: 'orange', hair: 'orange', torso: 'sapphire', hands: 'orange', legs: 'sapphire', feet: 'sapphire' } } },
    seren: { name: 'Seren Vale', cls: 'FIGHTER', element: 'LIGHT', universe: 'Dragon Ball Z', blurb: 'A monk of the dawn temple with fists like sunrise.' },
  };
  /** One tile's heroes on "Select A Premade", in table order: a world's people who are not Rangers, or the Rangers and then the bonus heroes for the sixth tile. */
  const premadeWorldIds = key => !PREMADES.worlds.includes(key) ? [] : Object.keys(RECRUITS).filter(id => key === PREMADES.unbound.key ? RECRUITS[id].ranger || RECRUITS[id].bonus : !RECRUITS[id].ranger && RECRUITS[id].world === key);
  /** Everybody "Select A Premade" offers, tile by tile (PREMADES.worlds). */
  const premadeRecruits = () => PREMADES.worlds.flatMap(premadeWorldIds);

  // ---------- Guide › Codex (help text for the world side) ----------
  // How to Play → Start: the one-page pitch for brand-new players. It sells the fun and how simple it is; the rules
  // live in the other guide tabs. {fighters} {universes} {summons} are filled from the card data (rounded down).
  const GUIDE_START = {
    title: 'How to Play',
    headline: 'Your anime fighter. Your adventure.',
    steps: [['🎨', 'Make a fighter'], ['🧭', 'Explore'], ['⚔️', 'Win battles']],
    tiles: [
      { icon: '🃏', name: '{fighters}+ fighters', desc: 'Play a legend or build your own.' },
      { icon: '🌌', name: '{universes} universes', desc: 'Heroes and villains from your favourite anime.' },
      { icon: '🗺️', name: 'A 3D world', desc: 'Walk, talk and fight. Inns heal you. It saves as you walk.' },
      { icon: '👆', name: 'One-tap battles', desc: 'Pick a move each turn. Get every foe to 0 HP to win.' },
      { icon: '✴️', name: 'Steal powers', desc: 'Beat a universe boss and take its power.' },
      { icon: '🐉', name: '{summons}+ summons', desc: 'Call in allies in the middle of a fight.' },
    ],
    // While Select A Premade offers the recruits (PREMADES.source 'recruits'), these stand in for the tiles at the same place. {heroes} {worlds} are counted.
    recruitTiles: [{ icon: '🃏', name: '{heroes} premade heroes', desc: 'Pick one, or build your own.' }, { icon: '🌌', name: '{worlds} worlds', desc: 'Each world has its own people and traits.' }],
    premadeRecruits: 'Pick a world, then one of its people (Siegelings also offers its creatures; Unbound has the eighteen Rangers and a guest). Their class, element, moves and trait are already set. They start at level 5.',
    tryIt: 'Practice fight', // the Battle Tutorial, from here too
    cta: 'Let’s go!',
    more: 'Want the details?',
  };

  // On the fighter builder's 3D preview, and beside the universe on the premade picker.
  const STUDIO_EASE = { studio: 'Pick what you like. You can learn the words later.', premade: 'Pick who you like' };
  // The first lines of the Battle tab, before its tables.
  const GUIDE_BATTLE_SHORT = [
    'The fastest fighter goes first. On your turn, pick one move.',
    'Moves cost stamina (ST). When you can’t pay for any, you Focus: you lose a turn and get your ST back.',
    'Keep attacking: Block deals no damage. Save it for a hit that could beat you.',
    'You win when every foe is at 0 HP. You lose when your whole party is.',
  ];
  // Everything the tutorials say: the Battle Tutorial (order and rules in js/combat_tutorial.js), the tip in the first
  // real fight (only for a player who chose the tutorial) and the walking lesson. Two or three short lines each.
  // {braces} are filled in by the game; where the
  // controls differ there is one text for `keys` and one for `touch`.
  const TUTORIAL = {
    now: 'Yours from level 1', later: 'Unlocks at level {n}', next: 'Continue', press: 'Press {move} ({name}).', pressPlain: 'Press {name}.',
    fight: {
      fighter: '100 Seal Sakura Haruno', name: 'Sakura Haruno', summon: 'Magnemite Bud', title: 'The Will of Fire', // Sharpshooter and nothing else: no lesson is lost to a miss, and Blitz keeps its normal limit
      dummy: { name: 'Training Dummy', hpMult: 1.96, tap: { name: 'Practice Tap', ap: 34 }, swing: { name: 'Big Swing', ap: 470 } },
    },
    meet: { small: 'Battle Tutorial', title: 'Meet {fighter}', button: 'Start',
      text: 'You’re borrowing this strong fighter to practice. Get the dummy to 0 HP to win. If your own HP runs out, you lose.' },
    blocked: '🛡️ Your Block cut that hit from {full} to {took}.',
    // In level order, so what a new hero already has comes first. The stamina adds up: see `encounter`.
    steps: [
      { action: 'basic', name: 'Basic', title: 'Basic: your cheap attack', hint: 'Higher speed (💨) goes first: you. Moves cost stamina (ST), the blue number. The star number is power. Hits vary: some miss, some hit extra hard.',
        done: 'Now the dummy’s turn.' },
      { action: 'block', name: 'Block', title: 'Block: take less damage', hint: 'The dummy will swing hard. Block doubles your defense (DEF) until your next turn. But it deals no damage, so in real fights keep attacking. Block only a hit that could beat you, or one a boss warns you about.',
        done: 'Here comes the big swing…' },
      { action: 'focus', name: 'Focus', title: 'Focus: get your stamina back', hint: 'You had too little ST for any move, so you Focused. It takes a turn, but heals you and brings back 90 ST, with more ATK and DEF.',
        done: 'Back to full strength.' },
      { action: 'enhancer', name: 'Enhancer', title: 'Enhancer: your class’s extra', hint: 'Each class has its own. This one heals you. Yours may boost you or hit the foe.',
        done: 'Healed.' },
      { action: 'special', name: 'Special', title: 'Special: hit harder', hint: 'Stronger than Basic, for 30 ST. Tap an icon or number on your card to see what it means.',
        done: 'The bar above the dummy is its HP.' },
      { action: 'blitz', name: 'Blitz', title: 'Blitz: Focus early', hint: 'For 50 ST or less, after your first Focus. No healing, but a bigger boost to ATK and DEF. It ends your turn; you start the next at 90 ST.',
        done: 'You’re stronger now.' },
      { action: 'resolve', name: 'Resolve', title: 'Resolve: once per fight', hint: 'After a Focus. You heal, gain 60 ST and more ATK, but lose some DEF. It ends your turn and frees your summon.',
        done: 'Your summon is ready.' },
      { action: 'summon', name: 'Summon', title: 'Summon: a free attack', hint: 'Your summon attacks and you still get your turn. After your next Focus you can call it again.',
        done: 'It’s still your turn.' },
      { action: 'ultimate', name: 'Ultimate', title: 'Ultimate: finish it!', hint: 'Your biggest hit, for 80 ST.',
        done: 'That’s the finishing blow!' },
    ],
    result: { won: 'You won!', wonText: 'The dummy is at 0 HP.', lost: 'Practice over', lostText: 'Try the lesson again whenever you like.',
      ladder: 'Your own hero starts with less', level: 'Level {n}', again: 'Practice again', saved: 'Your adventure hasn’t changed.',
      finish: { world: 'Enter the world →', dojo: 'Back to Dojo', back: 'Back to the game', title: 'Back to title' } },
    skip: { label: 'Leave', small: 'Skip the lesson' },
    // A line or two on the player's own turns. `basic` is for a new hero, until their first move. The rest are for a fighter
    // who has an Ultimate (premades), until they use it; which one shows is AVCombatTutorial.firstFight's choice.
    // `act` is the button to outline. `charge`, `again` and `blitz` only come up with the Ultimate meter on.
    firstFight: {
      basic: { act: 'basic', title: 'Pick Basic to attack.', text: 'Win to level up!' },
      charge: { title: 'Charge your Ultimate.', text: 'Spend ST on moves, then you Focus: +{focus}%.' },
      again: { title: 'Ultimate {now}% charged.', text: 'Keep using moves until you Focus again: +{focus}%.' },
      blitz: { act: 'blitz', title: 'Ultimate {now}% charged.', text: 'Blitz to Focus right now: +{focus}%.' },
      stamina: { title: 'Your Ultimate needs {cost} ST.', text: 'Use your moves. When ST runs low you Focus: back to {st}.' },
      ready: { act: 'ultimate', title: 'Ultimate ready!', text: 'Your biggest hit, for {cost} ST.' },
    },
    // On the defeat page, while the party is level {until} or lower.
    lost: { until: 3, text: 'You’re healed, so try again. Some wild foes are too strong for level {n}: leave with ☰ → Flee.' },
    // The walking lesson. Tips stay on screen; the guide's lines play once, after the first chat.
    world: {
      welcome: { keys: 'Welcome to {place}, {name}! Press Space to go on.', touch: 'Welcome to {place}, {name}! Tap here to go on.' },
      walk: { keys: '1 of 3 · Walk: WASD, arrow keys, or click the ground.', touch: '1 of 3 · Walk: use the stick, or tap the ground.' },
      talk: { keys: '2 of 3 · Walk up to a person and press Space to talk.', touch: '2 of 3 · Walk up to a person and tap the pink A button to talk.' },
      guide: ['Hurt after a fight? Use a Healing Herb from your 🎒 Bag, or pay {inn} gold at the Inn. If you lose, you wake up there with a fifth of your gold gone.',
        'The Arcana sells new moves. Click or tap your gold to see what gems 💎 and essence ✨ do. The game saves as you walk.'],
      go: { keys: '3 of 3 · Follow the arrow on the “{goal}” card to your next fight. Click the small map to see it all.', touch: '3 of 3 · Follow the arrow on the “{goal}” card to your next fight. Tap the small map to see it all.' },
      letter: { keys: '3 of 3 · Follow the arrow on the “{goal}” card to the mailbox, then press Space.', touch: '3 of 3 · Follow the arrow on the “{goal}” card to the mailbox, then tap the pink A button.' }, // instead of `go` while the letter waits
      wild: 'Wild fights can start as you walk out here. The dot by your gold warns you: yellow, then red.',
    },
  };

  // Hand-written cards per Codex category. The guide also adds cards built from REGIONS, MECHANICS,
  // RECRUITS, SLOT_UNLOCK and the world tables (AVWorld.ITEMS / PLACE_INFO). Pill tone: up | down | info | ''.
  const GUIDE_CODEX = {
    world: [
      { icon: '🕹️', name: 'Moving', desc: 'Move freely in any direction.', pills: [['👆 thumbstick: left half of the screen'], ['⌨️ WASD / arrows · Shift runs'], ['🖱️ tap to walk'], ['🅰️ Space · Enter · A: interact', 'info'], ['☰ Esc: menu', 'info']] },
      { icon: '🗺️', name: 'Map', desc: 'Tap the minimap to open it full screen.', pills: [['World · Region · Local'], ['🟡 next story fight', 'info'], ['🩷 region boss', 'down'], ['🔵 side quest', 'info'], ['👑 you']] },
      { icon: '⚠️', name: 'Encounters', desc: 'Your party aura warns you before a fight.', pills: [['⚪ → 🟡 → 🔴 = closer'], ['🔴 wild: 4 s to reach safe ground', 'down'], ['🌾 tall grass: more fights', 'down']] },
      { icon: '👁️', name: 'Views', desc: 'Some routes only show in first person.', pills: [['3D'], ['1st person'], ['V to switch', 'info']] },
      { icon: '🧭', name: 'Goal chip', desc: 'Shows what you are following, how far it is and which way. Tap it to follow the main story or any open quest.', pills: [['◆ main story'], ['♛ boss', 'down'], ['⚑ quest', 'info'], ['? ready to report', 'up']] },
      { icon: '🛤️', name: 'Open roads', desc: 'Every region can be walked to from the start. The level on the location plate tells you what you are walking into.', pills: [['no locked regions', 'up'], ['check the level', 'down']] },
      { icon: '🗿', name: 'Waystones', desc: 'Each main town has one. Touch it to travel, free, to any town you have already walked into.', pills: [['6 towns'], ['free', 'up']] },
      { icon: '🕳️', name: 'Caves', desc: 'Look for a timbered rock mouth with a lit lantern. Two dozen are open across the world, the first just outside Willowmere. No key needed.', pills: [['⛏️ ore inside', 'up'], ['deeper = richer', 'up'], ['tougher foes', 'down'], ['🔑 Desert Vault key: Ancient Ruin', 'info']] },
      { icon: '🚪', name: 'Hidden rooms', desc: 'When an eye floats over a bookcase, a hearth or a cracked wall, look in first person and inspect it. Each room holds one rare arm, move or summon. Ask people if they have heard any rumors.', pills: [['👁 first person'], ['stays open', 'up']] },
    ],
    towns: [
      { icon: '🏠', name: 'Houses', desc: 'Walk in and talk to residents for tips.', pills: [['tips', 'info']] },
      { icon: '🧙', name: 'Secret merchants', tag: 'Hermit Wizard · Black Market', desc: 'Hidden in far corners and deep caves. They mostly take gems.', pills: [['XP tomes', 'up'], ['Arcane Ultimate Move Arms', 'up'], ['SOULCHAIN · GAMBLE', 'info'], ['mercenaries', 'info'], ['🎰 slot machine'], ['💎 gems', 'down']] },
    ],
    quests: [
      { icon: '⚔️', name: 'Story battles', desc: 'Five per region. The fifth is the boss.', pills: [['5 per region'], ['5th = boss', 'down'], ['🟡 on the map', 'info'], ['recruits join', 'up']] },
      { icon: '🧭', name: 'Scouting quests', desc: 'Talk to a Gatekeeper marked !, go to both markers and deal with what you find there, then report back at ?.', pills: [['! take'], ['🔵 visit 2'], ['? return'], ['🪙 gold', 'up']] },
      { icon: '📜', name: 'Town jobs', tag: 'every main town', desc: 'Residents marked ! give jobs. Finishing one opens follow-ups, and people remember what you did. Someone marked … has a question for you.', pills: [['clues'], ['fights', 'down'], ['treasure', 'up'], ['hidden shops', 'info']] },
      { icon: '🆚', name: 'Rivals', desc: 'Optional elite fights on the Ethereal Plane, in the mines and in the vault.', pills: [['tough', 'down'], ['💎 gems', 'up'], ['🪙 gold', 'up'], ['🦾 Move Arm', 'up']] },
      { icon: '📋', name: 'Quests tab', desc: 'Menu › Quests tracks story and side quests.', pills: [['progress', 'info']] },
    ],
    items: [
      { icon: '💰', name: 'Currencies', desc: 'Gold comes from battles, quests and chests. Gems come from mining, rivals, bosses and the Abyss Tower, or from the guild gem trade at 40 gold a gem. Essence drops from every battle you win, and you can dismantle arms or distill unused moves for more.', pills: [['🪙 gold: inns · shops · Arcana · Dojo arms · guild fee'], ['💎 gems: Dojo training (levels to 999, class tier to 10) · secret merchants', 'info'], ['✨ essence: craft talismans · attune traits', 'up']] },
      { icon: '⛏️', name: 'Pickaxe', tag: 'Lv 3 · 200g, or the first rock', desc: 'Mine rocks with ore showing on them, out in the open and in caves. They regrow when you rest at an inn.', pills: [['🟠 copper: gems + gold'], ['🔴 iron: gems'], ['🟡 gold: more gold', 'up'], ['🔵 crystal: more gems', 'up'], ['⚪ diamond: most gems', 'up'], ['regrow at inn', 'info']] },
      { icon: '🎣', name: 'Fishing rod', tag: 'Lv 1 · 120g', desc: 'Fish in any water.', pills: [['🐟 Grilled Fish', 'up']] },
      { icon: '🔨', name: 'Hammer', tag: 'Lv 20 · 900g', desc: 'Break cracked walls to find hidden stashes.', pills: [['🧱 cracked walls'], ['stashes', 'up']] },
      { icon: '🎁', name: 'Loot', desc: 'Chests, lost packs, sacks, purses, coins and remains. Search trees, fruit trees and cacti too.', pills: [['🪙 gold', 'up'], ['💎 gems', 'up'], ['🦾 Move Arms', 'up'], ['🆙 XP', 'up'], ['🌳 search: loot, heal or ambush', 'info']] },
      { icon: '🏯', name: 'Tool unlocks', desc: 'Outfitters sell tools as your strongest fighter levels up, each costing more than the last: Fishing Rod (Lv 1, 120g), Pickaxe (Lv 3, 200g), Bug Net (Lv 5, 300g), Axe (Lv 8, 450g), Shovel (Lv 12, 650g), Cage Traps (Lv 15, 80g each, more in later regions) and Hammer (Lv 20, 900g).', pills: [['🔒 level-locked', 'info']] },
      { icon: '🪏', name: 'Shovel', tag: 'Lv 12 · 650g', desc: 'Dig up dirt mounds, bones and skeletons for fossils and relics. Sell them at Outfitters. Mounds refill when you rest at an inn.', pills: [['🦴 fossils', 'up'], ['🏺 relics', 'up'], ['regrow at inn', 'info']] },
      { icon: '🪓', name: 'Axe', tag: 'Lv 8 · 450g', desc: 'Chop trees for firewood. Stumps grow back when you rest at an inn. Craft cage traps from wood in the Bag.', pills: [['🪵 wood', 'up'], ['🪤 craft traps', 'info']] },
      { icon: '🥅', name: 'Net & traps', tag: 'net Lv 5 · traps Lv 15', desc: 'Catch small animals with the net and medium ones with a cage trap (used up). Each catch gives Essence and fills the Codex; the first of each kind also pays gold.', pills: [['🐇 small: net'], ['🦊 medium: trap'], ['✨ essence', 'up']] },
      { icon: '🦌', name: 'Hunting', desc: 'Over 40 kinds of animals live in the wild, each in its own biomes. Hunt any of them for meat, pelts, feathers and honey. Large animals can only be hunted.', pills: [['🍖 Roast Meat', 'up'], ['🦊 pelts', 'up']] },
    ],
    gear: [
      { icon: '🎖️', name: 'Title', desc: 'A passive that ticks every turn, or a rule such as Elemental Buff, Pierce or Sharpshooter.', pills: [['every turn', 'info'], ['rules', 'info']] },
      { icon: '🦾', name: 'Arm · defence', desc: 'Works from the start of every battle.', pills: [['🌐 Shield'], ['💠 Barrier'], ['🔄 Parry'], ['🩸 Siphon: heal on hit', 'up'], ['✴️ Ultimax: +AP, +ATK/DEF', 'up'], ['🔮 Mana: AP on Focus', 'up']] },
      { icon: '🗡️', name: 'Arm · attack', desc: 'A Basic, Special or Ultimate arm boosts that slot, or can be taught as a new move.', pills: [['up to +22% AP', 'up'], ['teach as a move (Gear tab)', 'info']] },
      { icon: '🧬', name: 'Summon', desc: 'A free action: damage, a protection or an enhancer. It does not use your turn.', pills: [['unlocks Lv 4 / ⚡ Resolve', 'info'], ['1 charge, refills on 🌀 Focus', 'info'], ['Summoner: from Lv 1, 2 charges, +50%', 'up']] },
      { icon: '📦', name: 'Where gear comes from', desc: 'Chick joins once an active fighter reaches level 4.', pills: [['universe foes drop their gear', 'up'], ['Abyss floors', 'up'], ['Crown Rifts: legendary', 'up'], ['Dojo: named arms', 'info']] },
    ],
    bosses: [
      { icon: '🏛️', name: 'Guild Hall', tag: '1000 gold to join', desc: 'Joining costs 1000 gold and opens party management, the Abyss Tower, the Crown Rifts and the gem trade, at 40 gold a gem.', pills: [['🪙 1000 gold', 'down'], ['💎 40 gold a gem', 'info']] },
      { icon: '🗼', name: 'Abyss Tower', tag: 'any Guild Hall', desc: '100 floors of database fighters wearing that floor\'s gear. Guild members only.', pills: [['100 floors'], ['new floor: its title, arm & summon', 'up']] },
      { icon: '👑', name: 'Crown Rifts', tag: 'after Abyss floor 10', desc: 'The universe bosses with their card, tactics and gear.', pills: [['tactics', 'down'], ['their gear + legendary gear', 'up']] },
    ],
    grow: [
      { icon: '🧑‍🤝‍🧑', name: 'Party', desc: 'Up to 3 active fighters. Benched fighters still learn.', pills: [['3 active'], ['bench: ½ XP', 'info'], ['manage from Menu or a joined Guild Hall', 'info']] },
      { icon: '🦾', name: 'Learning moves', desc: 'Moves grow with your level, so old favourites stay useful.', pills: [['new move every other level', 'up'], ['Move Arms', 'up'], ['Arcana', 'info'], ['Dojo: own element cheaper', 'info']] },
      { icon: '★', name: 'Enhancer mastery', desc: 'Use an off-class enhancer enough times and that class can pick it at level 2 forever.', pills: [['10 uses', 'info'], ['every future fighter of that class', 'up']] },
      { icon: '✴️', name: 'Universe traits', desc: 'Created fighters start Unbound. Free Boggrin from Bandit King Gorran and take him to Willowmere’s Old Arch, where the rift opens. From level 6, beat a universe’s level 10 boss to unlock its trait, and from level 20 spend 40 of its Essence to attune another unlocked trait.', pills: [['rift Lv 6', 'info'], ['boss Lv 10', 'up'], ['attune Lv 20', 'info']] },
      { icon: '🩹', name: 'Earned affinities', desc: 'A critical hit from an element you have no affinity with may leave you weak to it. The Dojo can train it away.', pills: [['crit → maybe weak', 'down'], ['Dojo fixes it', 'up']] },
      { icon: '🌱', name: 'Stat seeds', tag: 'General Store', desc: 'Power, Guard and Life Seeds raise one fighter\'s stats for good.', pills: [['+ATK', 'up'], ['+DEF', 'up'], ['+HP', 'up']] },
    ],
  };

  // ---------- Regions & enemies ----------
  // enemy template: { name, cls, element, hpMult, extraElements? }
  const REGIONS = [
    {
      id: 'outskirts', name: 'Verdant Outskirts', emoji: '🌿', minLevel: 1,
      desc: 'Rolling hills where bandits and wild beasts prey on travelers.',
      enemies: [
        { name: 'Thornback Boar', cls: 'MONSTROSITY', element: 'NATURE' },
        { name: 'Hill Bandit', cls: 'FIGHTER', element: 'PHYSICAL' },
        { name: 'Bandit Archer', cls: 'RANGER', element: 'RANGED' },
        { name: 'Moss Sprite', cls: 'HEALER', element: 'NATURE' },
        // animated monsters drawn in code (js/custom_sprites.js): wild encounters and rivals only
        { name: 'Meadow Slime', cls: 'TANK', element: 'NATURE', sprite: 'mon_slime_green' },
        { name: 'Spore Shroomling', cls: 'HEALER', element: 'POISON', sprite: 'mon_shroom_red' },
      ],
      stages: [
        { name: 'Road Ambush', level: 1, foes: [1], ambush: true }, // ambush: no backing out until it is won, only a run (RUN)
        { name: 'Boar Den', level: 2, foes: [0] }, // nobody joins here any more (owner, 2027-01-01): the first fighter to join is Boggrin, once he is free (js/bastion.js). Kaede's row stays for saves that have her.
        { name: 'Bandit Camp', level: 3, foes: [1, 2] },
        { name: 'Sprite Grove', level: 4, foes: [3, 0, 2] },
        { name: 'Bandit King Gorran', level: 5, boss: { name: 'Bandit King Gorran', cls: 'FIGHTER', element: 'PHYSICAL', hpMult: 1.8, mechanics: ['ENRAGE'], minions: [1] } },
      ],
    },
    {
      id: 'ember', name: 'Ember Wastes', emoji: '🔥', minLevel: 5,
      desc: 'A scorched desert of lava vents and fire-worshipping cults.',
      enemies: [
        { name: 'Cinder Hound', cls: 'ASSASSIN', element: 'FIRE' },
        { name: 'Magma Golem', cls: 'TANK', element: 'EARTH' },
        { name: 'Flame Cultist', cls: 'MAGE', element: 'FIRE' },
        { name: 'Sand Viper', cls: 'ASSASSIN', element: 'POISON' },
        { name: 'Magma Slime', cls: 'TANK', element: 'FIRE', sprite: 'mon_slime_red' },
        { name: 'Ember Wisp', cls: 'MAGE', element: 'FIRE', sprite: 'mon_wisp_red' },
        { name: 'Dune Beetle', cls: 'FIGHTER', element: 'EARTH', sprite: 'mon_beetle_gold' },
      ],
      stages: [
        { name: 'Scorched Trail', level: 5, foes: [0, 0] },
        { name: 'Golem Quarry', level: 6, foes: [1, 2] },
        { name: 'Viper Dunes', level: 7, foes: [3, 3, 0], recruit: 'brakk' },
        { name: 'Cult Temple', level: 8, foes: [2, 2, 1] },
        { name: 'Ignis, Ash Tyrant', level: 10, boss: { name: 'Ignis, Ash Tyrant', cls: 'MAGE', element: 'FIRE', hpMult: 2.0, mechanics: ['BLOODLUST', 'ABSORB_FIRE'], minions: [2] } },
      ],
    },
    {
      id: 'frost', name: 'Frostpeak Range', emoji: '❄️', minLevel: 10,
      desc: 'Frozen peaks where blizzards hide ancient guardians.',
      enemies: [
        { name: 'Frost Wolf', cls: 'ASSASSIN', element: 'ICE' },
        { name: 'Yeti Brute', cls: 'MONSTROSITY', element: 'PHYSICAL' },
        { name: 'Glacier Witch', cls: 'MAGE', element: 'WATER' },
        { name: 'Harpy', cls: 'RANGER', element: 'WIND' },
        { name: 'Frost Slime', cls: 'TANK', element: 'ICE', sprite: 'mon_slime_blue' },
        { name: 'Ice Golem', cls: 'MONSTROSITY', element: 'ICE', sprite: 'mon_golem_ice' },
        { name: 'Snow Wisp', cls: 'MAGE', element: 'WATER', sprite: 'mon_wisp_blue' },
      ],
      stages: [
        { name: 'Snowbound Pass', level: 10, foes: [0, 3] },
        { name: 'Yeti Cave', level: 11, foes: [1, 1] },
        { name: 'Witch Hollow', level: 12, foes: [2, 0, 3], recruit: 'lumi' },
        { name: 'Harpy Cliffs', level: 13, foes: [3, 3, 2] },
        { name: 'Glaciera, the White Queen', level: 15, boss: { name: 'Glaciera, the White Queen', cls: 'MAGE', element: 'ICE', hpMult: 2.2, mechanics: ['INTIMIDATION', 'STAGGER'], minions: [0] } },
      ],
    },
    {
      id: 'storm', name: 'Stormspire City', emoji: '🌩️', minLevel: 15,
      desc: 'A neon metropolis of gangs, gunslingers and psychic syndicates.',
      enemies: [
        { name: 'Volt Runner', cls: 'ASSASSIN', element: 'ELECTRIC' },
        { name: 'Syndicate Gunner', cls: 'RANGER', element: 'GUN' },
        { name: 'Psi Agent', cls: 'MAGE', element: 'PSYCHIC' },
        { name: 'Riot Mech', cls: 'TANK', element: 'GRAVITY' },
        { name: 'Scrap Golem', cls: 'TANK', element: 'ELECTRIC', sprite: 'mon_golem_grey' },
        { name: 'Volt Beetle', cls: 'ASSASSIN', element: 'ELECTRIC', sprite: 'mon_beetle_teal' },
        { name: 'Watcher Eye', cls: 'MAGE', element: 'PSYCHIC', sprite: 'mon_eye_gold' },
      ],
      stages: [
        { name: 'Back Alleys', level: 15, foes: [0, 1] },
        { name: 'Neon Market', level: 16, foes: [1, 1, 0], recruit: 'riko' },
        { name: 'Syndicate HQ', level: 17, foes: [2, 3] },
        { name: 'Rooftop Chase', level: 18, foes: [0, 2, 3], recruit: 'garrow' },
        { name: 'Director Null', level: 20, boss: { name: 'Director Null', cls: 'MAGE', element: 'PSYCHIC', hpMult: 1.8, mechanics: ['PETRIFIED_FEAR', 'OVERWHELMING_POWER'], minions: [1] } },
      ],
    },
    {
      id: 'abyss', name: 'Abyssal Hollow', emoji: '🌑', minLevel: 20,
      desc: 'A sunken underworld where death itself keeps court.',
      enemies: [
        { name: 'Grave Knight', cls: 'SWORDSMAN', element: 'DEATH' },
        { name: 'Plague Doctor', cls: 'HEALER', element: 'POISON' },
        { name: 'Shade Stalker', cls: 'ASSASSIN', element: 'DARK' },
        { name: 'Bone Colossus', cls: 'MONSTROSITY', element: 'BLEED' },
        { name: 'Crypt Bat', cls: 'ASSASSIN', element: 'DARK', sprite: 'mon_bat_dark' },
        { name: 'Blood Bat', cls: 'ASSASSIN', element: 'BLEED', sprite: 'mon_bat_red' },
        { name: 'Wailing Ghost', cls: 'MAGE', element: 'DEATH', sprite: 'mon_ghost_white' },
        { name: 'Rot Shroomling', cls: 'HEALER', element: 'ROT', sprite: 'mon_shroom_purple' },
      ],
      stages: [
        { name: 'Gate of Bones', level: 20, foes: [0, 2] },
        { name: 'Plague Ward', level: 21, foes: [1, 1, 2], recruit: 'vex' },
        { name: 'Colossus Pit', level: 22, foes: [3, 0] },
        { name: 'Shadow Court', level: 24, foes: [2, 2, 1], recruit: 'onimaru' },
        { name: 'Morrigan, Queen of Ends', level: 26, boss: { name: 'Morrigan, Queen of Ends', cls: 'SWORDSMAN', element: 'DEATH', hpMult: 2.0, mechanics: ['REGENERATION', 'BLOODLUST'], minions: [1] } },
      ],
    },
    {
      id: 'rift', name: 'Celestial Rift', emoji: '🌕', minLevel: 26,
      desc: 'A tear in the sky where time unravels and dragons sleep.',
      enemies: [
        { name: 'Seraph Sentinel', cls: 'FIGHTER', element: 'LIGHT' },
        { name: 'Chrono Wraith', cls: 'MAGE', element: 'TIME' },
        { name: 'Star Eater', cls: 'MONSTROSITY', element: 'GRAVITY' },
        { name: 'Wyrmling', cls: 'SWORDSMAN', element: 'ENERGY' },
        { name: 'Void Eye', cls: 'MAGE', element: 'GRAVITY', sprite: 'mon_eye_purple' },
        { name: 'Astral Ghost', cls: 'MAGE', element: 'TIME', sprite: 'mon_ghost_teal' },
        { name: 'Star Wisp', cls: 'MAGE', element: 'ENERGY', sprite: 'mon_wisp_purple' },
        { name: 'Void Slime', cls: 'TANK', element: 'DARK', sprite: 'mon_slime_purple' },
      ],
      stages: [
        { name: 'Shattered Stairway', level: 26, foes: [0, 1], recruit: 'seren' },
        { name: 'Clockless Garden', level: 27, foes: [1, 1, 3] },
        { name: 'Event Horizon', level: 28, foes: [2, 0, 3] },
        { name: 'Dragon\'s Nest', level: 30, foes: [3, 3, 2] },
        { name: 'Aurelion, Dragon of Eternity', level: 33, boss: { name: 'Aurelion, Dragon of Eternity', cls: 'MONSTROSITY', element: 'DRACONIC', hpMult: 2.0, mechanics: ['ENRAGE', 'REGENERATION'], minions: [0] } },
      ],
    },
  ];

  // ---------- Universe Mission Boards (js/missions.js, data from js/scenario_data.js) ----------
  // Each portal universe's scenarios become chapters of `chapterSize` missions, ordered by the export's enemy level;
  // a chapter opens when the one before it is cleared, and its raids close it. A mission is 1–3 rounds of at most
  // `maxFoes` enemies (rounds = ceil(foes / 2)); a raid is the boss's escorts, then the boss alone with its tactics.
  // Base level climbs levelStep per mission from levelMin (cap levelMax; raids + raidBonus), then follows the
  // party like the rest of the world (E.zoneLevel). A raid boss fights `raidBoss.levels` above that with the atk/def
  // multipliers (E.applyFormat), like the portal's 3v1 Empowered foe. hpMult by enemies in the round; first clears pay gold and the
  // universe's own Essence, raids raidMult times as much plus a sure Move Arm from the boss.
  const MISSIONS = {
    chapterSize: 5, maxFoes: 6, levelMin: 6, levelStep: 0.8, levelMax: 40, raidBonus: 4,
    hpMult: [0.7, 0.7, 0.5, 0.42], bossHp: 0.95, raidBossHp: 1.3, raidBoss: { levels: 1, atk: 1.08, def: 1.05 },
    gold: { base: 80, perLevel: 8 }, essence: { base: 4, perChapter: 1 }, raidMult: 2, repeatShare: 0.25,
    gearDrops: 1,
    // Each universe's board is themed to its story: the board's name, the NPC who runs it, the words for a
    // chapter, a mission and a raid, an emblem, and colours (header gradient from → to, accent for raids and tags).
    // Universes not listed fall back to `defaultTheme`.
    defaultTheme: { board: 'Mission Board', captain: 'Mission Captain', tagline: 'Missions and raids from across this world.', chapter: 'Chapter', mission: 'Mission', raid: 'Raid', emblem: '⚔️', colors: ['#2a1650', '#4b2a86', '#ff3d7f'] },
    themes: {
      '7ds': { board: 'Boar Hat Bounty Board', captain: 'Boar Hat Barkeep', tagline: 'Wanted posters for the Sins, pinned behind the Boar Hat bar.', chapter: 'Bounty Arc', mission: 'Bounty', raid: 'Holy War', emblem: '🐗', colors: ['#5a1414', '#a3341f', '#e8b230'] },
      'Attack On Titan': { board: 'Survey Corps Expedition Orders', captain: 'Survey Corps Officer', tagline: 'Orders for the next expedition beyond the walls.', chapter: 'Expedition', mission: 'Sortie', raid: 'Titan Assault', emblem: '🪽', colors: ['#2f3b23', '#5c6b3a', '#c9a15a'] },
      'Black Clover': { board: 'Magic Knights Mission Board', captain: 'Magic Knight Squire', tagline: 'Earn stars for your squad in the Clover Kingdom.', chapter: 'Squad Rank', mission: 'Mission', raid: 'Devil Raid', emblem: '🍀', colors: ['#111a14', '#24402c', '#7fd36b'] },
      Bleach: { board: 'Gotei 13 Hell Butterfly Orders', captain: 'Gotei 13 Lieutenant', tagline: 'Orders arrive by Hell Butterfly from Soul Society.', chapter: 'Division Order', mission: 'Assignment', raid: 'Hollow Incursion', emblem: '🦋', colors: ['#121212', '#3b3b46', '#f08a24'] },
      Chainsawman: { board: 'Public Safety Devil Hunt Files', captain: 'Public Safety Handler', tagline: 'Devil extermination contracts for Special Division 4.', chapter: 'Case File', mission: 'Hunt', raid: 'Devil Outbreak', emblem: '🪚', colors: ['#1c1515', '#5a1a1a', '#ff5a36'] },
      'Death Note': { board: 'Task Force Case Files', captain: 'Task Force Liaison', tagline: 'Leads in the Kira investigation, sorted by the task force.', chapter: 'Case', mission: 'Lead', raid: 'Shinigami Encounter', emblem: '📓', colors: ['#0d0d0f', '#2a2a33', '#d22f3c'] },
      'Demon Slayer': { board: 'Demon Slayer Corps Crow Orders', captain: 'Corps Kakushi', tagline: 'Your Kasugai crow calls out where the next demon hides.', chapter: 'Hunt', mission: 'Order', raid: 'Twelve Kizuki Raid', emblem: '🗡️', colors: ['#0f2a24', '#1f5a4a', '#e2574c'] },
      'Dragon Ball Z': { board: 'Capsule Corp Battle Log', captain: 'Capsule Corp Scout', tagline: 'Power levels are rising. Gather the Z Fighters.', chapter: 'Saga', mission: 'Battle', raid: 'Saga Finale', emblem: '🐉', colors: ['#14305e', '#2b5fae', '#ff9a1f'] },
      'Fairy Tail': { board: 'Fairy Tail Request Board', captain: 'Guild Barmaid', tagline: 'Pick a job request off the guild hall board.', chapter: 'Job Rank', mission: 'Request', raid: 'S-Class Quest', emblem: '🧚', colors: ['#1d2a55', '#3a4f9a', '#ff7a3d'] },
      'Full Metal Alchemist': { board: 'State Alchemist Field Orders', captain: 'Central Command Liaison', tagline: 'Orders from Central for the dogs of the military.', chapter: 'Assignment', mission: 'Order', raid: 'Homunculus Raid', emblem: '⚗️', colors: ['#1b2440', '#34477a', '#d8342c'] },
      'Jujutsu Kaisen': { board: 'Jujutsu High Assignment Board', captain: 'Auxiliary Manager', tagline: 'Curse exorcisms graded and assigned by Jujutsu High.', chapter: 'Grade', mission: 'Assignment', raid: 'Special Grade Raid', emblem: '⛩️', colors: ['#16102b', '#3a2370', '#8c5cff'] },
      'League Of Legends': { board: 'Runeterra Contract Board', captain: 'Institute Summoner', tagline: 'Contracts posted across the regions of Runeterra.', chapter: 'Region', mission: 'Contract', raid: 'Baron Raid', emblem: '💠', colors: ['#0b1d2e', '#1d4466', '#c8aa6e'] },
      'My Hero Academia': { board: 'Hero Agency Dispatch Board', captain: 'Agency Sidekick', tagline: 'Villain sightings dispatched to U.A. heroes in training.', chapter: 'Work Study', mission: 'Dispatch', raid: 'League of Villains Raid', emblem: '🦸', colors: ['#0f2f5c', '#1f5bb0', '#e23b3b'] },
      Naruto: { board: 'Hokage Mission Desk', captain: 'Mission Desk Chunin', tagline: 'D to S rank missions handed out in the Hidden Leaf.', chapter: 'Rank', mission: 'Mission', raid: 'Akatsuki Raid', emblem: '🍃', colors: ['#2d3a1c', '#4f6b2a', '#ff8a1f'] },
      'One Piece': { board: 'Wanted Poster Board', captain: 'Bounty Broker', tagline: 'Wanted posters pinned up in every port on the Grand Line.', chapter: 'Arc', mission: 'Bounty', raid: 'Emperor Raid', emblem: '🏴‍☠️', colors: ['#4a2d14', '#8a5a2b', '#e8c25a'] },
      'One Punch Man': { board: 'Hero Association Threat Board', captain: 'Association Clerk', tagline: 'Monster sightings ranked from Wolf to Dragon.', chapter: 'Threat Level', mission: 'Call', raid: 'Dragon-level Threat', emblem: '👊', colors: ['#3a2a0a', '#8a6a14', '#e8342c'] },
      Overlord: { board: 'Adventurers Guild Postings', captain: 'Guild Receptionist', tagline: 'Requests in E-Rantel, sorted by adventurer plate.', chapter: 'Plate Rank', mission: 'Request', raid: 'Floor Guardian Raid', emblem: '💀', colors: ['#1a1026', '#3d2457', '#d4af37'] },
      Persona: { board: 'Velvet Room Requests', captain: 'Velvet Room Attendant', tagline: 'Requests from the room between dream and reality.', chapter: 'Moon', mission: 'Request', raid: 'Full Moon Shadow', emblem: '🗝️', colors: ['#0d1b4a', '#1c3a8f', '#4fc3ff'] },
      Pokemon: { board: 'Pokémon League Challenge Board', captain: 'League Official', tagline: 'Trainer battles across Kanto, Johto, Hoenn and Sinnoh.', chapter: 'Badge', mission: 'Battle', raid: 'Champion Battle', emblem: '🔴', colors: ['#7a1414', '#c8282a', '#ffd23f'] },
      'Solo Leveling': { board: 'Hunter Association Gate Board', captain: 'Association Gate Officer', tagline: 'Gates ranked E to S. Clear them before they break.', chapter: 'Gate Rank', mission: 'Gate', raid: 'Red Gate', emblem: '🌀', colors: ['#070b1f', '#1a2a66', '#5aa8ff'] },
      'Soul Eater': { board: 'DWMA Extracurricular Board', captain: 'DWMA Instructor', tagline: "Collect kishin egg souls for Lord Death's academy.", chapter: 'Class', mission: 'Assignment', raid: 'Kishin Raid', emblem: '🌙', colors: ['#141414', '#2e2e2e', '#f2c230'] },
      Souls: { board: 'Bonfire Pilgrimage', captain: 'Firekeeper', tagline: 'Kindle each bonfire, and link the fire.', chapter: 'Bonfire', mission: 'Trial', raid: 'Lord of Cinder', emblem: '🔥', colors: ['#1a1410', '#3d2a1c', '#ff8a3d'] },
      'That Time I Got Reincarnated as a Slime': { board: 'Tempest Federation Notices', captain: 'Tempest Guard', tagline: 'Requests posted by the Jura Tempest Federation.', chapter: 'Notice', mission: 'Request', raid: 'Demon Lord Raid', emblem: '💧', colors: ['#0b2a3a', '#1c5a78', '#5ad0e8'] },
      'YuYu Hakusho': { board: 'Spirit World Case Files', captain: 'Spirit World Guide', tagline: 'Cases from Koenma for the Spirit Detective.', chapter: 'Case File', mission: 'Case', raid: 'Tournament Bout', emblem: '🔮', colors: ['#0e2a33', '#1d5566', '#3fd1b0'] },
    },
  };

  // Boss mechanics (from tactics.txt in the Discord version).
  const MECHANICS = {
    ENRAGE: { name: 'Enrage', desc: 'Below 60% health, gains a large ATK & DEF boost.' },
    BLOODLUST: { name: 'Bloodlust', desc: 'Below 75% health, heals for 35% of damage dealt.' },
    STAGGER: { name: 'Stagger', desc: 'Critical hits stagger the target, making them lose their next turn.' },
    INTIMIDATION: { name: 'Intimidation', desc: 'At the start of battle, halves your party\'s ATK and DEF for 3 turns.' },
    PETRIFIED_FEAR: { name: 'Petrified Fear', desc: 'Takes 2–3 turns before anyone else can act.' },
    REGENERATION: { name: 'Regeneration', desc: 'The first time it falls, it rises again with 60% health.' },
    OVERWHELMING_POWER: { name: 'Overwhelming Power', desc: 'Upon Resolve, gains 6 Parries.' },
    ABSORB_FIRE: { name: 'Fire Absorption', desc: 'Absorbs Fire damage as healing.' },
    DEATH_BLOW: { name: 'Death Blow', desc: 'Every 6th round it strikes the healthiest foe for 75% of their HP. It warns you a round early — Block to survive.' },
    DAMAGE_CHECK: { name: 'Damage Check', desc: 'Every 4th round it demands 15% of its max HP in damage within 3 of its turns, or it heals and gains 15% ATK & DEF.' },
    ALMIGHTY_WILL: { name: 'Almighty Will', desc: 'The first time it falls, it stands back up with 25% HP, +25% ATK/DEF and a fresh Resolve.' },
  };

  // ---------- Battle effects (pixelfx sprite sheets, see tools/build_fx.py) ----------
  // Which pixel-art effect plays for each element and battle event. Ids are pixelfx effect ids; the sheets and
  // their metadata (frames, fps, pivot, impact frame) are generated into assets/fx/ + js/fx_data.js.
  // Per element: hit (impact on the target), special/ult (override hit for those slots), proj (travels from
  // attacker to target), cast (plays at the attacker, aimed at the target), volley (projectiles per Ultimate),
  // after (a status effect that plays on the target just after the hit).
  const FX = {
    scale: 0.048,                 // world units per effect pixel (a fighter is ~1.75 units tall)
    // Element hits, ultimates and projectiles are PixelForge sheets (tools/pfx_specs.js -> assets/pfx, js/pfx_data.js);
    elements: {
      PHYSICAL: { hit: 'pf/physical-hit', ult: 'pf/physical-ult' },
      FIRE:     { proj: 'pf/fire-proj', hit: 'pf/fire-hit', ult: 'pf/fire-ult' },
      ICE:      { proj: 'pf/ice-proj', hit: 'pf/ice-hit', ult: 'pf/ice-ult' },
      WATER:    { proj: 'pf/water-proj', hit: 'pf/water-hit', ult: 'pf/water-ult' },
      EARTH:    { hit: 'pf/earth-hit', ult: 'pf/earth-ult' },
      ELECTRIC: { hit: 'pf/electric-hit', ult: 'pf/electric-ult' },
      WIND:     { hit: 'pf/wind-hit', ult: 'pf/wind-ult' },
      PSYCHIC:  { proj: 'pf/psychic-proj', hit: 'pf/psychic-hit', ult: 'pf/psychic-ult', after: 'pf/af-confused' },
      DEATH:    { hit: 'pf/death-hit', ult: 'pf/death-ult' },
      LIFE:     { hit: 'pf/life-hit', ult: 'pf/life-ult' },
      LIGHT:    { proj: 'pf/light-proj', hit: 'pf/light-hit', ult: 'pf/light-ult' },
      DARK:     { proj: 'pf/dark-proj', hit: 'pf/dark-hit', ult: 'pf/dark-ult', after: 'pf/af-slowed' },
      POISON:   { hit: 'pf/poison-hit', ult: 'pf/poison-ult' },
      ROT:      { hit: 'pf/rot-hit', ult: 'pf/rot-ult' },
      RANGED:   { proj: 'pf/ranged-proj', hit: 'pf/ranged-hit', ult: 'pf/ranged-ult', volley: 3 },
      GUN:      { cast: 'pf/gun-cast', castUlt: 'pf/gun-cast-ult', proj: 'pf/gun-proj', hit: 'pf/gun-hit', ult: 'pf/gun-ult', volley: 4 },
      NATURE:   { hit: 'pf/nature-hit', ult: 'pf/nature-ult' },
      SLEEP:    { hit: 'pf/sleep-hit', ult: 'pf/sleep-ult' },
      BLEED:    { hit: 'pf/bleed-hit', ult: 'pf/bleed-ult', after: 'pf/af-bleeding' },
      SWORD:    { hit: 'pf/sword-hit', special: 'pf/sword-special', ult: 'pf/sword-ult' },
      GRAVITY:  { hit: 'pf/gravity-hit', ult: 'pf/gravity-ult' },
      TIME:     { hit: 'pf/time-hit', ult: 'pf/time-ult', after: 'pf/af-slowed' },
      ENERGY:   { proj: 'pf/energy-proj', hit: 'pf/energy-hit', ult: 'pf/energy-ult' },
      RECKLESS: { hit: 'pf/reckless-hit', ult: 'pf/reckless-ult' },
      DRACONIC: { cast: 'pf/draconic-cast', hit: 'pf/draconic-hit', ult: 'pf/draconic-ult' },
    },
    events: {
      crit: 'pf/ev-crit', block: 'pf/ev-block', barrier: 'pf/ev-barrier', shield: 'pf/ev-shield',
      parry: 'pf/ev-parry', heal: 'pf/ev-heal', buff: 'pf/ev-buff', debuff: 'pf/ev-debuff', focus: 'pf/ev-focus',
      resolve: 'pf/ev-resolve', blitz: 'pf/ev-blitz', summon: 'pf/ev-summon', ko: 'pf/ev-ko',
    },
    // Each enhancer's own effect, played on whoever it targets.
    enhancers: {
      ATK: 'pf/enh-atk', DEF: 'pf/enh-def', STAM: 'pf/enh-stam', HLT: 'pf/enh-hlt', LIFE: 'pf/enh-life',
      DRAIN: 'pf/enh-drain', FLOG: 'pf/enh-flog', WITHER: 'pf/enh-wither', RAGE: 'pf/enh-rage', BRACE: 'pf/enh-brace',
      BZRK: 'pf/enh-bzrk', CRYSTAL: 'pf/enh-crystal', GROWTH: 'pf/enh-growth', STANCE: 'pf/enh-stance', CONFUSE: 'pf/enh-confuse',
      FEAR: 'pf/enh-fear', WAVE: 'pf/enh-wave', BLAST: 'pf/enh-blast', CREATION: 'pf/enh-creation', DESTRUCTION: 'pf/enh-destruction',
      SOULCHAIN: 'pf/enh-soulchain', GAMBLE: 'pf/enh-gamble',
    },
    // A class's own look for one of its class enhancers, played instead of the enhancer's shared effect above.
    classEnhancers: {
      MAGE: { STAM: 'pf/mana-restore' },   // Mana Surge
    },
    // Each Lv 3 subclass's signature attack (PixelForge pf/sub-*), layered on its Special and Ultimate hits.
    subclasses: {
      'Brawler': 'pf/sub-brawler', 'Vanguard': 'pf/sub-vanguard', 'Duelist': 'pf/sub-duelist',
      'Pyromancer': 'pf/sub-pyromancer', 'Tidecaller': 'pf/sub-tidecaller', 'Geomancer': 'pf/sub-geomancer',
      'Marksman': 'pf/sub-marksman', 'Gunslinger': 'pf/sub-gunslinger', 'Trapper': 'pf/sub-trapper',
      'Juggernaut': 'pf/sub-juggernaut', 'Warden': 'pf/sub-warden', 'Bulwark': 'pf/sub-bulwark',
      'Restorer': 'pf/sub-restorer', 'Soulmender': 'pf/sub-soulmender', 'Dreamkeeper': 'pf/sub-dreamkeeper',
      'Shadowblade': 'pf/sub-shadowblade', 'Venomist': 'pf/sub-venomist', 'Hitman': 'pf/sub-hitman',
      'Sword Saint': 'pf/sub-swordsaint', 'Ravager': 'pf/sub-ravager', 'Blood Knight': 'pf/sub-bloodknight',
      'Behemoth': 'pf/sub-behemoth', 'Nightmare': 'pf/sub-nightmare', 'Ravener': 'pf/sub-ravener',
      'Mindbinder': 'pf/sub-mindbinder', 'Arcanist': 'pf/sub-arcanist', 'Chronomancer': 'pf/sub-chronomancer',
      'Strategist': 'pf/sub-strategist', 'Saboteur': 'pf/sub-saboteur', 'Controller': 'pf/sub-controller',
    },
    // Each universe trait's effect (PixelForge), played at the fighter when the trait is announced and on Resolve.
    traits: {
      'My Hero Academia': 'pf/trait-my-hero-academia',
      'League Of Legends': 'pf/trait-league-of-legends',
      'Pokemon': 'pf/trait-pokemon',
      'Digimon': 'pf/trait-digimon',
      'Naruto': 'pf/trait-naruto',
      'Chainsawman': 'pf/trait-chainsawman',
      'Bleach': 'pf/trait-bleach',
      'Attack On Titan': 'pf/trait-attack-on-titan',
      'Black Clover': 'pf/trait-black-clover',
      'Fate': 'pf/trait-fate',
      'Demon Slayer': 'pf/trait-demon-slayer',
      'God Of War': 'pf/trait-god-of-war',
      '7ds': 'pf/trait-7ds',
      'One Punch Man': 'pf/trait-one-punch-man',
      'Solo Leveling': 'pf/trait-solo-leveling',
      'Souls': 'pf/trait-souls',
      'Death Note': 'pf/trait-death-note',
      'Dragon Ball Z': 'pf/trait-dragon-ball-z',
      'Persona': 'pf/trait-persona',
      'YuYu Hakusho': 'pf/trait-yuyu-hakusho',
      'One Piece': 'pf/trait-one-piece',
      'Soul Eater': 'pf/trait-soul-eater',
      'Fairy Tail': 'pf/trait-fairy-tail',
      'Overlord': 'pf/trait-overlord',
      'Jujutsu Kaisen': 'pf/trait-jujutsu-kaisen',
      'That Time I Got Reincarnated as a Slime': 'pf/trait-that-time-i-got-reincarnated-as-a-slime',
      'Full Metal Alchemist': 'pf/trait-full-metal-alchemist',
      'Crown Rift Awakening': 'pf/trait-crown-rift-awakening',
      // the ten playtest traits borrow the nearest effect until they have their own
      'Crescendo': 'pf/trait-fairy-tail', 'Counterguard': 'pf/trait-god-of-war', 'Bonded': 'pf/trait-persona',
      'Reservoir': 'pf/trait-my-hero-academia', 'Phases': 'pf/trait-souls', 'Rival': 'pf/trait-overlord',
      'Zero Point': 'pf/trait-naruto', 'Last Stand': 'pf/trait-dragon-ball-z', 'Final Hour': 'pf/trait-death-note',
      'Link Chain': 'pf/trait-solo-leveling',
    },
    // Looping overlays while a fighter has the condition (see syncStatus in js/battle3d.js for each condition).
    status: { burn: 'pf/st-burn', poison: 'pf/st-poison', rot: 'pf/status-rot', frozen: 'pf/st-frozen', stunned: 'pf/st-stunned', rest: 'pf/st-rest',
      pinned: 'pf/st-pinned', feared: 'pf/st-feared', enraged: 'pf/st-enraged', blitzed: 'pf/st-blitzed' },
    // effects whose pivot is the ground (placed at the target's feet); the rest are centred on the chest
    ground: ['holy/smite', 'holy/holy-pillar', 'holy/heal', 'holy/blessing', 'moves/ground-pound', 'fire/flame-pillar', 'fire/meteor',
      'lightning/lightning-strike', 'lightning/charge-up', 'ice/frost-nova', 'ice/ice-shatter', 'water/wave-crash', 'water/splash', 'nature/earth-spike',
      'nature/quake', 'nature/tornado', 'nature/poison-cloud', 'nature/toxic-puddle', 'nature/thorns', 'spawn/summon-rise', 'spawn/soul-rise',
      'shadow/shadow-tendrils', 'shadow/necro-skulls', 'explosions/small-explosion', 'explosions/plasma-explosion', 'shadow/dark-explosion'],
  };

  for (const [element, effects] of Object.entries(FX.elements))
    if (!effects.cast) effects.cast = `pf/${element.toLowerCase()}-cast`;
  for (const element of ['ELECTRIC', 'WIND', 'LIFE', 'POISON', 'ROT', 'SLEEP', 'TIME'])
    FX.elements[element].proj = `pf/${element.toLowerCase()}-proj`;

  // 3D explore view quality presets (presentation tuning). renderHeight: internal render height in pixels before
  // the nearest-neighbour upscale; dof: tilt-shift blur strength (0 = off, 1 = full HD-2D look).
  // Godot: Viewport scaling_3d_scale + the DOF strength on the WorldEnvironment/CameraAttributes.
  // Hub layout tuning (CSS px). trainRoomMin: the Party detail view shows the 3D training room only when at least this
  // much space is left under the character card (read by game.js mountTrainingRoom).
  const UI_LAYOUT = { trainRoomMin: 88 };
  // Universe trial battle formats (Tales, Dungeons and the universe Boss Fight), chosen before each fight.
  // foe: multipliers on the enemy's max HP, ATK and DEF after it is built (engine applyFormat), per fight kind
  // (tower = Tale/Dungeon floor, boss = universe Boss Fight). fighters: how many party members go in.
  // Tuned with a tower sim (gearless fighters): both formats sit a little harder than the old 3-vs-normal-foe fight.
  const BATTLE_FORMATS = {
    duel: { name: '1v1 Duel', icon: '🗡️', fighters: 1, blurb: 'One fighter of your choice vs the foe. The foe fights at duel strength.',
      foe: { tower: { hp: 0.4, atk: 0.75, def: 0.85 }, boss: { hp: 0.3, atk: 0.6, def: 0.8 } } },
    team: { name: '3v1 Empowered', icon: '👥', fighters: 3, blurb: 'Your whole active team vs an empowered foe.',
      foe: { tower: { hp: 1.4, atk: 1.12, def: 1.1 }, boss: { hp: 1.4, atk: 1.12, def: 1.1 } } },
  };
  const GRAPHICS = {
    order: ['sharp', 'balanced', 'retro'],
    presets: {
      sharp: { label: 'Sharp', blurb: 'Full detail, light focus blur', renderHeight: 720, battleHeight: 720, dof: 0.35, weather: 1 },
      balanced: { label: 'Balanced', blurb: 'Softer pixels, easier on battery', renderHeight: 480, battleHeight: 540, dof: 0.7, weather: 0.7 },
      retro: { label: 'Retro', blurb: 'Chunky pixels, strong tilt-shift', renderHeight: 330, battleHeight: 400, dof: 1, weather: 0.45 },
    },
    portraitFocus: 0.24, // half-height of the in-focus band on tall screens (screen fraction)
    landscapeFocus: 0.16,
  };

  // What drifts through the air of the 3D world, by the look of the land (js/world3d_air.js). `count`: drops in the 18 x 9 x 18
  // tiles round the party, times the Graphics preset's `weather`. `wind`: tiles a second (east, up, south). `sway` and `size` in
  // tiles; `streak` instead of `size` draws each drop as a line that many seconds of its fall long.
  // Godot: one GPUParticles3D process material each.
  const WORLD_WEATHER = {
    outskirts: { count: 70, colors: ['#9fdc6a', '#ffd1e8'], wind: [0.5, -0.45, 0.1], sway: 0.35, size: 0.1, alpha: 0.9 }, // leaves and petals
    ember: { count: 110, colors: ['#ffb347', '#ff6a2a'], wind: [0.25, 0.7, 0], sway: 0.25, size: 0.07, alpha: 0.95, twinkle: true },
    frost: { count: 560, colors: ['#ffffff', '#e4f2ff'], wind: [0.35, -1.1, 0.1], sway: 0.3, size: 0.065, alpha: 0.95 },
    storm: { count: 420, colors: ['#aac8ff', '#d5e4ff'], wind: [-1.6, -13, 0.4], streak: 0.045, alpha: 0.5 },
    abyss: { count: 80, colors: ['#c77dff', '#9a5cff'], wind: [0.12, 0.16, 0], sway: 0.3, size: 0.08, alpha: 0.9, twinkle: true },
    rift: { count: 110, colors: ['#ffe9a8', '#9fd0ff'], wind: [0, 0.12, 0], sway: 0.2, size: 0.08, alpha: 0.95, twinkle: true },
    // the five worlds (js/five_worlds.js), by the look of the ground underfoot
    jungle: { count: 90, colors: ['#e8ff8a', '#ffe9a0', '#a8e86a'], wind: [0.18, 0.08, 0.05], sway: 0.45, size: 0.075, alpha: 0.95, twinkle: true }, // fireflies and pollen
    shade: { count: 120, colors: ['#8affd6', '#c8ffb0'], wind: [0.06, 0.1, 0], sway: 0.4, size: 0.07, alpha: 0.95, twinkle: true }, // spores under the big trees
    hex: { count: 100, colors: ['#c9a8ff', '#ffd27a'], wind: [0.1, 0.18, 0], sway: 0.3, size: 0.07, alpha: 0.9, twinkle: true }, // loose letters of light
    wild: { count: 110, colors: ['#ff9a5a', '#c9a8ff'], wind: [0.4, 0.3, 0.1], sway: 0.4, size: 0.07, alpha: 0.9, twinkle: true },
    city: { count: 300, colors: ['#9fd8ff', '#d8c8ff'], wind: [-1.1, -12, 0.3], streak: 0.04, alpha: 0.38 }, // thin neon rain
    cinder: { count: 170, colors: ['#ffb347', '#ff6a2a', '#8a7a78'], wind: [0.35, 0.55, 0], sway: 0.35, size: 0.07, alpha: 0.95, twinkle: true }, // embers going up, ash with them
    bonefield: { count: 120, colors: ['#d8d0c4', '#8a7a78'], wind: [0.5, -0.3, 0.1], sway: 0.35, size: 0.06, alpha: 0.7 }, // ash coming down
    glitch: { count: 110, colors: ['#5ff0ff', '#ff5fb8', '#b8ff6a'], wind: [0, 0.5, 0], sway: 0.05, size: 0.06, alpha: 0.95, twinkle: true },
    drift: { count: 110, colors: ['#ffe9a8', '#9fd0ff'], wind: [0, 0.12, 0], sway: 0.2, size: 0.08, alpha: 0.95, twinkle: true },
    glass: { count: 90, colors: ['#ffffff', '#bfe6ff'], wind: [0.7, -0.1, 0.2], sway: 0.2, size: 0.05, alpha: 0.8, twinkle: true }, // blown glass dust
    cave: { count: 60, colors: ['#ffdcaa'], wind: [0.1, -0.1, 0], sway: 0.25, size: 0.05, alpha: 0.5 },
    crypt: { count: 70, colors: ['#c77dff'], wind: [0.1, 0.14, 0], sway: 0.25, size: 0.06, alpha: 0.8, twinkle: true },
  };

  // Music. Each slot plays its files in turn (looping the list); a slot with no files falls back to
  // the built-in synth track named in `synth`. Add a song: put the .mp3 in assets/music/ and list it here.
  // Godot: AudioStreamPlayer per slot, files imported as AudioStreamMP3 with the same paths.
  const MUSIC = {
    slots: {
      title:    { synth: 'home',   files: ['assets/music/zero_gravity.mp3'] },  // landing page: same song as pause
      create:   { synth: 'title',  files: ['assets/music/character_builder.mp3'] },
      forest:   { synth: 'field',  files: ['assets/music/determined_groove.mp3', 'assets/music/legend_of_the_shining.mp3'] },
      desert:   { synth: 'field',  files: ['assets/music/perfect_focus.mp3', 'assets/music/warped_alehouse_reverie.mp3'] },
      ice:      { synth: 'field',  files: ['assets/music/never_back_down.mp3'] },
      city:     { synth: 'field',  files: ['assets/music/neon_lights.mp3', 'assets/music/break_the_limit.mp3'] },
      grave:    { synth: 'abyss',  files: ['assets/music/the_last_stand.mp3'] },
      rift:     { synth: 'abyss',  files: ['assets/music/iron_resolve.mp3', 'assets/music/critical_rhythm.mp3', 'assets/music/victorys_crooked_toast.mp3'] },  // battle songs for now
      cave:     { synth: 'cave',   files: ['assets/music/shadows_in_the_vents.mp3'] },
      crypt:    { synth: 'cave',   files: ['assets/music/unfamiliar_mechanism.mp3'] },
      volcanic: { synth: 'cave',   files: ['assets/music/lava_river_loop.mp3'] },
      battle:   { synth: 'battle', files: ['assets/music/iron_resolve.mp3', 'assets/music/critical_rhythm.mp3', 'assets/music/victorys_crooked_toast.mp3'] },
      pause:    { synth: 'home',   files: ['assets/music/zero_gravity.mp3'] },  // world menus: ⚙ options, panels, pop-ups
      town:     { synth: 'town',   files: ['assets/music/warped_alehouse_reverie.mp3', 'assets/music/victorys_crooked_toast.mp3'] },
      home:     { synth: 'home',   files: ['assets/music/zero_gravity.mp3'] },
      boss:     { synth: 'boss',   files: ['assets/music/break_the_limit.mp3', 'assets/music/never_back_down.mp3'] },
      abyss:    { synth: 'abyss',  files: ['assets/music/the_last_stand.mp3', 'assets/music/iron_resolve.mp3'] },
      abyssDescent: { synth: 'cave', files: ['assets/music/shadows_in_the_vents.mp3'] },
    },
    // Map/area biome -> music slot.
    biome: { outskirts: 'forest', ember: 'desert', frost: 'ice', storm: 'city', abyss: 'grave', rift: 'rift', cave: 'cave', crypt: 'crypt', volcanic: 'volcanic' },
    // Boombox catalog: every song in the game, in play order. `code` is the track number shown on the boombox.
    // Songs are collected the first time they play in the game (`starter` ones are owned from the start); `where`
    // is the hint shown on a locked song. The collection unlocks the record skins (find: 'songs').
    // The boombox is free on the fighter-select screen; in the world it needs the Music Player tool.
    songs: [
      { code: 'A1', title: 'I Rise Again', file: 'assets/music/i_rise_again.mp3', where: 'Title', starter: true },
      { code: 'A2', title: 'Character Builder', file: 'assets/music/character_builder.mp3', where: 'Fighter select', starter: true },
      { code: 'A3', title: 'Determined Groove', file: 'assets/music/determined_groove.mp3', where: 'Forest' },
      { code: 'A4', title: 'Legend of the Shining', file: 'assets/music/legend_of_the_shining.mp3', where: 'Forest' },
      { code: 'A5', title: 'Perfect Focus', file: 'assets/music/perfect_focus.mp3', where: 'Desert' },
      { code: 'A6', title: 'Warped Alehouse Reverie', file: 'assets/music/warped_alehouse_reverie.mp3', where: 'Town' },
      { code: 'B1', title: 'Never Back Down', file: 'assets/music/never_back_down.mp3', where: 'Ice fields' },
      { code: 'B2', title: 'Neon Lights', file: 'assets/music/neon_lights.mp3', where: 'City' },
      { code: 'B3', title: 'Break the Limit', file: 'assets/music/break_the_limit.mp3', where: 'Boss' },
      { code: 'B4', title: 'The Last Stand', file: 'assets/music/the_last_stand.mp3', where: 'Graveyard' },
      { code: 'B5', title: 'Iron Resolve', file: 'assets/music/iron_resolve.mp3', where: 'Battle' },
      { code: 'B6', title: 'Critical Rhythm', file: 'assets/music/critical_rhythm.mp3', where: 'Battle' },
      { code: 'C1', title: "Victory's Crooked Toast", file: 'assets/music/victorys_crooked_toast.mp3', where: 'Battle' },
      { code: 'C2', title: 'Shadows in the Vents', file: 'assets/music/shadows_in_the_vents.mp3', where: 'Cave' },
      { code: 'C3', title: 'Unfamiliar Mechanism', file: 'assets/music/unfamiliar_mechanism.mp3', where: 'Crypt' },
      { code: 'C4', title: 'Lava River Loop', file: 'assets/music/lava_river_loop.mp3', where: 'Volcano' },
      { code: 'C5', title: 'Zero Gravity', file: 'assets/music/zero_gravity.mp3', where: 'Home & menus', starter: true },
    ],
    // The Music Player tool: bought from General Stores (🏪), kept in the Bag, opens the boombox anywhere.
    player: { id: 'music', name: 'Music Player', emoji: '📻', price: 250, desc: 'A portable boombox with two disc decks. Load any song on either side from your Bag or the ⚙ Options menu.',
      decks: { A: 'assets/music/character_builder.mp3', B: 'assets/music/i_rise_again.mp3' } },  // songs on a fresh boombox
    // Where each skin comes from, as shown on a locked skin in the boombox.
    skinSources: { general: '🏪 General Store', black: '🕴️ Black Market', wizard: '🧙 Wizard',
      outfitter: '🏯 Outfitter', songs: 'Collect {n} songs', skins: 'Own {n} skins', abyss: 'Find: Abyss Tower floor 10', hunt: 'Find: hunting', tree: 'Find: searching trees',
      chest: 'Find: treasure chests', fish: 'Find: fishing (sunken chest)', crystal: 'Find: mining crystals', brick: 'Find: cracked brick wall', rift: 'Find: Crown Rift boss' },
    // Boombox skins. Owned skins live in the cross-save profile, so they carry over between adventures.
    //   shop:  { at: 'general' | 'black' | 'wizard', gold | gems }  -> bought from that merchant
    //   shop:  { at: 'general' | 'outfitter' | 'black' | 'wizard', gold | gems }
    //   find:  'chest' | 'fish' | 'crystal' | 'brick' | 'rift' | 'abyss' | 'hunt' | 'tree', chance (1 = always)
    //          'songs', collect: share of the song catalog to own (1 = every song)
    //          'skins', own: how many other skins to own ('all' = every other skin)
    // Colours: body gradient (top/mid/bot), trim glow, handle, LCD background + ink, disc rainbow, speaker grille.
    // pattern (optional): 'rainbow' | 'camo' | 'chrome' | 'wood' | 'metal' | 'diamond' paints the body with that surface.
    // Godot: each skin is a Theme/StyleBox resource built from the same colours.
    skins: [
      { id: 'midnight', name: 'Midnight', desc: 'The stock boombox. Neon pink trim on midnight steel.', starter: true,
        top: '#4a5072', mid: '#2a2e48', bot: '#1c1f33', trim: '#ff4fa7', handle: '#c9ccd8', lcd: '#0e1a14', ink: '#4bffb0', grille: '#2a2e48',
        disc: ['#e8ecff', '#ff9ed0', '#ffe58a', '#9dffd8', '#9ee8ff', '#c9b0ff'] },
      { id: 'sunset', name: 'Sunset Arcade', desc: 'Orange-to-violet fade, like a beach-town arcade at dusk.', shop: { at: 'general', gold: 300 },
        top: '#ff9a5a', mid: '#c2457a', bot: '#4a1f5e', trim: '#ffcf4a', handle: '#ffe2b8', lcd: '#1d0b1f', ink: '#ffb35a', grille: '#5a2346',
        disc: ['#fff1c9', '#ffb35a', '#ff6f91', '#c77dff', '#ffd6a5', '#ff9e7a'] },
      { id: 'mint', name: 'Mint Cassette', desc: 'Pastel mint plastic with a cream handle. Very 1986.', shop: { at: 'general', gold: 300 },
        top: '#b8f2dc', mid: '#6fcfae', bot: '#2f7d6b', trim: '#fff6d6', handle: '#fff6d6', lcd: '#0d2420', ink: '#9dffe0', grille: '#3f8f7c',
        disc: ['#ffffff', '#c6fff0', '#fff3b0', '#ffd1e8', '#bde0ff', '#d7c6ff'] },
      { id: 'chrome', name: 'Gold Chrome', desc: 'Polished gold plating. The Black Market swears it is real.', shop: { at: 'black', gems: 150 },
        top: '#fff1b0', mid: '#d4a52c', bot: '#6e4b0c', trim: '#ffe066', handle: '#fff6d0', lcd: '#1a1204', ink: '#ffd24a', grille: '#7a5612',
        disc: ['#fff8dc', '#ffe066', '#ffc94a', '#fff1b0', '#e6b84a', '#fffbe8'] },
      { id: 'arcane', name: 'Arcane Tome', desc: 'Bound in starry violet leather. Hums with old magic.', shop: { at: 'wizard', gems: 120 },
        top: '#6b4bd6', mid: '#3a2585', bot: '#160d3a', trim: '#b99cff', handle: '#d9cbff', lcd: '#0b0620', ink: '#c9b0ff', grille: '#2a1a66',
        disc: ['#efe6ff', '#b99cff', '#7fd8ff', '#ffb3f0', '#9a7bff', '#ffffff'] },
      { id: 'brass', name: 'Pirate Brass', desc: 'Salt-crusted brass and walnut. Found in treasure chests.', find: 'chest', chance: 0.15,
        top: '#9b6b3a', mid: '#6a4423', bot: '#3a2312', trim: '#e0a94a', handle: '#e0a94a', lcd: '#1b1206', ink: '#f2c46a', grille: '#4a2f18',
        disc: ['#ffe9b8', '#e0a94a', '#c98a4a', '#fff1d0', '#b9783a', '#f2c46a'] },
      { id: 'pearl', name: 'Sunken Pearl', desc: 'Pearly shell and sea-glass. Reeled up from a sunken chest.', find: 'fish', chance: 0.35,
        top: '#e6f6ff', mid: '#8fd3e8', bot: '#2b6f8a', trim: '#7ff0ff', handle: '#ffffff', lcd: '#04202a', ink: '#8ff6ff', grille: '#3a86a0',
        disc: ['#ffffff', '#d6f6ff', '#ffd6f0', '#e6ffe0', '#c9e6ff', '#fff6d6'] },
      { id: 'geode', name: 'Crystal Geode', desc: 'Cut from the heart of a crystal. Mined, not made.', find: 'crystal', chance: 0.08,
        top: '#d9f6ff', mid: '#6fb8ff', bot: '#24307a', trim: '#9ff0ff', handle: '#e6fbff', lcd: '#050d24', ink: '#9fe8ff', grille: '#2f4a9a',
        disc: ['#ffffff', '#9ff0ff', '#c6b0ff', '#6fb8ff', '#e6fbff', '#b0ffe6'] },
      { id: 'graffiti', name: 'Street Graffiti', desc: 'Spray-painted tags on black. Waits behind a cracked brick wall.', find: 'brick', chance: 1,
        top: '#2b2b2b', mid: '#1a1a1a', bot: '#0b0b0b', trim: '#39ff14', handle: '#ff3df0', lcd: '#050505', ink: '#39ff14', grille: '#262626',
        disc: ['#39ff14', '#ff3df0', '#ffe600', '#00e5ff', '#ff6a00', '#ffffff'] },
      { id: 'prism', name: 'Rift Prism', desc: 'Refracts light from other universes. Claimed from a Crown Rift boss.', find: 'rift', chance: 1,
        top: '#ffffff', mid: '#b8a6ff', bot: '#3b1f6e', trim: '#ff7af5', handle: '#ffffff', lcd: '#12061f', ink: '#ff9ef9', grille: '#4b2a80',
        disc: ['#ff7af5', '#7af5ff', '#fff27a', '#7aff9e', '#a87aff', '#ffffff'] },
      { id: 'rainbow', name: 'Rainbow Riot', desc: 'Every colour at once, always moving. Earned on floor 10 of the Abyss Tower.', find: 'abyss', chance: 1, pattern: 'rainbow',
        top: '#ff4f6d', mid: '#7a4fff', bot: '#2a1a5e', trim: '#ffffff', handle: '#ffffff', lcd: '#0d0820', ink: '#ff9ef0', grille: '#3a2a70',
        disc: ['#ff4f4f', '#ffb84f', '#fff14f', '#4fff7a', '#4fd2ff', '#b44fff'] },
      { id: 'camo', name: 'Jungle Camo', desc: 'Olive, moss and bark blotches. Turned up while hunting in the wild.', find: 'hunt', chance: 0.12, pattern: 'camo',
        top: '#7c8a4a', mid: '#4f5c2e', bot: '#2c3319', trim: '#c8d48a', handle: '#a9b07a', lcd: '#0e130a', ink: '#c8f06a', grille: '#3a4422',
        disc: ['#e6edc8', '#c8d48a', '#a3b06a', '#e8dcb0', '#bfc98f', '#f2f5e0'] },
      { id: 'silver', name: 'Silver Chrome', desc: 'Mirror-polished, brushed steel. The Outfitter\'s pride.', shop: { at: 'outfitter', gold: 400 }, pattern: 'chrome',
        top: '#ffffff', mid: '#a7aeb9', bot: '#4d535d', trim: '#e8f4ff', handle: '#f4f6fa', lcd: '#081018', ink: '#8fe3ff', grille: '#5b626d',
        disc: ['#ffffff', '#dfe6ef', '#b9c4d2', '#f2f6fb', '#c9d2de', '#e8eef6'] },
      { id: 'wood', name: 'Woodgrain', desc: 'Warm walnut veneer, like a 70s hi-fi. Tucked inside a hollow tree.', find: 'tree', chance: 0.06, pattern: 'wood',
        top: '#b07a45', mid: '#8a5a30', bot: '#5a361a', trim: '#f2c48a', handle: '#e8d2b0', lcd: '#140c05', ink: '#ffb35a', grille: '#4a2c14',
        disc: ['#fff1dc', '#f2c48a', '#d99a5a', '#ffe0b0', '#c98a50', '#fff8ec'] },
      // Record awards: Bronze and Silver for collecting songs; Gold and Diamond for collecting boombox skins.
      { id: 'bronze', name: 'Bronze Record', desc: 'Awarded for a growing song collection.', find: 'songs', collect: 0.35, pattern: 'metal',
        top: '#f0b27a', mid: '#a8643a', bot: '#4e2a14', trim: '#ffcf9a', handle: '#f0c29a', lcd: '#140a04', ink: '#ffb37a', grille: '#5a3218',
        disc: ['#ffe2c4', '#e0a070', '#b8703f', '#ffd0a6', '#c98552', '#fff0e0'] },
      { id: 'silverrec', name: 'Silver Record', desc: 'Awarded for collecting over half the songs.', find: 'songs', collect: 0.55, pattern: 'metal',
        top: '#ffffff', mid: '#9aa3b0', bot: '#3f4650', trim: '#ffffff', handle: '#e8edf3', lcd: '#070c12', ink: '#cfe6ff', grille: '#4f5762',
        disc: ['#ffffff', '#e3e8ef', '#b8c1cc', '#f5f8fb', '#c9d1db', '#eef2f7'] },
      { id: 'goldrec', name: 'Gold Record', desc: 'Awarded to a serious collector: own 10 other boombox skins.', find: 'skins', own: 10, pattern: 'metal',
        top: '#fff3b8', mid: '#d6a21e', bot: '#6a4706', trim: '#fff0a0', handle: '#ffe680', lcd: '#140e02', ink: '#ffdd55', grille: '#7a5408',
        disc: ['#fffbe6', '#ffe680', '#f2c02e', '#fff3b8', '#d9a21e', '#fff8d6'] },
      { id: 'diamond', name: 'Diamond Record', desc: 'Every other boombox skin, collected. The rarest boombox there is.', find: 'skins', own: 'all', pattern: 'diamond',
        top: '#ffffff', mid: '#bfe9ff', bot: '#4a7fb0', trim: '#e6fbff', handle: '#ffffff', lcd: '#04101c', ink: '#bff4ff', grille: '#3e6a96',
        disc: ['#ffffff', '#d9f6ff', '#ffe6fb', '#e6fff6', '#d6e2ff', '#fffbe6'] },
    ],
  };

  // Battlefield look of a summon once it has been called (presentation data; the battle renderers read it).
  // 1. The summon's own sprite: its name (minus a trailing qualifier) under one of the atlas prefixes.
  // 2. Otherwise a stand-in monster by keyword in its name, then by its element / protection type.
  const SUMMON_LOOKS = {
    prefixes: ['cd_', 'pk_', 'sg_', 'en_'],
    strip: ' (Bud|Shadow|Pack|Disciples|Summon|Forme|\\+\\d+)$',
    keywords: [
      ['Dragon|Drake|Wyrm|Wyvern|Bobo', 'en_Wyrmling'], // Bobo the summon (js/bastion.js): a small dragon, until he has a sheet of his own
      ['Tails|Hound|Dog|Akamaru|Fox|Cat|Carla|Boota', 'en_Cinder Hound'],
      ['^Zephyr$', 'w_wolf'], // Aero's companion: an ordinary grey-brown wolf
      ['Wolf', 'en_Frost Wolf'],
      ['Titan|Giant|Gorilla|Brute|Ape', 'en_Yeti Brute'],
      ['Golem', 'en_Magma Golem'],
      ['Angel|Seraph|Grail|Holy|Elemental of Light', 'en_Seraph Sentinel'],
      ['Skeleton|Bone|Undead|Knight', 'en_Grave Knight'],
      ['Ghost|Shade|Spirit|Wraith|Death|Soul|Devil|Demon', 'en_Shade Stalker'],
      ['Witch|Queen|Mage|Sorcer', 'en_Glacier Witch'],
      ['Mech|Robot|Cannon|Machine', 'en_Riot Mech'],
      ['Bird|Harpy|Hawk|Crow|Raven|Phoenix|Eagle', 'en_Harpy'],
      ['Snake|Serpent|Viper|Aoda|Manda', 'en_Sand Viper'],
      ['Boar|Pig', 'en_Thornback Boar'],
      ['Toad|Frog|Slime|Sprite|Fairy|Insect', 'en_Moss Sprite'],
    ],
    byType: {
      FIRE: 'en_Cinder Hound', ICE: 'en_Frost Wolf', WATER: 'en_Glacier Witch', WIND: 'en_Harpy', ELECTRIC: 'en_Volt Runner',
      EARTH: 'en_Thornback Boar', GRAVITY: 'en_Star Eater', ENERGY: 'en_Star Eater', PHYSICAL: 'en_Yeti Brute', RECKLESS: 'en_Yeti Brute',
      DEATH: 'en_Grave Knight', ROT: 'en_Grave Knight', WITHER: 'en_Grave Knight', SWORD: 'en_Grave Knight', DARK: 'en_Shade Stalker', BLEED: 'en_Shade Stalker',
      LIFE: 'en_Moss Sprite', NATURE: 'en_Moss Sprite', POISON: 'en_Plague Doctor', PSYCHIC: 'en_Psi Agent', TIME: 'en_Chrono Wraith',
      LIGHT: 'en_Seraph Sentinel', BARRIER: 'en_Seraph Sentinel', SHIELD: 'en_Seraph Sentinel', PARRY: 'en_Seraph Sentinel',
      GUN: 'en_Syndicate Gunner', RANGED: 'en_Bandit Archer', BLAST: 'en_Riot Mech', DESTRUCTION: 'en_Magma Golem',
    },
    fallback: 'en_Moss Sprite',
    // size beside its summoner, as a share of the summoner's size
    scale: 0.62,
  };

  // ------------------------------------------------------------------ front end (title, start cards, settings, universes)
  // Words, order, art keys and colours of the menus before the world. js/game.js draws them; css/style.css styles them.
  // Godot: these become Resources read by the menu scenes.
  const TITLE_SCREEN = {
    // The tag in the corner while the still picture stands in for the moving town. It names the town of the save.
    still: { waiting: 'Opening the gates…', resting: 'All quiet tonight' },
    // First-load loading gate: holds the menu band briefly while the live town preview builds its first frames.
    gate: { label: 'Opening the gates…', minMs: 260, maxMs: 1200 },
    chips: ['🌌 {universes} universes', '🥊 {fighters} fighters', '🗺️ {regions} regions'], // counted from the game's own data
    chipsRecruits: ['🌌 {universes} worlds', '🥊 {fighters} heroes', '🗺️ {regions} regions'], // the same line while Select A Premade offers the recruits (PREMADES.source)
    menu: [
      { id: 'adventure', icon: '✦', label: 'Adventure', small: 'Create a fighter' },
      { id: 'abyss', icon: '🕳️', label: 'Abyss', small: 'Start a random run' },
      { id: 'rules', icon: '📖', label: 'How to Play', small: 'The basics' },
      { id: 'settings', icon: '⚙️', label: 'Settings', small: 'Set it your way' },
      { id: 'theatre', icon: '🎬', label: 'Theatre', small: 'Opening films' },
      { id: 'sound', icon: '🔊', label: 'Sound' }, // its small line is the current sound mode
    ],
  };
  // The buttons over the world (js/explore.js). `verbs` is what the A button says it will do, by the `act` of the thing in
  // front of the player or by the kind of thing; an act that isn't listed says `use`. Six letters at most, so it fits.
  // Godot: a Resource read by the HUD scene.
  const WORLD_HUD = {
    doors: { shop: 'Shop · Supplies', 'General Store': 'Shop · Seeds, herbs, tents', Outfitter: 'Shop · Tools', Clinic: 'Healing', owhouse: 'Somebody’s home', ruin: 'Ruins', tower: 'Open to visitors' }, // the line under a road building's name, by name or type
    verbs: {
      use: 'Use', next: 'Next', talk: 'Talk', shop: 'Shop', look: 'Look', climb: 'Climb', fish: 'Fish', fight: 'Fight',
      chest: 'Open', ore: 'Mine', gold_ore: 'Mine', crystal: 'Mine', diamond: 'Mine', boulder: 'Break', brick: 'Break', dig: 'Dig', hunt: 'Hunt',
      key: 'Take', area_item: 'Take', tree: 'Search', fruit: 'Search', cactus: 'Search', region_service_survey: 'Search',
      examine: 'Look', village: 'Enter', area_secret: 'Look', area_bar: 'Look', sea_chart: 'Look', field_rest: 'Rest', savePoint: 'Rest',
      region_service_door: 'Enter', enter: 'Enter', secret_prize: 'Take', waystone: 'Travel', universePortal: 'Travel', bastion: 'Look', rival: 'Fight', anime_journey_battle: 'Fight',
    },
    // The quick choices in Options: every choice shows and the current one is lit. Sound's and Graphics' come from
    // SETTINGS_BOARD, so both menus use the same words. The values are the ones in the save.
    // `flatView` turns the 2D map on as a choice. It is off: it lags on phones. A save that still says '2d' opens in 3D,
    // and 2D is only drawn where 3D can't run (no WebGL). The guide's Views card lists the views too.
    flatView: false,
    views: [['2d', '2D', '2D map'], ['centered', '3D', '3D'], ['first', '1st', '1st person']],
    // Something only first person shows (a ladder with a `discovery`, js/world.js). Within `see` tiles an eye floats over the
    // spot and the view button glows; within `near` tiles the place chip offers to switch the view.
    // Names over things in 3D: how near in tiles each kind shows its name. A shopkeeper's mark shows from `mark` tiles off.
    names: { person: 2.5, rival: 6, cave: 6, landmark: 9, building: 5, stage: 7, mark: 13 },
    // The 3D follow camera in a town: `back` times further away, then `rise` times higher, so more of the street shows.
    townCamera: { back: 1.3, rise: 1.15 },
    // How many tiles a walk may search for its way. Too few, and quick move to a far town finds none and jumps there.
    pathTiles: 80000,
    // In front of a place to enter (a door, a town, a cave, a rift, a story battle) the 3D camera always makes the same move:
    // down to `low` of its height, `swing` tiles to the side, and `aim` of the way from the hero to the place. A door is seen from `door`
    // of the usual distance; a town or a story battle's place from `big`, looking `up` tiles higher (times its size). It starts within `reach` tiles south of a door and
    // `side` tiles beside it (`south`: the same for a gate on the camera's side of the hero, seen from above), once the hero faces it or has stood still for `still` ms, and takes about `ease` ms.
    placeCamera: { low: 0.62, swing: 2.4, aim: 0.55, door: 0.7, big: 0.78, up: 0.85, reach: 3, side: 1, south: { low: 1.2, back: 1, up: 0 }, still: 350, ease: 420 },
    rival: 'Rival · {name}', stageLevel: 'Lv {n}',
    peek: { see: 7, near: 3, secret: 4.5, // `secret`: `see` for a hidden room (js/secret_rooms.js)
      label: 'Look in 1st person', inspect: 'Inspect this', name: 'Hidden here', note: 'Look in 1st person', verb: 'Look' },
    quick: { auto: 'AutoBattle', sound: 'Sound', view: 'View', graphics: 'Graphics' },
    // Talking to people. A conversation stays open after their lines and offers these replies until the player picks
    // `bye`. `reach`: A talks to the nearest person this many tiles away (diagonals count), facing them or not.
    // `still`: people stop wandering while the player is this close, so they are easy to walk up to.
    // `where` answers with the place and a direction from the speaker; {place}, {dir}. Godot: a Resource for the dialogue box.
    talk: {
      reach: 1.6, still: 2.6,
      more: 'Tell me more', again: 'Say that again', where: 'Where is…?', back: 'Something else', bye: 'Goodbye',
      ask: 'Anything else?', which: 'Where do you want to go?',
      places: { waystone: ['Waystone', 'the waystone'], exit: ['Way out of town', 'the way out of town'] },
      // hidden rooms people have heard of (js/rumors.js). upTo: tiles on the world map
      rumor: { ask: 'Heard any rumors?', again: 'Asked before', found: 'I found that place',
        ways: [{ upTo: 60, say: 'a short walk {dir} of here' }, { upTo: 130, say: '{dir} of here' }, { say: 'far to the {dir}' }] },
      near: '{place} is just here, a few steps {dir}.', far: '{place} is {dir} of here.',
      dirs: { n: 'north', ne: 'north-east', e: 'east', se: 'south-east', s: 'south', sw: 'south-west', w: 'west', nw: 'north-west' },
    },
    rows: {
      music: ['Music Player', 'Pick any song in the game'], help: ['How to Play', 'The basics, and a practice fight'],
      all: ['All settings', 'Battle, dialogue, effects, cutscenes'], quit: ['Quit to title', 'Your progress is saved'],
    },
  };
  // Panels and full screens opened from the menus: typing on a phone, Full details, and starting over a save.
  const MENU_PANELS = {
    typing: { // by the id of the field that was tapped
      nm: { from: 'Create your fighter', title: 'Name your fighter', done: 'Save name' },
      q: { from: 'Select a premade', title: 'Find a {world} fighter', done: 'Use search', one: 'fighter', many: 'fighters' },
      'universe-query': { from: 'Select a premade', title: 'Find a universe', done: 'Use search', one: 'universe', many: 'universes' },
      'sprite-query': { from: 'Create your fighter', title: 'Find a sprite', done: 'Use search', one: 'sprite', many: 'sprites' },
    },
    found: '{n} {what} found', pick: 'tap one to select', none: 'No matches. Try a shorter search.',
    letters: '{n} / {max} characters', yours: 'Your fighter', clear: 'Clear', cancel: 'Cancel',
    details: { open: 'Full details', close: 'Close' },
    premade: { kicker: 'Tier {tier} · {universe}', cls: 'Class', trait: 'Universe trait', noTrait: 'No unique battle trait.', moves: 'Moves', affinities: 'Affinities', level: 'Lv {n}', cost: '{n} ST',
      slots: { basic: 'Basic', special: 'Special', ultimate: 'Ultimate', enhancer: 'Enhancer' }, stats: { maxHp: 'HP', atk: 'ATK', def: 'DEF', spd: 'SPD' },
      aff: [['w', 'Weak to'], ['r', 'Resists'], ['im', 'Immune to'], ['rp', 'Repels'], ['ab', 'Absorbs']] },
    // Select A Premade when it offers the people who can be recruited (PREMADES.source 'recruits').
    premadeRecruits: { worlds: 'Select A World', hero: 'Select A Hero', lead: '{worlds} worlds, {heroes} heroes. Pick a world, then a hero.', pick: 'Choose a hero of {world}', groups: 'Who to choose from', page: '{n} / {max}', prev: 'Previous ten', next: 'Next ten', rarity: { COMMON: 'Common', UNCOMMON: 'Uncommon', RARE: 'Rare', EPIC: 'Epic', LEGENDARY: 'Legendary' }, kind: 'Kind', trait: 'Trait', about: 'About', kicker: '{world} · Lv {level}' },
    rule: { more: 'Details' },
    subclass: { kicker: '{cls} subclass', view: 'View subclass', tabs: 'Subclasses', special: 'Special move', specialities: 'Specialities', pure: 'Pure', ultimate: 'Ultimate', back: 'Back', title: 'Title earned', newTitle: 'New title' },
    newGame: { title: 'Start a new game?', text: 'Your saved adventure will be replaced.', stay: 'Cancel', go: 'Start new game' },
  };

  // The big cards. `art` lists sprites: { key, size }. {universes} and {fighters} are counted from the cards in play.
  const START_CARDS = {
    create: { step: '1 · Build', title: 'Create Your Vs Fighter', line: 'Pick a class, element and look.', art: [{ key: 'cls_FIGHTER', size: 96 }] },
    // Three premade fighters, left, middle (in front), right. Picked by looking at the frames: each is a whole standing
    // figure that clears both side edges of its 16px cell. Naruto's frame is cut off at the left edge, so it's out.
    // `cards` holds the words and the three faces for PREMADES.source 'cards' (the old cast); the top level is for 'recruits'.
    premade: { step: '2 · Choose', title: 'Select A Premade', line: '{universes} worlds, {fighters} heroes. Start at Lv {level}.', trio: [{ key: 'sgp_tessa', size: 64 }, { key: 'sgp_bob', size: 64 }, { key: 'sgp_milo', size: 64 }],
      cards: { line: '{universes} universes, {fighters} fighters. Start at Lv {level}.', trio: [{ key: 'cd_Goku', size: 64 }, { key: 'cd_Luffy', size: 64 }, { key: 'cd_Roronoa Zoro', size: 64 }] } },
    settings: { step: '3 · Tune', title: 'Settings', line: 'Sound, speed and picture.', icon: '🎛️' },
    // Desktop-only retro arcade room behind Create Your Fighter (shown at >= 900x640 on non-touch screens).
    lounge: {
      marquee: 'ANIME VS+', liveTag: 'LIVE DEMO', coin: '25¢',
      brokenMarquee: 'VS TURBO II', outOfOrder: 'OUT OF ORDER', outSub: 'SORRY · TECH CALLED', noSignal: 'NO SIGNAL', serviceTag: 'SVC',
      crtBrand: 'VS-TRON', crtBrands: ['VS-TRON', 'VS-PVM', 'TRINI-90'],
      crtWait: 'THEATRE CRT · STANDBY', theatreBtn: 'Theatre', vcrLabel: 'VHS HI-FI',
      rackTag: 'AV RACK · AUX IN', tapes: ['ARCADE MIX', 'BOSS VHS', 'OST 94'],
      signLeft: 'ARCADE', signRight: 'OPEN 24H',
      backdropSrc: 'assets/arcade-aisle.png', portraitBackdropSrc: 'assets/arcade-aisle-portrait.webp', backdropTimeoutMs: 4000,
      powerOnMs: { cab: 120, tv0: 250, tv1: 360, tv2: 470, broken: 560 },
    },
  };
  const LOOK_CARDS = {
    class: { step: '1 · Class look', title: 'Use the class sprite', line: 'Your fighter’s look grows with its class.', art: [{ key: 'cls_SWORDSMAN', size: 96 }, { key: 'sc_duelist', size: 96 }, { key: 'sc_swordsaint', size: 96 }] },
    design: { step: '2 · Design', title: 'Design your sprite', line: 'Pick hair, outfit, weapon and every colour.', art: [{ key: 'cls_MAGE', size: 128 }], tags: ['Head', 'Hair', 'Outfit', 'Legs', 'Feet', 'Weapon'] },
    note: 'You can switch looks later in the Party menu.',
  };

  // Settings, in the order of the board. Each option is [saved value, words on the tile, what it does].
  // The keys and saved values are the ones in the save file: never rename them.
  const ON_OFF = (on, off) => [[true, 'On', on], [false, 'Off', off]];
  const SETTINGS_BOARD = {
    rest: 'Tap a tile to change it. Saved at once.',
    tiles: [
      { key: 'auto', group: 'battle', icon: '⚔️', label: 'Battle control', options: [[false, 'Manual', 'You pick every move.'], [true, 'Auto battle', 'Your team fights by itself, on the Action camera.']] },
      // `start`: the camera before the player picks one, for their own turns and for auto battle (saved as `autoView`)
      { key: 'battleView', start: { battleView: 'vs', autoView: 'action' }, group: 'battle', icon: '🎥', label: 'Battle camera', options: [['classic', 'Classic', 'Your team on one side, foes on the other. The camera stays still.'], ['vs', 'Vs', 'The camera circles the fight and cuts in on big hits.'], ['action', 'Action', 'Fighters run, take cover and close in.']] },
      { key: 'showFoeCards', group: 'battle', icon: '🃏', label: 'Enemy cards', options: [[true, 'Show', 'Enemy cards stay on screen.'], [false, 'Hide', 'Tap a foe in the arena to target or scan it.']] },
      { key: 'speed', group: 'battle', icon: '⏩', label: 'Battle pace', options: [[1, 'Normal ×1', 'Fights play at normal speed.'], [2, 'Fast ×2', 'Fights play at double speed.'], [4, 'Quick ×4', 'Fights play four times as fast.']] },
      { key: 'results', group: 'battle', icon: '🏆', label: 'After a win', options: [['full', 'Every page', 'See each page of the battle report.'], ['quick', 'Summary', 'Jump to the summary. Choices still stop you.']] },
      { key: 'turnOrder', group: 'battle', icon: '🏃', label: 'Turns · test', options: [['rounds', 'Rounds', 'Everyone acts once a round, fastest first.'], ['track', 'Speed race', 'Faster fighters get more turns, up to 3 to 1. From your next battle.']] },
      { key: 'ultMeter', group: 'battle', icon: '🌟', label: 'Ultimate · test', options: [[false, 'Stamina', 'An Ultimate only needs its stamina.'], [true, 'Meter', 'Focus and fight to charge it. From your next battle.']] },
      { key: 'sound', group: 'talk', icon: '🎵', label: 'Sound', options: [['all', 'Music + FX', 'Songs and sound effects.'], ['sfx', 'FX only', 'No songs, just effects.'], ['off', 'Mute', 'Silent.']] },
      { key: 'dialogueBeeps', group: 'talk', icon: '💬', label: 'Dialogue beeps', options: ON_OFF('Voices blip as people talk.', 'Text appears without blips.') },
      { key: 'dialogueCamera', group: 'talk', icon: '🎥', label: 'Dialogue camera', options: ON_OFF('The camera moves in when people talk.', 'The camera stays put.') },
      { key: 'effects', group: 'picture', icon: '💥', label: 'Effects', options: [['full', 'Full', 'All flashes and screen shake.'], ['reduced', 'Reduced', 'Fewer flashes, no shake.']] },
      { key: 'cutscenes', group: 'picture', icon: '🎞️', label: 'Cutscenes', options: [['all', 'Every Ult.', 'Every Ultimate gets its cut-in.'], ['first', 'First only', 'Once per fighter.'], ['off', 'Off', 'No cut-ins.']] },
      { key: 'graphics', group: 'picture', icon: '🖥️', label: 'Graphics', options: GRAPHICS.order.map(k => [k, GRAPHICS.presets[k].label, `${GRAPHICS.presets[k].blurb}.`]) },
      { key: 'mobileMenu', group: 'picture', icon: '🕹️', label: 'Menu style', options: [
        ['arcade', 'Arcade', 'Retro arcade room in both landscape and portrait.'],
        ['simple', 'Simple', 'Show the fighter menu as cards in both orientations.'],
      ] },
    ],
    app: { group: 'app', icon: '📲', label: 'Play as an app', says: 'Put the game on your Home Screen.', steps: 'Show steps', install: 'Install app', installed: 'Installed' },
    theatre: { group: 'theatre', icon: '🎬', label: 'Theatre', value: 'Openings', says: 'All the opening films, any time.' },
    // The button beside the mute chip, and the panel that asks first. Clears this device only (js/device_data.js).
    clear: {
      icon: '🗑️', label: 'Clear data', aria: 'Clear all game data on this device',
      says: 'Start fresh: wipes this device’s saves and settings.',
      ask: {
        title: 'Clear all data on this device?',
        text: 'Your adventure, Abyss runs and gems, fighters you’ve met, settings and songs are deleted from this device. This can’t be undone.',
        stay: 'Keep my data', go: 'Clear data',
      },
      done: 'Data cleared. Starting fresh…',
      failed: 'This browser wouldn’t let the game clear its data. Try clearing site data in your browser settings.',
    },
  };

  // Every world on Select A Universe. The key is the universe as cards and saves spell it: never change one.
  // `name` only where the shown name differs. `sprite` is the face of the world: one of its own custom sprites where we
  // have them, else the world's main-character LPC costume (`uni_*`, baked by tools/build_universe_faces.js from
  // tools/lpc_kit.js), or a stand-in class sprite (marked `stand`) if no costume exists. `colors` only where MISSIONS.themes has none.
  const UNIVERSE_SELECT = {
    '7ds': { name: 'Seven Deadly Sins', sprite: 'cd_Ban' },
    'Attack On Titan': { name: 'Attack on Titan', sprite: 'cd_Captain Levi' },
    'Black Clover': { sprite: 'cd_Noelle Silva' },
    Bleach: { sprite: 'cd_Ichigo Kurosaki' },
    Chainsawman: { name: 'Chainsaw Man', sprite: 'cd_Makima' },
    'Death Note': { sprite: 'uni_death_note' },
    'Demon Slayer': { sprite: 'cd_Kyojuro Rengoku' },
    Digimon: { sprite: 'cd_Agumon', colors: ['#0d3b66', '#1c6ea4', '#ff9f1c'] },
    'Dragon Ball Z': { sprite: 'cd_Goku' },
    'Fairy Tail': { sprite: 'uni_fairy_tail' },
    Fate: { sprite: 'uni_fate', colors: ['#1b2a5c', '#33509e', '#e3b341'] },
    'Full Metal Alchemist': { name: 'Fullmetal Alchemist', sprite: 'uni_full_metal_alchemist' },
    'God Of War': { name: 'God of War', sprite: 'uni_god_of_war', colors: ['#3a0f12', '#7d1f22', '#e0503a'] },
    'Jujutsu Kaisen': { sprite: 'uni_jujutsu_kaisen' },
    'Katekyo Hitman Reborn': { name: 'Hitman Reborn!', sprite: 'sc_hitman', stand: true, colors: ['#2b1d10', '#7a4a16', '#ff9d2e'] },
    'League Of Legends': { name: 'League of Legends', sprite: 'uni_league_of_legends' },
    'My Hero Academia': { sprite: 'cd_All Might' },
    Naruto: { sprite: 'cd_Naruto Uzumaki' },
    'One Piece': { sprite: 'cd_Luffy' },
    'One Punch Man': { sprite: 'uni_one_punch_man' },
    Overlord: { sprite: 'uni_overlord' },
    Persona: { sprite: 'uni_persona' },
    Pokemon: { name: 'Pokémon', sprite: 'pk_Pikachu' },
    Siegelings: { sprite: 'sg_draco', colors: ['#123c3a', '#1f7a70', '#7be0a8'] },
    'Solo Leveling': { sprite: 'uni_solo_leveling' },
    'Soul Eater': { sprite: 'uni_soul_eater' },
    Souls: { sprite: 'uni_souls' },
    'That Time I Got Reincarnated as a Slime': { name: 'Reincarnated as a Slime', sprite: 'uni_slime' },
    'The Eminence in Shadow': { sprite: 'uni_eminence_in_shadow', colors: ['#120d26', '#34236b', '#a463ff'] },
    Unbound: { sprite: 'rec_kaede', colors: ['#4b1140', '#a3277f', '#ff4fa7'] },
    'YuYu Hakusho': { name: 'Yu Yu Hakusho', sprite: 'uni_yuyu_hakusho' },
  };
  // With the original roster loaded (js/original_roster_data.js) an old universe key reads as its chapter ("Naruto" → "Gloamwood").
  // Keys never change: saves, traits, progress and sprites still use them. Unbound is the hero's home and keeps its name.
  const originalWorld = key => (key !== 'Unbound' && root.AVOriginalRoster?.worlds[key]) || null;
  const universeName = key => originalWorld(key)?.[1] || UNIVERSE_SELECT[key]?.name || key;
  const universeWorld = key => originalWorld(key)?.[0] || '';
  const universeColors = key => UNIVERSE_SELECT[key]?.colors || MISSIONS.themes[key]?.colors || ['#2a0f4a', '#6a3fd6', '#ff4fa7'];

  // The Abyss: a separate roguelike descent. Tuning only; generation and room rules live in js/abyss.js.
  // Godot: this table becomes an Abyss resource. The adventure save is untouched; the run has its own JSON.
  const ABYSS = {
    rooms: 100,                // 8 layers (94 stops) + hidden Final Layer (6 stops: Floors 95-100)
    layer1Rooms: 12,           // Floors 1-12 appear as the whole descent until Floor 12 is cleared
    mainRooms: 94,             // Floors 1-94 span the 8 Abyssal layers; Floor 94 feels like the end
    gems: { elite: 1, find: 1, loot: 1, milestones: { 4: 2, 6: 2, 8: 2, 12: 3, 24: 3, 36: 3, 48: 4, 60: 4, 72: 4, 84: 5, 94: 5, 96: 4, 100: 8 } },
    crossingStops: 3,
    crossingFight: { levelOffset: 2, hpMult: 0.38 },
    crossings: [
      { name: 'Lost adventurer', weight: 3, tone: 'scout', icon: '⚑', sprite: 'ui_flag', recruit: true, story: 'An adventurer offers to join your descent.' },
      { name: 'Wandering ally', weight: 4, tone: 'rest', icon: '✦', sprite: 'cls_HEALER', xpShare: 0.12, story: 'A passing ally shares techniques with the party.' },
      { name: 'Sparring patrol', weight: 4, tone: 'hazard', icon: '⚔', sprite: 'cls_SWORDSMAN', fight: true, story: 'Challenge one patrol fighter for XP or continue the descent.' },
      { name: 'Gem seam', weight: 4, tone: 'crystal', icon: '♦', sprite: 'o_crystal', gems: 1, story: 'A gem shines through a crack in the stone.' },
      { name: 'Lost purse', weight: 3, tone: 'treasure', icon: '🪙', sprite: 'ui_coin', gold: 4, story: 'A dropped purse still holds a few coins.' },
      { name: 'Cool spring', weight: 4, tone: 'rest', icon: '💧', sprite: 'fx_WATER', heal: 65, story: 'Cool water eases the lead fighter’s wounds.' },
      { name: 'Briar snare', weight: 3, tone: 'hazard', icon: '⚠', sprite: 'tool_trap', damage: 30, story: 'The lead fighter pulls free of the snare.' },
      { name: 'Toll bridge', weight: 4, tone: 'toll', icon: '✦', sprite: 't_signpost', toll: 3, story: 'The bridge keeper collects a small toll.' },
      { name: 'Surveyor’s mark', weight: 3, tone: 'scout', icon: '✎', sprite: 'i_map', scouts: true, story: 'Chalk marks on the wall give away the route ahead.' },
      { name: 'Quiet overlook', weight: 2, tone: 'scout', icon: '✦', sprite: 'i_tome', scouts: true, story: 'From a ledge, you spot a clue about the next stop.' },
      { name: 'Lantern alcove', weight: 3, tone: 'rest', icon: '✧', sprite: 'f_fireplace', heal: 35, story: 'Rest by a sheltered flame before moving on.' },
      { name: 'Smuggler’s stash', weight: 2, tone: 'treasure', icon: '✦', sprite: 'o_chest_open', gold: 5, story: 'A loose stone hides a smuggler’s cache.' },
      { name: 'Splintered coffer', weight: 2, tone: 'hazard', icon: '⚠', sprite: 'o_chest', damage: 35, gold: 3, story: 'The coffer snaps shut on the first hand that reaches in.' },
    ],
    // Each constellation forks after the first seal. Both sides unlock the greater seal.
    pacts: ['Blood', 'Ruin', 'Fortune', 'Eternal', 'Void'],
    branches: [
      [
        { id:'heart', name:'Heart', stat:'hp', amount:12, cost:4, effect:'+12% max HP' },
        { id:'pulse', name:'Pulse', stat:'heal', amount:8, cost:6, effect:'Recover 8% max HP after each victory' },
        { id:'vein', name:'Iron Veins', stat:'hp', amount:18, cost:6, effect:'+18% max HP' },
        { id:'flow', name:'Red Tide', stat:'rest', amount:25, cost:9, effect:'Recover 25% max HP when leaving a shop' },
        { id:'feast', name:'Crimson Feast', stat:'feast', amount:35, cost:15, effect:'Recover 35% max HP extra after defeating an elite' },
      ], [
        { id:'edge', name:'Edge', stat:'atk', amount:12, cost:5, effect:'+12% attack' },
        { id:'fang', name:'Fang', stat:'atk', amount:20, cost:12, effect:'+20% attack' },
        { id:'fury', name:'Smoulder', stat:'eliteAtk', amount:25, cost:6, effect:'+25% attack during elite battles' },
        { id:'scar', name:'Scar', stat:'bossAtk', amount:35, cost:13, effect:'+35% attack during boss battles' },
        { id:'sunder', name:'Starbreaker', stat:'crit', amount:3, cost:16, effect:'Open each boss fight with 3 critical strikes' },
      ], [
        { id:'purse', name:'Purse', stat:'gold', amount:25, cost:4, effect:'+25 starting gold' },
        { id:'vault', name:'Vault', stat:'gold', amount:55, cost:10, effect:'+55 starting gold' },
        { id:'bounty', name:'Bounty', stat:'bounty', amount:6, cost:6, effect:'+6 gold per battle won' },
        { id:'cache', name:'Buried Gold', stat:'cache', amount:22, cost:11, effect:'+22 gold in major treasure caches' },
        { id:'prism', name:'Hidden Prism', stat:'prism', amount:3, cost:15, effect:'Find 3 extra gems on non-boss milestone floors' },
      ], [
        { id:'ward', name:'Ward', stat:'def', amount:12, cost:4, effect:'+12% defense' },
        { id:'shell', name:'Shell', stat:'def', amount:20, cost:10, effect:'+20% defense' },
        { id:'stone', name:'Stone Skin', stat:'eliteDef', amount:25, cost:6, effect:'+25% defense during elite battles' },
        { id:'aegis', name:'Aegis', stat:'bossDef', amount:35, cost:11, effect:'+35% defense during boss battles' },
        { id:'eternal', name:'Deathless', stat:'revive', amount:0.45, cost:18, effect:'Once per run, survive a lethal blow with 45% HP' },
      ], [
        { id:'eye', name:'Third Eye', stat:'reveal', amount:3, cost:4, effect:'Reveal the next 3 mysteries in advance' },
        { id:'echo', name:'Echo', stat:'reveal', amount:5, cost:6, effect:'Reveal 5 more mysteries in advance' },
        { id:'dust', name:'Stardust', stat:'skip', amount:12, cost:6, effect:'Gain 12 gold when passing on gear loot' },
        { id:'rift', name:'Rift Sight', stat:'reveal', amount:8, cost:10, effect:'Reveal 8 more mysteries in advance' },
        { id:'void', name:'Rewrite Fate', stat:'recast', amount:3, cost:16, effect:'Reroll gear loot 3 times per run' },
      ],
    ],
    startLevel: 5,             // every move slot is open, same as a premade start
    choices: 3,                // distinct starter builds offered before locking in for the run
    rerolls: 0,                // starters are drafted from choices, then locked until win or loss
    partyMax: 3,
    startGold: 40,
    map: { w: 11, h: 13 },
    mapView: { zoomTall: 2.45, zoomWide: 2.3 }, // zoomed-in chasm scale multipliers read by js/abyss_view.js
    foeCount: [1, 3],          // foes in an ordinary fight room, scaled with depth below
    level: { base: 4, perRoom: 0.8, bossBonus: 2, finalBossBonus: 4, trueBossBonus: 7 },
    hpMult: { fight: 0.55, elite: 0.7, boss: 0.95 },
    gold: { fight: 18, elite: 32, boss: 80, loot: 16 },
    layerGoldScale: 0.18,      // +18% gold payout per deeper layer
    layerUpgradeScale: 0.04,   // +4% stat boost size per deeper layer, on top of growing with the party's level
    xpShare: 1,
    restHeal: 1,               // fraction of missing HP restored; 1 is a full rest
    shop: { heal: 25, upgrade: 45, gear: 35, recruit: 70, level: 55, tier: 65 },
// Permanent stat boosts are shares of what the party's average level gives in that stat, so they keep their worth.
    // One level is about 6% at the start and 1% near the end. Read by boostAmount() in js/abyss.js.
    upgrade: { atk: 0.18, def: 0.18, hp: 0.18 }, // one fighter: shop seeds and tonics, loot, crystals, mini-games
    layerBoostMult: 1.5,       // the stat choice among a layer's rewards
    predeterminedShare: 0.4,   // share of flexible stops shown upfront; the rest start as "?" mystery rolls
    weights: [                 // flexible stops across every layer
      ['fight', 26], ['elite', 8], ['shop', 10], ['rest', 10], ['recruit', 8], ['loot', 9],
      ['summon', 8], ['find', 8], ['minigame', 7], ['shrine', 6],
    ],
    // Every 12th floor (12, 24, 36, 48, 60, 72, 84, 96) plus Layer 8 Boss (94) and the Final Layer boss rush
    // (95, 96, 98, 100) are guaranteed Boss fights using real D.MECHANICS boss fight tactics (0-indexed depths).
    bossFloors: [11, 23, 35, 47, 59, 71, 83, 93, 94, 95, 97, 99],
    boonFloors: [96, 98],      // Midpoint heal + random boon sanctuaries (Floors 97 & 99) in the Final Layer
    bossProfiles: {
      11: {
        title: 'Rift Core Warden', hpMult: 0.95, gearSlots: 0, layerClear: true, reveal: 'layers',
        mechanics: ['ENRAGE'],
        desc: 'Guardian of Floor 12. Enrages below 60% HP with surging ATK & DEF.',
      },
      23: {
        title: 'Ossuary Sovereign', hpMult: 1.05, gearSlots: 1, layerClear: true, reveal: null,
        mechanics: ['BLOODLUST', 'INTIMIDATION'],
        desc: 'Ruler of the Sunken Ossuary. Opens with Intimidation and drains life via Bloodlust.',
      },
      35: {
        title: 'Crucible Lord', hpMult: 1.12, gearSlots: 1, layerClear: true, reveal: null,
        mechanics: ['ABSORB_FIRE', 'ENRAGE'],
        desc: 'Forged in the Crimson Crucible. Absorbs Fire and Enrages as its shell cracks.',
      },
      47: {
        title: 'Astral Warden', hpMult: 1.2, gearSlots: 2, layerClear: true, reveal: null,
        mechanics: ['OVERWHELMING_POWER', 'DAMAGE_CHECK'],
        desc: 'Sentinel of the Astral Frost-Sea. Demands Damage Checks and gains Parries on Resolve.',
      },
      59: {
        title: 'Mire Abomination', hpMult: 1.26, gearSlots: 2, layerClear: true, reveal: null,
        mechanics: ['BLOODLUST', 'REGENERATION'],
        desc: 'Horror of the Whispering Mire. Heals on every strike and rises again the first time it falls.',
      },
      71: {
        title: 'Eclipse Arbiter', hpMult: 1.34, gearSlots: 2, layerClear: true, reveal: null,
        mechanics: ['PETRIFIED_FEAR', 'DEATH_BLOW'],
        desc: 'Warden of Eclipse Clockwork. Strikes first with Petrified Fear and warns before Death Blow.',
      },
      83: {
        title: 'Trench Leviathan', hpMult: 1.42, gearSlots: 3, layerClear: true, reveal: null,
        mechanics: ['INTIMIDATION', 'DAMAGE_CHECK', 'ENRAGE'],
        desc: 'Terror of the Drowned Horizon. Weakens your party, enforces Damage Checks, and Enrages.',
      },
      93: {
        title: 'The Unseeing End', hpMult: 1.54, gearSlots: 3, layerClear: true, reveal: 'finale',
        mechanics: ['INTIMIDATION', 'ENRAGE', 'DEATH_BLOW', 'REGENERATION'],
        desc: 'Final Boss of the 8th Layer (Floor 94). Shatters your guard, unleashes Death Blows, and rises anew.',
      },
      94: {
        title: 'Threshold Tyrant', hpMult: 1.52, gearSlots: 3, layerClear: false, reveal: null,
        mechanics: ['INTIMIDATION', 'BLOODLUST', 'ENRAGE'],
        desc: 'Floor 95 Vanguard of the Final Layer. Strikes hard with Intimidation, Bloodlust, and Enrage.',
      },
      95: {
        title: 'Singularity Gatekeeper', hpMult: 1.58, gearSlots: 3, layerClear: false, reveal: null,
        mechanics: ['OVERWHELMING_POWER', 'BLOODLUST', 'DEATH_BLOW'],
        desc: 'Floor 96 Warden of the Hidden Final Layer. Commands Parries, Bloodlust, and Death Blow.',
      },
      97: {
        title: 'Herald of the Core', hpMult: 1.66, gearSlots: 3, layerClear: false, reveal: null,
        mechanics: ['PETRIFIED_FEAR', 'ENRAGE', 'DAMAGE_CHECK', 'REGENERATION'],
        desc: 'Floor 98 Penultimate Boss guarding the final sanctuary. Strikes first, enforces Damage Checks, and revives.',
      },
      99: {
        title: 'The Abyssal Singularity', hpMult: 1.85, gearSlots: 3, layerClear: false, reveal: null, trueFinal: true,
        mechanics: ['PETRIFIED_FEAR', 'INTIMIDATION', 'BLOODLUST', 'DAMAGE_CHECK', 'DEATH_BLOW', 'ALMIGHTY_WILL'],
        desc: 'The True Final Boss on Floor 100. Commands six Abyssal tactics and returns with Almighty Will!',
      },
    },
    // 8 Layers totaling 94 numbered stops, each with distinct art, palette, growing eldritch horror,
    // progressive darkness (0 -> 1.0), and Layer Completion Awards.
    layers: [
      {
        index: 0, num: 1, id: 'upper', name: 'Upper Chasm', from: 0, to: 11,
        desc: 'Ruin Shaft, Crystal Cavern, and Rift Core — twelve sunlit-to-cosmic floors.',
        darkness: [0, 0], lightRadius: [1.2, 1.2],
        palette: {
          sky: ['#ffe07d', '#4f2094', '#140529'], wall: ['#d89b5a', '#4b2585', '#1e093f'],
          accent: '#67f3ff', accent2: '#ff4fa7', glow: '#ffe066', eye: '#ffe066', ink: '#2a0f4a',
        },
        monster: { kind: 'leviathan', name: 'Rift Leviathan', scale: 1.0, eyes: 5, limbs: 7 },
        award: { trophy: 'Abyss Conqueror', gold: 120, boost: 0.08, note: 'You conquered Floor 12!' },
      },
      {
        index: 1, num: 2, id: 'ossuary', name: 'Sunken Ossuary', from: 12, to: 23,
        desc: 'Emerald bone-catacombs draped in spore mist and coiled by ocular serpents.',
        darkness: [0.16, 0.25], lightRadius: [0.78, 0.72],
        palette: {
          sky: ['#1e5e4b', '#17382f', '#071412'], wall: ['#58735b', '#263d34', '#0e1d19'],
          accent: '#62f5a8', accent2: '#d9ff66', glow: '#9bff8f', eye: '#d9ff66', ink: '#0d221c',
        },
        monster: { kind: 'serpent', name: 'Ocular Bone-Serpent', scale: 1.22, eyes: 8, limbs: 6 },
        award: { trophy: 'Ossuary Vanquisher', gold: 155, boost: 0.08, note: 'The Sunken Ossuary falls silent.' },
      },
      {
        index: 2, num: 3, id: 'crucible', name: 'Crimson Crucible', from: 24, to: 35,
        desc: 'Volcanic basalt chasm veined with molten magma and hanging iron chains.',
        darkness: [0.32, 0.42], lightRadius: [0.66, 0.60],
        palette: {
          sky: ['#8a2216', '#460c18', '#140308'], wall: ['#59231d', '#2f0e16', '#140509'],
          accent: '#ff7b3b', accent2: '#ffcb47', glow: '#ff5126', eye: '#ffdf6b', ink: '#26070c',
        },
        monster: { kind: 'maw', name: 'Magma Maw Behemoth', scale: 1.46, eyes: 10, limbs: 9 },
        award: { trophy: 'Crucible Breaker', gold: 190, boost: 0.09, note: 'The volcanic forge cools behind you.' },
      },
      {
        index: 3, num: 4, id: 'astral', name: 'Astral Frost-Sea', from: 36, to: 47,
        desc: 'Frozen starlight mirrors and upward aurora currents patrolled by medusoid titans.',
        darkness: [0.48, 0.58], lightRadius: [0.56, 0.49],
        palette: {
          sky: ['#163b6b', '#0f2049', '#050a1c'], wall: ['#2b5485', '#172b59', '#0a122e'],
          accent: '#63f3ff', accent2: '#9a7bff', glow: '#b8fbff', eye: '#7cf6ff', ink: '#0b1838',
        },
        monster: { kind: 'medusa', name: 'Astral Medusoid Titan', scale: 1.70, eyes: 12, limbs: 12 },
        award: { trophy: 'Astral Navigator', gold: 230, boost: 0.09, note: 'The frozen mirrors shatter beneath your feet.' },
      },
      {
        index: 4, num: 5, id: 'mire', name: 'Whispering Mire', from: 48, to: 59,
        desc: 'Living organic caverns pulsing with heartbeats and a thousand blinking eyes.',
        darkness: [0.64, 0.73], lightRadius: [0.46, 0.40],
        palette: {
          sky: ['#430e3d', '#24062b', '#0a0210'], wall: ['#5c1c48', '#2f0b2e', '#130417'],
          accent: '#ff4fb8', accent2: '#b3ff59', glow: '#ff66cb', eye: '#c4ff5e', ink: '#1d051f',
        },
        monster: { kind: 'hydra', name: 'Thousand-Eyed Hydra', scale: 1.95, eyes: 16, limbs: 12 },
        award: { trophy: 'Mire Purger', gold: 270, boost: 0.1, note: 'The whispering walls recoil from your light.' },
      },
      {
        index: 5, num: 6, id: 'eclipse', name: 'Eclipse Clockwork', from: 60, to: 71,
        desc: 'Fractured reality gears and crimson eclipse rings spun by winged eye-wheels.',
        darkness: [0.78, 0.86], lightRadius: [0.37, 0.32],
        palette: {
          sky: ['#38220d', '#240717', '#07010d'], wall: ['#5c3c1b', '#2b101e', '#10040c'],
          accent: '#ffb84d', accent2: '#ff3864', glow: '#ffe07d', eye: '#ff4d6d', ink: '#1b0910',
        },
        monster: { kind: 'ophanim', name: 'Ophanim Void-Wheel', scale: 2.22, eyes: 20, limbs: 8 },
        award: { trophy: 'Eclipse Shatterer', gold: 315, boost: 0.1, note: 'The broken gears grind to a halt.' },
      },
      {
        index: 6, num: 7, id: 'trench', name: 'The Drowned Horizon', from: 72, to: 83,
        desc: 'Crushing pitch-black waters lit only by bioluminescent tentacles and sonar eyes.',
        darkness: [0.90, 0.95], lightRadius: [0.29, 0.24],
        palette: {
          sky: ['#07182e', '#030c1a', '#01040a'], wall: ['#102b47', '#08172b', '#030812'],
          accent: '#38e8ff', accent2: '#d9faff', glow: '#5ef2ff', eye: '#5ef2ff', ink: '#030b17',
        },
        monster: { kind: 'kraken', name: 'Abyssal Trench Kraken', scale: 2.52, eyes: 18, limbs: 14 },
        award: { trophy: 'Trench Survivor', gold: 365, boost: 0.11, note: 'You breach the crushing floor of the Black Tide.' },
      },
      {
        index: 7, num: 8, id: 'maw', name: 'The Unseeing Maw', from: 84, to: 93,
        desc: 'Absolute darkness. Nothing exists outside your lantern — only the titan waiting at 94.',
        darkness: [0.97, 1.0], lightRadius: [0.23, 0.175],
        palette: {
          sky: ['#05000c', '#0b0114', '#010003'], wall: ['#170426', '#0c0216', '#030006'],
          accent: '#ff2e7a', accent2: '#ffe066', glow: '#ff3b82', eye: '#ff2e7a', ink: '#040008',
        },
        monster: { kind: 'sovereign', name: 'The Unseeing Sovereign', scale: 2.88, eyes: 24, limbs: 16 },
        award: { trophy: 'Sovereign of the 8 Layers', gold: 500, boost: 0.12, note: 'Ninety-four floors conquered. The Abyss lies still...' },
      },
    ],
    // Hidden 6-floor Final Layer (Floors 95-100): Boss gauntlet on 95, 96, 98, 100 with midpoint Heals & Boons on 97 & 99.
    finaleLayer: {
      index: 8, num: 9, id: 'singularity', name: 'The True Core', from: 94, to: 99,
      desc: 'Hidden Final Layer (Floors 95–100): Boss gauntlet on 95, 96, 98 & 100 with full-heal Boon sanctuaries at midpoints 97 & 99.',
      darkness: [0.64, 0.72], lightRadius: [0.46, 0.40],
      palette: {
        sky: ['#060012', '#17022b', '#020005'], wall: ['#210538', '#0d011a', '#030008'],
        accent: '#ffe066', accent2: '#ff2e6e', glow: '#a855ff', eye: '#ffe066', ink: '#080012',
      },
      monster: { kind: 'singularity', name: 'The Abyssal Singularity', scale: 3.15, eyes: 28, limbs: 16 },
    },
    // Abyss-only gear, won by clearing a layer (js/abyss.js rollRelic). A name carries its quality ("Mythic Undertow"),
    // so saves keep plain names and AVEngine.findTitle / findArm / findPet rebuild the record from this table.
    relics: {
      universe: 'The Abyss',
      ownLayer: 0.75,          // chance a relic is from the layer just cleared; otherwise from any earlier one
      luckPerLayer: 0.2,       // each deeper layer adds this share to the weight of every quality above the first
      armPower: 1.25,          // relic move AP against a typical Arm of that slot (ordinary Arms stop at 1.2)
      petPower: 240, petPowerPerLayer: 15,
      // mult raises title percentages, move AP and summon power
      qualities: [
        { id: 'relic', prefix: '', label: 'Relic', weight: 50, mult: 1 },
        { id: 'radiant', prefix: 'Radiant ', label: 'Radiant', weight: 28, mult: 1.12 },
        { id: 'mythic', prefix: 'Mythic ', label: 'Mythic', weight: 16, mult: 1.25 },
        { id: 'abyssal', prefix: 'Abyssal ', label: 'Abyssal', weight: 6, mult: 1.45 },
      ],
      // layer (from 0), name, title abilities [ability, power, element]: rules with power 0 do not grow with quality
      title: [
        { layer: 0, n: 'Riftborn Crown', a: [['GROWTH', 30], ['STAM', 20]] },
        { layer: 0, n: 'First Light Bearer', a: [['ELEMENTAL BUFF', 30, 'LIGHT'], ['HLT', 12]] },
        { layer: 1, n: 'Ossuary Sovereign', a: [['WITHER', 25], ['LIFE', 15]] },
        { layer: 1, n: 'Bone Choir Conductor', a: [['FLOG', 25], ['ELEMENTAL BUFF', 30, 'DEATH']] },
        { layer: 2, n: 'Crucible Heart', a: [['ATK', 30], ['ELEMENTAL BUFF', 35, 'FIRE']] },
        { layer: 2, n: 'Slag-Crowned Tyrant', a: [['DESTRUCTION', 30], ['PIERCE', 0]] },
        { layer: 3, n: 'Astral Navigator’s Halo', a: [['SHARPSHOOTER', 0], ['ELEMENTAL BUFF', 35, 'ICE'], ['HASTE', 15]] },
        { layer: 3, n: 'Mirror of the Frost-Sea', a: [['FORESIGHT', 0], ['DEF', 30]] },
        { layer: 4, n: 'Whisperer in the Mire', a: [['DRAIN', 45], ['ELEMENTAL BUFF', 35, 'POISON']] },
        { layer: 4, n: 'Twice-Risen', a: [['DIVINITY', 0], ['HLT', 22]] },
        { layer: 5, n: 'Eclipse Arbiter’s Seal', a: [['ELEMENTAL BUFF', 40, 'TIME'], ['HIGH IQ', 0], ['STAM', 30]] },
        { layer: 5, n: 'Keeper of the Last Hour', a: [['STRATEGIST', 0], ['IMPENETRABLE SHIELD', 0]] },
        { layer: 6, n: 'Leviathan’s Heir', a: [['CREATION', 45], ['ELEMENTAL BUFF', 40, 'WATER']] },
        { layer: 6, n: 'Drowned Horizon', a: [['SLOW', 30], ['WITHER', 33], ['SPELL SHIELD', 0]] },
        { layer: 7, n: 'Sovereign of the Eight Layers', a: [['ATK', 45], ['DEF', 45], ['SINGULARITY', 0]] },
        { layer: 7, n: 'The Unseeing Eye', a: [['OBLITERATE', 0], ['FEAR', 45], ['ELEMENTAL BUFF', 45, 'DARK']] },
      ],
      arm: [
        { layer: 0, n: 'Riftlight Cleave', k: 'BASIC', e: 'LIGHT' },
        { layer: 0, n: 'Chasmfall', k: 'SPECIAL', e: 'GRAVITY' },
        { layer: 1, n: 'Grave Hymn', k: 'SPECIAL', e: 'DEATH' },
        { layer: 1, n: 'Ribcage Prison', k: 'ULTIMATE', e: 'BLEED' },
        { layer: 2, n: 'Crucible Breaker', k: 'ULTIMATE', e: 'FIRE' },
        { layer: 2, n: 'Molten Uppercut', k: 'BASIC', e: 'FIRE' },
        { layer: 3, n: 'Shattered Mirror Waltz', k: 'SPECIAL', e: 'ICE' },
        { layer: 3, n: 'Starless Winter', k: 'ULTIMATE', e: 'ICE' },
        { layer: 4, n: 'Mire’s Embrace', k: 'SPECIAL', e: 'POISON' },
        { layer: 4, n: 'Thousand Whispers', k: 'ULTIMATE', e: 'PSYCHIC' },
        { layer: 5, n: 'Second Hand', k: 'BASIC', e: 'TIME' },
        { layer: 5, n: 'Eclipse at Midnight', k: 'ULTIMATE', e: 'TIME' },
        { layer: 6, n: 'Undertow', k: 'SPECIAL', e: 'WATER' },
        { layer: 6, n: 'Black Tide Requiem', k: 'ULTIMATE', e: 'WATER' },
        { layer: 7, n: 'Blind Verdict', k: 'SPECIAL', e: 'DARK' },
        { layer: 7, n: 'The Abyss Gazes Back', k: 'ULTIMATE', e: 'DARK' },
      ],
      pet: [
        { layer: 0, n: 'Rift Leviathan Hatchling', an: 'Prism Bite', ty: 'ENERGY' },
        { layer: 0, n: 'Lantern Moth', an: 'Guiding Flare', ty: 'LIGHT' },
        { layer: 1, n: 'Marrow Hound', an: 'Bone Snap', ty: 'BLEED' },
        { layer: 1, n: 'Choirless Skull', an: 'Dead Note', ty: 'DEATH' },
        { layer: 2, n: 'Forge Imp', an: 'Slag Spit', ty: 'FIRE' },
        { layer: 2, n: 'Crucible Golem', an: 'Anvil Drop', ty: 'EARTH' },
        { layer: 3, n: 'Glass Stag', an: 'Frozen Charge', ty: 'ICE' },
        { layer: 3, n: 'Astral Jelly', an: 'Star Sting', ty: 'PSYCHIC' },
        { layer: 4, n: 'Mire Crawler', an: 'Venom Kiss', ty: 'POISON' },
        { layer: 4, n: 'Rot Shepherd', an: 'Bog Swarm', ty: 'NATURE' },
        { layer: 5, n: 'Clockwork Raven', an: 'Stolen Second', ty: 'TIME' },
        { layer: 5, n: 'Eclipse Moth', an: 'Umbral Dust', ty: 'DARK' },
        { layer: 6, n: 'Trench Angler', an: 'Lure and Snap', ty: 'WATER' },
        { layer: 6, n: 'Pressure Wraith', an: 'Crushing Deep', ty: 'GRAVITY' },
        { layer: 7, n: 'Eye of the Sovereign', an: 'Unseeing Gaze', ty: 'DARK' },
        { layer: 7, n: 'Eighth Layer Dragon', an: 'Final Breath', ty: 'ENERGY' },
      ],
    },
    // Floor 99 Random Boon Event table (all boons revive & full-heal the party before Floor 100).
    // partyBoost holds shares, like upgrade above; {atk} {def} {hp} in desc become the rolled amounts.
    boons: [
      {
        id: 'titans_ascension', icon: '⚡', name: "Titan's Ascension", tag: 'PARTY SURGE',
        desc: 'Full party revival & heal, plus +{atk} ATK, +{def} DEF, and +{hp} MAX HP to every active fighter.',
        partyBoost: { atk: 0.12, def: 0.12, hp: 0.12 }, gold: 150, levels: 0, gearKind: null,
      },
      {
        id: 'singularity_crown', icon: '👑', name: 'Crown of the Singularity', tag: 'MYTHIC TITLE',
        desc: 'Full party revival & heal, +{atk} ATK, +{def} DEF & +{hp} MAX HP for everyone, +250g, and an Abyss relic title.',
        partyBoost: { atk: 0.1, def: 0.1, hp: 0.1 }, gold: 250, levels: 0, gearKind: 'title',
      },
      {
        id: 'astral_arsenal', icon: '🦾', name: 'Astral Arsenal', tag: 'MYTHIC ARM',
        desc: 'Full party revival & heal, +{atk} ATK, +{def} DEF & +{hp} MAX HP for everyone, and an Abyss relic move.',
        partyBoost: { atk: 0.16, def: 0.07, hp: 0.08 }, gold: 120, levels: 0, gearKind: 'arm',
      },
      {
        id: 'leviathan_pact', icon: '🐉', name: "Leviathan's Pact", tag: 'MYTHIC SUMMON',
        desc: 'Full party revival & heal, +{atk} ATK, +{def} DEF & +{hp} MAX HP for everyone, and an Abyss relic summon.',
        partyBoost: { atk: 0.1, def: 0.13, hp: 0.14 }, gold: 120, levels: 0, gearKind: 'pet',
      },
      {
        id: 'chrono_surge', icon: '⏳', name: 'Chrono-Surge', tag: '+5 LEVELS',
        desc: 'Full party revival & heal, +5 Levels to every party fighter, plus +{atk} ATK, +{def} DEF & +{hp} MAX HP.',
        partyBoost: { atk: 0.07, def: 0.07, hp: 0.07 }, gold: 180, levels: 5, gearKind: null,
      },
      {
        id: 'void_overdrive', icon: '🔥', name: 'Void Overdrive', tag: 'GLASS CANNON',
        desc: 'Full party revival & heal, +{atk} ATK, +{def} DEF & +{hp} MAX HP across the party, plus +300g.',
        partyBoost: { atk: 0.2, def: 0.08, hp: 0.1 }, gold: 300, levels: 0, gearKind: null,
      },
    ],
    minigame: {
      games: ['timing', 'shells'],
      rewards: [
        { tier: 0, label: 'Nice Try', gold: 14, heal: 0, boost: false },
        { tier: 1, label: 'Solid Win!', gold: 36, heal: 0.35, boost: false },
        { tier: 2, label: 'Jackpot!', gold: 65, heal: 0, boost: true },
      ],
    },
    shrine: {
      bloodHpShare: 0.25, bloodAtk: 0.14, bloodDef: 0.1, // shares, like upgrade above
      tributeGold: 30, tributeHp: 0.14,
    },
    find: {
      goldBase: 28, goldPerDepth: 4, elixirHeal: 0.5, elixirGold: 15, salvageGold: 30,
    },
    summonSkipGold: 15,
    layouts: ['hall', 'pillars', 'alcoves', 'split', 'rubble'],
    // Layer 1's 3 iconic sub-strata (4 stops each -> Floors 1-12) read by AVAbyss.zoneOf and paintAbyssCanvas.
    zones: [
      { id: 'ruin', name: 'Ruin Shaft', from: 0, to: 3, desc: 'Warm-up fights, early builds, and first mystery rolls.' },
      { id: 'crystal', name: 'Crystal Cavern', from: 4, to: 7, desc: 'Tougher packs, Elites, trials, and key gear upgrades.' },
      { id: 'rift', name: 'Rift Core', from: 8, to: 11, desc: 'High-stakes encounters leading to the Floor 12 Boss.' },
    ],
    sprites: { coin: 'ui_coin', skull: 'ui_skull', crown: 'ui_crown', flag: 'ui_flag', portal: 'lm_portal', chestOpen: 'o_chest_open' }, // atlas keys read by js/abyss_view.js
    kinds: {
      fight: { name: 'Fight', short: 'Fight', cta: 'Fight floor', icon: '⚔️', sprite: 'cls_SWORDSMAN', line: 'Random fighters hold this stop.', guide: '1–3 foes at floor level. Win for gold, XP, and a 4-choice loot pick.' },
      elite: { name: 'Elite fight', short: 'Elite', cta: 'Elite fight', icon: '💀', sprite: 'ui_skull', line: 'A harder pack. Better loot if you win.', guide: 'Harder foes with higher HP and bigger gold & loot payouts.' },
      shop: { name: 'Shop', short: 'Shop', cta: 'Open shop', icon: '🛒', sprite: 'npc_merchant', line: 'Spend run gold on healing, upgrades or a swap.', guide: 'Spend run gold on full-party healing, permanent stat boosts, or replacement gear.' },
      rest: { name: 'Rest', short: 'Rest', cta: 'Rest at camp', icon: '🛏️', sprite: 'f_fireplace', line: 'A quiet camp. Heal the party once.', guide: 'Safe campfire that restores your whole party to full HP once.' },
      recruit: { name: 'Recruit', short: 'Ally', cta: 'Meet ally', icon: '🙋', sprite: 'rec_kaede', line: 'A fighter will join, or replace someone.', guide: 'Add a rolled ally (up to 3 active). If full, swap out a recruited ally; your ★ starter stays locked.' },
      loot: { name: 'Collectible', short: 'Chest', cta: 'Open chest', icon: '🎁', sprite: 'o_chest', line: 'A cache. Take one piece and replace what you wear.', guide: 'Free Abyssal Cache: pick 1 of 4 rewards (Title, Arm, Summon, or stat boost) with no fight.' },
      summon: { name: 'Summon Shrine', short: 'Summon', cta: 'Visit shrine', icon: '🐉', sprite: 'ui_flag', line: 'Three spirits answer. Bind one summon to a fighter.', guide: 'Roll 3 Abyss summons and bind one to any party fighter (replaces current summon), or pass for gold.' },
      find: { name: 'Item Found', short: 'Find', cta: 'Inspect find', icon: '💎', sprite: 'ui_coin', line: 'Something glints in the rubble.', guide: 'Uncover a hidden gold vein, healing elixir, permanent stat crystal, or lost gear piece (equip or salvage).' },
      minigame: { name: 'Trial Mini-Game', short: 'Game', cta: 'Play trial', icon: '🎲', sprite: 'cls_TACTICIAN', line: 'Play a quick arcade trial to earn rewards.', guide: 'Win Crystal Stop or Rift Shells to earn gold, party healing, and permanent stat boosts!' },
      shrine: { name: 'Abyssal Altar', short: 'Altar', cta: 'Approach altar', icon: '🔥', sprite: 'lm_portal', line: 'Trade HP or gold for forbidden power.', guide: 'Offer HP for a big ATK/DEF surge, pay gold for a full heal + Max HP boost, or walk away safely.' },
      boon: { name: 'Heal & Boon', short: 'Boon', cta: 'Heal & Boon', icon: '✦', sprite: 'ui_crown', line: 'Midpoint sanctuary: full party revive, heal, and a random Mythic Boon.', guide: 'Final Layer midpoint sanctuary (Floors 97 & 99): revives & full-heals your party and rolls a massive random Boon!' },
      boss: { name: 'Boss', short: 'Boss', cta: 'Face boss', icon: '👑', sprite: 'ui_crown', line: 'A guardian wielding full boss fight mechanics.', guide: 'Boss showdown with active Boss Tactics. Defeat each 12th-floor boss to earn completion awards and descend deeper!' },
    },
    guide: {
      stopsOrder: ['fight', 'elite', 'shop', 'rest', 'recruit', 'loot', 'summon', 'find', 'minigame', 'shrine', 'boss'],
      rules: [
        { icon: '🗺️', title: '12-Stop Descent', text: 'Three strata of 4 stops each. Floor 1 opens with a Fight, and Floor 12 is the Boss. Roll each small diamond once between floors. Spend gems in Pacts before locking in a champion.' },
        { icon: '🎲', title: 'Predetermined & "?" Mystery Stops', text: 'Some stops show their icon ahead of time, while Mystery "?" stops roll live in front of you when you step on them — turning into ambush fights, Shops, Rests, Recruits, Summons, Item Finds, Altars, or Mini-Games.' },
        { icon: '🔒', title: 'Draft, Lock-In & Swaps', text: 'Pick 1 of 3 rolled Lv 5 champions. New Titles, Arms, and Summons replace worn gear, and HP carries between stops. Lower strata unveil as you clear Floors 4 and 8.' },
        { icon: '🔭', title: 'Scout, Zoom & Party Check', text: 'Use Full map / Zoom in to inspect the chasm, tap any revealed stop to scout it, and tap the center PARTY button anytime to inspect your fighters. Your adventure save is untouched.' },
      ],
      deepRules: [
        { icon: '🕳️', title: '8 Layers · 94 Numbered Stops', text: 'Floor 12 was only Layer 1! Eight distinct Abyssal layers plunge to Floor 94, each with new chasm art, growing eldritch monsters, and deeper darkness.' },
        { icon: '🕯️', title: 'Encroaching Darkness', text: 'Every layer dims the chasm further until Layer 8 (The Unseeing Maw) shrouds everything outside your token location in pitch black.' },
        { icon: '👑', title: 'Boss Fight Mechanics Every 12 Floors', text: 'Every 12th floor (12, 24, 36, 48, 60, 72, 84, 96) plus Floors 94, 98, and 100 command real Boss Tactics — check the pre-battle card before striking.' },
        { icon: '🏆', title: 'Layer Completion Awards', text: 'Clearing a layer boss grants a gold bounty, full party recovery, permanent party stat blessings, and a bonus Abyssal Cache pick.' },
      ],
    },
    words: {
      title: 'The Abyss',
      blurb: 'Play this instead of New Game. Pick one of three rolled champions — you are locked in until you win or fall. Your adventure save stays as it is.',
      replace: 'Start a new descent? The saved run will be replaced. Your adventure stays as it is.',
      pickTitle: 'Choose hero',
      descend: 'Lock in & descend',
      reroll: 'Reroll build',
      continue: 'Continue descent',
      fresh: 'New descent',
      leave: 'Leave',
      abandon: 'Quit run',
      retreat: 'Retreat to the room? You keep your wounds and get no rewards. The fight starts over when you return.',
      quitTitle: 'Quit this run?',
      quitAsk: 'End this Abyss descent now? Your current run will be cleared and your adventure save stays untouched.',
      keepGoing: 'Keep going',
      fullMap: 'Full map',
      zoomIn: 'Zoom in',
      mouth: 'Start',
      bottom: 'Boss',
      here: 'You are here',
      go: 'Tap here',
      tap: 'Tap',
    },
  };

  const NAMES = {
    ABYSS,
    TITLE_SCREEN, WORLD_HUD, WORLD_WEATHER, MENU_PANELS, START_CARDS, LOOK_CARDS, SETTINGS_BOARD, UNIVERSE_SELECT, universeName, universeWorld, universeColors,
    SHINOBI: {
      signals: { 3: ['titles','Copy Ninja'], 5: ['pets','Aoda'] },
      quiet: 0.18, loud: 0.06, backupHP: 0.3,
      arms: ['128 palms', 'Air Current Wild Dance', 'Adamantine Sealing Chains'],
      prizes: { lowmoss: [['titles','Genin']], bellcourt: [['titles','Jonin']], inkwell: [['pets','Akamaru']],
        watchbell: [['titles','Anbu']], quietground: [['pets','Gamabunta']], echovault: [['titles','Hokage']] }
    },
    QUICK_MOVE, MUSIC, GRAPHICS, UI_LAYOUT, BATTLE_FORMATS, FOCUS_RULES, RESOLVE_RULES, DIGIVOLUTION, HIDDEN_UNIVERSES, CARD_UNLOCKS, cardAvailable, cardFindable, cardKey, REGION_FOES, cardRoamsRegion, DEATH_REAP, BURN_END, AI, ENCOUNTERS, MAP_MEMORY, STACK_ELEMENTS, AFFINITY, COST, SIEGELING, NEW_TRAITS, MAX_STAMINA, FOCUS_THRESHOLD, FOCUS_RECOVERY, UNBOUND, BLITZ_MAX, RESOLVE_STAMINA, RESOLVE_UNLOCK, ENGAGEMENT, MIN_DAMAGE, LEVEL_GAP, EARLY_BATTLE, ZONE_SCALE, WIN_SPIN,
    LIFE_STEAL, PREMADE_LEVEL, SLOT_UNLOCK, TRAIN_UNLOCK, SLOT_ORDER, SLOT_LABEL, SLOT_COLOR, ELEMENTS, PLAYABLE_ELEMENTS, STARTER_ELEMENTS, TALISMAN_PRICE, MOVE_ARMS, ECONOMY, WILDLIFE, FIELD, MINING, TOOLS, FIELD_ITEMS, BIOMES, GROWTH, MOVE_TREES, SUBCLASS_SPRITES, NON_MAGIC, PROTECTION_EMOJI,
    WIND, RECKLESS, GUIDE_START, GUIDE_BATTLE_SHORT, STUDIO_EASE, TUTORIAL, enhancerWords, enhancerTag, enhancerDoes, BATTLE_RULES, RUN, TURN_TIMELINE, TURN_SKIPS, GUIDE_CODEX, MOVE_NAMES, CLASS_MOVE_NAMES, HIDDEN_ARMS, ENHANCERS, ENHANCER_NAMES, CLASS_ENHANCER_NAMES, COMMON_ENHANCERS, CLASS_ENHANCERS, ENHANCER_MASTERY, CLASSES, SUMMONER_FAMILIAR, TACTICIAN_STRATEGY, classValues, tierForLevel,
    baseStats, moveAP, RECRUITS, SUMMON_MIX, PREMADES, premadeRecruits, premadeWorldIds, unboundName, REGIONS, MECHANICS, MISSIONS, FX, SUMMON_LOOKS,
  };
  root.AVData = NAMES;
})(typeof window !== 'undefined' ? window : globalThis);
