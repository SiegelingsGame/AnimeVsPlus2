/**
 * Everything the game keeps on this device, and the reset behind Settings → Clear data.
 * Presentation only (it touches localStorage), loaded before the game so Settings can always reach it.
 *
 * Every key the game writes starts with `animevs` (the adventure save, defaults, profile, audio, boombox decks,
 * Abyss runs and gem wallets for every account slot, the install-guide note). Only those keys are removed: GitHub
 * Pages serves other games from the same origin, so `localStorage.clear()` would wipe their saves too.
 * The game uses no sessionStorage, IndexedDB, Cache Storage, service worker or cookies; `extra` lists any that a
 * future change adds, so the reset stays complete.
 *
 * `scopes` is where a later account reset plugs in: `account` will clear the player's online save as well,
 * then run the device reset. Until then it is null and Settings only offers the device reset.
 * Godot: deleting the files under user:// (save.json, profile.json, settings.cfg …) with DirAccess.remove_absolute.
 */
(function (root) {
  'use strict';
  const PREFIX = 'animevs';

  /** The game's keys in `store` (any Storage-like object: getItem / removeItem / key / length). */
  function keys(store = root.localStorage) {
    const out = [];
    try { for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(PREFIX)) out.push(k); } } catch (e) { /* storage unavailable */ }
    return out;
  }

  /** Remove every game key from `store`. Returns the keys removed; a key that could not be removed stays in `failed`. */
  function clearDevice(store = root.localStorage) {
    const removed = [], failed = [];
    for (const k of keys(store)) { try { store.removeItem(k); removed.push(k); } catch (e) { failed.push(k); } }
    for (const k of keys(store)) if (!failed.includes(k)) failed.push(k); // anything written back while clearing
    return { removed, failed };
  }

  const scopes = {
    device: { run: store => clearDevice(store) },
    account: null, // later: clear the online save, then run `device`
  };

  /** Reset one scope ('device' for now). Resolves to the device result so the caller can report what went. */
  async function reset(scope = 'device', store) {
    const s = scopes[scope];
    if (!s) throw new Error(`No ${scope} reset yet`);
    return s.run(store);
  }

  const api = { PREFIX, keys, clearDevice, reset, scopes, has: () => keys().length > 0 };
  root.AVDeviceData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
