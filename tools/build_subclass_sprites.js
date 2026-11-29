#!/usr/bin/env node
/*
 * Subclass sprite generator: turns the specs in tools/subclass_sprites.js into animated 16x16 fighters
 * (idle, walk, attack, hurt, pose in 4 directions) and packs them into the sprite atlas.
 *   node tools/build_subclass_sprites.js                 # rebuild sc_* frames in assets/sprites.png/.json/.js
 *   node tools/build_subclass_sprites.js --sheet out.png # QA contact sheet (every subclass, every state, x4)
 * Pure and deterministic (no randomness): the same specs always give the same pixels. Re-running replaces the
 * previous sc_* frames. Animations use the atlas' clip format (pokemonAnimations / pokemonAnimationFor), so
 * js/sprite_anim.js, the 3D battle, the 2D fallback and the overworld animate them with no renderer changes.
 * Direction labels follow that format's convention: frames that face screen-right are stored under 'left'.
 * Godot: build input only; the port imports the same atlas frames as SpriteFrames.
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const { encodePNG, decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
const { SPECS } = require('./subclass_sprites.js');

const N = 16, OUTLINE = '#120a1a', EYE = '#1a1020';
const DEG = Math.PI / 180;
const DUR = { idle: [520, 160, 520], walk: [130, 130, 130, 130], attack: [90, 90, 70, 110, 120, 170], hurt: [140, 260], pose: [320, 320] };

// ── tiny raster ─────────────────────────────────────────────────────────
function canvas() {
  const g = new Array(N * N).fill(null), fx = new Array(N * N).fill(null);
  const ok = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const c = {
    px(x, y, col) { x = Math.round(x); y = Math.round(y); if (col && ok(x, y)) g[y * N + x] = col; },
    glow(x, y, col) { x = Math.round(x); y = Math.round(y); if (col && ok(x, y)) fx[y * N + x] = col; },
    rect(x0, y0, x1, y1, col) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.px(x, y, col); },
    line(x0, y0, x1, y1, col, glow) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (;;) { (glow ? c.glow : c.px)(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    get: (x, y) => (ok(x, y) ? g[y * N + x] : null),
    // Outline every body pixel, then lay glow pixels (smears, flashes, sparks) on top without an outline.
    rgba(mirror) {
      const out = new Uint8ClampedArray(N * N * 4), lines = g.slice();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (g[y * N + x]) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ok(x + a, y + b) && g[(y + b) * N + x + a] && g[(y + b) * N + x + a] !== OUTLINE)) lines[y * N + x] = OUTLINE;
      }
      for (let i = 0; i < N * N; i++) {
        const col = fx[i] || lines[i]; if (!col) continue;
        const x = i % N, y = (i / N) | 0, j = (y * N + (mirror ? N - 1 - x : x)) * 4;
        out[j] = parseInt(col.slice(1, 3), 16); out[j + 1] = parseInt(col.slice(3, 5), 16); out[j + 2] = parseInt(col.slice(5, 7), 16); out[j + 3] = 255;
      }
      return out;
    },
  };
  return c;
}

// ── body geometry per build (side view faces right; front view is symmetric) ────────────────
const BUILD = {
  slim:   { side: { t: [6, 8], head: [6, 10], legB: 6, legF: 8, top: 8, bot: 11 }, front: { t: [6, 9], head: [5, 10], legs: [6, 8], top: 8, bot: 11 } },
  normal: { side: { t: [6, 9], head: [6, 10], legB: 6, legF: 8, top: 8, bot: 11 }, front: { t: [5, 10], head: [5, 10], legs: [6, 8], top: 8, bot: 11 } },
  bulky:  { side: { t: [5, 10], head: [6, 10], legB: 5, legF: 8, top: 8, bot: 11 }, front: { t: [4, 11], head: [5, 10], legs: [5, 9], top: 8, bot: 11 } },
  hulk:   { side: { t: [4, 10], head: [7, 11], legB: 5, legF: 8, top: 7, bot: 12, hy: 4 }, front: { t: [3, 12], head: [5, 10], legs: [5, 9], top: 7, bot: 12, hy: 3 } },
};
const LEN = { gauntlet: 0, fists: 0, greataxe: 7, rapier: 7, staff: 8, trident: 8, bow: 0, pistol: 2, crossbow: 4, hammer: 6, mace: 4, greatshield: 0, wand: 4, scythe: 8, daggers: 3, claws: 3, rifle: 6, katana: 7, greatsword: 8, sword: 6, orb: 0, tome: 0, hourglass: 8, sabre: 6, bomb: 0, cane: 5 };
const REST = { greataxe: -115, hammer: -115, greatsword: -115, staff: -95, trident: -95, scythe: -95, hourglass: -95, cane: -95, pistol: 15, rifle: 5, crossbow: 10, claws: 25, mace: -50, wand: -60, daggers: 35 };
const restAngle = w => (w in REST ? REST[w] : -45);

// Attack keyframes: hand offset [dx, dy], weapon angle, body shift bx/by, smear [from, to], effect.
function attackKeys(s) {
  const r = restAngle(s.weapon.type);
  switch (s.attack) {
    case 'punch': return [
      { hand: [-2, 0], bx: -1 }, { hand: [-2, -1], bx: -1 }, { hand: [3, -1], bx: 1, fx: 'speed' },
      { hand: [4, -1], bx: 1, fx: 'spark' }, { hand: [2, 0] }, { hand: [0, 0] }];
    case 'slam': return [
      { hand: [-1, -3], a: -150, by: -1 }, { hand: [-1, -4], a: -170, by: -1 }, { hand: [1, -2], a: -60, smear: [-170, -60] },
      { hand: [2, 0], a: 40, smear: [-60, 40], fx: 'dust' }, { hand: [2, 1], a: 50, fx: 'dust' }, { hand: [0, 0], a: r }];
    case 'swing': return [
      { hand: [-1, -2], a: -120 }, { hand: [-1, -3], a: -145, bx: -1 }, { hand: [1, -2], a: -40, smear: [-145, -40] },
      { hand: [2, -1], a: 30, smear: [-40, 30], fx: 'spark' }, { hand: [1, 0], a: 40 }, { hand: [0, 0], a: r }];
    case 'slash': return [
      { hand: [-1, -1], a: -100, bx: -1 }, { hand: [2, -1], a: -20, bx: 1, smear: [-100, -20] }, { hand: [3, 0], a: 40, bx: 1, smear: [-20, 40], fx: 'spark' },
      { hand: [3, 1], a: 50, bx: 1 }, { hand: [1, 0], a: 20 }, { hand: [0, 0], a: r }];
    case 'thrust': return [
      { hand: [-2, -1], a: 0, bx: -1 }, { hand: [-3, -1], a: 0, bx: -1 }, { hand: [3, -1], a: 0, bx: 1, fx: 'speed' },
      { hand: [4, -1], a: 0, bx: 1, fx: 'spark' }, { hand: [2, -1], a: 0 }, { hand: [0, 0], a: r }];
    case 'cast': return [
      { hand: [0, -1], a: -95 }, { hand: [1, -3], a: -80, fx: 'charge' }, { hand: [2, -2], a: -45, fx: 'bolt1' },
      { hand: [2, -2], a: -35, fx: 'bolt2' }, { hand: [1, -1], a: -60, fx: 'sparkle' }, { hand: [0, 0], a: r }];
    case 'shoot': return [
      { hand: [1, -1], a: 0 }, { hand: [1, -1], a: 0 }, { hand: [1, -1], a: 0, fx: 'muzzle' },
      { hand: [0, -1], a: -25, bx: -1, fx: 'shot' }, { hand: [0, -1], a: -10, fx: 'smoke' }, { hand: [0, 0], a: r }];
    case 'bow': return [
      { hand: [1, -1], draw: 0 }, { hand: [1, -1], draw: 2 }, { hand: [1, -1], draw: 3 },
      { hand: [1, -1], draw: 0, fx: 'arrow1' }, { hand: [1, -1], draw: 0, fx: 'arrow2' }, { hand: [0, 0], draw: 0 }];
    case 'throw': return [
      { hand: [-2, -3], hold: true }, { hand: [-1, -4], hold: true, bx: -1 }, { hand: [2, -2], bx: 1, fx: 'toss1' },
      { hand: [2, 0], fx: 'toss2' }, { hand: [1, 0], fx: 'boom' }, { hand: [0, 0], hold: true }];
    case 'bash': return [
      { hand: [-1, 0], bx: -1 }, { hand: [-2, 0], bx: -1 }, { hand: [3, 0], bx: 1, fx: 'speed' },
      { hand: [3, 0], bx: 1, fx: 'spark' }, { hand: [1, 0] }, { hand: [0, 0] }];
  }
  return attackKeys({ ...s, attack: 'swing' });
}
function poseKeys(s, state) {
  const r = restAngle(s.weapon.type), hold = s.attack === 'throw';
  if (state === 'idle') return [{ a: r, hold }, { a: r, by: 1, hold }, { a: r, hold }];
  if (state === 'walk') return [0, 1, 0, -1].map(p => ({ a: r, legs: p, hand: [-p, 0], by: p ? 0 : 1, hold }));
  if (state === 'hurt') return [{ a: r + 25, bx: -1, hurt: true, hand: [-1, 1] }, { a: r + 15, bx: -1, by: 1, hurt: true, hand: [-1, 1] }];
  if (state === 'pose') return [{ a: -80, hand: [1, -3], hold }, { a: -80, hand: [1, -3], by: -1, hold }];
  return attackKeys(s);
}

// ── weapons ────────────────────────────────────────────────────────────
function drawWeapon(c, s, hx, hy, a, P, view) {
  const w = s.weapon, t = w.type, [m, d] = w.c, glow = w.glow;
  const dx = Math.cos(a * DEG), dy = Math.sin(a * DEG), px = -dy, py = dx; // along, perpendicular
  const at = (k, p = 0) => [hx + dx * k + px * p, hy + dy * k + py * p];
  const seg = (k0, k1, col, p = 0) => { const [x0, y0] = at(k0, p), [x1, y1] = at(k1, p); c.line(x0, y0, x1, y1, col); };
  const tip = at(LEN[t] || 3);
  switch (t) {
    case 'sword': case 'sabre': case 'rapier': case 'katana':
      seg(-1, -1, t === 'katana' ? '#2a1a2e' : d);
      seg(1, LEN[t], m);
      if (t !== 'katana') { c.px(...at(1, -1), t === 'sabre' || t === 'rapier' ? W_GOLD : d); c.px(...at(1, 1), t === 'sabre' || t === 'rapier' ? W_GOLD : d); }
      else c.px(...at(1, 0), '#2a1a2e');
      if (t === 'sword') seg(2, LEN[t] - 1, glow, 0), c.px(...at(LEN[t], 0), m);
      break;
    case 'greatsword': seg(-1, -1, d); seg(1, 8, m); seg(2, 7, d, 1); c.px(...at(1, -1), d); c.px(...at(1, 2), d); break;
    case 'daggers': seg(1, 3, m); c.px(...at(0, 0), d); break;
    case 'greataxe':
      seg(-2, 7, '#7a4e26');
      for (let k = 4; k <= 6; k++) for (let p = 1; p <= 2; p++) c.px(...at(k, -p), p === 2 ? m : d);
      c.px(...at(5, -3), m); break;
    case 'hammer': seg(-1, 5, '#7a4e26'); for (let k = 5; k <= 6; k++) for (let p = -2; p <= 2; p++) c.px(...at(k, p), Math.abs(p) === 2 ? d : m); break;
    case 'mace': seg(-1, 3, d); for (let k = 4; k <= 5; k++) for (let p = -1; p <= 0; p++) c.px(...at(k, p), m); c.px(...at(6, 0), glow); c.px(...at(4, 1), d); c.px(...at(5, -2), d); break;
    case 'staff': case 'hourglass': case 'trident': case 'scythe': case 'cane': {
      const top = LEN[t];
      seg(t === 'cane' ? -1 : -3, top - (t === 'cane' ? 0 : 1), t === 'hourglass' ? m : t === 'trident' ? d : t === 'cane' ? m : m);
      if (t === 'staff') {
        if (w.moon) { c.px(...at(top, -1), glow); c.px(...at(top + 1, -1), glow); c.px(...at(top + 1, 0), glow); c.glow(...at(top + 2, -1), '#ffffff'); }
        else { c.px(...at(top, 0), glow); c.px(...at(top, 1), glow); c.px(...at(top + 1, 0), glow); c.glow(...at(top + 1, 1), '#ffffff'); }
      } else if (t === 'cane') { c.px(...at(top, 0), glow); c.glow(...at(top + 1, 0), '#ffffff'); }
      else if (t === 'hourglass') { for (const p of [-1, 0, 1]) { c.px(...at(top - 1, p), d); c.px(...at(top + 2, p), d); } c.px(...at(top, 0), glow); c.px(...at(top + 1, 0), glow); }
      else if (t === 'trident') { seg(top, top + 1, m); seg(top - 1, top + 1, m, -1); seg(top - 1, top + 1, m, 1); c.px(...at(top - 1, 0), m); }
      else if (t === 'scythe') { for (let k = 1; k <= 4; k++) c.px(...at(top - k * 0.5, -k), k === 4 ? d : m); c.px(...at(top, 0), d); }
      break;
    }
    case 'wand': seg(0, 3, m); { const [x, y] = at(4); c.px(x, y, glow); c.glow(x + 1, y, '#ffffff'); c.glow(x - 1, y, glow); c.glow(x, y - 1, glow); c.glow(x, y + 1, glow); } break;
    case 'pistol': seg(0, 2, m); c.px(...at(0, 1), d); c.px(...at(1, 0), d); break;
    case 'rifle': seg(-3, -1, '#6a4a2a'); seg(0, 6, m); c.px(...at(2, -1), d); c.px(...at(3, -1), d); break;
    case 'crossbow': seg(-1, 3, '#7a4e26'); seg(3, 3, m, -2); seg(3, 3, m, 2); c.line(...at(3, -2), ...at(3, 2), d); c.px(...at(4, 0), glow); break;
    case 'claws': for (const off of [-28, 0, 28]) { const b = (a + off) * DEG; c.line(hx + Math.cos(b), hy + Math.sin(b), hx + Math.cos(b) * 3.4, hy + Math.sin(b) * 3.4, m); } break;
    case 'gauntlet': case 'fists': c.rect(hx - (view === 'side' ? 0 : 1), hy - 1, hx + 1, hy, m); c.px(hx + 1, hy, d); break;
    case 'orb': { const [ox, oy] = [hx + 1, hy - 3 - (P.charge ? 1 : 0)]; c.rect(ox, oy, ox + 1, oy + 1, m); c.px(ox + 1, oy + 1, d); c.glow(ox, oy, '#ffffff'); break; }
    case 'tome': c.rect(hx, hy - 2, hx + 2, hy, m); c.line(hx, hy - 2, hx, hy, d); c.glow(hx + 1, hy - 3, glow); break;
    case 'greatshield': c.rect(hx, hy - 5, hx + 2, hy + 1, m); c.line(hx + 2, hy - 5, hx + 2, hy + 1, d); c.px(hx + 1, hy - 2, glow); break;
    case 'bomb': if (P.hold) { c.rect(hx, hy - 2, hx + 1, hy - 1, m); c.px(hx + 1, hy - 1, d); c.glow(hx + 2, hy - 3, glow); } break;
    case 'bow': {
      const dr = P.draw || 0, bx = hx + 1;
      [[0, -4], [1, -3], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [1, 3], [0, 4]].forEach(([ox, oy]) => c.px(bx + ox, hy + oy, oy === -4 || oy === 4 ? d : m));
      c.line(bx, hy - 4, bx - dr, hy, '#e8e0c8'); c.line(bx - dr, hy, bx, hy + 4, '#e8e0c8');
      if (dr) c.line(bx - dr, hy, bx + 3, hy, '#c8b898'), c.px(bx + 3, hy, '#e6ebf2');
      break;
    }
  }
  return tip;
}
const W_GOLD = '#ffd76a';

function effects(c, s, P, tip, hand) {
  const col = s.fx, el = s.weapon.glow;
  const sm = P.smear;
  if (sm) {
    const L = Math.max(4, LEN[s.weapon.type] || 4);
    for (let ang = sm[0]; ang <= sm[1]; ang += 8) for (const r of [L - 1, L]) c.glow(hand[0] + Math.cos(ang * DEG) * r, hand[1] + Math.sin(ang * DEG) * r, col);
  }
  switch (P.fx) {
    case 'speed': for (const y of [hand[1] - 1, hand[1] + 1]) c.line(hand[0] - 5, y, hand[0] - 3, y, col, true); break;
    case 'spark': { const [x, y] = tip; c.glow(x + 1, y, '#ffffff'); c.glow(x + 2, y, col); c.glow(x + 1, y - 1, col); c.glow(x + 1, y + 1, col); c.glow(x + 2, y - 2, col); c.glow(x + 2, y + 2, col); break; }
    case 'dust': for (const x of [tip[0] - 1, tip[0] + 1, tip[0] + 2]) c.glow(x, 15, '#c8b898'); c.glow(tip[0], 14, '#e8dcc0'); c.glow(tip[0] + 2, 13, '#c8b898'); break;
    case 'charge': c.glow(tip[0], tip[1] - 1, '#ffffff'); c.glow(tip[0] - 1, tip[1], el); c.glow(tip[0] + 1, tip[1], el); c.glow(tip[0], tip[1] - 2, el); break;
    case 'bolt1': case 'bolt2': { const k = P.fx === 'bolt1' ? 3 : 6, x = Math.min(14, tip[0] + k), y = tip[1] + (P.fx === 'bolt1' ? 1 : 2); c.glow(x, y, '#ffffff'); c.glow(x - 1, y, el); c.glow(x + 1, y, el); c.glow(x, y - 1, el); c.glow(x, y + 1, el); c.glow(x - 2, y, col); break; }
    case 'sparkle': c.glow(tip[0] + 1, tip[1] - 1, col); c.glow(tip[0] - 1, tip[1] + 1, col); break;
    case 'muzzle': { const [x, y] = tip; c.glow(x + 1, y, '#ffffff'); c.glow(x + 2, y, el); c.glow(x + 1, y - 1, el); c.glow(x + 1, y + 1, el); break; }
    case 'shot': c.line(Math.min(15, tip[0] + 3), tip[1] + 1, 15, tip[1] + 1, el, true); break;
    case 'smoke': c.glow(tip[0] + 1, tip[1] - 1, '#b0b0b8'); c.glow(tip[0] + 2, tip[1] - 2, '#8a8a94'); break;
    case 'arrow1': c.line(hand[0] + 4, hand[1], hand[0] + 7, hand[1], '#e8e0c8', true); c.glow(hand[0] + 8, hand[1], '#ffffff'); break;
    case 'arrow2': c.line(Math.min(15, hand[0] + 8), hand[1], 15, hand[1], '#e8e0c8', true); break;
    case 'toss1': c.glow(hand[0] + 2, hand[1] - 2, '#3a3a48'); c.glow(hand[0] + 3, hand[1] - 3, el); break;
    case 'toss2': c.glow(12, 7, '#3a3a48'); c.glow(13, 6, el); break;
    case 'boom': for (const [x, y] of [[13, 11], [12, 10], [14, 10], [13, 9], [12, 12], [14, 12], [11, 11], [15, 11]]) c.glow(x, y, (x + y) % 2 ? el : '#ffffff'); break;
  }
}

// ── hair & headgear ──────────────────────────────────────────────────────
function drawHead(c, s, view, h0, h1, hy) {
  // h0..h1: head columns; hy: top row of the face. side view faces right (h1 = front).
  const [hb, hs] = s.hair, [gb, gs] = s.head || s.hair, front = view === 'front', back = view === 'back', side = view === 'side';
  c.rect(h0, hy, h1, hy + 4, s.skin);
  if (side) c.px(h0, hy + 2, s.hair[1]);
  // eyes
  const ey = hy + 2, eyes = s.eyes || EYE;
  if (front) { c.px(h0 + 1, ey, eyes); c.px(h1 - 1, ey, eyes); }
  if (side) c.px(h1 - 1, ey, eyes);
  // hair
  const st = s.hairStyle;
  if (st !== 'bald') {
    c.rect(h0, hy - 1, h1, hy, hb);
    if (side) { c.rect(h0, hy, h0 + 1, hy + 2, hb); c.px(h0, hy + 3, hs); }
    if (front) { c.px(h0, hy + 1, hb); c.px(h1, hy + 1, hb); }
    if (back) c.rect(h0, hy, h1, hy + 4, hb), c.rect(h0, hy + 3, h1, hy + 4, hs);
    if (st === 'spiky') { c.px(h0 + 1, hy - 2, hb); c.px(h0 + 3, hy - 2, hb); if (front || back) c.px(h1 - 1, hy - 2, hb); if (side) c.px(h0 - 1, hy, hb); }
    if (st === 'long') { if (side) c.rect(h0 - 1, hy, h0, hy + 5, hb); if (front) { c.rect(h0 - 1, hy, h0 - 1, hy + 5, hb); c.rect(h1 + 1, hy, h1 + 1, hy + 5, hb); } if (back) c.rect(h0, hy, h1, hy + 6, hb); }
    if (st === 'ponytail') { if (side) c.rect(h0 - 2, hy + 1, h0 - 1, hy + 3, hb); if (back) c.rect(h0 + 2, hy + 4, h0 + 3, hy + 6, hb); }
    if (st === 'topknot') { c.rect(h0 + 2, hy - 3, h0 + 3, hy - 2, hb); c.px(h0 + 2, hy - 2, s.trim); }
    if (st === 'wild') { c.rect(h0 - 1, hy - 2, h1 + (side ? 0 : 1), hy - 1, hb); c.px(h0, hy - 3, hb); c.px(h1 - 1, hy - 3, hb); if (side) c.rect(h0 - 2, hy, h0, hy + 3, hb); }
    if (st === 'short' && side) c.px(h1, hy, hb);
  }
  // headgear
  switch (s.headgear) {
    case 'headband': c.rect(h0, hy + 1, h1, hy + 1, gb); if (side) { c.px(h0 - 1, hy + 1, gb); c.px(h0 - 2, hy + 2, gb); } if (back) c.rect(h0 + 2, hy + 2, h0 + 3, hy + 3, gb); break;
    case 'hood':
      c.rect(h0 - 1, hy - 2, h1, hy, gb);
      if (side) { c.rect(h0 - 1, hy, h0 + 1, hy + 5, gb); c.rect(h0 - 1, hy + 3, h0, hy + 5, gs); c.px(h1, hy, gs); }
      if (front) { c.rect(h0 - 1, hy, h0, hy + 5, gb); c.rect(h1, hy, h1 + 1, hy + 5, gb); c.rect(h0 + 1, hy - 1, h1 - 1, hy - 1, gs); }
      if (back) { c.rect(h0 - 1, hy - 2, h1 + 1, hy + 5, gb); c.rect(h0, hy + 3, h1, hy + 5, gs); }
      break;
    case 'wizard': {
      c.rect(h0 - 1, hy - 1, h1 + 1, hy - 1, gs);
      c.rect(h0 + 1, hy - 2, h1 - 1, hy - 2, gb); c.rect(h0 + 1, hy - 3, h1 - 2, hy - 3, gb); c.rect(h0 + 2, hy - 4, h1 - 2, hy - 4, gb);
      c.px(side ? h0 + 1 : h0 + 2, hy - 5, gb); c.px(h0 + 2, hy - 2, s.trim);
      break;
    }
    case 'helm':
      c.rect(h0, hy - 1, h1, hy + 2, gb); c.rect(h0, hy + 2, h1, hy + 2, gs);
      if (front) { c.rect(h0 + 1, hy + 2, h1 - 1, hy + 2, '#1a1020'); c.rect(h0 + 1, hy + 3, h1 - 1, hy + 4, s.skin); }
      if (side) { c.rect(h0 + 2, hy + 2, h1, hy + 2, '#1a1020'); c.rect(h0, hy + 3, h0 + 1, hy + 4, gs); }
      if (back) c.rect(h0, hy - 1, h1, hy + 4, gb);
      if (s.horns) { c.px(h0 - 1, hy - 1, '#f0e8d0'); c.px(h0 - 1, hy - 2, '#f0e8d0'); if (!side) { c.px(h1 + 1, hy - 1, '#f0e8d0'); c.px(h1 + 1, hy - 2, '#f0e8d0'); } else c.px(h1, hy - 2, '#f0e8d0'); }
      if (s.plume) { c.rect(h0 + 2, hy - 3, h0 + 3, hy - 2, s.plume); if (side) c.px(h0 + 1, hy - 3, s.plume); }
      break;
    case 'horns':
      if (side) { c.px(h0 + 1, hy - 1, gb); c.px(h0, hy - 2, gb); c.px(h0, hy - 3, gs); c.px(h1, hy - 1, gb); c.px(h1 + 1, hy - 2, gs); }
      else { c.px(h0, hy - 1, gb); c.px(h0 - 1, hy - 2, gb); c.px(h0 - 1, hy - 3, gs); c.px(h1, hy - 1, gb); c.px(h1 + 1, hy - 2, gb); c.px(h1 + 1, hy - 3, gs); }
      break;
    case 'cowboy': case 'fedora':
      c.rect(h0 - 1, hy - 1, h1 + 1, hy - 1, gs);
      c.rect(h0 + 1, hy - 3, h1 - 1, hy - 2, gb); c.rect(h0 + 1, hy - 2, h1 - 1, hy - 2, s.headgear === 'fedora' ? '#5a5a66' : '#c89a5a');
      if (s.headgear === 'cowboy') { c.px(h0 - 1, hy - 2, gs); c.px(h1 + 1, hy - 2, gs); }
      break;
    case 'bicorne': c.rect(h0 - 1, hy - 2, h1 + 1, hy - 1, gb); c.rect(h0 + 1, hy - 3, h1 - 1, hy - 3, gb); c.px(h0 + 2, hy - 2, s.trim); break;
    case 'circlet': c.rect(h0, hy, h1, hy, gb); if (!back) c.px(side ? h1 - 1 : h0 + 2, hy, s.trim); break;
    case 'nightcap': c.rect(h0 - 1, hy - 2, h1, hy - 1, gb); c.rect(h0 + 1, hy - 3, h1 - 1, hy - 3, gb); c.px(h0, hy - 4, gb); c.px(h0 - 1, hy - 4, gs); c.px(h0 - 2, hy - 3, '#ffffff'); c.rect(h0 - 1, hy - 1, h1, hy - 1, s.trim); break;
    case 'goggles': c.rect(h0, hy, h1, hy, gb); if (!back) { c.px(side ? h1 - 1 : h0 + 1, hy + 1, s.goggles); if (front) c.px(h1 - 1, hy + 1, s.goggles); } break;
  }
  if (s.mask && !back) c.rect(side ? h0 + 2 : h0 + 1, hy + 3, h1, hy + 4, s.mask);
  if (s.glasses && !back) { if (front) { c.px(h0 + 1, hy + 2, s.glasses); c.px(h1 - 1, hy + 2, s.glasses); c.px(h0 + 2, hy + 2, '#2a2a3a'); } else if (side) c.px(h1 - 1, hy + 2, s.glasses); }
}

// ── one frame ──────────────────────────────────────────────────────────
function renderFrame(s, view, P) {
  const c = canvas(), B = BUILD[s.build][view === 'side' ? 'side' : 'front'];
  const bx = P.bx || 0, by = P.by || 0, legs = P.legs || 0;
  const [t0, t1] = B.t.map(x => x + bx), top = B.top + by, bot = B.bot + by, hy = (B.hy || 3) + by;
  const [h0, h1] = B.head.map(x => x + bx);
  const [lb, ls] = s.legs, [bb, bs] = s.body;
  const capeOn = !!s.cape && view !== 'front';
  if (view === 'side') {
    if (capeOn) { const fl = legs ? 1 : P.fx ? 1 : 0; c.rect(t0 - 1, top, t0, 13 - fl, s.cape[1]); c.px(t0 - 1 - fl, 13 - fl, s.cape[1]); c.rect(t0, top, t0, 12, s.cape[0]); }
    // back leg, torso, front leg
    const bl = B.legB + bx - legs, fl = B.legF + bx + legs;
    c.rect(bl, bot + 1, bl + 1, 14 - (legs < 0 ? 1 : 0), ls); c.rect(bl, 15 - (legs < 0 ? 1 : 0), bl + 1, 15 - (legs < 0 ? 1 : 0), s.boots);
    c.rect(t0, top, t1, bot, bb); c.rect(t0, top, t0, bot, bs); c.rect(t0, bot, t1, bot, s.trim);
    if (s.tie) c.rect(t1, top, t1, top + 2, s.tie);
    if (s.scarf) { c.rect(t0, top, t1, top, s.scarf); c.px(t0 - 1, top + 1, s.scarf); c.px(t0 - 2, top + 2 - (legs ? 1 : 0), s.scarf); }
    c.rect(fl, bot + 1, fl + 1, 14 - (legs > 0 ? 1 : 0), lb); c.rect(fl, 15 - (legs > 0 ? 1 : 0), fl + 2, 15 - (legs > 0 ? 1 : 0), s.boots);
    drawHead(c, s, 'side', h0, h1, hy);
    if (P.hurt) { c.px(h1 - 1, hy + 2, s.skin); c.px(h1 - 1, hy + 1, EYE); c.px(h1, hy + 3, EYE); }
    // off-hand shield sits on the near side of the body
    if (s.off === 'shield') { const sx = t1 - 1 + (s.attack === 'bash' ? (P.hand || [0])[0] : 0); c.rect(sx, top + 1, sx + 2, top + 5, s.offC[0]); c.rect(sx + 2, top + 1, sx + 2, top + 5, s.offC[1]); c.px(sx + 1, top + 3, s.trim); }
    // front arm + weapon
    const [hdx, hdy] = P.hand || [0, 0];
    const sh = [t1 - 1, top + 1], hand = [Math.min(15, t1 + hdx), bot + hdy];
    c.line(sh[0], sh[1], hand[0], hand[1], bs);
    const angle = P.a == null ? restAngle(s.weapon.type) : P.a;
    const tip = drawWeapon(c, s, hand[0], hand[1], angle, P, 'side');
    c.px(hand[0], hand[1], ['gauntlet', 'fists'].includes(s.weapon.type) ? s.weapon.c[0] : s.skin);
    if (s.weapon.type === 'daggers') drawWeapon(c, s, t0 - 1 - hdx * 0.3, bot - 1, 120, P, 'side');
    effects(c, s, P, tip, hand);
  } else {
    // front ('down') and back ('up') views share one symmetric body
    const backView = view === 'back';
    const [la, lb2] = B.legs.map(x => x + bx), liftL = legs > 0 ? 1 : 0, liftR = legs < 0 ? 1 : 0;
    c.rect(la, bot + 1, la + 1, 14 - liftL, lb); c.rect(la, 15 - liftL, la + 1, 15 - liftL, s.boots);
    c.rect(lb2, bot + 1, lb2 + 1, 14 - liftR, lb); c.rect(lb2, 15 - liftR, lb2 + 1, 15 - liftR, s.boots);
    c.rect(t0, top, t1, bot, bb); c.rect(t1, top, t1, bot, bs); c.rect(t0, bot, t1, bot, s.trim);
    if (s.tie && !backView) c.rect((t0 + t1) >> 1, top, (t0 + t1) >> 1, top + 2, s.tie);
    if (s.scarf) c.rect(t0, top, t1, top, s.scarf);
    // arms: the weapon hand is on screen-right in the front view, screen-left in the back view
    const armL = t0 - 1, armR = t1 + 1, swing = legs;
    c.rect(armL, top, armL, bot - 1 + swing, bs); c.px(armL, bot + swing, s.skin);
    drawHead(c, s, backView ? 'back' : 'front', h0, h1, hy);
    if (capeOn) { c.rect(t0, top, t1, 13, s.cape[0]); c.rect(t1, top, t1, 13, s.cape[1]); }
    if (P.hurt && !backView) { c.px(h0 + 1, hy + 2, EYE); c.px(h1 - 1, hy + 2, EYE); c.px(h0 + 2, hy + 3, EYE); }
    if (s.off === 'shield') { const sx = backView ? armR : armL - 1; c.rect(sx, top + 1, sx + 1, top + 4, s.offC[backView ? 1 : 0]); if (!backView) c.px(sx, top + 2, s.trim); }
    const [hdx, hdy] = P.hand || [0, 0];
    const hand = [Math.max(0, Math.min(15, armR + Math.round(hdx * 0.5))), bot - swing + hdy];
    c.line(armR, top, hand[0], hand[1] - 1, bs);
    const angle = P.a == null ? restAngle(s.weapon.type) : P.a;
    const tip = drawWeapon(c, s, hand[0], hand[1], angle, P, 'front');
    c.px(hand[0], hand[1], ['gauntlet', 'fists'].includes(s.weapon.type) ? s.weapon.c[0] : s.skin);
    if (['gauntlet', 'fists'].includes(s.weapon.type)) c.rect(armL - 1, bot + swing - 1, armL, bot + swing, s.weapon.c[0]);
    effects(c, s, P, tip, hand);
  }
  return c;
}

// ── build all frames ───────────────────────────────────────────────────
// Atlas convention (see js/sprite_anim.js): 'left' holds screen-right-facing art, 'right' holds screen-left.
const VIEWS = { down: ['front', false], up: ['back', false], left: ['side', false], right: ['side', true] };
function buildSpec(s) {
  const tiles = [], anim = {};
  for (const state of ['idle', 'walk', 'attack', 'hurt', 'pose']) {
    const keys = poseKeys(s, state);
    anim[state] = {};
    for (const [dir, [view, mirror]] of Object.entries(VIEWS)) {
      const frames = keys.map((P, i) => { const key = `sc_${s.id}_${state}_${dir}_${i}`; tiles.push({ key, rgba: renderFrame(s, view, P).rgba(mirror) }); return key; });
      anim[state][dir] = { frames, durations: DUR[state].slice(0, frames.length) };
    }
  }
  return { tiles, anim };
}

function main() {
  const args = process.argv.slice(2);
  const built = SPECS.map(s => ({ s, ...buildSpec(s) }));
  if (args.includes('--sheet')) return contactSheet(built, args[args.indexOf('--sheet') + 1]);
  const metaPath = path.join(ROOT, 'assets/sprites.json');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  for (const k of Object.keys(meta.frames)) if (k.startsWith('sc_')) delete meta.frames[k];
  for (const k of Object.keys(meta.pokemonAnimations)) if (k.startsWith('sc_')) delete meta.pokemonAnimations[k];
  for (const k of Object.keys(meta.pokemonAnimationFor)) if (k.startsWith('sc_')) delete meta.pokemonAnimationFor[k];
  const old = decodePNG(fs.readFileSync(path.join(ROOT, 'assets/sprites.png')));
  const W = old.w, perRow = W / N;
  const baseRows = Math.max(...Object.values(meta.frames).map(([, y]) => y)) / N + 1;
  const tiles = built.flatMap(b => b.tiles).concat(built.map(b => ({ key: `sc_${b.s.id}`, rgba: b.tiles.find(t => t.key === `sc_${b.s.id}_idle_down_0`).rgba })));
  const H = (baseRows + Math.ceil(tiles.length / perRow)) * N;
  const img = new Uint8ClampedArray(W * H * 4);
  img.set(old.data.subarray(0, Math.min(old.data.length, W * baseRows * N * 4)));
  tiles.forEach((t, i) => {
    const x = (i % perRow) * N, y = (baseRows + Math.floor(i / perRow)) * N;
    for (let r = 0; r < N; r++) img.set(t.rgba.subarray(r * N * 4, (r + 1) * N * 4), ((y + r) * W + x) * 4);
    meta.frames[t.key] = [x, y];
  });
  for (const b of built) { meta.pokemonAnimations[`sc_${b.s.id}`] = b.anim; meta.pokemonAnimationFor[`sc_${b.s.id}`] = `sc_${b.s.id}`; }
  fs.writeFileSync(path.join(ROOT, 'assets/sprites.png'), encodePNG(W, H, img));
  fs.writeFileSync(metaPath, JSON.stringify(meta));
  fs.writeFileSync(path.join(ROOT, 'assets/sprites.js'), 'window.AVSprites = ' + JSON.stringify(meta) + ';\n');
  console.log(`packed ${tiles.length} subclass frames for ${built.length} subclasses; atlas ${W}x${H}`);
}

/** QA sheet: one row per subclass; idle/walk/attack/hurt/pose facing right, then down + up idle, at 4x. */
function contactSheet(built, file) {
  const S = 4, cols = 3 + 4 + 6 + 2 + 2 + 4, cw = N * S + 2, W = cols * cw + 2, H = built.length * cw + 2;
  const img = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) img.set([46, 50, 82, 255], i * 4);
  built.forEach((b, r) => {
    const order = ['idle', 'walk', 'attack', 'hurt', 'pose'].flatMap(st => b.anim[st].left.frames).concat([b.anim.idle.down.frames[0], b.anim.walk.down.frames[1], b.anim.idle.up.frames[0], b.anim.attack.down.frames[3]]);
    order.forEach((key, col) => {
      const t = b.tiles.find(x => x.key === key).rgba, ox = 2 + col * cw, oy = 2 + r * cw;
      for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) {
        const si = (((y / S) | 0) * N + ((x / S) | 0)) * 4; if (!t[si + 3]) continue;
        img.set(t.subarray(si, si + 4), ((oy + y) * W + ox + x) * 4);
      }
    });
  });
  fs.writeFileSync(file, encodePNG(W, H, img));
  console.log(`wrote ${file}`);
}

if (require.main === module) main();
module.exports = { buildSpec, renderFrame };
