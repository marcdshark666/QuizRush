// Prov av «Hela texten»: alla delar täcks, i dokumentets ordning, med AI-anropet förfalskat.
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5297);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=en`);
    await q.sov(2500);
    await ev("localStorage.setItem('quizrush_intro','1')");
    ok('Knappen ALL finns', await ev("!!document.querySelector('#qcount-selector [data-qcount=\"999\"]')"));
    await ev("setQCount(999)");
    ok('Vald', await ev("selectedQCount===999&&document.querySelector('#qcount-selector [data-qcount=\"999\"]').classList.contains('active')"));
    // förfalskat AI: svarar med frågor som citerar första ordet i delen
    const res = await ev(`(async()=>{
      let anrop=0;window.fetch=async(u,o)=>{if(String(u).indexOf('generate')<0)return {ok:false,status:404,json:async()=>({})};
        const b=JSON.parse(o.body);anrop++;const tag=(b.text.match(/PARTI(\\d+)/)||[])[1];
        const l=[];for(let k=0;k<b.count;k++)l.push({question:'Fraga '+tag+' nummer '+k+' om saken?',options:['alpha '+tag+k,'beta '+tag+k,'gamma '+tag+k,'delta '+tag+k],correct:k%4,explanation:'x',topic:'t'});
        return {ok:true,status:200,json:async()=>({questions:l})}};
      let t='';for(let i=0;i<400;i++)t+='PARTI'+i+' '+'Ord ordet och mer text om ämnet. '.repeat(6)+'\\n\\n';
      const out=await buildQuiz(t,()=>{});
      const tags=out.map(x=>+x.question.match(/Fraga (\\d+)/)[1]);const bits=new Set(tags);
      let sorted=true;for(let i=1;i<tags.length;i++)if(tags[i]<tags[i-1])sorted=false;
      return JSON.stringify({anrop,n:out.length,delar:bits.size,sorted,textlen:t.length})})()`);
    ok('Alla delar täcks och ordningen bevaras', res && /"sorted":true/.test(res), res);
    const o = JSON.parse(res); ok('Täckning: varje del fick frågor', o.delar === o.anrop, res);
    ok('Bibliotekets val Alla', await ev("typeof QR_ALLA==='number'"));
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
