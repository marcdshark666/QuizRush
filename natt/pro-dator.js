// Skärmbilder i datorformat (1280×720) och i liggande telefon (844×390) — ryms de nya delarna? (2026-11-24)
const q = require('../quizcli.js');
const path = require('path');
(async () => {
  const server = await q.serva(5299);
  const ut = path.join(__dirname, '..', 'skarmbilder');
  for (const [namn, w, h, mobil] of [['dator', 1280, 720, false], ['liggande', 844, 390, true]]) {
    const c = await q.cdpOppna({ w, h, dpr: 1, mobil });
    try {
      await c.ga(`${q.bas(server)}/index.html?lang=sv&noshuffle=1`);
      await q.sov(2500);
      await c.utvardera("localStorage.setItem('quizrush_intro','1');QRPro.bibLaggTill({titel:'Hjärtsvikt — föreläsning 3',fragor:demoFragor('hospital'),svarighet:'hard'});QRPro.malaHem()");
      await q.sov(300);
      console.log(await c.foto(path.join(ut, `pro3-${namn}-hem.png`)));
      await c.utvardera(`launchGame([{question:'En 67-årig kvinna söker akut med tilltagande andfåddhet sedan tre dagar, svullna underben och svårt att ligga plant om natten. Vilket fynd talar starkast för vänstersidig hjärtsvikt snarare än lunginflammation?',options:['Bilaterala basala rassel och en tredje hjärtton vid auskultation','Ensidig dämpning och bronkiell andning över höger underlob','Feber över 39 grader med frossa och produktiv hosta sedan i går','Normalt NT-proBNP och opåverkad vänsterkammarfunktion på ultraljud'],correct:0,explanation:'Bilaterala rassel och tredje hjärtton tyder på vätskeöverskott och stel fyllnad, vilket passar hjärtsvikt. Ensidiga fynd och feber talar för infektion.',topic:'Hjärtsvikt'},{question:'Kort fråga?',options:['Ja','Nej','Kanske','Vet ej'],correct:0}],{kalla:'ovning'})`);
      await q.sov(7200);
      console.log(await c.foto(path.join(ut, `pro3-${namn}-fraga.png`)));
      await c.utvardera("curGame._answer(1)"); await q.sov(1500);
      console.log(await c.foto(path.join(ut, `pro3-${namn}-forklaring.png`)));
      console.log(namn, 'mått:', await c.utvardera("JSON.stringify((()=>{const r=(s)=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return [b.left|0,b.top|0,b.right|0,b.bottom|0]};return {w:innerWidth,h:innerHeight,kort:r('#qr-forklar'),fraga:r('#q-text'),alt:r('#q-opts'),hjalp:r('#qr-hjalp'),sido:r('#qr-sido')}})())"));
      console.log(namn, 'konsolfel:', c.fel.length, c.fel.slice(0, 2).join(' | '));
    } catch (e) { console.log('KRASCH', namn, e.message); }
    finally { await c.stang(); }
  }
  q.stoppa(server);
})();
