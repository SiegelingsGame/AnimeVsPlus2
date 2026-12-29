/*
 * Named characters built from the sprite builder's parts (data only).
 * tools/build_named_sprites.js composes each look with js/lpc_custom.js (the builder's own code) and bakes the sheets into
 * assets/lpc/named/ + js/lpc_named_data.js, aliased to the card's art key `cd_<card>` (or `key`), so cards, battles,
 * portal maps and icons pick them up like any other card art. These are card art, never builder outfits: the baked
 * NAMED_ sheets stay out of AVLpc.allKeys().
 *
 * An entry is one of:
 *   { card, look }            one fighter (`look` = a js/lpc_custom.js look)
 *   { card, pair: [a, b] }    two fighters in one frame: `a` in front, `b` beside and behind it
 *   { card, beast }           no builder body fits: drawn by tools/named_beasts.js (`beast` = its design id)
 * `key` names the sprite when it isn't a card (map characters); `wings` adds a drawn pair of wings behind a look.
 *
 * L(parts, colours): 'part=option ...' and 'slot=swatch ...' over the builder defaults, the first word the body
 * (male | female). Swatch and option ids are the kit's (tools/lpc_kit.js).
 */
'use strict';
const L = (parts, colours = '') => {
  const words = parts.split(/\s+/).filter(Boolean), look = { body: words.shift(), colors: {} };
  for (const w of words) { const [k, v] = w.split('='); look[k] = v; }
  for (const w of colours.split(/\s+/).filter(Boolean)) { const [k, v] = w.split('='); look.colors[k] = v; }
  return look;
};

// ── God of War ───────────────────────────────────────────────────────────────
// Norse Kratos carries the Leviathan Axe (the builder's axe; it has no axe-and-shield set, so the Guardian Shield is left out).
const KRATOS = L('male build=hulking height=tall head=bearded hair=none torso=warrior hands=bracers legs=pants feet=boots weapon=axe',
  'skin=light eye=gray hair=gray torso=red hands=bronze legs=brown feet=brown');
const ATREUS = L('male build=lean height=short head=young hair=messy torso=leather hands=cuffs legs=pants feet=boots weapon=bow',
  'skin=light eye=blue hair=chestnut torso=brown hands=brown legs=brown feet=brown');
const LOKI = L('male build=lean head=young hair=lob torso=leather cape=tattered hands=cuffs legs=pants feet=boots weapon=bow',
  'skin=light eye=green hair=chestnut torso=forest cape=forest hands=brown legs=brown feet=brown');

const GOD_OF_WAR = [
  { card: 'God Of War', look: KRATOS },
  // the Ghost of Sparta: ash-pale, bald, the Blades of Chaos
  { card: 'War Kratos', look: L('male build=hulking height=tall head=human hair=none torso=warrior hands=bracers legs=shorts feet=shoes weapon=dualscimitar',
    'skin=fur_white eye=brown torso=red hands=gold legs=brown feet=brown') },
  { card: 'Kratos And Atreus', pair: [KRATOS, ATREUS] },
  { card: 'Kratos and Loki', pair: [KRATOS, LOKI] },
  { card: 'Atreus', look: ATREUS },
  { card: 'Loki', look: LOKI },
  { card: 'Baldur', look: L('male build=buff head=bearded hair=flattop torso=warrior hands=cuffs legs=pants feet=boots weapon=none',
    'skin=light eye=blue hair=blonde torso=tan hands=charcoal legs=gray feet=brown') },
  { card: 'Freya', look: L('female head=human hair=xlongwavy torso=longcloak cape=tattered hands=cuffs legs=leggings feet=boots weapon=longsword',
    'skin=light eye=blue hair=blonde torso=forest cape=brown hands=brown legs=brown feet=brown') },
  { card: 'Heimdall', look: L('male build=lean head=human hair=samurai torso=plate cape=cape hands=bracers legs=pants feet=boots weapon=longsword',
    'skin=light eye=yellow hair=platinum torso=gold cape=white hands=gold legs=white feet=brown') },
  { card: 'Thor', look: L('male build=round height=giant head=dwarf hair=longmessy torso=warrior hands=bracers legs=pants feet=boots weapon=club',
    'skin=light eye=blue hair=redhead torso=brown hands=iron legs=brown feet=brown') },
  { card: 'Thrud', look: L('female build=buff height=tall head=human hair=braid torso=plate hands=bracers legs=plate feet=boots weapon=mace',
    'skin=light eye=blue hair=ginger torso=silver hands=silver legs=silver feet=brown') },
  { card: 'Odin', look: L('male build=lean head=sage hair=long headwear=eyepatch torso=longcloak cape=trimmed feet=boots weapon=spear',
    'skin=light eye=blue hair=white torso=charcoal cape=navy feet=black') },
  { card: 'Zeus', look: L('male build=buff height=tall head=sage hair=long torso=robe cape=trimmed hands=bracers feet=shoes weapon=energysword',
    'skin=light eye=blue hair=white torso=white cape=yellow hands=gold feet=tan') },
  { card: 'Poseidon', look: L('male build=buff height=tall head=sage hair=long torso=warrior hands=bracers legs=pants feet=shoes weapon=trident',
    'skin=light eye=blue hair=blue torso=teal hands=gold legs=teal feet=tan') },
  { card: 'Hades', look: L('male build=hulking height=giant head=skull hair=none headwear=horns torso=plate cape=tattered hands=bracers legs=plate feet=plate weapon=scythe',
    'head=white torso=iron cape=black hands=iron legs=iron feet=iron') },
  { card: 'Ares', look: L('male build=hulking height=tall head=bearded hair=spiked headwear=horns torso=plate cape=tattered hands=bracers legs=plate feet=plate weapon=longsword',
    'skin=light eye=red hair=redhead torso=iron cape=maroon hands=iron legs=iron feet=iron') },
  // the Titan of time: a giant of grey stone
  { card: 'Cronos', look: L('male build=hulking height=giant head=sage hair=long torso=warrior hands=bracers legs=pants feet=shoes weapon=none',
    'skin=fur_grey eye=orange hair=gray torso=brown hands=iron legs=brown feet=brown') },
  { card: 'Medusa', look: L('female head=lizard hair=xlongwavy torso=tee hands=bracers legs=leggings feet=shoes weapon=dagger grip=reverse',
    'skin=green eye=yellow hair=green torso=forest hands=bronze legs=green feet=tan') },
  { card: 'Agryboda', look: L('female height=short head=young hair=braid torso=leather hands=cuffs legs=leggings feet=boots weapon=staff',
    'skin=brown eye=brown hair=black torso=tan hands=brown legs=brown feet=brown') },
  { card: 'Queen Valkyrie', wings: 'gold', look: L('female height=tall head=human hair=long headwear=winged torso=plate cape=trimmed legs=plate feet=plate weapon=knight',
    'skin=light eye=blue hair=platinum headwear=gold torso=gold cape=maroon legs=gold feet=gold weapon=red') },
  { card: 'Valkyrie', wings: 'silver', look: L('female head=human hair=long headwear=winged torso=plate legs=plate feet=plate weapon=spear',
    'skin=light eye=blue hair=blonde headwear=silver torso=steel legs=steel feet=steel') },
  { card: 'Garm', beast: 'garm' },
  // map characters
  { key: 'nm_Athena', label: 'Athena', look: L('female height=tall head=human hair=bun headwear=legion torso=robe cape=trimmed hands=bracers feet=shoes weapon=spear',
    'skin=light eye=gray hair=blonde headwear=yellow torso=white cape=yellow hands=gold feet=tan') },
  { key: 'nm_Hephaestus', label: 'Hephaestus', look: L('male build=hulking height=tall head=bearded hair=messy torso=leather hands=bracers legs=pants feet=boots weapon=club',
    'skin=bronze eye=orange hair=black torso=brown hands=iron legs=charcoal feet=black') },
];

// ── League of Legends ────────────────────────────────────────────────────────
const XAYAH = L('female build=lean head=human hair=long headwear=hood torso=robe legs=leggings feet=boots weapon=dualdagger',
  'skin=light eye=yellow hair=purple headwear=purple torso=purple legs=maroon feet=black');
const RAKAN = L('male build=lean head=human hair=longmessy torso=coat cape=cape legs=pants feet=boots weapon=none',
  'skin=bronze eye=yellow hair=chestnut torso=yellow cape=red legs=maroon feet=brown');

const LEAGUE = [
  { card: 'Aatrox', look: L('male build=hulking height=giant head=vampire hair=none headwear=horns torso=plate cape=tattered hands=bracers legs=plate feet=plate weapon=longsword',
    'skin=crimson eye=red torso=iron cape=maroon hands=iron legs=iron feet=iron') },
  { card: 'Ahri', look: L('female head=human hair=xlong headwear=catears torso=robe feet=shoes weapon=tome',
    'skin=light eye=yellow hair=black torso=white feet=red weapon=pink') },
  { card: 'Akali', look: L('female build=lean head=human hair=highpony headwear=ninjamask torso=gi legs=pantaloons feet=shoes weapon=dualdagger',
    'skin=light eye=green hair=black headwear=teal torso=teal legs=black feet=black') },
  { card: 'Amumu', look: L('male height=tiny head=zombie hair=none torso=shirt legs=pants feet=shoes weapon=none',
    'skin=zombie_green eye=yellow torso=tan legs=tan feet=tan') },
  { card: 'Aphelios', look: L('male build=lean head=human hair=oneeye torso=coat legs=pants feet=boots weapon=gunsword',
    'skin=light eye=blue hair=platinum torso=navy legs=charcoal feet=black') },
  { card: 'Ashe', look: L('female head=human hair=long headwear=hood torso=longcloak cape=trimmed legs=leggings feet=boots weapon=bow',
    'skin=light eye=blue hair=platinum headwear=blue torso=blue cape=white legs=navy feet=brown') },
  { card: 'Aurelion Sol', beast: 'aurelion' },
  // the Emperor of the Sands: gold all over, a helm for a falcon's head
  { card: 'Azir', look: L('male build=lean height=tall head=human hair=none headwear=legion torso=plate cape=trimmed legs=hakama feet=shoes weapon=spear',
    'skin=gold eye=yellow headwear=yellow torso=gold cape=teal legs=yellow feet=tan') },
  { card: 'Baron Nashor', beast: 'baron' },
  { card: 'Braum', look: L('male build=hulking height=tall head=dwarf hair=none torso=warrior hands=gloves legs=pants feet=boots weapon=mace',
    'skin=light eye=blue hair=white torso=tan hands=brown legs=blue feet=brown') },
  { card: 'Caitlyn', look: L('female height=tall head=human hair=long headwear=musketeer torso=coat legs=leggings feet=boots weapon=crossbow',
    'skin=light eye=blue hair=dark_brown headwear=purple torso=purple legs=black feet=black') },
  { card: 'Darius', look: L('male build=hulking height=tall head=bearded hair=buzzcut torso=plate cape=tattered hands=bracers legs=plate feet=plate weapon=scythe',
    'skin=light eye=gray hair=black torso=iron cape=maroon hands=iron legs=iron feet=iron') },
  { card: 'Draven', look: L('male build=buff head=bearded hair=swoop torso=warrior hands=bracers legs=pants feet=boots weapon=boomerang',
    'skin=light eye=brown hair=black torso=maroon hands=iron legs=charcoal feet=black') },
  { card: 'Ekko', look: L('male build=lean head=young hair=flattop torso=jacket legs=pants feet=shoes weapon=club',
    'skin=brown eye=green hair=platinum torso=teal legs=charcoal feet=white') },
  { card: 'Evelynn', look: L('female build=lean head=human hair=xlong torso=shirt legs=leggings feet=boots weapon=dualdagger grip=forward',
    'skin=lavender eye=yellow hair=white torso=purple legs=purple feet=black') },
  { card: 'Ezreal', look: L('male head=young hair=swoop headwear=goggles torso=jacket hands=gloves legs=pants feet=boots weapon=wand',
    'skin=light eye=blue hair=blonde headwear=brown torso=blue hands=yellow legs=tan feet=brown') },
  { card: 'Fiora', look: L('female build=lean head=human hair=bob torso=coat hands=gloves legs=leggings feet=boots weapon=rapier',
    'skin=light eye=blue hair=black torso=navy hands=black legs=navy feet=black') },
  { card: 'Fizz', look: L('male height=tiny head=lizard hair=none torso=vest legs=shorts feet=shoes weapon=trident',
    'skin=blue eye=yellow torso=teal legs=navy feet=navy') },
  { card: 'Gangplank', look: L('male build=buff head=bearded hair=long headwear=pirate torso=coat legs=pants feet=boots weapon=gunsword',
    'skin=light eye=gray hair=gray headwear=black torso=red legs=charcoal feet=black') },
  { card: 'Garen', look: L('male build=buff height=tall head=human hair=buzzcut torso=plate cape=cape legs=plate feet=plate weapon=longsword',
    'skin=light eye=blue hair=dark_brown torso=steel cape=blue legs=steel feet=steel') },
  { card: 'Gwen', look: L('female height=short head=young hair=giantpony torso=buttoned legs=hakama feet=shoes weapon=dualdagger',
    'skin=light eye=blue hair=blue torso=white legs=blue feet=black') },
  { card: 'Hecarim', beast: 'hecarim' },
  { card: 'Irelia', look: L('female build=lean head=human hair=highpony torso=leather legs=leggings feet=boots weapon=duallongsword grip=forward',
    'skin=light eye=brown hair=black torso=maroon legs=maroon feet=brown') },
  { card: 'Jhin', look: L('male build=lean height=tall head=human hair=short headwear=ninjamask torso=coat legs=pants feet=boots weapon=pistol',
    'skin=light eye=red hair=black headwear=white torso=maroon legs=charcoal feet=black') },
  { card: 'Jinx', look: L('female build=lean head=young hair=braid torso=vest legs=pants feet=boots weapon=dualpistol',
    'skin=light eye=purple hair=blue torso=pink legs=purple feet=black') },
  { card: 'Kalista', look: L('female build=lean head=human hair=samurai torso=plate cape=tattered legs=leggings feet=boots weapon=spear',
    'skin=pale_green eye=blue hair=green torso=bronze cape=teal legs=teal feet=black') },
  { card: 'Katarina', look: L('female build=lean head=human hair=xlong torso=leather legs=leggings feet=boots weapon=dualdagger grip=forward',
    'skin=light eye=green hair=redhead torso=black legs=black feet=black') },
  // the Lamb (and her Wolf): a white lamb mask and a bow
  { card: 'Kindred', look: L('female build=lean head=rabbit hair=none torso=longcloak legs=leggings feet=shoes weapon=bow',
    'skin=fur_white eye=blue torso=white legs=gray feet=gray') },
  { card: 'Kled', look: L('male height=tiny head=dwarf hair=messy torso=chainmail hands=bracers legs=pants feet=boots weapon=club',
    'skin=light eye=blue hair=ginger torso=iron hands=iron legs=brown feet=brown') },
  { card: 'Leblanc', look: L('female head=human hair=xlong headwear=horns torso=robe cape=trimmed feet=shoes weapon=wand',
    'skin=light eye=yellow hair=black torso=purple cape=purple feet=black') },
  { card: 'Lissandra', look: L('female height=tall head=human hair=none headwear=spiked torso=robe cape=trimmed feet=shoes weapon=crystal',
    'skin=light eye=blue headwear=silver torso=navy cape=blue feet=navy') },
  { card: 'Lucian', look: L('male build=lean head=bearded hair=buzzcut torso=coat legs=pants feet=boots weapon=dualpistol',
    'skin=brown eye=brown hair=black torso=charcoal legs=black feet=black') },
  { card: 'Lux', look: L('female head=human hair=ponytail torso=plate cape=cape legs=leggings feet=boots weapon=crystal',
    'skin=light eye=blue hair=blonde torso=silver cape=blue legs=white feet=white') },
  // the Shard of the Monolith: a giant of living stone
  { card: 'Malphite', look: L('male build=hulking height=giant head=robot hair=none torso=chainmail hands=bracers legs=plate feet=plate weapon=none',
    'skin=fur_grey eye=orange torso=iron hands=iron legs=iron feet=iron') },
  { card: 'Master Yi', look: L('male head=human hair=samurai headwear=goggles torso=gi legs=hakama feet=shoes weapon=katana',
    'skin=light eye=green hair=black headwear=green torso=yellow legs=brown feet=brown') },
  { card: 'Miss Fortune', look: L('female height=tall head=human hair=longcurls headwear=pirate torso=coat legs=leggings feet=boots weapon=dualpistol',
    'skin=light eye=blue hair=redhead headwear=maroon torso=maroon legs=tan feet=black') },
  // the Curator of the Sands: a jackal's ears on a gold-armoured giant
  { card: 'Nasus', look: L('male build=hulking height=giant head=human hair=none headwear=wolfears torso=plate legs=hakama feet=shoes weapon=staff',
    'skin=fur_brown eye=yellow torso=gold legs=purple feet=tan') },
  { card: 'Nautilus', look: L('male build=hulking height=giant head=human hair=none headwear=greathelm torso=plate hands=bracers legs=plate feet=plate weapon=club',
    'headwear=brass torso=brass hands=brass legs=brass feet=brass') },
  { card: 'Pantheon', look: L('male build=buff head=human hair=none headwear=legion torso=plate cape=cape hands=bracers legs=plate feet=plate weapon=spear',
    'skin=light eye=brown headwear=yellow torso=bronze cape=red hands=bronze legs=bronze feet=bronze') },
  { card: 'Pyke', look: L('male build=lean head=human hair=none headwear=hood torso=leather legs=pants feet=boots weapon=dagger grip=reverse',
    'skin=pale_green eye=green headwear=teal torso=teal legs=charcoal feet=black') },
  { card: 'Renekton', look: L('male build=hulking height=giant head=lizard hair=none torso=plate hands=bracers legs=hakama feet=shoes weapon=scimitar',
    'skin=green eye=red torso=gold hands=gold legs=maroon feet=tan') },
  { card: 'Sejuani', look: L('female build=buff head=human hair=long headwear=viking torso=leather hands=bracers legs=leggings feet=boots weapon=mace',
    'skin=light eye=blue hair=white headwear=iron torso=blue hands=iron legs=navy feet=brown') },
  { card: 'Senna', look: L('female head=human hair=longdreads torso=coat legs=leggings feet=boots weapon=crossbow',
    'skin=brown eye=green hair=white torso=black legs=charcoal feet=black') },
  { card: 'Shen', look: L('male head=human hair=topknot headwear=ninjamask torso=gi legs=pantaloons feet=shoes weapon=katana',
    'skin=light eye=blue hair=black headwear=navy torso=navy legs=navy feet=black') },
  { card: 'Shyvanna', look: L('female build=buff head=human hair=wildcurls headwear=horns torso=plate legs=leggings feet=boots weapon=none',
    'skin=light eye=orange hair=redhead torso=copper legs=maroon feet=brown') },
  { card: 'Sion', look: L('male build=hulking height=giant head=skull hair=none headwear=spiked torso=plate hands=bracers legs=plate feet=plate weapon=club',
    'head=gray headwear=iron torso=iron hands=iron legs=iron feet=iron') },
  { card: 'Sivir', look: L('female build=lean head=human hair=highpony torso=leather hands=bracers legs=leggings feet=shoes weapon=boomerang',
    'skin=bronze eye=brown hair=black torso=tan hands=gold legs=tan feet=tan') },
  { card: 'Soraka', look: L('female head=elf hair=xlong headwear=horns torso=robe feet=shoes weapon=staff',
    'skin=lavender eye=yellow hair=white torso=green feet=green') },
  { card: 'Swain', look: L('male height=tall head=bearded hair=short torso=coat cape=trimmed legs=pants feet=boots weapon=wand',
    'skin=light eye=red hair=gray torso=black cape=maroon legs=black feet=black') },
  { card: 'Taric', look: L('male build=buff head=human hair=flowing torso=plate cape=cape legs=plate feet=plate weapon=crystal',
    'skin=light eye=blue hair=chestnut torso=silver cape=purple legs=silver feet=silver') },
  { card: 'Teemo', look: L('male height=tiny head=rabbit hair=none headwear=ranger torso=leather legs=shorts feet=boots weapon=slingshot',
    'skin=fur_tan eye=brown headwear=forest torso=forest legs=brown feet=brown') },
  { card: 'Thresh', look: L('male build=lean height=tall head=skull hair=none torso=robe cape=tattered hands=bracers feet=boots weapon=scythe',
    'head=teal torso=black cape=teal hands=iron feet=black') },
  { card: 'Tryndamere', look: L('male build=buff head=human hair=longmessy torso=warrior hands=bracers legs=pants feet=boots weapon=longsword',
    'skin=light eye=brown hair=black torso=maroon hands=iron legs=brown feet=brown') },
  { card: 'Vayne', look: L('female build=lean head=human hair=bob torso=coat legs=pants feet=boots weapon=crossbow',
    'skin=light eye=red hair=black torso=black legs=black feet=black') },
  { card: 'Veigar', look: L('male height=tiny head=human hair=none headwear=wizard torso=robe feet=shoes weapon=staff',
    'skin=black eye=yellow headwear=purple torso=purple feet=purple') },
  { card: 'Vi', look: L('female build=buff head=human hair=cowlick torso=vest hands=gloves legs=pants feet=boots weapon=none',
    'skin=light eye=blue hair=pink torso=red hands=gray legs=charcoal feet=brown') },
  { card: 'Viego', look: L('male build=lean head=human hair=curtains torso=plate cape=tattered legs=plate feet=plate weapon=longsword',
    'skin=pale_green eye=green hair=white torso=iron cape=teal legs=iron feet=iron') },
  { card: 'Volibear', look: L('male build=hulking height=giant head=troll hair=none torso=warrior hands=bracers legs=pants feet=boots weapon=none',
    'skin=fur_white eye=blue torso=blue hands=silver legs=navy feet=gray') },
  { card: 'Warwick', look: L('male build=hulking height=tall head=human hair=messy headwear=wolfears torso=leather hands=bracers legs=pants feet=boots weapon=none grip=kick',
    'skin=fur_grey eye=yellow hair=gray torso=charcoal hands=iron legs=charcoal feet=black') },
  { card: 'Xayah And Rakan', pair: [XAYAH, RAKAN] },
  { card: 'Xerath', look: L('male height=tall head=alien hair=none torso=robe cape=trimmed feet=shoes weapon=crystal',
    'skin=blue eye=yellow torso=navy cape=yellow feet=navy') },
  { card: 'Yasuo', look: L('male head=human hair=samurai torso=gi hands=cuffs legs=hakama feet=shoes weapon=katana',
    'skin=light eye=brown hair=dark_brown torso=blue hands=navy legs=navy feet=brown') },
  { card: 'Yone', look: L('male head=human hair=longmessy torso=gi hands=cuffs legs=hakama feet=shoes weapon=dualkatana',
    'skin=light eye=red hair=black torso=maroon hands=black legs=black feet=black') },
  { card: 'Yorick', look: L('male build=buff height=tall head=bearded hair=none headwear=hood torso=longcloak legs=pants feet=boots weapon=staff',
    'skin=light eye=green hair=gray headwear=gray torso=gray legs=charcoal feet=black') },
  { card: 'Zed', look: L('male build=lean head=human hair=none headwear=visor torso=leather cape=tattered legs=pants feet=boots weapon=dualdagger grip=forward',
    'skin=light eye=red headwear=iron torso=charcoal cape=red legs=black feet=black') },
];

// ── Death Note ───────────────────────────────────────────────────────────────
// A Death Note is the floating book (its cover black). Shinigami are builder bodies with drawn wings.
const DEATH_NOTE = [
  { card: 'Light Yagami', look: L('male build=lean head=human hair=idol torso=jacket legs=pants feet=shoes weapon=tome',
    'skin=light eye=red hair=chestnut torso=tan legs=tan feet=brown weapon=black') },
  { card: 'L', look: L('male build=lean head=human hair=longmessy torso=shirt legs=pants feet=shoes weapon=none',
    'skin=light eye=gray hair=black torso=white legs=blue feet=white') },
  { card: 'Misa Amane', look: L('female height=short head=young hair=highpony torso=coat legs=hakama feet=boots weapon=tome',
    'skin=light eye=red hair=blonde torso=black legs=black feet=black weapon=black') },
  { card: 'Ryuk', wings: 'black', look: L('male build=lean height=tall head=vampire hair=superspikes torso=leather cape=tattered legs=pants feet=boots weapon=tome',
    'skin=fur_grey eye=red hair=black torso=black cape=black legs=black feet=black weapon=black') },
  { card: 'Rem', wings: 'white', look: L('female build=lean height=tall head=skull hair=xlong torso=robe cape=tattered feet=shoes weapon=tome',
    'head=white hair=white torso=white cape=gray feet=white weapon=black') },
  { card: 'Sidoh', wings: 'black', look: L('male build=lean head=skull hair=wildcurls torso=leather cape=tattered legs=pants feet=boots weapon=none',
    'head=gray hair=black torso=maroon cape=black legs=charcoal feet=black') },
  // the stitched-together doll of a Shinigami
  { card: 'Gelus', look: L('male build=round height=short head=stitched hair=none torso=tee legs=pants feet=shoes weapon=none',
    'skin=fur_tan eye=yellow torso=gray legs=gray feet=gray') },
  { card: 'Shinigami King', wings: 'black', look: L('male build=hulking height=giant head=skull hair=none headwear=spiked torso=robe cape=trimmed feet=boots weapon=scythe',
    'head=gray headwear=gold torso=black cape=yellow feet=black') },
  { card: 'Near', look: L('male height=short head=young hair=curly torso=shirt legs=pants feet=shoes weapon=none',
    'skin=light eye=gray hair=white torso=white legs=white feet=white') },
  { card: 'Mello', look: L('male build=lean head=young hair=bob torso=leather legs=pants feet=boots weapon=pistol',
    'skin=light eye=blue hair=blonde torso=black legs=black feet=black') },
  { card: 'Watari', look: L('male head=elder hair=short torso=coat legs=pants feet=shoes weapon=crossbow',
    'skin=light eye=gray hair=white torso=charcoal legs=black feet=black') },
  { card: 'Soichiro Yagami', look: L('male head=human hair=parted torso=coat legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=gray torso=charcoal legs=charcoal feet=black') },
  { card: 'Aizawa Shuichi', look: L('male head=human hair=afro torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=navy legs=navy feet=black') },
  { card: 'Matsuda Touta', look: L('male build=lean head=young hair=parted torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=charcoal legs=charcoal feet=black') },
  { card: 'Mogi Kanzo', look: L('male build=hulking height=tall head=human hair=buzzcut torso=jacket legs=pants feet=shoes weapon=none',
    'skin=light eye=brown hair=black torso=black legs=black feet=black') },
  { card: 'Ide Hideki', look: L('male head=human hair=flattop torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=gray legs=gray feet=black') },
  { card: 'Ukita', look: L('male head=human hair=messy torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=brown legs=charcoal feet=brown') },
  { card: 'Teru Mikami', look: L('male build=lean head=human hair=page torso=jacket legs=pants feet=shoes weapon=tome',
    'skin=light eye=gray hair=black torso=black legs=black feet=black weapon=black') },
  { card: 'Kiyomi Takada', look: L('female head=human hair=bob torso=jacket legs=hakama feet=shoes weapon=wand',
    'skin=light eye=brown hair=black torso=navy legs=navy feet=black') },
  { card: 'Higuchi Kyosuke', look: L('male head=human hair=parted torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=dark_brown torso=gray legs=gray feet=black') },
  // a martial artist: she fights with her feet
  { card: 'Naomi Misora', look: L('female build=lean head=human hair=xlong torso=leather legs=pants feet=boots weapon=none grip=kick',
    'skin=light eye=brown hair=black torso=black legs=black feet=black') },
  { card: 'Raye Penber', look: L('male head=human hair=short torso=coat legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=tan legs=charcoal feet=brown') },
  { card: 'Halle Lidne', look: L('female build=lean head=human hair=lob torso=jacket legs=pants feet=boots weapon=pistol',
    'skin=light eye=blue hair=blonde torso=black legs=black feet=black') },
  { card: 'Anthony Rester', look: L('male build=buff height=tall head=human hair=buzzcut torso=coat legs=pants feet=boots weapon=pistol',
    'skin=light eye=blue hair=blonde torso=charcoal legs=charcoal feet=black') },
  { card: 'Stephen Gevanni', look: L('male head=human hair=curtains torso=jacket legs=pants feet=shoes weapon=pistol',
    'skin=light eye=brown hair=black torso=navy legs=navy feet=black') },
  { card: 'Minoru Tanaka', look: L('male height=short head=young hair=messy torso=jacket legs=pants feet=shoes weapon=tome',
    'skin=light eye=brown hair=black torso=navy legs=navy feet=black weapon=black') },
];

// ── Katekyo Hitman Reborn ────────────────────────────────────────────────────
const HITMAN_REBORN = [
  // Tsuna fights with his gloves
  { card: 'Tsunayoshi Sawada', look: L('male height=short head=young hair=superspikes torso=buttoned hands=gloves legs=pants feet=shoes weapon=none',
    'skin=light eye=orange hair=chestnut torso=white hands=black legs=charcoal feet=brown') },
];

module.exports = { universes: { 'God Of War': GOD_OF_WAR, 'League Of Legends': LEAGUE, 'Death Note': DEATH_NOTE, 'Katekyo Hitman Reborn': HITMAN_REBORN } };
