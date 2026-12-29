// Skarmbilder for grafikstegen: node natt/grafik/skarm.cjs <steg> <fore|efter> [varld,varld] [--live] [--niva hog|normal|lag]
const q = require('../../quizcli.js');
const path = require('path');
(async () => {
  const [steg, fas, v] = process.argv.slice(2);
  const varldar = (v && !v.startsWith('--') ? v : 'jungle,underwater,city').split(',');
  const live = process.argv.includes('--live');
  const i = process.argv.indexOf('--niva'); const niva = i > 0 ? process.argv[i + 1] : null;
  const server = live ? null : await q.serva(5231);
  const bas = live ? 'https://quiz-rush-game.vercel.app' : q.bas(server);
  try {
    for (const [n, w, h, mob] of [['mobil', 412, 915, true], ['dator', 1280, 800, false]]) {
      for (const varld of varldar) {
        const c = await q.cdpOppna({ w, h, dpr: 1, mobil: mob });
        try {
          const g = niva || (fas === 'fore' ? 'lag' : (mob ? 'normal' : 'hog'));
          await c.ga(`${bas}/index.html?demo=${varld}&dist=16&bench=1&grafik=${g}`);
          await q.sov(9000);
          const fil = path.join(__dirname, `steg-${steg}-${fas}-${varld}-${n}${live ? "-live" : ""}.png`);
          await c.foto(fil);
          console.log(fil, c.fel.length ? 'FEL ' + c.fel.slice(0, 2).join('|') : 'ok');
        } finally { await c.stang(); }
      }
    }
  } finally { if (server) q.stoppa(server); }
})();
