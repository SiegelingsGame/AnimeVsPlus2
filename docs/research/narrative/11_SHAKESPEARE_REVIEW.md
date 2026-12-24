# Shakespeare review, revision 3

Shakespeare, 2026-12-24. Independent grade of Nolan’s revision 3. I did not rewrite the story. I did not edit Nolan’s, Plato’s, or the earlier reviews. I did not change game code. I did not commit.

Graded pages: [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md), [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md), [`10_NOLAN_REVISION3.md`](10_NOLAN_REVISION3.md). Checked against [`09_PLATO_REVISION3_BRIEF.md`](09_PLATO_REVISION3_BRIEF.md), the 85 grade in [`08_SHAKESPEARE_REVIEW.md`](08_SHAKESPEARE_REVIEW.md), draft 2 only where a cut had to be confirmed, `js/town_life.js`, `js/town_quests.js`, `js/willowmere_quests.js`, `js/world.js` `TOWNS` and house residents, `js/data.js` `RECRUITS` / `CLASSES` / `FOCUS_RULES` / `RESOLVE_RULES`, and `js/game.js` (`talkStep`, `questNpc`, `playBeat`). Talk path checked in `js/explore.js` line 1311.

Pass mark: 95. This draft is below it.

---

## Scores

| Category | Weight | Score |
|---|---|---|
| Drama | 20 | **19** |
| Cohesion | 20 | **17** |
| Pacing | 20 | **19** |
| Initial draw | 15 | **14** |
| Characters | 25 | **24** |
| **Overall** | **100** | **93** |

Arithmetic: 19 + 17 + 19 + 14 + 24 = **93 / 100**.

**Verdict: REVISE**

No hard-fail cap. The overall stays the sum.

---

## Hard fails

| Check | Result |
|---|---|
| Pass that opens, or a locked region order | Clear. `03` §3 and `04` §1 keep any-order roads. Onward lines stay shipped and still vanish when that region is already beaten. |
| New dialogue for a famous card character | Clear. `03` §2 and `04` §6 refuse voiced summons and famous card casts. Recruits with universe tags remain this game’s people (`js/data.js` `RECRUITS`). |
| Battle-rule change | Clear. `03` §2 leaves Focus, Resolve, summons, and FAB menus as shipped. `FOCUS_RULES` and `RESOLVE_RULES` in `js/data.js` are unchanged by this plan. |
| Killing a recruit | Clear. `03` §7: none kills. |
| Replacing the shipped ending | Clear. `03` §10 and `04` §1 keep Lys’s ending word for word. |
| Dialogue that plays during Focus | Clear. Notices are LATER TALK after a fight, not a line on the Focus turn (`04` §2). |
| Quest step names a person or place that does not exist, or a talk id the shipped `talkStep` cannot open | Clear. Hearers are outdoor ids `talkStep` already accepts (`js/game.js` lines 3044–3045): Pip `t0n2`, Ilya `t1n1`, Liv `t2n3` (`js/world.js` `TOWNS`). No `int:` talk step. Pulse Club exists in Neon Harbor (`js/town_layouts.js` line 175). DJ Nyx is a shipped club resident (`js/world.js` line 1698); the new quest does not make her a talk target. Indoor later talks are ordinary chat, not quest talk steps. They are scored below. They are not this cap. |

---

## What works

The shipped spine is still quoted unchanged (`04` §1). Holt still writes the name down. Lys still asks for an ending the towns have already accepted.

Later talks now name the shipped talk order (`04` lines 7–11). Ordinary chat runs only when `questNpc` returns false (`js/explore.js` 1311–1314; `js/game.js` 3229–3238). The speakers chosen for later ordinary lines are people that path can reach:

- Indoor residents fail `talkStep`’s `/^(t\d|wq:)/` test and have no `npc.quest` (`js/game.js` 3045; `js/world.js` 1718): Hobb, Lettie, Yusra, Oda, Grandpa Sook, Pell, Nan Tully, Ansel, Cass (`js/town_life.js` 106–117).
- Outdoor non-givers: Ilya `t1n1`, Liv `t2n3`.
- Outdoor non-givers whose shipped talk step is written to win: Kiko `t3n1` after *The Empty Shift*, Hester `t4n4` after *Still Here*, Arvid `t2n4` after *One Bowl Too Many* (`js/town_quests.js` lines 97, 138, 83).

Busy givers carry no later ordinary line. Tam, Morne, Ara, Sefu, and Maren give the new quests, so later talks moved off them (`04` line 11; `10`).

One later line per talk is specified, and visit order is named for every speaker who has more than one line (`04` lines 9 and 135–218).

The quiz is gone. Draft 2 still marked a middle **Right** option (`04_NOLAN_DIALOGUE_DRAFT2.md` line 358). Revision 3 lets the clues show the answer. A hearer, where used, restates it. The giver lives with it at turn-in (`04` §5). That is better than a quiz. It is also shorter.

Each town of a fight now has a private cost and a stop / stood / answered notice, in a speaker’s grain, true if no summon was called (`03` §2–3; `04` §2). The words Focus, Resolve, DEF, and summon do not appear in a played line.

Named revision 2 clashes are repaired:

- Moss stays on the step he is still sitting on. Neon Harbor’s later win is Grandpa Sook and a whole song (`04` `later:win:3`; `js/town_life.js` line 73).
- Arvid’s later win keeps the yeti wall as a wall to keep the town out. The mitten sits beside that news (`04` `later:win:2`; `js/town_life.js` line 61).
- Dov does not walk the pilgrim steps. Starfall’s later win is Ansel putting the chalk down (`04` `later:win:5`; `js/town_life.js` line 92).
- Ara leaves the gate-post and walks the inner court (`04` *Down From the Gate*).
- Ode’s quest no longer reveals a hill lantern. The new object is an after-work card and a doorstep tin (`04` *Who Filled the Light*; Ode’s idle line, `js/world.js` line 85).

Sefu, Juno, and Nim are no longer second quizzes. *The Moved Stone* writes that *Nine Wells* wins on `t1n3` if that shipped talk is open (`04` §5; `js/town_quests.js` line 43). Maren reuses giver key `maren`. Tove reuses `tove` (`js/world.js` lines 1136–1138).

Offers open in `TOWNS` grain: Maren’s blue-cloth wagon, Sefu’s camp stone, Tove’s lake crack, Tam’s Pulse Club bass, Morne’s rift wind (`js/world.js` lines 61, 67, 71, 82, 87; `04` §5). Garrow no longer asks about quay cats. Vex’s fallback is a warm sweet and a dry high path. Seren’s owned line opens on the watch (`04` §4; blurbs in `js/data.js` 658–661).

Care no longer sits on Wren. The when-clause no longer mentions her buckets line (`04` `later:care:0`). Portal sentence is one line, no lecture (`04` §3).

Holt stays alone on the first Willowmere walk. The shipped after-beat stays alone on the first walk home. Later talks are not on the list `nextBeat` walks (`js/game.js` lines 3483–3484; `js/town_life.js` lines 186–191). Save impact stays on `beat:<id>` keys, no v24 (`03` §12). Bosses stay silent. I do not deduct for boss silence.

---

## Revision 2 deductions: fixed or still open

| Revision 2 deduction | Status |
|---|---|
| Six threads still deliver as two clues and a middle quiz | Fixed as a quiz. The replacement is scored under Drama only for what remains. |
| Default spine adds no private cost | Fixed. Each town has a later cost that does not require the optional quest (`04` §2). Remaining miss: Willowmere and Starfall hang that cost indoors. Counted under Cohesion and Pacing, not as a missing cost. |
| Six turns rhyme as local corrections that do not change the walk toward Lys | Largely fixed. Each cost ends on a sentence toward an ending. The new problem is that the sentence repeats. Counted under Drama. |
| Later talks sit on quest givers | Fixed for the speakers revision 3 chose. `questNpc` can return false for them. A new playback miss appeared: indoor speakers, and cleared reactions that never expire. Counted below. |
| `later:stood` lives only on Bram in Willowmere | Fixed. Each town has its own notice. |
| Ode lantern, Dov steps, Moss step, Arvid wall | Fixed. |
| Quiz collisions on Sefu, Juno, Nim | Fixed. New talk steps sit on Pip, Ilya, and Liv. None of those ids already finishes a shipped talk step. |
| Tangled care when-clause | Fixed. |
| Stacked later lines on Bram and Wren | Fixed. One later line per talk is named. |
| Wren’s care waits behind *Whispers at the Well* | Fixed as a Wren wait. The care line moved indoors. Counted under Initial draw. |
| Six extra quiz panels | Fixed. Quizzes are gone. |
| Garrow cats, Vex nameless fallback, Seren fists | Fixed. |
| Generic `later:stood` | Mostly fixed. Each notice has a local image. Remaining report language counted under Characters. |
| Task-text offers | Fixed. Offers now open on the speaker’s `TOWNS` line. |

---

## Drama — 19 / 20

The question is still Lys’s, and it is still worth carrying (`03` §1). After each boss the payment chain still says who paid (`03` §4; shipped `after:N` in `js/town_life.js`). A default later talk now asks one person to let one private habit end: Lettie’s sleeve, Ilya’s wet pot, Liv’s chair, Kiko’s spare battery, Hester’s plate, Cass’s spare slate (`04` §2). The six optional turns still ask a person to live with an answer. Removing the quiz made those turns better. The player is no longer asked to pick the middle option after two clues.

Deduction:

- **−1.** The six costs close on the same turn. Lettie: “I suppose a night can too.” Ilya: “a night can finish too.” Liv: “a night can too.” Kiko: “so can the next one.” Hester: “a night can too.” Cass alone varies it: “Lys can ask you to let them.” (`04` lines 253, 259, 265, 273, 281, 289). The first hearing helps the walk toward Lys. By the third town the line is a refrain, and the walk is told the same ending six times.

I do not deduct again for a quiz, or for a default walk with no private cost. Those revision 2 losses are repaired.

---

## Cohesion — 17 / 20

Any-order arrivals still work. Shipped lines still win as a fact rule (`03` §11). Open and cleared offers exist. Talk ids can open. Named spends stay unused: Ebbe, Pip’s unmarked parcel as the puzzle, Nadia’s cloth, Blue Hat, Ashling’s knocks, Ara’s request that a light be left, Brynja’s drip. Later ordinary lines no longer sit on Bram, Wren, Pip, Holt, or the other busy givers.

Deductions:

- **−1.** Willowmere and Starfall hang the default later walk indoors. A player who never enters a house does not hear those lines. Willowmere houses are labeled House (`js/world.js` lines 1290–1291). The place chip names towns, shops, ladders, waystones, and caches. It does not name a house or a resident (`js/explore.js` lines 1243–1252). Hobb and Lettie are the only Willowmere speakers ordinary chat can reach (`09` safe-speaker list; `03` §6). After Gorran, Lettie carries `later:cost:0` and Hobb carries `later:notice:0` (`04` lines 151–154, 310–315). The portal sentence is Lettie (`04` §3). Starfall hangs `later:cost:5` and `later:notice:5` on Cass (`04` lines 210–214, 351–357). Ilya, Liv, Kiko, and Hester can be heard on the plaza. Willowmere care, cost, notice, and portal, and Starfall cost and notice, are not plaza lines. Plato allowed indoor speakers when Willowmere has no outdoor non-giver (`09`). An indoor talk is a line the shipped chat path can play. It is still not a line a default town walk hears. House residents live. The miss is the door, not a missing person.
- **−1.** `04` line 9 says a shipped reaction still wins when its `when` holds, and a later line waits until the next talk. After a boss, those reactions hold for the rest of the save (`js/town_life.js` lines 12–20, 43, 59, 69, 86, 106–117). `linesFor` keeps returning the cleared reaction (`js/town_life.js` lines 124–126). The plan does not say the later talk may play after that reaction has been heard once. An implementer who follows shipped `linesFor` and this sentence will keep showing Ilya’s last glaze, Liv’s snowman, Kiko’s real names, Hester’s dry stones, Hobb’s miller cart, Lettie’s coats, and Cass’s lens, and the later cost or notice will wait on a next talk that never comes. Beat keys can mark a later talk as played. They cannot mark a reaction as already heard. No save bump was promised (`03` §12). The page needs the visit rule written, or the later lines need a path that does not replace a reaction that never expires.
- **−1.** New lines restage facts the shipped clear already spoke.
  - Hobb after outskirts: “The miller’s cart came through on time.” (`js/town_life.js` line 106). `later:win:0`: “The miller’s cart came on time.” (`04` lines 366–368). The latch is new. The cart morning is the shipped line again.
  - Liv cleared: she gave the snowman a chair, and “He’s not guarding any more. He’s retired.” (`js/town_life.js` line 59). `later:cost:2` keeps his chair facing the lake, then says “He’s retired. I turned the chair toward the hearth.” (`04` lines 262–265). The notice uses the same chair (`04` line 331). The plan says the snowman stays retired. The cost still spends that retirement.
  - Lettie cleared: no torn coats, a quilt of coats nobody came back for (`js/town_life.js` line 107). `later:cost:0` is a torn sleeve she kept mending (`04` lines 250–252). Kaede’s fallback, first in Lettie’s visit order, is a mended sleeve on the same hook (`04` lines 150–151, 444–446). Sleeve is not coat. On Lettie, after Gorran, the hook still fills with sleeves.

Maren’s cleared offer opens on the blue-cloth wagon and eleven weeks of ribbon (`04` line 548; `js/town_life.js` line 36). Tove’s cleared offer opens on the drip (`04` line 612; `js/town_life.js` line 54). Morne’s cleared offer opens on the stopped wind (`04` line 669; `js/town_life.js` line 81). Those offers then name the new turn. The restage is the greeting. Counted here as part of the same continuity miss, not as a second point.

---

## Pacing — 19 / 20

Holt plays alone on the first Willowmere walk. The shipped after-beat plays alone on the first walk home. One later line per talk is named. Later talks do not join `nextBeat`. Quizzes are gone, so the six optional threads no longer add a middle-option panel. Those revision 2 pacing cuts landed, once the speaker can be reached.

Deduction:

- **−1.** The default later walk in Willowmere is two house visits, Lettie then Hobb, after an after-beat that plays on the plaza (`03` §13; `04` lines 154 and 310). Starfall’s default later walk is two visits to Cass’s house (`04` lines 210–214). Nothing in the after-beat, the place chip, or the town walk sends the player through those doors (`js/explore.js` lines 1243–1252). Sunscar, Rimehold, Neon Harbor, and Gloamhaven can hear the cost and the notice from a plaza speaker. The first town and the last town ask for a search the phone did not ask for.

I do not deduct again for stacked later lines, or for Wren’s delayed care, or for six quiz panels.

---

## Initial draw — 14 / 15

Holt’s shipped arrival still makes a new player care. The first walk stays Holt alone. Hobb’s later line gives this fighter a reason that is not the tally and not the bucket count: come back, and he will learn how you take a loaf (`04` lines 231–233). The when-clause is now clear. The line never speaks seven or eleven.

Deduction:

- **−1.** That stake is LATER TALK with Hobb, indoors (`04` `later:care:0`; `03` §6). After Holt, a default new player walks the plaza, the well, and the north gate. Hobb’s door is a house labeled House (`js/world.js` line 1290). Ordinary chat can reach him if the player enters. A default walk after Holt does not enter. The line works. The path to the line still does not sit on the walk the opening asked for. Revision 2 lost this point because Wren’s offer opened first. Revision 3 lost it because the care line moved behind a door.

---

## Characters — 24 / 25

Holt, Rhea, Brynja, Juno, Ode, and Lys stay in their shipped voices. Sefu’s offers keep the camp-stone grain. Tove’s promise is still a fisher’s word. Tam’s club step still uses the club he already names. Maren’s turn-in still leaves the stool. Recruits do a small thing: Tessa’s boot, Kaede’s closed den, Brakk’s skin in the shade, Lumi’s spoons, Riko in ordinary light, Garrow’s job that was not on the board, Vex on the high path, Onimaru and the cake, Seren watching the gate. Those first lines no longer recite the `RECRUITS` blurbs. Fallbacks do not copy a shipped reaction or a blurb tell. Garrow’s cats, Vex’s namelessness, and Seren’s fists are gone.

Boss silence stays. I do not deduct for it. Class clauses stay one optional line each. I do not deduct them for being short.

Deduction:

- **−1.** Four of the six notices still carry the same report after the local image: “You stopped in that fight. Then you stood. Something answered.” Ilya, Liv, Hester, and Cass (`04` lines 322–323, 330–331, 348–349, 356–357). Hobb and Kiko vary the stop. The grain is the wrapper. The stand is still a sentence any of those four could trade.

---

## Continuity checks

### Townspeople and ids

| Plan name | Shipped id | Lives? | Ordinary chat can reach? | `talkStep` can open? |
|---|---|---|---|---|
| Hobb | `int:0:house0res` | Yes | Yes, if the player enters house 0. No `npc.quest`. | No. Later talk only. |
| Lettie | `int:0:house1res` | Yes | Yes, if the player enters house 1. | No. Later talk only. |
| Scholar Ilya | `t1n1` | Yes | Yes. Not a shipped giver. | Yes. New hearer for *The Moved Stone*. |
| Yusra | `int:1:house0res` | Yes | Yes, indoors. | No. |
| Liv | `t2n3` | Yes | Yes. Not a giver. | Yes. New hearer for *The First Fish*. |
| Oda | `int:2:house0res` | Yes | Yes, indoors. | No. |
| Scholar Arvid | `t2n4` | Yes | After *One Bowl Too Many* talk is done. Plan writes the wait. | Yes. Shipped talk target, not a giver. |
| Vendor Kiko | `t3n1` | Yes | After *The Empty Shift* talk is done. Plan writes the wait. | Yes. Shipped talk target, not a giver. |
| Grandpa Sook | `int:3:house1res` | Yes | Yes, indoors. | No. |
| Old Hester | `t4n4` | Yes | After *Still Here* talk is done. Plan writes the wait. | Yes. Shipped talk target, not a giver. |
| Nan Tully | `int:4:house1res` | Yes | Yes, indoors. | No. |
| Mr. Pell | `int:4:house0res` | Yes | Yes, indoors. Fallback only. | No. |
| Cass | `int:5:house1res` | Yes | Yes, if the player enters house 1. | No. |
| Brother Ansel | `int:5:house0res` | Yes | Yes, indoors. | No. |
| Pip | `t0n2` | Yes | No later ordinary line. Hearer talk can play because `talkStep` runs first. | Yes. Also giver of *The Unmarked Parcel*. |
| Maren | `t0n4` | Yes | No later ordinary line while jobs can open. | Yes. Giver key `maren` reused. |
| Old Sefu | `t1n3` | Yes | New giver. Plan: *Nine Wells* talk wins if open. | Yes. Shipped talk target of *Nine Wells*. |
| Fisher Tove | `t2n0` | Yes | No later ordinary line. | Yes. Giver key `tove` reused. |
| Tam | `t3n4` | Yes | New giver. No later ordinary line. | Yes. |
| Guard Morne | `t4n2` | Yes | New giver. Ode is not a talk target. | Yes. |
| Sentinel Ara | `t5n2` | Yes | New giver. No Nim quiz. | Yes. |

DJ Nyx lives in the club interior. She is not a quest talk target. That is allowed.

### Later talks and `questNpc`

Talk calls `onQuestNpc` (`js/explore.js` 1311; `js/game.js` 3605). `talkStep` runs first. Then `npc.quest`. Ordinary `linesFor` runs only when `questNpc` returns false.

Revision 3’s later ordinary speakers are not busy givers. That revision 2 failure is fixed for those ids.

A player who never enters a house still misses every later line on an `int:` speaker. That includes Willowmere care, sit, cost, notice, win, portal, and the Tessa and Kaede fallbacks.

### Repeated puzzles against shipped quests and reactions

| New thread or line | Existing puzzle or punchline | Result |
|---|---|---|
| *The Other Price* | *The Unmarked Parcel*, *The Wax Seal*, Lettie’s coats, Bram’s fifth sack | Clear of those spends. Pip’s hearer uses a knot he does not use for Maren. The parcel knot stays Pip’s shipped quest. |
| *The Moved Stone* | Nadia’s cloth, *The Ninth Well*, a shoe | Clear. Sefu’s stone is his idle grain, used as a new fact. |
| *The First Fish* | Ebbe, the lamp, the drip as the puzzle, the scarf, the hut | Clear of those spends. Cleared offer still opens on Tove’s shipped drip. |
| *The Club Step* | Blue Hat, Desmond, crane log, tide duty, Moss’s tide step | Clear. Club step is not Moss’s step. |
| *Who Filled the Light* | Three knocks, diggers’ call, Pell, tool shed, eleven names, Ode’s hill lantern as the reveal | Clear. Doorstep tin and after-work card are the new object. Ode’s idle lantern line stays her round. |
| *Down From the Gate* | Ara’s leave-a-light request, pilgrim lunch, two clocks, Dov’s button, Monday charts, Dov’s three steps | Clear. Inner court, not the pilgrim steps. |
| `later:win:0` | Hobb’s cleared miller cart | Clash. Same morning, said again. |
| `later:cost:2` | Liv’s cleared snowman chair and retirement | Clash. The cost spends that retirement. |
| Lettie cost and Kaede fallback | Lettie’s cleared coats | Adjacent. Sleeve on the hook, twice, beside the coat quilt. |
| Nadia’s cloth | *The Ninth Well* | Unused. Fixed. |
| Blue Hat | Kiko cleared | Unused in the new cost. Fixed. |

### Contradicted facts

- Moss still sitting on the step: fixed. Grandpa Sook does not move him.
- Arvid’s wall: fixed. The wall did not move.
- Dov’s steps and Ara’s walk: fixed.
- Hobb’s miller cart: new restage.
- Liv’s retired chair: new restage.
- Bram habit versus sack put back: still gone. Not deducted again.

### Open and cleared offers

Each of the six writes both offers. Cleared offers name carts back, dunes not walking toward the temple, the lake able to speak, a whole set with no jam, wind stopped, people coming for the view. None of those cleared offers claims the dead boss still rules. `Requires: none` remains, which matches `WQ.available` (`js/willowmere_quests.js` line 252). The two written texts stay the repair. Fixed, if the implementer picks the offer from the boss flag as `04` §5 says.

Several cleared offers open by repeating the speaker’s shipped cleared reaction. That is a continuity miss, scored above. It is not the old stale present-tense failure.

### Quiz collisions and giver walk-ups

- Pip `t0n2` is a giver. `talkStep` runs first, so a started *Other Price* hearer talk can play. Pip has no shipped talk step of his own. Later ordinary talk does not sit on Pip. Clear, with the planned steal of his offer path while the hearer step is open.
- Ilya `t1n1` has no shipped talk step. Hearer and later cost share Ilya. Plan: hearer step wins, later line waits, and they do not stack. Clear.
- Liv `t2n3` has no shipped talk step. Same wait. Clear.
- Sefu: *Nine Wells* talk wins if open. After that talk, Sefu can offer *The Moved Stone*. Clear.
- Juno, Nim, Ode, Kiko, Hester, Lys: no new talk step. Clear.
- No `int:` talk step. Clear.

### Named continuity the grade was asked to check

| Check | Result |
|---|---|
| Later talks sit where `questNpc` can return false | Yes, for the named speakers. Indoor speakers still need a door. |
| One later line per talk specified | Yes. `04` lines 9 and 135–218. |
| Default cost and notice in the town of the fight | Written for all six towns. Hearable on the plaza in Sunscar, Rimehold, Neon Harbor, and Gloamhaven, subject to the reaction rule. Willowmere and Starfall require a house. |
| Willowmere care path after Holt | Hobb, indoors, after `arrive:0`. Not Wren. Not heard on the default plaza walk. |
| Moss | Fixed. |
| Arvid | Fixed. |
| Dov | Fixed. |
| Ara | Fixed. |
| Ode | Fixed. |
| Liv’s snowman chair | Not clear. Cost and notice reuse the chair and the retirement. |
| Hobb’s miller cart | Not clear. Later win restages the cleared cart. |
| Lettie’s coats | Adjacent. Cost and Kaede fallback use a sleeve on the hook. |
| Maren’s blue-cloth line | Open offer opens on her idle wagon line. Cleared offer restages the ribbon arrival. Grain, and a restage. |
| Sefu’s camp-stone line | Open offer opens on his idle camp-stone line, then the moved stone. Grain. Clear as a new fact. |
| Pip’s knot | Hearer uses a knot he does not use for Maren. Parcel punchline unused. Clear. |
| Quiz collisions and giver walk-ups | Fixed for the named revision 2 clashes. New hearers are Pip, Ilya, and Liv. |
| Removing the quiz | Better. The giver still lives with an answer the clues already showed. The walk is shorter. The middle option is gone. |
| Recruit lines against blurbs | Clear of the named leftover tells. |
| “a night can finish too” | Helps once. Then a refrain. |
| Indoor later talks | A house resident is reachable if the player enters. A default plaza walk does not hear that line. |

---

## Battle-language check

Rules stay shipped. House lines still teach the numbers: Wren on Ultimate 80 and Focus, Pip on Blitz, Pell and Hester on Resolve (`js/world.js` `TOWNS`; `js/town_life.js` residents). The new pages do not repeat those numbers. Good.

| Battle word | In a line a default player hears? |
|---|---|
| Focus | Only as the stop in each town notice. The word Focus is not used. Not during Focus. |
| Resolve | Same notices: the fighter stood. DEF is not named. |
| Blitz | Assassin clause only: “You spent the last of the quiet.” Optional. |
| Classes | Default notice works for all ten (`js/data.js` `CLASSES`). Optional clauses for all ten, on the notice talk only. |
| Summons | Same notices: something answered, and that town felt it. True if no summon was called. No card named. Recruits stay people. |
| Party of three | Recruits speak once if owned; fallback if not. Roster flavor, on later talk. |

Revision 2 wrote one Willowmere sentence on Bram. Revision 3 wrote a notice in each town of the fight. A default plaza walk can hear Ilya, Liv, Kiko, and Hester. Willowmere and Starfall still need a house. After a clear, those speakers’ shipped reactions still hold, and the plan’s “next talk” rule does not say when the notice may replace them. The sentence exists. Two towns, and the reaction rule, still keep a default player from being sure of hearing it.

---

## Revision list

Ordered by points a revision could recover. I am not doing the rewrite.

1. **Make Willowmere and Starfall default later lines hearable on the town walk, and say when a later talk may play after a cleared reaction.**  
   Recoverable: about **3** (Cohesion 2, Pacing 1, Initial draw 1; overlapping misses, not four separate points).  
   Do this: Hobb’s care, Lettie’s cost, Hobb’s notice, Lettie’s portal, Cass’s cost, and Cass’s notice must be lines a default player hears without being sent through a house the after-beat never names. Willowmere still has no outdoor non-giver. The page must name a path that ordinary chat can reach on that walk, or a later-visit rule that still does not chain after Holt or `after:N`. Write when a later line may play after a cleared reaction that `linesFor` will keep returning. Do not bump the save. Do not put later talks on the town beat list. Do not hang a new-player line on a gate.

2. **Clear the new restages: Hobb’s miller cart, Liv’s snowman chair, Lettie’s sleeve.**  
   Recoverable: about **1** (Cohesion 1).  
   Do this: Hobb’s later win must not report the miller’s cart on time again. Liv’s cost and notice must not spend the snowman’s retirement or the chair she already gave him. Lettie’s cost must not fill the same hook Kaede’s fallback just used, and it must sit beside her coat quilt without restaging it. Keep Maren’s, Tove’s, and Morne’s cleared offers from opening on their shipped cleared punchlines. Shipped lines still win.

3. **Stop the six costs from closing on the same night sentence, and let the four matching notices keep their own last beat.**  
   Recoverable: about **2** (Drama 1, Characters 1).  
   Do this: keep one quiet lean toward an ending. Do not close five costs on “a night can too” or “a night can finish too.” Cass may still point at Lys. Keep each notice’s local image. Rewrite Ilya, Liv, Hester, and Cass so the stand is not the same “You stopped in that fight. Then you stood. Something answered.” Do not name Focus, Resolve, DEF, or a card. Do not play a notice during Focus.

If revisions 1–2 land, the draft can approach 95. Revision 3 keeps drama and characters from sliding on the refrain and the report.

---

## Verdict

**93 / 100. REVISE.**

Revision 3 cut the quizzes, moved later talks off busy givers, wrote one later line per talk, put a cost and a notice in each town of the fight, and cleared Moss, Arvid, Dov, Ara, Ode, and the old quiz collisions. Six people still live with an answer. The remaining miss is still structural: Willowmere and Starfall hide the default later walk indoors, a cleared reaction that never expires can starve those later lines, a few new mornings restage shipped clears, and the six costs close on one refrain. The pass mark is 95. This draft goes back.
