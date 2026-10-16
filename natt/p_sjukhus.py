p='index.html'
s=open(p,encoding='utf8',newline='').read()
mod=open('natt/sjukhus.txt',encoding='utf8').read()
mod=mod.replace("    const hang=new THREE.Mesh(GC.box,GC.ram);hang.scale.set(.03,.5,.03);hang.position.set(0,.65/.6,0);\n","")
mod=mod.replace("  const L=-1;  // vänster vägg (x≈-5.2) — där står skåp, monitorer och stolar\n","  // Vänster vägg (x≈-5.2): skåp, monitorer, stolar. Höger sida är glas mot natten.\n")
mod=mod.replace("    // Glassidan: ibland en hiss vid bröstningen — nej, hissen står på vänster vägg längre fram.\n","")
mod=mod.replace("""  g.scale.setScalar(1.25);
  // Sängens fotände (gaveln med skylten) ska peka mot löparen: vänd hela gruppen.
  const ytter=new THREE.Group();g.rotation.y=Math.PI;ytter.add(g);""","""  g.scale.setScalar(1.25);
  // Fotänden pekar mot löparen (+z); teamet skjuter på från huvudänden (−z).
  const ytter=new THREE.Group();ytter.add(g);""")
mod=mod.replace("// Inget djurliv i korridoren — men två små pappersflygplan? Nej: lugnt. Dammet i luften räcker.\n","// Inget djurliv i korridoren — dammet i luften (partiklarna) räcker.\n")
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
marker="// ========================================================\n// QUIZ GAME"
rep(marker,mod+"\n"+marker)
rep("""    // World-specific decoration
    if(this.worldId!=='jungle')return this._spawnChunkWorld(startZ,wc);""","""    // World-specific decoration
    if(this.worldId==='hospital')return this._spawnSjukhus(startZ);
    if(this.worldId!=='jungle')return this._spawnChunkWorld(startZ,wc);""")
rep("""    else if(et==='drake')eg=this._buildDrakeEnemy();
    else{this._boulder();return}""","""    else if(et==='drake')eg=this._buildDrakeEnemy();
    else if(et==='bed')eg=this._buildBedEnemy();
    else{this._boulder();return}""")
rep("""      }else if(this.worldId==='dragon'){
        // Dragon circles, dives, breathes fire""","""      }else if(this.worldId==='hospital'){
        this._animSjukhusFiende(t,dt,df);
      }else if(this.worldId==='dragon'){
        // Dragon circles, dives, breathes fire""")
rep("""      // Bubble float (underwater)""","""      // Egna rörelser (sjukhusets dörrar, skyltar, vagnar, flimmer)
      if(obj.upd)obj.upd(obj,obj.mesh.position.z,t,dt);
      // Bubble float (underwater)""")
rep("""    const gTex=this._noiseTexture(wc.groundColor,2,46);
    const gMat=new THREE.MeshStandardMaterial({map:gTex,bumpMap:gTex,bumpScale:.08,roughness:.95});
    const pTex=this._noiseTexture(wc.pathColor,1.5,30);
    const pMat=new THREE.MeshStandardMaterial({map:pTex,bumpMap:pTex,bumpScale:.04,roughness:.88});""","""    const sjukhus=this.worldId==='hospital';
    const gTex=sjukhus?this._kakelTextur('#dfeae7','#b9cbc7',7,60):this._noiseTexture(wc.groundColor,2,46);
    const gMat=sjukhus?new THREE.MeshStandardMaterial({map:gTex,roughness:.32,metalness:.05}):new THREE.MeshStandardMaterial({map:gTex,bumpMap:gTex,bumpScale:.08,roughness:.95});
    const pTex=sjukhus?this._kakelTextur('#e9f2f1','#c3d5d2',2,60):this._noiseTexture(wc.pathColor,1.5,30);
    const pMat=sjukhus?new THREE.MeshStandardMaterial({map:pTex,roughness:.28,metalness:.05}):new THREE.MeshStandardMaterial({map:pTex,bumpMap:pTex,bumpScale:.04,roughness:.88});""")
rep("""      // Marktilen ar en enda kropp som scrollar""","""      if(sjukhus)this._sjukhusTile(grp,L);
      // Marktilen ar en enda kropp som scrollar""")
rep("""      this._mergeGroup(grp);
      grp.position.z=-i*L;""","""      this._mergeGroup(grp);
      // Väggar, tak och golvdetaljer kastar ingen skugga (taket hade annars
      // lagt hela sjukhusgolvet i mörker).
      grp.traverse(o=>{if(o.isMesh)o.userData.ingenSkugga=true});
      grp.position.z=-i*L;""")
rep("""      if(o.isMesh&&o.geometry&&o.geometry.type!=='PlaneGeometry'&&!(o.material&&o.material.transparent))o.castShadow=true;""","""      if(o.isMesh&&o.geometry&&o.geometry.type!=='PlaneGeometry'&&!(o.material&&o.material.transparent)&&!o.userData.ingenSkugga)o.castShadow=true;""")
rep("""const pColor={jungle:0xccddaa,underwater:0x80c8ff,city:0xddddff,snakepit:0xff6620,arctic:0xffffff,ocean:0x40aaff,dragon:0xff5500}""","""const pColor={jungle:0xccddaa,underwater:0x80c8ff,city:0xddddff,snakepit:0xff6620,arctic:0xffffff,ocean:0x40aaff,dragon:0xff5500,hospital:0xe8fbff}""")
rep("""const _wBadgeColors={jungle:'#75fd00',underwater:'#26e6ff',city:'#9090ff',snakepit:'#ff6600',arctic:'#80d0ff',ocean:'#4488ff',dragon:'#ff6600'}""","""const _wBadgeColors={jungle:'#75fd00',underwater:'#26e6ff',city:'#9090ff',snakepit:'#ff6600',arctic:'#80d0ff',ocean:'#4488ff',dragon:'#ff6600',hospital:'#5fe0c8'}""")
rep("""    sunColor:0xff3800,enemy:'drake'}
};""","""    sunColor:0xff3800,enemy:'drake'},
  hospital:{name:'Hospital',emoji:'🏥',price:0,desc:'Night shift! A runaway hospital bed and the Code Blue team are rolling right behind you.',
    bgColor:0x0a1426,fogColor:0xbcd6d8,fogDensity:.017,
    groundColor:0xdfeae7,pathColor:0xe9f2f1,
    ambientColor:0xe4f4f2,ambientIntensity:.95,
    sunColor:0xffffff,enemy:'bed',speed:6.4}
};""")
rep("""        <button class="diff-btn" data-world="dragon" onclick="setWorld('dragon')" id="world-btn-dragon">
          <span class="diff-icon">🐉</span><span class="diff-name">Dragon Lair</span><span class="diff-hearts">Drake</span>
        </button>""","""        <button class="diff-btn" data-world="dragon" onclick="setWorld('dragon')" id="world-btn-dragon">
          <span class="diff-icon">🐉</span><span class="diff-name">Dragon Lair</span><span class="diff-hearts">Drake</span>
        </button>
        <button class="diff-btn" data-world="hospital" onclick="setWorld('hospital')" id="world-btn-hospital">
          <span class="diff-icon">🏥</span><span class="diff-name">Hospital</span><span class="diff-hearts">Runaway Bed</span>
        </button>""")
rep("Seven arenas, seven monsters, seven soundtracks — all free. Pick your run.","Eight arenas, eight chasers, eight soundtracks — all free. Pick your run.")
rep(""".diff-btn[data-world="dragon"].active .diff-name{color:#ff4400}""",""".diff-btn[data-world="dragon"].active .diff-name{color:#ff4400}
.diff-btn[data-world="hospital"].active{border-color:#5fe0c8;background:rgba(95,224,200,.1);box-shadow:0 0 16px rgba(95,224,200,.22)}
.diff-btn[data-world="hospital"].active .diff-name{color:#5fe0c8}""")
rep("""#game-screen.world-dragon .game-hud{filter:hue-rotate(345deg) saturate(1.4)}""","""#game-screen.world-dragon .game-hud{filter:hue-rotate(345deg) saturate(1.4)}
#game-screen.world-hospital .game-hud{filter:hue-rotate(140deg) saturate(.85)}""")
rep("""#world-ambient-overlay.dragon{""","""#world-ambient-overlay.hospital{opacity:1;background:radial-gradient(ellipse at top,rgba(200,255,245,.10),transparent 55%),radial-gradient(ellipse at 80% 70%,rgba(60,140,255,.07),transparent 45%)}
#world-ambient-overlay.dragon{""")
rep("""lost:'The dragon\\'s flame caught you. Rise from the ashes!'}};""","""lost:'The dragon\\'s flame caught you. Rise from the ashes!'},hospital:{won:'You outran the runaway bed. Shift complete — great teamwork!',lost:'The runaway bed tucked you in. Study up and run the corridor again!'}};""")
rep("""ocean:'rgba(30,80,255,.18)',dragon:'rgba(255,60,0,.18)'}[id]""","""ocean:'rgba(30,80,255,.18)',dragon:'rgba(255,60,0,.18)',hospital:'rgba(95,224,200,.18)'}[id]""")
rep("""const _ALL_WORLDS=['underwater','city','snakepit','arctic','ocean','dragon'];""","""const _ALL_WORLDS=['underwater','city','snakepit','arctic','ocean','dragon','hospital'];""")
rep("""    this.worldSpeed=6;this.scrollPos=0;""","""    this.worldSpeed=(WORLDS[this.worldId]&&WORLDS[this.worldId].speed)||6;this.scrollPos=0;""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
