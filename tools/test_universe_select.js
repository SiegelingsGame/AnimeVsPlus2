#!/usr/bin/env node
/** Every world on Select A Universe has a face, a readable name and colours, and no two share a face. Runs in Node. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'lpc_data', 'lpc_cast_data', 'lpc_universe_data', 'lpc_sprites']) require(`../js/${f}.js`);
const D = global.AVData, VS = global.AVVS, LPC = global.AVLpc;
const KIT_SETS = require('./lpc_kit.js').sets;

const wall = D.UNIVERSE_SELECT;
const inPlay = [...new Set(VS.cards.filter(c => D.cardAvailable(c, new Set()) && c.d !== 'BOSS' && c.d !== 'SKIN' && !D.HIDDEN_UNIVERSES.includes(c.u)).map(c => c.u))];
assert.ok(inPlay.length >= 30, `only ${inPlay.length} worlds in play`);
for (const u of inPlay) assert.ok(wall[u], `${u} has no row in UNIVERSE_SELECT`);

const sheet = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/sprites.json'), 'utf8')).frames));
const drawn = global.AVSiegelingData.sprites;
const kitUnis = new Set(KIT_SETS.map(s => s.universe));
const hasCustomCardSprite = u => u === 'Siegelings' || VS.cards.some(c => c.u === u && (sheet.has('cd_' + c.n) || (u === 'Pokemon' && sheet.has('pk_' + c.n))));
const faces = new Set(), names = new Set();
for (const [u, row] of Object.entries(wall)) {
  assert.ok(!faces.has(row.sprite), `${u} shares the face ${row.sprite}`); faces.add(row.sprite);
  const lpcId = LPC.resolve(row.sprite);
  if (lpcId) {
    const rec = LPC.sheet(lpcId);
    assert.ok(rec && fs.existsSync(path.join(__dirname, '..', rec.img)), `${u}: missing LPC sheet ${rec?.img}`);
    assert.ok(rec.clips?.idle?.right && rec.clips?.idle?.left, `${u}: LPC sheet ${lpcId} missing idle clips`);
  }
  assert.ok(sheet.has(row.sprite) || lpcId || drawn[row.sprite.replace('sg_', '')] || row.sprite.startsWith('mon_') /* drawn as the game runs: test_menu_navigation checks it */, `${u}: no sprite ${row.sprite}`);
  if (hasCustomCardSprite(u)) {
    assert.ok(!row.sprite.startsWith('uni_'), `${u} has custom sprites and should keep them instead of ${row.sprite}`);
  } else if (kitUnis.has(u)) {
    assert.ok(row.sprite.startsWith('uni_') && lpcId && lpcId.startsWith('UNI_'), `${u} has no custom sprites and should use its main-character costume (got ${row.sprite})`);
    assert.ok(!row.stand, `${u} uses its main-character costume and should not be marked stand`);
  }
  const name = D.universeName(u);
  assert.ok(name.length <= 24, `${name} is too long for a tile`);
  assert.ok(!names.has(name), `${name} twice`); names.add(name);
  const colors = row.colors || D.MISSIONS.themes[u]?.colors;
  assert.ok(colors?.length === 3 && colors.every(c => /^#[0-9a-f]{6}$/i.test(c)), `${u} has no colours`);
  // white words on the dark strip (WCAG 4.5:1)
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(colors[0].slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  assert.ok(1.05 / (.2126 * r + .7152 * g + .0722 * b + .05) >= 4.5, `${u}: white is hard to read on ${colors[0]}`);
}
// Universe faces stay out of the sprite builder's class picker.
assert.deepEqual(LPC.allKeys().filter(k => k.includes('UNI_')), [], 'universe faces must not appear in AVLpc.allKeys()');
assert.equal(D.universeName('Pokemon'), 'Pokémon');
assert.equal(D.universeName('Not A World'), 'Not A World');

// The settings board: saved values are the ones the save file has always held.
const board = Object.fromEntries(D.SETTINGS_BOARD.tiles.map(t => [t.key, t.options.map(o => o[0])]));
assert.deepEqual(board, { auto: [false, true], showFoeCards: [true, false], speed: [1, 2, 4], sound: ['all', 'sfx', 'off'], dialogueBeeps: [true, false], dialogueCamera: [true, false], effects: ['full', 'reduced'], cutscenes: ['all', 'first', 'off'], graphics: D.GRAPHICS.order });
for (const t of D.SETTINGS_BOARD.tiles) for (const o of t.options) assert.ok(o[1] && o[2], `${t.key} ${o[0]} has no words`);
console.log(`Universe wall: ${inPlay.length} worlds in play, ${Object.keys(wall).length} rows, every face, name and colour in place. Settings values unchanged.`);
