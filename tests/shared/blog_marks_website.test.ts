import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { z } from 'zod'
import { contactLink, inAppPath, isInternal, linkOk, servedByWorker, pictureOk, readMarks, readMinutes, visibleText } from '../../apps/website/src/components/Blog/marks.ts'

const answers = z.array(z.tuple([z.string(), z.boolean()]))

const fixture = z.object({
  cases: z.array(z.object({
    name: z.string(),
    input: z.string(),
    blocks: z.array(z.unknown()),
    visible_text: z.string(),
    read_minutes: z.number(),
    link_ok: answers,
    picture_ok: answers,
  })),
  links: answers,
  pictures: answers,
}).parse(JSON.parse(readFileSync(new URL('./fixtures/blog_marks.json', import.meta.url), 'utf8')))

test.each(fixture.cases.map((c) => [c.name, c] as const))('the website reads %s as the fixture says', (_name, c) => {
  expect(readMarks(c.input)).toEqual(c.blocks)
  expect(visibleText(c.input)).toBe(c.visible_text)
  expect(readMinutes(c.input)).toBe(c.read_minutes)
  for (const [address, ok] of c.link_ok) expect([address, linkOk(address)]).toEqual([address, ok])
  for (const [address, ok] of c.picture_ok) expect([address, pictureOk(address)]).toEqual([address, ok])
})

test.each(fixture.links)('the link address %j is allowed: %s', (address, ok) => {
  expect(linkOk(address)).toBe(ok)
})

test.each(fixture.pictures)('the picture address %j is allowed: %s', (address, ok) => {
  expect(pictureOk(address)).toBe(ok)
})

test('20,000 stars and other unclosed marks finish well under 50 milliseconds', () => {
  for (const body of ['*'.repeat(20_000), '['.repeat(20_000), '[a]('.repeat(5_000), '**a'.repeat(6_666), '[a](b '.repeat(3_333), '[\n'.repeat(10_000)]) {
    const start = performance.now()
    readMarks(body)
    expect(performance.now() - start).toBeLessThan(50)
  }
})

test('in-app links keep only the path, and other hosts are outside links', () => {
  expect([isInternal('/where'), isInternal('https://foodsfromcharis.com/where?q=1#top'), isInternal('https://www.foodsfromcharis.com'), isInternal('https://foodsfromcharis.com.evil.com/x'), isInternal('https://FOODSFROMCHARIS.com/x')]).toEqual([true, true, true, false, false])
  expect([inAppPath('/where'), inAppPath('https://foodsfromcharis.com/where?q=1#top'), inAppPath('https://www.foodsfromcharis.com')]).toEqual(['/where', '/where?q=1#top', '/'])
})

test('lines join inside a paragraph, a quote and a list, and every other mark starts a new block', () => {
  expect(readMarks('a\r\nb\n\n> c\n> d\n- e\n- f\n1. g\n10. h\n## i\n### j\n#### k\n![x](posts/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10.png)\n![x](posts/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10.jpeg)')).toEqual([
    { type: 'paragraph', runs: [{ type: 'text', text: 'a\nb' }] },
    { type: 'quote', runs: [{ type: 'text', text: 'c\nd' }] },
    { type: 'list', items: [[{ type: 'text', text: 'e' }], [{ type: 'text', text: 'f' }]] },
    { type: 'numbered', items: [[{ type: 'text', text: 'g' }], [{ type: 'text', text: 'h' }]] },
    { type: 'heading', runs: [{ type: 'text', text: 'i' }] },
    { type: 'subheading', runs: [{ type: 'text', text: 'j' }] },
    { type: 'paragraph', runs: [{ type: 'text', text: '#### k' }] },
    { type: 'picture', path: 'posts/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10.png', alt: 'x' },
  ])
})

test('bold, italic and links mix, and a link that breaks across a line or has a space stays text', () => {
  expect(readMarks('*a [b](/c)* **d** [e\nf](/g) [h](/i j) [k]() [l]x **')).toEqual([
    { type: 'paragraph', runs: [
      { type: 'italic', runs: [{ type: 'text', text: 'a ' }, { type: 'link', text: 'b', href: '/c', internal: true }] },
      { type: 'text', text: ' ' },
      { type: 'bold', runs: [{ type: 'text', text: 'd' }] },
      { type: 'text', text: ' [e\nf](/g) [h](/i j) [k]() [l]x **' },
    ] },
  ])
  expect(readMarks('')).toEqual([])
  expect(readMinutes('')).toBe(1)
})

test('bold and italic hold no star and no line break', () => {
  expect(readMarks('**a*b**')).toEqual([{ type: 'paragraph', runs: [{ type: 'text', text: '*' }, { type: 'italic', runs: [{ type: 'text', text: 'a' }] }, { type: 'text', text: 'b**' }] }])
  expect(readMarks('*c\nd*')).toEqual([{ type: 'paragraph', runs: [{ type: 'text', text: '*c\nd*' }] }])
  expect(readMarks('**e\nf**')).toEqual([{ type: 'paragraph', runs: [{ type: 'text', text: '**e\nf**' }] }])
})

test('contact links are https addresses with a name before the host or a WhatsApp host, in any case, port or trailing dot', () => {
  expect(['/where', 'http://wa.me/1', 'mailto:a@b.c', 'https://example.com/a@b', 'https://notwa.me/x'].map(contactLink)).toEqual([false, false, false, false, false])
  expect(['HTTPS://x@example.com', 'https://WA.ME:443/1', 'https://web.whatsapp.com./x', 'https://wa.link'].map(contactLink)).toEqual([true, true, true, true])
})

test('the Worker addresses are full page loads, and other site paths stay in the app', () => {
  expect(['/sitemap.xml', '/blog/rss.xml', '/feed.XML?x=1', 'https://foodsfromcharis.com/sitemap.xml', 'https://www.foodsfromcharis.com/blog/rss.xml#top'].map(servedByWorker)).toEqual([true, true, true, true, true])
  expect(['/blog', '/blog/xml', '/where?file=a.xml', 'https://foodsfromcharis.com/', '/x.xml.html'].map(servedByWorker)).toEqual([false, false, false, false, false])
})
