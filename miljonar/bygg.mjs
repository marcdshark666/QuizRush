// Bygger frågebanken för Miljonärsläget (2026-12-26).
// In:  miljonar/raw/*.txt   rader: nivå|fråga|rätt|fel1|fel2|fel3
// Ut:  miljonar/d/meta.json  och  miljonar/d/L<nn>-<skärv>.json  (arrayer av [fråga, rätt, fel1, fel2, fel3, kategoriIndex])
// Körs:  node miljonar/bygg.mjs            (bygger)
//        node miljonar/bygg.mjs --prov     (bara kontroll, skriver inget)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HAR = path.dirname(fileURLToPath(import.meta.url));
const RAW = path.join(HAR, 'raw');
const UT = path.join(HAR, 'd');
const PROV = process.argv.includes('--prov');
const EXPORT = process.argv.includes('--exportera');   // skriver granskningsfiler i miljonar/granska/ (en bit per granskare)
const GRANSKA = path.join(HAR, 'granska');
// Frågor som en faktagranskning pekat ut: miljonar/borttagna.txt, en rad per id (fil:radnummer), # = kommentar
const BORTA = new Set(fs.existsSync(path.join(HAR, 'borttagna.txt')) ? fs.readFileSync(path.join(HAR, 'borttagna.txt'), 'utf8').split(/\r?\n/).map((x) => x.split('|')[0].trim()).filter((x) => x && !x.startsWith('#')) : []);
const NIVAER = 15;
const SKARVOR = 10;

const KATEGORIER = {
  geografi: 'Geografi', historia: 'Historia', naturvetenskap: 'Naturvetenskap', natur: 'Natur och djur',
  film: 'Film och TV', musik: 'Musik', litteratur: 'Litteratur och konst', sport: 'Sport och spel',
  vardag: 'Vardag och mat', samhalle: 'Samhälle', blandat: 'Blandat',
};
const katNamn = Object.keys(KATEGORIER);

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9åäö ]/g, ' ').replace(/\s+/g, ' ').trim();
// Deterministisk blandning så att samma indata ger samma skärvor.
function frö(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function blanda(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const filer = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter((f) => f.endsWith('.txt')).sort() : [];
const stat = { bortgranskade: 0, rader: 0, tom: 0, format: 0, nivå: 0, text: 0, dubblettSvar: 0, läcka: 0, dubblettFråga: 0, ok: 0 };
const problem = [];
const sedda = new Set();
const perNiva = Array.from({ length: NIVAER + 1 }, () => []);
const perKat = {};
const exportRader = [];

for (const fil of filer) {
  const kat = fil.replace(/-\d+\.txt$/, '').replace(/\.txt$/, '');
  if (!(kat in KATEGORIER)) { problem.push(`okänd kategori i filnamn: ${fil}`); continue; }
  const rader = fs.readFileSync(path.join(RAW, fil), 'utf8').split(/\r?\n/);
  rader.forEach((rad, i) => {
    rad = rad.trim();
    if (!rad) { stat.tom++; return; }
    stat.rader++;
    const id = `${fil.replace(/\.txt$/, '')}:${i + 1}`;
    if (BORTA.has(id)) { stat.bortgranskade++; return; }
    const f = rad.split('|').map((x) => x.trim());
    if (f.length !== 6) { stat.format++; problem.push(`${fil}:${i + 1} fel antal fält (${f.length})`); return; }
    const nivå = Number(f[0]);
    if (!Number.isInteger(nivå) || nivå < 1 || nivå > NIVAER) { stat.nivå++; problem.push(`${fil}:${i + 1} fel nivå ${f[0]}`); return; }
    const [, fråga, rätt, ...fel] = f;
    const alla = [rätt, ...fel];
    if (alla.some((x) => !x || x.length > 70) || !fråga || fråga.length > 240 || fråga.length < 8) { stat.text++; problem.push(`${fil}:${i + 1} tom/för lång text`); return; }
    if (new Set(alla.map(norm)).size !== 4) { stat.dubblettSvar++; problem.push(`${fil}:${i + 1} lika svarsalternativ: ${fråga.slice(0, 60)}`); return; }
    const nf = norm(fråga), nr = norm(rätt);
    if (nr.length >= 5 && (' ' + nf + ' ').includes(' ' + nr + ' ')) { stat.läcka++; problem.push(`${fil}:${i + 1} svaret står i frågan: ${fråga.slice(0, 70)} -> ${rätt}`); return; }
    if (sedda.has(nf)) { stat.dubblettFråga++; return; }
    sedda.add(nf);
    stat.ok++;
    perNiva[nivå].push([fråga, rätt, fel[0], fel[1], fel[2], katNamn.indexOf(kat)]);
    exportRader.push(`${id}|${nivå}|${fråga}|${rätt}|${fel.join('|')}`);
    perKat[kat] = (perKat[kat] || 0) + 1;
  });
}

const meta = { skapad: new Date().toISOString().slice(0, 10), kategorier: katNamn.map((k) => KATEGORIER[k]), niva: {} };
for (let n = 1; n <= NIVAER; n++) {
  const lista = blanda(perNiva[n], frö(1000 + n));
  const antalSkarvor = Math.max(1, Math.min(SKARVOR, Math.ceil(lista.length / 40)));
  const skarvor = Array.from({ length: antalSkarvor }, () => []);
  lista.forEach((q, i) => skarvor[i % antalSkarvor].push(q));
  meta.niva[n] = { n: lista.length, s: antalSkarvor };
  if (!PROV) {
    fs.mkdirSync(UT, { recursive: true });
    skarvor.forEach((sk, i) => fs.writeFileSync(path.join(UT, `L${String(n).padStart(2, '0')}-${i + 1}.json`), JSON.stringify(sk)));
  }
}
if (!PROV) fs.writeFileSync(path.join(UT, 'meta.json'), JSON.stringify(meta));

const totalt = Object.values(meta.niva).reduce((s, x) => s + x.n, 0);
if (EXPORT) {
  fs.mkdirSync(GRANSKA, { recursive: true });
  const bitar = Number((process.argv.find((x) => x.startsWith('--bitar=')) || '--bitar=12').split('=')[1]);
  const per = Math.ceil(exportRader.length / bitar);
  for (let b = 0; b < bitar; b++) fs.writeFileSync(path.join(GRANSKA, `G-${String(b + 1).padStart(2, '0')}.txt`), exportRader.slice(b * per, (b + 1) * per).join('\n') + '\n');
  console.log(`Exporterade ${exportRader.length} frågor i ${bitar} bitar till miljonar/granska/`);
}
console.log(`Filer: ${filer.length}  Rader: ${stat.rader}  OK: ${stat.ok}  Bortgranskade: ${stat.bortgranskade}. Underkända: format ${stat.format}, nivå ${stat.nivå}, text ${stat.text}, lika svar ${stat.dubblettSvar}, svar i frågan ${stat.läcka}, dubbletter ${stat.dubblettFråga}`);
console.log('Per nivå: ' + Object.entries(meta.niva).map(([n, x]) => `${n}:${x.n}`).join('  '));
console.log('Per kategori: ' + Object.entries(perKat).map(([k, v]) => `${k}:${v}`).join('  '));
console.log(`TOTALT i banken: ${totalt}${PROV ? '  (prov, inget skrivet)' : ''}`);
if (problem.length) { fs.writeFileSync(path.join(HAR, 'problem.txt'), problem.join('\n')); console.log(`Problemrader: ${problem.length} (se miljonar/problem.txt)`); }
