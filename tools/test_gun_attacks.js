#!/usr/bin/env node
/* GUN moves draw a pistol (two for a two-weapon set) and put the fighter's own weapon away while it is out
 * (js/attack_styles.js gunPose). Run: node tools/test_gun_attacks.js */
'use strict';
const assert = require('node:assert');
global.window = global;
require('../js/lpc_data.js'); require('../js/lpc_cast_data.js'); require('../js/lpc_named_data.js'); require('../js/lpc_held.js'); require('../js/lpc_sprites.js'); require('../js/attack_styles.js');
const A = global.AVAttackStyle, S = global.AVLpcData.sheets;

// every LPC fighter sheet (classes, subclasses, the cast's fighters): one pistol, its own weapon put away, 1 / 2 / 3 shots,
// aimed from the sheet's own empty-handed 'gun' row (the shoot motion built without weapon and shield)
let fighters = 0;
for (const id of Object.keys(S)) {
  const rec = S[id];
  if (!rec.clips.attack) continue; // townspeople only walk
  fighters++;
  // a fighter already holding pistols (Pistol, Twin pistols, Sword & pistol) fires them in its own attack instead
  if (['pistol', 'gunsword'].includes(rec.weapon)) { const st = A.of('lpc:' + id, 'GUN', 'basic', rec.cls); assert.ok(!st.prop && !st.holster && st.clip === 'attack', `${id}: holds a pistol but draws one`); continue; }
  // a two-weapon fighter (named characters built from builder parts, like Blades of Chaos) draws a pistol in each hand
  const guns = rec.dual ? 2 : 1;
  for (const [type, shots] of [['basic', 1], ['special', 2], ['ultimate', 3]]) {
    const st = A.of('lpc:' + id, 'GUN', type, rec.cls);
    assert.strictEqual(st.prop, 'gun', `${id} ${type}: no pistol`);
    assert.ok(st.holster, `${id} ${type}: weapon not put away`);
    assert.strictEqual(st.guns, guns, `${id}: ${st.guns} pistols`);
    assert.strictEqual(st.shots, shots * guns, `${id} ${type}: ${st.shots} shots`);
    assert.strictEqual(st.projectile && st.projectile.kind, 'bullet', `${id}: fires ${st.projectile && st.projectile.kind}`);
    assert.ok(!st.melee, `${id}: a gun attack went in`);
  }
  assert.ok(rec.clips.gun && rec.clips.gun.anim === 'shoot' && rec.clips.gun.right.n === 13 && rec.clips.gun.left.n === 13, `${id}: no 13-frame gun row`);
  const pose = A.gunPose(rec, 1, 0.5), n = rec.clips.gun.right.n, frameAt = k => A.gunPose(rec, 1, k).frame;
  assert.strictEqual(pose.clip, 'gun', `${id}: aims from ${pose.clip}`);
  // draw from standing, hold the aim, put it away to standing again
  assert.strictEqual(frameAt(0), 0, `${id}: does not start standing`);
  assert.strictEqual(frameAt(1), 0, `${id}: does not end standing`);
  assert.strictEqual(frameAt(0.5), A.GUN_POSE.gun.aim[0], `${id}: wrong aim frame`);
  for (let k = 0; k <= 1; k += 0.01) { const p = A.gunPose(rec, 1, k); assert.ok(p.frame < n && Math.min(n - 1, Math.floor(p.progress * n)) === p.frame, `${id}: frame ${p.frame} at ${k}`); }
}
assert.ok(fighters > 170, `only ${fighters} fighter sheets`);

// a two-weapon set (custom sprites record dual: true) draws two pistols and fires twice as often
const dualId = 'TEST_dual';
S[dualId] = Object.assign({}, S.SWORDSMAN_katana, { dual: true });
global.AVLpcAlias = Object.assign(global.AVLpcAlias || {}, { cu_dual: dualId });
for (const [type, shots] of [['basic', 2], ['special', 4], ['ultimate', 6]]) {
  const st = A.of('cu_dual', 'GUN', type, 'SWORDSMAN');
  assert.strictEqual(st.guns, 2); assert.strictEqual(st.shots, shots);
}
assert.strictEqual(A.gunPose(S[dualId], 2, 0.5).frame, A.GUN_POSE.gun.aim[1]);
// a sheet without a gun row aims from its spellcast row (LPC draws spells without weapons)
const old = { clips: Object.assign({}, S.FIGHTER_mace.clips, { gun: undefined }) }; delete old.clips.gun;
assert.deepStrictEqual([A.gunPose(old, 1, 0.5).clip, A.gunPose(old, 1, 0.5).frame], ['cast', A.GUN_POSE.cast.aim[0]]);
// custom sprites aim from their own empty-handed shoot row (lpc_custom.js 'gun' clip)
const custom = { custom: true, clips: { idle: S.FIGHTER_mace.clips.idle, cast: { anim: 'cast', right: { n: 7 } }, gun: { anim: 'gun', right: { n: 13 } } } };
assert.deepStrictEqual([A.gunPose(custom, 1, 0.5).clip, A.gunPose(custom, 1, 0.5).frame], ['gun', A.GUN_POSE.gun.aim[0]]);
assert.strictEqual(A.gunPose(custom, 2, 0.5).frame, A.GUN_POSE.gun.aim[1]);
// without a gun row a custom sprite's cast row may hold its weapon, so it keeps it (no pose)
assert.strictEqual(A.gunPose({ custom: true, clips: { cast: { anim: 'cast', right: { n: 7 } } } }, 1, 0.5), null);
// fighters with no LPC sheet (atlas monsters, Pokémon) still draw the pistol, over their own art
assert.strictEqual(global.AVLpc.resolve('pk_test_monster'), null);
const atlas = A.of('pk_test_monster', 'GUN', 'special', 'RANGER');
assert.ok(atlas.prop === 'gun' && !atlas.holster && atlas.guns === 1 && atlas.shots === 2);
// other elements draw no gun
for (const el of ['RANGED', 'PHYSICAL', 'FIRE']) assert.ok(!A.of('cls_RANGER', el, 'special').prop && !A.of('cls_RANGER', el, 'special').guns, el);
console.log(JSON.stringify({ sheets: Object.keys(S).length - 1, fighters }));
