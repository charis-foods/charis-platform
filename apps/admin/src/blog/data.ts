import { call } from '@charis/shared/lib/call'
import { websiteUrl } from '@charis/shared/links'
import type { UseQueryResult } from '@tanstack/react-query'
import { z } from 'zod'
import { db, projectUrl } from '../auth/client'
import { rows, useRead } from '../data'

const when = z.iso.datetime({ offset: true })

export const topics = [['recipes', 'Recipes'], ['our-products', 'Our products'], ['healthy-living', 'Healthy living'], ['distributors-and-supermarkets', 'Distributors and supermarkets'], ['news', 'News']] as const
export const topicWords: Readonly<Record<string, string>> = Object.fromEntries(topics)

export const statuses = ['draft', 'published', 'unpublished'] as const
export type PostStatus = (typeof statuses)[number]
export const statusWords: Readonly<Record<PostStatus, string>> = { draft: 'Draft', published: 'Live', unpublished: 'Taken down' }

const postSchema = z.object({
  id: z.uuid(), slug: z.string(), title: z.string(), summary: z.string().nullable(), body: z.string(), cover_path: z.string().nullable(), cover_alt: z.string().nullable(),
  author_id: z.uuid().nullable(), author_name: z.string().nullable(), author_on_staff: z.boolean(), topic: z.string().nullable(), status: z.enum(statuses), status_line: z.string(),
  ever_published: z.boolean(), published_at: when.nullable(), last_published_at: when.nullable(), unpublished_at: when.nullable(), unpublished_by_name: z.string().nullable(),
  version: z.number(), created_at: when, updated_at: when, last_changed_at: when.nullable(), last_changed_by: z.string().nullable(),
})
export type Post = z.infer<typeof postSchema>
const postListSchema = postSchema.pick({ id: true, title: true, summary: true, cover_path: true, topic: true, status: true, status_line: true, author_name: true, last_changed_at: true, updated_at: true })
export type PostListItem = z.infer<typeof postListSchema>

const eventSchema = z.object({
  id: z.number(), post_id: z.uuid(), type: z.enum(['created', 'edited', 'published', 'unpublished', 'deleted']), actor_name: z.string().nullable(), at: when,
  changes: z.record(z.string(), z.unknown()),
})
export type PostEvent = z.infer<typeof eventSchema>

const authorSchema = z.object({ user_id: z.uuid(), name: z.string(), slug: z.string(), slug_fixed: z.boolean(), role_title: z.string(), bio: z.string(), photo_path: z.string().nullable(), version: z.number() })
export type Author = z.infer<typeof authorSchema>
const choiceSchema = z.object({ user_id: z.uuid(), name: z.string(), slug: z.string(), photo_path: z.string().nullable() })
export type Choice = z.infer<typeof choiceSchema>
const nameSchema = z.object({ user_id: z.uuid(), name: z.string(), photo_path: z.string().nullable() })
export type AuthorName = z.infer<typeof nameSchema>

const columns = 'id, slug, title, summary, body, cover_path, cover_alt, author_id, author_name, author_on_staff, topic, status, status_line, ever_published, published_at, last_published_at, unpublished_at, unpublished_by_name, version, created_at, updated_at, last_changed_at, last_changed_by'

export const usePosts = (): UseQueryResult<readonly PostListItem[]> =>
  useRead(['blog-posts'], async () => rows(postListSchema, await db.from('admin_blog_posts').select('id, title, summary, cover_path, topic, status, status_line, author_name, last_changed_at, updated_at').order('updated_at', { ascending: false }).limit(1000).throwOnError()))
export const usePost = (id: string): UseQueryResult<Post | null> =>
  useRead(['blog-post', id], async () => rows(postSchema, await db.from('admin_blog_posts').select(columns).eq('id', id).throwOnError())[0] ?? null)
export const usePostEvents = (id: string): UseQueryResult<readonly PostEvent[]> =>
  useRead(['blog-post-events', id], async () => rows(eventSchema, await db.from('admin_blog_post_events').select('id, post_id, type, actor_name, at, changes').eq('post_id', id).order('id', { ascending: false }).throwOnError()))
export const useMyAuthor = (): UseQueryResult<Author | null> => useRead(['blog-my-author'], () => call(db, authorSchema.nullable(), 'my_blog_author', {}))
export const useChoices = (): UseQueryResult<readonly Choice[]> => useRead(['blog-author-choices'], () => call(db, z.array(choiceSchema), 'admin_blog_author_choices', {}))
export const useAuthorNames = (): UseQueryResult<readonly AuthorName[]> =>
  useRead(['blog-author-names'], async () => rows(nameSchema, await db.from('blog_authors').select('user_id, name, photo_path').throwOnError()))

export const replySchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('done'), id: z.string(), version: z.number().optional(), slug: z.string().optional() }),
  z.object({ result: z.literal('stale'), id: z.string().optional(), version: z.number().nullable().optional(), by: z.string().optional(), by_me: z.boolean().optional(), at: z.string().optional() }),
  z.object({ result: z.literal('gone') }),
  z.object({ result: z.literal('invalid_status'), status: z.string().optional() }),
])
export type Reply = z.infer<typeof replySchema>

export type PostFields = Readonly<{ title: string; summary: string; body: string; cover_path: string; cover_alt: string; author_id: string; topic: string }>
export const blankPost: PostFields = { title: '', summary: '', body: '', cover_path: '', cover_alt: '', author_id: '', topic: '' }
export const fieldsOf = (p: Post): PostFields => ({
  title: p.title, summary: p.summary ?? '', body: p.body, cover_path: p.cover_path ?? '', cover_alt: p.cover_alt ?? '', author_id: p.author_id ?? '', topic: p.topic ?? '',
})
const sent = (value: string): string | null => (value.trim() === '' ? null : value)
const sentFields = (f: PostFields): Readonly<Record<keyof PostFields, string | null>> => ({
  title: sent(f.title), summary: sent(f.summary), body: sent(f.body), cover_path: sent(f.cover_path), cover_alt: sent(f.cover_alt), author_id: sent(f.author_id), topic: sent(f.topic),
})

export const blogActs = {
  save: (id: string, fields: PostFields, version: number | null): Promise<Reply> => call(db, replySchema, 'save_blog_post', { id, fields: sentFields(fields), expected_version: version }),
  publish: (id: string, version: number): Promise<Reply> => call(db, replySchema, 'publish_blog_post', { id, expected_version: version }),
  takeDown: (id: string, version: number): Promise<Reply> => call(db, replySchema, 'unpublish_blog_post', { id, expected_version: version }),
  deleteDraft: (id: string, version: number): Promise<Reply> => call(db, replySchema, 'delete_blog_draft', { id, expected_version: version }),
  saveAuthor: (fields: Readonly<{ name: string; role_title: string; bio: string; photo_path: string }>, version: number | null): Promise<Reply> =>
    call(db, replySchema, 'save_blog_author', { fields: { name: sent(fields.name), role_title: fields.role_title, bio: fields.bio, photo_path: sent(fields.photo_path) }, expected_version: version }),
}

export const pictureUrl = (path: string): string => `${projectUrl}/storage/v1/object/public/blog-images/${path}`
export const cardPath = (path: string): string => path.replace(/\.(jpg|png)$/, '-card.$1')
export const postAddress = (slug: string): string => `${websiteUrl}/blog/${slug}`
export const shownAddress = (slug: string): string => `foodsfromcharis.com/blog/${slug}`
export const authorAddress = (slug: string): string => `foodsfromcharis.com/blog/author/${slug}`

const limits: Readonly<Record<string, readonly [number, number]>> = {
  title: [3, 90], summary: [10, 200], cover_alt: [3, 150], body: [200, 20_000], name: [2, 60], role_title: [0, 60], bio: [0, 300],
}
const lengthWords = (field: string): string => {
  const [min, max] = limits[field] ?? [0, 0]
  return min === 0 ? `Use up to ${max.toLocaleString('en-NG')} characters.` : `Use ${String(min)} to ${max.toLocaleString('en-NG')} characters.`
}

const codeWords: Readonly<Record<string, string>> = {
  required: 'Add this before publishing.',
  no_prices: "Don't put prices on the website.",
  no_long_numbers: "Don't put phone or bank numbers here, and write dates with the month as a word.",
  no_contact: "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page.",
  bad_link: 'Links must start with https:// or be a page on our website, such as /where.',
  contact_link: "Don't link to WhatsApp chats, since they carry a phone number. Link to the Contact page instead.",
  bad_picture: 'Add pictures with the Picture button.',
  too_many_pictures: 'A post can have up to 10 pictures.',
  missing_picture: "A picture in this post didn't finish uploading. Add it again.",
  not_allowed: 'Choose a current staff member.',
  invalid: 'Choose one from the list.',
}

export const errorWords = (field: string, code: string): string => {
  if (code === 'too_long' && field === 'body') return 'Use up to 20,000 characters.'
  if (code === 'required' && field === 'title') return 'Add a title to save.'
  if (code === 'too_short' || code === 'too_long' || (code === 'required' && field === 'name')) return lengthWords(field)
  return codeWords[code] ?? 'Check this field.'
}

export const notSavedWords = 'Not saved. Check the fields marked below.'
export const notPublishedWords = 'Not published. Check the fields marked below.'
export const offlineWords = 'Not saved. Check the connection and try again. Your text is still here.'
export const goneWords = 'This post is already deleted.'
export const notFoundWords = 'This post was not saved. Your text is still here. Save it again.'
export const invalidStatusWords = 'This post has changed status. Reload to see it.'

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hour12: false })
export const clockTime = (iso: string): string => clock.format(new Date(iso))

export const staleWords = (stale: Extract<Reply, { result: 'stale' }>, thing: 'post' | 'profile'): string => {
  const time = stale.at === undefined ? 'just now' : `at ${clockTime(stale.at)}`
  const kept = 'Your changes are still here: copy anything you need, then reload.'
  return stale.by_me === true || stale.by === undefined
    ? `You saved this ${thing} ${time} from another screen. ${kept}`
    : `${stale.by} changed this ${thing} ${time}. ${kept}`
}
