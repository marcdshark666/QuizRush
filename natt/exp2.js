const q = require('../quizcli.js');
(async () => {
  const varld = process.argv[2] || 'jungle';
  const server = await q.serva(5291);
  const c = await q.cdpOppna({});
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${varld}&dist=22&bench=1`);
    await q.sov(6500);
    const m = async (namn, js) => { if (js) await c.utvardera('(()=>{const e=curGame.engine;' + js + '})()'); await q.sov(800); const r = await c.utvardera(q.MATUTTRYCK(5000)); console.log(namn.padEnd(22), r.fps, 'fps p50', r.p50, 'calls', r.calls, 'prog', r.program); };
    await m('bas');
    await m('lambert statiskt', "const cache=new Map();e.scene.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(m.type!=='MeshStandardMaterial'||m.map||m.transparent||m.roughness<.6)return;let l=cache.get(m);if(!l){l=new THREE.MeshLambertMaterial({color:m.color,vertexColors:m.vertexColors,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,side:m.side});cache.set(m,l)}o.material=l})");
    await m('+ mark lambert', "e.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&o.material.type==='MeshStandardMaterial'){const m=o.material;o.material=new THREE.MeshLambertMaterial({map:m.map})}})");
  } finally { await c.stang(); q.stoppa(server); }
})();
