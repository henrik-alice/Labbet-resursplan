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

## Driftsätt på Fly.io (första gången)

```bash
# Byt app-namnet i fly.toml till ditt Fly-app-namn
fly volumes create data --size 1 --region arn
fly secrets set APP_PASSWORD='välj-ett-starkt-lösenord'
fly deploy
fly scale count 1   # datan ligger på en volym, så kör bara en maskin
```

**Startdata:** om det finns en `seed.json` i mappen när du deployar läses den in första gången, när databasen är tom. `seed.json` innehåller kunddata och är därför exkluderad från git via `.gitignore`. Lägg den i mappen lokalt innan första `fly deploy`.

## Uppdatera

```bash
git pull && fly deploy
```

Datan ligger på volymen och påverkas inte av en deploy.

## Backup

```bash
fly ssh sftp get /data/db.json ./db-backup.json
```

## Säkerhet

Sätt alltid `APP_PASSWORD`. Utan lösenord kan alla som har adressen se och ändra datan. Användarnamnet vid inloggning är valfritt.
