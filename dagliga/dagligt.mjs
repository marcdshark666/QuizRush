#!/usr/bin/env node
/* Quiz Rush: Dagens nya fragor (2026-12-28).
 *
 * Hamtar ca 10 nya fragor per dag ur fria kallor med tillaten licens och skriver dagliga/d/YYYY-MM-DD.json
 * + dagliga/d/index.json. Inga nycklar, ingen betald tjanst, ingen AI, ingen oversattning.
 *
 *   Kalla 1: Open Trivia DB https://opentdb.com (CC BY-SA 4.0), engelska fragor, max 1 anrop / 5 s.
 *   Kalla 2: Wikidata https://www.wikidata.org (CC0), svenska fragor om huvudstader och varldsdelar
 *            (samma slags fakta som Varlden, men utan bild).
 *
 * Dubbletter: hash(fraga) med SAMMA funktion som miljonar.js mot ALLA befintliga banker (miljonar/d, tidigare dagliga),
 * plus en fraga om landet X:s huvudstad/varldsdel hoppas over om nagon befintlig svensk fraga redan namner X och
 * ordet huvudstad/varldsdel. (Varlden ar bildfragor ur mallar utan fri text: de kan inte jamforas pa fragetext.)
 *
 * Anvandning:
 *   node dagliga/dagligt.mjs                 skriv dagens fil (hoppar over om den redan finns)
 *   node dagliga/dagligt.mjs --datum 2026-12-29 --tvinga
 *   node dagliga/dagligt.mjs --publicera     + prov, backup-tagg, commit (bara dagliga/), push, deploy, logg
 *   node dagliga/dagligt.mjs --torr          bygg men skriv inget
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const HAR = path.dirname(fileURLToPath(import.meta.url));
const ROT = path.resolve(HAR, '..');
const D = path.join(HAR, 'd');
const LOGG = path.join(HAR, 'logg.txt');
const UA = 'QuizRushDagliga/1.0 (+https://quiz-rush-game.vercel.app)';
const MAL = 10;

export const KALLOR = [
  { id: 'opentdb', namn: 'Open Trivia DB', url: 'https://opentdb.com', licens: 'CC BY-SA 4.0', licensUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { id: 'wikidata', namn: 'Wikidata', url: 'https://www.wikidata.org', licens: 'CC0', licensUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' }
];

// ---- hash: identisk med miljonar.js (djb2 pa gemener, normaliserade blanksteg, base36)
export function hash(s) { s = String(s).toLowerCase().replace(/\s+/g, ' ').trim(); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }

const sov = (ms) => new Promise((r) => setTimeout(r, ms));
function logg(t) {
  const rad = `${new Date().toISOString()} ${t}`;
  console.log(rad);
  try { fs.appendFileSync(LOGG, rad + '\n', 'utf8'); } catch { /* skrivskyddad */ }
}

// ---- seedad slump (samma dag ger samma urval vid omkorning)
function seed(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
export function rng(s) { let a = seed(String(s)); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function blanda(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- befintliga banker
export function laddaBefintliga(rot = ROT) {
  const hashar = new Set(), texter = [];
  const lasJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  const mdir = path.join(rot, 'miljonar', 'd');
  if (fs.existsSync(mdir)) for (const f of fs.readdirSync(mdir)) {
    if (!/^L\d+-\d+\.json$/.test(f)) continue;
    const l = lasJson(path.join(mdir, f)); if (!Array.isArray(l)) continue;
    for (const q of l) if (q && q[0]) { hashar.add(hash(q[0])); texter.push(String(q[0]).toLowerCase()); }
  }
  const ddir = path.join(rot, 'dagliga', 'd');
  if (fs.existsSync(ddir)) for (const f of fs.readdirSync(ddir)) {
    if (!/^\d{4}-\d\d-\d\d\.json$/.test(f)) continue;
    const o = lasJson(path.join(ddir, f)); if (!o || !Array.isArray(o.fragor)) continue;
    for (const q of o.fragor) if (q && q[0]) { hashar.add(hash(q[0])); texter.push(String(q[0]).toLowerCase()); }
  }
  return { hashar, texter };
}

// ---- filter: kranande/olampligt, bildfragor, dalig form
const OLAMPLIGT = /\b(sex|sexual\w*|porn\w*|rape\w*|rapist|suicid\w*|nude|naked|erotic\w*|genital\w*|penis|vagina\w*|orgasm|nigg\w*|fag|faggot|retard\w*|slut|whore|cocaine|heroin|meth|marijuana|cannabis|weed|drunk|alcohol\w*|vodka|whisk(e)?y|beer|cigarette\w*|tobacco|kill yourself|torture\w*|lynch\w*|holocaust|genocide|massacre|terroris\w*|isis|abortion|incest|pedophil\w*|prostitut\w*|stripper|condom|bdsm|fetish|swastika|nazi\w*|hitler|slave\w*)\b/i;
export function olampligt(t) { return OLAMPLIGT.test(String(t)); }

export function giltigFraga(q, a) {
  // q = text, a = [ratt, f1, f2, f3]
  if (typeof q !== 'string' || !Array.isArray(a) || a.length !== 4) return false;
  q = q.trim(); if (q.length < 15 || q.length > 190) return false;
  if (a.some((x) => typeof x !== 'string' || !x.trim() || x.length > 70)) return false;
  const nyckel = a.map((x) => x.trim().toLowerCase());
  if (new Set(nyckel).size !== 4) return false;
  if (olampligt(q) || a.some(olampligt)) return false;
  if (/\b(this image|pictured|shown (above|below)|the following|which of these (is|are) (not|NOT)|the picture|in the video|this song|this clip|this game|this character|this logo)\b/i.test(q)) return false;
  if (/\b(all|none) of the (above|these)\b|\bboth\b.*\band\b/i.test(a.join(' | '))) return false;
  if (nyckel.some((x) => x.length > 6 && q.toLowerCase().includes(x))) return false;   // svaret star i fragan
  if (/[<>{}]|&[a-z]+;|\\u/.test(q + a.join(''))) return false;
  return true;
}

// ---- kalla 1: Open Trivia DB (en kategori i taget, 5,5 s mellan anropen)
const OTDB_KAT = {
  9: 'Allmänbildning', 10: 'Böcker', 11: 'Film', 12: 'Musik', 14: 'TV', 15: 'Spel',
  17: 'Naturvetenskap', 18: 'Teknik & Datorer', 19: 'Matematik', 20: 'Mytologi',
  21: 'Sport', 22: 'Geografi', 23: 'Historia', 25: 'Konst', 27: 'Djur', 28: 'Fordon', 30: 'Teknik'
};
async function otdbHamta(kat, antal) {
  const url = `https://opentdb.com/api.php?amount=${antal}&type=multiple&category=${kat}&encode=url3986`;
  for (let f = 0; f < 3; f++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429) { await sov(7000); continue; }
      const j = await r.json();
      if (j.response_code === 5) { await sov(7000); continue; }
      if (j.response_code !== 0) return [];
      return j.results.map((x) => {
        const d = (s) => decodeURIComponent(s).trim();
        return { q: d(x.question), a: [d(x.correct_answer)].concat(x.incorrect_answers.map(d)), diff: x.difficulty };
      });
    } catch (e) { await sov(6000); }
  }
  return [];
}
export async function fran_opentdb(r, ford, antal = 8) {
  const kats = blanda(Object.keys(OTDB_KAT), r).slice(0, 7), ut = [];
  for (const k of kats) {
    const lista = await otdbHamta(k, 12);
    await sov(5500);      // max 1 anrop per 5 s (kallans regel)
    for (const x of lista) {
      if (!giltigFraga(x.q, x.a)) continue;
      const h = hash(x.q); if (ford.hashar.has(h)) continue;
      ut.push({ q: x.q, a: x.a, kat: OTDB_KAT[k], sprak: 'en', kalla: 'opentdb', _k: k });
    }
  }
  // en fraga per kategori i tur och ordning tills antal
  const per = {}; for (const x of blanda(ut, r)) (per[x._k] = per[x._k] || []).push(x);
  const val = []; const nycklar = Object.keys(per);
  for (let i = 0; val.length < antal && i < 40; i++) { const l = per[nycklar[i % nycklar.length]]; if (l && l.length) val.push(l.shift()); }
  return val.map(({ _k, ...rest }) => rest);
}

// ---- kalla 2: Wikidata (svenska, CC0)
async function sparql(q) {
  const url = 'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q);
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('wikidata ' + r.status);
  return (await r.json()).results.bindings;
}
const SV_VARLDSDELAR = ['Europa', 'Asien', 'Afrika', 'Nordamerika', 'Sydamerika', 'Oceanien'];
export async function hamtaLander() {
  const q1 = `SELECT ?landL ?kapL WHERE { ?l wdt:P31 wd:Q3624078; wdt:P36 ?k. FILTER NOT EXISTS { ?l wdt:P576 ?s } ?l rdfs:label ?landL FILTER(lang(?landL)="sv") ?k rdfs:label ?kapL FILTER(lang(?kapL)="sv") } LIMIT 600`;
  const q2 = `SELECT ?landL ?delL WHERE { ?l wdt:P31 wd:Q3624078; wdt:P30 ?d. FILTER NOT EXISTS { ?l wdt:P576 ?s } ?l rdfs:label ?landL FILTER(lang(?landL)="sv") ?d rdfs:label ?delL FILTER(lang(?delL)="sv") } LIMIT 800`;
  const q3 = `SELECT ?landL ?valL WHERE { ?l wdt:P31 wd:Q3624078; wdt:P38 ?v. FILTER NOT EXISTS { ?l wdt:P576 ?s } ?l rdfs:label ?landL FILTER(lang(?landL)="sv") ?v rdfs:label ?valL FILTER(lang(?valL)="sv") } LIMIT 600`;
  const q4 = `SELECT ?elL ?sym WHERE { ?e wdt:P31 wd:Q11344; wdt:P246 ?sym; wdt:P1086 ?z. FILTER(?z <= 92) ?e rdfs:label ?elL FILTER(lang(?elL)="sv") } LIMIT 200`;
  const kap = {}, del = {}, val = {}, kemi = {};
  for (const b of await sparql(q1)) { const l = b.landL.value, k = b.kapL.value; (kap[l] = kap[l] || new Set()).add(k); }
  await sov(1500);
  for (const b of await sparql(q2)) { const l = b.landL.value, d = b.delL.value; if (SV_VARLDSDELAR.includes(d)) (del[l] = del[l] || new Set()).add(d); }
  await sov(1500);
  try {
    for (const b of await sparql(q3)) { const l = b.landL.value, v = b.valL.value; if (!/\d/.test(v) && v.length <= 40) (val[l] = val[l] || new Set()).add(v); }
  } catch (e) { logg('Wikidata valutor hoppades over: ' + e.message); }
  await sov(1500);
  try {
    for (const b of await sparql(q4)) { const el = b.elL.value, sym = b.sym.value; if (/^[A-Z][a-z]?$/.test(sym)) (kemi[sym] = kemi[sym] || new Set()).add(el); }
  } catch (e) { logg('Wikidata kemi hoppades over: ' + e.message); }
  const ent = (o) => Object.entries(o).filter(([, s]) => s.size === 1).map(([l, s]) => [l, [...s][0]]);
  return {
    kap: ent(kap).filter(([l, k]) => l !== k && !/\d/.test(l + k)),
    del: ent(del),
    val: ent(val).filter(([l, v]) => l.toLowerCase() !== v.toLowerCase()),
    kemi: ent(kemi)
  };
}
export function wdFragor(data, r, ford, antal = 4) {
  const out = [];
  const kapL = data.kap || [], delL = data.del || [], valL = data.val || [], kemiL = data.kemi || [];
  const foreg = (ord1, ord2) => ford.texter.some((t) => t.includes(ord1.toLowerCase()) && t.includes(ord2));
  const kapKnown = kapL.filter(([l]) => !foreg(l, 'huvudstad') && !foreg(l, 'capital'));
  const delKnown = delL.filter(([l]) => !foreg(l, 'världsdel') && !foreg(l, 'kontinent'));
  const valKnown = valL.filter(([l]) => !foreg(l, 'valuta') && !foreg(l, 'currency'));
  const kemiKnown = kemiL.filter(([sym, el]) => !foreg(el, 'grundämne') && !foreg(el, 'beteckning') && !ford.texter.some((t) => t.includes('kemiska beteckningen ' + sym.toLowerCase())));
  const allaKap = kapL.map(([, k]) => k);
  const allaVal = [...new Set(valL.map(([, v]) => v))];
  const allaEl = [...new Set(kemiL.map(([, el]) => el))];
  const mall = blanda(['kap', 'land', 'del', 'val', 'kemi'], r);
  for (const m of mall) {
    if (out.length >= antal) break;
    if (m === 'kap' && kapKnown.length >= 4) {
      const [land, kap] = blanda(kapKnown, r)[0];
      const fel = blanda(allaKap.filter((k) => k !== kap), r).slice(0, 3);
      out.push({ q: `Vilken stad är huvudstad i ${land}?`, a: [kap].concat(fel), kat: 'Geografi', sprak: 'sv', kalla: 'wikidata' });
    } else if (m === 'land' && kapKnown.length >= 4) {
      const [land, kap] = blanda(kapKnown, r)[0];
      const fel = blanda(kapL.map(([l]) => l).filter((l) => l !== land), r).slice(0, 3);
      out.push({ q: `Vilket land har ${kap} som huvudstad?`, a: [land].concat(fel), kat: 'Geografi', sprak: 'sv', kalla: 'wikidata' });
    } else if (m === 'del' && delKnown.length >= 4) {
      const [land, d] = blanda(delKnown, r)[0];
      const fel = blanda(SV_VARLDSDELAR.filter((x) => x !== d), r).slice(0, 3);
      out.push({ q: `I vilken världsdel ligger ${land}?`, a: [d].concat(fel), kat: 'Geografi', sprak: 'sv', kalla: 'wikidata' });
    } else if (m === 'val' && valKnown.length >= 4 && allaVal.length >= 4) {
      const [land, v] = blanda(valKnown, r)[0];
      const fel = blanda(allaVal.filter((x) => x !== v), r).slice(0, 3);
      out.push({ q: `Vilken valuta används i ${land}?`, a: [v].concat(fel), kat: 'Samhälle', sprak: 'sv', kalla: 'wikidata' });
    } else if (m === 'kemi' && kemiKnown.length >= 4 && allaEl.length >= 4) {
      const [sym, el] = blanda(kemiKnown, r)[0];
      const fel = blanda(allaEl.filter((x) => x !== el), r).slice(0, 3);
      out.push({ q: `Vilket grundämne har den kemiska beteckningen ${sym}?`, a: [el].concat(fel), kat: 'Naturvetenskap', sprak: 'sv', kalla: 'wikidata' });
    }
  }
  return out.filter((x) => giltigFraga(x.q, x.a));
}

// ---- bygg en dag
export async function byggDag(datum, { rot = ROT, hamtaOtdb = fran_opentdb, hamtaWd = hamtaLander } = {}) {
  const r = rng('quizrush-dagligt-' + datum);
  const ford = laddaBefintliga(rot);
  let wd = [];
  try { wd = wdFragor(await hamtaWd(), r, ford, 4); } catch (e) { logg('Wikidata misslyckades: ' + e.message); }
  const ot = await hamtaOtdb(r, ford, MAL - wd.length + 2);
  const alla = [], sett = new Set();
  for (const x of wd.concat(ot)) {
    const h = hash(x.q); if (sett.has(h) || ford.hashar.has(h)) continue; sett.add(h); alla.push(x);
  }
  return blanda(alla.slice(0, MAL), r);
}

export function skrivDag(datum, fragor, rot = ROT) {
  const dir = path.join(rot, 'dagliga', 'd'); fs.mkdirSync(dir, { recursive: true });
  const anvanda = new Set(fragor.map((x) => x.kalla));
  const obj = { datum, kallor: KALLOR.filter((k) => anvanda.has(k.id)).map((k) => k.id), fragor: fragor.map((x) => [x.q].concat(x.a, [x.kat, x.sprak, x.kalla])) };
  fs.writeFileSync(path.join(dir, datum + '.json'), JSON.stringify(obj), 'utf8');
  const dagar = fs.readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ uppdaterad: datum, dagar, kallor: KALLOR }), 'utf8');
  return obj;
}

// ---- publicera
function kor(cmd, args, o = {}) { return spawnSync(cmd, args, { cwd: ROT, encoding: 'utf8', windowsHide: true, timeout: o.timeout || 120000, shell: false }); }
function git(...a) { return kor('git', a); }
const pad = (n) => String(n).padStart(2, '0');

/** Aktiva ändringar i spelets publicerade filer som inte är mina: då deployas inte (deployen tar hela arbetsmappen). */
export function fremmandeAndringar() {
  const s = git('status', '--porcelain', '--untracked-files=no').stdout.split('\n').filter(Boolean);
  return s.map((l) => l.slice(3)).filter((f) => !/^(dagliga\/|natt\/|skarmbilder\/)/.test(f.replace(/"/g, '')) && !/\.bak-/.test(f));
}

async function publicera(datum) {
  const nu = new Date();
  const tagg = `fore-deploy-${nu.getFullYear()}${pad(nu.getMonth() + 1)}${pad(nu.getDate())}-${pad(nu.getHours())}${pad(nu.getMinutes())}`;
  const p = kor('node', ['natt/dagliga-prov.js', '--bara-data'], { timeout: 180000 });
  logg('prov: ' + (p.status === 0 ? 'OK' : 'FEL ' + (p.stdout || '').split('\n').filter((l) => /FEL/.test(l)).join(' | ')));
  if (p.status !== 0) return 3;
  git('tag', tagg, 'HEAD'); logg('backup-tagg ' + tagg);
  git('add', 'dagliga/d');
  const st = git('diff', '--cached', '--name-only', '--', 'dagliga/d').stdout.trim();
  if (st) {
    const c = git('commit', '-m', `Quiz Rush: dagens nya fragor ${datum} (Open Trivia DB CC BY-SA 4.0, Wikidata CC0)\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`, '--', 'dagliga/d');
    logg('commit: ' + (c.status === 0 ? 'OK' : 'FEL ' + (c.stderr || c.stdout)));
    if (c.status !== 0) return 4;
  } else logg('inget nytt att committa');
  const ps = git('push', 'origin', 'HEAD'); logg('push: ' + (ps.status === 0 ? 'OK' : 'FEL ' + (ps.stderr || '').slice(-300)));
  git('push', 'origin', tagg);
  // Deploy alltid fran en ren export av HEAD (det som ar committat), aldrig fran arbetsmappen: en annan agent kan ha
  // halvfardiga, ocommittade andringar dar, och dem ska inte ut i produktion av en schemalagd korning.
  const fr = fremmandeAndringar();
  if (fr.length) logg('obs: ocommittade andringar av annan agent hoppas over i deployen (' + fr.slice(0, 6).join(', ') + ')');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quizrush-deploy-'));
  const tarfil = path.join(tmp, '..', path.basename(tmp) + '.tar');
  const g1 = git('archive', '--format=tar', '-o', tarfil, 'HEAD');
  const ex = g1.status === 0 ? spawnSync(fs.existsSync((process.env.SystemRoot || 'C:\\Windows') + '\\System32\\tar.exe') ? (process.env.SystemRoot || 'C:\\Windows') + '\\System32\\tar.exe' : 'tar', ['-xf', tarfil, '-C', tmp], { encoding: 'utf8', windowsHide: true, timeout: 120000 }) : g1;
  try { fs.rmSync(tarfil, { force: true }); } catch { /* */ }
  if (ex.status !== 0) { logg('FEL export av HEAD: ' + (ex.stderr || '').slice(-200)); return 5; }
  fs.cpSync(path.join(ROT, '.vercel'), path.join(tmp, '.vercel'), { recursive: true });
  const d = spawnSync('node', [path.join(ROT, 'quizcli.js'), 'deploy', '--ja'], { cwd: ROT, encoding: 'utf8', windowsHide: true, timeout: 420000, env: { ...process.env, QR_DEPLOY_DIR: tmp } });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* tmp rensas av systemet senare */ }
  logg('deploy: ' + (d.status === 0 ? 'OK ' + ((d.stdout || '').match(/Publicerad: (\S+)/) || [])[1] : 'FEL ' + d.status + ' ' + ((d.stdout || '') + (d.stderr || '')).slice(-300)));
  return d.status === 0 ? 0 : 5;
}

async function main() {
  const a = process.argv.slice(2);
  const val = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const nu = new Date();
  const datum = val('--datum') || `${nu.getFullYear()}-${pad(nu.getMonth() + 1)}-${pad(nu.getDate())}`;
  if (!/^\d{4}-\d\d-\d\d$/.test(datum)) { console.error('Ogiltigt datum'); return 2; }
  const fil = path.join(D, datum + '.json');
  if (fs.existsSync(fil) && !a.includes('--tvinga')) logg(`${datum}: filen finns redan, hoppar over generering`);
  else {
    logg(`${datum}: bygger dagens fragor`);
    const f = await byggDag(datum);
    logg(`${datum}: ${f.length} fragor (${f.filter((x) => x.kalla === 'opentdb').length} Open Trivia DB, ${f.filter((x) => x.kalla === 'wikidata').length} Wikidata)`);
    if (f.length < 8) { logg('FEL: for fa fragor, skriver inget'); return 1; }
    if (a.includes('--torr')) { console.log(JSON.stringify(f, null, 1)); return 0; }
    skrivDag(datum, f);
  }
  if (a.includes('--publicera')) return await publicera(datum);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((c) => process.exit(c)).catch((e) => { logg('FEL: ' + (e && e.stack || e)); process.exit(1); });
}
