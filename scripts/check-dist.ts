import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { readVersion, releasedCommit } from '../packages/shared/lib/version.ts'

const apps = ['portal', 'admin', 'website'] as const

const found = apps.flatMap((app) => {
  const dir = `apps/${app}/dist/assets`
  return readdirSync(dir).filter((file) => file.endsWith('.js') && readFileSync(`${dir}/${file}`, 'utf8').includes('localhost:517')).map((file) => `${dir}/${file}`)
})

if (found.length > 0) {
  process.stderr.write(`A built app links to a local address:\n${found.join('\n')}\n`)
  process.exit(1)
}
process.stdout.write('No built app links to a local address.\n')

const commit = releasedCommit(process.env)
const wrong = apps.filter((app) => {
  const file = `apps/${app}/dist/version.json`
  if (!existsSync(file)) return true
  const version = readVersion(readFileSync(file, 'utf8'))
  return version.app !== app || version.commit !== commit
})

if (wrong.length > 0) {
  process.stderr.write(`These builds have no /version.json for commit ${commit}: ${wrong.join(', ')}\n`)
  process.exit(1)
}
process.stdout.write(`Every built app has /version.json for commit ${commit}.\n`)
