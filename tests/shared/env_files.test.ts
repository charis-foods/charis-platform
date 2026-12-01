import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolveConfig } from 'vite'
import { expect, test } from 'vitest'
import { testEnv } from '../env'

const names = (file: string): readonly string[] => readFileSync(file, 'utf8').trim().split('\n')

test.each(['portal', 'admin'])('%s never reads an env file by itself, so .env.production cannot mix in', async (app) => {
  for (const mode of ['development', 'production']) {
    expect((await resolveConfig({ configFile: `apps/${app}/vite.config.ts`, root: `apps/${app}`, logLevel: 'silent' }, 'build', mode)).envDir).toBe(false)
  }
})

test.each(['.env.local.example', '.env.production.example'])('%s lists names without values', (file) => {
  for (const line of names(file)) expect(line).toMatch(/^[A-Z_]+=$/)
})

test('production has no test passwords', () => {
  expect(names('.env.production.example').filter((line) => line.startsWith('TEST_'))).toEqual([])
})

test.each(['.env', '.env.local', '.env.production', 'supabase/functions/.env', '.env.production.local'])('Git ignores %s', (file) => {
  expect(execFileSync('git', ['check-ignore', file], { encoding: 'utf8' }).trim()).toBe(file)
})

test('no file that Git keeps holds a value from .env.local that must stay out', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((file) => file !== '')
  const found = (value: string): readonly string[] => files.filter((file) => { try { return readFileSync(file).includes(value) } catch { return false } })
  for (const value of [testEnv.WEBHOOK_SECRET, testEnv.TEST_STAFF_PASSWORD, testEnv.TEST_DISTRIBUTOR_PASSWORD]) expect(found(value)).toEqual([])
})
