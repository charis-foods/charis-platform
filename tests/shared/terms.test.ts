import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { privacy, terms, termsNotice, termsVersion } from '../../packages/shared/lib/terms'

const doc = readFileSync('docs/TERMS.md', 'utf8')

test('no clause of the terms or the privacy notice has a "[" placeholder, on screen or in TERMS.md', () => {
  for (const { title, text } of [...terms, ...privacy]) {
    expect(title).not.toContain('[')
    expect(text).not.toContain('[')
  }
  expect(termsNotice).not.toContain('[')
  expect(doc).not.toContain('[')
})

test('TERMS.md has the same notice and clauses as the portal', () => {
  expect(doc).toContain(`**${termsNotice}**`)
  expect(termsNotice).toContain(`Version ${termsVersion}.`)
  for (const { title, text } of [...terms, ...privacy]) expect(doc).toContain(`**${title}** ${text}`)
})

test('no Terms text, notice or version a person reads says "draft"', () => {
  for (const { title, text } of [...terms, ...privacy]) expect(`${title} ${text}`).not.toMatch(/draft/i)
  expect(termsNotice).not.toMatch(/draft/i)
  expect(termsVersion).not.toMatch(/draft/i)
  expect(doc).not.toMatch(/draft/i)
  expect(readFileSync('docs/mockups/distributor/Terms.dc.html', 'utf8')).not.toMatch(/draft/i)
})
