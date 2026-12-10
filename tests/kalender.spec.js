// Kalendern: 13 veckor från förra veckan, och kvartalsvy.
const { test, expect } = require('@playwright/test');
const { resetData, openApp } = require('./helpers');

test.beforeEach(async ({ request }) => { await resetData(request); });

test('standard: förra veckan + 12 veckor framåt', async ({ page }) => {
  await openApp(page, 'belaggning');
  await expect(page.locator('#wklabel')).toHaveText(/v49 – v8\s+2027/);
  await expect(page.locator('table.g thead th.w')).toHaveCount(13);
  await expect(page.locator('table.g thead th.w.now')).toContainText('v50');
});

test('pilarna hoppar 13 veckor och Idag går tillbaka', async ({ page }) => {
  await openApp(page, 'belaggning');
  await page.click('#next'); await expect(page.locator('#wklabel')).toHaveText(/v9 – v21\s+2027/);
  await page.click('#prev'); await page.click('#prev'); await expect(page.locator('#wklabel')).toHaveText(/v36 – v48\s+2026/);
  await page.click('#today'); await expect(page.locator('#wklabel')).toHaveText(/v49 – v8\s+2027/);
});

test('kvartalsvy: Q4 2026 har 14 veckor (v40–v53)', async ({ page }) => {
  await openApp(page, 'belaggning');
  await page.selectOption('#len', 'q');
  await expect(page.locator('#wklabel')).toHaveText(/Q4 2026 · v40 – v53/);
  await expect(page.locator('table.g thead th.w')).toHaveCount(14);
  await page.click('#next'); await expect(page.locator('#wklabel')).toHaveText(/Q1 2027 · v1 – v13/);
});
