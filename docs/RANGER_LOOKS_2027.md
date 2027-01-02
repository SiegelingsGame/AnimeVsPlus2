# Vex, Yohan and Bobo: looks from the owner's art (2027-01-01)

The owner sent one picture of Vex and a character sheet of Yohan. The image files are **not** in this repository: it is public. This is what they show, and how close the game's sprite kit gets (`RECRUITS.rg_vex`, `.yohan`, `.bobo` in `js/data.js`; parts from `js/lpc_kit_data.js`).

## Vex

Daughter of Lucius, a Prince of Hell. A fire savant.

- **In the art:** a tall, slim figure standing in a hall of red banners and fire. Short, messy dark green hair. Amber eyes. Two curved, ridged purple horns. A plum tailcoat with gold diamond studs and long torn tails, a white buttoned waistcoat, a dark red shirt and tie. Black gloves. Plum trousers with a strap on one thigh. Black laced boots with a heel. One large pale feathered wing on her left side, fraying into purple and black shadow. Purple shadow flames round the raised hand.
- **In the game:** `hair: short` in green, `headwear: horns` (the kit paints them in the skin's colour), `torso: coat` and `cape: tattered` in purple, black `gloves`, `pants` and `boots`, orange eyes, no weapon.
- **The kit cannot do:** the wing (the kit's wings are a feathered pair, added for Soren), the waistcoat, shirt and tie under the coat, the studs, the thigh strap, heels, the flames. The horns are the kit's one pair: smaller, smooth, and the colour of her skin, not purple. The coat's tails are the tattered cape.

## Yohan

A warden and mercenary; a blood hunter.

- **On the sheet:** half elf and half vampire, 6'4" (193 cm), age unknown. Long, loose grey hair and a short grey beard. Pointed ears. Red eyes, with a blood-red scar running down from the left one. Steel plate: pauldrons, vambraces, greaves, mail sleeves, crossed brown leather straps and belts. A thick tan fur mantle over the shoulders and a torn red cloak to the ankles. A two-bladed great axe with a wrapped haft, a dagger, a leather pouch, a vial of blood, a wolf's-head medallion on a chain. Expressions from a snarl with fangs to asleep. A **grey werewolf form** with red eyes and claws, still in his straps, and a **wolf's head of blood** thrown from the hand.
- **In the game:** `head: bearded`, `hair: xlong` in grey, red eyes, `torso`, `legs` and `feet: plate` in steel, steel `bracers`, `cape: tattered` in maroon, `weapon: axe`, buff and tall.
- **The kit cannot do:** the fur mantle, pointed ears with a beard (the bearded head is human; the elf head has no beard), the scar, fangs, the dagger, pouch, vials and medallion, a two-bladed axe (the kit has one axe). **The wolf form is not drawn:** his ultimate is a move called Wolf Form, and he looks the same while he uses it. His special, Blood Wolf, is named for the blood-wolf blast.

## Bobo

A stunted kobold: a small lizard of a dragon. **There is no art of him yet.**

- **In the game:** `height: tiny`, `head: lizard`, green skin, yellow eyes, a red vest, tan shorts, no hair, no weapon. As a summon on the battlefield he is the small wyrmling stand-in (`SUMMON_LOOKS` in `js/data.js`).
- **The kit cannot do:** a tail, scales on the body, claws, little wings or horns of his own. He is a small person with a lizard's head.

## Added 2027-01-02

The owner sent pictures of Soren, Aradia, Aero with Zephyr, and Velnos. As before, the files are not in this repository.

- **Soren.** *In the art:* messy black hair, red eyes, large feathered wings that go from black to red, a black leather coat with a red lining and collar, a necklace, black fingerless gloves, trousers, belt and laced boots, no weapon. *In the game:* `hair: messy` black, `torso: coat` black, black `gloves`, `pants`, `boots`, and the new `cape: wings` (LPC's feathered wings in the cape colour, the long feathers ending red). *The kit cannot do:* the red lining, the necklace, open wings (they are folded).
- **Aradia.** *In the art:* pink skin, dark curled horns, a great deal of fluffy peach hair, pointed ears, red eyes, navy clothes with fur cuffs and boots, purple ribbons. *In the game:* `skin: pink`, `headwear: darkhorns`, `hair: cloudcurls` in `peach`, the elf head, and (owner: "cuter clothes") `torso: frills`, a navy blouse over a white frilled skirt, purple cuffs and high socks with purple shoes; a druid's staff. *The kit cannot do:* fur trim, ribbons, a tail.
- **Aero.** *In the art:* white hair, brown skin, laughing; beside him Zephyr, a grey-brown wolf. *In the game:* the elf head, `hair: longmessy` white, a forest-green leather tunic and cape, a bow; Zephyr is the `w_wolf` sprite (`SUMMON_LOOKS`). *Not in the rules:* turning into the wolf (a move name only, as Yohan's Wolf Form is).
- **Velnos Morze.** *In the art:* deep blue scaled skin, a crest of orange coral spikes, fin ears, orange eyes, blue scale armour edged with gold and coral, a black trident with violet prongs and a coral middle spike. *In the game:* `skin: deep_blue`, `hair: coral` (drawn by the build), the elf head, plate in the new `sapphire`, orange bracers, `weapon: coraltrident`. *The kit cannot do:* scales, fins, the coral on his shoulders.
- **Three swords, drawn by the build** (`GREAT` in `tools/build_lpc_kit.js`): Lunarion's `greatsword` (dark steel, green runes), Cora's `oakblade` (bark, a vine on the grip, burning edges) and York's `bloodblade` (a jagged red blade with tendrils that move).
- **For women generally** (owner, 2027-01-02): hair `cloudcurls`, `shoulder`, `sidebob`, `longcurtains`, `centerpart`, `silky`; a hair `bow`; dresses `frills`, `sundress`, `tunicdress`; `socks`. LPC has no other face or body shapes under a licence this project can use, so faces and bodies are unchanged.

When the owner draws or approves these, new parts belong in the asset pipeline (`tools/build_assets.py`, `tools/lpc_kit.js`), not in hand-edited sheets.
