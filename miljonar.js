/* Quiz Rush – Miljonärsläget (2026-12-26).
 *
 * Två lägen ur en stor bank med egenskrivna allmänbildningsfrågor i miljonärsstil (miljonar/d/*.json):
 *   - Miljonärsstegen: 15 frågor, en per nivå, från 1 000 kr till 1 000 000 kr. Svårigheten stiger för varje
 *     rätt svar. Ett fel svar avslutar rundan; man går hem med den senaste säkra nivån (5 och 10).
 *   - Slumpad övning: frågor från alla nivåer i blandad ordning, så många som spelaren valt (10/20/40 ...).
 * Banken hämtas i små skärvor (ca 70 frågor) först när de behövs; frågor man redan fått sparas som «sedda» så att
 * nästa runda ger nya frågor tills hela nivån är genomgången. Allt är statiska filer: ingen AI, inget nätanrop utom filerna.
 *
 * Filen laddas före spelet och bygger bara på globalerna launchGame, QuizGame och QRSprak när spelaren trycker.
 * Ett fel här stoppar aldrig övriga spelet (varje del står i try).
 */
(function () {
  'use strict';
  var NIVAER = 15;
  var STEG = [1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 75000, 100000, 150000, 250000, 400000, 600000, 1000000];
  var SAKRA = [5, 10]; // nivå 5 (10 000 kr) och nivå 10 (100 000 kr) är säkra
  var SEDDA = 'quizrush_miljonar_sedda';
  var BAS = 'miljonar/d/';

  var cache = {};       // adress -> Promise<array>
  var metaP = null;

  function sv() { try { return !!(window.QRSprak && window.QRSprak.nu() === 'sv'); } catch (e) { return false; } }
  function kr(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0kr'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function slump(n) { return Math.floor(Math.random() * n); }
  function blanda(a) { for (var i = a.length - 1; i > 0; i--) { var j = slump(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function toast(t) { try { if (window.QRPro && window.QRPro.toast) window.QRPro.toast(t); } catch (e) {} }

  function hamta(url) {
    if (!cache[url]) {
      cache[url] = fetch(url, { cache: 'default' }).then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return r.json();
      }).catch(function (e) { delete cache[url]; throw e; });
    }
    return cache[url];
  }
  function meta() { return metaP || (metaP = hamta(BAS + 'meta.json').catch(function (e) { metaP = null; throw e; })); }

  // ---- sedda frågor (lagras som korta hashar per nivå, aldrig själva texten)
  function hash(s) { s = String(s).toLowerCase().replace(/\s+/g, ' ').trim(); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function seddaLas() { try { var o = JSON.parse(localStorage.getItem(SEDDA) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function seddaSpara(o) { try { localStorage.setItem(SEDDA, JSON.stringify(o)); } catch (e) {} }

  /** En fråga på nivå n som spelaren inte sett. Inga osedda kvar: avvisar med e.slut (ingen tyst nollställning, användaren väljer själv). utom = hashar som redan ligger i rundan. */
  function seddSomSedd(h) { try { return !!(window.QRSedda && window.QRSedda.harHash(h)); } catch (e) { return false; } }
  function franNiva(n, m, utom) {
    var info = m.niva[n];
    if (!info) return Promise.reject(new Error('nivå saknas ' + n));
    var sedda = seddaLas(), set = {}; (sedda[n] || []).forEach(function (h) { set[h] = 1; });
    var ordning = blanda(Array.from({ length: info.s }, function (_, i) { return i + 1; }));
    var forsok = function (i) {
      if (i >= ordning.length) { var e = new Error('slut på osedda frågor på nivå ' + n); e.slut = { niva: n }; return Promise.reject(e); }
      return hamta(BAS + 'L' + pad(n) + '-' + ordning[i] + '.json').then(function (lista) {
        var kandidater = lista.filter(function (q) { var h = hash(q[0]); return !set[h] && !utom[h] && !seddSomSedd(h); });
        if (!kandidater.length) return forsok(i + 1);
        var val = kandidater[slump(kandidater.length)];
        var s2 = seddaLas(), l2 = s2[n] || (s2[n] = []), h2 = hash(val[0]);
        if (l2.indexOf(h2) < 0) { l2.push(h2); seddaSpara(s2); }     // sedd redan när den dras: även avbrutna rundor räknas, ingen repris
        try { if (window.QRSedda) window.QRSedda.markeraHash(h2); } catch (e) {}
        return val;
      });
    };
    return forsok(0);
  }
  /** Användaren väljer «Börja om» på nivå n (eller 'alla'): bara då rensas de sedda frågorna på nivån. */
  function borjaOmNiva(n) {
    var s = seddaLas();
    Object.keys(s).forEach(function (k) { if (n === 'alla' || String(k) === String(n)) delete s[k]; });
    seddaSpara(s);
    // Även hashar som bara kom in via andra lägen (delat lager) ska bort för just de här frågorna, annars står nivån kvar som slut.
    return meta().then(function (m) {
      var jobb = [];
      for (var k = 1; k <= NIVAER; k++) {
        if (!(n === 'alla' || String(k) === String(n)) || !m.niva[k]) continue;
        for (var i = 1; i <= m.niva[k].s; i++) jobb.push(hamta(BAS + 'L' + pad(k) + '-' + i + '.json').then(function (l) { return l.map(function (q) { return hash(q[0]); }); }, function () { return []; }));
      }
      return Promise.all(jobb).then(function (r) { var alla = []; r.forEach(function (x) { alla = alla.concat(x); }); try { if (window.QRSedda) window.QRSedda.tabort(alla); } catch (e) {} return alla.length; });
    });
  }

  function tillSpelfraga(rad, n, m) {
    // rad = [fråga, rätt, fel1, fel2, fel3, kategoriIndex]; rätt svar står först och blandas här
    var alt = rad.slice(1, 5), ordning = blanda([0, 1, 2, 3]);
    return {
      question: rad[0],
      options: ordning.map(function (i) { return alt[i]; }),
      correct: ordning.indexOf(0),
      explanation: '',
      topic: (m.kategorier && m.kategorier[rad[5]]) || (sv() ? 'Allmänbildning' : 'General knowledge'),
      _milj: n,
      _hash: hash(rad[0])
    };
  }

  function markeraSedda(qs) {
    var s = seddaLas();
    try { qs.forEach(function (q) { if (q._milj && window.QRSedda) window.QRSedda.markeraHash(q._hash); }); } catch (e) {}
    qs.forEach(function (q) { if (!q._milj) return; var a = s[q._milj] || (s[q._milj] = []); if (a.indexOf(q._hash) < 0) a.push(q._hash); });
    seddaSpara(s);
  }

  // ---- bygg en runda
  function byggStege() {
    return meta().then(function (m) {
      var utom = {}, ut = [];
      var steg = function (n) {
        if (n > NIVAER) return ut;
        return franNiva(n, m, utom).then(function (rad) { var q = tillSpelfraga(rad, n, m); utom[q._hash] = 1; ut.push(q); return steg(n + 1); });
      };
      return steg(1);
    });
  }
  function byggOvning(antal) {
    return meta().then(function (m) {
      var utom = {}, ut = [], nivaer = []; for (var n = 1; n <= NIVAER; n++) nivaer.push(n);
      // en i taget, så inga två dubbletter hamnar i samma runda; en nivå utan osedda frågor hoppas över
      var nasta = function (i) {
        if (i >= antal) return ut;
        if (!nivaer.length) { if (ut.length) return ut; var e = new Error('slut på osedda frågor'); e.slut = { niva: 'alla' }; return Promise.reject(e); }
        var niv = nivaer[slump(nivaer.length)];
        return franNiva(niv, m, utom).then(function (rad) { var q = tillSpelfraga(rad, niv, m); utom[q._hash] = 1; ut.push(q); return nasta(i + 1); },
          function (e) { if (e && e.slut) { nivaer.splice(nivaer.indexOf(niv), 1); return nasta(i); } throw e; });
      };
      return nasta(0);
    });
  }

  // ---- krokar i spelet (installeras första gången läget startas)
  var installerat = false, vantande = null;
  function installera() {
    if (installerat) return; installerat = true;
    try {
      var _start = QuizGame.prototype.start;
      QuizGame.prototype.start = function () {
        if (vantande) { this._milj = vantande; vantande = null; if (this._milj.typ === 'stege') { this.hearts = 1; this.maxHearts = 1; } }
        return _start.apply(this, arguments);
      };
      var _visa = QuizGame.prototype._showQ;
      QuizGame.prototype._showQ = function () {
        var ut = _visa.apply(this, arguments);
        try { if (this._milj) etikett(this); else rensaEtikett(); } catch (e) {}
        return ut;
      };
      var _slut = QuizGame.prototype._end;
      QuizGame.prototype._end = function (won) {
        var forst = !this._slut;
        var ut = _slut.apply(this, arguments);
        try {
          if (forst) {
            rensaEtikett();
            var g = document.getElementById('qr-milj-res'); if (g) g.remove();
            if (this._milj) { var sj = this; markeraSedda(sj.qs.slice(0, Math.min(sj.results.length + 1, sj.qs.length))); setTimeout(function () { resultat(sj, won); }, 950); }
          }
        } catch (e) {}
        return ut;
      };
    } catch (e) { try { console.warn('miljonar', e); } catch (x) {} }
  }

  function stilar() {
    if (document.getElementById('qr-milj-css')) return;
    var s = document.createElement('style'); s.id = 'qr-milj-css';
    s.textContent =
      '.q-strip .qr-milj{white-space:nowrap;font-size:12px;font-weight:800;letter-spacing:.3px;color:var(--relic-glow,#fd9000);text-shadow:0 1px 4px rgba(0,0,0,.8)}' +
      '.q-strip .qr-milj.sakra{color:var(--oasis-glow,#26e6ff)}' +
      '.q-strip .q-progress.qr-milj-rad .q-dots{gap:3px;min-width:120px}' +
      '.qr-milj-res{margin:10px auto 0;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);text-align:center;max-width:520px}' +
      '.qr-milj-res b{display:block;font-size:26px;color:var(--relic-glow,#fd9000);margin-bottom:2px}' +
      '.qr-milj-res span{font-size:13px;color:var(--text-dim,#9aa7b5)}';
    document.head.appendChild(s);
  }

  function rensaEtikett() {
    var rad = document.querySelector('#q-strip .q-progress');
    if (!rad) return;
    var gammal = rad.querySelector('.qr-milj'); if (gammal) gammal.remove();
    rad.classList.remove('qr-milj-rad');
  }

  /** Beloppet för aktuell fråga sitter i förloppsraden, mellan prickarna och räknaren (där ryms det utan att täcka HUD:en). */
  function etikett(spel) {
    var m = spel._milj, rad = document.querySelector('#q-strip .q-progress'), tal = document.getElementById('q-count');
    if (!rad || !tal) return;
    var q = spel.qs[spel.cur]; if (!q) return;
    var gammal = rad.querySelector('.qr-milj'); if (gammal) gammal.remove();
    var ruta = document.createElement('span'); ruta.className = 'qr-milj';
    var niv = q._milj || (spel.cur + 1), sakert = m.typ === 'stege' && SAKRA.indexOf(niv) >= 0;
    var text = kr(STEG[niv - 1]);
    if (m.typ !== 'stege') text = (sv() ? 'Nivå ' : 'Level ') + niv + ' · ' + text;
    else if (sakert) text += ' · ' + (sv() ? 'säker nivå' : 'safe level');
    ruta.textContent = text; if (sakert) ruta.classList.add('sakra');
    rad.classList.add('qr-milj-rad');
    rad.insertBefore(ruta, tal);
  }

  function vinst(klaradeNivaer, wonAll) {
    if (wonAll) return STEG[NIVAER - 1];
    var sakert = 0; SAKRA.forEach(function (n) { if (klaradeNivaer >= n) sakert = STEG[n - 1]; });
    return sakert;
  }
  function resultat(spel, won) {
    var m = spel._milj; if (!m) return;
    var hero = document.getElementById('result-hero'); if (!hero) return;
    stilar();
    var klarade = spel.correct;
    var gammal = document.getElementById('qr-milj-res'); if (gammal) gammal.remove();
    var ruta = document.createElement('div'); ruta.id = 'qr-milj-res'; ruta.className = 'qr-milj-res qr-egen';
    var big = document.createElement('b'), sm = document.createElement('span');
    if (m.typ === 'stege') {
      var allt = won && klarade >= NIVAER, p = vinst(klarade, allt);
      big.textContent = allt ? (sv() ? 'MILJONÄR! 1\u00a0000\u00a0000\u00a0kr' : 'MILLIONAIRE! 1,000,000 kr') : (sv() ? 'Du går hem med ' : 'You walk away with ') + kr(p);
      sm.textContent = (sv() ? 'Du klarade ' : 'You cleared ') + klarade + (sv() ? ' av ' : ' of ') + NIVAER + (sv() ? ' nivåer.' : ' levels.') +
        (allt ? '' : (sv() ? ' Säkra nivåer: ' : ' Safe levels: ') + kr(STEG[SAKRA[0] - 1]) + ' / ' + kr(STEG[SAKRA[1] - 1]) + '.');
    } else {
      var hogsta = 0; spel.results.forEach(function (r, i) { var q = spel.qs.filter(function (x) { return x.question === r.question; })[0]; if (r.isCorrect && q && q._milj > hogsta) hogsta = q._milj; });
      big.textContent = klarade + (sv() ? ' rätt' : ' correct');
      sm.textContent = hogsta ? (sv() ? 'Svåraste klarade nivå: ' : 'Hardest level cleared: ') + hogsta + ' (' + kr(STEG[hogsta - 1]) + ')' : (sv() ? 'Slumpad övning ur miljonärsbanken.' : 'Random practice from the millionaire bank.');
    }
    ruta.appendChild(big); ruta.appendChild(sm);
    hero.appendChild(ruta);
    var t = document.getElementById('result-title');
    if (t && m.typ === 'stege') t.textContent = won ? (sv() ? 'MILJONÄR!' : 'MILLIONAIRE!') : (sv() ? 'TACK FÖR SPELET' : 'THANKS FOR PLAYING');
  }

  function starta(typ) {
    stilar();
    var antal = (typeof selectedQCount === 'number' && selectedQCount) || 10;
    var klar = false;
    toast(sv() ? 'Hämtar frågor…' : 'Loading questions…');
    var lovad = typ === 'stege' ? byggStege() : byggOvning(Math.max(5, Math.min(antal, 40)));
    lovad.then(function (qs) {
      if (klar) return; klar = true;
      installera();
      vantande = { typ: typ };
      launchGame(qs, { kalla: 'miljonar', ordning: typ === 'stege' });
    }).catch(function (e) {
      vantande = null;
      if (e && e.slut && window.QRSedda) {
        var niv = e.slut.niva;
        window.QRSedda.slut({
          text: niv === 'alla' ? (sv() ? 'Du har sett alla frågor i miljonärsbanken.' : 'You have seen every question in the millionaire bank.') : (sv() ? 'Du har sett alla frågor på nivå ' + niv + ' (' + kr(STEG[niv - 1]) + ').' : 'You have seen every question on level ' + niv + '.'),
          borjaOm: function () { borjaOmNiva(niv).then(function () { starta(typ); }, function () { starta(typ); }); },
          repetera: function () { try { window.QRPro.repetera(); } catch (x) {} },
          antalRep: (function () { try { return window.QRPro.repAntal().forfallna; } catch (x) { return 0; } })()
        });
        return;
      }
      toast(sv() ? 'Kunde inte hämta frågorna. Kolla nätet och försök igen.' : 'Could not load the questions. Check your connection and try again.');
      try { console.warn('miljonar', e); } catch (x) {}
    });
  }

  function knappar(rad, svenska) {
    var lagg = function (ikon, titel, undertitel, typ) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-miljonar', typ); b.title = undertitel;
      var i = document.createElement('i'); i.textContent = ikon; b.appendChild(i);
      var s = document.createElement('span'); s.className = 'qr-egen'; s.textContent = titel; b.appendChild(s);
      b.addEventListener('click', function () { try { if (window.lasUppLjud) window.lasUppLjud(); } catch (e) {} starta(typ); });
      rad.appendChild(b);
    };
    lagg('\uD83C\uDFC6', svenska ? 'Miljonärsstegen' : 'Millionaire ladder',
      svenska ? '15 frågor från 1 000 kr till 1 000 000 kr. Ett fel avslutar rundan.' : '15 questions from 1,000 kr to 1,000,000 kr. One mistake ends the run.', 'stege');
    lagg('\uD83C\uDFAF', svenska ? 'Miljonär: övning' : 'Millionaire: practice',
      svenska ? 'Slumpade frågor från alla nivåer, så många som du valt.' : 'Random questions from every level, as many as you picked.', 'ovning');
  }

  window.QRMiljonar = { knappar: knappar, starta: starta, STEG: STEG, SAKRA: SAKRA, vinst: vinst, _byggStege: byggStege, _byggOvning: byggOvning };
})();
