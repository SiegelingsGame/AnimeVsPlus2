/* One opening per New Game. Theatre replays never consume the shuffled queue. */
(function (root) {
  'use strict';
  const portrait = { id: 'portrait', title: 'Portrait', time: '0:51' };
  const landscape = [
    { id: 'fighter-vs-strategist', title: 'Fighter vs Strategist', time: '1:00' },
    { id: 'healer-vs-monstrosity', title: 'Healer vs Monstrosity', time: '1:10' },
    { id: 'tank-vs-assassin', title: 'Tank vs Assassin', time: '1:14' },
    { id: 'mage-vs-summoner', title: 'Mage vs Summoner', time: '1:10' },
    { id: 'swordsman-vs-ranger', title: 'Swordsman vs Ranger', time: '1:01' },
    { id: 'boss-fight', title: 'Boss Fight', time: '0:51' },
  ];
  let queue = [], previous, busy = false;

  function nextIntro() {
    if (innerHeight > innerWidth) return portrait;
    if (!queue.length) queue = landscape.slice();
    // Draw without replacement, excluding the last opener at the start of a fresh round.
    const choices = queue.filter(clip => clip !== previous);
    previous = choices[Math.floor(Math.random() * choices.length)];
    queue.splice(queue.indexOf(previous), 1);
    return previous;
  }

  // Godot: a modal VideoStreamPlayer. Load just the selected stream and release it on exit.
  function play(done, replay) {
    if (busy) return;
    busy = true;
    const clip = replay || nextIntro();
    const AU = root.AVAudio;
    if (replay) AU?.videoActive(true);
    else AU?.stopMusic();
    const wrap = document.createElement('dialog');
    wrap.className = 'intro-video';
    wrap.classList.toggle('portrait-clip', clip === portrait);
    wrap.setAttribute('aria-label', clip.title);
    wrap.innerHTML = `<video class="intro-vid" playsinline webkit-playsinline ${replay ? 'controls' : ''}></video>
      ${replay ? '' : '<div class="intro-hint">Double-tap to skip</div>'}
      <button class="intro-skip" type="button">${replay ? 'Close ✕' : 'Skip ▸'}</button>`;
    document.body.appendChild(wrap);
    const vid = wrap.querySelector('video');
    vid.muted = !!AU && AU.mode !== 'all';
    let finished = false, hintTimer;
    const guard = setTimeout(() => finish(true), 8000);
    function finish(failed = false) {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      clearTimeout(hintTimer);
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      wrap.close();
      wrap.remove();
      busy = false;
      if (replay) AU?.videoActive(false);
      done(failed);
    }

    vid.addEventListener('playing', () => clearTimeout(guard));
    vid.addEventListener('ended', () => finish());
    vid.addEventListener('error', () => finish(true));
    wrap.addEventListener('cancel', e => { e.preventDefault(); finish(); });
    wrap.querySelector('.intro-skip').addEventListener('click', () => finish());
    if (!replay) {
      let lastTap = -Infinity;
      vid.addEventListener('pointerup', () => {
        const t = performance.now();
        if (t - lastTap < 450) return finish();
        lastTap = t;
        wrap.classList.add('tapped');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => wrap.classList.remove('tapped'), 700);
      });
    }

    wrap.showModal();
    vid.src = `assets/video/${clip.id}.mp4`;
    vid.play().catch(error => {
      if (finished) return;
      if (error.name !== 'NotAllowedError' || vid.muted) return finish(true);
      vid.muted = true;
      vid.play().catch(() => finish(true));
    });
  }

  root.AVIntro = { play, clips: [...landscape, portrait] };
})(window);
