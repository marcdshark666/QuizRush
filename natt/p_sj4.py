p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("const fl=this._fackla(0xeaf6ff,.9,11,0,4.2,z2);","const fl=this._fackla(0xeaf6ff,.5,10,0,4.2,z2);")
rep("new THREE.MeshStandardMaterial({map:gTex,roughness:.32,metalness:.05})","new THREE.MeshStandardMaterial({map:gTex,roughness:.45,metalness:.02,envMapIntensity:.45})")
rep("new THREE.MeshStandardMaterial({map:pTex,roughness:.28,metalness:.05})","new THREE.MeshStandardMaterial({map:pTex,roughness:.4,metalness:.02,envMapIntensity:.45})")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
