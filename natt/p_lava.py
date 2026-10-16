p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
# ACES gör kraftigt emissivt orange till nästan vitt — sänk så lavan förblir lava
rep("new THREE.MeshStandardMaterial({color:0xff2200,emissive:0xff1100,emissiveIntensity:1.4,roughness:.4})","new THREE.MeshStandardMaterial({color:0xc81800,emissive:0xff2a00,emissiveIntensity:.75,roughness:.4})")
rep("new THREE.MeshStandardMaterial({color:0xff3300,emissive:0xff2200,emissiveIntensity:1,roughness:.5})","new THREE.MeshStandardMaterial({color:0xc82000,emissive:0xff3000,emissiveIntensity:.7,roughness:.5})")
rep("const flame=new THREE.Mesh(new THREE.ConeGeometry(.15,.8,6),new THREE.MeshStandardMaterial({color:0xff4400,emissive:0xff2200,emissiveIntensity:2,transparent:true,opacity:.82}));","const flame=new THREE.Mesh(new THREE.ConeGeometry(.15,.8,6),new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.85}));")
rep("new THREE.MeshStandardMaterial({color:0xff3300,emissive:0xff2200,emissiveIntensity:1.6})","new THREE.MeshStandardMaterial({color:0xc82000,emissive:0xff3000,emissiveIntensity:.8})")
rep("color:[0xfff0a0,0xffb030,0xff6010,0xff3a00][i%4],transparent:true,opacity:.7","color:[0xffc040,0xff8a20,0xff5a10,0xff3a00][i%4],transparent:true,opacity:.6")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
