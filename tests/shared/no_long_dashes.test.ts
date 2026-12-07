import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')
const skippedFolders = new Set(['node_modules', 'dist'])
const textTypes = new Set(['.ts', '.tsx', '.css', '.html', '.json', '.svg', '.md', '.txt', '.sql', '.webmanifest'])
const generatedFiles = new Set(['worker-configuration.d.ts'])
const firstCheckedMigration = '20261205000500'
const longDash = /[–—]/

const walk = (path: string): readonly string[] => {
  if (!statSync(path).isDirectory()) return textTypes.has(extname(path)) ? [path] : []
  return readdirSync(path).filter((name) => !skippedFolders.has(name) && !generatedFiles.has(name)).flatMap((name) => walk(join(path, name)))
}

const apps = readdirSync(join(root, 'apps')).filter((name) => statSync(join(root, 'apps', name)).isDirectory())
const files = [
  ...apps.flatMap((app) => walk(join(root, 'apps', app, 'src'))),
  ...apps.map((app) => join(root, 'apps', app, 'index.html')),
  ...walk(join(root, 'packages', 'shared')),
  ...walk(join(root, 'supabase', 'functions')),
  ...apps.flatMap((app) => walk(join(root, 'apps', app, 'public'))),
  ...walk(join(root, 'apps', 'website', 'worker')),
  join(root, 'apps', 'website', 'wrangler.jsonc'),
  join(root, 'supabase', 'seed.sql'),
  ...readdirSync(join(root, 'supabase', 'migrations')).filter((name) => name >= firstCheckedMigration).map((name) => join(root, 'supabase', 'migrations', name)),
].map((path) => relative(root, path))

const dashLines = (file: string): readonly string[] =>
  readFileSync(join(root, file), 'utf8').split('\n').flatMap((line, i) => longDash.test(line) ? [`${file}:${String(i + 1)}`] : [])

describe('no long dashes in text people see, including emails and data written by new migrations', () => {
  it('reads every app, the shared package and the edge functions', () => {
    expect(apps).toEqual(expect.arrayContaining(['admin', 'portal', 'website']))
    expect(files).toEqual(expect.arrayContaining(['apps/admin/src/layout/Header.tsx', 'apps/portal/index.html', 'packages/shared/package.json', 'apps/website/worker/meta.ts', 'apps/website/worker/decide.ts', 'apps/website/worker/index.ts']))
    expect(files).not.toContain('apps/website/worker/worker-configuration.d.ts')
    expect(files.some((file) => file.startsWith('supabase/functions/'))).toBe(true)
    expect(files).toEqual(expect.arrayContaining(['supabase/seed.sql', 'supabase/migrations/20261205000500_no_long_dashes_in_shops.sql']))
    expect(files.some((file) => file.startsWith('supabase/migrations/2026120400'))).toBe(false)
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
