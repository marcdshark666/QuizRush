// Skärmbilder av QUIZ RUSH PRO (2026-11-24): hemskärmen med bibliotek, förklaringsrutan, resultatet.
const q = require('../quizcli.js');
const path = require('path');
(async () => {
  const server = await q.serva(5294);
  const c = await q.cdpOppna({ dpr: 2 });
  const ut = path.join(__dirname, '..', 'skarmbilder');
  const sprak = process.argv[2] || 'en';
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=${sprak}`);
    await q.sov(2500);
    await c.utvardera(`(()=>{localStorage.setItem('quizrush_intro','1');
      QRPro.bibLaggTill({titel:'Cardiology — heart failure lecture',fragor:demoFragor('hospital'),svarighet:'hard'});
      QRPro.bibLaggTill({titel:'Ancient civilizations',fragor:demoFragor('jungle'),svarighet:'easy'});
      const d={d:{}};for(let i=0;i<4;i++){const t=new Date();t.setDate(t.getDate()-i);d.d[t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')]=[14-i,11-i]}
      localStorage.setItem('quizrush_dag',JSON.stringify(d));QRPro.malaHem()})()`);
    await q.sov(400);
    await c.utvardera("document.getElementById('qr-hem').scrollIntoView({block:'start'})");
    await q.sov(400);
    console.log(await c.foto(path.join(ut, `pro-hem-${sprak}.png`)));
    await c.utvardera("document.querySelector('.qr-bib-spela').click()");
    await q.sov(7500);
    await c.utvardera("(()=>{const g=curGame;const qq=g.qs[g.cur];g._answer((qq.correct+1)%4)})()");
    await q.sov(1400);
    console.log(await c.foto(path.join(ut, `pro-forklaring-${sprak}.png`)));
    for (let i = 0; i < 30; i++) {
      await c.utvardera("(()=>{const fo=document.getElementById('qr-forklar-ok');if(fo)fo.click();const g=curGame;if(g&&g.answering){const qq=g.qs[g.cur];g._answer(Math.random()<.5?qq.correct:(qq.correct+1)%4)}})()");
      await q.sov(1300);
      if (i === 3) console.log(await c.foto(path.join(ut, `pro-spel-${sprak}.png`)));
      if (await c.utvardera("document.getElementById('results-screen').classList.contains('active')")) break;
    }
    await q.sov(2500);
    await c.utvardera("document.getElementById('qr-svaga').scrollIntoView({block:'start'})");
    await q.sov(400);
    console.log(await c.foto(path.join(ut, `pro-resultat-${sprak}.png`)));
    await c.utvardera("document.querySelector('.results-actions').scrollIntoView({block:'center'})");
    await q.sov(300);
    console.log(await c.foto(path.join(ut, `pro-resultat2-${sprak}.png`)));
    console.log('konsolfel:', c.fel.length, c.fel.slice(0, 4).join(' | '));
  } catch (e) { console.log('KRASCH', e.message); }
  finally { await c.stang(); q.stoppa(server); }
})();
