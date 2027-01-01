# Siegelings lore digest (for the world the owner calls Ele)

Owner, 2027-01-01: the world until now called Anchors is to become **Ele**, based on Siegelings, with the squires, knights and lords of that lore and game. This file is a digest of the owner's own SiegelingTCG repository, read on that date; file paths are paths in that repository. **Built since:** Ele is in the game; what was built from this digest, and every draft added to it, is in [`ELE_LORE.md`](ELE_LORE.md). When this digest was written, nothing here was built into the game yet. **Owner, 2027-01-01: Ele replaces Anchors entirely (Amnus and Raiz are now found in Ele), and the world keeps its two traits, Bonded and Link Chain.** The name "Ele" itself does not appear in that repository.

# Siegelings TCG: lore digest

Source repo: `/home/user/siegelingsgame/siegelingtcg` (read only). Path shorthands used below:

- **SB** = `docs/STORYBOARD.md` (calls itself "the single source of truth for the campaign story")
- **CS** = `src/main/resources/static/js/campaign-story.js` (cutscene lines)
- **CD** = `src/main/resources/static/js/campaign-dialogue.js` (NPC talk)
- **KL** = `src/main/resources/keep/keep-lore.json` (My Keep lore entries and NPC conversations)
- **CC** = `src/main/java/com/sieglings/campaign/CampaignContent.java`
- **TC** = `src/main/java/com/sieglings/service/TrainerCatalogService.java`
- **SO** = `src/main/resources/cards/siegling-overrides.json` (131 cards)
- **CDs** = `src/main/resources/static/assets/creature-descriptions.json`
- **LANDS** = `docs/adventure-mode/05-lands.md`; **CR** = `docs/campaign/README.md`; **SCS** = `src/main/java/com/sieglings/adventure/SiegeContentService.java`; **NPC** = `docs/story/act1-npc-sprite-prompts.md`

## 1. The world

- **World name: not stated.** The word "Ele" does not appear as a place name anywhere in the repo (the only whole-word hit is an unrelated line in `progress.md`). The closest term is **"Eleminion"**, a kind of speaker or translator for the elements ("Eleminion field translation", "Brae the Soft-Rooted, Eleminion garden-speaker") (KL). The setting is referred to as "the realms", "the kingdoms", "the world" (SB, CS).
- **Hub:** **Sanctuary City**, a walled town with an **Arena** (Arena steps, "Arena Row"), a fountain, a south gate, Market Street, Homes Lane, and the shops **Sunleaf Provisions** (Mira), **Ember & Anvil** (Smith Rowan) and the **Scout Lodge** (Scout Iona) (SB dev log, CD).
- **The Wildlands:** open country between Sanctuary and the realms. "The Wildlands road ... runs from the Sanctuary gate to every realm. Nobody built it; it just grew where people kept walking" (CD). Named roads: **Old South Road** (prologue), **Cinderwood Road** (east, to Emberfall), **Frostpine Trail** (north, to Frostveil); Zephyr Reach is west, Rootwild south-east (CD). Hamlets: Dewmoor, Fernhollow, Crossgate Stop, Windrow, Pinecrest, Ashgrove, Tinker Wagons, Harrow Rest, Mossbank, Galemoor, Cinder Rest, Frostpine (CD). Five caves: Hollow Gaze, Cinder Maw, Frozen Gullet, Mossroot Cavern, Whisper Hollow (`CampaignPlaces.java`, CD). Also Mirror Lake (CD).
- **Twelve elemental Lands / realms** (LANDS), each with a Legendary Temple (CC):

| Group (SB) | Element | Land | Temple | Legendary (CC) |
|---|---|---|---|---|
| Core | Fire | Emberfall | Cinder Temple | Pylord |
| Core | Earth | Rootwild | Rootheart Temple | Gymstone |
| Core | Ice | Frostveil | Glacier Temple | Glaciemperor |
| Core | Wind | Zephyr Reach | Skyspire Temple | Aerovane |
| Outer | Water | Tideglass | Conch Vault | Conchious |
| Outer | Metal | Ironhold | Iron Foundry Depths | Siegebot |
| Outer | Electric | Stormspire | Thunder Relay Tower | Zeel (CR) / id `new-siegli` (CC) |
| Outer | Poison | Venomfen | Glassroot Conservatory | Toxsleaf |
| Elder | Light | Dawnhaven | Temple of the First Lantern | Patience |
| Elder | Shadow | Gloamwood | The Unlit Archive | Penitence |
| Elder | Psychic | Dreamfold | The Folded Observatory | Gos |
| Elder | Undead | Hollow March | Crypt of the Last Watch | Mors |

- Rare Lands: **Obsidian Grove**, **Aurora Expanse**, **Gilded Hollow**; plus **the Badlands** and **Rifts** (LANDS).
- City flavour (CD): Emberfall has foundry bells that "mark every hour" and streets that "glow all autumn"; Zephyr Reach "stands on the high ridge. Every roof has a weathervane"; Frostveil "sleeps half the year and sings the other half", with lantern markets; Rootwild is "green lanes and stone-and-moss walls".
- **Weakness chart** (SB): Fire > Ice > Wind > Earth > Fire; Water > Fire/Ice; Metal > Earth/Wind; Electric > Wind/Fire; Poison > Ice/Earth; Shadow > Psychic > Light > Undead > Shadow. There is also a Neutral element (Iternity, Squire Bob's card).
- **What a "siege" is:** never defined as lore. In play, **Siege** is a battle format: teams line up "toe to toe", AP each turn, attack cards dragged onto enemies (CS `SPAR_TIPS`); a raider calls it "the old way: three of yours against three of mine". Its opposite is the **Arena** duel: "A board, your notches against mine, every link a choice" (CD). Squires "settle it in the Arena" (SB 1.3). "Siege" is also the prefix of every rank (SiegeSquire, SiegeKnight, SiegeLord) and of the creatures.
- **History / premise** (KL): eras named "Age Before Cards", "The First Covenant", "The Age of Shields", "The Great War". "As human settlements cut forests, redirected rivers, hollowed mountains, and captured fire, the elements resisted. Concentrated elemental energy took living form." A figure called **Maestro** left "Maestro's Covenant" and the line "power shared returns as possibility; power seized returns as a wound"; "the Covenant Card was never meant to be a cage". The **Sanctuary Charter** has three promises: "Stewardship. Consent. Sanctuary." "No Siegeling will be compelled to serve. Shelter will be offered to those hunted by Raidlord Akhar." In the campaign the Charter is also the law of the realms ("By the Charter of the realms", "two knights a year is the Charter's law", CS) and "was written on forty scrolls, one for each founder. Thirty-nine survive" (CD).

## 2. Ranks and society

- Three tiers, used as the trainer-card class (TC): **SiegeSquire** (Uncommon), **SiegeKnight** (Rare), **SiegeLord** (Legendary). Every element has one generic card of each tier (see section 3).
- **Squire:** the starting rank. A Squire has "one partner Siegeling" and earns their spurs (CR). Each realm Knight has a squire who guards the road to that realm (SB 1.3). A **personal squire** of an Outer Knight gets no ceremony: "They get a hand on the shoulder and a long walk" (CS).
- **Becoming a Knight:** bring a realm's **Sigil** to its Knight. A Sigil is won by beating the realm Knight, passing the temple's four trials (Siege, Arena, Siege, Arena) and beating its Legendary (SB 1.4). "Only two squires are knighted each year" per Knight (CS). Ceremony: "You kneel, I speak, the blade touches your shoulder, the crowd cheers" (CD); formula "rise, {name}, Knight of {realm}" (CS). Knights register their teams at the Sanctuary Arena "so the realms know who travels under the Charter" (CD). New Knights "start patrols" (CD).
- **What Knights do:** a **SiegeKnight** holds a realm ("SiegeKnight of Emberfall"); beating one with a squad makes "the whole city ... rally to the Charter" (CD). **Outer Knights** "guard what people forget: the tides, the mines, the storms, the fens" and take one squire "rarely, and only on a Knight's word" (CD, CS). **Elder Knights** belong to "the old orders" of Light, Shadow, Psychic and Undead, which slept "for an age" and were woken by Cosmosis (CS, SB).
- **Lords:** the twelve **Siegelords**, one per element; "none of them has lost in living memory" (CS). Beating all twelve is the **Trial of Lords**; only a Lord can bond with Iternity; Bob becomes the **Iternal Lord** (SB 2.5). How a Knight normally becomes a Lord: **not stated**. Pylord's description mentions "a powerful SiegLord who jumped into the Volcano to become Fire itself" (CDs).
- **Relation to Siegelings:** bond by consent. "Siegelings do not belong to anyone ... The ones that follow a Squire do so because they want to" (CD). Freed Siegelings choose their person in the prologue (SB 1.1). Bob to Iternity: "I am not here to own you. I am here to ask." (CS).
- **Orders, houses, kingdoms:** "the old orders" (above); "the Houses" that "measure Keeps by weapons" and send assessors (KL), never named individually; "the kingdoms" / "divided kingdoms" that unite in Act 3 (SB). Keep people are called "Valorous" ("Valorous steward", "Early Valorous") (KL); meaning not stated.
- In the Siege roguelike, boss tiers are "a Squire, a rogue SiegeKnight, the Siegelord" (SCS).

## 3. Named people

**Hero.** **Squire Bob** (`squire-bob`; card: Neutral SiegeSquire, abilities "Shield Practice", "Pep Talk", TC). Wants to be a SiegeKnight; ends as the Iternal Lord. Humble and dry: "I am a squire with one partner and a sword that has touched exactly one shoulder. Mine."; "Someone has to clean the Arena steps." (CS). Look: not stated in text.

**The four realm SiegeKnights** (SB, CD, TC):
- **Lady Pyla**, Fire, Emberfall. Brash, warm. "Emberfall answers to fire, Squire. You walk like someone who wants a fight." "Fire does not like cowards." Found at the forge in Sanctuary, then Emberfall. Abilities "Heat Shield", "Kindlers Touch".
- **Tweeg**, Earth, Rootwild. Goggles, jokes, snacks. "Rootwild grows on those who dig in, Squire." Wears the "Moss Mantle". Found at Sunleaf Provisions, then Rootwild.
- **Glacia**, Ice, Frostveil. Quiet, patient. "Mind the ice; it remembers every footstep." "Patience is a weapon." "Glacia never raises her voice. She does not have to." Found at the Scout Lodge / fountain, then Frostveil.
- **Ser Airek**, Wind, Zephyr Reach. Formal, watchful. "The winds of Zephyr Reach keep watch. State your business, traveller." Found at the Arena steps, then Zephyr Reach.

**Rival squires** (SB, CS):
- **Tessa**, "the duelist", Lady Pyla's squire: copper bob, red vest, wooden practice sword. "Best blade on the Cinderwood Road, give or take a Knight."
- **Kellan**, "the defender", Tweeg's squire: plum hoodie, cargo shorts, round buckler. "I carry the shield and, apparently, all the snacks."
- **Milo**, "the trickster", Glacia's squire: silver hair, amber goggles, teal windbreaker. "Gotcha!"
- **Nia**, "the tactician", Ser Airek's squire: twin puffs, white headband, green scarf, field vest, notebook. "I study everyone I might fight. So, everyone."
- One of them is **the foil**, set by Bob's starter (Sundile: Kellan; Cacty: Nia; Fawny: Tessa; Breezee: Milo). The foil is the friendliest, is knighted in Bob's place, and later bonds with Cosmosis.

**Outer Knights** (names are placeholders: card titles; NPC, SB): **Frost Sage** (Water; older, sea-grey coat, curved blade), **Iron Warden** (Metal; heavy plate, tower shield, scarred eyebrow), **Volt Shepherd** (Electric; lightning crook, goggles), **Venom Warden** (Poison; masked, rapier, vials). Voice of Bob's Outer Knight: gruff mentor. "I teach you to lose well, and get up faster than the thing that beat you." "Sir Bob. Knight of nothing yet." (CS).

**Elder Knights** (card titles, SB/TC): Radiant Warden (Light), Night Regent (Shadow), Astral Sage (Psychic), Crypt Commander (Undead).

**Siegelords** (card titles, TC/CC): Inferno Lord, Mountain Regent, Glacier Monarch, Tempest Regent, Abyss Sovereign, Titan Forgemaster, Storm Chancellor, Plague Regent, Solar Sovereign, Void Sovereign, Cosmic Overlord, Lich Sovereign.

**Generic squire cards** (TC): Fire Marshal, Root Herald, Gale Page, Tide Caller, Rime Scout, Dusk Acolyte, Spark Courier, Forge Apprentice, Grave Initiate, Mind Acolyte, Fen Page, Dawn Page. Generic knights also include Flame Tactician, Stone Warden, Sky Caller, Rime Marshal.

**Villain.** **Raidlord Akhar** (`raidlord-akhar`; Shadow SiegeLord; "Raid Banner", "Ashen Verdict"). Behind the raiders "from the very first scene"; taxes the roads and demands Siegeling companions as toll (KL). Look and speech: not stated.

**Siege-mode bosses** (SCS): Squire Bram, Squire Vex, Squire Odo; Ser Malachar, Dame Cressida, The Fallen Knight; Siegelord Vareth, The Hollow Warden, Umbral Titan.

**Townsfolk** (CD): Mira, Smith Rowan, Scout Iona (Sanctuary shops); Old Marrow, Pip Fernwhistle, Warden Hobb, Linnet Gale, Brother Aldous, Cinder Pell, Tilda Tinker, Maud Harrow, Fenwick Moss, Aster Quill, Bram Cinderrest, Nilla Frostpine (hamlets); Wren the Watcher, Sorrel Dapple, Pebble Hush (meadows). **Keep cast** (KL): Steward Elara Venn, Archivist Nara Pell, Quartermaster Sera Vale, Master Builder Orin Slate, Smith Aven Rook, Forester Maren, Lin of the Eastern Road, Broc the Roadwise, Cook Mira, Kipp (a Neutral Siegeling), and the masked agent Vey.

**Not people:** "Squire Bud" and "Flora Knight" are Earth Siegelings (section 4). No character called "Squire Bud" the person exists.

## 4. Siegelings

- **What they are:** living elements. "Siegelings arose where elemental power gathered in wounded or threatened places"; some guard threatened land, others are "confused or violent, carrying the pain of the place that created them" (KL). Cards carry **notches** (directional coloured dots) that link (README).
- **Bonding:** the Siegeling chooses; wild ones are battled and "you might make a friend" (CD). Legendaries "bond" with a Knight or Lord. Raiders cage them (SB 1.1). Keeps celebrate a "hatchday" (KL).
- **Evolving:** an evolution card is placed onto its live precursor (repo `CLAUDE.md`); lore reason not stated. Chronicles mode caps levels at 10 / 25 / 50 for base / first evolution / final (`docs/chronicles/README.md`).
- **Starters** (CR): Sundile > Raydile > Solgator (Fire); Cacty > Jacked'ty > CactyJackedty (Earth); Fawny > Chilldoe > Frostag (Ice); Breezee > Gagglestand > Hurricrane (Wind).
- **Lines by element** (SO; one-liners from CDs where useful):
  - **Fire:** Draco > Dracoil; Emberfin > Cindergil; Pylook > Pyleer ("spirits of lost SiegeKnights burning with rage"); Emberpup > Hotdog; Emberfox ("found in many homes as a pet"); Firsky; Hotty; **Pylord** (L).
  - **Earth:** Pylme > Bonoblade > Guerilla; Sleaf > Sleafwyrm > Dracosleaf; **Squire Bud > Flora Knight > Generoot**; Applehead; Mossy; **Gymstone** (L).
  - **Wind:** Cloudpuff > Cloudwisp > Cloudsprite; Pursula > Purseus > Pursephone; Shellshock > Strikehawk; Lofty; Skydon; **Aerovane** (L, "sovereign of all skies").
  - **Ice:** Falcool > Falcoat > Peatbeak; Ice-Wee > Ice-Cue-Wee; Cozycub; Frostfly; Frosty; Lumina; **Glaciemperor** (L, "ancient ice wyrm").
  - **Water:** Ceeponee > Ceehorcee > Ceesteed; Clawkid > Claw Queen; Jawby > Jawbite; Shellpack > Torqlander > Shellnaut; Spoutyl > Droxyl > Hydroxyl; **Conchious** (L).
  - **Electric:** Newt > New Ton; Staticap > Joltram > Bleetstrike; Blinky; Kilokong; Monkwatt; Simicircuit; Stormclaw; **Thunderlord** (L).
  - **Shadow:** Echo > Echowing > Echolustrious; Umbralwyrm; Murkling; Duskmoth; Whisperling and others; **Voidmaw** (L).
  - **Metal:** Coppkit > Brassguard > Steelwarden; Gearling > Clockwerk; Tinpaw > Ironmaw > Titanjaw; Forgeclaw; Rivetpup; **Chromelord** (L).
  - **Undead:** Ghoulpup > Dreadmaw > Abominus; Skully > Bonereaver > Gravewalker; Wispshade > Banshee; Rattlebones; Wraithlord; **Lichking** (L).
  - **Psychic:** Blanky > Dreamweaver > Miragequeen; Mindmite > Thoughtfang; Papapa > Psylon > Omnipsych; Glimmer; Sheenx; **Cosmic Oracle** (L) = **Cosmosis**.
  - **Neutral:** **Iternity** (L), with Psychic, Light, Undead and Shadow notches.
  - Light and Poison rosters are mostly placeholders (CDs: "Full Light roster coming soon"); named ones include Lightbear, Toxleaf, Slandy.

## 5. Story beats (SB, CS)

1. **Prologue, Old South Road.** Bob tags along with four SiegeKnights; they free Siegelings from raider cage traps; one chooses Bob (the starter).
2. **Sanctuary City.** Knights register at the Arena and go home. The foil stops Bob at the gate for a friendly Siege.
3. **Quest 1.** Bob beats the other rivals on the roads, rallies the four core realms and wins four Sigils. Each Knight has already knighted a rival; the last knights the foil. Bob is recommended to an Outer Knight.
4. **Quest 2.** Oath by the fountain; clear raiders from two Wildlands caves; four Outer trials (Water, Metal, Electric, Poison).
5. **The interrupted knighting.** At "I name you, Sir..." the sky tears; **Cosmosis** looks through; "every Sigil in the Arena goes dark". The foil: "It is beautiful." Bob is knighted in the ruins but "everyone still calls him Squire".
6. **Act 2.** The old orders call any Knight or Lord to bond with **Iternity**; all fail. Friends persuade Bob. **Elder Trials** (each Elder Knight, then Patience, Penitence, Gos, Mors), "the knighting that counts". **Trial of Lords** (twelve Siegelords, three rounds), then Iternity bonds: the **Iternal Lord**.
7. **Betrayal.** The foil bonded with Cosmosis by a ritual: "Nobody ever looked at me." Bob: "Of course... I was starting to trust you." After the fight, Iternity and Cosmosis fold into one light and vanish; "the seam closes".
8. **Act 3 (planned only).** Raidlord Akhar reveals himself; the kingdoms band together, rebuild, take the war to him and "build the wall". Ending: "no more divided kingdoms".

Threats and bosses: raiders, the four realm Knights and their Legendaries, Outer and Elder Knights, twelve Siegelords, Iternity, the foil with Cosmosis, Raidlord Akhar.

## 6. Tone and vocabulary

- Gentle, wry storybook tone; paper pop-up presentation ("Towers fold like pop-up pages"). Recurring theme: consent and stewardship over ownership.
- Terms: Siegeling, SiegeSquire / SiegeKnight / SiegeLord (Siegelord), Sigil, Charter, Covenant, rally, realm, Land, Legendary, Legendary Temple, Wardens and guardians (temple trials), the Arena, Siege, notches, links, warband, squad, AP, Keep, Enclave, raiders, Raidlord, the old orders, the seam, bond.
- Naming style: compound place names (Emberfall, Frostveil, Gloamwood); punning creature names (Hotdog, Jacked'ty, New Ton, Kilokong, Conchious, Glaciemperor); "Ser", "Lady", "Dame" honorifics; title-style rank cards (Storm Chancellor, Plague Regent).
- Catchphrases: "Dig in, Squire."; "Patience is a weapon."; "Keep moving."; "Knight of nothing yet."; "Front row!"

## 7. Gaps and contradictions

- **No world name; "Ele" is not in the sources.** Only "Eleminion" comes close.
- **Spelling:** "Siegeling" in text; "Siegling" in code, file names and README ("Every Siegling has notches"); package `com.sieglings`. "SiegeLord" / "Siegelord" / "SiegLord" (CDs). "Sir Bob" versus "Ser Airek". "Iternity" is deliberate (SB open question 3, which itself contains the typo "Itenity"). "Bleetstrike" (CDs) versus "Bleetsrike" (SO); "Toxleaf" versus "Toxsleaf"; "VoiMaw" versus "Voidmaw"; "Papap" versus "Papapa".
- **Tweeg's rank:** "SiegeKnight of Rootwild" (CD, SB) but his card class is "SiegeSquire", Uncommon (TC).
- **Squire Bob:** the hero in SB, but CD has a tree where "Squire Bob" is a rival greeting "the new Squire", and CR says "You begin as Squire Bob's peer".
- **Legendaries stated two ways:** temple list (Siegebot, Zeel, Toxsleaf, Patience, Penitence, Gos, Mors; CC, CR) versus card data (Chromelord, Thunderlord, Lichking, Voidmaw, Cosmic Oracle; SO). Electric is "Zeel" in CR, id `new-siegli` in CC.
- **"Siegelord"** means both the twelve Lords and the Siege-mode boss tier (SB open question 2).
- **"Frost Sage" is the Water Outer Knight**, not Ice.
- Starters differ by mode: Breezee (campaign) versus Pursula (Chronicles).
- CDs has copy-pasted or mismatched descriptions (Gymstone and Dracosleaf share one; Falcool uses Ceeponee's; Frostag is called "a spectral blade").
- Undefined: how one becomes a Lord; what "siege" means in-world; Outer Knights' names; who Bob's friends are; the foil's fate; what "the wall" is; Akhar's look, motive and voice; what "Valorous" and "the Houses" are; Maestro's identity.

## 8. Possibly borrowed from other franchises (flagged, not judged)

- **"Ser"** as a knight's honorific: best known from *A Song of Ice and Fire / Game of Thrones* (also Dragon Age).
- **Structure close to Pokémon:** four elemental starters with three-stage evolutions, a rival, catching wild creatures in tall grass, gym-leader-like realm Knights, and the storyboard's own phrase "a 'final four' style test" (compare the Elite Four). The Legendary **"Gymstone"** echoes "gym".
- Creature names that coincide with other properties: **Lumina**, **Draco**, **Blinky** (Pac-Man ghost), **Echo**, **Lich King / "Lichking"** (Warcraft), **Kilokong** (Kong), **Pursephone / Purseus** (myth puns, not a franchise).
- **"Slay-the-Spire-style"** and "laid out like Melvor" are the repo's own descriptions of mode design (README, `docs/chronicles/README.md`): mechanics references, not lore.
- `docs/chronicles/README.md` cites a sibling project "SiegelingsRBX" as canonical for creature data: the owner's own, not an outside franchise.
