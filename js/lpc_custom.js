/* ANIME VS+ — custom LPC sprites built in the browser from the part kit (presentation only).
 * A fighter's look (c.look) is plain data: { body, head, hair, headwear, torso, cape, legs, feet, weapon,
 * colors: { skin, eye, hair, headwear, torso, cape, legs, feet } }. compose() stacks the kit's per-layer sheets
 * (tools/build_lpc_kit.js -> assets/lpc/kit, js/lpc_kit_data.js) in z order, recolours each layer by swapping its
 * LPC base ramp for the chosen ramp, and packs the clips exactly like tools/build_lpc.js. The result is registered
 * as an AVLpcData sheet under the key 'cu_<id>', so every renderer animates it like any class sprite.
 * The weapon picks the attack motion (AVLpcKit.motions) and is recorded as the sheet's weapon for attack styles.
 * Godot: the same layer sheets + ramps stack into an AnimatedSprite2D (or bake one SpriteFrames per save).
 */
(function (root) {
  'use strict';
  const KIT = root.AVLpcKit;
  const PARTS = ['base', 'head', 'hair', 'headwear', 'torso', 'cape', 'legs', 'feet', 'weapon'];
  const COVERING_HEADWEAR = new Set(['hood', 'greathelm', 'barbuta']);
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
    return out;
  }
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /** Target ramp for a layer channel, or null to keep the art's own colours. */
  function rampFor(ch, part, look) {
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
    const headwearZ = Math.min(...headwear.map(rec => rec.z));
    for (const p of PARTS) {
      // Fully covered hair can extend past the headwear's silhouette even when drawn beneath it.
      // Godot: skip the hair layers for the same hood and helmet options.
      if (p === 'hair' && COVERING_HEADWEAR.has(look.headwear)) continue;
      const opt = p === 'base' ? 'body' : look[p];
      for (const rec of (byPart[p] && byPart[p][opt]) || []) {
        const z = p === 'hair' ? Math.min(rec.z, headwearZ) : rec.z;
        out.push({ part: p, rec, z });
      }
    }
    return out.sort((a, b) => a.z - b.z);
  }
  /** Stack one sheet group ('common' or an attack motion) into a canvas of size w x h. */
  async function stack(layers, group, w, h, look) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tg = tmp.getContext('2d', { willReadFrequently: true }); tg.imageSmoothingEnabled = false;
    const imgs = await Promise.all(layers.map(L => (L.rec.sheets[group] ? loadImage(L.rec.sheets[group]) : null)));
    layers.forEach((L, i) => {
      const img = imgs[i]; if (!img) return;
      tg.clearRect(0, 0, w, h); tg.drawImage(img, 0, 0);
      const maps = L.rec.channels.map(ch => ({ from: ch.from, to: rampFor(ch, L.part, look) })).filter(m => m.to);
      recolour(tg, img.width, img.height, maps);
      g.drawImage(tmp, 0, 0);
    });
    return c;
  }

  /** Compose a look into { canvas, record } (record in the AVLpcData sheet format). */
  async function compose(rawLook, meta = {}) {
    const look = normalize(rawLook), layers = layersOf(look), motion = KIT.motions[look.weapon], walk = 'walk_' + KIT.walks[look.weapon];
    // three stacked groups: walk (idle + move), the weapon's attack motion, and common (cast + ko)
    const size = clips => ({ w: Math.max(...Object.values(clips).flatMap(c => [c.left.n * c.left.f, c.right.n * c.right.f])), h: Object.values(clips).reduce((a, c) => a + c.left.f + c.right.f, 0) });
    const groups = { [walk]: KIT.layout[walk], attack: { attack: KIT.layout.attack[motion] }, common: KIT.layout.common };
    const sheetName = { [walk]: walk, attack: motion, common: 'common' };
    const canv = {};
    await Promise.all(Object.entries(groups).map(async ([g, clips]) => { const { w, h } = size(clips); canv[g] = await stack(layers, sheetName[g], w, h, look); }));
    // where each clip/direction row sits inside its group canvas
    const src = {};
    for (const [g, clips] of Object.entries(groups)) { let y = 0; for (const [clip, c] of Object.entries(clips)) for (const dir of ['left', 'right']) { src[clip + dir] = { canvas: canv[g], sy: y, n: c[dir].n, f: c[dir].f }; y += c[dir].f; } }
    // pack in clip order idle, move, attack, cast, ko (as tools/build_lpc.js), left row then right row
    const rows = [];
    for (const clip of ['idle', 'move', 'attack', 'cast', 'ko']) for (const dir of ['left', 'right']) rows.push({ clip, dir, ...src[clip + dir] });
    const W = Math.max(...rows.map(r => r.n * r.f)), H = rows.reduce((a, r) => a + r.f, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const og = out.getContext('2d'); og.imageSmoothingEnabled = false;
    const clips = {};
    let y = 0;
    for (const r of rows) {
      og.drawImage(r.canvas, 0, r.sy, r.n * r.f, r.f, 0, y, r.n * r.f, r.f);
      clips[r.clip] = clips[r.clip] || { fps: r.clip === 'attack' && /shoot/.test(motion) ? 16 : FPS[r.clip], loop: r.clip === 'idle' || r.clip === 'move', anim: r.clip === 'attack' ? motion : r.clip };
      clips[r.clip][r.dir] = { y, f: r.f, n: r.n, feet: (r.f - 64) / 2 + 62 };
      y += r.f;
    }
    // a short blob: URL (not a data: URL) because portraits put the sheet URL in inline CSS
    const blob = await new Promise(ok => out.toBlob(ok, 'image/png'));
    const record = { img: URL.createObjectURL(blob), cls: meta.cls || 'FIGHTER', weapon: look.weapon, label: meta.label || 'Custom sprite', move: null, clips, custom: true };
    return { canvas: out, record, look };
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
    for (const p of ['headwear', 'torso', 'cape', 'legs', 'feet']) { const m = (KIT.materials[p] || {})[look[p]] || 'cloth'; look.colors[p] = pick(Object.keys(KIT.swatches[m])); }
    return normalize(look);
  }
  root.AVLpcCustom = { PARTS, normalize, compose, register, key, ready, randomLook };
})(typeof window !== 'undefined' ? window : globalThis);
