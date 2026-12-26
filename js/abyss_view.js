/* The Abyss screens: lobby, random build, floor point map, shop, rest, recruit and loot.
 * Reads AVAbyss and draws. Rules stay in js/abyss.js. The host in js/game.js starts battles
 * and keeps the adventure save aside.
 * Godot: one Abyss scene with a floor point map, a build card and loot buttons.
 */
(function (root) {
  'use strict';
  const KEY = 'animevs_abyss_run_v1';
  const A = () => root.AVData.ABYSS;
  const X = () => root.AVAbyss;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let host = null, run = null, from = 'title', keysOn = null;

  function loadRun() {
    try { return X().restore(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return null; }
  }
  function saveRun() {
    try {
      if (!run || run.phase === 'over' || run.phase === 'won') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, JSON.stringify(run));
    } catch (e) { /* storage unavailable */ }
  }
  function clearRun() { run = null; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  const app = () => document.getElementById('app');
  const spriteOf = c => host.sprite(c);
  const kindOf = () => A().kinds[run.rooms[run.depth]];

  function hpLine(c) {
    const max = root.AVEngine.charStats(c).maxHp;
    const hp = c.hp == null ? max : c.hp;
    return `${hp}/${max}`;
  }
  function gearLine(c) {
    const g = c.gear || {};
    return `🎖️ ${esc(g.title || '—')} · 🦾 ${esc(g.arm || '—')} · 🧬 ${esc(g.pet || '—')}`;
  }
  function fighterCard(c, pick) {
    return `<button type="button" class="arc-press abyss-fighter${pick ? '' : ' still'}" ${pick ? `data-pick="${esc(c.id)}"` : 'disabled'}>
      <span class="abyss-face">${host.icon(spriteOf(c), 42)}</span>
      <span><b>${esc(c.name)}</b><small>Lv ${c.level} · ${esc(c.cls)} · ${esc(root.AVData.universeName(c.universe))}</small>
      <small>${gearLine(c)}</small><small>HP ${hpLine(c)}</small></span></button>`;
  }

  function shell(title, body, foot) {
    host.stopWorld();
    app().innerHTML = `<main class="setup-shell abyss-shell">
      <header class="arc-head"><button type="button" class="arc-back" id="back">← Title</button><h1>${esc(title)}</h1></header>
      <div class="abyss-body">${body}</div>
      <footer class="abyss-foot">${foot || ''}</footer>
    </main>`;
    app().querySelector('#back')?.addEventListener('click', () => leave(false));
  }

  function lobby() {
    const saved = loadRun();
    shell(A().words.title, `
      <section class="arc-press abyss-hero">
        <p>${esc(A().words.blurb)}</p>
        <p class="small">${A().rooms} rooms. The first is a fight and the last is a boss. Shops, rest rooms, recruits and caches sit between them.</p>
        ${saved ? `<p class="small"><b>Saved descent:</b> room ${saved.depth + 1} of ${saved.rooms.length}${saved.phase === 'build' ? ' · choosing a build' : ''}.</p>` : ''}
      </section>`,
      `${saved ? `<button type="button" class="arc-go" id="abyss-cont">${esc(A().words.continue)}</button>` : ''}
       <button type="button" class="${saved ? 'arc-back' : 'arc-go'}" id="abyss-new">${esc(A().words.fresh)}</button>`);
    app().querySelector('#abyss-new').onclick = () => {
      if (!saved) { run = X().newRun(); saveRun(); show(); return; }
      shell(A().words.title, `<section class="arc-press abyss-hero"><p>${esc(A().words.replace)}</p></section>`,
        `<button type="button" class="arc-back" id="abyss-keep">Keep run</button>
         <button type="button" class="arc-go" id="abyss-replace">New descent</button>`);
      app().querySelector('#abyss-keep').onclick = () => lobby();
      app().querySelector('#abyss-replace').onclick = () => { run = X().newRun(); saveRun(); show(); };
    };
    const cont = app().querySelector('#abyss-cont');
    if (cont) cont.onclick = () => { run = saved; show(); };
  }

  function buildScreen() {
    const hero = run.fighters[0];
    shell('Your build', `
      <section class="arc-press abyss-hero">${fighterCard(hero)}
        <p class="small">This fighter is rolled for the run. Loot later replaces the title, arm or summon, or upgrades a stat.</p>
        <p class="small">Rerolls left: <b>${run.rerolls}</b></p>
      </section>`,
      `<button type="button" class="arc-back" id="abyss-reroll" ${run.rerolls ? '' : 'disabled'}>${esc(A().words.reroll)}</button>
       <button type="button" class="arc-go" id="abyss-go">${esc(A().words.descend)}</button>`);
    app().querySelector('#abyss-reroll').onclick = () => { X().reroll(run); saveRun(); buildScreen(); };
    app().querySelector('#abyss-go').onclick = () => { X().begin(run); saveRun(); show(); };
  }

  function floorState(i) {
    if (i < run.depth || (i === run.depth && run.room.resolved)) return 'hit';
    if (i === run.depth) return 'now';
    if (i === run.depth + 1 && run.room.resolved) return 'next';
    return 'ahead';
  }

  function floorSpot(i, n, wide) {
    const t = n < 2 ? 0 : i / (n - 1);
    if (wide) return { x: +(10 + t * 80).toFixed(2), y: i % 2 ? 68 : 32 };
    return { x: i % 2 ? 72 : 28, y: +(11 + t * 76).toFixed(2) };
  }

  function trailSvg(wide) {
    const n = run.rooms.length;
    const pts = run.rooms.map((_, i) => {
      const p = floorSpot(i, n, wide);
      return `${p.x},${p.y}`;
    });
    const hitUntil = run.room.resolved ? run.depth : run.depth - 1;
    const hit = pts.slice(0, Math.max(0, hitUntil + 1));
    return `<svg class="abyss-trail ${wide ? 'is-wide' : 'is-tall'}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline class="abyss-trail-line" points="${pts.join(' ')}"></polyline>
      ${hit.length > 1 ? `<polyline class="abyss-trail-hit" points="${hit.join(' ')}"></polyline>` : ''}
    </svg>`;
  }

  function pointMap() {
    const n = run.rooms.length;
    const hero = X().partyOf(run)[0];
    const face = hero ? host.icon(spriteOf(hero), 28) : '';
    const stand = run.room.resolved && run.depth < n - 1 ? run.depth + 1 : run.depth;
    const points = run.rooms.map((kind, i) => {
      const info = A().kinds[kind], state = floorState(i);
      const open = state === 'now' || state === 'next';
      const tall = floorSpot(i, n, false), wide = floorSpot(i, n, true);
      const mark = i === stand && face ? face : (state === 'hit' ? '✓' : info.icon);
      const call = i === stand
        ? `<em>${esc(state === 'next' ? A().words.go : A().words.here)} · ${esc(info.name)}</em>`
        : (kind === 'boss' ? `<em>${esc(A().words.bottom)}</em>` : '');
      const name = `<small>${esc(info.name)}</small>`;
      return `<button type="button" class="abyss-point is-${state}${kind === 'boss' ? ' is-boss' : ''}${tall.x < 50 ? ' is-left' : ''}${wide.y < 50 ? ' is-high' : ''}" data-floor="${i}" data-kind="${esc(kind)}"
        style="--px:${tall.x};--py:${tall.y};--lx:${wide.x};--ly:${wide.y}"
        ${open ? '' : 'disabled'} aria-current="${i === stand ? 'step' : 'false'}"
        aria-label="Floor ${i + 1}, ${state === 'ahead' ? 'not hit yet' : esc(info.name)}">
        <i aria-hidden="true">${mark}</i>
        <b>${i + 1}</b>
        ${name}
        ${call}
      </button>`;
    }).join('');
    return `<div class="abyss-map" id="abyss-map" aria-label="Floor map">
      ${trailSvg(false)}${trailSvg(true)}
      <p class="abyss-mouth">${esc(A().words.mouth)}</p>
      <p class="abyss-pit">${esc(A().words.bottom)}</p>
      ${points}
    </div>`;
  }

  function roomScreen() {
    const party = X().partyOf(run);
    const ready = run.room.resolved;
    const at = ready && run.depth < run.rooms.length - 1 ? run.depth + 1 : run.depth;
    const k = A().kinds[run.rooms[at]];
    shell(`Floor ${at + 1} / ${run.rooms.length}`, `
      <div class="abyss-hud">
        <span>${esc(k.icon)} ${esc(k.name)}</span>
        <span>🪙 ${run.gold}</span>
        <span>${party.map(c => `${esc(c.name.split(' ')[0])} ${hpLine(c)}`).join(' · ')}</span>
      </div>
      <p class="abyss-line">${ready ? `Floor ${run.depth + 1} is hit. Tap floor ${at + 1}.` : `Hit this floor. ${esc(k.line)}`}</p>
      ${pointMap()}`,
      `<button type="button" class="arc-go" id="abyss-act">${ready ? 'Next floor' : 'Hit floor'}</button>
       <button type="button" class="arc-back" id="abyss-quit">${esc(A().words.abandon)}</button>`);
    const hit = i => {
      if (i === run.depth && !run.room.resolved) return useFeature();
      if (run.room.resolved && (i === run.depth || i === run.depth + 1)) {
        X().tryExit(run);
        saveRun();
        return show();
      }
    };
    app().querySelector('#abyss-act').onclick = () => hit(ready && run.depth < run.rooms.length - 1 ? run.depth + 1 : run.depth);
    app().querySelectorAll('[data-floor]').forEach(b => b.onclick = () => hit(+b.dataset.floor));
    app().querySelector('#abyss-quit').onclick = () => leave(true);
  }

  function useFeature() {
    const kind = run.rooms[run.depth];
    if ((kind === 'fight' || kind === 'elite' || kind === 'boss') && !run.room.resolved) return host.fight(run);
    if (kind === 'shop') return shopScreen();
    if (kind === 'rest') return restScreen();
    if (kind === 'recruit') return recruitScreen();
    if (kind === 'loot') { X().takeCache(run); saveRun(); return show(); }
    roomScreen();
  }

  function pickFighter(then) {
    const party = X().partyOf(run);
    if (party.length === 1) return then(party[0].id);
    shell('Who takes it?', `<div class="abyss-list">${party.map(c => fighterCard(c, true)).join('')}</div>`,
      `<button type="button" class="arc-back" id="abyss-cancel">Back</button>`);
    app().querySelector('#abyss-cancel').onclick = () => show();
    app().querySelectorAll('[data-pick]').forEach(b => b.onclick = () => then(b.dataset.pick));
  }

  function lootScreen() {
    shell('Loot', `<p class="abyss-line">Take one piece. It replaces what that fighter already carries.</p>
      <div class="abyss-list">${(run.offers || []).map((o, i) => `<button type="button" class="arc-press abyss-offer" data-offer="${i}">
        <b>${o.kind === 'upgrade' ? `Upgrade · +${o.amount} ${esc(o.stat.toUpperCase())}` : `${o.kind === 'pet' ? 'Summon' : o.kind === 'arm' ? 'Arm' : 'Title'} · ${esc(o.name)}`}</b>
        <small>${o.kind === 'upgrade' ? 'Adds to one fighter.' : 'Replaces the current one.'}</small></button>`).join('')}</div>`,
      `<button type="button" class="arc-back" id="abyss-skip">Leave it</button>`);
    app().querySelector('#abyss-skip').onclick = () => { X().skipLoot(run); saveRun(); show(); };
    app().querySelectorAll('[data-offer]').forEach(b => b.onclick = () => {
      const offer = run.offers[+b.dataset.offer];
      pickFighter(id => { X().applyOffer(run, id, offer); saveRun(); show(); });
    });
  }

  function shopScreen() {
    const stock = X().openShop(run);
    saveRun();
    shell('Shop', `<p class="abyss-line">🪙 ${run.gold} gold. Buying gear replaces what a fighter wears.</p>
      <div class="abyss-list">${stock.map(item => `<button type="button" class="arc-press abyss-offer" data-buy="${esc(item.id)}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        <b>${esc(item.kind === 'heal' || item.kind === 'upgrade' ? item.name : item.name)}</b>
        <small>${esc(item.line)} · ${item.price} gold${item.sold ? ' · sold' : ''}</small></button>`).join('')}</div>`,
      `<button type="button" class="arc-go" id="abyss-leave-shop">Leave shop</button>`);
    app().querySelector('#abyss-leave-shop').onclick = () => { X().leaveShop(run); saveRun(); show(); };
    app().querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
      const item = stock.find(x => x.id === b.dataset.buy);
      const pay = id => { const r = X().buy(run, item.id, id); if (!r.ok) host.toast(r.why); saveRun(); shopScreen(); };
      if (item.kind === 'heal') pay(run.heroId);
      else pickFighter(pay);
    });
  }

  function restScreen() {
    shell('Rest', `<section class="arc-press abyss-hero"><p>${run.room.used ? 'You already rested here.' : 'The party can recover here once.'}</p>
      <div class="abyss-list">${X().partyOf(run).map(c => fighterCard(c)).join('')}</div></section>`,
      `${run.room.used ? '' : '<button type="button" class="arc-go" id="abyss-rest">Rest</button>'}
       <button type="button" class="arc-back" id="abyss-rest-back">Back to the room</button>`);
    app().querySelector('#abyss-rest-back').onclick = () => show(); // back to the floor map
    const rest = app().querySelector('#abyss-rest');
    if (rest) rest.onclick = () => { X().useRest(run); saveRun(); show(); };
  }

  function recruitScreen() {
    const offer = X().offerRecruit(run);
    saveRun();
    const full = run.party.length >= A().partyMax;
    shell('Recruit', `<section class="arc-press abyss-hero">${fighterCard(offer.fighter)}
      <p class="small">${full ? 'The party is full. Choose who steps aside.' : 'They will join the party.'}</p></section>
      ${full ? `<div class="abyss-list">${X().partyOf(run).map(c => fighterCard(c, true)).join('')}</div>` : ''}`,
      `${full ? '' : '<button type="button" class="arc-go" id="abyss-join">Recruit</button>'}
       <button type="button" class="arc-back" id="abyss-skip-ally">Leave them</button>`);
    app().querySelector('#abyss-skip-ally').onclick = () => { X().skipRecruit(run); saveRun(); show(); };
    const join = app().querySelector('#abyss-join');
    if (join) join.onclick = () => { X().takeRecruit(run); saveRun(); show(); };
    app().querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { X().takeRecruit(run, b.dataset.pick); saveRun(); show(); });
  }

  function endScreen(won) {
    shell(won ? 'Descent cleared' : 'The run ended', `
      <section class="arc-press abyss-hero">
        <p>${won ? 'You reached the bottom of this Abyss.' : 'The party fell. This descent is over.'}</p>
        <p class="small">Rooms cleared: ${won ? run.rooms.length : run.cleared} · Gold left: ${run.gold}</p>
        <div class="abyss-list">${X().partyOf(run).map(c => fighterCard(c)).join('')}</div>
      </section>`,
      `<button type="button" class="arc-go" id="abyss-again">${esc(A().words.fresh)}</button>
       <button type="button" class="arc-back" id="abyss-done">${esc(A().words.leave)}</button>`);
    clearRun();
    app().querySelector('#abyss-again').onclick = () => { run = X().newRun(); saveRun(); show(); };
    app().querySelector('#abyss-done').onclick = () => leave(false);
    app().querySelector('#back').onclick = () => leave(false);
  }

  function show() {
    unbindKeys();
    if (!run) return lobby();
    if (run.phase === 'build') return buildScreen();
    if (run.phase === 'loot') return lootScreen();
    if (run.phase === 'won') return endScreen(true);
    if (run.phase === 'over') return endScreen(false);
    return roomScreen();
  }

  function bindKeys(go) {
    unbindKeys();
    keysOn = e => {
      const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
      if (!way || !run || run.phase !== 'room') return;
      e.preventDefault();
      go(way[0], way[1]);
    };
    window.addEventListener('keydown', keysOn);
  }
  function unbindKeys() { if (keysOn) window.removeEventListener('keydown', keysOn); keysOn = null; }

  function leave(abandon) {
    unbindKeys();
    if (abandon) clearRun();
    else saveRun();
    const back = from;
    run = null;
    host.leave(back);
  }

  function open(opts) {
    host = opts.host;
    from = opts.from || 'title';
    run = null;
    const saved = loadRun();
    if (saved) lobby();
    else { run = X().newRun(); saveRun(); show(); }
  }

  /** Called by the host after an Abyss battle. */
  function afterBattle(win, snapshot) {
    if (!run) run = loadRun();
    if (!run) return lobby();
    X().finishFight(run, win, snapshot);
    saveRun();
    show();
  }

  function current() { return run; }

  root.AVAbyssView = { open, afterBattle, current, loadRun, KEY };
})(typeof window !== 'undefined' ? window : globalThis);
