/* Quiz Rush - filmisk grafik (2026-12-28, steg 1-6).
 *
 * Allt ar procedurellt: inga texturer eller modeller laddas, bara three.js r128
 * som redan ar med. Spelmotorn (JungleEngine i index.html) anropar tre krokar:
 *   QRGrafik.bygg(motor, varld)  efter att scenen byggts (och slagits ihop)
 *   QRGrafik.rita(motor)         i stallet for renderer.render, varje bildruta
 *   QRGrafik.riv(motor)          nar motorn rivs
 * Niva "lag" gor ingenting alls: det ar exakt spelet som det var fore grafiken.
 *
 *   steg 1  instansierade miljoer (InstancedMesh med variation per instans)
 */
(function () {
  'use strict';
  var NYCKEL = 'quizrush_grafik';
  var NIVAER = ['lag', 'normal', 'hog'];
  var Q = {};
  window.QRGrafik = Q;

  // ------------------------------------------------------------ nivaval
  function param(namn) { try { return new URLSearchParams(location.search).get(namn); } catch (e) { return null; } }
  function lasPref() { try { var v = localStorage.getItem(NYCKEL); return (v === 'hog' || v === 'normal' || v === 'lag') ? v : 'auto'; } catch (e) { return 'auto'; } }
  function mobil() { try { return matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 700; } catch (e) { return false; } }
  Q.pref = function () { return lasPref(); };
  Q.satt = function (v) {
    try { if (v === 'auto') localStorage.removeItem(NYCKEL); else localStorage.setItem(NYCKEL, v); } catch (e) { }
    Q._autoNiva = null;
  };
  Q.cykla = function () {
    var ordning = ['auto', 'hog', 'normal', 'lag'], i = ordning.indexOf(lasPref());
    var nasta = ordning[(i + 1) % ordning.length]; Q.satt(nasta); return nasta;
  };
  // Aktuell niva: URL (?grafik=hog|normal|lag) > val i installningar > auto.
  Q.niva = function () {
    var p = param('grafik'); if (p && NIVAER.indexOf(p) >= 0) return p;
    var pref = lasPref(); if (pref !== 'auto') return pref;
    if (Q._autoNiva) return Q._autoNiva;
    return mobil() ? 'normal' : 'hog';
  };
  // Auto-mat far bara sanka nivan, och bara nar anvandaren lamnat valet pa auto.
  function autoAktiv() { return !param('grafik') && lasPref() === 'auto' && !param('bench') && !param('selftest'); }
  Q.lugn = function () { return document.body.classList.contains('qr-lugn'); };

  // ------------------------------------------------------------ slump
  function slump(frö) { var a = frö >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ------------------------------------------------------------ steg 1: recept
  // Varje recept = en sorts instanser. x0..x1 ar avstand fran mitten (bada sidor),
  // s0..s1 bredd, h0..h1 hojd (i enheter), col(r,c) satter fargen per instans.
  var SEG_L = 18, SEG_N = 6, PERIOD = SEG_L * SEG_N, ZFAR = -80;
  function C(h, s, l, jh, jl) { return function (r, c) { c.setHSL(h + (r() - .5) * jh, s, l + (r() - .5) * jl); }; }
  function pal(lista) { return function (r, c) { var p = lista[(r() * lista.length) | 0]; c.setHSL(p[0] + (r() - .5) * .03, p[1], p[2] + (r() - .5) * .12); }; }
  var RECEPT = {
    jungle: [
      { g: 'kon4', n: 120, x0: 2.5, x1: 9, s0: .05, s1: .1, h0: .35, h1: .9, y: 0, col: C(.27, .55, .24, .09, .14), rough: .85 },
      { g: 'kula', n: 16, x0: 3.2, x1: 9, s0: .5, s1: 1.3, h0: .4, h1: .9, y: .3, col: C(.3, .55, .17, .08, .1), rough: .8 },
      { g: 'sten', n: 22, x0: 2.5, x1: 9, s0: .08, s1: .42, h0: .05, h1: .3, y: .04, col: C(.1, .12, .3, .08, .16), rough: .95, rot: 1 },
      { g: 'cyl', n: 6, x0: 8, x1: 14, s0: .35, s1: .75, h0: 7, h1: 13, y: 0, col: C(.08, .4, .14, .04, .06), rough: .95 },
      { g: 'kula', n: 5, x0: 9, x1: 15, s0: 2.2, s1: 3.6, h0: 1.5, h1: 2.4, y: 10, col: C(.3, .55, .15, .06, .08), rough: .85 }
    ],
    underwater: [
      { g: 'kon5', n: 70, x0: 2.6, x1: 9, s0: .06, s1: .14, h0: 1.2, h1: 3.8, y: 0, col: C(.33, .6, .2, .06, .1), rough: .7 },
      { g: 'ico', n: 30, x0: 2.8, x1: 9, s0: .2, s1: .75, h0: .15, h1: .7, y: .1, col: pal([[.95, .6, .55], [.06, .8, .55], [.78, .5, .5], [.13, .8, .55], [.5, .6, .45]]), rough: .6, rot: 1 },
      { g: 'cyl', n: 22, x0: 3, x1: 9.5, s0: .07, s1: .16, h0: .5, h1: 1.5, y: 0, col: pal([[.92, .7, .55], [.1, .85, .55], [.55, .6, .5]]), rough: .55 },
      { g: 'sten', n: 22, x0: 2.5, x1: 9, s0: .08, s1: .3, h0: .05, h1: .22, y: .03, col: C(.1, .2, .3, .05, .12), rough: .95, rot: 1 }
    ],
    city: [
      { g: 'box', n: 12, x0: 9.5, x1: 18, s0: 2.2, s1: 4.8, h0: 9, h1: 30, y: 0, col: C(.62, .25, .1, .06, .08), rough: .85, djup: 4 },
      { g: 'box', n: 16, x0: 2.6, x1: 6.5, s0: .3, s1: .85, h0: .3, h1: .8, y: 0, col: C(.08, .4, .3, .04, .1), rough: .9 },
      { g: 'kon8', n: 10, x0: 2.4, x1: 3.4, s0: .16, s1: .2, h0: .45, h1: .55, y: 0, col: C(.06, .95, .5, .02, .04), rough: .6 },
      { g: 'sten', n: 34, x0: 2.5, x1: 7, s0: .05, s1: .2, h0: .03, h1: .14, y: .02, col: C(.1, .05, .22, .02, .1), rough: .95, rot: 1 }
    ],
    snakepit: [
      { g: 'kon6', n: 26, x0: 3, x1: 10, s0: .25, s1: .7, h0: 1, h1: 4, y: 0, col: C(.04, .5, .16, .04, .08), rough: .9 },
      { g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .45, h0: .08, h1: .35, y: .04, col: C(.05, .35, .15, .04, .1), rough: .95, rot: 1 }
    ],
    arctic: [
      { g: 'kon5', n: 26, x0: 3, x1: 11, s0: .2, s1: .55, h0: .9, h1: 3.6, y: 0, col: C(.56, .45, .78, .04, .1), rough: .25 },
      { g: 'kula', n: 24, x0: 2.6, x1: 10, s0: .5, s1: 1.4, h0: .25, h1: .5, y: .1, col: C(.58, .2, .93, .02, .05), rough: .9 },
      { g: 'sten', n: 14, x0: 2.6, x1: 9, s0: .1, s1: .4, h0: .08, h1: .3, y: .04, col: C(.58, .12, .3, .03, .1), rough: .9, rot: 1 }
    ],
    ocean: [
      { g: 'sten', n: 26, x0: 2.6, x1: 10, s0: .15, s1: .6, h0: .1, h1: .4, y: .05, col: C(.6, .45, .09, .04, .05), rough: .95, rot: 1 },
      { g: 'kon5', n: 22, x0: 3, x1: 10, s0: .05, s1: .12, h0: 1.2, h1: 3.4, y: 0, col: C(.55, .5, .12, .05, .06), rough: .8 }
    ],
    dragon: [
      { g: 'kon6', n: 18, x0: 3.2, x1: 11, s0: .3, s1: .8, h0: 1.4, h1: 5, y: 0, col: C(.02, .3, .07, .03, .05), rough: .55 },
      { g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .5, h0: .1, h1: .4, y: .04, col: C(.03, .5, .1, .03, .06), rough: .9, rot: 1 }
    ]
  };

  function geometrier() {
    var T = THREE, G = {};
    var kon = function (sid) { var g = new T.ConeGeometry(1, 1, sid); g.translate(0, .5, 0); return g; };
    G.kon4 = kon(4); G.kon5 = kon(5); G.kon6 = kon(6); G.kon8 = kon(8);
    G.kula = new T.SphereGeometry(1, 7, 5);
    G.sten = new T.DodecahedronGeometry(1, 0);
    G.ico = new T.IcosahedronGeometry(1, 0);
    G.box = new T.BoxGeometry(1, 1, 1); G.box.translate(0, .5, 0);
    G.cyl = new T.CylinderGeometry(.55, 1, 1, 7); G.cyl.translate(0, .5, 0);
    return G;
  }

  function byggInstanser(e, st) {
    var T = THREE, wc = e.worldId, recept = RECEPT[wc];
    if (!recept) return;
    var mult = st.niva === 'hog' ? 1.8 : 1;
    var G = geometrier(); st.geos = G;
    var c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), eul = new T.Euler(), pos = new T.Vector3(), sk = new T.Vector3();
    for (var k = 0; k < recept.length; k++) {
      var rc = recept[k];
      var mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: rc.rough, metalness: 0 });
      st.mats.push(mat);
      var n = Math.round(rc.n * mult);
      for (var i = 0; i < SEG_N; i++) {
        var r = slump(hash(wc + ':' + k + ':' + i));
        var im = new T.InstancedMesh(G[rc.g], mat, n);
        for (var j = 0; j < n; j++) {
          var side = r() < .5 ? -1 : 1;
          var x = side * (rc.x0 + r() * (rc.x1 - rc.x0));
          var z = -r() * SEG_L;
          var w = rc.s0 + r() * (rc.s1 - rc.s0), h = rc.h0 + r() * (rc.h1 - rc.h0);
          pos.set(x, rc.y, z);
          if (rc.rot) eul.set(r() * 6.28, r() * 6.28, r() * 6.28); else eul.set((r() - .5) * .22, r() * 6.28, (r() - .5) * .22);
          q.setFromEuler(eul);
          if (rc.g === 'sten' || rc.g === 'ico') sk.set(w, h / (rc.g === 'sten' ? 1 : 1) * 1, w * (.7 + r() * .6)); else sk.set(w, h, w * (rc.djup ? rc.djup / 2.2 * (.8 + r() * .4) : 1));
          if (rc.g === 'sten') sk.y = Math.max(.04, w * (.35 + r() * .5));
          m.compose(pos, q, sk); im.setMatrixAt(j, m);
          rc.col(r, c); im.setColorAt(j, c);
        }
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.ingenSkugga = true;
        var grp = st.segment(i); grp.add(im);
      }
    }
  }

  // ------------------------------------------------------------ bygg / uppdatera / riv
  Q.bygg = function (e) {
    Q.riv(e);
    var niva = Q.niva();
    var st = { niva: niva, mats: [], geos: null, segs: [], extra: [], t0: performance.now(), ramar: 0, summa: 0 };
    e._gfx = st;
    if (niva === 'lag') return;
    st.root = new THREE.Group(); st.root.name = 'qr-grafik'; e.scene.add(st.root);
    st.segment = function (i) {
      if (!st.segs[i]) { var g = new THREE.Group(); st.root.add(g); st.segs[i] = g; }
      return st.segs[i];
    };
    try { byggInstanser(e, st); } catch (err) { console.warn('grafik: instanser', err); }
    Q.uppdatera(e);
  };

  Q.uppdatera = function (e) {
    var st = e._gfx; if (!st || !st.segs.length) return;
    var sp = e.scrollPos || 0;
    for (var i = 0; i < st.segs.length; i++) {
      var g = st.segs[i]; if (!g) continue;
      var u = (((i * SEG_L - sp) % PERIOD) + PERIOD) % PERIOD;
      var oz = ZFAR + u;
      g.position.z = oz; g.visible = (oz - SEG_L) < 10;
    }
  };

  Q.rita = function (e) {
    var st = e._gfx;
    if (st && st.niva !== 'lag') Q.uppdatera(e);
    e.renderer.render(e.scene, e.camera);
    if (st) Q._mat(e, st);
  };

  // Auto: mat bildrutetid de forsta sekunderna; for langsamt = ett steg ner.
  Q._mat = function (e, st) {
    if (!autoAktiv() || st.klar) return;
    var nu = performance.now();
    if (st.sist) { var dt = nu - st.sist; if (dt < 250 && nu - st.t0 > 1500) { st.ramar++; st.summa += dt; } }
    st.sist = nu;
    if (st.ramar >= 70) {
      var snitt = st.summa / st.ramar, grans = mobil() ? 38 : 28;
      st.ramar = 0; st.summa = 0;
      if (snitt > grans && st.niva !== 'lag') {
        Q._autoNiva = st.niva === 'hog' ? 'normal' : 'lag';
        try { console.info('grafik: ' + Math.round(1000 / snitt) + ' fps, sanker till ' + Q._autoNiva); } catch (x) { }
        Q.bygg(e);
      } else { st.klar = (nu - st.t0) > 9000; }
    }
  };

  Q.riv = function (e) {
    var st = e && e._gfx; if (!st) return;
    try {
      if (st.root) {
        if (st.root.parent) st.root.parent.remove(st.root);
        st.root.traverse(function (o) { if (o.isInstancedMesh && o.dispose) o.dispose(); });
      }
      for (var k in (st.geos || {})) st.geos[k].dispose();
      st.mats.forEach(function (m) { m.dispose(); });
      st.extra.forEach(function (x) { try { x.dispose(); } catch (err) { } });
    } catch (err) { }
    e._gfx = null;
  };

  // Installningsknappen: Auto > Hog > Normal > Lag.
  Q.etikett = function () {
    return { auto: '🎨 Graphics: Auto', hog: '🎨 Graphics: High', normal: '🎨 Graphics: Normal', lag: '🎨 Graphics: Low' }[lasPref()];
  };
})();
