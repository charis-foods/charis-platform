import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useBlocker } from 'react-router-dom'

export type Leave = Readonly<{ allow: () => void; ask: (then: () => void) => void; prompt: ReactElement | null }>

export const useLeave = (dirty: boolean): Leave => {
  const allowed = useRef(false)
  const changed = useRef(dirty)
  changed.current = dirty
  const [waiting, setWaiting] = useState<(() => void) | null>(null)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => !allowed.current && changed.current && currentLocation.pathname !== nextLocation.pathname)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      if (allowed.current || !changed.current) return
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => { window.removeEventListener('beforeunload', warn) }
  }, [])
  const blocked = blocker.state === 'blocked' || waiting !== null
  useEffect(() => { if (blocked) box.current?.focus() }, [blocked])
  const stay = (): void => {
    if (blocker.state === 'blocked') blocker.reset()
    setWaiting(null)
  }
  const go = (): void => {
    if (blocker.state === 'blocked') { blocker.proceed(); return }
    allowed.current = true
    const then = waiting
    setWaiting(null)
    then?.()
  }
  const prompt = blocked ? (
    <div ref={box} className="confirm blog-leave" role="alertdialog" aria-label="Leave without saving?" tabIndex={-1} onKeyDown={(event) => { if (event.key === 'Escape') stay() }}>
      <p>Leave without saving? Your changes will be lost.</p>
      <div className="actions">
        <button type="button" className="button" onClick={stay}>Stay</button>
        <button type="button" className="button button-destructive" onClick={go}>Leave</button>
      </div>
    </div>
  ) : null
  return {
    allow: () => { allowed.current = true },
    ask: (then) => {
      if (!changed.current) { allowed.current = true; then(); return }
      setWaiting(() => then)
    },
    prompt,
  }
}
