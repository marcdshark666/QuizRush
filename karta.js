/* Kartan i facit (2026-12-27).
 * Är en fråga en geografifråga visas en liten världskarta när man får se svaret: landet lyses upp och kameran
 * "flyger in" (zoomar) från hela världen till platsen. Tillägg i egen fil — bygger på karta-data.js (Natural Earth, public domain).
 * Används av facitkortet (window.QRForklarExtra) och av biblioteket (klick på ett kort i "Mina quiz").
 * window.QRKarta.fran(fråga) → DOM-element eller null.   Inget nät behövs, allt ligger i appen.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var data = null, lander = null, platser = null;

  // Platser som inte är länder: [namn (gemener), lat, lon, zoom i grader bredd]
  var P = [
    ['mount everest', 27.99, 86.93, 18], ['k2', 35.88, 76.51, 18], ['kebnekaise', 67.9, 18.52, 14], ['galdhøpiggen', 61.64, 8.31, 14],
    ['kilimanjaro', -3.07, 37.35, 20], ['aconcagua', -32.65, -70.01, 20], ['denali', 63.07, -151, 22], ['vinson massif', -78.53, -85.62, 40],
    ['elbrus', 43.35, 42.44, 16], ['mont blanc', 45.83, 6.86, 10], ['matterhorn', 45.98, 7.66, 10], ['mauna kea', 19.82, -155.47, 10],
    ['himalaya', 28, 84, 40], ['anderna', -15, -70, 80], ['uralbergen', 60, 59, 50], ['challengerdjupet', 11.37, 142.59, 40], ['marianergraven', 12, 145, 40],
    ['döda havet', 31.5, 35.5, 12], ['vänern', 58.9, 13.2, 12], ['vättern', 58.3, 14.6, 12], ['mälaren', 59.5, 17, 12], ['bajkalsjön', 53.5, 108, 24],
    ['kaspiska havet', 41, 51, 30], ['victoriasjön', -1, 33, 20], ['amazonfloden', -3.4, -58, 60], ['nilen', 26, 31, 40], ['volga', 48, 45, 40],
    ['donau', 45, 25, 30], ['sahara', 23, 13, 60], ['gotland', 57.5, 18.5, 10], ['öland', 56.7, 16.6, 10], ['angelfallen', 5.97, -62.54, 14],
    ['yellowstone', 44.6, -110.5, 16], ['stilla havet', 0, -160, 140], ['atlanten', 10, -35, 100], ['indiska oceanen', -15, 80, 100],
    ['canberra', -35.28, 149.13, 14], ['ottawa', 45.42, -75.7, 14], ['brasília', -15.79, -47.88, 24], ['ankara', 39.93, 32.86, 14], ['bern', 46.95, 7.45, 8],
    ['wellington', -41.29, 174.78, 12], ['tokyo', 35.68, 139.69, 12], ['kairo', 30.04, 31.24, 14], ['buenos aires', -34.6, -58.38, 14], ['rabat', 34.02, -6.84, 12],
    ['abuja', 9.08, 7.4, 14], ['nairobi', -1.29, 36.82, 14], ['bangkok', 13.76, 100.5, 14], ['hanoi', 21.03, 105.85, 14], ['seoul', 37.57, 126.98, 10],
    ['new delhi', 28.61, 77.21, 16], ['islamabad', 33.69, 73.05, 14], ['naypyidaw', 19.76, 96.08, 14], ['astana', 51.17, 71.43, 20], ['reykjavik', 64.15, -21.94, 10],
    ['oslo', 59.91, 10.75, 10], ['helsingfors', 60.17, 24.94, 10], ['köpenhamn', 55.68, 12.57, 8], ['warszawa', 52.23, 21.01, 12], ['budapest', 47.5, 19.04, 10],
    ['wien', 48.21, 16.37, 10], ['prag', 50.08, 14.44, 10], ['aten', 37.98, 23.73, 10], ['lissabon', 38.72, -9.14, 10], ['dublin', 53.35, -6.26, 8],
    ['tallinn', 59.44, 24.75, 8], ['riga', 56.95, 24.11, 8], ['vilnius', 54.69, 25.28, 8], ['kyiv', 50.45, 30.52, 14], ['bukarest', 44.43, 26.1, 10],
    ['sofia', 42.7, 23.32, 10], ['zagreb', 45.81, 15.98, 8], ['belgrad', 44.79, 20.45, 8], ['lima', -12.05, -77.04, 14], ['santiago', -33.45, -70.67, 12],
    ['bogotá', 4.71, -74.07, 14], ['havanna', 23.11, -82.37, 10], ['mexico city', 19.43, -99.13, 14], ['addis abeba', 9.03, 38.74, 14], ['accra', 5.6, -0.19, 12],
    ['dodoma', -6.17, 35.74, 16], ['yamoussoukro', 6.82, -5.28, 12], ['teheran', 35.69, 51.39, 14], ['bagdad', 33.31, 44.36, 14], ['riyadh', 24.71, 46.68, 18],
    ['kuala lumpur', 3.14, 101.69, 12], ['manila', 14.6, 120.98, 12], ['jakarta', -6.21, 106.85, 14], ['katmandu', 27.72, 85.32, 10], ['ulan bator', 47.89, 106.91, 18],
    ['kabul', 34.53, 69.17, 12], ['stockholm', 59.33, 18.07, 10], ['paris', 48.86, 2.35, 10], ['berlin', 52.52, 13.4, 10], ['rom', 41.9, 12.5, 10],
    ['madrid', 40.42, -3.7, 10], ['london', 51.51, -0.13, 8], ['moskva', 55.76, 37.62, 14], ['peking', 39.9, 116.41, 14], ['washington', 38.9, -77.04, 10]
  ];
  var ALIAS = { 'usa': 'US', 'förenta staterna': 'US', 'förenade kungariket': 'GB', 'england': 'GB', 'skottland': 'GB', 'holland': 'NL', 'burma': 'MM', 'tjeckien': 'CZ', 'kongo': 'CD', 'vitryssland': 'BY' };
  var GEO = /huvudstad|\bland\b|länder|berg|sjö|flod|\bhav\b|\bön\b|öar|ö\b|öken|kontinent|\bstad|ligger|vattenfall|gräns|graven|djup|högst|störst|minst|längst|nationalpark|befolkning|invånare|belägen|regering/i;

  function laddaData() {
    if (data || !window.QRKartaData) return !!data;
    data = window.QRKartaData; lander = []; platser = [];
    data.l.forEach(function (c) { lander.push({ iso: c[0], namn: c[1], d: c[2], bb: c[3], n: c[1].toLowerCase() }); });
    Object.keys(ALIAS).forEach(function (a) { var c = lander.filter(function (x) { return x.iso === ALIAS[a]; })[0]; if (c) lander.push({ iso: c.iso, namn: c.namn, d: null, bb: c.bb, n: a, alias: true }); });
    lander.sort(function (a, b) { return b.n.length - a.n.length; });
    P.forEach(function (p) { platser.push({ n: p[0], lat: p[1], lon: p[2], b: p[3] }); });
    platser.sort(function (a, b) { return b.n.length - a.n.length; });
    return true;
  }
  var bokst = 'a-zåäöéèüøæ';
  var reCache = {};
  function re(n) { return reCache[n] || (reCache[n] = new RegExp('(^|[^' + bokst + '])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s)?(?![' + bokst + '])', 'i')); }
  function hitta(lista, text) { for (var i = 0; i < lista.length; i++) if (re(lista[i].n).test(text)) return lista[i]; return null; }
  function ren(s) { return String(s == null ? '' : s).replace(/^[A-D]\)\s*/, ''); }

  // Vad ska visas? Svaret väger tyngre än frågan. Returnerar {land, plats} eller null.
  function analysera(q) {
    if (!laddaData() || !q) return null;
    var fraga = String(q.question || ''), svar = ren(q.options && q.options[q.correct]);
    var landSvar = hitta(lander, svar), platsSvar = hitta(platser, svar);
    var landFraga = hitta(lander, fraga), platsFraga = hitta(platser, fraga);
    // Utan geografiord i frågan krävs att själva svaret är ett land eller en plats (annars blir "Vilken sång handlar om Italien?" en karta).
    var geo = GEO.test(fraga);
    if (!geo && !(landSvar || platsSvar)) return null;
    var land = landSvar || (geo ? landFraga : null), plats = platsSvar || (geo ? platsFraga : null);
    if (landSvar && !platsSvar && geo && platsFraga && !platsSvar) plats = null;
    if (!land && !plats) return null;
    return { land: land, plats: plats };
  }

  function el(namn, attr) { var e = document.createElementNS(NS, namn); for (var k in attr) e.setAttribute(k, attr[k]); return e; }
  function lugn() { try { return document.documentElement.classList.contains('qr-lugn') || document.body.classList.contains('qr-lugn') || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  // Mål-vy (x, y, bredd) i kartans koordinater; höjden är alltid bredd/2.
  function mal(a) {
    var cx, cy, w;
    if (a.plats) { cx = a.plats.lon + 180; cy = 90 - a.plats.lat; w = a.plats.b; }
    else { var b = a.land.bb; cx = (b[0] + b[2]) / 2; cy = (b[1] + b[3]) / 2; w = Math.max((b[2] - b[0]) * 1.5, (b[3] - b[1]) * 3, 14); }
    if (a.plats && a.land) { var bb = a.land.bb; w = Math.max(bb[2] - bb[0], (bb[3] - bb[1]) * 2) * 1.4; cx = (bb[0] + bb[2]) / 2; cy = (bb[1] + bb[3]) / 2; }   // land + stad: ramen följer landet, nålen visar staden
    w = Math.min(360, Math.max(6, w)); var h = w / 2;
    cx = Math.min(360 - w / 2, Math.max(w / 2, cx)); cy = Math.min(180 - h / 2, Math.max(h / 2, cy));
    return [cx - w / 2, cy - h / 2, w, h];
  }

  function bygg(q) {
    var a = analysera(q); if (!a) return null;
    var wrap = document.createElement('div'); wrap.className = 'qr-karta';
    var svg = el('svg', { viewBox: '0 0 360 180', role: 'img', preserveAspectRatio: 'xMidYMid slice' });
    var namn = a.plats ? a.plats.n : a.land.namn;
    namn = namn.charAt(0).toUpperCase() + namn.slice(1);
    svg.setAttribute('aria-label', 'Karta: ' + namn);
    svg.appendChild(el('rect', { x: -400, y: -200, width: 1200, height: 600, fill: 'rgba(38,230,255,.07)' }));
    var g = el('g', {});
    var markIso = a.land ? a.land.iso : null;
    lander.forEach(function (c) {
      if (!c.d || c.alias) return;
      var p = el('path', { d: c.d, fill: c.iso === markIso ? 'var(--relic-glow,#fd9000)' : 'rgba(255,255,255,.16)', stroke: c.iso === markIso ? '#fff' : 'rgba(255,255,255,.28)', 'stroke-width': c.iso === markIso ? '1.4' : '.5', 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' });
      g.appendChild(p);
    });
    svg.appendChild(g);
    var m = mal(a);
    if (a.plats) {
      var x = a.plats.lon + 180, y = 90 - a.plats.lat, r = Math.max(m[2] / 70, .5);
      var pul = el('circle', { cx: x, cy: y, r: r * 2.2, fill: 'none', stroke: '#ff2d55', 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' });
      if (!lugn()) { var an = el('animate', { attributeName: 'r', values: (r * 1.2) + ';' + (r * 4) + ';' + (r * 1.2), dur: '1.6s', repeatCount: 'indefinite' }); pul.appendChild(an); var an2 = el('animate', { attributeName: 'opacity', values: '1;0;1', dur: '1.6s', repeatCount: 'indefinite' }); pul.appendChild(an2); }
      svg.appendChild(pul); svg.appendChild(el('circle', { cx: x, cy: y, r: r, fill: '#ff2d55', stroke: '#fff', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }));
    }
    wrap.appendChild(svg);
    var bild = document.createElement('div'); bild.className = 'qr-karta-namn qr-egen'; bild.textContent = '📍 ' + namn; wrap.appendChild(bild);
    // Flygning in: från hela världen till platsen (hoppas över vid lugn rörelse).
    if (lugn()) svg.setAttribute('viewBox', m.join(' '));
    else {
      var fran = [0, 0, 360, 180], start = null, dur = 2200;
      var steg = function (t) {
        if (!svg.isConnected && start !== null) return;
        if (start === null) start = t; var k = Math.min(1, (t - start) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        // Flyg i log-skala för bredden så att zoomen känns jämn.
        var w = Math.exp(Math.log(fran[2]) + (Math.log(m[2]) - Math.log(fran[2])) * e), h = w / 2;
        var cx = (fran[0] + fran[2] / 2) + ((m[0] + m[2] / 2) - (fran[0] + fran[2] / 2)) * e, cy = (fran[1] + fran[3] / 2) + ((m[1] + m[3] / 2) - (fran[1] + fran[3] / 2)) * e;
        svg.setAttribute('viewBox', (cx - w / 2) + ' ' + (cy - h / 2) + ' ' + w + ' ' + h);
        if (k < 1) requestAnimationFrame(steg);
      };
      setTimeout(function () { requestAnimationFrame(steg); }, 350);
    }
    return wrap;
  }

  function stilar() {
    if (document.getElementById('qr-karta-css')) return;
    var s = document.createElement('style'); s.id = 'qr-karta-css';
    s.textContent = '.qr-karta{margin:10px 0 12px;border-radius:12px;overflow:hidden;background:rgba(6,10,8,.55);border:1px solid rgba(255,255,255,.1)}' +
      '.qr-karta svg{display:block;width:100%;aspect-ratio:2/1;height:auto}' +
      '.qr-karta-namn{padding:5px 10px;font-size:12px;font-weight:800;letter-spacing:.4px;color:var(--text-dim,#aab)}' +
      '.qr-lk .qr-karta{max-width:420px}';
    document.head.appendChild(s);
  }
  function fran(q) { try { stilar(); return bygg(q); } catch (e) { try { console.warn('karta', e); } catch (x) {} return null; } }

  window.QRKarta = { fran: fran, analysera: analysera };

  // Facitkortet: kartan läggs före "Fick du det"-knappen. Kedjar efter tidigare tillägg.
  var fore = window.QRForklarExtra;
  window.QRForklarExtra = function (kort, q, g) {
    try { if (fore) fore.call(this, kort, q, g); } catch (e) {}
    try {
      var k = fran(q); if (!k) return;
      var text = kort.querySelector('.qf-text'), ok = kort.querySelector('#qr-forklar-ok');
      if (text && text.nextSibling) kort.insertBefore(k, text.nextSibling); else if (ok) kort.insertBefore(k, ok); else kort.appendChild(k);
    } catch (e) {}
  };
  // Biblioteket ("Mina quiz" → läs som kort): kartan visas när ett kort öppnas. Frågan läses ur kortets text.
  document.addEventListener('click', function (ev) {
    var kort = ev.target && ev.target.closest && ev.target.closest('.qr-lk'); if (!kort) return;
    setTimeout(function () {
      if (!kort.classList.contains('oppen') || kort.querySelector('.qr-karta')) return;
      var b = kort.querySelector('b'), r = kort.querySelector('.ratt'); if (!b || !r) return;
      var q = { question: b.textContent.replace(/^\d+\.\s*/, ''), options: [r.textContent.replace(/^✓\s*/, '')], correct: 0 };
      var k = fran(q), svar = kort.querySelector('.qr-lk-svar'); if (k && svar) svar.insertBefore(k, svar.querySelector('button') || null);
    }, 0);
  }, true);
})();
