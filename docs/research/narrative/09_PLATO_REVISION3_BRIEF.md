# Revision 3 brief for Nolan

Plato, 2026-12-24. Brief after Shakespeare’s 85/100. Graded pages remain [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md), [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md), and [`07_NOLAN_REVISION.md`](07_NOLAN_REVISION.md). This file does not rewrite those pages. It does not edit reviews. It does not change game code.

Checked against `js/game.js` (`talkStep` 3044, `questNpc` 3229, `playBeat` 3479, `willowmereOffers` 3197), `js/explore.js` talk at 1311, `js/willowmere_quests.js` givers, `js/town_quests.js` givers and talk steps, `js/town_life.js` reactions, `nextBeat` 186, `js/world.js` `TOWNS` 55 and `addTownsfolk` 1297, `js/data.js` `RECRUITS`.

Pass mark for the next grade: **95**. Continuity repairs alone will not reach it. Aim at every open deduction in the 85 review.

---

## Coordinator notes

**1. Later talks on quest givers fail because `questNpc` opens the quest before ordinary chat.** Accept the order. Accept the Willowmere giver list. Accept the other-town outdoor non-giver names. Reject one clause: the gate is not a free later-talk speaker while its scout is open.

Talk on a townsperson calls `onQuestNpc`, which is `questNpc` (`js/game.js` 3605; `js/explore.js` 1311). `questNpc` first runs `talkStep`. If that returns a step, the quiz plays and `questNpc` returns true (`js/game.js` 3230–3231). Next it reads `npc.quest`. If that is set and an offer, reminder, or turn-in remains, it opens the quest and returns true (`js/game.js` 3232–3255). Ordinary `linesFor` chat runs only when `questNpc` returns false (`js/explore.js` 1314). A single open job goes straight to the offer (`js/game.js` 3261). “Just passing through” exists only when two or more jobs are open (`js/game.js` 3246–3253).

Willowmere outdoor givers, all five: Bram `t0n0`, Wren `t0n1`, Pip `t0n2`, Holt `t0n3`, Maren `t0n4` (`js/willowmere_quests.js` 6–11). Wren already offers *Whispers at the Well* with `requires` empty (`js/willowmere_quests.js` 65). Bram already offers *Trampled Furrows* (`js/willowmere_quests.js` 51).

Willowmere house residents: Hobb `int:0:house0res`, Lettie `int:0:house1res` (`js/town_life.js` 106–107; `js/world.js` 1718). Those ids fail `talkStep`’s `/^(t\d|wq:)/` test (`js/game.js` 3045). They have no `npc.quest`. Ordinary chat reaches them.

Gate id `t0gate` does match `t\d`, so `talkStep` can see it (`js/world.js` 1303). The gate is still a scout giver: `quest: ri` is a number, and `questNpc` opens that region’s scout while the scout is unfinished (`js/game.js` 3233–3236; `js/world.js` 1084, 1303). After the scout is done, ordinary gate chat can play. Until then, a later line on the gate does not play.

Other towns, shipped outdoor non-givers, confirmed against `TOWNS` and against `js/town_quests.js` 15–20:

| Town | Shipped outdoor non-givers |
|---|---|
| Sunscar | Ilya `t1n1`, Sefu `t1n3`, Nadia `t1n4` |
| Rimehold | Sten `t2n2`, Liv `t2n3`, Arvid `t2n4` |
| Neon Harbor | Kiko `t3n1`, Juno `t3n2`, Tam `t3n4` |
| Gloamhaven | Vale `t4n1`, Morne `t4n2`, Hester `t4n4` |
| Starfall | Lys `t5n0`, Ara `t5n2`, Nim `t5n3` |

Shipped outdoor givers in those towns: Qasim, Rhea, Tove, Brynja, Raz, Moss, Ode, Ashling, Dov, Orin. Gates `t1gate`–`t5gate` match talk and carry the same scout `quest: ri`.

Revision 2 then makes Sefu, Tam, Morne, and Ara givers (`04` §5). After that change they stop being free later-talk speakers while their new jobs are open. Maren is already a shipped giver.

**2. A later talk may sit on a non-giver. If it must sit on a giver, the later line plays only after that person’s shipped quests are done. Wren’s reason to care cannot wait. Prefer a non-giver.** Accept.

When every job on a giver is done, `willowmereOffers` is empty (`js/game.js` 3197–3199) and ordinary chat can run. That wait is the whole of Wren’s chain: *Whispers at the Well*, then *The Borrowed Bell* (`js/willowmere_quests.js` 65, 73). `later:care:0` is written for after Holt’s walk (`04` lines 132–140). A default new player who talks to Wren hears watch signs. Move that line to a speaker ordinary chat can reach on that later walk.

**3. One later line per talk. Name the order if one person has more than one line across visits.** Accept.

Revision 2 puts `later:sit:0`, `later:stood`, and `later:win:0` on Bram, and `later:care:0`, `later:portal`, and Tessa’s fallback on Wren (`04` §2–4). Nothing in the shipped talk path plays one planned later line and stops. The plan must say one later line per talk, and it must name visit order.

**4. The stop / stood / answered notice is heard in the town of the fight, in a speaker who is not a busy giver, in that speaker’s own grain. Same meaning in each town. True if no summon was called. Do not name Focus, Resolve, DEF, or a card.** Accept as the required repair.

Revision 2 hangs one notice on Bram in Willowmere, once in the save (`03` §2; `04` `later:stood`). A player who beats Glaciera and never returns to Willowmere never hears it. Bram is a giver, so even a return may open *Trampled Furrows*. The sentence is a report any town could hear.

**5. Continuity clashes.** Accept. Each clash below was opened in the files.

**6. Drama.** Accept the direction, with the limits named. Keep the six turns and the six people. Change delivery so it is not six copies of two clues and a middle quiz option. Let the clues show the answer. Let the talk be the speaker hearing it and living with it. A default walk hears one private cost after a boss, on a later visit or a later talk with a non-giver, without taking the optional quest. No saved moral fork. No battle-rule change. Optional quests stay optional.

**7. Playback proposal.** Accept as a proposal to test. Shipped `nextBeat` cannot see “later walk into this town after `after:N` is already set.” Detail is in the playback section. Later talk with a non-giver is safer. No save bump unless a new field is truly required.

**8. Character leftovers.** Accept. Garrow’s cats, Vex’s nameless fallback, Seren’s fists, and the task-text offers are all on the revision 2 pages. Blurbs are in `js/data.js` 658–661.

**9. Pass is 95. Aim at every open deduction.** Accept.

---

## Shakespeare findings verified

| Finding | File check | Result |
|---|---|---|
| Later talk never reaches the player while a quest offer is open | `questNpc` returns true on an open offer (`js/game.js` 3229–3238). Explore then returns without `linesFor` (`js/explore.js` 1311–1314). Wren, Bram, Qasim, Moss, Dov, Holt, Rhea, Brynja, Raz, and Ashling are givers. Revision 2 sits `later:care:0`, `later:sit:0`, `later:stood`, `later:win:0`, `later:win:1`, `later:win:3`, `later:win:5`, `later:portal`, and several fallbacks on those givers. | Verified |
| `later:stood` lives only on Bram, once, in Willowmere | `03` §2 and `04` §2. Bram is giver `t0n0`. | Verified |
| Ode’s lantern job is already her idle line | `TOWNS` Gloamhaven: “I leave the little lanterns burning for the families who come after work” (`js/world.js` 85). *Who Filled the Light* uses a hill lantern again (`04` §5). Kitchen oil is a new fact. The object is still her shipped job. | Verified |
| Dov already says someone ought to go down the steps | After *The Hour Between*: “Somebody ought to go down them” (`js/town_life.js` 92). *One Hour Apart* already uses the pilgrim steps as a clue site (`js/town_quests.js` 154). `later:win:5` walks Dov down three steps. Ara’s turn-in walks Ara down three steps (`04` lines 211–213, 503). | Verified |
| Moss still sitting on his step | Cleared Moss: “I’m still sitting on it. So.” (`js/town_life.js` 73). `later:win:3`: “I left my step for an hour.” | Verified |
| Arvid’s yeti wall | Cleared Arvid: yetis “building something. I believe it’s a wall to keep us out” (`js/town_life.js` 61). `later:win:2`: a path wide enough for a person, perhaps a welcome. Same scholar, opposite news. | Verified |
| Quiz collisions on Sefu, Juno, and Nim | `talkStep` returns the first open match in `WQ.entries` (`js/game.js` 3044–3048). Sefu `t1n3` already answers *Nine Wells* (`js/town_quests.js` 43). Revision 2 makes Sefu the giver of *The Moved Stone*, so a walk-up during that open talk step hears the old quiz, not the new offer. Juno `t3n2` already answers *Tide at the Door* (line 110). *The Club Step* sends a second quiz to Juno. Nim `t5n3` already answers *The Hour Between* (line 167). *Down From the Gate* sends a second quiz to Nim. | Verified. Sefu’s clash is giver-versus-shipped-talk, not a second quiz on Sefu. The walk-up steal is real either way. |
| `later:care:0` when-clause is tangled | `04` line 136: “Wren has not yet spoken her cleared buckets line is not required.” | Verified |
| Bram and Wren carry stacked later lines | `04` §2–4. | Verified |
| Wren’s care waits behind *Whispers at the Well* | Wren giver from the first visit. `questNpc` opens that offer first. | Verified |
| Six threads still deliver as two clues and a middle quiz | `04` §5. Each talk step marks the middle option **Right**. | Verified |
| Default spine still adds no private cost | Optional quests (`03` §11). `later:stood` reports a stand. It does not cost the win. | Verified |
| Six turns rhyme as small local corrections | `03` §9; `04` §5. | Verified |
| Garrow cats, Vex nameless fallback, Seren fists | Garrow blurb “soft spot for strays”; line asks who fed the quay cats (`04` 285–286). Vex blurb “Nobody knows where Vex came from”; fallback “without a name” (`04` 298). Seren blurb “fists like sunrise”; line opens on fists in sleeves (`04` 313). | Verified |
| Quest offers sound like task text | Maren “Walk and see if they mean to stay.” Tam “Find out if knocking gets you written down.” Ara “Find whether watching is still the job.” (`04` §5) | Verified |
| Talk ids `t0n4` and the rest can open | Outdoor `t` plus a digit matches `talkStep`. | Verified, and still not enough: a giver id can open a quest panel and still hide a later line. |

No Shakespeare continuity finding is rejected.

One extra engine fact the revision must also obey: a new talk step on a shipped giver can steal that giver’s turn-in. `talkStep` runs before the offer path. If Ode is the new talk target of *Who Filled the Light* and *Still Here* is ready to turn in, the new quiz can play first. Ode’s shipped talk target is Hester, not Ode (`js/town_quests.js` 138), so Ode’s own walk-up is the *Still Here* offer path until a new talk step claims it.

`WQ.available` still only checks listed quest ids (`js/willowmere_quests.js` 252). Open and cleared offer texts stay required.

`addQuestGivers` writes one giver key onto `npc.quest` (`js/world.js` 1136–1138). A second quest for Tove, Maren, or any other shipped giver must reuse that same key.

---

## Safe speakers for later talk

Ordinary later talk reaches the player only when `questNpc` returns false. Prefer these people. Do not put a later line on a busy giver.

**Always reachable for ordinary chat** (no shipped giver job, no shipped talk step):

| Town | Outdoor | Indoor |
|---|---|---|
| Willowmere | none of the five townsfolk | Hobb, Lettie |
| Sunscar | Ilya `t1n1` | Yusra, Bashir |
| Rimehold | Liv `t2n3` | Oda, Per |
| Neon Harbor | Tam `t3n4` only while he stays a non-giver | Imani, Grandpa Sook |
| Gloamhaven | Morne `t4n2` only while he stays a non-giver | Pell, Nan Tully |
| Starfall | Ara `t5n2` only while she stays a non-giver | Ansel, Cass |

House residents can hear later talk. They are indoors. Use them when the town has no outdoor non-giver, which is Willowmere today. Do not use an `int:` id as a quest talk step.

**Reachable after a named shipped step, still not givers:**

| Town | Speaker | Wait until |
|---|---|---|
| Sunscar | Sefu `t1n3` | *Nine Wells* talk is done, and only if revision 3 does not make him a giver |
| Sunscar | Nadia `t1n4` | *The Ninth Well* talk is done |
| Rimehold | Sten `t2n2` | *The Lamp on the Ice* talk is done |
| Rimehold | Arvid `t2n4` | *One Bowl Too Many* talk is done |
| Neon Harbor | Kiko `t3n1` | *The Empty Shift* talk is done |
| Neon Harbor | Juno `t3n2` | *Tide at the Door* talk is done |
| Gloamhaven | Vale `t4n1` | *Somebody Knocking* talk is done |
| Gloamhaven | Hester `t4n4` | *Still Here* talk is done |
| Starfall | Lys `t5n0` | *One Hour Apart* talk is done |
| Starfall | Nim `t5n3` | *The Hour Between* talk is done |

**Gates** `t0gate`–`t5gate`: ordinary chat after that region’s scout is done. Do not hang Wren’s care, or any line a new player should hear after Holt, on a gate.

**Unsafe for later talk while their jobs remain:** Bram, Wren, Pip, Holt, Maren, Qasim, Rhea, Tove, Brynja, Raz, Moss, Ode, Ashling, Dov, Orin. Also Sefu, Tam, Morne, and Ara for as long as revision 3 keeps them as the six new givers.

Willowmere has no outdoor townsfolk who can speak a later line after Holt’s first walk. Put `later:care:0` on Hobb or Lettie, or on another speaker ordinary chat can reach. Do not leave it on Wren.

After a boss, the default private cost and the stop / stood / answered notice should sit on a safe speaker in **that** town:

| Town of the fight | Prefer for later talk |
|---|---|
| Willowmere | Hobb or Lettie |
| Sunscar | Ilya |
| Rimehold | Liv |
| Neon Harbor | Kiko after *The Empty Shift*, or Juno after *Tide at the Door*. Tam only if he is no longer a giver. |
| Gloamhaven | Vale after *Somebody Knocking*, or Hester after *Still Here*. Morne only if he is no longer a giver. |
| Starfall | Lys after *One Hour Apart*. Nim after *The Hour Between*. Ara only if she is no longer a giver. |

Juno and Lys are town voices. A later talk with them is allowed if it does not chain after `after:N` and does not restage the after-beat. Give each notice that speaker’s grain.

If one safe speaker carries more than one later line, name the order across visits. One line per talk.

---

## Quiz targets to avoid

Do not send a new talk step to an id that already finishes a shipped talk step, unless the plan writes that the new talk stays closed until that shipped step is done, and that the shipped step wins if both are open.

Avoid as a new quiz while the shipped step can still be open:

- Sefu `t1n3` (*Nine Wells*)
- Nadia `t1n4` (*The Ninth Well*)
- Sten `t2n2` (*The Lamp on the Ice*)
- Arvid `t2n4` (*One Bowl Too Many*)
- Kiko `t3n1` (*The Empty Shift*)
- Juno `t3n2` (*Tide at the Door*)
- Vale `t4n1` (*Somebody Knocking*)
- Hester `t4n4` (*Still Here*)
- Lys `t5n0` (*One Hour Apart*)
- Nim `t5n3` (*The Hour Between*)

Also avoid a new talk step on a shipped giver whose own offer path is still the player’s way to turn that quest in: Ode `t4n0`, Qasim `t1n0`, Pip `t0n2`, and the other givers listed above. Pip can finish a started quest talk, because `talkStep` runs first. Pip still cannot carry a later ordinary line while *The Unmarked Parcel* is open.

Safer quiz or hearing targets, if the six givers stay:

- Willowmere: there is no outdoor non-giver townsfolk. Pip may hear a started quest. A later ordinary line still cannot sit on Pip.
- Sunscar: Ilya `t1n1`
- Rimehold: Liv `t2n3`
- Neon Harbor: Tam only if he is not the giver. Otherwise Kiko after *The Empty Shift*.
- Gloamhaven: Morne only if he is not the giver. Otherwise Vale after *Somebody Knocking*.
- Starfall: Ara only if she is not the giver. Otherwise Nim only after *The Hour Between*, or Lys after *One Hour Apart*.

No `int:` talk step. Gates match `talkStep` and are still scouts.

---

## Playback rule for the later cost

**First walk home after a boss:** only that town’s shipped `after:N`, plus the shipped onward line if needed.

**Later-visit beat, as proposed:** on a later walk into that town, after the `after:N` key is already set, one new beat may play.

Shipped `nextBeat` cannot see that condition today. `holds` knows `cleared`, `quest`, and `finished` only (`js/town_life.js` 12–20). It does not read `beat:` keys. `nextBeat` skips a beat whose own key is already set, then plays the first remaining beat whose `when` holds (`js/town_life.js` 186–191). `playBeat` marks the current beat, then immediately asks `nextBeat` again on the same map (`js/game.js` 3479–3484).

If a new beat sits on that list with only `when: cleared`, it can chain on the first walk home as soon as `after:N` closes, because the clear flag is already true. If the plan instead waits on `beat:after:N`, that key is written before the after-beat is even shown (`js/game.js` 3480). The same callback would then treat the later-visit beat as ready. A later walk is not a shipped `holds` test. “Left this town after the after-beat” is not a save field today.

**The plan must name the extra condition** if it uses a later-visit beat. That condition can use beat keys already in the save. It must also say the new beat does not play in the `playBeat` chain on the visit that plays `after:N`. No save bump unless a new field is truly required. Do not add a visit-count field to buy this.

**Later talk is safer.** Talking does not call `nextBeat`. A later talk with a non-giver, one line, after `after:N` has played, needs no new beat condition and no save field. Prefer that path for the default private cost and for the stop / stood / answered notice.

Do not put later talks or the later cost on the town beat list. Do not chain them after Holt or after `after:N`. Do not play them during Focus.

Rewrite `later:care:0`’s when-clause so an implementer cannot gate it on Wren’s buckets line. The care line itself still does not speak seven or eleven.

---

## What Nolan should change

Keep shipped beats, reactions, ten town quests, Willowmere coordinates, ending, open roads, boss silence, and recruit names. Do not write the final lines in this brief. Do not edit `03` or `04` here. Revision 3 is Nolan’s rewrite of those pages.

### Every later talk

- Move each later talk off a busy giver, or write that it plays only after that person’s shipped jobs, and after any new job on that same giver, are done.
- Wren’s care cannot take the second path.
- One later line per talk. Name visit order.
- Stop / stood / answered: one short notice in the town of the fight, safe speaker, that speaker’s grain, same meaning in each town. True if no summon was called. No Focus, Resolve, DEF, or card. Not during Focus. Not chained after `after:N`. Not only on Bram.
- Later win facts: new mornings that do not contradict Moss, Arvid, or Dov, and that do not restage Ara’s three steps.
- Portal sentence: not on Wren while *Whispers at the Well* or *The Borrowed Bell* can still open.
- Recruit fallbacks that currently sit on Holt, Wren, Rhea, Brynja, Raz, Ashling, Morne, or Dov: move them to safe speakers, or write the after-quests wait and the one-line-per-talk order.

### Default private cost

A default walk, after a boss, hears one private cost in that town without taking the optional quest. Later talk with a safe speaker is the preferred delivery. This is the cost the optional homework cannot be the only carrier of. It is not a saved moral fork. It is not a battle-rule change. Lys still asks the ending question. The six quests stay skippable.

### Each of the six quests

Keep the six people and the six answers. Change how the answer is found. Two clues, then a middle quiz option, then gold, is the shipped town-quest shape already used ten times (`js/town_quests.js`). The clues may show the answer. The talk may be the speaker hearing it and living with it. Offers should sound like the people in `TOWNS`, not like task text.

**Willowmere — The Other Price, Maren.** Keep Maren and the shut-week corner. Rewrite the open offer in Maren’s grain (`TOWNS` 61: the blue-cloth wagon, waiting). Do not restage Pip’s parcel, the wax seal, Lettie’s coats, or Bram’s fifth sack. Pip may remain a quest hearer. Pip cannot carry a later ordinary line. Say how the player reaches Maren’s talk if her shipped jobs are still open: reuse giver key `maren`.

**Sunscar — The Moved Stone, Sefu.** Keep Sefu’s camp-stone rule if he stays the speaker of the turn. Do not leave his new offer behind *Nine Wells*’ open talk on the same id without saying which walk-up wins. Do not quiz Sefu, Nadia, or Qasim as a second Nine Wells. Prefer Ilya as a hearer if a hearer is still needed. Do not restage Nadia’s cloth, the false well, or a shoe.

**Rimehold — The First Fish, Tove.** Keep Tove and the stretched word. Reuse giver key `tove`. Do not mention Ebbe, the lamp, the drip, the scarf, or a hut. Liv may hear the quest. Liv is also a safe later-talk speaker, so do not stack Tove’s quiz and a later cost on Liv in the same talk.

**Neon Harbor — The Club Step, Tam.** Keep Tam and the knock. Do not quiz Juno. Do not use Blue Hat, Desmond, the crane log, or tide duty. If Tam stays giver, later talks move off Tam. A hearer, if still needed, waits until that person’s shipped talk is done.

**Gloamhaven — Who Filled the Light, Morne.** Keep the family who filled a light after their own work. Do not make Ode’s shipped lantern round the reveal again unless the plan shows why her idle line is not the punchline. Do not send the new talk to Ode while *Still Here* still uses her offer path, unless the plan says which walk-up wins. Do not use three knocks, the diggers’ call, Pell, the tool shed, or the eleven names. Vale or Hester may hear only after their shipped talks.

**Starfall — Down From the Gate, Ara.** Keep Ara leaving a watch she has kept. Do not walk her down the same three steps Dov already named, and do not give Dov a later win that restages “somebody ought to go down them.” Do not quiz Nim while *The Hour Between* can still claim `t5n3`. Do not repeat Ara’s leave-a-light request, the pilgrim lunch, the two clocks, Dov’s button, or Monday charts.

### Continuity repairs, named

- Moss stays on the step he is still sitting on, or the later win waits and the shipped reaction wins.
- Arvid’s later news sits beside the wall. It does not turn the wall into a welcome.
- Dov’s later win and Ara’s walk do not restage the shipped steps line.
- Ode’s quest needs a fact that is not another hill lantern, or a written reason the idle line is not the reveal.

### Character leftovers

- Garrow’s line should not be the stray-cat tell.
- Vex’s fallback should not be namelessness as the whole notice. The owned high-path line can stay if it is still Vex.
- Seren’s line should not open on fists as the blurb’s sunrise tell. Days one at a time may stay as a second beat if it is still hers.
- Rewrite Maren’s, Tam’s, and Ara’s offers, and any other offer that still reads as task text, in the grain of their `TOWNS` lines.
- Keep recruit names, classes, blurbs, and join stages.

### Open deductions this revision still has to cover

From the 85 review, still open until revision 3 lands:

- Drama: quiz delivery; default spine with no private cost; six local corrections that do not change the walk toward Lys. Repair delivery and add the default later cost. Do not make the six quests required.
- Cohesion: giver talk path; Willowmere-only battle notice; Ode, Dov, Ara, Moss, Arvid; quiz collisions; tangled care when-clause.
- Pacing: stacked later lines; Wren’s delayed care; six extra quiz panels. One line per talk, a reachable care line, and a delivery that is not another quiz, cover these.
- Initial draw: Wren’s care path.
- Characters: leftover blurb tells; generic `later:stood`; task-text offers.

---

## Pass target

**95 / 100.**

Revision 2 already holds the hard fails, the shipped spine, open and cleared offers, outdoor quest ids, boss silence, and the un-named battle sentence. The remaining miss is still structural: later lines sit where `questNpc` will not let them speak, the battle notice lives only in Willowmere, a few new facts collide with shipped lines, and the six turns still play as quizzes.

Nolan writes revision 3 next. Do not implement. Do not commit this brief as a story rewrite.
