# Labbet – resursplan

Resurs- och beläggningsplanering för teamet. Appen är en enda HTML-fil, och en liten Node-server på Fly.io sparar datan gemensamt för alla.

## Flikar

| Flik | Innehåll |
|---|---|
| Planering | Affärer × personer × veckor med timpris (kr/h), sannolikhet och intäkt |
| Beläggning | Beläggning per person och vecka. Under varje kund finns tidkoderna 1 Planering sprint, 2 Genomförande sprint och 3 Operations (0–40 h). Kundraden är summan av tidkoderna. |
| Semester | Semester, sjuk och övrig ledighet per dag. Svenska röda dagar är inlagda. Ledighet minskar kapaciteten. |
| Gantt | Affärer och bemanning på en tidslinje |
| Luckor & aktiviteter | Lediga timmar och säljbara aktiviteter som ryms i luckorna |
| Register | Personer, affärer, frånvaro och aktivitetskatalog |

Kalendern visar förra veckan, den här veckan och 11 veckor framåt. Den går också att visa per kvartal.

## Lagring

- **På Fly:** `server.js` sparar all data i `/data/db.json` på en Fly-volym. Allt sparas automatiskt och ändringar syns direkt hos alla som har appen öppen. Servern tar också en backup per dag i `/data/backup/` och behåller de senaste 14 dagarna.
- **Öppnad som lokal fil:** datan sparas bara i den egna webbläsaren.

## Driftsätt på Fly.io

Appen `labbet-resursplan` på Fly är kopplad till repot via Flys GitHub-integration. Deploy startas från Fly-dashboarden, eller automatiskt om auto-deploy är påslaget där.

### Engångssetup (i Fly-dashboarden → appen → Secrets)

- `APP_PASSWORD`: lösenordet teamet loggar in med (användarnamn valfritt). **Måste sättas**, annars är appen öppen för alla.
- `SEED_JSON` (valfritt): klistra in innehållet i `seed.json` för att få startdata. Används bara när databasen är tom, alltså första gången.

Datan sparas på volymen `data` (se `fly.toml`). Kör bara en maskin.

### Ladda in startdata i efterhand

```bash
curl -u team:'ditt-lösenord' -X POST -H 'Content-Type: application/json' \
  --data-binary @seed.json https://labbet-resursplan.fly.dev/api/import
```

Avvisas om databasen redan har data. Lägg då till `?force=1` för att ersätta allt. En backup tas automatiskt först.

## Uppdatera

Pusha till `main` och deploya från Fly. Datan ligger på volymen och påverkas inte.

## Tester

```bash
npm install
npx playwright install chromium
npm test
```

Testerna körs automatiskt i GitHub vid varje push och pull request. Appen deployas till Fly bara om alla tester går igenom.

## Backup

```bash
fly ssh sftp get /data/db.json ./db-backup.json
```

## Säkerhet

Sätt alltid `APP_PASSWORD`. Utan lösenord kan alla som har adressen se och ändra datan. Användarnamnet vid inloggning är valfritt.
