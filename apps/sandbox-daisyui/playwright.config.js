import { defineConfig, devices } from '@playwright/test'

const PORT = 4327

export default defineConfig({
  testDir: './tests',
  retries: 0,
  timeout: 300_000,
  workers: 2,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${PORT}/`, actionTimeout: 10_000 },
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
  },
})
