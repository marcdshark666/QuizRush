# Quiz Rush — teknisk rapport

Skriven av `quizcli.js` 2026-11-24 18:26:37.
**0 fel · 1 varningar** över 56 kontroller.

## Statisk hälsokoll — index.html, api och sidhuvudet

- ✓ **index.html läst** — 631.6 kB, 9591 rader
- ✓ **JavaScript-syntax** — 1 inline-block, alla parsar
- ✓ **Unika id:n** — 127 element
- ✓ **CDN versionslåsta** — 3 externa resurser
- ✓ **Inga nycklar i klienten** — AI:n går via api/generate.js
- ✓ **Zoom tillåten** — viewport låser inte skalan
- ✓ **prefers-reduced-motion**
- ✓ **aria-live på frågan**
- ✓ **tangentbord**
- ✓ **global felhanterare**
- ✓ **pausar i bakgrunden**
- ✓ **servicearbetare**
- ✓ **manifest**
- ✓ **pixelRatio taklagd**
- ✓ **Inga TODO/FIXME**
- ✓ **api/generate.js parsar** — 12.9 kB
- ✓ **Nyckeln läses ur miljön**
- ✓ **Modellkedja** — gemini-flash-latest → gemini-3.5-flash → gemini-2.5-flash → gemini-flash-lite-latest
- ✓ **.vercelignore skyddar funktionen** — package.json och server.js deployas inte
- ✓ **Världar** — jungle→boulder underwater→shark city→police snakepit→snake arctic→bear ocean→orca dragon→drake hospital→bed

## 3D-modellerna

- ✓ **Bear.glb** — 703.7 kB
- ✓ **Cobra.glb** — 811.1 kB
- ✓ **Flamingo.glb** — 75.6 kB
- ✓ **Orca.glb** — 115.0 kB
- ✓ **Parrot.glb** — 94.8 kB
- ✓ **PoliceF.glb** — 286.8 kB
- ✓ **PoliceM.glb** — 280.7 kB
- ✓ **Shark.glb** — 75.9 kB
- ✓ **Stork.glb** — 75.1 kB
- ✓ **Summa** — 9 modeller, 2518.7 kB

## Viktbudget — vad tittaren laddar ner

- ✓ **index.html** — 631.6 kB → 183.0 kB gzip
- ✓ **js-gltfloader.js** — 94.3 kB → 21.4 kB gzip
- ✓ **Första laddningen** — 204.4 kB gzip (modellerna hämtas per värld)
- ✓ **Modeller vid behov** — 9 st, 2518.7 kB totalt
- ! **Tunga modeller** — models/Cobra.glb 811.1 kB

## Rökprov — spelet startat på riktigt i headless Chrome

- ✓ **jungle** — start 80 ms · ANGLE (Google, Vulkan 1.3.0  · 365 objekt · 312 draw calls

## Funktionsprov — tangentbord, repetition, paus, tillgänglighet

- ✓ **Frågan visas**
- ✓ **Alternativ som noder** — ol,ot
- ✓ **Alternativ nåbart för tangentbord** — tabIndex=0 role=button
- ✓ **aria-live på frågan** — polite
- ✓ **Tangentbordet svarar (1 = A)**
- ✓ **Missad fråga sparas med schema** — 1 post(er), nästa 2026-11-24T17:36
- ✓ **Pausar när fliken göms**
- ✓ **Fortsätter när fliken syns igen**
- ✓ **Rekordnyckeln finns**
- ✓ **Spelet går vidare till nästa fråga**
- ✓ **Förklaringsruta efter fel svar**
- ✓ **Rutan visar rätt svar**
- ✓ **Klockan står still under förklaringen** — före 166, efter 166
- ✓ **Klockan går igen efter «Got it»**
- ✓ **Blandade alternativ behåller rätt svar**
- ✓ **Klockan räcker till alla frågor** — 173 s för 12 frågor
- ✓ **50:50 tar bort två fel svar** — 2 borta
- ✓ **Frysningen stoppar klockan** — före 166, efter 166
- ✓ **Biblioteket ritas på hemskärmen**
- ✓ **Dagens svar räknas** — {"2026-11-24":[2,0]}
