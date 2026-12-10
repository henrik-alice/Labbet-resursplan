// Gemensamma hjälpfunktioner för testerna.
const fs = require('fs');
const path = require('path');

// Fast datum så att veckor och röda dagar blir förutsägbara: onsdag v50 2026.
const NOW = new Date('2026-12-09T10:00:00+01:00');
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'testdata.json'), 'utf8');

/** Återställ serverns databas till testdatan. */
async function resetData(request) {
  const r = await request.post('/api/import?force=1', { data: SEED, headers: { 'Content-Type': 'application/json' } });
  if (!r.ok()) throw new Error('Kunde inte återställa testdata: ' + r.status());
}

/** Öppna appen på en viss flik med fast datum, och vänta tills datan är laddad. */
async function openApp(page, view = 'planering') {
  await page.clock.setFixedTime(NOW);
  await page.route('**/fonts.googleapis.com/**', r => r.abort());
  await page.goto('/#' + view);
  await page.getByText('Sparas automatiskt · delas med teamet').waitFor();
}

/** Vänta tills servern har fått en ändring (klienten skickar efter ~350 ms). */
async function waitForSave(page) { await page.waitForTimeout(800); }

async function serverData(request) { return (await (await request.get('/api/data')).json()).data; }

module.exports = { NOW, resetData, openApp, waitForSave, serverData };
