import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ask, matchWords, type Matchable } from '../../packages/shared/lib/help/match'
import { distributorLinks } from '../../packages/shared/lib/help/distributorLinks'
import { staffLinks } from '../../packages/shared/lib/help/staffLinks'
import { startingAnswers } from './fixtures/help_answers'

// The page answers (owner, 31 December 2026): one per page of the admin and the portal, kept in scripts/help-pages/answers.json
// and written into a migration by make-migration.py.

const root = new URL('../../', import.meta.url)
const pageSchema = z.array(z.object({ question: z.string(), other_ways: z.array(z.string()), answer: z.string(), link: z.string() }))
const pages = z.object({ staff: pageSchema, distributors: pageSchema }).parse(JSON.parse(readFileSync(new URL('scripts/help-pages/answers.json', root), 'utf8')))
const migration = readFileSync(new URL('supabase/migrations/20261231000300_help_page_answers.sql', root), 'utf8')
const audiences = ['staff', 'distributors'] as const
const all = (audience: (typeof audiences)[number]): readonly (Matchable & Readonly<{ question: string }>)[] =>
  [...startingAnswers.filter((a) => a.audience === audience), ...pages[audience].map((a) => ({ ...a, suggested_order: null }))]

describe('the page answers', () => {
  it('match the migration made from them', () => {
    const made = execFileSync('python3', ['-c', `import runpy,sys,io,contextlib\nwith contextlib.redirect_stdout(io.StringIO()): runpy.run_path('scripts/help-pages/make-migration.py')`], { cwd: root })
    expect(made.toString()).toBe('')
    expect(readFileSync(new URL('supabase/migrations/20261231000300_help_page_answers.sql', root), 'utf8')).toBe(migration)
  })

  it.each(audiences)('%s: fit the limits, link to a page of their own audience, and repeat no question', (audience) => {
    const links: Readonly<Record<string, unknown>> = audience === 'staff' ? staffLinks : distributorLinks
    for (const a of pages[audience]) {
      expect(a.question.length, a.question).toBeLessThanOrEqual(120)
      expect(a.answer.length, a.question).toBeLessThanOrEqual(1000)
      expect(a.other_ways.length, a.question).toBeLessThanOrEqual(10)
      expect(links[a.link], a.question).toBeDefined()
      expect(`${a.question}${a.answer}${a.other_ways.join('')}`, a.question).not.toMatch(/[₦–—]|naira/i)
      for (const way of a.other_ways) expect(matchWords(way).length, way).toBeGreaterThanOrEqual(1)
    }
    const keys = all(audience).map((a) => a.question.toLowerCase().replace(/[?!.]+$/, ''))
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('leave what the Help box tests ask for answered as before', () => {
    const outcome = (typed: string, list: readonly (Matchable & Readonly<{ question: string }>)[]): string => {
      const found = ask(typed, list)
      return found.kind === 'answer' ? found.answer.question : found.kind === 'none' ? 'none' : `did you mean: ${found.answers.map((a) => a.question).join(' / ')}`
    }
    const asked = {
      staff: ['How do I make a shop a branch of a head office?', 'payment', 'what is net due', 'call 0803 123 4567 about labels abcd1234', 'how do I print the shelf labels abcd1234',
        'where are the delivery notes kept abcd1234', 'zebra umbrella kettle abcd1234', 'who signs the gate pass abcd1234'],
      distributors: ['How do I earn from supermarkets?', 'when will my order come', 'is there parking at the warehouse abcd1234'],
    } as const
    for (const audience of audiences) {
      const before = startingAnswers.filter((a) => a.audience === audience)
      for (const typed of asked[audience]) expect(outcome(typed, all(audience)), typed).toBe(outcome(typed, before))
    }
    expect(outcome('How do I make a shop a branch of a head office?', all('distributors'))).not.toContain('head office')
  })
})
