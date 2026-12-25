/* The Abyss screens: lobby, random build, walkable room, shop, rest, recruit and loot.
 * Reads AVAbyss and draws. Rules stay in js/abyss.js. The host in js/game.js starts battles
 * and keeps the adventure save aside.
 * Godot: one Abyss scene with a TileMap room, a build card and loot buttons.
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

  function drawMap(canvas) {
    const map = X().roomMap(run);
    const css = getComputedStyle(canvas);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tile = Math.floor(Math.min(w / map.w, h / map.h));
    const ox = Math.floor((w - tile * map.w) / 2), oy = Math.floor((h - tile * map.h) / 2);
    ctx.fillStyle = '#efe6fb';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const t = X().tile(map, x, y);
      ctx.fillStyle = t === X().WALL ? '#2a0f4a' : t === X().ROCK ? '#6d5a8c' : '#fff8e8';
      ctx.fillRect(ox + x * tile + 1, oy + y * tile + 1, tile - 2, tile - 2);
    }
    const mark = (p, fill, text) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(ox + p.x * tile + tile / 2, oy + p.y * tile + tile / 2, tile * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a0f4a';
      ctx.font = `700 ${Math.max(10, tile * 0.42)}px Inter, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, ox + p.x * tile + tile / 2, oy + p.y * tile + tile / 2 + 1);
    };
    mark(map.exit, run.room.resolved ? '#ffe066' : '#d9cfe8', run.room.resolved ? '▲' : '■');
    if (!run.room.used || run.rooms[run.depth] === 'shop') mark(map.feature, '#ff4fa7', kindOf().icon);
    if (!run.room.resolved) for (const f of map.foes) mark(f, '#ff8a3d', '!');
    mark({ x: run.room.x, y: run.room.y }, '#7be0a8', '●');
    canvas._tile = { tile, ox, oy, map };
  }

  function roomScreen() {
    const party = X().partyOf(run);
    const k = kindOf();
    shell(`Room ${run.depth + 1} / ${run.rooms.length}`, `
      <div class="abyss-hud">
        <span>${esc(k.icon)} ${esc(k.name)}</span>
        <span>🪙 ${run.gold}</span>
        <span>${party.map(c => `${esc(c.name.split(' ')[0])} ${hpLine(c)}`).join(' · ')}</span>
      </div>
      <p class="abyss-line">${esc(k.line)} ${run.room.resolved ? 'The way onward is open.' : 'Clear the room, then take the north door.'}</p>
      <canvas id="abyss-map" class="abyss-map" aria-label="Room map"></canvas>`,
      `<button type="button" class="arc-back" id="abyss-act">${run.room.resolved ? 'Onward' : 'Use'}</button>
       <button type="button" class="arc-back" id="abyss-quit">${esc(A().words.abandon)}</button>`);
    const canvas = app().querySelector('#abyss-map');
    const paint = () => drawMap(canvas);
    paint();
    const go = (dx, dy) => {
      const out = X().step(run, dx, dy);
      saveRun();
      handle(out.event);
    };
    canvas.onclick = ev => {
      const box = canvas.getBoundingClientRect(), info = canvas._tile;
      if (!info) return;
      const x = Math.floor((ev.clientX - box.left - info.ox) / info.tile);
      const y = Math.floor((ev.clientY - box.top - info.oy) / info.tile);
      const out = X().walkTo(run, x, y);
      saveRun();
      handle(out.event);
    };
    app().querySelector('#abyss-act').onclick = () => {
      if (run.room.resolved) {
        const map = X().roomMap(run);
        const out = X().walkTo(run, map.exit.x, map.exit.y);
        saveRun(); handle(out.event === 'move' ? 'locked' : out.event);
      } else useFeature();
    };
    app().querySelector('#abyss-quit').onclick = () => leave(true);
    bindKeys(go);
    window.addEventListener('resize', paint);
    canvas._cleanup = () => window.removeEventListener('resize', paint);
  }

  function handle(event) {
    if (event === 'fight') return host.fight(run);
    if (event === 'feature') return useFeature();
    if (event === 'next' || event === 'won' || event === 'locked') return show();
    if (run.phase !== 'room') return show();
    roomScreen();
  }

  function useFeature() {
    const kind = run.rooms[run.depth];
    if (!X().nearFeature(run) && kind !== 'fight' && kind !== 'elite' && kind !== 'boss') {
      host.toast('Walk up to the mark in this room.');
      return roomScreen();
    }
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
    app().querySelector('#abyss-rest-back').onclick = () => show();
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
