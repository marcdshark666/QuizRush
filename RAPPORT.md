# Quiz Rush — teknisk rapport

Skriven av `quizcli.js` 2026-10-17 00:49:27.
**0 fel · 1 varningar** över 61 kontroller.

## Statisk hälsokoll — index.html, api och sidhuvudet

- ✓ **index.html läst** — 523.9 kB, 8206 rader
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

- ✓ **index.html** — 523.9 kB → 147.4 kB gzip
- ✓ **js-gltfloader.js** — 94.3 kB → 21.4 kB gzip
- ✓ **Första laddningen** — 168.8 kB gzip (modellerna hämtas per värld)
- ✓ **Modeller vid behov** — 9 st, 2518.7 kB totalt
- ! **Tunga modeller** — models/Cobra.glb 811.1 kB

## Rökprov — spelet startat på riktigt i headless Chrome

- ✓ **jungle** — start 87 ms · ANGLE (Google, Vulkan 1.3.0  · 331 objekt · 286 draw calls
- ✓ **underwater** — start 100 ms · ANGLE (Google, Vulkan 1.3.0  · 321 objekt · 254 draw calls
- ✓ **city** — start 158 ms · ANGLE (Google, Vulkan 1.3.0  · 276 objekt · 219 draw calls
- ✓ **snakepit** — start 94 ms · ANGLE (Google, Vulkan 1.3.0  · 183 objekt · 140 draw calls
- ✓ **arctic** — start 152 ms · ANGLE (Google, Vulkan 1.3.0  · 305 objekt · 256 draw calls
- ✓ **ocean** — start 117 ms · ANGLE (Google, Vulkan 1.3.0  · 399 objekt · 324 draw calls
- ✓ **dragon** — start 102 ms · ANGLE (Google, Vulkan 1.3.0  · 332 objekt · 279 draw calls
- ✓ **hospital** — start 445 ms · ANGLE (Google, Vulkan 1.3.0  · 259 objekt · 206 draw calls

## Funktionsprov — tangentbord, repetition, paus, tillgänglighet

- ✓ **Frågan visas**
- ✓ **Alternativ som noder** — ol,ot
- ✓ **Alternativ nåbart för tangentbord** — tabIndex=0 role=button
- ✓ **aria-live på frågan** — polite
- ✓ **Tangentbordet svarar (1 = A)**
- ✓ **Missad fråga sparas med schema** — 1 post(er), nästa 2026-10-16T22:57
- ✓ **Pausar när fliken göms**
- ✓ **Fortsätter när fliken syns igen**
- ✓ **Rekordnyckeln finns**
- ✓ **Spelet går vidare till nästa fråga**

## Bänk — riktig tid i headless Chrome (412×915, mobilprofil)

- ✓ **jungle** — 5.5 fps · p50 166.7 ms · p95 283.3 ms · 302 anrop · 33 746 tri · 8 ljus (1 skugg) · 15 shaders · 20 MB
- ✓ **underwater** — 9.7 fps · p50 100 ms · p95 150 ms · 241 anrop · 15 174 tri · 10 ljus (1 skugg) · 21 shaders · 13 MB
- ✓ **city** — 6.5 fps · p50 149.9 ms · p95 249.9 ms · 191 anrop · 25 592 tri · 11 ljus (1 skugg) · 25 shaders · 19 MB
- ✓ **snakepit** — 10.2 fps · p50 100 ms · p95 116.7 ms · 135 anrop · 10 772 tri · 11 ljus (1 skugg) · 18 shaders · 17 MB
- ✓ **arctic** — 9 fps · p50 100.1 ms · p95 150 ms · 240 anrop · 11 480 tri · 10 ljus (1 skugg) · 23 shaders · 20 MB
- ✓ **ocean** — 9.2 fps · p50 100.1 ms · p95 150.1 ms · 351 anrop · 21 962 tri · 10 ljus (1 skugg) · 20 shaders · 16 MB
- ✓ **dragon** — 8.3 fps · p50 116.7 ms · p95 166.6 ms · 252 anrop · 11 759 tri · 10 ljus (1 skugg) · 15 shaders · 15 MB
- ✓ **hospital** — 9.5 fps · p50 100.1 ms · p95 150 ms · 226 anrop · 9 310 tri · 10 ljus (1 skugg) · 13 shaders · 11 MB
