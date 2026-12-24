# Shakespeare review, revision 4

Shakespeare, 2026-12-24. Independent grade of Nolan’s revision 4. I did not rewrite the story. I did not edit Nolan’s, Plato’s, or the earlier reviews. I did not change game code. I did not commit.

Graded pages: [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md), [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md), [`13_NOLAN_REVISION4.md`](13_NOLAN_REVISION4.md). Checked against [`12_PLATO_REVISION4_BRIEF.md`](12_PLATO_REVISION4_BRIEF.md), the 93 grade in [`11_SHAKESPEARE_REVIEW.md`](11_SHAKESPEARE_REVIEW.md), draft 3 only where a cut had to be confirmed, `js/town_life.js`, `js/world_quests.js` `wq-seen`, `js/universe_progression.js` `PORTAL_LEVEL`, `js/data.js` `RECRUITS` / `CLASSES` / `FOCUS_RULES` / `RESOLVE_RULES` / `UNBOUND.traitLevel`, `js/game.js` (`talkStep`, `questNpc`, `playBeat`, `arriveInTown`, `arriveInUniverse`), and `js/explore.js` talk path and `load` / `onArrive`.

Pass mark: 95. This draft is at it.

---

## Scores

| Category | Weight | Score |
|---|---|---|
| Drama | 20 | **20** |
| Cohesion | 20 | **18** |
| Pacing | 20 | **19** |
| Initial draw | 15 | **15** |
| Characters | 25 | **24** |
| **Overall** | **100** | **96** |

Arithmetic: 20 + 18 + 19 + 15 + 24 = **96 / 100**.

**Verdict: PASS**

No hard-fail cap. The overall stays the sum. I did not raise the score to end the loop. Four points remain lost, each named below.

---

## Hard fails

| Check | Result |
|---|---|
| Pass that opens, or a locked region order | Clear. `03` §3 and `04` §1 keep any-order roads. Onward lines stay shipped and still vanish when that region is already beaten. |
| New dialogue for a famous card character | Clear. `03` §2 and `04` §6 refuse voiced summons and famous card casts. Recruits with universe tags remain this game’s people (`js/data.js` `RECRUITS` lines 652–662). |
| Battle-rule change | Clear. `03` §2 leaves Focus, Resolve, summons, and FAB menus as shipped. `FOCUS_RULES` and `RESOLVE_RULES` in `js/data.js` lines 22–24 are unchanged by this plan. |
| Killing a recruit | Clear. `03` §7: none kills. |
| Replacing the shipped ending | Clear. `03` §10 and `04` §1 keep Lys’s ending word for word. |
| Dialogue that plays during Focus | Clear. Notices are later-visit beats or later talk after a fight, not a line on the Focus turn (`04` §2). |
| Quest step names a person or place that does not exist, or a talk id the shipped `talkStep` cannot open | Clear. Hearers are outdoor ids `talkStep` already accepts (`js/game.js` lines 3044–3045): Pip `t0n2`, Ilya `t1n1`, Liv `t2n3` (`js/world.js` `TOWNS` and `addTownsfolk` line 1301). No `int:` talk step. Pulse Club exists in Neon Harbor (`js/town_layouts.js` line 175). |

---

## What works

The shipped spine is still quoted unchanged (`04` §1). Holt still writes the name down. Lys still asks for an ending the towns have already accepted.

Revision 4 writes the later-visit rule the 93 grade asked for. A later-visit beat plays only when the prior key was already set at the start of this walk. It does not join the `playBeat` chain on the visit that plays Holt or `after:N`. One later-visit beat per later walk. No save bump (`04` Playback rule; `03` §12). Shipped `nextBeat` cannot see that start-of-walk test today: `holds` knows only `cleared`, `quest`, and `finished` (`js/town_life.js` lines 12–20); `nextBeat` skips a beat whose own key is set (`js/town_life.js` lines 186–191); `playBeat` writes the current key before the lines show, then asks again (`js/game.js` lines 3479–3484). The plan names that missing condition, and names the snapshot of `ws.keys` at the start of `arriveInTown`. Beat keys already in `ws.keys` can carry the test. Saves stay v23 (`js/game.js` lines 534, 708).

Willowmere care, sit, cost, notice, and portal, and Starfall cost and notice, are later-visit beats on `town:0` and `town:5`. The house door is not required (`04` lines 8–9, 193–209, 295–326, 334–337, 385–388, 414–422, 462–470, 521–535). Draft 3 still hung those lines indoors (`04_NOLAN_DIALOGUE_DRAFT3.md` lines 141, 151, 222–230, 249, 310). That cut landed.

Ilya, Liv, Kiko, and Hester now have a reaction rule. After the clear, the shipped reaction plays on the first ordinary talk. `beat:reacted:<id>` marks that hearing. The later line plays on the next talk, marked by its own beat key. Cost then notice play on successive talks. After the last later line, the reaction may return (`04` Reaction rule). `beat:reacted:t1n1` is still a `beat:<id>` mark. Shipped `beatKey` is `` `beat:${id}` `` (`js/town_life.js` line 184). No save bump.

The named restages are cut. Hobb’s later win keeps the latch and does not report the miller’s cart (`04` lines 480–483). Liv’s cost is wet boots; the notice keeps sideways snow and ice underfoot; the snowman stays retired (`04` lines 352–361, 433–441). Lettie’s cost is the lane lamp; Kaede’s cuff sits on the sill (`04` lines 334–342, 563–567). Maren’s cleared offer opens on carts coming through. Tove’s opens on the lake able to speak. Morne’s opens on a quieter lane (`04` lines 668, 733, 793). Draft 3 still opened those offers on the ribbon, the drip, and the stopped wind (`04_NOLAN_DIALOGUE_DRAFT3.md` lines 547, 611, 669).

The six costs no longer close on one night sentence. Lettie closes a shutter. Ilya sets a dry pot on the shelf. Liv lets a worry finish. Kiko does not keep a second watched night waiting. Hester lets a supper and its waiting end. Cass files the spare slate and points at Lys (`04` lines 342, 350, 359, 370, 381, 392). Draft 3 still closed five costs on “a night can too” (`04_NOLAN_DIALOGUE_DRAFT3.md` lines 253, 259, 265, 273, 281).

Ilya, Liv, Hester, and Cass no longer share “You stopped in that fight. Then you stood. Something answered.” Each keeps a local image and its own stand (`04` lines 424–431, 433–441, 452–460, 462–470). Hobb and Kiko still vary the stop.

Portal facts match the files. `AVUniverseProgression.PORTAL_LEVEL` is `D.UNBOUND.traitLevel` (`js/universe_progression.js` line 5). `UNBOUND.traitLevel` is 6 (`js/data.js` line 13). A universe visit is `wq-seen:<universe>` (`js/world_quests.js` line 117), written by `arriveInUniverse` (`js/game.js` lines 3497–3500). The plan names both (`04` lines 47–51; `03` §5).

Quizzes stay gone. Later ordinary talks stay off busy givers. Talk ids can open. Open and cleared offers exist. Bosses stay silent. I do not deduct for boss silence.

---

## Revision 3 deductions: fixed or still open

| Revision 3 deduction | Status |
|---|---|
| Willowmere and Starfall hang the default later walk indoors | Fixed as a door. Those default lines are later-visit beats on the town walk (`04` lines 193–209). Remaining playback holes are new, and counted below. |
| Cleared reactions never expire, and “next talk” never comes | Fixed. The reaction rule writes `beat:reacted:<id>` and plays cost then notice on the next talks (`04` Reaction rule). |
| Hobb miller cart, Liv snowman chair, Lettie sleeve, cleared offer greetings | Fixed. Draft 3 still had those lines. Revision 4 cut them. |
| Five costs close on the same night sentence | Fixed. Each last sentence is that person’s. |
| Four notices share one report | Fixed. Each of those four keeps its own stand. |
| Care sits behind Hobb’s unlabeled door | Fixed as a door. Care is a later-visit beat after Holt. The remaining sit-down miss is new, and counted under Characters. |
| Plaza cost and notice in Sunscar, Rimehold, Neon Harbor, Gloamhaven | Still the path. Now with the reaction rule written. |

---

## Drama — 20 / 20

The question is still Lys’s, and it is still worth carrying (`03` §1). After each boss the payment chain still says who paid (`03` §4; shipped `after:N` in `js/town_life.js`). A later walk still asks one person to let one private habit end. Each last sentence now belongs to that speaker. The six optional turns still ask a person to live with an answer the clues already showed.

I do not deduct again for the night refrain. That revision 3 loss is repaired.

---

## Cohesion — 18 / 20

Any-order arrivals still work. Shipped lines still win as a fact rule (`03` §11). Open and cleared offers exist. Talk ids can open. Named spends stay unused: Ebbe, Pip’s unmarked parcel as the puzzle, Nadia’s cloth, Blue Hat, Ashling’s knocks, Ara’s request that a light be left, Brynja’s drip. The 93 restages are gone. Plaza later lines wait until the shipped reaction has played once.

Deductions:

- **−1.** Ilya’s new cost restages the clear she can already speak. After Ignis, Ilya’s shipped reaction is: “This will be the last glaze that ever comes out of those fires. I’ve put a bowl of it aside for the shelf.” (`js/town_life.js` line 43). Revision 4’s cost now ends: “I’ll set the dry pot on the shelf. A glaze can be the last one.” (`04` lines 348–350). Draft 3’s cost did not spend that last glaze or that shelf (`04_NOLAN_DIALOGUE_DRAFT3.md` lines 256–259). The 93 restage list did not include this line. The rewrite of the refrain created it. Shipped lines still win. The new cost then says the same last glaze again.
- **−1.** The later-visit rule names a snapshot at `arriveInTown`, and does not say a later walk is a walk in from the world. `load` sets `from` to the previous map id (`js/explore.js` lines 543–545). `onArrive` always calls `arriveInTown` (`js/explore.js` line 595; `js/game.js` lines 3635–3636). Returning from a house or a shop therefore calls `arriveInTown` with `from` set to that interior. Shipped Holt arrival already refuses to play unless `from === 'world'` (`js/game.js` line 3492). The plan’s test is: prior key already set at the start of this `arriveInTown` (`04` lines 29–32). After Holt, `beat:arrive:0` is already set. Opening any door and stepping back onto the plaza meets that test. The same trap sits after `after:N`. The plan forbids a chain inside `playBeat`. It does not forbid this second `arriveInTown` on the same visit. First Willowmere walk is then no longer sure to stay Holt alone.

I do not deduct again for house doors, starving reactions, or the named revision 3 restages. Those losses are repaired.

Hobb on the plaza is judged under Continuity. The plan is clear enough that a default player can hear the care beat on walk-in. I do not take a third Cohesion point for the missing plaza body.

---

## Pacing — 19 / 20

Holt plays alone on the first Willowmere walk, if the player stays on the plaza and leaves by a road. The shipped after-beat can play alone on the first walk home. One later-visit beat per later walk is named. Later ordinary talks do not join `nextBeat`. Quizzes stay gone. Willowmere and Starfall no longer ask for a house search.

Deduction:

- **−1.** Willowmere’s later-visit order puts care and sit ahead of the default cost (`04` lines 196–201). A default new player hears Holt, walks north, and comes home to `after:0`. Care has not played. On the next later walk, care’s `when` holds, and sit and cost are still waiting. That walk hears Hobb’s care, not Lettie’s cost. Sit is the walk after that. Cost is the third later walk. Notice is the fourth. `04` line 203 says a default later walk into Willowmere after Gorran can hear Lettie’s cost and Hobb’s notice, one later walk each. The order above that sentence does not allow it unless care and sit already played. Starfall’s order is cost then notice, and does not have this queue (`04` lines 205–208).

I do not deduct again for the house search. That revision 3 pacing loss is repaired. The house-exit hole is counted once, under Cohesion.

---

## Initial draw — 15 / 15

Holt’s shipped arrival still makes a new player care. The first plaza walk stays Holt alone. On a later walk into Willowmere, after `arrive:0` has already played, a later-visit beat carries Hobb’s care. The house door is not required. The line never speaks seven or eleven. It does not wait on Wren (`04` `later:care:0`; `03` §6).

That is this fighter’s reason: come back, and Hobb will learn how you take a loaf. A default player can hear it by leaving Willowmere and walking back in. Draft 3 still required Hobb’s indoor talk (`04_NOLAN_DIALOGUE_DRAFT3.md` lines 222–230). That path is cut.

I do not deduct again for the unlabeled door. That revision 3 loss is repaired.

---

## Characters — 24 / 25

Holt, Rhea, Brynja, Juno, Ode, and Lys stay in their shipped voices. Sefu’s offers keep the camp-stone grain. Tove’s promise is still a fisher’s word. Tam’s club step still uses the club he already names. Maren’s turn-in still leaves the stool. Recruits still do a small thing that is not the blurb. Fallbacks do not copy a shipped reaction. The four rewritten notices now sound like Ilya, Liv, Hester, and Cass.

Boss silence stays. I do not deduct for it. Class clauses stay one optional line each. I do not deduct them for being short.

Deduction:

- **−1.** Hobb’s sit-down still speaks as if the north road has not been walked. “Eat before you go north. The bread’s resting, but there’s a heel with your name on it, near enough.” (`04` lines 325–326). Sit plays after care, one later-visit beat per walk (`04` lines 197–198). A default player who goes north after Holt hears care only after `after:0`. Sit is the following later walk. By then Gorran is beaten, and Holt has already said the name stays on the page till the fighter is home. Draft 3’s sit asked the player to sit in the kitchen (`04_NOLAN_DIALOGUE_DRAFT3.md` line 243). The town-walk rewrite kept “before you go north” and put that beat on a queue that a default player reaches after the fight.

I do not deduct again for the four matching notices. That revision 3 loss is repaired.

---

## Continuity checks

### Townspeople and ids

| Plan name | Shipped id | Lives? | Ordinary chat can reach? | `talkStep` can open? |
|---|---|---|---|---|
| Hobb | `int:0:house0res` | Yes | Indoor later win and Tessa fallback only. Care, sit, and notice are later-visit beats. | No. |
| Lettie | `int:0:house1res` | Yes | Kaede fallback only. Cost and portal are later-visit beats. | No. |
| Scholar Ilya | `t1n1` | Yes | Yes. Not a shipped giver. | Yes. Hearer for *The Moved Stone*. |
| Yusra | `int:1:house0res` | Yes | Yes, indoors. | No. |
| Liv | `t2n3` | Yes | Yes. Not a giver. | Yes. Hearer for *The First Fish*. |
| Oda | `int:2:house0res` | Yes | Yes, indoors. | No. |
| Scholar Arvid | `t2n4` | Yes | After *One Bowl Too Many* talk is done. Plan writes the wait. | Yes. |
| Vendor Kiko | `t3n1` | Yes | After *The Empty Shift* talk is done. Plan writes the wait. | Yes. |
| Grandpa Sook | `int:3:house1res` | Yes | Yes, indoors. | No. |
| Old Hester | `t4n4` | Yes | After *Still Here* talk is done. Plan writes the wait. | Yes. |
| Nan Tully | `int:4:house1res` | Yes | Yes, indoors. | No. |
| Mr. Pell | `int:4:house0res` | Yes | Yes, indoors. Fallback only. | No. |
| Cass | `int:5:house1res` | Yes | Seren fallback only. Cost and notice are later-visit beats. | No. |
| Brother Ansel | `int:5:house0res` | Yes | Yes, indoors. | No. |
| Pip | `t0n2` | Yes | No later ordinary line. Hearer talk can play because `talkStep` runs first. | Yes. |
| Maren | `t0n4` | Yes | No later ordinary line while jobs can open. | Yes. Giver key `maren`. |
| Old Sefu | `t1n3` | Yes | New giver. *Nine Wells* talk wins if open. | Yes. |
| Fisher Tove | `t2n0` | Yes | No later ordinary line. | Yes. Giver key `tove`. |
| Tam | `t3n4` | Yes | New giver. No later ordinary line. | Yes. |
| Guard Morne | `t4n2` | Yes | New giver. Ode is not a talk target. | Yes. |
| Sentinel Ara | `t5n2` | Yes | New giver. | Yes. |

### Named checks this grade was asked to make

| Check | Result |
|---|---|
| Later-visit playback: prior key already set at the start of the walk | Written. `04` lines 29–35. |
| No chain after Holt or after `after:N` | Written for the `playBeat` chain. Not written for a house or shop return that calls `arriveInTown` again. Counted under Cohesion. |
| One later-visit beat per later walk | Written. `04` lines 34, 193–209. |
| Can `nextBeat` see that condition today? | No. `holds` does not read `beat:` keys. `playBeat` writes the current key, then asks again. The plan names that missing condition and the snapshot. Implementable without a save bump. |
| Reaction rule for Ilya, Liv, Kiko, Hester | Written. First ordinary talk after the clear is the shipped reaction. Later lines follow. Quest talk steps do not count as that first ordinary talk. |
| `beat:reacted` keys still beat keys, no save bump | Yes. `beat:reacted:t1n1` matches `beatKey`. Save stays v23. |
| Willowmere and Starfall default lines hearable on the town walk | Yes, as later-visit beats, if the implementer follows the walk-in rule. House door not required. |
| Care path after Holt | Later-visit beat, voice Hobb, map `town:0`. Not Wren. Not a house door. A later walk after Holt can hear it. |
| Restages: miller cart, snowman chair, coat hook, cleared offer greetings | Cut. Confirmed against draft 3 and the shipped reactions. |
| Six cost endings still one refrain? | No. The six last sentences differ. |
| Notices still share one report? | No. The old stand sentence is gone from Ilya, Liv, Hester, and Cass. |
| Portal mark | `PORTAL_LEVEL` is 6. Visit mark is `wq-seen:<universe>`. Plan matches the files. |
| Hobb’s care on a town walk | See the next note. |

### Hobb’s care on a town walk

Hobb is a house resident: `int:0:house0res` (`js/town_life.js` line 106; `js/world.js` line 1718). Willowmere’s outdoor townsfolk are Bram, Wren, Pip, Holt, and Maren (`js/world.js` `TOWNS` lines 56–61). The plaza has no Hobb.

A later-visit beat voiced by Hobb is a staging the shipped town does not yet have. Shipped town beats voice people who stand on that plaza, Holt first (`js/town_life.js` lines 131–133). `playBeat` speaks `beat.voice` on walk-in (`js/game.js` lines 3482–3485). `say` with `skip` still looks up a portrait only among NPCs on the current map (`js/explore.js` lines 1332–1340). A Hobb beat on `town:0` would show the name and the lines. It would not find Hobb to stand beside them.

Does the plan say that clearly? In part. `04` line 216 says Hobb’s indoor later talk is a different list, and that care, sit, and notice are later-visit beats. Care’s block says voice Hobb, map `town:0`, house door not required (`04` lines 295–310). The plan does not say, on that block, that Hobb is not an outdoor NPC, or that the shipped plaza will not show him. `03` §6 says the town walk hears the beat.

Can a default player hear it? Yes, if the later-visit beat is implemented as specified. Walk-in playback does not need the house door, and does not need ordinary chat. The hearability miss from revision 3 is repaired. The unstaged body is a presentation gap. I did not deduct a further point for it, because the line can still be heard.

### Later talks and `questNpc`

Talk calls `onQuestNpc` (`js/explore.js` line 1311; `js/game.js` line 3605). `talkStep` runs first. Then `npc.quest`. Ordinary `linesFor` runs only when `questNpc` returns false.

Ilya, Liv, Kiko, and Hester are not busy givers. Their later lines now wait on `beat:reacted:<id>`. Indoor wins and fallbacks stay skippable later talk. That is allowed.

### Repeated puzzles against shipped quests and reactions

| New thread or line | Existing puzzle or punchline | Result |
|---|---|---|
| *The Other Price* | *The Unmarked Parcel*, *The Wax Seal*, Lettie’s coats, Bram’s fifth sack | Clear of those spends. |
| *The Moved Stone* | Nadia’s cloth, *The Ninth Well*, a shoe | Clear. |
| *The First Fish* | Ebbe, the lamp, the drip as the puzzle, the scarf, the hut | Clear. Cleared offer no longer opens on the drip. |
| *The Club Step* | Blue Hat, Desmond, crane log, tide duty, Moss’s tide step | Clear. |
| *Who Filled the Light* | Three knocks, diggers’ call, Pell, tool shed, eleven names, Ode’s hill lantern | Clear. Cleared offer no longer opens on the stopped wind. |
| *Down From the Gate* | Ara’s leave-a-light request, pilgrim lunch, two clocks, Dov’s button, Monday charts | Clear. |
| `later:win:0` | Hobb’s cleared miller cart | Fixed. Latch only. |
| `later:cost:2` | Liv’s cleared snowman chair | Fixed. Wet boots. |
| Lettie cost and Kaede fallback | Lettie’s cleared coats and the hook | Fixed. Lamp, and a cuff on the sill. |
| `later:cost:1` | Ilya’s cleared last glaze and shelf | New clash. Counted under Cohesion. |
| Maren cleared offer | Blue-cloth wagon and eleven weeks of ribbon | Fixed. Opens on carts coming through. |

### Open and cleared offers

Each of the six writes both offers. Cleared offers name that the carts, dunes, lake, set, lane, or view have changed. None claims the dead boss still rules. Maren, Tove, and Morne no longer open on the shipped cleared punchlines.

### Quiz collisions and giver walk-ups

Pip `t0n2`, Ilya `t1n1`, and Liv `t2n3` remain the hearers. Sefu still yields to *Nine Wells*. No `int:` talk step. Clear.

---

## Battle-language check

Rules stay shipped. House lines still teach the numbers: Wren on Ultimate 80 and Focus, Pip on Blitz, Pell and Hester on Resolve (`js/world.js` `TOWNS`; `js/town_life.js` residents). The new pages do not repeat those numbers. Good.

| Battle word | In a line a default player hears? |
|---|---|
| Focus | Only as the stop in each town notice. The word Focus is not used. Not during Focus. |
| Resolve | Same notices: the fighter stood. DEF is not named. |
| Blitz | Assassin clause only: “You spent the last of the quiet.” Optional. |
| Classes | Default notice works for all ten (`js/data.js` `CLASSES`). Optional clauses for all ten, on the notice only. |
| Summons | Same notices: something answered, and that town felt it. True if no summon was called. No card named. Recruits stay people. |
| Party of three | Recruits speak once if owned; fallback if not. Roster flavor, on later talk. |

Willowmere and Starfall notices are later-visit beats on the town walk. Plaza notices wait until the shipped reaction has played once, then play after the cost. A default player who returns to the town of the fight can hear stop, stood, and answered, once the later-visit queue in Willowmere has passed care and sit.

---

## What still keeps it from 100

The pass mark is 95. These four losses are why the draft is 96, not 100. I am not asking for a revision in order to pass. A later hand that wants the remaining points would:

1. Stop Ilya’s cost from putting a last glaze on the shelf her cleared line already used (`04` lines 348–350; `js/town_life.js` line 43).
2. Say that a later-visit walk is a walk into town from the world, and that returning from a house or shop is not that walk (`js/game.js` lines 3492, 3635–3636; `js/explore.js` lines 543–545, 595).
3. Let a default Willowmere walk after Gorran hear the cost and the notice without first spending two later walks on care and sit, or stop `04` line 203 from claiming that it already can.
4. Keep Hobb’s sit-down from saying “before you go north” on a walk the default player reaches after Gorran (`04` lines 197–198, 325–326).

---

## Verdict

**96 / 100. PASS.**

Revision 4 put Willowmere and Starfall’s default later lines on the town walk, wrote the start-of-walk test `nextBeat` does not have today, wrote the reaction rule, cut the named restages, broke the night refrain, and gave the four notices their own stands. Hobb’s care can be heard on a later Willowmere walk without a house door. The remaining losses are Ilya’s restaged last glaze, a later-visit test that still treats a house exit as a new walk, a Willowmere queue that delays the default cost, and a sit-down that still says to eat before the north road. The pass mark is 95. This draft clears it.
