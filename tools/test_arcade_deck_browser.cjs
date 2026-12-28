/**
 * Create Your Fighter arcade room, A-grade pass:
 * - phones held sideways get the full-size control deck: three cards at least 44 px tall, each with its hint,
 *   on screen, clear of the notch, left of VS Turbo II so its secret parts can still be pressed;
 * - the boombox label shows on touch screens, is finger-sized, names the song and opens the boombox;
 * - iPad and desktop keep the cards on the cabinet, now with their hints.
 *   python3 -m http.server 8765 &   node tools/test_arcade_deck_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const sizes = [
  // name, width, height, touch, side inset (notch)
  ['small phone', 667, 375, true, 0],
  ['iPhone 14 with notch', 844, 390, true, 59],
  ['Pro Max with notch', 932, 430, true, 59],
  ['small Android', 800, 360, true, 0],
  ['iPad', 1180, 820, true, 0],
  ['desktop', 1366, 768, false, 0],
];
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const failures = [];
  try {
    for (const [name, w, h, touch, side] of sizes) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true } : {}), reducedMotion: 'reduce' });
      const p = await ctx.newPage(), errors = [];
      p.on('pageerror', e => errors.push(e.message));
      if (side) await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 21, left: side, right: side } });
      await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await p.waitForSelector('[data-m=new]', { timeout: 60000 });
      await p.waitForTimeout(800);
      if (touch) await p.locator('[data-m=new]').tap(); else await p.locator('[data-m=new]').click();
      await p.locator('.intro-skip').click({ timeout: 4000 }).catch(() => {});
      await p.waitForSelector('.has-lounge[data-aisle-bg="ready"] #create-path', { timeout: 30000 });
      await p.waitForTimeout(1500);
      const m = await p.evaluate(({ side }) => {
        const room = document.querySelector('.fighter-start'), bad = [];
        const phone = innerHeight < 600;
        if (room.classList.contains('arcade-deck') !== phone) bad.push(`control deck ${phone ? 'missing' : 'shown'} at ${innerWidth}x${innerHeight}`);
        const turbo = document.querySelector('.turbo-stick').getBoundingClientRect();
        for (const id of ['create-path', 'premade-path', 'settings-path']) {
          const card = document.getElementById(id), r = card.getBoundingClientRect(), hint = card.querySelector('small');
          const hr = hint.getBoundingClientRect();
          if (phone && r.height < 44) bad.push(`${id} is ${r.height.toFixed()} px tall`);
          if (r.left < side - 1 || r.top < 0 || r.right > innerWidth - side + 1 || r.bottom > innerHeight) bad.push(`${id} is off the screen`);
          if (!hr.height || getComputedStyle(hint).display === 'none') bad.push(`${id} has no hint`);
          else if (hr.left < r.left - 1 || hr.right > r.right + 1 || hr.top < r.top - 1 || hr.bottom > r.bottom + 1) bad.push(`${id}: hint spills out of the card`);
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!card.contains(top)) bad.push(`${id} is covered`);
          if (phone && r.right > turbo.left && r.bottom > turbo.top && r.top < turbo.bottom) bad.push(`${id} covers VS Turbo II's joystick`);
        }
        for (const part of ['.turbo-stick', '.turbo-key.key-1', '.left-coin']) {
          const el = document.querySelector(part), r = el.getBoundingClientRect();
          if (!el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) bad.push(`${part} can't be pressed`);
        }
        const chip = document.querySelector('.bb-chip'), cr = chip.getBoundingClientRect(), touch = matchMedia('(pointer: coarse)').matches;
        if (touch || phone) {
          if (!room.classList.contains('bb-chip-on') || cr.height < 44) bad.push(`boombox label is ${cr.width.toFixed()}x${cr.height.toFixed()}`);
          if (cr.left < side - 1 || cr.right > innerWidth - side + 1 || cr.bottom > innerHeight) bad.push('boombox label is off the screen');
          if (!chip.contains(document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2))) bad.push('boombox label is covered');
          if (!chip.querySelector('b').textContent.trim()) bad.push('boombox label has no words');
        } else if (cr.width) bad.push('boombox label shows on a mouse screen');
        if (document.scrollingElement.scrollHeight > innerHeight + 1) bad.push('the page scrolls');
        return { bad, chipOn: room.classList.contains('bb-chip-on') };
      }, { side });
      if (m.chipOn) {
        await p.locator('.bb-chip').tap();
        await p.waitForTimeout(700);
        const open = await p.evaluate(() => document.querySelector('.fighter-start').classList.contains('bb-focused'));
        if (!open) m.bad.push('tapping the boombox label did not open the boombox');
        await p.locator('.bb-return').tap(); await p.waitForTimeout(600);
        const shut = await p.evaluate(() => !document.querySelector('.fighter-start').classList.contains('bb-focused'));
        if (!shut) m.bad.push('Back did not close the boombox');
      }
      // The deck's Create card still zooms into the cabinet and lands on Choose Your Look.
      if (touch) await p.locator('#create-path').tap(); else await p.locator('#create-path').click();
      await p.waitForSelector('.look-choice', { timeout: 15000 }).catch(() => m.bad.push('Create did not open Choose Your Look'));
      if (errors.length) m.bad.push(`page errors: ${errors.join(' | ')}`);
      console.log(`${m.bad.length ? 'FAIL' : 'ok  '} ${name} ${w}x${h}${m.bad.length ? ': ' + m.bad.join('; ') : ''}`);
      if (m.bad.length) failures.push(name);
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(failures, [], `arcade deck checks failed on: ${failures.join(', ')}`);
  console.log('Arcade deck checks passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
