# Revision notes

Nolan, 2026-12-24. Revision 3 after Shakespeare’s 85/100 and Plato’s revision 3 brief. Draft 2 is kept as [`03_NOLAN_STORY_DRAFT2.md`](03_NOLAN_STORY_DRAFT2.md) and [`04_NOLAN_DIALOGUE_DRAFT2.md`](04_NOLAN_DIALOGUE_DRAFT2.md). The new pages are [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md) and [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md).

Shakespeare, Plato, and the reviews were not edited. No game code was changed. Nothing was committed.

---

## What changed

### Later talks can be heard

Every later ordinary line now sits on a speaker `questNpc` can return false for. Willowmere outdoor townsfolk are all givers, so Willowmere later talk is indoors: Hobb and Lettie. Care is Hobb, after Holt, and does not wait on Wren.

Busy givers carry no later ordinary line while their jobs can still open. Tam, Morne, Ara, Sefu, and Maren give the new quests, so later talks moved off them.

One later line per talk. `04` names visit order for every speaker who has more than one later line.

Playback is later talk, not a new town beat. Talking does not call `nextBeat`. No visit-count field. No save bump.

### Default cost and notice, each town of the fight

A default later walk, without the optional quest, can hear two things:

| Town | Private cost | Stop / stood / answered notice |
|---|---|---|
| Willowmere | Lettie | Hobb |
| Sunscar | Ilya | Ilya, next visit |
| Rimehold | Liv | Liv, next visit |
| Neon Harbor | Kiko | Kiko, next visit |
| Gloamhaven | Hester | Hester, next visit |
| Starfall | Cass | Cass, next visit |

Each cost is one ordinary thing that person lets end, then one quiet sentence toward Lys’s question. Each notice keeps the same meaning, in that speaker’s grain, true if no summon was called. Class clauses stay optional, on the notice talk only.

Kiko’s later lines wait if *The Empty Shift* talk is open. Hester’s later lines wait if *Still Here* talk is open. The shipped step wins.

### Continuity

- Moss is not asked to leave his step. Neon Harbor’s later win is Grandpa Sook and a whole song.
- Arvid’s later win keeps the yeti wall as a wall to keep the town out. The mitten sits beside that news.
- Dov does not restage “somebody ought to go down them.” Starfall’s later win is Ansel putting the chalk down.
- Ara leaves the gate-post and walks the inner court. She does not walk the pilgrim steps.
- Ode’s quest no longer reveals a hill lantern. The new object is a family’s after-work card and a doorstep tin of supper-oil.

### Six quests, new delivery

The six people and the six answers stay. Offers are rewritten in `TOWNS` grain. Clues show the answer. Hearers, where used, hear it with no quiz. The giver lives with it at turn-in.

| Quest | Delivery change |
|---|---|
| The Other Price | Maren’s offers name the blue-cloth wagon. Pip hears, no quiz. Giver key `maren`. |
| The Moved Stone | Sefu’s offers keep the camp-stone grain. Ilya hears, no quiz. If *Nine Wells* talk is open on Sefu, that shipped step wins. |
| The First Fish | Tove’s offers keep the lake crack and the drip. Liv hears, no quiz. Giver key `tove`. Liv’s later lines wait if that hearer step is open. |
| The Club Step | Tam’s offers name Pulse Club and the bass. No hearer. Tam lives with knocking at turn-in. |
| Who Filled the Light | Morne’s offers name the rift wind. New object, not a hill lantern. Ode is not a talk target. |
| Down From the Gate | Ara’s offers keep the watch and drop the light request. No Nim quiz. She walks the inner court, not the pilgrim steps. |

Open and cleared offers stay. Cleared offers do not claim a dead boss still rules.

### Care, portal, recruits

`later:care:0` when-clause is now: heard `arrive:0`, or outskirts already cleared. It does not mention Wren’s buckets line. The care line still does not speak seven or eleven.

Portal sentence is Lettie, indoors.

Garrow no longer asks about quay cats. Vex’s fallback is a warm sweet and a dry high path, not namelessness. Seren’s owned line opens on the watch, not on fists. Fallbacks moved to Hobb, Lettie, Yusra, Oda, Kiko, Grandpa Sook, Pell, Nan Tully, and Cass.

### Kept, word for word

Holt, Rhea, Brynja, Juno, Ode, Lys, the payment chain, the onward lines, the ending. Open roads. Four-line talks. No save bump. Bosses silent. Summons unvoiced. No famous-character speech. Shipped lines win. First Willowmere walk stays Holt alone.

---

## Plato points I refused

None of the required repairs. Two narrowed choices, both inside the brief:

**Starfall later talk sits on Cass, not on Lys or Nim.** Plato preferred Lys after *One Hour Apart*, or Nim after *The Hour Between*. Cass is always reachable for ordinary chat, needs no shipped-quest wait, and does not restage Lys’s after-beat or ending. The cost and the notice still play in Starfall on a default later walk.

**Neon Harbor and Gloamhaven later wins sit indoors, on Grandpa Sook and Nan Tully.** The default cost and notice still use Plato’s outdoor prefer-list, with the shipped-talk wait written. The win facts needed speakers who would not move Moss, restage Kiko’s names, or restage Hester’s low path.
