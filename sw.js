/* Quiz Rush — servicearbetare (2026-09-16)
 *
 * Spelet är en enda HTML-fil plus sju modeller. Utan det här måste allt hämtas
 * på nytt varje gång, och på tunnelbanan startar det inte alls. Strategin:
 *
 *   - sidan och koden:  network-first  (en ny version ska synas direkt, men
 *                       cachen räddar starten när nätet är borta)
 *   - modeller/teckensnitt: cache-first (de ändras aldrig, bara nya filnamn)
 *   - /api/generate:    aldrig cache    (AI-svar ska vara färska, och en cachead
 *                       POST vore fel frågor till fel material)
 *
 * Höj CACHE när något av det som ligger i SKAL byts ut — gamla cachar städas
 * bort vid activate.
 */
const CACHE = 'quizrush-v35'; // v35 (lopkansla): Temple Run-kansla, lopkansla.js; v34 (kraftig look): starkare bloom, mattare farg, mer kontrast/vignett, kraftigare traffeffekter (?kraft=0..2); v33 (grafik steg 6): gradering per varld, vignett, rorelseoskarpa, hit-stop/skak/kamerapunch, ljudforstarkning; v32 (grafik steg 5): GPU-partiklar (regn, bubblor, pollen, snö, glöd) + volymljus (ljuskoner/ljusstrålar); v31 (grafik steg 4): bloom + emissive (neonskyltar, glodande flora, lava); v30 (grafik steg 3): planar reflektion (city/sjukhus/is), vata vagar, lampor med tak, kaustik under vatten, lovskugga, HDR-RT-kedja; v29 (grafik steg 2): PBR-kartor (procedurella farg/normal/roughness/emissive); v28 (grafik steg 1): instansierade miljoer (grafik.js); v27 (finesser & polering): flytande poang-popups vid ratt svar, streak-utrop, haptik pa mobil, 3D-fladdrande konfetti, perfekt-runda-firande, XP-upprakning, glans-svep, kaskad-kort, mobil-HUD utan backdrop-filter; v26 (mobilflyt): noll backdrop-filter/helskärmsfilter på mobil-HUD, GPU-kompositerade animationer, diffad _hud (inga 1s SVG-ombyggen), mobil-WebGL (pixelRatio-tak 1,5, 512-skuggkarta, 140 partiklar, noll allokeringar i _skrivFlammor/_animate/kvalitetsvakt); v25 (dagliga i sedda-lagret): sedda.js - gemensamt lager sedda fragor + Leitner-repetition (ingen fraga tva ganger); v24: Varlden (bildfragor ur Wikidata/Commons, varld.js + varld/d); v23: miljonar: fraga sedd nar den dras, ingen repris forran niva genomgangen; v22: oversatt-knapp (svenska fragor, alternativ, forklaring) + api/translate; v21: valet Ingen nedräkning (obegränsad tid); v20: hogtalarknappar vid alternativ, facit och bibliotek; v19: karta i facit; v18: lasupp-knapp vid fragan + auto-val; v17: fler geografi- och astronomifakta (2026-12-27); v15: säljsidor (om, integritet, villkor) 2026-12-26 (v14: Miljonärsläget)
const SKAL = [
  './',
  './index.html',
  './js-gltfloader.js',
  './grafik.js',
  './lopkansla.js',
  './egna-ikoner.js',
  './sedda.js',
  './miljonar.js',
  './varld.js',
  './dagliga.js',
  './anim.js',
  './anim.css',
  './karta.js',
  './karta-data.js',
  './om.html',
  './integritet.html',
  './villkor.html',
  './info.css',
  './proffs.css',
  './ikon.svg',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  // Ett fel på en enskild fil får inte spräcka hela installationen.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SKAL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((n) => Promise.all(n.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // POST till /api går alltid ut på nätet
  const url = new URL(req.url);
  if (/(^|\/)api\//.test(url.pathname)) return;           // AI-frågor cachas aldrig (även under /QuizRush/)
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)|cdnjs\.cloudflare/.test(url.host)) return;

  const statisk = /\.(glb|woff2?|png|jpg|svg|webmanifest)$/i.test(url.pathname) || url.host !== location.host;
  if (statisk) {
    // Cache-first: filerna är oföränderliga, och en modell på 1 MB ska hämtas en gång.
    e.respondWith(caches.match(req).then((träff) => träff || fetch(req).then((r) => {
      if (r && r.ok) { const kopia = r.clone(); caches.open(CACHE).then((c) => c.put(req, kopia)); }
      return r;
    })));
    return;
  }
  // Network-first för sidan och koden: en ny version ska slå igenom direkt.
  // En adress med delat material (?text=, ?url=, ?title=) sparas aldrig: annars låg varje
  // delad text kvar i cachen i klartext, en post per delning (granskningen 2026-11-24).
  const delad = /[?&](text|url|title)=/.test(url.search);
  e.respondWith(fetch(req).then((r) => {
    if (r && r.ok && !delad) { const kopia = r.clone(); caches.open(CACHE).then((c) => c.put(req, kopia)); }
    return r;
  }).catch(() => caches.match(req).then((träff) => träff || caches.match('./index.html'))));
});
