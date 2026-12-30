/*
 * Beasts for tools/build_named_sprites.js: named characters no sprite builder body can make (a wolf the size of a house,
 * a centaur, a void worm, a star dragon). Each is drawn here in code, facing right, on 128px frames with the feet on the
 * same line as a 128px LPC frame (row 94), shaded in three tones and outlined like the LPC art; left is the mirror.
 * Clips match an LPC fighter sheet: idle, move, attack, cast, ko and a 13-frame gun row (the beast's roar, so a GUN move
 * still has a pose to aim from).
 * Godot: the sheets import like any LPC sheet (SpriteFrames, clip_dir animations).
 */
'use strict';
const { Canvas } = require('./node_canvas.js');

const F = 128, GROUND = 94;
const COUNTS = { idle: 2, move: 8, attack: 8, cast: 7, ko: 6, gun: 13 };
const META = { idle: { fps: 2, loop: true, anim: 'idle' }, move: { fps: 12, loop: true, anim: 'move' }, attack: { fps: 12, loop: false, anim: 'slash' },
  cast: { fps: 10, loop: false, anim: 'cast' }, ko: { fps: 8, loop: false, anim: 'ko' }, gun: { fps: 16, loop: false, anim: 'shoot' } };
const OUTLINE = [24, 16, 30];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/** A frame you paint shapes onto: every shape is a filled region in one colour; outline() edges the whole figure. */
function painter(F = 128) {
  const c = new Canvas(F, F), d = c.data;
  const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= F || y >= F) return; const o = (y * F + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; };
  const P = {
    c,
    px: (x, y, hex) => put(x, y, rgb(hex)),
    ellipse(cx, cy, rx, ry, hex, rot = 0) {
      const col = rgb(hex), r = Math.max(rx, ry) + 1, cs = Math.cos(rot), sn = Math.sin(rot);
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * cs + dy * sn, v = -dx * sn + dy * cs;
        if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) put(x, y, col);
      }
    },
    poly(pts, hex) {
      const col = rgb(hex), ys = pts.map(p => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y + 0.5 && y2 > y + 0.5) || (y2 <= y + 0.5 && y1 > y + 0.5)) xs.push(x1 + (y + 0.5 - y1) / (y2 - y1) * (x2 - x1)); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) put(x, y, col);
      }
    },
    /** a tapered limb from (x1,y1) to (x2,y2), w1 -> w2 thick */
    limb(x1, y1, x2, y2, w1, hex, w2 = w1) {
      const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) + 1;
      for (let i = 0; i <= n; i++) { const t = i / n; P.ellipse(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, (w1 + (w2 - w1) * t) / 2, (w1 + (w2 - w1) * t) / 2, hex); }
    },
    /** three-tone ellipse: dark rim below, mid body, light catch top-left */
    blob(cx, cy, rx, ry, [dk, md, lt], rot = 0) {
      P.ellipse(cx, cy, rx, ry, dk, rot); P.ellipse(cx, cy - ry * 0.12, rx * 0.9, ry * 0.82, md, rot);
      P.ellipse(cx - rx * 0.25, cy - ry * 0.38, rx * 0.42, ry * 0.3, lt, rot);
    },
    sparkle(x, y, hex) { P.px(x, y, hex); P.px(x - 1, y, hex); P.px(x + 1, y, hex); P.px(x, y - 1, hex); P.px(x, y + 1, hex); },
    outline() {
      const solid = (x, y) => x >= 0 && y >= 0 && x < F && y < F && d[(y * F + x) * 4 + 3];
      const edge = [];
      for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push([x, y]);
      for (const [x, y] of edge) put(x, y, OUTLINE);
    },
  };
  return P;
}
const mirror = src => { const out = new Canvas(F, F); for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { const s = (y * F + x) * 4, t = (y * F + F - 1 - x) * 4; for (let k = 0; k < 4; k++) out.data[t + k] = src.data[s + k]; } return out; };
const ease = t => 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, t))) / 2;
/** How far into a one-shot clip: wind-up (0..1) then strike (1..0) */
const swing = (i, n, peak = 0.55) => { const t = i / Math.max(1, n - 1); return t < peak ? ease(t / peak) : ease((1 - t) / (1 - peak)); };

// ── Garm: the hound of Helheim, a wolf the size of a house ─────────────────────
const GARM = { fur: ['#1d1a22', '#3b3542', '#5d5466'], belly: ['#2b2530', '#4a4150', '#6a6070'], eye: '#ff4a3a', fang: '#efe6d2', mouth: '#5a1420', frost: '#9fd8ff' };
function garm(P, clip, i, n) {
  const step = clip === 'move' ? i / n * Math.PI * 2 : 0, breathe = clip === 'idle' ? i : 0;
  const lunge = clip === 'attack' ? swing(i, n) : 0, howl = clip === 'cast' || clip === 'gun' ? swing(i, n, 0.4) : 0, down = clip === 'ko' ? ease(i / (n - 1)) : 0;
  const bx = 58 + lunge * 12, by = 64 + breathe + down * 16 - lunge * 2, f = GARM.fur;
  const leg = (x, phase, back) => {
    const sw = Math.sin(step + phase) * 6, lift = Math.max(0, -Math.cos(step + phase)) * 4;
    if (down) { P.limb(x, by + 8, x + (back ? -14 : 14) * down, GROUND - 3, 7, f[0], 5); return; }
    const kx = x + sw * 0.4 + (back ? -3 : 2), ky = by + 18 - lift;
    P.limb(x, by + 6, kx, ky, 9, back ? f[0] : f[1], 6);
    P.limb(kx, ky, x + sw - (back ? 2 : -2) + lunge * (back ? -4 : 6), GROUND - 2 - lift, 6, back ? f[0] : f[1], 5);
    P.ellipse(x + sw + lunge * (back ? -4 : 6) + 2, GROUND - 1 - lift, 4, 2, f[0]);
  };
  // far legs, tail, body, near legs, head
  leg(bx - 18, Math.PI, true); leg(bx + 14, 0, true);
  const tail = Math.sin(step * 0.5 + i) * 3 - howl * 4;
  P.limb(bx - 26, by - 4, bx - 42, by - 14 + tail, 9, f[1], 4); P.limb(bx - 40, by - 13 + tail, bx - 48, by - 20 + tail, 5, f[2], 2);
  P.blob(bx - 6, by, 27, 15 - down * 2, f);
  P.blob(bx + 12, by - 4, 16, 16, GARM.belly);
  // a frosted mane of spikes along the back
  for (let k = 0; k < 6; k++) { const x = bx - 22 + k * 7, y = by - 13 - Math.sin(k) * 2; P.poly([[x - 3, y + 3], [x + 1, y - 7 - (k % 2) * 3], [x + 4, y + 3]], k % 2 ? f[2] : f[1]); P.px(x + 1, y - 6 - (k % 2) * 3, GARM.frost); }
  leg(bx - 14, 0, false); leg(bx + 18, Math.PI, false);
  // head: up to howl, forward to bite, flat on the paws when down
  const hx = bx + 30 + lunge * 6, hy = by - 12 - howl * 10 + down * 18, tilt = -howl * 0.7 + lunge * 0.15 + down * 0.1;
  const jaw = clip === 'attack' ? Math.min(1, lunge * 1.6) : howl;
  P.blob(hx, hy, 13, 11, f, tilt);
  const sx = hx + Math.cos(tilt) * 14, sy = hy + Math.sin(tilt) * 14 + 2;
  P.limb(hx + 4, hy + 1, sx, sy - 1, 10, f[1], 7);
  P.limb(hx + 4, hy + 6, sx - 1, sy + 3 + jaw * 6, 7, f[0], 5);                // lower jaw
  if (jaw > 0.2) { P.limb(hx + 6, hy + 4, sx - 2, sy + 1 + jaw * 3, 4, GARM.mouth, 3); P.px(sx - 2, sy + 2, GARM.fang); P.px(sx - 5, sy + 2 + jaw * 4, GARM.fang); }
  P.px(sx + 3, sy - 2, '#0b0a0e'); P.px(sx + 4, sy - 2, '#0b0a0e');           // nose
  P.poly([[hx - 8, hy - 6], [hx - 3, hy - 22 - howl * 2], [hx + 1, hy - 7]], f[1]); P.poly([[hx - 1, hy - 7], [hx + 4, hy - 20 - howl * 2], [hx + 7, hy - 6]], f[2]);
  if (!down || i < n - 1) { P.ellipse(hx + 4, hy - 3, 2.2, 1.4, GARM.eye, tilt); P.px(hx + 5, hy - 4, '#ffd2b0'); }
  if (howl > 0.5) for (let k = 0; k < 3; k++) P.sparkle(sx + 6 + k * 5, sy - 10 - k * 4, GARM.frost);
}

// ── Hecarim: the Shadow of War, a spectral armoured centaur ────────────────────
const HEC = { ghost: ['#123f45', '#1f7a7f', '#59d1c8'], plate: ['#20242e', '#454c5c', '#7d879a'], glow: '#9ff7ea', blade: ['#30373f', '#9aa6b4', '#e4ecf4'] };
function hecarim(P, clip, i, n) {
  const step = clip === 'move' ? i / n * Math.PI * 2 : 0, rear = clip === 'cast' || clip === 'gun' ? swing(i, n, 0.45) : 0;
  const charge = clip === 'attack' ? swing(i, n) : 0, down = clip === 'ko' ? ease(i / (n - 1)) : 0, bob = clip === 'idle' ? i : Math.abs(Math.sin(step)) * -2;
  const hx = 52 + charge * 8, hy = 68 + bob + down * 14, g = HEC.ghost, pl = HEC.plate, tilt = -rear * 0.25;
  const leg = (x, phase, back) => {
    const sw = Math.sin(step + phase) * 7 + charge * (back ? -5 : 7), lift = Math.max(0, -Math.cos(step + phase)) * 5;
    const front = x > hx, ry = rear * (front ? 12 : 0), col = back ? pl[0] : pl[1];
    if (down) { P.limb(x, hy + 4, x + (back ? -15 : 15) * down, GROUND - 3, 8, col, 5); return; }
    const kx = x + sw * 0.45, ky = hy + 15 - lift - ry;
    P.limb(x, hy + 2, kx, ky, 11, col, 7);
    P.limb(kx, ky, x + sw, GROUND - 4 - lift - ry, 6, back ? g[0] : g[1], 5);
    P.ellipse(x + sw + 1, GROUND - 2 - lift - ry, 4.5, 2.5, '#16181e');              // shod hoof
  };
  leg(hx - 20, Math.PI, true); leg(hx + 13, 0, true);
  // ghost-fire tail
  const flick = Math.sin(step + i) * 3;
  P.limb(hx - 26, hy - 6, hx - 40, hy + 2 + flick, 10, g[1], 4); P.limb(hx - 36, hy + flick, hx - 48, hy + 8 + flick, 5, g[2], 1);
  // the horse's barrel in barding: plates and a spectral seam
  P.blob(hx - 3, hy - 2 - rear * 3, 28, 14, pl, tilt);
  P.blob(hx + 18, hy - 5 - rear * 6, 13, 13, pl, tilt);
  for (let k = 0; k < 3; k++) P.ellipse(hx - 16 + k * 12, hy - 1 - rear * 3, 4, 7, pl[2], tilt);
  P.ellipse(hx - 4, hy + 7 - rear * 2, 22, 2.5, g[1], tilt);
  leg(hx - 15, 0, false); leg(hx + 18, Math.PI, false);
  // the rider: a broad armoured torso rising from the chest, pauldrons, a horned helm with a ghost-flame crest
  const tx = hx + 20 + charge * 3, ty = hy - 20 - rear * 10 + down * 8;
  P.limb(tx - 2, ty + 10, tx + 1, ty - 8, 15, pl[1], 13);
  P.blob(tx, ty - 2, 9, 11, pl, 0.1);
  P.blob(tx - 7, ty - 9, 6, 5, pl); P.blob(tx + 8, ty - 9, 6, 5, pl);
  const flame = Math.sin(i * 1.7) * 2;
  P.poly([[tx - 6, ty - 14], [tx - 14, ty - 30 + flame], [tx - 3, ty - 22], [tx - 5, ty - 34 - flame], [tx + 2, ty - 20]], g[2]);
  P.blob(tx + 1, ty - 18, 6.5, 7, pl);
  P.poly([[tx - 3, ty - 22], [tx - 9, ty - 30], [tx - 1, ty - 24]], pl[2]); P.poly([[tx + 3, ty - 23], [tx + 5, ty - 32], [tx + 6, ty - 22]], pl[2]);
  P.ellipse(tx + 4, ty - 18, 3, 1.2, '#0c1418'); P.px(tx + 4, ty - 18, HEC.glow); P.px(tx + 6, ty - 18, HEC.glow);
  // the glaive: held across the body, swept forward and down in the charge, raised to the sky when he rears
  const a = -0.75 + charge * 1.05 - rear * 0.55, gx = tx + 9, gy = ty - 2, L = 34;
  const ex = gx + Math.cos(a) * L, ey = gy + Math.sin(a) * L, bx2 = gx - Math.cos(a) * 18, by2 = gy - Math.sin(a) * 18;
  P.limb(tx - 6, ty - 6, tx - 1, ty + 3, 5, pl[1]);                               // far arm
  P.limb(bx2, by2, ex, ey, 3, '#3a2a1e');
  P.poly([[ex - Math.cos(a) * 2, ey - Math.sin(a) * 2], [ex + Math.cos(a + 2.0) * 9, ey + Math.sin(a + 2.0) * 9], [ex + Math.cos(a) * 15, ey + Math.sin(a) * 15]], HEC.blade[1]);
  P.limb(ex + Math.cos(a) * 3, ey + Math.sin(a) * 3, ex + Math.cos(a) * 12, ey + Math.sin(a) * 12, 1, HEC.blade[2]);
  P.limb(tx + 6, ty - 8, gx, gy, 5, pl[1]);                                        // near arm on the haft
  P.ellipse(gx, gy, 3, 3, pl[2]);
  if (charge > 0.6) for (let k = 0; k < 4; k++) P.sparkle(ex - 6 - k * 6, ey + 2 + k * 3, HEC.glow);
}

// ── Baron Nashor: the void worm of the river pit ───────────────────────────────
const BARON = { hide: ['#2a1238', '#552870', '#8a4aa8'], belly: ['#3e2a50', '#6e5288', '#a088bc'], horn: ['#2a2430', '#6a6070', '#b6aac2'], eye: '#d8ff4a', maw: '#1a0820', spit: '#b4ff5a' };
function baron(P, clip, i, n) {
  const t = clip === 'move' ? i / n * Math.PI * 2 : clip === 'idle' ? i * 1.2 : 0, strike = clip === 'attack' ? swing(i, n, 0.5) : 0;
  const rise = clip === 'cast' || clip === 'gun' ? swing(i, n, 0.4) : 0, down = clip === 'ko' ? ease(i / (n - 1)) : 0, h = hide => hide;
  // the coil on the ground behind, then the neck rising in a curve of segments, then the head
  P.blob(40, GROUND - 8, 30, 10, BARON.hide); P.blob(80, GROUND - 6, 22, 8, BARON.hide);
  for (let k = 0; k < 6; k++) P.poly([[26 + k * 10, GROUND - 16], [30 + k * 10, GROUND - 26 - (k % 2) * 4], [34 + k * 10, GROUND - 16]], BARON.horn[k % 2 ? 1 : 0]);
  const segs = 9, sway = Math.sin(t) * 4;
  const at = k => { const u = k / (segs - 1), lean = strike * 26 * u * u - down * 30 * u; return [44 + u * 28 + lean + sway * u, GROUND - 14 - u * (58 + rise * 10) * (1 - down * 0.85) + strike * 18 * u * u]; };
  for (let k = 0; k < segs; k++) { const [x, y] = at(k), r = 12 - k * 0.6; P.blob(x, y, r + 1, r, BARON.hide); P.ellipse(x + r * 0.5, y + 1, r * 0.45, r * 0.7, BARON.belly[1]); }
  const [hx, hy] = at(segs - 1), open = Math.max(strike, rise) * 1.0;
  P.blob(hx + 4, hy, 15, 11, BARON.hide);
  // horned crest
  P.poly([[hx - 8, hy - 6], [hx - 18, hy - 22], [hx - 2, hy - 9]], BARON.horn[1]); P.poly([[hx - 2, hy - 9], [hx - 6, hy - 26], [hx + 4, hy - 10]], BARON.horn[2]);
  // upper and lower maw, lined with teeth
  P.poly([[hx + 4, hy - 4], [hx + 26, hy - 2 - open * 4], [hx + 6, hy + 4]], BARON.hide[1]);
  P.poly([[hx + 4, hy + 4], [hx + 22, hy + 8 + open * 9], [hx + 2, hy + 10]], BARON.hide[0]);
  if (open > 0.2) { P.poly([[hx + 6, hy + 3], [hx + 22, hy + 1], [hx + 20, hy + 6 + open * 6]], BARON.maw); for (let k = 0; k < 4; k++) P.px(hx + 9 + k * 4, hy + 2 - open, '#f2ecdc'); }
  if (!down || i < n - 2) { P.ellipse(hx + 6, hy - 4, 2.5, 1.6, BARON.eye); P.ellipse(hx - 1, hy - 3, 1.8, 1.2, BARON.eye); }
  if (rise > 0.5) for (let k = 0; k < 4; k++) P.sparkle(hx + 24 + k * 4, hy + 4 - k * 3, BARON.spit);
}

// ── Aurelion Sol: the Star Forger, a coiling dragon of the night sky ───────────
const SOL = { body: ['#101a4a', '#22388a', '#4a6ad0'], belly: ['#2a2070', '#5a46b0', '#9a86e8'], gold: ['#6a4210', '#c08a26', '#fbe08a'], star: '#fff6c8', eye: '#9ff7ff' };
function aurelion(P, clip, i, n) {
  const t = clip === 'move' ? i / n * Math.PI * 2 : clip === 'idle' ? i * 1.5 : i * 0.6, breath = clip === 'attack' ? swing(i, n) : 0;
  const forge = clip === 'cast' || clip === 'gun' ? swing(i, n, 0.45) : 0, down = clip === 'ko' ? ease(i / (n - 1)) : 0, float = Math.sin(t) * 3 * (1 - down);
  // an S-shaped coil of segments from the tail (low, behind) to the head (high, in front)
  const segs = 14, at = k => { const u = k / (segs - 1); return [22 + u * 66 + breath * 8 * u * u, GROUND - 12 - (1 - down) * (Math.sin(u * Math.PI * 1.5 + t * 0.5) * 12 + u * 44 + forge * 6 * u) + float - down * 4]; };
  for (let k = 0; k < segs; k++) {
    const [x, y] = at(k), r = 3 + k * 0.62;
    P.blob(x, y, r + 1, r, SOL.body);
    if (k % 3 === 1) P.poly([[x - 2, y - r + 1], [x, y - r - 5], [x + 2, y - r + 1]], SOL.gold[1]);
  }
  for (let k = 0; k < 9; k++) { const [x, y] = at(1 + (k * 5) % (segs - 2)); P.px(x + (k % 3) - 1, y + (k % 2), SOL.star); }
  const [hx, hy] = at(segs - 1);
  P.blob(hx + 5, hy - 2, 12, 9, SOL.body);
  P.limb(hx + 8, hy - 1, hx + 22, hy + 1 + breath * 2, 9, SOL.body[1], 6);                    // snout
  P.limb(hx + 8, hy + 5, hx + 20, hy + 7 + breath * 6, 6, SOL.body[0], 4);                    // jaw
  // the golden crown of horns
  P.poly([[hx - 4, hy - 8], [hx - 16, hy - 20], [hx + 1, hy - 10]], SOL.gold[1]); P.poly([[hx, hy - 10], [hx - 2, hy - 26], [hx + 6, hy - 10]], SOL.gold[2]);
  P.poly([[hx + 6, hy - 9], [hx + 10, hy - 20], [hx + 11, hy - 8]], SOL.gold[1]);
  if (!down || i < n - 1) { P.ellipse(hx + 10, hy - 4, 2.2, 1.4, SOL.eye); P.px(hx + 11, hy - 5, '#ffffff'); }
  // star breath / a forged star overhead
  if (breath > 0.4) for (let k = 0; k < 5; k++) P.sparkle(hx + 26 + k * 4, hy + 3 + (k % 2) * 3, k % 2 ? SOL.star : SOL.eye);
  if (forge > 0.3) { const r = 3 + forge * 5; P.ellipse(hx + 4, hy - 34, r + 1, r + 1, SOL.gold[1]); P.ellipse(hx + 4, hy - 34, r, r, SOL.star); }
}

// ── Acnologia: the Dragon King, black scales lined with blue ───────────────────
const ACNO = { scale: ['#121219', '#26262f', '#41414f'], wing: ['#0c0c12', '#1c1c26', '#2e2e3c'], line: '#4ab8ff', horn: ['#3a3a44', '#8a8a96', '#d0d0da'], eye: '#ffe14a', breath: '#9fe4ff' };
function acnologia(P, clip, i, n) {
  const step = clip === 'move' ? i / n * Math.PI * 2 : 0, breathe = clip === 'idle' ? i : 0;
  const bite = clip === 'attack' ? swing(i, n) : 0, roar = clip === 'cast' || clip === 'gun' ? swing(i, n, 0.4) : 0, down = clip === 'ko' ? ease(i / (n - 1)) : 0;
  const bx = 50 + bite * 8, by = 70 + breathe + down * 14, f = ACNO.scale, flap = clip === 'move' ? Math.sin(step) * 6 : clip === 'idle' ? i * 2 : -roar * 6;
  // the far wing, raised behind the back
  const wing = (ox, oy, k, col) => {
    const up = (1 - down) * k;
    P.poly([[ox, oy], [ox - 6, oy - 30 * up - flap], [ox - 26, oy - 40 * up - flap], [ox - 34, oy - 16 * up], [ox - 22, oy - 10 * up], [ox - 18, oy - 2], [ox - 8, oy + 4]], col);
    for (let q = 0; q < 3; q++) P.limb(ox - 2, oy - 2, ox - 10 - q * 8, oy - (34 - q * 10) * up - flap * (1 - q / 3), 1, ACNO.wing[0]);
  };
  wing(bx + 4, by - 10, 0.85, ACNO.wing[1]);
  const leg = (x, phase, back) => {
    const sw = Math.sin(step + phase) * 6, lift = Math.max(0, -Math.cos(step + phase)) * 4;
    if (down) { P.limb(x, by + 6, x + (back ? -14 : 14) * down, GROUND - 3, 8, f[0], 6); return; }
    P.limb(x, by + 4, x + sw * 0.4, by + 16 - lift, 10, back ? f[0] : f[1], 7);
    P.limb(x + sw * 0.4, by + 16 - lift, x + sw + bite * (back ? -3 : 5), GROUND - 2 - lift, 7, back ? f[0] : f[1], 6);
    for (let c = 0; c < 3; c++) P.px(x + sw + bite * (back ? -3 : 5) + 2 + c * 2, GROUND - 1 - lift, ACNO.horn[1]);
  };
  leg(bx - 16, Math.PI, true); leg(bx + 14, 0, true);
  // tail, then the body with its blue lines
  P.limb(bx - 24, by - 2, bx - 40, by + 6 + Math.sin(step + i) * 3, 10, f[1], 5); P.limb(bx - 40, by + 6, bx - 52, by + 14, 5, f[2], 2);
  P.blob(bx - 4, by - 2, 26, 14 - down * 2, f);
  for (let k = 0; k < 4; k++) P.limb(bx - 18 + k * 9, by - 10, bx - 14 + k * 9, by + 4, 1, ACNO.line);
  leg(bx - 12, 0, false); leg(bx + 18, Math.PI, false);
  // neck and head
  const hx = bx + 30 + bite * 8, hy = by - 26 - roar * 8 + down * 26, tilt = -roar * 0.6 + bite * 0.2;
  P.limb(bx + 14, by - 6, hx - 4, hy + 4, 12, f[1], 9);
  P.blob(hx, hy, 11, 8, f, tilt);
  const sx = hx + Math.cos(tilt) * 12, sy = hy + Math.sin(tilt) * 12, jaw = Math.max(bite * 1.4, roar);
  P.limb(hx + 3, hy, sx + 3, sy, 8, f[1], 5);
  P.limb(hx + 3, hy + 5, sx + 1, sy + 4 + jaw * 6, 6, f[0], 4);
  if (jaw > 0.25) for (let k = 0; k < 3; k++) P.px(sx - 2 - k * 3, sy + 2 + jaw * 3, '#f2ecdc');
  P.poly([[hx - 6, hy - 4], [hx - 18, hy - 16], [hx - 2, hy - 7]], ACNO.horn[1]); P.poly([[hx - 2, hy - 6], [hx - 8, hy - 20], [hx + 3, hy - 7]], ACNO.horn[2]);
  P.limb(hx - 4, hy + 2, sx, sy - 1, 1, ACNO.line);
  if (!down || i < n - 1) { P.ellipse(hx + 4, hy - 2, 2, 1.3, ACNO.eye, tilt); }
  // the near wing over the body
  wing(bx + 8, by - 8, 1, ACNO.wing[2]);
  if (roar > 0.5 || bite > 0.7) for (let k = 0; k < 5; k++) P.sparkle(sx + 6 + k * 4, sy + 2 - k * (roar > 0.5 ? 3 : 0), ACNO.breath);
}

// ── Palette variants: the same drawn body in another hide (the drawing reads the palette object at draw time) ──
// [base design, palette object, colours]; used for the Souls dragons and beasts and the One Punch Man centipedes.
const VARIANTS = {
  // dragons on the Acnologia body
  seath: ['acnologia', ACNO, { scale: ['#8a96a8', '#c4cedc', '#eef4fa'], wing: ['#6a7890', '#a4b2c6', '#d6e0ec'], line: '#7ae4ff', horn: ['#5a7ab0', '#9ad0f4', '#e4f8ff'], eye: '#3ad8ff', breath: '#bff4ff' }],
  midir: ['acnologia', ACNO, { scale: ['#140e1c', '#2a1e36', '#46345a'], wing: ['#0e0a14', '#201628', '#36263e'], line: '#c23a3a', horn: ['#2a2430', '#5a4e64', '#9a8ea6'], eye: '#ff3a2a', breath: '#b06aff' }],
  wyvern: ['acnologia', ACNO, { scale: ['#3a3424', '#625a3e', '#8e8460'], wing: ['#2e2a1e', '#4e4632', '#6e6448'], line: '#b8a878', horn: ['#4a4436', '#8a826a', '#c6bea2'], eye: '#ff8a2a', breath: '#ffb84a' }],
  placidusax: ['acnologia', ACNO, { scale: ['#3a1210', '#6e2a1a', '#a04a2a'], wing: ['#2a0e0c', '#4e1c14', '#723020'], line: '#f2c04a', horn: ['#6a4a1a', '#c08a2a', '#f8dc8a'], eye: '#ffd84a', breath: '#ffe48a' }],
  bayle: ['acnologia', ACNO, { scale: ['#1c1a1c', '#3a3436', '#5a5254'], wing: ['#141214', '#2a2628', '#423c3e'], line: '#ff7a2a', horn: ['#3a3634', '#7a726c', '#bab0a8'], eye: '#ff9a3a', breath: '#ffc04a' }],
  fortissax: ['acnologia', ACNO, { scale: ['#3a3a42', '#686874', '#9a9aa8'], wing: ['#2a2a32', '#4a4a56', '#6e6e7c'], line: '#ffd84a', horn: ['#5a4a2a', '#a8904a', '#f0dc9a'], eye: '#fff08a', breath: '#fff4a8' }],
  // Bloodborne and Dark Souls beasts on the Garm body
  cleric_beast: ['garm', GARM, { fur: ['#4a4038', '#7a6a5a', '#a8967e'], belly: ['#5a4c40', '#8a7a66', '#b6a48c'], eye: '#ffd84a', frost: '#e8d8b8' }],
  blood_starved: ['garm', GARM, { fur: ['#221c14', '#3e3424', '#5c4e36'], belly: ['#2e2a1c', '#4c442e', '#6a603e'], eye: '#ff3a2a', frost: '#9ad84a' }],
  paarl: ['garm', GARM, { fur: ['#2a2a30', '#4e4e58', '#7a7a86'], belly: ['#3a3a42', '#5e5e6a', '#868694'], eye: '#7ad8ff', frost: '#9fe8ff' }],
  amelia: ['garm', GARM, { fur: ['#8a8478', '#bcb4a6', '#e6e0d4'], belly: ['#9a9284', '#c8c0b0', '#eee8dc'], eye: '#ff4a3a', frost: '#f4f0e8' }],
  laurence: ['garm', GARM, { fur: ['#1a0e0a', '#3a1c12', '#5e2e1a'], belly: ['#2a140c', '#4e2416', '#7a3a1e'], eye: '#ff8a2a', frost: '#ffb84a' }],
  sulyvahn_beast: ['garm', GARM, { fur: ['#2a1a1a', '#4a2c2a', '#6e4440'], belly: ['#3a2422', '#5a3a36', '#80544e'], eye: '#ffb84a', frost: '#c8f0ff' }],
  // serpents and centipedes on the Baron body
  messmer_serpent: ['baron', BARON, { hide: ['#140c0c', '#2e1a18', '#4e2c26'], belly: ['#3a1a14', '#6a2e1e', '#a04a2a'], horn: ['#3a2a1a', '#8a6a3a', '#d8b46a'], eye: '#ff6a2a', spit: '#ff9a3a' }],
  rykard: ['baron', BARON, { hide: ['#1e1a10', '#3e3620', '#625636'], belly: ['#4a2a14', '#7a4620', '#b06a30'], horn: ['#3a3020', '#7a6a4a', '#bcae8a'], eye: '#ff8a2a', spit: '#ff6a2a' }],
  centipede: ['baron', BARON, { hide: ['#2a1410', '#5a2a1e', '#8a4a32'], belly: ['#4a2a1a', '#7a4a2e', '#ac7046'], horn: ['#2a2420', '#5a5048', '#9a8e82'], eye: '#ffd84a', spit: '#c8e84a' }],
  centipede_sage: ['baron', BARON, { hide: ['#121210', '#2c2a24', '#4a463c'], belly: ['#3a2a1a', '#6a4a2e', '#9a7046'], horn: ['#3a3020', '#7a6a4a', '#bcae8a'], eye: '#ff4a3a', spit: '#ff8a3a' }],
  orochi: ['baron', BARON, { hide: ['#101418', '#22303a', '#3e5260'], belly: ['#2a3a2a', '#4a6a46', '#7a9a6e'], horn: ['#2a2a30', '#6a6a74', '#b0b0ba'], eye: '#ffe84a', spit: '#9ff7ea' }],
};
const BASE = { garm, hecarim, baron, aurelion, acnologia };
const DRAW = { ...BASE }, RISE = { garm: 14, hecarim: 22, baron: 30, aurelion: 26, acnologia: 30 };
const CLS = { garm: 'MONSTROSITY', hecarim: 'MONSTROSITY', baron: 'TANK', aurelion: 'MAGE', acnologia: 'MONSTROSITY' };
for (const [id, [base, pal, over]] of Object.entries(VARIANTS)) {
  DRAW[id] = (P, ...a) => { const save = { ...pal }; Object.assign(pal, over); try { BASE[base](P, ...a); } finally { Object.assign(pal, save); } };
  RISE[id] = RISE[base]; CLS[id] = base === 'baron' ? 'MONSTROSITY' : CLS[base];
}

/** Draw a beast's whole sheet: { canvas, record } in the AVLpcData format. */
function draw(id, label) {
  const fn = DRAW[id]; if (!fn) throw new Error('no beast ' + id);
  const rows = [];
  for (const clip of Object.keys(COUNTS)) {
    const right = [];
    for (let i = 0; i < COUNTS[clip]; i++) { const P = painter(); fn(P, clip, i, COUNTS[clip]); P.outline(); right.push(P.c); }
    rows.push({ clip, dir: 'left', list: right.map(mirror) }, { clip, dir: 'right', list: right });
  }
  const W = Math.max(...rows.map(r => r.list.length * F)), canvas = new Canvas(W, rows.length * F), g = canvas.getContext(), clips = {};
  rows.forEach((r, k) => {
    r.list.forEach((fr, i) => g.drawImage(fr, i * F, k * F));
    clips[r.clip] = clips[r.clip] || { ...META[r.clip] };
    clips[r.clip][r.dir] = { y: k * F, f: F, n: r.list.length, feet: GROUND };
  });
  return { canvas, record: { img: null, cls: CLS[id], weapon: 'hands', dual: false, spins: false, shield: null, label, move: null, clips, rise: RISE[id], pad: 0, beast: id } };
}

module.exports = { designs: Object.keys(DRAW), draw, painter };
