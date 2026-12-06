import { expect, test } from 'vitest'
import { local, sql } from './local'

const rpc = (path: string, init: Readonly<{ method?: string; body?: string }> = {}): Promise<Response> =>
  fetch(`${local.apiUrl}/rest/v1/rpc/${path}`, { ...init, headers: { apikey: local.publishableKey, 'content-type': 'application/json' } })

test('a signed-out GET of website_answers is cached for 5 minutes and returns the answers that are on', async () => {
  const reply = await rpc('website_answers')
  expect(reply.status).toBe(200)
  expect(reply.headers.get('cache-control')).toBe('public, max-age=300')
  const answers: unknown = await reply.json()
  expect(Array.isArray(answers) && answers.length >= 12).toBe(true)
})

test('a signed-out GET of record_unanswered is refused and writes nothing', async () => {
  const before = sql(`select count(*) from public.unanswered_questions where text_key = 'abc'`)
  const reply = await rpc('record_unanswered?q=abc')
  expect(reply.status).toBeGreaterThanOrEqual(400)
  expect(sql(`select count(*) from public.unanswered_questions where text_key = 'abc'`)).toBe(before)
})

test('a signed-out POST of record_unanswered answers done', async () => {
  const text = `test question ${String(Date.now()).replace(/[0-9]/g, (d) => 'abcdefghij'.charAt(Number(d)))}`
  const reply = await rpc('record_unanswered', { method: 'POST', body: JSON.stringify({ q: text }) })
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({ result: 'done' })
  expect(sql(`select times from public.unanswered_questions where text_key = '${text}'`)).toBe('1')
  sql(`delete from public.unanswered_questions where text_key = '${text}'`)
})

test('a signed-out visitor cannot read the answer tables directly', async () => {
  for (const table of ['website_answers', 'website_answer_events', 'unanswered_questions']) {
    const reply = await fetch(`${local.apiUrl}/rest/v1/${table}?select=*`, { headers: { apikey: local.publishableKey } })
    expect(reply.status).toBe(401)
  }
})
