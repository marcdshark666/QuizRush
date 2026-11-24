// Engångspatch (Marc 2026-11-24, "frågorna och svaren makes no sense, man förstår inte vilken dos för vad"):
// 1) webbsidor läses med rubriker, listor och tabeller bevarade i stället för som en enda hopklistrad textrad,
// 2) AI-prompten kräver att varje fråga säger vilket tillstånd, vilket läkemedel och vilket läge den gäller.
const fs = require('fs'), path = require('path');
const ROT = path.join(__dirname, '..');
const byt = (fil, par) => {
  const f = path.join(ROT, fil); let t = fs.readFileSync(f, 'utf8');
  const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  for (const [a, b] of par) { if (!t.includes(a)) throw new Error('ankare saknas i ' + fil + ': ' + a.slice(0, 70)); t = t.replace(a, () => b); }
  if (crlf) t = t.replace(/\n/g, '\r\n');
  fs.writeFileSync(f, t);
};

const NY_EXTRAKT = `  // Parse HTML and extract text content
  const parser=new DOMParser();
  const doc=parser.parseFromString(html,'text/html');
  const text=htmlTillStudietext(doc,url);
  if(text.length<50)throw new Error('Could not extract enough text from this URL. Try pasting the content instead.');
  return text;
}
// Webbsida -> studietext med STRUKTUREN kvar (Marc 2026-11-24). Förut klistrades hela sidan ihop till en enda rad
// ("DefinitionMetabolisk acidos", tabeller som "K <4 mmol/lK=4-5 mmol/l1:a tim.1 liter"), så AI:n kunde inte veta
// vilken dos som hörde till vilket läge och skrev frågor utan sammanhang. Nu: rubriker som "## Rubrik", listpunkter
// som "- punkt", tabellrader som "Kolumnrubrik: värde ; Kolumnrubrik: värde", och sidans ämne överst.
function htmlTillStudietext(doc,url){
  doc.querySelectorAll('script,style,nav,footer,header,aside,iframe,noscript,form,button,svg,select,[aria-hidden="true"],[role="navigation"],[role="banner"],[role="contentinfo"]').forEach(el=>el.remove());
  const rot=doc.querySelector('article')||doc.querySelector('main')||doc.querySelector('[role="main"]')||doc.querySelector('.content')||doc.body;
  if(!rot)return '';
  const ren=s=>String(s||'').replace(/[\\u00ad\\u200b]/g,'').replace(/\\s+/g,' ').trim();
  const h1=doc.querySelector('h1');
  const titel=ren(h1?h1.textContent:'')||ren((doc.title||'').split(/\\s[|\\u2013\\u2014-]\\s/)[0]);
  const BLOCK=new Set(['P','DIV','SECTION','ARTICLE','MAIN','UL','OL','DL','DT','DD','BLOCKQUOTE','FIGURE','FIGCAPTION','DETAILS','SUMMARY','PRE','HR','ADDRESS','TBODY','THEAD','TFOOT']);
  const cellText=c=>ren(c.textContent);
  function tabell(t){
    const rader=[...t.querySelectorAll('tr')].map(tr=>[...tr.children].filter(c=>/^T[HD]$/.test(c.tagName)).map(cellText));
    const anv=rader.filter(r=>r.some(Boolean));
    if(!anv.length)return '';
    const kap=ren((t.querySelector('caption')||{}).textContent);
    const huvud=anv[0], harHuvud=anv.length>1&&!!t.querySelector('th');
    const ut=[];
    if(kap)ut.push('Tabell: '+kap);
    if(!harHuvud){for(const r of anv)ut.push('- '+r.filter(Boolean).join(' ; '));}
    else{
      ut.push('Tabellens kolumner: '+huvud.filter(Boolean).join(' | '));
      for(const r of anv.slice(1)){
        // Första cellen är radens rubrik (t.ex. tidpunkt eller labbvärde); övriga celler får sin kolumnrubrik framför sig.
        const delar=r.map((c,i)=>!c?'':(i===0?c:(huvud[i]&&huvud[i]!==c?huvud[i]+': '+c:c))).filter(Boolean);
        if(delar.length)ut.push('- '+delar.join(' ; '));
      }
    }
    return '\\n'+ut.join('\\n')+'\\n';
  }
  function ga(n){
    if(n.nodeType===3)return n.nodeValue.replace(/\\s+/g,' ');
    if(n.nodeType!==1)return '';
    const tag=n.tagName;
    if(tag==='TABLE')return tabell(n);
    if(tag==='BR')return '\\n';
    let inre='';for(const b of n.childNodes)inre+=ga(b);
    if(/^H[1-6]$/.test(tag)){const r=ren(inre);return r?'\\n\\n'+(tag==='H1'?'# ':tag==='H2'?'## ':'### ')+r+'\\n':''}
    if(tag==='LI'){const r=inre.replace(/[ \\t]+/g,' ').trim();return r?'\\n- '+r:''}
    if(BLOCK.has(tag))return '\\n'+inre+'\\n';
    return inre;
  }
  let text=ga(rot).replace(/[\\u00ad\\u200b]/g,'').replace(/[ \\t]+/g,' ').replace(/ *\\n */g,'\\n').replace(/\\n{3,}/g,'\\n\\n').trim();
  const huvudrad=(titel?'ÄMNE: '+titel+'\\n':'')+(url?'KÄLLA: '+url+'\\n':'');
  return (huvudrad?huvudrad+'\\n':'')+text;
}
`;

// index.html: byt ut slutet av extractURL (från "Parse HTML" till funktionens slut)
{
  const f = path.join(ROT, 'index.html'); let t = fs.readFileSync(f, 'utf8');
  const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  if (t.includes('function htmlTillStudietext')) throw new Error('redan patchad');
  const a = t.indexOf('  // Parse HTML and extract text content');
  const slutMarkor = "  if(text.length<50)throw new Error('Could not extract enough text from this URL. Try pasting the content instead.');\n  return text;\n}\n";
  const b = t.indexOf(slutMarkor, a);
  if (a < 0 || b < 0) throw new Error('extractURL-ankare saknas');
  t = t.slice(0, a) + NY_EXTRAKT + t.slice(b + slutMarkor.length);
  if (crlf) t = t.replace(/\n/g, '\r\n');
  fs.writeFileSync(f, t);
}

byt('api/generate.js', [
  // radbrytningar bevaras: de bär rubriker, listor och tabellrader
  ["const text = body.text.replace(/\\s+/g, ' ').trim().slice(0, MAX_TEXT);",
    "const text = body.text.replace(/\\r/g, '').replace(/[ \\t\\f\\v]+/g, ' ').replace(/ *\\n */g, '\\n').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, MAX_TEXT);"],
  ["- \"explanation\": 1–2 sentences",
    `- CONTEXT IS MANDATORY (most important rule). The material may begin with a line "ÄMNE: ..." naming its subject, and uses "## headings", "- list items" and table rows written as "row label ; column heading: value". Use that structure to know what every fact belongs to. Each question must itself name the condition or clinical situation it concerns (for example "Vid diabetesketoacidos (DKA) hos vuxna ..."), unless the point of the question is to identify the condition from a description.
- NUMBERS AND DOSES: a question about a dose, rate, volume, concentration, threshold, target value or time must state WHAT it is a dose/value of (drug, fluid or lab test, with route if given), FOR WHICH condition, and IN WHICH situation or phase (for example the hour of treatment, the lab value interval, the patient group). Never write a bare question such as "Vilken dos rekommenderas?" or "Vilken infusionstakt gäller?". A value read from a table must mention both its row and its column condition. All four options must then be the same kind of thing with the same unit.
- If you cannot tell from the material what a number, dose or fragment refers to, do NOT build a question on it — choose another fact.
- Options must be complete and meaningful on their own: no cut-off phrases, no lone numbers without units, no options that only make sense next to the source text.
- Never ask about the "ÄMNE:" or "KÄLLA:" lines themselves, about update dates, or about which document or region the text comes from.
- Final self-check before you answer: read each question as a clinician who does NOT have the material. Is it unambiguous what is being asked, about which condition and which situation? Is exactly one option correct according to the material? If not, rewrite it or replace it.
- "explanation": 1–2 sentences`],
]);
console.log('patchad');
