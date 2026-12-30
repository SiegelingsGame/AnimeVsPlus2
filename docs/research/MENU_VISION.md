# Opening, menus and options: the shared note

For the three-agent loop: **Naruto** (A) reviews and plans, **Sasuke** (B) pushes back and builds, **Sakura** (C) grades. 95/100 passes; less goes back to Naruto.

## The request

The owner sent six phone screenshots ([sheet](menus/00-owner-phone.jpg)) and asked for a review of the launch, opening, menu navigation and options, then an updated version that is clearly better than the current one. In their words: "This is my vision so use that as a metric to grade. Think of this as realization of an initial vision." And: "Keep vs guide design, Arcady retro style, boombox."

So this **finishes** the look they started. It does not replace it with another idea.

## 1. What the current version does well

Read this first, Sasuke. These are the reasons the menus already feel like this game. Build on them.

**Title**
- The logo is the strongest piece of art: cream and yellow comic lettering, magenta and violet star burst, cyan sparks. Its colours are the palette for everything else.
- The live town behind it shows the real game with the player's own party, and tours all six towns.
- The slanted pink-to-violet band and the skewed cards with thick ink edges and hard shadows read as an arcade cabinet at once.
- **Continue** is first, bigger, yellow, and names the hero and level. One thumb reaches every button.
- The place tag gives the scene a small story ("Quartermaster Reed is out and about").

**Opening**
- Real anime openings, one per New Game, shuffled without repeats, with upright cuts for phones. Skipping is easy three ways.
- **Theatre** lets you watch them again, with thumbnails and times.

**Create your fighter**
- Three plain choices, numbered, each with its own colour and game sprites instead of stock icons. The order is right.
- The **boombox** is a toy worth keeping: two spinning discs you can scratch, a real waveform, skins to unlock, songs to collect.

**Choose your look, sprite builder and studio**
- Two clear roads: wear the class look, or design your own.
- The builder and studio show the fighter large and moving, with abilities played out in 3D. These are the best finished screens after the title.

**Settings**
- Everything is on one screen with no scrolling, in both orientations. Labels are short. Changes save at once.

**Vs Guide / How to Play**
- White paper cards, ink outlines, yellow and pink pills, pastel tiles, Bebas headings with an offset shadow, a page at a time. **This is the reference for the whole app.**

**Under the hood**
- Keyboard, mouse and touch all work. Screens are pinned to the visible area and clear of the status bar. Numbers in the text come from data.

## 2. Locked: do not change or lose

1. The Vs Guide and How to Play design.
2. The arcade, retro style: ink outlines, hard shadows, skewed buttons, Bebas, the logo and its colours.
3. The boombox: its look, two decks, scratching, waveform, skins, song collection, and its place on Create Your Fighter.
4. The live town on the title, the openings, Theatre, and every option in Settings.
5. The in-world FAB menu and the battle system (standing rule).
6. Saves and settings keep working. No feature disappears or moves deeper.
7. Only original art and wording. No downloaded assets, and no copied layouts from named games.

## 3. Where the vision is unfinished

Seen in the owner's phone screenshots or the code. Naruto should confirm, add and rank.

1. **The title's town is black on the owner's phone** (first screenshot): the logo floats on nothing while the tag says someone is walking about. The first impression must never be empty. Causes not known yet; look at time to first frame, shader compile, lost WebGL contexts and leaks after several visits.
2. **Two styles in one app.** Title, guide, Theatre, sprite builder and studio are paper-arcade. Create Your Fighter, Choose Your Look, Settings and Select a Universe are still thin-lined navy panels. This is the biggest gap ([phone](menus/00-before-phone.jpg), [landscape](menus/00-before-landscape.jpg)).
3. **Settings looks like a web form**: eleven same-looking grey dropdowns, a gap above and below, a heading faded at the top on the phone, nothing playful, no hint of what a choice does.
4. **Settings and Theatre can't be reached from the title.** Settings only appears after New Game, behind the opening. The title spends a whole button on Sound, and there is a sound button in the corner as well.
5. **Select a Universe is a plain list**: very small, blurry sprites on dark squares. The same green orc stands in for Chainsaw Man and Demon Slayer. Names like "7ds" and "Chainsawman" are raw data keys. There is no sense of 30-odd worlds to pick from.
6. **Choose Your Look** has two very tall cards, mostly empty, with small sprites.
7. The opening's **Skip** shows a blue browser focus ring, and its buttons are grey pills from another design.
8. Card text is cut off with "…" on Create Your Fighter on smaller phones.

## 4. How Sakura grades (100 points)

The metric is the owner's vision: does this feel like the finished version of what they started?

| Points | What |
|---|---|
| 20 | **One arcade world.** Every screen from launch to world entry clearly belongs with the logo and the Vs Guide |
| 15 | **First impression.** Launch and title: never black or empty, alive, better than before, quick |
| 15 | **Create Your Fighter and Choose Your Look**, with the boombox intact and at home |
| 12 | **Settings and options**: playful, clear, reachable, one screen |
| 12 | **Select a Universe**: worlds you want to tap, right names, good sprites |
| 10 | **Navigation**: fewer dead ends, Back always where you expect it, keyboard and touch, nothing deeper than before |
| 8 | **Arcade feel**: motion, sound and press feedback that suit it, and respect reduced motion |
| 8 | **Fit and solidity**: 402×817 with the status bar, 375×667, both landscapes, desktop; targets of 44 px; no clipping; tests pass |

Caps: a locked item lost or changed, a black or empty title, or a failing test that passed before means **80 at most**. Any screen that is not clearly better than its "before" picture means **94 at most**.

## 5. Facts for the work

- Code: `titleScreen`, `fighterStartScreen`, `mountBoombox`, `openTheatre`, `settingsScreen`, `startAttract`, `lookChoiceScreen`, `spriteBuilder`, `createScreen`, `openGuide` in `js/game.js`; `js/intro.js`; `js/install-guide.js`; `css/style.css` (tokens `--paper`, `--ink`, `--arc-yellow`, `--arc-pink` at the end of the file).
- Tests: `test_arcade_style`, `test_landing_settings`, `test_intro`, `test_install_guide`, `test_studio_layout`, `test_premade_card`, `test_lpc` (all `tools/*_browser.cjs`, need `python3 -m http.server 8765`).
- Follow `CLAUDE.md`: content in data tables, new `?v=` tags, `// Godot:` comments, simulators untouched.
- Settings must also keep passing on iPhone SE landscape: option labels of about 10 characters or less.

---

## 6. Naruto's review

Pictures: [black title reproduced](menus/01-black-title-reproduced.jpg) · [target: title and Create Your Fighter](menus/01-target-title-start.jpg) · [target: Settings and Select a Universe](menus/01-target-settings-universe.jpg). The targets are mock-ups drawn over the running game with its real fonts, colours and sprites. They show the look, not every pixel.

### 6.1 The black title

**Proven, from the owner's screenshot**
- The empty area is pure black, `0,0,0`. The title's own background is `#0b0d1c`; only the town viewer (`.xw`) is `#000`. So the viewer was there and had no picture in it.
- The tag says "Quartermaster Reed is out and about". That line can only appear about 7 seconds or more after the page starts, and only if the viewer was built. So this is not a short loading blink. The game logic ran while nothing was drawn.

**Proven, by making it happen here.** Two different faults give the owner's exact picture, tag included:

| Fault | What happens now | Evidence |
|---|---|---|
| **A. The sprite sheet is late or fails.** `js/explore.js` line 14: the viewer draws nothing until `sprites.png` (2.1 MB) has loaded. There is no error handler, so one failed download means black for the whole visit. The tag's timer does not wait. | With the sheet held back: 0 frames drawn after 9.8 s, brightness 0, tag reads "Pip is out and about". It drew normally once the sheet arrived. | left picture |
| **B. The phone takes the graphics context away.** Nothing in our code listens for `webglcontextlost`. three.js stops drawing and the canvas goes black. The tag keeps walking. | Forced loss: brightness 69.6 to 0 in under a second, still black 9 s later. It came back only when the browser gave the context back. | middle and right |

**Proven: we leak contexts.** Ten trips title > start > studio > title made **42** WebGL contexts, about 4 a trip. Only the studio's one is released on purpose. 12 were still alive at the end.
- `World3D.destroy()` disposes the renderer but never calls `forceContextLoss()`.
- `supported()` in `world3d.js` and `battle3d.js` makes a throw-away context **every time it is asked**.
- The title still drew on all ten visits here. Browsers limit live contexts, so on a phone this makes fault B more likely.

**Not the cause:** the camera following Reed (all 14 Willowmere townsfolk were tried, all drew), or a slow processor alone. First town frame, on a local server: 1.6 s at full speed, 2.3 s at 4x slow, 3.2 s at 6x slow. The first draw blocks the page for about 0.9 to 1.2 s.

**Guess:** which of A and B the owner hit. B fits a phone that switched apps; there are public reports of iOS Safari losing contexts after backgrounding ([three.js forum](https://discourse.threejs.org/t/context-lost-when-backgrounding-safari-on-ios-17-developer-beta-8/55772), [WebKit bug 262628](https://bugs.webkit.org/show_bug.cgi?id=262628)). A fits a weak connection. Memory is a further guess: the hidden 2D canvas is kept at 3x phone resolution. **Fix both; do not pick one.**

**Before the title** the page is a plain dark screen: 7.3 MB of scripts (1.7 MB zipped) must load before `titleScreen()` runs. The logo file is 1.2 MB; the same art as WebP is 146 KB.

### 6.2 Navigation

```
Title ─ Continue ─────────────────────────────> World
  ├─ New Game > Opening (Skip) > Create Your Fighter
  │      ├─ Build > Choose Your Look ─ class sprite ─────> Studio (3 steps) > World
  │      │                         └─ design > Builder ─> Studio
  │      ├─ Premade > Universe > Fighter ────────────────> World or Tutorial
  │      ├─ Settings > Theatre
  │      └─ Boombox
  ├─ How to Play (Guide)
  └─ Sound
World menu > All settings > back to World     World menu > Quit > Title
```

Taps to play: returning player **1**. New player with a premade **5** (New Game, Skip, Premade, universe, Enter). Settings from the title **3**, through an opening.

Faults, all tested unless marked:

1. **Keyboard: the wrong button fires on the title.** Tab to How to Play, press Enter: the game *continues the save*. Space on the corner sound chip does the same. The highlight and the real focus are two separate things.
2. **Back skips a step.** Choose Your Look > class sprite > Studio > Back lands on Create Your Fighter. From the code, a sprite made in the builder is dropped on the same path.
3. **Escape does nothing** on Create Your Fighter, Settings, Choose Your Look, Select a Universe and the Studio. It also does not close How to Play from the title.
4. **Focus is lost** on every screen change (it falls back to the page).
5. **Sound twice** on the title: a button and the corner chip.
6. **How to Play does not stop the town** drawing behind it: the title's `pause()` is empty.
7. No true dead ends were found.

### 6.3 Corrections to section 3

- Item 5: the Chainsaw Man, Demon Slayer and Slime tiles use the green orc because the tile shows the *first card in the list*, not the best one. Chainsaw Man has 4 card sprites and Demon Slayer has 17. Proper names for some worlds already exist in `portalNames` in `game.js`, and 24 worlds already have theme colours in `D.MISSIONS.themes`.
- The guide titled "UNDEFINED" in our before pictures is a mistake in the picture script (`'creation'` is not a page). No button in the game opens it.
- Also: the builder, studio and Select a Fighter have paper cards on a dark navy backdrop, so the backdrop needs changing there too, or there will still be two worlds.

### 6.4 What makes arcade front ends feel good

- **The machine sells itself while nobody plays.** A demo shows the fun before a coin is spent ([Game Developer](https://www.gamedeveloper.com/programming/handsome-meat-creating-an-attract-mode-for-nes-games)). Our town does this, so a blank one costs more here than anywhere else.
- **Options are reachable from the first screen** ([Xbox guideline index](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines)).
- **Say what a choice does, beside the choice** ([Xbox guideline 114](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/114)).
- **Focus is always obvious, moves in a predictable way and wraps** ([Xbox guideline 113](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113)).
- **A select screen is a wall of faces**, with one loud marker and art big enough to know at a glance. My judgement, not a cited fact.
- **Every press answers at once**: the tile drops, a short sound plays, the value changes. My judgement too.

## 7. Build plan

In order of score. Do 1 to 5 whatever happens.

### The one look, used by every item

All `.setup-shell` screens share one backdrop: the title band's pink and violet with its slanted lines, plus halftone dots. Paper cards sit on it. I tried white paper dots first: it looked like a document. The violet looks like the logo, and the boombox stands out on it.

```css
/* put in the tokens block at the end of style.css */
--arc-stage: radial-gradient(#ffffff2e 1.3px, transparent 1.7px) 0 0/11px 11px,
  repeating-linear-gradient(100deg, #ffffff12 0 2px, transparent 2px 22px),
  linear-gradient(165deg, #6a3fd6 0, #8f3cc4 46%, #e8408f 100%);
```

- Heading: white Bebas, `text-shadow: 2px 2px 0 var(--ink), 4px 4px 0 var(--arc-pink)`, as in the studio.
- Card: 3px `--ink` edge, radius 14 to 16, `0 5px 0 var(--ink)`. Back button: white pill, 3px edge, at least 44 high.
- Focus and selected: `0 0 0 3px #fff, 0 0 0 6px var(--arc-pink)`. Leave 6px of room so a scroller never cuts it.
- Art panel: ray burst, `repeating-conic-gradient(from 0deg at 50% 110%, <colour 75%> 0 9deg, <colour 40%> 9deg 18deg)`.
- Apply the backdrop to the studio, builder and Select a Fighter as well. **Backdrop only there.** Small text that sat on navy must stay readable: white, 4.5:1 or better.
- Godot: one Theme and one shared backdrop scene.

### 1. The title is never empty (First impression 15; removes the 80 cap)

**Player sees:** the logo and a town from the first moment. The town starts to move when it is ready. If the graphics fail, the still stays.

1. **Still pictures.** Capture the running title town with the page furniture hidden: `assets/title-town-tall.webp` (804×1634) and `assets/title-town-wide.webp` (1748×762), 80 KB or less each. Fill any holes: no black pixels at the edges.
2. **Boot card in `index.html`.** Put the still, the logo and "Loading…" inside `#app` with a few lines of inline CSS, so they show before the scripts. `titleScreen()` replaces them with the same picture in the same place. Hide "Loading…" for the first 400 ms. No `lpPop` on the logo the second time, or it jumps.
3. **Logo** as `assets/animevs-title-logo.webp`, 1520 wide (146 KB). Same art. Keep the PNG for other uses.
4. **`titleScreen()`**: `#attract-host` has the still as its background. `.xw.demo { background: none }`. The town canvases start at `opacity: 0`; class `live` on the host sets 1 over .35 s.
5. **When is it live?** Add `onFrame(ok)` to the Explorer options, called at the end of `frame()`. `ok` is true when a 2D draw happened, or a 3D draw with `!renderer.getContext().isContextLost()`. Set `live` on the **second** ok frame.
6. **Loss.** `World3D` listens for `webglcontextlost` and `webglcontextrestored` on its canvas and calls `ex.o.onGraphics?.('lost' | 'restored')`. On lost: remove `live`; the still shows. On restored: rebuild the tour, wait for ok, set `live`. If nothing is restored in 3 s, or the page becomes visible again while lost, rebuild the tour with a new canvas. Two tries per title visit, then keep the still.
   Remove the listeners in `destroy()` **before** releasing the context, or leaving the title counts as a loss.
7. **Sheet errors.** In `explore.js`: `SHEET.onerror` retries after 1 s and 4 s, then stops. The still covers it. Do not start `startAttract`'s tag timer until live. Until then the tag says **"Willowmere / Opening the gates…"**, so it never talks about someone who can't be seen.
8. **Leaks.** `World3D.destroy()` ends with `renderer.forceContextLoss()`. Both `supported()` functions keep their first answer and release the test context with `WEBGL_lose_context`.
9. **Pause.** `startAttract().pause(v)` stops `update` and `draw` while a guide or video covers the title.

- **Reduced motion:** no crossfade; show the still, then switch. The town still moves.
- **Godot:** a TextureRect behind the SubViewport, hidden after the first drawn frame. Context loss is web only: mark it `// Godot:`.
- **New test** `tools/test_title_never_empty_browser.cjs`. Brightness of the town area is over 15 in all of these: first paint, sheet held back 6 s, sheet blocked, context lost, context lost and never restored, WebGL off, fourth return to the title. Also: 10 visits leave 3 or fewer live contexts.

### 2. Select a Universe: a wall of worlds (Universe 12, One world 20)

**Player sees:** bright tiles, each world with its own colours, a fighter and its proper name.

Change `renderPremade()`'s universe stage. Tapping a tile still goes straight to its fighters. Add no preview step.

| Screen | Columns | Tile | Notes |
|---|---|---|---|
| 402×817 | 3 | 119×142 | art 86 high; 4½ rows show, so it is clear there is more |
| 375×667 | 3 | 110×128 | art 76 |
| 874×381 | 6 | about 122×116 | art 70, name one or two lines at 16px |
| 667×375 | 5 | about 120×116 | same |
| desktop | auto-fill, 132 minimum | 142 high | at most 1100 wide |

- Row 1: Back, heading, corner chip. Row 2: search (44 high, "Search 31 worlds…", number from data), 📘 Vs Guide (44×44, `aria-label="Vs Guide"`), 🎲 (44×44, `aria-label="Surprise me: a random world"`). In landscape put both rows on one line.
- Tile: ray-burst art on top, name on a dark strip in the world's colours below. White count pill in the corner. Under the name, 11px: **"10 to find"**, only when it is above 0. The whole tile is the button; its label is "Bleach, 109 fighters, 6 to find".
- Sprites at 72px, `image-rendering: pixelated`, feet on the line.
- Only the grid scrolls. Going back from a fighter returns to the same scroll place with that tile focused.
- No match: **"No world by that name. Try a shorter word."** and a Clear button.

**Data.** New table in `data.js`, exported as `D.UNIVERSE_SELECT`, and `D.universeName(key)`. Replace `portalNames` in `game.js` with it so there is one list. Keys never change: saves use them. Colours come from `D.MISSIONS.themes[key].colors`; give `colors` here only for the seven worlds without a theme.

I drew every sprite below at 72px and looked at it. "Class art" means there is no picture of that world's own cast, so it shows the class or enemy sprite that fits.

| Key | Name (if different) | Sprite |
|---|---|---|
| 7ds | Seven Deadly Sins | `cd_Ban` |
| Attack On Titan | Attack on Titan | `cd_Captain Levi` |
| Black Clover | | `cd_Noelle Silva` |
| Bleach | | `cd_Ichigo Kurosaki` |
| Chainsawman | Chainsaw Man | `cd_Makima` (Denji is cropped and hard to read) |
| Death Note | | `npc_detective` class art |
| Demon Slayer | | `cd_Kyojuro Rengoku` |
| Digimon | | `cd_Agumon` · `#0d3b66 #1c6ea4 #ff9f1c` |
| Dragon Ball Z | | `cd_Goku` |
| Fairy Tail | | `sc_pyromancer` class art |
| Fate | | `sc_swordsaint` class art · `#1b2a5c #33509e #e3b341` |
| Full Metal Alchemist | Fullmetal Alchemist | `en_Riot Mech` class art |
| God Of War | God of War | `sc_ravager` class art · `#3a0f12 #7d1f22 #e0503a` |
| Jujutsu Kaisen | | `sc_controller` class art |
| Katekyo Hitman Reborn | Hitman Reborn! | `sc_hitman` class art · `#2b1d10 #7a4a16 #ff9d2e` |
| League Of Legends | League of Legends | `sc_marksman` class art |
| My Hero Academia | | `cd_All Might` |
| Naruto | | `cd_Naruto Uzumaki` |
| One Piece | | `cd_Luffy` |
| One Punch Man | | `sc_brawler` class art |
| Overlord | | `en_Bone Colossus` class art |
| Persona | | `sc_trapper` class art |
| Pokemon | Pokémon | `pk_Pikachu` |
| Siegelings | | `sg_draco` · `#123c3a #1f7a70 #7be0a8` |
| Solo Leveling | | `sc_shadowblade` class art |
| Soul Eater | | `sc_soulmender` class art |
| Souls | | `en_Grave Knight` class art |
| That Time I Got Reincarnated as a Slime | Reincarnated as a Slime | `mon_slime_blue` |
| The Eminence in Shadow | | `sc_bloodknight` class art · `#120d26 #34236b #a463ff` |
| Unbound | | `rec_kaede` · `#4b1140 #a3277f #ff4fa7` |
| YuYu Hakusho | Yu Yu Hakusho | `rec_onimaru` class art |

- Sort by shown name. Search matches the name and the key, so "7ds" and "Slime" both work.
- Use `universeName` on Select a Fighter ("Seven Deadly Sins · 31 fighters", placeholder too) and in the phone search overlay.
- `sg_` and custom sprites load late: fall back to the first card's sprite if `R.has()` is false.
- **Godot:** GridContainer in a ScrollContainer; the table becomes a Resource.
- **Tests:** a small Node test: every playable world has a row, no sprite is used twice, every row has colours. Keep `data-preset-uni`, `#universe-query` and `#back`; other tests use them.

### 3. Settings as an options board (Settings 12, One world 20)

**Player sees:** twelve cells' worth of bright tiles that click over when tapped, and a little green screen that says what the choice does.

- Each setting is a **tile button. Tap = next choice**, wrapping round. No list has more than three choices, so nothing is more than two taps away.
- Tile: icon, small label, big value in Bebas, and pips below (2 or 3 bars, pink = chosen).
- Under the heading, a **dark green display** in the boombox's style (copy its colours, do not touch its code). Yellow line: `BATTLE PACE · 2 OF 3`. Green line: what it does. It changes on tap, focus and hover. At rest: **"Tap a tile to change it. Saved at once."**
- Colours by group: battle `#fff4c2`, sound and talk `#def7ea`, picture `#e6e8ff`, app white, Theatre pink.
- Theatre is the wide tile (2 cells). Draw its film strip with CSS. **Do not load video thumbnails here**: `test_intro` checks that nothing from `assets/video` loads before Theatre opens.
- Order: control, enemy cards, pace, sound, beeps, camera, effects, cutscenes, graphics, app, Theatre. If `AVIntro` or the install guide is missing, stretch the neighbour.

| Screen | Grid | Tile height | Display | Done |
|---|---|---|---|---|
| 402×817 | 2×6 | about 97 | 52 | 46, centred |
| 375×667 | 2×6 | about 72 | 48 | 44 |
| 874×381 | 4×3 | about 72 | 44, same row as Done | 44 |
| 667×375 | 4×3 | about 70 | same | 44 |
| test: 320×568 less 47 and 34 | 2×6 | 48 or more | 36 | 40 |

Below 60px tile height, put label and pips on one line and the value under it, with an 18px icon. Values stay at 20px or more in portrait and 17px or more in landscape.

**Accessible:** a real `<button>` in a `role="group"`, `data-setting`, `data-value`, `aria-label="Battle pace: Fast ×2, 2 of 3"`, `aria-describedby` the display. Left and Right on a focused tile step back and forward. The display is `aria-live="polite"`. Re-label the tile in place; never rebuild the grid, or focus is lost.

**Data:** `D.SETTINGS_BOARD` in `data.js`: `{ key, group, icon, label, options: [[value, text, says]] }`. Same keys and saved values. Graphics takes its order and text from `D.GRAPHICS`.

| Label | Choices and what the display says |
|---|---|
| Battle control | **Manual** You pick every move. · **Auto battle** Your team fights by itself. |
| Enemy cards | **Show** Enemy cards stay on screen. · **Hide** Tap a foe in the arena to target or scan it. |
| Battle pace | **Normal ×1** Fights play at normal speed. · **Fast ×2** Double speed. · **Quick ×4** Four times as fast. |
| Sound | **Music + FX** Songs and sound effects. · **FX only** No songs, just effects. · **Mute** Silent. |
| Dialogue beeps | **On** Voices blip as people talk. · **Off** Text appears without blips. |
| Dialogue camera | **On** The camera moves in when people talk. · **Off** The camera stays put. |
| Effects | **Full** All flashes and screen shake. · **Reduced** Fewer flashes, no shake. |
| Cutscenes | **Every Ult.** Every Ultimate gets its cut-in. · **First only** Once per fighter. · **Off** No cut-ins. |
| Graphics | **Sharp / Balanced / Retro** the preset's `blurb` |
| Play as an app | **Show steps**, **Install app** or **Installed** · Put the game on your Home Screen. |
| Theatre | **Watch the openings** · All the opening films, any time. |

- Changing Sound must repaint the corner chip, and the chip must repaint the tile.
- **Godot:** Buttons in a GridContainer and one Label, all from the table.
- **Tests:** in `test_landing_settings`, replace `selectOption` with taps and read `data-value`. Keep the saved-value, one-screen, 11-tile and overlap checks. Add: tap round returns to the start; Left arrow steps back; the display changes. The reason to change it: there are no `<select>`s any more. Keep `#open-theatre`, `#install-guide`, `#done` and `#back`.

### 4. Create Your Fighter and Choose Your Look (that line 15, One world 20)

**Player sees:** three paper cards on the violet stage with the boombox at home below them.

**Create Your Fighter.** `fighterStartScreen()`, `.fighter-path`.
- Card: pastel paper on the left, ink line, ray-burst art panel on the right (118 wide in portrait, 104 in landscape). Number pill, Bebas title, one line of text. The arrow goes.
- 402×817: header 48, three cards about 138 high, boombox as today. 375×667: cards about 84. Landscape: cards in the left column, boombox on the right as today; cards about 88 at 381 high.
- **No "…" anywhere.** The text is short enough. Below 78px card height, hide the line instead of cutting it.

| Pill | Title | Line | Colours | Art |
|---|---|---|---|---|
| 1 · BUILD | Create Your Vs Fighter | Pick a class, an element and a look. | `#ffe1f0`, pink rays | `cls_FIGHTER` 96 |
| 2 · CHOOSE | Select A Premade | {31} universes, {1,199} fighters. | `#e0f4ff`, blue rays | today's trio |
| 3 · TUNE | Settings | Sound, speed and picture. | `#fff4c2`, yellow rays | 🎛️ 52px |

- Count both numbers from the cards in play. Keep the trio (`#premade-path .trio .pxi`): `test_premade_card` checks that it is not cut. "Create Your Vs Fighter" must fit on one line at 375: 23px or smaller there.
- **The boombox: do not touch `mountBoombox`, its CSS, size or place.** Allowed: nothing but the backdrop behind it.

**Choose Your Look.** `lookChoiceScreen()`. The same cards, filled with something to look at.
- Portrait: two cards, art panel across the **top** (55% of the card), text below. Landscape: side by side.
- 1 · CLASS LOOK, "Use the class sprite", "Your fighter's look grows with its class." Art: three sprites at 96, `cls_SWORDSMAN` > `sc_duelist` > `sc_swordsaint`, with small pink arrows.
- 2 · DESIGN, "Design your sprite", "Pick hair, outfit, weapon and every colour." Art: `cls_MAGE` at 120 with six small pills around it: Head, Hair, Outfit, Legs, Feet, Weapon.
- Keep the footnote, on one line: "You can switch looks later in the Party menu."
- **Godot:** one PathCard scene used five times.
- **Tests:** keep all the ids. Update `test_arcade_style` to check these two screens, Settings and the universe wall for ink edges and hard shadows, as it does for the guide.

### 5. Title menu: Settings and Theatre one tap away (Navigation 10, First impression 15)

Six buttons take the same height as today's four.

- **Portrait:** Continue full width (yellow, as now). New Game full width. Then a 2×2 of half buttons, 52 high: **How to Play** "The basics" · **Settings** "Set it your way" · **Theatre** "Watch the openings" · **Sound** (current mode). Gap 10×14.
- **Landscape, one row:** widths 1.5 / 1.3 / 1 / 1 / 1 / 1. The last four have the icon above the word. Below 700 wide, hide the small text. Word size 14 or more. No line may wrap ("Lv 1" does today): cut the hero's name, never the level.
- **First launch:** no Continue; New Game is first and yellow.
- **Sound once:** hide the corner chip on the title, since the Sound button is there. The chip stays on every other menu.
- 375×667: hide the four fact chips so the town keeps at least 180px.
- `run('settings')` is `settingsScreen(titleScreen)`. `run('theatre')` is `openTheatre()`; closing it returns focus to the button that opened it. If the still or town is rebuilding, that must not close Theatre.
- **Godot:** the same buttons in a GridContainer.
- **Tests:** `test_landing_settings` expects 4 buttons on one row; now 6 with a save and 5 without, still on one row in landscape. `test_intro`: Theatre from the title plays and closes back to the title.

### 6. Keys, focus and Back (Navigation 10)

- **Title:** one truth. Arrow keys call `.focus()` on the button; `focusin` sets `.on`. Remove Enter and Space from the key handler, so the focused button's own click runs. This fixes the wrong-button fault.
- **One helper**, `menuKeys(root)`, for all setup screens: Escape clicks `#back`; arrows move focus to the nearest button in that direction, wrapping; ignore keys while a text field, modal, opening or phone keyboard overlay is open. Add one listener for the page, not one per screen. Escape also closes How to Play and the guide from the title.
- **Focus on arrival:** the first card or tile after a keyboard action, with `preventScroll`. When going back, focus the button that was used. No ring after a tap (`:focus-visible`).
- **Back:** `createScreen` takes `opts.onBack`. From the class look it returns to Choose Your Look. From the builder it returns to the builder with the same look loaded. Universe Back still goes to Create Your Fighter.
- **Godot:** `ui_cancel` and focus neighbours.
- **Test:** new cases for each fault in 6.2.

### 7. The opening's buttons (One world 20)

- `.intro-skip` and `.intro-expand`: white pill, 3px ink edge, `0 4px 0 var(--ink)`, 44 high, `--ink` text at 14px. Skip is yellow. Focus is the white and pink ring, not the browser's blue.
- Keep the places and `--intro-gap` sums exactly: `test_intro` measures them. The hint stays; give it a dark pill so it reads on bright film.

### 8. Motion and sound (Arcade feel 8)

- **Press:** every card and tile drops 4px and its shadow shrinks to 1px, 70 ms. Same rule for all; no scaling.
- **Change a setting:** the value drops in from 8px above in 120 ms, the new pip pops once, sound `blip` one step higher for each choice. Give those buttons class `xsound` so the general click does not play too.
- **New screen:** cards rise 14px and appear, 160 ms, 30 ms apart, 6 steps at most, so 340 ms in all. Taps work from the first frame. Universe tiles: only the first two rows. Back does not replay it.
- **Start sound:** a new named effect `start` in `audio.js`, two rising notes under 250 ms, for Continue, New Game and Enter The World.
- **Hover on desktop:** the sprite in an art panel hops 3px once.
- **Reduced motion, or Effects = Reduced:** no rise, hop or pop. Presses still drop and values still change.
- **Godot:** Tweens on the shared card scene.

### Do not

- Do not touch the boombox, the guide pages, the studio's or builder's layout, the in-world menu, battles, save keys or setting values.
- Do not add a "press start" gate, a preview step on the universe wall, a second settings page or a scrolling settings list.
- Do not replace the live town with the still. The still is a safety net.
- Do not put gold, coins or prices in menus. Nothing here costs anything.
- Do not download art, and do not copy a named game's screen.
- Do not put emoji inside pixel-art panels, except the 🎛️ on Settings.
- Do not leave old navy rules behind. Delete the replaced `.fighter-path`, `.setting-tile` and `.universe-choice` rules; do not stack overrides on top.

### Order of work and final check

1 > 5 > shared look > 3 > 2 > 4 > 6 > 7 > 8. New `?v=` tags for `index.html`, `style.css`, `data.js`, `explore.js`, `world3d.js`, `battle3d.js`, `intro.js`, `audio.js` and `game.js`. Update `README.md` and `docs/GODOT_PORT.md` (still behind the title, the two data tables).

Run the tests in section 5, plus `test_loading_card`, `test_boombox_scratch_touch`, `test_mobile_text_overlay` and `test_card_discovery`, which walk through these screens. Then take the same shots as before in all four sizes and lay them beside the "before" pictures. Any screen that is not clearly better goes back.

## 8. Sasuke's push-back and what was built

All eight items are built. Pictures: [phone](menus/02-after-phone.jpg), [landscape](menus/02-after-landscape.jpg), and before beside after for [title, start, settings](menus/02-pair-phone-title-start-settings.jpg), [look, universe, fighter](menus/02-pair-phone-look-universe-fighter.jpg) and [landscape](menus/02-pair-landscape.jpg).

### Changed from the plan, and why

- **`supported()` keeps only a yes.** The plan kept the first answer. One failed check on a busy phone would then have switched 3D off until the next launch. A no is asked again.
- **Picture loading moved to one place.** The black town came from a sprite sheet that failed or came late, and five files each loaded it. `AVSprites.load` in `js/sprite_sheet.js` now does it for all of them, with tries after 1 and 4 seconds.
- **The party stands higher on the title.** Six buttons covered it. The camera aims 1.7 tiles off in landscape (was 0.5) and 1.6 upright (was 1). The view, height and angle are the same.
- **Three fact chips, not four, on one row.** Universes, fighters and regions, all counted from the data. The old ones used words a new player doesn't know, and took two rows off the town. Phones with little height hide them.
- **Shorter small lines.** "Create a fighter", "Opening films" and "Pick a class, element and look." fit; the planned ones wrapped. The count is 1,216 fighters, not 1,199.
- **Landscape Continue** shows the hero's first name and level. Phones under 700 wide show only the words Continue and New Game.
- **The smallest phones on their side** (568×320, and a 664×390 browser window with a notch) drop the pictures on the Settings tiles. The words stay.
- **Hidden fault fixed on the way:** leaving the sprite builder while its art was still loading threw an error.

### Small wins added after the owner's "I like this direction"

- **Select A Fighter has the same header as the other screens.** It used three rows on a phone; the 3D fighter now gets that height. The Vs Guide is the 📘 button beside the sound button.
- **No more "Ganju Shi…".** Names in the fighter and class carousels, and move names on the card, wrap instead of being cut. Narrow landscape phones leave out the names of the neighbours.
- **Bigger taps without a new layout.** Back, Full details, the round buttons, the arrows and Idle / Walk / Attack in the builder take taps a little outside their edges.
- **The backdrop fills a wide desktop window** on the studio, builder and fighter screens. There were dark strips at the sides.
- **Builder tabs on a 667-wide phone** show the words alone; "Outfit" and "Weapon" were cut.

### Measured

- Old build, sprite sheet late or missing, or graphics lost: brightness of the town area 0. New build: never empty in all nine cases of `test_title_never_empty_browser.cjs`. Ten visits to the title leave one graphics context.
- Stills: 44 KB tall, 73 KB wide. Logo: 146 KB as WebP.
- Played in the real game in Chromium: Continue, walking in four directions, first person / 2D / 3D, into the Guild Hall, four trips back to the title, a battle. No page errors.

### Not perfect yet

- **Not tried on a real iPhone.** The black title was reproduced and fixed in Chromium. The still covers any cause we did not find.
- **The still always shows Willowmere.** If the save is in another town, the change to the live town looks like a camera cut.
- **Sixteen worlds use class or enemy art**, because no picture of their own cast exists yet.
- **Some studio and builder buttons are still small to look at**, and the colour swatches are about 30 px to tap. Bigger ones need a new layout, which this plan ruled out.
- **The boombox still cuts one song name** on phones ("Character Bui…"). It is locked, so it was left alone.

### Two choices of taste

The left one is built. The other exists only as a picture.

1. [Universes](menus/03-option-universes.jpg): **picture wall** or list. The wall shows about 14 worlds at once and bigger faces. The list has bigger names and shows nine.
2. [Settings](menus/03-option-settings.jpg): **a colour for each group** or white tiles with a coloured edge. The full colour is easier to scan and livelier. The white is calmer and closer to the Vs Guide.

### Ideas for later

1. **Bag and shops as a tile wall.** Item art on ray-burst tiles in the item's colour, with the count in the corner and the green screen saying what it does.
2. **Party as a line-up.** The fighters stand side by side on the stage; tap one to open it.
3. **More faces for the universe wall.** Draw one fighter for each of the sixteen worlds that still borrow class art, through the asset pipeline.
4. **In-world Options on the same board.** The small Options panel could use the Settings tiles, so a choice looks the same in both places.
5. **A title for each town.** Make a still for each of the six towns and start with the one in the save.

## 9. Sakura's review

**Score: 88 / 100. Verdict: not passed yet.** Three old navy screens are still on the main path, so the 94 cap applies too. What has been rebuilt is very good. The fixes are small.

Pictures: [old navy panels](menus/04-old-navy-panels.jpg) · [cut sprites](menus/04-look-cut-landscape.jpg).

### Score

| Line | Points | Why |
|---|---|---|
| One arcade world | 15 / 20 | Title, start, look, settings, wall, builder, studio and fighter screens now clearly belong together. But on a phone, searching for a world or fighter and naming a fighter open a full navy screen with thin lines. So does Full details in the studio. All three look the same as in the old build. New Game over a save still ends in the browser's own grey question box. |
| First impression | 14 / 15 | Never empty in any test. First paint about 0.3 s. In Willowmere the still becomes the live town without a jump. One point off: a save in another town starts in Willowmere and then melts into, for example, snow. |
| Create Your Fighter, Choose Your Look | 14 / 15 | Clear, bright, no cut text. The boombox is untouched. One point off: at 667×375 the first and last class sprites are cut. |
| Settings | 12 / 12 | All nine options save, apply, survive a reload and show right from the in-world menu. Keys and values are the same as before. |
| Select a Universe | 11 / 12 | Proper names, strong colours, worlds you want to tap. One point off: sixteen worlds borrow a class or enemy sprite. |
| Navigation | 8 / 10 | Back, Esc and focus on return work on every full screen. Two points off: Full details can't be used by keyboard, and focus is lost when a world opens. |
| Arcade feel | 7 / 8 | Press, value drop and sounds suit it. One point off: the universe tiles still rise when the phone asks for reduced motion. |
| Fit and solidity | 7 / 8 | No page errors, all listed tests pass, safe areas are clean. One point off: some builder buttons look 25 to 30 px high, and a fast double tap falls through to the next screen. |

### Side by side with the old build

| Screen | Ruling |
|---|---|
| Boot | Clearly better (was a plain dark page) |
| Title, portrait and landscape | Clearly better |
| Create Your Fighter | Clearly better |
| Choose Your Look | Clearly better, except the cut at 667×375 |
| Settings | Clearly better |
| Select a Universe | Clearly better |
| **Search screen on phones** | **Same.** Only the names and small pictures improved |
| **Name your fighter on phones** | **Same** |
| Select a Fighter | Clearly better: more room for the fight, whole names |
| Sprite builder, studio | Better: same layout, right backdrop |
| **Studio Full details** | **Same**, still navy |
| Premade Full details | Same. It was paper already |
| Opening buttons | Clearly better |
| Theatre, install guide | Same, and already right. Theatre is now closer |
| How to Play, Vs Guide, boombox | Same on purpose. The Vs Guide page has the same markup in both builds, and the boombox the same markup, styles and size |

Nothing got worse, and no feature is lost or deeper.

### Required fixes, in this order

1. **The phone typing screen** (`openTextEntry` in `js/game.js`; `.text-entry-*` in `css/style.css`, from line 1100).
   - Seen: tap Search on Select a Universe, Search on Select a Fighter, or the name box in the studio at 402×817. The wall of worlds turns back into the old navy list from the owner's screenshot.
   - Done: `--arc-stage` behind it, white input with an ink edge, paper result cards with ink edges and hard shadows, yellow or pink main button, white Cancel and close buttons. Results for worlds use their own colours. "1 universe found", not "1 universes". Keep the layout, sizes and keyboard handling; `test_mobile_text_overlay` must pass.
2. **Studio Full details** (`#studio-more`, class `studio-guide-modal`), all three steps.
   - Seen: navy panel, blue-grey line, navy cards inside. The title is hard to read, because the ink shadow sits on navy.
   - Done: the same paper panel as the premade Full details, with paper cards for elements, enhancers and subclass paths.
3. **Both Full details panels by keyboard.**
   - Seen: Enter opens the panel but focus stays on the button behind it. Tab goes on to buttons behind it. Esc does nothing, because the menu key listener only closes `.guide-modal`.
   - Done: focus moves to Close, Tab stays in the panel, Esc closes it, focus returns to Full details. A test covers it.
4. **Choose Your Look at 667×375** (`.look-choice .path-row`; the `max-width: 300px` rule just misses).
   - Seen: the picture area runs from 23 to 324 px, the sprites from 3 to 343. The last sword is cut off.
   - Done: all three sprites and both arrows fit whole at 667×375 and 360×640.
5. **Reduced motion on the wall.**
   - Seen: with the phone's own switch on, 12 tiles still play `arcRise`. The rule for the reduced-motion media query (line 3496) is weaker than `.arrive .uni-tile:nth-child(...)`. The game's own Effects = Reduced works.
   - Done: no tile rises. A test covers it.
6. **Focus after picking a world.**
   - Seen: Enter on a tile opens Select a Fighter with focus on the page itself.
   - Done: focus lands on the next-fighter arrow, as in the studio.
7. **The "Start a new game?" question** (`begin` in `js/game.js`).
   - Seen: the browser's own `confirm` box, on the last step before the world, for anyone with a save.
   - Done: a small paper panel in the style of the in-world Quit question, with the same warning. Cancel is focused first.

Then `test_arcade_style` should check 1, 2 and 7, so they can't slip back.

### Optional

- A still for the town in the save, at least a quick swap by town.
- Ignore a second tap for about 250 ms after a new screen. A double tap on the title's Settings opens Theatre. A double tap on its Theatre opens and closes it. A double tap on Create Your Vs Fighter skips the look choice. No setting was changed by accident in my tests.
- Drop the 2 px that "Weapon" is over its tab at 874×381. It was so before.
- Bigger builder swatches and Idle / Walk / Attack pills when that layout is next opened.
- Remove `.cardlist` (style.css lines 726 and 727); its screen is gone.

### The two choices of taste

- **Universes: keep the picture wall.** Fourteen worlds at once and bigger faces suit an arcade select screen. The list is tidy, but it is the old idea in new paint.
- **Settings: keep a colour for each group.** You can find sound or battle by colour, and it matches the pastel tiles in How to Play. The white version is calmer but flatter.

### What I checked

- Every screen at five sizes, new and returning player, with emulated safe areas at 402×817 and 874×381, beside a copy of the old build.
- Title: 6x slower processor, saves in another town, graphics lost before the first picture and behind How to Play, 15 fast bounces, quitting back from the game. One graphics context left each time.
- World: walking, 18 view switches, options. No page errors.
- Tests: all the plain Node tests, the simulator, the 14 menu browser tests, `test_area_places`, `test_world_areas` and `test_battle_format`. All passed. The changed tests were not weakened; most got stricter. The two that expected raw names or drop-down lists changed for a real reason.
- Code: words and choices are in data tables, cache tags are new, replaced rules are gone, documents match the game.

### What I did not test

- A real iPhone, Safari, or a real loss of graphics by a phone.
- How the sounds sound.
- A battle played by hand; the browser tests start battles and check the results screen.
- Every one of the later town and campaign browser tests.
- A screen reader.

## 10. Naruto's second pass

Played at 402×817, 320×568 and 667×375. Build in this order. Use the shared look in section 7. New words go in `js/data.js`.

### A. The seven fixes

**1. Typing screen** (`openTextEntry`, `.text-entry-*`).
- Overlay: `--arc-stage`. Panel: no fill, no shadow, `min-width: 0`. Overlay grid: `minmax(0, 1fr)`. At 320 the panel grows to 345 px once Clear shows, cutting Close.
- Title: shared heading. Small line: "Select a premade" for `q` and `universe-query`, "Create your fighter" for `nm`.
- Close: white circle, 44 px. Field: white, 3 px ink, radius 14, `0 4px 0` ink, pink ring on focus. Text `--arc-text`, 16 px. Clear: yellow pill, 44 px tap area. Hide the browser's blue × (`::-webkit-search-cancel-button`).
- Results: white cards, 3 px ink, radius 14, at least 62 high. Left 60 px is a ray-burst panel in `D.universeColors(key)`, sprite 44 px. Fighters use their world's colours.
- Count line: white. "1 universe found". For none: a paper card, "No matches. Try a shorter search.", and no "tap one to select".
- Cancel: white pill. Done: pink pill. Both at least 46 high. Name preview: paper card with a pink ray-burst.
- **Landscape with the keyboard up:** at 667×190 the results are 8 px high. Below 260 px height, hide title, count line and footer. Put the field, Done and Close in one row.
- Keep every id and `data-` name; `test_mobile_text_overlay.cjs` needs them.
- Test: no element past the right edge at 320 with "bleach" typed; "1 universe found"; one whole result at 667×190; overlay and result not navy.

**2. Studio Full details** (`.studio-guide-modal`, `.profile-*`, `.class-progression`, `.studio-modal-footer`).
- Delete the light `--text` and `--muted` and the navy gradient.
- Stage cards: `--paper-2`, 2 px ink, radius 12. LV badge: yellow pill, ink edge. Elements: white pills, ink text, coloured edge.
- Subclass cards: white, 2 px ink, 5 px top in `--elc`, ink text. "Ultimate paths" label `#b3126b`.
- Up to 380 px wide, put the ultimate paths under the subclass name.
- Footer: `--paper`, 3 px ink top line, yellow Close.
- If the Vs Guide shares `.profile-*`, it must not change.
- Test all three steps: light panel, contrast 4.5 or more, no sideways overflow at 320.

**3. Keyboard in both Full details.** Wrap `modal()` in `menuPanel(html, opener, first)`. It sets `modalOpener`, `role="dialog"` and `aria-modal`, focuses `first`, and keeps Tab inside. Let the menu key listener close any `.menu-panel` on Escape. Use it for `#studio-more`, `#premade-more` and fix 7. Test: focus on Close, Tab twice stays inside, Escape closes, focus back on the opener.

**4. Choose Your Look.** Before the 300 px rule, add `@container (max-width: 360px) { .look-choice .path-row { scale: .78 } }`. Test at 667×375, 360×640 and 320×568: three sprites and two arrows sit inside `.path-art`.

**5. Reduced motion.** Give the media query the same strength as the arrival rule: `.setup-shell.arrive :is(...)`. Test with the browser's reduced motion: no running animation on Universes.

**6. Focus after a world.** In the `[data-preset-uni]` handler, after drawing, call the same `arrive()` the studio uses, aimed at the next-fighter arrow. Same after a typed pick. Test: Enter on a tile, then `document.activeElement` is the arrow.

**7. New game question.** Replace `confirm()` in `begin()` with fix 3's panel. "Start a new game?" / "Your saved adventure will be replaced." Cancel (white, focused) and "Start new game" (pink). Play the start sound only after yes. Test: Cancel keeps the save byte for byte.

### B. What Sakura missed

1. **Tutorial end card** (`.tutorial-result`). "Practice again" is unreadable: dark on navy. Use `--arc-stage`, the shared heading, a white and a pink pill. **Required.**
2. **Notices** (`.toast`) are navy with a cyan line and cover the footer buttons. Use the paper version from `battle-hud.css` line 400 everywhere. On menu screens show it under the header.
3. **Last studio step at 667×375 and 320:** "← Previous" and "Enter The World →" spill out of their buttons. Show "←" alone there, with `aria-label="Previous"`, and use 12 px text.
4. At 320 the studio's small top line runs off the screen: hide it. Hide the "1 / 1" count, which wraps.
5. The sound button sits on top of panels. Hide it while a `.menu-panel` is open.

Install guide, loading card, songs and skins look right. I did not see the start-up error screen.

### C. Cheap wins

- **Town stills: yes.** I captured all six at 547×1189 and 1200×552, quality 60: 21–61 KB each. Five new towns add about 360 KB, but a visit loads one file. Limit: 65 KB each. Hide the menu, load `town:n`, wait, capture. A tiny script in the `index.html` head reads `lastInn` and sets `data-town` and the preload; bad data means town 0. The corner tag names that town.
- **Double tap.** In `arrive()` and when Theatre opens, ignore a pointer click within 350 ms and 24 px of the last one. 250 ms is too short. Not for keys or studio steps.
- **Builder:** swatches at least 32 px, pills at least 36 px, only if the preview stays whole at 667×375.
- **World pictures:** no cast sprites exist yet for the sixteen borrowed worlds. Keep the class art.
- Remove `.cardlist`.

### D. Do not touch

Title layout, picture wall, settings colours, boombox, Vs Guide, install guide, loading card, battle screens, save format. Loosen no test.

## 11. Sasuke's second pass

### Done

- **A, all seven.** The typing screen is on the menu stage with white cards in each world's colours; at 320 wide nothing passes the edge, and at 667×190 the field, Done and Close share one row with a whole result under them. Full details is paper. `menuPanel` gives both Full details and the new-game question the keyboard. The look sprites fit at 667×375, 360×640 and 320×568. Reduced motion holds. A picked world puts the focus on the next-fighter arrow. Cancel keeps the save byte for byte.
- **B, all five.** The practice end card, paper notices under the header on the menu screens, the last studio step, the small top line at 320, and no sound button over a panel.
- **C.** A still for each town, checked against the live title in both shapes; the page head picks it before the first paint and the corner tag names the town. The double-tap guard. Colours at least 34 px and pills 36 px in the builder. `.cardlist` is gone.
- **Also mended:** "Design your …" was cut off at 320; the class names on either side ran under the middle one there; the look tags touched each other; the footer buttons are 44 px high. The landing test waits for the camera to settle, then checks the same exact numbers.

### Pushed back

- **Notices change only on the menu screens.** `.toast` is also used all over the world and in battle, and the in-world menu is locked.
- **The stills hide the people.** In the first captures they stood still, then jumped when the live town faded in. Willowmere's two pictures are the ones from the first pass; the wide one is 73 KB, over the 65 KB limit.
- **The double-tap guard leaves Back alone.** Two quick taps on Back can well mean two steps back. Theatre and the panels have the guard too.
- **`.cardlist` was still used** by the Crown Rifts panel, which kept only its zero margin. That is now on the panel, so it looks the same.
- **Pills are 32 px, not 36, on upright phones under 700 high.** At 36 the fighter in the preview gets too small.
- **Reduced motion uses `!important`,** not a longer selector: the hop under a mouse pointer also got past the old rule.

### Still weak

- Not tried on a real phone, with its real keyboard.
- The wide stills of Sunscar and Rimehold are squeezed hard to stay under 65 KB, and look a little soft until the live town fades in.
- On a phone 667 wide the builder shows about eight hair styles before you scroll.
- The sixteen worlds without art of their own still borrow class art.

Added after this pass: the title camera stays on the party for the first seven seconds after the live town appears. On a slow start it could cut to a villager at once, away from what the still shows. That was the real cause of the unsteady landing test, not easing, so the test now lets go of the villager and needs no wait. The builder tabs share their row by the length of the word, so "Weapon" has the same margin as the others.

## 12. Sakura's second review

**Score: 97 / 100. Verdict: passed.** Nothing left blocks 95 and no cap applies. The seven required fixes are all done. The leftovers are small, and most are a line or two of work.

Picture: [the two leftovers you can see most easily](menus/05-small-leftovers.jpg).

### Score

| Line | First | Now | Why |
|---|---|---|---|
| One arcade world | 15 | 19 / 20 | Typing, Full details, the new-game question, notices and the tutorial end card now belong with the rest. No navy screen is left on the path. One point off: with Theatre open from Settings, the corner sound button still shines on the dimmed screen, while the other panels hide it. |
| First impression | 14 | 15 / 15 | All six towns open on their own picture, upright and on its side. I laid each still beside the first live frame: the view is the same and only the people appear. |
| Create Your Fighter, Choose Your Look | 14 | 15 / 15 | The three class sprites and both arrows are whole at 667×375, 568×320, 360×640 and 320×568. The boombox is untouched. |
| Settings | 12 | 12 / 12 | Still right. Seven fast taps on one tile gave seven steps. |
| Select a Universe | 11 | 11 / 12 | One point off, for a new reason: Solo Leveling and Soul Eater stand side by side with what looks like the same hooded grey knight. |
| Navigation | 8 | 10 / 10 | Tab stays inside panels, Escape closes them and the focus goes back to the button. Picking a world leaves the focus on the next-fighter arrow. |
| Arcade feel | 7 | 8 / 8 | With reduced motion on, nothing rises or hops. Only the soft change of a button's shadow is left. |
| Fit and solidity | 7 | 7 / 8 | One point off: on the tutorial end card, the arrow of "Enter the world →" drops to a line of its own at 390, 393, 402 and 412 wide, which is most phones. "Next: Starting trait →" does the same at 667×375, 568×320 and 320×568. |

### The checks

- **Seven fixes and Naruto's finds:** seen at all six sizes. The typing screen shows a whole result with the keyboard up at 667×190, and three at 402×480. Cancel on the new-game question kept the save exactly as it was, at every size.
- **Towns:** one picture is loaded per visit. The tag names the right town. A save that can't be read, or a town number that doesn't exist, gives Willowmere.
- **Double-tap guard:** it never took a tap I meant. I tried fast tiles, Done then New Game after 50 to 800 ms, three quick Backs, Theatre, two quick Nexts, five quick arrows and three quick Enters. All counted.
- **Shared parts against origin/main:** notices in the world and in battle have the same place, size and look. The Vs Guide markup is the same. The boombox has the same size and styles, apart from values that move while it plays. The in-world options menu looks the same.
- **New and returning player:** install steps, opening film, sprite, name, world, reload and Continue all worked, with no page errors. After losing its graphics the title showed the still and then came back to life.
- **Tests:** all 43 `tools/test_*.js` and 17 browser tests pass, and so does the simulator. They include the menu set, the text overlay, the combat tutorial, the loading card and the One Piece areas.
- **Were tests weakened?** No. The loading-card test now presses the new panel's button, not the browser's box. The title-picture test lets go of the camera before its shot. The rest are extra checks.

### The sixteen borrowed worlds

They should not cost a point. No such art exists, original art is a rule, and names and colours tell the worlds apart. Two neighbours that look like the same person is different. That can be fixed with art the game has.

### What remains

**Required:** nothing.

**Worth doing before the merge (minutes):**

1. `js/game.js finishPractice` and the studio's Next button: keep the arrow with the last word. Done when no arrow stands alone from 320 to 430 wide and at 667×375.
2. Theatre: hide the sound button while it is open, as in the other panels.
3. `js/data.js UNIVERSE_SELECT`: give Solo Leveling or Soul Eater a clearly different sprite.

**Optional:**

- At 320 wide, "Weapon" on the last builder tab sits 1 px from both edges. It is 3 px at 360.
- The Back arrow is thinner on Choose Your Look, Settings and Select a Universe than in the studio and builder.
- A save that can be read but has no fighters in it leaves the title without buttons. Normal play can't make one, and origin/main fails too. A fallback to New Game would be kinder.

### Not tested

A real phone (the arrow may wrap a little differently there), real keyboards on iPhone and Android, sound by ear, slow networks, a screen reader, and campaign browser tests outside the menus.

**After the review:** the three small items above are done. The arrows stay with their words, Theatre hides the sound button, and Soul Eater has its own face (the Nightmare's purple skull).

**Found by the full test run, missed by both reviews:** the town still put `data-town` on the page itself, the label the Waystone list listens to, so with that list open a tap anywhere could travel. It is `data-home-town` now, and `test_towns` checks it.
