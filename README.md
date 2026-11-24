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
