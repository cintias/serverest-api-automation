// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  timeout: 30000,
  expect: {
    timeout: 5000
  },
  use: {
    baseURL: 'https://serverest.dev'
  },
  reporter: [
    ['line'],
    ['html', { open: 'always', outputFolder: 'playwright-report' }]
  ]
});