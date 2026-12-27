// Prov av Miljonärsläget: stege (15 nivåer, stigande), övning (slump), knappar på hemskärmen.
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5296);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2500);
    await ev("localStorage.setItem('quizrush_intro','1')");
    ok('Knappar på hemskärmen', await ev("document.querySelectorAll('[data-miljonar]').length===2"));
    ok('Vinsttrappa', await ev("QRMiljonar.STEG.length===15&&QRMiljonar.STEG[0]===1000&&QRMiljonar.STEG[14]===1000000"));
    const m = await ev("fetch('miljonar/d/meta.json').then(r=>r.json()).then(m=>JSON.stringify(m.niva).length>10)");
    ok('meta.json läses', m);
    const s = await ev("QRMiljonar._byggStege().then(l=>JSON.stringify({n:l.length,ok:l.every(x=>x.options&&x.options.length===4&&x.correct>=0&&x.correct<4&&x.question)}))");
    ok('Stege: 15 giltiga frågor', s && s.includes('"n":15') && s.includes('"ok":true'), s);
    const o = await ev("QRMiljonar._byggOvning(20).then(l=>JSON.stringify({n:l.length,u:new Set(l.map(x=>x.question)).size}))");
    ok('Övning: 20 unika frågor', o && o.includes('"n":20') && o.includes('"u":20'), o);
    // Ingen repris: 30 stegar i rad ger aldrig samma fråga på samma nivå, och dragna frågor är sedda direkt.
    const rep = await ev("(async()=>{localStorage.removeItem('quizrush_miljonar_sedda');const sett={};let dup=0;for(let i=0;i<30;i++){const l=await QRMiljonar._byggStege();l.forEach(x=>{const k=x._milj+'|'+x.question;if(sett[k])dup++;sett[k]=1})}const s=JSON.parse(localStorage.getItem('quizrush_miljonar_sedda')||'{}');return JSON.stringify({dup:dup,n1:(s[1]||[]).length})})()");
    ok('Ingen repris över 30 stegar', rep && rep.includes('"dup":0') && rep.includes('"n1":30'), rep);
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
