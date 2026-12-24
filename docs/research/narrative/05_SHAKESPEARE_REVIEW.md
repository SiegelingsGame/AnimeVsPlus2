# Shakespeare review

Shakespeare, 2026-12-24. Independent grade of Nolan’s story plan. I did not rewrite the story. I did not edit Nolan’s or Plato’s files. I did not change game code.

Graded pages: [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md), [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md), [`02_NOLAN_PUSHBACK.md`](02_NOLAN_PUSHBACK.md). Checked against [`01b_PLATO_BRIEF_FOR_NOLAN.md`](01b_PLATO_BRIEF_FOR_NOLAN.md), [`01_PLATO_RESEARCH.md`](01_PLATO_RESEARCH.md) brief, audit, and lessons, `js/town_life.js`, `js/town_quests.js`, `js/willowmere_quests.js`, `js/world.js` `TOWNS`, `js/data.js` `REGIONS` / `RECRUITS` / `CLASSES` / `FOCUS_RULES` / `RESOLVE_RULES`, and `docs/research/WORLD_QUESTS_STUDY.md` sections 1 and 9. Talk and beat playback checked in `js/game.js` (`talkStep`, `playBeat`).

Pass mark: 95. This draft is below it.

---

## Scores

| Category | Weight | Score |
|---|---|---|
| Drama | 20 | **14** |
| Cohesion | 20 | **12** |
| Pacing | 20 | **13** |
| Initial draw | 15 | **12** |
| Characters | 25 | **16** |
| **Overall** | **100** | **67** |

Arithmetic: 14 + 12 + 13 + 12 + 16 = **67 / 100**.

**Verdict: REVISE**

No hard-fail cap. The overall stays the sum.

---

## Hard fails

| Check | Result |
|---|---|
| Pass that opens, or a locked region order | Clear. `03` §3 and `04` §7 keep any-order roads. Onward lines stay shipped and still vanish when that region is already beaten. |
| New dialogue for a famous card character | Clear. `03` §2 and `04` §7 refuse famous summons and card casts. Recruits with universe tags (Kaede, Brakk, Lumi, Riko, Vex, Garrow, Onimaru, Seren) are this game’s people (`js/data.js` `RECRUITS`). |
| Battle-rule change | Clear. `03` §2 and `04` §7 leave Focus, Resolve, summons, and FAB menus as shipped. |
| Killing a recruit | Clear. `03` §6: none kills. |
| Replacing the shipped ending | Clear. `03` §8 and `04` §1 keep Lys’s ending word for word. |
| Dialogue that plays during Focus | Clear. `spent:first` is an inn return after a fight, not a line on the Focus turn (`04` §2). |
| Quest step names a person or place that does not exist | Not capped. Every named townsperson lives: Bram `t0n0`, Wren `t0n1`, Nadia `t1n4`, Tove `t2n0`, Sten `t2n2`, Kiko `t3n1`, Juno `t3n2`, Ode `t4n0`, Ashling `t4n3`, Pell, Nim `t5n3`, Orin `t5n4` (`js/world.js` `TOWNS`; `js/town_life.js` residents). See cohesion: *A Kindness That Finishes* still cannot be finished as written, because Pell’s shipped NPC id is `int:4:house0res` and `talkStep` in `js/game.js` only opens quest talk for ids matching `t\d` or `wq:`. Pell exists. The step as printed still fails. That is a cohesion deduction, not this cap. |

---

## What works

The shipped spine is still the best writing in the draft, and Nolan quotes it unchanged (`04` §1). Holt still writes a name down:

> I’ve nobody to send. So I’m writing your name in my tally, and I’d take it kindly if you came back to be crossed off.

Lys still asks for an ending the towns have already accepted:

> Wake it, and things may end again. So may we, one day. We talked it over. We’d like you to go.

The dramatic question in `03` §1 is that shipped question, felt as six local harms that will not finish. That question is worth carrying. A player who beats Aurelion first can still hear Lys without Holt’s coin (`03` §3). The payment chain stays the second sentence of each shipped after-beat (`03` §4). The portal rule fits one sentence (`03` §5; `04` §3):

> You went through the door in town, fought with that world’s cards, and came home.  
> That’s the whole of it.

A few new lines have a town’s grain. Bram, if the shipped reaction is set aside:

> Then I put it back on the cart. Felt like lying to the road, keeping it.

Nadia:

> It dried in an hour. First time that patch of air has been only air.

Ode, the optional echo:

> Here, the end keeps getting postponed. I’d like to see a kindness that finishes.

Onimaru, after the blurb line:

> There is. Nan put cake in my hands. I’m still deciding if that’s a trap.

Ashling, after Morrigan:

> Nobody knocked back. I think that means they finished.

Wren’s opening well count is the right size for a phone, and it gives a new player a person besides Holt:

> Eleven buckets when the road is kind. Seven, this week.  
> If you go north, drink first. Then come back, so I can count you with the water.

Beats stay at four lines or fewer. New quests are marked skippable (`04` §5). Class color is optional (`04` §6). Recruits are people; summons stay unvoiced cards (`03` §2). Save impact stays on `beat:<id>` keys with no v24 (`03` §10). That matches the shipped beat pattern in `js/town_life.js`.

---

## Drama — 14 / 20

The question is real: can this fighter let the roads finish, and still come home to be crossed off (`03` §1). Lys’s shipped cost is kept: waking the dragon means things may end, and so may we. After each boss, the payment chain still reveals who paid. Those are shipped virtues the plan correctly refuses to throw away.

Deductions:

- **−3.** The six new quests are pleasant town errands. Each is two clues, a quiz, gold, and no fight. *The Fifth Sack*, *Cool Hands*, *The Lake’s Own Ice*, *A Name on the Tab*, *A Kindness That Finishes*, *One Day at a Time* (`04` §5). A win on any of them costs the player nothing and the town nothing. Turn-in on *The Fifth Sack* restates Holt’s arrival: “They were keeping us short.” The owner asked for a spectacular narrative. These six threads are fetch-and-quiz.
- **−2.** The new after-wins return an ordinary object, which is the right idea (`03` §4), and then speak facts the town has already spoken in `js/town_life.js` reactions. Bram’s fifth sack is already his cleared line (`town_life.js` line 28). Tove’s drip is already his cleared line (line 53). Kiko’s real names and Desmond are already her cleared line (line 69). Ansel’s matching chart is already his cleared line (line 116). A win that repeats the reaction the player can already walk up and hear does not reveal something new.
- **−1.** `03` §11 says required new spine content is none. Resolve’s cost — DEF falls 30% (`RESOLVE_RULES.defLoss` in `js/data.js`) — is refused as a tutorial (`02` §4; `03` §2). A local win therefore neither costs nor sharpens the question. Lys still carries the only cost in the story.

---

## Cohesion — 12 / 20

Any-order arrivals work on paper. Local harm stands alone. The chain is extra meaning. The ending, the portal sentence, and the beat-key save plan fit the shipped game.

Deductions:

- **−2.** New quests repeat existing puzzles and punchlines.
  - *Cool Hands* (`04` §5) uses Nadia’s wet cloth as the clue. *The Ninth Well* already sends the player to Nadia about a cloth that will not dry, then to put a hand in the sand (`js/town_quests.js` lines 54–57).
  - *One Day at a Time* step 2 is a pilgrim-step lunch cloth, bread still soft, candle burned a thumb’s width (`04` line 499). *One Hour Apart* already uses the pilgrim steps: lunch, candle burned exactly one hour down (`js/town_quests.js` line 154).
  - *A Name on the Tab* turns in on Blue Hat, Desmond, and a fresh page (`04` lines 432–440). Kiko’s shipped cleared reaction is already that reveal: “I had one fellow down as ‘Blue Hat’ for six years. He’s called Desmond.” (`js/town_life.js` line 69). If the quest finishes first, it spends Kiko’s after-win line. If it finishes later, it repeats her.
  - Ashling’s ordinary win knocks three times on the bed frame (`04` `ordinary:4`). Her shipped quest reaction is already that knock (`town_life.js` line 83), and *Somebody Knocking* already taught that three knocks mean “still here” (`js/town_quests.js` lines 124–128).
- **−2.** New ordinary wins contradict or restage shipped facts.
  - Bram cleared: “I keep setting the fifth one aside out of habit.” (`town_life.js` line 28). `ordinary:0`: “Then I put it back on the cart.” (`04` lines 144–146). After Gorran, Bram cannot both keep the habit and have put the sack back.
  - Tove cleared already hears the drip (`town_life.js` line 53). `ordinary:2` has him hear the drip again (`04` lines 163–165).
  - Ansel cleared already copied a matching chart and needed a lie-down (`town_life.js` line 116). `ordinary:5` copies a matching chart and puts the chalk down (`04` lines 193–195).
- **−2.** Focus, Resolve, classes, and summons appear as a table in `03` §2 and as optional extras in `04` §6. The default story beats do not show them. See the battle-language section below.
- **−1.** New quests have **Requires: none** (`04` §5). *The Fifth Sack* offer says “Gorran’s lot still take a fifth.” After outskirts is cleared, Bram’s shipped line says Gorran *used to* take one sack in five. The same stale offer sits on the other five threads: wet temple shade after Ignis, ice that knits all day after Glaciera, a camera that follows Blue Hat after Null, a grave that will not stay finished after Morrigan, Monday charts after Aurelion.
- **−1.** *A Kindness That Finishes* step 3 is `talk int:4:house0` Mr. Pell (`04` line 473). Pell’s live NPC id is `int:4:house0res` (`js/world.js` interior spawn). `talkStep` in `js/game.js` (lines 3044–3049) ignores every id that does not match `t\d` or `wq:`. As written, the player can inspect the grave and the shed and then cannot finish the talk. The person exists. The step still fails in the shipped quest engine.

Tessa’s fallback is Wren’s shipped reaction, word for word: “Tessa walks louder now she has somebody to walk with. I mean that kindly.” (`04` lines 258–259; `town_life.js` line 31). Nolan notes the skip. A fallback that is a shipped line is still a repeated line. Counted under characters, not twice here.

No name collision with `TOWNS`. Desmond is already Kiko’s customer. The new Neon quest reuses him; it does not invent a second Desmond.

---

## Pacing — 13 / 20

Individual beats obey the four-line phone rule. Optional content is labeled optional (`03` §11; `04` §5–6). No cutscene. No Focus-turn speech.

Deductions:

- **−3.** Shipped playback chains beats. After `playBeat` finishes, `nextBeat` can start the next unseen beat on the same map (`js/game.js` lines 3483–3484). `04` §2 adds `care:0` after `arrive:0`, `echo:finish:4` after Ode’s arrival, and after each boss `ordinary:N` plus `spent:first` plus a recruit line or fallback. If those ids join the town beat list, the first Willowmere walk plays Holt, then Wren. The first walk home after Gorran plays Holt’s after-beat, then Bram, then Wren’s spent line, then Tessa or the fallback, then Kaede or Holt’s fallback. That is a pile on the shipped arrival and after-beats, not a later optional talk.
- **−2.** `spent:first` uses the same two lines in every town (`04` lines 223–226). After the shipped after-beat, which already thanks the player in that town’s voice, a second universal beat is a rest stop the phone does not need.
- **−1.** `echo:finish:4` plays after Ode’s arrival (`04` lines 197–206). Ode’s shipped arrival already says Morrigan will not let anybody finish, and that Ode wants peace. The echo restates the theme on the same visit if beats chain.
- **−1.** Portal follow and lecture. Holt’s notice is one sentence and a warning: “Don’t let anyone sell you a longer story.” (`04` lines 236–237). Wren’s follow is a second notice (`04` lines 241–244). The owner asked the portal to belong to the same story. A warning not to expect a story is a lecture.

Quest offer/progress/turn-in panels stay short. The quizzes copy the shipped town-quest shape. That shape is fine once. Six new copies of it, each with a hint that names the clue, is still a lecture in quiz form (`04` §5 hints).

---

## Initial draw — 12 / 15

Holt’s shipped arrival already makes a new player care. The tally, the empty week, the wish to cross the name off: that is the call. Plato’s brief asked whether a new beat should add care before the first fight.

Wren’s `care:0` does add a second human fact: the well is down to seven buckets, drink first, come back so you can be counted (`04` lines 134–136). That is local, short, and before the north road if it plays on the first visit.

Deductions:

- **−2.** `care:0` is another notice on top of Holt, and it spends Wren’s shipped after-win numbers. Cleared Wren says: “I heard eleven buckets at the well this morning. We were down to seven while Gorran had the road.” (`town_life.js` line 30). Hearing seven before the fight makes the after-line a recap.
- **−1.** The new opening does not give the made fighter a stake beyond Holt’s tally and Wren’s count. `03` §11 says that is enough. It is enough to walk north. It is not a new reason to care that belongs to this fighter’s classes, summons, or the six towns as a set.

---

## Characters — 16 / 25

Holt, Rhea, Brynja, Juno, Ode, and Lys stay in their shipped voices. That is most of this score. Bram, Nadia, Tove, Ashling, and Ode each get a line that could only be theirs, when the line is new.

Deductions:

- **−3.** Recruit lines speak the blurbs. `js/data.js` `RECRUITS` already says Brakk “never takes a step back”; `04` Brakk: “I don’t step back.” Onimaru “fights like there’s no tomorrow”; `04` Onimaru: “I fight like there’s no tomorrow.” Vex: “Nobody knows where Vex came from. Vex likes it that way.”; `04` Vex: “Don’t ask where I came from.” Kaede is “searching for a worthy rival”; `04` Kaede: “I came looking for a rival worth the walk.” Tessa “knows the trails”; `04` Tessa walks the trail again. The second lines sometimes grow (cake, sitting for the last bucket, days one at a time). The first lines are the menu text.
- **−3.** Ordinary-win speakers repeat their own shipped reactions: Bram’s fifth sack, Tove’s drip, Kiko’s names, Ansel’s chart, Ashling’s knock (`04` §2 against `town_life.js` cleared rows cited above).
- **−2.** Bosses get a meaning table (`03` §7) and no new line. Gorran, Ignis, Glaciera, Null, Morrigan, and Aurelion stay names. The six region bosses are this game’s characters. Silence is allowed. It is not character development.
- **−1.** `spent:first` could belong to anyone: “You look like you had to stop in the middle of it. Good. People who never stop don’t come back to be counted.” (`04` lines 225–226). Willowmere gives it to Wren. Other towns give it to the arrive voice, who has just spoken the shipped after-beat.
- **−1.** Fallbacks paraphrase blurbs. Kiko on Riko: “Girl with wild hair…” (`04` line 297; blurb: “Hair permanently frizzy.”). Brynja on Lumi: “A medic left a smile in the bowl.” (blurb: “stubborn smile”). Nan Tully on Onimaru: cake as a dare, matching the second line already given to Onimaru.
- **−1.** Class extras cover five of ten classes (`04` §6). Fighter, Mage, Ranger, Swordsman, and Monstrosity are listed in `03` §2 and then given no extra line. The extras that exist are generic: “You held. The town can tell.”

No famous card character is given a new line.

---

## Continuity checks

### Townspeople and ids

| Plan name | Shipped id | Lives? |
|---|---|---|
| Farmer Bram | `t0n0` | Yes, Willowmere |
| Old Wren | `t0n1` | Yes |
| Guard Holt | `t0n3` | Yes |
| Nadia | `t1n4` | Yes, Sunscar |
| Guard Rhea | `t1n2` | Yes |
| Fisher Tove | `t2n0` | Yes, Rimehold |
| Old Brynja | `t2n1` | Yes |
| Guard Sten | `t2n2` | Yes |
| Vendor Kiko | `t3n1` | Yes, Neon Harbor |
| Guard Juno | `t3n2` | Yes |
| Dockhand Raz | `t3n0` | Yes |
| Gravekeeper Ode | `t4n0` | Yes, Gloamhaven |
| Ashling | `t4n3` | Yes |
| Mr. Pell | resident of `int:4:house0`, NPC id `int:4:house0res` | Person yes; quest talk id as printed, no |
| Nan Tully | `int:4:house1res` | Yes, interior |
| Oracle Lys | `t5n0` | Yes, Starfall |
| Child Nim | `t5n3` | Yes |
| Sage Orin | `t5n4` | Yes |
| Brother Ansel | `int:5:house0res` | Yes, interior; ordinary win uses him as beat speaker, which is a different system from quest talk |

Kaede’s moment is “Willowmere or Outskirts road” (`04` §4). The Outskirts road is the region, not a named town. That is loose, not a missing person.

New world sites (north ditch, temple ditch, spring hole, junction box, practice grave, tool shed, Orin’s copy table) are proposed placements, as `town_quests.js` places sites by distance. Ode’s shipped *Still Here* already mentions the shed. Proposed sites are allowed in a plan.

### Repeated puzzles

| New thread | Existing puzzle or punchline |
|---|---|
| *Cool Hands* | *The Ninth Well*: Nadia’s cloth, put your hand in the sand |
| *One Day at a Time* | *One Hour Apart*: pilgrim-step lunch and candle; Starfall’s harm is already an hour that happens twice |
| *A Name on the Tab* | Kiko cleared: Blue Hat is Desmond |
| *The Fifth Sack* | Holt arrival and Bram cleared already teach the fifth sack / the fifth of the cart |
| *A Kindness That Finishes* | Distinct from the bell quests in its grave-and-measure-stick clues, then asks Pell, whom the quest engine cannot talk to |
| *The Lake’s Own Ice* | Distinct from Tove’s lamp quest. Closest new thread to a new puzzle |

### Contradicted facts

- Bram after Gorran: habit of setting the fifth aside (`town_life.js` line 28) versus putting it back (`ordinary:0`).
- Quest offers with no `cleared` gate, spoken after the boss is dead (`04` §5).
- Kiko quest names Desmond before or after her shipped reveal (`town_life.js` line 69).
- Wren 7 / 11 buckets before the fight (`care:0`) and again after (`town_life.js` line 30).
- `03` §2 after-boss summon line: “Something stood with you. I didn’t ask its name.” `04` §6 gives that line only as a Summoner extra. The two plan files disagree.

### Existing quest voices

The ten town quests stay. Willowmere coordinates stay. New Willowmere sites are told to sit after existing ones (`04` §5). That instruction is correct. The Fifth Sack still walks the same north ditch the road quests already use, and asks a quiz the arrival beat has already answered.

---

## Focus, Resolve, classes, summons: story or table?

**Table.** `03` §2 maps each battle word to a feeling. House lines already teach numbers: Wren on Ultimate 80 and Focus, Pell on Resolve, Hester on Resolve, Pip on Blitz (`js/world.js` `TOWNS`; `js/town_life.js` residents). The plan is right not to repeat those numbers.

What a player would actually hear:

| Battle word | In the playable lines? |
|---|---|
| Focus | Only as exhaustion on `spent:first`: “You look like you had to stop in the middle of it.” The word Focus is not needed. The line also does not distinguish Focus from any hard fight. |
| Resolve | Not in a default beat. `03` §2: after-boss lines do not name DEF. True, and they also do not show a stand, a dropped guard, or a once-only cost. |
| Blitz | `03` §2: assassin-colored optional line only. `04` §6 Assassin extra: “You spent the last of the quiet.” |
| Classes | Optional extras for Tank, Healer, Assassin, Summoner, Tactician only. Default line is the same for every created fighter. |
| Summons | Default beats never notice an ally. `03` wants “Something stood with you.” `04` saves that clause for Summoner. Recruits are correctly kept separate from summons. |
| Party of three | Recruits speak if owned; fallback if not. That is roster flavor, not a story of the active three. |

The battle already stages a breath the fighter does not choose, a once-only stand, and an ally who answers late (`FOCUS_RULES`, `RESOLVE_RULES`, `CLASSES.SUMMONER`). The draft describes that rhyme. The default pages do not play it.

---

## Revision list

Ordered by points a revision could recover. Plato and Nolan can act on these without guessing. I am not doing the rewrite.

1. **Replace the six new quests and the six ordinary-win beats that restage shipped reactions.**  
   Recoverable: about **8** (Cohesion 4, Characters 2, Drama 2).  
   Do this: keep the six town voices and the ten shipped quests. Write six new threads whose clues are not Nadia’s drying cloth, not the pilgrim-step lunch, not Blue Hat / Desmond, not Ashling’s three knocks, not Bram’s fifth sack as a quiz after Holt already named it. After each boss, either cut `ordinary:N` or give it a fact the cleared reaction has not already said. Fix Bram so he does not both keep the fifth-sack habit and put the sack back. Give *A Kindness That Finishes* a talk target the shipped `talkStep` can open (`t4n0` Ode, `t4n3` Ashling, or another outdoor `t4n*` id), or say in the plan that interiors need a talk-engine change. Gate each new quest so its offer cannot claim the boss still rules after that boss is beaten. Starfall’s new thread must not reuse `one-hour-apart` step lore from `js/town_quests.js` line 154.

2. **Stop chaining extra beats onto the shipped arrival and after-beat.**  
   Recoverable: about **5** (Pacing 3, Initial draw 1, Characters 1).  
   Do this: Holt’s `arrive:0` plays alone on the first Willowmere visit. Wren’s well count waits for a later talk with Wren, or for the second visit, so the first walk is still Holt. After a boss, the shipped `after:N` plays alone. `ordinary:N`, `spent:first`, and recruit lines wait for a later visit or a talk, and they do not queue in `playBeat`’s `nextBeat` chain (`js/game.js` lines 3483–3484). Cut `echo:finish:4` unless it plays on a later talk with Ode. One portal notice, not Holt plus Wren. Drop “Don’t let anyone sell you a longer story.”

3. **Put Focus, Resolve, summons, and class in lines a default player hears.**  
   Recoverable: about **4** (Cohesion 2, Drama 1, Characters 1).  
   Do this: one default after-fight beat, in that town’s voice, that notices the fighter had to stop, then stood, and that something answered after the stand. Do not name Focus, Resolve, DEF, or a summon card. Do not play it during the Focus turn. Do not hide the summon notice inside a Summoner-only extra. Align `03` §2 with `04` §6. Give all ten classes a default that still works if the extra is skipped. Do not add class speeches.

4. **Give each recruit one line that is not the blurb, and give bosses no new famous-cast lines.**  
   Recoverable: about **3** (Characters 3).  
   Do this: keep names, classes, and join stages from `js/data.js`. Rewrite the first line of Tessa, Kaede, Brakk, Lumi, Riko, Vex, Garrow, Onimaru, and Seren so it is not the `RECRUITS` blurb. Keep the second line when it already moves (Onimaru and the cake; Brakk and the last bucket; Seren and the days). Fallbacks must not copy a shipped reaction or a blurb. Do not voice Gorran through Aurelion unless the new lines are original and short; silence is better than a speech.

5. **Let a win cost or reveal something the shipped after-beat does not.**  
   Recoverable: about **2** (Drama 2).  
   Do this: after the boss, the town still gets its carts, wells, drip, lights, graves, and closed sky. Then one new beat shows a cost the fighter brought home, or a fact the payment chain has not already said. Do not steal the carts back. Do not add a saved moral fork. Do not name Resolve’s DEF drop.

6. **Small continuity cleanups.**  
   Recoverable: about **1** (Cohesion 1).  
   Do this: Tessa fallback must not be Wren’s shipped “walks louder” line. Wren’s seven buckets should not spoil her cleared count, or the cleared line should change only if the owner later allows shipped edits; this plan promised shipped lines win. Pick one summon sentence and use it in both `03` and `04`.

If revisions 1–3 land, the draft can approach the 95 bar. Revisions 4–6 keep it from sliding back on characters and continuity.

---

## Verdict

**67 / 100. REVISE.**

The shipped story still carries the question, the six voices, the payment chain, and the ending. The new pages add notices, restated reactions, and six errands. Focus, Resolve, classes, and summons stay in a table. The pass mark is 95. This draft goes back.
