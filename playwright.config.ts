import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4183'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4183 --strictPort',
    url: baseURL,
  },
})
