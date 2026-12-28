// Prov av Dagens nya frågor + animationer. --bara-data = bara datakontroller (utan webbläsare, snabbt, används av schtask).
const fs = require('fs'), path = require('path');
const ROT = path.resolve(__dirname, '..');
const BARA = process.argv.includes('--bara-data');
const SIDA = (process.argv.find((a) => a.startsWith('--sida=')) || '--sida=index.html').slice(7);
const r = []; let fel = 0;
const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };

(async () => {
  const lib = await import('file://' + path.join(ROT, 'dagliga', 'dagligt.mjs').replace(/\\/g, '/'));
  const idx = JSON.parse(fs.readFileSync(path.join(ROT, 'dagliga', 'd', 'index.json'), 'utf8'));
  ok('index.json har dagar och källor', Array.isArray(idx.dagar) && idx.dagar.length >= 1 && idx.kallor.length === 2, idx.dagar.join(','));
  const alla = []; let formfel = [];
  for (const d of idx.dagar) {
    const o = JSON.parse(fs.readFileSync(path.join(ROT, 'dagliga', 'd', d + '.json'), 'utf8'));
    ok(`${d}: 8-12 frågor (mål 10)`, o.fragor.length >= 8 && o.fragor.length <= 12, o.fragor.length);
    for (const f of o.fragor) {
      const a = f.slice(1, 5);
      if (f.length < 8 || !f[0] || a.some((x) => !x || typeof x !== 'string') || new Set(a.map((x) => x.toLowerCase())).size !== 4 || !['en', 'sv'].includes(f[6]) || lib.olampligt(f[0] + a.join(' '))) formfel.push(d + ': ' + f[0]);
      alla.push(f[0]);
    }
  }
  ok('Alla frågor har 4 giltiga, olika alternativ, språk och inget olämpligt', formfel.length === 0, formfel.slice(0, 3).join(' | '));
  ok('Inga dubbletter mellan dagarna', new Set(alla.map(lib.hash)).size === alla.length);
  // ingen repris mot befintliga banker (miljonar/d)
  const ford = lib.laddaBefintliga(ROT); const dagH = new Set(alla.map(lib.hash));
  let mil = new Set(); for (const f of fs.readdirSync(path.join(ROT, 'miljonar', 'd'))) if (/^L\d+-\d+\.json$/.test(f)) for (const q of JSON.parse(fs.readFileSync(path.join(ROT, 'miljonar', 'd', f), 'utf8'))) mil.add(lib.hash(q[0]));
  let rep = 0; for (const h of dagH) if (mil.has(h)) rep++;
  ok('Ingen fråga finns även i Miljonär-banken', rep === 0 && mil.size > 5000, `${rep} repriser mot ${mil.size} frågor`);
  // enhetsprov: filter och dedupe
  ok('Filter: olämpligt stoppas', lib.olampligt('Which sexual act is...') && lib.olampligt('Who was the leader of the Nazi party?') && !lib.olampligt('What is the capital of Peru?'));
  ok('Filter: giltigFraga kräver 4 olika, avvisar bildfrågor', lib.giltigFraga('What is the capital city of Peru?', ['Lima', 'Quito', 'Bogota', 'La Paz']) && !lib.giltigFraga('What is the capital city of Peru?', ['Lima', 'Lima', 'Bogota', 'La Paz']) && !lib.giltigFraga('Which animal is pictured here?', ['Dog', 'Cat', 'Cow', 'Pig']) && !lib.giltigFraga('What is the capital city of Peru?', ['Lima', 'Quito', 'Bogota', 'All of the above']));
  const befintlig = JSON.parse(fs.readFileSync(path.join(ROT, 'miljonar', 'd', 'L01-1.json'), 'utf8'))[0][0];
  const mock = async (rn, fd) => [{ q: befintlig, a: ['A', 'B', 'C', 'D'], kat: 'x', sprak: 'sv', kalla: 'opentdb' }].filter((x) => !fd.hashar.has(lib.hash(x.q)));
  const dag = await lib.byggDag('2099-01-01', { rot: ROT, hamtaOtdb: mock, hamtaWd: async () => ({ kap: [], del: [] }) });
  ok('Dedupe: fråga som redan finns i Miljonär-banken hamnar inte i en ny dag', dag.length === 0);
  const wd = lib.wdFragor({ kap: [['Peru', 'Lima'], ['Chile', 'Santiago'], ['Bolivia', 'Sucre'], ['Kuba', 'Havanna'], ['Fiji', 'Suva']], del: [] }, lib.rng('t'), { hashar: new Set(), texter: [] }, 2);
  ok('Wikidata-mall ger 4 olika alternativ med rätt först', wd.length >= 1 && wd.every((x) => x.a.length === 4 && new Set(x.a).size === 4));
  const wd2 = lib.wdFragor({ kap: [['Peru', 'Lima'], ['Chile', 'Santiago'], ['Bolivia', 'Sucre'], ['Kuba', 'Havanna'], ['Fiji', 'Suva']], del: [] }, lib.rng('t'), { hashar: new Set(), texter: ['vilken stad är huvudstad i peru?', 'vilken stad är huvudstad i chile?', 'vilken stad är huvudstad i bolivia?', 'vilken stad är huvudstad i kuba?', 'vilken stad är huvudstad i fiji?'] }, 2);
  ok('Dedupe: land som redan har huvudstadsfråga hoppas över', wd2.length === 0);
  const wd3 = lib.wdFragor({ kap: [], del: [], val: [['Japan', 'yen'], ['Polen', 'zloty'], ['Schweiz', 'schweizisk franc'], ['Indien', 'indisk rupie']], kemi: [['Au', 'guld'], ['Ag', 'silver'], ['Fe', 'järn'], ['Cu', 'koppar']] }, lib.rng('t2'), { hashar: new Set(), texter: [] }, 4);
  ok('Wikidata valutor & kemi ger giltiga svenska frågor i Samhälle/Naturvetenskap', wd3.length === 2 && wd3.some((x) => x.kat === 'Samhälle') && wd3.some((x) => x.kat === 'Naturvetenskap'));

  if (!BARA) {
    const q = require('../quizcli.js');
    const server = await q.serva(5297);
    const c = await q.cdpOppna({ dpr: 1 });
    const ev = (s) => c.utvardera(s);
    try {
      await c.ga(`${q.bas(server)}/${SIDA}?lang=sv`);
      await q.sov(2500);
      await ev("localStorage.setItem('quizrush_intro','1');localStorage.removeItem('quizrush_dagliga_sedda');QRSedda._nollstall()");
      await c.ga(`${q.bas(server)}/${SIDA}?lang=sv`); await q.sov(2500);
      ok('Knappen «Dagens nya frågor» finns', await ev("document.querySelectorAll('[data-dagliga]').length===1"));
      ok('NY-märke visas när dagens inte spelats', await ev("new Promise(r=>setTimeout(()=>r(!!document.querySelector('[data-dagliga] .qr-dag-ny')),600))"));
      ok('Källrad med länkar (CC BY-SA 4.0, Open Trivia DB, Wikidata)', await ev("(()=>{const k=document.querySelector('.qr-dag-kallor');return !!k&&k.querySelectorAll('a').length===4&&/opentdb\\.com/.test(k.innerHTML)&&/by-sa\\/4\\.0/.test(k.innerHTML)})()"));
      const s1 = await ev("QRDagliga._osedda(10,true).then(l=>JSON.stringify({n:l.length,ok:l.every(x=>x.options.length===4&&new Set(x.options).size===4&&x.correct>=0&&x.correct<4&&x.question),h:l.map(x=>x._hash)}))");
      const o1 = JSON.parse(s1);
      ok('10 frågor med 4 giltiga alternativ', o1.n === 10 && o1.ok, s1.slice(0, 80));
      const s2 = JSON.parse(await ev("QRDagliga._osedda(10,true).then(l=>JSON.stringify({n:l.length,h:l.map(x=>x._hash)}))"));
      ok('Redan sedda frågor kommer inte igen', s2.h.every((h) => !o1.h.includes(h)) && (idx.dagar.length > 1 || s2.n < 10), 'andra dragningen: ' + s2.n);
      await ev("localStorage.removeItem('quizrush_dagliga_sedda');QRSedda._nollstall()");
      const fel = [];
      // Spela en runda via knappen och kolla att spelet startar utan fel
      await ev("document.querySelector('[data-dagliga]').click()"); await q.sov(3500);
      ok('Knappen startar spelet', await ev("!!(typeof curGame!=='undefined'&&curGame&&curGame.qs&&curGame.qs.length>=8&&curGame.qs[0]._dag)"));
      // animationer
      ok('anim.js laddad och anim.css aktiv', await ev("typeof QRAnim==='object'&&getComputedStyle(document.documentElement).getPropertyValue('--x')!==undefined&&[...document.styleSheets].some(s=>/anim\\.css/.test(s.href||''))"));
      await q.sov(5500);
      await ev("document.querySelector('.q-opt')&&document.querySelectorAll('.q-opt')[0].click()");
      await q.sov(200);
      const kl = await ev("JSON.stringify([...document.querySelectorAll('.q-opt')].map(e=>e.className))");
      ok('Rätt/fel-klasser sätts på alternativen', /correct/.test(kl), kl.slice(0, 120));
      ok('Confetti-canvas startar och städas bort', await ev("(()=>{QRAnim.konfetti(20,1);const a=!!document.getElementById('qr-konfetti')||QRAnim.av();return new Promise(r=>setTimeout(()=>r(a&&!document.getElementById('qr-konfetti')),1700))})()"));
      ok('Lågeffekt: reduced-motion/lagfx stänger av confetti', await ev("(()=>{document.documentElement.classList.add('qr-lagfx');QRAnim.konfetti(20,1);const a=!document.getElementById('qr-konfetti');document.documentElement.classList.remove('qr-lagfx');return a})()"));
    } catch (e) { fel_(e); }
    function fel_(e) { ok('Undantag i webbläsarprov', false, e.message); }
    try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  process.exit(fel ? 1 : 0);
})().catch((e) => { console.log(r.join('\n')); console.log('FEL undantag', e.stack || e); process.exit(1); });
