/* Quiz Rush – Dagens nya frågor (2026-12-28).
 *
 * En knapp på hemskärmen (bland Miljonär- och Världen-knapparna) som spelar dagens nya frågor, ca 10 per dag.
 * Frågorna byggs en gång per dag av dagliga/dagligt.mjs ur Open Trivia DB (CC BY-SA 4.0) och Wikidata (CC0)
 * och ligger som statiska filer i dagliga/d/ (index.json + YYYY-MM-DD.json). Ingen AI, inget nätanrop utom filerna.
 * Frågor man fått sparas som hashar (samma hash som miljonar.js) i quizrush_dagliga_sedda, så ingen kommer igen.
 * «NY»-märket visas så länge det finns osedda frågor. Ett fel här stoppar aldrig övriga spelet.
 */
(function () {
  'use strict';
  var BAS = 'dagliga/d/';
  var SEDDA = 'quizrush_dagliga_sedda';
  var MAX = 10;
  var indexP = null;

  function sv() { try { return !!(window.QRSprak && window.QRSprak.nu() === 'sv'); } catch (e) { return false; } }
  function toast(t) { try { if (window.QRPro && window.QRPro.toast) window.QRPro.toast(t); } catch (e) {} }
  function slump(n) { return Math.floor(Math.random() * n); }
  function blanda(a) { for (var i = a.length - 1; i > 0; i--) { var j = slump(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hash(s) { s = String(s).toLowerCase().replace(/\s+/g, ' ').trim(); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function seddaLas() { try { var o = JSON.parse(localStorage.getItem(SEDDA) || '[]'); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
  function seddaSpara(a) { try { localStorage.setItem(SEDDA, JSON.stringify(a.slice(-3000))); } catch (e) {} }

  function hamta(url) {
    return fetch(url, { cache: 'default' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  }
  function index() { return indexP || (indexP = hamta(BAS + 'index.json').catch(function (e) { indexP = null; throw e; })); }

  /** Rad i filen: [fråga, rätt, fel1, fel2, fel3, kategori, språk, källa] */
  function tillSpelfraga(rad, datum) {
    var alt = rad.slice(1, 5), ordning = blanda([0, 1, 2, 3]);
    return {
      question: rad[0],
      options: ordning.map(function (i) { return alt[i]; }),
      correct: ordning.indexOf(0),
      explanation: '',
      topic: rad[5] || (sv() ? 'Allmänbildning' : 'General knowledge'),
      _dag: datum, _hash: hash(rad[0]), _kalla: rad[7] || ''
    };
  }

  /** Osedda frågor, nyaste dagen först. Returnerar högst max. */
  function osedda(max, markera) {
    return index().then(function (idx) {
      var dagar = (idx.dagar || []).slice().sort().reverse().slice(0, 30);
      var set = {}; seddaLas().forEach(function (h) { set[h] = 1; });
      var ut = [], i = 0;
      var nasta = function () {
        if (ut.length >= max || i >= dagar.length) return ut;
        var d = dagar[i++];
        return hamta(BAS + d + '.json').then(function (o) {
          var rader = blanda((o.fragor || []).filter(function (r) { return r && r.length >= 5 && !set[hash(r[0])] && !(window.QRSedda && window.QRSedda.har(r[0])); }));
          rader.slice(0, max - ut.length).forEach(function (r) { ut.push(tillSpelfraga(r, d)); });
        }, function () {}).then(nasta);
      };
      return nasta();
    }).then(function (ut) {
      if (markera) { var s = seddaLas(); ut.forEach(function (q) { if (s.indexOf(q._hash) < 0) s.push(q._hash); try { if (window.QRSedda) window.QRSedda.markera(q.question); } catch (e) {} }); seddaSpara(s); }
      return ut;
    });
  }

  function stilar() {
    if (document.getElementById('qr-dag-css')) return;
    var s = document.createElement('style'); s.id = 'qr-dag-css';
    s.textContent =
      '.qr-fardiga-rad button[data-dagliga]{position:relative}' +
      '.qr-dag-ny{position:absolute;top:5px;right:6px;padding:1px 6px;border-radius:999px;background:var(--relic-glow,#fd9000);color:#101010;font-size:10px;font-weight:900;letter-spacing:.5px}' +
      '.qr-dag-kallor{margin:8px 2px 0;font-size:11px;line-height:1.4;color:var(--text-dim,#9aa7b5)}' +
      '.qr-dag-kallor a{color:inherit;text-decoration:underline}' +
      '.qr-dag-res{margin:10px auto 0;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);font-size:11px;text-align:center;max-width:520px;color:var(--text-dim,#9aa7b5)}' +
      '.qr-dag-res a{color:inherit;text-decoration:underline}';
    document.head.appendChild(s);
  }

  function lank(text, url) { var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = text; return a; }
  /** Källhänvisning (CC BY-SA 4.0 kräver namn, licens och länk). */
  function kallrad(klass) {
    var d = document.createElement('div'); d.className = klass + ' qr-egen';
    d.appendChild(document.createTextNode(sv() ? 'Dagens frågor: ' : 'Daily questions: '));
    d.appendChild(lank('Open Trivia DB', 'https://opentdb.com')); d.appendChild(document.createTextNode(' ('));
    d.appendChild(lank('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/')); d.appendChild(document.createTextNode(') · '));
    d.appendChild(lank('Wikidata', 'https://www.wikidata.org')); d.appendChild(document.createTextNode(' ('));
    d.appendChild(lank('CC0', 'https://creativecommons.org/publicdomain/zero/1.0/')); d.appendChild(document.createTextNode(')'));
    return d;
  }

  var resObs = null;
  function resultatKalla() {
    var scr = document.getElementById('results-screen'); if (!scr || !window.MutationObserver) return;
    if (resObs) return;
    resObs = new MutationObserver(function () {
      if (!scr.classList.contains('active')) return;
      try {
        var g = document.getElementById('qr-dag-res'); if (g) g.remove();
        var cg = window.curGame || (typeof curGame !== 'undefined' ? curGame : null);
        if (!cg || !cg.qs || !cg.qs[0] || !cg.qs[0]._dag) return;
        var hero = document.getElementById('result-hero'); if (!hero) return;
        var r = kallrad('qr-dag-res'); r.id = 'qr-dag-res'; hero.appendChild(r);
      } catch (e) {}
    });
    resObs.observe(scr, { attributes: true, attributeFilter: ['class'] });
  }

  function starta() {
    stilar();
    osedda(MAX, true).then(function (qs) {
      if (!qs.length) { toast(sv() ? 'Du har spelat alla nya frågor. Nya kommer imorgon.' : 'You have played all the new questions. More tomorrow.'); uppdateraMarke(); return; }
      resultatKalla();
      launchGame(qs, { kalla: 'dagliga' });
      uppdateraMarke();
    }).catch(function (e) {
      toast(sv() ? 'Kunde inte hämta dagens frågor. Kolla nätet och försök igen.' : 'Could not load the daily questions. Check your connection and try again.');
      try { console.warn('dagliga', e); } catch (x) {}
    });
  }

  function uppdateraMarke() {
    osedda(1, false).then(function (l) {
      document.querySelectorAll('[data-dagliga]').forEach(function (b) {
        var m = b.querySelector('.qr-dag-ny');
        if (l.length && !m) { m = document.createElement('em'); m.className = 'qr-dag-ny'; m.style.fontStyle = 'normal'; m.textContent = sv() ? 'NY' : 'NEW'; b.appendChild(m); }
        else if (!l.length && m) m.remove();
      });
    }, function () {});
  }

  function knappar(rad, svenska) {
    stilar();
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-dagliga', '1');
    b.title = svenska ? 'Ca 10 nya frågor varje dag, aldrig samma igen' : 'About 10 new questions every day, never repeated';
    var i = document.createElement('i'); i.textContent = '\u2728'; b.appendChild(i);
    var s = document.createElement('span'); s.className = 'qr-egen'; s.textContent = svenska ? 'Dagens nya frågor' : 'New questions today'; b.appendChild(s);
    b.addEventListener('click', function () { try { if (window.lasUppLjud) window.lasUppLjud(); } catch (e) {} starta(); });
    rad.appendChild(b);
    // Källor under raden när kortet satts ihop (CC BY-SA kräver attribution).
    setTimeout(function () {
      try { var kort = rad.parentNode; if (kort && !kort.querySelector('.qr-dag-kallor')) kort.appendChild(kallrad('qr-dag-kallor')); } catch (e) {}
    }, 0);
    uppdateraMarke();
  }

  window.QRDagliga = { knappar: knappar, starta: starta, _osedda: osedda, _hash: hash };
})();
