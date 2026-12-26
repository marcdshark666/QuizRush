/* Quiz Rush – egna animerade ikoner (Marc 2026-12-02, genomgång 2026-12-25).
 * Ersätter telefonens emojis i sidans text med egna SVG-figurer i djungelstil.
 * Emojitecknet ligger kvar dolt i en skärmläsartext, så textContent/startsWith-logik
 * i index.html fungerar som förut. Ingen extern resurs, inget nätverk.
 * Rör aldrig: textfält, <option>, <title>, redigerbara fält, spelarens eget material
 * (.qr-egen, frågor och svar, biblioteksrubriker m.m.) – det visas som det är skrivet.
 * Av: lägg ?emoji=1 i adressen (visar telefonens emojis igen). */
(function () {
  'use strict';
  if (/[?&]emoji=1\b/.test(location.search)) return;

  var O = '#18261c'; // kontur
  var S = ' stroke="' + O + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  var L = '#eaf6ee'; // ljus linje för figurer utan fyllning (syns på mörk bakgrund)
  // Egna attribut (x) först: HTML-tolken behåller första förekomsten, så x vinner över standarden.
  function st(f) { return ' stroke="' + (f ? O : L) + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'; }
  function p(d, f, x) { return '<path d="' + d + '"' + (x || '') + ' fill="' + (f || 'none') + '"' + st(f) + '/>'; }
  function c(cx, cy, r, f, x) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (x || '') + ' fill="' + (f || 'none') + '"' + st(f) + '/>'; }
  function g(cls, inner) { return '<g class="' + cls + '">' + inner + '</g>'; }
  // Pil/streck med mörk kant runt en färgad linje (syns både på ljus och mörk botten).
  function pk(d, col, w) { return p(d, '', ' stroke="' + O + '" stroke-width="' + (w + 2.6) + '"') + p(d, '', ' stroke="' + col + '" stroke-width="' + w + '"'); }
  var DOT = ' stroke-width="0"';
  var SKIN = '#ffcf9e';
  var KROPP = 'M5 30a11 8 0 0 1 22 0z';
  function ogon(y) { return c(13.4, y, 0.9, O, DOT) + c(18.6, y, 0.9, O, DOT); }

  // Varje figur: [animation, svg-innehåll i viewBox 0 0 32 32]
  var F = {
    bolt: ['flick', p('M18 2 6 18h8l-2 12 14-17h-8l3-11z', '#ffd21f')],
    coin: ['spin', c(16, 16, 12, '#ffc93c') + c(16, 16, 8, '#ffe28a') + p('M16 11v10M13 13.5h5M13 18.5h5', '', ' stroke="#9a6a00" stroke-width="1.6"')],
    check: ['pop', c(16, 16, 13, '#3cd47a') + p('M9 16.5l5 5 9-11', '', ' stroke="#fff" stroke-width="3.2"')],
    cross: ['pop', c(16, 16, 13, '#ef4d4d') + p('M11 11l10 10M21 11 11 21', '', ' stroke="#fff" stroke-width="3.2"')],
    lock: ['wig', p('M10 14v-4a6 6 0 0 1 12 0v4', '') + '<rect x="6" y="14" width="20" height="15" rx="4" fill="#ffb12e"' + S + '/>' + c(16, 21, 2.2, O)],
    key: ['wig', c(10, 16, 6, '#ffc93c') + p('M16 16h13M24 16v4M28 16v3', '')],
    warn: ['flick', p('M16 3 30 28H2z', '#ffd21f') + p('M16 12v7M16 23.5v.5', '', ' stroke="' + O + '" stroke-width="3"')],
    up: ['bob', '<rect x="5" y="15" width="22" height="13" rx="3" fill="#7ad3ff"' + S + '/>' + pk('M16 20V5M10 10l6-6 6 6', '#fff', 2.6)],
    down: ['bob', '<rect x="5" y="15" width="22" height="13" rx="3" fill="#7ad3ff"' + S + '/>' + pk('M16 3v16M10 13l6 6 6-6', '#fff', 2.6)],
    link: ['wig', p('M13 19l6-6', '', ' stroke-width="2.6"') + p('M14 9l3-3a5 5 0 0 1 7 7l-3 3', '', ' stroke="#2f9dde" stroke-width="3.4"') + p('M18 23l-3 3a5 5 0 0 1-7-7l3-3', '', ' stroke="#2f9dde" stroke-width="3.4"')],
    target: ['pulse', c(16, 16, 13, '#ef4d4d') + c(16, 16, 8.5, '#fff') + c(16, 16, 4, '#ef4d4d')],
    heart: ['beat', p('M16 28S3 20 3 11a6.5 6.5 0 0 1 13-2 6.5 6.5 0 0 1 13 2c0 9-13 17-13 17z', '#ff4d6d') + p('M8 10a3 3 0 0 1 3-3', '', ' stroke="#fff"')],
    snow: ['spinslow', p('M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13M13 5l3 3 3-3M13 27l3-3 3 3', '', ' stroke="#58c4ff" stroke-width="2.6"') + c(16, 16, 3, '#dff4ff')],
    compass: ['pulse', c(16, 16, 13, '#f3ecd6') + g('qa-nal', p('M16 6l3.5 10L16 26l-3.5-10z', '#ef4d4d') + p('M16 16l3.5 0L16 26l-3.5-10z', '#8aa0a8', ' stroke-width="1.2"')) + c(16, 16, 1.6, O)],
    star: ['tw', p('M16 2.5l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.3L16 23.6l-8.4 4.5 1.8-9.3-6.9-6.5 9.4-1.2z', '#ffd21f') + p('M12 11.5l2-.3', '', ' stroke="#fff"')],
    trophy: ['bob', p('M9 4h14v7a7 7 0 0 1-14 0z', '#ffc93c') + p('M9 7H4a5 5 0 0 0 6 6M23 7h5a5 5 0 0 1-6 6', '') + p('M16 18v5M10 28h12l-2-5h-8z', '#c98a1a')],
    crown: ['bob', p('M4 24 3 9l7 6 6-10 6 10 7-6-1 15z', '#ffc93c') + c(16, 5, 1.6, '#ff4d6d')],
    party: ['tw', p('M4 28l6-17 11 11z', '#ff8a3d') + p('M17 7l2-4M23 12l5-2M21 5l3-1M25 18l3 1', '', ' stroke="#3cd47a"') + c(14, 5, 1.3, '#ffd21f')],
    runner: ['run', c(19, 6, 3.6, SKIN) + p('M18 10l-4 9', '', ' stroke-width="3.4" stroke="#2f9d5c"') + g('qa-ben', p('M14 19l-5 4-2 5M14 19l6 3 1 6', '', ' stroke-width="3"')) + g('qa-arm', p('M17 12l-6 2M17 12l6 4', '', ' stroke-width="2.6"'))],
    person: ['bob', c(16, 10, 6, SKIN) + p('M5 29a11 9 0 0 1 22 0z', '#2f9d5c')],
    explorer: ['bob', p(KROPP, '#2f9d5c') + c(16, 16, 6, SKIN) + ogon(18) + p('M3 14h26', '', ' stroke="#a8662d" stroke-width="3.4"') + p('M9 14c0-7 3-10 7-10s7 3 7 10z', '#c98a3a') + p('M9.5 11.5h13', '', ' stroke="#6b3f14" stroke-width="1.8"')],
    karate: ['bob', p('M5 30a11 9 0 0 1 22 0z', '#fff') + c(16, 14, 6, SKIN) + ogon(16) + p('M10.2 11.8h11.6', '', ' stroke="#ef4d4d" stroke-width="3.2"') + p('M21.8 11.8l5 2.6M21.8 11.8l4.4-3', '', ' stroke="#ef4d4d" stroke-width="2"') + p('M12 22l4 5 4-5', '', ' stroke="' + O + '" stroke-width="1.6"') + p('M7.5 27h17', '', ' stroke="' + O + '" stroke-width="3"')],
    hardhat: ['bob', p(KROPP, '#ff8a3d') + p('M12 24v6M20 24v6', '', ' stroke="#eaf6ee" stroke-width="2"') + c(16, 16, 6, SKIN) + ogon(18) + p('M9.5 14.5a6.5 7.5 0 0 1 13 0z', '#ffd21f') + p('M7 14.5h18', '', ' stroke="#e0a800" stroke-width="3.4"') + p('M16 7.4v6.6', '', ' stroke="' + O + '" stroke-width="1.6"')],
    diver: ['bob', p(KROPP, '#2a3b44') + c(16, 15, 6.5, SKIN) + p('M9.5 15H5.5M22.5 15h4', '', ' stroke="' + O + '" stroke-width="2.4"') + '<rect x="9.5" y="11.5" width="13" height="7" rx="3.5" fill="#58c4ff"' + S + '/>' + p('M25.5 14V4.5h3.5', '', ' stroke="#ff8a3d" stroke-width="2.6"')],
    gorilla: ['bob', c(4.6, 17, 2.8, '#4b535a') + c(27.4, 17, 2.8, '#4b535a') + p('M4.5 15a11.5 10 0 0 1 23 0v8a6 6 0 0 1-6 6h-11a6 6 0 0 1-6-6z', '#4b535a') + c(16, 19.5, 7.2, '#b78f6a', ' stroke-width="1.4"') + c(12.8, 17, 1.3, '#fff', DOT) + c(19.2, 17, 1.3, '#fff', DOT) + c(12.8, 17.2, .7, O, DOT) + c(19.2, 17.2, .7, O, DOT) + p('M9.5 14.2h5M17.5 14.2h5', '', ' stroke="' + O + '" stroke-width="2.2"') + c(14.3, 21.4, .9, O, DOT) + c(17.7, 21.4, .9, O, DOT) + p('M13 24.6q3 1.6 6 0', '', ' stroke="' + O + '" stroke-width="1.4"')],
    creature: ['bob', p('M4 22a12 12 0 0 1 24 0c0 4-4 6-12 6S4 26 4 22z', '#6fcf4f') + c(11.5, 17, 3, '#fff') + c(20.5, 17, 3, '#fff') + c(12, 17.5, 1.2, O) + c(21, 17.5, 1.2, O) + p('M7 12 5 6l6 4M25 12l2-6-6 4', '#6fcf4f')],
    snake: ['sway', pk('M6 27c-3-6 5-6 9-9s-1-8 5-10', '#3cbf5c', 5.4) + '<ellipse cx="22.5" cy="7.5" rx="5.3" ry="4.2" fill="#3cbf5c"' + S + '/>' + c(23.5, 6, 1.3, '#fff', DOT) + c(23.9, 6, .6, O, DOT) + p('M27.6 8.4l3 .8M30.6 9.2l1-1M30.6 9.2l1 1.4', '', ' stroke="#ef4d4d" stroke-width="1.3"')],
    dragon: ['flick', p('M16 29c-7 0-11-5-11-11 0-4 2-7 4-9L7 3l6 3h6l6-3-2 6c2 2 4 5 4 9 0 6-4 11-11 11z', '#6fcf4f') + p('M12.5 6.5 16 2l3.5 4.5', '#ff8a3d', ' stroke-width="1.6"') + p('M8.6 15.4l5 1.6-.6 2.4z', '#ffd21f', ' stroke-width="1.3"') + p('M23.4 15.4l-5 1.6.6 2.4z', '#ffd21f', ' stroke-width="1.3"') + c(13.6, 23, 1, O, DOT) + c(18.4, 23, 1, O, DOT) + p('M11.6 27l1.3-2.8 1.3 2.8M17.8 27l1.3-2.8 1.3 2.8', '#fff', ' stroke-width="1.2"')],
    whale: ['sway', g('qa-bubbla', p('M12 9.5c0-3-1-4-3-6M12 9.5c0-3 1-4 3-6', '', ' stroke="#58c4ff" stroke-width="2"')) + p('M2 22c0-7 6-11 14-11 6 0 9 3 10 6l5-5v11l-5-4c-1 4-5 8-12 8H8c-4 0-6-2-6-5z', '#4a90e2') + p('M5 25c3 2 9 3 15 1', '', ' stroke="#dff4ff" stroke-width="2.4"') + c(9.5, 18.2, 1.3, O, DOT)],
    leaf: ['sway', p('M6 27C6 13 14 5 27 5c0 13-8 21-21 22z', '#3cbf5c') + p('M6 27 20 12', '', ' stroke-width="1.8"')],
    globe: ['spinslow', c(16, 16, 13, '#4fb6ff') + p('M8 9c4 1 5 4 3 7s1 6 4 6M20 4c-1 3 1 5 4 5s3 4 1 6c-2 3 0 6 3 6', '#5fd16b', ' stroke-width="1.6"')],
    chart: ['grow', '<rect x="4" y="18" width="6" height="10" rx="1.5" fill="#58c4ff"' + S + ' class="qa-b1"/><rect x="13" y="11" width="6" height="17" rx="1.5" fill="#3cd47a"' + S + ' class="qa-b2"/><rect x="22" y="5" width="6" height="23" rx="1.5" fill="#ffc93c"' + S + ' class="qa-b3"/>'],
    pad: ['wig', p('M6 10h20a5 5 0 0 1 5 5l-1 8a4 4 0 0 1-7 2l-3-4h-8l-3 4a4 4 0 0 1-7-2l-1-8a5 5 0 0 1 5-5z', '#8a6cff') + p('M9 16h5M11.5 13.5v5', '', ' stroke="#fff" stroke-width="2.2"') + c(21, 15, 1.4, '#ffd21f') + c(24, 18, 1.4, '#ff4d6d')],
    book: ['flip', p('M16 7C12 4 7 4 3 5v21c4-1 9-1 13 2 4-3 9-3 13-2V5c-4-1-9-1-13 2z', '#fff3d6') + p('M16 7v21', '', ' stroke="' + O + '"') + p('M6 10h6M6 14h6M20 10h6M20 14h6', '', ' stroke="#8a6a3a" stroke-width="1.4"')],
    page: ['bob', p('M7 3h13l6 6v20H7z', '#fff') + p('M20 3v6h6', '#e4eef0') + p('M11 14h11M11 18h11M11 22h7', '', ' stroke-width="1.6" stroke="#2f9d5c"')],
    pen: ['wig', p('M5 27l2-7L22 5l5 5-15 15z', '#ffc93c') + p('M19 8l5 5', '', ' stroke="' + O + '"')],
    speaker: ['beat', p('M4 12h6l7-6v20l-7-6H4z', '#58c4ff') + g('qa-vag', p('M21 11a6 6 0 0 1 0 10M24 7a11 11 0 0 1 0 18', '', ' stroke-width="2.4"'))],
    mute: ['wig', p('M4 12h6l7-6v20l-7-6H4z', '#9fb0b6') + p('M21 12l7 8M28 12l-7 8', '', ' stroke="#ef4d4d" stroke-width="2.6"')],
    note: ['bob', p('M12 24V6l14-3v18', '', ' stroke-width="2.4"') + c(8.5, 24, 3.8, '#ff8a3d') + c(22.5, 21, 3.8, '#ff8a3d')],
    bell: ['wig', p('M6 23c2-2 3-4 3-9a7 7 0 0 1 14 0c0 5 1 7 3 9z', '#ffc93c') + c(16, 26, 2.4, '#c98a1a')],
    skull: ['wig', p('M5 15a11 11 0 0 1 22 0c0 4-2 6-4 7v5H9v-5c-2-1-4-3-4-7z', '#f3f0e6') + c(11.5, 15, 2.8, O) + c(20.5, 15, 2.8, O) + p('M13 27v-3M16 27v-3M19 27v-3', '', ' stroke="' + O + '" stroke-width="1.4"')],
    flask: ['bub', p('M12 3h8M13 3v9L5 26a2 2 0 0 0 2 3h18a2 2 0 0 0 2-3l-8-14V3', '#dff4ff') + p('M8.5 21h15l2.8 5.2a1.4 1.4 0 0 1-1.3 2H7a1.4 1.4 0 0 1-1.3-2z', '#3cd47a', ' stroke-width="1.2"') + g('qa-bubbla', c(14, 17, 1.4, '#3cd47a', ' stroke-width="1"') + c(18, 13, 1.1, '#3cd47a', ' stroke-width="1"'))],
    atom: ['spinslow', '<ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="#8a6cff"' + S + '/><ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="#2f9dde"' + S + ' transform="rotate(60 16 16)"/><ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="#3cd47a"' + S + ' transform="rotate(-60 16 16)"/>' + c(16, 16, 2.6, '#ff4d6d')],
    gear: ['spin2', p('M14 3h4l1 4 3 1.4 3.6-2.2 2.8 2.8L26.2 12l1.4 3 4 1v0l-4 1-1.4 3 2.2 3.6-2.8 2.8-3.6-2.2-3 1.4-1 4h-4l-1-4-3-1.4-3.6 2.2-2.8-2.8L5.8 20l-1.4-3-4-1 4-1 1.4-3-2.2-3.6 2.8-2.8L10 7.8l3-1.4z', '#9fb0b6', ' stroke-width="1.6"') + c(16, 16, 4.5, '#fff')],
    bulb: ['none', '<circle class="qa-halo" cx="16" cy="11" r="14" fill="#ffe066" stroke="none" opacity="0"/>' + p('M11 22c0-4-5-6-5-12a10 10 0 0 1 20 0c0 6-5 8-5 12z', '#ffe066') + p('M12 26h8M13 29h6', '') + p('M13 13l3 4 3-4', '', ' stroke="' + O + '" stroke-width="1.4"')],
    medic: ['beat', '<rect x="3" y="3" width="26" height="26" rx="7" fill="#fff"' + S + '/>' + p('M12 7h8v5h5v8h-5v5h-8v-5H7v-8h5z', '#ef4d4d', ' stroke-width="1.6"')],
    cap: ['bob', p('M2 12 16 5l14 7-14 7z', '#3a4a8a') + p('M8 15v7c4 3 12 3 16 0v-7', '#3a4a8a') + p('M27 13v8', '', ' stroke="#ffc93c"') + c(27, 22, 1.4, '#ffc93c')],
    brain: ['pulse', p('M16 6c-2-3-8-2-8 2-4 0-5 5-2 7-3 3 0 8 4 7 1 3 6 3 6 0zM16 6c2-3 8-2 8 2 4 0 5 5 2 7 3 3 0 8-4 7-1 3-6 3-6 0z', '#ff9ec0') + p('M16 6v20', '', ' stroke="' + O + '" stroke-width="1.4"')],
    disk: ['bob', p('M4 4h19l5 5v19H4z', '#2f7fdf') + '<rect x="9" y="4" width="12" height="8" fill="#e4eef0"' + S + '/><rect x="8" y="17" width="16" height="11" fill="#fff"' + S + '/>'],
    ask: ['wig', p('M4 6a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H14l-6 6v-6H7a3 3 0 0 1-3-3z', '#8a6cff') + p('M12.5 10a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M16 19.2v.3', '', ' stroke="#fff" stroke-width="2.4"')],
    refresh: ['spin2', p('M26 12A11 11 0 0 0 6 10M6 20a11 11 0 0 0 20 2', '', ' stroke="#2f9dde" stroke-width="3"') + p('M6 4v6h6M26 28v-6h-6', '', ' stroke-width="2.4"')],
    shuffle: ['wig', p('M3 9h6l12 14h6M3 23h6l12-14h6M24 6l3 3-3 3M24 20l3 3-3 3', '', ' stroke="#2f9dde" stroke-width="2.6"')],
    wave: ['sway', p('M2 18c4-6 8-6 10 0s6 6 9 0 7-6 9 0v11H2z', '#3aa8ff') + p('M5 13c3-4 6-4 8 0', '', ' stroke="#bfe7ff"')],
    city: ['bob', p('M3 29V13h8v16M11 29V5h10v24M21 29V10h8v19', '#9fb0b6') + p('M14 9h4M14 13h4M14 17h4M6 17h2M24 14h2M24 18h2', '', ' stroke="#ffe066" stroke-width="1.6"')],
    temple: ['bob', p('M3 10 16 3l13 7z', '#f3ecd6') + pk('M8 13v9M13.5 13v9M19 13v9M24.5 13v9', '#f3ecd6', 3) + '<rect x="4" y="23" width="24" height="3" rx="1" fill="#f3ecd6"' + S + '/><rect x="2" y="26" width="28" height="3.5" rx="1" fill="#f3ecd6"' + S + '/>'],
    sun: ['spinslow', c(16, 16, 7, '#ffd21f') + p('M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3', '', ' stroke="#ff8a3d" stroke-width="2.4"')],
    flame: ['flick', p('M16 30c-6 0-10-4-10-10 0-7 7-9 6-17 5 3 7 7 6 11 2-1 3-3 3-5 3 3 5 7 5 11 0 6-4 10-10 10z', '#ff6a2b') + p('M16 30c-3 0-5-2-5-5 0-3 3-4 3-8 3 2 7 5 7 8 0 3-2 5-5 5z', '#ffd21f', ' stroke-width="1.4"')],
    rocket: ['bob', p('M16 2c6 4 8 11 6 20h-12C8 13 10 6 16 2z', '#e4eef0') + c(16, 12, 3, '#58c4ff') + p('M10 18l-5 6 5-1M22 18l5 6-5-1M13 23l3 7 3-7', '#ff6a2b', ' stroke-width="1.6"')],
    gem: ['tw', p('M9 4h14l6 8-13 17L3 12z', '#5fe0ff') + p('M3 12h26M12 4l-3 8 7 17 7-17-3-8', '', ' stroke="' + O + '" stroke-width="1.2"')],
    sword: ['wig', p('M26 3l3 3-15 15-3-3z', '#e4eef0') + p('M6 17l9 9M9 21l-5 5', '', ' stroke-width="3"') + c(4, 28, 2, '#ffc93c')],
    trash: ['wig', p('M5 8h22M12 8V4h8v4M7 8l2 20h14l2-20z', '#9fb0b6') + p('M13 13v10M19 13v10', '', ' stroke="' + O + '" stroke-width="1.6"')],
    search: ['pulse', c(13, 13, 9, '#dff4ff') + p('M20 20l9 9', '', ' stroke="#c98a1a" stroke-width="4"') + p('M9 10a5 5 0 0 1 4-3', '', ' stroke="#fff" stroke-width="1.8"')],
    scales: ['sway', p('M16 4v24M10 28h12M5 8h22', '', ' stroke-width="2.4"') + p('M5 8l-3 9h6zM27 8l-3 9h6z', '#ffc93c', ' stroke-width="1.6"')],
    bag: ['bob', p('M5 11h22l-2 18H7z', '#ff8a3d') + p('M11 13V8a5 5 0 0 1 10 0v5', '', ' stroke-width="2.2"')],
    scissors: ['wig', c(8, 24, 4, '#ef4d4d') + c(24, 24, 4, '#ef4d4d') + p('M10.5 21 24 3M21.5 21 8 3', '', ' stroke-width="2.4"')],
    laptop: ['bob', '<rect x="6" y="6" width="20" height="14" rx="2" fill="#58c4ff"' + S + '/>' + p('M2 26h28l-3-6H5z', '#9fb0b6')],
    phone: ['wig', '<rect x="9" y="3" width="14" height="26" rx="3" fill="#2a3b44"' + S + '/>' + '<rect x="11.5" y="7" width="9" height="15" fill="#58c4ff"/>' + c(16, 25.5, 1, '#fff', ' stroke-width="0"')],
    folder: ['bob', p('M3 8a2 2 0 0 1 2-2h7l3 3h12a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', '#ffc93c')],
    letters: ['bob', '<rect x="3" y="5" width="26" height="22" rx="4" fill="#2f9dde"' + S + '/>' + p('M7 21l4-10 4 10M8.5 17.5h5M18 11v10h4a2.5 2.5 0 0 0 0-5h-4 3a2.5 2.5 0 0 0 0-5h-3', '', ' stroke="#fff" stroke-width="1.8"')],
    rest: ['sway', p('M3 28c0-5 5-8 13-8s13 3 13 8z', '#6b4fe0') + p('M11 13c1-2 9-2 10 0l1.4 8H9.6z', '#8a6cff') + c(16, 7.5, 4, SKIN)],
    ski: ['glide', c(20, 5, 3.4, SKIN) + p('M19 9l-4 8 5 4-2 6', '', ' stroke="#2f9dde" stroke-width="3"') + p('M3 26l26 3', '', ' stroke="#ef4d4d" stroke-width="2.4"') + p('M15 17l-6 3', '', ' stroke-width="2.4"')],
    boot: ['bob', p('M8 3h10v13l8 4c2 1 3 3 3 5v3H5V3z', '#a8662d') + p('M5 23h24', '', ' stroke-width="1.6"')],
    lifebuoy: ['spinslow', c(16, 16, 13, '#fff') + c(16, 16, 6, '#dff4ff') + p('M7 7l5 5M25 7l-5 5M7 25l5-5M25 25l-5-5', '', ' stroke="#ef4d4d" stroke-width="5"')],
    plaster: ['wig', '<rect x="2" y="11" width="28" height="10" rx="5" fill="#ffcf9e"' + S + ' transform="rotate(-35 16 16)"/>' + '<rect x="11" y="11" width="10" height="10" fill="#f3e0c8"' + S + ' transform="rotate(-35 16 16)"/>'],
    stone: ['wig', p('M9 30V9c0-4 3-6 7-6s7 2 7 6v21z', '#9fb0b6') + p('M11 12.5h10', '', ' stroke="' + O + '" stroke-width="3"') + p('M16 14v7l2.2 1', '', ' stroke="' + O + '" stroke-width="1.8"') + p('M12.5 26h7', '', ' stroke="' + O + '" stroke-width="2.2"')],
    guitar: ['sway', p('M16 16 27 5', '', ' stroke="' + O + '" stroke-width="5.4"') + p('M16 16 27 5', '', ' stroke="#a8662d" stroke-width="3"') + p('M25.5 3.5l3 3', '', ' stroke="' + O + '" stroke-width="4"') + p('M12 14c2.5-2 6-1 6 2.5 3 0 5 3 3 6.5-2 4-9 6-13 2-3-3-1-7 2-8 1-.5 1.5-1.5 2-3z', '#ff8a3d') + c(11.5, 21.5, 2.3, O, DOT) + p('M13.5 25.5l3 1.5', '', ' stroke="' + O + '" stroke-width="1.6"')],
    knob: ['spin2', c(16, 16, 12, '#5b7380') + c(16, 16, 7, '#c3d0d5') + p('M16 16V9', '', ' stroke="#ffd21f" stroke-width="2.6"')],
    sparkle: ['tw', p('M16 2l3 11 11 3-11 3-3 11-3-11-11-3 11-3z', '#ffe066') + p('M26 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z', '#fff', ' stroke-width="1.2"')],
    hundred: ['pop', p('M5 9v12M9 9h5v12H9zM18 9h5v12h-5z', '', ' stroke="#ef4d4d" stroke-width="2.6"') + p('M4 25h24M6 28h20', '', ' stroke="#ef4d4d" stroke-width="2"')],
    dot: ['pulse', c(16, 16, 11, 'currentColor')],
    // Nya (2026-12-25): saknades och göms därför i gränssnittet
    play: ['pulse', p('M9 4l19 12-19 12z', '#3cd47a')],
    playL: ['pulse', p('M23 4 4 16l19 12z', '#3cd47a')],
    pause: ['pulse', '<rect x="6" y="5" width="7.5" height="22" rx="2.2" fill="#58c4ff"' + S + '/><rect x="18.5" y="5" width="7.5" height="22" rx="2.2" fill="#58c4ff"' + S + '/>'],
    timer: ['none', '<rect x="13" y="1.5" width="6" height="4" rx="1" fill="#ffc93c"' + S + '/>' + p('M25 8l2-2', '', ' stroke-width="2.4"') + c(16, 18, 11, '#fff') + p('M16 9.2v1.4M16 26.8v-1.4M7.2 18h1.4M24.8 18h-1.4', '', ' stroke="' + O + '" stroke-width="1.4"') + g('qa-hand', p('M16 18V11', '', ' stroke="#ef4d4d" stroke-width="2.6"')) + c(16, 18, 1.6, O)],
    ruler: ['wig', p('M5 4v24h22z', '#ffc93c') + p('M10 16v7h7z', '', ' stroke="' + O + '" stroke-width="1.6"') + p('M5 10h3M5 16h3M5 22h3', '', ' stroke="' + O + '" stroke-width="1.6"')],
    back: ['nl', p('M29 12H16V6L3 16l13 10v-6h13z', '#58c4ff')],
    fwd: ['nr', p('M3 12h13V6l13 10-13 10v-6H3z', '#58c4ff')],
    dl: ['bobd', p('M12 3h8v13h6L16 29 6 16h6z', '#58c4ff')],
    ul: ['bob', p('M12 29h8V16h6L16 3 6 16h6z', '#58c4ff')]
  };

  /* ===== PROFFS 2026-12-25: egen linjeikonuppsättning (Marc: "inte se vibe-kodad ut", inga telefonemojis).
   * Samma 89 namn som figurerna ovan, ritade i en och samma stil: 24x24, streck 1.8, runda ändar,
   * ärver textfärgen (currentColor). Används i hela gränssnittet; de färgade figurerna ovan används
   * bara inne i spelet (#game-screen) där de hör hemma. ?design=gammal ger figurerna överallt igen. */
  var PROFFS = !/[?&]design=gammal\b/.test(location.search);
  function lp(d, x) { return '<path d="' + d + '"' + (x || '') + '/>'; }
  function lc(cx, cy, r, x) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (x || '') + '/>'; }
  function lr(x, y, w, h, rx, e) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '"' + (e || '') + '/>'; }
  var FYLL = ' fill="currentColor" stroke="none"';
  function prick(cx, cy) { return lc(cx, cy, 1.1, FYLL); }
  // Kugghjul räknas fram (8 kuggar) i stället för en handskriven bana.
  var KUGG = (function () {
    var n = 8, ro = 9.6, ri = 7.2, d = '', i, a, pt = function (r, v) { return (12 + r * Math.cos(v)).toFixed(2) + ' ' + (12 + r * Math.sin(v)).toFixed(2); };
    for (i = 0; i < n; i++) {
      a = i * 2 * Math.PI / n;
      d += (i ? 'L' : 'M') + pt(ri, a - 0.36) + 'L' + pt(ro, a - 0.2) + 'L' + pt(ro, a + 0.2) + 'L' + pt(ri, a + 0.36);
      d += 'A' + ri + ' ' + ri + ' 0 0 1 ' + pt(ri, a + 2 * Math.PI / n - 0.36);
    }
    return lp(d + 'z') + lc(12, 12, 3);
  })();
  var AXLAR = ' d="M3 21.5a9 7 0 0 1 18 0"';
  var LIN = {
    bolt: lp('M13 2.5 4.5 13.5h6.5l-1 8 8.5-11h-6.5z'),
    coin: lc(12, 12, 9) + lp('M12 7.5v9M9.5 10h5M9.5 14h5'),
    check: lc(12, 12, 9) + lp('M8 12.5l2.8 2.8L16 9.5'),
    cross: lc(12, 12, 9) + lp('M9 9l6 6M15 9l-6 6'),
    lock: lr(5, 11, 14, 10, 2.5) + lp('M8 11V8a4 4 0 0 1 8 0v3') + prick(12, 16),
    key: lc(8, 12, 4) + lp('M12 12h9M18 12v3M21 12v2.5'),
    warn: lp('M12 3.8 21.2 19.8H2.8z') + lp('M12 10v4.2') + prick(12, 17),
    up: lp('M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15') + lp('M12 15V4M7.5 8.5 12 4l4.5 4.5'),
    down: lp('M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15') + lp('M12 4v11M7.5 10.5 12 15l4.5-4.5'),
    link: lp('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1') + lp('M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'),
    target: lc(12, 12, 9) + lc(12, 12, 5.5) + lc(12, 12, 1.8, FYLL),
    heart: lp('M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z'),
    snow: lp('M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5'),
    compass: lc(12, 12, 9) + lp('M15.5 8.5l-2 5-5 2 2-5z'),
    star: lp('M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'),
    trophy: lp('M7 4h10v5a5 5 0 0 1-10 0z') + lp('M7 6H4.5a2.5 2.5 0 0 0 2.6 3.5M17 6h2.5a2.5 2.5 0 0 1-2.6 3.5') + lp('M12 14v4M8 20.5h8'),
    crown: lp('M4 17.5 3 7.5l5 4 4-6 4 6 5-4-1 10z') + lp('M5 20.5h14'),
    party: lp('M4 20.5l4-11 7 7z') + lp('M13 6.5l1-2.5M18 10l2.5-1M16.5 3.5l.5-1M19.5 14.5l1.5.5M9 13.5l2 2'),
    runner: lc(15, 4.5, 2) + lp('M14 8 11 13l3.5 2.5-1.5 5M11 13l-2 3.5H5.5M14 8l3.5 3.5 2.5-.5M13.5 8.5 9.5 9l-2 2.5'),
    person: lc(12, 8, 4) + '<path' + AXLAR + '/>',
    explorer: lc(12, 10.5, 3.5) + lp('M5 7.5h14M8 7.5c0-3 1.8-4.5 4-4.5s4 1.5 4 4.5') + '<path' + AXLAR + '/>',
    karate: lc(12, 8.5, 3.5) + lp('M8.6 7.5h6.8M15.4 7.5l3 1.5M15.4 7.5l2.5-2') + '<path' + AXLAR + '/>' + lp('M9.5 15.5l2.5 3 2.5-3'),
    hardhat: lc(12, 11, 3.5) + lp('M6 8.5h12M8 8.5a4 4 0 0 1 8 0') + '<path' + AXLAR + '/>',
    diver: lc(12, 10, 5) + lr(8.5, 8, 7, 4, 2) + lp('M17.5 9V3.5h2') + lp('M5 21.5a7 5.5 0 0 1 14 0'),
    gorilla: lp('M6 11a6 6 0 0 1 12 0v3a6 6 0 0 1-12 0z') + lp('M8.5 10h7M10.5 15.5h3') + prick(10, 12.3) + prick(14, 12.3),
    creature: lp('M12 4c1.7 0 2.5 1.5 2.5 3v8c0 2-1 3-2.5 3s-2.5-1-2.5-3V7c0-1.5.8-3 2.5-3z') + lp('M12 18c0 2 1 3 3 3.5M9.5 8 6.5 6.5M14.5 8l3-1.5M9.5 14l-3 2M14.5 14l3 2'),
    snake: lp('M4 19.5h7.5a3 3 0 0 0 0-6h-3a3 3 0 0 1 0-6H15') + lc(17, 7.5, 2) + lp('M19 7.5h2.5'),
    dragon: lp('M3 19c2-7 6-12 13-14-1.5 2.5-2 4.5-1.5 6.5 2-1.5 4-2 6-1.5-2 1.5-3.5 3.5-4 6 1.5.3 2.5 1 3 2-4 1-10 1.5-16.5 1z'),
    whale: lp('M3 12h12.5c1.5 0 2.5-1 3-2.5L20 6l1.5 3.5-1.5 1C20 16 16 19 11 19 6.5 19 3 16 3 12z') + prick(7, 14.5) + lp('M9 8.5c0-2 1-3 2-3M9 8.5c0-2-1-3-2-3'),
    leaf: lp('M5 19C5 10 10 5 19 5c0 9-5 14-14 14z') + lp('M5 19 13 11'),
    globe: lc(12, 12, 9) + lp('M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18'),
    chart: lp('M4 20.5h16') + lp('M7 16.5v-4M12 16.5V8M17 16.5V4.5', ' stroke-width="2.4"'),
    pad: lp('M7 8h10a4 4 0 0 1 4 4.5l-.6 3.5a2.5 2.5 0 0 1-4.3 1.2L14.5 16h-5l-1.6 1.2a2.5 2.5 0 0 1-4.3-1.2L3 12.5A4 4 0 0 1 7 8z') + lp('M8 10.5v3M6.5 12h3') + prick(15.5, 11) + prick(17.5, 13),
    book: lp('M12 6.5c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v14'),
    page: lp('M6 3h8l4 4v14H6z') + lp('M14 3v4h4M9 12h6M9 16h6'),
    pen: lp('M4 20l1-4L16 5l3 3L8 19z') + lp('M14 7l3 3'),
    speaker: lp('M4 9.5h3.5L12 5.5v13l-4.5-4H4z') + lp('M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11'),
    mute: lp('M4 9.5h3.5L12 5.5v13l-4.5-4H4z') + lp('M16 9.5l5 5M21 9.5l-5 5'),
    note: lp('M9 18V5.5l11-2V16') + lc(6.5, 18, 2.5) + lc(17.5, 16, 2.5),
    bell: lp('M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z') + lp('M10 20.5a2 2 0 0 0 4 0'),
    skull: lp('M12 3a8 8 0 0 0-8 8c0 2.5 1 4 2.5 5v3.5h11V16c1.5-1 2.5-2.5 2.5-5a8 8 0 0 0-8-8z') + lc(9, 11, 1.6) + lc(15, 11, 1.6) + lp('M10.5 19.5v-2M13.5 19.5v-2'),
    flask: lp('M9.5 3h5M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3') + lp('M7 15h10'),
    atom: lc(12, 12, 1.4, FYLL) + '<ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>',
    gear: KUGG,
    bulb: lp('M9 18h6M10 21h4') + lp('M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z'),
    medic: lr(3.5, 3.5, 17, 17, 4) + lp('M12 8v8M8 12h8'),
    cap: lp('M2.5 9.5 12 5l9.5 4.5L12 14z') + lp('M6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5M21.5 9.5V15'),
    brain: lp('M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3 3 3 0 0 0 3-3V7a3 3 0 0 0-3-3z') + lp('M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 3 3 0 0 1-3-3'),
    disk: lp('M5 4.5A1.5 1.5 0 0 1 6.5 3H16l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 18.5z') + lp('M8.5 3v4.5h6V3M8.5 20v-5.5h7V20'),
    ask: lc(12, 12, 9) + lp('M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6') + prick(12, 17),
    refresh: lp('M20 11a8 8 0 0 0-14.5-4.5L4 8.5M4 4v4.5h4.5') + lp('M4 13a8 8 0 0 0 14.5 4.5L20 15.5M20 20v-4.5h-4.5'),
    shuffle: lp('M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c2 0 3.3-1.5 4.3-3.3M13.2 10.3C14.2 8.5 15.5 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3'),
    wave: lp('M3 9.5c2 0 2-2 4.5-2s2.5 2 4.5 2 2-2 4.5-2S19 9.5 21 9.5M3 15.5c2 0 2-2 4.5-2s2.5 2 4.5 2 2-2 4.5-2 2.5 2 4.5 2'),
    city: lp('M3 21h18M5 21V10h5v11M10 21V4h7v17M17 21v-9h3v9') + lp('M13 8h1M13 12h1M13 16h1M7 13.5h1M7 17h1'),
    temple: lp('M3 9.5 12 4l9 5.5z') + lp('M5.5 9.5v8M9.8 9.5v8M14.2 9.5v8M18.5 9.5v8M3.5 20.5h17M4.5 17.5h15'),
    sun: lc(12, 12, 4) + lp('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'),
    flame: lp('M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.5 2.5-5.5 3.5-8.5 1.5 1.5 2 3 2 4.5 1-1 1.5-2.5 1.5-4.5 3 2 6 5.5 6 9 0 3-2.6 5.5-6.5 5.5z'),
    rocket: lp('M12 3c3 2 5 5.5 5 9.5l-2 3.5H9l-2-3.5C7 8.5 9 5 12 3z') + lc(12, 10, 1.8) + lp('M7.5 13 5 15.5V19l3.5-2.5M16.5 13l2.5 2.5V19l-3.5-2.5M10.5 19.5 12 22l1.5-2.5'),
    gem: lp('M6.5 4h11L21 9l-9 11L3 9z') + lp('M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5'),
    sword: lp('M20 4h-4L7.5 12.5M20 4v4l-8.5 8.5M5.5 11.5l7 7M8 16l-4 4'),
    trash: lp('M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6'),
    search: lc(10.5, 10.5, 6.5) + lp('M15.5 15.5 20.5 20.5'),
    scales: lp('M12 4v16M7 20h10M5 7h14') + lp('M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z') + lc(12, 4, 1),
    bag: lp('M5 8h14l-1 12.5H6z') + lp('M9 10.5V7a3 3 0 0 1 6 0v3.5'),
    scissors: lc(6, 6, 2.8) + lc(6, 18, 2.8) + lp('M8.3 7.7 20 18M8.3 16.3 20 6'),
    laptop: lr(4.5, 5, 15, 10, 1.5) + lp('M2.5 19h19'),
    phone: lr(6.5, 2.5, 11, 19, 2.5) + lp('M11 18.5h2'),
    folder: lp('M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z'),
    letters: lp('M3 18l4.5-12L12 18M4.7 14h5.6M14 18l3-8 3 8M15 15.5h4'),
    rest: lc(12, 5, 2) + lp('M12 8v5M6.5 10.5 12 9l5.5 1.5M5 18c3-2.5 5-3 7-3s4 .5 7 3M7.5 20.5h9'),
    ski: lc(15, 4, 1.8) + lp('M14 7l-3 4 3 2.5-2 4M14 7l3 2.5M11 11 8 10M3 18.5l17 3.5'),
    boot: lp('M7 3.5h6V12l5.5 2.5c1 .5 1.5 1.3 1.5 2.3v2.7H5v-16z') + lp('M5 16.5h15'),
    lifebuoy: lc(12, 12, 9) + lc(12, 12, 4) + lp('M5.6 5.6l3.6 3.6M18.4 5.6l-3.6 3.6M5.6 18.4l3.6-3.6M18.4 18.4l-3.6-3.6'),
    plaster: lr(2, 8.5, 20, 7, 3.5, ' transform="rotate(-45 12 12)"') + lr(9.5, 9.5, 5, 5, 1, ' transform="rotate(-45 12 12)"'),
    stone: lp('M8 21V8c0-3 1.8-5 4-5s4 2 4 5v13') + lp('M9.5 9.5h5M12 11v4l1.5.5M10.5 18h3'),
    guitar: lp('M13.5 10.5c-2-1.5-5-1-6.5 1-1.5-.3-3 .5-3.5 2-1 3 2 7 5 6.5 1.5-.3 2.5-1.5 2.5-3 2-1.5 3-4.5 2.5-6.5z') + lp('M13.5 10.5 20 4M18.5 2.5l3 3') + lc(9.5, 14.5, 1.3),
    knob: lp('M6 4v16M12 4v16M18 4v16') + lc(6, 14, 2.2, ' fill="var(--qri-bg,#12151c)"') + lc(12, 8, 2.2, ' fill="var(--qri-bg,#12151c)"') + lc(18, 16, 2.2, ' fill="var(--qri-bg,#12151c)"'),
    sparkle: lp('M12 3l1.8 5.7 5.7 1.8-5.7 1.8L12 18l-1.8-5.7-5.7-1.8 5.7-1.8z') + lp('M19 3v3M17.5 4.5h3M5 17v3M3.5 18.5h3'),
    hundred: lp('M4 8l2-1.5V17') + '<ellipse cx="11.5" cy="12" rx="2.5" ry="5"/><ellipse cx="18" cy="12" rx="2.5" ry="5"/>' + lp('M3.5 20.5h17'),
    dot: lc(12, 12, 5, FYLL),
    play: lp('M8 5.5v13l10.5-6.5z', ' fill="currentColor"'),
    playL: lp('M16 5.5v13L5.5 12z', ' fill="currentColor"'),
    pause: lp('M8.5 5v14M15.5 5v14', ' stroke-width="2.6"'),
    timer: lc(12, 13.5, 7.5) + lp('M12 13.5V9.5M9.5 2.5h5M12 2.5V6M18.5 7l1.5-1.5'),
    ruler: lp('M4 4v16h16z') + lp('M8 12v4h4zM4 8h2M4 12h2M4 16h2'),
    back: lp('M19 12H5M11 6l-6 6 6 6'),
    fwd: lp('M5 12h14M13 6l6 6-6 6'),
    dl: lp('M12 4v15M6 13l6 6 6-6'),
    ul: lp('M12 20V5M6 11l6-6 6 6')
  };
  // Inne i spelet behålls de färgade figurerna (HUD, förklaringsrutan); allt annat får linjeikoner.
  var FARGZON = '#game-screen,.qri-farg';

  // Emoji (utan variationsväljare) -> [figur, ev. färg]
  var M = {
    '⚡': 'bolt', '🪙': 'coin', '✓': 'check', '✅': 'check', '✔': 'check',
    '✕': 'cross', '✗': 'cross', '❌': 'cross', '🚫': 'cross', '✖': 'cross',
    '🔒': 'lock', '🔓': 'lock', '🔑': 'key', '⚠': 'warn',
    '📤': 'up', '📥': 'down', '📲': 'phone', '🔗': 'link', '🎯': 'target',
    '❤': 'heart', '♥': 'heart', '💖': 'heart', '🖤': 'heart', '❄': 'snow', '🧊': 'snow',
    '🧭': 'compass', '⭐': 'star', '★': 'star', '🌟': 'star', '✨': 'sparkle', '💯': 'hundred',
    '🏆': 'trophy', '🏅': 'trophy', '🥇': 'trophy', '👑': 'crown', '🎉': 'party',
    '🏃': 'runner', '👤': 'person', '👷': 'hardhat', '🤠': 'explorer', '🥋': 'karate', '🤿': 'diver', '🧘': 'rest',
    '⛷': 'ski', '🏂': 'ski', '🥾': 'boot',
    '🦎': 'creature', '🦍': 'gorilla', '🐍': 'snake', '🐉': 'dragon', '🦘': 'creature', '🐋': 'whale',
    '🌴': 'leaf', '🌿': 'leaf', '🌱': 'leaf', '🌐': 'globe', '🌍': 'globe', '🌎': 'globe', '🌏': 'globe',
    '📊': 'chart', '📈': 'chart', '🎮': 'pad', '🎛': 'knob',
    '📜': 'page', '📋': 'page', '📄': 'page', '📝': 'pen', '✏': 'pen', '📖': 'book', '📚': 'book', '📁': 'folder', '🔠': 'letters',
    '🔊': 'speaker', '🔈': 'speaker', '🔉': 'speaker', '🔇': 'mute', '🎵': 'note', '🎶': 'note', '🔔': 'bell', '🎸': 'guitar',
    '💀': 'skull', '🗿': 'stone', '⚛': 'atom', '🧪': 'flask', '⚗': 'flask', '🧬': 'atom', '🔬': 'flask',
    '⚙': 'gear', '💡': 'bulb', '🧠': 'brain', '🎓': 'cap',
    '🩺': 'medic', '🏥': 'medic', '✚': 'medic', '🩹': 'plaster', '🛟': 'lifebuoy',
    '💾': 'disk', '❔': 'ask', '❓': 'ask', '🔄': 'refresh', '🔁': 'refresh', '🔀': 'shuffle',
    '🌊': 'wave', '🏙': 'city', '🏛': 'temple', '🏺': 'temple',
    '☀': 'sun', '🔥': 'flame', '🌋': 'flame', '☄': 'flame', '🚀': 'rocket', '💎': 'gem',
    '⚔': 'sword', '🗑': 'trash', '🔍': 'search', '🔎': 'search', '⚖': 'scales', '🛍': 'bag', '✂': 'scissors', '💻': 'laptop',
    '▶': 'play', '◀': 'playL', '⏸': 'pause', '⏱': 'timer', '⏲': 'timer', '📐': 'ruler', '📏': 'ruler',
    '⬅': 'back', '➡': 'fwd', '⬇': 'dl', '⬆': 'ul', '●': 'dot',
    '🟡': ['dot', '#ffd21f'], '🟠': ['dot', '#ff8a3d'], '🟢': ['dot', '#3cd47a'], '🔴': ['dot', '#ef4d4d'], '🔵': ['dot', '#2f9dde'], '🟣': ['dot', '#8a6cff']
  };

  var nycklar = Object.keys(M).sort(function (a, b) { return b.length - a.length; });
  var MOD = '[\\u{1F3FB}-\\u{1F3FF}]';
  // Mappad emoji + ev. variationsväljare/hudton/ZWJ-svans äts upp i samma träff.
  var RE = new RegExp('(' + nycklar.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?:\\uFE0F|' + MOD + ')*(?:\\u200D\\p{Extended_Pictographic}\\uFE0F?)*', 'gu');
  var RE_TEST = new RegExp(RE.source, 'u');
  // Övriga telefonemojis som saknar egen figur: göms (texten bredvid räcker).
  // Bara riktiga emojis (Emoji_Presentation eller med variationsväljare): ©, ®, ™, pilar m.fl. lämnas orörda.
  var EP = '(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)';
  var RE_REST = new RegExp(EP + '(?:' + MOD + ')?(?:\\u200D(?:\\p{Extended_Pictographic}|\\p{Emoji_Presentation})\\uFE0F?(?:' + MOD + ')?)*|[0-9#*]\\uFE0F?\\u20E3|\\uFE0F|\\u20E3', 'gu');
  var RE_REST_TEST = new RegExp(RE_REST.source, 'u');
  // Snabb förkontroll: bara textnoder med tecken i emojiområdena går vidare.
  var FOR = /[\u20E3\u231A-\u23FF\u25A0-\u27BF\u2B00-\u2BFF\uFE0F\uD83C-\uD83E]/;

  // Varaktighet per animation (s) – används för att synka fasen när en figur byggs om.
  var DUR = { spin: 2.4, spin2: 6, spinslow: 14, bob: 2.2, bobd: 2.2, beat: 1.3, flick: 1.1, wig: 3.2, tw: 2.6, pulse: 2, sway: 3, flip: 2.8, grow: 1.6, run: 0.7, glide: 2.4, nl: 1.8, nr: 1.8, bub: 1.6, none: 6, pop: 3 };

  // Rörelse för linjeikonerna: samma karaktär som figurerna, men bara vid hovring/fokus (och ett plopp när något väljs).
  var LINJE_CSS = (function () {
    var KF = { spin: 'qrSpin 1.6s ease-in-out', spin2: 'qrSpin2 2.4s linear', spinslow: 'qrSpin2 4s linear', bob: 'qrBob 1s ease-in-out', bobd: 'qrBobD 1s ease-in-out',
      nl: 'qrNL 1s ease-in-out', nr: 'qrNR 1s ease-in-out', glide: 'qrGlide 1.6s ease-in-out', beat: 'qrBeat 1s ease-in-out', flick: 'qrFlick .9s ease-in-out',
      wig: 'qrWig 1.4s ease-in-out', tw: 'qrTw 1.4s ease-in-out', pulse: 'qrPulse 1.2s ease-in-out', sway: 'qrSway 1.6s ease-in-out', flip: 'qrFlip 1.6s ease-in-out',
      pop: 'qrPulse 1.2s ease-in-out', run: 'qrBob .6s ease-in-out', grow: 'qrPulse 1.2s ease-in-out', bub: 'qrBob 1s ease-in-out', none: 'qrPulse 1.2s ease-in-out' };
    var VALD = ':is(button,[role=button],[role=tab],.nav-item):is(.active,[aria-selected=true],[aria-pressed=true],[aria-current=page])';
    var PEK = ':is(button,a,summary,label,[role=button],[role=tab],.nav-item,.upload-card,.rank-card,.costume-card,.world-card,.qr-marke)';
    var ut = [VALD + ' .qri-l .qb{animation:qrPop .42s cubic-bezier(.3,1.6,.5,1) both}'];
    Object.keys(KF).forEach(function (k) {
      ut.push('@media (hover:hover){' + PEK + ':hover .qri-l .qb-' + k + '{animation:' + KF[k] + ' infinite}}');
      ut.push(PEK + ':focus-visible .qri-l .qb-' + k + '{animation:' + KF[k] + ' infinite}');
    });
    return ut.join('');
  })();

  var css = [
    '.qri{display:inline-block;width:1.15em;height:1.15em;margin:-.3em 0;vertical-align:middle;line-height:0;position:relative;pointer-events:none;flex:none;font-style:normal}',
    '.qri-fe{margin-inline-end:.3em}.qri-fs{margin-inline-start:.3em}',
    '.qri svg{width:100%;height:100%;overflow:visible;display:block}',
    '.qri-t{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.qri g.qa,.qri .qa-ben,.qri .qa-arm,.qri .qa-nal,.qri .qa-vag,.qri .qa-bubbla,.qri .qa-hand,.qri .qa-halo,.qri .qa-b1,.qri .qa-b2,.qri .qa-b3{transform-box:fill-box;transform-origin:center}',
    '.qri .qa-hand{transform-box:view-box;transform-origin:16px 18px}',
    '.qri g.qa{transform-origin:50% 50%}',
    '@keyframes qrSpin{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.3)}}',
    '@keyframes qrSpin2{to{transform:rotate(360deg)}}',
    '@keyframes qrBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8%)}}',
    '@keyframes qrBobD{0%,100%{transform:translateY(0)}50%{transform:translateY(8%)}}',
    '@keyframes qrNL{0%,100%{transform:translateX(0)}50%{transform:translateX(-9%)}}',
    '@keyframes qrNR{0%,100%{transform:translateX(0)}50%{transform:translateX(9%)}}',
    '@keyframes qrGlide{0%,100%{transform:translateX(-5%) rotate(-3deg)}50%{transform:translateX(5%) rotate(2deg)}}',
    '@keyframes qrBeat{0%,60%,100%{transform:scale(1)}20%{transform:scale(1.16)}40%{transform:scale(.95)}}',
    '@keyframes qrFlick{0%,100%{opacity:1;transform:scale(1)}45%{opacity:.75;transform:scale(.94) rotate(-4deg)}55%{opacity:1;transform:scale(1.08) rotate(3deg)}}',
    '@keyframes qrWig{0%,70%,100%{transform:rotate(0)}76%{transform:rotate(-12deg)}84%{transform:rotate(10deg)}92%{transform:rotate(-5deg)}}',
    '@keyframes qrPop{0%{transform:scale(.4)}60%{transform:scale(1.15)}100%{transform:scale(1)}}',
    '@keyframes qrTw{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.12) rotate(12deg)}}',
    '@keyframes qrPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}',
    '@keyframes qrSway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}',
    '@keyframes qrHalo{0%,100%{opacity:0}50%{opacity:.4}}',
    '@keyframes qrGrow{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.6)}}',
    '@keyframes qrBen{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}',
    '@keyframes qrNal{0%,100%{transform:rotate(-18deg)}50%{transform:rotate(18deg)}}',
    '@keyframes qrVag{0%,100%{opacity:.35}50%{opacity:1}}',
    '@keyframes qrBub{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-40%);opacity:0}}',
    '@keyframes qrFlip{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.85)}}',
    // --qd = fasförskjutning (negativ), satt per figur så att en ombyggd figur fortsätter i takt i stället för att starta om.
    '.qa-spin{animation:qrSpin 2.4s ease-in-out var(--qd,0s) infinite}',
    '.qa-spin2{animation:qrSpin2 6s linear var(--qd,0s) infinite}',
    '.qa-spinslow{animation:qrSpin2 14s linear var(--qd,0s) infinite}',
    '.qa-bob{animation:qrBob 2.2s ease-in-out var(--qd,0s) infinite}',
    '.qa-bobd{animation:qrBobD 2.2s ease-in-out var(--qd,0s) infinite}',
    '.qa-nl{animation:qrNL 1.8s ease-in-out var(--qd,0s) infinite}',
    '.qa-nr{animation:qrNR 1.8s ease-in-out var(--qd,0s) infinite}',
    '.qa-glide{animation:qrGlide 2.4s ease-in-out var(--qd,0s) infinite}',
    '.qa-beat{animation:qrBeat 1.3s ease-in-out var(--qd,0s) infinite}',
    '.qa-flick{animation:qrFlick 1.1s ease-in-out var(--qd,0s) infinite}',
    '.qa-wig{animation:qrWig 3.2s ease-in-out var(--qd,0s) infinite}',
    // pop: ett ploppljud vid ankomst, sedan lugn puls (pulsen startar efter plopp så att de inte krockar)
    '.qa-pop{animation:qrPop .45s cubic-bezier(.3,1.6,.5,1) both,qrPulse 3s ease-in-out .6s infinite}',
    '.qa-tw{animation:qrTw 2.6s ease-in-out var(--qd,0s) infinite}',
    '.qa-pulse{animation:qrPulse 2s ease-in-out var(--qd,0s) infinite}',
    '.qa-sway{animation:qrSway 3s ease-in-out var(--qd,0s) infinite;transform-origin:50% 90%!important}',
    '.qa-flip{animation:qrFlip 2.8s ease-in-out var(--qd,0s) infinite}',
    '.qri .qa-halo{animation:qrHalo 1.8s ease-in-out var(--qd,0s) infinite}',
    '.qri .qa-hand{animation:qrSpin2 6s linear var(--qd,0s) infinite}',
    '.qa-grow .qa-b1{animation:qrGrow 1.6s ease-in-out var(--qd,0s) infinite;transform-origin:50% 100%}',
    '.qa-grow .qa-b2{animation:qrGrow 1.6s ease-in-out calc(var(--qd,0s) + .25s) infinite;transform-origin:50% 100%}',
    '.qa-grow .qa-b3{animation:qrGrow 1.6s ease-in-out calc(var(--qd,0s) + .5s) infinite;transform-origin:50% 100%}',
    '.qa-run .qa-ben{animation:qrBen .7s ease-in-out var(--qd,0s) infinite;transform-origin:50% 0}',
    '.qa-run .qa-arm{animation:qrBen .7s ease-in-out var(--qd,0s) infinite reverse;transform-origin:50% 0}',
    '.qa-run{animation:qrBob .7s ease-in-out var(--qd,0s) infinite}',
    '.qri .qa-nal{animation:qrNal 2.4s ease-in-out var(--qd,0s) infinite}',
    '.qri .qa-vag{animation:qrVag 1s ease-in-out var(--qd,0s) infinite}',
    '.qri .qa-bubbla{animation:qrBub 1.6s ease-in var(--qd,0s) infinite}',
    // Linjeikoner (PROFFS): stilla i vila; rör sig när man pekar på dem eller väljer dem.
    '.qri-l .qb{transform-box:fill-box;transform-origin:center}',
    '.qri-l.qri-coin,.qri-l.qri-star,.qri-l.qri-trophy,.qri-l.qri-crown,.qri-l.qri-warn{color:#f5b400}',
    '.qri-l.qri-heart,.qri-l.qri-cross{color:#f05252}.qri-l.qri-check{color:#22c55e}.qri-l.qri-flame{color:#ff8a1f}',
    LINJE_CSS,
    '@media (prefers-reduced-motion:reduce){.qri,.qri *{animation:none!important}}',
    // CSS-innehåll kan inte bytas med skript: blixten i #boost-badge::before ritas som bild.
    '#boost-badge::before{content:\'\'!important;display:inline-block;width:1.1em;height:1.1em;vertical-align:-.2em;background:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'><path d=\'M18 2 6 18h8l-2 12 14-17h-8l3-11z\' fill=\'%23ffd21f\' stroke=\'%2318261c\' stroke-width=\'2\' stroke-linejoin=\'round\'/></svg>") center/contain no-repeat}'
  ].join('');

  var nr = 0;
  var mall = {}; // en färdig figur per namn, klonas vid behov (snabbare än att tolka SVG varje gång)
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; }
  function figur(tecken, linje) {
    var m = M[tecken];
    if (!m) return null;
    var namn = typeof m === 'string' ? m : m[0];
    var f = F[namn];
    if (!f) return null;
    var lin = linje && LIN[namn];
    var nyckel = (lin ? 'L:' : '') + (typeof m === 'string' ? m : m[0] + m[1]);
    var span = mall[nyckel];
    if (!span) {
      span = document.createElement('q-ik'); // eget elementnamn: sidans CSS-regler som '.x span{...}' ska inte träffa figurerna
      span.className = 'qri qri-' + namn + (lin ? ' qri-l' : '');
      span.setAttribute('data-qri', '1');
      if (typeof m !== 'string') span.style.color = m[1];
      span.innerHTML = lin
        ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g class="qb qb-' + f[0] + '">' + lin + '</g></svg><q-it class="qri-t"></q-it>'
        : '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g class="qa qa-' + f[0] + '">' + f[1] + '</g></svg><q-it class="qri-t"></q-it>';
      mall[nyckel] = span;
    }
    var ny = span.cloneNode(true);
    ny.lastChild.textContent = tecken;
    var d = DUR[f[0]] || 3;
    var t = (performance.now() / 1000 + (hash(namn) % 100) / 100 * d) % d;
    ny.style.setProperty('--qd', '-' + t.toFixed(2) + 's');
    nr++;
    return ny;
  }

  // Aldrig röras: kod, fält, val, redigerbart, och spelarens eget material (samma lista som översättaren).
  var ALDRIG = 'script,style,noscript,textarea,input,select,option,optgroup,title,canvas,svg,[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],.qri,.qri-av';
  var EGET = '.qr-egen,#q-text,#q-opts,#journal-list,.qf-rad span,.qf-text,.qr-bib-titel,.qr-svaga-rad span,#file-selected,.qr-kred p,#qr-fel-text,#qr-selftest,[data-qr-egen]';
  function hoppa(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.isContentEditable || el.closest(ALDRIG)) return true;
    var h = el.closest(EGET);
    // Startbilden har klassen qr-egen bara för att slippa översättas – dess ▶ ska ändå bli en egen figur
    // (#qn-summa har klassen bara för att slippa översättas; texten är appens egen sammanfattning av valen.)
    if (h && !(h.classList.contains('qr-egen') && (h.closest('#qr-splash') || h.id === 'qn-summa'))) return true;
    return false;
  }

  function byt(nod, nya) {
    var txt = nod.nodeValue;
    if (!txt) return;
    var foralder = nod.parentNode;
    if (!foralder) return;
    if (!FOR.test(txt)) return;
    if (hoppa(foralder)) return;
    RE_TEST.lastIndex = 0;
    if (!RE_TEST.test(txt) && !RE_REST_TEST.test(txt)) return;
    var linje = PROFFS && !foralder.closest(FARGZON);
    var frag = document.createDocumentFragment(), sist = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(txt))) {
      if (m.index > sist) frag.appendChild(document.createTextNode(txt.slice(sist, m.index).replace(RE_REST, '')));
      var el = figur(m[1], linje);
      if (el) { frag.appendChild(el); nya.push(el); } else frag.appendChild(document.createTextNode(m[0]));
      sist = m.index + m[0].length;
    }
    if (sist < txt.length) frag.appendChild(document.createTextNode(txt.slice(sist).replace(RE_REST, '')));
    foralder.replaceChild(frag, nod);
  }

  function gaIgenom(rot, nya) {
    if (!rot) return;
    if (rot.nodeType === 3) { byt(rot, nya); return; }
    if (rot.nodeType !== 1 || (rot.closest && rot.closest(ALDRIG))) return;
    var w = document.createTreeWalker(rot, NodeFilter.SHOW_TEXT, null), lista = [], n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue;
      if (v && FOR.test(v)) lista.push(n);
    }
    for (var i = 0; i < lista.length; i++) byt(lista[i], nya);
  }

  // I flex/grid-rutor tappar en textbit sitt inledande mellanslag: ge figuren en liten marginal i stället.
  var visning = new WeakMap(); // förälderns display, läses en gång (getComputedStyle tvingar fram stilberäkning)
  function luft(nya) {
    var fler = [], disp = new Map(), i, e, f, d;
    for (i = 0; i < nya.length; i++) {
      e = nya[i];
      var nx = e.nextSibling, pv = e.previousSibling;
      var efter = nx && nx.nodeType === 3 && /^\s/.test(nx.nodeValue);
      var fore = pv && pv.nodeType === 3 && /\s$/.test(pv.nodeValue);
      if (efter || fore) fler.push([e, efter, fore]);
    }
    for (i = 0; i < fler.length; i++) {
      f = fler[i][0].parentNode;
      if (!f || disp.has(f)) continue;
      d = visning.get(f);
      if (d === undefined) { d = getComputedStyle(f).display; if (d !== 'none') visning.set(f, d); }
      disp.set(f, d);
    }
    for (i = 0; i < fler.length; i++) {
      d = disp.get(fler[i][0].parentNode) || '';
      if (/flex|grid/.test(d)) {
        if (fler[i][1]) fler[i][0].classList.add('qri-fe');
        else if (fler[i][2]) fler[i][0].classList.add('qri-fs');
      }
    }
  }

  // Allt arbetet görs direkt i MutationObserver-anropet (före nästa målning). Via requestAnimationFrame
  // hann spelets egen bildruteslinga skriva om texten (t.ex. hjärtraden i HUD:en) före oss, så
  // figurerna ersattes aldrig. Dubbletter slås ihop i ko; borttagna noder hoppas över.
  var ko = new Set();
  function kor() {
    if (!ko.size) return;
    var att = Array.from(ko), nya = []; ko.clear();
    for (var i = 0; i < att.length; i++) if (att[i].isConnected) gaIgenom(att[i], nya);
    if (nya.length) luft(nya);
  }

  // PROFFS: flikradens etiketter står i versaler («SPELA»). Textnoden flyttas in i ett eget span så att
  // proffs.css kan visa «Spela». Samma textnod flyttas (ingen ny), så språkmodulen översätter den som förut.
  function etiketter() {
    if (!PROFFS) return;
    var lista = document.querySelectorAll('.bottom-nav .nav-item');
    for (var i = 0; i < lista.length; i++) {
      var barn = Array.prototype.slice.call(lista[i].childNodes);
      for (var j = 0; j < barn.length; j++) {
        var t = barn[j];
        if (t.nodeType !== 3 || !t.nodeValue.trim()) continue;
        var s = document.createElement('span');
        s.className = 'qr-etikett';
        lista[i].insertBefore(s, t);
        s.appendChild(t);
      }
    }
  }

  function start() {
    var st = document.createElement('style');
    st.id = 'qr-egna-ikoner';
    st.textContent = css;
    document.head.appendChild(st);
    try { etiketter(); } catch (e) { console.warn('egna-ikoner: etiketterna kunde inte formas', e); } // bara utseende: får aldrig stoppa ikonerna
    var nya0 = [];
    gaIgenom(document.body, nya0);
    if (nya0.length) luft(nya0);
    new MutationObserver(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        var r = lista[i];
        if (r.type === 'characterData') ko.add(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) {
          var a = r.addedNodes[j];
          if (a.nodeType === 1 && a.classList && a.classList.contains('qri')) continue;
          if (a.nodeType === 3 && !FOR.test(a.nodeValue)) continue;
          ko.add(a);
        }
      }
      kor();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    var tecken = {};
    Object.keys(M).forEach(function (k) { var m = M[k], n = typeof m === 'string' ? m : m[0]; if (!tecken[n]) tecken[n] = k; });
    window.QREgnaIkoner = { antal: function () { return nr; }, figurer: Object.keys(F), linjeikoner: Object.keys(LIN), proffs: PROFFS, tecken: tecken, tom: function () { return ko.size === 0; } };
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
