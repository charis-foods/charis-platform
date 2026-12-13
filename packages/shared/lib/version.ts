import { execFileSync } from 'node:child_process'
import { z } from 'zod'

export type AppName = 'portal' | 'admin' | 'website'

const commitSchema = z.string().regex(/^[0-9a-f]{40}$/, 'The build needs the full commit id to write /version.json')

// Workers Builds names the commit it is building; anywhere else, git does.
export const releasedCommit = (env: Readonly<Record<string, string | undefined>>): string =>
  commitSchema.parse(env['WORKERS_CI_COMMIT_SHA'] ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim())

const versionSchema = z.object({ app: z.enum(['portal', 'admin', 'website']), commit: commitSchema, builtAt: z.iso.datetime() })
export type Version = z.infer<typeof versionSchema>

export const versionFile = (app: AppName, commit: string, builtAt: Date): string =>
  `${JSON.stringify(versionSchema.parse({ app, commit, builtAt: builtAt.toISOString() }), null, 2)}\n`

export const readVersion = (text: string): Version => versionSchema.parse(JSON.parse(text))
