# Revision brief for Nolan

Plato, 2026-12-24. Research brief after Shakespeare’s 67/100. Graded pages remain [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md) and [`04_NOLAN_DIALOGUE_AND_QUESTS.md`](04_NOLAN_DIALOGUE_AND_QUESTS.md). This file does not rewrite those pages. It sets what the revision must obey, what it must become, and what it must cut.

Checked against `js/town_life.js`, `js/town_quests.js`, `js/willowmere_quests.js`, `js/world.js` (`TOWNS`, town NPC ids, house residents, quest-giver placement), `js/game.js` (`talkStep`, `playBeat`, `nextBeat` callers, `willowmereOffers`, `discussQuest`), and `js/data.js` (`RECRUITS`, `CLASSES`, `FOCUS_RULES`, `RESOLVE_RULES`).

Pass mark for the next grade: **95**. Continuity repairs alone will not reach it.

---

## Coordinator notes

**1. Shakespeare’s continuity catches.** Accept. Each catch below was opened in the files. None is rejected.

**2. Continuity is not enough for 95.** Accept. The revision still needs a question, character turns, and lines a phone remembers. Do not buy those with boss monologues. Agree: silence is better than a speech for Gorran through Aurelion. I looked for a short original boss line already in the files. Town beats, reactions, and `TOWNS` never let those six speak. Battle data gives names, classes, and tactics only. There is no shipped boss line to keep, and no short original line worth adding.

**3. New quests need a human stake.** Accept. A fight is optional. If a quest has no fight, the clues must cost or reveal something the shipped quests do not. Do not repeat Nadia’s cloth, the pilgrim lunch, Blue Hat and Desmond, Ashling’s knocks, or Bram’s fifth sack.

**4. First Willowmere walk stays Holt alone.** Accept. Wren, ordinary wins, the spent-return notice, and recruit lines must not chain through `nextBeat` on the same visit. The marking rule is in the beat-playback section below.

**5. One default after-fight notice.** Accept, with one narrowing. The notice may say the fighter had to stop, then stood, and that something answered after the stand. It must not name Focus, Resolve, DEF, or a summon card. It must not play during Focus. It must not queue immediately after the shipped after-beat. Narrowing: “something answered” must stay true if the player never called a summon. Phrase the answer as a presence the town felt, not as a card that appeared. One notice in the whole revision, not six copies.

**6. Shipped lines win.** Accept. Do not edit `js/town_life.js` reactions to make a new line fit. Write new lines that do not spoil or contradict the shipped ones.

**7. Keep the ending and the shipped limits.** Accept. Ending word for word. Open roads. Four-line beats. No famous-character speech. No save bump for beat keys. Recruits optional. Summons unvoiced.

---

## Shakespeare findings verified

| Finding | File check | Result |
|---|---|---|
| Repeated quest puzzles | *Cool Hands* uses Nadia’s wet cloth and a hand in the sand. *The Ninth Well* already does that (`js/town_quests.js` lines 54–57). *One Day at a Time* step 2 is pilgrim-step lunch and a candle burned a thumb’s width. *One Hour Apart* already uses pilgrim-step lunch and a candle burned exactly one hour down (line 154). *A Name on the Tab* turns in on Blue Hat, Desmond, and a fresh page. Kiko’s cleared reaction already names Desmond (`js/town_life.js` line 69). Ashling’s `ordinary:4` knocks three times. Her `somebody-knocking` reaction already knocks on the bed frame (line 83), and Sister Vale already taught that three knocks mean “still here” (`town_quests.js` lines 124–128). | Verified |
| Bram’s fifth sack | Cleared Bram: “Gorran used to take one sack in five. I keep setting the fifth one aside out of habit.” (`town_life.js` line 28). `04` `ordinary:0` has him put the sack back on the cart. After Gorran he cannot do both. Holt’s arrival already teaches the cut, and lately the cart (`town_life.js` lines 132–134). | Verified |
| Wren’s 7/11 buckets | Cleared Wren: “I heard eleven buckets at the well this morning. We were down to seven while Gorran had the road.” (line 30). `care:0` speaks seven and eleven before the fight, so the cleared line becomes a recap. | Verified |
| Beat chaining | `playBeat` marks the beat seen, then on close calls `TL.nextBeat` on the same map and plays the next unseen beat (`js/game.js` lines 3479–3485). `nextBeat` walks the town beat list in order (`town_life.js` lines 186–191). If Wren, ordinary wins, spent-return, and recruit lines join that list, they play on the same walk as Holt’s arrival or the town’s after-beat. | Verified |
| Talk-id rule | `talkStep` returns null unless the NPC id matches `/^(t\d\|wq:)/` (`game.js` lines 3044–3049). Outdoor townspeople are `t0n0` … `t5n4`. House residents are `int:N:houseMres` (`world.js` line 1718). `int:4:house0` and `int:4:house0res` both fail. | Verified. Shakespeare’s `t\d` is the live pattern. A gate id such as `t0gate` would also match; no current town quest uses a gate as a talk target. |
| Quest offers with no cleared gate | All six new quests in `04` §5 say **Requires: none**. Offers speak in the living boss’s present tense. After the boss, Bram’s cleared line already says Gorran *used to* take one sack in five. The same stale present sits on the other five offers. | Verified |
| Pell’s printed talk id | Mr. Pell is the resident of `int:4:house0`. Live NPC id: `int:4:house0res`. `04` prints `talk int:4:house0`. Both ids fail `talkStep`. Person exists. Step fails. | Verified |
| Tessa fallback copies Wren | Wren’s `a-place-on-the-team` reaction is “Tessa walks louder now she has somebody to walk with. I mean that kindly.” (line 31). `04` uses that sentence as the fallback. | Verified |
| Ordinary wins restage cleared reactions | Tove cleared already hears the drip (line 53). Kiko cleared already opens real names (line 69). Ansel’s after-line already copies a matching chart and needs a lie-down (line 116). Nadia cleared already hung the cloths and did not know what to do with her hands (line 48). | Verified |
| `03` and `04` disagree on the summon sentence | `03` §2 puts “Something stood with you. I didn’t ask its name.” on the after-boss line. `04` §6 gives that clause only as a Summoner extra. | Verified |
| Class extras cover five of ten | `04` §6 lists Tank, Healer, Assassin, Summoner, Tactician. Fighter, Mage, Ranger, Swordsman, and Monstrosity have no extra. | Verified |

No Shakespeare continuity finding is rejected.

Two engine facts the revision must also obey, which the review implied and the files confirm:

- `WQ.available` only checks that listed quest ids are done (`js/willowmere_quests.js` line 252). A region-cleared check is not a shipped `requires` entry. Offer text therefore needs two written states, open and cleared, even if a later implementer adds a gate.
- `addQuestGivers` finds the giver by NPC id on the giver’s map (`js/world.js` lines 1132–1138). A house resident is not on `town:N`. An outdoor `tNnN` id is.

---

## Beat-playback rule

When the player walks into a town, the game plays the first unseen beat for that town whose condition is true. When that beat closes, it immediately looks again and plays the next unseen beat for the same town, on the same visit. An arrival beat is skipped if that town’s boss is already beaten. The after-beat plays on the first walk-in once the boss is beaten.

If a new line is added to that town beat list, it will play in that chain whenever its condition is already true.

**How the plan must mark later talk and later visit**

- **LATER TALK.** The line is not a town beat. The player hears it only by walking up to the named outdoor person and talking. Talking does not call `nextBeat`. Mark the speaker’s id. This is the default mark for Wren, ordinary news, the after-fight notice, recruit lines, and any echo.
- **LATER VISIT.** Use this only if the line must be a walk-in beat. Write: plays on the next walk into this town after `arrive:N` or `after:N` is already in `ws.keys`, and only after the player has left that town. Do not write `when: after arrive:0 has played`. That condition is true the moment Holt’s beat closes, and `playBeat` will chain the next line at once. Shipped beat conditions know `cleared`, `quest`, and `finished` only. They cannot see a second visit. Prefer LATER TALK. Do not put a LATER VISIT line in the same list `nextBeat` walks on the visit that plays arrival or after.

**First Willowmere walk:** only Holt’s shipped `arrive:0`. Wren does not speak on that walk.

**First walk home after a boss:** only that town’s shipped `after:N`, plus the shipped onward line if the next region is still unbeaten. Ordinary news, the after-fight notice, and recruit lines wait.

If the player beats a boss before ever entering that town, the arrival beat is skipped and the after-beat plays. New lines must still make sense with no arrival heard.

---

## Talk-id rule for quests

A quest talk step opens only when the NPC id matches `t` plus a digit, or starts with `wq:`.

Use outdoor townspeople: `t0n0` Bram, `t0n1` Wren, `t0n2` Pip, `t0n3` Holt, `t0n4` Maren, and the same `tNnN` pattern in the other towns. Gatekeepers are `tNgate` and would match the talk pattern; do not make a gatekeeper a quest giver unless the plan also places that quest on the gate.

Do not use as giver or talk target:

- `int:N:houseM`
- `int:N:houseMres` (Pell, Nan Tully, Brother Ansel, Hobb, Lettie, Yusra, Bashir, Oda, Per, Imani, Grandpa Sook, Cass)
- any invented interior id

House residents may be mentioned. They cannot finish a talk step, and they cannot give a town quest, because the giver lookup searches the town map.

World-quest ids that start with `wq:` are a different system. Do not hang these six town threads on them.

---

## Continuity ledger

Shipped lines win. A new line must not repeat these facts as its reveal, and must not contradict them.

### Willowmere (`town:0`, outskirts, Gorran)

- Holt writes the name, Gorran takes a cut and lately the cart, come back to be crossed off. After: cartwheels, burnt coin, desert paid to keep the road shut. Onward to Sunscar only while Ember is unbeaten.
- Bram before the boss: used to send a cart north; checks the road; Gorran’s lot camp past the boar den. After the boar quest, if Gorran still lives: no new prints, fence mended, Gorran’s lot still camp. After Gorran: first cart went north, came back empty, sold the lot; used to take one sack in five; still sets the fifth aside from habit; offers turnips.
- Wren before: knows families by the bucket; Ultimate costs 80, then Focus. After Tessa joins: Tessa walks louder, said kindly. After Gorran: eleven buckets this morning, seven while Gorran had the road; families coming home.
- Pip: knots; Blitz skips the heal and keeps the turn. After Gorran: nineteen parcels, socks with a bow.
- Holt after clear: crossed the last name off; clean page, the fighter’s name first.
- Maren: blue-cloth wagon. After Gorran: the wagon came; eleven weeks for ribbon.
- Gate after clear: north road quiet; latch remembered.
- Hobb: miller’s cart on time. Lettie: no torn coats; quilt of coats nobody came back for, and they are coming back.
- Well examine: a scratch on the rim for each bucket drawn today. Do not turn that into a 7/11 count before Wren’s cleared line.
- Existing quests already own the north ambush, mileposts, missing steel, boar fence, Tessa’s satchel, well scratches, lanterns, borrowed bell, parcel knots, wax seal, market shortfall, false toll, charter, Copperwell, Pinewatch.

### Sunscar (`town:1`, ember, Ignis)

- Rhea: shade, drink first, temple glow, wells drop a hand a week. After: dark temple, stars, ice in the stores. Onward to Frostpeak while Frost is unbeaten.
- Qasim: eight wells; drivers swear nine. After *Nine Wells*: count to eight, then stop. After *The Ninth Well*: nine wells, sign repainted.
- Nadia: hangs damp cloth so rooms cool. *The Ninth Well* already uses her cloth that dried slowly on the false rim, and a hand in the sand. After Ignis: rooms cooled by themselves; she did not know what to do with her hands; hung the cloths anyway.
- Ilya: glaze from sand the temple fires fused. After: sand is only sand; last glaze; a bowl kept for the shelf.
- Sefu: dunes move; pick a stone before camp. After: dunes stopped walking toward the temple.
- Yusra after: slept without a wet sheet.
- Bashir after: bells again, up to the letter M.
- Gate after: caravans sleep in; Frostpeak needs a coat.
- Existing quests own the ninth-well count, the sham well, the water sellers, Nadia’s cloth, and the damp sand.

### Rimehold (`town:2`, frost, Glaciera)

- Brynja: hearth, lake used to open, one long winter, a bowl. After: drip under the ice, ear down, coat held; Sten found a desk and a wire west. Onward to Stormspire while Storm is unbeaten.
- Tove: lake cracking; fish from the shore. After the lamp quest: steers by Brynja’s lamp. After Glaciera: hears the drip; will freeze again tonight as our own ice.
- Sten: red trail cords. After *One Bowl Too Many*: round goes to the lamp. After Glaciera: half the cords down; snow falling straight; scarf back, smells of carrot.
- Liv: snowman has Sten’s scarf. After: snowman melted, given a chair, retired.
- Arvid: yeti beds on the south rocks. After the bowl quest: Ebbe’s name in the rescue roll. After Glaciera: yetis building a wall; encouraging.
- Brynja after the bowl quest: still sets the extra bowl.
- Oda after: someone ordered a red sled for fun.
- Per after: might turn the boat the right way up by summer.
- Existing quests own the lamp, Brynja’s night walk, Ebbe’s hut, the ridge wolves, the cairn, and the rescue roll.

### Neon Harbor (`town:3`, storm, Null)

- Juno: cameras, Null, port guard, look at the water. After: board dark, ordinary lights; books paid in grave-silver. Onward to the Hollow while Abyss is unbeaten.
- Raz: crane sticks in rain. After *The Empty Shift*: hook comes up wet. After *Tide at the Door*: crane on the board, coffee. After Null: moved a box just because it was in the way.
- Kiko: stall lights on a dock battery; ask for her by name. After the empty shift: shuts at two. After Null: customers use real names; Blue Hat for six years is Desmond; new hat.
- Juno after clear: cameras still up, nobody behind them; kids dancing at the flyover camera.
- Moss: tide used to reach the step. After clear: Null’s lot tried to buy the step; still sitting on it.
- Tam: Pulse Club; always night. After clear: DJ Nyx played a whole set; the middle of a song exists.
- Imani after: Null camera on the harbor floor, crab living in it.
- Grandpa Sook after: the sad reader stopped numbers and read a bad poem.
- Gate after: freight doubled; Hollow is south.
- Existing quests own the crane log, tide duty, copper strippers, the winch, and Juno putting Blue on the board.

### Gloamhaven (`town:4`, abyss, Morrigan)

- Ode: always evening, bell at the top, Morrigan will not let anybody finish, wants peace. After: felt the hill settle; toll paid to something above. Onward north while Rift is unbeaten. After *Still Here*: eleven stones behind the shed; one fellow kept his.
- Vale: white ribbons stay. After *Somebody Knocking*: three and a pause means still here. After clear: families stayed after dark; cake; ribbon on the cake.
- Morne: wind like a cart that never arrives. After: wind stopped; Starfall lights visible.
- Ashling: used to think bells were knocking. After *Somebody Knocking*: knocks back on the bed frame. After *Still Here*: Wick, first cat. After clear: other noises stopped; only the bell; sounds like a person.
- Hester: low path after rain; Resolve once focused, guard drops. After *Still Here*: taught both halves of the ring. After clear: low stones dry; first time since she was married; widowed twice.
- Pell: cuts “beloved”; Resolve tutorial. After: no stone ordered; carved a pumpkin that says beloved.
- Nan Tully: bakes for wakes. After: a real birthday; forgot which way up the candles go.
- Bell examine after *Still Here*: three rings and one more.
- Existing quests own the humming bell, the low stones, the diggers’ call, the choked stair, the answering ring, and the list of eleven names.

### Starfall Sanctum (`town:5`, rift, Aurelion)

- Lys: came by the road; Aurelion sleeps; no ending holds; wake it and things may end, and so may we. After: tear closed, scar named the Traveler. Ending: six lamps, clean page, bowl, long way home. Keep every word.
- Dov: mends pilgrim steps. After *The Hour Between*: slept through; step held; breakfast.
- Ara: leave a light; watch the high road. After clear: watched for a dragon nineteen years; today watched for onions; saluted.
- Nim: stars fall behind the tower; found a button. After *The Hour Between*: Dov’s button, 206 times, the one from tomorrow. After clear: a dragon scale, hot, counts as a fallen star.
- Orin: two clocks disagree. After either clock quest: apology, or the lecture given to the cat. After clear: days settled to roughly one at a time.
- Ansel: copies charts; stars move a little; decided not to mention it. After clear: copied the same chart three nights; matched; lie-down.
- Cass after: pointed the lens at the road; it was only people.
- Lys after *The Hour Between*: charts close; can put the slate down.
- Pilgrim-step clue in *One Hour Apart*: wet mortar, trowel, lunch, candle burned exactly one hour down. Do not reuse that lunch.
- Mailbox: letter addressed to today’s date, postmark tomorrow. West clock slow; east clock one hour ahead.
- Existing quests own the two clocks, the doubled hour, Dov’s step, Nim’s buttons, and setting the clocks together.

### Shared facts

- Regions stay open in any order. Never write that a pass opens. Onward lines stay shipped and still vanish when that next region is beaten.
- Recruits: Tessa, Kaede, Brakk, Lumi, Riko, Vex, Garrow, Onimaru, Seren. Names, classes, blurbs, and join stages stay. A new recruit line must not recite the blurb.
- House lines already teach numbers: Wren on Ultimate 80 and Focus, Pip on Blitz, Pell and Hester on Resolve. New story does not repeat those numbers.
- Summons are cards. Recruits are people. Do not voice a summon or a famous card cast.
- Saves stay v23. Once-only lines use `beat:<id>` in `ws.keys`.

---

## Six replacement quests

All six current threads are cut: *The Fifth Sack*, *Cool Hands*, *The Lake’s Own Ice*, *A Name on the Tab*, *A Kindness That Finishes*, *One Day at a Time*.

Each replacement needs:

- a giver id `talkStep` can open
- a human stake: a person who wants a particular answer, and who is changed if the answer comes
- clues the shipped quests and reactions have not already spent
- an **open** offer, while the local boss still lives
- a **cleared** offer, after that boss is beaten, which never claims the dead boss still rules
- a fight only if the stake needs one
- if there is no fight, a clue that costs or reveals something new

Offer, progress, and turn-in stay short. A quiz may stay only if the wrong answers are not a lecture and the right answer costs the speaker something. Do not write a hint that names the clue.

New Willowmere world sites, if any, sit after existing Willowmere sites. Do not move old coordinates.

### 1. Willowmere — The Unclaimed Coat

**Giver.** Pip (`t0n2`). Talk targets may include Maren (`t0n4`) or Bram (`t0n0`). Not Lettie: she is `int:0:house1res`.

**Stake.** Pip sorted a parcel whose knot he does not know, addressed in a child’s hand to a coat. Lettie is already saving torn coats for people she thinks are not coming back. Pip needs to know whether this coat’s owner is late or gone. If the answer is late, Pip has to stop sorting as if every missing person is only delayed. If the answer is gone, Maren has to decide whether the stall still holds a place.

**Clues, new.** A knot Pip’s eleven delivery knots do not match. A child’s drawing of a coat with one sleeve longer, left where a cart would have waited. Not a fifth sack, not a cut seam, not chalk marks for a fifth.

**Open offer.** Carts are not finishing the north road. Pip has a coat nobody has claimed. Walk out and see if the owner turned back.

**Cleared offer.** Carts are coming again. One coat is still unclaimed. Find whether its owner came home with the others.

**Reveal the shipped town does not already give.** One named absence that is not Holt’s tally and not Bram’s habit.

### 2. Sunscar — The Shoe at the Well

**Giver.** Old Sefu (`t1n3`). Talk target: Trader Qasim (`t1n0`) or Guard Rhea (`t1n2`). Not Nadia’s cloth.

**Stake.** A child’s shoe sits at a well mouth. Sefu will not move it, because a shoe left at water means someone meant to come back. Qasim needs to know which driver is short a child before he sends the next skins. The cost is Sefu’s rule: if the child is not coming back, the shoe comes off the stone, and he has to say so.

**Clues, new.** The shoe, dry inside, facing the pale rock rather than the temple. A second print, adult, that stops where the dunes last walked. Not a wet cloth, not damp sand under a false rim, not a ninth-well count.

**Open offer.** Wells are dropping, and a shoe has been at the well since yesterday. Find whether the child turned back toward town or followed the glow.

**Cleared offer.** The temple is dark. The shoe is still there. Find whether the child came in with the caravans that slept late.

**Reveal.** A person who meant to return, which the well quests never ask.

### 3. Rimehold — The Empty Shore Bench

**Giver.** Liv (`t2n3`). Talk target: Guard Sten (`t2n2`). Tove may be mentioned. Do not restage the drip, Brynja’s lamp, or Sten’s recovered scarf.

**Stake.** Liv keeps a bench on the shore for her brother, who went to listen for the ice and has not sat down to supper. Liv wants someone tall to look, because the adults keep saying the winter is the whole problem. If he is only late, Liv has to keep the bench. If he walked farther than he said, Sten has to add a name to the late round.

**Clues, new.** A bench with one dry seat and one seat brushed clean of snow, as if someone meant to return to it. A listening-hole in the ice that is not the old spring marker, with a mitten weighted by a stone so the wind would not take it. Not a lamp wick, not Brynja’s dragging print, not Ebbe’s hut.

**Open offer.** The lake will not open, and Liv’s brother has not come back to the bench. Look along the shore.

**Cleared offer.** The lake can drip again. The bench is still waiting. Look again, because a quieter shore is not the same as a brother home.

**Reveal.** One household’s unfinished supper, which the lamp and bowl quests do not cover.

### 4. Neon Harbor — The Door Card

**Giver.** Tam (`t3n4`). Talk target: Guard Juno (`t3n2`). Kiko may be mentioned. Do not use Blue Hat, Desmond, the crane, or tide duty.

**Stake.** Tam’s friend used to get into Pulse Club with a door card. The card still works, and the friend has not come down the lower lane in a week. Tam wants to know if the friend is hiding or has been logged as a problem. If the friend is hiding, Tam has to stop waving the card at the door. If the friend was taken off a list, Juno has to decide whether looking at the water is still enough.

**Clues, new.** A door card with the name rubbed until only the laminate shines. A stool at the club step with a drink ring and no glass. Not a stall-camera tape, not a junction box labeled for stall cameras, not a crane log.

**Open offer.** The city is watched, and Tam’s friend has vanished from the club lane. Find the card’s last use.

**Cleared offer.** Nobody is behind the cameras. Tam’s friend still has not come for the card. Find whether hiding became a habit the lights did not cure.

**Reveal.** A private absence after the watch, which Kiko’s real-names line does not tell.

### 5. Gloamhaven — The Lantern Nobody Fetched

**Giver.** Guard Morne (`t4n2`). Talk target: Gravekeeper Ode (`t4n0`) or Sister Vale (`t4n1`). Ashling may be mentioned. Do not use three knocks, the shed measure-stick, or Pell.

**Stake.** Ode leaves little lanterns for families who come after work. One lantern has burned out and nobody fetched it. Morne cannot leave the wind-watch. Ode needs to know if the family is staying home from fear, or if there is no one left in that house to come. If the house is empty, Ode has to take that lantern in, and that is a kindness that finishes a visit rather than a grave.

**Clues, new.** A burned-out lantern whose ribbon is Vale’s white, still tied, family still living by the town’s own mark. A path of ash from that lantern toward a house whose step has not been swept. Not a practice grave, not a tool shed, not a knock through stone.

**Open offer.** Morrigan will not let the dead finish, and one living family has stopped fetching its lantern. Find the house.

**Cleared offer.** The hill has gone quiet. One lantern is still unfetched. Find whether the family stayed away, or finished coming and left the light behind.

**Reveal.** A living family that stopped visiting, which the bell quests do not ask.

### 6. Starfall Sanctum — The Light at the Gate

**Giver.** Sentinel Ara (`t5n2`). Talk target: Pilgrim Dov (`t5n1`) or Child Nim (`t5n3`). Lys may be mentioned. Do not use the doubled hour, the pilgrim lunch, the clocks, Dov’s button, or Monday charts.

**Stake.** Ara asked that a light be left at the gate for the next traveler. One night the light was left, and in the morning it was gone, wick and all. Ara will not leave the watch. She needs to know if a traveler took it onward, or if someone in town took it back because they no longer expected anyone. If nobody is expected, Ara has to light it herself, and that is a smaller faith than watching for a dragon.

**Clues, new.** A cold hook where the gate light hangs, with a fresh scrape as if the lamp was lifted, not blown out. A drop of lamp-oil on the high-road stone, leading down toward town rather than out toward the tear. Not a lunch cloth, not a candle burned one hour, not a clock scratch at nine.

**Open offer.** The sky is torn, and the gate light was taken. Find whether it went with a traveler.

**Cleared offer.** People are coming for the view. The gate light was still taken this morning. Find whether the town has started keeping its lights for itself.

**Reveal.** Whether Starfall still expects a stranger, which the hour quests never ask.

---

## Where Focus, Resolve, summons, and class may appear

The default player must hear these in play, not only in a table. House tutorials stay as they are. New lines do not name the numbers.

**Focus.** The after-fight notice, on a LATER TALK after the shipped after-beat has already been heard, may say the fighter had to stop. It must not play during the Focus turn. It must not say Focus. One notice, in that town’s voice.

**Resolve.** The same notice may say the fighter stood after that stop. It must not say Resolve, DEF, guard drop, or 30%. Pell and Hester already teach the rule.

**Summons.** The same notice may say something answered after the stand. It must not name a summon card, and it must not give the summon a voice. The sentence must stay true if no summon was called. Recruits are not that answer. `03` and `04` must use one sentence for this, and that sentence lives in the default notice, not inside a Summoner-only extra.

**Created fighter’s class.** The default notice must work for all ten classes: Fighter, Mage, Ranger, Tank, Healer, Assassin, Swordsman, Monstrosity, Summoner, Tactician. If a class glance is added, it is one short clause after the default, skippable, and it must not become a speech. A Fighter or Mage or Ranger or Swordsman or Monstrosity who hears only the default must still feel seen. Do not leave five classes with no default.

**When.** Never on the first Willowmere walk. Never chained after `after:N`. Never during Focus. Never as six different spent-return speeches.

Suggested mark: `LATER TALK`, speaker = that town’s ordinary person, not the arrive voice who has just given the after-beat. Willowmere may use Bram or Pip. Do not use Wren to recite seven buckets.

---

## What Nolan should cut

- The six quests now in `04` §5, including *The Lake’s Own Ice*. A distinct lake puzzle is not enough if the thread is still fetch-and-quiz with no human stake.
- `care:0` on the first Willowmere visit, and any early use of seven or eleven buckets.
- `ordinary:0` through `ordinary:5` as written: fifth sack put back, Nadia’s cloth, Tove’s drip, Kiko’s fresh page, Ashling’s knocks, Ansel’s matching chart.
- `spent:first` as one universal pair of lines in every town, and any copy that queues after the shipped after-beat.
- `echo:finish:4` after Ode’s arrival. Ode already says Morrigan will not let anybody finish.
- `echo:finish:5` if it restates Lys’s arrival.
- Wren’s portal follow. Holt’s “Don’t let anyone sell you a longer story.” One portal sentence is enough, and it is LATER TALK or a return notice that does not chain onto Holt’s arrival.
- Recruit first lines that restate the `RECRUITS` blurb: Tessa and the trail, Kaede and the rival, Brakk and stepping back, Lumi and the stubborn smile, Riko and the frizzy hair, Vex and not being known, Garrow and strays if the line is only the blurb, Onimaru and no tomorrow, Seren and fists like sunrise.
- Fallbacks that copy a shipped reaction or a blurb: Wren’s “walks louder,” Kiko’s wild hair, Brynja’s smile in the bowl, Nan’s cake-as-dare if Onimaru already used the cake.
- Class extras that only say the town can tell the fighter held.
- Boss meaning as a substitute for a speaking boss. Keep the meanings. Give Gorran through Aurelion no new speech.
- Quiz hints that name the clue.
- Any talk step aimed at Pell, Nan Tully, Ansel, or another `int:` id.
- Any offer that claims a dead boss still rules.
- Any plan to edit shipped reactions so a new line can fit.
- The claim that required new spine content is none, if that claim is used to leave the thin places thin. The shipped spine can still finish the game. The revision still has to be a story a phone remembers.

Keep: Holt, Rhea, Brynja, Juno, Ode, Lys, word for word. The payment chain. The ten town quests. Willowmere coordinates. The ending. Open roads. Optional recruits. Unvoiced summons. Beat keys, no save bump.

---

## What 95 still needs

Shakespeare’s recoverable points, if the old revision list landed cleanly, still left the draft short of 95. The next pages have to recover every deduction, including the ones that are not continuity.

**Drama.** Replacement quests need a cost or a reveal. A later win line needs a fact the cleared reaction has not already said. Lys’s cost stays. A local win should sharpen the question: this harm can finish, and finishing still asks something of a person.

**Cohesion.** No repeated puzzle. No contradicted Bram. No ungated offer. No interior talk id. Focus, Resolve, summons, and class appear in a line the default player hears. One summon sentence in both story files.

**Pacing.** Holt alone on the first Willowmere walk. Shipped after-beat alone on the first walk home. No universal spent-return. No Ode echo chained to arrival. One portal notice, no lecture. Quiz shape used only where the stake needs it.

**Initial draw.** Wren’s well count does not spoil her cleared line. The made fighter needs one later reason to care that is this fighter’s, not only Holt’s tally. Class, summon, and the six towns as a set may feed that reason. They may not become a speech on the first walk.

**Characters.** Each recruit gets one line that is not the blurb. Second lines may stay when they already move: Onimaru and the cake, Brakk and sitting after the last bucket, Seren and days one at a time. Fallbacks must be new. Ordinary-win speakers must not repeat their cleared reactions. Bosses stay silent. The after-fight notice must belong to the speaker. All ten classes keep a working default.

**Spectacular, in this game’s size.** A question the shipped ending already asks. A turn in a townsperson who wanted one thing and has to live with the answer. A line short enough to remember on a phone. No new cosmology. No famous mouth. No boss monologue.

Write the new `03` and `04` to this brief. Do not treat a continuity pass as the revision.
