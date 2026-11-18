/* ANIME VS+ Adventure — UI, progression and save system. */
(function () {
  'use strict';
  const D = window.AVData;
  const E = window.AVEngine;
  const R = window.AVRender;
  const WD = window.AVWorld;
  const ITEMS = WD.ITEMS;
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
    if (VIEW && VIEW.pause) VIEW.pause(true);
    $modal.innerHTML = `<div class="modal-bg"><div class="modal">${html}</div></div>`;
    const bg = $modal.firstChild;
    bg.addEventListener('click', e => { if (e.target === bg && bg.dataset.dismiss !== 'no') closeModal(); });
    if (onMount) onMount($modal.querySelector('.modal'));
  }
  function closeModal() { $modal.innerHTML = ''; if (VIEW && VIEW.pause && !BT) VIEW.pause(false); }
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
      v: 3, heroId: hero.id, roster: [hero], party: [hero.id], gold: 200, scrolls: [],
      progress: {}, recruited: [], tab: 'party', wins: 0, losses: 0, finished: false,
      settings: { speed: 1, auto: false },
      items: { herb: 3, potion: 1 }, world: { map: 'town:0', x: 15, y: 20, dir: 'up' }, lastInn: 0, shopSeed: 1, arcana: {},
      ws: { gone: {}, searched: {}, mined: {}, tools: {}, keys: {}, gems: 0 },
    };
  }
  function migrate(st) {
    st.settings = st.settings || { speed: 1, auto: false };
    st.items = st.items || { herb: 3, potion: 1 };
    st.world = st.world || { map: 'town:0', x: 15, y: 20, dir: 'up' };
    if (st.lastInn == null) st.lastInn = 0;
    st.shopSeed = st.shopSeed || 1; st.arcana = st.arcana || {};
    if (!st.tab || st.tab === 'map') st.tab = 'party';
    // v3: the overworld layout changed to the adventure-mode maps — restart outside Willowmere's inn.
    if (!st.v || st.v < 3) { st.world = { map: 'town:0', x: 15, y: 20, dir: 'up' }; st.v = 3; }
    st.ws = Object.assign({ gone: {}, searched: {}, mined: {}, tools: {}, keys: {}, gems: 0 }, st.ws || {});
    return st;
  }
  const char = id => S.roster.find(c => c.id === id);
  const maxHpOf = c => E.charStats(c).maxHp;
  const hpOf = c => (c.hp == null ? maxHpOf(c) : Math.min(c.hp, maxHpOf(c)));
  const conscious = () => partyChars().filter(c => hpOf(c) > 0);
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
    on('#cont', 'click', () => { S = migrate(existing); enterWorld(); });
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
          <p class="muted">You begin in <b>Willowmere</b>. Visit the Inn, Item Shop, Arcana, Dojo and Guild Hall, then head out the south road into the wilds. Monsters lurk in the grass; landmarks on the overworld are story battles that recruit allies and open the sealed passes.</p>
          <p class="muted small">Move with WASD / arrow keys (or click / tap where to go). Space or Enter talks and opens doors. Esc opens the menu.</p>
          <div class="row"><span class="spacer"></span><button class="btn primary" id="x">Let's go</button></div>`, m => on('#x', 'click', () => { closeModal(); enterWorld(); }, m));
      });
    }
    render();
  }

  // ------------------------------------------------------------------
  //  Hub
  // ------------------------------------------------------------------
  const TABS = [['party', '👥 Party'], ['moves', '📜 Moves'], ['bag', '🎒 Bag'], ['codex', '📖 Codex']];
  function hub(tab) {
    setView(null);
    if (tab && tab !== S.tab) window.scrollTo(0, 0);
    if (tab) S.tab = tab;
    if (S.tab === 'dojo' && !S.inDojo) S.tab = 'party';
    save();
    const tabs = S.inDojo ? [['dojo', '🏯 Dojo'], ...TABS] : TABS;
    $app.innerHTML = `
      <div class="topbar">
        <button class="btn primary" id="back">◀ ${S.inDojo ? 'Leave Dojo' : 'Back to world'}</button>
        <div class="tabs">${tabs.map(([k, l]) => `<button class="btn ${S.tab === k ? 'sel' : ''}" data-tab="${k}">${l}${k === 'moves' && S.scrolls.length ? ` <span class="tag">${S.scrolls.length}</span>` : ''}</button>`).join('')}</div>
        <span class="spacer"></span>
        <span class="gold">${pxIcon('ui_coin', 20, 'vertical-align:-4px;')} ${fmt(S.gold)}</span>
        <button class="btn ghost" id="menu" title="Save & quit to title">⏏ Title</button>
      </div>
      <div class="wrap" id="tab"></div>`;
    on('[data-tab]', 'click', b => hub(b.dataset.tab));
    on('#back', 'click', () => { S.inDojo = false; enterWorld(true); });
    on('#menu', 'click', () => { S.inDojo = false; save(); titleScreen(); });
    const t = document.getElementById('tab');
    ({ party: partyTab, moves: movesTab, bag: bagTab, dojo: dojoTab, codex: codexTab })[S.tab](t);
  }

  function charCard(c, extra = '') {
    const s = E.charStats(c);
    const need = E.xpToNext(c.level);
    return `<div class="panel ccard" style="${elc(c.element)}">
      <div class="head"><div class="avatar">${pxIcon(spriteForChar(c), 40)}</div>
        <div><b>${esc(c.name)}</b> ${c.isHero ? '<span class="tag">⭐ You</span>' : ''}<div class="row" style="gap:4px;margin-top:3px"><span class="tag">Lv ${c.level}</span>${clsTag(c.cls)}${elTag(c.element)}</div></div></div>
      <div class="stats"><div>HP<b>${fmt(hpOf(c))}<span class="muted small">/${fmt(s.maxHp)}</span></b></div><div>ATK<b>${s.atk}</b></div><div>DEF<b>${s.def}</b></div><div>SPD<b>${s.spd}</b></div></div>
      <div class="xpbar hpbar" title="HP"><i style="width:${Math.max(0, 100 * hpOf(c) / s.maxHp)}%"></i></div>${hpOf(c) <= 0 ? '<div class="small" style="color:var(--bad);margin-top:4px">💀 Knocked out — rest at an Inn or use a Spirit Orb.</div>' : ''}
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

  // ---------------- Bag ----------------
  function useItem(id) {
    const it = ITEMS[id];
    if (!S.items[id]) return toast('You have none left.');
    if (it.overworldOnly && !(S.world && S.world.map === 'world')) return toast('Tents can only be pitched in the wilds.');
    let did = false;
    for (const c of partyChars()) {
      const mx = maxHpOf(c), cur = hpOf(c);
      if (cur <= 0 && it.revive) { c.hp = Math.round(mx * it.revive); did = true; }
      else if (cur > 0 && it.heal && cur < mx) { c.hp = Math.min(mx, cur + Math.round(mx * it.heal)); if (c.hp >= mx) c.hp = null; did = true; }
    }
    if (!did) return toast('It would have no effect right now.');
    S.items[id]--; save();
    toast(`Used <b>${it.name}</b>.`);
    return true;
  }
  function bagTab(t) {
    const ids = Object.keys(ITEMS);
    t.innerHTML = `<div class="grid g2">
      <div class="panel"><h3>🎒 Bag</h3><p class="muted small">Items heal your party outside battle. Buy more at any town's Item Shop.</p>
        <div class="movelist">${ids.filter(id => !ITEMS[id].noShop || S.items[id]).map(id => { const it = ITEMS[id]; const n = S.items[id] || 0; return `<div class="mv">${pxIcon(it.icon, 28)} <div><b>${it.name}</b> <span class="muted small">×${n}</span><div class="small muted">${esc(it.desc)}</div></div><span class="spacer"></span><button class="btn small" data-use="${id}" ${n ? '' : 'disabled'}>Use</button></div>`; }).join('')}</div></div>
      <div class="panel"><h3>🧰 Tools & Treasures</h3>
        <div class="movelist">
          ${[['pickaxe', 'tool_pickaxe', 'Pickaxe', 'Mine ore & crystals'], ['rod', 'tool_rod', 'Fishing Rod', 'Fish at any water'], ['hammer', 'tool_hammer', 'Hammer', 'Break cracked walls']].map(([k, ic, n, d]) => `<div class="mv" style="${S.ws.tools[k] ? '' : 'opacity:.4'}">${pxIcon(ic, 28)} <div><b>${n}</b><div class="small muted">${S.ws.tools[k] ? d : 'Not owned — sold by Outfitters (🏯)'}</div></div></div>`).join('')}
          <div class="mv">${pxIcon('i_gem', 28)} <div><b>Gems</b> <span class="muted small">×${fmt(S.ws.gems)}</span><div class="small muted">Mined from ore and crystals. Spent at the secret Wizard and Black Market.</div></div></div>
          ${S.ws.keys.vault ? `<div class="mv">${pxIcon('o_key', 28)} <div><b>Vault Key</b><div class="small muted">Opens the Desert Vault.</div></div></div>` : ''}
        </div></div>
      <div class="panel"><h3>Party condition</h3><div class="movelist">${partyChars().map(c => `<div class="mv">${pxIcon(spriteForChar(c), 28)} <b>${esc(c.name)}</b><span class="spacer"></span><div class="xpbar hpbar" style="width:140px;margin:0"><i style="width:${100 * hpOf(c) / maxHpOf(c)}%"></i></div><span class="small">${fmt(hpOf(c))}/${fmt(maxHpOf(c))}</span></div>`).join('')}</div></div>
    </div>`;
    on('[data-use]', 'click', b => { if (useItem(b.dataset.use)) hub('bag'); }, t);
  }

  // ------------------------------------------------------------------
  //  Open world
  // ------------------------------------------------------------------
  function gateOpen(g) {
    if (g.type === 'door') return !!S.ws.keys[g.lock];
    return cleared(D.REGIONS[g.from].id) >= D.REGIONS[g.from].stages.length;
  }
  function enterWorld(quiet) {
    BT = null;
    $app.innerHTML = '<div id="world-host"></div>';
    const host = document.getElementById('world-host');
    const ex = new window.AVExplore.Explorer(host, {
      state: S.world, quiet,
      partyKeys: () => partyChars().map(spriteForChar),
      cleared: ri => cleared(D.REGIONS[ri].id),
      regionOpen: ri => regionUnlocked(ri),
      gateOpen,
      gateText: g => { if (g.type === 'door') return `The door to the ${g.name} is locked tight. Somewhere in the Ancient Ruin, a key must be hidden.`; const from = D.REGIONS[g.from], to = D.REGIONS[g.to]; const boss = from.stages[from.stages.length - 1].name; return `A sealed pass leads to the ${to.name}. It will open once ${boss} has been defeated.`; },
      onMove: st => { S.world = st; save(); },
      onMenu: () => { S.inDojo = false; hub(S.tab || 'party'); },
      hud: (goldEl, partyEl) => {
        goldEl.innerHTML = `${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)} <span style="color:#9fe8ff;margin-left:8px">${pxIcon('i_gem', 16, 'vertical-align:-3px;')} ${fmt(S.ws.gems)}</span>`;
        partyEl.innerHTML = partyChars().map(c => { const pct = 100 * hpOf(c) / maxHpOf(c); return `<div class="xpm">${pxIcon(spriteForChar(c), 26)}<div><b>${esc(c.name)}</b> <span class="muted">Lv ${c.level}</span><div class="xpbar hpbar"><i style="width:${pct}%"></i></div></div></div>`; }).join('');
      },
      onEncounter: (ri, biome, boost) => {
        if (!conscious().length) { ex.pause(false); ex.say('', ['Your party is too exhausted to fight. Rest at an Inn or use an item.']); return; }
        const spec = { type: 'explore', ri, biome, boost };
        startBattle(spec, buildEncounter(spec));
      },
      onStage: (ri, si, exp) => {
        const r = D.REGIONS[ri];
        if (!regionUnlocked(ri)) return exp.say('', ['An overwhelming presence blocks the way. You are not ready for this land yet.']);
        if (si > cleared(r.id)) return exp.say('', [`The way to ${r.stages[si].name} is guarded. Clear ${r.stages[si - 1].name} first.`]);
        if (!conscious().length) return exp.say('', ['Your party is too exhausted to fight. Rest at an Inn or use an item.']);
        preBattle({ type: 'stage', ri, si });
      },
      onShop: (type, ri, npc, exp) => openShop(type, ri, npc, exp),
      isGone: uid => !!(S.ws.gone[uid] || S.ws.mined[uid]),
      isSearched: uid => !!S.ws.searched[uid],
      onObject: (o, exp, isNpc) => interactObject(o, exp, isNpc),
      onFish: exp => fish(exp),
      caveName: (o, m) => { const w = m.warps[WD.key(o.x, o.y)]; return w ? (WD.CAVES[w.to.slice(5)] || {}).name || 'Cave' : 'Cave'; },
    });
    setView(ex);
  }

  // ---------------- Gathering, loot and wildlife (adventure-mode rules from rpg_class.py) ----------------
  const regionMult = ri => 1 + (ri || 0) * 0.6;
  function grantGold(n) { S.gold += n; return `+${fmt(n)} gold`; }
  function grantGems(n) { S.ws.gems += n; return `+${fmt(n)} gems`; }
  function grantItem(id, n = 1) { S.items[id] = (S.items[id] || 0) + n; return `${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`; }
  function grantScroll(level, slot) {
    const s2 = slot || E.pick(['basic', 'special', 'special', 'ultimate', 'enhancer']);
    const mv = s2 === 'enhancer' ? E.generateEnhancer(E.pick(D.COMMON_ENHANCERS), level, []) : E.generateAttackMove(s2, E.pick(D.PLAYABLE_ELEMENTS), level, []);
    S.scrolls.push({ ...mv, id: E.newId('s') });
    return `a ${D.SLOT_LABEL[mv.slot]} scroll: ${mv.name}`;
  }
  function healParty(frac) { for (const c of partyChars()) { const mx = maxHpOf(c), cur = hpOf(c); if (cur > 0) { c.hp = Math.min(mx, cur + Math.round(mx * frac)); if (c.hp >= mx) c.hp = null; } } }
  function ambush(exp, ri, biome) { exp.say('', ['Something lunges out at you!'], () => { const spec = { type: 'explore', ri, biome, ambush: true, boost: exp.map.levelBoost || 0 }; startBattle(spec, buildEncounter(spec)); }); }
  function interactObject(o, exp, isNpc) {
    const ri = exp.map.kind === 'world' ? exp.map.regionAt(o.x, o.y) : (exp.map.region || 0);
    const mult = regionMult(ri), lvl = Math.max(1, partyAvgLevel());
    const done = (title, lines, remove = true, gone = true) => {
      if (remove) { exp.removeObj(o); if (gone && o.uid) S.ws.gone[o.uid] = true; }
      exp.sparkle(o.x, o.y); save(); exp.updateHud(); exp.say(title, lines);
    };
    const R2 = (a, b) => Math.round(E.randInt(a, b) * mult);
    switch (o.act) {
      case 'coins': return done('', [`🪙 You found some coins! ${grantGold(R2(5, 20))}.`]);
      case 'purse': return done('', [`👛 A dropped coin purse! ${grantGold(R2(15, 50))}.`]);
      case 'sack': { const r = Math.random(); const extra = r < 0.25 ? ` Something hidden at the bottom... ${grantGold(R2(5, 40))}.` : ''; return done('', [`💰 A sack o' gold! ${grantGold(R2(40, 140))}.${extra}`]); }
      case 'pack': { const it = Math.random() < 0.6 ? grantItem(Math.random() < 0.7 ? 'herb' : 'potion') : null; return done('Lost Inventory', [`🎒 You found someone's lost pack. ${grantGold(R2(30, 90))}${it ? ` and ${it}` : ''}.`]); }
      case 'chest': {
        const lines = [`🎁 Treasure chest! ${grantGold(R2(80, 220))}.`];
        if (Math.random() < 0.4) lines.push(`Inside a padded pouch: ${grantItem(E.pick(['potion', 'orb', 'elixir', 'herb']))}.`);
        if (Math.random() < 0.3) lines.push(`A hidden compartment holds ${grantScroll(lvl)}.`);
        if (Math.random() < 0.3) lines.push(`Glittering gems! ${grantGems(R2(10, 30))}.`);
        return done('Treasure', lines);
      }
      case 'body': return done('', [`💀 You search a fallen adventurer. ${grantGold(R2(20, 80))}${Math.random() < 0.3 ? ` and ${grantItem('herb')}` : ''}.`]);
      case 'bones': { const r = Math.random(); return done('', [r < 0.15 ? `🦴 Among the remains you find ${grantScroll(lvl)}.` : r < 0.5 ? `🦴 Old remains... a few gems wedged between the bones. ${grantGems(R2(4, 15))}.` : `🦴 Just old bones. ${grantGold(R2(2, 12))} scattered nearby.`]); }
      case 'skeleton': return done('Skeleton', [`☠️ A skeleton clutches a weathered tome. You study it and copy down ${grantScroll(lvl + 1)}.`]);
      case 'pumpkin': if (Math.random() < 0.35) { exp.removeObj(o); S.ws.gone[o.uid] = true; return ambush(exp, ri, exp.map.kind === 'cave' ? 'cave' : null); } return done('', [`🎃 You crack open the pumpkin. Treats! ${grantItem('herb', 2)} and ${grantGold(R2(10, 40))}.`]);
      case 'xp': { const xp = 40 * lvl; for (const c of partyChars()) E.gainXp(c, xp); S.roster.forEach(c => { if (S.party.includes(c.id)) c.hp = null; }); return done('XP Boost', [`🆙 A surge of power! The party gains ${xp} XP and is fully healed.`]); }
      case 'heart': healParty(1); return done('', ['💗 A warm light washes over the party. Fully healed!']);
      case 'key': S.ws.keys[o.keyName] = true; return done('Key', ['🗝️ You found the Vault Key! It should open a sealed door in the Scorched Lands.']);
      case 'ore': {
        if (!S.ws.tools.pickaxe) { S.ws.tools.pickaxe = true; save(); return exp.say('', ['🪨 Inspecting the stone you found a ⛏️ Pickaxe wedged in a crack! You can now mine ore and crystals.']); }
        const lines = [`⛏️ You mined the ore. ${grantGems(R2(8, 30))}.`];
        if (Math.random() < 0.18) lines.push(`A gold nugget! ${grantGold(R2(30, 90))}.`);
        exp.removeObj(o); S.ws.mined[o.uid] = true; exp.sparkle(o.x, o.y, '#9fe8ff'); save(); exp.updateHud(); return exp.say('Mining', lines);
      }
      case 'crystal': {
        if (!S.ws.tools.pickaxe) return exp.say('', ['💎 Raw crystal, too hard to break by hand. If only you had a pickaxe...']);
        const lines = [`⛏️ You chip away a shining crystal! ${grantGems(R2(20, 60))}.`];
        if (Math.random() < 0.08) lines.push(`Inside the geode: ${grantItem('orb')}!`);
        exp.removeObj(o); S.ws.mined[o.uid] = true; exp.sparkle(o.x, o.y, '#c9f4ff'); save(); exp.updateHud(); return exp.say('Mining', lines);
      }
      case 'brick': {
        if (!S.ws.tools.hammer) return exp.say('', ['🧱 This brick wall sounds hollow... A hammer could break it.']);
        return done('Secret Stash', ['🔨 The wall crumbles, revealing a hidden stash!', `${grantGold(R2(150, 300))}, ${grantGems(R2(30, 60))} and ${grantScroll(lvl + 2, 'ultimate')}.`]);
      }
      case 'tree': case 'fruit': case 'cactus': {
        if (S.ws.searched[o.uid]) return exp.say('', [o.act === 'cactus' ? 'This cactus has already been picked over.' : 'You already searched this tree.']);
        S.ws.searched[o.uid] = true; save();
        const r = Math.random();
        if (o.act === 'fruit' && r < 0.45) { healParty(0.15); return done('', [`🍎 You shake down some fruit and share it out. (+15% HP)${Math.random() < 0.3 ? ` Something else fell too: ${grantGold(R2(10, 50))}.` : ''}`], false); }
        if (o.act === 'cactus' && r < 0.3) { healParty(0.1); return done('', ['🌵 You carefully tap the cactus for water. (+10% HP)'], false); }
        if (r < 0.62) return done('', [`You search the ${o.act === 'cactus' ? 'cactus' : 'tree'}... nothing here.`], false);
        if (r < 0.84) return done('', [`You found ${Math.random() < 0.5 ? grantGold(R2(10, 60)) : grantItem('herb')} tucked away!`], false);
        if (exp.map.kind !== 'town') return ambush(exp, ri, exp.map.kind === 'cave' ? 'cave' : null);
        return done('', ['Nothing here.'], false);
      }
      case 'rival': {
        if (!conscious().length) return exp.say('', ['Your party is too exhausted to fight. Rest first.']);
        const rv = o.rival;
        modal(`<h2>⚔️ Rival: ${esc(rv.enemy)}</h2><p class="muted">An elite ${esc(rv.enemy)} and its pack guard this spot. Rivals hit hard but always drop gems, gold and a move scroll. They don't return once defeated.</p>
          <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="x">Not now</button><button class="btn primary" id="go">Fight!</button></div>`, m => {
          on('#x', 'click', closeModal, m);
          on('#go', 'click', () => { closeModal(); const spec = { type: 'rival', ri: rv.region, uid: o.uid, enemy: rv.enemy, boost: rv.boost, biome: exp.map.kind === 'cave' ? 'cave' : null }; startBattle(spec, buildEncounter(spec)); }, m);
        });
        return;
      }
      case 'hunt': {
        const name = o.key.replace(/^w_|^npc_/, '');
        const r = Math.random();
        if (r < 0.33) { exp.removeObj(o); return exp.say('', [`The ${name} darts away into the wild...`]); }
        if (r < 0.75) { exp.removeObj(o); return done('Hunting', [`You successfully hunt the ${name}. ${grantItem(name === 'deer' ? 'meat' : Math.random() < 0.5 ? 'meat' : 'herb', name === 'deer' ? 2 : 1)} added to your bag.`], false); }
        exp.removeObj(o); return done('', [`The ${name} sniffs at you curiously... and leaves a gift! ${Math.random() < 0.5 ? grantGold(R2(10, 50)) : grantItem('herb')}.`], false);
      }
    }
  }
  function fish(exp) {
    if (!S.ws.tools.rod) return exp.say('', ["The water looks full of life. You can't fish without a 🎣 Fishing Rod — the Outfitter sells them."]);
    const ri = exp.map.kind === 'world' ? exp.map.regionAt(exp.p.x, exp.p.y) : (exp.map.region || 0);
    const r = Math.random(), mult = regionMult(ri);
    exp.pause(true);
    exp.say('', ['🎣 You cast your line...'], () => {
      let line;
      if (r < 0.3) line = 'Nothing is biting.';
      else if (r < 0.7) line = `A catch! ${grantItem('fish')} added to your bag.`;
      else if (r < 0.9) line = `You reel in a waterlogged pouch: ${grantGold(Math.round(E.randInt(20, 80) * mult))}!`;
      else line = `Something heavy! A sunken chest with ${grantGems(Math.round(E.randInt(10, 40) * mult))} and ${grantScroll(partyAvgLevel())}!`;
      save(); exp.updateHud(); exp.pause(false); exp.say('Fishing', [line]);
    });
  }

  // ---------------- Shops ----------------
  function partyAvgLevel() { const p = partyChars(); return Math.max(1, Math.round(p.reduce((a, c) => a + c.level, 0) / p.length)); }
  function innCost() { return 10 + partyAvgLevel() * 5; }
  function arcanaStock(ri) {
    const key = `${ri}:${S.shopSeed}`;
    if (S.arcana.key !== key) {
      const r = D.REGIONS[ri];
      const lvl = Math.max(r.minLevel, partyAvgLevel());
      const els = [...new Set([...r.enemies.map(e => e.element), ...D.PLAYABLE_ELEMENTS])];
      const stock = [];
      const slots = ['basic', 'special', 'special', 'ultimate', 'enhancer', 'basic'];
      for (const slot of slots) {
        if (slot === 'enhancer') stock.push(E.generateEnhancer(E.pick(D.COMMON_ENHANCERS), lvl, stock));
        else stock.push(E.generateAttackMove(slot, E.pick(els.slice(0, 8 + ri * 2)), lvl, stock));
      }
      S.arcana = { key, stock: stock.map(m => ({ ...m, price: Math.round(({ basic: 50, special: 110, ultimate: 260, enhancer: 140 }[m.slot]) * (1 + lvl / 10)) })) };
    }
    return S.arcana.stock;
  }
  function openShop(type, ri, npc, exp) {
    const town = WD.TOWNS[ri];
    const close = () => { closeModal(); exp.updateHud(); };
    if (type === 'inn') {
      const cost = innCost();
      modal(`<div class="shop-head">${pxIcon('npc_innkeeper', 48)}<div><h2>${town.name} Inn</h2><p class="muted">"Welcome, traveler! A warm bed restores your whole party — even the knocked out."</p></div></div>
        <div class="movelist">${partyChars().map(c => `<div class="mv">${pxIcon(spriteForChar(c), 28)} <b>${esc(c.name)}</b><span class="spacer"></span><span class="small">${fmt(hpOf(c))}/${fmt(maxHpOf(c))}</span></div>`).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="gold">Rest: ${pxIcon('ui_coin', 16, 'vertical-align:-3px;')} ${cost}</span><span class="spacer"></span><button class="btn ghost" id="x">Leave</button><button class="btn primary" id="rest" ${S.gold >= cost ? '' : 'disabled'}>Rest & Save</button></div>`, m => {
        on('#x', 'click', close, m);
        on('#rest', 'click', () => {
          S.gold -= cost; S.roster.forEach(c => { c.hp = null; }); S.lastInn = ri; S.ws.mined = {}; save();
          closeModal(); exp.updateHud();
          exp.fade(() => {});
          setTimeout(() => exp.say(npc.name, ['Good morning! Your party is fully rested. (Game saved.)']), 350);
        }, m);
      });
      return;
    }
    if (type === 'item') {
      const render = () => modal(`<div class="shop-head">${pxIcon('npc_shopkeeper', 48)}<div><h2>${town.name} Item Shop</h2><p class="muted">"Herbs, potions, orbs — everything a fighter needs between scraps."</p></div><span class="spacer"></span><span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span></div>
        <div class="movelist">${Object.entries(ITEMS).filter(([, it]) => !it.noShop).map(([id, it]) => `<div class="mv">${pxIcon(it.icon, 32)} <div><b>${it.name}</b> <span class="muted small">owned ×${S.items[id] || 0}</span><div class="small muted">${esc(it.desc)}</div></div><span class="spacer"></span><button class="btn small" data-buy="${id}" ${S.gold >= it.price ? '' : 'disabled'}>Buy ${it.price}</button></div>`).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
        on('#x', 'click', close, m);
        on('[data-buy]', 'click', b => { const it = ITEMS[b.dataset.buy]; if (S.gold < it.price) return; S.gold -= it.price; S.items[b.dataset.buy] = (S.items[b.dataset.buy] || 0) + 1; save(); render(); }, m);
      });
      render(); return;
    }
    if (type === 'arcana') {
      const render = () => { const stock = arcanaStock(ri); modal(`<div class="shop-head">${pxIcon('npc_librarian', 48)}<div><h2>${town.name} Arcana</h2><p class="muted">"Move scrolls, freshly inked. Teach them to any fighter from the Menu → Moves. New stock after your next victory."</p></div><span class="spacer"></span><span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span></div>
        <div class="movelist">${stock.map((mv, i) => moveLine(mv, null, ` <span class="spacer"></span>${mv.sold ? '<span class="tag">Sold</span>' : `<button class="btn small" data-buy="${i}" ${S.gold >= mv.price ? '' : 'disabled'}>Buy ${mv.price}</button>`}`)).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="muted small">You hold ${S.scrolls.length} scroll${S.scrolls.length === 1 ? '' : 's'}.</span><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
        on('#x', 'click', close, m);
        on('[data-buy]', 'click', b => { const mv = stock[+b.dataset.buy]; if (S.gold < mv.price || mv.sold) return; S.gold -= mv.price; mv.sold = true; const { price, sold, ...clean } = mv; S.scrolls.push({ ...clean, id: E.newId('s') }); save(); toast(`Bought <b>${esc(mv.name)}</b> scroll.`); render(); }, m);
      }); };
      render(); return;
    }
    if (['general', 'outfitter', 'healer', 'wizard', 'black'].includes(type)) return openMerchant(type, ri, npc, exp);
    if (type === 'dojo') { exp.say(npc.name, ['Train hard. Gold buys technique here — choose a fighter, a slot and an element.'], () => { S.inDojo = true; hub('dojo'); }); return; }
    if (type === 'guild') {
      const bench = S.roster.filter(c => !S.party.includes(c.id));
      exp.say(npc.name, [`Welcome to the Guild Hall. You have ${S.roster.length} fighter${S.roster.length > 1 ? 's' : ''} on the roster${bench.length ? `, ${bench.length} waiting here` : ''}. Let's set up your party.`], () => hub('party'));
    }
  }

  // Overworld merchants from the adventure maps: 🏪 general, 🏯 outfitter, 🏥 healer, and the secret 🧙 wizard / 🕴️ black market.
  const HIRE_NAMES = ['Ryo Kagami', 'Mina Starling', 'Dax Ironvein', 'Suki Ember', 'Holt Graves', 'Nyx Vantablack', 'Tobi Reed', 'Kira Voss', 'Bram Thistle', 'Yuna Frost'];
  function openMerchant(type, ri, npc, exp) {
    const mult = regionMult(ri), lvl = partyAvgLevel();
    const close = () => { closeModal(); exp.updateHud(); };
    const wallet = `<span class="gold">${pxIcon('ui_coin', 16, 'vertical-align:-3px;')} ${fmt(S.gold)}</span> <span style="color:#9fe8ff;font-weight:800">${pxIcon('i_gem', 16, 'vertical-align:-3px;')} ${fmt(S.ws.gems)}</span>`;
    const intro = {
      general: '"Seeds that make you stronger, herbs for the road. Best prices this side of the Geostorm!"',
      outfitter: '"Every adventurer needs the right tools. Pickaxes for ore, rods for fishing, hammers for... walls that need hammering."',
      healer: '"Let me patch you up. Nobody walks out of my clinic hurting."',
      wizard: '"Ah, a seeker. I trade knowledge for gems — mined from the earth, as is proper."',
      black: '"You didn\'t see me. I didn\'t see you. Now — interested in something... rare?"',
    }[type];
    let goods = [];
    if (type === 'general') {
      goods = [
        { id: 'seed_atk', name: 'Power Seed', icon: 'i_seed_atk', desc: 'Permanently +12 ATK for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.atk = (c.bonus.atk || 0) + 12; } },
        { id: 'seed_def', name: 'Guard Seed', icon: 'i_seed_def', desc: 'Permanently +12 DEF for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.def = (c.bonus.def || 0) + 12; } },
        { id: 'seed_hp', name: 'Life Seed', icon: 'i_seed_hp', desc: 'Permanently +150 max HP for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.hp = (c.bonus.hp || 0) + 150; } },
        { id: 'herb', name: ITEMS.herb.name, icon: ITEMS.herb.icon, desc: ITEMS.herb.desc, gold: ITEMS.herb.price, buy: () => grantItem('herb') },
        { id: 'tent', name: ITEMS.tent.name, icon: ITEMS.tent.icon, desc: ITEMS.tent.desc, gold: ITEMS.tent.price, buy: () => grantItem('tent') },
      ];
    } else if (type === 'outfitter') {
      goods = [
        { id: 'pickaxe', name: 'Pickaxe', icon: 'tool_pickaxe', desc: 'Mine 🪨 ore and 💎 crystals for gems.', gold: 120, owned: !!S.ws.tools.pickaxe, buy: () => { S.ws.tools.pickaxe = true; return 'Pickaxe'; } },
        { id: 'rod', name: 'Fishing Rod', icon: 'tool_rod', desc: 'Face water and press Space to fish.', gold: 150, owned: !!S.ws.tools.rod, buy: () => { S.ws.tools.rod = true; return 'Fishing Rod'; } },
        { id: 'hammer', name: 'Hammer', icon: 'tool_hammer', desc: 'Smash cracked 🧱 brick walls to find secret stashes.', gold: 200, owned: !!S.ws.tools.hammer, buy: () => { S.ws.tools.hammer = true; return 'Hammer'; } },
      ];
    } else if (type === 'healer') {
      goods = [
        { id: 'heal', name: 'Full treatment', icon: 'o_heart', desc: 'Fully heal and revive the whole party.', gold: Math.round(40 * mult + lvl * 6), buy: () => { S.roster.forEach(c => { if (S.party.includes(c.id)) c.hp = null; }); return 'Full treatment'; } },
        { id: 'potion', name: ITEMS.potion.name, icon: ITEMS.potion.icon, desc: ITEMS.potion.desc, gold: ITEMS.potion.price, buy: () => grantItem('potion') },
        { id: 'orb', name: ITEMS.orb.name, icon: ITEMS.orb.icon, desc: ITEMS.orb.desc, gold: ITEMS.orb.price, buy: () => grantItem('orb') },
      ];
    } else if (type === 'wizard') {
      goods = [
        { id: 'tome', name: 'Tome of Experience', icon: 'o_xp', desc: `Every party member gains ${60 * lvl} XP.`, gems: 90, buy: () => { for (const c of partyChars()) { const r = E.gainXp(c, 60 * lvl); if (r.levels) c.hp = null; } return 'Tome of Experience'; } },
        { id: 'ult', name: 'Arcane Ultimate Scroll', icon: 'i_tome', desc: 'A powerful Ultimate move scroll of any element (+3 levels).', gems: 160, buy: () => grantScroll(lvl + 3, 'ultimate') },
        { id: 'elixir', name: ITEMS.elixir.name, icon: ITEMS.elixir.icon, desc: ITEMS.elixir.desc, gems: 70, buy: () => grantItem('elixir') },
      ];
    } else if (type === 'black') {
      const free = HIRE_NAMES.filter(n => !S.roster.some(c => c.name === n));
      goods = [
        { id: 'hire', name: 'Mercenary Contract', icon: 'i_contract', desc: free.length ? 'Hire a wandering fighter (random class & element) to join your roster.' : 'No mercenaries left to hire.', gold: Math.round(600 * mult), sold: !free.length, buy: () => {
          const ch = E.createCharacter({ name: E.pick(free), cls: E.pick(Object.keys(CLASSES)), element: E.pick(D.PLAYABLE_ELEMENTS), level: Math.max(1, lvl - 1) });
          S.roster.push(ch); if (S.party.length < MAX_PARTY) S.party.push(ch.id);
          return `${ch.name} (${ch.cls}, ${ch.element})`;
        } },
        { id: 'rare_enh', name: 'Forbidden Enhancer Scroll', icon: 'i_map', desc: 'A rare SOULCHAIN or GAMBLE enhancer you cannot find anywhere else.', gems: 200, buy: () => { const mv = E.generateEnhancer(E.pick(['SOULCHAIN', 'GAMBLE']), lvl, []); S.scrolls.push({ ...mv, id: E.newId('s') }); return `${mv.name} (${mv.type})`; } },
        { id: 'slots', name: '🎰 Slot Machine', icon: 'o_coins', desc: 'One pull. Anything can happen.', gold: Math.round(100 * mult), repeat: true, buy: () => {
          const r = Math.random();
          if (r < 0.02) return `JACKPOT! ${grantGold(Math.round(2000 * mult))} and ${grantGems(150)}`;
          if (r < 0.15) return `Winner! ${grantScroll(lvl + 1)}`;
          if (r < 0.35) return `Not bad: ${grantGems(Math.round(30 * mult))}`;
          if (r < 0.6) return `Small win: ${grantGold(Math.round(70 * mult))}`;
          return 'Nothing. The machine whirs smugly.';
        } },
      ];
    }
    const render = msg => modal(`<div class="shop-head">${pxIcon(npc.key, 48)}<div><h2>${esc(npc.name)}</h2><p class="muted">${intro}</p></div><span class="spacer"></span><div>${wallet}</div></div>
      ${msg ? `<div class="panel" style="padding:8px 12px;margin-bottom:8px;border-color:var(--gold)">${msg}</div>` : ''}
      <div class="movelist">${goods.map((g2, i) => { const price = g2.gems ? `${pxIcon('i_gem', 14, 'vertical-align:-2px;')} ${g2.gems}` : `${g2.gold}`; const can = g2.gems ? S.ws.gems >= g2.gems : S.gold >= g2.gold; return `<div class="mv">${pxIcon(g2.icon, 32)} <div><b>${esc(g2.name)}</b><div class="small muted">${esc(g2.desc)}</div></div><span class="spacer"></span>${g2.owned ? '<span class="tag">Owned</span>' : g2.sold ? '<span class="tag">Sold out</span>' : `<button class="btn small" data-buy="${i}" ${can ? '' : 'disabled'}>${g2.pick ? 'Buy for…' : 'Buy'} ${price}</button>`}</div>`; }).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
      on('#x', 'click', close, m);
      on('[data-buy]', 'click', b => {
        const g2 = goods[+b.dataset.buy];
        const pay = () => { if (g2.gems) S.ws.gems -= g2.gems; else S.gold -= g2.gold; };
        if (g2.pick) {
          modal(`<h2>${esc(g2.name)}</h2><p class="muted">Who eats it?</p><div class="movelist">${S.roster.map(c => `<button class="btn mv" data-who="${c.id}" style="width:100%">${pxIcon(spriteForChar(c), 28)} <b>${esc(c.name)}</b> <span class="muted small">Lv ${c.level}</span></button>`).join('')}</div><div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn ghost" id="cancel">Cancel</button></div>`, m2 => {
            on('#cancel', 'click', () => render(), m2);
            on('[data-who]', 'click', bb => { const c = char(bb.dataset.who); pay(); g2.pick(c); save(); render(`${esc(c.name)} ate the ${esc(g2.name)}!`); }, m2);
          });
          return;
        }
        pay(); const got = g2.buy(); if (!g2.repeat && (g2.id === 'pickaxe' || g2.id === 'rod' || g2.id === 'hammer')) g2.owned = true;
        save(); render(`${g2.repeat ? '' : 'Purchased: '}${got}`);
      }, m);
    });
    render();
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
      const lvl = E.randInt(r.minLevel, Math.max(r.minLevel, top)) + (spec.boost || 0);
      const n = E.randInt(1, Math.min(3, 1 + Math.floor(cleared(r.id) / 2) + (partyChars().length > 1 ? 1 : 0)));
      const foes = []; for (let i = 0; i < n; i++) foes.push(E.makeEnemy(E.pick(r.enemies), lvl));
      const where = spec.biome === 'cave' ? '🕳️ Cave encounter' : spec.ambush ? `💥 Ambush!` : `${r.emoji} Wild encounter`;
      return { title: `${where} · ${r.name}`, enemies: foes, level: lvl, flee: true };
    }
    if (spec.type === 'rival') {
      const lvl = Math.max(r.minLevel, r.stages[Math.min(cleared(r.id), r.stages.length - 1)].level) + (spec.boost || 2);
      const lead = r.enemies.find(e => e.name === spec.enemy) || r.enemies[0];
      const foes = [E.makeEnemy(lead, lvl, { hpMult: 1.1 }), E.makeEnemy(E.pick(r.enemies), lvl - 1)];
      if (cleared(r.id) >= 2) foes.push(E.makeEnemy(E.pick(r.enemies), lvl - 1));
      return { title: `⚔️ Rival · ${lead.name}`, enemies: foes, level: lvl, flee: true, rival: true };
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
    if (!conscious().length) return toast('Your party is knocked out. Rest at an Inn first.');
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
    const biome = BT.spec ? (BT.spec.biome === 'cave' ? 'cave' : D.REGIONS[BT.spec.ri].id) : 'outskirts';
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
      clearTimeout(BT.timer); writeBackHp(BT.B); BT.ended = true; BT = null; enterWorld(true);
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
  function writeBackHp(B) {
    for (const u of B.units) {
      if (u.side !== 'party' || !u.charId) continue;
      const c = char(u.charId); if (!c) continue;
      const mx = maxHpOf(c);
      c.hp = u.dead ? 0 : Math.max(1, Math.min(mx, Math.round(u.hp)));
      if (c.hp >= mx) c.hp = null;
    }
  }
  function endBattle() {
    if (!BT || BT.ended) return;
    BT.ended = true; clearTimeout(BT.timer);
    const { B, spec, enc } = BT;
    const win = B.winner === 'party';
    writeBackHp(B);
    let wiped = false;
    if (!win) {
      // Defeat: wake up at the last inn, fully healed, minus some gold.
      wiped = true;
      const lost = Math.round(S.gold * 0.2); S.gold -= lost;
      S.roster.forEach(c => { c.hp = null; });
      const t = WD.town(S.lastInn); const inn = t.buildings.find(b => b.type === 'inn');
      S.world = { map: `town:${S.lastInn}`, x: inn.door.x, y: inn.door.y + 1, dir: 'down' };
      BT.lostGold = lost;
    }
    if (win) S.shopSeed++;
    let rivalLoot = '';
    if (win && spec.type === 'rival') {
      S.ws.gone[spec.uid] = true;
      const gems = 25 + spec.ri * 20 + E.randInt(0, 20), bonusGold = 60 + spec.ri * 60;
      S.ws.gems += gems; S.gold += bonusGold;
      rivalLoot = `<div class="panel" style="margin-top:8px;border-color:#ff5a5a"><b>⚔️ Rival defeated!</b><div class="small">+${fmt(bonusGold)} gold · ${pxIcon('i_gem', 16, 'vertical-align:-3px;')} +${gems} gems · a move scroll</div></div>`;
      const mv = E.pick(Object.values(enc.enemies[0].moves));
      S.scrolls.push({ ...mv, id: E.newId('s'), ap: Math.round(mv.ap), learnedAt: enc.enemies[0].level });
    }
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
      if (r.levels) { levelUps.push({ c, ...r }); c.hp = null; }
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
    lines.push(`<p>${win ? '🏆 <b>Victory!</b>' : `☠️ <b>Defeat.</b> You wake up at the ${WD.TOWNS[S.lastInn].name} Inn${BT.lostGold ? `, ${fmt(BT.lostGold)} gold lighter` : ''}. Train up, change your moves or try a different party.`}</p>`);
    lines.push(`<p>+${fmt(xp)} XP${gold ? ` · <span class="gold">+🪙${fmt(gold)}</span>` : ''} · ${B.turn} turns${mvp ? ` · MVP: <b>${esc(mvp.name)}</b> (${fmt(mvp.stats.dealt)} dmg)` : ''}</p>`);
    for (const l of levelUps) {
      lines.push(`<div class="panel" style="margin:6px 0;padding:10px"><b>⬆️ ${esc(l.c.name)} reached Lv ${l.c.level}!</b>
        ${D.SLOT_ORDER.filter(s => D.SLOT_UNLOCK[s] > l.c.level - l.levels && D.SLOT_UNLOCK[s] <= l.c.level).map(s => `<div class="small" style="color:var(--gold)">🔓 ${D.SLOT_LABEL[s]} slot unlocked!</div>`).join('')}
        ${l.learned.length ? `<div class="small muted">New moves:</div><div class="movelist">${l.learned.map(m => moveLine(m, l.c.level)).join('')}</div>` : ''}</div>`);
    }
    if (drops.length) lines.push(`<div class="small muted" style="margin-top:6px">📜 Scrolls found (teach them in the Moves tab):</div><div class="movelist">${drops.map(m => moveLine(m)).join('')}</div>`);
    if (rivalLoot) lines.push(rivalLoot);
    if (recruit) lines.push(`<div class="panel" style="margin-top:8px;border-color:var(--gold)"><b>🤝 ${esc(recruit.def.name)} joins you!</b><div class="small muted">${esc(recruit.def.blurb)}</div><div class="row" style="gap:4px;margin-top:4px">${clsTag(recruit.def.cls)}${elTag(recruit.def.element)}<span class="tag">Lv ${recruit.ch.level}</span>${S.party.includes(recruit.ch.id) ? '<span class="tag">Added to party</span>' : '<span class="tag">On the bench</span>'}</div></div>`);
    if (regionClear) lines.push(`<div class="panel" style="margin-top:8px;border-color:var(--accent)"><b>${regionClear.emoji} ${regionClear.name} cleared!</b><div class="small muted">${S.finished ? 'You have conquered the multiverse! 🎉' : `The sealed pass to the ${D.REGIONS[D.REGIONS.indexOf(regionClear) + 1].name} is now open.`}</div></div>`);
    if (win) { const hurt = partyChars().filter(c => hpOf(c) < maxHpOf(c)); if (hurt.length) lines.push(`<div class="small muted" style="margin-top:6px">❤️ HP carries over between battles — rest at an Inn or use items from the Bag.</div>`); }

    modal(`<h2>${win ? 'Victory' : 'Defeat'}</h2>${lines.join('')}
      <div class="row" style="margin-top:12px"><span class="spacer"></span>
        ${levelUps.length || drops.length ? '<button class="btn" id="menu2">Open Menu</button>' : ''}
        <button class="btn primary" id="x">Continue</button></div>`, m => {
      m.parentElement.dataset.dismiss = 'no';
      on('#x', 'click', () => { BT = null; closeModal(); enterWorld(!wiped); }, m);
      on('#menu2', 'click', () => { BT = null; closeModal(); hub(drops.length ? 'moves' : 'party'); }, m);
    });
  }

  titleScreen();
})();
