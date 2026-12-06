import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { z } from 'zod'
import { answerKey, ask, candidates, isPrice, keepable, matchWords, type Answer, type Found, type Reply } from '../../apps/website/src/components/AskCharis/match'

const rules = z.object({ keys: z.array(z.tuple([z.string(), z.string()])), kept: z.array(z.tuple([z.string(), z.boolean()])) })
  .parse(JSON.parse(readFileSync(new URL('./fixtures/text_rules.json', import.meta.url), 'utf8')))
const prd = readFileSync(new URL('../../docs/phase-4/PRD.md', import.meta.url), 'utf8')
const topics: Readonly<Record<string, string>> = { Distributors: 'distributors', 'Buying and delivery': 'buying', Supermarkets: 'supermarkets', Products: 'products', 'About Charis': 'about' }
const keys: Readonly<Record<string, string>> = {
  'Become a distributor': 'become_distributor', 'Distributor sign in': 'distributor_sign_in', 'Contact us': 'contact', 'Contact us about stocking Charis': 'contact_supermarket',
  'Where To Buy': 'where_to_buy', 'For distributors': 'distributors_page', 'For supermarkets': 'supermarkets_page',
}
const start = prd.indexOf('| Topic | Main question | Answer | Buttons | Other ways | Suggested |')
const seed: readonly Answer[] = prd.slice(start).split('\n').slice(2, 14).map((row, n) => {
  const [topic = '', question = '', answer = '', buttons = '', ways = '', suggested = ''] = row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
  return {
    id: `seed-${String(n + 1)}`, question, answer, topic: topics[topic] ?? topic, show_products: question === 'What products do you make?',
    buttons: buttons === '' ? [] : buttons.split(',').map((b) => keys[b.trim()] ?? b.trim()),
    other_ways: ways.split(';').map((w) => w.trim()).filter((w) => w !== ''),
    suggested_order: suggested === '' ? null : Number(suggested),
  }
})

const shop = (name: string, area: string, town: string, state: string): Found['outlets'][number] => ({ name, area, town, state })
const stubs: Readonly<Record<string, Found | 'error'>> = {
  'port harcourt': { kind: 'town', place: { town: 'Port Harcourt', state: 'Rivers' }, fallback: false, total: 9, outlets: [shop('A', 'GRA', 'Port Harcourt', 'Rivers'), shop('B', 'Rumuola', 'Port Harcourt', 'Rivers'), shop('C', 'Trans-Amadi', 'Port Harcourt', 'Rivers'), shop('D', 'Diobu', 'Port Harcourt', 'Rivers')] },
  ph: { kind: 'town', place: { town: 'Port Harcourt', state: 'Rivers' }, fallback: false, total: 9, outlets: [] },
  kano: { kind: 'state', place: { state: 'Kano' }, fallback: false, total: 0, outlets: [] },
  lagos: { kind: 'state', place: { state: 'Lagos' }, fallback: false, total: 0, outlets: [] },
  surulere: { kind: 'choose', place: { text: 'Surulere', same_name: true }, fallback: false, total: 0, outlets: [] },
  ikeja: { kind: 'town', place: { town: 'Ikeja', state: 'Lagos' }, fallback: false, total: 0, outlets: [] },
  rivers: { kind: 'state', place: { state: 'Rivers' }, fallback: false, total: 4, outlets: [shop('A', 'GRA', 'Port Harcourt', 'Rivers'), shop('B', 'Rumuola', 'Port Harcourt', 'Rivers'), shop('C', 'Diobu', 'Port Harcourt', 'Rivers')] },
  new: { kind: 'area', place: { area: 'New GRA' }, fallback: false, total: 2, outlets: [] },
  rumuokoro: { kind: 'town', place: { town: 'Rumuokoro', state: 'Rivers' }, fallback: true, total: 9, outlets: [shop('A', 'GRA', 'Port Harcourt', 'Rivers'), shop('B', 'Rumuola', 'Port Harcourt', 'Rivers'), shop('C', 'Diobu', 'Port Harcourt', 'Rivers')] },
  lekki: 'error',
}
const none: Found = { kind: 'none', place: {}, fallback: false, total: 0, outlets: [] }
const search = (q: string): Promise<Found> => {
  const found = stubs[q.toLowerCase()]
  return found === 'error' ? Promise.reject(new Error('down')) : Promise.resolve(found ?? none)
}

const q = (start: string): string => seed.find((a) => a.question.startsWith(start))?.question ?? `missing ${start}`
const shown = (r: Reply): string => {
  switch (r.kind) {
    case 'answer': return `answer: ${r.answer.question}`
    case 'did_you_mean': return `did you mean: ${r.answers.map((a) => a.question).join(' | ')}`
    case 'shops': case 'no_shops': case 'choose': return `${r.kind}: ${r.text}`
    case 'price': case 'shops_failed': case 'none': return r.kind
  }
}

type Row = readonly [text: string, result: string, searches: number, recorded: boolean]
const rows: readonly Row[] = [
  ['can I buy in bulk and resell', `answer: ${q('Can I buy')}`, 0, false],
  ['where can I buy in Port Harcourt', 'shops: There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.', 1, false],
  ['where can I buy in Kano', "no_shops: We don't have shops in Kano State yet.", 1, false],
  ['where can I buy in Surulere', 'choose: Surulere matches more than one place. See them on Where To Buy.', 1, false],
  ['where can I buy in Port Harcourt, Rivers', 'shops: There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.', 2, false],
  ['where can I buy in Port Harcourt please', 'shops: There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.', 2, false],
  ['how much do I make from a supermarket', `did you mean: ${q('If I introduce')} | ${q('How do I get paid')} | ${q('What products')}`, 0, true],
  ['how much do I need to order', `answer: ${q('Is there a minimum')}`, 0, false],
  ['how much does it cost to buy a carton', 'price', 0, false],
  ['what is the price to order a carton', 'price', 0, false],
  ['how much do distributors pay for a carton', 'price', 0, false],
  ['how much does a supermarket pay for a carton', 'price', 0, false],
  ['is it ₦5000 a carton', 'price', 0, false],
  ['What are your prices?', 'price', 0, false],
  ['how much does it cost to sign up', `answer: ${q('Tell me')}`, 0, false],
  ['where can I buy in Ikeja', "no_shops: We don't have shops in Ikeja yet.", 1, false],
  ['How much do I receive per order?', `answer: ${q('How do I get paid')}`, 0, false],
  ['shops in Rivers', 'shops: There are 4 shops that sell Charis Foods in Rivers State.', 1, false],
  ['What do you charge for a carton?', 'none', 0, true],
  ['how much does it cost to register', `answer: ${q('Tell me')}`, 0, false],
  ['where can I buy in New Haven', `answer: ${q('Where can I buy')}`, 2, false],
  ['where can I buy Charis Port Harcourt', 'shops: There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.', 1, false],
  ['how do I apply', `answer: ${q('Tell me')}`, 0, false],
  ['where can I buy in Rumuokoro', "shops: We don't have shops in Rumuokoro yet. There are 9 in Rivers State.", 1, false],
  ['Is Charis halal?', 'none', 0, true],
  ['how much does it cost to become a distributor', `answer: ${q('Tell me')}`, 0, false],
  ['how much does it cost to buy a carton in Lagos', 'price', 0, false],
  ['where can I buy Charis in time for Christmas', `answer: ${q('Where can I buy')}`, 2, false],
  ['how much does delivery take', `answer: ${q('How long')}`, 0, false],
  ['where can I find Charis at a good price in Lagos', "no_shops: We don't have shops in Lagos State yet.", 1, false],
  ['shops in Lagos', "no_shops: We don't have shops in Lagos State yet.", 1, false],
  ['where can I buy Charis near me', `answer: ${q('Where can I buy')}`, 0, false],
  ['stores near me', `answer: ${q('Where can I buy')}`, 0, false],
  ['where can I buy in bulk in Lagos', "no_shops: We don't have shops in Lagos State yet.", 1, false],
  ['where do I sign up in Lagos', `answer: ${q('Tell me')}`, 0, false],
  ['where can I get paid in Port Harcourt', `answer: ${q('How do I get paid')}`, 0, false],
  ['how much do I earn from shops in Lagos', `answer: ${q('How do I get paid')}`, 0, false],
  ['how much is my order', `answer: ${q('Is there a minimum')}`, 0, false],
  ['which supermarkets sell Charis in Ikeja', `answer: ${q('Where can I buy')}`, 0, false],
  ['is there a supermarket that sells Charis in Lekki', `answer: ${q('Where can I buy')}`, 0, false],
  ['how long does it take to deliver', `answer: ${q('How long')}`, 0, false],
  ['how long is delivery', `answer: ${q('How long')}`, 0, false],
  ['who pays me', `answer: ${q('How do I pay')}`, 0, false],
  ['what do distributors earn', `answer: ${q('Tell me')}`, 0, false],
  ['what is the cost of becoming a distributor', `answer: ${q('Tell me')}`, 0, false],
  ['where can I buy in Lekki', 'shops_failed', 1, false],
  ['what is the starting price', 'none', 0, true],
  ['Lagos', 'none', 0, true],
  ['how much does it cost to deliver', `answer: ${q('Do you deliver')}`, 0, false],
  ['where can I become a distributor in Lagos', `answer: ${q('Tell me')}`, 0, false],
  ['how much do I pay for a carton of syrup', 'price', 0, false],
  ['how much per carton', 'price', 0, false],
  ['how much do I need to pay for a carton', 'price', 0, false],
  ['how much is a carton to order', 'price', 0, false],
  ['How do I become a distributor in Lagos?', `answer: ${q('Tell me')}`, 0, false],
  ['do you deliver in Kano', `answer: ${q('Do you deliver')}`, 0, false],
  ['How do I become a distributor?', `answer: ${q('Tell me')}`, 0, false],
  ['how do distributors get paid', `answer: ${q('How do I get paid')}`, 0, false],
  ['How do I get paid for a supermarket I introduce?', `answer: ${q('How do I get paid')}`, 0, false],
  ['how much is a carton of syrup', 'price', 0, false],
  ['what are your prices', 'price', 0, false],
  ['can I buy in bulk and resell in Lagos', `answer: ${q('Can I buy')}`, 0, false],
  ['how much is registration', `answer: ${q('Tell me')}`, 0, false],
  ['is registration free', `answer: ${q('Tell me')}`, 0, false],
  ['how much does it cost to be a distributor', `answer: ${q('Tell me')}`, 0, false],
  ['how do I sign in', `answer: ${q('Tell me')}`, 0, false],
  ['join as a distributor', `did you mean: ${q('Tell me')}`, 0, true],
  ['login', 'none', 0, true],
  ['where can I buy Charis from a distributor in Port Harcourt', `answer: ${q('Where can I buy')}`, 0, false],
  ['how do I return products', `answer: ${q('What products')}`, 0, false],
  ['is there a minimum order for supermarkets', `answer: ${q('Is there a minimum')}`, 0, false],
  ['how does a supermarket pay', `answer: ${q('How do I pay')}`, 0, false],
  ['where can I buy charis', `answer: ${q('Where can I buy')}`, 0, false],
  ['where can I buy Charis Lagos', "no_shops: We don't have shops in Lagos State yet.", 1, false],
  ['do you sell to supermarkets', `answer: ${q('What products')}`, 0, false],
  ['how much do I earn', `answer: ${q('How do I get paid')}`, 0, false],
  ['how much do I earn from a supermarket', `did you mean: ${q('If I introduce')} | ${q('How do I get paid')}`, 0, true],
  ['What products do you sell?', `answer: ${q('What products')}`, 0, false],
  ['is there a minimum order', `answer: ${q('Is there a minimum')}`, 0, false],
  ['do you deliver to Lagos', `answer: ${q('Do you deliver')}`, 0, false],
  ['what is the weather today', 'none', 0, true],
  ['call me on 0803 123 4567', 'none', 0, false],
]

test('the 12 starting answers are read from PRD §8', () => {
  expect(seed).toHaveLength(12)
  expect(seed.filter((a) => a.suggested_order !== null)).toHaveLength(6)
})

test.each(rows)('%s', async (text, result, searches, recorded) => {
  const outcome = await ask(text, seed, search)
  expect(shown(outcome.reply)).toBe(result)
  expect(outcome.searches).toHaveLength(searches)
  expect(outcome.recorded).toBe(recorded)
})

test('every seeded main question is an exact match and every other way reaches its own answer', async () => {
  for (const a of seed) {
    expect(shown((await ask(a.question, seed, search)).reply)).toBe(`answer: ${a.question}`)
    for (const w of a.other_ways) {
      expect(isPrice(w)).toBe(false)
      expect([w, shown((await ask(w, seed, () => Promise.resolve(none))).reply)]).toEqual([w, `answer: ${a.question}`])
    }
  }
})

test('a shops answer names up to 3 shops and links to Where To Buy on the place searched', async () => {
  const { reply } = await ask('where can I buy in Port Harcourt', seed, search)
  expect(reply.kind === 'shops' ? [reply.shops.length, reply.q] : null).toEqual([3, 'Port Harcourt'])
})

test('a place with more than 6 candidates makes exactly 6 searches, one at a time', async () => {
  let running = 0
  const tried: string[] = []
  const slow = async (text: string): Promise<Found> => {
    running += 1
    expect(running).toBe(1)
    tried.push(text)
    await new Promise((resolve) => setTimeout(resolve, 1))
    running -= 1
    return none
  }
  await ask('where can I buy in Aba Road Town, Rumuola, Diobu, GRA, Trans Amadi, Eleme, Oyigbo', seed, slow)
  expect(tried).toHaveLength(6)
  expect(candidates('where can I buy in Port Harcourt, Rivers').map((c) => c.text)).toEqual(['Port Harcourt Rivers', 'Port Harcourt', 'Rivers', 'Port'])
})

test('a hung search ends at the budget with the failed-search answer', async () => {
  const outcome = await ask('where can I buy in Port Harcourt', seed, () => new Promise<Found>(() => undefined), 20)
  expect(outcome.reply).toEqual({ kind: 'shops_failed', q: 'Port Harcourt' })
  expect(outcome.recorded).toBe(false)
})

test('a 300-character question is cut to 200 before matching', async () => {
  const outcome = await ask(`Is Charis halal ${'x'.repeat(300)}`, seed, search)
  expect(outcome.recorded).toBe(true)
  expect(keepable('x'.repeat(201))).toBe(true)
})

test('the plural rule and small words', () => {
  expect(matchWords('How do the distributors pass?')).toEqual(['distributor', 'pass'])
})

test.each(rules.keys)('the key of %s is %s, as private.answer_key gives', (text, key) => {
  expect(answerKey(text)).toBe(key)
})

test.each(rules.kept)('%s is kept: %s, as record_unanswered decides', (text, kept) => {
  expect(keepable(text)).toBe(kept)
})
