#!/usr/bin/env node
// Emblems: every element, enhancer, class, subclass and speciality in js/data.js has an emblem,
// the generated table is up to date with its source, and the renderer draws each one.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
global.window = global;
require('../js/data.js');
const file = path.join(__dirname, '../js/emblem_data.js'), before = fs.readFileSync(file, 'utf8');
execFileSync('node', [path.join(__dirname, 'build_emblems.js')]);
assert.equal(fs.readFileSync(file, 'utf8'), before, 'js/emblem_data.js is stale: run node tools/build_emblems.js');
const DATA = require('../js/emblem_data.js'), EM = require('../js/emblems.js'), D = global.AVData;

assert.equal(JSON.stringify(JSON.parse(JSON.stringify(DATA))), JSON.stringify(DATA), 'emblem data is plain JSON');
const svg = (html, what) => { assert.match(html, /^<svg class="emb[^>]*viewBox=.*<\/svg>$/, what); assert.doesNotMatch(html, /undefined|NaN/, what); return html; };
const seen = new Map(), unique = (html, what) => { const art = svg(html, what).replace(/emb\d+/g, ''); assert.ok(!seen.has(art), `${what} looks the same as ${seen.get(art)}`); seen.set(art, what); };

for (const k of Object.keys(D.ELEMENTS)) { unique(EM.element(k, 40), `element ${k}`); assert.equal(DATA.elements[k].color, D.ELEMENTS[k].color); }
for (const k of Object.keys(D.ENHANCERS)) unique(EM.enhancer(k, 40), `enhancer ${k}`);
for (const k of ['resolve', 'focus', 'block', 'blitz', 'shield', 'barrier', 'parry', 'critical', 'sneak', 'double', 'summon', 'strategy', 'title', 'talisman', 'arm', 'trait']) unique(EM.ability(k, 40), `ability ${k}`);
let specs = 0;
for (const [cls, tree] of Object.entries(D.MOVE_TREES)) {
  unique(EM.cls(cls, 40), `class ${cls}`);
  for (const [element, [name, paths]] of Object.entries(tree)) {
    unique(EM.subclass(cls, element, 40), `subclass ${name}`);
    assert.equal(EM.subclass(cls, name, 40).replace(/emb\d+/g, ''), EM.subclass(cls, { element, name }, 40).replace(/emb\d+/g, ''), 'a subclass is found by name or element');
    for (const [ult, speciality] of paths) { unique(EM.speciality(cls, element, ult, 40), `speciality ${speciality}`); specs++; }
  }
}
assert.equal(specs, 90);
// A fighter wears the highest emblem earned.
const base = { cls: 'MAGE' }, sub = { ...base, subclass: { element: 'WATER', name: 'Tidecaller' } }, spec = { ...sub, speciality: { element: 'ICE', name: 'Frostweaver' } };
assert.match(EM.fighter(spec), /emb-spec/); assert.doesNotMatch(EM.fighter(sub), /emb-spec/); assert.notEqual(EM.fighter(sub).length, EM.fighter(base).length);
assert.equal(EM.element('NOPE'), ''); assert.equal(EM.fighter({ cls: 'NOPE' }), '');
assert.match(EM.element('FIRE', 20, 'Fire & "heat"'), /role="img" aria-label="Fire &amp; &quot;heat&quot;"/);
assert.match(EM.element('FIRE'), /aria-hidden="true"/); assert.doesNotMatch(EM.element('FIRE'), / width=/);
// swap(): battle log emoji become emblems; a Block line's shield is the Block emblem; the general battle mark stays.
{
  const count = html => (html.match(/<svg/g) || []).length;
  assert.equal(count(EM.swap('🌀 A focuses [+❤️12 | +🗡️3 | +🛡️4] 🩸 ♻️ 🌪️')), 7);
  assert.equal(EM.swap('⚔️ A gains 3 Critical Strikes.'), '⚔️ A gains 3 Critical Strikes.');
  assert.notEqual(EM.swap('🛡️ A blocks', 'block'), EM.swap('🛡️ A blocks'));
  assert.equal(EM.swap('plain &amp; text'), 'plain &amp; text');
  // "+🗡️3" is a stat change, so it wears the ATK stat, not the Attack Up enhancer
  const color = k => global.AVEmblemData.stats[k].color;
  assert.ok(EM.swap('[+🗡️3 | -🛡️4]').includes(color('atk')) && EM.swap('[+🗡️3 | -🛡️4]').includes(color('def')));
  assert.ok(!EM.swap('🗡️ Feint!').includes(color('atk')));
}
// The battle marks: stats, protections, move slots, Summon, Title and Arm: all there, all different art.
{
  const keys = ['atk', 'def', 'spd', 'parry', 'shield', 'barrier', 'block', 'focus', 'basic', 'special', 'ultimate', 'enhancer', 'summon', 'title', 'arm'], art = k => EM.mark(k).replace(/emb\d+/g, '');
  assert.equal(new Set(keys.map(art)).size, keys.length);
  for (const k of keys) assert.ok(EM.mark(k, 20).includes('width="20"'));
  assert.equal(EM.mark('tech'), ''); assert.equal(EM.mark(undefined), ''); assert.equal(EM.stat('NOPE'), '');
  const n = EM.marks('⚔️ 🛡️ 💨 🔄 🌐 💠 🧬').match(/<svg/g).length;
  assert.equal(n, 7);
  assert.notEqual(EM.marks('🛡️ Block').replace(/emb\d+/g, ''), EM.marks('🛡️ DEF').replace('DEF', 'Block').replace(/emb\d+/g, ''));
}
// Engagement: one emblem per band in the data, all different, and the engine says which one a foe gets.
{
  for (const f of ['vs_data.js', 'traits.js', 'engine.js']) require('../js/' + f);
  const E = global.AVEngine;
  const keys = D.ENGAGEMENT.bands.map(b => b.key);
  assert.equal(new Set(keys.map(k => EM.engagement(k))).size, keys.length);
  for (const k of keys) assert.ok(EM.engagement(k).includes('<svg') && EM.url('engagement', k).startsWith('data:image/svg+xml,'));
  assert.equal(EM.engagement('NOPE'), '');
  const unit = (uid, side, atk, def, dead) => ({ uid, side, atk, def, dead });
  const B = { current: 'b', units: [unit('a', 'party', 100, 100), unit('b', 'party', 400, 100), unit('x', 'enemy', 100, 100)] };
  assert.deepEqual([E.engagementAgainst(B, B.units[2]).key, E.engagementAgainst(B, B.units[2]).by], ['OVERPOWER', 'b']);   // the fighter whose turn it is
  B.current = 'x';
  assert.deepEqual([E.engagementAgainst(B, B.units[2]).key, E.engagementAgainst(B, B.units[2]).by], ['EVEN', 'a']);        // else the first one standing
  B.units[0].dead = B.units[1].dead = true;
  assert.equal(E.engagementAgainst(B, B.units[2]), null);
}
console.log(`emblems ok: ${seen.size} distinct emblems`);
