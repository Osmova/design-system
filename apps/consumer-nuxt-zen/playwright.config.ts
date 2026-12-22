import { defineConfig, devices } from '@playwright/test'

export const ORIGIN = 'http://127.0.0.1:4420'

export default defineConfig({
  testDir: './tests',
  retries: 0,
  timeout: 120_000,
  workers: 2,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { ...devices['Desktop Chrome'], baseURL: ORIGIN, actionTimeout: 10_000 },
  webServer: { command: 'node scripts/serve.mjs', url: `${ORIGIN}/`, env: { PORT: new URL(ORIGIN).port }, reuseExistingServer: false },
})
