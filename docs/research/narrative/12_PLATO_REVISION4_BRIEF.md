# Revision 4 brief for Nolan

Plato, 2026-12-24. Brief after Shakespeare’s 93/100. Graded pages remain [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md) and [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md). This file does not rewrite those pages. It does not edit reviews. It does not change game code. It does not write the final lines.

Checked against [`11_SHAKESPEARE_REVIEW.md`](11_SHAKESPEARE_REVIEW.md), `js/town_life.js` (`holds` 12–20, reactions, `residents` 106–117, `linesFor` 124–126, `nextBeat` 186–191), `js/game.js` (`talkStep` 3044, `questNpc` 3229, `playBeat` 3479, `arriveInTown` 3488), `js/explore.js` talk at 1311 and `placeHere` 1243–1252, `js/world.js` `TOWNS` 55–98, Willowmere houses 1290–1291, interiors 1636–1638 and 1716–1718, `js/town_layouts.js` Starfall houses 287 and 292.

Pass mark: **95**. Aim only at the open 93 deductions. Do not reopen repairs that already landed.

---

## Coordinator notes

**1. Willowmere and Starfall default later lines sit behind house doors.** Accept. Prefer a later-visit beat. The later-visit path can work if the plan names the missing `nextBeat` condition. Do not invent a new outdoor speaker. Do not hang a new-player line on a gate.

Willowmere outdoor townsfolk are Bram `t0n0`, Wren `t0n1`, Pip `t0n2`, Holt `t0n3`, Maren `t0n4` (`js/world.js` 56–61; givers in `js/willowmere_quests.js` 7–11). All five can still open a job. There is no outdoor non-giver.

Hobb is `int:0:house0res`. Lettie is `int:0:house1res` (`js/town_life.js` 106–107; `js/world.js` 1718). Those ids fail `talkStep`’s `/^(t\d|wq:)/` test (`js/game.js` 3045) and have no `npc.quest`. Ordinary chat reaches them after the player enters the house. The doors warp to `int:0:house0` and `int:0:house1` (`js/world.js` 1290–1291, 1457). Buildings and interiors are labeled House (`js/world.js` 1290–1291, 1636–1638). The place chip names towns, shops, ladders, waystones, and caches. It does not name a house or a resident (`js/explore.js` 1243–1252). A plaza walk after Holt, or after `after:0`, does not send the player through those doors.

Starfall outdoor townsfolk: Lys `t5n0` still carries *One Hour Apart*; Dov `t5n1` and Orin `t5n4` are shipped givers; Nim `t5n3` still carries *The Hour Between*; Ara `t5n2` gives *Down From the Gate* in revision 3 (`js/world.js` 91–97; `js/town_quests.js` 19). Cass is `int:5:house1res` (`js/town_life.js` 117). Starfall house 1 is at layout 24,17 (`js/town_layouts.js` 292), same House label, same unnamed door. Cass is reachable. A default town walk still does not enter.

Revision 3 hangs Willowmere care, sit, cost, notice, win, portal, and the Tessa and Kaede fallbacks indoors, and hangs Starfall cost, notice, and the Seren fallback on Cass (`04` lines 139–154, 210–214, 310–315, 351–357, 365–368, 409–419). The open deductions are the default later walk and the care path: Willowmere care, cost, notice, and portal; Starfall cost and notice. Indoor later wins and fallbacks may stay later talk if the plan keeps them skippable. They are not this repair.

**2. Cleared reactions never expire.** Accept. `linesFor` keeps returning them. Write the visit rule below, or move the later line to a later-visit beat.

After the region boss, `reactions` still match (`js/town_life.js` 12–20, 43, 59, 69, 86, 106–117). `reactionFor` returns the first matching row. `linesFor` returns that row whenever `when` still holds (`js/town_life.js` 121–126). Nothing in the save marks a reaction as already heard. Revision 3 says a later line waits until the next talk if a shipped reaction would otherwise be replaced (`04` line 9). An implementer who follows shipped `linesFor` will keep showing Ilya’s last glaze, Liv’s snowman, Kiko’s real names, Hester’s dry stones, Hobb’s miller cart, Lettie’s coats, and Cass’s lens. The later cost or notice then waits on a next talk that never comes. Beat keys can mark a later talk as played. They cannot, today, mark a reaction as heard. No save bump was promised.

**3. Restages to confirm.** Accept. All four are still on the revision 3 pages, beside the shipped lines:

- Hobb after outskirts: “The miller’s cart came through on time.” (`js/town_life.js` 106). `later:win:0`: “The miller’s cart came on time.” (`04` 366–368).
- Liv cleared: chair for the snowman, “He’s not guarding any more. He’s retired.” (`js/town_life.js` 59). `later:cost:2` keeps the chair, then “He’s retired. I turned the chair toward the hearth.” The notice uses the same chair (`04` 262–265, 331).
- Lettie cleared: quilt of coats nobody came back for (`js/town_life.js` 107). `later:cost:0` is a torn sleeve on the hook. Kaede’s fallback, first in Lettie’s visit order, is a mended sleeve on the same hook (`04` 150–151, 250–252, 444–446).
- Maren’s cleared offer opens on the blue-cloth wagon and eleven weeks of ribbon (`04` 548; `js/town_life.js` 36). Tove’s cleared offer opens on the drip (`04` 612; `js/town_life.js` 54). Morne’s cleared offer opens on the stopped wind (`04` 669; `js/town_life.js` 81). Those offers then name the new turn. The restage is the greeting.

**4. Five costs close on the same night sentence. Four notices repeat the same report.** Accept.

Costs (`04` 253, 259, 265, 273, 281): Lettie “I suppose a night can too.” Ilya “a night can finish too.” Liv “a night can too.” Kiko “so can the next one.” Hester “a night can too.” Cass alone varies: “Lys can ask you to let them.” (`04` 289).

Notices (`04` 322–323, 330–331, 348–349, 356–357): Ilya, Liv, Hester, and Cass still carry “You stopped in that fight. Then you stood. Something answered.” Hobb and Kiko vary the stop.

**5. Pass is 95. Aim only at the open 93 deductions.** Accept.

Already landed, do not reopen: shipped spine; any-order roads; quizzes gone; later talks off busy givers; one later line per talk; a cost and a notice in each town of the fight; Moss, Arvid, Dov, Ara, Ode; Sefu / Juno / Nim talk-step collisions; care off Wren; Garrow, Vex, Seren; offers in `TOWNS` grain; boss silence; no save bump.

---

## Shakespeare findings verified

| Finding | File check | Result |
|---|---|---|
| Willowmere default later walk is two house visits | `04` lines 154 and 310. Houses labeled House. Place chip does not name them. | Verified |
| Starfall default later walk is two visits to Cass | `04` lines 210–214. House 1 unlabeled. | Verified |
| Care sits indoors after Holt | `04` `later:care:0`. Hobb’s door is unlabeled. First walk stays Holt. | Verified |
| Plaza towns can hear cost and notice outdoors, subject to the reaction rule | Ilya `t1n1`, Liv `t2n3`, Kiko `t3n1`, Hester `t4n4`. After a clear, `linesFor` still returns their cleared reactions. | Verified |
| `04` line 9’s “next talk” does not survive `linesFor` | Reactions hold for the rest of the save. `linesFor` 124–126. | Verified |
| Hobb cart, Liv chair, Lettie sleeve | As in coordinator note 3. | Verified |
| Maren, Tove, Morne cleared greetings | As in coordinator note 3. Grain, then a restage. | Verified |
| Five night closes; four matching notices | As in coordinator note 4. | Verified |
| Indoor residents can hear ordinary chat | `int:` ids fail `talkStep`. No `npc.quest`. The miss is the door. | Verified |
| `nextBeat` cannot see a later visit after `after:N` | See playback rule. | Verified |
| Hard fails | Still clear. Outdoor hearers `t0n2`, `t1n1`, `t2n3`. No battle-rule change. Ending kept. | Verified |

No remaining Shakespeare finding is rejected.

---

## Playback rule

Willowmere still has no outdoor non-giver. Starfall still has no outdoor later-talk speaker revision 3 can use without a shipped talk wait or a new giver. Indoor Hobb, Lettie, and Cass remain reachable. A default town walk still does not enter. A later-visit beat on that town walk can be heard without naming a house, without a new outdoor speaker, and without hanging care on a gate.

**First Willowmere walk:** only Holt’s shipped `arrive:0`.  
**First walk home after a boss:** only that town’s shipped `after:N`, plus the onward line if needed.

**Later-visit beat:** on a later walk into Willowmere, after `arrive:0` has already played, one new beat may carry Hobb’s care. On a later walk into Willowmere after `after:0` has already played, later-visit beats may carry Lettie’s cost, Hobb’s notice, and, once the portal has been used and the player has come home, Lettie’s portal sentence. On a later walk into Starfall after `after:5` has already played, later-visit beats may carry Cass’s cost and notice. Voices may stay Hobb, Lettie, and Cass. The town walk hears the beat. The house door is not required.

**The exact condition `nextBeat` does not have today:** the prior beat key (`beat:arrive:0`, `beat:after:0`, or `beat:after:5`) was already set when this walk into the town began. Shipped `holds` knows `cleared`, `quest`, and `finished` only (`js/town_life.js` 12–20). It does not read `beat:` keys. `nextBeat` skips a beat whose own key is already set, then plays the first remaining beat whose `when` holds (`js/town_life.js` 186–191). `playBeat` writes the current beat’s key before the lines show, then asks `nextBeat` again on the same map (`js/game.js` 3479–3484). `arriveInTown` plays whatever `nextBeat` returns on walking in (`js/game.js` 3488–3494).

If a new beat sits on that list with only `when: cleared`, it can chain on the first walk home as soon as `after:N` closes, because the clear flag is already true. If the plan waits on `beat:after:N`, that key is written before the after-beat is even shown. The same callback would then treat the later-visit beat as ready. The same trap sits on care after Holt: `playBeat` writes `beat:arrive:0`, then asks again.

**Beat keys already in the save can carry the later-visit test.** The plan must say the new beat plays only when that prior key was already set at the start of this walk, and that the new beat does not play in the `playBeat` chain on the visit that plays Holt or `after:N`. One later-visit beat per later walk, so cost and notice do not chain with each other either. `holds` also cannot see the portal today. Portal unlock is the shipped level gate. A universe visit is already marked in `ws.keys` (`wq-seen:<universe>`). Name those existing facts. **No save bump.** No visit-count field. Do not add these later-visit beats to the shipped arrive or after texts. Do not play them during Focus. Do not hang care, cost, notice, or the portal on `t0gate`.

Sunscar, Rimehold, Neon Harbor, and Gloamhaven may keep later ordinary talk on Ilya, Liv, Kiko, and Hester. Those lines still need the reaction rule. Do not put later ordinary talks on the town beat list.

---

## Reaction rule

A later ordinary line must not replace a cleared reaction forever.

**Visit rule:** after the clear, the shipped reaction plays on the first ordinary talk with that speaker. The later line may play on the next talk with that speaker. Mark that next talk with a `beat:<id>` key already allowed for once-only lines. The first talk does not write the later line’s key. After the later line has played, shipped `linesFor` may return the reaction again. A later ordinary talk must not keep replacing the reaction on every visit.

Or move that later line to a later-visit beat. A town beat does not go through `linesFor`, so it does not replace the reaction.

Willowmere and Starfall default later lines should take the later-visit path. Ilya, Liv, Kiko, and Hester still need this visit rule, or the same later-visit move. Kiko still waits if *The Empty Shift* talk is open. Hester still waits if *Still Here* talk is open. One later line per talk stays.

---

## Restages to cut

Shipped lines still win. Do not edit a shipped reaction so a new line can fit.

- Hobb’s later win must not report the miller’s cart on time again. The latch may stay if it is a new morning.
- Liv’s cost and notice must not spend the snowman’s retirement or the chair she already gave him. The snowman stays retired.
- Lettie’s cost must not fill the same hook Kaede’s fallback just used, and it must sit beside her coat quilt without restaging coats or sleeves on that hook.
- Maren’s, Tove’s, and Morne’s cleared offers must not open on the shipped cleared punchlines: the blue-cloth wagon and eleven weeks of ribbon; the drip; the stopped wind. Open offers may keep `TOWNS` grain. Cleared offers may name that the carts, the lake, or the wind have changed, then the new turn, without repeating the shipped greeting.

Hobb’s later win is not on the default two-talk walk. It is still a continuity miss. Cut the restage.

---

## Refrain and notice rewrites Nolan must make

Keep one quiet lean toward an ending. Do not close five costs on “a night can too” or “a night can finish too,” and do not keep Kiko’s twin “so can the next one” as the same close. Cass may still point at Lys. Each cost still lets one ordinary thing end. None is a speech about destiny. None locks a road.

Keep each notice’s local image. Rewrite Ilya, Liv, Hester, and Cass so the stand is not the same “You stopped in that fight. Then you stood. Something answered.” Same meaning in every town: the fighter had to stop, then stood, then something answered, and that town felt it. True if no summon was called. Do not name Focus, Resolve, DEF, or a card. Do not play a notice during Focus. Hobb and Kiko already vary the stop; leave those two unless a later-visit move needs a voice check.

Do not write the replacement lines in this brief.

---

## What revision 4 still has to recover

From the 93 review, still open:

- Cohesion: Willowmere and Starfall default later lines behind house doors; cleared reactions that never expire; the named restages.
- Pacing: Willowmere and Starfall ask for a house search the town walk never names.
- Initial draw: Hobb’s care sits behind that same unlabeled door.
- Drama: five costs close on one night sentence.
- Characters: four notices share one report.

If the later-visit playback, the reaction rule, the restage cuts, and the refrain and notice rewrites land, the draft can reach 95.

Nolan writes revision 4 next. Do not implement. Do not commit this brief as a story rewrite.
