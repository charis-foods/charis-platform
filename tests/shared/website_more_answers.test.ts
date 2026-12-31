import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { z } from 'zod'
import { ask, isPrice, type Answer, type Found, type Reply } from '../../apps/website/src/components/AskCharis/match'

// More website answers (owner, 31 December 2026), kept in scripts/website-answers/answers.json and written into a migration.

const root = new URL('../../', import.meta.url)
const more = z.array(z.object({ topic: z.string(), buttons: z.array(z.string()), question: z.string(), other_ways: z.array(z.string()), answer: z.string() }))
  .parse(JSON.parse(readFileSync(new URL('scripts/website-answers/answers.json', root), 'utf8')))
const migration = readFileSync(new URL('supabase/migrations/20261231000400_more_website_answers.sql', root), 'utf8')
const prd = readFileSync(new URL('docs/PRD.md', root), 'utf8')
const start = prd.indexOf('| Topic | Main question | Answer | Buttons | Other ways | Suggested |')
const seed: readonly Answer[] = prd.slice(start).split('\n').slice(2, 14).map((row, n) => {
  const [, question = '', answer = '', , ways = '', suggested = ''] = row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
  return { id: `seed-${String(n + 1)}`, question, answer, topic: '', show_products: false, buttons: [], other_ways: ways.split(';').map((w) => w.trim()).filter((w) => w !== ''), suggested_order: suggested === '' ? null : Number(suggested) }
})
const added: readonly Answer[] = more.map((a, n) => ({ id: `more-${String(n + 1)}`, question: a.question, answer: a.answer, topic: a.topic, show_products: false, buttons: a.buttons, other_ways: a.other_ways, suggested_order: null }))
const all = [...seed, ...added]
const none: Found = { kind: 'none', place: {}, fallback: false, total: 0, outlets: [] }
const nowhere = (): Promise<Found> => Promise.resolve(none)
const shown = (r: Reply): string => (r.kind === 'answer' ? `answer: ${r.answer.question}` : r.kind === 'did_you_mean' ? `did you mean: ${r.answers.map((a) => a.question).join(' | ')}` : r.kind)

test('the migration matches the answers it is made from', () => {
  execFileSync('python3', ['scripts/website-answers/make-migration.py'], { cwd: root })
  expect(readFileSync(new URL('supabase/migrations/20261231000400_more_website_answers.sql', root), 'utf8')).toBe(migration)
})

test('each answer fits the limits, keeps the For distributors questions, and has no price or long dash', () => {
  expect(seed).toHaveLength(12)
  for (const a of more) {
    expect(a.answer.length, a.question).toBeLessThanOrEqual(600)
    expect(a.buttons.length).toBeLessThanOrEqual(2)
    expect(a.topic, a.question).not.toBe('distributors')
    expect(`${a.question}${a.answer}${a.other_ways.join('')}`, a.question).not.toMatch(/[₦–—]|naira/i)
  }
  const keys = all.map((a) => a.question.toLowerCase().replace(/[?!.]+$/, ''))
  expect(new Set(keys).size).toBe(keys.length)
})

test('every new question and each of its other ways reaches its own answer', async () => {
  for (const a of added) {
    expect(shown((await ask(a.question, all, nowhere)).reply)).toBe(`answer: ${a.question}`)
    for (const w of a.other_ways) {
      expect(isPrice(w), w).toBe(false)
      expect([w, shown((await ask(w, all, nowhere)).reply)]).toEqual([w, `answer: ${a.question}`])
    }
  }
})

test('what the website tests ask is answered as before', async () => {
  for (const typed of ['How do I pay?', 'If I introduce a supermarket, do I make money?', 'how much is a carton of syrup', 'what is the weather today', 'call me on 0803 123 4567', 'Is Charis halal?']) {
    expect([typed, shown((await ask(typed, all, nowhere)).reply)]).toEqual([typed, shown((await ask(typed, seed, nowhere)).reply)])
  }
})
