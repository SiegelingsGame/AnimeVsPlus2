# Narrative research: anime, multiverse stories, and this game

Written 2026-12-24 by Plato (research). For Nolan (story) and later Shakespeare (grade). No game code, README, `progress.md`, or `AI_MEMORY.md` was changed. This file does not write the new story.

Companion: [`01b_PLATO_BRIEF_FOR_NOLAN.md`](01b_PLATO_BRIEF_FOR_NOLAN.md).

**How to read evidence.** **[P]** I opened the page. **[S]** I only saw a search summary. **[G]** general knowledge I did not check this session. Treat [S] and [G] as weaker. If two sources disagree, both are named.

**Creative boundary.** Research only. Do not retell these plots as our story, quote their text, voice their characters, or copy their names, places, or scenes. Places, residents, and new story in this game stay original. Card names and sprites already in the repo may be used as they are. See `docs/research/WORLD_QUESTS_STUDY.md` sections 1 and 9.

**What this study is for.** A mobile-first turn-based RPG. The player makes a fighter, walks six original regions in any order, and from level 6 can enter card universes through Willowmere's portal. The battle already has stamina, automatic Focus, Blitz, Resolve, Block, and summons. The story has to fit that battle. It cannot ask for a new mechanic.

---

## 0. One-page brief for Nolan

Read this page first. The rest is the study behind it.

**The game already has a spine.** Six regions, open in any order. Each town voice names a local problem, then after the boss names the next payment: Gorran's burnt coin points at the desert; Ignis's stores hold Frostpeak ice; Glaciera's hall has a wire to Stormspire; Null's books show every region paid in grave-silver; Morrigan paid toll to Aurelion; while Aurelion dreams, no ending holds. Oracle Lys asks the player to wake the dragon so things may end. The last beat is about lamps on the roads and getting home, not about conquering a multiverse. W5 in `docs/research/TURN_BASED_RPG_STUDY.md` is historical: the old game really was a list of fight names. The beats in `js/town_life.js` already replaced that. The thin part now is depth, not absence. Recruits barely speak in the main chain. The portal is a second country with almost no bridge back to the six towns. Resolve and Focus are battle words with no story meaning yet. A phone player can follow the chain if they walk towns in the payment order the onward lines suggest. They can also walk anywhere first and meet the chain later. Both must stay true.

**Focus, in this game, is the breath the fighter does not choose.** Stamina is 100. Basic costs 10, Special 30, Ultimate 80, Enhancer 20, Block 20. Focus happens automatically when no equipped move is usable. It recovers stamina to 90, heals fortitude (10% of max HP, at least 50), and raises ATK and DEF. It uses the turn. There is no Focus button. Speed Blitz is the chosen cousin: at or below 50 stamina, all remaining stamina, unlocks at level 4 and after the first Focus (Assassins from the start). Speed Blitz enters Focus at once, heals nothing, grants bonus ATK and DEF, and does not lose the next turn.

**Resolve is the last stand after that breath.** Once per battle, after a Focus, from level 4. Heal 25–34% of max HP plus half of 60 times class tier. Gain +10% ATK, plus up to +50% more the more HP is missing, measured before the heal. Lose 30% DEF. Gain 60 stamina, which can pass 100. Unlock the summon. Swordsman Resolve grants guaranteed crits. Monstrosity Resolve grants double strikes. Some universe traits fire on Resolve. A summon is a free action. Most classes cannot call one until Resolve. A Summoner can call before Resolve, hits 50% harder, and gets two charges per Focus.

**What the researched works teach, without copying them.**

1. A world that cannot end is a kind of cage. Dream, sleep, grief, and a bought delay are different cages. Our ending already says this: wake the dragon so things may end.
2. A false victory is when the party wins the fight they were told to win and the real harm continues. Expedition 33 builds a whole act on that. Our towns already do a small version: beating Gorran opens carts, and the burnt coin says the road was only the first payment.
3. A summon means something only if the story says what it is: a bond, a tool, a person, a stolen power, or a self. Our battle already waits for Resolve before most summons. That wait is a story beat the mechanics already perform.
4. Exhaustion then recovery is already the turn loop. The stories that match us best make the breath matter, then make the next blow cost something.
5. Multiverse rules that fit a phone: visitors who do not belong in a place, one world chosen over another, a cycle that repeats, a home that stays home. Rules that do not fit: infinite Earths the player must track, a cutscene longer than four lines, a region order the map does not enforce.

**Hard constraints.** Regions open in any order. Never write that a pass opens. Dialogue on phones: short, skippable, at most four lines, once each. Hub pages do not scroll. Battle system and FAB menus are out of bounds. Do not write new lines for famous copyrighted characters. Do not retell a series plot as our story. Saves are v23. Story beats can live as `beat:<id>` keys in `ws.keys` without a save bump. A new field, a new choice that must persist, or a changed beat shape needs a save version and a `migrate()` step.

**Open questions for Nolan, not for the owner to answer before writing.** Whether the payment chain should stay the only spine, or whether each region needs one personal cost that does not depend on order. Whether Lys's request to wake the dragon is the ending the towns want, or a request the player can understand and still refuse in tone without adding a new choice system. Whether portal visits should ever change a town line, given that portal story must stay original and must not retell the card universes.

---

## 1. Game facts used in this study

Measured against `js/data.js`, `README.md`, `js/town_life.js`, and a count of `js/vs_data.js`.

| Fact | Source |
|---|---|
| Stamina 100. Basic 10, Special 30, Ultimate 80, Enhancer 20, Block 20. | `COST`, `MAX_STAMINA`; README battle table |
| Focus is automatic when no equipped move is usable. Recover to 90 ST, heal fortitude (10% max HP, min 50), gain ATK/DEF. Uses the turn. No player Focus button. | `FOCUS_RECOVERY` 90; `FOCUS_RULES` `{ fortitudeShare: 0.1, fortitudeMin: 50, tierDiv: 20, statShare: 0.05 }`; README |
| `FOCUS_THRESHOLD` is 10, described in data as the standard Basic cost used in guides and AI heuristics. Focus itself is triggered by having no usable equipped move, which in practice means stamina below the cheapest usable move. | `js/data.js` lines 11–12; README |
| Blitz: all remaining ST, only at or below 50 (`BLITZ_MAX`), unlocks at level 4 (`RESOLVE_UNLOCK`) and after the first Focus. Assassins may Blitz at any stamina from the start. Speed Blitz: enter Focus at once, no heal, bonus ATK/DEF, does not lose the next turn. Trait Focus effects do not fire on Blitz, except Naruto's trait. | README; `CLASSES.ASSASSIN`; AI_MEMORY on Blitz |
| Resolve: once per battle, after a Focus, from level 4. Heal 25–34% max HP + ½ × 60 × tier, +10% ATK plus up to +50% more the more HP is missing (before the heal), −30% DEF, +60 ST (`RESOLVE_STAMINA`, can pass 100), unlocks the summon. | `RESOLVE_RULES` `{ healMin: 0.25, healMax: 0.34, atkBase: 0.1, atkMissing: 0.5, defLoss: 0.3 }`; README |
| Swordsman Resolve: guaranteed crits. Monstrosity Resolve: double strikes. | `CLASSES` |
| Summoner: summons before Resolve, +50% summon damage, two charges per Focus. Other classes: summon unlocks on Resolve, one charge, refills on Focus. Summon is a free action. | `CLASSES.SUMMONER`; README Codex |
| Tactician: Block into Focus earns Strategy, up to 5. Milestone 1 protections; 2 disables enemy Talismans; 3 bypasses affinities; 4 crit and breaks protections; 5 disables enemy summons and makes foes weak. | `TACTICIAN_STRATEGY` |
| Healer stores damage; Focus heals that store and raises max HP. Fighter starts with Parries. Ranger starts with Barriers. Tank starts with a Shield; Block triples DEF. | `CLASSES` |
| Classes: Fighter, Mage, Ranger, Tank, Healer, Assassin, Swordsman, Monstrosity, Summoner, Tactician. Party of 3. | `CLASSES`; README |
| Recruits: Tessa (Willowmere quest), Kaede (Outskirts), Brakk (Ember), Lumi (Frost), Riko and Garrow (Storm), Vex and Onimaru (Abyss), Seren (Rift). | `RECRUITS`; region `recruit` fields; `js/willowmere_quests.js` |
| Six regions, any order. Never write that a pass opens. | README: "You can visit the six regions in any order." Guide: "Every region can be walked to from the start." |
| Regions and bosses: Verdant Outskirts / Willowmere / Bandit King Gorran; Ember Wastes / Sunscar / Ignis; Frostpeak / Rimehold / Glaciera; Stormspire / Neon Harbor / Director Null; Abyssal Hollow / Gloamhaven / Morrigan; Celestial Rift / Starfall Sanctum / Aurelion, Dragon of Eternity. | `REGIONS`; town names in `town_life.js` |
| Portal opens at level 6. Beating a universe boss unlocks its trait. Every fight in a universe uses that universe's cards. | README |
| Card universes counted in `js/vs_data.js`: 32 unique `u` values. `UNIVERSE_SELECT` has 31 keys: those 32 minus the three hidden Crown Rift universes, plus Siegelings. The owner's "32 card universes" matches the card database count, not the select-screen count. | measured 2026-12-24 |
| Saves v23. Story beats already use `beat:<id>` in `ws.keys`. | AI_MEMORY; `town_life.js` `beatKey` |
| Existing beats: at most four lines, skippable, once each. Arrival skipped if that town's boss is already beaten. | `town_life.js` comments and `nextBeat` |

**The 32 card universes:** 7ds, Attack On Titan, Black Clover, Bleach, Chainsawman, Crown Rift Awakening, Crown Rift Slayers, Death Note, Demon Slayer, Digimon, Dragon Ball Z, Fairy Tail, Fate, Full Metal Alchemist, God Of War, Jujutsu Kaisen, Katekyo Hitman Reborn, League Of Legends, My Hero Academia, Naruto, One Piece, One Punch Man, Overlord, Persona, Pokemon, Solo Leveling, Soul Eater, Souls, That Time I Got Reincarnated as a Slime, The Eminence in Shadow, Unbound, YuYu Hakusho.

Crown Rift Madness is in `HIDDEN_UNIVERSES` but did not appear in the card `u` set I counted. Mark that as unverified against the generated file beyond the unique-key count of 32.

---

## 2. Works covered

Fifteen works. The five named by the owner come first. The other ten were chosen because they teach multiverse structure, party bonds, summons, resolve after exhaustion, or a story a phone player can follow.

| # | Work | Why it is here | Card universe in this game |
|---|---|---|---|
| 1 | Final Fantasy XVI | Summons as weapons of state; a god who needs a vessel; magic that costs the body | None |
| 2 | Marvel Secret Wars (2015 comics; 1984 noted; 2027 film only where confirmed) | Incursions; one patchwork world; memory rewritten | None as a Marvel universe. Spider-Verse is not a card universe either. |
| 3 | Justice League: Crisis on Infinite Earths (2024 animation) and the 1985 comic | Worlds erased; a merge into one Earth; sacrifice to finish the merge | None |
| 4 | Dragon's Dogma | Arisen, pawn, dragon, Seneschal, cycle | None. Souls is a card universe, and is a different cycle. |
| 5 | Clair Obscur: Expedition 33 | Turn-based party; false victory; a painted world that should or should not end | None |
| 6 | Kingdom Hearts | Home world plus visited worlds; summons; party of three; hearts | None |
| 7 | Persona 3 and Persona 5 | Summons as the self; bonds that strengthen battle; false peace | Persona |
| 8 | Spider-Man: Into the Spider-Verse | Visitors who do not belong; a machine that tears worlds; a new hero who is not the legend | None |
| 9 | Puella Magi Madoka Magica | Wish as moral cost; exhaustion of the soul; a cycle of loops | None |
| 10 | Fullmetal Alchemist | Cost of power; brothers; a nation built as a weapon | Full Metal Alchemist |
| 11 | Attack on Titan | Walls; a hidden larger world; a cycle of violence | Attack On Titan |
| 12 | Xenoblade Chronicles | Two titans as land; a god who feeds on a cycle; a world without gods | None |
| 13 | Chrono Trigger | Time gates; modular party arcs; a sleeping threat under the world | None |
| 14 | Naruto / Shippuden | Found family; village as family; war-scale alliance; tailed beasts as sealed power | Naruto |
| 15 | Frieren: Beyond Journey's End | The story after the quest; short human time; return to places already saved | None |

Not chosen, and why, briefly: Cowboy Bebop and Vinland Saga teach tone and aftermath more than multiverse or summons. Hunter x Hunter and One Piece teach long party journeys that a four-line phone beat cannot hold. Evangelion, Chainsaw Man, Jujutsu Kaisen, Demon Slayer, and Solo Leveling are strong, and several are card universes, but the ten above already cover summons, cycles, and war without retelling those series. NieR, Xenogears, Steins;Gate, Gurren Lagann, and Code Geass remain useful later if Nolan needs one more cycle, one more timeline, or one more last stand. Fate is the clearest "summon is a person" lesson after Persona and Kingdom Hearts; it is left out only to keep the set at fifteen. If Nolan needs that lesson, Fate is the first swap.

---

## 3. One section per work

Each section separates what the work does from what this game might learn. Recommendations are marked **Lesson** and **Refuse**.

### 3.1 Final Fantasy XVI

**Sources.** [P] [Wikipedia: Final Fantasy XVI](https://en.wikipedia.org/wiki/Final_Fantasy_XVI), plot and setting. [P] [Square Enix story page](https://na.finalfantasyxvi.com/story), setting and Eikons. [S] Game8 and DualShockers for act lists. [P] Found in Translation character profiles, via search page text, for Ultima's aim; treat profile wording as secondary to Wikipedia.

**Structure, in my words.** Valisthea runs on Mothercrystals. Magic users called Bearers are enslaved and slowly turn to stone from overuse. Nations fight over fading aether as the Blight spreads. Eikons are vast beings hosted by Dominants. Clive, passed over as heir, is bound to protect his brother Joshua, the Phoenix's Dominant. After a massacre, Clive believes he killed Joshua and is enslaved. Years later he deserts, meets Cid, and learns he himself is the second fire Eikon, Ifrit. The party destroys Mothercrystals. A being called Ultima is revealed to have shaped events so Clive would absorb Eikon power and become a vessel. Joshua, alive, dies giving Clive the Phoenix. Clive kills Ultima and destroys the last crystal, removing magic. A later scene shows a world where magic is myth. **[P]** Wikipedia plot.

**Human beats.** Call: the brother's fall and the revenge oath. Mentor: Cid, who dies and whose name Clive later carries. Betrayal: the mother sells the duchy and the son. Found family: Jill, Torgal, the hideaway. False identity: Clive hunts the killer and is the killer. Sacrifice: Cid, then Joshua, then Dion. The world that must end: a civilization that lives by draining the land. Return: the post-credits quiet, not a parade. **[P]**

**Focus and Resolve.** Bearers spend themselves until the body petrifies. That is exhaustion with a moral cost, not a recovery. Clive's Eikon fights are last stands after ordinary fighting has failed. The game does not have our Focus rule. The dramatic match is: power that comes back only after the fighter has spent the self, and a final stand that drops the guard. Our Focus is kinder: it heals and raises stats. Our Resolve heals and hits harder and cuts DEF by 30%. FFXVI's last stand does not advertise a guard drop; our Resolve does. Do not import petrification as a story mechanic. We do not have it.

**Classes, abilities, summons.** Dominants resemble Summoner and Monstrosity more than Mage: the power is a being that can overwhelm the host. Bearers resemble Mage, with a body cost we do not model. Eikons are summons and also bosses. The moral choice is whether to use a power that ruins the user and the land. In our game, a summon after Resolve is closer to "the ally arrives when the fighter has already broken" than to "the fighter becomes the monster."

**Multiverse.** None in the main game. **[P]** The structure is one world with rival nations.

**Bad fit.** Eikon battles are long spectacle. Phone dialogue cannot carry them. Dominants are named characters we do not own. A plot that requires destroying six crystals in a set order would fight our open regions.

**Lesson.** A power the state treats as a weapon can still be a bond if the host chooses who it serves. Our summons already arrive late for most classes. Let that lateness mean something.

**Refuse.** Do not make the player's fighter a vessel a god has been breeding. That plot needs hours of revelation and a named cast.

### 3.2 Marvel Secret Wars

**Sources.** [P] [Marvel's official Secret Wars guide](https://www.marvel.com/articles/comics/secret-wars-official-marvel-guide), 1984 and 2015. [P] [Wikipedia: Secret Wars (2015)](https://en.wikipedia.org/wiki/Secret_Wars_%282015_comic_book%29). [P] [Marvel: Battleworld explained](https://www.marvel.com/articles/movies/avengers-doomsday-battleworld-comic-book-history-explained), which is a comic explainer with a Doomsday spoiler warning. [P] [Marvel: Everything to Know About Avengers: Secret Wars](https://www.marvel.com/articles/movies/avengers-secret-wars-everything-to-know), opened 2026-12-24. [P] [Marvel movie page](https://www.marvel.com/movies/avengers-secret-wars/). [S] EW, Deadline, Variety, USA Today on Doomsday's ending and Feige's comments. I did not open those articles.

**1984, briefly.** Heroes and villains are taken to a patchwork planet, Battleworld, made by the Beyonder, and told to fight. Doom later takes the Beyonder's power and is stopped. **[P]** Marvel guide. This is a tournament, not an incursion story. Useful only as the ancestor of the name.

**2015 structure, in my words.** Parallel Earths collide. When two Earths touch, both are destroyed. That collision is called an incursion. The Beyonders are behind the collapse. Doom, with Doctor Strange and the Molecule Man, kills the Beyonders and uses their power to stitch remnants of dead realities into one planet, Battleworld, and rules it as a god. Many residents do not remember a life before it. Life rafts save some heroes and some villains, who wake later with their memories. Miles Morales is among those who remember. The core series ends with Doom's rule broken, the Molecule Man's power moving to Reed Richards, and the Multiverse being rebuilt. Miles remains on the restored main Earth. **[P]** Wikipedia and Marvel guide.

**Source disagreement.** Marvel's 2023 guide says the incursions were a byproduct of a scheme by Doom and the Molecule Man, meant to save the Multiverse rather than destroy it. The same guide, and the Wikipedia issue summaries, also say the Beyonders placed a Molecule Man in each universe and could end a reality by detonating that being. **[P]** Both pages. Do not flatten this into one cause. For our game the usable rule is the collision itself: two worlds cannot occupy the same place, and saving remnants is not the same as saving everyone.

**2027 film.** What Marvel's own pages confirmed when I opened them: the film is titled *Avengers: Secret Wars*, releases December 17, 2027, is directed by Joe and Anthony Russo, lists Robert Downey Jr. in the cast, and takes inspiration from *Secret Wars* (2015). Joe Russo is quoted saying the appeal is world-ending stakes that can set heroes against heroes and villains against villains. **[P]** No official plot synopsis was on those two Marvel pages. Marvel's Battleworld article explains the comic and says *Doomsday* set universes on a collision course; it does not, in the portion I read, publish a Secret Wars scene list. **[P]** Search summaries claim *Avengers: Doomsday* is in theaters as of this week and ends by showing Battleworld and Doom as God Emperor, and that Kevin Feige called Secret Wars the end of the multiverse saga. **[S]** I did not open those articles. Do not treat film plot as fact beyond the Marvel pages above. The comics are the reliable research object.

**Human beats.** Call: the sky itself is the threat. The choice that costs a world: some leaders destroy another Earth to spare their own. **[P]** Marvel Battleworld explainer, comic history. Sacrifice and failure: Reed watches family fall from the life raft. **[P]** Marvel guide summaries. False god: Doom saves remnants and demands worship. Found survivors: people who remember stand against people who were rewritten. Return: a rebuilt Multiverse, not the same as before. Miles's survival is a personal return inside a cosmic reset. **[P]**

**Focus and Resolve.** The last days of the Multiverse are exhaustion at civilizational scale. Heroes spend everything and still lose the final collision. The recovery is not a heal. It is a remnant world, then a harder fight to take the world back. Our Focus is the small version: the fighter is spent, the turn is lost, breath returns, stats rise. Our Resolve is the remnant stand: once, after that breath, heal, hit harder, drop the guard, call the summon.

**Classes, abilities, summons.** Cosmic power is a stolen throne, not a bond. Molecule Man is the battery Doom uses. **[P]** That is the wrong model for our summons. Our summon should stay a companion or a card creature the fighter calls, not a god the fighter becomes.

**Multiverse rules.** Incursion: two worlds collide and both die. Battleworld: fragments kept, memories edited, borders policed. Visitors who remember are dangerous to the new order. One world is chosen, then undone. **[P]**

**Bad fit.** Dozens of domains. A god-emperor. Famous Marvel characters. A film whose plot is not fully public. A story that requires the player to destroy one region to save another. Our regions are all open and all meant to be saved.

**Lesson.** A multiverse story stays followable if each crossing has one rule the player can say in a sentence. "Two worlds cannot share one place." "A visitor who remembers is not the same as a visitor who was rewritten."

**Refuse.** Do not stitch the six regions into a Battleworld, and do not make the portal a collision that kills a universe. Our portal visits card worlds; it does not erase them.

### 3.3 Justice League: Crisis on Infinite Earths

**Sources.** [P] [Wikipedia: the 2024 animated trilogy](https://en.wikipedia.org/wiki/Justice_League:_Crisis_on_Infinite_Earths). [P] [Wikipedia: the 1985 comic](https://en.wikipedia.org/wiki/Crisis_on_Infinite_Earths). [P] DC's Part Three page, via search, is marketing copy; the plot summary used here is Wikipedia.

**Animated structure, in my words.** The Monitor Mar Novu gathers heroes from several Earths because an antimatter wave is destroying universes. A plan to phase Earths through the wave fails in stages. Barry Allen spends a lifetime finishing a tower and dies activating it. The wave returns. Shadow demons and Psycho-Pirate break the defense. Many Earths are erased. Supergirl, manipulated, kills the Monitor. His death lets survivors shelter the remaining Earths in a space between universes, the Bleed. The Anti-Monitor finds them. Supergirl dies channeling the suns of the surviving Earths. A later revelation says the Multiverse has been splitting, and the Anti-Monitor is reality's way of cutting worlds back. The solution chosen is to fuse the survivors into one Monoverse, powered by Wonder Woman's sacrifice and Brainiac's Miracle Machine. Most who enter forget their old lives. **[P]** Wikipedia trilogy plot.

**1985 comic structure, briefly.** Twelve issues. The Anti-Monitor destroys Earths with an antimatter wave. The Monitor is killed. Supergirl dies fighting him. Barry Allen dies stopping a later attack. Heroes and villains are forced to cooperate. The remaining Earths merge into one. Only a few remember the old Multiverse. **[P]** Wikipedia comic. The animation and the comic share the merge and the famous deaths, and they differ on who kills the Monitor, on the Bleed, and on why the Multiverse existed. **[P]** Do not mix the two into one plot.

**Human beats.** Call: death is already coming, not approaching. Mentor who fails: the Monitor. Betrayal: Psycho-Pirate, and in the animation Supergirl's murder of Novu under emotional control. Sacrifice: Barry, then Supergirl, then Wonder Woman. False victory: the first tower success only delays the next wave. The world that must end: infinite Earths that reality cannot hold, in the animation's late explanation. Return: a single Earth, and a cost in memory.

**Focus and Resolve.** Barry's tower is a last stand after ordinary strength is gone. He spends a lifetime in slowed time to finish one task. That is Blitz and Resolve as drama: spend everything, accept the cost, do not expect to keep the next turn of a normal life. Our Speed Blitz spends all remaining stamina, skips the heal, and does not lose the next turn. Barry's sacrifice is harsher than our Blitz. Use the shape, not the death.

**Classes, abilities, summons.** This is a roster story. Power is identity: each Earth's heroes are variants. Our card universes already do a gentle version of variants. The story must not turn those cards into a Crisis cast.

**Multiverse rules.** Infinite Earths. A wave erases them. A shelter between worlds. A merge into one. Memory loss as the price of the merge. **[P]**

**Bad fit.** Hundreds of characters. Deaths that need spectacle. A continuity reboot. Our game cannot reboot the card universes; they are the database.

**Lesson.** When many worlds are in danger, give the player one human stake per world, not a census. Our towns already do this: a tally, a bowl, a lamp, a grave.

**Refuse.** Do not merge the six regions, or the card universes, into one world. The portal's promise is that the worlds stay distinct.

### 3.4 Dragon's Dogma

**Sources.** [P] [Wikipedia: Dragon's Dogma](https://en.wikipedia.org/wiki/Dragon%27s_Dogma), plot. [P] Dragon's Dogma Wiki lore and ending pages, via search page text. Wiki lore is fan summary; Wikipedia is the plot source I trust more. Where they differ, I say so.

**Structure, in my words.** A dragon attacks a village and takes the protagonist's heart. The protagonist lives, and is marked as the Arisen, served by Pawns. The quest crosses Gransys, a duke who claims an old victory over a dragon, a cult that wants the dragon to win, and a former Arisen. At the dragon, the Arisen may fight or accept a bargain: a beloved's life in exchange for rule. If the dragon dies, those tied to it lose unnatural life, and the capital is swallowed. The Arisen meets the Seneschal, the being who sustains the world, revealed as the knight from the opening. The Arisen may walk away to a quiet life, fight and lose and become the next dragon, or win and take the Seneschal's place. The cycle breaks when the new Seneschal ends their own life. The pawn wakes in the Arisen's body. **[P]** Wikipedia.

**Uncertain.** Fan wiki pages add that pawns lack will, return to a rift if defeated, and can gain a spirit and become human. **[S]** as wiki, not re-read line by line against the game. Wikipedia confirms pawns serve the Arisen and that the ending returns the pawn in the Arisen's body. Do not treat wiki metaphysics as more certain than the Wikipedia plot.

**Human beats.** Call: the heart taken, the body still walking. Mentor: the Dragonforged, a former Arisen. False king: the duke who bought rule with a bargain. The choice that costs a person: the beloved. The world that must end: the cycle of dragon and Seneschal. Sacrifice: the Seneschal's last act, and the Arisen's. Return: the village shore, a changed body, a beloved.

**Focus and Resolve.** The Arisen is already broken open at the start. The quest is a long recovery of a stolen center. Pawns are the companions who stay when the self is incomplete. Our summons are not pawns, and our recruits are not soulless. The match is structural: a party that exists because the fighter cannot finish the road alone, and a last choice after the obvious monster is dead.

**Classes, abilities, summons.** Pawns are closer to recruits than to summons. They fight, speak, and stay. Our summons are battle creatures unlocked, for most classes, only after Resolve. Do not rewrite recruits as pawns. Do not write new pawn dialogue. The research point is the bond: a companion who is not the hero, and who may outlast the hero's old self.

**Multiverse.** Pawns can come from other worlds in the game's systems. **[P]** Wikipedia gameplay: pawns borrowed from other players. The story cycle is one world's godhood, not a comic multiverse. Fan wiki asks whether the Seneschal rules one world or many and calls that unanswered. **[S]** Leave it unanswered.

**Bad fit.** The ending suicide is a cutscene and a metaphysics lecture. The beloved bargain needs a relationship system we do not have. The dragon and Seneschal are specific characters; we must not voice them or rename Aurelion into Grigori.

**Lesson.** The obvious boss can be a test, and the real ending can be the decision to let a cycle stop. Our Aurelion beat already says the dragon's dream keeps endings from holding. The lesson is to make waking him a cost the towns understand, not a second secret god copied from this game.

**Refuse.** Do not add a Seneschal, a heart theft, or a pawn who becomes the player. Those are this game's plot, and our player already made a fighter.

### 3.5 Clair Obscur: Expedition 33

**Sources.** [P] [Wikipedia: Clair Obscur: Expedition 33](https://en.wikipedia.org/wiki/Clair_Obscur:_Expedition_33), synopsis and both endings. [P] GamesRadar, Destructoid, and Kotaku ending explainers, via search page text. Wikipedia is the source I opened in full for the plot beats below.

**Structure, in my words.** Lumière loses everyone at or above a falling age each year. The number is painted on a distant Monolith. Expedition 33 walks out to kill the Paintress. Most of the expedition dies on landing. Gustave finds Lune, Sciel, and Maelle. Gustave dies protecting Maelle. Verso joins and claims the Paintress's death will end his unwanted immortality. The party defeats the Paintress and returns as heroes. Then the city dies anyway. The flashback says the world is a canvas. The Paintress was holding a worse erasure back. Maelle is Alicia, who entered the canvas and lost her memory. The final choice is to preserve the canvas or destroy it. Preserving it restores the lost and keeps Maelle inside, at a cost to her health. Destroying it ends the canvas and lets the family outside grieve. **[P]**

**Human beats.** Call: one year left, and a lover already marked. Mentor and found family: Gustave, then the remaining expeditioners. Sacrifice: Gustave, at the end of the first movement. False victory: the Paintress falls and the city is still erased. The world that must end, or must be kept: the canvas is both a refuge and a grave. The choice that costs a person: either ending spends someone. Return: one ending goes home to grief; the other stays and rebuilds.

**Focus and Resolve.** Expedition 33 is turn-based, with timed defense. **[P]** Wikipedia lead. I did not verify its stamina economy. Do not invent a Focus analogue in that game. The dramatic match is the false victory and the fight after the party is already broken. Our Resolve is mechanically the fight-after-breaking: it requires a prior Focus, heals, and drops DEF. A story beat can echo that order without naming Expedition 33.

**Classes, abilities, summons.** Gustave is a swordsman-engineer. Lune is a mage. Maelle is a fencer. Sciel is a scythe fighter. Monoco copies enemy skills. **[P]** Wikipedia gameplay. Our ten classes can wear those jobs without borrowing the names. There is no summon system I verified in this game. The moral ability is the power to paint life back, which our story must not copy as a resurrection rule. We do not resurrect bosses.

**Multiverse.** A canvas is a world inside a made object. People inside can be real to themselves and still be creations. **[P]** This is the closest researched model to "a portal world is a real place with its own stakes," with one danger: Expedition 33 later says the canvas people were painted. Our card universes are licensed worlds the player visits. Our original residents must never be revealed as someone else's painting. That reveal would cheapen Holt, Brynja, and Lys.

**Bad fit.** A mid-game protagonist death. A two-ending metaphysical choice. Long grief scenes. Names we do not own.

**Lesson.** Let a win change the town, and let the next clue say the win was not the whole harm. Our after-boss beats already do the second half. Deepen the first half: the town should feel the win in ordinary things, which the reaction lines already start.

**Refuse.** Do not kill a recruit to imitate Gustave. Do not reveal the six regions as a canvas. Do not add a final binary choice the save and the four-line beat cannot carry unless Nolan designs that choice as data and accepts a save bump.

### 3.6 Kingdom Hearts

**Sources.** [P] [Wikipedia: Kingdom Hearts](https://en.wikipedia.org/wiki/Kingdom_Hearts_(video_game)). [P] Square Enix series page, via search. [S] fan retrospectives on summon rules. I use Wikipedia for plot, party, worlds, and summons.

**Structure, in my words.** Sora's home islands are destroyed. He gains the Keyblade, meets Donald and Goofy, and travels world to world sealing each world's keyhole so darkness cannot consume it. Disney worlds keep their own casts. Original worlds hold the hub, the refuge, and the end. Riku turns against Sora. Kairi's heart is inside Sora. Sora sacrifices himself to free her and becomes a Heartless; she restores him. They close the door to Kingdom Hearts. Worlds return. Sora cannot go home with Kairi yet. **[P]**

**Human beats.** Call: the home world falls. Found family: Donald and Goofy, a party of three. Betrayal: Riku. Sacrifice: Sora opens his own heart. False friend and possessed friend. Return delayed: the ending is a parting, not a homecoming. **[P]**

**Focus and Resolve.** MP returns in part through melee attacks. **[P]** That is a recovery loop, not our Focus. The last stand is Sora giving up his body so Kairi's heart can return. Our Resolve is less absolute: once per battle, after Focus, heal and unlock the summon. The story rhyme is "the ally returns when the fighter has already spent the self."

**Classes, abilities, summons.** Donald is the mage. Goofy is the guard. Sora is the fighter who can also cast. Summons are Disney allies called into battle, unlocked by gems and by clearing worlds. **[P]** A summon here is a guest from a world, not the fighter's soul. That model fits our card summons better than Persona's model does, with a hard limit: we must not write new scenes for those guests. The summon can appear as a battle creature. The story should not give it a new speech.

**Multiverse.** Worlds are separate. Most residents do not know other worlds. Travelers try not to disturb the local order. Some worlds are already destroyed and leave refugees in a hub. **[P]** This is the cleanest portal rule for our game: visit, do not colonize, come home.

**Bad fit.** Licensed casts. A keyblade mythology. A party that changes costume per world. Our battle look is already set.

**Lesson.** A hub world can be home, and visited worlds can stay themselves. Willowmere already is that hub. The six regions are home roads, not Disney worlds. The portal is the visit.

**Refuse.** Do not make the player seal a keyhole in each card universe as the main story. The universe boss already unlocks a trait. Do not add a second cosmology on top of Aurelion.

### 3.7 Persona 3 and Persona 5

**Sources.** [P] [Wikipedia: Persona 3](https://en.wikipedia.org/wiki/Persona_3). [P] [Wikipedia: Persona 5](https://en.wikipedia.org/wiki/Persona_5). [P] [Wikipedia: Persona franchise](https://en.wikipedia.org/wiki/Persona_(franchise)), via search page text, for Social Links. Card universe: **Persona**.

**Persona 3, in my words.** A transfer student joins classmates who fight Shadows during a hidden hour, inside a tower the school becomes at night. Full-moon Shadows are the public threat. Destroying them frees pieces of a being whose return would end the world. The team was used. They are offered forgetting, or a fight they are told they cannot win. If they fight, the protagonist seals the threat and later dies. A later epilogue says humanity's wish for an end keeps calling that threat back. **[P]**

**Persona 5, in my words.** A student framed for a crime gathers others who have been used by adults. They enter a shared unconscious, steal the distorted desire at the heart of a Palace, and change a cruel person's heart. A conspiracy frames them. A betrayer is revealed. The last enemy is the public wish to be ruled. The protagonist refuses a peace that costs freedom. **[P]**

**Human beats.** Persona 3: found family in a dorm; betrayal by the adult who sent them; the choice between forgetting and facing the end; sacrifice. Persona 5: call is an injustice done to the protagonist; mentor figures are compromised; found family is the thieves; false victory is a changed heart that does not change the public; return is to ordinary life with the bond kept.

**Focus and Resolve.** Persona 3's tired and sick states punish staying too long in the tower. **[P]** That is exhaustion outside battle, which our inns and Focus only partly match. Persona battles include Guard. **[P]** Persona 5. Our Block is the cousin. The dramatic Resolve in Persona 3 is the decision to fight after being offered a painless forgetting. Our Resolve button is not that choice. Do not turn Resolve into a story dialogue choice. The rhyme is: after the fighter has already had to stop and breathe, the next act is the stand.

**Classes, abilities, summons.** A Persona is a manifestation of the psyche, called in battle. The protagonist can hold many; most allies hold one. Bonds outside battle strengthen what can be summoned. **[P]** This is the strongest summon lesson for a game that already unlocks summons on Resolve. In our story, a summon can mean "the part of the fighter that answers only after the fighter has broken and stood back up." Recruits remain people. Summons remain battle allies. Do not merge those two.

**Multiverse.** The Metaverse and the Dark Hour are other layers of one world, not other Earths. **[P]** Useful as "a second place with its own rules," which our portal already is.

**Bad fit.** A school-year calendar. Social Link ranks. Evokers and masks as copied props. Persona character names in new dialogue.

**Lesson.** A bond can change what a fighter can call on, and the change can stay mechanical: our Persona trait already fires in battle. Story can notice the bond. It should not invent a new Social Link system.

**Refuse.** Do not make the six towns a calendar of hangouts. Hub pages and phone sessions cannot carry a Persona social sim. Do not retell Tartarus or the Phantom Thieves as our quest; the repo already has its own Persona campaign places.

### 3.8 Spider-Man: Into the Spider-Verse

**Sources.** [P] [Wikipedia: Into the Spider-Verse](https://en.wikipedia.org/wiki/Spider-Man:_Into_the_Spider-Verse). [P] Sony synopsis, via search. Card universe: none.

**Structure, in my words.** Miles is bitten and gains powers. Kingpin's collider is meant to reach other universes and recover his dead family. The local Spider-Man dies and leaves Miles a way to stop the machine. Other spider-heroes fall into Miles's world and are sickened by staying. Miles's uncle is revealed as an enemy and dies refusing to kill him. Miles fails, then rises after his father speaks to him. The visitors go home. The machine is destroyed. **[P]**

**Human beats.** Call: the bite and the mentor's death. Mentor who fails: Peter. Found family: the visiting spiders, who start by doubting Miles. Betrayal: the uncle. Sacrifice: Peter B. offers to stay and die so Miles can live; Miles refuses that trade and takes the fight himself. **[P]** Wikipedia: Peter restrains Miles and chooses to stay; Miles escapes and finishes the fight. Return: home, and a parent who finally sees him.

**Focus and Resolve.** Miles is spent, doubted, and tied down. The recovery is not a speech contest. It is getting up, making his own suit, and doing the job. Our Focus is the forced breath. Our Blitz is the chosen spend. Miles's rise is closer to Resolve: after the low point, he hits with his own power.

**Classes, abilities, summons.** No summons in the film's plot as summarized. The visiting heroes are a temporary party. Our party of three is the playable version. Visitors who do not belong map to portal travel: the player is the visitor in a card universe, and the card universe's fighters do not move into Willowmere as story guests we voice.

**Multiverse rules.** A machine tears the border. Visitors decay if they stay. Sending them home is the repair. One person's grief starts the tear. **[P]**

**Bad fit.** Famous spider-heroes. A coming-of-age film's length. A collider we do not have.

**Lesson.** A visitor should have a reason to leave. Our portal already returns the player to Willowmere. Story can say the visit costs something without inventing decay damage.

**Refuse.** Do not write Miles, Gwen, or Kingpin into our towns. Do not make the portal a machine that will destroy Willowmere if used twice. The portal is already a shipped feature.

### 3.9 Puella Magi Madoka Magica

**Sources.** [P] [Wikipedia: Madoka Magica](https://en.wikipedia.org/wiki/Puella_Magi_Madoka_Magica), plot. [P] film Wikipedia page and episode wiki, via search, for loop detail. Loop counts such as "about 100" appeared in a search summary and were not confirmed on the Wikipedia plot I opened. Mark the exact count unverified.

**Structure, in my words.** Girls are offered any wish in exchange for fighting witches. A mentor is killed early. Wishes go wrong. A magical girl's soul lives in a gem; despair turns her into a witch. The quiet girl trying to stop the contract is repeating the same month to save Madoka. Madoka contracts and wishes to end the witch cycle across time. She disappears from ordinary memory. Homura remains and keeps fighting. **[P]**

**Human beats.** Call: the offer of a wish. Mentor: Mami, then her death. Betrayal of trust: the contract hid the cost. Found family that breaks: Sayaka and Kyoko. Sacrifice: Kyoko, then Madoka. The world that must end: the witch cycle. Return that fails: Homura cannot bring Madoka back into ordinary life.

**Focus and Resolve.** Soul Gems darken with use and must be cleansed. That is a resource that runs down, closer to stamina than to HP. Grief is the failure state of exhaustion. Our Focus restores stamina and a little HP and spends the turn. Our Healer stores damage and converts it on Focus. Madoka's system is crueler: the cost is the soul. Do not copy Soul Gems.

**Classes, abilities, summons.** Magical girls are Mages and Rangers with a wish as the moral choice. There is no summon in the Wikipedia plot. The ability is the moral object: the wish.

**Multiverse.** Homura's loops are timelines of one month, not many Earths. Madoka's final wish acts across past, present, and future. **[P]**

**Bad fit.** Child protagonists in a story about despair and death. Our child-safety rule is not the issue here; the fit issue is tone and length. A phone RPG about walking regions should not become a tragedy about contracts. Also, we must not voice these characters.

**Lesson.** Every gift in a story should have a cost the player can understand in one line. Our Resolve already costs 30% DEF. That cost is the honest part.

**Refuse.** Do not add wish contracts, soul gems, or a looping month. Do not make recruits into magical girls.

### 3.10 Fullmetal Alchemist

**Sources.** [P] [Wikipedia: Fullmetal Alchemist](https://en.wikipedia.org/wiki/Fullmetal_Alchemist), which follows the manga. [P] CBR timeline of Brotherhood, via search page text. The 2003 anime diverges; I did not research it. Card universe: **Full Metal Alchemist**.

**Structure, in my words.** Two brothers try to bring their mother back. The attempt costs Edward a leg and Alphonse his body. Edward binds Al's soul to armor by giving an arm. They seek a way to restore themselves and learn that the stone they hoped for is made from human lives. The state, the military, and a hidden maker of artificial humans are using the country. On the promised day the country is the weapon. Allies reverse the worst of it. Al gives his soul to restore Edward's arm. Edward gives up alchemy to restore Al. **[P]**

**Human beats.** Call: the failed resurrection. Mentor: Izumi, and later Mustang as a flawed officer. Found family: Winry, the Rockbells, the people who repair them. Betrayal: the state they joined. Sacrifice: Hughes, then Al, then Greed, then Edward's alchemy. The choice that costs a person: equivalent exchange, made personal. Return: home, with bodies restored and power given up.

**Focus and Resolve.** Alchemy already states the cost: to gain, something of equal value is lost. **[P]** Our Blitz spends all remaining stamina. Our Resolve spends DEF. Those are the mechanics that already obey a cost. Story should not invent a second equivalent-exchange system.

**Classes, abilities, summons.** Edward is a Fighter or Mage who pays with the body. Al is a Tank in armor, or a Monstrosity in silhouette, without being a monster in heart. Mustang is a Mage. Hawkeye is a Ranger. No summons in the manga plot summary. The moral ability is human transmutation: power used on a person.

**Multiverse.** None. One country, with another nation, Xing, as a neighbor. **[P]**

**Bad fit.** A nationwide conspiracy that needs the regions to be one state. Our six regions are separate places with a payment chain, not one transmutation circle. Famous brothers. We must not voice them. The portal campaign already visits this universe's places with original residents.

**Lesson.** Show the cost on the body and on the town, not in a lecture. Gloamhaven's stones and Rimehold's extra bowl already do this.

**Refuse.** Do not make Aurelion's dream a philosopher's stone. Do not retell the Promised Day inside our six regions.

### 3.11 Attack on Titan

**Sources.** [P] [Wikipedia: Attack on Titan](https://en.wikipedia.org/wiki/Attack_on_Titan). [P] Slashfilm timeline, via search page text, for the late cycle. Card universe: **Attack On Titan**. Recruit Brakk's blurb tags this universe. **[P]** `RECRUITS`.

**Structure, in my words.** People live behind walls and are told they are the last humans, hunted by Titans. A breach kills Eren's mother. He joins the military with Mikasa and Armin. The story widens: some Titans are people, the walls hide Titans, and the world outside is other nations, not empty land. Eren's later choice unleashes a march of wall Titans. His friends stop him. The Titan power ends. Years later, war returns. **[P]** Wikipedia, including the late plot paragraph.

**Human beats.** Call: the wall breaks. Found family: the cadet trio. Betrayal: comrades who were never only comrades. Mentor: Levi and Erwin, with Erwin's death as a command decision. **[G]** Erwin's death is widely known; the Wikipedia paragraph I read confirms the later deaths of Hange and others, and Mikasa killing Eren. I did not re-open a page solely for Erwin. Mark Erwin's death as **[G]** if used. Sacrifice: the friends who stop Eren. The world that must end: the Titan curse. Return that fails: peace, then another war.

**Focus and Resolve.** Soldiers spend themselves on walls and expeditions. The Attack on Titan trait in our game, from `js/traits.js`, turns Resolve into a Titan-mode HP burst. **[P]** That is a mechanical rhyme already shipped. Story must not explain that trait by retelling Eren.

**Classes, abilities, summons.** Soldiers are Fighters, Rangers, and Tanks. Shifters are Monstrosity. No summons in the Wikipedia plot. The moral ability is the power to become the monster the walls were built against.

**Multiverse.** Not a multiverse. A hidden larger world. The Paths are a shared metaphysical space for one people. **[P]**

**Bad fit.** Genocide as a plot engine. A locked wall geography. Our regions are open. Child soldiers. Famous cast.

**Lesson.** A border the town believes is the edge of the world can hide a larger payment. Our chain already widens from a closed road to a dreaming dragon. Widen by clue, not by copying walls.

**Refuse.** Do not lock regions behind walls. Do not make Brakk a Titan. His blurb says he never steps back; that is enough.

### 3.12 Xenoblade Chronicles

**Sources.** [P] [Wikipedia: Xenoblade Chronicles](https://en.wikipedia.org/wiki/Xenoblade_Chronicles_(video_game)). [P] Xeno Series Wiki plot summary, via search page text, for chapter detail. Wikipedia is the plot source.

**Structure, in my words.** Two dead titans are the land. Their peoples are at war. Shulk takes up a sword that shows him coming deaths and seeks revenge for Fiora. The war's cause is older: the Bionis's god fed on the cycle of life and attacked the other titan. Shulk refuses to become that god's disciple, kills him, and refuses godhood. He asks for a world where people decide their own fates. **[P]**

**Human beats.** Call: the colony attack and Fiora's apparent death. Found family: the growing party. Betrayal: Dickson. False enemy: the Mechonis people were not the true author of the war. Sacrifice and refusal: Shulk will not sit as a god. Return: a new settlement, Fiora restored.

**Focus and Resolve.** The Party Gauge fills through successful hits and spends on a chain attack. Tension is morale. **[P]** That is not Focus. The story Resolve is Shulk continuing after visions of failure, and later refusing a throne. Our Resolve is smaller and already costed.

**Classes, abilities, summons.** Shulk is a Swordsman with a unique blade. Reyn is a Tank. Sharla is a Healer and Ranger. Melia is a Mage. The Monado is a weapon, not a summon. Zanza's offer is the moral choice: accept a god's future, or refuse it.

**Multiverse.** The late reveal says the world came from a failed experiment and a destroyed prior universe. **[P]** That is one buried multiverse fact, not a portal structure. Useful only as "the world has a maker who should not stay in charge."

**Bad fit.** Visions as a battle system. We do not have them, and battle is out of bounds. A god's biography. A party larger than three on screen; our active party is three, with a bench.

**Lesson.** The last boss can be the force that keeps a cycle fed. Aurelion's dream already fills that role. The player's job can be to let endings happen, which Lys already asks.

**Refuse.** Do not make the player a new god of the six regions. Do not add future vision.

### 3.13 Chrono Trigger

**Sources.** [P] [Wikipedia: Chrono Trigger](https://en.wikipedia.org/wiki/Chrono_Trigger). [P] Game Developer design article, via search, for linear-then-open structure. Not a card universe. The earlier RPG study already used Chrono Trigger for quest memory. **[P]** `TURN_BASED_RPG_STUDY.md`.

**Structure, in my words.** A fair accident throws friends into the past. They learn a creature, Lavos, will ruin the future. Time gates, then a time machine, let them recruit allies from other eras and repair local harms. Crono dies fighting Lavos. The party can restore him. They kill Lavos and return to the fair. Endings change with when and how the last fight happens. **[P]**

**Human beats.** Call: a friend vanishes at a festival. Found family across eras. Mentor: the sage at the end of time. Sacrifice: Crono. Optional redemption: Magus. Return: the fair, the friends going back to their own times.

**Focus and Resolve.** I did not verify Chrono Trigger's turn resources in this session. **[G]** Do not claim a Focus analogue. The dramatic match is the party continuing after the leader falls, and the optional road to bring him back. Our game does not kill the player permanently. Do not add permadeath.

**Classes, abilities, summons.** Crono is a Swordsman. Lucca is a Ranger or Mage with machines. Marle is a Healer or Ranger. Frog is a Swordsman. Robo is a Tank. Ayla is a Fighter. Magus is a Mage. Dual and triple techs are party bonds made mechanical. **[G]** for tech names; the party composition is **[P]**. We do not have combo techs. Do not add them.

**Multiverse.** Time periods are the other worlds. Actions in the past change the future. A hub outside time connects them. **[P]** Our portal is closer to Kingdom Hearts worlds than to time gates. Do not turn the six regions into eras.

**Bad fit.** Time travel puzzles. A silent protagonist tradition we do not need; our fighter is created, not silent by rule. Multiple endings. Our ending beat is one.

**Lesson.** After the middle opens, the player may revisit places and find that help given earlier still matters. Our town reactions already change after a boss. That is the Chrono lesson that fits: memory, not time travel.

**Refuse.** Do not add time gates between the six regions. Do not make region order a timeline.

### 3.14 Naruto / Shippuden

**Sources.** [P] [Wikipedia: Naruto](https://en.wikipedia.org/wiki/Naruto), Part II plot. [P] Narutopedia pages for Hashirama and Hiruzen, for the Will of Fire. Wikipedia's plot section I read does not use the phrase "Will of Fire." The philosophy is sourced to the wiki, not to that plot paragraph. Card universe: **Naruto**. The game already has a Shinobi Lands expansion. **[P]** AI_MEMORY.

**Structure, in my words.** After a training gap, an organization hunts the hosts of tailed beasts. A teammate leaves for revenge and later learns his brother was ordered to destroy their clan. Villages that distrusted each other ally for a world war. The enemy wants to trap humanity in a shared illusion of peace. The war ends with that plan broken, a final fight between the two teammates, and a later peace in which the outcast becomes the village's leader. **[P]** Wikipedia.

**Will of Fire.** Narutopedia describes it as Konoha's founding belief: the villagers are one family, and the leader protects that family even at the cost of his life. **[P]** Hashirama and Hiruzen pages. This is a party-and-town idea, not a battle rule.

**Human beats.** Call: the outcast who wants to be acknowledged. Mentor: Iruka, then Jiraiya, who dies. **[P]** Jiraiya's death is in the Wikipedia Part II plot. Found family: the team, then the village. Betrayal: Sasuke leaves; later the truth of the clan massacre. False peace: the illusion the enemy offers. War scale: former enemies share a battlefield. Return: the village accepts Naruto, and years later he leads it.

**Focus and Resolve.** Our Naruto trait, from `js/traits.js`, stores damage at 0 stamina as Hashirama Cells and heals on Resolve, and boosts attacks made above 100 stamina. **[P]** That is already a Resolve rhyme: the stand after empty stamina. Story should not retell the tailed beast to explain it.

**Classes, abilities, summons.** Ninja cover every class. Summoning contracts exist in the series. **[G]** I did not open a page that defines them this session. Do not rely on summon-contract details. The moral ability is power taken from a sealed beast, and the choice to treat that beast as a partner or a weapon. **[G]** for the partner reading; Wikipedia confirms Naruto gains control of his tailed beast with Killer Bee's help. **[P]**

**Multiverse.** None. Allied nations, and a war. **[P]**

**Bad fit.** A war of tens of thousands. Famous cast. A village politics plot. Our towns are small, and dialogue is four lines.

**Lesson.** Scale can stay small if the town treats the fighter as part of the household. Holt's tally and Brynja's bowl are already a Will of Fire without the name.

**Refuse.** Do not stage a six-region war council. Do not write Naruto or Sasuke into Willowmere. Do not lock the portal campaign's order into the main story.

### 3.15 Frieren: Beyond Journey's End

**Sources.** [P] [Wikipedia: Frieren](https://en.wikipedia.org/wiki/Frieren). [P] [Polygon review](https://www.polygon.com/anime/24108680/frieren-beyond-journeys-end-review/). Not a card universe.

**Structure, in my words.** A hero party defeats the Demon King after ten years and separates, promising to meet at a meteor shower fifty years later. The elf mage returns to find the others aged. The hero dies the next day. She regrets not knowing him better. She takes on a young mage, later a young warrior, and travels north toward a resting place of souls, revisiting roads the old party walked. Flashbacks measure what the first journey meant to the humans and what it failed to mean to her in time. **[P]** Wikipedia.

**Human beats.** The story starts after the usual ending. Call: a funeral, not a disaster. Found family, twice: the old party, then the new one. Mentor: Frieren to Fern, and Heiter's last request. Return: the same roads, seen later. The cost is time, not a villain.

**Focus and Resolve.** There is little battle spectacle in the sources I opened. Polygon says the fights are not the important part. **[P]** The match to our game is the after-boss walk back to town. Focus in story terms can be the quiet after the fight, when the town says what changed. Resolve can wait for the boss. The ending beat already asks the player to take the long way home.

**Classes, abilities, summons.** Frieren is a Mage with a long memory. Fern is a Mage apprentice. Stark is a Fighter. Heiter is a Healer. Eisen is a Tank or Fighter. No summons in the Wikipedia plot.

**Multiverse.** None. Time is the distance.

**Bad fit.** An elf's lifespan as the player fantasy. Our fighter levels; they do not outlive the towns by centuries. A gentle travelogue with little combat would fight a game whose spine is five fights per region.

**Lesson.** After a boss, the reward can be an ordinary change: carts, broth, a gate left on the latch. The reaction lines already do this. New story should protect that tone.

**Refuse.** Do not make the ending a second long journey with no fights. Do not age the town voices offstage.

---

## 4. Comparison table

| Work | Structure a phone can follow | Party bond | Summon meaning | Exhaustion / last stand | Multiverse rule | Fit risk |
|---|---|---|---|---|---|---|
| FFXVI | Three movements, many Dominants | Hideaway family | Eikon is weapon and self | Body spent; crystal war | None | Spectacle, vessel plot |
| Secret Wars 2015 | One collapse, one patchwork, one rebellion | Survivors who remember | Power as stolen throne | Last collision fails; remnant fight | Incursion; rewritten memory | Scale, famous cast, film plot unconfirmed |
| Crisis animation | Wave, shelter, merge | Cross-Earth teams | None central | Barry's tower; Kara's last light | Erasure, then one Earth | Cast size, reboot |
| Dragon's Dogma | Quest, false end, true end | Pawns | Pawn is companion, not summon | Heart taken; cycle | Pawns from other worlds | Ending metaphysics |
| Expedition 33 | Three acts, one false victory | Expeditioners | None verified | Party broken, then the real fight | Canvas world | Protagonist death, binary ending |
| Kingdom Hearts | Hub, worlds, door | Party of three | Guest from a world | MP recovery; heart sacrifice | Separate worlds; do not disturb | Licensed cast |
| Persona 3 / 5 | School span, then the hidden hour or Palace | Dorm or thieves | Persona is the self | Tiredness; fight or forget | Layered world, not many Earths | Calendar, social sim |
| Spider-Verse | One city, one machine, one new hero | Temporary visitors | None | Rise after being doubted | Visitors decay; send them home | Famous heroes |
| Madoka | Twelve episodes, one loop revealed | Girls who break | None | Gem darkens; despair | Timelines of one month | Tone, contracts |
| FMA | Brothers, state, promised day | Brothers and repair crew | None in summary | Body as the price | None | Nation-as-weapon |
| Attack on Titan | Walls, then the wider world | Cadet trio | None | Expeditions; last stand against Eren | Hidden larger world | Locked walls, genocide |
| Xenoblade | Revenge, then the true god | Growing party | Weapon, not summon | Visions of failure | Buried prior universe | Godhood, visions |
| Chrono Trigger | Eras, then open revisits | Party across time | None | Leader falls; party continues | Time gates | Time travel |
| Naruto | Teams, then a world war | Team, then village | Contracts unverified here | War exhaustion | Allied nations | War scale |
| Frieren | After the victory | Old party, new party | None | Quiet, not a last stand | None | Too little combat |

---

## 5. Focus and Resolve across the works

**Game truth, repeated so the comparison stays honest.** Focus is not a choice. It fires when no equipped move is usable, restores stamina to 90, heals at least 50 HP or 10% of max HP, raises ATK and DEF, and spends the turn. Blitz is a choice, only at 50 stamina or less, and only after level 4 and a first Focus, except Assassins. Resolve is a choice, once, only after a Focus, from level 4. It heals, raises ATK more when HP is low, cuts DEF by 30%, adds 60 stamina, and unlocks the summon.

| Work | Exhaustion | Recovery | Last stand after spent | How our rules already rhyme |
|---|---|---|---|---|
| FFXVI | Bearers petrify; aether runs out | No kind recovery | Eikon battles after the human fight | Resolve's DEF drop is the cost of the stand |
| Secret Wars | Universes spent one by one | Remnant Battleworld, then rebellion | Fight after the Multiverse is already dead | Focus is the breath after the party is spent; Resolve is the stand on the remnant |
| Crisis | Heroes cannot hold every Earth | Towers delay; shelter fails | Kara spends the suns; Diana spends immortality | Once-per-battle Resolve matches "one last act," not a repeatable rage |
| Dragon's Dogma | Heart gone; immortality that is a leash | Heart returned if the dragon dies | Fight after the dragon, against the Seneschal | The boss is not the last structure; our chain already points past each boss |
| Expedition 33 | Expedition dies on landing | Survivors regroup | False victory, then the city dies | After-boss town lines are the regroup; the next clue is the real harm |
| Kingdom Hearts | MP spent; home lost | Melee restores MP; friends restore Sora | Sora opens his heart | Summon after Resolve is the ally who arrives late |
| Persona 3 | Tired and sick from the tower | Rest, bonds | Fight after being offered forgetting | Block and Focus are the rest; Resolve is the refusal to stop |
| Spider-Verse | Miles doubted and spent | Father's faith; own suit | Rise when the visitors cannot finish it | Player fighter, not a legend, matches our created fighter |
| Madoka | Gem darkens | Grief Seed, temporary | Wish made when hope is gone | Healer Focus stores harm and converts it; do not copy gems |
| FMA | Bodies already lost | Automail, then the long search | Promised Day, spent allies | Blitz and Resolve already price the gain |
| Attack on Titan | Expeditions bleed the corps | Brief returns inside the walls | Friends spend themselves to stop Eren | Trait already turns Resolve into a burst; story should stay quiet |
| Xenoblade | Colony losses; visions of death | Party rally | Refuse the god after the false enemy falls | Lys already asks for an ending, not a throne |
| Chrono Trigger | Crono dies | Optional restoration | Party fights on | Do not kill the created fighter for drama |
| Naruto | War attrition | Alliance, then control of the beast | Final fight between teammates | Naruto trait heals on Resolve; keep that mechanical |
| Frieren | The journey is already over | Rest, talk, the road again | No last stand; the cost is time | After-boss reactions are this beat |

**What Nolan can use.** The battle already performs exhaustion, forced recovery, a once-only stand, a dropped guard, and a late summon. Story does not need to explain the numbers. It needs to make the player feel that a town, a recruit, or a boss fight has the same shape: spend, breathe, stand, pay the guard.

**What Nolan should not do.** Do not add a Focus button, a second Resolve, or a summon before Resolve for classes that do not have it. Do not write a cutscene that plays during Focus. The turn is already the scene.

---

## 6. Classes, abilities, and summons

Our ten classes, and the researched fighters who rhyme with them. These are resemblances, not identities.

| Our class | Mechanical identity | Resemblance in the research | Moral ability | Summon reading that fits |
|---|---|---|---|---|
| Fighter | Parries | Miles rising; Ayla; Stark | Stand in front | Late summon as backup, not replacement |
| Mage | Elemental damage | Lune; Lucca; Frieren; Mustang | Power that scars the land or the user | Element as craft, not a wish |
| Ranger | Barriers | Hawkeye; Spider visitors who keep distance | A shot that can miss a person | Barrier as care for the party |
| Tank | Shield; Block triples DEF | Goofy; Reyn; Al in armor | Hold while others act | Summon as a second wall |
| Healer | Stores damage; Focus converts it | Marle; Sharla; Heiter | Heal that costs the healer | Life enhancer already gives HP to an ally |
| Assassin | Sneak; early Blitz | Homura's repeats; covert ninja | A strike from hiding | Blitz as the chosen spend |
| Swordsman | Resolve crits | Crono; Frog; Gustave; Shulk | The blade after the breath | Crit Resolve as the oath kept |
| Monstrosity | Resolve double strikes | Eren's shifter; Ifrit; Titans | Becoming the feared thing | Double strike as loss of restraint |
| Summoner | Summon before Resolve; two charges | Persona users; KH summon gems; Dominants | Whether the summoned being is a partner | Bond, not a tool stolen from a god |
| Tactician | Block into Focus earns Strategy | Mission planners; Reed's raft; the thieves' ruse | Winning by not striking | Strategy as the quiet turn |

**Summons in the research, four meanings.**

1. **A guest.** Kingdom Hearts calls a friend from another world. Our card summons are closest to this. Do not write them new dialogue.
2. **The self.** Persona calls a face of the psyche. This fits a created fighter and the Resolve unlock: the self answers after the break.
3. **A companion who stays.** Dragon's Dogma pawns. This fits recruits, not summons. Tessa through Seren are people.
4. **A weapon or a stolen throne.** FFXVI Eikons; Secret Wars cosmic power. This fits bosses and Aurelion more than the player's summon. Do not let the player's summon become godhood.

**Ability as moral choice.** The works that fit a phone make the choice small and visible: take the bargain or fight; forget or face the end; keep the canvas or let it go; spend the arm or keep the brother. Our battle already has small visible costs: Block spends 20 stamina, Blitz spends everything left, Resolve drops DEF. A story choice, if Nolan adds one, should be that small. A permanent fork needs a save field.

---

## 7. Current game story audit

### 7.1 What the chain already does well

The beats in `js/town_life.js` are short, voiced, and local. Holt writes a name in a tally. Rhea makes the player drink before talking. Brynja offers a bowl. Juno looks at the water while asking the player to be a problem upstairs. Ode wants the dead to finish. Lys asks for an ending and admits the towns talked it over.

The payment chain is the plot. Gorran's burnt coin, Ignis's packed ice, Glaciera's humming wire, Null's grave-silver books, Morrigan's toll, Aurelion's dream. Each after-beat thanks the player and, only if the next region is still unbeaten, points onward. That respects open order. The `why` lines give the goal picker one sentence per region.

Town reactions change after quests and bosses. Carts return. Wells rise. The lake drips. Ordinary lights come on. Graves settle. Stars close. Residents have an `after` line. This is the Chrono Trigger and Trails lesson already built: memory.

The ending does not say the multiverse was conquered. It says six roads have lamps, a guard has a clean page, an old woman has a bowl out, and the player changed the ending by letting there be one. That is closer to Frieren and to Dragon's Dogma's broken cycle than to a Crisis merge.

W5's old failure, a region as five fight names, is no longer the whole truth. The fights still exist. The story around them is now a chain of clues.

### 7.2 Where it is thin

Recruits join on stage clears and barely enter the main beats. Tessa is a Willowmere quest recruit. The other eight join in the regions. Their blurbs name classes and, for most, a card universe. The town voices do not need those universe names. The thinness is personal: no recruit has a four-line stake in the payment chain.

The portal opens at level 6, which can fall in the middle of the Ember or Frost fights, depending on route. The main story does not say what the portal is for. A player can spend the rest of the game in card universes and still finish the six bosses. That freedom is correct. The missing piece is a bridge that does not retell those universes: the home towns can notice that the fighter sometimes leaves through Willowmere, without explaining Naruto or Persona.

Focus, Blitz, Resolve, and summons have no story language. House residents already teach the rules in one line: Pell says Resolve once you have focused; Tessa's neighbor says an Ultimate costs 80. That is teaching, not drama. Drama would be a town noticing that the fighter came back spent, without a tutorial paragraph.

Region order can scramble the clue chain. A player who beats Aurelion first hears Lys ask them to wake the dragon before Holt has mentioned Gorran's coin. The onward line is withheld if the next region is already beaten, which is good. The arrival lines do not depend on earlier regions. A player can meet Lys with no chain in hand. The story still works if each town's local problem is enough. The chain is a reward for walking the suggested road, not a lock. That is the right design. It is thin only if a later draft assumes every player heard Holt first.

Morrigan "won't let anybody finish," and Lys says no ending holds while the dragon dreams. Those two lines are the theme. They are not yet shown in the recruits, the summons, or the portal.

### 7.3 Beats that can deepen the chain without throwing away the shipped cast

These are research recommendations, not a story draft. No new dialogue is written here.

- Keep Holt, Rhea, Brynja, Juno, Ode, and Lys as the six voices. Add at most one short beat per town, as `beat:<id>`, only if it stays within four lines and does not claim a pass opened.
- Let one recruit per region react once, in a town or on the road, without giving them a quest novel. Kaede, Brakk, Lumi, Riko, Garrow, Vex, Onimaru, and Seren already join on named stages. Tessa already joins in Willowmere.
- Let the portal be noticed as a door in Willowmere, not as a Crisis. The player visits. The card worlds keep their own cards. Original residents stay original.
- Tie Resolve's story feeling to something the towns already value: getting home, finishing a grave, leaving the gate on the latch. The mechanic already drops DEF. The story cost can be "you stood, and you are less guarded," without a new rule.
- Do not replace the payment chain. Deepen it with one human cost per region that does not depend on order: a cart, a well, a bowl, a name, a ribbon, a clock.

### 7.4 Save shape

Already safe without a version bump: new `beat:<id>` keys in `ws.keys`, the same pattern the current beats use. A beat that must play once and be skippable can use that.

Needs a new save version and `migrate()`: a new saved choice, a new field on the fighter or world, a change to how beats are stored, or anything that is not already a key in `ws.keys`. Saves are v23. Do not bump the version for keys alone.

---

## 8. Lessons for the narrative

Numbered rules. Research first, then the rule.

1. **Keep the six voices and the payment chain.** They are shipped, short, and already point past each boss. A new narrative that replaces Holt or Lys breaks the game the owner already shipped.
2. **Never lock region order, and never say a pass opens.** Onward lines may suggest a road. They must stay optional.
3. **Four lines, once, skippable.** Phone dialogue cannot carry a Crisis, a canvas lecture, or a Seneschal chamber.
4. **One rule per crossing.** If the portal enters the story, the rule should fit one sentence: you visit, you use that world's cards, you come home. Do not add incursions that kill a universe.
5. **Focus is the breath the fighter does not choose.** Story may notice exhaustion. It must not add a Focus button.
6. **Resolve is the once-only stand after that breath.** It heals, hits harder, drops the guard, and lets the summon answer. Story may rhyme with that order. It must not change the numbers.
7. **A summon is not a recruit.** Recruits are people with blurbs. Summons are battle allies, late for most classes. Do not voice famous summons.
8. **A false victory is a clue, not a twist that erases the win.** Towns should still get their carts, wells, and quiet graves. The next line can say who paid.
9. **The ending is permission for things to end, and a road home.** Lys already says this. Do not replace it with conquest of the multiverse. W5's old victory line is the failure to avoid.
10. **Card universes stay card universes.** Every fight there uses that universe's cards. New people and places stay ours. No new lines for famous characters. No series plot retold as our quest.
11. **Battle and FAB menus stay untouched.** Story fits the battle that exists.
12. **Use `beat:<id>` for once-only lines.** Bump the save only for a new shape of state.
13. **Open order means every local problem must stand alone.** The chain is extra meaning, not the only meaning.
14. **Refuse the famous death.** Do not kill Gustave's rhyme by killing a recruit. Do not spend a party member to power a machine.
15. **Refuse the throne.** Dragon's Dogma, Xenoblade, and Secret Wars all tempt a last scene where the hero becomes the god. Lys asks the player to wake a dragon, not to replace it.

---

## 9. Facts I could not verify

- Exact loop count in Madoka Magica. Wikipedia says Homura repeated the month countless times. A search summary said about 100. Unverified.
- Dragon's Dogma pawn metaphysics beyond Wikipedia's plot: will, rift, bestowal of spirit. Fan wiki only, not re-checked against the game.
- Whether the Seneschal rules one world or many. Fan wiki calls this unanswered.
- *Avengers: Secret Wars* (2027) plot, beyond Marvel pages that confirm title, date, directors, Downey, and inspiration from the 2015 comic. Doomsday ending details are **[S]** only.
- Naruto summoning-contract rules. Not opened this session.
- Chrono Trigger's battle resource rules. Not opened this session.
- Erwin Smith's death in Attack on Titan. Not in the Wikipedia paragraphs I relied on. Mark **[G]** if used.
- Crown Rift Madness as a card universe. It is hidden in data; it was not in the 32 unique card `u` values I counted.
- Whether "32 card universes" in the brief means the card database (32) or the select screen (31). I counted both and reported both.
- Expedition 33's combat resources. I confirmed turn-based combat with timed inputs, not a stamina model.
- FFXVI DLC plots beyond Wikipedia's short summary. Not needed for this study.
- Persona 5's final battle details after the Yaldabaoth refusal. Wikipedia plot continues; I stopped at the refusal because the lesson was already clear. Later beats are unverified here.

---

## 10. Sources opened or searched

Opened **[P]**:

- https://en.wikipedia.org/wiki/Final_Fantasy_XVI
- https://na.finalfantasyxvi.com/story
- https://en.wikipedia.org/wiki/Secret_Wars_%282015_comic_book%29
- https://www.marvel.com/articles/comics/secret-wars-official-marvel-guide
- https://www.marvel.com/articles/movies/avengers-doomsday-battleworld-comic-book-history-explained
- https://www.marvel.com/articles/movies/avengers-secret-wars-everything-to-know
- https://www.marvel.com/movies/avengers-secret-wars/
- https://en.wikipedia.org/wiki/Justice_League:_Crisis_on_Infinite_Earths
- https://en.wikipedia.org/wiki/Crisis_on_Infinite_Earths
- https://en.wikipedia.org/wiki/Dragon%27s_Dogma
- https://en.wikipedia.org/wiki/Clair_Obscur:_Expedition_33
- https://en.wikipedia.org/wiki/Kingdom_Hearts_(video_game)
- https://en.wikipedia.org/wiki/Persona_3
- https://en.wikipedia.org/wiki/Persona_5
- https://en.wikipedia.org/wiki/Spider-Man:_Into_the_Spider-Verse
- https://en.wikipedia.org/wiki/Puella_Magi_Madoka_Magica
- https://en.wikipedia.org/wiki/Fullmetal_Alchemist
- https://en.wikipedia.org/wiki/Attack_on_Titan
- https://en.wikipedia.org/wiki/Xenoblade_Chronicles_(video_game)
- https://en.wikipedia.org/wiki/Chrono_Trigger
- https://en.wikipedia.org/wiki/Naruto
- https://en.wikipedia.org/wiki/Frieren
- https://www.polygon.com/anime/24108680/frieren-beyond-journeys-end-review/
- https://naruto.fandom.com/wiki/Hashirama_Senju
- https://naruto.fandom.com/wiki/Hiruzen_Sarutobi

Search summaries and secondary pages **[S]**, used only as leads or marked in the sections above: EW, Deadline, Variety, and USA Today on the 2027 film; GamesRadar and Destructoid on Expedition 33; Dragon's Dogma Wiki; CBR on Brotherhood; Slashfilm on Attack on Titan; Sony on Spider-Verse; Madoka episode wiki for loop detail.

Game files read: `CLAUDE.md`, `docs/AI_MEMORY.md`, `docs/research/TURN_BASED_RPG_STUDY.md` (W5 and the later beat work), `docs/research/WORLD_QUESTS_STUDY.md` sections 1 and 9, `js/data.js`, `js/town_life.js`, `js/traits.js` Resolve hooks, `README.md` battle rules, `js/vs_data.js` universe count.
