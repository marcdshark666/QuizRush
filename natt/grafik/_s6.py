p='grafik.js'
s=open(p,encoding='utf-8',newline='').read()
crlf='\r\n' in s
s=s.replace('\r\n','\n')
s=s.replace(" *   steg 5  GPU-partiklar"," *   steg 6  ACES (i materialen) + gradering per varld, vignett, rorelseoskarpa, hit-stop/skak/kamerapunch, ljudforstarkning\n *   steg 5  GPU-partiklar",1)
# ---------------- composite shader
i=s.index("  var FRAG_UT = [")
j=s.index("  var FRAG_LJUS = [")
ny = r"""  // Gradering per varld: lift = skuggtint, gain = hogdagertint, sat, contrast, vignett.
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
"""
s=s[:i]+ny+s[j:]
s=s.replace("uA: { value: bl.a }, uB: { value: bl.b } });","uA: { value: bl.a }, uB: { value: bl.b },\n      uSat: { value: gr.sat }, uCon: { value: gr.con }, uVig: { value: gr.vig }, uShock: { value: 0 }, uCA: { value: 0 }, uMB: { value: 0 }, uAsp: { value: 1 },\n      uLift: { value: new T.Vector3(gr.lift[0], gr.lift[1], gr.lift[2]) }, uGain: { value: new T.Vector3(gr.gain[0], gr.gain[1], gr.gain[2]) }, uFlash: { value: new T.Vector3(1, .2, .1) } });",1)
s=s.replace("var bl = BLOOM[e.worldId] || BLOOM.jungle; st.bl = bl;","var bl = BLOOM[e.worldId] || BLOOM.jungle, gr = GRAD[e.worldId] || GRAD.jungle; st.bl = bl; st.fov0 = e.camera.fov; st.shock = 0; st.punch = 0; st.hs = 0; st.tlast = performance.now(); krokar(e);",1)
# per-frame uniforms
s=s.replace("    var U = st.mUt.uniforms; U.tS.value = st.rt.texture; U.tB1.value = st.bA.texture; U.tB2.value = st.cB.texture;","""    var U = st.mUt.uniforms; U.tS.value = st.rt.texture; U.tB1.value = st.bA.texture; U.tB2.value = st.cB.texture;
    U.uAsp.value = st.w / st.h; var rm = !Q.lugn();
    U.uShock.value = st.shock; U.uCA.value = (rm && st.niva === 'hog') ? st.shock * .012 : 0;
    U.uMB.value = (rm && st.niva === 'hog') ? Math.min(.05, (e.speedBoost ? .045 : .012) + (e.stumbling ? 0 : 0)) : 0;""",1)
# frame bookkeeping in rita
s=s.replace("    r.info.reset(); postStorlek(e, st); uppdPart(e, st);","    r.info.reset(); postStorlek(e, st); uppdPart(e, st); juiceSteg(e, st);",1)
kod = r"""  // ------------------------------------------------------------ steg 6: juice (hit-stop, skak, punch, ljud)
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

"""
s=s.replace("  function geometrier() {",kod+"  function geometrier() {",1)
# riv: stang ljudnat, aterstall fov
s=s.replace("      if (st.post) { e.renderer.info.autoReset = true;","      if (st.lj) { try { st.lj.ut.disconnect(); } catch (x) { } }\n      if (st.fov0 && e.camera) { e.camera.fov = st.fov0; e.camera.updateProjectionMatrix(); }\n      if (st.post) { e.renderer.info.autoReset = true;",1)
open(p,'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n') if crlf else s)
