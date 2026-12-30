import { defineConfig, devices } from '@playwright/test';

// Set E2E_BASE_URL=https://localhost:8443 to test the Docker stack instead of the dev server.
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './src',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? undefined : 1,
  reporter: 'html',
  use: {
    baseURL,
    // The Docker stack has a self-signed certificate.
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Without a decision Firefox leaves its location question open; answer "block" instead.
        launchOptions: { firefoxUserPrefs: { 'permissions.default.geo': 2 } },
      },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 12'] },
    },
  ],
  ...(!process.env.E2E_BASE_URL && {
    webServer: {
      command: 'pnpm --filter web dev',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
    },
  }),
});
