# NATTLOGG — Quiz Rush, nattkörningen 2026-10-16/17 (CK-20261016-quizrushnatt)

Gren: `natt-opus` (från `main` ec0f1ef). En annan agent kan ta över härifrån:
läs "Status", "Mätvärden" och "NÄSTA STEG FÖR FABLE-GRANSKNING".

## Status

- [x] Fas 1 — audit & mätning (baseline i `natt/bench-fore.json`, bilder i `natt/fore/`)
- [x] Fas 2 — prestanda (ljuspool, ingen punktskugga, Lambert, sRGB-marker, delad förhandsrenderare)
- [x] Fas 3 — figurer & monster (procedurell drake, isbjörn, löpareffekter)
- [x] Fas 4 — miljöer (världsegna djur, bakgrund i skärmformat, stadsfasader, lava, ljusfärger, exponering)
- [x] Fas 5 — sjukhusvärlden `hospital`
- [x] Fas 6 — UX (paus/ljud-knappar, inställningar, intro, svep-hopp, butiksmeny, streak flyttad)
- [x] Fas 7 — kvalitetsgrindar gröna (se nedan)
- [ ] Fas 8 — deploy (se "Deploy" längst ned)

## Nya verktyg

- `quizcli.js bench [--all] [--sek 6] [--gpu] [--json f]` — egen CDP-klient (Node 24 WebSocket, ingen
  puppeteer), riktig tid, SwiftShader 412×915: fps, p50/p95, anrop, trianglar, ljus, shaders, heap, konsolfel.
- `quizcli.js shots [--all] [--vanta ms] [--dist n]` — mobilskärmbilder @2x → `skarmbilder/`.
- `quizcli.js soak [--min 10]` — robotspelare (80 % rätt), byter värld vid varje omstart, mäter heap/canvas.
- `quizcli.js report --all --bench` — allt till RAPPORT.md.
- `natt/ux-prov.js` — intro, pausknapp, ljudknapp, musiken efter paus, ljud i runda två.
- `natt/fjarrprov.js <https-adress>` — prov mot en publicerad adress (filer, alla världar, SW).
- `natt/exp*.js` — kostnadsexperiment (vad kostar skuggor/ljus/pixlar).
- Fällor: CDP måste ta Chromes första flik (ny flik = bakgrund, rAF ~1 fps). `curGame` är `let`.

## Mätvärden (SwiftShader, 412×915, dpr 1 — fps är jämförbara, inte upplevda)

| värld | före fps | efter fps | före ljus | efter ljus | anrop före→efter |
|---|---|---|---|---|---|
| jungle | 2.0 | 5.5–10 | 29 (2 skugg) | 8 (1) | 279→302 |
| underwater | 2.3 | 9.7–13 | 26 | 10 | 273→241 |
| city | 0.7 (smoke timeout) | 6.5–9.8 | **75** | 11 | 213→191 |
| snakepit | 3.3 | 10.2–11 | 27 | 11 | 157→135 |
| arctic | 3.0 | 9–11 | 26 | 10 | 255→240 |
| ocean | 2.7 | 8–9 | 26 | 10 | 338→351 |
| dragon | 4.3 | 7.7–8.3 | 28 | 10 | 242→252 |
| hospital | — | 9.5–10.7 | — | 10 | 226 |

Spannet = två körningar (datorn var under minnestryck; den lägre siffran är från slutrapporten).
Modeller 3609 → 2519 kB (Vulture.glb borttagen). Första laddning 143.5 → 168.8 kB gzip (sjukhus + drake + UX i koden).

## Kvalitetsgrindar (slutkörning `report --all --bench`)

- audit 20/0 fel · models 10/0 · size 5/0 fel (1 varning: Cobra.glb 811 kB, fanns före)
- smoke --all: **8/8 världar utan konsolfel** · prov 10/10 · bench 8/8 utan konsolfel
- soak 10 min, 15 omstarter genom alla världar: heap 11.6 → 13.0 MB (+1.4), högst 1 canvas, inga konsolfel
- UX-prov 12/12 (intro, paus, musik tickar efter paus, ljudkontext lever i runda två)
- Skärmbilder granskade: `skarmbilder/<värld>.png`, `meny.png`, `meny-installningar.png`, `intro.png`, `paus.png`, `resultat.png`

## Vad som ändrats (index.html om inget annat sägs)

1. **Ljuspool**: facklor/gatlyktor/takljus är `_fackla`-positioner; 3 (mobil) / 4 riktiga PointLights flyttas till närmaste (`_fordelaLjus`, mjuk viktning så inget poppar). Fast antal → ingen shaderomkompilering.
2. Spelarljuset kastar inte skugga; solkarta 1024 + PCF på mobil; `_lattare`: matt sammanslagen kuliss → Lambert.
3. **`_noiseTexture` sRGB** — markerna var urblekta i alla världar.
4. Kvalitetsvakten: pr ned till 1 → skuggor av → pr 0,75 (avstängd i `?bench`).
5. Bakgrundsduken har skärmens proportioner (`_bgStorlek`), allt i `_bgDraw` relativt; sjukhus i `_bgSjukhus`.
6. Världsegna djur (`_animalsVarld`): fiskstim, duvor, gamar, snögäss, fladdermöss.
7. Ljud: delad AudioContext stängs aldrig (förut tyst RUN AGAIN), ambientkällor stoppas i `destroy`, `engine.pause/resume/_seqTick`, `QRLjud` (musik/effekter/tyst), fever-ljud skapar inte nya kontexter, `_end` kan inte köras två gånger (mynt dubbelräknades inte heller längre).
8. `QRStudio`: en WebGL-renderare för butik + hjälte (förut 24 kontexter).
9. Drake: `_buildDragonEnemy` + `_animDrake`; isbjörn utan textur + ögon/nos; snöboll i arktis; stadsfasader (`_fasadMat`) + neon; lava/eld inte vit.
10. Löpareffekter (`_spelarFx`): kontaktskugga, röd träffblixt, Fever-puls, gnistor.
11. **Sjukhuset**: se blocket `// SJUKHUSET` (väggar/tak/linjer i marktilen, dörrar/skyltar/flimmer via `obj.upd`, hinder rullstol/halkskylt/medicinvagn, `_buildBedEnemy`, låt `hospital`, ambient, fiendeljud, `DEMO_QUESTIONS_SJUKHUS`).
12. UX: `#qr-sido` (paus/ljud), inställningskort, intro (`quizrush_intro`), svep upp = hopp, `quizrush_vy` (stor text, lugn rörelse), skakning av vid lugn rörelse, världsmärket döljs under frågan.
13. `sw.js` CACHE v2→v3. `.vercelignore` fick NATTLOGG.md, natt, skarmbilder, README.md m.m. (raderna för package.json/server.js orörda).

## NÄSTA STEG FÖR FABLE-GRANSKNING

**Osäkert / värt en kritisk blick**
- `_fordelaLjus`: fönster ±22 runt z=−2. Vid snabb fart (fever 12 u/s) kan byten synas som ljusskiften på marken — granska i riktig mobil.
- `_lattare` byter material efter sammanslagning: Lambert ignorerar `scene.environment`. Jämför `natt/fore/` med `skarmbilder/` — vissa ytor blev ljusare/plattare.
- sRGB-fixen i `_noiseTexture` ändrade ALLA marker (mörkare, mer mättat). Färgsättningen i `WORLDS` var tidigare kalibrerad mot det felaktiga. Jag justerade djungel/arktis/sjukhus; underwater/ocean/snakepit/dragon är bara granskade på bild.
- Sjukhusets svängdörrar och skyltar placeras en gång i första chunken (z −22/−70, −6/−46) — slingan är 95 enheter, så mönstret upprepas var ~15 s. Skyltarna byter avdelning varje varv; dörrarna gör det inte.
- `QRStudio` drawImage från en WebGL-duk med `preserveDrawingBuffer:false` — fungerar i Chrome eftersom kopian sker i samma task; verifiera i Safari/iOS.
- `launchGame` skrivs om i PLUS-blocket (intro). Allt som anropar `new QuizGame` direkt (RUN AGAIN) går förbi introt — avsiktligt.
- Fiendeljus/spelarljus färgas per värld i `_lights` — polisernas sirener har egna ljus; kontrollera att stadens röda boulderLight inte konkurrerar.

**Kodkvalitet / hotspots**
- `index.html` är nu ~525 kB / ~8 000 rader. Sjukhus och drake ligger som `JungleEngine.prototype`-tillägg före `QUIZ GAME` — naturliga kandidater att bryta ut till egna filer om bygget någonsin får ett steg.
- `_animate` har växt: världsblocket är en lång if-kedja; sjukhus/drake har egna metoder, de gamla världarna inte.
- `natt/p_*.py` är engångspatchar (spårbarhet), inte verktyg — kan raderas.
- Draw calls ligger kvar på 135–351; nästa stora vinst är instansering av bubblor (underwater/ocean) och att baka jungle-kulissen per större segment.
- Cobra.glb (811 kB) är fortfarande tyngst — kandidat för draco/meshopt eller texturkrympning.

## Deploy

Se slutet av körningen (uppdateras nedan).

**Läge 2026-10-17:** alla grindar gröna, allt committat på `natt-opus` (inte pushat).
Vercel-CLI inloggad (`mkjonssonpf-7408`, auth i `%APPDATA%\xdg.data`). `GEMINI_API_KEY` finns
bara i **Production** (inte Preview) — en preview får därför AI-felet `no_key` och faller
tillbaka på meningsklipparen. **Preview-deployen nekades av auto-läget ("Production Deploy")**
— den kördes aldrig. Inget är publicerat. Git-historiken är skannad: ingen `.env` och ingen
`AIza…`-nyckel i någon commit.

**Så publicerar Marc (eller en agent när Marc godkänt i sina inställningar):**
```
cd "E:\CHAT-RTX\CLAUDECODE GENERAL BRAIN\APP ideas\quiz-runner"
git checkout natt-opus
set XDG_DATA_HOME=%APPDATA%\xdg.data
npx --yes vercel@latest deploy --yes                 (preview, ger en https-adress)
node natt\fjarrprov.js https://<preview-adressen>     (alla 8 världar, SW, att natt/ inte publiceras)
node quizcli.js deploy --ja                           (produktion, quiz-rush-game.vercel.app)
node natt\fjarrprov.js https://quiz-rush-game.vercel.app
```
Verifiera live med hel fil, inte grep: `curl -s https://quiz-rush-game.vercel.app/ | diff index.html -`.
GitHub Pages-kopian (origin main) uppdateras först när `natt-opus` slås ihop i main och pushas — gör inte det förrän Vercel-versionen är verifierad.

## Granskningsrättning 2026-10-17 (CK-20261017-quizrushratt)

Backup: git-taggen `fore-fable-ratt`. Åtgärdat ur `FABLE-GRANSKNING.md`:
- 🟠1 Nedräkningen står still i paus; timern startas bara av nedräkningen (`_timerKord`), `_startTimer` rensar alltid förra intervallet.
- 🟠2 `fortsatt()` efter `_slut` släpper bara pausen, motorn startas inte om under resultatskärmen.
- 🟠3 `_animate` sparar `this._raf`; `pause()`/`destroy()` avbryter den → aldrig två rAF-kedjor.
- 🟠4 "Credits & licences" i inställningskortet (Poly by Google, J-Toastie CC BY 3.0, Quaternius CC0, three.js MIT, länk till models/CREDITS.md).
- 🟠5 `getDocument({data,isEvalSupported:false})` (CVE-2024-4367). PDF-läsningen provad med `natt/prov.pdf`.
- 🟡 Dörrarna står öppna när löparen passerar och slår igen framför hen (ljudet då); sjukhustaket 0x7d8c90 + hemisfär .28; "Code Blue" → "Night Shift"/nattskiftets bärare; distraktorn Spine → Radius; iOS: tryck väcker en `interrupted`/`suspended` ljudkontext; fåglarna har längre avsmalnande vingar + stjärt.
- Inte gjort: QRStudio i Safari (🟡9, kräver iPhone), kvalitetsvaktens loop i menyn (🟡12), rate limit i api/generate.js (🟡14), städning av natt/p_*.py (görs före merge).

Grindar efter rättningen (ett kommando i taget): audit 20/0 · models 10/0 · size 5/0 (1 varning Cobra) ·
smoke --all 8/8 utan konsolfel · prov 10/10 · perf hospital 104 ms start, 216 anrop (varning >180, känd) ·
`natt/ux-prov.js` 18/18 (nya: paus under nedräkning, klockan 1 s/s, en rAF-kedja, ingen omstart efter slut, PDF, credits).

### Deploy (oförändrat — kräver Marcs godkännande, auto-läget nekade)
```
cd "E:\CHAT-RTX\CLAUDECODE GENERAL BRAIN\APP ideas\quiz-runner"
git checkout natt-opus
set XDG_DATA_HOME=%APPDATA%\xdg.data
npx --yes vercel@latest deploy --yes                  (preview → https-adress; AI svarar no_key där)
node natt\fjarrprov.js https://<preview-adressen>
node quizcli.js deploy --ja                            (produktion)
node natt\fjarrprov.js https://quiz-rush-game.vercel.app
curl -s https://quiz-rush-game.vercel.app/ | diff index.html -
curl -s https://quiz-rush-game.vercel.app/api/generate      (ska visa "hasKey":true) + ett riktigt AI-prov
```
**Git-koppling:** `vercel project inspect` visar inte om projektet är kopplat till GitHub
(`marcdshark666/QuizRush`). Kontrollera i Vercels dashboard → Settings → Git INNAN `natt-opus`
slås ihop i `main`: är det kopplat publicerar en push till main produktion direkt (och GitHub
Pages-kopian likaså). Projektinställningen säger "Framework Preset: Express" men `vercel.json`
har `framework: null`, som vinner.


## QUIZ RUSH PRO 2026-11-24 (The All Knower, på Marcs begäran «gör den till den bästa»)

Backup: git-taggen `fore-allvetaren-20261124`. Allt committat lokalt på `main`, inget pushat, inget publicerat.

Det som ändrades i spelets kärna (resten ligger i blocken QUIZ RUSH PRO och SPRÅK sist i `index.html`):
- `QuizGame._answer`: efter fel svar anropas `_forklara` (klockan stannar, `_forklarar`), annars som förut.
- `QRTid(qs,diff)`: tid per fråga i stället för en fast klocka. `_kryp` skalar jagarens kryp så att en hel runda ger samma sträcka som förut.
- `cleanup()` är idempotent (två städningar stängde ljudkontexten två gånger: InvalidStateError) och sätter `_slut`.
- `extractOffice`: .docx/.pptx läses som zip med `DecompressionStream`, inget bibliotek.
- `launchGame(q,{kalla,titel})`: `kalla` är `ny` (sparas i biblioteket), `bib`, `igen`, `ovning`, `demo`, `fardig`.
- `api/generate.js`: frågorna ska stå på egna ben (aldrig «enligt texten»), fyra olika alternativ krävs, enkel spärr per IP (40 anrop per 10 min). **Inte provat mot Gemini**: `quizcli ai` hittade ingen nyckel lokalt.

Fällor:
- Språkmodulen jämför textnoder med blanksteg hopslagna. Ett mönster med två mellanslag träffar aldrig.
- Zoner med spelarens eget material har klassen `qr-egen` (eller står i `UNDANTAG`) och översätts aldrig.
- Proven kör på engelska: `?demo`, `?selftest` och `?bench` ger engelska om inget språk är sparat.
- `sw.js`: CACHE höjd till `quizrush-v4`.

Grindar 2026-11-24: audit 20/0 · smoke --all 8/8 · prov 20/20 · ux-prov 18/18 · pro-prov 58/58 · soak 4 min utan läcka eller konsolfel.
Bänken (SwiftShader, datorn hårt belastad): gamla versionen 4,8 fps, nya 7,7 fps i djungeln under samma förhållanden, alltså ingen försämring.

Inte gjort: riktig telefon (allt är provat i headless Chrome), AI-anropet med den nya mallen, deploy.

### Oberoende granskning 2026-11-24 (Opus, läste hela diffen) och rättning
Inget som kör kod hittades: allt material ritas med textContent. Tolv fynd rättade:
biblioteket kunde tömmas vid full lagring (nu skrivs inget och det gamla ligger kvar), en delningslänk lade in quiz utan att fråga (nu `confirm`),
tre reguljära uttryck utan bakstreck (`/s+/g` i titeln och i `api/generate.js`), återställningen är allt-eller-inget, repetitionsbanken släpper de äldsta posterna vid full lagring,
Enter på «Dålig fråga» i förklaringsrutan, uppläsningen tystnar vid paus, rundans bibliotekskälla följer spelobjektet (`g._bib`), attribut i språkmodulen,
PowerPoint-anteckningar kopplas via `_rels`, delad text cachas aldrig av `sw.js`, spärren i API:t litar på Vercels egna huvuden.
Grindar efter rättningen: audit 20/0 · prov 20/20 · ux-prov 18/18 · smoke --all 8/8 · pro-prov 64/64.

## INTRO OCH MENYMUSIK 2026-11-28 (Pixel, v13)
- Introt visas vid varje sidladdning och väntar på START (webbläsaren kräver tryck före ljud). «Starta utan musik» finns.
- Menymusik = valt temas låt (8 teman, samma sekvenserare som i spelet, `window.QRMeny`). Musikreglaget och tyst-läget gäller.
- Prov: `node natt/intro-prov.js` (0 fel; processen avslutas inte själv, kör med timeout), `node natt/intro-spel-prov.js`. Backup `index.html.bak-20261128-intromusik`. Ej deployat, ej committat.
- Gemini/Lyria: enligt tredjepartskällor betald API utan gratisnivå. Inte använt.

## PROFFS-DESIGN 2026-12-25 (site:quiz-runner, Ärende 3)
Marc: "sidan ska inte se vibe-kodad ut … inga emojis från Android eller Apple, våra egna designer".
- `proffs.css` (ny, länkas sist i `<head>` med id `qr-proffs`): en accentfärg (#ff8a1f), neutrala ytor, 1 px kanter i stället för glöd/3D-kanter, rubriker i normal skiftläge via CSS (texterna och ordlistan SV är orörda), segmenterade flikar, lugn flikrad. Spelet (#game-screen) behåller sina färger.
- `egna-ikoner.js`: egen linjeikonuppsättning `LIN` (89 namn, 24x24, streck 1.8, currentColor). Utanför spelet används linjeikoner (stilla i vila, egen rörelse vid hovring/fokus, plopp när något väljs); inne i spelet och i `.qri-farg` de färgade figurerna. Flikradens etiketter läggs i `span.qr-etikett` (samma textnod).
- Eget märke `ikon.svg` (favicon i stället för emojin 🏃, sidhuvud, intro). `icon-192.png`/`icon-512.png` var en telefonemoji: nu ritade från märket (`node natt/design/appikon.js`). `sw.js` CACHE v12 med de nya filerna.
- Av: `?design=gammal`. Backuper: `*.bak-20261225-proffs`. Bilder: `skarmbilder/design/` (fore-/efter-/slut-). Pinterest-inspiration: `natt/design-inspo/` (publiceras inte).
- Bugg rättad: resultatets "Tid" blev negativ (total-left, men rätt svar ger bonustid). Nu `curGame._gatt` (spelade sekunder). Prov `node natt/design/tidprov.js`.
- `natt/figur/figur-prov.js` anpassat: galleriet med färgfigurer ligger i `.qri-farg`; två nya PROFFS-kontroller.
Grindar: audit 20/0 · smoke --all 8/8 · prov 20/0 · pro-prov 64/0 · ux-prov 18/18 · figur-prov 101/0 · tidprov OK. Inte publicerat.

## EFTER KVOTSTOPPET 2026-12-25 kl 10–12 (Quiz Rush agent, Fable)
Commit aec3b7f kallades «felfri (2000 scenarier)» men hela körningen efter de sista rättningarna var aldrig gjord: omkörd kl 10:32 gav den 129 av 2000 med fel.
- Riktiga appfel, rättade i `index.html` (`natt/scen/patch-efterkvot.cjs`, backup `index.html.bak-20261225-efterkvot`):
  PDF-tabellrad som bryts mitt i ett avstavat ord («armtr-» + «ycksindex»); `detectLanguage` kastade långa stycken med «(1789)» och gav okänt språk
  för svensk text när norskan kom nära, och engelska källistor avgjorde språket; flera fotnoter i rad («.[2][1]»); Wikipedias fotnotsrader och källrader med lång författarlista över 600 tecken.
- Falsklarm i provet, rättade (`natt/scen/patch-prov-efterkvot.cjs`): nyckelmeningar tagna ur författarrader, källistor och stycken efter slutrubrik («Om innehållet», «Tipsa & dela»),
  «function (» i löptext räknat som kod, bindestreck som står så i källan, scenarier vars stoff bara är källistor/länklistor, scenario 33 (riktig sida = ren länklista), modellsimulatorn klippte mitt i «150 000».
- Grindar efteråt: 2000/2000 scenarier utan fel (24 609 frågor, `natt/scen/korning-1125.log`) · figurprov 101/0 · audit 20/0 · prov 20/0 · pro-prov 64/0 · ux-prov 0 fel. `sw.js` v12.
- Känd begränsning: inklistrad sida som BARA består av en källista behåller några menyrader (färre än tre textstycken, då klipps inget).
- Inte gjort: deploy (kräver Marcs ja), riktig telefon, riktigt Gemini-anrop.
