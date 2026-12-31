// Löpkänsla à la Temple Run 2 (Marc 2026-12-31): framåtlutad sprint med kroppsvridning,
// kamera som drar bakåt vid fart (FOV), rullar i steget och tippar in i svängar,
// damm vid varje fotisättning och kameraduns vid jump/landning/snubbel.
// Egen kod (ingen kod eller grafik kopierad från Poki/Temple Run). Ligger utanför spel.js
// (som byggs om av bygg-fran-quizrush.mjs) och kopplas på JungleEngine vid körning.
// "Lugn rörelse" (body.qr-lugn) och prefers-reduced-motion stänger av allt.
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || typeof JungleEngine === 'undefined') return;
  const P = JungleEngine.prototype;
  if (P._lkPatchad) return;
  P._lkPatchad = true;

  const lugn = () => document.body.classList.contains('qr-lugn') ||
    (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const mjuk = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

  function bygg(m) {
    const n = 28, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({
      color: 0xd8d2c4, size: .22, transparent: true, opacity: .0, depthWrite: false }));
    pts.frustumCulled = false;
    m.scene.add(pts);
    m._lk = { pts, n, i: 0, liv: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n),
      vz: new Float32Array(n), fov: m.camera.fov || 70, roll: 0, yaw: 0, fart: 0, forra: 0,
      landT: 0, uppe: false, svang: 0, svangMal: 0, nastaSvang: 8 + Math.random() * 6 };
    g.getAttribute('position').array.fill(-999);
    // Kameratillägg läggs på precis före varje render (motorn skriver om x/y varje bildruta).
    const r = m.renderer, orig = r.render.bind(r);
    r.render = function (s, c) {
      const L = m._lk;
      if (L && c === m.camera && !lugn()) {
        c.fov = L.fov; c.updateProjectionMatrix();
        c.rotation.z = L.roll; c.rotation.y = L.yaw;
        c.position.y += L.dy || 0; c.position.z = 9.6 + (L.dz || 0);
      }
      orig(s, c);
    };
  }

  function damm(m, x, z) {
    const L = m._lk, p = L.pts.geometry.getAttribute('position').array;
    for (let k = 0; k < 3; k++) {
      const i = L.i = (L.i + 1) % L.n;
      p[i * 3] = x + (Math.random() - .5) * .3; p[i * 3 + 1] = .08; p[i * 3 + 2] = z + .3;
      L.vx[i] = (Math.random() - .5) * 1.2; L.vy[i] = .5 + Math.random() * .8; L.vz[i] = 1.5 + Math.random();
      L.liv[i] = .5;
    }
  }

  const orig = P._spelarFxSteg;
  P._spelarFxSteg = function (t, dt) {
    orig.call(this, t, dt);
    try {
      if (!this.player) return;
      if (!this._lk) bygg(this);
      const L = this._lk;
      if (lugn()) { L.pts.visible = false; return; }
      L.pts.visible = true;
      const vatten = this.worldId === 'underwater' || this.worldId === 'ocean' || this.worldId === 'arctic';
      const fart = this.stumbling ? 0 : this.speedBoost ? 1 : this.fever ? .7 : .45;
      L.fart = mjuk(L.fart, fart, 4, dt);
      const s = Math.sin(this.bob), pl = this.player;

      if (!vatten && !this.jumping && !this.stumbling) {
        // Framåtlutad sprint: lutning växer med farten, höftsväng + axlar mot motsatt ben.
        pl.rotation.x += -.10 - .12 * L.fart;
        pl.rotation.y = Math.sin(this.bob) * .16;
        pl.rotation.z = Math.cos(this.bob) * .05 + L.svang * -.16;
        pl.position.y += Math.abs(Math.cos(this.bob)) * .03 * L.fart;
        // Fötterna: extra spark vid hög fart.
        const f = .18 * L.fart;
        if (this.leftLeg) this.leftLeg.rotation.x += s * f;
        if (this.rightLeg) this.rightLeg.rotation.x -= s * f;
        if (this.leftArm) this.leftArm.rotation.x += -s * f * 1.3 - .25;
        if (this.rightArm) this.rightArm.rotation.x += s * f * 1.3 - .25;
      } else if (this.jumping && !vatten) {
        // Hoppet: kroppen sträcks först, nedfallet "hämtar" ner.
        pl.rotation.x += this.jumpTimer > this.jumpMaxTime * .5 ? -.12 : .08;
      }

      // Fotisättning -> dammpuff (teckenbyte på sin(bob) = ett steg).
      const tecken = Math.sign(s);
      if (tecken !== L.forra && L.forra !== 0 && !this.jumping && !vatten && !this.stumbling) damm(this, pl.position.x, pl.position.z);
      L.forra = tecken;

      // Landning: kort kamerasänkning.
      if (L.uppe && !this.jumping) L.landT = .22;
      L.uppe = this.jumping;
      L.landT = Math.max(0, L.landT - dt);

      // Svängkänsla: då och då "tippar" världen in i en kurva (som banans svängar).
      L.nastaSvang -= dt;
      if (L.nastaSvang <= 0) { L.svangMal = Math.random() < .5 ? -1 : 1; L.nastaSvang = 9 + Math.random() * 9; setTimeout(() => { L.svangMal = 0; }, 1600); }
      L.svang = mjuk(L.svang, L.svangMal, 2.5, dt);

      // Kamera: fart -> FOV, steg -> rull, kurva -> rull+gir, snubbel -> sänk + stampa.
      const malFov = 70 + 7 * L.fart + (this.speedBoost ? 4 : 0);
      L.fov = mjuk(L.fov, malFov, 3, dt);
      const rullMal = (vatten ? 0 : Math.cos(this.bob) * .012 * L.fart) + L.svang * .045;
      L.roll = mjuk(L.roll, this.stumbling ? Math.sin(t * 18) * .03 : rullMal, 8, dt);
      L.yaw = mjuk(L.yaw, L.svang * -.025, 3, dt);
      L.dy = (this.jumping ? 0 : Math.abs(s) * .05 * L.fart) - (L.landT > 0 ? L.landT * .9 : 0) - (this.stumbling ? .25 : 0);
      L.dz = (this.speedBoost ? -.5 : 0) + (this.stumbling ? .8 : 0) + L.fart * -.3;

      // Dammpartiklar.
      const p = L.pts.geometry.getAttribute('position').array;
      let leva = 0;
      for (let i = 0; i < L.n; i++) {
        if (L.liv[i] <= 0) continue;
        L.liv[i] -= dt; leva++;
        p[i * 3] += L.vx[i] * dt; p[i * 3 + 1] += L.vy[i] * dt; p[i * 3 + 2] += L.vz[i] * dt;
        L.vy[i] -= 2.5 * dt;
        if (L.liv[i] <= 0) p[i * 3 + 1] = -999;
      }
      L.pts.geometry.getAttribute('position').needsUpdate = true;
      L.pts.material.opacity = leva ? .55 : 0;
    } catch (e) { if (!this._lkFel) { this._lkFel = 1; console.warn('lopkansla', e); } }
  };
})();
