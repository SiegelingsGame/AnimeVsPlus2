/* The Abyss screens: lobby, random build, floor point map, shop, rest, recruit and loot.
 * Reads AVAbyss and draws. Rules stay in js/abyss.js. The host in js/game.js starts battles
 * and keeps the adventure save aside.
 * Godot: one Abyss scene with a floor point map, a build card and loot buttons.
 */
(function (root) {
  'use strict';
  // No identity provider today. A future stable profile ID scopes both slots.
  function owner() {
    const id = root.AVAbyssProfileId?.();
    return id == null ? 'local' : 'profile:' + id;
  }
  const slot = id => id === 'local' ? '' : ':' + encodeURIComponent(id);
  const runKey = id => 'animevs_abyss_run_v1' + slot(id);
  const metaKey = id => 'animevs_abyss_meta_v1' + slot(id);
  let sessionOwner;
  function wallet(id = sessionOwner) {
    let raw;
    try { raw = localStorage.getItem(metaKey(id)); }
    catch { return X().profile(id); }
    if (!raw) return X().profile(id);
    const data = JSON.parse(raw);
    if (data.v !== 1 || data.owner !== id) throw Error('Unknown Abyss profile');
    return data;
  }
  function persist(meta) {
    localStorage.setItem(metaKey(meta.owner), JSON.stringify(meta));
  }
  const A = () => root.AVData.ABYSS;
  const X = () => root.AVAbyss;
  const D = () => root.AVData;
  const E = () => root.AVEngine;
  const T = () => root.AVTraits;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let host = null, run = null, from = 'title', keysOn = null, escOn = null, rafId = 0, bgRafId = 0, resizeOn = null, bgResizeOn = null, scout = null, rerollFlash = 0, openTray = null, partySel = null, guideTab = 'stops';
  let mapZoom = 'close', lastCamSpot = null, lastCamSeed = null, lastRevealedZone = null, scrollRaf = 0;

  function stopAnim() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
    if (resizeOn) { window.removeEventListener('resize', resizeOn); resizeOn = null; }
  }
  function stopBgAnim() {
    if (bgRafId) { cancelAnimationFrame(bgRafId); bgRafId = 0; }
    if (bgResizeOn) { window.removeEventListener('resize', bgResizeOn); bgResizeOn = null; }
  }
  function unbindEsc() { if (escOn) { window.removeEventListener('keydown', escOn, true); escOn = null; } }

  function loadRun() {
    try {
      const id = owner();
      const saved = X().restore(JSON.parse(localStorage.getItem(runKey(id)) || 'null'));
      if (saved) {
        const meta = wallet(id);
        if (saved.earned > meta.earned) { X().bank(meta, saved); persist(meta); }
      }
      return saved;
    } catch (e) { return null; }
  }
  function saveRun() {
    try {
      if (!run || run.phase === 'over' || run.phase === 'won') localStorage.removeItem(runKey(sessionOwner));
      else {
        localStorage.setItem(runKey(sessionOwner), JSON.stringify(run));
        const meta = wallet();
        if (run.earned > meta.earned) { X().bank(meta, run); persist(meta); }
      }
    } catch (e) { /* storage unavailable */ }
  }
  function clearRun() { run = null; try { localStorage.removeItem(runKey(sessionOwner)); } catch (e) { /* ignore */ } }

  const app = () => document.getElementById('app');
  const spriteOf = c => host.sprite(c);
  const kindOf = () => A().kinds[run.rooms[run.depth]];

  function hpInfo(c) {
    const max = Math.max(1, root.AVEngine.charStats(c).maxHp);
    const hp = c.hp == null ? max : Math.max(0, c.hp);
    return { hp, max, pct: Math.round((hp / max) * 100) };
  }
  function hpLine(c) { const h = hpInfo(c); return `${h.hp}/${h.max}`; }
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

  function activeParty() {
    if (!run) return [];
    if (run.phase === 'build' && Array.isArray(run.choices) && run.choices.length) {
      const idx = Math.max(0, Math.min(run.choices.length - 1, run.picked || 0));
      return [run.choices[idx]];
    }
    return X().partyOf(run);
  }
  function partyHealthPct(party) {
    if (!party.length) return 100;
    let cur = 0, max = 0;
    for (const c of party) { const h = hpInfo(c); cur += h.hp; max += h.max; }
    return max ? Math.max(0, Math.min(100, Math.round((cur / max) * 100))) : 100;
  }

  function menuTrayHtml() {
    const prefs = host.settings ? host.settings() : { speed: 1, auto: false, effects: 'full', showFoeCards: false };
    const snd = host.soundState ? host.soundState() : { mode: 'all', icon: '🔊', label: 'Music & sound on', song: null };
    const sndSub = snd.mode === 'all' ? 'Music & SFX' : snd.mode === 'sfx' ? 'SFX only' : 'Muted';
    const spdSub = prefs.speed >= 4 ? '4× Turbo' : prefs.speed === 2 ? '2× Fast' : '1× Normal';
    const fxSub = prefs.effects === 'reduced' ? 'Reduced' : 'Full';
    const foeSub = prefs.showFoeCards === true ? 'Shown' : 'Hidden';
    const autoOn = !!prefs.auto;
    return `
      <div class="abyss-tray-head">
        <h3>Abyss Menu</h3>
        <button type="button" class="abyss-tray-x" data-tray-close aria-label="Close menu">✕</button>
      </div>
      <div class="abyss-menu-grid">
        <button type="button" class="abyss-mbtn${snd.mode !== 'off' ? ' on' : ''}" id="abyss-opt-sound">
          <i aria-hidden="true">${esc(snd.icon)}</i><b>Sound</b><small>${esc(sndSub)}</small>
        </button>
        <button type="button" class="abyss-mbtn" id="abyss-opt-music">
          <i aria-hidden="true">📻</i><b>Music</b><small>${esc(snd.song || 'Boombox')}</small>
        </button>
        <button type="button" class="abyss-mbtn${prefs.speed > 1 ? ' on' : ''}" id="abyss-opt-speed">
          <i aria-hidden="true">⏩</i><b>Speed</b><small>${esc(spdSub)}</small>
        </button>
        <button type="button" class="abyss-mbtn${autoOn ? ' on' : ''}" id="abyss-opt-auto">
          <i aria-hidden="true">🤖</i><b>Auto</b><small>${autoOn ? 'On' : 'Manual'}</small>
        </button>
        <button type="button" class="abyss-mbtn${prefs.effects === 'reduced' ? ' on' : ''}" id="abyss-opt-fx">
          <i aria-hidden="true">✨</i><b>Effects</b><small>${esc(fxSub)}</small>
        </button>
        <button type="button" class="abyss-mbtn${prefs.showFoeCards === true ? ' on' : ''}" id="abyss-opt-foes">
          <i aria-hidden="true">🃏</i><b>Foe Cards</b><small>${esc(foeSub)}</small>
        </button>
      </div>
      <div class="abyss-menu-foot">
        <button type="button" class="abyss-mbtn" id="abyss-opt-guide">
          <i aria-hidden="true">📖</i><b>Abyss Guide</b><small>Stops &amp; rules</small>
        </button>
        <button type="button" class="abyss-mbtn" id="abyss-quit-title">
          <i aria-hidden="true">🚪</i><b>${from === 'arcade' ? 'Arcade' : 'Title Screen'}</b><small>Saves your run</small>
        </button>
        ${run && run.phase !== 'build' && run.phase !== 'won' && run.phase !== 'over'
          ? `<button type="button" class="abyss-mbtn danger abyss-mbtn-wide" id="abyss-quit"><i aria-hidden="true">🏳️</i><b>${esc(A().words.abandon || 'Quit run')}</b><small>Abandon descent &amp; restart</small></button>`
          : ''}
      </div>`;
  }

  function guideTrayHtml() {
    const G = A().guide || {};
    const order = G.stopsOrder || Object.keys(A().kinds || {});
    const rules = G.rules || [];
    const zones = A().zones || [];
    const stopsBody = `<div class="abyss-g-stops" role="list" aria-label="Possible Abyss stops">
      ${order.map(key => {
        const k = A().kinds[key];
        if (!k) return '';
        return `<div class="abyss-g-stop" data-kind="${esc(key)}" role="listitem">
          <span class="abyss-g-ico">${host.icon(k.sprite || 'cls_SWORDSMAN', 26)}</span>
          <div class="abyss-g-copy">
            <div class="abyss-g-top">
              <strong>${esc(k.name)}</strong>
              ${k.short && k.short !== k.name ? `<span class="abyss-g-tag">${esc(k.short)}</span>` : ''}
            </div>
            <p>${esc(k.guide || k.line)}</p>
          </div>
        </div>`;
      }).join('')}
    </div>`;
    const rulesBody = `<div class="abyss-g-rules">
      ${rules.map(r => `<div class="abyss-g-rule">
        <i aria-hidden="true">${esc(r.icon)}</i>
        <div><strong>${esc(r.title)}</strong><p>${esc(r.text)}</p></div>
      </div>`).join('')}
      <div class="abyss-g-zones" aria-label="Abyss strata">
        ${zones.map(z => `<div class="abyss-g-zone is-${esc(z.id)}">
          <small>FLOORS ${z.from + 1}–${z.to + 1}</small>
          <b>${esc(z.name)}</b>
          <span>${esc(z.desc || '')}</span>
        </div>`).join('')}
      </div>
    </div>`;
    return `
      <div class="abyss-tray-head">
        <button type="button" class="abyss-g-back" id="abyss-guide-back">← Menu</button>
        <h3>Abyss Guide</h3>
        <button type="button" class="abyss-tray-x" data-tray-close aria-label="Close guide">✕</button>
      </div>
      <div class="abyss-g-tabs" role="tablist" aria-label="Guide sections">
        <button type="button" class="abyss-g-tab${guideTab === 'stops' ? ' is-on' : ''}" data-guide-tab="stops" role="tab" aria-selected="${guideTab === 'stops'}">🗺️ Possible Stops</button>
        <button type="button" class="abyss-g-tab${guideTab === 'rules' ? ' is-on' : ''}" data-guide-tab="rules" role="tab" aria-selected="${guideTab === 'rules'}">📜 How It Works</button>
      </div>
      <div class="abyss-g-body">${guideTab === 'rules' ? rulesBody : stopsBody}</div>
      <div class="abyss-g-foot">
        <button type="button" class="abyss-g-battle" id="abyss-battle-rules">⚔️ Battle Rules</button>
      </div>`;
  }

  function partyTrayHtml() {
    const party = activeParty();
    const sp = A().sprites || {};
    const draftNote = run?.phase === 'build' ? 'Draft preview' : `Floor ${(run?.depth || 0) + 1}/${run?.rooms?.length || A().rooms}`;
    if (!party.length) {
      return `<div class="abyss-tray-head"><h3>Your Party</h3><button type="button" class="abyss-tray-x" data-tray-close aria-label="Close party">✕</button></div><p class="small">No fighters yet.</p>`;
    }
    const sel = party.find(c => c.id === partySel) || party[0];
    partySel = sel.id;
    const h = hpInfo(sel);
    const hpTone = h.pct <= 30 ? 'low' : h.pct <= 65 ? 'mid' : 'hi';
    const st = E().charStats(sel);
    const clsInfo = D().CLASSES?.[sel.cls] || {};
    const elInfo = D().ELEMENTS?.[sel.element] || {};
    const elCol = elInfo.color || '#ff4fa7';
    const uTrait = T()?.TRAITS?.[sel.universe] || null;
    const tSum = formatTitleSummary(E().findTitle(sel.gear?.title));
    const aSum = formatArmSummary(E().findArm(sel.gear?.arm));
    const pSum = formatPetSummary(E().findPet(sel.gear?.pet));
    const moves = [
      ['Basic', E().equippedMove(sel, 'basic')],
      ['Special', E().equippedMove(sel, 'special')],
      ['Ultimate', E().equippedMove(sel, 'ultimate')],
      ['Enhancer', E().equippedMove(sel, 'enhancer')],
    ].filter(([, m]) => m);

    const tabs = party.length > 1 ? `<div class="abyss-p-tabs" role="tablist" aria-label="Party members">
      ${party.map(c => {
        const ch = hpInfo(c);
        const on = c.id === sel.id;
        return `<button type="button" class="abyss-p-tab${on ? ' is-on' : ''}" data-party-id="${esc(c.id)}" role="tab" aria-selected="${on}">
          ${host.icon(spriteOf(c), 26)}
          <span class="abyss-p-tab-meta">
            <b>${c.id === run?.heroId ? '★ ' : ''}${esc(c.name.split(' ')[0])}</b>
            <span class="abyss-hp is-${ch.pct <= 30 ? 'low' : ch.pct <= 65 ? 'mid' : 'hi'}"><i style="width:${ch.pct}%"></i><em>${ch.hp}/${ch.max}</em></span>
          </span>
        </button>`;
      }).join('')}
    </div>` : '';

    return `
      <div class="abyss-tray-head">
        <h3>Your Party</h3>
        <span class="abyss-p-badge">${esc(draftNote)}</span>
        <span class="abyss-gold" aria-label="${run?.gold || 0} gold">${host.icon(sp.coin || 'ui_coin', 16)}<b>${run?.gold || 0}</b></span>
        <button type="button" class="abyss-tray-x" data-tray-close aria-label="Close party">✕</button>
      </div>
      ${tabs}
      <div class="abyss-p-sheet" style="--elc:${esc(elCol)}">
        <div class="abyss-p-id">
          <span class="abyss-p-face">${host.icon(spriteOf(sel), 44)}</span>
          <div class="abyss-p-meta">
            <div class="abyss-p-name">
              <strong>${sel.id === run?.heroId ? '★ ' : ''}${esc(sel.name)}</strong>
              <span class="abyss-p-lv">Lv ${sel.level}</span>
            </div>
            <div class="abyss-p-tags">
              <span>${esc(clsInfo.emoji || '⚔️')} ${esc(sel.cls)}</span>
              <span class="is-el">${esc(elInfo.emoji || '✦')} ${esc(sel.element)}</span>
              <span>${esc(D().universeName(sel.universe))}</span>
            </div>
            <span class="abyss-hp is-${hpTone} abyss-p-hp"><i style="width:${h.pct}%"></i><em>HP ${h.hp} / ${h.max}</em></span>
          </div>
        </div>
        <div class="abyss-p-stats" aria-label="Fighter stats">
          <span class="is-hp"><em>HP</em><b>${st.maxHp}</b></span>
          <span class="is-atk"><em>ATK</em><b>${st.atk}</b></span>
          <span class="is-def"><em>DEF</em><b>${st.def}</b></span>
          <span class="is-spd"><em>SPD</em><b>${st.spd}</b></span>
        </div>
        <div class="abyss-p-gear" aria-label="Equipped gear">
          <div class="abyss-p-grow is-title">
            <span class="abyss-gear-ico">${host.icon(sp.crown || 'ui_crown', 18)}</span>
            <span class="abyss-gear-meta"><small>TITLE</small><strong>${esc(sel.gear?.title || 'None')}</strong></span>
            <em class="abyss-gear-fx">${esc(tSum.short)}</em>
          </div>
          <div class="abyss-p-grow is-arm">
            <span class="abyss-gear-ico">${host.icon('cls_SWORDSMAN', 18)}</span>
            <span class="abyss-gear-meta"><small>ARM</small><strong>${esc(sel.gear?.arm || 'None')}</strong></span>
            <em class="abyss-gear-fx">${esc(aSum.short)}</em>
          </div>
          <div class="abyss-p-grow is-pet">
            <span class="abyss-gear-ico">${host.icon(sp.flag || 'ui_flag', 18)}</span>
            <span class="abyss-gear-meta"><small>SUMMON</small><strong>${esc(sel.gear?.pet || 'None')}</strong></span>
            <em class="abyss-gear-fx">${esc(pSum.short)}</em>
          </div>
        </div>
        <div class="abyss-moves-grid abyss-p-moves" aria-label="Moves">
          ${moves.map(([slot, m]) => {
            const mEl = m.element ? D().ELEMENTS?.[m.element] : null;
            const dot = mEl?.color || '#7be0a8';
            const badge = m.slot === 'enhancer' ? `+${m.ap}` : `${m.ap} AP`;
            return `<div class="abyss-move-chip is-static" style="--mc:${esc(dot)};${host.elFlairStyle(m.element || m.type)}">
              ${host.elFlairBg(m.element || m.type)}
              <small>${esc(slot)} · ${esc(draftType(m.element || m.type))}</small><strong>${esc(m.name)}</strong><em>${esc(badge)}</em>
            </div>`;
          }).join('')}
        </div>
        ${uTrait ? `<div class="abyss-trait-bar is-static"><span>TRAIT</span><strong>${esc(uTrait.name)}</strong></div>` : ''}
      </div>`;
  }

  function renderTray() {
    const tray = app().querySelector('#abyss-tray');
    const card = tray?.querySelector('.abyss-tray-card');
    const menuBtn = app().querySelector('#abyss-menu-btn');
    const partyBtn = app().querySelector('#abyss-party-btn');
    if (!tray || !card) return;
    const isMenu = openTray === 'menu', isParty = openTray === 'party', isGuide = openTray === 'guide';
    tray.hidden = !openTray;
    menuBtn?.setAttribute('aria-expanded', String(isMenu || isGuide));
    partyBtn?.setAttribute('aria-expanded', String(isParty));
    card.classList.toggle('is-party', isParty);
    card.classList.toggle('is-menu', isMenu);
    card.classList.toggle('is-guide', isGuide);
    if (!openTray) { card.innerHTML = ''; return; }
    card.setAttribute('aria-label', isGuide ? 'Abyss guide' : isMenu ? 'Abyss menu' : 'Your Abyss party');
    card.innerHTML = isGuide ? guideTrayHtml() : isMenu ? menuTrayHtml() : partyTrayHtml();

    card.querySelectorAll('[data-tray-close]').forEach(b => { b.onclick = () => setTray(null); });
    if (isMenu) {
      const sndBtn = card.querySelector('#abyss-opt-sound');
      if (sndBtn) sndBtn.onclick = () => {
        const s = host.cycleSound?.();
        const sub = app().querySelector('#abyss-menu-btn small');
        if (sub && s?.icon) sub.textContent = `${s.icon} Quit · Opts`;
        renderTray();
      };
      const musBtn = card.querySelector('#abyss-opt-music');
      if (musBtn) musBtn.onclick = () => { setTray(null); host.boombox?.(); };
      const spdBtn = card.querySelector('#abyss-opt-speed');
      if (spdBtn) spdBtn.onclick = () => {
        const cur = host.settings ? host.settings().speed : 1;
        host.setSetting?.('speed', cur >= 4 ? 1 : cur * 2);
        renderTray();
      };
      const autoBtn = card.querySelector('#abyss-opt-auto');
      if (autoBtn) autoBtn.onclick = () => {
        const cur = host.settings ? !!host.settings().auto : false;
        host.setSetting?.('auto', !cur);
        renderTray();
      };
      const fxBtn = card.querySelector('#abyss-opt-fx');
      if (fxBtn) fxBtn.onclick = () => {
        const cur = host.settings ? host.settings().effects : 'full';
        host.setSetting?.('effects', cur === 'reduced' ? 'full' : 'reduced');
        renderTray();
      };
      const foeBtn = card.querySelector('#abyss-opt-foes');
      if (foeBtn) foeBtn.onclick = () => {
        const cur = host.settings ? host.settings().showFoeCards === true : false;
        host.setSetting?.('showFoeCards', !cur);
        renderTray();
      };
      const guideBtn = card.querySelector('#abyss-opt-guide');
      if (guideBtn) guideBtn.onclick = () => { guideTab = 'stops'; openTray = 'guide'; renderTray(); };
      const quitBtn = card.querySelector('#abyss-quit-title');
      if (quitBtn) quitBtn.onclick = () => leave(false);
      const abandonBtn = card.querySelector('#abyss-quit');
      if (abandonBtn) abandonBtn.onclick = () => { setTray(null); openQuitOverlay(); };
    } else if (isGuide) {
      const backBtn = card.querySelector('#abyss-guide-back');
      if (backBtn) backBtn.onclick = () => { openTray = 'menu'; renderTray(); };
      card.querySelectorAll('[data-guide-tab]').forEach(b => {
        b.onclick = () => { guideTab = b.dataset.guideTab; renderTray(); };
      });
      const brBtn = card.querySelector('#abyss-battle-rules');
      if (brBtn) brBtn.onclick = () => { setTray(null); host.openGuide?.(); };
    } else if (isParty) {
      card.querySelectorAll('[data-party-id]').forEach(b => {
        b.onclick = () => { partySel = b.dataset.partyId; renderTray(); };
      });
    }
  }

  function setTray(which, focusCharId) {
    if (focusCharId) partySel = focusCharId;
    const same = openTray === which || (which === 'menu' && openTray === 'guide');
    openTray = (same && !focusCharId) ? null : which;
    renderTray();
  }

  function dockHtml(right) {
    const party = activeParty();
    const lead = party[0] || null;
    const hpPct = partyHealthPct(party);
    const snd = host.soundState ? host.soundState() : { icon: '🔊' };
    const r = right || { id: 'abyss-act', label: 'Continue ▸', sub: '', disabled: false, fight: false };
    return `<nav class="abyss-dock" aria-label="Abyss navigation">
      <button type="button" class="abyss-flank l" id="abyss-menu-btn" aria-expanded="false" aria-controls="abyss-tray">
        <span class="abyss-flank-ico" aria-hidden="true">☰</span>
        <span class="abyss-flank-txt"><b>Menu</b><small>${esc(snd.icon)} Quit · Opts</small></span>
      </button>
      <button type="button" class="abyss-fab" id="abyss-party-btn" aria-expanded="false" aria-controls="abyss-tray" style="--hp:${hpPct}" aria-label="Party (${party.length} of ${A().partyMax})">
        <span class="abyss-fab-face">${lead ? host.icon(spriteOf(lead), 44) : '⚔️'}</span>
        <span class="abyss-fab-count">${party.length}/${A().partyMax}</span>
        <span class="abyss-fab-tag">PARTY</span>
      </button>
      <button type="button" class="abyss-flank r go${r.fight ? ' is-fight' : ''}" id="${esc(r.id || 'abyss-act')}"${r.disabled ? ' disabled' : ''}>
        <b>${esc(r.label)}</b>
        ${r.sub ? `<small>${esc(r.sub)}</small>` : ''}
      </button>
    </nav>`;
  }

  /** Living, low-glare Abyssal chasm backdrop behind all Abyss screens (Godot: shared Parallax2D + GPUParticles2D CanvasLayer). */
  function paintAbyssBackdrop(canvas, timeSec, calm, seed) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = Math.round(rect.width), h = Math.round(rect.height);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1, 2200 / Math.max(1, w, h));
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);

    // 1. Deep velvety Abyssal void sky (low glare, rich depth)
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1e0b3d');
    sky.addColorStop(0.45, '#13062b');
    sky.addColorStop(1, '#080215');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // 2. Slow-drifting abyssal nebula plumes
    const plumes = [
      [0.18, 0.24, 0.36, 'rgba(130, 62, 230, 0.22)', 0.14],
      [0.82, 0.30, 0.38, 'rgba(76, 233, 255, 0.13)', -0.11],
      [0.50, 0.62, 0.44, 'rgba(255, 79, 167, 0.14)', 0.09],
      [0.24, 0.80, 0.34, 'rgba(110, 82, 255, 0.18)', -0.13],
    ];
    for (let i = 0; i < plumes.length; i++) {
      const [bx, by, rad, col, spd] = plumes[i];
      const px = w * bx + Math.sin(timeSec * spd + i * 2.1) * Math.min(w * 0.06, 48);
      const py = h * by + Math.cos(timeSec * spd * 0.8 + i * 1.6) * Math.min(h * 0.05, 36);
      const r = Math.min(w, h) * rad;
      const ng = g.createRadialGradient(px, py, 4, px, py, r);
      ng.addColorStop(0, col);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = ng;
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    }

    // 3. Soft swirling cosmic rift glow low in the deep void
    {
      const rx = w * 0.5, ry = h * 0.54;
      const rr = Math.min(w, h) * 0.38;
      g.save();
      g.translate(rx, ry);
      g.rotate(timeSec * 0.08);
      g.strokeStyle = 'rgba(165, 110, 255, 0.12)';
      g.lineWidth = 2;
      g.setLineDash([14, 18]);
      g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke();
      g.rotate(-timeSec * 0.15);
      g.strokeStyle = 'rgba(94, 242, 255, 0.1)';
      g.setLineDash([6, 14]);
      g.beginPath(); g.arc(0, 0, rr * 0.72, 0, Math.PI * 2); g.stroke();
      g.restore();
    }

    // 4. Twinkling deep-void starfield
    const starN = w >= 960 ? 70 : 38;
    for (let s = 0; s < starN; s++) {
      const sx = hash01(seed, 1100 + s) * w;
      const sy = hash01(seed, 1200 + s) * h;
      const tw = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(timeSec * (1.1 + (s % 4) * 0.45) + s * 1.9));
      const r = 0.9 + (s % 3) * 0.55;
      g.fillStyle = s % 5 === 0 ? `rgba(255, 224, 102, ${tw * 0.85})`
        : s % 3 === 0 ? `rgba(110, 245, 255, ${tw * 0.75})`
        : `rgba(240, 215, 255, ${tw * 0.7})`;
      g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
    }

    // 5. Distant inked obsidian cliff walls & softly glowing crystal spires along left & right edges
    const wallW = Math.min(w * 0.11, 145);
    for (const side of [-1, 1]) {
      g.beginPath();
      const xEdge = side < 0 ? 0 : w;
      g.moveTo(xEdge, 0);
      const segs = 12;
      for (let i = 0; i <= segs; i++) {
        const y = (i / segs) * h;
        const jag = wallW * (0.35 + hash01(seed, 1400 + side * 50 + i) * 0.65);
        g.lineTo(side < 0 ? jag : w - jag, y);
      }
      g.lineTo(xEdge, h);
      g.closePath();
      g.fillStyle = 'rgba(10, 3, 24, 0.72)';
      g.fill();
      g.strokeStyle = 'rgba(120, 68, 200, 0.24)';
      g.lineWidth = 2;
      g.stroke();

      // Glowing crystal clusters jutting subtly from the chasm walls
      const cCount = w >= 960 ? 5 : 3;
      for (let k = 0; k < cCount; k++) {
        const cy = h * (0.14 + (k / Math.max(1, cCount - 1)) * 0.72);
        const cx = side < 0 ? wallW * 0.42 : w - wallW * 0.42;
        const pink = (k + (side > 0 ? 1 : 0)) % 2 === 1;
        const pulse = 0.65 + 0.35 * Math.sin(timeSec * 1.8 + k * 1.9 + side);
        const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 38 * pulse);
        glow.addColorStop(0, pink ? `rgba(255, 93, 184, ${0.32 * pulse})` : `rgba(76, 233, 255, ${0.3 * pulse})`);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(cx, cy, 38 * pulse, 0, Math.PI * 2); g.fill();

        g.save();
        g.translate(cx, cy);
        g.rotate(side < 0 ? Math.PI * 0.42 : -Math.PI * 0.42);
        const len = w >= 960 ? 24 : 16;
        g.fillStyle = pink ? 'rgba(255, 110, 198, 0.65)' : 'rgba(94, 242, 255, 0.62)';
        g.strokeStyle = '#1b0734'; g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(-len * 0.25, 0); g.lineTo(-len * 0.14, -len * 0.72); g.lineTo(0, -len);
        g.lineTo(len * 0.18, -len * 0.65); g.lineTo(len * 0.24, 0); g.closePath();
        g.fill(); g.stroke();
        g.restore();
      }
    }

    // 6. Floating obsidian shards bobbing gently in the outer margins (most visible on desktop)
    const shardN = w >= 960 ? 8 : 4;
    for (let m = 0; m < shardN; m++) {
      const left = m % 2 === 0;
      const sx = left ? w * (0.04 + hash01(seed, 1600 + m) * 0.08) : w * (0.88 + hash01(seed, 1600 + m) * 0.08);
      const sy = h * (0.12 + (m / shardN) * 0.78) + Math.sin(timeSec * (0.9 + (m % 3) * 0.25) + m * 2.3) * 9;
      g.save();
      g.translate(sx, sy);
      g.rotate(Math.sin(timeSec * 0.4 + m) * 0.22 + m * 0.5);
      g.fillStyle = 'rgba(34, 14, 68, 0.85)';
      g.strokeStyle = 'rgba(168, 112, 255, 0.35)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-9, -5); g.lineTo(6, -9); g.lineTo(10, 4); g.lineTo(-5, 8); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = m % 3 === 0 ? 'rgba(255, 224, 102, 0.5)' : 'rgba(255, 107, 200, 0.45)';
      g.fillRect(-2, -2, 4, 4);
      g.restore();
    }

    // 7. Rising Abyssal fireflies & golden/cyan embers
    const moteN = w >= 960 ? 34 : 18;
    for (let p = 0; p < moteN; p++) {
      const life = (timeSec * (0.045 + (p % 4) * 0.015) + hash01(seed, 1700 + p)) % 1;
      const mx = hash01(seed, 1800 + p) * w + Math.sin(timeSec * 1.2 + p * 1.7) * 14;
      const my = h * (1.02 - life * 1.06);
      const alpha = Math.sin(life * Math.PI) * 0.68;
      const r = 1.4 + (p % 3) * 0.7;
      g.fillStyle = p % 3 === 0 ? `rgba(255, 224, 102, ${alpha})`
        : p % 3 === 1 ? `rgba(94, 242, 255, ${alpha})`
        : `rgba(255, 118, 206, ${alpha})`;
      g.beginPath(); g.arc(mx, my, r, 0, Math.PI * 2); g.fill();
    }

    // 8. Occasional eerie blinking cavern eyes in the dark cliff edges
    {
      const eyeCycle = 6.5;
      const eId = Math.floor((timeSec + 1.3) / eyeCycle);
      const eAge = ((timeSec + 1.3) % eyeCycle) / 3.2;
      if (eAge < 1) {
        const side = eId % 2 ? 1 : -1;
        const ex = side < 0 ? Math.max(18, wallW * 0.28) : w - Math.max(18, wallW * 0.28);
        const ey = h * (0.2 + hash01(seed, 1900 + eId) * 0.6);
        const blink = (eAge > 0.44 && eAge < 0.52) ? 0.14 : 1;
        const fade = Math.min(1, Math.sin(eAge * Math.PI) * 3.2) * 0.85;
        g.fillStyle = eId % 2 ? `rgba(255, 224, 102, ${fade})` : `rgba(103, 243, 255, ${fade})`;
        g.beginPath(); g.ellipse(ex - 5, ey, 3, 1.8 * blink, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(ex + 5, ey, 3, 1.8 * blink, 0, 0, Math.PI * 2); g.fill();
      }
    }

    // 9. Soft distant chasm lightning shimmer along the far rim (skipped in calm / reduced-motion)
    if (!calm) {
      const lCycle = 7.2;
      const lId = Math.floor((timeSec + 2.4) / lCycle);
      const lAge = (timeSec + 2.4) % lCycle;
      if (lAge < 0.52) {
        const u = lAge / 0.52;
        const env = (u < 0.2 ? u / 0.2 : u < 0.36 ? 0.3 : u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45)) * 0.42;
        const left = lId % 2 === 0;
        const x0 = left ? wallW * 0.35 : w - wallW * 0.35;
        const y0 = h * (0.14 + hash01(seed, 1950 + lId) * 0.25);
        const x1 = left ? wallW * 0.85 : w - wallW * 0.85;
        const y1 = y0 + h * 0.26;
        g.save();
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.globalAlpha = env;
        g.strokeStyle = left ? '#5ef2ff' : '#ff6bc8';
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo((x0 + x1) * 0.5 + (left ? 14 : -14), y0 + (y1 - y0) * 0.42);
        g.lineTo((x0 + x1) * 0.5 + (left ? -8 : 8), y0 + (y1 - y0) * 0.68);
        g.lineTo(x1, y1);
        g.stroke();
        g.globalAlpha = env * 1.4;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
      }
    }

    g.restore();
  }

  function startAbyssBackdrop(canvas) {
    stopBgAnim();
    if (!canvas) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const seed = (run?.seed || 42) >>> 0;
    const start = performance.now();
    let lastDraw = 0;
    const frame = now => {
      if (!canvas.isConnected) { stopBgAnim(); return; }
      if (!lastDraw || now - lastDraw >= 32) {
        lastDraw = now;
        paintAbyssBackdrop(canvas, calm ? 1.8 : Math.max(0, (now - start) / 1000), calm, seed);
      }
      if (!calm) bgRafId = requestAnimationFrame(frame);
    };
    bgResizeOn = () => { if (canvas.isConnected) paintAbyssBackdrop(canvas, calm ? 1.8 : Math.max(0, (performance.now() - start) / 1000), calm, seed); };
    window.addEventListener('resize', bgResizeOn);
    frame(start);
  }

  function shell(title, body, right, extraHead) {
    stopAnim();
    stopBgAnim();
    unbindEsc();
    openTray = null;
    host.stopWorld();
    app().innerHTML = `<main class="setup-shell abyss-shell">
      <canvas class="abyss-bg-canvas" aria-hidden="true"></canvas>
      <header class="arc-head abyss-head">${from === 'arcade' ? '<button type="button" class="arc-back" id="back">← Arcade</button>' : ''}<h1>${esc(title)}</h1>${extraHead || ''}</header>
      <div class="abyss-body">${body}</div>
      ${dockHtml(right)}
      <div class="abyss-tray" id="abyss-tray" hidden>
        <div class="abyss-tray-scrim" data-tray-close></div>
        <div class="abyss-tray-card" role="dialog" aria-modal="true" aria-label=""></div>
      </div>
    </main>`;
    const roots = app().querySelector('#abyss-roots');
    if (roots) roots.onclick = () => treeDialog(roots);
    startAbyssBackdrop(app().querySelector('.abyss-bg-canvas'));
    app().querySelector('#back')?.addEventListener('click', () => leave(false));
    app().querySelector('#abyss-menu-btn')?.addEventListener('click', () => setTray('menu'));
    app().querySelector('#abyss-party-btn')?.addEventListener('click', () => setTray('party'));
    app().querySelector('.abyss-tray-scrim')?.addEventListener('click', () => setTray(null));
    escOn = e => {
      if (e.key !== 'Escape' || document.querySelector('.abyss-tree[open]')) return;
      if (document.querySelector('#modal-root')?.firstChild) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const detailBack = app().querySelector('.draft-kit.is-detail [data-detail-back]');
      if (detailBack) { detailBack.click(); return; }
      if (openTray === 'guide') { openTray = 'menu'; renderTray(); }
      else if (openTray) setTray(null);
      else setTray('menu');
    };
    window.addEventListener('keydown', escOn, true);
  }

  function lobby() {
    const saved = loadRun();
    shell(A().words.title, `
      <section class="arc-press abyss-hero">
        <p>${esc(A().words.blurb)}</p>
        <p class="small">${A().rooms} rooms. The first is a fight and the last is a boss. Shops, rest rooms, recruits and caches sit between them.</p>
        ${saved ? `<p class="small"><b>Saved descent:</b> room ${saved.depth + 1} of ${saved.rooms.length}${saved.phase === 'build' ? ' · choosing a build' : ''}.</p>` : ''}
      </section>`,
      saved
        ? { id: 'abyss-cont', label: 'Continue ▸', sub: A().words.continue }
        : { id: 'abyss-new', label: 'Continue ▸', sub: A().words.fresh });
    const fresh = app().querySelector('#abyss-new');
    if (fresh) fresh.onclick = () => { run = X().newRun(); saveRun(); show(); };
    const cont = app().querySelector('#abyss-cont');
    if (cont) cont.onclick = () => { run = saved; show(); };
  }

  // Concise 1-line summary + full inspect text for rolled gear so tiles stay readable on phones.
  function formatTitleSummary(title) {
    if (!title) return { short: 'No title passive', full: 'No title equipped.' };
    const parts = (title.a || []).slice(0, 2).map(([k, v, el]) => {
      const label = String(k || '').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
      if (k === 'ELEMENTAL BUFF' && el) return `${el[0] + el.slice(1).toLowerCase()} Buff`;
      return v ? `${label} +${v}` : label;
    });
    const more = (title.a || []).length > 2 ? ` +${title.a.length - 2}` : '';
    const full = T()?.titleDesc ? T().titleDesc(title) : parts.join(' · ');
    return { short: (parts.join(' · ') || 'Passive bonus') + more, full: `${title.n} — ${full || 'Passive bonus'}` };
  }
  function formatArmSummary(arm) {
    if (!arm) return { short: 'No arm equipped', full: 'No arm equipped.' };
    const kind = String(arm.k || 'ARM').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    const el = arm.e ? arm.e[0] + arm.e.slice(1).toLowerCase() : '';
    const short = [kind, arm.v ? `${arm.v}` : '', el].filter(Boolean).join(' · ');
    const role = arm.k === 'BASIC' || arm.k === 'SPECIAL' || arm.k === 'ULTIMATE'
      ? `Replaces your ${kind} move in battle with a ${arm.v || 0} AP ${el || ''} strike`
      : `Equips a ${short} combat arm`;
    return { short, full: `${arm.n} — ${role}${arm.u ? ` (${D().universeName(arm.u)})` : ''}.` };
  }
  function formatPetSummary(pet) {
    if (!pet) return { short: 'No summon equipped', full: 'No summon equipped.' };
    const ty = pet.ty ? pet.ty[0] + pet.ty.slice(1).toLowerCase() : '';
    const short = [pet.an || 'Assist', pet.p ? `${pet.p}` : '', ty].filter(Boolean).join(' · ');
    return { short, full: `${pet.n} — Summon attacks with ${pet.an || 'Assist'} (${pet.p || 0} ${ty || 'power'})${pet.u ? ` · ${D().universeName(pet.u)}` : ''}.` };
  }

  // Animated Abyss summoning altar stage behind the rolled hero (Godot: CanvasLayer + ShaderMaterial + GPUParticles2D).
  function paintBuildCanvas(canvas, cfg, timeSec, calm) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);

    const [u0, u1, u2] = cfg.uCols || ['#2a0f4a', '#6a3fd6', '#ff4fa7'];
    const elCol = cfg.elCol || '#ffe066';
    const seed = cfg.seed || 1;
    const INK = '#2a0f4a';
    const cx = w * 0.5, cy = h * 0.48;
    const rr = Math.min(w * 0.34, h * 0.46, 86);

    // 1. Deep Abyssal cosmic sky tinted by the hero's universe palette
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, u0);
    bg.addColorStop(0.55, u1);
    bg.addColorStop(1, '#120426');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Comic halftone dots
    g.fillStyle = 'rgba(255,255,255,0.075)';
    for (let y = 7; y < h; y += 13) {
      for (let x = (y % 26 ? 7 : 13); x < w; x += 13) {
        g.beginPath(); g.arc(x, y, 1.25, 0, Math.PI * 2); g.fill();
      }
    }

    // 2. Gentle comic sunburst aura behind the summoned hero (soft opacity so big monitors stay easy on the eyes)
    g.save();
    g.translate(cx, cy);
    g.rotate(timeSec * 0.18);
    const rayR = Math.hypot(w, h) * 0.65;
    for (let i = 0; i < 14; i++) {
      const a0 = (i / 14) * Math.PI * 2;
      const a1 = ((i + 0.42) / 14) * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, rayR, a0, a1);
      g.closePath();
      g.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(255, 224, 102, 0.05)';
      g.fill();
    }
    g.restore();

    // 3. Elemental radial rift glow behind hero + soft dark vignette around stage edges
    const aura = g.createRadialGradient(cx, cy, rr * 0.15, cx, cy, rr * 1.75);
    aura.addColorStop(0, elCol + '88');
    aura.addColorStop(0.45, u2 + '40');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = aura;
    g.beginPath(); g.arc(cx, cy, rr * 1.75, 0, Math.PI * 2); g.fill();

    const vig = g.createRadialGradient(cx, cy, Math.min(w, h) * 0.25, cx, cy, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(14, 5, 34, 0)');
    vig.addColorStop(1, 'rgba(14, 5, 34, 0.56)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    // 4. Twinkling stars & flanking abyss crystal spires
    for (let s = 0; s < 24; s++) {
      const sx = hash01(seed, 100 + s) * w;
      const sy = hash01(seed, 200 + s) * h * 0.85;
      const tw = 0.35 + 0.65 * Math.sin(timeSec * (2 + (s % 3)) + s * 1.7);
      g.fillStyle = s % 3 === 0 ? `rgba(255,224,102,${tw})` : `rgba(255,255,255,${tw * 0.85})`;
      g.beginPath(); g.arc(sx, sy, 1 + (s % 3) * 0.6, 0, Math.PI * 2); g.fill();
    }
    for (const side of [-1, 1]) {
      const sx = side < 0 ? 12 : w - 12;
      const sy = h * 0.84;
      g.save();
      g.translate(sx, sy);
      g.rotate(side * -0.22);
      g.fillStyle = side < 0 ? '#4ce9ff' : '#ff5db8';
      g.strokeStyle = INK; g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-11, 18); g.lineTo(-7, -20); g.lineTo(0, -34); g.lineTo(9, -16); g.lineTo(11, 18); g.closePath();
      g.fill(); g.stroke();
      g.restore();
    }

    // 5. Perspective arcane summoning ring & obsidian rune pedestal under hero feet
    const pedY = h * 0.72;
    g.save();
    g.translate(cx, pedY);
    g.scale(1, 0.34);
    g.rotate(timeSec * 0.7);
    g.strokeStyle = elCol;
    g.lineWidth = 3.2;
    g.setLineDash([12, 8]);
    g.beginPath(); g.arc(0, 0, rr * 1.05, 0, Math.PI * 2); g.stroke();
    g.rotate(-timeSec * 1.5);
    g.strokeStyle = '#ffe066';
    g.lineWidth = 2.4;
    g.setLineDash([5, 7]);
    g.beginPath(); g.arc(0, 0, rr * 0.74, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(18, 6, 40, 0.78)';
    g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, rr * 0.54, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();

    // 6. Rising elemental & golden embers
    for (let p = 0; p < 16; p++) {
      const life = (timeSec * (0.28 + (p % 4) * 0.08) + hash01(seed, 300 + p)) % 1;
      const px = cx + (hash01(seed, 400 + p) - 0.5) * w * 0.78 + Math.sin(timeSec * 2 + p) * 6;
      const py = h * (0.94 - life * 0.88);
      const a = Math.sin(life * Math.PI) * 0.9;
      g.fillStyle = p % 2 ? `rgba(255, 232, 128, ${a})` : elCol;
      g.globalAlpha = a;
      g.beginPath(); g.arc(px, py, 1.5 + (p % 3) * 0.8, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;

    // 7. Occasional subtle summoning lightning crackling between altar crystals & pedestal
    if (!calm) {
      const aCycle = 3.4;
      const aId = Math.floor((timeSec + 0.9) / aCycle);
      const aAge = (timeSec + 0.9) % aCycle;
      if (aAge < 0.48) {
        const u = aAge / 0.48;
        const env = u < 0.22 ? u / 0.22 : u < 0.4 ? 0.35 : u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.38);
        const side = aId % 2 ? 1 : -1;
        const x1 = side < 0 ? 16 : w - 16, y1 = h * 0.72;
        const x2 = cx + side * rr * 0.45, y2 = pedY;
        const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5 - 12 + (hash01(seed, 510 + aId) - 0.5) * 16;
        g.save();
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.globalAlpha = env * 0.55; g.strokeStyle = side < 0 ? '#5ef2ff' : '#ff5db8'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx, my); g.lineTo(x2, y2); g.stroke();
        g.globalAlpha = env; g.strokeStyle = '#fff9d6'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx, my); g.lineTo(x2, y2); g.stroke();
        g.restore();
      }
    }

    // 8. Soft summon shockwave right after rolling / rerolling
    if (!calm && timeSec >= 0 && timeSec < 0.6) {
      const u = timeSec / 0.6;
      g.strokeStyle = `rgba(255, 240, 140, ${(1 - u) * 0.7})`;
      g.lineWidth = 3.2 * (1 - u * 0.6);
      g.beginPath(); g.arc(cx, cy, Math.max(1, rr * (0.35 + u * 1.35)), 0, Math.PI * 2); g.stroke();
      g.fillStyle = `rgba(255, 255, 255, ${(1 - u) * 0.15})`;
      g.fillRect(0, 0, w, h);
    }

    g.restore();
  }

  function startBuildCanvases(entries, onLayoutChange) {
    stopAnim();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const start = performance.now();
    const paintAll = now => {
      const alive = entries.filter(e => e.canvas && e.canvas.isConnected);
      if (!alive.length) { stopAnim(); return false; }
      const t = calm ? 1.2 : Math.max(0, (now - start) / 1000);
      for (const e of alive) paintBuildCanvas(e.canvas, e.cfg, t, calm);
      return true;
    };
    const frame = now => {
      if (!paintAll(now)) return;
      if (!calm) rafId = requestAnimationFrame(frame);
    };
    resizeOn = () => {
      if (onLayoutChange && onLayoutChange()) return;
      paintAll(performance.now());
    };
    window.addEventListener('resize', resizeOn);
    frame(start);
  }

  // Presentation only. Never run combat hooks, spend AP or modify the draft.
  // Godot: play the selected fighter's clip in its card viewport.
  const draftType = key => String(key || '').replace(/_/g,' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  function previewCast(btn, ch, d) {
    const holder = btn.closest('.abyss-trio-card,.abyss-build')?.querySelector('.abyss-stage-hero');
    if (!holder) return;
    const entry = d.moves.find(([slot]) => slot === btn.dataset.cast);
    const move = entry?.[1], summon = btn.classList.contains('is-pet'), trait = btn.classList.contains('abyss-trait-bar');
    const title = btn.classList.contains('is-title');
    if (!move && !summon && !trait && !title) return;
    holder.querySelector('.draft-cast')?.remove();
    const pet = summon && E().findPet(ch.gear.pet);
    const partner = pet && host.summonSpriteFor({summon:{name:pet.n,type:pet.ty}});
    const label = summon ? pet?.n : trait ? d.uTrait.name : title ? ch.gear.title : move.name;
    const buff = title || move?.slot === 'enhancer', ultimate = move?.slot === 'ultimate';
    const element = move?.element || pet?.ty || (title && d.titleElement) || ch.element;
    const color = title ? D().ELEMENTS[element]?.color || '#ffdc57' : trait ? '#ff66cb' : buff ? '#74ffd1' : D().ELEMENTS[element]?.color || d.elCol;
    const art = window.AVRender, key = spriteOf(ch), fx = 'fx_'+element;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const layer = document.createElement('span');
    layer.className='draft-cast';
    layer.innerHTML='<canvas aria-hidden="true"></canvas><b></b>';
    layer.lastChild.textContent=label;
    layer.style.setProperty('--cast',color);
    holder.append(layer);
    const canvas=layer.firstChild, w=canvas.width=420, h=canvas.height=180;
    const g=canvas.getContext('2d');
    g.imageSmoothingEnabled=false;
    const begin=performance.now(), duration=summon||ultimate ? 1800 : 1450;
    const clamp=x=>Math.min(1,Math.max(0,x));
    function draw(now) {
      if (!layer.isConnected) return;
      if (now-begin>=duration) { layer.remove(); return; }
      const t=calm ? .55 : Math.max(0, (now-begin)/duration);
      const power=Math.sin(t*Math.PI), action=clamp((t-.18)/.45);
      const charge=Math.sin(Math.PI*action), impact=clamp((t-.54)/.42);
      const melee=move?.slot==='basic';
      const x=210+(buff||trait ? 0 : summon ? -62*power : -65*power+(melee?96:26)*charge);
      const y=142-(buff||trait?19:9)*power;
      g.clearRect(0,0,w,h);
      g.save(); g.translate(x,y-42);
      const glow=g.createRadialGradient(0,0,0,0,0,88);
      glow.addColorStop(0,color);glow.addColorStop(1,'transparent');
      g.globalAlpha=.85*power;g.fillStyle=glow;g.fillRect(-90,-90,180,180);
      g.restore();
      const ring=(cx,cy,r,alpha,flat=1)=>{
        if (r<=0 || alpha<=0) return;
        g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.shadowColor=color;g.shadowBlur=9;g.lineWidth=4;
        g.beginPath();g.ellipse(cx,cy,r,r*flat,0,0,Math.PI*2);g.stroke();g.restore();
      };
      if (buff||trait) {
        ring(x,y-42,50+23*power,power);
        ring(x,y,66*power,power,.18);
        for(let i=0;i<14;i++){
          const a=i*2.4+t*4, r=48+18*Math.sin(i);
          g.fillStyle=i%2?color:'#fff';
          g.fillRect(x+Math.cos(a)*r,y-((i*17+t*124)%120),4,7);
        }
        if(trait && art.has(fx)) for(let i=0;i<3;i++){
          const a=i*2.094+t*5;
          art.drawSprite(g,fx,x+66*Math.cos(a),y-32+46*Math.sin(a),1.6,{alpha:power});
        }
      }
      art.drawSprite(g,key,x,y,5.4,{clip:melee?'slash':'cast',progress:action,time:now});
      if (summon) {
        const reveal=clamp((t-.14)*5)*clamp((1-t)*5);
        ring(286,139,63*reveal,reveal,.2);
        if(partner && reveal) art.drawSprite(g,partner,286+22*charge,138-18*charge,5*reveal,{clip:'slash',progress:action,time:now,alpha:reveal});
      } else if (!buff && !trait) {
        const reach=clamp((t-.26)/.32),to=321;
        if(t>.22 && t<.65) {
          g.save();g.strokeStyle=color;g.lineWidth=ultimate?16:7;g.shadowColor=color;g.shadowBlur=12;
          g.beginPath();
          if(melee) g.arc(x+22,y-45,61,-1.35, -1.35+reach*2.65);
          else {g.moveTo(x+28,y-43);g.lineTo(x+28+(to-x-28)*reach,92);}
          g.stroke();g.lineWidth=2;g.strokeStyle='white';g.stroke();g.restore();
        }
        if(t>.18 && art.has(fx)) art.drawSprite(g,fx,x+28+(to-x-28)*reach,118,ultimate?4:2.6,{alpha:1-impact});
        if(impact>0){
          ring(to,92,impact*(ultimate?87:54),1-impact);
          for(let i=0;i<16;i++){
            const a=i*Math.PI/8,r=(i%2?70:98)*impact;
            g.fillStyle=i%2?color:'#fff';g.fillRect(to+r*Math.cos(a),92+r*Math.sin(a),5*(1-impact),5*(1-impact));
          }
        }
      }
      if(calm) setTimeout(()=>layer.remove(),duration); else requestAnimationFrame(draw);
    }
    draw(begin);
  }


  // Godot: a ScrollContainer with five radial paths around a single seal.
  function treeDialog(button) {
    const dialog = document.createElement('dialog');
    dialog.className = 'abyss-tree';
    dialog.setAttribute('aria-label', 'Abyssal Pacts');
    app().append(dialog);
    const colors = ['#ff7294','#ffaf62','#ffdf72','#64efcf','#bc99ff'];
    const icons = [
      'M12 2C10 7 4 11 5 16a7 7 0 0 0 14 0C20 11 14 7 12 2ZM9 15q0 3 3 3',
      'M4 20L20 4M20 4l-6 2-7 8 3 3 8-7ZM4 13l7 7',
      'M2 9l5-6h10l5 6-10 12ZM2 9h20M12 21L8 9l4-6 4 6Z',
      'M12 2L3 6q0 11 9 16 9-5 9-16ZM12 6v11M8 10h8',
      'M1 12Q12-3 23 12 12 27 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    ];
    const forkIcons = [
      ['M1 12h5l3-8 5 16 3-8h6','M5 4l7 16 7-16M3 12h18'],
      ['M2 4l5 15 6-6 9-9-6 14','M12 2Q-2 16 10 21L8 14l5 4 4-8Q26 18 14 22'],
      ['M4 21V4h16v17ZM4 8h16M9 13h6M12 10v6','M2 7h20l-4 10H6ZM6 21h12M8 4h8'],
      ['M4 4h16v9l-8 9-8-9ZM7 8l5 6 5-6','M3 9l5-6h8l5 6v8l-9 4-9-4ZM3 9l9 5 9-5M12 14v7'],
      ['M4 13a8 8 0 1 0 4-8L4 9M4 3v6h7','M12 1l2 8 8 3-8 2-2 9-2-9-8-2 8-3Z'],
    ];
    const point = (a, r, dx = 0) => [250 + r*Math.sin(a) + dx*Math.cos(a), 250 - r*Math.cos(a) + dx*Math.sin(a)];
    const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i*2*Math.PI/n,i)).join('');
    const branches = A().branches;
    const nodes = branches.flat();
    let selected = nodes[0], zoom = false;
    const geometry = repeat(5, (a,i) => {
      const path = branches[i];
      const positions = [[67,0],[112,-36],[112,36],[157,0],[209,0]];
      const [x,y] = [[250,1],[463,142],[399,462],[101,462],[37,142]][i];
      return `<g style="color:${colors[i]}">
        <path d="M250 250 L${point(a-.34,167)} L${point(a,229)} L${point(a+.34,167)}Z" fill="currentColor" fill-opacity=".055" stroke="currentColor" stroke-opacity=".3"/>
        <text x="${x}" y="${y+4}" text-anchor="middle" fill="currentColor" font-size="18" font-weight="900" letter-spacing="1">${A().pacts[i].toUpperCase()}</text>
        ${path.map((node,k) => {
          const pt = point(a,...positions[k]);
          const links = [[-1],[0],[0],[1,2],[3]][k];
          return links.map(j => `<path class="bond" data-to="${node.id}" d="M${j < 0 ? [250,250] : point(a,...positions[j])} L${pt}"/>`).join('');
        }).join('')}
        ${path.map((node,k) => {
          const [cx,cy] = point(a,...positions[k]);
          const shape = ['M0-20L19-6 12 16H-12L-19-6Z','M0-20L20 0 0 20-20 0Z','M0-20L20 0 0 20-20 0Z','M0-21L18-10V10L0 21-18 10V-10Z','M0-26L8-16 23-14 19 0 23 14 8 16 0 26-8 16-23 14-19 0-23-14-8-16Z'][k];
          return `<g role="button" tabindex="0" data-upgrade="${node.id}" transform="translate(${cx} ${cy})" class="sigil">
            <circle r="23" fill="transparent"/>
            <path class="rim" d="${shape}"/>
            <circle r="14" fill="#160f2d" stroke="currentColor" stroke-opacity=".5"/>
            <path transform="translate(-10 -10) scale(.83)" d="${forkIcons[i][k-1] || icons[i]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
            <path class="mark" d="M6 12l4 4 8-9" fill="none" stroke="#fff" stroke-width="4"/>
          </g>`;
        }).join('')}</g>`;
    });
    dialog.innerHTML = `<header><div><small>THE ABYSS</small><h2>Abyssal Pacts</h2></div>
      <strong id="gem-count"></strong><button id="roots-done" aria-label="Back to Choose Hero">←</button></header>
      <div class="pact-sky">
        <svg viewBox="-8 -16 516 508" role="group" aria-label="Five pact paths">
          <defs><radialGradient id="core-light"><stop stop-color="#fff9ce"/><stop offset=".32" stop-color="#f3bbff"/><stop offset="1" stop-color="#723de4"/></radialGradient></defs>
          <defs>${colors.map((c,i) => `<radialGradient id="aura${i}"><stop stop-color="${c}" stop-opacity=".36"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
          ${repeat(5,(a,i) => {
            const [cx,cy] = point(a,190);
            return `<circle cx="${cx}" cy="${cy}" r="95" fill="url(#aura${i})"/>`;
          })}
          <g fill="none" stroke="#ebc783" stroke-opacity=".32">
          ${[42,67,118,157,208,223].map(r => `<circle cx="250" cy="250" r="${r}"/>`).join('')}
          ${repeat(120,(a,i) => `<path d="M${point(a,222)}L${point(a,i%6 ? 218 : 211)}"/>`)}
          ${repeat(5,a => `<path d="M${point(a,208)}L${point(a+4*Math.PI/5,208)}"/>`)}
          </g>
          ${repeat(110,(_,i) => `<circle cx="${hash01(415,i)*520-10}" cy="${hash01(234,i)*500}" r="${i%4 ? .8 : 1.6}" fill="#fff0bb" opacity=".55"/>`)}
          ${repeat(5,a => {
            const angle = a + Math.PI/5;
            const [cx,cy] = point(angle,183);
            return `<g stroke="#ffd99a" stroke-opacity=".55" fill="none">
              <path d="M${point(angle,70)} Q${point(angle-.44,164)} ${point(angle,214)} Q${point(angle+.44,164)} ${point(angle,70)}Z"/>
              <path d="M${point(angle,140)}L${point(angle,226)}"/>
              <path transform="translate(${cx} ${cy})" fill="#ffe8a5" d="M0-13L3-3 11 0 3 3 0 13-3 3-11 0-3-3Z"/>
            </g>`;
          })}
          ${geometry}
          <g class="seal-core" fill="#1d1041" stroke="#ffdb91" stroke-width="2">
            <circle cx="250" cy="250" r="37"/>
            ${repeat(10,a=>`<path d="M${point(a-.27,28)} L${point(a,43)} L${point(a+.27,28)}Z"/>`)}
            <path fill="url(#core-light)" d="M250 224L267 250 250 276 233 250Z"/>
            <path fill="#fff" d="M250 232L254 250 250 268 246 250Z"/>
          </g>
        </svg>
      </div>
      <div class="pact-toolbar"><span id="bound-count"></span><button id="pact-zoom">＋ Zoom</button></div>
      <section id="pact-detail" aria-live="polite"></section>`;
    const find = selector => dialog.querySelector(selector);
    const sky = find('.pact-sky');
    function draw() {
      const meta = wallet();
      const has = id => meta.owned.includes(id);
      const needs = id => X().prerequisites(id).filter(n => !has(n.id));
      find('#gem-count').textContent = `♦ ${meta.gems} gems`;
      find('#bound-count').textContent = `${meta.owned.length} / ${nodes.length} bound · Tap to inspect`;
      dialog.querySelectorAll('.bond').forEach(el => el.classList.toggle('lit',has(el.dataset.to)));
      dialog.querySelectorAll('.sigil').forEach((el,i) => {
        const n = nodes[i], locked = needs(n.id).length > 0;
        el.classList.toggle('bound',has(n.id));
        el.classList.toggle('sealed',locked && !has(n.id));
        el.classList.toggle('affordable', !locked && !has(n.id) && meta.gems >= n.cost);
        el.setAttribute('aria-pressed', String(n === selected));
        el.setAttribute('aria-label', n.name + (has(n.id) ? ', bound' : locked ? ', locked' : meta.gems >= n.cost ? ', affordable' : ', needs gems'));
      });
      const n = selected, index = nodes.indexOf(n), branch = Math.floor(index/5);
      const missing = needs(n.id);
      const canBind = !has(n.id) && !missing.length && meta.gems >= n.cost;
      const status = has(n.id) ? '✓ Bound' : missing.length ? 'Requires ' + missing.map(x => x.name).join(' + ') :
        meta.gems < n.cost ? 'Need ' + (n.cost-meta.gems) + ' more gems' : 'Bind pact';
      const detail = find('#pact-detail');
      detail.style.setProperty('--tint',colors[branch]);
      detail.innerHTML = `<small>${A().pacts[branch]} · ${['Lesser','Lesser','Lesser','Greater','Final'][index%5]} pact</small>
        <h3>${n.name}</h3><p>${n.effect}.</p>
        <button id="bind-pact" class="${has(n.id) ? 'owned' : missing.length ? 'locked' : ''}" ${canBind ? '' : 'disabled'}>${status}${has(n.id) ? '' : ' · ♦ ' + n.cost}</button>
        <footer>Permanent for any starter at lock-in</footer>`;
      find('#bind-pact').onclick = e => {
        if (!e.currentTarget.isConnected || sessionOwner !== owner()) return;
        const current = wallet();
        if (!X().purchase(current,n.id)) return;
        persist(current);
        button.textContent = `♦ ${current.gems} · Pacts`;
        host.sfx?.('coin');
        draw();
      };
    }
    dialog.querySelectorAll('.sigil').forEach((el,i) => {
      el.onclick = () => { selected = nodes[i]; draw(); };
      el.onkeydown = e => {
        if (['Enter',' '].includes(e.key)) { e.preventDefault(); el.onclick(); }
      };
    });
    find('#pact-zoom').onclick = e => {
      zoom = !zoom;
      sky.classList.toggle('zoom',zoom);
      e.currentTarget.textContent = zoom ? '− Fit seal' : '＋ Zoom';
      const rect = find('[aria-pressed=true]').getBoundingClientRect(), box = sky.getBoundingClientRect();
      sky.scrollBy(rect.left + rect.width/2 - box.left - box.width/2, rect.top + rect.height/2 - box.top - box.height/2);
    };
    find('#roots-done').onclick = () => dialog.close();
    draw();
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
  }

  function buildScreen() {
    const rootsButton = `<button class="abyss-lock-pill" id="abyss-roots">♦ ${wallet().gems} · Pacts</button>`;
    const choices = Array.isArray(run.choices) && run.choices.length ? run.choices : [run.fighters[0]];
    let pickedIdx = Math.max(0, Math.min(choices.length - 1, run.picked || 0));
    const pcTrio = choices.length > 1 && window.innerWidth >= 960 && window.innerHeight >= 600;
    const sp = A().sprites || {};

    const statBar = (label, val, max, tone) => {
      const pct = Math.max(12, Math.min(100, Math.round((val / max) * 100)));
      return `<div class="abyss-stat is-${tone}">
        <span class="abyss-stat-top"><em>${label}</em><strong>${val}</strong></span>
        <span class="abyss-stat-bar"><i style="width:${pct}%"></i></span>
      </div>`;
    };

    const championDetails = ch => {
      const st = E().charStats(ch);
      const card = E().findCard(ch.card);
      const clsInfo = D().CLASSES?.[ch.cls] || {};
      const elInfo = D().ELEMENTS?.[ch.element] || {};
      const elCol = elInfo.color || '#ff4fa7';
      const uCols = D().universeColors ? D().universeColors(ch.universe) : ['#2a0f4a', '#6a3fd6', '#ff4fa7'];
      const uName = D().universeName(ch.universe);
      const uTrait = T()?.TRAITS?.[ch.universe] || null;
      const title = E().findTitle(ch.gear?.title);
      const titleElement = title?.a?.find(a=>a[0] === 'ELEMENTAL BUFF' && D().ELEMENTS[a[2]])?.[2];
      const tSum = formatTitleSummary(title);
      const aSum = formatArmSummary(E().findArm(ch.gear?.arm));
      const pSum = formatPetSummary(E().findPet(ch.gear?.pet));
      // Preview the battle loadout, including growth, replacement Arms and AP bonuses.
      const unit = E().makeUnit(ch, 'ally');
      const arm = unit.arm;
      const armSlot = arm?.move?.slot || arm?.k?.toLowerCase();
      const moves = ['basic','special','ultimate','enhancer'].filter(k => unit.moves[k])
        .map(k => [k[0].toUpperCase()+k.slice(1), unit.moves[k], k === armSlot]);
      let effect = null;
      if (arm && !moves.some(m => m[2])) {
        const field = {SHIELD:'shield', BARRIER:'barrier', PARRY:'parry'}[arm.k];
        const base = field && E().makeUnit(ch, 'ally', {gear:{...ch.gear,arm:null}});
        const value = field ? unit[field] - base[field] : arm.k === 'SIPHON' ? unit.siphon : arm.v;
        effect = { guard:!!field, kind:arm.k, value, label:arm.k+' +'+value };
      }
      return { st, card, clsInfo, elInfo, elCol, uCols, uName, uTrait, tSum, aSum, pSum, moves, arm, effect, titleElement, petType:E().findPet(ch.gear?.pet)?.ty };
    };

    // Presentation helper: build full structured detail data for the dedicated move/item view.
    // Godot: swap the move-grid Control for an ItemDetailPage Control in the same PanelContainer.
    const inspectItem = (key, ch, d) => {
      if (key === 'title') {
        const title = E().findTitle(ch.gear?.title);
        const fullDesc = title ? (T()?.titleDesc ? T().titleDesc(title) : d.tSum.short) : 'No title equipped.';
        const pills = [];
        if (title && d.tSum.short) pills.push(d.tSum.short);
        if (title?.u) pills.push(D().universeName(title.u));
        return {
          tone: 'is-title', kind: 'TITLE',
          iconHtml: host.icon(sp.crown || 'ui_crown', 26),
          name: ch.gear?.title || 'None',
          pills, desc: fullDesc || 'Passive bonus.',
          accent: d.titleElement ? D().ELEMENTS?.[d.titleElement]?.color || '#ffda57' : '#ffda57',
        };
      }
      if (key === 'pet') {
        const pet = E().findPet(ch.gear?.pet);
        const partner = pet && host.summonSpriteFor?.({ summon: { name: pet.n, type: pet.ty } });
        const petEl = pet?.ty ? D().ELEMENTS?.[pet.ty] : null;
        const petEnh = pet?.ty && !pet.attack ? D().ENHANCERS?.[pet.ty] : null;
        const pills = pet ? [pet.an || 'Assist', pet.p ? `${pet.p} ${draftType(pet.ty) || 'Power'}` : '', pet.u ? D().universeName(pet.u) : ''].filter(Boolean) : [];
        let desc = 'No summon equipped.';
        if (pet) {
          if (pet.ty === 'HLT') desc = `Summon casts ${pet.an || 'Assist'} (${pet.p} power) to heal an ally in battle.`;
          else if (['SHIELD', 'BARRIER', 'PARRY'].includes(pet.ty)) desc = `Summon casts ${pet.an || 'Assist'} (${pet.p} power) to grant ${pet.ty.toLowerCase()}.`;
          else if (petEnh) desc = `Summon casts ${pet.an || 'Assist'} (${pet.p} ${draftType(pet.ty)}): ${petEnh.desc}`;
          else if (petEl) desc = `Summon strikes with ${pet.an || 'Assist'} (${pet.p} ${draftType(pet.ty)}). ${petEl.desc}`;
          else desc = d.pSum.full;
        }
        return {
          tone: 'is-pet', kind: 'SUMMON',
          iconHtml: host.icon(partner || sp.flag || 'ui_flag', 28),
          name: pet?.n || ch.gear?.pet || 'None',
          pills, desc,
          accent: petEl?.color || '#6feddf',
        };
      }
      if (key === 'trait' && d.uTrait) {
        return {
          tone: 'is-trait', kind: 'TRAIT',
          name: d.uTrait.name,
          pills: [d.uName],
          desc: d.uTrait.desc || '',
          accent: '#ff66cb',
        };
      }
      if (key === 'arm' && d.arm) {
        const eff = d.effect;
        const armDescs = {
          SHIELD: `Starts battle with +${eff?.value ?? d.arm.v} Shield that absorbs incoming damage.`,
          BARRIER: `Starts battle with +${eff?.value ?? d.arm.v} Barrier charge${(eff?.value ?? d.arm.v) === 1 ? '' : 's'} blocking Special & Ultimate hits.`,
          PARRY: `Starts battle with +${eff?.value ?? d.arm.v} Parry charge${(eff?.value ?? d.arm.v) === 1 ? '' : 's'} blocking incoming strikes.`,
          SIPHON: `Restores +${eff?.value ?? d.arm.v} stamina when striking in battle.`,
        };
        return {
          tone: 'is-arm', kind: 'COMBAT ARM',
          iconHtml: host.icon('cls_SWORDSMAN', 26),
          name: d.arm.n || 'Combat Arm',
          pills: [eff?.label || d.aSum.short, d.arm.u ? D().universeName(d.arm.u) : ''].filter(Boolean),
          desc: (eff && armDescs[eff.kind]) || d.aSum.full,
          accent: '#8ffaff',
        };
      }
      if (key.startsWith('move:')) {
        const slotName = key.slice(5);
        const found = d.moves.find(([s]) => s === slotName);
        if (!found) return null;
        const [slot, m, armed] = found;
        const armNote = armed && d.arm
          ? `${d.arm.n} — ${d.arm.move ? 'Replaces' : 'Boosts'} ${slot}${d.arm.u ? ` (${D().universeName(d.arm.u)})` : ''}.`
          : '';
        if (m.slot === 'enhancer') {
          const en = D().ENHANCERS?.[m.type];
          const tgt = { self: 'Self', ally: 'You / Ally', enemy: 'Foe', any: 'Foe or Ally', all: 'Any Fighter' }[en?.target] || '';
          const desc = en && D().enhancerWords ? D().enhancerWords(m.type, m.ap) : `Raises ${draftType(m.type)} by ${m.ap}.`;
          return {
            tone: armed ? 'is-arm' : 'is-enh',
            kind: 'ENHANCER', armBadge: armed ? 'ARM' : '',
            name: m.name,
            pills: [`${en?.emoji || '✨'} ${draftType(m.type)}`, `+${m.ap}`, `${D().COST?.enhancer ?? 20} ST`, tgt].filter(Boolean),
            armNote, desc, accent: '#7be0a8',
          };
        }
        const mEl = m.element ? D().ELEMENTS?.[m.element] : null;
        const cost = D().COST?.[m.slot];
        return {
          tone: armed ? 'is-arm' : 'is-move',
          kind: slot.toUpperCase(), armBadge: armed ? 'ARM' : '',
          name: m.name,
          pills: [`${mEl?.emoji || '⚔️'} ${draftType(m.element || 'PHYSICAL')}`, `${m.ap} AP`, cost != null ? `${cost} ST` : ''].filter(Boolean),
          armNote,
          desc: mEl?.desc || `${m.ap} AP ${draftType(m.element)} move.`,
          accent: mEl?.color || d.elCol,
        };
      }
      return null;
    };

    const detailPageHtml = item => `
      <div class="draft-detail-card ${esc(item.tone)}" style="--dc:${esc(item.accent)}">
        <div class="draft-detail-head">
          ${item.iconHtml ? `<span class="draft-detail-ico">${item.iconHtml}</span>` : ''}
          <div class="draft-detail-title">
            <div class="draft-detail-badges">
              <span class="draft-detail-kind">${esc(item.kind)}</span>
              ${item.armBadge ? `<span class="draft-detail-arm-tag">🦾 ${esc(item.armBadge)}</span>` : ''}
              ${item.kind === 'TRAIT' && item.pills?.[0] ? `<span class="draft-detail-pill">${esc(item.pills[0])}</span>` : ''}
            </div>
            <h3>${esc(item.name)}</h3>
          </div>
        </div>
        ${item.kind !== 'TRAIT' && item.pills?.length ? `<div class="draft-detail-pills">${item.pills.map(p => `<span class="draft-detail-pill">${esc(p)}</span>`).join('')}</div>` : ''}
        <div class="draft-detail-body">
          ${item.armNote ? `<p class="draft-detail-arm-note"><strong>🦾 Arm:</strong> ${esc(item.armNote)}</p>` : ''}
          <p class="draft-detail-desc">${esc(item.desc)}</p>
        </div>
        <button type="button" class="draft-detail-back" data-detail-back>← Return to Moves &amp; Gear</button>
      </div>`;

    const bindInspect = (scope, getHeroAndDetails, stopProp) => {
      const closeKit = kit => {
        if (!kit) return;
        const main = kit.querySelector('.draft-kit-main');
        const detail = kit.querySelector('.draft-detail');
        kit.classList.remove('is-detail');
        delete kit.dataset.openInspect;
        if (detail) { detail.hidden = true; detail.innerHTML = ''; }
        if (main) { main.inert = false; main.removeAttribute('aria-hidden'); }
      };
      scope.querySelectorAll('[data-inspect]').forEach(btn => {
        btn.onclick = e => {
          if (stopProp) e.stopPropagation();
          const holder = btn.closest('.abyss-trio-card, .abyss-build');
          const kit = holder?.querySelector('.draft-kit');
          if (!kit) return;
          const [ch, d] = getHeroAndDetails(btn);
          previewCast(btn, ch, d);
          const key = btn.dataset.inspect;
          if (kit.classList.contains('is-detail') && kit.dataset.openInspect === key) {
            closeKit(kit);
            return;
          }
          const item = inspectItem(key, ch, d);
          if (!item) return;
          const main = kit.querySelector('.draft-kit-main');
          const detail = kit.querySelector('.draft-detail');
          if (!main || !detail) return;
          detail.innerHTML = detailPageHtml(item);
          detail.hidden = false;
          kit.classList.add('is-detail');
          kit.dataset.openInspect = key;
          main.inert = true;
          main.setAttribute('aria-hidden', 'true');
          const back = detail.querySelector('[data-detail-back]');
          if (back) {
            back.onclick = ev => {
              if (stopProp) ev.stopPropagation();
              closeKit(kit);
              btn.focus?.();
            };
          }
          if (stopProp) detail.onclick = ev => ev.stopPropagation();
        };
      });
    };

    const stageHero = (ch,d,size) => `<div class="abyss-stage-hero">
      <span class="draft-avatar${d.effect?.guard ? ' guarded' : ''}">${host.icon(spriteOf(ch),size)}</span>
      ${d.effect ? `<button type="button" class="abyss-gear-row is-arm draft-effect" data-inspect="arm">${d.effect.guard ? '⬟' : '✦'} ${esc(d.effect.label)}</button>` : ''}
    </div>`;

    const gearAndMovesHtml = (ch, d, compact) => `
      <section class="abyss-panel draft-kit" aria-label="Starting build">
        <div class="draft-kit-main${d.uTrait ? '' : ' no-trait'}">
          <button type="button" class="abyss-gear-row is-title" data-inspect="title">
            <span class="abyss-gear-ico">${host.icon(sp.crown || 'ui_crown', compact ? 18 : 20)}</span>
            <span class="abyss-gear-meta"><small>Title · ${esc(d.titleElement ? draftType(d.titleElement) : d.tSum.short)}</small><strong>${esc(ch.gear?.title || 'None')}</strong></span>
            <em class="abyss-gear-fx">${esc(d.tSum.short)}</em>
          </button>
          <div class="abyss-moves-grid">
            ${d.moves.map(([slot, m, armed]) => {
              const mEl = m.element ? D().ELEMENTS?.[m.element] : null;
              const dot = mEl?.color || '#7be0a8';
              const badge = m.slot === 'enhancer' ? `+${m.ap}` : `${m.ap} AP`;
              return `<button type="button" data-cast="${slot}" data-inspect="move:${slot}" class="abyss-move-chip${armed ? ' abyss-gear-row is-arm' : ''}" style="--mc:${esc(dot)};${host.elFlairStyle(m.element || m.type)}">
                ${host.elFlairBg(m.element || m.type)}
                <small>${esc(slot)} · ${esc(draftType(m.element || m.type))}${armed ? '&nbsp;Arm' : ''}</small>
                <strong>${esc(m.name)}</strong>
                <em>${esc(badge)}</em>
              </button>`;
            }).join('')}
          </div>
          <button type="button" class="abyss-gear-row is-pet" data-inspect="pet">
            <span class="abyss-gear-ico">${host.icon(sp.flag || 'ui_flag', compact ? 18 : 20)}</span>
            <span class="abyss-gear-meta"><small>Summon · ${esc(draftType(d.petType) || 'Assist')}</small><strong>${esc(ch.gear?.pet || 'None')}</strong></span>
            <em class="abyss-gear-fx">${esc(d.pSum.short)}</em>
          </button>
          ${d.uTrait ? `<button type="button" class="abyss-trait-bar" data-inspect="trait">
            <span>TRAIT</span><strong>${esc(d.uTrait.name)}</strong>
          </button>` : ''}
        </div>
        <div class="draft-detail" hidden aria-live="polite"></div>
      </section>`;

    if (pcTrio) {
      const details = choices.map(championDetails);
      const selected = choices[pickedIdx];
      const trioCards = choices.map((ch, i) => {
        const d = details[i];
        const on = i === pickedIdx;
        return `<article class="abyss-trio-card${on ? ' is-on' : ''}" data-choice="${i}" tabindex="0" role="radio" aria-checked="${on}" aria-label="Option ${i + 1}: ${esc(ch.name)}, ${esc(ch.cls)}, ${esc(d.uName)}">
          <section class="abyss-stage-card abyss-fighter" style="--elc:${esc(d.elCol)}">
            <div class="abyss-stage-view">
              <canvas class="abyss-stage-canvas" data-stage-idx="${i}" aria-hidden="true"></canvas>
              <div class="abyss-stage-badges">
                <span class="abyss-choice-pill">${on ? '✓ SELECTED' : `OPTION ${i + 1}`}</span>
                <span class="abyss-tier-badge">${d.card?.t ? `TIER ${d.card.t}` : 'ROLLED'}</span>
                <span class="abyss-uni-badge">${esc(d.uName)} · Lv ${ch.level}</span>
              </div>
              ${stageHero(ch,d,78)}
              <div class="abyss-stage-id">
                <b>${esc(ch.name)}</b>
                <div class="abyss-stage-tags">
                  <span class="abyss-pill is-cls">${esc(d.clsInfo.emoji || '⚔️')} ${esc(ch.cls)}</span>
                  <span class="abyss-pill is-el" style="--elc:${esc(d.elCol)}">${esc(d.elInfo.emoji || '✦')} ${esc(ch.element)}</span>
                </div>
              </div>
            </div>
            <div class="abyss-stats" aria-label="Fighter stats">
              ${statBar('HP', d.st.maxHp, 3600, 'hp')}
              ${statBar('ATK', d.st.atk, 280, 'atk')}
              ${statBar('DEF', d.st.def, 280, 'def')}
              ${statBar('SPD', d.st.spd, 110, 'spd')}
            </div>
          </section>
          <div class="abyss-trio-panels">${gearAndMovesHtml(ch, d, true)}</div>
        </article>`;
      }).join('');

      shell(A().words.pickTitle || 'Choose hero', `
        <div class="abyss-build is-trio${rerollFlash ? ' is-fresh' : ''}">
          <div class="abyss-trio-grid" role="radiogroup" aria-label="Choose one of three champions">
            ${trioCards}
          </div>
        </div>`,
        { id: 'abyss-go', label: 'Continue ▸', sub: `Lock in ${selected.name}` },
        rootsButton);

      rerollFlash = 0;
      const entries = choices.map((_, i) => ({
        canvas: app().querySelector(`[data-stage-idx="${i}"]`),
        cfg: { seed: run.seed + i * 37, uCols: details[i].uCols, elCol: details[i].elCol },
      }));
      startBuildCanvases(entries, () => {
        const stillPc = window.innerWidth >= 960 && window.innerHeight >= 600;
        if (!stillPc && run && run.phase === 'build') { buildScreen(); return true; }
        return false;
      });

      bindInspect(app(), btn => {
        const idx = Number(btn.closest('[data-choice]').dataset.choice);
        return [choices[idx], details[idx]];
      }, true);

      const pickCard = idx => {
        if (idx === pickedIdx) return;
        pickedIdx = idx;
        X().selectChoice(run, idx);
        saveRun();
        const ch = choices[idx];
        app().querySelectorAll('.abyss-trio-card').forEach((cardEl, i) => {
          const on = i === idx;
          cardEl.classList.toggle('is-on', on);
          cardEl.setAttribute('aria-checked', String(on));
          const pill = cardEl.querySelector('.abyss-choice-pill');
          if (pill) pill.textContent = on ? '✓ SELECTED' : `OPTION ${i + 1}`;
        });
        const goSub = app().querySelector('#abyss-go small');
        if (goSub) goSub.textContent = `Lock in ${ch.name}`;
        const fabFace = app().querySelector('#abyss-party-btn .abyss-fab-face');
        if (fabFace) fabFace.innerHTML = host.icon(spriteOf(ch), 44);
        host.sfx?.('select');
      };

      app().querySelectorAll('.abyss-trio-card').forEach(cardEl => {
        cardEl.onclick = () => pickCard(+cardEl.dataset.choice);
        cardEl.onkeydown = e => {
          if (e.target !== cardEl) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickCard(+cardEl.dataset.choice); }
        };
      });
      app().querySelector('#abyss-go').onclick = () => { X().begin(run, pickedIdx, wallet()); saveRun(); show(); };
      return;
    }

    const hero = choices[pickedIdx] || run.fighters[0];
    const d = championDetails(hero);
    const draftStrip = choices.length > 1 ? `<div class="abyss-draft-row" role="tablist" aria-label="Choose one of three champions">
      ${choices.map((ch, i) => {
        const cCard = E().findCard(ch.card);
        const on = i === pickedIdx;
        return `<button type="button" class="abyss-draft-btn${on ? ' is-on' : ''}" data-choice="${i}" role="tab" aria-selected="${on}">
          <i class="abyss-draft-num">${i + 1}</i>
          <span class="abyss-draft-ico">${host.icon(spriteOf(ch), 28)}</span>
          <span class="abyss-draft-meta">
            <strong>${esc(ch.name)}</strong>
            <small>${cCard?.t ? `T${cCard.t} · ` : ''}${esc(ch.cls[0] + ch.cls.slice(1).toLowerCase())}</small>
          </span>
        </button>`;
      }).join('')}
    </div>` : '';

    shell(A().words.pickTitle || 'Choose hero', `
      <div class="abyss-build${rerollFlash ? ' is-fresh' : ''}${choices.length > 1 ? ' has-draft' : ''}">
        <section class="abyss-stage-card abyss-fighter" style="--elc:${esc(d.elCol)}">
          <div class="abyss-stage-view">
            <canvas class="abyss-stage-canvas" aria-hidden="true"></canvas>
            <div class="abyss-stage-badges">
              <span class="abyss-tier-badge">${d.card?.t ? `TIER ${d.card.t}` : 'ROLLED'}</span>
              <span class="abyss-uni-badge">${esc(d.uName)} · Lv ${hero.level}</span>
            </div>
            ${stageHero(hero,d,84)}
            <div class="abyss-stage-id">
              <b>${esc(hero.name)}</b>
              <div class="abyss-stage-tags">
                <span class="abyss-pill is-cls">${esc(d.clsInfo.emoji || '⚔️')} ${esc(hero.cls)}</span>
                <span class="abyss-pill is-el" style="--elc:${esc(d.elCol)}">${esc(d.elInfo.emoji || '✦')} ${esc(hero.element)}</span>
              </div>
            </div>
          </div>
          <div class="abyss-stats" aria-label="Fighter stats">
            ${statBar('HP', d.st.maxHp, 3600, 'hp')}
            ${statBar('ATK', d.st.atk, 280, 'atk')}
            ${statBar('DEF', d.st.def, 280, 'def')}
            ${statBar('SPD', d.st.spd, 110, 'spd')}
          </div>
        </section>

        <div class="abyss-build-panels">
          ${gearAndMovesHtml(hero, d, false)}
        </div>
        ${draftStrip}
      </div>`,
      { id: 'abyss-go', label: 'Continue ▸', sub: A().words.descend || 'Lock in & descend' },
      rootsButton);

    rerollFlash = 0;
    const canvas = app().querySelector('.abyss-stage-canvas');
    if (canvas) {
      startBuildCanvases([{ canvas, cfg: { seed: run.seed + pickedIdx * 37, uCols: d.uCols, elCol: d.elCol } }], () => {
        const nowPc = choices.length > 1 && window.innerWidth >= 960 && window.innerHeight >= 600;
        if (nowPc && run && run.phase === 'build') { buildScreen(); return true; }
        return false;
      });
    }

    bindInspect(app(), () => [hero, d], false);

    app().querySelectorAll('[data-choice]').forEach(btn => {
      btn.onclick = () => {
        const idx = +btn.dataset.choice;
        if (idx === pickedIdx) return;
        X().selectChoice(run, idx);
        saveRun();
        rerollFlash = 1;
        buildScreen();
      };
    });
    app().querySelector('#abyss-go').onclick = () => { X().begin(run, pickedIdx, wallet()); saveRun(); show(); };
  }

  function floorState(i) {
    if (i < run.depth || (i === run.depth && run.room.resolved)) return 'hit';
    if (i === run.depth) return 'now';
    if (i === run.depth + 1 && run.room.resolved && !X().pending(run)) return 'next';
    return 'ahead';
  }

  // Deterministic cosmetic hash from the run seed so cliff art & curve stay stable for a descent.
  const hash01 = (seed, n) => {
    let x = Math.imul((seed ^ (n * 0x9E3779B9)) >>> 0, 0x85EBCA6B) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xC2B2AE35) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };

  function floorSpot(i, n, wide, seed) {
    const perZone = Math.max(1, Math.round(n / 3));
    const z = Math.min(2, Math.floor(i / perZone));
    const k = i - z * perZone;
    const count = z === 2 ? Math.max(1, n - perZone * 2) : perZone;
    const frac = count < 2 ? 0.5 : k / (count - 1);
    const bands = wide ? [[6.0, 30.5], [38.5, 63.5], [72.0, 93.0]] : [[6.2, 30.2], [38.5, 63.5], [72.0, 93.0]];
    const [b0, b1] = bands[z];
    const along = +(b0 + frac * (b1 - b0)).toFixed(2);
    const jitter = (hash01(seed || 1, i * 17 + 5) - 0.5) * 9;
    if (wide) {
      if (i === 0) return { x: along, y: 34 };
      if (i === n - 1) return { x: along, y: 52 };
      const y = (i % 2 ? 69 : 30) + jitter * 0.6;
      return { x: along, y: +Math.max(25, Math.min(75, y)).toFixed(2) };
    }
    if (i === 0) return { x: 28, y: along };
    if (i === n - 1) return { x: 54, y: along };
    const base = i % 2 ? 73 : 27;
    const x = base + jitter * 0.8;
    return { x: +Math.max(21, Math.min(79, x)).toFixed(2), y: along };
  }

  function floorSpriteKey(preview, state) {
    const sp = A().sprites || {};
    if (preview.kind === 'loot' && state === 'hit' && sp.chestOpen) return sp.chestOpen;
    if (preview.lead) return spriteOf(preview.lead);
    return A().kinds[preview.kind]?.sprite || 'cls_FIGHTER';
  }

  function intelText(preview, state, ready, stand) {
    const info = A().kinds[preview.kind];
    const num = preview.depth + 1;
    if (preview.mystery) {
      if (preview.depth === stand && ready) return `<b>Floor ${run.depth + 1} cleared!</b> Next: Floor ${num} · Mystery (?) — rolls live when you step on it!`;
      const prefix = state === 'ahead' ? `<b>Scout · Floor ${num}</b>` : `<b>Floor ${num}</b>`;
      return `${prefix} · Mystery stop (?) — rolls live when you step on it!`;
    }
    if (preview.depth === stand && ready) {
      const lead = preview.lead ? ` · ${preview.lead.name}` : '';
      return `<b>Floor ${run.depth + 1} cleared!</b> Next: Floor ${num} · ${info.name}${lead}`;
    }
    const prefix = state === 'ahead' ? `<b>Scout · Floor ${num}</b>` : `<b>Floor ${num}</b>`;
    if (preview.kind === 'boss') {
      return `${prefix} · Boss · Lv ${preview.level}${preview.lead ? ` · ${preview.lead.name}` : ''}`;
    }
    if (preview.kind === 'fight' || preview.kind === 'elite') {
      const names = preview.foes.slice(0, 2).map(f => f.card).join(', ');
      const more = preview.foes.length > 2 ? ` +${preview.foes.length - 2}` : '';
      return `${prefix} · ${info.name} · Lv ${preview.level}${names ? ` · ${names}${more}` : ''}`;
    }
    if (preview.kind === 'recruit') {
      return `${prefix} · Recruit${preview.lead ? ` · ${preview.lead.name}` : ''} · Join or swap party`;
    }
    return `${prefix} · ${info.name} · ${info.line}`;
  }

  // Godot: replace with a layered CanvasLayer / Node2D chasm scene (3 depth strata, crystals, cosmic rift, path Line2D, GPUParticles2D, AnimatedSprite2D wildlife).
  function paintAbyssCanvas(canvas, cfg, timeSec, calm) {
    const rect = cfg.previewSize || canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = Math.round(rect.width), h = Math.round(rect.height);
    // Cap pixel dimension at 2800px so 2.25x zoomed chasm stays razor-sharp without straining mobile GPU memory.
    const dpr = Math.min(2, window.devicePixelRatio || 1, 2800 / Math.max(1, w, h));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);
    const wide = w > h * 1.15;
    const seed = cfg.seed;
    const INK = '#2a0f4a';

    // Shared lightning storm timing so deep-chasm shadows can react to lightning flashes
    let stormEnv = 0, stormId = 0, stormRift = false;
    if (!calm) {
      const stormCycle = 3.8;
      stormId = Math.floor((timeSec + 1.1) / stormCycle);
      const sAge = (timeSec + 1.1) % stormCycle;
      const sDur = 0.68;
      if (sAge < sDur) {
        const u = sAge / sDur;
        stormEnv = u < 0.18 ? u / 0.18 : u < 0.34 ? 0.38 : u < 0.56 ? 1 : Math.max(0, 1 - (u - 0.56) / 0.44);
        stormRift = stormId % 2 === 1;
      }
    }

    // Helper: deterministic jagged forked lightning bolt + endpoint spark burst (Godot: Line2D + GPUParticles2D)
    const drawLightningBolt = (x1, y1, x2, y2, glowCol, coreCol, alpha, bSeed) => {
      if (alpha <= 0.02) return;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const segs = 7;
      const ptsBolt = [{ x: x1, y: y1 }];
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const j = (hash01(bSeed, i * 13) - 0.5) * len * 0.24;
        ptsBolt.push({ x: x1 + dx * t + nx * j, y: y1 + dy * t + ny * j });
      }
      ptsBolt.push({ x: x2, y: y2 });
      const strokePath = arr => {
        g.beginPath();
        g.moveTo(arr[0].x, arr[0].y);
        for (let i = 1; i < arr.length; i++) g.lineTo(arr[i].x, arr[i].y);
        g.stroke();
      };
      g.save();
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.globalAlpha = alpha * 0.42; g.strokeStyle = glowCol; g.lineWidth = 9; strokePath(ptsBolt);
      g.globalAlpha = alpha * 0.88; g.strokeStyle = glowCol; g.lineWidth = 4; strokePath(ptsBolt);
      g.globalAlpha = alpha; g.strokeStyle = coreCol; g.lineWidth = 1.9; strokePath(ptsBolt);
      for (let b = 0; b < 2; b++) {
        const idx = 2 + b * 2;
        const p0 = ptsBolt[idx];
        const side = b % 2 ? 1 : -1;
        const fLen = len * (0.22 + hash01(bSeed, 90 + b) * 0.14);
        const fAng = Math.atan2(dy, dx) + side * (0.45 + hash01(bSeed, 110 + b) * 0.35);
        const p1 = { x: p0.x + Math.cos(fAng) * fLen * 0.55 + nx * side * 5, y: p0.y + Math.sin(fAng) * fLen * 0.55 + ny * side * 5 };
        const p2 = { x: p0.x + Math.cos(fAng) * fLen, y: p0.y + Math.sin(fAng) * fLen };
        g.globalAlpha = alpha * 0.72; g.strokeStyle = glowCol; g.lineWidth = 2.6; strokePath([p0, p1, p2]);
        g.globalAlpha = alpha * 0.9; g.strokeStyle = coreCol; g.lineWidth = 1.1; strokePath([p0, p1, p2]);
      }
      g.fillStyle = coreCol;
      for (let sp = 0; sp < 6; sp++) {
        const a = hash01(bSeed, 200 + sp) * Math.PI * 2;
        const dist = (1 - alpha * 0.4) * (8 + hash01(bSeed, 220 + sp) * 16);
        g.globalAlpha = alpha * 0.9;
        g.beginPath();
        g.arc(x2 + Math.cos(a) * dist, y2 + Math.sin(a) * dist, 1.5 + (sp % 2), 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    };

    // 1. Stratified chasm sky: Sunlit Ruin Shaft -> Crystal Cavern -> Cosmic Rift Core
    const bg = wide ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ffe07d');
    bg.addColorStop(0.14, '#ffb56b');
    bg.addColorStop(0.31, '#9850c8');
    bg.addColorStop(0.50, '#4f2094');
    bg.addColorStop(0.69, '#280f58');
    bg.addColorStop(0.86, '#430d6e');
    bg.addColorStop(1, '#140529');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle comic halftone dot pattern over chasm depth
    g.fillStyle = 'rgba(255,255,255,0.065)';
    const dotStep = wide ? 17 : 15;
    for (let y = 8; y < h; y += dotStep) {
      for (let x = (y % (dotStep * 2) ? 8 : 15); x < w; x += dotStep) {
        g.beginPath(); g.arc(x, y, 1.35, 0, Math.PI * 2); g.fill();
      }
    }

    // 2. Volumetric golden sunbeams pouring into Zone 1 (Ruin Shaft)
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let b = 0; b < 3; b++) {
      const sway = Math.sin(timeSec * 0.65 + b * 1.8) * 7;
      const beam = wide ? g.createLinearGradient(0, 0, w * 0.37, 0) : g.createLinearGradient(0, 0, 0, h * 0.36);
      beam.addColorStop(0, 'rgba(255, 251, 210, 0.5)');
      beam.addColorStop(0.6, 'rgba(255, 230, 140, 0.16)');
      beam.addColorStop(1, 'rgba(255, 230, 140, 0)');
      g.fillStyle = beam;
      g.beginPath();
      if (wide) {
        const y0 = h * (0.12 + b * 0.28) + sway;
        g.moveTo(0, y0); g.lineTo(0, y0 + h * 0.17);
        g.lineTo(w * 0.37, y0 + h * 0.27); g.lineTo(w * 0.37, y0 - h * 0.05);
      } else {
        const x0 = w * (0.16 + b * 0.26) + sway;
        g.moveTo(x0, 0); g.lineTo(x0 + w * 0.17, 0);
        g.lineTo(x0 + w * 0.29, h * 0.36); g.lineTo(x0 - w * 0.06, h * 0.36);
      }
      g.closePath(); g.fill();
    }
    g.restore();

    // 3. Zone 2 shimmering mana waterfall & Zone 3 cosmic nebula + starfield
    g.save();
    const fallGrad = wide
      ? g.createLinearGradient(w * 0.33, 0, w * 0.68, 0)
      : g.createLinearGradient(0, h * 0.33, 0, h * 0.69);
    fallGrad.addColorStop(0, 'rgba(94, 242, 255, 0)');
    fallGrad.addColorStop(0.5, 'rgba(94, 242, 255, 0.16)');
    fallGrad.addColorStop(1, 'rgba(255, 110, 200, 0)');
    g.fillStyle = fallGrad;
    for (let f = 0; f < 3; f++) {
      if (wide) g.fillRect(w * 0.34, h * (0.28 + f * 0.2), w * 0.34, 8 + f * 2);
      else g.fillRect(w * (0.36 + f * 0.13), h * 0.33, 9 + f * 2, h * 0.36);
      // Animated mana waterfall droplets & foaming splash mist (Godot: GPUParticles2D)
      for (let d = 0; d < 5; d++) {
        const flow = (timeSec * (0.42 + f * 0.08) + d * 0.2 + f * 0.13) % 1;
        const fx = wide ? w * (0.34 + flow * 0.34) : w * (0.36 + f * 0.13) + 4 + Math.sin(flow * 9 + d) * 2;
        const fy = wide ? h * (0.28 + f * 0.2) + 4 + Math.sin(flow * 9 + d) * 2 : h * (0.33 + flow * 0.35);
        g.fillStyle = `rgba(198, 253, 255, ${0.55 * Math.sin(flow * Math.PI)})`;
        g.beginPath(); g.arc(fx, fy, 2.1 + (d % 2) * 0.9, 0, Math.PI * 2); g.fill();
      }
      const mistR = 7 + 4 * Math.sin(timeSec * 3.4 + f * 2.1);
      const mx = wide ? w * 0.67 : w * (0.36 + f * 0.13) + 5;
      const my = wide ? h * (0.28 + f * 0.2) + 5 : h * 0.68;
      g.fillStyle = 'rgba(130, 245, 255, 0.16)';
      g.beginPath(); g.arc(mx, my, mistR, 0, Math.PI * 2); g.fill();
    }
    // Periodic cosmic shooting comet streaking through Rift Core
    {
      const cCycle = 4.4;
      const cId = Math.floor(timeSec / cCycle);
      const cAge = (timeSec % cCycle) / 0.95;
      if (!calm && cAge < 1) {
        const startV = 0.15 + hash01(seed, 370 + cId) * 0.65;
        const dir = cId % 2 ? 1 : -1;
        const x0 = wide ? w * (0.72 + hash01(seed, 380 + cId) * 0.1) : w * (dir > 0 ? 0.12 : 0.88);
        const y0 = wide ? h * startV : h * (0.71 + hash01(seed, 385 + cId) * 0.15);
        const x1 = x0 + (wide ? w * 0.22 : dir * w * 0.72);
        const y1 = y0 + (wide ? dir * h * 0.26 : h * 0.12);
        const cx = x0 + (x1 - x0) * cAge, cy = y0 + (y1 - y0) * cAge;
        const tx = cx - (x1 - x0) * 0.22, ty = cy - (y1 - y0) * 0.22;
        const fade = Math.sin(cAge * Math.PI);
        const cg = g.createLinearGradient(cx, cy, tx, ty);
        cg.addColorStop(0, `rgba(255, 252, 210, ${fade})`);
        cg.addColorStop(0.4, `rgba(255, 110, 215, ${0.78 * fade})`);
        cg.addColorStop(1, 'rgba(130, 80, 255, 0)');
        g.strokeStyle = cg; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, ty); g.stroke();
        // 4-point comet star head
        g.fillStyle = `rgba(255, 255, 235, ${fade})`;
        g.beginPath();
        g.moveTo(cx, cy - 6); g.lineTo(cx + 1.8, cy - 1.8); g.lineTo(cx + 6, cy);
        g.lineTo(cx + 1.8, cy + 1.8); g.lineTo(cx, cy + 6); g.lineTo(cx - 1.8, cy + 1.8);
        g.lineTo(cx - 6, cy); g.lineTo(cx - 1.8, cy - 1.8); g.closePath(); g.fill();
      }
    }
    // Zone 3 nebula clouds
    for (let n = 0; n < 3; n++) {
      const nx = wide ? w * (0.74 + n * 0.1) : w * (0.28 + n * 0.22);
      const ny = wide ? h * (0.28 + (n % 2) * 0.44) : h * (0.76 + n * 0.09);
      const nr = wide ? h * 0.34 : w * 0.34;
      const neb = g.createRadialGradient(nx, ny, 4, nx, ny, nr);
      neb.addColorStop(0, n % 2 ? 'rgba(255, 79, 167, 0.28)' : 'rgba(116, 86, 255, 0.26)');
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = neb;
      g.beginPath(); g.arc(nx, ny, nr, 0, Math.PI * 2); g.fill();
    }
    // Twinkling comic stars in Crystal Cavern & Rift Core
    for (let s = 0; s < 44; s++) {
      const u = 0.50 + hash01(seed, 300 + s) * 0.48;
      const v = 0.08 + hash01(seed, 400 + s) * 0.84;
      const sx = wide ? u * w : v * w;
      const sy = wide ? v * h : u * h;
      const twinkle = 0.4 + 0.6 * Math.sin(timeSec * (2.1 + (s % 4)) + s * 1.9);
      const r = 1 + (s % 3) * 0.85;
      g.fillStyle = s % 5 === 0 ? `rgba(255,224,102,${twinkle})` : s % 3 === 0 ? `rgba(130,245,255,${twinkle})` : `rgba(255,214,248,${twinkle})`;
      if (s % 5 === 0) {
        g.beginPath();
        g.moveTo(sx, sy - r * 2.4); g.lineTo(sx + r * 0.6, sy - r * 0.6); g.lineTo(sx + r * 2.4, sy);
        g.lineTo(sx + r * 0.6, sy + r * 0.6); g.lineTo(sx, sy + r * 2.4); g.lineTo(sx - r * 0.6, sy + r * 0.6);
        g.lineTo(sx - r * 2.4, sy); g.lineTo(sx - r * 0.6, sy - r * 0.6); g.closePath(); g.fill();
      } else {
        g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();

    // 3b. Occasional colossal eldritch leviathan shadow gliding through the deep chasm behind the cliffs
    // Godot: Parallax2D / CanvasLayer shadowy AnimatedSprite2D + ShaderMaterial rim-light on lightning
    {
      const eldCycle = 10.5;
      const eldDur = 6.2;
      const shifted = timeSec + 0.6;
      const passId = Math.floor(shifted / eldCycle);
      const eAge = (shifted % eldCycle) / eldDur;
      if (!calm && eAge < 1) {
        const dir = passId % 2 ? -1 : 1;
        const fade = Math.pow(Math.sin(eAge * Math.PI), 0.72);
        const S = wide ? Math.min(h * 0.25, w * 0.11) : Math.min(w * 0.27, h * 0.14);
        const drift = (eAge - 0.5) * 2;
        const depthBias = 0.60 + (passId % 3) * 0.055;
        const ex = wide
          ? w * depthBias + Math.sin(timeSec * 0.9 + passId) * 8
          : w * 0.5 + dir * drift * w * 0.38;
        const ey = wide
          ? h * 0.5 + dir * drift * h * 0.38
          : h * depthBias + Math.sin(eAge * Math.PI * 2) * 14;
        const breathe = 1 + 0.045 * Math.sin(timeSec * 2.1 + passId);
        const flashRim = stormEnv > 0.05
          ? (stormRift ? `rgba(255, 118, 214, ${(0.35 + stormEnv * 0.55) * fade})` : `rgba(110, 245, 255, ${(0.35 + stormEnv * 0.55) * fade})`)
          : `rgba(154, 78, 255, ${0.34 * fade})`;

        g.save();
        g.translate(ex, ey);
        // Subtle tilt along travel direction
        g.rotate(wide ? (dir > 0 ? 0.14 : -0.14) : dir * 0.12);

        // Vast abyssal shadow veil that dims the stars behind the titan
        const veil = g.createRadialGradient(0, 0, S * 0.2, 0, S * 0.2, S * 2.1);
        veil.addColorStop(0, `rgba(6, 1, 18, ${0.62 * fade})`);
        veil.addColorStop(0.6, `rgba(12, 2, 32, ${0.34 * fade})`);
        veil.addColorStop(1, 'rgba(6, 1, 18, 0)');
        g.fillStyle = veil;
        g.beginPath(); g.arc(0, S * 0.15, S * 2.1, 0, Math.PI * 2); g.fill();

        const bodyFill = `rgba(9, 2, 24, ${0.78 * fade})`;
        g.fillStyle = bodyFill;
        g.strokeStyle = flashRim;
        g.lineWidth = stormEnv > 0.05 ? 2.4 : 1.5;
        g.lineCap = 'round'; g.lineJoin = 'round';

        // 7 writhing sinuous eldritch tentacles spreading out and trailing below/behind
        for (let k = 0; k < 7; k++) {
          const frac = (k - 3) / 3; // -1 .. +1
          const baseX = frac * S * 0.68;
          const baseY = S * 0.22;
          const tLen = S * (1.25 + (1 - Math.abs(frac)) * 0.45);
          const wave1 = Math.sin(timeSec * 2.6 + k * 1.15 + passId) * S * 0.28;
          const wave2 = Math.cos(timeSec * 2.1 + k * 1.45) * S * 0.36;
          const tipX = baseX + frac * S * 0.72 + wave2 - dir * S * 0.18;
          const tipY = baseY + tLen;
          const c1x = baseX + frac * S * 0.3 + wave1;
          const c1y = baseY + tLen * 0.42;
          const c2x = baseX + frac * S * 0.58 - wave1 * 0.7;
          const c2y = baseY + tLen * 0.78;
          const thick = S * (0.14 - Math.abs(frac) * 0.03);

          g.beginPath();
          g.moveTo(baseX - thick, baseY);
          g.bezierCurveTo(c1x - thick * 0.65, c1y, c2x - thick * 0.3, c2y, tipX, tipY);
          g.bezierCurveTo(c2x + thick * 0.3, c2y, c1x + thick * 0.65, c1y, baseX + thick, baseY);
          g.closePath();
          g.fill();
          if (k === 0 || k === 3 || k === 6 || stormEnv > 0.15) g.stroke();
        }

        // Sweeping crown of asymmetrical horned eldritch crests
        for (const side of [-1, 1]) {
          // Outer great curved horn
          g.beginPath();
          g.moveTo(side * S * 0.55, -S * 0.15);
          g.quadraticCurveTo(side * S * 1.12, -S * 0.55, side * S * 0.92, -S * 1.12 * breathe);
          g.quadraticCurveTo(side * S * 0.78, -S * 0.62, side * S * 0.32, -S * 0.55);
          g.closePath();
          g.fill(); g.stroke();
          // Inner dorsal fin spine
          g.beginPath();
          g.moveTo(side * S * 0.24, -S * 0.58);
          g.quadraticCurveTo(side * S * 0.52, -S * 0.95, side * S * 0.34, -S * 1.28 * breathe);
          g.quadraticCurveTo(side * S * 0.16, -S * 0.88, side * S * 0.04, -S * 0.74);
          g.closePath();
          g.fill(); g.stroke();
        }

        // Colossal bulbous eldritch mantle / cranium
        g.beginPath();
        g.moveTo(-S * 0.74 * breathe, S * 0.26);
        g.bezierCurveTo(-S * 0.92 * breathe, -S * 0.36, -S * 0.54, -S * 0.92 * breathe, 0, -S * 0.96 * breathe);
        g.bezierCurveTo(S * 0.54, -S * 0.92 * breathe, S * 0.92 * breathe, -S * 0.36, S * 0.74 * breathe, S * 0.26);
        g.quadraticCurveTo(0, S * 0.52, -S * 0.74 * breathe, S * 0.26);
        g.closePath();
        g.fill(); g.stroke();

        // Cluster of 5 eerie glowing eldritch eyes that open, glance, and blink
        const wake = Math.min(1, Math.max(0, (eAge - 0.1) / 0.16)) * Math.min(1, Math.max(0, (0.9 - eAge) / 0.16));
        if (wake > 0.05) {
          const glanceX = Math.sin(timeSec * 1.1 + passId) * 2.2;
          const eyeSpecs = [
            [0, -S * 0.18, S * 0.18, S * 0.105, 0],        // central great slit eye
            [-S * 0.33, -S * 0.02, S * 0.10, S * 0.06, 0.25],
            [S * 0.33, -S * 0.02, S * 0.10, S * 0.06, -0.25],
            [-S * 0.22, -S * 0.42, S * 0.075, S * 0.048, -0.2],
            [S * 0.22, -S * 0.42, S * 0.075, S * 0.048, 0.2],
          ];
          for (let ei = 0; ei < eyeSpecs.length; ei++) {
            const [ox, oy, rx, ry, tilt] = eyeSpecs[ei];
            const blinkWin = (eAge > 0.46 + ei * 0.015 && eAge < 0.53 + ei * 0.015) ? 0.12 : 1;
            const openY = ry * wake * blinkWin;
            g.save();
            g.translate(ox, oy); g.rotate(tilt);
            // Soft eerie glow halo
            const eg = g.createRadialGradient(0, 0, 1, 0, 0, rx * 2.2);
            eg.addColorStop(0, ei === 0 ? `rgba(255, 224, 102, ${0.72 * fade * wake})` : `rgba(255, 79, 167, ${0.65 * fade * wake})`);
            eg.addColorStop(1, 'rgba(255, 79, 167, 0)');
            g.fillStyle = eg;
            g.beginPath(); g.arc(0, 0, rx * 2.2, 0, Math.PI * 2); g.fill();
            // Glowing eye sclera
            g.fillStyle = ei === 0 ? `rgba(255, 232, 126, ${0.95 * fade})` : `rgba(255, 110, 206, ${0.92 * fade})`;
            g.beginPath(); g.ellipse(0, 0, rx, Math.max(0.8, openY), 0, 0, Math.PI * 2); g.fill();
            // Sharp vertical eldritch slit pupil
            if (openY > 1.8) {
              g.fillStyle = `rgba(18, 4, 42, ${0.95 * fade})`;
              g.beginPath(); g.ellipse(glanceX * (ei === 0 ? 1 : 0.6), 0, Math.max(1.2, rx * 0.2), openY * 0.9, 0, 0, Math.PI * 2); g.fill();
            }
            g.restore();
          }
        }
        g.restore();
      }
    }

    // 4. Layered inked chasm cliff walls & ancient ruin masonry / obsidian teeth
    const drawWall = (side, depthScale, fill, stroke, steps, seedOff) => {
      g.beginPath();
      if (wide) {
        const yEdge = side < 0 ? 0 : h;
        g.moveTo(0, yEdge);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, x = t * w;
          const jagged = (0.045 + hash01(seed, seedOff + side * 40 + i) * 0.085) * h * depthScale;
          g.lineTo(x, side < 0 ? jagged : h - jagged);
        }
        g.lineTo(w, yEdge);
      } else {
        const xEdge = side < 0 ? 0 : w;
        g.moveTo(xEdge, 0);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, y = t * h;
          const jagged = (0.055 + hash01(seed, seedOff + side * 40 + i) * 0.085) * w * depthScale;
          g.lineTo(side < 0 ? jagged : w - jagged, y);
        }
        g.lineTo(xEdge, h);
      }
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); }
    };
    drawWall(-1, 1.55, 'rgba(42, 15, 74, 0.25)', null, 11, 500);
    drawWall(1, 1.55, 'rgba(42, 15, 74, 0.25)', null, 11, 520);

    const wallGrad = wide ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, '#d89b5a');
    wallGrad.addColorStop(0.29, '#9f6172');
    wallGrad.addColorStop(0.55, '#4b2585');
    wallGrad.addColorStop(1, '#1e093f');
    drawWall(-1, 0.92, wallGrad, INK, 16, 560);
    drawWall(1, 0.92, wallGrad, INK, 16, 580);

    // Carved ancient ruin blocks & emerald hanging vines in Zone 1
    g.save();
    g.strokeStyle = 'rgba(42, 15, 74, 0.35)';
    g.lineWidth = 1.5;
    for (let k = 0; k < 5; k++) {
      const u = 0.04 + k * 0.055;
      if (wide) {
        g.strokeRect(u * w, 0, w * 0.04, h * 0.06);
        g.strokeRect(u * w + 8, h * 0.94, w * 0.04, h * 0.06);
      } else {
        g.strokeRect(0, u * h, w * 0.065, h * 0.032);
        g.strokeRect(w * 0.935, u * h + 6, w * 0.065, h * 0.032);
      }
    }
    // Emerald hanging vines near the sunlit mouth
    if (!wide) {
      g.strokeStyle = '#3fb874'; g.lineWidth = 3; g.lineCap = 'round';
      for (const [vx, vh] of [[w * 0.09, h * 0.14], [w * 0.91, h * 0.17], [w * 0.12, h * 0.09]]) {
        g.beginPath(); g.moveTo(vx, 0);
        g.quadraticCurveTo(vx + Math.sin(timeSec + vx) * 4, vh * 0.5, vx - 3, vh);
        g.stroke();
        g.fillStyle = '#7be0a8';
        for (let ly = 14; ly < vh; ly += 14) {
          g.beginPath(); g.ellipse(vx + (ly % 28 ? 4 : -4), ly, 4.5, 2.3, ly % 28 ? 0.5 : -0.5, 0, Math.PI * 2); g.fill();
        }
      }
    }
    g.restore();

    // 5. Environmental props: flame torches in sconces, multi-spire crystal clusters, floating obsidian shards
    const drawCrystal = (cx, cy, ang, len, col, hi) => {
      g.save();
      g.translate(cx, cy); g.rotate(ang);
      g.beginPath();
      g.moveTo(-len * 0.28, 0); g.lineTo(-len * 0.18, -len * 0.72); g.lineTo(0, -len);
      g.lineTo(len * 0.22, -len * 0.65); g.lineTo(len * 0.26, 0); g.closePath();
      g.fillStyle = col; g.fill();
      g.beginPath();
      g.moveTo(-len * 0.18, -len * 0.72); g.lineTo(0, -len); g.lineTo(0, -len * 0.1); g.lineTo(-len * 0.22, 0); g.closePath();
      g.fillStyle = hi; g.fill();
      g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-len * 0.28, 0); g.lineTo(-len * 0.18, -len * 0.72); g.lineTo(0, -len);
      g.lineTo(len * 0.22, -len * 0.65); g.lineTo(len * 0.26, 0); g.closePath(); g.stroke();
      g.restore();
    };
    const drawCrystalCluster = (cx, cy, baseAng, size, col, hi) => {
      const glow = g.createRadialGradient(cx, cy, 2, cx, cy, size * 1.5);
      glow.addColorStop(0, col + '66'); glow.addColorStop(1, col + '00');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, size * 1.5, 0, Math.PI * 2); g.fill();
      const perpX = Math.cos(baseAng + Math.PI * 0.5) * 6;
      const perpY = Math.sin(baseAng + Math.PI * 0.5) * 6;
      drawCrystal(cx - perpX, cy - perpY, baseAng - 0.48, size * 0.72, col, hi);
      drawCrystal(cx + perpX, cy + perpY, baseAng + 0.46, size * 0.68, col, hi);
      drawCrystal(cx, cy, baseAng, size * 1.05, col, hi);
    };
    const drawFlameTorch = (tx, ty, phase) => {
      const flick = 0.9 + 0.14 * Math.sin(timeSec * 9 + phase);
      const glow = g.createRadialGradient(tx, ty - 4, 2, tx, ty - 4, 30 * flick);
      glow.addColorStop(0, 'rgba(255, 238, 128, 0.85)');
      glow.addColorStop(0.5, 'rgba(255, 132, 62, 0.35)');
      glow.addColorStop(1, 'rgba(255, 132, 62, 0)');
      g.fillStyle = glow; g.beginPath(); g.arc(tx, ty - 4, 30 * flick, 0, Math.PI * 2); g.fill();
      // Iron wall sconce cup
      g.fillStyle = '#4e3c6b'; g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(tx - 5, ty + 1); g.lineTo(tx + 5, ty + 1); g.lineTo(tx + 3, ty + 9); g.lineTo(tx - 3, ty + 9); g.closePath();
      g.fill(); g.stroke();
      // Outer orange flame tear
      g.fillStyle = '#ff7a3c';
      g.beginPath();
      g.moveTo(tx, ty - 11 * flick);
      g.quadraticCurveTo(tx + 7, ty - 2, tx, ty + 2);
      g.quadraticCurveTo(tx - 7, ty - 2, tx, ty - 11 * flick);
      g.fill(); g.stroke();
      // Inner bright yellow core
      g.fillStyle = '#fff18c';
      g.beginPath();
      g.moveTo(tx, ty - 6 * flick);
      g.quadraticCurveTo(tx + 3.5, ty - 1, tx, ty + 1);
      g.quadraticCurveTo(tx - 3.5, ty - 1, tx, ty - 6 * flick);
      g.fill();
      // Rising flickering ember sparks from each wall torch
      for (let e = 0; e < 3; e++) {
        const life = (timeSec * 0.85 + phase * 0.37 + e / 3) % 1;
        const ex = tx + Math.sin(life * 7 + phase + e * 2) * 5;
        const ey = ty - 9 - life * 24;
        g.fillStyle = life < 0.5 ? `rgba(255, 236, 128, ${1 - life})` : `rgba(255, 118, 54, ${(1 - life) * 0.9})`;
        g.beginPath(); g.arc(ex, ey, (1 - life) * 2.1 + 0.6, 0, Math.PI * 2); g.fill();
      }
    };

    for (let k = 0; k < 4; k++) {
      const u = 0.08 + k * 0.068;
      const side = k % 2 ? 1 : -1;
      const tx = wide ? u * w : (side < 0 ? w * 0.065 : w * 0.935);
      const ty = wide ? (side < 0 ? h * 0.11 : h * 0.89) : u * h;
      drawFlameTorch(tx, ty, k * 2.1);
    }
    const crystalNodes = [];
    for (let k = 0; k < 8; k++) {
      const u = 0.36 + k * 0.075;
      const side = k % 2 ? 1 : -1;
      const cx = wide ? u * w : (side < 0 ? w * 0.045 : w * 0.955);
      const cy = wide ? (side < 0 ? h * 0.065 : h * 0.935) : u * h;
      const ang = wide ? (side < 0 ? Math.PI : 0) : (side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const pink = k >= 5 || k % 3 === 1;
      crystalNodes.push({ x: cx, y: cy, pink });
      drawCrystalCluster(cx, cy, ang, wide ? 17 + (k % 3) * 3 : 20 + (k % 3) * 5, pink ? '#ff5db8' : '#4ce9ff', pink ? '#ffd1ef' : '#dcffff');
    }

    // 5b. Living background wildlife & occasional ambient chasm events (Godot: AnimatedSprite2D + GPUParticles2D)
    // (a) Zone 1 Ruin Shaft — swooping cave bat flock every ~6.4s
    {
      const batCycle = 6.4;
      const flockId = Math.floor((timeSec + 1.8) / batCycle);
      const prog = ((timeSec + 1.8) % batCycle) / 2.6;
      if (prog < 1) {
        const dir = flockId % 2 ? 1 : -1;
        const lane = 0.07 + hash01(seed, 610 + flockId) * 0.21;
        g.save();
        for (let b = 0; b < 3; b++) {
          const bp = prog - b * 0.065;
          if (bp < 0 || bp > 1) continue;
          const bx = wide ? w * (lane + Math.sin(bp * Math.PI * 2 + b) * 0.03) : (dir > 0 ? -12 + bp * (w + 24) : w + 12 - bp * (w + 24));
          const by = wide ? (dir > 0 ? -12 + bp * (h + 24) : h + 12 - bp * (h + 24)) : h * lane + Math.sin(bp * Math.PI * 3 + b * 1.4) * 14 + (b - 1) * 9;
          const flap = Math.sin(timeSec * 19 + b * 2.4) * 5.5;
          const alpha = Math.min(1, Math.sin(bp * Math.PI) * 3) * 0.92;
          g.globalAlpha = alpha;
          g.fillStyle = '#250b42';
          g.beginPath();
          g.moveTo(bx, by);
          g.quadraticCurveTo(bx - 6, by - 5 - flap, bx - 11.5, by + flap * 0.55);
          g.quadraticCurveTo(bx - 5, by + 2.5, bx, by + 3);
          g.quadraticCurveTo(bx + 5, by + 2.5, bx + 11.5, by + flap * 0.55);
          g.quadraticCurveTo(bx + 6, by - 5 - flap, bx, by);
          g.fill();
          // Tiny glowing yellow eyes
          g.fillStyle = '#ffe066';
          g.fillRect(bx - 2.3, by - 1, 1.7, 1.7);
          g.fillRect(bx + 0.8, by - 1, 1.7, 1.7);
        }
        g.restore();
      }
    }

    // (b) Zone 1 Ruin Shaft — occasional tumbling cliff pebbles & dust puff
    {
      const rockCycle = 5.6;
      const rId = Math.floor((timeSec + 0.9) / rockCycle);
      const rAge = ((timeSec + 0.9) % rockCycle) / 1.45;
      if (!calm && rAge < 1) {
        const side = rId % 2 ? 1 : -1;
        const rx0 = wide ? w * (0.08 + hash01(seed, 640 + rId) * 0.2) : (side < 0 ? w * 0.1 : w * 0.9);
        const ry0 = wide ? (side < 0 ? h * 0.12 : h * 0.88) : h * (0.05 + hash01(seed, 645 + rId) * 0.14);
        g.save();
        // Little dust cloud where pebbles broke loose
        if (rAge < 0.45) {
          g.fillStyle = `rgba(255, 232, 185, ${(0.45 - rAge) * 0.9})`;
          g.beginPath(); g.arc(rx0, ry0, 4 + rAge * 18, 0, Math.PI * 2); g.fill();
        }
        for (let p = 0; p < 3; p++) {
          const t = Math.max(0, rAge - p * 0.08);
          const px = rx0 - side * t * (10 + p * 6);
          const py = ry0 + t * t * 68 + p * 3;
          g.globalAlpha = Math.max(0, 1 - t * 1.15);
          g.fillStyle = '#5a324f'; g.strokeStyle = INK; g.lineWidth = 1.4;
          g.beginPath(); g.arc(px, py, 2.2 + (p % 2), 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();
      }
    }

    // (c) Zone 2 Crystal Cavern — drifting glowing mana jelly-wisps & occasional crystal resonance wave
    g.save();
    for (let j = 0; j < 2; j++) {
      const drift = (timeSec * (0.055 + j * 0.02) + j * 0.48) % 1;
      const jx = wide ? w * (0.37 + j * 0.16 + Math.sin(timeSec * 0.9 + j * 3) * 0.06) : w * (0.2 + ((j ? 1 - drift : drift) * 0.6));
      const jy = wide ? h * (0.2 + ((j ? 1 - drift : drift) * 0.6)) : h * (0.42 + j * 0.17) + Math.sin(timeSec * 2.1 + j * 2.7) * 10;
      const pulse = 0.85 + 0.2 * Math.sin(timeSec * 4.2 + j * 2);
      const col = j ? '#ff79d1' : '#5ef2ff';
      const glow = g.createRadialGradient(jx, jy, 1, jx, jy, 16 * pulse);
      glow.addColorStop(0, col + '99'); glow.addColorStop(1, col + '00');
      g.fillStyle = glow; g.beginPath(); g.arc(jx, jy, 16 * pulse, 0, Math.PI * 2); g.fill();
      // Trailing wiggly tendrils
      g.strokeStyle = col; g.lineWidth = 1.5; g.globalAlpha = 0.72;
      for (let t = -1; t <= 1; t++) {
        g.beginPath();
        g.moveTo(jx + t * 2.5, jy + 3);
        g.quadraticCurveTo(jx + t * 4 + Math.sin(timeSec * 7 + t + j) * 3, jy + 9, jx + t * 2 - Math.sin(timeSec * 5 + j) * 3, jy + 14);
        g.stroke();
      }
      // Translucent pulsing bell
      g.globalAlpha = 0.88;
      g.fillStyle = j ? '#ffd4f2' : '#d6feff';
      g.strokeStyle = INK; g.lineWidth = 1.6;
      g.beginPath(); g.arc(jx, jy, 5.2 * pulse, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    }
    // Crystal resonance shimmer sweeping from one crystal cluster to its neighbor
    {
      const resCycle = 4.6;
      const resId = Math.floor((timeSec + 2.2) / resCycle);
      const resAge = ((timeSec + 2.2) % resCycle) / 1.1;
      if (!calm && resAge < 1 && crystalNodes.length >= 6) {
        const src = crystalNodes[resId % 6];
        g.globalAlpha = Math.sin(resAge * Math.PI) * 0.6;
        g.strokeStyle = src.pink ? '#ff8be0' : '#7cf6ff';
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(src.x, src.y, 12 + resAge * 58, 0, Math.PI * 2); g.stroke();
      }
    }
    // (d) Blinking cavern creature eyes peeking out of dark cliff crevices
    {
      const eyeCycle = 5.0;
      const eId = Math.floor((timeSec + 0.5) / eyeCycle);
      const eAge = ((timeSec + 0.5) % eyeCycle) / 2.6;
      if (eAge < 1) {
        const side = eId % 2 ? 1 : -1;
        const u = 0.4 + hash01(seed, 670 + eId) * 0.36;
        const ex = wide ? w * u : (side < 0 ? w * 0.042 : w * 0.958);
        const ey = wide ? (side < 0 ? h * 0.045 : h * 0.955) : h * u;
        const blink = (eAge > 0.42 && eAge < 0.52) ? 0.15 : 1;
        const fade = Math.min(1, Math.sin(eAge * Math.PI) * 3.5);
        g.globalAlpha = fade * 0.95;
        g.fillStyle = eId % 3 === 0 ? '#67f3ff' : '#ffe066';
        g.beginPath(); g.ellipse(ex - 3.5, ey, 2.3, 1.5 * blink, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(ex + 3.5, ey, 2.3, 1.5 * blink, 0, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();

    // Floating shattered obsidian monoliths near Rift Core
    for (let m = 0; m < 4; m++) {
      const u = 0.72 + m * 0.065;
      const side = m % 2 ? 1 : -1;
      const bob = Math.sin(timeSec * 1.6 + m * 1.7) * 3;
      const mx = wide ? u * w : (side < 0 ? w * 0.14 : w * 0.86);
      const my = (wide ? (side < 0 ? h * 0.16 : h * 0.84) : u * h) + bob;
      g.save(); g.translate(mx, my); g.rotate((m - 1.5) * 0.25);
      g.fillStyle = '#31145c'; g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-7, -5); g.lineTo(5, -7); g.lineTo(8, 3); g.lineTo(-4, 7); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = '#ff6bc8'; g.fillRect(-2, -2, 4, 4);
      g.restore();
    }

    // Stratum horizon seams (labels are painted AFTER the path so nothing cuts across text!)
    const zoneNames = (A().zones || []).map(z => z.name.toUpperCase());
    for (const [idx, frac] of [[1, 0.34], [2, 0.68]]) {
      g.save();
      g.strokeStyle = idx === 1 ? 'rgba(103, 243, 255, 0.38)' : 'rgba(255, 110, 200, 0.4)';
      g.lineWidth = 2;
      g.setLineDash([6, 8]);
      g.beginPath();
      if (wide) { g.moveTo(w * frac, h * 0.08); g.lineTo(w * frac, h * 0.92); }
      else { g.moveTo(w * 0.08, h * frac); g.lineTo(w * 0.92, h * frac); }
      g.stroke();
      g.restore();
    }

    // 6. Compute pixel coordinates of all 12 floor points
    const pts = cfg.spots.map(p => ({ x: (wide ? p.lx : p.px) * w / 100, y: (wide ? p.ly : p.py) * h / 100 }));
    const boss = pts[pts.length - 1];
    const active = cfg.activeSpot
      ? { x: (wide ? cfg.activeSpot.lx : cfg.activeSpot.px) * w / 100, y: (wide ? cfg.activeSpot.ly : cfg.activeSpot.py) * h / 100 }
      : pts[cfg.stand];

    // 7. Cosmic Abyss Rift swirling behind Floor 12 (Boss) with crackling lightning arcs!
    if (boss) {
      g.save();
      const maxR = wide ? Math.min(w - boss.x - 6, h * 0.32, 54) : Math.min(h - boss.y - 8, w * 0.21, 60);
      const rr = Math.max(36, maxR);
      const pulse = 1 + 0.06 * Math.sin(timeSec * 3.1);
      const aura = g.createRadialGradient(boss.x, boss.y, rr * 0.12, boss.x, boss.y, rr * 1.55 * pulse);
      aura.addColorStop(0, 'rgba(255, 79, 167, 0.85)');
      aura.addColorStop(0.45, 'rgba(139, 70, 255, 0.52)');
      aura.addColorStop(1, 'rgba(139, 70, 255, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(boss.x, boss.y, rr * 1.55 * pulse, 0, Math.PI * 2); g.fill();

      g.translate(boss.x, boss.y);
      g.rotate(timeSec * 0.45);
      g.strokeStyle = 'rgba(255, 224, 102, 0.75)';
      g.lineWidth = 2.2;
      g.setLineDash([7, 6]);
      g.beginPath(); g.arc(0, 0, rr * 1.0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);

      // Inner counter-rotating cyan rune ring
      g.rotate(-timeSec * 0.85);
      g.strokeStyle = 'rgba(103, 243, 255, 0.6)';
      g.lineWidth = 1.6;
      g.setLineDash([3, 5]);
      g.beginPath(); g.arc(0, 0, rr * 0.76, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);

      // Jagged cosmic rift star-tear
      g.beginPath();
      const spikes = 16;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const rad = rr * (i % 2 ? 0.54 : 0.9) * (0.94 + 0.08 * Math.sin(timeSec * 4 + i));
        const rx = Math.cos(a) * rad, ry = Math.sin(a) * rad;
        if (i === 0) g.moveTo(rx, ry); else g.lineTo(rx, ry);
      }
      g.closePath();
      g.fillStyle = '#0e0428'; g.fill();
      g.strokeStyle = '#ff6bc8'; g.lineWidth = 3; g.stroke();
      // Crackling neon lightning arcs
      g.strokeStyle = '#ffe066'; g.lineWidth = 1.8;
      for (let z = 0; z < 3; z++) {
        const za = timeSec * 1.1 + z * 2.1;
        g.beginPath();
        g.moveTo(Math.cos(za) * rr * 0.5, Math.sin(za) * rr * 0.5);
        g.lineTo(Math.cos(za + 0.16) * rr * 0.82, Math.sin(za + 0.16) * rr * 0.82);
        g.lineTo(Math.cos(za - 0.08) * rr * 1.08, Math.sin(za - 0.08) * rr * 1.08);
        g.stroke();
      }
      // Expanding periodic gravity shockwave ring & inward-spiraling void motes
      if (!calm) {
        const sw = (timeSec * 0.24) % 1;
        if (sw < 0.55) {
          const p = sw / 0.55;
          g.strokeStyle = `rgba(255, 110, 210, ${(1 - p) * 0.7})`;
          g.lineWidth = 2.6 * (1 - p * 0.5);
          g.beginPath(); g.arc(0, 0, rr * (0.65 + p * 1.15), 0, Math.PI * 2); g.stroke();
        }
        for (let v = 0; v < 5; v++) {
          const pull = (timeSec * 0.45 + v * 0.2) % 1;
          const dist = rr * (1.55 - pull * 1.2);
          const ang = v * 1.26 + pull * 2.8 + timeSec * 0.6;
          g.fillStyle = v % 2 ? `rgba(255, 224, 102, ${Math.sin(pull * Math.PI) * 0.9})` : `rgba(110, 245, 255, ${Math.sin(pull * Math.PI) * 0.85})`;
          g.beginPath(); g.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 1.8 + (1 - pull) * 1.4, 0, Math.PI * 2); g.fill();
        }
      }
      g.restore();

      // Orbiting shadow rift phantoms (blinking neon eyes floating in the deep Rift Core)
      g.save();
      for (let ph = 0; ph < 2; ph++) {
        const orbitA = timeSec * (ph ? -0.45 : 0.38) + ph * 3.1;
        const ox = boss.x + Math.cos(orbitA) * (wide ? rr * 1.45 : Math.min(w * 0.34, rr * 1.9));
        const oy = boss.y + Math.sin(orbitA) * (wide ? Math.min(h * 0.36, rr * 1.1) : rr * 0.85);
        if (ox < 14 || ox > w - 14 || oy < 14 || oy > h - 14) continue;
        const blink = Math.sin(timeSec * 1.7 + ph * 4) > 0.93 ? 0.15 : 1;
        g.fillStyle = 'rgba(26, 8, 56, 0.72)';
        g.beginPath(); g.ellipse(ox, oy, 8, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = ph ? '#ff6bc8' : '#67f3ff';
        g.beginPath(); g.ellipse(ox, oy, 4.5, 2.2 * blink, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(ox, oy, 1.1 * blink, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }

    // 8. Smooth winding stepping-stone & glowing energy path through all floor points
    const sampleBezier = (a, b, t) => {
      const c1 = wide ? { x: (a.x + b.x) / 2, y: a.y } : { x: a.x, y: (a.y + b.y) / 2 };
      const c2 = wide ? { x: (a.x + b.x) / 2, y: b.y } : { x: b.x, y: (a.y + b.y) / 2 };
      const u = 1 - t;
      return {
        x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
        y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
      };
    };
    const traceSeg = (a, b) => {
      if (wide) { const cx = (a.x + b.x) / 2; g.bezierCurveTo(cx, a.y, cx, b.y, b.x, b.y); }
      else { const cy = (a.y + b.y) / 2; g.bezierCurveTo(a.x, cy, b.x, cy, b.x, b.y); }
    };
    const traceAll = (fromIdx, toIdx) => {
      if (toIdx <= fromIdx) return;
      g.beginPath();
      g.moveTo(pts[fromIdx].x, pts[fromIdx].y);
      for (let i = fromIdx; i < toIdx; i++) traceSeg(pts[i], pts[i + 1]);
    };

    // Chasm shadow + inked rune rail
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.save(); g.translate(0, 4); traceAll(0, pts.length - 1); g.strokeStyle = 'rgba(18, 5, 42, 0.42)'; g.lineWidth = 11; g.stroke(); g.restore();
    traceAll(0, pts.length - 1); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
    traceAll(0, pts.length - 1); g.strokeStyle = 'rgba(235, 206, 255, 0.45)'; g.lineWidth = 3; g.stroke();

    // Stepping-stone pebbles along every segment of the unified path
    const clearedTo = cfg.resolved ? cfg.depth : cfg.depth - 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const done = i < clearedTo;
      const isNextLeg = cfg.resolved && i === cfg.depth;
      const count = wide ? 5 : 5;
      for (let k = 1; k < count; k++) {
        const pt = sampleBezier(pts[i], pts[i + 1], k / count);
        g.fillStyle = done ? '#7be0a8' : isNextLeg ? '#ffe066' : '#f7e6ff';
        g.strokeStyle = INK; g.lineWidth = 1.8;
        g.beginPath(); g.arc(pt.x, pt.y, isNextLeg ? 4.0 : 3.2, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    }

    // Cleared trail: glowing electric mint-gold energy stream + traveling light orbs
    if (clearedTo >= 1) {
      traceAll(0, clearedTo); g.strokeStyle = '#7be0a8'; g.lineWidth = 5; g.stroke();
      for (let i = 0; i < clearedTo; i++) {
        const orbT = (timeSec * 0.7 + i * 0.31) % 1;
        const op = sampleBezier(pts[i], pts[i + 1], orbT);
        g.fillStyle = '#fff9c4';
        g.beginPath(); g.arc(op.x, op.y, 3.8, 0, Math.PI * 2); g.fill();
      }
    }

    // Active next leg beacon when current floor is resolved
    if (cfg.resolved && cfg.depth < pts.length - 1) {
      traceAll(cfg.depth, cfg.depth + 1); g.strokeStyle = '#ff4fa7'; g.lineWidth = 6; g.stroke();
      for (let b = 0; b < 3; b++) {
        const bt = (timeSec * 0.9 + b / 3) % 1;
        const bp = sampleBezier(pts[cfg.depth], pts[cfg.depth + 1], bt);
        g.fillStyle = '#ffe066'; g.strokeStyle = INK; g.lineWidth = 1.8;
        g.beginPath(); g.arc(bp.x, bp.y, 4.8, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    }
    g.restore();

    // 8b. Stratum plaques painted on the right rim (portrait) / top rim (landscape) so trail nodes never cover them
    for (const [idx, frac] of [[1, 0.34], [2, 0.68]]) {
      if (!zoneNames[idx]) continue;
      g.save();
      g.font = "400 12px 'Bebas Neue', Impact, sans-serif";
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = zoneNames[idx];
      const tw = g.measureText(txt).width + 14;
      const bx = wide ? w * (frac + 0.015) + tw / 2 : w - tw / 2 - 7;
      const by = wide ? 14 : h * frac;
      g.fillStyle = idx === 1 ? '#113063' : '#4a0d6e';
      g.strokeStyle = idx === 1 ? '#67f3ff' : '#ff82d6';
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(bx - tw / 2, by - 9, tw, 18, 9);
      g.fill(); g.stroke();
      g.fillStyle = '#fff';
      g.fillText(txt, bx, by + 0.5);
      g.restore();
    }

    // 9. Rotating comic sunburst halo & pulsing sonar ring behind active floor!
    if (active) {
      g.save();
      g.translate(active.x, active.y);
      const r0 = wide ? 44 : 48;
      g.save();
      g.rotate(timeSec * 0.65);
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = ((i + 0.45) / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, r0, a0, a1);
        g.closePath();
        g.fillStyle = i % 2 ? 'rgba(255, 79, 167, 0.36)' : 'rgba(255, 224, 102, 0.48)';
        g.fill();
      }
      g.restore();
      const wave = (timeSec * 0.85) % 1;
      g.strokeStyle = `rgba(255, 224, 102, ${(1 - wave) * 0.85})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, 24 + wave * 28, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // 10. Floating ambient dust motes, glowing crystal fireflies, and rift embers
    g.save();
    for (let p = 0; p < 28; p++) {
      const baseU = hash01(seed, 800 + p);
      const baseV = 0.12 + hash01(seed, 900 + p) * 0.76;
      const drift = (baseU + timeSec * (0.018 + (p % 4) * 0.007) * (baseU > 0.66 ? -1 : 1) + 10) % 1;
      const wob = Math.sin(timeSec * (1.7 + (p % 3) * 0.4) + p * 2.3) * 0.028;
      const px = wide ? drift * w : (baseV + wob) * w;
      const py = wide ? (baseV + wob) * h : drift * h;
      const shimmer = 0.55 + 0.45 * Math.sin(timeSec * 4.5 + p * 1.7);
      const col = drift < 0.34
        ? `rgba(255, 244, 170, ${0.85 * shimmer})`
        : drift < 0.68
          ? `rgba(110, 245, 255, ${0.88 * shimmer})`
          : `rgba(255, 118, 206, ${0.9 * shimmer})`;
      const pr = 1.6 + (p % 3) * 0.75;
      if (p % 4 === 0) {
        g.fillStyle = drift < 0.68 ? `rgba(110, 245, 255, ${0.22 * shimmer})` : `rgba(255, 110, 210, ${0.24 * shimmer})`;
        g.beginPath(); g.arc(px, py, pr * 2.6, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = col;
      g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
    }
    g.restore();

    // 11. Occasional dramatic forked chasm lightning storms (skipped in calm/reduced-motion)
    // Godot: AnimationPlayer + Line2D lightning + WorldEnvironment flash
    if (!calm && stormEnv > 0) {
      const env = stormEnv;
      const isRiftBolt = stormRift && boss;
      // Subtle atmospheric sky wash over the struck stratum
      g.save();
      g.fillStyle = isRiftBolt ? `rgba(255, 130, 224, ${env * 0.2})` : `rgba(128, 246, 255, ${env * 0.18})`;
      if (isRiftBolt) {
        if (wide) g.fillRect(w * 0.62, 0, w * 0.38, h); else g.fillRect(0, h * 0.62, w, h * 0.38);
      } else {
        if (wide) g.fillRect(w * 0.32, 0, w * 0.38, h); else g.fillRect(0, h * 0.32, w, h * 0.38);
      }
      g.restore();

      if (isRiftBolt) {
        // Twin dramatic forked bolts exploding outward from the Boss Rift into both chasm walls!
        const txL = wide ? w * (0.64 + hash01(seed, 950 + stormId) * 0.16) : w * 0.06;
        const tyL = wide ? h * 0.07 : h * (0.63 + hash01(seed, 960 + stormId) * 0.14);
        const txR = wide ? w * (0.72 + hash01(seed, 970 + stormId) * 0.18) : w * 0.94;
        const tyR = wide ? h * 0.93 : h * (0.66 + hash01(seed, 980 + stormId) * 0.14);
        drawLightningBolt(boss.x, boss.y, txL, tyL, '#ff4fa7', '#fff8d6', env, seed + stormId * 97);
        drawLightningBolt(boss.x, boss.y, txR, tyR, '#ffe066', '#ffffff', env * 0.92, seed + stormId * 131);
      } else if (crystalNodes.length >= 6) {
        const aNode = crystalNodes[(stormId * 2) % 6];
        const bNode = crystalNodes[(stormId * 2 + 1) % 6];
        drawLightningBolt(aNode.x, aNode.y, bNode.x, bNode.y, '#5ef2ff', '#ffffff', env, seed + stormId * 71);
      }
    }

    // 12. Interactive cyan radar ping when scouting any floor or trail node ahead
    const scoutPt = cfg.scoutSpot
      ? { x: (wide ? cfg.scoutSpot.lx : cfg.scoutSpot.px) * w / 100, y: (wide ? cfg.scoutSpot.ly : cfg.scoutSpot.py) * h / 100 }
      : (cfg.scout != null && pts[cfg.scout] ? pts[cfg.scout] : null);
    if (scoutPt) {
      const ping = (timeSec * 1.15) % 1;
      g.save();
      g.strokeStyle = `rgba(76, 233, 255, ${(1 - ping) * 0.9})`;
      g.lineWidth = 2.6;
      g.beginPath(); g.arc(scoutPt.x, scoutPt.y, 20 + ping * 24, 0, Math.PI * 2); g.stroke();
      g.restore();
    }

    // 13. Swirling Abyssal Mist Veil shrouding unrevealed lower strata (Godot: Parallax2D Fog + ShaderMaterial)
    const revZ = cfg.revealedZone != null ? cfg.revealedZone : 2;
    const prevZ = cfg.prevRevealedZone != null ? cfg.prevRevealedZone : revZ;
    const unveiling = !calm && prevZ < revZ && timeSec < 1.25;
    const drawMistCurtain = (seamFrac, alpha, sealLabel) => {
      if (alpha <= 0.02) return;
      g.save();
      g.globalAlpha = alpha;
      const edge = (wide ? w : h) * seamFrac;
      // Soft gradient transition into deep abyssal darkness
      const grad = wide
        ? g.createLinearGradient(edge - 42, 0, edge + 70, 0)
        : g.createLinearGradient(0, edge - 44, 0, edge + 74);
      grad.addColorStop(0, 'rgba(13, 4, 30, 0)');
      grad.addColorStop(0.45, 'rgba(15, 5, 36, 0.88)');
      grad.addColorStop(1, 'rgba(9, 2, 22, 0.97)');
      g.fillStyle = grad;
      if (wide) g.fillRect(edge - 42, 0, w - (edge - 42), h);
      else g.fillRect(0, edge - 44, w, h - (edge - 44));

      // Billowing dark-violet shadow clouds rolling along the threshold border
      const puffs = 9;
      for (let i = 0; i < puffs; i++) {
        const u = (i + 0.5) / puffs;
        const drift = Math.sin(timeSec * (0.9 + (i % 3) * 0.25) + i * 1.9) * 10;
        const pr = (wide ? h : w) * (0.11 + (i % 3) * 0.025);
        const px = wide ? edge + 14 + drift * 0.5 : u * w + drift;
        const py = wide ? u * h + drift : edge + 14 + drift * 0.5;
        const cg = g.createRadialGradient(px, py, 2, px, py, pr);
        cg.addColorStop(0, 'rgba(34, 12, 68, 0.94)');
        cg.addColorStop(0.65, 'rgba(18, 6, 40, 0.72)');
        cg.addColorStop(1, 'rgba(18, 6, 40, 0)');
        g.fillStyle = cg;
        g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
      }

      // Faint eerie eyes & drifting shadow wisps deep inside the shrouded void
      const span = (wide ? w : h) - (edge + 48);
      if (span > 40) {
        for (let m = 0; m < 6; m++) {
          const along = ((hash01(seed, 710 + m) + timeSec * 0.025 * (m % 2 ? 1 : -1) + 4) % 1);
          const deep = edge + 46 + hash01(seed, 730 + m) * Math.max(20, span - 30);
          const mx = wide ? deep : along * w;
          const my = wide ? along * h : deep;
          g.fillStyle = m % 2 ? 'rgba(145, 76, 255, 0.14)' : 'rgba(255, 92, 196, 0.12)';
          g.beginPath(); g.ellipse(mx, my, 32, 14, 0, 0, Math.PI * 2); g.fill();
        }
        // Subtle sealed depth plaque right inside the mist threshold
        if (sealLabel) {
          g.font = "400 13px 'Bebas Neue', Impact, sans-serif";
          g.textAlign = 'center'; g.textBaseline = 'middle';
          const tw = g.measureText(sealLabel).width + 20;
          const bx = wide ? Math.min(w - tw / 2 - 10, edge + 78) : w * 0.5;
          const by = wide ? h * 0.5 : Math.min(h - 24, edge + 54);
          g.fillStyle = 'rgba(23, 9, 48, 0.94)';
          g.strokeStyle = '#c47dff';
          g.lineWidth = 2;
          g.beginPath(); g.roundRect(bx - tw / 2, by - 13, tw, 26, 13); g.fill(); g.stroke();
          g.fillStyle = '#ffe066';
          g.fillText(sealLabel, bx, by + 0.5);
        }
      }
      g.restore();
    };

    if (revZ < 2) {
      const seam = revZ === 0 ? 0.34 : 0.68;
      const nextZone = (A().zones || [])[revZ + 1];
      const gateFloor = ((A().zones || [])[revZ]?.to ?? 3) + 1;
      const seal = `LOCKED · CLEAR FLOOR ${gateFloor} TO REVEAL ${(nextZone?.name || 'LOWER DEPTHS').toUpperCase()}`;
      drawMistCurtain(seam, 1, seal);
    }
    if (unveiling) {
      // Smoothly dissolve the previous mist curtain when crossing a stratum threshold!
      const prevSeam = prevZ === 0 ? 0.34 : 0.68;
      const fade = Math.max(0, 1 - timeSec / 1.25);
      drawMistCurtain(prevSeam + (1 - fade) * 0.08, fade, null);
    }

    g.restore();
  }

  // Render the attract strip once. Never mount the live map, roll champions or
  // write a save from the cabinet. Unexplored rooms have anonymous markers.
  function previewMap(seed, depth) {
    const canvas = document.createElement('canvas');
    const previewSize = { width: 268, height: 1050 };
    const n = A().rooms;
    const spots = Array.from({length:n}, (_,i) => {
      const {x,y} = floorSpot(i,n,false,seed);
      return {px:x,py:y};
    });
    paintAbyssCanvas(canvas, {seed, depth, stand:depth, spots, previewSize}, 0.6, true);
    const g = canvas.getContext('2d');
    g.scale(canvas.width / previewSize.width, canvas.height / previewSize.height);
    spots.forEach(({px,py},i) => {
      const x=px*previewSize.width/100, y=py*previewSize.height/100;
      g.fillStyle='#140c35';
      g.strokeStyle=i===depth ? '#fff48f' : i<depth ? '#74ffbb' : '#ff91e0';
      g.lineWidth=4;
      g.beginPath(); g.arc(x,y,21,0,Math.PI*2); g.fill(); g.stroke();
      g.font='900 24px monospace'; g.textAlign='center'; g.textBaseline='middle';
      g.fillStyle='#fff9dc'; g.fillText(i===n-1 ? '♛' : String(i+1),x,y+1);
    });
    return canvas;
  }

  function startMapCanvas(canvas, cfg) {
    stopAnim();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const start = performance.now();
    const frame = now => {
      if (!canvas.isConnected) { stopAnim(); return; }
      paintAbyssCanvas(canvas, cfg, calm ? 0.6 : Math.max(0, (now - start) / 1000), calm);
      if (!calm) rafId = requestAnimationFrame(frame);
    };
    resizeOn = () => { if (canvas.isConnected) paintAbyssCanvas(canvas, cfg, calm ? 0.6 : Math.max(0, (performance.now() - start) / 1000), calm); };
    window.addEventListener('resize', resizeOn);
    frame(start);
  }

  function partyHud(party, activeKind) {
    const coin = host.icon((A().sprites || {}).coin || 'ui_coin', 18);
    const heroes = party.map(c => {
      const h = hpInfo(c);
      const tone = h.pct <= 30 ? 'low' : h.pct <= 65 ? 'mid' : 'hi';
      return `<button type="button" class="abyss-mate" data-open-party="${esc(c.id)}" aria-label="Inspect ${esc(c.name)}">
        ${host.icon(spriteOf(c), 24)}
        <span class="abyss-mate-info">
          <b>${esc(c.name.split(' ')[0])}</b>
          <span class="abyss-hp is-${tone}"><i style="width:${h.pct}%"></i><em>${h.hp}/${h.max}</em></span>
        </span>
      </button>`;
    }).join('');
    return `<div class="abyss-hud" aria-label="Party and gold">
      <span class="abyss-kind-pill" data-kind="${esc(activeKind.key)}">${esc(activeKind.info.name)}</span>
      <div class="abyss-party">${heroes}</div>
      <span class="abyss-gold" aria-label="${run.gold} gold">${coin}<b>${run.gold}</b></span>
    </div>`;
  }

  function pointMap(previews, stand, revDepth) {
    const n = run.rooms.length;
    const hero = X().partyOf(run)[0];
    const heroFace = hero ? host.icon(spriteOf(hero), 28) : '';
    const sp = A().sprites || {};
    const mv = A().mapView || { zoomTall: 2.6, zoomWide: 2.45 };
    const zoomed = mapZoom === 'close';
    const spots = [];
    const points = previews.map((pv, i) => {
      const info = A().kinds[pv.kind], state = floorState(i);
      const open = state === 'now' || state === 'next';
      const veiled = i > revDepth;
      const myst = !!pv.mystery && state !== 'hit';
      const tall = floorSpot(i, n, false, run.seed), wide = floorSpot(i, n, true, run.seed);
      spots.push({ px: tall.x, py: tall.y, lx: wide.x, ly: wide.y });
      const art = myst
        ? '<span class="abyss-qmark" aria-hidden="true">?</span>'
        : host.icon(floorSpriteKey(pv, state), pv.kind === 'boss' ? 36 : 30);
      const crest = state === 'hit'
        ? '<s class="abyss-stamp" aria-hidden="true">✓</s>'
        : myst ? ''
        : pv.kind === 'boss'
          ? `<s class="abyss-crest is-boss" aria-hidden="true">${host.icon(sp.crown || 'ui_crown', 20)}</s>`
          : pv.kind === 'elite'
            ? `<s class="abyss-crest is-elite" aria-hidden="true">${host.icon(sp.skull || 'ui_skull', 18)}</s>`
            : pv.kind === 'recruit'
              ? '<s class="abyss-crest is-ally" aria-hidden="true">★</s>'
              : pv.kind === 'shop'
                ? '<s class="abyss-awning" aria-hidden="true"></s>'
                : '';
      const pawn = i === stand && heroFace
        ? `<span class="abyss-pawn${tall.x > 50 ? ' on-left' : ' on-right'}" aria-hidden="true"><u class="abyss-arrow">▼</u>${heroFace}<i class="abyss-you">YOU</i></span>`
        : '';
      const label = myst ? 'Mystery' : (info.short || info.name);
      const kindAttr = myst ? 'mystery' : pv.kind;
      const ariaName = myst ? 'Mystery stop' : info.name;
      return `<button type="button" class="abyss-point is-${state}${veiled ? ' is-veiled' : ''}${myst ? ' is-mystery' : ''}${pv.kind === 'boss' ? ' is-boss' : ''}${scout === i ? ' is-scout' : ''}${tall.x < 50 ? ' is-left' : ''}${wide.y < 50 ? ' is-high' : ''}" data-floor="${i}" data-kind="${esc(kindAttr)}"
        style="--px:${tall.x};--py:${tall.y};--lx:${wide.x};--ly:${wide.y}"
        ${veiled ? 'tabindex="-1" aria-hidden="true"' : `aria-current="${i === stand ? 'step' : 'false'}" aria-label="Floor ${i + 1}, ${esc(ariaName)}${state === 'hit' ? ', cleared' : open ? ', tap to enter' : ', tap to scout'}"`}>
        <span class="abyss-medallion" aria-hidden="true">${art}</span>
        ${crest}
        ${pawn}
        <b>${i + 1}</b>
        <small>${esc(label)}</small>
      </button>`;
    }).join('');

    // The symmetric cubic passes through the arithmetic midpoint at t = 0.5.
    const mids = spots.slice(1).map((b, i) => {
      const a = spots[i];
      return { px: (a.px+b.px)/2, py: (a.py+b.py)/2, lx: (a.lx+b.lx)/2, ly: (a.ly+b.ly)/2 };
    });
    const markers = mids.map((m, i) => {
      const current = stand === i + 0.5;
      const done = i < run.depth || (i === run.depth && run.room.crossing);
      return `<button class="abyss-mid${current ? ' current' : ''}" data-mid="${i}"
        style="--px:${m.px};--py:${m.py};--lx:${m.lx};--ly:${m.ly}"
        aria-label="Crossing after floor ${i+1}${done ? ', cleared' : ''}"
        ${i >= revDepth ? 'hidden' : ''} ${current ? 'aria-current="step"' : 'disabled'}><span>${done ? '✓' : '?'}</span></button>`;
    }).join('');
    const zones = `<span class="abyss-zone-tag z-0" aria-hidden="true">${esc((A().zones || [])[0]?.name || 'Ruin Shaft')}</span>`;
    const zoomLabel = zoomed ? (A().words.fullMap || 'Full map') : (A().words.zoomIn || 'Zoom in');
    return {
      spots,
      activeSpot: spots[stand] || mids[run.depth],
      html: `<div class="abyss-map ${zoomed ? 'is-zoomed' : 'is-full'}" id="abyss-map" style="--zoom-tall:${mv.zoomTall};--zoom-wide:${mv.zoomWide}" aria-label="Floor map">
        <div class="abyss-viewport" id="abyss-viewport">
          <div class="abyss-world" id="abyss-world">
            <canvas class="abyss-canvas" aria-hidden="true"></canvas>
            ${zones}
            ${points}${markers}
          </div>
        </div>
        <div class="abyss-map-tools">
          <button type="button" class="abyss-zoom-btn" id="abyss-zoom" aria-pressed="${!zoomed}">${zoomed ? '🗺️ ' : '🔎 '}${esc(zoomLabel)}</button>
        </div>
      </div>`,
    };
  }

  /** Live roulette roll overlay when stepping onto a "?" mystery floor stop. */
  function rollMysteryFloor(onEnter, minor) {
    const delta = minor && (minor.gems || minor.gold || minor.hp || 0);
    const line = minor && (delta ? (delta > 0 ? '+' : '') + delta +
      (minor.gems ? ' gems' : minor.gold ? ' gold' : ' HP') : 'No change');
    const res = minor || X().revealFloor(run, run.depth);
    if (!minor) saveRun();
    const finalKind = res.kind;
    const finalInfo = minor ? { ...minor, icon: '♦', sprite: 'ui_coin', line } : A().kinds[finalKind] || { name: 'Stop', icon: '✦', line: '' };
    const isCombat = finalKind === 'fight' || finalKind === 'elite' || finalKind === 'boss';
    const pool = (A().weights || []).map(([k]) => k).filter(k => A().kinds[k]);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const shellEl = app().querySelector('.abyss-shell');
    if (!shellEl) return onEnter();

    const ov = document.createElement('div');
    ov.className = 'abyss-roll';
    ov.innerHTML = `<div class="abyss-roll-card" role="dialog" aria-modal="true" aria-label="Rolling mystery stop">
      <small class="abyss-roll-kicker">${minor ? "CROSSING" : "FLOOR " + (run.depth + 1) + " · MYSTERY STOP"}</small>
      <div class="abyss-roll-reel">
        <span class="abyss-roll-ico">${host.icon(finalInfo.sprite || 'cls_SWORDSMAN', 44)}</span>
        <strong class="abyss-roll-name">${esc(finalInfo.name)}</strong>
      </div>
      <p class="abyss-roll-line">Rolling fate…</p>
      <button type="button" class="abyss-roll-go${isCombat ? ' is-fight' : ''}" id="abyss-roll-go" disabled>Rolling…</button>
    </div>`;
    shellEl.appendChild(ov);

    const icoEl = ov.querySelector('.abyss-roll-ico');
    const nameEl = ov.querySelector('.abyss-roll-name');
    const lineEl = ov.querySelector('.abyss-roll-line');
    const goBtn = ov.querySelector('#abyss-roll-go');
    const reelEl = ov.querySelector('.abyss-roll-reel');
    let done = false;

    const finishRoll = () => {
      if (done) return;
      done = true;
      icoEl.innerHTML = host.icon(finalInfo.sprite || 'cls_SWORDSMAN', 44);
      nameEl.textContent = `${finalInfo.icon} ${finalInfo.name}`;
      lineEl.textContent = finalInfo.guide || finalInfo.line;
      reelEl.classList.add('is-locked');
      goBtn.disabled = false;
      goBtn.textContent = minor ? "Continue ▸" : isCombat ? `⚔️ Fight now!` : `Enter ${finalInfo.short || finalInfo.name} ▸`;
      host.sfx?.(isCombat ? 'encounter' : 'coin');
    };

    goBtn.onclick = () => { if (ov.isConnected && done) { ov.remove(); onEnter(); } };

    if (calm || !pool.length) {
      finishRoll();
      return;
    }
    const delays = minor ? [50, 65, 85, 120] : [55, 60, 65, 75, 90, 110, 140, 180];
    let stepIdx = 0;
    const tick = () => {
      if (!ov.isConnected || done) return;
      if (stepIdx >= delays.length) return finishRoll();
      const k = pool[(stepIdx + run.depth) % pool.length];
      const info = minor ? { ...A().crossings[stepIdx % A().crossings.length], icon: "♦", sprite: "ui_coin" } : A().kinds[k];
      icoEl.innerHTML = host.icon(info.sprite || 'cls_SWORDSMAN', 44);
      nameEl.textContent = `${info.icon} ${info.name}`;
      host.sfx?.('blip', 0, stepIdx % 5);
      setTimeout(tick, delays[stepIdx++]);
    };
    tick();
  }

  function scrollCameraTo(viewport, spot, fromSpot) {
    if (!viewport || mapZoom !== 'close' || !spot) {
      if (viewport) { viewport.scrollTop = 0; viewport.scrollLeft = 0; }
      return;
    }
    const world = viewport.firstElementChild;
    if (!world) return;
    const wide = viewport.clientWidth > viewport.clientHeight * 1.15;
    const targetFor = sp => {
      if (!sp) return 0;
      if (wide) {
        const maxX = Math.max(0, world.scrollWidth - viewport.clientWidth);
        return Math.max(0, Math.min(maxX, (sp.lx / 100) * world.scrollWidth - viewport.clientWidth * 0.42));
      }
      const maxY = Math.max(0, world.scrollHeight - viewport.clientHeight);
      return Math.max(0, Math.min(maxY, (sp.py / 100) * world.scrollHeight - viewport.clientHeight * 0.42));
    };
    const dest = targetFor(spot);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const sameSpot = fromSpot && Math.abs(fromSpot.py - spot.py) < 0.01 && Math.abs(fromSpot.lx - spot.lx) < 0.01;
    if (calm || !fromSpot || sameSpot) {
      if (wide) viewport.scrollLeft = dest;
      else viewport.scrollTop = dest;
      return;
    }
    const fromPos = targetFor(fromSpot);
    if (wide) viewport.scrollLeft = fromPos;
    else viewport.scrollTop = fromPos;
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    const start = performance.now(), dur = 680;
    const step = now => {
      if (!viewport.isConnected || mapZoom !== 'close') { scrollRaf = 0; return; }
      const p = Math.min(1, Math.max(0, (now - start) / dur));
      const ease = 1 - Math.pow(1 - p, 3);
      const val = fromPos + (dest - fromPos) * ease;
      if (wide) viewport.scrollLeft = val;
      else viewport.scrollTop = val;
      if (p < 1) scrollRaf = requestAnimationFrame(step);
      else scrollRaf = 0;
    };
    scrollRaf = requestAnimationFrame(step);
  }

  function wireViewportDrag(viewport) {
    if (!viewport) return;
    let down = false, dragged = false, sx = 0, sy = 0, sl = 0, st = 0;
    viewport.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || mapZoom !== 'close') return;
      down = true; dragged = false;
      sx = e.clientX; sy = e.clientY;
      sl = viewport.scrollLeft; st = viewport.scrollTop;
    });
    viewport.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!dragged && Math.hypot(dx, dy) > 6) dragged = true;
      if (dragged) {
        viewport.scrollLeft = sl - dx;
        viewport.scrollTop = st - dy;
      }
    });
    const end = () => { down = false; if (dragged) setTimeout(() => { dragged = false; }, 0); };
    viewport.addEventListener('pointerup', end);
    viewport.addEventListener('pointercancel', end);
    viewport.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  function openQuitOverlay() {
    if (app().querySelector('.abyss-quit-bg')) return;
    const hero = X().partyOf(run)[0];
    const at = !X().pending(run) && run.room?.resolved && run.depth < run.rooms.length - 1 ? run.depth + 1 : run.depth;
    const sp = A().sprites || {};
    const wrap = document.createElement('div');
    wrap.className = 'abyss-quit-bg';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', A().words.quitTitle || 'Quit this run?');
    wrap.innerHTML = `<div class="abyss-quit-modal">
      <h2>${esc(A().words.quitTitle || 'Quit this run?')}</h2>
      ${hero ? `<div class="abyss-quit-who">
        ${host.icon(spriteOf(hero), 44)}
        <div>
          <strong>${esc(hero.name)}</strong>
          <small>Floor ${at + 1} / ${run.rooms.length} · ${host.icon(sp.coin || 'ui_coin', 14)} ${run.gold} gold</small>
        </div>
      </div>` : ''}
      <p>${esc(A().words.quitAsk || 'End this Abyss descent now? Your current run will be cleared and your adventure save stays untouched.')}</p>
      <div class="abyss-quit-actions">
        <button type="button" class="arc-go" id="abyss-quit-stay">${esc(A().words.keepGoing || 'Keep going')}</button>
        <button type="button" class="arc-back abyss-quit-danger" id="abyss-quit-yes">${esc(A().words.abandon || 'Quit run')}</button>
      </div>
    </div>`;
    const close = () => wrap.remove();
    wrap.onclick = e => { if (e.target === wrap) close(); };
    wrap.querySelector('#abyss-quit-stay').onclick = close;
    wrap.querySelector('#abyss-quit-yes').onclick = () => { close(); leave(true); };
    app().querySelector('.abyss-shell')?.appendChild(wrap);
    wrap.querySelector('#abyss-quit-stay')?.focus({ preventScroll: true });
  }

  function roomScreen() {
    const party = X().partyOf(run);
    const ready = !!run.room.resolved;
    const at = ready && run.depth < run.rooms.length - 1 ? run.depth + 1 : run.depth;
    const revZone = X().revealedZoneIdx(run);
    const revDepth = X().revealedDepth(run);
    if (scout != null && (typeof scout !== 'number' || scout < 0 || scout > revDepth)) scout = null;

    const previews = run.rooms.map((_, i) => X().floorPreview(run, i));
    const activePv = previews[at];
    const shownPv = scout != null ? previews[scout] : activePv;
    const mid = X().pending(run);
    const map = pointMap(previews, mid ? run.depth + 0.5 : at, revDepth);

    const sameRun = lastCamSeed === run.seed;
    const prevSpot = sameRun ? lastCamSpot : null;
    const prevRevZone = sameRun && lastRevealedZone != null ? lastRevealedZone : revZone;
    lastCamSeed = run.seed;
    lastCamSpot = map.activeSpot;
    lastRevealedZone = revZone;

    const activeKindKey = mid ? 'crossing' : activePv.mystery ? 'mystery' : activePv.kind;
    const activeKindInfo = mid ? { name: 'Crossing' } : activePv.mystery
      ? { name: 'Mystery ?', cta: 'Roll mystery stop' }
      : (A().kinds[activePv.kind] || A().kinds.fight);

    const isCombat = !activePv.mystery && (activePv.kind === 'fight' || activePv.kind === 'elite' || activePv.kind === 'boss');
    const finish = ready && run.depth === run.rooms.length - 1;
    const right = finish
      ? { id: 'abyss-act', label: 'Finish ▸', sub: 'Boss defeated' }
      : mid ? { id: 'abyss-act', label: 'Roll crossing', sub: `Before floor ${at + 1}` }
      : activePv.mystery
      ? { id: 'abyss-act', label: '🎲 Roll Stop', sub: `Floor ${at + 1} · Mystery ?`, fight: false }
      : isCombat
        ? {
            id: 'abyss-act',
            label: activePv.kind === 'boss' ? '👑 Fight' : '⚔️ Fight',
            sub: activePv.kind === 'boss' ? `Boss · Floor ${at + 1}` : activePv.kind === 'elite' ? `Elite · Floor ${at + 1}` : `Floor ${at + 1}${activePv.lead ? ` · ${activePv.lead.name}` : ''}`,
            fight: true,
          }
        : {
            id: 'abyss-act',
            label: 'Continue ▸',
            sub: ready ? `Floor ${at + 1} · ${activeKindInfo.name}` : `${activeKindInfo.cta || activeKindInfo.name}`,
            fight: false,
          };

    const intel = finish ? `Descent cleared · +${run.room.gems || 0} gems`
      : mid ? `Floor ${at} cleared${run.room.gems ? ' · +' + run.room.gems + ' gems' : ''} · Roll the small diamond`
      : intelText(shownPv, floorState(shownPv.depth), ready, at);
    shell(mid ? `Crossing · ${at} → ${at+1}` : `Floor ${at + 1} / ${run.rooms.length}`, `
      ${partyHud(party, { key: activeKindKey, info: activeKindInfo })}
      ${map.html}
      <p class="abyss-intel" id="abyss-intel" role="status">${intel}</p>`,
      right, `<span class="abyss-lock-pill">♦ ${wallet().gems}</span>`);

    const mapEl = app().querySelector('#abyss-map');
    const viewport = app().querySelector('#abyss-viewport');
    const canvas = app().querySelector('.abyss-canvas');
    const mapCfg = {
      seed: run.seed, spots: map.spots, depth: run.depth, resolved: ready, stand: at,
      activeSpot: map.activeSpot, scoutSpot: scout != null ? map.spots[scout] : null,
      revealedZone: revZone, prevRevealedZone: prevRevZone,
    };
    if (canvas) startMapCanvas(canvas, mapCfg);
    wireViewportDrag(viewport);
    requestAnimationFrame(() => scrollCameraTo(viewport, map.activeSpot, prevSpot));
    const prevResize = resizeOn;
    if (prevResize) {
      window.removeEventListener('resize', prevResize);
      resizeOn = () => {
        prevResize();
        if (viewport?.isConnected) scrollCameraTo(viewport, map.activeSpot, null);
      };
      window.addEventListener('resize', resizeOn);
    }

    const zoomBtn = app().querySelector('#abyss-zoom');
    if (zoomBtn) {
      zoomBtn.onclick = () => {
        mapZoom = mapZoom === 'close' ? 'full' : 'close';
        const zoomed = mapZoom === 'close';
        mapEl.classList.toggle('is-zoomed', zoomed);
        mapEl.classList.toggle('is-full', !zoomed);
        zoomBtn.setAttribute('aria-pressed', String(!zoomed));
        zoomBtn.textContent = `${zoomed ? '🗺️ ' : '🔎 '}${zoomed ? (A().words.fullMap || 'Full map') : (A().words.zoomIn || 'Zoom in')}`;
        requestAnimationFrame(() => {
          if (canvas) paintAbyssCanvas(canvas, mapCfg, 0.6, false);
          scrollCameraTo(viewport, map.activeSpot, null);
        });
      };
    }

    let busy = false;
    const stepIntoActive = () => {
      scout = null;
      if (busy || !mapEl.isConnected) return;
      if (mid) {
        const result = X().rollCrossing(run);
        if (!result) return;
        busy = true;
        saveRun();
        return rollMysteryFloor(show, result);
      }
      if (run.room.resolved) {
        const res = X().tryExit(run);
        saveRun();
        if (res.event === 'won') return show();
      }
      if (X().isMystery(run, run.depth)) {
        busy = true;
        return rollMysteryFloor(() => useFeature());
      }
      return useFeature();
    };

    const hitFloor = i => {
      if (i > revDepth) return;
      if (i === at && !mid) return stepIntoActive();
      scout = scout === i ? null : i;
      mapCfg.scoutSpot = scout != null ? map.spots[scout] : null;
      app().querySelectorAll('.abyss-point').forEach(el => el.classList.toggle('is-scout', +el.dataset.floor === scout));
      const pv = previews[scout != null ? scout : at];
      const bar = app().querySelector('#abyss-intel');
      if (bar) bar.innerHTML = intelText(pv, floorState(pv.depth), ready, at);
    };

    if (mid) app().querySelector('.abyss-mid.current').onclick = stepIntoActive;
    app().querySelector('#abyss-act').onclick = () => stepIntoActive();
    app().querySelectorAll('[data-floor]').forEach(b => b.onclick = () => hitFloor(+b.dataset.floor));
    app().querySelectorAll('[data-open-party]').forEach(b => b.onclick = () => setTray('party', b.dataset.openParty));
  }

  function useFeature() {
    const kind = X().currentKind(run);
    if ((kind === 'fight' || kind === 'elite' || kind === 'boss') && !X().isCurrentResolved(run)) return host.fight(run);
    if (kind === 'shop') return shopScreen();
    if (kind === 'rest') return restScreen();
    if (kind === 'recruit') return recruitScreen();
    if (kind === 'loot') { X().takeCache(run); saveRun(); return show(); }
    if (kind === 'summon') return summonScreen();
    if (kind === 'find') return findScreen();
    if (kind === 'minigame') return minigameScreen();
    if (kind === 'shrine') return shrineScreen();
    roomScreen();
  }

  function pickFighter(then) {
    const party = X().partyOf(run);
    if (party.length === 1) return then(party[0].id);
    shell('Who takes it?', `<div class="abyss-list">${party.map(c => fighterCard(c, true)).join('')}</div>`,
      { id: 'abyss-cancel', label: 'Continue ▸', sub: 'Back to map' });
    app().querySelector('#abyss-cancel').onclick = () => show();
    app().querySelectorAll('[data-pick]').forEach(b => b.onclick = () => then(b.dataset.pick));
  }

  // Resolve real effect summaries + current equipped comparison for any Shop or Loot item.
  function itemDetails(item, fighter) {
    const sp = A().sprites || {};
    if (item.kind === 'heal') {
      const party = X().partyOf(run);
      const missing = party.reduce((sum, c) => { const h = hpInfo(c); return sum + (h.max - h.hp); }, 0);
      return {
        tag: 'HEAL', tone: 'heal', icon: 'f_fireplace',
        short: missing ? `Restore +${missing} HP` : 'Full party HP',
        full: missing ? `Restores all ${party.length} party fighter${party.length > 1 ? 's' : ''} to full HP (+${missing} HP total).` : 'Restores the entire party to full HP. Everyone is already at full health.',
        nowName: null, nowShort: null,
      };
    }
    if (item.kind === 'upgrade') {
      const st = fighter ? E().charStats(fighter) : null;
      const key = item.stat === 'hp' ? 'maxHp' : item.stat;
      const cur = st ? st[key] : 0;
      const label = item.stat === 'hp' ? 'MAX HP' : item.stat.toUpperCase();
      return {
        tag: 'BOOST', tone: 'upgrade', icon: sp.coin || 'ui_coin',
        short: `+${item.amount} ${label}`,
        full: `Permanently boosts ${fighter ? fighter.name : 'one fighter'}'s ${label} by +${item.amount} for this descent${st ? ` (${cur} → ${cur + item.amount})` : ''}.`,
        nowName: st ? `${label} ${cur}` : null,
        nowShort: st ? `${cur} → ${cur + item.amount}` : null,
      };
    }
    if (item.kind === 'title') {
      const obj = E().findTitle(item.name);
      const sum = formatTitleSummary(obj);
      const curName = fighter?.gear?.title || null;
      const curSum = curName ? formatTitleSummary(E().findTitle(curName)) : null;
      return {
        tag: 'TITLE', tone: 'title', icon: sp.crown || 'ui_crown',
        short: sum.short, full: sum.full,
        uni: obj?.u ? D().universeName(obj.u) : '',
        nowName: curName || 'None', nowShort: curSum ? curSum.short : 'Empty slot',
      };
    }
    if (item.kind === 'arm') {
      const obj = E().findArm(item.name);
      const sum = formatArmSummary(obj);
      const curName = fighter?.gear?.arm || null;
      const curSum = curName ? formatArmSummary(E().findArm(curName)) : null;
      return {
        tag: 'ARM', tone: 'arm', icon: 'cls_SWORDSMAN',
        short: sum.short, full: sum.full,
        uni: obj?.u ? D().universeName(obj.u) : '',
        nowName: curName || 'None', nowShort: curSum ? curSum.short : 'Empty slot',
      };
    }
    const obj = E().findPet(item.name);
    const sum = formatPetSummary(obj);
    const curName = fighter?.gear?.pet || null;
    const curSum = curName ? formatPetSummary(E().findPet(curName)) : null;
    return {
      tag: 'SUMMON', tone: 'pet', icon: sp.flag || 'ui_flag',
      short: sum.short, full: sum.full,
      uni: obj?.u ? D().universeName(obj.u) : '',
      nowName: curName || 'None', nowShort: curSum ? curSum.short : 'Empty slot',
    };
  }

  function partyPickerRow(party, activeId) {
    return `<div class="abyss-target-row" role="group" aria-label="Target fighter">
      ${party.map(c => {
        const h = hpInfo(c);
        const on = c.id === activeId;
        return `<button type="button" class="abyss-target-chip${on ? ' is-on' : ''}" data-target="${esc(c.id)}">
          ${host.icon(spriteOf(c), 22)}
          <span><b>${esc(c.name.split(' ')[0])}</b><small>${h.hp}/${h.max}</small></span>
        </button>`;
      }).join('')}
    </div>`;
  }

  function compareBoxHtml(item, info, fighter, actionHtml) {
    if (!item || !info) return `<section class="abyss-compare"><p class="abyss-compare-full">Tap any item above to inspect its full effect.</p>${actionHtml || ''}</section>`;
    const isGear = item.kind === 'title' || item.kind === 'arm' || item.kind === 'pet';
    const isBoost = item.kind === 'upgrade';
    return `<section class="abyss-compare" id="abyss-compare" role="status">
      <div class="abyss-compare-head">
        <span class="abyss-tag is-${esc(info.tone)}">${esc(info.tag)}</span>
        <strong>${esc(item.name || info.short)}</strong>
        ${info.uni ? `<em class="abyss-compare-uni">${esc(info.uni)}</em>` : ''}
      </div>
      <p class="abyss-compare-full">${esc(info.full)}</p>
      ${isGear && fighter ? `<div class="abyss-swap-grid">
        <div class="abyss-swap-col is-old"><small>REPLACES (${esc(fighter.name.split(' ')[0])})</small><b>${esc(info.nowName)}</b><span>${esc(info.nowShort)}</span></div>
        <i class="abyss-swap-arrow" aria-hidden="true">→</i>
        <div class="abyss-swap-col is-new"><small>NEW ${esc(info.tag)}</small><b>${esc(item.name)}</b><span>${esc(info.short)}</span></div>
      </div>` : isBoost && info.nowShort ? `<div class="abyss-boost-line"><span>${esc(fighter.name)}</span><b>${esc(info.nowShort)}</b></div>` : ''}
      ${actionHtml || ''}
    </section>`;
  }

  function lootScreen(selIdx, targetId) {
    const party = X().partyOf(run);
    const offers = run.offers || [];
    const who = party.find(c => c.id === targetId) || party[0];
    const idx = Math.max(0, Math.min(offers.length - 1, selIdx || 0));
    const chosen = offers[idx] || null;
    const chosenInfo = chosen ? itemDetails(chosen, who) : null;
    const sp = A().sprites || {};

    shell('Loot', `
      <div class="abyss-stall">
        <section class="abyss-stall-banner is-loot">
          <span class="abyss-stall-npc">${host.icon('o_chest_open', 42)}</span>
          <div class="abyss-stall-copy">
            <strong>Abyssal Cache</strong>
            <small>Pick one reward. Gear replaces what the chosen fighter wears.</small>
          </div>
          ${partyPickerRow(party, who.id)}
        </section>
        <div class="abyss-stall-main">
          <div class="abyss-stock-list" role="listbox" aria-label="Loot choices">
            ${offers.map((o, i) => {
              const info = itemDetails(o, who);
              const title = o.kind === 'upgrade' ? `+${o.amount} ${o.stat.toUpperCase()}` : o.name;
              const on = i === idx;
              return `<button type="button" class="abyss-stock-row is-${esc(info.tone)}${on ? ' is-sel' : ''}" data-offer="${i}" aria-selected="${on}">
                <span class="abyss-gear-ico">${host.icon(info.icon, 22)}</span>
                <span class="abyss-stock-meta">
                  <span class="abyss-stock-top"><small>${esc(info.tag)}</small><strong>${esc(title)}</strong></span>
                  <em class="abyss-stock-desc">${esc(info.short)}</em>
                </span>
                <span class="abyss-price-pill is-free">FREE</span>
              </button>`;
            }).join('')}
          </div>
          ${compareBoxHtml(chosen ? { ...chosen, name: chosen.kind === 'upgrade' ? `+${chosen.amount} ${chosen.stat.toUpperCase()}` : chosen.name } : null, chosenInfo, who)}
        </div>
      </div>`,
      { id: 'abyss-take-loot', label: 'Continue ▸', sub: chosen ? `Take ${chosen.kind === 'upgrade' ? 'boost' : chosenInfo.tag.toLowerCase()}` : 'Take loot', disabled: !chosen },
      `<span class="abyss-head-acts">${run.pacts.recast ? '<button class="abyss-head-pill" id="recast">Reroll</button>' : ''}<button type="button" class="abyss-head-pill" id="abyss-skip">Leave it</button><span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span></span>`);

    app().querySelector('#recast')?.addEventListener('click', () => {
      if (X().rerollLoot(run)) { saveRun(); lootScreen(); }
    });
    app().querySelector('#abyss-skip').onclick = () => { X().skipLoot(run); saveRun(); show(); };
    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => lootScreen(idx, b.dataset.target));
    app().querySelectorAll('[data-offer]').forEach(b => b.onclick = () => lootScreen(+b.dataset.offer, who.id));
    app().querySelector('#abyss-take-loot').onclick = () => {
      if (!chosen) return;
      X().applyOffer(run, who.id, chosen);
      saveRun();
      show();
    };
  }

  function shopScreen(selId, targetId) {
    const stock = X().openShop(run);
    saveRun();
    const party = X().partyOf(run);
    const who = party.find(c => c.id === targetId) || party[0];
    const picked = stock.find(x => x.id === selId) || stock.find(x => !x.sold) || stock[0] || null;
    const pickedInfo = picked ? itemDetails(picked, who) : null;
    const canBuy = !!(picked && !picked.sold && run.gold >= picked.price);
    const sp = A().sprites || {};
    const coinSm = host.icon(sp.coin || 'ui_coin', 14);
    const buyBtn = `<button type="button" class="abyss-buy-inline" id="abyss-buy-sel"${canBuy ? '' : ' disabled'}>${!picked || picked.sold ? 'Sold out' : run.gold < picked.price ? `Need ${picked.price}g` : `Buy · ${picked.price}g`}</button>`;

    shell('Shop', `
      <div class="abyss-stall">
        <section class="abyss-stall-banner is-shop">
          <s class="abyss-stall-awning" aria-hidden="true"></s>
          <span class="abyss-stall-npc">${host.icon('npc_merchant', 42)}</span>
          <div class="abyss-stall-copy">
            <strong>Abyss Merchant</strong>
            <small>Tap any item to see its effect &amp; compare before buying.</small>
          </div>
          ${partyPickerRow(party, who.id)}
        </section>
        <div class="abyss-stall-main">
          <div class="abyss-stock-list" role="listbox" aria-label="Shop inventory">
            ${stock.map(item => {
              const info = itemDetails(item, who);
              const on = picked && picked.id === item.id;
              const poor = !item.sold && run.gold < item.price;
              return `<button type="button" class="abyss-stock-row is-${esc(info.tone)}${on ? ' is-sel' : ''}${item.sold ? ' is-sold' : ''}${poor ? ' is-poor' : ''}" data-select="${esc(item.id)}" aria-selected="${on}">
                <span class="abyss-gear-ico">${host.icon(info.icon, 22)}</span>
                <span class="abyss-stock-meta">
                  <span class="abyss-stock-top"><small>${esc(info.tag)}</small><strong>${esc(item.name)}</strong></span>
                  <em class="abyss-stock-desc">${esc(info.short)}</em>
                </span>
                <span class="abyss-price-pill${item.sold ? ' is-sold' : poor ? ' is-poor' : ''}">${item.sold ? 'SOLD' : `${coinSm}<b>${item.price}</b>`}</span>
              </button>`;
            }).join('')}
          </div>
          ${compareBoxHtml(picked, pickedInfo, who, buyBtn)}
        </div>
      </div>`,
      { id: 'abyss-leave-shop', label: 'Continue ▸', sub: 'Leave shop' },
      `<span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span>`);

    app().querySelector('#abyss-leave-shop').onclick = () => { X().leaveShop(run); saveRun(); show(); };
    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => shopScreen(picked?.id, b.dataset.target));
    app().querySelectorAll('[data-select]').forEach(b => b.onclick = () => shopScreen(b.dataset.select, who.id));
    app().querySelector('#abyss-buy-sel').onclick = () => {
      if (!canBuy) return;
      const r = X().buy(run, picked.id, picked.kind === 'heal' ? run.heroId : who.id);
      if (!r.ok) host.toast(r.why);
      saveRun();
      shopScreen(picked.id, who.id);
    };
  }

  function restScreen() {
    const done = X().isCurrentResolved(run);
    shell('Rest', `<section class="arc-press abyss-hero"><p>${done ? 'You already rested here.' : 'The party can recover here once.'}</p>
      <div class="abyss-list">${X().partyOf(run).map(c => fighterCard(c)).join('')}</div></section>`,
      done
        ? { id: 'abyss-rest-back', label: 'Continue ▸', sub: 'Back to map' }
        : { id: 'abyss-rest', label: 'Continue ▸', sub: 'Rest & heal' },
      done ? '' : '<button type="button" class="abyss-head-pill" id="abyss-rest-back">Map</button>');
    const backBtn = app().querySelector('#abyss-rest-back');
    if (backBtn) backBtn.onclick = () => show();
    const rest = app().querySelector('#abyss-rest');
    if (rest) rest.onclick = () => { X().useRest(run); saveRun(); show(); };
  }

  function recruitScreen() {
    const offer = X().offerRecruit(run);
    saveRun();
    const full = run.party.length >= A().partyMax;
    // Locked starter champion (heroId) stays in the party; only recruited allies can step aside.
    const swappable = X().partyOf(run).filter(c => c.id !== run.heroId);
    shell('Recruit', `<section class="arc-press abyss-hero">${fighterCard(offer.fighter)}
      <p class="small">${full ? 'The party is full. Choose which ally steps aside (your starter champion is locked in).' : 'They will join the party.'}</p></section>
      ${full ? `<div class="abyss-list">${swappable.map(c => fighterCard(c, true)).join('')}</div>` : ''}`,
      full
        ? { id: 'abyss-skip-ally', label: 'Continue ▸', sub: 'Leave them' }
        : { id: 'abyss-join', label: 'Continue ▸', sub: 'Recruit ally' },
      full ? '' : '<button type="button" class="abyss-head-pill" id="abyss-skip-ally">Leave them</button>');
    const skip = app().querySelector('#abyss-skip-ally');
    if (skip) skip.onclick = () => { X().skipRecruit(run); saveRun(); show(); };
    const join = app().querySelector('#abyss-join');
    if (join) join.onclick = () => { X().takeRecruit(run); saveRun(); show(); };
    app().querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { X().takeRecruit(run, b.dataset.pick); saveRun(); show(); });
  }

  function summonScreen(selIdx, targetId) {
    const offer = X().offerSummons(run);
    saveRun();
    const party = X().partyOf(run);
    const who = party.find(c => c.id === targetId) || party[0];
    const choices = offer.choices || [];
    const idx = Math.max(0, Math.min(choices.length - 1, selIdx || 0));
    const chosen = choices[idx] || null;
    const chosenInfo = chosen ? itemDetails(chosen, who) : null;
    const sp = A().sprites || {};
    const skipGold = A().summonSkipGold || 15;

    shell('Summon Shrine', `
      <div class="abyss-stall">
        <section class="abyss-stall-banner is-summon">
          <span class="abyss-stall-npc">${host.icon(sp.flag || 'ui_flag', 42)}</span>
          <div class="abyss-stall-copy">
            <strong>Abyssal Summon Circle</strong>
            <small>Three spirits answer. Bind one summon to a fighter (replaces current summon).</small>
          </div>
          ${partyPickerRow(party, who.id)}
        </section>
        <div class="abyss-stall-main">
          <div class="abyss-stock-list" role="listbox" aria-label="Summon choices">
            ${choices.map((o, i) => {
              const info = itemDetails(o, who);
              const on = i === idx;
              return `<button type="button" class="abyss-stock-row is-pet${on ? ' is-sel' : ''}" data-sum-idx="${i}" aria-selected="${on}">
                <span class="abyss-gear-ico">${host.icon(info.icon, 22)}</span>
                <span class="abyss-stock-meta">
                  <span class="abyss-stock-top"><small>SUMMON</small><strong>${esc(o.name)}</strong></span>
                  <em class="abyss-stock-desc">${esc(info.short)}</em>
                </span>
                <span class="abyss-price-pill is-free">BIND</span>
              </button>`;
            }).join('')}
          </div>
          ${compareBoxHtml(chosen, chosenInfo, who)}
        </div>
      </div>`,
      { id: 'abyss-summon-take', label: 'Continue ▸', sub: chosen ? `Bind ${chosen.name}` : 'Continue', disabled: !chosen },
      `<span class="abyss-head-acts"><button type="button" class="abyss-head-pill" id="abyss-summon-skip">Pass +${skipGold}g</button><span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span></span>`);

    app().querySelector('#abyss-summon-skip').onclick = () => { X().skipSummon(run); saveRun(); show(); };
    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => summonScreen(idx, b.dataset.target));
    app().querySelectorAll('[data-sum-idx]').forEach(b => b.onclick = () => summonScreen(+b.dataset.sumIdx, who.id));
    app().querySelector('#abyss-summon-take').onclick = () => {
      if (!chosen) return;
      X().takeSummon(run, who.id, chosen.name);
      saveRun();
      show();
    };
  }

  function findScreen(targetId) {
    const f = X().rollFind(run);
    saveRun();
    const party = X().partyOf(run);
    const who = party.find(c => c.id === targetId) || party[0];
    const sp = A().sprites || {};
    const needsTarget = f.type === 'crystal' || f.type === 'relic';
    const info = f.offer ? itemDetails(f.offer, who) : null;
    const iconKey = f.type === 'gold' ? (sp.coin || 'ui_coin')
      : f.type === 'elixir' ? 'f_fireplace'
      : info?.icon || (sp.coin || 'ui_coin');
    const subLabel = f.type === 'gold' ? `Claim +${f.gold}g`
      : f.type === 'elixir' ? `Drink (+${f.gold}g)`
      : f.type === 'crystal' ? `Absorb boost`
      : `Equip on ${who.name.split(' ')[0]}`;

    shell('Item Found', `
      <div class="abyss-stall">
        <section class="abyss-stall-banner is-find">
          <span class="abyss-stall-npc">${host.icon(iconKey, 42)}</span>
          <div class="abyss-stall-copy">
            <strong>${esc(f.title)}</strong>
            <small>${esc(f.desc)}</small>
          </div>
          ${needsTarget ? partyPickerRow(party, who.id) : ''}
        </section>
        <div class="abyss-stall-main">
          ${f.offer
            ? compareBoxHtml({ ...f.offer, name: f.offer.kind === 'upgrade' ? `+${f.offer.amount} ${f.offer.stat.toUpperCase()}` : f.offer.name }, info, who)
            : `<section class="abyss-compare">
                <div class="abyss-compare-head"><span class="abyss-tag is-${f.type === 'elixir' ? 'heal' : 'upgrade'}">${f.type === 'elixir' ? 'ELIXIR' : 'TREASURE'}</span><strong>${esc(f.title)}</strong></div>
                <p class="abyss-compare-full">${esc(f.desc)}</p>
              </section>`}
        </div>
      </div>`,
      { id: 'abyss-find-claim', label: 'Continue ▸', sub: subLabel },
      `<span class="abyss-head-acts">${f.type === 'relic' ? `<button type="button" class="abyss-head-pill" id="abyss-find-salvage">Salvage +${f.salvageGold || 30}g</button>` : ''}<span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span></span>`);

    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => findScreen(b.dataset.target));
    const salv = app().querySelector('#abyss-find-salvage');
    if (salv) salv.onclick = () => { X().claimFind(run, who.id, true); saveRun(); show(); };
    app().querySelector('#abyss-find-claim').onclick = () => { X().claimFind(run, who.id, false); saveRun(); show(); };
  }

  function minigameScreen(targetId) {
    const mg = X().openMinigame(run);
    saveRun();
    const party = X().partyOf(run);
    const who = party.find(c => c.id === targetId) || party[0];
    const sp = A().sprites || {};
    const statLabel = mg.stat === 'hp' ? 'MAX HP' : mg.stat.toUpperCase();
    const isTiming = mg.game === 'timing';

    if (mg.settled && mg.result) {
      const r = mg.result;
      const lines = [
        `+${r.gold} gold earned`,
        r.heal > 0 ? `Party healed ${Math.round(r.heal * 100)}% missing HP` : null,
        r.boost ? `${who.name} gained +${r.boost.amount} ${statLabel}!` : null,
      ].filter(Boolean);
      shell('Trial Complete', `
        <div class="abyss-mg">
          <section class="abyss-mg-card is-done">
            <span class="abyss-mg-badge is-t${r.tier}">${esc(r.label)}</span>
            <h2>${r.tier === 2 ? '🏆 Jackpot Reward!' : r.tier === 1 ? '✨ Well Played!' : '🪙 Consolation Prize'}</h2>
            <ul class="abyss-mg-rewards">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
          </section>
        </div>`,
        { id: 'abyss-mg-done', label: 'Continue ▸', sub: 'Back to trail' },
        `<span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span>`);
      app().querySelector('#abyss-mg-done').onclick = () => show();
      return;
    }

    const title = isTiming ? 'Crystal Stop' : 'Rift Shells';
    const blurb = isTiming
      ? `Tap STOP! inside the gold center across 3 rounds. Jackpot: +65g & +${mg.amount} ${statLabel}!`
      : `Watch the golden crystal, then pick the chest hiding it! 1st try = +65g & +${mg.amount} ${statLabel}!`;

    shell(title, `
      <div class="abyss-mg">
        <section class="abyss-stall-banner is-game">
          <span class="abyss-stall-npc">${host.icon('cls_TACTICIAN', 42)}</span>
          <div class="abyss-stall-copy">
            <strong>${esc(title)}</strong>
            <small>${esc(blurb)}</small>
          </div>
          ${party.length > 1 ? partyPickerRow(party, who.id) : ''}
        </section>
        <section class="abyss-mg-arena" id="abyss-mg-arena"></section>
      </div>`,
      { id: 'abyss-mg-skip', label: 'Continue ▸', sub: 'Skip (+14g)' },
      `<span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span>`);

    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => minigameScreen(b.dataset.target));
    app().querySelector('#abyss-mg-skip').onclick = () => { X().settleMinigame(run, 0, who.id); saveRun(); show(); };

    const arena = app().querySelector('#abyss-mg-arena');
    if (isTiming) {
      let round = 0, score = 0, pos = 0, dir = 1, locked = false, lastT = performance.now();
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
      const speeds = calm ? [0.55, 0.65, 0.75] : [1.05, 1.32, 1.58];
      arena.innerHTML = `
        <div class="abyss-mg-pips" id="mg-pips"><i></i><i></i><i></i></div>
        <div class="abyss-mg-meter" aria-label="Timing bar">
          <span class="abyss-mg-good"></span>
          <span class="abyss-mg-gold"></span>
          <span class="abyss-mg-cursor" id="mg-cursor"></span>
        </div>
        <p class="abyss-mg-status" id="mg-status">Round 1 of 3 — hit the gold center!</p>
        <button type="button" class="abyss-mg-btn" id="mg-stop">⚡ STOP!</button>`;
      const cursor = arena.querySelector('#mg-cursor');
      const status = arena.querySelector('#mg-status');
      const pips = [...arena.querySelectorAll('#mg-pips i')];
      const stopBtn = arena.querySelector('#mg-stop');

      const tick = now => {
        if (!arena.isConnected) return;
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        if (!locked) {
          pos += dir * speeds[Math.min(2, round)] * dt;
          if (pos >= 1) { pos = 1; dir = -1; }
          else if (pos <= 0) { pos = 0; dir = 1; }
          cursor.style.left = `${(pos * 100).toFixed(1)}%`;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      stopBtn.onclick = () => {
        if (locked) return;
        locked = true;
        const dist = Math.abs(pos - 0.5);
        const pts = dist <= 0.095 ? 2 : dist <= 0.23 ? 1 : 0;
        score += pts;
        pips[round].classList.add(pts === 2 ? 'is-gold' : pts === 1 ? 'is-good' : 'is-miss');
        status.textContent = pts === 2 ? '★ PERFECT! (+2)' : pts === 1 ? '✓ Good hit! (+1)' : '✕ Missed!';
        host.sfx?.(pts === 2 ? 'coin' : pts === 1 ? 'blip' : 'bump');
        round += 1;
        setTimeout(() => {
          if (!arena.isConnected) return;
          if (round >= 3) {
            stopAnim();
            const tier = score >= 4 ? 2 : score >= 2 ? 1 : 0;
            X().settleMinigame(run, tier, who.id);
            saveRun();
            minigameScreen(who.id);
            return;
          }
          locked = false;
          status.textContent = `Round ${round + 1} of 3 — hit the gold center!`;
        }, 420);
      };
    } else {
      // Rift Shells: 3 chests hide a golden crystal, shuffle deterministically, then let the player pick!
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
      const order = [0, 1, 2];
      const gemCup = mg.seed % 3;
      let phase = 'peek', tries = 0;
      arena.innerHTML = `
        <p class="abyss-mg-status" id="mg-status">Watch the golden crystal…</p>
        <div class="abyss-shells" id="mg-shells">
          ${[0, 1, 2].map(id => `<button type="button" class="abyss-shell-cup" data-cup="${id}" style="--slot:${id}" disabled>
            <span class="abyss-shell-gem" aria-hidden="true">${id === gemCup ? '💎' : ''}</span>
            <span class="abyss-shell-lid">${host.icon('o_chest', 38)}</span>
            <b>${id + 1}</b>
          </button>`).join('')}
        </div>`;
      const status = arena.querySelector('#mg-status');
      const cups = [...arena.querySelectorAll('.abyss-shell-cup')];
      cups[gemCup].classList.add('is-peek');

      const applySlots = () => {
        order.forEach((cupId, slotIdx) => { cups[cupId].style.setProperty('--slot', slotIdx); });
      };
      const startPick = () => {
        if (!arena.isConnected) return;
        phase = 'pick';
        status.textContent = 'Tap the chest hiding the crystal!';
        cups.forEach(c => { c.disabled = false; });
      };
      setTimeout(() => {
        if (!arena.isConnected) return;
        cups[gemCup].classList.remove('is-peek');
        if (calm) {
          // Single clean swap in calm mode so players can track without fast motion
          const a = mg.seed % 3, b = (a + 1) % 3;
          [order[a], order[b]] = [order[b], order[a]];
          applySlots();
          return setTimeout(startPick, 380);
        }
        status.textContent = 'Shuffling…';
        let swaps = 0;
        const doSwap = () => {
          if (!arena.isConnected) return;
          if (swaps >= 4) return setTimeout(startPick, 320);
          const a = (mg.seed + swaps * 7) % 3;
          const b = (a + 1 + (swaps % 2)) % 3;
          [order[a], order[b]] = [order[b], order[a]];
          applySlots();
          host.sfx?.('blip', 0, swaps);
          swaps += 1;
          setTimeout(doSwap, 340);
        };
        setTimeout(doSwap, 260);
      }, 650);

      cups.forEach(btn => {
        btn.onclick = () => {
          if (phase !== 'pick' || btn.classList.contains('is-open')) return;
          const id = +btn.dataset.cup;
          btn.classList.add('is-open');
          if (id === gemCup) {
            phase = 'done';
            const tier = tries === 0 ? 2 : 1;
            status.textContent = tier === 2 ? '💎 JACKPOT! First try!' : '✨ Found it!';
            host.sfx?.('coin');
            setTimeout(() => {
              if (!arena.isConnected) return;
              X().settleMinigame(run, tier, who.id);
              saveRun();
              minigameScreen(who.id);
            }, 500);
          } else {
            tries += 1;
            host.sfx?.('bump');
            if (tries >= 2) {
              phase = 'done';
              cups[gemCup].classList.add('is-open');
              status.textContent = 'Empty! Better luck deeper down.';
              setTimeout(() => {
                if (!arena.isConnected) return;
                X().settleMinigame(run, 0, who.id);
                saveRun();
                minigameScreen(who.id);
              }, 600);
            } else {
              status.textContent = 'Empty — one more pick for a Solid Win!';
            }
          }
        };
      });
    }
  }

  function shrineScreen(selChoice, targetId) {
    const sh = X().openShrine(run);
    saveRun();
    const party = X().partyOf(run);
    const who = party.find(c => c.id === targetId) || party[0];
    const sp = A().sprites || {};
    const choice = selChoice || 'blood';
    const canTribute = run.gold >= sh.tributeGold;
    const h = hpInfo(who);
    const hpCost = Math.max(1, Math.floor(h.hp * sh.bloodHpShare));

    const opts = [
      { id: 'blood', icon: '🩸', title: 'Blood Pact', tag: `-${hpCost} HP`, tone: 'arm', desc: `${who.name.split(' ')[0]} sacrifices ${Math.round(sh.bloodHpShare * 100)}% HP for +${sh.bloodAtk} ATK & +${sh.bloodDef} DEF permanently.`, disabled: false },
      { id: 'tribute', icon: '🪙', title: 'Gold Tribute', tag: `${sh.tributeGold}g`, tone: 'upgrade', desc: `Pay ${sh.tributeGold}g to fully heal the party and grant ${who.name.split(' ')[0]} +${sh.tributeHp} MAX HP.`, disabled: !canTribute },
      { id: 'leave', icon: '🚶', title: 'Walk Away', tag: 'SAFE', tone: 'heal', desc: 'Leave the altar untouched and continue down the Abyss safely.', disabled: false },
    ];
    const picked = opts.find(o => o.id === choice && !o.disabled) || opts[0];

    shell('Abyssal Altar', `
      <div class="abyss-stall">
        <section class="abyss-stall-banner is-shrine">
          <span class="abyss-stall-npc">${host.icon(sp.portal || 'lm_portal', 42)}</span>
          <div class="abyss-stall-copy">
            <strong>Abyssal Altar</strong>
            <small>Trade blood or gold for forbidden power, or walk away safely.</small>
          </div>
          ${partyPickerRow(party, who.id)}
        </section>
        <div class="abyss-stall-main">
          <div class="abyss-stock-list" role="listbox" aria-label="Altar pacts">
            ${opts.map(o => `<button type="button" class="abyss-stock-row is-${o.tone}${picked.id === o.id ? ' is-sel' : ''}${o.disabled ? ' is-poor' : ''}" data-pact="${o.id}"${o.disabled ? ' disabled' : ''} aria-selected="${picked.id === o.id}">
              <span class="abyss-gear-ico">${o.icon}</span>
              <span class="abyss-stock-meta">
                <span class="abyss-stock-top"><small>${o.id.toUpperCase()}</small><strong>${esc(o.title)}</strong></span>
                <em class="abyss-stock-desc">${esc(o.desc)}</em>
              </span>
              <span class="abyss-price-pill${o.disabled ? ' is-poor' : o.id === 'leave' ? ' is-free' : ''}">${esc(o.tag)}</span>
            </button>`).join('')}
          </div>
          <section class="abyss-compare" role="status">
            <div class="abyss-compare-head">
              <span class="abyss-tag is-${picked.tone}">${picked.id.toUpperCase()}</span>
              <strong>${esc(picked.title)}</strong>
              <em class="abyss-compare-uni">${esc(who.name)}</em>
            </div>
            <p class="abyss-compare-full">${esc(picked.desc)}</p>
            ${picked.id === 'blood'
              ? `<div class="abyss-boost-line"><span>HP ${h.hp} → ${Math.max(1, h.hp - hpCost)}</span><b>+${sh.bloodAtk} ATK · +${sh.bloodDef} DEF</b></div>`
              : picked.id === 'tribute'
                ? `<div class="abyss-boost-line"><span>Gold ${run.gold}g → ${run.gold - sh.tributeGold}g</span><b>Full Heal · +${sh.tributeHp} MAX HP</b></div>`
                : ''}
          </section>
        </div>
      </div>`,
      { id: 'abyss-shrine-go', label: 'Continue ▸', sub: picked.title },
      `<span class="abyss-gold" aria-label="${run.gold} gold">${host.icon(sp.coin || 'ui_coin', 18)}<b>${run.gold}</b></span>`);

    app().querySelectorAll('[data-target]').forEach(b => b.onclick = () => shrineScreen(picked.id, b.dataset.target));
    app().querySelectorAll('[data-pact]').forEach(b => b.onclick = () => shrineScreen(b.dataset.pact, who.id));
    app().querySelector('#abyss-shrine-go').onclick = () => {
      X().useShrine(run, picked.id, who.id);
      saveRun();
      show();
    };
  }

  function startFreshRun(previewSeed) {
    const beginDraft = () => {
      run = X().newRun(previewSeed);
      saveRun();
      rerollFlash = 1;
      show();
    };
    if (root.AVAbyssIntro?.play) {
      stopAnim();
      host.stopWorld();
      root.AVAbyssIntro.play(beginDraft, { seed: previewSeed ?? Date.now() });
    } else {
      beginDraft();
    }
  }

  function endScreen(won) {
    shell(won ? 'Descent cleared' : 'The run ended', `
      <section class="arc-press abyss-hero">
        <p>${won ? 'You reached the bottom of this Abyss.' : 'The party fell. This descent is over.'}</p>
        <p class="small">Rooms cleared: ${won ? run.rooms.length : run.cleared} · Gold left: ${run.gold} · ♦ ${wallet().gems} gems</p>
        <div class="abyss-list">${X().partyOf(run).map(c => fighterCard(c)).join('')}</div>
      </section>`,
      { id: 'abyss-again', label: 'Continue ▸', sub: A().words.fresh || 'New descent' },
      `<button type="button" class="abyss-head-pill" id="abyss-done">${esc(A().words.leave)}</button>`);
    try { localStorage.removeItem(runKey(sessionOwner)); } catch (e) { /* ignore */ }
    app().querySelector('#abyss-again').onclick = () => startFreshRun();
    app().querySelector('#abyss-done').onclick = () => leave(true);
  }

  function show() {
    unbindKeys();
    host?.music?.();
    if (!run) return startFreshRun();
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
    stopAnim();
    stopBgAnim();
    unbindKeys();
    unbindEsc();
    openTray = null;
    partySel = null;
    scout = null;
    if (abandon) { clearRun(); mapZoom = 'close'; lastCamSpot = null; lastCamSeed = null; lastRevealedZone = null; }
    else saveRun();
    const back = from;
    run = null;
    host.leave(back);
  }

  function open(opts) {
    sessionOwner = owner();
    host = opts.host;
    from = opts.from || 'title';
    run = null;
    mapZoom = 'close';
    const saved = loadRun();
    // Always play the Abyss descent cutscene on clicking The Abyss, then resume or start fresh.
    if (saved) {
      const enterSaved = () => { run = saved; show(); };
      if (root.AVAbyssIntro?.play) {
        stopAnim();
        host.stopWorld();
        root.AVAbyssIntro.play(enterSaved, { seed: saved.seed || Date.now(), resuming: saved.phase !== 'build' });
      } else {
        enterSaved();
      }
    } else {
      startFreshRun(opts.previewSeed);
    }
  }

  /** Called by the host after an Abyss battle. */
  function checkpointBattle(win, snapshot) {
    if (!run) run = loadRun();
    if (!run) return;
    X().finishFight(run, win, snapshot);
    saveRun();
  }

  function current() { return run; }

  root.AVAbyssView = { open, checkpointBattle, afterBattle: show, current, loadRun, previewMap, get KEY() { return runKey(owner()); } };
})(typeof window !== 'undefined' ? window : globalThis);
