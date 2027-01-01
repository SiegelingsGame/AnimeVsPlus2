#!/usr/bin/env node
/* Contact sheet of the generated original looks (tools/build_original_looks.js), drawn by the game's own sprite code.
 *   python3 -m http.server 8765 &   node tools/original_looks_sheet.cjs [out.png] [count]
 * Picks `count` fighters (default 40) spread over the worlds and classes, dresses each whole sheet in the browser and
 * draws the standing figure and the middle of its attack side by side, with name, class, world and weapon underneath.
 * Fails if a fighter cannot be dressed, comes out empty, or holds a weapon that leaves no mark on the picture. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const URL_ = process.env.GAME_URL || 'http://127.0.0.1:8765';
const out = process.argv[2] || path.join(__dirname, '..', 'docs', 'img', 'original-looks-sheet.png'), count = +process.argv[3] || 40;
const csv = fs.readFileSync(path.join(__dirname, '..', 'docs', 'original_roster.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  // a bare page with only the sprite code: the title screen's 3D scene would starve the dressing on a test machine
  await page.goto(URL_ + '/css/', { waitUntil: 'load' });
  await page.evaluate(() => { document.head.appendChild(Object.assign(document.createElement('base'), { href: '/' })); });
  for (const f of ['lpc_data', 'lpc_sprites', 'lpc_kit_data', 'lpc_custom', 'original_looks_data']) await page.addScriptTag({ url: `${URL_}/js/${f}.js` });
  const worldOf = Object.fromEntries(csv.map(r => [r[2], [r[0], r[1]]]));
  const result = await page.evaluate(async ({ count, worldOf }) => {
    const D = window.AVOriginalLooks.looks, C = window.AVLpcCustom, ids = Object.keys(D);
    // spread: walk the list by world and class in turn so every world and class shows
    const groups = {}; for (const id of ids) { const e = D[id], k = (worldOf[e.name] || ['?'])[0] + '|' + e.cls; (groups[k] = groups[k] || []).push(id); }
    const keys = Object.keys(groups).sort((a, b) => { const [wa, ca] = a.split('|'), [wb, cb] = b.split('|'); return ca === cb ? wa.localeCompare(wb) : ca.localeCompare(cb); });
    const chosen = []; for (let turn = 0; chosen.length < count && turn < 50; turn++) for (let i = turn % 2 ? 1 : 0; i < keys.length && chosen.length < count; i += 2) { const g = groups[keys[(i * 7 + turn * 3) % keys.length]]; const id = g[(turn * 5 + 2) % g.length]; if (!chosen.includes(id)) chosen.push(id); }
    const cols = 8, cw = 170, ch = 150, rows = Math.ceil(chosen.length / cols), cv = document.createElement('canvas');
    cv.width = cols * cw; cv.height = rows * ch;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#f6efe0'; g.fillRect(0, 0, cv.width, cv.height);
    const problems = [], ink = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    for (let n = 0; n < chosen.length; n++) {
      const e = D[chosen[n]], x = n % cols * cw, y = Math.floor(n / cols) * ch;
      try {
        const { record } = await C.compose(e.look, { cls: e.cls, label: e.name }), img = await load(record.img);
        const cut = (clip, i) => { const r = record.clips[clip].right, c = document.createElement('canvas'); c.width = c.height = r.f; c.getContext('2d').drawImage(img, i * r.f, r.y, r.f, r.f, 0, 0, r.f, r.f); return { c, r }; };
        const idle = cut('idle', 0), at = cut('attack', Math.floor(record.clips.attack.right.n / 2));
        if (ink(idle.c) < 400) problems.push(`${e.name}: standing figure is nearly empty`);
        if (e.look.weapon !== 'none') { // the weapon must add something to the attack: compare with the same look bare-handed (a different motion, so only a rough floor)
          const still = await C.still(e.look, 'weapon', true).catch(() => null);
          if (!still || ink(still) < 8) problems.push(`${e.name}: weapon ${e.look.weapon} draws nothing`);
        }
        g.fillStyle = '#fff'; g.fillRect(x + 4, y + 4, cw - 8, ch - 8); g.strokeStyle = '#2a0f4a'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
        const k = 1.5; g.save(); g.beginPath(); g.rect(x + 6, y + 6, 76, 104); g.clip(); g.drawImage(idle.c, x + 44 - idle.r.f * k / 2, y + 108 - idle.r.feet * k, idle.r.f * k, idle.r.f * k); g.restore();
        const ka = at.r.f > 100 ? 1.0 : 1.5; g.save(); g.beginPath(); g.rect(x + 80, y + 6, cw - 86, 104); g.clip(); g.drawImage(at.c, x + 122 - at.r.f * ka / 2, y + 108 - at.r.feet * ka, at.r.f * ka, at.r.f * ka); g.restore();
        g.fillStyle = '#2a0f4a'; g.font = 'bold 11px sans-serif'; g.fillText(e.name.slice(0, 26), x + 9, y + 122);
        g.font = '10px sans-serif'; g.fillText(`${e.cls} · ${(worldOf[e.name] || ['?', '?'])[1]}`.slice(0, 30), x + 9, y + 133); g.fillText(`${e.look.weapon} · ${e.look.torso} · ${e.look.head}`.slice(0, 32), x + 9, y + 143);
      } catch (err) { problems.push(`${e.name}: ${err && err.message || err}`); }
    }
    return { url: cv.toDataURL('image/png'), problems, n: chosen.length };
  }, { count, worldOf });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(result.url.split(',')[1], 'base64'));
  await browser.close();
  console.log(`${result.n} fighters drawn to ${out}`);
  const all = [...result.problems, ...errors];
  if (all.length) { console.error(all.join('\n')); process.exit(1); }
})();
