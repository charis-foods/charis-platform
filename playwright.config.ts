import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const server = (app: 'portal' | 'admin' | 'website', port: number): { command: string; url: string; reuseExistingServer: boolean } => ({
  command: `npx --no-install vite preview apps/${app}`,
  url: `http://localhost:${String(port)}`,
  reuseExistingServer: false,
})

const wrangler = (port: number, envFile: string): { command: string; url: string; reuseExistingServer: boolean; timeout: number } => ({
  command: `npx --no-install wrangler dev --config apps/website/wrangler.jsonc --port ${String(port)} --inspector-port ${String(port + 1000)} --ip localhost${envFile === '' ? '' : ` --env-file ${envFile}`}`,
  url: `http://localhost:${String(port)}/robots.txt`,
  reuseExistingServer: false,
  timeout: 120_000,
})

const workerGate = process.env['CHARIS_WORKER_GATE'] === '1'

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
  webServer: workerGate ? [wrangler(8787, ''), wrangler(8788, resolve('apps/website/.dev.vars.closed'))] : [server('portal', 4173), server('admin', 4174), server('website', 4175)],
  projects: workerGate ? [
    { name: 'website-worker', testDir: 'tests/e2e/website-worker', use: { ...desktop, headless: true, baseURL: 'http://localhost:8787' } },
  ] : [
    { name: 'portal-desktop', testDir: 'tests/e2e/portal', use: { ...desktop, baseURL: 'http://localhost:4173' } },
    { name: 'portal-phone', testDir: 'tests/e2e/portal', use: { ...phone, baseURL: 'http://localhost:4173' } },
    { name: 'portal-safari', testDir: 'tests/e2e/portal', testMatch: 'account/**/*.spec.ts', use: { ...desktop, browserName: 'webkit', baseURL: 'http://localhost:4173' } },
    { name: 'scenarios-desktop', testDir: 'tests/e2e/scenarios', use: desktop },
    { name: 'scenarios-phone', testDir: 'tests/e2e/scenarios', use: { ...desktop, viewport: { width: 375, height: 812 } } },
    { name: 'scenarios-safari', testDir: 'tests/e2e/scenarios', use: { ...desktop, browserName: 'webkit' } },
    { name: 'admin-desktop', testDir: 'tests/e2e/admin', use: { ...desktop, baseURL: 'http://localhost:4174' } },
    { name: 'admin-phone', testDir: 'tests/e2e/admin', use: { ...phone, baseURL: 'http://localhost:4174' } },
    { name: 'admin-safari', testDir: 'tests/e2e/admin', testMatch: 'blog-upload.spec.ts', use: { ...desktop, browserName: 'webkit', baseURL: 'http://localhost:4174' } },
    { name: 'website-desktop', testDir: 'tests/e2e/website', use: { ...desktop, baseURL: 'http://localhost:4175' } },
    { name: 'website-phone', testDir: 'tests/e2e/website', use: { ...phone, baseURL: 'http://localhost:4175' } },
  ],
})
