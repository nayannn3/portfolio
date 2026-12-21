// "See my work": a window previewing an infinite 2D canvas of work. The preview only drifts; nothing in it
// responds to the pointer, but a click anywhere on it opens the canvas full screen, as Go (or a link ending in
// #work) does. Full screen, the canvas can be dragged, filtered and listed, and a project opens in a popup over
// the blurred canvas (its own link: #work/<project id>).
// A project with page: true has its own file, projects/<id>.js, loaded when it first opens (see projects/README.md).
// Other projects show sample write-ups.
(() => {
'use strict';
const win = document.getElementById('win');
if (!win) return;
const view = document.getElementById('cv-view');
const world = document.getElementById('cv-world');
const list = document.getElementById('cv-list');
const go = document.getElementById('go');
const closeBtn = document.getElementById('cv-close');
const slot = win.parentElement;
const section = win.closest('section') || slot;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)', EASE_MOVE = 'cubic-bezier(.7,0,.15,1)', EASE_IN = 'cubic-bezier(.55,0,1,.45)';
// "#work" is the canvas screen's own address. No element carries that id, so the browser never
// jumps or moves focus for it; this script decides what the page does instead.

/* ---------------- projects ---------------- */
// page: true loads projects/<id>.js. covers: tile images, for a project with no hand-drawn tile in ART below.
const PROJECTS = [
  {id:'coop-checkout', title:'Co-op checkout', kind:'Case study', group:'projects', year:2025, stage:'top'},
  {id:'gentle', title:'Gentle', kind:'Case study', group:'projects', year:2026, stage:'top', page:true, featured:true},
  {id:'clinic-waiting', title:'Clinic waiting room', kind:'Case study', group:'projects', year:2024, stage:'top'},
  {id:'pharmacy-labels', title:'Pharmacy labels', kind:'Case study', group:'projects', year:2023, stage:'top'},
  {id:'photo-gallery', title:'Photo gallery', kind:'Photos I’ve taken', group:'fun-stuff', page:true},
  {id:'game-library', title:'Video game library', kind:'Games I’ve played', group:'fun-stuff', page:true},
  {id:'movie-library', title:'Movie library', kind:'Films I’ve watched', group:'fun-stuff', page:true},
  {id:'music-library', title:'Music library', kind:'My favourite albums', group:'fun-stuff', page:true},
  {id:'bookshelf', title:'Bookshelf', kind:'Books I’ve read', group:'fun-stuff', page:true},
  {id:'saved-links', title:'Saved links', kind:'Links I keep going back to', group:'fun-stuff', page:true}
];

// Shelf order. Each entry is the filename in assets/games (without .jpg), title and original release year.
const GAMES = [
  // Start with one box from each series.
  ['gta-v', 'Grand Theft Auto V', 2013],
  ['metro-exodus', 'Metro Exodus', 2019],
  ['max-payne', 'Max Payne', 2001],
  ['god-of-war', 'God of War', 2018],
  ['arkham-knight', 'Batman: Arkham Knight', 2015],

  ['gta', 'Grand Theft Auto', 1997],
  ['london-1969', 'Grand Theft Auto: London 1969', 1999],
  ['london-1961', 'Grand Theft Auto: London 1961', 1999],
  ['gta-2', 'Grand Theft Auto 2', 1999],
  ['gta-iii', 'Grand Theft Auto III', 2001],
  ['gta-vice-city', 'Grand Theft Auto: Vice City', 2002],
  ['gta-san-andreas', 'Grand Theft Auto: San Andreas', 2004],
  ['gta-iv', 'Grand Theft Auto IV', 2008],
  ['gta-tlad', 'Grand Theft Auto IV: The Lost and Damned', 2009],
  ['gta-tbogt', 'Grand Theft Auto: The Ballad of Gay Tony', 2009],
  ['gta-online', 'Grand Theft Auto Online', 2013],
  ['gta-trilogy', 'Grand Theft Auto: The Trilogy – The Definitive Edition', 2021],
  ['metro-2033', 'Metro 2033', 2010],
  ['metro-last-light', 'Metro: Last Light', 2013],
  ['metro-2033-redux', 'Metro 2033 Redux', 2014],
  ['metro-last-light-redux', 'Metro: Last Light Redux', 2014],
  ['metro-awakening', 'Metro Awakening', 2024],
  ['max-payne-2', 'Max Payne 2: The Fall of Max Payne', 2003],
  ['max-payne-3', 'Max Payne 3', 2012],
  ['arkham-asylum', 'Batman: Arkham Asylum', 2009],
  ['arkham-city', 'Batman: Arkham City', 2011],
  ['arkham-origins', 'Batman: Arkham Origins', 2013],
  ['arkham-blackgate', 'Batman: Arkham Origins Blackgate', 2013],
  ['arkham-vr', 'Batman: Arkham VR', 2016],
  ['arkham-shadow', 'Batman: Arkham Shadow', 2024]
];

// Each record uses a square cover in assets/albums named after its id.
const ALBUMS = [
  {
    id: 'a-thousand-suns', title: 'A Thousand Suns', artist: 'Linkin Park', year: 2010,
    description: 'Electronic interludes and fragments of speeches tie the record together. After the roar of “The Catalyst”, the acoustic guitar on “The Messenger” feels like a deep breath.'
  },
  {
    id: 'collision-course', title: 'Collision Course', artist: 'Linkin Park × Jay-Z', year: 2004,
    description: 'Six mashups in just over twenty minutes. On “Numb / Encore”, Jay-Z’s verses fit the familiar piano riff so neatly it’s hard to pull the two songs apart.'
  },
  {
    id: 'animals', title: 'Animals', artist: 'Pink Floyd', year: 1977,
    description: 'Two quiet halves of “Pigs on the Wing” bookend the record. In between, Pink Floyd turn dogs, pigs and sheep into a biting portrait of class and power.'
  },
  {
    id: 'rockstar', title: 'Rockstar', artist: 'A. R. Rahman', year: 2011,
    edition: 'Original Motion Picture Soundtrack',
    description: 'Mohit Chauhan gives Jordan his singing voice. Listen to how it moves from the gentle harmonies of “Kun Faya Kun” to the defiant shout of “Sadda Haq”.'
  },
  {
    id: 'silent-hill-2', title: 'Silent Hill 2', artist: 'Akira Yamaoka', year: 2001,
    edition: 'Original Soundtrack',
    description: 'The guitar on “Theme of Laura” sounds almost comforting. Yamaoka lets that warmth give way to distant static, industrial noise and spare piano melodies.'
  },
  {
    id: 'excuse-me', title: 'Excuse Me', artist: 'Anand Bhaskar Collective', year: 2017,
    description: 'The Mumbai band pairs Hindi vocals with down-tuned guitars. On “Kaanha”, Radha gets to tell her side of the love story the band began on “Radhe”.'
  },
  {
    id: 'jab-we-met', title: 'Jab We Met', artist: 'Pritam & Sandesh Sandilya', year: 2007,
    edition: 'Original Motion Picture Soundtrack',
    description: '“Yeh Ishq Hai” feels like rolling down the windows on a mountain road. Then Rashid Khan’s voice on “Aaoge Jab Tum” brings the whole journey to a standstill.'
  }
];

const LIBRARIES = {
  'game-library': {type: 'game', folder: 'games', items: GAMES.map(([id, title, year]) => ({id, title, year}))},
  'music-library': {type: 'album', folder: 'albums', items: ALBUMS}
};

/* ---------------- canvas artwork ---------------- */
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="cv-mint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3be0a6"/><stop offset="1" stop-color="#139168"/></linearGradient>
  <linearGradient id="cv-orange" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".55" stop-color="#ff7a3d"/><stop offset="1" stop-color="#ff5b79"/></linearGradient>
  <linearGradient id="cv-amber" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dd8f33"/><stop offset=".55" stop-color="#b8691d"/><stop offset="1" stop-color="#8a4b12"/></linearGradient>
  <radialGradient id="cv-violet" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="#9a86ff"/><stop offset=".55" stop-color="#4b3bb8"/><stop offset="1" stop-color="#0d0d12"/></radialGradient>
  <linearGradient id="cv-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".5" stop-color="#b5b5b5"/><stop offset="1" stop-color="#6a6a6a"/></linearGradient>
  <linearGradient id="cv-dusk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ec704c"/><stop offset=".58" stop-color="#ffcb88"/><stop offset="1" stop-color="#f4a46a"/></linearGradient>
</defs></svg>`);

const FONT = 'font-family="Segoe UI,system-ui,-apple-system,sans-serif"';
const t = (x, y, size, fill, text, weight = 600, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${FONT}>${text}</text>`;
const svg = inner => `<svg viewBox="0 0 200 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${inner}</svg>`;
const PX = 55, PY = 22, PW = 90, PH = 188; // the phone used by several tiles
function phone(screen, fill) {
  return `<rect x="${PX - 3.5}" y="${PY - 3.5}" width="${PW + 7}" height="${PH + 7}" rx="${PW * .2}" fill="#050505" stroke="#3b3b3b" stroke-width="1"/>
    <rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="${PW * .17}" fill="${fill}"/>${screen}
    <rect x="${PX + PW * .36}" y="${PY + 5}" width="${PW * .28}" height="7" rx="3.5" fill="#050505"/>`;
}
function coopA() {
  const rows = [['#f2b33d', 34], ['#e86a5a', 44], ['#7cc4a4', 28]].map(([c, l], k) => {
    const yy = PY + 56 + k * 21;
    return `<circle cx="${PX + 15}" cy="${yy}" r="6" fill="${c}"/><rect x="${PX + 25}" y="${yy - 5}" width="${l}" height="4" rx="2" fill="#2b2b2b"/>
      <rect x="${PX + 25}" y="${yy + 1}" width="${l - 12}" height="3" rx="1.5" fill="#c9c5bc"/><rect x="${PX + PW - 20}" y="${yy - 3}" width="10" height="5" rx="2" fill="#d9d5cc"/>`;
  }).join('');
  return svg(phone(`
    <rect x="${PX + 7}" y="${PY + 18}" width="${PW - 14}" height="22" rx="7" fill="url(#cv-mint)"/>
    ${t(PX + 13, PY + 32, 6.5, '#fff', 'Pickup order', 700)}${rows}
    <rect x="${PX + 8}" y="${PY + 124}" width="${PW - 16}" height="1" fill="#e2ded6"/>
    ${t(PX + 10, PY + 140, 6, '#8a857c', 'Total', 500)}${t(PX + PW - 10, PY + 141, 9.5, '#111', '£18.40', 700, 'end')}
    <rect x="${PX + 8}" y="${PY + PH - 32}" width="${PW - 16}" height="20" rx="10" fill="#1f8a5c"/>
    ${t(PX + PW / 2, PY + PH - 19, 6.5, '#fff', 'Pay now', 700, 'middle')}`, '#f7f6f2'));
}
function coopB() {
  const bars = [34, 31, 29, 27, 24, 22].map((v, i) => {
    const h = v * 2.2;
    return `<rect x="${40 + i * 21}" y="${196 - h}" width="13" height="${h}" rx="3" fill="${i === 5 ? 'url(#cv-mint)' : '#2e2e2e'}"/>`;
  }).join('');
  return svg(`<rect x="22" y="34" width="156" height="180" rx="14" fill="#1c1c1c" stroke="#2a2a2a"/>
    ${t(36, 58, 8, '#8c8c8c', 'Checkout drop-off', 500)}${t(36, 96, 34, '#fff', '22%', 700)}
    <rect x="118" y="74" width="46" height="16" rx="8" fill="#13392b"/>${t(141, 85, 7.5, '#3be0a6', '−12 pts', 700, 'middle')}
    ${t(36, 112, 7.5, '#6f6f6f', 'from 34% · 40 members', 500)}${bars}`);
}
function gentle() {
  return svg(phone(`
    <image href="assets/gentle/gentle-white.svg" x="${PX + PW * .2}" y="${PY}"
      width="${PW * .6}" height="${PH}" preserveAspectRatio="xMidYMid meet"/>`, '#2F4A1E'));
}
function clinicA() {
  const rows = [0, 1].map(k => `<rect x="${PX + 8}" y="${PY + 122 + k * 18}" width="${PW - 16}" height="13" rx="5" fill="#f1ebe3"/>
    <rect x="${PX + 13}" y="${PY + 127 + k * 18}" width="${30 + k * 10}" height="3" rx="1.5" fill="#bcb3a7"/>`).join('');
  return svg(phone(`
    <rect x="${PX + 6}" y="${PY + 16}" width="${PW - 12}" height="96" rx="12" fill="url(#cv-orange)"/>
    ${t(PX + 14, PY + 34, 6, '#fff', 'Your wait, honestly', 600)}${t(PX + 14, PY + 70, 24, '#fff', '15–25', 700)}${t(PX + 14, PY + 84, 8, '#fff', 'minutes', 500)}
    <rect x="${PX + 14}" y="${PY + 94}" width="${PW - 28}" height="4" rx="2" fill="#fff" fill-opacity=".35"/>
    <rect x="${PX + 14}" y="${PY + 94}" width="${(PW - 28) * .55}" height="4" rx="2" fill="#fff"/>${rows}
    <rect x="${PX + 8}" y="${PY + PH - 30}" width="${PW - 16}" height="19" rx="9.5" fill="#1b1b1b"/>
    ${t(PX + PW / 2, PY + PH - 18, 5.8, '#fff', 'Text me when I’m next', 600, 'middle')}`, '#fffaf4'));
}
function clinicB() {
  const rows = [['Dr. Rao', '15–25 min', .55], ['Dr. Lim', '30–40 min', .3], ['Nurse clinic', '5–10 min', .85]].map(([n, r, p], k) => {
    const yy = 80 + k * 24;
    return `${t(36, yy, 7.5, '#d8d8d8', n, 600)}${t(164, yy, 7.5, '#ff9a4d', r, 700, 'end')}
      <rect x="36" y="${yy + 6}" width="128" height="3" rx="1.5" fill="#262626"/><rect x="36" y="${yy + 6}" width="${128 * p}" height="3" rx="1.5" fill="url(#cv-orange)"/>`;
  }).join('');
  return svg(`<rect x="22" y="46" width="156" height="110" rx="9" fill="#0b0b0b" stroke="#333" stroke-width="1.5"/>
    ${t(36, 63, 6, '#6e6e6e', 'NOW WAITING', 700)}<circle cx="160" cy="61" r="3" fill="#3be0a6"/>${rows}
    <rect x="92" y="156" width="16" height="24" fill="#2a2a2a"/><rect x="66" y="180" width="68" height="6" rx="3" fill="#2a2a2a"/>`);
}
function pharmA() {
  const ridges = [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${73 + i * 8.5}" y="37" width="2" height="18" rx="1" fill="#d4d4d4"/>`).join('');
  return svg(`<ellipse cx="100" cy="206" rx="44" ry="6" fill="#000" opacity=".5"/>
    <rect x="68" y="34" width="64" height="24" rx="5" fill="#f2f2f2"/>${ridges}
    <rect x="72" y="58" width="56" height="8" fill="#9c5a18"/>
    <rect x="60" y="64" width="80" height="140" rx="16" fill="url(#cv-amber)"/>
    <rect x="60" y="98" width="80" height="72" fill="#fbfaf6"/>
    ${t(100, 124, 15, '#141414', 'TAKE 2', 800, 'middle')}${t(100, 138, 7, '#d0482b', '8 AM · with food', 700, 'middle')}
    <rect x="72" y="148" width="56" height="1" fill="#ddd8cf"/>${t(100, 160, 5.5, '#8a857c', 'Amoxicillin 500 mg', 500, 'middle')}
    <rect x="66" y="70" width="7" height="128" rx="3.5" fill="#fff" opacity=".22"/>`);
}
function pharmB() {
  return svg(phone(`
    <rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" rx="${PW * .17}" fill="url(#cv-violet)"/>
    ${t(PX + PW / 2, PY + 46, 7, '#cfc8ff', 'Tuesday 12', 500, 'middle')}${t(PX + PW / 2, PY + 74, 25, '#fff', '8:00', 300, 'middle')}
    <rect x="${PX + 7}" y="${PY + 92}" width="${PW - 14}" height="34" rx="9" fill="#26262e" fill-opacity=".94"/>
    <rect x="${PX + 13}" y="${PY + 99}" width="11" height="11" rx="3" fill="#8f7bff"/>
    ${t(PX + 29, PY + 105, 6, '#fff', 'Take 2 tablets', 700)}${t(PX + 29, PY + 115, 5.2, '#a9a9b8', 'with food · now', 500)}
    <rect x="${PX + 7}" y="${PY + 131}" width="${PW - 14}" height="22" rx="8" fill="#26262e" fill-opacity=".7"/>
    <rect x="${PX + 13}" y="${PY + 139}" width="34" height="3" rx="1.5" fill="#6d6d80"/>`, '#0d0d12'));
}
function prints() {
  return svg(`<g transform="rotate(12 100 112)">
    <rect x="44" y="39" width="120" height="147" rx="2" fill="#faf6ed" stroke="#d8d5cb"/>
    <rect x="51" y="46" width="106" height="108" fill="#3d7796"/></g>
    <g transform="rotate(-9 100 112)">
    <rect x="32" y="40" width="124" height="152" rx="2" fill="#fffcf5" stroke="#e2dfda"/>
    <path fill="url(#cv-dusk)" d="M39 47h110v113H39z"/><circle cx="111" cy="94" r="19" fill="#fff5c5"/>
    <path fill="#a35c57" d="M39 101l26-21 28 27 13-7 26 18 17-5v47H39z"/>
    <path fill="#4b455c" d="M39 123l31-14 19 10 41-25 19-7v73H39z"/>
    <path fill="#162f40" d="M39 114q46 6 65 24l45-20v42H39z"/>
    <path d="M57 66q4-2 7 2 2-5 6-4m4 10q3-2 5 1 1-4 5-3" fill="none" stroke="#3f3b46" stroke-width="1.3"/></g>`);
}
function camera() {
  return svg(`<g transform="rotate(7 100 110)">
    <rect x="44" y="62" width="22" height="9" rx="3" fill="#e34c2d"/><rect x="120" y="61" width="29" height="12" rx="3" fill="#2c2d32"/>
    <rect x="27" y="69" width="146" height="96" rx="12" fill="url(#cv-chrome)" stroke="#898888"/>
    <path d="M27 95h146v60H27z" fill="#202123"/>
    <rect x="135" y="74" width="28" height="15" rx="3" fill="#181a21"/><rect x="139" y="77" width="18" height="9" rx="2" fill="#57646b"/>
    <circle cx="44" cy="83" r="5" fill="#de422a"/>
    <g transform="translate(97 118)"><circle r="42" fill="#15161c" stroke="#e8e6df" stroke-width="2"/>
    <circle r="34" fill="#292a2c" stroke="#555" stroke-width="4" stroke-dasharray="1 2"/>
    <circle r="27" fill="#101115" stroke="#0a0b0d" stroke-width="4"/><circle r="19" fill="#233045"/>
    <circle r="13" fill="#0c1125"/><circle cx="-9" cy="-9" r="7" fill="#91d5d0" opacity=".65"/>
    <circle cx="6" cy="10" r="4" fill="#9f91dc" opacity=".7"/></g></g>`);
}
function gamepad() {
  const shape = 'M61 73h78c22 0 34 14 39 42l5 28c4 29-21 36-36 15l-15-19H68l-15 19c-15 21-40 14-36-15l5-28c5-28 17-42 39-42z';
  return svg(`<g transform="rotate(-9 100 115)">
    <rect x="40" y="68" width="34" height="19" rx="7" fill="#242537"/><rect x="126" y="68" width="34" height="19" rx="7" fill="#242537"/>
    <path d="${shape}" fill="#333451" transform="translate(0 5)"/><path d="${shape}" fill="#7972ef" stroke="#a69cff"/>
    <circle cx="57" cy="107" r="23" fill="#6861d3"/><path d="M51 91h12v10h10v12H63v10H51v-10H41v-12h10z" fill="#1d1d30"/>
    <circle cx="143" cy="107" r="23" fill="#6861d3"/>
    ${['#fbd44e','#ff705d','#65e0bb','#babbff'].map((color,i) => `<circle cx="${[143,155,143,131][i]}" cy="${[95,107,119,107][i]}" r="6" fill="${color}" stroke="#383263" stroke-width="2"/>`).join('')}
    <path d="M90 119l5-3m9 3 5-3" stroke="#353051" stroke-linecap="round" stroke-width="5"/>
    <rect x="95" y="84" width="10" height="3" rx="1.5" fill="#ccff99"/></g>`);
}
function handheld() {
  return svg(`<g transform="rotate(8 100 116)">
    <path d="M54 33h86q8 0 8 8v128q0 23-23 23H54q-8 0-8-8V41q0-8 8-8" fill="#f5bd37" stroke="#d49c29" stroke-width="2"/>
    <rect x="54" y="46" width="86" height="79" rx="8" fill="#242531"/>
    <path d="M65 56h64v57H65z" fill="#c5d28c"/>
    <path fill="#354f39" d="M79 71h5v5h5v-5h16v5h5v-5h5v5h-5v5h5v5h5v10h-5v-5h-5v5H84v-5h-5v5h-5V86h5v-5h5v-5h-5zM84 81v5h5v-5zm21 0v5h5v-5z" fill-rule="evenodd"/>
    <path d="M68 133h9v9h9v9h-9v9h-9v-9h-9v-9h9z" fill="#202127"/>
    <circle cx="130" cy="141" r="7" fill="#c43635"/><circle cx="114" cy="151" r="7" fill="#c43635"/>
    <path d="M86 175l6-3m5 3 6-3" stroke="#65553c" stroke-width="4" stroke-linecap="round"/></g>`);
}
function slate() {
  const bars = [0, 1, 2, 3].map(i => `<path d="M42 0h16l-13 20H29z" transform="translate(${34 * i} 0)" />`).join('');
  const strip = `<rect x="28" width="144" height="20" rx="2" fill="#1b1c20"/><g fill="#f9f5e9">${bars}</g>`;
  return svg(`<g transform="rotate(-5 100 112)">
    <rect x="28" y="87" width="144" height="95" rx="5" fill="#27282c"/>
    <g transform="translate(0 86)">${strip}</g><g transform="translate(0 65) rotate(-15 30 20)">${strip}</g>
    <path d="M28 72h7l20 27v7H28z" fill="#43454b"/><circle cx="36" cy="81" r="3" fill="#c5c5c5"/><circle cx="36" cy="98" r="3" fill="#c5c5c5"/>
    ${t(41, 129, 10, '#fff', 'TAKE 01', 600)}<circle cx="152" cy="125" r="4" fill="#ff5540"/>
    <path d="M40 138h120M40 163h120m-80-25v25m40-25v25" fill="none" stroke="#eae6dc" stroke-width="1.5"/></g>`);
}
function ticket() {
  return svg(`<g transform="rotate(-17 100 115)">
    <path d="M17 73h166v33a9 9 0 0 0 0 18v33H17v-33a9 9 0 0 0 0-18z" fill="#fa583e"/>
    <rect x="28" y="81" width="144" height="68" rx="3" fill="none" stroke="#63241f"/>
    <path d="M138 73v84" stroke="#fff0d9" stroke-width="2" stroke-dasharray="3 3"/>
    ${t(82, 101, 8, '#61201c', '★   CINEMA   ★', 700, 'middle')}
    ${t(82, 123, 15, '#fff3d9', 'ADMIT ONE', 900, 'middle')}
    ${t(82, 139, 8, '#61201c', 'ROW 04    SEAT 12', 700, 'middle')}
    <g transform="rotate(90 153 115)">${t(153,118,10,'#61201c','056391',700,'middle')}</g></g>`);
}
function vinyl(cx, cy, r) {
  return `<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#141416" stroke="#353535"/>
    <circle r="${r * .67}" fill="none" stroke="#303033" stroke-width="${r * .51}"/>
    ${[.46,.52,.58,.64,.7,.76,.82,.88].map(k => `<circle r="${r * k}" stroke="#171719" fill="none" stroke-width="1.8"/>`).join('')}
    <circle r="${r * .32}" fill="#ff693d"/><circle r="3" fill="#fff9e6"/></g>`;
}
function album() {
  return svg(`<g transform="rotate(-8 100 115)">${vinyl(126,116,59)}
    <path d="M14 55h119v122H14z" fill="#233dc8"/><circle cx="73" cy="115" r="46" fill="#ff6843"/>
    <path d="M14 115h119v62H14z" fill="#ffd47c"/>
    <path d="M14 177q0-62 59-62t60 62" fill="#ff6843"/><path d="M14 177q0-48 59-48t60 48" fill="#233dc8"/>
    <path d="M14 177q0-32 59-32t60 32" fill="#ffd47c"/><path d="M14 177q0-19 59-19t60 19" fill="#ff6843"/></g>`);
}
function turntable() {
  return svg(`<g transform="rotate(8 100 115)">
    <rect x="23" y="49" width="154" height="137" rx="7" fill="#834d32"/><rect x="23" y="45" width="154" height="137" rx="7" fill="#c68b60"/>
    <circle cx="88" cy="111" r="61" fill="#dedcd5"/>${vinyl(88,111,58)}
    <circle cx="157" cy="67" r="12" fill="#333"/><path d="M157 66v53l-24 20" fill="none" stroke="#dedcd5" stroke-width="5"/>
    <path d="M126 144l13-11" stroke="#333" stroke-width="9"/><circle cx="160" cy="164" r="7" fill="#292929"/>
    <circle cx="37" cy="166" r="4" fill="#de3c25"/></g>`);
}
function shelf() {
  const books = [[22, 112, '#b3362b'], [16, 92, '#f1ece0'], [26, 132, '#2d5f8b'], [20, 116, '#7da343'], [24, 104, '#4b2f6b'], [18, 126, '#1b2233'], [22, 100, '#e07a2f']];
  let x = 24;
  const spines = books.map(([w, h, c]) => {
    const s = `<rect x="${x}" y="${182 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/>
      <rect x="${x}" y="${190 - h}" width="${w}" height="2.5" fill="#000" opacity=".2"/><rect x="${x}" y="168" width="${w}" height="2.5" fill="#000" opacity=".2"/>`;
    x += w + 2;
    return s;
  }).join('');
  return svg(`<g transform="rotate(-4 100 130)">${spines}
    <rect x="14" y="182" width="176" height="9" rx="2" fill="#a0714c"/><rect x="14" y="191" width="176" height="4" fill="#6b4529"/></g>`);
}
function openBook() {
  const lines = [0, 1, 2, 3, 4, 5].map(k => `<path d="M42 ${92 + k * 12} q22 -3 46 1" stroke="#d3cab8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M112 ${93 + k * 12} q22 -4 46 -1" stroke="#d3cab8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('');
  return svg(`<g transform="rotate(6 100 125)">
    <path d="M30 176 Q70 170 100 184 Q130 170 170 176 V184 Q130 178 100 192 Q70 178 30 184Z" fill="#b3362b"/>
    <path d="M100 80 Q70 66 30 72 V172 Q70 166 100 180Z" fill="#f4efe4"/><path d="M100 80 Q130 66 170 72 V172 Q130 166 100 180Z" fill="#fbf8f1"/>
    <path d="M100 80V180" stroke="#d8d0c0" stroke-width="1.5"/>${lines}
    <path d="M136 70V196l-6 -7 -6 7V71" fill="#e07a2f"/></g>`);
}
function bookmarks() {
  const rows = ['#3be0a6', '#ff5b79', '#ffb347', '#7972ef'].map((c, k) => {
    const y = 102 + k * 26;
    return `<rect x="40" y="${y}" width="14" height="14" rx="3.5" fill="${c}"/>
      <rect x="62" y="${y + 1}" width="${62 - k * 7}" height="5" rx="2.5" fill="#e6e6e6"/><rect x="62" y="${y + 9}" width="${30 + k * 5}" height="3.5" rx="1.75" fill="#666"/>
      <path d="M152 ${y + 10}l6 -6m-4.5 0h4.5v4.5" stroke="#8c8c8c" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  }).join('');
  return svg(`<rect x="26" y="42" width="148" height="176" rx="12" fill="#161616" stroke="#2c2c2c"/>
    ${t(40, 70, 13, '#fff', 'Saved links.', 600)}
    <rect x="40" y="80" width="22" height="9" rx="4.5" fill="#e9e9e9"/><rect x="66" y="80" width="28" height="9" rx="4.5" fill="none" stroke="#3a3a3a"/>
    <rect x="98" y="80" width="22" height="9" rx="4.5" fill="none" stroke="#3a3a3a"/>${rows}`);
}
function chain() {
  const ring = (x, c) => `<rect x="${x}" y="96" width="84" height="40" rx="20" fill="none" stroke="${c}" stroke-width="12"/>`;
  return svg(`<g transform="rotate(-38 100 116)">${ring(32, '#c6f432')}${ring(84, '#f2f2f2')}
    <path d="M80 136H97" stroke="#c6f432" stroke-width="12"/></g>`);
}
const ART = {
  'coop-checkout': [coopA, coopB], 'gentle': [gentle], 'clinic-waiting': [clinicA, clinicB], 'pharmacy-labels': [pharmA, pharmB],
  'photo-gallery': [prints, camera], 'game-library': [gamepad, handheld],
  'movie-library': [slate, ticket], 'music-library': [album, turntable],
  'bookshelf': [shelf, openBook], 'saved-links': [bookmarks, chain]
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const href = p => `#work/${p.id}`;
const byline = p => [p.kind, p.year].filter(Boolean).join(' · ');
const featuredLabel = p => p.featured ? '<span class="cv-featured">Featured</span>' : '';
// A project's tile pictures: its hand-drawn ART, else its cover images, else its title.
function artOf(p) {
  if (ART[p.id]) return ART[p.id];
  if (p.covers && p.covers.length) return p.covers.map(src => () => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false">`);
  return [() => `<span class="art-blank">${esc(p.title)}</span>`];
}
// Show all covers first, then the projects with a second view.
const TILES = [];
const MAX_VIEWS = Math.max(...PROJECTS.map(p => artOf(p).length));
for (let v = 0; v < MAX_VIEWS; v++) PROJECTS.filter(p => artOf(p)[v]).forEach(p => TILES.push({
  key: p.id + v, p,
  html: `<a class="tile ${p.group}" href="${href(p)}" data-project="${p.id}" draggable="false" tabindex="-1"><span class="art">${artOf(p)[v]()}</span>`
      + featuredLabel(p) + `<span class="cap"><b>${esc(p.title)}</b><i>${byline(p)}</i></span></a>`
}));

/* ---------------- the infinite canvas ---------------- */
let filter = 'all', listMode = false, items = TILES, step = stepFor(TILES.length);
let cw = 232, ch = 296, ox = 0, oy = 0, vx = 0, vy = 0;
let full = false, pushed = false, onScreen = false, drag = null, suppress = false;
let raf = 0, last = 0;
const cells = new Map(), pool = [];
const DRIFT_X = 10, DRIFT_Y = 2; // px per second, preview only

// Round down to keep alternate views of a project out of the same column on adjacent rows.
function stepFor(n) {
  for (let s = Math.max(2, Math.floor(n * .38)); s < n + 2; s++) {
    if (n < 4) return s;
    if (s % n && (s + 1) % n && (s - 1) % n) return s;
  }
  return 2;
}
const tileAt = (c, r) => { const n = items.length; return items[(((c + r * step) % n) + n) % n]; };

function readSize() {
  const s = getComputedStyle(win);
  const w = parseFloat(s.getPropertyValue('--cw')) || 232, h = parseFloat(s.getPropertyValue('--ch')) || 296;
  if (w !== cw || h !== ch) { ox *= w / cw; oy *= h / ch; cw = w; ch = h; clearCells(); }
}
function clearCells() { for (const el of cells.values()) { el.remove(); pool.push(el); } cells.clear(); }
function makeCell() { const el = document.createElement('div'); el.className = 'cell'; return el; }

// Only the cells in view exist; the world layer moves, cells are recycled at the edges.
function layout() {
  const W = view.clientWidth, H = view.clientHeight;
  const c0 = Math.floor(ox / cw) - 1, c1 = Math.floor((ox + W) / cw) + 1;
  const r0 = Math.floor(oy / ch) - 1, r1 = Math.floor((oy + H) / ch) + 1;
  for (const [k, el] of cells) {
    if (el._c < c0 || el._c > c1 || el._r < r0 || el._r > r1) { el.remove(); pool.push(el); cells.delete(k); }
  }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const k = c + ',' + r;
    if (cells.has(k)) continue;
    const tile = tileAt(c, r), el = pool.pop() || makeCell();
    if (el._key !== tile.key) { el.innerHTML = tile.html; el._key = tile.key; }
    el._c = c; el._r = r;
    el.style.transform = `translate(${c * cw}px,${r * ch}px)`;
    world.appendChild(el);
    cells.set(k, el);
  }
  world.style.transform = `translate3d(${-ox}px,${-oy}px,0)`;
}

const drifting = () => !full && !drag && onScreen && !reduced.matches && !document.hidden; // the preview's slow drift
const gliding = () => Math.abs(vx) + Math.abs(vy) > 1;
function schedule() { if (!raf && (onScreen || full) && (drag || gliding() || drifting())) raf = requestAnimationFrame(tick); }
function tick(now) {
  raf = 0;
  const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
  last = now;
  if (!drag) {
    if (gliding()) {
      ox += vx * dt; oy += vy * dt;
      const k = Math.exp(-dt * 3.4); vx *= k; vy *= k;
      if (!gliding()) vx = vy = 0;
    } else if (drifting()) { ox += DRIFT_X * dt; oy += DRIFT_Y * dt; }
  }
  layout();
  if (drag || gliding() || drifting()) raf = requestAnimationFrame(tick); else last = 0;
}

/* ---------------- drag, glide, wheel, keys: full screen only ---------------- */
// The window is inert unless it's full screen with no project over it, so its own listeners need no such checks.
view.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('.cv-bar, .cv-close, .cv-list')) return;
  const now = performance.now();
  drag = {id: e.pointerId, x: e.clientX, y: e.clientY, ox, oy, moved: false, lx: e.clientX, ly: e.clientY, lt: now};
  vx = vy = 0;
});
view.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved) {
    if (dx * dx + dy * dy < 36) return;
    drag.moved = true;
    view.setPointerCapture(e.pointerId);
    view.classList.add('grabbing');
  }
  ox = drag.ox - dx;
  oy = drag.oy - dy;
  const now = performance.now(), dt = (now - drag.lt) / 1000;
  if (dt > 0) {
    vx = vx * .5 - (e.clientX - drag.lx) / dt * .5;
    vy = vy * .5 - (e.clientY - drag.ly) / dt * .5;
  }
  drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
  layout();
});
function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.moved) {
    suppress = true; setTimeout(() => { suppress = false; }, 60); // the click that ends a drag must not open a tile
    if (cancelled || reduced.matches || performance.now() - drag.lt > 90) vx = vy = 0;
    const max = 3200, speed = Math.hypot(vx, vy);
    if (speed > max) { vx *= max / speed; vy *= max / speed; }
  } else vx = vy = 0;
  view.classList.remove('grabbing');
  drag = null;
  schedule();
}
view.addEventListener('pointerup', e => endDrag(e, false));
view.addEventListener('pointercancel', e => endDrag(e, true));
view.addEventListener('click', e => { if (suppress) { e.preventDefault(); e.stopPropagation(); suppress = false; } }, true);
view.addEventListener('dragstart', e => e.preventDefault());
// A tile or list entry opens its project in the popup. Modified clicks (new tab, etc.) keep the link's default.
view.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-project]');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openProject(a.dataset.project, a);
});

view.addEventListener('wheel', e => {
  if (listMode) return;
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1;
  let dx = e.deltaX * unit, dy = e.deltaY * unit;
  if (e.shiftKey && !dx) { dx = dy; dy = 0; }
  e.preventDefault();
  ox += dx; oy += dy; vx = vy = 0;
  layout();
}, {passive: false});

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (popId !== null) {               // a project is open: its page gets first say over keys,
    if (popKeys && popKeys(e)) return;
    // then Esc closes it, Tab stays inside it,
    if (e.key === 'Escape') { e.preventDefault(); requestClosePopup(); }
    else if (e.key === 'Tab') trapIn(popFrame, e);
    else if (coverIndex !== -1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      stepCover(e.key === 'ArrowLeft' ? -1 : 1);
    }
    return;                           // and arrows, space and page keys scroll it natively
  }
  if (!full) return;
  if (e.key === 'Escape') { e.preventDefault(); requestClose(); return; }
  if (e.key === 'Tab') { trapIn(win, e); return; }
  const inList = listMode || (e.target.closest && e.target.closest('.cv-list'));
  const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
  if (!d || inList) return;
  e.preventDefault();
  if (reduced.matches) { ox += d[0] * cw; oy += d[1] * ch; layout(); }
  else { vx += d[0] * cw * 3.4; vy += d[1] * ch * 3.4; schedule(); }
});
function trapIn(root, e) {
  const f = [...root.querySelectorAll('button, a[href]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null && !el.closest('[inert]'));
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
}

/* ---------------- filters and list view ---------------- */
function renderList() {
  const showing = listMode && full; // the list is a full-screen view; the preview always shows the grid
  const ps = PROJECTS.filter(p => filter === 'all' || p.group === filter);
  list.innerHTML = `<ul>${ps.map(p => `<li><a href="${href(p)}" data-project="${p.id}"${showing ? '' : ' tabindex="-1"'}>`
    + `<span class="thumb" aria-hidden="true">${artOf(p)[0]()}</span><span><b>${esc(p.title)}</b>${featuredLabel(p)}<br><small>${byline(p)}</small></span>`
    + `<span class="arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul>`;
  list.classList.toggle('sr', !showing);
  win.classList.toggle('listing', showing);
}
function setFilter(f) {
  if (f === filter) return;
  filter = f;
  items = f === 'all' ? TILES : TILES.filter(tl => tl.p.group === f);
  step = stepFor(items.length);
  // Centre the selected group's first covers, keeping the Featured label below the header.
  if (f !== 'all') {
    const n = PROJECTS.filter(p => p.group === f).length, W = view.clientWidth;
    const cols = W >= n * cw ? n : n % 3 === 0 && W >= 3 * cw ? 3 : 2;
    if (cols < n) step = cols;
    ox = cols / 2 * cw - W / 2;
    oy = Math.ceil(n / cols) / 2 * ch - view.clientHeight / 2;
    if (f === 'projects') oy = Math.min(oy, -84);
    vx = vy = 0;
  }
  clearCells(); layout(); renderList();
  win.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
  if (!reduced.matches && !listMode) world.animate([{opacity: 0}, {opacity: 1}], {duration: 480, easing: EASE_OUT});
}
function setView(v) {
  listMode = v === 'list';
  win.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  renderList();
  schedule();
}
win.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
win.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

/* ---------------- Go, or a click on the preview: open the canvas full screen ---------------- */
const insetOf = r => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 18px)`;
let closing = null; // the close animation, while it runs
// The window takes no input while it's a preview, while it shrinks back, or while a project covers it.
// As a resting preview, the whole window is one target instead: a click on it opens the canvas (see below).
function updateInert() {
  win.inert = !full || !!closing || popId !== null;
  slot.classList.toggle('openable', !full);
}
function openFull(animate) {
  if (closing) { const a = closing; closing = null; a.cancel(); updateInert(); closeBtn.focus({preventScroll: true}); return; } // reopened mid-close
  if (full) return;
  const before = view.getBoundingClientRect();
  const root = document.documentElement;
  root.style.setProperty('--sbw', (innerWidth - root.clientWidth) + 'px'); // keep the page from shifting when its scrollbar goes
  full = true;
  win.classList.add('full');
  root.classList.add('lock');
  updateInert();
  const after = view.getBoundingClientRect();
  if (before.bottom > 0 && before.top < innerHeight) {
    ox += after.left - before.left;  // keep every tile exactly where it was on screen
    oy += after.top - before.top;
  }
  vx = vy = 0;
  layout();
  renderList();
  if (animate && !reduced.matches) {
    win.animate([{clipPath: insetOf(slot.getBoundingClientRect())}, {clipPath: 'inset(0px 0px 0px 0px round 0px)'}],
      {duration: 720, easing: EASE_MOVE});
  }
  closeBtn.focus({preventScroll: true});
}
// Behind the full-screen canvas, put the page at "See my work", so closing shrinks the canvas back into its window.
function revealSection() {
  const r = slot.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) return;
  section.scrollIntoView({behavior: 'instant'}); // Position the preview before the canvas opens or closes.
}
function closeFull(animate) {
  if (!full || closing) return;
  closePopup(false); // a project never outlives the canvas it was opened from
  revealSection();
  const finish = () => {
    const before = view.getBoundingClientRect();
    win.classList.remove('full');
    document.documentElement.classList.remove('lock');
    full = false;
    updateInert();
    renderList();
    const after = view.getBoundingClientRect();
    if (after.bottom > 0 && after.top < innerHeight) {
      ox += after.left - before.left;
      oy += after.top - before.top;
    }
    vx = vy = 0;
    layout(); schedule();
    go.focus({preventScroll: true});
  };
  if (animate && !reduced.matches) {
    const a = win.animate([{clipPath: 'inset(0px 0px 0px 0px round 0px)'}, {clipPath: insetOf(slot.getBoundingClientRect())}],
      {duration: 540, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards'});
    closing = a;
    updateInert();
    const end = () => { if (closing !== a) return; closing = null; finish(); a.cancel(); };
    a.onfinish = end;
    setTimeout(end, 660); // in case animation frames stall (a background tab, a busy page)
  } else finish();
}
function requestClose() {
  if (pushed) { history.back(); return; }  // popstate below does the closing
  history.replaceState(null, '', location.pathname + location.search);
  closeFull(true);
}
function enterCanvas() {
  if (full && !closing) return;
  history.pushState({work: true}, '', '#work');
  pushed = true;
  openFull(true);
}
go.addEventListener('click', e => { e.preventDefault(); enterCanvas(); });
// The preview is inert, so a click on it lands on the slot itself. Clicks inside the open canvas bubble up here
// as well (their target is inside the window), and the shrinking window ignores clicks: neither opens anything.
slot.addEventListener('click', e => { if (e.target === slot && !full) enterCanvas(); });
closeBtn.addEventListener('click', requestClose);

/* ---------------- a project, in a popup over the blurred canvas ---------------- */
const pop = document.getElementById('pop');
const popFrame = pop.querySelector('.pop-frame');
const popScrim = pop.querySelector('.pop-scrim');
const popScroll = document.getElementById('pop-scroll');
const popBody = document.getElementById('pop-body');
const popClose = document.getElementById('pop-close');
let popId = null, popPushed = false, popOpener = null, popClosing = null, popKeys = null;
const byId = id => PROJECTS.find(p => p.id === id);
const hashProject = () => { const m = /^#work\/([a-z0-9-]+)$/.exec(location.hash); return m && byId(m[1]) ? m[1] : null; };

// Project pages. projects/<id>.js calls registerProject({id, html, styles, init}); it's a script rather than an HTML
// file so the site also works opened straight from disk. A page with styles opens once its stylesheet has loaded.
// init(article), if given, runs each time the page opens. It may return a key handler that sees key presses
// first and returns true for the ones it used (Esc included).
// Pointing at or focusing a tile starts the load early, so the page is usually there by the time it's clicked.
const PAGES = {}, pageLoads = {};
window.registerProject = page => { PAGES[page.id] = page; };
function loadPage(p) {
  if (!p || !p.page) return Promise.resolve(null);
  return pageLoads[p.id] || (pageLoads[p.id] = new Promise(resolve => {
    const script = document.createElement('script');
    script.src = `projects/${p.id}.js`;
    script.onerror = () => resolve(null); // a missing page falls back to the sample write-up
    script.onload = () => {
      const page = PAGES[p.id] || null;
      if (!page || !page.styles) { resolve(page); return; }
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = page.styles;
      link.onload = link.onerror = () => resolve(page);
      document.head.append(link);
    };
    document.head.append(script);
  }));
}
const preloadPage = e => { const a = e.target.closest && e.target.closest('a[data-project]'); if (a) loadPage(byId(a.dataset.project)); };
view.addEventListener('pointerover', preloadPage);
view.addEventListener('focusin', preloadPage);

// Placeholder write-ups, shaped by the kind of work. The guidance doubles as sample text.
const WRITE_UP = {
  'Case study': {
    meta: [['Role', 'Lead designer'], ['Timeline', '10 weeks'], ['Team', 'PM, two engineers'], ['Focus', 'Research, UX, UI']],
    parts: [
      ['The problem', ['Set the scene in two or three sentences: who this was for, what wasn’t working for them, and how you found out. Keep it concrete enough that a stranger could picture the moment it went wrong.']],
      ['What I did', ['Walk through the turns the work took: what you tried first, what it taught you, and the decision that changed direction. Each turn deserves an image that shows it, with a caption that says what to look at.',
        'If there was a hard trade-off, name it here, along with what you gave up and why it was worth it.']],
      ['What changed', ['Close with the result, in numbers if you have them and in people’s own words if you don’t. A line on what you’d do differently next time shows how you think.']]
    ]
  }
};
function sampleProjectHTML(p) {
  const w = WRITE_UP[p.kind] || WRITE_UP['Case study'];
  const art = v => artOf(p)[v] ? `<div class="pj-img pj-dark">${artOf(p)[v]()}</div>` : ph(v ? '4/5' : '16/10');
  const ph =(ratio, cls = '') => `<div class="pj-img pj-ph${cls}" style="aspect-ratio:${ratio}"><span>Image placeholder · ${ratio.replace('/', ':')}</span></div>`;
  const part = ([title, paras]) => `<section><h3>${title}</h3>${paras.map(x => `<p>${x}</p>`).join('')}</section>`;
  const [a, b, c] = w.parts;
  return `<header>
      <span class="pj-tag">Placeholder content</span>
      <p class="pj-eyebrow">${esc(byline(p))}</p>
      <h2 id="pop-title">${esc(p.title)}</h2>
      <p class="pj-lede">A one-line summary goes here: ${p.kind === 'Case study' ? 'what changed, and for whom' : 'what this is, and why it exists'}.</p>
    </header>
    <dl class="pj-meta">${w.meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v === 'YEAR' ? p.year : v}</dd></div>`).join('')}</dl>
    <figure class="pj-fig">${art(0)}<figcaption>Cover image: the strongest single picture of the work.</figcaption></figure>
    ${part(a)}
    <figure class="pj-fig"><div class="pj-two">${art(1)}${ph('4/5')}</div><figcaption>Two images side by side: a before and after, or two states of one thing.</figcaption></figure>
    ${part(b)}
    <figure class="pj-fig">${ph('16/9')}<figcaption>A wide image: a flow, a spread, or the work where it lives.</figcaption></figure>
    ${part(c)}
    <figure class="pj-fig"><div class="pj-three">${ph('1/1', ' pj-small')}${ph('1/1', ' pj-small')}${ph('1/1', ' pj-small')}</div><figcaption>Details, close-ups or outtakes.</figcaption></figure>`;
}

// Keep the collection in place behind the cover. Browsing within the viewer
// replaces its history entry so Back returns to the original game or record.
let coverIndex = -1, coverOpener = null;
function buildLibrary({type, folder, items}) {
  const covers = popBody.querySelector('[data-covers]');
  covers.innerHTML = items.map(({id, title, artist}) => {
    const src = `assets/${folder}/${id}.jpg`;
    if (type === 'album') {
      return `<button type="button" class="record" data-album="${id}">
        <span class="sleeve"><img src="${src}" loading="lazy" decoding="async" alt=""></span>
        <b>${esc(title)}</b><span class="record-artist">${esc(artist)}</span>
      </button>`;
    }
    return `<button type="button" class="game-box" data-game="${id}" title="${esc(title)}">
      <span class="game-case"><img src="${src}" loading="lazy" decoding="async" alt="${esc(title)}"></span>
    </button>`;
  }).join('');
  covers.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    coverOpener = button;
    history.pushState({...history.state, cover: button.dataset[type]}, '');
    syncCover();
  });

  popBody.append(document.getElementById('cover-viewer').content.cloneNode(true));
  const viewer = popBody.querySelector('.cover-viewer');
  viewer.querySelectorAll('[data-step]').forEach(button => {
    const direction = button.dataset.step === '1' ? 'Next' : 'Previous';
    button.setAttribute('aria-label', direction + ' ' + type);
  });
  viewer.addEventListener('click', e => {
    const button = e.target.closest('[data-step]');
    if (button) stepCover(Number(button.dataset.step));
    else if (e.target === viewer) requestClosePopup();
  });
}
function stepCover(step) {
  const {items} = LIBRARIES[popId];
  const next = (coverIndex + step + items.length) % items.length;
  history.replaceState({...history.state, cover: items[next].id}, '');
  syncCover();
}
function syncCover() {
  const {items, folder} = LIBRARIES[popId];
  const viewer = popBody.querySelector('.cover-viewer');
  const collection = popBody.querySelector('.collection');
  coverIndex = items.findIndex(item => item.id === history.state?.cover);
  const showing = coverIndex !== -1;
  const opening = showing && viewer.hidden;
  viewer.hidden = !showing;
  collection.inert = showing;
  popFrame.setAttribute('aria-labelledby', showing ? 'cover-title' : 'pop-title');
  if (!showing) {
    popClose.setAttribute('aria-label', 'Close collection');
    coverOpener?.focus({preventScroll: true});
    coverOpener = null;
    return;
  }
  const {id, title, artist, year, edition, description} = items[coverIndex];
  const img = viewer.querySelector('.cover-art');
  img.src = `assets/${folder}/${id}.jpg`;
  img.alt = title + ' cover art';
  viewer.querySelector('#cover-title').textContent = edition ? `${title} (${edition})` : title;
  viewer.querySelector('.cover-meta').textContent = [artist, year].filter(Boolean).join(' · ');
  viewer.querySelector('.cover-description').textContent = description || '';
  viewer.style.setProperty('--cover', `url("${img.src}")`);
  if (opening) {
    popClose.setAttribute('aria-label', 'Back to ' + byId(popId).title.toLowerCase());
    popClose.focus({preventScroll: true});
  }
}

function openProject(id, opener) {
  history.pushState({work: true, project: id}, '', '#work/' + id);
  popPushed = true;
  popOpener = opener || null;
  openPopup(id, true);
}
// The page may still be loading; a later open or a close in the meantime cancels this one.
let popRequest = 0;
function openPopup(id, animate) {
  const p = byId(id);
  if (!p) return;
  const request = ++popRequest;
  loadPage(p).then(page => { if (request === popRequest) showPopup(p, page, animate); });
}
function showPopup(p, page, animate) {
  const id = p.id;
  if (popClosing) { popClosing.forEach(a => a.cancel()); popClosing = null; }
  popId = id;
  popBody.innerHTML = page ? page.html : sampleProjectHTML(p);
  popKeys = page && page.init ? page.init(popBody.firstElementChild) || null : null;
  popClose.setAttribute('aria-label', p.group === 'fun-stuff' ? 'Close collection' : 'Close project');
  popFrame.setAttribute('aria-labelledby', 'pop-title');
  if (LIBRARIES[id]) buildLibrary(LIBRARIES[id]);
  pop.hidden = false;
  popScroll.scrollTop = 0;
  updateInert();
  if (animate && !reduced.matches) {
    popScrim.animate([{opacity: 0}, {opacity: 1}], {duration: 420, easing: EASE_OUT});
    popFrame.animate([{opacity: 0, transform: 'translateY(48px) scale(.965)'}, {opacity: 1, transform: 'none'}],
      {duration: 680, easing: EASE_OUT});
  }
  // js/motion.js animates the project's title and opening lines
  document.dispatchEvent(new CustomEvent('project-open', {detail: {body: popBody, animate: !!animate}}));
  popScroll.focus({preventScroll: true}); // so arrow keys and space scroll the project straight away
  if (LIBRARIES[id]) syncCover();
}
function closePopup(animate) {
  popRequest++; // drop a page still loading
  if (popId === null) return;
  coverIndex = -1;
  coverOpener = null;
  popId = null;
  popKeys = null;
  const finish = () => {
    popClosing = null;
    pop.hidden = true;
    popBody.innerHTML = '';
    updateInert();
    const back = popOpener && popOpener.isConnected ? popOpener : closeBtn;
    popOpener = null;
    if (full && !closing) back.focus({preventScroll: true});
  };
  if (animate && !reduced.matches) {
    const anims = [
      popScrim.animate([{opacity: 1}, {opacity: 0}], {duration: 280, easing: EASE_IN, fill: 'forwards'}),
      popFrame.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(24px) scale(.98)'}],
        {duration: 260, easing: EASE_IN, fill: 'forwards'})
    ];
    popClosing = anims;
    const end = () => { if (popClosing !== anims) return; finish(); anims.forEach(a => a.cancel()); };
    anims[1].onfinish = end;
    setTimeout(end, 360); // in case animation frames stall
  } else finish();
}
function requestClosePopup() {
  if (coverIndex !== -1 || popPushed) { history.back(); return; }  // popstate below does the closing
  history.replaceState(null, '', '#work');
  closePopup(true);
}
popScrim.addEventListener('click', requestClosePopup);
popClose.addEventListener('click', requestClosePopup);

// Back and forward move between the homescreen, the canvas (#work) and a project (#work/<id>).
addEventListener('popstate', () => {
  const pid = hashProject();
  if (pid || location.hash === '#work') {
    if (!pid) pushed = !!(history.state && history.state.work);
    openFull(true);
    if (pid) {
      popPushed = !!(history.state && history.state.project);
      if (popId !== pid) { closePopup(false); openPopup(pid, true); }
      else if (LIBRARIES[pid]) syncCover();
    } else { popPushed = false; closePopup(true); }
  } else {
    pushed = false; popPushed = false;
    closePopup(false);
    closeFull(true);
  }
});

/* ---------------- start ---------------- */
readSize();
// Start with a complete row of illustrations and room for the Featured label.
ox = (Math.max(2, Math.round(view.clientWidth / cw)) * cw - view.clientWidth) / 2;
oy = Math.min(-16, (Math.max(1, Math.round(view.clientHeight / ch)) * ch - view.clientHeight) / 2);
layout();
renderList();
updateInert();
new ResizeObserver(() => { readSize(); layout(); }).observe(view);
new IntersectionObserver(entries => {
  onScreen = entries[entries.length - 1].isIntersecting;
  if (onScreen) { last = 0; schedule(); }
}, {rootMargin: '120px'}).observe(win);
document.addEventListener('visibilitychange', () => { last = 0; schedule(); });
if (reduced.addEventListener) reduced.addEventListener('change', schedule);
const startProject = hashProject();
if (location.hash === '#work' || startProject) {   // arriving on the canvas, or straight onto a project
  revealSection();
  openFull(false);
  if (startProject) openPopup(startProject, false);
  // page loading can take focus back; hand it to the canvas or the project once loading settles
  addEventListener('load', () => setTimeout(() => {
    if (!full || (document.activeElement && document.activeElement !== document.body)) return;
    (popId !== null ? popScroll : closeBtn).focus({preventScroll: true});
  }, 0));
}
})();
