p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""    if(this._mobil()){sun.shadow.mapSize.set(1024,1024);this.renderer.shadowMap.type=THREE.PCFShadowMap}""","""    if(this._mobil()){sun.shadow.mapSize.set(1024,1024);this.renderer.shadowMap.type=THREE.PCFShadowMap}
    // Ljusens färg per värld (natt 2026-10-16): det orange spelarljuset och det
    // röda fiendeljuset färgade havsbotten rödbrun. Vatten och sjukhus får kallt ljus.
    const kall={underwater:1,ocean:1,hospital:1,arctic:1}[this.worldId];
    if(kall)this.playerLight.color.setHex(this.worldId==='arctic'?0xffe8d0:0xbfe6ff);
    const fiendeLjus={underwater:0x2a8cff,ocean:0x2a6cff,hospital:0x3a7bff,arctic:0x9fd0ff,city:0xff3040,snakepit:0xff7a1a,dragon:0xff4010}[this.worldId];
    if(fiendeLjus)this.boulderLight.color.setHex(fiendeLjus);""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
