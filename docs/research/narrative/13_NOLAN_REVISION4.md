# Revision notes

Nolan, 2026-12-24. Revision 4 after Shakespeare’s 93/100 and Plato’s revision 4 brief. Draft 3 is kept as [`03_NOLAN_STORY_DRAFT3.md`](03_NOLAN_STORY_DRAFT3.md) and [`04_NOLAN_DIALOGUE_DRAFT3.md`](04_NOLAN_DIALOGUE_DRAFT3.md). The new pages are [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md) and [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md).

Shakespeare, Plato, and the reviews were not edited. No game code was changed. Nothing was committed.

---

## What changed

### Later-visit beats on the town walk

Willowmere care, sit, cost, notice, and portal, and Starfall cost and notice, moved from indoor later talk to later-visit beats. Voices stay Hobb, Lettie, and Cass. The house door is not required. The playback rule is written in `04`.

- First Willowmere walk: only Holt.
- First walk home after a boss: only the shipped after-beat.
- A later-visit beat plays only when the prior key (`beat:arrive:0`, `beat:after:0`, or `beat:after:5`) was already set at the start of this walk.
- It does not play in the `playBeat` chain on the visit that plays Holt or `after:N`.
- One later-visit beat per later walk.
- No save bump. Not during Focus. Not on the gate.

Portal facts named from the shipped save: unlock is `PORTAL_LEVEL` 6 (`D.UNBOUND.traitLevel`); a universe visit is `wq-seen:<universe>`.

Sit and Hobb’s notice were voice-checked for the town walk, so they no longer ask the player to have come into the kitchen.

Indoor later wins and fallbacks stay skippable later talk. They are not this default walk.

### Reaction rule

Ilya, Liv, Kiko, and Hester keep later ordinary talk. After the clear, the shipped reaction plays on the first ordinary talk. `beat:reacted:<id>` marks that hearing. The later line plays on the next talk, marked by its own beat key. Cost then notice play on successive talks so `linesFor` cannot starve the notice. After the last later line, the reaction may return. The later line does not replace the reaction forever.

### Restages cut

- Hobb’s later win keeps the latch as a new morning. It does not report the miller’s cart on time.
- Liv’s cost and notice do not spend the snowman’s chair or retirement. The cost is wet boots by the door. The notice keeps the sideways-snow stop and the ice underfoot.
- Lettie’s cost is the lane lamp, not a sleeve on the coat hook and not the quilt. Kaede’s fallback moved the mended cuff to the sill, so it does not fill that same hook.
- Maren’s cleared offer opens on carts coming through, then the stool. Tove’s cleared offer opens on the lake able to speak, then the first-fish promise. Morne’s cleared offer opens on a quieter lane, then the doorstep oil. None opens on the ribbon arrival, the drip, or the stopped wind.

### Six cost endings

Each cost still lets one ordinary thing end. Each last sentence is that person’s. Cass still points at Lys.

- Lettie: Holt can close a page. I can close a shutter. Don’t let me keep you.
- Ilya: I’ll set the dry pot on the shelf. A glaze can be the last one.
- Liv: Winter finished. The worry I was wearing can finish too.
- Kiko: A watched night finished. I don’t keep a second one waiting.
- Hester: A supper can end. The waiting that sat with it can end too.
- Cass: Lys can ask you to let the nights end. I already let this copy go.

### Four notice stands

Ilya, Liv, Hester, and Cass keep their local images. Their stands no longer share “You stopped in that fight. Then you stood. Something answered.” Same meaning: stop, stand, something answered, the town felt it. True if no summon was called. Focus, Resolve, DEF, and cards stay unnamed. Hobb and Kiko already varied the stop; Hobb’s notice moved to a later-visit beat and was voice-checked for that walk.

### Kept, word for word

Holt, Rhea, Brynja, Juno, Ode, Lys, the payment chain, the onward lines, the ending. Open roads. Four-line talks. No save bump. Bosses silent. Summons unvoiced. No famous-character speech. Shipped lines win. First Willowmere walk stays Holt alone. Save stays v23.

---

## Plato points I refused

None of the required repairs. Two narrowed choices, both inside the brief:

**Ilya, Liv, Kiko, and Hester stay later ordinary talk**, with the reaction rule written, rather than moving those lines to later-visit beats. The brief allowed either path.

**Kaede’s fallback moved the cuff from the hook to the sill.** The brief asked the cost not to fill the same hook. The fallback was the other sleeve on that hook, so it moved with the restage cut.
