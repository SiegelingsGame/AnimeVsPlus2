#!/usr/bin/env node
/**
 * Takes the title screen's still pictures of a town again (assets/title-town-*.webp), after its layout, houses or light changed:
 * the live title's first frames, with the people hidden, 547x720 and 1872x720. Then bump the picture's ?v= in css/style.css.
 *
 *   python3 -m http.server 8765 &   node tools/capture_title_still.cjs [town 0..5]
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', town = +(process.argv[2] || 0), LIMIT = 80 * 1024;
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([['tall', 547], ['wide', 1872]].map(async ([shape, width]) => {
      const page = await browser.newPage({ viewport: { width, height: 720 }, deviceScaleFactor: 1 });
      await page.addInitScript(town => {
        let api;
        Object.defineProperty(window, 'AVExplore', { configurable: true, get: () => api, set(v) {
          api = v;
          v.Explorer = class extends v.Explorer {
            constructor(host, o) { super(host, { ...o, state: { ...o.state, map: `town:${town}` } }); window.titleTown = this; }
          };
        } });
        let frames = 0;
        const timer = setInterval(() => { // patch the renderer as soon as there is one
          const v3 = window.titleTown?.v3; if (!v3?.renderer) return;
          clearInterval(timer);
          const render = v3.renderer.render.bind(v3.renderer);
          v3.renderer.render = (scene, camera) => {
            const people = scene === v3.scene ? [...v3.actors.values()].flatMap(a => [a.mesh, a.shadow]).filter(m => m.visible) : [];
            for (const m of people) m.visible = false;
            render(scene, camera);
            for (const m of people) m.visible = true;
            if (scene === v3.postScene && ++frames === 3) window.still = v3.renderer.domElement.toDataURL('image/png');
          };
        }, 1);
      }, town);
      await page.goto(URL);
      await page.waitForFunction(() => window.still, null, { timeout: 60000 });
      const file = path.join(__dirname, '..', 'assets', `title-town-${town ? `${town}-` : ''}${shape}.webp`);
      let data, quality = 0.9;
      do {
        data = Buffer.from((await page.evaluate(async q => {
          const img = new Image(); img.src = window.still; await img.decode();
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
          return c.toDataURL('image/webp', q);
        }, quality)).split(',')[1], 'base64');
        quality -= 0.05;
      } while (data.length > LIMIT && quality > 0.3);
      fs.writeFileSync(file, data);
      console.log(`${path.basename(file)} ${Math.round(data.length / 1024)} KB`);
    }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
