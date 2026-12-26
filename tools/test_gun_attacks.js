#!/usr/bin/env node
/* GUN moves draw a pistol (two for a two-weapon set) and put the fighter's own weapon away while it is out
 * (js/attack_styles.js gunPose). Run: node tools/test_gun_attacks.js */
'use strict';
const assert = require('node:assert');
global.window = global;
require('../js/lpc_data.js'); require('../js/lpc_held.js'); require('../js/lpc_sprites.js'); require('../js/attack_styles.js');
const A = global.AVAttackStyle, S = global.AVLpcData.sheets;

// every LPC sheet, single weapon: one pistol, its own weapon put away, 1 / 2 / 3 shots
let bare = 0, kept = [];
for (const id of Object.keys(S)) {
  for (const [type, shots] of [['basic', 1], ['special', 2], ['ultimate', 3]]) {
    const st = A.of('lpc:' + id, 'GUN', type, S[id].cls);
    assert.strictEqual(st.prop, 'gun', `${id} ${type}: no pistol`);
    assert.ok(st.holster, `${id} ${type}: weapon not put away`);
    assert.strictEqual(st.guns, 1, `${id}: ${st.guns} pistols`);
    assert.strictEqual(st.shots, shots, `${id} ${type}: ${st.shots} shots`);
    assert.strictEqual(st.projectile && st.projectile.kind, 'bullet', `${id}: fires ${st.projectile && st.projectile.kind}`);
    assert.ok(!st.melee, `${id}: a gun attack went in`);
  }
  const rec = S[id], pose = A.gunPose(rec, 1, 0.5);
  if (!pose) { kept.push(id); assert.notStrictEqual(rec.clips.cast.anim, 'spellcast', `${id}: has empty hands but no pose`); continue; }
  bare++;
  // draw from standing, hold the aim, put it away to standing again
  const n = rec.clips[pose.clip].right.n, frameAt = k => A.gunPose(rec, 1, k).frame;
  assert.strictEqual(frameAt(0), 0, `${id}: does not start standing`);
  assert.strictEqual(frameAt(1), 0, `${id}: does not end standing`);
  assert.strictEqual(frameAt(0.5), A.GUN_POSE.cast.aim[0], `${id}: wrong aim frame`);
  for (let k = 0; k <= 1; k += 0.01) { const p = A.gunPose(rec, 1, k); assert.ok(p.frame < n && Math.min(n - 1, Math.floor(p.progress * n)) === p.frame, `${id}: frame ${p.frame} at ${k}`); }
}
// only staves and wands keep their own weapon in view: their cast row is the weapon's own casting motion, not empty hands
for (const id of kept) { const w = (A.heldOf('lpc:' + id) || {}).name; assert.strictEqual(A.FAMILY[w], 'staff', `${id} kept its ${w}`); }
assert.ok(bare > kept.length, `only ${bare} sheets put their weapon away`);

// a two-weapon set (custom sprites record dual: true) draws two pistols and fires twice as often
const dualId = 'TEST_dual';
S[dualId] = Object.assign({}, S.SWORDSMAN_katana, { dual: true });
global.AVLpcAlias = { cu_dual: dualId };
for (const [type, shots] of [['basic', 2], ['special', 4], ['ultimate', 6]]) {
  const st = A.of('cu_dual', 'GUN', type, 'SWORDSMAN');
  assert.strictEqual(st.guns, 2); assert.strictEqual(st.shots, shots);
}
assert.strictEqual(A.gunPose(S[dualId], 2, 0.5).frame, A.GUN_POSE.cast.aim[1]);
// custom sprites aim from their own empty-handed shoot row (lpc_custom.js 'gun' clip)
const custom = { custom: true, clips: { idle: S.FIGHTER_mace.clips.idle, cast: { anim: 'cast', right: { n: 7 } }, gun: { anim: 'gun', right: { n: 13 } } } };
assert.deepStrictEqual([A.gunPose(custom, 1, 0.5).clip, A.gunPose(custom, 1, 0.5).frame], ['gun', A.GUN_POSE.gun.aim[0]]);
assert.strictEqual(A.gunPose(custom, 2, 0.5).frame, A.GUN_POSE.gun.aim[1]);
// without a gun row a custom sprite's cast row may hold its weapon, so it keeps it (no pose)
assert.strictEqual(A.gunPose({ custom: true, clips: { cast: { anim: 'cast', right: { n: 7 } } } }, 1, 0.5), null);
// fighters drawn without an LPC weapon (atlas enemies) still draw the pistol, over their own art
const atlas = A.of('en_Hill Bandit', 'GUN', 'special', 'RANGER');
assert.ok(atlas.prop === 'gun' && !atlas.holster && atlas.guns === 1 && atlas.shots === 2);
// other elements draw no gun
for (const el of ['RANGED', 'PHYSICAL', 'FIRE']) assert.ok(!A.of('cls_RANGER', el, 'special').prop && !A.of('cls_RANGER', el, 'special').guns, el);
console.log(JSON.stringify({ sheets: Object.keys(S).length - 1, weaponPutAway: bare, keepWeapon: kept.length }));
