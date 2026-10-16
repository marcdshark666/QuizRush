p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""    const cv=document.createElement('canvas');cv.width=64;cv.height=64;const c=cv.getContext('2d');
    c.fillStyle=['#2a2d44','#3a3550','#232838'][variant];c.fillRect(0,0,64,64);
    for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      const r=Math.random();c.fillStyle=r<.45?'#ffd77a':r<.55?'#7fb8ff':'#141826';
      c.fillRect(6+x*32,8+y*32,20,18);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(6+x*32,24+y*32,20,2);
    }""","""    const cv=document.createElement('canvas');cv.width=128;cv.height=128;const c=cv.getContext('2d');
    c.fillStyle=['#2a2d44','#3a3550','#232838'][variant];c.fillRect(0,0,128,128);
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){
      const r=Math.random();c.fillStyle=r<.38?'#ffd77a':r<.48?'#7fb8ff':r<.53?'#ff9a6a':'#141826';
      c.fillRect(6+x*32,8+y*32,20,18);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(6+x*32,24+y*32,20,2);
    }""")
rep("uv.setXY(k,uv.getX(k)*Math.max(bw,bd)/1.6,uv.getY(k)*h/2.2)","uv.setXY(k,uv.getX(k)*Math.max(bw,bd)/3.2,uv.getY(k)*h/4.4)")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
