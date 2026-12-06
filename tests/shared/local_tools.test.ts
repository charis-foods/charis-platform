import { describe, expect, it } from 'vitest'
import { websiteUrl } from '../../packages/shared/links'
import { ownGateway, projectIn, stackProject } from '../../scripts/gateway'
import { totp } from '../../scripts/totp'
import { dbContainer, sql } from '../auth/local'

describe('the staff code helper', () => {
  it('matches the RFC 6238 SHA-1 test values', () => {
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
    expect(totp(secret, 59_000)).toBe('287082')
    expect(totp(secret, 1_111_111_109_000)).toBe('081804')
    expect(totp(secret, 1_234_567_890_000)).toBe('005924')
    expect(totp(secret, 20_000_000_000_000)).toBe('353130')
  })
})

describe('links between the apps', () => {
  it('go to the local website while running locally', () => {
    expect(websiteUrl).toBe('http://localhost:5175')
  })
})

describe('each local stack calls its own gateway', () => {
  it('reads the project id from config.toml and refuses odd ones', () => {
    expect(projectIn('[api]\nproject_id = "charisi"\n')).toBe('charisi')
    expect(() => projectIn('project_id = "Charis-1"')).toThrow()
    expect(() => projectIn('[api]')).toThrow()
  })

  it('needs the container and the workdir to name the same stack', () => {
    expect(stackProject({})).toBe('charis')
    expect(stackProject({ CHARIS_DB_CONTAINER: 'supabase_db_charis', CHARIS_SUPABASE_WORKDIR: '.' })).toBe('charis')
    expect(() => stackProject({ CHARIS_DB_CONTAINER: 'supabase_db_charisi' })).toThrow('Set both to the same stack')
  })

  it('points both function addresses at the stack\'s own gateway and leaves the owner\'s stack as it is', () => {
    const statement = ownGateway('charisi')
    expect(statement).toContain("'http://supabase_kong_charisi:8000/'")
    expect(statement).toContain("name in ('send_notifications_url', 'invoice_pdf_url')")
    expect(ownGateway('charis')).toContain("<> 'http://supabase_kong_charis:8000/'")
    expect(() => ownGateway("x'; drop table y; --")).toThrow()
  })
})

describe('the gateway statement on this stack', () => {
  it('moves another stack\'s addresses to this stack\'s gateway, leaves its own alone and touches no other secret', () => {
    const project = dbContainer.slice('supabase_db_'.length)
    const own = `http://supabase_kong_${project}:8000/functions/v1/x`
    const names = `('send_notifications_url', 'invoice_pdf_url')`
    const read = (tag: string): string => `select '${tag}:' || string_agg(name || '=' || decrypted_secret, ' ' order by name) from vault.decrypted_secrets where name in ${names};`
    const places = (tag: string): string => `select '${tag}:' || string_agg(name || '@' || ctid::text, ' ' order by name) from vault.secrets where name in ${names};`
    const other = (tag: string): string => `select '${tag}:' || md5(string_agg(d.name || d.decrypted_secret || s.ctid::text, ',' order by d.name)) from vault.decrypted_secrets d join vault.secrets s on s.id = d.id where d.name not in ${names};`
    const out = sql(`begin;
      ${other('before')}
      select vault.update_secret(id, 'http://supabase_kong_other:8000/functions/v1/x') from vault.secrets where name in ${names};
      ${ownGateway(project)}
      ${read('moved')}
      ${places('first')}
      ${ownGateway(project)}
      ${read('again')}
      ${places('second')}
      ${other('after')}
      rollback;`)
    const line = (tag: string): string | undefined => out.split('\n').find((l) => l.startsWith(`${tag}:`))?.slice(tag.length + 1)
    const both = `invoice_pdf_url=${own} send_notifications_url=${own}`
    expect(line('moved')).toBe(both)
    expect(line('again')).toBe(both)
    expect(line('second')).toBe(line('first'))
    expect(line('after')).toBe(line('before'))
  })
})
