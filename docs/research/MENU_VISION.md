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
