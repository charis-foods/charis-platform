import { writeFileSync } from 'node:fs'
import { z } from 'zod'

const localUrl = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'local Supabase only' })
const env = z.object({
  VITE_SUPABASE_URL: localUrl,
  VITE_SUPABASE_ANON_KEY: z.string().startsWith('sb_publishable_'),
}).parse(process.env)

const write = (file: string, supabaseUrl: string, siteUrl: string): void => {
  writeFileSync(file, `SUPABASE_URL=${supabaseUrl}\nSUPABASE_PUBLISHABLE_KEY=${env.VITE_SUPABASE_ANON_KEY}\nSITE_URL=${siteUrl}\n`, { mode: 0o600 })
}

write('apps/website/.dev.vars', env.VITE_SUPABASE_URL, 'http://localhost:8787')
write('apps/website/.dev.vars.closed', 'http://127.0.0.1:9', 'http://localhost:8788')
console.log('Wrote apps/website/.dev.vars for wrangler dev on the local stack, and .dev.vars.closed with a closed database port')
