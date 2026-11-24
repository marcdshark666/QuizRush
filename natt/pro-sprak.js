// Listar texter som fortfarande står på engelska när gränssnittet är svenskt (2026-11-24).
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5297);
  const c = await q.cdpOppna({ dpr: 1 });
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2500);
    const lista = `(()=>{const ut=[];const UND='.qr-egen,#q-text,#q-opts,#journal-list,.qf-rad span,.qf-text,.qr-bib-titel,.qr-kred,script,style,textarea,input';
      const sk=document.querySelector('.screen.active');const w=document.createTreeWalker(sk,NodeFilter.SHOW_TEXT);
      while(w.nextNode()){const n=w.currentNode;const t=n.nodeValue.replace(/\\s+/g,' ').trim();if(!t||!/[A-Za-z]{3}/.test(t))continue;if(n.parentElement.closest(UND))continue;
        if(/[åäöÅÄÖ]/.test(t))continue;ut.push(t)}return [...new Set(ut)].join(' ¦ ')})()`;
    for (const s of ['upload', 'shop', 'ranks', 'hero']) {
      await c.utvardera(`showScreen('${s}')`); await q.sov(900);
      console.log(`--- ${s}: ` + await c.utvardera(lista));
    }
    console.log('konsolfel:', c.fel.length, c.fel.slice(0, 3).join(' | '));
  } catch (e) { console.log('KRASCH', e.message); }
  finally { await c.stang(); q.stoppa(server); }
})();
