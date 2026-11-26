const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const PATCH = path.join(__dirname, 'patched'), OUT = path.resolve(__dirname, '../../docs/noanime');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.route('**/*', r => { const u = new URL(r.request().url()); const f = path.join(PATCH, u.pathname.replace(/^\//, ''));
    if (u.pathname !== '/' && fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f, contentType: f.endsWith('.js') ? 'text/javascript' : undefined }); return r.continue(); });
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(1800);
  await p.click('text=New Game'); await p.waitForTimeout(400); await p.click('#premade-path'); await p.waitForTimeout(1200);
  await p.click('text=The Last Ramparts'); await p.waitForTimeout(800);
  await p.fill('#q', 'Kael'); await p.waitForTimeout(800);
  await p.click('#go'); await p.waitForTimeout(3500);
  console.log(await p.evaluate(() => window.render_game_to_text()));
  await p.evaluate(() => {
    const D = window.__dbg, S = D.S, E = D.E;
    for (const n of ['Captain Isra Dane', 'Sister Ilsa of the Lantern House']) { const ch = E.charFromCard(E.findCard(n), { level: 12 }); S.roster.push(ch); S.party.push(ch.id); }
    S.roster.forEach(c => c.level = 12);
    const g = n => D.grantGear('titles', n); g('Ardwyrm-Named'); g('Many-Bodied'); D.grantGear('arms', "Ledger's Verdict"); D.grantGear('arms', 'Steppe-Breaker Wave'); D.grantGear('pets', 'First Husk-Shard');
    const hero = D.partyChars()[0]; const nh = E.charFromCard(E.findCard('Kael Varro'), { level: 12, isHero: true }); Object.assign(hero, { moves: nh.moves, equipped: nh.equipped, level: 12 }); hero.gear = { title: 'Ardwyrm-Named', arm: "Ledger's Verdict", pet: 'First Husk-Shard' };
  });
  await p.evaluate(() => window.__dbg.hub('gear')); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const mock = { 'Stock': [null], "Ledger's Verdict": [52, 80, false], 'Steppe-Breaker Wave': [71, 80, false] };
    for (const [name, [c, max, match]] of Object.entries(mock)) {
      const el = [...document.querySelectorAll('#tab b, #tab strong')].find(x => x.textContent.trim().endsWith(name)); if (!el) { console.log('miss', name); continue; }
      const host = el.parentElement;
      const d = document.createElement('div'); d.style.cssText = 'margin-top:6px;font-size:12px;color:#c9c3ff';
      d.innerHTML = c == null ? '✦ Clarity: never wears (starter gear)' :
        `<div style="display:flex;justify-content:space-between"><span>✦ Clarity ${c} / ${max}</span><span style="opacity:.75">${match ? 'Art match · −2 per use' : 'Foreign Art · −4 per use'}</span></div>
         <div style="height:6px;border-radius:3px;background:#2a2850;margin-top:3px"><i style="display:block;height:100%;width:${100 * c / max}%;border-radius:3px;background:linear-gradient(90deg,#8b7bff,#c6b8ff)"></i></div>`;
      host.appendChild(d);
    }
    const t = [...document.querySelectorAll('#tab h2, #tab h3')].find(x => /ARMS/i.test(x.textContent)); if (t) t.insertAdjacentHTML('afterend', '<div style="font-size:11px;color:#ffcf6b;margin:2px 0 6px">MOCKUP · Clarity (durability) is proposed, not built</div>');
  });
  await p.screenshot({ path: path.join(OUT, 'g_gear.png'), fullPage: false });
  await p.evaluate(() => window.__dbg.hub('party')); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(OUT, 'f_party.png') });
  await p.evaluate(() => { const D = window.__dbg, E = D.E;
    const foes = ['Riftbound Warblade', 'Silk Fiend', 'Grudgeborn Heir'].map(n => E.makeEnemy({ card: n }, 13, {}));
    D.startBattle({ type: 'wild' }, { title: '💥 Ambush · Riftspawn on the Ramparts', enemies: foes, level: 13, flee: true }); });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: path.join(OUT, 'h_battle.png') });
  console.log(await p.evaluate(() => window.render_game_to_text()));
  await b.close();
})();
