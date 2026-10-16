p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("const sun=new THREE.DirectionalLight(wc.sunColor,0.85);","const sun=new THREE.DirectionalLight(wc.sunColor,wc.sunIntensity!=null?wc.sunIntensity:0.85);")
rep("sunColor:0xffffff,enemy:'bed',speed:6.4}","sunColor:0xffffff,sunIntensity:.42,enemy:'bed',speed:6.4}")
rep("  box(1.5,.6,.08,metall,0,.95,1.32,kropp);","  box(1.5,.6,.08,M(0x2f6fd0,.5),0,.95,1.32,kropp);   // fotgavel i blått")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
