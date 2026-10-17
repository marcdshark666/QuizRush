# FABLE-GRANSKNING — Quiz Rush: Jungle Escape, gren `natt-opus` (CK-20261017-quizrushfable)

Granskad 2026-10-17 av Fable (kritisk granskare) efter Opus nattkörning (CK-20261016-quizrushnatt).
Inget i projektet är ändrat av granskningen förutom den här filen. Ingen deploy, ingen push.

## Rekommendation: DEPLOYA — JA (preview först, enligt stegen i NATTLOGG.md)

Inga röda fynd. Kvalitetsgrindarna stämmer med Opus siffror när jag kör dem själv. Hemlighets-
skanning av hela git-historiken är ren. De orangea fynden nedan är små, isolerade (PLUS-blocket
och enstaka rader) och tre av fem fanns redan i den version som ligger live i dag. Bäst: gör
🟠 1–3 (≈20 rader) på `natt-opus`, kör `prov` + `smoke --all` igen, deploya. Hinner man inte:
deploya ändå och ta dem i nästa commit — inget av dem är värre än nuvarande produktion.

## Verifierat av mig (ett Chrome-prov i taget)

| grind | Opus | Fable 2026-10-17 |
|---|---|---|
| `audit` | 20/0 | 20 kontroller, 0 fel, 0 varningar |
| `size` | 5/0, 1 varning | 5/0, 1 varning (Cobra.glb 811 kB, fanns före) |
| `smoke --all` | 8/8 | 8/8 utan konsolfel (draw calls 311/248/193/147/252/318/279/212 — inom brus) |
| `prov` | 10/10 | 10/10 |
| `perf --world hospital` | — | start 137 ms, 210 draw calls (varning >180, känd), 9 100 tri, 12 MB |
| `bench`, `soak`, `shots` | gröna | inte omkörda (minnesbrist); soak-loggen visar stabila geo/tex per värld, heap +1,4 MB/10 min |
| git-historik | "skannad" | egen skanning: inga `AIza…`/`sk-…`/`ghp_…`/privata nycklar i någon commit; `.env.local` och `.vercel/` aldrig trackade (`.gitignore` ✓) |

Skärmbilder granskade: hospital, dragon, arctic, city, jungle, underwater, ocean, snakepit, meny,
meny-installningar, intro, paus, resultat.

## 🔴 Måste fixas före deploy

Inga.

## 🟠 Bör fixas (snart; gärna före prod)

1. **Paus under nedräkningen ger dubbel timer / timer som går medan spelet är pausat.**
   `index.html` 7887–7894 (`fortsatt`) + 5930/5940–5946 (`_countdown`/`_startTimer`).
   Orsak: `pausa()` nollar `g.timer`; `fortsatt()` startar timern om `!g.timer` — under 3-sekunders-
   nedräkningen finns ingen timer än, så den startas i förtid och nedräkningens callback startar en
   till (`this.timer` skrivs över, första intervallet läcker och klockan går dubbelt). Omvänt: göms
   fliken under nedräkningen fortsätter `_countdown`s eget `setInterval`, callbacken kör
   `_startTimer()` och klockan tickar medan pausrutan visas. Fanns i `main` (rad 6940) sedan
   2026-09-16; natten lade bara till `!g._slut`.
   Åtgärd: `_startTimer(){clearInterval(this.timer);this.timer=setInterval(…)}` och låt
   `_countdown`-callbacken sätta `this._timerKord=true`; i `fortsatt` bara `if(g._timerKord&&!g.timer…)`.
   Alternativt: pausa nedräkningen i `pausa()`.

2. **`fortsatt()` efter att rundan tagit slut återstartar motorn under resultatskärmen.**
   `index.html` 7887–7894 samt 6038 (devour → `setTimeout(_end,2200)`), 6132–6135.
   Orsak: göms fliken i devour-fönstret sätter `_end` `_slut` och `running=false`; när fliken syns
   igen är `pausad` fortfarande true → `engine.resume()` → `running=true` + ny rAF-kedja som renderar
   3D under resultatskärmen tills RUN AGAIN/NEW MATERIAL (batteri, ljud på).
   Åtgärd: först i `fortsatt`: `if(g._slut){pausad=false;pausRuta(false);return}`.

3. **Dubbel rAF-kedja vid snabb paus→fortsätt inom samma bildruta.**
   `index.html` 4953–4954, 4617–4626.
   Orsak: `pause()` sätter `running=false` men avbryter inte den redan beställda rAF:en; om `resume()`
   hinner före den (dubbeltryck på pausknappen, snabb visibilitychange hidden→visible på iOS) ser den
   väntande callbacken `running=true` och fortsätter — två `_animate`-kedjor, dubbel render per ruta.
   Åtgärd: `this._raf=requestAnimationFrame(…)` och `cancelAnimationFrame(this._raf)` i `pause()`
   (och i `destroy()`), eller en `_animPending`-flagga.

4. **CC-BY-attribution syns inte i spelet.** `models/CREDITS.md` (deployas) + `index.html` 675–688.
   Bear/Orca/Cobra (Poly by Google) och PoliceM/F (J-Toastie) är CC-BY 3.0: attribution ska vara
   rimligt synlig i verket, inte bara i en fil ingen länkar till. Fanns före natten.
   Åtgärd: en rad "Credits: 3D-modeller …" med länk till `models/CREDITS.md` i inställningskortet
   (rad 686) eller resultatskärmens fot.

5. **pdf.js 3.11.174 har CVE-2024-4367 (JS-körning via elak PDF, fixad i 4.2.67).**
   `index.html` 25, 927, 929. Spelet anropar bara `getTextContent()` (ingen canvas-rendering), så den
   kända vägen (glyph-kompilering vid ritning) nås troligen inte — men användare laddar upp PDF:er
   de fått av andra, och härdningen är en rad. Fanns före natten.
   Åtgärd: `pdfjsLib.getDocument({data,isEvalSupported:false})` (rad 929). Uppgradering till 4.x
   kräver ESM-laddning (`pdf.min.mjs`) — större ändring, kan vänta.

## 🟡 Kan vänta

6. **Svängdörrarnas logik är inverterad mot scrollriktningen.** `index.html` 5648–5654, jfr 4987–4994.
   Objekt kommer in bakom kameran (z +15) och går mot horisonten (−z). Dörren är redan öppen när den
   syns; "öppningen" (k) sker när den är 6–14 enheter *bortom* löparen, dvs man ser den slå igen i
   fjärran, och `dorr`-ljudet spelas när dörren står bakom kameran. Ser ändå bra ut ("slår igen bakom
   dig") men stämmer inte med kommentaren/NATTLOGG. Vill man ha "slår upp när löparen kommer": öppna
   på pz∈[4,12] i stället.

7. **Sjukhusets ljus/kontrast.** `skarmbilder/hospital.png`; `_sjukhusTile` 5447/5461, `WORLDS.hospital` 6230.
   Takplanet (0xb9c9ca) + hemisfärljus (.55, ljus groundColor) gör övre ~45 % av skärmen nästan
   helvit grå — "nattkorridor" läses som dagsljus. Sängen, Code Blue-teamet och skyltarna syns bra,
   frågerutan har kontrast. Förslag: mörkare tak (~0x7d8c90) och/eller lägre hemisfär för hospital.

8. **Innehåll och respekt (sjukhuset).** Sängen är tom, inga patienter avbildas, inga doser, inga
   behandlingsråd — bra. "Code Blue" (5417, 5722, 6230, README) är det riktiga hjärtstoppslarmet; som
   namn på ett skämtsamt jagande team kan det uppfattas lättsinnigt av vårdpersonal. Överväg
   "Night Shift Team"/"Rapid Response Team". Skyltarna (AKUTEN/RÖNTGEN/OPERATION/IVA/APOTEK/BARN/LABB)
   och EKG-skärmen ("♥ 72, SpO₂ 98") är korrekta och neutrala. Demo-frågorna (1765–1778): 12/12
   sakligt korrekta (lärobok, 112/1177, IVA). Svag distraktor "Spine" (inte ett ben) i femur-frågan
   rad 1770 → byt till "Radius". Resultattexten "The runaway bed tucked you in" är ofarlig.

9. **QRStudio läser WebGL-duken med `preserveDrawingBuffer:false`.** 6457, 6498. Fungerar i Chrome
   (samma task). Verifiera i Safari/iOS; blir korten svarta: `preserveDrawingBuffer:true` (512², billigt).

10. **iOS-ljud.** 4584, 4624, 7892. `audioCtx.resume()` i `fortsatt` sker utan gest (visibilitychange)
    och tillståndet `interrupted` (samtal, app-byte) hanteras inte — bara `suspended`. Testa på iPhone.

11. **Flygande djur läses som "strumpor/stövlar".** `skarmbilder/arctic.png`, `snakepit.png`
    (snögäss/gamar sedda underifrån). Silhuetterna behöver vingar som syns underifrån.

12. **Kvalitetsvakten** (7906–7930) kör en rAF-loop för alltid efter första start, även i menyn.
    Billig, men stoppa när `game-screen` inte är aktiv.

13. **`extractURL`** (948–974) skickar användarens URL via tredjepartsproxy (allorigins, corsproxy).
    Integritet — nämn i README. Fanns före. (DOMParser → textContent: ingen kodkörning.)

14. **`api/generate.js` saknar rate limit** — vem som helst kan POST:a och bränna Gemini-kvoten
    (gratisnivå, ingen kostnad men tjänsten dör). GET avslöjar `hasKey` (ofarligt). Fanns före.

15. **Minne:** ingen läcka hittad. Världen wrappar (NEAR−FAR = 95), inget respawnar; `_sjukhusHinder`
    (5525) skapar canvas/texturer per spawn men bara tre chunkar per runda, och `destroy()` (5376)
    disposar hela scenen, bussarna, källorna och resize-lyssnaren. Oanvända `_skyltar`-material
    GC:as (aldrig uppladdade). Kommentaren rad 2768 "chunks respawn continuously" är inaktuell.

16. **Säkerhet i övrigt:** alla `innerHTML` med dynamiskt innehåll (6348–6436, 7615) bygger på
    statiska `WORLDS`/`COSTUMES`/`RANKS` + tal; fråge- och journaltext går via `textContent`
    (5973–5987, 6156–6174); localStorage-data valideras eller fångas i try/catch; CDN versionslåst
    (three r128, pdf.js 3.11.174); ingen CSP (fanns före). Intro/paus/fel-rutor är statisk HTML.

17. **Tillgänglighet:** paus/ljud 44 px, `aria-pressed`/`aria-label`, sliders med `aria-label`,
    intro `role=dialog aria-modal` + Esc/Enter, fokusring, `prefers-reduced-motion` + egen "Calm
    motion", "Large text". Bra. `#game-screen:has(…)` (527) kräver Safari 15.4+/Chrome 105+ — äldre
    visar bara märket kvar, ingen skada.

18. **Städning före merge till main:** `natt/p_*.py` är engångspatchar (NATTLOGG säger så själv) —
    radera eller flytta. `meny-installningar.png`: "HOW TO PLAY"-knappen ser avklippt ut i kortets
    nederkant — kolla på riktig telefon.

## Deploy-beredskap (NATTLOGG "Deploy")

- **Stegen är rätt:** `vercel deploy --yes` (preview) → `natt/fjarrprov.js <preview>` → telefon-
  test (hospital, paus, ljud, helst iOS) → `node quizcli.js deploy --ja` → `fjarrprov.js` mot prod →
  `curl -s https://quiz-rush-game.vercel.app/ | diff index.html -`. Lägg till efter prod:
  `curl -s https://quiz-rush-game.vercel.app/api/generate` ska ge `"hasKey":true`, och ett riktigt
  AI-prov (PDF/text) från telefonen — fjarrprov testar inte AI.
- **`GEMINI_API_KEY` bara i Production:** preview svarar `no_key` (503) och klienten faller
  tillbaka på meningsklipparen med synlig orsak. Konsekvens: AI-vägen provas första gången i prod.
  Det är acceptabelt (koden i `api/generate.js` är orörd sedan 2026-09-17), men gör AI-provet
  direkt efter prod-deployen. Nyckeln ska inte läggas i preview enbart för provet.
- **`.vercelignore`:** `public`, `server.js`, `package.json`, `.env.local`, `uploads`, `quizcli.js`,
  `natt`, `skarmbilder`, `NATTLOGG.md`, `README.md` m.fl. ignoreras ✓; `models/CREDITS.md` deployas
  (bra, se 🟠 4); `fjarrprov.js` kontrollerar 404 på de känsliga filerna ✓. `vercel.json`
  `maxDuration 60` ligger inom Hobby-taket.
- **`sw.js` v2→v3** med `skipWaiting`+`clients.claim`: besökare online får nya `index.html` direkt
  (network-first), gamla cachen raderas vid activate, inga mixrisker (`js-gltfloader.js` network-
  first, CDN versionslåst, `Vulture.glb` bara död cache). Den som startar OFFLINE får v2-skalet tills
  nätet finns — förväntat. Ingen timeout på network-first: på dåligt nät väntar starten på nätet
  (fanns före).
- **GitHub Pages-kopian** (origin main på `marcdshark666/QuizRush`): merge + push publicerar där
  direkt. Kontrollera också i Vercel om projektet är Git-kopplat — då deployar merge till main prod
  automatiskt, och CLI-deployen blir dubbel (ofarligt, men räknas mot 100/dygn).
- **Hemligheter:** historiken ren (se tabellen). `.env.local` innehåller `VERCEL_OIDC_TOKEN` och
  `GEMINI_API_KEY` lokalt — ligger i `.gitignore` och `.vercelignore` ✓.

## Bedömning av natten i stort

Ljuspoolen, delad `QRStudio`-renderare, delad AudioContext som aldrig stängs, sRGB på markerna och
`_end`-spärren är riktiga förbättringar med tydliga mätningar bakom. Den procedurella draken läser
som drake (dragon.png), isbjörnen är tydligt vit med ansikte, stadens fasader med fönster/neon lyfter
staden. Sjukhusvärlden är komplett (kuliss, jagare, låt, ljud, demofrågor, resultattexter, skylt-
cache, EKG-duk delad mellan väggmonitorer och säng) och sakligt/respektfullt hållen; dess svagheter
är belysning (7) och dörrlogiken (6). Koden följer husets mönster (prototype-tillägg, PLUS-hakar som
inte rör originalet, try runt varje del). Hotspots som Opus själv pekar ut (525 kB enfil, `_animate`-
if-kedja) kvarstår och är inte deploy-frågor.
