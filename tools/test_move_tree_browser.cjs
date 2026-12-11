#!/usr/bin/env node
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  // the install-as-app guide opens over phone browser tabs and would catch the taps
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { window.AVIntro = null; }); // skip the opening music video
  await page.locator('[data-m="new"]').click();
  await page.locator('#create-path').click();
  await page.locator('#look-class').click();
  // step through the creator (Class, Element, Starting trait) to its last page
  for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) await page.locator('#step-next').click();
  await page.locator('#go').click();
  const level = async xp => {
    await page.evaluate(xp => {
      const key = 'animevs_adventure_save_v1';
      const state = JSON.parse(localStorage.getItem(key));
      window.AVEngine.gainXp(state.roster[0], xp);
      localStorage.setItem(key, JSON.stringify(state));
    }, xp);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-m="cont"]').click();
    await page.locator('.xmenu').click();
    await page.locator('[data-tab="moves"]').click();
  };
  await level(145);
  let choices = await page.locator('[data-standard]').evaluateAll(nodes => nodes.map(node => node.dataset.standard));
  if (choices.join(',') !== 'PHYSICAL,RECKLESS,SWORD') throw Error(`Fighter Special choices: ${choices}; saved ${await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')); return JSON.stringify({ level: s?.roster?.[0]?.level, pending: s?.roster?.[0]?.pendingChoices, cls: s?.roster?.[0]?.cls, tab: s?.tab, body: document.querySelector('#tab')?.textContent?.slice(0, 400) }); })}`);
  const file = path.join(__dirname, '..', 'output', 'subclass-mobile.png');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  await page.locator('[data-standard="PHYSICAL"]').click();
  if (!await page.getByText('Brawler', { exact: false }).count()) throw Error('Brawler subclass is missing');
  await page.locator('#back:visible, [data-back]:visible').first().click(); // the hub's back button moves to the bottom dock on phones
  await level(190 + 235);
  choices = await page.locator('[data-standard]').evaluateAll(nodes => nodes.map(node => node.dataset.standard));
  if (choices.join(',') !== 'PHYSICAL,RANGED,RECKLESS') throw Error(`Brawler Ultimate choices: ${choices}`);
  await page.locator('[data-standard="RANGED"]').click();
  const kit = await page.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0];
    return { subclass: c.subclass, speciality: c.speciality, special: c.moves.find(m => m.id === c.equipped.special)?.element, ultimate: c.moves.find(m => m.id === c.equipped.ultimate)?.element };
  });
  if (kit.subclass?.name !== 'Brawler' || kit.speciality?.name !== 'Battle Archer' || kit.special !== 'PHYSICAL' || kit.ultimate !== 'RANGED') throw Error(`Wrong kit: ${JSON.stringify(kit)}`);
  if (errors.length) throw Error(`Browser errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({ choices, kit, screenshot: file }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
