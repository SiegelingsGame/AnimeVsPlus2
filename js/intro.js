/* One opening per New Game. Theatre replays never consume the shuffled queues. */
(function (root) {
  'use strict';
  // One row per opening. Every opening has <id>.mp4; `portrait: true` means <id>-portrait.mp4 exists too.
  // Both cuts share one timeline, so playback can move between them at the same second.
  const clips = [
    { id: 'fighter-vs-strategist', title: 'Fighter vs Strategist', time: '1:00', portrait: true },
    { id: 'healer-vs-monstrosity', title: 'Healer vs Monstrosity', time: '1:10', portrait: true },
    { id: 'tank-vs-assassin', title: 'Tank vs Assassin', time: '1:14', portrait: true },
    { id: 'mage-vs-summoner', title: 'Mage vs Summoner', time: '1:10', portrait: true },
    { id: 'swordsman-vs-ranger', title: 'Swordsman vs Ranger', time: '1:01', portrait: false },
    { id: 'boss-fight', title: 'Boss Fight', time: '0:51', portrait: true },
  ];
  const queues = { wide: [], tall: [] };
  let previous, busy = false;

  const upright = () => innerHeight > innerWidth;
  const file = (clip, tall) => clip.id + (tall && clip.portrait ? '-portrait' : '');

  function nextIntro() {
    const key = upright() ? 'tall' : 'wide';
    // Draw without replacement, never repeating the last opener, even across a rotation.
    let choices = queues[key].filter(clip => clip !== previous);
    if (!choices.length) {
      queues[key] = clips.filter(clip => key === 'wide' || clip.portrait);
      choices = queues[key].filter(clip => clip !== previous);
    }
    previous = choices[Math.floor(Math.random() * choices.length)];
    queues[key].splice(queues[key].indexOf(previous), 1);
    return previous;
  }

  // Some iPhone Home Screen launches report a viewport that starts below the status bar.
  // Godot: draw to the full display and only inset the controls. No WebKit bridge needed.
  function fitHomeScreen(wrap, vid, replay, finish) {
    if (root.navigator.standalone !== true) return;
    function resize() {
      const gap = screen.height - innerHeight;
      const fills = wrap.classList.contains('portrait-clip') && innerWidth <= 760 && upright() && screen.width === innerWidth;
      // Ignore split views and keyboards. Anchor the picture at the bottom on rotation.
      if (fills && gap > 0 && gap <= 90) {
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
  // Theatre passes `replay` and the chosen `format` ('wide' or 'tall'), which stays put on rotation.
  // New Game follows the screen: turning the device swaps cuts and carries on from the same second.
  function play(done, replay, format = 'wide') {
    if (busy) return;
    busy = true;
    const clip = replay || nextIntro();
    const AU = root.AVAudio;
    if (replay) AU?.videoActive(true);
    else AU?.stopMusic();
    const wrap = document.createElement('dialog');
    wrap.className = 'intro-video';
    wrap.setAttribute('aria-label', clip.title);
    wrap.innerHTML = `<video class="intro-vid" playsinline webkit-playsinline ${replay ? 'controls' : ''}></video>
      ${replay ? '' : '<div class="intro-hint">Double-tap to skip</div>'}
      <button class="intro-skip" type="button">${replay ? 'Close ✕' : 'Skip ▸'}</button>`;
    document.body.appendChild(wrap);
    const vid = wrap.querySelector('video');
    vid.muted = !!AU && AU.mode !== 'all';
    let finished = false, hintTimer, releaseScreen, guard, source = '', resumeAt = 0;

    function load(tall) {
      const next = file(clip, tall);
      if (next === source) return;
      // Keep the pending position if the device turns again before the new cut has loaded.
      if (source && vid.readyState) resumeAt = vid.currentTime;
      source = next;
      wrap.classList.toggle('portrait-clip', next.endsWith('-portrait'));
      clearTimeout(guard);
      guard = setTimeout(() => finish(true), 8000);
      // Reuse the element: iOS only lets the one the player tapped for keep playing with sound.
      vid.src = `assets/video/${next}.mp4`;
      start(next);
    }
    function start(from) {
      vid.play().catch(error => {
        if (finished || from !== source) return; // A swap interrupts the old cut's play request.
        if (error.name !== 'NotAllowedError' || vid.muted) return finish(true);
        vid.muted = true;
        start(from);
      });
    }
    // Godot: on a viewport resize, load the other stream and restore stream_position.
    function followScreen() {
      if (!vid.webkitDisplayingFullscreen) load(upright());
    }

    function finish(failed = false) {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      clearTimeout(hintTimer);
      root.removeEventListener('resize', followScreen);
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

    vid.addEventListener('loadedmetadata', () => {
      if (resumeAt) vid.currentTime = Math.min(resumeAt, vid.duration - .1);
    });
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
    load(replay ? format === 'tall' : upright());
    // Swap first, so the Home Screen fit below measures the cut now showing.
    if (!replay) root.addEventListener('resize', followScreen);
    if (clip.portrait) releaseScreen = fitHomeScreen(wrap, vid, replay, finish);
  }

  root.AVIntro = { play, clips };
})(window);
