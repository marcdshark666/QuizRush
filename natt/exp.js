// Experiment: vad kostar vad? Kör spelet och slår av/på saker i farten.
const q = require('../quizcli.js');
(async () => {
  const varld = process.argv[2] || 'jungle';
  const server = await q.serva(5290);
  const c = await q.cdpOppna({});
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${varld}&dist=22&bench=1`);
    await q.sov(6500);
    const m = async (namn, js) => { if (js) await c.utvardera(js); await q.sov(800); const r = await c.utvardera(q.MATUTTRYCK(4000)); console.log(namn.padEnd(22), r.fps, 'fps p50', r.p50, 'calls', r.calls); };
    const E = "(()=>{const e=curGame.engine;";
    await m('bas');
    await m('utan skuggor', E + "e.renderer.shadowMap.enabled=false;e.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(x=>x.needsUpdate=true)})})()");
    await m('+ pr 0.75', E + "e.renderer.setPixelRatio(.75)})()");
    await m('+ inga punktljus', E + "e.scene.traverse(o=>{if(o.isPointLight)o.visible=false});e.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(x=>x.needsUpdate=true)})})()");
    await m('+ ingen bg-duk', E + "e._bgTex=null;e.scene.background=new THREE.Color(0x88aacc)})()");
  } finally { await c.stang(); q.stoppa(server); }
})();
