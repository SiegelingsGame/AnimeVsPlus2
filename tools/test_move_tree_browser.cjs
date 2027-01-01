#!/usr/bin/env node
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  // the install-as-app guide opens over phone browser tabs and would catch the taps
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); // skip the opening music video
  await page.locator('[data-m="new"]').click();
  await page.locator('#create-path').click();
  await page.locator('#look-class').click();
  // step through the creator (Class, Element, Starting trait) to its last page
  for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) await page.locator('#step-next').click();
  await page.locator('#go').click();
  const level = async xp => {
    // Edit the save from the title screen: a running game saves on its own and could write over the edit.
    await page.locator('.xmenu, #confirm-path, [data-tab="party"]').first().waitFor();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-m="cont"]').waitFor();
    await page.evaluate(xp => {
      const key = 'animevs_adventure_save_v1';
      const state = JSON.parse(localStorage.getItem(key));
      const c = state.roster[0];
      window.AVEngine.gainXp(c, xp);
      window.AVEngine.growthOf(c).askedLv = c.level; // skip the level-up growth popup; test_growth_prompt_browser.cjs covers it
      localStorage.setItem(key, JSON.stringify(state));
    }, xp);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-m="cont"]').click(); await page.click('#create-path');
    await page.locator('.xmenu').click();
    await page.locator('[data-tab="party"]').click();
    await page.locator('[data-open-char]').first().click();
    await page.locator('[data-manage-move="basic"]').click();
  };
  // Party shows one level-up choice at a time (#hub-level-choice): pick an option, then confirm.
  const panel = page.locator('#hub-level-choice');
  const heading = async () => (await panel.locator('h3').textContent()).trim();
  const options = async () => JSON.parse(await panel.getAttribute('data-choice-options'));
  const choose = async key => {
    if (key) await panel.locator(`[data-choice="${key}"]`).click();
    await panel.locator('#confirm-path').click();
  };
  await level(400); // Lv 3
  // The Lv 2 enhancer choice comes before the Lv 3 subclass choice.
  if (await heading() !== 'Choose your enhancer') throw Error(`First Lv choice: ${await heading()}`);
  await choose(null);
  await panel.locator('h3', { hasText: 'Choose your subclass' }).waitFor();
  let choices = await options();
  if (choices.join(',') !== 'PHYSICAL,RECKLESS,SWORD') throw Error(`Fighter Special choices: ${choices}`);
  const file = path.join(__dirname, '..', 'output', 'subclass-mobile.png');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  await choose('PHYSICAL');
  await panel.waitFor({ state: 'detached' });
  // The fighter's own page names the subclass. (This used to look for "Brawler" anywhere on the page, and only found it in the
  // toast for the enhancer "Brawler's Rage", which a new fighter is offered first about half the time.)
  await page.locator('[data-sub="partyView|detail"]').click();
  const badge = page.locator('.pbadge.sub b');
  await badge.waitFor();
  if ((await badge.textContent()).trim() !== 'Brawler') throw Error(`Brawler subclass is missing: ${await badge.textContent()}`);
  await level(600); // Lv 5+
  await panel.locator('h3', { hasText: 'Choose your specialty' }).waitFor();
  choices = await options();
  if (choices.join(',') !== 'PHYSICAL,RANGED,RECKLESS') throw Error(`Brawler Ultimate choices: ${choices}`);
  await choose('RANGED');
  await panel.waitFor({ state: 'detached' });
  const kit = await page.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0];
    return { subclass: c.subclass, speciality: c.speciality, special: c.moves.find(m => m.id === c.equipped.special)?.element, ultimate: c.moves.find(m => m.id === c.equipped.ultimate)?.element };
  });
  if (kit.subclass?.name !== 'Brawler' || kit.speciality?.name !== 'Battle Archer' || kit.special !== 'PHYSICAL' || kit.ultimate !== 'RANGED') throw Error(`Wrong kit: ${JSON.stringify(kit)}`);
  if (errors.length) throw Error(`Browser errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({ choices, kit, screenshot: file }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
