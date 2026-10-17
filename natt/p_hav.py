p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""          jg.position.set((Math.random()-.5)*5,1.5+Math.random()*2.5,z+Math.random()*5);
          this.scene.add(jg);""","""          jg.position.set((Math.random()-.5)*5,1.5+Math.random()*2.5,z+Math.random()*5);
          this._mergeFigure(jg);   // klocka + sex tentakler: från sju anrop till två (natt 2026-10-16)
          this.scene.add(jg);""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
