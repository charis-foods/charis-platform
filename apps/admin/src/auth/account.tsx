import { endRecovery, inRecovery } from '@charis/shared/auth/link'
import { call } from '@charis/shared/lib/call'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { z } from 'zod'
import { db } from './client'

const statusSchema = z.object({ status: z.enum(['active', 'not_staff']) })
const nameSchema = z.object({ display_name: z.string(), email: z.string() })

type Known =
  | Readonly<{ state: 'loading' | 'failed' | 'signed_out' | 'recovery' }>
  | Readonly<{ state: 'staff'; userId: string; name: string }>
type Value = Known & Readonly<{ left: boolean; refused: boolean; clearRefused: () => void; retry: () => void; signOut: () => void; passwordSaved: () => void }>

const AccountContext = createContext<Value | null>(null)

export const useAccount = (): Value => {
  const value = use(AccountContext)
  if (value === null) throw new Error('No account provider')
  return value
}

const readStaff = async (userId: string): Promise<string | null> => {
  const { status } = await call(db, statusSchema, 'my_admin_status', {})
  if (status === 'not_staff') return null
  return nameSchema.parse((await db.from('admins').select('display_name, email').eq('user_id', userId).single().throwOnError()).data).display_name
}

export const AccountProvider = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const client = useQueryClient()
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [recovery, setRecovery] = useState(inRecovery)
  const [refused, setRefused] = useState(false)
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

  const query = useQuery({ queryKey: ['staff', userId ?? ''], queryFn: () => readStaff(userId ?? ''), enabled: typeof userId === 'string' && !recovery })
  const notStaff = typeof userId === 'string' && !recovery && query.data === null

  const leave = useCallback((): void => {
    void db.auth.signOut({ scope: 'local' }).then(endRecovery)
  }, [])

  useEffect(() => {
    if (!notStaff) return
    setRefused(true)
    leave()
  }, [notStaff, leave])

  const { refetch } = query
  const value = useMemo((): Value => {
    const actions = { left, refused, clearRefused: () => { setRefused(false) }, retry: () => { void refetch() }, signOut: () => { setLeft(true); leave() }, passwordSaved: () => { endRecovery(); setRecovery(false) } }
    if (userId === undefined) return { state: 'loading', ...actions }
    if (userId === null) return { state: 'signed_out', ...actions }
    if (recovery) return { state: 'recovery', ...actions }
    if (query.data === null) return { state: 'loading', ...actions }
    if (query.data === undefined) return { state: query.isError && !query.isFetching ? 'failed' : 'loading', ...actions }
    return { state: 'staff', userId, name: query.data, ...actions }
  }, [left, refused, refetch, leave, userId, recovery, query.data, query.isError, query.isFetching])

  return <AccountContext value={value}>{children}</AccountContext>
}
