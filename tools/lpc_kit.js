/*
 * The custom sprite kit: the LPC parts a player can pick in the sprite builder (data only).
 * tools/build_lpc_kit.js exports every part layer once, in the game's sheet layout and LPC base colours, to
 * assets/lpc/kit/ + js/lpc_kit_data.js; js/lpc_custom.js stacks and recolours them in the browser.
 * Only palette-recolourable items are used, so every part takes any colour from its material's palette.
 * Weapons keep the ids of the class weapon sets (tools/lpc_classes.js) so attack styles follow the weapon.
 */
'use strict';
module.exports = {
  bodies: [{ id: 'male', label: 'Build A' }, { id: 'female', label: 'Build B' }],
  // Each option: [sheet definition basename, ...]; '' = none. Basenames resolve anywhere under sheet_definitions.
  parts: {
    // the bare body every look starts from (skin colour)
    base: [{ id: 'body', label: 'Body', items: ['body'] }],
    head: [
      { id: 'human', label: 'Human', items: { male: ['heads_human_male'], female: ['heads_human_female'] } },
      { id: 'orc', label: 'Orc', items: { male: ['heads_orc_male'], female: ['heads_orc_female'] } },
    ],
    hair: [
      { id: 'none', label: 'Bald', items: [] },
      { id: 'spiked', label: 'Spiked', items: ['hair_spiked'] },
      { id: 'messy', label: 'Messy', items: ['hair_halfmessy'] },
      { id: 'parted', label: 'Parted', items: ['hair_parted3'] },
      { id: 'buzzcut', label: 'Buzzcut', items: ['hair_buzzcut'] },
      { id: 'curly', label: 'Curly', items: ['hair_curly_short'] },
      { id: 'afro', label: 'Afro', items: ['hair_afro'] },
      { id: 'bob', label: 'Bob', items: ['hair_bob'] },
      { id: 'ponytail', label: 'Ponytail', items: ['hair_ponytail2'] },
      { id: 'topknot', label: 'Topknot', items: ['hair_topknot_short'] },
      { id: 'dreads', label: 'Dreadlocks', items: ['hair_dreadlocks_short'] },
      { id: 'braid', label: 'Braid', items: ['hair_braid'] },
      { id: 'highpony', label: 'High ponytail', items: ['hair_high_ponytail'] },
      { id: 'long', label: 'Long', items: ['hair_long_straight'] },
      { id: 'wavy', label: 'Wavy', items: ['hair_wavy'] },
    ],
    headwear: [
      { id: 'none', label: 'None', items: [] },
      { id: 'headband', label: 'Headband', items: ['hat_headband_tied'] },
      { id: 'bandana', label: 'Bandana', items: ['hat_bandana'] },
      { id: 'hood', label: 'Hood', items: ['hat_hood_cloth'] },
      { id: 'greathelm', label: 'Great helm', items: ['hat_helmet_greathelm'] },
      { id: 'barbuta', label: 'Barbuta', items: ['hat_helmet_barbuta'] },
    ],
    torso: [
      { id: 'shirt', label: 'Shirt', items: ['torso_clothes_longsleeve'] },
      { id: 'leather', label: 'Leather armour', items: ['torso_clothes_longsleeve', 'torso_armour_leather'] },
      { id: 'plate', label: 'Plate armour', items: ['torso_clothes_longsleeve', 'torso_armour_plate'] },
    ],
    cape: [
      { id: 'none', label: 'No cape', items: [] },
      { id: 'cape', label: 'Cape', items: ['cape_solid'] },
    ],
    legs: [
      { id: 'pants', label: 'Pants', items: ['legs_pants'] },
      { id: 'pantaloons', label: 'Pantaloons', items: ['legs_pantaloons'] },
      { id: 'shorts', label: 'Shorts', items: ['legs_shorts'] },
      { id: 'plate', label: 'Plate legs', items: ['legs_armour'] },
    ],
    feet: [
      { id: 'shoes', label: 'Shoes', items: ['feet_shoes_basic'] },
      { id: 'boots', label: 'Boots', items: ['feet_boots_basic'] },
      { id: 'plate', label: 'Plate boots', items: ['feet_armour'] },
    ],
    // Weapons decide the attack animation (the first motion each weapon supports, oversize swings first).
    weapon: [
      { id: 'longsword', label: 'Longsword', items: ['weapon_sword_longsword'] },
      { id: 'katana', label: 'Katana', items: ['weapon_sword_katana'] },
      { id: 'rapier', label: 'Rapier', items: ['weapon_sword_rapier'] },
      { id: 'dagger', label: 'Dagger', items: ['weapon_sword_dagger'] },
      { id: 'mace', label: 'Mace & round shield', items: ['weapon_blunt_mace', 'shield_round'] },
      { id: 'club', label: 'Club', items: ['weapon_blunt_club'] },
      { id: 'staff', label: 'Gnarled staff', items: ['weapon_magic_gnarled'] },
      { id: 'crystal', label: 'Crystal staff', assetId: 'crystal-staff', items: ['weapon_magic_loop', 'weapon_magic_crystal'] },
      { id: 'wand', label: 'Wand', items: ['weapon_magic_wand'] },
      { id: 'bow', label: 'Bow', items: ['weapon_ranged_bow_normal', 'weapon_ranged_bow_arrow'] },
      { id: 'crossbow', label: 'Crossbow', items: ['weapon_ranged_crossbow'] },
      { id: 'slingshot', label: 'Slingshot', items: ['weapon_ranged_slingshot'] },
      { id: 'boomerang', label: 'Boomerang', items: ['weapon_ranged_boomerang'] },
    ],
  },
  // Colour swatches offered per material (palette ramp names in the LPC palette_definitions).
  swatches: {
    body: ['light', 'amber', 'olive', 'taupe', 'bronze', 'brown', 'black', 'green', 'blue', 'lavender', 'zombie_green', 'fur_white'],
    eye: ['blue', 'brown', 'green', 'gray', 'orange', 'purple', 'red', 'yellow'],
    hair: ['black', 'dark_brown', 'chestnut', 'ginger', 'redhead', 'blonde', 'platinum', 'white', 'gray', 'blue', 'green', 'pink', 'purple', 'violet'],
    cloth: ['white', 'gray', 'charcoal', 'black', 'red', 'maroon', 'orange', 'yellow', 'green', 'forest', 'teal', 'blue', 'navy', 'purple', 'lavender', 'pink', 'brown', 'tan'],
    metal: ['steel', 'iron', 'bronze', 'brass', 'copper', 'gold', 'silver', 'ceramic'],
  },
  defaults: { body: 'male', head: 'human', hair: 'spiked', headwear: 'none', torso: 'leather', cape: 'none', legs: 'pants', feet: 'boots', weapon: 'longsword',
    colors: { skin: 'light', eye: 'blue', hair: 'chestnut', headwear: 'red', torso: 'red', cape: 'navy', legs: 'charcoal', feet: 'brown' } },
};
