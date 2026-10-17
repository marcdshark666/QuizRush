p='index.html'
s=open(p,encoding='utf8',newline='').read()
old="      const ctx=new(window.AudioContext||window.webkitAudioContext)();"
assert s.count(old)==2
s=s.replace(old,"""      // Den delade kontexten — förut skapades en NY AudioContext per fever (läcka, Chrome-tak ~6).
      const ctx=(this.engine&&this.engine.audioCtx&&this.engine.audioCtx.state!=='closed')?this.engine.audioCtx:window._sharedAudioCtx;if(!ctx||ctx.state==='closed')return;
      const ut=(this.engine&&this.engine._masterGain)||ctx.destination;""")
a=s.index('  _playFeverSound(){');b=s.index('  _end(won){')
seg=s[a:b].replace('g.connect(ctx.destination)','g.connect(ut)').replace('bg.connect(ctx.destination)','bg.connect(ut)')
s=s[:a]+seg+s[b:]
open(p,'w',encoding='utf8',newline='').write(s)
print(seg.count('connect(ut)'))
