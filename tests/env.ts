import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const file = fileURLToPath(new URL('../.env.local', import.meta.url))
if (existsSync(file)) process.loadEnvFile(file)

const required = z.string({ error: 'missing from .env.local' }).min(12, 'missing or too short in .env.local')
export const testEnv = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'tests run on the local Supabase only' }),
  WEBHOOK_SECRET: required,
  TEST_STAFF_PASSWORD: required,
  TEST_DISTRIBUTOR_PASSWORD: required,
}).parse(process.env)
