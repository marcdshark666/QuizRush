/* Quiz Rush – animationer (2026-12-28). Rör aldrig spelets logik: allt görs med MutationObserver på DOM:en
 * (rätt/fel på alternativen, ny fråga, poäng, facit, resultat) och en liten confetti-canvas som lever ~1,3 s.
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

  // ---- confetti: en högupplöst (DPR upp till 2x, 1.25x på mobil) canvas, dt-oberoende rAF i högst 1,3 s
  var kor = false;
  var mobil = false;
  try { mobil = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700; } catch (e) {}
  function konfetti(antal, kraft) {
    if (av() || kor) return;
    try {
      var c = document.createElement('canvas'); c.id = 'qr-konfetti';
      var dpr = Math.min(window.devicePixelRatio || 1, mobil ? 1.25 : 2);
      var vw = Math.min(innerWidth, 1200), vh = Math.min(innerHeight, 1200);
      c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr);
      document.body.appendChild(c);
      var g = c.getContext('2d');
      var f = ['#fd9000', '#26e6ff', '#c7ff5e', '#ff2d55', '#ffffff', '#ffd54a'], p = [], n = Math.min(antal || 36, mobil ? 22 : 70);
      for (var i = 0; i < n; i++) p.push({ x: vw / 2 + (Math.random() - .5) * vw * .3, y: vh * .42, vx: (Math.random() - .5) * 11 * (kraft || 1), vy: -Math.random() * 11 * (kraft || 1) - 3, r: 3 + Math.random() * 4, a: Math.random() * 6, va: (Math.random() - .5) * .36, c: f[i % f.length] });
      kor = true; var t0 = performance.now(), prev = t0;
      (function steg(nu) {
        var t = nu - t0;
        var dt = Math.min(Math.max(nu - prev, 1), 40) / 16.667; prev = nu;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, vw, vh);
        if (t > 1300) { c.remove(); kor = false; return; }
        var fade = t > 900 ? 1 - (t - 900) / 400 : 1;
        g.globalAlpha = fade;
        var drag = Math.pow(.985, dt);
        for (var k = 0; k < p.length; k++) {
          var q = p[k]; q.vy += .38 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.vx *= drag;
          var cs = Math.cos(q.a) * dpr, sn = Math.sin(q.a) * dpr;
          g.setTransform(cs, sn, -sn, cs, q.x * dpr, q.y * dpr);
          g.fillStyle = q.c; g.fillRect(-q.r, -q.r / 2, q.r * 2, q.r);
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

  function installera() {
    // 1) Svar: pulsen/skakningen styrs av CSS på .correct/.wrong; här märker vi bara ny fråga så ingången spelas en gång.
    var opts = document.getElementById('q-opts'), qt = document.getElementById('q-text');
    obs(opts, { childList: true }, function () {
      if (av()) return;
      try {
        opts.querySelectorAll('.q-opt').forEach(function (o) { o.classList.add('qr-in'); });
        if (qt) visa(qt, 'qr-in', 400);
        setTimeout(function () { opts.querySelectorAll('.qr-in').forEach(function (o) { o.classList.remove('qr-in'); }); }, 500);
      } catch (e) {}
    });
    // 2) Poängräknaren: kort räkneanimation + puls på rutan.
    var ps = document.getElementById('hud-score'), pyta = ps && ps.parentNode, vis = 0, rakna = false, pm = null;
    function skriv(v) { rakna = true; ps.textContent = v.toLocaleString(); if (pm) pm.takeRecords(); rakna = false; }
    pm = obs(ps, { childList: true, characterData: true, subtree: true }, function () {
      if (rakna) return;
      try {
        var nytt = parseInt(String(ps.textContent).replace(/[^\d-]/g, ''), 10);
        if (isNaN(nytt)) return;
        if (av() || nytt <= vis || nytt - vis > 5000) { vis = nytt; return; }
        var fran = vis, t0 = performance.now(); vis = nytt;
        visa(pyta, 'qr-bump', 450);
        skriv(fran);
        (function steg(nu) {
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
    // 4) Confetti vid FEVER (5 rätt i rad) och vid bra resultat.
    var sh = document.getElementById('streak-hud'), var_ = false;
    obs(sh, { attributes: true, attributeFilter: ['class'] }, function () {
      var nu = sh.classList.contains('boosting'); if (nu && !var_) konfetti(34, 1); var_ = nu;
    });
    var rs = document.getElementById('results-screen'), aktiv = false;
    obs(rs, { attributes: true, attributeFilter: ['class'] }, function () {
      var nu = rs.classList.contains('active');
      if (nu && !aktiv) {
        try {
          var g = window.curGame || (typeof curGame !== 'undefined' ? curGame : null);
          var tot = g && g.results ? g.results.length : 0;
          if (tot >= 5 && g.correct / tot >= 0.7) setTimeout(function () { konfetti(70, 1.3); }, 350);
        } catch (e) {}
      }
      aktiv = nu;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installera); else installera();
  window.QRAnim = { konfetti: konfetti, av: av };
})();
