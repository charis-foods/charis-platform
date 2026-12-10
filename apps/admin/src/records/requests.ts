import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { z } from 'zod'
import { useAccount } from '../auth/account'
import { write, writeNames, type Reply, type WriteArgs, type WriteName } from './data'
import { recordsPrefix as prefix } from './forget'

const storedSchema = z.object({ name: z.enum(writeNames), key: z.uuid(), args: z.record(z.string(), z.unknown()) })
type Stored = Readonly<{ name: WriteName; key: string; args: WriteArgs }>

const load = (slot: string): Stored | null => {
  try {
    const raw = localStorage.getItem(slot)
    if (raw === null) return null
    const parsed = storedSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

const keep = (slot: string, stored: Stored | null): void => {
  try {
    if (stored === null) localStorage.removeItem(slot)
    else localStorage.setItem(slot, JSON.stringify(stored))
  } catch {
    return
  }
}

export type Sender = Readonly<{
  waiting: Stored | null
  busy: boolean
  reply: Reply | null
  offline: boolean
  send: (name: WriteName, key: string, args: WriteArgs) => Promise<Reply | null>
  again: () => Promise<Reply | null>
  drop: () => void
  clear: () => void
}>

export const useSender = (form: string, record = 'new'): Sender => {
  const client = useQueryClient()
  const account = useAccount()
  const slot = `${prefix}${account.state === 'staff' ? account.userId : 'none'}:${form}:${record}`
  const [waiting, setWaiting] = useState<Stored | null>(() => load(slot))
  const [busy, setBusy] = useState(false)
  const [reply, setReply] = useState<Reply | null>(null)
  const [offline, setOffline] = useState(false)
  const run = useCallback(async (stored: Stored): Promise<Reply | null> => {
    setBusy(true)
    setOffline(false)
    setReply(null)
    keep(slot, stored)
    try {
      const answer = await write(stored.name, { request_key: stored.key, ...stored.args })
      keep(slot, null)
      setWaiting(null)
      setReply(answer)
      if (answer.result === 'done' || answer.result === 'already_recorded' || answer.result === 'stale') await client.invalidateQueries({ queryKey: ['admin'] })
      return answer
    } catch {
      setWaiting(stored)
      setOffline(true)
      return null
    } finally {
      setBusy(false)
    }
  }, [client, slot])
  return {
    waiting, busy, reply, offline,
    send: (name, key, args) => (busy || waiting !== null ? Promise.resolve(null) : run({ name, key, args })),
    again: () => (busy || waiting === null ? Promise.resolve(null) : run(waiting)),
    drop: () => { keep(slot, null); setWaiting(null); setOffline(false) },
    clear: () => { setReply(null); setOffline(false) },
  }
}
