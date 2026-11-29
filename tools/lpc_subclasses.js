/*
 * LPC loadouts for the 30 Lv 2 subclasses, derived from the subclass specs in tools/subclass_sprites.js
 * (build, hair, headgear, colours, weapon, attack). Colours are given as the spec's hex values;
 * tools/build_lpc.js matches each to the nearest LPC palette ramp or file variant.
 * Weapon, attack motion and battle movement come from the hand-authored designs in tools/lpc_designs.js
 * (axes, scythes, polearms and guns only exist under CC-BY-SA/GPL, so the designs pick the closest usable art).
 * Sheets are keyed SUB_<id>; js/lpc_sprites.js resolves the atlas key sc_<id> to them.
 */
'use strict';
const { SPECS } = require('./subclass_sprites.js');
const DESIGN = require('./lpc_designs.js');
const W = require('./lpc_weapons.js');

const H = 'head/heads/';
const HAIR = { short: 'hair_plain', spiky: 'hair_spiked', long: 'hair_long_straight', ponytail: 'hair_high_ponytail', topknot: 'hair_bangs_bun', wild: 'hair_long_messy' };
const WEAPON = {
  gauntlet: null, fists: null, claws: null,
  greataxe: ['weapon_blunt_mace'], hammer: ['weapon_blunt_mace'], mace: ['weapon_blunt_mace'], greatshield: ['weapon_blunt_club'],
  rapier: ['weapon_sword_rapier'], katana: ['weapon_sword_katana'], greatsword: ['weapon_sword_longsword'], sword: ['weapon_sword_arming'],
  scythe: ['weapon_sword_longsword_alt'], sabre: ['weapon_sword_scimitar'], daggers: ['weapon_sword_dagger'],
  staff: ['weapon_magic_gnarled'], trident: ['weapon_magic_s'], wand: ['weapon_magic_wand'], orb: ['weapon_magic_crystal'],
  tome: ['weapon_magic_diamond'], hourglass: ['weapon_magic_loop'], cane: ['weapon_magic_simple'],
  bow: ['weapon_ranged_bow_normal', 'weapon_ranged_bow_arrow'], pistol: ['weapon_ranged_crossbow'], rifle: ['weapon_ranged_crossbow'],
  crossbow: ['weapon_ranged_crossbow'], bomb: ['weapon_ranged_boomerang']
};
// Assassin "claws" keep a blade; monsters fight bare-handed (claws/fists use the body's own slash).
const OVERRIDE = { venomist: { weapon: ['weapon_sword_dagger'] }, pyromancer: {}, dreamkeeper: { weapon: ['weapon_magic_loop'] } };
const MONSTER_HEAD = { behemoth: 'fantasy/heads_troll', nightmare: 'undead/heads_skeleton', ravener: 'reptile/heads_lizard_male' };

function headgear(s) {
  const c = s.head && s.head[0];
  switch (s.headgear) {
    case 'headband': return [['hat_headband_tied', c]];
    case 'hood': return [['hat_hood_cloth', c]];
    case 'wizard': return [['hat_magic_celestial', c]];
    case 'nightcap': return [['hat_magic_celestial_moon', c]];
    case 'helm': return [[s.horns ? 'hat_helmet_barbarian_viking' : s.cls === 'TANK' ? 'hat_helmet_greathelm' : 'hat_helmet_barbuta', c]];
    case 'cowboy': return [['hat_cap_leather', c]];
    case 'fedora': return [['hat_cap_cavalier', c]];
    case 'bicorne': return [['hat_bicorne_athwart_basic', c]];
    case 'goggles': return [['hat_cap_leather', c], ['facial_glasses', null]];
    default: return [];
  }
}
function torso(s) {
  if (s.cls === 'TANK') return [['torso_armour_plate', s.body[0]], ['legs_armour', s.legs[0]], ['feet_armour', s.legs[0]]];
  if (s.build === 'hulk') return [['torso_clothes_sleeveless', s.body[0]], ['legs_pants', s.legs[0]]];
  const out = [['torso_clothes_longsleeve', s.body[0]], ['legs_pants', s.legs[0]], ['feet_boots_basic', s.boots]];
  if (s.id === 'bloodknight') out.splice(1, 0, ['torso_armour_legion', s.trim]);
  else if (['FIGHTER', 'RANGER'].includes(s.cls)) out.splice(1, 0, ['torso_armour_leather', s.trim]);
  return out;
}

const out = {};
for (const s of SPECS) {
  const female = s.build === 'slim', monster = MONSTER_HEAD[s.id];
  const head = monster ? H + monster + '.json' : H + (female ? 'human/heads_human_female.json' : 'human/heads_human_male.json');
  const outfit = [];
  if (!monster && s.hairStyle !== 'bald' && HAIR[s.hairStyle]) outfit.push([HAIR[s.hairStyle], s.hair[0]]);
  outfit.push(...torso(s));
  if (s.trim && s.cls !== 'TANK' && s.build !== 'hulk') outfit.push(['belt_sash', s.trim]);
  if (s.cape) outfit.push(['cape_solid', s.cape[0]]);
  outfit.push(...headgear(s));
  if (s.mask) outfit.push(['facial_mask_plain', null]);
  if (s.glasses) outfit.push(['facial_glasses', null]);
  // weapon, motion and movement come from the hand-authored design (tools/lpc_designs.js)
  const d = DESIGN[s.id] && DESIGN[s.id].base;
  if (!d) throw new Error(`no LPC design for subclass ${s.id}`);
  const wpn = W.layers(d.w, s.offC ? s.offC[0] : null);
  out['SUB_' + s.id] = {
    body: female ? 'female' : 'male', head, skin: s.skin, cls: s.cls, name: s.name, move: d.mv,
    attack: d.m, outfit,
    weapons: [{ id: 'main', label: `${s.name} (${s.cls[0] + s.cls.slice(1).toLowerCase()})`, layers: wpn.layers, attack: d.m, cast: wpn.caster ? d.m : 'spellcast' }]
  };
}
module.exports = out;
