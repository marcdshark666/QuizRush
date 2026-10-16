p='index.html'
s=open(p,encoding='utf8',newline='').read()
a=s.index('  _startAmbient(ctx,master){');b=s.index('  // ── SFX PLAYER')
seg=s[a:b]
for name in ['bubbleTick','birdTick','hornTick']:
    old="const %s=()=>{\n        if(!this.running)return;"%name
    assert seg.count(old)==1,name
    seg=seg.replace(old,"const %s=()=>{\n        if(this._dead)return;if(!this.running){setTimeout(%s,800);return}"%(name,name))
seg=seg.replace("src.connect(filt);filt.connect(g);g.connect(master);src.start();","src.connect(filt);filt.connect(g);g.connect(master);src.start();(this._ljudKallor||(this._ljudKallor=[])).push(src);")
n=seg.count("lfo.start();")+seg.count("lfo2.start();")
seg=seg.replace("lfo.start();","lfo.start();this._ljudKallor.push(lfo);").replace("lfo2.start();","lfo2.start();this._ljudKallor.push(lfo2);")
print('lfo',n)
s=s[:a]+seg+s[b:]
old="""    if(this.audioCtx)try{this.audioCtx.close()}catch(e){}"""
assert s.count(old)==1
s=s.replace(old,"""    // Ljudet: den delade kontexten (window._sharedAudioCtx) får INTE stängas — då
    // blev nästa runda (RUN AGAIN) helt tyst. Stoppa i stället rundans egna
    // källor och koppla loss bussen; en egen kontext stängs som förut.
    this._dead=true;clearTimeout(this._seqTimer);
    for(const k of (this._ljudKallor||[])){try{k.stop()}catch(e){}try{k.disconnect()}catch(e){}}
    this._ljudKallor=[];
    try{if(this._masterGain)this._masterGain.disconnect()}catch(e){}
    try{if(this._musicGain)this._musicGain.disconnect()}catch(e){}
    try{if(this._comp)this._comp.disconnect()}catch(e){}
    if(this.audioCtx&&this.audioCtx!==window._sharedAudioCtx)try{this.audioCtx.close()}catch(e){}
    if(this.audioCtx&&this.audioCtx===window._sharedAudioCtx&&this.audioCtx.state==='suspended')try{this.audioCtx.resume()}catch(e){}""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
