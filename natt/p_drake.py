p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
mod=open('natt/drake.txt',encoding='utf8').read()
marker="// ========================================================\n// QUIZ GAME"
rep(marker,mod+"\n"+marker)
rep("    else if(et==='drake')eg=this._buildDrakeEnemy();","    else if(et==='drake')eg=this._buildDragonEnemy();")
rep("""      // Birds: wingspan exceeds body length, so skip the long-axis swap
      drake:{url:'models/Vulture.glb',size:5.8,yaw:0,noAxisSwap:true}
""","""      // Draken är procedurell sedan natt 2026-10-16 (gam-GLB:n läste som en höna)
""")
rep("""      }else if(this.worldId==='dragon'){
        // Dragon circles, dives, breathes fire""","""      }else if(this.worldId==='dragon'&&this.enemyParts&&this.enemyParts.drake2){
        this._animDrake(t,dt,df);
      }else if(this.worldId==='dragon'){
        // Dragon circles, dives, breathes fire""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
