# The people you can bring out (draft)

The owner asked for about ten people in each world who can join you and who are lost with their world if they haven't (2026-12-31: "Draft 10"). **This is a draft for the owner to change.** All five worlds' ten are built (owner, 2026-12-31: "Yes build the other four, add Bailey Bianca and Rachel"). Every line they say, and each class, element and trait, is a draft.

- Everybody here already stands in that world today, so no new names are invented. (The ten of Siegelings are all names from the owner's Siegelings.)
- Class, element, trait and how you win them are proposals. Each takes one of their world's two traits.
- **Owner, 2026-12-31: anybody can be lost except the Rangers.** So the owner's own characters may be on these lists, and Bailey, Bianca and Rachel are in Rifters' ten.
- **Later, not now (owner):** a few enemies might be won over with the right class and dialogue choices. No relationship system for now.
- **Swapped out because they are their world's bed or healer:** Ashka, Moth, Bao, Dr. Osei, Nan Hollow.
- **Only met on the trail, so they stand in town only once their step is done:** Gerald Marcis, Mira Vox, Zahra, Rowan, Bianca, Rachel, Bailey, and Tweeg in Siegelings. They appear the next time you come into the area.
- **Owner, 2026-12-31:** Rachel's rift creates threads; Bailey's rift is neon manipulation.
- **From the scripts:** Mira is a telepath, Bianca's rift is stasis, Rowan's is electricity, Zahra made the amplifier.
- **How it works in the game:** once their step of the trail is done, the person asks to come; say yes and they join like anybody else (bench if the party is full) and no longer stand at home. When the doors go dark the game counts who came out. Rows are `folk` in `js/five_worlds_data.js` plus an entry in `RECRUITS`.

## The Rangers as premade heroes (owner, 2027-01-01)

Select A Premade has a sixth tile for the Unbound world, and its ten heroes are the ten Phoenix Rangers. Each keeps their look, weapon and their own world's trait, so the tile says "The Phoenix Rangers" where the others list two traits. The tile is called **Unbound** until the ending has been won on the device, then it shows the world's own name (which this file, like every other, leaves out). "Won" is kept with the device (`unboundNamed` in the profile record), because the picker opens before a save is loaded; a finished save sets it when the title opens. A Ranger you play as does not join again at the step that frees them: the scene plays as written and one line says nobody new joins.

## Siegelings (Bonded / Link Chain)

The world was shown as Ele until the owner named it Siegelings (2027-01-01); Ele is the land's name in the story text. Recruit ids keep `el_`.

Ele replaced Anchors on 2027-01-01 (owner: "Ele replaces anchors"). Its ten are from the owner's Siegelings ([`ELE_LORE.md`](ELE_LORE.md)); the old ten (`an_*`) are gone. A save that had one of them keeps that fighter as an ordinary roster member. Five have a partner Siegeling that stands beside them and fights with them.

| Who | Where | Class | Element | Trait | Partner | How they come with you |
|---|---|---|---|---|---|---|
| Warden Hobb | Crossgate Stop | Tactician | Earth | Bonded | | Keeper of the crossroads. Asks once the red feather is found. |
| Smith Rowan | Ember & Anvil, Sanctuary City | Fighter | Fire | Link Chain | | Amnus borrowed his second-best hammer. Asks once the feather is found. |
| Squire Tessa | Cinder Rest | Swordsman | Fire | Link Chain | Sundile | Lady Pyla's squire. Asks once you have the Fire Sigil. |
| Scout Iona | Scout Lodge, Sanctuary City | Ranger | Wind | Bonded | | Asks once you have the Fire Sigil. |
| Squire Nia | Windrow | Tactician | Wind | Link Chain | Breezee | Sir Airek's squire. Asks once you have the Wind Sigil. |
| Squire Milo | Frostpine | Assassin | Ice | Link Chain | Fawny | Glacia's squire. Asks once Amnus is out of the Frozen Gullet. |
| Tilda Tinker | Tinker Wagons | Healer | Life | Link Chain | | Asks once the north roads have no toll. |
| Tweeg | Rootwild | Mage | Earth | Bonded | Flora Knight | The Knight of Rootwild. Stands in town only once you have his Sigil, then asks. |
| Squire Kellan | Tinker Wagons | Tank | Earth | Bonded | Squire Bud | Tweeg's squire. Asks once Akhar is off the roads. |
| Squire Bob | Sanctuary City | Tank | Physical | Bonded | Cacty | Asks after the trail ends. |

## Magik & Curses (Crescendo / Phases)

**Owner, 2026-12-31:** the people here are **House Sloth** (see `docs/MAGIK_LORE.md`). Their powers and looks come from the owner's notes and art; their lines are drafts. Real characters take the places first: Jean took Pim's. Father Joce is the one draft left; Gerald Marcis is the owner's.

| Who | Class | Element | Trait | Own moves | Who they are (owner) |
|---|---|---|---|---|---|
| Johnathon | Fighter | Physical | Phases | Dragon Within (Draconic ultimate) | The leader. A dragon inside him |
| Casmos | Swordsman | Fire | Crescendo | Twin Cut, Hellfire, I Up Pole! | Hellfire and swords. "I Up Pole!" when it's time to fight |
| Lucas | Ranger | Dark | Phases | Hexed Arrow, Kitchen Knife, Quiet Curse | The cook, a curse user, a prince, quiet; an archer |
| Myra | Monstrosity | Life | Phases | Sol's Bite, Mending Light, Sol | Mends. Her wolf Sol died and was put inside her; she becomes a giant version of him |
| Ezrael | Healer | Light | Crescendo | (class moves) | The tall twin. He heals |
| Azreal | Mage | Time | Crescendo | Hex Mark, Borrowed Hour, Favourite Curse | The other twin. Time, curses and healing; obsessed with curses |
| Alphreid | Swordsman | Light | Crescendo | Knight's Cut, Vow, Smiting Sword | A knight, 18, half-elf, with a smiting sword |
| Jean | Ranger | Gun | Phases | (class moves) | The House Instructor. She carries a pistol (owner: recruitable while there are places for real characters) |
| Father Joce | Healer | Light | Crescendo | | Draft: kept the vigil at Nine |
| Gerald Marcis | Tactician | Earth | Crescendo | | Owner's character; his joining is a draft |

All seven of House Sloth ask after the first step in Londra. The game uses no tabletop class or spell names for them: the owner's words are turned into the game's own classes and move names.

## Super City (Rival / Last Stand)

Each has a **kind**, one of the owner's ten kinds of hero or villain (a label; drafts except Bubba's, see `docs/SUPERCITY_LORE.md`).

| Who | Kind | Class | Element | Trait | Asks after | Who they are |
|---|---|---|---|---|---|---|
| Mira Vox | Mindbreaker | Mage | Psychic | Rival | Mira tests you | A rogue telepath who tested you first, and then took you on. |
| Lila Grayson | Nova | Mage | Water | Last Stand | General Gaslighter | She does the weather for the academy gardens. |
| Coach Ibby | Iron Fist | Fighter | Physical | Rival | the bout at the Pit | Everybody is born with a punch. He teaches when. |
| Auntie Po | Celestial | Healer | Life | Last Stand | Mira tests you | Eat first. Trouble keeps. |
| Pipes | Specter | Assassin | Poison | Rival | General Gaslighter | He knows every way down, and what not to breathe. |
| Sergeant Cole | none | Ranger | Gun | Rival | the key card | One desk and one form for the whole city. |
| Kai Soto | Nova | Assassin | Gravity | Rival | Mira tests you | He fixes the towers. Gravity is a suggestion. |
| Bubba Hogweed | Infernalist | Tank | Fire | Last Stand | Mira tests you | Coriander "Bubba" Hogweed, called Fender. A bayou cook wreathed in swampfire, with a flaming skillet. Moves: Flash in the Pan, Cast-Iron Dinner Bell, Gator King: Swamp Song |
| Zinova Yazara | Mindbreaker | Fighter | Psychic | Last Stand | General Gaslighter | A Talo'ra from the planet Drarop who reads emotions. Moves: High Five, Friendly Embrace, Heartfelt Blow |
| Croe | Specter | Fighter | Reckless | Last Stand | the bout at the Pit | From the lower districts. He swaps places with anything he touches. Moves: Crowbar Swing, Trade Places, Can't Be Held |

Bubba, Zinova and Croe are the owner's players' characters (owner, 2027-01-01). They took the places of Dot, Gus and Stoker Uri, who are no longer in the game; a save that held one of those keeps the fighter without the row.

## Sinners (Final Hour / Counterguard)

| Who | Class | Element | Trait | Asks after | Who they are |
|---|---|---|---|---|---|
| Mercy Vane | Ranger | Light | Final Hour | you are branded | She saw the brand come. Nobody puts it on you. |
| Saul | Tactician | Earth | Counterguard | the Cradle | Rope, water, lamp oil. Pay him when you come back. |
| Tallow | Assassin | Wind | Final Hour | the Cradle | The child who knows the wind in the Scour is not wind. |
| Old Brand | Tank | Fire | Counterguard | the Vaults | Marked nine times, and paid nine times. |
| Sexton Vale | Summoner | Death | Final Hour | the Cradle | He tends the Ribs. A demon is only Shafir that stood up. |
| Wick | Mage | Light | Final Hour | the Rows | She hands out lamps where the dark starts. |
| Howe | Fighter | Earth | Counterguard | the Idol Yard | When the chain hums, he goes indoors. |
| Toby | Swordsman | Bleed | Final Hour | the Vaults | His pa paid for Forgiveness every month for eleven years. |
| Number 4471 | Fighter | Physical | Counterguard | the trail ends | He came to ask which Tenet he broke, and is still waiting. |
| Bone Picker | Tank | Death | Counterguard | the Idol Yard | He guards the bones of the beast Shabach is said to have felled. |

## Rifters (Zero Point / Reservoir)

| Who | Class | Element | Trait | Asks after | Who they are |
|---|---|---|---|---|---|
| Quick Step | Assassin | Time | Zero Point | Sue Avenue | The owner's hero (sheet). Speed, spent on rescue: Rift Dash, Afterimage, Intercept. Stands at the Hero Association |
| Toyo | Tactician | Energy (the owner said spirit; Energy is the closest element) | Reservoir | the Storm Drains | One of the Rift Twins (sheet). Fortune Weaver. Stands at the Exam Grounds |
| Soyo | Mage | Dark | Zero Point | the Storm Drains | One of the Rift Twins (sheet). Misfortune Weaver. Stands at the Exam Grounds |
| Ivey Oak | Mage | Poison | Reservoir | the Basement Lab | "Old Growth" (sheet). Botanist, 63: Gentleman's Grasp, Widow's Kiss, Sleeping Garden. Stands at the Hero Association |
| Bonnet Man | Assassin | Ranged, with Gravity on Bind | Zero Point | the Vial Store | A vigilante, his own character (owner). Living silk: Silk Line, Bind, Lace Moth. At the Dock Gate once the vials are dealt with |
| Zahra | Healer | Energy | Reservoir | the Basement Lab | She worked in the lab, and on the other side in secret. Basic: Vial Pulse (draft name) |
| Rowan | Fighter | Electric | Reservoir | the Basement Lab | He wanted to be a hero, and took the wrong job. |
| Bianca | Mage | Time | Zero Point | the Basement Lab | One of the Bestketeers. Her rift is stasis, and every move is Time (owner): Hold Still, Stasis Field, Full Stop (draft names) |
| Rachel | Ranger | Ranged | Zero Point | the Basement Lab | One of the Bestketeers. Her rift makes threads (owner): Thread Shot, Stitch, Cat's Cradle |
| Bailey | Fighter | Energy, with Light on Cast Swing | Zero Point | Dr. Gir is beaten | Fought as a dud. Her rift is neon manipulation, and she learns it during the story quest (owner): Cast Swing, Neon Flare, Neon Surge |

## To settle

- Which of these the owner keeps, renames or replaces with their own characters.
- Whether a lost person is gone for good in that save.
- Some need real names: Number 4471, Bone Picker, Pipes.
- Rifters (2026-12-31): the owner's heroes took the places of Lilo, Hero Fan, Lorenzo, Senior and Mr. Hayes, who still stand in Gale City but no longer come with you. Which five gave way was the builder's choice. Astra Vorren, Dana Rollins, Candace Clark and Luke Parsons are at the Hero Association to talk to only. All their lines are drafts.
- Bailey joining after the hero beats Dr. Gir sits awkwardly beside Episode 7, where she beats him herself. In the game she wakes her rift at the Dock Gate with Zahra's amplifier, which follows Episode 6 (the amplifier is made to force-awaken her dormant rift); the place and moment are the game's.

## Settled (owner, 2027-01-01)

- **A lost person is gone for good in that save.**
- Real names for Number 4471, Bone Picker and Pipes: the owner does not know yet; they keep these names.
