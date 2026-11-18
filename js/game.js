/* ANIME VS+ Adventure — UI, progression and save system. */
(function () {
  'use strict';
  const D = window.AVData;
  const E = window.AVEngine;
  const R = window.AVRender;
  const { ELEMENTS, CLASSES, ENHANCERS, COST } = D;
  const SAVE_KEY = 'animevs_adventure_save_v1';
  const MAX_PARTY = 3;

  const $app = document.getElementById('app');
  const $modal = document.getElementById('modal-root');
  const $toast = document.getElementById('toast-root');

  // ------------------------------------------------------------------
  //  Utilities
  // ------------------------------------------------------------------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = E.fmt;
  const elc = el => `--elc:${(ELEMENTS[el] || {}).color || '#888'}`;
  const elTag = el => `<span class="tag el" style="${elc(el)}" title="${esc(ELEMENTS[el].desc)}">${ELEMENTS[el].emoji} ${el}</span>`;
  const clsTag = c => `<span class="tag" title="${esc(CLASSES[c].desc)}">${CLASSES[c].emoji} ${c}</span>`;
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
    $toast.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  function modal(html, onMount) {
    $modal.innerHTML = `<div class="modal-bg"><div class="modal">${html}</div></div>`;
    const bg = $modal.firstChild;
    bg.addEventListener('click', e => { if (e.target === bg && bg.dataset.dismiss !== 'no') closeModal(); });
    if (onMount) onMount($modal.querySelector('.modal'));
  }
  function closeModal() { $modal.innerHTML = ''; }
  // Active canvas view (world map / battle scene) — destroyed when the screen changes.
  let VIEW = null;
  function setView(v) { if (VIEW && VIEW !== v) VIEW.destroy(); VIEW = v; if (v) window.scrollTo(0, 0); }
  // Sprite keys (assets/sprites.png, from the Pixel Art Atlas dataset).
  function spriteForChar(c) { return c.recruitId && R.has('rec_' + c.recruitId) ? 'rec_' + c.recruitId : 'cls_' + c.cls; }
  function spriteForUnit(u) { if (u.sprite) return u.sprite; return R.has('en_' + u.name) ? 'en_' + u.name : 'cls_' + u.cls; }
  const pxIcon = (key, size = 32, extra = '') => `<span class="pxi" style="${R.spriteCss(key, size)}${extra}"></span>`;
  function on(sel, evt, fn, rootEl) { (rootEl || document).querySelectorAll(sel).forEach(el => el.addEventListener(evt, e => fn(el, e))); }

  // ------------------------------------------------------------------
  //  Save state
  // ------------------------------------------------------------------
  let S = null; // game state
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }
  function load() { try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }

  function newState(hero) {
    return {
      v: 1, heroId: hero.id, roster: [hero], party: [hero.id], gold: 150, scrolls: [],
      progress: {}, recruited: [], tab: 'map', wins: 0, losses: 0, finished: false,
      settings: { speed: 1, auto: false },
    };
  }
  const char = id => S.roster.find(c => c.id === id);
  const partyChars = () => S.party.map(char).filter(Boolean);
  const cleared = rid => S.progress[rid] || 0;
  function regionUnlocked(i) { return i === 0 || cleared(D.REGIONS[i - 1].id) >= D.REGIONS[i - 1].stages.length; }

  // ------------------------------------------------------------------
  //  Title & creation
  // ------------------------------------------------------------------
  function titleScreen() {
    setView(null);
    const existing = load();
    $app.innerHTML = `
      <div class="title-screen">
        <div class="logo">ANIME VS+<small>ADVENTURE</small></div>
        <div class="title-sprites">${['cls_SWORDSMAN', 'cls_MAGE', 'rec_kaede', 'cls_TANK', 'en_Aurelion, Dragon of Eternity', 'en_Ignis, Ash Tyrant', 'en_Morrigan, Queen of Ends'].map((k, i) => pxIcon(k, 64, `animation-delay:${i * 0.15}s;${i > 3 ? 'transform:scaleX(-1);' : ''}`)).join('')}</div>
        <p class="muted" style="max-width:520px">Create a fighter, recruit a party, and battle across six regions with the ANIME VS+ battle system:
        <b>80 / 30 / 10</b> moves, a <b>20 ST enhancer</b>, <b>Block</b>, <b>Blitz</b>, <b>Focus</b> and <b>Resolve</b>.</p>
        ${existing ? `<button class="btn primary" id="cont">Continue — ${esc((existing.roster.find(c => c.id === existing.heroId) || {}).name || 'Hero')} (Lv ${(existing.roster.find(c => c.id === existing.heroId) || {}).level || 1})</button>` : ''}
        <button class="btn ${existing ? '' : 'primary'}" id="new">New Game</button>
        <button class="btn ghost" id="rules">How to Play</button>
      </div>`;
    on('#cont', 'click', () => { S = existing; S.settings = S.settings || { speed: 1, auto: false }; hub(); });
    on('#new', 'click', () => {
      if (existing && !confirm('Start a new game? Your current save will be overwritten.')) return;
      createScreen();
    });
    on('#rules', 'click', () => modal(rulesHtml() + `<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Close</button></div>`, m => on('#x', 'click', closeModal, m)));
  }

  function createScreen() {
    const st = { name: '', cls: 'FIGHTER', element: 'FIRE', enh: 'ATK' };
    function render() {
      const s = D.baseStats(1, st.cls);
      $app.innerHTML = `
        <div class="wrap">
          <h1>Create your fighter</h1>
          <div class="panel" style="margin-bottom:12px">
            <h3>Name</h3>
            <input class="name-input" id="nm" maxlength="20" placeholder="Enter a name" value="${esc(st.name)}">
          </div>
          <div class="panel" style="margin-bottom:12px">
            <h3>Class</h3>
            <div class="grid g3">${Object.entries(CLASSES).map(([k, c]) => `
              <button class="btn pick ${st.cls === k ? 'sel' : ''}" data-cls="${k}"><span class="em">${c.emoji}</span><b>${k}</b><p>${esc(c.desc)}</p></button>`).join('')}</div>
          </div>
          <div class="panel" style="margin-bottom:12px">
            <h3>Element</h3>
            <p class="muted small">Your element decides the moves you learn as you level, plus your weaknesses and resistances. You can still learn other elements' moves from scrolls and the Dojo.</p>
            <div class="grid g3">${D.PLAYABLE_ELEMENTS.map(k => { const e = ELEMENTS[k]; return `
              <button class="btn pick ${st.element === k ? 'sel' : ''}" data-el="${k}" style="${elc(k)};border-left:4px solid var(--elc)"><b>${e.emoji} ${k}</b><p>${esc(e.desc)}</p>
              <p>Weak: ${e.weak.map(w => ELEMENTS[w].emoji).join(' ')} · Resists: ${e.resist.map(w => ELEMENTS[w].emoji).join(' ')}</p></button>`; }).join('')}</div>
          </div>
          <div class="panel" style="margin-bottom:12px">
            <h3>Enhancer style <span class="muted small">(unlocks at Lv ${D.SLOT_UNLOCK.enhancer})</span></h3>
            <div class="grid g4">${D.COMMON_ENHANCERS.map(k => `<button class="btn pick ${st.enh === k ? 'sel' : ''}" data-enh="${k}" title="${esc(ENHANCERS[k].desc)}"><b>${ENHANCERS[k].emoji} ${k}</b><p>${esc(ENHANCERS[k].desc)}</p></button>`).join('')}</div>
          </div>
          <div class="panel row">
            <div>${clsTag(st.cls)} ${elTag(st.element)} <span class="muted small">HP ${fmt(s.maxHp)} · ATK ${s.atk} · DEF ${s.def} · SPD ${s.spd}</span></div>
            <span class="spacer"></span>
            <button class="btn ghost" id="back">Back</button>
            <button class="btn primary" id="go">Begin Adventure</button>
          </div>
        </div>`;
      const nm = document.getElementById('nm');
      nm.addEventListener('input', () => { st.name = nm.value; });
      on('[data-cls]', 'click', b => { st.cls = b.dataset.cls; render(); });
      on('[data-el]', 'click', b => { st.element = b.dataset.el; render(); });
      on('[data-enh]', 'click', b => { st.enh = b.dataset.enh; render(); });
      on('#back', 'click', titleScreen);
      on('#go', 'click', () => {
        const name = st.name.trim() || 'Hero';
        const hero = E.createCharacter({ name, cls: st.cls, element: st.element, isHero: true, enhancer: st.enh });
        S = newState(hero); save();
        modal(`<h2>Welcome, ${esc(name)}!</h2>
          <p>You start with one <b>Basic</b> move. As you level up you unlock the <b>Special</b> (Lv ${D.SLOT_UNLOCK.special}), <b>Enhancer</b> (Lv ${D.SLOT_UNLOCK.enhancer}) and <b>Ultimate</b> (Lv ${D.SLOT_UNLOCK.ultimate}) slots, and slowly learn new moves.</p>
          <p class="muted">Clear stages on the map to recruit allies. Your party can hold ${MAX_PARTY} fighters.</p>
          <div class="row"><span class="spacer"></span><button class="btn primary" id="x">Let's go</button></div>`, m => on('#x', 'click', () => { closeModal(); hub(); }, m));
      });
    }
    render();
  }

  // ------------------------------------------------------------------
  //  Hub
  // ------------------------------------------------------------------
  const TABS = [['map', '🗺️ Map'], ['party', '👥 Party'], ['moves', '📜 Moves'], ['dojo', '🏯 Dojo'], ['codex', '📖 Codex']];
  function hub(tab) {
    setView(null);
    if (tab && tab !== S.tab) window.scrollTo(0, 0);
    if (tab) S.tab = tab;
    save();
    $app.innerHTML = `
      <div class="topbar">
        <span class="brand">ANIME VS+ ADVENTURE</span>
        <div class="tabs">${TABS.map(([k, l]) => `<button class="btn ${S.tab === k ? 'sel' : ''}" data-tab="${k}">${l}${k === 'moves' && S.scrolls.length ? ` <span class="tag">${S.scrolls.length}</span>` : ''}</button>`).join('')}</div>
        <span class="spacer"></span>
        <span class="gold">${pxIcon('ui_coin', 20, 'vertical-align:-4px;')} ${fmt(S.gold)}</span>
        <button class="btn ghost" id="menu" title="Main menu">☰</button>
      </div>
      <div class="wrap" id="tab"></div>`;
    on('[data-tab]', 'click', b => hub(b.dataset.tab));
    on('#menu', 'click', () => { save(); titleScreen(); });
    const t = document.getElementById('tab');
    ({ map: mapTab, party: partyTab, moves: movesTab, dojo: dojoTab, codex: codexTab })[S.tab](t);
  }

  function charCard(c, extra = '') {
    const s = E.charStats(c);
    const need = E.xpToNext(c.level);
    return `<div class="panel ccard" style="${elc(c.element)}">
      <div class="head"><div class="avatar">${pxIcon(spriteForChar(c), 40)}</div>
        <div><b>${esc(c.name)}</b> ${c.isHero ? '<span class="tag">⭐ You</span>' : ''}<div class="row" style="gap:4px;margin-top:3px"><span class="tag">Lv ${c.level}</span>${clsTag(c.cls)}${elTag(c.element)}</div></div></div>
      <div class="stats"><div>HP<b>${fmt(s.maxHp)}</b></div><div>ATK<b>${s.atk}</b></div><div>DEF<b>${s.def}</b></div><div>SPD<b>${s.spd}</b></div></div>
      <div class="xpbar" title="${c.xp}/${need} XP"><i style="width:${Math.min(100, 100 * c.xp / need)}%"></i></div>
      <div class="movelist">${D.SLOT_ORDER.map(slot => moveRow(c, slot)).join('')}</div>
      ${extra}
    </div>`;
  }
  function moveRow(c, slot) {
    if (!E.slotUnlocked(c, slot)) return `<div class="mv locked">🔒 ${D.SLOT_LABEL[slot]} <span class="muted small">— unlocks at Lv ${D.SLOT_UNLOCK[slot]}</span><span class="cost">${COST[slot]}</span></div>`;
    const m = E.equippedMove(c, slot);
    if (!m) return `<div class="mv">${D.SLOT_LABEL[slot]}: <span class="muted">empty</span><span class="cost">${COST[slot]}</span></div>`;
    return moveLine(m, c.level);
  }
  function moveLine(m, level, extra = '') {
    const ap = level ? E.moveApAt(m, level) : m.ap;
    if (m.slot === 'enhancer') {
      const en = ENHANCERS[m.type];
      return `<div class="mv" title="${esc(en.desc)}">${en.emoji} <b>${esc(m.name)}</b> <span class="muted small">${m.type} · AP ${ap}</span>${extra}<span class="cost">${COST.enhancer}</span></div>`;
    }
    return `<div class="mv" style="${elc(m.element)}" title="${esc(ELEMENTS[m.element].desc)}">${ELEMENTS[m.element].emoji} <b>${esc(m.name)}</b> <span class="muted small">${D.SLOT_LABEL[m.slot]} · AP ${ap}</span>${extra}<span class="cost">${COST[m.slot]}</span></div>`;
  }

  // ---------------- Map (2.5D world) ----------------
  function mapTab(t) {
    S.mapPos = S.mapPos || {};
    let ri = S.mapRegion == null ? 0 : S.mapRegion;
    if (!regionUnlocked(ri)) ri = 0;
    S.mapRegion = ri;
    const r = D.REGIONS[ri];
    const done = cleared(r.id);
    t.innerHTML = `
      ${S.finished ? `<div class="panel" style="margin-bottom:12px;border-color:var(--gold)"><h3>🏆 Multiverse Conquered!</h3><p class="muted">You defeated Aurelion. Keep exploring to level your party and collect moves.</p></div>` : ''}
      <div class="region-tabs">${D.REGIONS.map((rg, i) => `<button class="btn ${i === ri ? 'sel' : ''}" data-region="${i}" ${regionUnlocked(i) ? '' : 'disabled'} title="${esc(rg.desc)}">${regionUnlocked(i) ? rg.emoji : '🔒'} ${rg.name} <span class="muted small">${cleared(rg.id)}/${rg.stages.length}</span></button>`).join('')}</div>
      <div class="map-wrap">
        <canvas id="world" class="world"></canvas>
        <div class="map-hint" id="hint">Click a location to travel there. Your party walks the road; arriving starts the encounter.</div>
      </div>
      <div class="grid g2" style="margin-top:12px">
        <div class="panel">
          <div class="row"><h3 style="margin:0">${r.emoji} ${r.name}</h3><span class="spacer"></span><span class="tag">Lv ${r.minLevel}+</span></div>
          <p class="muted small" style="margin:4px 0 8px">${esc(r.desc)}</p>
          <div class="region">${r.stages.map((s, si) => {
            const isDone = si < done, isNext = si === done;
            const rec = s.recruit && !S.recruited.includes(s.recruit) ? ` <span class="tag" title="A new ally may join">🤝 Recruit</span>` : '';
            return `<div class="stage ${isDone ? 'done' : ''} ${s.boss ? 'boss' : ''}">
              <span>${isDone ? '✅' : s.boss ? '👑' : '⚔️'}</span>
              <div><b>${esc(s.name)}</b>${rec}<div class="lv">Lv ${s.level}${s.boss ? ` · ${s.boss.mechanics.map(k => D.MECHANICS[k].name).join(', ')}` : ` · ${s.foes.length} foe${s.foes.length > 1 ? 's' : ''}`}</div></div>
              <span class="spacer"></span>
              ${isDone || isNext ? `<button class="btn ${isNext ? 'primary' : ''}" data-node="${si + 1}">${isDone ? 'Replay' : 'Travel'}</button>` : ''}
            </div>`;
          }).join('')}
          <div class="row"><button class="btn" data-node="0">🧭 Explore (random encounter)</button></div></div>
        </div>
        <div class="panel">
          <div class="row"><h3 style="margin:0">Party</h3><span class="spacer"></span><button class="btn" data-goto="party">Manage</button></div>
          <div class="movelist" style="margin-top:8px">${partyChars().map(c => `<div class="mv" style="${elc(c.element)}">${pxIcon(spriteForChar(c), 32)} <b>${esc(c.name)}</b> <span class="muted small">Lv ${c.level} · ${c.cls}</span><span class="spacer"></span>${elTag(c.element)}</div>`).join('')}</div>
        </div>
      </div>`;
    const pc = partyChars();
    const map = new R.WorldMap(document.getElementById('world'), {
      region: r, regionIndex: ri, cleared: done,
      leaderKey: spriteForChar(pc[0]), followerKeys: pc.slice(1).map(spriteForChar),
      pos: S.mapPos[r.id] || 0,
      onArrive: i => { S.mapPos[r.id] = i; save(); preBattle(i === 0 ? { type: 'explore', ri } : { type: 'stage', ri, si: i - 1 }); },
      onLocked: () => toast('That location is locked. Clear the previous stage first.'),
      onHover: i => {
        const h = document.getElementById('hint'); if (!h) return;
        if (i == null) { h.textContent = 'Click a location to travel there. Your party walks the road; arriving starts the encounter.'; return; }
        if (i === 0) { h.textContent = '🧭 Explore — a random encounter for XP, gold and scrolls.'; return; }
        const st = r.stages[i - 1];
        h.textContent = `${st.boss ? '👑' : '⚔️'} ${st.name} · Lv ${st.level}${st.boss ? ' · ' + st.boss.mechanics.map(k => D.MECHANICS[k].name).join(', ') : ''}${i - 1 < done ? ' · cleared' : i - 1 === done ? ' · next' : ' · locked'}`;
      },
    });
    setView(map);
    on('[data-region]', 'click', b => { S.mapRegion = +b.dataset.region; hub('map'); }, t);
    on('[data-goto]', 'click', b => hub(b.dataset.goto), t);
    on('[data-node]', 'click', b => map.goto(+b.dataset.node), t);
  }

  // ---------------- Party ----------------
  function partyTab(t) {
    t.innerHTML = `
      <p class="muted">Choose up to ${MAX_PARTY} active fighters. Benched fighters earn half XP.</p>
      <div class="grid g2">${S.roster.map(c => {
        const inParty = S.party.includes(c.id);
        return charCard(c, `<div class="row" style="margin-top:8px">
          <span class="tag">${inParty ? '🟢 Active' : '⚪ Bench'}</span><span class="spacer"></span>
          <button class="btn" data-edit="${c.id}">Moves</button>
          <button class="btn ${inParty ? '' : 'primary'}" data-toggle="${c.id}">${inParty ? 'Bench' : 'Add to party'}</button></div>`);
      }).join('')}</div>`;
    on('[data-toggle]', 'click', b => {
      const id = b.dataset.toggle;
      if (S.party.includes(id)) {
        if (S.party.length <= 1) return toast('You need at least one fighter in your party.');
        S.party = S.party.filter(x => x !== id);
      } else {
        if (S.party.length >= MAX_PARTY) return toast(`Your party is full (${MAX_PARTY}). Bench someone first.`);
        S.party.push(id);
      }
      hub('party');
    }, t);
    on('[data-edit]', 'click', b => { S.editChar = b.dataset.edit; hub('moves'); }, t);
  }

  // ---------------- Moves ----------------
  function movesTab(t) {
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    t.innerHTML = `
      <div class="row" style="margin-bottom:12px">${S.roster.map(x => `<button class="btn ${x.id === c.id ? 'sel' : ''}" data-ch="${x.id}">${CLASSES[x.cls].emoji} ${esc(x.name)}</button>`).join('')}</div>
      <div class="grid g2">
        <div>${charCard(c)}</div>
        <div class="panel">
          <h3>Learned moves (${c.moves.length})</h3>
          <p class="muted small">Equip one move per slot. Moves grow stronger as the fighter levels.</p>
          ${D.SLOT_ORDER.map(slot => {
            const list = c.moves.filter(m => m.slot === slot);
            const unlocked = E.slotUnlocked(c, slot);
            return `<h3 style="font-size:17px;margin-top:10px">${D.SLOT_LABEL[slot]} <span class="muted small">${COST[slot]} ST${unlocked ? '' : ` · 🔒 Lv ${D.SLOT_UNLOCK[slot]}`}</span></h3>
              <div class="movelist">${list.length ? list.map(m => moveLine(m, c.level, c.equipped[slot] === m.id ? ' <span class="tag">Equipped</span>' : (unlocked ? ` <button class="btn small" style="padding:2px 8px" data-equip="${m.id}">Equip</button>` : ''))).join('') : '<div class="muted small">None learned yet.</div>'}</div>`;
          }).join('')}
        </div>
      </div>
      <div class="panel" style="margin-top:12px">
        <h3>📜 Move Scrolls (${S.scrolls.length})</h3>
        <p class="muted small">Scrolls drop from defeated enemies. Teach one to ${esc(c.name)} — any element works, but the slot must be unlocked.</p>
        <div class="movelist">${S.scrolls.length ? S.scrolls.map((m, i) => moveLine(m, c.level, ` <span class="spacer"></span><button class="btn small" style="padding:2px 8px" data-teach="${i}" ${E.slotUnlocked(c, m.slot) ? '' : 'disabled'}>Teach</button> <button class="btn small ghost" style="padding:2px 8px" data-sell="${i}">Sell 🪙${scrollValue(m)}</button>`)).join('') : '<div class="muted small">No scrolls yet.</div>'}</div>
      </div>`;
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('moves'); }, t);
    on('[data-equip]', 'click', b => { const m = c.moves.find(x => x.id === b.dataset.equip); c.equipped[m.slot] = m.id; hub('moves'); }, t);
    on('[data-teach]', 'click', b => {
      const m = S.scrolls.splice(+b.dataset.teach, 1)[0];
      const copy = { ...m, id: E.newId('m') };
      E.learnMove(c, copy, false);
      toast(`${esc(c.name)} learned <b>${esc(m.name)}</b>!`);
      hub('moves');
    }, t);
    on('[data-sell]', 'click', b => { const m = S.scrolls.splice(+b.dataset.sell, 1)[0]; S.gold += scrollValue(m); hub('moves'); }, t);
  }
  const scrollValue = m => 20 + m.learnedAt * 6;

  // ---------------- Dojo ----------------
  function dojoTab(t) {
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    const st = S.dojo || (S.dojo = { slot: 'basic', element: c.element, enh: 'ATK' });
    if (!E.slotUnlocked(c, st.slot)) st.slot = 'basic';
    const cost = dojoCost(c, st);
    t.innerHTML = `
      <div class="row" style="margin-bottom:12px">${S.roster.map(x => `<button class="btn ${x.id === c.id ? 'sel' : ''}" data-ch="${x.id}">${CLASSES[x.cls].emoji} ${esc(x.name)} <span class="muted small">Lv ${x.level}</span></button>`).join('')}</div>
      <div class="panel">
        <h3>🏯 The Dojo</h3>
        <p class="muted">Spend gold to train <b>${esc(c.name)}</b> in a new move. Training in your own element is cheaper.</p>
        <h3 style="font-size:17px">Slot</h3>
        <div class="row">${D.SLOT_ORDER.map(s => `<button class="btn ${st.slot === s ? 'sel' : ''}" data-slot="${s}" ${E.slotUnlocked(c, s) ? '' : 'disabled'}>${D.SLOT_LABEL[s]} · ${COST[s]} ST${E.slotUnlocked(c, s) ? '' : ` 🔒${D.SLOT_UNLOCK[s]}`}</button>`).join('')}</div>
        ${st.slot === 'enhancer' ? `
          <h3 style="font-size:17px;margin-top:12px">Enhancer</h3>
          <div class="grid g4">${D.COMMON_ENHANCERS.map(k => `<button class="btn pick ${st.enh === k ? 'sel' : ''}" data-enh="${k}"><b>${ENHANCERS[k].emoji} ${k}</b><p>${esc(ENHANCERS[k].desc)}</p></button>`).join('')}</div>` : `
          <h3 style="font-size:17px;margin-top:12px">Element</h3>
          <div class="row">${D.PLAYABLE_ELEMENTS.map(k => `<button class="btn ${st.element === k ? 'sel' : ''}" data-el="${k}" style="${elc(k)}" title="${esc(ELEMENTS[k].desc)}">${ELEMENTS[k].emoji} ${k}${k === c.element ? ' ★' : ''}</button>`).join('')}</div>
          <p class="muted small">${esc(ELEMENTS[st.element].desc)}</p>`}
        <div class="row" style="margin-top:12px"><span class="spacer"></span><span class="gold">Cost: 🪙 ${cost}</span>
          <button class="btn primary" id="train" ${S.gold >= cost ? '' : 'disabled'}>Train</button></div>
      </div>`;
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('dojo'); }, t);
    on('[data-slot]', 'click', b => { st.slot = b.dataset.slot; hub('dojo'); }, t);
    on('[data-el]', 'click', b => { st.element = b.dataset.el; hub('dojo'); }, t);
    on('[data-enh]', 'click', b => { st.enh = b.dataset.enh; hub('dojo'); }, t);
    on('#train', 'click', () => {
      S.gold -= cost;
      const m = st.slot === 'enhancer' ? E.generateEnhancer(st.enh, c.level, c.moves) : E.generateAttackMove(st.slot, st.element, c.level, c.moves);
      E.learnMove(c, m, false);
      modal(`<h2>Training complete!</h2><p>${esc(c.name)} learned:</p>${moveLine(m, c.level)}
        <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Close</button><button class="btn primary" id="eq">Equip now</button></div>`, md => {
        on('#x', 'click', () => { closeModal(); hub('dojo'); }, md);
        on('#eq', 'click', () => { c.equipped[m.slot] = m.id; closeModal(); hub('dojo'); }, md);
      });
      save();
    }, t);
  }
  function dojoCost(c, st) {
    const base = { basic: 40, special: 80, ultimate: 160, enhancer: 100 }[st.slot] + c.level * 12;
    return st.slot !== 'enhancer' && st.element !== c.element ? Math.round(base * 1.75) : base;
  }

  // ---------------- Codex ----------------
  function rulesHtml() {
    return `<h2>How battles work</h2>
      <ul class="rules">
        <li>Every fighter has <b>100 stamina (ST)</b>. Moves cost <b>10</b> (Basic), <b>30</b> (Special) and <b>80</b> (Ultimate). The <b>Enhancer</b> costs <b>20</b>.</li>
        <li><b>🛡️ Block</b> (20 ST): doubles your DEF until your next turn (Tanks triple it).</li>
        <li><b>🌀 Focus</b>: when your ST drops below ${D.FOCUS_THRESHOLD} you automatically focus on your turn. You recover to ${D.FOCUS_RECOVERY} ST, heal and gain ATK/DEF, but lose the turn.</li>
        <li><b>💢 Blitz</b>: at ${D.BLITZ_MAX} ST or less, spend all ST to enter focus early. You give up the heal, gain extra ATK/DEF from (ST + Speed + Tier) and <b>keep your turn</b> when you focus.</li>
        <li><b>⚡ Resolve</b>: once per battle, after focusing at least once. Heal, +ATK, −DEF and +${D.RESOLVE_STAMINA} ST (can go past 100).</li>
        <li><b>Damage</b> depends on ATK vs DEF (engagement), then a d20 roll: miss, low, normal, high or <b>critical (2.5x)</b>. Speed improves accuracy and evasion.</li>
        <li><b>Affinities</b>: hitting a weakness deals 1.6x damage, resistances take 0.45x. Some bosses absorb elements.</li>
        <li><b>Protections</b>: 💠 Barrier nullifies a hit, 🔄 Parry reflects 25%, 🌐 Shield absorbs damage. Some elements go through them.</li>
        <li>Every element has its own effect (burns, freezes, shields, drains, execute…). Check the Codex.</li>
      </ul>`;
  }
  function codexTab(t) {
    t.innerHTML = `
      <div class="panel" style="margin-bottom:12px">${rulesHtml()}</div>
      <div class="panel" style="margin-bottom:12px"><h3>Elements</h3>
        <table class="codex"><tr><th>Element</th><th>Effect</th><th>Weak to</th><th>Resists</th></tr>
        ${Object.entries(ELEMENTS).map(([k, e]) => `<tr><td>${elTag(k)}</td><td>${esc(e.desc)}</td><td>${e.weak.map(w => ELEMENTS[w].emoji + ' ' + w).join('<br>')}</td><td>${e.resist.map(w => ELEMENTS[w].emoji + ' ' + w).join('<br>')}</td></tr>`).join('')}</table></div>
      <div class="panel" style="margin-bottom:12px"><h3>Enhancers (20 ST)</h3>
        <table class="codex">${Object.entries(ENHANCERS).map(([k, e]) => `<tr><td>${e.emoji} <b>${k}</b></td><td>${esc(e.desc)}</td><td class="muted">${e.target === 'enemy' ? 'Targets a foe' : e.target === 'ally' ? 'Targets an ally' : 'Self'}</td></tr>`).join('')}</table>
        <p class="muted small">Enhancers have a 1 in 20 chance to critically double their AP.</p></div>
      <div class="panel" style="margin-bottom:12px"><h3>Classes</h3>
        <table class="codex">${Object.entries(CLASSES).map(([k, c]) => `<tr><td>${c.emoji} <b>${k}</b></td><td>${esc(c.desc)}</td></tr>`).join('')}</table></div>
      <div class="panel"><h3>Boss Tactics</h3>
        <table class="codex">${Object.entries(D.MECHANICS).map(([k, m]) => `<tr><td><b>${m.name}</b></td><td>${esc(m.desc)}</td></tr>`).join('')}</table></div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="wipe">Delete save</button></div>`;
    on('#wipe', 'click', () => { if (confirm('Delete your save permanently?')) { wipe(); S = null; titleScreen(); } }, t);
  }

  // ------------------------------------------------------------------
  //  Battle setup
  // ------------------------------------------------------------------
  function buildEncounter(spec) {
    const r = D.REGIONS[spec.ri];
    if (spec.type === 'explore') {
      const top = r.stages[Math.max(0, Math.min(cleared(r.id), r.stages.length - 1))].level;
      const lvl = E.randInt(r.minLevel, Math.max(r.minLevel, top));
      const n = E.randInt(1, Math.min(3, 1 + Math.floor(cleared(r.id) / 2) + (partyChars().length > 1 ? 1 : 0)));
      const foes = []; for (let i = 0; i < n; i++) foes.push(E.makeEnemy(E.pick(r.enemies), lvl));
      return { title: `${r.emoji} Exploring ${r.name}`, enemies: foes, level: lvl, flee: true };
    }
    const st = r.stages[spec.si];
    if (st.boss) {
      const b = st.boss;
      const boss = E.makeEnemy(b, st.level, { isBoss: true, hpMult: b.hpMult, mechanics: b.mechanics });
      const mins = (b.minions || []).map(i => E.makeEnemy(r.enemies[i], Math.max(1, st.level - 2)));
      return { title: `👑 ${st.name}`, enemies: [boss, ...mins], level: st.level, boss: true };
    }
    return { title: `${r.emoji} ${st.name}`, enemies: st.foes.map(i => E.makeEnemy(r.enemies[i], st.level)), level: st.level };
  }

  function preBattle(spec) {
    const enc = buildEncounter(spec);
    const st = spec.type === 'stage' ? D.REGIONS[spec.ri].stages[spec.si] : null;
    const bossInfo = st && st.boss ? `<div class="panel" style="border-color:var(--accent);margin:10px 0"><b>Boss tactics</b>${st.boss.mechanics.map(k => `<div class="small"><b>${D.MECHANICS[k].name}</b> — <span class="muted">${esc(D.MECHANICS[k].desc)}</span></div>`).join('')}</div>` : '';
    modal(`<h2>${esc(enc.title)}</h2>
      <p class="muted">Enemy level ${enc.level} · Your party: ${partyChars().map(c => `${esc(c.name)} (Lv ${c.level})`).join(', ')}</p>
      <div class="movelist">${enc.enemies.map(e => `<div class="mv" style="${elc(e.element)}">${CLASSES[e.cls].emoji} <b>${esc(e.name)}</b> <span class="muted small">Lv ${e.level} · ${e.cls}</span> <span class="spacer"></span>${elTag(e.element)}</div>`).join('')}</div>
      ${bossInfo}
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="x">Cancel</button><button class="btn primary" id="go">Battle!</button></div>`, m => {
      on('#x', 'click', closeModal, m);
      on('#go', 'click', () => { closeModal(); startBattle(spec, enc); }, m);
    });
  }

  // ------------------------------------------------------------------
  //  Battle screen
  // ------------------------------------------------------------------
  let BT = null; // { B, spec, enc, pending, waiting, timer }
  function startBattle(spec, enc) {
    const units = partyChars().map(c => { const u = E.makeUnit(c, 'party'); u.sprite = spriteForChar(c); return u; });
    for (const e of enc.enemies) e.sprite = spriteForUnit(e);
    const B = E.newBattle(units, enc.enemies, { title: enc.title });
    BT = { B, spec, enc, pending: null, waiting: false, timer: null, ended: false };
    buildBattleLayout();
    renderBattle();
    setTimeout(loop, 700);
  }

  const delay = ms => ms / (S.settings.speed || 1);
  function loop() {
    if (!BT || BT.ended) return;
    const B = BT.B;
    if (B.over) return endBattle();
    const r = E.nextTurn(B);
    renderBattle();
    if (B.over) return setTimeout(endBattle, delay(1200));
    if (r.skipped) return (BT.timer = setTimeout(loop, delay(900)));
    const u = r.unit;
    if (u.side === 'enemy' || S.settings.auto) {
      BT.waiting = false;
      BT.timer = setTimeout(() => {
        if (!BT || BT.ended) return;
        const c = E.aiChoose(B, u);
        const res = E.act(B, u, c.action, c.target);
        if (!res.ok) E.act(B, u, 'block');
        renderBattle();
        BT.timer = setTimeout(loop, delay(1000));
      }, delay(u.side === 'enemy' ? 650 : 400));
    } else {
      BT.waiting = true; BT.pending = null;
      renderBattle();
    }
  }

  function chooseAction(action) {
    const B = BT.B; const u = E.byUid(B, B.current);
    const entry = E.actionList(B, u).find(a => a.action === action);
    if (!entry || entry.locked) return;
    if (!entry.enabled) return toast(action === 'blitz' ? `You can only Blitz at ${D.BLITZ_MAX} ST or lower.` : action === 'resolve' ? 'Resolve unlocks after you focus once (and only once per battle).' : 'Not enough stamina!');
    if (entry.target === 'enemy' || entry.target === 'ally') {
      const cands = entry.target === 'enemy' ? E.foesOf(B, u) : E.alliesOf(B, u);
      if (cands.length === 1) return doAct(action, cands[0].uid);
      BT.pending = BT.pending === action ? null : action;
      return renderBattle();
    }
    doAct(action, null);
  }
  function doAct(action, target) {
    const B = BT.B; const u = E.byUid(B, B.current);
    const res = E.act(B, u, action, target);
    if (!res.ok) return toast(res.msg);
    BT.waiting = false; BT.pending = null;
    renderBattle();
    BT.timer = setTimeout(loop, delay(1000));
  }

  function unitHtml(B, u) {
    const hpPct = Math.max(0, 100 * u.hp / u.maxHp);
    const stPct = Math.min(100, u.stamina);
    const active = B.current === u.uid && !B.over;
    let targetable = false, aff = '';
    if (BT.pending && !u.dead) {
      const cu = E.byUid(B, B.current);
      const entry = E.actionList(B, cu).find(a => a.action === BT.pending);
      targetable = entry && (entry.target === 'enemy' ? u.side !== cu.side : u.side === cu.side);
      if (targetable && entry.target === 'enemy' && entry.move && entry.move.element) {
        const el = entry.move.element;
        if (u.absorb.includes(el)) aff = '<span class="weak-badge abs">ABSORBS</span>';
        else if (u.immune.includes(el)) aff = '<span class="weak-badge res">IMMUNE</span>';
        else if (u.weak.includes(el)) aff = '<span class="weak-badge">WEAK ×1.6</span>';
        else if (u.resist.includes(el)) aff = '<span class="weak-badge res">RESISTS</span>';
      }
    }
    const b = [];
    if (u.shield > 0) b.push(`🌐 ${fmt(u.shield)}`);
    if (u.barrier > 0) b.push(`💠 ${u.barrier}`);
    if (u.parry > 0) b.push(`🔄 ${u.parry}`);
    if (u.blocking) b.push(`🛡️ Block`);
    if (u.burn > 0) b.push(`🔥 ${fmt(u.burn)}`);
    if (u.poison > 0) b.push(`🧪 ${fmt(u.poison)}`);
    if (u.rest > 0) b.push(`💤 ${u.rest}`);
    if (u.frozen) b.push('❄️ Frozen');
    if (u.stunned) b.push('💫 Staggered');
    if (u.recover) b.push('♻️ Recovering');
    if (u.blockDisabled) b.push('🪐 No block');
    if (u.lightStored > 0) b.push(`🌕 ${fmt(u.lightStored)}`);
    if (u.shock > 0) b.push(`🌩️ +${fmt(u.shock)} AP`);
    if (u.waterBuff > 0) b.push(`💧 +${u.waterBuff} AP`);
    if (u.apBuff) b.push(`✴️ ${u.apBuff > 0 ? '+' : ''}${u.apBuff} AP`);
    if (u.sneak > 0) b.push(`🥷 ${u.sneak}`);
    if (u.critStrikes > 0) b.push(`⚔️ ${u.critStrikes} crit`);
    if (u.doubleStrikes > 0) b.push(`👹 ${u.doubleStrikes} double`);
    if (u.usedBlitz) b.push('💢 Blitzed');
    if (u.resolved) b.push('⚡ Resolved');
    if (u.intimidate) b.push(`😨 ${u.intimidate.turns}`);
    if (u.enraged) b.push('😤 Enraged');
    if (u.healRate && u.healStore > 0) b.push(`❤️‍🩹 ${fmt(u.healStore)}`);
    return `<div class="unit ${active ? 'active' : ''} ${u.dead ? 'dead' : ''} ${targetable ? 'targetable' : ''} ${u.isBoss ? 'boss' : ''}" data-uid="${u.uid}" style="${elc(u.element)}">
      ${aff}
      <div class="uhead"><div class="avatar">${pxIcon(spriteForUnit(u), 32, u.side === 'enemy' ? 'transform:scaleX(-1);' : '')}</div>
        <div style="min-width:0"><div class="uname">${esc(u.name)}</div><div class="row" style="gap:4px"><span class="tag">Lv ${u.level}</span>${elTag(u.element)}${u.focusCount ? `<span class="tag">🌀 ${u.focusCount}</span>` : ''}</div></div></div>
      <div class="bar ${hpPct < 30 ? 'low' : ''}"><i style="width:${hpPct}%"></i><span>❤️ ${fmt(Math.max(0, u.hp))} / ${fmt(u.maxHp)}</span></div>
      <div class="bar st"><i style="width:${stPct}%"></i><span>🌀 ${u.stamina} ST</span></div>
      <div class="ustats"><span>🗡️ ${fmt(u.atk)}</span><span>🛡️ ${fmt(u.def)}</span><span>🏃 ${u.spd}</span>${u.isBoss ? '<span>👑 Boss</span>' : ''}</div>
      ${b.length ? `<div class="badges">${b.map(x => `<span class="tag">${x}</span>`).join('')}</div>` : ''}
    </div>`;
  }

  function actionsHtml(B) {
    const u = E.byUid(B, B.current);
    if (!u || B.over) return '<div class="turnlabel">Battle over.</div>';
    if (u.side === 'enemy' || !BT.waiting) return `<div class="turnlabel"><b>${esc(u.name)}</b> is acting…</div>`;
    const list = E.actionList(B, u);
    const btn = a => {
      if (['basic', 'special', 'ultimate', 'enhancer'].includes(a.action)) {
        if (a.locked) return `<button class="act" disabled><span class="ac">${a.cost}</span><span class="an">🔒 ${D.SLOT_LABEL[a.action]}</span><span class="ad">Lv ${D.SLOT_UNLOCK[a.action]}</span></button>`;
        const m = a.move;
        if (a.action === 'enhancer') {
          const en = ENHANCERS[m.type];
          return `<button class="act ${BT.pending === 'enhancer' ? 'pending' : ''}" data-act="enhancer" ${a.enabled ? '' : 'disabled'} title="${esc(en.desc)}"><span class="ac">🦠${a.cost}</span><span class="an">${en.emoji} ${esc(m.name)}</span><span class="ad">${m.type} · AP ${m.ap}</span></button>`;
        }
        const ap = m.ap + u.apBuff + u.shock + (m.element === 'WATER' ? u.waterBuff : 0);
        return `<button class="act ${BT.pending === a.action ? 'pending' : ''}" data-act="${a.action}" ${a.enabled ? '' : 'disabled'} style="${elc(m.element)}" title="${esc(ELEMENTS[m.element].desc)}"><span class="ac">${a.cost === 0 ? '🥷0' : a.cost}</span><span class="an">${ELEMENTS[m.element].emoji} ${esc(m.name)}</span><span class="ad">${D.SLOT_LABEL[a.action]} · AP ${ap}</span></button>`;
      }
      if (a.action === 'block') return `<button class="act" data-act="block" ${a.enabled ? '' : 'disabled'}><span class="ac">${COST.block}</span><span class="an">🛡️ Block</span><span class="ad">DEF x${u.cls === 'TANK' ? 3 : 2} until next turn</span></button>`;
      if (a.action === 'blitz') return `<button class="act" data-act="blitz" ${a.enabled ? '' : 'disabled'}><span class="ac">${u.stamina}</span><span class="an">💢 Blitz</span><span class="ad">${u.cls === 'ASSASSIN' ? 'Any ST' : `≤ ${D.BLITZ_MAX} ST`} · focus, keep turn</span></button>`;
      if (a.action === 'resolve') return `<button class="act" data-act="resolve" ${a.enabled ? '' : 'disabled'}><span class="ac">+${D.RESOLVE_STAMINA}</span><span class="an">⚡ Resolve!</span><span class="ad">${u.resolved ? 'Used' : u.focusCount ? 'Ready' : 'Focus first'}</span></button>`;
      return '';
    };
    return `<div class="turnlabel">Your turn: <b>${esc(u.name)}</b> · 🌀 ${u.stamina} ST${BT.pending ? ` — <span style="color:var(--accent2)">choose a target</span>` : ''}</div>
      <div class="actions">${list.map(btn).join('')}</div>`;
  }

  function targetUids() {
    if (!BT || !BT.pending) return [];
    const B = BT.B, cu = E.byUid(B, B.current);
    const entry = E.actionList(B, cu).find(a => a.action === BT.pending);
    if (!entry) return [];
    return (entry.target === 'enemy' ? E.foesOf(B, cu) : E.alliesOf(B, cu)).map(u => u.uid);
  }
  function pickUnit(uid) { if (BT && BT.pending && targetUids().includes(uid)) doAct(BT.pending, uid); }

  function buildBattleLayout() {
    const B = BT.B;
    const biome = BT.spec ? D.REGIONS[BT.spec.ri].id : 'outskirts';
    $app.innerHTML = `<div class="battle">
      <div class="topbar">
        <span class="brand">${esc(BT.enc.title)}</span>
        <span class="tag" id="roundtag"></span>
        <span class="spacer"></span>
        <button class="btn" id="auto" title="Let the AI play your party">🤖 Auto</button>
        <button class="btn" id="spd" title="Battle speed">⏩</button>
        ${BT.enc.flee ? '<button class="btn ghost" id="flee">🏃 Flee</button>' : '<button class="btn ghost" id="flee">🏳️ Retreat</button>'}
      </div>
      <div class="stage-wrap"><canvas id="arena" class="arena"></canvas></div>
      <div class="field">
        <div class="side" id="side-party"></div>
        <div class="side" id="side-enemy"></div>
      </div>
      <div class="console">
        <div id="actions"></div>
        <div class="log" id="log"></div>
      </div>
    </div>`;
    const scene = new R.BattleScene(document.getElementById('arena'), B, { biome, spriteFor: spriteForUnit, onPick: pickUnit });
    BT.scene = scene;
    setView(scene);
    on('#auto', 'click', () => {
      S.settings.auto = !S.settings.auto; save();
      if (S.settings.auto && BT.waiting) { BT.waiting = false; BT.pending = null; const u = E.byUid(B, B.current); const c = E.aiChoose(B, u); E.act(B, u, c.action, c.target); BT.timer = setTimeout(loop, delay(900)); }
      renderBattle();
    });
    on('#spd', 'click', () => { S.settings.speed = S.settings.speed >= 4 ? 1 : S.settings.speed * 2; save(); renderBattle(); });
    on('#flee', 'click', () => {
      if (!confirm(BT.enc.flee ? 'Flee from this encounter?' : 'Retreat? You will get no rewards.')) return;
      clearTimeout(BT.timer); BT.ended = true; BT = null; hub('map');
    });
    // Delegated clicks for the parts that re-render.
    $app.querySelector('.field').addEventListener('click', e => { const el = e.target.closest('.unit.targetable'); if (el) pickUnit(el.dataset.uid); });
    document.getElementById('actions').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) chooseAction(b.dataset.act); });
  }

  function renderBattle() {
    if (!BT || !document.getElementById('arena')) return;
    const B = BT.B;
    BT.scene.consume();
    BT.scene.setTargets(targetUids());
    document.getElementById('roundtag').textContent = `Round ${B.round} · Turn ${B.turn}`;
    document.getElementById('auto').classList.toggle('sel', !!S.settings.auto);
    document.getElementById('spd').textContent = `⏩ x${S.settings.speed}`;
    document.getElementById('side-party').innerHTML = `<h3>Your Party</h3>${B.units.filter(u => u.side === 'party').map(u => unitHtml(B, u)).join('')}`;
    document.getElementById('side-enemy').innerHTML = `<h3>Enemies</h3>${B.units.filter(u => u.side === 'enemy').map(u => unitHtml(B, u)).join('')}`;
    document.getElementById('actions').innerHTML = actionsHtml(B);
    document.getElementById('log').innerHTML = B.log.slice(-80).reverse().map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('');
  }

  // ------------------------------------------------------------------
  //  Rewards
  // ------------------------------------------------------------------
  function endBattle() {
    if (!BT || BT.ended) return;
    BT.ended = true; clearTimeout(BT.timer);
    const { B, spec, enc } = BT;
    const win = B.winner === 'party';
    const lines = [];
    let xp = 0, gold = 0;
    for (const e of enc.enemies) { xp += (30 + e.level * 22) * (e.isBoss ? 3 : 1); gold += (8 + e.level * 6) * (e.isBoss ? 4 : 1); }
    if (!win) { xp = Math.round(xp * 0.25); gold = 0; }
    S.gold += gold;
    if (win) S.wins++; else S.losses++;

    const levelUps = [];
    for (const c of S.roster) {
      const share = S.party.includes(c.id) ? xp : Math.round(xp / 2);
      const r = E.gainXp(c, share);
      if (r.levels) levelUps.push({ c, ...r });
    }

    // Scroll drops
    const drops = [];
    if (win) {
      for (const e of enc.enemies) {
        if (Math.random() < (e.isBoss ? 1 : 0.2)) {
          const mv = E.pick(Object.values(e.moves));
          drops.push({ ...mv, id: E.newId('s'), ap: Math.round(mv.ap), learnedAt: e.level });
        }
      }
      S.scrolls.push(...drops);
    }

    // Progress & recruits
    let recruit = null, regionClear = null;
    if (win && spec.type === 'stage') {
      const r = D.REGIONS[spec.ri];
      if (spec.si === cleared(r.id)) S.progress[r.id] = spec.si + 1;
      const st = r.stages[spec.si];
      if (st.recruit && !S.recruited.includes(st.recruit)) {
        const def = D.RECRUITS[st.recruit];
        const lvl = Math.max(1, Math.round(partyChars().reduce((a, c) => a + c.level, 0) / partyChars().length) - 1);
        const ch = E.createCharacter({ name: def.name, cls: def.cls, element: def.element, level: lvl, recruitId: st.recruit });
        S.roster.push(ch); S.recruited.push(st.recruit);
        if (S.party.length < MAX_PARTY) S.party.push(ch.id);
        recruit = { ch, def };
      }
      if (st.boss && spec.si === r.stages.length - 1) {
        regionClear = r;
        if (spec.ri === D.REGIONS.length - 1) S.finished = true;
      }
    }
    save();

    const mvp = B.units.filter(u => u.side === 'party').sort((a, b) => b.stats.dealt - a.stats.dealt)[0];
    lines.push(`<p>${win ? '🏆 <b>Victory!</b>' : '☠️ <b>Defeat.</b> Train up, change your moves or try a different party.'}</p>`);
    lines.push(`<p>+${fmt(xp)} XP${gold ? ` · <span class="gold">+🪙${fmt(gold)}</span>` : ''} · ${B.turn} turns${mvp ? ` · MVP: <b>${esc(mvp.name)}</b> (${fmt(mvp.stats.dealt)} dmg)` : ''}</p>`);
    for (const l of levelUps) {
      lines.push(`<div class="panel" style="margin:6px 0;padding:10px"><b>⬆️ ${esc(l.c.name)} reached Lv ${l.c.level}!</b>
        ${D.SLOT_ORDER.filter(s => D.SLOT_UNLOCK[s] > l.c.level - l.levels && D.SLOT_UNLOCK[s] <= l.c.level).map(s => `<div class="small" style="color:var(--gold)">🔓 ${D.SLOT_LABEL[s]} slot unlocked!</div>`).join('')}
        ${l.learned.length ? `<div class="small muted">New moves:</div><div class="movelist">${l.learned.map(m => moveLine(m, l.c.level)).join('')}</div>` : ''}</div>`);
    }
    if (drops.length) lines.push(`<div class="small muted" style="margin-top:6px">📜 Scrolls found (teach them in the Moves tab):</div><div class="movelist">${drops.map(m => moveLine(m)).join('')}</div>`);
    if (recruit) lines.push(`<div class="panel" style="margin-top:8px;border-color:var(--gold)"><b>🤝 ${esc(recruit.def.name)} joins you!</b><div class="small muted">${esc(recruit.def.blurb)}</div><div class="row" style="gap:4px;margin-top:4px">${clsTag(recruit.def.cls)}${elTag(recruit.def.element)}<span class="tag">Lv ${recruit.ch.level}</span>${S.party.includes(recruit.ch.id) ? '<span class="tag">Added to party</span>' : '<span class="tag">On the bench</span>'}</div></div>`);
    if (regionClear) lines.push(`<div class="panel" style="margin-top:8px;border-color:var(--accent)"><b>${regionClear.emoji} ${regionClear.name} cleared!</b><div class="small muted">${S.finished ? 'You have conquered the multiverse! 🎉' : 'A new region is open on the map.'}</div></div>`);

    modal(`<h2>${win ? 'Victory' : 'Defeat'}</h2>${lines.join('')}
      <div class="row" style="margin-top:12px"><span class="spacer"></span>
        ${spec.type === 'explore' ? '<button class="btn" id="again">Explore again</button>' : ''}
        <button class="btn primary" id="x">Continue</button></div>`, m => {
      m.parentElement.dataset.dismiss = 'no';
      on('#x', 'click', () => { closeModal(); BT = null; hub(levelUps.length ? 'party' : 'map'); }, m);
      on('#again', 'click', () => { closeModal(); BT = null; preBattle(spec); }, m);
    });
  }

  titleScreen();
})();
