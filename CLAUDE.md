# Labbet – resursplan: kontext för Claude

Resurs- och beläggningsplanering (staff loading) för Henriks konsultteam, byggd som MS Project-light. Ursprungligen ett Excel-ark ("Labbet 2.0"). Allt UI är på **svenska**.

## Arkitektur

- `index.html` innehåller hela appen: vanilla JS, ingen build och inga beroenden förutom Google Fonts (Inter, JetBrains Mono). Allt ligger i en IIFE.
- `server.js` är en Node 18+-server utan beroenden. Den serverar `index.html` och ett REST-API, och sparar allt i `/data/db.json` på en Fly-volym. Ändringar skickas live till alla via SSE (`/api/events`). Basic auth styrs av `APP_PASSWORD`.
- Deploy: Fly-appen `labbet-resursplan` kör i region `iad` på **en maskin** med volymen `data`. Varje push till `main` deployas via `.github/workflows/fly-deploy.yml`, som skalar till 1, skapar volymen om den saknas och kör `flyctl deploy --ha=false`. Flys egen GitHub-integration finns också.
- Startdata: `seed.json`, som ignoreras av git, eller secret `SEED_JSON` används bara när databasen är tom. `POST /api/import` gör en engångsimport och avvisas om data redan finns, utom med `?force=1`.

## Datalager i klienten

`connect()` väljer det första som fungerar:
1. `window.claude.use('db')`, när sidan körs som artifact på claude.ai (Firestore-likt API)
2. `remoteDb()`, som använder `/api` på servern som serverade sidan, alltså Fly
3. `localDb()`, som sparar i localStorage när filen öppnas lokalt

Alla tre exponerar samma delmängd: `collection(col).onSnapshot/add`, `doc(id).set/delete`.

## Datamodell (collections)

- `people`: `{name, role, capacity (h/v), rate (kr/h), order, active}`. Sortering sker på `order` och sedan roll och namn.
- `projects` (affärer/kunder): `{name, status: 'signerat'|'malbild', probability 0–100, note, color, billable}`. 100 % betyder signerat. Ordet "Målbild" är borttaget ur UI:t, men statusvärdet `malbild` finns kvar internt.
- `allocations`: `{projectId, personId, rate, hours: {veckomåndag: h}}`. Det här är timmarna i fliken Planering.
- `days`: ett dokument per person och vecka (`id = personId_veckomåndag`) med `h: {"kod|projectId": timmar}`. Det är tidkoderna, se nedan. Gamla dokument kan ha `d/p` (dagkoder), som läses som dagar × kapacitet/5.
- `leave`: ett dokument per person och vecka med `d: {0–4: 'S'|'K'|'O'}`, där S = Semester (gul), K = Sjuk och O = Övrig ledighet.
- `absences`: äldre frånvaro per vecka `{personId, type, start, end, hours}`, som registreras i Register.
- `activities`: säljbara aktiviteter `{name, hoursPerWeek, weeks, rate, price, role}`.

Veckor lagras som ISO-veckans måndag (`YYYY-MM-DD`).

## Tidkoder och beläggning (viktigt)

- Koder: 1 Planering sprint, 2 Genomförande sprint, 3 Operations, 4 Ledig.
- I fliken **Beläggning** har varje kund under en person alltid raderna 1–3, där man skriver 0–40 h per vecka. Ledig (4) ligger under "Utan kund".
- **Kundraden är summan av tidkodsraderna.** Beläggningen räknas bara från tidkoderna. Timmarna i Planering räknas inte in i Beläggning och Luckor, men används för intäkter i Planering.
- Tillgänglig tid = kapacitet − frånvaro (absences) − Ledig-timmar − (semesterdagar + röda dagar) × kapacitet/5.
- Svenska röda dagar räknas ut automatiskt, inklusive jul-, nyårs- och midsommarafton.

## Flikar

Planering, Beläggning, Semester, Gantt, Luckor & aktiviteter, Register. Läge (signerat, viktat eller allt) styr sannolikhetsviktningen.

Kalenderns standardvy är förra veckan, den här veckan och 11 veckor framåt, alltså 13 veckor. Pilarna hoppar 13 veckor. Valet "Kvartal (Q1–Q4)" använder ISO-veckokvartal.

Aktuell vecka markeras med gul rubrik. Kundkolumnen är 190 px och kr/h-kolumnen 58 px.

## Borttaget med flit (lägg inte tillbaka utan att fråga)

- Excel-import ("Ladda in data") och Excel-export ("Exportera ut data"). Koden finns kvar men har ingen knapp.
- Fliken Dagar. Tidkoder matas in i Beläggning.
- Leave-typerna Föräldraledig och Utbildning.

## Tester

- `npm install`, sedan `npm test`. Det kör Playwright-testerna i `tests/` mot en riktig `server.js` med testdatan i `tests/fixtures/testdata.json`, som är påhittad data. Datumet är låst till 2026-12-09 (v50).
- GitHub Actions kör testerna vid varje push och PR. **Fly-deployen körs bara om alla tester är gröna.**
- Lägg till eller uppdatera ett test för varje ny funktion eller ändrad regel.
- Lokalt med en befintlig Chrome: `CHROME_PATH=/sökväg/till/chrome npm test`.

## Arbetssätt

- Henrik vill ha korta, direkta svar på svenska.
- Kör `npm test` innan push.
- Lägg aldrig kunddata (`seed.json`, `db.json`) i git, eftersom repot är **publikt**.
