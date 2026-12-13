import { dotEvery, freshFor, helpAnswers, myHelpQuestions, refusedSignIn, type MyQuestion } from './api'
import type { HelpAnswer } from './match'
import type { Supabase } from '../supabase'

const prefix = 'help:'
export const conversationKey = (user: string): string => `${prefix}${user}`

const kept = new Map<string, string>()

export const readKept = (user: string): string | null => {
  try {
    return sessionStorage.getItem(conversationKey(user))
  } catch {
    return kept.get(user) ?? null
  }
}

export const writeKept = (user: string, value: string | null): void => {
  if (value === null) kept.delete(user)
  else kept.set(user, value)
  try {
    if (value === null) sessionStorage.removeItem(conversationKey(user))
    else sessionStorage.setItem(conversationKey(user), value)
  } catch {
    return
  }
}

type Copy = Readonly<{ answers: readonly HelpAnswer[]; at: number }>
const copies = new Map<string, Copy>()
const loading = new Map<string, Promise<readonly HelpAnswer[]>>()
const lastCheck = new Map<string, number>()
const unseen = new Map<string, number>()
const listeners = new Set<() => void>()

const tell = (): void => { for (const l of listeners) l() }

export const onHelpChange = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const forgetHelp = (keep: string | null): void => {
  for (const map of [copies, loading, lastCheck, unseen, kept]) {
    for (const user of [...map.keys()]) if (user !== keep) map.delete(user)
  }
  try {
    const gone: string[] = []
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i)
      if (key !== null && key.startsWith(prefix) && key !== (keep === null ? null : conversationKey(keep))) gone.push(key)
    }
    for (const key of gone) sessionStorage.removeItem(key)
  } catch {
    return
  } finally {
    tell()
  }
}

export const currentAnswers = (user: string): readonly HelpAnswer[] | null => copies.get(user)?.answers ?? null

export const loadAnswers = (db: Supabase, user: string): Promise<readonly HelpAnswer[]> => {
  const had = copies.get(user)
  if (had !== undefined && Date.now() - had.at < freshFor) return Promise.resolve(had.answers)
  const running = loading.get(user)
  if (running !== undefined) return running
  const next = helpAnswers(db).then((answers) => {
    copies.set(user, { answers, at: Date.now() })
    tell()
    return answers
  }, (error: unknown) => {
    if (had !== undefined && !refusedSignIn(error)) return had.answers
    throw error
  }).finally(() => { loading.delete(user) })
  loading.set(user, next)
  return next
}

export const unseenCount = (user: string): number => unseen.get(user) ?? 0

export const setUnseen = (user: string, count: number): void => {
  unseen.set(user, count)
  tell()
}

export const countUnseen = (rows: readonly MyQuestion[]): number => rows.filter((q) => q.status === 'answered' && q.unseen).length

export const checkDot = async (db: Supabase, user: string): Promise<void> => {
  const now = Date.now()
  const last = lastCheck.get(user)
  if (last !== undefined && now - last < dotEvery) return
  lastCheck.set(user, now)
  try {
    setUnseen(user, countUnseen(await myHelpQuestions(db)))
  } catch {
    return
  }
}

export const markChecked = (user: string): void => { lastCheck.set(user, Date.now()) }
