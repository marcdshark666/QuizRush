const q = require('../../quizcli.js');
(async () => {
  const w = process.argv[2] || 'city', js = process.argv[3] || '', out = process.argv[4] || 'natt/grafik/dbg2.png', niva = process.argv[5] || 'hog';
  const server = await q.serva(5262);
  const c = await q.cdpOppna({ w: 1280, h: 800, dpr: 1, mobil: false });
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${w}&dist=16&bench=1&grafik=${niva}`);
    await q.sov(6000);
    if (js) console.log(await c.utvardera(js));
    await q.sov(1500);
    await c.foto(out); console.log('fel', JSON.stringify(c.fel.slice(0,4)));
  } finally { await c.stang(); q.stoppa(server); }
})();
