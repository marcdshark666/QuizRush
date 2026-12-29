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
 *   steg 3  planar reflektion, vata ytor, lampor med tak, kaustik, lovskugga  (+ HDR-RT-kedjan)
 *   steg 4  emissive material (HDR-farger) + bloom (ljuspass + tva nivaer gaussblur)
 *   steg 6  ACES (i materialen) + gradering per varld, vignett, rorelseoskarpa, hit-stop/skak/kamerapunch, ljudforstarkning
 *   steg 5  GPU-partiklar (regn, bubblor, snö, glöd, pollen) + volymljus (additiva ljuskoner/ljusstrålar)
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
      { t: 'organic', g: 'kula', n: 5, x0: 9, x1: 15, s0: 2.2, s1: 3.6, h0: 1.5, h1: 2.4, y: 10, col: C(.3, .55, .15, .06, .08), rough: .85 },
      { t: 'organic', lys: 3.2, g: 'ico', n: 22, x0: 2.4, x1: 8, s0: .05, s1: .13, h0: .05, h1: .1, y: .08, col: pal([[.5, .9, .6], [.82, .8, .62], [.14, .9, .6]]), rough: 1, rot: 1 }
    ],
    underwater: [
      { t: 'organic', g: 'kon4', n: 44, x0: 2.6, x1: 9, s0: .06, s1: .14, h0: 1.2, h1: 3.8, y: 0, col: C(.33, .6, .2, .06, .1), rough: .7 },
      { t: 'coral', g: 'ico', n: 16, x0: 2.8, x1: 9, s0: .2, s1: .75, h0: .15, h1: .7, y: .1, col: pal([[.95, .6, .55], [.06, .8, .55], [.78, .5, .5], [.13, .8, .55], [.5, .6, .45]]), rough: .6, rot: 1 },
      { t: 'coral', g: 'cyl', n: 10, x0: 3, x1: 9.5, s0: .07, s1: .16, h0: .5, h1: 1.5, y: 0, col: pal([[.92, .7, .55], [.1, .85, .55], [.55, .6, .5]]), rough: .55 },
      { t: 'rock', g: 'sten', n: 12, x0: 2.5, x1: 9, s0: .08, s1: .3, h0: .05, h1: .22, y: .03, col: C(.1, .2, .3, .05, .12), rough: .95, rot: 1 },
      { t: 'organic', lys: 3.4, g: 'kula', n: 22, x0: 2.5, x1: 9, s0: .08, s1: .26, h0: .08, h1: .26, y: 1.2, yv: 3.6, col: pal([[.5, .9, .6], [.86, .8, .62], [.58, .9, .62]]), rough: 1 }
    ],
    city: [
      { t: 'fasad', g: 'box', n: 12, x0: 9.5, x1: 18, s0: 2.2, s1: 4.8, h0: 9, h1: 30, y: 0, col: C(.62, .12, .5, .06, .12), rough: .8, djup: 4, yaw0: 1 },
      { t: 'metal', g: 'box', n: 9, x0: 2.6, x1: 6.5, s0: .3, s1: .85, h0: .3, h1: .8, y: 0, col: C(.08, .4, .3, .04, .1), rough: .9 },
      { t: 'metal', g: 'kon5', n: 8, x0: 2.4, x1: 3.4, s0: .16, s1: .2, h0: .45, h1: .55, y: 0, col: C(.06, .95, .5, .02, .04), rough: .6 },
      { t: 'rock', g: 'sten', n: 22, x0: 2.5, x1: 7, s0: .05, s1: .2, h0: .03, h1: .14, y: .02, col: C(.1, .05, .22, .02, .1), rough: .95, rot: 1 },
      { t: 'organic', lys: 4.5, g: 'box', n: 6, x0: 6.0, x1: 6.8, s0: .22, s1: .3, h0: 1.4, h1: 2.6, y: 3.2, yv: 4.5, col: pal([[.92, .95, .6], [.5, 1, .6], [.12, .95, .6], [.78, .95, .6]]), rough: 1, yaw0: 1 }
    ],
    snakepit: [
      { t: 'rock', g: 'kon6', n: 26, x0: 3, x1: 10, s0: .25, s1: .7, h0: 1, h1: 4, y: 0, col: C(.04, .5, .16, .04, .08), rough: .9 },
      { t: 'rock', g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .45, h0: .08, h1: .35, y: .04, col: C(.05, .35, .15, .04, .1), rough: .95, rot: 1 },
      { t: 'rock', lys: 2.8, g: 'ico', n: 12, x0: 3, x1: 9, s0: .05, s1: .11, h0: .05, h1: .1, y: .06, col: pal([[.3, 1, .55], [.12, 1, .55]]), rough: 1, rot: 1 }
    ],
    arctic: [
      { t: 'ice', g: 'kon5', n: 26, x0: 3, x1: 11, s0: .2, s1: .55, h0: .9, h1: 3.6, y: 0, col: C(.56, .45, .78, .04, .1), rough: .25 },
      { t: 'snow', g: 'kula', n: 24, x0: 2.6, x1: 10, s0: .5, s1: 1.4, h0: .25, h1: .5, y: .1, col: C(.58, .2, .93, .02, .05), rough: .9 },
      { t: 'rock', g: 'sten', n: 14, x0: 2.6, x1: 9, s0: .1, s1: .4, h0: .08, h1: .3, y: .04, col: C(.58, .12, .3, .03, .1), rough: .9, rot: 1 }
    ],
    ocean: [
      { t: 'rock', g: 'sten', n: 26, x0: 2.6, x1: 10, s0: .15, s1: .6, h0: .1, h1: .4, y: .05, col: C(.6, .45, .09, .04, .05), rough: .95, rot: 1 },
      { t: 'rock', g: 'kon5', n: 22, x0: 3, x1: 10, s0: .05, s1: .12, h0: 1.2, h1: 3.4, y: 0, col: C(.55, .5, .12, .05, .06), rough: .8 },
      { t: 'organic', lys: 3.0, g: 'kula', n: 18, x0: 2.5, x1: 9, s0: .08, s1: .22, h0: .08, h1: .22, y: 1.0, yv: 3.5, col: pal([[.52, .9, .6], [.6, .9, .62]]), rough: 1 }
    ],
    dragon: [
      { t: 'scale', g: 'kon6', n: 18, x0: 3.2, x1: 11, s0: .3, s1: .8, h0: 1.4, h1: 5, y: 0, col: C(.02, .3, .07, .03, .05), rough: .55 },
      { t: 'rock', g: 'sten', n: 26, x0: 2.5, x1: 9, s0: .1, s1: .5, h0: .1, h1: .4, y: .04, col: C(.03, .5, .1, .03, .06), rough: .9, rot: 1 },
      { t: 'rock', lys: 3.6, g: 'ico', n: 22, x0: 2.5, x1: 9, s0: .06, s1: .16, h0: .06, h1: .12, y: .05, col: pal([[.04, 1, .55], [.08, 1, .55]]), rough: 1, rot: 1 }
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
    if (tx.emis) { o.emissiveMap = tx.emis; o.emissive = new T.Color(0xffffff); o.emissiveIntensity = 2.1; }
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
      sedda.push(m); st.restore.push({ m: m, bump: m.bumpMap, nrm: m.normalMap, rgh: m.roughnessMap, nsc: m.normalScale.clone() });
      var k = kartorFranDuk(m.map.image); st.extra.push(k.normal, k.rough);
      m.bumpMap = null; m.normalMap = k.normal; m.normalScale = new THREE.Vector2(.7, .7); m.roughnessMap = k.rough; m.needsUpdate = true;
    });
  }

  // ------------------------------------------------------------ efterbehandling (HDR-RT -> skarm)
  // Scenen ritas till ett halvfloat-RT (spelets egen ACES-tonmappning ligger kvar i
  // materialen), sedan en helskarmspass som kodar till sRGB. Steg 4 och 6 bygger vidare.
  function mkRT(w, h, samples, depth) {
    var T = THREE, o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.HalfFloatType, depthBuffer: !!depth, stencilBuffer: false };
    var t = samples > 0 ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o);
    if (samples > 0) t.samples = samples; t.texture.generateMipmaps = false; return t;
  }
  function stodPost(r) {
    try { var gl = r.getContext(); return !!(r.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); } catch (e) { return false; }
  }
  var VERT_QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // Bloom-parametrar per varld: troskel/knae (pa ACES-mappade varden), styrka pa tva nivaer.
  var BLOOM = {
    jungle: { thr: .8, knee: .25, a: .32, b: .3 }, underwater: { thr: .5, knee: .3, a: .75, b: .7 }, city: { thr: .55, knee: .3, a: .85, b: .75 },
    snakepit: { thr: .6, knee: .3, a: .55, b: .5 }, arctic: { thr: .82, knee: .2, a: .3, b: .28 }, ocean: { thr: .5, knee: .3, a: .7, b: .65 },
    dragon: { thr: .55, knee: .3, a: .85, b: .8 }, hospital: { thr: .86, knee: .15, a: .28, b: .22 }
  };
  // Gradering per varld: lift = skuggtint, gain = hogdagertint, sat, contrast, vignett.
  var GRAD = {
    jungle: { lift: [-.008, .008, .012], gain: [1.07, 1.02, .9], sat: 1.14, con: 1.1, vig: .34 },
    city: { lift: [-.02, .004, .035], gain: [1.1, 1.0, .86], sat: 1.12, con: 1.16, vig: .46 },
    underwater: { lift: [-.012, .02, .04], gain: [.88, 1.05, 1.12], sat: 1.16, con: 1.1, vig: .46 },
    ocean: { lift: [-.01, .012, .04], gain: [.88, 1.0, 1.14], sat: 1.1, con: 1.1, vig: .42 },
    arctic: { lift: [-.005, .005, .03], gain: [.95, 1.0, 1.1], sat: 1.04, con: 1.1, vig: .3 },
    snakepit: { lift: [0, .018, 0], gain: [.95, 1.06, .88], sat: 1.1, con: 1.14, vig: .46 },
    dragon: { lift: [.03, 0, -.012], gain: [1.12, .95, .84], sat: 1.14, con: 1.16, vig: .5 },
    hospital: { lift: [-.004, .004, .012], gain: [.98, 1.02, 1.05], sat: .98, con: 1.05, vig: .2 }
  };
  var FRAG_UT = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tS, tB1, tB2; uniform float uA, uB, uSat, uCon, uVig, uShock, uCA, uMB, uAsp;',
    'uniform vec3 uLift, uGain, uFlash;',
    'vec3 sRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - .055, step(vec3(.0031308), c)); }',
    'vec3 samp(vec2 uv){ return texture2D(tS, uv).rgb; }',
    'void main(){',
    '  vec2 d = vUv - .5; vec3 c;',
    '  if (uCA > .0005) { vec2 o = d * uCA; c = vec3(samp(vUv + o).r, samp(vUv).g, samp(vUv - o).b); } else c = samp(vUv);',
    '  if (uMB > .0005) { vec2 s = d * uMB; c = (c + samp(vUv - s * .5) + samp(vUv - s) + samp(vUv - s * 1.5) + samp(vUv - s * 2.0)) * .2; }',
    '  c += texture2D(tB1, vUv).rgb * uA + texture2D(tB2, vUv).rgb * uB;',
    '  c = sRGB(clamp(c, 0.0, 1.0));',
    '  float l = dot(c, vec3(.299, .587, .114));',
    '  c = mix(vec3(l), c, uSat); c = (c - .5) * uCon + .5; c += uLift * (1.0 - l); c *= mix(vec3(1.0), uGain, l);',
    '  float v = smoothstep(.98, .22, length(d * vec2(uAsp, 1.0) * .95)); c *= mix(1.0 - uVig, 1.0, v);',
    '  c = mix(c, uFlash, uShock * (.1 + .4 * (1.0 - v)));',
    '  c = clamp(c, 0.0, 1.0) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.0;',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');
  var FRAG_LJUS = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tS; uniform vec2 uTx; uniform float uThr, uKnee;',
    'void main(){ vec3 c = (texture2D(tS, vUv + uTx * vec2(-1.0, -1.0)).rgb + texture2D(tS, vUv + uTx * vec2(1.0, -1.0)).rgb + texture2D(tS, vUv + uTx * vec2(-1.0, 1.0)).rgb + texture2D(tS, vUv + uTx * vec2(1.0, 1.0)).rgb) * .25;',
    '  float l = max(c.r, max(c.g, c.b)); float rq = clamp(l - uThr + uKnee, 0.0, 2.0 * uKnee); rq = rq * rq / (4.0 * uKnee + 1e-4);',
    '  float k = max(rq, l - uThr) / max(l, 1e-4); gl_FragColor = vec4(c * k, 1.0); }'
  ].join('\n');
  var FRAG_SUDD = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tS; uniform vec2 uDir;',
    'void main(){ vec3 c = texture2D(tS, vUv).rgb * .227027 + (texture2D(tS, vUv + uDir * 1.3846153846).rgb + texture2D(tS, vUv - uDir * 1.3846153846).rgb) * .3162162 + (texture2D(tS, vUv + uDir * 3.2307692308).rgb + texture2D(tS, vUv - uDir * 3.2307692308).rgb) * .0702703;',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');
  function qmat(frag, uni) { return new THREE.ShaderMaterial({ vertexShader: VERT_QUAD, fragmentShader: frag, uniforms: uni, depthTest: false, depthWrite: false }); }
  function postInit(e, st) {
    var T = THREE, r = e.renderer;
    if (!stodPost(r)) return false;
    var bl = BLOOM[e.worldId] || BLOOM.jungle, gr = GRAD[e.worldId] || GRAD.jungle; st.bl = bl; st.fov0 = e.camera.fov; st.shock = 0; st.punch = 0; st.hs = 0; st.tlast = performance.now(); krokar(e);
    st.w = 0; st.h = 0; st.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); st.qs = new T.Scene();
    st.mUt = qmat(FRAG_UT, { tS: { value: null }, tB1: { value: null }, tB2: { value: null }, uA: { value: bl.a }, uB: { value: bl.b },
      uSat: { value: gr.sat }, uCon: { value: gr.con }, uVig: { value: gr.vig }, uShock: { value: 0 }, uCA: { value: 0 }, uMB: { value: 0 }, uAsp: { value: 1 },
      uLift: { value: new T.Vector3(gr.lift[0], gr.lift[1], gr.lift[2]) }, uGain: { value: new T.Vector3(gr.gain[0], gr.gain[1], gr.gain[2]) }, uFlash: { value: new T.Vector3(1, .2, .1) } });
    st.mLjus = qmat(FRAG_LJUS, { tS: { value: null }, uTx: { value: new T.Vector2() }, uThr: { value: bl.thr }, uKnee: { value: bl.knee } });
    st.mSudd = qmat(FRAG_SUDD, { tS: { value: null }, uDir: { value: new T.Vector2() } });
    st.quad = new T.Mesh(new T.PlaneGeometry(2, 2), st.mUt); st.quad.frustumCulled = false; st.qs.add(st.quad);
    st.mats.push(st.mUt, st.mLjus, st.mSudd); st.extra.push(st.quad.geometry);
    r.info.autoReset = false; st.post = true; return true;
  }
  function postStorlek(e, st) {
    var r = e.renderer, v = st.v2 || (st.v2 = new THREE.Vector2()); r.getDrawingBufferSize(v);
    if (v.x === st.w && v.y === st.h && st.rt) return;
    st.w = v.x; st.h = v.y;
    ['rt', 'bA', 'bB', 'cA', 'cB'].forEach(function (k) { if (st[k]) st[k].dispose(); });
    var ms = (r.capabilities.isWebGL2 && !mobil()) ? (st.niva === 'hog' ? 4 : 2) : 0;
    st.rt = mkRT(st.w, st.h, ms, true);
    var w4 = Math.max(16, st.w >> 2), h4 = Math.max(16, st.h >> 2), w8 = Math.max(8, st.w >> 3), h8 = Math.max(8, st.h >> 3);
    st.bA = mkRT(w4, h4, 0, false); st.bB = mkRT(w4, h4, 0, false); st.cA = mkRT(w8, h8, 0, false); st.cB = mkRT(w8, h8, 0, false);
    st.dim = { w4: w4, h4: h4, w8: w8, h8: h8 };
  }
  function qpass(r, st, mat, mal) { st.quad.material = mat; r.setRenderTarget(mal); r.render(st.qs, st.qc); }
  // ljuspass -> blur (1/4) -> blur (1/8) -> sammansattning pa skarmen
  function bloomOchUt(e, st) {
    var r = e.renderer, d = st.dim, mL = st.mLjus, mS = st.mSudd;
    mL.uniforms.tS.value = st.rt.texture; mL.uniforms.uTx.value.set(.5 / st.w * 2, .5 / st.h * 2);
    qpass(r, st, mL, st.bA);
    mS.uniforms.tS.value = st.bA.texture; mS.uniforms.uDir.value.set(1 / d.w4, 0); qpass(r, st, mS, st.bB);
    mS.uniforms.tS.value = st.bB.texture; mS.uniforms.uDir.value.set(0, 1 / d.h4); qpass(r, st, mS, st.bA);
    var bred = st.niva === 'hog';
    if (bred) {
      mS.uniforms.tS.value = st.bA.texture; mS.uniforms.uDir.value.set(1 / d.w8, 0); qpass(r, st, mS, st.cA);
      mS.uniforms.tS.value = st.cA.texture; mS.uniforms.uDir.value.set(0, 1 / d.h8); qpass(r, st, mS, st.cB);
    }
    var U = st.mUt.uniforms; U.tS.value = st.rt.texture; U.tB1.value = st.bA.texture; U.tB2.value = bred ? st.cB.texture : st.bA.texture;
    U.uA.value = bred ? st.bl.a : st.bl.a + st.bl.b * .6; U.uB.value = bred ? st.bl.b : 0;
    U.uAsp.value = st.w / st.h; var rm = !Q.lugn();
    U.uShock.value = st.shock; U.uCA.value = (rm && st.niva === 'hog') ? st.shock * .012 : 0;
    U.uMB.value = (rm && st.niva === 'hog') ? Math.min(.05, (e.speedBoost ? .045 : .012) + (e.stumbling ? 0 : 0)) : 0;
    qpass(r, st, st.mUt, null);
  }

  // ------------------------------------------------------------ steg 3: reflektion + ljus
  // Planar reflektion (egen enkel Reflector: spegelkamera -> halvupplost RT som
  // marken samplar projektivt), vata ytor, lampor med hus/tak, kaustik under vatten
  // och lovskugga i djungeln. Allt injiceras i markens befintliga material.
  var REFL = { city: { k: .95, r: .5 }, hospital: { k: .6, r: .5 }, arctic: { k: .45, r: .5 } };
  var KAUSTIK = { underwater: 1, ocean: .6 };
  var LOVSKUGGA = { jungle: 1 };

  function glattaMark(e, st) {
    var wc = e.worldId, T = THREE;
    var U = st.U = {
      qrRefl: { value: null }, qrM: { value: new T.Matrix4() }, qrK: { value: 0 },
      qrT: { value: 0 }, qrZ: { value: 0 }, qrC: { value: KAUSTIK[wc] || 0 }, qrD: { value: LOVSKUGGA[wc] || 0 }
    };
    var rf = REFL[wc];
    if (rf) {
      U.qrK.value = rf.k;
      var mob = mobil();
      st.reflRes = (st.niva === 'hog' ? rf.r : rf.r * .66) * (mob ? .8 : 1); st.reflVar = (mob && st.niva !== 'hog') ? 2 : 1; st.reflN = 0;
      st.reflOn = true;
    }
    var rakna = 0;
    for (var i = 0; i < (e.groundTiles || []).length; i++) e.groundTiles[i].grp.traverse(function (o) {
      var m = o.isMesh && o.material; if (!m || !m.isMeshStandardMaterial || m._qrG) return;
      m._qrG = 1; rakna++;
      st.restore.push({ m: m, bump: m.bumpMap, nrm: m.normalMap, rgh: m.roughnessMap, obc: m.onBeforeCompile, key: m.customProgramCacheKey, rf: m.roughness, mt: m.metalness });
      if (wc === 'city') {
        // vat asfalt: pussel (lag roughness) i brus, annars matt-glansig
        var pm = pussel(); st.extra.push(pm); m.roughnessMap = pm; m.roughness = 1; m.metalness = .1;
      } else if (wc === 'hospital') { m.roughness = .55; }
      m.onBeforeCompile = function (sh) {
        for (var k in U) sh.uniforms[k] = U[k];
        var deklar = 'uniform sampler2D qrRefl; uniform mat4 qrM; uniform float qrK, qrT, qrZ, qrC, qrD; varying vec3 vQrW;\n';
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQrW;')
          .replace('#include <project_vertex>', '#include <project_vertex>\n vQrW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        var pre = '', post = '';
        if (KAUSTIK[wc]) pre += '{ vec2 q = vQrW.xz * .55 + vec2(0.0, qrZ * .55); float ca = 0.0;\n for (int i = 0; i < 3; i++) { q += vec2(sin(q.y * 1.9 + qrT * .8 + float(i) * 1.7), cos(q.x * 1.7 - qrT * .6 + float(i) * 2.3)) * .5; ca += abs(sin(q.x * 2.6) * sin(q.y * 2.4)); }\n ca = pow(clamp(ca / 2.2, 0.0, 1.0), 3.0); gl_FragColor.rgb += vec3(.18, .5, .65) * ca * qrC; }\n';
        if (LOVSKUGGA[wc]) pre += '{ vec2 q = vQrW.xz * .9 + vec2(0.0, qrZ * .9); float d = sin(q.x * 1.1 + sin(q.y * .9 + qrT * .15)) + sin(q.y * 1.3 + sin(q.x * .7 - qrT * .1)) * .8;\n gl_FragColor.rgb *= 1.0 - qrD * (1.0 - smoothstep(-.7, .8, d)) * .42; }\n';
        if (rf) post = '{ vec4 rp = qrM * vec4(vQrW, 1.0); vec3 rc = texture2D(qrRefl, rp.xy / rp.w).rgb;\n float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);\n float kk = qrK * (.22 + .78 * fr) * clamp(1.0 - roughnessFactor * 1.2, 0.0, 1.0);\n gl_FragColor.rgb = mix(gl_FragColor.rgb, rc, clamp(kk, 0.0, 1.0)); }\n';
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + deklar)
          .replace('#include <tonemapping_fragment>', pre + '#include <tonemapping_fragment>\n' + post);
      };
      m.customProgramCacheKey = function () { return 'qrmark-' + wc; };
      m.needsUpdate = true;
    });
  }
  function pussel() {
    var N = 128, c = canv(N), x = c.getContext('2d'), im = x.createImageData(N, N);
    for (var y = 0; y < N; y++) for (var xx = 0; xx < N; xx++) {
      var n = fbm(xx / N, y / N, 3, 21, 4), p = ss(.5, .64, n), g = (.14 + .5 * p + .1 * fbm(xx / N, y / N, 16, 5, 2)) * 255, o = (y * N + xx) * 4;
      im.data[o] = g; im.data[o + 1] = g; im.data[o + 2] = g; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return tex(c, false);
  }

  // Speglingspasset: marken doljs, kameran speglas i y=0, bilden hamnar i st.reflRT.
  function reflPass(e, st) {
    var T = THREE, r = e.renderer, cam = e.camera;
    var w = Math.max(64, Math.round(st.w * st.reflRes)), h = Math.max(64, Math.round(st.h * st.reflRes));
    if (!st.reflRT || st.reflRT.width !== w || st.reflRT.height !== h) {
      if (st.reflRT) st.reflRT.dispose();
      st.reflRT = mkRT(w, h, 0, true); st.U.qrRefl.value = st.reflRT.texture;
      if (!st.vcam) st.vcam = new T.PerspectiveCamera();
    }
    var vc = st.vcam, p = cam.position, d = st.tmp1 || (st.tmp1 = new T.Vector3());
    cam.updateMatrixWorld(); cam.getWorldDirection(d);
    vc.position.set(p.x, -p.y, p.z); vc.up.set(0, -1, 0); vc.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z);
    vc.projectionMatrix.copy(cam.projectionMatrix); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld();
    var M = st.U.qrM.value; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    M.multiply(vc.projectionMatrix); M.multiply(vc.matrixWorldInverse);
    var tiles = e.groundTiles || [], i;
    for (i = 0; i < tiles.length; i++) tiles[i].grp.visible = false;
    var sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    var vis = st.root ? st.root.visible : true;
    r.setRenderTarget(st.reflRT); r.render(e.scene, vc);
    r.shadowMap.autoUpdate = sa; r.setRenderTarget(null);
    for (i = 0; i < tiles.length; i++) tiles[i].grp.visible = true;
  }

  // Gatlampor med mast, arm, tak (hus) och gloedlampa (HDR). Bara city.
  function byggLampor(e, st) {
    if (e.worldId !== 'city') return;
    var T = THREE, G = st.geos;
    var mPole = new T.MeshStandardMaterial({ color: 0x20242c, roughness: .55, metalness: .6 }), mBulb = new T.MeshBasicMaterial({ color: 0xffffff, fog: true });
    ringMaterial(st, mPole, 'p'); ringMaterial(st, mBulb, 'b'); st.mats.push(mPole, mBulb); st.lampor = [];
    var m = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), sk = new T.Vector3(), c = new T.Color(), id = new T.Quaternion();
    var NZ = Math.round(PERIOD / 9), N = NZ * 2, r = slump(hash('lampor'));
    var pole = new T.InstancedMesh(G.cyl, mPole, N), arm = new T.InstancedMesh(G.box, mPole, N), tak = new T.InstancedMesh(G.box, mPole, N), bulb = new T.InstancedMesh(G.kula, mBulb, N), j = 0;
    for (var zi = 0; zi < NZ; zi++) for (var s = -1; s <= 1; s += 2) {
      var z = ZFAR + zi * 9 + (s > 0 ? 4.5 : 0) + (r() - .5) * 2, x = s * 4.3;
      pos.set(x, 0, z); sk.set(.07, 5.4, .07); m.compose(pos, id, sk); pole.setMatrixAt(j, m);
      pos.set(x - s * .55, 5.3, z); sk.set(1.1, .07, .07); m.compose(pos, id, sk); arm.setMatrixAt(j, m);
      pos.set(x - s * 1.1, 5.28, z); sk.set(.8, .1, .38); m.compose(pos, id, sk); tak.setMatrixAt(j, m);
      pos.set(x - s * 1.1, 5.2, z); sk.set(.14, .14, .14); m.compose(pos, id, sk); bulb.setMatrixAt(j, m);
      c.setRGB(7, 5.2, 3.2); bulb.setColorAt(j, c);
      st.lampor.push({ x: x - s * 1.1, y: 5.2, z: z, s: s });
      j++;
    }
    [pole, arm, tak, bulb].forEach(function (im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.userData.ingenSkugga = true; st.root.add(im); });
  }

  // ------------------------------------------------------------ steg 5: GPU-partiklar + volymljus
  // Partiklarna ar EN draw call (Points/LineSegments) och all rorelse sker i vertex-
  // shadern fran uT (tid) och uScroll (varldens scroll): noll CPU-arbete per bildruta.
  var PART = {
    city: { typ: 'regn', n: 1800, col: [.62, .72, .95], vy: 14, a: .5, bredd: 14, hojd: 9 },
    underwater: { typ: 'prick', n: 420, col: [.55, .85, 1], vy: .5, sway: .5, size: .045, a: .55, bredd: 11, hojd: 7, scroll: .35 },
    ocean: { typ: 'prick', n: 320, col: [.5, .8, 1], vy: .35, sway: .4, size: .04, a: .5, bredd: 11, hojd: 7, scroll: .35 },
    jungle: { typ: 'prick', n: 150, col: [1, .9, .55], vy: .12, sway: .9, size: .05, a: .85, tvinkla: 1, bredd: 9, hojd: 5, scroll: .8, hog: 1 },
    arctic: { typ: 'prick', n: 600, col: [.95, .98, 1], vy: -1.1, sway: .6, size: .055, a: .8, bredd: 12, hojd: 9, scroll: 1 },
    dragon: { typ: 'prick', n: 260, col: [1, .5, .15], vy: 1.4, sway: .7, size: .06, a: .95, tvinkla: 1, bredd: 11, hojd: 8, scroll: .9 },
    snakepit: { typ: 'prick', n: 200, col: [.8, .9, .5], vy: .15, sway: .7, size: .04, a: .5, bredd: 10, hojd: 5, scroll: .7 },
    hospital: { typ: 'prick', n: 120, col: [1, 1, 1], vy: .05, sway: .3, size: .03, a: .35, bredd: 3.5, hojd: 3.2, scroll: 1 }
  };
  var VERT_PART = [
    'uniform float uT, uScroll, uPx, uSize, uVy, uSway, uScr, uW, uH, uTw; uniform float uLen;',
    'attribute vec4 aS; attribute float aEnd; varying float vA;',
    'void main(){',
    '  float per = 90.0; float z0 = aS.z * per;',
    '  float z = mod(z0 + uScroll * uScr, per) - 70.0;',
    '  float y = mod(aS.y * uH + uT * uVy, uH);',
    '  float x = (aS.x * 2.0 - 1.0) * uW + sin(uT * .6 + aS.w * 31.0) * uSway;',
    '  float zz = z + cos(uT * .5 + aS.w * 17.0) * uSway;',
    '  y += aEnd * uLen;',
    '  vec4 mv = modelViewMatrix * vec4(x, y, zz, 1.0);',
    '  float fade = 1.0 - smoothstep(45.0, 70.0, -mv.z);',
    '  fade *= smoothstep(1.0, 3.5, -mv.z);',
    '  vA = fade * (uTw > 0.5 ? (.55 + .45 * sin(uT * 3.0 + aS.w * 40.0)) : 1.0);',
    '  gl_PointSize = max(1.5, uSize * uPx / max(.5, -mv.z) * (.6 + aS.w * .8));',
    '  gl_Position = projectionMatrix * mv; }'
  ].join('\n');
  var FRAG_PART = [
    'precision mediump float; uniform vec3 uCol; uniform float uA, uRund; varying float vA;',
    'void main(){ float a = vA * uA;',
    '  if (uRund > .5) { vec2 d = gl_PointCoord - .5; float q = 1.0 - smoothstep(.12, .5, length(d)); a *= q; }',
    '  gl_FragColor = vec4(uCol * 2.2, a); }'
  ].join('\n');

  function byggPartiklar(e, st) {
    var cf = PART[e.worldId]; if (!cf) return;
    if (cf.hog && st.niva !== 'hog') return;
    var T = THREE, n = Math.round(cf.n * (st.niva === 'hog' ? 1 : (mobil() ? .45 : .7))), regn = cf.typ === 'regn', r = slump(hash('part' + e.worldId));
    var pos = new Float32Array(n * (regn ? 2 : 1) * 3), aS = new Float32Array(n * (regn ? 2 : 1) * 4), aE = new Float32Array(n * (regn ? 2 : 1));
    for (var i = 0; i < n; i++) {
      var a = r(), b = r(), c = r(), d = r();
      for (var k = 0; k < (regn ? 2 : 1); k++) {
        var o = i * (regn ? 2 : 1) + k; aS[o * 4] = a; aS[o * 4 + 1] = b; aS[o * 4 + 2] = c; aS[o * 4 + 3] = d; aE[o] = k;
      }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aS', new T.BufferAttribute(aS, 4)); g.setAttribute('aEnd', new T.BufferAttribute(aE, 1));
    var mat = new T.ShaderMaterial({
      vertexShader: VERT_PART, fragmentShader: FRAG_PART, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      uniforms: {
        uT: { value: 0 }, uScroll: { value: 0 }, uPx: { value: 600 }, uSize: { value: cf.size || 1 }, uVy: { value: regn ? -cf.vy : cf.vy }, uSway: { value: cf.sway || 0 },
        uScr: { value: regn ? 1 : (cf.scroll || 1) }, uW: { value: cf.bredd }, uH: { value: cf.hojd }, uTw: { value: cf.tvinkla ? 1 : 0 }, uLen: { value: regn ? .55 : 0 },
        uCol: { value: new T.Color(cf.col[0], cf.col[1], cf.col[2]) }, uA: { value: cf.a }, uRund: { value: regn ? 0 : 1 }
      }
    });
    var obj = regn ? new T.LineSegments(g, mat) : new T.Points(g, mat);
    obj.frustumCulled = false; obj.userData.ingenSkugga = true; obj.renderOrder = 5; st.root.add(obj);
    st.mats.push(mat); st.extra.push(g); st.part = mat;
  }
  function uppdPart(e, st) {
    var m = st.part; if (!m) return; var u = m.uniforms;
    u.uT.value = performance.now() / 1000; u.uScroll.value = e.scrollPos || 0;
    u.uPx.value = (st.h * .5) / Math.tan(e.camera.fov * Math.PI / 360);
  }

  // Volymljus: additiva halvgenomskinliga koner (apex = ljuskalla) med gradient + mjuk kant.
  var BEAM = {
    city: { kalla: 'lampor', rad: 1.7, len: 5.2, col: [1, .72, .4], a: .2 },
    jungle: { kalla: 'strale', n: 14, rad: 1.7, len: 15, col: [1, .95, .7], a: .26, y: 16, vinkel: .34 },
    underwater: { kalla: 'strale', n: 9, rad: 1.1, len: 16, col: [.4, .85, 1], a: .17, y: 15, vinkel: .2 },
    ocean: { kalla: 'strale', n: 7, rad: .9, len: 16, col: [.35, .65, 1], a: .08, y: 15, vinkel: .2 }
  };
  var VERT_BEAM = [
    'uniform float uScroll; varying float vL; varying float vE; varying float vF;',
    'void main(){ vL = position.y + .5;',
    '  vec4 lp = vec4(position, 1.0); vec4 w = instanceMatrix * lp; float zi = instanceMatrix[3].z;',
    '  w.z += (-80.0 + mod(zi - uScroll + 80.0, 108.0)) - zi;',
    '  vec3 nrm = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);',
    '  vec4 mv = modelViewMatrix * w; vE = abs(dot(nrm, normalize(-mv.xyz)));',
    '  vF = 1.0 - smoothstep(35.0, 70.0, -mv.z);',
    '  gl_Position = projectionMatrix * mv; }'
  ].join('\n');
  var FRAG_BEAM = [
    'precision mediump float; uniform vec3 uCol; uniform float uA; varying float vL; varying float vE; varying float vF;',
    'void main(){ float g = pow(max(vL, 0.0), 1.6); float k = pow(vE, 1.6); gl_FragColor = vec4(uCol * 1.8, g * k * uA * vF); }'
  ].join('\n');
  function byggStralar(e, st) {
    var cf = BEAM[e.worldId]; if (!cf) return;
    var T = THREE, g = new T.ConeGeometry(1, 1, 14, 1, true); st.extra.push(g);
    var mat = new T.ShaderMaterial({
      vertexShader: VERT_BEAM, fragmentShader: FRAG_BEAM, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      uniforms: { uScroll: st.uScroll, uCol: { value: new T.Color(cf.col[0], cf.col[1], cf.col[2]) }, uA: { value: cf.a * (st.niva === 'hog' ? 1 : .8) } }
    });
    st.mats.push(mat);
    var lista = [], r = slump(hash('stralar' + e.worldId)), i;
    if (cf.kalla === 'lampor') { (st.lampor || []).forEach(function (l) { lista.push({ x: l.x, y: l.y, z: l.z, rad: cf.rad, len: cf.len, tilt: 0, rot: 0 }); }); }
    else for (i = 0; i < cf.n * (st.niva === 'hog' ? 1.4 : 1); i++) lista.push({ x: (r() < .5 ? -1 : 1) * (2.2 + r() * 7), y: cf.y, z: -80 + r() * 108, rad: cf.rad * (.6 + r() * .9), len: cf.len, tilt: (r() - .5) * cf.vinkel * 2, rot: r() * 6.28 });
    if (!lista.length) return;
    var im = new T.InstancedMesh(g, mat, lista.length), m = new T.Matrix4(), q = new T.Quaternion(), eul = new T.Euler(), pos = new T.Vector3(), sk = new T.Vector3();
    lista.forEach(function (b, j) {
      eul.set(b.tilt * .6, 0, b.tilt); q.setFromEuler(eul);
      // spetsen (apex, +y) i ljuskallan: mittpunkten ligger len/2 under den
      var dy = new T.Vector3(0, -b.len / 2, 0).applyQuaternion(q);
      pos.set(b.x + dy.x, b.y + dy.y, b.z + dy.z); sk.set(b.rad, b.len, b.rad);
      m.compose(pos, q, sk); im.setMatrixAt(j, m);
    });
    // ConeGeometry har spetsen uppat (y=+.5), basen nedat: precis som vi vill ha det.
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.renderOrder = 4; im.userData.ingenSkugga = true; st.root.add(im);
  }

  // ------------------------------------------------------------ steg 6: juice (hit-stop, skak, punch, ljud)
  function krokar(e) {
    if (e._qrK) return; e._qrK = 1;
    var s0 = e.stumble, b0 = e.boost;
    if (typeof s0 === 'function') e.stumble = function () { var r = s0.apply(this, arguments); try { Q.juice(this, 'fel'); } catch (x) { } return r; };
    if (typeof b0 === 'function') e.boost = function () { var r = b0.apply(this, arguments); try { Q.juice(this, this.fever ? 'combo' : 'ratt'); } catch (x) { } return r; };
  }
  Q.juice = function (e, typ) {
    var st = e && e._gfx; if (!st || st.niva === 'lag' || !st.post) return;
    var rm = !Q.lugn();
    if (typ === 'fel') { st.shock = 1; st.flash = [1, .14, .1]; if (rm) { st.hs = .07; e.shake = Math.max(e.shake || 0, .4); } }
    else if (typ === 'combo') { st.shock = .9; st.flash = [.3, .9, 1]; if (rm) { st.punch = 1.6; st.hs = .03; } }
    else { st.shock = .55; st.flash = [1, .82, .35]; if (rm) st.punch = 1; }
    var f = st.mUt.uniforms.uFlash.value; f.set(st.flash[0], st.flash[1], st.flash[2]);
    ljudSmall(e, typ);
  };
  function juiceSteg(e, st) {
    var nu = performance.now(), rd = Math.min(.1, (nu - st.tlast) / 1000); st.tlast = nu;
    st.shock = st.shock > .003 ? st.shock * Math.exp(-rd * 6) : 0;
    if (st.hs > 0) st.hs -= rd;
    st.punch = st.punch > .003 ? st.punch * Math.exp(-rd * 8) : 0;
    var fov = st.fov0 + (Q.lugn() ? 0 : st.punch * 3);
    if (Math.abs(e.camera.fov - fov) > .01) { e.camera.fov = fov; e.camera.updateProjectionMatrix(); }
  }
  // Spelmotorn fryser tiden i nagra bildrutor (hit-stop) via den har.
  Q.dt = function (e, dt) { var st = e._gfx; return (st && st.hs > 0 && st.post) ? dt * .02 : dt; };

  // Ljud: sma syntar (ratt/fel/combo) genom spelets egen masterbuss + rumsklang, dampning under vatten.
  function ljudNat(e, st) {
    var ctx = e.audioCtx, mg = e._masterGain; if (!ctx || !mg || ctx.state === 'closed') return null;
    if (st.lj && st.lj.ctx === ctx) return st.lj;
    var wc = e.worldId, vatten = wc === 'underwater' || wc === 'ocean', wet = { city: .22, hospital: .26, underwater: .3, ocean: .3, snakepit: .2, jungle: .12 }[wc] || .1;
    var len = Math.floor(ctx.sampleRate * 1.3), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    var conv = ctx.createConvolver(); conv.buffer = buf; var wg = ctx.createGain(); wg.gain.value = wet; conv.connect(wg); wg.connect(mg);
    var ut = ctx.createGain(); ut.gain.value = 1;
    var dry = ut;
    if (vatten) { var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = .7; ut.connect(lp); dry = lp; }
    dry.connect(mg); dry.connect(conv);
    st.lj = { ctx: ctx, ut: ut, noise: (function () { var b = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })() };
    return st.lj;
  }
  function not(ctx, ut, t0, f0, f1, dur, vol, typ) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ || 'sine';
    o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(ut); o.start(t0); o.stop(t0 + dur + .03);
  }
  function ljudSmall(e, typ) {
    var st = e._gfx; if (!st) return;
    try {
      var lj = ljudNat(e, st); if (!lj) return; var ctx = lj.ctx, t = ctx.currentTime + .005, ut = lj.ut;
      if (typ === 'fel') {
        not(ctx, ut, t, 150, 48, .3, .45, 'sine'); not(ctx, ut, t, 90, 40, .25, .3, 'triangle');
        var ns = ctx.createBufferSource(), ng = ctx.createGain(), nf = ctx.createBiquadFilter(); ns.buffer = lj.noise; nf.type = 'lowpass'; nf.frequency.value = 500;
        ng.gain.setValueAtTime(.3, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .16); ns.connect(nf); nf.connect(ng); ng.connect(ut); ns.start(t); ns.stop(t + .2);
        // dampa musiken kort: ger djup och tyngd
        var mg = e._musicGain; if (mg && mg.gain) { var g0 = mg.gain.value; if (g0 > .001) { mg.gain.cancelScheduledValues(t); mg.gain.setValueAtTime(g0, t); mg.gain.linearRampToValueAtTime(g0 * .35, t + .03); mg.gain.setTargetAtTime(g0, t + .32, .22); } }
      } else if (typ === 'combo') {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { not(ctx, ut, t + i * .055, f, f * 1.002, .22, .2, 'triangle'); });
      } else { not(ctx, ut, t, 784, 1175, .16, .22, 'triangle'); not(ctx, ut, t + .045, 1568, 1568, .2, .09, 'sine'); }
    } catch (err) { }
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
  function ringMaterial(st, mat, nyckel) {
    var tidigare = mat.onBeforeCompile;
    mat.onBeforeCompile = function (sh) {
      if (tidigare && tidigare !== Object.getPrototypeOf(mat).onBeforeCompile) tidigare.call(mat, sh);
      sh.uniforms.uScroll = st.uScroll;
      sh.vertexShader = 'uniform float uScroll;\n' + sh.vertexShader.replace('#include <project_vertex>',
        'vec4 mvPosition = vec4( transformed, 1.0 );\n' +
        '#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n' +
        ' float zi = instanceMatrix[3].z;\n' +
        ' mvPosition.z += (' + ZFAR.toFixed(1) + ' + mod(zi - uScroll - ' + ZFAR.toFixed(1) + ', ' + PERIOD.toFixed(1) + ')) - zi;\n' +
        '#endif\n mvPosition = modelViewMatrix * mvPosition;\n gl_Position = projectionMatrix * mvPosition;');
    };
    mat.customProgramCacheKey = function () { return 'qrg-ring-' + (nyckel || ''); };
  }

  function byggInstanser(e, st) {
    var T = THREE, wc = e.worldId, recept = RECEPT[wc];
    if (!recept) return;
    var mult = (st.niva === 'hog' ? 1.8 : 1) * SEG_N;
    var G = geometrier(); st.geos = G;
    var c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), eul = new T.Euler(), pos = new T.Vector3(), sk = new T.Vector3();
    for (var k = 0; k < recept.length; k++) {
      var rc = recept[k];
      var mat = rc.lys ? new T.MeshBasicMaterial({ color: 0xffffff }) : materialFor(rc, st);
      ringMaterial(st, mat, rc.lys ? 'lys' : rc.t); st.mats.push(mat);
      var n = Math.round(rc.n * mult), r = slump(hash(wc + ':' + k));
      var im = new T.InstancedMesh(G[rc.g], mat, n);
      for (var j = 0; j < n; j++) {
        var side = r() < .5 ? -1 : 1;
        var x = side * (rc.x0 + r() * (rc.x1 - rc.x0));
        var z = ZFAR + r() * PERIOD;
        var w = rc.s0 + r() * (rc.s1 - rc.s0), h = rc.h0 + r() * (rc.h1 - rc.h0);
        pos.set(x, rc.y + (rc.yv ? r() * rc.yv : 0), z);
        if (rc.rot) eul.set(r() * 6.28, r() * 6.28, r() * 6.28); else eul.set((r() - .5) * .22, r() * 6.28, (r() - .5) * .22);
        q.setFromEuler(eul);
        if (rc.g === 'sten') sk.set(w, Math.max(.04, w * (.35 + r() * .5)), w * (.7 + r() * .6));
        else sk.set(w, h, w * (rc.g === 'ico' ? .7 + r() * .6 : 1));
        m.compose(pos, q, sk); im.setMatrixAt(j, m);
        rc.col(r, c); if (rc.lys) c.multiplyScalar(rc.lys); im.setColorAt(j, c);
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
    var st = { niva: niva, mats: [], geos: null, extra: [], restore: [], t0: performance.now(), ramar: 0, summa: 0, uScroll: { value: 0 } };
    e._gfx = st;
    if (niva === 'lag') return;
    st.root = new THREE.Group(); st.root.name = 'qr-grafik'; e.scene.add(st.root);
    try { byggInstanser(e, st); } catch (err) { console.warn('grafik: instanser', err); }
    try { pbrMark(e, st); } catch (err) { console.warn('grafik: pbr', err); }
    try { if (!st.geos) st.geos = geometrier(); if (postInit(e, st)) { glattaMark(e, st); byggLampor(e, st); byggStralar(e, st); byggPartiklar(e, st); } } catch (err) { console.warn('grafik: post/reflektion', err); st.post = false; st.reflOn = false; }
    Q.uppdatera(e);
  };

  Q.uppdatera = function (e) {
    var st = e._gfx; if (!st) return;
    st.uScroll.value = e.scrollPos || 0;
  };

  Q.rita = function (e) {
    var st = e._gfx, r = e.renderer;
    if (!st || st.niva === 'lag' || !st.post) { r.render(e.scene, e.camera); if (st) Q._mat(e, st); return; }
    Q.uppdatera(e);
    r.info.reset(); postStorlek(e, st); uppdPart(e, st); juiceSteg(e, st);
    var U = st.U; if (U) { U.qrT.value = performance.now() / 1000; U.qrZ.value = e.scrollPos || 0; }
    if (st.reflOn && (st.reflN++ % st.reflVar) === 0) reflPass(e, st);
    r.setRenderTarget(st.rt); r.render(e.scene, e.camera);
    bloomOchUt(e, st);
    Q._mat(e, st);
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
      for (var ri = st.restore.length - 1; ri >= 0; ri--) {
        var rs = st.restore[ri], mm = rs.m;
        if ('bump' in rs) { mm.bumpMap = rs.bump; mm.normalMap = rs.nrm; mm.roughnessMap = rs.rgh; if (rs.nsc) mm.normalScale.copy(rs.nsc); }
        if ('obc' in rs) { mm.onBeforeCompile = rs.obc; mm.customProgramCacheKey = rs.key || Object.getPrototypeOf(mm).customProgramCacheKey; mm.roughness = rs.rf; mm.metalness = rs.mt || 0; }
        mm._qrG = 0; mm.needsUpdate = true;
      }
      ['rt', 'bA', 'bB', 'cA', 'cB', 'reflRT'].forEach(function (k) { if (st[k]) st[k].dispose(); });
      if (st.lj) { try { st.lj.ut.disconnect(); } catch (x) { } }
      if (st.fov0 && e.camera) { e.camera.fov = st.fov0; e.camera.updateProjectionMatrix(); }
      if (st.post) { e.renderer.info.autoReset = true; e.renderer.setRenderTarget(null); }
    } catch (err) { }
    e._gfx = null;
  };

  // Installningsknappen: Auto > Hog > Normal > Lag.
  Q.etikett = function () {
    return { auto: '🎨 Graphics: Auto', hog: '🎨 Graphics: High', normal: '🎨 Graphics: Normal', lag: '🎨 Graphics: Low' }[lasPref()];
  };
})();
