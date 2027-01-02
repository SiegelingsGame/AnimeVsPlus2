#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The original roster in the live game (docs/ORIGINAL_ROSTER_SWITCH.md): the premade picker, a new premade hero, the party
// menu and a battle unit show the original fighter and move names; a v25 save with the old names is moved across on Continue.
// Set SHOTS to a folder to keep screenshots.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(30000); page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { if (window.AVData) AVData.PREMADES.source = 'cards'; }); }); // this test is about the old cast's picker: AVData.PREMADES.source 'cards'
    const shot = async n => { if (process.env.SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); } };
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
    const open = async () => { await page.goto(URL, { waitUntil: 'load' }); await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); };

    await open();
    const roster = await page.evaluate(() => ({ v: AVVS.originalRoster, n: Object.keys(AVOriginalRoster.cards).length, renamed: AVVS.cards.filter(c => c.dn).length }));
    assert.equal(roster.v, 1); assert.equal(roster.renamed, roster.n); assert.equal(roster.n, 1655);
    console.log('ok    the page loads the roster and applies it to every borrowed card');

    await page.locator('[data-m="new"]').click(); await page.locator('#premade-path').click();
    await page.waitForSelector('[data-preset-uni]');
    const tiles = await page.evaluate(() => [...document.querySelectorAll('[data-preset-uni]')].map(b => ({ key: b.dataset.presetUni, text: b.innerText })));
    const chapters = await page.evaluate(() => AVOriginalRoster.worlds);
    for (const t of tiles) if (chapters[t.key] && t.key !== 'Unbound') { assert.ok(t.text.includes(chapters[t.key][1]), `${t.key} reads as ${chapters[t.key][1]}`); assert.ok(!t.text.includes(t.key), `the world list does not say ${t.key}`); }
    await shot('roster-worlds');
    await page.locator('[data-preset-uni="Naruto"]').click(); await page.waitForSelector('.premade-studio');
    const studio = await page.evaluate(() => {
      const text = document.querySelector('.premade-studio').innerText, cards = AVVS.cards.filter(c => c.u === 'Naruto' && c.dn);
      const shown = cards.find(c => document.querySelector('.premade-detail h2').textContent === c.dn);
      return { text, shown: shown && { n: shown.n, dn: shown.dn, m: shown.m.map(m => m[0]), e: shown.e[0], om: shown.om }, oldNames: cards.map(c => c.n).filter(n => n.length > 5 && text.includes(n)) };
    });
    assert.ok(studio.shown, 'the heading is a fighter\'s original name');
    for (const m of [...studio.shown.m, studio.shown.e]) assert.ok(studio.text.includes(m), `the picker shows ${m}`);
    for (const m of studio.shown.om) assert.ok(!studio.text.includes(m), `the picker no longer shows ${m}`);
    assert.deepEqual(studio.oldNames, [], 'no borrowed fighter name in the picker');
    assert.ok(studio.text.includes('Gloamwood') && !studio.text.includes('Naruto'), 'the picker names the chapter');
    await shot('roster-picker');
    console.log(`ok    the premade picker shows ${studio.shown.dn} with ${studio.shown.m.join(', ')}`);

    await page.waitForFunction(() => AVWorld.ready(), null, { timeout: 60000 });
    await page.locator('#go').click(); await page.waitForSelector('#world-host');
    let s = await saved(); const hero = s.roster[0];
    assert.equal(s.v, 27); /* was 26: v27 (2027-01-02) made the five worlds the main story */ assert.equal(hero.name, studio.shown.dn); assert.equal(hero.card, studio.shown.n); assert.equal(hero.universe, 'Naruto');
    const sig = hero.moves.filter(m => m.signature).map(m => m.name);
    assert.ok(sig.length >= 3 && sig.every(n => [...studio.shown.m, studio.shown.e].includes(n)), 'the hero\'s signature moves are the original ones');
    const unit = await page.evaluate(h => { const u = AVEngine.makeUnit(h, 'party'); return { name: u.name, moves: Object.values(u.moves).filter(Boolean).map(m => m.name) }; }, hero);
    assert.equal(unit.name, studio.shown.dn);
    console.log('ok    a new premade hero is saved at v27 under the original name and moves, with its card id unchanged');

    // An old save: the same hero as v25 wrote it, with the borrowed names.
    await page.evaluate(({ shown }) => {
      const st = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')), h = st.roster[0], slots = ['basic', 'special', 'ultimate', 'enhancer'];
      st.v = 25; h.name = shown.n;
      slots.forEach((slot, i) => { if (h.cardMoves[slot]) h.cardMoves[slot][0] = shown.om[i]; });
      for (const m of h.moves) if (m.signature) m.name = shown.om[slots.indexOf(m.slot)];
      localStorage.setItem('animevs_adventure_save_v1', JSON.stringify(st));
    }, studio);
    assert.equal((await saved()).roster[0].name, studio.shown.n);
    await page.reload({ waitUntil: 'load' }); await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; });
    await page.locator('[data-m="cont"]').click();
    await page.locator('#create-path').click(); // the Continue card
    await page.waitForSelector('#world-host');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).v === 27); // the newest version; the v26 step still does the renaming
    s = await saved();
    assert.equal(s.roster[0].name, studio.shown.dn, 'the old save\'s hero has the original name');
    assert.equal(s.roster[0].card, studio.shown.n); assert.equal(s.roster[0].id, hero.id);
    assert.deepEqual(s.roster[0].moves.filter(m => m.signature).map(m => m.name), sig, 'and the original move names');
    assert.equal(s.roster[0].level, hero.level);
    const body = await page.evaluate(() => document.body.innerText);
    assert.ok(!body.includes(studio.shown.n), 'the old name is not on screen after Continue');
    await shot('roster-continue');
    await page.locator('.xmenu').click(); await page.waitForTimeout(900);
    const menu = await page.evaluate(() => document.body.innerText);
    await shot('roster-party');
    assert.ok(menu.includes(studio.shown.dn) && !menu.includes(studio.shown.n), 'the party menu shows the original name');
    console.log('ok    a v25 save with borrowed names is moved through v26 to v27 on Continue, and the party menu shows the new name');
    assert.deepEqual(errors, []); console.log('Original roster browser check passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
