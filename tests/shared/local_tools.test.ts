import { describe, expect, it } from 'vitest'
import { websiteUrl } from '../../packages/shared/links'
import { ownGateway, projectIn, stackProject } from '../../scripts/gateway'
import { totp } from '../../scripts/totp'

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
