import { createClient } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotAllowed } from '../../packages/shared/lib/call'
import type { HelpAnswer } from '../../packages/shared/lib/help/match'
import type { Database } from '../../packages/shared/lib/database.types'
import type { Supabase } from '../../packages/shared/lib/supabase'

const calls = vi.hoisted(() => {
  const next: (() => Promise<readonly HelpAnswer[]>)[] = []
  return { next, count: 0 }
})

vi.mock('../../packages/shared/lib/help/api', async (original) => ({
  ...await original<typeof import('../../packages/shared/lib/help/api')>(),
  helpAnswers: (): Promise<readonly HelpAnswer[]> => {
    calls.count += 1
    const step = calls.next.shift()
    return step === undefined ? Promise.reject(new Error('no answer queued')) : step()
  },
}))

const { freshFor } = await import('../../packages/shared/lib/help/api')
const { currentAnswers, forgetHelp, loadAnswers } = await import('../../packages/shared/lib/help/store')

const db: Supabase = createClient<Database>('http://127.0.0.1:1', 'anon', { auth: { persistSession: false, autoRefreshToken: false } })
const answer = (id: string): HelpAnswer => ({ id, question: `Question ${id}`, other_ways: [], answer: `Answer ${id}`, link: null, suggested_order: null })
const gives = (answers: readonly HelpAnswer[]): void => { calls.next.push(() => Promise.resolve(answers)) }
const fails = (error: Error): void => { calls.next.push(() => Promise.reject(error)) }
const seconds = (n: number): number => n * 1000

describe('Ask Charis answer copy (AC-72.2)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-13T09:00:00+01:00'))
    calls.next = []
    calls.count = 0
    forgetHelp(null)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps the copy at 4:59 and reloads once it is over 5 minutes old', async () => {
    expect(freshFor).toBe(5 * 60 * 1000)
    gives([answer('a')])
    expect(await loadAnswers(db, 'u1')).toEqual([answer('a')])
    expect(calls.count).toBe(1)
    vi.advanceTimersByTime(seconds(4 * 60 + 59))
    expect(await loadAnswers(db, 'u1')).toEqual([answer('a')])
    expect(calls.count).toBe(1)
    vi.advanceTimersByTime(seconds(2))
    gives([answer('b')])
    expect(await loadAnswers(db, 'u1')).toEqual([answer('b')])
    expect(calls.count).toBe(2)
    expect(currentAnswers('u1')).toEqual([answer('b')])
  })

  it('measures the 5 minutes from the last successful load', async () => {
    gives([answer('a')])
    await loadAnswers(db, 'u1')
    vi.advanceTimersByTime(seconds(5 * 60 + 1))
    gives([answer('b')])
    await loadAnswers(db, 'u1')
    vi.advanceTimersByTime(seconds(4 * 60 + 59))
    expect(await loadAnswers(db, 'u1')).toEqual([answer('b')])
    expect(calls.count).toBe(2)
  })

  it('shares one request between an open and a send at the same moment', async () => {
    gives([answer('a')])
    const [first, second] = await Promise.all([loadAnswers(db, 'u1'), loadAnswers(db, 'u1')])
    expect(first).toEqual([answer('a')])
    expect(second).toEqual([answer('a')])
    expect(calls.count).toBe(1)
  })

  it('keeps the old copy when a reload fails for another reason', async () => {
    gives([answer('a')])
    await loadAnswers(db, 'u1')
    vi.advanceTimersByTime(seconds(5 * 60 + 1))
    fails(new Error('network'))
    expect(await loadAnswers(db, 'u1')).toEqual([answer('a')])
    expect(calls.count).toBe(2)
  })

  it('rethrows a refusal even when a copy is kept, so the box asks the person to sign in again', async () => {
    gives([answer('a')])
    await loadAnswers(db, 'u1')
    vi.advanceTimersByTime(seconds(5 * 60 + 1))
    fails(new NotAllowed())
    await expect(loadAnswers(db, 'u1')).rejects.toBeInstanceOf(NotAllowed)
  })

  it('rethrows any failure when there is no copy yet', async () => {
    fails(new Error('network'))
    await expect(loadAnswers(db, 'u1')).rejects.toThrow('network')
  })
})
