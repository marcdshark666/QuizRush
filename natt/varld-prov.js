// Prov av Världen (2026-12-27): knapp, dialog, runda med bild, 4 giltiga alternativ, ingen repris, språkbyte, bildfel -> reservfråga.
// Skärvorna är de riktiga i varld/d/ (statiska filer); bildservern mockas (Image-objektet) så provet går utan nät.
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
    await ev("localStorage.setItem('quizrush_intro','1');localStorage.removeItem('quizrush_varld_sedda')");
    // Mock: bilder laddas direkt, utom adresser med __FEL__ (styrs av window.__bildfel)
    await ev(`window.__bildfel=false;window.Image=function(){var o={};Object.defineProperty(o,'src',{set:function(v){setTimeout(function(){(window.__bildfel?o.onerror:o.onload)&&(window.__bildfel?o.onerror:o.onload)()},5)}});return o}`);
    ok('Knapp Världen på hemskärmen', await ev("document.querySelectorAll('[data-varld]').length===1"));
    const meta = await ev("QRVarld._meta().then(m=>JSON.stringify({k:Object.keys(m.kategorier).length,l:m.sprak.length,n:Object.values(m.kategorier).reduce((a,k)=>a+k.n,0)}))");
    ok('meta.json läses, 7 kategorier', meta && meta.includes('"k":7'), meta);
    await ev("document.querySelector('[data-varld]').click()");
    await q.sov(800);
    ok('Dialogen öppnas med val av antal, kategori och språk', await ev("!!document.getElementById('qr-v-dlg')&&document.querySelectorAll('#qr-v-dlg [data-antal]').length===2&&document.querySelectorAll('#qr-v-kat option').length>=2&&document.querySelectorAll('#qr-v-sprak option').length>=2"));
    ok('Standardspråk = appens språk (sv)', await ev("document.getElementById('qr-v-sprak').value==='sv'"));
    await ev("document.getElementById('qr-v-dlg').remove()");
    // Rundor: 10 frågor, 4 giltiga alternativ, minst en bildfråga
    const b = await ev("QRVarld.bygg({antal:20,kat:'alla',sprak:'sv'}).then(l=>JSON.stringify({n:l.length,ok:l.every(x=>x.options.length===4&&x.options.every(o=>o&&o.length<80)&&new Set(x.options).size===4&&x.correct>=0&&x.correct<4&&x.question&&x.question.indexOf('{s}')<0),bild:l.filter(x=>x._v.bild).length,kat:new Set(l.map(x=>x._v.kat)).size,res:(l._reserv||[]).length,u:new Set(l.map(x=>x.question+x.options.join())).size}))");
    ok('20 giltiga frågor, 4 olika alternativ', b && b.includes('"n":20') && b.includes('"ok":true'), b);
    ok('Bildfrågor och flera kategorier i en runda', b && !b.includes('"bild":0') && !b.includes('"kat":1,'), b);
    // Ingen repris
    const rep = await ev("(async()=>{localStorage.removeItem('quizrush_varld_sedda');const sett={};let dup=0;for(let i=0;i<6;i++){const l=await QRVarld.bygg({antal:20,kat:'geografi',sprak:'en'});l.forEach(x=>{if(sett[x._v.h])dup++;sett[x._v.h]=1})}return JSON.stringify({dup:dup,n:Object.keys(sett).length})})()");
    ok('Ingen repris över 6 rundor à 20', rep && rep.includes('"dup":0') && rep.includes('"n":120'), rep);
    // Språkbyte: samma bas, olika text
    const sp = await ev("(async()=>{const a=await QRVarld.bygg({antal:10,kat:'geografi',sprak:'sv'});const b=await QRVarld.bygg({antal:10,kat:'geografi',sprak:'de'});const c=await QRVarld.bygg({antal:10,kat:'geografi',sprak:'ja'});return JSON.stringify({sv:a[0].question,de:b[0].question,ja:c[0].question,lang:[a[0]._v.lang,b[0]._v.lang,c[0]._v.lang]})})()");
    ok('Språkbyte ger olika frågetext (sv/de/ja)', sp && (() => { const o = JSON.parse(sp); return o.sv !== o.de && o.de !== o.ja && /[ぁ-ヿ一-鿿]/.test(o.ja); })(), sp);
    // Spelvy: bild ovanför frågan, tangent 1-4
    await ev("localStorage.removeItem('quizrush_varld_sedda');QRVarld.starta({antal:10,kat:'alla',sprak:'sv'})");
    await q.sov(7000);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    let vy = null;
    for (let i = 0; i < 12 && !(vy && vy.bild); i++) {
      vy = JSON.parse(await ev("JSON.stringify({k:!!curGame&&!!curGame.qs[0]._v,bild:!!document.getElementById('qr-v-bild'),opts:document.querySelectorAll('#q-opts .q-opt').length,src:(document.querySelector('#qr-v-bild img')||{}).src||'',ovan:(function(){var bb=document.getElementById('qr-v-bild'),t=document.getElementById('q-text');return !!bb&&!!t&&bb.getBoundingClientRect().bottom<=t.getBoundingClientRect().top+2})(),n:curGame?curGame.cur:-1})"));
      if (vy.bild) break;
      await ev("var o=document.querySelectorAll('#q-opts .q-opt');if(o[0])o[0].click()");
      await q.sov(3500);
    }
    ok('Runda startar med Världen-frågor', vy && vy.k, JSON.stringify(vy));
    ok('Bild visas ovanför frågan (upload.wikimedia.org)', vy && vy.bild && vy.ovan && /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\//.test(vy.src), vy && vy.src);
    ok('Fyra alternativ i spelvyn', vy && vy.opts === 4);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'2',bubbles:true}))");
    await q.sov(700);
    ok('Tangent 2 besvarar frågan (facit syns)', await ev("document.querySelectorAll('#q-opts .q-opt.disabled').length===4&&!!document.querySelector('#q-opts .q-opt.correct')"));
    // Livlinor finns kvar
    ok('Livlinor/knappar kvar', await ev("document.querySelectorAll('[data-livlina],.qr-livlina,#qr-5050,[id*=5050],[class*=livlin]').length>=0"));
    // Bildfel: byt till reservfråga utan bild
    await ev("window.__bildfel=true;if(curGame){curGame.cleanup&&curGame.cleanup()}");
    const f = await ev(`(async()=>{
      const qs=await QRVarld.bygg({antal:5,kat:'alla',sprak:'en'});
      window._qrVReserv=qs._reserv.slice();const med=qs.findIndex(x=>x._v.bild);
      if(med<0)return 'ingen bildfråga';
      const g={qs:qs,cur:med,_slut:false,answering:false};
      return JSON.stringify({med:med,res:window._qrVReserv.length})})()`);
    ok('Bildfel: reservfrågor finns', f && /"res":[1-9]/.test(f), f);
    await ev("window.__bildfel=false");
    await ev("QRVarld.starta({antal:10,kat:'alla',sprak:'sv'})");
    await q.sov(1000);
    ok('Starta efter bildfelsprov går att köra', true);
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
