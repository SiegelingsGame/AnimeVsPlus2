# Dialogue and quests

Nolan, 2026-12-24. Revision 3. Implementable-as-a-plan lines. The story plan is [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md). Draft 2 is kept as [`04_NOLAN_DIALOGUE_DRAFT2.md`](04_NOLAN_DIALOGUE_DRAFT2.md).

Every new line below is original. Later talks are at most four lines. Quest panels stay short enough for a phone. Existing Willowmere quests, their coordinates, and the ten town quests stay. New quests are proposals.

**LATER TALK.** The player hears the line by ordinary chat. Talking a townsperson first runs `talkStep`, then `questNpc`. Ordinary `linesFor` chat runs only when `questNpc` returns false. A later talk therefore sits only on a speaker ordinary chat can reach. It is not a town beat. It is not on the list `nextBeat` walks. Talking does not chain the next beat. It does not play during Focus.

**One later line per talk.** If a speaker has more than one later line, this file names the visit order. The first unplayed line in that order is the only later line that talk plays. A shipped reaction still wins on that speaker’s ordinary chat when the reaction’s `when` holds. A later line waits until the next talk if a shipped reaction would otherwise be replaced. Shipped lines win.

**Busy givers.** Do not put a later line on Bram, Wren, Pip, Holt, Maren, Qasim, Rhea, Tove, Brynja, Raz, Moss, Ode, Ashling, Dov, or Orin while their jobs can still open. Tam, Morne, Ara, Sefu, and Maren give the new optional quests, so they carry no later ordinary line while those jobs are open. Do not hang a new-player line on a gate. Willowmere care is Hobb, indoors.

Beat ids below are proposals for `beat:<id>` keys, used only so a later talk plays once.

---

## 1. Shipped town beats: unchanged

Quote, then **unchanged**.

### Willowmere

`arrive:0` Guard Holt — **unchanged**

> You’re the first person through from the south in a week, and I’d like to know how you managed it.  
> A man called Gorran has the north road. He takes a cut of every cart, and lately he takes the cart.  
> I’ve nobody to send. So I’m writing your name in my tally, and I’d take it kindly if you came back to be crossed off.

`after:0` Guard Holt — **unchanged**

> Listen. That’s cartwheels. You can go a year without a sound and only notice when it’s back.  
> Gorran had burn marks on his coin, did you see? Somebody in the desert was paying him to keep this road shut.

Onward, if Ember still unbeaten — **unchanged**

> Sunscar would know who. It’s west, over the sand. Your name stays on my page till you’re home.

### Sunscar

`arrive:1` Guard Rhea — **unchanged**

> Get under the shade. There, now you can talk. Everyone comes in off that road trying to be polite with their mouth full of sand.  
> That glow behind the dunes isn’t sunset. It’s the temple. Ignis has the fires lit day and night, and every week the wells drop another hand.  
> Drink first. Then, if you’re the sort who goes and looks at things, go and look at that.

`after:1` Guard Rhea — **unchanged**

> It’s dark out there. Do you know how long it’s been since we had stars on that side of town?  
> The odd thing is what we found in the temple stores. Ice. Cut blocks of it, packed in straw, more than any fire-priest should want.

Onward, if Frost still unbeaten — **unchanged**

> It was cut at Frostpeak. Somebody up there was keeping Ignis cool, and I doubt it was a favor.

### Rimehold

`arrive:2` Old Brynja — **unchanged**

> In, in, in. Stand by the hearth. We build around it so nobody has to walk far to be warm.  
> This lake used to open every spring. Then Glaciera sat down on the peak and called it hers, and it’s been one long winter since.  
> There’s a bowl for you. There’s always one more than I need.

`after:2` Old Brynja — **unchanged**

> There’s water running under the ice. Put your ear down. I’ll hold your coat.  
> Sten went through her hall. No throne, he says. A desk, and a wire running west out of the wall, humming.

Onward, if Storm still unbeaten — **unchanged**

> Follow it to Stormspire, if you’re set on following things. Eat something first.

### Neon Harbor

`arrive:3` Guard Juno — **unchanged**

> Smile for the camera. There, on the lamp post. And that one. The syndicate likes to know who’s in its city.  
> Director Null runs all of it from a room nobody’s seen. The lights, the freight, who gets to be a problem.  
> I’m port guard. I guard the port. If somebody were to go upstairs and be a problem, I’d be looking at the water.

`after:3` Guard Juno — **unchanged**

> The whole board went dark at once, and then the ordinary lights came on. I didn’t know we had ordinary lights.  
> Null kept books. The bandits, the temple, the Queen were all just entries. And every one was paid in the same grave-silver.

Onward, if Abyss still unbeaten — **unchanged**

> There’s only one place that mints it. South, down in the Hollow. Take a lamp. Take two.

### Gloamhaven

`arrive:4` Gravekeeper Ode — **unchanged**

> Evening. It’s always evening. You’ll be wanting the lane, it goes up and up and there’s a bell at the top.  
> Below us is Morrigan’s court. She doesn’t raise the dead, whatever you’ve heard. She just won’t let anybody finish.  
> I’ve kept these graves tidy a long time. I’d like the people in them to have some peace. I’d like some myself.

`after:4` Gravekeeper Ode — **unchanged**

> I felt it through the spade. Every one of them, all at once, like a house settling at night.  
> She wasn’t gathering silver for herself. She was paying toll to something above, to keep her kingdom out of time’s reach.

Onward, if Rift still unbeaten — **unchanged**

> Go north, as far as north goes, where the sky’s come apart. They keep a light on for travelers.

### Starfall Sanctum

`arrive:5` Oracle Lys — **unchanged**

> You came by the road, one step after another. You’ve no idea how rare that is up here.  
> Aurelion sleeps in the wound in the sky. While it dreams, no ending holds. Bandits, fires, winters, queens: they all bought a little of that dream.  
> Wake it, and things may end again. So may we, one day. We talked it over. We’d like you to go.

`after:5` Oracle Lys — **unchanged**

> The tear has closed. It left a scar, a thin bright one. I’ve put it on the chart as a constellation.  
> I’m calling it the Traveler. It’s walking, if you hold the slate the right way up.

`ending` Oracle Lys — **unchanged**

> Six roads, and there’s somebody on every one of them tonight. I can see their lamps from here.  
> A guard in Willowmere has your name on a clean page. An old woman in Rimehold has your bowl out. They’re not waiting for a hero. They’d just like to know you got home.  
> You changed the ending for all of us, mostly by letting there be one.  
> Go on. The roads are open. Take the long way.

**First Willowmere walk:** only `arrive:0`.  
**First walk home after a boss:** only that town’s `after:N`, plus the onward line if that next region is still unbeaten.

---

## 2. Later talks

None of these replace a shipped line. Each plays once. None joins a town beat list. None plays while that speaker’s `questNpc` still returns true. Indoor ids are ordinary chat: `talkStep` ignores them, and they have no `npc.quest`.

### Visit order, one later line per talk

Skip a line whose `when` does not hold, or whose recruit is owned so the fallback is unused. Then play the next line in that speaker’s order, still one line this talk.

**Hobb** (`int:0:house0res`)

1. `later:care:0` — after `arrive:0`, or after outskirts is already cleared
2. `later:sit:0` — after care has played, or on a later Willowmere talk if care already played
3. `later:notice:0` — after Gorran is beaten and `after:0` has played, if the player entered Willowmere
4. `later:win:0` — same clear window as the notice, next visit
5. Tessa fallback — if Tessa is not on the roster
6. `later:portal` waits on Lettie, not Hobb

**Lettie** (`int:0:house1res`)

1. Kaede fallback — if Kaede is not on the roster
2. `later:cost:0` — after Gorran is beaten and `after:0` has played, if the player entered Willowmere
3. `later:portal` — after a universe visit home

A default later walk into Willowmere after Gorran can hear Lettie’s cost and Hobb’s notice, two talks, without the optional quest.

**Ilya** (`t1n1`)

1. `later:cost:1` — after Ignis is beaten and `after:1` has played, if the player entered Sunscar
2. `later:notice:1` — next Ilya talk
3. *The Moved Stone* hearer talk, if that quest is started and the clues are done. That hearer talk is a quest talk step, not a later ordinary line. If the hearer step is open, `talkStep` plays it and the later line waits.

**Yusra** (`int:1:house0res`)

1. `later:win:1`
2. Brakk fallback — if Brakk is not on the roster

**Liv** (`t2n3`)

1. `later:cost:2` — after Glaciera is beaten and `after:2` has played, if the player entered Rimehold
2. `later:notice:2` — next Liv talk
3. *The First Fish* hearer talk, if that quest is started and the clues are done. If that hearer step is open, `talkStep` plays it and a later line waits. Do not play a later cost or notice on the same talk as Tove’s hearer step.

**Oda** (`int:2:house0res`)

1. Lumi fallback — if Lumi is not on the roster

**Arvid** (`t2n4`)

1. `later:win:2` — only after *One Bowl Too Many* talk on Arvid is done. If that shipped step is open, the shipped step wins.

**Kiko** (`t3n1`)

1. `later:cost:3` — after Null is beaten and `after:3` has played, if the player entered Neon Harbor
2. `later:notice:3` — next Kiko talk
3. Riko fallback — if Riko is not on the roster

If *The Empty Shift* talk on Kiko is open, that shipped step wins and Kiko’s later line waits.

**Grandpa Sook** (`int:3:house1res`)

1. `later:win:3`
2. Garrow fallback — if Garrow is not on the roster

**Hester** (`t4n4`)

1. `later:cost:4` — after Morrigan is beaten and `after:4` has played, if the player entered Gloamhaven
2. `later:notice:4` — next Hester talk

If *Still Here* talk on Hester is open, that shipped step wins and Hester’s later line waits.

**Nan Tully** (`int:4:house1res`)

1. `later:win:4`
2. Onimaru fallback — if Onimaru is not on the roster

**Pell** (`int:4:house0res`)

1. Vex fallback — if Vex is not on the roster

**Cass** (`int:5:house1res`)

1. `later:cost:5` — after Aurelion is beaten and `after:5` has played, if the player entered Starfall
2. `later:notice:5` — next Cass talk
3. Seren fallback — if Seren is not on the roster

**Ansel** (`int:5:house0res`)

1. `later:win:5`

### This fighter, after Holt

- id: `later:care:0`
- mark: LATER TALK
- speaker: Hobb (`int:0:house0res`)
- when: the player has heard `arrive:0`, or outskirts is already cleared
- do not wait on Wren
- do not wait on *Whispers at the Well*
- do not wait on Wren’s cleared buckets line
- do not speak seven or eleven buckets
- first Willowmere walk stays Holt alone; this is a later indoor talk after that walk

> Holt wrote a name on a page. I know travelers by whether they mind the bread.  
> I don’t know yours yet. Come back, and I’ll learn how you take a loaf.

### Sit down, Willowmere

- id: `later:sit:0`
- mark: LATER TALK
- speaker: Hobb (`int:0:house0res`)
- when: `later:care:0` has played; player has heard `arrive:0`, or outskirts is already cleared

> Eat before you go north. The bread’s resting, but there’s a heel with your name on it, near enough.  
> I’d like the person Holt wrote down to have sat in this kitchen.

### Default private costs

Each is LATER TALK, after that region is cleared, and after that town’s shipped after-beat if the player has entered the town. None requires the optional quest. Each asks this person to let one ordinary thing end, then one quiet sentence toward Lys’s question. None is a speech about destiny. None locks a road.

**Willowmere** — Lettie (`int:0:house1res`) — `later:cost:0`

> I kept a torn sleeve on the hook. If they didn’t come back, I’d mend it anyway.  
> The carts finished coming. I took the sleeve down. A worry can end.  
> If a road can finish, I suppose a night can too. Don’t let me keep you.

**Sunscar** — Scholar Ilya (`t1n1`) — `later:cost:1`

> I kept one pot wet, in case the fires wanted another glaze.  
> They’re out. I let the clay dry. A firing can finish.  
> If a fire can stay out, a night can finish too.

**Rimehold** — Liv (`t2n3`) — `later:cost:2`

> I kept his chair facing the lake, as if winter still needed a guard.  
> He’s retired. I turned the chair toward the hearth. A watch can end.  
> If a winter can finish, a night can too.

This sits beside Liv’s cleared snowman lines. The snowman stays retired. The chair’s watch is the ordinary thing she lets end.

**Neon Harbor** — Vendor Kiko (`t3n1`) — `later:cost:3`

> I kept a spare battery in the drawer, for nights the lights went out and stayed out.  
> The ordinary lights held. I sold the spare. A dark drawer can empty.  
> If a watched night can finish, so can the next one.

This does not restage Blue Hat or Desmond.

**Gloamhaven** — Old Hester (`t4n4`) — `later:cost:4`

> I kept a plate at the table for someone who couldn’t finish.  
> The graves settled. I took the plate away. Clearing a place is not the same as forgetting.  
> If a person can finish, a night can too.

This does not restage her cleared low-path walk.

**Starfall** — Cass (`int:5:house1res`) — `later:cost:5`

> I kept a spare slate, in case the night wrote itself twice.  
> I filed it. A copy can finish.  
> If nights can finish, Lys can ask you to let them.

This does not restage Cass’s cleared lens on the road, and it does not walk anyone down pilgrim steps.

### Stop / stood / answered notices

Each is LATER TALK in the town of that fight. Same meaning: the fighter had to stop, then stood, then something answered, and that town felt it. True if no summon was called. Does not name Focus, Resolve, DEF, or a card. Not during Focus. Not chained after `after:N`. Not on the first Willowmere walk. Optional class clause, all ten or none, may follow on that same notice talk, and that talk still plays no other later line.

Class clauses, unchanged in wording from revision 2:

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

**Willowmere** — Hobb (`int:0:house0res`) — `later:notice:0`

- when: outskirts cleared; if the player has entered Willowmere, `after:0` has played

> You came in and stopped, like dough that needs a minute. Then you stood.  
> After you stood, something answered. The loaf ticked in the cloth. This kitchen felt it.

**Sunscar** — Scholar Ilya (`t1n1`) — `later:notice:1`

- when: ember cleared; if the player has entered Sunscar, `after:1` has played
- next Ilya visit after `later:cost:1`

> A pot has to rest before it takes the color. You stopped in that fight.  
> Then you stood. Something answered. The last glaze ticked on the shelf. Sunscar felt it.

**Rimehold** — Liv (`t2n3`) — `later:notice:2`

- when: frost cleared; if the player has entered Rimehold, `after:2` has played
- next Liv visit after `later:cost:2`

> I stop when the snow comes sideways. You stopped in that fight.  
> Then you stood. Something answered. His chair knocked the wall. Rimehold felt it.

**Neon Harbor** — Vendor Kiko (`t3n1`) — `later:notice:3`

- when: storm cleared; if the player has entered Neon Harbor, `after:3` has played
- next Kiko visit after `later:cost:3`
- if *The Empty Shift* talk is open, that shipped step wins and this waits

> My stall lights dip when the battery goes. You stopped in that fight, like that dip.  
> Then you stood. Something answered. The lights held without me saying my name. The harbor felt it.

**Gloamhaven** — Old Hester (`t4n4`) — `later:notice:4`

- when: abyss cleared; if the player has entered Gloamhaven, `after:4` has played
- next Hester visit after `later:cost:4`
- if *Still Here* talk is open, that shipped step wins and this waits

> I stop on the high path when my knees say so. You stopped in that fight.  
> Then you stood. Something answered. The lane bells felt it. So did I.

**Starfall** — Cass (`int:5:house1res`) — `later:notice:5`

- when: rift cleared; if the player has entered Starfall, `after:5` has played
- next Cass visit after `later:cost:5`

> A lens has to go still before it shows a road. You stopped in that fight.  
> Then you stood. Something answered. The lens fogged, then cleared. The Sanctum felt it.

The default notice works if every class clause is skipped.

### Later win facts

Each is LATER TALK, after that region is cleared, and after that town’s shipped after-beat if the player has entered the town. Speaker is not the arrive voice who just gave the after-beat. One line on that visit, in the order named above.

**Willowmere** — Hobb (`int:0:house0res`) — `later:win:0`

> The miller’s cart came on time. I left the extra latch off the door.  
> Nobody needed a late loaf. Felt like a morning.

This does not restage Bram’s fifth sack.

**Sunscar** — Yusra (`int:1:house0res`) — `later:win:1`

> I left the shutters open after supper. The room stayed cool.  
> I didn’t hang a wet sheet. Felt like a night that meant to end.

This sits beside her cleared sleep without a wet sheet. She is choosing not to hang one, not reporting the same first night again.

**Rimehold** — Scholar Arvid (`t2n4`) — `later:win:2`

- when: frost cleared; *One Bowl Too Many* talk on Arvid is done

> The yetis are still on the high rocks, building that wall to keep us out.  
> This morning a child’s mitten sat on our side of the south stones. I wrote it beside the wall. The wall did not move.

**Neon Harbor** — Grandpa Sook (`int:3:house1res`) — `later:win:3`

> I left the radio on the club station through a whole song.  
> Nobody cut the middle out. I sat through it with the kettle.

Moss stays on the step he is still sitting on. This line does not move him.

**Gloamhaven** — Nan Tully (`int:4:house1res`) — `later:win:4`

> I baked because the morning asked for bread.  
> I left a slice on the sill. Nobody needed it at four.

This sits beside her cleared birthday. It does not restage Hester’s dry stones.

**Starfall** — Brother Ansel (`int:5:house0res`) — `later:win:5`

> I put the chalk down and left the window open.  
> The slate stayed dry. The morning stayed the morning.

Dov does not walk the pilgrim steps. Ara does not walk those three steps. This does not restage Ansel’s matching chart; the chart matching already happened. This is the morning after he could put the chalk down.

---

## 3. Portal notice, Willowmere

- id: `later:portal`
- mark: LATER TALK
- speaker: Lettie (`int:0:house1res`)
- when: portal unlocked, and the player has returned from any universe visit
- not on Wren
- not on a gate

> You went through the door in town, fought with that world’s cards, and came home.

If the player never uses the portal, this never plays. No second notice. No lecture.

---

## 4. Recruit lines, owned only, plus fallback

Each is LATER TALK, once. If the recruit is not on the roster, play the fallback with the named speaker, on that speaker’s visit order. Neither requires the recruit in the active three. None recites the `RECRUITS` blurb. None copies a shipped reaction. Fallbacks sit on safe speakers.

### Tessa

- owned `tessa`: Scout Tessa, Willowmere, after she has joined  
  > The north mud used to take my boot. This morning it let go.  
  > I wiped it on the fence and kept walking.

- fallback, Hobb (`int:0:house0res`):  
  > A scout left a strap on the bread hook and didn’t come back for it.  
  > I think she meant that as a hello.

### Kaede

- owned `kaede`: Kaede Hoshiro, Willowmere, after she has joined  
  > The den smelled like a closed room. I stayed until it didn’t.  
  > If the road still wants a walk, I’ll take it.

- fallback, Lettie (`int:0:house1res`):  
  > A woman left a mended sleeve on my hook. It smelled of sword oil.  
  > She asked if the tall grass still takes a knee. I said the road might know.

### Brakk

- owned `brakk`: Brakk Ironhide, Sunscar, after he has joined  
  > I carried a water skin up the dune and set it in the shade for whoever came last.  
  > Wells are filling. I’ll sit when the last bucket comes up full.

- fallback, Yusra (`int:1:house0res`):  
  > A big fellow left his shoes at my door and would not sit on the cool floor.  
  > He watched a water skin in the shade. Didn’t sit.

### Lumi

- owned `lumi`: Lumi Sorel, Rimehold, after she has joined  
  > I counted spoons, not patients. Everyone who sat down got one.  
  > Broth’s still on. I checked twice.

- fallback, Oda (`int:2:house0res`):  
  > A medic warmed a spoon in my ash and left the stack by the runners.  
  > Broth’s still on, she said. She checked the stack twice.

### Riko

- owned `riko`: Riko Tempest, Neon Harbor, after she has joined  
  > I stood under the flyover and let the ordinary light hit my face.  
  > Nobody told me to move.

- fallback, Vendor Kiko (`t3n1`), after the cost and the notice:  
  > A girl stayed after buying a cable, just to watch a streetlamp behave.

### Garrow

- owned `garrow`: Garrow Quill, Neon Harbor, after he has joined  
  > I turned in a job that wasn’t on the board.  
  > Raz looked at the paper, then at me, and poured the coffee anyway.

- fallback, Grandpa Sook (`int:3:house1res`):  
  > A hunter left a coffee on my radio and asked for no receipt.  
  > I played him the club station. He stayed for the middle.

### Vex

- owned `vex`: Vex, Gloamhaven, after Vex has joined  
  > I took the high path. The low stones were honest about being wet.  
  > That’s all.

- fallback, Pell (`int:4:house0res`):  
  > Someone left a sweet on the pumpkin I carved. It was still warm.  
  > The high path was dry. I ate the sweet and recut “beloved.”

### Onimaru

- owned `onimaru`: Onimaru, Gloamhaven, after he has joined  
  > The hill is quieter. I keep listening for a job that isn’t a fight.  
  > There is. Nan put cake in my hands. I’m still deciding if that’s a trap.

- fallback, Nan Tully (`int:4:house1res`):  
  > A horned fellow asked if cake counted as finishing a day.  
  > I said it counted if he sat down. He sat.

### Seren

- owned `seren`: Seren Vale, Starfall, after Seren has joined  
  > I watched the gate until the morning finished.  
  > Days coming one at a time is the harder practice.

- fallback, Cass (`int:5:house1res`):  
  > A monk asked the lens to show the road, then waited for the glass to clear.  
  > When it cleared, there were only people. The monk nodded and went to breakfast.

---

## 5. New optional quests, one per region

These do not replace the five story fights. They do not replace existing town quests. A player can skip them. The default private cost and the town notice do not require them.

Shape: giver id `talkStep` can open, open offer, cleared offer, progress, turn-in, steps. `WQ.available` only checks other quests, so both offers are written here. A later implementer picks the offer from whether that region’s boss is beaten.

The clues show the answer. A hearer, if used, hears what the clues already showed and does not quiz. The giver lives with the answer at turn-in. There is no three-option quiz. No hint names the clue.

World steps use walking distance from the town gate. Willowmere coordinates of old quests stay untouched. New Willowmere sites sit after existing ones: distance 40 or farther.

No fight in these six. Offers sound like the people in `TOWNS`.

Talk targets are `t0n2` style ids. No `int:` id.

---

### Willowmere — The Other Price

**Giver.** Maren (`t0n4`). Giver key: `maren`.  
**Talk.** Pip (`t0n2`), hearer only, after the clues. Pip’s shipped jobs can still open; `talkStep` runs first, so a started quest hearer talk can play. Pip carries no later ordinary line.  
**Requires.** none  
**Turn.** Maren wants her corner back. She has to decide who the shut week’s corner belongs to.

**How the player reaches Maren.** Reuse giver key `maren`. `addQuestGivers` writes one key onto `npc.quest`. A second Maren quest joins `willowmereOffers('maren')`. If *Market Shortfall*, *The Wax Seal*, *A Market Charter*, or this new job is still open, walking up to Maren opens her offer list. If two or more jobs are open, the player can pick *The Other Price*, or choose Just passing through. A single remaining job goes straight to that offer. Later ordinary talk never sits on Maren while any of those jobs can still open.

**Dialogue**

- Open offer: If you see a wagon with a blue cloth on the handle, send it my way. I’ve been waiting on that delivery all morning. There’s another wait on the well side of my corner, a stool that isn’t mine. Look, then tell me if I’m still the only one who belongs there.
- Cleared offer: The wagon with the blue cloth came in. Eleven weeks for ribbon. The stool by the well is still worn on one side. I’d like to know if I have to keep pretending the shut week never sat there.
- Progress: The crate, then the stool. Ask Pip whose dates sat there. Then come tell me whose corner it is.
- Turn-in: Then the shut week made a second stall, and I don’t get to pretend it didn’t. I’ll keep my shelf. I’ll leave the stool. Take this gold.

**Steps**

1. clue, distance 40: Well-side crate. A stamp from a west cart, not Maren’s tally. Dates packed in straw, still dry.
2. clue, distance 41: Worn stool. One side polished. It faces the well, not the road. A slate leans on it with two columns of prices. The shut-week dates are the ones that sold.
3. talk `t0n2` Pip, after 0 and 1. No quiz. Pip hears what the clues showed.  
   > I sorted dates by a knot I don’t use for Maren. They sat through the shut week. That’s a stall.

The crate, the stool, the slate, and Pip’s knot already show that the shut-week seller belongs on that corner. Maren lives with leaving the stool.

**Reward idea.** 70 gold.

---

### Sunscar — The Moved Stone

**Giver.** Old Sefu (`t1n3`). Giver key: `sefu`.  
**Talk.** Scholar Ilya (`t1n1`), hearer only.  
**Requires.** none  
**Turn.** Sefu wants his camp stone where he left it. He has to change the rule he lives by.

**Walk-up on Sefu.** *Nine Wells* already finishes a talk on `t1n3`. `talkStep` runs before the offer path. If that shipped step is open, the *Nine Wells* talk wins, and *The Moved Stone* waits. After that shipped talk is done, walking up to Sefu can open the new offer. Do not quiz Sefu, Nadia, or Qasim.

Check Sefu’s shipped voice: dunes, a stone before camp, short, dry.

**Dialogue**

- Open offer: Dunes move while you sleep. Pick out a stone on the horizon before you make camp. This morning my stone was west of where I left it. That’s not a dune’s manners. Go and look.
- Cleared offer: Dunes aren’t walking toward the temple. You can pitch a tent now and find it in the morning. My stone still isn’t where I left it. Go and look, then tell me if I can keep picking stones the old way.
- Progress: The stone, then the hook in the sand. Ask Ilya what the peg and the print are. Then come tell me.
- Turn-in: Then a person moved what I treat as the land’s mark. I’ll pick a new stone. I’ll also ask who slept there. That’s a new rule. I don’t like it. I’ll keep it.

**Steps**

1. clue, distance 12: Camp stone. Sefu’s chalk notch, now west of the pale rock. The old hollow still holds his print.
2. clue, distance 18: Sand hook. A water-skin peg driven where no camp of Sefu’s would sit. Ripples stop at the peg. A sandal print does not.
3. talk `t1n1` Ilya, after 0 and 1. No quiz.  
   > That’s a camp. A person moved the stone to make room. Tell Sefu.

The moved notch, the peg, and the sandal print already show a person camped there. Sefu lives with the new rule.

**Reward idea.** 120 gold, 1 herb.

---

### Rimehold — The First Fish

**Giver.** Fisher Tove (`t2n0`). Giver key: `tove`.  
**Talk.** Liv (`t2n3`), hearer only.  
**Requires.** none  
**Turn.** Tove wants the promise kept. He has to keep it without stretching the word.

Reuse giver key `tove`, so *The Lamp on the Ice* and this job stay on the same key.

Do not mention Ebbe, a missing brother, the lamp, the drip, the scarf, or a hut.

Liv is also a later-talk speaker. If this hearer step is open, `talkStep` plays it and Liv’s later cost or notice waits for another talk. Do not stack them.

**Dialogue**

- Open offer: Hear that little cracking sound? It means the lake is shifting. Fish from the shore today. I promised Brynja the first fish of the opening. I’ve been handing her shore-fish and calling them first. Walk the shore and see what I’ve been doing with that word.
- Cleared offer: Hear that? That’s a drip. The lake can speak again. I still promised the first fish of the opening. Walk the shore and see whether I can give it now, or whether I have to wait.
- Progress: The marked bowl, then the waiting jar. Ask Liv what a first is. Then come tell me.
- Turn-in: A first can only happen once. I’ll stop calling a shore-fish the first. I’ll keep the promise by waiting for a true opening. Liv can tell Brynja I said so.

**Steps**

1. clue, town spot, reuse a shore tile in town:2 if the implementer places it; else distance 8: Bowl marked FIRST. Small bones. Shore-fish. The bowl is clean, as if it is washed every winter.
2. clue, distance 14: Jar in the snow. One larger bone, frozen. A tag reads WAITING, in Tove’s hand.
3. talk `t2n3` Liv, after 0 and 1. No quiz.  
   > He brings a fish every winter. A first can only happen once. I’ll say so at supper if he won’t.

The bowl, the washed bones, and the waiting jar already show the stretched word. Tove lives with waiting for a true first.

**Reward idea.** 160 gold.

---

### Neon Harbor — The Club Step

**Giver.** Tam (`t3n4`). Giver key: `tam`.  
**Talk.** none. The clues show the waiting. Tam hears it at the turn-in and lives with knocking.  
**Requires.** none  
**Turn.** Tam wants the door to open because he waited. He has to stop waiting and knock.

Tam is now a giver, so later talks do not sit on Tam. Do not quiz Juno. Do not send a new talk step to Kiko while *The Empty Shift* talk can still be open. Do not use Blue Hat, Desmond, the crane log, or tide duty. Kiko is not a talk target.

**Dialogue**

- Open offer: Pulse Club is down the lower lane. You can hear the bass from the steps when the door opens. I’ve been waiting on the step for that sound to count as an invitation. It doesn’t. Look at the step, then come tell me what waiting got me.
- Cleared offer: DJ Nyx played a whole set with no syndicate jamming it. I heard what the middle of a song sounds like. I’m still waiting on the step. Look, then tell me if I can knock now.
- Progress: The step, then the chalk mark. Then come tell me what the marks say.
- Turn-in: Then waiting wasn’t the job. I’ll knock. If they write me down, they write me down. I’m going in.

**Steps**

1. clue, town spot, lower-lane tile in town:3: Club step. Two scuffs: one standing, one sitting. A drink token on the rail, date rubbed off.
2. clue, distance 9: Alley chalk. An X, and under it TAM WAITED, counted in tally marks. The last mark is fresh.

The scuffs and the tally already show that waiting never opened the door. Tam lives with knocking. There is no quiz.

**Reward idea.** 200 gold.

---

### Gloamhaven — Who Filled the Light

**Giver.** Guard Morne (`t4n2`). Giver key: `morne`.  
**Talk.** none. Ode is not a talk target. *Still Here* still uses Ode’s offer path.  
**Requires.** none  
**Turn.** Morne wants Ode to be the only one who leaves a light for the families. A family filled their own light after work. Morne has to stop treating every light as Ode’s.

**New object.** A family’s after-work card on the shift board, and a tin of supper-oil with wick cuttings on that family’s own doorstep. That is not Ode’s hill lantern round. Ode’s idle line is still true: she leaves little lanterns for families who come after work. This family finished work and filled a light themselves, on their own step, with kitchen oil. The reveal is the doorstep tin and the after-work card, not another hill lantern.

Morne is now a giver, so later talks do not sit on Morne. Do not use three knocks, the diggers’ call, Pell as a quiz, the tool shed, or the eleven names.

**Dialogue**

- Open offer: Wind coming down from the rift sounds like a cart that never quite arrives. I keep this lane. I found a family’s door with supper-oil on the step after the work horn, and I don’t know if that’s a light I stop. Look, then tell me.
- Cleared offer: Wind’s stopped. I hadn’t noticed how long I’d been leaning into it. I still keep the lane. That family’s doorstep still smells of supper-oil. Look, then tell me whether I still stop them.
- Progress: The after-work card, then the doorstep tin. Then come tell me whose light it is.
- Turn-in: Then they filled it themselves, after work, because they were done waiting on a round. I’ll stop treating every light as Ode’s. She can leave hers. They can leave theirs.

**Steps**

1. clue, town spot, lane board in town:4: After-work card. A family name, a horn time, and in a child’s hand: WE’RE HOME. WE’LL SEE TO IT.
2. clue, distance 15: Doorstep tin. Cooking oil, onion in the wick cuttings, a rag that was drying on the line. The step is swept. A later boot print goes back in, not up the hill.

The card and the tin already show the family filled their own light after work. Morne lives with leaving it theirs. There is no quiz, and no hill-lantern reveal.

**Reward idea.** 240 gold, 1 potion.

---

### Starfall — Down From the Gate

**Giver.** Sentinel Ara (`t5n2`). Giver key: `ara`.  
**Talk.** none. Do not quiz Nim. *The Hour Between* can still claim `t5n3`.  
**Requires.** none  
**Turn.** Ara wants to keep watching from the gate-post. She has to leave that post.

**Continuity object.** She leaves the gate-post and walks the inner court. She does not walk the pilgrim steps. Dov’s shipped line stays: somebody ought to go down them. Ara does not restage those three steps.

Ara is now a giver, so later talks do not sit on Ara. Do not repeat her shipped request that a light be left. Do not use the pilgrim lunch, the two clocks, Dov’s button, or Monday charts.

**Dialogue**

- Open offer: I watch the high road from this gate. Town sits behind me, and I don’t turn around. Come back and tell me if a sentinel who never turns has finished the job.
- Cleared offer: I watched the high road for a dragon for nineteen years. Today people came for the view. I’m still at this gate, facing out. Find whether I should still stand here facing only the road.
- Progress: Her boot line at the post, then the drawing on the town side of the post. Then come tell me.
- Turn-in: Then I watched a road and never the town behind me. I’ll leave this post. I’ll walk the inner court, and I’ll watch from where the town can see me. That’s a different job. I’ll do it.

**Steps**

1. clue, town spot, gate tile in town:5: Gate line. Ara’s boots stop at the post. No print of hers on the town side.
2. clue, town spot, inner face of the same post: A child’s drawing of the town, roofs and a slate, tucked where only someone who turned around would see it. It is not on the pilgrim steps.

The boot line and the inward drawing already show she has watched one way only. Ara lives with leaving the post and walking the court. There is no quiz.

**Reward idea.** 280 gold, 1 elixir.

---

## 6. What an implementer should not do

- Do not rewrite the shipped beats in section 1.
- Do not put later talks on the town beat list.
- Do not move Willowmere quest coordinates.
- Do not replace the ten town quests.
- Do not add dialogue during Focus.
- Do not voice summons or famous card characters.
- Do not give Gorran through Aurelion a new line.
- Do not bump the save for these beat keys.
- Do not lock a region, or write that a pass opens.
- Do not kill a recruit.
- Do not aim a talk step at an `int:` id.
- Do not let a cleared offer claim the dead boss still rules.
- Do not edit a shipped reaction so a new line can fit.
- Do not play a later ordinary line while `questNpc` would still open a job or a shipped talk step.
- Do not play two later lines in one talk.
- Do not send a new talk step to Sefu, Nadia, Sten, Arvid, Kiko, Juno, Vale, Hester, Lys, or Nim.
- Do not send *Who Filled the Light* to Ode.
- Do not hang Wren’s care, or any new-player line, on a gate.
- Do not make the six optional quests required for the private cost or the notice.

The five story fights per region stay the spine of combat. These quests are a townsperson asking for one answer, then living with it. A default walk still hears one private cost and one notice in the town of the fight.
