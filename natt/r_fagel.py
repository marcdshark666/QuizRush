p='index.html'
s=open(p,encoding='utf8',newline='').read()
a="""      const vg=new THREE.BoxGeometry(.42*stor,.015,.17*stor);
      const ml=new THREE.Mesh(vg,vm);ml.position.x=-.21*stor;wl.add(ml);
      const mr=new THREE.Mesh(vg,vm);mr.position.x=.21*stor;wr.add(mr);"""
assert s.count(a)==1
s=s.replace(a,"""      // Längre, avsmalnande vingar + stjärt: underifrån läste de förut som
      // "strumpor" (granskning 2026-10-17, 🟡11).
      const vg=new THREE.BoxGeometry(.78*stor,.02,.2*stor);
      const vt=vg.attributes.position;for(let k=0;k<vt.count;k++){const x=vt.getX(k);if(Math.abs(x)>.2*stor)vt.setZ(k,vt.getZ(k)*.45+.03*stor)}
      const ml=new THREE.Mesh(vg,vm);ml.position.x=-.39*stor;wl.add(ml);
      const mr=new THREE.Mesh(vg,vm);mr.position.x=.39*stor;wr.add(mr);
      const stj=new THREE.Mesh(new THREE.ConeGeometry(.09*stor,.3*stor,3),vm);stj.rotation.x=Math.PI/2;stj.scale.z=.25;stj.position.set(0,0,.28*stor);g.add(stj);""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
