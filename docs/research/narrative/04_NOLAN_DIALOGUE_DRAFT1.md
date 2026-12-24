# Dialogue and quests

Nolan, 2026-12-24. Implementable-as-a-plan lines. The story plan is [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md).

Every line below is original. Beats are at most four lines. Quest panels stay short enough for a phone. Existing Willowmere quests, their coordinates, and the ten town quests stay. New quests are proposals.

When-conditions use the shipped `town_life` / `town_quests` shapes: `cleared`, `quest`, `finished`, plus roster checks for recruits. Beat ids are proposals for `beat:<id>` keys.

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

---

## 2. New town beats

None of these replace a shipped beat. Each plays once. Four lines max.

### Willowmere care, after first arrival

- id: `care:0`
- speaker: Old Wren
- when: after `arrive:0` has played; Gorran not required
- replaces: no — **new**
- required for spine: no; strongly wanted before the first fight

> Eleven buckets when the road is kind. Seven, this week.  
> If you go north, drink first. Then come back, so I can count you with the water.

### Willowmere ordinary win, after shipped after:0

- id: `ordinary:0`
- speaker: Farmer Bram
- when: `cleared: outskirts`
- **new**

> I set the fifth sack aside again this morning. Habit.  
> Then I put it back on the cart. Felt like lying to the road, keeping it.

### Sunscar ordinary win

- id: `ordinary:1`
- speaker: Nadia (`t1n4`)
- when: `cleared: ember`
- **new**

> I hung a cloth in the temple shade this morning.  
> It dried in an hour. First time that patch of air has been only air.

### Rimehold ordinary win

- id: `ordinary:2`
- speaker: Fisher Tove
- when: `cleared: frost`
- **new**

> I put my ear to the ice, same as Brynja told you.  
> It drips. I’ll be late to my own boat, listening.

### Neon Harbor ordinary win

- id: `ordinary:3`
- speaker: Vendor Kiko
- when: `cleared: storm`
- **new**

> I opened a fresh page in the tab book.  
> First line isn’t a hat color. It’s a person.

### Gloamhaven ordinary win

- id: `ordinary:4`
- speaker: Ashling (`t4n3`)
- when: `cleared: abyss`
- **new**

> I knocked three times on the bed frame, like I used to.  
> Nobody knocked back. I think that means they finished.

### Starfall ordinary win

- id: `ordinary:5`
- speaker: Brother Ansel
- when: `cleared: rift`
- **new**

> I copied last night’s chart and it matched the night before.  
> I put the chalk down. My fingers didn’t know what to do.

### Finishing is a kindness: Gloamhaven echo

- id: `echo:finish:4`
- speaker: Gravekeeper Ode
- when: after `arrive:4`; Morrigan not required
- **new**, optional

> People think a grave is the end.  
> Here, the end keeps getting postponed. I’d like to see a kindness that finishes.

### Finishing is a kindness: Starfall, if Ode was never heard

- id: `echo:finish:5`
- speaker: Oracle Lys
- when: after `arrive:5`; `beat:echo:finish:4` not seen; Aurelion not required
- **new**, optional

> A night that will not close is the same trouble as a grave that will not settle.  
> We are not asking you to break the sky for glory. We are asking it to finish.

### Spent return, any town inn, after any boss

- id: `spent:first`
- speaker: local inn voice (Willowmere: Old Wren; others: the town’s arrive voice)
- when: first town walk-in after any region boss, if the party’s last fight was that boss
- **new**, optional. Does not name Focus or Resolve.

> You look like you had to stop in the middle of it.  
> Good. People who never stop don’t come back to be counted.

---

## 3. Portal notice, Willowmere

- id: `portal:home`
- speaker: Guard Holt
- when: portal unlocked, and the player has returned to Willowmere from any universe visit
- **new**, once

> You went through the door in town, fought with that world’s cards, and came home.  
> That’s the whole of it. Don’t let anyone sell you a longer story.

If the player never uses the portal, this never plays.

Optional Wren follow, only if `portal:home` has played:

> The well doesn’t care which door you used.  
> Drink anyway.

---

## 4. Recruit lines, owned only, plus fallback

Each is a once-only beat. If the recruit is not on the roster, play the fallback. Neither requires the recruit in the active three.

### Tessa

- owned `tessa`: Scout Tessa, Willowmere, after outskirts cleared  
  > The trail’s a road again. I used to walk it like it might bite.  
  > If you’ll still have me, I’ll walk it louder.

- fallback, Old Wren:  
  > Tessa walks louder now she has somebody to walk with. I mean that kindly.

(Wren’s shipped reaction already exists. If that reaction has played, skip the fallback.)

### Kaede

- owned `kaede`: Kaede Hoshiro, Willowmere or Outskirts road, after she has joined  
  > I came looking for a rival worth the walk.  
  > The north road was shut. That’s a poorer reason, and it was enough.

- fallback, Guard Holt:  
  > A swordswoman asked after you. Said the road owed her a walk. I told her it owed all of us.

### Brakk

- owned `brakk`: Brakk Ironhide, Sunscar, after he has joined  
  > I don’t step back. Shade’s fine. Sitting’s for people who’ve finished.  
  > Wells are filling. I’ll sit when the last bucket comes up full.

- fallback, Guard Rhea:  
  > A big fellow stood in the shade and would not sit. Said he’d wait for the water.

### Lumi

- owned `lumi`: Lumi Sorel, Rimehold, after she has joined  
  > Broth’s still on. I checked twice.  
  > Healing’s easier when the cold isn’t trying to finish the job.

- fallback, Old Brynja:  
  > A medic left a smile in the bowl. Ate, thanked the hearth, went back out.

### Riko

- owned `riko`: Riko Tempest, Neon Harbor, after she has joined  
  > Ordinary lights. My hair still does what it wants.  
  > First night I didn’t have to shout over a camera.

- fallback, Vendor Kiko:  
  > Girl with wild hair bought a battery and stayed to watch the lights come on.

### Garrow

- owned `garrow`: Garrow Quill, Neon Harbor quay, after he has joined  
  > Crane’s on the board. Strays get counted now.  
  > I asked if she got paid. Raz left her a coffee. That’s pay enough.

- fallback, Dockhand Raz:  
  > A hunter asked if the crane got paid. I said she’s staff. He tipped his hat to a machine.

### Vex

- owned `vex`: Vex, Gloamhaven, after Vex has joined  
  > Don’t ask where I came from.  
  > Ask if I came up into the light. I did. That’s all you’re getting.

- fallback, Ashling:  
  > Someone quiet took a ribbon and didn’t give a name. I tied one on the bell anyway.

### Onimaru

- owned `onimaru`: Onimaru, Gloamhaven, after he has joined  
  > I fight like there’s no tomorrow.  
  > There is. Nan put cake in my hands. I’m still deciding if that’s a trap.

- fallback, Nan Tully:  
  > Horned fellow ate cake like it was a dare. Then asked if there was more tomorrow.

### Seren

- owned `seren`: Seren Vale, Starfall, after Seren has joined  
  > I counted one sunrise. Then another.  
  > Fists can wait. Days coming one at a time is the harder practice.

- fallback, Brother Ansel:  
  > A monk counted one sunrise and went down the steps. I copied that into the margin.

---

## 5. New main-story quests, one per region

These do not replace the five story fights. They do not replace existing town quests. A player can skip them; the beats carry the spine.

Shape: giver, dialogue panels (offer / progress / turn-in), steps, `ask` with the right answer marked.

World steps use walking distance from the town gate, as `town_quests.js` does. Willowmere coordinates of old quests stay untouched. New Willowmere sites must be placed after existing ones.

Fights listed here are original foes, not region-boss replacements. Tune later in engine; this file does not set live numbers beyond a suggested level near the region’s first stages.

---

### Willowmere — The Fifth Sack

**Giver.** Farmer Bram (`t0n0`)  
**Requires.** none  
**Why this quest.** The local harm is a road that takes a fifth of everything. The player can feel that before Gorran falls.

**Dialogue**

- Offer: Gorran’s lot still take a fifth. I keep a sack by the fence out of habit. Walk the north ditch and see if the missing sacks left a trail.
- Progress: Ditch, then the empty cart bed. Tell me if the fifth sack went to a camp or to a hole.
- Turn-in: A hole, not a camp. They weren’t even feeding anyone. They were keeping us short. Take this gold. Spend it in town, where it can finish as bread.

**Steps**

1. clue, distance 8: Split grain sack. The seam was cut, not burst. Wheat in the ditch, going the wrong way from town.
2. clue, distance 14: Empty cart bed. Five chalk marks on the board. The fifth is circled.
3. talk `t0n1` Old Wren, after 0 and 1.  
   Ask: What were they doing with the fifth sack?  
   - Feeding the camp — A camp leaves crumbs and fire. You said a hole.  
   - **Right:** Keeping the town short on purpose — Yes. A fifth gone, and nobody fed. That’s not hunger. That’s a lock.  
   - Wind took it — Wind doesn’t circle chalk.  
   Hint on wrong: look at the chalk, not the weather.

**Reward idea.** 70 gold, 1 herb.

---

### Sunscar — Cool Hands

**Giver.** Guard Rhea (`t1n2`)  
**Requires.** none  
**Why.** Wells drop while the temple stays lit. The player can feel the unfinished fire without needing Willowmere’s coin.

**Dialogue**

- Offer: Nadia’s cloths dry in an hour. One shade by the temple stays wet till dusk. Go and put your hand on the sand, then tell me if the fire is drinking the wells.
- Progress: Wet shade, then the temple ditch. Don’t pick a fight with the glow. Just look.
- Turn-in: The ditch runs toward the fires, not toward the wells. They’re cooling something that should have been allowed to go out. Drink. Then do what you came to do.

**Steps**

1. clue, distance 9: Shade cloth by the temple road. Still dark with water at dusk.
2. clue, distance 16: Temple ditch. The mud is warm, and the trickle runs uphill of the well path, toward the glow.
3. talk `t1n4` Nadia, after 0 and 1.  
   Ask: Why does this cloth stay wet?  
   - The temple shade is kinder — It’s the same sun.  
   - **Right:** The ditch is feeding the fires, not the wells — That’s what I was afraid of. Water going to a fire that won’t finish.  
   - I hung it badly — I hung it. I don’t hang cloth badly.  
   Hint: follow the wet, not the glow.

**Reward idea.** 120 gold, 1 potion.

---

### Rimehold — The Lake’s Own Ice

**Giver.** Fisher Tove (`t2n0`)  
**Requires.** none  
**Why.** One winter that will not finish. Distinct from Brynja’s lamp quest.

**Dialogue**

- Offer: Lake ice should crack in the afternoon and knit at night. This ice knits all day. Walk the shore and find where it last tried to open.
- Progress: Shore crack, then the old spring hole. Listen. Don’t fall in.
- Turn-in: It tried. Something sat on the try. When that something’s gone, I’ll fish our own water again.

**Steps**

1. clue, distance 7: Shore crack. A white line, thin as thread, frozen shut again. Boot marks stop at the line.
2. clue, distance 13: Old spring hole. A wooden marker: OPEN WATER. The hole is a lid of ice with a bubble trapped under it.
3. talk `t2n2` Guard Sten, after 0 and 1.  
   Ask: What is the lake doing?  
   - Dying — Dead lakes don’t trap bubbles.  
   - **Right:** Trying to open, and being frozen shut again — That’s a winter that won’t take no for an answer.  
   - Tove is seeing things — Tove sees fish. You saw the marker.  
   Hint: the marker still says open water.

**Reward idea.** 160 gold.

---

### Neon Harbor — A Name on the Tab

**Giver.** Vendor Kiko (`t3n1`)  
**Requires.** none  
**Why.** A watched city cannot finish a private life. Distinct from the crane quests.

**Dialogue**

- Offer: I’ve got a tab for Blue Hat that’s six years long. Last night the camera over my stall turned to follow him home. Find where that camera’s cable goes.
- Progress: Stall camera, then the junction box under the flyover. Juno will want the truth, not a speech.
- Turn-in: So it wasn’t keeping the street safe. It was keeping a name from happening. Write Desmond on a fresh page. I’ll start again.

**Steps**

1. clue, town spot, reuse a stall-adjacent tile in town:3 if the implementer places it; else distance 6: Stall camera. The lens is clean. A strip of tape reads BLUE HAT, not a street number.
2. clue, distance 12: Junction box. Cables labeled FREIGHT, LIGHTS, and one unlabeled line that runs only to stall cameras.
3. talk `t3n2` Guard Juno, after 0 and 1.  
   Ask: What is the stall camera for?  
   - Catching thieves — Thieves don’t get pet names on tape.  
   - **Right:** Keeping people from using their real names — Then it’s not a camera. It’s a lock. I’ll look at the water while you do what you like about it.  
   - Selling ads — Nobody’s buying ads of Blue Hat.  
   Hint: read the tape.

**Reward idea.** 200 gold, 1 orb.

---

### Gloamhaven — A Kindness That Finishes

**Giver.** Gravekeeper Ode (`t4n0`)  
**Requires.** none  
**Why.** Distinct from the bell quests. The harm is a death that will not finish.

**Dialogue**

- Offer: I dug a practice grave last week, to keep my arms honest. This morning it’s shallower. Something is putting the earth back. Go and see whose kindness that is.
- Progress: Practice grave, then the tool shed. Ask Pell if the letters on a stone ever change.
- Turn-in: The earth went back because nothing here is allowed to stay finished. I’ll dig it again when the hill is willing. Until then, keep your own endings small and real.

**Steps**

1. clue, distance 8: Practice grave. Spade cuts still sharp. The hole is a hand shallower than Ode’s measure stick.
2. clue, distance 12: Tool shed. Ode’s measure stick has a fresh scratch at the old depth, and a second scratch above it, as if someone corrected the first.
3. talk `int:4:house0` Mr. Pell, after 0 and 1.  
   Ask: Why would a grave get shallower?  
   - Rain — Rain fills. It doesn’t lift packed earth in a dry week.  
   - **Right:** Something here will not let a finishing stay finished — Then Ode’s right to be tired. Carve me a pumpkin if you see her smile.  
   - Animals — Animals scatter. This is tidy.  
   Hint: the second scratch is careful.

**Reward idea.** 240 gold, 1 potion.

---

### Starfall Sanctum — One Day at a Time

**Giver.** Sage Orin (`t5n4`)  
**Requires.** none  
**Why.** Distinct from the two-clock quests. The harm is a night that will not close. The local sky is enough, even if Starfall is the first town the player means to finish.

**Dialogue**

- Offer: I dated a chart Monday. Tuesday it still said Monday. Copy it with me, or walk the pilgrim steps and see whose lunch is still warm.
- Progress: Monday chart, warm lunch, then ask Nim what day the button thinks it is.
- Turn-in: The day can finish. I’ll date tomorrow’s chart tomorrow. That’s a wild idea. I like it.

**Steps**

1. clue, town: Orin’s copy table. Two charts, same stars, both dated Monday, inks a day apart.
2. clue, distance 10: Pilgrim step. A lunch cloth, bread still soft, candle burned a thumb’s width.
3. talk `t5n3` Child Nim, after 0 and 1.  
   Ask: What day is it?  
   - Monday, like the charts — The charts are stuck. You aren’t.  
   - **Right:** Today. The charts are the ones that won’t finish — Then somebody should tell the sky. I’ll tell the cat.  
   - Tomorrow — Your lunch would be stale.  
   Hint: the bread is still soft.

**Reward idea.** 280 gold, 1 elixir.

---

## 6. Class-colored optional lines

Default lines above work for every class. If a later implementer wants color, one extra clause may follow the spent-return beat, never instead of it:

- Tank default extra: You held. The town can tell.
- Healer: You brought yourself back. That’s the job.
- Assassin: You spent the last of the quiet. Come in anyway.
- Summoner: Something stood with you. I didn’t ask its name.
- Tactician: You waited. Waiting counts.

If the class is unknown, say nothing extra.

---

## 7. What an implementer should not do

- Do not rewrite the shipped beats in section 1.
- Do not move Willowmere quest coordinates.
- Do not replace the ten town quests.
- Do not add dialogue during Focus.
- Do not voice summons or famous card characters.
- Do not bump the save for these beat keys.
- Do not lock a region, or write that a pass opens.
- Do not kill a recruit.

The five story fights per region stay the spine of combat. These quests are the town asking the player to notice an unfinished ordinary thing, then to let it finish.
