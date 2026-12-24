# Shakespeare review, revision 2

Shakespeare, 2026-12-24. Independent grade of Nolan’s revision 2. I did not rewrite the story. I did not edit Nolan’s, Plato’s, or the first review. I did not change game code. I did not commit.

Graded pages: [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md), [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md), [`07_NOLAN_REVISION.md`](07_NOLAN_REVISION.md). Checked against [`06_PLATO_REVISION_BRIEF.md`](06_PLATO_REVISION_BRIEF.md), the first grade in [`05_SHAKESPEARE_REVIEW.md`](05_SHAKESPEARE_REVIEW.md), draft 1 only where a cut had to be confirmed, `js/town_life.js`, `js/town_quests.js`, `js/willowmere_quests.js`, `js/world.js` `TOWNS`, `js/data.js` `RECRUITS` / `CLASSES` / `FOCUS_RULES` / `RESOLVE_RULES`, and `js/game.js` (`talkStep`, `playBeat`, `questNpc`).

Pass mark: 95. This draft is below it.

---

## Scores

| Category | Weight | Score |
|---|---|---|
| Drama | 20 | **17** |
| Cohesion | 20 | **15** |
| Pacing | 20 | **17** |
| Initial draw | 15 | **14** |
| Characters | 25 | **22** |
| **Overall** | **100** | **85** |

Arithmetic: 17 + 15 + 17 + 14 + 22 = **85 / 100**.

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
| Dialogue that plays during Focus | Clear. `later:stood` is LATER TALK after a fight, not a line on the Focus turn (`04` §2). |
| Quest step names a person or place that does not exist, or a talk id the shipped `talkStep` cannot open | Clear. Givers and talk targets are outdoor ids `talkStep` already accepts (`js/game.js` lines 3044–3045): Maren `t0n4`, Pip `t0n2`, Sefu `t1n3`, Qasim `t1n0`, Tove `t2n0`, Liv `t2n3`, Tam `t3n4`, Juno `t3n2`, Morne `t4n2`, Ode `t4n0`, Ara `t5n2`, Nim `t5n3` (`js/world.js` `TOWNS`). No `int:` id. Pulse Club exists in Neon Harbor (`js/town_layouts.js` line 175). DJ Nyx is a shipped club resident (`js/world.js` line 1697); the new quest does not make her a talk target. |

---

## What works

The shipped spine is still quoted unchanged (`04` §1). Holt still writes the name down. Lys still asks for an ending the towns have already accepted.

Revision 1’s fetch-and-quiz threads are gone (`07` “What I cut”). The six replacements each ask a person to live with an answer:

- Maren keeps her shelf and leaves the stool (`04` turn-in, *The Other Price*).
- Sefu changes the camp-stone rule he lives by (`04` *The Moved Stone*).
- Tove stops stretching the word “first” (`04` *The First Fish*).
- Tam stops waiting and knocks (`04` *The Club Step*).
- Ode lets a family’s own hill-light burn (`04` *Who Filled the Light*).
- Ara walks down from the gate (`04` *Down From the Gate*).

That is the human stake Plato asked for. A win on those threads now costs the speaker something.

Open and cleared offers are both written (`04` §5). Cleared offers do not claim a dead boss still rules. Talk ids are outdoor `t` plus a digit. Pell is gone.

Later talks are marked LATER TALK, not town beats (`04` lines 5–8; `03` §11). First Willowmere walk is Holt alone (`03` §13; `04` §1). First walk home after a boss is the shipped after-beat alone. `care:0`, `ordinary:N`, `spent:first`, and `echo:finish:4` are cut. Wren’s later reason no longer speaks seven or eleven buckets:

> Holt wrote a name on a page. I know families by a bucket. I don’t know yours yet.  
> Come back, and I’ll learn the sound of you.

One portal sentence, Wren, no lecture (`04` §3).

Later win facts are new mornings, not restaged cleared reactions: Bram hitches without checking the road; Qasim counts ordinary coins; Hester bakes on a week that is not a wake.

The after-fight notice is one sentence, the same in `03` and `04`:

> You had to stop in that fight, then you stood. After you stood, something answered, and this town felt it.

It does not name Focus, Resolve, DEF, or a summon card. It stays true if no summon was called. All ten class clauses exist, optional, one line each. The default sentence works if they are skipped.

Recruit first lines no longer recite the `RECRUITS` blurbs. Tessa’s fallback is a strap on the well peg, not Wren’s shipped “walks louder” (`town_life.js` line 31). Onimaru’s cake, Brakk’s last bucket, and Seren’s days stay as second lines.

Bosses stay silent. Silence was the right refusal (`06` coordinator note 2; `07`). I do not deduct for boss silence again.

Save impact stays on `beat:<id>` keys, no v24 (`03` §12).

---

## Revision 1 deductions: fixed or still open

| Revision 1 deduction | Status |
|---|---|
| Six errands with no cost | Largely fixed. A person now lives with an answer. Remaining: the six still resolve as two clues and a quiz (`04` §5). Counted under Drama. |
| Ordinary wins restage cleared reactions | Fixed. Those beats are cut (`07`). New later win facts do not reuse Bram’s fifth sack, Nadia’s cloth, Tove’s drip, Kiko’s Desmond, Ashling’s knocks, or Ansel’s chart. |
| Resolve refused as tutorial, local win neither costs nor sharpens | Partly fixed. Optional town turns now cost the speaker. The default spine still adds no cost of its own. Counted under Drama. |
| Repeated puzzles: cloth, pilgrim lunch, Blue Hat, Ashling knocks, fifth-sack quiz | Fixed for those named repeats. New overlaps are listed under Cohesion. |
| Bram habit vs sack put back; Tove drip again; Ansel chart again | Fixed. Those lines are cut. |
| Focus, Resolve, class, summons only in a table | Partly fixed. The default sentence exists. Remaining playback problems are new, and counted below. |
| Offers with no cleared gate, stale present tense | Fixed. Open and cleared offers are written. `WQ.available` still cannot see a region clear (`js/willowmere_quests.js` line 252); the plan tells the implementer to pick the offer from whether the boss is beaten (`04` §5). |
| *A Kindness That Finishes* talk `int:4:house0` | Fixed. Cut. New talk targets match `talkStep`. |
| Extra beats chaining after `arrive:0` and `after:N` | Fixed as written. Later talks are not on the list `nextBeat` walks (`js/game.js` lines 3483–3484; `js/town_life.js` lines 186–191). A new playback problem appeared: see Cohesion. |
| `spent:first` copied in every town | Fixed. Cut. |
| `echo:finish:4` after Ode’s arrival | Fixed. Cut. |
| Portal lecture and second notice | Fixed. One sentence. |
| Wren 7/11 before the fight | Fixed. Later Wren line does not speak those numbers. |
| No later reason that belongs to this fighter | Fixed in the line itself. Remaining: Wren may not get to speak it. Counted under Initial draw. |
| Recruit lines speak the blurbs | Mostly fixed. Leftover grain under Characters. |
| Ordinary-win speakers repeat cleared reactions | Fixed. |
| Bosses silent | Not deducted again. The brief and `07` keep silence. |
| `spent:first` could belong to anyone | Fixed as a six-town copy. The new one notice is still a report any town could hear. Counted under Characters. |
| Fallbacks paraphrase blurbs or copy shipped reactions | Fixed. |
| Class extras cover five of ten | Fixed. All ten clauses exist. |
| Tessa fallback copies Wren | Fixed. |

---

## Drama — 17 / 20

The question is still Lys’s, and it is still worth carrying (`03` §1). After each boss the payment chain still says who paid (`03` §4; shipped `after:N` in `js/town_life.js`). The new six turns give a local win a second cost: Maren shares a corner, Sefu changes a rule, Tove waits, Tam knocks, Ode yields a light, Ara leaves the post.

Deductions:

- **−1.** The six threads still deliver as two clues, a talk quiz, and gold, with no fight (`04` §5). The right answer is the middle option. A person lives with the answer, which revision 1 lacked. The walk itself is still the shipped town-quest shape used ten times already (`js/town_quests.js`). A spectacular narrative is not this quiz, six times.
- **−1.** Those turns are optional (`03` §11; `04` §5). The default spine still returns carts, wells, drip, lights, graves, and the closed sky, then stops. Lys still carries the only required cost. `later:stood` reports that the fighter stopped and stood. It does not make the win cost anything.
- **−1.** The six turns rhyme as six small corrections. Maren decides a corner. Sefu changes a rule. Tove keeps a word. Tam knocks. Ode yields a light. Ara walks down. Each is local. None of them makes the next town’s harm feel larger, and none of them is required before Lys asks the fighter to let endings happen. The dramatic question is still carried by shipped lines, plus optional homework.

---

## Cohesion — 15 / 20

Any-order arrivals still work. Shipped lines still win (`03` §11). Open and cleared offers exist. Talk ids can open. One summon sentence sits in both `03` and `04`. Named spends stay unused: Ebbe, Pip’s unmarked parcel, Lettie’s coats, Nadia’s cloth, Blue Hat, Ashling’s knocks, Ara’s request that a light be left, Brynja’s drip.

Deductions:

- **−1.** Later talks, followed as written, often never reach the player. `04` line 7: the player hears the line by walking up to the named outdoor person. Shipped talk calls `questNpc` first (`js/game.js` lines 3229–3238, wired at line 3605). If that person still has a quest offer, `questNpc` returns true and ordinary chat never runs. Wren `t0n1` already offers *Whispers at the Well* from the first visit (`js/willowmere_quests.js`). Bram `t0n0` already offers *Trampled Furrows*. Qasim, Moss, Dov, Holt, Rhea, Brynja, Raz, and Ashling are also givers (`js/town_quests.js` givers; `js/willowmere_quests.js`). `later:care:0`, `later:sit:0`, `later:stood`, `later:win:0`, `later:win:1`, `later:win:3`, `later:win:5`, `later:portal`, and several recruit fallbacks sit on those givers (`04` §2–4). The plan forbids putting later talks on the beat list. It does not say how a later talk plays while a quest offer is still open. An implementer who follows the page as written walks up and hears the quest.
- **−1.** `later:stood` is once in the whole save, always Farmer Bram in Willowmere (`03` §2; `04` §2). A player who beats Glaciera, hears Brynja’s after-beat, and does not walk back to Willowmere never hears that the fighter stopped, stood, and was answered. Bram is also a quest giver, so even a return to Willowmere may hit the offer path above. Focus, Resolve, summons, and class now exist as a default sentence. They are still easy for a default player to miss.
- **−1.** New facts sit on sites and speakers the shipped game already used for a different reveal.
  - Ode’s idle line is already “I leave the little lanterns burning for the families who come after work” (`js/world.js` `TOWNS` line 85). *Who Filled the Light* makes a hill lantern the puzzle again (`04` §5). The kitchen-oil fact is new. The object is her shipped job.
  - `later:win:5` has Dov walk down three pilgrim steps (`04` lines 211–213). Dov’s shipped hour-between reaction already says he is thinking of walking home and that somebody ought to go down the steps (`js/town_life.js` line 92). *One Hour Apart* already uses the pilgrim steps as a clue site (`js/town_quests.js` line 154). Ara’s turn-in also walks down three steps (`04` line 503).
- **−1.** New later wins contradict shipped cleared lines.
  - Moss cleared: “I’m still sitting on it. So.” (`js/town_life.js` line 73). `later:win:3`: “I left my step for an hour” (`04` lines 201–203). After Null, Moss cannot both have stayed on the step and have left it.
  - Arvid cleared: yetis building a wall to keep the town out (`js/town_life.js` line 61). `later:win:2`: yetis left a path wide enough for a person, perhaps a welcome (`04` lines 197–198). Same scholar, same after-clear window, opposite news.
- **−1.** Several talk targets already finish a shipped talk step. `talkStep` returns the first open match in `WQ.entries` (`js/game.js` lines 3044–3048). Sefu already answers *Nine Wells* (`js/town_quests.js` line 43). Juno already answers *Tide at the Door* (line 110). Nim already answers *The Hour Between* (line 167). The new quests send those same ids a second quiz (`04` §5). Both ids can open. If both steps are open, one quiz steals the talk. The plan does not say which quest wins, or that the new talk waits until the shipped step is done.

`later:care:0`’s when-clause is tangled: “Wren has not yet spoken her cleared buckets line is not required” (`04` line 136). The line itself does not spoil the buckets. The clause should be rewritten so an implementer cannot gate the talk by accident. Counted in the later-talk playback deduction, not twice.

---

## Pacing — 17 / 20

Holt plays alone on the first Willowmere walk. The shipped after-beat plays alone on the first walk home. Later talks are labeled skippable. One portal sentence. No Focus-turn speech. Quiz hints no longer name the clue. Those revision 1 pacing cuts landed.

If an implementer puts the new ids on the town beat list anyway, they will still chain (`js/game.js` lines 3483–3484). The plan as written forbids that (`04` §6). I do not deduct the old chaining point again.

Deductions:

- **−1.** Bram carries `later:sit:0`, `later:stood`, and `later:win:0` (`04` §2). Wren carries `later:care:0`, `later:portal`, and Tessa’s fallback (`04` §2–4). The plan says each plays once. It does not say one later line per talk, or one later line per visit. After Gorran, a player who finally gets past Bram’s quest offers could hear sit, then the stand, then the horse, in one conversation.
- **−1.** Because later talks sit on quest givers, the intended moment slips. Wren’s reason to care is written for after Holt’s walk (`03` §6). A new player who talks to Wren hears *Whispers at the Well* (`js/willowmere_quests.js` lines 64–67; `js/game.js` `questNpc`). The later reason waits until those offers are gone. That is a delay the phone did not ask for.
- **−1.** Six optional quizzes remain six extra panels in towns that already have two shipped threads each. The panels are short. The count is still a rest stop after the after-beat, for a player who takes every `!`.

---

## Initial draw — 14 / 15

Holt’s shipped arrival still makes a new player care. The first walk stays Holt alone. Wren’s later line gives this fighter a reason that is not the tally and not the bucket count: come back, and she will learn the sound of you (`04` lines 139–140). Bram’s sit-down wants the person with that name to have eaten in town (`04` lines 149–150). That is the later stake revision 1 lacked.

Deduction:

- **−1.** That stake is LATER TALK with Old Wren (`04` `later:care:0`). Wren is a quest giver from the first visit. Shipped talk opens her quest offer before any new line (`js/game.js` lines 3229–3238). A default new player who talks to the well after Holt hears about watch signs, not about the sound of this fighter. The line works. The path to the line does not.

---

## Characters — 22 / 25

Holt, Rhea, Brynja, Juno, Ode, and Lys stay in their shipped voices. Sefu’s new quest matches his shipped grain: dunes, a stone before camp, short and dry (`js/world.js` line 67; `04` *The Moved Stone*). Tove’s promise is a fisher’s word. Tam’s club step uses the club he already names (`js/world.js` line 82). Recruits now do a small thing instead of reading the menu: Tessa’s boot, Kaede waiting out a closed-smelling den, Brakk’s skin in the shade, Lumi counting spoons, Riko standing in ordinary light, Onimaru listening for a job that is not a fight.

Boss silence stays. I do not deduct for it.

Deductions:

- **−1.** Two recruit lines still wear the blurb’s clothes. Garrow’s blurb is a soft spot for strays (`js/data.js` `RECRUITS`). His new line asks who fed the quay cats (`04` lines 285–286). Vex’s blurb is that nobody knows where Vex came from. The fallback is someone who walked past without a name (`04` line 298). Seren’s blurb is fists like sunrise; her new line still opens on fists in sleeves (`04` line 313). The scenes are new. The tells are the old ones.
- **−1.** `later:stood` could belong to any speaker: “You had to stop in that fight, then you stood. After you stood, something answered, and this town felt it.” Bram’s own later win is a horse and a road. This sentence is a report. It is also the only default notice, spoken in Willowmere after a Frostpeak or Starfall fight.
- **−1.** Several quest panels speak as task text, then recover at the turn-in. Maren’s open offer is “Walk and see if they mean to stay.” Tam’s is “Find out if knocking gets you written down.” Ara’s is “Find whether watching is still the job.” The turn-ins have grain. The offers do not yet sound like the people in `TOWNS`.

Class clauses are one optional line each, as the brief allowed. I do not deduct them for being short.

---

## Continuity checks

### Townspeople and ids

| Plan name | Shipped id | Lives? | `talkStep` can open? |
|---|---|---|---|
| Farmer Bram | `t0n0` | Yes | Yes. Also a shipped quest giver. |
| Old Wren | `t0n1` | Yes | Yes. Also a shipped quest giver. |
| Pip | `t0n2` | Yes | Yes. Also giver of *The Unmarked Parcel*. |
| Guard Holt | `t0n3` | Yes | Yes. Also a shipped quest giver. |
| Maren | `t0n4` | Yes | Yes. Giver key `maren` already exists, so a second Maren quest can join `willowmereOffers` (`js/game.js` lines 3197–3199). |
| Trader Qasim | `t1n0` | Yes | Yes. Giver of *Nine Wells*. |
| Guard Rhea | `t1n2` | Yes | Yes. Giver of *The Ninth Well*. |
| Old Sefu | `t1n3` | Yes | Yes. Already a talk target in *Nine Wells*. |
| Fisher Tove | `t2n0` | Yes | Yes. Giver key `tove` already exists. A second Tove quest needs that same key, or `addQuestGivers` will overwrite `npc.quest` (`js/world.js` lines 1136–1138). The plan uses `tove`. |
| Old Brynja | `t2n1` | Yes | Yes. Giver of *One Bowl Too Many*. |
| Liv | `t2n3` | Yes | Yes. |
| Scholar Arvid | `t2n4` | Yes | Yes. Talk target of *One Bowl Too Many*, not a giver. Later win can reach chat. |
| Dockhand Raz | `t3n0` | Yes | Yes. Giver of *The Empty Shift*. |
| Vendor Kiko | `t3n1` | Yes | Yes. Not a giver. Fallback can reach chat. |
| Guard Juno | `t3n2` | Yes | Yes. Already a talk target in *Tide at the Door*. |
| Old Moss | `t3n3` | Yes | Yes. Giver of *Tide at the Door*. |
| Tam | `t3n4` | Yes | Yes. Not currently a giver. |
| Gravekeeper Ode | `t4n0` | Yes | Yes. Giver of *Still Here*. New talk step can collide with that offer path. |
| Guard Morne | `t4n2` | Yes | Yes. |
| Ashling | `t4n3` | Yes | Yes. Giver of *Somebody Knocking*. |
| Old Hester | `t4n4` | Yes | Yes. Talk target of *Still Here*, not a giver. Later win can reach chat. |
| Pilgrim Dov | `t5n1` | Yes | Yes. Giver of *The Hour Between*. |
| Sentinel Ara | `t5n2` | Yes | Yes. |
| Child Nim | `t5n3` | Yes | Yes. Already a talk target in *The Hour Between*. |

DJ Nyx lives in the club interior. She is not a quest talk target. That is allowed.

### Repeated puzzles against shipped quests and reactions

| New thread or line | Existing puzzle or punchline | Result |
|---|---|---|
| *The Other Price* | *The Unmarked Parcel*, *The Wax Seal*, Lettie’s coats, Bram’s fifth sack | Clear of those spends. Maren’s crate is a new well-side stamp, not *Market Shortfall*’s pried crate (`js/willowmere_quests.js` line 96). |
| *The Moved Stone* | Nadia’s cloth, *The Ninth Well*, a shoe | Clear of those spends. Sefu’s stone is his idle grain, used as a new fact. |
| *The First Fish* | Ebbe, the lamp, the drip, the scarf, the hut | Clear. Tove’s idle “fish from the shore” (`js/world.js` line 71) is setup, not the punchline. |
| *The Club Step* | Blue Hat, Desmond, crane log, tide duty, Moss’s tide step | Clear. Club step is not Moss’s step. |
| *Who Filled the Light* | Three knocks, diggers’ call, Pell, tool shed, eleven names | Those spends unused. Hill lanterns still Ode’s idle job. |
| *Down From the Gate* | Ara’s leave-a-light request, pilgrim lunch, two clocks, Dov’s button, Monday charts | Clear of those spends. Three steps overlap Dov’s shipped “go down them” and `later:win:5`. |
| `later:win:0` | Bram cleared fifth-sack habit | Clear. New fact: he did not check the road. |
| Nadia’s cloth | *The Ninth Well* | Unused. Fixed. |
| Brynja’s drip | Tove cleared; Brynja after-beat | Unused in new lines. Fixed. |

### Contradicted facts

- Moss still sitting on the step (`town_life.js` line 73) versus leaving it for an hour (`later:win:3`).
- Arvid’s wall to keep the town out (`town_life.js` line 61) versus a path that may be a welcome (`later:win:2`).
- Bram after Gorran: the old habit-versus-put-back clash is gone. Fixed.

### Open and cleared offers

Each of the six writes both offers. Cleared offers name carts back, dunes not walking toward the temple, the lake able to speak, nobody behind the cameras, wind stopped, people coming for the view. None of those cleared offers claims the dead boss still rules. `Requires: none` remains, which matches `WQ.available`. The two written texts are the repair Plato asked for. Fixed, if the implementer picks the offer from the boss flag as `04` §5 says.

### Later talks that would still chain

If an implementer follows `04` as written, later talks do not join `nextBeat`, so they do not chain after Holt or after a boss. That revision 1 failure is fixed.

They still fail a different shipped talk rule: walking up to a quest giver opens the quest, not the later line.

### Named continuity the grade was asked to check

| Check | Result |
|---|---|
| Ebbe | Unused. *The First Fish* says so. Fixed. |
| Pip’s unmarked parcel | Unused as the puzzle. Pip is only asked whose corner it is. Clear. |
| Lettie’s coats | Unused. Lettie stays `int:0:house1res`. Clear. |
| Nadia’s cloth | Unused. Fixed. |
| Blue Hat | Unused. Kiko’s real-names reveal stays hers (`town_life.js` line 69). Fixed. |
| Ashling’s knocks | Unused. Fixed. |
| Ara’s gate light | Unused as the request. Ara’s turn is leaving the watch. Clear of that shipped sentence. |
| Brynja’s drip | Unused in new lines. Fixed. |

---

## Battle-language check

Rules stay shipped. House lines still teach the numbers: Wren on Ultimate 80 and Focus, Pip on Blitz, Pell and Hester on Resolve (`js/world.js` `TOWNS`; `js/town_life.js` residents). The new pages do not repeat those numbers. Good.

| Battle word | In a line a default player hears? |
|---|---|
| Focus | Only inside `later:stood`: “You had to stop in that fight.” The word Focus is not used. The line is later talk with Bram, once in the save. |
| Resolve | Same sentence: “then you stood.” DEF is not named. Same playback limits. |
| Blitz | Assassin clause only: “You spent the last of the quiet.” Optional. |
| Classes | Default sentence works for all ten (`js/data.js` `CLASSES`). Optional clauses for all ten. A Fighter who skips the clause still hears the default, if they hear Bram. |
| Summons | Same sentence: “something answered, and this town felt it.” True if no summon was called. No card named. Recruits stay people. `03` and `04` now agree. |
| Party of three | Recruits speak once if owned; fallback if not. Roster flavor, on later talk. |

Revision 1 left this in a table. Revision 2 wrote the sentence. A default player who walks the six towns and never gets past Bram’s quest offers still may not hear it. That remaining miss is Cohesion, not a missing sentence.

---

## Revision list

Ordered by points a revision could recover. I am not doing the rewrite.

1. **Make every LATER TALK reachable on the shipped talk path, one line per talk.**  
   Recoverable: about **4** (Cohesion 1, Pacing 2, Initial draw 1).  
   Do this: say, in `04`, that a later talk plays even while that person still has a quest offer, or move each later talk to an outdoor person who is not a giver. Wren’s `later:care:0` must be hearable after Holt’s walk, before *Whispers at the Well* is finished. Bram’s sit, stand, and win must not dump in one conversation. Name the order, and name one later line per talk. Do not put these ids on the town beat list.

2. **Let `later:stood` be heard in the town of the fight, in that speaker’s voice, without sitting on a busy giver.**  
   Recoverable: about **3** (Cohesion 1, Drama 1, Characters 1).  
   Do this: keep one notice, or write one short notice per town that still says stop, stood, answered, and still stays true if no summon was called. Do not name Focus, Resolve, DEF, or a card. Do not play it during Focus. Do not chain it after `after:N`. Do not hang it only on Bram if the player may never return to Willowmere. Give the speaker a line that could only be theirs.

3. **Clear the new continuity clashes, and keep new quizzes off talk ids that already finish a shipped step.**  
   Recoverable: about **3** (Cohesion 3).  
   Do this: Moss must not leave the step he is still sitting on, or the later win must wait and the plan must say the shipped reaction wins. Arvid’s path must sit beside his wall, not against it. Dov’s later win and Ara’s three steps must not restage Dov’s shipped “go down them.” Ode’s quest needs a fact that is not another hill lantern unless the plan shows why her idle line is not the reveal. Send *The Moved Stone*, *The Club Step*, and *Down From the Gate* to talk targets who are not already the shipped quiz for Sefu, Juno, and Nim, or write that the new talk stays closed until the shipped step is done.

4. **Give the six turns a delivery that is not another two-clue quiz, and let a default walk feel one of those costs.**  
   Recoverable: about **2** (Drama 2).  
   Do this: keep the six people and the six answers. Change how the answer is found so it is not the middle quiz option after two clues. Keep them skippable if they must stay skippable, and still give the default spine one required later cost that is not Lys. Do not add a saved moral fork. Do not change battle rules.

5. **Finish the leftover character grain.**  
   Recoverable: about **2** (Characters 2).  
   Do this: Garrow’s line should not be the stray-cat tell. Vex’s fallback should not be namelessness as the whole notice. Rewrite Maren’s, Tam’s, and Ara’s offers in the grain of their `TOWNS` lines. Keep recruit names, classes, blurbs, and join stages.

If revisions 1–3 land, the draft can approach 95. Revisions 4–5 keep drama and characters from sliding.

---

## Verdict

**85 / 100. REVISE.**

Revision 2 cut the restaged reactions, the chained notices, the interior talk, the stale offers, and the blurb recitals. Six people now have to live with an answer. The remaining miss is structural: the new lines sit on quest givers the shipped talk path will not let speak, the battle notice lives only in Willowmere, and a few new facts collide with Moss, Arvid, Dov, Ode, and three shipped quizzes. The pass mark is 95. This draft goes back.
