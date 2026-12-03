/*
 * PixelForge specs for ANIME VS+ battle effects: every element (hit / ultimate / projectile),
 * every enhancer and every universe trait. Pure data (helpers only build spec objects), baked by
 * tools/build_pfx.js into assets/pfx/*.png + js/pfx_data.js. Edit a spec here, or design it in
 * pixelforge/index.html and paste the exported spec back in.
 *
 * Ids: pf/<element>-hit|ult|proj|special|cast, pf/enh-<enhancer>, pf/trait-<slug>, pf/ev-<event>,
 * pf/st-<status loop>, pf/af-<after-effect>, pf/gun-cast[-ult].
 * Canvas conventions (world scale is FX.scale = 0.048 units per pixel, a fighter is ~36 px tall):
 *   hit 64x64, pivot centre (chest); ground effects pivot at their base and set ground: true;
 *   projectiles point right with the pivot on the head, and loop; ultimates/traits are 80-112 px.
 * Godot: these specs are only a build input; the port imports the baked sheets as SpriteFrames.
 */
'use strict';

// Element ramps, dark -> bright, built around each element's colour in js/data.js ELEMENTS.
const R = {
  PHYSICAL: ['#3a2414', '#7a4f2a', '#b9824a', '#d9a066', '#f3d2a2', '#fff4e0'],
  FIRE: 'fire', ICE: 'ice', WATER: 'water', EARTH: 'earth', ELECTRIC: 'electric', WIND: 'wind', PSYCHIC: 'psychic', POISON: 'poison', BLEED: 'blood', LIGHT: 'light', GUN: 'metal',
  DEATH: ['#121218', '#2e2e3a', '#55556a', '#7a7a8c', '#b8b8c8', '#e8f0e0'],
  LIFE: ['#3d0a1e', '#8a1c48', '#d83f7a', '#ff6fa5', '#ffc2d9', '#fff0f6'],
  DARK: ['#07040f', '#1d1436', '#3a2c66', '#5b4b8a', '#9a86d6', '#e0d6ff'],
  ROT: ['#1c180a', '#423a1a', '#6e6230', '#9a8a4a', '#cfc27a', '#efe8b0'],
  RANGED: ['#2e2614', '#5e5232', '#8f8258', '#c2b280', '#ece2bc', '#ffffff'],
  NATURE: ['#0e2a10', '#1f5a22', '#38873a', '#4caf50', '#9be37a', '#e2ffc8'],
  SLEEP: ['#141a3d', '#2c3a8a', '#5a6fd6', '#8ea6ff', '#d0dbff', '#ffffff'],
  SWORD: ['#1e232a', '#5b6470', '#a6aeb8', '#e0e0e0', '#ffffff'],
  GRAVITY: ['#0a0620', '#231a5c', '#4a3aa8', '#6f5bd6', '#b3a6ff', '#ece8ff'],
  TIME: ['#2a1e08', '#6b5020', '#b0903e', '#e6c36a', '#fff0c0', '#ffffff'],
  ENERGY: ['#04202a', '#0a5a70', '#18a8c8', '#3be8ff', '#c8fbff', '#ffffff'],
  RECKLESS: ['#3a1600', '#8a3a00', '#d86a08', '#ff9f1c', '#ffd890', '#fff6e0'],
  DRACONIC: ['#2a0414', '#7a0a3a', '#d01a5c', '#ff3d7f', '#ffa8c8', '#fff0f6'],
  MANA: ['#08103a', '#16308f', '#2a62e6', '#3fa0ff', '#8fe6ff', '#f2fcff'],
  GOLD: 'gold', SMOKE: 'smoke', WHITE: 'white', HEAL: 'heal', ARCANE: 'arcane', BLOOD: 'blood', METAL: 'metal'
};
const OUT = [{ type: 'outline', color: '#120a1a' }];
const k = (pairs, ease) => ({ keys: pairs, ease });
const ft = (from, to, ease, start, end) => ({ from, to, ease, start, end });

// Clip builders. Each returns a full spec; `extra` layers are appended so variants stay short.
function clip(w, h, frames, fps, seed, layers, o = {}) {
  return Object.assign({ w, h, frames, fps, seed, layers, post: o.post || OUT, pivot: o.pivot || [w / 2, h / 2] }, o.loop ? { loop: true } : {}, o.ground ? { ground: true } : {});
}
const burst = (r, x = 32, y = 32, n = 8, len = 20, w = 3, o = {}) => Object.assign({ type: 'rays', x, y, count: n, length: k([[0, 3], [0.3, len], [1, len + 2]], 'outQuad'), inner: k([[0, 0], [0.45, 3], [1, len]]), width: w, variance: 0.4, ramp: r }, o);
const ring = (r, x = 32, y = 32, R0 = 2, R1 = 24, sq = 1, o = {}) => Object.assign({ type: 'ring', x, y, radius: ft(R0, R1, 'outCubic'), thickness: ft(3, 0.5), squash: sq, ramp: r }, o);
const sparks = (r, x = 32, y = 32, n = 14, sp = 70, o = {}) => Object.assign({ type: 'particles', x, y, count: n, spawn: 0.08, life: 0.75, speed: sp, size: 1, shape: 'spark', ramp: r }, o);
const icon = (r, ic, o = {}) => Object.assign({ type: 'icon', icon: ic, ramp: r, x: 32, y: 30, scale: 2, dither: 0, cut: 0.05 }, o);
const ups = (r, ic = 'up', o = {}) => icon(r, ic, Object.assign({ count: 3, spacing: 12, stagger: 0.12, y: 40, rise: ft(0, -22, 'outQuad'), scale: 1, arc: 12 }, o));
const aura = (r, o = {}) => Object.assign({ type: 'flame', x: 32, y: 60, width: 14, height: k([[0, 0], [0.2, 44], [0.8, 46], [1, 0]], 'outQuad'), taper: 0.5, ramp: r, turbulence: 1, gain: 0.85 }, o);
const pillar = (r, o = {}) => Object.assign({ type: 'flame', mode: 'pillar', x: 32, y: 60, width: 9, height: k([[0, 0], [0.2, 64], [0.8, 64], [1, 0]]), scroll: -4, ramp: r }, o);
const puff = (r, o = {}) => Object.assign({ type: 'cloud', x: 32, y: 34, count: 9, radius: ft(3, 8, 'outCubic'), spread: ft(2, 12, 'outCubic'), ramp: r }, o);
const sigil = (r, o = {}) => Object.assign({ type: 'circle', x: 32, y: 58, radius: ft(0, 24, 'outBack', 0, 0.25), rings: 2, runes: 14, star: 5, starStep: 2, squash: 0.32, ramp: r }, o);
const slash = (r, o = {}) => Object.assign({ type: 'slash', x: 32, y: 34, radius: 22, angle: -40, arc: 180, thickness: 8, squash: 0.6, tilt: -20, progress: ft(0, 1.7, 'outCubic'), trail: 0.7, ramp: r }, o);
const projOrb = (r, seed, o = {}) => clip(48, 24, 8, 16, seed, [
  { type: 'orb', x0: 40, y0: 12, x1: 40, y1: 12, travel: 0, radius: o.radius || 4, tail: 0, boil: 0.45, ramp: r },
  { type: 'particles', x: 38, y: 12, count: 22, spawn: 1, life: 0.35, angle: 180, spread: 26, speed: 70, drag: 0, size: o.size || 1.6, sizeEnd: 0.3, ramp: r, areaY: 2 }
].concat(o.extra || []), { loop: true, pivot: [42, 12] });

const S = {};

// ── Elements ──────────────────────────────────────────────────────────────
S['pf/physical-hit'] = clip(64, 64, 10, 16, 101, [burst(R.PHYSICAL, 32, 32, 7, 18, 3.5), ring(R.WHITE, 32, 32, 2, 16, 1, { end: 0.6 }), icon(R.PHYSICAL, 'fist', { scale: 2, rise: 0, fade: 0.5, pop: 0.2 }), sparks(R.PHYSICAL, 32, 32, 10, 60, { shape: 'square' })]);
S['pf/physical-ult'] = clip(96, 64, 16, 16, 102, [ring(R.PHYSICAL, 48, 56, 4, 44, 0.3), burst(R.PHYSICAL, 48, 40, 10, 34, 5), puff(R.SMOKE, { x: 48, y: 54, count: 14, spread: ft(4, 36), squash: 0.25, radius: ft(3, 7) }), { type: 'shards', x: 48, y: 54, count: 14, angle: -90, spread: 150, speed: 110, gravity: 220, size: 2, shape: 'rock', ramp: R.PHYSICAL }], { pivot: [48, 56], ground: true });

S['pf/fire-hit'] = clip(64, 64, 14, 16, 111, [puff(R.FIRE, { bright: ft(1.4, 0.5), dissolve: k([[0, 0], [0.5, 0.15], [1, 1]], 'inQuad') }), ring(R.GOLD, 32, 34, 2, 22, 0.8, { end: 0.55 }), { type: 'particles', x: 32, y: 34, count: 26, spawn: 0.3, life: 0.6, angle: -90, spread: 240, speed: 45, gravity: -40, size: 1.4, sizeEnd: 0.3, ramp: R.FIRE, areaX: 8, areaY: 6 }]);
S['pf/fire-ult'] = clip(64, 96, 18, 14, 112, [sigil(R.FIRE, { x: 32, y: 90, radius: ft(0, 24, 'outBack', 0, 0.2), star: 0, rings: 1 }), aura(R.FIRE, { x: 32, y: 90, width: 16, height: k([[0, 0], [0.2, 84], [0.8, 88], [1, 0]], 'outQuad'), taper: 0.55, gain: 1 }), { type: 'particles', x: 32, y: 86, count: 44, spawn: 0.8, life: 0.4, angle: -90, spread: 30, speed: 160, size: 1, ramp: R.GOLD, areaX: 10 }], { pivot: [32, 90], ground: true });
S['pf/fire-proj'] = projOrb(R.FIRE, 113, { radius: 4.5 });

S['pf/ice-hit'] = clip(64, 64, 14, 16, 121, [ring(R.ICE, 32, 32, 2, 24, 0.7, { end: 0.6 }), { type: 'shards', x: 32, y: 32, count: 12, speed: 100, size: 3, shape: 'diamond', gravity: 40, ramp: R.ICE }, burst(R.WHITE, 32, 32, 4, 12, 2)]);
S['pf/ice-ult'] = clip(96, 64, 18, 14, 122, [sigil(R.ICE, { x: 48, y: 52, radius: ft(0, 40, 'outBack', 0, 0.25), star: 6, runes: 18 }), { type: 'spikes', x: 14, y: 54, count: 7, spacing: 11.5, height: 30, width: 4, ramp: R.ICE, stagger: 0.05 }, { type: 'particles', x: 48, y: 40, count: 30, spawn: 0.6, life: 0.6, angle: -90, spread: 120, speed: 30, size: 0.8, ramp: R.WHITE, areaX: 36, areaY: 8 }], { pivot: [48, 54], ground: true });
S['pf/ice-proj'] = clip(48, 24, 6, 16, 123, [
  { type: 'beam', x0: 6, y0: 12, x1: 44, y1: 12, width: 2.5, extend: 1, wobble: 0.1, ramp: R.ICE },
  { type: 'icon', icon: 'arrow', x: 40, y: 13, scale: 1, rise: 0, pop: 0, fade: 1, ramp: R.ICE, dither: 0 },
  { type: 'particles', x: 10, y: 12, count: 10, spawn: 1, life: 0.4, angle: 180, spread: 40, speed: 30, size: 0.8, shape: 'square', ramp: R.WHITE }
], { loop: true, pivot: [44, 12] });

S['pf/water-hit'] = clip(64, 64, 14, 16, 131, [ring(R.WATER, 32, 46, 2, 26, 0.32), { type: 'particles', x: 32, y: 44, count: 36, spawn: 0.1, life: 0.9, angle: -90, spread: 110, speed: 110, gravity: 260, drag: 0.5, size: 1.6, sizeEnd: 0.8, ramp: R.WATER, hard: 1 }, pillar(R.WATER, { y: 46, width: 7, height: k([[0, 0], [0.25, 24], [0.6, 16], [1, 0]]), end: 0.8 })], { pivot: [32, 46] });
S['pf/water-ult'] = clip(96, 80, 18, 14, 132, [
  { type: 'slash', x: 52, y: 54, radius: 26, angle: -150, arc: 230, thickness: 14, squash: 1, flip: 'cw', progress: ft(0, 1.95, 'outCubic'), trail: 0.85, inner: 0.2, ramp: R.WATER },
  { type: 'slash', start: 0.1, x: 52, y: 56, radius: 18, angle: -150, arc: 200, thickness: 8, squash: 1, progress: ft(0, 1.9, 'outCubic'), trail: 0.8, ramp: R.ICE },
  ring(R.WATER, 52, 74, 4, 40, 0.25), { type: 'particles', start: 0.3, x: 66, y: 44, count: 40, spawn: 0.4, life: 0.7, angle: -60, spread: 120, speed: 90, gravity: 200, size: 1.4, ramp: R.WATER }
], { pivot: [52, 74], ground: true });
S['pf/water-proj'] = projOrb(R.WATER, 133, { radius: 4, extra: [{ type: 'ring', x: 40, y: 12, radius: 6, thickness: 0.6, breakup: 0.6, ramp: R.ICE }] });

S['pf/earth-hit'] = clip(64, 64, 14, 14, 141, [{ type: 'spikes', x: 18, y: 56, count: 3, spacing: 14, height: 30, width: 6, ramp: R.EARTH, stagger: 0.08 }, { type: 'shards', x: 32, y: 54, count: 10, angle: -90, spread: 140, speed: 80, size: 1.8, shape: 'rock', gravity: 200, ramp: R.EARTH }, puff(R.SMOKE, { y: 54, squash: 0.3, count: 8, spread: ft(4, 22) })], { pivot: [32, 56], ground: true });
S['pf/earth-ult'] = clip(112, 64, 18, 14, 142, [{ type: 'spikes', x: 10, y: 56, count: 9, spacing: 11.5, height: 40, width: 6, ramp: R.EARTH, stagger: 0.05 }, ring(R.EARTH, 56, 58, 4, 54, 0.22), puff(R.SMOKE, { x: 56, y: 54, count: 16, spread: ft(8, 50), squash: 0.2, radius: ft(2, 6) }), { type: 'shards', x: 56, y: 54, count: 16, angle: -90, spread: 150, speed: 120, size: 2, shape: 'rock', gravity: 240, ramp: R.EARTH }], { pivot: [56, 58], ground: true });

S['pf/electric-hit'] = clip(64, 64, 12, 16, 151, [{ type: 'bolt', x0: 14, y0: 10, x1: 34, y1: 34, depth: 4, jag: 0.5, branches: 2, ramp: R.ELECTRIC, regen: 2, end: 0.7 }, { type: 'bolt', start: 0.15, x0: 54, y0: 16, x1: 32, y1: 34, depth: 4, jag: 0.5, branches: 1, ramp: R.ELECTRIC, regen: 2, end: 0.8 }, burst(R.ELECTRIC, 32, 34, 6, 14, 2), sparks(R.ELECTRIC, 32, 34, 14, 80)]);
S['pf/electric-ult'] = clip(56, 112, 14, 16, 152, [{ type: 'bolt', x0: 26, y0: 0, x1: 28, y1: 104, depth: 6, jag: 0.4, branches: 5, width: 1.5, ramp: R.ELECTRIC, regen: 2 }, ring(R.ELECTRIC, 28, 104, 2, 24, 0.3, { start: 0.1, end: 0.7 }), sparks(R.ELECTRIC, 28, 102, 20, 80, { start: 0.1, angle: -90, spread: 160, gravity: 120, spawn: 0.3 }), puff(R.SMOKE, { x: 28, y: 102, squash: 0.3, count: 8, spread: ft(4, 20), start: 0.2 })], { pivot: [28, 104], ground: true });

S['pf/wind-hit'] = clip(64, 64, 14, 16, 161, [slash(R.WIND, { arc: 340, radius: 20, squash: 0.45, tilt: 0, angle: 90, thickness: 5 }), slash(R.WHITE, { start: 0.12, arc: 300, radius: 13, squash: 0.45, tilt: 0, angle: 270, thickness: 3, flip: 'ccw' }), { type: 'particles', x: 32, y: 34, count: 24, spawn: 0.5, life: 0.5, spread: 360, speed: 70, size: 1, shape: 'streak', streak: 2, swirl: 5, ramp: R.WIND }]);
S['pf/wind-ult'] = clip(64, 96, 18, 14, 162, [{ type: 'tornado', x: 32, y: 90, height: k([[0, 0], [0.2, 84], [0.85, 86], [1, 0]]), baseWidth: 3, topWidth: 22, bands: 12, ramp: R.WIND }, { type: 'particles', x: 32, y: 70, count: 30, spawn: 1, life: 0.4, angle: -90, spread: 360, speed: 50, swirl: 10, size: 1.2, shape: 'square', ramp: R.EARTH, areaX: 12, areaY: 20 }], { pivot: [32, 90], ground: true });

S['pf/psychic-hit'] = clip(64, 64, 14, 14, 171, [0, 1, 2].map(i => ring(R.PSYCHIC, 32, 32, 2, 26, 1, { start: i * 0.16, end: Math.min(1, i * 0.16 + 0.6), breakup: 0.5, thickness: ft(2.5, 1) })).concat([icon(R.PSYCHIC, 'eye', { scale: 2, rise: 0, fade: 0.6 })]));
S['pf/psychic-ult'] = clip(80, 80, 18, 14, 172, [{ type: 'vortex', x: 40, y: 40, radius: k([[0, 0], [0.25, 34], [0.85, 34], [1, 0]], 'outQuad'), arms: 3, twist: 3, spin: -720, ramp: R.PSYCHIC }, ring(R.PSYCHIC, 40, 40, 4, 38, 1, { breakup: 0.6, start: 0.3 }), icon(R.WHITE, 'eye', { x: 40, y: 40, scale: 3, rise: 0, start: 0.2, fade: 0.7 })]);
S['pf/psychic-proj'] = projOrb(R.PSYCHIC, 173, { radius: 3.5, size: 1.2, extra: [{ type: 'vortex', x: 40, y: 12, radius: 7, arms: 2, twist: 2, spin: 720, ramp: R.PSYCHIC, gain: 0.7 }] });

S['pf/death-hit'] = clip(64, 64, 16, 14, 181, [puff(R.DEATH, { dissolve: k([[0, 0], [0.4, 0.2], [1, 1]]) }), icon(R.DEATH, 'skull', { scale: 2, y: 30, rise: ft(0, -16, 'outQuad'), fade: 0.6 }), { type: 'particles', x: 32, y: 36, count: 16, spawn: 0.6, life: 0.6, angle: -90, spread: 50, speed: 40, size: 1.4, ramp: R.DEATH }]);
S['pf/death-ult'] = clip(96, 80, 20, 14, 182, [{ type: 'vortex', x: 48, y: 44, radius: k([[0, 0], [0.25, 34], [0.85, 34], [1, 0]]), arms: 5, twist: 4, hole: 0.2, ramp: R.DEATH }, icon(R.DEATH, 'skull', { x: 48, y: 44, count: 3, spacing: 22, stagger: 0.12, scale: 2, rise: ft(0, -28, 'outQuad'), arc: -18 }), burst(R.DEATH, 48, 44, 12, 40, 3)]);

S['pf/life-hit'] = clip(64, 64, 16, 14, 191, [{ type: 'particles', x: 32, y: 34, count: 30, spawn: 0.5, life: 0.5, speed: -50, areaX: 22, areaY: 22, drag: 0, size: 1.2, ramp: R.LIFE }, icon(R.LIFE, 'heart', { scale: 1, count: 3, spacing: 12, stagger: 0.12, rise: ft(0, -24), y: 34, arc: 10 }), ring(R.LIFE, 32, 34, 24, 2, 1, { thickness: ft(0.5, 2.5) })]);
S['pf/life-ult'] = clip(64, 96, 18, 14, 192, [pillar(R.LIFE, { y: 90, width: 10, height: k([[0, 0], [0.2, 88], [0.8, 88], [1, 0]]) }), ups(R.LIFE, 'heart', { count: 2, spacing: 24, scale: 2, y: 56, rise: ft(0, -26), start: 0.15, arc: 0 }), ring(R.LIFE, 32, 90, 2, 26, 0.3)], { pivot: [32, 90], ground: true });

S['pf/light-hit'] = clip(64, 64, 12, 16, 201, [burst(R.LIGHT, 32, 32, 8, 22, 4), ring(R.WHITE, 32, 32, 1, 20, 1, { end: 0.6, thickness: ft(1.5, 0.3) }), sparks(R.GOLD, 32, 32, 12, 70)]);
S['pf/light-ult'] = clip(48, 112, 18, 14, 202, [sigil(R.LIGHT, { x: 24, y: 104, radius: ft(0, 20, 'outBack', 0, 0.25), star: 6 }), pillar(R.LIGHT, { x: 24, y: 104, width: 10, height: k([[0, 0], [0.2, 112], [0.8, 112], [1, 0]]), start: 0.12 }), { type: 'particles', start: 0.2, x: 24, y: 96, count: 30, spawn: 0.8, life: 0.5, angle: -90, spread: 10, speed: 90, size: 0.8, shape: 'square', ramp: R.WHITE, areaX: 10 }], { pivot: [24, 104], ground: true });
S['pf/light-proj'] = projOrb(R.LIGHT, 203, { radius: 3.5, extra: [burst(R.WHITE, 40, 12, 4, 7, 1.5)] });

S['pf/dark-hit'] = clip(64, 64, 16, 14, 211, [0, 1, 2].map(i => ({ type: 'bolt', start: i * 0.1, x0: 16 + i * 16, y0: 62, x1: 26 + i * 6, y1: 22 + i * 4, depth: 4, jag: 0.6, branches: 0, width: 2, glow: 1.5, regen: 4, ramp: R.DARK, bright: k([[0, 1], [0.7, 1], [1, 0]]), extend: ft(0, 1, 'outQuad', 0, 0.35) })).concat([puff(R.DARK, { y: 50, squash: 0.4 })]), { pivot: [32, 56], ground: true });
S['pf/dark-ult'] = clip(96, 96, 20, 14, 212, [{ type: 'vortex', x: 48, y: 48, radius: k([[0, 0], [0.25, 40], [0.85, 40], [1, 0]], 'outQuad'), arms: 4, twist: 4, hole: 0.18, ramp: R.DARK }, { type: 'particles', x: 48, y: 48, count: 40, spawn: 0.8, life: 0.4, spread: 360, speed: -70, areaX: 40, areaY: 40, drag: 0, size: 1, shape: 'streak', ramp: R.PSYCHIC }]);
S['pf/dark-proj'] = projOrb(R.DARK, 213, { radius: 4.5, size: 2 });

S['pf/rot-hit'] = clip(64, 64, 16, 12, 221, [puff(R.ROT, { dissolve: k([[0, 0], [0.5, 0.25], [1, 1]]), bright: 0.9 }), { type: 'particles', x: 32, y: 36, count: 18, spawn: 0.7, life: 0.6, angle: 90, spread: 30, speed: 10, gravity: 120, size: 1.2, ramp: R.ROT, areaX: 12, hard: 1 }, icon(R.ROT, 'skull', { scale: 1, y: 26, rise: ft(0, -12), start: 0.2 })]);
S['pf/rot-ult'] = clip(96, 64, 18, 12, 222, [puff(R.ROT, { x: 48, y: 52, count: 16, radius: ft(4, 10), spread: ft(6, 34), squash: 0.25, dissolve: k([[0, 0], [0.7, 0.2], [1, 1]]), rise: 0 }), { type: 'flame', mode: 'smoke', x: 48, y: 54, width: 22, height: k([[0, 0], [0.3, 40], [1, 46]]), ramp: R.ROT, gain: 0.7 }, { type: 'particles', x: 48, y: 52, count: 20, spawn: 1, life: 0.5, angle: -90, spread: 30, speed: 30, size: 1.6, sizeEnd: 2, ramp: R.ROT, areaX: 30, hard: 1 }], { pivot: [48, 54], ground: true });

S['pf/poison-hit'] = clip(64, 64, 16, 12, 231, [puff(R.POISON, { bright: 0.95, dissolve: k([[0, 0], [0.6, 0.2], [1, 1]]) }), { type: 'particles', x: 32, y: 40, count: 16, spawn: 0.8, life: 0.5, angle: -90, spread: 40, speed: 30, size: 1.2, sizeEnd: 1.8, ramp: R.POISON, areaX: 14, hard: 1 }, icon(R.POISON, 'drop', { scale: 1, count: 2, spacing: 18, stagger: 0.15, y: 26, rise: ft(0, -10) })]);
S['pf/poison-ult'] = clip(96, 64, 18, 12, 232, [puff(R.POISON, { x: 48, y: 46, count: 16, radius: ft(4, 11), spread: ft(4, 34), squash: 0.5, dissolve: k([[0, 0], [0.8, 0.25], [1, 1]]) }), { type: 'particles', x: 48, y: 54, count: 30, spawn: 1, life: 0.5, angle: -90, spread: 40, speed: 40, size: 1.4, sizeEnd: 2, ramp: R.POISON, areaX: 34, hard: 1 }, icon(R.POISON, 'skull', { x: 48, y: 30, scale: 2, rise: ft(0, -10), start: 0.2 })], { pivot: [48, 54], ground: true });

S['pf/ranged-hit'] = clip(48, 48, 9, 16, 241, [burst(R.RANGED, 24, 24, 6, 12, 2), sparks(R.RANGED, 24, 24, 10, 50, { shape: 'square' }), ring(R.WHITE, 24, 24, 1, 12, 1, { end: 0.5 })]);
S['pf/ranged-ult'] = clip(80, 96, 18, 16, 242, [{ type: 'particles', x: 40, y: -8, count: 36, spawn: 0.6, life: 0.35, angle: 95, spread: 8, speed: 300, drag: 0, size: 2, shape: 'spark', streak: 4, ramp: R.SWORD, areaX: 28 }, { type: 'particles', start: 0.25, x: 40, y: 88, count: 26, spawn: 0.6, life: 0.4, angle: -90, spread: 140, speed: 40, gravity: 100, size: 1, shape: 'square', ramp: R.SMOKE, areaX: 28 }, ring(R.RANGED, 40, 88, 4, 34, 0.25, { start: 0.25 })], { pivot: [40, 88], ground: true });
S['pf/ranged-proj'] = clip(48, 16, 4, 16, 243, [
  { type: 'beam', x0: 6, y0: 8, x1: 42, y1: 8, width: 0.9, extend: 1, wobble: 0, core: 1, ramp: R.RANGED, dither: 0 },
  { type: 'icon', icon: 'arrow', x: 41, y: 9, scale: 1, rise: 0, pop: 0, fade: 1, ramp: R.SWORD, dither: 0 },
  { type: 'shards', x: 8, y: 8, count: 2, speed: 0, size: 2.5, spin: 0, angle: 180, spread: 0, shape: 'tri', ramp: R.BLOOD, life: 1 }
], { loop: true, pivot: [44, 8] });

S['pf/gun-hit'] = clip(48, 48, 8, 16, 251, [burst(R.GOLD, 24, 24, 5, 10, 2), sparks(R.GUN, 24, 24, 12, 90, { shape: 'spark', gravity: 120 }), puff(R.SMOKE, { x: 24, y: 24, count: 5, radius: ft(2, 4), spread: ft(1, 6), start: 0.2 })]);
S['pf/gun-ult'] = clip(64, 64, 16, 16, 252, [0, 1, 2, 3].map(i => burst(R.GOLD, [20, 42, 30, 46][i], [24, 30, 42, 18][i], 5, 10, 2)).map((L, i) => Object.assign(L, { start: i * 0.15, end: Math.min(1, i * 0.15 + 0.4) })).concat([sparks(R.GUN, 32, 32, 30, 90, { spawn: 0.6, gravity: 140 }), puff(R.SMOKE, { start: 0.4, count: 7 })]));
// A compact bullet, not the full-width tracer that used to span most of a fighter.
S['pf/gun-proj'] = clip(16, 8, 4, 16, 253, [
  { type: 'beam', x0: 4, y0: 4, x1: 13, y1: 4, width: 1.25, extend: 1, wobble: 0, core: 0.9, ramp: R.GUN, dither: 0 },
  { type: 'beam', x0: 10, y0: 3, x1: 14, y1: 3, width: 0.6, extend: 1, wobble: 0, core: 1, ramp: R.GOLD, dither: 0 }
], { loop: true, pivot: [13, 4] });

S['pf/nature-hit'] = clip(64, 64, 14, 14, 261, [{ type: 'spikes', x: 14, y: 56, count: 4, spacing: 12, height: 26, width: 3, lean: 0.8, ramp: R.NATURE, stagger: 0.06 }, icon(R.NATURE, 'leaf', { scale: 1, count: 3, spacing: 14, stagger: 0.1, y: 36, rise: ft(0, -18), arc: 14 }), { type: 'particles', x: 32, y: 50, count: 14, spawn: 0.5, life: 0.6, angle: -90, spread: 120, speed: 50, gravity: 40, size: 1.2, shape: 'square', ramp: R.NATURE }], { pivot: [32, 56], ground: true });
S['pf/nature-ult'] = clip(96, 80, 18, 14, 262, [0, 1, 2, 3, 4].map(i => ({ type: 'bolt', start: i * 0.06, x0: 20 + i * 14, y0: 76, x1: 30 + i * 9, y1: 22 + (i % 2) * 10, depth: 4, jag: 0.5, branches: 2, width: 2, glow: 0.5, regen: 30, ramp: R.NATURE, bright: k([[0, 1], [0.75, 1], [1, 0]]), extend: ft(0, 1, 'outQuad', 0, 0.35) })).concat([icon(R.NATURE, 'leaf', { x: 48, y: 30, count: 4, spacing: 16, stagger: 0.08, scale: 1, rise: ft(0, -20), start: 0.3 }), ring(R.HEAL, 48, 76, 4, 40, 0.25)]), { pivot: [48, 76], ground: true });

S['pf/sleep-hit'] = clip(64, 64, 18, 10, 271, [icon(R.SLEEP, 'z', { count: 3, spacing: 10, stagger: 0.18, scale: 1, y: 36, x: 28, rise: ft(0, -24, 'outQuad'), arc: -20 }), ring(R.SLEEP, 32, 36, 2, 20, 0.8, { breakup: 0.7, end: 0.7 }), puff(R.SLEEP, { count: 6, radius: ft(2, 5), spread: ft(2, 10), bright: 0.6, dissolve: k([[0, 0.2], [1, 1]]) })]);
S['pf/sleep-ult'] = clip(80, 80, 20, 10, 272, [icon(R.SLEEP, 'moon', { x: 40, y: 30, scale: 3, rise: 0, fade: 0.8 }), icon(R.WHITE, 'z', { x: 52, y: 44, count: 3, spacing: 9, stagger: 0.15, scale: 1, rise: ft(0, -26), arc: -24, start: 0.15 }), puff(R.SLEEP, { x: 40, y: 56, count: 12, spread: ft(6, 26), radius: ft(3, 8), squash: 0.4, bright: 0.7 }), { type: 'particles', x: 40, y: 40, count: 20, spawn: 1, life: 0.6, speed: 12, size: 0.8, shape: 'square', ramp: R.WHITE, areaX: 30, areaY: 26 }]);

S['pf/bleed-hit'] = clip(64, 64, 12, 16, 281, [0, 1, 2].map(i => ({ type: 'slash', start: i * 0.06, x: 22 + i * 7, y: 46 - i * 2, radius: 28, angle: -120, arc: 85, thickness: 4.5, squash: 1, tilt: 0, ramp: R.BLEED, progress: ft(0, 1.5, 'outQuad'), trail: 0.7 })).concat([{ type: 'particles', start: 0.2, x: 34, y: 30, count: 16, spawn: 0.2, life: 0.8, angle: 30, spread: 90, speed: 40, gravity: 160, size: 1.2, ramp: R.BLEED, hard: 1 }]));
S['pf/bleed-ult'] = clip(80, 80, 16, 16, 282, [slash(R.BLEED, { x: 40, y: 40, radius: 32, angle: -90, arc: 110, thickness: 12, squash: 0.4, tilt: 45, trail: 0.8 }), slash(R.BLEED, { start: 0.15, x: 40, y: 40, radius: 32, angle: -90, arc: 110, thickness: 12, squash: 0.4, tilt: -45, trail: 0.8, flip: 'ccw' }), { type: 'particles', start: 0.25, x: 40, y: 40, count: 34, spawn: 0.15, life: 0.8, spread: 360, speed: 70, gravity: 140, size: 1.4, ramp: R.BLEED, hard: 1 }, burst(R.WHITE, 40, 40, 4, 22, 2)]);

S['pf/sword-hit'] = clip(64, 64, 12, 16, 291, [slash(R.SWORD, { radius: 25, arc: 190, thickness: 9 }), sparks(R.GOLD, 46, 22, 8, 50, { start: 0.15, end: 0.8, angle: -30, spread: 120 })]);
S['pf/sword-special'] = clip(64, 64, 14, 16, 292, [slash(R.SWORD, { radius: 24, arc: 170, thickness: 8 }), slash(R.SWORD, { start: 0.18, radius: 20, angle: 150, arc: 160, thickness: 7, flip: 'ccw' }), sparks(R.WHITE, 32, 32, 12, 70, { start: 0.2 })]);
S['pf/sword-ult'] = clip(80, 80, 16, 16, 293, [slash(R.SWORD, { x: 40, y: 42, radius: 30, angle: 90, arc: 360, thickness: 7, squash: 0.45, tilt: 0, trail: 0.75 }), slash(R.WHITE, { start: 0.2, x: 40, y: 42, radius: 22, angle: 270, arc: 340, thickness: 4, squash: 0.45, tilt: 0, flip: 'ccw' }), burst(R.SWORD, 40, 42, 10, 34, 2.5), { type: 'particles', x: 40, y: 42, count: 26, spawn: 0.5, life: 0.5, spread: 360, speed: 90, size: 1, shape: 'streak', streak: 2, ramp: R.SWORD, swirl: 4 }]);

S['pf/gravity-hit'] = clip(64, 64, 14, 14, 301, [ring(R.GRAVITY, 32, 32, 26, 1, 1, { thickness: ft(1, 4), radius: ft(26, 1, 'inCubic') }), { type: 'particles', x: 32, y: 32, count: 30, spawn: 0.6, life: 0.4, speed: -80, areaX: 26, areaY: 26, drag: 0, size: 1, shape: 'streak', ramp: R.GRAVITY }, burst(R.GRAVITY, 32, 32, 8, 18, 3)]);
S['pf/gravity-ult'] = clip(96, 96, 20, 14, 302, [{ type: 'vortex', x: 48, y: 48, radius: k([[0, 0], [0.25, 42], [0.85, 42], [1, 0]], 'outQuad'), arms: 6, twist: 5, hole: 0.24, sharp: 4, ramp: R.GRAVITY }, ring(R.GRAVITY, 48, 48, 44, 10, 1, { breakup: 0.5 }), { type: 'shards', x: 48, y: 48, count: 12, speed: -40, size: 2, shape: 'rock', gravity: 0, ramp: R.EARTH, life: 1 }]);

S['pf/time-hit'] = clip(64, 64, 16, 14, 311, [{ type: 'circle', x: 32, y: 32, radius: ft(0, 24, 'outBack', 0, 0.3), rings: 2, runes: 12, star: 0, spin: -180, squash: 1, ramp: R.TIME }, { type: 'rays', x: 32, y: 32, count: 2, length: k([[0, 4], [1, 18]]), inner: 0, width: 2, variance: 0, rotate: -90, spin: 720, ramp: R.TIME }, icon(R.WHITE, 'hourglass', { scale: 1, y: 32, rise: 0, fade: 0.8, start: 0.2 })]);
S['pf/time-ult'] = clip(96, 96, 20, 12, 312, [{ type: 'circle', x: 48, y: 48, radius: ft(0, 42, 'outBack', 0, 0.3), rings: 3, runes: 24, star: 12, starStep: 5, spin: -120, squash: 1, ramp: R.TIME }, { type: 'rays', x: 48, y: 48, count: 2, length: k([[0, 6], [1, 34]]), inner: 0, width: 3, variance: 0, rotate: -90, spin: 1080, ramp: R.WHITE }, icon(R.TIME, 'hourglass', { x: 48, y: 48, scale: 3, rise: 0, fade: 0.8, start: 0.15 })]);

S['pf/energy-hit'] = clip(64, 64, 14, 16, 321, [puff(R.ENERGY, { bright: ft(1.5, 0.6), dissolve: k([[0, 0], [0.5, 0.1], [1, 1]], 'inQuad') }), ring(R.ENERGY, 32, 32, 3, 26, 1), burst(R.WHITE, 32, 32, 6, 18, 2.5), sparks(R.ENERGY, 32, 32, 14, 80)]);
S['pf/energy-ult'] = clip(96, 64, 16, 16, 322, [{ type: 'beam', x0: 0, y0: 32, x1: 96, y1: 32, width: k([[0, 0], [0.15, 12], [0.75, 10], [1, 0]]), extend: ft(0, 1, 'outQuad', 0, 0.15), wobble: 0.3, core: 0.6, ramp: R.ENERGY }, ring(R.ENERGY, 80, 32, 4, 26, 1, { start: 0.15 }), sparks(R.WHITE, 80, 32, 20, 90, { start: 0.15, spawn: 0.5 })], { pivot: [80, 32] });
S['pf/energy-proj'] = projOrb(R.ENERGY, 323, { radius: 4, extra: [{ type: 'ring', x: 40, y: 12, radius: 7, thickness: 0.6, breakup: 0.7, ramp: R.WHITE }] });

S['pf/reckless-hit'] = clip(80, 64, 14, 14, 331, [ring(R.RECKLESS, 40, 56, 3, 36, 0.28), burst(R.RECKLESS, 40, 44, 9, 26, 4), puff(R.SMOKE, { x: 40, y: 54, count: 10, spread: ft(4, 26), squash: 0.3 }), { type: 'shards', x: 40, y: 54, count: 12, angle: -90, spread: 150, speed: 100, size: 2, shape: 'rock', gravity: 220, ramp: R.EARTH }], { pivot: [40, 56], ground: true });
S['pf/reckless-ult'] = clip(96, 80, 18, 14, 332, [ring(R.RECKLESS, 48, 72, 4, 46, 0.25), aura(R.FIRE, { x: 48, y: 72, width: 24, height: k([[0, 0], [0.2, 50], [0.6, 40], [1, 0]]), start: 0.1 }), burst(R.RECKLESS, 48, 54, 12, 40, 5), { type: 'shards', x: 48, y: 70, count: 18, angle: -90, spread: 150, speed: 130, size: 2.2, shape: 'rock', gravity: 240, ramp: R.EARTH }], { pivot: [48, 72], ground: true });

S['pf/draconic-hit'] = clip(64, 64, 16, 16, 341, [puff(R.DRACONIC, { count: 11, bright: ft(1.4, 0.6) }), ring(R.FIRE, 32, 34, 3, 28, 0.8, { end: 0.55 }), { type: 'shards', x: 32, y: 34, count: 8, speed: 90, size: 2, shape: 'tri', gravity: 60, ramp: R.DRACONIC }]);
S['pf/draconic-ult'] = clip(112, 96, 22, 16, 342, [
  { type: 'orb', end: 0.5, x0: 8, y0: 0, x1: 70, y1: 80, travel: ft(0, 1, 'inQuad'), radius: 8, tail: 18, ramp: R.DRACONIC },
  { type: 'cloud', start: 0.48, x: 70, y: 74, count: 14, radius: ft(5, 12, 'outCubic'), spread: ft(3, 28, 'outCubic'), rise: ft(0, -12), ramp: R.DRACONIC },
  ring(R.FIRE, 70, 84, 4, 46, 0.3, { start: 0.48 }), { type: 'shards', start: 0.48, x: 70, y: 80, count: 16, angle: -90, spread: 160, speed: 140, size: 2.2, shape: 'rock', gravity: 260, ramp: R.EARTH }
], { pivot: [70, 84], ground: true });
S['pf/draconic-cast'] = clip(80, 40, 14, 16, 343, [{ type: 'beam', x0: 6, y0: 20, x1: 80, y1: 20, width: k([[0, 0], [0.2, 9], [0.8, 11], [1, 0]]), extend: ft(0, 1, 'outQuad', 0, 0.25), wobble: 0.5, core: 0.3, ramp: R.DRACONIC }, { type: 'particles', x: 10, y: 20, count: 30, spawn: 1, life: 0.4, angle: 0, spread: 30, speed: 160, size: 1.6, sizeEnd: 0.4, ramp: R.FIRE }], { pivot: [6, 20] });

// ── Enhancers (played on whoever the enhancer targets) ────────────────────
const ENH = (seed, layers, o) => clip(48, 64, 16, 12, seed, layers, Object.assign({ pivot: [24, 40] }, o));
const shift = L => Object.assign(L, { x: typeof L.x === 'number' ? L.x - 8 : L.x });
const E = (seed, layers) => ENH(seed, layers.map(shift));
S['pf/enh-atk'] = E(401, [aura(R.BLOOD, { y: 60, width: 12, height: k([[0, 0], [0.2, 34], [0.8, 34], [1, 0]]) }), icon(R.FIRE, 'sword', { y: 30, rise: ft(0, -8), scale: 2 }), ups(R.FIRE, 'up', { y: 50 })]);
S['pf/enh-def'] = E(402, [ring(R.ICE, 32, 40, 4, 20, 1, { thickness: 1.5, radius: k([[0, 4], [0.3, 20], [1, 20]], 'outBack'), breakup: 0.3 }), icon(R.ICE, 'shield', { y: 38, rise: 0, scale: 2, fade: 0.7 }), ups(R.ICE, 'up', { y: 58, start: 0.2 })]);
S['pf/enh-stam'] = E(403, [{ type: 'particles', x: 32, y: 58, count: 24, spawn: 0.7, life: 0.5, angle: -90, spread: 20, speed: 80, swirl: 6, size: 1, shape: 'streak', ramp: R.WIND, areaX: 10 }, icon(R.WIND, 'spiral', { y: 34, rise: ft(0, -10), scale: 2 }), ring(R.WIND, 32, 58, 4, 16, 0.3)]);
S['pf/enh-hlt'] = E(404, [{ type: 'particles', x: 32, y: 58, count: 26, spawn: 0.7, life: 0.5, angle: -90, spread: 20, speed: 60, size: 1.6, sizeEnd: 0.4, shape: 'spark', ramp: R.HEAL, areaX: 10 }, icon(R.HEAL, 'plus', { count: 3, spacing: 12, stagger: 0.12, scale: 1, y: 44, rise: ft(0, -24), arc: 10 }), ring(R.HEAL, 32, 58, 4, 18, 0.3)]);
S['pf/enh-life'] = E(405, [{ type: 'particles', x: 32, y: 40, count: 26, spawn: 0.6, life: 0.5, angle: -90, spread: 360, speed: 50, size: 1.3, ramp: R.LIFE }, icon(R.LIFE, 'heart', { scale: 2, y: 38, rise: ft(0, -18, 'inQuad'), fade: 0.6 }), ring(R.LIFE, 32, 40, 20, 2, 1, { thickness: ft(0.5, 2) })]);
S['pf/enh-drain'] = E(406, [{ type: 'particles', x: 32, y: 40, count: 26, spawn: 0.6, life: 0.4, speed: -50, drag: 0, areaX: 16, areaY: 20, size: 1, shape: 'streak', ramp: R.ELECTRIC }, icon(R.ELECTRIC, 'bolt', { scale: 2, y: 32, rise: ft(0, 10, 'inQuad'), fade: 0.6 }), ups(R.SMOKE, 'down', { y: 30, rise: ft(0, 18), start: 0.2 })]);
S['pf/enh-flog'] = E(407, [icon(R.METAL, 'sword', { scale: 2, y: 32, rise: ft(0, 8) }), ups(R.BLOOD, 'down', { y: 30, rise: ft(0, 22), start: 0.15 }), puff(R.DARK, { y: 40, count: 6, radius: ft(2, 6), spread: ft(2, 10), bright: 0.7 })]);
S['pf/enh-wither'] = E(408, [icon(R.DEATH, 'shield', { scale: 2, y: 32, rise: ft(0, 8) }), ups(R.POISON, 'down', { y: 30, rise: ft(0, 22), start: 0.15 }), { type: 'particles', x: 32, y: 36, count: 14, spawn: 0.8, life: 0.6, angle: 90, spread: 60, speed: 20, gravity: 40, size: 1.2, shape: 'square', ramp: R.ROT, areaX: 10 }]);
S['pf/enh-rage'] = E(409, [aura(R.FIRE, { y: 62, width: 14, height: k([[0, 0], [0.2, 46], [0.8, 46], [1, 0]]) }), icon(R.BLOOD, 'flame', { scale: 2, y: 22, rise: ft(0, -8) }), ups(R.BLOOD, 'down', { y: 52, rise: ft(0, 10), scale: 1, start: 0.3, count: 1 })]);
S['pf/enh-brace'] = E(410, [icon(R.EARTH, 'shield', { scale: 3, y: 38, rise: 0, fade: 0.75 }), ring(R.EARTH, 32, 58, 4, 22, 0.3), { type: 'shards', x: 32, y: 56, count: 8, angle: -90, spread: 120, speed: 60, size: 1.6, shape: 'rock', gravity: 200, ramp: R.EARTH }]);
S['pf/enh-bzrk'] = E(411, [aura(R.BLOOD, { y: 62, width: 14 }), icon(R.BLOOD, 'drop', { scale: 2, y: 26, rise: ft(0, 10, 'inQuad') }), icon(R.FIRE, 'fist', { scale: 2, y: 44, rise: ft(0, -10), start: 0.3 })]);
S['pf/enh-crystal'] = E(412, [{ type: 'shards', x: 32, y: 44, count: 10, speed: -30, size: 3, shape: 'diamond', gravity: 0, life: 1, ramp: R.ICE }, icon(R.ICE, 'gem', { scale: 2, y: 36, rise: ft(0, -6), start: 0.2 }), ring(R.WHITE, 32, 40, 2, 18, 1, { start: 0.3, end: 0.8 })]);
S['pf/enh-growth'] = E(413, [{ type: 'spikes', x: 20, y: 60, count: 3, spacing: 12, height: 18, width: 3, lean: 0.8, ramp: R.NATURE, stagger: 0.08 }, icon(R.NATURE, 'leaf', { scale: 2, y: 32, rise: ft(0, -8) }), ups(R.HEAL, 'up', { y: 52, start: 0.2 })]);
S['pf/enh-stance'] = E(414, [icon(R.FIRE, 'up', { x: 24, y: 40, scale: 2, rise: ft(10, -10, 'inOutCubic') }), icon(R.ICE, 'down', { x: 40, y: 40, scale: 2, rise: ft(-10, 10, 'inOutCubic') }), ring(R.WHITE, 32, 40, 4, 20, 1, { start: 0.3, end: 0.9, breakup: 0.5 })]);
S['pf/enh-confuse'] = E(415, [{ type: 'circle', x: 32, y: 26, radius: 12, rings: 1, runes: 0, star: 0, squash: 0.35, spin: 0, ramp: R.PSYCHIC, gain: 0.5 }, icon(R.GOLD, 'star', { count: 3, spacing: 0, scale: 1, y: 26, rise: 0, stagger: 0, fade: 0.85, x: { keys: [[0, 32], [0.25, 44], [0.5, 32], [0.75, 20], [1, 32]], ease: 'inOutQuad' } }), icon(R.PSYCHIC, 'spiral', { scale: 2, y: 44, rise: 0, fade: 0.8 })]);
S['pf/enh-fear'] = E(416, [puff(R.DARK, { y: 52, count: 8, squash: 0.4, spread: ft(2, 14) }), icon(R.DARK, 'skull', { scale: 2, y: 30, rise: ft(0, -8), bob: 1 }), ups(R.DARK, 'down', { y: 30, rise: ft(0, 22), start: 0.2 })]);
S['pf/enh-wave'] = clip(80, 64, 16, 14, 417, [{ type: 'slash', x: 44, y: 46, radius: 22, angle: -150, arc: 230, thickness: 12, squash: 1, progress: ft(0, 1.95, 'outCubic'), trail: 0.85, inner: 0.2, ramp: R.WATER }, ring(R.WATER, 44, 60, 4, 34, 0.25), { type: 'particles', start: 0.3, x: 54, y: 36, count: 30, spawn: 0.4, life: 0.7, angle: -60, spread: 120, speed: 80, gravity: 200, size: 1.3, ramp: R.WATER }], { pivot: [44, 60], ground: true });
S['pf/enh-blast'] = clip(64, 64, 16, 16, 418, [puff(R.SMOKE, { count: 12, radius: ft(4, 10), spread: ft(2, 15), rise: ft(0, -8), dissolve: k([[0, 0], [0.5, 0.2], [1, 1]], 'inQuad') }), puff(R.FIRE, { end: 0.6, bright: ft(1.4, 0.6) }), ring(R.GOLD, 32, 34, 4, 28, 0.7, { end: 0.5 }), { type: 'shards', x: 32, y: 34, count: 10, speed: 90, size: 1.6, shape: 'rock', gravity: 80, ramp: R.EARTH }]);
S['pf/enh-creation'] = E(419, [pillar(R.LIGHT, { y: 62, width: 8, height: k([[0, 0], [0.2, 62], [0.8, 62], [1, 0]]) }), icon(R.GOLD, 'star', { count: 3, spacing: 14, stagger: 0.1, scale: 1, y: 40, rise: ft(0, -18), arc: 16 }), icon(R.HEAL, 'plus', { scale: 1, y: 50, rise: ft(0, -10), start: 0.3 })]);
S['pf/enh-destruction'] = E(420, [{ type: 'vortex', x: 32, y: 40, radius: k([[0, 0], [0.25, 20], [0.85, 20], [1, 0]]), arms: 4, twist: 4, hole: 0.25, ramp: R.DARK }, icon(R.BLOOD, 'cross', { scale: 2, y: 40, rise: 0, start: 0.25, fade: 0.8 }), { type: 'particles', x: 32, y: 40, count: 20, spawn: 0.7, life: 0.4, speed: -50, drag: 0, areaX: 20, areaY: 20, size: 1, shape: 'streak', ramp: R.PSYCHIC }]);
S['pf/enh-soulchain'] = clip(80, 48, 16, 12, 421, [icon(R.METAL, 'link', { x: 40, y: 24, count: 6, spacing: 11, stagger: 0.05, scale: 1, rise: 0, pop: 0.2, fade: 0.8, bob: 1 }), { type: 'beam', x0: 6, y0: 24, x1: 74, y1: 24, width: k([[0, 0], [0.3, 2], [0.8, 2], [1, 0]]), extend: ft(0, 1, 'outQuad', 0, 0.3), ramp: R.PSYCHIC, gain: 0.6, blend: 'behind' }, sparks(R.PSYCHIC, 40, 24, 12, 50, { start: 0.3 })]);
// Mana restore: three blue rings rise off a circle of light under the fighter, with mana gems and motes.
// The Mage's own STAM enhancer (Mana Surge) plays this instead of pf/enh-stam (FX.classEnhancers in js/data.js).
const riseRing = (start) => ({ type: 'ring', start, end: start + 0.55, x: 24, y: k([[0, 56], [1, 14]], 'outQuad'), radius: k([[0, 15], [1, 9]]), thickness: k([[0, 1.5], [0.7, 1.4], [1, 0.4]]), squash: 0.32, breakup: 0.15, bright: k([[0, 0.5], [0.15, 1.15], [0.7, 0.95], [1, 0.2]]), ramp: R.MANA });
S['pf/mana-restore'] = clip(48, 64, 18, 12, 423, [
  { type: 'ring', x: 24, y: 57, radius: k([[0, 4], [0.15, 16], [1, 16]], 'outBack'), thickness: 7, squash: 0.3, breakup: 0, bright: k([[0, 0], [0.15, 0.55], [0.8, 0.55], [1, 0]]), ramp: R.MANA },
  { type: 'ring', x: 24, y: 57, radius: k([[0, 4], [0.15, 17], [1, 17]], 'outBack'), thickness: 1.6, squash: 0.3, breakup: 0, bright: k([[0, 0], [0.12, 1.3], [0.8, 1.1], [1, 0]]), ramp: R.MANA },
  riseRing(0.05), riseRing(0.25), riseRing(0.45),
  { type: 'particles', x: 24, y: 56, count: 22, spawn: 0.8, life: 0.4, angle: -90, spread: 16, speed: 70, drag: 0, areaX: 13, size: 1.1, sizeEnd: 0.5, shape: 'square', ramp: R.MANA },
  icon(R.MANA, 'diamond', { x: 24, y: 48, scale: 1, count: 3, bob: 1, spacing: 16, stagger: 0.25, rise: ft(0, -30, 'outQuad'), arc: 0, fade: 0.65, start: 0.1 })
]);
S['pf/enh-gamble'] =E(422, [icon(R.WHITE, 'die', { x: 24, y: 38, scale: 2, rise: k([[0, 0], [0.3, -16], [0.6, 0], [1, 0]], 'outQuad') }), icon(R.WHITE, 'die', { x: 42, y: 40, scale: 2, rise: k([[0, 0], [0.4, -12], [0.7, 0], [1, 0]], 'outQuad'), start: 0.08 }), sparks(R.GOLD, 32, 40, 20, 70, { start: 0.6, spawn: 0.2 }), ring(R.GOLD, 32, 40, 2, 22, 1, { start: 0.6 })]);

// ── Universe traits (played at the fighter on battle start and when the trait fires) ──
const TR = (seed, layers, o) => clip(64, 96, 20, 14, seed, layers, Object.assign({ pivot: [32, 88], ground: true }, o));
const base = (r, o) => ring(r, 32, 88, 4, 28, 0.3, o);
const T = {};
T['My Hero Academia'] = TR(501, [aura(R.GOLD, { y: 88, width: 18, height: k([[0, 0], [0.2, 70], [0.8, 74], [1, 0]]) }), burst(R.GOLD, 32, 50, 10, 30, 4), ups(R.WHITE, 'up', { y: 60, start: 0.2, scale: 2, spacing: 14 }), base(R.GOLD)]);
T['League Of Legends'] = TR(502, [sigil(R.ARCANE, { y: 88, radius: ft(0, 26, 'outBack', 0, 0.25), star: 5 }), icon(R.GOLD, 'star', { y: 40, count: 5, spacing: 11, stagger: 0.08, scale: 1, rise: ft(0, -10), arc: 18 }), icon(R.GOLD, 'crown', { y: 22, scale: 2, rise: ft(6, 0, 'outBack'), start: 0.45 })]);
T['Pokemon'] = TR(503, [pillar(['#5a6a9a', '#a8b8e8', '#e8f0ff', '#ffffff'], { y: 88, width: 12, height: k([[0, 0], [0.25, 90], [0.7, 90], [1, 0]]) }), icon(R.GOLD, 'star', { count: 3, spacing: 16, stagger: 0.1, y: 50, scale: 1, rise: ft(0, -26), arc: -16 }), base(R.LIGHT), burst(R.LIGHT, 32, 50, 8, 26, 2.5)]);
T['Digimon'] = TR(504, [{ type: 'speedlines', mode: 'vertical', x: 32, y: 48, count: 10, length: 18, width: 1, speed: 300, ramp: R.ENERGY, bright: 0.8 }, { type: 'particles', x: 32, y: 86, count: 40, spawn: 0.8, life: 0.5, angle: -90, spread: 6, speed: 120, size: 1.4, shape: 'square', ramp: R.ARCANE, areaX: 14 }, base(R.ENERGY), icon(R.ENERGY, 'up', { y: 40, scale: 2, rise: ft(0, -14), start: 0.3 })]);
T['Naruto'] = TR(505, [puff(R.SMOKE, { y: 64, count: 12, radius: ft(4, 10), spread: ft(2, 16), bright: 1, dissolve: k([[0, 0], [0.6, 0.2], [1, 1]]) }), icon(R.EARTH, 'log', { y: 62, scale: 2, rise: 0, start: 0.15, fade: 0.8 }), icon(R.NATURE, 'leaf', { count: 4, spacing: 12, stagger: 0.08, y: 50, scale: 1, rise: ft(0, -24), arc: 20 })]);
T['Chainsawman'] = TR(506, [icon(R.METAL, 'link', { y: 56, count: 5, spacing: 10, stagger: 0.05, scale: 1, rise: 0, bob: 1 }), slash(R.BLOOD, { x: 32, y: 52, radius: 22, start: 0.2 }), { type: 'particles', start: 0.25, x: 32, y: 50, count: 26, spawn: 0.2, life: 0.8, spread: 360, speed: 60, gravity: 140, size: 1.4, ramp: R.BLOOD, hard: 1 }, base(R.BLOOD)]);
T['Bleach'] = TR(507, [aura(R.ICE, { y: 88, width: 18, height: k([[0, 0], [0.2, 76], [0.8, 80], [1, 0]]), taper: 0.4 }), ring(R.WHITE, 32, 60, 4, 30, 1, { start: 0.1, breakup: 0.5 }), base(R.ICE), { type: 'particles', x: 32, y: 84, count: 30, spawn: 0.8, life: 0.5, angle: -90, spread: 20, speed: 120, size: 1, shape: 'streak', ramp: R.ICE, areaX: 14 }]);
T['Attack On Titan'] = TR(508, [{ type: 'bolt', x0: 30, y0: 0, x1: 32, y1: 86, depth: 5, jag: 0.4, branches: 4, ramp: R.GOLD, end: 0.4 }, puff(R.SMOKE, { start: 0.2, y: 70, count: 16, radius: ft(5, 12), spread: ft(4, 22), rise: ft(0, -30), dissolve: k([[0, 0], [0.7, 0.2], [1, 1]]) }), puff(R.FIRE, { start: 0.2, end: 0.6, y: 80, count: 7, radius: ft(4, 8), squash: 0.5 }), base(R.FIRE, { start: 0.2 })]);
T['Black Clover'] = TR(509, [sigil(R.HEAL, { y: 88, radius: ft(0, 28, 'outBack', 0, 0.25), star: 4, starStep: 1 }), icon(R.HEAL, 'leaf', { y: 40, scale: 3, rise: ft(0, -6), start: 0.15 }), { type: 'particles', x: 32, y: 84, count: 30, spawn: 0.8, life: 0.5, angle: -90, spread: 30, speed: 80, size: 1, shape: 'square', ramp: R.ARCANE, areaX: 18 }]);
T['Fate'] = TR(510, [sigil(R.BLOOD, { y: 88, radius: ft(0, 28, 'outBack', 0, 0.25), star: 3, starStep: 1, runes: 18 }), { type: 'circle', x: 32, y: 44, radius: ft(0, 14, 'outBack', 0.2, 0.45), rings: 1, runes: 6, star: 3, starStep: 1, squash: 1, spin: 0, ramp: R.BLOOD }, burst(R.BLOOD, 32, 44, 6, 20, 2, { start: 0.4 })]);
T['Demon Slayer'] = TR(511, [slash(R.WATER, { x: 32, y: 56, radius: 24, angle: 90, arc: 340, thickness: 7, squash: 0.5, tilt: -10 }), slash(R.FIRE, { start: 0.2, x: 32, y: 56, radius: 16, angle: -90, arc: 300, thickness: 5, squash: 0.5, tilt: 10, flip: 'ccw' }), { type: 'particles', x: 32, y: 56, count: 20, spawn: 0.6, life: 0.5, spread: 360, speed: 60, swirl: 6, size: 1, ramp: R.WATER }, base(R.WATER)]);
T['God Of War'] = TR(512, [aura(R.BLOOD, { y: 88, width: 20, height: k([[0, 0], [0.2, 64], [0.8, 66], [1, 0]]) }), burst(R.FIRE, 32, 50, 9, 28, 4), icon(R.METAL, 'sword', { y: 40, scale: 2, rise: ft(0, -6), start: 0.2 }), base(R.BLOOD)]);
T['7ds'] = TR(513, [sigil(R.DARK, { y: 88, radius: ft(0, 28, 'outBack', 0, 0.25), star: 7, starStep: 3, runes: 21 }), { type: 'circle', x: 32, y: 44, radius: ft(0, 16, 'outBack', 0.2, 0.45), rings: 1, runes: 7, star: 7, starStep: 3, squash: 1, ramp: R.DARK }, { type: 'particles', x: 32, y: 84, count: 24, spawn: 0.8, life: 0.5, angle: -90, spread: 30, speed: 80, size: 1, ramp: R.PSYCHIC, areaX: 16 }]);
T['One Punch Man'] = TR(514, [{ type: 'speedlines', x: 32, y: 48, mode: 'radial', count: 36, inner: 16, length: 9, width: 1, ramp: R.WHITE, bright: 0.8 }, icon(R.GOLD, 'fist', { y: 48, scale: 4, rise: 0, pop: 0.1, fade: 0.7 }), burst(R.WHITE, 32, 48, 10, 34, 3, { start: 0.1 })]);
T['Solo Leveling'] = TR(515, [aura(R.DARK, { y: 88, width: 22, height: k([[0, 0], [0.2, 70], [0.8, 74], [1, 0]]) }), icon(R.ARCANE, 'eye', { count: 3, spacing: 18, stagger: 0.12, y: 52, scale: 1, rise: ft(0, -10), arc: -10 }), { type: 'particles', x: 32, y: 86, count: 26, spawn: 0.8, life: 0.6, angle: -90, spread: 30, speed: 60, size: 1.4, ramp: R.PSYCHIC, areaX: 22 }, base(R.DARK)]);
T['Souls'] = TR(516, [{ type: 'flame', x: 32, y: 86, width: 7, height: k([[0, 0], [0.2, 22], [0.85, 24], [1, 0]]), ramp: R.FIRE }, icon(R.METAL, 'sword', { y: 66, scale: 2, rise: 0, fade: 0.85 }), { type: 'particles', x: 32, y: 80, count: 18, spawn: 0.8, life: 0.7, angle: -90, spread: 30, speed: 50, size: 1.2, ramp: R.WHITE, areaX: 8 }, base(R.GOLD)]);
T['Death Note'] = TR(517, [puff(R.DEATH, { y: 76, squash: 0.4, count: 10, spread: ft(2, 20), bright: 0.8 }), icon(R.WHITE, 'skull', { y: 40, scale: 2, rise: ft(0, -6) }), icon(R.BLOOD, 'hourglass', { y: 62, scale: 1, rise: 0, start: 0.25 }), base(R.DEATH)]);
T['Dragon Ball Z'] = TR(518, [aura(R.GOLD, { y: 88, width: 20, height: k([[0, 0], [0.15, 76], [0.85, 80], [1, 0]]), taper: 0.35 }), { type: 'bolt', x0: 14, y0: 30, x1: 22, y1: 80, depth: 4, jag: 0.6, branches: 1, width: 1, glow: 1, regen: 2, ramp: R.ELECTRIC, bright: 1, extend: 1, start: 0.2 }, { type: 'bolt', x0: 50, y0: 40, x1: 44, y1: 84, depth: 4, jag: 0.6, branches: 1, width: 1, glow: 1, regen: 3, ramp: R.ELECTRIC, bright: 1, extend: 1, start: 0.35 }, base(R.GOLD)]);
T['Persona'] = TR(519, [pillar(R.ICE, { y: 88, width: 14, height: k([[0, 0], [0.2, 88], [0.8, 88], [1, 0]]) }), icon(R.WHITE, 'eye', { y: 36, scale: 3, rise: ft(6, 0), start: 0.2 }), burst(R.ICE, 32, 36, 8, 24, 2, { start: 0.25 }), base(R.ICE)]);
T['YuYu Hakusho'] = TR(520, [{ type: 'orb', x0: 32, y0: 44, x1: 32, y1: 44, travel: 0, radius: k([[0, 0], [0.3, 9], [0.8, 10], [1, 0]]), tail: 0, boil: 0.4, ramp: R.ENERGY }, ring(R.ENERGY, 32, 44, 4, 30, 1, { start: 0.2, breakup: 0.4 }), { type: 'particles', x: 32, y: 44, count: 30, spawn: 0.6, life: 0.4, speed: -60, drag: 0, areaX: 26, areaY: 26, size: 1, shape: 'streak', ramp: R.ENERGY }, base(R.ENERGY)]);
T['One Piece'] = TR(521, [{ type: 'bolt', x0: 10, y0: 20, x1: 54, y1: 76, depth: 5, jag: 0.6, branches: 3, width: 1.5, glow: 2, regen: 2, ramp: ['#000000', '#1a0010', '#4a0a20', '#c0103a', '#ff4060'] }, { type: 'bolt', start: 0.2, x0: 54, y0: 26, x1: 12, y1: 80, depth: 5, jag: 0.6, branches: 3, width: 1.5, glow: 2, regen: 2, ramp: ['#000000', '#1a0010', '#4a0a20', '#c0103a', '#ff4060'] }, ring(R.BLOOD, 32, 88, 4, 30, 0.3, { start: 0.1 }), ring(R.DARK, 32, 52, 2, 30, 1, { start: 0.2, breakup: 0.6 })]);
T['Soul Eater'] = TR(522, [slash(R.DEATH, { x: 32, y: 54, radius: 26, angle: -70, arc: 200, thickness: 10, squash: 0.7, tilt: 20 }), icon(R.ICE, 'drop', { count: 3, spacing: 14, stagger: 0.12, y: 46, scale: 1, rise: ft(0, -26), start: 0.25 }), base(R.DEATH)]);
T['Fairy Tail'] = TR(523, [sigil(R.FIRE, { y: 88, radius: ft(0, 26, 'outBack', 0, 0.25), star: 5 }), sigil(R.ICE, { y: 88, radius: ft(0, 18, 'outBack', 0.1, 0.35), star: 6, rings: 1, spin: -120 }), icon(R.GOLD, 'star', { count: 4, spacing: 13, stagger: 0.08, y: 50, scale: 1, rise: ft(0, -22), arc: 16, start: 0.25 })]);
T['Overlord'] = TR(524, [{ type: 'vortex', x: 32, y: 56, radius: k([[0, 0], [0.25, 26], [0.85, 26], [1, 0]]), arms: 5, twist: 3, squash: 0.6, ramp: R.DARK }, icon(R.DEATH, 'skull', { count: 3, spacing: 18, stagger: 0.12, y: 50, scale: 1, rise: ft(0, -26), arc: -14 }), icon(R.GOLD, 'crown', { y: 22, scale: 2, rise: 0, start: 0.4 }), base(R.DARK)]);
T['Jujutsu Kaisen'] = TR(525, [{ type: 'circle', x: 32, y: 56, radius: ft(0, 30, 'outBack', 0, 0.3), rings: 3, runes: 18, star: 0, squash: 1, spin: 60, ramp: R.DARK }, { type: 'vortex', x: 32, y: 56, radius: k([[0, 0], [0.3, 22], [0.85, 22], [1, 0]]), arms: 2, twist: 5, hole: 0.3, ramp: R.PSYCHIC }, icon(R.BLOOD, 'cross', { y: 56, scale: 2, rise: 0, start: 0.35, fade: 0.8 }), base(R.DARK)]);
T['That Time I Got Reincarnated as a Slime'] = TR(526, [{ type: 'cloud', x: 32, y: 78, count: 6, radius: k([[0, 2], [0.3, 12], [0.8, 12], [1, 2]], 'outBack'), spread: 6, rise: 0, squash: 0.7, dissolve: 0.05, bright: 1, ramp: R.WATER }, icon(R.ICE, 'gem', { y: 44, scale: 2, rise: ft(0, -10), start: 0.2 }), ups(R.ICE, 'up', { x: 32, y: 66, start: 0.35 })]);
T['Full Metal Alchemist'] = TR(527, [sigil(R.GOLD, { y: 88, radius: ft(0, 28, 'outBack', 0, 0.25), star: 6, starStep: 2, rings: 2 }), { type: 'bolt', start: 0.25, x0: 6, y0: 86, x1: 30, y1: 50, depth: 4, jag: 0.7, branches: 2, width: 1, regen: 2, ramp: R.ENERGY }, { type: 'bolt', start: 0.35, x0: 58, y0: 86, x1: 36, y1: 48, depth: 4, jag: 0.7, branches: 2, width: 1, regen: 2, ramp: R.ENERGY }]);
T['Crown Rift Awakening'] = TR(528, [aura(R.BLOOD, { y: 88, width: 18 }), burst(R.BLOOD, 32, 48, 8, 30, 3), icon(R.GOLD, 'crown', { y: 30, scale: 2, rise: ft(6, 0, 'outBack'), start: 0.2 }), base(R.BLOOD)]);

// ── Battle events (crit, guards, focus/resolve/blitz, summon, KO) ─────────
const EV = (seed, layers, o) => clip(64, 64, 14, 14, seed, layers, o);
S['pf/ev-crit'] = EV(601, [burst(R.GOLD, 32, 32, 8, 26, 4), ring(R.WHITE, 32, 32, 1, 22, 1, { end: 0.6, thickness: ft(1.5, 0.3) }), icon(R.GOLD, 'star', { scale: 2, rise: ft(0, -10), pop: 0.1, fade: 0.6 }), sparks(R.FIRE, 32, 32, 16, 90)]);
S['pf/ev-block'] = EV(602, [icon(R.METAL, 'shield', { scale: 3, rise: 0, pop: 0.1, fade: 0.55 }), burst(R.WHITE, 32, 30, 6, 16, 2, { end: 0.6 }), sparks(R.GOLD, 32, 30, 10, 60, { angle: -90, spread: 200 })]);
S['pf/ev-barrier'] = EV(603, [ring(R.ICE, 32, 32, 18, 24, 1, { thickness: ft(4, 0.5), breakup: 0.4 }), { type: 'circle', x: 32, y: 32, radius: 20, rings: 1, runes: 6, star: 6, starStep: 1, squash: 1, spin: 0, ramp: R.ICE, bright: k([[0, 1], [0.5, 1], [1, 0]]) }, sparks(R.WHITE, 32, 32, 12, 50)]);
S['pf/ev-shield'] = EV(604, [icon(R.GOLD, 'shield', { scale: 3, rise: 0, pop: 0.1, fade: 0.6 }), ring(R.GOLD, 32, 32, 4, 24, 1, { end: 0.6 }), { type: 'shards', x: 32, y: 32, count: 8, speed: 60, size: 1.6, shape: 'diamond', gravity: 60, ramp: R.GOLD }]);
S['pf/ev-parry'] = EV(605, [slash(R.PSYCHIC, { radius: 22, arc: 200, thickness: 9, angle: -120, squash: 0.8, tilt: 0 }), slash(R.WHITE, { start: 0.1, radius: 16, arc: 160, thickness: 5, angle: 60, flip: 'ccw', squash: 0.8, tilt: 0 }), burst(R.PSYCHIC, 32, 32, 6, 18, 2.5, { start: 0.15 }), sparks(R.WHITE, 32, 32, 16, 90, { start: 0.15 })]);
S['pf/ev-heal'] = clip(48, 64, 16, 12, 606, [ring(R.HEAL, 24, 58, 4, 16, 0.3, { end: 0.7 }), { type: 'particles', x: 24, y: 56, count: 26, spawn: 0.7, life: 0.5, angle: -90, spread: 20, speed: 60, size: 1.6, sizeEnd: 0.4, shape: 'spark', ramp: R.HEAL, areaX: 10 }, icon(R.HEAL, 'plus', { x: 24, y: 40, scale: 2, rise: ft(0, -14) })], { pivot: [24, 58], ground: true });
S['pf/ev-buff'] = clip(48, 64, 14, 12, 607, [ups(R.HEAL, 'up', { x: 24, y: 52, scale: 2, spacing: 12 }), ring(R.HEAL, 24, 58, 4, 16, 0.3)], { pivot: [24, 58], ground: true });
S['pf/ev-debuff'] = clip(48, 64, 14, 12, 608, [ups(R.BLOOD, 'down', { x: 24, y: 28, rise: ft(0, 18), scale: 2, spacing: 12 }), puff(R.DARK, { x: 24, y: 50, count: 6, radius: ft(2, 6), spread: ft(2, 10), squash: 0.5 })], { pivot: [24, 58], ground: true });
S['pf/ev-focus'] = clip(48, 80, 16, 14, 609, [pillar(R.ENERGY, { x: 24, y: 74, width: 7, height: k([[0, 0], [0.25, 70], [0.75, 70], [1, 0]]) }), { type: 'particles', x: 24, y: 40, count: 26, spawn: 0.7, life: 0.4, speed: -60, drag: 0, areaX: 22, areaY: 26, size: 1, shape: 'streak', ramp: R.ENERGY }, ring(R.ENERGY, 24, 74, 2, 18, 0.3)], { pivot: [24, 74], ground: true });
S['pf/ev-resolve'] = clip(64, 96, 18, 14, 610, [aura(R.GOLD, { y: 90, width: 18, height: k([[0, 0], [0.2, 80], [0.8, 84], [1, 0]]), taper: 0.4 }), burst(R.GOLD, 32, 50, 10, 30, 3), ring(R.GOLD, 32, 90, 4, 30, 0.3)], { pivot: [32, 90], ground: true });
S['pf/ev-blitz'] = EV(611, [burst(R.RECKLESS, 32, 32, 12, 26, 4), { type: 'speedlines', x: 32, y: 32, count: 24, inner: 10, length: 10, width: 1, ramp: R.WHITE }, icon(R.RECKLESS, 'bolt', { scale: 3, rise: 0, pop: 0.1, fade: 0.6 })]);
S['pf/ev-summon'] = clip(80, 96, 20, 14, 612, [sigil(R.ARCANE, { x: 40, y: 88, radius: ft(0, 30, 'outBack', 0, 0.25), rings: 3, runes: 20, star: 6 }), pillar(R.ARCANE, { x: 40, y: 88, width: 12, height: k([[0, 0], [0.3, 92], [0.7, 92], [1, 0]]), start: 0.15 }), { type: 'particles', start: 0.2, x: 40, y: 84, count: 30, spawn: 0.7, life: 0.5, angle: -90, spread: 20, speed: 90, size: 1, shape: 'square', ramp: R.WHITE, areaX: 14 }], { pivot: [40, 88], ground: true });
S['pf/ev-ko'] = clip(48, 80, 18, 12, 613, [icon(R.DEATH, 'skull', { x: 24, y: 56, scale: 2, rise: ft(0, -36, 'outQuad'), fade: 0.6, bob: 1 }), { type: 'particles', x: 24, y: 70, count: 18, spawn: 0.6, life: 0.6, angle: -90, spread: 30, speed: 50, size: 1.4, ramp: R.WHITE, areaX: 8 }, puff(R.SMOKE, { x: 24, y: 72, count: 6, squash: 0.4, spread: ft(2, 12), radius: ft(2, 5) })], { pivot: [24, 74], ground: true });

// ── Status loops (follow a fighter while the condition lasts) ─────────────
const ST = (seed, layers, o) => clip(32, 32, 8, 10, seed, layers, Object.assign({ loop: true, pivot: [16, 16] }, o));
S['pf/st-burn'] = ST(701, [{ type: 'flame', x: 16, y: 30, width: 6, height: 22, ramp: R.FIRE }]);
S['pf/st-poison'] = ST(702, [{ type: 'particles', x: 16, y: 28, count: 8, spawn: 1, life: 0.9, angle: -90, spread: 20, speed: 24, size: 1.4, sizeEnd: 2, ramp: R.POISON, areaX: 6, hard: 1 }]);
S['pf/st-frozen'] = ST(703, [{ type: 'shards', x: 16, y: 18, count: 6, speed: 0, size: 4, spin: 0.5, shape: 'diamond', gravity: 0, life: 1, ramp: R.ICE }, { type: 'particles', x: 16, y: 16, count: 6, spawn: 1, life: 0.6, speed: 6, size: 0.8, shape: 'square', ramp: R.WHITE, areaX: 10, areaY: 10 }]);
S['pf/st-stunned'] = ST(704, [{ type: 'circle', x: 16, y: 16, radius: 12, rings: 1, runes: 0, star: 0, squash: 0.35, spin: 0, ramp: R.GOLD, gain: 0.5 }, icon(R.GOLD, 'star', { x: { keys: [[0, 16], [0.25, 27], [0.5, 16], [0.75, 5], [1, 16]] }, y: { keys: [[0, 20], [0.25, 16], [0.5, 12], [0.75, 16], [1, 20]] }, scale: 1, rise: 0, pop: 0, fade: 1 })], { pivot: [16, 18] });
S['pf/st-rest'] = ST(705, [icon(R.SLEEP, 'z', { x: 12, y: 24, count: 2, spacing: 8, stagger: 0.3, scale: 1, rise: ft(0, -14), arc: -10 })]);
S['pf/st-pinned'] = ST(706, [{ type: 'ring', x: 16, y: 26, radius: 10, thickness: 1, squash: 0.35, breakup: 0.3, ramp: R.GRAVITY }, icon(R.GRAVITY, 'down', { x: 16, y: 10, scale: 1, rise: { keys: [[0, 0], [0.5, 6], [1, 0]] }, pop: 0, fade: 1 })]);
S['pf/st-feared'] = ST(707, [icon(R.DARK, 'skull', { x: 16, scale: 1, y: 16, rise: 0, pop: 0, fade: 1, bob: 1 }), { type: 'particles', x: 16, y: 20, count: 6, spawn: 1, life: 0.7, angle: 90, spread: 40, speed: 12, size: 1, ramp: R.DARK }]);
S['pf/st-enraged'] = ST(708, [{ type: 'flame', x: 16, y: 30, width: 8, height: 20, ramp: R.BLOOD, turbulence: 1.2 }, icon(R.FIRE, 'up', { x: 16, y: 8, scale: 1, rise: { keys: [[0, 2], [0.5, -2], [1, 2]] }, pop: 0, fade: 1 })]);
S['pf/st-blitzed'] = ST(709, [{ type: 'particles', x: 16, y: 16, count: 10, spawn: 1, life: 0.4, angle: 180, spread: 20, speed: 60, drag: 0, size: 1, shape: 'streak', ramp: R.RECKLESS, areaY: 10 }, icon(R.RECKLESS, 'bolt', { x: 16, scale: 1, rise: 0, pop: 0, fade: 1 })]);
// after-effects that play once on a target right after certain elements hit
S['pf/af-confused'] = clip(32, 24, 12, 12, 711, [{ type: 'circle', x: 16, y: 12, radius: 11, rings: 1, runes: 0, star: 0, squash: 0.35, ramp: R.PSYCHIC, gain: 0.6 }, icon(R.PSYCHIC, 'spiral', { x: 16, y: 12, scale: 1, rise: 0, pop: 0.2, fade: 0.7 })], { pivot: [16, 12] });
S['pf/af-slowed'] = clip(32, 24, 12, 12, 712, [icon(R.TIME, 'hourglass', { x: 16, y: 12, scale: 1, rise: ft(0, -4), fade: 0.7 }), { type: 'particles', x: 16, y: 14, count: 8, spawn: 0.6, life: 0.6, angle: 90, spread: 30, speed: 10, size: 1, ramp: R.TIME, areaX: 8 }], { pivot: [16, 12] });
S['pf/af-bleeding'] = clip(32, 32, 12, 12, 713, [icon(R.BLOOD, 'drop', { x: 16, count: 2, spacing: 10, stagger: 0.2, y: 12, scale: 1, rise: ft(0, 12, 'inQuad') }), { type: 'particles', x: 16, y: 14, count: 10, spawn: 0.5, life: 0.6, angle: 90, spread: 40, speed: 10, gravity: 80, size: 1.2, ramp: R.BLOOD, hard: 1 }], { pivot: [16, 12] });
// GUN muzzle flashes (cast mode: drawn at the shooter, aimed at the target, pointing right)
S['pf/gun-cast'] = clip(32, 24, 6, 16, 721, [{ type: 'rays', x: 4, y: 12, count: 3, length: k([[0, 4], [0.3, 16], [1, 6]]), inner: 0, width: 3, variance: 0.2, rotate: -20, ramp: R.GOLD, squash: 1 }, sparks(R.FIRE, 6, 12, 6, 60, { angle: 0, spread: 50 })], { pivot: [4, 12] });
S['pf/gun-cast-ult'] = clip(40, 24, 10, 16, 722, [0, 1, 2].map(i => ({ type: 'rays', start: i * 0.25, end: Math.min(1, i * 0.25 + 0.4), x: 4, y: 12, count: 3, length: k([[0, 4], [0.3, 18], [1, 6]]), inner: 0, width: 3, variance: 0.3, rotate: -20, ramp: R.GOLD })).concat([sparks(R.FIRE, 6, 12, 14, 70, { angle: 0, spread: 60, spawn: 0.8 })]), { pivot: [4, 12] });

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const TRAIT_IDS = {};
for (const [universe, spec] of Object.entries(T)) { const id = 'pf/trait-' + slug(universe); S[id] = spec; TRAIT_IDS[universe] = id; }

// Every attack visibly charges at its caster before a dash or projectile leaves them.
const ATTACK_ELEMENTS = ['PHYSICAL', 'FIRE', 'ICE', 'WATER', 'EARTH', 'ELECTRIC', 'WIND', 'PSYCHIC', 'DEATH', 'LIFE', 'LIGHT', 'DARK', 'POISON', 'ROT', 'RANGED', 'NATURE', 'SLEEP', 'BLEED', 'SWORD', 'GRAVITY', 'TIME', 'ENERGY', 'RECKLESS'];
for (const [i, element] of ATTACK_ELEMENTS.entries()) {
  const ramp = R[element];
  S[`pf/${element.toLowerCase()}-cast`] = clip(24, 24, 8, 20, 600 + i, [
    ring(ramp, 12, 12, 1, 10, 1, { thickness: ft(2, 0.5), end: 0.75 }),
    sparks(ramp, 12, 12, 7, 24, { spawn: 0.3, life: 0.35, size: 0.8, areaX: 4, areaY: 4 })
  ], { pivot: [12, 12] });
}

// Traveling sheets for ranged elements that previously appeared only at the target.
S['pf/electric-proj'] = clip(28, 18, 6, 20, 650, [
  { type: 'bolt', x0: 3, y0: 9, x1: 25, y1: 9, depth: 4, jag: 0.45, branches: 2, width: 1, glow: 0.7, regen: 2, ramp: R.ELECTRIC },
  sparks(R.ELECTRIC, 18, 9, 5, 25, { spawn: 0.6, life: 0.3, size: 0.7 })
], { loop: true, pivot: [24, 9] });
S['pf/wind-proj'] = projOrb(R.WIND, 651, { radius: 3, size: 0.8, extra: [
  { type: 'vortex', x: 40, y: 12, radius: 8, arms: 3, twist: 3, spin: 540, ramp: R.WIND, gain: 0.8 }
] });
for (const [i, element] of ['LIFE', 'POISON', 'ROT', 'SLEEP', 'TIME'].entries())
  S[`pf/${element.toLowerCase()}-proj`] = projOrb(R[element], 652 + i, { radius: 3.5, size: 0.9 });

// Rot has its own decay overlay; burn and poison use the shared PixelForge status sheets.
S['pf/status-rot'] = clip(32, 32, 10, 12, 662, [
  puff(R.ROT, { x: 16, y: 27, count: 4, radius: 2.5, spread: 7, rise: ft(0, -9), bright: 0.8 }),
  { type: 'particles', x: 16, y: 25, count: 10, spawn: 1, life: 0.8, angle: 90, spread: 100, speed: 8, gravity: 25, size: 0.8, shape: 'square', ramp: R.ROT, areaX: 10 }
], { loop: true, pivot: [16, 28], ground: true });

// ── Subclass signature attacks (played on Special / Ultimate hits; FX.subclasses in js/data.js) ──────
// One per Lv 2 subclass, themed on the weapon its sprite carries (tools/subclass_sprites.js).
const SUB = {};
const sub = (id, w, h, frames, fps, seed, layers, o) => { SUB[id] = 'pf/sub-' + id; S['pf/sub-' + id] = clip(w, h, frames, fps, seed, layers, o); };
const xslash = (r, x, y, rad, ang, o = {}) => slash(r, Object.assign({ x, y, radius: rad, angle: ang, arc: 120, thickness: 6, squash: 1, tilt: 0 }, o));
// Fighter
sub('brawler', 64, 64, 14, 18, 1001, [0, 1, 2].map(i => burst(R.PHYSICAL, [24, 40, 32][i], [28, 36, 30][i], 6, 12, 3, { start: i * 0.18, end: Math.min(1, i * 0.18 + 0.4) }))
  .concat([icon(R.RECKLESS, 'fist', { scale: 2, start: 0.45, pop: 0.2, fade: 0.6, rise: 0 }), { type: 'speedlines', x: 32, y: 32, count: 18, inner: 14, length: 12, width: 1, ramp: R.WHITE, start: 0.4 }]));
sub('vanguard', 80, 64, 14, 16, 1002, [xslash(R.RECKLESS, 40, 30, 28, -150, { arc: 200, thickness: 12, squash: 0.7, tilt: -20 }), ring(R.RECKLESS, 40, 56, 3, 34, 0.25, { start: 0.35 }),
  { type: 'shards', x: 40, y: 54, count: 12, angle: -90, spread: 120, speed: 90, size: 2, shape: 'rock', gravity: 220, ramp: R.EARTH, start: 0.35 }], { pivot: [40, 40] });
sub('duelist', 80, 48, 12, 18, 1003, [{ type: 'beam', x0: 4, y0: 24, x1: 70, y1: 24, width: 1.6, extend: k([[0, 0], [0.3, 1], [1, 1]]), wobble: 0, core: 1, ramp: R.SWORD, end: 0.55 },
  ...[0, 1, 2].map(i => ring(R.WHITE, 52 + i * 6, 20 + i * 4, 1, 8, 1, { start: 0.2 + i * 0.12, end: 0.5 + i * 0.12 })), sparks(R.SWORD, 60, 24, 12, 70, { start: 0.3 })], { pivot: [56, 24] });
// Mage
sub('pyromancer', 64, 96, 18, 16, 1004, [sigil(R.FIRE, { y: 90 }), pillar(R.FIRE, { y: 90, width: 12 }), { type: 'particles', x: 32, y: 80, count: 40, spawn: 0.7, life: 0.6, angle: -90, spread: 50, speed: 80, size: 1.4, ramp: R.FIRE }], { pivot: [32, 90], ground: true });
sub('tidecaller', 80, 64, 16, 16, 1005, [xslash(R.WATER, 40, 34, 24, -160, { arc: 220, thickness: 10, flip: 'cw' }), { type: 'spikes', x: 22, y: 58, count: 3, spacing: 18, height: 26, width: 4, ramp: R.WATER, stagger: 0.08, start: 0.25 },
  { type: 'particles', x: 40, y: 40, count: 30, spawn: 0.4, life: 0.7, angle: -90, spread: 140, speed: 90, gravity: 220, size: 1.3, ramp: R.WATER }], { pivot: [40, 44] });
sub('geomancer', 96, 64, 16, 14, 1006, [{ type: 'spikes', x: 12, y: 58, count: 7, spacing: 12, height: 32, width: 6, ramp: R.EARTH, stagger: 0.05 }, ring(R.EARTH, 48, 58, 4, 44, 0.22),
  { type: 'shards', x: 48, y: 52, count: 14, angle: -90, spread: 150, speed: 100, size: 2, shape: 'rock', gravity: 240, ramp: R.EARTH }], { pivot: [48, 56], ground: true });
// Ranger
sub('marksman', 64, 96, 16, 18, 1007, [{ type: 'particles', x: 32, y: -6, count: 28, spawn: 0.5, life: 0.35, angle: 92, spread: 6, speed: 320, drag: 0, size: 1.5, shape: 'spark', streak: 5, ramp: R.RANGED, areaX: 20 },
  sparks(R.RANGED, 32, 86, 18, 60, { start: 0.3 }), ring(R.RANGED, 32, 88, 2, 24, 0.3, { start: 0.3 })], { pivot: [32, 86], ground: true });
sub('gunslinger', 64, 64, 14, 18, 1008, [0, 1, 2, 3, 4, 5].map(i => burst(R.GOLD, [18, 44, 30, 40, 22, 34][i], [22, 30, 40, 18, 36, 28][i], 5, 8, 1.5, { start: i * 0.1, end: Math.min(1, i * 0.1 + 0.3) }))
  .concat([sparks(R.GUN, 32, 32, 20, 80, { gravity: 140 })]));
sub('trapper', 64, 64, 18, 12, 1009, [sigil(R.SLEEP, { y: 56, radius: ft(0, 26, 'outBack', 0, 0.25), star: 6 }), icon(R.SLEEP, 'z', { count: 3, spacing: 10, stagger: 0.15, scale: 1, y: 34, rise: ft(0, -18), start: 0.3 }),
  ring(R.SLEEP, 32, 40, 2, 20, 1, { breakup: 0.6, start: 0.2 })], { pivot: [32, 50] });
// Tank
sub('juggernaut', 96, 64, 14, 16, 1010, [ring(R.WHITE, 48, 56, 4, 46, 0.22), burst(R.GOLD, 48, 44, 10, 30, 4), { type: 'shards', x: 48, y: 54, count: 16, angle: -90, spread: 160, speed: 110, size: 2, shape: 'rock', gravity: 260, ramp: R.METAL }, puff(R.SMOKE, { x: 48, y: 56, count: 10, spread: ft(4, 36), squash: 0.3 })], { pivot: [48, 52], ground: true });
sub('warden', 64, 96, 16, 14, 1011, [pillar(R.LIFE, { y: 90, width: 8 }), burst(R.GOLD, 32, 60, 8, 18, 3), ups(R.LIFE, 'plus', { count: 3, spacing: 14, y: 60, start: 0.2 })], { pivot: [32, 70] });
sub('bulwark', 64, 64, 16, 14, 1012, [icon(R.GOLD, 'shield', { scale: 4, y: 30, rise: 0, pop: 0.25, fade: 0.7 }), ring(R.EARTH, 32, 34, 4, 28, 1, { start: 0.2 }), { type: 'spikes', x: 14, y: 60, count: 4, spacing: 12, height: 18, width: 5, ramp: R.EARTH, stagger: 0.06, start: 0.3 }], { pivot: [32, 40] });
// Healer
sub('restorer', 64, 64, 18, 12, 1013, [icon(R.LIFE, 'heart', { count: 3, spacing: 14, stagger: 0.12, scale: 2, y: 36, rise: ft(0, -16), arc: 10 }), { type: 'particles', x: 32, y: 36, count: 30, spawn: 0.6, life: 0.7, speed: 40, size: 1.2, shape: 'square', ramp: R.LIFE, gravity: -30 }, ring(R.LIFE, 32, 36, 2, 22, 1, { breakup: 0.5 })]);
sub('soulmender', 80, 64, 16, 14, 1014, [xslash(R.DEATH, 40, 30, 30, -170, { arc: 210, thickness: 10, flip: 'cw', squash: 0.6 }), icon(R.DEATH, 'skull', { scale: 2, y: 30, start: 0.35, rise: ft(0, -10), fade: 0.6 }), sparks(R.ENERGY, 40, 32, 14, 50, { start: 0.3 })], { pivot: [40, 36] });
sub('dreamkeeper', 64, 64, 18, 10, 1015, [icon(R.SLEEP, 'moon', { scale: 3, y: 28, rise: 0, fade: 0.75 }), icon(R.GOLD, 'star', { count: 4, spacing: 12, stagger: 0.1, scale: 1, y: 44, rise: ft(0, -20), arc: -16, start: 0.15 }), puff(R.SLEEP, { count: 7, start: 0.3, bright: 0.8 })]);
// Assassin
sub('shadowblade', 64, 64, 12, 18, 1016, [xslash(R.DARK, 32, 32, 24, -135, { arc: 90, thickness: 5 }), xslash(R.BLEED, 32, 32, 24, -45, { arc: 90, thickness: 5, start: 0.15, flip: 'cw' }), burst(R.WHITE, 32, 32, 4, 10, 1.5, { start: 0.3 })]);
sub('venomist', 64, 64, 16, 14, 1017, [0, 1, 2].map(i => xslash(R.POISON, 24 + i * 8, 30 + i * 2, 26, -110, { arc: 80, thickness: 3.5, start: i * 0.08 }))
  .concat([puff(R.POISON, { start: 0.35, dissolve: k([[0, 0], [0.6, 0.2], [1, 1]]) })]));
sub('hitman', 64, 64, 14, 16, 1018, [{ type: 'circle', x: 32, y: 32, radius: ft(18, 9, 'outCubic', 0, 0.4), rings: 1, runes: 4, star: 0, squash: 1, ramp: R.BLEED, end: 0.5 }, burst(R.GOLD, 32, 32, 10, 22, 2.5, { start: 0.45 }), ring(R.WHITE, 32, 32, 2, 18, 1, { start: 0.45 })]);
// Swordsman
sub('swordsaint', 96, 48, 14, 18, 1019, [{ type: 'beam', x0: 4, y0: 24, x1: 92, y1: 24, width: 1.2, extend: k([[0, 0], [0.25, 1], [1, 1]]), core: 1, ramp: R.SWORD, end: 0.4 }, burst(R.WHITE, 48, 24, 10, 26, 2, { start: 0.4 }), sparks(R.SWORD, 48, 24, 16, 90, { start: 0.4 })], { pivot: [48, 24] });
sub('ravager', 80, 64, 14, 18, 1020, [0, 1, 2].map(i => xslash(R.RECKLESS, 40, 32, 26 - i * 3, [-160, -20, -100][i], { arc: 140, thickness: 8, start: i * 0.12, flip: i % 2 ? 'cw' : 'ccw' }))
  .concat([{ type: 'speedlines', x: 40, y: 32, count: 20, inner: 20, length: 12, width: 1, ramp: R.RECKLESS, start: 0.3 }]), { pivot: [40, 32] });
sub('bloodknight', 80, 80, 16, 16, 1021, [xslash(R.BLEED, 40, 40, 32, -90, { arc: 160, thickness: 12, squash: 0.45, tilt: 30 }), { type: 'particles', x: 40, y: 40, count: 26, spawn: 0.5, life: 0.7, angle: 90, spread: 160, speed: 60, gravity: 200, size: 1.6, ramp: R.BLEED, start: 0.2 }], { pivot: [40, 40] });
// Monstrosity
sub('behemoth', 96, 64, 14, 16, 1022, [ring(R.EARTH, 48, 58, 4, 46, 0.22), burst(R.PHYSICAL, 48, 50, 9, 28, 4), { type: 'shards', x: 48, y: 56, count: 18, angle: -90, spread: 150, speed: 110, size: 2.4, shape: 'rock', gravity: 260, ramp: R.EARTH }], { pivot: [48, 52], ground: true });
sub('nightmare', 80, 80, 18, 14, 1023, [{ type: 'vortex', x: 40, y: 40, radius: k([[0, 0], [0.25, 30], [0.85, 30], [1, 0]], 'outQuad'), arms: 4, twist: 3, hole: 0.2, ramp: R.DARK }, icon(R.DARK, 'eye', { scale: 2, x: 40, y: 40, rise: 0, fade: 0.6 }),
  ...[0, 1].map(i => xslash(R.DARK, 36 + i * 8, 40, 26, -120, { arc: 90, thickness: 4, start: 0.35 + i * 0.1 }))], { pivot: [40, 40] });
sub('ravener', 64, 64, 14, 18, 1024, [0, 1, 2, 3].map(i => xslash(R.BLEED, 20 + i * 8, 30 + (i % 2) * 4, 24, i % 2 ? -60 : -120, { arc: 70, thickness: 3.5, start: i * 0.08, flip: i % 2 ? 'cw' : 'ccw' }))
  .concat([{ type: 'particles', x: 32, y: 36, count: 20, spawn: 0.5, life: 0.6, angle: 90, spread: 140, speed: 50, gravity: 200, size: 1.4, ramp: R.BLEED, start: 0.3 }]));
// Summoner
sub('mindbinder', 64, 80, 16, 14, 1025, [{ type: 'beam', x0: 32, y0: 0, x1: 32, y1: 64, width: 3, extend: k([[0, 0], [0.3, 1], [1, 1]]), core: 1, ramp: R.PSYCHIC, end: 0.7 }, ...[0, 1, 2].map(i => ring(R.PSYCHIC, 32, 64, 2, 24, 0.4, { start: 0.2 + i * 0.15, breakup: 0.5 })), icon(R.PSYCHIC, 'eye', { scale: 2, y: 40, start: 0.3, rise: 0, fade: 0.6 })], { pivot: [32, 64], ground: true });
sub('arcanist', 64, 64, 16, 16, 1026, [{ type: 'circle', x: 32, y: 32, radius: ft(0, 22, 'outBack', 0, 0.3), rings: 2, runes: 12, star: 6, starStep: 2, squash: 1, ramp: R.ENERGY }, burst(R.ENERGY, 32, 32, 8, 20, 2.5, { start: 0.35 }), sparks(R.ENERGY, 32, 32, 18, 70, { start: 0.35 })]);
sub('chronomancer', 64, 64, 18, 12, 1027, [{ type: 'circle', x: 32, y: 32, radius: ft(0, 24, 'outBack', 0, 0.3), rings: 2, runes: 12, star: 0, squash: 1, ramp: R.TIME }, icon(R.TIME, 'hourglass', { scale: 3, rise: 0, fade: 0.75 }), ring(R.WHITE, 32, 32, 26, 4, 1, { start: 0.5 })]);
// Tactician
sub('strategist', 64, 64, 16, 14, 1028, [sigil(R.TIME, { y: 56, star: 8, starStep: 3 }), icon(R.GOLD, 'crown', { scale: 3, y: 28, start: 0.2, rise: ft(6, 0, 'outBack'), fade: 0.75 }), burst(R.GOLD, 32, 28, 8, 18, 2, { start: 0.45 })], { pivot: [32, 44] });
sub('saboteur', 64, 64, 16, 14, 1029, [puff(R.POISON, { radius: ft(3, 10, 'outCubic'), spread: ft(2, 16, 'outCubic'), bright: ft(1.5, 0.6), dissolve: k([[0, 0], [0.5, 0.15], [1, 1]], 'inQuad') }), burst(R.GOLD, 32, 32, 8, 18, 3, { end: 0.4 }),
  { type: 'shards', x: 32, y: 32, count: 12, speed: 100, size: 1.6, shape: 'square', gravity: 160, ramp: R.METAL }]);
sub('controller', 64, 64, 18, 10, 1030, [{ type: 'vortex', x: 32, y: 32, radius: k([[0, 0], [0.3, 24], [0.85, 24], [1, 0]]), arms: 2, twist: 4, spin: 540, ramp: R.SLEEP }, icon(R.SLEEP, 'spiral', { scale: 2, rise: 0, fade: 0.7 }), icon(R.WHITE, 'z', { count: 2, spacing: 10, scale: 1, x: 44, y: 22, rise: ft(0, -10), start: 0.3 })]);

module.exports = { SPECS: S, TRAIT_IDS, RAMPS: R, SUB_IDS: SUB };
