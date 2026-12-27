// Prov av uppläsningsknappen vid frågan + automatisk uppläsning i inställningar (2026-12-27).
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5297);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2000);
    await ev("localStorage.setItem('quizrush_intro','1');localStorage.removeItem('quizrush_vy')");
    ok('Inställning finns, "automatiskt"', await ev("/automatiskt/i.test(document.getElementById('qr-las-knapp').textContent)"));
    // Lås talsyntesen så vi ser vad som sägs.
    await ev("window.__sagt=[];window.__talar=false;speechSynthesis.speak=function(u){window.__sagt.push(u.text);window.__talar=true};speechSynthesis.cancel=function(){window.__talar=false};Object.defineProperty(speechSynthesis,'speaking',{get:function(){return window.__talar},configurable:true})");
    await ev("document.getElementById('demo-btn').click()");
    await q.sov(6500);
    ok('Knappen syns vid frågan', await ev("(function(){var b=document.getElementById('qr-las-nu');return !!b&&!b.hidden&&b.offsetWidth>0})()"));
    ok('Auto AV: inget lästes upp av sig självt', await ev("window.__sagt.length===0"));
    await ev("document.getElementById('qr-las-nu').click()");
    await q.sov(300);
    const sagt = await ev("JSON.stringify(window.__sagt)");
    ok('Knapptryck läser frågan + alternativ', await ev("window.__sagt.length===1&&/A: /.test(window.__sagt[0])"), String(sagt).slice(0, 90));
    await ev("document.getElementById('qr-las-nu').click()");
    ok('Andra trycket tystar', await ev("window.__talar===false"));
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
