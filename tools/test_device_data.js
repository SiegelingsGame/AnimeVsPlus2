#!/usr/bin/env node
// Settings → Clear data (js/device_data.js): every `animevs…` key goes, other sites' keys on the same origin stay,
// a key that can't be removed is reported, and the account scope is not there yet.
//   node tools/test_device_data.js
const assert = require('node:assert/strict');
const DD = require('../js/device_data.js');

function fakeStore(init, { stuck = [] } = {}) {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)), removeItem: k => { if (stuck.includes(k)) throw new Error('quota'); m.delete(k); }, _m: m,
  };
}
const GAME = ['animevs_adventure_save_v1', 'animevs_adventure_defaults_v1', 'animevs_profile_v1', 'animevs_audio_v1', 'animevs_boombox_v1',
  'animevs_abyss_run_v1', 'animevs_abyss_meta_v1', 'animevs_abyss_run_v1:acct%3A42', 'animevs_abyss_meta_v1:acct%3A42', 'animevsInstallGuideDismissed.v1'];
const OTHER = { 'siegelings_tcg_deck': 'x', 'pf.filter': 'all', 'someone_elses_game': '1' };

(async () => {
  const store = fakeStore({ ...Object.fromEntries(GAME.map(k => [k, '{}'])), ...OTHER });
  assert.deepEqual(DD.keys(store).sort(), [...GAME].sort(), 'finds every game key, account slots included');
  const r = await DD.reset('device', store);
  assert.deepEqual(r.removed.sort(), [...GAME].sort());
  assert.deepEqual(r.failed, []);
  assert.deepEqual(DD.keys(store), [], 'nothing of the game is left');
  assert.deepEqual(Object.fromEntries(store._m), OTHER, 'other keys on the origin are untouched');

  const stuck = fakeStore({ animevs_profile_v1: '{}', animevs_audio_v1: '{}' }, { stuck: ['animevs_audio_v1'] });
  const s = DD.clearDevice(stuck);
  assert.deepEqual(s.removed, ['animevs_profile_v1']); assert.deepEqual(s.failed, ['animevs_audio_v1'], 'a key that stays is reported');

  assert.equal(DD.scopes.account, null, 'no account reset yet');
  await assert.rejects(() => DD.reset('account', store), /No account reset yet/);

  // every key the game writes must start with the prefix, or Clear data would miss it
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '..', 'js');
  const keys = new Set();
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(/(?:const|var|let)\s+([A-Z_]*KEY)\s*=\s*'([^']+)'/g)) if (new RegExp(`Storage\\.\\w+\\(\\s*${m[1]}\\b`).test(src)) keys.add(m[2]);
    for (const m of src.matchAll(/=>\s*'([^']+)'\s*\+\s*slot\(/g)) keys.add(m[1]);
    assert.ok(!/sessionStorage|indexedDB|caches\.open|serviceWorker\.register|document\.cookie/.test(src) || f === 'device_data.js', `${f} stores data somewhere Clear data does not reach`);
  }
  assert.ok(keys.size >= 8, `found the storage keys (${[...keys]})`);
  for (const k of keys) assert.ok(k.startsWith(DD.PREFIX), `${k} would survive Clear data`);
  console.log(`Device data reset passed (${keys.size} storage keys, all prefixed "${DD.PREFIX}").`);
})().catch(e => { console.error(e); process.exit(1); });
