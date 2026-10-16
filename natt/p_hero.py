p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
rep("""  Object.values(shopPreviews).forEach(p=>{if(p.renderer)p.renderer.dispose()});
  shopPreviews={};""","""  QRStudio.rensa('butik');""")
a=s.index("  // Big 3D preview of equipped hero")
b=s.index("// ========================================================\n// REDEEM CODES")
new="""  // Big 3D preview of equipped hero — och miniatyrerna — ritas av den delade
  // QRStudio-renderaren (förut: en egen WebGL-kontext per bild, aldrig stoppad).
  QRStudio.rensa('hjalte');
  const container=document.getElementById('hero-preview-3d');
  QRStudio.add(container,_qrFigur(equipped),{grupp:'hjalte',bg:0x0a0e14,cam:[0,1.5,5],mal:[0,1,0],fov:45,gunga:false,snurr:.012,etikett:names[equipped]||'Hero'});

  // Costume thumbnails
  const row=document.getElementById('hero-costume-row');row.innerHTML='';
  const allHeroCostumes=Object.entries(COSTUMES).map(([id,c])=>({id,name:c.name}));
  allHeroCostumes.forEach(c=>{
    const isOwned=owned.includes(c.id)||COSTUMES[c.id].price===0;const isActive=equipped===c.id;
    const item=document.createElement('div');
    item.className='hero-costume-item'+(isActive?' active':'')+((!isOwned)?' locked':'');
    item.tabIndex=0;item.setAttribute('role','button');item.setAttribute('aria-label',c.name+(isActive?' (equipped)':isOwned?'':' (locked)'));
    const th=document.createElement('div');th.className='hero-costume-thumb';th.id='hero-thumb-'+c.id;
    const lb=document.createElement('div');lb.className='hero-costume-label';lb.textContent=c.name;
    item.appendChild(th);item.appendChild(lb);
    if(isOwned&&!isActive){item.onclick=()=>{CoinBank.equip(c.id);refreshHero()}}
    else if(!isOwned){item.onclick=()=>showScreen('shop')}
    item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();item.click()}});
    row.appendChild(item);
    setTimeout(()=>{
      const tc=document.getElementById('hero-thumb-'+c.id);if(!tc)return;
      QRStudio.add(tc,_qrFigur(c.id),{grupp:'hjalte',bg:0x161b22,cam:[0,1.4,3.5],mal:[0,1,0],gunga:false,snurr:.02,gra:!isOwned,etikett:c.name});
    },50);
  });
}

"""
s=s[:a]+new+s[b:]
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
