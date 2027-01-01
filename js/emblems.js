// Emblems: draws the shape tables in js/emblem_data.js as inline SVG "arcade stickers".
// Presentation only. It builds strings, so it also runs in Node for tests.
// Godot: one emblem = a Control that draws the same paths (or SVGs exported from this file),
// with the frame, field colour and tier passed in as properties.
(function (root) {
  const DATA = root.AVEmblemData || (typeof require === 'function' ? require('./emblem_data.js') : null);
  const INK = DATA.ink, GOLD = '#ffe066';
  const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const lum = c => { const [r, g, b] = hex(c); return (.3 * r + .59 * g + .11 * b) / 255; };
  // Mark colours for a field colour: white main, tinted shade, and accents that stay readable on light fields.
  function palette(field) {
    const light = lum(field) > .62, accent = light ? mix(field, '#7a1f5c', .6) : mix(field, '#ffffff', .5);
    return { w: '#ffffff', s: mix('#d9cdf0', field, .22), c: accent, d: mix(accent, INK, .35), g: GOLD, a: light ? mix(field, '#5a2a6a', .6) : mix(field, INK, .12) };
  }
  // Each layer draws every ink outline first and the fills second, so touching pieces of one layer
  // merge into one silhouette while a new layer sits on top with its own edge.
  function drawShapes(list, pal, edge) {
    const n = v => +v.toFixed(2);
    const one = ([role, d, w, x, y, s, rot], outline) => {
      const t = (x || y || s !== 1 || rot) ? ` transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}${s !== 1 ? ` scale(${s})` : ''}"` : '';
      if (outline) return role === 'k' ? '' : `<path d="${d}"${t} fill="${w ? 'none' : INK}" stroke-width="${n(w + edge / s)}"/>`;
      const color = role === 'k' ? INK : pal[role];
      return w ? `<path d="${d}"${t} fill="none" stroke="${color}" stroke-width="${w}"/>` : `<path d="${d}"${t} fill="${color}"/>`;
    };
    const layers = [[]];
    for (const shape of list) shape[0] === 'L' ? layers.push([]) : layers[layers.length - 1].push(shape);
    return layers.map(layer => `<g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">${layer.map(s => one(s, true)).join('')}</g><g stroke-linejoin="round" stroke-linecap="round">${layer.map(s => one(s, false)).join('')}</g>`).join('');
  }
  let uid = 0;
  const RAYS = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, p = q => `${(80 * Math.cos(q)).toFixed(1)} ${(80 * Math.sin(q)).toFixed(1)}`; return `M0 0L${p(a)}L${p(a + .39)}Z`; }).join('');
  /**
   * tier 0 = plain frame, 1 = double rim and rays (subclass), 2 = wings, split field and element seal (speciality).
   * size is the height in px of a tier-0 emblem; leave it out for an inline emblem sized by the text (.emb).
   */
  function badge({ frame, field, field2, pure, shapes, tier = 0, seal, scale = 1 }, size, label) {
    const id = 'emb' + (++uid), big = tier === 2;
    const W = big ? 136 : 112, H = big ? 138 : 120, top = big ? -68 : -56;
    let out = '';
    if (big) {
      const wing = m => `<g transform="scale(${m} 1)"><path d="M34 -12Q52 -20 64 -38Q66 -22 60 -13Q66 -13 66 -13Q64 0 57 4Q62 5 62 5Q57 19 38 20Z" fill="${GOLD}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M42 0Q54 -6 60 -13M42 10Q52 9 57 4" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>`;
      out += wing(1) + wing(-1);
    }
    out += `<path d="${frame}" transform="translate(0 6)" fill="${INK}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>`
      + `<path d="${frame}" fill="${INK}" stroke="${INK}" stroke-width="${tier ? 12 : 10}" stroke-linejoin="round"/>`
      + `<path d="${frame}" fill="#fff" stroke="#fff" stroke-width="${tier ? 4 : 2}" stroke-linejoin="round"/>`
      + `<g clip-path="url(#${id})"><g transform="scale(${tier ? .88 : .93})"><path d="${frame}" fill="${field}"${tier ? ` stroke="${INK}" stroke-width="3.5"` : ''} stroke-linejoin="round"/><g clip-path="url(#${id})">`
      + (field2 && !pure ? `<path d="M60 -60V60H-60Z" fill="${field2}"/>` : `<path d="M60 -30V60H-60Q30 40 60 -30Z" fill="${mix(field, INK, .25)}" opacity=".55"/>`)
      + (tier ? `<path d="${RAYS}" fill="#fff" opacity=".16"/>` : `<path d="M-60 -60H20Q-30 -40 -60 20Z" fill="#fff" opacity=".22"/>`)
      + `</g></g></g><g transform="translate(0 ${big ? -8 : 0}) scale(${scale})">${drawShapes(shapes, palette(field), 5)}</g>`;
    if (seal) out += `<g transform="translate(0 47)"><circle r="18" fill="${seal.color}" stroke="${INK}" stroke-width="4"/><circle r="15.5" fill="none" stroke="#fff" stroke-width="1.6"/><g transform="scale(.4)">${drawShapes(seal.shapes, palette(seal.color), 6)}</g></g>`;
    if (big && pure) out += `<g transform="translate(0 -52)">${drawShapes(DATA.crown, { g: GOLD }, 5)}</g>`;
    const box = size ? ` width="${Math.round(size * W / 112)}" height="${Math.round(size * H / 112)}"` : '';
    const a11y = label ? ` role="img" aria-label="${String(label).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))}"` : ' aria-hidden="true"';
    return `<svg class="emb${big ? ' emb-spec' : ''}" viewBox="${-W / 2} ${top} ${W} ${H}"${box}${a11y}><defs><clipPath id="${id}"><path d="${frame}"/></clipPath></defs>${out}</svg>`;
  }
  const E = DATA.elements, N = DATA.enhancers, A = DATA.abilities, C = DATA.classes;
  const subKey = (cls, sub) => !sub ? null : C[cls].subclasses[sub.element || sub] ? (sub.element || sub) : Object.keys(C[cls].subclasses).find(k => C[cls].subclasses[k].name === (sub.name || sub)) || null;
  const AVEmblems = {
    has: (kind, key) => !!({ element: E, enhancer: N, ability: A, cls: C, stat: DATA.stats }[kind] || {})[key],
    element: (key, size, label) => E[key] ? badge({ frame: DATA.frames.element, field: E[key].color, shapes: E[key].shapes, scale: .94 }, size, label) : '',
    enhancer: (key, size, label) => N[key] ? badge({ frame: DATA.frames.enhancer, field: DATA.enhancerGroups[N[key].group], shapes: N[key].shapes, scale: 1.1 }, size, label) : '',
    /** How your ATK stands against a foe's DEF: key from AVData.ENGAGEMENT.bands (OUTMATCHED … OVERPOWER). */
    engagement: (key, size, label) => DATA.engagement[key] ? badge({ frame: DATA.frames.engagement, field: DATA.engagement[key].color, shapes: DATA.engagement[key].shapes, scale: .95 }, size, label) : '',
    /** A fighter stat: atk, def or spd (the unit's field name). */
    stat: (key, size, label) => DATA.stats[key] ? badge({ frame: DATA.frames.stat, field: DATA.stats[key].color, shapes: DATA.stats[key].shapes, scale: 1.02 }, size, label) : '',
    ability: (key, size, label) => A[key] ? badge({ frame: DATA.frames.ability, field: A[key].color, shapes: A[key].shapes, scale: .9 }, size, label) : '',
    cls: (key, size, label) => C[key] ? badge({ frame: C[key].frame, field: C[key].color, shapes: C[key].shapes, scale: 1.04 }, size, label) : '',
    /** sub: the subclass element, or the subclass name, or { element, name }. */
    subclass(cls, sub, size, label) {
      const key = C[cls] && subKey(cls, sub);
      return key ? badge({ frame: C[cls].frame, field: C[cls].color, shapes: C[cls].subclasses[key].shapes, tier: 1, scale: .9 }, size, label) : AVEmblems.cls(cls, size, label);
    },
    /** ult: the Ultimate element that names the speciality. A pure path (same element twice) wears the crown. */
    speciality(cls, sub, ult, size, label) {
      const key = C[cls] && subKey(cls, sub);
      if (!key || !E[ult]) return AVEmblems.subclass(cls, sub, size, label);
      return badge({ frame: C[cls].frame, field: E[key].color, field2: E[ult].color, pure: key === ult, shapes: C[cls].subclasses[key].shapes, tier: 2, seal: E[ult], scale: .8 }, size, label);
    },
    /** The highest emblem a fighter has earned: speciality, else subclass, else class. */
    fighter(c, size, label) {
      if (!c || !C[c.cls]) return '';
      if (c.subclass && c.speciality) return AVEmblems.speciality(c.cls, c.subclass, c.speciality.element, size, label);
      return c.subclass ? AVEmblems.subclass(c.cls, c.subclass, size, label) : AVEmblems.cls(c.cls, size, label);
    },
  };
  /** The emblem for a stat or protection by its short key: atk, def, spd, focus, shield, barrier, parry, block,
   *  a move slot (basic, special, ultimate, enhancer), summon, title or arm.
   *  Empty for any other key, so callers can fall back to an emoji. */
  const MARKS = { atk: 'stat', def: 'stat', spd: 'stat', focus: 'ability', shield: 'ability', barrier: 'ability', parry: 'ability', block: 'ability',
    basic: 'ability', special: 'ability', ultimate: 'ability', enhancer: 'ability', summon: 'ability', title: 'ability', arm: 'ability' };
  AVEmblems.mark = (key, size, label) => MARKS[key] ? AVEmblems[MARKS[key]](key, size, label) : '';
  /** Draw those emblems in short stat text written with emoji (guide pills, perks). HTML in, HTML out.
   *  Only for text about stats: in other text these emoji mean battles, Wind or the Sword element. */
  const STAT_TEXT = { '⚔️': 'atk', '🛡️': 'def', '💨': 'spd', '🌐': 'shield', '💠': 'barrier', '🔄': 'parry', '🧬': 'summon' };
  AVEmblems.marks = html => String(html).replace(/🛡️(?= Block)/g, () => AVEmblems.mark('block')).replace(/⚔️|🛡️|💨|🌐|💠|🔄|🧬/g, m => AVEmblems.mark(STAT_TEXT[m]));
  // The engine writes battle log lines with emoji. swap() draws the matching emblem in their place.
  // Godot: the log's RichTextLabel does the same swap with [img] tags, from this table.
  const LOG_ABILITIES = { '🌀': 'focus', '💢': 'blitz', '⚡': 'resolve', '🧬': 'summon', '🌟': 'ultimate', '🔄': 'parry', '💠': 'barrier', '🌐': 'shield', '🥷': 'sneak', '👹': 'double', '♟️': 'strategy', '🎖️': 'title', '🦾': 'arm', '✴️': 'trait' };
  const LOG_SKIP = ['⚔️'];   // the Sword emoji is also the log's general "battle" mark
  let swaps = null;
  function swapTable() {
    const D = root.AVData, table = {};
    for (const [k, e] of Object.entries(D.ENHANCERS)) table[e.emoji] = () => AVEmblems.enhancer(k);
    for (const [k, e] of Object.entries(D.ELEMENTS)) table[e.emoji] = () => AVEmblems.element(k);
    for (const [emoji, key] of Object.entries(LOG_ABILITIES)) table[emoji] = () => AVEmblems.ability(key);
    for (const b of D.ENGAGEMENT.bands) table[b.emoji] = () => AVEmblems.engagement(b.key);
    for (const emoji of LOG_SKIP) delete table[emoji];
    const keys = Object.keys(table).filter(Boolean).sort((a, b) => b.length - a.length);
    return { table, re: new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') };
  }
  /** Replace the emoji of elements, enhancers and battle abilities in escaped HTML text with their emblems.
   *  `kind` is the log line's class: a Block line's shield is the Block emblem, not Defense Up. */
  AVEmblems.swap = (html, kind) => {
    swaps ||= swapTable();
    // "+🗡️12" and "-🛡️3" are stat changes, not the Attack Up / Defense Up enhancers
    return String(html).replace(/([+-])(🗡️|🛡️)/g, (_, sign, m) => sign + AVEmblems.stat(m === '🗡️' ? 'atk' : 'def')).replace(swaps.re, m => (kind === 'block' && m === '🛡️' ? AVEmblems.ability('block') : swaps.table[m]()) || m);
  };
  /** An emblem as an image source, for canvas drawing (the battle arena's name plates). kind: 'engagement', 'element', … */
  AVEmblems.url = (kind, key, size = 64) => { const svg = AVEmblems[kind](key, size); return svg ? 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) : ''; };
  root.AVEmblems = AVEmblems;
  if (typeof module !== 'undefined' && module.exports) module.exports = AVEmblems;
})(typeof window !== 'undefined' ? window : globalThis);
