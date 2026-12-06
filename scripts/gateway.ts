import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'

const projectId = z.string().regex(/^[a-z0-9]+$/, 'project_id must be lower-case letters and digits')

export const projectIn = (config: string): string => projectId.parse(/^project_id = "([^"]*)"/m.exec(config)?.[1])

export const stackProject = (env: Readonly<{ CHARIS_DB_CONTAINER?: string | undefined; CHARIS_SUPABASE_WORKDIR?: string | undefined }>): string => {
  const workdir = env.CHARIS_SUPABASE_WORKDIR ?? '.'
  const project = projectIn(readFileSync(join(workdir, 'supabase', 'config.toml'), 'utf8'))
  const container = env.CHARIS_DB_CONTAINER ?? 'supabase_db_charis'
  if (container !== `supabase_db_${project}`) {
    throw new Error(`CHARIS_DB_CONTAINER is ${container} but the Supabase project in ${workdir} is ${project}. Set both to the same stack, or neither.`)
  }
  return project
}

export const ownGateway = (project: string): string => {
  const own = `http://supabase_kong_${projectId.parse(project)}:8000/`
  return `select vault.update_secret(id, regexp_replace(decrypted_secret, '^http://supabase_kong_[a-z0-9]+:8000/', '${own}'))
  from vault.decrypted_secrets
  where name in ('send_notifications_url', 'invoice_pdf_url')
    and decrypted_secret ~ '^http://supabase_kong_[a-z0-9]+:8000/'
    and left(decrypted_secret, ${String(own.length)}) <> '${own}';`
}
