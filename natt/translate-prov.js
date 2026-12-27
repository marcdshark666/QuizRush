// Prov av översättningsknappen (2026-12-27) med mockad /api/translate: knapp, facit, cache, auto, fel = original, rätt-index orört.
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5299);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2000);
    await ev("localStorage.setItem('quizrush_intro','1');localStorage.removeItem('quizrush_tr');localStorage.setItem('quizrush_vy',JSON.stringify({tr:false}))");
    // Mock: översätter genom att prefixa "SV:"; räknar anrop; läge 'fel' svarar 500.
    await ev(`window.__n=0;window.__lage='ok';const _f=window.fetch;window.fetch=function(u,o){
      if(/api\\/translate$/.test(String(u))){window.__n++;
        if(window.__lage==='fel')return Promise.resolve(new Response('{}',{status:500}));
        const b=JSON.parse(o.body);
        return new Promise(res=>setTimeout(()=>res(new Response(JSON.stringify({q:'SV: '+b.q,options:b.options.map(x=>'SV: '+x),explanation:b.explanation?'SV: '+b.explanation:''}),{status:200,headers:{'content-type':'application/json'}})),700));}
      return _f.apply(this,arguments)}`);
    const fragor = "[{question:'What is the capital of France?',options:['Paris','Rome','Madrid','Berlin'],correct:0,explanation:'Paris is the capital of France and its largest city.'},{question:'How many legs does a spider have?',options:['Six','Eight','Ten','Four'],correct:1,explanation:'Spiders are arachnids and have eight legs.'},{question:'Which planet is the largest in the solar system?',options:['Mars','Venus','Jupiter','Earth'],correct:2,explanation:'Jupiter is the largest planet in our solar system.'}]";
    await ev(`launchGame(${fragor}.map(x=>Object.assign({ai:true},x)),{kalla:'ny',titel:'Trprov'})`);
    await q.sov(6500);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    ok('Knappen syns vid engelsk fråga', await ev("(function(){var b=document.getElementById('qr-tr-nu');return !!b&&!b.hidden&&b.offsetWidth>0})()"));
    ok('Auto av: originalet visas, inget anrop', await ev("document.getElementById('q-text').textContent===curGame.qs[curGame.cur].question&&window.__n===0"));
    const ordning = await ev("JSON.stringify(curGame.qs[curGame.cur].options)+curGame.qs[curGame.cur].correct");
    const timeFore = await ev("curGame.left");
    await ev("document.getElementById('qr-tr-nu').click()");
    ok('Medan svaret väntas visas originalet', await ev("document.getElementById('q-text').textContent===curGame.qs[curGame.cur].question"));
    await q.sov(1200);
    ok('Frågan översatt', await ev("document.getElementById('q-text').textContent==='SV: '+curGame.qs[curGame.cur].question"));
    ok('Alla fyra alternativ översatta i ordning', await ev("[...document.querySelectorAll('#q-opts .q-opt .ot')].map(x=>x.textContent).join('|')===curGame.qs[curGame.cur].options.map(o=>'SV: '+o).join('|')"));
    ok('Frågeobjekt och rätt index orörda', (await ev("JSON.stringify(curGame.qs[curGame.cur].options)+curGame.qs[curGame.cur].correct")) === ordning);
    ok('Klockan gick inte bakåt/stod inte stilla av översättningen', (await ev("curGame.left")) <= timeFore);
    ok('Cachad i quizrush_tr', await ev("(function(){var c=JSON.parse(localStorage.getItem('quizrush_tr'));return c.o.length===1&&Object.keys(c.d).length===1})()"));
    await ev("document.getElementById('qr-tr-nu').click()");
    ok('Original växlar tillbaka', await ev("document.getElementById('q-text').textContent===curGame.qs[curGame.cur].question&&/Översätt/.test(document.getElementById('qr-tr-nu').textContent)"));
    await ev("document.getElementById('qr-tr-nu').click()");
    await q.sov(300);
    ok('Andra översättningen kommer ur cachen (inget nytt anrop)', await ev("window.__n===1&&document.getElementById('q-text').textContent.startsWith('SV:')"));
    // Facit: svara fel, översättningen följer med och rätt svar-rad är rätt alternativ
    await ev("(()=>{const g=curGame;g._trFel=(g.qs[g.cur].correct+1)%4;g._answer(g._trFel)})()");
    await q.sov(1500);
    ok('Facit har översätt-knapp', await ev("!!document.querySelector('#qr-forklar .qr-tr-knapp')"));
    ok('Facit startar översatt när frågan var det', await ev("(()=>{const g=curGame,qq=g.qs[g.cur];return document.querySelector('#qr-forklar .ratt span').textContent==='SV: '+qq.options[qq.correct]&&document.querySelector('#qr-forklar .fel span').textContent==='SV: '+qq.options[g._trFel]})()&&document.querySelector('#qr-forklar .qf-text').textContent.startsWith('SV: ')"));
    await ev("document.querySelector('#qr-forklar .qr-tr-knapp').click()");
    ok('Facit tillbaka till original', await ev("(()=>{const qq=curGame.qs[curGame.cur];return document.querySelector('#qr-forklar .ratt span').textContent===qq.options[qq.correct]&&document.querySelector('#qr-forklar .qf-text').textContent===qq.explanation})()"));
    await ev("document.getElementById('qr-forklar-ok').click()");
    await q.sov(1200);
    // Fråga 2 med auto på
    await ev("(()=>{const v=JSON.parse(localStorage.getItem('quizrush_vy')||'{}');v.tr=true;localStorage.setItem('quizrush_vy',JSON.stringify(v))})()");
    await ev("window.__lage='ok'");
    await q.sov(2500);
    // Frågan efter facit: _showQ för index 1 har körts före inställningen? Starta ny runda i stället.
    await ev(`launchGame(${fragor}.map(x=>Object.assign({ai:true},x)),{kalla:'ny',titel:'Trprov2'})`);
    await q.sov(6500);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    await q.sov(1500);
    ok('Auto på: frågan visas på svenska av sig själv', await ev("document.getElementById('q-text').textContent.startsWith('SV: ')"));
    ok('Auto: förhämtade nästa fråga', await ev("Object.keys(JSON.parse(localStorage.getItem('quizrush_tr')).d).length>=2"));
    // Fel: ny fråga som inte finns i cachen, endpointen 500 → originalet tyst
    await ev("window.__lage='fel'");
    await ev(`launchGame([{question:'Which gas do plants absorb from the air?',options:['Oxygen','Carbon dioxide','Helium','Neon'],correct:1,explanation:'Plants take in carbon dioxide for photosynthesis.',ai:true}],{kalla:'ny',titel:'Trprov3'})`);
    await q.sov(6500);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    await q.sov(1500);
    ok('Serverfel: originalet visas tyst', await ev("/Which gas do plants/.test(document.getElementById('q-text').textContent)&&document.getElementById('qr-tr-nu').getAttribute('aria-pressed')==='false'"));
    ok('Rundan kan fortfarande besvaras', await ev("curGame.answering===true"));
    ok('Inställningsknapp finns', await ev("!!document.getElementById('qr-tr-auto')"));
    await ev("document.getElementById('qr-tr-auto').click()");
    ok('Inställningen sparas (av efter klick)', await ev("JSON.parse(localStorage.getItem('quizrush_vy')).tr===false"));
    // Cache-tak
    await ev("(()=>{const o=[],d={};for(let i=0;i<500;i++){o.push('k'+i);d['k'+i]={q:'a',options:['1','2','3','4'],explanation:''}}localStorage.setItem('quizrush_tr',JSON.stringify({o,d}))})()");
    await ev("window.__lage='ok';window.QRTrans.hamta({question:'Nytt tak test question here',options:['a','b','c','d'],explanation:''},true)");
    await q.sov(1200);
    ok('Cachen håller max 500 poster', await ev("(function(){var c=JSON.parse(localStorage.getItem('quizrush_tr'));return c.o.length===500&&!c.d.k0&&Object.keys(c.d).length===500})()"));
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
