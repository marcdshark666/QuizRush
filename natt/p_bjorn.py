p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""      inner.traverse(o=>{if(o.isMesh&&o.material){const m=o.material;m.color.setHex(0xffffff);m.roughness=.95;m.emissive.setHex(0xdfe8ff);m.emissiveIntensity=.3;m.needsUpdate=true}});
      key.color.setHex(0xdff2ff);key.intensity=2.2;""","""      // Texturen tas bort (svartbjörnens mörka päls gav en grå björn hur man än
      // tonade den) — gräddvit päls med låg-poly-facetter, egna ögon och nos.
      inner.traverse(o=>{if(o.isMesh&&o.material){const m=o.material;m.map=null;m.color.setHex(0xf6f1e6);m.roughness=.9;m.flatShading=true;m.emissive.setHex(0x3a4250);m.emissiveIntensity=.35;m.needsUpdate=true}});
      key.color.setHex(0xdff2ff);key.intensity=2.2;
      const svart=new THREE.MeshStandardMaterial({color:0x111111,roughness:.4});
      const nos=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),svart);nos.position.set(0,yTop*.6,zFront-.02);inner.add(nos);
      for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.SphereGeometry(.06,6,5),svart);o.position.set(s*.2,yTop*.74,zFront-.32);inner.add(o)}
      parts.bjornNos=nos;""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
