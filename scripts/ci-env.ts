import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { z } from 'zod'

z.object({ GITHUB_ACTIONS: z.literal('true', { error: 'this script runs on GitHub Actions only' }) }).parse(process.env)
if (existsSync('.env.local')) throw new Error('.env.local already exists')

const secret = (): string => randomBytes(32).toString('base64url')
const values = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_GOOGLE_ENABLED: 'false',
  APP_ENV: 'local',
  EMAIL_MODE: 'log',
  PORTAL_URL: 'http://localhost:5173',
  ADMIN_URL: 'http://localhost:5174',
  EMAIL_FROM: 'portal@example.test',
  WEBHOOK_SECRET: secret(),
  TEST_STAFF_PASSWORD: secret(),
  TEST_DISTRIBUTOR_PASSWORD: secret(),
}
writeFileSync('.env.local', Object.entries(values).map(([name, value]) => `${name}=${value}\n`).join(''), { mode: 0o600 })
