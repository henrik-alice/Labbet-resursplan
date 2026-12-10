// Servern: lösenord, sparande och live-delning mellan användare.
const { test, expect } = require('@playwright/test');
const { resetData, openApp, waitForSave, serverData } = require('./helpers');

test.beforeEach(async ({ request }) => { await resetData(request); });

test('kräver lösenord', async ({ baseURL }) => {
  // vanlig fetch utan Playwrights inloggningsuppgifter
  expect((await fetch(baseURL + '/')).status).toBe(401);
  expect((await fetch(baseURL + '/api/data')).status).toBe(401);
  const wrong = 'Basic ' + Buffer.from('x:fel').toString('base64');
  expect((await fetch(baseURL + '/api/data', { headers: { Authorization: wrong } })).status).toBe(401);
  const right = 'Basic ' + Buffer.from('x:test-losen').toString('base64');
  expect((await fetch(baseURL + '/api/data', { headers: { Authorization: right } })).status).toBe(200);
});

test('import avvisas när databasen redan har data', async ({ request }) => {
  const r = await request.post('/api/import', { data: '{}', headers: { 'Content-Type': 'application/json' } });
  expect(r.status()).toBe(409);
});

test('ändringar sparas på servern och finns kvar efter omladdning', async ({ page, request }) => {
  await openApp(page, 'planering');
  const cell = page.locator('input.cell[data-alloc="a1"][data-w="2026-12-21"]');
  await cell.click(); await cell.fill('12'); await cell.press('Enter');
  await waitForSave(page);
  expect((await serverData(request)).allocations.a1.hours['2026-12-21']).toBe(12);
  await page.reload();
  await page.getByText('Sparas automatiskt · delas med teamet').waitFor();
  await expect(page.locator('input.cell[data-alloc="a1"][data-w="2026-12-21"]')).toHaveValue('12');
});

test('en ändring syns direkt hos en annan användare', async ({ browser }) => {
  const opts = { httpCredentials: { username: 'a', password: 'test-losen' }, viewport: { width: 1500, height: 900 } };
  const c1 = await browser.newContext(opts), c2 = await browser.newContext(opts);
  const p1 = await c1.newPage(), p2 = await c2.newPage();
  await openApp(p1, 'semester'); await openApp(p2, 'semester');
  await p1.locator('.lc[data-lk="p_bo|2026-12-14|2"]').click(); // Bo, onsdag v51 → Semester
  await expect(p2.locator('.lc[data-lk="p_bo|2026-12-14|2"]')).toHaveText('S', { timeout: 5000 });
  await c1.close(); await c2.close();
});
