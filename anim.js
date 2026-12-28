/* Quiz Rush – animationer & små finesser (2026-12-28).
 * Rör aldrig spelets logik: allt görs med MutationObserver / lätta händelselyssnare på DOM:en
 * (rätt/fel på alternativen, flytande poäng-popups, streak-utrop, haptik på mobil, XP-uppräkning,
 * 3D-fladdrande högupplöst konfetti, mjuk temaväxling och perfekt-runda-firande).
 * Av när prefers-reduced-motion: reduce, dataspar-läge, svag enhet (<=2 GB / <=2 kärnor) eller quizrush_vy.lagfx = true.
 * Ett fel här stoppar aldrig övriga spelet (varje del står i try). */
(function () {
  'use strict';
  var root = document.documentElement;
  var rm = null;
  try { rm = matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) {}
  function lugn() { return !!(rm && rm.matches); }
  function lagfx() {
    try {
      var c = navigator.connection || {};
      var vy = {}; try { vy = JSON.parse(localStorage.getItem('quizrush_vy') || '{}') || {}; } catch (e) {}
      return !!(vy.lagfx || vy.perf === 'low' || c.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2));
    } catch (e) { return false; }
  }
  function uppdatera() { root.classList.toggle('qr-lagfx', lagfx()); }
  uppdatera();
  try { if (rm && rm.addEventListener) rm.addEventListener('change', uppdatera); } catch (e) {}
  function av() { return lugn() || root.classList.contains('qr-lagfx'); }
  function arSv() {
    try {
      var l = new URLSearchParams(location.search).get('lang') || localStorage.getItem('quizrush_sprak') || document.documentElement.lang || '';
      return /^sv/i.test(l);
    } catch (e) { return false; }
  }
  function haptik(monster) {
    if (av()) return;
    try { if (navigator.vibrate) navigator.vibrate(monster); } catch (e) {}
  }

  // ---- confetti: högupplöst (DPR upp till 2x, 1.25x på mobil), 3D-fladder + varierade former, dt-oberoende rAF
  var kor = false;
  var mobil = false;
  try { mobil = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700; } catch (e) {}
  function konfetti(antal, kraft, guld) {
    if (av() || kor) return;
    try {
      var c = document.createElement('canvas'); c.id = 'qr-konfetti';
      var dpr = Math.min(window.devicePixelRatio || 1, mobil ? 1.25 : 2);
      var vw = Math.min(innerWidth, 1200), vh = Math.min(innerHeight, 1200);
      c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr);
      document.body.appendChild(c);
      var g = c.getContext('2d');
      var f = guld
        ? ['#ffd54a', '#ffb300', '#fff3b0', '#ff8a1f', '#ffffff', '#26e6ff']
        : ['#fd9000', '#26e6ff', '#c7ff5e', '#ff2d55', '#ffffff', '#ffd54a'];
      var p = [], n = Math.min(antal || 36, mobil ? 24 : 74);
      for (var i = 0; i < n; i++) {
        p.push({
          x: vw / 2 + (Math.random() - .5) * vw * .34,
          y: vh * .4,
          vx: (Math.random() - .5) * 11.5 * (kraft || 1),
          vy: -Math.random() * 11.5 * (kraft || 1) - 3.2,
          r: 3.2 + Math.random() * 4.2,
          a: Math.random() * 6.28,
          va: (Math.random() - .5) * .34,
          fl: Math.random() * 6.28,
          vfl: .14 + Math.random() * .16,
          form: i % 3, // 0 = rektangel, 1 = cirkel, 2 = diamant
          c: f[i % f.length]
        });
      }
      kor = true; var t0 = performance.now(), prev = t0;
      (function steg(nu) {
        var t = nu - t0;
        var dt = Math.min(Math.max(nu - prev, 1), 40) / 16.667; prev = nu;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, vw, vh);
        if (t > 1400) { c.remove(); kor = false; return; }
        g.globalAlpha = t > 980 ? 1 - (t - 980) / 420 : 1;
        var drag = Math.pow(.985, dt);
        for (var k = 0; k < p.length; k++) {
          var q = p[k];
          q.vy += .37 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.fl += q.vfl * dt; q.vx *= drag;
          var sy = Math.max(.22, Math.abs(Math.cos(q.fl)));
          var cs = Math.cos(q.a) * dpr, sn = Math.sin(q.a) * dpr;
          g.setTransform(cs, sn, -sn * sy, cs * sy, q.x * dpr, q.y * dpr);
          g.fillStyle = q.c;
          if (q.form === 1) { g.beginPath(); g.arc(0, 0, q.r * .65, 0, 6.283); g.fill(); }
          else if (q.form === 2) { g.beginPath(); g.moveTo(0, -q.r); g.lineTo(q.r * .75, 0); g.lineTo(0, q.r); g.lineTo(-q.r * .75, 0); g.closePath(); g.fill(); }
          else { g.fillRect(-q.r, -q.r * .5, q.r * 2, q.r); }
        }
        requestAnimationFrame(steg);
      })(t0);
    } catch (e) { kor = false; }
  }

  function obs(el, opt, fn) { try { if (el && window.MutationObserver) { var m = new MutationObserver(fn); m.observe(el, opt); return m; } } catch (e) {} return null; }
  // Undvik synkron forced reflow (offsetWidth) mitt under 3D-rendering på mobil.
  function visa(el, klass, ms) {
    if (!el) return;
    el.classList.remove(klass);
    requestAnimationFrame(function () {
      if (!el.isConnected) return;
      el.classList.add(klass);
      setTimeout(function () { el.classList.remove(klass); }, ms || 600);
    });
  }

  // ---- Flytande poäng-popup vid rätt alternativ
  function flyPoang(el, text, arFever) {
    if (av() || !el) return;
    try {
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      var d = document.createElement('div');
      d.className = 'qr-flypoang' + (arFever ? ' fever' : '');
      d.textContent = text;
      d.style.left = Math.round(r.left + r.width / 2) + 'px';
      d.style.top = Math.round(r.top + Math.min(20, r.height / 2)) + 'px';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 820);
    } catch (e) {}
  }

  // ---- Streak-kombo-pill (2, 3, 4 i rad, eller FEVER!)
  var komboEl = null, komboTid = null;
  function visaKombo(streak, arFever) {
    if (av() || streak < 2) return;
    try {
      if (komboEl) { komboEl.remove(); komboEl = null; }
      if (komboTid) clearTimeout(komboTid);
      var sv = arSv();
      var txt = arFever
        ? (sv ? '⚡ FEVER ×5!' : '⚡ FEVER ×5!')
        : streak === 4
          ? (sv ? '⚡ 4 i rad — En till för FEVER!' : '⚡ 4 streak — 1 more for FEVER!')
          : streak === 3
            ? (sv ? '🔥 3 i rad — Snyggt!' : '🔥 3 streak — Nice!')
            : (sv ? '🔥 ' + streak + ' i rad!' : '🔥 ' + streak + ' streak!');
      var d = document.createElement('div');
      d.className = 'qr-kombo-pill' + (arFever ? ' fever' : '');
      d.textContent = txt;
      document.body.appendChild(d);
      komboEl = d;
      komboTid = setTimeout(function () { if (d.isConnected) d.remove(); if (komboEl === d) komboEl = null; }, 1450);
    } catch (e) {}
  }

  // ---- Siffer-uppräkning för resultatskärmen
  function raknaUpp(el, slut, prefix, suffix, ms) {
    if (!el || av() || !isFinite(slut) || slut <= 0) return;
    try {
      var t0 = performance.now(), dur = ms || 620;
      (function steg(nu) {
        var k = Math.min(1, (nu - t0) / dur);
        var v = Math.round(slut * (1 - Math.pow(1 - k, 3)));
        el.textContent = (prefix || '') + v.toLocaleString() + (suffix || '');
        if (k < 1) requestAnimationFrame(steg);
      })(t0);
    } catch (e) {}
  }

  function installera() {
    var senastKlick = null;
    // 1) Svar: ny fråga in + upptäck rätt/fel för haptik, flytande poäng och streak-kombo.
    var opts = document.getElementById('q-opts'), qt = document.getElementById('q-text');
    if (opts) {
      opts.addEventListener('pointerdown', function (e) {
        var o = e.target && e.target.closest && e.target.closest('.q-opt');
        if (o) senastKlick = o;
      }, { passive: true });
    }
    // Visuell tryck-puls även med tangent 1-4 på dator
    document.addEventListener('keydown', function (e) {
      if (av() || !opts) return;
      var k = e.key;
      if (k >= '1' && k <= '4') {
        var gs = document.getElementById('game-screen');
        if (!gs || !gs.classList.contains('active')) return;
        var el = opts.children[parseInt(k, 10) - 1];
        if (el && !el.classList.contains('disabled')) { senastKlick = el; visa(el, 'qr-tryck', 150); }
      }
    }, { passive: true });

    var forraPoang = 0;
    obs(opts, { childList: true }, function () {
      senastKlick = null;
      try {
        var g = window.curGame || (typeof curGame !== 'undefined' ? curGame : null);
        if (g && typeof g.score === 'number') forraPoang = g.score;
      } catch (e) {}
      if (av()) return;
      try {
        opts.querySelectorAll('.q-opt').forEach(function (o) { o.classList.add('qr-in'); });
        if (qt) visa(qt, 'qr-in', 400);
        setTimeout(function () { opts.querySelectorAll('.qr-in').forEach(function (o) { o.classList.remove('qr-in'); }); }, 500);
      } catch (e) {}
    });

    // Upptäck när ett svar markeras .correct eller .wrong
    obs(opts, { attributes: true, subtree: true, attributeFilter: ['class'] }, function (muts) {
      try {
        var rattEl = null, felEl = null;
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (!t || !t.classList || !t.classList.contains('q-opt')) continue;
          if (t.classList.contains('wrong') && !t.dataset.qrAn) felEl = t;
          if (t.classList.contains('correct') && !t.dataset.qrAn) rattEl = t;
        }
        if (felEl) {
          felEl.dataset.qrAn = '1';
          if (rattEl) rattEl.dataset.qrAn = '1';
          haptik([22, 32, 22]);
          return;
        }
        if (rattEl) {
          rattEl.dataset.qrAn = '1';
          haptik([12]);
          var g = window.curGame || (typeof curGame !== 'undefined' ? curGame : null);
          var diff = g && typeof g.score === 'number' ? g.score - forraPoang : 0;
          var arFev = !!(g && g.boostActive);
          if (diff > 0) flyPoang(senastKlick || rattEl, (arFev ? '⚡ +' : '+') + diff, arFev);
          if (g && typeof g.streak === 'number' && g.streak >= 2) visaKombo(g.streak, arFev);
          if (g && typeof g.score === 'number') forraPoang = g.score;
        }
      } catch (e) {}
    });

    // 2) Poängräknaren: kort räkneanimation + puls på rutan.
    var ps = document.getElementById('hud-score'), pyta = ps && ps.parentNode, vis = 0, rakna = false, pm = null, lopp = 0;
    function skriv(v) { rakna = true; ps.textContent = v.toLocaleString(); if (pm) pm.takeRecords(); rakna = false; }
    pm = obs(ps, { childList: true, characterData: true, subtree: true }, function () {
      if (rakna) return;
      try {
        var nytt = parseInt(String(ps.textContent).replace(/[^\d-]/g, ''), 10);
        if (isNaN(nytt)) return;
        var min = ++lopp;
        if (av() || nytt <= vis || nytt - vis > 8000) { vis = nytt; return; }
        var fran = vis, t0 = performance.now(); vis = nytt;
        visa(pyta, 'qr-bump', 450);
        skriv(fran);
        (function steg(nu) {
          if (min !== lopp) return;
          var k = Math.min(1, (nu - t0) / 380), v = Math.round(fran + (nytt - fran) * (1 - Math.pow(1 - k, 3)));
          skriv(v);
          if (k < 1) requestAnimationFrame(steg);
        })(t0);
      } catch (e) { rakna = false; }
    });

    // 3) Hjärtan: puls när ett liv går förlorat.
    var hj = document.getElementById('hud-hearts'), hpyta = hj && hj.parentNode, hf = null;
    obs(hj, { childList: true, characterData: true, subtree: true }, function () {
      try { var n = (String(hj.textContent).match(/💖/g) || []).length; if (hf != null && n < hf && !av()) visa(hpyta, 'qr-bump', 500); hf = n; } catch (e) {}
    });

    // 4) Confetti + haptik vid FEVER (5 rätt i rad) och vid bra/perfekt resultat.
    var sh = document.getElementById('streak-hud'), var_ = false;
    obs(sh, { attributes: true, attributeFilter: ['class'] }, function () {
      var nu = sh.classList.contains('boosting');
      if (nu && !var_) { konfetti(38, 1.05, false); haptik([16, 24, 16, 24, 38]); }
      var_ = nu;
    });

    var rs = document.getElementById('results-screen'), aktiv = false;
    obs(rs, { attributes: true, attributeFilter: ['class'] }, function () {
      var nu = rs.classList.contains('active');
      if (nu && !aktiv) {
        try {
          // Städa bort ev. gammalt perfekt-märke
          var gammalt = rs.querySelector('.qr-perfekt-badge'); if (gammalt) gammalt.remove();
          var g = window.curGame || (typeof curGame !== 'undefined' ? curGame : null);
          var tot = g && g.results ? g.results.length : 0;
          var perfekt = tot >= 3 && g.correct === tot;
          if (perfekt) {
            var hero = rs.querySelector('.result-hero');
            if (hero) {
              var b = document.createElement('div');
              b.className = 'qr-perfekt-badge';
              b.textContent = arSv() ? '🏆 Perfekt runda!' : '🏆 Perfect round!';
              hero.appendChild(b);
            }
            setTimeout(function () { konfetti(74, 1.35, true); haptik([18, 26, 18, 26, 45]); }, 320);
          } else if (tot >= 5 && g.correct / tot >= 0.7) {
            setTimeout(function () { konfetti(66, 1.25, false); }, 350);
          }
          // Mjuk uppräkning av XP-talet på resultatskärmen
          var xpEl = document.getElementById('res-xp') || rs.querySelector('.xp-value');
          if (xpEl) {
            var raw = String(xpEl.textContent || '').trim();
            var m = raw.match(/^([+-]?)(\d[\d\s,.]*)(.*)$/);
            if (m) {
              var num = parseInt(m[2].replace(/[^\d]/g, ''), 10);
              if (num > 0 && num < 500000) raknaUpp(xpEl, num, m[1], m[3], 650);
            }
          }
        } catch (e) {}
      }
      aktiv = nu;
    });

    // 5) Mjuk temaväxling när spelaren klickar på en temaknapp
    document.addEventListener('click', function (e) {
      if (av()) return;
      if (e.target && e.target.closest && e.target.closest('.qr-tema-btn')) {
        root.classList.add('qr-tema-fade');
        setTimeout(function () { root.classList.remove('qr-tema-fade'); }, 280);
      }
    }, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installera); else installera();
  window.QRAnim = { konfetti: konfetti, av: av, flyPoang: flyPoang, visaKombo: visaKombo };
})();
