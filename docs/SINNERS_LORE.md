# Sinners: the world of Celesto

The owner's lore for the world behind the **Sinners** arch, and how the game uses it. The level is in
`js/five_worlds_data.js` (`sinners`), its scenes in `js/five_scenes.js` (`sinners:*`).

## The world

- **Celesto** is a desert planet with an oasis here and there. It keeps one face to its sun.
- **Gloria**, the capital, stands at the north pole under the light: a spire like a war hammer that goes up out of sight.
- The **dark lands** lie along the equator. Shafir and monsters live there.
- **Government:** a religious monarchy under **Shabach**, a living god who walks the city. There is one god, and he lives on the planet.
- **Shabach in person** (owner): he strolls round his capital like a regular guy. Very animated and charismatic, a high-society man, and aloof to the struggles of normal people.
- The **Cruci** speak to the people for him.

## The Ten Tenets of Shabach (the words spoken in Gloria)

1. And Shabach spoke all these words before the people of Celesto, saying:
2. "I am Shabach, the Living God, who walks upon this world, who raised Celesto from ruin and set Gloria as its crown. I brought you from the depths and the dust, from chaos without law, and I gave you land beneath my light.
3. You shall have no god beside me, for there is no throne but mine, and no authority above my word.
4. You shall not fashion gods of thought, form, or likeness, neither of flesh nor stone, neither of heaven nor wasteland, nor from the powers beneath the earth.
5. You shall not bow to chaos nor name it divine, for Shafir is not your master. It devours all things and knows no mercy. Those who worship it fracture the world, and their fracture shall be remembered.
6. You shall not speak my name to excuse sin, to shield corruption, or to profit from false righteousness. My name is not a veil for the guilty.
7. You shall honor the Order I have set, for law preserves the world where chaos would unmake it. Those who live outside my order accept the weight of its absence.
8. You shall honor those who brought you into the light, for lineage carries burden as well as life. He who denies his debt to the past breaks faith with the future.
9. You shall not murder, for life is not yours to reclaim. Blood spilled unlawfully creates a debt no hand may deny.
10. You shall not steal, for theft fractures trust, and trust is the mortar of order.
11. You shall not bind another through deceit, nor corrupt judgment through false word or false witness, for lies distort the scales by which all things are weighed.
12. You shall not covet what is not given to you, nor claim entitlement where no right exists, for desire without restraint is the seed of chaos.
13. Know this: all Tenets are equal, and the breaking of one is the breaking of all.
14. The penalty for sin is death, for death restores balance where law has failed.
15. (The branding of sins is done automatically, and is based on those around you.)
16. Those who break the Tenets shall be branded, and they shall be called Sinners, and the mark shall follow them until the debt is settled or the body fails.
17. You are given ten days to atone, no more, no less. When the tenth day passes, judgment is final.
19. Sin may be atoned only through equivalent Shafir, taken from demon, relic, or wasteland, for chaos must be paid back with cleansing.
20. One may assume the burden of another, bearing sin not their own, through Substitution. The burden shall pass fully, and the innocent shall be cleared, but the bearer shall be bound.
22. And the people trembled when they heard these words, for the law was heavier than stone, and the light of Shabach burned without warmth.
23. They stood at a distance and said, "Let the Cruci speak to us, lest we stand before God and be undone."
24. And Shabach turned from the crowd and walked again among the city, and the law remained behind, unchanging.

The owner's text has no verse 18 or 21: the owner confirmed they were never written. The game keeps the gap as part of the
world (Gog has noticed, and Shabach can't recall line eighteen). **Don't invent the two lines**; they are the owner's to write.

## What people are told

In the beginning Shabach was alone. He made Celesto as his home and set Gloria on it, then made the Celestians to share it.
They lived in plenty under the grace of Gloria. The further anyone travelled from that grace, the rougher the land became,
but there were treasures out there, and strong communities grew on the outskirts. People who use no magic live there.
Not everyone agreed on his will, so they asked him what to do, and he gave them the Tenets. There was a great battle at the
beginning of the world between Shabach and Shafir, a god of chaos and of the devouring cosmos.

## What really happened (hidden: never said outright in the game)

The planet was once called **Shah**, a large living world, home to many peoples called **Shamans**. They spoke with the
planet and drew on its power, **Shafir**. As they grew advanced they left the shamanic way and overused Shafir until it
could no longer protect the planet. An asteroid came that nobody could stop. Whoever could fled underground; the rest died on the
surface. What was left above was a wasteland full of wild magic. Life went on underground, and one day Shabach made his way up.

The game only leaves evidence: beds cut in rock in the Ember Cradle, a painting of a green world and a falling star in the
Quiet Rows, bars "older than the Order", a bone picker who says the great beast "fell from a long way up".

## Sin, the brand and Forgiveness

- Whoever breaks a Tenet is branded, automatically. They are called Sinners.
- A Sinner has **ten days** to atone. (An earlier note said seven; the Tenets say ten, so the game uses ten.)
- Atonement is paid in **Shafir** of equal weight, taken from demons, relics or the wasteland. So Sinners go into the dark lands.
- **Substitution:** one person may take another's sin. The innocent is cleared; the bearer is bound.
- **Forgiveness** is sold like insurance: pay every month, and somebody else fetches your Shafir. The owner's note on how
  this economy works is unfinished.

## How the game uses it

- **The map** is seen from above the pole. The rim is the dark lands; one road winds inward to Gloria, from dark ground to gold sand.
  Nothing sets, so the **Day Wheel** at the foot of the spire counts the days.
- **Places, from the dark inward:** Last Lamp, The Scour, The Ribs, Longshade, Chainfield, Pardon, The Register, Idol Yard, Gloria.
  **Underways:** the Ember Cradle, the Quiet Rows, the Policy Vaults.
- **The trail:** you are branded at Last Lamp and have ten days. You take Shafir from a demon in the Ember Cradle. In the Quiet Rows
  you find **Lunarion**, who took forty-one marks from a town by Substitution; a demon offers to pay them for every memory of Hala.
  He refuses, and joins. In the Policy Vaults you find that the town's Forgiveness claim was refused, and Gog's chalk: NOT IN THE STONE.
  In the Idol Yard, idol breakers want your cord. At the Day Wheel **Gog** is reading the Tenets to a High Cruci; he joins.
- **Shabach can be met:** he wanders Gloria's plaza and chats, and strolls through the last scene. He is charming and has no idea what any of it costs. He is not fought.
- **The ten days are a real countdown** (`clock` in the level): it starts at the branding and stops at the end of the trail. A day is 220 tiles walked in Celesto, or a night's rest at an inn. The day shows under the party. When the last day is over, judgment comes as a fight, stronger each time; win or lose, one more day follows. Beating it pays gold.
- **Traits:** Final Hour (Lunarion) and Counterguard (Gog).
- **Past the rim (owner, 2027-01-02: "Add the dark lands as an area in Sinners where you can either go up the spire or out to the
  outlands and then from there quest out to rng badlands areas").** Built as optional content, off the trail:
  **The Dark Lands** are the south-west corner of the map outside the spiral (`dark` in the world's data), reached by a road from
  Last Lamp. From there: in, the road that was already there up to the spire; out, a gate to **The Outlands** (`outer`, its own map).
  In the Outlands **Ketch** keeps the **Lode Scale** and gives out **Badlands** outings (`level.badlands`): Sinners fetching Shafir,
  as verse 19 says. Each outing is one generated area. Everything but "the dark lands", "the Outlands", "Badlands" and Shafir is a
  draft: Ketch, Orrin, Dunn, the Lode Scale, the Out Road, the area names (Ash Flats, Rust Teeth, …), the demons (Kiln Demon, Ash
  Wraith, Husk Knight, Lode Cultist, Rim Picker, Shafir Hound, Rim Stalker, Dust Hound, Lode Demon, The Hollow, Rim Tyrant), every
  line and every number. The Badlands of Ele (Raidlord Akhar's camp, place key `raidcamp`) are another place in another world.

## Open questions for the owner

- What verses 18 and 21 say, when the owner writes them. Seven days or ten. Is the tower called Gloria or Babel?
- May Shabach ever be fought? His look (owner: Middle Eastern royalty, vibrant robes, head covered) uses a hood, the nearest piece the sprite builder has; a proper headcloth needs new art.
- Is 220 steps a day the right pace, and is judgment the right price for running out?
- The brand's days also run while you are out in the Dark Lands, the Outlands and the Badlands (they are Celesto). Should they?
- Are the Badlands rewards right (25 gold a fight, 90 + 20 a fight for the lode, an item, 5 gems every fifth lode)? Should an outing need the brand, or be open before it as now?
- Whether the seven chapter bosses keep their names. (Lunarion's and Gog's looks now follow the owner's sheets.)

## The society (owner, 2027-01-01)

- Sinners is a **Middle Eastern, highly religious society of abundance in the desert**. **Shabach provides everything to the faithful.**
- **Those in the outskirts of the desert, farther from Shabach's grace, don't receive as much and live more rugged, western lives.**
- In the game the ten recruits are dressed by that line: Old Brand, Toby, Number 4471 and Bone Picker, who stand near Shabach, wear robes and head cloths; Mercy Vane, Saul, Tallow, Sexton Vale, Wick and Howe, out at Last Lamp, the Scour, the Ribs, Longshade and Chainfield, wear hats, vests and leather. Which place counts as near or far is the builder's reading of the map.
