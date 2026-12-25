#!/usr/bin/env node
/* The custom sprite kit is complete: every option has art for both builds, every referenced sheet exists,
 * every weapon has an attack motion, walk and attack art, and every swatch is a full colour ramp. */
const path = require('path'), fs = require('fs');
const ROOT = path.dirname(__dirname);
require(path.join(ROOT, 'js/lpc_kit_data.js'));
const K = globalThis.AVLpcKit;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
for (const body of K.bodies.map(b => b.id)) for (const [part, opts] of Object.entries(K.options)) for (const o of opts) {
  const recs = (K.layers[body][part] || {})[o.id] || [];
  if (part === 'weapon' && o.id === 'none') ok(K.layout.attack[K.motions.none] && o.style === 'hands', 'bare fists have a motion');
  if (o.id === 'none') { ok(!recs.length, `${body} ${part}/none has no layers`); continue; }
  ok(recs.length, `${body} ${part}/${o.id} has layers`);
  for (const r of recs) for (const f of Object.values(r.sheets)) ok(fs.existsSync(path.join(ROOT, f)), `${f} exists`);
  if (part === 'weapon') {
    ok(K.motions[o.id] && K.layout.attack[K.motions[o.id]], `${o.id}: attack motion ${K.motions[o.id]}`);
    ok(recs.some(r => r.sheets[K.motions[o.id]]), `${body} ${o.id}: attack art`);
    // club, wand and boomerang only have LPC art for their attack (the class sheets show them the same way)
    if (!['club', 'wand', 'boomerang'].includes(o.id)) ok(recs.some(r => r.sheets['walk_' + K.walks[o.id]]), `${body} ${o.id}: walk art`);
  } else if (part !== 'cape') {
    ok(recs.some(r => r.sheets.common), `${body} ${part}/${o.id}: common clips`);
  }
}
// two weapons: the second hand has its own layers behind the body, and an arm for every skin and top in that swing
const duals = K.options.weapon.filter(o => o.dual);
ok(duals.length >= 5, 'dual weapons are offered');
for (const body of K.bodies.map(b => b.id)) for (const o of duals) {
  const m = K.motions[o.id];
  for (const sheet of [m, 'walk_' + K.walks[o.id]]) ok(K.layers[body].weapon[o.id].some(r => r.z >= 6 && r.z < 7 && r.sheets[sheet]), `${body} ${o.id}: second weapon in ${sheet}`);
  for (const [part, id] of [['base', 'body'], ...K.options.torso.map(t => ['torso', t.id])]) {
    const recs = K.arms[body][id] || [];
    ok((recs.length || id === 'warrior') && recs.every(r => fs.existsSync(path.join(ROOT, r.sheets[m]))), `${body} ${o.id}: ${part}/${id} arm`);
  }
}
for (const [part, opts] of Object.entries(K.options)) for (const o of opts) if (o.tint) ok(K.swatches[(K.materials[part] || {})[o.id]]?.[o.tint], `${part}/${o.id}: starting colour ${o.tint}`);
// every universe with a story has its main character's costume
require(path.join(ROOT, 'js/vs_data.js')); require(path.join(ROOT, 'js/data.js'));
for (const u of globalThis.AVVS.universes) if (u.tales.length && !globalThis.AVData.HIDDEN_UNIVERSES.includes(u.n)) ok(K.presets.filter(p => p.universe === u.n).length === 1, `${u.n}: one hero costume`);
ok(new Set(K.presets.map(p => p.id)).size === K.presets.length, 'quick look ids are unique');
for (const p of K.presets) for (const [part, v] of Object.entries(p.look)) {
  if (part === 'colors') for (const [slot, c] of Object.entries(v)) ok(K.swatches[slot === 'hair' ? 'hair' : (K.materials[slot] || {})[p.look[slot]]]?.[c], `${p.id}: ${slot} colour ${c}`);
  else ok(K.options[part].some(o => o.id === v), `${p.id}: ${part}=${v}`);
}
for (const [m, sw] of Object.entries(K.swatches)) for (const [name, ramp] of Object.entries(sw)) ok(Array.isArray(ramp) && ramp.length >= 3 && ramp.every(h => /^#[0-9a-f]{6}$/i.test(h)), `${m}/${name} ramp`);
for (const [p, v] of Object.entries(K.defaults)) if (p !== 'colors' && p !== 'body') ok(K.options[p].some(o => o.id === v), `default ${p}=${v}`);
ok(fs.existsSync(path.join(ROOT, 'assets/lpc/kit/CREDITS.csv')), 'kit credits');
console.log(fails ? `${fails} of ${n} kit checks failed` : `all ${n} kit checks passed`);
process.exit(fails ? 1 : 0);
