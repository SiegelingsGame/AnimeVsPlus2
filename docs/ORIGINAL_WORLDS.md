# Five original worlds, plus Unbound

**Goal:** every fighter, place, move and picture in the game belongs to us. The current universes become five original worlds with two traits each. Unbound stays as the starting point.

**Status:** the maps of all five worlds are in the game, behind the Bastion's arches: every chapter below has its place on them. Each world is a level with a trail to follow (`level` in `js/five_worlds_data.js`). The first world, **Ele** (called Anchors until 2027-01-01, and still keyed `anchors` in code), is built on the owner's Siegelings ([`ELE_LORE.md`](ELE_LORE.md)); its trail is written as scenes with fights against Lady Pyla, Sir Airek, Tweeg and Raidlord Akhar (`js/five_scenes.js`); so is Sinners' (the Kiln Demon, Remit, the Adjuster, High Cruci Sabel); the other three have steps but no scenes or fights. No new fighter cards or chapters yet, and nothing has been removed. The five trait pairs are agreed; the ten traits can be played now (Party → Gear → Playtest trait). The owner named the five worlds. Chapter, boss and fighter names are suggestions. None have had a trademark search; Magik is also a Marvel character and *Sinners* a 2025 film, so check those two first.

**Approach:** keep the whole foundation and rework the characters in place. Every fighter keeps its class, stats, elements and weaknesses, and gets a new name, new move names, a new look and one of its world's two traits. Each of the 27 rift universes becomes a chapter of one world, with its Tale, Dungeon, boss, missions and raid.

## The worlds

| World | Idea and look | Traits | Main boss | Names sound like |
|---|---|---|---|---|
| **Siegelings** (key `anchors`; its land is Ele) | The owner's Siegelings world: SiegeSquires, SiegeKnights and SiegeLords, each with a Siegeling that chose them. Sanctuary City, the Wildlands and a Land for each element. Lore: [`ELE_LORE.md`](ELE_LORE.md). | Bonded, Link Chain | Raidlord Akhar (the old cast's chapter boss: The Umbral) | Squire Tessa, Warden Hobb; old cast: Kazgoro, Snagoth |
| **Magik & Curses** | Every spell has a price, and power builds until it changes you. | Crescendo, Phases | Vorath the Cursed | Lyra Witchveil, Corvus Starcraft |
| **Super City** | Heroes, villains and street fighters who all want the top spot. | Rival, Last Stand | Megaton Brund | Titanium Rhino, Turbo Rebel |
| **Sinners** | Celesto: break a Tenet and you are branded, with ten days to pay in Shafir. Lore: [`SINNERS_LORE.md`](SINNERS_LORE.md). | Final Hour, Counterguard | King Gaspar | Mercy Vane, Old Brand |
| **Rifters** | Crews who live between worlds, running full or running empty. | Zero Point, Reservoir | Voidwright | Echo Warpline, Dax Fallborn |

The Siegelings (17 fighters) live in the world of the same name (first shown as Ele), which is now their own world.

**Unbound's world is nameless for now.** The story will name it at the very end. Until then, no screen, map, card or line of dialogue may name it. The owner has the name; ask them. The Phoenix Rangers live here and your sister was one of them: see [the story outline](UNBOUND_STORY.md).

**Unbound** keeps Willowmere, the six story regions, their bosses (Gorran to Aurelion), the nine recruits and the search for your sister. All of that is already written for this game. The recruits just need a new home world each.

## What carries over

| | Count | What changes |
|---|---|---|
| Fighters | 1,655, plus the 17 Siegelings | Name, four move names, look, trait. Class, stats, elements and weaknesses stay |
| Tales, Dungeons and bosses | 27 of each | Nothing but the names in them |
| Scenario missions | 775 (1,314 rounds), 24 of them raids | Titles and story text. Foes, rounds and levels stay |
| World quests and sister memories | 27 worlds' worth | Text rewritten chapter by chapter |
| Arms, titles, summons | 4,658, 937 and 338 | Plain names such as "Laser Beam" stay; signature ones are renamed |

The full list is [`original_roster.csv`](original_roster.csv), written by `node tools/build_original_roster.js`. The tool refuses any name that reuses a word from a borrowed character's name, or a move name already in the game, and checks that every Tale, Dungeon, boss, mission, raid and Abyss floor still has all the fighters it has today. Names picked by hand go in `KEEP` at the top of the tool.

**The game now shows these names.** The tool also writes `js/original_roster_data.js`, and the game loads it for fighter names, move names and chapter labels. Sprites, traits, arms, titles, summons, story text and places are still the borrowed ones: [`ORIGINAL_ROSTER_SWITCH.md`](ORIGINAL_ROSTER_SWITCH.md) has the full list.

## Chapters

| World | Chapter | Boss | Fighters | Reworked from |
|---|---|---|---|---|
| Siegelings | Wildlands | The Umbral | 167 | Pokemon |
| Siegelings | Tideglass | Dame Cressida | 120 | One Piece |
| Siegelings | Gloamwood | Siegelord Vareth | 102 | Naruto |
| Magik & Curses | Veris | Vorath the Cursed | 60 | Jujutsu Kaisen |
| Magik & Curses | Lucrocose | Mordane | 58 | Fairy Tail |
| Magik & Curses | The Scar | Vexmaw | 51 | Black Clover |
| Magik & Curses | Thirtyfield | Sir Halewyn | 48 | 7ds |
| Magik & Curses | Crown Coliseum | Ozrith | 42 | Fate |
| Magik & Curses | Blackscale | The Dealer | 36 | Full Metal Alchemist |
| Magik & Curses | Fangspire | King Glorp | 26 | That Time I Got Reincarnated as a Slime |
| Super City | Haven | Copycat Prime | 70 | My Hero Academia |
| Super City | The Pinnacle | Auric | 70 | Dragon Ball Z |
| Super City | The Fringe | Megaton Brund | 62 | One Punch Man |
| Super City | Nexus | Maestro Vant | 51 | Persona |
| Super City | Lower Districts | Bastion Crull | 26 | YuYu Hakusho |
| Sinners | The Scour | King Gaspar | 121 | Souls |
| Sinners | The Ribs | Lord Marrow | 57 | Overlord |
| Sinners | Longshade | The Snuffer | 43 | Demon Slayer |
| Sinners | Chainfield | Shiverskin | 29 | Soul Eater |
| Sinners | Pardon | Madame Leash | 28 | Chainsawman |
| Sinners | The Register | Mister Ink | 26 | Death Note |
| Sinners | Idol Yard | Skyfather Orn | 22 | God Of War |
| Rifters | Gale High | Voidwright | 149 | Bleach |
| Rifters | Hayes Row | The Gulper | 65 | League Of Legends |
| Rifters | The Facility | The Marble King | 62 | Solo Leveling |
| Rifters | The Dock Gate | The Strider | 36 | Attack On Titan |
| Rifters | The New Site | Overgrowth | 28 | Digimon |

**A new name is not enough on its own.** A fighter that still looks like, or retells the story of, the original is still recognizable. So each one also needs:

- **A new look.** The sprite builder can make people in bulk; creatures need another source. Sprites taken from other games and fan sites (`assets/franchise-credits.json`, `assets/pokemon-credits.json`) and those drawn to look like named characters are deleted, not recoloured.
- **New story text.** Mission titles, scenes and lines that retell a known plot are rewritten.
- **New places,** where a map copies a known one, such as Shibuya, Namek or Mount Olympus. The Five Bells, The Lamp Road and the Late Round's islands are already original and only need a read-through ("Hidden Leaf" still appears in one exit).

## Order of work

1. **Tune the traits.** Play the ten, then settle the Reservoir cap and the endless Healer fights.
2. **Build one chapter completely,** beside the old universes: Gloamwood in Ele (the chapter once called Shadowfoot), because its 14 Five Bells areas are already original. Fighters, looks, moves, Tale, Dungeon, boss, missions and text. This sets the pattern and the cost for the rest.
3. **Build the other 26 chapters,** one world at a time. Tideglass (once Blackwater; the Late Round's islands) and Long Night (the Lamp Road) come next, because their areas are original too.
4. **Rewrite the story links.** Your sister's four postmarks currently lead to Naruto, Demon Slayer, Solo Leveling and Souls. They become five, one for each world, and each leads to two missing Rangers ([story](UNBOUND_STORY.md)).
5. **Move saves across.** Each old universe maps to its new world. Levels, gold and Essence carry over. Learned traits become the new world's two, and each premade fighter becomes its own replacement from the list, with the same class and stats.
6. **Remove the old material** and add a check that fails if a borrowed name comes back.

Steps 2 to 4 are additions, so the game stays playable throughout. Players see the change at step 5.

## Decide before step 2

- **Chapter and boss names.** Then a trademark search on every name you keep.
- **Siegelings.** This plan assumes you own them.
- **Existing art, video and music.** Confirm you own the logo, title art, opening films and all 17 songs, or have a licence for them. The sprite builder uses LPC art, which is free to use but must stay credited.

Until step 6 the public site still carries the borrowed characters and sprites. Some of those sprites were shared for private or non-commercial use only, so finish step 6 before charging for anything, and get legal advice first. Old versions also remain in the repository's history.

## Godot

Worlds, casts and areas stay plain data, so the port loads them as it would today's.
