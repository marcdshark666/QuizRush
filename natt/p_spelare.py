p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("    this._player();this._enemy(wc);this._animals();this._particles();this._startMusic();",
    "    this._player();this._spelarFx();this._enemy(wc);this._animals();this._particles();this._startMusic();")
rep("  stumble(){this.stumbling=true;this.stumbleTimer=1.5}",
    "  stumble(){this.stumbling=true;this.stumbleTimer=1.5;this._traffT=.45;this._gnistor(0xff4060)}")
rep("  boost(){this.speedBoost=true;this.speedTimer=1.5}",
    "  boost(){this.speedBoost=true;this.speedTimer=1.5;this._gnistor(this.fever?0x66eeff:0xffd84a)}")
rep("""    this.boostActive=true;this.boostQuestionsLeft=5;""","""    this.boostActive=true;this.boostQuestionsLeft=5;if(this.engine)this.engine.fever=true;""")
s=s.replace("""    this.boostActive=false;this.boostQuestionsLeft=0;""","""    this.boostActive=false;this.boostQuestionsLeft=0;if(this.engine)this.engine.fever=false;""")
rep("""    // Player light
""","""    this._spelarFxSteg(t,dt);
    // Player light
""")
rep("""  // === GAME ACTIONS ===""","""  // ── LÖPARENS EFFEKTER (natt 2026-10-16) ─────────────────────────────────
  // Kontaktskugga under fötterna (läser i de mörka världarna), röd blixt vid
  // träff, cyan puls under Fever och en gnistskur vid rätt svar.
  _spelarFx(){
    if(!this.player)return;
    this._spelarMat=[];
    const sedda=new Set();
    this.player.traverse(o=>{if(!o.isMesh||!o.material)return;
      [].concat(o.material).forEach(m=>{if(!m.emissive||sedda.has(m))return;sedda.add(m);this._spelarMat.push({m,e:m.emissive.clone(),i:m.emissiveIntensity})})});
    const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');
    const gr=c.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);
    const blob=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
    blob.rotation.x=-Math.PI/2;blob.position.set(this.player.position.x,.03,this.player.position.z);blob.renderOrder=1;
    this.scene.add(blob);this._blob=blob;
    const N=48,pos=new Float32Array(N*3);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    this._gnist={pts:new THREE.Points(geo,new THREE.PointsMaterial({color:0xffd84a,size:.12,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})),v:new Float32Array(N*3),t:0};
    this._gnist.pts.frustumCulled=false;this.scene.add(this._gnist.pts);
  }
  _gnistor(farg){
    const G=this._gnist;if(!G||!this.player)return;
    if(document.body.classList.contains('qr-lugn'))return;   // minska rörelse
    G.pts.material.color.setHex(farg);G.t=.7;
    const p=G.pts.geometry.attributes.position.array,pl=this.player.position;
    for(let i=0;i<p.length;i+=3){p[i]=pl.x;p[i+1]=pl.y+1.1;p[i+2]=pl.z;const a=Math.random()*6.283,u=Math.random()*2-1,r=1.6+Math.random()*2.2;G.v[i]=Math.cos(a)*Math.sqrt(1-u*u)*r;G.v[i+1]=Math.abs(u)*r+.6;G.v[i+2]=Math.sin(a)*Math.sqrt(1-u*u)*r}
  }
  _spelarFxSteg(t,dt){
    if(this._blob&&this.player){const h=this.player.position.y;this._blob.position.x=this.player.position.x;this._blob.scale.setScalar(Math.max(.4,1-h*.25));this._blob.material.opacity=Math.max(.15,1-h*.35)}
    const G=this._gnist;
    if(G&&G.t>0){G.t-=dt;const p=G.pts.geometry.attributes.position.array;
      for(let i=0;i<p.length;i+=3){p[i]+=G.v[i]*dt;p[i+1]+=G.v[i+1]*dt;p[i+2]+=G.v[i+2]*dt;G.v[i+1]-=4*dt}
      G.pts.geometry.attributes.position.needsUpdate=true;G.pts.material.opacity=Math.max(0,G.t/.7)}
    if(!this._spelarMat)return;
    this._traffT=Math.max(0,(this._traffT||0)-dt);
    let r=0,g=0,b=0,k=0;
    if(this._traffT>0){k=this._traffT/.45*(.6+.4*Math.sin(t*40));r=1;g=.12;b=.2}
    else if(this.fever){k=.35+.25*Math.sin(t*8);r=.25;g=.85;b=1}
    for(const x of this._spelarMat){
      if(k>0){x.m.emissive.setRGB(r,g,b);x.m.emissiveIntensity=k}
      else if(x.m.emissiveIntensity!==x.i||!x.m.emissive.equals(x.e)){x.m.emissive.copy(x.e);x.m.emissiveIntensity=x.i}
    }
  }
  // === GAME ACTIONS ===""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
