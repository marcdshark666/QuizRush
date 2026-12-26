# Prisförslag Quiz Rush (UTKAST – inget aktiverat, ingen betalning inbyggd)
Datum 2026-12-26. Kräver Marcs ja innan något införs. Alla belopp är förslag att testa, inte beslut.

## Kostnadsbild
Enda löpande kostnad är Gemini-anrop (api/generate.js, flash-lite först) och Vercel. Ett quiz på 20 frågor ≈ 1–3 anrop. Gratisnivån begränsas därför per IP (finns redan: 40 anrop/10 min).

## Förslag
| Nivå | Pris (förslag) | Innehåll |
|---|---|---|
| Gratis | 0 kr | Demo, Miljonärsläget, allt spelande, 5 AI-quiz/dag, lokalt bibliotek |
| Plus | 49 kr/mån eller 390 kr/år | Obegränsade AI-quiz (rimlig användning), stora PDF:er, alla teman/figurer, molnbackup |
| Skola/kurs | 990 kr/år per klass (upp till 35 elever) | Delningslänkar, lärarens quiz, ingen reklam, supportmejl |

## Alternativ
- Engångsköp 149 kr "Studentpaket" (ett år Plus) före tentaperioder.
- Håll allt gratis och lägg ett frivilligt "bjud på en kaffe".

## Förutsättningar innan lansering (kräver Marcs ja)
1. Beslut om pris och betalleverantör (t.ex. Stripe): avgifter, konto/kort.
2. Konto/inloggning för att koppla köp (finns inte i dag, appen är kontolös).
3. Företagsform, org.nr, momshantering och kontaktadress i villkor/integritet.
4. Jurist eller noggrann genomläsning av integritetspolicy och villkor (GDPR, personuppgiftsbiträdesavtal med Google/Vercel för skolor).
5. Egen betald Gemini-nyckel om gratiskvoten inte räcker (kostar pengar).
