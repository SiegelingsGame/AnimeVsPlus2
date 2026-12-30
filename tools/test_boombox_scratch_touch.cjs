#!/usr/bin/env node
/* Boombox DJ scratch on a touchscreen: real touch events (CDP) drag deck A's disc back and forth four times and
 * the song position must follow each sweep (rewind, forward, rewind, forward). Run with python3 -m http.server 8765. */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  // A fresh context has no save. The install guide opens over the title on phones a moment after loading, so it is dismissed up front.
  await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('[data-m="new"]', { timeout: 60000 }); await p.waitForTimeout(500);
  await p.tap('[data-m="new"]'); await p.waitForTimeout(800);
  const sk = await p.$('.intro-skip'); if (sk) await sk.tap(); await p.waitForTimeout(800);
  await p.tap('[data-play="A"]'); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__ev = []; const d = document.querySelector('[data-deck-wrap="A"] .bb-deck'); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'click']) d.addEventListener(t, e => { const l = window.__ev; if (t !== 'pointermove' || !l.length || l[l.length - 1].t !== 'pointermove' || l.length < 400) l.push({ t, tf: document.querySelector('[data-deck-wrap="A"] .bb-disc').style.transform }); }); });
  const cdp = await ctx.newCDPSession(p);
  const box = await (await p.$('[data-deck-wrap="A"] .bb-disc')).boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, R = box.width * 0.4;
  const pt = a => ({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
  const times = [];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(0)] });
  let a = 0;
  for (const dir of [-1, 1, -1, 1]) for (let i = 0; i < 12; i++) { a += dir * 0.22; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [pt(a)] }); await p.waitForTimeout(30); if (i === 11) times.push(await p.evaluate(() => +AVAudio.nowPlaying()?.time?.toFixed(2))); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const ev = await p.evaluate(() => window.__ev);
  const counts = {}; ev.forEach(e => counts[e.t] = (counts[e.t] || 0) + 1);
  console.log('events', counts, 'first non-move after start:', ev.filter(e => e.t !== 'pointermove').map(e => e.t).join(','));
  console.log('song time after each sweep (back, fwd, back, fwd):', times);
  console.log('last transform', ev.length && ev[ev.length - 1].tf);
  console.log('errors', errs); await b.close();
  const ok = times[0] < times[1] && times[2] < times[1] && times[3] > times[2] && !errs.length;
  console.log(ok ? 'touch scratch check passed' : 'touch scratch check FAILED'); process.exit(ok ? 0 : 1);
})();
