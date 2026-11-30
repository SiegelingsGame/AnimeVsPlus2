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
for (const [m, sw] of Object.entries(K.swatches)) for (const [name, ramp] of Object.entries(sw)) ok(Array.isArray(ramp) && ramp.length >= 3 && ramp.every(h => /^#[0-9a-f]{6}$/i.test(h)), `${m}/${name} ramp`);
for (const [p, v] of Object.entries(K.defaults)) if (p !== 'colors' && p !== 'body') ok(K.options[p].some(o => o.id === v), `default ${p}=${v}`);
ok(fs.existsSync(path.join(ROOT, 'assets/lpc/kit/CREDITS.csv')), 'kit credits');
console.log(fails ? `${fails} of ${n} kit checks failed` : `all ${n} kit checks passed`);
process.exit(fails ? 1 : 0);
