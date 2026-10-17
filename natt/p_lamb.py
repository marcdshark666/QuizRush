p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a))
    s=s.replace(a,b)
# _mergeStatic
rep("""      const mesh=new THREE.Mesh(geo,vcol?this._vcolMat(g.mk,forsta):forsta);
      mesh.position.z=refZ;""","""      const mesh=new THREE.Mesh(geo,this._lattare(vcol?this._vcolMat(g.mk,forsta):forsta));
      mesh.position.z=refZ;""")
# _mergeGroup
rep("""      const mesh=new THREE.Mesh(geo,vcol?this._vcolMat(g.mk,forsta):forsta);
      mesh.castShadow=skugga;mesh.receiveShadow=tar;
      for(const o of g.objekt)grp.remove(o);""","""      const mesh=new THREE.Mesh(geo,this._lattare(vcol?this._vcolMat(g.mk,forsta):forsta));
      mesh.castShadow=skugga;mesh.receiveShadow=tar;
      for(const o of g.objekt)grp.remove(o);""")
rep("""  // Ett delat material per signatur — samma shader for alla segment.""","""  // LÄTTARE MATERIAL för den sammanslagna, matta kulissen (natt 2026-10-16).
  // MeshStandardMaterial räknar fysikalisk belysning per pixel och punktljus;
  // för matta stenar, löv och bark (ytfinhet ≥ .6, ingen textur) ser Lambert
  // likadant ut men kostar en bråkdel. Uppmätt i djungeln: p50 150 → 84 ms i
  // SwiftShader. Blanka, texturerade och genomskinliga material rörs inte.
  _lattare(m){
    if(!m||m.type!=='MeshStandardMaterial'||m.map||m.transparent||m.roughness<.6||m.metalness>.3||m.normalMap||m.bumpMap)return m;
    const c=this._lattCache||(this._lattCache=new Map());
    let l=c.get(m.uuid);
    if(!l){
      l=new THREE.MeshLambertMaterial({color:m.color.clone(),vertexColors:m.vertexColors,side:m.side,
        emissive:m.emissive?m.emissive.clone():new THREE.Color(0),emissiveIntensity:m.emissiveIntensity==null?1:m.emissiveIntensity});
      l.name=(m.name||'')+' lambert';c.set(m.uuid,l);
    }
    return l;
  }
  // Ett delat material per signatur — samma shader for alla segment.""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
