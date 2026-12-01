import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { z } from 'zod'

const functionsFolder = new URL('../../supabase/functions/', import.meta.url)
const readJson = <S extends z.ZodType>(schema: S, path: string): z.infer<S> => {
  const json: unknown = JSON.parse(readFileSync(new URL(path, functionsFolder), 'utf8'))
  return schema.parse(json)
}

const exactImport = z.string().regex(/^npm:(@[a-z0-9-]+\/)?[a-z0-9._-]+@\d+\.\d+\.\d+$/)
const fingerprint = z.string().regex(/^sha512-[A-Za-z0-9+/]{86}==$/)
const importsSchema = z.strictObject({ imports: z.record(z.string(), exactImport) })
const lockSchema = z.strictObject({
  version: z.literal('5'),
  specifiers: z.record(exactImport, z.string()),
  npm: z.record(z.string(), z.strictObject({ integrity: fingerprint, dependencies: z.array(z.string()).default([]) })),
  workspace: z.strictObject({ dependencies: z.array(exactImport) }),
})
const npmLockSchema = z.object({ packages: z.record(z.string(), z.object({ version: z.string().optional(), integrity: z.string().optional() })) })

const npmLock = readJson(npmLockSchema, '../../package-lock.json')
const npmFingerprints = new Map(
  Object.entries(npmLock.packages).map(([path, { version, integrity }]) => [`${path.split('node_modules/').at(-1) ?? ''}@${version ?? ''}`, integrity]),
)
const functionNames = readdirSync(functionsFolder, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('_')).map((entry) => entry.name)

test('the functions are found', () => {
  expect(functionNames).toContain('send-notifications')
})

test.each(functionNames)('%s locks every package it imports', (name) => {
  const imports = readJson(importsSchema, `${name}/deno.json`).imports
  const lock = readJson(lockSchema, `${name}/deno.lock`)
  const wanted = Object.values(imports).sort()
  expect(wanted).not.toEqual([])
  expect(Object.keys(lock.specifiers).sort()).toEqual(wanted)
  expect([...lock.workspace.dependencies].sort()).toEqual(wanted)
  for (const [specifier, version] of Object.entries(lock.specifiers)) {
    const id = specifier.slice('npm:'.length)
    expect(id.endsWith(`@${version}`)).toBe(true)
    expect(Object.keys(lock.npm)).toContain(id)
  }
})

test.each(functionNames)('%s locks every package its packages need, and no others', (name) => {
  const lock = readJson(lockSchema, `${name}/deno.lock`)
  const ids = Object.keys(lock.npm)
  const find = (wanted: string): string => {
    const found = ids.filter((id) => id === wanted || id.slice(0, id.lastIndexOf('@')) === wanted)
    expect(found).toHaveLength(1)
    return found[0] ?? ''
  }
  const reached = new Set<string>()
  const visit = (id: string): void => {
    if (reached.has(id)) return
    reached.add(id)
    for (const needed of lock.npm[id]?.dependencies ?? []) visit(find(needed))
  }
  for (const specifier of Object.keys(lock.specifiers)) visit(specifier.slice('npm:'.length))
  expect([...reached].sort()).toEqual([...ids].sort())
})

test.each(functionNames)('%s locks the same copies as npm', (name) => {
  for (const [id, { integrity }] of Object.entries(readJson(lockSchema, `${name}/deno.lock`).npm)) {
    expect({ id, integrity: npmFingerprints.get(id) }).toEqual({ id, integrity })
  }
})
