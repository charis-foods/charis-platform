import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import * as admin from '../../apps/admin/src/blog/marks'
import * as website from '../../apps/website/src/components/Blog/marks'

const fixture = z.object({
  cases: z.array(z.object({
    name: z.string(), input: z.string(), blocks: z.array(z.unknown()), visible_text: z.string(), read_minutes: z.number(),
    link_ok: z.array(z.tuple([z.string(), z.boolean()])), picture_ok: z.array(z.tuple([z.string(), z.boolean()])),
  })),
  links: z.array(z.tuple([z.string(), z.boolean()])),
  pictures: z.array(z.tuple([z.string(), z.boolean()])),
}).parse(JSON.parse(readFileSync(new URL('fixtures/blog_marks.json', import.meta.url), 'utf8')))

type Marks = Readonly<{
  readMarks: (body: string) => readonly unknown[]
  visibleText: (body: string) => string
  readMinutes: (body: string) => number
  linkOk: (address: string) => boolean
  pictureOk: (path: string) => boolean
}>

const copies: readonly (readonly [string, Marks])[] = [['admin', admin], ['website', website]]

describe.each(copies)('the %s marks reader', (_, marks) => {
  test.each(fixture.cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(marks.readMarks(c.input)).toEqual(c.blocks)
    expect(marks.visibleText(c.input)).toBe(c.visible_text)
    expect(marks.readMinutes(c.input)).toBe(c.read_minutes)
    for (const [address, ok] of c.link_ok) expect([address, marks.linkOk(address)]).toEqual([address, ok])
    for (const [path, ok] of c.picture_ok) expect([path, marks.pictureOk(path)]).toEqual([path, ok])
  })

  test.each(fixture.links)('link address %j is allowed: %s', (address, ok) => {
    expect(marks.linkOk(address)).toBe(ok)
  })

  test.each(fixture.pictures)('picture address %j is allowed: %s', (path, ok) => {
    expect(marks.pictureOk(path)).toBe(ok)
  })

  test('20,000 stars finish in well under 50 milliseconds', () => {
    const body = '*'.repeat(20_000)
    const started = performance.now()
    marks.readMarks(body)
    expect(performance.now() - started).toBeLessThan(50)
  })
})

test.each([admin, website])('each copy: empty headings, Windows line breaks, a bad picture between lines, italic and counts', (admin) => {
  expect(admin.readMarks('## \r\nfirst\r\n![x](posts/bad.jpg)\nsecond *soft* and *two\nlines* and **a*b**\n- a\nafter')).toEqual([
    { type: 'heading', runs: [] },
    { type: 'paragraph', runs: [{ type: 'text', text: 'first' }] },
    { type: 'paragraph', runs: [{ type: 'text', text: 'second ' }, { type: 'italic', runs: [{ type: 'text', text: 'soft' }] }, { type: 'text', text: ' and *two\nlines' }, { type: 'italic', runs: [{ type: 'text', text: ' and ' }] }, { type: 'italic', runs: [{ type: 'text', text: 'a' }] }, { type: 'text', text: 'b**' }] },
    { type: 'list', items: [[{ type: 'text', text: 'a' }]] },
    { type: 'paragraph', runs: [{ type: 'text', text: 'after' }] },
  ])
  expect(admin.readMarks('[a](/x) [b](x) [](/y) [c] (/z) [d](/w\nx)')).toEqual([{ type: 'paragraph', runs: [
    { type: 'link', text: 'a', href: '/x', internal: true }, { type: 'text', text: ' b [](/y) [c] (/z) [d](/w\nx)' },
  ] }])
  expect(admin.readMarks('[a\nb](/x) [c]() [d](/e f) [g](/h')).toEqual([{ type: 'paragraph', runs: [{ type: 'text', text: '[a\nb](/x) [c]() [d](/e f) [g](/h' }] }])
  expect(admin.isInternal('https://foodsfromcharis.com')).toBe(true)
  expect(admin.isInternal('https://example.com')).toBe(false)
  expect(admin.contactLink('/where')).toBe(false)
  expect(admin.contactLink('https://example.com:8080/x')).toBe(false)
  expect(admin.wordCount('')).toBe(0)
  expect(admin.pictureCount('a\n![x](posts/a.jpg)\n![y](posts/b.png)')).toBe(2)
  expect(admin.pictureCount('none')).toBe(0)
  expect(admin.cleanText('  a\r\nb  ')).toBe('a\nb')
})
