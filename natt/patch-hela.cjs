const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
function rep(a,b){if(!s.includes(a))throw new Error('saknas: '+a.slice(0,60));s=s.replace(a,b)}
// 1. knapp
rep(`<span class="diff-icon">🏆</span><span class="diff-name">50</span><span class="diff-hearts">Marathon</span>
        </button>`,`<span class="diff-icon">🏆</span><span class="diff-name">50</span><span class="diff-hearts">Marathon</span>
        </button>
        <button class="diff-btn" data-qcount="999" onclick="setQCount(999)" title="Covers the whole text, top to bottom">
          <span class="diff-icon">📖</span><span class="diff-name">ALL</span><span class="diff-hearts">Whole text</span>
        </button>`);
// 2. sentinel + uppdelning utan avkortning
rep(`let selectedQCount=10;`,`let selectedQCount=10;
const QR_ALLA=999;   // «Hela texten»: frågor över hela materialet, uppifrån och ned, inget hoppas över`);
rep(`async function buildQuiz(text,onProgress){
  const count=selectedQCount||10,`,`// Hela texten (Marc 2026-12-26): delar materialet i följd utan att klippa bort något, ca 1 fråga per 600 tecken,
// anropen körs fyra i taget och frågorna behålls i dokumentets ordning (första sidan → sista sidan).
function splitHela(text){
  const clean=text.replace(/\\r/g,'').replace(/[ \\t]+/g,' ').replace(/\\n{3,}/g,'\\n\\n').trim();
  const maxDelar=80,bit=Math.min(AI_CHUNK/4,Math.max(5000,Math.ceil(clean.length/maxDelar)));
  const out=[];let i=0;
  while(i<clean.length){
    let end=Math.min(clean.length,i+bit);
    if(end<clean.length){const nl=clean.lastIndexOf('\\n',end);if(nl>i+bit*0.6)end=nl;else{const pt=clean.lastIndexOf('. ',end);if(pt>i+bit*0.6)end=pt+1}}
    const seg=clean.slice(i,end).trim();if(seg.length>=80)out.push(seg);else if(out.length)out[out.length-1]+='\\n'+seg;
    i=end;
  }
  return out.length?out:[clean];
}
async function buildQuizHela(text,onProgress){
  const difficulty=selectedDifficulty||'easy',lang=detectLanguage(text);
  window._qrAmne=aktivtAmne(text);
  const segs=splitHela(text),n=segs.length;
  const per=segs.map(s=>Math.max(3,Math.min(30,Math.round(s.length/600))));
  let done=0,luckor=0;
  if(onProgress)onProgress(\`AI reads the whole text — \${n} part\${n>1?'s':''}, top to bottom...\`);
  const res=new Array(n).fill(null);let nasta=0;
  const arbeta=async()=>{while(nasta<n){const i=nasta++;
    for(let f=0;f<3&&!res[i];f++){
      try{res[i]=await aiGenerate(segs[i],per[i],difficulty,lang,i+1,n)}
      catch(e){if(['no_key','no_server','quota','rate','too_short','bad_request'].includes(String(e.code))){nasta=n;throw e}
        await new Promise(r=>setTimeout(r,700*(f+1)))}
    }
    if(!res[i])luckor++;
    done++;if(onProgress)onProgress(\`AI writing questions — part \${done}/\${n} done...\`)}};
  await Promise.all([arbeta(),arbeta(),arbeta(),arbeta()]);
  const seen=new Set(),out=[];
  const norm=s=>String(s).toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu,' ').trim();
  for(const l of res){if(!l)continue;for(const q of l){const k=norm(q.question);
    if(!k||seen.has(k)||!qrFragaOk(q)||!QRSida.vardefull(q))continue;seen.add(k);out.push(q)}}
  if(!out.length)throw new Error('AI returned nothing');
  window._qrLuckor=luckor?{luckor,n}:null;
  return out.map(q=>({question:q.question,options:q.options.map((o,i)=>'ABCD'[i]+') '+String(o).replace(/^[A-D]\\)\\s*/,'')),correct:q.correct,explanation:q.explanation||'',topic:q.topic||'',ai:true}));
}
async function buildQuiz(text,onProgress){
  if(selectedQCount===QR_ALLA)return buildQuizHela(text,onProgress);
  const count=selectedQCount||10,`);
// 3. anrop: ordning
rep(`launchGame(q,{kalla:'ny',titel,enkel:!q[0]||!q[0].ai});`,`if(window._qrLuckor&&selectedQCount===QR_ALLA){const L=window._qrLuckor,sv=(document.documentElement.lang||navigator.language||'').toLowerCase().startsWith('sv');showError(sv?(L.luckor+' av '+L.n+' delar kunde inte läsas av AI:n just nu, så de saknas. Kör igen för att få med allt.'):(L.luckor+' of '+L.n+' parts could not be read by the AI just now and are missing. Run again to include everything.'))}
    launchGame(q,{kalla:'ny',titel,enkel:!q[0]||!q[0].ai,ordning:selectedQCount===QR_ALLA&&!!q[0]&&!!q[0].ai});`);
// 4. bibliotek
rep(`for(const n of [10,25,50]){
        const b=el('button',null,String(n));`,`for(const n of [10,25,50,QR_ALLA]){
        const b=el('button',null,n===QR_ALLA?T('All'):String(n));`);
rep(`if([10,25,50].includes(v.antal))setQCount(v.antal);`,`if([10,25,50,QR_ALLA].includes(v.antal))setQCount(v.antal);`);
rep(`    launchGame(valjFragor(post,(typeof selectedQCount==='number'&&selectedQCount)||10),{kalla:'bib',id});`,`    if(selectedQCount===QR_ALLA)return launchGame(post.fragor.filter(giltig),{kalla:'bib',id,ordning:!!post.fragor[0]&&!!post.fragor[0].ai});   // hela quizet i sparad ordning
    launchGame(valjFragor(post,(typeof selectedQCount==='number'&&selectedQCount)||10),{kalla:'bib',id});`);
rep(`spela.title=n>antal?`,`spela.title=antal===QR_ALLA?T('Plays all questions'):n>antal?`);
// 5. översättning
rep(`'Quick':'Snabb','Standard':'Standard','Marathon':'Maraton',`,`'Quick':'Snabb','Standard':'Standard','Marathon':'Maraton','ALL':'ALLA','Whole text':'Hela texten','All':'Alla','Plays all questions':'Spelar alla frågor',`);
fs.writeFileSync('index.html',s);
