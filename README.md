# AnimeVs Adventure
Abyss catalog attack Arms replace their unlocked battle slot using the existing level-scaled AP curve. Each minor crossing draws independently from the weighted event pool, so events can repeat.
Abyss links have three minor stops between numbered floors, including the path to the next layer. Each receipt survives reload and Continue advances to the next stop. Clearing a layer's last floor moves the map to the next layer: its name appears, and the three crossings lead in to its first floor. See [Abyss Pact tuning](docs/ABYSS_PACTS.md) for the new-run bonuses.
On a wide window the Abyss map runs left to right, both zoomed in and as the full map. On an upright phone it runs top to bottom. The floors and crossings sit on the painted path in both.
The lightning countdown above a Digimon shows how many rounds remain for Focus to trigger Resolve. Each supported new form starts its own window. Focus on its second round can skip a form.

In the Abyss, select a move in Choose Hero or the party inspector to see its element or enhancer artwork behind the description. Return brings back the loadout.
In Moves and shops, gold AP shows power and navy ST shows the stamina cost. Gear → Arms shows the name, effect and training progress above the artwork.
In Party and shops, gold AP shows power and navy ST shows the stamina cost. Gear → Arms shows the name, effect and training progress above the artwork.
Each move button has full-width elemental artwork in Choose Hero, Party, shops and battle. Look for a pink heartbeat for Life and dripping crimson for Bleed.
Enhancers have no element. Their dark panels use rose for HP, cyan for stamina, copper for attack, ivory for defense and gold for move power.

The Abyss trays, Pact details and full Fighter Scan meet the side buttons under the center badge. Full Scan replaces the cards and move deck. It opens on the four moves as battle-style cards (power right now, cost and what each one does; tap a card for the full rule). **Build** shows stats, affinities, gear and effects. Close it to return to your selection. Long lists scroll inside the panel.

In the Abyss, open Party and tap a move, gear item, or trait for its full details. Return or Escape keeps the selected fighter. Retreat in an Abyss fight returns to the same room: wounds stay and the foe is still waiting. A crossing keeps your marker until Continue, even after reload. Seven Deadly Sins fighters refill unlocked summon charges when a foe focuses, in addition to their existing stat gains.


Turn your phone on Continue Adventure or Create Your Fighter to switch between the portrait diorama and landscape arcade. Simple keeps the card menu in both orientations.

In Choose Hero → Pacts, select a sigil and tap the center gem badge to inspect its prerequisites. Bind spends gems on an eligible pact for future runs. Back returns to Choose Hero.


While you travel in the 3D overworld, the game prepares terrain up to eight extra tiles ahead. It paints new ground over several frames and keeps recently passed ground nearby for short reversals. The first view still loads in full.

If the browser loses 3D graphics while choosing a reward, the portrait stays available and you can confirm your choice. During exploration the map switches to 2D until the browser restores graphics. Your saved camera preference stays unchanged.

Adventure battles save XP and loot before the victory film. If saving fails, the game warns you and skips the film. Confirm any pending level choices, then open **Summary → Progress** to review unlocks such as Resolve at level 4. Use **Continue** to return to play. Escape closes Options before you can interact with the world again.

## The Unbound campaign

New companions introduce themselves off the battlefield. Use **Party → Talk → Journey** for personal requests, including reserves. Reopen interludes from **Quests**, use Back or Next, or Skip to return. Check the Willowmere mailbox after coming home. See the [campaign guide](docs/UNBOUND_CAMPAIGN.md) for controls and spoilers.

In Party, open a campaign recruit from the active lineup or use Bench → View. Choose Talk to hear their story. Tap a question to hear the answer and tap it again to return to the introduction. Close or Escape returns to the fighter.

An open-world, HD-2D-style pixel-art RPG built on the **ANIME VS+** turn-based battle system. You create your own fighter, explore a large overworld and its towns, recruit a party, and fight through six regions. Your fighter starts with one move and picks up more as they level.

### Seoul Crossing and the Gate survey

At 02:13, eight Gates opened along a Seoul boulevard. The last train came in empty. Find the night crew by following the signals they left across the rifts.

In the adventure, visit **Hunter HQ** and speak to the **Survey desk** near the entrance. Take the blue rift beside the clerk to Seoul Crossing. Walk up to a crystal or obelisk and press **A** to mark it. Follow the flag to the next signal, or tap the goal to find a field note or return to HQ. A locked gate tells you what it needs. Start south at Last Train Station or east in Goblin Forest. Five signals across those two districts and Seoul Crossing open Red Gate Glacier and Ghost Castle. Both lead into Hollow Ant Nest. At 16 marks, investigate Volcano Caves and the Halls of Giants. At 24, enter the Infernal Tower. Follow its stairs to reach Hell’s Throne. A red rift marks a cleared Red Gate site, so you can return safely.

Find all **52 signals across ten districts** and report back to the clerk. Marks save with your adventure. The survey awards no battle victories, XP or Mission Board credit.

**Original terrain prototype** — This uses the earlier district names and art. Open [gatewatch.html](gatewatch.html) directly in a browser for a standalone route preview. Mark the 52 beacons across ten maps. Tap a tile or use arrow keys or WASD to walk, then press Space beside a marker. **Find next beacon** walks to the nearest unmarked beacon in this area. Use the route buttons to travel or check a lock. Blue pads jump between floors. **Find field note** takes you to a local clue.

The preview runs offline, uses no adventure saves and resets on reload. Beacons stand in for encounter clears. Hunter HQ and battles are outside the preview.

The battle rules are adapted from the Discord version of the game ([simmch/animevs](https://github.com/simmch/animevs)). The main sources were `card_class.damage_cal`, `focusing`, `use_block`, `use_blitz`, `standard_resolve_effect`, `crown_utilities.element_mapping` / `enhancer_mapping`, and the boss tactics in `tactics.txt`.

## Roadmap: web now, Godot later

The game is built for the web first, because a link is easy to test and share. The long-term goal is a **Godot 4** version. Changes follow the portability rules in [`CLAUDE.md`](CLAUDE.md), and [`docs/GODOT_PORT.md`](docs/GODOT_PORT.md) maps every module to its Godot equivalent.

## Play

No build step and nothing to install. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

Progress saves automatically in your browser (localStorage).

The installable web app is named **AnimeVs Adventure**. Its female adventurer app icon artwork is in `assets/animevs-logo.png`, the wide title-screen logo is in `assets/animevs-title-logo.png`, and the earlier heroine artwork is preserved in `assets/animevs-heroine.png`. Browser and home-screen icon sizes are in `assets/animevs-icon-*.png`; the tab favicon is in `favicon.svg`, `favicon-32.png`, and `favicon.ico`. Install settings are in `manifest.webmanifest`.

**Play it:** https://siegelingsgame.github.io/AnimeVsPlus2/ — `.github/workflows/pages.yml` publishes `main` to GitHub Pages on every push (`index.html`, `manifest.webmanifest`, the favicons, `css/`, `js/`, `assets/` and `pixelforge/`).

**Play as an app on phones:** the first time the game opens in a phone browser tab (not from the Home Screen), a one-time sheet explains how to add it to the Home Screen so it runs full screen: Share → Add to Home Screen on iPhone/iPad, the browser menu → Install app on Android (or a one-tap **Install app** button when the browser offers one). It never shows on desktop or when already launched from the Home Screen; **Settings → Play as an app** shows the steps again. Code: `js/install-guide.js` + `css/install-guide.css`, ported from Siegelings TCG.

## 3D exploration (HD-2D)

During travel, the renderer loads nearby terrain first and keeps it around for quick turns. The first view of each map still loads together.

Each region has its own main town, with its own street plan, buildings, paving and landmark (`js/town_layouts.js`): Willowmere's green, Sunscar's ring market round the First Well, Rimehold's boardwalks, hearth and frozen lake, Neon Harbor's canal, night market and quay under the blue crane, Gloamhaven's crooked lane between the graves up to its bell tower, and Starfall Sanctum's mirrored court with its orrery.

- **Willowmere** is built from its own cottages (`js/willow_props.js`): every door has a doorstep, a sign and a paved path, and fences stop short of doorways. Streets and alleys are at least two tiles wide with nothing standing in them. On the world road the town stands behind its own gate, and on the map it is drawn as a little town.
- **Sunscar** is built to the same rules in its own style (`js/sunscar_props.js`): flat-roofed clay houses with tiles, domes and wind towers, four stalls round the First Well, a kiln yard, a pool garden and a caravan yard, with palms and dunes all round.
- **Rimehold** follows too (`js/rimehold_props.js`): painted log lodges under deep snow with a log by every door, stalls round the hearth that never goes out, a frozen lake you can walk on, Liv's snow fort, and Per's house, which is a boat turned over.
- **Neon Harbor** follows too (`js/harbor_props.js`): flat-roofed blocks lit by their own signs, a night market beside the last of the old canal, a long quay with containers, trawlers and the blue crane, a lit skyline across the bay, and Imani's home, which is two shipping containers on a pontoon.
- **Gloamhaven** follows too (`js/gloam_props.js`): steep-roofed stone houses with pointed windows, two tended gardens of stones with a lamp by each, a crypt, the Ribbon Tree, a mushroom garden behind the shop, and bare woods and old stones on the hills round it. The villages still use icons on the map.
- **Starfall Sanctum** completes the six (`js/star_props.js`): a white marble town on an island above the clouds, with an avenue between two star pools up to the Orrery and the domed observatory, two standing clocks, and smaller islands drifting round it.
- **Talking in the six towns and the five villages:** people hold a conversation until you say goodbye (`js/town_talk.js`, `js/village_talk.js`). Answers open follow-up questions, they remember what you asked before, and each has something to say when the portal opens and after you’ve used it.
- **Goal chip:** the button under your party shows what you are following, how far it is and which way. **Tap the yellow arrow to quick move there** (tap it again to stop). Tap the words to follow the main story or any open quest, read why the current region matters, or show the goal on the map (★). When several clues are open, the star follows the same clue as the chip. For a clue inside a town, look for the star at that town on the World map.
- **Reading the map:** opening it shows **You are here**. Tap anywhere, or move the mouse, and the pointer names what is there and how far away it is.
- **Quick move:** the arrow on the goal chip, the yellow button beside any goal in the “Where to?” list and the button on the open map all walk your party to the goal, through doors and gates. A long walk shows its start and end and skips the middle. Any key, stick push or tap stops it, and wild monsters leave you alone on the way. It only goes where you could walk: shut gates stay shut, and it isn’t offered during the walking lesson. In portal universes, the five worlds and the Bastion it heads where the arrow points, walks every step (days still count), goes through doors and stops beside a rift, ferry or road sign for you to use.
- **Waystones:** every main town has one. Touch it to travel, free, to any town you have already walked into.
- **Room to walk:** the camera stands further back in towns, so you see the street around you. Willowmere’s streets and alleys are at least two tiles wide with nothing standing in them. Walk into a townsperson and they step aside; with nowhere to go, they let you squeeze past, so nobody can shut you in. People never stop in a one-tile lane or in front of a door. Benches are real 3D benches.
- **Old Arch:** it stands at the foot of Willowmere's main street, in the middle of the hedge below the back lane. The way to the Bastion and the Universe Rift opens inside it (see [Universe Rift](#universe-rift)).
- **Sky and countryside:** every town and the open world have a sky with drifting clouds, a low sun and, after dark, stars. South of Willowmere the road runs on over a brook into wooded hills, past fields, a farm, a turning windmill and grazing animals. You can look at it but not walk there.
- **Talking:** press **A** next to someone, facing them or not (diagonals count), or tap them; people stand still while you are close. A conversation stays open after their lines until you pick **Goodbye**: **Tell me more** hears the rest of what they have to say, **Where is…?** points you to a shop, the waystone or the way out, and **Say that again** repeats it.
- **People notice:** townsfolk change what they say once you beat a region's boss or finish their quests. Signs, stalls and landmarks can be read.
- **Story scenes:** a short scene plays the first time you walk into a town and when you come back after beating its boss, with one more once all six bosses are down. **Skip** ends a scene.
- **Town quests:** each of the five towns past Willowmere has two linked quests. Someone marked **…** has a question for you; a wrong answer gets a hint, and you can try again.
- **World quests:** every universe behind Willowmere's rift has one quest of its own (`js/world_quest_data.js`), with new people, a landmark that changes when you help, and a goal chip that points the way there, across ferries and past locked gates. Clues can teach your party a foe's weakness, and some answers change the fight, the reward or what people say later. In Souls nobody asks: look for a stone. If you lose a quest fight you wake up in the same universe, rounds you have won stay won, and with fewer than three fighters the other side holds back. The Quests tab lists the worlds you have visited under **Beyond the rift**.
- **The Lamp Road (Demon Slayer):** a lit signpost beside your arrival in Shibuya, where Hatsu the tram conductor stands, leads into 11 new areas, from Lanternfold to the bottom of The Long Saltstair: 52 new fights (packs, guards, one-on-one challengers, bosses in rounds), gates and short cuts that wins open, one secret in each area, new people and a night that ends in morning. Foes there stop rising a few levels above their area, and fights usually pay half XP. On both the Lamp Road and the Late Round, win with your highest fighter at least two levels below the listed fight level to earn 150% of the usual XP instead. Each area's battles are fought in a place that looks like it, every foe and boss is a Demon Slayer character, and tactics that come later in a fight are named before it starts. Until you follow something else, the goal chip walks you down the road. Open the map and press **Areas** for the whole road, what is left in each place and **Go**. The open map closes with × or a tap beside it. Bout posts play Mission Board scenarios under their own titles: winning in either place counts in both.
- **The Late Round (One Piece):** Dilly Wren's mail boat, the Tuesday, lies at the quay beside your arrival in Loguetown and sails to 12 new islands with 52 new fights, every foe and boss a One Piece character. Tap the boat at any dock to open the **sea chart**: tap an island, then **Set sail** (or **Land now** to skip the trip). Islands nobody aboard has seen are fog, the next stop is ringed in pink, the yellow glints are things afloat that you fish out the first time you sail a lane, one island drifts, and one is not on the chart at all until you have asked two people where it is. From the open map, **Areas** shows the same chart for finding your way and **All places** lists every island. Travel between islands is by boat only.

Towns are drawn in real 3D (`js/world3d.js`, three.js), inspired by HD-2D games. Gameplay is unchanged: movement, collision, NPCs, doors and shops still run in `js/explore.js`; only the drawing differs.
- **Ground:** cobblestone plazas and streets (generated irregular stones), and grass with curbs.
- **Buildings:** timber-frame walls with beams, braces and lit windows, pitched shingle roofs with gables, chimneys and hanging shop signs.
- **Trees and lamps:** chunky 3D trees, and a forest ring past the town edge. Each lamp post is a real point light with a glow halo.
- **Fountain:** a modelled basin with water and spray.
- **Sprites:** characters, villagers and props are pixel-art cut-outs that cast real shadows.
- **Mood:** a golden-hour sun with long shadows, plus a post pass for tilt-shift depth of field, glow, warm grading and a vignette. Each biome has its own palette and lighting: golden hour, frosty afternoon, neon night and so on. First person adds a soft light near the camera to reveal nearby faces without losing the biome's mood.
- **Graphics:** ⚙ Options → Graphics (or All settings) picks how sharp the 3D world and battles are. **Sharp** (default) renders at 720px tall (battles too) with a light focus blur on the map. **Balanced** renders the map at 480px and battles at 540px. **Retro** is the original chunky look (map 330px with strong tilt-shift blur, battles 400px), and it is the easiest on older phones. The 2D map always draws at the screen's real pixel density (3× on iPhones) with whole-number pixel scaling, so sprites stay crisp and evenly sized; its top/bottom focus blur follows the same setting (lightest on Sharp).
- **Party on the map:** the party walks in a line behind the leader. Fainted fighters drop out of the line (a fainted leader hands the lead to the next fighter standing) and rejoin as soon as they are revived.
- **Clear view:** buildings and trees between the camera and the player turn see-through or cut away. On the overworld and in the journey regions, trees and large landmark sprites shrink out of the way the same way.
- **Night lamps (2D fallback):** in dark towns and regions, every lamp throws a pool of light on the ground around its post.
- **Views:** use the view button or `V` to switch between centered 3D (the default everywhere) and first person. The camera moves through the scene between them. The 2D map is off for now because it lagged; it is only drawn on devices without WebGL. `flatView` in `WORLD_HUD` (`js/data.js`) turns it back on as a choice. Near something that only first person shows, an eye floats over the spot, the view button glows and a card offers to look.
- **Air and names:** snow falls in Frostpeak, embers rise in the Ember Wastes, rain falls on Stormspire at night, and leaves, wisps and motes drift elsewhere (Graphics → Retro draws fewer; Reduced motion draws none). Pickups throw sparks. People, shops, caves, fights and rivals show their name as you come close, and a `!` marks shopkeepers and rivals. Reduced motion switches instantly. In first person, characters and upright scenery sprites turn toward the camera. Drag to look, use `W` and `S` to move forward and back, `A` and `D` to strafe, and `E` to interact. Arrow keys and the touch stick follow the camera as well.
- **Place chip:** next to a town, shop door, ladder, waystone or survey cache, a card appears under your goal at the top left. Tap it to enter, climb or use it. **Enter** also enters a town. To pass by, keep walking.
- **Hidden rooms:** 34 bookcases, wardrobes, clocks, hearths and cracked walls open onto a small room: five in Willowmere, two in every other town, one in each village, and more in road houses, ruins and mines. An eye floats over one when you are near. Look in first person, where light leaks round it, and inspect it. Each room has one named prize (a rare arm, Move Arm or summon) and a chest. It stays open once found. A prize you already own pays gems.
- **Rumors:** 45 people in towns, houses and villages have heard of a hidden room. Ask “Heard any rumors?” and they say where it is, which way to go and what to look at, but not what is inside. Tell them once you find it and they have something to say.
- **Hidden routes:** Explore in first person to reveal the survey hatch near the far Willowmere scouting waypoint. Inspect its latch to unlock the ladder and mark it on the overworld map.
- **Underground travel:** interact with ladders to descend into the survey cache, Willowmere Inn Cellar or Crystal Caverns. Each route has a return ladder.

## Title screen

The title screen shows a live preview of the game (`startAttract` in `js/game.js`), drawn by the real explorer in demo mode in the 3D town. A still picture of the town your save rests in shows from the first moment, and again if the phone drops the 3D graphics, so the title is never empty. On initial page load, a brief loading gate pill holds the menu band while the 3D town builds its first live frames and starts walking; on desktop, Create Your Fighter loads the painted arcade aisle background first and pops its five CRT screens on last with a classic white CRT flash (skipped under reduced motion):
- Your party (or a showcase party on a new install) walks between shop doors and stops to shop.
- The camera sometimes cuts away to follow a villager, and every ~50 seconds it moves on to the next of the six towns.
- On top sits a bold ANIME VS+ poster layout:
  - A bold Anime Vs Adventure logo using the menu's cream, yellow, magenta and violet colors over the live town scene.
  - A JRPG-style location tag showing where the party is and what it's doing.
  - Manga halftone corners.
  - A slanted magenta-to-violet band with three counted chips (universes, fighters, regions) and **New Game**, **How to Play** (a tabbed visual guide that opens on **Start** — a one-page pitch for new players: the game in three steps (make a fighter → explore → win battles), six "what's cool" tiles and a big Let's go! button, counts taken from the card data; then **Battle** — stamina bar, Focus/Blitz/Resolve/Block cards, d20 strip, matchups; **Engage** — the engagement curve chart, its bands and worked examples; **Vs Guide** — every creation choice: overview, classes, elements, enhancers, traits and styles; **Codex** — the world side by category: World (controls, map, encounters, regions), Towns, Quests, Items, Gear, Bosses and Progress). Codex cards come from `GUIDE_CODEX` in `js/data.js` plus the regions, boss tactics, items, buildings and recruits tables; the in-game Codex page has a **📚 Full guide** button. Nothing in the guide scrolls: content is split into pages that fit the screen (◀ ▶, page dots, swipe or arrow keys), a section split across pages repeats its title, and Vs Guide and Codex lists are tap-to-expand rows (one open at a time). The in-game Codex › Rules page links into the four guide tabs. The band also has **Settings**, **Theatre** and **Sound**. Continue appears when a save exists.
- The title and every setup screen work with the mouse, touch, or the arrow keys and Enter. **Esc** goes back one screen, and Back returns to the button you came from.
- The title song is **Zero Gravity**, the same track the pause menus play (⚙ options, panels and pop-ups).
- **The Abyss** is the other way to start, beside **New Game**. It does not create an adventure fighter. Clicking **The Abyss** starts **Shadows in the Vents**, plays its animated descent cutscene (`js/abyss_intro.js`, skippable with **Skip ▸▸**), then resumes your active descent or deals **3 distinct rolled champions** on a fresh run (shown side by side on PC `>= 960×600`, or with a 3-option draft strip on phones) over a living Abyss chasm backdrop. Pick one and lock it in: you stay locked to that champion until you conquer the Abyss, fall in battle, or choose **Quit run** inside the Left Flank Menu. The descent opens as **12 stops** across three 4-stop strata (Ruin Shaft 1–4, Crystal Cavern 5–8, Rift Core 9–12) with a Boss using real **Boss Tactics** on Floor 12. Defeating Floor 12 grants **Completion Awards** (gold bounty, full party heal, permanent party stat blessing, and a 4-choice bonus cache), then plays an animated **8-Layer Reveal Cutscene** unveiling **8 total layers spanning 94 numbered stops** (Upper Chasm, Sunken Ossuary, Crimson Crucible, Astral Frost-Sea, Whispering Mire, Eclipse Clockwork, The Drowned Horizon, and The Unseeing Maw) — each with new chasm art, color palettes, ambient animations, increasingly colossal eldritch monsters, and progressive token-centered darkness until Layer 8 hides everything outside your token location. Every 12th floor (`12, 24, 36, 48, 60, 72, 84, 96`) plus Layer 8's Floor 94 boss uses boss fight mechanics. Defeating **Floor 94** awards grand completion rewards that feel like the ending, then plays a **Final Layer Twist Cutscene** unveiling the **Hidden Final Layer (Floors 95–100)**: a 6-floor boss gauntlet (`95, 96, 98`, and the 6-mechanic True Final Boss on **Floor 100**) with midpoint **Full Heal & Random Boon Sanctuaries** on **Floors 97 & 99**. Flexible stops mix predetermined medallions with glowing **`?` Mystery stops** that roll live in front of you when stepped on — triggering ambush fights, Shops, Rest camps, Recruits, Collectibles, **Summon Shrines**, **Item Finds**, **Trial Mini-Games** (Crystal Stop & Rift Shells), or **Abyssal Altars**. The bottom **Signature FAB dock** handles navigation: Left Flank **Menu** (Sound, Music/Boombox, settings, **Abyss Guide**, Title Screen saving run, and Quit Run), Middle HP-ringed **PARTY** FAB (slimmed-down 1–3 fighter Abyss party sheet), and Right Flank **Fight / Roll Stop / Continue**. A loss ends the run. The adventure save is left alone. This is not the Guild Hall's Abyss Tower.

**New Game** plays one opening before fighter selection. In landscape, the game shuffles six wide openings and plays each once before repeating during the same session. Held upright, it shuffles five portrait cuts (Fighter vs Strategist, Healer vs Monstrosity, Tank vs Assassin, Mage vs Summoner and Boss Fight) the same way. In New Game and Theatre, wide openings fill landscape screens and portrait cuts fill upright phones. The picture keeps its proportions, so extra-wide screens crop the top and bottom and tall phones crop the sides. Turning the device during New Game swaps to the other cut of the same fight and carries on from the same moment. Swordsman vs Ranger has no portrait cut yet, so held upright it shows the whole wide frame. The skip controls stay clear of the status bar and home indicator. Double-tap, double-click, press **Esc** or choose **Skip** to continue.

**The prologue** plays when your fighter is ready (after the practice fight, if you chose the tutorial). It takes about a minute. The sky splits open over your home and something on the other side is coming for your universe. Your big sister tells you to hold the red cord and jumps into the portal to stop it. Inside, she fights it, falls, finds her Focus and Resolve, and is winning when a summoning circle takes her. Outside, you feel three tugs (“Come get me”), the cord breaks, and the thing comes through and destroys everything. Years later your fighter walks into Willowmere under the ruins of the Old Arch, where you take over. Your sister and your younger self share the skin and hair colours you picked; premades get a standard pair. **Skip**, Esc or Enter jumps ahead: once past the story, once more past the walk. It plays once per new game, never on Continue.

**Finding your sister** carries that story into play. Guard Holt meets you on the road into Willowmere and recognises your red cord. Her letter waits in the mailbox: get strong, and the sky will let you through. After each region's boss, that town tells you what she did there. Once the arch is open, the cord pulls toward Willowmere’s Old Arch and the Universe Rift past it, where four postmarks lead to landmarks in Naruto, Demon Slayer, Solo Leveling and Souls, in any order. With all four found, answer her at the mailbox. The **Quests** tab keeps every clue, and lets you read the letter or watch the prologue again. A save from before the prologue can start all this at the mailbox.

**Her memory is in all 27 universes.** Once you've read her letter, a red cord marks one landmark in every world past the Universe Rift. Look at it and that place plays out what she did there, with people who live there and a choice, a prompt or a fight. Four of them (Naruto, Demon Slayer, Solo Leveling, Souls) are the postmarks the story needs; the others are open whenever you like, before or after you find her. The Quests tab counts them, the Universe Rift's list puts 🧵 beside worlds you haven't found her in, and once she's home she talks about each one you've seen.
- **The reunion:** once you've answered her and freed all six regions, the cord leads to the Orrery in Starfall Sanctum. A film, a fight with your sister (it scales with your party; lose and you can go straight back), a second film, and she comes home to live in Willowmere. Both films can be watched again from Quests. With cutscenes off they are told in words.

**Boggrin and the Bastion.** Bandit King Gorran, the first region's boss, keeps a smith in a cage beside his camp: Boggrin, one of the Phoenix Rangers. Nobody fights beside you on the way there: the Boar Den no longer hands out a companion, and Tessa's quest waits until Boggrin is out. After the second fight, **Bobo**, a stunted kobold who says he is a dragon, is waiting at the **boat hut** on the lake shore just west of the Boar Den; talk to him and he walks behind you (if you pass the hut by, he catches you up after the third fight). After the third fight a **note** turns up that points at the fourth, where **Yohan**, a grey warden, is standing; after that fight he walks with you too. Neither fights yet. Beat Gorran and Boggrin comes out and **joins your party as a fighter for the walk home** (if your party is full he only walks along), and **Bobo becomes a summon** you can equip in Gear: he strikes with your own Basic and Special fused into one Draconic hit, at 40% of their combined power. With Chick that makes two summons; a fighter still carries one at a time. Take Boggrin to the Old Arch. Every Ranger's key is something they hold dear, and his, his sister's bangle, was stolen, so he can't open the door. Then the red cord on your wrist starts to glow, the ground shakes, Willowmere comes running and the portal opens. Boggrin knows that cord and can't say why. He takes you in to meet Domminus, the newest Ranger, and Vex, a fire savant and the daughter of a Prince of Hell. Then Boggrin leaves your party and goes back to his forge. When you look at the empty chair and promise to go, you **decide who leaves with you**: Vex comes either way, and either Yohan comes and Bobo stays your summon, or Bobo joins as a fighter and Yohan stays behind (he won't travel with Bobo), in which case Bobo is no longer a summon. The decision is made once. A save that had already promised is asked when it next talks to Vex or looks at the chair. If you beat Gorran in an older save, he finds you on the road or in Willowmere; a save whose portal was already open keeps it.

**The five worlds.** Look at the empty chair in the Bastion, promise to go, and all five arches open. Each world is about 200 × 200 tiles with its own land, light, skyline, people, caves and rooms. An arch there brings you back.

**The ending (first pass).** When all ten Rangers have joined you, look at the empty chair again. It warns you first: sitting down starts the ending, and the five arches go dark for good. The Rangers work out what has been pulling at every world, the doors go out, and three fights follow at the table, the last against Abyssonis, the one who breaks the world. If you lose or close the game, the chair takes you back to the fight you were on.

**People you can bring out.** In each of the five worlds, ten people ask to come with you once their part of the trail is done (fifty in all; the list is in `docs/ENDING_RECRUITS.md`). A few you only meet on the trail, such as Mira Vox or Bailey, wait in town afterwards. Say yes and they join your roster. Anybody who hasn't joined when the doors go dark is lost with their world; only the Rangers are safe either way.

**Each world is a level.** A red feather under a stone starts the trail of the two Rangers who went there. Your goal chip names the next step and points to it. Caves stand barred until the step before opens them, and inside, the thing you came for sits behind a ward: find the lever, deep in the cave, to drop it. Some places are walled until you earn the way in (the Skyspire and the Toll Camp in Ele, the far islands in Rifters, the Brund Arena in Super City). Super City’s metro only goes to stops you have stood at, and the lift to floor 120 wants a key card. Every step pays gold.

**The Siegelings world is about winning over wild Siegelings.** All 21 that can fight stand out in the open: plain ones along the roads, evolved ones in their own Land and in the caves, and each of the four Legendaries at its temple once you hold that Land's Sigil. Walk up to one and press **Fight**. Win, and a reel decides whether it chooses you: **as a companion** who fights in your party, **as a summon**, or **not this time**. Your goal points to the nearest one you don't have, the place chip counts them ("3 of 21 Siegelings with you"), and the map marks those you have walked past, yellow or green. Lose, and you wake at Sunleaf Provisions in Sanctuary City. The Rangers' trail is still there: pick it from the goal list. The Knights' and squires' own partners can't be won over.

**Siegelings is the first world written out.** It replaced Anchors on 2027-01-01 and is built on the owner's Siegelings; the owner named the world "Siegelings" the same day (it was first shown as "Ele", which is now only the name of its land in the story text). Its six steps are scenes with choices, timed taps and fights. You win a Sigil from each of the four Knights: Lady Pyla in the Cinder Temple, Sir Airek at the Skyspire, Glacia in the Frozen Gullet (where you fight Raidlord Akhar's raiders) and Tweeg in the Rootheart Temple. Then you face Raidlord Akhar at his Toll Camp. Siegelings fight beside the Knights. **Whoever you free joins your party, one at a time:** Amnus in the Frozen Gullet, Raiz at the Toll Camp. Five of the ten people you can bring out are squires or a Knight with a partner Siegeling, which stands beside them and fights with them. If three already walk together, you pick who rests on the bench. Its towns have banner arches, stalls and benches. The other four trails can be walked to the end, but their steps are still read, not acted, and have no fights.

| World | What it is | Caves |
|---|---|---|
| **Siegelings** | The owner's Siegelings world (`docs/ELE_LORE.md`; the land is called Ele): Sanctuary City with its Arena and fountain, the Wildlands round it, and the four Lands Emberfall, Frostveil, Zephyr Reach and Rootwild. Squires stand on the roads with their partner Siegelings | Cinder Temple, Frozen Gullet, Rootheart Temple |
| **Magik & Curses** | The owner's world (`docs/MAGIK_LORE.md`): Londra in Albrynn under its clock tower, with Veris, Lucrocose, the Crown Coliseum, Blackscale, Fangspire, Thirtyfield and the Scar round it. Sprocket joins at the Coliseum, then Cora at the Scar | The Struck Archive, The Lot Rooms, Fangspire Labyrinth |
| **Super City** | Avenues, skyscrapers, hover traffic and an elevated train, with a **metro** between districts and **lifts** to the 120th floor. The owner's world (`docs/SUPERCITY_LORE.md`): everybody has a power and there aren't enough heroes. Mira Vox recruits you, you take down General Gaslighter, Mace joins at the Pit and York on floor 120 of the Pinnacle. Everybody with a power is one of **ten kinds** (Nova, Titan, Velocity, Shapeshifter, Infernalist, Mindbreaker, Specter, Iron Fist, Tinker, Celestial), shown when they ask to join and on the Accord screen. There are more villains than heroes. **Side fights** off the trail: talk to the Rougarou at the Bayou Kitchen, Jenny Toxic of ToxiCorp at the Crucible, and John Order at the Pinnacle (he only fights while Croe walks with you). Bubba Hogweed, Zinova Yazara and Croe can be recruited | Gaslight Row, The Cold Room |
| **Sinners** | Celesto, a desert world under a sun that never moves: one road winds in from the dark lands to the spire of Gloria and its Day Wheel. You are branded on arrival and have **ten days** (shown under your party: a day is about 220 steps or a night at an inn; after the last one, judgment comes for you and buys one more day). You free Lunarion, then Gog, and can meet Shabach strolling round Gloria | The Policy Vaults, The Quiet Rows, The Ember Cradle |
| **Rifters** | The owner's story (`docs/RIFTERS_LORE.md`): Gale City on a bay, where a rift is a person's power and a dud has none. Van Lilo's on Sue Avenue, the Hero Association on exam day, the Exam Grounds, Gale High, Hayes Row, Dr. Gir's Facility, the New Site and the Dock Gate. Eralos joins in the Storm Drains, then Telani at the Dock Gate | The Storm Drains, The Basement Lab, The Vial Store |

The goal marker leads to the nearest place you haven't found. Some people let your party rest, and there are chests. There are no fights there yet: the original fighters come later.

Until then the Old Arch, where Willowmere's main street leaves town in the south, is just an old stone arch: the road runs on through it, but you can't follow it. Then a portal opens inside it (see [Universe Rift](#universe-rift)): walk through, or press **A** beside it. The Universe Rift to the 27 current worlds stands inside, near where you arrive. Xia meets you, Boggrin sells protections, Domminus sells ability arms, and an empty chair at the long table starts the search. Its five rifts (Anchors, Magik & Curses, Super City, Sinners, Rifters) stay closed until those worlds are built.

When you launch from an iPhone Home Screen icon, **Full screen** opens the iOS player if available during the portrait intro. Pinch outward there to fill a tall screen. Closing that player continues to fighter selection.

**Theatre** (on the title, and in Settings) lets you replay any of the six openings. Pick a fight, then **Landscape** or **Portrait**, and use the player controls to pause or seek. The format you pick stays put when you turn the phone. **Close** or **Esc** returns to the format choice, and **Back** to the list. Replays leave the New Game order and your save alone.

On desktop, the three menu choices sit on the front of the ANIME VS+ cabinet. Use its pink joystick or 1P to tour towns. The blue joystick starts sparring. Yellow goes back, blue goes forward, and pink or 2P shows a sparring demo. VOL toggles game sound. TV channels still work independently. Create, Select and Settings open inside the CRT and zoom to fill the window, and Back pulls out of the screen the same way. Press Enter, Space or Escape (or click, on the way back) to finish the zoom early. Reduced motion skips both. Try the OPEN sign, the far cabinet and the cat crossing the aisle.

Press the out-of-order VS Turbo II cabinet once to drop the sign onto the floor and preview The Abyss. The sign stays there until the floor opens and swallows it. Press again after it lights up to start or resume a descent. Back returns to the arcade. Hero cards show the title, equipped moves, summon and trait. An Arm shares its element label, such as Sword Arm. Tap the move to preview it and see whether the Arm replaces or boosts it. Summons, traits and titles also have previews. Tap any move, title, summon, trait or protection badge to open a dedicated detail page in the full move area with a generous Return button (or press Escape to return). With motion enabled, the floor splits and the camera dives into the descent. Watch the skyline for planes and shooting stars, and look above the cabinets for the cat. The stick, buttons and coin slots all work. Tap the distant machines in quick succession to build a combo. Every fifth tap swings the lamps. Tap a suspended light to swing the entire fixture or tap the pink wall strip for a ripple.

The fighter entry page offers **Create Your Vs Fighter**, **Select A Premade**, and **Settings**. **Select A Premade** offers, for now, eighty-four heroes on six tiles: the fifty people who can be recruited in the five worlds (Siegelings, Magik & Curses, Super City, Sinners, Rifters; each tile shows its two traits), the thirteen Phoenix Rangers on a sixth tile, **Unbound** (ten a page, with ‹ › to reach Vex, Yohan and Bobo on the second), and, on the Siegelings tile, the Siegeling creatures that have animated sprite sheets (twenty-one now). Pick a tile, then one of its ten. On the Siegelings hero screen two pills, **People** and **Siegelings**, switch between the ten people and the creatures, ten a page with ‹ › to turn pages. A Siegeling you pick is the hero as its card: its own three moves and enhancer, its stats, the Notch Link trait and its own animated sprite on the map and in battle. Which creatures are listed is read from the sheet data (`AVEngine.premadeCreatures`, `AVData.PREMADES.creatures`), so one that gains animations appears by itself; the one-picture stills are never offered. The sixth tile reads Unbound until the ending has been won on this device; after that it shows that world's own name. A Ranger you play as keeps their own look, weapon and their world's trait, and does not join a second time when their world's trail frees them. Each is shown in the look they have in their world and in battle, with class, element, trait, Super City kind, blurb and moves, and a 3D battle preview. They start at level 5 with the starter gear, and whoever you pick is with you from the start, so they (and a Squire's partner Siegeling) do not also stand in their world. `AVData.PREMADES.source` in `js/data.js` switches the list: `'recruits'` (now) or `'cards'` (the old cast and its universe wall, which stays in the game as opponents). Custom creation starts with your look (class sprite or the sprite builder), then a carousel for class, starting element and the Unbound trait. Full Details lists each class’s starter elements, enhancers and future subclasses; **Escape** or **Close** leaves it. On a phone the search and name boxes open a screen of their own above the keyboard. If you already have an adventure, starting a new one asks first, and **Cancel** changes nothing. Combat style (how elements leave the weapon, Ultimate finisher, aura colour) starts from your class and weapon and can be changed later from Party → Style. Each choice plays an ability preview in a rotating 3D battle arena, with full details available on demand. Class previews demonstrate their mechanics: dummy attacks trigger Parry, Barrier, Shield, and healing; Resolve leads into critical or double strikes; summons attack; and Tactician blocks earn Strategy Points before crafting protections. Premade selection starts with a wall of worlds, each with its own colours, a fighter and how many are still to find (search by name, or press 🎲 for a random world), then a fighter carousel with a large rotating battle viewport. The preview cycles through each fighter’s attacks, enhancer, class, and universe trait; a compact move and trait summary stays visible. Both paths can enter the world directly or play a short Willowmere tutorial that teaches movement and interaction. A created fighter starts at level 1. A **premade starts at level 5** (`PREMADE_LEVEL` in `js/data.js`) with all four moves, Resolve, training and the Chick summon open, and has one level to go for the Universe Rift. In the character studio the top row holds only Back and the title, so the 3D preview gets the height; under the preview sit round **📘 Vs Guide** (opens the guide on the current step's tab) and **🔊 sound** buttons beside the name box. The premade header keeps its **📘** Vs Guide button. Every setup screen fits one screen without scrolling; in landscape both the studio and the premade picker put the 3D preview on the left and the choice card, picker and buttons on the right, styled with the same chunky arcade buttons as the title menu and Vs Guide.

**Original names:** premade fighters, card foes and bosses carry original names and move names, and each universe reads as a chapter of one of the five worlds (`js/original_roster_data.js`). An older save's fighters are renamed when it loads; a name you typed is kept. Sprites, traits, gear and story text are not switched yet: see [`docs/ORIGINAL_ROSTER_SWITCH.md`](docs/ORIGINAL_ROSTER_SWITCH.md).

**Story scenes** fill the screen on every device, with no bars above or below. **Phones on their side:** films do too. In a phone browser tab, where the browser's own bars take part of the screen, the HUD packs tighter (party plates in a row, a smaller map and thumb buttons), and a small chip offers the fix each time you go into the world: **Install app** where the browser offers it (Android), **Full screen** where the page may ask for it, or **How** (the Add to Home Screen steps). Close it three times and it stops asking.

The landing-page town tour uses a higher, wider view in landscape, with the menu in one row on phones. Portrait retains its closer view.

**Clear data** (🗑️, beside the mute button at the top of Settings) asks first, then deletes everything the game keeps on this device: the adventure, Abyss runs and gems, fighters you've met, settings, sound and boombox songs. The game restarts at a fresh title. Other games on the same site keep their data. Clearing an online account comes later.

Settings fit on one screen in either orientation: tap a tile to step to its next choice (Left and Right step both ways on a keyboard), and the green screen says what it does. Theatre and installation help are tiles too. Changes save immediately. Settings save default manual/auto battle control, the battle camera, battle speed, whether enemy cards show in battle (hidden by default), sound mode, dialogue text beeps, and dialogue camera angles. During conversations, text plays soft chiptune beeps and the camera alternates between nearby speakers.

## Class enhancers and mastery

At level 2, each custom fighter chooses a class enhancer. The Vs Guide also includes a searchable summon catalog.

| Class | Starting enhancers | | Class | Starting enhancers |
|---|---|---|---|---|
| Fighter | ATK, RAGE | | Healer | HLT (Heal), CRYSTAL |
| Mage | STAM, WAVE | | Summoner | CREATION, LIFE |
| Ranger | BLAST, CONFUSE | | Swordsman | STANCE, BRACE |
| Tank | GROWTH, DEF | | Tactician (Strategist) | DRAIN, DESTRUCTION |
| Assassin | FLOG, WITHER | | Monstrosity | FEAR, BZRK |

- **Learning more:** other enhancers come from the world: level-ups, Move Arms, shops, quests and stories. A fighter can equip and use any enhancer they have learned.
- **Mastery:** using an off-class enhancer **10 times** with a class earns an achievement and unlocks it for that class forever. Every future fighter of that class can pick it at level 2 (marked ★).
  - Uses are counted per class across battles, and the battle results show progress such as "FIGHTER · WAVE mastery 4 / 10".
  - Mastery lives in a player profile (`animevs_profile_v1` in localStorage), separate from the save, so it carries over to new games.
- **Card presets** keep their card's signature enhancer.

The rules are data (`CLASS_ENHANCERS` and `ENHANCER_MASTERY` in `js/data.js`), and the mastery bookkeeping is a pure engine function (`recordEnhancerUses` in `js/engine.js`).

## Earned affinities (created characters)

Card fighters keep the weaknesses and resistances from their card. Created fighters start neutral and earn affinities in play:

1. **Weakness:** a critical hit of an element you have no affinity with has a 25% chance to leave you **weak** to it (×1.6 damage taken).
2. **Fix it at a Dojo (🧬 Affinities tab):**
   - pay to **remove** the weakness;
   - or pay 4× as much to turn it into a **resistance** (×0.45 damage taken).
   - Every fix raises the price of the next one.
3. **Immunity:** a resistance becomes an **immunity** after it has soaked enough damage of that element. The amount grows with level.
4. **Final upgrade:** once an immunity has blocked enough damage, choose **Repel** (the hit bounces back) or **Absorb** (the hit heals you) for that element at a Dojo.

Battle results report new weaknesses, upgrades and progress. The fighter card shows the current affinities. Prices and thresholds are in `AFFINITY` in `js/data.js`. The ladder is pure engine code (`recordAffinity`, `affinityCost`, `trainAffinity`, `chooseAffinity`), checked by `node tools/test_affinity.js`.

## Custom sprites (sprite builder)

"Create your VS fighter" now starts with a choice: **use the class sprite** (the creator as before) or **design your sprite**.

- **Layout:** the fighter takes most of the screen (about half of a phone, however many options there are), with a 🎲 Random button and Idle / Walk / Attack / Cast / Hurt pills. Under it, or beside it in landscape, you dress one part at a time.
- **Eleven steps:** Body, Height, Face, Hair, Hat, Top, Cape, Gloves, Legs, Feet, Weapon. **Next: Hair →** opens the next part and **←** the one before; the icons jump to any part, and visited ones get a tick. **Finish ✓** leaves the builder at any time. On the last step it becomes the big button (**Use this sprite ✓**, or **Save sprite** from the party screen).
- **Picking:** a strip of pictures shows your own fighter wearing each option. Swipe it, tap one, or use ◀ ▶; the picked name is in large letters. Colours are in the row below. Large windows show the pictures as a grid.
- **Look closer:** tap the stage (or 🔍) to see the sprite full screen, still animated. **← Back** or Escape returns to the builder with everything as you left it.
- **What each part offers:**
  - **Body:** six builds (average, lean, buff, chubby, round, hulking), each in two shapes, and 19 skin colours, including steel, gold and crimson.
  - **Height:** tiny, short, average, tall or giant. Builds and heights reshape the fighter with everything they wear, so every outfit, hat and weapon fits all of them. They only change the looks, not the stats.
  - **Ready-coloured pieces** sit in the normal lists (Blonde spikes, Orange track jacket, Red hero boots, Purple trimmed cloak). Many belong to a set fans will recognise, which the game never says; the parts for the main character of all 28 story universes are there to find.
  - **Face and Hat:** 20 faces (human, young, old, old with a long beard, bearded, elf, dwarf, orc, goblin, troll, zombie, vampire, stitched giant, skull, robot, half machine, alien, lizard, rabbit and boar). Some bring a skin colour, which you can change; yours comes back when you pick another face. Then eye colour, 33 kinds of headwear and their colour: a straw hat with a ribbon, a ninja headband with a steel plate, a trainer cap, goggles, pirate, wizard and Santa hats, viking, winged and knight helms, cat and wolf ears and more. Full helmets tuck away your hairstyle. Hats let it hang out below the rim. Headbands and bandanas sit over visible hair.
  - **Hair:** 42 styles plus bald, and hair colour.
  - **Outfit:** top (17 kinds, from shirts and armour to a reaper robe, checkered haori, open coat and fighting gi), cape (plain, tattered or trimmed) and gloves, wristbands or bracers, with colours. Robes and cloaks start out black.
  - **Legs:** legs, with colour.
  - **Feet:** shoes, boots or plate, with colour.
  - **Weapon:** bare fists or 32 weapons, each with its own attack animation (heavy slash, long slash, thrust, staff strike, shoot, overhead smash). Bare fists box: a jab, a cross and an uppercut. **Spear** and **Trident** thrust and are thrown like javelins; the **Axe** swings heavy, is thrown end over end and called back to the hand, and **Twin axes** fight like the other two-weapon sets; the **Floating spell book** hovers beside the fighter, lights up when it casts and is pushed out at the target; **Sword & pistol** cuts twice with the sword and fires the pistol in the other hand (its Ranged and Gun moves are that shot). **Pistol** and **Twin pistols** are holstered on the hip (twin pistols tuck the second one in the belt). Their attack draws, holds the arm straight out and fires with a muzzle flash and recoil; Twin pistols hold both arms out, a pistol in each hand, and fire them in turn. Ranged and Gun moves both play that attack and fire bullets. They include a scythe and two-weapon sets (twin katanas, scimitars, longswords, daggers, energy swords, maces and axes, or rapier & dagger). Two-weapon fighters hold one in each hand, standing, walking and fighting: the front hand cuts upwards, both rise, then the back hand chops down. That lands one more visible strike in a melee attack; damage is the same. **Grip** picks how they hold them: *Front and back* (that combo) or *Both forward*, where both point ahead and melee attacks become a cyclone: arms straight out to the sides, a weapon pointing outward from each hand, spinning the whole body. **Style** offers every weapon a second way to fight: *Reverse grip* for swords and daggers (the blade held back along the forearm, backhand cuts, and walking that way too), *Twirl* for staves, polearms, maces, axes, clubs, wands and the scythe (spun in the hand, ending in a thrust), *Rapid fire* for bows, crossbows, slingshots and pistols (three quick shots), *Double throw* for the boomerang, *Kung fu kicks* for bare fists (a front kick, then a jumping high kick), *Command the book* (point, and the book blasts from over the hand), and *Shoot then cut* for Sword & pistol. Knights and books pick their colour in the same row.
- **Preview and Randomize:** a live preview plays Idle, Walk, Attack, Cast and Hurt. The bow's Attack preview shows the arrow fly before the shot resets. 🎲 Randomize rolls a whole look.
- **No sprite step in the creator:** the look choice settles it. The class sprite follows the class you pick; a designed sprite stays your sprite.
- **Party menu → Sprite:** pick how a fighter appears.
  - **Auto** keeps the creator's pick, upgrading with subclass and speciality.
  - **Class**, **Subclass** and **Speciality** pick those looks.
  - **Custom** is the built look. The hero can **🎨 Edit sprite** any time.
- **How it works:**
  - The parts are LPC layers exported once by `tools/build_lpc_kit.js` (spec: `tools/lpc_kit.js`) into `assets/lpc/kit/`.
  - `js/lpc_custom.js` stacks and recolours them in the browser into a normal LPC sheet (`cu_<id>`), so battles, the world and portraits animate it like any class sprite.
  - LPC has no openly licensed straw hat, ninja plate, cap, goggles, haori, scythe or second weapon hand, so the build script makes them from other LPC parts. `node tools/test_lpc_kit.js` and `node tools/test_sprite_builder_browser.cjs` check the kit and the builder.
  - The look is saved as plain data on the fighter (`look`, `spriteMode`).

## Named character sprites

God of War, League of Legends, Death Note, Hitman Reborn, Fullmetal Alchemist, Fairy Tail, Jujutsu Kaisen, One Punch Man and Souls fighters have their own animated sprites: every card in those worlds, plus the 26 Demon Slayer cards that had no art (476 in all), and Athena and Hephaestus on the God of War map. They show on premade cards, in battles, on portal maps and in icons. The Death Note, Fullmetal Alchemist, Fairy Tail, Jujutsu Kaisen, One Punch Man, Souls and Demon Slayer fights use them too (as do the Death Note guides L and Soichiro Yagami); Acnologia and the Souls dragons are drawn dragons, the Bloodborne beasts drawn wolves, and the great serpents and One Punch Man's centipedes drawn worms; a Death Note is the floating book, and the Shinigami get drawn wings.

- **Built from the sprite builder's parts:** each look is plain data in `tools/named_looks.js` (the same parts and colours as the builder), baked by `node tools/build_named_sprites.js` into `assets/lpc/named/` and `js/lpc_named_data.js` under the card's art key `cd_<card>`. The builder has no axe, so Kratos carries the mace and round shield (axe and Guardian Shield).
- **Two-fighter cards** (Kratos And Atreus, Kratos and Loki, Xayah And Rakan) stand both looks in one frame. The two Valkyries and the Shinigami (Ryuk, Rem, Sidoh, the Shinigami King) get drawn wings.
- **Beasts no builder body fits** are drawn in code by `tools/named_beasts.js`: Garm, Hecarim, Baron Nashor and Aurelion Sol.
- These are card art only: the sprite builder never offers them as outfits. Pictures without a browser: `node tools/named_preview.js out.png 'God Of War'`.

## Subclass sprites and signature attacks

All 30 Lv 3 subclasses have their own animated fighter and a signature attack effect:

| Class | Subclass sprites (weapon · attack) |
|---|---|
| Fighter | Brawler (gauntlets · punch) · Vanguard (greataxe · slam) · Duelist (rapier · thrust) |
| Mage | Pyromancer (fire staff · cast) · Tidecaller (trident · cast) · Geomancer (earth staff · slam) |
| Ranger | Marksman (bow) · Gunslinger (revolver) · Trapper (crossbow) |
| Tank | Juggernaut (hammer + tower shield) · Warden (mace + shield) · Bulwark (greatshield bash) |
| Healer | Restorer (wand) · Soulmender (scythe) · Dreamkeeper (moon staff) |
| Assassin | Shadowblade (twin daggers) · Venomist (venom claws) · Hitman (rifle) |
| Swordsman | Sword Saint (katana) · Ravager (greatsword) · Blood Knight (crimson blade) |
| Monstrosity | Behemoth (fists · stomp) · Nightmare (shadow claws) · Ravener (blood claws) |
| Summoner | Mindbinder (crystal orb) · Arcanist (tome) · Chronomancer (hourglass staff) |
| Tactician | Strategist (sabre) · Saboteur (bombs) · Controller (crystal cane) |

- **Sprites:** each fighter has idle, walk, attack, hurt and pose clips in 4 directions, 2,070 frames in all.
  - The specs are plain data in `tools/subclass_sprites.js`. `node tools/build_subclass_sprites.js` renders them, deterministically, into `assets/sprites.png`. Add `--sheet out.png` for a QA contact sheet.
  - They use the atlas' clip format, so battles and the overworld animate them. Attack and hurt clips now play once from the start of the move.
- **Signature attacks:** each subclass has a PixelForge effect (`pf/sub-*` in `tools/pfx_specs.js`) that lands on its Specials and Ultimates. Browse them in FX Lab → Subclasses.
- **Older saves:** fighters still wearing the old stand-in art switch to their subclass sprite (save v9).
- `node tools/test_subclass_sprites.js` checks every subclass has its sprite, every clip and direction, and its effect.

## Class move trees

Your class offers six starting elements that determine your Basic move. A created fighter's standard moves carry **class signature names** (`CLASS_MOVE_NAMES` in `js/data.js`): the Basic is named for the class and starting element (a Mage's Fire Bolt, a Fighter's Haymaker), and the Lv 3 Special and Lv 5 Ultimate for the class and the element chosen; the class's two enhancers have their own names too (`CLASS_ENHANCER_NAMES`, e.g. the Mage's Mana Surge). Moves learned later come from the ANIME VS+ move pool. Placeholder database records (`HIDDEN_ARMS`: MOVE1, C1, …) are never handed out, and saves that had one are renamed on load (save v10). At Lv 3, you choose one of three class-specific Special elements and gain a named subclass. At Lv 5, you choose one of three Ultimate specialties from that branch. Battle results present these choices with a rotating character preview and element effects; choosing a subclass also changes the fighter's sprite. Choices from other XP sources remain available in Moves. Found Move Arms and Dojo purchases can still add moves to equip later. Premade fighters keep their signature moves. The class paths and names are in `MOVE_TREES` in `js/data.js`. Summoner → Mindbinder can choose Draconic as an Ultimate.

## Battle Tutorial

Choose **Play Tutorial** at the end of character select (pink until you have a save; it runs before your first steps in the world), **Practice fight** in How to Play (title screen, or ⚙ Options in the world), or **Train with the dummy** in the Dojo's Training tab. It is a real, no-stakes fight: you borrow Sakura Haruno and must bring the Training Dummy to 0 HP. Nine short lessons follow the unlock order, each marked "Yours from level 1" (Basic, Block, Focus) or "Unlocks at level N" (Enhancer, Special, Blitz, Resolve, Summon, Ultimate). After your Block the dummy swings hard and the card shows how much the Block saved; the Ultimate finishes the fight. The last page lists what your own hero gets at each level. **Leave** in the battle menu skips the lesson.

After the tutorial a three-step walking lesson (walk, talk to a person, follow the goal card) says where to heal, where to buy moves and that the game saves as you walk. Tapping or clicking a spot you can't stand on walks you as near as possible, and tapping the small map shows the area around you. Each battle lesson ends with the button to press, which has a thick green outline. Outside the first town one line explains wild fights and the danger dot by your gold. If you chose the tutorial, your first real fight shows a line or two under the foes on your turns, and it comes back until you win a fight. A new hero is pointed at **Basic** until their first move. A premade has every move, so the tip follows the Ultimate instead: use moves, Focus (or Blitz) to charge it, then use it. With the Ultimate meter off it explains saving stamina for it. **Enter The World** skips every one of these tips. A lost fight at level 3 or lower says what to do next. In battle, tap any icon or number on a raised card, or in the strip at the bottom on bigger screens, to read what it means. A story battle opens when you tap its landmark or its ring, or when you press **A** (Space) or the ⚔ card within two steps of it.

## Battle stadium (3D)

Battles fill the whole screen. The arena is a real 3D scene (`js/battle3d.js`, using [three.js](https://threejs.org) r149, MIT, bundled in `js/vendor/`). It renders at a fixed height set by the Graphics setting (Sharp 720 px, Balanced 540 px, Retro 400 px) and scales up with nearest-neighbour, for an HD-2D look:

### Playtest traits
Ten original traits can be tried beside the universe traits: Party → Gear → **Playtest trait**. They are free to swap, replace the fighter's universe trait in battle only, and leave the saved trait alone. Only your own fighters can wear them. Rules are `NEW_TRAITS` in `js/traits.js`; every number, and the `on` switch that hides them, is `NEW_TRAITS` in `js/data.js`. Check them with `node tools/test_new_traits.js`.
- **Battle locations:** continuous pixel-textured ground extends beyond the camera. Forest fights take place in clearings ringed by trees, rivers flow beside coastal and marsh fights, towns and walled castles rise on the horizon, and caves have enclosing rock formations. The 2D fallback uses matching location backdrops.
- **Backdrop:** a sky dome, three mountain rings that fade into the fog, a sea of mist and drifting biome particles.
- **Fighters and props:** the pixel-art sprites are billboards that turn to face their opponents.
- **Camera director (Vs):** the 3D camera keeps orbiting through regular attacks. Idle close-ups alternate between an enemy and a party fighter. Critical hits can follow a projectile or move to the defender’s perspective. Click a fighter card to inspect their moves, stats, and affinities, or hover over a fighter for brief camera focus.
- **Fighter bubbles:** tapping a fighter (in the arena, on its card or on the dock button) floats its scan around it in the 3D arena: a name pill with class and element and the HP bar above, **ATK · DEF · SPD · ST** bubbles on the left, active effects and the trait on the right, and **Moves** and **Full scan** under its feet. Tap a bubble for its explanation; **Moves** swaps the stats for the fighter's moves; **Full scan** opens the full panel below; ✕ or tapping the fighter again closes them. The bubbles follow the fighter as the camera moves, stay inside the open arena (shrinking a little on short phones), and the 2D fallback arena opens the panel directly.
- **Fighter scan:** underlined class, element, trait, enhancer, gear, status, and move terms open linked explanations on hover or tap (CK3-style nested tooltips). The same tooltip works in the guide (Battle, Engage, Vs Guide, Codex) and on the in-game Codex page: class, element, enhancer, trait, region, boss-tactic and item names and rule words in descriptions are underlined, and terms inside a tooltip open the next one (← goes back). Related terms lead to Focus, Resolve, AP, protections, and other rules without lengthening the scan panel.
- **Battle maps are places** (`js/battle_locations.js`): every biome has its own landmark, painted ground, water and scenery (a windmill crossroads, a shipwreck beach, a shrine in the old wood, a caldera forge...). Stage fights stand in a town square, bosses and rifts in a castle courtyard, both in the biome's own style. Two pieces on each map work as cover. Expansion areas and cities keep their own scenes.
- **Skies, light and weather** (`js/battle_sky.js`): each battle map has its own hour. Painted skies with drifting clouds and a sun or moon (bright morning at the windmill, desert sunset at the temple, polar dusk with an aurora at the icefall, an eclipse over the abyss gate, a thunderstorm with rain and lightning at the observatory). The sun casts real shadows on stronger devices (drawn once per battle and reused, since the sun and scenery do not move); only the weakest (2 cores or 2 GB and below) keep soft blob shadows alone. Mist, light shafts, fireflies, far birds, cloud shadows and glowing fires fill the air, and low undergrowth fills the ground between the fight and the woods. Reduced effects turns the lightning flash off.
- **Roadsides:** open-field maps have lampposts (or lanterns and braziers, by biome) along their roads, with benches, signposts, fences, crates, carts and the like beside them and around the field. Lamps glow, and light their surroundings after dark.
- **Battle camera:** ☰ menu › **Camera** (also in Settings) switches between **Classic** (your team left, foes right, still camera), **Vs** (circles the fight and cuts in on big hits; the default) and **Action** (fighters run at the pace of their SPD, use cover, and a Blitz flashes behind an enemy). It can be changed mid-fight, works on every battle map and never changes the rules. **Auto battle switches to Action by itself**, and taking control brings your own camera back. Changing the camera while auto battle is on is remembered for auto battle only (`autoView` in the save).
- **Widescreen:** on wide screens (and phones held sideways) the whole HUD sits in a column on the right, so the arena gets the full height. Squarish and portrait screens keep it at the bottom.
- **HUD (arcade style, `css/battle-hud.css`):** the battle uses the same paper-arcade look as the menus and guide, and the camera frames the space the HUD leaves open.
- The encounter name stamps onto the screen as a tilted paper sticker when a fight starts. With reduced motion enabled, the sticker holds still.
  - **Top:** the encounter title and round, a 📜 **log** toggle (drops the full battle log over the arena) and a ☰ **menu** button (Auto, Speed, Sound, Enemy cards, Guide, Flee/Retreat), then foe plates when shown. Enemy cards show HP, stamina, ATK, DEF and SPD. They are **hidden by default** so the arena gets the whole top band; foes still show HP, stamina and effects over their sprites, and you tap them in the scene to target or scan. Turn them on from the battle menu or Settings → Enemy cards.
  - **Bottom:** the party rail and a pink stage holding the move deck and the dock. Party cards are tucked behind the stage like punch cards, showing only a name tab with a thin HP line. The acting fighter's card rises and sways on their turn (and cards rise as ally targets). Tap a tab to raise that card for 2 seconds; tap the raised card to open its scan. With a mouse, hovering raises the card and a click scans. Sideways, the arena gets the whole left side and a full-height right-hand column (300–400 px wide, running through the phone's right and bottom safe areas) holds, top to bottom: a **turn tracker** (who acts now, the rest of the round, then the next round forecast by speed), your **party cards** side by side (always shown, tap to scan), the compact move cards and Blitz / Block. The stat strip is left out because the party cards show the same numbers.
  - **Turn timeline:** a row of faces shows who acts now (large) and every coming turn, left to right, with a tag where the next round starts. It runs along the top on upright screens and heads the right-hand column on wide ones. Your team is round, foes are square; foes with the same name are numbered. A badge marks a turn that will be lost (stagger, freeze, recovery, rest, Focus). Tap a face to scan that fighter, or to target it while choosing. It is a forecast at current Speed, so a Speed change redraws it.
  - **Initiative:** Each living fighter gets one scheduled turn per round, fastest first. Exact Speed ties are decided once per battle. Focus, stun and other skip effects still spend their scheduled turn; explicit boss bonus turns still apply. A Speed change can change the next round, not the current queue.
  - **Plates:** each fighter plate shows class badge, level, element, HP, ST and status icons. Party cards also show live **ATK, DEF, SPD and Focus count** (DEF turns yellow while blocking). Up to 3 fighters a side get full plates; 4–6 become stacked tokens on one row (full plates again on desktop).
  - **Move deck:** Basic/Special/Ultimate/Enhancer cards with an element-coloured tag on the left, the ST cost pill and a big AP number with a starburst icon followed by the move's element (e.g. **195 WATER**) (no multiplier chips; weakness and protection matchups are in the card's tooltip and the scan). A free Sneak Attack turns the whole card black and its tag reads **SNEAK**. A third row holds with **Resolve** and the **Summon**. Tap a card, then a glowing fighter; a "Tap a glowing foe · Cancel" prompt floats over the arena. When it is not your turn, the deck shows who is acting.
  - The Destruction enhancer uses the short name **Destruction** on its battle card; its full move name remains in the tooltip. Move cards show current AP and enhancer power, including round scaling and attack stacks; Wind’s flat damage bonus is shown separately.
  - **Dock:** **Blitz** on the left flank with its cost (all your current ST), **Block** (with who acts next) on the right. The centre button shows whoever is acting, ringed by their stamina, with a class badge; tap it to scan that fighter (class, subclass, trait, moves and effects). Under it, a stat strip shows one of your fighters' live **ATK · DEF · SPD · Focus**: the one acting, or the next one up during enemy turns. Upright phones leave the strip out, because the raised card shows the same numbers, and give the room to the arena. On short screens (720 px or less) the buttons also shrink: moves take two lines, and Resolve and your summon take one.
- **Stat numbers:** every ATK, DEF, SPD and AP change floats over the fighter it hits, next to the damage numbers: **▲ 73 ATK** in the stat's colour for a gain, **▼ 73 ATK** in purple for a loss. A FLOG shows ▼ on the victim and ▲ on the thief; Block, FEAR, Confuse, Stance, Focus gains, intimidation and trait effects show the same way.
- **Summons on the field:** after a fighter's first summon, the creature stays beside them for the rest of the battle (bobbing, facing the foes) and hops forward to fire its later summon attacks, including a Summoner's familiar shots. It uses its own sprite when the atlas has one; otherwise a stand-in monster chosen by name keyword, then by element (`D.SUMMON_LOOKS`). It leaves when its fighter is knocked out. 3D arena only.
- **A Ranger's own summon:** Lunarion calls the **Balgura** (Dark, "Rending Leap") when no other summon is equipped. It follows the usual summon rules (after Resolve, one charge per Focus). A recruit's own summon is the `summon` entry in `RECRUITS` (`js/data.js`).
- **A Ranger's own moves:** Cora's three moves are hers alone, one per weapon: **Druid Sword** (basic, Nature), **Blessed Gold Blade** (special, Bleed) and **Moonweaver** (ultimate, Dark). They are the `moves` entry in `RECRUITS` and scale with level like any other move.
- **Fallback:** without WebGL, the 2D isometric diorama in `js/render.js` is used instead.
- **Gun attacks:** a fighter using a Gun move puts its own weapon away, draws a pistol, aims and fires, then holsters it and takes its weapon back. Fighters holding two weapons draw two pistols and fire them in turn. A fighter already holding Pistol or Twin pistols fires them in its own attack instead. Basics fire one shot per pistol, Specials two and Ultimates three; damage is the engine's as before. Every LPC fighter has an empty-handed aim pose for this, the shoot motion drawn without weapon or shield.
- **Attack effects:** Ranged moves fire arrows and Gun moves fire fast bullet streaks with a muzzle flash. Impacts use selected 15 fps sheets from the supplied AW VFX pack in both battle renderers. Desert scenes include scenery from the supplied Ancient Egypt art.
- **Draconic:** An Ultimate-only element available from signature cards or Dojo stock. Its one hit deals the combined base AP of the equipped Basic and Special regardless of ATK or DEF, bypasses protections, applies both element effects, and shows both moves' visuals.

## Battle effects (pixelfx)

Attacks, shields and status effects use pixel-art effect sprite sheets from [pixelfx](https://github.com/patch-gg/pixelfx) (MIT, by Patch and Hugo Duprez):
- **Gun:** a muzzle flash, bullet tracers (a volley on Ultimates) and a bullet impact.
- **Every element** has its own hit, and some add a projectile or a bigger Ultimate. Light uses the holy smite and Reckless the ground pound.
- **Shields and guarding:** divine shield, force-field barrier, shield block and parry.
- **Other moments:** heal, buff and curse, focus charge-up, Resolve pillar, summon rise, KO soul rise, and crit hits.
- **Enhancers** each have their own effect: RAGE and BZRK use rage, STAM uses haste, CONFUSE uses confused, FEAR and WITHER use cursed, SOULCHAIN uses charmed, CRYSTAL uses petrified, DRAIN uses slowed, and so on.
- **Element after-effects:** Bleed hits leave bleeding, Psychic leaves confused, and Dark and Time leave slowed.
- **Status overlays** loop while the condition lasts:
  - burning, poisoned, frozen, stunned and asleep;
  - petrified while Gravity stops a fighter from blocking;
  - cursed while intimidated or terrified;
  - rage while a boss is enraged;
  - haste after a Blitz.

What plays when is the `FX` table in `js/data.js`. The sheets are built by `tools/build_fx.py` into `assets/fx/` and `js/fx_data.js` (69 effects, about 1.1 MB). Each one is trimmed, cut to 10 fps and stored as an 8-bit PNG, and its impact frame lines up with the moment damage lands. Open **`fxlab.html`** to preview every effect and the element mapping.

Protection auras on fighters come from `js/defense_fx.js`, and the 2D view uses `drawDefense` in `js/render.js`:
- **Barrier**: a wireframe mesh sphere over a see-through bubble. It gets brighter with more charges and flashes when it stops a hit.
- **Shield**: a mesh shield that wraps about 130° around the fighter's front, facing the enemy.
- **Parry**: crescent blades orbiting the fighter, one per charge, up to 3.
- **Siphon**: life motes spiralling into the fighter over a drain sigil. This shows for arms with SIPHON.

They nest when several are active. The barrier is the inner shell. The shield sits just outside it, or hugs the fighter when there's no barrier. Parry blades orbit outside both and flatten into a ring around a bubble. The siphon sigil is the widest ground ring, and with a barrier its motes stop at the bubble and tint it rose. All layers pulse on one clock and ease into place when one appears or breaks.

**Class sprites (LPC).**
- The 10 classes use Liberated Pixel Cup sprites with real weapons: 22 weapon sets in all, and each weapon brings its own attack motion.
  - Fighter: mace & shield overhead swing, or club sweep.
  - Swordsman: katana, longsword or rapier slashes.
  - Mage, Healer and Summoner: staff thrust casts; the Mage can also use a wand.
  - Ranger: bow draw and release, crossbow or slingshot.
  - Tank: longsword & heater shield, or mace & scutum.
  - Assassin: dagger, or boomerang throw.
  - Monstrosity: an orc with a club or mace.
  - Tactician: rapier or crossbow.
- In battle the attack swing plays across the attack motion, casts play the cast clip and KO plays the fall.
- A thrown weapon that comes back (a hurled sword, mace or club, or a boomerang) leaves the fighter's hands: the fighter is drawn empty-handed until they catch it. The empty-handed frames are the sheet's cast clip, which LPC draws without melee weapons (and without the shield).
- The 30 Lv 3 subclasses have LPC versions too (`tools/lpc_subclasses.js` derives the outfit, headgear and colours from the subclass specs). Their `sc_<id>` sprite keys resolve to these, so fighters keep the detailed look after choosing a subclass. The 16 px `sc_*` atlas frames remain as the fallback.
- The 90 Lv 5 specialities have their own looks (`tools/lpc_specialities.js`, built from `MOVE_TREES`), starting from their subclass look.
- **Designed, not generated.** `tools/lpc_designs.js` gives every subclass and speciality a hand-picked weapon (with shield and material), attack motion, battle movement, outfit colour, aura and extras that fit its name. For example:
  - Duelist fights with a rapier.
  - Blood Knight's Scarlet Sword gets a red-tinted blade.
  - Bulwark charges behind a tower shield.
  - Dragon Caller wears dragon wings under a crimson robe.
  - `tools/lpc_weapons.js` turns the shorthand (`'arming:steel+heater'`) into LPC layers.
- **Movement styles.** Each sheet carries a style, and the 3D battle moves the attacker to match:
  - Melee:
    - **lunge:** an arcing dash.
    - **charge:** a fast, low rush.
    - **leap:** a high jump onto the target.
    - **blink:** vanish, reappear at the target, strike and vanish back.
  - Ranged and casters:
    - **hover:** rise into the cast.
    - **channel:** rooted and trembling.
    - **recoil:** kicked back by the shot.
    - **step:** step into the shot.
  - Melee styles play the new walking clip on the approach, and the swing lands at contact.
- **Speciality touches:**
  - **Auras:** each speciality has a crown, rising side flares, a low crescent or none, in its Ultimate element's colours.
  - **Colours:** the cape and sash take the element colour.
  - **Extras:** wings (red dragon, white feathered, black bat), quivers, masks and bandanas where they fit. Blades are tinted where the name calls for it, such as red for Scarlet Sword and Crimson Blade.
  - The Lv 5 picker previews each of the three looks.
  - The save keeps `sc_<id>` plus `speciality`, and the look is derived from them, so existing saves pick it up.
- Existing `cls_<CLASS>` sprites upgrade automatically. The builder's Sprite step lists every weapon set.
- To rebuild: `node tools/build_lpc.js <LPC generator checkout>` (`--plan` checks layers and licences first). Loadouts live in `tools/lpc_classes.js`, `tools/lpc_subclasses.js`, `tools/lpc_specialities.js` and `tools/lpc_designs.js`.
- Only CC0/OGA-BY/CC-BY art is accepted, and credits are generated (see `assets/ATTRIBUTION.md`).
- Custom Twirl and Reverse Grip previews use the equipped weapon art and keep round and heater shields on the off hand.
- `node tools/build_original_looks.js` gives every person on the cards an original look (`js/original_looks_data.js`); it is switched off until the cards are renamed. See `docs/ORIGINAL_SPRITES_PLAN.md`; `node tools/test_original_looks_browser.cjs` checks it.
- `node tools/test_lpc_browser.cjs` tests the battle integration, and `node tools/test_lpc_moves_browser.cjs` tests the movement styles.

**Cutscenes.** Battles play short anime cut-ins rendered by PixelForge (`js/cutscene_data.js` builds the specs, `js/cutscene.js` plays them):
- **Ultimate:** shows the fighter's sprite and the move name in the element's colours, then an impact frame, slash and flash. It plays before the attack lands.
- **Summon:** shows the summon circle, a light pillar and the summon's name.
- **Boss battle:** shows the boss's silhouette, then a reveal with its name and title.
- **Victory:** shows the party.

Tap, click or any key skips a cutscene. Settings → Cutscenes picks *Every Ultimate*, *First per fighter* or *Off*. Battle pace ×2/×4 plays them faster. `node tools/test_cutscenes_browser.cjs` (with the repo served on port 8765) tests the flow end to end.

Every battle effect is a PixelForge sheet: battle events (crit, block, barrier, shield, parry, heal, buff/debuff, focus, resolve, blitz, summon, KO), status loops and after-effects, as well element hits/ultimates/projectiles, every enhancer and every universe trait use **PixelForge** sheets: the specs live in `tools/pfx_specs.js`, and `node tools/build_pfx.js` bakes them into `assets/pfx/` + `js/pfx_data.js` (and checks that every element, enhancer and trait has an effect). Trait effects play when the trait is announced and when the fighter Resolves. A class can give one of its own enhancers its own look with `FX.classEnhancers` in `js/data.js`: the Mage's Mana Surge plays **mana restore** (`pf/mana-restore`, blue rings rising off a circle of light with mana gems) instead of the shared Stamina effect. FX Lab has an Elements, Enhancers and Traits tab for all of them. The old pixelfx sheets in `assets/fx/` are no longer referenced by `FX`.

To make new attack effects or cutscenes, open **`pixelforge/`** (PixelForge, the procedural pixel effect generator shared with Siegelings TCG and Generations). Its sheet JSON has a `pf` block with the same fields as an `AVFX` record, and `node pixelforge/cli.js <preset> --out assets/fx` bakes sheets from the command line. See `pixelforge/README.md`.

## Sound

Sound effects are synthesized in the browser (`js/audio.js`, Web Audio API). Music comes from audio files where there are some.
- **Music:** each screen or biome has a music slot in `AVData.MUSIC` (`js/data.js`): title, character creation, forest, desert, ice, city, grave, rift, cave, crypt, volcanic, battle and more. A slot plays its `.mp3` files from `assets/music/` in turn. A slot with no files falls back to a built-in chiptune loop. On the overworld the song follows the area's biome. The title screen and the pause menus both play Zero Gravity (`assets/music/zero_gravity.mp3`). To add a song, drop the file in `assets/music/` and list it in its slot.
- **Effects:** footsteps change with the ground (grass, tall grass, stone, wood, sand, snow, caves). Battles have sounds for swings, casts, hits, crits, misses, heals, block, focus, blitz, resolve, summons and KOs, and there are UI blips.
- Tap the main Anime VS+ screen to continue your save or choose a new fighter. The other TVs still change channels.
- In portrait, scroll inside Pick a Look or Load Disc. Back returns to the player at its original size.
- **Boombox:** a retro boombox with two disc decks (A and B), each loaded with a song from the game's catalog (`AVData.MUSIC.songs`). Tap a disc to eject it and open the song list (all songs on one screen, no scrolling). Picking a song only loads it into that deck, and the music keeps playing; press that deck's ▶ Play to switch to it (its Play button pulses until you do). Each deck has its own Play button, and ■ Stop silences whatever is playing (a deck or the area's own song) until you press Play or move to a new area. When a song ends, the other deck plays. Its LCD names the song really playing (a deck or the area's own music) with a clock and a scrolling waveform, and the speakers pulse to the kick, bass and treble. Those levels are pre-simulated per song by `python3 tools/build_waveforms.py` (needs ffmpeg + numpy) into `js/music_waves.js`; re-run it after adding a song. On the Create Your Fighter screen, desktop viewports (`>= 900×640`, fine pointer) and sideways touch screens render a full retro arcade room with two upright arcade cabinets (one live town demo, one Out of Order) beside a 3-CRT TV wall (`VS-TRON` + `VHS HI-FI` VCR, `VS-PVM`, and `TRINI-90` playing distinct muted Theatre clips with clickable channel dials) and the boombox recessed directly inside the AV rack's lower stereo bay so it feels like part of the background scenery (brightening on hover/play and pulsing the room's neon to the beat and skin color); touch screens held sideways (phones and tablets) get the same arcade room, and upright phones keep the boombox under the three cards, always fitting one screen with no scrolling.
- **DJ scratch:** drag a disc round with your finger.
  - Clockwise fast-forwards (up to 4×, with vinyl pitch). Anticlockwise rewinds the song as you pull.
  - Holding the disc still stops the record, and letting go spins it back up to speed from where you left it.
  - A swoosh follows your hand's speed and direction ("rwvvvw"), with a zip on every direction change.
  - A plain tap still opens the song list. The sound side is `AVAudio.scratch` (begin / move(rate) / end) in `js/audio.js`.
- **Boombox skins:** tap 🎨 on the boombox to change its look. Fourteen skins (`AVData.MUSIC.skins`): Midnight is the starter; Sunset Arcade and Mint Cassette are sold at 🏪 General Stores (300 gold), Silver Chrome at the 🏯 Outfitter (400 gold), Gold Chrome at the secret 🕴️ Black Market and Arcane Tome at the secret 🧙 Wizard (gems); Pirate Brass hides in treasure chests, Sunken Pearl in sunken chests when fishing, Crystal Geode in mined crystals, Street Graffiti behind a cracked brick wall Rift Prism with a Crown Rift boss, Rainbow Riot on Abyss Tower floor 10, Jungle Camo while hunting and Woodgrain inside a hollow tree. Rainbow, camo, chrome and wood skins have real surface patterns. Owned skins carry over between adventures.
- **Song collection:** the boombox starts with three songs: I Rise Again, Zero Gravity (home screen) and Character Builder (Create Your Fighter). Every other song joins it the first time it plays in the game; locked songs show 🔒 ??? and where to hear them. Collecting songs unlocks the Bronze (6 songs) and Silver (10) Record skins. The Gold Record needs 10 other boombox skins, and the Diamond Record needs every other skin. In the world you need a 📻 **Music Player** (250 gold at any 🏪 General Store), opened from Bag → Tools or ⚙ Options → Music Player.
- Sound cycles between music + sound, sound only, and mute: in the world it is under ⚙ Options, in battle it is the 🔊 button. The choice is remembered.

## Battle system

| Action | Cost | Effect |
|---|---|---|
| Basic | **10 ST** | Light attack |
| Special | **30 ST** | Medium attack |
| Ultimate | **80 ST** | Heavy attack |
| Enhancer | **20 ST** | Buff, debuff, heal or drain (22 types) |
| 🛡️ Block | 20 ST | DEF ×2 until your next turn (Tank ×3) |
| 💢 Blitz | all ST, only at ≤ 50 ST. Unlocks at **Lv 4**, and in battle after your first Focus (Assassins: from the start) | **Speed blitz**: enter Focus at once. No heal, but bonus ATK/DEF from the ST spent, your Speed and tier. It **ends your turn**, but unlike a normal Focus you **don't lose the next one** (you come back at 90 ST). Your universe trait's own Focus effect does not fire (Naruto's trait is immune) |
| 🌀 Focus | automatic when no equipped move is usable | Recover to 90 ST, heal your **fortitude** (10% of max HP, at least 50) and gain ATK/DEF of fortitude × tier ÷ 20 + 5% of each stat (`D.FOCUS_RULES`). Uses up the turn |
| ⚡ Resolve | once, after you've focused. Unlocks at **Lv 4** | Heal 25–34% of max HP + ½ × 60 × tier, +10% ATK plus up to +50% more the more HP you are missing (measured before the heal), −30% DEF (`D.RESOLVE_RULES`), +60 ST (can go past 100), unlocks your summon. Some universe traits trigger on Resolve |

- Every fighter has **100 stamina**.
- **Max HP powers recovery:** Focus, Blitz and Resolve all scale with max HP (fortitude), not current HP, so raising max HP makes every recovery stronger. The Vs Guide's **Focus** tab shows the formulas with worked numbers.
- **Element rules worth knowing:** ⚡ **Shock** (Electric) adds to your AP while you keep using Electric moves; any non-Electric move spends it and drops it to 0. ☠️ **Death** cuts max HP and **reaps** AP for your Death moves from the damage you deal (capped at 60 × level + 100, `D.DEATH_REAP`). 🔥 **Burn** ticks at the start of each of the target's turns, halving each time, and only goes out once the next tick would be 5 or less (`D.BURN_END`).
- **Enhancer targeting:** every enhancer can target enemies or allies. Buff, heal, trade and stance enhancers (`ATK`, `DEF`, `STAM`, `HLT`, `CREATION`, `RAGE`, `BRACE`, `BZRK`, `CRYSTAL`, `GROWTH`, `STANCE`) use `target: 'all'` (self, ally or foe); steal, offensive and paired enhancers (`LIFE`, `DRAIN`, `FLOG`, `WITHER`, `CONFUSE`, `FEAR`, `WAVE`, `BLAST`, `DESTRUCTION`, `SOULCHAIN`, `GAMBLE`) use `target: 'any'` (any foe or other ally). 💗 **Life** always steals HP from its target to heal you (flat AP + 9% of their current HP; past shields on a foe, leaving at least 1 HP on an ally). 🔋 **Drain** steals stamina from a foe or ally; any target left under 10 ST Focuses on their next turn.
- **Damage** is built around **engagement**: base damage = move AP × an engagement multiplier read from your ATK ÷ the target's DEF on a curve in `D.ENGAGEMENT.curve` (×0.5 at half their DEF, ×1.3 when even, ×2.0 at double, ×2.3 max). Every point of ATK or DEF counts. Bands (Outmatched, Disadvantage, Even, Advantage, Overpower) only name parts of the curve; the acting fighter's card shows their engagement against the previewed foe (e.g. ⬆️ ×1.94), so attack buttons have room for full move names; per-move matchups (weakness, protections) are in each card's tooltip and the scan, and hits are tagged ⬆️/⬇️/💪/🧱. Then ±5% variance and a d20 hit roll (miss / low / normal / high / **crit ×2.5**). Speed adjusts both accuracy and evasion.
- **Level gap:** stats and move AP already grow with level. On top of that, every foe is compared with your party's average level at the start of a battle. For each level a foe is above you it gains +8% HP and +4.5% ATK, DEF and move AP, up to 30 levels, so a foe 10 levels up has +80% HP and +45% ATK, DEF and AP. Foes more than 3 levels below you lose 3% HP and 2% ATK, DEF and AP per level beyond that, down to 55%. The battle log warns you when a foe outlevels you. Tuning lives in `D.LEVEL_GAP`.
- **Early-battle scaling:** while your party is levels 1–4 (still unlocking Enhancer, Special, Resolve and Ultimate), non-boss foes at levels 1–4 scale down in HP, ATK, DEF, move AP and opening protections (with extra HP scaling when foes outnumber your party) so the first few fights stay brisk while learning abilities. Bosses and level 5+ battles are untouched. Tuning lives in `D.EARLY_BATTLE`.
- **Playtest rules (off by default):** two battle tiles in Settings, used from the next battle. The numbers are `BATTLE_RULES` in `js/data.js`.
  - **Turns · test → Speed race:** every fighter fills a track to 100 by their SPD and acts when it is full, so a fighter twice as fast gets twice the turns, up to three turns to your one. SPD over 100 adds no more turns. Heavy moves don't push you back. Slow fighters cope by blocking and building DEF. The bar under each face on the turn timeline shows how far along that fighter is.
  - **Ultimate · test → Meter:** Ultimates need a full meter as well as 80 ST. Focus and Blitz add 60, and dealing or taking damage adds a share of the target's max HP. Using an Ultimate empties it.
- **Battle summary:** Summary opens on **Level up** (old → new stats, tap to spend growth points, Undo), with **Battle** (damage, healing and damage taken) and **Loot** beside it. **Skip** jumps past the result pages and stops only for a capture or a move choice. Settings → **After a win → Summary** does that after every win and leaves out the victory film.
- **Enhancer words:** every enhancer shows its name with a small keyword badge (**Heal**, **Attack Steal**) instead of its code, and its power as a number. The full rule is in the tooltip, scan and guide. The badge is `tag` in `ENHANCERS`.
- **Growth points:** every level up gives a fighter one growth point. Spend it on **Power** (ATK), **Guard** (DEF and max HP), **Speed** (SPD, up to 40 points), **Technique** (Basic, Special and Ultimate AP) or **Spirit** (enhancer AP). A point counts as extra levels of growth for its track only: 0.3 levels for Power, Guard and Technique, and 0.6 for Spirit. Putting every point into Power makes ATK grow 1.3× as fast as normal. Tap the comic ▲ arrow on a fighter's portrait (Party or Moves) to open Growth. It bounces pink with a count when points are waiting. Every party and bench fighter starts on **Manual**: after each level-up (battle, trainer, tome or event) the Growth picker opens so you choose where the new point goes, one fighter after another. Press Done to bank leftover points for later. You can switch a fighter to an auto plan instead (Balanced, Offense, Defense, Speed, Support), and that plan then spends their new points without asking. **Respec** refunds every point for 20 gems + 1 per point spent and switches the plan to Manual. Tuning lives in `D.GROWTH`.
- **Learned affinities:** a foe's weaknesses, resistances, immunities, absorbs and repels start hidden. Your team learns each one by hitting the foe with that element (the log says "🧠 Learned: Bulbasaur is weak to PSYCHIC" and the foe flashes NOTED). **Psychic attacks also grant insight:** every Psychic attack that reaches a foe reveals one affinity you don't know yet, whether or not its effect triggers. What you learn is saved per creature (by card, or by name), so it is already known the next time you meet it. The fighter scan shows only learned affinities and "❔ 3 of 8 learned".
- **AI plays what it knows:** auto battle and enemies plan only with the affinities their side has learned. After a repel, absorb or immunity, the AI switches to a move or target that lands, and blocks if nothing can. It goes after known weaknesses with any attack slot. Enemies learn your fighters' affinities the same way during a battle. State: `B.intel`; save: `S.affinityLog`; tuning: `D.AI.weakTarget` / `blockedTarget`.
- **Portal zones scale:** foes in the Pokémon region, Digital World, Wall Maria, Crystalfront and the Anime Journeys, and the universe domain bosses, rise to your party's highest level (one level under it, bosses two over), never below their authored level, up to Lv 100. Tuning lives in `D.ZONE_SCALE`.
- **Win spin:** beat a wild Pokémon, a wild Siegeling or a Digital World Digimon and the victory screen spins a reel: **No capture**, **Joins as fighter** or **Joins as summon**. Zone bosses spin with better odds. A card you already have as a fighter can only land summon (and the other way round); once you own both, there is no spin. Cards without a summon of their own get a "<name> Bud" built from their strongest move, with power from the foe's level (a Siegeling keeps its own name, and a rarer one is stronger). Tuning and wording live in `D.WIN_SPIN`.
- **Affinities:** hitting a weakness does ×1.6 damage and a resistance takes ×0.45. Some bosses absorb an element instead.
- **Move previews:** attack buttons show the current enemy's weakness, resistance, immunity, absorption or reflection, plus interactions with active Barrier, Parry, Shield and Gravity's Block disruption. Inspect or hover over another enemy to preview that target before choosing a move. Conditional Energy critical penetration is labeled as conditional.
- **Protections:** 💠 Barrier nullifies a hit, 🔄 Parry reflects 25%, 🌐 Shield absorbs damage. Some elements go through them.
- **25 elements**, each with its own effect: Fire burn, Ice freeze, Water shields, Psychic barriers, Death execute, Sleep rest, Bleed, Gravity block-break, Reckless recoil, Poison and Rot (no direct damage: each hit stacks poison or rot — 60% / 45% of the hit, capped at 30% / 25% of max HP, in `STACK_ELEMENTS` — that hits the target every time they attack — poison as damage, and both also go off on a Blitz (in full) and on a Block (half the stack, never less than 10); each Focus, but not a Blitz, halves both stacks — rot as a cut to **max HP only** (current HP drops only if it is above the new max, so rot alone can't knock anyone out); both go through Shields and Parry), Draconic, and more.
- **10 classes:** Fighter, Mage, Ranger, Tank, Healer, Assassin, Swordsman, Monstrosity, plus **Summoner** (starts at level 1 with an innate elemental familiar that deals their element's damage type, acts before Resolve, hits 50% harder and gets two charges per Focus; unequipping a pet in Gear returns to the familiar) and **Tactician** (Block into Focus to earn Strategy Points: 1 grants tier-scaled protections; 2 disables enemy Talismans; 3 crafts the affinity-bypassing Tactician Talisman; 4 grants a Critical Strike and breaks enemy protections; 5 disables enemy Summons and makes foes weak to your damage).
- **Affinities from the cards:** card fighters keep their database weaknesses, resistances, immunities, absorbs and **repels** (a repelled attack bounces back at the attacker).
- **Boss tactics:** Enrage, Bloodlust, Stagger, Intimidation, Petrified Fear, Regeneration, Overwhelming Power, elemental absorption, and from the database **Death Blow** (telegraphed every 6th round — Block to survive), **Damage Check** and **Almighty Will**.

### Battle AI

Enemies and auto-battle fighters follow the same rule-based AI (`aiChoose` in `js/engine.js`), modelled on the Discord bot. Each choice carries a `why` rule key, and its thresholds are in `AI` in `js/data.js`.

**Turn order of rules:**
1. Free summons.
2. Block for a boss Death Blow (only the healthiest fighter, who is the one it targets).
3. Resolve when hurt. It's timed so the +60 stamina reaches an Ultimate; Swordsman and Monstrosity resolve at once for their Crit/Double Strikes.
4. Finish a foe with the **cheapest** attack that kills.
5. Burst: Sneak Attacks, Crit/Double Strikes, Checkmate-exposed foes and boss damage checks go into the big moves.

**Ultimate and barriers:**
- Ultimate at 80+ stamina, never into a block (it picks an unblocking foe or waits).
- Against one or two barriers, it pops them first (Basic if that keeps 80 stamina, otherwise Special). Against a stack, it fires anyway, because stamina spent brings the next Focus and its stat gains sooner.

**Tempo:**
- If every foe loses its next turn (focusing, resting, stunned), a fighter with 20–29 stamina Basics instead of using its enhancer. It keeps 10+ stamina and strikes twice.
- It doesn't block a foe who is about to focus.

**Block:**
- When a foe can Special or Ultimate next turn, your DEF is below its ATK, and Block lifts it above, as long as the damage saved beats the hit you'd land instead.
- A barrier already stops the next hit, so it doesn't block on top of one.
- After an ordinary Block, the AI spends its next action on something else. It still guards against a boss's Death Blow. Your party on auto-battle won't attack when its own poison would knock it out; enemies attack anyway and fall to it.
- The AI compares predicted damage with and without Block. It can guard when the damage reduction would prevent an imminent knockout.
- **Tacticians** spend the last of their stamina on Block to earn a Strategy Point when Focus follows. They do not trade away an available finisher.

**Enhancers:**
- **DRAIN** a foe's incoming Ultimate away (this outranks blocking), drain up to 80 stamina for your own Ultimate, or drain a foe with more stamina than you.
- **STAM** up to 80 for an Ultimate.
- **FLOG** a foe with higher ATK; **WITHER** so your ATK beats their DEF.
- **WAVE** at full charge or when it still beats an attack. Wave power halves after each of its owner's non-Focus turns; Focus restores one step, up to the equipped move's scaled AP (gold **MAX** on the battle card). The HUD and log show the spend before automatic Focus, including Wave in a mastered alternate slot. Use Wave at 500, for example, and it drops to 250; Focus at 250 restores 500. **CREATION** keeps its own 10th-round rule; **BLAST** and **DESTRUCTION** once ramped to their cap.
- **HLT/CREATION** on hurt allies, **LIFE** when hurt.
- Stat enhancers (ATK, DEF, RAGE, BRACE, BZRK, CRYSTAL, GROWTH, STANCE, CONFUSE, FEAR) are scored by simulating the stat change. The AI estimates the damage gained and prevented over the next 3 turns, less any HP cost, and uses one only when that beats the hit it replaces.

**Safety and targeting:**
- Your party on auto-battle blocks instead of attacking when its own poison would knock it out, as long as the Block's half tick is survivable. **Enemies attack anyway** and the poison finishes them (`AI.poisonHoldSides`): poison never wears off, so an enemy that held back used to Block and Blitz for ever.
- **Enemies stay aggressive:** they only block when they are low on both HP and stamina (under 40% HP and under 40 ST, `AI.enemyPassiveHp` / `enemyPassiveStamina`); boss mechanics and a Tactician's Strategy Points keep their own blocks. Auto-battle for your party is unchanged.
- Targets: killable foes first, then weaknesses and low HP. It avoids foes that are immune, absorb, repel, have a barrier or are blocking.

**Boss tactics:**
- A boss blocks the last turn of its **Damage Check** if the party is one hit from passing, so the check fails and the boss heals and grows stronger.
- A boss in **Bloodlust** (under 75% HP, its hits heal it), **Enraged**, or with a **Regeneration / Almighty Will** revive still unused goes all-out and skips defensive turns.
- Your fighters count the healing they deny a Bloodlust boss when deciding to block.
- They block its **Death Blow** with the healthiest fighter, and go all-out during its Damage Check.

`node tools/test_ai.js` checks each rule against a hand-built battle state.

In 1v1 mirror duels (same fighter on both sides, sides swapped), this AI beats the previous random-enhancer AI in **52–58%** of duels, depending on level.

## ANIME VS+ database

`js/vs_data.js` is generated from the original game's database exports by `tools/build_vs_data.py` (`python3 tools/build_vs_data.py <folder with PCGPROD_*.json>`). It holds 1,656 cards, 4,658 arms, 917 titles, 338 summons, 38 universes, 27 bosses and 100 Abyss floors. Elements and enhancers outside this game's set are mapped to their closest match (Spirit → Energy, Recoil → Reckless, Haste → Stam, …).

- **Card presets:** character creation starts from any available card. Your fighter takes the card's class, universe, affinities, speed and stat profile, and its signature moves unlock as you level (Basic, Enhancer at Lv 2, Special at Lv 3, Ultimate at Lv 5). Or build a **custom fighter** who starts with Unbound.
- **Arms are the move pool:** every Basic/Special/Ultimate arm in the database is a learnable move. Level-ups draw from arms of your element (favoring your universe). The **Arcana** and **Dojo** sell random named arms from that pool — prices scale with AP and slot, so strong Ultimates cost the most. The enhancer is the 4th move.
- **Universe traits** (`js/traits.js`) are always on in battle. Card fighters inherit their universe. Custom fighters start Unbound and learn their first universe trait by defeating a level 10 boss in a domain accessible from Willowmere at level 6. In **Gear → Universe trait**, they can switch freely between Unbound and any trait they’ve learned. They can learn additional boss-unlocked traits from level 20 for 40 matching Essence each. The Codex lists every trait.
- **Gear:** each fighter wears a **title** (a passive each turn or a rule such as Elemental Buff, Pierce or Sharpshooter), an **arm** (Shield/Barrier/Parry/Siphon/Ultimax/Mana at battle start; Move Arms replace the matching move while equipped; fighter cards show the arm's move in that slot with a pink 🦾 ARM tag and its battle AP, the Training Room labels it "🦾 Basic Arm · name", and in battle the arm charges up in its element and its name callout gets 🦾) and a **summon** (a free action for damage, protection, or an enhancer). Resolve grants one summon charge, and Focus restores it while resolved. Summoners start with two charges and refill both on Focus. Everyone starts with Starter / Stock / Chick.
- **Gear › Arms list:** two big buttons next to the Arms title switch the page between **⚔️ Moves** (Move Arms) and **🛡️ Protections** (Shield, Barrier, Parry and the like), each with a count. Each arm is a compact row on its element's backdrop, with a badge on the name line: a yellow ★ starburst with the move's AP, or a mint 🛡 shield with a protection's Power. Pages size themselves to the screen, so the list never scrolls. The bottom row holds ◀ Loadout on the left, the pager in the middle, and two tools on the right. **⇅ Sort & filter** sorts by found order, type, AP or level, and filters by attack type (Basic, Special, Ultimate, Enhancer, Passive) and element. **🔨＋ Multi-dismantle** lets you tap arms (or Select page) and dismantle them all at once for their Essence. Arms someone is wearing can't be picked.
- **Siegelings universe** (`js/siegelings.js`, data from Siegelings TCG via `python3 tools/build_siegelings.py <SiegelingTCG checkout>`): 21 Sieglings with animated sprites (17 plus the Legendaries Pylord, Gymstone, Glaciemperor and Aerovane) are premade fighters, 68 more stand as still figures, and the people of Ele use the owner's own sprites (`python3 tools/build_siegeling_people.py <checkout>`, keys `sgp_*`), each with 3 moves in translated elements (Shadow→Dark, Undead→Death, Metal→Sword). Their trait, **Notch Link · Reaction Chain**, gives +8% damage / −5% damage taken per living ally (max 3 Links), +25% for a Reaction (switching element from your side's last Siegeling hit) and a Shield every 3rd Reaction; Resolve turns Links into AP. Tuning is `AVData.SIEGELING`. Each stands at the size the Siegelings game gives it: a Common is 0.72 of Squire Bob's height, rarity and evolution raise that to about Bob's height or a little over, a Legendary stands 2.3 times Bob's height (larger than in the Siegelings game, the owner's choice), and an evolution is always taller than the form it came from (Dracoil over Draco). The rule is `AVSiegelings.heightVsSquire`, its numbers `AVData.SIEGELING.size`; `python3 tools/build_siegelings.py <checkout> --sizes` refreshes the card side without touching the art. `node tools/test_siegelings.js` checks it, and `node tools/test_siegeling_size_browser.cjs` checks what is drawn. The Vs Guide › Trait tab has a Siegelings section built from the same data.
- **Enemies:** about half of the open-world encounters are database cards from the region's universes, wearing their own traits. They can drop gear from their universe.
- **Guild Hall:** joining costs **1000 gold**, once, and opens every town's hall. Members can manage the party there, climb the Abyss Tower, open the Crown Rifts and use the **gem trade** (40 gold for 1 gem, in bundles of 5, 10, 25 or 50). A save that already climbed the Abyss or cleared a Crown Rift keeps its membership.
- **Abyss Tower** (any Guild Hall, members only): 100 floors of database fighters wearing that floor's gear. Each new floor rewards its title, arm and summon.
- **Card availability:** premades and recruits use the database's availability flag, with `D.CARD_UNLOCKS` overriding it. Fighters the flag hides (the original game's Dungeon, Scenario, Destiny, Raid and Tales characters, 297 in all) start out of the premade picker with a "to find" count under each universe. Meet one as a foe in the world (region encounters, universe towers, the Abyss) and it joins the profile's **found** list (`animevs_profile_v1`), so it is selectable in every adventure and can be hired with a Mercenary Contract. A hidden fighter whose tier fits none of its universe's regions roams that universe's last region (`D.cardRoamsRegion`), so every one can be met. Bosses and skins never unlock. `node tools/test_card_discovery.js` checks the rules. Every Pokémon card is playable (Charmander, Squirtle, Bulbasaur, Pikachu, their evolutions and the raid legendaries); trainers and teams keep the database flag. The three **Crown Rift** universes (Slayers, Madness, Awakening — `D.HIDDEN_UNIVERSES`) are out of normal play and the guides; their fighters still appear on a few Abyss floors as an Easter egg.
- **Crown Rifts** (Guild Hall, members only, after Abyss floor 10): the 24 universe bosses with their card, tactics, title, arm and summon. Winning grants their gear plus their universe's legendary gear.

## Open world

### Universe Rift

The Universe Rift opens when **your red cord opens the Old Arch**, at any level: beat Bandit King Gorran and walk Boggrin there. A 19-second cinematic plays: Willowmere's people gather at the arch at the south end of the main street, the ground shakes, and a rift in space tears open and settles into it. It leads to the Bastion, and the Universe Rift stands a few steps from where you arrive. Before that there is only the arch, and nothing about it on the map or in the quest list. Every way between worlds looks like that: a ragged, shimmering tear with stars behind it. Then you are back where you stood. **Skip** or Escape ends it. It plays once, and with Cutscenes off the portal is simply there. The Universe Rift lets you select a universe and see its available actions. Coming home brings you out of the arch in Willowmere. **Teleport** opens that universe’s exploration map where available. **Tales** and **Boss Fight** unlock at level 6. A universe's **Dungeon** opens once you clear its Tale, or at level 50. Floors scale with your party's highest fighter when the run starts: Tale floors run from 3 levels under it to 4 over (up to Lv 100); Dungeon floors start 2 levels over and climb 1.5 levels a floor with extra HP (up to Lv 500). The rift shows each mode's foe levels before you enter. The boss domain leads to the fight that awards that universe’s trait. Each universe fights its Tales, Dungeons and boss in a themed arena (for example storm for Jujutsu Kaisen, crypt for Souls), set in `BIOMES` in `js/universe_progression.js`. The rift also shows your Essence and lets you resume or end a saved tower run.

When you enter a Tale or Dungeon you pick a format once, and the whole run sticks with it (it's saved with the run, so Resume keeps it); the Boss Fight asks right before the fight: **🗡️ 1v1 Duel** sends one fighter you choose against the foe at duel strength (Tales and Dungeons: 40% HP, 75% ATK, 85% DEF; bosses: 30% HP, 60% ATK, 80% DEF), and only the duelist gets full XP (the rest of the team gets the bench half share). **👥 3v1 Empowered** sends your whole active team against an empowered foe (140% HP, 112% ATK, 110% DEF). Rewards are the same either way. The numbers live in `BATTLE_FORMATS` in `js/data.js`.

### How the journey regions look

Each journey region has its own ground, architecture and street furniture:

| Region | Ground | Buildings | Props |
|---|---|---|---|
| Shinobi Lands | Konoha's tufted grass and packed-earth streets; Amegakure's wet slabs and puddles; Sunagakure's sandstone | Konoha: plaster walls, shoji windows, upturned eaves, red lanterns, the Hokage Hall's emblem. Amegakure: concrete towers with pipes, tanks and neon. Suna: adobe with domes and awnings | noodle stall, training posts, stone lanterns, banners; water drums and signal lamps; clay pots, market awnings, cacti |
| Wall Maria & Marley | meadow, cobbled lanes, mossy frontier flagstones; Marley's grey setts and harbour rails | brick houses with chimneys and flower boxes; Marley's flat-roofed brick and concrete works with smokestacks | market stalls, wells, hay carts; crates and gas lamps |
| Digital World | lit panel grids in four colourways (Boot Village, Packet Woods, Stackworks, Core Spire); a data sea and a hard-light bridge | glass hubs with glowing grids and antennas; the Data Press with a stack | holo terminals, relay pylons, hovering data cubes |
| Crystalfront | deep jungle grass with crystal shards; crystal-veined plazas | log lodges and pale stone halls, each with a glowing crystal on the ridge | crystal clusters, field tents |
| Verdant Reach | meadow grass with flowers; pale stone town squares | white plaster cottages with red, blue or green roofs; red-roofed clinics; the gym's eaves and emblem | flower beds, berry bushes, route signs |

Circuit lines, data streams and crystal shards glow, and glow brighter at night (2D and 3D). The ground sheets are built by `python3 tools/build_region_tiles.py` (add `--preview` for a labelled sheet in `shots/region-tiles-preview.png`).

### Crystalfront

Choose **Teleport to Crystalfront** at the Universe Rift. You arrive at the Azure Nexus in the southwest, opposite the Enemy Nexus in the northeast. The Region map shows six jungle settlements, their caves and three crossings over a river that runs northwest to southeast.

Defeat any three cave guardians to recover three seals and open the Enemy Nexus to the Siege Regent battle. Campkeepers restore your active party for free, and you can rematch guardians for XP and gold. You return to the Azure Nexus after defeat and keep the seals you’ve recovered. Use its portal to return to Willowmere.

### Hueco Mundo

Choose **Teleport to Hueco Mundo** at the Universe Rift. Start at Desert Refuge in the White Sands. Take the north trail into the Forest of Menos and defeat its guardian to unlock Las Noches across the dunes. Inside the palace, defeat the Arrancar Sentry before challenging Aizen. Victories persist on the current save.

The recovery attendant and the rift home are both at Desert Refuge.

### My Hero Academia

Choose **Teleport to U.A. High Campus** at the Universe Rift. Talk to the Homeroom Mentor, spar with Bakugo on the training ground whenever you like, then ride the train downtown from the east end of the campus road. In the City Streets, defeat Dabi in the warehouse block to open the Nomu Factory gate. Inside the factory, beat the Nomu in the Specimen Hall before challenging All For One in the Control Room. Each train and gate also takes you back.

The recovery attendant and the rift home are on the campus. USJ Nomu and All For One have no card art yet, so the map and the battle use stand-in sprites for them (a fight's `sprite` field). Victories persist on the current save.
### One Piece

Choose **Teleport to Loguetown** at the Universe Rift. Every crossing in this world is by boat. Talk to the Marine Recruit, then defeat Buggy in the plaza if you like. Board the Going Merry at the end of the east pier. On deck, beat Don Krieg, then Arlong at the bow, and take the helm to set sail for Wano Country. The Merry moors at Ebisu Landing. Defeat Kurozumi Orochi, then Queen on the path to the south-east dock, and take the ferry to Onigashima. Inside the fortress, beat Jack and King before challenging Kaido. Each dock or helm also sails you back.

The recovery attendant and the rift home are at Loguetown. The Going Merry and Wano Country each have a recovery attendant too, and every map has a way back. Victories persist on the current save. The sea and Wano ground tiles are built by `python3 tools/build_campaign_rows.py`, which recolours existing rows of `assets/campaign-tiles.png`.

### Jujutsu Kaisen

Choose **Teleport to Tokyo Jujutsu High** at the Universe Rift. A curse carrying a cursed finger is loose in the school courtyard: defeat the Finger Bearer to open the train to Shibuya at the east platform. You can spar with Maki on the training field as often as you like.

Shibuya at Night uses the same streets as the Demon Slayer campaign, after dark and under a veil. Defeat Jogo before taking on Mahito at the west end of the crossing; beating him opens the Malevolent Shrine. In the shrine, defeat Uraume on the bone island before climbing the steps to challenge Ryomen Sukuna. The recovery attendant and the rift home are at Jujutsu High, and Shibuya has a second recovery attendant by the clinic. Jujutsu Kaisen fighters have no sprites of their own yet, so they appear with class or monster sprites.

### Fate

Choose **Teleport to Fuyuki City** at the Universe Rift. Shirou Emiya waits by the rift, and Rin’s magecraft lesson beside Tohsaka Manor can be repeated as often as you like. Kirei Kotomine is an optional fight outside the church. Defeat Lancer (Cu Chulainn) at the east end of town to open the steps to Ryuudou Temple.

At the temple, defeat Assassin (Sasaki Kojirou) on the path before facing Caster (Medea) at the golden gate. Beating her opens the Vaults of Babylon. Rider (Iskandar) is optional there, and Berserker (Lancelot) guards the throne. Gilgamesh, King of Heroes, is the final boss. He fights with his portal-boss tactics and extra health. The recovery attendants are in Fuyuki City and at the temple, the rift home is in Fuyuki City, and each map has a way back. Fate fighters have no card art yet, so they appear with class or monster sprites.

### Demon Slayer, Seven Deadly Sins and Dragon Ball Z

Open the Universe Rift and choose the campaign.

- **Demon Slayer.** Follow the Shibuya Station platform onto the Mugen Train. Defeat Enmu in the engine car, then take the shifting stairs through Infinity Castle to face Akaza.
- **Seven Deadly Sins.** Cross the bridge out of Liones to Britannia’s battlefields. Defeat the Demon Vanguard to open the gate to Hell, then challenge the Demon Gate Sentinel.
- **Dragon Ball Z.** Visit Paozu House on Earth, use the Snake Way transfer to train with Goku on King Kai’s Planet, or fly from Capsule Landing to Namek. Defeat Captain Ginyu before challenging Frieza.

Each campaign has return connections and a Willowmere Rift at its starting map. Encounter victories persist on the current save. Training with Goku is repeatable.

### Black Clover

Choose **Teleport to Clover Royal Capital** at the Universe Rift. Talk to the Black Bull Captain in Castle Square, or take the repeatable Magic Knights Exam against Yuno beside Clover Castle. Follow the east road over the river to the Forsaken Realm. At the edge of Hage Village, a Forsaken Bandit waits on the ruined road and Fana guards the palace gate. Beat Fana to open the Shadow Palace, then defeat the possessed Langris in the great hall before challenging Zagred on his throne. Zagred absorbs physical and reckless hits and heals from them, so sword and fist fighters need other moves. Finral runs the Black Bull Armory inside the palace: he sells Move Arms at half price in elements Zagred can't absorb, block or repel (wear one in Gear → Arms; after enough uses it is learned for good), and Langris always drops his Ultimate as a Move Arm.

The recovery attendants are in the capital and in Hage Village. The rift home is in the capital, and each map has a way back. Victories persist on the current save. This campaign reuses the existing campaign tiles and scenery, so it needs no new art.

### One Punch Man

Choose **Teleport to Hero Association HQ** at the Universe Rift. The rift home and the recovery attendant are on HQ’s front plaza. Take the east road through the city gate into ruined A-City, where a Dark Matter Raider patrols the main road and a second recovery attendant waits by the west shelter. Defeat Melzargard at the landing beam on the north side to ride up to the alien mothership. Aboard, defeat Geryuganshoop in the engine hall before challenging Lord Boros on the command bridge. One Punch Man fighters have no sprites yet, so they appear with their class sprite.

### Fairy Tail

Choose **Teleport to Magnolia** at the Universe Rift. Start in Magnolia Square, below the Fairy Tail guild hall, where a repeatable guild hall brawl waits in the yard. Cross the east bridge into Magnolia Woods and defeat Zancrow at the dark guild camp to open the border into Alvarez. Inside the palace, defeat Invel Yura before challenging Dark Zeref on the Alvarez Throne. Dark Zeref fights as his own card, with its stats, his Death Orb moves, the Ankhseram Black Magic enhancer and his affinities. The recovery attendant and the rift home are in Magnolia. Fairy Tail fighters have no card art yet, so the foes use stand-in sprites (Dark Zeref keeps his card's stats behind the knight sprite).

### Solo Leveling

Choose **Teleport to Hunter Association** at the Universe Rift. The rift home and the recovery attendant are on the association's front plaza, and you can take the repeatable Hunter Rank Check against Yoo Jinho in the west yard. Hwang Dongsuk holds the gate on the east plaza: beat him to enter the Double Dungeon. Inside, get past Cerberus in the statue hall, then defeat Kang Tae Shik at the inner door to open Cartenon Temple. In the temple, defeat the Architect before challenging the Statue of God at the far end of the hall.

The Statue of God shrugs off physical, fire, ice, ranged and wind hits, so bring other elements. The Association Quartermaster by the dungeon entrance and the Architect's guaranteed Ultimate Move Arm help parties that lack them; both work once the Move Arms shop update (PR #98) is in the game. Solo Leveling fighters have no sprites yet, so the foes use stand-in sprites.

### Fullmetal Alchemist

Choose **Teleport to Central City** at the Universe Rift. Start on the avenue below Central Command, where Major Armstrong offers a repeatable sparring match in the training yard. Defeat Barry the Chopper on the west street and Lust by the station to open the train east. In the Xerxes Ruins, Zampano and Scar roam the desert, and Kimblee holds the old transmutation circle among the ruins. Beat Kimblee to step through to the Gate of Truth, then defeat Father before facing Truth at the Gate. The recovery attendants are in Central City and at the desert rail camp, and the rift home is in Central City. Fullmetal Alchemist fighters have no sprites yet, so the foes use stand-in sprites.

### Souls · Scenarios and Raids

At **The Bastion → Universe Rift**, select **Souls → Teleport to Cemetery of Ash**. Start with Gundyr and carry the route through Firelink, Lothric, Irithyll, Anor Londo and Gwyn at the Kiln, then Ariandel and The Ringed City, and return to the Kiln for the Soul of Cinder. The 50 fights preserve the imported bot's Dark Souls III **Tales** order, adapted into explorable scenarios. The original Souls Tale, Dungeon and Lord Gwyn portal fight are unchanged.

**Field encounters:** 14 optional side paths can trigger Hollow ambushes or Red Phantom invasions. You can decline the challenge or walk around the trigger; a victory permanently clears that encounter on the save without changing scenario gates.

**Elden Ring:** Defeat the **Soul of Cinder**, then take Firelink’s **Lands Between → First Step** portal. Walk the regional map from Limgrave to Stormveil, the lake road toward Raya Lucaria, or east into Caelid. Two Great Runes from Godrick, Rennala, Radahn or Rykard unlock Leyndell. The northern route opens after Morgott, Farum Azula after the Fire Giant, and the Erdtree after Maliketh. From Mohgwyn Palace, defeating both Mohg and Radahn opens a second explorable map, the **Realm of Shadow**, with Shadow Keep and Enir-Ilim. Raid entrances return you to the same district; open **Atlas** from a raid to see its parent map. The last boss at each raid can be fought again.

**Bloodborne:** From Firelink, enter **Bloodborne → Hunter’s Dream**. This is a side hunt, not part of the Dark Souls scenario chain. Challenge the Cleric Beast on the optional bridge route, or defeat Gascoigne to start the main hunt through Cathedral Ward, Byrgenwerth, the Nightmare and the Moon Presence finale.

Bonfires, graces and the Hunter’s Dream lamp restore the party. Defeat sends you to the current map’s starting checkpoint without undoing earlier wins. Each map has a Souls Arms shop and a title/summon commission.

The Discord bot loaded its actual Scenario/Raid lists from its database. The web game's imported Tales list supplies the verified fight order; this campaign's map groupings and raid branches are an original adaptation, not an exact export of those database lists.

### Mission Boards · scenario quests and raids

From **Lv 6**, open a universe in the **Universe Rift** and choose its board, or talk to the board's keeper inside that universe's regional service room. Each board turns the Discord bot's exported Scenario and Raid list into short quests for that universe: 775 missions and 24 raids across 24 portal universes. Every board is themed to its story, with its own name, keeper, colours and words for its chapters, missions and raids: the **Jujutsu High Assignment Board** grades curse exorcisms, the **Wanted Poster Board** hangs bounties in One Piece ports, and the Death Note **Task Force Case Files** sort leads on Kira (themes are `MISSIONS.themes` in `js/data.js`).

Missions come in chapters of five. Clear every mission in a chapter to open the next. A mission is one to three rounds, using the scenario's own enemy line-up, and its last round brings the leader with its listed tactics. Rounds you win count even if you lose a later round, so **Pause mission** and **Resume** later. Raids sit at the end of a chapter: clear the chapter's other missions, beat the escorts, then face the raid boss alone with a level, attack and defense boost.

A first clear pays gold, universe Essence and, where the scenario lists one, a Move Arm, title or summon from its drops; replays pay a quarter. Foes that shrug off physical hits are marked 🛡️ on the board, so bring Move Arms or elemental moves (owner's rule). Enemy levels follow the game's own scale (Lv 6 rising to about Lv 40, raids +4) instead of the bot's 0–9999 numbers.

#### Souls scenarios are scenes you play through

In **Souls** every scenario is a place you step into, not a board entry or a quest someone hands you. Arrive and someone from that story greets you with a line from the lore; every foe of the scenario is already standing on the map. Beat them in any order. The scenario's final foe (Iudex Gundyr, Father Gascoigne, Godrick and so on) waits until every other foe there is down, and the road to the next scene opens only once the map is clear. Clearing a scene finishes its scenario: first clears pay gold and Souls Essence, and the **Bonfire Pilgrimage** board is the quest log, with a 📍 on the scene to head for next.

- **Age of Fire · Lothric** (Dark Souls III, 17 scenes): Cemetery of Ash → Firelink Shrine → High Wall → Undead Settlement → Farron Keep → Cathedral of the Deep → … → Archdragon Peak → Dawn of Sunlight (Gwyn, at the Kiln) → Ariandel → Ringed City → back to the Kiln of the First Flame for the Soul of Cinder, the last fight of the age.
- **Night of the Hunt · Yharnam** (Bloodborne, 7 scenes): Central Yharnam through Mensis and the Hunter's Nightmare, ending in the Hunter's Dream with Gehrman and the Moon Presence; open from Firelink from the start.
- **The Shattering · Lands Between** (Elden Ring, 15 scenes): each Remembrance is a scene behind its spot on the atlas, and places you visit twice follow the game (Placidusax before Maliketh at Farum Azula, and Maliketh opens the Erdtree); the Great Rune gates still apply (any two runes open Leyndell) and every raid boss can be replayed.
- **Realm of Shadow** (Shadow of the Erdtree, 6 scenes): Shadow Keep's four scenes through Messmer open the road to Enir-Ilim.

Old saves carry over: a place whose old final fight was won counts all its scenes as cleared.

Scenes, voices and arrival lines live in `js/scenario_quests.js` and `js/souls_journey.js`; any other universe can be given scenes the same way.

`tools/build_scenario_missions.py` regenerates `js/scenario_data.js` from `data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json`. Kanto, Johto, Hoenn and Sinnoh Region scenarios share the Pokémon board; Crown Rift scenarios and Houses/Halls are not used yet.

### Regional Arms shops and commissions

Look for the shop marker (⌂) in portal exploration areas. Walk into the marked storefront or use the field supply door. A field door is passable, so you can stand on it or beside it: an **Enter** button appears (tap it, press A or Space, or tap the door). Every shop stocks Move Arms from its own universe, with protection Arms where available. Buy with gold, then equip the Arms from **Gear → Arms**.

Talk to the **Regional Steward** inside. Each commission asks for a local victory, an existing regional milestone, or a survey of a marked supply cache. Return to the steward to claim the listed **title and summon** once. Existing wins count toward non-repeatable objectives; repeatable sparring bouts can be fought again. Already-owned rewards are not duplicated. Commissions do not block the route or change the normal rewards for those battles.

### Persona

Choose **Teleport to Iwatodai** at the Universe Rift. Start on Iwatodai’s main street between Gekkoukan High, the dorm, Paulownia Mall and the station, where Akihiko waits for a repeatable training bout near the dorm. The recovery attendant and the rift home are on the street. Defeat the Magician Shadow to open Tartarus at the school gate. Inside, the floor blocks are joined by shifting stairs: defeat Cowardly Maya in the Thebel Block, then Strega in the Arqa Block to open the climb to the summit. The Reaper haunts a side corridor as an optional fight. At the Tartarus Summit, defeat Thanatos before challenging Nyx under the full moon. Persona fighters have no card art yet, so the foes use stand-in sprites.

### Soul Eater

Choose **Teleport to Death City** at the Universe Rift. Start in the west square below the Death Weapon Meister Academy, where the rift home and the recovery attendant wait and you can spar with Black Star on the cross street as often as you like. Defeat the Ripper, a Kishin egg in the market alley, to open the east gate to the witch-hunt road. On the road, beat Eruka Frog and Free, then Mosquito by the coven camp, to open the way down into the Kishin’s Chamber. In the chamber, defeat Medusa Gorgon in the Hall of Madness before challenging Asura at the Kishin’s seal. The witch-hunt road has its own recovery attendant. Each of the three maps also has a regional Arms shop and a steward commission (hunt the Ripper, recapture Free, seal away Asura). Soul Eater fighters have no card art yet, so they use stand-in class and monster sprites.


### God of War

Choose **Teleport to The Aegean Shore** at the Universe Rift. Start on the harbor square below the Temple of Athena, where the rift home, the recovery attendant and Athena wait, and spar with Kratos on the harbor road as often as you like. Break Medusa’s gaze on the Gorgon’s Rocks to open the mountain gate. The Mountain Path climbs in switchbacks from a trailhead camp with its own recovery attendant; beat Hades on the last bend to open the stair to Mount Olympus. Ares at his altar and Cronos in the Titan’s Hollow are optional side fights, and both shrug off plain physical blows, so bring magic or fire for them. On Olympus, defeat Poseidon in the Court of the Gods before challenging Zeus at the Pantheon. Each of the three maps also has a regional Arms shop and a steward commission (break Medusa’s gaze, drive Hades below, topple Zeus). Every God of War foe, Athena and Hephaestus have their own sprites (see Named character sprites).
### Digital World

Choose **Teleport to Digital World** at the Universe Rift. Talk to the Partner Guide in Boot Village and choose Agumon or Gabumon in the conversation. The Boot Clinic restores the party. Follow Packet Woods to Cache Cavern, then cross the Signal Causeway to Stackworks.

Defeat Keramon and Infermon to restore the two network relays and open the Core Airlock. Challenge Diaboromon at the Core Spire. Partner choice and victories persist on the current save. The rift in Boot Village returns to Willowmere.

### Wall Maria & Marley

Choose **Teleport to Wall Maria & Marley** at the Universe Rift. From Garrison Square, take the east road through the breach in Wall Maria. Three Titans wait along the frontier routes. Approach one to challenge it, or go around it and continue toward Paradis Landing. Victories clear those encounter sites on the current save.

Use **Sail to Marley** at the pier to cross the strait. The Marley ferry sails back to Paradis, and rifts at Garrison Square and Marley’s rail depot return to Willowmere. The medics in both cities restore the party for free. A loss to a Titan returns you to the Garrison Infirmary.

### Shinobi Lands

Choose **Teleport to Shinobi Lands** at the Universe Rift. You arrive inside Konoha's south gate. Visit the Hokage Hall or stop at Ichiraku Ramen to restore the party. From the gate, follow the road west across the river to Cedar Crossing. Take Canal Road north to Amegakure and its sluice, or follow Windcut Pass west to Sunagakure and the Kazekage Hall. Cedar Ridge is the longer route between Konoha and Amegakure.

Open the **Region** map to see both routes and village landmarks. The rift near Konoha's gate returns you to Willowmere.

### Verdant Reach

Interact with the Universe Rift and choose **Teleport to Verdant Reach**. Start in Alderport, take Bramblebank Trail through Glimmerwood Forest, and cross the river to Copperleaf City. The Region map shows the two side caves, the gym, and outdoor wild Pokémon.

Win a wild battle and tap **Spin!** on the victory screen. The Pokémon may get away, join as a fighter (active party if there’s room, otherwise reserves) or join as a summon you can equip in Gear. Both cities have free clinics. Challenge Scout Rowan and Hiker Lin along the route, then face Gym Leader Sable for the **Brassleaf Badge**. The Willowmere return portal is in southern Alderport.

The original **275×330 tile** adventure grid remains at the center of a **495×550 tile** world. Four regions extend north, east, south, and west, and additional highland, coast, grove, marsh, and ruins areas fill the corners. All outer regions are divided into 55×55 tile areas with smaller biome pockets. Wildwood March has farms and groves; Azure Littoral has coastal settlements, marshes, and Azure Port; Cinder Crown has highlands, volcanic ground, ruins, and a volcano cave; Gravewind Reach has cryptlands, ruins, and a sunken crypt. Older empty sea cells in the center now grow into connected shorelines, bringing the central and outer water coverage closer together. Winding trails and bridges join every outer area to the original map. Players may travel anywhere from the start; wild creature levels rise by biome.

**The land.** `js/world_geography.js` shapes the finished world: a coast with capes, bays and islets, ridges between regions, rivers that run from high ground to the sea, and roads that wind and end at a real place. Ground changes gradually, for example grass to heath to snow. Saved objects, quests, encounter levels and town distances stay as they were. A save that would load inside new rock or water moves to the nearest open ground on the same island.

**Landmarks.** Each region has one tall landmark beside its road: Heron Arch, Sundial Spire, Old Whitetooth, Signal Mast, Hollow Crown and the Hung Stones. In 3D, far ones show on the horizon, and the camera steps back when you stand before one.

New games can begin in Willowmere or in the Meadow, Coast, Highlands, Volcanic Crown, or Cryptlands. Houses, shops, and ruined archives have enterable interiors. Shop furniture and rugs use Modern Interiors Free tiles; combat effects use Pixel Burst and Super Pixel Effects. See `assets/ATTRIBUTION.md` for asset licenses before distributing a build.

The overworld layout comes from the Discord version's **adventure mode**: the maps in `cogs/classes/maps/unbound.py` and `souls_maps.py`, with the tile rules from `cogs/classes/rpg_class.py`. They're converted to `js/adventure_maps.js`. The 11×11 emoji grid was a limit of Discord, so here each map is a **layout blueprint** for a full 55×55-tile 2.5D area (`realize()` in `js/world.js`):

- Terrain is sampled through a noise warp, so forests, rivers, lakes, mountain ridges and graveyards get organic edges while keeping the original shapes.
- Structures stay crisp and keep their doors:
  - 🏠 houses become real buildings with yards and enterable interiors.
  - 🏪🏯🏥 merchants become shops (General Store, Outfitter, Clinic) with keepers inside.
  - 🏢🌆🌃 city blocks become towers along sidewalks; some have doors.
  - 🏚️ ruins, 🏛️ temple walls and 🚪 cave mouths in cliff faces.
- Dirt footpaths are routed between each area's town, story battles, shops, cave mouths and exits.
- Biome crossings are three tiles wide with destination signs and are open from the start. Later biomes have stronger wild creatures; story battles within each region still follow their own stage order.
- Meadow creatures begin at level 1, groves at 4, coast at 7, marshes at 10, highlands at 12, volcanic ground at 16, ruins at 18, and cryptlands at 23. Existing story biomes retain their region level ranges.
- Three marked trails lead to Copperleaf Highlands, Aurora Flats and Cinderfen Marsh. The ferry in Oasis City goes to Tideglass Isle in the southwest.
- Click the minimap to enlarge it. Drag to move the map, use the mouse wheel, + and − to zoom, the arrow keys to look around and Escape to close it. Yellow marks the next story fight, pink marks the region boss, brass compass pins mark investigations, and green flags mark quest contacts.
- Maps fill in as you explore. The open world and every portal world start as blank paper, and the places you walk past are drawn in and saved. The key shows how much you have explored. Your goal, the main story and the six towns are always marked; towns, rooms and small caves are always shown whole.
- The map is an inked paper sheet with three scales, and always opens on **Local**, close in on you. **World** shows all the land with its regions, waters and six towns. **Region** shows 165×165 tiles with area, village and landmark names. Every town in view has its name; a small pin in the way moves a little aside. **Local** shows nearby terrain, doors, buildings and exits, and names the towns, villages, caves, ruins, shops, inns and exits. The key lists only what the open scale shows. A strip shows your next goal. A gold crown marks the player at every scale. The small map stays on Local; open it to switch scales. Local maps also work inside towns, caves, and interiors.
- Talk to a town Gatekeeper or village quest giver marked `!` to take a scouting quest. Walk onto each compass pin and a scene starts. Return to the quest giver marked `?` to collect your reward. The Quests tab keeps your discoveries under Field notes.
- **Something happens at every quest marker,** in Willowmere, in the towns and in all 27 universe quests. People and creatures walk up, the camera moves in, and you answer, act or fight. Some scenes ask you to **tap in time**; being late never blocks the quest. Clever answers and quick taps give a small gift, or start the fight with 25% less enemy HP. Lose or cancel a fight and the marker stays open; next time you go straight to the choice. **Skip** jumps to the next choice. Scenes are data in `js/site_scenes.js`, played by `js/scene_player.js`; `node tools/test_site_scenes.js --table` lists how winnable each fight is.
- **Class deeds.** In 55 of those scenes some classes get a golden reply nobody else has: an Assassin sees which of three couriers is the real one, a Healer mends a hound’s paw instead of fighting it. Anybody in your party can do it, not only the hero. Each deed pays a gift once, and the first and fourth deed of a class earn a title that can’t be bought or found. Without the class you see who could have helped. The Quests tab counts them.
- Quest givers explain their requests in conversation. Advance the dialogue, then choose a reply to help, ask about another quest, or report back. Click or tap a reply, or use the arrow keys and Enter. Talking to a quest giver again lets you ask what is left to do.
- **The five villages** (Copperwell, Pinewatch, Switchback, Lantern End, Skyrest) stand by the road as themselves, with a name over the gate, and are drawn on the region map. Walk up and press **Enter**. Each has its own look: a copper well in the desert, a watch fire in the snow, a road that doubles back, a lane of lamps at dusk, and brass chimes on a ridge. Each has a supply shop, two homes, a quest giver and a save point, and the giver and both residents hold conversations.
- **Cave entrances** look like the cave behind them: timbered mines, a stone tunnel, root dens, sea grottoes, ice arches, basalt with lava, a sandstone vault, a crypt and a barrow. The name hangs over the way in, and stepping up to it offers **Enter** with the cave’s level, or says it is locked. The region and local maps draw them the same way.
- **Shops, homes and ruins on the road** are built like the towns’ own: name boards, awnings and doors in the style of the land. Ruins are roofless houses, fallen halls and an archive you can enter. Step up to a door for **Enter**. The maps draw each building as it stands, in towns and villages too.
- Pulse Club is on the lower lane in Neon Harbor, in the Stormspire City region. Enter through its lightning-bolt sign to see dancers and colored floor panels and lights reacting to the city soundtrack. The club uses steady lights and idle dancers when your device requests reduced motion.
- Speak to Willowmere residents marked `!` or investigate the unmarked parcel on the lower avenue. Completing jobs opens follow-ups with new contacts. Investigate clues, search caches, or visit hidden shops by interacting with their markers. Quest fights trigger when you reach them. Discovered shops stay marked and can be revisited. Rewards include gold, arms, titles, a summon and Scout Tessa as a recruit.
- Ask Guard Holt in Willowmere about **Roads Beyond Willowmere**. Report what you find to unlock separate investigations with Water Steward Rill in Copperwell and Sledrunner Kest in Pinewatch. Completing both routes opens a follow-up with Dispatcher Vela in Neon Harbor. The quest log and map flags show where to go next.
- **Encounter rate** (`ENCOUNTERS` in `js/data.js`). After 27 safe steps, the overworld rolls 2.8125% in tall grass, 1.40625% on ground and 0.50625% on roads. Caves roll 2% per ground step after 24 safe steps.
- The overworld party aura pulses white, yellow, and red as you approach a story battle, rival, or wild encounter. For wild encounters, the red aura gives you four seconds to reach safe terrain before battle. Tall grass carries a higher encounter chance.
- A repair pass guarantees every door, shop, treasure, merchant and Discord path cell is reachable.

The areas are stitched together using the original north/south/east/west and door connections:

```
                 Ethereal Plane (final boss)
 Ancient Ruin  ─  Concrete Jungle (AM / PM / Nightlife by your clock)  ─  North Pole
Oasis City ─ Scorched Lands ─ Pocket Dimension (hub) ─ Frosty Peaks ─ Winter Forest
  Deep Desert  ─  Damp Woodlands (start)  ─  Frozen Lake
                 Eerie Graveyard
                 Cemetery of Ash
```

- **Caves in the open world:** 20 mines with a timbered rock mouth and a lit lantern, from Burrow Hollow just north of Willowmere to Cinderfen Sump. No keys. Each has its own tunnels, 14–30 ore rocks (richer the deeper you go) and a chest at the far end; about half have an optional rival there. The world map names each cave you have found.
- **Older caves** (each a full 55×55 cavern, with the same entrance now): Large Tunnel → Crystal Caverns (under Damp Woodlands), Mountain Mines (Frosty Peaks), and the Desert Vault (Scorched Lands). The Vault is locked, and its key is hidden in the Ancient Ruin. Caves are dark, torch-lit, and have tougher encounters.
- **Mining:** buy a Pickaxe from an Outfitter, or find the one hidden in an old rock. Over 200 ore rocks stand in the open world, some beside every cave, and each shows what it holds: 🟠 copper (gems and gold), 🔴 iron (gems, sometimes a nugget), 🟡 gold (more gold), 🔵 crystal (more gems) and ⚪ diamond (most gems). Yields are in `MINING` in `js/data.js`. Mined rocks regrow when you rest at an inn. Guild members can also trade gold for gems at the Guild Hall (40 gold a gem).
- **Finding items:** 🎁 chests, 🎒 lost packs, 💰 sacks, 👛 purses, 🪙 coins, 💀🦴☠️ remains (gold, gems, Move Arms), 🎃 pumpkins, 🆙 XP boosts and 💗 hearts. You can also search trees, fruit trees and cacti (loot, healing, or an ambush), fish in any water with a rod, and hunt wildlife for food.
- **Wildlife:** 41 kinds of animals (`AVData.WILDLIFE`) live in the biomes that suit them, from rabbits and frogs in the meadows to penguins and polar bears in the frost. Walk up to one to **Hunt it** (meat, pelts, feathers, honey) or catch it: small animals with the 🥅 **Bug Net**, medium ones with a 🪤 **Cage Trap** (used up). Large animals can only be hunted. A catch gives Essence, the first of each kind also pays gold, and the animal goes into the Codex.
- **Digging and woodcutting:** the 🪏 **Shovel** digs up dirt mounds, bones and skeletons for fossils and relics (ammonites, trilobites, dino skulls, pottery, arrowheads, amphorae). The 🪓 **Axe** chops trees for firewood; craft traps from 3 wood in Bag › Finds. Without the tool, the tree, animal, mound, crystal, cracked wall or water you try **names the tool it needs**, where to get it and from what level. Mounds and trees come back when you rest at an inn. Sell finds and materials at any 🏯 Outfitter.
- **Shops on the map:** 🏪 General Store (permanent stat seeds, supplies, the Music Player), 🏯 Outfitter (tools that unlock as your strongest fighter levels up, each costing more than the last: Fishing Rod Lv 1 / 120g, Pickaxe Lv 3 / 200g, Bug Net Lv 5 / 300g, Axe Lv 8 / 450g, Shovel Lv 12 / 650g, Cage Traps Lv 15 / 80g each, Hammer Lv 20 / 900g; locked tools show 🔒 and their level. It also buys your finds and materials) and 🏥 Clinic. Walk in through the front door.
- **Secret merchants:** the 🧙 Hermit Wizard and 🕴️ Black Market Dealer are hidden in Oasis City, North Pole, Winter Forest, Eerie Graveyard and deep in the Crystal Caverns. They sell XP tomes, Arcane Ultimate Move Arms, forbidden SOULCHAIN/GAMBLE enhancers, mercenary recruits and a slot machine, mostly for gems.
- **Hidden stashes:** a hammer breaks cracked 🧱 walls (look around the city), and a detective drops hints.
- **⚔️ Rivals:** the remaining 🆚/⚔️ combat points are optional elite fights that drop gems, gold and a Move Arm. They line the Ethereal Plane, the mines and the vault.
- **Story battles** are placed on the adventure maps (5 per region). You can visit the six regions in any order. Defeat all six bosses to complete the story. Towns (Willowmere, Sunscar, Rimehold, Neon Harbor, Gloamhaven, Starfall Sanctum) sit inside their areas, with their inns, shops, Arcana, Dojo and Guild Hall. Houses on the map can be entered.
- **Every story battle has its own place** (`js/quest_places.js`): a wrecked cart at the Road Ambush, a dug-out farm shed at the Boar Den, tents, a log fort, a quarry, a temple, castles, and so on, 30 in all. The same model is used in the world and as the picture on the map, where the goal’s pin shows it too.
- **Road Ambush** springs by itself: come within three tiles of the cart and a bandit jumps out from behind it. Hit “Jump back!” in time and they start with 25% less HP. There is no Cancel: fight, or press **Run**. The button shows the chance, from your party's average Speed against theirs: 50% when equal, 90% at twice their Speed, never under 10% or over 95%. If they catch you, the fight starts; ☰ → Run tries again on your turn, costs that turn, and gets 10 points easier each time. After you get away it springs again once you have walked off and returned. Once it is won, a rematch can be cancelled as usual.
- **The camera shows what you can enter.** Stop at or walk up to a door, a town gate, a cave, a rift or a story battle in 3D and the camera sinks, swings a little to the side and frames the entrance; walking past does nothing. It stays still when the device asks for reduced motion.
- **Movement:** free, omni-directional movement in any direction (not tile by tile).
  - **Touch:** a floating thumbstick appears wherever your thumb lands on the left half of the screen. Push further to go faster.
  - **Keyboard:** WASD or arrow keys, including diagonals (Shift to run).
  - **Click or tap** to walk somewhere.
  - **Interact:** Space, Enter or the A button. Esc opens the menu.
  - **World HUD (one hand):**
    - The location plate and the gold/gems wallet sit side by side at the top, with the party and the minimap below.
    - At the bottom right, the big **A** button says what it will do from where you stand (Talk, Shop, Fight, Fish, Open, Climb…), or just A when there is nothing to use. Bag (B), Menu (Esc) and Options stand on an arc around it.
    - The **view** button is under the minimap. It shows the view you are in (3D / 1st); tap it or press V for the next one.
    - Options shows every choice for sound, view and graphics with the current one lit, so one tap picks any of them. Below are the Music Player (once owned), How to Play, all settings and **Quit to title**.
    - Tap the HUD for details:
      - The **location plate** (top left) shows what the place holds: buildings and what each one sells, people, region progress and the nearest town.
      - The **party chips** show each fighter's HP, XP and stats.
      - The **wallet** shows gold, gems and supplies, plus what each currency is for.
      - The **danger orb** next to the wallet shows how close a fight is: 🟢 green when nothing is near, 🟡 yellow when a wild encounter could start within a few steps (or a story fight or rival is close, or you are past a cave's safe steps), and 🔴 flashing red when a battle is about to start. It uses the same prediction as the warning ring under your feet and hides in towns and other maps without battles.
    - Tap the **minimap** to open a full-screen map. It labels towns and buildings by name; tap a badge to read its name. **Drag** it with one finger, **pinch** or double-tap to zoom, or use + and −: closer in it becomes the Region and then the Local map, with their names and pins. ◎ goes back to where you are; × or a tap beside the map closes it. The sea chart can be dragged and pinched too. Quitting always asks first; the game autosaves.
  - **Menu screens:**
    - Map shows the current area inside the pause menu. Switch between World, Region and Local or use zoom. Close the map to return to the preceding tab.
    - Choose Party, open a fighter and tap Basic, Special, Ultimate or Enhancer to manage learned moves of that type. Tap the fighter’s name beside the back arrow to return to the card, then ◀ to return to the roster.
    - World Options highlights the current Sound, View, Graphics and AutoBattle choices. AutoBattle uses the same saved battle control as Settings.
    - Shop purchases refresh the open wallet and the world counters together.
    - On phones, the World button and the page tabs (Map, Party, Bag, Quests, Codex) form a bottom dock. The page title, gold and Quit stay at the top. On desktop, the tabs sit under the header.
    - Each page fits one screen: sub-tabs split it (Bag: Items / Finds / Tools / Party; Codex › Guide: Rules / Classes / Elements / Enhancers / Traits / Gear / Bosses, and Codex › World: Enemies / People / Animals / Towns / Biomes / Finds, with caught animals and dug-up finds filling in as you go). Sub-tab chips wrap onto extra rows; nothing scrolls sideways.
    - All page buttons (sub-tabs, fighter chips, ◀ ▶ page buttons, and Party's Sprite / Gear / Bench buttons) sit in a bar just above the bottom dock, within thumb reach.
    - With up to 3 fighters you pick one with name chips. With more, a one-row switcher (◀ current fighter ▶) cycles through them; tap the name to open a grid of every fighter (active ones first). The bar stays the same height however big the roster gets.
    - On the fighter card, choose Sprite to preview and save a look, fighting style, finisher and aura. Gear opens on a grid of slot tiles (Title, Arm, Summon, Talisman, Universe trait) showing what is equipped and how many you own. Tap a tile to see that list; **◀ Loadout** goes back.
    - Quests are separate cards grouped into Main quest, Side quests and Quest chains. Tap a card to expand its status, progress and field notes. Quests ready to turn in come first and open by default; finished ones sink to the bottom.
    - Long lists page with ◀ ▶ buttons sized to the screen height, and Codex entries expand when tapped.
    - **Bag:** Items opens with a read-only wallet (gold, gems, essence) above your items. Tools lists the pickaxe, fishing rod, hammer, music player and keys. Party shows each active fighter as a battle-style card: sprite preview, level, class tier, HP, ATK/DEF/SPD, gear, and every weakness, resistance, immunity, repel and absorb by element. A bar under a resistance or immunity shows progress toward the next upgrade.
    - The character view (Party) always fits one screen with no scrolling: stats sit in one row, Party's controls are 🎨 Sprite / Style / Bench (the sprite options open in a small picker), short phones drop the affinity and gear rows (they have their own pages), and anything still too tall is shrunk to fit.
    - Fighter cards use colour-coded arcade badges: level (ink), tier (pink), class (yellow), element (its own colour), universe (violet), labelled gear chips (dashed when empty), and skewed Subclass / Speciality badges on the Party card.
  - **Under the hood:** the player slides along walls and gets nudged into doorways. Doors, battles and encounters still trigger when you step onto their tile, and followers walk your trail.
- **Look:** an HD-2D-style 3/4 view with tilt-shift depth of field, dynamic lights, night zones, weather particles, a minimap and region banners.

## Art

- Most characters, enemies, NPCs, wildlife, tools, ores, loot, furniture, props, scenery, items and effects are 16×16 sprites from the CC0 [Pixel Art Atlas dataset on Hugging Face](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m) (`Angais/pixel-art-atlas-1.4m`). Pokémon card fighters use resized idle, walk, pose, attack, and hurt frames from the [PMD Sprite Repository](https://sprites.pmdcollab.org/), packed into the same atlas. All 146 mapped species have idle and walk animations; 51 have pose animations. The 13 human or team cards in the Pokémon universe retain generic art. See `assets/ATTRIBUTION.md` and `assets/pokemon-credits.json` for source and artist credits. Naruto, Bleach, One Piece, Digimon, Dragon Ball Z, Seven Deadly Sins, Attack on Titan, Demon Slayer, Black Clover, Chainsaw Man and My Hero Academia use the same atlas: 379 of those 711 fighters have a `cd_` sprite (One Piece Sprites DB, digimon-up-sprites, Wikimon, Sprite Database, SDSGC, Shimeji packs and MUGEN JUS archives). The others keep their class sprite. Credits are in `assets/franchise-credits.json`.
- Ground tiles, buildings (walls, windows, doors, pitched roofs) and lighting are generated procedurally.
- Battles still use the isometric 2.5D arena, with attack and projectile animations.
- `tools/asset_manifest.json` maps each game key (e.g. `npc_innkeeper`, `en_Frost Wolf`, `fx_FIRE`, `f_bed`) to a dataset subject and candidate index. `tools/build_assets.py` packs them into `assets/sprites.png`. To swap art:
  ```bash
  # download + extract pixel-art-16x16-1.4m.zip from the dataset, then:
  python3 tools/build_assets.py <extracted-dir> --sheet npc_   # contact sheet of candidates
  # edit the index in tools/asset_manifest.json, then rebuild:
  python3 tools/build_assets.py <extracted-dir>
  ```
  After rebuilding the base atlas, run `python3 tools/build_pokemon_sprites.py` to append the PMD Pokémon sprites, then `python3 tools/build_franchise_sprites.py` to append the franchise rows. The Pokémon builder replaces those franchise rows, so it has to run first.

## Progression

- **Move slots unlock by level.** Start with Basic at Lv 1, choose an Enhancer at Lv 2, choose a Special and subclass at Lv 3, and choose an Ultimate specialty at Lv 5. The victory report shows results, animated party XP, any level rewards, and a summary.
- **Move Arms:** Enemies, exploration, Arcana and the Dojo supply Move Arms. Equip one in Gear → Arms to replace its matching unlocked battle move. Using it earns XP. Each arm level after Lv 1 adds 5% AP, up to Lv 10. There is no Essence cost to learn an arm: after enough uses in battle (Basic 12, Special 10, Ultimate 6, Enhancer 8; `MOVE_ARMS.learnUses`) the wearer learns it automatically, and it appears under the matching move in Party, equipped in its slot. Each Gear row shows 📘 uses so far. ReArm sends a learned arm back to Gear at its level to keep training; it is learned again after the same number of uses. Mastered learned moves fit any unlocked slot at their original stamina cost.
- Resolve and summons unlock at Lv 4. Chick joins as a healer and can be retrained to attack at the Dojo.
- At Lv 6, Willowmere’s rift opens the universe boss domains and Tales. Defeat a universe’s Lv 10 boss to unlock its trait. Once a fighter reaches Lv 20, they can spend that universe’s Essence to equip additional unlocked traits. Tales and Dungeons (open after the Tale, or at Lv 50) award increasing rewards per floor and heal the party between wins.
- Arcana crafts elemental talismans for ✨ 60 Essence. Equip one to bypass the matching element’s defensive affinities.
- **Currencies:** 🪙 **Gold** is the standard currency (shops, inns, Arcana Move Arms, Dojo arms). 💎 **Gems** pay the Dojo trainers. ✨ **Essence** drops from every battle you win (more in later regions, from bosses and from rivals) and from dismantling arms or distilling eligible learned moves, and is spent to craft talismans and attune universe traits. The hub header, world wallet and Bag show all three. Prices live in `ECONOMY` in `js/data.js`.
- **Dojo › 💪 Training** (gems):
  - The **General trainer** sells one level at a time (8 + 1.2 × level gems). Levels now go up to **999**, from battles or training.
  - The **Specialist** raises **class tier** (1–10), which powers class perks, Focus and Resolve. Tiers cost 40, 80, 150, 250, 400, 600, 900, 1,300 and 2,000 gems, and tier *t* needs Lv 1 + 4 × (*t* − 1). Tier no longer rises by itself with level; saves from before this update keep the tier their fighters already had, and recruits join at their level's tier.
- **Enhancer Move Arms** show a short effect badge such as **Flog: Steal Attack** and a separate AP badge in Gear → Arms → Moves, including while selecting arms to dismantle.
- **Dismantling:** a Move Arm's Essence value scales with move type, base AP and arm level. Dismantling one returns a quarter of that value, rounded down. Older saves convert stored move scrolls and named attack equipment to Move Arms. Eligible unused ordinary moves can still be distilled in Moves.
- A move's AP scales with its user's level, so old favorites stay useful.
- **Party:** up to 3 active fighters. Eight recruitable allies join as you clear stages, and benched fighters earn half XP.
- **Party tab:**
  - It opens on the three active fighters only, never paged; short phones shrink the cards to fit.
  - Each card shows HP, ATK, DEF, SPD, affinities and gear.
  - **🪑 Bench** (in the thumb bar, with a count) opens a popup of benched fighters. **⇄ Swap in** (or **＋ Add** when the team has room) asks which active fighter goes to the bench, then swaps them in that slot.
  - Tap a card to open that fighter's page: stats, moves, and the Sprite, Moves, Style and Bench/Add buttons. Add on a benched fighter opens the same swap popup. ◀ returns to the list.
  - When the screen has room under the card, a 3D **training room** cycles through the selected fighter’s equipped Basic, Special, Ultimate and Enhancer (when unlocked), then through their sprite animations. Each equipped move shows its name and battle effects, with a dummy for offensive moves. With reduced motion enabled, the fighter holds an idle pose. It's a white wireframe room where only the tile creases and wireframe edges are coloured.
- **World:** 6 regions with 5 story battles each (the last is a boss), plus random encounters for grinding.
- The battle menu (☰ in the battle header) has **Auto** and **speed** toggles; Auto and speeds above x1 also show as chips in the header (tap to change). At normal speed, move names appear over the acting fighter; trait activations get their own cue. Camera shots blend between viewpoints, and attack pacing follows the fighter's SPD.
- **Shared Bleed and Sleep:** these build on the fighter who is hit, not the attacker. Every 2nd BLEED hit a fighter takes — from anyone — opens the wound for bonus damage, and every 2nd SLEEP hit adds a Rest, so two party members can set them up together ("🩸 Bleed 1/2" / "💤 Drowsy 1/2" chips on the target).
- Battle statuses appear as compact, color coded chips on fighter cards, including on phones. Inspect a fighter for each effect's meaning and remaining count. The arena shows buff and debuff auras, an ice shell when frozen, and a bleed cue on bonus bleed damage; a short ribbon announces status changes. Tactician Strategy Points and active trait counters are visible during combat.
- Animated Pokémon use the PMDCollab directional frames for idle, movement, poses, attacks, and hits. Their horizontal facing is corrected at frame selection so party and enemy Pokémon face each other in 3D and 2D battles and follow movement direction in the world.

## Emblems

Elements, enhancers, abilities and classes have drawn emblems in place of emoji. The frame says what kind of thing it is: elements are round coins, enhancers are rounded tiles (green boost, magenta steal, orange trade, violet hex, red strike), abilities are slanted plates, fighter stats (ATK sword, DEF shield, SPD winged boot) are wide hexagons, and every class has a frame of its own.

- A class emblem grows with the fighter: the subclass (level 3) keeps the class frame and adds a double rim, rays and a reworked mark; the speciality (level 5) adds wings, a field in the subclass and Ultimate element colours and an element seal. A pure path (the same element twice) wears a crown.
- They show on battle move buttons, Resolve, the summon, Blitz and Block, fighter plates and the scan header, element and class tags, Party move rows and the subclass and speciality badges, the level 2, 3 and 5 choices, the class profile and the Vs Guide class, element, enhancer and Focus cards.
- In the character studio, **Full details** on the class step lists the three subclasses. Tap one to open its own page: crest, sprite, Special move and the three specialities with their crests, Ultimates and looks. Tabs at the top switch subclass.
- The battle log, toasts and the Codex lists still use emoji.
- Shapes live in `tools/emblem_source.js`. After editing one, run `node tools/build_emblems.js` (writes `js/emblem_data.js`) and `node tools/test_emblems.js`. `js/emblems.js` draws them: `AVEmblems.element(key, size)`, `.enhancer`, `.ability`, `.stat`, `.mark` (a stat, protection, move slot, Summon, Title or Arm by its short key), `.cls`, `.subclass(cls, element)`, `.speciality(cls, element, ultimate)` and `.fighter(character)`. Leave the size out for an emblem that follows the text size.

Emblems also stand in for emoji in the battle log and status ribbon, toasts, the Codex rows and the Abyss hero screens. The path badges on a fighter's Party page, and the subclass chips in each Codex class row, open that subclass's page.

In battle, an enemy's name is bright red and has an engagement emblem beside it: a pennant with two down chevrons (Outmatched), one down (Disadvantage), level bars (Even), one up (Advantage) or two up (Overpower). It shows how the fighter whose turn it is stands against that enemy, and it changes as ATK and DEF change.

## Path titles

Every subclass and every speciality comes with a title, earned the moment a fighter takes that route (120 in all, `js/path_titles.js`).

- A subclass title raises damage of the subclass element by 12%. A Tidecaller earns **Voice of the Tide** (+12% Water).
- A speciality title raises damage of the Ultimate element by 15% and adds the class's own effect: Fighter and Swordsman gain ATK each turn, Tank gains DEF, Healer heals, Mage gets 50% more from Focus, Ranger never misses, Assassin dodges 10% of hits, Monstrosity and Summoner grow max HP, Tactician gets a Parry with Block.
- The level 3 and level 5 choices and the subclass pages show the title each option earns. Titles go to the shared Gear list like any other, so any fighter can wear them. Fighters who chose their route before this update get their titles when the save loads.
- `node tools/test_path_titles.js` checks that every route has one, the names are unique, and a title works in a battle.

In **Select A Hero**, **Full details** opens the premade's sheet (who they are, level 5 stats, class, trait, kind and moves). With the old cast's picker (`PREMADES.source: 'cards'`), **Full details** opens the premade's sheet: class crest and sprite, level 1 stats, class perk, universe trait, each move with its element, unlock level, stamina cost and effect, the enhancer, and what the fighter is weak to, resists, repels, absorbs or is immune to.

**Draconic** (Ultimate only) fuses your Basic and Special: their base power added together as fixed damage, plus both element effects. It penetrates a protection only if one of the two fused elements does, so Fire with Poison goes through Shields and Parries but a Barrier still stops it. With Wind fused in, a crit or saved miss adds to your party's Wind power, and that power is added to the hit. It can miss and can crit for 2.5× damage, and the fused elements bring their own rules: Wind never misses, Ranged gains accuracy, Energy crits more often and those crits penetrate everything.

**Reckless** deals double damage (triple once Resolved), and then it is a toss-up: you take 40% of the damage as recoil, or you lose your next turn. Never both.

**Wind** never misses. Each time a Wind attack crits or would have missed, 40% of its damage is added to every Wind attack your party makes for the rest of the battle. The bonus stacks and is shared by all allies. Enemies build their own at 25%.

## Project layout

```
index.html        entry point
css/style.css     styles (responsive down to phone width)
js/data.js        elements, enhancers, classes, regions, enemies, recruits
js/path_titles.js the title each subclass and speciality earns
js/emblem_data.js generated emblem shapes (tools/build_emblems.js); js/emblems.js draws them as SVG
js/engine.js      characters, leveling, gear, summons and the battle engine (pure logic, runs in Node too)
js/traits.js      universe traits and title passives (hooks the engine calls)
js/vs_data.js     generated ANIME VS+ database: cards, arms, titles, summons, universes, bosses, Abyss
js/adventure_maps.js  adventure-mode emoji maps converted from the Discord version
js/world.js       stitches the adventure maps into the overworld; caves, towns, interiors, items
js/world_geography.js  coast, ridges, rivers, roads and ground looks of the overworld (pure data and logic)
js/world_ground.js     paints overworld ground tiles, for 2D and 3D
js/world_landmarks.js  the six region landmarks, one part list each
js/world_map_art.js    the paper map and the placing of its names
js/world3d_land.js     3D overworld ground, rock, trees, water and skyline
js/explore.js     open-world explorer: rendering, movement, NPCs, dialogue, lighting
js/world3d.js     3D adventure renderer used by the explorer
js/fx_data.js     generated effect sheet metadata (frames, fps, pivot, impact frame)
assets/fx/        pixelfx effect sprite sheets (MIT), built by tools/build_fx.py
fxlab.html        effect preview page
pixelforge/       PixelForge: procedural attack-effect and cutscene generator (editor, CLI, runtime player)
assets/pfx/       PixelForge battle sheets (elements, enhancers, traits), baked by tools/build_pfx.js
assets/lpc/       LPC class sprite sheets + CREDITS.csv, composed by tools/build_lpc.js
js/battle3d.js    full-screen 3D battle landscapes + rotating cinematic camera (three.js)
js/battle_city.js the street crossing where fights on city maps take place, by day or night
js/battle_locations.js  the ordinary 3D battle maps as composed places: layouts, pieces, painted ground (cosmetic)
js/battle_sky.js        the hour of each battle map: painted sky, sun and shadows, haze, weather (cosmetic)
js/battle_motion.js  the three battle cameras: Classic (still, sides left and right), Vs (circling) and Action (fighters run, take cover and close in; cosmetic). ?stillbattle forces Vs
js/render.js      2D isometric battle scene (fallback without WebGL) and sprite helpers
js/audio.js       synthesized music and sound effects
js/vendor/        three.min.js r149 (MIT, see three.LICENSE)
js/game.js        UI, progression and save system
assets/           sprite atlas built from the Pixel Art Atlas dataset (CC0)
tools/build_assets.py, tools/asset_manifest.json  asset pipeline
tools/build_vs_data.py  converts the PCGPROD_*.json database exports into js/vs_data.js
tools/simulate.js AI-vs-AI balance simulator: node tools/simulate.js [levelBonus] [battles] [seed] [track|meter|track+meter]
tools/test_ai.js  battle AI scenario tests (one case per tactic)
tools/build_subclass_sprites.js, tools/subclass_sprites.js  animated subclass sprites (atlas sc_* keys)
```

### Slime, Death Note, Overlord and YuYu Hakusho

Use the Universe Rift to travel to **Tempest**, **Kira Task Force HQ**, **E-Rantel**, or **Sarayashiki**. Each route has three areas, guarded exits, regional Arms shops, and local commissions for titles and summons. God of War still starts at **The Aegean Shore**.

### Chainsaw Man

Pick **Chainsaw Man** in the Universe Rift to land at **Public Safety Tokyo HQ** (spar with Power, then the Zombie Devil opens the van into the city). **Tokyo at Night** holds the Eternity Devil, the Katana Devil and Reze, who guards Hell’s door. In **Hell**, beat Santa Claus and the Gun Devil (it drops an ultimate Arm) to reach the **Makima** boss; the Darkness Devil is optional. Hell’s Contract Stall sells Chainsaw Man Arms at half price, so fists-only parties can buy an element before Santa and Makima.

### Shinobi Operations

Enter Naruto through the Universe Rift. From the Shinobi Lands arrival, walk two steps right and two up to the Fivegate post. The five north gates in the market lead to D, C, B, A and S routes from left to right. The western gate starts the story. Check the map’s area list or the market captain for orders and use Go to track a fight.

Ask a local for the bell clue. Cross the flags and choose a count, walk past the end of the line, or engage the patrol. A wrong count calls backup. Speak to the informant again to clear the alert. On A and S routes, a red sheet changes the code and offers an arm for the first correct win. Use Run again in the local area list to replay a high-rank assignment or recover a missed signal. Three different solved signals earn Copy Ninja and five earn Aoda. Mission Board and field post victories share progress.


### Continue arcade

Adventure opens fighter creation for new players and the Continue menu for returning players. By default (**Settings → Menu style: Arcade**), both orientations live in the arcade: landscape uses the full 3-TV arcade aisle, and portrait uses a vertical arcade diorama (live cabinet with the pause screen and party members in its lower panel, out-of-order VS Turbo II Abyss cabinet, hanging lights, alley cat, and 2 stacked Theatre CRT TVs) above full-width Continue / New Game / Settings cards and a full-width directly-playable Boombox. Turning the phone fades out the current arcade room and crossfades into the other orientation (portrait diorama or landscape aisle). iPhone Safari can report the turn before the screen size actually flips, so the menu waits a moment for the new size, then rebuilds. Switch **Settings → Menu style** to **Simple** at any time to swap back to the classic card-and-boombox menu in both orientations. The cabinet cycles between your saved map or battle and the party pause panel (1P for the scene, 2P for party HP and location). Abyss opens directly from the title.

On phones, Continue after a battle briefly shows the map loading card. Nearby terrain appears first as distant scenery loads.

### Crossings and Abyssal Pacts

Tap the small diamond or **Roll crossing** between numbered floors. Each crossing rolls once, including the diamond after a layer boss. The six equally likely results are 1 gem, 2 gems, 5 run gold, a spring (+80 HP), a snare (−45 HP, never lethal) or a toll (up to 4 run gold). HP events affect the first living party member. Clearing a cache, find or elite grants 1 gem. Milestone floors award extra gems in place of that floor's usual gem reward. Hidden Prism adds 1 gem on a milestone floor that is not a boss.

Open **♦ Pacts** on Choose Hero. Tap a seal to inspect it, then choose **Bind pact** to spend gems. Zoom in and drag to inspect small seals. Each path starts near the central crystal and forks. Bind both sides to reach its greater pact, then its final pact. Each seal can be purchased once. Purchases last on this browser through quits, defeats and wins. Champion bonuses apply to the starter chosen at lock-in. Active parties and Adventure stay unchanged.

| Pact | Gem cost from center to tip | Final ability |
| --- | --- | --- |
| Blood | 4 → (6 + 6) → 9 → 15 | Crimson Feast restores 140 extra HP after elites. |
| Ruin | 5 → (12 + 6) → 13 → 16 | Starbreaker gives a critical strike at each boss. |
| Fortune | 4 → (10 + 6) → 11 → 15 | Hidden Prism adds a gem on milestone floors that are not bosses. |
| Eternal | 4 → (10 + 6) → 11 → 18 | Deathless survives a lethal blow with 12% HP once per run. |
| Void | 4 → (6 + 6) → 10 → 16 | Rewrite Fate rerolls one gear choice screen per descent. |

Seeds 1–100 without upgrades averaged 16.3, 106.88 and 121.82 gems through floors 12, 94 and 100. These are route simulations assuming victories. All 25 seals cost 229 gems together. The 300 initial champion options averaged 2,700 HP, 225 ATK and 198 DEF. The full tree adds 85 HP, 7 ATK and 6 DEF before encounter bonuses. No encounter requires a purchase.

### Roster sprites
Adventure battles and portraits share new larger creature bodies and Scout Tessa’s bow outfit. Large bosses use visual scale only. See [sprite coverage](docs/SPRITE_ROSTER.md) for the current art queue.

Abyss shops offer Protection Arms, level training, tier promotions, and recruits. Tap an item to preview it in the tray above the dock: its full details, who gets it, and each stat and move before and after. Recruits show their whole fighter page; tap a move, gear or trait to read it. **Buy** is at the bottom of the preview. Sold items move to the end of the list.

Clearing an Abyss layer offers gear found nowhere else: a title, a move and a summon themed on the layers you have cleared, each with a random quality (Relic, Radiant, Mythic, Abyssal) that makes it stronger. Deeper layers roll better qualities. The fourth choice is a stat boost half again as large as a shop one. HP, ATK and DEF boosts from shops, loot, altars, mini-games, boons and layer awards grow with your party's level.
 Protection Arms share the Arm slot and leave the fighter’s base moves available. Taking an Arm as loot shows each affected slot before you confirm. **Auto-Cross** collects automatic crossing rewards, passes optional recruits and skirmishes, and stops at the next numbered floor.
