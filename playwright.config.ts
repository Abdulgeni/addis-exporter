import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
// The tests send many form posts from one address. This token, known only to the test server, lets them skip the rate
// limits; the tests that check the limits themselves send a wrong token on purpose.
const BYPASS = 'e2e-bypass-token-not-a-secret-0123456789'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
    extraHTTPHeaders: { 'x-ratelimit-bypass': BYPASS },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { executablePath } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions: { executablePath } } },
  ],
  webServer: {
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    env: { RATE_LIMIT_BYPASS_TOKEN: BYPASS },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
