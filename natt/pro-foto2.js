// Skärmbilder av omgång 2–4 (2026-11-24): snabbspel, inställningar, kortvy, märken. Argument: sv|en [bredd höjd]
const q = require('../quizcli.js');
const path = require('path');
(async () => {
  const server = await q.serva(5298);
  const sprak = process.argv[2] || 'sv';
  const c = await q.cdpOppna({ dpr: 2 });
  const ut = path.join(__dirname, '..', 'skarmbilder');
  const foto = async (namn) => console.log(await c.foto(path.join(ut, `pro2-${namn}-${sprak}.png`)));
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=${sprak}`);
    await q.sov(2500);
    await c.utvardera(`(()=>{localStorage.setItem('quizrush_intro','1');
      QRPro.bibLaggTill({titel:'Hjärtsvikt — föreläsning 3',fragor:demoFragor('hospital'),svarighet:'hard'});
      const d={d:{}};for(let i=0;i<5;i++){const t=new Date();t.setDate(t.getDate()-i);d.d[t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')]=[8+i*4,6+i*2]}
      localStorage.setItem('quizrush_dag',JSON.stringify(d));localStorage.setItem('quizrush_marken',JSON.stringify({forsta:'x',feber:'x',tre:'x'}));QRPro.malaHem()})()`);
    await q.sov(300);
    await c.utvardera("document.querySelector('.qr-fardiga').scrollIntoView({block:'start'})"); await q.sov(400); await foto('snabbspel');
    await c.utvardera("document.getElementById('qr-inst-kort').scrollIntoView({block:'start'})"); await q.sov(400); await foto('installningar');
    await c.utvardera("document.querySelector('.upload-scroll').scrollTop=0;QRPro.visaKort(QRPro.bibLas()[0].id)"); await q.sov(300);
    await c.utvardera("document.querySelector('#qr-lasa .qr-lk').click()"); await q.sov(300); await foto('kort');
    await c.utvardera("document.querySelector('#qr-lasa .qr-lasa-x').click();showScreen('ranks')"); await q.sov(500);
    await c.utvardera("document.getElementById('qr-marken').scrollIntoView({block:'start'})"); await q.sov(400); await foto('marken');
    console.log('konsolfel:', c.fel.length, c.fel.slice(0, 3).join(' | '));
  } catch (e) { console.log('KRASCH', e.message); }
  finally { await c.stang(); q.stoppa(server); }
})();
