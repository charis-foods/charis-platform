import { readdirSync, readFileSync } from 'node:fs'

const found = ['portal', 'admin', 'website'].flatMap((app) => {
  const dir = `apps/${app}/dist/assets`
  return readdirSync(dir).filter((file) => file.endsWith('.js') && readFileSync(`${dir}/${file}`, 'utf8').includes('localhost:517')).map((file) => `${dir}/${file}`)
})

if (found.length > 0) {
  process.stderr.write(`A built app links to a local address:\n${found.join('\n')}\n`)
  process.exit(1)
}
process.stdout.write('No built app links to a local address.\n')
