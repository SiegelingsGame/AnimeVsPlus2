/*
 * LPC loadouts for the 10 ANIME VS+ classes (data only; tools/build_lpc.js composes them).
 * Each entry: body type, the class's attack animation, and its layers as [sheet definition, variant].
 * `weapons` are alternative weapon sets: each produces its own sheet (<class>_<weapon id>), so the same
 * fighter can be shown with different weapons and the matching attack motion.
 * Only layers whose credits allow CC0 / OGA-BY / CC-BY are accepted (build_lpc.js enforces this per file).
 */
'use strict';
module.exports = {
  FIGHTER: {
    body: 'male', head: 'head/heads/human/heads_human_male.json', attack: 'slash',
    outfit: [['hair/spiky/hair_spiked.json', 'redhead'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'red'], ['torso/armour/torso_armour_leather.json', 'brown'], ['legs/pants/legs_pants.json', 'charcoal'], ['feet/boots/feet_boots_basic.json', 'brown'], ['torso/waist/belt_leather.json', 'brown']],
    weapons: [{ id: 'mace', label: 'Mace & round shield', layers: [['weapons/blunt/weapon_blunt_mace.json'], ['weapons/shields/shield_round.json']] },
      { id: 'club', label: 'Club', layers: [['weapons/blunt/weapon_blunt_club.json']] }]
  },
  SWORDSMAN: {
    body: 'male', head: 'head/heads/human/heads_human_male.json', attack: 'slash',
    outfit: [['hair/long/hair_long_straight.json', 'black'], ['headwear/hats/headband/hat_headband_tied.json', 'red'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'navy'], ['legs/pants/legs_pants.json', 'navy'], ['feet/boots/feet_boots_basic.json', 'black'], ['torso/waist/belt_sash.json', 'red']],
    weapons: [{ id: 'katana', label: 'Katana', layers: [['weapons/sword/weapon_sword_katana.json']] },
      { id: 'longsword', label: 'Longsword', layers: [['weapons/sword/weapon_sword_longsword.json']] },
      { id: 'rapier', label: 'Rapier', layers: [['weapons/sword/weapon_sword_rapier.json']] }]
  },
  MAGE: {
    body: 'female', head: 'head/heads/human/heads_human_female.json', attack: 'spellcast',
    outfit: [['hair/xlong/hair_xlong.json', 'platinum'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'purple'], ['legs/pants/legs_pants.json', 'purple'], ['feet/shoes/feet_shoes_basic.json', 'black'], ['headwear/hats/magic/hat_magic_celestial.json'], ['torso/cape/cape_solid.json', 'navy']],
    weapons: [{ id: 'staff', label: 'Gnarled staff', layers: [['weapons/magic/weapon_magic_gnarled.json']] },
      { id: 'wand', label: 'Wand', layers: [['weapons/magic/weapon_magic_wand.json']] }]
  },
  RANGER: {
    body: 'female', head: 'head/heads/human/heads_human_female.json', attack: 'shoot',
    outfit: [['hair/braids/hair_high_ponytail.json', 'chestnut'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'forest'], ['torso/armour/torso_armour_leather.json', 'brown'], ['legs/pants/legs_pants.json', 'forest'], ['feet/boots/feet_boots_basic.json', 'brown'], ['headwear/hats/hood/hat_hood_cloth.json', 'forest'], ['torso/backpack/quiver.json']],
    weapons: [{ id: 'bow', label: 'Bow', layers: [['weapons/ranged/bow/weapon_ranged_bow_normal.json'], ['weapons/ranged/bow/weapon_ranged_bow_arrow.json']] },
      { id: 'crossbow', label: 'Crossbow', layers: [['weapons/ranged/weapon_ranged_crossbow.json']] },
      { id: 'slingshot', label: 'Slingshot', layers: [['weapons/ranged/weapon_ranged_slingshot.json']] }]
  },
  TANK: {
    body: 'male', head: 'head/heads/human/heads_human_male.json', attack: 'slash',
    outfit: [['torso/armour/torso_armour_plate.json', 'steel'], ['legs/legs_armour.json', 'steel'], ['feet/feet_armour.json', 'steel'], ['headwear/hats/helmet/hat_helmet_greathelm.json', 'steel'], ['torso/cape/cape_solid.json', 'blue']],
    weapons: [{ id: 'longsword', label: 'Longsword & heater shield', layers: [['weapons/sword/weapon_sword_longsword.json'], ['weapons/shields/heater/shield_heater_revised_paint.json']] },
      { id: 'mace', label: 'Mace & scutum', layers: [['weapons/blunt/weapon_blunt_mace.json'], ['weapons/shields/shield_scutum.json']] }]
  },
  HEALER: {
    body: 'female', head: 'head/heads/human/heads_human_female.json', attack: 'spellcast',
    outfit: [['hair/bob/hair_bob.json', 'blonde'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'white'], ['legs/pants/legs_pants.json', 'white'], ['feet/shoes/feet_shoes_basic.json', 'brown'], ['headwear/hats/hood/hat_hood_cloth.json', 'white'], ['torso/waist/belt_sash.json', 'navy']],
    weapons: [{ id: 'staff', label: 'Simple staff', layers: [['weapons/magic/weapon_magic_simple.json']] },
      { id: 'loop', label: 'Loop staff', layers: [['weapons/magic/weapon_magic_loop.json']] }]
  },
  ASSASSIN: {
    body: 'male', head: 'head/heads/human/heads_human_male.json', attack: 'slash',
    outfit: [['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'black'], ['torso/armour/torso_armour_leather.json', 'black'], ['legs/pants/legs_pants.json', 'black'], ['feet/boots/feet_boots_basic.json', 'black'], ['headwear/hats/hood/hat_hood_cloth.json', 'black'], ['headwear/facial/mask/facial_mask_plain.json']],
    weapons: [{ id: 'dagger', label: 'Dagger', layers: [['weapons/sword/weapon_sword_dagger.json']] },
      { id: 'boomerang', label: 'Boomerang', layers: [['weapons/ranged/weapon_ranged_boomerang.json']] }]
  },
  MONSTROSITY: {
    body: 'male', head: 'head/heads/fantasy/heads_orc_male.json', attack: 'slash', skin: 'green',
    outfit: [['torso/bandages/torso_bandages.json'], ['legs/pants/legs_pants.json', 'brown'], ['torso/waist/belt_leather.json', 'charcoal']],
    weapons: [{ id: 'club', label: 'Club', layers: [['weapons/blunt/weapon_blunt_club.json']] },
      { id: 'mace', label: 'Mace', layers: [['weapons/blunt/weapon_blunt_mace.json']] }]
  },
  SUMMONER: {
    body: 'female', head: 'head/heads/human/heads_human_female.json', attack: 'spellcast',
    outfit: [['hair/long/hair_wavy.json', 'violet'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'navy'], ['legs/pants/legs_pants.json', 'navy'], ['feet/shoes/feet_shoes_basic.json', 'black'], ['headwear/hats/magic/hat_magic_celestial_moon.json'], ['torso/cape/cape_tattered.json', 'purple']],
    weapons: [{ id: 'diamond', label: 'Diamond staff', layers: [['weapons/magic/weapon_magic_diamond.json']] },
      { id: 'crystal', label: 'Crystal staff', layers: [['weapons/magic/weapon_magic_crystal.json']] }]
  },
  TACTICIAN: {
    body: 'male', head: 'head/heads/human/heads_human_male.json', attack: 'slash',
    outfit: [['hair/short/hair_parted3.json', 'dark_brown'], ['torso/clothes/longsleeve/torso_clothes_longsleeve.json', 'white'], ['torso/jacket/torso_jacket_tabard.json', 'navy'], ['legs/pants/legs_pants.json', 'charcoal'], ['feet/boots/feet_boots_basic.json', 'black'], ['headwear/hats/tricorne/hat_tricorne_captain.json']],
    weapons: [{ id: 'rapier', label: 'Rapier', layers: [['weapons/sword/weapon_sword_rapier.json']] },
      { id: 'crossbow', label: 'Crossbow', layers: [['weapons/ranged/weapon_ranged_crossbow.json']] }]
  }
};
