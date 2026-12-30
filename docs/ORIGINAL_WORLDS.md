# Five original worlds, plus Unbound

**Goal:** every fighter, place, move and picture in the game belongs to us. The current universes become five original worlds with two traits each. Unbound stays as the starting point.

**Status:** plan only. Nothing has been removed. The five trait pairs are agreed; the ten traits can be played now (Party → Gear → Playtest trait). World, chapter and boss names are suggestions and have not been checked against existing trademarks.

**Approach:** keep the whole foundation and rework the characters in place. Every fighter keeps its class, stats, elements and weaknesses, and gets a new name, new move names, a new look and one of its world's two traits. Each of the 27 rift universes becomes a chapter of one world, with its Tale, Dungeon, boss, missions and raid.

## The worlds

| World | Idea and look | Traits | Boss | Built from |
|---|---|---|---|---|
| **Bellcourt** (Arena) | A courier town where every dispute is settled in the ring. Red roofs, chalk lines, five great bells. | Rival, Last Stand | **Tolliver Fivebell**, champion for forty years, who wants someone to finally beat him | The Five Bells: 14 areas, 60 fights |
| **Encore** (Stage) | A neon city where performance is power and nobody lets the show end. | Crescendo, Phases | **Maestro Vant**, who plays the last song on repeat | The Gatewatch city maps, the arcade look and the game's music |
| **The Late Round** (Clocktower) | Islands linked by a mail boat, where the clocks run down and the post still has to arrive. | Final Hour, Counterguard | **The Overdue Notice**, a debt collector who arrives when your clock does | The Late Round: 12 islands and the sea chart |
| **Verdant Reach** (Wilds) | Forest roads and caves where people and creatures travel as partners. | Bonded, Link Chain | **The Rootmother**, who will not let any pack leave | The Verdant Reach map and the Siegelings: 17 fighters |
| **The Lamp Road** (Void) | One long night walked from lamp to lamp. Light is what you carry, and what you spend. | Zero Point, Reservoir | **The Snuffer**, who collects light and has never felt warm | The Lamp Road: 11 areas |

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

## Chapters

| World | Chapter | Boss | Fighters | Reworked from |
|---|---|---|---|---|
| Bellcourt | The Five Bells | Tolliver Fivebell | 102 | Naruto |
| Bellcourt | Highring Plateau | Auric Vantongue | 70 | Dragon Ball Z |
| Bellcourt | Knockout Row | Colossa Brund | 62 | One Punch Man |
| Bellcourt | Oathfield | Sunmarshal Halewyn | 48 | 7ds |
| Bellcourt | The Seven Corners | Ozrith the Collector | 42 | Fate |
| Bellcourt | The Undercard | Bastion Crull | 26 | YuYu Hakusho |
| Encore | Understudy Academy | Mister Everyrole | 70 | My Hero Academia |
| Encore | Three Lane Park | The Gulper Below | 65 | League Of Legends |
| Encore | Stagedoor Gates | The Marble Audience | 62 | Solo Leveling |
| Encore | The Hexline | Quillfang Asho | 60 | Jujutsu Kaisen |
| Encore | The Rowdy House | Mourncroft Bly | 58 | Fairy Tail |
| Encore | The Late Show | Maestro Vant | 51 | Persona |
| The Late Round | The Banked Fires | Emberlord Gaspar | 121 | Souls |
| The Late Round | The Mail Islands | The Overdue Notice | 120 | One Piece |
| The Late Round | The Exchange | The Blank Clerk | 36 | Full Metal Alchemist |
| The Late Round | Highwater Wall | The Long Strider | 36 | Attack On Titan |
| The Late Round | The Ledger Office | Inkblot Mumm | 26 | Death Note |
| The Late Round | Thunderhead Steps | Skyfather Orn | 22 | God Of War |
| Verdant Reach | Copperleaf Trail | The Rootmother | 167 | Pokemon |
| Verdant Reach | The Clearing Guilds | Vexmaw | 51 | Black Clover |
| Verdant Reach | Packet Woods | Overgrowth Engine | 28 | Digimon |
| Verdant Reach | Puddle Commons | Dewdrop Sovereign | 26 | That Time I Got Reincarnated as a Slime |
| The Lamp Road | Palesand | Aurelius Voidwright | 149 | Bleach |
| The Lamp Road | The Hollow Throne | Bonelord Emeritus | 57 | Overlord |
| The Lamp Road | The Lamp Road | The Snuffer | 43 | Demon Slayer |
| The Lamp Road | Crooked Moon School | Shiverskin | 29 | Soul Eater |
| The Lamp Road | The Bargain Bureau | Madame Leash | 28 | Chainsawman |

**A new name is not enough on its own.** A fighter that still looks like, or retells the story of, the original is still recognizable. So each one also needs:

- **A new look.** The sprite builder can make people in bulk; creatures need another source. Sprites taken from other games and fan sites (`assets/franchise-credits.json`, `assets/pokemon-credits.json`) and those drawn to look like named characters are deleted, not recoloured.
- **New story text.** Mission titles, scenes and lines that retell a known plot are rewritten.
- **New places,** where a map copies a known one, such as Shibuya, Namek or Mount Olympus. The Five Bells, The Lamp Road and the Late Round's islands are already original and only need a read-through ("Hidden Leaf" still appears in one exit).

## Order of work

1. **Tune the traits.** Play the ten, then settle the Reservoir cap and the endless Healer fights.
2. **Build Bellcourt completely,** beside the old universes, starting with The Five Bells: fighters, looks, moves, Tale, Dungeon, boss, missions and text. This sets the pattern and the cost for the rest.
3. **Build the other four:** The Lamp Road, The Late Round, Verdant Reach, then Encore, which needs the most new work.
4. **Rewrite the story links.** Your sister's four postmarks currently lead to Naruto, Demon Slayer, Solo Leveling and Souls. They become Bellcourt, The Lamp Road, Encore and The Late Round, with Verdant Reach optional.
5. **Move saves across.** Each old universe maps to its new world. Levels, gold and Essence carry over. Learned traits become the new world's two, and each premade fighter becomes its own replacement from the list, with the same class and stats.
6. **Remove the old material** and add a check that fails if a borrowed name comes back.

Steps 2 to 4 are additions, so the game stays playable throughout. Players see the change at step 5.

## Decide before step 2

- **World and boss names.** Then a trademark search on the ones you keep.
- **Siegelings.** This plan assumes you own them.
- **Existing art, video and music.** Confirm you own the logo, title art, opening films and all 17 songs, or have a licence for them. The sprite builder uses LPC art, which is free to use but must stay credited.

Until step 6 the public site still carries the borrowed characters and sprites. Some of those sprites were shared for private or non-commercial use only, so finish step 6 before charging for anything, and get legal advice first. Old versions also remain in the repository's history.

## Godot

Worlds, casts and areas stay plain data, so the port loads them as it would today's.
