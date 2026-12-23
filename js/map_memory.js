/* ANIME VS+ Adventure — which parts of each map the player has seen.
 * Pure: plain save data in, plain save data out. A map is split into square cells (AVData.MAP_MEMORY.cell tiles wide), one bit
 * each, kept as text in `ws.mapSeen[map id] = { w, h, c, bits }`. js/explore.js only asks `reader` what to draw.
 * Godot: an autoload with the same Dictionary; the bits are hexadecimal, lowest bit first in each digit. */
(function (root) {
  'use strict';
  const D = root.AVData;
  const tuning = m => { const T = D.MAP_MEMORY; return m && T.kinds[m.kind] && T[T.kinds[m.kind]] || null; };
  /** Does this map start out blank? Towns, houses and small cellars are always drawn whole. */
  const covers = m => !!tuning(m);
  const HEX = '0123456789abcdef', size = r => Math.ceil(r.w / r.c) * Math.ceil(r.h / r.c);
  const bit = (r, i) => HEX.indexOf(r.bits[i >> 2]) >> (i & 3) & 1;
  /** The record of a map, or null when there is none that fits it (a map that was rebuilt in another size starts blank). */
  function record(S, m) {
    const T = tuning(m), r = T && S.ws.mapSeen?.[m.id];
    return r && r.w === m.w && r.h === m.h && r.c === T.cell && typeof r.bits === 'string' && r.bits.length === Math.ceil(size(r) / 4) ? r : null;
  }
  /** Mark everything within `sight` tiles of (x, y) as seen. True if any of it was new. */
  function see(S, m, x, y, sight) {
    const T = tuning(m); if (!T || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    let r = record(S, m); if (!r) { r = { w: m.w, h: m.h, c: T.cell, bits: '' }; r.bits = '0'.repeat(Math.ceil(size(r) / 4)); (S.ws.mapSeen ??= {})[m.id] = r; }
    const far = sight ?? T.sight, c = r.c, wide = Math.ceil(r.w / c), high = Math.ceil(r.h / c); let digits = null;
    for (let Y = Math.max(0, Math.floor((y - far) / c)); Y <= Math.min(high - 1, Math.floor((y + far) / c)); Y++) for (let X = Math.max(0, Math.floor((x - far) / c)); X <= Math.min(wide - 1, Math.floor((x + far) / c)); X++) {
      if (Math.hypot((X + 0.5) * c - 0.5 - x, (Y + 0.5) * c - 0.5 - y) > far) continue;
      const i = Y * wide + X; if (bit(r, i)) continue;
      digits ??= [...r.bits]; digits[i >> 2] = HEX[HEX.indexOf(digits[i >> 2]) | 1 << (i & 3)]; r.bits = digits.join('');
    }
    return !!digits;
  }
  /** First visit to a map: older saves have been to places before anyone kept track, so what they left behind counts as seen.
   *  spots: [x, y] of towns visited and fights won. */
  function open(S, m, spots = []) {
    if (!covers(m) || record(S, m)) return;
    const T = tuning(m), gone = S.ws.gone || {};
    for (const o of [...m.objs, ...m.npcs]) if (o.uid && gone[o.uid]) see(S, m, o.x, o.y);
    for (const [x, y] of spots) see(S, m, x, y, T.sight * 1.5);
  }
  const land = new WeakMap();
  /** Cells that hold ground to stand on: what "all of it" means. */
  function ground(m, c) {
    if (land.has(m)) return land.get(m);
    const wide = Math.ceil(m.w / c), cells = new Uint8Array(wide * Math.ceil(m.h / c)); for (let i = 0; i < m.tiles.length; i++) if (!root.AVWorld.BLOCKING.has(m.tiles[i])) cells[Math.floor(Math.floor(i / m.w) / c) * wide + Math.floor(i % m.w / c)] = 1;
    land.set(m, cells); return cells;
  }
  let kept = null;   // the last few readers, by the text they were made from
  /** What to draw: { cell, wide, high, seen, share, has(x, y), near(x, y, tiles) }, or null for a map that is drawn whole. The same object until more is seen. */
  function reader(S, m) {
    if (!covers(m)) return null; const r = record(S, m), text = r?.bits || '', c = tuning(m).cell;
    kept ??= new Map(); const old = kept.get(m.id); if (old && old.text === text && old.m === m) return old.out;
    const wide = Math.ceil(m.w / c), high = Math.ceil(m.h / c), seen = new Uint8Array(wide * high), cells = ground(m, c); let all = 0, been = 0;
    for (let i = 0; i < seen.length; i++) { seen[i] = r ? bit(r, i) : 0; if (cells[i]) { all++; been += seen[i]; } }
    const has = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !!seen[Math.floor(y / c) * wide + Math.floor(x / c)];
    const near = (x, y, far) => { for (let b = -far; b <= far; b += c) for (let a = -far; a <= far; a += c) if (a * a + b * b <= far * far && has(x + a, y + b)) return true; return has(x, y); };
    const out = { cell: c, wide, high, seen, share: all ? been / all : 1, has, near, veil: tuning(m).veil };
    kept.set(m.id, { text, m, out }); if (kept.size > 4) kept.delete(kept.keys().next().value); return out;
  }
  root.AVMapMemory = { covers, see, open, reader };
})(typeof window !== 'undefined' ? window : globalThis);
