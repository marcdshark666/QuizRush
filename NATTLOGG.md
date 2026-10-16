# NATTLOGG — Quiz Rush, nattkörningen 2026-10-16/17 (CK-20261016-quizrushnatt)

Gren: `natt-opus` (utgår från `main` ec0f1ef). Inget pushat, inget deployat förrän
alla grindar är gröna. En annan agent kan ta över härifrån: läs "Status" och "Nästa steg".

## Status (uppdateras löpande)

- [x] Fas 1 — audit & mätning (baseline nedan, skärmbilder i `natt/fore/`)
- [ ] Fas 2 — prestanda
- [ ] Fas 3 — figurer & monster
- [ ] Fas 4 — miljöer
- [ ] Fas 5 — sjukhusvärlden
- [ ] Fas 6 — UX / tillgänglighet / robusthet
- [ ] Fas 7 — kvalitetsgrindar
- [ ] Fas 8 — avslut, rapport, deploy

## Nya verktyg (quizcli.js)

`--dump-dom` kör med virtuell tid och kan inte mäta fps. Nytt: en egen CDP-klient
(Node 24 har WebSocket inbyggt, ingen puppeteer) som kör sidan i RIKTIG tid i
headless Chrome med SwiftShader (processorn renderar — pixel- och ljuskostnad syns
tydligt, ett hyggligt ombud för mobil-GPU):

- `node quizcli.js bench [--all] [--sek 6] [--gpu] [--json fil]` — fps, p50/p95 bildrutetid,
  draw calls, trianglar, antal ljus (och skuggljus), shaderprogram, JS-heap, konsolfel.
- `node quizcli.js shots [--all]` — mobilskärmbilder 412×915 @2x → `skarmbilder/<värld>.png` (+ `meny.png`).
- `node quizcli.js soak [--min 10] [--world w]` — robotspelare (svarar 80 % rätt, startar om i nästa
  värld när rundan tar slut) och mäter heap/geometrier/texturer/canvas över tid.

Viktigt: CDP måste ansluta till Chromes FÖRSTA flik — en flik från `Target.createTarget`
räknas som bakgrund och rAF stryps till ~1 fps. `curGame` är en `let` på toppnivå, inte
`window.curGame` — läs den med `typeof curGame!=='undefined'`.

## Fas 1 — baseline (före)

`audit` 20/0 fel · `models` 11/0 fel · `size` 143.5 kB gzip första laddning, varning tunga
modeller (Cobra 811 kB, Vulture 1090 kB) · `smoke --all`: 6/7, **city föll på timeout (54 s)**.

Bänk, SwiftShader 412×915 dpr 1 (`natt/bench-fore.json`):

| värld | fps | p50 ms | anrop | tri | ljus (skugg) |
|---|---|---|---|---|---|
| jungle | 2.0 | 567 | 279 | 34 068 | 29 (2) |
| underwater | 2.3 | 300 | 273 | 17 970 | 26 (2) |
| city | 0.7 | — | 213 | 29 660 | **75** (2) |
| snakepit | 3.3 | 267 | 157 | 15 124 | 27 (2) |
| arctic | 3.0 | 317 | 255 | 15 425 | 26 (2) |
| ocean | 2.7 | 367 | 338 | 24 004 | 26 (2) |
| dragon | 4.3 | 217 | 242 | 15 132 | 28 (2) |

Riktig GPU (RTX 4090) ger 60 fps vsync-låst i alla — oanvändbart som jämförelse.

## Fas 1 — brister, prioriterade

**P0 (prestanda/krasch)**
1. **Varje fackla/gatlykta är en egen PointLight** — 26–75 dynamiska ljus. Varje ljus loopas
   per pixel i varje upplyst material. Det är den verkliga mobilbromsen (inte draw calls).
2. **Spelarens PointLight kastar skugga** = kubskuggkarta = 6 extra scenpass per bildruta.
3. **Butiken och hjälteskärmen skapar 12 + 12 levande WebGL-kontexter** (en per kostymkort),
   med rAF-loopar som aldrig stoppas. Chrome tillåter ~16 → äldre kontexter (spelets!) tappas.
4. **Ljudet dör efter första rundan:** `destroy()` stänger `audioCtx`, som är den delade
   `window._sharedAudioCtx` — nästa runda (RUN AGAIN) får en stängd kontext och blir tyst.
   Ambientljudens loopande brus-källor stoppas aldrig.
5. **Fever-ljuden skapar en NY AudioContext varje gång** (`_playFeverSound/_playFeverEndSound`) — läcka, Chrome-tak ~6.
6. **Paus (PLUS) anropar `engine.audio`/`_stopSong` som inte finns** → ljudet fortsätter under paus,
   och sekvenseraren dör (den slutar ticka när `running=false`) så musiken kommer aldrig tillbaka.

**P1 (grafik/miljö)**
7. Fel djur i fel värld: flamingo/papegoja/stork + apor + fjärilar i ALLA världar (flamingo under vattnet, papegojor i staden/arktis).
8. Bakgrundsduken (512×256) sträcks till stående mobilformat: solen blir en lodrät ellips (snakepit), ljusstrålarna blir mörka pelare (underwater/ocean).
9. Staden: 75 ljus bränner ut husen till rosa, inga fönster syns.
10. Arktis: överexponerat/urblekt, isbjörnen ser genomskinlig/grå ut.
11. Draken (gam-GLB) läser som en brun höna, inte en drake.
12. Streak-pillen syns som spöke bakom frågerutan (överlappar).

**P2 (UX/a11y)**
13. Ingen ljudknapp/mute/volym. 14. Ingen onboarding första gången. 15. Butikens bottenmeny:
RANKS/HERO saknar onclick. 16. "PLAY JUNGLE DEMO" startar vald värld (fel etikett).

## Nästa steg

Fas 2: ljuspool (fast antal PointLights som följer närmaste facklor), ingen punktskugga,
skuggkarta 1024 på mobil, bakgrund "cover", världsspecifika djur, delad förhandsrenderare.
