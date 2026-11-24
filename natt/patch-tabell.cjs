// Engångspatch 2 (Marc 2026-11-24): tabeller med sammanslagna celler och rubriker i två rader (t.ex. DKA-tabellen
// med kalium <4 / 4-5 / >5 mmol/l under en gemensam rubrik) ska ge varje värde rätt kolumnrubrik.
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, '..', 'index.html');
let t = fs.readFileSync(f, 'utf8');
const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
const a = t.indexOf('  function tabell(t){');
const b = t.indexOf('  function ga(n){');
if (a < 0 || b < 0 || b < a) throw new Error('ankare saknas');
const NY = `  function tabell(t){
    // Rutnät där sammanslagna celler (colspan) upprepas, så att varje kolumn har ett värde i varje rad.
    const rader=[...t.querySelectorAll('tr')].map(tr=>{
      const celler=[...tr.children].filter(c=>/^T[HD]$/.test(c.tagName));
      const rad=[];let baraTh=celler.length>0;
      for(const c of celler){const txt=cellText(c),n=Math.min(12,Math.max(1,parseInt(c.getAttribute('colspan'),10)||1));if(c.tagName!=='TH')baraTh=false;for(let i=0;i<n;i++)rad.push({txt,bred:n,forst:i===0})}
      return {rad,baraTh:baraTh||!!tr.closest('thead')};
    }).filter(r=>r.rad.some(c=>c.txt));
    if(!rader.length)return '';
    const kap=ren((t.querySelector('caption')||{}).textContent);
    let nH=0;while(nH<rader.length-1&&rader[nH].baraTh)nH++;
    const ut=[];
    if(kap)ut.push('Tabell: '+kap);
    if(!nH){for(const r of rader)ut.push('- '+r.rad.filter(c=>c.forst&&c.txt).map(c=>c.txt).join(' ; '));return '\\n'+ut.join('\\n')+'\\n'}
    const bredd=Math.max(...rader.map(r=>r.rad.length));
    // Kolumnrubrik = rubrikradernas texter uppifrån och ned, utan upprepningar ("Kaliumtillsats – K <4 mmol/l").
    const rubrik=(i,djup)=>{const d=[];for(let h=0;h<Math.min(nH,djup);h++){const c=rader[h].rad[i];if(c&&c.txt&&!d.includes(c.txt))d.push(c.txt)}return d.join(' – ')};
    const kol=[];for(let i=1;i<bredd;i++){const r=rubrik(i,nH);if(r&&!kol.includes(r))kol.push(r)}
    if(kol.length)ut.push('Tabellens kolumner: '+kol.join(' | '));
    for(const r of rader.slice(nH)){
      const delar=[];
      r.rad.forEach((c,i)=>{
        if(!c.forst||!c.txt)return;
        if(i===0){delar.push(c.txt);return} // radens rubrik (t.ex. tidpunkt eller labbvärde)
        const ru=rubrik(i,c.bred>1?1:nH);    // en cell över flera kolumner hör till den övergripande rubriken
        delar.push(ru&&ru!==c.txt?ru+': '+c.txt:c.txt);
      });
      if(delar.length)ut.push('- '+delar.join(' ; '));
    }
    return '\\n'+ut.join('\\n')+'\\n';
  }
`;
t = t.slice(0, a) + NY + t.slice(b);
if (crlf) t = t.replace(/\n/g, '\r\n');
fs.writeFileSync(f, t);
console.log('patchad');
