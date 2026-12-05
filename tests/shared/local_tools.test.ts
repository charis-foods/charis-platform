import { describe, expect, it } from 'vitest'
import { websiteUrl } from '../../packages/shared/links'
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
