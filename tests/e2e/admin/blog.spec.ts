import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { z } from 'zod'
import { sql, type TestUser } from '../../auth/local'
import { blogDb } from '../framework/blog'
import { png } from '../framework/data'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll, isPhone } from '../framework/layout'
import { people } from '../framework/people'
import { step } from '../framework/step'
import type { AdminApp } from '../pages/admin/app'

const token = (): string => randomUUID().slice(0, 8).replace(/[0-9]/g, (digit) => String.fromCharCode('g'.charCodeAt(0) + Number(digit)))
const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`
const site = 'https://foodsfromcharis.com'

const fixture = z.object({ cases: z.array(z.object({ name: z.string(), input: z.string(), blocks: z.array(z.unknown()) })) })
  .parse(JSON.parse(readFileSync(new URL('../../shared/fixtures/blog_marks.json', import.meta.url), 'utf8')))
const runSchema: z.ZodType<Run> = z.lazy(() => z.union([
  z.object({ type: z.enum(['text']), text: z.string() }),
  z.object({ type: z.enum(['link']), text: z.string(), href: z.string() }),
  z.object({ type: z.enum(['bold', 'italic']), runs: z.array(runSchema) }),
]))
type Run = Readonly<{ type: 'text'; text: string }> | Readonly<{ type: 'link'; text: string; href: string }> | Readonly<{ type: 'bold' | 'italic'; runs: readonly Run[] }>
const blockSchema = z.union([
  z.object({ type: z.enum(['heading', 'subheading', 'paragraph', 'quote']), runs: z.array(runSchema) }),
  z.object({ type: z.enum(['list', 'numbered']), items: z.array(z.array(runSchema)) }),
  z.object({ type: z.literal('picture'), path: z.string(), alt: z.string() }),
])
const words = (runs: readonly Run[]): string => runs.map((r) => ('runs' in r ? words(r.runs) : r.text)).join('')
const hrefs = (runs: readonly Run[]): string[] => runs.flatMap((r) => ('runs' in r ? hrefs(r.runs) : 'href' in r ? [r.href.startsWith('/') ? `${site}${r.href}` : r.href] : []))
const tags: Readonly<Record<string, string>> = { heading: 'H2', subheading: 'H3', paragraph: 'P', quote: 'BLOCKQUOTE', list: 'UL', numbered: 'OL', picture: 'FIGURE' }
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim()

const longBody = (extra = ''): string => `## Why oats\nOats are a calm, filling start to the day. ${'They keep you full until lunch and taste good warm or cold. '.repeat(4)}\n\n- Warm water\n- A spoon of date syrup\n\nSee [Where To Buy](/where) to find our oats near you.${extra}`

const giveProfile = (user: TestUser, name: string): void => {
  sql(`insert into public.blog_authors (user_id, name, slug, created_at, updated_at) values ('${user.id}', ${quoted(name)}, 'a-${randomUUID().slice(0, 13)}', now(), now())`)
}

const writer = async (admin: AdminApp, name = 'Ada Writer'): Promise<TestUser> => {
  const user = await people.staff()
  giveProfile(user, name)
  await admin.as(user)
  return user
}

const addCover = async (page: Page): Promise<void> => {
  await page.getByLabel(/^(Choose|Change) picture$/).setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByText('cover.png, shrunk to 1 by 1')).toBeVisible()
}

const fillPost = async (admin: AdminApp, title: string, body: string): Promise<void> => {
  await admin.field('Title', true).fill(title)
  await addCover(admin.page)
  await admin.field('Describe the cover picture').fill('A bowl of oats on a table')
  await admin.field('Short summary').fill('Quick, filling breakfasts for busy mornings.')
  await admin.field('Topic').selectOption({ label: 'Recipes' })
  await admin.field('Post', true).fill(body)
}

const postId = (page: Page): string => z.uuid().parse(/\/blog\/([0-9a-f-]{36})/.exec(page.url())?.[1])

test('write, refuse, preview, publish, edit live, take down, publish again and read the history', async ({ admin, context, browserName }) => {
  const word = token()
  blogDb.forget(word)
  await writer(admin)
  const title = `Oats for breakfast ${word}`
  await admin.goto('/blog')
  await expect(admin.title).toHaveText('Blog posts')
  await expect(admin.text('Posts on foodsfromcharis.com/blog. Changes show on the website within about 10 minutes.')).toBeVisible()
  await admin.link('New post').first().click()
  await expect(admin.title).toHaveText('New post')

  await step('A phone number in the post is refused beside the field and every typed field stays', async () => {
    await fillPost(admin, title, `${longBody()}\nCall Ada on 0803 123 4567.`)
    await admin.button('Save draft').click()
    await expect(admin.text('Not saved. Check the fields marked below.')).toBeVisible()
    await expect(admin.fieldErrors.filter({ hasText: "Don't put phone or bank numbers here, and write dates with the month as a word." })).toBeVisible()
    await expect(admin.field('Title', true)).toHaveValue(title)
    await expect(admin.field('Short summary')).toHaveValue('Quick, filling breakfasts for busy mornings.')
    await expect(admin.field('Post', true)).toHaveValue(`${longBody()}\nCall Ada on 0803 123 4567.`)
  })

  await step('Each rule is refused with its words', async () => {
    const cases: readonly (readonly [string, string, string])[] = [
      ['Short summary', 'Only 5,000 a carton today.', "Don't put prices on the website."],
      ['Short summary', 'Write to ada@example.com for help.', "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page."],
      ['Title', 'No', 'Use 3 to 90 characters.'],
      ['Title', '', 'Add a title to save.'],
      ['Describe the cover picture', 'x'.repeat(151), 'Use 3 to 150 characters.'],
    ]
    for (const [label, value, said] of cases) {
      await admin.field(label, label === 'Title').fill(value)
      await admin.field('Post', true).fill(longBody())
      await admin.button('Save draft').click()
      await expect(admin.fieldErrors.filter({ hasText: said })).toBeVisible()
      await expect(admin.field(label, label === 'Title')).toHaveValue(value)
    }
    await admin.field('Post', true).fill(longBody('\nChat with us on [WhatsApp](https://wa.me/message/abc).'))
    await admin.button('Save draft').click()
    await expect(admin.fieldErrors.filter({ hasText: "Don't link to WhatsApp chats, since they carry a phone number. Link to the Contact page instead." })).toBeVisible()
    await admin.field('Post', true).fill(longBody('\nVisit [the site](http://example.com) now.'))
    await admin.button('Save draft').click()
    await expect(admin.fieldErrors.filter({ hasText: 'Links must start with https:// or be a page on our website, such as /where.' })).toBeVisible()
    await admin.field('Title', true).fill(title)
    await admin.field('Short summary').fill('Quick, filling breakfasts for busy mornings.')
    await admin.field('Describe the cover picture').fill('A bowl of oats on a table')
  })

  await step('Preview shows the shared fixture exactly as the website will', async () => {
    const every = fixture.cases.find((c) => c.name === 'every mark')
    if (every === undefined) throw new Error('The fixture has no every mark case')
    const blocks = z.array(blockSchema).parse(every.blocks)
    await admin.field('Post', true).fill(every.input)
    await admin.page.getByRole('tab', { name: 'Preview' }).click()
    const shown = await admin.page.locator('.blog-preview .blog-reading > *').evaluateAll((all) => all.map((e) => [e.tagName, e.textContent]))
    expect(shown.map(([tag, text]) => [tag, flat(text ?? '')])).toEqual(blocks.map((b) => [tags[b.type], flat(b.type === 'picture' ? b.alt : 'runs' in b ? words(b.runs) : b.items.map(words).join(''))]))
    expect(await admin.page.locator('.blog-preview a').evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(blocks.flatMap((b) => ('runs' in b ? hrefs(b.runs) : 'items' in b ? b.items.flatMap(hrefs) : [])))
    await expect(admin.page.locator('.blog-preview strong')).toHaveText(['Charis Oats'])
    await expect(admin.page.locator('.blog-preview em')).toHaveText(['warm'])
    await admin.page.getByRole('tab', { name: 'Write' }).click()
    await admin.field('Post', true).fill(longBody())
  })

  await step('Save draft, then the share card and blog card show what readers will see', async () => {
    await admin.button('Save draft').click()
    await expect(admin.page).toHaveURL(/\/blog\/[0-9a-f-]{36}$/)
    await expect(admin.text('Saved.', true)).toBeVisible()
    await expect(admin.page.locator('.blog-card-title')).toHaveText(title)
    await expect(admin.page.locator('.blog-share strong')).toHaveText(title)
    await expect(admin.page.locator('.blog-card .blog-tag')).toHaveText('Recipes')
    await expect(admin.text('Follows the title until you publish.')).toBeVisible()
    expect(blogDb.status(word)).toBe('draft')
  })

  const id = postId(admin.page)
  const slug = sql(`select slug from public.blog_posts where id = '${id}'`)

  await step('Publish asks once with the address, then the post is live', async () => {
    await admin.button('Publish', true).click()
    const ask = admin.page.getByRole('group', { name: 'Confirm: Publish' })
    await expect(ask).toContainText(`Publish this post? "${title}" by Ada Writer will be on foodsfromcharis.com/blog for everyone within about 10 minutes. Its address, foodsfromcharis.com/blog/${slug}, can't be changed after this.`)
    await ask.getByRole('button', { name: 'Publish' }).click()
    await expect(admin.text('Published. It will be on the blog within about 10 minutes.')).toBeVisible()
    await expect(admin.page.locator('.blog-status .badge')).toHaveText('Live')
    expect(blogDb.status(word)).toBe('published')
    await expect(admin.link('Open the post')).toHaveAttribute('href', `${site}/blog/${slug}`)
    await expect(admin.link('Open the post')).toHaveAttribute('target', '_blank')
    await expect(admin.text('Once the post shows on the blog (up to about 10 minutes), paste the address into WhatsApp to yourself. The card should show the title and picture.')).toBeVisible()
  })

  await step('Copy the address, and when the browser refuses, show it selected', async () => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await admin.button('Copy the address').click()
      await expect(admin.text('Address copied.', true)).toBeVisible()
      expect(await admin.page.evaluate(() => navigator.clipboard.readText())).toBe(`${site}/blog/${slug}`)
    }
    await admin.page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refused')) } }) })
    await admin.button('Copy the address').click()
    await expect(admin.page.getByLabel(`Copy this address: ${site}/blog/${slug}`)).toHaveValue(`${site}/blog/${slug}`)
    await expect(admin.page.getByLabel(`Copy this address: ${site}/blog/${slug}`)).toBeFocused()
  })

  await step('A live post needs every publish field on save, and an edit says when readers see it', async () => {
    await admin.field('Short summary').fill('')
    await admin.confirm('Save changes', 'Update')
    await expect(admin.fieldErrors.filter({ hasText: 'Add this before publishing.' })).toBeVisible()
    await admin.field('Short summary').fill('Quick, filling breakfasts, from overnight oats to a warm bowl.')
    await admin.page.getByRole('button', { name: 'Save changes', exact: true }).click()
    await expect(admin.page.getByRole('group', { name: 'Confirm: Save changes' })).toContainText('Update the live post? Readers will see your changes within about 10 minutes.')
    await admin.button('Update', true).click()
    await expect(admin.text('Saved. Readers will see it within about 10 minutes.')).toBeVisible()
    await admin.page.getByRole('button', { name: 'Save changes', exact: true }).click()
    await expect(admin.text('No changes to save.', true)).toBeVisible()
    await expect(admin.page.getByRole('group', { name: 'Confirm: Save changes' })).toHaveCount(0)
  })

  await step('Take down, then publish again', async () => {
    await admin.page.getByRole('button', { name: 'Take down', exact: true }).click()
    await expect(admin.page.getByRole('group', { name: 'Confirm: Take down' })).toContainText('Take down this post? It will be gone from the blog within about 10 minutes, and its address will show Page not found. It stays here as Taken down, and you can edit it and publish it again.')
    await expect(admin.button('Keep it live')).toBeVisible()
    await admin.page.getByRole('group', { name: 'Confirm: Take down' }).getByRole('button', { name: 'Take down' }).click()
    await expect(admin.text('Taken down. It will be gone from the blog within about 10 minutes.')).toBeVisible()
    await expect(admin.page.locator('.blog-status .badge')).toHaveText('Taken down')
    expect(blogDb.status(word)).toBe('unpublished')
    await admin.button('Publish again').click()
    await admin.page.getByRole('group', { name: 'Confirm: Publish again' }).getByRole('button', { name: 'Publish' }).click()
    await expect(admin.text('Published. It will be on the blog within about 10 minutes.')).toBeVisible()
    expect(blogDb.status(word)).toBe('published')
    expect(sql(`select slug from public.blog_posts where id = '${id}'`)).toBe(slug)
  })

  await step('History lists every action, newest first, with the before and after of an edit', async () => {
    await admin.goto(`/blog/${id}/history`)
    await expect(admin.main.locator('.event > strong')).toHaveText([/^Published by Test Person/, /^Taken down by Test Person/, /^Edited by Test Person/, /^Published by Test Person/, /^Created by Test Person/])
    await admin.main.getByText('Show what changed').click()
    const change = admin.main.locator('.blog-change', { hasText: 'Short summary' })
    await expect(change.locator('.blog-before')).toContainText('BeforeQuick, filling breakfasts for busy mornings.')
    await expect(change.locator('.blog-after')).toContainText('AfterQuick, filling breakfasts, from overnight oats to a warm bowl.')
    expect(blogDb.events(word)).toBe('5')
  })

  await step('The list filters and search show exactly the matching posts', async () => {
    await admin.goto('/blog')
    if (isPhone(admin.page)) await admin.button('Filters', true).click()
    await admin.field('Search titles and summaries').fill(word)
    await expect(admin.main.locator('.blog-row')).toHaveCount(1)
    await expect(admin.main.locator('.blog-row')).toContainText('Live again since')
    await expect(admin.text('1 post.', true)).toBeVisible()
    await admin.field('Show').selectOption({ label: 'Drafts' })
    await expect(admin.main.locator('.blog-row')).toHaveCount(0)
    await admin.field('Show').selectOption({ label: 'Live' })
    await admin.field('Topic').selectOption({ label: 'News' })
    await expect(admin.main.locator('.blog-row')).toHaveCount(0)
    await admin.field('Topic').selectOption({ label: 'Recipes' })
    await expect(admin.main.locator('.blog-row')).toHaveCount(1)
    await expectNoSideScroll(admin.page)
  })
})

test('the Distributors and supermarkets reminder, Delete draft, a deleted draft and leaving with unsaved changes', async ({ admin }) => {
  const word = token()
  blogDb.forget(word)
  const me = await writer(admin)
  await admin.goto('/blog/new')
  await step('Choosing Distributors and supermarkets shows the reminder with its links', async () => {
    await admin.field('Topic').selectOption({ label: 'Distributors and supermarkets' })
    const reminder = admin.main.locator('.blog-reminder')
    await expect(reminder).toContainText('Link to the For distributors page, For supermarkets page or the terms rather than writing earnings, delivery or terms here. Those pages are kept up to date.')
    await expect(reminder.getByRole('link')).toHaveText(['For distributors', 'For supermarkets', 'Terms'])
    await expect(reminder.getByRole('link', { name: 'For distributors' })).toHaveAttribute('href', `${site}/distributors`)
  })
  await step('Leaving with unsaved changes asks first', async () => {
    await admin.field('Title', true).fill(`What a distributor does ${word}`)
    await admin.link('← Blog posts').click()
    await expect(admin.text('Leave without saving? Your changes will be lost.')).toBeVisible()
    await admin.button('Stay').click()
    await expect(admin.field('Title', true)).toHaveValue(`What a distributor does ${word}`)
  })
  await step('Delete draft asks once and goes back to the list', async () => {
    await admin.button('Save draft').click()
    await expect(admin.page).toHaveURL(/\/blog\/[0-9a-f-]{36}$/)
    await admin.page.getByRole('button', { name: 'Delete draft', exact: true }).click()
    await expect(admin.page.getByRole('group', { name: 'Confirm: Delete draft' })).toContainText("Delete this draft? It has never been published. This can't be undone.")
    await admin.button('Keep it').click()
    await admin.confirm('Delete draft', 'Delete')
    await expect(admin.page).toHaveURL(/\/blog$/)
    await expect(admin.text('Draft deleted.', true)).toBeVisible()
    expect(blogDb.status(word)).toBe('none')
  })
  await step('Saving a draft deleted from another screen says so and goes back to the list', async () => {
    await admin.goto('/blog/new')
    await admin.field('Title', true).fill(`Second thoughts ${word}`)
    await admin.button('Save draft').click()
    await expect(admin.page).toHaveURL(/\/blog\/[0-9a-f-]{36}$/)
    const id = postId(admin.page)
    sql(`begin; insert into public.blog_post_events (post_id, type, actor_id, at, changes) select id, 'deleted', '${me.id}', now(), to_jsonb(p) from public.blog_posts p where id = '${id}';
      delete from public.blog_posts where id = '${id}'; commit;`)
    await admin.field('Title', true).fill(`Second thoughts again ${word}`)
    await admin.button('Save draft').click()
    await expect(admin.page).toHaveURL(/\/blog$/)
    await expect(admin.text('This post is already deleted.')).toBeVisible()
  })
})

test('stale saves by someone else and by the same person, and an offline save, keep every typed field', async ({ admin }) => {
  const word = token()
  blogDb.forget(word)
  const me = await writer(admin)
  const other = await people.staff()
  sql(`update public.admins set display_name = 'Tunde Bello' where user_id = '${other.id}'`)
  await admin.goto('/blog/new')
  await admin.field('Title', true).fill(`Date syrup ${word}`)
  await admin.button('Save draft').click()
  await expect(admin.page).toHaveURL(/\/blog\/[0-9a-f-]{36}$/)
  const id = postId(admin.page)
  const changedBy = (actor: string): string => sql(`begin;
    update public.blog_posts set version = version + 1, updated_by = '${actor}' where id = '${id}';
    insert into public.blog_post_events (post_id, type, actor_id, at, changes) values ('${id}', 'edited', '${actor}', now(), '{}');
    commit; select to_char(now() at time zone 'Africa/Lagos', 'HH24:MI');`).split('\n').pop() ?? ''
  await step('Someone else saved it', async () => {
    const at = changedBy(other.id)
    await admin.field('Short summary').fill('How our date syrup is made, step by step.')
    await admin.button('Save draft').click()
    await expect(admin.alert.filter({ hasText: `Tunde Bello changed this post at ${at}. Your changes are still here: copy anything you need, then reload.` })).toBeVisible()
    await expect(admin.field('Short summary')).toHaveValue('How our date syrup is made, step by step.')
  })
  await step('The same person saved it from another screen', async () => {
    const at = changedBy(me.id)
    await admin.button('Save draft').click()
    await expect(admin.alert.filter({ hasText: `You saved this post at ${at} from another screen. Your changes are still here: copy anything you need, then reload.` })).toBeVisible()
    await expect(admin.field('Title', true)).toHaveValue(`Date syrup ${word}`)
  })
  await step('A lost connection keeps every field', async () => {
    await admin.page.route('**/rest/v1/rpc/save_blog_post', (route) => route.abort())
    await admin.button('Save draft').click()
    await expect(admin.text('Not saved. Check the connection and try again. Your text is still here.')).toBeVisible()
    await expect(admin.field('Short summary')).toHaveValue('How our date syrup is made, step by step.')
    await expect(admin.field('Title', true)).toHaveValue(`Date syrup ${word}`)
  })
})

test('a writer with no profile still chooses a colleague, and a removed admin is not offered', async ({ admin }) => {
  const word = token()
  blogDb.forget(word)
  const colleague = await people.staff()
  giveProfile(colleague, `Adaeze Okafor ${word}`)
  const gone = await people.staff('removed')
  giveProfile(gone, `Chioma Eze ${word}`)
  const me = await people.staff()
  await admin.as(me)
  await admin.goto('/blog/new')
  await expect(admin.link('Save your blog profile first.')).toHaveAttribute('href', '/blog/profile')
  const options = await admin.field('Author').locator('option').allTextContents()
  expect(options).toContain(`Adaeze Okafor ${word}`)
  expect(options).not.toContain(`Chioma Eze ${word}`)
  await expect(admin.field('Author')).toHaveValue('')
  await admin.field('Title', true).fill(`From a colleague ${word}`)
  await admin.field('Author').selectOption({ label: `Adaeze Okafor ${word}` })
  await admin.button('Save draft').click()
  await expect(admin.page).toHaveURL(/\/blog\/[0-9a-f-]{36}$/)
  await expect(admin.field('Author')).toHaveValue(colleague.id)
  await expect(admin.field('Title', true)).toHaveValue(`From a colleague ${word}`)
})

test('My blog profile: its words, refusals, the author box and the author address', async ({ admin }) => {
  const me = await people.staff()
  await admin.as(me)
  await admin.goto('/blog')
  await admin.link('My blog profile').click()
  await expect(admin.title).toHaveText('My blog profile')
  await expect(admin.text('Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis.', false)).toBeVisible()
  await admin.field('Name readers see').fill('A')
  await admin.button('Save profile').click()
  await expect(admin.fieldErrors.filter({ hasText: 'Use 2 to 60 characters.' })).toBeVisible()
  await admin.field('Name readers see').fill('Adaeze Okafor')
  await admin.field('Role').fill('Kitchen and products')
  await admin.field('Short bio').fill('Find me as @adaeze on every app.')
  await admin.button('Save profile').click()
  await expect(admin.fieldErrors.filter({ hasText: "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page." })).toBeVisible()
  await expect(admin.field('Role')).toHaveValue('Kitchen and products')
  await admin.field('Short bio').fill('Looks after our kitchen and products in Port Harcourt.')
  await admin.button('Save profile').click()
  await expect(admin.text('Saved.', true)).toBeVisible()
  await expect(admin.main.locator('.blog-author-box')).toContainText('Written byAdaeze OkaforKitchen and products')
  await expect(admin.text(/^Your author page: foodsfromcharis\.com\/blog\/author\/adaeze-okafor(-\d+)?\.$/)).toBeVisible()
  expect(sql(`select name || '|' || role_title from public.blog_authors where user_id = '${me.id}'`)).toBe('Adaeze Okafor|Kitchen and products')
  await expectNoSideScroll(admin.page)
})

test('at 375px the writing template fits and its buttons stay in a bar at the bottom', async ({ admin }) => {
  test.skip(!isPhone(admin.page), 'the bar is for phones')
  await writer(admin)
  await admin.goto('/blog/new')
  const bar = admin.page.locator('.blog-bar')
  await expect(bar).toBeVisible()
  await expect(bar).toHaveCSS('position', 'sticky')
  await expect(bar.getByRole('button', { name: 'Save draft' })).toBeInViewport()
  await expect(bar.getByRole('button', { name: 'Publish' })).toBeInViewport()
  await expectNoSideScroll(admin.page)
  await admin.goto('/blog')
  await expectNoSideScroll(admin.page)
})

test('new posts offer a recipe starter and explain number rules, and the list does not fetch bodies', async ({ admin }) => {
  await writer(admin)
  const request = admin.page.waitForRequest((request) => new URL(request.url()).pathname.endsWith('/admin_blog_posts'))
  await admin.goto('/blog')
  const selected = new URL((await request).url()).searchParams.get('select')?.split(',')
  expect(selected).toContain('title')
  expect(selected).not.toContain('*')
  expect(selected).not.toContain('body')
  await admin.link('New post').first().click()
  await admin.button('Start a recipe', true).click()
  await expect(admin.field('Post', true)).toHaveValue(/## Ingredients[\s\S]+## Method[\s\S]+## Serving/)
  await expect(admin.field('Post', true)).toBeFocused()
  await expect(admin.button('Start a recipe', true)).toHaveCount(0)
  await expect(admin.page.locator('.blog-post-field .field-help')).toContainText('180 degrees are allowed')
  await expect(admin.page.locator('.blog-post-field .field-help')).toContainText('2026-12-09')
})
