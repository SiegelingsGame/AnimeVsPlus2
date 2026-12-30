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
// builds and heights: an average one that changes nothing, whole numbers in order, and room in the frame (8 pixels all round)
for (const list of [K.builds, K.heights]) ok(list.some(x => x.id === 'average' && !x.wide?.length && !x.grow && !x.shrink) && new Set(list.map(x => x.id)).size === list.length, 'an average figure');
for (const b of K.builds) ok(b.wide.every((w, i) => w.length === 3 && w.every(Number.isInteger) && Math.max(w[1], w[2]) <= 8 && (!i || w[0] > b.wide[i - 1][0])), `build ${b.id}`);
for (const h of K.heights) ok([h.grow || [], h.shrink || []].every(r => r.length <= 8 && new Set(r).size === r.length && r.every(y => y > 34 && y < 60)), `height ${h.id}: only rows below the shoulders and above the soles`);
for (const id of ['lean', 'buff', 'chubby']) ok(K.builds.some(b => b.id === id), `build ${id}`);
for (const id of ['young', 'elder', 'zombie', 'elf', 'dwarf', 'robot']) ok(K.options.head.some(h => h.id === id), `face ${id}`);
for (const h of K.options.head) ok(!h.skin || K.swatches.body[h.skin], `${h.id}: skin ${h.skin}`);
// two weapons: one in the far hand (behind the body) and one in the near hand (in front), walking and in the combo
const { decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
// Shield colours and silhouettes follow the near hand for every alternate attack pose.
for (const { id: body } of K.bodies) for (const [weapon, motion] of [['mace', 'twirl'], ['knight', 'reverse']]) {
  const { n, f } = K.layout.attack[motion].right;
  const sheets = K.layers[body].weapon[weapon].filter(r => !r.own && r.sheets[motion])
    .map(r => decodePNG(fs.readFileSync(path.join(ROOT, r.sheets[motion]))));
  for (const [dir, row] of [['left', 0], ['right', f]]) for (let frame = 0; frame < n; frame++) {
    ok(sheets.some(img => {
      for (let y = row; y < row + f; y++) for (let x = frame * f; x < (frame + 1) * f; x++) {
        if (img.data[(y * img.w + x) * 4 + 3] > 200) return true;
      }
      return false;
    }), `${body} ${weapon}: shield visible facing ${dir} in ${motion} frame ${frame}`);
  }
}
// A held polearm extends through the front and rear grips of the standing body.
for (const { id: body } of K.bodies) for (const weapon of ['spear', 'trident', 'scythe']) {
  const walk = 'walk_' + K.walks[weapon], { f } = K.layout[walk].idle.right;
  const layers = K.layers[body].weapon[weapon];
  const sheets = layers.filter(layer => layer.sheets[walk]);
  ok(sheets.length === 1, `${body} ${weapon}: one held shaft`);
  const img = decodePNG(fs.readFileSync(path.join(ROOT, sheets[0].sheets[walk])));
  const pad = (f - 64) / 2;
  for (const dir of ['left', 'right']) {
    const right = dir === 'right';
    const alpha = (x, y) => img.data[((y + pad + (right ? f : 0)) * img.w + (right ? x : 63 - x) + pad) * 4 + 3];
    ok(alpha(21, 48) && alpha(32, 47), `${body} ${weapon} ${dir}: shaft behind and between the hands`);
    ok(!alpha(25, 48) && !alpha(39, 46), `${body} ${weapon} ${dir}: both fists in front of the shaft`);
  }
}
const duals = K.options.weapon.filter(o => o.dual);
ok(duals.length >= 5, 'dual weapons are offered');
for (const body of K.bodies.map(b => b.id)) for (const o of duals) {
  const recs = K.layers[body].weapon[o.id];
  const m = K.styles[o.id][0].motion;
  ok(K.motions[o.id] === m && recs.length === 2 && recs[0].z < 10 && recs[1].z > 100, `${body} ${o.id}: a weapon behind and one in front`);
  for (const [group, n, f] of [['walk_walk_128', 9, 128], [m, K.layout.attack[m].right.n, 128]]) for (const [h, r] of recs.entries()) {
    const img = decodePNG(fs.readFileSync(path.join(ROOT, r.sheets[group]))), rowY = group === m ? f : f * 3; // the right-facing row
    for (let i = 0; i < n; i++) {
      let px = 0; for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) if (img.data[((rowY + y) * img.w + i * f + x) * 4 + 3] > 200) px++;
      ok(px > 15, `${body} ${o.id}: ${h ? 'near' : 'far'} hand is empty in ${group} frame ${i}`);
    }
  }
}
// grips: each has its own attack, frames that exist, and weapons in view in every frame of its walk and attack
ok(new Set(K.grips.map(g => g.motion)).size === K.grips.length && K.grips.length > 1, 'each grip has its own attack');
for (const o of duals) for (const g of K.styles[o.id]) {
  const N = K.layout.attack[g.motion].right.n;
  ok([...(g.idle || []), ...(g.order || [])].every(i => i >= 0 && i < N), `${o.id} ${g.id}: frame lists`);
  for (const body of K.bodies.map(b => b.id)) {
    const F = K.layout.attack[g.motion].right.f;
    for (const [group, n, y0, f] of [['walk_walk_128' + (g.motion === 'whirl' ? '_' + g.id : ''), 9, 384, 128], [g.motion, N, F, F]]) {
      const imgs = K.layers[body].weapon[o.id].map(r => r.sheets[group] && decodePNG(fs.readFileSync(path.join(ROOT, r.sheets[group]))));
      ok(imgs.every(Boolean), `${body} ${o.id}: ${group} art`);
      for (let i = 0; i < n; i++) {
        let px = 0, edge = false;
        for (const img of imgs) if (img) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) if (img.data[((y0 + y) * img.w + i * f + x) * 4 + 3] > 200) { px++; if (g.spins && (x === 0 || x === f - 1)) edge = true; }
        ok(!edge, `${body} ${o.id}: the weapon is cut off in ${group} frame ${i}`);
        ok(px > 30, `${body} ${o.id}: no weapon in ${group} frame ${i}`);
      }
    }
  }
}
// every weapon fights two ways (owner: an alternate wielding style for all weapons), and each way has its frames
for (const o of K.options.weapon) {
  const list = K.styles[o.id] || [];
  ok(list.length >= 2 && new Set(list.map(g => g.id)).size === list.length, `${o.id}: two ways to fight`);
  for (const g of list) {
    const L = K.layout.attack[g.motion], N = L && L.right.n;
    ok(L, `${o.id} ${g.id}: attack ${g.motion}`);
    ok((g.order || []).every(i => i >= 0 && i < N) && (g.fire == null || g.fire < (g.order || []).length + N), `${o.id} ${g.id}: frame lists`);
    for (const body of K.bodies.map(b => b.id)) {
      const recs = K.layers[body].weapon[o.id] || [];
      if (o.id !== 'none') ok(recs.some(r => r.sheets[g.motion]), `${body} ${o.id} ${g.id}: weapon art for ${g.motion}`);
      // the body borrows another motion's sheets, or has its own
      ok(K.layers[body].base.body[0].sheets[g.body || g.motion], `${body} ${o.id} ${g.id}: body art`);
      if (g.walk) ok(recs.some(r => r.sheets['walk_' + K.walks[o.id] + '_' + g.id]), `${body} ${o.id} ${g.id}: walks held that way`);
    }
  }
}
for (const id of ['spear', 'trident', 'tome', 'gunsword']) ok(K.options.weapon.some(o => o.id === id), `weapon ${id}`);
ok(K.motions.none === 'box' && K.styles.none.some(g => g.motion === 'kick'), 'bare fists box, and kick as their second way');
for (const [part, opts] of Object.entries(K.options)) for (const o of opts) if (o.tint) ok(K.swatches[(K.materials[part] || {})[o.id]]?.[o.tint], `${part}/${o.id}: starting colour ${o.tint}`);
// single pieces: a part and a colour that exist, no doubles, and labels that never give a character or a show away
const swatchesOf = (part, id) => K.swatches[part === 'hair' ? 'hair' : (K.materials[part] || {})[id]];
require(path.join(ROOT, 'js/vs_data.js')); require(path.join(ROOT, 'js/data.js'));
const SETS = require('./lpc_kit.js').sets, universes = globalThis.AVVS.universes;
const names = new Set([...SETS.flatMap(s => s.label.split(' ')), ...universes.map(u => u.n)].map(x => x.toLowerCase()).filter(x => x.length > 2));
ok(!K.sets && !K.presets, 'whole outfits are not shipped to the game');
for (const [part, list] of Object.entries(K.pieces)) {
  ok(new Set(list.map(p => p.of + p.color)).size === list.length && new Set(list.map(p => p.label)).size === list.length, `${part}: no double pieces`);
  for (const p of list) {
    ok(K.options[part].some(o => o.id === p.of) && swatchesOf(part, p.of)?.[p.color], `${part} piece ${p.label}`);
    ok(![...names].some(x => ` ${p.label.toLowerCase()} `.includes(` ${x} `)), `${part} piece "${p.label}" names a character or show`);
  }
}
// every universe with a story has a set, and its coloured parts can each be picked in one tap (plain colours come from the swatches)
const PLAIN = ['black', 'charcoal', 'brown', 'gray', 'white', 'navy', 'steel', 'tan', 'dark_brown', 'chestnut'];
for (const u of universes) if (u.tales.length && !globalThis.AVData.HIDDEN_UNIVERSES.includes(u.n)) ok(SETS.filter(s => s.universe === u.n).length === 1, `${u.n}: one set`);
for (const s of SETS) for (const [part, v] of Object.entries(s.look)) {
  if (part === 'colors') for (const [slot, c] of Object.entries(v)) {
    const o = K.options[slot].find(x => x.id === s.look[slot]);
    ok(swatchesOf(slot, o.id)?.[c], `${s.label}: ${slot} colour ${c}`);
    ok(PLAIN.includes(c) || o.tint === c || (K.pieces[slot] || []).some(p => p.of === o.id && p.color === c), `${s.label}: no one-tap ${c} ${o.id}`);
  } else ok(K.options[part].some(o => o.id === v), `${s.label}: ${part}=${v}`);
}
for (const [m, sw] of Object.entries(K.swatches)) for (const [name, ramp] of Object.entries(sw)) ok(Array.isArray(ramp) && ramp.length >= 3 && ramp.every(h => /^#[0-9a-f]{6}$/i.test(h)), `${m}/${name} ramp`);
for (const [p, v] of Object.entries(K.defaults)) if (!['colors', 'body', 'build', 'height'].includes(p)) ok(K.options[p].some(o => o.id === v), `default ${p}=${v}`);
// Axe and twin axes are the mace repainted: no mace head greys left anywhere, and an axe edge in every clip that shows the weapon
for (const { id: body } of K.bodies) for (const weapon of ['axe', 'dualaxe']) {
  const sheets = [...new Set(K.layers[body].weapon[weapon].flatMap(r => Object.values(r.sheets)))];
  ok(sheets.length, `${body} ${weapon}: sheets`);
  let edge = 0;
  for (const f of sheets) {
    const img = decodePNG(fs.readFileSync(path.join(ROOT, f))); let mace = 0;
    for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3] > 200) {
      const c = img.data[i] + ',' + img.data[i + 1] + ',' + img.data[i + 2];
      if (c === '58,55,55' || c === '99,91,91') mace++;
      if (c === '244,248,252') edge++;
    }
    ok(!mace, `${f}: no mace head left (${mace} px)`);
  }
  ok(edge > 100, `${body} ${weapon}: axe edges drawn`);
}
ok(K.styles.axe.some(s => s.id === 'twirl') && K.styles.dualaxe.length === 2 && K.options.weapon.find(o => o.id === 'dualaxe').dual, 'axe twirls; twin axes have both grips');
ok(fs.existsSync(path.join(ROOT, 'assets/lpc/kit/CREDITS.csv')), 'kit credits');
console.log(fails ? `${fails} of ${n} kit checks failed` : `all ${n} kit checks passed`);
process.exit(fails ? 1 : 0);
