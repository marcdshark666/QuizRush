p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""          const h=3+Math.random()*6;
          const bld=new THREE.Mesh(new THREE.BoxGeometry(2+Math.random()*1.5,h,1.5+Math.random()*2),new THREE.MeshStandardMaterial({color:[0x2a2a3a,0x3a3a4a,0x1a1a2a,0x303040][Math.floor(Math.random()*4)],roughness:.7}));
          bld.position.set(s*(4+Math.random()*2),h/2,z+Math.random()*6);this.scene.add(bld);this.scrollObjects.push({mesh:bld,baseZ:bld.position.z});
          // Windows
          for(let wi=0;wi<3;wi++){for(let wj=0;wj<2;wj++){
            const win=new THREE.Mesh(new THREE.PlaneGeometry(.2,.25),new THREE.MeshBasicMaterial({color:Math.random()>.4?0xffff88:0x222244}));
            win.position.set(s*(4+Math.random()*2)-.15+wj*.45,1+wi*0.8,z+Math.random()*6-0.76);this.scene.add(win);self.scrollObjects.push({mesh:win,baseZ:win.position.z});
          }}""","""          // Natt 2026-10-16: fasaderna får fönster i en delad nattextur (tända,
          // släckta och tv-blå rutor) i stället för lösa fönsterplan som hamnade
          // utanför husen. UV skalas med husets mått så rutorna håller storleken.
          const h=3+Math.random()*7,bw=2+Math.random()*1.5,bd=1.5+Math.random()*2;
          const geo=new THREE.BoxGeometry(bw,h,bd);
          const uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*Math.max(bw,bd)/1.6,uv.getY(k)*h/2.2);
          const bld=new THREE.Mesh(geo,this._fasadMat(Math.floor(Math.random()*3)));
          bld.position.set(s*(4.2+Math.random()*2),h/2,z+Math.random()*6);this.scene.add(bld);this.scrollObjects.push({mesh:bld,baseZ:bld.position.z});
          // Takkant och ibland en neonskylt mot gatan
          if(Math.random()<.35){const ns=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,1.4),new THREE.MeshBasicMaterial({color:[0xff3d9a,0x3dd6ff,0xffd23d,0x7dff6a][Math.floor(Math.random()*4)]}));
            ns.position.set(bld.position.x-s*(bw/2+.04),2.2+Math.random()*1.5,bld.position.z);this.scene.add(ns);this.scrollObjects.push({mesh:ns,baseZ:ns.position.z})}""")
rep("""  _buildSnoboll(){""","""  _fasadMat(variant){
    const cache=this._fasader||(this._fasader=[]);
    if(cache[variant])return cache[variant];
    const cv=document.createElement('canvas');cv.width=64;cv.height=64;const c=cv.getContext('2d');
    c.fillStyle=['#2a2d44','#3a3550','#232838'][variant];c.fillRect(0,0,64,64);
    for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      const r=Math.random();c.fillStyle=r<.45?'#ffd77a':r<.55?'#7fb8ff':'#141826';
      c.fillRect(6+x*32,8+y*32,20,18);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(6+x*32,24+y*32,20,2);
    }
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.magFilter=THREE.NearestFilter;
    cache[variant]=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.55,roughness:.8});
    return cache[variant];
  }
  _buildSnoboll(){""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
