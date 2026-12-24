# Narrative plan

Nolan, 2026-12-24. Revision 4. Story plan for ANIME VS+ Adventure. Lines to implement are in [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md). Draft 3 is kept as [`03_NOLAN_STORY_DRAFT3.md`](03_NOLAN_STORY_DRAFT3.md). What changed is in [`13_NOLAN_REVISION4.md`](13_NOLAN_REVISION4.md).

No game code was changed. This is a plan, not a patch.

---

## 1. Logline and dramatic question

**Logline.** A fighter whose name Guard Holt writes in a tally walks six towns whose harms will not finish. After each boss, a default walk hears one ordinary person let one private thing end. Each town also offers one skippable turn, in which a named person lives with an answer. At the end of every road, the fighter is asked to let those harms end.

**Dramatic question.** While Aurelion dreams, no ending holds. Can this fighter let the roads finish, and still come home to be crossed off?

The question is Lys’s shipped line. It is felt earlier as local unfinished business: a cart that never comes, a well that drops, a lake that never opens, a camera that never blinks, a grave that never settles, a night that happens twice.

A local win returns the carts, the wells, the drip, the lights, the graves, the closed sky. Then, on a later walk in that same town, one ordinary person lets one private habit end, because finishing asked it of them. That cost does not require the optional quest. Each of those quiet costs leans one step toward Lys’s question, in that person’s own last sentence, without locking a road and without a speech about destiny. The six optional turns remain a second, skippable cost.

The player made this fighter. The call is local. Destiny speeches stay out.

---

## 2. How the battle rhymes with the story

Rules stay exactly as shipped. House lines already teach the numbers. Story does not repeat them. The words Focus, Resolve, DEF, and summon do not appear in a played line.

| Battle word | What it already does | What a town may notice, later |
|---|---|---|
| Focus | Automatic when nothing can be spent. Breath, heal, ATK/DEF up. Turn lost. | The fighter had to stop. |
| Resolve | Once, after Focus. Heal, hit harder, DEF down, summon unlocks | The fighter stood after that stop. |
| Summon | Free action; late for most classes; Summoner may call early | Something answered after the stand. The town felt a presence. Recruits are not that answer. A card is not named. The line stays true if no summon was called. |
| Classes | Ten created classes | The default notice works for all ten. Optional one-clause color may follow. No class gets a speech. |
| Party of three | Active three, bench rest | Recruits speak once if owned. Fallback if not. |

**The after-fight notice.** After that town’s shipped `after:N` has already played, one short notice per town, once each. It does not play in the `playBeat` chain on the visit that plays `after:N`. It does not play during Focus. It does not play on the first Willowmere walk. It is not only in Willowmere.

Willowmere and Starfall hear the notice as a **later-visit beat** on the town walk. Sunscar, Rimehold, Neon Harbor, and Gloamhaven hear it as later ordinary talk, after the shipped reaction has played once. The playback and reaction rules are in `04`.

Same meaning in every town: the fighter had to stop, then stood, then something answered, and that town felt it. Each notice is in that speaker’s grain. The actual lines are in `04` §2.

| Town of the fight | Voice | Path | Notice grain |
|---|---|---|---|
| Willowmere | Hobb | later-visit beat on the town walk | bread resting, a loaf that ticks in the cloth |
| Sunscar | Scholar Ilya (`t1n1`) | later ordinary talk, after the reaction rule | a pot that rests before it takes the color |
| Rimehold | Liv (`t2n3`) | later ordinary talk, after the reaction rule | a person who stops when the snow comes sideways |
| Neon Harbor | Vendor Kiko (`t3n1`), unless *The Empty Shift* talk is open | later ordinary talk, after the reaction rule | stall lights that dip, then hold |
| Gloamhaven | Old Hester (`t4n4`), unless *Still Here* talk is open | later ordinary talk, after the reaction rule | a stop on the high path when the knees say so |
| Starfall | Cass | later-visit beat on the town walk | a lens that must go still before it shows a road |

If Kiko’s shipped talk step is open, that shipped step wins and the notice waits. If Hester’s shipped talk step is open, that shipped step wins and the notice waits. Neither wait requires the optional new quest.

The speaker is not the arrive voice who just gave `after:N`. The default works for Fighter, Mage, Ranger, Tank, Healer, Assassin, Swordsman, Monstrosity, Summoner, and Tactician.

Optional class clauses, all ten or none, one short clause after that town’s notice, and only on the notice:

- Fighter: You met it head on.
- Mage: The air still remembers the color.
- Ranger: You saw the gap first.
- Tank: You took the weight.
- Healer: You came back to your feet on purpose.
- Assassin: You spent the last of the quiet.
- Swordsman: You kept the oath after the breath.
- Monstrosity: They feared the shape. You still came home.
- Summoner: You left a space beside you.
- Tactician: You waited for the loud turn to pass.

**Summons and recruits.** Recruits are Tessa, Kaede, Brakk, Lumi, Riko, Vex, Garrow, Onimaru, Seren. They walk, eat, and speak. Summons are cards. Do not blur them. Do not voice famous card summons. Bosses Gorran through Aurelion stay silent.

---

## 3. Six-region spine, any order

Every arrival stands alone. A player who beats Aurelion first still hears Lys without needing Holt’s coin. A player who beats Gorran first still hears the desert payment, and still can walk anywhere.

If the player beats a boss before ever entering that town, the arrival beat is skipped and the shipped after-beat plays. Later walks still make sense with no arrival heard. After that after-beat, a later walk can still carry the private cost and the notice.

| Region | Town voice | Local unfinished harm | What the win returns | Default private cost | Optional turn |
|---|---|---|---|---|---|
| Verdant Outskirts | Holt | Gorran holds the north road; carts do not finish coming | Carts, eleven buckets, a clean page | Lettie lets the late lane lamp go out | Maren decides whose corner the shut week made |
| Ember Wastes | Rhea | Fires never go out; wells drop | Dark temple, stars, cool rooms | Ilya lets a last wet pot dry | Sefu changes the camp-stone rule he lives by |
| Frostpeak | Brynja | One winter; lake never opens | A drip; our own ice | Liv puts away the wet boots she kept by the door | Tove keeps a promise without stretching the word |
| Stormspire | Juno | A city that is watched; freight taken | Ordinary lights; real names | Kiko sells the spare battery she kept for a night that would not end | Tam stops waiting on the club step |
| Abyssal Hollow | Ode | The dead cannot finish | Graves settle; families stay after dark | Hester clears a plate she kept for someone who could not finish | Morne lets a family’s own after-work light belong to them |
| Celestial Rift | Lys | Nights that do not close; an hour that happens twice | Charts close; days come one at a time | Cass files the spare slate she kept in case the night wrote itself twice | Ara leaves the gate-post watch she has kept |

**If the player arrives with no chain.** The local harm is the whole job. Onward lines still suggest a road and still vanish if that road is already done. The private cost still stands alone in that town.

**If the player arrives with the chain.** The clue is extra meaning. It does not lock the next fight. Each later cost still names only this town’s ordinary thing, then one quiet sentence toward an ending. The six costs do not share a last sentence.

**If Aurelion is first.** Lys already names bandits, fires, winters, queens as buyers of the dream. That line works with no earlier boss. After Aurelion, other towns still have their own bosses. Waking the dragon lets endings happen; it does not beat Gorran for the player. Holt can still ask the fighter to clear the north road after Starfall. The dramatic question was always about endings, not about a single remaining boss.

Keep the payment chain word for word. Keep the onward lines. Keep the ending.

---

## 4. Payment chain, kept

Shipped after-beats stay word for word:

- Gorran’s burnt coin → someone in the desert paid to keep the road shut.
- Ignis’s stores → Frostpeak ice.
- Glaciera’s hall → a wire west.
- Null’s books → grave-silver.
- Morrigan → toll to something above.
- Aurelion → the Traveler constellation.

The clue remains the second sentence of the shipped beat. The first walk home after a boss is that shipped after-beat alone, plus the shipped onward line if the next region is still unbeaten.

Later, a townsperson who is not that after-beat voice may say one new morning on LATER TALK. Those facts do not restage cleared reactions, and they do not contradict them.

- Willowmere, Hobb: he left the extra latch off. The oven finished before supper. He does not report the miller’s cart on time again.
- Sunscar, Yusra: she left the shutters open and did not hang a wet sheet.
- Rimehold, Arvid: the yeti wall is still a wall to keep the town out. A child’s mitten sat on the town side of the south stones. He wrote that beside the wall. The wall did not move.
- Neon Harbor, Grandpa Sook: he sat through a whole club song. Moss is still sitting on his step.
- Gloamhaven, Nan Tully: she baked because the morning asked for bread, and left a slice on the sill.
- Starfall, Brother Ansel: he put the chalk down and left the window open. Dov does not walk the pilgrim steps. Ara does not walk those three steps.

Arvid’s later win waits until *One Bowl Too Many* talk is done. Until then the shipped talk on `t2n4` wins.

Indoor later wins stay skippable later talk. They are not the default cost or notice.

---

## 5. Portal bridge

Willowmere’s door. After the portal is available and the player has come home from any universe visit, one later-visit sentence on a later Willowmere walk. Voice: Lettie. The house door is not required. Not on Holt’s arrival. Not on Wren. Not a lecture. Not on a gate.

Portal facts already in the save:

- Unlock is the shipped level gate: `AVUniverseProgression.PORTAL_LEVEL`, which is `D.UNBOUND.traitLevel` (6). The hero must be at that level.
- A universe visit is marked `wq-seen:<universe>` in `ws.keys`, written by `arriveInUniverse`.

> You went through the door in town, fought with that world’s cards, and came home.

No universe count. No famous name. No second notice. If the player never uses the portal, this never plays, and the ending still holds.

World quests inside portal universes stay as they are.

---

## 6. Why this fighter, later

The first Willowmere walk is Holt alone.

On a later walk into Willowmere, after `arrive:0` has already played, a later-visit beat carries Hobb’s care. The town walk hears it. The house door is not required. The line never speaks seven or eleven buckets. It does not wait on Wren, on *Whispers at the Well*, or on Wren’s cleared buckets line.

> Holt wrote a name on a page. I know travelers by whether they mind the bread.  
> I don’t know yours yet. Come back, and I’ll learn how you take a loaf.

That is this fighter’s reason: to be learned by a town as this person, not only crossed off a tally.

Hobb’s later sit-down, also a later-visit beat, on a later Willowmere walk after the care beat has played:

> Eat before you go north. The bread’s resting, but there’s a heel with your name on it, near enough.  
> I’d like the person Holt wrote down to have sat a minute before that road.

Willowmere has no outdoor townsfolk whose ordinary chat is free while their jobs can still open. Care, sit-down, cost, notice, and portal therefore sit on later-visit beats. Voices stay Hobb and Lettie. Indoor later wins and fallbacks may stay later talk, skippable, behind the house door.

Starfall cost and notice sit on later-visit beats. Voice stays Cass. The house door is not required.

---

## 7. Recruit moments

Each recruit may speak once, if that recruit is on the roster. If not, a speaker says a fallback. Neither line recites the blurb. Fallbacks are new. Recruits stay optional. None kills.

Second lines stay where they already moved: Onimaru and the cake, Brakk and sitting after the last bucket, Seren and days one at a time. Those second lines are later talk, not a beat chain. Seren’s first owned line does not open on fists. Garrow’s line is not the quay cats. Vex’s fallback is not namelessness.

| Recruit | Later talk if owned | Fallback if absent |
|---|---|---|
| Tessa | The north mud let her boot go | Hobb: a strap left on the bread hook |
| Kaede | She stayed until a closed-smelling den opened | Lettie: a mended cuff left on the sill, sword-oil smell |
| Brakk | He set a full skin in the shade; sits when the last bucket fills | Yusra: a big fellow left his shoes at the door and would not sit on the cool floor |
| Lumi | She counted spoons; everyone who sat got one | Oda: a medic warmed a spoon in the ash and left the stack by the runners |
| Riko | Ordinary light on her face; nobody told her to move | Kiko, on a visit after the cost and the notice: a girl stayed to watch a streetlamp behave |
| Garrow | He turned in a job that was not on the board | Grandpa Sook: a hunter left a coffee on the radio and asked for no receipt |
| Vex | Took the high path; that is all | Pell: a sweet left on a carved pumpkin, still warm |
| Onimaru | The hill is quieter; then Nan’s cake | Nan Tully: a horned fellow asked if cake counted as finishing a day |
| Seren | Watched the gate until morning finished; days one at a time | Cass: a monk asked the lens to show the road, then waited for the glass to clear |

Fallbacks never sit on Holt, Wren, Rhea, Brynja, Raz, Ashling, Morne, or Dov. Indoor fallbacks stay skippable later talk. They are not the default cost or notice.

---

## 8. Boss meaning, any order

Keep the meanings. Give Gorran through Aurelion no new speech. Silence is the line.

**Gorran.** He is a king of a shut road. Beating him opens carts. The coin says the shut was purchased. He is not the dream. He bought a piece of delay.

**Ignis.** He keeps fires lit so a town cannot finish a day. The ice in his stores says he feared cooling. Beating him gives Sunscar stars.

**Glaciera.** She sat on a lake and called winter hers. The wire says she was not alone. Beating her lets water speak under ice.

**Null.** He watches so a city cannot finish a private life. The books say every earlier harm had a price. Beating him turns ordinary lights on.

**Morrigan.** She will not let anyone finish. She paid toll to stay out of time. Beating her lets graves settle. Ode’s peace is the prize.

**Aurelion.** He sleeps in the wound in the sky. While he dreams, no ending holds. Waking him is permission, not a throne. The fighter does not become the dragon. The tear closes and leaves a scar Lys charts as the Traveler.

Each fight can be first. Each town reaction is local. The chain only adds who paid. Each later cost is local, and each one lets one ordinary ending happen.

---

## 9. Six town turns

These quests do not replace the five story fights or the ten shipped town quests. They are skippable. Each giver wants one thing and has to live with the answer. The clues show the answer. The talk is the speaker hearing it and living with it. There is no three-option quiz. The six turns are not the same missing-person story. They are not required for the default private cost, and they are not required before Lys asks her question.

1. **Willowmere — The Other Price.** Maren (`t0n4`), giver key `maren`. She wants her corner back. A second seller sat the shut week. Maren has to decide who the corner belongs to. Pip may hear the started quest. Not a knot, a parcel, or an unclaimed coat. Reaching Maren while her shipped jobs are still open reuses `maren`, so every unfinished Maren job stays on her offer list. The cleared offer may name that the carts have changed. It does not open on the blue-cloth wagon or eleven weeks of ribbon.
2. **Sunscar — The Moved Stone.** Old Sefu (`t1n3`). He wants his camp stone where he left it. A person moved it. Sefu has to change the rule he lives by. Ilya may hear the started quest. If *Nine Wells* talk is open on Sefu, that shipped step wins. Not Nadia’s cloth, not the false well, not a ninth-well count, not a shoe.
3. **Rimehold — The First Fish.** Fisher Tove (`t2n0`), giver key `tove`. He wants the promise kept. He has been calling a shore-fish the first. Tove has to keep the promise without stretching the word. Liv may hear the started quest. Not a missing brother, not the lamp, the drip, the scarf, or Ebbe’s hut. The cleared offer may name that the lake has changed. It does not open on the drip.
4. **Neon Harbor — The Club Step.** Tam (`t3n4`). He wants the door to open because he waited. Tam has to stop waiting and knock. The clues show the waiting. Tam hears it at the turn-in. No hearer quiz. Not Blue Hat, Desmond, the crane log, or tide duty. Kiko’s real names stay hers.
5. **Gloamhaven — Who Filled the Light.** Guard Morne (`t4n2`). He wants Ode to be the only one who leaves a light for the families. The new object is a family’s after-work card and a tin of supper-oil on their own doorstep, filled after the work horn. A hill lantern is not the reveal. Ode’s idle lantern line is her round, not this family’s supper tin. Morne hears it at the turn-in. Not three knocks, the diggers’ call, Pell as a quiz, the tool shed, or the eleven names. Ode is not the talk target. The cleared offer may name that the wind has changed. It does not open on the stopped wind.
6. **Starfall — Down From the Gate.** Sentinel Ara (`t5n2`). She wants to keep watching from the gate-post. She has to leave that post and walk the inner court. She does not walk Dov’s pilgrim steps. It does not repeat her request that a light be left. Ara hears it at the turn-in. Not the pilgrim lunch, the two clocks, Dov’s button, or Monday charts.

Each quest has an open offer and a cleared offer. Offers sound like the people in `TOWNS`. The cleared offer never claims the dead boss still rules. A fight is optional. These six have no fight.

Talk targets, where a hearer remains, are outdoor `t` plus a digit. No `int:` id. No new talk step sits on Sefu, Nadia, Sten, Arvid, Kiko, Juno, Vale, Hester, Lys, or Nim.

New Willowmere world sites, if used, sit after existing Willowmere sites. Old coordinates stay.

---

## 10. Ending

Keep the shipped ending word for word.

Six roads with lamps. Holt’s clean page. Brynja’s bowl. The player changed the ending by letting there be one. Take the long way.

After the ending, town reactions already remember. Optional recruit lines may still play if they have not. No second ending. No multiverse conquest.

---

## 11. What stays exactly as shipped, and what is new

**Unchanged, word for word.**

- All `beats` in `js/town_life.js`: arrive 0–5, after 0–5, onward lines, ending.
- All town reactions, residents, `why` lines, examine text.
- Willowmere quests and coordinates.
- The ten town quests in `js/town_quests.js`.
- Recruit names, classes, blurbs, join stages.
- Battle rules, FAB menus, region order.
- Holt, Rhea, Brynja, Juno, Ode, Lys.

**New, proposed.**

- Later-visit beats in Willowmere and Starfall, heard on the town walk. Voices may stay Hobb, Lettie, and Cass. The house door is not required. The playback rule is in `04`.
- LATER TALK lines in file 04 for Sunscar, Rimehold, Neon Harbor, Gloamhaven, indoor wins, and fallbacks. Those later ordinary lines do not join the later-visit beat list. Each plays only when `questNpc` returns false, so ordinary chat can run. Ilya, Liv, Kiko, and Hester follow the reaction rule in `04`.
- One later line per talk. Visit order is named in `04`.
- Six new optional quest threads, one per region. Delivery is clues, then the speaker living with the answer.
- Recruit lines with fallbacks.
- One portal sentence, a later-visit beat, voice Lettie.
- A default private cost and a stop / stood / answered notice in each town of a fight.

Playback: Willowmere and Starfall default later lines are later-visit beats. Other towns keep later ordinary talk. Shipped `holds` still knows only `cleared`, `quest`, and `finished`. Shipped `nextBeat` still skips a beat whose own key is set, then plays the first remaining beat whose `when` holds. `playBeat` writes the current beat’s key before the lines show, then asks `nextBeat` again. A later-visit beat therefore plays only when the prior key was already set at the start of this walk, and it does not play in that chain on the visit that plays Holt or `after:N`.

If an implementer later finds a shipped line that cannot sit beside a new line, the shipped line wins. Do not edit a shipped reaction so a new line can fit.

---

## 12. Save impact

Saves are v23. New once-only lines are `beat:<id>` keys in `ws.keys`, the pattern already shipped. A later talk still uses a beat key so it plays once. A later-visit beat uses the same `beat:<id>` pattern.

**No v24.** No saved moral choice. No new field on the fighter. No visit-count field. The later-visit test reads beat keys that are already allowed. The reaction rule marks the later line with a beat key. Recruit-owned checks read the roster. Quest progress uses the existing quest state. Open and cleared offers are two written texts; `WQ.available` still only checks other quests. Portal unlock stays the shipped level gate. A universe visit stays `wq-seen:<universe>`.

---

## 13. Pacing for a phone

**Required for the spine (already shipped):** first walk into each town (arrival), first walk in after that boss (after), ending when all six are beaten.

**First Willowmere walk:** only Holt’s shipped `arrive:0`.

**First walk home after a boss:** only that town’s shipped `after:N`, plus the shipped onward line if needed.

**Later walk in that town, default:** one later-visit beat in Willowmere or Starfall, or two later talks in Sunscar, Rimehold, Neon Harbor, or Gloamhaven. The player hears the private cost and the stop / stood / answered notice without the optional quest. Willowmere and Starfall do not ask for a house search.

**Later-visit beats, Willowmere and Starfall:** one per later walk. Hobb’s care; Hobb’s sit-down; Lettie’s cost; Hobb’s notice; Lettie’s portal; Cass’s cost; Cass’s notice. Not during Focus. Not on the gate. Not in the `playBeat` chain on the visit that plays Holt or `after:N`.

**LATER TALK, still skippable once:** each plaza town’s notice; each plaza town’s private cost; later win facts; recruit lines. Indoor wins and fallbacks stay skippable.

**Optional:** six new quest threads. Class clauses.

**Length.** Every later talk and every later-visit beat at most four lines. A notice and its optional class clause still fit in four. Every quest panel short enough to thumb. No cutscene. No dialogue during Focus. No hub scroll. No hint that names the clue.

**Initial draw.** Before the first fight, Holt has written the name down. That is enough to walk north. After that walk, a later Willowmere walk can give this fighter Hobb’s reason to come back, on the town walk.

---

## 14. Why this can be graded

Drama: a question about endings; after each boss, one ordinary person lets one private thing end, in a last sentence that is that person’s; six people who have to live with an answer, found in the clues.  
Cohesion: Willowmere and Starfall default later lines sit on the town walk; plaza later lines wait until the shipped reaction has played once; shipped lines win; restages cut; open and cleared offers; talk ids the engine can open; one summon meaning in each town of the fight.  
Pacing: Holt alone; after-beat alone; one later-visit beat per later walk; one later line per talk; care reachable after Holt without a house search.  
Initial draw: Holt first; this fighter’s later reason on Hobb, heard on a later town walk.  
Characters: six voices kept; each notice keeps its local image and its own stand; recruits given a line that is not the blurb; bosses silent; offers in `TOWNS` grain.  
Development: each town finishes a harm; one ordinary person finishes a private wait; the walk toward Lys grows a little with each town, in any order.

The player does not conquer a multiverse. They let there be an ending.
