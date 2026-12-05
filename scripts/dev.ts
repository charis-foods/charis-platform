import { spawn } from 'node:child_process'

const apps = [
  ['website', 'http://localhost:5175'],
  ['portal', 'http://localhost:5173'],
  ['admin', 'http://localhost:5174'],
] as const

const children = apps.map(([app, url]) => {
  const child = spawn('npx', ['vite', `apps/${app}`], { stdio: ['ignore', 'pipe', 'pipe'] })
  const tag = (chunk: Buffer): void => {
    for (const line of chunk.toString().split('\n')) if (line.trim() !== '') process.stdout.write(`[${app}] ${line}\n`)
  }
  child.stdout.on('data', tag)
  child.stderr.on('data', tag)
  child.on('exit', (code) => {
    process.stdout.write(`[${app}] stopped (${String(code)})\n`)
    for (const other of children) other.kill()
    process.exitCode = code ?? 1
  })
  process.stdout.write(`${app}: ${url}\n`)
  return child
})

const stop = (): void => { for (const child of children) child.kill() }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
