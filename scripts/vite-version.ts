import type { Plugin } from 'vite'
import { releasedCommit, versionFile, type AppName } from '../packages/shared/lib/version.ts'

// Writes dist/version.json, so each live site shows the commit it was built from (ARCHITECTURE §11.1).
export const writeVersion = (app: AppName): Plugin => ({
  name: 'charis-version',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: versionFile(app, releasedCommit(process.env), new Date()) })
  },
})
