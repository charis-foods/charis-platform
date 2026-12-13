import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { readVersion, releasedCommit, versionFile } from '../../packages/shared/lib/version'

const sha = 'a'.repeat(40)
const fromGit = 'b'.repeat(40)

test('Workers Builds names the commit', () => {
  expect(releasedCommit({ WORKERS_CI_COMMIT_SHA: sha }, () => fromGit)).toBe(sha)
})

test('elsewhere git names the commit', () => {
  expect(releasedCommit({})).toBe(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim())
})

test.each(['', 'abc1234', 'A'.repeat(40), `${sha}0`])('a manual build that gives %j falls back to git', (given) => {
  expect(releasedCommit({ WORKERS_CI_COMMIT_SHA: given }, () => fromGit)).toBe(fromGit)
})

test.each(['', 'abc1234', 'not a commit'])('a build refuses when git gives %j', (bad) => {
  expect(() => releasedCommit({}, () => bad)).toThrow('full commit id')
})

test('version.json says which app, commit and time', () => {
  const text = versionFile('admin', sha, new Date('2026-12-15T09:30:00Z'))
  expect(text.endsWith('\n')).toBe(true)
  expect(readVersion(text)).toEqual({ app: 'admin', commit: sha, builtAt: '2026-12-15T09:30:00.000Z' })
})

test('a short commit is never written', () => {
  expect(() => versionFile('portal', 'abc', new Date())).toThrow()
})

test.each(['{}', '{"app":"shop","commit":"' + sha + '","builtAt":"2026-12-15T09:30:00.000Z"}'])('an odd version.json is refused: %s', (text) => {
  expect(() => readVersion(text)).toThrow()
})
