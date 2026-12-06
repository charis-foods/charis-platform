import { expect, test } from 'vitest'
import { z } from 'zod'
import { local } from './local'

const get = (path: string): Promise<Response> => fetch(`${local.apiUrl}/rest/v1/rpc/${path}`, { headers: { apikey: local.publishableKey } })

test.each(['blog_posts', 'blog_posts?topic=recipes', 'blog_post?slug=no-such-post', 'blog_author?slug=no-such-author', 'blog_post_slugs'])('a signed-out GET of %s is cached for 5 minutes', async (path) => {
  const reply = await get(path)
  expect(reply.status).toBe(200)
  expect(reply.headers.get('cache-control')).toBe('public, max-age=300')
})

test('a post or author that is not live answers null with status 200, not an error', async () => {
  for (const path of ['blog_post?slug=no-such-post', 'blog_author?slug=no-such-author']) {
    const reply = await get(path)
    expect([reply.status, await reply.text()]).toEqual([200, 'null'])
  }
})

test('the first page of blog_posts is posts and more', async () => {
  const reply = await get('blog_posts')
  const body: unknown = await reply.json()
  expect(z.strictObject({ posts: z.array(z.unknown()), more: z.boolean() }).safeParse(body).success).toBe(true)
})

test.each(['blog_posts?before_at=not-a-time&before_id=00000000-0000-4000-8000-000000000000', 'blog_author?slug=x&before_id=not-an-id', 'blog_post', 'blog_post?slug=a&other=b'])('an error from %s is never cached', async (path) => {
  const reply = await get(path)
  expect(reply.status).toBeGreaterThanOrEqual(400)
  expect(reply.headers.get('cache-control')).not.toBe('public, max-age=300')
})

test('a signed-out visitor cannot read the blog tables or views directly', async () => {
  for (const table of ['blog_posts', 'blog_post_events', 'blog_authors', 'blog_author_events', 'admin_blog_posts', 'admin_blog_post_events']) {
    const reply = await fetch(`${local.apiUrl}/rest/v1/${table}?select=*`, { headers: { apikey: local.publishableKey } })
    expect(reply.status).toBe(401)
  }
})

test('a signed-out visitor cannot call the staff blog functions', async () => {
  for (const name of ['save_blog_post', 'publish_blog_post', 'unpublish_blog_post', 'delete_blog_draft', 'save_blog_author', 'my_blog_author', 'admin_blog_author_choices']) {
    const reply = await fetch(`${local.apiUrl}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: local.publishableKey, 'content-type': 'application/json' }, body: '{}' })
    expect(reply.status).toBeGreaterThanOrEqual(400)
  }
})
