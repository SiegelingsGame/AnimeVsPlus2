/* ANIME VS+ — custom LPC sprites built in the browser from the part kit (presentation only).
 * A fighter's look (c.look) is plain data: { body, head, hair, headwear, torso, cape, hands, legs, feet, weapon,
 * grip (two-weapon sets only: a KIT.grips id), colors: { skin, eye, hair, headwear, torso, cape, legs, feet } }. compose() stacks the kit's per-layer sheets
 * (tools/build_lpc_kit.js -> assets/lpc/kit, js/lpc_kit_data.js) in z order, recolours each layer by swapping its
 * LPC base ramp for the chosen ramp, and packs the clips exactly like tools/build_lpc.js. The result is registered
 * as an AVLpcData sheet under the key 'cu_<id>', so every renderer animates it like any class sprite.
 * The weapon picks the attack motion (AVLpcKit.motions) and is recorded as the sheet's weapon for attack styles.
 * Godot: the same layer sheets + ramps stack into an AnimatedSprite2D (or bake one SpriteFrames per save).
 */
(function (root) {
  'use strict';
  const KIT = root.AVLpcKit;
  const PARTS = ['base', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon'];
  const optionOf = (part, id) => KIT.options[part].find(o => o.id === id) || {};
  const FPS = { idle: 2, move: 12, attack: 12, cast: 10, ko: 8 };
  const images = new Map();
  const loadImage = src => {
    if (!images.has(src)) images.set(src, new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; }));
    return images.get(src);
  };

  /** Fill gaps and drop unknown values so any saved look composes. */
  function normalize(look) {
    const d = KIT.defaults, L = Object.assign({}, d, look || {}), out = { colors: Object.assign({}, d.colors, (look && look.colors) || {}) };
    out.body = KIT.bodies.some(b => b.id === L.body) ? L.body : d.body;
    for (const p of PARTS.slice(1)) out[p] = KIT.options[p].some(o => o.id === L[p]) ? L[p] : d[p];
    out.grip = KIT.grips.some(g => g.id === L.grip) ? L.grip : KIT.grips[0].id;
    return out;
  }
  /** How a look holds its two weapons (a KIT.grips entry), or null with a single weapon. */
  const gripOf = look => (optionOf('weapon', look.weapon).dual ? KIT.grips.find(g => g.id === look.grip) || KIT.grips[0] : null);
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
  /** Stack one sheet group ('common' or an attack motion) into a canvas of size w x h, starting at `from` in the sheets. */
  async function stack(layers, group, w, h, look, rows, from = [0, 0]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tg = tmp.getContext('2d', { willReadFrequently: true }); tg.imageSmoothingEnabled = false;
    const imgs = await Promise.all(layers.map(L => { const src = L.rec.sheets[`${group}_${look.grip}`] || L.rec.sheets[group]; return src ? loadImage(src) : null; }));
    let hat = null;
    if (layers.some(L => L.trim)) {
      const hc = document.createElement('canvas'); hc.width = w; hc.height = h;
      hat = hc.getContext('2d', { willReadFrequently: true });
      const i = layers.findIndex(L => L.part === 'headwear' && L.rec === KIT.layers[look.body].headwear[look.headwear][0]);
      if (imgs[i]) hat.drawImage(imgs[i], -from[0], -from[1]); else hat = null;
    }
    layers.forEach((L, i) => {
      const img = imgs[i]; if (!img) return;
      tg.clearRect(0, 0, w, h); tg.drawImage(img, -from[0], -from[1]);
      const maps = L.rec.channels.map(ch => ({ from: ch.from, to: rampFor(ch, L.part, look) })).filter(m => m.to);
      recolour(tg, Math.min(w, img.width - from[0]), Math.min(h, img.height - from[1]), maps);
      if (L.trim && hat) trimHair(tg, hat, w, rows);
      g.drawImage(tmp, 0, 0);
    });
    return c;
  }

  /** Compose a look into { canvas, record } (record in the AVLpcData sheet format). */
  async function compose(rawLook, meta = {}) {
    const look = normalize(rawLook), layers = layersOf(look), grip = gripOf(look), motion = grip ? grip.motion : KIT.motions[look.weapon], walk = 'walk_' + KIT.walks[look.weapon];
    // three stacked groups: walk (idle + move), the weapon's attack motion, and common (cast + ko)
    const size = clips => ({ w: Math.max(...Object.values(clips).flatMap(c => [c.left.n * c.left.f, c.right.n * c.right.f])), h: Object.values(clips).reduce((a, c) => a + c.left.f + c.right.f, 0) });
    const groups = { [walk]: KIT.layout[walk], attack: { attack: KIT.layout.attack[motion] }, common: KIT.layout.common };
    const sheetName = { [walk]: walk, attack: motion, common: 'common' };
    const canv = {};
    await Promise.all(Object.entries(groups).map(async ([g, clips]) => { const { w, h } = size(clips); 
      let y = 0; const rows = Object.entries(clips).flatMap(([clip, c]) => [[clip, c.left.f], [clip, c.right.f]]).map(([clip, f]) => { const row = [y, f, clip]; y += f; return row; });
      canv[g] = await stack(layers, sheetName[g], w, h, look, rows);
    }));
    // where each clip/direction row sits inside its group canvas
    const src = {};
    for (const [g, clips] of Object.entries(groups)) { let y = 0; for (const [clip, c] of Object.entries(clips)) for (const dir of ['left', 'right']) { src[clip + dir] = { canvas: canv[g], sy: y, n: c[dir].n, f: c[dir].f }; y += c[dir].f; } }
    // pack in clip order idle, move, attack, cast, ko (as tools/build_lpc.js), left row then right row
    const rows = [];
    for (const clip of ['idle', 'move', 'attack', 'cast', 'ko']) for (const dir of ['left', 'right']) {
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
      clips[r.clip] = clips[r.clip] || { fps: r.clip !== 'attack' ? FPS[r.clip] : grip ? grip.fps : /shoot/.test(motion) ? 16 : FPS.attack, loop: r.clip === 'idle' || r.clip === 'move', anim: r.clip === 'attack' ? motion : r.clip };
      clips[r.clip][r.dir] = { y, f: r.f, n: r.n, feet: (r.f - 64) / 2 + 62 };
      y += r.f;
    }
    // a short blob: URL (not a data: URL) because portraits put the sheet URL in inline CSS
    const blob = await new Promise(ok => out.toBlob(ok, 'image/png'));
    const held = optionOf('weapon', look.weapon);
    const record = { img: URL.createObjectURL(blob), cls: meta.cls || 'FIGHTER', weapon: held.style || look.weapon, dual: !!held.dual, spins: !!(grip && grip.spins), shield: held.shield || null, label: meta.label || 'Custom sprite', move: null, clips, custom: true };
    return { canvas: out, record, look };
  }

  /** One standing frame of a look, facing right, as a square canvas: for picture buttons. `part` draws just that part. */
  async function still(rawLook, part) {
    const look = normalize(rawLook), layers = layersOf(look).filter(L => !part || L.part === part), walk = 'walk_' + KIT.walks[look.weapon];
    if (part === 'weapon' && gripOf(look)) { // two weapons: the moment both are raised, which fits a square
      const m = KIT.grips[0].motion, f = KIT.layout.attack[m].right.f; return stack(layers, m, f, f, look, [[0, f, 'attack']], [6 * f, f]);
    }
    if (!part || layers.some(L => L.rec.sheets[walk])) { const f = KIT.layout[walk].idle.right.f; return stack(layers, walk, f, f, look, [[0, f, 'idle']], [0, f]); }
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
    const look = { body: pick(KIT.bodies).id, colors: {} };
    for (const p of PARTS.slice(1)) look[p] = pick(KIT.options[p]).id;
    for (const [slot, mat] of [['skin', 'body'], ['eye', 'eye'], ['hair', 'hair']]) look.colors[slot] = pick(Object.keys(KIT.swatches[mat]));
    for (const p of ['headwear', 'torso', 'cape', 'hands', 'legs', 'feet']) { const m = (KIT.materials[p] || {})[look[p]] || 'cloth'; look.colors[p] = pick(Object.keys(KIT.swatches[m])); }
    look.grip = pick(KIT.grips).id;
    return normalize(look);
  }
  root.AVLpcCustom = { PARTS, normalize, compose, still, register, key, ready, randomLook };
})(typeof window !== 'undefined' ? window : globalThis);
