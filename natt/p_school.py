p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
rep("""      this._mergeFigure(g,[tail]);
      return {g,tail};""","""      return {g,tail};""")
rep("""        stim.position.set((Math.random()-.5)*8,2.6+Math.random()*2.4,-8-Math.random()*55);""","""        // Hela stimmet bakas till en mesh per material (ett anrop i stället för tjugo).
        this._mergeFigure(stim);tails.length=0;
        stim.position.set((Math.random()-.5)*8,2.6+Math.random()*2.4,-8-Math.random()*55);""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
