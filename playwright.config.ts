import { defineConfig } from '@playwright/test'

const server = (app: 'portal' | 'admin', port: number): { command: string; url: string; reuseExistingServer: boolean } => ({
  command: `npx --no-install vite preview apps/${app}`,
  url: `http://localhost:${String(port)}`,
  reuseExistingServer: false,
})

const websiteDir = process.env['WEBSITE_DIR'] ?? ''
const website = websiteDir === ''
  ? []
  : [{ command: `npx --no-install vite preview ${websiteDir} --outDir build --port 4175 --strictPort`, url: 'http://localhost:4175', reuseExistingServer: false }]

const desktop = { browserName: 'chromium', headless: true, viewport: { width: 1440, height: 900 } } as const
const phone = { ...desktop, viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } as const

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: true,
  reporter: process.env['CI'] === undefined ? 'list' : [['list'], ['./tests/e2e/framework/steps-reporter.ts'], ['html', { open: 'never' }]],
  use: { headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [server('portal', 4173), server('admin', 4174), ...website],
  projects: [
    { name: 'portal-desktop', testDir: 'tests/e2e/portal', use: { ...desktop, baseURL: 'http://localhost:4173' } },
    { name: 'portal-phone', testDir: 'tests/e2e/portal', use: { ...phone, baseURL: 'http://localhost:4173' } },
    { name: 'portal-safari', testDir: 'tests/e2e/portal', testMatch: 'account/**/*.spec.ts', use: { ...desktop, browserName: 'webkit', baseURL: 'http://localhost:4173' } },
    { name: 'scenarios-desktop', testDir: 'tests/e2e/scenarios', use: desktop },
    { name: 'scenarios-phone', testDir: 'tests/e2e/scenarios', use: { ...desktop, viewport: { width: 375, height: 812 } } },
    { name: 'scenarios-safari', testDir: 'tests/e2e/scenarios', use: { ...desktop, browserName: 'webkit' } },
    { name: 'admin-desktop', testDir: 'tests/e2e/admin', use: { ...desktop, baseURL: 'http://localhost:4174' } },
    { name: 'admin-phone', testDir: 'tests/e2e/admin', use: { ...phone, baseURL: 'http://localhost:4174' } },
    ...(website.length === 0 ? [] : [
      { name: 'website-desktop', testDir: 'tests/e2e/website', use: { ...desktop, baseURL: 'http://localhost:4175' } },
      { name: 'website-phone', testDir: 'tests/e2e/website', use: { ...phone, baseURL: 'http://localhost:4175' } },
    ]),
  ],
})
