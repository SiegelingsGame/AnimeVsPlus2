#!/usr/bin/env node
/* Every subclass has an animated sprite (5 clips x 4 directions, frames in the atlas) and a signature effect. */
const path = require('path'), fs = require('fs');
const ROOT = path.dirname(__dirname);
for (const f of ['data.js', 'pfx_data.js']) require(path.join(ROOT, 'js', f));
const D = globalThis.AVData, FXD = globalThis.AVFX, meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/sprites.json'), 'utf8'));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
for (const [cls, tree] of Object.entries(D.MOVE_TREES)) for (const [el, [name]] of Object.entries(tree)) {
  const key = D.SUBCLASS_SPRITES[cls]?.[el];
  ok(key && meta.frames[key], `${cls} ${name}: sprite ${key} in atlas`);
  const anim = meta.pokemonAnimations[meta.pokemonAnimationFor[key]];
  ok(anim, `${name}: animation clips`);
  if (anim) for (const st of ['idle', 'walk', 'attack', 'hurt', 'pose']) for (const dir of ['down', 'up', 'left', 'right']) {
    const clip = anim[st] && anim[st][dir];
    ok(clip && clip.frames.length && clip.frames.length === clip.durations.length && clip.frames.every(f => meta.frames[f]), `${name}: ${st}/${dir}`);
  }
  const fx = D.FX.subclasses[name];
  ok(fx && FXD[fx], `${name}: signature effect ${fx}`);
}
console.log(fails ? `${fails} of ${n} checks failed` : `all ${n} subclass sprite checks passed`);
process.exit(fails ? 1 : 0);
