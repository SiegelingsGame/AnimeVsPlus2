#!/usr/bin/env node
// Serve index.html on 8765. Only this fresh browser gets instrumentation and synthetic battles.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const baseline = process.env.BASELINE_JS;
const hook = `
  let draws = 0, active = 0, peak = 0;
  THREE.WebGLRenderer = new Proxy(THREE.WebGLRenderer, {
    construct(target, args) {
      const renderer = Reflect.construct(target, args), dispose = renderer.dispose.bind(renderer);
      peak = Math.max(peak, ++active);
      renderer.dispose = () => { active--; dispose(); };
      return renderer;
    }
  });
  for (const [proto, method] of [[AVExplore.Explorer.prototype, 'draw'], [R.Battle3D.prototype, 'frame']]) {
    const original = proto[method];
    proto[method] = function (...args) { draws++; return original.apply(this, args); };
  }
  window.test = {
    start(mode) {
      E.seed(17);
      S = newState(E.createCharacter({ name:'Nara', cls:'FIGHTER', element:'FIRE', isHero:true, universe:'Naruto' }));
      S.settings.viewMode = mode;
      S.world = {map:'cave:inn_cellar', x:3, y:9, dir:'up'};
      save(); enterWorld(true);
    },
    renderers:()=>[active,peak], guide:openGuide, close:closeModal, draws:()=>draws, view:()=>VIEW,
    mission() {
      S.roster[0].level = 40;
      const mission = MS.board('Jujutsu Kaisen').missions.find(m => !m.raid && m.rounds.length === 2);
      const spec = missionSpec(mission,0);
      startBattle(spec,buildEncounter(spec));
    },
    tower() {
      const p = S.universeProgress;
      p.unlocked.Naruto = true;
      p.run = P.startRun(p, 'Naruto', 'tale', 1);
      const spec = towerSpec(p.run);
      startBattle(spec, buildEncounter(spec));
    },
    win(mode) {
      clearTimeout(BT.timer); BT.entering = false;
      S.settings.cutscenes = mode;
      Object.assign(BT.B, {winner:'party', over:true, turn:3});
      endBattle();
      const first = JSON.stringify(load());
      if (!BT.victoryShown) endBattle();
      if (first !== JSON.stringify(load())) throw Error('Double settlement');
      return [S.wins, load().wins, !!document.querySelector('.cutscene')];
    },
    reload() {
      S = load();
      const old = load(); old.v = 2; delete old.settings;
      migrate(old); migrate(S);
      return [S.wins, S.universeProgress.run?.floor, old.settings.graphics, old.world.map];
    }
  };
  titleScreen();
})();`;
(async () => {
  const browser = await chromium.launch({ headless:true });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    page.on('console', m => {
      if (/INVALID_OPERATION|Level preview unavailable/.test(m.text()) && errors.length < 10) errors.push(m.text());
      if (/unavailable|error/i.test(m.text())) console.log(m.text().slice(0,250));
    });
    await page.addInitScript(() => {
      localStorage.setItem('animevsInstallGuideDismissed.v1','1');
      const listeners = new Set();
      window.resizeCount = () => listeners.size;
      for (const method of ['addEventListener','removeEventListener']) {
        const original = window[method];
        window[method] = function (type, fn, ...args) {
          if (type === 'resize') listeners[method === 'addEventListener' ? 'add' : 'delete'](fn);
          return original.call(window,type,fn,...args);
        };
      }
    });
    await page.route(/\/js\/(game|battle3d|render|world3d|explore)\.js\?/, route => {
      const file = path.basename(new URL(route.request().url()).pathname);
      let body = fs.readFileSync(path.join(baseline || path.join(__dirname,'../js'),file),'utf8');
      if (file === 'game.js') body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,hook);
      return route.fulfill({contentType:'text/javascript',body});
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', {waitUntil:'domcontentloaded'});
    const covered = async () => page.evaluate(async () => {
      const n = test.draws();
      for (let i=0;i<3;i++) await new Promise(requestAnimationFrame);
      return test.draws()-n;
    });
    async function lose() {
      await page.evaluate(() => {
        const v = test.view();
        window.ext = (v.v3 || v).renderer.getContext().getExtension('WEBGL_lose_context');
        ext.loseContext();
      });
      await page.waitForFunction(() => test.view().graphicsLost || test.view().covers?.has('context'));
      await page.evaluate(() => ext.restoreContext());
      await page.waitForFunction(() => !test.view().graphicsLost && !test.view().covers?.has('context'));
    }
    for (const mode of ['centered','first']) {
      if (mode === 'first') await page.setViewportSize({width:667,height:375});
      await page.evaluate(m => test.start(m),mode);
      await page.waitForFunction(m => test.view().v3?.active && test.view().viewMode === m,mode);
      const start = await page.evaluate(() => {
        window.world = test.view();
        document.querySelector('.xset').click();
        const interact = world.interact;
        let interactions = 0;
        world.interact = () => interactions++;
        for (const key of ['e', 'z', 'Escape']) dispatchEvent(new KeyboardEvent('keydown', {key}));
        world.interact = interact;
        if (interactions || world.optionsOpen || world._still) throw Error('Options keyboard capture failed');
        document.querySelector('.xset').click();
        document.querySelector('.xs-help').click();
        document.querySelector('[data-gtab="battle"]').click();
        return resizeCount()-1;
      });
      const frames = await covered();
      const retained = await page.evaluate(() => {
        for (let i=0;i<6;i++) document.querySelector('[data-gtab="battle"]').click();
        test.close();
        return resizeCount();
      });
      console.log({mode,frames,extraListeners:retained-start});
      if (baseline) break;
      assert.equal(frames,0); assert.equal(retained,start);
      await page.evaluate(() => { world.toggleMap(true); test.guide('start'); test.close(); });
      assert.equal(await covered(),0);
      await page.evaluate(() => world.toggleMap(false));
      await lose();
      await page.waitForFunction(m=>world.viewMode === m && world.v3.active,mode);
      const samples = [];
      for (let i=0;i<10;i++) {
        await page.evaluate(() => {
          document.querySelector('.xmenu').click();
          test.guide('start');
          document.querySelector('[data-gtab="vs"]').click();
          document.querySelector('[data-vs="summon"]').click();
          document.querySelector('[name=summon]').value = 'fire';
          document.querySelector('.guide-summon-search').requestSubmit();
          dispatchEvent(new Event('resize'));
          document.querySelector('.guide-modal #x').click();
        });
        assert.equal(await covered(),0);
        const n = await page.evaluate(() => {
          document.querySelector('[data-back]').click();
          if (test.view() !== world || world.paused || world.map.id !== 'cave:inn_cellar') throw Error('lost cave');
          return test.draws();
        });
        await page.waitForFunction(n=>test.draws()>n,n);
        samples.push(await page.evaluate(() => {
          const info = world.v3.renderer.info;
          return [resizeCount(),info.memory.textures,info.memory.geometries,info.programs.length];
        }));
      }
      console.log(mode,samples);
      assert.deepEqual(samples.at(-1),samples[5]);
    }
    const advance = label => page.evaluate(expected => {
      for (let n=0;n<50 && !document.querySelector('.battle-results #x');n++)
        document.querySelector('#result-next, #confirm-path').click();
      const next = document.querySelector('.battle-results #x');
      if (!next.textContent.includes(expected)) throw Error(next.textContent);
      next.click(); next.click();
    },label);
    await page.evaluate(() => test.tower());
    await lose();
    for (let i=1;i<=3;i++) {
      const saved = await page.evaluate(m=>test.win(m), i===2?'off':'all');
      console.log('victory', saved);
      await page.evaluate(()=>AVCutscenePlayer.skip());
      await page.waitForSelector('.battle-results');
      const frames = await covered();
      console.log('results frames',frames);
      if (baseline) return;
      assert.deepEqual(saved,[i,i,i!==2]); assert.equal(frames,0);
      assert.deepEqual(await page.evaluate(()=>test.renderers()),[0,1]);
      if (i===3) break;
      await advance('Next floor');
    }
    assert.deepEqual(await page.evaluate(()=>test.renderers()),[0,1]);
    await page.reload({waitUntil:'domcontentloaded'});
    const [wins,floor,view,map] = await page.evaluate(()=>test.reload());
    assert.equal(wins,3); assert.equal(floor,4); assert.equal(view,"sharp"); assert.equal(map,'town:0');
    // Simulate the tab being killed with the film still covering a win.
    await page.evaluate(() => test.start('centered'));
    await page.waitForFunction(() => test.view().v3?.active && test.draws() > 0);
    await page.evaluate(() => test.tower());
    assert.deepEqual(await page.evaluate(()=>test.win('all')),[1,1,true]);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(()=>test.reload().slice(0,2)),[1,2]);
    for (let run=0;run<2;run++) {
      await page.evaluate(() => test.start('centered'));
      await page.waitForFunction(() => test.view().v3?.active);
      await page.evaluate(() => test.mission());
      for (const [i,label] of ['Next round','Continue'].entries()) {
        assert.deepEqual(await page.evaluate(()=>test.win('off')),[i+1,i+1,false]);
        assert.equal(await covered(),0);
        await advance(label);
      }
      await page.waitForFunction(() => test.view().map?.id === 'cave:inn_cellar');
      assert.deepEqual(await page.evaluate(()=>test.renderers()),[1,1]);
    }
    assert.deepEqual(errors,[]);
    console.log('Mobile stability passed, peak one renderer, interrupted victory preserved');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
