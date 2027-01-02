# Ele: what is built

> **Owner, 2027-01-01: "Keep Ele."** The world is shown as Siegelings; Ele stays as the name of the land in the story lines ("SiegeKnight of Ele", the trail-end line). Settled.

> **Owner, 2027-01-01: the world is named "Siegelings"** ("Worlds should be Siegelings, Magik & Curses, Super City, Sinners, Rifters and …"). Everywhere the player sees the WORLD's name (the Select A World tile, the world tag in the HUD, the map title, the Bastion arch, recruits' world label, the roster's world for Wildlands / Tideglass / Gloamwood, the ending's note about the arch) it now reads **Siegelings**. **"Ele" remains only as the name of the land in the story text** ("Rise, SiegeKnight of Ele", "as far as the trail goes in Ele"), pending the owner's word. Below, read "Ele" as that world. The key is still `anchors`; a save that stored 'Ele' or 'Anchors' on a fighter is repaired on load (`migrate()` in `js/game.js`, no version change).

**Owner, 2027-01-01:** "change anchors to Ele and make it based on siegelings with the squires knights and lords from that lore and game", then "Ele replaces anchors". The two Rangers Amnus and Raiz are now found and freed in Ele. The world keeps its two traits, Bonded and Link Chain.

- **Canon** is the owner's Siegelings game, digested in [`SIEGELINGS_LORE.md`](SIEGELINGS_LORE.md). Anything below that is not in that digest is a **draft**, listed under [Drafts](#drafts-not-owner-canon).
- **In code the world is still keyed `anchors`.** Map ids (`five:anchors`), scene ids (`anchors:mark`), saves and the six step keys (`mark, horn, bell, mask, twin, end`) are unchanged, so no save breaks. The player sees **Siegelings** as the world's name (and "Ele" as the land's name in two story lines).
- **Anchors is gone.** Junbari, Makdar, Blackwater, Hollow Oak, Mother Gorun, Warlord Karg, Grand Ozhar and the ten `an_*` recruits are no longer in the game. There never was an `ANCHORS_LORE.md`; the old world is described only in git history (last commit with it: `90bcb18`).

## Where things are

| What | File |
|---|---|
| Places, roads, caves, rooms, houses, people, signs, clothes | `js/five_worlds_data.js` (`const anchors`, `LEVELS.anchors`, `anchors.dressed`) |
| The map builder | `buildEle` in `js/five_worlds.js` |
| The six scenes | `anchors:*` in `js/five_scenes.js` |
| The ten recruits | `el_*` in `RECRUITS`, `js/data.js` |
| Props (fountain, cages, banners, bells, altars, wagon, arch) | `el_*` in `js/five_worlds_props.js` |
| The door in the Bastion | `js/bastion.js` |
| Checks | `tools/test_five_worlds.js` (an "Ele" block), `tools/test_five_worlds_browser.cjs`, `tools/test_freed_join_browser.cjs`, `tools/test_ending_browser.cjs` |

## The map

You arrive on the **Old South Road**, south of **Sanctuary City**. The city is the middle of the map. The **Wildlands** (meadow and wood) lie round it, and a Land lies out along each road. Each Land has its own ground. Streams run along the borders between Lands.

| Place | From the digest | What is there |
|---|---|---|
| **Sanctuary City** | Hub city: Arena, fountain, south gate, Market Street, Homes Lane, three shops | The fountain square, the Charter stone, a board of the twelve Lands, **the Arena** (room), **Sunleaf Provisions** (Mira; she is the world's bed), **Ember & Anvil** (Smith Rowan), **Scout Lodge** (Scout Iona), Homes Lane, Squire Bob and his Cacty, Pip Fernwhistle, a gate guard |
| **Crossgate Stop** | Wildlands hamlet, Warden Hobb its keeper | The painted arrows, Crossgate Inn, Warden Hobb. Roads leave north, east and west |
| **Cinder Rest** | Waystation on the Cinderwood Road, cook Bram Cinderrest | The kitchen, Bram, Squire Tessa and her Sundile |
| **Emberfall** (Fire) | Lady Pyla's Land; Cinder Temple | Forge Hall (room), Bell Foundry, braziers, and the **Cinder Temple** (cave `den`) |
| **Frostpine** | Hamlet on the Frostpine Trail, lamplighter Nilla Frostpine | The Lamp Store, Nilla, Squire Milo and his Fawny |
| **Mirror Lake** | A named lake | The lake and a sign |
| **Frostveil** (Ice) | Glacia's Land; Glacier Temple; the cave Frozen Gullet | Lantern Hall (room), Lantern Market, and the **Frozen Gullet** (cave `drowned`), where Glacia keeps watch |
| **Windrow** | Hamlet, kite-maker Linnet Gale | The Kite Shop, Linnet, Squire Nia and her Breezee |
| **Zephyr Reach** (Wind) | Sir Airek's Land; Skyspire Temple | Ridge Hall (room), Vane Maker, and **the Skyspire** (walled until the Fire Sigil is won) |
| **Tinker Wagons** | A wagon camp, trader Tilda Tinker | Two wagons, Tilda, Squire Kellan and his Squire Bud |
| **Rootwild** (Earth) | Tweeg's Land; Rootheart Temple | Moss Hall (room), Seed Store, Tweeg and his Flora Knight, and the **Rootheart Temple** (cave `roots`) |
| **The Toll Camp** | Not in the digest | Akhar's camp in the Badlands, south-west. Walled until all four Sigils are won |

The other eight Lands (Tideglass, Voltspire, Sunreach, Gloamwood, and the rest) are only named on the board in Sanctuary City. They are not built.

## Ranks, as people say them in the game

- **SiegeSquire:** one partner Siegeling. Guards a road for a Knight.
- **SiegeKnight:** a squire is knighted by bringing a realm's Sigil to its Knight. Two knightings a year under the Charter.
- **SiegeLord:** twelve, one for each element.
- **The Sanctuary Charter:** "Stewardship. Consent. Sanctuary." Siegelings choose their person. Nobody is made to serve.

## The trail

| Step | Where | What happens | Opens |
|---|---|---|---|
| `mark` | Sanctuary City, by the fountain | Squire Bob and Pip tell you: Raidlord Akhar's raiders took Amnus to the Frozen Gullet, and Raiz went after Akhar alone. Lady Pyla opens her gate | Cinder Temple |
| `horn` | Cinder Temple | **Lady Pyla**, Solgator and Dracoil test you. Fire Sigil | The Skyspire |
| `bell` | The Skyspire | **Sir Airek**, Hurricrane and Gagglestand test you. Wind Sigil | Frozen Gullet |
| `mask` | Frozen Gullet | A Raid Captain and two Raiders. **Amnus is freed and joins.** Glacia gives the Ice Sigil. A freed Fawny starts choosing its person | Rootheart Temple |
| `twin` | Rootheart Temple | **Tweeg**, Generoot and Flora Knight test you. Earth Sigil | The Toll Camp |
| `end` | The Toll Camp | **Raidlord Akhar** with a chained Dracoil and CactyJackedty. **Raiz is freed and joins.** Akhar walks off into the Badlands | |

Amnus's and Raiz's own lines about the cord, the laughing, the blank paper and "You're one of us" are the ones they had before. Only the place round them changed.

## The ten who can come with you

| Id | Who | Rank | Class | Element | Trait | Partner | After step |
|---|---|---|---|---|---|---|---|
| `el_hobb` | Warden Hobb | keeper of Crossgate Stop | Tactician | Earth | Bonded | | `mark` |
| `el_rowan` | Smith Rowan | smith of Ember & Anvil | Fighter | Fire | Link Chain | | `mark` |
| `el_tessa` | Squire Tessa | SiegeSquire (Pyla's) | Swordsman | Fire | Link Chain | Sundile | `horn` |
| `el_iona` | Scout Iona | keeper of the Scout Lodge | Ranger | Wind | Bonded | | `horn` |
| `el_nia` | Squire Nia | SiegeSquire (Airek's) | Tactician | Wind | Link Chain | Breezee | `bell` |
| `el_milo` | Squire Milo | SiegeSquire (Glacia's) | Assassin | Ice | Link Chain | Fawny | `mask` |
| `el_tilda` | Tilda Tinker | wagon trader | Healer | Life | Link Chain | | `mask` |
| `el_tweeg` | Tweeg | SiegeKnight of Rootwild | Mage | Earth | Bonded | Flora Knight | `twin` (he is not in town before it) |
| `el_kellan` | Squire Kellan | SiegeSquire (Tweeg's) | Tank | Earth | Bonded | Squire Bud | `end` |
| `el_bob` | Squire Bob | SiegeSquire | Tank | Physical | Bonded | Cacty | `end` |

A partner stands beside its person in the world and leaves with them. In battle it is the recruit's `summon` when no Siegeling is equipped.

## Winning over wild Siegelings

**Owner, 2027-01-02:** "And The world portal be all about catching them. The old Pokemon mechanic. Fight and they may join as a summon or companion."

Every Siegeling that can fight stands wild somewhere (`anchors.wild`): plain ones from level 5 round the Wildlands, Uncommon ones from 8, Rare from 10, Epic from 14, each in its own Land, and the four Legendaries from 18 at their temples after that Land's Sigil. Levels rise with the party. Win the fight and it may **choose you** as a companion or a summon; the wording keeps the Charter's rule that a Siegeling is never made to serve. This is the world's first goal, and the Rangers' trail is the second. Drafts: the levels, the places, and every line of wording (`WIN_SPIN.words.siegeling` in `js/data.js`).

## Where the Siegelings appear

There are 21 fighters (`js/siegeling_data.js`): the 17 from before and four Legendaries. In Ele:

- **Beside their people:** Cacty (Bob), Sundile (Tessa), Fawny (Milo), Breezee (Nia), Squire Bud (Kellan), Flora Knight (Tweeg).
- **In the fights:** Solgator and Dracoil (Pyla), Hurricrane and Gagglestand (Airek), Generoot and Flora Knight (Tweeg), Dracoil and CactyJackedty in chains (Akhar).
- **In a scene:** a Fawny walks out of the cages in the Frozen Gullet.
- **In the towns:** Lady Pyla's Solgator and Sir Airek's Hurricrane stand beside them. The others that used to stand there are now wild ones near by.
- **Legendaries at their temples, after that Land's step, to be fought and won over:** Pylord (Cinder Temple, after `horn`), Aerovane (the Skyspire, after `bell`), Glaciemperor (Frostveil, after `mask`), Gymstone (Rootwild's temple, after `twin`). Only their walk strips are the owner's frames; idle, attack, hurt and pose are made from them (`real: ['walk']` in the data).
- **Still figures on the board of Lands in Sanctuary City:** Conchious, Siegebot, Zeel, Toxsleaf, Patience, Voidmaw, Cosmic Oracle, Mors. They have one picture each, so they do not walk or fight.

## Whose art is whose

| Who | Art |
| --- | --- |
| Squire Bob, Squires Tessa, Kellan, Milo, Nia | Owner's sprites (`squire-bob`, `tessa`, `kellan`, `milo`, `nia`), in the world, in scenes and in fights |
| Lady Pyla, Glacia, Sir Airek, Tweeg | Owner's sprites (`pyla`, `glacia`, `ser-airek` under the key `airek`, `tweeg`) |
| Raiders, Raid Captain | Owner's `raider` (one picture for both) |
| Medic Maddi | Owner's `medic-maddi` stall, in Sanctuary City; she rests the party |
| Gate Guard, Pip Fernwhistle, Forge Keeper, Lantern Seller, Vane Hand, Moss Gardener, Trail Scout, Old Ferryman, Hill Shepherd | Owner's `challengers/*` used as townsfolk. The names are ours, not the owner's |
| Raidlord Akhar, Mira, Smith Rowan, Scout Iona, Warden Hobb, Tilda Tinker, Linnet Gale, Bram Cinderrest, Nilla Frostpine | Still LPC kit looks (`anchors.dressed`): the owner has no sprite for them |
| Registrar, Innkeeper, Bell Hand, Lantern Keeper, Ridge Keeper, Seed Keeper | Still stock townsfolk sprites |

Sheets are built by `tools/build_siegeling_people.py` into `assets/siegelings/people/` with the keys `sgp_<key>`. The owner's `portrait.webp` and `dialogue.webp` files are not imported: portraits are cut from the sprite. Left out on purpose: Blinky, Lumina, Echo, Kilokong and Lichking (names flagged in the Siegelings digest), and 35 pictures that have no card and so no name (`leftOut` in `js/siegeling_data.js`).

## Drafts, not owner canon

Everything here was invented or decided for this build. Change any of it.

**Story**
- How the Rangers came to be held: Akhar's raiders hit the Old South Road. Amnus stood in front of a cage cart and was taken with it to the Frozen Gullet. Raiz went after Akhar alone and was caught at the Toll Camp.
- The raid made the four Knights shut their gates. "Carry all four Sigils and the four realms stand with you against Akhar" is said to be in the Charter. The digest has Sigils only as the way a squire is knighted.
- **Owner, 2027-01-01: "Defeat akhar and become knighted."** Akhar is beaten at the Toll Camp and the four Knights take him to the Arena; then they knight the hero there and then ("Rise, SiegeKnight of Ele"). That all four Knights do it together, and the words, are drafts.
- Glacia does not fight you. She held the raiders in the Gullet for nine days and gives the Ice Sigil once you clear them out.
- Akhar: the look (black hood and cloak, maroon cape, curved sword), the voice (a dry toll collector with a ledger), the title "Raidlord", "the Toll Camp", "the Badlands" (He no longer walks away unbeaten: the owner settled that he is defeated.) The digest gives him only "Shadow SiegeLord", taxing roads and taking Siegelings as toll.
- The Raid Captain and the Raiders.
- A Fawny "choosing" in the Gullet (who it chooses is left open).

**People**
- Which Siegeling is whose partner: Bob and Cacty, Tessa and Sundile, Milo and Fawny, Nia and Breezee, Kellan and Squire Bud, Tweeg and Flora Knight, Pyla and Solgator, Airek and Hurricrane.
- Which squire guards which road (Tessa at Cinder Rest, Milo at Frostpine, Nia at Windrow, Kellan at Tinker Wagons).
- Tweeg leaving Rootwild to come with you. His joke that "the Arena book still has me down as a squire" is built on the digest's own contradiction (his card's class is SiegeSquire).
- Class, element, trait and all three move names of each recruit, except Bob's "Shield Practice" and "Pep Talk" (his cards) and Tweeg's "Moss Mantle".
- Every recruit's asking and joining line, and all talk of townsfolk beyond the digest's quotes.
- Clothes (`anchors.dressed`): from the digest for Tessa, Kellan, Milo, Nia and Tweeg. Drafts for Bob, Lady Pyla, Glacia, Sir Airek, Akhar, Mira, Rowan, Iona, Hobb, Tilda, Linnet, Bram, Nilla and Pip.
- Nameless folk: Gate Guard, Registrar, Innkeeper, Bell Hand, Forge Keeper, Lantern Seller, Lantern Keeper, Vane Hand, Ridge Keeper, Moss Gardener, Seed Keeper.

**Places**
- Where each place sits on the map (the digest gives directions, not distances). Rootwild is south-east and Zephyr Reach west, as the digest says.
- Crossgate Inn, Forge Hall, Bell Foundry, Lantern Hall, Lantern Market, Ridge Hall, Vane Maker, Moss Hall, Seed Store, the Toll Camp.
- The Frozen Gullet as the raiders' toll cave. The Glacier Temple is not built; the Ice step happens in the Gullet.
- The Skyspire as an open stair with a storm bell.
- Hamlets from the digest that are not built: Dewmoor, Fernhollow, Pinecrest, Ashgrove, Harrow Rest, Mossbank, Galemoor. Caves not built: Hollow Gaze, Cinder Maw, Mossroot Cavern, Whisper Hollow.

**The old cast's chapters** (`tools/build_original_roster.js`, names only; no fighter changed)
- The three chapters of this world were renamed after digest Lands: Beastlands → **Wildlands**, Blackwater → **Tideglass**, Shadowfoot → **Gloamwood**. Tideglass and Gloamwood are not built as places.
- Their bosses were renamed after digest Siege-mode bosses: **The Umbral** (the digest's Umbral Titan, shortened: "Titan" fails the borrowed-name check), **Dame Cressida**, **Siegelord Vareth**. Which boss goes with which chapter is a guess.

## Open questions for the owner

1. Is the hero a SiegeSquire in Ele? Should winning four Sigils end in a knighting?
2. How did Amnus and Raiz really come to be held in Ele? The raid is a placeholder.
3. Akhar: what does he look and sound like? Is he beaten here, or does he get away, as drafted? Is he one of the twelve SiegeLords (Shadow)?
4. Is Tweeg a Knight or a Squire? His card says Squire, the story says Knight. Should a Knight be able to leave his Land with you at all?
5. Are the partner pairings right? Most of all Bob's: the digest doesn't name his Siegeling.
6. Should Glacia fight you for the Ice Sigil like the other three Knights?
7. Should the other eight Lands and the seven missing hamlets be built?
8. ~~Should the hero be able to befriend a Siegeling in Ele?~~ Yes (owner, 2027-01-02): see [Winning over wild Siegelings](#winning-over-wild-siegelings). Still open: should the freed Fawny in the Gullet choose the hero too?
9. Do the old-cast chapters (Wildlands, Tideglass, Gloamwood) and their boss names suit you, or should those fighters move out of Ele?
10. "Squire Nia" shares a name with one old borrowed card. It is let through as the owner's own (`OWN_TERMS` in `tools/audit_borrowed.js`).
