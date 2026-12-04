import { defineConfig } from '@playwright/test'

// Built production outputs only. No reused or externally managed servers.
export default defineConfig({
  testDir: './tests',
  testMatch: ['proof.spec.ts', 'smoke.spec.ts', 'coverage.spec.ts', 'interactions.spec.ts'],
  workers: 1,
  fullyParallel: true,
  retries: 0,
  forbidOnly: true,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    browserName: 'chromium',
    viewport: { width: 1280, height: 900 },
    colorScheme: 'light',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'python3 -u -m http.server 6197 --bind 127.0.0.1 --directory storybook-static',
      wait: { stdout: /Serving HTTP on 127\.0\.0\.1 port 6197/ },
      timeout: 15_000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
  ],
})
