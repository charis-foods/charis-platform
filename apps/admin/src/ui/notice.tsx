import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { type PanelLook } from '@charis/shared/lib/status'

export type Notice = Readonly<{ look: PanelLook; words: string }>
type Value = Readonly<{ notice: Notice | null; show: (notice: Notice | null) => void }>

const NoticeContext = createContext<Value>({ notice: null, show: () => undefined })

export const NoticeProvider = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const { pathname } = useLocation()
  const [held, setHeld] = useState<Readonly<{ notice: Notice; at: string }> | null>(null)
  const show = useCallback((notice: Notice | null): void => { setHeld(notice === null ? null : { notice, at: pathname }) }, [pathname])
  const notice = held !== null && held.at === pathname ? held.notice : null
  const value = useMemo(() => ({ notice, show }), [notice, show])
  return <NoticeContext value={value}>{children}</NoticeContext>
}

export const useNotice = (): Value => use(NoticeContext)

export const PageNotice = (): ReactElement | null => {
  const { notice } = useNotice()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (notice !== null) box.current?.scrollIntoView({ block: 'nearest' }) }, [notice])
  return notice === null ? null : <div ref={box} className={`panel panel-${notice.look}`} role="status">{notice.words}</div>
}
