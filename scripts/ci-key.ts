import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { z } from 'zod'

z.object({ GITHUB_ACTIONS: z.literal('true', { error: 'this script runs on GitHub Actions only' }) }).parse(process.env)
const raw: unknown = JSON.parse(execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'json'], { encoding: 'utf8' }))
const { PUBLISHABLE_KEY } = z.object({ PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_') }).parse(raw)
appendFileSync('.env.local', `VITE_SUPABASE_ANON_KEY=${PUBLISHABLE_KEY}\n`)
