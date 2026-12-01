/* Opening music video. Plays full-screen after "New Game", skippable with a double-tap. */
(function (root) {
  'use strict';
  const SRC = 'assets/video/intro.mp4';
  let busy = false;

  /** Play the intro, then call done(). Falls through immediately if the video cannot play. */
  function play(done) {
    const finish = once(() => { teardown(); done(); });
    if (busy) return done();
    busy = true;

    const AU = root.AVAudio;
    if (AU && AU.stopMusic) AU.stopMusic();              // the video carries its own audio

    const wrap = document.createElement('div');
    wrap.className = 'intro-video';
    wrap.innerHTML = `<video class="intro-vid" playsinline webkit-playsinline preload="auto" src="${SRC}"></video>
      <div class="intro-hint">Double-tap to skip</div>
      <button class="intro-skip" type="button">Skip ▸</button>`;
    document.body.appendChild(wrap);

    const vid = wrap.querySelector('video');
    vid.muted = !!(AU && AU.muted);
    vid.volume = 1;

    // Portrait phones: turn the 16:9 frame sideways so it fills the screen instead of a thin letterbox.
    const orient = () => wrap.classList.toggle('is-portrait', innerHeight > innerWidth * 1.1);
    orient();
    addEventListener('resize', orient);
    cleanup.push(() => removeEventListener('resize', orient));

    vid.addEventListener('ended', finish);
    vid.addEventListener('error', finish);
    // Never leave the player stuck on a stalled network: bail out if nothing has loaded.
    const guard = setTimeout(() => { if (!vid.currentTime) finish(); }, 8000);
    cleanup.push(() => clearTimeout(guard));
    vid.addEventListener('playing', () => clearTimeout(guard));

    // Skip: double-tap / double-click anywhere, the Skip button, or Esc.
    let lastTap = 0;
    const tap = () => {
      const t = performance.now();
      if (t - lastTap < 450) return finish();
      lastTap = t;
      wrap.classList.add('tapped');
      setTimeout(() => wrap.classList.remove('tapped'), 700);
    };
    wrap.addEventListener('pointerup', e => { if (!e.target.closest('.intro-skip')) tap(); });
    wrap.querySelector('.intro-skip').addEventListener('click', finish);
    const kd = e => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
    addEventListener('keydown', kd);
    cleanup.push(() => removeEventListener('keydown', kd));

    const p = vid.play();
    if (p && p.catch) p.catch(() => { vid.muted = true; vid.play().catch(finish); });

    function teardown() {
      busy = false;
      while (cleanup.length) cleanup.pop()();
      wrap.classList.add('out');
      try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (_) {}
      setTimeout(() => wrap.remove(), 420);
    }
  }

  const cleanup = [];
  function once(fn) { let ran = false; return () => { if (ran) return; ran = true; fn(); }; }

  root.AVIntro = { play, SRC };
})(window);
