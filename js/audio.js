/* ANIME VS+ Adventure — music and sound effects.
 * Sound effects are synthesized with the Web Audio API. Music plays the audio files listed in
 * AVData.MUSIC (js/data.js) for a slot, or the slot's built-in synth track when it has none.
 *  - Music: a small chiptune sequencer. Each track is generated from a seed (chords, bass, arpeggio,
 *    a 2-bar melody motif carried through the progression, drums) and loops seamlessly.
 *  - SFX: short synth recipes (footsteps per terrain, hits, crits, heals, UI blips, jingles).
 * Browsers only allow audio after a user gesture, so the context is created on the first tap/key.
 */
(function (root) {
  'use strict';
  const PREF_KEY = 'animevs_audio_v1';
  const A = {
    ctx: null, master: null, musicBus: null, sfxBus: null, noise: null, echo: null,
    prefs: { mode: 'all' }, // 'all' | 'sfx' (music off) | 'off'
    want: null, cur: null, timer: null, stepT: 0, step: 0, lastBump: 0, footL: false,
  };
  try { Object.assign(A.prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { /* storage blocked */ }
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(A.prefs)); } catch (e) { /* ignore */ } };

  // ------------------------------------------------------------------ setup
  function unlock() {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    const ctx = A.ctx = new AC();
    A.master = ctx.createGain(); A.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(A.master);
    A.musicBus = ctx.createGain(); A.musicBus.connect(comp);
    A.sfxBus = ctx.createGain(); A.sfxBus.connect(comp);
    // A short echo, used for cave footsteps and the music's lead voice. Music and effects get their own
    // delay so an echo always returns into the bus that fed it — a shared echo wired straight to the
    // compressor would keep ringing out the melody after the music bus was turned down (i.e. while muted).
    const makeEcho = dest => {
      const d = ctx.createDelay(1); d.delayTime.value = 0.18;
      const fb = ctx.createGain(); fb.gain.value = 0.28; d.connect(fb); fb.connect(d);
      const wet = ctx.createGain(); wet.gain.value = 0.35; d.connect(wet); wet.connect(dest);
      return d;
    };
    A.musicEcho = makeEcho(A.musicBus);
    A.sfxEcho = makeEcho(A.sfxBus);
    A.echo = A.sfxEcho;
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.noise = buf;
    applyPrefs();
    if (A.want) startTrack(A.want);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => root.addEventListener(ev, unlock, { capture: true, passive: true }));
  // Safari/iOS only let a media element start inside a completed gesture (touchend/click/keydown), and each
  // element must be unlocked on its own. Music therefore uses ONE persistent element, unlocked on the first such
  // gesture and reused for every song; a song blocked before that resumes on the next gesture.
  // Godot: not needed (no autoplay policy).
  ['touchend', 'click', 'keydown', 'pointerup'].forEach(ev => root.addEventListener(ev, () => primeFile(), { capture: true, passive: true }));

  const musicOn = () => A.prefs.mode === 'all' && !A.videoActive;
  // Preserve the current world/menu slot and any boombox selection during a replay.
  function videoActive(active) { A.videoActive = active; applyPrefs(); }
  function applyPrefs() {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    A.musicBus.gain.setTargetAtTime(musicOn() ? 0.32 : 0, t, 0.08);
    A.sfxBus.gain.setTargetAtTime(A.prefs.mode === 'off' ? 0 : 0.7, t, 0.03);
    // Turning music off stops the sequencer outright instead of only ducking the bus: a scheduled
    // track left running keeps voices (and their echo tails) alive and can creep back in.
    if (!musicOn()) stopTrack(); else if (A.want && !A.cur) startTrack(A.want);
  }
  /** Cycle sound: all → sfx only → off. Returns the new mode. */
  function cycle() {
    A.prefs.mode = { all: 'sfx', sfx: 'off', off: 'all' }[A.prefs.mode] || 'all';
    savePrefs(); unlock(); applyPrefs();
    return A.prefs.mode;
  }
  function setMode(mode) {
    if (!['all', 'sfx', 'off'].includes(mode)) return A.prefs.mode;
    A.prefs.mode = mode; savePrefs(); unlock(); applyPrefs();
    return mode;
  }
  /** One-tap mute: everything off, or back to music + effects. Returns true when muted. */
  function toggleMute() { setMode(A.prefs.mode === 'off' ? 'all' : 'off'); return A.prefs.mode === 'off'; }
  const icon = () => ({ all: '🔊', sfx: '🔉', off: '🔇' })[A.prefs.mode];
  const label = () => ({ all: 'Music & sound on', sfx: 'Sound effects only', off: 'Muted' })[A.prefs.mode];

  // ------------------------------------------------------------------ voices
  /** The echo that belongs to a voice's bus, so muting that bus also silences its tail. */
  function echoFor(bus) { return bus === A.sfxBus ? A.sfxEcho : A.musicEcho; }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  /** One oscillator note with an ADSR-ish envelope. */
  function tone(bus, type, freq, t, dur, vol, o = {}) {
    const ctx = A.ctx;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + (o.slideT || dur));
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = freq * 0.012; l.connect(lg); lg.connect(osc.frequency); l.start(t + 0.08); l.stop(t + dur + 0.1); }
    const atk = o.atk || 0.005, rel = o.rel || 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol, t + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(bus);
    if (o.echo) g.connect(echoFor(bus));
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  /** Filtered noise burst. */
  function noise(bus, t, dur, vol, o = {}) {
    const ctx = A.ctx;
    const src = ctx.createBufferSource(); src.buffer = A.noise;
    src.playbackRate.value = o.rate || 1;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.freq || 2000, t);
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.atk || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    if (o.echo) g.connect(echoFor(bus));
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  // ------------------------------------------------------------------ music
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], HARM = [0, 2, 3, 5, 7, 8, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10];
  const TRACKS = {
    title:  { bpm: 96, root: 62, scale: MAJOR, prog: [0, 5, 3, 4], lead: 'triangle', arp: 'soft', bass: 'half', drums: 'light', seed: 11 },
    town:   { bpm: 100, root: 65, scale: MAJOR, prog: [0, 3, 4, 0, 5, 3, 1, 4], lead: 'square', arp: 'soft', bass: 'walk', drums: 'light', seed: 7 },
    home:   { bpm: 84, root: 60, scale: MAJOR, prog: [0, 3, 0, 4], lead: 'triangle', arp: 'soft', bass: 'half', drums: 'none', seed: 21 },
    field:  { bpm: 126, root: 62, scale: DORIAN, prog: [0, 6, 3, 4, 0, 6, 2, 4], lead: 'square', arp: 'arp', bass: 'eighth', drums: 'march', seed: 3 },
    cave:   { bpm: 80, root: 57, scale: MINOR, prog: [0, 5, 3, 4], lead: 'triangle', arp: 'sparse', bass: 'half', drums: 'drip', seed: 5, echo: true },
    battle: { bpm: 152, root: 57, scale: MINOR, prog: [0, 5, 6, 4, 0, 5, 3, 4], lead: 'square', arp: 'arp', bass: 'drive', drums: 'arena', melody: 'battle', mix: 1.5, seed: 9 },
    boss:   { bpm: 164, root: 52, scale: HARM, prog: [0, 0, 5, 4, 0, 3, 1, 4], lead: 'sawtooth', arp: 'arp', bass: 'drive', drums: 'arena', mix: 1.4, seed: 13 },
    abyss:  { bpm: 140, root: 55, scale: HARM, prog: [0, 5, 3, 4], lead: 'square', arp: 'arp', bass: 'drive', drums: 'arena', mix: 1.4, seed: 17 },
  };
  const DRUMS = {
    none:  { k: '................', s: '................', h: '................' },
    light: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' },
    march: { k: 'x.....x.x.......', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
    rock:  { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    arena: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    drip:  { k: 'x...............', s: '................', h: '......x.......x.' },
  };
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const cache = {};
  /** Build a looping score: [{step, len, midi, v: 'lead'|'bass'|'arp', vol}] plus drum maps. */
  function compose(id) {
    if (cache[id]) return cache[id];
    const T = TRACKS[id], R = rng(T.seed), sc = T.scale;
    const deg = (d, oct = 0) => T.root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
    const notes = [];
    const bars = T.prog.length;
    // A 2-bar melody motif in scale degrees relative to the chord root, then reused over the progression.
    const rhythms = [[4, 2, 2, 4, 4], [2, 2, 2, 2, 4, 4], [6, 2, 4, 4], [3, 3, 2, 4, 4], [4, 4, 2, 2, 4], [2, 2, 4, 2, 2, 4]];
    const motif = [];
    for (let b = 0; b < 2; b++) {
      const rh = rhythms[Math.floor(R() * rhythms.length)];
      let d = [0, 2, 4][Math.floor(R() * 3)], pos = 0;
      for (const len of rh) {
        motif.push({ bar: b, pos, len, d, rest: R() < 0.08 && pos > 0 });
        pos += len;
        const strong = pos % 8 === 0;
        d += strong ? [0, 2, -2, 4][Math.floor(R() * 4)] : [1, -1, 2, -1, 1][Math.floor(R() * 5)];
        d = Math.max(-2, Math.min(9, d));
      }
    }
    for (let bar = 0; bar < bars; bar++) {
      const c = T.prog[bar], base = bar * 16;
      // lead: motif A on even bar pairs, a varied answer on odd pairs; the last bar resolves to the root
      const pair = Math.floor(bar / 2), half = bar % 2;
      const battlePhrase = half === 0
        ? [[0, 2, 0], [2, 2, 2], [4, 4, 4], [8, 2, 5], [10, 2, 4], [12, 4, 2]]
        : [[0, 2, 4], [2, 2, 5], [4, 4, 6], [8, 2, 4], [10, 2, 2], [12, 4, 0]];
      const melody = T.melody === 'battle' ? battlePhrase.map(([pos, len, d]) => ({ pos, len, d })) : motif.filter(x => x.bar === half);
      for (const m of melody) {
        if (m.rest) continue;
        let d = m.d + (pair % 2 ? (m.pos >= 8 ? 1 : 0) : 0);
        if (bar === bars - 1 && m.pos + m.len >= 16) d = 7 - c; // land on the tonic
        notes.push({ step: base + m.pos, len: m.len, midi: deg(c + d, 1), v: 'lead' });
      }
      // bass
      const br = deg(c, -2);
      const bassPat = { half: [[0, 8], [8, 8]], walk: [[0, 4], [4, 4], [8, 4], [12, 4]], eighth: [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 2]), drive: [...Array(16).keys()].map(s => [s, 1]) }[T.bass];
      bassPat.forEach(([s, l], i) => {
        let m = br;
        if (T.bass === 'walk') m = deg(c + [0, 2, 4, 2][i], -2);
        if (T.bass === 'drive' && s % 8 === 6) m = br + 12;
        if (T.bass === 'eighth' && i % 4 === 3) m = deg(c + 4, -2);
        notes.push({ step: base + s, len: l, midi: m, v: 'bass' });
      });
      // arpeggio / pad
      const chord = [deg(c), deg(c + 2), deg(c + 4), deg(c + 7)];
      if (T.arp === 'arp') for (let s = 0; s < 16; s++) notes.push({ step: base + s, len: 1, midi: chord[s % 4], v: 'arp' });
      else if (T.arp === 'soft') for (let s = 0; s < 16; s += 2) notes.push({ step: base + s, len: 2, midi: chord[(s / 2) % 3], v: 'arp' });
      else if (T.arp === 'sparse') for (const s of [0, 6, 10]) notes.push({ step: base + s, len: 6, midi: chord[Math.floor(R() * 3)] + 12, v: 'arp' });
    }
    return (cache[id] = { T, notes, steps: bars * 16, drums: DRUMS[T.drums] });
  }
  function playStep(score, step, t) {
    const T = score.T, dt = 60 / T.bpm / 4;
    for (const n of score.notes) {
      if (n.step !== step) continue;
      const dur = n.len * dt;
      if (n.v === 'lead') tone(A.cur.bus, T.lead, mtof(n.midi), t, dur * 0.92, T.lead === 'sawtooth' ? 0.07 : T.lead === 'square' ? 0.08 : 0.16, { vib: dur > 0.3, rel: 0.06, echo: T.echo || n.len >= 4 });
      else if (n.v === 'bass') tone(A.cur.bus, 'triangle', mtof(n.midi), t, dur * 0.9, 0.3, { rel: 0.03 });
      else tone(A.cur.bus, T.arp === 'arp' ? 'square' : 'triangle', mtof(n.midi), t, dur * 0.8, T.arp === 'arp' ? 0.035 : 0.06, { rel: 0.02, echo: T.echo });
    }
    const s = step % 16, D = score.drums;
    if (D.k[s] === 'x') tone(A.cur.bus, 'sine', 120, t, 0.14, 0.5, { slide: 40, slideT: 0.12 });
    if (D.s[s] === 'x') noise(A.cur.bus, t, 0.12, 0.25, { type: 'bandpass', freq: 1800, q: 0.7 });
    if (D.h[s] === 'x') noise(A.cur.bus, t, 0.03, s % 4 === 2 ? 0.07 : 0.04, { type: 'highpass', freq: 7000 });
  }
  function scheduler() {
    if (!A.cur || !A.ctx) return;
    const score = A.cur.score, dt = 60 / score.T.bpm / 4;
    while (A.stepT < A.ctx.currentTime + 0.12) {
      playStep(score, A.step, A.stepT);
      A.step = (A.step + 1) % score.steps; A.stepT += dt;
    }
  }
  // ---- audio-file music (Godot: AudioStreamPlayer playing the slot's streams in turn)
  // One track is ever audible: a change fades what is playing down to silence first and only then
  // starts the next song, so two songs never overlap. `token` makes the newest request win when
  // screens change faster than a fade.
  const slotOf = id => (root.AVData && root.AVData.MUSIC && root.AVData.MUSIC.slots[id]) || null;
  // iOS ignores element.volume (it always reads 1), so fades are timed and never wait for the volume
  // to reach 0: the song is paused when the fade-out time is up, on every platform.
  const FILE_VOL = 0.55, FADE_STEP_MS = 40, FADE_OUT_MS = 550, FADE_IN_MS = 800;
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  let songEl = null, primed = false;
  const PICK = 'jukebox';
  function fileEl() {
    if (songEl) return songEl;
    songEl = new Audio(); songEl.preload = 'auto';
    songEl.addEventListener('ended', () => { const f = A.file; if (f) { f.i = (f.i + 1) % f.files.length; if (f.id === PICK) A.pick = f.files[f.i]; songEl.src = f.files[f.i]; tryPlay(f); songStarted(f.files[f.i]); } });
    return songEl;
  }
  /** Tell the game a song file started (it collects songs for the boombox). Godot: a `song_started(file)` signal. */
  function songStarted(file) { if (A.onSong) try { A.onSong(file); } catch (e) { /* listener errors never stop the music */ } }
  function tryPlay(f) { f.el.play().then(() => { f.blocked = false; }, () => { if (A.file === f) f.blocked = true; }); }
  /** Runs on every gesture: unlock the element once, and resume a song the browser blocked. */
  function primeFile() {
    const el = fileEl(), f = A.file;
    if (!primed && !f && !A.fading) { primed = true; el.src = SILENT; el.play().then(() => { if (!A.file) el.pause(); }, () => { primed = false; }); }
    if (f && musicOn() && (f.blocked || el.paused)) { primed = true; tryPlay(f); }
  }
  function fadeOut(el, done) {
    const from = el.volume, t0 = performance.now();
    A.fading = true;
    const t = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / FADE_OUT_MS);
      el.volume = from * (1 - k);
      if (k >= 1) { clearInterval(t); el.pause(); A.fading = false; done(); const next = A.afterFade; A.afterFade = null; if (next) next(); }
    }, FADE_STEP_MS);
  }
  /** Fade the synth sequencer out and stop it. */
  function stopSynth() {
    if (A.cur && A.ctx) { const old = A.cur.bus; old.gain.cancelScheduledValues(A.ctx.currentTime); old.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.1); setTimeout(() => old.disconnect(), 900); }
    A.cur = null;
    if (A.timer) { clearInterval(A.timer); A.timer = null; }
  }
  /** Fade whatever is playing (song or synth) down to silence, then call done. */
  function fadeCurrent(done) {
    const f = A.file;
    A.file = null;
    if (A.fadeIn) { clearInterval(A.fadeIn); A.fadeIn = null; }
    const hadSynth = !!A.cur;
    if (hadSynth) stopSynth();
    if (f) fadeOut(f.el, done);
    else if (A.fading) A.afterFade = done;  // the one song element is still fading out: start after it
    else if (hadSynth) setTimeout(done, 320);
    else done();
  }
  function stopFile() { fadeCurrent(() => {}); }
  function startFile(id, files, start) {
    const el = fileEl(), f = A.file = { id, el, files, i: start ?? Math.floor(Math.random() * files.length), blocked: false };
    el.volume = 0; el.src = files[f.i];
    tryPlay(f); songStarted(files[f.i]);
    const t0 = performance.now();
    A.fadeIn = setInterval(() => {
      if (A.file !== f) return clearInterval(A.fadeIn);
      const k = Math.min(1, (performance.now() - t0) / FADE_IN_MS);
      el.volume = FILE_VOL * k;
      if (k >= 1) { clearInterval(A.fadeIn); A.fadeIn = null; }
    }, FADE_STEP_MS);
  }
  function startSynth(id) {
    const ctx = A.ctx; if (!ctx || !TRACKS[id] || !musicOn()) return;
    const bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.setTargetAtTime(TRACKS[id].mix || 1, ctx.currentTime, 0.3); bus.connect(A.musicBus);
    A.cur = { id, bus, score: compose(id) };
    A.step = 0; A.stepT = ctx.currentTime + 0.08;
    if (!A.timer) A.timer = setInterval(scheduler, 25);
  }
  /** Tear down the playing track and stop the scheduler (no track left ticking while muted). */
  function stopTrack() { A.token = (A.token || 0) + 1; fadeCurrent(() => {}); }
  /** Play the slot's song, or its synth track when the slot has no files. Always fades out first. */
  function startTrack(id) {
    if (!musicOn() || A.held) return;  // the boombox's Stop holds the silence until Play
    if (A.pick) return startPick();
    const slot = slotOf(id), files = slot && slot.files && slot.files.length ? slot.files : null;
    const synthId = (slot && slot.synth) || id;
    if (files ? (A.file && A.file.id === id) : (!A.file && A.cur && A.cur.id === synthId)) return;
    const token = A.token = (A.token || 0) + 1;
    fadeCurrent(() => {
      if (A.token !== token || !musicOn()) return;
      if (files) startFile(id, files); else startSynth(synthId);
    });
  }
  // ---- jukebox (the boombox): a song the player picked overrides every slot until they hand control back.
  // It plays the picked song, then carries on through `list` (the boombox passes its two decks, so they
  // alternate; default is the whole catalog in AVData.MUSIC.songs).
  // Godot: one AudioStreamPlayer whose stream the boombox scene sets; slot requests are ignored while it plays.
  const catalog = () => ((root.AVData && root.AVData.MUSIC && root.AVData.MUSIC.songs) || []).map(x => x.file);
  function startPick() {
    const list = A.pickList && A.pickList.length ? A.pickList : catalog().length ? catalog() : [A.pick];
    const at = Math.max(0, list.indexOf(A.pick));
    // already playing this song: keep it going and just swap what comes next
    if (A.file && A.file.id === PICK && A.file.files[A.file.i] === A.pick) { A.file.files = list; A.file.i = at; return; }
    const token = A.token = (A.token || 0) + 1;
    fadeCurrent(() => { if (A.token === token && musicOn() && A.pick) startFile(PICK, list, at); });
  }
  /** Play a song file (then the rest of `list`); null hands music back to the area/screen track. */
  function jukebox(file, list) {
    if (file) A.held = false;
    A.pick = file || null; A.pickList = file && list ? list.slice() : null;
    if (A.pick && !musicOn()) { A.prefs.mode = 'all'; savePrefs(); }
    unlock(); applyPrefs();
    if (A.pick) startPick();
    else if (A.want) startTrack(A.want);
    else stopTrack();
  }
  /** Whatever song file is actually playing (boombox or area music): {file, time, duration, playing}, or null
   *  (synth fallback, silence, mid-fade). The boombox syncs its pre-simulated waveforms to `time`.
   *  Godot: AudioStreamPlayer.stream + get_playback_position(). */
  function nowPlaying() {
    const f = A.file;
    if (!f || !f.el || !musicOn()) return null;
    return { file: f.files[f.i], time: f.el.currentTime || 0, duration: f.el.duration || 0, playing: !f.el.paused && !f.blocked };
  }
  /** The song file the boombox is playing right now, or null when area music is on. */
  function jukeboxSong() { return A.pick ? (A.file && A.file.id === PICK ? A.file.files[A.file.i] : A.pick) : null; }

  /** Request a music track ('town', 'field', 'cave', 'battle', 'boss', …). Plays once audio is unlocked. */
  function music(id) { if (id !== A.want) A.held = false; A.resume = null; A.want = id; if (A.ctx) { unlock(); startTrack(id); } }
  /** Pause-menu music: on switches to the 'pause' slot, off returns to the track that was playing. */
  function menuMusic(on) {
    if (on) { if (A.resume || A.want === 'pause') return; const back = A.want; music('pause'); A.resume = back; }
    else if (A.resume) { const back = A.resume; music(back); }
  }
  function stopMusic() { A.want = null; stopTrack(); }
  /** The boombox's Stop: silence everything (deck or area song) until play() or a deck starts again. */
  function stopAll() { A.held = true; A.pick = null; A.pickList = null; stopTrack(); }
  /** Release a stop: the area/screen track comes back. */
  function play() { A.held = false; if (A.want) startTrack(A.want); }

  // ------------------------------------------------------------------ DJ scratch (boombox discs)
  // rate = how fast the record turns relative to normal (1 = play, 0 = held still, < 0 = backwards).
  // Forward speeds the song up with vinyl pitch (preservesPitch off); backwards seeks the song back as the hand
  // pulls. A noise "swoosh" voice follows the hand speed and direction so it rasps rwvvvw, plus a zip on each
  // direction change. Godot: AudioStreamPlayer.pitch_scale + seek() and a filtered-noise AudioStreamGenerator.
  const S = { on: false, rate: 1, last: 0, dir: 1, voice: null, el: null, wasPaused: false };
  function scratchVoice() {
    const ctx = A.ctx; if (!ctx || A.prefs.mode === 'off') return null;
    const src = ctx.createBufferSource(); src.buffer = A.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    src.connect(f); f.connect(g); g.connect(A.sfxBus); src.start();
    return { src, f, g };
  }
  function scratchBegin() {
    unlock();
    const f = A.file;
    S.on = true; S.rate = 1; S.dir = 1; S.last = performance.now();
    S.el = f && f.el ? f.el : null;
    if (S.el) { S.wasPaused = S.el.paused; try { S.el.preservesPitch = false; S.el.mozPreservesPitch = false; S.el.webkitPreservesPitch = false; } catch (e) { /* older browsers */ } }
    S.voice = scratchVoice();
  }
  function scratchMove(rate) {
    if (!S.on) return;
    const t = performance.now(), dt = Math.min(0.1, (t - S.last) / 1000); S.last = t;
    const el = S.el, ctx = A.ctx;
    rate = Math.max(-6, Math.min(6, rate));
    const dir = rate < -0.05 ? -1 : rate > 0.05 ? 1 : 0;
    if (dir && dir !== S.dir) { if (A.ctx && A.prefs.mode !== 'off') SFX[dir < 0 ? 'scratchBack' : 'scratchFwd'](now() + 0.002); S.dir = dir; }
    if (el) {
      if (dir > 0) { el.playbackRate = Math.max(0.3, Math.min(4, rate)); if (el.paused) el.play().catch(() => {}); }
      else { if (!el.paused) el.pause(); if (dir < 0 && isFinite(el.currentTime)) el.currentTime = Math.max(0, el.currentTime + rate * dt); }
    }
    if (S.voice && ctx) {
      // the swoosh is loudest when the hand moves fast or against the music, and its pitch follows the speed
      const k = Math.min(1, Math.abs(rate - 1) / 3 + (dir < 0 ? 0.35 : 0)), tt = ctx.currentTime;
      S.voice.g.gain.setTargetAtTime(dir ? 0.02 + 0.3 * k : 0.0001, tt, 0.02);
      S.voice.f.frequency.setTargetAtTime(dir < 0 ? 520 + Math.abs(rate) * 700 : 700 + Math.abs(rate) * 1100, tt, 0.03);
    }
    S.rate = rate;
  }
  function scratchEnd() {
    if (!S.on) return;
    S.on = false;
    const el = S.el, v = S.voice, ctx = A.ctx;
    if (v && ctx) { v.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); setTimeout(() => { try { v.src.stop(); v.src.disconnect(); } catch (e) { /* already stopped */ } }, 300); }
    S.voice = null;
    if (el) {
      // the record spins back up to speed instead of snapping
      if (!S.wasPaused && musicOn()) el.play().catch(() => {});
      const from = Math.max(0.3, Math.min(4, S.rate > 0 ? S.rate : 0.4)), t0 = performance.now();
      el.playbackRate = from;
      const tm = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 280); el.playbackRate = from + (1 - from) * k; if (k >= 1) { clearInterval(tm); try { el.preservesPitch = true; } catch (e) { /* ignore */ } } }, 30);
    }
    S.el = null;
  }

  // ------------------------------------------------------------------ sound effects
  const now = () => A.ctx.currentTime;
  const SFX = {
    click: t => tone(A.sfxBus, 'square', 880, t, 0.04, 0.05),
    blip: (t, step) => tone(A.sfxBus, 'square', 1320 * 2 ** (step / 6), t, 0.03, 0.03),
    // Continue, New Game and Enter The World: two rising notes
    start: t => { tone(A.sfxBus, 'square', mtof(79), t, 0.08, 0.06); tone(A.sfxBus, 'square', mtof(86), t + 0.08, 0.14, 0.06); },
    // menu highlight: a softer two-step blip for moving the selection between buttons
    select: t => { tone(A.sfxBus, 'triangle', 740, t, 0.035, 0.05, { rel: 0.02 }); tone(A.sfxBus, 'square', 1180, t + 0.03, 0.04, 0.022, { rel: 0.02 }); },
    talk: t => { tone(A.sfxBus, 'square', 660, t, 0.05, 0.05); tone(A.sfxBus, 'square', 990, t + 0.05, 0.06, 0.05); },
    dialogue: t => tone(A.sfxBus, 'square', 690, t, 0.028, 0.018, { rel: 0.012 }),
    door: t => { noise(A.sfxBus, t, 0.18, 0.25, { freq: 600 }); tone(A.sfxBus, 'triangle', 140, t + 0.02, 0.16, 0.3, { slide: 90 }); },
    bump: t => tone(A.sfxBus, 'triangle', 90, t, 0.07, 0.25, { slide: 60 }),
    item: t => [0, 4, 7, 12].forEach((s, i) => tone(A.sfxBus, 'square', mtof(76 + s), t + i * 0.06, 0.09, 0.06)),
    coin: t => { tone(A.sfxBus, 'square', mtof(83), t, 0.06, 0.06); tone(A.sfxBus, 'square', mtof(88), t + 0.06, 0.18, 0.06); },
    mine: t => { noise(A.sfxBus, t, 0.08, 0.4, { type: 'highpass', freq: 2500 }); tone(A.sfxBus, 'square', 1900, t, 0.05, 0.05, { slide: 1200 }); },
    splash: t => noise(A.sfxBus, t, 0.35, 0.3, { type: 'bandpass', freq: 1200, sweep: 400, q: 0.5 }),
    encounter: t => { noise(A.sfxBus, t, 0.5, 0.25, { type: 'bandpass', freq: 400, sweep: 5000, q: 1 }); for (let i = 0; i < 6; i++) tone(A.sfxBus, 'square', mtof(64 + i * 3), t + i * 0.05, 0.06, 0.05); },
    // battle
    swing: t => noise(A.sfxBus, t, 0.14, 0.18, { type: 'bandpass', freq: 900, sweep: 3500, q: 1.2 }),
    cast: t => tone(A.sfxBus, 'triangle', 400, t, 0.25, 0.12, { slide: 1200 }),
    arrow: t => { tone(A.sfxBus, 'triangle', 620, t, 0.16, 0.12, { slide: 155 }); noise(A.sfxBus, t + 0.025, 0.1, 0.1, { type: 'highpass', freq: 2600 }); },
    gun: t => { noise(A.sfxBus, t, 0.1, 0.48, { type: 'highpass', freq: 1400, sweep: 350 }); tone(A.sfxBus, 'square', 105, t, 0.11, 0.16, { slide: 48 }); },
    hit: t => { noise(A.sfxBus, t, 0.12, 0.45, { freq: 2500, sweep: 300 }); tone(A.sfxBus, 'square', 220, t, 0.1, 0.12, { slide: 70 }); },
    crit: t => { noise(A.sfxBus, t, 0.22, 0.6, { freq: 4000, sweep: 200 }); tone(A.sfxBus, 'sawtooth', 330, t, 0.2, 0.14, { slide: 55 }); tone(A.sfxBus, 'square', 1760, t, 0.12, 0.05); },
    miss: t => noise(A.sfxBus, t, 0.2, 0.15, { type: 'highpass', freq: 3000, sweep: 800 }),
    heal: t => [0, 4, 7, 12].forEach((s, i) => tone(A.sfxBus, 'sine', mtof(72 + s), t + i * 0.05, 0.2, 0.12)),
    block: t => { tone(A.sfxBus, 'square', 620, t, 0.08, 0.08); tone(A.sfxBus, 'square', 930, t, 0.12, 0.05); noise(A.sfxBus, t, 0.08, 0.2, { type: 'highpass', freq: 4000 }); },
    barrier: t => { tone(A.sfxBus, 'sine', 1800, t, 0.25, 0.08, { slide: 2600 }); tone(A.sfxBus, 'sine', 2700, t + 0.03, 0.2, 0.05); },
    focus: t => tone(A.sfxBus, 'triangle', 300, t, 0.45, 0.16, { slide: 900, atk: 0.05 }),
    blitz: t => { noise(A.sfxBus, t, 0.35, 0.35, { type: 'bandpass', freq: 300, sweep: 4000, q: 2 }); tone(A.sfxBus, 'sawtooth', 110, t, 0.3, 0.1, { slide: 440 }); },
    resolve: t => { [0, 7, 12, 16].forEach(s => tone(A.sfxBus, 'sawtooth', mtof(48 + s), t, 0.7, 0.06, { atk: 0.08 })); noise(A.sfxBus, t, 0.6, 0.2, { type: 'bandpass', freq: 600, sweep: 6000 }); },
    enhance: t => { tone(A.sfxBus, 'square', 523, t, 0.07, 0.06); tone(A.sfxBus, 'square', 784, t + 0.07, 0.1, 0.06); },
    debuff: t => { tone(A.sfxBus, 'square', 523, t, 0.07, 0.06); tone(A.sfxBus, 'square', 349, t + 0.07, 0.12, 0.06); },
    summon: t => { for (let i = 0; i < 8; i++) tone(A.sfxBus, 'sine', mtof(79 + (i % 4) * 3), t + i * 0.035, 0.08, 0.06); },
    ko: t => tone(A.sfxBus, 'square', 440, t, 0.5, 0.1, { slide: 55 }),
    // signature attacks (js/attack_styles.js / js/battle3d.js)
    thunder: t => { noise(A.sfxBus, t, 0.08, 0.5, { type: 'highpass', freq: 3000 }); noise(A.sfxBus, t + 0.03, 0.9, 0.5, { type: 'lowpass', freq: 900, sweep: 120 }); tone(A.sfxBus, 'sawtooth', 70, t, 0.6, 0.12, { slide: 40 }); },
    shatter: t => { for (let i = 0; i < 5; i++) tone(A.sfxBus, 'triangle', 2200 + i * 430, t + i * 0.025, 0.12, 0.05, { slide: 1500 + i * 200 }); noise(A.sfxBus, t, 0.25, 0.3, { type: 'highpass', freq: 5000 }); },
    zip: t => { tone(A.sfxBus, 'sine', 300, t, 0.12, 0.1, { slide: 2400 }); noise(A.sfxBus, t, 0.1, 0.12, { type: 'bandpass', freq: 3000, sweep: 8000, q: 3 }); },
    whoosh: t => noise(A.sfxBus, t, 0.32, 0.22, { type: 'bandpass', freq: 400, sweep: 2600, q: 0.9 }),
    roar: t => { tone(A.sfxBus, 'sawtooth', 110, t, 0.7, 0.16, { slide: 70, vib: true }); tone(A.sfxBus, 'square', 82, t, 0.7, 0.1, { slide: 55 }); noise(A.sfxBus, t, 0.7, 0.3, { type: 'lowpass', freq: 700, sweep: 300 }); },
    clang: t => { tone(A.sfxBus, 'square', 1250, t, 0.18, 0.08, { slide: 1180 }); tone(A.sfxBus, 'triangle', 1870, t, 0.25, 0.07); noise(A.sfxBus, t, 0.06, 0.3, { type: 'highpass', freq: 5000 }); },
    thud: t => { tone(A.sfxBus, 'triangle', 160, t, 0.09, 0.22, { slide: 70 }); noise(A.sfxBus, t, 0.05, 0.12, { freq: 800 }); },
    sizzle: t => noise(A.sfxBus, t, 0.8, 0.18, { type: 'highpass', freq: 4500, sweep: 2500 }),
    dissolve: t => { for (let i = 0; i < 4; i++) tone(A.sfxBus, 'sine', 500 - i * 70, t + i * 0.12, 0.1, 0.08, { slide: 260 - i * 30 }); },
    rumble: t => { noise(A.sfxBus, t, 0.7, 0.45, { type: 'lowpass', freq: 220, sweep: 90 }); tone(A.sfxBus, 'sine', 55, t, 0.6, 0.25, { slide: 38 }); },
    // jingles
    victory: t => { const m = [67, 67, 67, 72, 0, 71, 72, 76]; const d = [0.1, 0.1, 0.1, 0.35, 0.1, 0.15, 0.15, 0.6]; let x = t; m.forEach((n, i) => { if (n) { tone(A.sfxBus, 'square', mtof(n), x, d[i] * 0.95, 0.09); tone(A.sfxBus, 'triangle', mtof(n - 12), x, d[i] * 0.95, 0.15); } x += d[i]; }); },
    defeat: t => [64, 63, 62, 61].forEach((n, i) => tone(A.sfxBus, 'triangle', mtof(n - 12), t + i * 0.32, i === 3 ? 0.9 : 0.3, 0.2, { vib: i === 3 })),
    // DJ scratch transients: back = the record dragged against the music (falling rasp), fwd = pushed ahead
    scratchBack: t => { noise(A.sfxBus, t, 0.16, 0.26, { type: 'bandpass', freq: 2600, sweep: 380, q: 2.4 }); tone(A.sfxBus, 'sawtooth', 520, t, 0.14, 0.05, { slide: 140 }); },
    scratchFwd: t => { noise(A.sfxBus, t, 0.14, 0.24, { type: 'bandpass', freq: 420, sweep: 3000, q: 2.4 }); tone(A.sfxBus, 'sawtooth', 160, t, 0.12, 0.05, { slide: 620 }); },
    levelup: t => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(A.sfxBus, 'square', mtof(n), t + i * 0.055, 0.12, 0.06)),
  };
  /** Play a named sound effect, optionally after `delayMs`. `step` raises effects that take one by whole tones. */
  function sfx(name, delayMs = 0, step = 0) {
    if (!A.ctx || A.prefs.mode === 'off' || !SFX[name]) return;
    SFX[name](now() + Math.max(0, delayMs) / 1000 + 0.005, step);
  }

  /** Footstep for the tile walked onto. kind: 'grass' | 'tall' | 'stone' | 'wood' | 'sand' | 'snow' | 'cave' | 'floor' */
  function step(kind) {
    if (!A.ctx || A.prefs.mode === 'off') return;
    const t = now() + 0.005; A.footL = !A.footL;
    const p = A.footL ? 1 : 1.12;
    switch (kind) {
      case 'tall': noise(A.sfxBus, t, 0.12, 0.12, { type: 'bandpass', freq: 2500 * p, q: 0.6 }); break;
      case 'stone': noise(A.sfxBus, t, 0.04, 0.16, { type: 'highpass', freq: 1800 * p }); tone(A.sfxBus, 'triangle', 170 * p, t, 0.04, 0.08); break;
      case 'wood': tone(A.sfxBus, 'triangle', 210 * p, t, 0.06, 0.16, { slide: 150 }); noise(A.sfxBus, t, 0.03, 0.06, { freq: 1500 }); break;
      case 'sand': noise(A.sfxBus, t, 0.09, 0.1, { type: 'bandpass', freq: 1400 * p, q: 0.5 }); break;
      case 'snow': noise(A.sfxBus, t, 0.11, 0.13, { type: 'bandpass', freq: 3200 * p, q: 1.5 }); noise(A.sfxBus, t + 0.03, 0.05, 0.06, { type: 'highpass', freq: 5000 }); break;
      case 'cave': noise(A.sfxBus, t, 0.05, 0.14, { type: 'bandpass', freq: 900 * p, echo: true }); break;
      case 'floor': tone(A.sfxBus, 'triangle', 240 * p, t, 0.04, 0.09); break;
      default: noise(A.sfxBus, t, 0.06, 0.1, { freq: 900 * p });
    }
  }
  function bump() { if (A.ctx && performance.now() - A.lastBump > 320) { A.lastBump = performance.now(); sfx('bump'); } }

  root.AVAudio = { unlock, music, videoActive, jukebox, jukeboxSong, nowPlaying, stopAll, play, scratch: { begin: scratchBegin, move: scratchMove, end: scratchEnd, get active() { return S.on; } }, onSong: fn => { A.onSong = fn; }, menuMusic, stopMusic, sfx, step, bump, cycle, setMode, toggleMute, icon, label, get mode() { return A.prefs.mode; }, get muted() { return A.prefs.mode === 'off'; }, TRACKS: Object.keys(TRACKS) };
})(window);
