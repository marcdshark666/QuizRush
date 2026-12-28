// Prov av QUIZ RUSH PRO (2026-11-24) i riktig tid: bibliotek, studieläge, import, språk, öva på felen.
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5295);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (namn, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${namn}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=en`);
    await q.sov(2500);
    await ev("localStorage.setItem('quizrush_intro','1')");
    // --- biblioteket: ett nytt quiz sparas, dubbletter ersätts
    const fragor = "[{question:'Huvudstad i Sverige?',options:['Stockholm','Oslo','Bergen','Malmö'],correct:0,explanation:'Stockholm är huvudstad.',topic:'Geografi'},{question:'2+2?',options:['3','4','5','6'],correct:1,explanation:'Två plus två är fyra.',topic:'Matematik'},{question:'Hjärtats kammare?',options:['2','3','4','5'],correct:2,explanation:'Fyra hålrum, två kammare.',topic:'Anatomi'}]";
    await ev(`launchGame(${fragor}.map(x=>Object.assign({ai:true},x)),{kalla:'ny',titel:'Prov <b>quiz</b>'})`);
    await q.sov(600);
    ok('Nytt quiz sparas i biblioteket', await ev("QRPro.bibLas().length===1&&QRPro.bibLas()[0].fragor.length===3"));
    ok('Titeln lagras som text', (await ev("QRPro.bibLas()[0].titel")) === 'Prov <b>quiz</b>');
    await q.sov(6500);
    ok('Rundan går', await ev("!!(curGame&&curGame.answering)"));
    ok('Tre korta frågor får minst grundtiden', (await ev("curGame.total")) >= 45, String(await ev("curGame.total")) + ' s');
    // svara fel på första, rätt på resten
    await ev("(()=>{const g=curGame,qq=g.qs[g.cur];g._answer((qq.correct+1)%4)})()");
    await q.sov(1200);
    ok('Förklaringsrutan har förklaringstexten', await ev("!!document.querySelector('#qr-forklar .qf-text')"));
    await ev("document.getElementById('qr-forklar-ok').click()");
    for (let i = 0; i < 6; i++) {
      await q.sov(2100);
      await ev("(()=>{const fo=document.getElementById('qr-forklar-ok');if(fo)fo.click();const g=curGame;if(g&&g.answering){g._answer(g.qs[g.cur].correct)}})()");
      if (await ev("document.getElementById('results-screen').classList.contains('active')")) break;
    }
    await q.sov(3200);
    ok('Resultatskärmen visas', await ev("document.getElementById('results-screen').classList.contains('active')"));
    ok('Biblioteket räknar spelningen (1 gång, bäst 67 %)', await ev("QRPro.bibLas()[0].spelad===1&&QRPro.bibLas()[0].basta.traff===67"), await ev("JSON.stringify(QRPro.bibLas()[0].basta)+' spelad '+QRPro.bibLas()[0].spelad"));
    ok('Svaga områden har ett ämne', await ev("document.querySelectorAll('#qr-svaga .qr-svaga-rad').length===1"), await ev("(document.querySelector('#qr-svaga .qr-svaga')||{}).textContent||''"));
    ok('«Öva på mina fel» säger (1)', await ev("/\\(1\\)/.test((document.getElementById('qr-fel-igen')||{}).textContent||'')"), await ev("(document.getElementById('qr-fel-igen')||{}).textContent||''"));
    await ev("document.getElementById('qr-fel-igen').click()");
    await q.sov(700);
    ok('Felrundan har en fråga', await ev("curGame.qs.length===1"));
    await ev("curGame.cleanup();showScreen('upload')");
    await q.sov(400);
    ok('Samma quiz igen blir ingen dubblett', (await ev(`(()=>{QRPro.bibLaggTill({titel:'Prov igen',fragor:${fragor}});return QRPro.bibLas().length})()`)) === 1);
    // --- raden ritas som text (ingen HTML ur titeln körs)
    await ev("QRPro.bibLaggTill({titel:'<img src=x onerror=alert(1)> elak',fragor:[{question:'Elak fråga?',options:['a','b','c','d'],correct:0}]});QRPro.malaHem()");
    ok('Titeln ritas som text, inte HTML', await ev("document.querySelectorAll('.qr-bib-titel img,.qr-bib-titel b').length===0"));
    // Sedan 2026-12-28 spelar biblioteket bara osedda frågor (natt/repris-prov.js prövar det). Här prövas urvalet och studieläget, så sedda-lagret nollställs.
    await ev(`QRSedda.tabort(${fragor}.map(x=>QRSedda.hash(x.question)));true`);
    // --- urval: senast fel först
    ok('Urvalet tar svaga frågor först', (await ev(`(()=>{const p=QRPro.bibLas().find(x=>x.fragor.length===3);const bank=JSON.parse(localStorage.getItem('quizrush_bank')||'{}');const fel=Object.values(bank).filter(x=>x.fel>0&&(x.steg||0)===0).map(x=>x.q.question);if(!fel.length)return 'ingen fel i banken';const v=QRPro.valjFragor(p,1)[0].question;return fel.includes(v)?true:'valde '+v})()`)) === true);
    // --- studieläge
    await ev("document.getElementById('qr-studie-knapp').click()");
    ok('Studieknappen slås på', await ev("document.getElementById('qr-studie-knapp').getAttribute('aria-pressed')==='true'&&QRStudie()"));
    await ev("document.querySelector('.qr-bib-spela').click()");
    await q.sov(7000);
    ok('Studieläge: ingen klocka', await ev("curGame.studie===true&&curGame.timer===null&&document.getElementById('hud-time').textContent==='∞'"));
    const hj = await ev("curGame.hearts");
    await ev("(()=>{const g=curGame,qq=g.qs[g.cur];g._answer((qq.correct+1)%qq.options.length)})()");
    await q.sov(1300);
    ok('Studieläge: fel svar kostar inget hjärta', (await ev("curGame.hearts")) === hj, String(hj));
    ok('Studieläge: ingen frysknapp', await ev("document.getElementById('qr-hj-frys').style.display==='none'"));
    await ev("(()=>{const fo=document.getElementById('qr-forklar-ok');if(fo)fo.click()})()");
    await q.sov(300);
    await ev("curGame.cleanup();showScreen('upload');document.getElementById('qr-studie-knapp').click()");
    // --- import: skräp nekas, riktig fil tas emot
    ok('Import nekar skräp', await ev("QRPro.bibLaggTill({titel:'x',fragor:[{question:'a',options:['1'],correct:0},{question:'',options:['a','b'],correct:0},{question:'q',options:['a','b'],correct:5}]})===null"));
    ok('Import tar ett riktigt quiz', await ev("(()=>{const f=QRPro.bibLaggTill({titel:'Importerat',fragor:[{question:'Ny fråga?',options:['A) ja','B) nej'],correct:1}]});const p=QRPro.bibLas().find(x=>x.id===f);return !!p&&p.fragor[0].options[0]==='ja'&&p.fragor[0].correct===1})()"));
    // --- språk
    await ev("QRSprak.satt('sv')"); await q.sov(300);
    ok('Svenska: startknappen översatt', await ev("document.querySelector('#start-btn .btn-label').textContent==='ANALYSERA OCH STARTA'"), await ev("document.querySelector('#start-btn .btn-label').textContent"));
    ok('Svenska: bibliotekets rubrik', await ev("/MINA QUIZ/.test(document.querySelector('.qr-bib h3').textContent)"));
    ok('Svenska: quiznamnet orört', await ev("[...document.querySelectorAll('.qr-bib-titel')].some(e=>e.textContent==='Importerat')"));
    await ev("QRSprak.satt('en')"); await q.sov(300);
    ok('Engelska kommer tillbaka', await ev("document.querySelector('#start-btn .btn-label').textContent==='ANALYZE & START'&&/MY QUIZZES/.test(document.querySelector('.qr-bib h3').textContent)"));
    // --- dagens läge
    ok('Dagens svar räknas', await ev("(()=>{const d=QRPro.dagLas().d;const v=Object.values(d)[0];return !!v&&v[0]>=4})()"));
    ok('Sviten är 1 dag', (await ev("QRPro.svitNu(QRPro.dagLas())")) === 1);
    ok('Sviten bryts av en överhoppad dag', await ev("(()=>{const t=new Date();t.setDate(t.getDate()-2);const k=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');const d={d:{}};d.d[k]=[5,5];return QRPro.svitNu(d)===0})()"));
    // --- omgång 2: färdiga quiz, kort, dålig fråga, veckan, delning
    ok('Färdiga quiz: alla frågor giltiga på båda språken', (await ev("(()=>{let fel=[];for(const d of QRPro.FARDIGA)for(const s of ['sv','en']){const l=d.fragor[s];if(!l||l.length<8)fel.push(d.id+s+' få');for(const q of l){if(q.options.length!==4||new Set(q.options).size!==4||q.correct!==0||!q.explanation||!q.topic)fel.push(d.id+s+': '+q.question)}if(d.fragor.sv.length!==d.fragor.en.length)fel.push(d.id+' olika antal')}return fel.join(' | ')||true})()")) === true);
    ok('Snabbspel ritas på hemskärmen', await ev("document.querySelectorAll('.qr-fardiga-rad button:not([data-miljonar]):not([data-varld]):not([data-dagliga])').length===QRPro.FARDIGA.length"));
    ok('Veckodiagrammet ritas', await ev("document.querySelectorAll('.qr-vecka .kol').length===7"));
    await ev("QRPro.visaKort(QRPro.bibLas().find(x=>x.fragor.length===3).id)"); await q.sov(200);
    ok('Kortvyn öppnas med tre kort', await ev("document.querySelectorAll('#qr-lasa .qr-lk').length===3"));
    await ev("document.querySelector('#qr-lasa .qr-lk').click()");
    ok('Ett tryck visar svaret', await ev("getComputedStyle(document.querySelector('#qr-lasa .qr-lk .qr-lk-svar')).display==='block'"));
    await ev("document.querySelector('#qr-lasa .qr-lk .qr-lk-svar button').click()"); await q.sov(200);
    ok('Frågan togs bort ur quizet', await ev("QRPro.bibLas().some(x=>x.fragor.length===2)&&document.querySelectorAll('#qr-lasa .qr-lk').length===2"));
    await ev("document.querySelector('#qr-lasa .qr-lasa-x').click()");
    ok('Kortvyn stängs', await ev("!document.getElementById('qr-lasa')"));
    await ev("document.querySelector('.qr-fardiga-rad button:not([data-miljonar]):not([data-varld]):not([data-dagliga])').click()"); await q.sov(7000);
    ok('Snabbspel startar en runda med tio frågor', await ev("curGame&&curGame.qs.length===10&&curGame.answering"));
    ok('Frågeremsan får frågans språk för avstavning', await ev("document.getElementById('q-strip').lang"), await ev("document.getElementById('q-strip').lang"));
    await ev("(()=>{const g=curGame,qq=g.qs[g.cur];g._answer((qq.correct+1)%4)})()"); await q.sov(1200);
    ok('«Dålig fråga» finns i förklaringsrutan', await ev("!!document.querySelector('#qr-forklar .qf-dalig')"));
    await ev("curGame.cleanup();showScreen('upload')");
    await c.ga(`${q.bas(server)}/index.html?lang=en&text=${encodeURIComponent('Delad text som är tillräckligt lång för att räknas som material.')}`);
    await q.sov(2000);
    ok('Delad text hamnar i anteckningsrutan', await ev("/Delad text/.test(document.getElementById('text-input').value)"));
    ok('Adressen städas efter delning', await ev("location.search===''"));
    await c.ga(`${q.bas(server)}/index.html?lang=en&url=${encodeURIComponent('https://sv.wikipedia.org/wiki/Hjärta')}`);
    await q.sov(2000);
    ok('Delad länk hamnar i länkfältet', await ev("/wikipedia/.test(document.getElementById('url-input').value)"));
    // --- Word och PowerPoint
    const las = (fil) => ev(`(async()=>{try{const b=await (await fetch('natt/${fil}')).blob();return await extractOffice(new File([b],'${fil}'))}catch(e){return 'FEL '+e.message}})()`);
    const dx = await las('prov.docx');
    ok('Word-filen läses stycke för stycke', dx === 'Quiz Rush Word-prov fungerar.\nHjärtat har fyra hålrum & två kammare.\nDelad rad.', JSON.stringify(dx).slice(0, 120));
    const px = await las('prov.pptx');
    ok('PowerPoint: bilderna i nummerordning med anteckningar', /^Bild ett: Quiz Rush PowerPoint-prov\.\nTalarens anteckning till bild ett\.\n\nBild två: lungorna\.\n\nBild tio: sist\./.test(px || ''), JSON.stringify(px).slice(0, 160));
    ok('En PDF nekas som Office-fil med begripligt fel', /^FEL /.test(await las('prov.pdf')), String(await las('prov.pdf')).slice(0, 80));
    // --- delningslänk och blanda alla
    const lank = await ev("(async()=>{const p=QRPro.bibLas().find(x=>x.titel==='Importerat');return await QRPro.lankFor(p)})()");
    ok('Delningslänken byggs', /#q=[A-Za-z0-9_-]{20,}$/.test(lank || ''), String(lank).length + ' tecken');
    await ev("(()=>{const b=QRPro.bibLas().filter(x=>x.titel!=='Importerat');localStorage.setItem('quizrush_bibliotek',JSON.stringify(b))})()");
    await ev("window._fragad=0;window.confirm=()=>{window._fragad++;return false}");
    await ev(`location.hash=${JSON.stringify(String(lank).slice(String(lank).indexOf('#')))}`); await q.sov(900);
    ok('Länken frågar först, och nej lägger inte in något', await ev("window._fragad===1&&!QRPro.bibLas().some(x=>x.titel==='Importerat')"));
    await ev("window.confirm=()=>true");
    await ev(`location.hash=${JSON.stringify(String(lank).slice(String(lank).indexOf('#')))}`); await q.sov(900);
    ok('Länken lägger quizet i biblioteket', await ev("(()=>{const p=QRPro.bibLas().find(x=>x.titel==='Importerat');return !!p&&p.fragor[0].question==='Ny fråga?'&&p.fragor[0].options[1]==='nej'&&p.fragor[0].correct===1})()"));
    ok('Adressen städas efter länken', await ev("location.hash===''"));
    await ev("location.hash='#q='+'A'.repeat(40)"); await q.sov(700);
    ok('En trasig länk ger ett besked, inget fel', await ev("!!document.querySelector('.qr-toast')"));
    ok('Val av frågor per runda i biblioteket', await ev("(()=>{const k=[...document.querySelectorAll('.qr-bib-val button')].find(b=>b.textContent==='25');k.click();return selectedQCount===25&&[...document.querySelectorAll('.qr-bib-val button')].find(b=>b.textContent==='25').getAttribute('aria-pressed')==='true'})()"));
    await ev("QRSedda.tabort([].concat(...QRPro.bibLas().map(p=>p.fragor.map(x=>QRSedda.hash(x.question)))));true");   // biblioteket spelar bara osedda frågor: gör dem osedda för just det här provet
    await ev("document.querySelector('.qr-bib-val .mix').click()"); await q.sov(800);
    ok('«Blanda alla» tar frågor ur flera quiz', await ev("(()=>{const n=curGame.qs.length;const alla=new Set();for(const p of QRPro.bibLas())for(const x of p.fragor)alla.add(x.question);return n===Math.min(25,alla.size)&&n>3})()"), await ev("curGame.qs.length"));
    await ev("curGame.cleanup();showScreen('upload');setQCount(10)");
    // --- granskningens rättningar: full lagring tömmer aldrig biblioteket
    ok('Full lagring: biblioteket ligger kvar orört', await ev("(()=>{const fore=localStorage.getItem('quizrush_bibliotek');const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='quizrush_bibliotek')throw new DOMException('full','QuotaExceededError');return o.call(this,k,v)};let id;try{id=QRPro.bibLaggTill({titel:'Får inte plats',fragor:[{question:'Full?',options:['a','b','c','d'],correct:0}]})}finally{Storage.prototype.setItem=o}return id===null&&localStorage.getItem('quizrush_bibliotek')===fore&&fore.length>10})()"));
    ok('Full lagring ger ett besked', await ev("/full|Lagringen/i.test((document.querySelector('.qr-toast')||{}).textContent||'')"), await ev("(document.querySelector('.qr-toast')||{}).textContent||''"));
    // --- omgång 4: dagsmål, märken, säkerhetskopia
    ok('Märket «Första rundan» delades ut', await ev("!!(JSON.parse(localStorage.getItem('quizrush_marken')||'{}').forsta)"));
    ok('«Det sitter» delas inte ut av en vanlig runda med fel', await ev("!(JSON.parse(localStorage.getItem('quizrush_marken')||'{}').repetition)"));
    await ev("showScreen('ranks')"); await q.sov(300);
    ok('Märkena ritas under ranking', await ev("document.querySelectorAll('#qr-marken .qr-marke').length===QRPro.MARKE_LISTA.length&&document.querySelectorAll('#qr-marken .qr-marke.har').length>=1"));
    await ev("showScreen('upload')"); await q.sov(300);
    ok('Dagsmålet syns i statusrutan', await ev("/\\/20/.test(document.querySelector('.qr-status .idag b').textContent)"), await ev("document.querySelector('.qr-status .idag b').textContent"));
    ok('Dagsmålsknappen byter mål', await ev("(()=>{const k=document.getElementById('qr-mal-knapp');k.click();const a=QRPro.malAntal();k.click();k.click();return a===40&&QRPro.malAntal()===20})()"));
    ok('Dagsmålet nått ger bonus en gång', await ev("(()=>{const k=new Date();const dk=k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0');const d={d:{}};d.d[dk]=[19,15];localStorage.setItem('quizrush_dag',JSON.stringify(d));localStorage.removeItem('quizrush_mal');const fore=CoinBank.getCoins();launchGame([{question:'Mål ett?',options:['a','b','c','d'],correct:0},{question:'Mål två?',options:['a','b','c','d'],correct:0}],{kalla:'ovning'});return fore})()") >= 0);
    await q.sov(6800);
    for (let n = 0; n < 80 && !(await ev('!!(curGame&&curGame.answering)')); n++) await q.sov(250);
    const mynt0 = await ev("CoinBank.getCoins()");
    await ev("curGame._answer(curGame.qs[curGame.cur].correct)"); await q.sov(2600);
    const mynt1 = await ev("CoinBank.getCoins()");
    for (let n = 0; n < 80 && !(await ev('!!(curGame&&curGame.answering)')); n++) await q.sov(250);
    await ev("curGame._answer(curGame.qs[curGame.cur].correct)"); await q.sov(600);
    const mynt2 = await ev("CoinBank.getCoins()");
    ok('Bonus 100 mynt första gången målet nås, inte igen', mynt1 - mynt0 === 100 && mynt2 === mynt1, `${mynt0} → ${mynt1} → ${mynt2}`);
    await q.sov(3000); await ev("curGame.cleanup();showScreen('upload')");
    ok('Säkerhetskopian tar bara spelets egna nycklar', await ev("(()=>{localStorage.setItem('annat','x');let fangad=null;const o=URL.createObjectURL;URL.createObjectURL=(b)=>{fangad=b;return o.call(URL,b)};QRPro.kopiera();URL.createObjectURL=o;localStorage.removeItem('annat');return fangad?fangad.text().then(t=>{const d=JSON.parse(t);return d.format==='quizrush-backup'&&!('annat' in d.data)&&('quizrush_bibliotek' in d.data)}):false})()"));
    // --- uppläsning: av som standard, läser frågan när den slås på, tystnar vid svar
    await ev("(()=>{window._sagt=[];window._tyst=0;const s=window.speechSynthesis;if(!s)return;try{Object.defineProperty(s,'speak',{value:(u)=>{window._sagt.push(u.lang+'|'+u.text)},configurable:true});Object.defineProperty(s,'cancel',{value:()=>{window._tyst++},configurable:true})}catch(e){window._sagt.push('MOCKFEL '+e.message)}})()");
    await ev("launchGame([{question:'Vad heter Sveriges huvudstad och var ligger den?',options:['Stockholm','Oslo','Bergen','Malmö'],correct:0,explanation:'Stockholm ligger vid Mälaren.'},{question:'Andra frågan som är på svenska och har flera ord?',options:['ja','nej','kanske','aldrig'],correct:0}],{kalla:'ovning'})"); await q.sov(6800);
    ok('Uppläsning är av som standard', await ev("window._sagt.length===0"), await ev("JSON.stringify(window._sagt).slice(0,120)"));
    await ev("document.getElementById('qr-las-knapp').click();curGame._answer(curGame.qs[curGame.cur].correct)"); await q.sov(2600);
    ok('Påslagen: nästa fråga läses upp på frågans språk', await ev("window._sagt.length===1&&/^sv-SE\\|/.test(window._sagt[0])&&/(A|1): /.test(window._sagt[0])"), await ev("window._sagt.length+JSON.stringify(window._sagt).slice(0,200)"));
    const t0 = await ev("window._tyst");
    await ev("(()=>{const g=curGame,qq=g.qs[g.cur];g._answer((qq.correct+1)%4)})()"); await q.sov(1300);
    ok('Svaret tystar uppläsningen', (await ev("window._tyst")) > t0);
    await ev("(()=>{const fo=document.getElementById('qr-forklar-ok');if(fo)fo.click();document.getElementById('qr-las-knapp').click()})()"); await q.sov(3000);
    await ev("curGame.cleanup();showScreen('upload')");
    ok('Språkknappen överst byter språk', await ev("(()=>{const k=document.getElementById('qr-sprak-topp');const f=QRSprak.nu();k.click();const e=QRSprak.nu();k.click();return f!==e&&QRSprak.nu()===f})()"));
    ok('Inga konsolfel', c.fel.length === 0, c.fel.slice(0, 3).join(' | '));
  } catch (e) { ok('Provet kraschade', false, e.message); }
  finally { await c.stang(); q.stoppa(server); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  process.exitCode = fel ? 1 : 0;
})();
