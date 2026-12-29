const q = require('../../quizcli.js');
(async () => {
  const w = process.argv[2] || 'city', ex = process.argv[3] || "''";
  const server = await q.serva(5261);
  const c = await q.cdpOppna({ w: 1280, h: 800, dpr: 1, mobil: false });
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${w}&dist=16&bench=1&grafik=hog`);
    await q.sov(7000);
    const o = await c.utvardera(`(()=>{const s=curGame.engine._gfx;return JSON.stringify({niva:s.niva,post:s.post,reflOn:s.reflOn,lampor:(s.lampor||[]).length,rt:!!s.rt,reflRT:!!s.reflRT,k:s.U&&s.U.qrK.value,calls:curGame.engine.renderer.info.render.calls,x:${ex}})})()`);
    console.log(o); console.log('fel:', JSON.stringify(c.fel.slice(0, 6)));
  } finally { await c.stang(); q.stoppa(server); }
})();
