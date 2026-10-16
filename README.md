# Quiz Rush — Jungle Escape

Ett 3D-löparspel där du pluggar: ladda upp en PDF, klistra in text eller en länk,
och spelet (AI via `api/generate.js`, Gemini gratisnivå) skriver flervalsfrågor.
Rätt svar trycker tillbaka jagaren, fel svar låter den komma ikapp.

Live: <https://quiz-rush-game.vercel.app>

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
node natt/fjarrprov.js https://<adress>         prov mot en publicerad adress
```

Kör Chrome-proven ett i taget — datorn har ont om minne.

## URL-parametrar för prov

`?demo=<värld>&dist=N` autostartar demot · `&selftest=1` självtest för quizcli ·
`&bench=1` fast kvalitet och ingen servicearbetare · `&debug=1` fiendens läge i titeln ·
`&figurprov=1` kontrollerar figurernas geometri efter sammanslagning.
