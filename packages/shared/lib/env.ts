import { z } from 'zod'

const key = z.string().startsWith('sb_publishable_', 'VITE_SUPABASE_ANON_KEY must be the publishable key')
const localUrl = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'VITE_SUPABASE_URL must be on this computer' })
const hostedUrl = z.url({ protocol: /^https$/, error: 'VITE_SUPABASE_URL must be https' })
const google = z.enum(['true', 'false', '']).optional()

export const checkEnv = (env: Readonly<Record<string, string | undefined>>, hosted: boolean): void => {
  z.object({ VITE_SUPABASE_URL: hosted ? hostedUrl : localUrl, VITE_SUPABASE_ANON_KEY: key, VITE_GOOGLE_ENABLED: google }).parse(env)
}

const browserSchema = z.object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_ANON_KEY: key })
export const readEnv = (env: unknown): z.infer<typeof browserSchema> => browserSchema.parse(env)
