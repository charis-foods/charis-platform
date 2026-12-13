export type HelpAnswer = Readonly<{
  id: string
  question: string
  other_ways: readonly string[]
  answer: string
  link: string | null
  suggested_order: number | null
}>

export type Matchable = Readonly<{ question: string; other_ways: readonly string[]; suggested_order: number | null }>

export type Match<A extends Matchable> =
  | Readonly<{ kind: 'answer'; answer: A }>
  | Readonly<{ kind: 'did_you_mean'; answers: readonly A[] }>
  | Readonly<{ kind: 'none' }>

export const longest = 300

const small = new Set(['charis', 'chari', 'food', 'foods', 'cost', 'costs', 'the', 'a', 'an', 'is', 'are', 'do', 'does', 'i', 'how', 'what', 'can', 'you', 'your', 'my', 'me', 'to', 'of', 'for', 'in', 'and', 'there', 'it', 'be', 'from', 'on', 'at', 'with', 'we', 'us'])

export const answerKey = (t: string): string => t.toLowerCase().replace(/\s+/g, ' ').trim().replace(/[?!.]+$/, '').trim()

export const plainWords = (t: string): readonly string[] => t.toLowerCase().split(/[^a-z0-9₦]+/).filter((w) => w !== '')

export const matchWords = (t: string): readonly string[] =>
  plainWords(t).filter((w) => !small.has(w)).map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))

const collator = new Intl.Collator('en', { sensitivity: 'base' })

export const order = (a: Matchable, b: Matchable): number => {
  const sa = a.suggested_order ?? Number.POSITIVE_INFINITY
  const sb = b.suggested_order ?? Number.POSITIVE_INFINITY
  return sa !== sb ? sa - sb : collator.compare(a.question, b.question)
}

export const scores = <A extends Matchable>(t: string, answers: readonly A[]): readonly (readonly [A, number])[] => {
  const tw = new Set(matchWords(t))
  return answers.map((a) => {
    let best = 0
    for (const p of [a.question, ...a.other_ways]) {
      const pw = new Set(matchWords(p))
      if (pw.size === 0 || (pw.size === 1 && tw.size > 2)) continue
      const found = [...pw].filter((w) => tw.has(w)).length
      best = Math.max(best, found / pw.size)
    }
    return [a, best] as const
  })
}

export const staffAnswer = <A extends Matchable>(t: string, answers: readonly A[]): Match<A> => {
  const ranked = scores(t, answers).filter(([, s]) => s > 0).toSorted((x, y) => (y[1] - x[1]) || order(x[0], y[0]))
  const [first, second] = ranked
  if (first !== undefined && first[1] >= 0.6 && first[1] - (second?.[1] ?? 0) >= 0.15 - 1e-9) return { kind: 'answer', answer: first[0] }
  const close = ranked.filter(([, s]) => s >= 0.4 - 1e-9).slice(0, 3).map(([a]) => a)
  return close.length > 0 ? { kind: 'did_you_mean', answers: close } : { kind: 'none' }
}

export const cutText = (typed: string): string => typed.slice(0, longest)

export const ask = <A extends Matchable>(typed: string, answers: readonly A[]): Match<A> => {
  const text = cutText(typed)
  const key = answerKey(text)
  const exact = answers.find((a) => answerKey(a.question) === key)
  if (exact !== undefined) return { kind: 'answer', answer: exact }
  return staffAnswer(text, answers)
}

export const suggested = <A extends Matchable>(answers: readonly A[]): readonly A[] => answers.filter((a) => a.suggested_order !== null).toSorted(order).slice(0, 6)
