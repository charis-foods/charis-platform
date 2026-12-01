import { z } from 'zod'

export type Env = (name: string) => string | undefined

const keys = (prefix: string): z.ZodType<string, string> =>
  z.string().transform((value, context): string => {
    const parsed = z.record(z.string(), z.string().startsWith(prefix)).safeParse(parseJson(value))
    const key = parsed.success ? (parsed.data['default'] ?? Object.values(parsed.data)[0]) : undefined
    if (key !== undefined) return key
    context.addIssue({ code: 'custom', message: 'no key' })
    return z.NEVER
  })

const serverSchema = z.object({
  WEBHOOK_SECRET: z.string().min(24),
  SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  SUPABASE_SECRET_KEYS: keys('sb_secret_'),
  SUPABASE_PUBLISHABLE_KEYS: keys('sb_publishable_'),
  APP_ENV: z.enum(['local', 'production']),
  PORTAL_URL: z.url({ protocol: /^https?$/ }),
  ADMIN_URL: z.url({ protocol: /^https?$/ }),
})
export type Server = z.infer<typeof serverSchema>

export const parseJson = (text: string): unknown => {
  try {
    const value: unknown = JSON.parse(text)
    return value
  } catch {
    return undefined
  }
}

const names = ['WEBHOOK_SECRET', 'SUPABASE_URL', 'SUPABASE_SECRET_KEYS', 'SUPABASE_PUBLISHABLE_KEYS', 'APP_ENV', 'PORTAL_URL', 'ADMIN_URL'] as const

export const readServer = (env: Env): Server | null => {
  const parsed = serverSchema.safeParse(Object.fromEntries(names.map((name) => [name, env(name)])))
  return parsed.success ? parsed.data : null
}

export const sameSecret = async (given: string, expected: string): Promise<boolean> => {
  const digest = async (value: string): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
  const [a, b] = await Promise.all([digest(given), digest(expected)])
  return a.reduce((difference, byte, index) => difference | (byte ^ (b[index] ?? 256)), 0) === 0
}

const allowedOrigin = (request: Request, server: Server): string | null => {
  const origin = request.headers.get('origin')
  if (origin === null) return null
  if ([server.PORTAL_URL, server.ADMIN_URL].some((url) => new URL(url).origin === origin)) return origin
  return server.APP_ENV === 'local' && /^http:\/\/localhost:\d+$/.test(origin) ? origin : null
}

export const reply = (request: Request, server: Server | null, status: number, body: BodyInit | null = null, headers: Readonly<Record<string, string>> = {}): Response => {
  const origin = server === null ? null : allowedOrigin(request, server)
  return new Response(body, {
    status,
    headers: {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      vary: 'Origin',
      ...(origin === null ? {} : { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info', 'access-control-allow-methods': 'POST' }),
      ...headers,
    },
  })
}

const tokenSchema = z.string().regex(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/)
export const readToken = (request: Request): string | null => {
  const header = tokenSchema.safeParse(request.headers.get('authorization'))
  return header.success ? header.data.slice('Bearer '.length) : null
}

type Call = Readonly<{ name: string; args: Readonly<Record<string, string>>; token?: string }>

export const callDatabase = async (server: Server, { name, args, token }: Call, timeoutMs: number): Promise<unknown> => {
  const response = await fetch(`${server.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: token === undefined
      ? { apikey: server.SUPABASE_SECRET_KEYS, 'content-type': 'application/json' }
      : { apikey: server.SUPABASE_PUBLISHABLE_KEYS, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (token !== undefined && (response.status === 401 || response.status === 403)) return false
  if (!response.ok) throw new Error(`${name} answered ${String(response.status)}`)
  return parseJson(await response.text())
}

const storage = (server: Server, bucket: string, path: string): string => `${server.SUPABASE_URL}/storage/v1/object/${bucket}/${path}`

export const download = async (server: Server, bucket: string, path: string, timeoutMs: number): Promise<Uint8Array<ArrayBuffer> | null> => {
  const response = await fetch(storage(server, bucket, path), { headers: { apikey: server.SUPABASE_SECRET_KEYS }, signal: AbortSignal.timeout(timeoutMs) })
  if (response.status === 400 || response.status === 404) {
    await response.body?.cancel()
    return null
  }
  if (!response.ok) throw new Error(`storage answered ${String(response.status)}`)
  return new Uint8Array(await response.arrayBuffer())
}

export const upload = async (server: Server, bucket: string, path: string, bytes: Uint8Array<ArrayBuffer>, type: string, timeoutMs: number): Promise<void> => {
  const response = await fetch(storage(server, bucket, path), {
    method: 'POST',
    headers: { apikey: server.SUPABASE_SECRET_KEYS, 'content-type': type, 'x-upsert': 'false' },
    body: bytes,
    signal: AbortSignal.timeout(timeoutMs),
  })
  const text = await response.text()
  if (!response.ok && !(response.status === 409 || /Duplicate|already exists/i.test(text))) throw new Error(`storage answered ${String(response.status)}`)
}
