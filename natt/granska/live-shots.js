// Granskning efter deploy: live-sidan (sedda-lager + repetition) på mobil och dator -> natt/granska/*.png
const q = require('../../quizcli.js'); const path = require('path');
const URL = process.argv[2] || 'https://quiz-rush-game.vercel.app/index.html?lang=sv';
(async () => {
  for (const [namn, o] of [['mobil', { w: 412, h: 915, dpr: 2, mobil: true }], ['dator', { w: 1280, h: 800, dpr: 1, mobil: false }]]) {
    const c = await q.cdpOppna(o);
    const ev = (s) => c.utvardera(s);
    try {
      await c.ga(URL); await q.sov(3000);
      await ev("localStorage.clear();localStorage.setItem('quizrush_intro','1');true");
      await c.ga(URL); await q.sov(3000);
      await ev("(()=>{const b=document.getElementById('qs-hoppa');if(b)b.click();return true})()"); await q.sov(1500);   // förstasidan: starta utan musik
      // en svag fråga som förfallit + ett bibliotek där allt är sett
      await ev(`(()=>{const T0=Date.now.bind(Date);Date.now=()=>T0()-3*864e5;
        QRPro.bankUppdatera({question:'Vad heter Sveriges huvudstad?',options:['Stockholm','Oslo','Bergen','Malmö'],correct:0,explanation:'Stockholm.'},false,false,false);Date.now=T0;
        const fr=[];for(let i=0;i<5;i++)fr.push({question:'Granskningsfråga nummer '+i+' om kaffe',options:['a','b','c','d'],correct:0,explanation:'',topic:'t'});
        QRPro.bibLaggTill({titel:'Allt sett',fragor:fr});fr.forEach(x=>QRSedda.markera(x.question));QRPro.malaHem();return true})()`);
      await q.sov(800);
      await ev("[...document.querySelectorAll('button,[role=tab]')].filter(b=>/Spela nu/.test(b.textContent)&&b.offsetParent)[0]&&[...document.querySelectorAll('button,[role=tab]')].filter(b=>/Spela nu/.test(b.textContent)&&b.offsetParent)[0].click();true"); await q.sov(700);
      await ev("document.getElementById('qr-rep-hem')&&document.getElementById('qr-rep-hem').scrollIntoView({block:'center'});true");
      await q.sov(500);
      await c.foto(path.join(__dirname, `hem-${namn}.png`));
      console.log(namn, 'hemknapp:', await ev("(document.getElementById('qr-rep-hem')||{}).textContent"));
      await ev("document.querySelector('.qr-bib-spela').click();true"); await q.sov(900);
      await c.foto(path.join(__dirname, `slut-${namn}.png`));
      console.log(namn, 'dialog:', await ev("!!document.getElementById('qr-sedda-dlg')&&document.getElementById('qr-sedda-dlg').innerText.replace(/\\n/g,' | ')"));
      await ev("document.getElementById('qr-sedda-stang').click();QRPro.repetera();true");
      for (let i = 0; i < 40 && !(await ev("!!document.querySelector('#q-strip .qr-rep')")); i++) await q.sov(250);
      await q.sov(500);
      await c.foto(path.join(__dirname, `repetition-${namn}.png`));
      console.log(namn, 'etikett:', await ev("(document.querySelector('#q-strip .qr-rep')||{}).textContent"), '| fråga:', await ev("(document.getElementById('q-text')||{}).textContent"));
    } catch (e) { console.log('FEL', namn, e.message); }
    await c.stang();
  }
  process.exit(0);
})();
