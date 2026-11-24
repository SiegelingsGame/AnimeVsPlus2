/* Shared PMD frame selection for the 2D and 3D renderers. */
(function (root) {
  'use strict';
  const meta = root.AVSprites;
  function frame(key, state = 'idle', time = 0, direction = 'down') {
    const species = meta.pokemonAnimationFor && meta.pokemonAnimationFor[key];
    if (!species) return key;
    const actions = meta.pokemonAnimations[species];
    const dirs = actions[state] || actions.idle;
    // The packed PMD atlas labels its two horizontal rows opposite to their
    // on-screen facing. Swap only animated Pokémon; ordinary sprites still use
    // the renderer's fallback mirroring.
    const facing = direction === 'left' ? 'right' : direction === 'right' ? 'left' : direction;
    const clip = dirs[facing] || dirs.down || Object.values(dirs)[0];
    if (!clip || !clip.frames.length) return key;
    const total = clip.durations.reduce((n, d) => n + d, 0);
    let elapsed = ((time % total) + total) % total;
    for (let i = 0; i < clip.frames.length; i++) {
      elapsed -= clip.durations[i];
      if (elapsed < 0) return clip.frames[i];
    }
    return clip.frames[0];
  }
  root.AVSpriteAnim = { frame };
})(window);
