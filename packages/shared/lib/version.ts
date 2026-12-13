import { execFileSync } from 'node:child_process'
import { z } from 'zod'

export type AppName = 'portal' | 'admin' | 'website'

const commitSchema = z.string().regex(/^[0-9a-f]{40}$/, 'The build needs the full commit id to write /version.json')

const gitCommit = (): string => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

// Workers Builds names the commit it is building, but a manually started build can leave it empty or short;
// then, and anywhere else, git names it. Whatever is used must be a full commit id.
export const releasedCommit = (env: Readonly<Record<string, string | undefined>>, git: () => string = gitCommit): string => {
  const given = env['WORKERS_CI_COMMIT_SHA']
  return commitSchema.parse(given !== undefined && commitSchema.safeParse(given).success ? given : git())
}

const versionSchema = z.object({ app: z.enum(['portal', 'admin', 'website']), commit: commitSchema, builtAt: z.iso.datetime() })
export type Version = z.infer<typeof versionSchema>

export const versionFile = (app: AppName, commit: string, builtAt: Date): string =>
  `${JSON.stringify(versionSchema.parse({ app, commit, builtAt: builtAt.toISOString() }), null, 2)}\n`

export const readVersion = (text: string): Version => versionSchema.parse(JSON.parse(text))
