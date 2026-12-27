const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height] of [[390,844],[375,667]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      if (process.env.BASELINE_JS) await page.route(/\/js\/world3d(_land)?\.js\?/, route => {
        const file = path.basename(new URL(route.request().url()).pathname);
        return route.fulfill({ contentType:'text/javascript', body:fs.readFileSync(path.join(process.env.BASELINE_JS,file),'utf8') });
      });
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  E.seed(17);
          S = newState(E.createCharacter({name:'Nara', cls:'FIGHTER', element:'FIRE', isHero:true}));
          S.settings.viewMode = 'centered';
          S.world = {map:'world', x:222, y:236, dir:'up'};
          enterWorld(true);
        })();`);
        assert.notEqual(body, src);
        return route.fulfill({ contentType:'text/javascript', body });
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', {waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.__AVX?.v3?.chunks?.size);
      // Drive only the streaming step, excluding software GPU time from CPU measurements.
      const result = await page.evaluate(() => {
        const ex = __AVX, v = ex.v3, camera = v.camera, map = ex.map;
        const start = camera.position.clone(), samples = [], builds = [], drops = [];
        let peak = 0, missing = 0, incomplete = 0, frame = 0;
        for (const [name, list] of [['buildChunk', builds], ['dropChunk', drops]]) {
          const original = v[name];
          v[name] = function (...args) { list.push(frame); return original.apply(this,args); };
        }
        function step(dx, dz) {
          camera.position.copy(start); camera.position.x += dx; camera.position.z += dz; camera.updateMatrixWorld();
          const t = performance.now();
          v.syncChunks(map);
          const cost = performance.now() - t;
          if (v.chunkJob || builds.at(-1) === frame) samples.push(cost);
          frame++;
          peak = Math.max(peak,v.chunks.size);
          if (!v.chunks.has(AVWorld.key(Math.floor((222+dx)/16),Math.floor((236+dz)/16)))) missing++;
          if (v.chunkJob) incomplete++;
        }
        for (const [x,z,ax,az] of [[0,0,0,1],[0,64,1,0],[64,64,0,-1],[64,0,-1,0]]) {
          for (let i=0; i<256; i++) step(x+ax*i/4,z+az*i/4);
        }
        for (let i=0;i<80;i++) step(0,0);
        if (new Set(builds).size !== builds.length) throw Error('Multiple sections committed per travel frame');
        samples.sort((a,b)=>a-b);
        return {peak,missing,incomplete,builds:builds.length,drops:drops.length,
          pending:v.pendingChunks.length, rocks:v.rocks.size, expected:[...v.chunks.values()].reduce((n,c)=>n+c.rock.length,0),
          over5:samples.filter(t=>t>5).length, worst:samples.at(-1), p95:samples[Math.floor(samples.length*.95)]};
      });
      console.log(width, JSON.stringify(result));
      if (!process.env.BASELINE_JS) assert.ok(result.incomplete > 0, 'large sections yield between frames');
      assert.ok(result.peak <= 25, 'bounded resident sections');
      assert.equal(result.missing,0);
      assert.equal(result.pending,0);
      assert.equal(result.rocks,result.expected);
      assert.ok(result.builds>20 && result.drops>20);
      await page.screenshot({path:'output/stream-'+width+'.png'});
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
