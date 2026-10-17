p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)

CSS = """#qr-selftest{display:none}
/* ── NATT 2026-10-16: UX ──────────────────────────────────────────────── */
/* Sidokontrollerna: paus och ljud (stora tryckytor, 44 px) + streak-raden
   flyttad hit från toppen där den låg som ett spöke bakom frågerutan. */
#qr-sido{position:absolute;right:8px;top:30%;z-index:22;display:flex;flex-direction:column;gap:10px;pointer-events:auto}
#qr-sido button{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.55);
  backdrop-filter:blur(10px);color:#fff;font-size:19px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
#qr-sido button:active{transform:scale(.92)}
#streak-hud{top:calc(30% + 112px);right:8px;left:auto;transform:none;flex-direction:column;padding:10px 8px;gap:6px}
#streak-label{writing-mode:vertical-rl;margin:4px 0 0;letter-spacing:2px}
#boost-qleft{top:calc(30% + 112px);right:64px;left:auto;transform:none}
#game-screen:has(#q-strip:not(.hidden)) #hud-world-badge{opacity:0;transition:opacity .3s}
/* Större text (inställning) */
.qr-stor .q-strip .q-text{font-size:18px;line-height:1.35}
.qr-stor .q-opt .ot{font-size:16px}
.qr-stor .q-opt{min-height:52px}
/* Inställningskortet */
.qr-inst{display:grid;gap:10px;margin-top:8px}
.qr-inst label{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--text)}
.qr-inst label span{min-width:74px}
.qr-inst input[type=range]{flex:1;accent-color:var(--relic-glow);height:28px}
.qr-inst .qr-vaxla{display:flex;gap:8px;flex-wrap:wrap}
.qr-inst .qr-vaxla button{flex:1;min-height:44px;border-radius:12px;border:2px solid rgba(255,255,255,.1);background:var(--bg-card-lo);color:var(--text);font-weight:800;font-size:13px;cursor:pointer}
.qr-inst .qr-vaxla button[aria-pressed=true]{border-color:var(--relic-glow);color:var(--relic-glow)}
/* Introduktionen första gången */
.qr-intro{position:fixed;inset:0;z-index:9997;display:flex;align-items:center;justify-content:center;background:rgba(4,8,12,.86);backdrop-filter:blur(4px);padding:16px}
.qr-intro .kort{max-width:420px;width:100%;background:var(--bg-card);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:22px 20px;color:var(--text);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.qr-intro h2{font-family:'Plus Jakarta Sans',sans-serif;font-size:22px;font-weight:800;margin:0 0 12px;letter-spacing:.02em}
.qr-intro ol{margin:0 0 16px;padding:0;list-style:none;display:grid;gap:10px}
.qr-intro li{display:flex;gap:12px;align-items:flex-start;font-size:14px;line-height:1.4;color:var(--text-dim)}
.qr-intro li b{color:var(--text)}
.qr-intro li i{font-style:normal;font-size:22px;flex-shrink:0;width:30px;text-align:center}
.qr-intro .tangenter{font-size:12px;color:var(--text-dim);margin:-6px 0 14px}
.qr-intro button{width:100%;min-height:48px;border-radius:14px;border:0;background:linear-gradient(135deg,#ff9e16,#ff6a00);color:#1a0d00;font-weight:900;font-size:16px;letter-spacing:.06em;cursor:pointer}
"""
rep("#qr-selftest{display:none}\n", CSS)

CARD = """    <div class="upload-card" style="background:var(--bg-card)" id="qr-inst-kort">
      <div class="card-header"><div class="card-icon" style="background:rgba(255,158,22,0.12)">⚙️</div><span class="pill-badge cyan">SETTINGS</span></div>
      <h3>SOUND &amp; DISPLAY</h3>
      <div class="qr-inst">
        <label for="qr-musik"><span>🎵 Music</span><input type="range" id="qr-musik" min="0" max="100" step="5" aria-label="Music volume"></label>
        <label for="qr-effekt"><span>🔔 Effects</span><input type="range" id="qr-effekt" min="0" max="100" step="5" aria-label="Sound effects volume"></label>
        <div class="qr-vaxla">
          <button type="button" id="qr-tyst-knapp" aria-pressed="false">🔇 Mute all</button>
          <button type="button" id="qr-stor-knapp" aria-pressed="false">🔠 Large text</button>
          <button type="button" id="qr-lugn-knapp" aria-pressed="false">🧘 Calm motion</button>
        </div>
        <button type="button" id="qr-intro-igen" class="big-btn secondary" style="min-height:44px;font-size:13px">❔ HOW TO PLAY</button>
      </div>
    </div>

    <div class="demo-divider">NO CONTENT? TRY DEMO</div>"""
rep("""    <div class="demo-divider">NO CONTENT? TRY DEMO</div>""", CARD)

# HUD-knappar i spelet
rep("""  <!-- Guitar Hero Streak + Fever -->""","""  <div id="qr-sido">
    <button type="button" id="qr-paus-knapp" aria-label="Pause">⏸</button>
    <button type="button" id="qr-ljud-knapp" data-qr-ljud aria-label="Sound on — tap to mute" aria-pressed="false">🔊</button>
  </div>
  <!-- Guitar Hero Streak + Fever -->""")

# Butikens bottenmeny saknade klick på RANKS/HERO
rep("""    <div class="nav-item active"><span class="nav-icon">🛍</span>SHOP</div>
    <div class="nav-item"><span class="nav-icon">📊</span>RANKS</div>
    <div class="nav-item"><span class="nav-icon">👤</span>HERO</div>""","""    <div class="nav-item active"><span class="nav-icon">🛍</span>SHOP</div>
    <div class="nav-item" onclick="showScreen('ranks')"><span class="nav-icon">📊</span>RANKS</div>
    <div class="nav-item" onclick="showScreen('hero')"><span class="nav-icon">👤</span>HERO</div>""")

# Skakning i 3D släcks vid «minska rörelse»
rep("""    if(this.shake>0){""","""    if(this.shake>0&&document.body.classList.contains('qr-lugn'))this.shake=0;
    if(this.shake>0){""")

# Paus: manuell paus ska inte återupptas av sig själv när fliken syns
rep("""        r.innerHTML='<div><b>Paused</b><p>Tab in the background. Press Esc or come back to continue.</p></div>';""","""        r.innerHTML='<div><b>⏸ Paused</b><p>Tap anywhere, press Esc or P to continue.</p></div>';
        r.setAttribute('role','dialog');r.setAttribute('aria-label','Paused');""")
rep("""  function vaxlaPaus(){pausad?fortsatt():pausa()}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pausa();
    else if(pausad&&!document.getElementById('qr-paus-manuell'))fortsatt();
  });""","""  let manuell=false;
  function vaxlaPaus(){if(pausad){manuell=false;fortsatt()}else{pausa();manuell=pausad}}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(!pausad){pausa();manuell=false}}
    else if(pausad&&!manuell)fortsatt();
  });""")

JS = """  // ---------------------------------------------------------------- 12. natt 2026-10-16: UX
  // Paus- och ljudknapp i spelet (förut gick paus bara med Esc — inte på mobilen),
  // inställningar för musik/effekter/tyst/stor text/lugn rörelse, svep uppåt för
  // att hoppa, och en introduktion första gången.
  const VY='quizrush_vy';
  function vyLas(){const v=LS.get(VY,{});return (v&&typeof v==='object')?v:{}}
  function vyTillampa(){
    const v=vyLas();
    document.body.classList.toggle('qr-stor',!!v.stor);
    document.body.classList.toggle('qr-lugn',!!v.lugn||lugnLage);
    const sb=document.getElementById('qr-stor-knapp');if(sb)sb.setAttribute('aria-pressed',String(!!v.stor));
    const lb=document.getElementById('qr-lugn-knapp');if(lb)lb.setAttribute('aria-pressed',String(!!v.lugn));
  }
  try{
    const pk=document.getElementById('qr-paus-knapp');
    if(pk)pk.addEventListener('click',(e)=>{e.stopPropagation();vaxlaPaus()});
    const lk=document.getElementById('qr-ljud-knapp');
    if(lk)lk.addEventListener('click',(e)=>{e.stopPropagation();QRLjud.satt('tyst',!QRLjud.tyst())});
    const v=QRLjud._las();
    const mu=document.getElementById('qr-musik'),ef=document.getElementById('qr-effekt');
    if(mu){mu.value=Math.round((+v.musik)*100);mu.addEventListener('input',()=>QRLjud.satt('musik',mu.value/100))}
    if(ef){ef.value=Math.round((+v.effekter)*100);ef.addEventListener('input',()=>QRLjud.satt('effekter',ef.value/100))}
    const tk=document.getElementById('qr-tyst-knapp');
    if(tk){const upd=()=>{tk.setAttribute('aria-pressed',String(QRLjud.tyst()));tk.textContent=QRLjud.tyst()?'🔊 Sound on':'🔇 Mute all'};upd();
      tk.addEventListener('click',()=>{QRLjud.satt('tyst',!QRLjud.tyst());upd()})}
    QRLjud.satt('tyst',QRLjud.tyst());   // ritar knapparnas ikon
    const sb=document.getElementById('qr-stor-knapp');
    if(sb)sb.addEventListener('click',()=>{const x=vyLas();x.stor=!x.stor;LS.set(VY,x);vyTillampa()});
    const lb=document.getElementById('qr-lugn-knapp');
    if(lb)lb.addEventListener('click',()=>{const x=vyLas();x.lugn=!x.lugn;LS.set(VY,x);vyTillampa()});
    vyTillampa();
    // Svep uppåt på spelplanen = hopp (hoppen sker annars automatiskt vid hinder).
    const yta=document.getElementById('game-canvas-container');
    let sy=null,st=0;
    if(yta){
      yta.addEventListener('touchstart',(e)=>{const t=e.changedTouches[0];sy=t.clientY;st=performance.now()},{passive:true});
      yta.addEventListener('touchend',(e)=>{const t=e.changedTouches[0];if(sy!=null&&sy-t.clientY>40&&performance.now()-st<600){const g=curGame;if(g&&g.engine&&g.engine._triggerJump)g.engine._triggerJump()}sy=null},{passive:true});
    }
  }catch(e){visaFel('Inställningar: '+e.message)}

  const INTRO='quizrush_intro';
  function visaIntro(klar){
    if(document.getElementById('qr-intro'))return;
    const r=document.createElement('div');r.id='qr-intro';r.className='qr-intro';r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-labelledby','qr-intro-rubrik');
    r.innerHTML='<div class="kort"><h2 id="qr-intro-rubrik">🏃 How to play</h2><ol>'
      +'<li><i>❓</i><span><b>Answer the questions</b> at the bottom while you run — tap an answer or press 1–4.</span></li>'
      +'<li><i>✅</i><span><b>Right answer</b> pushes the chaser back and earns coins. <b>Wrong</b> costs a heart and lets it close in.</span></li>'
      +'<li><i>⚡</i><span><b>5 in a row = FEVER</b>: five points per answer and a big push.</span></li>'
      +'<li><i>🦘</i><span>Jumps happen by themselves — swipe up (or Space) to jump yourself.</span></li>'
      +'<li><i>⏸</i><span>Pause and sound are on the right edge. Missed questions come back later in <b>Practice missed</b>.</span></li>'
      +'</ol><p class="tangenter">Keyboard: 1–4 or A–D answer · Space jump · Esc/P pause</p><button type="button" id="qr-intro-ok">LET\\'S RUN ▶</button></div>';
    document.body.appendChild(r);
    const ok=r.querySelector('#qr-intro-ok');
    const stang=()=>{LS.set(INTRO,1);r.remove();if(klar)klar()};
    ok.addEventListener('click',stang);
    r.addEventListener('keydown',(e)=>{if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();stang()}});
    setTimeout(()=>{try{ok.focus()}catch(e){}},30);
  }
  try{
    const ig=document.getElementById('qr-intro-igen');if(ig)ig.addEventListener('click',()=>visaIntro(null));
    const _launch=launchGame;
    launchGame=function(q){
      if(!LS.get(INTRO,0)&&!P.get('demo')&&!P.get('selftest')&&!P.get('bench')){visaIntro(()=>_launch(q));return}
      return _launch(q);
    };
  }catch(e){visaFel('Intro: '+e.message)}

  // Rekordraden i HUD:en ritas bara om elementet finns (det läggs till i markupen)."""
rep("""  // Rekordraden i HUD:en ritas bara om elementet finns (det läggs till i markupen).""", JS)
# service worker ska inte registreras i bänken heller
rep("""if('serviceWorker' in navigator&&location.protocol!=='file:'&&!P.get('selftest')){""","""if('serviceWorker' in navigator&&location.protocol!=='file:'&&!P.get('selftest')&&!P.get('bench')){""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
