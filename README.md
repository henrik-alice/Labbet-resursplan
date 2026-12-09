# Labbet – resursplan

Resurs- och beläggningsplanering för teamet (staff loading), byggd som en enda HTML-fil.

## Kom igång

Öppna `index.html` i en webbläsare. Första gången öppnas en ruta där du väljer ett Excel-ark att ladda in.

Vill du köra appen via GitHub Pages: gå till **Settings → Pages**, välj branch `main` och mappen `/ (root)`. Appen finns sedan på `https://henrik-alice.github.io/labbet-resursplan/`.

## Flikar

| Flik | Innehåll |
|---|---|
| Planering | Affärer × personer × veckor med timpris (kr/h), sannolikhet och intäkt |
| Beläggning | Beläggning per person och vecka. Under varje kund finns tidkoderna 1 Planering sprint, 2 Genomförande sprint och 3 Operations, där du fyller i 0–40 h. Kundraden är summan av tidkoderna. Ledig (4) minskar kapaciteten. |
| Gantt | Affärer och bemanning på en tidslinje, med dra och släpp |
| Luckor & aktiviteter | Lediga timmar per person och säljbara aktiviteter som ryms i luckorna |
| Register | Personer, affärer, frånvaro och aktivitetskatalog |

## Data

- **Ladda in data:** läser ett Excel-ark med kolumnerna kund/affär, sannolikhet %, Anställd, Timpris och veckor (v45, v46 …). 100 % räknas som signerat. Flikarna *Personer*, *Frånvaro* och *Tidkoder* läses också in om de finns.
- **Exportera ut data:** sparar samma format tillbaka till Excel. I Chrome och Edge kan appen skriva direkt till den fil du läste in.
- **Lagring:** utanför claude.ai sparas datan lokalt i webbläsaren (localStorage). Den delas inte mellan datorer eller användare, så Excel-filen är det som delas.

Excel-stödet laddas från cdnjs (SheetJS), så du behöver vara uppkopplad för att ladda in och exportera data.
