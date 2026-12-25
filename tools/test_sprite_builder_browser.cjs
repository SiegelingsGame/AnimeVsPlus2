#!/usr/bin/env node
/**
 * The sprite builder on a phone: quick looks, the new headwear, hair, robes and two-weapon sets can be picked and drawn,
 * a hat trims the hair above it, and a two-weapon fighter strikes once more than the same fighter with one.
 *
 *   python3 -m http.server 8765 &   node tools/test_sprite_builder_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const problems = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', e => problems.push('page error: ' + e.message));
    page.on('response', r => { if (r.status() >= 400 && /lpc/.test(r.url())) problems.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; });
    await page.locator('[data-m="new"]').click();
    await page.locator('#create-path').click();
    await page.locator('#look-custom').click();
    await page.waitForSelector('.sprite-builder');
    const out = path.join(__dirname, '..', 'output'); fs.mkdirSync(out, { recursive: true });
    const drawn = async label => {
      await page.waitForTimeout(120);
      await page.waitForFunction(() => document.getElementById('sb-busy').hidden, null, { timeout: 8000 }).catch(() => problems.push(`${label}: never finished building`));
      await page.waitForTimeout(120);
      if (!await page.evaluate(() => { const c = document.getElementById('sb-canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); })) problems.push(`${label}: nothing drawn`);
      await page.screenshot({ path: path.join(out, `sprite-builder-${label}.png`) });
    };
    const selected = sel => page.locator(sel).evaluate(b => b.classList.contains('sel')).catch(() => false);

    // every quick look and universe hero draws; coming from the skull-headed hero, the next one is human again
    for (const id of await page.evaluate(() => AVLpcKit.presets.map(p => p.id))) { await page.locator(`[data-preset="${id}"]`).click(); await drawn(id); }
    const clean = await page.evaluate(() => { const L = AVLpcCustom.withPreset(AVLpcCustom.withPreset({ ...AVLpcKit.defaults, body: 'female' }, 'hero_overlord'), 'hero_bleach'); return [L.body, L.head, L.cape, L.hands, L.headwear].join(); });
    if (clean !== 'female,human,none,none,none') problems.push(`a second hero costume kept parts of the first: ${clean}`);
    await page.locator('[data-tab="body"]').click();
    await page.screenshot({ path: path.join(out, 'sprite-builder-heroes.png') });
    for (const [tab, part, val, tint] of [['head', 'headwear', 'straw', 'red'], ['head', 'headwear', 'ninjaband', 'navy'], ['hair', 'hair', 'superspikes'], ['outfit', 'torso', 'robe', 'black'], ['outfit', 'cape', 'tattered', 'black'], ['weapon', 'weapon', 'knight', 'blue'], ['weapon', 'weapon', 'dualkatana']]) {
      await page.locator(`[data-tab="${tab}"]`).click();
      await page.locator(`[data-part="${part}"][data-val="${val}"]`).click();
      await drawn(`${part}-${val}`);
      if (!await selected(`[data-part="${part}"][data-val="${val}"]`)) problems.push(`${val} is not marked as picked`);
      if (tint && !await selected(`[data-color="${part}"][data-val="${tint}"]`)) problems.push(`${val} did not start in ${tint}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.push(`${tab}: the page scrolls sideways`);
    }

    const r = await page.evaluate(async () => {
      const CU = AVLpcCustom, D = AVLpcKit.defaults;
      // hair above a straw hat: an afro stands taller than the hat, so the topmost pixel must be the hat's own
      const top = async look => {
        const { canvas, record } = await CU.compose({ ...D, ...look }), c = record.clips.idle.right, d = canvas.getContext('2d').getImageData(0, c.y, c.f, c.f).data;
        const pad = (c.f - 64) / 2;
        for (let y = 0; y < c.f; y++) for (let x = pad + 20; x < pad + 40; x++) if (d[(y * c.f + x) * 4 + 3] > 200) return y - pad;
      };
      const hits = {};
      for (const w of ['katana', 'dualkatana']) { const key = await CU.register('t_' + w, { ...D, weapon: w }, { cls: 'SWORDSMAN' }); hits[w] = AVAttackStyle.of(key, 'PHYSICAL', 'basic', 'SWORDSMAN'); }
      const fists = AVAttackStyle.of(await CU.register('t_none', { ...D, weapon: 'none' }, { cls: 'FIGHTER' }), 'PHYSICAL', 'basic', 'FIGHTER').weapon;
      const knight = await CU.register('t_knight', { ...D, weapon: 'knight' }, { cls: 'FIGHTER' });
      return { fists, bald: await top({ hair: 'none', headwear: 'straw', weapon: 'dagger' }), afro: await top({ hair: 'afro', headwear: 'straw', weapon: 'dagger' }), one: hits.katana.hits, two: hits.dualkatana.hits, held: hits.dualkatana.weapon, shield: AVAttackStyle.shieldOf(knight),
        old: CU.normalize({ headwear: 'hood', weapon: 'katana', hair: 'gone' }) };
    });
    if (r.bald !== r.afro) problems.push(`hair pokes through the straw hat (top ${r.afro}, hat ${r.bald})`);
    if (r.two !== r.one + 1 || r.held !== 'katana') problems.push(`twin katanas: ${r.held}, ${r.two} strikes (one katana: ${r.one})`);
    if (r.fists !== 'hands') problems.push(`bare fists fight with ${r.fists}`);
    if (r.shield !== 'heater') problems.push(`the knight's shield is ${r.shield}`);
    if (r.old.headwear !== 'hood' || r.old.weapon !== 'katana' || r.old.hair !== 'spiked') problems.push('an older saved look changed');
    // and it carries into the class studio
    await page.locator('#sb-done').click();
    await page.waitForSelector('.custom-studio', { timeout: 8000 }).catch(() => problems.push('Continue did not open the studio'));
  } finally { await browser.close(); }
  console.log(problems.length ? 'FAIL\n' + problems.join('\n') : 'sprite builder checks passed');
  process.exit(problems.length ? 1 : 0);
})();
