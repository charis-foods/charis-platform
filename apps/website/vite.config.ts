import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { checkEnv } from '../../packages/shared/lib/env.ts'
import { writeVersion } from '../../scripts/vite-version.ts'

const hosted = process.env['WORKERS_CI'] !== undefined
if (!hosted) process.loadEnvFile(fileURLToPath(new URL('../../.env.local', import.meta.url)))

export default defineConfig(({ isPreview }) => {
  if (isPreview !== true) checkEnv(process.env, hosted)
  return {
    envDir: false,
    plugins: [react(), writeVersion('website')],
    build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'libraries', test: /node_modules/ }] } } } },
    server: { host: 'localhost', port: 5175, strictPort: true },
    preview: { host: 'localhost', port: 4175, strictPort: true },
  }
})
