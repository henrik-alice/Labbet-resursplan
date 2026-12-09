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

Varje push till `main` deployas automatiskt till Fly via GitHub Actions (`.github/workflows/fly-deploy.yml`).

### Engångssetup

```bash
# 1. Byt app-namnet i fly.toml till ditt Fly-app-namn och pusha
# 2. Volym för datan och lösenord för appen
fly volumes create data --size 1 --region arn -a <app-namn>
fly secrets set APP_PASSWORD='välj-ett-starkt-lösenord' -a <app-namn>

# 3. Deploy-token till GitHub: lägg utskriften som repo-secret FLY_API_TOKEN
#    (Settings → Secrets and variables → Actions → New repository secret)
fly tokens create deploy -a <app-namn>
```

Kör sedan workflowet under fliken **Actions → Deploy till Fly.io → Run workflow**, eller pusha något till `main`. Kör bara **en** maskin (`fly scale count 1`), eftersom datan ligger på en volym.

### Ladda in startdata (en gång)

`seed.json` innehåller kunddata och ligger inte i git. Ladda upp den efter första deployen:

```bash
curl -u team:'ditt-lösenord' -X POST -H 'Content-Type: application/json' \
  --data-binary @seed.json https://<app-namn>.fly.dev/api/import
```

Om databasen redan har data avvisas anropet. Lägg då till `?force=1` på adressen för att ersätta allt. En backup tas automatiskt innan datan ersätts.

## Backup

```bash
fly ssh sftp get /data/db.json ./db-backup.json
```

## Säkerhet

Sätt alltid `APP_PASSWORD`. Utan lösenord kan alla som har adressen se och ändra datan. Användarnamnet vid inloggning är valfritt.
