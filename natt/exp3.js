const q = require('../quizcli.js');
(async () => {
  const varld = process.argv[2] || 'city';
  const server = await q.serva(5292);
  const c = await q.cdpOppna({});
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${varld}&dist=22&bench=1`);
    for (let i = 0; i < 6; i++) {
      await q.sov(3000);
      console.log(await c.utvardera("(()=>{const e=curGame.engine;return JSON.stringify({glb:e.enemyGLB&&e.enemyGLB.type,kids:e.enemy&&e.enemy.children.length,mix:(e.mixers||[]).length})})()"));
    }
    console.log('fel', c.fel);
  } finally { await c.stang(); q.stoppa(server); }
})();
