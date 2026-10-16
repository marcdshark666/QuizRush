# Quiz Rush — teknisk rapport

Skriven av `quizcli.js` 2026-10-17 01:11:06.
**0 fel · 1 varningar** över 53 kontroller.

## Statisk hälsokoll — index.html, api och sidhuvudet

- ✓ **index.html läst** — 526.9 kB, 8238 rader
- ✓ **JavaScript-syntax** — 1 inline-block, alla parsar
- ✓ **Unika id:n** — 114 element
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
- ✓ **api/generate.js parsar** — 11.2 kB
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

- ✓ **index.html** — 526.9 kB → 148.5 kB gzip
- ✓ **js-gltfloader.js** — 94.3 kB → 21.4 kB gzip
- ✓ **Första laddningen** — 170.0 kB gzip (modellerna hämtas per värld)
- ✓ **Modeller vid behov** — 9 st, 2518.7 kB totalt
- ! **Tunga modeller** — models/Cobra.glb 811.1 kB

## Rökprov — spelet startat på riktigt i headless Chrome

- ✓ **jungle** — start 165 ms · ANGLE (Google, Vulkan 1.3.0  · 357 objekt · 305 draw calls
- ✓ **underwater** — start 445 ms · ANGLE (Google, Vulkan 1.3.0  · 332 objekt · 263 draw calls
- ✓ **city** — start 107 ms · ANGLE (Google, Vulkan 1.3.0  · 340 objekt · 206 draw calls
- ✓ **snakepit** — start 427 ms · ANGLE (Google, Vulkan 1.3.0  · 175 objekt · 138 draw calls
- ✓ **arctic** — start 88 ms · ANGLE (Google, Vulkan 1.3.0  · 315 objekt · 264 draw calls
- ✓ **ocean** — start 531 ms · ANGLE (Google, Vulkan 1.3.0  · 486 objekt · 393 draw calls
- ✓ **dragon** — start 135 ms · ANGLE (Google, Vulkan 1.3.0  · 346 objekt · 289 draw calls
- ✓ **hospital** — start 142 ms · ANGLE (Google, Vulkan 1.3.0  · 255 objekt · 203 draw calls

## Funktionsprov — tangentbord, repetition, paus, tillgänglighet

- ✓ **Frågan visas**
- ✓ **Alternativ som noder** — ol,ot
- ✓ **Alternativ nåbart för tangentbord** — tabIndex=0 role=button
- ✓ **aria-live på frågan** — polite
- ✓ **Tangentbordet svarar (1 = A)**
- ✓ **Missad fråga sparas med schema** — 1 post(er), nästa 2026-10-16T23:21
- ✓ **Pausar när fliken göms**
- ✓ **Fortsätter när fliken syns igen**
- ✓ **Rekordnyckeln finns**
- ✓ **Spelet går vidare till nästa fråga**
