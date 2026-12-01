import { myAccountStatus, type Account } from '@charis/shared/lib/rpc'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { db } from './client'
import { removeDrafts } from './draft'
import { endRecovery, inRecovery } from '@charis/shared/auth/link'

type Member = Exclude<Account, { status: 'signed_out' | 'staff' }>
export type Notice = 'staff' | 'refused' | null
type Known =
  | Readonly<{ state: 'loading' | 'failed' | 'signed_out' | 'recovery' }>
  | Readonly<{ state: 'member'; account: Member; userId: string }>
type Value = Known & Readonly<{ left: boolean; notice: Notice; clearNotice: () => void; retry: () => void; signOut: () => Promise<void>; passwordSaved: () => void }>

const AccountContext = createContext<Value | null>(null)

export const useAccount = (): Value => {
  const value = use(AccountContext)
  if (value === null) throw new Error('No account provider')
  return value
}

export const accountKey = (userId: string): readonly [string, string] => ['account', userId]

export const AccountProvider = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const client = useQueryClient()
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [recovery, setRecovery] = useState(inRecovery)
  const [notice, setNotice] = useState<Notice>(null)
  const [left, setLeft] = useState(false)
  const lastUser = useRef<string | null>(null)

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null
      if (lastUser.current !== null && lastUser.current !== next) client.clear()
      lastUser.current = next
      setUserId(next)
      if (next === null) endRecovery()
      else setLeft(false)
      setRecovery(inRecovery())
    })
    return () => { data.subscription.unsubscribe() }
  }, [client])

  const query = useQuery({ queryKey: accountKey(userId ?? ''), queryFn: () => myAccountStatus(db), enabled: typeof userId === 'string' && !recovery })
  const status = typeof userId === 'string' && !recovery ? query.data?.status : undefined

  const leave = useCallback(async (): Promise<void> => {
    await db.auth.signOut({ scope: 'local' })
    endRecovery()
  }, [])

  useEffect(() => {
    if (status !== 'staff' && status !== 'signed_out') return
    setNotice(status === 'staff' ? 'staff' : 'refused')
    void leave()
  }, [status, leave])

  const { refetch } = query
  const value = useMemo((): Value => {
    const actions = {
      left,
      notice,
      clearNotice: () => { setNotice(null) },
      retry: () => { void refetch() },
      signOut: async () => { setLeft(true); removeDrafts(); await leave() },
      passwordSaved: () => { endRecovery(); setRecovery(false) },
    }
    if (userId === undefined) return { state: 'loading', ...actions }
    if (userId === null) return { state: 'signed_out', ...actions }
    if (recovery) return { state: 'recovery', ...actions }
    const account = query.data
    if (account === undefined) return { state: query.isError && !query.isFetching ? 'failed' : 'loading', ...actions }
    if (account.status === 'staff' || account.status === 'signed_out') return { state: 'loading', ...actions }
    return { state: 'member', account, userId, ...actions }
  }, [left, notice, refetch, leave, userId, recovery, query.data, query.isError, query.isFetching])

  return <AccountContext value={value}>{children}</AccountContext>
}
