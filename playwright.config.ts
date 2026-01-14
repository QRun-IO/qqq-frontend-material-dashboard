import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for qqq-frontend-material-dashboard e2e tests.
 *
 * Supports two modes:
 * - Local dev: Dual servers (fixture server on 8001, React dev server on 3001)
 * - CI mode: Single server (fixture server serves static build + API on 8001)
 *
 * CI mode eliminates webpack compilation timeout by pre-building React.
 */
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './e2e/tests',
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  timeout: 60000,
  use: {
    // In CI, we use the combined server on 8001; locally, React dev server on 3001
    baseURL: isCI ? 'http://localhost:8001' : 'https://localhost:3001',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Only need to ignore HTTPS errors in local dev mode (self-signed cert)
    ignoreHTTPSErrors: !isCI,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: isCI
    ? [
        {
          // CI mode: Combined server serves static build + API fixtures
          command: 'BUILD_DIR=build node e2e/fixture-server.js',
          url: 'http://localhost:8001/metaData',
          reuseExistingServer: false,
          timeout: 30000,
        },
      ]
    : [
        {
          // Local dev: Fixture server for API only
          command: 'node e2e/fixture-server.js',
          url: 'http://localhost:8001/metaData',
          reuseExistingServer: true,
          timeout: 10000,
        },
        {
          // Local dev: React dev server with hot reload
          command: 'HTTPS=true PORT=3001 REACT_APP_PROXY_LOCALHOST_PORT=8001 npm start',
          url: 'https://localhost:3001',
          reuseExistingServer: true,
          timeout: 120000,
          ignoreHTTPSErrors: true,
        },
      ],
});
