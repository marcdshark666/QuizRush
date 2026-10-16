p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""    bgColor:0x0a1525,fogColor:0x90c0e0,fogDensity:.016,
    groundColor:0xe8f4ff,pathColor:0xd0e8f8,
    ambientColor:0x8ab0d8,ambientIntensity:.9,""","""    bgColor:0x0a1525,fogColor:0x7fa6c6,fogDensity:.014,
    groundColor:0xd2e2f0,pathColor:0xbcd2e6,
    ambientColor:0x8ab0d8,ambientIntensity:.65,""")
rep("""      inner.traverse(o=>{if(o.isMesh&&o.material){const m=o.material;m.color.setHex(0xffffff);m.roughness=.95;m.emissive.setHex(0xe4ecff);m.emissiveIntensity=.62;m.needsUpdate=true}});""","""      // Natt 2026-10-16: .62 i egenljus gjorde björnen platt och grå-genomskinlig i
      // mobilbilden — med .3 syns formen (skuggsidan) medan pälsen fortfarande är vit.
      inner.traverse(o=>{if(o.isMesh&&o.material){const m=o.material;m.color.setHex(0xffffff);m.roughness=.95;m.emissive.setHex(0xdfe8ff);m.emissiveIntensity=.3;m.needsUpdate=true}});""")
rep("""      // Snow obstacles (snowballs)
      if(Math.random()<.35){
        const sb=this._buildSnakeObstacle();// reuse""","""      // Snow obstacles (snowballs) — förut en GRÖN orm (återanvänd), nu en riktig snöboll
      if(Math.random()<.35){
        const sb=this._buildSnoboll();""")
rep("""  _buildBatObstacle(){""","""  _buildSnoboll(){
    const g=new THREE.Group();
    const sno=new THREE.MeshStandardMaterial({color:0xf4f9ff,roughness:.9,flatShading:true});
    const is=new THREE.MeshStandardMaterial({color:0xa8d8f0,roughness:.2,metalness:.1,flatShading:true});
    const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),sno);b.position.y=.38;g.add(b);
    const h=new THREE.Mesh(new THREE.IcosahedronGeometry(.6,0),sno);h.scale.set(1.3,.35,1);h.position.y=.08;g.add(h);
    for(let i=0;i<3;i++){const k=new THREE.Mesh(new THREE.OctahedronGeometry(.12,0),is);k.position.set((Math.random()-.5)*.8,.12,(Math.random()-.5)*.5);k.rotation.set(Math.random(),Math.random(),0);g.add(k)}
    return g;
  }
  _buildBatObstacle(){""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
