p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("const fjall=M(0x9a2214,.55,0x2a0400,.35),morkt=M(0x5a120a,.6,0x1a0200,.3),buk=M(0xe0a24a,.5,0x3a1600,.25);",
    "const fjall=M(0x6e1426,.5,0x1c0208,.4),morkt=M(0x2e0814,.6,0x0c0004,.3),buk=M(0xe8b04a,.5,0x3a1600,.3);")
rep("hinna=new THREE.MeshStandardMaterial({color:0x7a1408,","hinna=new THREE.MeshStandardMaterial({color:0x8a1a1a,")
rep("const headG=new THREE.Group();headG.position.set(0,1.32,1.32);neckG.add(headG);","const headG=new THREE.Group();headG.position.set(0,1.32,1.32);headG.scale.setScalar(1.45);neckG.add(headG);")
rep("  P.neckG.rotation.x=Math.sin(t*1.3)*.08;","  P.neckG.rotation.x=.38+Math.sin(t*1.3)*.08;     // halsen framåtlutad: huvudet mot löparen")
rep("  P.headG.rotation.x=-.15+Math.sin(t*2.2)*.06;","  P.headG.rotation.x=-.05+Math.sin(t*2.2)*.06;")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
