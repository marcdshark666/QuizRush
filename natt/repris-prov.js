// Prov: ingen fråga två gånger i något läge + Leitner-repetition (2026-12-28).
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
    await ev("localStorage.clear();localStorage.setItem('quizrush_intro','1');true");
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2500);
    ok('Gemensamt lager finns', await ev("typeof QRSedda==='object'&&typeof QRPro.repetera==='function'"));

    // 1. 100 frågor ur Miljonär + Världen + bibliotek över flera rundor: inga dubbletter. Varje visad fråga markeras som i spelet.
    const stor = await ev(`(async()=>{
      const sett={};let dup=0,n=0,kallor={m:0,v:0,b:0};
      const visa=(l,k)=>l.forEach(x=>{const h=x._v?'v'+x._v.h:QRSedda.hash(x.question);if(sett[h])dup++;sett[h]=1;if(x._v)QRSedda.markeraHash(h);else QRSedda.markera(x.question);n++;kallor[k]++});
      // bibliotek: 60 egna frågor
      const fr=[];for(let i=0;i<60;i++)fr.push({question:'Bibliotekstest fråga nummer '+i+' om ämne '+(i*7),options:['a','b','c','d'],correct:i%4,explanation:'',topic:'t'});
      const id=QRPro.bibLaggTill({titel:'Prov',fragor:fr});
      const post=QRPro.bibLas().find(p=>p.id===id);
      for(let rund=0;rund<4;rund++){
        visa(await QRMiljonar._byggOvning(10),'m');
        visa(await QRVarld.bygg({antal:10,kat:'alla',sprak:'sv'}),'v');
        visa(QRPro.valjFragor(post,10),'b');
      }
      return JSON.stringify({n,dup,kallor});
    })()`);
    const o1 = JSON.parse(stor);
    ok('120 frågor över 4 rundor och 3 källor utan dubbletter', o1.n === 120 && o1.dup === 0, stor);

    // 2. Leitner
    const l = await ev(`(async()=>{
      const T0=Date.now.bind(Date);let off=0;Date.now=()=>T0()+off;
      const fq={question:'Leitnerfråga: vad är 2+2?',options:['3','4','5','6'],correct:1,explanation:''};
      const ut={};
      QRPro.bankUppdatera(fq,false,false,false);
      ut.a=JSON.stringify(QRPro.repAntal()).replace(/"nasta":\\d+/,'"nasta":N');           // i kön, inte förfallen
      ut.dueNu=QRPro.bankMogna().length;
      off=24*3600e3+60e3;                                                                    // +1 dag
      ut.due1=QRPro.bankMogna().length;
      const bank=()=>JSON.parse(localStorage.getItem('quizrush_bank'))[QRPro.nyckelFor(fq)];
      QRPro.bankUppdatera(fq,true,false,true);ut.lada2=bank().lada;ut.nasta2=Math.round((Date.parse(bank().nasta)-Date.now())/864e5);
      QRPro.bankUppdatera(fq,false,false,true);ut.tillbaka=bank().lada;                      // fel = tillbaka till låda 1
      const dagar=[1,3,7,14,30];const steg=[];
      for(let i=0;i<5;i++){off+=(dagar[Math.min(i,4)]+0.1)*864e5;QRPro.bankUppdatera(fq,true,false,true);steg.push(bank().lada+':'+bank().klar)}
      ut.steg=steg.join(',');
      // rätt efter 50/50 = fel
      const f2={question:'Hjälpfråga?',options:['x','y'],correct:0,explanation:''};
      QRPro.bankUppdatera(f2,true,true,false);ut.hjalp=bank.call?JSON.parse(localStorage.getItem('quizrush_bank'))[QRPro.nyckelFor(f2)].lada:null;
      Date.now=T0;
      return JSON.stringify(ut);
    })()`);
    const L = JSON.parse(l);
    ok('Fel hamnar i kön men är inte förfallen direkt', L.dueNu === 0 && /"total":1,"forfallna":0/.test(L.a), L.a);
    ok('Förfaller efter 1 dag', L.due1 === 1);
    ok('Rätt = låda 2 (3 dagar)', L.lada2 === 2 && L.nasta2 === 3, `lada ${L.lada2}, +${L.nasta2} d`);
    ok('Fel = tillbaka till låda 1', L.tillbaka === 1);
    ok('Rätt upp genom lådorna och klar efter låda 5', L.steg === '2:false,3:false,4:false,5:false,5:true', L.steg);
    ok('Rätt efter 50/50 hamnar i kön', L.hjalp === 1);

    // 3. Repetitionsläget visar bara förfallna, med etikett; manuell repetera
    const rp = await ev(`(async()=>{
      localStorage.removeItem('quizrush_bank');
      const T0=Date.now.bind(Date);let off=0;Date.now=()=>T0()+off;
      const a={question:'Svag fråga A?',options:['1','2','3','4'],correct:0,explanation:''},b={question:'Svag fråga B?',options:['1','2','3','4'],correct:2,explanation:''};
      QRPro.bankUppdatera(a,false,false,false);
      off=2*864e5;QRPro.bankUppdatera(b,false,false,false);                                  // B felsvarad nu, A för 2 dagar sedan
      const ut={};
      ut.forfallna=QRPro.repAntal().forfallna;ut.total=QRPro.repAntal().total;
      ut.hemKnapp=(QRPro.malaHem(),document.getElementById('qr-rep-hem')&&document.getElementById('qr-rep-hem').textContent);
      QRPro.repetera();
      for(let i=0;i<60&&!(document.getElementById('q-text')&&document.getElementById('q-text').textContent.trim());i++)await new Promise(r=>setTimeout(r,200));   // vänta tills frågan visas
      const g=curGameRef();
      ut.kalla=g&&g._kalla;ut.rep=g&&g._rep;ut.antalQ=g&&g.qs.length;ut.fraga=g&&g.qs[0].question;
      ut.etikett=!!document.querySelector('#q-strip .qr-rep');
      QRSedda._nollstall();
      Date.now=T0;
      return JSON.stringify(ut);
    })()`);
    const R = JSON.parse(rp);
    ok('Bara förfallna frågor spelas (A, inte B)', R.forfallna === 1 && R.total === 2 && R.antalQ === 1 && /Svag fråga A/.test(R.fraga), rp);
    ok('Hemknapp visar antal förfallna', /REPETERA SVAGA FRÅGOR \(1 förfallna\)/.test(R.hemKnapp || ''), R.hemKnapp);
    ok('Repetitionsläge och etikett «🔁 Repetition»', R.kalla === 'rep' && R.rep === true && R.etikett === true);

    // 4. Sedda frågor kommer inte tillbaka i vanliga lägen; slut på bank = val, ingen tyst nollställning
    const sl = await ev(`(async()=>{
      const fr=[];for(let i=0;i<6;i++)fr.push({question:'Slutfråga '+i+' om kaffe och te',options:['a','b','c','d'],correct:0,explanation:'',topic:'t'});
      const id=QRPro.bibLaggTill({titel:'Slut',fragor:fr});
      fr.forEach(x=>QRSedda.markera(x.question));
      const fore=QRSedda.antal();
      document.getElementById('results-screen')&&0;
      const post=QRPro.bibLas().find(p=>p.id===id);
      const val=QRPro.valjFragor(post,10).length;
      return JSON.stringify({val,fore,efter:QRSedda.antal(),id});
    })()`);
    const S = JSON.parse(sl);
    ok('Sedda frågor väljs inte igen ur biblioteket', S.val === 0, sl);
    // Slut-dialog via spelaBib-vägen: tryck play på biblioteksraden
    await ev("QRPro.malaHem();true");
    const dlg = await ev(`(async()=>{
      const b=[...document.querySelectorAll('.qr-bib-spela')].find(x=>/Slut/.test(x.getAttribute('aria-label')||''));
      if(!b)return 'ingen knapp';
      b.click();await new Promise(r=>setTimeout(r,500));
      const d=document.getElementById('qr-sedda-dlg');
      return JSON.stringify({dlg:!!d,om:!!document.getElementById('qr-sedda-om'),stang:!!document.getElementById('qr-sedda-stang'),antalEfter:QRSedda.antal()});
    })()`);
    ok('Slut på bank: dialog med «Börja om», ingen tyst nollställning', /"dlg":true,"om":true/.test(dlg) && JSON.parse(dlg).antalEfter >= S.fore, dlg);
    const om = await ev(`(async()=>{
      document.getElementById('qr-sedda-om').click();await new Promise(r=>setTimeout(r,1800));
      const g=curGameRef();return JSON.stringify({startad:!!(g&&g.qs&&g.qs.length===6&&/Slutfråga/.test(g.qs[0].question)),kalla:g&&g._kalla});
    })()`);
    ok('«Börja om» (användaren trycker själv) startar om quizet', /"startad":true/.test(om), om);

    // 5. Miljonär: slut på nivå ger dialog, inte tyst reset
    const mj = await ev(`(async()=>{
      const m=await fetch('miljonar/d/meta.json').then(r=>r.json());
      const n=m.niva[1].s;const hs=[];
      for(let i=1;i<=n;i++){const l=await fetch('miljonar/d/L01-'+i+'.json').then(r=>r.json());l.forEach(x=>hs.push(QRSedda.hash(x[0])));}
      hs.forEach(h=>QRSedda.markeraHash(h));
      let slut=false;try{await QRMiljonar._byggStege()}catch(e){slut=!!e.slut}
      const perNiva=JSON.parse(localStorage.getItem('quizrush_miljonar_sedda')||'{}');
      return JSON.stringify({slut,n1:hs.length});
    })()`);
    ok('Miljonär: slut på nivå avvisas (ingen tyst reset)', /"slut":true/.test(mj), mj);

    // 6. Migrering och tak
    const mg = await ev(`(()=>{
      localStorage.setItem('quizrush_miljonar_sedda',JSON.stringify({3:['gammalM1','gammalM2']}));
      localStorage.setItem('quizrush_varld_sedda',JSON.stringify({geografi:['gammalV1']}));
      QRSedda._nollstall();QRSedda.migrera();
      const mig=QRSedda.harHash('gammalM1')&&QRSedda.harHash('gammalM2')&&QRSedda.harHash('vgammalV1');
      const kvar=!!localStorage.getItem('quizrush_miljonar_sedda')&&!!localStorage.getItem('quizrush_varld_sedda');
      const o=QRSedda._las();for(let i=0;i<20050;i++)o.m['x'+i]=i+1;QRSedda.markeraHash('nyast');
      return JSON.stringify({mig,kvar,tak:Object.keys(QRSedda._las().m).length<=QRSedda.TAK,nyast:QRSedda.harHash('nyast'),aldsta:!QRSedda.harHash('x0')});
    })()`);
    ok('Migrering behåller gamla nycklar och raderar inget', /"mig":true,"kvar":true/.test(mg), mg);
    ok('Tak 20 000, äldsta ut', /"tak":true,"nyast":true,"aldsta":true/.test(mg), mg);
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
