p='grafik.js'
s=open(p,encoding='utf-8',newline='').read()
crlf='\r\n' in s
s=s.replace('\r\n','\n')
s=s.replace("(ljuspass + tva nivaer gaussblur)\n","(ljuspass + tva nivaer gaussblur)\n *   steg 5  GPU-partiklar (regn, bubblor, snö, glöd, pollen) + volymljus (additiva ljuskoner/ljusstrålar)\n",1)
kod = r"""  // ------------------------------------------------------------ steg 5: GPU-partiklar + volymljus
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
    jungle: { kalla: 'strale', n: 12, rad: 1.1, len: 15, col: [1, .95, .7], a: .11, y: 16, vinkel: .34 },
    underwater: { kalla: 'strale', n: 9, rad: .9, len: 16, col: [.4, .85, 1], a: .1, y: 15, vinkel: .2 },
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

"""
s=s.replace("  function geometrier() {",kod+"  function geometrier() {",1)
s=s.replace("glattaMark(e, st); byggLampor(e, st); }","glattaMark(e, st); byggLampor(e, st); byggStralar(e, st); byggPartiklar(e, st); }",1)
s=s.replace("    r.info.reset(); postStorlek(e, st);","    r.info.reset(); postStorlek(e, st); uppdPart(e, st);",1)
open(p,'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n') if crlf else s)
