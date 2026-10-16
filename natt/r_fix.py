p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
# 🟠1 nedräkning respekterar paus, timern startar bara en gång
rep("""    const iv=setInterval(()=>{c--;if(c>0){""","""    // Granskning 2026-10-17 (🟠1): nedräkningen står still medan spelet är pausat,
    // och timern startas bara härifrån — aldrig av fortsätt() under nedräkningen.
    const pausad=()=>this.engine&&!this.engine.running&&!this._slut;
    const iv=setInterval(()=>{if(pausad())return;c--;if(c>0){""")
rep("""      setTimeout(()=>{ov.classList.add('hidden');n.style.color='';cb()},700);clearInterval(iv)}},900);""","""      const klar=()=>{if(this._slut)return;if(pausad()){setTimeout(klar,300);return}ov.classList.add('hidden');n.style.color='';this._timerKord=true;cb()};
      setTimeout(klar,700);clearInterval(iv)}},900);""")
rep("""  _startTimer(){
    this.timer=setInterval(()=>{""","""  _startTimer(){
    clearInterval(this.timer);   // aldrig två intervall samtidigt
    this.timer=setInterval(()=>{""")
# 🟠2 + 1 i fortsatt
rep("""  function fortsatt(){
    const g=curGame;if(!g||!g.engine||!pausad)return;""","""  function fortsatt(){
    const g=curGame;if(!g||!g.engine||!pausad)return;
    // Rundan tog slut medan fliken var gömd: släpp pausen men starta inte motorn igen (🟠2).
    if(g._slut){pausad=false;manuell=false;pausRuta(false);return}""")
rep("""    if(!g.timer&&g.left>0&&g._startTimer&&!g._slut)g._startTimer();""","""    if(g._timerKord&&!g.timer&&g.left>0&&g._startTimer&&!g._slut)g._startTimer();""")
# 🟠3 rAF-kedjan
rep("""    if(!this.running)return;requestAnimationFrame(()=>this._animate());""","""    if(!this.running)return;cancelAnimationFrame(this._raf);this._raf=requestAnimationFrame(()=>this._animate());""")
rep("""  pause(){
    if(!this.running)return;this.running=false;clearTimeout(this._seqTimer);""","""  pause(){
    if(!this.running)return;this.running=false;clearTimeout(this._seqTimer);cancelAnimationFrame(this._raf);""")
rep("""  destroy(){
    this.running=false;""","""  destroy(){
    this.running=false;cancelAnimationFrame(this._raf);""")
# 🟠5 pdf.js
rep("const pdf=await pdfjsLib.getDocument({data}).promise;","// isEvalSupported:false härdar mot CVE-2024-4367 (elak PDF kör kod) — granskning 2026-10-17.\n  const pdf=await pdfjsLib.getDocument({data,isEvalSupported:false}).promise;")
# 🟡 Spine
rep('"C) Humerus","D) Spine"]','"C) Humerus","D) Radius"]')
# 🟡 Code Blue -> Night Shift / Rapid Response
rep("c.fillStyle='#1d4fd8';c.fillRect(0,0,256,64);c.fillStyle='#fff';c.font='900 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('CODE BLUE',128,34);",
    "c.fillStyle='#1d4fd8';c.fillRect(0,0,256,64);c.fillStyle='#fff';c.font='900 38px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('NIGHT SHIFT',128,34);")
rep("and the Code Blue team are rolling right behind you.","and the night-shift porters are rolling right behind you.")
s=s.replace("Code Blue-teamet","nattskiftets bärare").replace("Code Blue-klockan","larmklockan").replace('"Code Blue"','"nattskift"').replace("Code Blue-\n","nattskiftets\n").replace("CODE BLUE","NIGHT SHIFT")
# 🟡 sjukhus: mörkare tak, lägre hemisfär
rep("tak=M(0xb9c9ca,.9);","tak=M(0x7d8c90,.9);")
rep("this.scene.add(new THREE.HemisphereLight(wc.bgColor,wc.groundColor,.55));","this.scene.add(new THREE.HemisphereLight(wc.bgColor,wc.groundColor,wc.hemi!=null?wc.hemi:.55));")
rep("sunIntensity:.42,exposure:.74,enemy:'bed'","sunIntensity:.42,exposure:.74,hemi:.28,enemy:'bed'")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok', s.count('Code Blue'))
