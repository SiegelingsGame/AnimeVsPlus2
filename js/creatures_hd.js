/* ANIME VS+ — creatures at 32px (presentation only).
 *
 * The animals and monsters that have no LPC body are drawn here in code at 32x32 (twice the atlas density, closer
 * to the LPC characters beside them): shaded forms lit from the upper left, eye highlights, an outline, and
 * idle / walk / attack / hurt animations. Each replaces the 16px species of the same id registered by
 * js/custom_sprites.js and js/animated_cast.js, so every alias (npc_cat, w_fox, en_Magma Golem, mon_slime_green ...)
 * picks up the new art with no other change.
 *
 *   quadruped   cat, dog, sheep, cow, horse, deer, rabbit, fox, wyrmling, Aurelion
 *   others      chicken, snake, scorpion, bat; slime, ghost, shroomling, floating eye, golem, wisp, beetle
 * Godot: each species exports as a SpriteFrames resource (state_direction animations, 32px frames).
 */
(function (root) {
  'use strict';
  const C = root.AVCustom; if (!C) return;
  const N = 32;
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const shade = (h, k) => '#' + hx(h).map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, '0')).join('');
  const P = (g, x, y, c) => { if (x < 0 || y < 0 || x >= N || y >= N) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const R = (g, x, y, w, h, c) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  /** A shaded ellipse lit from the upper left: highlight, base, a darker underside; `belly` lightens the bottom. */
  function blob(g, cx, cy, rx, ry, base, o = {}) {
    const L = shade(base, 1.22), D = shade(base, 0.7), H = o.hi || shade(base, 1.5);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const lit = -nx * 0.4 - ny * 0.8;
      let c = lit > 0.5 ? L : lit < -0.42 ? D : base;
      if (o.belly && ny > 0.3) c = d > 0.8 ? shade(o.belly, 0.85) : o.belly;
      P(g, x, y, c);
    }
    if (!o.matte) P(g, cx - rx * 0.4, cy - ry * 0.55, H);
  }
  /** A thick line (legs, tails, horns). */
  function stroke(g, x0, y0, x1, y1, w, c) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; R(g, x - w / 2 + 0.5, y - w / 2 + 0.5, w, w, c); }
  }
  /** An eye: dark iris, a white glint; closed (a line) or hurt (an X). */
  function eye(g, x, y, state, col = '#1a1418', size = 2) {
    if (state === 'closed') { R(g, x, y + 1, size, 1, '#1a1418'); return; }
    if (state === 'hurt') { P(g, x, y, '#ffffff'); P(g, x + 1, y + 1, '#ffffff'); P(g, x + 1, y, '#1a1418'); P(g, x, y + 1, '#1a1418'); return; }
    R(g, x, y, size, size, col); P(g, x, y, '#ffffff');
  }
  const ST = (st, i) => ({ walk: st === 'walk', atk: st === 'attack', hurt: st === 'hurt', idle: st === 'idle', blink: st === 'idle' && i === 3 });

  // ── quadrupeds (side-on, facing right) ──────────────────────────────────
  function quad(g, Q, st, i) {
    const s = ST(st, i), len = Q.len || 16, bh = Q.h || 8, leg = Q.leg || 6, lw = Q.legW || 2;
    const lunge = s.atk ? [0, 2, 4, 2][i] : s.hurt ? -2 : 0, hop = Q.hop && s.walk ? [0, 3, 5, 2][i] : 0;
    const bob = s.walk && !Q.hop ? [0, 1, 0, 1][i] : s.idle && i === 2 ? 1 : 0;
    const cx = 15 + lunge + (Q.big ? -1 : 0), cy = 30 - leg - bh / 2 - hop + bob;
    const B = Q.body, D = Q.dark || shade(B, 0.65);
    // wings behind the body
    if (Q.wings) {
      const f = [0, -3, -1, 2][i % 4], wx = cx - 2, wy = cy - bh / 2;
      for (let k = 0; k < 4; k++) stroke(g, wx, wy, wx - 6 + k * 3, wy - 9 + f + Math.abs(k - 1.5), 1, shade(Q.wings, 0.6));
      for (let y = 0; y < 8; y++) R(g, wx - 6 + y * 0.3, wy - 8 + f + y, 9 - y, 1, y < 2 ? shade(Q.wings, 1.2) : Q.wings);
    }
    // legs: the far pair darker, diagonal pairs swing together while walking
    const hips = [cx - len / 2 + 3, cx - len / 2 + 5, cx + len / 2 - 5, cx + len / 2 - 3];
    const swing = s.walk ? [[2, -2, -2, 2], [0, 0, 0, 0], [-2, 2, 2, -2], [0, 0, 0, 0]][i] : s.atk ? [0, 0, 1, 1] : [0, 0, 0, 0];
    const lift = s.walk ? [[0, 1, 1, 0], [0, 0, 0, 0], [1, 0, 0, 1], [0, 0, 0, 0]][i] : [0, 0, 0, 0];
    [0, 2, 1, 3].forEach(k => {
      const far = k === 0 || k === 2, x0 = hips[k], x1 = x0 + swing[k], foot = 30 - lift[k] - hop;
      const c = far ? shade(B, 0.62) : D;
      stroke(g, x0, cy + bh / 4, x1, foot - 1, lw, c);
      R(g, x1 - lw / 2 + 0.5, foot - 1, lw + (Q.hooves ? 0 : 1), 1, Q.hooves || shade(c, 0.75));
    });
    // tail
    const wag = s.idle || s.walk ? [0, -1, 0, 1][i % 4] : 0, tx = cx - len / 2;
    switch (Q.tail) {
      case 'bushy': blob(g, tx - 3, cy - 2 + wag, 4, 3, B, { matte: true }); blob(g, tx - 6, cy - 4 + wag, 2, 2, Q.tailTip || shade(B, 1.4), { matte: true }); break;
      case 'thin': stroke(g, tx, cy - 1, tx - 4, cy - 5 + wag, 1, D); stroke(g, tx - 4, cy - 5 + wag, tx - 3, cy - 8 + wag, 1, D); break;
      case 'short': R(g, tx - 2, cy - 2, 2, 2, D); break;
      case 'fluff': blob(g, tx - 1, cy - 2, 2.5, 2.5, '#f6f2ea', { matte: true }); break;
      case 'long': stroke(g, tx, cy, tx - 7, cy + 2 + wag, 2, D); R(g, tx - 9, cy + 1 + wag, 3, 2, shade(D, 0.8)); break;
      case 'tuft': stroke(g, tx, cy - 1, tx - 2, cy + 6, 1, D); blob(g, tx - 2, cy + 7 + wag, 1.5, 2, Q.mane || shade(D, 0.7), { matte: true }); break;
    }
    // body
    if (Q.wool) {
      blob(g, cx, cy, len / 2, bh / 2 + 1, '#ece6da', { matte: true });
      for (let k = 0; k < 7; k++) blob(g, cx - len / 2 + 2 + k * (len - 4) / 6, cy - bh / 2 + (k % 2), 2.5, 2.2, '#f8f4ec', { matte: true });
    } else blob(g, cx, cy, len / 2, bh / 2, B, { belly: Q.belly });
    if (Q.spots) { blob(g, cx - 3, cy - 1, 2.5, 2, Q.spots, { matte: true }); blob(g, cx + 3, cy + 1, 2, 1.6, Q.spots, { matte: true }); }
    if (Q.stripes) for (let k = -2; k <= 2; k++) stroke(g, cx + k * 3, cy - bh / 2 + 1, cx + k * 3 - 1, cy, 1, Q.stripes);
    if (Q.bristle) for (let x = cx - len / 2 + 2; x < cx + len / 2 - 2; x += 2) R(g, x, cy - bh / 2 - 1 - ((x | 0) % 4 ? 0 : 1), 1, 2, Q.bristle);
    if (Q.scales) for (let x = cx - len / 2 + 3; x < cx + len / 2 - 2; x += 3) P(g, x, cy, shade(B, 1.35));
    // neck and head (front, right)
    const neck = Q.neck || 0, down = (s.atk && Q.butt ? 3 : 0) + (s.idle && i === 2 ? 1 : 0);
    const hxc = cx + len / 2 + (Q.headRx || 3.5) - 1 + (Q.big ? 1 : 0), hyc = cy - bh / 2 - neck + down - (Q.headUp || 0);
    if (neck) { for (let k = 0; k <= neck + 2; k++) blob(g, cx + len / 2 - 2 + k * 0.6, cy - bh / 4 - k, 2.6, 2.6, B, { matte: true }); }
    if (Q.mane) for (let k = 0; k < neck + 5; k++) R(g, cx + len / 2 - 4 + k * 0.6, cy - bh / 2 - k + 1, 2, 2, Q.mane);
    const hrx = Q.headRx || 3.5, hry = Q.headRy || 3;
    blob(g, hxc, hyc, hrx, hry, B, { belly: Q.belly });
    const sn = Q.snout || 0, bite = s.atk && i === 2;
    if (sn) { blob(g, hxc + hrx + sn / 2 - 0.5, hyc + 1, sn / 2 + 0.6, hry * 0.62, Q.snoutColor || shade(B, 1.1), { matte: true }); if (Q.nose) R(g, hxc + hrx + sn - 0.5, hyc, 1.5, 1.5, Q.nose); }
    if (bite) { R(g, hxc + hrx - 1, hyc + hry - 0.5, sn + 1.5, 1.5, '#5a1a1a'); R(g, hxc + hrx, hyc + hry - 0.5, 1, 1, '#ffffff'); }
    // ears / horns
    const ex0 = hxc - hrx * 0.4, ey0 = hyc - hry;
    switch (Q.ear) {
      case 'point': for (let k = 0; k < 3; k++) { R(g, ex0 + k * 0, ey0 - k, 2 - Math.floor(k / 2), 1, D); R(g, ex0 + 3, ey0 - k, 2 - Math.floor(k / 2), 1, D); } P(g, ex0, ey0, shade(B, 1.3)); break;
      case 'round': blob(g, ex0, ey0, 1.6, 1.3, D, { matte: true }); break;
      case 'long': for (let k = 0; k < 7; k++) { R(g, ex0, ey0 - k, 2, 1, B); P(g, ex0 + 1, ey0 - k, shade(B, 1.35)); } for (let k = 0; k < 6; k++) R(g, ex0 + 2.5, ey0 - k, 2, 1, shade(B, 0.85)); break;
      case 'floppy': stroke(g, ex0, ey0 + 1, ex0 - 2, ey0 + 5, 2, D); break;
    }
    const hc = Q.hornColor || '#d8c8a0';
    switch (Q.horns) {
      case 'antler': stroke(g, ex0 + 1, ey0, ex0 + 1, ey0 - 7, 1, '#b8946a'); stroke(g, ex0 + 1, ey0 - 3, ex0 + 4, ey0 - 6, 1, '#b8946a'); stroke(g, ex0 + 1, ey0 - 5, ex0 - 2, ey0 - 8, 1, '#b8946a'); stroke(g, ex0 + 3, ey0 - 1, ex0 + 6, ey0 - 4, 1, '#c8a47a'); break;
      case 'small': R(g, ex0 + 1, ey0 - 2, 1, 2, hc); R(g, ex0 + 4, ey0 - 2, 1, 2, hc); break;
      case 'tusk': stroke(g, hxc + hrx + sn - 1, hyc + hry - 1, hxc + hrx + sn + 1, hyc + hry - 3, 1, '#f4f0e0'); break;
      case 'dragon': stroke(g, ex0, ey0, ex0 - 3, ey0 - 4, 1.5, hc); stroke(g, ex0 + 3, ey0, ex0 + 1, ey0 - 5, 1.5, hc); P(g, ex0 - 3, ey0 - 5, shade(hc, 1.3)); break;
    }
    eye(g, hxc + hrx * 0.25, hyc - hry * 0.3, s.hurt ? 'hurt' : s.blink ? 'closed' : 'open', Q.eye || '#1a1418', Q.big ? 2 : 2);
    if (s.atk && i === 2 && Q.breath) { blob(g, hxc + hrx + sn + 3, hyc + 1, 3, 2, Q.breath, { matte: true }); blob(g, hxc + hrx + sn + 6, hyc, 2, 1.6, shade(Q.breath, 1.4), { matte: true }); }
  }

  // ── chicken ─────────────────────────────────────────────────────────────
  function bird(g, Bd, st, i) {
    const s = ST(st, i), peck = s.atk ? [0, 2, 4, 2][i] : s.walk ? [0, 1, 0, 1][i] : 0;
    const step = s.walk ? i % 2 : 0;
    stroke(g, 14 + step, 23, 13 + step * 2, 29, 1, Bd.legs || '#e8a030'); stroke(g, 18 - step, 23, 18 - step, 29, 1, Bd.legs || '#e8a030');
    R(g, 12 + step * 2, 29, 3, 1, Bd.legs || '#e8a030'); R(g, 17 - step, 29, 3, 1, Bd.legs || '#e8a030');
    blob(g, 8, 15, 3, 4, Bd.tail || shade(Bd.body, 0.85));
    blob(g, 15, 18, 7, 5.5, Bd.body, { belly: shade(Bd.body, 1.1) });
    blob(g, 14, 18, 4, 2.6, shade(Bd.body, 0.82), { matte: true });
    const hxc = 21 + peck, hyc = 11 + peck;
    blob(g, hxc, hyc, 3.2, 3.2, Bd.body);
    R(g, hxc + 3, hyc, 3, 1.5, Bd.beak || '#f0a030'); R(g, hxc + 3, hyc + 1.5, 2, 1, shade(Bd.beak || '#f0a030', 0.8));
    if (Bd.comb) { blob(g, hxc - 0.5, hyc - 3.5, 2, 1.4, Bd.comb, { matte: true }); R(g, hxc + 2, hyc + 2.5, 1.5, 2, Bd.comb); }
    eye(g, hxc + 0.5, hyc - 1, s.hurt ? 'hurt' : s.blink ? 'closed' : 'open', '#1a1418', 1);
  }

  // ── serpents ────────────────────────────────────────────────────────────
  function serpent(g, S, st, i) {
    const s = ST(st, i), ph = i / 4 * Math.PI * 2, rear = s.atk ? [0, 4, 8, 4][i] : 0;
    const yAt = x => 25 + Math.sin(x * 0.42 + ph) * 2.2 - (x > 18 ? rear * (x - 18) / 8 : 0);
    for (let x = 3; x <= 24; x++) {
      const y = yAt(x), w = x < 7 ? 1 + (x - 3) * 0.6 : 3.4;
      for (let k = 0; k < w * 2; k++) P(g, x, y - w + k, k < w * 0.5 ? shade(S.body, 1.25) : k > w * 1.4 ? (S.belly || shade(S.body, 1.4)) : S.body);
      if (S.pattern && x % 4 === 0) { P(g, x, y - 1, S.pattern); P(g, x + 1, y, S.pattern); }
    }
    const hy = yAt(24) - 1, hxc = 26 + (s.atk && i === 2 ? 2 : 0);
    if (S.hood) blob(g, hxc - 3, hy, 3, 4.5, S.hood);
    blob(g, hxc, hy, 3.6, 2.8, S.body, { belly: S.belly });
    eye(g, hxc + 0.5, hy - 1.5, s.hurt ? 'hurt' : 'open', S.eye || '#f0d030', 1);
    if (i % 2 === 0 || s.atk) { R(g, hxc + 3.5, hy + 0.5, 2, 1, '#e83a4a'); P(g, hxc + 5.5, hy, '#e83a4a'); P(g, hxc + 5.5, hy + 1.5, '#e83a4a'); }
  }

  // ── scorpion ────────────────────────────────────────────────────────────
  function scorpion(g, Sc, st, i) {
    const s = ST(st, i), B = Sc.body, D = shade(B, 0.62), legs = s.walk ? i % 2 : 0, sting = s.atk ? [0, 2, 4, 2][i] : 0;
    for (let k = 0; k < 4; k++) { const lx = 10 + k * 3; stroke(g, lx, 24, lx - 2 + (legs ^ (k % 2)) * 2, 29, 1, D); }
    blob(g, 15, 23, 7, 3.5, B);
    for (let k = 0; k < 3; k++) R(g, 11 + k * 3, 21, 1, 4, D);
    const seg = [[8, 22], [5, 19], [4, 15], [5, 11 - sting], [8, 9 - sting]];
    seg.forEach(([x, y], k) => blob(g, x, y, 2.2 - k * 0.15, 2, B));
    stroke(g, 9, 8 - sting, 12 + sting, 8 - sting, 1, Sc.sting || '#e83a4a'); P(g, 13 + sting, 9 - sting, Sc.sting || '#e83a4a');
    const pinch = s.idle ? i % 2 : s.atk ? 1 : 0;
    stroke(g, 21, 22, 24, 20, 2, B); blob(g, 26, 19 - pinch, 2.4, 1.6, B); blob(g, 26, 22 + pinch, 2.2, 1.4, D);
    eye(g, 19, 20, s.hurt ? 'hurt' : 'open', '#1a1418', 1);
  }

  // ── bat ─────────────────────────────────────────────────────────────────
  function bat(g, P5, st, i) {
    const s = ST(st, i), flap = s.hurt ? 2 : [0, -3, -1, 3][i % 4], bob = [0, 1, 2, 1][i % 4] + (s.atk ? [0, 2, 4, 2][i] : 0);
    const cx = 16, cy = 13 + bob, body = P5[0], mem = shade(body, 0.75), bone = shade(body, 0.5);
    for (const side of [-1, 1]) {
      const tip = [cx + side * 14, cy - 4 + flap * 1.3];
      for (let k = 0; k < 9; k++) { const t = k / 8, x = cx + side * (3 + t * 11), top = cy - 2 + (tip[1] - cy + 2) * t, bot = cy + 3 + flap * 0.4 - Math.sin(t * Math.PI) * 2 + t * 2; R(g, Math.min(x, x + side), top, 1.2, bot - top, mem); }
      stroke(g, cx + side * 3, cy - 1, tip[0], tip[1], 1, bone); stroke(g, cx + side * 6, cy, cx + side * 8, cy + 4, 1, bone); stroke(g, cx + side * 10, cy - 1 + flap * 0.6, cx + side * 12, cy + 4, 1, bone);
    }
    blob(g, cx, cy + 1, 3.5, 4.5, body);
    R(g, cx - 3, cy - 6, 1.5, 3, body); R(g, cx + 2, cy - 6, 1.5, 3, body);
    eye(g, cx - 2, cy - 1, s.hurt ? 'hurt' : 'open', P5[4] || '#ffe070', 1); eye(g, cx + 1, cy - 1, s.hurt ? 'hurt' : 'open', P5[4] || '#ffe070', 1);
    P(g, cx - 1, cy + 2, '#ffffff'); P(g, cx + 1, cy + 2, '#ffffff');
  }

  // ── monsters ────────────────────────────────────────────────────────────
  function slime(g, Pa, st, i) {
    const s = ST(st, i);
    let w = 22, h = 15, lift = 0, ex = 0;
    if (s.idle) { h = [15, 14, 15, 16][i]; w = [22, 23, 22, 21][i]; }
    if (s.walk) { lift = [0, 4, 6, 2][i]; h = [13, 17, 17, 15][i]; w = [24, 20, 20, 22][i]; }
    if (s.atk) { w = [21, 25, 28, 23][i]; h = [17, 13, 11, 15][i]; ex = [0, 1, 3, 1][i]; }
    if (s.hurt) { w = 26; h = 10; }
    const cx = 16 + ex, base = 30 - lift, cy = base - h / 2;
    if (lift) { g.globalAlpha = 0.25; R(g, 9, 30, 14, 1, '#000000'); g.globalAlpha = 1; }   // its shadow while it hops
    // a dome: an ellipse cut flat at the bottom
    for (let y = Math.floor(base - h); y <= base; y++) for (let x = Math.floor(cx - w / 2); x <= Math.ceil(cx + w / 2); x++) {
      const nx = (x + 0.5 - cx) / (w / 2), ny = (y + 0.5 - (base - h * 0.55)) / (h * 0.58);
      if (nx * nx + ny * ny > 1 && y < base - 2) continue; if (Math.abs(nx) > 1) continue;
      const lit = -nx * 0.35 - ny * 0.8;
      P(g, x, y, lit > 0.45 ? Pa[2] : lit < -0.5 ? Pa[1] : Pa[0]);
    }
    blob(g, cx - w * 0.22, base - h * 0.75, 2.5, 1.6, '#ffffff', { matte: true });
    P(g, cx - w * 0.3, base - h * 0.55, '#ffffff');
    const ey = base - h * 0.5;
    if (s.hurt) { eye(g, cx - 4, ey, 'hurt'); eye(g, cx + 3, ey, 'hurt'); }
    else if (s.blink) { R(g, cx - 4, ey + 1, 2, 1, Pa[3]); R(g, cx + 3, ey + 1, 2, 1, Pa[3]); }
    else { R(g, cx - 4 + ex * 0.5, ey - 1, 2, 3, Pa[3]); R(g, cx + 3 + ex * 0.5, ey - 1, 2, 3, Pa[3]); P(g, cx - 4 + ex * 0.5, ey - 1, '#ffffff'); P(g, cx + 3 + ex * 0.5, ey - 1, '#ffffff'); }
    if (s.atk && i === 2) R(g, cx - 1, ey + 3, 4, 2, Pa[3]);
  }
  function ghost(g, Pa, st, i) {
    const s = ST(st, i), bob = [0, 1, 2, 1][i % 4], y0 = 4 + bob - (s.atk ? [0, 1, 2, 1][i] : 0), wide = s.atk ? [0, 1, 3, 2][i] : 0;
    if (s.hurt && i === 1) g.globalAlpha = 0.5;
    const cx = 16, rx = 8 + wide;
    blob(g, cx, y0 + 8, rx, 8, Pa[0]);
    R(g, cx - rx, y0 + 8, rx * 2 + 1, 10, Pa[0]); R(g, cx - rx, y0 + 8, 2, 10, Pa[1]); R(g, cx + rx - 1, y0 + 8, 2, 10, shade(Pa[0], 0.85));
    for (let x = cx - rx; x <= cx + rx; x++) { const wv = Math.round(Math.sin((x + i * 2) * 0.9) * 1.5); R(g, x, y0 + 18, 1, 2 + wv, (x + i) % 3 ? Pa[0] : Pa[1]); }
    blob(g, cx - 3, y0 + 5, 2, 1.4, Pa[2], { matte: true });
    R(g, cx - 4, y0 + 8, 2, 4, Pa[3]); R(g, cx + 3, y0 + 8, 2, 4, Pa[3]);
    if (!s.hurt) { P(g, cx - 4, y0 + 8, '#ffffff'); P(g, cx + 3, y0 + 8, '#ffffff'); }
    if (s.atk && i > 0) blob(g, cx, y0 + 15, 2, 1.5 + wide * 0.6, Pa[3], { matte: true }); else R(g, cx - 1, y0 + 14, 3, 1, Pa[1]);
    g.globalAlpha = 1;
  }
  function shroom(g, Pa, st, i) {
    const s = ST(st, i), bob = s.idle ? [0, 0, 1, 0][i] : 0, lean = s.atk ? [0, 2, 4, 2][i] : 0, sq = s.hurt ? 3 : 0;
    const step = s.walk ? [0, 1, 0, -1][i] : 0;
    R(g, 11 + step, 28, 4, 2, '#7a5a34'); R(g, 18 - step, 28, 4, 2, '#7a5a34');
    blob(g, 16 + lean * 0.4, 22, 5, 6, '#efe2c4', { matte: true });
    R(g, 12 + lean * 0.4, 19, 2, 8, '#d8c8a0');
    eye(g, 14 + lean * 0.4, 20, s.hurt ? 'hurt' : s.blink ? 'closed' : 'open'); eye(g, 18 + lean * 0.4, 20, s.hurt ? 'hurt' : s.blink ? 'closed' : 'open');
    R(g, 15 + lean * 0.4, 24, 3, 1, '#8a6a4a');
    const cy = 12 + bob + sq, cx = 16 + lean;
    for (let y = -7; y <= 2; y++) for (let x = -12; x <= 12; x++) {
      const nx = x / 12, ny = y / 7.5; if (nx * nx + ny * ny > 1 && y < 2) continue; if (Math.abs(nx) > 1 || (y === 2 && Math.abs(nx) > 0.92)) continue;
      const lit = -nx * 0.4 - ny * 0.8; P(g, cx + x, cy + y - sq * 0.3, lit > 0.45 ? Pa[2] : lit < -0.35 ? Pa[1] : Pa[0]);
    }
    for (const [dx, dy, r] of [[-6, -3, 1.6], [1, -5, 1.4], [6, -1, 1.5], [-2, 0, 1.1]]) blob(g, cx + dx, cy + dy, r, r * 0.8, '#ffffff', { matte: true });
    R(g, cx - 11, cy + 2, 22, 1, shade(Pa[1], 0.8));
  }
  function floatEye(g, Pa, st, i) {
    const s = ST(st, i), bob = [0, 1, 1, 0, -1, -1][i % 6], cx = 16, cy = 13 + bob;
    const sway = [0, 1, 0, -1][i % 4];
    for (const [dx, len] of [[-4, 7], [0, 9], [4, 6]]) stroke(g, cx + dx, cy + 8, cx + dx + sway * (dx ? 1 : 0.5), cy + 8 + len, 1.5, Pa[1]);
    blob(g, cx, cy, 10, 9.5, '#f2ede6', { hi: '#ffffff' });
    for (const [x0, y0, x1, y1] of [[-8, -3, -5, -1], [7, 3, 4, 2], [-6, 5, -3, 3]]) stroke(g, cx + x0, cy + y0, cx + x1, cy + y1, 1, '#d86a6a');
    if (s.blink || (s.hurt && i === 0)) { R(g, cx - 9, cy - 1, 18, 2, Pa[1]); R(g, cx - 8, cy - 3, 16, 2, shade(Pa[1], 1.2)); return; }
    const look = s.idle ? [0, 2, 2, 0, -2, -2][i] : s.atk ? 2 : [0, 2, 0, -2][i], r = s.atk ? [4, 5, 6, 5][i] : 4.5;
    blob(g, cx + look, cy, r, r, Pa[0]); blob(g, cx + look, cy, r * 0.45, r * 0.45, Pa[3], { matte: true });
    R(g, cx + look - r * 0.5, cy - r * 0.6, 2, 2, '#ffffff');
    if (s.atk && i === 2) { R(g, cx + look + r, cy - 1, 8, 2, Pa[4]); R(g, cx + look + r, cy - 0.5, 8, 1, '#ffffff'); }
  }
  function golem(g, Pa, st, i) {
    const s = ST(st, i), pulse = s.idle ? [0, 1, 1, 0][i] : 0, slam = s.atk ? [0, -4, -6, 3][i] : 0, step = s.walk ? [0, 2, 0, -2][i] : 0;
    const B = Pa[0], D = Pa[1], L = Pa[2], glow = pulse ? Pa[4] : Pa[3];
    // legs
    blob(g, 11 + step, 26, 4, 4, D, { matte: true }); blob(g, 21 - step, 26, 4, 4, D, { matte: true });
    // arms
    blob(g, 4, 18 + Math.min(0, slam) + Math.max(0, slam), 3.5, 6, D); blob(g, 28, 18 + Math.min(0, slam) + Math.max(0, slam), 3.5, 6, D);
    // body and head: stacked rock
    blob(g, 16, 18, 10, 8, B); blob(g, 16, 7, 7, 5.5, B);
    for (const [x0, y0, x1, y1] of [[10, 14, 13, 18], [20, 15, 22, 20], [12, 5, 14, 8]]) stroke(g, x0, y0, x1, y1, 1, D);
    blob(g, 16, 18, 3, 3, glow, { matte: true }); P(g, 15, 17, '#ffffff');
    if (s.hurt) { eye(g, 13, 6, 'hurt'); eye(g, 18, 6, 'hurt'); }
    else { R(g, 13, 6, 2, 2, glow); R(g, 18, 6, 2, 2, glow); }
    blob(g, 13, 13, 2, 1, L, { matte: true });
  }
  function wisp(g, Pa, st, i) {
    const s = ST(st, i), flare = s.atk ? [0, 2, 4, 2][i] : 0, bob = [0, 1, 0, -1][i % 4], cy = 20 + bob;
    const tips = [[16, 3], [14, 5], [18, 4], [15, 4]][i % 4];
    const layer = (rx, ry, col, tipK) => {
      blob(g, 16, cy, rx + flare * 0.5, ry, col, { matte: true });
      for (let y = 0; y < 10 + flare; y++) { const t = y / (10 + flare), x = 16 + (tips[0] - 16) * t, w = (rx + flare * 0.4) * (1 - t) * tipK; R(g, x - w, cy - ry + 1 - y, w * 2, 1, col); }
    };
    layer(8, 7, Pa[1], 1); layer(6, 5.5, Pa[0], 0.85); layer(3.5, 3.5, Pa[2], 0.6);
    eye(g, 13, cy - 1, s.hurt ? 'hurt' : 'open', Pa[3]); eye(g, 18, cy - 1, s.hurt ? 'hurt' : 'open', Pa[3]);
    for (let k = 0; k < 3; k++) P(g, 9 + k * 7 + (i % 2) * 2, cy - 12 - ((i + k) % 3) * 2 - flare, Pa[4]);
  }
  function beetle(g, Pa, st, i) {
    const s = ST(st, i), ram = s.atk ? [0, 2, 5, 2][i] : 0, legs = s.walk || s.idle ? i % 2 : 0, cx = 14 + ram;
    for (let k = 0; k < 3; k++) { const lx = cx - 5 + k * 5; stroke(g, lx, 25, lx - 2 + (legs ^ (k % 2)) * 3, 30, 1, shade(Pa[1], 0.7)); }
    blob(g, cx, 20, 10, 7, Pa[0]);
    R(g, cx, 13, 1, 13, Pa[1]);
    stroke(g, cx - 6, 16, cx - 2, 15, 1, Pa[2]); stroke(g, cx + 3, 15, cx + 6, 17, 1, shade(Pa[0], 1.3));
    blob(g, cx + 11, 21, 4, 3.5, Pa[1]);
    stroke(g, cx + 13, 19, cx + 16, 13, 1.5, Pa[4]); P(g, cx + 16, 12, shade(Pa[4], 1.3));
    eye(g, cx + 12, 20, s.hurt ? 'hurt' : 'open', Pa[3], 1);
  }

  // ── registration ────────────────────────────────────────────────────────
  const FR = { idle: 4, walk: 4, attack: 4, hurt: 2 };
  const DUR = { idle: [420, 260, 420, 140], walk: [120, 120, 120, 120], attack: [110, 110, 140, 150], hurt: [180, 180] };
  const reg = (id, draw, frames) => C.registerSpecies(id, { size: N, sideOnly: true, frames: frames || FR, durations: frames ? undefined : DUR, draw });
  const Q = spec => (g, st, i) => quad(g, spec, st, i);

  reg('beast_cat', Q({ body: '#d8903a', dark: '#9a5a1a', belly: '#f6d6a8', stripes: '#b0702a', len: 13, h: 7, leg: 5, ear: 'point', tail: 'thin', headRx: 3.8, headRy: 3.4, eye: '#3a8a3a' }));
  reg('beast_dog', Q({ body: '#a87040', dark: '#6a4420', belly: '#ecd0a0', len: 15, h: 8, leg: 6, ear: 'floppy', tail: 'thin', snout: 3, nose: '#1a1418', headRx: 3.8 }));
  reg('beast_chicken', (g, st, i) => bird(g, { body: '#f6f2ea', tail: '#dcd4c6', beak: '#f0a030', comb: '#e83a3a', legs: '#e8a030' }, st, i));
  reg('beast_sheep', Q({ body: '#3a3030', dark: '#2a2222', len: 16, h: 9, leg: 5, wool: true, ear: 'round', headRx: 3.4, headRy: 3, snout: 1, tail: 'none' }));
  reg('beast_cow', Q({ body: '#f2eee6', dark: '#3a3030', belly: '#f8dcd4', spots: '#2a2424', len: 19, h: 10, leg: 6, ear: 'round', horns: 'small', tail: 'tuft', snout: 2, snoutColor: '#f0b8b0', nose: '#8a4a4a', hooves: '#3a3030', headRx: 4.2, headRy: 3.6 }));
  reg('beast_horse', Q({ body: '#8a5a2e', dark: '#5a3818', belly: '#a87040', mane: '#2a1a10', len: 18, h: 8, leg: 10, neck: 4, ear: 'point', tail: 'tuft', snout: 3, nose: '#2a1a10', hooves: '#2a1a10', headRx: 3.8, headRy: 3 }));
  reg('beast_deer', Q({ body: '#b07a48', dark: '#7a4a24', belly: '#f2dcb4', spots: '#f2dcb4', len: 16, h: 7, leg: 10, neck: 3, ear: 'point', horns: 'antler', tail: 'short', snout: 2, nose: '#2a1a10', hooves: '#3a2a1a' }));
  reg('beast_rabbit', Q({ body: '#c8b8a0', dark: '#8a7a6a', belly: '#f6eee2', len: 10, h: 7, leg: 2, legW: 3, ear: 'long', tail: 'fluff', headRx: 3.4, hop: true }));
  reg('beast_fox', Q({ body: '#e0702a', dark: '#9a4010', belly: '#faeadc', len: 14, h: 7, leg: 5, ear: 'point', tail: 'bushy', tailTip: '#ffffff', snout: 4, nose: '#1a1418', headRx: 3.6 }));
  reg('beast_snake', (g, st, i) => serpent(g, { body: '#5a9a3a', belly: '#c8e0a0', pattern: '#3a6a2a' }, st, i));
  reg('beast_scorpion', (g, st, i) => scorpion(g, { body: '#b0702a', sting: '#e83a4a' }, st, i));
  reg('beast_bat', (g, st, i) => bat(g, ['#7a5a4a', '#4a3428', '#a88a70', '#ffe070', '#f0d0a0'], st, i));

  // monsters: every mon_<species>_<variant> drawn at 32px with its palette
  const PAINT = { slime, ghost, shroom, eye: floatEye, golem, wisp, beetle, bat: (g, Pa, st, i) => bat(g, [Pa[0], Pa[1], Pa[2], Pa[3], Pa[4]], st, i) };
  for (const key of C.MONSTERS) {
    const [, sp, v] = key.split('_'), paint = PAINT[sp]; if (!paint) continue;
    const pal = C.PAL[v];
    reg(key, (g, st, i) => paint(g, pal, st, i), sp === 'eye' ? { idle: 6, walk: 4, attack: 4, hurt: 2 } : null);
  }
  // creature enemies (the ones without an LPC body)
  reg('foe_magma_golem', (g, st, i) => golem(g, ['#6a4a3a', '#3a2420', '#a0705a', '#ffb03a', '#ff5a2a'], st, i));
  reg('foe_riot_mech', (g, st, i) => golem(g, ['#6a7a8a', '#3a4450', '#a8b4c0', '#3ae8ff', '#e8c040'], st, i));
  reg('foe_chrono_wraith', (g, st, i) => ghost(g, ['#e8c040', '#9a7a1a', '#fff0a0', '#2a1a06', '#7fe0ff'], st, i));
  reg('foe_star_eater', (g, st, i) => floatEye(g, ['#5a3aa8', '#1a1034', '#9a8ae8', '#ffffff', '#ffe070'], st, i), { idle: 6, walk: 4, attack: 4, hurt: 2 });
  reg('foe_wyrmling', Q({ body: '#3ac8b0', dark: '#1a7a6a', belly: '#a8f2e2', scales: true, len: 14, h: 7, leg: 4, horns: 'dragon', hornColor: '#e8f0d0', wings: '#2aa890', tail: 'long', snout: 2, eye: '#ffe070', breath: '#7ff6ff' }));
  reg('boss_aurelion', Q({ body: '#e8c040', dark: '#9a7a1a', belly: '#fff2a8', scales: true, len: 18, h: 9, leg: 6, neck: 4, big: true, horns: 'dragon', hornColor: '#ffffff', wings: '#f0d060', tail: 'long', snout: 3, nose: '#5a3a0a', eye: '#5a2a9a', breath: '#ffe070', headRx: 4.2, headRy: 3.4 }));
})(window);
