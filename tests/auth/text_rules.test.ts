import { readFileSync } from 'node:fs'
import { expect, onTestFinished, test } from 'vitest'
import { z } from 'zod'
import { sql } from './local'

const rules = z.object({ keys: z.array(z.tuple([z.string(), z.string()])), kept: z.array(z.tuple([z.string(), z.boolean()])) })
  .parse(JSON.parse(readFileSync(new URL('../shared/fixtures/text_rules.json', import.meta.url), 'utf8')))

const quoted = (t: string): string => `'${t.replace(/'/g, "''")}'`

test.each(rules.keys)('private.answer_key(%s) is %s, as the website gives', (text, key) => {
  expect(sql(`select private.answer_key(${quoted(text)})`)).toBe(key)
})

test.each(rules.kept)('record_unanswered keeps %s: %s, as the website decides', (text, kept) => {
  const key = sql(`select private.answer_key(${quoted(text.slice(0, 200))})`)
  onTestFinished(() => { sql(`delete from public.unanswered_questions where text_key = ${quoted(key)}`) })
  sql(`delete from public.unanswered_questions where text_key = ${quoted(key)}`)
  sql(`select public.record_unanswered(${quoted(text)})`)
  expect(sql(`select count(*) from public.unanswered_questions where text_key = ${quoted(key)}`)).toBe(kept ? '1' : '0')
})
