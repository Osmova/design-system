import { defineConfig, devices } from '@playwright/test'

export const ODS = 'http://127.0.0.1:4410'
export const CONTROL = 'http://127.0.0.1:4411'
const server = (dir: string, url: string) => ({
  command: `node ${dir}/server/index.mjs`,
  url: `${url}/`,
  env: { PORT: new URL(url).port, HOST: '127.0.0.1' },
  reuseExistingServer: false,
})

export default defineConfig({
  testDir: './tests',
  retries: 0,
  timeout: 300_000,
  workers: 2,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { ...devices['Desktop Chrome'], baseURL: ODS, actionTimeout: 10_000 },
  projects: [
    { name: 'chromium' },
    // The drawings are masks and border images: checked in every engine.
    { name: 'firefox', testMatch: 'ink.spec.ts', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testMatch: 'ink.spec.ts', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [server('.output', ODS), server('.output-control', CONTROL)],
})
