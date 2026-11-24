// Skärmbild av en lång, svår fråga på mobilbredd (390 px) — ryms den, går den att läsa?
const q = require('../quizcli.js');
const path = require('path');
(async () => {
  const server = await q.serva(5296);
  const c = await q.cdpOppna({ dpr: 2 });
  const ut = path.join(__dirname, '..', 'skarmbilder');
  const tagg = process.argv[2] || 'lang';
  const extra = process.argv[3] || '';
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv&noshuffle=1`);
    await q.sov(2500);
    await c.utvardera("localStorage.setItem('quizrush_intro','1')");
    if (extra) await c.utvardera(extra);
    await c.utvardera(`launchGame([{question:'En 67-årig kvinna söker akut med tilltagande andfåddhet sedan tre dagar, svullna underben och svårt att ligga plant om natten. Vilket av följande fynd talar starkast för att besvären beror på vänstersidig hjärtsvikt snarare än en lunginflammation?',options:['Bilaterala basala rassel och en tredje hjärtton vid auskultation','Ensidig dämpning och bronkiell andning över höger underlob','Feber över 39 grader med frossa och produktiv hosta sedan i går','Normalt NT-proBNP och opåverkad vänsterkammarfunktion på ultraljud'],correct:0,explanation:'Bilaterala rassel och tredje hjärtton tyder på vätskeöverskott och stel fyllnad, vilket passar hjärtsvikt. Ensidiga fynd och feber talar för infektion.',topic:'Hjärtsvikt'},{question:'Kort fråga?',options:['Ja','Nej','Kanske','Vet ej'],correct:0,explanation:'Ja.',topic:'Kort'}],{kalla:'ovning'})`);
    await q.sov(7200);
    console.log(await c.foto(path.join(ut, `pro-${tagg}-fraga.png`)));
    await c.utvardera("(()=>{const g=curGame;g._answer(1)})()");
    await q.sov(1500);
    console.log(await c.foto(path.join(ut, `pro-${tagg}-forklaring.png`)));
    console.log('matt:', await c.utvardera("JSON.stringify({w:innerWidth,h:innerHeight,q:document.getElementById('q-text').getBoundingClientRect().bottom|0,opts:document.getElementById('q-opts').getBoundingClientRect().top|0})"));
    console.log('konsolfel:', c.fel.length, c.fel.slice(0, 3).join(' | '));
  } catch (e) { console.log('KRASCH', e.message); }
  finally { await c.stang(); q.stoppa(server); }
})();
