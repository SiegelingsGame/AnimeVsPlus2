/* ANIME VS+ — the animated cast (presentation only).
 *
 * Every character that used a still atlas sprite now animates: townspeople, town animals and wildlife, every
 * enemy and boss, and the named recruit heroes. Pokémon keep their own animations. Each design is drawn here in
 * code (16x16, outlined like the atlas) and registered with js/custom_sprites.js; the old atlas key is aliased to
 * it, so the world, battles and icons all switch over without any change to saves or game data.
 *
 *   humans   drawHuman(spec): body, skin, hair style, outfit (tunic / robe / armour / apron / overalls / coat),
 *            headwear, beard, glasses, mask, cape, wings and a held prop; idle (breath, blink), walk, attack, hurt,
 *            facing down / up / left / right.
 *   beasts   drawQuad (boar, hound, wolf, fox, deer, dog, cat, sheep, cow, horse, rabbit, wyrmling, dragon),
 *            drawSerpent, drawBird, drawScorpion; the golem, eye and ghost reuse js/custom_sprites.js monsters.
 *
 * Townspeople come in variants per role: 15 for the everyday roles (villagers, farmers, merchants, shop and inn
 * keepers, kids, elders, scholars, kings, queens, ...) and 10 for the specialist roles (guards, captains, wizards,
 * doctors, detectives, police, dealers, blacksmiths, miners). A named NPC always gets the same variant (from their
 * name): AVCustom.npcVariant('npc_guard', 'Guard Holt') -> 'hum_guard_4'.
 * Godot: each species exports as a SpriteFrames resource (state_direction animations).
 */
(function (root) {
  'use strict';
  const C = root.AVCustom; if (!C) return;
  const px = (g, x, y, w, h, c) => { if (!c || w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  // ── palettes ─────────────────────────────────────────────────────────────
  const SKIN = ['#f8dcc0', '#eebf98', '#d49a6a', '#a86f45', '#7a4a2c', '#f2cfa8'];
  const HAIR = ['#2a2420', '#5a3820', '#8a5a2e', '#d8b050', '#b0402a', '#e4e4e8', '#9a9aa2', '#3a5aa8', '#d870a0', '#3a7a4a'];
  const CLOTH = ['#c0392b', '#d86a2a', '#e0b030', '#4a9a3a', '#2a7a6a', '#2f6ab0', '#3a3a8a', '#7a3a9a', '#a83a6a', '#8a5a32', '#5a6a3a', '#6a6a72', '#e8e0d0', '#2a2a30'];
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  // ── humans ───────────────────────────────────────────────────────────────
  /*
   * spec: skin, hair, hairStyle (short|spiky|long|ponytail|bun|bald|braids|curly|wild), top, bottom, shoes, trim,
   * robe (long robe / dress), armor, apron, overalls, coat, cape, hat (+hatColor), beard, glasses, mask, wings,
   * prop (+propColor), kid, big, eyes, float, fur (no clothes: top/bottom are the fur colour), ribs (skeleton).
   */
  function drawHuman(g, S, st, i, dir) {
    const kid = !!S.kid, big = !!S.big;
    const walk = st === 'walk', atk = st === 'attack', hurt = st === 'hurt', idle = st === 'idle';
    const bob = (walk && (i === 1 || i === 3) ? 1 : 0) + (S.float ? Math.round(Math.sin(i / 4 * Math.PI * 2) * 1) - 1 : 0);
    const lean = hurt ? (dir === 'r' ? -1 : 0) : atk && dir === 'r' ? [0, 1, 1, 0][i] : 0;
    const top = (kid ? 4 : 1) + bob, headH = 6, torsoTop = top + headH, torsoH = kid ? 3 : 4 + (big ? 1 : 0), legTop = torsoTop + torsoH;
    const legH = 16 - legTop, side = dir === 'r', back = dir === 'u';
    const tw = big ? 8 : 6, tx = 8 - tw / 2 + lean;               // torso
    const hx = 5 + lean;                                           // head x (6 wide)
    const top2 = S.top, topD = shade(S.top, 0.7), bot = S.bottom || shade(S.top, 0.6), botD = shade(bot, 0.7), shoes = S.shoes || '#3a2a20';
    const skin = S.skin, skinD = shade(skin, 0.82);
    const blink = idle && i === 3;

    // wings and cape sit behind the body
    if (S.wings) {
      const flap = idle || walk ? [0, -1, 0, 1][i % 4] : atk ? -1 : 1;
      if (!side) { px(g, tx - 3, torsoTop - 1 + flap, 3, 4, S.wings); px(g, tx + tw, torsoTop - 1 + flap, 3, 4, S.wings); px(g, tx - 4, torsoTop + flap, 1, 2, shade(S.wings, 0.8)); px(g, tx + tw + 3, torsoTop + flap, 1, 2, shade(S.wings, 0.8)); }
      else { px(g, tx - 3, torsoTop - 2 + flap, 4, 5, S.wings); px(g, tx - 4, torsoTop - 1 + flap, 1, 3, shade(S.wings, 0.8)); }
    }
    if (S.cape) {
      if (back) px(g, tx - 1, torsoTop, tw + 2, torsoH + legH - 1, S.cape);
      else if (side) px(g, tx - 2, torsoTop, 2, torsoH + legH - 2, S.cape);
      else { px(g, tx - 1, torsoTop, 1, torsoH + 2, shade(S.cape, 0.8)); px(g, tx + tw, torsoTop, 1, torsoH + 2, shade(S.cape, 0.8)); }
    }

    // legs (or the hem of a robe)
    if (S.robe) {
      const hemW = tw + 2, hx0 = 8 - hemW / 2 + lean;
      for (let y = legTop; y < 15; y++) { const w = side ? 5 : tw + Math.round((y - legTop) / Math.max(1, legH - 1) * 2); px(g, side ? tx : 8 - w / 2 + lean, y, w, 1, y === 14 ? topD : top2); }
      const step = walk ? [0, 1, 0, -1][i] : 0;
      if (side) { px(g, tx + 1 + step, 15, 2, 1, shoes); }
      else { px(g, hx0 + 2 + (step > 0 ? 0 : 0), 15, 2, 1, shoes); px(g, hx0 + hemW - 4, 15, 2, 1, shoes); if (step) px(g, step > 0 ? hx0 + 2 : hx0 + hemW - 4, 15, 2, 1, null); }
    } else if (side) {
      const stride = walk ? [0, 2, 0, -2][i] : atk ? [0, 1, 2, 1][i] : 0;
      // back leg then front leg, stepping apart while walking (shoes stay under their legs)
      const sx = 8 - 1 + lean, backX = sx - Math.max(0, stride) / 2, frontX = sx + Math.max(0, stride) / 2 + Math.max(0, -stride) / 2;
      px(g, Math.round(backX), legTop, 2, legH - 1, botD); px(g, Math.round(backX), 15, 2, 1, shade(shoes, 0.8));
      px(g, Math.round(frontX), legTop, 2, legH - 1, bot); px(g, Math.round(frontX), 15, 2, 1, shoes);
    } else {
      const lift = walk ? [0, 1, 0, -1][i] : 0, lx = 8 - 3 + lean;
      px(g, lx, legTop, 2, legH - 1 - (lift > 0 ? 1 : 0), bot); px(g, lx, 15 - (lift > 0 ? 1 : 0), 2, 1, shoes);
      px(g, lx + 4, legTop, 2, legH - 1 - (lift < 0 ? 1 : 0), bot); px(g, lx + 4, 15 - (lift < 0 ? 1 : 0), 2, 1, shoes);
      if (S.overalls) { px(g, lx, legTop, 6, 1, bot); }
    }

    // torso
    const tW = side ? (big ? 6 : 4) : tw, tX = side ? 8 - tW / 2 + lean : tx;
    px(g, tX, torsoTop, tW, torsoH, top2);
    px(g, tX, torsoTop, tW, 1, shade(top2, 1.12));
    if (S.ribs) for (let y = torsoTop + 1; y < torsoTop + torsoH; y += 2) px(g, tX + 1, y, tW - 2, 1, shade(top2, 0.55));
    if (S.armor) { px(g, tX, torsoTop, tW, 2, S.armor); px(g, tX + 1, torsoTop, tW - 2, 1, shade(S.armor, 1.3)); }
    if (S.coat && !back) { px(g, side ? tX + tW - 1 : 8 - 1 + lean, torsoTop, side ? 1 : 2, torsoH, S.coat); px(g, tX, torsoTop + torsoH - 1, tW, 1, S.coat); }
    if (S.overalls && !back) { px(g, tX + 1, torsoTop + 1, tW - 2, torsoH - 1, bot); if (!side) { px(g, tX + 1, torsoTop, 1, 1, bot); px(g, tX + tW - 2, torsoTop, 1, 1, bot); } }
    if (S.apron && !back) px(g, side ? tX + tW - 2 : tX + 1, torsoTop + 1, side ? 2 : tW - 2, torsoH + (S.robe ? 3 : 2), S.apron);
    if (S.trim) px(g, tX, torsoTop + torsoH - 1, tW, 1, S.trim);
    if (S.scarf) px(g, tX, torsoTop, tW, 1, S.scarf);

    // arms: swing on the walk; the near arm swings the prop on an attack
    const swing = walk ? [0, 1, 0, -1][i] : 0, raise = atk ? [1, 3, 0, 0][i] : 0, reach = atk ? [0, 0, 2, 1][i] : 0;
    const armC = S.sleeves || top2, hand = S.gloves || skin;
    let handX, handY;
    if (side) {
      const ax = tX + tW - 2 + reach, ay = torsoTop + 1 - raise + swing;
      px(g, ax, ay, 2, 3, armC); px(g, ax + (reach ? 1 : 0), ay + 3, 2, 1, hand); handX = ax + 1 + (reach ? 1 : 0); handY = ay + 3;
    } else {
      px(g, tX - 1, torsoTop + 1 + swing, 1, 3, armC); px(g, tX - 1, torsoTop + 4 + swing, 1, 1, hand);
      const ry = torsoTop + 1 - swing - raise;
      px(g, tX + tW, ry, 1, 3, armC); px(g, tX + tW, ry + 3, 1, 1, hand); handX = tX + tW; handY = ry + 3;
    }

    // head
    const hy = top;
    // a rounded head (no corner pixels on the chin), 2px-tall eyes so the face reads at 16px
    const eye = S.eyes || '#1a1418';
    if (side) {
      px(g, hx + 1, hy + 1, 5, 4, skin); px(g, hx + 2, hy + 5, 3, 1, skinD); px(g, hx + 6, hy + 3, 1, 1, skin);
      if (hurt) px(g, hx + 4, hy + 3, 1, 1, eye); else if (blink) px(g, hx + 4, hy + 4, 1, 1, skinD); else px(g, hx + 4, hy + 2, 1, 2, eye);
    } else {
      px(g, hx, hy + 1, 6, 4, skin); px(g, hx + 1, hy + 5, 4, 1, skinD);
      if (!back) {
        if (hurt) { px(g, hx + 1, hy + 3, 1, 1, eye); px(g, hx + 4, hy + 3, 1, 1, eye); px(g, hx + 2, hy + 4, 2, 1, skinD); }
        else if (blink) { px(g, hx + 1, hy + 3, 1, 1, skinD); px(g, hx + 4, hy + 3, 1, 1, skinD); }
        else { px(g, hx + 1, hy + 2, 1, 2, eye); px(g, hx + 4, hy + 2, 1, 2, eye); if (S.bigEyes) { px(g, hx + 1, hy + 2, 1, 1, '#ffffff'); px(g, hx + 4, hy + 2, 1, 1, '#ffffff'); } }
      }
    }
    // hair
    const H = S.hair, HD = H && shade(H, 0.75);
    if (H && S.hairStyle !== 'bald') {
      // a rounded crown of hair that frames the face without covering the eyes
      if (back) { px(g, hx + 1, hy, 4, 1, H); px(g, hx, hy + 1, 6, 4, H); px(g, hx + 1, hy + 5, 4, 1, HD); }
      else if (side) { px(g, hx + 2, hy, 4, 1, H); px(g, hx + 1, hy + 1, 5, 1, H); px(g, hx + 1, hy + 2, 2, 3, H); px(g, hx, hy + 2, 1, 2, HD); }
      else { px(g, hx + 1, hy, 4, 1, H); px(g, hx, hy + 1, 6, 1, H); px(g, hx, hy + 2, 1, 1, H); px(g, hx + 5, hy + 2, 1, 1, H); px(g, hx + 2, hy + 1, 2, 1, HD); }
      const s = S.hairStyle;
      if (s === 'spiky' || s === 'wild') { px(g, hx, hy - 1, 1, 1, H); px(g, hx + 2, hy - 1, 1, 1, H); px(g, hx + 4, hy - 1, 2, 1, H); if (s === 'wild') { px(g, hx - 1, hy + 1, 1, 2, H); px(g, hx + 6, hy + 1, 1, 2, H); } }
      if (s === 'long') { if (!side) { px(g, hx - 1, hy + 2, 1, 6, H); px(g, hx + 6, hy + 2, 1, 6, H); } else px(g, hx, hy + 2, 2, 6, H); if (back) px(g, hx, hy + 6, 6, 2, H); }
      if (s === 'ponytail') { if (side) px(g, hx - 1, hy + 2, 2, 4, H); if (back) px(g, hx + 2, hy + 5, 2, 3, H); }
      if (s === 'bun') px(g, hx + 2, hy - 1, 2, 1, H);
      if (s === 'braids') { if (!side) { px(g, hx - 1, hy + 3, 1, 5, H); px(g, hx + 6, hy + 3, 1, 5, H); } else px(g, hx, hy + 3, 1, 5, H); }
      if (s === 'curly') { px(g, hx - 1, hy, 1, 3, H); px(g, hx + 6, hy, 1, 3, H); px(g, hx + 1, hy - 1, 4, 1, H); }
    }
    if (S.beard && !back) { if (side) px(g, hx + 3, hy + 4, 3, 2 + (S.longBeard ? 1 : 0), S.beard); else px(g, hx + 1, hy + 4, 4, 2 + (S.longBeard ? 2 : 0), S.beard); }
    if (S.glasses && !back) { const c = S.glasses; if (side) px(g, hx + 3, hy + 3, 3, 1, c); else { px(g, hx, hy + 3, 6, 1, c); } }
    if (S.mask && !back) { if (side) px(g, hx + 2, hy + 4, 4, 2, S.mask); else px(g, hx, hy + 4, 6, 2, S.mask); }
    // headwear
    const hc = S.hatColor || '#5a3a22', hcD = shade(hc, 0.72);
    switch (S.hat) {
      case 'hood': if (side) { px(g, hx, hy - 1, 6, 3, hc); px(g, hx, hy + 2, 2, 4, hc); } else { px(g, hx - 1, hy - 1, 8, 3, hc); px(g, hx - 1, hy + 2, 1, 4, hc); px(g, hx + 6, hy + 2, 1, 4, hc); if (back) px(g, hx, hy + 2, 6, 4, hc); } break;
      case 'cap': px(g, hx, hy - 1, 6, 2, hc); if (!back) px(g, side ? hx + 4 : hx - 1, hy + 1, side ? 3 : 8, 1, hcD); break;
      case 'police': px(g, hx, hy - 1, 6, 2, hc); px(g, hx - 1, hy + 1, 8, 1, hcD); if (!back) px(g, hx + 2, hy - 1, 2, 1, '#e8c040'); break;
      case 'wizard': px(g, hx - 1, hy + 1, 8, 1, hcD); px(g, hx, hy - 1, 6, 2, hc); px(g, hx + 1, hy - 3, 4, 2, hc); px(g, hx + 2 + (side ? -1 : 0), hy - 5, 2, 2, hc); px(g, hx + 3, hy - 6, 1, 1, hc); if (S.hatBand) px(g, hx, hy, 6, 1, S.hatBand); break;
      case 'crown': px(g, hx, hy - 1, 6, 2, '#e8c040'); px(g, hx, hy - 2, 1, 1, '#e8c040'); px(g, hx + 2, hy - 2, 2, 1, '#e8c040'); px(g, hx + 5, hy - 2, 1, 1, '#e8c040'); if (!back) px(g, hx + 2, hy - 1, 2, 1, S.gem || '#d83a4a'); break;
      case 'tiara': px(g, hx + 1, hy - 1, 4, 1, S.hatColor || '#e8eef8'); px(g, hx + 2, hy - 2, 2, 1, S.hatColor || '#e8eef8'); if (!back) px(g, hx + 2, hy - 1, 2, 1, S.gem || '#7fe0ff'); break;
      case 'helmet': px(g, hx - 1, hy - 1, 8, 3, hc); px(g, hx, hy - 1, 6, 1, shade(hc, 1.3)); if (!back) px(g, side ? hx + 3 : hx, hy + 2, side ? 3 : 6, 1, hcD); if (S.plume) px(g, hx + 2, hy - 3, 2, 2, S.plume); break;
      case 'hardhat': px(g, hx - 1, hy, 8, 2, '#e8b830'); px(g, hx, hy - 1, 6, 1, '#f0d050'); if (!back) px(g, side ? hx + 4 : hx + 2, hy, 2, 1, '#fff6c0'); break;
      case 'bandana': px(g, hx, hy, 6, 2, hc); if (back || side) px(g, side ? hx - 1 : hx + 2, hy + 2, 2, 2, hc); break;
      case 'straw': px(g, hx - 2, hy + 1, 10, 1, '#d8b860'); px(g, hx, hy - 1, 6, 2, '#e8c870'); px(g, hx, hy, 6, 1, S.hatBand || '#b04030'); break;
      case 'tricorne': px(g, hx - 2, hy, 10, 2, hc); px(g, hx, hy - 1, 6, 1, hc); px(g, hx - 2, hy, 1, 1, '#e8c040'); px(g, hx + 7, hy, 1, 1, '#e8c040'); break;
      case 'fedora': px(g, hx - 1, hy + 1, 8, 1, hc); px(g, hx, hy - 1, 6, 2, hc); px(g, hx, hy, 6, 1, hcD); break;
      case 'plague': px(g, hx - 2, hy + 1, 10, 1, hc); px(g, hx, hy - 1, 6, 2, hc); if (!back) { const bx = side ? hx + 5 : hx + 2; px(g, bx, hy + 3, side ? 3 : 2, 2, '#d8c8a0'); px(g, bx + (side ? 2 : 0), hy + 5, side ? 2 : 2, 1, '#b8a880'); } break;
      case 'horns': px(g, hx, hy - 2, 1, 2, '#e8e0d0'); px(g, hx + 5, hy - 2, 1, 2, '#e8e0d0'); px(g, hx - 1, hy - 3, 1, 1, '#e8e0d0'); px(g, hx + 6, hy - 3, 1, 1, '#e8e0d0'); break;
      case 'halo': px(g, hx + 1, hy - 3, 4, 1, '#fff0a0'); px(g, hx, hy - 2, 1, 1, '#fff0a0'); px(g, hx + 5, hy - 2, 1, 1, '#fff0a0'); break;
      case 'flames': px(g, hx, hy - 1, 6, 2, '#e85a2a'); px(g, hx + 1, hy - 3, 1, 2, '#ffb03a'); px(g, hx + 3, hy - 4, 1, 3, '#ffd060'); px(g, hx + 5, hy - 2, 1, 1, '#ffb03a'); break;
      case 'goggles': if (!back) { px(g, hx, hy + 1, 6, 1, '#3a3a40'); px(g, side ? hx + 3 : hx + 1, hy + 1, side ? 2 : 1, 1, '#9fe0ff'); if (!side) px(g, hx + 4, hy + 1, 1, 1, '#9fe0ff'); } break;
    }

    // the held prop, in the near hand; it swings on an attack
    if (S.prop && !back) drawProp(g, S.prop, S.propColor, handX, handY, side, atk ? i : -1);
  }
  function drawProp(g, kind, col, x, y, side, atkFrame) {
    const c = col || '#8a5a2e', up = atkFrame === 1, fwd = atkFrame === 2;
    switch (kind) {
      case 'staff': case 'cane': case 'scepter': {
        const h = kind === 'cane' ? 6 : 10, x0 = x + (side ? 1 : 1) + (fwd ? 1 : 0);
        px(g, x0, y - h + 2 - (up ? 1 : 0), 1, h, c);
        if (kind === 'staff') px(g, x0 - 1, y - h + 1 - (up ? 1 : 0), 3, 2, '#7fe0ff');
        if (kind === 'scepter') px(g, x0 - 1, y - h + 1 - (up ? 1 : 0), 3, 2, '#e8c040');
        if (kind === 'cane') px(g, x0 - 1, y - h + 2, 2, 1, c);
        break;
      }
      case 'spear': case 'fork': { const x0 = x + 1 + (fwd ? 1 : 0); px(g, x0, y - 9 - (up ? 1 : 0), 1, 12, c || '#8a5a2e'); px(g, x0, y - 11 - (up ? 1 : 0), 1, 2, '#d8dde6'); if (kind === 'fork') { px(g, x0 - 1, y - 10, 1, 2, '#d8dde6'); px(g, x0 + 1, y - 10, 1, 2, '#d8dde6'); } break; }
      case 'sword': case 'katana': case 'dagger': {
        const L = kind === 'dagger' ? 3 : kind === 'katana' ? 6 : 5;
        if (fwd) { px(g, x + 1, y - 1, L, 1, '#d8dde6'); px(g, x, y - 1, 1, 1, '#c9a227'); }
        else if (up) { px(g, x, y - L - 1, 1, L, '#d8dde6'); px(g, x, y - 1, 1, 1, '#c9a227'); }
        else { px(g, x + (side ? 1 : 0), y - L, 1, L, '#d8dde6'); px(g, x + (side ? 1 : 0), y, 1, 1, '#c9a227'); }
        break;
      }
      case 'axe': case 'hammer': case 'pick': {
        const hx = x + 1, top = y - 6 - (up ? 2 : 0);
        px(g, hx, top, 1, 7, '#6a4426');
        if (kind === 'axe') px(g, hx + 1, top, 2, 3, '#aeb6c2');
        if (kind === 'hammer') px(g, hx - 1, top, 3, 2, '#7d8796');
        if (kind === 'pick') { px(g, hx - 2, top, 5, 1, '#7d8796'); px(g, hx - 2, top + 1, 1, 1, '#7d8796'); px(g, hx + 2, top + 1, 1, 1, '#7d8796'); }
        break;
      }
      case 'bow': px(g, x + 1, y - 4, 1, 7, '#8a5a2e'); px(g, x + 2, y - 5, 1, 1, '#8a5a2e'); px(g, x + 2, y + 3, 1, 1, '#8a5a2e'); px(g, x, y - 4, 1, 7, 'rgba(230,230,220,0.8)'); break;
      case 'gun': px(g, x + 1, y - 1, fwd ? 4 : 3, 1, '#4a4f58'); px(g, x + 1, y, 1, 1, '#6a4426'); if (fwd) px(g, x + 5, y - 1, 1, 1, '#ffd27a'); break;
      case 'book': px(g, x, y - 1, 3, 3, col || '#7a3a2a'); px(g, x + 1, y - 1, 1, 3, '#e8e0d0'); break;
      case 'scroll': px(g, x, y - 1, 2, 3, '#e8dcc0'); px(g, x, y - 1, 2, 1, '#b8a880'); break;
      case 'rod': px(g, x + 1, y - 8, 1, 9, '#8a6a40'); px(g, x + 2, y - 8, 3, 1, 'rgba(230,230,230,0.7)'); px(g, x + 4, y - 7, 1, 5, 'rgba(230,230,230,0.6)'); break;
      case 'mug': px(g, x, y - 1, 2, 2, '#c08a3a'); px(g, x, y - 1, 2, 1, '#f4f0e0'); break;
      case 'bag': px(g, x - 1, y, 3, 3, col || '#8a6a40'); px(g, x, y - 1, 1, 1, shade(col || '#8a6a40', 0.7)); break;
      case 'scythe': px(g, x + 1, y - 9, 1, 11, '#3a2a30'); px(g, x - 3, y - 9, 4, 1, '#cfd7e2'); px(g, x - 3, y - 8, 1, 1, '#cfd7e2'); break;
      case 'orb': px(g, x, y - 2, 2, 2, col || '#9a6aff'); px(g, x, y - 2, 1, 1, '#ffffff'); break;
      case 'shield': px(g, x - 1, y - 3, 3, 4, col || '#3a5aa8'); px(g, x, y - 2, 1, 2, '#e8eef8'); break;
      case 'fist': if (fwd) px(g, x + 1, y - 1, 2, 2, '#ffd27a'); break;
    }
  }

  // ── beasts ───────────────────────────────────────────────────────────────
  /*
   * Four-legged, drawn side-on facing right (the world shows them side-on in every direction).
   * spec: body, dark, belly, len, h, leg, ear (point|round|long|floppy|none), horns (antler|small|curl|tusk|none),
   * tail (bushy|thin|short|fluff|long|none), mane, spots, wool, wings, snout, eye, neck (long neck), big.
   */
  function drawQuad(g, Q, st, i) {
    const walk = st === 'walk', atk = st === 'attack', hurt = st === 'hurt', idle = st === 'idle';
    const len = Q.len || 8, h = Q.h || 3, leg = Q.leg || 3, bodyTop = 15 - leg - h + 1;
    const lunge = atk ? [0, 1, 2, 1][i] : hurt ? -1 : 0, hop = Q.hop && walk ? [0, 2, 3, 1][i] : 0;
    const x0 = Math.round(8 - len / 2) - 1 + lunge, y0 = bodyTop - hop + (walk && !Q.hop && (i === 1 || i === 3) ? 1 : 0);
    const B = Q.body, D = Q.dark || shade(B, 0.65), L = Q.belly || shade(B, 1.25);
    // wings behind
    if (Q.wings) { const f = [0, -2, -1, 1][i % 4]; px(g, x0 + 2, y0 - 3 + f, 4, 3, Q.wings); px(g, x0 + 1, y0 - 4 + f, 2, 1, shade(Q.wings, 0.8)); px(g, x0 + 5, y0 - 2 + f, 2, 1, shade(Q.wings, 0.8)); }
    // legs: diagonal pairs alternate while walking
    const legX = [x0 + 1, x0 + 2, x0 + len - 3, x0 + len - 2];
    const ph = walk ? i % 4 : 0, off = [[0, 0, 0, 0], [1, -1, -1, 1], [0, 0, 0, 0], [-1, 1, 1, -1]][ph];
    legX.forEach((lx, k) => {
      const lift = Q.hop ? 0 : Math.max(0, -off[k]);
      const c = k % 2 ? B : D;
      px(g, lx + Math.max(0, off[k]), y0 + h, 1, leg - lift - (hop ? 0 : 0), c);
      if (Q.hooves) px(g, lx + Math.max(0, off[k]), y0 + h + leg - lift - 1, 1, 1, Q.hooves);
    });
    // body
    if (Q.wool) { px(g, x0, y0 - 1, len, h + 2, '#f4f0e8'); for (let x = x0; x < x0 + len; x += 2) { px(g, x, y0 - 2, 1, 1, '#f4f0e8'); px(g, x + 1, y0 + h + 1, 1, 1, '#d8d0c4'); } }
    else {
      px(g, x0, y0, len, h, B); px(g, x0 + 1, y0 - 1, len - 2, 1, B); px(g, x0 + 1, y0 + h - 1, len - 2, 1, L);
      if (Q.stripe) px(g, x0 + 1, y0, len - 2, 1, Q.stripe);
      if (Q.spots) { px(g, x0 + 2, y0, 2, 2, Q.spots); px(g, x0 + len - 4, y0 + 1, 2, 1, Q.spots); }
      if (Q.bristle) for (let x = x0 + 1; x < x0 + len - 1; x += 2) px(g, x, y0 - 2, 1, 1, Q.bristle);
    }
    // tail at the back (left)
    const wag = idle || walk ? [0, -1, 0, 1][i % 4] : 0;
    switch (Q.tail) {
      case 'bushy': px(g, x0 - 2, y0 - 1 + wag, 2, 3, B); px(g, x0 - 3, y0 - 2 + wag, 1, 2, Q.tailTip || L); break;
      case 'thin': px(g, x0 - 1, y0 - 1, 1, 1, D); px(g, x0 - 2, y0 - 2 + wag, 1, 2, D); break;
      case 'short': px(g, x0 - 1, y0, 1, 1, D); break;
      case 'fluff': px(g, x0 - 1, y0 - 1, 2, 2, '#ffffff'); break;
      case 'long': px(g, x0 - 3, y0 + 1 + wag, 3, 1, D); px(g, x0 - 4, y0 + wag, 1, 1, D); break;
      case 'tuft': px(g, x0 - 1, y0, 1, 3, D); px(g, x0 - 2, y0 + 2 + wag, 1, 2, Q.mane || D); break;
    }
    // neck and head at the front (right)
    const neck = Q.neck || 0, bite = atk && i === 2;
    const hx = x0 + len - 1 + (Q.big ? 1 : 0), hy = y0 - 2 - neck + (atk && Q.butt ? 1 : 0) + (idle && i === 2 ? 1 : 0);
    if (neck) px(g, hx - 1, hy + 2, 2, neck + 1, B);
    const hw = Q.headW || 4, hh = Q.headH || 3;
    px(g, hx, hy, hw, hh, B); px(g, hx, hy + hh - 1, hw, 1, D);
    if (Q.snout) { px(g, hx + hw, hy + 1, Q.snout, hh - 1 - (bite ? 0 : 0), Q.snoutColor || B); if (Q.nose) px(g, hx + hw + Q.snout - 1, hy + 1, 1, 1, Q.nose); if (bite) px(g, hx + hw, hy + hh, Q.snout, 1, '#e8e0d0'); }
    if (Q.mane) { px(g, hx - 1, hy - 1, 2, hh + neck + 2, Q.mane); }
    // ears / horns
    switch (Q.ear) {
      case 'point': px(g, hx, hy - 2, 1, 2, D); px(g, hx + 2, hy - 2, 1, 2, D); break;
      case 'round': px(g, hx, hy - 1, 2, 1, D); break;
      case 'long': px(g, hx, hy - 4, 1, 4, B); px(g, hx + 1, hy - 4, 1, 4, L); break;
      case 'floppy': px(g, hx - 1, hy, 1, 3, D); break;
    }
    switch (Q.horns) {
      case 'antler': px(g, hx + 1, hy - 4, 1, 4, '#c8a878'); px(g, hx, hy - 4, 1, 1, '#c8a878'); px(g, hx + 2, hy - 3, 2, 1, '#c8a878'); px(g, hx + 3, hy - 5, 1, 2, '#c8a878'); break;
      case 'small': px(g, hx + 1, hy - 2, 1, 2, '#e8e0d0'); px(g, hx + 3, hy - 2, 1, 2, '#e8e0d0'); break;
      case 'curl': px(g, hx, hy - 1, 2, 2, '#c8b890'); px(g, hx - 1, hy + 1, 1, 1, '#c8b890'); break;
      case 'tusk': px(g, hx + hw + (Q.snout || 0) - 1, hy + hh - 1, 1, 2, '#f4f0e0'); break;
      case 'dragon': px(g, hx, hy - 2, 1, 2, Q.hornColor || '#e8d8a0'); px(g, hx - 1, hy - 3, 1, 1, Q.hornColor || '#e8d8a0'); px(g, hx + 2, hy - 2, 1, 2, Q.hornColor || '#e8d8a0'); break;
    }
    // eye
    const ex = hx + hw - 2, ey = hy + 1;
    if (hurt) { px(g, ex, ey, 1, 1, '#ffffff'); }
    else if (!(idle && i === 3)) px(g, ex, ey, 1, 1, Q.eye || '#1a1418');
    // breath / flames (dragons and hounds)
    if (atk && i === 2 && Q.breath) { px(g, hx + hw + (Q.snout || 0), hy + 1, 3, 2, Q.breath); px(g, hx + hw + (Q.snout || 0) + 3, hy + 1, 1, 1, '#fff0a0'); }
  }

  function drawSerpent(g, S, st, i) {
    // an S-curve that slithers; it rears up and strikes on an attack
    const atk = st === 'attack', hurt = st === 'hurt', ph = i / 4 * Math.PI * 2;
    const rear = atk ? [0, 2, 4, 2][i] : 0;
    for (let x = 2; x <= 11; x++) {
      const y = Math.round(12 + Math.sin(x * 0.9 + ph) * 1.2 - (x > 8 ? rear * (x - 8) / 3 : 0));
      px(g, x, y, 1, 2, S.body); px(g, x, y + 1, 1, 1, S.belly || shade(S.body, 1.3));
      if (S.pattern && x % 3 === 0) px(g, x, y, 1, 1, S.pattern);
    }
    const hy = Math.round(12 + Math.sin(11 * 0.9 + ph) * 1.2 - rear) - 1;
    px(g, 12 + (atk && i === 2 ? 1 : 0), hy, 3, 2, S.body); if (S.hood) px(g, 11, hy - 1, 2, 3, S.hood);
    px(g, 13 + (atk && i === 2 ? 1 : 0), hy, 1, 1, hurt ? '#ffffff' : S.eye || '#f0d030');
    if (i % 2 === 0 || atk) px(g, 15, hy + 1, 1, 1, '#e83a4a');
  }
  function drawBird(g, Bd, st, i) {
    // a round body on two legs; it pecks on an attack and bobs its head as it walks
    const walk = st === 'walk', atk = st === 'attack', peck = atk ? [0, 1, 2, 1][i] : walk ? [0, 1, 0, 1][i] : 0;
    px(g, 5, 8, 6, 5, Bd.body); px(g, 4, 9, 1, 3, Bd.body); px(g, 6, 12, 4, 1, shade(Bd.body, 0.8));
    px(g, 4, 7, 2, 2, Bd.tail || shade(Bd.body, 0.8));
    px(g, 6, 9, 3, 2, shade(Bd.body, 0.85));
    const hx = 9 + peck, hy = 5 + peck;
    px(g, hx, hy, 3, 3, Bd.body); px(g, hx + 3, hy + 1, 2, 1, Bd.beak || '#f0a030');
    if (Bd.comb) px(g, hx + 1, hy - 1, 2, 1, Bd.comb); if (Bd.comb) px(g, hx + 2, hy + 3, 1, 1, Bd.comb);
    px(g, hx + 2, hy + 1, 1, 1, st === 'hurt' ? '#ffffff' : '#1a1418');
    const step = walk ? i % 2 : 0;
    px(g, 7 + step, 13, 1, 2, Bd.beak || '#f0a030'); px(g, 9 - step, 13, 1, 2, Bd.beak || '#f0a030');
  }
  function drawScorpion(g, Sc, st, i) {
    // segmented body on legs, two claws, and a tail that curls over and stings on an attack
    const atk = st === 'attack', walk = st === 'walk', B = Sc.body, D = shade(B, 0.65), legs = walk ? i % 2 : 0;
    px(g, 4, 11, 7, 3, B); px(g, 5, 10, 5, 1, B); px(g, 4, 13, 7, 1, D);
    for (let k = 0; k < 4; k++) px(g, 4 + k * 2 + (legs && k % 2 ? 1 : 0), 14, 1, 2, D);
    const sting = atk ? [0, 1, 2, 1][i] : 0;
    px(g, 3, 10, 1, 2, B); px(g, 2, 7 - sting, 1, 3 + sting, B); px(g, 3, 5 - sting, 2, 2, B); px(g, 5 + sting, 5 - sting, 1, 1, Sc.sting || '#e83a4a');
    const pinch = st === 'idle' ? i % 2 : atk ? 1 : 0;
    px(g, 11, 10, 2, 1, B); px(g, 13, 9 - pinch, 2, 1, B); px(g, 13, 11 + pinch, 2, 1, B);
    px(g, 9, 10, 1, 1, st === 'hurt' ? '#ffffff' : '#1a1418');
  }

  // ── registry helpers ─────────────────────────────────────────────────────
  const HUMAN_FRAMES = { idle: 4, walk: 4, attack: 4, hurt: 2 };
  const HUMAN_DUR = { idle: [520, 260, 520, 130], walk: [130, 130, 130, 130], attack: [110, 110, 130, 140], hurt: [180, 180] };
  function human(id, spec) { C.registerSpecies(id, { frames: HUMAN_FRAMES, durations: HUMAN_DUR, draw: (g, st, i, n, d) => drawHuman(g, spec, st, i, d) }); return id; }
  function beast(id, painter, spec, frames) { C.registerSpecies(id, { sideOnly: true, frames: frames || { idle: 4, walk: 4, attack: 4, hurt: 2 }, durations: { idle: [400, 260, 400, 140], walk: [120, 120, 120, 120], attack: [110, 110, 130, 140], hurt: [180, 180] }, draw: (g, st, i) => painter(g, spec, st, i) }); return id; }
  function monster(id, sp, palette, flying) { C.registerSpecies(id, { sideOnly: true, frames: sp === 'eye' ? { idle: 6, walk: 4, attack: 4, hurt: 2 } : { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw: (g, st, i) => C.drawMonster(sp, g, st, i, palette) }); return id; }

  // ── townspeople roles ────────────────────────────────────────────────────
  // Each role: how many variants, and a function building variant k's spec from a seeded random r().
  const anyHair = r => pick(r, ['short', 'short', 'spiky', 'long', 'ponytail', 'bun', 'braids', 'curly']);
  const adult = (r, o) => Object.assign({ skin: pick(r, SKIN), hair: pick(r, HAIR.slice(0, 7)), hairStyle: anyHair(r), top: pick(r, CLOTH), bottom: pick(r, ['#4a3a2a', '#3a3a4a', '#5a4a3a', '#2a3a5a', '#6a5a4a']) }, o);
  const ROLES = {
    // everyday folk: 15 variants
    villager: [15, r => adult(r, { hat: pick(r, [null, null, 'straw', 'cap', 'bandana']), hatColor: pick(r, CLOTH), beard: r() < 0.2 ? pick(r, HAIR.slice(0, 5)) : null })],
    farmer: [15, r => adult(r, { hat: pick(r, ['straw', 'straw', 'cap', null]), overalls: true, bottom: pick(r, ['#3a5a9a', '#5a4a3a', '#4a6a3a']), top: pick(r, ['#e8e0d0', '#c0392b', '#d8b050', '#8a9aa8']), prop: pick(r, ['fork', null, null]), beard: r() < 0.3 ? '#8a6a40' : null })],
    fisherman: [15, r => adult(r, { hat: pick(r, ['cap', 'straw', 'bandana']), hatColor: pick(r, ['#2f6ab0', '#e0b030', '#c0392b']), top: pick(r, ['#2f6ab0', '#e8e0d0', '#d86a2a', '#2a7a6a']), coat: '#e0b030', prop: 'rod', beard: r() < 0.4 ? pick(r, ['#e4e4e8', '#5a3820']) : null })],
    merchant: [15, r => adult(r, { top: pick(r, ['#7a3a9a', '#2a7a6a', '#c0392b', '#e0b030', '#2f6ab0']), coat: pick(r, ['#5a3a1a', '#e8c040', '#3a3a8a']), trim: '#e8c040', hat: pick(r, ['cap', 'fedora', null]), hatColor: pick(r, ['#5a3a1a', '#7a3a9a']), prop: 'bag', propColor: pick(r, ['#8a6a40', '#c0392b']), beard: r() < 0.35 ? pick(r, HAIR.slice(0, 5)) : null })],
    shopkeeper: [15, r => adult(r, { apron: pick(r, ['#e8e0d0', '#d8b080', '#8aa0b0']), glasses: r() < 0.3 ? '#3a3a40' : null, beard: r() < 0.25 ? pick(r, HAIR.slice(0, 6)) : null })],
    innkeeper: [15, r => adult(r, { apron: '#e8e0d0', prop: 'mug', beard: r() < 0.35 ? pick(r, HAIR.slice(0, 6)) : null, big: r() < 0.4 })],
    barmaid: [15, r => adult(r, { robe: true, hairStyle: pick(r, ['long', 'ponytail', 'bun', 'braids']), apron: '#e8e0d0', prop: 'mug', top: pick(r, ['#c0392b', '#2a7a6a', '#7a3a9a', '#2f6ab0', '#a83a6a']) })],
    child: [15, r => adult(r, { kid: true, hairStyle: pick(r, ['short', 'spiky', 'ponytail', 'braids', 'curly']), bigEyes: true, hat: pick(r, [null, null, 'cap']), hatColor: pick(r, CLOTH) })],
    girl: [15, r => adult(r, { kid: r() < 0.5, robe: r() < 0.5, hairStyle: pick(r, ['long', 'ponytail', 'braids', 'bun']), bigEyes: true, top: pick(r, ['#d870a0', '#7a3a9a', '#2f6ab0', '#4a9a3a', '#e0b030', '#c0392b']) })],
    boy: [15, r => adult(r, { kid: r() < 0.5, hairStyle: pick(r, ['short', 'spiky', 'curly']), bigEyes: true, hat: pick(r, [null, 'cap', 'bandana']), hatColor: pick(r, CLOTH) })],
    oldman: [15, r => adult(r, { hair: pick(r, ['#e4e4e8', '#9a9aa2', '#c8c8cc']), hairStyle: pick(r, ['bald', 'short', 'bald']), beard: pick(r, ['#e4e4e8', '#c8c8cc']), longBeard: r() < 0.5, prop: 'cane', top: pick(r, ['#8a5a32', '#5a6a3a', '#6a6a72', '#3a3a8a']) })],
    oldwoman: [15, r => adult(r, { hair: pick(r, ['#e4e4e8', '#9a9aa2', '#c8c8cc']), hairStyle: 'bun', robe: true, cape: pick(r, ['#a83a6a', '#5a6a3a', '#7a3a9a', '#8a5a32']), prop: r() < 0.6 ? 'cane' : null, glasses: r() < 0.3 ? '#3a3a40' : null })],
    librarian: [15, r => adult(r, { robe: r() < 0.6, glasses: '#3a3a40', prop: 'book', propColor: pick(r, ['#7a3a2a', '#2a4a7a', '#3a6a3a']), top: pick(r, ['#3a3a8a', '#5a6a3a', '#7a3a9a', '#2a7a6a']) })],
    scholar: [15, r => adult(r, { robe: true, prop: pick(r, ['scroll', 'book']), glasses: r() < 0.5 ? '#3a3a40' : null, hat: pick(r, [null, 'cap']), hatColor: '#2a2a30', top: pick(r, ['#3a3a8a', '#7a3a9a', '#8a5a32', '#2a2a30']), beard: r() < 0.3 ? pick(r, HAIR.slice(0, 6)) : null })],
    king: [15, r => adult(r, { hat: 'crown', gem: pick(r, ['#d83a4a', '#3a8ae8', '#3ac87a']), robe: true, cape: pick(r, ['#c0392b', '#7a3a9a', '#2f6ab0']), trim: '#e8c040', top: pick(r, ['#e8e0d0', '#c0392b', '#7a3a9a', '#2f6ab0']), beard: r() < 0.7 ? pick(r, ['#e4e4e8', '#8a5a2e', '#2a2420', '#d8b050']) : null, longBeard: r() < 0.5, prop: 'scepter', big: r() < 0.4 })],
    queen: [15, r => adult(r, { hat: pick(r, ['crown', 'tiara']), gem: pick(r, ['#d83a4a', '#3a8ae8', '#7fe0ff']), robe: true, cape: pick(r, ['#7a3a9a', '#c0392b', '#e8e0d0', '#2f6ab0']), hairStyle: pick(r, ['long', 'bun', 'braids']), top: pick(r, ['#e8e0d0', '#a83a6a', '#7a3a9a', '#2a7a6a']), prop: r() < 0.5 ? 'scepter' : null })],
    // specialist roles: 10 variants
    guard: [10, r => adult(r, { hat: 'helmet', hatColor: pick(r, ['#8a94a6', '#7d8796', '#9aa0a8']), plume: r() < 0.4 ? pick(r, ['#c0392b', '#2f6ab0']) : null, armor: '#9aa3b0', top: pick(r, ['#2f6ab0', '#c0392b', '#2a7a6a', '#7a3a9a']), prop: pick(r, ['spear', 'spear', 'sword']), cape: r() < 0.3 ? pick(r, CLOTH) : null })],
    captain: [10, r => adult(r, { hat: 'tricorne', hatColor: pick(r, ['#2a2a30', '#3a2a5a']), coat: pick(r, ['#2a3a6a', '#7a1a1a', '#2a2a30']), top: pick(r, ['#e8e0d0', '#c0392b']), trim: '#e8c040', prop: 'sword', beard: r() < 0.5 ? pick(r, HAIR.slice(0, 6)) : null })],
    wizard: [10, r => adult(r, { hat: 'wizard', hatColor: pick(r, ['#3a3a8a', '#7a3a9a', '#2a7a6a', '#c0392b']), hatBand: '#e8c040', robe: true, top: pick(r, ['#3a3a8a', '#7a3a9a', '#2a7a6a', '#c0392b']), beard: pick(r, ['#e4e4e8', '#c8c8cc', null]), longBeard: true, prop: pick(r, ['staff', 'orb']) })],
    doctor: [10, r => adult(r, { top: '#f0f0f0', coat: '#e8eef4', trim: '#3ac87a', glasses: r() < 0.5 ? '#3a3a40' : null, prop: 'bag', propColor: '#2a2a30' })],
    detective: [10, r => adult(r, { hat: 'fedora', hatColor: pick(r, ['#5a4a3a', '#3a3a40', '#6a5a3a']), coat: pick(r, ['#8a6a40', '#5a4a3a', '#3a3a40']), top: pick(r, ['#8a6a40', '#6a6a72']), glasses: r() < 0.3 ? '#3a3a40' : null })],
    police: [10, r => adult(r, { hat: 'police', hatColor: '#1a2a5a', top: '#2a3a7a', bottom: '#1a2a4a', trim: '#e8c040', prop: r() < 0.3 ? 'gun' : null })],
    dealer: [10, r => adult(r, { glasses: '#101014', coat: pick(r, ['#2a2a30', '#5a1a3a', '#2a2a4a']), top: pick(r, ['#e8e0d0', '#7a3a9a', '#c0392b']), hat: pick(r, ['cap', 'fedora', null]), hatColor: '#2a2a30', prop: 'bag', propColor: '#2a2a30' })],
    blacksmith: [10, r => adult(r, { big: true, apron: '#3a2a20', top: pick(r, ['#8a5a32', '#6a6a72', '#c0392b']), prop: 'hammer', hairStyle: pick(r, ['short', 'bald', 'spiky']), beard: r() < 0.6 ? pick(r, HAIR.slice(0, 5)) : null })],
    miner: [10, r => adult(r, { hat: 'hardhat', top: pick(r, ['#8a5a32', '#5a6a3a', '#6a6a72']), overalls: true, bottom: '#3a4a6a', prop: 'pick', beard: r() < 0.4 ? pick(r, HAIR.slice(0, 5)) : null })]
  };
  const ROLE_OF = { npc_villager: 'villager', npc_farmer: 'farmer', npc_fisherman: 'fisherman', npc_merchant: 'merchant', npc_shopkeeper: 'shopkeeper', npc_innkeeper: 'innkeeper',
    npc_barmaid: 'barmaid', npc_child: 'child', npc_girl: 'girl', npc_boy: 'boy', npc_oldman: 'oldman', npc_oldwoman: 'oldwoman', npc_librarian: 'librarian', npc_scholar: 'scholar',
    npc_guard: 'guard', npc_captain: 'captain', npc_wizard: 'wizard', npc_doctor: 'doctor', npc_detective: 'detective', npc_police: 'police', npc_dealer: 'dealer', npc_blacksmith: 'blacksmith', npc_miner: 'miner' };
  for (const [role, [n, build]] of Object.entries(ROLES)) for (let k = 0; k < n; k++) human(`hum_${role}_${k}`, build(C.rng(C.hash(role + '#' + k))));
  for (const [key, role] of Object.entries(ROLE_OF)) C.alias(key, `hum_${role}_0`);

  // ── animals: in towns and in the wild ────────────────────────────────────
  const BEASTS = {
    cat: beast('beast_cat', drawQuad, { body: '#d8903a', dark: '#9a5a1a', belly: '#f4d0a0', len: 6, h: 3, leg: 2, ear: 'point', tail: 'thin', headW: 3, headH: 3, stripe: '#b0702a' }),
    dog: beast('beast_dog', drawQuad, { body: '#a87040', dark: '#6a4420', belly: '#e8c898', len: 7, h: 3, leg: 3, ear: 'floppy', tail: 'thin', snout: 1, nose: '#1a1418', headW: 3 }),
    chicken: beast('beast_chicken', drawBird, { body: '#f4f0e8', tail: '#d8d0c4', beak: '#f0a030', comb: '#e83a3a' }),
    sheep: beast('beast_sheep', drawQuad, { body: '#3a3030', dark: '#2a2222', len: 8, h: 3, leg: 2, wool: true, ear: 'round', headW: 3, tail: 'none' }),
    cow: beast('beast_cow', drawQuad, { body: '#f0ece4', dark: '#3a3030', belly: '#f8d8d0', spots: '#2a2424', len: 9, h: 4, leg: 3, ear: 'round', horns: 'small', tail: 'tuft', snout: 1, snoutColor: '#f0b8b0', hooves: '#3a3030' }),
    horse: beast('beast_horse', drawQuad, { body: '#8a5a2e', dark: '#5a3818', belly: '#a87040', mane: '#2a1a10', len: 9, h: 3, leg: 5, neck: 2, ear: 'point', tail: 'tuft', snout: 1, hooves: '#2a1a10' }),
    deer: beast('beast_deer', drawQuad, { body: '#b07a48', dark: '#7a4a24', belly: '#f0d8b0', spots: '#f0d8b0', len: 8, h: 3, leg: 5, neck: 1, ear: 'point', horns: 'antler', tail: 'short', hooves: '#3a2a1a' }),
    rabbit: beast('beast_rabbit', drawQuad, { body: '#c8b8a0', dark: '#8a7a6a', belly: '#f4ece0', len: 5, h: 3, leg: 1, ear: 'long', tail: 'fluff', headW: 3, hop: true }),
    fox: beast('beast_fox', drawQuad, { body: '#e0702a', dark: '#9a4010', belly: '#f8e8d8', len: 7, h: 3, leg: 2, ear: 'point', tail: 'bushy', tailTip: '#ffffff', snout: 2, nose: '#1a1418', headW: 3 }),
    snake: beast('beast_snake', drawSerpent, { body: '#5a9a3a', belly: '#c8e0a0', pattern: '#3a6a2a' }),
    scorpion: beast('beast_scorpion', drawScorpion, { body: '#b0702a', sting: '#e83a4a' }),
    bat: monster('beast_bat', 'bat', ['#7a5a4a', '#4a3428', '#a88a70', '#ffe070', '#f0d0a0'])
  };
  for (const [k, id] of Object.entries({ npc_cat: 'cat', npc_dog: 'dog', npc_chicken: 'chicken', npc_sheep: 'sheep', npc_cow: 'cow', npc_horse: 'horse',
    w_deer: 'deer', w_rabbit: 'rabbit', w_fox: 'fox', w_bat: 'bat', w_snake: 'snake', w_scorpion: 'scorpion' })) C.alias(k, BEASTS[id]);

  // ── enemies and bosses ───────────────────────────────────────────────────
  const E = (key, id) => C.alias('en_' + key, id);
  E('Thornback Boar', beast('foe_boar', drawQuad, { body: '#6a4a3a', dark: '#3a2a20', belly: '#8a6a50', bristle: '#4a8a3a', len: 9, h: 4, leg: 2, ear: 'point', horns: 'tusk', tail: 'thin', snout: 2, nose: '#3a2420', butt: true }));
  E('Hill Bandit', human('foe_hill_bandit', { skin: SKIN[1], hair: HAIR[1], hairStyle: 'spiky', hat: 'bandana', hatColor: '#c0392b', top: '#8a5a32', bottom: '#4a3a2a', mask: '#5a3a2a', prop: 'sword' }));
  E('Bandit Archer', human('foe_bandit_archer', { skin: SKIN[2], hair: HAIR[0], hairStyle: 'short', hat: 'hood', hatColor: '#3a6a3a', top: '#5a6a3a', bottom: '#4a3a2a', prop: 'bow' }));
  E('Moss Sprite', human('foe_moss_sprite', { kid: true, float: true, skin: '#b8e8a0', hair: '#3a9a4a', hairStyle: 'wild', top: '#4a9a3a', bottom: '#3a7a2a', wings: '#d8ffd0', bigEyes: true, eyes: '#1a4a1a' }));
  E('Bandit King Gorran', human('boss_gorran', { big: true, skin: SKIN[2], hair: HAIR[4], hairStyle: 'wild', hat: 'crown', gem: '#d83a4a', beard: HAIR[4], longBeard: true, top: '#7a3a2a', armor: '#8a6a3a', bottom: '#3a2a20', cape: '#c0392b', prop: 'axe' }));
  E('Cinder Hound', beast('foe_cinder_hound', drawQuad, { body: '#c0402a', dark: '#6a1a10', belly: '#e87a3a', mane: '#ffb03a', len: 8, h: 3, leg: 3, ear: 'point', tail: 'bushy', tailTip: '#ffd060', snout: 2, nose: '#2a0a06', eye: '#ffe070', breath: '#ff8a3a' }));
  E('Magma Golem', monster('foe_magma_golem', 'golem', ['#6a4a3a', '#3a2420', '#a0705a', '#ffb03a', '#ff5a2a']));
  E('Flame Cultist', human('foe_flame_cultist', { skin: SKIN[3], hat: 'hood', hatColor: '#9a1a1a', robe: true, top: '#c0392b', trim: '#e8c040', mask: '#2a0a0a', prop: 'staff', propColor: '#3a2a20' }));
  E('Sand Viper', beast('foe_sand_viper', drawSerpent, { body: '#d8b060', belly: '#f4e0b0', pattern: '#8a5a2a', hood: '#c09040', eye: '#e83a3a' }));
  E('Ignis, Ash Tyrant', human('boss_ignis', { big: true, skin: '#c0602a', hat: 'flames', top: '#3a1a1a', armor: '#5a2a2a', bottom: '#2a1010', cape: '#e85a2a', eyes: '#ffe070', prop: 'sword', gloves: '#2a1010' }));
  E('Frost Wolf', beast('foe_frost_wolf', drawQuad, { body: '#a8c0d8', dark: '#5a7898', belly: '#e8f4ff', len: 8, h: 3, leg: 3, ear: 'point', tail: 'bushy', tailTip: '#ffffff', snout: 2, nose: '#1a2a3a', eye: '#7fe0ff' }));
  E('Yeti Brute', human('foe_yeti', { big: true, skin: '#8ab0d8', hair: '#f4f8ff', hairStyle: 'wild', top: '#f4f8ff', bottom: '#e0e8f4', shoes: '#c8d4e4', sleeves: '#f4f8ff', gloves: '#c8d4e4', eyes: '#1a2a4a', prop: 'fist' }));
  E('Glacier Witch', human('foe_glacier_witch', { skin: SKIN[0], hair: '#bfe8ff', hairStyle: 'long', hat: 'wizard', hatColor: '#2a5a9a', hatBand: '#bfe8ff', robe: true, top: '#3a7ac8', trim: '#bfe8ff', prop: 'staff' }));
  E('Harpy', human('foe_harpy', { skin: SKIN[1], hair: '#8a5a8a', hairStyle: 'wild', top: '#a87ab0', bottom: '#6a4a6a', wings: '#c8a0d0', shoes: '#e8c040', eyes: '#e8c040', float: true }));
  E('Glaciera, the White Queen', human('boss_glaciera', { skin: '#e8f4ff', hair: '#f4f8ff', hairStyle: 'long', hat: 'tiara', hatColor: '#bfe8ff', gem: '#7fe0ff', robe: true, top: '#e8f4ff', trim: '#7fe0ff', cape: '#bfe8ff', prop: 'staff', eyes: '#3a7ac8' }));
  E('Volt Runner', human('foe_volt_runner', { skin: SKIN[2], hair: '#f0e040', hairStyle: 'spiky', hat: 'goggles', top: '#e0b030', bottom: '#2a2a30', trim: '#3a3a40', prop: 'dagger' }));
  E('Syndicate Gunner', human('foe_syndicate_gunner', { skin: SKIN[1], hair: HAIR[0], hairStyle: 'short', hat: 'cap', hatColor: '#2a2a30', coat: '#2a2a30', top: '#4a4a52', bottom: '#2a2a30', glasses: '#101014', prop: 'gun' }));
  E('Psi Agent', human('foe_psi_agent', { skin: SKIN[0], hair: '#7a3a9a', hairStyle: 'short', top: '#3a2a5a', coat: '#2a1a3a', bottom: '#2a1a3a', glasses: '#c070e0', prop: 'orb', propColor: '#c070e0' }));
  E('Riot Mech', monster('foe_riot_mech', 'golem', ['#6a7a8a', '#3a4450', '#a8b4c0', '#3ae8ff', '#e8c040']));
  E('Director Null', human('boss_director_null', { skin: '#d8d8dc', hair: '#2a2a30', hairStyle: 'short', mask: '#f0f0f0', top: '#1a1a1e', coat: '#101014', bottom: '#1a1a1e', trim: '#c070e0', eyes: '#c070e0', prop: 'orb', propColor: '#c070e0' }));
  E('Grave Knight', human('foe_grave_knight', { skin: '#8a8a9a', hat: 'helmet', hatColor: '#3a3a44', plume: '#6a1a2a', armor: '#4a4a56', top: '#2a2a34', bottom: '#2a2a34', eyes: '#e83a4a', cape: '#3a1a2a', prop: 'sword' }));
  E('Plague Doctor', human('foe_plague_doctor', { skin: SKIN[0], hat: 'plague', hatColor: '#1a1a1e', robe: true, top: '#2a2a30', gloves: '#3a2a20', prop: 'cane', propColor: '#3a2a20' }));
  E('Shade Stalker', human('foe_shade_stalker', { skin: '#5a4a6a', hat: 'hood', hatColor: '#1a1424', top: '#2a2034', bottom: '#1a1424', mask: '#0a0810', eyes: '#c58cff', cape: '#1a1424', prop: 'dagger' }));
  E('Bone Colossus', human('foe_bone_colossus', { big: true, skin: '#e8e0d0', hairStyle: 'bald', top: '#d8d0c0', ribs: true, bottom: '#c8c0b0', sleeves: '#d8d0c0', shoes: '#b8b0a0', eyes: '#e83a4a', prop: 'axe' }));
  E('Morrigan, Queen of Ends', human('boss_morrigan', { skin: '#d8d0e0', hair: '#1a1424', hairStyle: 'long', hat: 'crown', gem: '#9a3ae8', robe: true, top: '#2a1a34', trim: '#9a3ae8', cape: '#1a0a24', wings: '#3a2a4a', eyes: '#c58cff', prop: 'scythe' }));
  E('Seraph Sentinel', human('foe_seraph', { skin: SKIN[0], hair: '#f0d070', hairStyle: 'short', hat: 'halo', armor: '#f0f0f4', top: '#e8e8f0', bottom: '#c8c8d8', wings: '#ffffff', prop: 'spear', propColor: '#e8c040' }));
  E('Chrono Wraith', monster('foe_chrono_wraith', 'ghost', ['#e8c040', '#9a7a1a', '#fff0a0', '#2a1a06', '#7fe0ff']));
  E('Star Eater', monster('foe_star_eater', 'eye', ['#3a2a6a', '#1a1034', '#7a6ac8', '#ffffff', '#ffe070']));
  E('Wyrmling', beast('foe_wyrmling', drawQuad, { body: '#3ac8b0', dark: '#1a7a6a', belly: '#a0f0e0', len: 7, h: 3, leg: 2, horns: 'dragon', wings: '#2aa890', tail: 'long', snout: 1, eye: '#ffe070', breath: '#7ff6ff' }));
  E('Aurelion, Dragon of Eternity', beast('boss_aurelion', drawQuad, { body: '#e8c040', dark: '#9a7a1a', belly: '#fff0a0', len: 9, h: 4, leg: 3, neck: 2, big: true, horns: 'dragon', hornColor: '#ffffff', wings: '#f0d060', tail: 'long', snout: 2, nose: '#5a3a0a', eye: '#3a1a6a', breath: '#ffe070' }));

  // ── named recruit heroes ─────────────────────────────────────────────────
  const N = (key, id, spec) => C.alias(key, human(id, spec));
  N('rec_tessa', 'hero_tessa', { skin: SKIN[1], hair: '#a14b31', hairStyle: 'ponytail', top: '#287259', trim: '#f6bc54', scarf: '#f6bc54', bottom: '#39354a', prop: 'bow' });
  N('rec_kaede', 'hero_kaede', { skin: SKIN[0], hair: '#1a1418', hairStyle: 'ponytail', top: '#c0392b', trim: '#f0f0f0', bottom: '#2a2a30', robe: false, prop: 'katana' });
  N('rec_brakk', 'hero_brakk', { big: true, skin: SKIN[2], hair: '#5a3820', hairStyle: 'short', beard: '#5a3820', armor: '#8a94a6', top: '#5a6a7a', bottom: '#3a3a44', prop: 'hammer' });
  N('rec_lumi', 'hero_lumi', { skin: SKIN[0], hair: '#e8c860', hairStyle: 'bun', robe: true, top: '#f4f0e8', trim: '#e86a9a', bigEyes: true, prop: 'staff' });
  N('rec_riko', 'hero_riko', { skin: SKIN[1], hair: '#f0e040', hairStyle: 'wild', robe: true, top: '#2f6ab0', trim: '#f0e040', prop: 'orb', propColor: '#f0e040' });
  N('rec_vex', 'hero_vex', { skin: '#c8b8d0', hat: 'hood', hatColor: '#1a1424', top: '#2a2034', bottom: '#1a1424', scarf: '#7a3a9a', mask: '#0a0810', eyes: '#c58cff', prop: 'dagger' });
  N('rec_garrow', 'hero_garrow', { skin: SKIN[2], hair: '#8a5a2e', hairStyle: 'short', hat: 'fedora', hatColor: '#6a4426', coat: '#8a5a32', top: '#e8dcc0', bottom: '#4a3a2a', scarf: '#c0392b', prop: 'gun' });
  N('rec_onimaru', 'hero_onimaru', { big: true, skin: '#d86a4a', hair: '#1a1418', hairStyle: 'wild', hat: 'horns', top: '#d86a4a', sleeves: '#d86a4a', bottom: '#2a2a30', trim: '#e8c040', eyes: '#ffe070', prop: 'fist' });
  N('rec_seren', 'hero_seren', { skin: SKIN[1], hairStyle: 'bald', hat: 'halo', top: '#e8862a', bottom: '#e8862a', trim: '#8a3a1a', robe: false, prop: 'fist' });

  // ── named NPCs get a stable variant of their role ────────────────────────
  const paletteVariant = C.npcVariant;
  C.npcVariant = function (key, seed) {
    const role = ROLE_OF[key];
    if (!role || !seed) return role ? `hum_${role}_0` : paletteVariant(key, seed);
    return `hum_${role}_${C.hash(String(seed)) % ROLES[role][0]}`;
  };
  // for the gallery and tools
  C.cast = { ROLES: Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [k, v[0]])), ROLE_OF, BEASTS, enemyKeys: () => Object.keys(root.AVSprites.frames).filter(k => k.startsWith('en_')) };
})(window);
