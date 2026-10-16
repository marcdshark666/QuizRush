p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""        leadP:'1...3.5.a.5.3.1.6...a.b.c.b.a.6.4...6.a.c.a.6.4.5...7.b.7.5.7.b.',delayTime:.16,delayFb:.25,delayWet:.12}""","""        leadP:'1...3.5.a.5.3.1.6...a.b.c.b.a.6.4...6.a.c.a.6.4.5...7.b.7.5.7.b.',delayTime:.16,delayFb:.25,delayWet:.12},
      // Sjukhuset: 118 bpm, lydiskt och luftigt — glockenspiel-lead, mjuka pianostötar,
      // och ett monitorpip i takt med ett lugnt hjärta (var halvtakt ≈ 59/min). När
      // sängen kommer närmare tätnar pipet och tempot stiger upp till 8 %.
      hospital:{bpm:118,root:64,scale:[0,2,4,6,7,9,11],lead:'bell',bass:'sine',chord:'triangle',tempoHot:.08,
        kick:'x.......x.......x.......x...x...',snare:'........x...............x.......',hat:'..x...x...x...x...x...x...x...x.',perc:'e.......e.......',
        bassP:'1-------5-------6-------4-------1-------5-------4-------5---7---',
        chords:[[1,3,5,7],[5,7,2],[6,1,3],[4,6,1,3]],chordP:'s.....s.....s...',
        leadP:'5.3.5.a.....6.5.3.5.6.a.b.a.....a.b.c.b.a.6.5.3.4.5.3.2.1.......',delayTime:.25,delayFb:.3,delayWet:.25,lowpass:5200}""")
rep("""      else if(pc==='s'&&q.bar%2===0){tone('sine',1760,1740,.9,.08,q.leadBus)} // sonar ping""","""      else if(pc==='s'&&q.bar%2===0){tone('sine',1760,1740,.9,.08,q.leadBus)} // sonar ping
      else if(pc==='e'){tone('sine',988,988,.07,.07+threat*.05)} // monitorpip""")
# extra pip när hotet är högt (hjärtat slår fortare)
rep("""    if(S.perc){const pc=c(S.perc);""","""    if(S.perc==='e.......e.......'&&threat>.55&&i%8===4)tone('sine',988,988,.06,.08);
    if(S.perc){const pc=c(S.perc);""")
rep("""    }else if(wid==='snakepit'){""","""    }else if(wid==='hospital'){
      // Ventilationens sus, monitorer som piper i rummen intill, en hissklocka
      // ibland och ett väggskåp som slår igen. Lågt — det är bakgrund.
      makeNoise('lowpass',230,.9,.035);
      const sjukTick=()=>{
        if(this._dead)return;if(!this.running){setTimeout(sjukTick,800);return}
        try{
          const n=ctx.currentTime,r=Math.random();
          const pip=(f,at,v)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.01);g.gain.exponentialRampToValueAtTime(.001,at+.16);o.connect(g);g.connect(master);o.start(at);o.stop(at+.2)};
          if(r<.45){pip(1320,n,.025);pip(1320,n+.42,.02)}                       // monitor i rummet intill
          else if(r<.62){pip(880,n,.05);pip(698,n+.32,.05)}                    // hissklocka
          else if(r<.75){const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.12),ctx.sampleRate),d=b.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=(Math.random()*2-1)*Math.pow(1-k/d.length,3);
            const src=ctx.createBufferSource();src.buffer=b;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g=ctx.createGain();g.gain.value=.12;src.connect(f);f.connect(g);g.connect(master);src.start(n)} // väggskåp
        }catch(e){}
        setTimeout(sjukTick,1600+Math.random()*2800);
      };sjukTick();
    }else if(wid==='snakepit'){""")
rep("""      }else{ // boulder: rock crack + rumble""","""      }else if(w==='hospital'){ // sängen: gnisslande hjul, skrammel och Code Blue-klockan
        tone('triangle',784,784,.22,.22*k,now);tone('triangle',622,622,.3,.22*k,now+.24);
        const f=noise(.5*k,'bandpass',2400,6,.12*k);f.frequency.setValueAtTime(2400,now);f.frequency.linearRampToValueAtTime(3100,now+.3);
        for(let j=0;j<4;j++)noise(.04,'highpass',3500,.7,.18*k,now+.05+j*.07);
      }else{ // boulder: rock crack + rumble""")
rep("""      if(type==='blip'){tone('sine',1320,1560,.07,.1);return}""","""      if(type==='blip'){tone('sine',1320,1560,.07,.1);return}
      if(type==='dorr'){noise(.32,'bandpass',700,.8,.16);tone('sine',95,62,.16,.22,now+.06);return} // svängdörr""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
