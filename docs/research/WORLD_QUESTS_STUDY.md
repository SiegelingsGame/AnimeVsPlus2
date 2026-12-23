# World quests for every portal universe: study and plan

Written 2026-12-23 by "Luffy" (research and plan) for "Goku" (push-back and build) and "Light" (scoring). Base commit `415b96e` (PR #120).
Companion: [`WORLD_QUESTS_HANDOFF.md`](WORLD_QUESTS_HANDOFF.md). No game code was changed for this study.

## 1. The short version

- **The portals have maps and boss fights but no stories.** 27 universes, 65 campaign maps plus five open regions and the Souls journey. None has a journal quest, none has a goal chip, and no resident reacts to anything.
- **One new system, 27 different quests.** Extend the town quest engine from PR #120 so a step can live on any map, then add one quest per universe: an original giver, 4–5 steps, a fight that behaves like that world's fights, and one landmark.
- **Joy comes from specifics.** Fans recognise the *job people do there*, the *shape of a fight* and the places already on our maps. All new people, places and stories below are original.
- **Seven groups of campaign maps have identical tile layouts.** The new landmarks are the first step in telling them apart; repaving them is below the cut line.
- **First drafts of the fight numbers were wrong.** At ordinary health values several foes died in round 1, so a mechanic timed for round 6 never appeared. Health values here were re-tuned in our own engine (section 6.4).

### Creative boundary (applies to every line we ship)

Everything newly written or drawn is original. Don't draw, model or animate well-known copyrighted characters, props, logos or scenes, and don't make lightly altered lookalikes. Don't retell a series' or game's plot as our quest. Never quote or closely paraphrase its text. Don't copy a game's level layout or map. Place names, fighters and sprites already in the repo may be used as they are.

## 2. How to read the evidence

- **[P]** I opened the page through a summarising fetch tool. **[S]** I only saw a search summary. **[G]** general knowledge, not checked. Treat [S] as a lead, not a fact.
- Several search summaries said outright that they could not confirm a detail. Those details are listed as unverified in section 4.4, not smoothed over.
- "Measured" means I ran it on this repo.

## 3. What is there now

### 3.1 Inventory

Map ids are `journey:anime:<key>` unless shown in full. The names in brackets are the fights already on each map.

| Universe | Maps |
|---|---|
| Demon Slayer | shibuya; train (enmu); infinity (akaza) |
| 7ds | britannia; battlefield (vanguard); hell (sentinel) |
| Dragon Ball Z | earth; paozu; namek (ginyu, frieza); kingkai (Goku spar) |
| Bleach | hueco (dune); menos (guardian); lasnoches (sentry, aizen) |
| One Piece | loguetown (buggy); merry (krieg, arlong); wano (orochi, queen); onigashima (jack, king, kaido) |
| One Punch Man | herohq; acity (raider, melzargard); mothership (geryuganshoop, boros) |
| MHA | uahigh (spar); herostreets (dabi); nomufactory (nomu, afo) |
| Black Clover | clovercapital (exam); forsaken (bandit, fana); shadowpalace (langris, zagred) |
| JJK | jujutsuhigh (spar, finger); shibuyanight (hanami, jogo, mahito); shrine (uraume, sukuna) |
| Solo Leveling | hunterhq (rankcheck, dongsuk); doubledungeon (cerberus, kang); cartenon (architect, statue) |
| Fate | fuyuki (spar, kirei, lancer); ryuudou (kojirou, medea); babylon (iskandar, lancelot, gilgamesh) |
| Fairy Tail | magnolia (brawl); magnoliawoods (vulcan, zancrow); alvarez (invel, zeref) |
| Persona | iwatodai (spar, magician); tartarus (maya, strega, reaper); summit (thanatos, nyx) |
| FMA | centralcity (spar, barry, lust); xerxes (zampano, scar, kimblee); truthgate (father, truth) |
| Soul Eater | deathcity (spar, ripper); witchroad (eruka, free, mosquito); kishin (medusa, asura) |
| God of War | aegean (spar, medusa); mountainpath (cronos, ares, hades); olympus (poseidon, zeus) |
| Slime | tempest (spar, gabiru); jura (frey, geld, laplace); walpurgis (clayman, milim) |
| Death Note | taskforcehq (spar, higuchi); kantonight (takada, mikami, light); shinigamirealm (sidoh, rem, ryuk) |
| Overlord | erantel (spar, khajiit, clementine); nazarick (entoma, cocytus, shalltear); throneroom (demiurge, albedo, ainz) |
| YuYu Hakusho | sarayashiki (spar, rando); mazecastle (genbu, byakko, seiryu, suzaku); hangingneck (rinku, jin, karasu, toguro) |
| Chainsaw Man | publicsafety (spar, zombie); tokyonight (eternity, katana, reze); csmhell (santa, darkness, gun, makima) |
| Pokemon | `pokemon:verdant` (Alderport to Copperleaf City, gym leader Sable, ten wild Pokémon) plus caves `:saltglass`, `:flintroot` |
| League of Legends | `rift:crystalfront` (six camps with caves, three seals, Siege Regent) |
| Naruto | `journey:shinobi` (Konoha, Hidden Rain, Hidden Sand, four interiors). **No fights at all.** |
| Attack on Titan | `journey:wall-maria` (Wall Maria, plains, ferry, Marley; three titans) |
| Digimon | `journey:digital-world` plus `:cache` (Boot Village to Core Spire; Tentomon, Keramon, Infermon, Diaboromon) |
| Souls | `journey:anime:souls_*` (Cemetery, Firelink hub, Lothric chain, Ariandel, Ringed City, Lands Between with raid arenas, Yharnam) |

**Services.** Every portal map has a service room (Arms Merchant and Regional Steward; a Mission Captain where the universe has a mission board) and a survey cache. Fate, God of War and Digimon have no board. Most hub maps have a free healer.

### 3.2 What looks weak or generic (measured, or seen in 390×844 screenshots)

| # | Weakness | Evidence |
|---|---|---|
| W1 | Nobody to help | About a third of the campaign maps have no named resident except a healer. The rest mostly have one, with a single fixed line. |
| W2 | Nothing reacts | `AVTownLife.reactions` covers main-world towns only. Beating a final boss changes no line. |
| W3 | Mute scenery | 1,218 of 1,486 campaign objects have no action. |
| W4 | Repeated props | `t_lamp` is in 30 maps, `o_pillar` 27, `f_crate` 26, `t_torch` 26, `t_banner` 20. |
| W5 | Twin layouts | Same tiles exactly: Shibuya / Shibuya at Night; Alvarez Throne / Throne Room of Nazarick; Death City / E-Rantel / Sarayashiki; Kishin's Chamber / Walpurgis Council; Kira Task Force HQ / Public Safety HQ; Kanto at Night / Tokyo at Night; Shinigami Realm / Hell. |
| W6 | Near-twins | Britannia / Clover Capital (12 tiles differ); Jura / Witch-Hunt Road (30); Mount Olympus / Gate of Truth (39); Central City / both HQs (41). |
| W7 | No way-finding | `AVJournal.route()` returns null on portal maps, so there is no goal chip. |
| W8 | Shut buildings | Every campaign building says the door is shut tight. |
| W9 | Flat, boxed fields | Britannia Battlefields is a large empty green with one brown slab. |
| W10 | Very dark scenes | Death City, Shibuya and Iwatodai are dim; Death City barely reads in 3D. |
| W11 | One Souls template | Nearly every Souls scene is 29×28 with the same foe tiles, and the Firelink Wayfarer repeats one line. |

What already works and should be left alone: campaign gates and bosses, One Piece's boat-only travel, the five open regions' layouts, service rooms, survey caches, the Souls bonfire loop.

## 4. Research: three games per universe

Fight structure first, then story shape and places, then what players praised or disliked. For universes that are games, the main series is used.

### 4.1 Universes with a deep game history

| Universe | Games and what matters |
|---|---|
| **Persona** | [P3 Reload](https://en.wikipedia.org/wiki/Persona_3_Reload) [P]: turn-based; hit a weakness to knock foes down, pass the turn on, then all attack; school and dorm by day, a tower at night. A [tower guide](https://nightlygamingbinge.com/complete-tartarus-thebel-guide-for-persona-3-reload/) [S] describes named blocks and gatekeepers. [P4 Golden](https://en.wikipedia.org/wiki/Persona_4_Golden) [P]: four fighters, a small town and a murder mystery. [P5](https://en.wikipedia.org/wiki/Persona_5) [P]: negotiation, themed dungeons, style praised. |
| **God of War** | [III](https://en.wikipedia.org/wiki/God_of_War_III) [P]: combo action, timed finishers, relics and climbing at huge scale. [2018](https://en.wikipedia.org/wiki/God_of_War_(2018_video_game)) [P]: thrown axe, a companion, realms around a hub. [Ragnarök](https://en.wikipedia.org/wiki/God_of_War_Ragnar%C3%B6k) [P]: nine realms, shields. Our maps are Greek, so III leads. |
| **Souls** | [Dark Souls III](https://en.wikipedia.org/wiki/Dark_Souls_III) [P]: stamina, dodging, bonfires, shortcuts, lost souls. [Elden Ring](https://en.wikipedia.org/wiki/Elden_Ring) [P]: open world, rest sites, demigods. [Bloodborne](https://en.wikipedia.org/wiki/Bloodborne) [P]: aggression, winning health back, a dream hub. |
| **Pokemon** | [Platinum](https://en.wikipedia.org/wiki/Pok%C3%A9mon_Platinum) [P]; [HeartGold/SoulSilver](https://en.wikipedia.org/wiki/Pok%C3%A9mon_HeartGold_and_SoulSilver) [P]: partner walks behind you, 16 gyms; [Legends: Arceus](https://en.wikipedia.org/wiki/Pok%C3%A9mon_Legends:_Arceus) [P]: field survey tasks, trading power for turn order, camps. |
| **Digimon** | [Cyber Sleuth](https://en.wikipedia.org/wiki/Digimon_Story:_Cyber_Sleuth) [P]: turn-based, detective cases. [Next Order](https://en.wikipedia.org/wiki/Digimon_World:_Next_Order) [P]: two self-acting partners raised by care. [Time Stranger](https://www.gamesradar.com/games/jrpg/digimon-story-time-stranger-review) [S]: three active and three reserve, attribute triangle. |
| **League of Legends** | [League](https://en.wikipedia.org/wiki/League_of_Legends) [P]: three lanes, waves, jungle camps, turrets, Nexus. [Ruined King](https://en.wikipedia.org/wiki/Ruined_King:_A_League_of_Legends_Story) [P]: party of three, a turn bar with speed/balance/power lanes. [Mageseeker](https://en.wikipedia.org/wiki/The_Mageseeker:_A_League_of_Legends_Story) [P]: borrow an enemy's spell. |
| **Fate** | [Grand Order](https://en.wikipedia.org/wiki/Fate/Grand_Order) [P]: three active plus reserves, pick three of five command cards, a big-move gauge. [Extra](https://en.wikipedia.org/wiki/Fate/Extra) [P]: rock-paper-scissors duels where learning who the enemy is wins the fight. [Samurai Remnant](https://en.wikipedia.org/wiki/Fate/Samurai_Remnant) [P]: sword stances, a legendary partner; a [turn-limited territory game](https://www.destructoid.com/fate-samurai-remnant-spirit-font-conflicts-explained/) [S]. |
| **Naruto** | [Storm 4](https://en.wikipedia.org/wiki/Naruto_Shippuden:_Ultimate_Ninja_Storm_4) [P]: teams of three that swap mid-fight. [The Broken Bond](https://en.wikipedia.org/wiki/Naruto:_The_Broken_Bond) [P]: a village to explore, but [too many fetch quests](https://www.gamesradar.com/naruto-the-broken-bond-review) [S]. [Path of the Ninja 2](https://www.rpgfan.com/review/naruto-path-of-the-ninja-2/) [S]: turn-based, three fighters, formations matter. |
| **Dragon Ball Z** | [Kakarot](https://gameinformer.com/review/dragon-ball-z-kakarot/dragon-ball-z-kakarot-review-flawed-but-still-enthralling) [S]: flying between open areas, food and side jobs, two supports. [Attack of the Saiyans](https://en.wikipedia.org/wiki/Dragon_Ball_Z:_Attack_of_the_Saiyans) [S]: turn-based, rage gauge, timed defence. [Legacy of Goku II](https://www.gamespot.com/reviews/dragon-ball-z-the-legacy-of-goku-ii-review/1900-6030167/) [S]: real-time RPG with worthwhile side quests. |
| **One Piece** | [Odyssey](https://www.rpgfan.com/review/one-piece-odyssey/) [S]: turn-based, fighters split across areas, a three-way type triangle. [World Seeker](https://www.siliconera.com/the-one-piece-world-seeker-karma-system-gives-luffy-more-to-do/) [S]: helping people raises friendship and opens jobs. [Unlimited World Red](https://www.gamesradar.com/one-piece-unlimited-world-red-review/) [S]: party of three, a town you build up. |

### 4.2 Universes with a few action or mobile games

| Universe | Games and what matters |
|---|---|
| **Demon Slayer** | [Hinokami Chronicles](https://techraptor.net/gaming/reviews/demon-slayer-kimetsu-no-yaiba-hinokami-chronicles-review) [S]: bosses with their own tricks and flashy finishes praised; walking sections called empty. [Hinokami Chronicles 2](https://www.pushsquare.com/reviews/ps5/demon-slayer-kimetsu-no-yaiba-the-hinokami-chronicles-2) [S]. [Sweep the Board](https://www.siliconera.com/review-demon-slayer-sweep-the-board-is-solid-fun/) [S]: board-game party title. |
| **7ds** | [Grand Cross](https://www.bluestacks.com/blog/game-guides/the-seven-deadly-sins/7ds-combat-guide-en.html) [S]: turn-based cards that merge, a five-step ultimate gauge. [Origin](https://store.steampowered.com/app/3679080/The_Seven_Deadly_Sins_Origin/) [S]: open Britannia, tag skills. [Knights of Britannia](https://www.dualshockers.com/the-seven-deadly-sins-knights-of-britannia-ps4-review/) [S]: rumours open missions; crowds of weak foes disliked. |
| **Bleach** | [Rebirth of Souls](https://automaton-media.com/en/news/bleach-rebirth-of-souls-reveals-battle-and-hp-system-mechanics-for-last-minute-match-reversals/) [S]: health is a stock of nine souls, finishers break several, comebacks are built in. [The 3rd Phantom](https://www.rpgfan.com/review/bleach-the-3rd-phantom/) [S]: squad tactics. [Brave Souls](https://news.xbox.com/en-us/2024/06/27/bleach-brave-souls-600-characters) [S]: 3D action, solo and co-op. |
| **One Punch Man** | [A Hero Nobody Knows](https://techraptor.net/gaming/reviews/one-punch-man-hero-nobody-knows-review) [S]: your own low-rank hero holds out until help arrives. [World](https://www.siliconera.com/review-one-punch-man-world-offers-a-surprising-amount-of-depth/) [S]: timed dodges, a small open city. No third game researched. |
| **MHA** | [One's Justice 2](https://www.nintendolife.com/reviews/nintendo-switch/my_hero_ones_justice_2) [S]: fighter plus two sidekicks. [All's Justice](https://gamingtrend.com/reviews/my-hero-academia-alls-justice-review/) [S]: 3v3, plus a hub city whose errand missions were called repetitive. [Ultra Rumble](https://en.wikipedia.org/wiki/My_Hero_Ultra_Rumble) [S]: squads of three, civilians on the field. |
| **JJK** | [Phantom Parade](https://gamingonphone.com/reviews/jujutsu-kaisen-phantom-parade-game-review) [S]: turn-based, up to four, colour triangle, some original story. [Cursed Clash](https://en.wikipedia.org/wiki/Jujutsu_Kaisen:_Cursed_Clash) [S]: 2v2, poorly reviewed. Only two found. |
| **Black Clover** | [M: Rise of the Wizard King](https://www.pockettactics.com/black-clover-m/review) [S]: turn-order bar, partner attacks. [Quartet Knights](https://en.bandainamcoent.eu/black-clover/black-clover-quartet-knights) [S]: 4v4 with fighter, shooter, healer and support. Only two found. |
| **Solo Leveling** | [ARISE](https://www.pcgamesn.com/solo-leveling-arise/dodge-extreme-evade) [S]: last-moment dodge, a break bar to crack before real damage. [ARISE OVERDRIVE](https://gamingbolt.com/solo-leveling-arise-overdrive-review-shadowfall) [S]: parries and optional co-op, repetition criticised. Only two found. |
| **Attack on Titan** | [AoT 2](https://en.wikipedia.org/wiki/Attack_on_Titan_2) [P]: your own scout, fast aerial fights; [limbs can be targeted](https://www.trustedreviews.com/reviews/attack-on-titan-2) and [field bases restock supplies](https://www.cgmagonline.com/?p=128197) [S]. [2016 game](https://en.wikipedia.org/wiki/Attack_on_Titan_(video_game)) [P]. [Humanity in Chains](https://en.wikipedia.org/wiki/Attack_on_Titan:_Humanity_in_Chains) [P]: reviewed badly. |
| **Fairy Tail** | [2020 RPG](https://en.wikipedia.org/wiki/Fairy_Tail_(video_game)) [P]: turn-based on a 3×3 enemy grid; board jobs raise the guild. [Fairy Tail 2](https://rpgfan.com/review/fairy-tail-2/) [S]. [Portable Guild](https://www.siliconera.com/fairy-tail-portable-guild-revealed-its-a-co-op-action-game/) [S]: up to four take guild requests together. |
| **FMA** | [Broken Angel](https://en.wikipedia.org/wiki/Fullmetal_Alchemist_and_the_Broken_Angel) [P]: turn scenery into weapons; brother as partner. [Crimson Elixir](https://en.wikipedia.org/wiki/Fullmetal_Alchemist_2:_Curse_of_the_Crimson_Elixir) [P]. [Dual Sympathy](https://www.gamesradar.com/fullmetal-alchemist-dual-sympathy-review) [S]. |
| **YuYu Hakusho** | [Dark Tournament](https://en.wikipedia.org/wiki/Yu_Yu_Hakusho:_Dark_Tournament) [S]: linear tournament fighter. [Makyō Tōitsusen](https://segaretro.org/YuYu_Hakusho:_Makyou_Toitsusen) [S]: four-player fighter. [Spirit Detective](https://en.wikipedia.org/wiki/Yu_Yu_Hakusho:_Spirit_Detective) [S]: isometric action RPG, mostly disliked. |
| **Overlord** | [Escape from Nazarick](https://www.nintendolife.com/games/switch-eshop/overlord_escape_from_nazarick) [S]: explore and regain powers. [Lord of Nazarick](https://www.bluestacks.com/blog/game-guides/lord-of-nazarick/lon-beginners-guide-en.html) [S] and [Mass for the Dead](https://www.pocketgamer.com/articles/082816/mass-for-the-dead-the-hero-collecting-rpg-based-on-the-anime-overlord-is-available-now-for-ios-and-android/) [S]: turn-based, party of four. |

### 4.3 Universes with fewer than three usable games

| Universe | What exists |
|---|---|
| **Soul Eater** | [Monotone Princess, Medusa's Plot](https://giantbomb.com/wiki/Franchises/Soul_Eater) and [Battle Resonance](https://www.siliconera.com/soul-eater-reaps-a-multiplatform-fighting-game/) [S]. Three exist, but as far as I found all stayed in Japan, and I found little detail. |
| **Slime** | [ISEKAI Chronicles](https://www.rpgfan.com/review/that-time-i-got-reincarnated-as-a-slime-isekai-chronicles/) [S]: action plus nation building, with the building called shallow. [ISEKAI Memories](https://www.bluestacks.com/blog/game-guides/slime-isekai-memories/sim-beginner-guide-en.html) [S]. Two found. |
| **Death Note** | [Killer Within](https://en.wikipedia.org/wiki/Death_Note:_Killer_Within) [S]: hidden roles, meetings, accusations. [Kira Game](https://www.mobygames.com/game/148205) [S]: investigate, then vote. A third DS title is known to me by name only. |
| **Chainsaw Man** | **No released standalone game found.** [Devil Crush](https://www.siliconera.com/chainsaw-man-devil-crush-is-a-match-3-mobile-game/) [S] is an announced mobile match-3. The design below rests on theme, not on a game. |

### 4.4 Unverified, and not relied on

- Bleach Brave Souls' team size; the break-bar details of ARISE beyond guide summaries; how civilians work in Ultra Rumble.
- Attack on Titan's gas and blade economy: only "bases restock supplies" was supported.
- Persona 3 Reload's party size and healing rules in the tower.
- Legacy of Goku II's level gates and world map; The Broken Bond's switching rules.
- Every "only two found" is a search result, not proof.
- Story and place facts for the anime-only universes are mostly [G].

## 5. Notes and thoughts

1. **The complaint repeats across reviews: empty walking and errands.** Demon Slayer, The Broken Bond, All's Justice and AoT 2 were all criticised for filler between good fights. So our steps are few, close together, and each one pays with a joke or a discovery.
2. **What reviewers praise is a boss with its own idea.** One clear mechanic beats three. Every quest fight has at most two.
3. **The best quest premise is a small job in a big world.** Nobody in these quests asks you to save the universe; the campaign already does that. A noodle cart, a lunchbox and a laundromat let fans see the everyday side.
4. **The fan test:** cover the title. If a fan can still name the universe from the place, the job and the fight, it works. If the quest could move to another universe with the names changed, rewrite it.
5. **Use our own wit.** `town_quests.js` works because an object proves something and a person says something odd and kind about it. Copy that shape, not its sentences.
6. **Second residents are the cheapest upgrade in this plan.** They fill silent maps, carry the question and react afterwards.
7. **Put the lesson in the world before the fight.** Kanta says it gets up again; Tachi says bring lightning. Mechanics land better when a person has warned you.
8. **Don't fake mechanics in text.** We have no limb targeting, extra turns, stances or break bars. The notes say what stands in for them.

### What a fan looks for, and what we give them

| Universe | They look for | Our answer |
|---|---|---|
| Demon Slayer | Lamps against the dark; a foe that heals; dawn | A lamp mystery ending at breakfast; `REGENERATION` |
| 7ds | Tavern talk, enormous knights, ultimates | A bar tab owed by a demon; stop it before it Resolves |
| Dragon Ball Z | Training, food, power held back | A lunchbox at high gravity; a rival who gets up stronger |
| Bleach | Lost spirits, hollows, reversals | A boy waiting for a bell; a foe with a second wind |
| One Piece | Islands with secrets, crew fights | A breathing island; three foes, three answers |
| One Punch Man | Deadpan ranks and paperwork | An insurance claim for one hole; outlasting something too big |
| MHA | Rescue first, teamwork | A child warden in the making; three on three |
| Black Clover | Village against capital; squads | One library book; a squad built from roles |
| JJK | Curses from ordinary feelings; domains | A bus made of waiting; `INTIMIDATION` as its ground |
| Solo Leveling | Ranks, gates, going in alone | A reserved table; a real 1v1 duel |
| Fate | Who is this legend? | Three clues, one identity, then a duel |
| Fairy Tail | Guild jobs, brawls, big hearts | The oldest job on the board; a table fight |
| Persona | School, a strange hour, weaknesses | Clocks that flinch; foes with clear weaknesses |
| FMA | Equal exchange | A free repair that costs an ounce; element trading |
| Soul Eater | Partners in tune | Two tuning forks; the 3v1 team format |
| God of War | Myth at colossal scale | A coin-hoarding bronze giant fought in three parts |
| Slime | Building a nation by making friends | A bell made by neighbours that grows as you work |
| Death Note | Deduction and bluff | Three statements that agree too well; the talk is the boss |
| Overlord | Comedy from the monsters’ side | A complaint that a tomb was too tidy; a walkover, then a horror |
| YuYu Hakusho | Spirit cases and tournament teams | A missing name on a bracket; three 1v1 bouts |
| Chainsaw Man | Fears with teeth, bad bargains | The fear of being short at the till; `BLOODLUST` |
| Pokemon | Fieldwork, routes, friendly battles | A dusk survey; a battle while you wait |
| Digimon | Raising a partner; changing form | A file that grows with attention; three forms |
| Naruto | Three-man teams, small missions, clones | Three letters to three villages; three identical couriers |
| AoT | Supplies, giants, both sides of the sea | An eleventh lantern; commit before the Death Blow |
| LoL | Waves, lanes, jungle | A recruit who walked off the lane; waves, then a champion |
| Souls | Objects that tell stories; a deadly tell | A headstone and three tapers; `DEATH_BLOW`, no giver |

## 6. Plan

### 6.1 The system

Extend, don't duplicate. A new pure file `js/world_quests.js` merges givers and quests into `AVWillowmere`, exactly as `town_quests.js` does, and exposes `AVWorldQuests` for placement. Three additions to the data shape:

```js
{ kind: 'clue', map: 'journey:anime:shibuya', x: 22, y: 19, label, lore, after }  // map: where this step is
{ kind: 'fight', map, x, y, label, after, level: 5, scaled: true,
  rounds: [[{ name, cls, element, hpMult, sprite }]], mechanics: ['ENRAGE'], format: 'duel' }
AVWorldQuests.places[mapId] = { npcs: [...], props: [...], examine: [...] }        // applied after region_services
```

### 6.2 Engine and UI work, ranked

**M = must ship. S = should ship. Below the cut line = not in this PR.**

| # | Work | Accept when |
|---|---|---|
| **M1** | Step `map`: `questGoal`, `questSiteLocation`, `willowmereStatus` and site lookup use `o.map` before the giver's map | A quest with steps on three maps lists the right place for each; every town quest is unchanged |
| **M2** | Quest fights: `scaled` uses `zoneLv`; pass `mechanics`, `hpMult`, `format` and `rounds`; mechanics on the last round's lead only | Each of the 27 fights starts, wins and clears its step; won rounds survive a loss |
| **M3** | Defeat returns to that universe's own recovery point, never a main-world inn | Losing in each universe leaves the player inside it |
| **M4** | Placement: add NPCs, landmark and sites once, after `region_services.decorate` | Existing doors, caches, fights and healers keep their exact tiles |
| **M5** | `talkStep` and quest marks work for portal NPC ids; `questMarkers` adds quest sites to every portal map's own markers | `!`, `?`, star and crown agree on the same target |
| **M6** | Goal chip and route on portal maps, hopping through links, doors, ferries and portals; a campaign gate is named ("First beat Demon Vanguard") | From any map, following the chip step by step reaches the target |
| **M7** | Journal shows a world quest only after its universe has been visited, in its own section | A new save's Quests tab doesn't gain 27 rows |
| **M8** | All 27 quests, givers, second residents and reactions | Section 7, or something better that Goku has argued for |
| **M9** | 27 original landmarks, 2D species and 3D parts, with a changed state after the quest | Recognisable at 390 px in both views |
| **M10** | `safeSpot` covers portal maps that gained blocking tiles | A save standing on a new landmark loads beside it |
| **M11** | Tests: `test_world_quests.js`, `test_world_quests_browser.cjs`; existing suites still pass | Section 6.5 |
| **S1** | One arrival line per universe, once, through the existing arrival hook; skip it where a scene intro already plays | Never two dialogs on one arrival |
| **S2** | Examine text on 2–3 mute props per quest map, changing after the quest | W3 falls on every quest map |
| **S3** | Different paving and light for the twin layouts that carry a quest | Shibuya at Night no longer reads as Shibuya |
| **S4** | A minimum light level for Death City, Shibuya and Iwatodai in 3D | Player, giver and landmark visible in a screenshot |
| — | **Cut line** | |
| L1 | Redraw the seven groups of twin layouts | |
| L2 | A "survive N rounds" win rule | |
| L3 | Extra turn or knock-down on weakness | |
| L4 | Openable campaign buildings; second quests; a cross-universe finale | |
| L5 | New Souls scene shapes | |

If time runs short, cut S-items, then landmark detail. **Never cut a universe's quest.**

### 6.3 Saves, cache and Godot

- **Saves:** quest state already fits `S.quests[id] = { visited, done }`. Rounds won can sit in the existing `S.ws.keys` map. I expect no migration and v22 to stay; Goku must prove that by loading an old v22 save. If any new field needs a default, add v23 in `migrate()`.
- **Ids** are permanent once shipped. Keep the ids in section 7.
- **Cache tags:** bump `?v=` for every changed file, and add the new files in the right order (see the handoff).
- **Godot:** all content stays in data tables; add the step `map`, placement table and landmark species to `docs/GODOT_PORT.md`.
- **Portrait and landscape:** check 390×844, 375×667 and 844×390. Names such as "Quartermaster Ilka Brandvold" and "Take the lantern across the strait" are the long cases for the chip and dialog.

### 6.4 Fight numbers

Measured with our engine's AI on both sides, 60 battles per cell, three mixed parties of three, one level above the foe, no gear. Cells are win rate / median rounds at the quest's base level, then levels 15 and 40. Rounds of one fight are separated by semicolons.

| # | Universe | Quest | Step shape | Fight | Result |
|---|---|---|---|---|---|
| 1 | Demon Slayer | Nine Lamps to Morning | Clue → Clue → Talk → Fight → Clue | one foe; `REGENERATION` | 100%/5r · 100%/3r · 100%/3r |
| 2 | 7ds | Seven Barrels, Six Names | Clue → Clue → Talk → Fight → Cache | one foe; `OVERWHELMING_POWER` | 100%/6r · 100%/6r · 100%/6r |
| 3 | Dragon Ball Z | A Lunch Too Heavy to Lift | Cache → Clue → Talk → Fight | one foe; `ENRAGE`, `ALMIGHTY_WILL` | 100%/5r · 100%/5r · 100%/4r |
| 4 | Bleach | The Bell He Was Waiting For | Clue → Clue → Fight → Talk | one foe; `ALMIGHTY_WILL` | 100%/5r · 100%/5r · 100%/5r |
| 5 | One Piece | The Island That Moved | Clue → Talk → Fight → Clue | 3 foes; no mechanic | 100%/5r · 100%/5r · 98%/5r |
| 6 | One Punch Man | Cause of Damage: Other | Clue → Clue → Talk → Fight | one foe; `DAMAGE_CHECK` | 100%/7r · 100%/7r · 100%/7r |
| 7 | MHA | The Thank-You Wall | Clue → Clue → Talk → Fight | 3 foes; `STAGGER` | 100%/5r · 100%/6r · 98%/7r |
| 8 | Black Clover | Forty Years Overdue | Clue → Talk → Fight → Cache → Clue | 3 foes; no mechanic | 100%/4r · 100%/5r · 100%/5r |
| 9 | JJK | The 25:10 | Clue → Clue → Talk → Fight | one foe; `INTIMIDATION` | 100%/5r · 100%/5r · 100%/4r |
| 10 | Solo Leveling | Reserved: Table Nine | Clue → Clue → Talk → Fight | duel; `DAMAGE_CHECK` | 100%/5r · 100%/6r · 100%/7r |
| 11 | Fate | Eight Umbrellas | Clue → Clue → Clue → Talk → Fight | duel; `OVERWHELMING_POWER` | 98%/4r · 98%/5r · 100%/5r |
| 12 | Fairy Tail | Job No. 0 | Clue → Talk → Fight → Clue | 3 foes; no mechanic | 100%/4r · 100%/4r · 100%/5r |
| 13 | Persona | Every Clock but One | Clue → Clue → Talk → Fight | 3 foes; no mechanic | 100%/4r · 93%/4r · 100%/4r |
| 14 | FMA | What It Weighs | Clue → Talk → Fight → Cache → Clue | 2 foes; `ABSORB_FIRE` | 98%/5r · 98%/3r · 100%/4r |
| 15 | Soul Eater | Half of a Pair | Clue → Talk → Fight → Clue | team; `STAGGER` | 98%/4r · 100%/3r · 100%/4r |
| 16 | God of War | The Brazen Toll | Clue → Talk → Fight → Cache | 3 rounds; `ENRAGE` | 100%/3r · 100%/4r · 100%/4r ; 100%/2r · 100%/2r · 100%/2r ; 100%/5r · 100%/5r · 100%/5r |
| 17 | Slime | A Town Needs a Bell | Cache → Talk → Fight → Clue | 3 foes; `ENRAGE` | 98%/5r · 97%/7r · 85%/7r |
| 18 | Death Note | The Man Who Was Never There | Clue → Clue → Clue → Talk → Fight | duel; `PETRIFIED_FEAR` | 90%/2r · 88%/7r · 65%/9r |
| 19 | Overlord | To Whom It May Concern | Clue → Talk → Fight → Cache | 2 rounds; `PETRIFIED_FEAR` | 100%/1r · 100%/1r · 100%/1r ; 100%/5r · 98%/6r · 95%/7r |
| 20 | YuYu Hakusho | The Empty Slot | Clue → Talk → Fight → Clue | duel × 3; `ALMIGHTY_WILL` | 100%/4r · 100%/3r · 100%/3r ; 100%/4r · 100%/5r · 100%/5r ; 98%/5r · 95%/5r · 93%/5r |
| 21 | Chainsaw Man | Exact Change | Clue → Talk → Fight → Cache | one foe; `BLOODLUST` | 100%/5r · 100%/5r · 100%/5r |
| 22 | Pokemon | The Route That Sings | Clue → Clue → Clue → Talk → Fight | 2 foes; no mechanic | 100%/3r · 100%/3r · 100%/3r |
| 23 | Digimon | The File That Got Bigger | Clue → Cache → Talk → Fight | 3 rounds; `REGENERATION` | 100%/4r · 100%/3r · 100%/3r ; 100%/4r · 100%/5r · 100%/5r ; 100%/5r · 100%/5r · 100%/5r |
| 24 | Naruto | Three Sealed Notes | Clue → Clue → Fight → Talk | 3 foes; no mechanic | 100%/3r · 97%/3r · 97%/3r |
| 25 | AoT | The Eleventh Lantern | Clue → Cache → Fight → Talk | one foe; `DEATH_BLOW` | 100%/7r · 100%/7r · 100%/7r |
| 26 | LoL | Recruit Forty | Clue → Talk → Fight → Clue | 3 rounds; `ENRAGE` | 100%/2r · 100%/3r · 100%/3r ; 100%/3r · 100%/3r · 100%/3r ; 100%/5r · 100%/5r · 100%/5r |
| 27 | Souls | The Unlit Name | Cache → Clue → Fight → Clue | one foe; `DEATH_BLOW` | 100%/7r · 100%/7r · 100%/7r |

Reading it:

- `DAMAGE_CHECK` needs round 4 and `DEATH_BLOW` needs round 6. The health values are set so those moments happen. **If Goku lowers them, the mechanic disappears.**
- A real player isn't this AI, and gear changes everything. These are starting points for a human check, not proof of fun.
- Death Note's duel gets long and harder at high level (65% at 40). Slime's drops to 85%. Both need a look.
- The duels were simulated with the engine's boss-duel modifiers. The real spec must choose the same ones.

### 6.5 Tests to write

**`tools/test_world_quests.js` (Node)**
1. All 27 universes have one quest, one landmark, 4–6 steps, at least one fight and at least one talk (Souls is exempt from talk).
2. Every giver, resident, landmark and step is on a free tile and reachable, with the new NPCs and landmarks counted as blocking.
3. Existing service doors, survey caches, NPCs, fights and links keep their tiles (snapshot taken before the change).
4. Each `after` graph has no loop; each question has exactly one right answer; every element, class, mechanic and item exists.
5. Following `AVJournal.route` hop by hop reaches every target from the campaign start.
6. A v22 save with town quests loads unchanged. A save on a new landmark tile is moved.
7. Seeded fights: each `DAMAGE_CHECK` and `DEATH_BLOW` fires in at least half the runs.

**`tools/test_world_quests_browser.cjs`**
1. Accept, play and hand in at least six quests of different shapes, including the Souls one, a duel, a three-round fight and the ferry.
2. Lose one fight per family and check where the player wakes.
3. At all three sizes, in 2D and 3D: chip visible and not over the HUD; landmark and giver visible; no horizontal overflow.
4. Dialog choices fit at 375×667 with the longest question.

Then the existing Node and browser suites, `node tools/simulate.js 1 20` and the preflight script.

## 7. The 27 world quests

Drafts are ready to use but not sacred. Tile coordinates were checked with the built maps: free, reachable, and with every new person and landmark treated as blocking. Coordinates were chosen for reachability, so **check each one by eye** for composition.

"Campaign gate on the way" lists fights the player must already have won to reach the last step.

### 1. Demon Slayer: “Nine Lamps to Morning” (`nine-lamps`)

*What a fan should feel:* Night is the enemy, dawn is the win, and the thing you beat gets up again.

- **Giver:** Hisa, night-noodle cart owner. Voice: dry, unhurried, calls everyone “early bird” at midnight. Sprite `npc_oldwoman`, Shibuya, `shibuya` 19,21.
- **Second resident:** Kanta, the train’s lamp boy. Sprite `npc_boy`, Mugen Train, `train` 7,29.
- **Campaign gate on the way:** none.
- **Offer:** “Nine lamps between my cart and the station. I light them all, and by two they’re out again. Always from the station end, always in order. The wind isn’t that polite. Have a look at the glass for me, early bird?”
- **Reminder:** “Two of them are worth looking at: the one by the arcade and the one at the crossing. After that, ask the lamp boy on the train. He lights forty a night and he’s eleven, so he has opinions.”
- **Thanks:** “Oh, look at that. All nine, and it’s nearly light anyway. Sit down. I don’t do breakfast, but I’ve been saying that for thirty years and there’s always an egg.”

Steps:

1. **Clue: Lamp outside the arcade**, `shibuya` 22,19. “The wick is pinched flat. Wind leaves a wick standing up. Whatever did this used two fingers, and the glass has cracked from the cold of them.”
2. **Clue: Lamp at the crossing**, `shibuya` 17,17. “There’s soot on top of the post, where you’d need a ladder. A smear of it leads along the roofs towards the station.”
3. **Talk: Ask Kanta why the lamps go out in order** *(after 1, 2)*, `train` 7,29. “My lamps in the rear car went the same way. One, then the next one, never two at once. If you were a thief you’d grab the lot. So what’s it want?” **✘ The oil** → “Oil’s still in them. I checked. I check everything, it’s a train.” **✔ A dark road to walk down** → “…Oh. It isn’t taking the light away. It’s laying out a carpet. And the end of the carpet’s the engine side of this car.” **✘ It’s scared of trains** → “Then it’s on the wrong train, isn’t it.” Note: The lamps go out one by one so that something can walk from the station without ever touching light.
4. **Fight: The Wick-Pincher** *(after 3)*, `train` 7,20. The Wick-Pincher (ASSASSIN, DARK, hp ×1.6). Base level 3, mechanics on the lead of the last round: `REGENERATION`. It rises once at 60%. Kanta warns you before the fight (“It’ll get up. Keep something back.”), so the lesson is stamina discipline. LIGHT and ENERGY are its real weaknesses in our chart.
5. **Clue: Light the first lamp again** *(after 4)*, `shibuya` 22,19 (same tile as step 1). “The wick takes at the first match. Down the street the next lamp comes up on its own, then the next, and you hear a noodle pot being put back on.”

- **Landmark:** The Ninefold Lamp, `shibuya` 20,16. A crooked iron post with nine paper lamps on uneven arms, persimmon and cream. Dark before the quest, one lamp lit per step, all nine lit after.
- **Residents before / during / after:** Hisa: “Careful past the third lamp. There isn’t a third lamp.” · Kanta: “I’ve started counting them out loud. It helps.” · Hisa: “Nine. I counted twice, for the pleasure of it.”
- **Reward:** 180 gold, 2 × `meat`.

### 2. 7ds: “Seven Barrels, Six Names” (`seven-barrels`)

*What a fan should feel:* Tavern life, travelling Britannia on gossip, and huge knights who get worse the longer you let them wind up.

- **Giver:** Wenna Tull, ale carter. Voice: brisk, does sums aloud, never forgets a debt or a birthday. Sprite `npc_farmer`, Britannia, `britannia` 19,22.
- **Second resident:** Corporal Pask, last man at the field camp. Sprite `npc_guard`, Britannia Battlefields, `battlefield` 9,19.
- **Campaign gate on the way:** Demon Vanguard on Britannia Battlefields.
- **Offer:** “Seven barrels went out on tick and there are seven names on the slate by the Boar Hat Outpost. Only six are people. I’ve asked round. Nobody’s ever met a “Sir Certainly”. Find me my barrel.”
- **Reminder:** “Read the slate first, then the wheel ruts by the field camp. Corporal Pask sits there all day with nothing to do but notice things.”
- **Thanks:** “Under a demon’s feet. For a footstool. Well, he signed for it, so I’ve put him on the slate. “Sir Certainly, one barrel, paid in full.” Seven names. I feel better.”

Steps:

1. **Clue: Slate by the outpost**, `britannia` 17,24. “Six names in six hands. The seventh is very neat and pressed hard enough to crack the slate. Beside it, where the others left a thumbprint, is a dent.”
2. **Clue: Ruts in the churned field**, `battlefield` 13,20. “One cart, one barrel, by the depth. The ruts stop halfway across the field. The footprints that carry on are as long as you are tall.”
3. **Talk: Ask Corporal Pask about the big footprints** *(after 1, 2)*, `battlefield` 9,19. “He came through here, yes. Lifted the barrel off like a loaf. Then he stopped, and he waited while I moved my chair. So what sort of a robber’s that?” **✘ A lazy one** → “He’d walked from the Demon Realm. I wouldn’t call it lazy.” **✔ One who thinks he’s paid for it** → “He did say “Certainly” when I asked if it was his! I thought it was an answer.” **✘ A drunk one** → “He hadn’t opened it. That’s what upset me.” Note: The barrel’s taker signed the slate and believes the barrel is his.
4. **Fight: The Toll-Knight at the crossing** *(after 3)*, `hell` 18,14. The Toll-Knight (TANK, EARTH, hp ×2.2). Base level 5, mechanics on the lead of the last round: `OVERWHELMING_POWER`. Grand Cross feeling: the ultimate gauge is the danger. On Resolve it gains 6 Parries, so spend big before it Resolves, or bring EARTH, POISON, BLEED, TIME or GRAVITY, which all go through Parry.
5. **Cache: A footstool that sloshes** *(after 4)*, `hell` 26,13. “It’s Wenna’s barrel, dusted and set square on a rug. It has never been opened. A note on the lid says “KEEP. FROM A SHOP.” You leave six coins and take a bottle.” Gives 2 × `potion`.

- **Landmark:** The Long Slate, `britannia` 20,20. A tavern slate the height of a door, propped on two ale barrels under a striped awning. One name in chalk per step; the seventh is underlined after the quest.
- **Residents before / during / after:** Corporal Pask: “Quiet day. The ground only shook twice.” · Wenna: “Seven take away six is one. That’s the bit that annoys me.” · Corporal Pask: “He came back for a second barrel. He queued.”
- **Reward:** 240 gold, 2 × `potion`.

### 3. Dragon Ball Z: “A Lunch Too Heavy to Lift” (`heavy-lunch`)

*What a fan should feel:* Training, food, silly distances, and a rival who was holding back.

- **Giver:** Nana Pim, airborne lunch delivery, est. 41 years. Voice: cheerful, competitive, treats every delivery as a personal best. Sprite `npc_oldwoman`, Earth · Mount Paozu, `earth` 20,22.
- **Second resident:** Tumbo, sweeps the end of Snake Way. Sprite `npc_villager`, King Kai’s Planet, `kingkai` 15,17.
- **Campaign gate on the way:** none.
- **Offer:** “I’ve delivered lunch up mountains, into craters and once through a window at some speed. Today I got a complaint. “Box arrived, could not lift lid.” Could not lift the LID. Go and see, dear. Take radishes.”
- **Reminder:** “Radishes first, from the plot by the river. Then follow my lunch route off the end of Snake Way. Tumbo sweeps there. He’ll have seen who’s been messing with my box.”
- **Thanks:** “He was training with it? With my lunch? How many repetitions? …Hm. Tell him tomorrow’s has dumplings in. Tell him it’s HEAVY.”

Steps:

1. **Cache: Radish plot by the river**, `earth` 10,18. “The radishes come out of the ground with a noise like a cork. One is as long as your arm. Nana Pim has painted a face on it and written “NOT THIS ONE”.” Gives 1 × `meat`.
2. **Clue: The lunchbox in the grass** *(after 1)*, `kingkai` 16,15. “It’s an ordinary tin box, sitting in a dent the exact shape of itself. You get both hands under it and lift, and what comes up is your heels.”
3. **Talk: Ask Tumbo why nobody can lift the box** *(after 2)*, `kingkai` 15,17. “I’ve swept round that box all week. I sweep a lot of leaves here and all, and they come down like plates. Nana Pim carried it one-handed. So what happened to it?” **✘ Somebody filled it with rocks** → “I looked. It’s rice. A nice bit of egg.” **✔ Nothing. It’s this place that’s heavy** → “There you go. Same box, bigger pull. You should see what it does to soup.” **✘ It’s glued down** → “That’s what I hoped. I’d a scraper all ready.” Note: The box never changed. This little planet pulls harder than home.
4. **Fight: Grun, of Grun Express** *(after 3)*, `kingkai` 19,13. Grun Express (FIGHTER, ENERGY, hp ×1.3). Base level 5, mechanics on the lead of the last round: `ENRAGE`, `ALMIGHTY_WILL`. A rival courier who trains with other people’s parcels. ENRAGE under 60% and ALMIGHTY_WILL on the first fall read as “that wasn’t my full power”. Announce it with a bark, not a costume change.

- **Landmark:** The Parcel Scales, `kingkai` 14,11. A brass post-office scale taller than the player, with a tin lunchbox on one pan and a stack of iron plates on the other. Before the quest the lunchbox pan is on the ground; after it, level.
- **Residents before / during / after:** Tumbo: “Mind the leaves. They’ve got a bit of weight to them.” · Nana Pim: “Any news? I’m circling.” · Tumbo: “He lifts it every morning now. She’s started adding a pudding.”
- **Reward:** 220 gold, 3 × `meat`.

### 4. Bleach: “The Bell He Was Waiting For” (`the-bell-he-waited-for`)

*What a fan should feel:* Someone lost between worlds, a hollow that is somebody’s grief, and a fight that turns when you think it is over.

- **Giver:** Shizue Kanda, keeps the crossing ledger. Voice: quiet, exact, apologises to paperwork. Sprite `npc_librarian`, Hueco Mundo · White Sands, `hueco` 14,27.
- **Second resident:** Boy with one sandal, a spirit who hasn’t crossed. Sprite `npc_boy`, Hueco Mundo · White Sands, `hueco` 20,27.
- **Campaign gate on the way:** none.
- **Offer:** “There’s a boy walking circles in the white sand. He isn’t in my ledger under Arrived or Departed, and I’ve had to start a third column. Would you find out what he’s waiting for? I don’t like the third column.”
- **Reminder:** “Start with his tracks, then the forest under the sand. He looks down at it every time he passes.”
- **Thanks:** “He’s crossed. He said thank you to the ledger. I’ve ruled off the third column. I’d be glad never to need it again, but I’ll leave the line in pencil.”

Steps:

1. **Clue: One sandal, going round**, `hueco` 23,24. “One bare foot, one sandal, round and round in a ring about as wide as a school yard. Each time he passes the forest shaft, the prints stop. Then they go on.”
2. **Clue: A cord in the quartz** *(after 1)*, `menos` 13,14. “A red cord is caught between two roots, chewed through at one end. It’s the sort that hangs off a hand bell. From further in, something rings, once, and swallows.”
3. **Fight: The Hollow that rings** *(after 2)*, `menos` 18,12. Bellgullet (MONSTROSITY, DEATH, hp ×1.8). Base level 4, mechanics on the lead of the last round: `ALMIGHTY_WILL`. Rebirth of Souls feeling: health is a stock, not a bar. It stands up at 25% HP with +25% and a fresh Resolve, so the last stretch is the dangerous one. LIFE and LIGHT are its weaknesses.
4. **Talk: Bring the bell to the boy** *(after 3)*, `hueco` 20,27. “That’s the home-time bell! She rings it and you come in. She said don’t come in till you hear it. So I didn’t. Is it time?” **✘ I don’t know** → “Oh. I’ll do another lap, then.” **✔ Yes. (Ring it.)** → “…It’s louder than I remember. That’s all right. I know the way from here.” **✘ You’re dead** → “I know that. I’m waiting for the BELL.” Note: He was told not to come home until he heard the bell. Now he has.

- **Landmark:** The Third Column, `hueco` 15,24. A tall slate-blue ledger stone with three carved columns and a small hand bell on a red cord. The bell hangs there only after the quest, and moves in the wind.
- **Residents before / during / after:** Boy: “Can’t stop. I’m not allowed in yet.” · Shizue: “He’s on lap four thousand and something. He’s very consistent.” · Shizue: “If you ring it, ring it once. Somebody might be listening.”
- **Reward:** 260 gold, 1 × `orb`.

### 5. One Piece: “The Island That Moved” (`the-island-that-moved`)

*What a fan should feel:* A map with a mystery on it, a crew against a crew, and a stop that turns out to be alive.

- **Giver:** Pella Voss, chart-maker on the East Pier. Voice: fast, inky, argues with her own maps. Sprite `npc_girl`, Loguetown, `loguetown` 27,14.
- **Second resident:** Odd Tam, a deckhand who has seen it twice. Sprite `npc_oldman`, Going Merry · Open Sea, `merry` 11,20.
- **Campaign gate on the way:** Arlong on Going Merry · Open Sea (card data spells it “Aarlong”; leave that alone).
- **Offer:** “Three captains, three charts, one island. Same beach, same bent palm, three different places! Either I’m bad at maps or it’s bad at being an island. I’m not bad at maps.”
- **Reminder:** “Look at the pin-holes on the chart table, then sail. Odd Tam’s had lunch on that island. Twice. In two different seas.”
- **Thanks:** “It’s ASLEEP? It’s been asleep and DRIFTING? Then I’ll draw it with a dotted line and a little “good night”. Oh, that’s the best thing I’ve ever put on a map.”

Steps:

1. **Clue: Pin-holes in the chart**, `loguetown` 25,17. “Pella has pinned the island each time it was sighted. The holes aren’t scattered. They make a long slow curve, like something turning over in bed.”
2. **Talk: Ask Odd Tam about the bent palm** *(after 1)*, `merry` 11,20. “Same palm. I’d carved my name in it. But the second time, my name was higher up. Trees don’t do that, they grow at the top. So what went down?” **✘ The sea** → “Sea was the same height on the boat. I was in the boat.” **✔ The island. It’s breathing** → “I’d hung my hat on the thought and never looked at it. In… and out. I had a sandwich on that.” **✘ You carved it twice** → “With this hand? I can’t even spell it once.” Note: Tam’s carving rose and fell. The island breathes.
3. **Fight: The Chart Thieves** *(after 2)*, `merry` 8,13. Tack (SWORDSMAN, SWORD, hp ×0.6) + Gimbal (RANGER, GUN, hp ×0.6) + Brine (MAGE, WATER, hp ×0.6). Base level 4, no boss mechanic. Odyssey feeling: three foes, each with its own answer, so the order you pick matters. SWORD beats GUN and WIND beats GUN; ELECTRIC beats WATER; GUN beats SWORD. No boss trick: target choice is the fight.
4. **Clue: The sandbank at Ebisu Landing** *(after 3)*, `wano` 9,18. “There’s a sandbank here that isn’t on Wano’s charts. It has a bent palm on it. You put your ear to the sand. A long way down, something enormous turns over and sighs.”

- **Landmark:** The Sleeping Buoy, `wano` 10,19. A fat striped buoy with a nightcap-shaped roof and a brass bell, moored at Ebisu Landing. It rises and dips slowly with a breath rhythm, slower after the quest.
- **Residents before / during / after:** Odd Tam: “Good island. Warm. Bit of a pulse.” · Pella: “If you see a palm tree, WRITE DOWN WHERE.” · Pella: “I’ve named it. It’s called Shh.”
- **Reward:** 240 gold, 3 × `fish`.

### 6. One Punch Man: “Cause of Damage: Other” (`cause-of-damage-other`)

*What a fan should feel:* Heroes ranked by paperwork, small heroes holding on, and a finish nobody saw properly.

- **Giver:** Nori Tateno, disaster insurance adjuster. Voice: flat, exhausted, extremely fair. Sprite `npc_shopkeeper`, Hero Association HQ, `herohq` 20,21.
- **Second resident:** Mild Breeze, a C-Class hero, rank 388. Sprite `npc_villager`, Ruined A-City, `acity` 14,18.
- **Campaign gate on the way:** none.
- **Offer:** “Forty claims for one street. Fire, flood, laser, “big hand”. And one that says only: “hole”. My form has eleven causes of damage and a box marked Other. I need to know what goes in the box.”
- **Reminder:** “The hole’s on the main road in A-City. There’s a hero who says he was there. He’s very polite about it. They usually are, below rank 300.”
- **Thanks:** “So a C-Class held it for nine minutes, and then there was a hole, and then someone went shopping. I’ll write “Other”. And I’ll write “Mild Breeze” under Heroes Present, in ink.”

Steps:

1. **Clue: The hole**, `acity` 20,17. “It’s perfectly round and it goes a very long way. There’s no scorching and no rubble. Whatever stood here left in one direction, all at once.”
2. **Clue: A receipt in the gutter**, `acity` 23,20. “One cabbage, half price. The time on it is two minutes after the monster alarm stopped. On the back somebody has written “forgot leeks”.”
3. **Talk: Ask Mild Breeze whether he did it** *(after 1, 2)*, `acity` 14,18. “They’ve asked if I want to claim it. I’d go up two hundred places. My mum would frame it. Did… did I do that?” **✘ Yes, take the credit** → “I was behind a bin when it went bang. I did see the bin very clearly.” **✔ No. But you kept it here for nine minutes** → “Nine? It felt like Tuesday to Thursday. Nine minutes. People got out in nine minutes.” **✘ Nobody will ever know** → “No. That’s sort of what I’m asking.” Note: Mild Breeze held the street for nine minutes until someone else finished it.
4. **Fight: It had a brother** *(after 3)*, `acity` 25,14. Overtime (MONSTROSITY, PHYSICAL, hp ×3.7). Base level 5, mechanics on the lead of the last round: `DAMAGE_CHECK`. A Hero Nobody Knows feeling: outlast something above your rank. The biggest health bar of the 27, with a visible demand every 4th round. PSYCHIC and GUN beat it. A true “survive N rounds” rule is below the cut line.

- **Landmark:** The Suggestion Crater, `acity` 17,18. A clean round hole ringed with traffic cones and a very small, very official “MIND THE HOLE” stand. After the quest a brass plate reads “Held here nine minutes: Mild Breeze, Rank 388.”
- **Residents before / during / after:** Mild Breeze: “Sorry, are you in danger? No? Good. Sorry.” · Nori: “Is it still a hole? Please say it’s still one hole.” · Mild Breeze: “Rank 371. I’ve been told not to let it change me.”
- **Reward:** 260 gold, 1 × `potion`.

### 7. MHA: “The Thank-You Wall” (`the-thank-you-wall`)

*What a fan should feel:* Being a hero is mostly getting people clear first, and it takes a team.

- **Giver:** Mrs. Oda, school crossing warden. Voice: brisk, proud, has a whistle and uses it. Sprite `npc_oldwoman`, City Streets, `herostreets` 12,14.
- **Second resident:** Kei, eight, sticky palms, wants to help. Sprite `npc_child`, City Streets, `herostreets` 21,20.
- **Campaign gate on the way:** none.
- **Offer:** “Someone’s been doing good deeds on my crossing without a licence. Three this week! I want a word with them. Mostly the word is “thank you”, but there’ll be another one after it.”
- **Reminder:** “Look for things that have been fixed by someone short. Then find Kei. That child is always exactly where they shouldn’t be.”
- **Thanks:** “Kei? EIGHT? …Right. One whistle, junior size. Rule one is on the back. You’re crossing warden Wednesdays. That’s how you start.”

Steps:

1. **Clue: A mended awning**, `herostreets` 17,17. “The market awning’s been stuck back up with something clear and stretchy. The repair stops at exactly the height of an eight-year-old on a crate.”
2. **Clue: A cat, retrieved**, `herostreets` 10,10. “The cat is fine. The drainpipe beside it has a line of small handprints going up it, and a line of long skid marks coming down.”
3. **Talk: Ask Kei what a hero does first** *(after 1, 2)*, `herostreets` 21,20. “I can stick to ANYTHING. So when the bad guys come, I’m going to stick to them! That’s right, isn’t it? That’s first?” **✘ Yes, get the villain** → “But Mr. Sato’s stall is right there, and he’s slow, and… oh.” **✔ First get everyone out of the way** → “I did that! With the cat! I didn’t know it counted!” **✘ First get a costume** → “I have one. It’s stuck to my wall.” Note: First you get people clear. Kei had been doing it all week.
4. **Fight: The Demolition Crew** *(after 3)*, `herostreets` 28,17. Wreckline (FIGHTER, PHYSICAL, hp ×0.45) + Backhoe (TANK, EARTH, hp ×0.5) + Tremor Tim (RANGER, GRAVITY, hp ×0.4). Base level 4, mechanics on the lead of the last round: `STAGGER`. All’s Justice feeling: three on three, all different jobs. Only Wreckline has STAGGER. GRAVITY turns off Block, so Tim goes down first. Kei has already cleared the street, and says so.

- **Landmark:** The Thank-You Wall, `herostreets` 15,15. A low tiled wall by Station Plaza covered in coloured paper notes. Blank tiles before; one note per step; a small whistle on a hook after.
- **Residents before / during / after:** Kei: “I’m not doing anything. What cat?” · Mrs. Oda: “Look low down. That’s my advice. Low down.” · Kei: “STOP. Look both ways. …Okay, go. I love this job.”
- **Reward:** 240 gold, 3 × `herb`.

### 8. Black Clover: “Forty Years Overdue” (`forty-years-overdue`)

*What a fan should feel:* Capital and village, what a book is for, and squads with real jobs in them.

- **Giver:** Fenwick Loam, lending clerk, castle library. Voice: whispers everything, including good news. Sprite `npc_scholar`, Clover Royal Capital, `clovercapital` 15,18.
- **Second resident:** Widow Marl, teaches reading in a barn. Sprite `npc_oldwoman`, Forsaken Realm · Village Edge, `forsaken` 12,18.
- **Campaign gate on the way:** none.
- **Offer:** “(whispering) A spell primer went out to Hage forty years ago and never came back. The fine is now more than the village. I don’t want the money. I want to know if it was any good.”
- **Reminder:** “(whispering) The lending card is by the shelf. The village is through the east road. Please don’t shout at anyone. I’ve never been able to.”
- **Thanks:** “(normal voice) Two hundred and six people? With ONE book? (whispering) Sorry. I’ve written “Renewed”. I’ve written it forty times, to be tidy.”

Steps:

1. **Clue: The lending card**, `clovercapital` 18,18. “Borrowed by “A. Marl, Hage”. Reason for loan: “I can’t do magic, but I can read it out to somebody who can.””
2. **Talk: Ask Widow Marl what became of the primer** *(after 1)*, `forsaken` 12,18. “Alder couldn’t light a candle. But he kept that book open on the barn table for thirty years. Pages like cloth now. What would you say he used it for?” **✘ He was hiding it** → “In the middle of a table? He couldn’t hide a biscuit.” **✔ He taught people to read with it** → “Two hundred and six. I’ve got the list. Some of them cast. All of them write to me.” **✘ He was looking for a cure** → “He never thought he was ill, love.” Note: Alder Marl taught two hundred and six people to read from one library book.
3. **Fight: Book-Burners’ squad** *(after 2)*, `forsaken` 22,14. Ember Wick (MAGE, FIRE, hp ×0.5) + Mend (HEALER, LIFE, hp ×0.5) + Bracket (TANK, EARTH, hp ×0.65). Base level 4, no boss mechanic. Quartet Knights feeling: a squad built from roles. Mend must go first or the fight never ends. WATER hurts both FIRE and EARTH, which rewards a player who reads the elements.
4. **Cache: The primer, wrapped in oilcloth** *(after 3)*, `forsaken` 14,12. “Every margin is full of handwriting, two hundred and six different hands. The last blank corner says “For whoever’s next.” Somebody has pressed a coin purse of potions into the spine.” Gives 1 × `potion`.
5. **Clue: Return the book** *(after 4)*, `clovercapital` 18,18 (same tile as step 1). “You slide it into the returns slot. A moment later it slides back out, stamped RENEWED.”

- **Landmark:** The Returns Slot, `clovercapital` 19,17. A tall bookcase-shaped kiosk in moss green, with one giant wooden book for a door and a brass slot. After the quest a ribbon of stamped cards hangs down one side.
- **Residents before / during / after:** Fenwick: “(whispering) Good morning.” · Widow Marl: “Shoes off, hands clean, sit anywhere.” · Fenwick: “(whispering) Someone came to join from Hage. They walked. They’d brought their own chair.”
- **Reward:** 230 gold, 1 × `orb`.

### 9. JJK: “The 25:10” (`the-2510`)

*What a fan should feel:* Curses made from ordinary misery, an ordinary place gone wrong, and stepping into somebody else’s ground.

- **Giver:** Ritsu Nakagami, night-bus dispatcher. Voice: deadpan, precise about times, frightened and hiding it badly. Sprite `npc_villager`, Tokyo Jujutsu High, `jujutsuhigh` 20,22.
- **Second resident:** Mr. Enda, retired driver, route 9. Sprite `npc_oldman`, Shibuya at Night, `shibuyanight` 28,14.
- **Campaign gate on the way:** Finger Bearer on Tokyo Jujutsu High.
- **Offer:** “There’s a bus on my board I didn’t schedule. Route 9, twenty-five past one—no. It says 25:10. There isn’t a 25:10. It’s been on time every night. Would you mind? I’d go, but I’d rather not.”
- **Reminder:** “Check the timetable at the campus station. Then the stop in Shibuya. Mr. Enda drove that route till it was cut. Please be back by… any time that exists.”
- **Thanks:** “Route 9, one night only, last service 25:10, terminates here. I’ve printed it and stamped it. Things like to be told when they’re finished. So do people.”

Steps:

1. **Clue: The timetable**, `jujutsuhigh` 30,21. “Someone has scratched one more line at the bottom of route 9. 25:10. Under Destination there are dozens of small, different scratches, and every one says “home”.”
2. **Clue: A stop with no sign**, `shibuyanight` 24,17. “The bench is worn in the middle and freezing. The gum, the ticket stubs and the odd glove are all ten years old. They’re arranged in a queue.”
3. **Talk: Ask Mr. Enda who still waits for route 9** *(after 1, 2)*, `shibuyanight` 28,14. “They cut the route on a Friday. Didn’t tell anyone. I drove past the depot and there they all were, waiting in the rain. So what do you suppose is stood at that stop now?” **✘ A dead driver** → “I’m right here, thank you.” **✔ All that waiting** → “Aye. Nobody died. Nobody even shouted. It just… stayed there and got longer.” **✘ A prank** → “Then somebody’s queued ten years for a laugh.” Note: The curse isn’t a person. It’s ten years of waiting for a bus that was cut.
4. **Fight: The 25:10** *(after 3)*, `shibuyanight` 21,22. The 25:10 (MONSTROSITY, PSYCHIC, hp ×1.7). Base level 5, mechanics on the lead of the last round: `INTIMIDATION`. You board its ground: INTIMIDATION halves ATK and DEF for the opening 3 turns, then lifts. Teach “survive the territory, then answer”. BLEED and DARK beat it. Use the biome backdrop, not a new arena.

- **Landmark:** The Stop That Isn’t There, `shibuyanight` 23,19. A bus shelter with the roof on upside down and a pale green clock whose dial goes to 26. The clock runs backwards before and stops at 25:10 after.
- **Residents before / during / after:** Ritsu: “It’s 25:04. I mean it isn’t. I mean that’s what it says.” · Mr. Enda: “Don’t sit on the bench.” · Mr. Enda: “I sat there last night. Nobody came. It was lovely.”
- **Reward:** 280 gold, 2 × `potion`.

### 10. Solo Leveling: “Reserved: Table Nine” (`table-nine`)

*What a fan should feel:* Ranks that get people wrong, a gate, and one person going in alone.

- **Giver:** Granny Bae, runs the porters’ lunch counter. Voice: warm, nosy, feeds people before asking questions. Sprite `npc_oldwoman`, Hunter Association, `hunterhq` 21,20.
- **Second resident:** Doyun, a porter with a bad knee. Sprite `npc_miner`, Double Dungeon, `doubledungeon` 14,24.
- **Campaign gate on the way:** Hwang Dongsuk on Hunter Association.
- **Offer:** “Table nine’s been booked every night for a month. Rank E, party of one. Pays up front, never comes. But every morning the plate’s clean and there’s a sack of gate stones on the chair. Eat something, then find out who.”
- **Reminder:** “There’s a sack under the table now. It came from the Double Dungeon, going by the dust. Doyun carries bags down there. Ask him nicely, his knee’s bad.”
- **Thanks:** “He’s been clearing it at NIGHT? So that Doyun’s lot don’t meet it by day? On my cold rice? No. Table nine gets hot soup. I’ll leave a flask at the gate.”

Steps:

1. **Clue: The sack on the chair**, `hunterhq` 23,20. “Low-grade stones, sorted by size and wiped clean. Tucked in the top is a list of the porters’ first names, and which stair each of them finds hard.”
2. **Clue: Stairs with chalk on** *(after 1)*, `doubledungeon` 18,25. “Every loose step has been marked in chalk. On the worst one somebody has laid a plank, and tested it, and laid a better plank.”
3. **Talk: Ask Doyun what’s been different lately** *(after 2)*, `doubledungeon` 14,24. “It’s been quiet. Nothing at the doors for a month. The Association says the gate got easier. Did it?” **✘ Gates do that** → “Not in my knee’s experience.” **✔ Someone comes before you and clears it** → “…My name was on that list, wasn’t it. With the stair. Nobody knows about the stair.” **✘ You got stronger** → “You’re kind. You’re wrong, but you’re kind.” Note: Someone clears the stair every night, alone, so the porters never meet what’s on it.
4. **Fight: What waits on the stair** *(after 3)*, `doubledungeon` 16,17. The Doorkeeper (TANK, DARK, hp ×3). Base level 4, format `duel`, mechanics on the lead of the last round: `DAMAGE_CHECK`. The 1v1 duel format: pick one fighter and go in alone. DAMAGE_CHECK stands in for a break gauge. Tonight table nine is late, so you take the shift.

- **Landmark:** Table Nine, `hunterhq` 21,18. A tiny round table with a RESERVED card, a huge steaming pot and a leaning stack of clean bowls under a paper lantern. After the quest there are two chairs.
- **Residents before / during / after:** Granny Bae: “Sit. You look like a rank E. That’s not an insult, that’s a portion size.” · Doyun: “Left side of the stairs. Trust me.” · Granny Bae: “I still haven’t seen a face. But the flask came back washed.”
- **Reward:** 260 gold, 2 × `meat`, 1 × `potion`.

### 11. Fate: “Eight Umbrellas” (`the-eighth-umbrella`)

*What a fan should feel:* Working out who a legend is from what they left behind, before you have to fight them.

- **Giver:** Mio Hayashi, lost property, Miyama Town. Voice: bright, methodical, loves a label. Sprite `npc_girl`, Fuyuki City, `fuyuki` 10,20.
- **Second resident:** Father-of-three Tachi, fishes under the bridge. Sprite `npc_fisherman`, Fuyuki City, `fuyuki` 19,17.
- **Campaign gate on the way:** none.
- **Offer:** “Seven umbrellas come in when it rains here. Always seven. Last night there were eight, and the eighth is made of sailcloth and older than the town. Someone very old got wet. I’d like to know their name before I write the label.”
- **Reminder:** “Three things were handed in along with it. I’ve put them back where they were found, because that’s how you do it properly. Read them together, not one at a time.”
- **Thanks:** ““Aldis, who took the ferry back.” I’ve done the label in good pen. She came in herself, you know. She read it twice, and she took the umbrella, and it stopped raining.”

Steps:

1. **Clue: A coin with no king**, `fuyuki` 14,20. “Silver, very worn. Where the king’s head should be there’s a rope and a flat boat. Someone was paid in fares, not taxes.”
2. **Clue: Wet hoofprints that aren’t**, `fuyuki` 24,16. “They look like hooves until you kneel. They’re the marks of a pole, pushed and lifted, pushed and lifted. Someone has been punting down a dry road.”
3. **Clue: A glove, left hand only**, `fuyuki` 28,23. “The palm’s worn through in one straight line, from rope. The right-hand one was never needed. She used that hand to pull people in.”
4. **Talk: Tell Tachi what kind of legend she is** *(after 1, 2, 3)*, `fuyuki` 19,17. “I saw a woman stood on the river last night. ON it. She nodded at me like I was a queue. King, knight or witch, d’you reckon?” **✘ A king who lost a crown** → “There’s no king on that coin. You said so yourself.” **✔ A ferrywoman who never turned anyone away** → “Then she’ll come at you like water does. Bring lightning. And let her go last, she’ll hate that.” **✘ A horse-rider** → “On a pole?” Note: She is Aldis, a ferrywoman. WATER: she’s weak to ELECTRIC and NATURE.
5. **Fight: Aldis, Who Took the Ferry Back** *(after 4)*, `fuyuki` 26,20. Aldis of the Ferry (RANGER, WATER, hp ×1.5). Base level 4, format `duel`, mechanics on the lead of the last round: `OVERWHELMING_POWER`. Extra feeling: the clues ARE the preparation. Set her element as learned in the pre-battle screen because the player worked it out. A duel, one champion each; her Resolve is the big reveal move. Aldis is our own invented legend.

- **Landmark:** The Eighth Hook, `fuyuki` 12,18. A lost-property stand with eight oversized brass hooks and seven dark umbrellas. The eighth is patched sailcloth in teal. After the quest the eighth hook holds a neat paper label.
- **Residents before / during / after:** Tachi: “Fish aren’t biting. They’re all looking the same way.” · Mio: “Three clues, one person. Don’t guess at two.” · Tachi: “She waved. I waved. Best night’s fishing I’ve had, and I caught nothing.”
- **Reward:** 300 gold, 1 × `orb`.

### 12. Fairy Tail: “Job No. 0” (`job-number-nought`)

*What a fan should feel:* A guild family, a silly job taken seriously, and a brawl that is mostly furniture.

- **Giver:** Bram Tockley, built the request board. Voice: loud, sentimental, blows his nose like a trumpet. Sprite `npc_blacksmith`, Magnolia, `magnolia` 17,18.
- **Second resident:** Old Sefferin, lives past the pond, never laughs. Sprite `npc_oldman`, Magnolia Woods, `magnoliawoods` 19,16.
- **Campaign gate on the way:** none.
- **Offer:** “Took the old board down to plane it, and look what’s behind it. Job number nought! First one ever pinned. “Make my husband laugh. Pay: 40.” It’s sixty years old and NOBODY TOOK IT! I can’t put a board up over that. I can’t!”
- **Reminder:** “Read the back of the card, that’s only polite. Then go and see if he’s still out by the pond. And watch the Table Flippers. They heard “guild business” and turned up.”
- **Thanks:** “(trumpet noise) He LAUGHED? At the TABLE? Pin it up. DONE. Job number nought, done. Forty, exactly, and I’ve added a bit. Sixty years of bits.”

Steps:

1. **Clue: The back of the card**, `magnolia` 15,17. ““He used to laugh at furniture. Never people. If something fell over he’d be gone for an hour. He’s stopped. I don’t want it to be because of me. — Odette””
2. **Talk: Visit Old Sefferin** *(after 1)*, `magnoliawoods` 19,16. “If you’re selling, I’ve got one. If you’re collecting, I’ve given. …Is that Odette’s writing? What did she want, then?” **✘ She wanted you to pay forty** → “She’d never. She’d have wanted fifty.” **✔ She wanted to hear you laugh** → “…Did she put that on a BOARD? Where people could SEE? Oh, she would. She would.” **✘ She wanted you to move house** → “I built this house. It leans. She said it was thinking.” Note: Odette paid forty for one laugh. Sefferin will come and see the board, if there’s a chair.
3. **Fight: The Table Flippers** *(after 2)*, `magnoliawoods` 16,19. Flip Dorrin (FIGHTER, RECKLESS, hp ×0.55) + Chair Leg Lou (FIGHTER, PHYSICAL, hp ×0.55) + Tidy Bess (TACTICIAN, WIND, hp ×0.5). Base level 3, no boss mechanic. A tavern brawl outdoors. RECKLESS hits for 2x and hurts itself, so Flip beats himself up if you Block. Barks are about the picnic table, not about death.
4. **Clue: One table, upside down** *(after 3)*, `magnoliawoods` 19,18. “All four legs in the air. It rocks once. It rocks twice. Behind you there’s a sound like a gate that hasn’t been opened in years, and then it won’t stop.”

- **Landmark:** The First Board, `magnolia` 15,19. A request board on two tree trunks, so thick with old layered paper that it has gone round at the edges. Card No. 0 sits in a brass frame at the top, stamped DONE after.
- **Residents before / during / after:** Sefferin: “No.” (That’s all. He’s very consistent.) · Bram: “I’m not crying, it’s sawdust. I’m a carpenter.” · Sefferin: “I went to the guild. A stool collapsed. I had to be carried home.”
- **Reward:** 240 gold, 2 × `fish`, 1 × `potion`.

### 13. Persona: “Every Clock but One” (`the-missing-hour`)

*What a fan should feel:* School by day, something else by night, friends who notice, and fights won by finding the weakness.

- **Giver:** Mr. Hoshide, clock mender, Paulownia Mall. Voice: gentle, literal, talks about clocks as patients. Sprite `npc_oldman`, Iwatodai, `iwatodai` 28,17.
- **Second resident:** Chiyo, third-year, falls asleep in class. Sprite `npc_girl`, Iwatodai, `iwatodai` 20,15.
- **Campaign gate on the way:** none.
- **Offer:** “Four clocks in this week, all the same complaint. Every night they lose a minute, and they lose it at the same time. Clocks don’t catch things from each other. People do. Would you make some house calls?”
- **Reminder:** “The dormitory, the school and the station. Listen to them, don’t only look. Then talk to young Chiyo. She’s the only person I know who’s MORE awake lately.”
- **Thanks:** “So she was being brave for one minute every night, all by herself, and the clocks noticed before we did. I’ve set hers right. I’ve told her where my shop is. It’s open late.”

Steps:

1. **Clue: The dormitory clock**, `iwatodai` 9,16. “It ticks, ticks, holds its breath, ticks. Somebody has stuck a note to the glass: “you too?” Underneath, in different pens, are four different people’s yeses.”
2. **Clue: The station clock**, `iwatodai` 25,22. “The second hand flinches at midnight. The bench under it has a school bag, a blanket and a flask on it, packed by someone who’d planned to be here a while.”
3. **Talk: Ask Chiyo what she’s doing at midnight** *(after 1, 2)*, `iwatodai` 20,15. “I’m fine! I’m just tired. There’s a… thing, at midnight, and if I look at it, it doesn’t go near the dorm. So I look at it. It’s only a minute. What?” **✘ You should have told a teacher** → “I told one. He said I should sleep more.” **✔ You don’t have to look at it alone** → “…Oh. I didn’t think that was one of the options.” **✘ Stop doing it** → “And then who does?” Note: Chiyo has been staring something down for one minute every night, so nobody else had to.
4. **Fight: The Minute That Stares Back** *(after 3)*, `iwatodai` 22,24. The Held Minute (MAGE, TIME, hp ×0.9) + Second Hand (ASSASSIN, SLEEP, hp ×0.5) + Second Hand (ASSASSIN, SLEEP, hp ×0.5). Base level 4, no boss mechanic. Weakness first: SLEEP folds to ELECTRIC and RECKLESS, TIME to DARK and GRAVITY. An extra-turn-on-weakness rule doesn’t exist and isn’t needed; let the learned-affinity display do it, and have Chiyo call out one affinity before the fight.

- **Landmark:** The Honest Clock, `iwatodai` 24,17. A street clock with four faces on a green iron stem, each a different style. Three tick out of step before; all four agree after, and one small window underneath stays lit.
- **Residents before / during / after:** Chiyo: “Hm? I’m awake. I’m always awake.” · Mr. Hoshide: “Tick, tick, breath. Hear it?” · Chiyo: “There’s five of us now. We bring snacks. It’s only a minute, but it’s a GOOD minute.”
- **Reward:** 260 gold, 2 × `potion`.

### 14. FMA: “What It Weighs” (`what-it-weighs`)

*What a fan should feel:* Nothing comes from nothing. Someone is cheating the sum, and the sum always notices.

- **Giver:** Ilse Brandt, toy mender, Central Avenue. Voice: practical, funny, can’t abide a bad joint. Sprite `npc_blacksmith`, Central City, `centralcity` 14,20.
- **Second resident:** Sergeant Moll, retired, keeps the station scales. Sprite `npc_oldman`, Central City, `centralcity` 29,19.
- **Campaign gate on the way:** none.
- **Offer:** “There’s a man mending things for free. Kettles, prams, a leg for old Moll. No charge! And everything he mends comes back a little light. I mend toys. I know what a thing weighs when it’s right. Bring me the difference.”
- **Reminder:** “There’s a kettle on the library steps he’s “fixed”. Look at the inside. Then get Moll to put it on the station scales. He’ll enjoy that.”
- **Thanks:** “So every kettle paid a spoonful, and all those spoonfuls are in his coat. Free, he said. Nothing’s free. Mine’s two coins and I tell you why. Here, take the difference. You weighed it.”

Steps:

1. **Clue: A kettle, mended free**, `centralcity` 9,14. “The patch is perfect. You can’t find the join. You CAN find a hollow under the handle where there used to be metal and now there’s a very neat nothing.”
2. **Talk: Ask Moll to weigh it** *(after 1)*, `centralcity` 29,19. “Kettle, one. Should be two pounds. It’s two pounds less an ounce. My new leg’s the same, now I think of it, I’ve been going round in circles. Where’s an ounce GO?” **✘ It vanished** → “Things don’t. I’ve run a scale for thirty years. Things get put somewhere.” **✔ He kept it** → “An ounce here, an ounce there. That’s not a mender. That’s a till with a hat on.” **✘ The scales are wrong** → “I’ll pretend I didn’t hear that.” Note: The mender skims an ounce from everything he fixes. It all adds up somewhere.
3. **Fight: Gauge and Tare** *(after 2)*, `centralcity` 25,22. Gauge (MAGE, EARTH, hp ×0.75) + Tare (FIGHTER, FIRE, hp ×0.75). Base level 3, mechanics on the lead of the last round: `ABSORB_FIRE`. Two alchemists who swap stock: Gauge gets ABSORB_FIRE, so Tare’s fire and yours both feed the wrong pan. WATER beats the pair. Exchange, expressed as elements.
4. **Cache: A coat that clanks** *(after 3)*, `centralcity` 26,19. “The lining is full of ounces: kettle, pram, buckle, half a trumpet. In the last pocket is a receipt book. He’d kept perfect records. He just hadn’t shown anybody.” Gives 1 × `orb`.
5. **Clue: Put the ounce back** *(after 4)*, `centralcity` 9,14 (same tile as step 1). “You set the scrap in the hollow and hold it. Ilse’s solder does the rest. It isn’t invisible. It’s got a seam like a scar, and it weighs two pounds exactly.”

- **Landmark:** The Fair Scales, `centralcity` 18,18. A giant iron balance: an empty dish on one side, a heap of tiny mended toys on the other. Tilted before, level after. No circles or symbols on it.
- **Residents before / during / after:** Sergeant Moll: “Walk in a straight line for me. No reason. I just like to see it.” · Ilse: “If it’s free, turn it over.” · Sergeant Moll: “Got my ounce back. Went straight to the pub. STRAIGHT.”
- **Reward:** 240 gold.

### 15. Soul Eater: “Half of a Pair” (`half-of-a-pair`)

*What a fan should feel:* Partners matching their wavelengths, crooked streets, and a fight you win together or not at all.

- **Giver:** Pim Ashgrove, keeps the practice racks. Voice: solemn, eleven, in charge and aware of it. Sprite `npc_child`, Death City, `deathcity` 14,20.
- **Second resident:** Bettan, bell-tuner at the city gate. Sprite `npc_blacksmith`, Death City, `deathcity` 30,17.
- **Campaign gate on the way:** none.
- **Offer:** “We have eleven pairs of tuning forks for partner practice. That’s twenty-two. I counted twenty-one, and I’m good at counting. The one left behind won’t stop humming. I think it’s calling.”
- **Reminder:** “Go to the rack and hold the fork that’s left. Then follow where it gets louder. Bettan at the gate knows about notes. She’s a bit deaf from it, so face her.”
- **Thanks:** “Twenty-two. They’re not the same note any more. I tried them together and it was… bigger. I’m not going to tune them back. Don’t tell anyone I said that, it isn’t in the rules.”

Steps:

1. **Clue: The fork that hums**, `deathcity` 12,19. “You pick it up and your teeth buzz. Turn towards the city gate and it’s nearly a tune. Turn away and it sulks.”
2. **Talk: Ask Bettan how to bring two notes together** *(after 1)*, `deathcity` 30,17. “WHAT? Oh, forks! The other one’s been out in the cold, it’ll have gone flat. So you’ve one sharp and one flat and they hate each other. Which one do you change?” **✘ The flat one. It’s wrong** → “WHAT? Wrong? It’s been outside, that’s all!” **✘ The sharp one. Be kind** → “Nice of you. Now that one’s miserable.” **✔ Both, a little** → “THERE you go. Meet in the middle. Works on forks. Works on my husband.” Note: Neither note is wrong. Each has to move a little.
3. **Fight: The Sour Note** *(after 2)*, `deathcity` 26,21. The Sour Note (MAGE, PSYCHIC, hp ×1.8). Base level 3, format `team`, mechanics on the lead of the last round: `STAGGER`. The 3v1 empowered team format is resonance: the whole team against one stronger foe. STAGGER punishes the slowest partner. DARK and BLEED beat it.
4. **Clue: The other half** *(after 3)*, `deathcity` 28,23. “It’s cold, bent and very flat. You hold both forks up. They wobble, complain, and then settle on a note neither of them was making before.”

- **Landmark:** The Pair of Forks, `deathcity` 14,17. Two leaning tuning forks, twice the player’s height, one violet and one amber, with a gap between them. After the quest a soft ring of light travels between them.
- **Residents before / during / after:** Pim: “Twenty-one. I’ve counted again. It’s still twenty-one.” · Bettan: “WHAT?” · Pim: “If you stand between them you can feel it in your knees. You’re allowed one go.”
- **Reward:** 240 gold, 1 × `potion`.

### 16. God of War: “The Brazen Toll” (`the-brazen-toll`)

*What a fan should feel:* Myth at a size that makes you look up, climbed and broken a piece at a time.

- **Giver:** Nikandros, keeps the ferryman’s accounts. Voice: gloomy, formal, secretly kind about small debts. Sprite `npc_dealer`, The Aegean Shore, `aegean` 12,17.
- **Second resident:** Phaidra, goatherd on the switchbacks. Sprite `npc_farmer`, The Mountain Path, `mountainpath` 20,18.
- **Campaign gate on the way:** Medusa on The Aegean Shore.
- **Offer:** “Four hundred dead at the harbour with no coin for the crossing. All of them were buried with one. I keep the accounts. Somebody is taking the toll before the toll. That is… it’s simply not done.”
- **Reminder:** “Look at the graves by the harbour road, then climb. Phaidra’s goats came down off the mountain last week and won’t go back up. Goats are rarely wrong.”
- **Thanks:** “Four hundred coins. I counted them twice, and I paid for the two that had melted. They’ve gone over. An old man asked me who’d done it. I put your name in the book. In the good column.”

Steps:

1. **Clue: Graves by the harbour road**, `aegean` 10,15. “Every grave’s been opened with great care, a single coin taken, and the earth patted flat again. The pat mark is a hand. It’s about the size of a door.”
2. **Talk: Ask Phaidra what frightened the goats** *(after 1)*, `mountainpath` 20,18. “The hill got up. I know how that sounds. It stood up, it jingled, and it sat back down. It’s been in the hollow ever since, and it’s warm. What sort of hill jingles?” **✘ One full of gold** → “I dug there as a girl. It’s full of worms.” **✔ One that’s been collecting coins** → “Then it isn’t a hill. It’s a purse! And it’s got FEET!” **✘ An earthquake** → “They don’t sit back down, love. Not politely.” Note: The thing in the hollow is a bronze giant, hoarding the coins of the dead.
3. **Fight: The Brazen Collector** *(after 2)*, `mountainpath` 28,20. Round 1: Its Heel (TANK, PHYSICAL, hp ×1.5); Round 2: Its Fist (FIGHTER, EARTH, hp ×1.4); Round 3: The Brazen Collector (MONSTROSITY, FIRE, hp ×2.4). Base level 5, mechanics on the lead of the last round: `ENRAGE`. Three rounds up one body: heel, fist, face. ENRAGE only on the last. Needs the quest-round hook (M2). The Collector is our own bronze giant; old myth has bronze men, but don’t use a named one.
4. **Cache: Four hundred coins** *(after 3)*, `mountainpath` 31,20. “They’re sorted by family. It had stacked them and stacked them. On the largest stack someone small has left a clay goat, and it had made a little wall around that.” Gives 2 × `potion`.

- **Landmark:** The Coin Stair, `aegean` 11,13. A short spiral stair of green bronze that goes nowhere, each step a giant coin with a plain wave on it. Empty bowls at the bottom before; one lit bowl per hundred souls after.
- **Residents before / during / after:** Phaidra: “Ask the goats. I’m only staff.” · Nikandros: “I regret to say the queue is now visible from the temple.” · Phaidra: “They’ve gone back up. One’s sitting on its head. The big one’s, I mean.”
- **Reward:** 320 gold, 1 × `elixir`.

### 17. Slime: “A Town Needs a Bell” (`a-town-needs-a-bell`)

*What a fan should feel:* Building a country out of neighbours: you win by making the deal, and you can see the town grow.

- **Giver:** Mudge, road-mender, elected bellmaker by accident. Voice: anxious, thorough, apologises to materials. Sprite `npc_miner`, Tempest, `tempest` 14,21.
- **Second resident:** Tallow, speaks for the lake folk, slowly. Sprite `npc_fisherman`, The Forest of Jura, `jura` 22,17.
- **Campaign gate on the way:** Gabiru on Tempest.
- **Offer:** “I said “somebody should make a bell” at a meeting, and now I’m Bellmaker. There’s a hat. We need clay, copper and a clapper, and each lot belongs to somebody different. I’m good at roads. Could you be good at people?”
- **Reminder:** “Copper from the hot-spring lane. Clay from the lake folk, if Tallow will have us. And then something heavy to hit it with. I’m wearing the hat. I don’t like it.”
- **Thanks:** “It’s a bit lumpy. It’s got everyone’s thumbprints in. It rang at noon and the orcs, the lake folk and the goblins all looked up at the same moment. I’m keeping the hat.”

Steps:

1. **Cache: Copper by the hot spring**, `tempest` 10,19. “A basket of old pans with a label: “For the bell. Mine’s the one with the dent. Hit it there, it likes it.” There’s a bottle in the bottom for whoever’s carrying.” Gives 2 × `herb`.
2. **Talk: Ask Tallow for lake clay** *(after 1)*, `jura` 22,17. “You… want… our bank. Last people… who wanted our bank… brought a wall. What… do you… bring?” **✘ Gold** → “We… live… in a lake.” **✔ A place in the ringing. You choose one of the hours** → “…Dusk. We… would like… dusk. Take… the good clay.” **✘ An army, to protect you** → “That… is what… the wall… said.” Note: The lake folk give clay in return for the dusk bell, which will be theirs.
3. **Fight: Surveyors with a wall** *(after 2)*, `jura` 16,18. Wall Foreman (TANK, EARTH, hp ×0.55) + Stake Runner (RANGER, RANGED, hp ×0.4) + Stake Runner (RANGER, RANGED, hp ×0.4). Base level 4, mechanics on the lead of the last round: `ENRAGE`. You’re protecting someone who made a deal with you, so Tallow stands behind the fight and comments after it. The Foreman leaves a very good iron post behind: the clapper.
4. **Clue: Ring it once** *(after 3)*, `tempest` 17,16. “Mudge hands you the rope and shuts both eyes. It isn’t a pretty sound. It’s round and a bit cracked and it goes all the way out to the trees, and somebody out there rings back.”

- **Landmark:** The Lumpy Bell, `tempest` 18,18. A timber frame that is built in stages: posts at the start, clay mould after step 2, and a broad patchwork copper bell after the last step, with a dozen different handprints.
- **Residents before / during / after:** Tallow: “…Hello.” (He started saying it before you arrived.) · Mudge: “Do I look like a bellmaker? Be honest. No, don’t.” · Tallow: “Dusk… is… ours. It is… very… good.”
- **Reward:** 260 gold, 3 × `herb`, 1 × `potion`.

### 18. Death Note: “The Man Who Was Never There” (`the-man-who-was-never-there`)

*What a fan should feel:* Almost no fighting. Statements, a contradiction, and saying the right thing to the right person.

- **Giver:** Aya Morishige, night records clerk. Voice: calm, dry, corrects your dates. Sprite `npc_librarian`, Kira Task Force HQ, `taskforcehq` 14,20.
- **Second resident:** Mr. Sugi, night guard at the East Car Park. Sprite `npc_guard`, Kira Task Force HQ, `taskforcehq` 27,20.
- **Campaign gate on the way:** none.
- **Offer:** “I have three witness statements about the same man on the same night. They agree on everything. Height, coat, time, the way he held his cup. I’ve worked in records for nineteen years. People don’t agree on EVERYTHING. Which of these is true?”
- **Reminder:** “Read all three where they were taken. Don’t look for the lie. Look for the thing none of them could have seen.”
- **Thanks:** “So there was no man. There was a very good description, handed round. I’ve filed it under Fiction. We didn’t have a drawer for that. We do now.”

Steps:

1. **Clue: Statement one: the baker**, `taskforcehq` 9,20. ““Grey coat, tall, a cup in his left hand. 23:40 by my shop clock.” The shop clock is behind the counter. It faces the counter.”
2. **Clue: Statement two: the student**, `taskforcehq` 27,11. ““Grey coat, tall, a cup in his left hand. 23:40, I checked my phone.” The student’s phone is on the desk as evidence. It was handed in at noon that day.”
3. **Clue: Statement three: the driver**, `taskforcehq` 31,16. ““Grey coat, tall, a cup in his left hand. 23:40.” There’s a coffee ring on the paper. It’s UNDER the ink. So the cup was there before the words were.”
4. **Talk: Put it to Mr. Sugi** *(after 1, 2, 3)*, `taskforcehq` 27,20. “You’ve read all three, then. I was on the gate. I’ll tell you what I told them: grey coat, tall, cup. So. Which of them’s lying?” **✘ The baker** → “He can’t see his clock from the front. But he thinks he did. That’s not lying.” **✘ The student** → “No phone, no time. And yet she’d swear to it.” **✔ None of them. You told them what they saw** → “…I only wanted somebody to have been there. It was a quiet night. It’s ALWAYS a quiet night. He got better every time I told it.” Note: Mr. Sugi invented the man and told all three witnesses, one at a time.
5. **Fight: The Man in the Grey Coat** *(after 4)*, `taskforcehq` 24,21. The Alibi (TACTICIAN, PSYCHIC, hp ×0.8). Base level 3, format `duel`, mechanics on the lead of the last round: `PETRIFIED_FEAR`. A short duel after the thinking is done: the story, told so often it stood up. PETRIFIED_FEAR = it was always one move ahead. Keep it short; the question is the real boss. DARK and BLEED beat it.

- **Landmark:** The Fiction Drawer, `taskforcehq` 16,20. A single giant filing drawer standing open on the plaza, card labels on the front, papers lifting in the wind. After the quest there’s a new brass label, and an empty grey coat on a hook.
- **Residents before / during / after:** Mr. Sugi: “Quiet night. Shame.” · Aya: “It was Thursday, not Friday. Go on.” · Mr. Sugi: “Miss Morishige says I should write them down. I’ve done a chapter.”
- **Reward:** 300 gold.

### 19. Overlord: “To Whom It May Concern” (`the-complaint`)

*What a fan should feel:* Fun from the monsters’ side of the desk: you are too strong for this, and everyone is terribly polite.

- **Giver:** Hobart Quill, complaints desk, Adventurers’ Guild. Voice: tired, scrupulous, stamps everything twice. Sprite `npc_scholar`, E-Rantel, `erantel` 14,20.
- **Second resident:** Mott, keeps the visitors’ book, Tomb Entrance. Sprite `npc_innkeeper`, The Great Tomb of Nazarick, `nazarick` 6,19.
- **Campaign gate on the way:** Clementine on E-Rantel.
- **Offer:** “I have a formal complaint from a party that entered a tomb and came out alive. They say it was TIDY. They say someone apologised. They want their fee back. I have to investigate. Nobody’s ever complained about surviving.”
- **Reminder:** “The form’s pinned on the plaza. The tomb’s across the bridge. Ask at the door. There’s someone at the door, apparently. With a book.”
- **Thanks:** ““Works carried out to a high standard. Staff courteous. One wall ambush mislaid.” I’ve stamped it Resolved. I’ve stamped it again. They’ve sent US a feedback form. It’s got five little skulls on it.”

Steps:

1. **Clue: The complaint**, `erantel` 18,15. ““1. Not one cobweb. 2. A skeleton held the door. 3. We were told ‘mind the step’. 4. There WAS a step.” It’s been signed by four adventurers and one very neat paw.”
2. **Talk: Ask Mott about the visitors** *(after 1)*, `nazarick` 6,19. “Party of four, yes. We’d prepared an ambush for them. Somebody forgot to put it out. It’s been noted. We should like to make it right. What do people LIKE in a tomb?” **✘ Treasure by the door** → “They’d only have to carry it. We thought of their backs.” **✔ To be frightened, and then win** → “And then WIN. (He writes this down.) That’s where we’ve been going wrong.” **✘ To be left alone** → “That’s the other sort of visitor, sir.” Note: Adventurers want to be frightened and then win. The tomb would like to rehearse.
3. **Fight: The Mislaid Ambush** *(after 2)*, `nazarick` 12,12. Round 1: Apologetic Skeleton (FIGHTER, ROT, hp ×0.2) + Apologetic Skeleton (FIGHTER, ROT, hp ×0.2) + New Starter (ASSASSIN, DARK, hp ×0.2); Round 2: The Rehearsed Horror (MONSTROSITY, DEATH, hp ×2.5). Base level 4, mechanics on the lead of the last round: `PETRIFIED_FEAR`. Round 1 is meant to be a walkover: the power fantasy. Round 2 takes the first 2–3 turns, then it’s a real fight. Round 1 falls in one round in simulation at levels 4, 15 and 40.
4. **Cache: A gift bag** *(after 3)*, `nazarick` 9,19. ““With the compliments of the management.” Inside: a bottle, a small candle shaped like a skull, and a card asking you to rate your terror from one to five.” Gives 1 × `elixir`.

- **Landmark:** The Complaints Bell, `erantel` 17,18. A marble pedestal with a desk bell the size of a cauldron and a “PLEASE RING ONCE” card. After the quest there’s a framed certificate and a second, politer card.
- **Residents before / during / after:** Mott: “Welcome. Please wipe your feet. Not on that one, that’s Gerald.” · Hobart: “Four copies. One’s for the dead. It’s a new form.” · Mott: “Four and a half skulls out of five, this week. He cried. In the good way.”
- **Reward:** 300 gold.

### 20. YuYu Hakusho: “The Empty Slot” (`the-empty-slot`)

*What a fan should feel:* A bracket, team fights one at a time, and a tough kid with a good heart.

- **Giver:** Tatsu, paints tournament brackets. Voice: fast talker, spirit-shy, can’t leave a blank space. Sprite `npc_dealer`, Sarayashiki, `sarayashiki` 16,20.
- **Second resident:** Coach Obuchi, ran the Eastside gym. Sprite `npc_oldman`, Sarayashiki, `sarayashiki` 26,19.
- **Campaign gate on the way:** none.
- **Offer:** “I paint brackets, right? Island job, big money. Five names a team. This lot’s sent four names and a gap. I’ve painted “TBA”. It keeps wiping itself OFF. I don’t do ghosts. You do the ghost, I’ll do the lettering.”
- **Reminder:** “There’s a gym bag on the square that nobody’ll move. Start there. Then find old Obuchi. If it’s a fighter, he taught it or he threw it out.”
- **Thanks:** “There. “Daigo.” Look at that, that’s my best D. It’s stayed on! Four minutes, it’s stayed on. …He can have the gold leaf. Don’t tell the client.”

Steps:

1. **Clue: A gym bag nobody moves**, `sarayashiki` 10,20. “Inside are two hand wraps, washed and rolled. A bus ticket for the port. A list of four names, and at the bottom, in the same hand, “and me!!” with the exclamation marks gone over twice.”
2. **Talk: Ask Coach Obuchi about the fifth name** *(after 1)*, `sarayashiki` 26,19. “Daigo. Hit like a door. Never won a bout. Stopped to pull a kid off the crossing, the morning of the boat. What’s he want off you, then? Revenge?” **✘ Revenge on the driver** → “On a delivery van? He’d have said sorry to it.” **✔ One proper match** → “…Aye. He would. Three rounds, and mean it. If you go easy on him he’ll know.” **✘ To be left in peace** → “Peace? Daigo? He used to skip in the bath.” Note: Daigo missed the boat saving a child. He wants one proper match.
3. **Fight: Daigo’s Corner: three bouts** *(after 2)*, `sarayashiki` 25,14. Round 1: Southpaw Nishi (FIGHTER, WIND, hp ×2.1); Round 2: Iron Yoko (TANK, EARTH, hp ×1.6); Round 3: Daigo (FIGHTER, ENERGY, hp ×1.5). Base level 4, format `duel`, mechanics on the lead of the last round: `ALMIGHTY_WILL`. Three 1v1 bouts; ask for a different fighter each time (a bracket, not a boss rush). Only Daigo has ALMIGHTY_WILL: he gets up once. No taunts. He says “Again!”
4. **Clue: The bag, lighter** *(after 3)*, `sarayashiki` 10,20 (same tile as step 1). “The wraps are gone. The bus ticket’s been punched. On the list, “and me!!” has a tick beside it.”

- **Landmark:** The Bracket Board, `sarayashiki` 18,16. A folding-screen bracket board as wide as a cart, painted in lacquer red and gold, with one slot flickering blank. After the quest it reads DAIGO in gold leaf.
- **Residents before / during / after:** Coach Obuchi: “Guard up. Not you. Well, yes, you.” · Tatsu: “It’s wiped itself again. That’s good paint!” · Coach Obuchi: “I heard the bag going last night. The rhythm was right, for once.”
- **Reward:** 300 gold, 1 × `potion`.

### 21. Chainsaw Man: “Exact Change” (`exact-change`)

*What a fan should feel:* Fears with teeth, terrible deals, and people who just want breakfast.

- **Giver:** Mrs. Tsuda, all-night laundromat, Back Alley. Voice: chain-drinks canned coffee, frightened of nothing but bills. Sprite `npc_shopkeeper`, Public Safety Tokyo HQ, `publicsafety` 11,19.
- **Second resident:** Hachi, night clerk at the corner shop. Sprite `npc_villager`, Tokyo at Night, `tokyonight` 12,19.
- **Campaign gate on the way:** Zombie Devil on Public Safety Tokyo HQ.
- **Offer:** “Something’s in my change machine. Puts in a note, gets nothing. I kicked it and it said “nearly”. I’ve got forty people’s socks in here and no coins. I can pay you in socks.”
- **Reminder:** “Feel under the machine. Then ask the kid at the corner shop, his till’s the same. And if it offers you anything, count your fingers first.”
- **Thanks:** “So it’s everyone who ever stood at a till and came up short. Well. I’ve put a jar on top. “Short? Take one.” It’s been full three days running. Can’t feed off that, can it?”

Steps:

1. **Clue: Under the change machine**, `publicsafety` 9,20. “Hundreds of coins, all one short of something. 99. 499. 1,999. They’re warm. They’ve been licked.”
2. **Talk: Ask Hachi what it offered him** *(after 1)*, `tokyonight` 12,19. “It talks out of the till. Said it’d clear my rent, all of it, and all I had to do was be a bit short. Just a bit. Forever. It’ll offer you one too. What’re you giving it?” **✘ An arm. I’ve got two** → “That’s what it WANTS you to think is cheap!” **✘ A year of my life** → “It said “deal” before you’d finished. From in there. Did you hear that?” **✔ Nothing. I’ve got exact change** → “…It’s gone quiet. I’ve never heard it go quiet.” Note: It feeds on being a little short. Exact change gives it nothing to hold.
3. **Fight: The Short-Change Devil** *(after 2)*, `tokyonight` 17,18. The Short-Change Devil (MONSTROSITY, BLEED, hp ×2.8). Base level 4, mechanics on the lead of the last round: `BLOODLUST`. Ugly trades: under 75% it heals 35% of what it deals, so Shields and Blocks starve it. LIFE and ICE beat it. It’s our own fear, drawn as a till drawer with too many teeth, and never a chainsaw.
4. **Cache: What fell out of it** *(after 3)*, `tokyonight` 18,20. “Coins, mostly. A bus pass. Nineteen odd socks. Mrs. Tsuda will want the socks.” Gives 2 × `meat`.

- **Landmark:** The Honest Jar, `publicsafety` 13,20. A pink-lit laundromat machine on a plinth, and on top of it a glass jar as big as a barrel. The jar is empty and the drum turns alone before; full of coins with a handwritten card after.
- **Residents before / during / after:** Hachi: “That’s 498. …You’ve got 497. Oh no. Oh, no no.” · Mrs. Tsuda: “If it says ‘nearly’, don’t answer.” · Hachi: “Someone paid for the person behind them. That went on for TWO HOURS.”
- **Reward:** 260 gold, 1 × `meat`.

### 22. Pokemon: “The Route That Sings” (`the-route-that-sings`)

*What a fan should feel:* Walking a route, looking properly at what lives there, and a battle that is really a conversation.

- **Giver:** Marlow Finch, first-week survey apprentice. Voice: thrilled, over-equipped, writes everything down. Sprite `npc_child`, Verdant Reach, `pokemon:verdant` 17,37.
- **Second resident:** Isolde, keeps the bell at Bellkeeper House. Sprite `npc_oldwoman`, Verdant Reach, `pokemon:verdant` 51,18.
- **Campaign gate on the way:** none.
- **Offer:** “I’ve got a map, a spare map and a hat! I’m doing the dusk survey of Bramblebank Trail. Something SINGS out there and it’s not in the guide. I’d go myself but I’ve been told to stay near an adult. You look like nearly one!”
- **Reminder:** “Three spots: the trail, the forest and the shore. Don’t chase anything, just look at what it left. Then ask Isolde in Copperleaf. She’s got a bell and she’s got opinions.”
- **Thanks:** “They were answering HER? So it’s not a new species. It’s a whole route saying good night! …That’s better. That’s going on page one. Can you spell “chorus”?”

Steps:

1. **Clue: Flattened grass on the trail**, `pokemon:verdant` 18,24. “There are lots of little nests in a half circle, all facing the same way. Nobody’s been fighting over the best spot. There’s even a gap left, for somebody late.”
2. **Clue: A stump with a groove**, `pokemon:verdant` 22,12. “It’s been tapped so often, in the same place, that the wood’s gone shiny. Three taps and a rest. Three taps and a rest.”
3. **Clue: Lines in the wet sand**, `pokemon:verdant` 54,31. “Something with flippers has drawn the same wave, over and over, right at the tide line. It’s redrawn it each time the sea took it.”
4. **Talk: Ask Isolde about three taps and a rest** *(after 1, 2, 3)*, `pokemon:verdant` 51,18. “Three and a rest? That’s how I ring the evening bell. Have done for fifty years. Nobody ever answers. What’s that to do with your singing?” **✘ They’re frightened of the bell** → “Then they’ve a funny way of showing it, sitting facing me.” **✔ They’ve been answering you all along** → “…Fifty years. I go in straight after, you see. For my tea. I never once waited.” **✘ It’s an echo** → “Echoes don’t save each other a seat.” Note: The whole route answers Isolde’s evening bell. She’d never stayed to hear it.
5. **Fight: Isolde’s evening battle** *(after 4)*, `pokemon:verdant` 49,19. existing card Eevee (hp ×1.4) + existing card Shinx (hp ×1.4). Base level 5, no boss mechanic. A trainer battle with existing cards, through the same shape as pokemonTrainer: polite, no villain. She asks for it: “Go on, then. While we wait for dusk.” Platinum and HGSS feeling: a small team against yours.

- **Landmark:** The Waiting Bench, `pokemon:verdant` 48,16. A long curved bench beside a small bronze bell on a leaf-shaped post. Empty before. After the quest three little cushions appear on it, in three different sizes.
- **Residents before / during / after:** Isolde: “Mind the rope, dear. It’s older than both of us.” · Marlow: “I’ve seen eleven things and I’ve drawn NINE.” · Isolde: “I take my tea outside now.”
- **Reward:** 240 gold, 3 × `herb`.

### 23. Digimon: “The File That Got Bigger” (`the-file-that-ate`)

*What a fan should feel:* Raising something, watching it change shape because of how it was treated, and a fight that evolves.

- **Giver:** Patch, archivist of Boot Village. Voice: tidy, quick, speaks in short lines. Sprite `npc_librarian`, Digital World, `journey:digital-world` 11,30.
- **Second resident:** Old Baud, slowest walker on the Signal Causeway. Sprite `npc_oldman`, Digital World, `journey:digital-world` 32,25.
- **Campaign gate on the way:** none.
- **Offer:** “One file. Seven kilobytes. Every time I open it, it’s bigger. I haven’t added anything. Yesterday it was looking at me. I should delete it. I can’t. Would you see where it goes at night?”
- **Reminder:** “It leaves crumbs. Packet Woods first. Then the causeway. Old Baud’s been walking it since dial-up. He’ll have been overtaken by it.”
- **Thanks:** “It only wanted somebody to open it. I’ve given it a folder. I’ve given it a name, too: “Seven”. It’s forty megabytes now. It’s asleep on the printer.”

Steps:

1. **Clue: Crumbs of code**, `journey:digital-world` 16,20. “Little bright bits, dropped in a line. Each one’s a scrap of something kind: “thank you”, “good night”, “saved successfully”. It’s been collecting them.”
2. **Cache: A nest of old attachments** *(after 1)*, `journey:digital-world` 22,12. “It’s made a bed out of birthday photos nobody opened. There’s a bottle in it, gift-wrapped. The label says “To: anyone”.” Gives 1 × `potion`.
3. **Talk: Ask Old Baud what it’s eating** *(after 2)*, `journey:digital-world` 32,25. “Went… past me. Twice. First time, it was the size of… a hat. I said “evening”. Second time… bigger. What’s it eating, do you think?” **✘ Memory** → “Everything eats memory, sonny. That’s not what makes them grow.” **✔ Being noticed** → “I did say… “evening”. And it went a bit pink. Well, well.” **✘ Other files** → “Then I’d be short… of a hat.” Note: It grows whenever somebody pays it attention.
4. **Fight: It wants to play** *(after 3)*, `journey:digital-world` 34,29. Round 1: Seven (7 KB) (MONSTROSITY, LIGHT, hp ×2.1); Round 2: Seven (7 MB) (MONSTROSITY, ENERGY, hp ×2.4); Round 3: Seven (7 GB) (MONSTROSITY, DRACONIC, hp ×1.3). Base level 5, mechanics on the lead of the last round: `REGENERATION`. One creature, three rounds, three elements: each round it has “grown” because you fought it. A playground tussle, not a kill. makeEnemy already gives a DRACONIC foe FIRE basics with a DRACONIC ultimate, so round 3 works as written (checked in Node).

- **Landmark:** The Open Folder, `journey:digital-world` 13,27. A standing manila folder three tiles tall, slightly open, with soft light inside. Small eyes blink in the gap before; after, a round sleeping shape and a name tab: SEVEN.
- **Residents before / during / after:** Old Baud: “Don’t… wait… for me.” · Patch: “It’s 9 KB. I only looked at it for a second.” · Patch: “It learned to say ‘saved’. It says it to everyone.”
- **Reward:** 260 gold, 2 × `fish`.

### 24. Naruto: “Three Sealed Notes” (`three-sealed-notes`)

*What a fan should feel:* A team of three, a “simple” mission that isn’t, three villages, and clones.

- **Giver:** Desk Officer Hatsu, hands out the small jobs. Voice: bored, sharp, secretly loves the D-ranks. Sprite `npc_captain`, Shinobi Lands, `journey:shinobi` 46,38.
- **Second resident:** Potter Isao, retired to Pottery Court. Sprite `npc_oldman`, Shinobi Lands, `journey:shinobi` 9,40.
- **Campaign gate on the way:** none.
- **Offer:** “One D-rank. Three notes, three villages, one address each. Don’t open them, don’t lose them, don’t run on my floor. It’s boring. It’s supposed to be boring. Bring me three receipts.”
- **Reminder:** “The Rain, then the canal, then the Sand. If anybody stops you on the road, count them. I’d count them twice.”
- **Thanks:** “Three receipts and no complaints. And you didn’t open them. …You want to know what they said? They said “Are you all right?” He sends them every year. That’s what the small jobs are FOR.”

Steps:

1. **Clue: First note: the Rain Market**, `journey:shinobi` 15,16. “A hand comes out from behind a shutter, takes the note, and stays there holding it. After a while a receipt’s pushed out. It’s damp, and not from the rain.”
2. **Clue: Second note: the canal steps** *(after 1)*, `journey:shinobi` 29,29. “Nobody’s here. There’s a dish with a stone on it, and under the stone last year’s note, and the year before’s, back and back. All opened. You add yours. There’s a receipt already signed.”
3. **Fight: Three identical couriers** *(after 2)*, `journey:shinobi` 24,41. Courier (ASSASSIN, WIND, hp ×0.35) + Courier (ASSASSIN, WIND, hp ×0.35) + Courier (ASSASSIN, WIND, hp ×0.7). Base level 5, no boss mechanic. Clones: three foes with the same name, sprite and element. Only the real one has the bigger health bar. Shuffle position with the engine RNG. ICE and ELECTRIC beat them. This is the first fight Naruto’s region has ever had.
4. **Talk: Third note: Potter Isao** *(after 3)*, `journey:shinobi` 9,40. “Another one? Every year he asks, and every year I don’t answer, because if I say “yes” he’ll worry, and if I say “no” he’ll come. What would YOU put?” **✘ “Yes.”** → “He’d be on the road by lunch.” **✔ “Come and see.”** → “Ha! He’ll grumble the whole way. …Give me a pen. The good one.” **✘ Don’t send anything** → “That’s nineteen years I’ve been doing that. How’s it look to you?” Note: Isao’s answer, after nineteen years: “Come and see.”

- **Landmark:** The Small Jobs Post, `journey:shinobi` 48,36. A squat wooden post with three brass letter slots at different heights, one for each village, and a straw hat on top. A paper crane sits on it after the quest.
- **Residents before / during / after:** Potter Isao: “Everything’s fine. Why? Who’s asking?” · Hatsu: “D-rank. D for Do It Properly.” · Potter Isao: “He came. He hated the food. He’s staying till spring.”
- **Reward:** 260 gold, 2 × `potion`.

### 25. AoT: “The Eleventh Lantern” (`the-eleventh-lantern`)

*What a fan should feel:* Supplies running out, a thing far too big, a very short window to strike, and somebody just like you across the water.

- **Giver:** Quartermaster Ilka Brandvold, counts out gas and blades. Voice: clipped, careful, knows every name on the roll. Sprite `npc_guard`, Wall Maria & Marley, `journey:wall-maria` 16,29.
- **Second resident:** Emil Karsten, warehouse hand, Marley. Sprite `npc_farmer`, Wall Maria & Marley, `journey:wall-maria` 76,30.
- **Campaign gate on the way:** none.
- **Offer:** “I send out ten riders with ten lanterns. Last night my watch counted eleven coming back. Ten riders. Eleven lanterns. I’ve checked my sums, my riders and my watch. See who’s walking behind them.”
- **Reminder:** “Start where they come in, at the breach. There’s a depot out past it we lost in spring. Take gas. Don’t be proud about it.”
- **Thanks:** “A deserter from over there, walking behind our people so they’d have a light at their backs. I can’t put that in the log. I’ve written “eleven lanterns, all accounted for”. That’s true, now.”

Steps:

1. **Clue: Tracks behind the column**, `journey:wall-maria` 26,25. “Ten horses, and one person on foot, always at the back and always on the side nearest the plains. They’ve been putting themselves in between.”
2. **Cache: The lost depot** *(after 1)*, `journey:wall-maria` 38,30. “It’s been swept. The good blades are oiled, the bad ones stacked for scrap, and there’s a tally in chalk that isn’t in our alphabet. They’ve been keeping it for us.” Gives 2 × `potion`.
3. **Fight: The Lantern-Follower** *(after 2)*, `journey:wall-maria` 46,24. Lantern-Follower (MONSTROSITY, PHYSICAL, hp ×3.2). Base level 6, mechanics on the lead of the last round: `DEATH_BLOW`. Commit or die: a huge foe that is manageable for five rounds and then takes 75% of someone. The engine warns one round early. At this HP the simulated win lands in round 7, so the first Death Blow usually falls. No limb targeting exists; don’t fake it in text.
4. **Talk: Take the lantern across the strait** *(after 3)*, `journey:wall-maria` 76,30. “That’s my brother’s. It’s got his bad solder. They told us he’d died a hero. They told us all sorts. Did he… what was he doing, over there?” **✘ Fighting your enemies** → “He’d a cough and flat feet. Try again.” **✔ Walking people home** → “That’s him. That’s him all over. He used to walk me to school. It was forty steps.” **✘ I can’t say** → “No. Nobody can, can they. It’s all right.” Note: The eleventh lantern belonged to Emil’s brother, who walked other people’s riders home.

- **Landmark:** The Lantern Rack, `journey:wall-maria` 15,23. A tall timber rack with ten iron lanterns in two rows and one empty hook set a little apart. After the quest an eleventh hangs there, with a clumsy blob of solder.
- **Residents before / during / after:** Emil: “Mind your back. Crate coming through.” · Ilka: “Ten out. Ten back. Every night. That’s the job.” · Emil: “I’ve put one in my window. It faces the water. It can’t hurt.”
- **Reward:** 320 gold, 1 × `tent`.

### 26. LoL: “Recruit Forty” (`recruit-forty`)

*What a fan should feel:* Lanes, waves, last hits, and everything that isn’t a champion.

- **Giver:** Tally-Keeper Orsk, counts the wave. Voice: gruff, literal, unexpectedly soft about recruits. Sprite `npc_dealer`, Crystalfront, `rift:crystalfront` 13,41.
- **Second resident:** Pike-Sergeant Dunnow, has stood in this lane since the beginning. Sprite `npc_guard`, Crystalfront, `rift:crystalfront` 28,32.
- **Campaign gate on the way:** none.
- **Offer:** “Six go out. Six don’t come back. That’s a wave. That’s how it’s always been. Only this morning six went out and FIVE didn’t come back. I’ve a recruit unaccounted for. Alive! There isn’t a column for it.”
- **Reminder:** “Look at the lane. Then ask Dunnow. The Sergeant’s seen more waves than the sea. Mind the bushes, somebody’s always in the bushes.”
- **Thanks:** “He’s gardening? In the JUNGLE? With a pike? …Right. New column. “Retired.” One. Let’s see if we can get it to two.”

Steps:

1. **Clue: Six sets of boots**, `rift:crystalfront` 24,34. “Six sets of small boot prints go up the lane in step. At the bend, one set stops. It turns round twice. Then it walks, quite slowly, into the trees.”
2. **Talk: Ask Dunnow why a recruit would stop** *(after 1)*, `rift:crystalfront` 28,32. “I’ve seen four thousand waves. Not one of them ever stopped. You walk up, you hit the thing, that’s that. So what’s he seen, at that bend?” **✘ The enemy** → “They all see the enemy. That’s the good bit.” **✔ Something he’d rather do** → “…There’s a flower there. By the bend. I’ve walked past it four thousand times. Huh.” **✘ A short cut** → “There’s only the one lane. That’s rather the point.” Note: Recruit Forty noticed a flower at the bend and stopped.
3. **Fight: Hold the lane** *(after 2)*, `rift:crystalfront` 38,27. Round 1: Ember Recruit (FIGHTER, FIRE, hp ×0.25) + Ember Recruit (FIGHTER, FIRE, hp ×0.25) + Ember Slinger (RANGER, RANGED, hp ×0.25); Round 2: Ember Recruit (FIGHTER, FIRE, hp ×0.25) + Ember Recruit (FIGHTER, FIRE, hp ×0.25) + Siege Cart (TANK, GUN, hp ×0.5); Round 3: The Splitpusher (FIGHTER, RECKLESS, hp ×2.5). Base level 5, mechanics on the lead of the last round: `ENRAGE`. Two waves (the second has the cart), then the champion who comes down the lane alone. RECKLESS makes him strong and careless. Small foes should fall in one good hit each.
4. **Clue: A garden in the brush** *(after 3)*, `rift:crystalfront` 29,38. “Four neat rows, watered from a helmet. A pike’s been stuck in the ground with beans growing up it. A very small voice in the bush says “Please don’t tell the wave.””

- **Landmark:** The Bean Pike, `rift:crystalfront` 15,42. A row of six recruit helmets on posts by the Nexus road. The sixth is upside down. Empty before; after the quest it’s a planter with beans climbing a pike and one white flower.
- **Residents before / during / after:** Sergeant Dunnow: “Eyes front. Lane’s that way. It’s ALWAYS that way.” · Orsk: “Five. I’ve looked under the desk.” · Sergeant Dunnow: “I stopped at the bend today. Just for a moment. Nice, isn’t it?”
- **Reward:** 300 gold, 4 × `herb`.

### 27. Souls: “The Unlit Name” (`the-unlit-name`)

*What a fan should feel:* Nobody explains. You read objects, learn a slow, deadly tell, and decide what it meant.

- **Start:** A headstone with no name at `souls_cemetery` 11,22. “Unnamed Headstone. The face has been left smooth. Three small holes are cut in the top, each the width of a taper. Two hold old wax. Whoever was meant to light the third has not come back.”
- **Campaign gate on the way:** every foe in Cemetery of Ash (two foes, then its boss).
- **Reminder (quest log):** (Quest log only) Three tapers. The stone, the shrine, the wall.

Steps:

1. **Cache: Taper Stub**, `souls_shrine` 18,18. “Taper Stub. A finger’s length of grey wax, pinched out and never relit. Shrine-keepers carried them to guide one another down unlit stairs. This one still smells of someone’s sleeve.” Gives 2 × `herb`.
2. **Clue: Two sets of scratches** *(after 1)*, `souls_wall` 20,18. “Two people counted the days here, side by side. One kept good order. The other’s marks grow shallow, and stop, and then go on again in the first one’s hand.”
3. **Fight: The Keeper of Tapers** *(after 2)*, `souls_wall` 19,13. Keeper of Tapers (SWORDSMAN, DARK, hp ×3.6). Base level 4, mechanics on the lead of the last round: `DEATH_BLOW`. The readable tell: every 6th round it strikes for 75% HP and the engine warns a round early. Block or die. One line of text in the whole fight: “It lifts the taper. It has done this before.” LIGHT and ENERGY beat it. Failing should send you to the bonfire map start.
4. **Clue: Light the third taper** *(after 3)*, `souls_cemetery` 11,22 (same tile as the start). “The third taper takes the flame without a sound. For a moment there is a name on the stone. By the time you have read it, it is yours to remember, and the stone is smooth again.”

- **Landmark:** The Three-Taper Stone, `souls_cemetery` 10,20. A low, wide headstone with three candle holes and a long spill of old wax down the front. The number of flames follows the quest: two, two, two, three.
- **Residents before / during / after:** (No residents speak. Examine before: “Two flames. One is a habit.”) · (During: “The wax is warm. You were not gone long, or someone else was here.”) · (After: “Three flames. They do not flicker together, but they are close.”)
- **Reward:** 300 gold, 1 × `orb`.

## 8. Rubric for Light (100 points, pass at 95)

| Area | Points | Full marks look like |
|---|---|---|
| **Fan recognition** | 20 | For at least 24 of 27, someone who knows the property names it from the giver's job, the place and the fight with the title hidden. No quest could be moved to another universe by changing names. |
| **Quest writing** | 20 | Every giver has a distinct voice. Clues prove something. Wrong answers are worth picking. Endings land. Quality level with `town_quests.js`. |
| **Fight identity** | 15 | Each fight expresses its world with real engine mechanics, the mechanic actually fires, and someone warns you first. Fair at low, middle and high level. |
| **World design and visuals** | 15 | 27 landmarks readable in 2D and 3D that change afterwards. Quest maps feel less generic, and twins are easier to tell apart. Matches Neon Harbor and Rimehold in PR #120. |
| **Technical quality and tests** | 15 | Every quest can be finished. Old saves load. Existing tiles unchanged. New tests catch a broken quest. `CLAUDE.md` portability rules kept, docs updated. |
| **Phone usability** | 10 | At 390×844, 375×667 and 844×390: chip, star and crown agree, text fits, nothing hides under the HUD. |
| **Originality** | 5 | All new names, words and art are our own. |

**Automatic fail, whatever the score:**
- any universe without a finishable quest;
- lost or changed save progress;
- a copied or lightly altered character, logo, scene, map or line of dialogue;
- a test weakened or skipped to make it pass;
- a loss that throws the player out of the universe.

**How to score**
- Play, don't only read. Finish at least ten quests in the browser, including Naruto, Souls, Attack on Titan (ferry), God of War (rounds), Solo Leveling (duel) and Death Note.
- Every lost point needs a reason and a file, tile or screenshot.
- The grader must not be the builder. Don't raise a score just to end the loop.
- Quality is judged on the weakest five quests as well as the best five.

## 9. Goku's push back (written before the build)

The plan's structure is right: one quest per universe, a few residents, a landmark that changes, no new battle rules. I kept that. What I did not accept is below. "Overruled" means the build differs from sections 5 to 7, and this section wins where they disagree.

### 9.1 The eleven challenges

| # | Verdict | What the build does, and why |
|---|---|---|
| 1 Step order | **Overruled.** 20 of 27 quests ran clue, clue, talk, fight, (cache). By the fourth universe a player would be ticking boxes. | 23 quests now have another shape: see 9.2. Four keep a plain one, because a plain detective order is right for a tavern debt or a lent book. |
| 2 Questions | **Overruled in part.** One right answer and two jokes is fine once. | Some questions now have no wrong answer: the choice is kept and changes the fight, the reward or the words later (One Punch Man, Fate, Soul Eater, Chainsaw Man, Digimon, Slime, League, Souls). One question is asked of an object, not a person (Death Note). |
| 3 Lone boss fights | **Accepted for some.** Swapping in more bodies does not make a fight feel like its series. | Changed where the theme asks for it: two-stage fights (Demon Slayer, Dragon Ball Z), three meetings with one creature (Digimon), an unfair warm-up (Overlord), bouts with a fresh fighter each time (YuYu Hakusho). |
| 4 Element claims | **Accepted, and made real.** A clue that says “bring lightning” has to show up in the affinity display or it is a lie. | A step can carry `knows`. Finishing it writes the weakness into the same affinity log that fighting does, and the pre-battle card says “You worked it out”. A test checks every claim against the element chart. |
| 5 Names | **One real clash.** Hisa is the woman who runs a rest house in Demon Slayer. | Now Omasa. No other name turned up in a search next to its series. A search that finds nothing is weak proof, so rare names stay on the list for a native reader. |
| 6 One Punch Man | **Overruled, whole quest.** A polite, low-ranked hero nobody credits, a supermarket receipt and a perfect hole are the lead's supporting cast and running jokes with the names removed. | New quest, “Threat Level: Pending”: a monster has joined the queue at the registry and nobody may sound the siren until its form is stamped. New clerk, new siren operator, new foe, new landmark. |
| 7 Demon Slayer | **Overruled.** The lamp boy worked on the train and the fight was in its front car. That is where the train story happens. | The quest never boards the train. It stays on the Shibuya streets with a lamp inspector. |
| 8 Rewards | **Accepted with a cap.** 180 to 320 gold sits under the town quests (290 to 450) and near one elixir (320). | Gold plus the shop price of the reward items may not pass 640, and a test holds it there. |
| 9 Twenty-seven landmarks | **Keep all 27.** Shared kits would bring back W4, the repeated props. | Each has its own drawing and its own 3D part list, with the same drawing helpers. |
| 10 Tile positions | **Accepted.** Walking distance was the only test. | Every landmark was looked at in 2D and 3D screenshots, and six moved because a roof or a tree hid them. The other sites were checked by routing, not by eye. A test keeps people, sites and landmarks off doors, off the old scenery and off each other. |
| 11 Death Note's duel | **Cut.** After three statements and a confession, a fight with a coat is a step down, and it was also the worst balanced. | No fight. The end is a decision about what to write in the file. |

### 9.2 Shapes

F fight, C clue, K cache, T talk, `*` a choice that is remembered, `?` optional.

| Shape | Quests |
|---|---|
| Fight first or in the middle | Demon Slayer F C T F C, Dragon Ball Z K F T F, Overlord C F T F K, Digimon F K F T* F |
| Ends on a talk | Bleach C T C F T, One Piece C T F T, Persona C T* C F T, Solo Leveling C K F T, Fairy Tail C T F T, Naruto C C F T, Attack on Titan C K F T |
| An answer or a side job changes the fight | One Punch Man C T* F C, My Hero Academia T C C C? F, Fate C C C T* F, Soul Eater C T* F C, Chainsaw Man C T* F K |
| No fight, or an optional one | Death Note C C C T T*, Slime K T* T F? C |
| Ends on a decision | League of Legends C T F(3) C*, Souls K C F C* |
| One fight in three rounds | YuYu Hakusho C T F(3) C (a duel each round), God of War C T F(3) K |
| A rest at the end, one clue optional | Pokemon C C C? T F C |
| Plain, with a last clue in 7ds | 7ds C T F K C, Black Clover, JJK, FMA |

### 9.3 What else I changed

- **God of War.** A bronze giant fought heel, fist and face is a famous boss from the second game (the [Colossus of Rhodes](https://godofwar.fandom.com/wiki/File:Colossus_3.jpg)). The grave thief is now a badger the size of a hill, which sorts what it digs up. The careful, door-sized pat marks suit a digger better anyway.
- **One Piece.** An island that breathes is too close to [Zou](https://breezewiki.discard.no/onepiece/wiki/Zou), which rides on a living animal. Ours is a raft: a garden built by a retired crew who missed the sea.
- **YuYu Hakusho.** Daigo died saving a child in traffic, which is how the series opens. The empty slot now belongs to Kichiro, a reserve who sat on the bench for nineteen years, was never called, and died at eighty-one, annoyed.
- **Solo Leveling.** An unseen E-rank who clears dungeons alone is the lead. Table nine is now booked for a crew of porters who are holding a door shut.
- **Persona.** Clocks that skip a minute at midnight paraphrase the hidden hour of the third game. The quest is now about an empty seat that everyone in class thinks is taken.
- **My Hero Academia.** A child with sticky hands is too near a classmate with sticky hair. Akari leaves glowing footprints, which also makes a better way to lead people out.
- **Naruto.** No straw hat on the landmark. It is a row of painted oars from the canal.
- **Two Pims.** Soul Eater's rack keeper is now Wren.
- **Health values.** Luffy's multipliers were tuned for his fights. The ones I changed were measured again (section 9.4).

### 9.4 Fights, measured again

Corrected in round 2. The first version of this table gave every round a fresh party. The game carries damage over, so the tool now does too: `node tools/world_quest_balance.js 120` plays a fight in several rounds as one chain, without a rest, and a fighter who falls stays down. The parties are three plain ones (no arms, titles, pets or card tricks), the engine's own AI chooses for both sides, and *two* and *one* are fighters taken from the same parties. Win rate and median rounds of battle:

| Fight | Three, Lv 6 | Three, Lv 15 | Three, Lv 40 | Two, Lv 6 | One, Lv 6 |
|---|---|---|---|---|---|
| The Wick-Pincher, second meeting | 100% · 3 | 100% · 3 | 100% · 3 | 100% | 98% |
| Grun, second stage | 100% · 5 | 99% · 4 | 99% · 4 | 100% | 86% |
| Bellgullet | 100% · 5 | 99% · 5 | 100% · 5 | 98% | 83% |
| The Chart Thieves | 98% · 5 | 99% · 5 | 100% · 5 | 98% | 92% |
| Number Two (all forms) | 100% · 3–7 | 100% · 4–7 | 100% · 4–7 | 100% | 92–98% |
| The Demolition Crew | 99% · 5 | 98% · 7 | 97% · 7 | 96% | 81–88% |
| The 25:10 | 100% · 5 | 100% · 5 | 100% · 5 | 98% | 57% |
| The Night Porter (plain / after listening) | 96% · 8 / 100% · 5 | 93% · 8 / 99% · 6 | 88% · 10 / 100% · 7 | 83 / 100% | 78 / 90% |
| Gauge and Tare | 97% · 4 | 98% · 3 | 98% · 4 | 94% | 84% |
| The Sour Note | 100% · 4 | 100% · 4 | 100% · 3 | 98% | 73% |
| The hill that got up, all three rounds | 99% · 10 | 98% · 11 | 99% · 12 | 88% | 82% |
| The crew bout in Tempest (optional) | 98% · 5 | 84% · 6 | 91% · 6 | 88% | 56% |
| The Rehearsed Horror | 98% · 5 | 99% · 5 | 98% · 6 | 96% | 87% |
| Three identical couriers | 93% · 3 | 95% · 3 | 93% · 3 | 92% | 82% |
| The Lantern-Follower | 98% · 7 | 100% · 7 | 100% · 7 | 92% | 46% |
| Hold the lane, all three rounds | 97% · 11 | 99% · 11 | 100% · 13 | 85% | 44% |
| The Keeper of Tapers | 99% · 6 | 100% · 7 | 100% · 7 | 98% | 73% |
| The card, all three bouts | 91% · 14 | 95% · 14 | 98% · 14 | 88% | 85% |

The other fights are at 98% or better for three at every level. The test asks for at least 85% for three at level 6 and 75% at level 15, 60% for two, and 35% for one in every fight that is not optional. It still checks that Damage Check and Death Blow turn up in at least half the battles that have them.

**Going in alone.** Foes in quest fights that are not duels are scaled down when fewer than three fighters are standing (`partyScale` in `js/world_quest_data.js`, applied with the same `applyFormat` that duels use). Three fighters meet the foes at full strength, and campaign fights are not touched. The panel says so: “With fewer of you, the other side holds back.” A lone hero at level 15 in the optional crew bout still wins only 37%.

### 9.5 Added during the build

- **Paving.** The study said twin street plans should differ in light (S3). Eighteen portal towns now have their own ground, in 2D and 3D, so Britannia and the Clover capital no longer look like one town.
- **Night light (S4).** The storm-sky cities are brighter in 3D, and street furniture on portal maps no longer turns into a black outline.
- **A missing line.** The God of War fight had three rounds and no words between them, which would have broken the result screen. The new test found it.

## 10. Light's review

### Round 1 · 2026-12-23 · `3074925` · 82/100 · **Fail**

**Return to Goku.** The quests are the best writing in the portal worlds, every one can be finished, and the landmarks give each town a face. Three things stop a pass. One landmark carries an emblem that belongs to its series, which is an automatic fail. The game hides the last line of every fight. In landscape, most quest fights open with the Battle! button cut off or out of sight.

| Area | Score | Evidence and deductions |
|---|---:|---|
| Fan recognition | 17/20 | About 24 of 27 can be named with the title hidden. The best are League of Legends, Overlord, Chainsaw Man, Solo Leveling and Fate. **−1** Persona: a shy transfer student and a monster made of things unsaid is a Jujutsu Kaisen curse with the names changed, and nothing in the quest needs Iwatodai (`js/world_quest_data.js`, `the-seat-by-the-window`). **−1** God of War: a cosy badger with a goatherd's song has the ferryman and the scale, but not the harshness or the gods as opponents. **−1** Bleach: the waiting child fits any ghost story, and the Hollow gets one line. |
| Quest writing | 16/20 | Voices are distinct, wrong answers are worth picking and the endings land. **−2** The payoff of a fight is written and then hidden: 31 victory lines, and the four lines between the God of War and League rounds, appear only if the player opens the Notes tab of the results, because Loot is always shown first ([screenshot](world-quests/light-hidden-victory-line.jpg); `showBattleResults` in `js/game.js`). **−1** 52 giver lines can never appear: the second idle line and the "during" line of all 26 givers. An offer uses only the first idle line, and an open quest always repeats the reminder. I spoke to Omasa three times and got the same sentence three times. **−1** Repeated numbers: "forty" 30 times across 16 quests and "nineteen" 14 times across 7, with "nineteen years" in three of them (Death Note, YuYu Hakusho, Naruto). A player who does five quests will hear it. |
| Fight identity | 13/15 | Regeneration, Death Blow, Damage Check and the duels turn up and somebody warns you first. **−1** The table in 9.4 gives each round a fresh party, but the game carries damage over. Chained, *Hold the lane* falls from 100% to 74% at level 6 and 75% at level 10, and *The hill that got up* to 95% and 93%. I lost its last round once in the real game. **−1** Alone, most fights are close to hopeless; see Balance below. |
| World design and visuals | 12/15 | Strong set: [the best four](world-quests/light-best-landmarks.jpg). The paving does separate the twin towns. **−1** Fate's stand barely changes: a puddle leaves and a small coin arrives ([before and after](world-quests/light-umbrella-before-after.jpg)). **−1** Pokemon's bench, which is the ending of the quest, is behind a tree and the player in 3D (`pokemon:verdant` 45,16). **−1** Souls: in 3D the stone is dim and squeezed between portal and bonfire (`souls_cemetery` 10,20), and in 2D the portal button covers its face. League's helmets are the same ice blue as the crystals beside them in 2D ([all three](world-quests/light-hard-to-see.jpg)). |
| Technical quality and tests | 14/15 | No broken quest, no page errors, old save intact, no tile moved, no old test changed. **−1** The new browser test ends fights by setting the winner, checks that the panel is inside the screen but not its button, and never looks for the victory line. It passed with both of the main faults present. |
| Phone usability | 7/10 | The chip led me correctly through every step of all 27 quests. All replies fit at all sizes. **−2** At 844×390 the Battle! button is not fully visible in 25 of 31 quest fights and completely out of sight in 12, with no sign that the panel scrolls ([Attack on Titan](world-quests/light-landscape-battle-button.jpg)). At 375×667 it is cut in Solo Leveling's duel. **−1** Someone following any main-world side quest gets "Portal back to Willowmere" as the first instruction in a new universe, instead of the local giver (`followed` in `js/journal.js`). |
| Originality | 3/5 | **−1** The Returns Slot is a giant green book with a gold four-leaf clover on its cover, on a Black Clover map ([2D and 3D](world-quests/light-clover-emblem.jpg); `js/world_quest_props.js` and `js/world_quest_models.js`, `forty-years-overdue`). A clover on a book's cover is that series' signature prop. **−1** Nana Pim's "Mind my cloud, dear, it's parked" gives a new Dragon Ball character a personal cloud to ride, which is that series' best-known vehicle. |

**Automatic fails.** One: a lightly altered copy, for the clover book. The cloud is a passing line with nothing drawn, so I count it as a required fix and not a second automatic fail. None of the others apply: all 27 can be finished, saves survive, no test was weakened, and losing never leaves the universe.

#### Every quest in a line

*Named?* means with the title hidden. *Movable?* means by swapping names only.

| Quest | Named? | Movable? |
|---|---|---|
| Demon Slayer | Yes: lamps, a thing that hunts in the dark and gets up again, dawn | No |
| 7ds | Yes: a tavern slate, seven names, a polite giant | Hardly |
| Dragon Ball Z | Yes: heavy planet, Snake Way, "delivery strength" | No |
| Bleach | Probably: white sand, a ledger of souls, a thing that ate the bell | The boy, yes |
| One Piece | Yes: an island charts can't hold, three against a crew | No |
| One Punch Man | Yes: threat levels and forms | No |
| My Hero Academia | Yes: licences, a small power, rescue before fighting | No |
| Black Clover | Yes: capital against village, magic against none | Hardly |
| Jujutsu Kaisen | Yes: a curse made of ten years of waiting | No |
| Solo Leveling | Yes: ranks, porters, one person through the gap | No |
| Fate | Yes: name the legend from its relics, then duel it | No |
| Fairy Tail | Yes: request board, crying carpenter, flying table | Hardly |
| Persona | Unsure: school, buns, a monster of unsaid words | Yes, to Jujutsu Kaisen |
| Fullmetal Alchemist | Yes: nothing is free, and an ounce goes somewhere | No |
| Soul Eater | Yes: two halves that must meet in the middle | No |
| God of War | Probably: coins for the ferry, a beast fought in parts | To any Greek setting |
| Slime | Yes: neighbours turned into a town | No |
| Death Note | Yes: testimony, and what a written name can do | No |
| Overlord | Yes: a tomb that wants good reviews | No |
| YuYu Hakusho | Yes: a restless spirit and a five-name team bracket | Hardly |
| Chainsaw Man | Yes: a devil of a petty fear that offers a deal | No |
| Pokemon | Yes: survey, route, friendly battle | No |
| Digimon | Yes: a file that becomes what you make of it | No |
| Naruto | Yes: D-rank errand, copies, three old teammates | No |
| Attack on Titan | Yes: lanterns, a giant, and kindness across the sea | No |
| League of Legends | Yes: the minion who left the wave | No |
| Souls | Yes: item text, no giver, a telegraphed blow | No |

**Best five:** League of Legends, Overlord, Solo Leveling, Naruto, Attack on Titan. **Weakest five:** Persona, God of War, Bleach, One Piece (the retired crew is met only in one line of text), 7ds (a good joke whose barrel is found, then left behind).

#### Balance

- **The Hush, 57%.** Not a problem. That number is for a level 4 party, and portals open at level 6, where three fighters win 94% in four rounds.
- **Keeper of Tapers, 14 rounds.** Not a problem either. At level 6 it is 100% in seven rounds, just past the first Death Blow, which is what the fight is for.
- **Lone fighters.** A real problem, partly answered by the warning. At level 6 the opening campaign fights I measured are mostly won alone (median 94%). Most quest fights are won 0–20% of the time alone and the duels 96–100%. In the browser a lone level 6 hero lost to the Table Flippers ten times before winning, and lost to the Sour Note seven times without a win before I stopped the run. Two fighters win 44–100%.
- **Rounds.** A party that rests between rounds is safe, because won rounds are kept. “Rest first” is offered after each round, but nothing on that first page says a won round is kept.

#### Required fixes, in order

1. **Remove the clover from the book** (automatic fail, 1 point). `js/world_quest_props.js` and `js/world_quest_models.js`, `forty-years-overdue`. Use something from the quest: a date stamp, or an open hand and a candle. Fixed when no clover is on the book, door or cards in either view.
2. **Show the line that ends the fight** (2 points). `showBattleResults` and `endBattle` in `js/game.js`. Show `won` and `between` on the first results page, or say them in the world or in the next round's panel. Fixed when a player who only presses the pink button reads "It stays down" after the Wick-Pincher and the line about the second paw in God of War. Test it.
3. **Keep Battle! on the screen in landscape** (2 points, plus 1 with the test below). `preBattle` and `css/style.css`. Pin the button row to the bottom of the panel, or put tactics beside the foes. Fixed when the button is fully inside the panel, without scrolling, for all 31 fights and every variant at 844×390, 375×667 and 390×844.
4. **Make the browser test look at both** (1 point). `tools/test_world_quests_browser.cjs`. Assert the visible button and the visible ending line, and play at least one fight with auto-battle instead of setting the winner.
5. **Let givers use all their lines** (1 point). `discussQuest` in `js/game.js`. While the quest is open, say the "during" line before the reminder. Use the second idle line when the player comes back after "Maybe later". Fixed when none of the 52 lines is unreachable, checked by a Node or browser test.
6. **Make three landmarks readable** (3 points). Fate: change the silhouette, for example the sailcloth umbrella open and dry on top of the stand. Pokemon: move the bench, or the point it is seen from, so the seat and cushions show in 3D. Souls and League: lift the stone away from the portal and bonfire and light its face; give the helmets a warm colour. Fixed when before and after can be told apart at 390 px without reading.
7. **Greet people in the universe they enter** (1 point). `followed` in `js/journal.js`. If the followed quest lies outside this universe, show the local giver or local quest and keep the saved choice for later. Fixed when arriving in Shibuya with Road Watch followed shows Omasa.
8. **Ground the three weakest quests** (3 points). Persona needs something only Persona has, in our own words: the train and the tower on the skyline, a bond that grows, or a foe that is knocked flat by its weakness. God of War needs weight: let the badger hoard because of something the gods did, and let somebody be angry about it. Bleach needs the Hollow to matter: why it could not bear the bell belongs in a clue or a talk before the fight.
9. **Measure rounds the way they are played** (1 point). Carry damage in `tools/world_quest_balance.js`, correct 9.4, and ease *Hold the lane* or heal a little between rounds. Fixed when a level 6 party wins the whole chain at least 85% of the time.
10. **Give a lone hero a chance** (1 point). Scale foe health or numbers by party size for the fights that are not duels, or let a companion from the quest stand in. Fixed when one level 6 fighter wins at least 35% of each required fight, and three still see the special rule.
11. **Vary the numbers** (1 point). Keep "forty" in Black Clover, Persona and League, and "nineteen years" in YuYu Hakusho. Change the rest.
12. **Drop the cloud** (1 point). `js/world_quest_data.js`, Nana Pim's first idle line. Give her a vehicle of our own.

Fixes 1 to 7 and 12 are worth 12 points and reach 94. A pass also needs one more point from 8 to 11.

#### Nice to have

- Fairy Tail's board reads "NO" in 3D and a bare circle in 2D. Write "No. 0" or just a large 0.
- The chip says a name twice ("Quartermaster Ilka Br… / Meet Quartermaster Ilka B…"). The role is already in the data and would say more.
- Long world labels run off the right edge ("Willowmere Portal" and "Hidden Leaf Tool Depot" in Konoha). The marker code is the same as in `415b96e`, so no deduction.
- The Digimon folder stands beside a tall roof in 3D but its opening and the sleeper stay visible. The Souls arrival speech is older than this change. No deduction for either.
- The toast about a weakness covers Cancel for a moment in the next pre-battle panel, which already shows the same line.

#### What I played, and the checks

- **Played to the reward, by following only the chip:** all 27, in touch-enabled Chromium, with real walking, taps on replies and auto-battle at 4× speed. That covers the ferry, three rounds, all three duels, Death Note's decision and the Souls quest with no giver. Sizes were spread: 390×844, 375×667 and 844×390, with 2D for most and centered 3D for God of War, Solo Leveling, Digimon, One Piece and Jujutsu Kaisen. Parties of three at levels 6 to 10, except Fairy Tail, finished alone. I started Soul Eater alone, stopped it after seven losses and finished it with three. My fixture set the starting party, healed it between fights, and marked campaign gate bosses as beaten.
- **Lost on purpose** in Naruto, Souls and God of War by setting the party to 1 HP, and lost for real in God of War, Fairy Tail and Soul Eater. Every time the party woke in the same universe and could try again.
- **Old save:** made by the real `415b96e` build with a finished and a half-finished quest and a player standing where the lamp now is. Loaded here, only three things changed: one step aside, the new "been here" key and an empty default.
- **Landmarks:** all 27 before and after, in 2D and centered 3D at 390×844 with a full party.
- **Tests at `3074925`:** 39 of 39 Node tests pass. `test_world_quests_browser`, `test_souls_journey_browser`, `test_towns_browser`, `test_region_services_browser`, `test_arcade_style_browser` and `test_portal_focus_browser` all pass. `simulate.js 1 20` completes. I did not run the other browser tests or use a physical phone.
- **Only read:** answers I did not pick, and the optional My Hero Academia and Pokemon steps.
- **Portability:** the rules and data run in Node, use the engine's random numbers and keep plain saved state. `docs/GODOT_PORT.md` covers the new files.

### Round 2 · 2026-12-23 · `11a612c` · 96/100 · **Pass**

**Pass, with three small fixes to make before release.** All twelve findings from round 1 are fixed in the running game, not only in the table in 11.1. The five weakest quests are now among the good ones. What is left is one name I should have caught last time, two faults in the shared panel before a fight, and one landmark.

| Area | Score | Evidence and deductions |
|---|---:|---|
| Fan recognition | 20/20 | All 27 can now be named with the title hidden. Persona needs its school, train and tower. God of War has gods worth being angry at. In Bleach you learn who the Hollow was before you free him. |
| Quest writing | 20/20 | Every ending line can be read, givers use all their lines, and the repeated numbers are gone. The caretaker's key marked HOME and Phaidra's “Tell them it was the GOATHERD!” are as good as anything in the towns. |
| Fight identity | 15/15 | Rounds are measured as they are played. At level 6 three fighters win every fight at least 87% of the time and one fighter at least 40% (60 battles each). |
| World design and visuals | 14/15 | Fate, Pokemon, League and Black Clover now read at a glance ([after the quest](world-quests/light-round2-landmarks.jpg)). **−1** Souls is still the hardest to read. In 3D its face is brown on dark red. In 2D the label “A headstone with no name” lies across the blank face it describes (`souls_cemetery` 14,14, with the marker at 16,15). |
| Technical quality and tests | 15/15 | No old test changed, and the new checks are stricter than the ones they replace. The intermittent failure is a real fault that the test caught, so it is counted once, under phone usability. |
| Phone usability | 8/10 | Battle!, Duel and Cancel fit in every panel I opened at all three sizes. **−1** A late pop-up can cover them; see below ([screenshot](world-quests/light-round2-toast-over-buttons.jpg)). **−1** Against a portal boss the Duel button is now in the fixed footer, but the choice of duelist is out of sight below it at 375×667 and 844×390. A player can start a duel without seeing who will fight ([screenshot](world-quests/light-round2-duel-picker.jpg)). Before this change the button sat under the choice. |
| Originality | 4/5 | **−1** “Old Brock”, in the God of War quest, sounds the same as Brok, the dwarf blacksmith of the two Norse games. |

**Automatic fails.** None. Brock is a giant wild badger and shares nothing with the blacksmith but the sound of his name, so he is not a copy. The name was there in round 1 and I missed it.

#### The twelve findings

| # | Result | How I checked |
|---|---|---|
| 1 Clover | Fixed | The Date Stamp in 2D and 3D, before and after |
| 2 Hidden endings | Fixed | 21 results pages in 13 quests: every line shown was whole and uncovered |
| 3 Battle! button | Fixed | Quest, ordinary, boss, campaign, tower, rift and portal boss panels at three sizes |
| 4 Browser test | Fixed | Read it, and ran it twice |
| 5 Givers' lines | Fixed | Talked to Omasa before, during and after the boss news |
| 6 Landmarks | Fixed, Souls partly | Seven landmarks before and after, in 2D and 3D |
| 7 Arrival chip | Fixed | Road Watch followed into Shibuya, the Aegean and Iwatodai: each names the local giver, and the choice is kept |
| 8 Weak quests | Fixed | Played all five to the reward |
| 9 Rounds | Fixed | Balance table, and both chains played |
| 10 Lone hero | Fixed | Fairy Tail won alone at the first try, after ten losses in round 1. Soul Eater won alone at the third, after none in seven |
| 11 Numbers | Fixed | Counted. “Nine” is now the most common, but nearly always for a reason |
| 12 Cloud | Fixed | The goose is better |

#### The intermittent test failure

**A player can hit it.** It is not only a race in the test. When the music changes, the new song starts about half a second later, after the old one has faded. If the song is new to the boombox, a “New song” pop-up appears at the bottom of the screen for 2.6 seconds, above any open panel. Opening a panel clears older pop-ups, but not one that arrives afterwards.

- With the panel open and music on, a song change covered Cancel in *The hill that got up* at 375×667. I tapped Cancel through the pop-up and nothing happened.
- A song that ends while the player is reading does the same. I ended the song by hand to show it.
- In the test, `town:0` starts a new song just before the loop over all the panels, so the pop-up lands on whichever panel is open. The timing fits `threat-level-pending`, but I did not catch that exact failure, and both my runs passed.
- It is short and does no harm to a save. But it blocks a button, so it is a required fix.

#### Originality of the new work

- **Chiyo and the tower.** Ours. A quiet girl who guides you by phone does the job a navigator does in each Persona game, and she is alone in noticing the tower, which is close to how one of them is introduced. Her story, look, voice, notebook and buns are her own, and she has no special power in the fight. No deduction. Keep it that way: don't give her a scanning power or a rescue from the tower.
- **Brock and the bailiff.** The badger, the coins, the landslide and the tax are ours. No scene or line from the games. The name has to change.
- **Captain Josune's crew.** Ours. Old pirates who built a garden for their cook share a trade with the series and nothing else. Nobody wears a hat, tells a dream or finds a treasure.
- **The date stamp.** Ours, and funnier than the book.
- **Everything else.** I read every changed line, and the names of all residents, foes and landmarks. Nothing else to flag.

#### The Souls quest

It earns its place. It has no giver and no greeting, only a blank stone, item text and three choices for a name nobody can read. It is found by looking, as it should be. The Keeper's Death Blow is announced a round early, and I lost once and won once. The answer you choose is what the stone then says. Only the lighting and label of the stone hold it back.

#### Required fixes before release

1. **Keep pop-ups off the buttons** (1 point). `toast` in `js/game.js`. Hold pop-ups while a panel before a fight is open, as is already done for the ending line, or show them at the top. Fixed when a new song starts at any moment with the panel open and all buttons can still be pressed at three sizes. Make the test start a song on purpose, so it no longer depends on luck.
2. **Rename Brock** (1 point). `js/world_quest_data.js`, `the-brazen-toll`, and sections 7 and 11 here. Any badger name that is not in a God of War or Pokemon cast. Fixed when no “Brock” is left in the quest.
3. **Show who will duel** (1 point). `formatButtons` in `js/game.js`. Put the name on the button (“Duel · Nara”) and update it with the choice, or put the choice above the tactics. Fixed when the chosen fighter's name can be seen without scrolling at three sizes.

None of these needs another full review. A screenshot or test for each is enough.

#### Nice to have

- Souls: light the front of the stone in 3D, and put its marker label below the stone or on the other side (1 point).
- Long foe rows run past the right edge of the panel at 375 and 390 px, for example All For One in the Crown Rift. The build at `415b96e` does this too, so no deduction.
- In landscape the “Most damage” card on the results page is cut at the bottom edge. It scrolls.

#### What I played, and the checks

- **Thirteen quests from start to reward**, following the chip, with real taps and auto-battle: Persona, God of War, Bleach, One Piece, 7ds, Souls, Pokemon, Fairy Tail (alone), Soul Eater (alone), League of Legends, Fate, Black Clover and One Punch Man. No page errors. Five were in 3D. My setup healed the party after each fight and marked campaign gate bosses as beaten.
- **Losses:** one on purpose in Souls, and real ones in God of War (round 3) and Soul Eater. The party woke in the same universe each time, and God of War went on from round 3.
- **Shared panels and results:** nine kinds of ordinary, boss and campaign panel, and four results pages, at three sizes.
- **Tests at `11a612c`:** 39 of 39 Node tests pass. `test_world_quests_browser` passed twice in two runs. `test_arcade_style_browser`, `test_souls_journey_browser`, `test_portal_focus_browser` and `test_region_services_browser` pass. I did not rerun `simulate.js` or the other browser tests.
- **Only read:** the answers I did not pick, and the 14 quests I did not replay. I did not load an old save again: the change adds one optional field (`followIn`) and leaves `migrate` alone. No physical phone.

## 11. Goku's answer to round 1

All twelve findings were right, and all twelve are fixed. I argue with none of them. One number moved while I worked: Light measured *Hold the lane* at 74%, and with damage carried over I got the same kind of drop, so the fight itself was eased.

### 11.1 Finding by finding

| # | What changed | How it was shown |
|---|---|---|
| 1 Clover | The book is gone. The landmark is now **The Date Stamp**: a library date stamp taller than the player, with an oxblood handle, a brass neck, a navy housing and number wheels that read 40 before and 0 after. No book, clover or green in either view. | [Sheet 1](world-quests/landmarks-1.jpg) |
| 2 Hidden endings | `won` and `between` are on the first results page, under the banner, with “Rounds you have won stay won” after an early round. Pop-up news waits until that page is closed: a “new song” toast was covering the line in landscape. | Browser test reads the line on the screen after every fight. On `3074925` it fails at the first one. |
| 3 Battle! button | Every pre-battle panel in the game now has a footer that never scrolls. In landscape the panel is wider, with the foes beside the words. A fading edge shows when there is more to read. | All 31 fights and every variant at three sizes, plus an ordinary, a boss and a campaign fight. On `3074925` 27 of the 31 fights fail at 844×390 and three at 375×667. |
| 4 Browser test | It checks that the buttons and the ending line are whole, on the screen and not covered. *The hill that got up* is fought for real by auto battle, all three rounds. | The runs above |
| 5 Givers' lines | `greeting` in `js/world_quests.js`: news of the beaten boss first, the next idle line after “Maybe later”, and the “during” line before the reminder. | Node test that every line of all 26 givers can be heard |
| 6 Landmarks | Fate: the eighth umbrella ends open and dry over the whole rack. Pokemon: the bench stands in the open, and its last clue is beside it. Souls: the stone is pale, lit and away from portal and bonfire. League: brass and copper helmets. | [Sheets](world-quests/landmarks-1.jpg) [2](world-quests/landmarks-2.jpg) [3](world-quests/landmarks-3.jpg), looked at at 390 px |
| 7 Arrival chip | A goal followed elsewhere gives way to what is here, and is kept for later. Picking it again while here still works. | Node and browser tests with Road Watch followed. On `3074925` the chip says “Portal back to Willowmere”. |
| 8 Weak quests | See 11.2. | Played by the route test with every answer |
| 9 Rounds | The tool carries damage. *Hold the lane* has a lighter last round: 97% at level 6. | 9.4 and its test |
| 10 Lone hero | `partyScale`: the lowest required fight is now about 44% at level 6 (*Hold the lane*). | 9.4 and its test |
| 11 Numbers | “Forty” is left in Black Clover, Persona and League, and “nineteen” in YuYu Hakusho. | Node test |
| 12 Cloud | “Mind my goose, dear. She's double-parked.” | |

Also taken: Fairy Tail's board shows one large 0, the chip gives a person's job and not their name twice, old toasts are cleared when a pre-battle panel opens, and long marker names slide in from the screen edge.

### 11.2 The five weakest quests

- **Persona.** Now needs the school, the train and the tower that is only there at the wrong hour. Chiyo is the one person who sees a lamp come down that tower, one floor a night. Three afternoons with her are the quest. What she tells you decides the fight, and she guides you by phone from the dormitory roof.
- **God of War.** Olympus cut the top off the mountain for a terrace and buried a village. The badger dug people out and is hiding the coins of the dead from Olympus's tax. Phaidra is angry and gets the last word. The third round is the bailiff.
- **Bleach.** The Hollow is the caretaker who rang every child home and had nobody to ring for him. You learn it before the fight, from the boy and from a key marked HOME.
- **One Piece.** You meet the retired crew. Their captain asks what the chart should say, and the answer changes the ending.
- **7ds.** The Toll-Knight carries the barrel home, and the last clue is seven tankards in the road.

### 11.3 Originality, checked again for all 27

I read every landmark, resident, foe, line and scene again, looking for a signature prop, vehicle, costume, creature or scene. This is one reader's check, not a legal one.

| Universe | Result |
|---|---|
| Demon Slayer | Fine. City lamps and a thing that pinches wicks; no train, mask, sword or crest. |
| 7ds | Fine. A slate and a very polite gatekeeper. The tavern was already on the map. |
| Dragon Ball Z | **Changed:** the cloud is a goose. Scales and a lunchbox are ours. |
| Bleach | Fine. A ledger, a school bell and keys; no mask, sword or robe. |
| One Piece | **Changed:** a deckhand's lost hat is a pipe. In my own rewrite, an old crew laughing at what was in the treasure chest was too near the series, so the chest is gone. |
| One Punch Man | Fine. A ticket machine and a queue. |
| My Hero Academia | Fine. A crossing warden's whistle and glowing footprints. |
| Black Clover | **Changed:** the clover book, and the line about taxes paid in clover. The far village sends onions, not potatoes, which are what the lead's village is known for. |
| Jujutsu Kaisen | Fine. A bus shelter and a cancelled night bus. |
| Solo Leveling | Fine. A lunch table and baggage porters. |
| Fate | Fine. Umbrellas and a ferrywoman of our own. |
| Fairy Tail | Fine. A job board without the guild's mark. |
| Persona | Fine after the rewrite. No mask, card, coat or butterfly, and no named scene. The tower is the one already on the map. |
| Fullmetal Alchemist | **Changed:** Moll's new leg is a bicycle wheel, because a mended limb belongs to that series. |
| Soul Eater | **Changed:** the grinning moon is gone from the arrival and the boss line. |
| God of War | Fine after the rewrite. No chained blades, no red paint, no retold revenge. |
| Slime | Fine. A lumpy bell. |
| Death Note | Fine. A drawer and a guard's statement; no notebook. |
| Overlord | Fine. A complaints bell. |
| YuYu Hakusho | Fine. A bracket board and a reserve who died of old age. |
| Chainsaw Man | Fine. A till with teeth, a washing machine and a jar. |
| Pokemon | Fine. A bench and a bell. The two Pokemon were already cards. |
| Digimon | Fine. A folder. |
| Naruto | **Changed:** the couriers no longer vanish with a pop and a smell of leaves. They crumple into wet paper. |
| Attack on Titan | **Changed:** the quartermaster hands out lamps and oil, not gas and blades, and the line about devils over the sea is reworded. |
| League of Legends | Fine. Helmets and beans. |
| Souls | Fine. A headstone with three tapers. |

### 11.4 Still weak

- No physical phone, and no reader who knows all 27 series.
- One quest fight is really fought by the test. The rest are ended by the test and measured by the simulator.
- Alone at level 6, *Hold the lane* and *The Lantern-Follower* are won a little under half the time.

## 12. After round 2

Light passed the build at 96 with three fixes required before release. All three are in, plus the Souls stone. Light has not scored them again.

- **Pop-ups:** news that arrives while a pre-battle panel is open waits until the panel closes. The browser test sends one on purpose.
- **Name:** the badger is now Old Mattock. Sections 10 and 11 keep the old name because they describe the build as it was reviewed.
- **Duelist:** the Duel button names the fighter who will go in.
- **Souls:** the face of the stone glows faintly in 3D, and its marker has a shorter label and stands clear of the stone.
