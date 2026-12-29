const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: {width:390,height:844}, isMobile:true, hasTouch:true });
    const errors = [];
    page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `
        window.setupParty = () => {
          E.seed(23);
          const hero = E.createCharacter({name:'Hero',cls:'SWORDSMAN',element:'FIRE',level:35,isHero:true});
          const ally = E.createCharacter({name:'Nara',cls:'FIGHTER',element:'ICE',level:35});
          S = newState(hero); S.roster.push(ally); S.party.push(ally.id);
          S.moveArms.push(moveArm(E.generateEnhancer('STANCE',10,[])));
          S.gold = 9500; S.ws.gems = 500; S.wins = 2; S.settings.cutscenes='off';
          S.world = {map:'town:0', ...WD.getMap('town:0').spawn, dir:'up'};
          PRO.mark(S); save();
        };
        window.merchant = type => openMerchant(type,0,{name:type==='outfitter'?'Outfitters':'Market',key:'npc_shopkeeper'},VIEW);
        window.savedParty = () => load();
        window.emptyWallet = () => { S.gold = 0; save(); };
        titleScreen();})();`);
      return route.fulfill({contentType:'text/javascript',body});
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
    const click = s => page.locator(s).first().click();
    const state = () => page.evaluate(() => savedParty());
    const shot = async n => {
      if (!process.env.SHOTS) return;
      await page.waitForTimeout(450);
      await page.screenshot({path:path.join(process.env.SHOTS,n+'.png')});
    };
    const resume = async () => {
      await page.reload({waitUntil:'domcontentloaded'});
      await click('[data-m="cont"]'); await click('#create-path');
      await page.waitForSelector('.xmenu');
    };
    await page.evaluate(() => setupParty());
    await resume();
    await click('.xset');
    await click('[data-pick="auto"] [data-value="true"]');
    assert.equal((await state()).settings.auto,true);
    await shot('Quick');
    await resume();
    await click('.xset');
    assert.equal(await page.locator('[data-pick="auto"] .is-on').getAttribute('data-value'),'true');
    await click('[data-pick="auto"] [data-value="false"]');
    assert.equal((await state()).settings.auto,false);
    await click('.xset');
    for (const type of ['outfitter','general']) {
      await page.evaluate(t => merchant(t), type);
      for (let i=0;i<2;i++) {
        const buy = page.locator(type==='general'?'[data-buy="3"]':'[data-buy]:enabled').first();
        const price = Number((await buy.innerText()).replace(/\D/g,''));
        const before = (await state()).gold;
        await buy.click();
        const gold = (await state()).gold;
        assert.equal(gold,before-price);
        for (const loc of ['.shop-head','.xgold']) assert.equal(Number((await page.locator(loc+' [data-wallet="gold"]').textContent()).replace(/,/g,'')),gold);
        if (type==='outfitter') await shot('Purchase'+i);
      }
      await click('#x');
    }
    await page.evaluate(() => merchant('wizard'));
    await click('[data-buy="2"]');
    assert.equal((await state()).ws.gems,430);
    assert.deepEqual(await page.locator('[data-wallet="gems"]').allTextContents(), ['430','430']);
    await click('#x');
    await page.evaluate(() => { emptyWallet(); merchant('general'); });
    assert.equal(await page.locator('[data-buy]:enabled').count(),0);
    await page.locator('[data-buy="3"]').dispatchEvent('click');
    assert.equal((await state()).gold,0);
    await click('#x');
    await click('.xmenu'); await click('[data-tab="party"]');
    assert.deepEqual(await page.locator('[data-tab]').evaluateAll(ns=>ns.map(n=>n.dataset.tab)),['map','party','bag','quests','codex']);
    await shot('Roster');
    await click('[data-open-char]');
    await click('[data-manage-move="special"]');
    assert(await page.locator('[data-sub="moves-slot|special"].sel').count());
    await click('[data-sub="partyView|detail"]');
    await click('.party-back');
    await page.locator('[data-open-char]').nth(1).click();
    await shot('Member');
    await click('[data-manage-move="basic"]');
    await shot('Learned');
    const equip = page.locator('[data-equip]').first();
    const id = await equip.getAttribute('data-equip');
    await equip.click();
    assert.equal((await state()).roster[1].equipped.basic,id);
    await click('[data-sub="partyView|detail"]');
    await shot('AfterSwap');
    await click('#sprite-pick');
    await click('[data-smode="class"]');
    await page.selectOption('#fs-aura','#4ab0ff');
    await shot('Sprite');
    await click('#fs-save');
    assert.equal((await state()).roster[1].spriteMode,'class');
    assert.equal((await state()).roster[1].fightStyle.aura,'#4ab0ff');
    await click('#party-gear');
    await shot('Gear');
    await click('[data-sub="gear|arms"]');
    await shot('Arms');
    await click('[data-eq]');
    assert.equal((await state()).roster[1].gear.arm,(await state()).moveArms[0].id);
    await click('[data-arm-kind="protections"]');
    await click('[data-sub="gear|loadout"]');
    await click('[data-sub="partyView|detail"]');
    await click('[data-tab="map"]');
    await shot('Map');
    for (const mode of ['world','region','local']) {
      await click('[data-map-mode="'+mode+'"]');
      assert.equal(await page.locator('[data-map-mode="'+mode+'"]').getAttribute('aria-pressed'),'true');
    }
    await click('[data-map-zoom="in"]');
    await click('[data-map-zoom="me"]');
    await page.setViewportSize({width:844,height:390});
    await shot('MapWide');
    await click('.xmap-close');
    await click('#party-gear');
    await shot('GearWide');
    await click('[data-sub="partyView|detail"]');
    assert.match(await page.locator('.ccard .head').innerText(),/Nara/i);
    await shot('MemberWide');
    await click('#sprite-pick');
    await shot('SpriteWide');
    await click('#fs-cancel');
    for (const slot of ['ultimate','enhancer']) {
      await click('[data-manage-move="'+slot+'"]');
      assert(await page.locator('[data-sub="moves-slot|'+slot+'"].sel').count());
      await click('[data-sub="partyView|detail"]');
    }
    await click('[data-tab="map"]');
    await page.waitForSelector('.xmap.is-open');
    await shot('WorldMap');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.xmap.is-open',{state:'hidden'});
    await click('[data-back]'); await click('.xset'); await shot('QuickWide');
    assert.deepEqual(errors,[]);
    console.log('Party, Map, Quick Options and merchant checks passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
