/*
 * LPC loadouts for the 90 Lv 4 specialities (3 per subclass, MOVE_TREES in js/data.js).
 * Each speciality is its subclass's LPC look (tools/lpc_subclasses.js) re-coloured for its Ultimate element:
 *   - aura shape by position in the subclass's list: crown, rising side flares, low crescent
 *     (baked behind the character in the element's colours by tools/build_lpc.js)
 *   - cape and sash in the element colour, and an elemental tint on the weapon
 *   - deliberate extras: red dragon-style wings for Draconic, white feathered wings for Light, black bat wings for Dark/Death,
 *     and red blades for the blood/scarlet/crimson specialities
 * Sheets are keyed SPEC_<subclass id>_<ultimate element>; js/lpc_sprites.js resolves them from a fighter's
 * subclass sprite + speciality element.
 */
'use strict';
const path = require('path');
globalThis.window = globalThis.window || globalThis;
require(path.join(__dirname, '..', 'js', 'data.js'));
const D = globalThis.AVData;
const SUBS = require('./lpc_subclasses.js');

const AURAS = ['crown', 'flares', 'crescent'];
// leathery red wings read as dragon wings at this size; the lizard wings only recolour to skin tones
const WINGS = { DRACONIC: ['wings_bat', 'red'], LIGHT: ['wings_feathered', 'white'], DARK: ['wings_bat', 'raven'], DEATH: ['wings_bat', 'raven'] };
const RED_BLADE = /scarlet|crimson|blood|hemo/i;

const out = {};
for (const [cls, tree] of Object.entries(D.MOVE_TREES)) {
  for (const [specialEl, [subName, specs]] of Object.entries(tree)) {
    const key = D.SUBCLASS_SPRITES[cls] && D.SUBCLASS_SPRITES[cls][specialEl];
    const base = key && SUBS['SUB_' + key.replace(/^sc_/, '')];
    if (!base) continue;
    specs.forEach(([ultEl, specName], i) => {
      const color = (D.ELEMENTS[ultEl] || {}).color || '#ffffff';
      // swap the accent pieces to the Ultimate's colour; keep everything else from the subclass look
      const outfit = base.outfit.filter(([ref]) => !/^cape_|^belt_sash/.test(ref)).map(o => o.slice());
      outfit.push(['cape_solid', color], ['belt_sash', color]);
      if (WINGS[ultEl]) outfit.push([WINGS[ultEl][0], WINGS[ultEl][1], { optional: true }]);
      const blade = RED_BLADE.test(specName) ? { hex: '#d0102a', amount: 0.85 } : { hex: color, amount: 0.45 };
      const weapons = base.weapons.map(w => ({ ...w, id: ultEl.toLowerCase(), label: `${specName} (${subName})`, layers: w.layers.map((l, j) => [l[0], l[1], j === 0 ? { tint: blade } : {}]) }));
      out[`SPEC_${key.replace(/^sc_/, '')}_${ultEl}`] = Object.assign({}, base, { outfit, weapons, aura: { shape: AURAS[i % 3], color }, name: specName, sub: subName, ult: ultEl });
    });
  }
}
module.exports = out;
