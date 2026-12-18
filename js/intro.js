/* One opening per New Game. Theatre replays never consume the shuffled queues. */
(function (root) {
  'use strict';
  const landscape = [
    { id: 'fighter-vs-strategist', title: 'Fighter vs Strategist', time: '1:00' },
    { id: 'healer-vs-monstrosity', title: 'Healer vs Monstrosity', time: '1:10' },
    { id: 'tank-vs-assassin', title: 'Tank vs Assassin', time: '1:14' },
    { id: 'mage-vs-summoner', title: 'Mage vs Summoner', time: '1:10' },
    { id: 'swordsman-vs-ranger', title: 'Swordsman vs Ranger', time: '1:01' },
    { id: 'boss-fight', title: 'Boss Fight', time: '0:51' },
  ];
  // Vertical cuts of five of the openings. Upright screens shuffle these instead.
  const portrait = [
    { id: 'fighter-vs-strategist-portrait', title: 'Fighter vs Strategist', time: '1:00', portrait: true },
    { id: 'healer-vs-monstrosity-portrait', title: 'Healer vs Monstrosity', time: '1:10', portrait: true },
    { id: 'tank-vs-assassin-portrait', title: 'Tank vs Assassin', time: '1:14', portrait: true },
    { id: 'mage-vs-summoner-portrait', title: 'Mage vs Summoner', time: '1:10', portrait: true },
    { id: 'boss-fight-portrait', title: 'Boss Fight', time: '0:51', portrait: true },
  ];
  const queues = { wide: [], tall: [] };
  let previous, busy = false;

  function nextIntro() {
    const tall = innerHeight > innerWidth;
    const queue = queues[tall ? 'tall' : 'wide'];
    if (!queue.length) queue.push(...(tall ? portrait : landscape));
    // Draw without replacement, excluding the last opener at the start of a fresh round.
    const choices = queue.filter(clip => clip !== previous);
    previous = choices[Math.floor(Math.random() * choices.length)];
    queue.splice(queue.indexOf(previous), 1);
    return previous;
  }

  // Some iPhone Home Screen launches report a viewport that starts below the status bar.
  // Godot: draw to the full display and only inset the controls. No WebKit bridge needed.
  function fitHomeScreen(wrap, vid, replay, finish) {
    if (root.navigator.standalone !== true) return;
    function resize() {
      const gap = screen.height - innerHeight;
      const upright = innerWidth <= 760 && innerHeight > innerWidth && screen.width === innerWidth;
      // Ignore split views and keyboards. Anchor the picture at the bottom on rotation.
      if (upright && gap > 0 && gap <= 90) {
        wrap.style.setProperty('--intro-gap', gap + 'px');
        wrap.style.height = screen.height + 'px';
      } else {
        wrap.style.removeProperty('--intro-gap');
        wrap.style.removeProperty('height');
      }
    }
    resize();
    root.addEventListener('resize', resize);

    // Only the system player can cover a status bar reserved outside the web view.
    // Theatre already exposes this action through its native video controls.
    if (!replay && typeof vid.webkitEnterFullscreen === 'function') {
      const expand = document.createElement('button');
      expand.type = 'button';
      expand.className = 'intro-expand';
      expand.textContent = 'Full screen';
      expand.hidden = true;
      wrap.appendChild(expand);
      vid.addEventListener('loadedmetadata', () => {
        expand.hidden = vid.webkitSupportsFullscreen === false;
      }, { once: true });
      expand.addEventListener('click', () => {
        try { vid.webkitEnterFullscreen(); }
        catch { expand.hidden = true; } // Inline playback and Skip remain available.
      });
      vid.addEventListener('webkitendfullscreen', () => finish());
    }
    return () => root.removeEventListener('resize', resize);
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
    wrap.classList.toggle('portrait-clip', !!clip.portrait);
    wrap.setAttribute('aria-label', clip.title);
    wrap.innerHTML = `<video class="intro-vid" playsinline webkit-playsinline ${replay ? 'controls' : ''}></video>
      ${replay ? '' : '<div class="intro-hint">Double-tap to skip</div>'}
      <button class="intro-skip" type="button">${replay ? 'Close ✕' : 'Skip ▸'}</button>`;
    document.body.appendChild(wrap);
    const vid = wrap.querySelector('video');
    vid.muted = !!AU && AU.mode !== 'all';
    let finished = false, hintTimer, releaseScreen;
    const guard = setTimeout(() => finish(true), 8000);
    function finish(failed = false) {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      clearTimeout(hintTimer);
      releaseScreen?.();
      if (vid.webkitDisplayingFullscreen) {
        try { vid.webkitExitFullscreen(); } catch { /* iOS may already be dismissing it. */ }
      }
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
    if (clip.portrait) releaseScreen = fitHomeScreen(wrap, vid, replay, finish);
    vid.src = `assets/video/${clip.id}.mp4`;
    vid.play().catch(error => {
      if (finished) return;
      if (error.name !== 'NotAllowedError' || vid.muted) return finish(true);
      vid.muted = true;
      vid.play().catch(() => finish(true));
    });
  }

  root.AVIntro = { play, clips: [...landscape, ...portrait] };
})(window);
