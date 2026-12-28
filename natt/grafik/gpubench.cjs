// GPU-tid per bildruta (gl.finish efter varje render): node natt/grafik/gpubench.cjs <varldar> <nivaer> [--steg N] [--dator]
// Riktig GPU (inte swiftshader). Relativa tal: samma maskin, A/B-vis. Mobilprofil 412x915 dpr2 eller --dator 1280x800 dpr2.
const q = require('../../quizcli.js');
const fs = require('fs'), path = require('path');
(async () => {
  const a = process.argv.slice(2);
  const varldar = (a[0] || 'jungle').split(','), nivaer = (a[1] || 'lag,normal').split(',');
  const dator = a.includes('--dator'); const i = a.indexOf('--steg'); const steg = i > 0 ? a[i + 1] : null;
  const rep = 2;
  const server = await q.serva(5251);
  const med = v => { const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const ut = {};
  const kod = `(async()=>{const e=curGame.engine,gl=e.renderer.getContext(),o=e.renderer.render.bind(e.renderer);let acc=0;
    e.renderer.render=function(s,c){const t=performance.now();o(s,c);gl.finish();acc+=performance.now()-t};
    const v=[];for(let k=0;k<240;k++){await new Promise(r=>requestAnimationFrame(r));if(k>30)v.push(acc);acc=0}
    e.renderer.render=o;v.sort((x,y)=>x-y);return {p50:+v[v.length>>1].toFixed(2),p95:+v[Math.floor(v.length*.95)].toFixed(2),calls:e.renderer.info.render.calls}})()`;
  try {
    for (const w of varldar) for (let r = 0; r < rep; r++) for (const n of nivaer) {
      const c = await q.cdpOppna({ gpu: true, dpr: 2, w: dator ? 1280 : 412, h: dator ? 800 : 915, mobil: !dator });
      try {
        await c.ga(`${q.bas(server)}/index.html?demo=${w}&dist=22&bench=1&grafik=${n}`);
        await q.sov(6500);
        const m = await c.utvardera(kod);
        const k = w + '|' + n; (ut[k] = ut[k] || []).push({ ...m, fel: c.fel.length });
      } catch (e) { console.log('fel', w, n, e.message); } finally { await c.stang(); }
    }
  } finally { q.stoppa(server); }
  const sam = {};
  for (const k of Object.keys(ut)) { const v = ut[k]; sam[k] = { p50: med(v.map(x => x.p50)), p95: med(v.map(x => x.p95)), calls: v[0].calls, fel: v.reduce((s, x) => s + x.fel, 0) }; console.log(k.padEnd(18), JSON.stringify(sam[k])); }
  if (steg) fs.writeFileSync(path.join(__dirname, `gpubench-steg-${steg}${dator ? '-dator' : '-mobil'}.json`), JSON.stringify(sam, null, 2));
})();
