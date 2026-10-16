p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:50]
    s=s.replace(a,b)
rep("""    const g=curGame;if(!g||!g.engine||pausad)return;
    pausad=true;""","""    const g=curGame;if(!g||!g.engine||pausad)return;
    if(g._slut||!document.getElementById('game-screen').classList.contains('active'))return;
    pausad=true;""")
rep("""  _end(won){
    clearInterval(this.timer);""","""  _end(won){
    if(this._slut)return;this._slut=true;   // två vägar kan nå slutet samtidigt (tiden + sista hjärtat)
    clearInterval(this.timer);""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
