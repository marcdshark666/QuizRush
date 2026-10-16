p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("this.playerLight=new THREE.PointLight(0xff9933,2.5,25);this.playerLight.position.set(0,3,5);this.scene.add(this.playerLight);",
    "this.playerLight=new THREE.PointLight(0xffa64a,1.4,11);this.playerLight.position.set(0,3,5);this.scene.add(this.playerLight);")
rep("if(this.playerLight){this.playerLight.intensity=2+Math.sin(t*6)*.3+Math.random()*.2;",
    "if(this.playerLight){this.playerLight.intensity=1.25+Math.sin(t*6)*.12+Math.random()*.08;")
rep("this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=0.9;",
    "this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=wc.exposure||0.9;")
rep("""    bgColor:0x9fd8f0,fogColor:0xb9dcc4,fogDensity:.009,""","""    bgColor:0x8fd0f0,fogColor:0xa6d2b2,fogDensity:.010,exposure:.82,""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
