# Quiz Rush — Jungle Escape

Ett 3D-löparspel där du pluggar: ladda upp en PDF, klistra in text eller en länk,
och spelet (AI via `api/generate.js`, Gemini gratisnivå) skriver flervalsfrågor.
Rätt svar trycker tillbaka jagaren, fel svar låter den komma ikapp.

Live: <https://quiz-rush-game.vercel.app>

## Studieverktyget (QUIZ RUSH PRO, 2026-11-24)

- **Material:** PDF, Word (.docx), PowerPoint (.pptx, med talarens anteckningar), TXT, Markdown, en länk eller inklistrad text. Installerad som app tar spelet emot delad text och delade länkar.
- **Biblioteket:** varje quiz sparas i telefonen (`quizrush_bibliotek`) och spelas igen utan nät och utan AI. Svagaste och nya frågor väljs först. Byt namn, dela som länk (quizet ligger packat efter `#q=` och skickas aldrig till någon server), exportera som fil eller till Anki (TSV), läs som kort, blanda alla quiz.
- **Lärandet:** efter ett fel svar stannar klockan och en ruta visar rätt svar och förklaringen. En dålig AI-fråga tas bort med ett tryck. Resultatet visar svaga områden och «öva på mina fel». Studieläge utan klocka och liv.
- **Rättvisa:** alternativen och frågorna blandas om varje runda. Klockan får tid per fråga efter svårighet och textlängd (förut 45–90 s för hela rundan, oavsett 10 eller 50 frågor), och jagarens kryp skalas efter det.
- **Livlinor:** 50:50 och frys klockan (tangent 5 och 6).
- **Vanan:** dagar i rad, dagsmål, veckodiagram, märken, repetition av missade frågor från hemskärmen.
- **Färdiga quiz:** geografi, rymden och vetenskap på svenska och engelska, utan uppladdning.
- **Språk:** svenska eller engelska i gränssnittet (🌐 överst). Frågorna följer materialets språk.
- **Data:** allt ligger i webbläsarens lagring. Säkerhetskopia och återställning finns i inställningarna.

## Miljonärsläget (2026-12-26)
Två knappar under «Spela nu» → SNABBSPEL: **Miljonärsstegen** (15 frågor, en per nivå, 1 000 kr → 1 000 000 kr, svårigheten stiger för varje rätt svar, ett fel avslutar rundan, säkra nivåer 5 = 10 000 kr och 10 = 100 000 kr) och **Miljonär: övning** (slumpade frågor från alla nivåer, så många som spelaren valt).
- Frågorna är EGENSKRIVNA i miljonärsprogrammets stil (inte programmets riktiga frågor). Källa: `miljonar/raw/<kategori>-N.txt`, en rad `nivå|fråga|rätt|fel1|fel2|fel3`. `node miljonar/bygg.mjs` validerar, tar bort dubbletter, svar som står i frågan och rader i `miljonar/borttagna.txt` (faktagranskningen), och skriver `miljonar/d/meta.json` + `L<nivå>-<skärva>.json` (ca 70 frågor per skärva, hämtas först när de behövs).
- Frågor man fått sparas som hashar i `quizrush_miljonar_sedda` så nästa runda ger nya frågor tills nivån är genomgången (då börjar den om).
- Kod: `miljonar.js` (läses före spelet; krokar i QuizGame installeras första gången läget startas). Prov: `node natt/val/milj-prov.js` (30 kontroller).
- `miljonar/raw`, `bygg.mjs` och granskningsfilerna publiceras inte (`.vercelignore`); bara `miljonar/d/*.json` och `miljonar.js` följer med.

## Världar (alla gratis)

| id | värld | jagare |
|---|---|---|
| jungle | Jungle | rullande stenblock |
| underwater | Underwater | haj (GLB) |
| city | City Chase | tre poliser (GLB) |
| snakepit | Snake Pit | kobra (GLB) |
| arctic | Arctic | isbjörn (GLB, egen päls) |
| ocean | Deep Ocean | späckhuggare (GLB) |
| dragon | Dragon Lair | procedurell drake (sedan 2026-10-16) |
| hospital | Hospital | skenande sjukhussäng + nattskiftets bärare (ny 2026-10-16) |

## Filer

- `index.html` — hela spelet (three.js r128 från cdnjs, pdf.js, allt annat inline).
- `js-gltfloader.js` — GLTFLoader r128 (lokal kopia).
- `models/` — GLB-modeller, licenser i `models/CREDITS.md`.
- `api/generate.js` — Vercel-funktion som anropar Gemini (`GEMINI_API_KEY` i Vercels miljö).
- `sw.js` + `manifest.webmanifest` — offline/PWA. Höj `CACHE` i `sw.js` när skalet ändras.
- `quizcli.js` — verktygsbältet (publiceras inte).

## Verktyg

```
node quizcli.js audit | models | size          statiska kontroller
node quizcli.js smoke --all                     startar varje värld i headless Chrome
node quizcli.js prov                            funktionsprov (tangentbord, repetition, paus)
node quizcli.js bench --all                     riktig fps/anrop/ljus per värld (CDP, SwiftShader)
node quizcli.js shots --all                     mobilskärmbilder → skarmbilder/
node quizcli.js soak --min 10                   robotspelare, mäter minnesläckor
node quizcli.js report                          allt → RAPPORT.md
node quizcli.js deploy --ja                     produktion på Vercel (bara med --ja)
node natt/ux-prov.js                            intro, paus, ljud, runda två
node natt/pro-prov.js                           bibliotek, studieläge, import, länk, Word/PowerPoint, språk, märken (58 kontroller)
node natt/pro-foto.js sv|en                     skärmbilder av hemskärm, förklaringsruta och resultat
node natt/pro-sprak.js                          listar texter som ännu står på engelska i svenskt läge
node natt/fjarrprov.js https://<adress>         prov mot en publicerad adress
```

Kör Chrome-proven ett i taget — datorn har ont om minne.

## URL-parametrar för prov

`?lang=sv|en` väljer språk · `?noshuffle=1` blandar inte alternativen · `?demo=<värld>&dist=N` autostartar demot · `&selftest=1` självtest för quizcli ·
`&bench=1` fast kvalitet och ingen servicearbetare · `&debug=1` fiendens läge i titeln ·
`&figurprov=1` kontrollerar figurernas geometri efter sammanslagning.

## Världen (2026-12-27)
Spelläge med bild- och textfrågor från hela världen (ca 11 000 frågor, 13 språk) ur Wikidata/Wikipedia/Commons. `node varld/bygg.mjs` bygger varld/d/ (offline, ingen AI, cache i varld/cache/ checkas inte in); klient: varld.js; prov: natt/varld-prov.js. Bilder hotlinkas från upload.wikimedia.org (fria Commons-licenser, "Foto: Wikimedia Commons").

## Dagens nya frågor och animationer (2026-12-28)
- **Dagens nya frågor:** knappen på hemskärmen (`dagliga.js`) spelar ca 10 nya frågor per dag ur `dagliga/d/YYYY-MM-DD.json` (+ `index.json`). Byggs av `node dagliga/dagligt.mjs` ur Open Trivia DB (CC BY-SA 4.0, engelska, 1 anrop / 5 s) och Wikidata (CC0, svenska huvudstads- och världsdelsfrågor). Ingen AI, ingen översättning (översätt-knappen finns i spelet), inga nycklar. Dedupe mot alla befintliga banker med samma hash som `miljonar.js`; olämpliga frågor filtreras. Sedda frågor ligger som hashar i `quizrush_dagliga_sedda`, «NY»-märke tills dagens är spelade. Källrad med länkar på hemskärmen och resultatskärmen.
- **Daglig körning:** schemalagd uppgift `QuizRush-Dagliga-Fragor` (07:30, vanlig användare) kör `node dagliga/dagligt.mjs --publicera`: bygg, prov, backup-tagg `fore-deploy-...`, commit av bara `dagliga/d`, vanlig push, `quizcli deploy --ja` (hoppas över om någon annan har ocommittade ändringar i spelfilerna). Logg: `dagliga/logg.txt`.
- **Animationer:** `anim.css` + `anim.js` (MutationObserver, ingen ändring av spelets logik): puls/skak på rätt/fel, fråge- och alternativövergång, poängräknare, facit, resultatskärm, knapptryck, confetti vid FEVER och bra resultat. Av vid `prefers-reduced-motion`, dataspar, svag enhet eller `quizrush_vy.lagfx`.
- Prov: `node natt/dagliga-prov.js` (`--bara-data` utan webbläsare).
