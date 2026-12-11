// Opens the character studio at 390x844 and 844x390, prints the 3D preview height and saves screenshots.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const label = process.argv[2], out = process.argv[3];
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="new"]').click(); await page.locator('#create-path').click(); await page.locator('#look-class').click();
  await page.waitForSelector('.studio-preview'); await page.waitForTimeout(2500);
  const h = () => page.evaluate(() => Math.round(document.querySelector('.studio-preview').getBoundingClientRect().height));
  const portrait = await h(); await page.screenshot({ path: `${out}/${label}-portrait.png` });
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1500);
  const landscape = await h(); await page.screenshot({ path: `${out}/${label}-landscape.png` });
  console.log(`::notice title=${label} preview height::portrait ${portrait}px, landscape ${landscape}px`);
  await browser.close();
})().catch(e => { console.error(e); process.exitCode = 1; });
