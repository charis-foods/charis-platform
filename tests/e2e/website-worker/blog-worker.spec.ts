import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test, type APIResponse, type Page } from '@playwright/test'
import { createUser, makeStaff, removeEverythingFor, sql, type TestUser } from '../../auth/local'
import { testEnv } from '../../env'

const closedUrl = 'http://localhost:8788'
const siteUrl = 'http://localhost:8787'
const supabaseUrl = new URL(testEnv.VITE_SUPABASE_URL).origin
const builtPage = (): string => readFileSync('apps/website/dist/index.html', 'utf8')

const token = randomUUID().slice(0, 8)
const cover = `posts/${randomUUID()}.jpg`
const live = { slug: `worker-live-${token}`, title: `Live ${token} & <b> "quoted" 'single'`, summary: `Summary ${token} & <i> "q" 's'` }
const down = { slug: `worker-down-${token}`, title: `Down ${token} taken down`, summary: `Summary ${token} taken down` }
const author = { slug: `worker-author-${token}`, name: `Ada & <Writer> "${token}"`, bio: `Ada's kitchen & <notes>` }
const escaped = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`

let staff: TestUser | undefined

test.beforeAll(async () => {
  const user = await createUser()
  staff = user
  makeStaff(user)
  const id = quoted(user.id)
  const body = quoted('Oats are good for breakfast. '.repeat(10))
  sql(`begin;
    insert into public.blog_authors (user_id, name, slug, slug_fixed, role_title, bio, created_at, updated_at)
      values (${id}, ${quoted(author.name)}, ${quoted(author.slug)}, true, 'Cook', ${quoted(author.bio)}, now(), now());
    insert into public.blog_posts (id, slug, title, summary, body, cover_path, cover_alt, author_id, topic, status, ever_published, published_at, last_published_at, created_at, updated_at, created_by, updated_by)
      values (gen_random_uuid(), ${quoted(live.slug)}, ${quoted(live.title)}, ${quoted(live.summary)}, ${body}, ${quoted(cover)}, 'A bowl of oats', ${id}, 'recipes', 'published', true, now(), now(), now(), now(), ${id}, ${id});
    insert into public.blog_posts (id, slug, title, summary, body, cover_path, cover_alt, author_id, topic, status, ever_published, published_at, last_published_at, unpublished_at, unpublished_by, created_at, updated_at, created_by, updated_by)
      values (gen_random_uuid(), ${quoted(down.slug)}, ${quoted(down.title)}, ${quoted(down.summary)}, ${body}, ${quoted(cover)}, 'A bowl of oats', ${id}, 'recipes', 'unpublished', true, now() - interval '1 hour', now() - interval '1 hour', now(), ${id}, now(), now(), ${id}, ${id});
    commit;`)
})

test.afterAll(() => {
  if (staff !== undefined) removeEverythingFor(staff.email)
})

const metaContent = (html: string, attr: 'name' | 'property', key: string): readonly string[] =>
  [...html.matchAll(new RegExp(`<meta ${attr}="${key.replace('.', '\\.')}" content="([^"]*)">`, 'g'))].map((match) => match[1] ?? '')

const parsesAsXml = (page: Page, text: string): Promise<Readonly<{ root: string; errors: number }>> =>
  page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'application/xml')
    return { root: doc.documentElement.nodeName, errors: doc.getElementsByTagName('parsererror').length }
  }, text)

const headerOf = (response: APIResponse, name: string): string | undefined => response.headers()[name]

test('a live post gets its own escaped title and share tags', async ({ request }) => {
  const response = await request.get(`/blog/${live.slug}`)
  expect(response.status()).toBe(200)
  expect(headerOf(response, 'cache-control')).toBe('no-cache')
  const html = await response.text()
  expect(html.match(/<title>/g)).toHaveLength(1)
  expect(html).toContain(`<title>${escaped(live.title)} | Charis Foods</title>`)
  expect(html).toContain(`Live ${token} &amp; &lt;b&gt; &quot;quoted&quot; &#39;single&#39;`)
  expect(html).not.toContain(live.title)
  expect(metaContent(html, 'name', 'description')).toEqual([escaped(live.summary)])
  expect(html).toContain(`<link rel="canonical" href="${siteUrl}/blog/${live.slug}">`)
  expect(metaContent(html, 'property', 'og:title')).toEqual([escaped(live.title)])
  expect(metaContent(html, 'property', 'og:description')).toEqual([escaped(live.summary)])
  expect(metaContent(html, 'property', 'og:image')).toEqual([`${supabaseUrl}/storage/v1/object/public/blog-images/${cover.replace(/\.(jpg|png)$/, '-card.$1')}`])
  expect(metaContent(html, 'property', 'og:url')).toEqual([`${siteUrl}/blog/${live.slug}`])
  expect(metaContent(html, 'property', 'og:type')).toEqual(['article'])
  expect(metaContent(html, 'property', 'og:site_name')).toEqual(['Charis Foods'])
  expect(metaContent(html, 'name', 'twitter:card')).toEqual(['summary_large_image'])
  expect(html).toContain('<div id="root"></div>')
  expect(html).not.toContain('Charis Foods Limited')
})

test('a taken down post, an unknown slug and any other blog address answer 404 with Page not found', async ({ page, request }) => {
  for (const path of [`/blog/${down.slug}`, `/blog/no-such-post-${token}`, `/blog/author/no-such-author-${token}`, '/blog/a/b/c']) {
    const raw = await request.get(path)
    expect([path, raw.status(), headerOf(raw, 'cache-control')]).toEqual([path, 404, 'no-store'])
    expect(await raw.text()).toBe(builtPage())
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  }
})

test('an author page gets the author\'s tags', async ({ request }) => {
  const response = await request.get(`/blog/author/${author.slug}`)
  expect(response.status()).toBe(200)
  const html = await response.text()
  expect(html).toContain(`<title>${escaped(author.name)} | Charis Foods</title>`)
  expect(metaContent(html, 'name', 'description')).toEqual([escaped(author.bio)])
  expect(metaContent(html, 'property', 'og:type')).toEqual(['profile'])
  expect(metaContent(html, 'property', 'og:url')).toEqual([`${siteUrl}/blog/author/${author.slug}`])
  expect(metaContent(html, 'property', 'og:image')).toEqual([`${siteUrl}/logo512.png`])
})

test('the blog home gets its fixed tags', async ({ request }) => {
  for (const path of ['/blog', '/blog/']) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('<title>The Charis Blog | Charis Foods</title>')
    expect(metaContent(html, 'property', 'og:title')).toEqual(['The Charis Blog'])
    expect(metaContent(html, 'property', 'og:url')).toEqual([`${siteUrl}/blog`])
    expect(metaContent(html, 'property', 'og:image')).toEqual([`${siteUrl}/logo512.png`])
    expect(metaContent(html, 'property', 'og:type')).toEqual(['website'])
  }
})

test('the sitemap and the RSS feed are valid XML listing the live post and not the taken down one', async ({ page, request }) => {
  await page.goto('/robots.txt')
  const sitemap = await request.get('/sitemap.xml')
  expect([sitemap.status(), headerOf(sitemap, 'content-type'), headerOf(sitemap, 'cache-control')]).toEqual([200, 'application/xml; charset=utf-8', 'public, max-age=300'])
  const map = await sitemap.text()
  expect(await parsesAsXml(page, map)).toEqual({ root: 'urlset', errors: 0 })
  for (const path of ['/', '/about', '/where', '/blog', `/blog/${live.slug}`, `/blog/author/${author.slug}`]) expect(map).toContain(`<loc>${siteUrl}${path}</loc>`)
  expect(map).not.toContain(down.slug)
  const rss = await request.get('/blog/rss.xml')
  expect([rss.status(), headerOf(rss, 'content-type'), headerOf(rss, 'cache-control')]).toEqual([200, 'application/rss+xml; charset=utf-8', 'public, max-age=300'])
  const feed = await rss.text()
  expect(await parsesAsXml(page, feed)).toEqual({ root: 'rss', errors: 0 })
  expect(feed).toContain(`<link>${siteUrl}/blog/${live.slug}</link>`)
  expect(feed).toContain(`<title>Live ${token} &amp; &lt;b&gt; &quot;quoted&quot; &apos;single&apos;</title>`)
  expect(feed).not.toContain(down.slug)
  expect(feed.match(/<item>/g)?.length ?? 0).toBeLessThanOrEqual(20)
})

const builtScript = (): string => {
  const found = /<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"/.exec(builtPage())?.[1]
  if (found === undefined) throw new Error('the built page names no script')
  return found
}

test('the script runs first only for the listed addresses: they carry x-charis-worker, other pages and files do not', async ({ request }) => {
  for (const path of ['/blog', '/blog/', `/blog/${live.slug}`, `/blog/${down.slug}`, '/blog/a/b/c', `/blog/author/${author.slug}`, '/blog/rss.xml', '/sitemap.xml']) {
    const response = await request.get(path)
    expect([path, headerOf(response, 'x-charis-worker')]).toEqual([path, '1'])
  }
  const posted = await request.post(`/blog/${live.slug}`, { data: {} })
  expect(headerOf(posted, 'x-charis-worker')).toBe('1')
  expect(await posted.text()).not.toContain('og:title')
  for (const path of ['/', '/about', '/where']) {
    const response = await request.get(path)
    expect([path, response.status(), headerOf(response, 'x-charis-worker')]).toEqual([path, 200, undefined])
    expect(await response.text()).toBe(builtPage())
  }
  const robots = await request.get('/robots.txt')
  expect([headerOf(robots, 'x-charis-worker'), headerOf(robots, 'content-type')?.startsWith('text/plain')]).toEqual([undefined, true])
  expect(await robots.text()).toBe(readFileSync('apps/website/dist/robots.txt', 'utf8'))
  const logo = await request.get('/logo512.png')
  expect([logo.status(), headerOf(logo, 'content-type'), headerOf(logo, 'x-charis-worker')]).toEqual([200, 'image/png', undefined])
  const script = await request.get(builtScript())
  expect([script.status(), headerOf(script, 'x-charis-worker')]).toEqual([200, undefined])
})

test('a deep link to a post loads the app with its script and stylesheet as themselves', async ({ page }) => {
  const types: string[] = []
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname
    if (path.startsWith('/assets/') && (path.endsWith('.js') || path.endsWith('.css'))) types.push(`${path.endsWith('.js') ? 'js' : 'css'} ${response.headers()['content-type'] ?? ''}`)
  })
  const response = await page.goto(`/blog/${live.slug}`)
  expect(response?.status()).toBe(200)
  await expect(page.locator('#root')).not.toBeEmpty()
  expect(types.some((line) => /^js (text|application)\/javascript/.test(line))).toBe(true)
  expect(types.some((line) => /^css text\/css/.test(line))).toBe(true)
})

test('with the database unreachable a post answers 200 with the plain page, and the XML answers 503', async ({ request }) => {
  for (const path of [`/blog/${live.slug}`, `/blog/author/${author.slug}`]) {
    const response = await request.get(`${closedUrl}${path}`)
    expect([path, response.status(), headerOf(response, 'cache-control'), headerOf(response, 'x-charis-worker')]).toEqual([path, 200, 'no-store', '1'])
    expect(await response.text()).toBe(builtPage())
  }
  for (const path of ['/sitemap.xml', '/blog/rss.xml']) {
    const response = await request.get(`${closedUrl}${path}`)
    expect([path, response.status(), headerOf(response, 'retry-after'), headerOf(response, 'x-charis-worker')]).toEqual([path, 503, '300', '1'])
  }
})
