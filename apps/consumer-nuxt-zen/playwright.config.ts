import { defineConfig, devices } from '@playwright/test'

export const ORIGIN = 'http://127.0.0.1:4420'

const SKINNED = ['skin.spec.ts', 'pair.spec.ts', 'checkbox.spec.ts', 'regressions.spec.ts']
const CHROMIUM_ONLY = /forced colours|touch leaves/
// Playwright emulates no mobile device in Firefox.
const NOT_FIREFOX = /forced colours|touch leaves|, touch:/

export default defineConfig({
  testDir: './tests',
  retries: 0,
  timeout: 120_000,
  workers: 2,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { ...devices['Desktop Chrome'], baseURL: ORIGIN, actionTimeout: 10_000 },
  // run-packed.mjs picks the projects. The other engines run the skinned app, without what Playwright emulates in
  // Chromium only.
  projects: [
    { name: 'chromium' },
    { name: 'firefox', testMatch: SKINNED, grepInvert: NOT_FIREFOX, use: { ...devices['Desktop Firefox'] } },
    // Twice as slow as the others in CI.
    { name: 'webkit', timeout: 300_000, testMatch: SKINNED, grepInvert: CHROMIUM_ONLY, use: { ...devices['Desktop Safari'] } },
  ],
  webServer: { command: 'node scripts/serve.mjs', url: `${ORIGIN}/`, env: { PORT: new URL(ORIGIN).port }, reuseExistingServer: false },
})
