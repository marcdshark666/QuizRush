// Var ligger ritanropen? Skriver ut material per antal meshar och de största grupperna av
// likadana meshar (samma geometri + material) för en värld. node natt/pro-anrop.js ocean
const q = require('../quizcli.js');
(async () => {
  const varld = process.argv[2] || 'ocean';
  const server = await q.serva(5300);
  const c = await q.cdpOppna({ dpr: 1 });
  try {
    await c.ga(`${q.bas(server)}/index.html?demo=${varld}&dist=900&bench=1`);
    await q.sov(9000);
    console.log(await c.utvardera(`(()=>{const e=curGame.engine;const per=new Map(),grupp=new Map();let synliga=0;
      e.scene.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(!v)return;synliga++;
        const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m)return;
        const namn=(o.name||'')+'|'+o.geometry.type+'|'+(m.type.replace('Mesh','').replace('Material',''))+(m.color?'#'+m.color.getHexString():'')+(m.transparent?'+tp':'')+(m.map?'+map':'');
        per.set(namn,(per.get(namn)||0)+1);
        const g=o.geometry.uuid+'/'+m.uuid;const x=grupp.get(g)||{n:0,namn,tri:(o.geometry.index?o.geometry.index.count:(o.geometry.attributes.position?o.geometry.attributes.position.count:0))/3|0,inst:!!o.isInstancedMesh};x.n++;grupp.set(g,x)});
      const topp=[...per.entries()].sort((a,b)=>b[1]-a[1]).slice(0,18).map(([k,n])=>n+'x '+k);
      const delade=[...grupp.values()].filter(x=>x.n>=4).sort((a,b)=>b.n-a.n).slice(0,12).map(x=>x.n+'x samma geo+mat: '+x.namn+' ('+x.tri+' tri)'+(x.inst?' INST':''));
      return JSON.stringify({varld:curGame.worldId,anrop:e.renderer.info.render.calls,synliga,topp,delade},null,1)})()`));
  } catch (e) { console.log('KRASCH', e.message); }
  finally { await c.stang(); q.stoppa(server); }
})();
