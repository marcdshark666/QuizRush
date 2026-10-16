p='natt/ux-prov.js'
s=open(p,encoding='utf8').read()
a="    ok('Inga konsolfel', c.fel.length === 0, c.fel.slice(0, 3).join(' | '));"
b="""    // Granskningens 🟠1–3: paus under nedräkningen, ingen omstart efter slut, en rAF-kedja.
    await c.utvardera("document.getElementById('new-btn').click()");await q.sov(500);
    await c.utvardera("launchGame(demoFragor('jungle'))");await q.sov(400);
    await c.utvardera("document.getElementById('qr-paus-knapp').click()");
    await q.sov(4500);
    ok('Ingen timer under pausad nedräkning', await c.utvardera("!curGame.timer&&!curGame._timerKord&&curGame.left===curGame.total"));
    await c.utvardera("document.getElementById('qr-paus').click()");
    await q.sov(6000);
    const l1 = await c.utvardera("curGame.left");await q.sov(3000);const l2 = await c.utvardera("curGame.left");
    ok('Klockan går 1 s/s efter nedräkningen', l1 - l2 >= 2 && l1 - l2 <= 4, `${l1} → ${l2}`);
    await c.utvardera("document.getElementById('qr-paus-knapp').click();document.getElementById('qr-paus-knapp').click()");
    await q.sov(300);
    ok('Snabb paus→fortsätt ger en rAF-kedja', await c.utvardera("(()=>{const e=curGame.engine;let n=0;const o=e.renderer.render.bind(e.renderer);e.renderer.render=(a,b)=>{n++;o(a,b)};return new Promise(r=>{let f=0;const t=()=>{if(++f<30)requestAnimationFrame(t);else{e.renderer.render=o;r(n<=32)}};requestAnimationFrame(t)})})()"));
    await c.utvardera("curGame.engine.pause();curGame._end(false)");await q.sov(1500);
    await c.utvardera("document.dispatchEvent(new Event('visibilitychange'))");await q.sov(500);
    ok('Motorn startar inte om efter slut', await c.utvardera("!curGame.engine.running"));
    // 🟠5: PDF-läsningen med isEvalSupported:false
    const txt = await c.utvardera("(async()=>{for(let i=0;i<40&&typeof pdfjsLib==='undefined';i++)await new Promise(r=>setTimeout(r,250));const b=await (await fetch('natt/prov.pdf')).blob();return await extractPDF(new File([b],'prov.pdf'),()=>{})})()");
    ok('PDF läses (isEvalSupported:false)', /Quiz Rush PDF prov/.test(txt || ''), String(txt).slice(0, 60));
    ok('Credits i inställningarna', await c.utvardera("/Poly by Google/.test(document.querySelector('.qr-kred').textContent)&&/J-Toastie/.test(document.querySelector('.qr-kred').textContent)"));
    ok('Inga konsolfel', c.fel.length === 0, c.fel.slice(0, 3).join(' | '));"""
assert s.count(a)==1
s=s.replace(a,b)
open(p,'w',encoding='utf8').write(s)
print('ok')
