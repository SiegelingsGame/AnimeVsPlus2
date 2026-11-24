/* Optional licensed spell and impact sheets. Draws frame-accurate effects in both arenas. */
(function (root) {
  'use strict';
  const spell = { FIRE: 'fire', ICE: 'ice', ELECTRIC: 'volt', LIGHTNING: 'volt', EARTH: 'earth', WIND: 'wind', WATER: 'water', DARK: 'dark', SHADOW: 'dark', LIGHT: 'holy', HOLY: 'holy', ENERGY: 'holy' };
  const sheets = new Map(), textures = new Map();
  const aw = {
    Hit_Spark_Small: [24, 24, 4], Hit_Spark_Medium: [40, 40, 4], Hit_Heavy: [56, 56, 6],
    Hit_Critical: [56, 56, 7], Hit_Block: [40, 40, 4], Fire_Impact: [56, 56, 9],
    Ice_Impact: [56, 56, 7], Fire_MuzzleShockwave: [44, 52, 3],
    Explosion_Small: [36, 36, 22], Explosion_Electric: [64, 64, 18],
    Arcane_Impact: [56, 56, 18], Poison_Splash: [62, 42, 18],
    Heal_Burst: [44, 76, 18], Shield_Hit: [44, 44, 18], Dust_Dash: [52, 20, 18],
  };
  const awImage = name => {
    const key = `aw_${name}`;
    if (!sheets.has(key)) { const im = new Image(); im.src = `assets/battle-vfx/${name}.png`; sheets.set(key, im); }
    return sheets.get(key);
  };
  const shotCanvas = name => {
    const c = document.createElement('canvas'); c.width = 48; c.height = 24;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    if (name === 'arrow') {
      g.fillStyle = '#48351f'; g.fillRect(3, 10, 37, 4);
      g.fillStyle = '#e9c57b'; g.fillRect(7, 11, 31, 2);
      g.fillStyle = '#f3efe2'; g.fillRect(3, 7, 8, 3); g.fillRect(3, 14, 8, 3);
      g.fillStyle = '#a4d6d0'; g.fillRect(38, 8, 5, 8); g.fillRect(43, 10, 4, 4);
    } else {
      g.fillStyle = '#fff3b1'; g.fillRect(4, 10, 30, 4);
      g.fillStyle = '#ff9d42'; g.fillRect(4, 8, 22, 2); g.fillRect(4, 14, 22, 2);
      g.fillStyle = '#fffef1'; g.fillRect(26, 9, 16, 6); g.fillRect(42, 11, 5, 2);
    }
    return c;
  };
  const awName = (key, kind) => {
    if (key === 'muzzle_GUN') return 'Fire_MuzzleShockwave';
    if (kind !== 'burst') return null;
    const e = (key || '').replace(/^fx_/, '').toUpperCase();
    return ({ GUN: 'Hit_Spark_Medium', RANGED: 'Hit_Spark_Small', FIRE: 'Fire_Impact', ICE: 'Ice_Impact',
      ELECTRIC: 'Explosion_Electric', LIGHTNING: 'Explosion_Electric', POISON: 'Poison_Splash',
      ENERGY: 'Arcane_Impact', PSYCHIC: 'Arcane_Impact', PHYSICAL: 'Hit_Heavy', SWORD: 'Hit_Heavy' })[e] || 'Hit_Spark_Medium';
  };
  const get = name => {
    if (!sheets.has(name)) {
      const im = new Image(); im.src = `assets/expansion/${name}.png`; sheets.set(name, im);
    }
    return sheets.get(name);
  };
  const spec = (key, kind) => {
    if (kind === 'proj' && (key === 'fx_RANGED' || key === 'fx_GUN')) return { name: key === 'fx_RANGED' ? 'arrow' : 'bullet', shot: true, size: 48, height: 24, frames: 1, fps: 15, loop: true };
    const a = awName(key, kind);
    if (a) return { name: a, aw: true, size: aw[a][0], height: aw[a][1], frames: aw[a][2], fps: 15, loop: false };
    const element = (key || '').replace(/^fx_/, '').toUpperCase();
    if (kind === 'proj') {
      const name = spell[element]; if (!name) return null;
      return { name: `${name}_proj`, size: 48, frames: ['holy', 'ice', 'volt', 'wind'].includes(name) ? 6 : 8, fps: 12, loop: true };
    }
    if (kind === 'burst') {
      const name = ['DARK', 'SHADOW', 'PSYCHIC', 'ROT'].includes(element) ? 'violet' : ['ICE', 'WATER', 'ELECTRIC', 'LIGHTNING'].includes(element) ? 'blue' : 'yellow';
      return { name: `impact_${name}`, size: name === 'blue' ? 64 : 80, frames: name === 'blue' ? 7 : name === 'violet' ? 6 : 5, fps: 15, loop: false };
    }
    return null;
  };
  const index = (s, elapsed) => s.loop ? Math.floor(elapsed * s.fps / 1000) % s.frames : Math.min(s.frames - 1, Math.floor(elapsed * s.fps / 1000));
  function draw(ctx, key, kind, x, y, size, elapsed, alpha = 1, angle = 0) {
    const s = spec(key, kind); if (!s) return false;
    const im = s.shot ? shotCanvas(s.name) : s.aw ? awImage(s.name) : get(s.name);
    if (!s.shot && (!im.complete || !im.naturalWidth)) return false;
    const a = ctx.globalAlpha; ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = false;
    const height = s.height || s.size, dh = size * height / s.size;
    if (s.shot) { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.drawImage(im, -size / 2, -dh / 2, size, dh); ctx.restore(); }
    else ctx.drawImage(im, index(s, elapsed) * s.size, 0, s.size, height, x - size / 2, y - dh / 2, size, dh);
    ctx.globalAlpha = a; return true;
  }
  function texture(THREE, key, kind, elapsed) {
    const s = spec(key, kind); if (!s) return null;
    const frame = index(s, elapsed), cacheKey = `${s.name}:${frame}`;
    if (!textures.has(cacheKey)) {
      const c = document.createElement('canvas'); c.width = s.size; c.height = s.height || s.size;
      const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      const im = s.shot ? shotCanvas(s.name) : s.aw ? awImage(s.name) : get(s.name);
      const paint = () => { if (!s.shot && !im.naturalWidth) return; c.getContext('2d').drawImage(im, frame * s.size, 0, s.size, c.height, 0, 0, s.size, c.height); tex.needsUpdate = true; };
      if (s.shot || im.complete) paint(); else im.addEventListener('load', paint, { once: true });
      textures.set(cacheKey, tex);
    }
    return textures.get(cacheKey);
  }
  root.AVExpansionFx = { draw, texture, spec };
})(typeof window !== 'undefined' ? window : globalThis);
