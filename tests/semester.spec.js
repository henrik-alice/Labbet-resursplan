// Semester och röda dagar påverkar tillgänglig tid.
const { test, expect } = require('@playwright/test');
const { resetData, openApp, waitForSave, serverData } = require('./helpers');

test.beforeEach(async ({ request }) => { await resetData(request); });

test('röda dagar är markerade och går inte att ändra', async ({ page }) => {
  await openApp(page, 'semester');
  // v52 2026: 24, 25, 26 dec = tors, fre (+ lördag)
  const row = page.locator('tr', { has: page.locator('[data-a=edit-person][data-id=p_anna]') });
  await expect(row.locator('.lc.hol')).not.toHaveCount(0);
  await expect(page.locator('.lc[data-lk="p_anna|2026-12-21|3"]')).toHaveCount(0); // julafton har ingen redigerbar cell
});

test('semesterdag sparas och minskar kapaciteten med 8 h', async ({ page, request }) => {
  await openApp(page, 'semester');
  await page.locator('.lc[data-lk="p_anna|2026-12-14|0"]').click();
  await page.locator('.lc[data-lk="p_anna|2026-12-14|1"]').click();
  await expect(page.locator('.lc[data-lk="p_anna|2026-12-14|0"]')).toHaveText('S');
  await waitForSave(page);
  expect((await serverData(request)).leave['p_anna_2026-12-14'].d).toEqual({ 0: 'S', 1: 'S' });
  // Beläggning: Frånvaro-raden för v51 = 16 h
  await page.goto('/#belaggning'); await page.getByText('Sparas automatiskt · delas med teamet').waitFor();
  await page.locator('[data-a=toggle-person][data-id=p_anna]').click();
  const absRow = page.locator('tr', { hasText: 'Frånvaro' }).first();
  await expect(absRow).toContainText('16');
});

test('jul och nyår ger frånvaro för alla', async ({ page }) => {
  await openApp(page, 'belaggning');
  await page.locator('[data-a=toggle-person][data-id=p_bo]').click();
  // v52: julafton, juldagen (tors, fre) = 16 h. v53: nyårsafton, nyårsdagen (tors, fre) = 16 h
  const absRow = page.locator('tr', { hasText: 'Frånvaro' }).first();
  await expect(absRow).toContainText('16');
});

test('tangentbord: K markerar, Delete rensar', async ({ page }) => {
  await openApp(page, 'semester');
  const c = page.locator('.lc[data-lk="p_bo|2026-12-07|4"]');
  await c.focus(); await page.keyboard.press('k');
  await expect(c).toHaveText('K');
  await c.focus(); await page.keyboard.press('Delete');
  await expect(c).toHaveText('');
});
