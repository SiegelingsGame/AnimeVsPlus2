const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const PATCH = path.join(__dirname, 'patched'), OUT = path.resolve(__dirname, '../../docs/noanime');
async function page(b) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.route('**/*', r => { const u = new URL(r.request().url()); const f = path.join(PATCH, u.pathname.replace(/^\//, ''));
    if (u.pathname !== '/' && fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f, contentType: f.endsWith('.js') ? 'text/javascript' : undefined }); return r.continue(); });
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(1800);
  await p.click('text=New Game'); await p.waitForTimeout(400); await p.click('#premade-path'); await p.waitForTimeout(1200);
  return p;
}
async function fighter(b, culture, search, file, details) {
  const p = await page(b);
  await p.click(`text=${culture}`); await p.waitForTimeout(800);
  if (search) { await p.fill('#q', search); await p.keyboard.press('Enter'); await p.waitForTimeout(600); }
  await p.waitForTimeout(2600);
  await p.screenshot({ path: path.join(OUT, file) });
  if (details) { await p.click('#premade-more'); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, details) }); }
  console.log(file, (await p.innerText('#app')).split('\n').slice(4, 18).join(' | '));
  await p.close();
}
(async () => {
  const b = await chromium.launch();
  const p = await page(b); await p.screenshot({ path: path.join(OUT, 'a_cultures.png') }); await p.close();
  await fighter(b, 'The Last Ramparts', 'Kael', 'b_kael.png', 'c_kael_details.png');
  await fighter(b, 'The Wildbloom', 'Blinkmoth', 'e_blinkmoth.png');
  await b.close();
})();
