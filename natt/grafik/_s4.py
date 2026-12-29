import re
p='grafik.js'
s=open(p,encoding='utf-8',newline='').read()
crlf='\r\n' in s
s=s.replace('\r\n','\n')

# ---- header
s=s.replace(" *   steg 3  planar reflektion"," *   steg 4  emissive material (HDR-farger) + bloom (bright-pass, 2 niv\u00e5er separabel gaussblur)\n *   steg 3  planar reflektion",1) if False else s.replace("(+ HDR-RT-kedjan)\n"," (+ HDR-RT-kedjan)\n *   steg 4  emissive material (HDR-farger) + bloom (ljuspass + tva nivaer gaussblur)\n",1)

# ---- bloom code replaces FRAG_SAM + postInit/postStorlek
i=s.index("  var FRAG_SAM = [")
j=s.index("  // ------------------------------------------------------------ steg 3: reflektion + ljus")
bloom = r"""  // Bloom-parametrar per varld: troskel/knae (pa ACES-mappade varden), styrka pa tva nivaer.
  var BLOOM = {
    jungle: { thr: .8, knee: .25, a: .32, b: .3 }, underwater: { thr: .5, knee: .3, a: .75, b: .7 }, city: { thr: .55, knee: .3, a: .85, b: .75 },
    snakepit: { thr: .6, knee: .3, a: .55, b: .5 }, arctic: { thr: .82, knee: .2, a: .3, b: .28 }, ocean: { thr: .5, knee: .3, a: .7, b: .65 },
    dragon: { thr: .55, knee: .3, a: .85, b: .8 }, hospital: { thr: .86, knee: .15, a: .28, b: .22 }
  };
  var FRAG_UT = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tS, tB1, tB2; uniform float uA, uB;',
    'vec3 sRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - .055, step(vec3(.0031308), c)); }',
    'void main(){ vec3 c = texture2D(tS, vUv).rgb;',
    '  c += texture2D(tB1, vUv).rgb * uA + texture2D(tB2, vUv).rgb * uB;',
    '  c = sRGB(clamp(c, 0.0, 1.0));',
    '  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.0;',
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
    var bl = BLOOM[e.worldId] || BLOOM.jungle; st.bl = bl;
    st.w = 0; st.h = 0; st.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); st.qs = new T.Scene();
    st.mUt = qmat(FRAG_UT, { tS: { value: null }, tB1: { value: null }, tB2: { value: null }, uA: { value: bl.a }, uB: { value: bl.b } });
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
    mS.uniforms.tS.value = st.bA.texture; mS.uniforms.uDir.value.set(1 / d.w8, 0); qpass(r, st, mS, st.cA);
    mS.uniforms.tS.value = st.cA.texture; mS.uniforms.uDir.value.set(0, 1 / d.h8); qpass(r, st, mS, st.cB);
    var U = st.mUt.uniforms; U.tS.value = st.rt.texture; U.tB1.value = st.bA.texture; U.tB2.value = st.cB.texture;
    qpass(r, st, st.mUt, null);
  }

"""
s=s[:i]+bloom+s[j:]
s=s.replace("    r.setRenderTarget(null); r.render(st.qs, st.qc);\n    Q._mat(e, st);","    bloomOchUt(e, st);\n    Q._mat(e, st);")
s=s.replace("      if (st.rt) st.rt.dispose(); if (st.reflRT) st.reflRT.dispose();","      ['rt', 'bA', 'bB', 'cA', 'cB', 'reflRT'].forEach(function (k) { if (st[k]) st[k].dispose(); });")

# ---- emissive recept: lys-items
def ins(world, line):
    global s
    i=s.index('    '+world+': [')
    j=s.index('\n    ]',i)
    s=s[:j]+',\n'+line+s[j:]
ins('jungle',"      { t: 'organic', lys: 3.2, g: 'ico', n: 22, x0: 2.4, x1: 8, s0: .05, s1: .13, h0: .05, h1: .1, y: .08, col: pal([[.5, .9, .6], [.82, .8, .62], [.14, .9, .6]]), rough: 1, rot: 1 }")
ins('underwater',"      { t: 'organic', lys: 3.4, g: 'kula', n: 22, x0: 2.5, x1: 9, s0: .08, s1: .26, h0: .08, h1: .26, y: 1.2, yv: 3.6, col: pal([[.5, .9, .6], [.86, .8, .62], [.58, .9, .62]]), rough: 1 }")
ins('city',"      { t: 'organic', lys: 4.5, g: 'box', n: 6, x0: 6.0, x1: 6.8, s0: .22, s1: .3, h0: 1.4, h1: 2.6, y: 3.2, yv: 4.5, col: pal([[.92, .95, .6], [.5, 1, .6], [.12, .95, .6], [.78, .95, .6]]), rough: 1, yaw0: 1 }")
ins('ocean',"      { t: 'organic', lys: 3.0, g: 'kula', n: 18, x0: 2.5, x1: 9, s0: .08, s1: .22, h0: .08, h1: .22, y: 1.0, yv: 3.5, col: pal([[.52, .9, .6], [.6, .9, .62]]), rough: 1 }")
ins('dragon',"      { t: 'rock', lys: 3.6, g: 'ico', n: 22, x0: 2.5, x1: 9, s0: .06, s1: .16, h0: .06, h1: .12, y: .05, col: pal([[.04, 1, .55], [.08, 1, .55]]), rough: 1, rot: 1 }")
ins('snakepit',"      { t: 'rock', lys: 2.8, g: 'ico', n: 12, x0: 3, x1: 9, s0: .05, s1: .11, h0: .05, h1: .1, y: .06, col: pal([[.3, 1, .55], [.12, 1, .55]]), rough: 1, rot: 1 }")
# yv (hojdvariation) i byggInstanser + lys-material
s=s.replace("        pos.set(x, rc.y, z);\n        if (rc.rot)","        pos.set(x, rc.y + (rc.yv ? r() * rc.yv : 0), z);\n        if (rc.rot)",1)
s=s.replace("      var mat = materialFor(rc, st);\n      ringMaterial(st, mat, rc.t);","      var mat = rc.lys ? new T.MeshBasicMaterial({ color: 0xffffff }) : materialFor(rc, st);\n      ringMaterial(st, mat, rc.lys ? 'lys' : rc.t);",1)
s=s.replace("        rc.col(r, c); im.setColorAt(j, c);","        rc.col(r, c); if (rc.lys) c.multiplyScalar(rc.lys); im.setColorAt(j, c);",1)
# starkare emissive i fonster
s=s.replace("o.emissiveIntensity = 1.3;","o.emissiveIntensity = 2.1;")
open(p,'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n') if crlf else s)
