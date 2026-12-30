const { existsSync } = require('node:fs');
const { defineConfig } = require('@playwright/test');

const localBrave = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const executablePath = process.env.BROWSER_EXECUTABLE
  || (existsSync(localBrave) ? localBrave : undefined);
const port = process.env.PORT || '4173';
const baseURL = `http://127.0.0.1:${port}`;

module.exports = defineConfig({
  testDir: './tests',
  use: { baseURL, launchOptions: { executablePath } },
  webServer: {
    command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory portfolio`,
    url: baseURL,
    reuseExistingServer: !process.env.CI
  }
});
