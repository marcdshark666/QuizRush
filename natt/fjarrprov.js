// Fjärrprov: kör spelet från en publicerad adress (preview eller produktion) i
// headless Chrome och kontrollerar att alla världar startar utan konsolfel, att
// servicearbetaren registreras och att manifestet/sw.js/modellerna svarar 200.
// Användning: node natt/fjarrprov.js https://<adress>
const q = require('../quizcli.js');
(async () => {
  const bas = (process.argv[2] || '').replace(/\/+$/, '');
  if (!/^https:\/\//.test(bas)) { console.error('Ange en https-adress'); process.exit(2); }
  const rader = []; let fel = 0;
  const ok = (namn, v, d) => { if (!v) fel++; rader.push(`${v ? 'OK ' : 'FEL'} ${namn}${d ? ' — ' + d : ''}`); };
  for (const fil of ['index.html', 'sw.js', 'manifest.webmanifest', 'js-gltfloader.js', 'models/Shark.glb', 'models/PoliceM.glb', 'icon-192.png']) {
    try { const r = await fetch(`${bas}/${fil}`, { method: 'GET' }); ok(`HTTP ${fil}`, r.status === 200, String(r.status)); } catch (e) { ok(`HTTP ${fil}`, false, e.message); }
  }
  for (const fil of ['NATTLOGG.md', 'quizcli.js', 'package.json', 'server.js', 'natt/bench-fore.json', 'skarmbilder/jungle.png', '.env.local']) {
    try { const r = await fetch(`${bas}/${fil}`); ok(`Inte publicerad: ${fil}`, r.status === 404, String(r.status)); } catch (e) { ok(`Inte publicerad: ${fil}`, false, e.message); }
  }
  for (const varld of q.WORLDS) {
    let c;
    try {
      c = await q.cdpOppna({});
      await c.ga(`${bas}/index.html?demo=${varld}&dist=20&bench=1`);
      await q.sov(9000);
      const st = await c.utvardera("(()=>{const e=(typeof curGame!=='undefined'&&curGame)?curGame.engine:null;return JSON.stringify({run:!!(e&&e.running),fiende:!!(e&&(e.enemy||e.boulder)),varld:curGame&&curGame.worldId})})()");
      const s = JSON.parse(st);
      ok(`Värld ${varld}`, s.run && s.fiende && s.varld === varld && !c.fel.length, c.fel.length ? c.fel.slice(0, 2).join(' | ') : `${s.varld} kör, fiende ${s.fiende}`);
    } catch (e) { ok(`Värld ${varld}`, false, e.message); } finally { if (c) await c.stang(); }
  }
  // Servicearbetaren: ladda utan bench/selftest och se att den blir aktiv.
  let c;
  try {
    c = await q.cdpOppna({});
    await c.ga(`${bas}/index.html`);
    await q.sov(5000);
    const sw = await c.utvardera("navigator.serviceWorker.getRegistration().then(r=>r?(r.active?'aktiv':'installeras'):'ingen')");
    ok('Servicearbetaren', sw === 'aktiv' || sw === 'installeras', sw);
    const cache = await c.utvardera("caches.keys().then(k=>k.join(','))");
    ok('Cachen heter quizrush-v3', /quizrush-v3/.test(cache), cache);
  } catch (e) { ok('Servicearbetaren', false, e.message); } finally { if (c) await c.stang(); }
  console.log(rader.join('\n'));
  console.log(`\n${fel} fel`);
  process.exitCode = fel ? 1 : 0;
})();
