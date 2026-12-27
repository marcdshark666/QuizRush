// Prov: valet "Ingen nedräkning" (obegränsad tid) finns, sparas och översätts.
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5297);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2500);
    await ev("localStorage.setItem('quizrush_intro','1')");
    ok('Knappen finns', await ev("!!document.getElementById('qr-otid-knapp')"));
    ok('Svensk text', await ev("document.getElementById('qr-otid-knapp').textContent.includes('Ingen nedräkning')"));
    ok('Av som standard', await ev("document.getElementById('qr-otid-knapp').getAttribute('aria-pressed')==='false'"));
    await ev("document.getElementById('qr-otid-knapp').click()");
    ok('På efter klick', await ev("document.getElementById('qr-otid-knapp').getAttribute('aria-pressed')==='true'"));
    ok('Sparas', await ev("JSON.parse(localStorage.getItem('quizrush_vy')).otid===true"));
    await ev("document.getElementById('qr-otid-knapp').click()");
    ok('Av igen', await ev("JSON.parse(localStorage.getItem('quizrush_vy')).otid===false"));
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
