#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const root = path.join(__dirname,'..');
const out = path.join(root,'output');
(async () => {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const device of ['iPhone 13','iPhone SE']) {
      const slug = device.toLowerCase().replaceAll(' ','-');
      const page = await browser.newPage(devices[device]), errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*',route=>{
        const source=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
        const ex=source.replace('const ex = new window.AVExplore.Explorer(host, {\n      state: S.world, quiet,','const ex = window.soulsExplorer = new window.AVExplore.Explorer(host, {\n      state: S.world, quiet,');
        assert.notEqual(ex,source,'Explorer hook installed');
        const body=ex.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,`  window.soulsTest = {
          start() {
            E.seed(10);
            S = newState(E.createCharacter({name:'Ash Scout',cls:'FIGHTER',element:'FIRE',isHero:true}));
            S.roster[0].level=25; S.gold=1200; S.settings.viewMode='2d'; S.settings.cutscenes='off';
            enterWorld(true); universePortal(soulsExplorer);
          },
          enter(key, mode='2d') {
            const {to:map,...spawn}=AJ.warp('souls_'+key);
            S.world={map,...spawn}; S.settings.viewMode=mode; enterWorld(true);
          },
          open(key) {
            const o=soulsExplorer.map.objs.find(x=>x.target?.to===AJ.id('souls_'+key));
            if(!o) throw Error('No route to '+key);
            interactObject(o,soulsExplorer);
            const notes=soulsExplorer.dialog?.lines?.join(' ') || '';
            if(notes) { while(soulsExplorer.dialog) soulsExplorer.advanceDialog(); }
            return notes;
          },
          tryFight(fight) {
            const o=soulsExplorer.map.objs.find(x=>x.fight===fight);
            interactObject(o,soulsExplorer);
            const notes=soulsExplorer.dialog?.lines?.join(' ') || '';
            if(notes) { while(soulsExplorer.dialog) soulsExplorer.advanceDialog(); }
            return notes;
          },
          result(key,fight,win) {
            closeModal();
            const mapId=AJ.id('souls_'+key), spec={type:'animeJourney',mapId,fight,ri:0,biome:AJ.scenes.get(mapId).biome};
            const enc=buildEncounter(spec); const B=E.newBattle([E.makeUnit(S.roster[0],'party')],enc.enemies);
            B.winner=win?'party':'enemy'; B.over=true; B.turn=2;
            BT={B,spec,enc,timer:null,ended:false}; endBattle();
            const saved=load();
            closeModal(); enterWorld(true);
            return {world:saved.world,gone:saved.ws.gone,foe:enc.enemies[0].name};
          },
          walkField() {
            const f = Object.values(soulsExplorer.map.fieldEncounters)[0];
            soulsExplorer.walkTo(f.x,f.y);
            return [f.x,f.y];
          },
          skipDialogue() { while(soulsExplorer.dialog) soulsExplorer.advanceDialog(); },
          startBoss() {
            const mapId=soulsExplorer.map.id,fight='fight3',spec={type:'animeJourney',mapId,fight,ri:0,biome:soulsExplorer.map.biome};
            startBattle(spec,buildEncounter(spec));
          }
        }; titleScreen();
      })();`);
        assert.notEqual(body,ex,'campaign fixture installed');
        return route.fulfill({contentType:'text/javascript',body});
      });
      const waitMap = key=>page.waitForFunction(key=>window.soulsExplorer?.map.id==='journey:anime:souls_'+key&&!soulsExplorer.paused&&!soulsExplorer.switchingView,key);
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.soulsTest);
      await page.evaluate(()=>soulsTest.start());
      await page.locator('#portal-universe').selectOption('Souls');
      assert.equal(await page.locator('#portal-teleport').getAttribute('aria-label'),'Teleport to Cemetery of Ash');
      await page.locator('#portal-teleport').click();
      await waitMap('cemetery');
      assert.match(await page.evaluate(()=>soulsTest.open('shrine')),/Iudex Gundyr/);
      assert.match(await page.evaluate(()=>soulsTest.tryFight('fight2')),/Undead/);
      const hollow = await page.evaluate(()=>soulsTest.walkField());
      await page.locator('.xdialog .xname').filter({hasText:/^Hollow Ambush · Hollow Wanderer$/}).waitFor();
      await page.evaluate(()=>soulsTest.skipDialogue());
      await page.locator('.modal h2').filter({hasText:/^Hollow Ambush · Hollow Wanderer$/}).waitFor();
      await page.locator('.modal #go').click();
      const ambush=await page.evaluate(()=>soulsTest.result('cemetery','road-ambush',true));
      assert(ambush.gone['journey:anime:souls_cemetery:road-ambush']);
      await page.evaluate(()=>soulsTest.enter('cemetery'));
      await waitMap('cemetery');
      await page.evaluate(()=>soulsTest.walkField());
      await page.waitForFunction(([x,y])=>soulsExplorer.p.x===x&&soulsExplorer.p.y===y,hollow);
      assert(await page.locator('.xdialog').isHidden(), 'a won ambush cannot retrigger');
      await page.evaluate(()=>soulsTest.result('cemetery','fight1',true));
      const victory=await page.evaluate(()=>soulsTest.result('cemetery','fight2',true));
      assert(victory.gone['journey:anime:souls_cemetery:fight2']);
      await waitMap('cemetery');
      assert.equal(await page.evaluate(()=>soulsTest.open('shrine')),'');
      await waitMap('shrine');
      assert.match(await page.evaluate(()=>soulsTest.open('lands')),/Soul Of Cinder/);
      assert.equal(await page.evaluate(()=>soulsTest.open('yharnam')),'');
      await waitMap('yharnam');
      assert.match(await page.evaluate(()=>soulsTest.tryFight('amelia')),/Father Gascoigne/);
      await page.evaluate(()=>soulsTest.result('yharnam','gascoigne',true));
      await waitMap('yharnam');
      assert.equal(await page.evaluate(()=>soulsTest.tryFight('amelia')),'');
      await page.locator('.modal h2').filter({hasText:/^Vicar Amelia$/}).waitFor();
      await page.locator('.modal #x').click();
      assert.equal(await page.evaluate(()=>soulsTest.open('shrine')),'');
      await waitMap('shrine');
      await page.evaluate(()=>soulsTest.enter('kiln'));
      const failed=await page.evaluate(()=>soulsTest.result('kiln','fight1',false));
      assert.deepEqual(failed.world,{map:'journey:anime:souls_kiln',x:14,y:23,dir:'up'});
      const linked=await page.evaluate(()=>soulsTest.result('kiln','fight1',true));
      assert(linked.gone['journey:anime:souls_kiln:fight1']);
      await waitMap('kiln');
      assert.equal(await page.evaluate(()=>soulsTest.open('shrine')),'');
      await waitMap('shrine');
      assert.equal(await page.evaluate(()=>soulsTest.open('lands')),'');
      await waitMap('lands');
      assert.match(await page.evaluate(()=>soulsTest.open('leyndell')),/two Great Runes/);
      await page.evaluate(()=>soulsExplorer.toggleMap(true));
      await page.locator('.xmap-caption').filter({hasText:/^Lands Between$/}).waitFor();
      await page.locator('.xmap-area-labels').getByText('Caelid',{exact:true}).waitFor();
      assert.match(await page.locator('.xmap-poi-tower i').first().evaluate(el=>getComputedStyle(el).backgroundImage),/\/AnimeVsPlus2\/assets\/sprites\.png|\/assets\/sprites\.png/);
      await page.waitForFunction(()=>!document.querySelector('#toast-root .toast'),null,{timeout:6500});
      await page.screenshot({path:path.join(out,'souls-lands-atlas-'+slug+'.png')});
      await page.evaluate(()=>soulsExplorer.toggleMap(false));
      assert.equal(await page.evaluate(()=>soulsTest.open('stormveil')),'');
      await waitMap('stormveil');
      await page.evaluate(()=>soulsExplorer.toggleMap(true));
      await page.locator('[data-map-mode="world"]').filter({hasText:/^Atlas$/}).click();
      await page.locator('.xmap-caption').filter({hasText:/^Lands Between$/}).waitFor();
      await page.evaluate(()=>soulsExplorer.toggleMap(false));
      await page.screenshot({path:path.join(out,'souls-stormveil-'+slug+'.png')});
      const raid=await page.evaluate(()=>soulsTest.result('stormveil','fight3',true));
      assert.equal(raid.foe,'Godrick the Grafted');
      assert(raid.gone['journey:anime:souls_stormveil:fight3']);
      assert(await page.evaluate(()=>soulsExplorer.objs.some(o=>o.fight==='fight3')),'cleared raid boss stays for rematches');
      assert.equal(await page.evaluate(()=>soulsTest.open('lands')),'');
      await waitMap('lands');
      assert.deepEqual(await page.evaluate(()=>[soulsExplorer.p.x,soulsExplorer.p.y]),[20,33],'raid exit returns beside Stormveil, on the atlas');
      assert.match(await page.evaluate(()=>soulsTest.open('leyndell')),/two Great Runes/);
      assert.equal(await page.evaluate(()=>soulsTest.open('raya')),'');
      await waitMap('raya');
      await page.evaluate(()=>soulsTest.result('raya','fight2',true));
      await waitMap('raya');
      assert.equal(await page.evaluate(()=>soulsTest.open('lands')),'');
      await waitMap('lands');
      assert.equal(await page.evaluate(()=>soulsTest.open('leyndell')),'');
      await waitMap('leyndell');
      await page.evaluate(()=>soulsTest.enter('irithyll'));
      await waitMap('irithyll');
      await page.evaluate(()=>soulsTest.walkField());
      await page.locator('.xdialog .xname').filter({hasText:/^Red Phantom Invasion$/}).waitFor();
      await page.evaluate(()=>soulsTest.skipDialogue());
      await page.locator('.modal h2').filter({hasText:/^Red Phantom Invasion$/}).waitFor();
      await page.locator('.modal #x').click();
      await page.evaluate(()=>soulsTest.enter('cemetery','centered'));
      await waitMap('cemetery');
      assert.equal(await page.evaluate(()=>soulsExplorer.viewMode),'centered');
      assert(await page.evaluate(()=>soulsExplorer.v3.active),'Cemetery draws in 3D');
      await page.screenshot({path:path.join(out,'souls-cemetery-'+slug+'.png')});
      await page.evaluate(()=>{soulsTest.enter('stormveil');soulsTest.startBoss();});
      await page.getByText('Godrick the Grafted',{exact:false}).first().waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(device+': portal, ambush persistence, phantom invasion, Yharnam, atlas, rune gates, checkpoint, rematch and 3D passed.');
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
