import { afterEach, describe, expect, it, vi } from 'vitest'
import { decide, isSlug, readVars, route, timeoutMs, type Decision, type Fetch } from '../../apps/website/worker/decide'
import { authorDescription, authorTags, escapeHtml, escapeXml, homeTags, pictureUrl, postTags, realPages, rssXml, sitemapXml, type SlugRow } from '../../apps/website/worker/meta'

const siteUrl = 'https://foodsfromcharis.com'
const supabaseUrl = 'https://project.supabase.co'
const sites = { siteUrl, supabaseUrl }
const vars = { SUPABASE_URL: `${supabaseUrl}/`, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc', SITE_URL: siteUrl }
const hostile = `Tom & Jerry's <b>"best"</b> oats`

const post = { id: '7f0c3f5e-1d2b-4c3a-9e8f-0a1b2c3d4e5f', slug: 'oats-for-breakfast', title: hostile, summary: `Why ${hostile}`, cover_path: 'posts/7f0c3f5e-1d2b-4c3a-9e8f-0a1b2c3d4e5f.jpg', body: 'x' }
const author = { slug: 'ada-obi', name: 'Ada <Obi> & "Co"', role_title: 'Cook', bio: "Ada's kitchen", photo_path: 'authors/0b1c2d3e-4f50-4617-8899-aabbccddeeff/1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d.jpg', post_count: 1, posts: [], more: false }

const row = (n: number, extra: Partial<SlugRow> = {}): SlugRow => ({
  slug: `post-${String(n)}`,
  title: `Post ${String(n)} & <more>`,
  summary: `Summary ${String(n)} "quoted" 'single'`,
  published_at: `2026-12-${String(10 + (n % 10)).padStart(2, '0')}T08:00:00.123456+00:00`,
  updated_at: '2026-12-20T09:30:00.654321+00:00',
  author_slug: n % 2 === 0 ? 'ada-obi' : 'bayo-ola',
  author_name: 'Ada & Bayo',
  ...extra,
})

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

type Call = Readonly<{ url: string; init: Parameters<Fetch>[1] }>

const harness = (reply: (url: string, signal: AbortSignal) => Promise<Response>, given: unknown = vars): Readonly<{ run: (path: string, method?: string) => Promise<Decision>; calls: Call[]; logs: string[] }> => {
  const calls: Call[] = []
  const logs: string[] = []
  const fetch: Fetch = (url, init) => {
    calls.push({ url, init })
    return reply(url, init.signal)
  }
  const run = (path: string, method = 'GET'): Promise<Decision> => decide(new Request(`${siteUrl}${path}`, { method }), { vars: given, fetch, log: (line) => { logs.push(line) } })
  return { run, calls, logs }
}

const answer = (body: unknown, status = 200): ((url: string, signal: AbortSignal) => Promise<Response>) => () => Promise.resolve(json(body, status))

const page = (decision: Decision): Readonly<{ status: number; cache: string; tags: string | null }> => {
  if (decision.kind !== 'page') throw new Error(`expected a page, got ${decision.kind}`)
  return { status: decision.status, cache: decision.cache, tags: decision.tags }
}

const xmlOf = async (decision: Decision): Promise<Readonly<{ status: number; type: string | null; cache: string | null; retry: string | null; body: string }>> => {
  if (decision.kind !== 'xml') throw new Error(`expected xml, got ${decision.kind}`)
  const { response } = decision
  return { status: response.status, type: response.headers.get('content-type'), cache: response.headers.get('cache-control'), retry: response.headers.get('retry-after'), body: await response.text() }
}

const plain = { status: 200, cache: 'no-store', tags: null }
const gone = { status: 404, cache: 'no-store', tags: null }

afterEach(() => { vi.useRealTimers() })

describe('meta.ts escaping', () => {
  it('escapes & < > " and \' for HTML', () => {
    expect(escapeHtml(`a & b < c > d " e ' f`)).toBe('a &amp; b &lt; c &gt; d &quot; e &#39; f')
    expect(escapeHtml('&amp;')).toBe('&amp;amp;')
  })

  it('escapes & < > " and \' for XML', () => {
    expect(escapeXml(`a & b < c > d " e ' f`)).toBe('a &amp; b &lt; c &gt; d &quot; e &apos; f')
  })
})

describe('meta.ts tags', () => {
  it('writes the blog home tags with fixed words and an absolute logo', () => {
    expect(homeTags(sites)).toBe([
      '<title>The Charis Blog | Charis Foods</title>',
      '<meta name="description" content="Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.">',
      '<link rel="canonical" href="https://foodsfromcharis.com/blog">',
      '<meta property="og:title" content="The Charis Blog">',
      '<meta property="og:description" content="Breakfast ideas, how our foods are made, and news from our kitchen in Port Harcourt.">',
      '<meta property="og:image" content="https://foodsfromcharis.com/logo512.png">',
      '<meta property="og:url" content="https://foodsfromcharis.com/blog">',
      '<meta property="og:type" content="website">',
      '<meta property="og:site_name" content="Charis Foods">',
      '<meta name="twitter:card" content="summary_large_image">',
    ].join(''))
  })

  it('writes a post\'s own tags, every text escaped, with the cover\'s full address', () => {
    const tags = postTags(post, sites)
    const safe = 'Tom &amp; Jerry&#39;s &lt;b&gt;&quot;best&quot;&lt;/b&gt; oats'
    expect(tags).toContain(`<title>${safe} | Charis Foods</title>`)
    expect(tags).toContain(`<meta name="description" content="Why ${safe}">`)
    expect(tags).toContain('<link rel="canonical" href="https://foodsfromcharis.com/blog/oats-for-breakfast">')
    expect(tags).toContain(`<meta property="og:title" content="${safe}">`)
    expect(tags).toContain(`<meta property="og:description" content="Why ${safe}">`)
    expect(tags).toContain('<meta property="og:image" content="https://project.supabase.co/storage/v1/object/public/blog-images/posts/7f0c3f5e-1d2b-4c3a-9e8f-0a1b2c3d4e5f-card.jpg">')
    expect(tags).toContain('<meta property="og:url" content="https://foodsfromcharis.com/blog/oats-for-breakfast">')
    expect(tags).toContain('<meta property="og:type" content="article">')
    expect(tags).toContain('<meta name="twitter:card" content="summary_large_image">')
    expect(tags).not.toMatch(/<b>|"best"|'s/)
  })

  it('writes an author\'s tags with their photo, or the logo when they have none', () => {
    const tags = authorTags(author, sites)
    expect(tags).toContain('<title>Ada &lt;Obi&gt; &amp; &quot;Co&quot; | Charis Foods</title>')
    expect(tags).toContain('<meta name="description" content="Ada&#39;s kitchen">')
    expect(tags).toContain('<meta property="og:type" content="profile">')
    expect(tags).toContain('<meta property="og:url" content="https://foodsfromcharis.com/blog/author/ada-obi">')
    expect(tags).toContain(`<meta property="og:image" content="${pictureUrl(supabaseUrl, author.photo_path)}">`)
    expect(authorTags({ ...author, photo_path: null }, sites)).toContain('<meta property="og:image" content="https://foodsfromcharis.com/logo512.png">')
  })

  it('describes an author with no bio in fixed words', () => {
    expect(authorDescription({ ...author, bio: '  ' })).toBe('Posts by Ada <Obi> & "Co" on the Charis Blog.')
    expect(authorDescription(author)).toBe("Ada's kitchen")
  })
})

describe('meta.ts sitemap and RSS', () => {
  it('lists the real pages, the blog, every live post and each author once', () => {
    const text = sitemapXml([row(1), row(2), row(3)], siteUrl)
    expect(text.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true)
    for (const path of [...realPages, '/blog', '/blog/post-1', '/blog/post-2', '/blog/post-3', '/blog/author/ada-obi', '/blog/author/bayo-ola']) {
      expect(text).toContain(`<loc>${siteUrl}${path}</loc>`)
    }
    expect(text.match(/<loc>/g)).toHaveLength(realPages.length + 1 + 3 + 2)
    expect(text).toContain('<url><loc>https://foodsfromcharis.com/blog/post-1</loc><lastmod>2026-12-20</lastmod></url>')
    expect(text).toContain('<url><loc>https://foodsfromcharis.com/</loc></url>')
    expect(text.trimEnd().endsWith('</urlset>')).toBe(true)
  })

  it('writes RSS 2.0 of the newest 20, every text escaped', () => {
    const rows = Array.from({ length: 25 }, (_, i) => row(i + 1))
    const text = rssXml(rows, siteUrl)
    expect(text).toContain('<rss version="2.0"')
    expect(text.match(/<item>/g)).toHaveLength(20)
    expect(text).toContain('<link>https://foodsfromcharis.com/blog/post-20</link>')
    expect(text).not.toContain('/blog/post-21<')
    expect(text).toContain('<title>Post 1 &amp; &lt;more&gt;</title>')
    expect(text).toContain('<description>Summary 1 &quot;quoted&quot; &apos;single&apos;</description>')
    expect(text).toContain('<dc:creator>Ada &amp; Bayo</dc:creator>')
    expect(text).toContain('<pubDate>Fri, 11 Dec 2026 08:00:00 GMT</pubDate>')
    expect(text).toContain('<lastBuildDate>Fri, 11 Dec 2026 08:00:00 GMT</lastBuildDate>')
    expect(text).toContain('<atom:link href="https://foodsfromcharis.com/blog/rss.xml" rel="self" type="application/rss+xml"/>')
  })

  it('writes an empty feed when nothing is live', () => {
    const text = rssXml([], siteUrl)
    expect(text).not.toContain('<item>')
    expect(text).not.toContain('lastBuildDate')
    expect(text).toContain('<title>The Charis Blog</title>')
  })
})

describe('decide.ts addresses', () => {
  it.each([
    ['/sitemap.xml', { kind: 'sitemap' }],
    ['/blog', { kind: 'home' }],
    ['/blog/', { kind: 'home' }],
    ['/blog/rss.xml', { kind: 'rss' }],
    ['/blog/oats-for-breakfast', { kind: 'post', slug: 'oats-for-breakfast' }],
    ['/blog/oats-for-breakfast/', { kind: 'post', slug: 'oats-for-breakfast' }],
    ['/blog/author/ada-obi', { kind: 'author', slug: 'ada-obi' }],
    ['/blog/author/ada-obi/', { kind: 'author', slug: 'ada-obi' }],
    ['/blog/Oats', { kind: 'missing' }],
    ['/blog/ab', { kind: 'missing' }],
    ['/blog/a/b/c', { kind: 'missing' }],
    ['/blog/author/AB', { kind: 'missing' }],
    ['/blog/writer/ada-obi', { kind: 'missing' }],
    ['/blog//', { kind: 'missing' }],
    ['/blogs', { kind: 'other' }],
    ['/', { kind: 'other' }],
    ['/about', { kind: 'other' }],
  ])('%s', (path, expected) => {
    expect(route(path)).toEqual(expected)
  })

  it('takes slugs of 3 to 80 lower-case letters and digits joined by single hyphens', () => {
    expect(isSlug('abc')).toBe(true)
    expect(isSlug('a'.repeat(80))).toBe(true)
    expect(isSlug('a'.repeat(81))).toBe(false)
    expect(isSlug('a--b')).toBe(false)
    expect(isSlug('-ab')).toBe(false)
  })
})

describe('decide.ts Worker variables', () => {
  it('keeps the origins and the key', () => {
    expect(readVars(vars)).toEqual({ siteUrl, supabaseUrl, key: 'sb_publishable_abc' })
    expect(readVars({ ...vars, SITE_URL: 'http://localhost:8787', SUPABASE_URL: 'http://127.0.0.1:54321' })).toEqual({ siteUrl: 'http://localhost:8787', supabaseUrl: 'http://127.0.0.1:54321', key: 'sb_publishable_abc' })
  })

  it.each([
    [{}, 'SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SITE_URL'],
    [{ ...vars, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abc' }, 'SUPABASE_PUBLISHABLE_KEY'],
    [{ ...vars, SITE_URL: 'http://foodsfromcharis.com' }, 'SITE_URL'],
    [{ ...vars, SUPABASE_URL: 'http://project.supabase.co' }, 'SUPABASE_URL'],
    [{ ...vars, SUPABASE_URL: 'http://127.0.0.1:54321' }, 'SUPABASE_URL'],
    [{ ...vars, SUPABASE_URL: 'not a url' }, 'SUPABASE_URL'],
  ])('refuses %j', (given, names) => {
    expect(readVars(given)).toBe(names)
  })
})

describe('decide.ts answers', () => {
  it('sends every method but GET and HEAD, and every other address, straight to the built files', async () => {
    const { run, calls } = harness(answer(post))
    expect(await run('/blog/oats-for-breakfast', 'POST')).toEqual({ kind: 'assets' })
    expect(await run('/about')).toEqual({ kind: 'assets' })
    expect(calls).toEqual([])
  })

  it('answers any other /blog address with the built page and 404, without asking the database', async () => {
    const { run, calls } = harness(answer(post), {})
    expect(page(await run('/blog/a/b/c'))).toEqual(gone)
    expect(calls).toEqual([])
  })

  it('writes the blog home tags without asking the database', async () => {
    const { run, calls } = harness(answer(post))
    expect(page(await run('/blog'))).toEqual({ status: 200, cache: 'no-cache', tags: homeTags(sites) })
    expect(page(await run('/blog/', 'HEAD'))).toEqual({ status: 200, cache: 'no-cache', tags: homeTags(sites) })
    expect(calls).toEqual([])
  })

  it('asks for one post with the publishable key and writes its tags', async () => {
    const { run, calls, logs } = harness(answer(post))
    expect(page(await run('/blog/oats-for-breakfast'))).toEqual({ status: 200, cache: 'no-cache', tags: postTags(post, sites) })
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(`${supabaseUrl}/rest/v1/rpc/blog_post?slug=oats-for-breakfast`)
    expect(calls[0]?.init.headers).toEqual({ apikey: 'sb_publishable_abc', accept: 'application/json' })
    expect(logs).toEqual([])
  })

  it('answers 404 only when the database says null with status 200', async () => {
    expect(page(await harness(answer(null)).run('/blog/taken-down'))).toEqual(gone)
    expect(page(await harness(answer(null)).run('/blog/author/nobody-here'))).toEqual(gone)
  })

  it('writes an author\'s tags', async () => {
    const { run, calls } = harness(answer(author))
    expect(page(await run('/blog/author/ada-obi'))).toEqual({ status: 200, cache: 'no-cache', tags: authorTags(author, sites) })
    expect(calls[0]?.url).toBe(`${supabaseUrl}/rest/v1/rpc/blog_author?slug=ada-obi`)
  })

  it.each([401, 404, 500, 503])('answers the plain page for a %i from the database, and logs one line', async (status) => {
    const { run, logs } = harness(answer({ message: 'no' }, status))
    expect(page(await run('/blog/oats-for-breakfast'))).toEqual(plain)
    expect(page(await run('/blog/author/ada-obi'))).toEqual(plain)
    expect(logs).toEqual([`charis-website blog: /blog/oats-for-breakfast: status ${String(status)}`, `charis-website blog: /blog/author/ada-obi: status ${String(status)}`])
  })

  it('cancels a failed reply body and accepts a failed reply with no body', async () => {
    const cancel = vi.fn()
    const stream = new ReadableStream({ cancel })
    const failed = harness(() => Promise.resolve(new Response(stream, { status: 503 })))
    expect(page(await failed.run('/blog/oats-for-breakfast'))).toEqual(plain)
    expect(cancel).toHaveBeenCalledOnce()
    const empty = harness(() => Promise.resolve(new Response(null, { status: 503 })))
    expect(page(await empty.run('/blog/oats-for-breakfast'))).toEqual(plain)
  })

  it('answers the plain page for a reply of the wrong shape or not JSON', async () => {
    const wrong = harness(answer({ slug: 'oats-for-breakfast' }))
    expect(page(await wrong.run('/blog/oats-for-breakfast'))).toEqual(plain)
    expect(wrong.logs).toEqual(['charis-website blog: /blog/oats-for-breakfast: an answer of the wrong shape'])
    const garbled = harness(() => Promise.resolve(new Response('<html>', { status: 200 })))
    expect(page(await garbled.run('/blog/author/ada-obi'))).toEqual(plain)
    expect(garbled.logs).toEqual(['charis-website blog: /blog/author/ada-obi: no readable answer'])
  })

  it('answers the plain page when the database cannot be reached', async () => {
    const { run, logs } = harness(() => Promise.reject(new TypeError('fetch failed')))
    expect(page(await run('/blog/oats-for-breakfast'))).toEqual(plain)
    expect(logs).toEqual(['charis-website blog: /blog/oats-for-breakfast: no readable answer'])
  })

  it('gives up after 3 seconds and answers the plain page, or 503 for XML', async () => {
    vi.useFakeTimers()
    const slow = (_url: string, signal: AbortSignal): Promise<Response> => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => { reject(new Error('aborted')) })
    })
    const { run, logs } = harness(slow)
    const pending = run('/blog/oats-for-breakfast')
    await vi.advanceTimersByTimeAsync(timeoutMs - 1)
    const early = await Promise.race([pending.then(() => 'answered'), Promise.resolve('waiting')])
    expect(early).toBe('waiting')
    await vi.advanceTimersByTimeAsync(1)
    expect(page(await pending)).toEqual(plain)
    const feed = run('/blog/rss.xml')
    await vi.advanceTimersByTimeAsync(timeoutMs)
    expect((await xmlOf(await feed)).status).toBe(503)
    expect(logs).toEqual(['charis-website blog: /blog/oats-for-breakfast: no answer in 3 seconds', 'charis-website blog: /blog/rss.xml: no answer in 3 seconds'])
  })

  it('clears its timer once the database answers', async () => {
    vi.useFakeTimers()
    await harness(answer(post)).run('/blog/oats-for-breakfast')
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([{}, { ...vars, SUPABASE_URL: 'http://project.supabase.co' }, { ...vars, SITE_URL: 'http://foodsfromcharis.com' }])('answers the plain page and 503 for XML with bad variables %j', async (given) => {
    const { run, calls, logs } = harness(answer(post), given)
    expect(page(await run('/blog'))).toEqual(plain)
    expect(page(await run('/blog/oats-for-breakfast'))).toEqual(plain)
    expect((await xmlOf(await run('/sitemap.xml'))).status).toBe(503)
    expect(calls).toEqual([])
    expect(logs).toHaveLength(3)
    expect(logs[0]).toMatch(/^charis-website blog: \/blog: bad or missing Worker variables: /)
  })

  it('writes the sitemap and RSS from blog_post_slugs', async () => {
    const rows = [row(1), row(2)]
    const { run, calls } = harness(answer(rows))
    expect(await xmlOf(await run('/sitemap.xml'))).toEqual({ status: 200, type: 'application/xml; charset=utf-8', cache: 'public, max-age=300', retry: null, body: sitemapXml(rows, siteUrl) })
    expect(await xmlOf(await run('/blog/rss.xml'))).toEqual({ status: 200, type: 'application/rss+xml; charset=utf-8', cache: 'public, max-age=300', retry: null, body: rssXml(rows, siteUrl) })
    expect(calls.map((call) => call.url)).toEqual([`${supabaseUrl}/rest/v1/rpc/blog_post_slugs`, `${supabaseUrl}/rest/v1/rpc/blog_post_slugs`])
  })

  it.each([
    ['a 500', answer({ message: 'no' }, 500)],
    ['a 200 null', answer(null)],
    ['a bad date', answer([row(1, { published_at: 'yesterday' })])],
  ])('answers 503 with Retry-After for the sitemap and RSS on %s', async (_name, reply) => {
    const { run } = harness(reply)
    for (const path of ['/sitemap.xml', '/blog/rss.xml']) {
      expect(await xmlOf(await run(path))).toEqual({ status: 503, type: 'text/plain; charset=utf-8', cache: 'no-store', retry: '300', body: 'This feed is not available right now. Try again in a few minutes.\n' })
    }
  })
})
