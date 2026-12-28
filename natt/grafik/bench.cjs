// A/B-bank: node natt/grafik/bench.cjs <varldar> <nivaer> [--gpu] [--rep 3] [--sek 5] [--steg N]
// Turas A/B-vis (lag,normal,...) sa belastning pa datorn slar lika mot bada. Skriver medianer.
const q = require('../../quizcli.js');
const fs = require('fs'), path = require('path');
(async () => {
  const a = process.argv.slice(2);
  const varldar = (a[0] || 'jungle').split(','), nivaer = (a[1] || 'lag,normal').split(',');
  const gpu = a.includes('--gpu'); const fl = (n, d) => { const i = a.indexOf(n); return i > 0 ? a[i + 1] : d; };
  const rep = +fl('--rep', 3), sek = +fl('--sek', 5), steg = fl('--steg', null);
  const server = await q.serva(5241);
  const med = (v) => { const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const ut = {};
  try {
    for (const w of varldar) for (let r = 0; r < rep; r++) for (const n of nivaer) {
      const c = await q.cdpOppna({ gpu, dpr: 1 });
      try {
        await c.ga(`${q.bas(server)}/index.html?demo=${w}&dist=22&bench=1&grafik=${n}`);
        await q.sov(6500);
        const m = await c.utvardera(q.MATUTTRYCK(sek * 1000).replace('const q=p=>', 'const q10=p=>d.length?+d[Math.floor(d.length*p)].toFixed(1):null;const q=p=>').replace('return {fps', 'return {p25:q10(.25),fps'));
        const k = w + '|' + n; (ut[k] = ut[k] || []).push({ p25: m.p25, fps: m.fps, p50: m.p50, p95: m.p95, calls: m.calls, tris: m.tris, fel: c.fel.length });
      } catch (e) { console.log('fel', w, n, e.message); } finally { await c.stang(); }
    }
  } finally { q.stoppa(server); }
  const sam = {};
  for (const k of Object.keys(ut)) { const v = ut[k]; sam[k] = { p25: med(v.map(x => x.p25)), fps: med(v.map(x => x.fps)), p50: med(v.map(x => x.p50)), p95: med(v.map(x => x.p95)), calls: v[0].calls, tris: v[0].tris, fel: v.reduce((s, x) => s + x.fel, 0), n: v.length }; console.log(k.padEnd(18), JSON.stringify(sam[k])); }
  if (steg) fs.writeFileSync(path.join(__dirname, `bench-steg-${steg}${gpu ? '-gpu' : ''}.json`), JSON.stringify(sam, null, 2));
})();
