# Five original worlds, plus Unbound

**Goal:** every fighter, place, move and picture in the game belongs to us. The current universes become five original worlds with two traits each. Unbound stays as the starting point.

**Status:** plan only. Nothing has been removed. The five trait pairs are agreed; the ten traits can be played now (Party → Gear → Playtest trait). World and boss names below are suggestions and have not been checked against existing trademarks.

## The worlds

| World | Idea and look | Traits | Boss | Built from |
|---|---|---|---|---|
| **Bellcourt** (Arena) | A courier town where every dispute is settled in the ring. Red roofs, chalk lines, five great bells. | Rival, Last Stand | **Old Tolliver**, champion for forty years, who wants someone to finally beat him | The Five Bells: 14 areas, 60 fights |
| **Encore** (Stage) | A neon city where performance is power and nobody lets the show end. | Crescendo, Phases | **Maestro Vant**, who plays the last song on repeat | The Gatewatch city maps, the arcade look and the game's music |
| **The Late Round** (Clocktower) | Islands linked by a mail boat, where the clocks run down and the post still has to arrive. | Final Hour, Counterguard | **The Final Notice**, a debt collector who arrives when your clock does | The Late Round: 12 islands and the sea chart |
| **Verdant Reach** (Wilds) | Forest roads and caves where people and creatures travel as partners. | Bonded, Link Chain | **The Rootmother**, who will not let any pack leave | The Verdant Reach map and the Siegelings: 17 fighters |
| **The Lamp Road** (Void) | One long night walked from lamp to lamp. Light is what you carry, and what you spend. | Zero Point, Reservoir | **The Snuffer**, who collects light and has never felt warm | The Lamp Road: 11 areas |

**Unbound** keeps Willowmere, the six story regions, their bosses (Gorran to Aurelion), the nine recruits and the search for your sister. All of that is already written for this game. The recruits just need a new home world each.

## What we have today

| | Now | Plan |
|---|---|---|
| Fighters | 1,673 cards, nearly all other people's characters | 13 per world (12 and a boss), 65 in all. The Siegelings already fill most of Verdant Reach |
| Moves and arms | 4,658 | Keep plain names such as "Laser Beam"; rename or drop signature moves. The move generator covers the rest |
| Titles and summons | 937 and 338 | Keep Unbound titles and Class Deeds after a read-through; write new sets per world |
| Rift worlds | 27 | 5 |
| World quests and sister memories | 27 worlds' worth | 5 of each, rewritten from the best existing ones |

Twelve fighters cover a Tale (8 floors) and a Dungeon (12 floors). The big areas currently use 34 to 74 different fighters each, so each world also needs plain rank-and-file foes, made in the sprite builder.

## Where the old universes go

These are sources of mood and mechanics, not material to rename. A recognizable character, place or signature move is replaced, not relabelled.

| World | Draws on |
|---|---|
| Bellcourt | Naruto, Dragon Ball Z, YuYu Hakusho, One Punch Man, Fate, Seven Deadly Sins |
| Encore | Persona, My Hero Academia, Solo Leveling, Jujutsu Kaisen, Fairy Tail, League of Legends |
| The Late Round | One Piece, Death Note, Fullmetal Alchemist, Attack on Titan, God of War, Souls |
| Verdant Reach | Pokémon, Digimon, Slime, Black Clover |
| The Lamp Road | Demon Slayer, Bleach, Soul Eater, Chainsaw Man, Overlord |
| Removed outright | The three hidden Crown Rift sets, Eminence in Shadow, Hitman Reborn, Angel Beats |

- **Reusable as they are:** the three area roads' layouts, props, residents and secrets, after a read-through for borrowed names (Bellcourt has a "Hidden Leaf" exit, for example).
- **Reusable as code and tiles only:** story maps modelled on known places, such as Shibuya, Namek or Mount Olympus.
- **Must be deleted:** the character sprites taken from other games and fan sites, listed in `assets/franchise-credits.json` and `assets/pokemon-credits.json`, and the sprites drawn to look like named characters.

## Order of work

1. **Tune the traits.** Play the ten, then settle the Reservoir cap and the endless Healer fights.
2. **Build Bellcourt completely,** beside the old universes: 13 fighters, foes, boss, quest and memory. This sets the pattern and the cost for the rest.
3. **Build the other four:** The Lamp Road, The Late Round, Verdant Reach, then Encore, which needs the most new work.
4. **Rewrite the story links.** Your sister's four postmarks currently lead to Naruto, Demon Slayer, Solo Leveling and Souls. They become Bellcourt, The Lamp Road, Encore and The Late Round, with Verdant Reach optional.
5. **Move saves across.** Each old universe maps to its new world. Levels, gold and Essence carry over. Learned traits become the new world's two, and premade fighters become original fighters of the same class.
6. **Remove the old material** and add a check that fails if a borrowed name comes back.

Steps 2 to 4 are additions, so the game stays playable throughout. Players see the change at step 5.

## Decide before step 2

- **World and boss names.** Then a trademark search on the ones you keep.
- **Siegelings.** This plan assumes you own them.
- **Existing art, video and music.** Confirm you own the logo, title art, opening films and all 17 songs, or have a licence for them. The sprite builder uses LPC art, which is free to use but must stay credited.
- **Premade fighters in old saves.** Convert them, as above, or let players choose a replacement.

Until step 6 the public site still carries the borrowed characters and sprites. Some of those sprites were shared for private or non-commercial use only, so finish step 6 before charging for anything, and get legal advice first. Old versions also remain in the repository's history.

## Godot

Worlds, casts and areas stay plain data, so this shrinks the port: 5 worlds of content rather than 27.
