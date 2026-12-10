import { useCallback, useEffect, useRef, useState } from 'react'
import { cursorOf, type Cursor, type Page } from './api'

type State<T> = Readonly<{ kind: 'loading' | 'failed' | 'missing' }> | Readonly<{ kind: 'ready'; page: T; focusFrom: number | null }>

type Posts<T> = Readonly<{ state: State<T>; moreFailed: boolean; busy: boolean; loadMore: () => void; reload: () => void }>

export function usePosts<T extends Page>(load: (after: Cursor | null) => Promise<T | null>): Posts<T> {
  const [state, setState] = useState<State<T>>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [moreFailed, setMoreFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  useEffect(() => {
    const asked = ++generation.current
    setState({ kind: 'loading' })
    setMoreFailed(false)
    setBusy(false)
    load(null).then((page) => {
      if (asked === generation.current) setState(page === null ? { kind: 'missing' } : { kind: 'ready', page, focusFrom: null })
    }, () => { if (asked === generation.current) setState({ kind: 'failed' }) })
    return () => { generation.current += 1 }
  }, [load, attempt])
  const loadMore = useCallback(() => {
    if (state.kind !== 'ready' || busy) return
    const after = cursorOf(state.page.posts)
    if (after === null) return
    const asked = generation.current
    setBusy(true)
    load(after).then((page) => {
      if (asked !== generation.current) return
      setMoreFailed(page === null)
      if (page !== null) setState({ kind: 'ready', page: { ...state.page, posts: [...state.page.posts, ...page.posts], more: page.more }, focusFrom: page.posts.length > 0 ? state.page.posts.length : null })
    }, () => { if (asked === generation.current) setMoreFailed(true) }).finally(() => { if (asked === generation.current) setBusy(false) })
  }, [load, state, busy])
  return { state, moreFailed, busy, loadMore, reload: () => { setAttempt((n) => n + 1) } }
}
