import { z } from 'zod'

const envSchema = z.object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_ANON_KEY: z.string().min(1) })

export const topics = [
  { value: 'recipes', name: 'Recipes' },
  { value: 'our-products', name: 'Our products' },
  { value: 'healthy-living', name: 'Healthy living' },
  { value: 'distributors-and-supermarkets', name: 'Distributors and supermarkets' },
  { value: 'news', name: 'News' },
] as const

export type Topic = (typeof topics)[number]['value']

export const topicOf = (value: string | null): Topic | null => topics.find((t) => t.value === value)?.value ?? null

export const topicName = (value: string): string => topics.find((t) => t.value === value)?.name ?? value

const text = z.string()
const maybe = text.nullish()

const cardAuthor = z.object({ slug: text, name: text, photo_path: maybe })

const cardSchema = z.object({
  id: z.uuid(),
  slug: text,
  title: text,
  summary: maybe,
  topic: text,
  cover_path: text,
  cover_alt: maybe,
  published_at: text,
  read_minutes: z.number(),
  author: cardAuthor,
})

const pageSchema = z.object({ posts: z.array(cardSchema), more: z.boolean() })

const postSchema = cardSchema.extend({
  body: text,
  updated_at: text,
  author: cardAuthor.extend({ role_title: maybe, bio: maybe }),
  more: z.array(cardSchema),
})

const authorSchema = pageSchema.extend({
  slug: text,
  name: text,
  role_title: maybe,
  bio: maybe,
  photo_path: maybe,
  post_count: z.number(),
})

export type Card = z.infer<typeof cardSchema>
export type Page = z.infer<typeof pageSchema>
export type Post = z.infer<typeof postSchema>
export type Author = z.infer<typeof authorSchema>
export type Cursor = Readonly<{ at: string; id: string }>

const wait = 8000

const call = async <S extends z.ZodType>(name: string, params: Readonly<Record<string, string | null>>, schema: S): Promise<z.infer<S>> => {
  const env = envSchema.safeParse(import.meta.env)
  if (!env.success) throw new Error('not_configured')
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value !== null) query.set(key, value)
  const control = new AbortController()
  const timer = setTimeout(() => { control.abort() }, wait)
  try {
    const reply = await fetch(`${env.data.VITE_SUPABASE_URL}/rest/v1/rpc/${name}?${query.toString()}`, {
      headers: { apikey: env.data.VITE_SUPABASE_ANON_KEY },
      cache: 'no-cache',
      signal: control.signal,
    })
    if (!reply.ok) throw new Error('failed')
    return schema.parse(await reply.json())
  } finally {
    clearTimeout(timer)
  }
}

const cursorParams = (after: Cursor | null): Readonly<Record<string, string | null>> => ({ before_at: after?.at ?? null, before_id: after?.id ?? null })

export const cursorOf = (posts: readonly Card[]): Cursor | null => {
  const last = posts.at(-1)
  return last === undefined ? null : { at: last.published_at, id: last.id }
}

export const loadPosts = (topic: Topic | null, after: Cursor | null): Promise<Page> =>
  call('blog_posts', { topic, ...cursorParams(after) }, pageSchema)

export const loadPost = (slug: string): Promise<Post | null> => call('blog_post', { slug }, postSchema.nullable())

export const loadAuthor = (slug: string, after: Cursor | null): Promise<Author | null> =>
  call('blog_author', { slug, ...cursorParams(after) }, authorSchema.nullable())

export const pictureUrl = (path: string): string => {
  const env = envSchema.safeParse(import.meta.env)
  const base = env.success ? env.data.VITE_SUPABASE_URL : ''
  return `${base}/storage/v1/object/public/blog-images/${path.split('/').map(encodeURIComponent).join('/')}`
}

export const cardPictureUrl = (path: string): string => pictureUrl(path.replace(/\.(jpg|png)$/, '-card.$1'))

const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' })
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' })

export const dateLong = (at: string): string => longDate.format(new Date(at))
export const dateShort = (at: string): string => shortDate.format(new Date(at)).replace('Sept', 'Sep')
export const minutes = (n: number): string => `${String(n)} min read`
