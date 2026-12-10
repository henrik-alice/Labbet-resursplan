// Beläggning: tidkoder, kundsummering och kapacitet.
const { test, expect } = require('@playwright/test');
const { resetData, openApp, waitForSave, serverData } = require('./helpers');

test.beforeEach(async ({ request }) => { await resetData(request); });

const acell = (page, pid, week, code, proj) => page.locator(`input.acell[data-ak="${pid}|${week}|${code}|${proj}"]`);

async function openPerson(page, pid) {
  await page.locator(`[data-a=toggle-person][data-id=${pid}]`).click();
}

test('kunden visar alltid tre tidkodsrader per person', async ({ page }) => {
  await openApp(page, 'belaggning'); await openPerson(page, 'p_anna');
  for (const code of ['1', '2', '3']) await expect(acell(page, 'p_anna', '2026-12-07', code, 'k_alfa')).toBeVisible();
  await expect(acell(page, 'p_anna', '2026-12-07', '4', 'k_alfa')).toHaveCount(0); // Ledig hör inte till en kund
  await expect(acell(page, 'p_anna', '2026-12-07', '4', '')).toBeVisible();       // utan under "Utan kund"
});

test('kundraden är summan av tidkoderna och sparas', async ({ page, request }) => {
  await openApp(page, 'belaggning'); await openPerson(page, 'p_anna');
  await acell(page, 'p_anna', '2026-12-07', '2', 'k_alfa').fill('24');
  await acell(page, 'p_anna', '2026-12-07', '2', 'k_alfa').press('Enter');
  await acell(page, 'p_anna', '2026-12-07', '3', 'k_alfa').fill('8');
  await acell(page, 'p_anna', '2026-12-07', '3', 'k_alfa').press('Tab');
  await waitForSave(page);
  const days = (await serverData(request)).days['p_anna_2026-12-07'];
  expect(days.h).toEqual({ '2|k_alfa': 24, '3|k_alfa': 8 });
  // personens heatmap-cell = 32 h
  await expect(page.locator('[data-a=cell][data-pid=p_anna][data-w="2026-12-07"]')).toHaveText('32');
});

test('max 40 h per cell', async ({ page }) => {
  await openApp(page, 'belaggning'); await openPerson(page, 'p_bo');
  const c = acell(page, 'p_bo', '2026-12-07', '1', 'k_beta');
  await c.fill('55'); await c.press('Tab');
  await expect(c).toHaveValue('40');
});

test('Planering-timmar räknas inte in i Beläggning', async ({ page }) => {
  await openApp(page, 'belaggning');
  // Anna har 20 h på Kund Alfa i Planering v50, men inga tidkoder → 0
  await expect(page.locator('[data-a=cell][data-pid=p_anna][data-w="2026-12-07"]')).toHaveText('0');
});
