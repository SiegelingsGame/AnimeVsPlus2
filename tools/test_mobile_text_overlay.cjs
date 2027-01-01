#!/usr/bin/env node
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    // the install-as-app guide opens over phone browser tabs and would catch the taps
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { if (window.AVData) AVData.PREMADES.source = 'cards'; }); }); // this test is about the old cast's picker: AVData.PREMADES.source 'cards'
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; }); // skip the opening music video
    await page.locator('[data-m="new"]').click();
    await page.locator('#premade-path').click();
    await page.locator('[data-preset-uni="7ds"]').click();
    // The original roster: fighters and universes are shown, and found, by their new names. The ids stay ('Arthur Pendragon', '7ds').
    const arthur = await page.evaluate(() => AVEngine.cardName('Arthur Pendragon', '7ds')), typed = arthur.split(' ')[0];
    if (arthur === 'Arthur Pendragon') throw Error('The original roster is not loaded');
    const search = page.locator('#q');
    await search.waitFor();
    if (await search.getAttribute('readonly') === null) throw Error('Mobile search still opens its inline keyboard');
    const initialHeight = await page.locator('.premade-studio').evaluate(el => el.getBoundingClientRect().height);
    await search.tap();
    const overlay = page.locator('.text-entry-overlay');
    await overlay.waitFor();
    if (await page.locator('#q').evaluate(el => document.activeElement === el)) throw Error('Inline search took focus');
    await overlay.locator('input').fill(typed);
    await page.setViewportSize({ width: 390, height: 540 });
    await page.waitForTimeout(80);
    const dimensions = await page.evaluate(() => ({ overlay: document.querySelector('.text-entry-overlay').getBoundingClientRect().height, studio: document.querySelector('.premade-studio').getBoundingClientRect().height }));
    if (Math.abs(dimensions.overlay - 540) > 2 || Math.abs(dimensions.studio - initialHeight) > 2) throw Error(`Keyboard resize shifted studio: ${JSON.stringify(dimensions)}`);
    await overlay.locator('[data-text-pick]').filter({ hasText: arthur }).first().waitFor();
    const screenshot = path.join(__dirname, '..', 'output', 'mobile-text-overlay.png');
    fs.mkdirSync(path.dirname(screenshot), { recursive: true });
    await page.screenshot({ path: screenshot });
    await overlay.locator('[data-text-pick]').filter({ hasText: arthur }).first().click();
    await page.setViewportSize({ width: 390, height: 844 });
    await overlay.waitFor({ state: 'detached' });
    if (!await page.locator('.studio-current').textContent().then(s => s.includes(arthur))) throw Error('Selected fighter was not applied');
    await page.locator('#q').tap();
    await page.locator('#text-entry-input').fill('No such fighter');
    await page.locator('[data-text-cancel]').click();
    await page.locator('.text-entry-overlay').waitFor({ state: 'detached' });
    if (await page.locator('#q').inputValue() !== typed) throw Error('Cancel changed the search');
    await page.locator('#back').click();
    await page.locator('#universe-query').tap();
    await page.locator('#text-entry-input').fill('wildlands');
    await page.locator('[data-text-pick]').filter({ hasText: 'Wildlands' }) /* the chapter's shown name */.first().click();
    await page.locator('.text-entry-overlay').waitFor({ state: 'detached' });
    if (!await page.locator('.premade-crumb').textContent().then(s => s.includes('Wildlands'))) throw Error('Universe selection was not applied');
    await page.locator('#back').click();
    await page.locator('#back').click();
    await page.locator('#create-path').click();
    await page.locator('#look-class').click();
    await page.locator('#nm').tap();
    await page.locator('#text-entry-input').fill('Nova Knight');
    if (!await page.locator('.text-entry-name-preview').textContent().then(s => s.includes('Nova Knight'))) throw Error('Name preview did not update');
    await page.locator('[data-text-done]').click();
    await page.locator('.text-entry-overlay').waitFor({ state: 'detached' });
    if (await page.locator('#nm').inputValue() !== 'Nova Knight') throw Error('Saved name was not applied');
    // The class-look creator has no sprite step any more (the sprite search overlay can't be reached), so check
    // instead that the saved name survives stepping through Class, Element and Starting trait.
    for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) await page.locator('#step-next').click();
    if (await page.locator('#nm').inputValue() !== 'Nova Knight') throw Error('Name was lost while stepping through the creator');
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify({ dimensions, fighter: arthur, universe: 'Wildlands', name: 'Nova Knight', screenshot, errors }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
