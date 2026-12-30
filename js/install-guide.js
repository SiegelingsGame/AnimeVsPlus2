/*
 * "Best as a web app" onboarding, ported from Siegelings TCG (js/install-guide.js there).
 * Shown once, on a phone browser tab that is not already running from the Home Screen:
 * in a tab the address bar and toolbar eat the bottom of the battle HUD and the world
 * controls, and the bars collapsing / expanding fights the full-screen layout.
 *
 * Presentation only (DOM + localStorage), loaded before the game so it never depends on it.
 * Settings › "Play as an app" reopens it through window.AVInstallGuide.open().
 * Godot: not needed in native builds; a Godot web export can keep this script in its HTML shell.
 */
(function () {
  'use strict';

  var DISMISS_KEY = 'animevsInstallGuideDismissed.v1';
  var SHOW_DELAY_MS = 1200;
  var APP_NAME = 'AnimeVs Adventure';

  function store(op, value) {
    // Private-mode Safari throws on localStorage; never let that break the page.
    try {
      if (op === 'get') return window.localStorage.getItem(DISMISS_KEY);
      if (op === 'set') window.localStorage.setItem(DISMISS_KEY, value);
      if (op === 'del') window.localStorage.removeItem(DISMISS_KEY);
    } catch (err) { /* no persistence available */ }
    return null;
  }

  function isStandalone() {
    if (window.navigator.standalone === true) return true; // iOS Home Screen app
    if (!window.matchMedia) return false;
    return ['standalone', 'fullscreen', 'minimal-ui'].some(function (mode) {
      return window.matchMedia('(display-mode: ' + mode + ')').matches;
    });
  }

  function platform() {
    var ua = window.navigator.userAgent || '';
    // iPadOS reports a desktop (Macintosh) user agent, so touch points are the tell.
    var iPadOS = /Macintosh/.test(ua) && (window.navigator.maxTouchPoints || 0) > 1;
    if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return 'ios';
    if (/Android/.test(ua)) return 'android';
    return 'other';
  }

  // On iOS only Safari could add to the Home Screen before iOS 16.4; other browsers
  // (CriOS, FxiOS, EdgiOS) put "Add to Home Screen" under their own share button.
  function iosBrowser() {
    var ua = window.navigator.userAgent || '';
    if (/CriOS/.test(ua)) return 'Chrome';
    if (/FxiOS/.test(ua)) return 'Firefox';
    if (/EdgiOS/.test(ua)) return 'Edge';
    return 'Safari';
  }

  // A phone or tablet: iOS / Android, or any touch-first screen of phone size. (Siegelings
  // also counted any window with a short side <= 820 px, which caught 1280x800 laptops.)
  function isMobile() {
    if (platform() !== 'other') return true;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    return !!coarse && Math.min(window.innerWidth, window.innerHeight) <= 820;
  }

  var SHARE_GLYPH = '<span class="ig-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></span>';
  var MENU_GLYPH = '<span class="ig-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg></span>';

  // Hand-drawn mockups rather than screenshots: the real sheets are restyled every OS
  // release, and a stale screenshot is worse than a diagram. Paper-arcade colours.
  var MOCK_STYLE = '<defs><style>' +
    '.igp{fill:#fff;stroke:#2a0f4a;stroke-width:2.2}' +
    '.igr{fill:#efe6fb}.igt{fill:#6d5a8c;font:600 8px Inter,system-ui,sans-serif}' +
    '.igw{fill:#2a1840;font:800 8.5px Inter,system-ui,sans-serif}' +
    '.ighl{fill:none;stroke:#ff4fa7;stroke-width:2.4}' +
    '</style></defs>';

  function iosMock() {
    return '<svg viewBox="0 0 396 150" role="img" aria-label="Three iPhone panels: tap Share in the toolbar, choose Add to Home Screen, then tap Add.">' + MOCK_STYLE +
      // panel 1 - browser toolbar
      '<rect class="igp" x="2" y="6" width="124" height="138" rx="10"/>' +
      '<rect class="igr" x="12" y="16" width="104" height="86" rx="6"/>' +
      '<text class="igt" x="22" y="44">AnimeVs Adventure</text>' +
      '<text class="igt" x="22" y="58">in a browser tab</text>' +
      '<rect class="igr" x="12" y="110" width="104" height="22" rx="7"/>' +
      '<text class="igt" x="20" y="124">AA</text>' +
      '<text class="igt" x="36" y="124">siegelings…</text>' +
      '<path d="M96 126V116m-4 4 4-4 4 4m-7 6v4h6v-4" fill="none" stroke="#2a1840" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect class="ighl" x="86" y="110" width="22" height="22" rx="7"/>' +
      '<text class="igw" x="38" y="141">1 · Share</text>' +
      // panel 2 - share sheet
      '<rect class="igp" x="136" y="6" width="124" height="138" rx="10"/>' +
      '<rect class="igr" x="146" y="16" width="104" height="30" rx="6"/>' +
      '<text class="igw" x="154" y="30">AnimeVs Adventure</text>' +
      '<text class="igt" x="154" y="41">siegelingsgame.github.io</text>' +
      '<rect class="igr" x="146" y="54" width="104" height="16" rx="5"/>' +
      '<text class="igt" x="154" y="65">Add to Favorites</text>' +
      '<rect class="igr" x="146" y="74" width="104" height="16" rx="5"/>' +
      '<text class="igt" x="154" y="85">Find on Page</text>' +
      '<rect class="igr" x="146" y="94" width="104" height="18" rx="5"/>' +
      '<text class="igw" x="154" y="106">Add to Home Screen</text>' +
      '<rect class="ighl" x="144" y="92" width="108" height="22" rx="7"/>' +
      '<text class="igw" x="148" y="136">2 · Add to Home Screen</text>' +
      // panel 3 - confirm
      '<rect class="igp" x="270" y="6" width="124" height="138" rx="10"/>' +
      '<text class="igt" x="280" y="28">Add to Home</text>' +
      '<rect fill="#ffe066" stroke="#2a0f4a" stroke-width="1.6" x="350" y="16" width="34" height="18" rx="9"/>' +
      '<text class="igw" x="358" y="28">Add</text>' +
      '<rect class="ighl" x="347" y="13" width="40" height="24" rx="11"/>' +
      '<rect class="igr" x="280" y="46" width="26" height="26" rx="6"/>' +
      '<text class="igw" x="314" y="62">AnimeVs…</text>' +
      '<text class="igt" x="280" y="92">Name and icon are</text>' +
      '<text class="igt" x="280" y="104">filled in: just confirm.</text>' +
      '<text class="igw" x="308" y="136">3 · Add</text>' +
      '</svg>';
  }

  function androidMock() {
    return '<svg viewBox="0 0 396 150" role="img" aria-label="Two Android panels: open the browser menu, then choose Install app or Add to Home screen.">' + MOCK_STYLE +
      '<rect class="igp" x="24" y="6" width="164" height="138" rx="10"/>' +
      '<rect class="igr" x="34" y="16" width="144" height="20" rx="6"/>' +
      '<text class="igt" x="42" y="30">siegelingsgame.github.io</text>' +
      '<circle cx="168" cy="21" r="1.7" fill="#2a1840"/><circle cx="168" cy="26" r="1.7" fill="#2a1840"/><circle cx="168" cy="31" r="1.7" fill="#2a1840"/>' +
      '<rect class="ighl" x="160" y="16" width="18" height="20" rx="6"/>' +
      '<rect class="igr" x="34" y="46" width="144" height="80" rx="6"/>' +
      '<text class="igt" x="42" y="70">AnimeVs Adventure</text>' +
      '<text class="igt" x="42" y="84">in a browser tab</text>' +
      '<text class="igw" x="80" y="140">1 · Menu</text>' +
      '<rect class="igp" x="208" y="6" width="164" height="138" rx="10"/>' +
      '<rect class="igr" x="218" y="16" width="144" height="16" rx="5"/>' +
      '<text class="igt" x="226" y="27">New tab</text>' +
      '<rect class="igr" x="218" y="36" width="144" height="16" rx="5"/>' +
      '<text class="igt" x="226" y="47">Bookmarks</text>' +
      '<rect class="igr" x="218" y="56" width="144" height="18" rx="5"/>' +
      '<text class="igw" x="226" y="68">Install app</text>' +
      '<rect class="ighl" x="216" y="54" width="148" height="22" rx="7"/>' +
      '<text class="igt" x="218" y="94">…or “Add to Home screen”,</text>' +
      '<text class="igt" x="218" y="106">depending on your browser.</text>' +
      '<text class="igw" x="250" y="140">2 · Install app</text>' +
      '</svg>';
  }

  function stepsFor(kind, canPrompt) {
    if (kind === 'ios') {
      var b = iosBrowser();
      return [
        'Tap the <strong>Share</strong> button ' + SHARE_GLYPH + (b === 'Safari'
          ? ' in the Safari toolbar (bottom of the screen, or top-right on iPad).'
          : ' in ' + b + ' (next to the address bar). If it has no Add to Home Screen, open this page in <strong>Safari</strong>.'),
        'Scroll down the share sheet and tap <strong>Add to Home Screen</strong>.',
        'Leave the name as <strong>' + APP_NAME + '</strong> and tap <strong>Add</strong>. Launch the game from your Home Screen from now on.'
      ];
    }
    if (kind === 'android') {
      if (canPrompt) {
        return [
          'Tap <strong>Install app</strong> below and confirm.',
          'Your browser adds an <strong>' + APP_NAME + '</strong> icon to your home screen.',
          'Open the game from that icon: it runs full screen, with no browser bars.'
        ];
      }
      return [
        'Open the browser menu ' + MENU_GLYPH + ' (top-right in Chrome).',
        'Tap <strong>Install app</strong>, or <strong>Add to Home screen</strong> if your browser words it that way.',
        'Confirm the name <strong>' + APP_NAME + '</strong> and open the game from that icon from now on.'
      ];
    }
    return [
      'In Chrome or Edge, use the <strong>install</strong> icon at the right of the address bar.',
      'In Safari on macOS, choose <strong>File → Add to Dock</strong>.',
      'On your phone, open this page and follow the Share → <strong>Add to Home Screen</strong> steps.'
    ];
  }

  var root = null;
  var deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', function (event) {
    // Chrome's own mini-infobar would compete with this sheet, and the event is the only
    // handle on a real one-tap install.
    event.preventDefault();
    deferredPrompt = event;
    if (root && root.classList.contains('ig-open')) render();
  });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; close(); });

  function render() {
    var kind = platform(), canPrompt = Boolean(deferredPrompt);
    var steps = stepsFor(kind, canPrompt);
    var mock = kind === 'ios' ? iosMock() : (kind === 'android' && !canPrompt ? androidMock() : '');
    root.innerHTML =
      '<div class="ig-card" role="dialog" aria-modal="true" aria-labelledby="igTitle">' +
        '<div class="ig-head">' +
          '<img class="ig-icon" src="assets/animevs-icon-192.png?v=7" alt="" aria-hidden="true">' +
          '<div><div class="ig-kicker">Install</div>' +
          '<h2 class="ig-title" id="igTitle">Best played as an app</h2></div>' +
          '<button class="ig-close" type="button" data-ig-dismiss aria-label="Close">&times;</button>' +
        '</div>' +
        '<p class="ig-copy">Added to your Home Screen it runs full screen: no address bar covering the battle controls, and it opens straight into your adventure.</p>' +
        '<ol class="ig-steps">' + steps.map(function (text) { return '<li class="ig-step">' + text + '</li>'; }).join('') + '</ol>' +
        (mock ? '<div class="ig-mock"><div class="ig-mock-label">What you will see</div>' + mock + '</div>' : '') +
        '<div class="ig-actions">' +
          (canPrompt ? '<button class="ig-btn ig-btn-primary" type="button" data-ig-install>Install app</button>' : '') +
          '<button class="ig-btn' + (canPrompt ? '' : ' ig-btn-primary') + '" type="button" data-ig-dismiss>' + (canPrompt ? 'Not now' : 'Got it') + '</button>' +
        '</div>' +
        '<p class="ig-foot">You can keep playing in this tab. Find these steps again in Settings.</p>' +
      '</div>';
  }

  function close() {
    store('set', '1');
    if (root) root.classList.remove('ig-open');
  }

  function open() {
    if (!root) {
      root = document.createElement('div');
      root.className = 'ig-root';
      root.id = 'installGuide';
      document.body.appendChild(root);
      root.addEventListener('click', function (event) {
        if (event.target.closest('[data-ig-dismiss]') || event.target === root) { close(); return; }
        if (event.target.closest('[data-ig-install]') && deferredPrompt) {
          var prompt = deferredPrompt;
          deferredPrompt = null;
          close();
          prompt.prompt();
        }
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && root.classList.contains('ig-open')) close();
      });
    }
    render();
    root.classList.add('ig-open');
  }

  function maybeAutoShow() {
    if (isStandalone() || store('get') || !isMobile()) return;
    window.setTimeout(function () {
      // Marked on show, not only on dismiss, so a player who plays on without closing it
      // doesn't meet it again on the next visit.
      store('set', '1');
      open();
    }, SHOW_DELAY_MS);
  }

  // ---- The reminder in the world. The sheet above shows once; a player who closed it (or never saw it behind the
  // opening) still loses a third of a sideways screen to the browser's bars. So, in a phone browser tab only, a small
  // chip offers the fix each time the world opens, once a visit, while the bars take BARS_PX or more of the screen,
  // until it has been closed NUDGE_LIMIT times:
  // Install (Android, when the browser offers it), Full screen (where the page may ask for it), or How (the sheet).
  var NUDGE_KEY = 'animevsAppNudge.v1', NUDGE_LIMIT = 3, NUDGE_MS = 12000, BARS_PX = 40, nudged = false, chip = null, chipTimer = 0;
  function nudgeCount() { try { return +window.localStorage.getItem(NUDGE_KEY) || 0; } catch (err) { return NUDGE_LIMIT; } }
  function nudgeMore() { try { window.localStorage.setItem(NUDGE_KEY, String(nudgeCount() + 1)); } catch (err) { /* no persistence */ } }
  function canFullscreen() {
    var el = document.documentElement;
    return platform() !== 'ios' && !document.fullscreenElement && !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }
  function goFullscreen() {
    var el = document.documentElement, ask = el.requestFullscreen || el.webkitRequestFullscreen;
    try { var p = ask.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () { open(); }); } catch (err) { open(); }
  }
  /** How many pixels of this screen's height the browser's own bars take (0 when the page has the whole screen). */
  function barsTake() {
    var sw = window.screen ? window.screen.width : 0, sh = window.screen ? window.screen.height : 0, wide = window.innerWidth > window.innerHeight;
    return Math.max(0, (wide ? Math.min(sw, sh) : Math.max(sw, sh)) - window.innerHeight);
  }
  function hideNudge() { if (chip) chip.classList.remove('ig-nudge-on'); window.clearTimeout(chipTimer); }
  function nudge() {
    if (nudged || isStandalone() || !isMobile() || document.fullscreenElement || nudgeCount() >= NUDGE_LIMIT || barsTake() < BARS_PX) return;
    if (root && root.classList.contains('ig-open')) return;
    nudged = true; // once a visit
    if (!chip) {
      chip = document.createElement('div');
      chip.className = 'ig-nudge'; chip.id = 'installNudge'; chip.setAttribute('role', 'status');
      document.body.appendChild(chip);
      chip.addEventListener('click', function (event) {
        var go = event.target.closest('[data-ig-go]');
        if (event.target.closest('[data-ig-skip]')) { nudgeMore(); hideNudge(); return; }
        if (!go) return;
        hideNudge();
        if (go.dataset.igGo === 'install' && deferredPrompt) { var prompt = deferredPrompt; deferredPrompt = null; prompt.prompt(); }
        else if (go.dataset.igGo === 'full') goFullscreen();
        else open();
      });
    }
    window.setTimeout(chipReady, 1500);
  }
  function chipReady() {
    var kind = deferredPrompt ? 'install' : canFullscreen() ? 'full' : 'how';
    var label = { install: 'Install app', full: 'Full screen', how: 'How' }[kind];
    chip.innerHTML = '<span class="ig-nudge-text"><b>Browser bars in the way?</b> Play full screen.</span>' +
      '<button class="ig-nudge-go" type="button" data-ig-go="' + kind + '">' + label + '</button>' +
      '<button class="ig-nudge-x" type="button" data-ig-skip aria-label="Not now">&times;</button>';
    var tries = 0;
    (function show() { // never over a film, the loading card or the sheet itself
      if (document.querySelector('.cine, .world-loading, .ig-root.ig-open') && tries++ < 40) { window.setTimeout(show, 1500); return; }
      chip.classList.add('ig-nudge-on');
      chipTimer = window.setTimeout(hideNudge, NUDGE_MS);
    })();
  }

  window.AVInstallGuide = {
    open: open,
    nudge: nudge,
    close: close,
    isStandalone: isStandalone,
    barsTake: barsTake,
    canInstall: function () { return Boolean(deferredPrompt); },
    reset: function () { store('del'); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeAutoShow);
  else maybeAutoShow();
}());
