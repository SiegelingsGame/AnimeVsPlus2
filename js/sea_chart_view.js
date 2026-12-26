/* The sea chart on screen (presentation only; rules in js/sea_chart.js): islands you have landed on in their own shape, the rest in fog,
 * dotted lanes, things afloat, pencil lines from people who pointed, and the boat, which sails while you watch.
 *  AVSeaChartView.open(panel, { state, mapId, aboard, goal, rows, sail, show, list, sfx, close })
 *    aboard  standing at a boat: islands can be sailed to. Otherwise the chart is only for looking and for finding the way.
 *    goal    map id the followed goal lies on · rows  AVWorldAreas.list(), for what is left on each island
 *    sail(key) → voyage plays out rules and saves · arrive(voyage) lands · show(row) follows a fight there · list() opens every place as cards
 * Godot: a Control scene; the boat is a PathFollow2D and each island a TextureRect made from its GridMap. */
(function (root) {
  'use strict';
  const SC = root.AVSeaChart, AR = root.AVWorldAreas, pics = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /** An island in outline, from its own tiles. A place not landed on yet is the same shape in pencil. */
  function picture(mapId, tone, pencil) {
    const id = mapId + (pencil ? '|p' : ''); if (pics[id]) return pics[id];
    const m = root.AVWorld.getMap(mapId), K = root.AVWorld.K, S = 2, c = document.createElement('canvas'); c.width = m.w * S; c.height = m.h * S;
    const g = c.getContext('2d'), kind = (x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : root.AVWorld.get(m, x, y), land = (x, y) => { const k = kind(x, y); return k !== K.VOID && k !== K.WATER; };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const k = kind(x, y); if (!land(x, y)) { if ([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]].some(([a, b]) => land(x + a, y + b))) { g.fillStyle = pencil ? 'rgba(42,15,74,.45)' : '#2a0f4a'; g.fillRect(x * S, y * S, S, S); } continue; }
      g.fillStyle = pencil ? '#e9e2cf' : k === K.BRIDGE ? '#a87f56' : k === K.ROAD || k === K.PLAZA ? '#fff4dc' : k === K.CLIFF || k === K.WALL ? 'rgba(42,15,74,.55)' : k === K.TALL || k === K.FOREST ? '#6fae6a' : tone;
      g.fillRect(x * S, y * S, S, S);
    }
    return pics[id] = c.toDataURL();
  }
  const toneOf = world => key => world.sea.tones[key] || '#f2d79a';

  function open(panel, o) {
    const { state, mapId } = o, world = SC.seaOf(mapId), { cols, rows: deep, boat } = world.sea, tone = toneOf(world), here = mapId.split(':').at(-1);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, row = key => o.rows.find(r => r.key === key);
    let ports, picked = null, sailing = null;
    const pct = (x, y) => `left:${(x / cols * 100).toFixed(2)}%;top:${(y / deep * 100).toFixed(2)}%`;
    const name = p => p.state === 'far' ? 'Somewhere in the fog' : p.name;
    const curve = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; return [mx - dy * 0.14, my + dx * 0.14]; };
    const at = key => ports.find(p => p.key === key).at;
    function lanes() {
      const out = SC.drawn(state, mapId).map(l => { const [from, to] = [l.from, l.to].sort(), a = at(from), b = at(to), c = curve(a, b), mid = [0, 1].map(i => 0.4225 * a[i] + 0.455 * c[i] + 0.1225 * b[i]);
        return `<path class="${l.open ? '' : 'shut'}" d="M${a} Q${c} ${b}"/>${l.glint ? `<path class="glint" d="M${mid[0]} ${mid[1] - 0.16}l.05 .11 .11 .05 -.11 .05 -.05 .11 -.05 -.11 -.11 -.05 .11 -.05z"/>` : ''}`; });
      if (!SC.found(state, world)) for (const b of SC.bearings(state, world)) out.push(`<path class="pencil" d="M${b.x} ${b.y} l${b.dir[0] * 7} ${b.dir[1] * 7}"/>`);
      return out.join('');
    }
    function grid() { return Array.from({ length: cols - 1 }, (_, i) => `<path d="M${i + 1} 0V${deep}"/>`).join('') + Array.from({ length: deep - 1 }, (_, i) => `<path d="M0 ${i + 1}H${cols}"/>`).join(''); }
    function draw() {
      ports = SC.ports(state, mapId);
      const onShip = ports.find(p => p.key === here), goal = o.goal && ports.find(p => p.mapId === o.goal && p.state !== 'here');
      panel.querySelector('.sea-zoom').innerHTML = `<svg viewBox="0 0 ${cols} ${deep}" aria-hidden="true"><g class="grid">${grid()}</g><g class="lanes">${lanes()}</g></svg>
        ${ports.map(p => `<button type="button" class="sea-isle ${p.state}${p.at[0] > cols - 1.2 ? ' east' : p.at[0] < 1.05 ? ' west' : ''}${p === goal ? ' goal' : ''}${p.key === picked ? ' picked' : ''}" data-isle="${p.key}" style="${pct(...p.at)}" aria-label="${esc(name(p))}${p === goal ? ', your next stop' : ''}${p.state === 'here' ? ', you are here' : ''}">
          ${p.state === 'far' ? '<i class="fog" aria-hidden="true"></i>' : `<img alt="" src="${picture(p.mapId, tone(p.key), p.state === 'near')}">`}<b>${p.state === 'far' ? '?' : esc(p.name.replace(/^The /, ''))}</b></button>`).join('')}
        <i class="sea-boat" aria-hidden="true" style="${pct(...(onShip ? onShip.at : [0, 0]))}"><u></u><s></s></i>`;
    }
    function card() {
      const box = panel.querySelector('.sea-card'), p = ports.find(q => q.key === picked);
      if (!p) { box.innerHTML = `<p>${o.aboard ? 'Tap an island to sail there.' : 'Tap an island to see what is left there. Sail from any dock.'} ${SC.bearings(state, world).length && !SC.found(state, world) ? 'Tap open water to look at a square.' : ''}</p>`; return; }
      const r = row(p.key), left = r ? r.fights - r.won : 0, facts = p.state === 'far' ? 'Nobody aboard has been that way yet.' : p.state === 'near' && p.why ? `The lane is shut: ${p.why}.` : [r && (r.fights ? `${r.won} of ${r.fights} fights won` : 'no fights'), r && r.state !== 'near' && r.secret != null && (r.secret ? 'secret found ✓' : 'a secret is still here')].filter(Boolean).join(' · ');
      const boss = p.state !== 'far' && r?.bosses.length ? `♛ ${r.bosses.map(b => b.name + (b.won ? ' ✓' : '')).join(' · ')}` : '', posts = p.state !== 'far' && r?.posts.length ? `⚔ ${r.posts.map(b => b.name + (b.won ? ' ✓' : '')).join(' · ')}` : '';
      const go = o.aboard && p.path && p.state !== 'here' ? `<button type="button" class="btn primary" data-sail="${p.key}">Set sail</button>` : !o.aboard && r?.next && p.state !== 'far' ? `<button type="button" class="btn" data-show="${p.key}">Show the way</button>` : '';
      box.innerHTML = `<div><h3>${esc(name(p))}${p.state === 'here' ? ' <span class="tag">You are here</span>' : left === 0 && r?.fights ? ' <span class="tag">All won</span>' : ''}</h3><p>${esc(facts)}</p>${boss ? `<p>${esc(boss)}</p>` : ''}${posts ? `<p>${esc(posts)}</p>` : ''}</div>${go}`;
    }
    const say = (who, text) => { panel.querySelector('.sea-log').textContent = (who ? `${who} ` : '') + text; };
    function voyage(key) {
      const v = o.sail(key); if (!v) return;
      const pins = v.path.map(at), boatEl = panel.querySelector('.sea-boat'), done = () => { if (sailing) { cancelAnimationFrame(sailing); sailing = null; o.arrive(v); } };
      panel.classList.add('under-way'); Object.assign(cam, { x: 0, y: 0, w: cols, h: deep }); place(); say('', v.finds.length ? v.finds[0].text : v.talk); o.sfx('item');
      panel.querySelector('.sea-card').innerHTML = `<p><b>${esc(boat[0].toUpperCase() + boat.slice(1))}</b> is under way.</p><button type="button" class="btn" data-skip>Land now</button>`;
      if (calm) { sailing = 1; setTimeout(done, 700); return; }
      const legs = pins.length - 1, each = Math.max(620, Math.min(1250, 2200 / legs)), start = performance.now();
      const step = now => {
        if (!boatEl.isConnected) { sailing = null; return; }
        const t = Math.max(0, Math.min(legs, (now - start) / each)), i = Math.min(legs - 1, Math.floor(t)), q = t - i, e = q * q * (3 - 2 * q), flip = v.path[i] > v.path[i + 1], [a, b] = [pins[i], pins[i + 1]], c = flip ? curve(b, a) : curve(a, b);
        const x = (1 - e) ** 2 * a[0] + 2 * e * (1 - e) * c[0] + e * e * b[0], y = (1 - e) ** 2 * a[1] + 2 * e * (1 - e) * c[1] + e * e * b[1];
        boatEl.style.cssText = pct(x, y); boatEl.classList.toggle('west', b[0] < a[0]);
        if (t >= legs) return done(); sailing = requestAnimationFrame(step);
      };
      sailing = requestAnimationFrame(step); panel._land = done;
    }
    function looked(x, y) {
      if (sailing) return;
      const r = SC.look(state, mapId, x, y); o.sfx(r.found ? 'levelup' : 'menu'); if (r.found) { o.saved(); picked = r.found; draw(); card(); }
      say(`${r.square}:`, r.lines[0]);
    }
    const lines = SC.bearings(state, world), puzzle = lines.length && !SC.found(state, world);
    panel.classList.add('sea-modal');
    panel.innerHTML = `<section class="sea${lines.length && !SC.found(state, world) ? ' puzzling' : ''}" aria-labelledby="sea-title"><header><h2 id="sea-title" tabindex="-1">${esc(world.sea.title || 'Sea chart')}</h2><button type="button" class="btn sea-list">All places</button><button type="button" class="btn sea-close" aria-label="Close the chart">✕</button></header>
      <div class="sea-sheet"><div class="sea-water"><div class="sea-zoom"></div></div><i class="sea-rose" aria-hidden="true">N</i>${Array.from({ length: cols }, (_, i) => `<span class="col" style="left:${(i + 0.5) / cols * 100}%">${String.fromCharCode(65 + i)}</span>`).join('')}${Array.from({ length: deep }, (_, i) => `<span class="row" style="top:${(i + 0.5) / deep * 100}%">${i + 1}</span>`).join('')}</div>
      <aside><p class="sea-log" role="status">${esc(puzzle ? lines.map(b => `${b.who}: ${b.words}.`).join(' ') : o.aboard ? `Aboard ${boat}.` : 'The chart, folded small.')}</p><div class="sea-card"></div>
      ${lines.length === world.sea.hidden?.bearings.length && !SC.found(state, world) ? `<form class="sea-look"><label>Square <select name="c" aria-label="Column">${Array.from({ length: cols }, (_, i) => `<option value="${i}">${String.fromCharCode(65 + i)}</option>`).join('')}</select><select name="r" aria-label="Row">${Array.from({ length: deep }, (_, i) => `<option value="${i}">${i + 1}</option>`).join('')}</select></label><button class="btn">Look there</button></form>` : ''}</aside></section>`;
    // the chart in the player's hands: the paper grows under the finger, the letters and numbers of the squares follow along the edge
    const cam = { x: 0, y: 0, w: cols, h: deep }, sheet = { w: cols, h: deep }, water = panel.querySelector('.sea-water'), Hand = root.AVMapHand;
    const place = () => {
      const z = water.firstElementChild.style, k = cols / cam.w; z.width = z.height = `${k * 100}%`; z.left = `${-cam.x / cam.w * 100}%`; z.top = `${-cam.y / cam.h * 100}%`;
      const edge = (s, from, size) => panel.querySelectorAll(s).forEach((el, i) => { const at = (i + 0.5 - from) / size; el.style[s === '.sea-sheet .col' ? 'left' : 'top'] = `${at * 100}%`; el.hidden = at < 0.02 || at > 0.98; });
      edge('.sea-sheet .col', cam.x, cam.w); edge('.sea-sheet .row', cam.y, cam.h);
    };
    Hand.attach(water, {
      pan: (dx, dy) => { cam.x -= dx / water.clientWidth * cam.w; cam.y -= dy / water.clientHeight * cam.h; Hand.hold(cam, sheet); place(); },
      zoom: (k, x, y) => { const q = water.getBoundingClientRect(); Hand.zoomed(cam, sheet, k, (x - q.left) / q.width, (y - q.top) / q.height, cols / 4); place(); },
      end: () => {},
    });
    draw();
    const goal = o.goal && ports.find(p => p.mapId === o.goal && p.state !== 'here'); picked = goal && goal.path ? goal.key : null; draw(); card();
    panel.addEventListener('click', e => {
      const hit = s => e.target.closest(s);
      if (hit('.sea-close')) return sailing ? panel._land() : o.close();
      if (hit('.sea-list')) return sailing ? null : o.list();
      if (hit('[data-skip]')) return panel._land?.();
      if (hit('[data-sail]')) return voyage(hit('[data-sail]').dataset.sail);
      if (hit('[data-show]')) return o.show(row(hit('[data-show]').dataset.show));
      if (sailing) return hit('.sea-water') && panel._land?.();
      const isle = hit('.sea-isle'); if (isle) { const again = picked === isle.dataset.isle; picked = isle.dataset.isle; draw(); card(); panel.querySelector(`[data-isle="${picked}"]`).focus({ preventScroll: true }); if (!again) o.sfx('menu'); return; }
      const water = hit('.sea-water'); if (water) { const r = water.firstElementChild.getBoundingClientRect(); looked(Math.min(cols - 0.01, (e.clientX - r.left) / r.width * cols), Math.min(deep - 0.01, (e.clientY - r.top) / r.height * deep)); }
    });
    panel.querySelector('.sea-look')?.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target); looked(+f.get('c') + 0.5, +f.get('r') + 0.5); });
    panel.querySelector('#sea-title').focus({ preventScroll: true });
    return { landed: () => !sailing };
  }
  root.AVSeaChartView = { open, picture };
})(window);
