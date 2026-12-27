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
    ok('Knapptryck läser frågan + alternativ', await ev("window.__sagt.length===1&&/1: /.test(window.__sagt[0])"), String(sagt).slice(0, 90));
    ok('Högtalare vid varje alternativ (4 st)', await ev("document.querySelectorAll('#q-opts .q-opt .qr-hogt').length===4"));
    await ev("window.__sagt=[];document.querySelectorAll('#q-opts .q-opt .qr-hogt')[1].click()");
    ok('Alternativknappen läser bara sitt alternativ och svarar inte', await ev("window.__sagt.length===1&&/^2: /.test(window.__sagt[0])&&!document.querySelector('.q-opt.disabled')"), '');
    await ev("document.querySelectorAll('#q-opts .q-opt .qr-hogt')[1].click()");
    await ev("document.getElementById('qr-las-nu').click()");
    ok('Andra trycket tystar', await ev("window.__talar===false"));
    // Siffertangenter
    ok('Alternativen visar 1–4', await ev("[...document.querySelectorAll('#q-opts .q-opt .ol')].map(x=>x.textContent).join('')==='1234'"));
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");await q.sov(500);   // stäng ev. välkomstruta
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'3',bubbles:true}))");await q.sov(300);
    ok('Tangent 3 svarar på alternativ 3', await ev("(function(){var l=[...document.querySelectorAll('.q-opt')];return l.length>0&&l.every(x=>x.classList.contains('disabled'))&&(l[2].classList.contains('correct')||l[2].classList.contains('wrong'))})()"));
    // Bibliotek: egna frågor
    await ev("QRPro.bibLaggTill&&0;localStorage.setItem('quizrush_bibliotek',JSON.stringify([{id:'t1',titel:'Prov',fragor:[{question:'Vad är 2+2?',options:['Tre','Fyra','Fem','Sex'],correct:1,explanation:'Två plus två är fyra.'}],skapad:new Date().toISOString()}]))");
    await ev("QRPro.visaKort('t1')");
    await q.sov(300);
    ok('Biblioteket: högtalare vid fråga och facit', await ev("document.querySelectorAll('.qr-lk .qr-hogt').length===2"));
    await ev("window.__sagt=[];document.querySelector('.qr-lk>.qr-hogt').click()");
    ok('Biblioteket läser frågan med alternativ', await ev("window.__sagt.length===1&&/Vad är 2\\+2/.test(window.__sagt[0])&&/1: Tre/.test(window.__sagt[0])"), '');
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
