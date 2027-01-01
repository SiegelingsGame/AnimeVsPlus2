#!/usr/bin/env node
/* The gate for the original-IP redesign (plan: docs/ORIGINAL_WORLDS.md, numbers: docs/ORIGINAL_IP_AUDIT.md).
 *   node tools/test_original_ip.js            the parts that are already ours must hold no borrowed name; the rest is counted
 *   STRICT=1 node tools/test_original_ip.js   fails while anything borrowed is left anywhere. Required before the redesign ships.
 * What "borrowed" means, and the everyday words it leaves alone, is tools/audit_borrowed.js.
 * Owner's rule kept here: the words "quirk" and "pro hero" never appear in game text. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const A = require('./audit_borrowed.js'), ROOT = A.ROOT, STRICT = !!process.env.STRICT && process.env.STRICT !== '0';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), failures = [], left = [];
const fail = (what, found) => failures.push(`${what}: ${found.slice(0, 8).join(', ')}${found.length > 8 ? ` … (${found.length})` : ''}`);

const R = A.audit(), T = R.terms, names = text => A.find(text, T).map(h => `${h.term} (${h.kind})`);

// ---- 1. the parts that are already ours: whole files
for (const f of A.ORIGINAL.filter(f => f !== 'js/bastion.js')) { const found = names(read(f)); if (found.length) fail(f, found); }

// ---- 2. the Bastion's people, places and lines, and the recruits: the data the game shows, loaded as the game loads it
globalThis.window = globalThis; globalThis.AVCustom = globalThis.AVCustom || { registerSpecies() {} };
// every rules and data script of the page, in its order (as tools/test_bastion.js does); the ones that draw are not needed
for (const [, f] of read('index.html').matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const B = globalThis.AVBastion, D = globalThis.AVData;
if (!B) failures.push('AVBastion did not load in Node: update this test');
else {
  const data = Object.fromEntries(Object.entries(B).filter(([, v]) => typeof v !== 'function'));
  for (const part of ['people', 'worlds', 'greeting', 'rescue', 'goods', 'examines']) if (!(part in data)) failures.push(`AVBastion.${part} is gone: update this test`);
  const found = names(JSON.stringify(data)); if (found.length) fail('AVBastion (people, places and lines)', found);
}
let recruitLinks = [];
if (D && D.RECRUITS) {
  // A recruit's `universe` picks its trait and is not shown as text. Eight early recruits still point at an old universe:
  // that is counted, and fails in STRICT, but their names, blurbs and lines must already be clean.
  const shown = JSON.stringify(D.RECRUITS, (k, v) => k === 'universe' ? undefined : v), found = names(shown);
  if (found.length) fail('AVData.RECRUITS (names and text)', found);
  recruitLinks = Object.entries(D.RECRUITS).filter(([, r]) => r.universe && A.find(r.universe, T).length).map(([id, r]) => `${id} → ${r.universe}`);
  if (Object.keys(D.RECRUITS).length < 60) failures.push('AVData.RECRUITS lost entries: update this test');
} else failures.push('AVData.RECRUITS is gone: update this test');

// ---- 3. the owner's words rule. Game text is every script, page and data file a player's screen is built from.
const BANNED = /\bquirks?\b|\bpro[\s-]+hero(es)?\b/gi;
// These hold the borrowed hero-school universe today and go when it does. Nothing else may use the words.
const STILL_BORROWED = new Set(['js/vs_data.js', 'js/scenario_data.js', 'js/traits.js', 'data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json']);
const walk = (dir, out = []) => { if (!fs.existsSync(path.join(ROOT, dir))) return out; for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { if (e.name === 'vendor') continue; const p = dir + '/' + e.name; e.isDirectory() ? walk(p, out) : /\.(js|css|html|json)$/.test(e.name) && out.push(p); } return out; };
const comments = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
let bannedLeft = 0;
for (const f of [...walk('js'), ...walk('css'), ...walk('data'), ...fs.readdirSync(ROOT).filter(f => /\.(html|webmanifest)$/.test(f))]) {
  const src = read(f), found = (/\.js$/.test(f) ? comments(src) : src).match(BANNED) || [];
  if (!found.length) continue;
  if (STILL_BORROWED.has(f)) { bannedLeft += found.length; left.push(`"quirk" / "pro hero" in ${f}: ${found.length}`); } else fail(`"quirk" or "pro hero" in game text, ${f}`, found);
}
for (const f of STILL_BORROWED) if (!fs.existsSync(path.join(ROOT, f))) left.push(`${f} is gone: take it out of STILL_BORROWED`);

// ---- 4. everything else: counted, and only a failure in STRICT
const pad = (s, n) => String(s).padEnd(n), num = n => String(n).padStart(8);
console.log(pad('Borrowed names left', 34) + num('matches') + num('files'));
for (const c of A.CATEGORIES) console.log(pad('  ' + c, 34) + num(R.perCategory[c].matches) + num(R.perCategory[c].files));
console.log(pad('  total', 34) + num(R.total) + num(R.files));
if (recruitLinks.length) console.log(`  recruits still linked to an old universe: ${recruitLinks.join(', ')}`);
for (const l of left) console.log('  ' + l);
if (T.owned.length) console.log(`  the owner's names that an old card or move also uses (allowed, listed in the audit): ${T.owned.join('; ')}`);

if (STRICT) {
  if (R.total) failures.push(`${R.total} borrowed names are left in ${R.files} files (node tools/audit_borrowed.js --list)`);
  if (recruitLinks.length) failures.push(`${recruitLinks.length} recruits still belong to an old universe`);
  if (bannedLeft) failures.push(`"quirk" / "pro hero" appear ${bannedLeft} times in game text`);
}
if (failures.length) { console.error('\nFAIL  original IP' + (STRICT ? ' (STRICT)' : '')); for (const f of failures) console.error('  - ' + f); process.exit(1); }
console.log(`\nok    original IP: the five worlds, their scenes, the ending, the Bastion and the recruits' text hold no borrowed name; ${R.total} left elsewhere${STRICT ? '' : ' (STRICT=1 fails on them)'}`);
