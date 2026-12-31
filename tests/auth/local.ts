import { execFileSync, spawn } from 'node:child_process'
import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Database } from '../../packages/shared/lib/database.types'
import { ownGateway, stackProject } from '../../scripts/gateway'
import { testEnv } from '../env'

const localUrl = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'local Supabase only' })

const statusSchema = z.object({
  API_URL: localUrl,
  PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
  SECRET_KEY: z.string().startsWith('sb_secret_'),
  MAILPIT_URL: localUrl.optional(),
})

export type LocalSupabase = Readonly<{ apiUrl: string; publishableKey: string; secretKey: string; mailUrl: string }>

export const parseStatus = (raw: string): LocalSupabase => {
  const status = statusSchema.parse(JSON.parse(raw))
  return { apiUrl: status.API_URL, publishableKey: status.PUBLISHABLE_KEY, secretKey: status.SECRET_KEY, mailUrl: status.MAILPIT_URL ?? 'http://127.0.0.1:54324' }
}

const stack = z.object({ CHARIS_DB_CONTAINER: z.string().regex(/^supabase_db_[a-z0-9]+$/).default('supabase_db_charis'), CHARIS_SUPABASE_WORKDIR: z.string().min(1).optional() }).parse(process.env)
export const dbContainer = stack.CHARIS_DB_CONTAINER
const project = stackProject(stack)

export const local: LocalSupabase = parseStatus(
  execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'json', ...(stack.CHARIS_SUPABASE_WORKDIR === undefined ? [] : ['--workdir', stack.CHARIS_SUPABASE_WORKDIR])], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
)

type JsonValue = string | number | boolean | null | readonly JsonValue[] | { readonly [key: string]: JsonValue }

type Request = Readonly<{
  path: `/${string}`
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  key?: string
  token?: string
  profile?: string
  body?: { readonly [key: string]: JsonValue }
}>

export type Reply<T> = Readonly<{ status: number; data: T }>

export const call = async <S extends z.ZodType>(schema: S, request: Request): Promise<Reply<z.infer<S>>> => {
  const { path, method = 'POST', key = local.publishableKey, token, profile, body = {} } = request
  const headers = new Headers({ apikey: key, 'content-type': 'application/json' })
  if (token !== undefined) headers.set('authorization', `Bearer ${token}`)
  if (profile !== undefined) headers.set('content-profile', profile)
  const response = await fetch(local.apiUrl + path, { method, headers, redirect: 'manual', body: method === 'DELETE' || method === 'GET' ? null : JSON.stringify(body) })
  const text = await response.text()
  const json: unknown = text === '' ? null : JSON.parse(text)
  return { status: response.status, data: schema.parse(json) }
}

export const userSchema = z.object({ id: z.uuid(), email: z.email() })
export const sessionSchema = z.object({ access_token: z.jwt() })
export const errorSchema = z.object({ code: z.string() })
export const emptySchema = z.union([z.null(), z.strictObject({})])

const claimsSchema = z.object({ sub: z.uuid(), session_id: z.uuid(), exp: z.int().positive() })
export type Claims = z.infer<typeof claimsSchema>

export const readClaims = (token: string): Claims => {
  const payload = z.string().min(1).parse(token.split('.')[1])
  return claimsSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')))
}

export type Credentials = Readonly<{ email: string; password: string }>
export type TestUser = Credentials & Readonly<{ id: string }>

export const newEmail = (): string => `t-${randomUUID()}@example.test`

export const sql = (statement: string): string =>
  execFileSync('docker', ['exec', '-i', dbContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'], {
    encoding: 'utf8',
    input: statement,
    stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()

export const sqlLater = (statement: string): Promise<string> =>
  new Promise((resolve) => {
    const child = spawn('docker', ['exec', '-i', dbContainer, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'])
    let output = ''
    const add = (chunk: Buffer): void => { output += chunk.toString('utf8') }
    child.stdout.on('data', add)
    child.stderr.on('data', add)
    child.on('close', () => { resolve(output.trim()) })
    child.stdin.end(statement)
  })

sql(ownGateway(project))

const testEmail = z.string().regex(/^t-[0-9a-f-]{36}@example\.test$/)

export const removeEverythingSql = (email: string): string => {
  const safe = testEmail.parse(email)
  return `begin;
    set local session_replication_role = replica;
    create temp table gone on commit drop as select o.id from public.orders o join public.distributors d on d.id = o.distributor_id where d.email = '${safe}' order by o.id for update of o;
    delete from public.submission_files where submission_id in (select s.id from public.payment_submissions s where s.order_id in (select id from gone));
    delete from public.notification_jobs where order_id in (select id from gone);
    delete from public.admin_notifications where order_id in (select id from gone);
    delete from public.payment_confirmations where order_id in (select id from gone);
    delete from public.payment_reviews where order_id in (select id from gone);
    delete from public.payment_submissions where order_id in (select id from gone);
    delete from public.payment_credits where order_id in (select id from gone);
    delete from public.refunds where order_id in (select id from gone);
    delete from public.staff_notes where order_id in (select id from gone);
    delete from public.order_closures where order_id in (select id from gone);
    delete from public.delivery_schedules where order_id in (select id from gone);
    delete from public.delivery_completions where order_id in (select id from gone);
    delete from public.order_events where order_id in (select id from gone);
    delete from public.order_items where order_id in (select id from gone);
    delete from public.invoices where order_id in (select id from gone);
    delete from public.orders where id in (select id from gone);
    delete from public.cart_items where cart_id in (select c.id from public.carts c join public.distributors d on d.id = c.distributor_id where d.email = '${safe}');
    delete from public.carts where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.own_prices where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.distributor_reviews where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.payout_lines where payout_id in (select p.id from public.distributor_payouts p join public.distributors d on d.id = p.distributor_id where d.email = '${safe}');
    delete from public.notification_jobs where payout_id in (select p.id from public.distributor_payouts p join public.distributors d on d.id = p.distributor_id where d.email = '${safe}');
    delete from public.distributor_payouts where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.payout_account_history where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.payout_accounts where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    delete from public.sm_events where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    update public.sm_orders set distributor_id = null, distributor_part_kobo = 0 where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    update public.sm_branches set distributor_id = null where distributor_id in (select d.id from public.distributors d where d.email = '${safe}');
    set local session_replication_role = origin;
    set local charis.personal_data_removal = 'on';
    create temp table gone_blog on commit drop as select p.id from public.blog_posts p join auth.users u on u.id = p.author_id or u.id = p.created_by where u.email = '${safe}';
    delete from public.blog_post_events where post_id in (select id from gone_blog)
      or (actor_id in (select u.id from auth.users u where u.email = '${safe}') and post_id not in (select p.id from public.blog_posts p));
    delete from public.blog_posts where id in (select id from gone_blog);
    delete from public.blog_author_events where user_id in (select u.id from auth.users u where u.email = '${safe}');
    delete from public.blog_authors where user_id in (select u.id from auth.users u where u.email = '${safe}');
    delete from public.admins where email = '${safe}';
    delete from public.notification_jobs j using public.distributors d where d.id = j.distributor_id and d.email = '${safe}';
    delete from public.admin_notifications n using public.distributors d where d.id = n.distributor_id and d.email = '${safe}';
    delete from public.distributor_events e using public.distributors d where d.id = e.distributor_id and d.email = '${safe}';
    delete from public.distributors where email = '${safe}';
    delete from auth.users where email = '${safe}';
    commit;`
}

export const removeEverythingFor = (email: string): void => { sql(removeEverythingSql(email)) }

export const setStatus = (email: string, status: 'pending' | 'approved' | 'declined' | 'closed', message = ''): void => {
  const safe = testEmail.parse(email)
  const text = z.string().regex(/^[A-Za-z .]*$/).parse(message)
  sql(`update public.distributors set approval_status = '${status}', status_message = nullif('${text}', '') where email = '${safe}'`)
}

export const createUser = async (email: string = newEmail()): Promise<TestUser> => {
  const password = randomUUID()
  const created = await call(userSchema, { path: '/auth/v1/admin/users', key: local.secretKey, body: { email, email_confirm: true } })
  const id = created.data.id
  await call(userSchema, { path: `/auth/v1/admin/users/${id}`, key: local.secretKey, method: 'PUT', body: { password } })
  return { id, email, password }
}

const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

const fromBase32 = (secret: string): Buffer => {
  const bits = Array.from(z.string().regex(/^[A-Z2-7]+$/).parse(secret)).map((c) => base32.indexOf(c).toString(2).padStart(5, '0')).join('')
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)))
}

export const totp = (secret: string, at = Date.now()): string => {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)))
  const hash = createHmac('sha1', fromBase32(secret)).update(counter).digest()
  const offset = (hash[hash.length - 1] ?? 0) & 15
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

export const newSecret = (): string => [...randomBytes(32)].map((n) => base32[n % 32]).join('')

export const giveCode = ({ id }: Readonly<{ id: string }>, secret = newSecret()): string => {
  sql(`insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
    values (gen_random_uuid(), '${z.uuid().parse(id)}', 'Charis ' || gen_random_uuid(), 'totp', 'verified', '${secret}', clock_timestamp(), clock_timestamp())`)
  return secret
}

export const codeSecret = (email: string): string => z.string().regex(/^[A-Z2-7]{16,}$/).parse(sql(`select f.secret from auth.mfa_factors f join auth.users u on u.id = f.user_id
  where u.email = '${z.email().parse(email)}' and f.status = 'verified' order by f.created_at desc limit 1`))

export const makeStaff = (user: TestUser, status: 'enrolling' | 'active' | 'removed' = 'active'): void => {
  sql(`insert into public.admins (user_id, display_name, email, status) values ('${z.uuid().parse(user.id)}', 'Test Person', '${testEmail.parse(user.email)}', '${status}')
    on conflict (user_id) do update set status = excluded.status`)
  if (status === 'active' && sql(`select count(*) from auth.mfa_factors where user_id = '${user.id}' and status = 'verified'`) === '0') giveCode(user)
  if (status === 'active') sql(`update public.admins a set factor_id = (select f.id from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified' order by f.created_at desc limit 1)
    where a.user_id = '${user.id}'`)
}

const challengeSchema = z.object({ id: z.uuid() })

export const enterCode = async (token: string, secret: string): Promise<string> => {
  const claims = z.object({ sub: z.uuid() }).parse(JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8')))
  const factor = z.uuid().parse(sql(`select id from auth.mfa_factors where user_id = '${claims.sub}' and status = 'verified' order by created_at desc limit 1`))
  const { data: challenge } = await call(challengeSchema, { path: `/auth/v1/factors/${factor}/challenge`, token, body: {} })
  const { data } = await call(sessionSchema, { path: `/auth/v1/factors/${factor}/verify`, token, body: { challenge_id: challenge.id, code: totp(secret) } })
  return data.access_token
}

export const staffSignIn = async (who: Credentials): Promise<string> => enterCode(await signIn(who), codeSecret(who.email))

export const signIn = async ({ email, password }: Credentials): Promise<string> => {
  const { data } = await call(sessionSchema, { path: '/auth/v1/token?grant_type=password', body: { email, password } })
  return data.access_token
}

type Functions = Database['public']['Functions']
export const rpc = <S extends z.ZodType, F extends keyof Functions>(
  schema: S,
  name: F,
  args: Functions[F]['Args'] extends Record<PropertyKey, never> ? null : { readonly [K in keyof Functions[F]['Args']]: JsonValue },
  token?: string,
): Promise<Reply<z.infer<S>>> => call(schema, { path: `/rest/v1/rpc/${name}`, body: args ?? {}, ...(token === undefined ? {} : { token }) })

const inboxSchema = z.object({ messages: z.array(z.object({ ID: z.string(), Created: z.iso.datetime({ offset: true }) })) })
const messageSchema = z.object({ Subject: z.string(), Text: z.string() })
const inbox = `${local.mailUrl.replace(/\/$/, '')}/api/v1`

const readJson = async <S extends z.ZodType>(schema: S, url: string): Promise<z.infer<S>> => {
  const json: unknown = await (await fetch(url)).json()
  return schema.parse(json)
}

export const emailsTo = async (email: string): Promise<readonly string[]> => {
  const found = await readJson(inboxSchema, `${inbox}/search?query=${encodeURIComponent(`to:"${email}"`)}`)
  const newestFirst = [...found.messages].sort((a, b) => b.Created.localeCompare(a.Created))
  return Promise.all(newestFirst.map(async ({ ID }) => (await readJson(messageSchema, `${inbox}/message/${ID}`)).Text))
}

const linkSchema = z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/ })

export const followLink = async (text: string): Promise<URLSearchParams> => {
  const link = linkSchema.parse(/https?:\/\/\S+\/auth\/v1\/verify\?[^\s)]+/.exec(text)?.[0])
  const response = await fetch(link, { redirect: 'manual' })
  const target = new URL(z.string().parse(response.headers.get('location')))
  return new URLSearchParams(target.hash.slice(1))
}

const jobSchema = z.strictObject({
  id: z.uuid(),
  recipient: z.string(),
  template: z.string(),
  status: z.enum(['pending', 'sending', 'sent', 'failed', 'unknown', 'skipped']),
  last_error: z.string().nullable(),
  subject: z.string(),
  text: z.string(),
  path: z.string().nullable(),
})
export type SavedEmail = z.infer<typeof jobSchema>

export const savedEmails = (distributorEmail: string): readonly SavedEmail[] =>
  z.array(jobSchema).parse(JSON.parse(sql(`select coalesce(json_agg(json_build_object('id', j.id, 'recipient', j.recipient, 'template', j.template, 'status', j.status,
    'last_error', j.last_error, 'subject', j.payload ->> 'subject', 'text', j.payload ->> 'text', 'path', j.payload ->> 'path') order by j.recipient), '[]')
    from public.notification_jobs j join public.distributors d on d.id = j.distributor_id where d.email = '${testEmail.parse(distributorEmail)}'`)))

export const waitFor = async <T>(read: () => T, done: (value: T) => boolean): Promise<T> => {
  const end = Date.now() + 20_000
  for (;;) {
    const value = read()
    if (done(value) || Date.now() > end) return value
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

const kong = `http://supabase_kong_${project}:8000/functions/v1`
const addresses = {
  send_notifications_url: `${kong}/send-notifications`,
  invoice_pdf_url: `${kong}/invoice-pdf`,
} as const

export type VaultName = keyof typeof addresses | 'webhook_secret'

export const setVault = (name: VaultName, value: string): void => { sql(`select vault.update_secret((select id from vault.secrets where name = '${name}'), '${value}')`) }

export const restoreVault = (name: VaultName): void => { setVault(name, name === 'webhook_secret' ? testEnv.WEBHOOK_SECRET : addresses[name]) }
