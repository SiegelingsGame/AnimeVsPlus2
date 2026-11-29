/*
 * LPC loadouts for the 90 Lv 4 specialities (3 per subclass, MOVE_TREES in js/data.js).
 * Each speciality starts from its subclass's LPC look (tools/lpc_subclasses.js) and applies its hand-authored
 * design from tools/lpc_designs.js: weapon + attack motion + battle movement, outfit colour, aura shape
 * (crown / flares / crescent, in the Ultimate element's colours), extras (wings, quiver, mask, bandana) and
 * weapon tint. The cape and sash always take the Ultimate element's colour.
 * Sheets are keyed SPEC_<subclass id>_<ultimate element>; js/lpc_sprites.js resolves them from a fighter's
 * subclass sprite + speciality element.
 */
'use strict';
const path = require('path');
globalThis.window = globalThis.window || globalThis;
require(path.join(__dirname, '..', 'js', 'data.js'));
const D = globalThis.AVData;
const SUBS = require('./lpc_subclasses.js');

const DESIGN = require('./lpc_designs.js');
const W = require('./lpc_weapons.js');
// darker shade of the outfit colour for trousers, so each look reads as one outfit
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const out = {};
for (const [cls, tree] of Object.entries(D.MOVE_TREES)) {
  for (const [specialEl, [subName, specs]] of Object.entries(tree)) {
    const key = D.SUBCLASS_SPRITES[cls] && D.SUBCLASS_SPRITES[cls][specialEl];
    const id = key && key.replace(/^sc_/, ''), base = id && SUBS['SUB_' + id];
    if (!base) continue;
    specs.forEach(([ultEl, specName]) => {
      const d = DESIGN[id] && DESIGN[id].spec[ultEl];
      if (!d) throw new Error(`no LPC design for speciality ${specName} (${id} ${ultEl})`);
      const color = (D.ELEMENTS[ultEl] || {}).color || '#ffffff';
      // outfit: the design's colour on clothes/armour and hoods/hats, darker trousers, Ultimate colour on cape + sash
      const outfit = base.outfit.filter(([ref]) => !/^cape_|^belt_sash/.test(ref)).map(([ref, c]) => {
        if (d.top && /^torso_/.test(ref)) return [ref, d.top];
        if (d.top && /^legs_/.test(ref)) return [ref, shade(d.top, 0.6)];
        if (d.top && /^hat_(hood|headband|magic|cap)/.test(ref)) return [ref, d.top];
        return [ref, c];
      });
      outfit.push(['cape_solid', color], ['belt_sash', color]);
      for (const e of d.extras) outfit.push([e[0], e[1], { optional: /^wings_/.test(e[0]) }]);
      const wpn = W.layers(d.w, color);
      const layers = wpn.layers.map((l, j) => [l[0], l[1], j === 0 && d.tint ? { tint: d.tint } : {}]);
      out[`SPEC_${id}_${ultEl}`] = Object.assign({}, base, {
        outfit, move: d.mv, attack: d.m, name: specName, sub: subName, ult: ultEl,
        aura: d.aura && d.aura !== 'none' ? { shape: d.aura, color } : null,
        weapons: [{ id: ultEl.toLowerCase(), label: `${specName} (${subName})`, layers, attack: d.m, cast: wpn.caster ? d.m : 'spellcast' }]
      });
    });
  }
}
module.exports = out;
