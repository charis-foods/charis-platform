import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')
const skippedFolders = new Set(['node_modules', 'dist'])
const textTypes = new Set(['.ts', '.tsx', '.css', '.html', '.json', '.svg', '.md', '.txt'])
const longDash = /[–—]/

const walk = (path: string): readonly string[] => {
  if (!statSync(path).isDirectory()) return textTypes.has(extname(path)) ? [path] : []
  return readdirSync(path).filter((name) => !skippedFolders.has(name)).flatMap((name) => walk(join(path, name)))
}

const apps = readdirSync(join(root, 'apps')).filter((name) => statSync(join(root, 'apps', name)).isDirectory())
const files = [
  ...apps.flatMap((app) => walk(join(root, 'apps', app, 'src'))),
  ...apps.map((app) => join(root, 'apps', app, 'index.html')),
  ...walk(join(root, 'packages', 'shared')),
  ...walk(join(root, 'supabase', 'functions')),
].map((path) => relative(root, path))

const dashLines = (file: string): readonly string[] =>
  readFileSync(join(root, file), 'utf8').split('\n').flatMap((line, i) => longDash.test(line) ? [`${file}:${String(i + 1)}`] : [])

describe('no long dashes in text people see', () => {
  it('reads every app, the shared package and the edge functions', () => {
    expect(apps).toEqual(expect.arrayContaining(['admin', 'portal', 'website']))
    expect(files).toEqual(expect.arrayContaining(['apps/admin/src/layout/Header.tsx', 'apps/portal/index.html', 'packages/shared/package.json']))
    expect(files.some((file) => file.startsWith('supabase/functions/'))).toBe(true)
  })

  it('finds no em dash or en dash in any of those files', () => {
    expect(files.flatMap(dashLines)).toEqual([])
  })

  it('would catch either dash', () => {
    expect(longDash.test('CHARIS STAFF AREA — staff')).toBe(true)
    expect(longDash.test('2–3 files')).toBe(true)
    expect(longDash.test('CHARIS STAFF AREA: staff, 2 to 3 files')).toBe(false)
  })
})
