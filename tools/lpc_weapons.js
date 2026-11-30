/* Expands the weapon shorthand used in tools/lpc_designs.js ('arming:steel+heater') into LPC layers. */
'use strict';
const WEAPON = {
  arming: 'weapon_sword_arming', katana: 'weapon_sword_katana', rapier: 'weapon_sword_rapier', scimitar: 'weapon_sword_scimitar',
  dagger: 'weapon_sword_dagger', glowsword: 'weapon_sword_glowsword', longsword: 'weapon_sword_longsword', longsword_alt: 'weapon_sword_longsword_alt',
  mace: 'weapon_blunt_mace', club: 'weapon_blunt_club', crystal: 'weapon_magic_crystal', diamond: 'weapon_magic_diamond',
  gnarled: 'weapon_magic_gnarled', loop: 'weapon_magic_loop', s: 'weapon_magic_s', simple: 'weapon_magic_simple', wand: 'weapon_magic_wand',
  bow: 'weapon_ranged_bow_normal', crossbow: 'weapon_ranged_crossbow', slingshot: 'weapon_ranged_slingshot', boomerang: 'weapon_ranged_boomerang'
};
const SHIELD = { heater: 'shield_heater_revised_paint', scutum: 'shield_scutum', round: 'shield_round' };
// Staves and wands cast with their own motion; everything else casts bare-handed (spellcast).
const CASTING = new Set(['crystal', 'diamond', 'gnarled', 'loop', 's', 'simple', 'wand']);

function layers(spec, shieldColor) {
  if (!spec) return { layers: [], caster: false };
  const [main, off] = spec.split('+'), [name, variant] = main.split(':');
  if (!WEAPON[name]) throw new Error(`unknown weapon shorthand ${spec}`);
  const out = [[WEAPON[name], variant || null]];
  if (name === 'bow') out.push(['weapon_ranged_bow_arrow', null]);
  if (off) { const [shield, sv] = off.split(':'); if (!SHIELD[shield]) throw new Error(`unknown shield ${off}`); out.push([SHIELD[shield], sv || shieldColor || null]); }
  return { layers: out, caster: CASTING.has(name) };
}
module.exports = { layers };
