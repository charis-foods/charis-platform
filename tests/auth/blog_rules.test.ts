import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { z } from 'zod'
import { sql } from './local'

const pair = z.tuple([z.string(), z.boolean()])
const fixture = z.object({
  cases: z.array(z.object({
    name: z.string(),
    input: z.string(),
    visible_text: z.string(),
    read_minutes: z.int().positive(),
    rules: z.string().nullable(),
    link_ok: z.array(pair),
    picture_ok: z.array(pair),
  })),
  links: z.array(pair),
  pictures: z.array(pair),
  texts: z.array(z.tuple([z.string(), z.string().nullable()])),
}).parse(JSON.parse(readFileSync(new URL('../shared/fixtures/blog_marks.json', import.meta.url), 'utf8')))

const quoted = (t: string): string => `'${t.replace(/'/g, "''")}'`
const answers = z.object({ visible_text: z.string(), read_minutes: z.int(), rules: z.string().nullable() })

test.each(fixture.cases)('the database reads "$name" as the marks fixture says', ({ input, visible_text, read_minutes, rules, link_ok, picture_ok }) => {
  const body = quoted(input)
  const got = answers.parse(JSON.parse(sql(`select json_build_object('visible_text', private.blog_visible_text(${body}), 'read_minutes', private.blog_read_minutes(${body}),
    'rules', private.blog_body_problem(${body}))`)))
  expect(got).toEqual({ visible_text, read_minutes, rules })
  for (const [address, ok] of link_ok) expect([address, sql(`select private.blog_link_ok(${quoted(address)})`)]).toEqual([address, ok ? 't' : 'f'])
  for (const [address, ok] of picture_ok) expect([address, sql(`select private.blog_picture_ok(${quoted(address)})`)]).toEqual([address, ok ? 't' : 'f'])
})

const each = (pairs: readonly (readonly [string, string | boolean | null])[], call: string): readonly (readonly [string, string | boolean | null])[] =>
  z.array(z.tuple([z.string(), z.union([z.string(), z.boolean(), z.null()])])).parse(JSON.parse(sql(`select json_agg(json_build_array(t, ${call}(t)) order by n)
    from unnest(array[${pairs.map(([t]) => quoted(t)).join(', ')}]::text[]) with ordinality x(t, n)`)))

test('every link address in the fixture gets the same answer from private.blog_link_ok', () => {
  expect(each(fixture.links, 'private.blog_link_ok')).toEqual(fixture.links)
})

test('every picture address in the fixture gets the same answer from private.blog_picture_ok', () => {
  expect(each(fixture.pictures, 'private.blog_picture_ok')).toEqual(fixture.pictures)
})

test('every text in the fixture gets the same answer from the blog text rules', () => {
  expect(each(fixture.texts, 'private.blog_text_problem')).toEqual(fixture.texts)
})
