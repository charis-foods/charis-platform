import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '../framework/fixtures'

const text = (app: 'portal' | 'admin'): string =>
  readdirSync(`apps/${app}/dist`, { recursive: true, encoding: 'utf8' }).filter((file) => /\.(js|css|html)$/.test(file)).map((file) => readFileSync(join(`apps/${app}/dist`, file), 'utf8')).join('\n')
const hash = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex')
const staffWords = ['CHARIS STAFF AREA', 'Staff admin', 'staff-strip', 'bar-link', '/applications', '/notifications']

test('the portal build has no staff code, and the admin build does', () => {
  const [portal, admin] = [text('portal'), text('admin')]
  expect(staffWords.filter((word) => portal.includes(word))).toEqual([])
  expect(staffWords.filter((word) => !admin.includes(word))).toEqual([])
})

test('no build names the server key or an outside font', () => {
  for (const app of ['portal', 'admin'] as const) expect(text(app)).not.toMatch(/sb_secret_[\w-]{8,}|eyJ[\w-]{20,}|fonts\.googleapis|fonts\.gstatic/)
})

test('the logo and icons are the website copies, unchanged', () => {
  expect(hash('packages/shared/assets/CharisLogo.svg')).toBe(hash('brand/CharisLogo.svg'))
  for (const app of ['portal', 'admin']) for (const icon of ['favicon.ico', 'logo192.png', 'logo512.png']) expect(hash(`apps/${app}/public/${icon}`)).toBe(hash(`brand/${icon}`))
})

test('the colours and sizes are exactly the ones in DESIGN.md', () => {
  const read = (css: string): readonly string[] => [...css.matchAll(/^ {2}(--[\w-]+: .+;)$/gm)].map((match) => match[1] ?? '')
  const design = read(readFileSync('docs/DESIGN.md', 'utf8'))
  expect(design.length).toBeGreaterThan(25)
  expect(read(readFileSync('packages/shared/styles/tokens.css', 'utf8'))).toEqual(design)
})
