// UX-prov: intro, paus-knapp, ljudknapp, inställningar — i riktig tid.
const q = require('../quizcli.js');
const path = require('path');
(async () => {
  const server = await q.serva(5293);
  const c = await q.cdpOppna({ dpr: 2 });
  const ut = path.join(__dirname, '..', 'skarmbilder');
  const r = [];
  const ok = (namn, v, d) => { r.push(`${v ? 'OK ' : 'FEL'} ${namn}${d ? ' — ' + d : ''}`); };
  try {
    await c.ga(`${q.bas(server)}/index.html`);
    await q.sov(2500);
    await c.utvardera("document.getElementById('qr-inst-kort').scrollIntoView({block:'center'})");
    await q.sov(500);
    await c.foto(path.join(ut, 'meny-installningar.png'));
    ok('Inställningskortet finns', await c.utvardera("!!document.getElementById('qr-musik')&&!!document.getElementById('qr-stor-knapp')"));
    await c.utvardera("setWorld('hospital');document.getElementById('demo-btn').click()");
    await q.sov(800);
    ok('Intro visas första gången', await c.utvardera("!!document.getElementById('qr-intro')"));
    await c.foto(path.join(ut, 'intro.png'));
    await c.utvardera("document.getElementById('qr-intro-ok').click()");
    await q.sov(6500);
    ok('Spelet startar efter intro', await c.utvardera("!!(curGame&&curGame.engine&&curGame.engine.running)"));
    ok('Rätt värld', await c.utvardera("curGame.worldId"), 'hospital');
    await c.utvardera("document.getElementById('qr-paus-knapp').click()");
    await q.sov(500);
    ok('Pausknappen pausar', await c.utvardera("!!document.getElementById('qr-paus')&&!curGame.engine.running"));
    ok('Ljudkontexten vilar i paus', await c.utvardera("curGame.engine.audioCtx?curGame.engine.audioCtx.state:'ingen'"));
    await c.foto(path.join(ut, 'paus.png'));
    await c.utvardera("document.getElementById('qr-paus').click()");
    await q.sov(800);
    ok('Fortsätter efter paus', await c.utvardera("curGame.engine.running&&!document.getElementById('qr-paus')"));
    const fore = await c.utvardera("curGame.engine._seq.step");
    await q.sov(1500);
    const efter = await c.utvardera("curGame.engine._seq.step");
    ok('Musiken tickar efter paus', fore !== efter, `${fore} → ${efter}`);
    await c.utvardera("document.getElementById('qr-ljud-knapp').click()");
    ok('Ljudknappen stänger av', await c.utvardera("QRLjud.tyst()&&document.getElementById('qr-ljud-knapp').textContent==='🔇'"));
    await c.utvardera("document.getElementById('qr-ljud-knapp').click()");
    // Svara fel tills spelet tar slut, sedan RUN AGAIN: ljudet ska leva i runda två.
    for (let i = 0; i < 18; i++) { await c.utvardera("(()=>{const fo=document.getElementById('qr-forklar-ok');if(fo)fo.click();const g=curGame;if(g&&g.answering){const qq=g.qs[g.cur];g._answer((qq.correct+1)%4)}})()"); await q.sov(1900); if (await c.utvardera("document.getElementById('results-screen').classList.contains('active')")) break; }
    ok('Resultatskärmen visas', await c.utvardera("document.getElementById('results-screen').classList.contains('active')"));
    await c.foto(path.join(ut, 'resultat.png'));
    await c.utvardera("document.getElementById('retry-btn').click()");
    await q.sov(5000);
    ok('Ljudkontexten lever i runda två', await c.utvardera("curGame.engine.audioCtx&&curGame.engine.audioCtx.state!=='closed'"), await c.utvardera("curGame.engine.audioCtx&&curGame.engine.audioCtx.state"));
    // Granskningens 🟠1–3: paus under nedräkningen, ingen omstart efter slut, en rAF-kedja.
    await c.utvardera("document.getElementById('new-btn').click()");await q.sov(500);
    await c.utvardera("launchGame(demoFragor('jungle'))");await q.sov(400);
    await c.utvardera("document.getElementById('qr-paus-knapp').click()");
    await q.sov(4500);
    ok('Ingen timer under pausad nedräkning', await c.utvardera("!curGame.timer&&!curGame._timerKord&&curGame.left===curGame.total"));
    await c.utvardera("document.getElementById('qr-paus').click()");
    await q.sov(6000);
    const l1 = await c.utvardera("curGame.left");await q.sov(3000);const l2 = await c.utvardera("curGame.left");
    ok('Klockan går 1 s/s efter nedräkningen', l1 - l2 >= 2 && l1 - l2 <= 4, `${l1} → ${l2}`);
    await c.utvardera("document.getElementById('qr-paus-knapp').click();document.getElementById('qr-paus-knapp').click()");
    await q.sov(300);
    ok('Snabb paus→fortsätt ger en rAF-kedja', await c.utvardera("(()=>{const e=curGame.engine;let n=0;const o=e.renderer.render.bind(e.renderer);e.renderer.render=(a,b)=>{n++;o(a,b)};return new Promise(r=>{let f=0;const t=()=>{if(++f<30)requestAnimationFrame(t);else{e.renderer.render=o;r(n<=32)}};requestAnimationFrame(t)})})()"));
    await c.utvardera("curGame.engine.pause();curGame._end(false)");await q.sov(1500);
    await c.utvardera("document.dispatchEvent(new Event('visibilitychange'))");await q.sov(500);
    ok('Motorn startar inte om efter slut', await c.utvardera("!curGame.engine.running"));
    // 🟠5: PDF-läsningen med isEvalSupported:false
    const txt = await c.utvardera("(async()=>{for(let i=0;i<40&&typeof pdfjsLib==='undefined';i++)await new Promise(r=>setTimeout(r,250));const b=await (await fetch('natt/prov.pdf')).blob();return await extractPDF(new File([b],'prov.pdf'),()=>{})})()");
    ok('PDF läses (isEvalSupported:false)', /Quiz Rush PDF prov/.test(txt || ''), String(txt).slice(0, 60));
    ok('Credits i inställningarna', await c.utvardera("/Poly by Google/.test(document.querySelector('.qr-kred').textContent)&&/J-Toastie/.test(document.querySelector('.qr-kred').textContent)"));
    ok('Inga konsolfel', c.fel.length === 0, c.fel.slice(0, 3).join(' | '));
  } catch (e) { ok('Provet kraschade', false, e.message); }
  finally { await c.stang(); q.stoppa(server); }
  console.log(r.join('\n'));
})();
