# World Bible: The Shattered Crown

> **Status: proposal.** This describes an original setting that could replace the anime and other
> licensed names in the card database. Nothing in the game uses it yet. Card numbers (stats, move
> power, elements, affinities, trait mechanics) stay as they are. Only names, flavour and grouping
> change. Mechanics marked *(proposed)* do not exist in the code yet.

## Contents
1. [Tone](#1-tone)
2. [The core idea](#2-the-core-idea)
3. [History](#3-history)
4. [The map](#4-the-map)
5. [Regions and cultures](#5-regions-and-cultures)
6. [Arts (universe traits)](#6-arts-universe-traits)
7. [Shared threads](#7-shared-threads)
8. [Characters](#8-characters)
9. [Gear: Echoes, Names and the Bound](#9-gear-echoes-names-and-the-bound)
10. [Arm durability: Clarity (proposed)](#10-arm-durability-clarity-proposed)
11. [Game systems in lore](#11-game-systems-in-lore)
12. [Naming](#12-naming)
13. [Sample renames](#13-sample-renames)
14. [Implementation notes](#14-implementation-notes)

---

## 1. Tone

- **The world is dark fantasy.** Power has a price. The old order was rotten. The thing that threatens everyone came out of a murder that was also a liberation.
- **Each region shows a different side of that darkness.** Some regions are bleak, some are gothic, some satirical, and one is mostly swashbuckling. The variety keeps the game from being grim all the time.
- **Hope is local.** Guilds, crews, squads, masters and students, beast and keeper. People are decent to each other in spite of the world, not because of it.

## 2. The core idea

### Resonance
When the Crown shattered, its light soaked into the land, the beasts and the bloodlines. That light is **Resonance**.

- **There is one power.** Ninja breath-thread, guild magic, grudge energy and licensed gifts are different cultures' names for the same thing.
- **Elements are colours.** A fighter's element is the colour Resonance takes inside them.

### The Toll
**Resonance always takes something.** Drawing on it hollows a person out a little each time.

- **Overdrawing makes Riftspawn.** People and beasts who draw too much become **Riftspawn**, the world's standard enemies.
- **Awakening is the dangerous moment.** Every Art's peak (Resolve) is also where fighters lose themselves.
- **Heroes and monsters differ only by degree.** A soldier in Colossus Form becomes the kind of thing they were fighting.

### Resonance remembers
Anything done with enough force leaves an imprint in Resonance, called an **Echo**. Echoes explain how fighters learn techniques, gain protections and fight the dead (see [section 9](#9-gear-echoes-names-and-the-bound)).

### Names have power
The Hollow King's power came from his title: the Crown was his Name made into an object. After the Shattering, **every title holds a small piece of that authority**. When the world knows you by a Name, Resonance obeys it.

## 3. History

1. **The Age of the Crown.** The **Hollow King** wore a crown that pulled all Resonance into himself. The land withered while his court of gods grew fat.
2. **The Shattering.** Seven of his own knights broke the Crown. Its light scattered and the **Rift** opened where the King died. The seven were cursed for it, and their heirs still carry the curse (the **Seven Penances**).
3. **The Rise of the Schools.** Each culture learned to draw on the scattered light in its own way. Those ways became the **Arts**.
4. **Now.** The Rift is spreading. In every region a **Crownseeker** gathers shard-power to reforge the Crown, and each is sure they'd use it better than the King did.

## 4. The map

- **One continent with the Rift at its centre.** Regions sit in rings around it.
- **Strength rises toward the centre.** The closer to the Rift, the stronger and stranger Resonance becomes. Card tiers follow this: low tiers on the outer edge, tiers 9–10 near the Rift.
- **The Free Seas wrap the coasts** and connect regions that don't share a border.
- The current overworld biomes (Wildwood March, Azure Littoral, Cinder Crown, Gravewind Reach and the centre map) can be placed inside these regions later. This file doesn't move any tiles.

```
                 Crown Kingdoms (west)
                        |
   Wilds (outer) — Ramparts — Ashlands — THE RIFT — Threshold — Clanlands (east)
                        |
                 Iron Cities (south)

          (Free Seas around all coasts)
```

## 5. Regions and cultures

Every current universe becomes a **culture** inside a region. Card counts are from `js/vs_data.js`.

| Region | Tone | Cultures (current universe → culture) |
|---|---|---|
| **The Rift** (centre) | Cosmic horror | Crown Rift Slayers, Crown Rift Awakening, Unbound: names kept |
| **The Ashlands** (inner ring) | Bleak, mournful | Souls (121) → **The Ashen Reach** · Overlord (25) → **The Tomb Dominion** · God of War (22) → **The Fallen Pantheon** |
| **The Threshold** | Gothic horror, noir | Bleach (117) → **The Pale Wardens** · Jujutsu Kaisen (60) → **The Hollow Wards** · YuYu Hakusho (26) → **The Underpass** · Soul Eater (29) → **The Wielder Academy** · Death Note (26) → **The Ledger** · Chainsawman (28) → **The Pact Market** |
| **The Ramparts** | Grim military, siege | Attack on Titan (36) → **The Last Ramparts** · League of Legends (65) → **The Bastion Fronts** |
| **The Clanlands** (east) | Tragic honour | Naruto (102) → **The Veiled Provinces** · Demon Slayer (43) → **The Lantern Road** · Dragon Ball Z (70) → **The Ascendant Steppe** |
| **The Crown Kingdoms** (west) | Courtly intrigue, faded chivalry | Black Clover (51) → **Tomeborne Kingdom** · Fairy Tail (57) → **The Guildlands** · 7ds (48) → **The Seven Penances** · Fate (42) → **The Heir War** · Full Metal Alchemist (36) → **The Transmuted Republic** |
| **The Iron Cities** (south) | Industrial grime, satire | My Hero Academia (70) → **Brightline City** · One Punch Man (62) → **Hazard Metro** · Solo Leveling (47) → **The Gatehunter Bureau** · Persona (46) → **The Mirrorward** · Eminence in Shadow (15) and Katekyo Hitman Reborn (1) → **The Shade Court** |
| **The Free Seas** | Swashbuckling, the lightest region | One Piece (120) → **The Tidewake Isles** |
| **The Wilds** (outer ring) | Primal wonder and danger | Pokémon (167) → **The Wildbloom** · Digimon (28) → **The Signal Verge** · Slime (26) → **The Reborn March** |

### Region notes

**The Rift.** Raw Resonance where the Hollow King died. Reality comes apart here. It holds the endgame, the Echo Spire and the Gatewardens' oldest posts.

**The Ashlands.** The corpse of the old empire.
- *Ashen Reach:* knights who won't stay dead, keeping oaths to a throne that no longer exists.
- *Tomb Dominion:* an undead sovereign ruling the empire's bones, with the best order in the world.
- *Fallen Pantheon:* the King's court of gods, now starving.
- **Bright side:** loyalty that outlives death.

**The Threshold.** The Rift wore the wall between life and death thin.
- *Pale Wardens:* afterlife wardens whose named blades wake.
- *Hollow Wards:* exorcists fighting grudges that take shape.
- *Underpass:* spirit detectives in a city with a back door to the dead.
- *Wielder Academy:* partners who become each other's weapons.
- *Ledger:* a cursed book that names who dies next.
- *Pact Market:* a city where everyone trades with fiends.
- **Bright side:** thankless people doing the work anyway.

**The Ramparts.** Fortress-states that hold the Rift back.
- *Last Ramparts:* a walled people whose greatest soldiers become colossi.
- *Bastion Fronts:* rival citadels that fight each other when the Rift lets them.
- **Bright side:** comradeship in the trenches.

**The Clanlands.** Honour, debt and sacrifice.
- *Veiled Provinces:* shadow clans who sealed a beast-god, the **Tenfold Husk**, into their own bloodlines.
- *Lantern Road:* hunters who keep the night roads lit against fiends.
- *Ascendant Steppe:* martial pilgrims climbing toward the sky.
- **Bright side:** masters and students, sacrifice that means something.

**The Crown Kingdoms.** Monarchies built on the King's bones.
- *Tomeborne Kingdom:* knights bound to grimoires.
- *Guildlands:* rival mage guilds.
- *Seven Penances:* heirs of the knights who broke the Crown, hunted and cursed.
- *Heir War:* legends of history summoned and bound to contractors.
- *Transmuted Republic:* a breakaway alchemist state that learned the price of power the hard way.
- **Bright side:** the guilds are found family, the warmest place in the world.

**The Iron Cities.** Modern technology, old hunger.
- *Brightline City:* gifted people licensed and ranked like products.
- *Hazard Metro:* a hero agency that rates threats by how many people they kill.
- *Gatehunter Bureau:* hunters who profit from the Rift.
- *Mirrorward:* dreamers who summon their inner mask.
- *Shade Court:* a secret society convinced it's in a story.
- **Bright side:** heroes who mean it despite the system.

**The Free Seas.** Corsairs between the continent's coasts.
- *Tidewake Isles:* crews diving for drowned shards, free of every crown.
- **Bright side:** freedom. This is the player's breather region.

**The Wilds.** Where Resonance went into beasts.
- *Wildbloom:* beasts that molt into new forms as they grow.
- *Signal Verge:* echo-beasts made of the memories of the dead.
- *Reborn March:* the one beast nation, made of souls that died and came back as monsters.
- **Bright side:** the bond between a beast and its keeper.

## 6. Arts (universe traits)

**The trait field becomes the fighter's Art**, their culture's way of using Resonance. Every Art follows the same three beats, which match the battle engine:

| Engine term | In-world meaning |
|---|---|
| **Focus** | Gathering Resonance |
| **Block** | Holding it in |
| **Resolve** | The Art's **Awakening**: letting it all out. Powerful and dangerous |

Mechanics in `js/traits.js` stay the same. Only the display names change. The words to avoid are the most recognisable licensed terms (Domain Expansion, Haki, Gigantamax, Pentakill, Shikai, Plus Ultra and similar).

| Culture | Current trait | Art |
|---|---|---|
| The Wildbloom | Evolution · Mega · Gigantamax | **Molt · Greatmolt · Titanbloom** |
| The Ashen Reach | Combo Recognition · Second Phase | **Pattern Reading · Second Rising** |
| The Tidewake Isles | Haki | **Stormheart: Weathersense · Ironhull · Crownwind** |
| The Pale Wardens | Spiritual Pressure · Shikai | **Soul Pressure · First Waking** |
| The Veiled Provinces | Substitution · Hashirama Cells · Chakra Control | **Husk Swap · Rootgraft · Thread Control** |
| Brightline City | Quirk Awakening · Plus Ultra | **Surge · Beyond Limit** |
| The Ascendant Steppe | Final Stand · Saiyan Energy | **Last Stand · Inner Flame** |
| The Bastion Fronts | Turret Shot · Pentakill | **Tower Volley · Rampage** |
| Hazard Metro | Heroes & Monsters | **Rank & Threat** |
| The Hollow Wards | Cursed Energy · Domain Expansion | **Grudge Energy · Sanctum Unfolding** |
| The Guildlands | Unison Raid · Concentration | **Bond Burst · Concentration** |
| Tomeborne Kingdom | Grimoire · Mana Zone | **Grimoire · Mana Tide** |
| The Seven Penances | Increase Power Level · Power of Friendship | **Rising Power · Oath of Fellowship** |
| The Gatehunter Bureau | Ruler's Authority | **Sovereign's Decree** |
| The Mirrorward | Summon Persona · Summon Blitz | **Call the Mask · Mask Blitz** |
| The Lantern Road | Total Concentration Breathing · Constant | **Kindled Breath · Steadfast** |
| The Heir War | Command Seal | **Binding Sigil** |
| The Transmuted Republic | Equivalent Exchange · Philosopher's Stone | **Fair Trade · Crimson Stone** |
| The Last Ramparts | Rally · Titan Mode | **Rally · Colossus Form** |
| The Wielder Academy | Feint Attack · Meister | **Feint · Wielder** |
| The Signal Verge | Digivolve · Mega Digivolution | **Upload · Overclock** |
| The Pact Market | Fearful · Contracts · Devilization | **Fearless · Pacts · Fiendshift** |
| The Reborn March | Skill Evolution · Gift · Beelzebub | **Skill Growth · Boon · Devourer** |
| The Ledger | Scheduled Death · Shinigami Eyes | **Appointed Hour · Reaper's Sight** |
| The Underpass | Energy Resolved · Meditation | **Spirit Resolve · Meditation** |
| The Tomb Dominion | Fear · Fear Aura | **Dread · Dread Aura** |
| The Fallen Pantheon | Blood Orb · Ascension | **Blood Ember · Apotheosis** |
| The Shade Court | (none yet) | (to design) |
| Crown Rift Awakening | Blood Awakening | Blood Awakening (kept) |

## 7. Shared threads

These keep the regions feeling like one world.

- **Riftspawn appear everywhere,** with regional variants (Ashen, Tidal, Hollow, Lantern…). Most generated enemy types belong to this family.
- **Factions that cross borders:**
  - **The Gatewardens:** Rift hunters recruited from every region. Their lodges are the Guild Halls.
  - **The Ledger Cult:** spreads outward from the Threshold, recruiting people who want to be written in.
  - **The Crownseekers:** one in every region, all chasing the same goal. They are the regional bosses.
- **NPCs who travel.** A Free Seas corsair turns up in the Ramparts, and a Clanlands exile teaches in the Crown Kingdoms.
- **One timeline.** Every region's boss is a piece of the same history.
- **One root language** for names (see [section 12](#12-naming)).

## 8. Characters

The card rarity field `d` already sorts cards into three levels.

| Level | Cards | Role |
|---|---|---|
| **Generated enemy types** | DUNGEON (596) | Recurring species and units. Stats and moves become an **archetype**; names are generated from the region's naming rules plus an epithet. Elites get a personal name ("Korvath, Riftbound Warblade"). Evolution lines share a family name (Blinkmoth → Elder Blinkmoth). |
| **Named recurring NPCs** | TALES (408), SCENARIO (304) | Hand-written names. The cast that appears across quests and regions. |
| **Legends** | DESTINY (204), BOSS (104), RAID (34) | Each region's headline figures: Crownseekers, rivals and protagonists. |

**One NPC, several forms.** Many cards are the same person in different forms (for example, a young, an older and a transformed version). Merge each group into one NPC with named forms: "Kael Varro", "Kael Varro, Ten Winters On", "The Varro Colossus".

**Skins (6)** become cosmetic forms of an existing NPC.

## 9. Gear: Echoes, Names and the Bound

The player and party members grow through three kinds of gear. All three come out of the core rules.

### Arms are Echoes
| Game system | In-world name | Lore |
|---|---|---|
| Attack arms (Basic, Special, Ultimate) | **Echo-arms** | Weapons, scrolls, masks, bones or relics holding a technique's Echo. Wield one long enough and you learn it (teaching an arm's move). |
| Protection arms (Shield, Barrier, Parry, Siphon, Ultimax, Mana) | **Ward-arms** | Echoes of someone's will to *endure*. A Barrier is a dead guardian's last refusal, and it still holds. |
| Scrolls from enemies | **Torn Echoes** | Pieces of a fallen fighter's technique. This is why foes can teach moves outside your element. |
| Dojo training | **Lineage teaching** | A living master passes on an Echo directly. Safer, and it costs gold. |
| Level-up moves | **Your own Echoes** | Your own techniques settling into you as you grow. |

**Carrying someone else's Echo means carrying some of them:** habits, memories, sometimes their last moment. Hold too many and the Toll hollows you. This explains the game's existing limits:

- **Four moves:** about as many Echoes a person can hold before forgetting their own name.
- **One arm:** a relic's Echo takes over your hands; two would fight each other.
- **Move customisation from Lv 5:** before that you're too new to Resonance to hold another's Echo safely.

**Element and region matter.** Arms of your element sit easily; other elements are harder. Arms keep their region (a lantern-blade and a licensed gauntlet feel different with the same numbers), which is why level-ups favour your own region and travel unlocks new techniques.

### Titles are Names
- **A title is a small crown.** When the world knows you by a Name, Resonance obeys it, and that's the title's passive.
- **Names are earned by deeds.** This matches the unlock counters in the data: tales completed, damage dealt, damage taken, healing done, dungeons run. People start calling you by a Name, and one day Resonance answers to it.
- **One title at a time.** You can answer to only one Name. Carrying many at once is what made the Hollow King hollow.
- **Boss titles.** Defeating a Crownseeker means taking their Name. Collect enough and you're doing what the King did. Party members notice, and a future ending could turn on it.
- **Party members earn Names too,** so each companion's story shows in what the world calls them.

Each region has its own authority that grants Names:

| Region | Who names you | Example Names |
|---|---|---|
| Crown Kingdoms | Guilds and royal heralds | Knight of the Ashen Rose |
| Ramparts | War commendations | Wallbreaker · Last of the Ninth Cohort |
| Threshold | The Ledger writes you in | Marked Twice · Unwritten |
| Clanlands | Clan elders, the lantern roads | Ninth Lantern · Debt-Keeper |
| Iron Cities | The licensing bureau | Rank-C Gifted · Threat-Class: Calamity |
| Free Seas | Taverns and bounty posters | Sawjaw · The Drowned Saint |
| Ashlands | The dead | Oathkept · She Who Did Not Kneel |
| Wilds | The beasts | Packfriend · Molt-Witness |

### Summons are the Bound
Summons are pacts, and each region binds something different:
- **Wilds:** beast companions.
- **Threshold:** fiends who take payment.
- **Iron Cities:** dream-masks.
- **Clanlands:** fragments of the **Tenfold Husk**. The tailed-beast summons become Husk-Shards, so collecting them quietly works toward the Clanlands boss.

Resolve grants a summon charge because at the moment of Awakening the pact can be called on.

## 10. Arm durability: Clarity (proposed)

> Not in the code yet. The numbers are a starting point for tuning.

### Lore
- **An Echo fades every time it's spent.** Durability is the arm's **Clarity**.
- **At 0 an arm goes Silent but isn't destroyed.** It's an empty relic that can be rekindled. Collections stay intact.
- **Arms from your own Art wear more slowly.** An Echo from your own school recognises your Resonance and flows along paths it knows. A foreign Echo grinds against you.

### Restoring Clarity
- **Rekindling (main loop).** An **Echo-wright** at any Gatewarden lodge restores Clarity for **gold and Shardglass**. Shardglass drops from Riftspawn, because they are overdrawn Resonance and killing them releases it.
- **Merging duplicates.** Feeding a copy of the same arm into it restores Clarity, since two Echoes of one technique reinforce each other. Duplicate drops get a use.
- **Regional shrines.** Each region's shrine rekindles only arms of that region's Art, free or cheaply. A reason to revisit cleared areas.
- **Bleeding the Echo (optional).** Away from any lodge, restore an arm by paying the Toll: lost max HP until you rest.

### Rules
- **Attack arm:** one use each time its boosted or granted move is used in battle.
- **Protection arm:** one use per battle in which it activates.
- **Teaching an arm's move costs 50% of its max Clarity.** A taught move is yours and never wears. That makes a real choice: keep using the relic, or learn from it.
- **Wear applies after the battle.** The engine counts uses during the fight and subtracts at the end, so arms never break mid-battle.

| Tuning value | Start |
|---|---|
| Max Clarity by arm source (`d`) | DUNGEON 60 · TALES 80 · SCENARIO 100 · DESTINY 120 · BOSS / RAID 150 |
| Starter gear | Never wears |
| Wear per use | 4 |
| Wear when the arm's Art matches the fighter's | 2 |
| Teaching cost | 50% of max |
| Rekindle cost | Gold + Shardglass per point, scaled by arm tier |

At these values a Dungeon arm lasts 15 uses, or 30 for a matching Art.

## 11. Game systems in lore

| Current | Lore version |
|---|---|
| Universe | Culture (within a region) |
| Universe trait | Art |
| Class | Calling (Swordsman, Tank, Mage… names can stay) |
| Element | The colour of a fighter's Resonance |
| Guild Hall | Gatewarden lodge |
| Abyss Tower (100 floors) | **The Echo Spire**: a tower down into the Rift where Echoes of dead champions keep fighting. Each floor's reward is their Echo, Name and Bound |
| Crown Rifts (27 bosses) | Wounds in the world where Crownseekers gather shard-power |
| Starter / Stock / Chick | **Unnamed** (no title) / **Plain Ward** / **Hatchling** |
| Generic wild enemies | Riftspawn and regional beasts |

## 12. Naming

### The Old Crown tongue
Every region builds names from the same roots, so the continent sounds related without sounding the same.

| Root | Meaning | Root | Meaning |
|---|---|---|---|
| vael | light | hol | hollow |
| mor | death | ard | fire |
| sere | blood | varr | wall |
| ith | breath | nym | dream, mask |
| dren | deep, sea | ul | beast |
| kast | iron, stone | cyr | crown |

### Regional habits
| Region | Pattern | Examples |
|---|---|---|
| Ashlands | Titles more than names | the Pale Warden · Brannoch the Unbowed |
| Threshold | Formal titles and ranks | Inspector Hale Morrow · Sereth the Ninefold |
| Ramparts | Name + family name, military rank | Captain Isra Dane · Kael Varro |
| Clanlands | Given name + clan or lantern epithet | Sister Ilsa of the Lantern House |
| Crown Kingdoms | Given name + house | Corin Vael · Talis Ardmere |
| Iron Cities | Ordinary name + licensed alias | (name) "Gorgemask" |
| Free Seas | Nicknames | Brann "Sawjaw" Mor |
| Wilds | Compound beast names | Blinkmoth · Emberling · Endecho |

### Move vocabulary (starter set)
Move names are built from region words by **element** and **slot**. Basic moves use plain verbs, Specials use a named technique, Ultimates use a grand noun.

| Region | Basic words | Special words | Ultimate words |
|---|---|---|---|
| Ashlands | Thrust, Cut, Slam | Oath, Pact, Cinder | Pyre, Last Rite, Requiem |
| Threshold | Lash, Touch, Shot | Grudge, Verdict, Pact | Sanctum, Appointed Hour, Ledger |
| Ramparts | Strike, Hookline, Volley | Rally, Breach, Charge | Earthfall, Razing, Colossus |
| Clanlands | Cut, Palm, Thread | Lantern, Seal, Husk | Black Moon, Tenfold, Ascent |
| Crown Kingdoms | Gale, Edge, Spark | Tome, Sylph, Penance | Last Sun, Crownfall, Westwind |
| Iron Cities | Jab, Burst, Slam | Surge, Rank, Mask | Beyond Limit, Calamity, Decree |
| Free Seas | Dart, Cleave, Shot | Reef, Squall, Boarding | Drowning Court, Maelstrom |
| Wilds | Sting, Bite, Flicker | Molt, Thorn, Echo | Titanbloom, Sundermind, Fate's End |

Element words (any region): FIRE ard / ember / cinder · WATER dren / tide / brine · DARK hol / moon / void · LIGHT vael / dawn · DEATH mor / end / rite · BLEED sere / red / scale · PSYCHIC mind / thought · WIND gale / zephyr · EARTH kast / stone · ICE frost / rime · ELECTRIC storm / spark · POISON rot / miasma · LIFE mend / bloom · TIME hour / unwinding · ENERGY surge / zenith · RECKLESS fury / razing · GUN shot / pistol · PHYSICAL blow / strike.

## 13. Sample renames

Stats and move power are unchanged. Moves are written as *Name (power, ELEMENT)*.

### Named NPCs and Legends
| Current card | New | Region | Moves |
|---|---|---|---|
| Eren Jaeger (t4) | **Kael Varro** | Ramparts | Hookline Slash (98, BLEED) · Crossing Cut (227, BLEED) · Colossus Fist (325, RECKLESS) |
| Future Eren (t6) | **Kael Varro, Ten Winters On** | Ramparts | Feral Strike (113, DARK) · Unwinding Rush (263, TIME) · The Razing (375, RECKLESS) |
| Attack Titan (t9) | **The Varro Colossus** | Ramparts | Crushing Blow (135, PHYSICAL) · Earthfall (315, RECKLESS) · Devour (450, DEATH) |
| Captain Levi (t9) | **Captain Isra Dane** | Ramparts | Blinkstep (135, TIME) · Captain's Due (315, ENERGY) · Gyre of Blades (450, BLEED) |
| Meliodas (t7) | **Corin Vael, the Wrath-Bearer** | Crown Kingdoms | Hiltbreak (120, DARK) · Ashvane, the Mercy Blade (280, LIFE) · Wrathborn (400, DARK) |
| Escanor (t9) | **Solmund, the Pride-Bearer** | Crown Kingdoms | Noon-Edge (100, BLEED) · Zenith Spear (300, ENERGY) · The Last Sun (500, FIRE) |
| Asta (t4) | **Wren Ashgrave** | Crown Kingdoms | Hollow Gale (98, DARK) · Nullfall (227, DARK) · Severance (325, DARK) |
| Yuno (t5) | **Talis Ardmere** | Crown Kingdoms | Spire Gale (105, WIND) · Sylph Tempest (245, WIND) · Breath of the Westwind (350, WIND) |
| Aoi Kanzaki (t5) | **Sister Ilsa of the Lantern House** | Clanlands | Lantern Cut (105, BLEED) · Mending Hand (245, LIFE) · Unbroken Heart (350, LIFE) |
| Choso (t7) | **Sereth the Ninefold** | Threshold | Bloodweave (120, BLEED) · Red Nova (280, BLEED) · Crimson Scale (400, BLEED) |
| Aizawa Shuichi (t2) | **Inspector Hale Morrow** | Threshold | Hard Questioning (83, PHYSICAL) · Service Pistol (193, GUN) · Last Warning (275, GUN) |
| Aarlong (t3) | **Brann "Sawjaw" Mor** | Free Seas | Reefdart Volley (90, WATER) · Sawtooth Cleave (210, PHYSICAL) · Drowning Court (300, WATER) |
| Brain Unglaus (t2) | **Brannoch the Unbowed** | Ashlands | Fourfold Light (150, PHYSICAL) · Flashstep (200, PHYSICAL) · Sixfold Light (200, PHYSICAL) |

### Bosses
| Current card | New | Region | Moves |
|---|---|---|---|
| 10 Tails (t10) | **The Tenfold Husk** | Clanlands | Husk-Arm Grasp (143, PHYSICAL) · Sealbreak Tremor (333, RECKLESS) · Black Moon Maw (475, DARK) |
| Abyss Watchers (t8) | **Wardens of the Sunken Pact** | Ashlands | Pact Thrust (128, PHYSICAL) · Wolfstride Cut (298, BLEED) · Cinder Oath (425, FIRE) |

### Recurring enemy types
| Current card | New | Region | Moves |
|---|---|---|---|
| Abra (t4) | **Blinkmoth** | Wilds | Mindsting (98, PSYCHIC) · Flicker (227, PSYCHIC) · Thoughtburn (325, PSYCHIC) |
| Alakazam (t8) | **Elder Blinkmoth** | Wilds | Unravel (128, PSYCHIC) · Thoughtburn (298, PSYCHIC) · Sundermind (425, PSYCHIC) |
| Aatrox (t5) | **Riftbound Warblade** | Ramparts | Blood Tithe (50, LIFE) · Darkening Edge (346, DARK) · Wallbreaker (349, DEATH) |
| Daki (t6) | **Silk Fiend** | Clanlands | Sash Lash (113, BLEED) · Sash Pierce (263, BLEED) · Eightfold Binding (375, BLEED) |
| Cursed Naoya (t7) | **Grudgeborn Heir** | Threshold | Grudge Lash (120, DARK) · Quickened Blow (280, DARK) · Sanctum: The Frozen Hour (400, DARK) |
| Bat Devil (t2) | **Wingdread** | Threshold | Bite (83, DARK) · Wingbeat (193, WIND) · Skyfall (275, WIND) |
| Abaddon (t8) | **Gorgemask** | Iron Cities | Ruin Slam (128, PHYSICAL) · Rotdream (298, POISON) · Miasma Breath (425, POISON) |
| Armageddemon (t7) | **Endecho** | Wilds | Devouring Echo (60, DEATH) · Full Unravelling (300, DARK) · Fate's End (440, DARK) |

### Gear
| Current | New | Notes |
|---|---|---|
| Arm "Full Power Energy Wave" (Ultimate 400, ENERGY) | **Steppe-Breaker Wave** | Echo held in a pilgrim's prayer beads |
| Arm "Deadly Sentencing" (Special 298, DARK) | **Ledger's Verdict** | A torn page from the Ledger |
| Title "Blaze Dragon Lord" (Destruction +10; 1 tale completed) | **Ardwyrm-Named** | Reborn March |
| Title "Chimera Lord" (Divinity; 10,000 tale damage) | **Many-Bodied** | Reborn March |
| Summon "1 Tails" (18, ENERGY) | **First Husk-Shard** | Clanlands |

## 14. Implementation notes

How to apply this without breaking the [Godot portability rules](../CLAUDE.md):

- **Rename map as data.** `js/vs_data.js` is generated by `tools/build_vs_data.py`. Add a mapping file (for example `tools/rename_map.json`) with old name → new ID, name, region, culture and move names, and apply it in the build script. Content stays in data tables that Godot can import.
- **Stable IDs first.** Cards, arms, titles and summons are keyed by name (`n`) today. Give them IDs before renaming, then add a `migrate()` step that maps saved old names to the new IDs.
- **Trait keys.** `TRAITS` in `js/traits.js` is keyed by universe name. Change the keys to culture IDs in the same pass; the hook logic doesn't change.
- **Generated names must be reproducible.** Build enemy and move names from the vocabulary tables using a seed taken from the card's index, through the engine's RNG helpers, never `Math.random()`.
- **Clarity (if built).** Pure engine function (for example `AVEngine.armWear`) that reports `armWear` / `armSilenced` events. Owned arms gain an integer `clarity`; `migrate()` gives existing arms full Clarity; tuning numbers live in `js/data.js`. Wear is applied after battle, so `tools/simulate.js` results don't change.
- **Starter character cards.** The eight premade fighters in `js/data.js` currently list a universe too; give them a culture from section 5.
