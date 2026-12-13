import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import './supermarkets.css'

type Toggle = Readonly<{ shown: boolean; trigger: ReactElement; body: (children: ReactNode) => ReactElement; close: () => void }>

export const useToggle = (title: string, label?: string, onToggle?: (open: boolean) => void): Toggle => {
  const [shown, setShown] = useState(false)
  const id = useId()
  const opener = useRef<HTMLButtonElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) return
    if (shown) head.current?.focus()
    else opener.current?.focus()
  }, [shown])
  const set = (next: boolean): void => { moved.current = true; setShown(next); onToggle?.(next) }
  const trigger = <button ref={opener} type="button" className="button-link" aria-expanded={shown} aria-controls={id} aria-label={label} onClick={() => { set(!shown) }}>{title}</button>
  const body = (children: ReactNode): ReactElement => (
    <section id={id} className="sm-action-panel" hidden={!shown}>
      <div className="panel-head">
        <h3 id={`${id}-title`} ref={head} tabIndex={-1}>{title}</h3>
        <button type="button" className="button-link" onClick={() => { set(false) }}>Close</button>
      </div>
      <div className="form">{children}</div>
    </section>
  )
  return { shown, trigger, body, close: () => { set(false) } }
}

type PanelProps = Readonly<{ title: string; open?: boolean; label?: string; onToggle?: (open: boolean) => void; children: ReactNode }>

export const Panel = ({ title, open = false, label, onToggle, children }: PanelProps): ReactElement => {
  const toggle = useToggle(title, label, onToggle)
  if (open) return <section className="sm-action-panel next-step"><h3>Next step: {title}</h3><div className="form">{children}</div></section>
  return <div className="sm-action">{toggle.trigger}{toggle.body(children)}</div>
}

export const Actions = ({ label, children }: Readonly<{ label: string; children: ReactNode }>): ReactElement => <div className="sm-actions" data-label={label}>{children}</div>
