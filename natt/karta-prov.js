// Prov av kartan i facit (2026-12-27).
const q = require('../quizcli.js');
(async () => {
  const server = await q.serva(5299);
  const c = await q.cdpOppna({ dpr: 1 });
  const r = []; let fel = 0;
  const ok = (n, v, d) => { if (!v) fel++; r.push(`${v ? 'OK ' : 'FEL'} ${n}${d != null && d !== '' ? ' — ' + d : ''}`); };
  const ev = (s) => c.utvardera(s);
  try {
    await c.ga(`${q.bas(server)}/index.html?lang=sv`);
    await q.sov(2500);
    ok('QRKarta laddad', await ev("!!(window.QRKarta&&window.QRKartaData&&QRKartaData.l.length>150)"));
    const t = (f, o, rr) => ev(`(function(){var a=QRKarta.analysera({question:${JSON.stringify(f)},options:${JSON.stringify(o)},correct:${rr}});return a?JSON.stringify({l:a.land&&a.land.namn,p:a.plats&&a.plats.n}):'null'})()`);
    let v;
    v = await t('Vad heter Kanadas huvudstad?', ['Ottawa', 'Toronto', 'Montreal', 'Vancouver'], 0); ok('Huvudstad: land + stadsnål', /Kanada/.test(v) && /ottawa/.test(v), v);
    v = await t('Vilket berg är Afrikas högsta?', ['Kilimanjaro', 'Mount Kenya', 'Toubkal', 'Mont Blanc'], 0); ok('Berg: nål', /kilimanjaro/.test(v), v);
    v = await t('Vilket land är känt för tacos?', ['Mexiko', 'Spanien', 'Italien', 'Peru'], 0); ok('Land som svar', /Mexiko/.test(v), v);
    v = await t('Vilken sång sjunger man på Luciadagen?', ['Sankta Lucia', 'Små grodorna', 'x', 'y'], 0); ok('Ingen karta för icke-geografi', v === 'null', v);
    v = await t('Vem skrev boken om Italien?', ['Goethe', 'Dickens', 'Twain', 'Poe'], 0); ok('Ingen karta utan geografiord', v === 'null', v);
    v = await t('Vilken är Sveriges näst största ö?', ['Öland', 'Gotland', 'Orust', 'Värmdö'], 0); ok('Ö: Öland + Sverige', /öland/.test(v), v);
    await ev("localStorage.setItem('quizrush_intro','1')");
    await ev("window.matchMedia=function(){return {matches:false}};document.body.classList.remove('qr-lugn');window.__k=QRKarta.fran({question:'Vad heter Japans huvudstad?',options:['Tokyo','Kyoto','Osaka','Hiroshima'],correct:0});document.body.appendChild(window.__k);1");
    await q.sov(500);
    r.push("info lugn=" + await ev("document.documentElement.classList.contains('qr-lugn')+'/'+document.body.classList.contains('qr-lugn')+'/'+matchMedia('(prefers-reduced-motion: reduce)').matches"));
    const v0 = await ev("document.querySelector('.qr-karta svg').getAttribute('viewBox')");
    await q.sov(3200);
    const v1 = await ev("document.querySelector('.qr-karta svg').getAttribute('viewBox')");
    const b0 = +v0.split(' ')[2], b1 = +v1.split(' ')[2];
    ok('Zoomar in (viewBox smalnar)', b1 < b0 && b1 < 40, `${b0.toFixed(0)} → ${b1.toFixed(0)}`);
    ok('Ett land är upplyst', await ev("[...document.querySelectorAll('.qr-karta path')].some(p=>p.getAttribute('stroke')==='#fff')"));
    await ev("document.getElementById('demo-btn')&&0");
  } catch (e) { fel++; r.push('FEL undantag ' + e.message); }
  console.log(r.join('\n')); console.log(`${r.length} kontroller, ${fel} fel`);
  try { await c.stang(); } catch (e) {} try { server.close(); } catch (e) {}
  process.exit(fel ? 1 : 0);
})();
