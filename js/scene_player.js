/* Acts out the scenes of js/site_scenes.js in the live world: people walk up, talk, ask, startle, attack.
 * Presentation only. It never touches the save: the game hears `fight` and `done` and does the rest.
 * Godot: an AnimationPlayer / Tween sequence on the overworld scene; `fight` and `done` become signals. */
(function (root) {
  'use strict';
  const PLACES = [[2, 0], [-2, 0], [3, 1]], WALK_IN = 5;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /** o: { label (narrator's name), lore, steps (default: the scene's own), here (cast already standing there), cast (more of it: the foes of a quest's own
   *  fight), deed ({ label, detail, locked, steps } from js/class_deeds.js) with onDeed(), brief (seen before:
   *  straight to the first choice or fight), from ([x, y]: where 'spring' jumps out), told (the lore has been read), alive() (is this view still the open one), fight(foes, after, edge, told), done(gifts) } */
  function play(ex, scene, o) {
    const S = root.AVSiteScenes, W = root.AVWorld, people = { ...scene.cast, ...o.cast }, screen = ex.$('.xw'), cast = new Map(), gifts = [];
    const spot = { x: ex.p.x, y: ex.p.y };
    let skipping = !!o.brief, edge = false, told = !!o.told, over = false;
    const on = () => !over && o.alive();
    const hold = v => { ex.paused = v; if (v) { ex.keys.clear(); ex.path = []; ex.stick = { x: 0, y: 0 }; } };
    /** With somebody else on the stage the narrator's shot stays wide: close up, a phone shows one person. */
    const frame = () => { if (ex.sceneFocus) ex.sceneFocus.wide = cast.size > 0; };
    const face = (a, b) => { const dx = b.px - a.px, dy = b.py - a.py; a.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };

    /** Open ground round the marker, with the way to each tile. */
    const ground = () => {
      const seen = new Map([[W.key(spot.x, spot.y), null]]), q = [[spot.x, spot.y, 0]];
      for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = q[i][0] + dx, y = q[i][1] + dy, k = W.key(x, y);
        if (seen.has(k) || Math.abs(x - spot.x) > WALK_IN + 3 || Math.abs(y - spot.y) > 4 || ex.blocked(x, y) || ex.map.warps[k] || ex.map.triggers?.[k]) continue;
        seen.set(k, q[i]); q.push([x, y, q[i][2] + 1]); // third: steps from the marker
      }
      return q.slice(1);
    };
    const nearest = (tiles, x, y) => tiles.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
    /** Where to stand: near the wished-for place, few steps from the hero, on a free tile, and not hidden by a wall just south of it. */
    const place = (tiles, x, y) => {
      const taken = new Set([...cast.values()].map(a => W.key(a.spot[0], a.spot[1])));
      const cost = t => Math.hypot(t[0] - x, t[1] - y) + Math.max(0, t[2] - 3) + (ex.blocked(t[0], t[1] + 1) ? 1.6 : 0) + (taken.has(W.key(t[0], t[1])) ? 9 : 0);
      return tiles.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    };
    function add(id, walk, ghost, leap) {
      if (cast.has(id)) return cast.get(id);
      const [key, name] = people[id], [ox, oy] = PLACES[cast.size % PLACES.length], tiles = ground();
      const stand = tiles.length ? place(tiles, spot.x + ox, spot.y + oy) : [spot.x, spot.y];
      const local = ex.npcs.find(n => !n.scene && n.name === name);
      if (local) return join(id, local, stand, tiles, walk);
      const from = leap && o.from && tiles.length ? nearest(tiles, ...o.from) : walk && tiles.length ? nearest(tiles, spot.x + ox + Math.sign(ox) * WALK_IN, spot.y + oy) : stand;
      const dressed = key.startsWith('npc_') && root.AVCustom ? root.AVCustom.npcVariant(key, name) : key;
      const a = { id: 'scene:' + id, key: dressed, name, lines: [], wander: 0, scene: true, ghost, pace: leap ? 85 : 190, x: from[0], y: from[1], px: from[0], py: from[1], home: { x: stand[0], y: stand[1] }, spot: stand, dir: 'down', mv: null, next: Infinity };
      cast.set(id, a); ex.npcs.push(a); frame();
      a.route = ex.findPath(from[0], from[1], stand[0], stand[1], false) || [];
      return a;
    }
    /** Somebody who lives here takes part as themselves, and is given back when the scene lets them go. */
    function join(id, a, stand, tiles, walk) {
      const { wander, next, pace, dir } = a, home = [Math.round(a.x), Math.round(a.y)], far = Math.hypot(home[0] - spot.x, home[1] - spot.y) > 8;
      cast.set(id, a); frame(); a.route = []; a.spot = walk || far ? stand : home; Object.assign(a, { wander: 0, next: Infinity, pace: 190 });
      a.giveBack = async () => {
        delete a.giveBack; delete a.spot;
        if (far) put(a, ...home); else if (a.x !== home[0] || a.y !== home[1]) { a.route = ex.findPath(a.x, a.y, ...home, false) || []; while (ex.npcs.includes(a) && o.alive() && (a.route.length || a.mv)) { step(a); await sleep(30); } put(a, ...home); }
        Object.assign(a, { wander, next, pace, dir });
      };
      if (far) put(a, ...(tiles.length && walk ? nearest(tiles, stand[0] + Math.sign(stand[0] - spot.x) * WALK_IN, stand[1]) : stand));
      if (walk) a.route = ex.findPath(a.x, a.y, stand[0], stand[1], false) || [];
      return a;
    }
    const step = a => { if (a.mv) return; const [x, y] = a.route.shift(); a.dir = x > a.x ? 'right' : x < a.x ? 'left' : y > a.y ? 'down' : 'up'; a.mv = { fx: a.x, fy: a.y, tx: x, ty: y, t: 0 }; };
    const put = (a, x, y) => { Object.assign(a, { x, y, px: x, py: y, mv: null, route: [] }); };
    async function walk(a) {
      while (on() && (a.route.length || a.mv)) {
        if (skipping) { const [x, y] = a.route.at(-1) || [a.mv.tx, a.mv.ty]; put(a, x, y); break; }
        step(a);
        await sleep(30);
      }
      if (on()) face(a, ex.p);
    }
    const drop = id => { const a = cast.get(id); if (!a) return; cast.delete(id); frame(); if (a.giveBack) a.giveBack(); else ex.npcs = ex.npcs.filter(n => n !== a); };
    /** One line on the screen; Skip runs on to the next choice, prompt or fight. */
    const line = (name, text) => skipping ? null : new Promise(next => {
      hold(false);
      ex.say(name, [text], () => { hold(true); next(); }, null, { skip: true, onSkip: () => { skipping = true; } });
    });
    const tell = async () => { if (!told) { told = true; await line(o.label, o.lore); } };
    const jolt = async sound => {
      if (skipping) return;
      root.AVAudio?.sfx(sound); screen.classList.remove('is-jolted'); void screen.offsetWidth; screen.classList.add('is-jolted');
      await sleep(340);
    };
    /** Tap in time. A wide bar runs down on the button itself. */
    const prompt = text => new Promise(res => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'xact'; b.style.setProperty('--ms', S.ACT_MS + 'ms');
      b.innerHTML = '<b></b><i aria-hidden="true"></i>'; b.firstChild.textContent = text;
      const end = hit => { clearTimeout(timer); b.remove(); if (hit) root.AVAudio?.sfx('coin'); res(hit); };
      const timer = setTimeout(() => end(false), S.ACT_MS);
      b.addEventListener('click', e => { e.stopPropagation(); end(true); });
      screen.append(b); b.focus({ preventScroll: true }); root.AVAudio?.sfx('encounter');
    });

    /** The class deed joins the scene's first question: as a golden reply, or as a hint when nobody here has the class. */
    const deedReply = (next, asked) => {
      const deed = o.deed, first = scene.steps.find(s => s[0] === 'ask');
      if (!deed || JSON.stringify(first) !== JSON.stringify(asked)) return [];
      return [{ label: deed.label, detail: deed.detail, deed: true, locked: deed.locked, next: () => { o.onDeed(); next(deed.steps); } }];
    };

    /** Runs steps in order. False once a fight has taken over, or the view is gone. */
    async function run(steps) {
      for (const [kind, ...a] of steps) {
        if (!on()) return false;
        if (kind === 'enter') { hold(true); const who = a.map(id => add(id, !skipping)); face(ex.p, (who[0].giveBack ? who[0].x : who[0].home.x) >= spot.x ? { px: spot.x + 1, py: spot.y } : { px: spot.x - 1, py: spot.y }); await Promise.all(who.map(walk)); }
        else if (kind === 'spring') { hold(true); const n = add(a[0], !skipping, false, true); face(ex.p, n); if (!skipping) { ex.sparkle(n.x, n.y, '#ffcf4a'); await jolt('thud'); } await walk(n); face(ex.p, n); }
        else if (kind === 'leave') await Promise.all(a.map(async id => {
          const n = cast.get(id); if (!n) return; if (n.giveBack) return drop(id);
          const tiles = ground(), side = Math.sign(n.x - spot.x) || 1;
          if (!skipping && tiles.length) { const [x, y] = nearest(tiles, n.x + side * WALK_IN, n.y); n.route = ex.findPath(n.x, n.y, x, y, false) || []; await walk(n); }
          drop(id);
        }));
        else if (kind === 'wake') { const n = add(a[0], false, true); face(ex.p, n); face(n, ex.p); if (!skipping) ex.sparkle(n.x, n.y, '#9fe8ff'); }
        else if (kind === 'fade') { const n = cast.get(a[0]); if (n && !skipping) { ex.sparkle(n.x, n.y, '#9fe8ff'); await jolt('light'); } drop(a[0]); }
        else if (kind === 'say') { face(ex.p, cast.get(a[0]) || add(a[0], false)); await line(people[a[0]][1], a[1]); }
        else if (kind === 'aside') { if (o.with?.(a[0])) await line(people[a[0]][1], a[1]); } // somebody walking with the party: they are there already
        else if (kind === 'note') await line('', a[0]);
        else if (kind === 'jolt') await jolt(a[0]);
        else if (kind === 'clue') await tell();
        else if (kind === 'edge') edge = true;
        else if (kind === 'gift') gifts.push(a);
        else if (kind === 'ask') {
          const [who, text, ...replies] = a; skipping = false; hold(false);
          const then = await new Promise(next => ex.choose(who ? people[who][1] : '', [text], [...deedReply(next, [kind, ...a]), ...replies.map(([label, steps]) => ({ label, next: () => next(steps) }))]));
          hold(true); if (!await run(then)) return false;
        } else if (kind === 'act') { skipping = false; hold(true); const hit = await prompt(a[0]); if (!on() || !await run(hit ? a[1] : a[2])) return false; }
        else if (kind === 'fight') { close(); o.fight(a[0], a[1] || [], edge, told); return false; }
      }
      return on();
    }
    function close() {
      if (over) return; over = true;
      for (const id of [...cast.keys()]) drop(id);
      ex.sceneFocus = null; screen.classList.remove('is-scene', 'is-jolted'); hold(false); ex.updateGoal();
    }

    ex.wildWarningMs = 0; ex.sceneFocus = { px: spot.x, py: spot.y }; screen.classList.add('is-scene'); hold(true);
    for (const id of o.here || []) add(id, false), face(cast.get(id), ex.p);
    (async () => {
      let whole = false;
      try { whole = await run(o.steps || scene.steps); if (whole) await tell(); }
      catch (e) { console.warn('Scene stopped', e); whole = true; } // a broken scene must never block a quest
      if (!o.alive() || !whole) return;
      close(); o.done(gifts);
    })();
  }
  root.AVScenePlayer = { play };
})(window);
