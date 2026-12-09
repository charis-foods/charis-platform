import { z } from 'zod'
import { authorTags, homeTags, postTags, rssXml, sitemapXml, type Sites } from './meta.ts'

export type Fetch = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<Response>

export type Deps = Readonly<{ vars: unknown; fetch: Fetch; log: (line: string) => void }>

export type Decision =
  | Readonly<{ kind: 'assets' }>
  | Readonly<{ kind: 'page'; status: 200 | 404; cache: 'no-cache' | 'no-store'; tags: string | null }>
  | Readonly<{ kind: 'xml'; response: Response }>

export type Route =
  | Readonly<{ kind: 'home' | 'rss' | 'sitemap' | 'missing' | 'other' }>
  | Readonly<{ kind: 'post' | 'author'; slug: string }>

export const timeoutMs = 3000

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/
const slug = z.string().regex(slugPattern).min(3).max(80)

export const isSlug = (text: string): boolean => slug.safeParse(text).success

export const route = (pathname: string): Route => {
  if (pathname === '/sitemap.xml') return { kind: 'sitemap' }
  if (pathname === '/blog' || pathname === '/blog/') return { kind: 'home' }
  if (pathname === '/blog/rss.xml') return { kind: 'rss' }
  if (!pathname.startsWith('/blog/')) return { kind: 'other' }
  const parts = pathname.slice('/blog/'.length).replace(/\/$/, '').split('/')
  const [first = '', second = ''] = parts
  if (parts.length === 1 && isSlug(first)) return { kind: 'post', slug: first }
  if (parts.length === 2 && first === 'author' && isSlug(second)) return { kind: 'author', slug: second }
  return { kind: 'missing' }
}

const isLocal = (url: URL): boolean => url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')

type Config = Sites & Readonly<{ key: string }>

const varsSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
  SITE_URL: z.url(),
}).transform((vars, ctx): Config => {
  const site = new URL(vars.SITE_URL)
  const supabase = new URL(vars.SUPABASE_URL)
  if (site.protocol !== 'https:' && !isLocal(site)) ctx.addIssue({ code: 'custom', path: ['SITE_URL'], message: 'must start https://' })
  if (supabase.protocol !== 'https:' && !(isLocal(supabase) && isLocal(site))) ctx.addIssue({ code: 'custom', path: ['SUPABASE_URL'], message: 'must start https://' })
  return { siteUrl: site.origin, supabaseUrl: supabase.origin, key: vars.SUPABASE_PUBLISHABLE_KEY }
})

export const readVars = (vars: unknown): Config | string => {
  const parsed = varsSchema.safeParse(vars)
  return parsed.success ? parsed.data : parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
}

const text = z.string()

const postSchema = z.object({ slug, title: text, summary: text, cover_path: text }).nullable()
const authorSchema = z.object({ slug, name: text, bio: text, photo_path: text.nullable() }).nullable()
const slugsSchema = z.array(z.object({
  slug,
  title: text,
  summary: text,
  published_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
  author_slug: slug,
  author_name: text,
}))

type Got = Readonly<{ ok: true; data: unknown }> | Readonly<{ ok: false; why: string }>

const getJson = async (deps: Deps, config: Config, path: string): Promise<Got> => {
  const controller = new AbortController()
  const timer = setTimeout(() => { controller.abort() }, timeoutMs)
  try {
    const reply = await deps.fetch(`${config.supabaseUrl}/rest/v1/rpc/${path}`, { headers: { apikey: config.key, accept: 'application/json' }, signal: controller.signal })
    if (reply.status !== 200) {
      await reply.body?.cancel()
      return { ok: false, why: `status ${String(reply.status)}` }
    }
    const data: unknown = JSON.parse(await reply.text())
    return { ok: true, data }
  } catch {
    return { ok: false, why: controller.signal.aborted ? `no answer in ${String(timeoutMs / 1000)} seconds` : 'no readable answer' }
  } finally {
    clearTimeout(timer)
  }
}

const read = async <S extends z.ZodType>(deps: Deps, config: Config, path: string, schema: S): Promise<Readonly<{ ok: true; data: z.infer<S> }> | Readonly<{ ok: false; why: string }>> => {
  const got = await getJson(deps, config, path)
  if (!got.ok) return got
  const parsed = schema.safeParse(got.data)
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, why: 'an answer of the wrong shape' }
}

const assets: Decision = { kind: 'assets' }
const plainPage: Decision = { kind: 'page', status: 200, cache: 'no-store', tags: null }
const notFound: Decision = { kind: 'page', status: 404, cache: 'no-store', tags: null }
const tagged = (tags: string): Decision => ({ kind: 'page', status: 200, cache: 'no-cache', tags })

const unavailable = (): Decision => ({
  kind: 'xml',
  response: new Response('This feed is not available right now. Try again in a few minutes.\n', {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '300', 'cache-control': 'no-store' },
  }),
})

const xml = (body: string, type: string): Decision => ({
  kind: 'xml',
  response: new Response(body, { status: 200, headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'public, max-age=300' } }),
})

export const decide = async (request: Request, deps: Deps): Promise<Decision> => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return assets
  const pathname = new URL(request.url).pathname
  const where = route(pathname)
  if (where.kind === 'other') return assets
  if (where.kind === 'missing') return notFound
  const failed = (why: string): Decision => {
    deps.log(`charis-website blog: ${pathname}: ${why}`)
    return where.kind === 'rss' || where.kind === 'sitemap' ? unavailable() : plainPage
  }
  const config = readVars(deps.vars)
  if (typeof config === 'string') return failed(`bad or missing Worker variables: ${config}`)
  switch (where.kind) {
    case 'home':
      return tagged(homeTags(config))
    case 'post': {
      const got = await read(deps, config, `blog_post?slug=${where.slug}`, postSchema)
      if (!got.ok) return failed(got.why)
      return got.data === null ? notFound : tagged(postTags(got.data, config))
    }
    case 'author': {
      const got = await read(deps, config, `blog_author?slug=${where.slug}`, authorSchema)
      if (!got.ok) return failed(got.why)
      return got.data === null ? notFound : tagged(authorTags(got.data, config))
    }
    case 'rss':
    case 'sitemap': {
      const got = await read(deps, config, 'blog_post_slugs', slugsSchema)
      if (!got.ok) return failed(got.why)
      return where.kind === 'rss' ? xml(rssXml(got.data, config.siteUrl), 'application/rss+xml') : xml(sitemapXml(got.data, config.siteUrl), 'application/xml')
    }
  }
}
