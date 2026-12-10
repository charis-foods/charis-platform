export type Answer = Readonly<{
  id: string
  question: string
  other_ways: readonly string[]
  answer: string
  buttons: readonly string[]
  topic: string
  show_products: boolean
  suggested_order: number | null
}>

export type Shop = Readonly<{ name: string; branch_label?: string | null | undefined; area?: string | null | undefined; town: string; state: string }>

export type Found = Readonly<{
  kind: 'all' | 'town' | 'state' | 'area' | 'name' | 'none' | 'choose'
  place: Readonly<{ town?: string | null | undefined; state?: string | null | undefined; area?: string | null | undefined; text?: string | null | undefined; same_name?: boolean | null | undefined }>
  fallback: boolean
  total: number
  outlets: readonly Shop[]
}>

export type Search = (q: string) => Promise<Found>

export type Reply =
  | Readonly<{ kind: 'answer'; answer: Answer }>
  | Readonly<{ kind: 'price' }>
  | Readonly<{ kind: 'shops'; text: string; shops: readonly Shop[]; q: string }>
  | Readonly<{ kind: 'no_shops'; text: string }>
  | Readonly<{ kind: 'choose'; text: string; q: string }>
  | Readonly<{ kind: 'shops_failed'; q: string }>
  | Readonly<{ kind: 'did_you_mean'; answers: readonly Answer[] }>
  | Readonly<{ kind: 'none' }>

export type Outcome = Readonly<{ reply: Reply; searches: readonly string[]; recorded: boolean }>

const small = new Set(['charis', 'chari', 'food', 'foods', 'cost', 'costs', 'the', 'a', 'an', 'is', 'are', 'do', 'does', 'i', 'how', 'what', 'can', 'you', 'your', 'my', 'me', 'to', 'of', 'for', 'in', 'and', 'there', 'it', 'be', 'from', 'on', 'at', 'with', 'we', 'us'])
const shopWords = new Set(['where', 'buy', 'shop', 'shops', 'store', 'stores', 'stockist', 'stockists', 'sold', 'available', 'find'])
const stopWords = new Set(['become', 'register', 'join', 'apply', 'distributor', 'distributors', 'stock', 'supply', 'supplier', 'supermarket', 'supermarkets', 'resell', 'wholesale', 'retail',
  'registration', 'joining', 'sign', 'signup', 'enrol', 'earn', 'earned', 'earning', 'earnings', 'paid', 'payout', 'pay', 'pays', 'payment', 'payments', 'invoice', 'receipt', 'upload', 'transfer', 'bank', 'account'])
const genericWords = new Set(['here', 'market', 'markets', 'supermarket', 'supermarkets', 'shop', 'shops', 'store', 'stores', 'city', 'town', 'area', 'state', 'place', 'bulk'])
const costWords = new Set(['price', 'prices', 'pricing', 'priced', 'cost', 'costs', '₦', 'naira'])
const joining = new Set(['become', 'register', 'registration', 'join', 'joining', 'apply', 'free', 'sign', 'signup', 'enrol', 'start', 'membership', 'member', 'fee', 'fees', 'subscription',
  'becoming', 'became', 'registered', 'registering', 'applying', 'applied', 'signing', 'joined', 'started', 'starting', 'account', 'owe', 'owed', 'owing', 'balance', 'invoice', 'invoices', 'charged', 'refund', 'refunded'])
const earningWords = new Set(['earn', 'earned', 'earning', 'earnings', 'paid', 'payout', 'make', 'money', 'commission', 'income', 'profit', 'margin', 'receive', 'receives'])
const howMuch = ['how much is', 'how much are', 'how much does', 'how much do', 'how much for', 'how much a', 'how much per', 'how much each', 'how much one']
const movePrefixes = ['deliver', 'ship', 'freight', 'courier', 'transport']

export const answerKey = (t: string): string => t.toLowerCase().replace(/\s+/g, ' ').trim().replace(/[?!.]+$/, '').trim()

export const plainWords = (t: string): readonly string[] => t.toLowerCase().split(/[^a-z0-9₦]+/).filter((w) => w !== '')

export const matchWords = (t: string): readonly string[] =>
  plainWords(t).filter((w) => !small.has(w)).map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))

const has = (words: readonly string[], set: ReadonlySet<string>): boolean => words.some((w) => set.has(w))
const phrase = (words: readonly string[], p: string): boolean => ` ${words.join(' ')} `.includes(` ${p} `)
const moving = (words: readonly string[]): boolean => words.some((w) => movePrefixes.some((p) => w.startsWith(p)))
const costWord = (words: readonly string[]): boolean => words.some((w) => costWords.has(w) || w.startsWith('₦'))
const howMuchPhrase = (words: readonly string[]): boolean => howMuch.some((p) => phrase(words, p))

const aboutEarnings = (words: readonly string[]): boolean =>
  has(words, earningWords) || (has(words, new Set(['pay', 'pays', 'get', 'gets'])) && has(words, new Set(['supermarket', 'supermarkets'])) && has(words, new Set(['me', 'my', 'i', 'we'])))

export const isPrice = (t: string): boolean => {
  const words = plainWords(t)
  if (aboutEarnings(words) || moving(words) || has(words, joining) || phrase(words, 'be a distributor')) return false
  if (costWord(words)) return true
  if (!howMuchPhrase(words)) return false
  return !['need to order', 'need to buy', 'how many', 'my order'].some((p) => phrase(words, p)) && !has(words, new Set(['minimum', 'quantity', 'long', 'time']))
}

export type Candidate = Readonly<{ text: string; shortened: boolean }>

const tokens = (t: string): readonly string[] => t.split(/[^A-Za-z0-9₦]+/).filter((w) => w !== '')
const keepPlace = (w: string): boolean => !small.has(w.toLowerCase()) && !genericWords.has(w.toLowerCase())

export const shopSearchAllowed = (t: string): boolean => {
  const words = plainWords(t)
  if (!has(words, shopWords)) return false
  if ((costWord(words) || howMuchPhrase(words)) && !words.includes('where') && !words.includes('find')) return false
  return !has(words, stopWords) && !moving(words)
}

const cut = (t: string): string => t.slice(0, 60)

export const candidates = (raw: string): readonly Candidate[] => {
  const marker = /\b(in|near|around)\b/gi
  let last = -1
  let end = 0
  for (const m of raw.matchAll(marker)) { last = m.index; end = m.index + m[0].length }
  const seen = new Set<string>()
  const out: Candidate[] = []
  const add = (text: string, shortened: boolean): void => {
    const c = cut(text)
    const k = c.toLowerCase()
    if (c === '' || seen.has(k)) return
    seen.add(k)
    out.push({ text: c, shortened })
  }
  if (last < 0) {
    const words = tokens(raw).filter((w) => keepPlace(w) && !shopWords.has(w.toLowerCase()))
    if (words.length === 0) return []
    for (const n of [3, 2, 1]) add(words.slice(-n).join(' '), true)
    return out
  }
  const parts = raw.slice(end).split(',').map((p) => tokens(p).filter(keepPlace).join(' ')).filter((p) => p !== '')
  if (parts.length === 0) return []
  const firstWords = (parts[0] ?? '').split(' ')
  const fixed: Candidate[] = []
  const short: Candidate[][] = [[], [], []]
  const fixedSeen = new Set<string>()
  for (const p of [parts.join(' '), ...parts]) {
    const c = cut(p)
    if (!fixedSeen.has(c.toLowerCase())) { fixedSeen.add(c.toLowerCase()); fixed.push({ text: c, shortened: false }) }
  }
  for (const [i, n] of [3, 2, 1].entries()) {
    const c = cut(firstWords.slice(0, n).join(' '))
    if (!fixedSeen.has(c.toLowerCase()) && !short.flat().some((x) => x.text.toLowerCase() === c.toLowerCase())) short[i]?.push({ text: c, shortened: true })
  }
  const shortList = [...(short[0] ?? []), ...(short[1] ?? []), ...(short[2] ?? [])]
  while (fixed.length + shortList.length > 6 && shortList.length > 0) shortList.pop()
  for (const c of [...fixed.slice(0, 6), ...shortList]) add(c.text, c.shortened)
  return out.slice(0, 6)
}

export const norm = (t: string | null | undefined): string => (t ?? '').toLowerCase().replace(/[-.]/g, ' ').replace(/\s+/g, ' ').trim()

const placeOf = (f: Found): string | null | undefined => (f.kind === 'town' ? f.place.town : f.kind === 'state' ? f.place.state : f.kind === 'area' ? f.place.area : null)

const usable = (f: Found, c: Candidate): boolean => {
  if (f.kind === 'choose') return !c.shortened || (f.place.same_name === true && norm(f.place.text) === norm(c.text))
  if (f.kind !== 'town' && f.kind !== 'state' && f.kind !== 'area') return false
  return !c.shortened || norm(placeOf(f)) === norm(c.text)
}

const placeName = (f: Found): string =>
  f.kind === 'town' ? `${f.place.town ?? ''}, ${f.place.state ?? ''}` : f.kind === 'state' ? `${f.place.state ?? ''} State` : f.place.area ?? ''

const alone = (f: Found): string => (f.kind === 'town' ? f.place.town ?? '' : f.kind === 'state' ? `${f.place.state ?? ''} State` : f.place.area ?? '')

export const shopsReply = (f: Found, q: string): Reply => {
  if (f.kind === 'choose') return { kind: 'choose', text: `${f.place.text ?? q} matches more than one place. See them on Where To Buy.`, q }
  if (f.total === 0) return { kind: 'no_shops', text: `We don't have shops in ${alone(f)} yet.` }
  if (f.kind === 'town' && f.fallback) return { kind: 'shops', text: `We don't have shops in ${f.place.town ?? ''} yet. There are ${String(f.total)} in ${f.place.state ?? ''} State.`, shops: f.outlets.slice(0, 3), q: f.place.state ?? q }
  const words = f.total === 1 ? `There is 1 shop that sells Charis Foods in ${placeName(f)}.` : `There are ${String(f.total)} shops that sell Charis Foods in ${placeName(f)}.`
  return { kind: 'shops', text: words, shops: f.outlets.slice(0, 3), q }
}

const collator = new Intl.Collator('en', { sensitivity: 'base' })

export const order = (a: Answer, b: Answer): number => {
  const sa = a.suggested_order ?? Number.POSITIVE_INFINITY
  const sb = b.suggested_order ?? Number.POSITIVE_INFINITY
  return sa !== sb ? sa - sb : collator.compare(a.question, b.question)
}

export const scores = (t: string, answers: readonly Answer[]): readonly (readonly [Answer, number])[] => {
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

export const staffAnswer = (t: string, answers: readonly Answer[]): Reply => {
  const ranked = scores(t, answers).filter(([, s]) => s > 0).toSorted((x, y) => (y[1] - x[1]) || order(x[0], y[0]))
  const [first, second] = ranked
  if (first !== undefined && first[1] >= 0.6 && first[1] - (second?.[1] ?? 0) >= 0.15 - 1e-9) return { kind: 'answer', answer: first[0] }
  const close = ranked.filter(([, s]) => s >= 0.4 - 1e-9).slice(0, 3).map(([a]) => a)
  return close.length > 0 ? { kind: 'did_you_mean', answers: close } : { kind: 'none' }
}

export const keepable = (t: string): boolean => {
  const cutText = t.slice(0, 200)
  if (answerKey(cutText).length < 3) return false
  if (/[0-9]{7,}/.test(cutText.replace(/(?<=[0-9])[\s./,()+-]+(?=[0-9])/g, ''))) return false
  return !/[^\s@]+@[^\s@]+\.[^\s@]+/.test(cutText)
}

export const ask = async (typed: string, answers: readonly Answer[], search: Search, budgetMs = 8000): Promise<Outcome> => {
  const text = typed.slice(0, 200)
  const key = answerKey(text)
  const exact = answers.find((a) => answerKey(a.question) === key)
  if (exact !== undefined) return { reply: { kind: 'answer', answer: exact }, searches: [], recorded: false }
  if (/^where (?:is|s) (?:my|our) order(?: |$)/.test(plainWords(text).join(' '))) {
    return { reply: { kind: 'none' }, searches: [], recorded: keepable(text) }
  }
  const searches: string[] = []
  if (shopSearchAllowed(text)) {
    const tries = candidates(text)
    const stopAt = Date.now() + budgetMs
    for (const c of tries) {
      searches.push(c.text)
      let found: Found
      try {
        const left = stopAt - Date.now()
        if (left <= 0) throw new Error('timeout')
        found = await Promise.race([search(c.text), new Promise<never>((_, reject) => { setTimeout(() => { reject(new Error('timeout')) }, left) })])
      } catch {
        return { reply: { kind: 'shops_failed', q: tries[0]?.text ?? c.text }, searches, recorded: false }
      }
      if (usable(found, c)) return { reply: shopsReply(found, c.text), searches, recorded: false }
    }
  }
  if (isPrice(text)) return { reply: { kind: 'price' }, searches, recorded: false }
  const staffText = text.replace(/^\s*(?:(?:can|could|may)\s+(?:i|we)\s+)?sell\s+(?:in|near|around)\b/i, 'resell in')
  const reply = staffAnswer(staffText, answers)
  return { reply, searches, recorded: (reply.kind === 'did_you_mean' || reply.kind === 'none') && keepable(text) }
}
