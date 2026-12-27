/* Godot: skippable cut-ins on the film CanvasLayer. The caller owns all progress. */
(function (root) {
  'use strict';
  const door = '<path d="M114 170V31h151v139Z" fill="#351c37"/><path d="M126 170V40h126v130Z" fill="#ffdf94"/><path class="swing" d="M126 40l93 16v103l-93 11Z" fill="#834044"/><circle cx="207" cy="108" r="4" fill="#fdb471"/>';
  const kid = '<circle cx="252" cy="116" r="12"/><path d="M235 153l7-25 16-4 11 31-7 2-3 22h-6l-2-22-3 22h-7v-23Z"/>';
  const dragon = '<path d="M440 12Q329 42 301 111L260 118 236 99 192 128 118 126 98 113 163 80 198 44 156 4 231 33 307 7 272 55Q349 12 440 12"/><path d="M192 75l27-13-9 14Z" fill="#ffe28d"/><path d="M112 115l58-6" stroke="#ec944c" stroke-width="2"/>';
  const chair = '<path d="M0 135h257v9H40v35H27v-35H0ZM186 144h14v40h-14ZM262 149h60V87h9v96h-9v-26h-49v26h-7Z"/><ellipse cx="211" cy="132" rx="27" ry="4"/><circle cx="216" cy="120" r="10" fill="#ff9560"/>';
  const art = {
    summon: door + kid + '<ellipse cx="177" cy="174" rx="104" ry="13" fill="none" stroke="#74f9ff" stroke-width="4"/>',
    ink: '<g transform="rotate(-8 195 98)"><path d="M115 10h165v181H115Z" fill="#ffe8ba"/><path d="M137 40h120M137 54h110M137 79h32M137 102h110M137 130h115" fill="none" stroke="#952e34" stroke-width="5"/><path d="M176 80h75" stroke="#993445" stroke-dasharray="3 4"/></g><path d="M202 90Q324 22 343 28Q272 89 202 90"/>',
    boy: '<path d="M15 94h12v35h169V90h10v82h-11v-25H27v25H15Z"/><ellipse cx="64" cy="114" rx="23" ry="17"/><path d="M60 135q34-54 127-12v12Z"/>' + kid,
    chair: dragon + chair, dragon,
    law: '<g fill="none" stroke="#fce2a0" stroke-width="3"><circle cx="168" cy="96" r="62"/><circle cx="232" cy="96" r="62"/><circle cx="200" cy="96" r="82" stroke-dasharray="5 11"/></g>'
  };
  function play(scene, open, close, done, calm) {
    open('<header><h2></h2><button class="btn memory-skip">Skip</button></header><div class="memory-art"></div><p aria-live="polite"></p><footer><button class="btn prev">Back</button><small></small><button class="btn primary next">Next</button></footer>');
    const panel = document.querySelector('.memory-stage');
    const get = s => panel.querySelector(s);
    const image = get('.memory-art');
    image.innerHTML = '<svg viewBox="0 0 400 200" fill="#24162f" aria-hidden="true"><circle cx="202" cy="93" r="79" fill="#ffe499"/><path d="M0 134L85 89l69 56 108-53 138 49v59H0" fill="#4c3256"/><path d="M0 160Q115 122 400 162V200H0Z" fill="#291c3a"/>' +
      (art[scene.art] || dragon) + '<path d="M-4 173Q115 154 180 182T410 163" fill="none" stroke="#ff4357" stroke-width="4"/></svg>';
    get('h2').textContent = scene.title;
    let page = 0;
    const finish = () => { if (panel.isConnected) { close(); done?.(); } };
    const show = () => {
      root.AVFilm.caption(get('p'), [0, 1, null, scene.lines[page]]);
      get('small').textContent = (page + 1) + ' / ' + scene.lines.length;
      get('.prev').disabled = page === 0;
      get('.next').textContent = page + 1 === scene.lines.length ? 'Continue' : 'Next';
      if (!calm) {
        image.firstChild.style.transform = 'scale(' + (1 + page * 0.03) + ')';
        if (scene.art === 'summon') get('.swing').style.transform = 'scaleX(' + (page === scene.lines.length - 1 ? 1.37 : .85) + ')';
      }
    };
    get('.prev').onclick = () => { if (page) { page--; show(); } };
    get('.next').onclick = () => ++page === scene.lines.length ? finish() : show();
    get('.memory-skip').onclick = finish;
    panel.addEventListener('keydown', e => {
      if (!['Escape','ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.stopPropagation(); e.preventDefault();
      if (!e.repeat) get(e.key === 'Escape' ? '.memory-skip' : e.key === 'ArrowLeft' ? '.prev' : '.next').click();
    });
    show();
  }
  root.AVMemoryStage = { play };
})(window);
