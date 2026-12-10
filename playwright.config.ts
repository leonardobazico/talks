import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://localhost:4173'

const CI_WORKERS = 2
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  workers: process.env.CI ? CI_WORKERS : undefined,
  reporter: [
    ['line'],
    ['junit', { outputFile: 'reports/e2e.xml' }],
    ['html', { outputFolder: 'reports/e2e-html', open: 'never' }],
  ],
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: `${baseURL}/talks/`,
  },
})
