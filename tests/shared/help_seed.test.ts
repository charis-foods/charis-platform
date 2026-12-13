import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { startingAnswers } from './fixtures/help_answers'

type Value = string | number | null | readonly string[]

const migration = readFileSync(new URL('../../supabase/migrations/20261213000200_help.sql', import.meta.url), 'utf8')

const block = (): string => {
  const start = migration.indexOf('insert into public.help_answers (id, audience, question, other_ways, answer, link, suggested_order, active, created_at, updated_at)')
  const from = migration.indexOf('from (values\n', start)
  const end = migration.indexOf('\n) v(id, audience, question, other_ways, answer, link, suggested_order);', from)
  if (start < 0 || from < 0 || end < 0) throw new Error('Seed block not found')
  return migration.slice(from + 'from (values\n'.length, end)
}

const escapes: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'" }

const parseRows = (text: string): readonly (readonly Value[])[] => {
  let at = 0
  const skip = (): void => { while (at < text.length && /[\s,]/.test(text.charAt(at))) at += 1 }
  const quoted = (extended: boolean): string => {
    at += 1
    let out = ''
    for (;;) {
      const c = text.charAt(at)
      if (c === '') throw new Error('Unclosed string')
      if (extended && c === '\\') {
        const next = text.charAt(at + 1)
        out += escapes[next] ?? next
        at += 2
      } else if (c === "'") {
        if (text.charAt(at + 1) === "'") { out += "'"; at += 2 } else { at += 1; return out }
      } else {
        out += c
        at += 1
      }
    }
  }
  const castOff = (): void => { const m = /^::[a-z]+(\[\])?/.exec(text.slice(at)); if (m !== null) at += m[0].length }
  const value = (): Value => {
    skip()
    const rest = text.slice(at)
    if (rest.startsWith("E'")) { at += 1; const s = quoted(true); castOff(); return s }
    if (rest.startsWith("'")) { const s = quoted(false); castOff(); return s }
    if (rest.startsWith('null')) { at += 4; castOff(); return null }
    if (rest.startsWith('array[')) {
      at += 'array['.length
      const items: string[] = []
      for (;;) {
        skip()
        if (text.charAt(at) === ']') { at += 1; break }
        const item = value()
        if (typeof item !== 'string') throw new Error('Array item is not text')
        items.push(item)
      }
      castOff()
      return items
    }
    const n = /^-?\d+/.exec(rest)
    if (n !== null) { at += n[0].length; castOff(); return Number(n[0]) }
    throw new Error(`Unexpected seed text at ${String(at)}: ${rest.slice(0, 40)}`)
  }
  const rows: (readonly Value[])[] = []
  for (;;) {
    skip()
    if (at >= text.length) break
    if (text.charAt(at) !== '(') throw new Error(`Expected a row at ${String(at)}`)
    at += 1
    const row: Value[] = []
    for (;;) {
      skip()
      if (text.charAt(at) === ')') { at += 1; break }
      row.push(value())
    }
    rows.push(row)
  }
  return rows
}

const seeded = parseRows(block()).map(([id, audience, question, otherWays, answer, link, order]) => ({ id, audience, question, other_ways: otherWays, answer, link, suggested_order: order }))

describe('the Help answers fixture matches the migration seed', () => {
  it('has the same number of rows in the same order', () => {
    expect(seeded).toHaveLength(startingAnswers.length)
    expect(seeded.map((r) => r.audience)).toEqual(startingAnswers.map((a) => a.audience))
  })

  it.each(startingAnswers.map((a, i) => [a.id, i] as const))('%s has the seeded question, other ways, answer, link, suggested order and audience', (_, i) => {
    const fixture = startingAnswers[i]
    const row = seeded[i]
    expect(row).toBeDefined()
    expect(fixture).toBeDefined()
    if (row === undefined || fixture === undefined) return
    expect({ audience: row.audience, question: row.question, other_ways: row.other_ways, answer: row.answer, link: row.link, suggested_order: row.suggested_order })
      .toEqual({ audience: fixture.audience, question: fixture.question, other_ways: fixture.other_ways, answer: fixture.answer, link: fixture.link, suggested_order: fixture.suggested_order })
  })
})
