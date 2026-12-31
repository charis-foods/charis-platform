import { randomUUID } from 'node:crypto'
import { expect, onTestFinished, test } from 'vitest'
import { createUser, makeStaff, newEmail, removeEverythingFor, sql, sqlLater, staffSignIn, type TestUser } from './local'

const remember = (email: string): void => { onTestFinished(() => { removeEverythingFor(email) }) }

const staff = async (): Promise<TestUser> => {
  const email = newEmail()
  remember(email)
  const user = await createUser(email)
  makeStaff(user)
  await staffSignIn(user)
  sql(`insert into public.blog_authors (user_id, name, slug, created_at, updated_at) values ('${user.id}', 'Writer ${user.id.slice(0, 8)}', 'writer-${user.id}', now(), now())`)
  return user
}
const as = (id: string, statement: string): string => {
  const session = sql(`select id from auth.sessions where user_id = '${id}' order by created_at desc limit 1`)
  return `select set_config('request.jwt.claims', '${JSON.stringify({ sub: id, session_id: session, role: 'authenticated', aal: 'aal2' })}', true) is null as skip; ${statement};`
}
const until = async (marker: string, where: string): Promise<boolean> => {
  for (const end = Date.now() + 15_000; Date.now() < end; ) {
    if (sql(`select count(*) from pg_stat_activity where application_name = '${marker}' and ${where}`) === '1') return true
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  return false
}
const race = async (first: string, second: string): Promise<readonly [string, string]> => {
  const [a, b] = [`a-${randomUUID()}`, `b-${randomUUID()}`]
  const holder = sqlLater(`set application_name = '${a}'; begin; ${first} select pg_sleep(6); commit;`)
  expect(await until(a, `wait_event = 'PgSleep'`)).toBe(true)
  const waiter = sqlLater(`set application_name = '${b}'; begin; ${second} commit;`)
  expect(await until(b, `wait_event_type = 'Lock'`)).toBe(true)
  return [await holder, await waiter]
}

const cover = (): string => {
  const name = randomUUID()
  sql(`insert into storage.objects (bucket_id, name) values ('blog-images', 'posts/${name}.jpg'), ('blog-images', 'posts/${name}-card.jpg')`)
  onTestFinished(() => { sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'blog-images' and name in ('posts/${name}.jpg', 'posts/${name}-card.jpg'); commit;`) })
  return `posts/${name}.jpg`
}
const fields = (title: string, author: TestUser, picture: string): string =>
  `jsonb_build_object('title', '${title}', 'summary', 'A short summary of the post.', 'body', repeat('Oats make a good breakfast. ', 8), 'cover_path', '${picture}',
    'cover_alt', 'A bowl of oats', 'author_id', '${author.id}', 'topic', 'recipes')`
const save = (by: TestUser, id: string, title: string, version: number | null, author: TestUser, picture: string): string =>
  as(by.id, `select public.save_blog_post('${id}', ${fields(title, author, picture)}, ${version === null ? 'null' : String(version)})::text`)
const act = (by: TestUser, fn: string, id: string, version: number): string => as(by.id, `select public.${fn}('${id}', ${String(version)})::text`)
const run = (statement: string): string => sql(`begin; ${statement} commit;`)
// Letters only: a title with 8 digits in a row is refused (no_long_numbers), and a random hex mark can have them.
const mark = (): string => randomUUID().slice(0, 8).replace(/\d/g, (d) => 'ghijklmnop'.charAt(Number(d)))
const draft = (by: TestUser, title: string): string => {
  const id = randomUUID()
  expect(run(save(by, id, title, null, by, cover()))).toContain('"done"')
  return id
}
const version = (id: string): number => Number(sql(`select version from public.blog_posts where id = '${id}'`))
const events = (id: string): string => sql(`select count(*) from public.blog_post_events where post_id = '${id}'`)

test('two admins save the same version with different fields: one is saved, the other is stale', async () => {
  const [one, two] = [await staff(), await staff()]
  const id = draft(one, `Race save ${mark()}`)
  const picture = sql(`select cover_path from public.blog_posts where id = '${id}'`)
  const [first, second] = await race(save(one, id, 'First title', 1, one, picture), save(two, id, 'Second title', 1, one, picture))
  expect(first).toContain('"done"')
  expect(second).toContain('"stale"')
  expect(sql(`select title from public.blog_posts where id = '${id}'`)).toBe('First title')
  expect(events(id)).toBe('2')
})

test('two admins publish at once: one is live, the other is stale', async () => {
  const [one, two] = [await staff(), await staff()]
  const id = draft(one, `Race publish ${mark()}`)
  const [first, second] = await race(act(one, 'publish_blog_post', id, 1), act(two, 'publish_blog_post', id, 1))
  expect(first).toContain('"done"')
  expect(second).toContain('"stale"')
  expect(sql(`select status from public.blog_posts where id = '${id}'`)).toBe('published')
  expect(events(id)).toBe('2')
})

test('the same admin sends the same create twice at once: both are done and there is one event', async () => {
  const one = await staff()
  const id = randomUUID()
  const picture = cover()
  const title = `Race twice ${id.slice(0, 8)}`
  const [first, second] = await race(save(one, id, title, null, one, picture), save(one, id, title, null, one, picture))
  expect(first).toContain('"done"')
  expect(second).toContain('"done"')
  expect(events(id)).toBe('1')
})

test('a publish against a take down: one is done, the other is stale', async () => {
  const [one, two] = [await staff(), await staff()]
  const id = draft(one, `Race down ${mark()}`)
  expect(run(act(one, 'publish_blog_post', id, 1))).toContain('"done"')
  expect(run(act(one, 'unpublish_blog_post', id, 2))).toContain('"done"')
  const [first, second] = await race(act(one, 'publish_blog_post', id, 3), act(two, 'unpublish_blog_post', id, 3))
  expect(first).toContain('"done"')
  expect(second).toContain('"stale"')
  expect(sql(`select status from public.blog_posts where id = '${id}'`)).toBe('published')
})

test('two drafts with the same title made and published at once get different addresses', async () => {
  const [one, two] = [await staff(), await staff()]
  const [a, b] = [randomUUID(), randomUUID()]
  const title = `Race title ${a.slice(0, 8)}`
  const [first, second] = await race(save(one, a, title, null, one, cover()), save(two, b, title, null, two, cover()))
  expect(first).toContain('"done"')
  expect(second).toContain('"done"')
  const [pa, pb] = await Promise.all([sqlLater(`begin; ${act(one, 'publish_blog_post', a, version(a))} commit;`), sqlLater(`begin; ${act(two, 'publish_blog_post', b, version(b))} commit;`)])
  expect(pa).toContain('"done"')
  expect(pb).toContain('"done"')
  const slugs = sql(`select string_agg(slug, ' ' order by slug) from public.blog_posts where id in ('${a}', '${b}') and status = 'published'`).split(' ')
  expect(slugs).toHaveLength(2)
  expect(slugs[0]).not.toBe(slugs[1])
})

test('a delete of a draft against its publish: the delete wins and the publish is told it is gone', async () => {
  const [one, two] = [await staff(), await staff()]
  const id = draft(one, `Race delete ${mark()}`)
  const [first, second] = await race(act(one, 'delete_blog_draft', id, 1), act(two, 'publish_blog_post', id, 1))
  expect(first).toContain('"done"')
  expect(second).toContain('"gone"')
  expect(sql(`select count(*) from public.blog_posts where id = '${id}'`)).toBe('0')
})

test('editing a draft without changing its title does not take the shared slug lock', async () => {
  const one = await staff()
  const title = `Draft lock ${randomUUID().slice(0, 8)}`
  const id = draft(one, title)
  const picture = cover()
  const locks = `select 'slug locks=' || count(*) from pg_locks where pid = pg_backend_pid() and locktype = 'advisory'
    and classid::bigint = ((hashtextextended('blog_slug:post', 0) >> 32) & 4294967295)
    and objid::bigint = (hashtextextended('blog_slug:post', 0) & 4294967295)`
  const edit = sql(`begin; ${save(one, id, title, 1, one, picture)} ${locks}; commit;`)
  expect(edit).toContain('"done"')
  expect(edit).toContain('slug locks=0')
  const rename = sql(`begin; ${save(one, id, 'Renamed draft', 2, one, picture)} ${locks}; commit;`)
  expect(rename).toContain('"done"')
  expect(rename).toContain('slug locks=1')
})
