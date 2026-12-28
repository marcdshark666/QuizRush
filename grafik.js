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
 *   steg 2  PBR: procedurella farg-/normal-/roughness-/emissive-kartor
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
  var SEG_L = 18, SEG_N = 6, PERIOD = SEG_L * SEG_N, ZFAR = -80; // ringen: z -80 .. +28 (vid +28 ar allt bakom kameran)
  function C(h, s, l, jh, jl) { return function (r, c) { c.setHSL(h + (r() - .5) * jh, s, l + (r() - .5) * jl); }; }
  function pal(lista) { return function (r, c) { var p = lista[(r() * lista.length) | 0]; c.setHSL(p[0] + (r() - .5) * .03, p[1], p[2] + (r() - .5) * .12); }; }
  var RECEPT = {
    jungle: [
      { t: 'organic', g: 'kon4', n: 120, x0: 2.5, x1: 9, s0: .05, s1: .1, h0: .35, h1: .9, y: 0, col: C(.27, .55, .24, .09, .14), rough: .85 },
      { t: 'organic', g: 'kula', n: 16, x0: 3.2, x1: 9, s0: .5, s1: 1.3, h0: .4, h1: .9, y: .3, col: C(.3, .55, .17, .08, .1), rough: .8 },
      { t: 'rock', g: 'sten', n: 22, x0: 2.5, x1: 9, s0: .08, s1: .42, h0: .05, h1: .3, y: .04, col: C(.1, .12, .3, .08, .16), rough: .95, rot: 1 },
      { t: 'bark', g: 'cyl', n: 6, x0: 8, x1: 14, s0: .35, s1: .75, h0: 7, h1: 13, y: 0, col: C(.08, .4, .14, .04, .06), rough: .95 },
      { t: 'organic', g: 'kula', n: 5, x0: 9, x1: 15, s0: 2.2, s1: 3.6, h0: 1.5, h1: 2.4, y: 10, col: C(.3, .55, .15, .06, .08), rough: .85 }
    ],
    underwater: [
      { t: 'organic', g: 'kon4', n: 44, x0: 2.6, x1: 9, s0: .06, s1: .14, h0: 1.2, h1: 3.8, y: 0, col: C(.33, .6, .2, .06, .1), rough: .7 },
      { t: 'coral', g: 'ico', n: 16, x0: 2.8, x1: 9, s0: .2, s1: .75, h0: .15, h1: .7, y: .1, col: pal([[.95, .6, .55], [.06, .8, .55], [.78, .5, .5], [.13, .8, .55], [.5, .6, .45]]), rough: .6, rot: 1 },
      { t: 'coral', g: 'cyl', n: 10, x0: 3, x1: 9.5, s0: .07, s1: .16, h0: .5, h1: 1.5, y: 0, col: pal([[.92, .7, .55], [.1, .85, .55], [.55, .6, .5]]), rough: .55 },
      { t: 'rock', g: 'sten', n: 12, x0: 2.5, x1: 9, s0: .08, s1: .3, h0: .05, h1: .22, y: .03, col: C(.1, .2, .3, .05, .12), rough: .95, rot: 1 }
    ],
    city: [
      { t: 'fasad', g: 'box', n: 12, x0: 9.5, x1: 18, s0: 2.2, s1: 4.8, h0: 9, h1: 30, y: 0, col: C(.62, .12, .5, .06, .12), rough: .8, djup: 4, yaw0: 1 },
      { t: 'metal', g: 'box', n: 9, x0: 2.6, x1: 6.5, s0: .3, s1: .85, h0: .3, h1: .8, y: 0, col: C(.08, .4, .3, .04, .1), rough: .9 },
      { t: 'metal', g: 'kon5', n: 8, x0: 2.4, x1: 3.4, s0: .16, s1: .2, h0: .45, h1: .55, y: 0, col: C(.06, .95, .5, .02, .04), rough: .6 },
      { t: 'rock', g: 'sten', n: 22, x0: 2.5, x1: 7, s0: .05, s1: .2, h0: .03, h1: .14, y: .02, col: C(.1, .05, .22, .02, .1), rough: .95, rot: 1 }
    ],
    snakepit: [
      { t: 'rock', g: 'kon6', n: 26, x0: 3, x1: 10, s0: .25, s1: .7, h0: 1, h1: 4, y: 0, col: C(.04, .5, .16, .04, .08), rough: .9 },
      { t: 'rock', g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .45, h0: .08, h1: .35, y: .04, col: C(.05, .35, .15, .04, .1), rough: .95, rot: 1 }
    ],
    arctic: [
      { t: 'ice', g: 'kon5', n: 26, x0: 3, x1: 11, s0: .2, s1: .55, h0: .9, h1: 3.6, y: 0, col: C(.56, .45, .78, .04, .1), rough: .25 },
      { t: 'snow', g: 'kula', n: 24, x0: 2.6, x1: 10, s0: .5, s1: 1.4, h0: .25, h1: .5, y: .1, col: C(.58, .2, .93, .02, .05), rough: .9 },
      { t: 'rock', g: 'sten', n: 14, x0: 2.6, x1: 9, s0: .1, s1: .4, h0: .08, h1: .3, y: .04, col: C(.58, .12, .3, .03, .1), rough: .9, rot: 1 }
    ],
    ocean: [
      { t: 'rock', g: 'sten', n: 26, x0: 2.6, x1: 10, s0: .15, s1: .6, h0: .1, h1: .4, y: .05, col: C(.6, .45, .09, .04, .05), rough: .95, rot: 1 },
      { t: 'rock', g: 'kon5', n: 22, x0: 3, x1: 10, s0: .05, s1: .12, h0: 1.2, h1: 3.4, y: 0, col: C(.55, .5, .12, .05, .06), rough: .8 }
    ],
    dragon: [
      { t: 'scale', g: 'kon6', n: 18, x0: 3.2, x1: 11, s0: .3, s1: .8, h0: 1.4, h1: 5, y: 0, col: C(.02, .3, .07, .03, .05), rough: .55 },
      { t: 'rock', g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .5, h0: .1, h1: .4, y: .04, col: C(.03, .5, .1, .03, .06), rough: .9, rot: 1 }
    ]
  };

  // ------------------------------------------------------------ steg 2: procedurella PBR-kartor
  // Inga bilder laddas: farg-, normal-, roughness- och emissive-kartor ritas pa
  // 128x128-dukar (tileable) en gang per typ och delas av alla instanser.
  var TEXC = {};
  function canv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function h2(ix, iy, s) { var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(u, v, fx, fy, s) {
    var x = u * fx, y = v * fy, ix = Math.floor(x), iy = Math.floor(y), a = x - ix, b = y - iy;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    var x0 = ((ix % fx) + fx) % fx, x1 = (x0 + 1) % fx, y0 = ((iy % fy) + fy) % fy, y1 = (y0 + 1) % fy;
    var p = h2(x0, y0, s), q = h2(x1, y0, s), r = h2(x0, y1, s), t = h2(x1, y1, s);
    var top = p + (q - p) * a, bot = r + (t - r) * a; return top + (bot - top) * b;
  }
  function fbm(u, v, f, s, oct) { var a = .5, t = 0, n = 0; for (var o = 0; o < oct; o++) { t += a * vn(u, v, f << o, f << o, s + o * 7); n += a; a *= .5; } return t / n; }
  function vor(u, v, F, s) { // tileable voronoi: [naermsta, naest naermsta]
    var x = u * F, y = v * F, ix = Math.floor(x), iy = Math.floor(y), d1 = 9, d2 = 9;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var cx = ix + i, cy = iy + j, wx = ((cx % F) + F) % F, wy = ((cy % F) + F) % F;
      var px = cx + h2(wx, wy, s), py = cy + h2(wx, wy, s + 11), d = Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return [d1, d2];
  }
  function ss(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  // pixel -> [r,g,b (0..1), hojd, roughness, emissive r,g,b]
  var PIX = {
    bark: function (u, v) { var s = vn(u, v, 28, 3, 1), n = fbm(u, v, 6, 3, 3), gr = ss(.28, .5, s), g = .3 + .7 * gr * (.65 + .35 * n); return [g * 1.02, g * .93, g * .84, s * .7 + n * .3, .8 + .2 * (1 - gr)]; },
    rock: function (u, v) { var w = vor(u, v, 6, 2), e = w[1] - w[0], n = fbm(u, v, 8, 5, 3), g = (.5 + .5 * n) * (.55 + .45 * ss(0, .16, e)); return [g, g * .98, g * .95, ss(0, .2, e) * .7 + n * .3, .85 + .15 * (1 - n)]; },
    organic: function (u, v) { var n = fbm(u, v, 5, 9, 4), vein = Math.abs(Math.sin(u * 40 + n * 6)) * .5, g = .68 + .32 * n - vein * .12; return [g, g, g * .96, n * .8 + vein * .2, .65 + .3 * n]; },
    metal: function (u, v) { var sc = vn(u, v, 4, 64, 3), n = fbm(u, v, 5, 4, 3), wear = ss(.55, .8, n), g = .55 + .35 * (1 - wear) + sc * .1; return [g, g, g * 1.04, sc * .3 + n * .3, .3 + .55 * wear]; },
    coral: function (u, v) { var w = vor(u, v, 7, 4), h = ss(.0, .6, 1 - w[0]), n = fbm(u, v, 8, 2, 2); return [.7 + .3 * h, .7 + .3 * h, .7 + .28 * n, h, .5 + .35 * (1 - h)]; },
    ice: function (u, v) { var n = fbm(u, v, 3, 8, 3), cr = vor(u, v, 5, 6), e = ss(0, .05, cr[1] - cr[0]), g = .88 - .1 * n - .1 * (1 - e); return [g * .95, g * .99, g, n * .4 + e * .4, .12 + .25 * n + .3 * (1 - e)]; },
    snow: function (u, v) { var n = fbm(u, v, 12, 4, 3), g = .9 + .1 * n; return [g, g, g, n, .9]; },
    scale: function (u, v) { var sc = 8, row = Math.floor(v * sc), uu = u * sc + (row % 2) * .5, fx = uu - Math.floor(uu) - .5, fy = v * sc - row - .5, d = Math.sqrt(fx * fx + fy * fy * 1.4), h = 1 - ss(.15, .62, d), n = fbm(u, v, 10, 6, 2), g = .45 + .55 * h; return [g * (.8 + .2 * n), g * (.75 + .25 * n), g * .7, h, .45 + .45 * (1 - h)]; },
    fasad: function (u, v) {
      var cols = 8, rows = 12, cx = Math.floor(u * cols), cy = Math.floor(v * rows), lx = u * cols - cx, ly = v * rows - cy, n = fbm(u, v, 9, 7, 3);
      var inW = lx > .2 && lx < .8 && ly > .22 && ly < .78, lit = h2(cx, cy, 5) < .4, g;
      if (inW) {
        var tint = h2(cx, cy, 9);
        if (lit) { var k = .65 + .35 * h2(cx, cy, 3); return tint < .8 ? [.3, .27, .2, 0, .15, 1.0 * k, .78 * k, .45 * k] : [.2, .28, .3, 0, .15, .55 * k, .85 * k, 1.0 * k]; }
        return [.14 + .08 * n, .16 + .08 * n, .2 + .08 * n, 0, .12, 0, 0, 0];
      }
      var frame = lx > .14 && lx < .86 && ly > .16 && ly < .84; g = (.5 + .35 * n) * (frame ? .75 : 1) * (1 - .12 * (ly < .06 ? 1 : 0));
      return [g, g * .97, g * .95, frame ? .35 : .7 + .2 * n, .85, 0, 0, 0];
    }
  };
  function gen(typ) {
    if (TEXC[typ]) return TEXC[typ];
    var f = PIX[typ] || PIX.rock, N = 128, T = THREE;
    var cC = canv(N), cR = canv(N), cH = new Float32Array(N * N), cE = null, xE = null, iE = null;
    var xC = cC.getContext('2d'), xR = cR.getContext('2d'), iC = xC.createImageData(N, N), iR = xR.createImageData(N, N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var p = f(x / N, y / N), o = (y * N + x) * 4;
      iC.data[o] = p[0] * 255; iC.data[o + 1] = p[1] * 255; iC.data[o + 2] = p[2] * 255; iC.data[o + 3] = 255;
      var rg = Math.max(0, Math.min(1, p[4])) * 255; iR.data[o] = rg; iR.data[o + 1] = rg; iR.data[o + 2] = rg; iR.data[o + 3] = 255;
      cH[y * N + x] = p[3];
      if (p.length > 5) {
        if (!cE) { cE = canv(N); xE = cE.getContext('2d'); iE = xE.createImageData(N, N); }
        iE.data[o] = p[5] * 255; iE.data[o + 1] = p[6] * 255; iE.data[o + 2] = p[7] * 255; iE.data[o + 3] = 255;
      }
    }
    xC.putImageData(iC, 0, 0); xR.putImageData(iR, 0, 0); if (xE) xE.putImageData(iE, 0, 0);
    var r = {
      map: tex(cC, true), rough: tex(cR, false), normal: tex(normFran(cH, N, typ === 'fasad' ? 3 : 2.2), false), emis: cE ? tex(cE, true) : null
    };
    TEXC[typ] = r; return r;
  }
  function tex(c, srgb) { var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function normFran(H, N, k) {
    var c = canv(N), x = c.getContext('2d'), im = x.createImageData(N, N), d = im.data;
    for (var y = 0; y < N; y++) for (var xx = 0; xx < N; xx++) {
      var l = H[y * N + (xx + N - 1) % N], rr = H[y * N + (xx + 1) % N], up = H[((y + N - 1) % N) * N + xx], dn = H[((y + 1) % N) * N + xx];
      var nx = -(rr - l) * k, ny = (dn - up) * k, nz = 1, il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz), o = (y * N + xx) * 4;
      d[o] = (nx * il * .5 + .5) * 255; d[o + 1] = (ny * il * .5 + .5) * 255; d[o + 2] = (nz * il * .5 + .5) * 255; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
  // Hojd/normal/roughness ur en befintlig duk (marken har redan en brusduk).
  function kartorFranDuk(img) {
    var N = 128, cv = canv(N), x = cv.getContext('2d'); x.drawImage(img, 0, 0, N, N);
    var d = x.getImageData(0, 0, N, N).data, H = new Float32Array(N * N), cr = canv(N), xr = cr.getContext('2d'), ir = xr.createImageData(N, N);
    for (var i = 0; i < N * N; i++) { var l = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; H[i] = l; var g = (.72 + .28 * (1 - l)) * 255; ir.data[i * 4] = g; ir.data[i * 4 + 1] = g; ir.data[i * 4 + 2] = g; ir.data[i * 4 + 3] = 255; }
    xr.putImageData(ir, 0, 0);
    return { normal: tex(normFran(H, N, 5), false), rough: tex(cr, false) };
  }
  function materialFor(rc, st) {
    var T = THREE, o = { color: 0xffffff, roughness: rc.rough, metalness: rc.t === 'metal' ? .5 : 0 };
    var tx = gen(rc.t);
    o.map = tx.map; o.normalMap = tx.normal; o.roughnessMap = tx.rough;
    if (tx.emis) { o.emissiveMap = tx.emis; o.emissive = new T.Color(0xffffff); o.emissiveIntensity = 1.3; }
    var m = new T.MeshStandardMaterial(o); m.normalScale = new T.Vector2(.9, .9);
    if (rc.t === 'fasad') m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vec3 qrS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n float qrU = abs(normal.x) > .5 ? qrS.z : qrS.x;\n vUv = uv * vec2(qrU, qrS.y) / vec2(7.2, 13.0);\n#endif');
    };
    return m;
  }
  // Marktilerna: normal- och roughnessmap ur dukens ljushet.
  function pbrMark(e, st) {
    var tiler = e.groundTiles || [], sedda = [];
    for (var i = 0; i < tiler.length; i++) tiler[i].grp.traverse(function (o) {
      var m = o.isMesh && o.material; if (!m || m.isMeshBasicMaterial || !m.map || !m.map.image || sedda.indexOf(m) >= 0) return;
      sedda.push(m);
      var k = kartorFranDuk(m.map.image); st.extra.push(k.normal, k.rough);
      m.bumpMap = null; m.normalMap = k.normal; m.normalScale = new THREE.Vector2(.7, .7); m.roughnessMap = k.rough; m.needsUpdate = true;
    });
  }

  function geometrier() {
    var T = THREE, G = {};
    var kon = function (sid) { var g = new T.ConeGeometry(1, 1, sid); g.translate(0, .5, 0); return g; };
    G.kon4 = kon(4); G.kon5 = kon(5); G.kon6 = kon(6); G.kon8 = kon(8);
    G.kula = new T.SphereGeometry(1, 7, 5);
    G.sten = new T.OctahedronGeometry(1, 0);
    G.ico = new T.IcosahedronGeometry(1, 0);
    G.box = new T.BoxGeometry(1, 1, 1); G.box.translate(0, .5, 0);
    G.cyl = new T.CylinderGeometry(.55, 1, 1, 7); G.cyl.translate(0, .5, 0);
    var uv = G.cyl.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 4);
    return G;
  }

  // Instanserna ligger i en ring langs z (PERIOD enheter) och flyttas i vertex-
  // shadern: varje instans wrappar for sig vid ZFAR, utan en enda extra draw call.
  // En InstancedMesh per recept = 3-5 anrop per varld, oavsett hur manga tusen.
  function ringMaterial(st, mat) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uScroll = st.uScroll;
      sh.vertexShader = 'uniform float uScroll;\n' + sh.vertexShader.replace('#include <project_vertex>',
        'vec4 mvPosition = vec4( transformed, 1.0 );\n' +
        '#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n' +
        ' float zi = instanceMatrix[3].z;\n' +
        ' mvPosition.z += (' + ZFAR.toFixed(1) + ' + mod(zi - uScroll - ' + ZFAR.toFixed(1) + ', ' + PERIOD.toFixed(1) + ')) - zi;\n' +
        '#endif\n mvPosition = modelViewMatrix * mvPosition;\n gl_Position = projectionMatrix * mvPosition;');
    };
    mat.customProgramCacheKey = function () { return 'qrg-ring'; };
  }

  function byggInstanser(e, st) {
    var T = THREE, wc = e.worldId, recept = RECEPT[wc];
    if (!recept) return;
    var mult = (st.niva === 'hog' ? 1.8 : 1) * SEG_N;
    var G = geometrier(); st.geos = G;
    var c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), eul = new T.Euler(), pos = new T.Vector3(), sk = new T.Vector3();
    for (var k = 0; k < recept.length; k++) {
      var rc = recept[k];
      var mat = new T.MeshLambertMaterial({ color: 0xffffff });
      ringMaterial(st, mat); st.mats.push(mat);
      var n = Math.round(rc.n * mult), r = slump(hash(wc + ':' + k));
      var im = new T.InstancedMesh(G[rc.g], mat, n);
      for (var j = 0; j < n; j++) {
        var side = r() < .5 ? -1 : 1;
        var x = side * (rc.x0 + r() * (rc.x1 - rc.x0));
        var z = ZFAR + r() * PERIOD;
        var w = rc.s0 + r() * (rc.s1 - rc.s0), h = rc.h0 + r() * (rc.h1 - rc.h0);
        pos.set(x, rc.y, z);
        if (rc.rot) eul.set(r() * 6.28, r() * 6.28, r() * 6.28); else eul.set((r() - .5) * .22, r() * 6.28, (r() - .5) * .22);
        q.setFromEuler(eul);
        if (rc.g === 'sten') sk.set(w, Math.max(.04, w * (.35 + r() * .5)), w * (.7 + r() * .6));
        else sk.set(w, h, w * (rc.g === 'ico' ? .7 + r() * .6 : 1));
        m.compose(pos, q, sk); im.setMatrixAt(j, m);
        rc.col(r, c); im.setColorAt(j, c);
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.ingenSkugga = true;
      st.root.add(im);
    }
  }

  // ------------------------------------------------------------ bygg / uppdatera / riv
  Q.bygg = function (e) {
    Q.riv(e);
    var niva = Q.niva();
    var st = { niva: niva, mats: [], geos: null, extra: [], t0: performance.now(), ramar: 0, summa: 0, uScroll: { value: 0 } };
    e._gfx = st;
    if (niva === 'lag') return;
    st.root = new THREE.Group(); st.root.name = 'qr-grafik'; e.scene.add(st.root);
    try { byggInstanser(e, st); } catch (err) { console.warn('grafik: instanser', err); }
    Q.uppdatera(e);
  };

  Q.uppdatera = function (e) {
    var st = e._gfx; if (!st) return;
    st.uScroll.value = e.scrollPos || 0;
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
