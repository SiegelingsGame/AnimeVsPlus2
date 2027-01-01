# Vex, Yohan and Bobo: looks from the owner's art (2027-01-01)

The owner sent one picture of Vex and a character sheet of Yohan. The image files are **not** in this repository: it is public. This is what they show, and how close the game's sprite kit gets (`RECRUITS.rg_vex`, `.yohan`, `.bobo` in `js/data.js`; parts from `js/lpc_kit_data.js`).

## Vex

Daughter of Lucius, a Prince of Hell. A fire savant.

- **In the art:** a tall, slim figure standing in a hall of red banners and fire. Short, messy dark green hair. Amber eyes. Two curved, ridged purple horns. A plum tailcoat with gold diamond studs and long torn tails, a white buttoned waistcoat, a dark red shirt and tie. Black gloves. Plum trousers with a strap on one thigh. Black laced boots with a heel. One large pale feathered wing on her left side, fraying into purple and black shadow. Purple shadow flames round the raised hand.
- **In the game:** `hair: short` in green, `headwear: horns` (the kit paints them in the skin's colour), `torso: coat` and `cape: tattered` in purple, black `gloves`, `pants` and `boots`, orange eyes, no weapon.
- **The kit cannot do:** the wing (there are no wings), the waistcoat, shirt and tie under the coat, the studs, the thigh strap, heels, the flames. The horns are the kit's one pair: smaller, smooth, and the colour of her skin, not purple. The coat's tails are the tattered cape.

## Yohan

A warden and mercenary; a blood hunter.

- **On the sheet:** half elf and half vampire, 6'4" (193 cm), age unknown. Long, loose grey hair and a short grey beard. Pointed ears. Red eyes, with a blood-red scar running down from the left one. Steel plate: pauldrons, vambraces, greaves, mail sleeves, crossed brown leather straps and belts. A thick tan fur mantle over the shoulders and a torn red cloak to the ankles. A two-bladed great axe with a wrapped haft, a dagger, a leather pouch, a vial of blood, a wolf's-head medallion on a chain. Expressions from a snarl with fangs to asleep. A **grey werewolf form** with red eyes and claws, still in his straps, and a **wolf's head of blood** thrown from the hand.
- **In the game:** `head: bearded`, `hair: xlong` in grey, red eyes, `torso`, `legs` and `feet: plate` in steel, steel `bracers`, `cape: tattered` in maroon, `weapon: axe`, buff and tall.
- **The kit cannot do:** the fur mantle, pointed ears with a beard (the bearded head is human; the elf head has no beard), the scar, fangs, the dagger, pouch, vials and medallion, a two-bladed axe (the kit has one axe). **The wolf form is not drawn:** his ultimate is a move called Wolf Form, and he looks the same while he uses it. His special, Blood Wolf, is named for the blood-wolf blast.

## Bobo

A stunted kobold: a small lizard of a dragon. **There is no art of him yet.**

- **In the game:** `height: tiny`, `head: lizard`, green skin, yellow eyes, a red vest, tan shorts, no hair, no weapon. As a summon on the battlefield he is the small wyrmling stand-in (`SUMMON_LOOKS` in `js/data.js`).
- **The kit cannot do:** a tail, scales on the body, claws, little wings or horns of his own. He is a small person with a lizard's head.

When the owner draws or approves these, new parts belong in the asset pipeline (`tools/build_assets.py`, `tools/lpc_kit.js`), not in hand-edited sheets.
