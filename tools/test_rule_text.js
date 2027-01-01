#!/usr/bin/env node
/* Class, universe trait and enhancer descriptions: plain words, one idea per line, no unexplained "AP". */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['data', 'vs_data', 'traits']) require(`../js/${f}.js`);
const D = AVData, lines = text => text.split('\n');
for (const [key, e] of Object.entries(D.ENHANCERS)) {
  assert.ok(e.desc && e.rule, `${key} has a description and a rule`);
  assert.ok(e.rule.includes('{ap}'), `${key} rule shows its number`);
  assert.doesNotMatch(e.desc + e.rule, /\bAP\b|flat/, `${key} avoids jargon`);
  assert.doesNotMatch(D.enhancerWords(key, 1234.4), /\{|undefined/); assert.match(D.enhancerWords(key, 1234.4), /1,234/);
}
for (const [key, e] of Object.entries(D.ELEMENTS)) {
  assert.ok(e.short && e.short.length <= 60 && !/\d/.test(e.short.replace(/2nd|3rd/g, '')), `${key} has a short line with no numbers`);
  assert.doesNotMatch(e.desc, /\bAP\b|undefined|&/, `${key} details avoid jargon`);
}
const texts = [...Object.entries(D.CLASSES).map(([k, c]) => [k, c.desc]), ...Object.entries(AVTraits.TRAITS).map(([k, t]) => [k, t.desc])];
for (const [key, text] of texts) {
  assert.doesNotMatch(text, /\bAP\b|undefined|;/, `${key} avoids jargon and run-on lists`);
  for (const line of lines(text)) assert.ok(line.length <= 220 && /[.!]$/.test(line), `${key}: "${line}" is one short sentence group`);
}
assert.equal(lines(D.CLASSES.TACTICIAN.desc).filter(l => /^Point \d:/.test(l)).length, D.TACTICIAN_STRATEGY.max, 'one line per Strategy Point');
console.log(`rule text ok: ${Object.keys(D.ENHANCERS).length} enhancers, ${texts.length} class and trait descriptions`);
