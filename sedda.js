/* Quiz Rush – gemensamt lager för «sedda frågor» (2026-12-28).
 *
 * Regeln: en användare får aldrig samma fråga två gånger, i något läge (egna AI-frågor, bibliotek, Miljonär, Världen,
 * demo/inbyggda frågor), UTOM i ett uttryckligt repetitionsflöde (Leitner, se index.html) eller när användaren själv
 * trycker «repetera»/«Börja om». Alla frågekällor frågar därför det här lagret innan en fråga visas eller dras.
 *
 * Lagring: localStorage 'quizrush_sedda_v1' = {v:1, m:{<hash>: <minuter sedan 1970>}}. Hashen är en kort hash av
 * normaliserad frågetext (aldrig själva texten; samma hash som Miljonärsläget använder). Världens frågor har samma
 * mall-text för tusentals bilder och nycklas på sin egen radhash med prefixet «v». Tak 20 000, äldsta först ut.
 * De äldre listorna (quizrush_miljonar_sedda, quizrush_varld_sedda, quizrush_bank) läses in en gång av migrera()
 * och rörs aldrig: inget raderas.
 *
 * Inga beroenden. Ett fel här får aldrig stoppa spelet (allt står i try).
 */
(function (global) {
  'use strict';
  var KEY = 'quizrush_sedda_v1', TAK = 20000;
  var lager = null;

  function rd(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? null : v; } catch (e) { return null; } }
  function nuMin() { return Math.floor(Date.now() / 60000); }
  function sv() { try { return !!(global.QRSprak && global.QRSprak.nu() === 'sv') || /^sv/i.test(document.documentElement.lang || ''); } catch (e) { return false; } }

  /** Samma hash som Miljonärsläget (gemener, ett blanksteg mellan orden, djb2 i base 36). */
  function hash(s) { s = String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }

  function las() {
    if (lager) return lager;
    var o = rd(KEY);
    lager = { v: 1, m: (o && o.m && typeof o.m === 'object') ? o.m : {} };
    if (!o) { migrera(); }
    return lager;
  }
  function spara() {
    if (!lager) return;
    var m = lager.m, n = Object.keys(m);
    if (n.length > TAK) {          // äldst först ut (lägst tidsstämpel; migrerade poster har 0)
      n.sort(function (a, b) { return (m[a] || 0) - (m[b] || 0); });
      for (var i = 0; i < n.length - TAK; i++) delete m[n[i]];
    }
    try { localStorage.setItem(KEY, JSON.stringify(lager)); }
    catch (e) {                    // full lagring: släpp de äldsta 20 % och försök en gång till
      try {
        var k = Object.keys(m).sort(function (a, b) { return (m[a] || 0) - (m[b] || 0); });
        for (var j = 0; j < Math.ceil(k.length * 0.2); j++) delete m[k[j]];
        localStorage.setItem(KEY, JSON.stringify(lager));
      } catch (e2) { /* gäller då bara i den här sessionen */ }
    }
  }
  /** En gång: läs in det äldre versioner redan sparat. Raderar inget. */
  function migrera() {
    try {
      var L = las0(), m = L.m;
      var mi = rd('quizrush_miljonar_sedda') || {};
      Object.keys(mi).forEach(function (n) { (Array.isArray(mi[n]) ? mi[n] : []).forEach(function (h) { if (!(h in m)) m[h] = 0; }); });
      var va = rd('quizrush_varld_sedda') || {};
      Object.keys(va).forEach(function (k) { (Array.isArray(va[k]) ? va[k] : []).forEach(function (h) { if (!(('v' + h) in m)) m['v' + h] = 0; }); });
      var dg = rd('quizrush_dagliga_sedda') || [];
      (Array.isArray(dg) ? dg : []).forEach(function (h) { if (!(h in m)) m[h] = 0; });
      var bk = rd('quizrush_bank') || {};
      Object.keys(bk).forEach(function (k) {
        var p = bk[k], t = p && p.q && p.q.question;
        if (t) { var h = hash(t); if (!(h in m)) m[h] = p.senast ? (Math.floor(Date.parse(p.senast) / 60000) || 0) : 0; }
      });
      spara();
    } catch (e) { /* migreringen är en bonus, aldrig ett krav */ }
  }
  function las0() { if (!lager) lager = { v: 1, m: (function () { var o = rd(KEY); return (o && o.m && typeof o.m === 'object') ? o.m : {}; })() }; return lager; }

  function harHash(h) { try { return !!h && Object.prototype.hasOwnProperty.call(las().m, h); } catch (e) { return false; } }
  function har(text) { return harHash(hash(text)); }
  function markeraHash(h) {
    try { if (!h) return; var m = las().m; if (!m[h]) { m[h] = nuMin(); spara(); } } catch (e) {}
  }
  function markera(text) { markeraHash(hash(text)); }
  /** Glöm hashar. Bara när användaren själv valt «Börja om». */
  function tabort(lista) { try { var m = las().m; (lista || []).forEach(function (h) { delete m[h]; }); spara(); } catch (e) {} }
  function antal() { try { return Object.keys(las().m).length; } catch (e) { return 0; } }
  function nollstall() { lager = null; try { localStorage.removeItem(KEY); } catch (e) {} }

  // ---------------------------------------------------------------- «alla frågor sedda»: användaren väljer själv
  /** o = {text, borjaOm(), repetera(), antalRep}. Ingen tyst nollställning: knapparna är användarens val. */
  function slut(o) {
    try {
      o = o || {};
      var g = document.getElementById('qr-sedda-dlg'); if (g) g.remove();
      if (!document.getElementById('qr-sedda-css')) {
        var st = document.createElement('style'); st.id = 'qr-sedda-css';
        st.textContent = '#qr-sedda-dlg{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:14px}' +
          '#qr-sedda-dlg .kort{width:min(420px,94vw);background:#10161d;border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:18px;color:#f7f7f3;font-family:"Be Vietnam Pro",sans-serif;text-align:center}' +
          '#qr-sedda-dlg h3{margin:0 0 8px;font-size:20px}#qr-sedda-dlg p{margin:0 0 14px;font-size:14px;line-height:1.45;opacity:.9}' +
          '#qr-sedda-dlg .rad{display:flex;gap:8px;flex-direction:column}#qr-sedda-dlg button{padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#1b2530;color:#f7f7f3;font-size:15px;font-weight:700;cursor:pointer}' +
          '#qr-sedda-dlg button.ja{background:#fd9000;color:#101010;border-color:#fd9000}';
        document.head.appendChild(st);
      }
      var S = sv();
      var d = document.createElement('div'); d.id = 'qr-sedda-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      var k = document.createElement('div'); k.className = 'kort';
      var h = document.createElement('h3'); h.textContent = S ? 'Du har sett alla frågor' : 'You have seen every question'; k.appendChild(h);
      var p = document.createElement('p'); p.textContent = o.text || ''; k.appendChild(p);
      var r = document.createElement('div'); r.className = 'rad';
      var knapp = function (id, txt, klass, fn) {
        var b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = txt; if (klass) b.className = klass;
        b.addEventListener('click', function () { d.remove(); try { if (fn) fn(); } catch (e) {} }); r.appendChild(b); return b;
      };
      var forst = null;
      if (o.borjaOm) forst = knapp('qr-sedda-om', S ? '🔁 Börja om' : '🔁 Start over', 'ja', o.borjaOm);
      if (o.repetera && o.antalRep > 0) knapp('qr-sedda-rep', (S ? '🎯 Repetera svaga frågor (' : '🎯 Repeat weak questions (') + o.antalRep + (S ? ' förfallna)' : ' due)'), '', o.repetera);
      var stang = knapp('qr-sedda-stang', S ? 'Stäng' : 'Close', '', null);
      k.appendChild(r); d.appendChild(k); document.body.appendChild(d);
      try { (forst || stang).focus(); } catch (e) {}
    } catch (e) { /* ingen ruta får stoppa spelet */ }
  }

  global.QRSedda = {
    hash: hash, har: har, harHash: harHash, markera: markera, markeraHash: markeraHash, tabort: tabort, antal: antal,
    migrera: migrera, slut: slut, TAK: TAK, KEY: KEY,
    _las: las, _nollstall: nollstall
  };
})(typeof window !== 'undefined' ? window : this);
