/* ANIME VS+ — custom LPC sprites built in the browser from the part kit (presentation only).
 * A fighter's look (c.look) is plain data: { body, build, height, head, hair, headwear, torso, cape, hands, legs, feet, weapon,
 * grip (the way it fights: an id from AVLpcKit.styles[weapon], the weapon's own way first), colors: { skin, eye, hair, headwear, torso, cape, legs, feet } }. compose() stacks the kit's per-layer sheets
 * (tools/build_lpc_kit.js -> assets/lpc/kit, js/lpc_kit_data.js) in z order, recolours each layer by swapping its
 * LPC base ramp for the chosen ramp, and packs the clips exactly like tools/build_lpc.js. The result is registered
 * as an AVLpcData sheet under the key 'cu_<id>', so every renderer animates it like any class sprite.
 * The weapon picks the attack motion (AVLpcKit.motions) and is recorded as the sheet's weapon for attack styles.
 * Every look also gets a 'gun' clip: the shoot row without the weapon layers, so a GUN move can put the weapon away
 * and aim a drawn pistol from empty hands (AVAttackStyle.gunPose picks its frames).
 * Godot: the same layer sheets + ramps stack into an AnimatedSprite2D (or bake one SpriteFrames per save).
 */
(function (root) {
  'use strict';
  const KIT = root.AVLpcKit;
  const PARTS = ['base', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon'];
  const optionOf = (part, id) => KIT.options[part].find(o => o.id === id) || {};
  const FPS = { idle: 2, move: 12, attack: 12, cast: 10, ko: 8, gun: 16 };
  const images = new Map();
  const loadImage = src => {
    if (!images.has(src)) images.set(src, new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; }));
    return images.get(src);
  };

  /** Fill gaps and drop unknown values so any saved look composes. */
  function normalize(look) {
    const d = KIT.defaults, L = Object.assign({}, d, look || {}), out = { colors: Object.assign({}, d.colors, (look && look.colors) || {}) };
    out.body = KIT.bodies.some(b => b.id === L.body) ? L.body : d.body;
    out.build = KIT.builds.some(b => b.id === L.build) ? L.build : d.build;
    out.height = KIT.heights.some(h => h.id === L.height) ? L.height : d.height;
    for (const p of PARTS.slice(1)) out[p] = KIT.options[p].some(o => o.id === L[p]) ? L[p] : d[p];
    const styles = KIT.styles[out.weapon] || [];
    out.grip = styles.some(g => g.id === L.grip) ? L.grip : styles.length ? styles[0].id : KIT.grips[0].id;
    return out;
  }
  /**
   * How a look fights (an AVLpcKit.styles entry: two weapons' grip, or a single weapon's second way), or null for a single
   * weapon's own way. `motion` = the attack sheet; `body` = the motion whose sheets the body, clothes and shield borrow;
   * `walk` = the weapon walks held that way too (its other layers are hidden); `order`/`idle` = frames of the attack sheet.
   */
  const gripOf = look => {
    const list = KIT.styles[look.weapon] || [], st = list.find(g => g.id === look.grip) || list[0] || null;
    return st && (optionOf('weapon', look.weapon).dual || st !== list[0]) ? st : null;
  };
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /** Target ramp for a layer channel, or null to keep the art's own colours. */
  function rampFor(ch, part, look) {
    if (ch.to) return ch.to; // dyed for good (a white shirt under a jacket)
    const name = ch.use === 'skin' ? look.colors.skin : ch.use === 'eye' ? look.colors.eye : ch.use === 'hair' ? look.colors.hair : look.colors[part];
    const sw = KIT.swatches[ch.material];
    return (sw && sw[name]) || null;
  }
  function recolour(ctx, w, h, maps) {
    if (!maps.length || !w || !h) return;
    const im = ctx.getImageData(0, 0, w, h), d = im.data, exact = new Map(), near = [];
    for (const { from, to } of maps) from.forEach((f, i) => { const s = hexRgb(f), t = hexRgb(to[Math.min(i, to.length - 1)]); exact.set((s[0] << 16) | (s[1] << 8) | s[2], t); near.push([s, t]); });
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let t = exact.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      // same ±1 tolerance as the LPC generator's CPU recolour, for anti-aliased edge pixels
      if (!t) for (const [s, tt] of near) if (Math.abs(d[i] - s[0]) <= 1 && Math.abs(d[i + 1] - s[1]) <= 1 && Math.abs(d[i + 2] - s[2]) <= 1) { t = tt; break; }
      if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; }
    }
    ctx.putImageData(im, 0, 0);
  }
  function layersOf(look) {
    const out = [], byPart = KIT.layers[look.body];
    const headwear = byPart.headwear[look.headwear] || [];
    // the hat or helmet itself comes first; ears, horns and wings can have further layers behind the body
    const headwearZ = headwear.length ? headwear[0].z : Infinity, fit = optionOf('headwear', look.headwear).fit;
    for (const p of PARTS) {
      // Fully covered hair can extend past the headwear's silhouette even when drawn beneath it.
      // Godot: skip the hair layers for the same hood and helmet options.
      if (p === 'hair' && fit === 'cover') continue;
      const opt = p === 'base' ? 'body' : look[p];
      for (const rec of (byPart[p] && byPart[p][opt]) || []) {
        const z = p === 'hair' ? Math.min(rec.z, headwearZ) : rec.z;
        out.push({ part: p, rec, z, trim: p === 'hair' && fit === 'hat' });
      }
    }
    return out.sort((a, b) => a.z - b.z);
  }
  /**
   * Under a hat, hair may hang out below the rim but not stand up through the crown: in every frame, clear the hair above
   * the hat's top edge, and beside the hat everything above the rim's own end. `rows` are the group's [y, frame size, clip] rows.
   * Godot: a stencil/clip mask on the hair layer from the hat layer.
   */
  function trimHair(ctx, hat, w, rows) {
    for (const [y0, f, clip] of rows) for (let x0 = 0, i = 0; x0 + f <= w; x0 += f, i++) {
      if (clip === 'ko' && i > 3) break; // face down on the ground the crown points the other way
      const h = hat.getImageData(x0, y0, f, f).data, top = new Array(f).fill(-1);
      let l = -1, r = -1;
      const solid = (x, y) => h[(y * f + x) * 4 + 3] > 200;
      for (let x = 0; x < f; x++) for (let y = 0; y < f; y++) if (solid(x, y)) { top[x] = y; if (l < 0) l = x; r = x; break; }
      if (l < 0) continue;
      const im = ctx.getImageData(x0, y0, f, f);
      for (let x = 0; x < f; x++) { const cut = x < l ? top[l] : x > r ? top[r] : top[x]; for (let y = 0; y < cut; y++) im.data[(y * f + x) * 4 + 3] = 0; }
      ctx.putImageData(im, x0, y0);
    }
  }
  /* Builds and heights: every layer is bent the same way before it is stacked, so clothes keep fitting.
   * The head, hair and hat only move up or down; a weapon moves as one piece with the hand that holds it.
   * Godot: bake the same per-pixel move into the SpriteFrames, or give each layer a displacement shader. */
  const PAD = 8; // room added round a frame for tall fighters and wide shoulders
  const HEAD = ['head', 'hair', 'headwear'];
  /** What a look does to a frame, or null for the average figure. */
  function figureOf(look) {
    const wide = KIT.builds.find(b => b.id === look.build).wide, h = KIT.heights.find(x => x.id === look.height), rows = h.grow || h.shrink || [];
    if (!wide.length && !rows.length) return null;
    const at = (y, k) => { const n = wide.findIndex(w => w[0] >= y); if (n < 0) return wide.length ? wide[wide.length - 1][k] : 0; if (!n) return wide[0][k]; const [a, b] = [wide[n - 1], wide[n]]; return Math.round(a[k] + (b[k] - a[k]) * (y - a[0]) / (b[0] - a[0])); };
    return { front: y => (wide.length ? at(y, 1) : 0), back: y => (wide.length ? at(y, 2) : 0), rows, sign: h.grow ? 1 : -1 };
  }
  const riseOf = look => { const h = KIT.heights.find(x => x.id === look.height); return h.grow ? h.grow.length : h.shrink ? -h.shrink.length : 0; };
  /** Falling over: the figure's height goes as the fighter folds up, and lying down it has no waist to widen. */
  const UPRIGHT = [1, 1, 0.6, 0.3, 0, 0];
  /** Bend every frame of one group. `layers` = [{ part, data }], `rows` = [y, frame size, clip, facing]; returns the wider frames. */
  function bend(layers, fig, w, rows, spins, twoHanded) {
    const out = layers.map(() => ({})), H = rows.reduce((a, r) => a + r[1] + 2 * PAD, 0), cols = Math.max(...rows.map(r => Math.floor(w / r[1]))), W = Math.max(...rows.map(r => Math.floor(w / r[1]) * (r[1] + 2 * PAD)));
    const px = layers.map(() => new ImageData(W, H)), base = layers.findIndex(l => l.part === 'base');
    let oy = 0;
    for (const [y0, f, clip, dir] of rows) {
      const off = (f - 64) / 2, F = f + 2 * PAD;
      for (let i = 0; i < cols && (i + 1) * f <= w; i++) {
        const x0 = i * f, alpha = (k, x, y) => layers[k].data[((y0 + y) * w + x0 + x) * 4 + 3];
        const part = clip === 'ko' ? UPRIGHT[i] ?? 0 : 1, seams = fig.rows.slice(0, Math.round(fig.rows.length * part)), flat = clip === 'ko' && part < 0.5, even = clip === 'ko' || (spins && clip === 'attack');
        // the middle of the body: half way through its solid pixels at the hips
        let n = 0; const seen = [];
        if (base >= 0) for (let y = off + 44; y < off + 50; y++) for (let x = 0; x < f; x++) if (alpha(base, x, y)) { seen[x] = (seen[x] || 0) + 1; n++; }
        let cx = f / 2; if (n) { let k = 0; for (let x = 0; x < f; x++) { k += seen[x] || 0; if (k * 2 >= n) { cx = x; break; } } }
        const side = (y, right) => { if (flat) return 0; const a = fig.front(y - off), b = fig.back(y - off); return even ? Math.round((a + b) / 2) : (right === (dir === 'right') ? a : b); };
        const lift = y => fig.sign * seams.filter(s => s + off >= y).length;
        const total = lift(-1);
        // out row -> source row for the body
        const from = []; for (let y = f - 1, o = f - 1; y >= 0; y--) { const s = seams.includes(y - off); if (s && fig.sign < 0) continue; from[o-- + PAD] = y; if (s) from[o-- + PAD] = y; }
        const copy = (k, sx, sy, dx, dy) => { const s = ((y0 + sy) * w + x0 + sx) * 4, d = layers[k].data; if (!d[s + 3] || dx < 0 || dy < 0 || dx >= F || dy >= F) return; const t = ((oy + dy) * W + i * F + dx) * 4, q = px[k].data; q[t] = d[s]; q[t + 1] = d[s + 1]; q[t + 2] = d[s + 2]; q[t + 3] = d[s + 3]; };
        // the hand: where the weapon and the body touch
        let hx = 0, hy = 0, hn = 0;
        layers.forEach((l, k) => { if (l.part !== 'weapon' || base < 0) return; for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) if (alpha(k, x, y) && alpha(base, x, y) && y > off + 30) { hx += x; hy += y; hn++; } });
        const hand = hn ? { x: hx / hn, y: Math.round(hy / hn) } : { x: cx, y: off + 44 };
        const wx = Math.abs(hand.x - cx) < 3 ? 0 : hand.x > cx ? side(hand.y, true) : -side(hand.y, false), wy = -lift(hand.y);
        layers.forEach((l, k) => {
          // Both grip openings follow the same pixel transform as the hands on a resized figure.
          const rigidWeapon = l.part === 'weapon' && (!twoHanded || !['idle', 'move', 'attack'].includes(clip));
          if (HEAD.includes(l.part) || rigidWeapon) {
            const mx = PAD + (l.part === 'weapon' ? wx : 0), my = PAD + (l.part === 'weapon' ? wy : -total);
            for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) copy(k, x, y, x + mx, y + my);
            return;
          }
          for (let o = 0; o < F; o++) {
            const y = from[o]; if (y == null) continue;
            const R = side(y, true), L = side(y, false), zone = 9; // the outline moves whole; what is inside it stretches or closes up
            for (let dx = -PAD; dx < f + PAD; dx++) {
              const d = dx - cx, a = d >= 0 ? R : L, m = Math.abs(d);
              const s = !a ? m : a > 0 ? (m >= zone + a ? m - a : Math.round(m * zone / (zone + a))) : (m < 3 ? m : m - a);
              const x = cx + (d < 0 ? -s : s); if (x >= 0 && x < f) copy(k, x, y, dx + PAD, o);
            }
          }
        });
      }
      oy += F;
    }
    return { px, W, H };
  }
  /** Stack one sheet group ('common' or an attack motion) into a canvas of size w x h, starting at `from` in the sheets. */
  async function stack(layers, group, w, h, look, rows, from = [0, 0]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tg = tmp.getContext('2d', { willReadFrequently: true }); tg.imageSmoothingEnabled = false;
    const grip = gripOf(look);
    const imgs = await Promise.all(layers.map(L => {
      const own = L.rec.sheets[`${group}_${look.grip}`];
      if (!own && L.rec.own && grip && grip.walk && group.startsWith('walk_')) return null; // the front layer draws the whole weapon
      const src = own || L.rec.sheets[group] || (grip && grip.body && group === grip.motion && !L.rec.sheets[grip.motion] && L.part !== 'weapon' ? L.rec.sheets[grip.body] : null);
      return src ? loadImage(src) : null;
    }));
    let hat = null;
    if (layers.some(L => L.trim)) {
      const hc = document.createElement('canvas'); hc.width = w; hc.height = h;
      hat = hc.getContext('2d', { willReadFrequently: true });
      const i = layers.findIndex(L => L.part === 'headwear' && L.rec === KIT.layers[look.body].headwear[look.headwear][0]);
      if (imgs[i]) hat.drawImage(imgs[i], -from[0], -from[1]); else hat = null;
    }
    const fig = figureOf(look), bent = [];
    layers.forEach((L, i) => {
      const img = imgs[i]; if (!img) return;
      tg.clearRect(0, 0, w, h); tg.drawImage(img, -from[0], -from[1]);
      const maps = L.rec.channels.map(ch => ({ from: ch.from, to: rampFor(ch, L.part, look) })).filter(m => m.to);
      recolour(tg, Math.min(w, img.width - from[0]), Math.min(h, img.height - from[1]), maps);
      if (L.trim && hat) trimHair(tg, hat, w, rows);
      if (fig) bent.push({ part: L.part, data: tg.getImageData(0, 0, w, h).data }); else g.drawImage(tmp, 0, 0);
    });
    if (fig) {
      const { px, W, H } = bend(bent, fig, w, rows, !!(grip && grip.spins), ['spear', 'trident', 'scythe', 'coraltrident'].includes(look.weapon));
      c.width = tmp.width = W; c.height = tmp.height = H;
      for (const p of px) { tg.putImageData(p, 0, 0); g.drawImage(tmp, 0, 0); }
    }
    return c;
  }

  /** Compose a look into { canvas, record } (record in the AVLpcData sheet format). */
  async function compose(rawLook, meta = {}) {
    const look = normalize(rawLook), layers = layersOf(look), grip = gripOf(look), motion = grip ? grip.motion : KIT.motions[look.weapon], walk = 'walk_' + KIT.walks[look.weapon];
    // four stacked groups: walk (idle + move), the weapon's attack motion, common (cast + ko) and the empty-handed
    // shoot row for a drawn pistol (gun: every layer but the weapon's)
    const size = clips => ({ w: Math.max(...Object.values(clips).flatMap(c => [c.left.n * c.left.f, c.right.n * c.right.f])), h: Object.values(clips).reduce((a, c) => a + c.left.f + c.right.f, 0) });
    const groups = { [walk]: KIT.layout[walk], attack: { attack: KIT.layout.attack[motion] }, common: KIT.layout.common };
    const sheetName = { [walk]: walk, attack: motion, common: 'common', gun: 'shoot' };
    if (KIT.layout.attack.shoot) groups.gun = { gun: KIT.layout.attack.shoot };
    const canv = {};
    await Promise.all(Object.entries(groups).map(async ([g, clips]) => { const { w, h } = size(clips); 
      let y = 0; const rows = Object.entries(clips).flatMap(([clip, c]) => [[clip, c.left.f, 'left'], [clip, c.right.f, 'right']]).map(([clip, f, dir]) => { const row = [y, f, clip, dir]; y += f; return row; });
      // Godot: the 'gun' SpriteFrames are the shoot animation with the weapon layer hidden
      canv[g] = await stack(g === 'gun' ? layers.filter(L => L.part !== 'weapon') : layers, sheetName[g], w, h, look, rows);
    }));
    // where each clip/direction row sits inside its group canvas
    const src = {}, pad = figureOf(look) ? 2 * PAD : 0; // reshaped frames are a little larger
    for (const [g, clips] of Object.entries(groups)) { let y = 0; for (const [clip, c] of Object.entries(clips)) for (const dir of ['left', 'right']) { src[clip + dir] = { canvas: canv[g], sy: y, n: c[dir].n, f: c[dir].f + pad }; y += c[dir].f + pad; } }
    // pack in clip order idle, move, attack, cast, ko (as tools/build_lpc.js), then gun; left row then right row
    const rows = [];
    for (const clip of ['idle', 'move', 'attack', 'cast', 'ko', 'gun']) for (const dir of ['left', 'right']) {
      if (clip === 'gun' && !groups.gun) continue;
      const from = grip && grip.idle && clip === 'idle' ? 'attack' : clip, frames = grip && (clip === 'idle' ? grip.idle : clip === 'attack' ? grip.order : null), r = src[from + dir];
      rows.push({ clip, dir, ...r, n: frames ? frames.length : r.n, frames });
    }
    const W = Math.max(...rows.map(r => r.n * r.f)), H = rows.reduce((a, r) => a + r.f, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const og = out.getContext('2d'); og.imageSmoothingEnabled = false;
    const clips = {};
    let y = 0;
    for (const r of rows) {
      if (r.frames) r.frames.forEach((k, i) => og.drawImage(r.canvas, k * r.f, r.sy, r.f, r.f, i * r.f, y, r.f, r.f));
      else og.drawImage(r.canvas, 0, r.sy, r.n * r.f, r.f, 0, y, r.n * r.f, r.f);
      clips[r.clip] = clips[r.clip] || { fps: r.clip !== 'attack' ? FPS[r.clip] : grip && grip.fps ? grip.fps : /shoot/.test(motion) ? 16 : FPS.attack, loop: r.clip === 'idle' || r.clip === 'move', anim: r.clip === 'attack' ? motion : r.clip };
      clips[r.clip][r.dir] = { y, f: r.f, n: r.n, feet: (r.f - 64) / 2 + 62 };
      y += r.f;
    }
    // a short blob: URL (not a data: URL) because portraits put the sheet URL in inline CSS
    const blob = await new Promise(ok => out.toBlob(ok, 'image/png'));
    const held = optionOf('weapon', look.weapon);
    // where the shot of a firing style leaves, as a share of the attack clip (AVAttackStyle uses it for the bullet)
    const fire = grip && grip.fire != null ? (grip.fire + 0.5) / clips.attack.right.n : null;
    const record = { img: URL.createObjectURL(blob), cls: meta.cls || 'FIGHTER', weapon: held.style || look.weapon, dual: !!held.dual || held.guns > 1, spins: !!(grip && grip.spins), ...(look.cape === 'wings' && { wings: true }), shield: held.shield || null, label: meta.label || 'Custom sprite', move: null, clips, rise: riseOf(look), pad, custom: true, ...(fire != null && { fire }), ...(grip && { grip: grip.id }) };
    return { canvas: out, record, look };
  }

  /** One standing frame of a look, facing right, as a square canvas: for picture buttons. `part` draws just that part. The average
   *  figure keeps every part in the same place; `figure` draws the look's own build and height, in the middle of a frame PAD larger all round. */
  async function still(rawLook, part, figure) {
    const look = normalize(figure ? rawLook : { ...rawLook, build: 'average', height: 'average' }), layers = layersOf(look).filter(L => !part || L.part === part), walk = 'walk_' + KIT.walks[look.weapon];
    if (part === 'weapon' && optionOf('weapon', look.weapon).dual) { // two weapons: the moment both are raised, which fits a square
      const m = KIT.styles[look.weapon][0].motion, f = KIT.layout.attack[m].right.f; return stack(layers, m, f, f, look, [[0, f, 'attack']], [6 * f, f]);
    }
    if (!part || layers.some(L => L.rec.sheets[walk])) { const f = KIT.layout[walk].idle.right.f; return stack(layers, walk, f, f, look, [[0, f, 'idle', 'right']], [0, f]).then(c => { if (!figure || c.width > f) return c; const o = document.createElement('canvas'); o.width = o.height = f + 2 * PAD; o.getContext('2d').drawImage(c, PAD, PAD); return o; }); }
    // some weapons only appear in the attack
    const { n, f } = KIT.layout.attack[KIT.motions[look.weapon]].right;
    return stack(layers, KIT.motions[look.weapon], f, f, look, [[0, f, 'attack']], [Math.max(0, n - 2) * f, f]);
  }

  let version = 0;
  /** Compose and register a fighter's look; resolves to its sprite key ('cu_<id>'). */
  async function register(id, look, meta) {
    const { record } = await compose(look, meta);
    const sheetId = `CUSTOM_${id}_${++version}`; // a fresh id per build so the LPC image cache never serves a stale look
    root.AVLpcData.sheets[sheetId] = record;
    (root.AVLpcAlias = root.AVLpcAlias || {})['cu_' + id] = sheetId;
    if (root.AVLpc) root.AVLpc.preload('cu_' + id);
    return 'cu_' + id;
  }
  const key = id => 'cu_' + id;
  const ready = id => !!(root.AVLpcAlias && root.AVLpcAlias['cu_' + id]);
  function randomLook(rand = Math.random) {
    const pick = list => list[Math.floor(rand() * list.length)];
    const look = { body: pick(KIT.bodies).id, build: pick(KIT.builds).id, height: pick(KIT.heights).id, colors: {} };
    for (const p of PARTS.slice(1)) look[p] = pick(KIT.options[p]).id;
    for (const [slot, mat] of [['skin', 'body'], ['eye', 'eye'], ['hair', 'hair']]) look.colors[slot] = pick(Object.keys(KIT.swatches[mat]));
    look.colors.skin = optionOf('head', look.head).skin || look.colors.skin;
    for (const p of ['headwear', 'torso', 'cape', 'hands', 'legs', 'feet']) { const m = (KIT.materials[p] || {})[look[p]] || 'cloth'; look.colors[p] = pick(Object.keys(KIT.swatches[m])); }
    look.grip = pick(KIT.styles[look.weapon] || KIT.grips).id;
    return normalize(look);
  }
  root.AVLpcCustom = { PARTS, normalize, compose, still, register, key, ready, randomLook };
})(typeof window !== 'undefined' ? window : globalThis);
