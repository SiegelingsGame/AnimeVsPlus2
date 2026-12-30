/* ANIME VS+ Adventure — ground art for the open world.
 * One pixel painter for both views: js/explore.js draws its tiles one by one, js/world3d_land.js paints each 16x16 chunk
 * once onto a texture. A tile on a border is not a square with a fringe: `groundAt` says for every pixel which land,
 * path or water it belongs to, so shores, roads and looks meet in curves that cross the grid. The middle of a tile
 * always shows what the tile is, so what you see is what you walk on.
 * Godot: a TileMap for the plain tiles; for border tiles the same rule as a CanvasItem shader over the tile-sort and
 * look maps, or these pictures baked per chunk. */
(function (root) {
  'use strict';
  const GEO = root.AVWorldGeography, W = root.AVWorld;
  if (!GEO || !W) return;
  const K = W.K;

  /** g: main, dark speck, light speck, border. tall: tufts dark, mid, light. rock: top, light, side, dark side. */
  const COLORS = {
    outskirts: { g: ['#6fae4e', '#5f9d43', '#86c05c', '#437a36'], tall: ['#3d7a35', '#55963f', '#8cc75a'], road: ['#cfae78', '#b9955f', '#e2c793'], rock: ['#8d8a72', '#a9a68a', '#7d6c57', '#5f5143'], mark: 'grass' },
    meadow: { g: ['#8fc058', '#7eb04b', '#a6d169', '#5c9140'], tall: ['#5e9a3e', '#76ad48', '#b5d970'], road: ['#d9bb82', '#c4a268', '#ead09c'], rock: ['#98947a', '#b3ae92', '#87745c', '#665747'], mark: 'grass' },
    grove: { g: ['#4b8a54', '#3e7a49', '#5f9d62', '#2c5f3c'], tall: ['#28593a', '#3b7447', '#6cab66'], road: ['#b99f70', '#a38a5d', '#cdb486'], rock: ['#7a816c', '#949b83', '#69604f', '#4f483c'], mark: 'grass' },
    heath: { g: ['#9aa86f', '#87965f', '#aebb82', '#6d7a4d'], tall: ['#6d7848', '#8c8d5a', '#b99bb0'], road: ['#cbb184', '#b4996d', '#dcc59b'], rock: ['#93917f', '#adab98', '#7c7262', '#5d564b'], mark: 'grass' },
    steppe: { g: ['#c6b766', '#b3a357', '#d6c97d', '#92853f'], tall: ['#8f8a3e', '#aaa04a', '#dccb7c'], road: ['#d6b579', '#c09c61', '#e7cb95'], rock: ['#a8946b', '#c0ad82', '#92754f', '#6f583c'], mark: 'grass' },
    moor: { g: ['#747d6a', '#66705e', '#858e79', '#515a4b'], tall: ['#4d5848', '#647058', '#98a17f'], road: ['#b5a184', '#9d8a70', '#c8b698'], rock: ['#77766d', '#8f8e84', '#645d57', '#494440'], mark: 'grass' },
    coast: { g: ['#c2c47c', '#aeb36c', '#d3d592', '#8c9455'], tall: ['#7f9450', '#9bab60', '#d3d98c'], road: ['#dcc290', '#c7ab78', '#ecd6a8'], rock: ['#a69c82', '#bfb59b', '#8d7c65', '#6c5e4d'], mark: 'grass' },
    beach: { g: ['#ecd9a4', '#e0ca92', '#f6e8bd', '#c9ae78'], tall: ['#a8a25c', '#c0b56c', '#e2d795'], road: ['#dcc290', '#c7ab78', '#ecd6a8'], rock: ['#b0a184', '#c9ba9c', '#967f63', '#725f4a'], mark: 'sand' },
    highlands: { g: ['#8f9f7f', '#7e8e71', '#a3b192', '#64745b'], tall: ['#627659', '#7a8c69', '#b4c19c'], road: ['#c0ad8c', '#a99676', '#d2c1a1'], rock: ['#8e928c', '#a9ada6', '#747470', '#565653'], mark: 'grass' },
    marsh: { g: ['#64865e', '#567752', '#779a6d', '#3f5f43'], tall: ['#395f40', '#4f7a4e', '#93b378'], road: ['#ae9a72', '#98845f', '#c2ae86'], rock: ['#77806c', '#8f9983', '#645f50', '#4a473d'], mark: 'grass' },
    ember: { g: ['#e7bf78', '#dcb069', '#f1d092', '#c39551'], tall: ['#a88f45', '#c0a552', '#dfc877'], road: ['#cf9f63', '#bb8a50', '#dfb57c'], rock: ['#c78f5c', '#dda874', '#a9683f', '#7f4b30'], mark: 'sand' },
    volcanic: { g: ['#6d5b54', '#5e4e49', '#7d6a61', '#483b39'], tall: ['#5a4038', '#7d5140', '#a8694a'], road: ['#b08a66', '#997553', '#c29e79'], rock: ['#655752', '#7e6e66', '#4d4140', '#352d2e'], mark: 'ash' },
    frost: { g: ['#eaf3fb', '#dbe8f4', '#fbfeff', '#b3cbe0'], tall: ['#9db9d0', '#bdd3e5', '#ffffff'], road: ['#cbbfae', '#b7aa99', '#ddd3c4'], rock: ['#e8f0f7', '#ffffff', '#8b9db3', '#66788f'], mark: 'snow' },
    storm: { g: ['#646a80', '#585e73', '#72788f', '#454a5e'], tall: ['#486a4c', '#5b8059', '#7ba46e'], road: ['#4a4f66', '#41465b', '#565c74'], rock: ['#5c6178', '#71778f', '#454a5e', '#323648'], mark: 'ash' },
    abyss: { g: ['#554a66', '#4a4059', '#625776', '#383046'], tall: ['#3f3650', '#63506f', '#8a739a'], road: ['#a897a8', '#917f94', '#bcacbb'], rock: ['#574d68', '#6c617f', '#413850', '#2e273a'], mark: 'ash' },
    crypt: { g: ['#666679', '#59596b', '#747488', '#454556'], tall: ['#4c4d5c', '#6a6a77', '#8e8d97'], road: ['#b1a3a4', '#998b8f', '#c5b8b7'], rock: ['#6b6b79', '#83838f', '#54535f', '#3d3c47'], mark: 'ash' },
    rift: { g: ['#5b58a3', '#4e4b94', '#6b68b5', '#3b3876'], tall: ['#4b6fb8', '#679ada', '#9cc8f2'], road: ['#d2c6f2', '#bcaee4', '#e6dffc'], rock: ['#5d5a9c', '#7572b6', '#443f82', '#2f2c61'], mark: 'star' },
    cave: { g: ['#7a7268', '#6d655c', '#898176', '#564f48'], tall: ['#5c5a4a', '#74705c', '#928c72'], road: ['#b8a78c', '#a19176', '#cabaa0'], rock: ['#7d766c', '#969085', '#635b53', '#49433d'], mark: 'ash' },
    ruins: { g: ['#8d8b7a', '#7e7c6d', '#9e9c8a', '#636254'], tall: ['#68704f', '#828a63', '#a8ae82'], road: ['#bfae8d', '#a99878', '#d2c2a2'], rock: ['#8a887a', '#a3a193', '#6f6a5e', '#524e46'], mark: 'ash' },
    // Expansion areas. crown: a second and third colour that grow in patches over the top of the rock (moss, dry grass, salt).
    terrace: { g: ['#86b956', '#76a849', '#9fcb67', '#557f3b'], tall: ['#5a953c', '#74ac47', '#e0d27a'], road: ['#d9bb82', '#c4a268', '#ead09c'], rock: ['#a98a5c', '#c4a674', '#8a6745', '#654a33'], crown: ['#7fae50', '#b7a55c'], mark: 'grass' },
    stair: { g: ['#a3a673', '#919564', '#b9bb88', '#6f7450'], tall: ['#8d7a3e', '#c08a42', '#e6b659'], road: ['#cdb894', '#b7a17e', '#dfcdac'], rock: ['#a08f79', '#bcab92', '#80695a', '#5d4a42'], crown: ['#8b9a5c', '#c08b4c'], mark: 'grass' },
    moth: { g: ['#4f7f7a', '#447069', '#63958b', '#335551'], tall: ['#5a4a86', '#8a6cba', '#d6b3f0'], road: ['#b9a58e', '#a28e79', '#cdbba4'], rock: ['#75628f', '#9179ab', '#59486f', '#3f3353'], crown: ['#3f8f83', '#b06f96'], mark: 'ash' },
    salt: { g: ['#a79dbd', '#978dae', '#c3bad4', '#756b8f'], tall: ['#7d74a0', '#a59cc4', '#e8e0f4'], road: ['#dccfd8', '#c6b8c4', '#efe5ea'], rock: ['#d3c8dc', '#f2ebf4', '#a08fb4', '#74648c'], crown: ['#f0dfe2', '#b7a9d6'], mark: 'snow' },
    // The five worlds (js/five_worlds.js)
    jungle: { g: ['#5fae4c', '#509d42', '#7ac45c', '#35743a'], tall: ['#2f7a3c', '#45994a', '#a4d660'], road: ['#c99a62', '#b48650', '#dcb27a'], rock: ['#7f8a68', '#9aa67e', '#6c5a44', '#4c3f34'], crown: ['#4f9a44', '#86b24e'], mark: 'grass' },
    shade: { g: ['#33695a', '#2b5b4f', '#437c69', '#1f443d'], tall: ['#1f4a44', '#356a58', '#7fb088'], road: ['#8c7a62', '#786850', '#a08d73'], rock: ['#4f6460', '#66807a', '#3c4a48', '#293534'], crown: ['#2f6a55', '#5a7a52'], mark: 'grass' },
    city: { g: ['#5b6482', '#525a76', '#69739a', '#3f4660'], tall: ['#4a5a78', '#5f7396', '#8fa8d0'], road: ['#3a4058', '#33384e', '#454c66'], rock: ['#5c6788', '#7683ab', '#3e4663', '#2a3048'], mark: 'ash' },
    park: { g: ['#4f9a72', '#458a66', '#63b084', '#326a50'], tall: ['#2f7058', '#458f6c', '#86d0a0'], road: ['#8d95b4', '#7d85a4', '#a0a8c6'], rock: ['#6c7898', '#8794b8', '#505a78', '#3a425c'], mark: 'grass' },
    hex: { g: ['#7a62a8', '#6c5598', '#8e76bd', '#523f78'], tall: ['#5a3f8c', '#7d5cb4', '#c49be8'], road: ['#a58fb4', '#937da3', '#b9a4c6'], rock: ['#6b5a8c', '#8674aa', '#4f4070', '#382c54'], crown: ['#8a62b4', '#5f8a9a'], mark: 'star' },
    wild: { g: ['#d08a4a', '#c07c40', '#e2a05e', '#96582e'], tall: ['#a8502c', '#cc6c34', '#f4b04c'], road: ['#e0c08c', '#cda976', '#eed3a4'], rock: ['#a8684a', '#c4835e', '#7e4838', '#5a322a'], crown: ['#c8743a', '#8a5a34'], mark: 'ash' },
    drift: { g: ['#5b58a3', '#4e4b94', '#6b68b5', '#3b3876'], tall: ['#4b6fb8', '#679ada', '#9cc8f2'], road: ['#8f8ab8', '#7f7aa8', '#a19cc8'], rock: ['#5d5a9c', '#7572b6', '#443f82', '#2f2c61'], mark: 'star' },
    cinder: { g: ['#6c4a4c', '#5e4043', '#7e595a', '#472f33'], tall: ['#5a3438', '#7c4848', '#b06a5a'], road: ['#b8988c', '#a28378', '#ccaea2'], rock: ['#6a5054', '#866a6c', '#4c373c', '#34252a'], crown: ['#5a3c40', '#8a4c40'], mark: 'ash' },
    bonefield: { g: ['#cbbfae', '#bdb09e', '#ddd3c4', '#9a8d7c'], tall: ['#a89a84', '#c0b298', '#eee4d0'], road: ['#9c8878', '#887566', '#b09c8a'], rock: ['#d8cebe', '#efe8da', '#a89a8a', '#7a6e64'], crown: ['#b8aa94', '#e6dcca'], mark: 'sand' },
    glass: { g: ['#bcb6bb', '#b2abb1', '#c8c4c6', '#998e9c'], tall: ['#a296a8', '#b0a6b4', '#cccccc'], road: ['#9c9096', '#8c8088', '#aba0a4'], rock: ['#b0a8b3', '#c4c0c6', '#867990', '#635870'], crown: ['#c3bcc3', '#a093ac'], mark: 'sand' },
    glitch: { g: ['#2f8a68', '#28785c', '#3fa47c', '#1a5444'], tall: ['#1f6a5c', '#38b088', '#a4ffc0'], road: ['#8fd8c0', '#78c0a8', '#aeeed6'], rock: ['#3a6a78', '#4f8a98', '#284a5c', '#1a3044'], crown: ['#38c088', '#c05ad0'], mark: 'star' },
    vault: { g: ['#6a5a5c', '#5e4f52', '#7a686a', '#473a40'], tall: ['#5a4a44', '#76624f', '#a68c64'], road: ['#a8927c', '#93806c', '#bca68e'], rock: ['#6e5c5a', '#8a7670', '#50403f', '#382c30'], mark: 'ash' },
  };
  const WATER = [{ c: '#5fb7cf', d: '#54a9c4', l: '#8fd6e0' }, { c: '#3f93bd', d: '#3886b0', l: '#5facd0' }, { c: '#2f7aa9', d: '#2a709d', l: '#4590bc' }];
  const FOAM = '#e4f6f2';

  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const code = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  // ---------------------------------------------------------------- which ground is it, at any point
  const OTHER = 0, WATERY = 1, PATH = 2, LAND = 3;   // the sorts of tile a border can run between
  const REACH = 1.5, KEEP = 1.7, CENTRE = 0.3, CREEP = 0.23, SHALLOW = -3.5, DEEP = -9;
  const depthBand = e => e < DEEP ? 2 : e < SHALLOW ? 1 : 0;
  /** One sort per tile, worked out once. A bridge counts as water, so the shore runs on beneath it. */
  function sorts(m) {
    if (m.groundSort) return m.groundSort;
    const s = new Uint8Array(m.tiles.length);
    for (let i = 0; i < s.length; i++) {
      const t = GEO.surface(m, i, K);
      s[i] = t === K.WATER || t === K.BRIDGE ? WATERY : t === K.ROAD ? PATH : t === K.GROUND || t === K.TALL || t === K.FOREST || t === K.CLIFF ? LAND : OTHER;
    }
    return m.groundSort = s;
  }
  /** How far borders wander, and the grain where two looks meet: 16 entries to a tile, repeating every 16 tiles. */
  const wander = (() => {
    const SIZE = 256, U = new Float32Array(SIZE * SIZE), V = new Float32Array(SIZE * SIZE), grain = new Float32Array(SIZE * SIZE), [a, b, c, d] = [9301, 9302, 9303, 9304].map(seed => GEO.noise(seed, 1));
    /** Noise that meets itself after 16 tiles, evened out so the seam is no flatter than the rest. */
    const loop = (f, x, y, k) => {
      const p = x / 16, q = y / 16, w0 = (1 - p) * (1 - q), w1 = p * (1 - q), w2 = (1 - p) * q, w3 = p * q;
      const sum = (f(x * k, y * k) - 0.5) * w0 + (f((x - 16) * k, y * k) - 0.5) * w1 + (f(x * k, (y - 16) * k) - 0.5) * w2 + (f((x - 16) * k, (y - 16) * k) - 0.5) * w3;
      return sum / Math.sqrt(w0 * w0 + w1 * w1 + w2 * w2 + w3 * w3);
    };
    for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) {
      const u = (x + 0.5) / 16, v = (y + 0.5) / 16;
      U[i] = loop(a, u, v, 2.3) * 0.3 + loop(c, u, v, 0.62) * 0.7; V[i] = loop(b, u, v, 2.3) * 0.3 + loop(d, u, v, 0.62) * 0.7; grain[i] = loop(c, u, v, 9);
    }
    return { U, V, grain };
  })();
  const creep = GEO.noise(9304, 3.4), wobble = [GEO.noise(9301, 1), GEO.noise(9302, 1)], reach = new Float32Array(8);
  const steps = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && m.tiles[y * m.w + x] === K.CLIFF ? m.height[y * m.w + x] || 1 : 0;
  /** How high the rock is at a point in tiles: 0 for open ground, else 1 to 4 shelves. It asks the point, not the tile it lies
   *  in, so rock wanders over tile lines onto the open tiles beside it. The middle of a tile is always the tile. */
  function rockAt(m, u, v) {
    const x = Math.floor(u), y = Math.floor(v), U = u + (wobble[0](u * 2.6, v * 2.6) - 0.5) * 0.5, V = v + (wobble[1](u * 2.6, v * 2.6) - 0.5) * 0.5, cx = Math.floor(U), cy = Math.floor(V); let all = 0, top = 0;
    reach.fill(0);
    const add = (n, k) => { all += k; reach[n] += k; if (n > top) top = n; };
    for (let Y = cy - 1; Y <= cy + 1; Y++) for (let X = cx - 1; X <= cx + 1; X++) { const a = U - X - 0.5, b = V - Y - 0.5, d = 1 - (a * a + b * b) / (REACH * REACH); if (d > 0) add(steps(m, X, Y), d * d); }
    const a = u - x - 0.5, b = v - y - 0.5, near = 1 - 4 * (a * a + b * b); if (near > 0) add(steps(m, x, y), near * 1.2);
    let sum = reach[top]; while (top > 0 && sum <= all / 2) sum += reach[--top];
    return top;
  }
  const inCity = (m, x, y) => m.tileArea?.[y * m.w + x] === W.CITY_AREA;   // the city's blocks keep square walls
  /** Is there rock with a wandering edge on or beside this tile? */
  function besideRock(m, x, y) {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (steps(m, x + a, y + b) && !inCity(m, x + a, y + b)) return true;
    return false;
  }
  /** Is there open ground beside this paving? Rock and water do not count. */
  const soil = (m, x, y) => { const i = y * m.w + x; return x >= 0 && y >= 0 && x < m.w && y < m.h && sorts(m)[i] === LAND && m.tiles[i] !== K.CLIFF; };
  const besideSoil = (m, x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (soil(m, x + a, y + b)) return true; return false; };
  /** Does soil lie over the paving at this point? It creeps over the rim, by the border rule. */
  function soilOver(m, u, v) {
    const n = ((v * 16) & 255) * 256 + ((u * 16) & 255), U = u + wander.U[n], V = v + wander.V[n], x = Math.floor(u), y = Math.floor(v), cx = Math.floor(U), cy = Math.floor(V); let all = 0, open = 0;
    for (let Y = cy - 1; Y <= cy + 1; Y++) for (let X = cx - 1; X <= cx + 1; X++) { const a = U - X - 0.5, b = V - Y - 0.5, d = 1 - (a * a + b * b) / (REACH * REACH); if (d > 0) { all += d * d; if (soil(m, X, Y)) open += d * d; } }
    const a = u - x - 0.5, b = v - y - 0.5, off = a * a + b * b; if (off < 0.25) all += off < CENTRE * CENTRE ? 9 : (1 - 4 * off) ** 2 * KEEP;   // the middle stays paving
    return open > CREEP * (0.55 + creep(u, v) * 0.9) * all;   // slowly more and less, so the rim does not repeat tile by tile
  }
  const growth = [GEO.noise(9305, 2.6), GEO.noise(9306, 1.7)];
  /** What grows on top of rock at a point: 0 or 1, an entry of the look's `crown`, or -1 for bare stone. Both views ask this. */
  const patch = (u, v) => growth[0](u, v) > 0.52 ? 0 : growth[1](u, v) > 0.62 ? 1 : -1;
  const LOOK_COUNT = GEO.LOOKS.length, landShare = new Float32Array(LOOK_COUNT), pathShare = new Float32Array(LOOK_COUNT), present = new Uint8Array(LOOK_COUNT);
  const here = { wet: 0, path: 0, wood: 0, look: 0, band: 0 };
  /** The ground at a point in tiles: shares of water, path (of the dry part) and wood from 0 to 1, the look that wins
   *  and the depth band. The same object is handed out each time. */
  function groundAt(m, u, v) {
    const S = m.groundSort || sorts(m), w = m.w, h = m.h, tx = Math.floor(u), ty = Math.floor(v), du = u - tx - 0.5, dv = v - ty - 0.5, own = du * du + dv * dv;
    const n = ((v * 16) & 255) * 256 + ((u * 16) & 255), U = u + wander.U[n], V = v + wander.V[n], cx = Math.floor(U), cy = Math.floor(V);
    let all = 0, wet = 0, path = 0, wood = 0, shallow = 0, deep = 0, looks = 0;
    const add = (X, Y, k) => {
      if (X < 0 || Y < 0 || X >= w || Y >= h) return;
      const i = Y * w + X, sort = S[i]; if (sort === OTHER) return;
      if (sort === WATERY) { all += k; wet += k; const e = m.elevation[i]; if (e < SHALLOW) { shallow += k; if (e < DEEP) deep += k; } return; }
      const look = m.tileLook[i]; let q = 0; while (q < looks && present[q] !== look) q++;
      if (q === looks) { present[looks++] = look; landShare[look] = pathShare[look] = 0; }
      if (sort === PATH) { const p = m.tileRoad[i] === 1 ? k * 1.35 : k; all += p; path += p; pathShare[look] += k; return; }   // a trail is one tile wide: it needs the help
      all += k; landShare[look] += k; const t = m.tiles[i]; if (t === K.FOREST || t === K.CLIFF) wood += k;
    };
    for (let Y = cy - 1; Y <= cy + 1; Y++) for (let X = cx - 1; X <= cx + 1; X++) { const a = U - X - 0.5, b = V - Y - 0.5, d = 1 - (a * a + b * b) / (REACH * REACH); if (d > 0) add(X, Y, d * d); }
    if (own < 0.25) { const d = 1 - 4 * own; add(tx, ty, own < CENTRE * CENTRE ? 9 : d * d * KEEP); }   // the middle of a tile is always the tile
    const dry = all - wet || 1e-6; here.wet = wet / (all || 1); here.path = path / dry; here.wood = wood / dry; here.band = deep > wet / 2 ? 2 : shallow > wet / 2 ? 1 : 0;
    here.look = present[0];
    if (looks > 1) {
      const share = here.path > 0.5 ? pathShare : landShare, grain = wander.grain[n] * 0.45; let best = -1;
      for (let q = 0; q < looks; q++) { const id = present[q], f = share[id] * (1 + (id % 3 - 1) * grain); if (f > best) { best = f; here.look = id; } }
    }
    return here;
  }
  const ALIKE = 1, MEETS = 2, SHORE = 3;
  /** What lies round a tile: ALIKE, nothing else within two tiles, so a plain picture will do; MEETS, other ground is near;
   *  SHORE, water touches it as well, so its picture moves. Kept per tile. */
  function border(m, x, y) {
    const store = m.groundBorder || (m.groundBorder = new Uint8Array(m.tiles.length)), w = m.w, i = y * w + x; if (store[i]) return store[i];
    const S = sorts(m), sort = S[i], look = m.tileLook[i], band = depthBand(m.elevation[i]), wood = m.tiles[i] === K.FOREST; let hit = false, wet = false;
    for (let Y = Math.max(0, y - 2); Y <= Math.min(m.h - 1, y + 2); Y++) for (let X = Math.max(0, x - 2); X <= Math.min(w - 1, x + 2); X++) {
      const j = Y * w + X, other = S[j]; if (other === OTHER) continue; const close = Math.abs(X - x) < 2 && Math.abs(Y - y) < 2;
      if (other !== sort || (sort === WATERY ? depthBand(m.elevation[j]) !== band : m.tileLook[j] !== look || sort === LAND && close && (m.tiles[j] === K.FOREST) !== wood)) hit = true;
      if (other === WATERY && close) wet = true;
    }
    return store[i] = !hit ? ALIKE : wet ? SHORE : MEETS;
  }

  /** Painter for tiles of w x h pixels. */
  function painter(w, h) {
    const cache = new Map();
    const make = (key, paint) => {
      let c = cache.get(key); if (c) return c;
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const draw = g => paint((color, x, y, a = 1, b = 1) => { g.fillStyle = color; g.fillRect(x, y, a, b); }, rng(code(key)), g);
      draw(c.getContext('2d')); c.repaint = draw; cache.set(key, c); return c;
    };
    const specks = (put, r, P, kind, few = 1) => {
      const spot = () => [Math.floor(r() * (w - 2)), 1 + Math.floor(r() * (h - 3))];
      const n = kind === 'grass' ? 7 : 5;
      for (let i = 0; i < n * few; i++) {
        const [x, y] = spot();
        if (kind === 'grass') { put(P.g[1], x, y, 1, 2); if (i % 2) put(P.g[2], x + 1, y - 1, 1, 2); }
        else if (kind === 'sand') put(i % 2 ? P.g[1] : P.g[2], x, y, 3 + Math.floor(r() * 3), 1);
        else if (kind === 'snow') put(i % 3 ? P.g[1] : P.g[2], x, y, 2 + Math.floor(r() * 3), 1);
        else if (kind === 'star') put(i % 3 ? P.g[1] : '#c9c4ff', x, y, i % 3 ? 2 : 1, 1);
        else { put(P.g[1], x, y, 2, 1); if (i % 2) put(P.g[2], x + 1, y - 1, 1, 1); }
      }
    };
    /** Open ground, tall grass or a woodland floor. */
    const ground = (look, kind, v) => make(`g|${look}|${kind}|${v}`, (put, r) => {
      const P = COLORS[look]; put(P.g[0], 0, 0, w, h);
      if (v || kind !== K.GROUND) specks(put, r, P, P.mark, v === 3 ? 0.4 : 1);
      if (kind === K.TALL) for (let i = 0; i < 5 + (v & 1); i++) { const x = Math.floor(r() * (w - 3)), y = 5 + Math.floor((i + r()) * (h - 6) / 6); put(P.tall[0], x, y - 3, 1, 4); put(P.tall[1], x + 1, y - 5, 1, 6); put(P.tall[2], x + 2, y - 3, 1, 3); put(P.tall[0], x + 3, y - 1, 1, 2); }
      if (kind === K.FOREST) for (let i = 0; i < 9; i++) put(i % 3 ? P.tall[0] : P.g[1], Math.floor(r() * (w - 2)), Math.floor(r() * (h - 1)), 2, 1);
    });
    const road = (look, cls, v) => make(`r|${look}|${cls}|${v}`, (put, r) => {
      const c = COLORS[look].road; put(c[0], 0, 0, w, h);
      for (let i = 0; i < 6; i++) put(i % 3 ? c[1] : c[2], Math.floor(r() * (w - 3)), Math.floor(r() * (h - 1)), 1 + Math.floor(r() * 3), 1);
      if (cls === 3 && v % 2) { const x = 2 + Math.floor(r() * 8), y = 2 + Math.floor(r() * (h - 7)); put(c[1], x, y + 1, 5, 3); put(c[2], x, y, 5, 3); }
    });
    const water = (band, v, frame) => make(`w|${band}|${v}|${frame}`, (put, r) => {
      const c = WATER[band]; put(c.c, 0, 0, w, h);
      for (let i = 0; i < 3; i++) put(c.d, Math.floor(r() * (w - 5)), Math.floor(r() * h), 5, 1);
      if (v < 2) for (let i = 0; i < 2 - v; i++) put(c.l, (Math.floor(r() * (w - 4)) + frame * 2) % (w - 3), 1 + Math.floor(r() * (h - 2)), 3, 1);
    });
    const bridge = (across, v) => make(`b|${across}|${v}`, (put) => {   // boards lie across the way you walk
      put('#a9794c', 0, 0, w, h);
      if (across) { for (let x = 0; x < w; x += 4) { put('#7d5233', x, 0, 1, h); put('#c08f5e', x + 1, 0, 1, h); } put('#5e3d27', 0, 0, w, 1); put('#5e3d27', 0, h - 2, w, 2); put('#d3a572', 0, 1, w, 1); }
      else { for (let y = 0; y < h; y += 4) { put('#7d5233', 0, y, w, 1); put('#c08f5e', 0, y + 1, w, 1); } put('#5e3d27', 0, 0, 2, h); put('#5e3d27', w - 2, 0, 2, h); }
    });
    /** Layered rock face, any height. */
    const face = (look, v, tall) => { const key = `f|${look}|${v}|${tall}`; let c = cache.get(key); if (c) return c; c = document.createElement('canvas'); c.width = w; c.height = tall; const g = c.getContext('2d'), r = rng(code(key)), P = COLORS[look].rock; g.fillStyle = P[2]; g.fillRect(0, 0, w, tall); for (let y = 2; y < tall; y += 4) { g.fillStyle = P[3]; g.fillRect(Math.floor(r() * 5), y + Math.floor(r() * 2), 6 + Math.floor(r() * 8), 1); } g.fillStyle = P[1]; g.fillRect(0, 0, w, 1); cache.set(key, c); return c; };

    const kerb = (mask, v) => make(`k|${mask}|${v}`, (put, r) => {   // edge stones of a high road
      const stone = (x, y) => { put('rgba(50,40,40,.35)', x, y + 1, 3, 2); put('#d9d2c2', x, y, 3, 2); put('#f3eee0', x, y, 2, 1); };
      if (mask & 1) stone(3 + Math.floor(r() * 8), 2); if (mask & 4) stone(3 + Math.floor(r() * 8), h - 5); if (mask & 8) stone(2, 2 + Math.floor(r() * (h - 6))); if (mask & 2) stone(w - 5, 2 + Math.floor(r() * (h - 6)));
    });

    // ---- border tiles: one picture each, kept in a sheet
    // Reading and drawing one canvas in turns copies all of it every time, so `prepare` paints a whole view first.
    const COLS = 64, SHEET_ROWS = 64, sheet = document.createElement('canvas'); sheet.width = COLS * w; sheet.height = SHEET_ROWS * h;
    const sheetG = sheet.getContext('2d', { willReadFrequently: true }), image = sheetG.createImageData(w, h), pixels = new Uint32Array(image.data.buffer), owner = new Array(COLS * SHEET_ROWS), slots = new WeakMap(); let next = 0;
    /** Slot of picture `key` of map m; paint() fills `pixels` when it has to be made. Water has a key per frame. */
    const slotFor = (m, key, paint) => {
      let own = slots.get(m); if (!own) slots.set(m, own = new Map());
      let slot = own.get(key); if (slot !== undefined) return slot;
      if (paint() === false) { own.set(key, -1); return -1; }
      slot = next; next = (next + 1) % owner.length; if (owner[slot]) owner[slot].own.delete(owner[slot].key); owner[slot] = { own, key }; own.set(key, slot);
      sheetG.putImageData(image, slot % COLS * w, Math.floor(slot / COLS) * h); return slot;
    };
    const drawSlot = (g, slot, px, py) => g.drawImage(sheet, slot % COLS * w, Math.floor(slot / COLS) * h, w, h, px, py, w, h);
    // colours as the canvas keeps them: alpha, blue, green, red
    const packed = hex => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
    const mix = (c, d, k) => { const part = at => Math.round((c >> at & 255) * (1 - k) + (d >> at & 255) * k) << at; return (255 << 24 | part(16) | part(8) | part(0)) >>> 0; };
    const BLACK = packed('#000000'), WOOD = packed('#122226'), SURF = packed(FOAM), inks = GEO.LOOKS.map(n => ({ lip: packed(COLORS[n].g[1]), rim: packed(COLORS[n].g[3]) })), ranks = GEO.LOOKS.map(n => GEO.LOOK_RANK[n]);
    // A picture's pixels come from painting it again into a canvas kept in memory. Reading back the canvas that gets
    // drawn makes the browser finish every frame it has queued on the GPU first, and the map stuttered as it scrolled.
    const read = new Map(), pixelsOf = c => {
      let p = read.get(c); if (p) return p;
      let src = c;
      if (c.repaint) { src = document.createElement('canvas'); src.width = w; src.height = h; c.repaint(src.getContext('2d', { willReadFrequently: true })); }
      read.set(c, p = new Uint32Array(src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data.buffer)); return p;
    };
    // what each pixel is, with one pixel to spare on every side: look * 2, + 1 on a path, or WATER_AT + depth band
    const WATER_AT = 200, PW = w + 2, kinds = new Uint8Array(PW * (h + 2)), wets = new Float32Array(PW * (h + 2)), woods = new Uint8Array(PW * (h + 2));
    const rankOf = k => k >= WATER_AT ? -1 : k & 1 ? 0 : ranks[k >> 1];
    function paintBorder(m, x, y, frame) {
      const f = facts(m, y * m.w + x, x, y), kind = f.t === K.TALL || f.t === K.FOREST ? f.t : K.GROUND, cls = f.cls || 1;
      for (let q = 0, n = 0; q < h + 2; q++) for (let p = 0; p < PW; p++, n++) {
        const o = groundAt(m, x + (p - 0.5) / w, y + (q - 0.5) / h);
        wets[n] = o.wet; woods[n] = o.wood > 0.5 ? 1 : 0; kinds[n] = o.wet > 0.5 ? WATER_AT + o.band : o.look * 2 + (o.path > 0.5 ? 1 : 0);
      }
      const skins = new Map(), skin = k => { let c = skins.get(k); if (!c) skins.set(k, c = pixelsOf(k >= WATER_AT ? water(k - WATER_AT, f.v, frame) : k & 1 ? road(GEO.LOOKS[k >> 1], cls, f.v) : ground(GEO.LOOKS[k >> 1], kind, f.v))); return c; };
      for (let q = 1, o = 0; q <= h; q++) for (let p = 1; p <= w; p++, o++) {
        const n = q * PW + p, k = kinds[n], up = kinds[n - PW], down = kinds[n + PW], left = kinds[n - 1], right = kinds[n + 1]; let c = skin(k)[o];
        if (k >= WATER_AT) {   // a dark wet line, pale shallows, then a line of foam that breathes over three frames
          const slope = Math.hypot(wets[n + 1] - wets[n - 1], wets[n + PW] - wets[n - PW]) / 2, off = (wets[n] - 0.5) / Math.max(0.012, slope), out = 3 + frame * 0.7;
          c = off < 1 ? mix(c, BLACK, 0.38) : off < out ? mix(c, SURF, 0.32) : off < out + 1 ? SURF : c;
        } else {
          const r = rankOf(k), ink = inks[k >> 1];
          if (up >= WATER_AT || down >= WATER_AT || left >= WATER_AT || right >= WATER_AT) c = ink.rim;
          else if (!(k & 1) && (rankOf(up) < r || rankOf(down) < r || rankOf(left) < r || rankOf(right) < r)) c = ink.lip;
          else if (rankOf(up) > r) c = mix(c, BLACK, 0.14);
          if (woods[n] && !(k & 1)) c = mix(c, WOOD, 0.26);
        }
        pixels[o] = c;
      }
    }
    // ---- old paving: moss with a ragged edge, long cracks, a few sunk slabs
    const mossy = GEO.noise(9311, 5.5), split = GEO.noise(9312, 4), grit = GEO.noise(9313, 0.5);
    const SLAB_END = 0x8c34121c;
    function paintWear(m, x, y) {
      const name = m.lookAt(x, y), land = COLORS[name];   // moss where grass grows; sand, snow or ash drifts over other paving
      const stone = name === 'storm' ? ['#5b7f63', '#46654f'] : land.mark === 'grass' || land.mark === 'star' ? ['#7d8a5a', '#646f47'] : [land.g[0], land.g[1]], moss = packed(stone[0]), dark = packed(stone[1]);
      const sunk = GEO.speck(x, y, 91) < 0.07 ? 0x29301018 : 0; let any = sunk > 0;
      const drifted = stone[0] === land.g[0], thick = (p, q) => { const X = x + p / w, Y = y + q / h; return mossy(X, Y) + (grit(X, Y) - 0.5) * 0.22; }, buried = (p, q) => thick(p, q) > 0.66;
      const rim = besideSoil(m, x, y), at = (p, q) => soilOver(m, x + (p + 0.5) / w, y + (q + 0.5) / h); pixels.fill(sunk);
      for (let q = 0, o = 0; q < h; q++) for (let p = 0; p < w; p++, o++) {
        if (rim && at(p, q)) {
          const look = groundAt(m, x + (p + 0.5) / w, y + (q + 0.5) / h).look; any = true;
          pixels[o] = (at(p, q + 1) || drifted && buried(p, q + 1)) && (at(p, q - 1) || drifted && buried(p, q - 1)) ? pixelsOf(ground(GEO.LOOKS[look], K.GROUND, m.variant[y * m.w + x] & 3))[o] : inks[look].rim; continue;
        }
        if (rim && !buried(p, q) && (at(p, q + 1) || at(p + 1, q))) { pixels[o] = SLAB_END; any = true; continue; }   // the last slab ends in a line, unless it lies under drift or moss
        const X = x + p / w, Y = y + q / h, r = grit(X, Y) - 0.5, a = thick(p, q);
        if (a > 0.66) { pixels[o] = a < 0.69 || grit(X + 40, Y) > 0.72 ? dark : moss; any = true; }
        else if (Math.abs(split(X, Y) + r * 0.05 - 0.5) < 0.011) { pixels[o] = SLAB_END; any = true; }
      }
      return any;
    }
    const KEYS = 5, STILL = 3, WORN = 4;   // picture keys of a tile: one per water frame, one for dry ground, one for wear
    /** Which border picture this tile needs now: a water frame, STILL, or -1 for none. */
    const pose = (m, x, y, frame) => { const i = y * m.w + x; if (sorts(m)[i] === OTHER || m.tiles[i] === K.BRIDGE) return -1; const b = border(m, x, y); return b === ALIKE ? -1 : b === SHORE ? frame % 3 : STILL; };
    const borderSlot = (m, x, y, now) => slotFor(m, (y * m.w + x) * KEYS + now, () => paintBorder(m, x, y, now === STILL ? 0 : now));
    const wearSlot = (m, x, y) => slotFor(m, (y * m.w + x) * KEYS + WORN, () => paintWear(m, x, y));
    /** Make every picture a window of tiles needs, before any of it is drawn. */
    function prepare(m, x0, y0, x1, y1, frame = 0) {
      for (let y = Math.max(0, y0); y <= Math.min(m.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++) {
        if (m.tiles[y * m.w + x] === K.PLAZA) { wearSlot(m, x, y); continue; }
        const now = pose(m, x, y, frame); if (now >= 0) borderSlot(m, x, y, now);
      }
    }
    /** Wear over the paving a caller has just drawn. */
    function wear(g, m, x, y, px, py) { if (m.tiles[y * m.w + x] !== K.PLAZA) return; const slot = wearSlot(m, x, y); if (slot >= 0) drawSlot(g, slot, px, py); }

    /** Everything on the ground at tile (x, y), drawn at (px, py). frame animates water. Rock gets the ground it stands on. */
    function tile(g, m, x, y, px, py, frame = 0) {
      const f = facts(m, y * m.w + x, x, y), look = f.look, v = f.v, now = pose(m, x, y, frame);
      if (now >= 0) drawSlot(g, borderSlot(m, x, y, now), px, py);
      else if (f.t === K.WATER) g.drawImage(water(f.band, v, frame % 3), px, py);
      else if (f.t === K.ROAD || f.t === K.GATE) g.drawImage(road(look, f.cls, v), px, py);
      else if (f.t === K.BRIDGE) g.drawImage(bridge(f.across, 0), px, py);
      else { g.drawImage(ground(look, f.t === K.CLIFF ? K.GROUND : f.t, v), px, py); if (f.t === K.FOREST) { g.fillStyle = 'rgba(18,34,38,.26)'; g.fillRect(px, py, w, h); } }
      if (f.kerb) g.drawImage(kerb(f.kerb, v), px, py);
    }

    // ---- 2D rock: one shelf for every step of height. A shelf's rim follows the border rule, so it runs on across tiles,
    // and its face hangs from the rim down to the shelf below
    const SNOW_ROCK = { top: '#cbd8e5', lit: '#ffffff', edge: '#a9bacd', side: '#7f91a8', dark: '#56677f', line: '#3f4d66' }, slant = GEO.noise(9303, 1), crags = new Map(), bare = new WeakMap(); let cragsOf = null;
    const rockInk = GEO.LOOKS.map(look => { const [top, lit, side, dark] = COLORS[look].rock; return look === 'frost' ? SNOW_ROCK : { top, lit, edge: side, side, dark, line: dark, crown: COLORS[look].crown }; });
    const crownAt = (C, u, v, r) => { const k = patch(u, v); return k < 0 ? C.top : r > 0.86 ? C.top : C.crown[k]; };
    /** The rock on one tile, or the bit of rock that hangs over an open one. Null if none of it does.
     *  front: only the part that reaches up from the tile below, which stands before anyone on this tile. */
    function paintCrag(m, x, y, lift, front) {
      // which shelf each pixel is on; one pixel to spare on every side
      const PW = w + 2, shelf = new Uint8Array(PW * (h + 2)), level = (px, py) => shelf[(py + 1) * PW + px + 1]; let high = 0;
      for (let py = -1; py <= h; py++) for (let px = -1; px <= w; px++) { const n = shelf[(py + 1) * PW + px + 1] = rockAt(m, x + (px + 0.5) / w, y + (py + 0.5) / h); if (n > high && px >= 0 && py >= 0 && px < w && py < h) high = n; }
      if (!high) return null;
      const c = document.createElement('canvas'); c.width = w; c.height = high * lift + h + 1; c.high = high;
      const g = c.getContext('2d'), whole = rockInk[m.tileLook[y * m.w + x]], inks = border(m, x, y) === ALIKE && sorts(m)[y * m.w + x] === LAND ? null : (px, py) => rockInk[groundAt(m, x + (px + 0.5) / w, y + (py + 0.5) / h).look];   // where looks meet, the rock changes with the ground
      const put = (color, a, b) => { g.fillStyle = color; g.fillRect(a, b, 1, 1); };
      for (let n = 1; n <= high; n++) for (let px = 0; px < w; px++) {
        const base = (high - n) * lift, on = (a, b) => level(a, b) >= n, tilt = slant((x * w + px) / 5, y * 0.7), crack = GEO.speck((x * w + px) >> 2, y, 11) > 0.8 && tilt <= 0.56;
        for (let py = 0; py < h; py++) {
          if (!on(px, py) || front && (py < h / 2 || !level(px, h - 1))) continue; const C = inks ? inks(px, py) : whole, r = GEO.speck(x * w + px, y * h + py, 3);
          put(!on(px, py + 1) ? C.lit : !on(px, py - 1) || !on(px - 1, py) || !on(px + 1, py) ? C.edge : r < 0.03 ? C.lit : r > 0.985 ? C.edge : C.crown ? crownAt(C, x + (px + 0.5) / w, y + (py + 0.5) / h, r) : C.top, px, base + py);
          if (on(px, py + 1)) continue;
          const end = !on(px - 1, py) || !on(px + 1, py), foot = n === 1 ? lift + 1 : lift;   // only the lowest shelf ends in a line
          for (let k = 0; k < foot; k++) { const deep = k + (high - n) * lift; put(end || n === 1 && k === foot - 1 ? C.line : (deep + Math.round(tilt * 4)) % 5 === 0 || tilt < 0.36 || crack ? C.dark : C.side, px, base + py + 1 + k); }
        }
      }
      return c;
    }
    /** Rock on tile (x, y) of the open world, or reaching over it from beside. lift: pixels a step. sx, sy: where the tile's
     *  ground is drawn. Call it for every tile, straight after its ground. */
    function crag(g, m, x, y, sx, sy, lift, front = false) {
      if (front && (steps(m, x, y) || !steps(m, x, y + 1))) return;
      const key = y * m.w + x + (front ? m.tiles.length : 0); let none = bare.get(m); if (!none) bare.set(m, none = new Uint8Array(m.tiles.length * 2)); if (none[key]) return;
      if (cragsOf !== m) { crags.clear(); cragsOf = m; } // the pictures are kept by tile, so they belong to one map at a time
      let c = crags.get(key);
      if (!c) {
        if (!besideRock(m, x, y) || !(c = paintCrag(m, x, y, lift, front))) { none[key] = 1; return; }
        crags.set(key, c); if (crags.size > 2500) crags.delete(crags.keys().next().value);
      }
      g.drawImage(c, sx, sy - c.high * lift);
    }
    /** Loose blades that cover the feet of someone standing in tall grass. */
    const tuft = look => make(`u|${look}`, (put, r) => { const P = COLORS[look].tall; for (let i = 0; i < 5; i++) { const x = 2 + i * 3, y = 6 + Math.floor(r() * 3); put(P[0], x, y, 1, h - y); put(P[i % 2 + 1], x + 1, y + 1, 1, h - y - 1); } });
    return { tile, prepare, wear, crag, face, tuft };
  }

  /** What a tile needs for drawing, worked out once per tile. kerb: sides (1 up, 2 right, 4 down, 8 left) where a high road gets edge stones. */
  function facts(m, i, x, y) {
    const store = m.groundFacts || (m.groundFacts = new Array(m.tiles.length)); if (store[i]) return store[i];
    const t = GEO.surface(m, i, K), kind = (a, b) => a < 0 || b < 0 || a >= m.w || b >= m.h ? K.WATER : GEO.surface(m, b * m.w + a, K);
    const f = { t, look: GEO.LOOKS[m.tileLook[i]], v: m.variant[i] & 3, cls: m.tileRoad[i], band: depthBand(m.elevation[i]), kerb: 0, across: false };
    if (t === K.BRIDGE) { const way = (a, b) => { const k = kind(a, b); return k === K.ROAD || k === K.BRIDGE || k === K.PLAZA; }; f.across = way(x - 1, y) || way(x + 1, y); }
    else if (t === K.ROAD && f.cls === 3 && (x * 7 + y * 3) % 2 === 0) [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b], n) => { const k = kind(x + a, y + b); if (k === K.GROUND || k === K.TALL || k === K.FOREST) f.kerb |= 1 << n; });
    return store[i] = f;
  }

  root.AVWorldGround = { COLORS, WATER, FOAM, painter, groundAt, rockAt, besideRock, soilOver, patch };
})(typeof window !== 'undefined' ? window : globalThis);
