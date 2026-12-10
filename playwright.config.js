// Playwright-tester för Labbet – resursplan.
// Startar server.js med en tillfällig datakatalog och testar appen i Chromium.
const { defineConfig } = require('@playwright/test');
const os = require('os');
const path = require('path');

const PORT = 8123;
const DATA_DIR = path.join(os.tmpdir(), 'labbet-test-data-' + process.pid);

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1, // en server och en databas: kör testerna i tur och ordning
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    httpCredentials: { username: 'test', password: 'test-losen' },
    viewport: { width: 1500, height: 900 },
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node server.js',
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 15_000,
    env: { PORT: String(PORT), DATA_DIR, APP_PASSWORD: 'test-losen' },
    ignoreHTTPSErrors: true,
    // servern svarar 401 utan lösenord; Playwright räknar det som "uppe"
  },
});
