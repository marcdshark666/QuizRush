p='index.html'
s=open(p,encoding='utf8',newline='').read()
a="""      // Öppna mellan 14 och 6 enheter framför löparen; stäng igen bakom kameran.
      const k=Math.max(0,Math.min(1,(pz+14)/8));const v=k*k*(3-2*k)*1.45;
      for(const b of blad)b.piv.rotation.y=b.s*v;
      if(k>.05&&!oppnat){oppnat=true;this._playSound('dorr')}
      if(pz<-30)oppnat=false;"""
assert s.count(a)==1
s=s.replace(a,"""      // Världen glider bort från kameran (−z). Dörren kommer in bakom kameran,
      // står öppen när löparen (z≈4,5) passerar och slår igen framför hen när den
      // glider vidare — ljudet hörs när den slår igen (granskning 2026-10-17, 🟡6).
      const k=Math.max(0,Math.min(1,(pz+3)/6));const v=k*k*(3-2*k)*1.45;
      for(const b of blad)b.piv.rotation.y=b.s*v;
      if(k<.6&&k>0&&!oppnat){oppnat=true;this._playSound('dorr')}
      if(pz>8)oppnat=false;""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
