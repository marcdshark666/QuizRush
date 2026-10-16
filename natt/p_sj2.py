p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""    bgColor:0x0a1426,fogColor:0xbcd6d8,fogDensity:.017,
    groundColor:0xdfeae7,pathColor:0xe9f2f1,
    ambientColor:0xe4f4f2,ambientIntensity:.95,""","""    bgColor:0x0a1426,fogColor:0x6f929b,fogDensity:.021,
    groundColor:0xb9cfca,pathColor:0xcadcd8,
    ambientColor:0xbfdcd8,ambientIntensity:.5,""")
rep("""    const gTex=sjukhus?this._kakelTextur('#dfeae7','#b9cbc7',7,60)""","""    const gTex=sjukhus?this._kakelTextur('#bcd2cd','#93aaa5',7,60)""")
rep("""    const pTex=sjukhus?this._kakelTextur('#e9f2f1','#c3d5d2',2,60)""","""    const pTex=sjukhus?this._kakelTextur('#d3e2df','#a9bebb',2,60)""")
rep("""  const vagg=M(0xeef4f2,.85),sockel=M(0x5fb8a8,.7),list=M(0x9fb4b8,.5,{metalness:.3}),tak=M(0xf4f7f6,.9);""","""  const vagg=M(0xd6e4e1,.85),sockel=M(0x3f9d8e,.7),list=M(0x8aa2a7,.5,{metalness:.3}),tak=M(0xb9c9ca,.9);""")
# sängen: färgstarkare, bärarna bredvid
rep("""  const metall=M(0xc4ced2,.3,.7),vit=M(0xf6f8f8,.6),filt=M(0x5fb8d8,.75),kudde=M(0xffffff,.8),svart=M(0x1d2226,.7),gron=M(0x3fb39a,.6);""","""  const metall=M(0xc4ced2,.3,.7),vit=M(0xf6f8f8,.6),filt=M(0x2f7fd8,.75),kudde=M(0xffffff,.8),svart=M(0x1d2226,.7),gron=M(0x3fb39a,.6),gul=M(0xffc531,.5);""")
rep("""  box(1.5,.14,2.6,metall,0,.62,0,kropp);""","""  box(1.5,.14,2.6,metall,0,.62,0,kropp);
  box(1.62,.12,2.72,gul,0,.5,0,kropp);   // stötfångare runt ramen""")
rep("""    const p=new THREE.Group();p.position.set(s*.55,0,-1.75);g.add(p);""","""    // Bärarna springer vid sidan om sängen och håller i grindarna — syns bakom den.
    const p=new THREE.Group();p.position.set(s*1.15,0,-.55);p.rotation.y=-s*.18;g.add(p);""")
rep("""      const a=new THREE.Group();a.position.set(e*.27,1.32,0);p.add(a);box(.11,.48,.12,scrubs,0,-.2,.12,a);a.rotation.x=-1.0;arm.push(a);""","""      const a=new THREE.Group();a.position.set(e*.27,1.32,0);p.add(a);box(.11,.48,.12,scrubs,0,-.2,.12,a);a.rotation.x=-.75;a.rotation.z=-s*.5;arm.push(a);""")
rep("""    b.arm[0].rotation.x=-1.05+Math.sin(ph*2)*.05;b.arm[1].rotation.x=-1.05-Math.sin(ph*2)*.05;""","""    b.arm[0].rotation.x=-.75+Math.sin(ph*2)*.06;b.arm[1].rotation.x=-.75-Math.sin(ph*2)*.06;""")
rep("""  g.scale.setScalar(1.25);
  // Fotänden""","""  g.scale.setScalar(1.45);
  // Fotänden""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
