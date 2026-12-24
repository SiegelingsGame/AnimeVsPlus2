# Dialogue and quests

Nolan, 2026-12-24. Revision 2. Implementable-as-a-plan lines. The story plan is [`03_NOLAN_STORY.md`](03_NOLAN_STORY.md). Draft 1 is kept as [`04_NOLAN_DIALOGUE_DRAFT1.md`](04_NOLAN_DIALOGUE_DRAFT1.md).

Every new line below is original. Later talks are at most four lines. Quest panels stay short enough for a phone. Existing Willowmere quests, their coordinates, and the ten town quests stay. New quests are proposals.

**LATER TALK.** The player hears the line by walking up to the named outdoor person. It is not a town beat. It is not on the list `nextBeat` walks. Talking does not chain the next beat.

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

None of these replace a shipped line. Each plays once. None joins a town beat list.

### This fighter, after Holt

- id: `later:care:0`
- mark: LATER TALK
- speaker: Old Wren (`t0n1`)
- when: player has heard `arrive:0`, or outskirts is already cleared; Wren has not yet spoken her cleared buckets line is not required
- do not speak seven or eleven buckets

> Holt wrote a name on a page. I know families by a bucket. I don’t know yours yet.  
> Come back, and I’ll learn the sound of you.

### Sit down, Willowmere

- id: `later:sit:0`
- mark: LATER TALK
- speaker: Farmer Bram (`t0n0`)
- when: player has heard `arrive:0`, or outskirts is already cleared

> Eat before you go north.  
> I’d like the person with that name to have sat down in this town.

### The one after-fight notice

- id: `later:stood`
- mark: LATER TALK
- speaker: Farmer Bram (`t0n0`)
- when: any region boss beaten; if the player is in that boss’s town, that town’s shipped `after:N` has already played; once in the whole save
- not on the first Willowmere walk
- not chained after `after:N`
- not during Focus
- does not name Focus, Resolve, DEF, or a summon card
- stays true if no summon was called

> You had to stop in that fight, then you stood. After you stood, something answered, and this town felt it.

Optional class clause, all ten or none, after that sentence:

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

The default sentence works if every class clause is skipped.

### Later win facts

Each is LATER TALK, after that region is cleared, and after that town’s shipped after-beat if the player has entered the town. Speaker is not the arrive voice who just gave the after-beat.

**Willowmere** — Farmer Bram (`t0n0`) — `later:win:0`

> I hitched the horse facing north this morning.  
> I didn’t check the road first. Felt strange. Felt like a morning.

**Sunscar** — Trader Qasim (`t1n0`) — `later:win:1`

> A driver paid the old water price and didn’t haggle.  
> I counted the coins twice. They were ordinary coins.

**Rimehold** — Scholar Arvid (`t2n4`) — `later:win:2`

> The yetis left a path on the south rocks, wide enough for a person.  
> I don’t know if that’s a welcome. I wrote it down anyway.

**Neon Harbor** — Old Moss (`t3n3`) — `later:win:3`

> I left my step for an hour.  
> When I came back, the street was still there. I sat down again, just to see.

**Gloamhaven** — Old Hester (`t4n4`) — `later:win:4`

> I baked bread on a week that wasn’t a wake.  
> The loaf rose. I had forgotten bread could do that without a reason.

**Starfall** — Pilgrim Dov (`t5n1`) — `later:win:5`

> I walked down three pilgrim steps.  
> The morning stayed the same morning. I stood there until I believed it.

---

## 3. Portal notice, Willowmere

- id: `later:portal`
- mark: LATER TALK
- speaker: Old Wren (`t0n1`)
- when: portal unlocked, and the player has returned from any universe visit

> You went through the door in town, fought with that world’s cards, and came home.

If the player never uses the portal, this never plays. No second notice. No lecture.

---

## 4. Recruit lines, owned only, plus fallback

Each is LATER TALK, once. If the recruit is not on the roster, play the fallback with the named outdoor person. Neither requires the recruit in the active three. None recites the `RECRUITS` blurb. None copies a shipped reaction.

### Tessa

- owned `tessa`: Scout Tessa, Willowmere, after she has joined  
  > The north mud used to take my boot. This morning it let go.  
  > I wiped it on the fence and kept walking.

- fallback, Old Wren (`t0n1`):  
  > A scout left a strap on the well peg and didn’t come back for it.  
  > I think she meant that as a hello.

### Kaede

- owned `kaede`: Kaede Hoshiro, Willowmere, after she has joined  
  > The den smelled like a closed room. I stayed until it didn’t.  
  > If the road still wants a walk, I’ll take it.

- fallback, Guard Holt (`t0n3`):  
  > A woman with a sword asked if the road still bit.  
  > I said you’d know.

### Brakk

- owned `brakk`: Brakk Ironhide, Sunscar, after he has joined  
  > I carried a water skin up the dune and set it in the shade for whoever came last.  
  > Wells are filling. I’ll sit when the last bucket comes up full.

- fallback, Guard Rhea (`t1n2`):  
  > A big fellow left a full skin in the shade and stood watch over it.  
  > Didn’t sit.

### Lumi

- owned `lumi`: Lumi Sorel, Rimehold, after she has joined  
  > I counted spoons, not patients. Everyone who sat down got one.  
  > Broth’s still on. I checked twice.

- fallback, Old Brynja (`t2n1`):  
  > A medic washed the spoons and left them in a stack.  
  > Broth’s still on.

### Riko

- owned `riko`: Riko Tempest, Neon Harbor, after she has joined  
  > I stood under the flyover and let the ordinary light hit my face.  
  > Nobody told me to move.

- fallback, Vendor Kiko (`t3n1`):  
  > A girl stayed after buying a cable, just to watch a streetlamp behave.

### Garrow

- owned `garrow`: Garrow Quill, Neon Harbor, after he has joined  
  > I asked the dock who fed the cats when the freight went missing.  
  > Raz pointed at a coffee cup. I counted that as an answer.

- fallback, Dockhand Raz (`t3n0`):  
  > A hunter counted the cats on the quay and asked if they were on the board.

### Vex

- owned `vex`: Vex, Gloamhaven, after Vex has joined  
  > I took the high path. The low stones were honest about being wet.  
  > That’s all.

- fallback, Ashling (`t4n3`):  
  > Someone walked past me without a name and left a sweet on the bell rope.

### Onimaru

- owned `onimaru`: Onimaru, Gloamhaven, after he has joined  
  > The hill is quieter. I keep listening for a job that isn’t a fight.  
  > There is. Nan put cake in my hands. I’m still deciding if that’s a trap.

- fallback, Guard Morne (`t4n2`):  
  > A horned fellow asked Ode if graves minded loud feet.  
  > She said they minded unfinished ones. He walked softer after.

### Seren

- owned `seren`: Seren Vale, Starfall, after Seren has joined  
  > I put my fists in my sleeves and watched the gate. The watch was longer than a fight.  
  > Fists can wait. Days coming one at a time is the harder practice.

- fallback, Pilgrim Dov (`t5n1`):  
  > A monk sat on the pilgrim step and did not mend it.  
  > He just sat until the morning finished.

---

## 5. New optional quests, one per region

These do not replace the five story fights. They do not replace existing town quests. A player can skip them.

Shape: giver id `talkStep` can open, open offer, cleared offer, progress, turn-in, steps. `WQ.available` only checks other quests, so both offers are written here. A later implementer picks the offer from whether that region’s boss is beaten.

World steps use walking distance from the town gate. Willowmere coordinates of old quests stay untouched. New Willowmere sites sit after existing ones: distance 40 or farther.

No fight in these six. The clues cost the speaker something. A quiz stays only where the right answer costs the speaker. No hint names the clue. A wrong answer can be tried again.

Talk targets are `t0n2` style ids.

---

### Willowmere — The Other Price

**Giver.** Maren (`t0n4`). Giver key: `maren`.  
**Talk.** Pip (`t0n2`).  
**Requires.** none  
**Turn.** Maren wants her corner back. She has to decide who the shut week’s corner belongs to.

**Dialogue**

- Open offer: Road’s quiet of carts. Someone set a second price on the well side of my corner. I want my corner whole. Walk and see if they mean to stay.
- Cleared offer: Carts came back. A second price is still chalked on the well side of my corner. I want to know if that space is still theirs.
- Progress: The crate, then the stool. Ask Pip who sat there. Then come tell me whose corner it is.
- Turn-in: Then the shut week made a second stall, and I don’t get to pretend it didn’t. I’ll keep my shelf. I’ll leave the stool. Take this gold.

**Steps**

1. clue, distance 40: Well-side crate. A stamp from a west cart, not Maren’s tally. Dates packed in straw, still dry.
2. clue, distance 41: Worn stool. One side polished. It faces the well, not the road. A slate leans on it with two columns of prices.
3. talk `t0n2` Pip, after 0 and 1.  
   Ask: Whose corner is this?  
   - Maren’s. She was here first. — She was. The stool wasn’t sitting in her old place, though.  
   - **Right:** The person who sat the shut week. — They sold dates while the carts weren’t coming. People drank. That’s a stall, even if it isn’t hers.  
   - Nobody’s. Take it down. — Somebody sat here long enough to wear the wood.  
   No hint that names the slate or the stamp.

**Reward idea.** 70 gold.

---

### Sunscar — The Moved Stone

**Giver.** Old Sefu (`t1n3`). Giver key: `sefu`.  
**Talk.** Trader Qasim (`t1n0`).  
**Requires.** none  
**Turn.** Sefu wants his camp stone where he left it. He has to change the rule he lives by.

Check Sefu’s shipped voice: dunes, a stone before camp, short, dry.

**Dialogue**

- Open offer: Dunes still walk. I picked a stone before I slept. It isn’t where I left it. Find what moved it.
- Cleared offer: Dunes aren’t walking toward the temple. My stone still isn’t where I left it. Find whether I can keep picking stones the old way.
- Progress: The stone, then the hook in the sand. Ask Qasim if a driver camped off the well path.
- Turn-in: Then a person moved what I treat as the land’s mark. I’ll pick a new stone. I’ll also ask who slept there. That’s a new rule. I don’t like it. I’ll keep it.

**Steps**

1. clue, distance 12: Camp stone. Sefu’s chalk notch, now west of the pale rock. The old hollow still holds his print.
2. clue, distance 18: Sand hook. A water-skin peg driven where no camp of Sefu’s would sit. Ripples stop at the peg. A sandal print does not.
3. talk `t1n0` Qasim, after 0 and 1.  
   Ask: What moved the stone?  
   - The dune walked it. — Dunes don’t leave a peg.  
   - **Right:** A person camped there and shifted it. — Then Sefu’s rule met a traveler. He won’t like that. Tell him anyway.  
   - Wind. — Wind doesn’t drive a hook.  
   No hint that names the peg.

**Reward idea.** 120 gold, 1 herb.

---

### Rimehold — The First Fish

**Giver.** Fisher Tove (`t2n0`). Giver key: `tove`.  
**Talk.** Liv (`t2n3`).  
**Requires.** none  
**Turn.** Tove wants the promise kept. He has to keep it without stretching the word.

Do not mention Ebbe, a missing brother, the lamp, the drip, the scarf, or a hut.

**Dialogue**

- Open offer: I promised Brynja the first fish of the opening. Liv says I’ve given her thirty firsts. Walk the shore and see what a first fish is, if there is one.
- Cleared offer: The lake can speak again. I still promised the first fish of the opening. Find whether I can give it now, or whether I have to wait.
- Progress: The marked bowl, then the waiting jar. Ask Liv what Tove has been calling first.
- Turn-in: A first can only happen once. I’ll stop calling a shore-fish the first. I’ll keep the promise by waiting for a true opening. Liv can tell Brynja I said so.

**Steps**

1. clue, town spot, reuse a shore tile in town:2 if the implementer places it; else distance 8: Bowl marked FIRST. Small bones. Shore-fish. The bowl is clean, as if it is washed every winter.
2. clue, distance 14: Jar in the snow. One larger bone, frozen. A tag reads WAITING, in Tove’s hand.
3. talk `t2n3` Liv, after 0 and 1.  
   Ask: Has Tove kept his promise?  
   - Yes. He brings a fish every winter. — He brings a fish. That isn’t the same word he used.  
   - **Right:** He has been stretching the word. A first can only happen once. — I asked him that at supper. He looked at the lake and didn’t answer. You can tell him I still want the true one.  
   - No. Promises don’t count in winter. — He made it. Winter doesn’t unmake a word.  
   No hint that names the jar.

**Reward idea.** 160 gold.

---

### Neon Harbor — The Club Step

**Giver.** Tam (`t3n4`). Giver key: `tam`.  
**Talk.** Guard Juno (`t3n2`).  
**Requires.** none  
**Turn.** Tam wants the door to open because he waited. He has to stop waiting and knock.

Do not use Blue Hat, Desmond, the crane, or tide duty. Kiko is not a talk target.

**Dialogue**

- Open offer: I wait on the club step. The door doesn’t open for waiting. Find out if knocking gets you written down.
- Cleared offer: Nobody’s behind the cameras. I’m still waiting on the step. Find out if I can knock now.
- Progress: The step, then the chalk mark. Ask Juno if the club lane is still a problem.
- Turn-in: Then waiting wasn’t the job. I’ll knock. If they write me down, they write me down. I’m going in.

**Steps**

1. clue, town spot, lower-lane tile in town:3: Club step. Two scuffs: one standing, one sitting. A drink token on the rail, date rubbed off.
2. clue, distance 9: Alley chalk. An X, and under it TAM WAITED, counted in tally marks. The last mark is fresh.
3. talk `t3n2` Juno, after 0 and 1.  
   Ask: What should Tam do?  
   - Keep waiting. Doors open. — He’s been waiting. You saw the marks.  
   - **Right:** Stop waiting and knock. — Port rules don’t cover a club door. If he knocks, that’s his. I’ll be looking at the water.  
   - Go home. Clubs aren’t for him. — He can decide that after he knocks.  
   No hint that names the tally.

**Reward idea.** 200 gold.

---

### Gloamhaven — Who Filled the Light

**Giver.** Guard Morne (`t4n2`). Giver key: `morne`.  
**Talk.** Gravekeeper Ode (`t4n0`). Ashling may be mentioned.  
**Requires.** none  
**Turn.** Morne wants Ode to be the only one who leaves a hill-light. Ode has to decide the light can belong to the family who filled it.

New fact: a family filled a lantern with kitchen oil, after their own work, without Ode. Ode’s shipped idle line is not restaged as the reveal. Do not use three knocks, the diggers’ call, Pell, the tool shed, or the eleven names.

**Dialogue**

- Open offer: Wind like a cart. I keep the lane. One hill-light isn’t Ode’s oil. Find who filled it. I need to know if I stop them.
- Cleared offer: Wind’s stopped. I still keep the lane. One hill-light isn’t Ode’s oil. Find who filled it, and whether I still stop them.
- Progress: The lantern, then the kitchen rag wick. Ask Ode whose light it is.
- Turn-in: Then they filled it themselves, after work, because Ode’s round ends too early for them. I’ll stop treating every light as hers. Ode can leave hers. They can leave theirs.

**Steps**

1. clue, distance 11: Hill lantern. Oil smells of onion and pan, not lamp-shop oil. The glass is warm.
2. clue, distance 15: Door rag. A wick cut from a kitchen cloth, onion skin in the fold. The step is swept. A later boot print goes back down, not up.
3. talk `t4n0` Ode, after 0 and 1.  
   Ask: Whose light is on that hook?  
   - Yours. You leave the lanterns. — I leave mine. That oil isn’t mine. I can smell a kitchen from here.  
   - **Right:** The family’s. They filled it after their own work. — Then I’ve been leaving lights for people who already keep one. I’ll leave mine for the ones who still need me. I’ll let theirs burn.  
   - Morne’s. Guards keep lights. — Morne watches. He doesn’t cook.  
   No hint that names the rag.

**Reward idea.** 240 gold, 1 potion.

---

### Starfall — Down From the Gate

**Giver.** Sentinel Ara (`t5n2`). Giver key: `ara`.  
**Talk.** Child Nim (`t5n3`). Dov may be mentioned.  
**Requires.** none  
**Turn.** Ara wants to keep watching. She has to leave the gate and walk down.

Do not repeat her shipped request that a light be left. Do not use the pilgrim lunch, the two clocks, Dov’s button, or Monday charts.

**Dialogue**

- Open offer: I watch the high road. I don’t leave this gate. Find whether watching is still the job, or whether I should walk down.
- Cleared offer: People came for the view. I’m still at this gate. Find whether I should still stand here, or go down the steps.
- Progress: Her boot line, then Nim’s note. Ask Nim what a sentinel is for if they never turn around.
- Turn-in: Then I watched a road and never the town behind me. I’ll walk down three steps. I’ll still watch. I’ll watch from lower. That’s a different job. I’ll do it.

**Steps**

1. clue, town spot, gate tile in town:5: Gate line. Ara’s boots stop at the post. No print of hers on the town side.
2. clue, distance 10: Nim’s note, tucked in a crack of the first step down. It reads: THE VIEW IS BETTER IF YOU TURN AROUND.
3. talk `t5n3` Nim, after 0 and 1.  
   Ask: What should Ara do?  
   - Keep standing. That’s a sentinel. — She can stand. She still hasn’t seen the town from the step.  
   - **Right:** Leave the gate and walk down. — I wrote that. She never reads notes. You tell her. I’ll wait on the step.  
   - Watch harder. — She already watches. That’s the trouble.  
   No hint that names the boot line.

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

The five story fights per region stay the spine of combat. These quests are a townsperson asking for one answer, then living with it.
