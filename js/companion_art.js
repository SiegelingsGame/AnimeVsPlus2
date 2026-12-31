/* Godot: layered story illustrations in a TextureRect. These are decorative
 * ink shapes; the complete story is also in the text beneath each panel. */
(function (root) {
  'use strict';
  const sky = `<defs>
    <linearGradient id="sky-ink" x2="0" y2="1">
      <stop stop-color="#2d1657"/><stop offset=".48" stop-color="#98457f"/>
      <stop offset=".8" stop-color="#ff8e75"/><stop offset="1" stop-color="#ffe692"/>
    </linearGradient>
    <pattern id="sky-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#341440" opacity=".22"/></pattern>
    <path id="spark" d="M0-8 1-1 6 0 1 1 0 8-1 1-6 0-1-1Z" fill="#fff4bc"/>
  </defs>
  <path fill="url(#sky-ink)" d="M0 0h400v200H0z"/>
  <circle cx="205" cy="111" r="82" fill="#ffc789" opacity=".22"/>
  <circle cx="205" cy="111" r="72" fill="#ffdb88"/>
  <circle cx="205" cy="111" r="66" fill="#fff3be"/>
  <path fill="#ffd8bb" opacity=".52" d="M0 62l136-9-47 7 86 1-175 6zm400 18-116-6 25 6-77 6 168-2zM37 100l173-6-78 10z"/>
  <path fill="#c75570" d="m0 106 30 11 30-22 20 9 43-30 29 35 25-12 56 37 81-39 22 9 51-42 13 7v131H0Z"/>
  <path fill="#6f3169" d="m0 87 31 11 22 27 17-6 41 21 54-13 72 27 64-27 30-18 21 8 48-34v117H0Z"/>
  <path fill="url(#sky-dots)" d="M0 0h400v200H0z"/>
  <path fill="#401e51" d="M0 120l51 26v-14h6v11l16 4v-22h3v-8h3v12h4v19l32 5v-12h13v18l121-3 38-15v-21l8-10 7 11v18l12-5v-8l17-4v8l41-20 28-4v94H0Z"/>
  <path d="m0 142 60 14 40-1 56 12 53-8 48 6 64-18 43 3 36-18v68H0Z"/>
  <use href="#spark" x="40" y="44"/><use href="#spark" x="286" y="33"/><use href="#spark" x="360" y="77"/>
  <path stroke="#fff4bc" stroke-width="2" stroke-dasharray="1 26 2 47 2 16" d="M13 23h398M68 38h282M14 83h121M295 66h105"/>`;
  const art = {
    // The silhouettes behind each recruit recall the last place they saw.
    tessa: `<path d="M0 0h24l6 59 35-59h9L32 81l13 119H0Zm355 200 18-111-50-89h10l44 65 4-65h19v200Z"/>
      <path fill="#ffdda9" d="m21 33 12 5-9 2zm8 73 9 3-8 2zm353-70 14-2-15 8zm-10 81 20-3-21 9Z"/>`,
    kaede: `<circle cx="205" cy="111" r="65" fill="#351446"/><path d="M12 200v-86h10v86m63 0v-86h10v86M2 121h104v6H2ZM0 100q56 14 113 0l-10 13H9Z"/>
      <path fill="#ffbc6e" d="M311 141v-31h19v31z"/><path d="M307 110l13-10 14 10zm12 31h4v42h-4Z"/>`,
    brakk: `<path d="M0 0h93l-7 28-25 12 16 6-7 47-18 9 9 4-4 94H0Zm400 0h-89l11 45 24 22-18 2 13 131h59Z"/>
      <path fill="#6f3169" d="m94 57 22-10 9 18-17 9zm210-23 16 45-27-15zm-6 62 16-6 2 22Z"/>`,
    lumi: `<g fill="#fff">${Array.from({ length: 52 }, (_, i) => `<circle cx="${i * 83 % 400}" cy="${i * 47 % 183}" r="${i % 3 + 1}" opacity=".8"/>`).join('')}</g>`,
    riko: `<path fill="#fffee6" d="M107 0 50 85l49-16-44 71 74-92-50 14 58-62ZM323 0l-23 52 37 22-48 58 66-62-38-22 30-48Z"/>`,
    garrow: `<path fill="#502657" d="m0 109q31 20 71 1t72 5q-40 1-52 26h208q36-20 58-9-30 4-35 20 31-16 78-8v56H0Z"/>
      <path d="M40 112h81l-16 17H52zm34-6V36l40 70zm-5 0H38l31-48Z"/>`,
    vex: `<path d="M0 0h118L57 21l-12 48L0 97Zm400 0h-98l55 32-17 39 60 38Z"/>
      <g fill="none" stroke="#211236" stroke-width="4"><path d="M0 0q100 60 400 0M0 0q300 134 400 0"/></g>
      <path fill="#fff4bc" d="m67 27 18 5-9 38-18-6zm236 36 19-5 11 37-19 6Z"/>`,
    onimaru: `<g fill="#65e7ff">${[[67,55],[116,83],[307,42],[355,79],[321,112]].map(([x,y]) =>
      `<path transform="translate(${x} ${y})" d="M0-15 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z"/>`).join('')}</g>`,
    seren: `<circle cx="318" cy="42" r="59" fill="#ff7054"/><circle cx="318" cy="42" r="49" fill="#fff3be"/>
      <path d="M0 132h96l-21-8v-13h12l-18-8V92h11l-21-9-6-18-5 18-22 9h12v11l-19 8h14v13Zm30 0h47v41H30Z"/>`,
  };
  root.AVCompanionArt = name => `<svg viewBox="0 0 400 200" fill="#211236" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${sky}${art[name] || ''}</svg>`;
})(window);
