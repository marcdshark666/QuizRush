p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""        <button type="button" id="qr-intro-igen" class="big-btn secondary" style="min-height:44px;font-size:13px">❔ HOW TO PLAY</button>
      </div>""","""        <button type="button" id="qr-intro-igen" class="big-btn secondary" style="min-height:44px;font-size:13px">❔ HOW TO PLAY</button>
        <details class="qr-kred">
          <summary>📜 Credits &amp; licences</summary>
          <p>3D models: "Black bear", "Orca" and "Cobra" by <b>Poly by Google</b>; "Male Officer" and "Female Officer" by <b>J-Toastie</b> —
          licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a> (via poly.pizza).
          The bear is recoloured white to depict a polar bear.
          Shark by <b>Quaternius</b> (CC0). Flamingo, Parrot and Stork from the <b>three.js</b> examples (MIT).
          The dragon, the hospital and its runaway bed are made in code for this game.
          Full list: <a href="models/CREDITS.md" target="_blank" rel="noopener">models/CREDITS.md</a>.
          Music and sound effects are synthesized live in your browser.</p>
        </details>
      </div>""")
rep(""".qr-inst .qr-vaxla button[aria-pressed=true]""",""".qr-kred{font-size:12px;color:var(--text-dim)}
.qr-kred summary{cursor:pointer;font-weight:800;font-size:13px;color:var(--text);min-height:32px;display:flex;align-items:center}
.qr-kred p{margin:6px 0 0;line-height:1.45}
.qr-kred a{color:var(--oasis-glow)}
.qr-inst .qr-vaxla button[aria-pressed=true]""")
rep("""    // Svep uppåt på spelplanen = hopp""","""    // iOS: ett samtal eller appbyte lämnar ljudkontexten "interrupted" (eller
    // "suspended"). Nästa tryck i spelet väcker den igen — det kräver en gest.
    const vacka=()=>{try{const g=curGame,e=g&&g.engine,c=e&&e.audioCtx;if(c&&e.running&&c.state!=='running'&&c.state!=='closed')c.resume()}catch(err){}};
    document.addEventListener('touchend',vacka,{passive:true});document.addEventListener('click',vacka);
    // Svep uppåt på spelplanen = hopp""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
