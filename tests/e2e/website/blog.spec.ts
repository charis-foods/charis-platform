import { randomUUID } from 'node:crypto'
import type { Page, Route } from '@playwright/test'
import { z } from 'zod'
import { createUser, makeStaff, removeEverythingFor, sql } from '../../auth/local'
import { blogDb } from '../framework/blog'
import { afterTest } from '../framework/cleanup'
import { expect, test } from '../framework/fixtures'
import { expectHeadless, expectNoSideScroll, isPhone } from '../framework/layout'

type Writer = Readonly<{ id: string; slug: string; name: string }>
type Status = 'published' | 'unpublished' | 'draft'
type Seed = Readonly<{ title: string; at?: string; topic?: string; status?: Status; body?: string; writer?: Writer }>

const longBody = 'Charis oats make a warm and filling breakfast for busy mornings. '.repeat(5)
const quote = (text: string): string => `'${text.replaceAll("'", "''")}'`
const slugOf = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const newToken = (): string => `blog${randomUUID().slice(0, 8)}`

const writerSchema = z.object({ id: z.uuid(), slug: z.string(), name: z.string() })

const newWriter = async (name: string): Promise<Writer> => {
  const user = await createUser()
  makeStaff(user)
  const slug = `${slugOf(name)}-${user.id.slice(0, 8)}`
  afterTest(() => { removeEverythingFor(user.email) })
  sql(`insert into public.blog_authors (user_id, name, slug, slug_fixed, role_title, bio, created_at, updated_at)
    values ('${user.id}', ${quote(name)}, '${slug}', true, 'Kitchen and products', 'Looks after our kitchen and products in Port Harcourt.', now(), now())`)
  return writerSchema.parse({ id: user.id, slug, name })
}

const seed = (token: string, writer: Writer, posts: readonly Seed[]): string[] => posts.map((post, index) => {
  const status = post.status ?? 'published'
  const at = post.at ?? `timestamptz '2031-06-01 10:00:00.123456+00' - interval '${String(index)} hours'`
  const live = status === 'draft' ? 'null' : at
  const title = `${post.title} ${token}`
  return sql(`insert into public.blog_posts (id, slug, title, summary, body, cover_path, cover_alt, author_id, topic, status, ever_published, published_at, last_published_at, unpublished_at, created_at, updated_at)
    values (gen_random_uuid(), '${slugOf(title)}', ${quote(title)}, 'A short summary of this test post.', ${quote(post.body ?? longBody)}, 'posts/' || gen_random_uuid() || '.jpg', 'A bowl of oats on a table',
      '${(post.writer ?? writer).id}', '${post.topic ?? 'recipes'}', '${status}', ${String(status !== 'draft')}, ${live}, ${live}, ${status === 'unpublished' ? 'now()' : 'null'}, now(), now())
    returning slug`)
})

const world = async (posts: readonly Seed[], name = 'Adaeze Okafor'): Promise<Readonly<{ token: string; writer: Writer; slugs: string[] }>> => {
  expect(sql(`select count(*) from public.blog_posts where status = 'published'`), 'no other live posts are in the stack').toBe('0')
  const writer = await newWriter(name)
  const token = newToken()
  blogDb.forget(token)
  return { token, writer, slugs: seed(token, writer, posts) }
}

const titles = (count: number, from = 1): Seed[] => Array.from({ length: count }, (_, i) => ({ title: `Post ${String(from + i)}` }))

const cardTitles = (page: Page): Promise<string[]> => page.locator('.blogCards .blogCard__title').allInnerTexts()

const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const card = (n: number, topic = 'recipes'): Record<string, unknown> => ({
  id: id(n), slug: `stub-${String(n)}`, title: `Stub post ${String(n)}`, summary: 'Quick, filling breakfasts for busy mornings.', topic,
  cover_path: `posts/0b6c1a2e-4f3d-4c7a-9e21-${String(n).padStart(12, '0')}.jpg`, cover_alt: 'A bowl of oats', published_at: `2026-12-0${String((n % 9) + 1)}T10:00:00.123456+00:00`,
  read_minutes: 3, author: { slug: 'adaeze-okafor', name: 'Adaeze Okafor', photo_path: null },
})

const stubPost = (n: number, more: number): Record<string, unknown> => ({
  ...card(n), body: `${longBody}\n\n## Making it\nStir **well** and serve.`, updated_at: '2026-12-01T10:00:00+00:00',
  author: { slug: 'adaeze-okafor', name: 'Adaeze Okafor', role_title: 'Kitchen and products', bio: 'Looks after our kitchen.', photo_path: null },
  more: Array.from({ length: more }, (_, i) => card(n + i + 1)),
})

const stubAuthor = (count: number, more: boolean): Record<string, unknown> => ({
  slug: 'adaeze-okafor', name: 'Adaeze Okafor', role_title: 'Kitchen and products', bio: 'Looks after our kitchen.', photo_path: null,
  post_count: count, posts: Array.from({ length: Math.min(count, 12) }, (_, i) => card(i + 1)), more,
})

type Handler = (url: URL, route: Route) => Promise<void>

const stub = async (page: Page, name: 'blog_posts' | 'blog_post' | 'blog_author', handler: Handler): Promise<void> => {
  await page.route((url) => url.pathname.endsWith(`/rest/v1/rpc/${name}`), (route) => handler(new URL(route.request().url()), route))
}

const json = (route: Route, body: unknown): Promise<void> => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

const homePage = (count: number, more: boolean): Record<string, unknown> => ({ posts: Array.from({ length: count }, (_, i) => card(i + 1)), more })

const animated = (page: Page): Promise<string[]> =>
  page.locator('main [data-aos]').evaluateAll((all) => all.map((element) => {
    const name = element.classList.item(0) ?? element.tagName
    return element.matches('.about__button, .contact__button') ? `${name}: ${element.textContent.trim()}` : name
  }))

const settle = async (page: Page): Promise<void> => {
  await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight) })
  await expect.poll(() => page.locator('main [data-aos]:not(.aos-animate)').count()).toBe(0)
  await page.waitForTimeout(900)
}

const sweep = async (page: Page): Promise<void> => {
  await page.waitForLoadState('networkidle')
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  for (let y = 0; y <= height; y += 40) {
    await page.evaluate((to) => { window.scrollTo(0, to) }, y)
    await page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) }))
    const hit = await page.evaluate(() => {
      const button = document.querySelector('.askCharis__button')?.getBoundingClientRect()
      if (button === undefined) return 'no button'
      return Array.from(document.querySelectorAll('[data-bottom-cta]'), (cta) => cta.getBoundingClientRect())
        .some((r) => r.width > 0 && r.left < button.right && r.right > button.left && r.top < button.bottom && r.bottom > button.top) ? 'overlap' : 'clear'
    })
    expect([y, hit]).toEqual([y, 'clear'])
  }
}

test.describe('with posts in the database', () => {
  test('the home page features the newest post, shows 12 cards and Load more sends the exact cursor URL-encoded', async ({ page }) => {
    await expectHeadless(page)
    const posts: Seed[] = [
      ...titles(12),
      { title: 'Post 13', at: `timestamptz '2031-05-01 10:00:00.000002+00'` },
      { title: 'Post 14', at: `timestamptz '2031-05-01 10:00:00.000001+00'` },
    ]
    const { token } = await world(posts)
    await page.goto('/blog')
    await expect(page).toHaveTitle('The Charis Blog | Charis Foods')
    await expect(page.locator('h1')).toHaveText(['The Charis Blog'])
    await expect(page.locator('.blogFeatured h2')).toHaveText(`Post 1 ${token}`)
    await expect(page.getByRole('heading', { level: 2, name: 'Latest from Charis' })).toBeVisible()
    expect(await cardTitles(page)).toEqual(Array.from({ length: 12 }, (_, i) => `Post ${String(i + 2)} ${token}`))
    const cursor = z.string().parse(JSON.parse(sql(`select to_jsonb(published_at)::text from public.blog_posts where title = 'Post 13 ${token}'`)))
    expect(cursor).toMatch(/\.000002\+00:00$/)
    seed(token, await newWriter('Tunde Bello'), [{ title: 'Published between loads', at: `timestamptz '2032-01-01 10:00:00+00'` }])
    const asked = page.waitForRequest((request) => request.url().includes('/rest/v1/rpc/blog_posts') && request.url().includes('before_at'))
    await page.getByRole('button', { name: 'Load more posts' }).click()
    const url = (await asked).url()
    expect(url).toContain(`before_at=${encodeURIComponent(cursor)}`)
    expect(url).toContain('%2B00%3A00')
    expect(new URL(url).searchParams.get('before_at')).toBe(cursor)
    expect(new URL(url).searchParams.get('before_id')).toBe(sql(`select id from public.blog_posts where title = 'Post 13 ${token}'`))
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(13)
    const shown = await cardTitles(page)
    expect(shown.at(-1)).toBe(`Post 14 ${token}`)
    expect(new Set(shown).size).toBe(shown.length)
    expect(shown).not.toContain(`Published between loads ${token}`)
    await expect(page.locator('.blogCard__link').nth(12)).toBeFocused()
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
  })

  test('13 live posts show no Load more, and one live post shows only the featured post', async ({ page }) => {
    const { token } = await world([...titles(13), { title: 'Draft one', status: 'draft' }, { title: 'Taken down one', status: 'unpublished' }])
    await page.goto('/blog')
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(12)
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
    await expect(page.getByText(/Draft one|Taken down one/)).toHaveCount(0)
    sql(`delete from public.blog_posts where title like '%${token}' and title not like 'Post 1 %'`)
    await page.reload()
    await expect(page.locator('.blogFeatured h2')).toHaveText(`Post 1 ${token}`)
    await expect(page.getByRole('heading', { name: 'Latest from Charis' })).toHaveCount(0)
    await expect(page.getByText('All posts', { exact: true }).and(page.locator('.forPage__label'))).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
  })

  test('each topic shows only its posts with the topic in the address, and an unknown topic shows all posts', async ({ page }) => {
    const { token } = await world([
      { title: 'Oat pancakes', topic: 'recipes' }, { title: 'Date syrup made', topic: 'our-products' }, { title: 'Whole grains', topic: 'healthy-living' },
      { title: 'Becoming a distributor', topic: 'distributors-and-supermarkets' }, { title: 'Oat porridge', topic: 'recipes' },
    ])
    await page.goto('/blog')
    const topics = page.getByRole('navigation', { name: 'Topics' })
    await expect(topics.getByRole('link')).toHaveText(['All posts', 'Recipes', 'Our products', 'Healthy living', 'Distributors and supermarkets', 'News'])
    await expect(topics.getByRole('link', { name: 'All posts' })).toHaveAttribute('aria-current', 'true')
    await topics.getByRole('link', { name: 'Recipes' }).click()
    await expect(page).toHaveURL(/\/blog\?topic=recipes$/)
    await expect(topics.getByRole('link', { name: 'Recipes' })).toHaveAttribute('aria-current', 'true')
    await expect(topics.getByRole('link', { name: 'All posts' })).not.toHaveAttribute('aria-current', 'true')
    await expect(page.locator('.blogFeatured h2')).toHaveText(`Oat pancakes ${token}`)
    expect(await cardTitles(page)).toEqual([`Oat porridge ${token}`])
    await expect(page.locator('.blogLatest .forPage__label')).toHaveText('Recipes')
    for (const [value, title] of [['our-products', 'Date syrup made'], ['healthy-living', 'Whole grains'], ['distributors-and-supermarkets', 'Becoming a distributor']] as const) {
      await page.goto(`/blog?topic=${value}`)
      await expect(page.locator('.blogFeatured h2')).toHaveText(`${title} ${token}`)
      await expect(page.locator('.blogCards')).toHaveCount(0)
    }
    await page.goto('/blog?topic=news')
    await expect(page.getByText('No posts in News yet.')).toBeVisible()
    await page.locator('.blogState').getByRole('link', { name: 'All posts' }).click()
    await expect(page).toHaveURL(/\/blog$/)
    await page.goto('/blog?topic=cooking')
    await expect(topics.getByRole('link', { name: 'All posts' })).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(4)
  })

  test('a post shows every mark, HTML as text, safe links, its read time, Lagos date, share links and its author', async ({ page, context, browserName }) => {
    const body = [
      'Start with **Charis Oats** and *warm* water. See [our oats](/product/oats), [Where To Buy](https://foodsfromcharis.com/where) or [the BBC](https://www.bbc.co.uk/food).',
      'A second line in the same paragraph.', '', '## Making it at home', '### What you need', '- One cup of oats', '- Two cups of water', '1. Stir well', '2. Serve warm',
      '> Breakfast is the best meal.', '![A bowl of oats on a table](posts/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10.jpg)', '![A picture from elsewhere](https://example.com/a.jpg)',
      'Typed <script>alert(1)</script> and <img src=x onerror=alert(1)> stay text, and [this link](javascript:void) is only words.',
    ].join('\n')
    const { token, writer, slugs } = await world([
      { title: 'Every mark', body, at: `timestamptz '2031-03-03 23:30:00+00'` },
      { title: 'Second', topic: 'news' }, { title: 'Third' }, { title: 'Fourth' }, { title: 'Fifth' },
    ])
    let alerted = false
    page.on('dialog', async (dialog) => { alerted = true; await dialog.dismiss() })
    await page.goto(`/blog/${slugs[0] ?? ''}`)
    await expect(page).toHaveTitle(`Every mark ${token} | Charis Foods`)
    await expect(page.locator('h1')).toHaveText([`Every mark ${token}`])
    await expect(page.getByRole('link', { name: 'All posts' })).toHaveAttribute('href', '/blog')
    await expect(page.locator('.blogArticle .blogMeta').first()).toHaveText('Kitchen and products · 4 March 2031 · 1 min read')
    await expect(page.locator('.blogByline').getByRole('link', { name: writer.name })).toHaveAttribute('href', `/blog/author/${writer.slug}`)
    const prose = page.locator('.blogProse')
    await expect(prose.locator('h2')).toHaveText(['Making it at home'])
    await expect(prose.locator('h3')).toHaveText(['What you need'])
    await expect(prose.locator('strong')).toHaveText(['Charis Oats'])
    await expect(prose.locator('em')).toHaveText(['warm'])
    await expect(prose.locator('ul li')).toHaveText(['One cup of oats', 'Two cups of water'])
    await expect(prose.locator('ol li')).toHaveText(['Stir well', 'Serve warm'])
    await expect(prose.locator('blockquote')).toHaveText('Breakfast is the best meal.')
    await expect(prose.locator('img')).toHaveCount(1)
    await expect(prose.locator('img')).toHaveAttribute('alt', 'A bowl of oats on a table')
    await expect(prose.locator('img')).toHaveAttribute('src', /\/storage\/v1\/object\/public\/blog-images\/posts\/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10\.jpg$/)
    await expect(prose.locator('figcaption')).toHaveText('A bowl of oats on a table')
    await expect(prose.getByRole('link', { name: 'our oats' })).toHaveAttribute('href', '/product/oats')
    await expect(prose.getByRole('link', { name: 'our oats' })).not.toHaveAttribute('target', /.*/)
    await expect(prose.getByRole('link', { name: 'Where To Buy' })).toHaveAttribute('href', '/where')
    await expect(prose.getByRole('link', { name: 'the BBC' })).toHaveAttribute('target', '_blank')
    await expect(prose.getByRole('link', { name: 'the BBC' })).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(prose.getByRole('link')).toHaveCount(3)
    await expect(prose.getByText('Typed <script>alert(1)</script> and <img src=x onerror=alert(1)> stay text, and this link is only words.')).toBeVisible()
    await expect(page.locator('script:not([src]):not([type])')).toHaveCount(0)
    expect(alerted).toBe(false)
    const address = `${new URL(page.url()).origin}/blog/${slugs[0] ?? ''}`
    const share = page.getByRole('region', { name: 'Share this post' })
    await expect(share.getByRole('link', { name: 'Share on WhatsApp' })).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(`Every mark ${token} ${address}`)}`)
    await expect(share.getByRole('link', { name: 'Share on Facebook' })).toHaveAttribute('href', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(address)}`)
    await expect(share.getByRole('link', { name: 'Share on X' })).toHaveAttribute('href', `https://x.com/intent/post?url=${encodeURIComponent(address)}&text=${encodeURIComponent(`Every mark ${token}`)}`)
    for (const link of await share.getByRole('link').all()) await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await share.getByRole('button', { name: 'Copy link' }).click()
      await expect(share.getByRole('status')).toHaveText('Link copied.')
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address)
      await expect(share.getByRole('status')).toHaveText('', { timeout: 5000 })
    }
    const box = page.getByRole('complementary', { name: 'About the author' })
    await expect(box).toContainText('Written by')
    await expect(box).toContainText('Looks after our kitchen and products in Port Harcourt.')
    await expect(box.getByRole('link', { name: 'More posts by Adaeze' })).toHaveAttribute('href', `/blog/author/${writer.slug}`)
    const more = page.locator('.blogLatest')
    await expect(more.getByRole('heading', { name: 'More from Charis' })).toBeVisible()
    expect(await cardTitles(page)).toEqual([`Third ${token}`, `Fourth ${token}`, `Fifth ${token}`])
    await expect(page.getByRole('heading', { name: 'Try Charis at home' })).toBeVisible()
    await expect(page.locator('.blogClosing').getByRole('link', { name: 'See our products' })).toHaveAttribute('href', '/#products')
    await expect(page.locator('.blogClosing').getByRole('link', { name: 'Where To Buy' })).toHaveAttribute('href', '/where')
    await page.goto(`/blog/${slugs[1] ?? ''}`)
    await expect(page.locator('.blogMeta').first()).toContainText('1 min read')
  })

  test('More from Charis shows the one other post, and is left out when there is none', async ({ page }) => {
    const { token, slugs } = await world([{ title: 'Only' }, { title: 'Other', status: 'unpublished' }])
    await page.goto(`/blog/${slugs[0] ?? ''}`)
    await expect(page.locator('h1')).toHaveText(`Only ${token}`)
    await expect(page.getByRole('heading', { name: 'More from Charis' })).toHaveCount(0)
    seed(token, (await newWriter('Tunde Bello')), [{ title: 'Another' }])
    await page.reload()
    expect(await cardTitles(page)).toEqual([`Another ${token}`])
  })

  test('read time is 1 min for 199 and 200 words and 2 min for 201, and Lagos dates show on cards', async ({ page }) => {
    const { token } = await world([
      { title: 'Two hundred and one', body: 'word '.repeat(201).trim(), at: `timestamptz '2031-03-03 23:30:00+00'` },
      { title: 'Two hundred', body: 'word '.repeat(200).trim(), at: `timestamptz '2031-03-03 22:30:00+00'` },
      { title: 'One hundred and ninety nine', body: 'word '.repeat(199).trim(), at: `timestamptz '2031-03-03 22:00:00+00'` },
    ])
    await page.goto('/blog')
    await expect(page.locator('.blogFeatured .blogMeta')).toHaveText('4 March 2031 · 2 min read')
    await expect(page.locator('.blogCard').filter({ hasText: `Two hundred ${token}` }).locator('.blogMeta')).toHaveText('3 Mar 2031 · 1 min read')
    await expect(page.locator('.blogCard').filter({ hasText: `One hundred and ninety nine ${token}` }).locator('.blogMeta')).toHaveText('3 Mar 2031 · 1 min read')
  })

  test('the author page counts and shows only live posts, and other addresses show Page not found', async ({ page }) => {
    const { token, writer, slugs } = await world([{ title: 'Live one' }, { title: 'Live two' }, { title: 'Live three' }, { title: 'Down', status: 'unpublished' }, { title: 'Draft', status: 'draft' }])
    await page.goto(`/blog/author/${writer.slug}`)
    await expect(page).toHaveTitle(`${writer.name} | Charis Foods`)
    await expect(page.locator('h1')).toHaveText([writer.name])
    await expect(page.locator('.forPage__label').first()).toHaveText('Kitchen and products')
    await expect(page.getByText('3 posts', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Posts by Adaeze' })).toBeVisible()
    expect(await cardTitles(page)).toEqual([`Live one ${token}`, `Live two ${token}`, `Live three ${token}`])
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
    const other = await newWriter('Chioma Eze')
    seed(token, other, [{ title: 'Gone', status: 'unpublished' }])
    for (const path of [`/blog/author/${other.slug}`, '/blog/author/nobody-here', `/blog/${slugs[3] ?? ''}`, `/blog/${slugs[4] ?? ''}`, '/blog/no-such-post']) {
      await page.goto(path)
      await expect(page.locator('h1')).toHaveText('Page not found')
      await expect(page).toHaveTitle('Page not found | Charis Foods')
    }
    sql(`delete from public.blog_posts where title in ('Live two ${token}', 'Live three ${token}')`)
    await page.goto(`/blog/author/${writer.slug}`)
    await expect(page.getByText('1 post', { exact: true })).toBeVisible()
  })
})

test.describe('with the blog answers stubbed', () => {
  test('cards load their 640px picture lazily with a set size, and the featured cover loads at once', async ({ page }) => {
    await stub(page, 'blog_posts', (_url, route) => json(route, homePage(4, false)))
    await page.goto('/blog')
    const picture = page.locator('.blogCard__image').first()
    await expect(picture).toHaveAttribute('src', /\/blog-images\/posts\/0b6c1a2e-4f3d-4c7a-9e21-000000000002-card\.jpg$/)
    for (const [name, value] of [['loading', 'lazy'], ['decoding', 'async'], ['width', '640'], ['height', '360']] as const) await expect(picture).toHaveAttribute(name, value)
    const cover = page.locator('.blogFeatured__image')
    await expect(cover).toHaveAttribute('src', /\/blog-images\/posts\/0b6c1a2e-4f3d-4c7a-9e21-000000000001\.jpg$/)
    expect(await cover.getAttribute('loading')).toBeNull()
    await expect(page.locator('.blogFeatured').getByRole('link', { name: 'Read the post: Stub post 1' })).toHaveAttribute('href', '/blog/stub-1')
    await expect(page.locator('.blogCard__link').first()).toHaveAttribute('href', '/blog/stub-2')
  })

  test('a slow Load more that ends after a topic change adds nothing to the new topic', async ({ page }) => {
    let release: () => void = () => undefined
    const held = new Promise<void>((resolve) => { release = resolve })
    await stub(page, 'blog_posts', async (url, route) => {
      if (url.searchParams.has('before_at')) {
        await held
        return json(route, { posts: [card(40), card(41)], more: false })
      }
      if (url.searchParams.get('topic') === 'news') return json(route, { posts: [card(30, 'news'), card(31, 'news'), card(32, 'news')], more: false })
      return json(route, homePage(13, true))
    })
    await page.goto('/blog')
    await page.getByRole('button', { name: 'Load more posts' }).click()
    await expect(page.getByRole('button', { name: 'Loading more posts' })).toBeDisabled()
    await page.getByRole('navigation', { name: 'Topics' }).getByRole('link', { name: 'News' }).click()
    await expect(page.locator('.blogFeatured h2')).toHaveText('Stub post 30')
    await expect(page.locator('.blogCards .blogCard__title')).toHaveText(['Stub post 31', 'Stub post 32'])
    const late = page.waitForResponse((response) => response.url().includes('before_at'))
    release()
    await late
    await page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) }))
    await expect(page.locator('.blogCards .blogCard__title')).toHaveText(['Stub post 31', 'Stub post 32'])
    await expect(page.getByText("We can't load more posts right now.")).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Load/ })).toHaveCount(0)
  })

  test('hovering a card moves only its picture, never its words', async ({ page }) => {
    test.skip(isPhone(page), 'a pointer hover')
    await stub(page, 'blog_posts', (_url, route) => json(route, homePage(4, false)))
    await page.goto('/blog')
    const first = page.locator('.blogCard__link').first()
    await first.scrollIntoViewIfNeeded()
    await page.waitForTimeout(900)
    const before = await first.locator('.blogCard__body').boundingBox()
    await first.hover()
    await expect.poll(() => first.locator('.blogCard__image').evaluate((image) => getComputedStyle(image).transform)).not.toBe('none')
    expect(await first.locator('.blogCard__body').boundingBox()).toEqual(before)
    expect(await first.evaluate((link) => getComputedStyle(link).transform)).toBe('none')
  })

  test('loading, no posts, can not load with Try again, and Load more failing with Try again', async ({ page }) => {
    let mode: 'hold' | 'empty' | 'fail' | 'full' | 'more' = 'hold'
    let release: () => void = () => undefined
    const held = new Promise<void>((resolve) => { release = resolve })
    await stub(page, 'blog_posts', async (url, route) => {
      if (mode === 'hold') await held
      if (mode === 'more' && url.searchParams.has('before_at')) return json(route, { posts: [card(14)], more: false })
      if (mode === 'fail' || url.searchParams.has('before_at')) return route.fulfill({ status: 500, body: '{}' })
      return json(route, mode === 'empty' ? { posts: [], more: false } : homePage(13, true))
    })
    await page.goto('/blog')
    await expect(page.getByRole('status').filter({ hasText: 'Loading posts' })).toBeAttached()
    expect(await page.locator('.blogShape').evaluateAll((all) => all.every((shape) => shape.closest('[aria-hidden="true"]') !== null))).toBe(true)
    mode = 'empty'
    release()
    await expect(page.getByText('No posts yet. Come back soon.')).toBeVisible()
    await expect(page.locator('.blogState').getByRole('link', { name: 'See our products' })).toHaveAttribute('href', '/#products')
    mode = 'fail'
    await page.reload()
    await expect(page.getByText("We can't load the blog right now.")).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveAttribute('data-bottom-cta', '')
    mode = 'full'
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(12)
    await page.getByRole('button', { name: 'Load more posts' }).click()
    await expect(page.getByText("We can't load more posts right now.")).toBeVisible()
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(12)
    mode = 'more'
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(13)
    await expect(page.getByText("We can't load more posts right now.")).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
  })

  test('the post and author pages show loading and can not load with Try again, and Load more on the author page', async ({ page }) => {
    let fail = true
    await stub(page, 'blog_post', (_url, route) => fail ? route.abort() : json(route, stubPost(1, 0)))
    await page.goto('/blog/stub-1')
    await expect(page.getByText("We can't load the blog right now.")).toBeVisible()
    await expect(page.getByRole('link', { name: 'All posts' })).toBeVisible()
    fail = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('h1')).toHaveText('Stub post 1')
    let authorFails = true
    await stub(page, 'blog_author', (url, route) => {
      if (authorFails) return route.fulfill({ status: 503, body: '{}' })
      if (url.searchParams.has('before_at')) return json(route, { ...stubAuthor(13, false), posts: [card(13)] })
      return json(route, stubAuthor(13, true))
    })
    await page.goto('/blog/author/adaeze-okafor')
    await expect(page.getByText("We can't load the blog right now.")).toBeVisible()
    authorFails = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('13 posts', { exact: true })).toBeVisible()
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(12)
    await page.getByRole('button', { name: 'Load more posts' }).click()
    await expect(page.locator('.blogCards .blogCard')).toHaveCount(13)
    await expect(page.locator('.blogCard__link').nth(12)).toBeFocused()
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0)
  })

  test('when the browser refuses the clipboard the address is shown selected with Copy this link', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refused')) }, configurable: true })
    })
    await stub(page, 'blog_post', (_url, route) => json(route, stubPost(1, 0)))
    await page.goto('/blog/stub-1')
    await page.getByRole('button', { name: 'Copy link' }).click()
    const field = page.getByLabel('Copy this link')
    await expect(field).toHaveValue(`${new URL(page.url()).origin}/blog/stub-1`)
    await expect(field).toBeFocused()
    expect(await field.evaluate((input) => input instanceof HTMLInputElement && input.selectionStart === 0 && input.selectionEnd === input.value.length)).toBe(true)
  })

  const pages = {
    '/blog': { h1: 'The Charis Blog', animated: ['about__button: See our products', 'blogFeatured__picture', 'about__button: Read the post', ...Array<string>(12).fill('blogCard__picture'), 'about__button: Load more posts'] },
    '/blog/stub-1': { h1: 'Stub post 1', animated: ['blogCover', 'blogAuthorBox__photo', 'blogCard__picture', 'blogCard__picture', 'blogCard__picture', 'about__button: See our products', 'about__button: Where To Buy', 'forPage__bandSide'] },
    '/blog/author/adaeze-okafor': { h1: 'Adaeze Okafor', animated: ['blogAuthorTop__photo', ...Array<string>(12).fill('blogCard__picture'), 'about__button: Load more posts'] },
  } as const

  const stubAll = async (page: Page): Promise<void> => {
    await stub(page, 'blog_posts', (_url, route) => json(route, homePage(13, true)))
    await stub(page, 'blog_post', (_url, route) => json(route, stubPost(1, 3)))
    await stub(page, 'blog_author', (_url, route) => json(route, stubAuthor(14, true)))
  }

  for (const [path, expected] of Object.entries(pages)) {
    test(`${path} has one h1, headings in order, only the agreed items animating, our words clean and no side scroll`, async ({ page }) => {
      await stubAll(page)
      await page.goto(path)
      await expect(page.locator('h1')).toHaveText([expected.h1])
      const levels = await page.locator('main').locator('h1, h2, h3, h4, h5, h6').evaluateAll((all) => all.map((h) => Number(h.tagName.slice(1))))
      expect(levels[0]).toBe(1)
      expect(levels.every((level, i) => i === 0 || level <= (levels[i - 1] ?? 1) + 1)).toBe(true)
      expect(await animated(page)).toEqual([...expected.animated])
      expect(await page.locator('main [data-aos]').evaluateAll((all) => all.filter((element) => element.querySelector('h1, h2, h3, h4, h5, h6, p') !== null).length)).toBe(0)
      expect(await page.locator('main').locator('h1, h2, h3, p, li, blockquote, figure img').evaluateAll((all) => all.filter((element) => element.hasAttribute('data-aos')).length)).toBe(0)
      const text = await page.locator('main').innerText()
      expect(text).not.toMatch(/₦|naira/i)
      expect(text).not.toMatch(/[–—]/)
      await page.waitForLoadState('networkidle')
      await settle(page)
      await expectNoSideScroll(page)
      const small = await page.locator('main a, main button').evaluateAll((all) => all.filter((element) => {
        const box = element.getBoundingClientRect()
        return box.width > 0 && box.height < 44 && !element.closest('.blogProse, .blogFeatured__title')
      }).map((element) => element.textContent.trim()))
      expect(small).toEqual([])
      for (const width of isPhone(page) ? [] : [768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await settle(page)
        await expectNoSideScroll(page)
      }
    })

    test(`${path} shows everything with nothing moving when reduced motion is asked for`, async ({ page }) => {
      await stubAll(page)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(path)
      await expect(page.locator('h1')).toHaveText([expected.h1])
      const hidden = await page.locator('main [data-aos]').evaluateAll((all) => all.filter((element) => {
        const style = getComputedStyle(element)
        return style.opacity !== '1' || style.transform !== 'none' || style.transitionDuration.split(',').some((part) => part.trim() !== '0s')
      }).length)
      expect(hidden).toBe(0)
    })
  }

  test('the blog main buttons carry data-bottom-cta and Ask Charis never covers them while scrolling on a phone', async ({ page }) => {
    test.skip(!isPhone(page), 'a phone layout')
    test.setTimeout(240_000)
    await stubAll(page)
    await page.goto('/blog')
    await expect(page.locator('main [data-bottom-cta]')).toHaveText(['See our products', 'Read the post', 'Load more posts'])
    await sweep(page)
    await page.goto('/blog/stub-1')
    await expect(page.locator('main [data-bottom-cta]')).toHaveText(['See our products', 'Where To Buy'])
    await sweep(page)
  })

  test('topic buttons wrap on a phone, cards fill the width up to 400px, and the header menu and footer link to the blog', async ({ page }) => {
    await stubAll(page)
    await page.goto('/blog')
    const chips = await page.locator('.blogTopic').evaluateAll((all) => all.map((chip) => Math.round(chip.getBoundingClientRect().right)))
    expect(Math.max(...chips)).toBeLessThanOrEqual(isPhone(page) ? 355 : 1340)
    const width = await page.locator('.blogCard').first().evaluate((c) => Math.round(c.getBoundingClientRect().width))
    expect(width).toBe(isPhone(page) ? 335 : 360)
    if (!isPhone(page)) {
      const nav = page.getByRole('navigation', { name: 'Main' })
      await expect(nav.getByRole('link')).toHaveText(['Home', 'Get In Touch'])
      await expect(nav.getByRole('button')).toHaveText(['Products', 'Work with us', 'About'])
      await nav.getByRole('button', { name: 'About' }).click()
      await expect(nav.locator('.header__dropdown').getByRole('link')).toHaveText(['About Us', 'Blog'])
    }
    await expect(page.locator('footer').getByRole('link', { name: 'Blog', exact: true })).toHaveAttribute('href', '/blog')
  })
})
