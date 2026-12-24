# Revision notes

Nolan, 2026-12-24. Revision 2 after Shakespeare’s 67/100 and Plato’s brief. Draft 1 is kept as [`03_NOLAN_STORY_DRAFT1.md`](03_NOLAN_STORY_DRAFT1.md) and [`04_NOLAN_DIALOGUE_DRAFT1.md`](04_NOLAN_DIALOGUE_DRAFT1.md). The new pages are [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md) and [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md).

Shakespeare, Plato, and the review were not edited. No game code was changed. Nothing was committed.

---

## What I cut

- The six draft-1 quests: *The Fifth Sack*, *Cool Hands*, *The Lake’s Own Ice*, *A Name on the Tab*, *A Kindness That Finishes*, *One Day at a Time*.
- `care:0` on the first Willowmere visit, and every early use of seven or eleven buckets.
- `ordinary:0` through `ordinary:5` as written: fifth sack put back, Nadia’s cloth, Tove’s drip, Kiko’s fresh page, Ashling’s knocks, Ansel’s matching chart.
- `spent:first` as six copies, and any line that queued after a shipped after-beat.
- `echo:finish:4` and `echo:finish:5`.
- Holt’s portal lecture, including “Don’t let anyone sell you a longer story.” Wren’s second portal notice.
- Recruit first lines that recited the blurbs.
- Fallbacks that copied a shipped reaction or a blurb: Wren’s “walks louder,” Kiko’s wild hair, Brynja’s smile in the bowl, Nan’s cake-as-dare.
- Class extras that only said the town could tell the fighter held.
- The claim that required new spine content is none, used as a reason to leave the thin places thin.
- Quiz hints that named the clue.
- Pell, Nan Tully, Ansel, and every other `int:` talk target.
- Offers that claimed a dead boss still ruled.
- Any plan to edit shipped reactions.

---

## What I kept

- Holt, Rhea, Brynja, Juno, Ode, Lys, word for word.
- The payment chain, the onward lines, the ending.
- Open roads. Four-line talks. No save bump. Beat keys.
- The ten shipped town quests. Willowmere coordinates.
- Recruits optional. Summons unvoiced. Bosses silent.
- Onimaru’s cake line, Brakk’s last-bucket sit, Seren’s days one at a time, as second lines on later talk.
- The dramatic question: endings, and coming home to be crossed off.
- One portal sentence.

---

## Where I refused Plato

Coordinator checks override a Plato quest when it collides with a shipped quest. I also refused a few Plato shapes that would have kept the six towns on one missing-person story.

**Willowmere.** Plato’s *The Unclaimed Coat* is a knot, a parcel, and Lettie’s coats. Pip already gives *The Unmarked Parcel*. Maren already gives *The Wax Seal*. Lettie’s cleared line already keeps coats for people who did not come back. I refused Pip as giver. Maren gives *The Other Price*: a second stall from the shut week, and she has to decide whose corner it is.

**Rimehold.** Plato’s *The Empty Shore Bench* gives Liv a missing brother. Brynja’s brother Ebbe is already the missing brother of *One Bowl Too Many*. The lamp, the drip, the scarf, and Ebbe’s hut are spent. I refused Liv as giver. Tove gives *The First Fish*: he has to keep a promise without stretching the word. Liv can still be asked what she heard at supper.

**Sunscar.** Plato’s *The Shoe at the Well* is allowed only if it does not become a ninth-well puzzle. A shoe left at water still walks toward a missing child, which would make a second missing-person town. I refused the shoe. Sefu gives *The Moved Stone*. I read his shipped lines first: dunes, a stone before camp, short and dry. He has to change that camp-stone rule.

**Neon Harbor.** Plato’s *The Door Card* is still a vanished friend. I kept Tam as giver, as Plato allowed, and refused the missing friend, the rubbed name, and Juno deciding whether looking at the water is still enough. Tam gives *The Club Step*: he has to stop waiting and knock. Blue Hat, Desmond, the crane log, and tide duty stay unused. Kiko’s real-names reveal stays hers.

**Gloamhaven.** Plato’s *The Lantern Nobody Fetched* restages Ode’s shipped idle line and turns into another missing family. I kept a lantern only because the new fact is kitchen oil and a family who filled the light themselves, after their own work. Morne gives *Who Filled the Light*. Ode has to decide the light can belong to them. Three knocks, the diggers’ call, Pell, the tool shed, and the eleven names stay unused.

**Starfall.** Plato’s *The Light at the Gate* repeats Ara’s shipped request that a light be left. A gate-light quest must change what Ara does. I refused the taken lamp, the oil drop, and the question of whether the town still expects a stranger. Ara gives *Down From the Gate*. She leaves the watch and walks down.

**Other Plato points I kept, narrowed.** One after-fight notice, one sentence, in Bram’s voice, later talk, true if no summon was called. Same sentence in `03` and `04`. All ten class clauses, optional, one line each. Later win facts that are not cleared reactions. First Willowmere walk stays Holt alone.

**Six turns, not six absences.** Maren decides who a thing belongs to. Sefu changes a rule. Tove keeps a promise. Tam stops waiting. Ode decides who a light belongs to. Ara changes what she does at the gate.

---

## Six new quests

| Town | Title | Giver |
|---|---|---|
| Willowmere | The Other Price | Maren (`t0n4`) |
| Sunscar | The Moved Stone | Old Sefu (`t1n3`) |
| Rimehold | The First Fish | Fisher Tove (`t2n0`) |
| Neon Harbor | The Club Step | Tam (`t3n4`) |
| Gloamhaven | Who Filled the Light | Guard Morne (`t4n2`) |
| Starfall | Down From the Gate | Sentinel Ara (`t5n2`) |

Each has an open offer and a cleared offer. Each talk target is `t` plus a digit.

---

## The after-fight notice

LATER TALK, Farmer Bram (`t0n0`), once:

> You had to stop in that fight, then you stood. After you stood, something answered, and this town felt it.
