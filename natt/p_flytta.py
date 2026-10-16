p='index.html'
s=open(p,encoding='utf8',newline='').read()
a=s.index('    <div class="upload-card" style="background:var(--bg-card)" id="qr-inst-kort">')
b=s.index('    <div class="demo-divider">NO CONTENT? TRY DEMO</div>')
kort=s[a:b]
s=s[:a]+s[b:]
m='<button class="big-btn secondary" id="demo-btn">🎮 PLAY DEMO — JUNGLE</button>\n'
assert s.count(m)==1
s=s.replace(m,m+'\n'+kort.rstrip('\n')+'\n')
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
