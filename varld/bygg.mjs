// Bygger frågebanken för spelläget «Världen» (2026-12-27). Körs OFFLINE av oss, aldrig i användarens webbläsare.
//
// Källor (gratis, ingen nyckel): Wikidata SPARQL (query.wikidata.org), Wikidata wbgetentities (etiketter + beskrivningar på 13 språk)
// och Wikimedia Commons API (licens + storlek på varje bild). Frågorna genereras DETERMINISTISKT ur strukturerad data,
// ingen AI är inblandad. Bilder hämtas inte in i repot: bara Commons-filnamnet sparas, webbläsaren hotlinkar upload.wikimedia.org.
//
// Ut:  varld/d/meta.json
//      varld/d/<kat>-<n>.json            bas: [ämnesnummer, malltyp, bild|0, rätt index, bokstavliga värden|0]
//      varld/d/<kat>-<n>.<språk>.json    text per språk i SAMMA ordning: null (saknas) eller [ämne, alt1..alt4, beskrivning]
// Körs:  node varld/bygg.mjs                 hela bygget (använder cache i varld/cache/, den checkas inte in)
//        node varld/bygg.mjs --pool=namn     hämtar bara en källa (felsökning)
//        node varld/bygg.mjs --stickprov     skriver varld/stickprov.txt med 20 slumpade frågor
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HAR = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(HAR, 'cache');
const UT = path.join(HAR, 'd');
fs.mkdirSync(CACHE, { recursive: true });
const UA = 'QuizRushBuilder/1.0 (offline quiz question builder)';
const LANGS = ['sv', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'ja', 'zh', 'ar', 'hi'];
const LATIN = new Set(['sv', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl']);
const SKARVA = 70;
const BILD_BREDD = 500;       // Wikimedia tillåter bara fasta miniatyrstorlekar (20,40,60,120,250,330,500,960 ...); 400 ger HTTP 400
const KATS = ['geografi', 'historia', 'konst', 'underhallning', 'vetenskap', 'sport', 'kultur'];
const TMPLS = ['who', 'building', 'city', 'animal', 'plant', 'flag', 'where', 'artist', 'dish', 'instrument',
  'capital', 'capof', 'currency', 'continent', 'countryof', 'author', 'director', 'composer', 'painter',
  'yearevent', 'yearfilm', 'yearbook', 'inventor', 'symbolof', 'elementof', 'origin', 'language', 'artwork'];
const T = Object.fromEntries(TMPLS.map((n, i) => [n, i]));

const args = process.argv.slice(2);
const ARG = (n) => (args.find((a) => a.startsWith('--' + n + '=')) || '').split('=')[1];
const FLAG = (n) => args.includes('--' + n);
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');

// ---------------------------------------------------------------- deterministisk slump
function frö(n) { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashNum(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; }
function blanda(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function valj(lista, n, rnd, utom = new Set()) { return blanda(lista.filter((x) => !utom.has(x)), rnd).slice(0, n); }
const num = (qid) => Number(String(qid).slice(1));

// ---------------------------------------------------------------- nät med cache och snäll takt
async function hamtaJson(url, nyckel, { retries = 4, vänta = 1500 } = {}) {
  const fil = path.join(CACHE, nyckel + '.json');
  if (fs.existsSync(fil)) return JSON.parse(fs.readFileSync(fil, 'utf8'));
  for (let f = 0; f < retries; f++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' }, signal: AbortSignal.timeout(75000) });
      if (r.status === 429 || r.status >= 500) { await sleep(8000 * (f + 1)); continue; }
      if (!r.ok) { await sleep(2000); continue; }
      const j = await r.json();
      fs.writeFileSync(fil, JSON.stringify(j));
      await sleep(vänta);
      return j;
    } catch (e) { await sleep(5000 * (f + 1)); }
  }
  return null;
}
async function sparql(namn, fråga) {
  const j = await hamtaJson('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(fråga), 'sq-' + namn + '-' + md5(fråga).slice(0, 8), { retries: 3, vänta: 2500 });
  if (!j || !j.results) { log('  ! SPARQL misslyckades:', namn); return []; }
  return j.results.bindings.map((b) => {
    const o = {};
    for (const [k, v] of Object.entries(b)) {
      let x = v.value;
      if (v.type === 'uri') { const m = /entity\/(Q\d+)$/.exec(x); if (m) x = m[1]; else if (/Special:FilePath\//.test(x)) x = decodeURIComponent(x.split('Special:FilePath/')[1]).replace(/_/g, ' '); }
      o[k] = x;
    }
    return o;
  });
}
const året = (s) => { const m = /^([+-]?)(\d{1,6})-/.exec(String(s || '')); return m ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : null; };

// ---------------------------------------------------------------- källor (pooler)
const BLOCK = new Set(['Q352', 'Q855', 'Q23', 'Q5816', 'Q1291', 'Q36153', 'Q44634', 'Q7235', 'Q9960', 'Q62832', 'Q60072', 'Q7792', 'Q1860', 'Q1396', 'Q30487', 'Q12547', 'Q41021', 'Q58100', 'Q1253', 'Q213441', 'Q9317']);  // Hitler, Stalin, Mussolini, Mao, Saddam m.fl.: inga porträtt av diktatorer som gissningsfrågor
const PERSONGRUPPER = [
  // kat, grupp, yrke, min sitelinks, limit, bara avlidna
  ['konst', 'skribent', 'Q36180', 70, 450], ['konst', 'poet', 'Q49757', 55, 250], ['konst', 'maler', 'Q1028181', 70, 450], ['konst', 'skulptor', 'Q1281618', 45, 150],
  ['konst', 'arkitekt', 'Q42973', 55, 220], ['konst', 'kompositor', 'Q36834', 70, 400],
  ['underhallning', 'skadis', 'Q33999', 90, 450], ['underhallning', 'sangare', 'Q177220', 80, 350], ['underhallning', 'musiker', 'Q639669', 75, 250], ['underhallning', 'regissor', 'Q2526255', 65, 250],
  ['vetenskap', 'fysiker', 'Q169470', 65, 250], ['vetenskap', 'kemist', 'Q593644', 55, 160], ['vetenskap', 'matematiker', 'Q170790', 65, 200], ['vetenskap', 'astronom', 'Q11063', 50, 110],
  ['vetenskap', 'biolog', 'Q864503', 55, 160], ['vetenskap', 'uppfinnare', 'Q205375', 45, 160], ['vetenskap', 'ekonom', 'Q188094', 55, 100],
  ['historia', 'monark', 'Q116', 70, 450, true], ['historia', 'president', 'Q30461', 70, 200, true], ['historia', 'upptackare', 'Q11900058', 45, 160, true], ['historia', 'filosof', 'Q4964182', 80, 220, true],
  ['sport', 'fotboll', 'Q937857', 80, 550], ['sport', 'tennis', 'Q10833314', 55, 220], ['sport', 'basket', 'Q3665646', 55, 160], ['sport', 'racing', 'Q378622', 55, 160],
  ['sport', 'ishockey', 'Q11774891', 40, 110], ['sport', 'boxning', 'Q11338576', 55, 160], ['sport', 'cykel', 'Q2309784', 45, 110], ['sport', 'schack', 'Q10873124', 55, 110],
];
const DJUR = [['mammal', 'Q7377', 40], ['bird', 'Q5113', 40], ['reptile', 'Q10811', 35], ['fish', 'Q127282', 40], ['insect', 'Q1390', 40], ['amphibian', 'Q10908', 30]];
const LANDMARK_TYPER = ['Q16560', 'Q23413', 'Q16970', 'Q32815', 'Q44539', 'Q12280', 'Q4989906', 'Q33506', 'Q839954', 'Q570116', 'Q1620908', 'Q2977', 'Q12518', 'Q179700', 'Q108325', 'Q1081138'];

async function hamtaPooler() {
  const P = {};
  const bara = ARG('pool');
  const kor = async (namn, fråga) => { if (bara && bara !== namn && !namn.startsWith(bara)) return []; const r = await sparql(namn, fråga); log(`  ${namn}: ${r.length} rader`); return r; };
  log('Hämtar källor ...');
  P.countries = await kor('countries', `SELECT ?c ?cap ?cont ?cur ?flag ?lang WHERE { ?c wdt:P31 wd:Q3624078. OPTIONAL{?c wdt:P36 ?cap} OPTIONAL{?c wdt:P30 ?cont} OPTIONAL{?c wdt:P38 ?cur} OPTIONAL{?c wdt:P41 ?flag} OPTIONAL{?c wdt:P37 ?lang} FILTER NOT EXISTS{?c wdt:P576 ?end} }`);
  P.persons = [];
  for (const [kat, grupp, yrke, sl, lim, dod] of PERSONGRUPPER) {
    const rader = await kor('p-' + grupp, `SELECT ?item ?img ?sl ?b ?g ?c WHERE { ?item wdt:P31 wd:Q5; wdt:P106 wd:${yrke}; wdt:P18 ?img; wikibase:sitelinks ?sl. ${dod ? '?item wdt:P570 ?dd.' : ''} OPTIONAL{?item wdt:P569 ?b} OPTIONAL{?item wdt:P21 ?g} OPTIONAL{?item wdt:P27 ?c} FILTER(?sl>=${sl}) } LIMIT ${lim}`);
    const sett = new Set();
    for (const r of rader) { if (sett.has(r.item) || BLOCK.has(r.item)) continue; sett.add(r.item); P.persons.push({ id: r.item, kat, grupp, img: r.img, sl: Number(r.sl), year: året(r.b), g: r.g || '', c: r.c || '' }); }
  }
  P.landmarks = await kor('landmarks', `SELECT ?item ?img ?sl ?c ?t WHERE { VALUES ?t { ${LANDMARK_TYPER.map((x) => 'wd:' + x).join(' ')} } ?item wdt:P31 ?t; wdt:P18 ?img; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=40) } LIMIT 2600`);
  P.cities = await kor('cities', `SELECT ?item ?img ?sl ?c WHERE { ?item wdt:P31 wd:Q1549591; wdt:P18 ?img; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=30) } LIMIT 900`);
  P.citiesNoImg = await kor('citiesn', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q1549591; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=40) } LIMIT 900`);
  P.nature = [];
  for (const [namn, typ, sl] of [['mountain', 'Q8502', 25], ['volcano', 'Q8072', 25], ['island', 'Q23442', 40], ['lake', 'Q23397', 30], ['nationalpark', 'Q46169', 20]]) {
    const r = await kor('n-' + namn, `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:${typ}; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=${sl}) } LIMIT 500`);
    r.forEach((x) => P.nature.push({ id: x.item, c: x.c, typ: namn }));
  }
  P.animals = [];
  for (const [namn, klass, sl] of DJUR) {
    const r = await kor('a-' + namn, `SELECT ?item ?img ?sl WHERE { ?item wdt:P105 wd:Q7432; wdt:P171+ wd:${klass}; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl>=${sl}) } LIMIT 260`);
    r.forEach((x) => P.animals.push({ id: x.item, img: x.img, klass: namn }));
  }
  P.plants = (await kor('a-plant', `SELECT ?item ?img ?sl WHERE { ?item wdt:P105 wd:Q7432; wdt:P171+ wd:Q756; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl>=45) } LIMIT 300`)).map((x) => ({ id: x.item, img: x.img }));
  P.dishes = await kor('dishes', `SELECT ?item ?img ?sl ?c WHERE { VALUES ?t { wd:Q746549 wd:Q40050 wd:Q2095 } ?item wdt:P31 ?t; wdt:P18 ?img; wdt:P495 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=8) } LIMIT 900`);
  P.instruments = await kor('instruments', `SELECT ?item ?img ?sl WHERE { ?item wdt:P31/wdt:P279* wd:Q34379; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl>=20) } LIMIT 300`);
  P.genres = await kor('genres', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q188451; wdt:P495 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=25) } LIMIT 300`);
  P.holidays = await kor('holidays', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q1197685; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=10) } LIMIT 400`);
  P.festivals = await kor('festivals', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q132241; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=14) } LIMIT 400`);
  P.clubs = await kor('clubs', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q476028; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=45) } LIMIT 500`);
  P.stadiums = await kor('stadiums', `SELECT ?item ?sl ?c WHERE { ?item wdt:P31 wd:Q483110; wdt:P17 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=28) } LIMIT 400`);
  P.books = await kor('books', `SELECT ?item ?sl ?a ?d WHERE { VALUES ?t { wd:Q7725634 wd:Q8261 wd:Q25379 wd:Q5185279 } ?item wdt:P31 ?t; wdt:P50 ?a; wdt:P577 ?d; wikibase:sitelinks ?sl. FILTER(?sl>=40) } LIMIT 1300`);
  P.paintings = await kor('paintings', `SELECT ?item ?img ?sl ?a WHERE { ?item wdt:P31 wd:Q3305213; wdt:P170 ?a; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl>=20) } LIMIT 900`);
  P.films = await kor('films', `SELECT ?item ?sl ?a ?d ?c WHERE { ?item wdt:P31 wd:Q11424; wdt:P57 ?a; wdt:P577 ?d; wdt:P495 ?c; wikibase:sitelinks ?sl. FILTER(?sl>=50) } LIMIT 1500`);
  P.works = await kor('works', `SELECT ?item ?sl ?a WHERE { VALUES ?t { wd:Q1344 wd:Q9734 wd:Q192822 wd:Q207628 wd:Q1573906 wd:Q4483845 wd:Q2188810 } ?item wdt:P31 ?t; wdt:P86 ?a; wikibase:sitelinks ?sl. FILTER(?sl>=22) } LIMIT 700`);
  P.inventions = await kor('inventions', `SELECT ?item ?sl ?a WHERE { ?item wdt:P61 ?a; wikibase:sitelinks ?sl. FILTER(?sl>=30) } LIMIT 900`);
  P.elements = await kor('elements', `SELECT ?item ?sym ?no WHERE { ?item wdt:P31 wd:Q11344; wdt:P246 ?sym; wdt:P1086 ?no }`);
  P.events = await kor('events', `SELECT ?item ?sl ?d WHERE { VALUES ?t { wd:Q178561 wd:Q131569 wd:Q10931 wd:Q45382 wd:Q124734 wd:Q1190554 } ?item wdt:P31 ?t; wdt:P585 ?d; wikibase:sitelinks ?sl. FILTER(?sl>=30) } LIMIT 800`);
  return P;
}

// ---------------------------------------------------------------- frågeobjekt
// q = { kat, t, subj: qid|null, lit: [ämneLit|null, alt0..alt3 lit|null]|null, img, opts: [qid|null x4] (null = bokstavligt), correct, desc: qid, proper: bool }
const KONT_ORD = ['Q15', 'Q46', 'Q48', 'Q49', 'Q18', 'Q55643'];
const TVISTIGA = new Set(['Q219060', 'Q23681', 'Q6250', 'Q1246', 'Q40362', 'Q23334', 'Q5811']);   // omstridda stater: inga fråga om flagga/huvudstad/världsdel
const KANSLIGT = /dog meat|massacre|genocide|holocaust|slave|nazi|terror|suicide|torture|rape|lynch|apartheid|concentration camp|ethnic cleansing/i;
function bygg(P) {
  const Qs = [];
  const countries = new Map();
  for (const r of P.countries) {
    const c = countries.get(r.c) || { id: r.c, cap: new Set(), cont: new Set(), cur: new Set(), flag: new Set(), lang: new Set() };
    if (r.cap) c.cap.add(r.cap); if (r.cont) c.cont.add(r.cont); if (r.cur) c.cur.add(r.cur); if (r.flag) c.flag.add(r.flag); if (r.lang) c.lang.add(r.lang);
    countries.set(r.c, c);
  }
  const C = [...countries.values()].filter((c) => c.cap.size && c.flag.size && !TVISTIGA.has(c.id));   // riktiga stater med huvudstad och flagga
  const contOf = new Map(C.map((c) => [c.id, c.cont.size === 1 ? [...c.cont][0] : [...c.cont][0] || null]));
  const cids = C.map((c) => c.id);
  const cset = new Set(cids);
  const kontLista = (k) => cids.filter((x) => contOf.get(x) === k);
  // länder som distraktorer: helst samma världsdel
  function landAlt(rätt, rnd, antal = 3) {
    const k = contOf.get(rätt);
    const same = valj(kontLista(k), antal, rnd, new Set([rätt]));
    const rest = same.length < antal ? valj(cids, antal - same.length, rnd, new Set([rätt, ...same])) : [];
    return [...same, ...rest];
  }
  function lägg(q, rnd) {
    // slumpa plats för rätt svar (alla alternativ i q.opts[0] = rätt, resten distraktorer) ; år sorteras stigande
    const rätt = 0;
    const idx = blanda([0, 1, 2, 3], rnd);
    const opts = idx.map((i) => q.opts[i]);
    const lit = q.lit ? [q.lit[0], ...idx.map((i) => q.lit[1 + i])] : null;
    Qs.push({ ...q, ref: q.subj || q.opts[0], opts, lit, correct: idx.indexOf(rätt) });
  }
  const mk = (kat, t, subj, img, opts, extra = {}) => ({ kat, t, subj, img: img || null, opts, lit: null, desc: extra.desc || opts[0] || subj, proper: !!extra.proper, key: extra.key || subj || opts[0], ...extra });
  const sedd = new Set();
  const unik = (t, key) => { const k = t + ':' + key; if (sedd.has(k)) return false; sedd.add(k); return true; };

  // ---- länder
  for (const c of C) {
    const rnd = frö(hashNum('c' + c.id));
    const andra = cids.filter((x) => x !== c.id);
    if (c.flag.size) {
      const alt = landAlt(c.id, rnd);
      if (alt.length === 3 && unik('flag', c.id)) lägg(mk('geografi', 'flag', null, [...c.flag][0], [c.id, ...alt], { proper: true, key: c.id, desc: c.id }), rnd);
    }
    if (c.cap.size === 1) {
      const cap = [...c.cap][0];
      const caps = andra.map((x) => countries.get(x)).filter((x) => x.cap.size === 1).map((x) => [...x.cap][0]).filter((x) => x !== cap);
      const same = andra.filter((x) => contOf.get(x) === contOf.get(c.id)).map((x) => countries.get(x)).filter((x) => x.cap.size === 1).map((x) => [...x.cap][0]).filter((x) => x !== cap);
      const alt = [...valj(same, 2, rnd), ...valj(caps, 3, rnd)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
      if (alt.length === 3 && cap !== c.id && unik('capital', c.id)) lägg(mk('geografi', 'capital', c.id, null, [cap, ...alt], { proper: true, key: c.id, desc: cap }), rnd);
      if (cap !== c.id && unik('capof', cap)) lägg(mk('geografi', 'capof', cap, null, [c.id, ...landAlt(c.id, rnd)], { proper: true, key: cap, desc: c.id }), rnd);
    }
    if (c.cur.size === 1) {
      const cur = [...c.cur][0];
      const curs = [...new Set(andra.map((x) => countries.get(x)).filter((x) => x.cur.size === 1).map((x) => [...x.cur][0]).filter((x) => x !== cur))];
      const alt = valj(curs, 3, rnd);
      if (alt.length === 3 && unik('currency', c.id)) lägg(mk('geografi', 'currency', c.id, null, [cur, ...alt], { proper: false, key: c.id, desc: cur }), rnd);
    }
    if (c.cont.size === 1) {
      const k = [...c.cont][0]; const konts = KONT_ORD.filter((x) => x !== k);
      if (konts.length >= 3 && KONT_ORD.includes(k) && unik('continent', c.id)) lägg(mk('geografi', 'continent', c.id, null, [k, ...valj(konts, 3, rnd)], { proper: false, key: c.id, desc: k }), rnd);
    }
    if (c.lang.size === 1) {
      const l = [...c.lang][0];
      const langs = [...new Set(andra.map((x) => countries.get(x)).filter((x) => x.lang.size === 1).map((x) => [...x.lang][0]).filter((x) => x !== l))];
      const alt = valj(langs, 3, rnd);
      if (alt.length === 3 && unik('language', c.id)) lägg(mk('kultur', 'language', c.id, null, [l, ...alt], { proper: false, key: c.id, desc: l }), rnd);
    }
  }
  // ---- ämne -> land (landmärken, städer, natur, klubbar, arenor, helgdagar, rätter, musikstilar)
  const landFråga = (kat, rader, t, opt = {}) => {
    const per = new Map();
    for (const r of rader) { const s = per.get(r.id || r.item) || new Set(); s.add(r.c); per.set(r.id || r.item, s); }
    for (const [id, cs] of per) {
      if (cs.size !== 1) continue;
      const c = [...cs][0];
      if (!cset.has(c) || !unik(t + '-' + kat, id)) continue;
      const rnd = frö(hashNum(t + id));
      lägg(mk(kat, t, id, null, [c, ...landAlt(c, rnd)], { proper: true, key: id, desc: id }), rnd);
    }
  };
  const lm = P.landmarks.map((r) => ({ id: r.item, c: r.c, img: r.img, t: r.t }));
  landFråga('geografi', lm.map((x) => ({ id: x.id, c: x.c })), 'countryof');
  landFråga('geografi', P.citiesNoImg.concat(P.cities).map((x) => ({ id: x.item, c: x.c })), 'countryof');
  landFråga('geografi', P.nature, 'countryof');
  landFråga('sport', P.clubs.concat(P.stadiums).map((x) => ({ id: x.item, c: x.c })), 'countryof');
  landFråga('kultur', P.holidays.map((x) => ({ id: x.item, c: x.c })), 'origin');
  landFråga('kultur', P.festivals.map((x) => ({ id: x.item, c: x.c })), 'origin');
  landFråga('kultur', P.genres.map((x) => ({ id: x.item, c: x.c })), 'origin');
  landFråga('kultur', P.dishes.map((x) => ({ id: x.item, c: x.c })), 'origin');
  // ---- landmärken: bildfrågor (vilken byggnad / var ligger detta)
  const lmUnik = new Map(); for (const x of lm) { if (!lmUnik.has(x.id)) lmUnik.set(x.id, { ...x, cs: new Set() }); lmUnik.get(x.id).cs.add(x.c); }
  const lmLista = [...lmUnik.values()].filter((x) => x.cs.size === 1 && cset.has(x.c));
  const lmPerTyp = {}; lmLista.forEach((x) => (lmPerTyp[x.t] ||= []).push(x));
  for (const x of lmLista) {
    const rnd = frö(hashNum('lm' + x.id));
    const pool = (lmPerTyp[x.t].length >= 12 ? lmPerTyp[x.t] : lmLista).filter((y) => y.id !== x.id && y.c !== x.c);
    const alt = valj(pool.map((y) => y.id), 3, rnd);
    if (alt.length === 3 && unik('building', x.id)) lägg(mk('geografi', 'building', null, x.img, [x.id, ...alt], { proper: true, key: x.id, desc: x.id }), rnd);
    if (unik('where', x.id)) lägg(mk('geografi', 'where', null, x.img, [x.c, ...landAlt(x.c, rnd)], { proper: true, key: x.id, desc: x.id }), rnd);
  }
  // ---- städer med bild
  const cityU = new Map(); for (const x of P.cities) if (!cityU.has(x.item)) cityU.set(x.item, x);
  const cityL = [...cityU.values()].filter((x) => cset.has(x.c));
  for (const x of cityL) {
    const rnd = frö(hashNum('ci' + x.item));
    const same = cityL.filter((y) => y.item !== x.item && contOf.get(y.c) === contOf.get(x.c)).map((y) => y.item);
    const alt = [...valj(same, 3, rnd)];
    if (alt.length === 3 && unik('city', x.item)) lägg(mk('geografi', 'city', null, x.img, [x.item, ...alt], { proper: true, key: x.item, desc: x.item }), rnd);
  }
  // ---- djur och växter
  const djurPerKlass = {}; P.animals.forEach((a) => (djurPerKlass[a.klass] ||= []).push(a));
  const sedda2 = new Set();
  for (const a of P.animals) {
    if (sedda2.has(a.id)) continue; sedda2.add(a.id);
    const rnd = frö(hashNum('an' + a.id));
    const pool = (djurPerKlass[a.klass].length >= 10 ? djurPerKlass[a.klass] : P.animals).filter((y) => y.id !== a.id);
    const alt = valj(pool.map((y) => y.id), 3, rnd);
    if (alt.length === 3 && unik('animal', a.id)) lägg(mk('vetenskap', 'animal', null, a.img, [a.id, ...alt], { proper: false, key: a.id, desc: a.id }), rnd);
  }
  const växtU = [...new Map(P.plants.map((x) => [x.id, x])).values()];
  for (const a of växtU) {
    const rnd = frö(hashNum('pl' + a.id));
    const alt = valj(växtU.filter((y) => y.id !== a.id).map((y) => y.id), 3, rnd);
    if (alt.length === 3 && unik('plant', a.id)) lägg(mk('vetenskap', 'plant', null, a.img, [a.id, ...alt], { proper: false, key: a.id, desc: a.id }), rnd);
  }
  // ---- rätter, instrument
  const dishU = [...new Map(P.dishes.map((x) => [x.item, x])).values()].filter((x) => cset.has(x.c));
  for (const d of dishU) {
    const rnd = frö(hashNum('di' + d.item));
    const alt = valj(dishU.filter((y) => y.item !== d.item && y.c !== d.c).map((y) => y.item), 3, rnd);
    if (alt.length === 3 && unik('dish', d.item)) lägg(mk('kultur', 'dish', null, d.img, [d.item, ...alt], { proper: false, key: d.item, desc: d.item }), rnd);
  }
  const instU = [...new Map(P.instruments.map((x) => [x.item, x])).values()];
  for (const d of instU) {
    const rnd = frö(hashNum('in' + d.item));
    const alt = valj(instU.filter((y) => y.item !== d.item).map((y) => y.item), 3, rnd);
    if (alt.length === 3 && unik('instrument', d.item)) lägg(mk('kultur', 'instrument', null, d.img, [d.item, ...alt], { proper: false, key: d.item, desc: d.item }), rnd);
  }
  // ---- personer med bild
  const perGrupp = {}; const persU = new Map();
  for (const p of P.persons) { if (persU.has(p.id)) continue; persU.set(p.id, p); (perGrupp[p.grupp] ||= []).push(p); }
  for (const p of persU.values()) {
    const rnd = frö(hashNum('pe' + p.id));
    let pool = perGrupp[p.grupp].filter((y) => y.id !== p.id);
    const sammaG = pool.filter((y) => y.g === p.g);
    if (sammaG.length >= 8) pool = sammaG;
    if (p.year != null) pool = pool.slice().sort((a, b) => Math.abs((a.year ?? 1900) - p.year) - Math.abs((b.year ?? 1900) - p.year)).slice(0, 14);
    const alt = valj(pool.map((y) => y.id), 3, rnd);
    if (alt.length === 3 && unik('who', p.id)) lägg(mk(p.kat, 'who', null, p.img, [p.id, ...alt], { proper: true, key: p.id, desc: p.id }), rnd);
  }
  // ---- böcker, målningar, filmer, verk, uppfinningar: skapare
  const ägare = (rader, idf, af) => { const m = new Map(); for (const r of rader) { const id = r[idf]; const s = m.get(id) || { r, a: new Set() }; s.a.add(r[af]); m.set(id, s); } return [...m.values()].filter((x) => x.a.size === 1).map((x) => ({ ...x.r, a1: [...x.a][0] })); };
  const skapare = (kat, t, rader, idf, extraOk = () => true) => {
    const lista = ägare(rader, idf, 'a').filter(extraOk);
    const alla = [...new Set(lista.map((x) => x.a1))];
    for (const x of lista) {
      const rnd = frö(hashNum(t + x[idf]));
      const alt = valj(alla, 3, rnd, new Set([x.a1]));
      if (alt.length === 3 && unik(t, x[idf])) lägg(mk(kat, t, x[idf], null, [x.a1, ...alt], { proper: true, key: x[idf], desc: x.a1 }), rnd);
    }
  };
  skapare('konst', 'author', P.books, 'item');
  skapare('underhallning', 'director', P.films, 'item');
  skapare('konst', 'composer', P.works, 'item');
  skapare('konst', 'painter', P.paintings, 'item');
  skapare('vetenskap', 'inventor', P.inventions, 'item', (x) => x.a !== x.item);
  // målningar med bild: vem skapade detta
  {
    const lista = ägare(P.paintings, 'item', 'a'); const alla = [...new Set(lista.map((x) => x.a1))];
    for (const x of lista) {
      const rnd = frö(hashNum('art' + x.item));
      const alt = valj(alla, 3, rnd, new Set([x.a1]));
      if (alt.length === 3 && unik('artist', x.item)) lägg(mk('konst', 'artist', null, x.img, [x.a1, ...alt], { proper: true, key: x.item, desc: x.item }), rnd);
    }
  }
  // ---- år
  const årsAlt = (y, rnd, steg) => { const kand = steg.flatMap((s) => [y - s, y + s]).filter((v) => v > 0 && v <= 2026 && v !== y); return valj([...new Set(kand)], 3, rnd); };
  const årsfråga = (kat, t, rader, idf, steg, min, max) => {
    const m = new Map(); for (const r of rader) { const y = året(r.d); if (y == null || y < min || y > max) continue; if (m.has(r[idf]) && m.get(r[idf]) !== y) { m.set(r[idf], null); } else if (!m.has(r[idf])) m.set(r[idf], y); }
    for (const [id, y] of m) {
      if (y == null) continue;
      const rnd = frö(hashNum(t + id)); const alt = årsAlt(y, rnd, steg);
      if (alt.length !== 3 || !unik(t, id)) continue;
      const vals = [y, ...alt];
      const q = mk(kat, t, id, null, [null, null, null, null], { proper: true, key: id, desc: id });
      q.lit = [null, ...vals.map(String)];
      // år sorteras stigande
      const ord = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
      q.lit = [null, ...ord.map((o) => String(o[0]))]; Qs.push({ ...q, ref: id, correct: ord.findIndex((o) => o[1] === 0), opts: [null, null, null, null] });
    }
  };
  årsfråga('underhallning', 'yearfilm', P.films, 'item', [1, 2, 3, 4, 5, 6, 8, 10, 12, 15], 1900, 2026);
  årsfråga('konst', 'yearbook', P.books, 'item', [2, 3, 4, 5, 7, 10, 12, 15, 20, 25], 1000, 2026);
  årsfråga('historia', 'yearevent', P.events, 'item', [1, 2, 3, 5, 8, 10, 15, 20, 30, 50], 1000, 2026);
  // ---- grundämnen
  const el = P.elements.filter((e) => /^[A-Z][a-z]{0,2}$/.test(e.sym) && Number(e.no) <= 118);
  for (const e of el) {
    const rnd = frö(hashNum('el' + e.item));
    const andra = el.filter((x) => x.item !== e.item);
    const altSym = valj(andra.map((x) => x.sym), 3, rnd);
    if (unik('symbolof', e.item)) { const q = mk('vetenskap', 'symbolof', e.item, null, [null, null, null, null], { proper: false, key: e.item, desc: e.item }); q.lit = [null, e.sym, ...altSym]; lägg(q, rnd); }
    const altEl = valj(andra.map((x) => x.item), 3, rnd);
    if (unik('elementof', e.item)) { const q = mk('vetenskap', 'elementof', null, null, [e.item, ...altEl], { proper: false, key: e.item, desc: e.item }); q.lit = [e.sym, null, null, null, null]; lägg(q, rnd); }
  }
  return Qs;
}

// ---------------------------------------------------------------- Commons: licens och storlek
const OKLIC = /^(cc|public domain|pd|gfdl|attribution|gnu free|free art|copyrighted free use|ogl|open government|licence ouverte|no restrictions|gemeinfrei|bild-pd|ls-)/i;
const FÖRBJUDEN = /fair use|non-?free|all rights reserved|\bnc\b|-nc|\bnd\b|-nd\b|permission required|unknown|no license|copyrighted(?! free)/i;
async function granskaBilder(filnamn) {
  const ok = new Map();
  const lista = [...new Set(filnamn)];
  log(`Granskar licens/storlek för ${lista.length} bilder ...`);
  for (let i = 0; i < lista.length; i += 40) {
    const del = lista.slice(i, i + 40);
    const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|size|mime&iiextmetadatafilter=LicenseShortName|NonFree|Restrictions&redirects=1&maxlag=8&titles=' + encodeURIComponent(del.map((n) => 'File:' + n).join('|'));
    const j = await hamtaJson(url, 'cm-' + md5(del.join('|')).slice(0, 12), { vänta: 400 });
    if (!j || !j.query) { log('  ! Commons-batch misslyckades', i); continue; }
    const fram = {}; (j.query.normalized || []).forEach((n) => { fram[n.from] = n.to; }); (j.query.redirects || []).forEach((n) => { fram[n.from] = n.to; });
    const sida = {}; for (const p of Object.values(j.query.pages || {})) sida[p.title] = p;
    for (const n of del) {
      let t = 'File:' + n; for (let k = 0; k < 4 && fram[t]; k++) t = fram[t];
      const p = sida[t]; const info = p && p.imageinfo && p.imageinfo[0];
      if (!info) continue;
      const em = info.extmetadata || {};
      const lic = (em.LicenseShortName && em.LicenseShortName.value) || '';
      const nonfree = em.NonFree && /true/i.test(em.NonFree.value);
      const svg = /svg/.test(info.mime || '');
      const mime = /^image\/(jpeg|png|svg\+xml|webp)$/.test(info.mime || '');
      const stor = svg || (info.width >= BILD_BREDD && info.height >= 260);
      if (!nonfree && lic && OKLIC.test(lic) && !FÖRBJUDEN.test(lic) && mime && stor) ok.set(n, { lic, svg, titel: t.replace(/^File:/, '') });
    }
  }
  return ok;
}
function bildSökväg(namn) {
  const n = namn.replace(/ /g, '_'); const h = md5(n);
  return h[0] + '/' + h.slice(0, 2) + '/' + n;
}

// ---------------------------------------------------------------- etiketter
async function hamtaEtiketter(ids) {
  const fil = path.join(CACHE, 'etiketter.json');
  const lab = fs.existsSync(fil) ? JSON.parse(fs.readFileSync(fil, 'utf8')) : {};
  const nya = [...new Set(ids)].filter((x) => !lab[x]);
  log(`Hämtar etiketter för ${nya.length} nya entiteter (av ${new Set(ids).size}) ...`);
  const spr = [...LANGS, 'mul'].join('|');
  for (let i = 0; i < nya.length; i += 50) {
    const del = nya.slice(i, i + 50);
    const url = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|descriptions&maxlag=8&languages=' + spr + '&ids=' + del.join('|');
    let j = null;
    for (let f = 0; f < 4 && !j; f++) {
      try {
        const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
        if (r.status === 429 || r.status >= 500) { await sleep(8000 * (f + 1)); continue; }
        const t = await r.json(); if (t.error) { await sleep(5000 * (f + 1)); continue; } j = t;
      } catch (e) { await sleep(4000 * (f + 1)); }
    }
    if (!j) { log('  ! etikettbatch misslyckades vid', i); continue; }
    for (const id of del) {
      const e = j.entities && j.entities[id]; const o = { l: {}, d: {} };
      if (e) { for (const [k, v] of Object.entries(e.labels || {})) o.l[k] = v.value; for (const [k, v] of Object.entries(e.descriptions || {})) o.d[k] = v.value; }
      lab[id] = o;
    }
    if ((i / 50) % 20 === 19) { fs.writeFileSync(fil, JSON.stringify(lab)); log(`  ... ${Math.min(i + 50, nya.length)}/${nya.length}`); }
    await sleep(250);
  }
  fs.writeFileSync(fil, JSON.stringify(lab));
  return lab;
}
const klar = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function etikett(lab, id, lang, proper) {
  const e = lab[id]; if (!e) return null;
  let v = e.l[lang];
  if (!v && proper && LATIN.has(lang)) v = e.l.mul || e.l.en;
  if (!v && proper && !LATIN.has(lang) && lang !== 'en') v = null;
  v = klar(v);
  if (!v || v.length > 60 || /^Q\d+$/.test(v)) return null;
  return v;
}
function beskr(lab, id, lang) {
  const e = lab[id]; if (!e) return '';
  const v = klar(e.d[lang]);
  if (!v || /disambiguation|wikimedia|^\s*$/i.test(v) || v.length > 130) return '';
  return v;
}
const normTxt = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// ---------------------------------------------------------------- huvudprogram
(async () => {
  const poolFil = path.join(CACHE, 'pooler.json');
  let P;
  if (ARG('pool')) { await hamtaPooler(); log('klart (bara --pool)'); return; }
  P = await hamtaPooler();
  fs.writeFileSync(poolFil, JSON.stringify(P));
  log('Genererar frågor ...');
  let Qs = bygg(P);
  log(`  kandidater: ${Qs.length}  (med bild: ${Qs.filter((q) => q.img).length})`);
  // bildgranskning
  const ok = await granskaBilder(Qs.filter((q) => q.img).map((q) => q.img));
  const före = Qs.length;
  Qs = Qs.filter((q) => !q.img || ok.has(q.img));
  // bara riktiga foton (jpg) utom flaggor; kartor, collage och diagram ger dåliga gissningsfrågor
  Qs = Qs.filter((q) => !q.img || q.t === 'flag' || (/\.jpe?g$/i.test(q.img) && !/collage|montage|\bmap\b|_map|diagram|logo|locator|location|scheme|plan_/i.test(q.img)));
  Qs.forEach((q) => { if (q.img) q.img = ok.get(q.img).titel; });
  log(`  bilder utan fri licens/storlek bortgallrade: ${före - Qs.length} frågor`);
  // etiketter
  const ids = new Set();
  for (const q of Qs) { if (q.subj) ids.add(q.subj); q.opts.forEach((o) => o && ids.add(o)); if (q.desc) ids.add(q.desc); }
  const lab = await hamtaEtiketter([...ids]);
  // per fråga och språk
  const kategorier = {}; KATS.forEach((k) => (kategorier[k] = []));
  const räknare = {};
  for (const q of Qs) {
    const langs = {};
    for (const L of LANGS) {
      const subj = q.subj ? etikett(lab, q.subj, L, q.proper) : null;
      if (q.subj && !subj) continue;
      const alt = []; let bra = true;
      for (let i = 0; i < 4; i++) { if (q.opts[i]) { const e = etikett(lab, q.opts[i], L, q.proper); if (!e) { bra = false; break; } alt.push(e); } else alt.push(null); }
      if (!bra) continue;
      const alla = alt.map((a, i) => a || (q.lit && q.lit[1 + i]) || ''); if (new Set(alla.map(normTxt)).size !== 4) continue;
      if (subj && alla.some((a) => normTxt(a).length >= 4 && normTxt(subj).includes(normTxt(a)))) continue;   // svaret ligger i frågan
      if ((q.t === 'animal' || q.t === 'plant') && alla.some((a) => /^[A-Z][a-z]+ [a-z]{3,}$/.test(a))) continue;   // latinska artnamn blandade med vardagsnamn: ingen bra fråga
      if (q.t === 'inventor' && /\d/.test(subj || '')) continue;   // NGC 1234, asteroider m.m. är inga uppfinningar
      if (KANSLIGT.test(alla.join(' ') + ' ' + (subj || '')) || (q.t === 'who' && false)) continue;
      let d = beskr(lab, q.desc, L); if (d && alla.some((a) => d === a)) d = '';
      if (q.t === 'symbolof' || q.t === 'elementof') d = '';   // Wikidatas beskrivning av grundämnen är ibland fel
      langs[L] = [subj, ...alt, d];
    }
    if (!langs.en || !langs.sv) { if (!langs.en) continue; }   // engelska krävs alltid (hela raden bygger på en etikettad fråga)
    kategorier[q.kat].push({ q, langs });
  }
  // blanda och skärva
  fs.rmSync(UT, { recursive: true, force: true }); fs.mkdirSync(UT, { recursive: true });
  const meta = { skapad: new Date().toISOString().slice(0, 10), mallar: TMPLS, kategorier: {}, sprak: LANGS, bredd: BILD_BREDD };
  const stat = { tot: 0, bild: 0, text: 0, perSprak: {}, perKat: {} };
  for (const kat of KATS) {
    const lista = blanda(kategorier[kat], frö(hashNum('skarva' + kat)));
    const n = Math.ceil(lista.length / SKARVA);
    meta.kategorier[kat] = { n: lista.length, s: n, perSprak: {}, bild: lista.filter((x) => x.q.img).length };
    stat.perKat[kat] = { n: lista.length, bild: meta.kategorier[kat].bild };
    for (let s = 0; s < n; s++) {
      const del = lista.slice(s * SKARVA, (s + 1) * SKARVA);
      const bas = del.map(({ q }) => [num(q.ref), T[q.t], q.img ? bildSökväg(q.img) : 0, q.correct, q.lit ? q.lit : 0]);
      fs.writeFileSync(path.join(UT, `${kat}-${s + 1}.json`), JSON.stringify(bas));
      for (const L of LANGS) {
        const rader = del.map(({ langs }) => langs[L] || null);
        const antal = rader.filter(Boolean).length; if (!antal) continue;
        meta.kategorier[kat].perSprak[L] = (meta.kategorier[kat].perSprak[L] || 0) + antal;
        fs.writeFileSync(path.join(UT, `${kat}-${s + 1}.${L}.json`), JSON.stringify(rader));
        stat.perSprak[L] = (stat.perSprak[L] || 0) + antal;
      }
    }
    stat.tot += lista.length; stat.bild += meta.kategorier[kat].bild;
  }
  stat.text = stat.tot - stat.bild;
  fs.writeFileSync(path.join(UT, 'meta.json'), JSON.stringify(meta));
  // licens/bildlista för credits
  log('TOTALT frågor:', stat.tot, ' bildfrågor:', stat.bild, ' textfrågor:', stat.text);
  log('Per kategori:', JSON.stringify(stat.perKat));
  log('Per språk:', JSON.stringify(stat.perSprak));
  let bytes = 0; for (const f of fs.readdirSync(UT)) bytes += fs.statSync(path.join(UT, f)).size;
  log('Total vikt d/:', (bytes / 1e6).toFixed(1), 'MB,', fs.readdirSync(UT).length, 'filer');
  // stickprov
  const alla = KATS.flatMap((k) => kategorier[k]); const rnd = frö(20261227);
  const urval = blanda(alla, rnd).slice(0, 20);
  const rader = urval.map(({ q, langs }) => {
    const e = langs.en || langs.sv; const rätt = e[1 + q.correct] || (q.lit && q.lit[1 + q.correct]);
    return `[${q.kat}/${q.t}] ${q.subj ? e[0] + ' ' : ''}${q.img ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + bildSökväg(q.img) + '/' + BILD_BREDD + 'px-' + q.img.replace(/ /g, '_') + (/\.svg$/i.test(q.img) ? '.png' : '') : '(utan bild)'}\n   alt: ${[0, 1, 2, 3].map((i) => (e[1 + i] || (q.lit && q.lit[1 + i])) + (i === q.correct ? ' (*)' : '')).join(' | ')}  rätt=${rätt}  ${e[5]}`;
  });
  fs.writeFileSync(path.join(HAR, 'stickprov.txt'), rader.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
