import { describe, expect, it } from 'vitest'
import { answerKey as siteKey, staffAnswer as siteStaff, type Answer as SiteAnswer } from '../../apps/website/src/components/AskCharis/match'
import { helpLinks } from '../../packages/shared/lib/help/links'
import { answerKey, ask, cutText, longest, scores, suggested, type HelpAnswer } from '../../packages/shared/lib/help/match'
import { startingAnswers, type StartingAnswer } from './fixtures/help_answers'

type Shown = string

const forAudience = (audience: StartingAnswer['audience']): readonly HelpAnswer[] => startingAnswers.filter((a) => a.audience === audience)

const sharedCopy = (typed: string, answers: readonly HelpAnswer[]): Shown => {
  const r = ask(typed, answers)
  return r.kind === 'answer' ? r.answer.id : r.kind === 'did_you_mean' ? `did_you_mean:${r.answers.map((a) => a.id).join(',')}` : 'none'
}

const websiteCopy = (typed: string, answers: readonly HelpAnswer[]): Shown => {
  const site: readonly SiteAnswer[] = answers.map((a) => ({ ...a, buttons: [], topic: 'other', show_products: false }))
  const text = typed.slice(0, longest)
  const exact = site.find((a) => siteKey(a.question) === siteKey(text))
  if (exact !== undefined) return exact.id
  const r = siteStaff(text, site)
  return r.kind === 'answer' ? r.answer.id : r.kind === 'did_you_mean' ? `did_you_mean:${r.answers.map((a) => a.id).join(',')}` : r.kind
}

const copies = [['packages/shared/lib/help/match.ts', sharedCopy], ['apps/website AskCharis/match.ts', websiteCopy]] as const

type Example = readonly [audience: StartingAnswer['audience'], typed: string, check: (shown: Shown) => void]

const is = (id: string) => (shown: Shown): void => { expect(shown).toBe(id) }

const examples: readonly Example[] = [
  ['staff', 'How do I make a shop a branch of a head office?', is('staff-2')],
  ['staff', 'make shop branch of head office', is('staff-2')],
  ['staff', 'what is net due', is('staff-12')],
  ['distributors', 'when will my order come', is('distributors-3')],
  ['staff', 'how to stop a shop from buying', (shown) => { expect(shown).toBe('staff-4'); expect(shown).not.toBe('staff-1') }],
  ['staff', 'HOW DO I MAKE A SHOP A BRANCH OF A HEAD OFFICE', is('staff-2')],
  ['staff', 'payment', (shown) => {
    expect(shown.startsWith('did_you_mean:')).toBe(true)
    const ids = shown.slice('did_you_mean:'.length).split(',')
    expect(ids.length).toBeLessThanOrEqual(3)
    expect(ids).toContain('staff-8')
  }],
  ['staff', 'zxqv blorp', is('none')],
  ['distributors', 'what is net due', is('distributors-7')],
  ['staff', '  how do i make a shop a branch of a head office ?!', is('staff-2')],
  ['distributors', 'How do I place an order', is('distributors-1')],
  ['distributors', 'upload my receipts', is('distributors-2')],
]

describe.each(copies)('worked examples (ARCHITECTURE §H6.1) on %s', (_name, run) => {
  it.each(examples)('%s: %s', (audience, typed, check) => {
    check(run(typed, forAudience(audience)))
  })
})

describe('the shared copy on the starting answers', () => {
  it('has 18 staff and 9 distributor answers', () => {
    expect(forAudience('staff')).toHaveLength(18)
    expect(forAudience('distributors')).toHaveLength(9)
  })

  it.each(startingAnswers.map((a) => [a.id, a] as const))('%s: its main question reaches it', (_id, a) => {
    expect(sharedCopy(a.question, forAudience(a.audience))).toBe(a.id)
  })

  it.each(startingAnswers.map((a) => [a.id, a] as const))('%s: its link is a page for its own audience', (_id, a) => {
    if (a.link !== null) expect(helpLinks[a.audience][a.link]).toBeDefined()
  })

  it('main questions are unique per audience', () => {
    for (const audience of ['staff', 'distributors'] as const) {
      const keys = forAudience(audience).map((a) => answerKey(a.question))
      expect(new Set(keys).size).toBe(keys.length)
    }
  })

  it('suggests at most 6, in order', () => {
    expect(suggested(forAudience('staff')).map((a) => a.id)).toEqual(['staff-8', 'staff-10', 'staff-7', 'staff-1', 'staff-2', 'staff-11'])
    expect(suggested(forAudience('distributors')).map((a) => a.id)).toEqual(['distributors-1', 'distributors-2', 'distributors-3', 'distributors-4', 'distributors-5', 'distributors-6'])
  })

  it('scores exactly at the 0.6, 0.4 and 0.15 lines', () => {
    const a = (id: string, question: string): HelpAnswer => ({ id, question, other_ways: [], answer: id, link: null, suggested_order: null })
    const five = a('five', 'alpha bravo delta echo foxtrot')
    expect(scores('alpha bravo delta', [five])[0]?.[1]).toBeCloseTo(0.6)
    expect(ask('alpha bravo delta', [five])).toEqual({ kind: 'answer', answer: five })
    expect(ask('alpha bravo', [five])).toEqual({ kind: 'did_you_mean', answers: [five] })
    expect(ask('alpha', [five])).toEqual({ kind: 'none' })
    const top = a('top', 'alpha bravo delta zulu')
    const near = a('near', 'alpha bravo delta yankee xray')
    expect(ask('alpha bravo delta', [top, near])).toEqual({ kind: 'answer', answer: top })
    const nearer = a('nearer', 'alpha bravo delta echo foxtrot yankee xray whiskey')
    expect(ask('alpha bravo delta echo foxtrot', [top, nearer])).toEqual({ kind: 'did_you_mean', answers: [top, nearer] })
  })

  it('a one-word phrase does not match a longer question', () => {
    const one = { id: 'one', question: 'refunds', other_ways: [], answer: 'x', link: null, suggested_order: null }
    expect(ask('refunds', [one])).toEqual({ kind: 'answer', answer: one })
    expect(ask('how long do refunds take for orders', [one])).toEqual({ kind: 'none' })
  })

  it('cuts typed text at 300 characters', () => {
    const long = 'a'.repeat(400)
    expect(cutText(long)).toHaveLength(300)
    const q = 'b '.repeat(150).slice(0, 300)
    const exact = { id: 'cut', question: q, other_ways: [], answer: 'x', link: null, suggested_order: null }
    expect(ask(`${q}zzz extra words beyond the cut`, [exact])).toEqual({ kind: 'answer', answer: exact })
  })
})
