import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5179',
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'node tests/browser/server.js',
    url: 'http://127.0.0.1:5179/api/health'
  }
})
