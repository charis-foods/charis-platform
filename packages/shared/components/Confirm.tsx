import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'

type Props = Readonly<{
  action: string
  confirm: string
  cancel?: string
  destructive?: boolean
  bottomCta?: boolean
  openerClass?: string
  busy: boolean
  disabled?: boolean
  check: () => boolean
  run: () => void
  refuse?: () => boolean
  onOpen?: (open: boolean) => void
  children: ReactNode
}>

export const Confirm = ({ action, confirm, cancel = 'Go back', destructive = false, bottomCta = false, openerClass, busy, disabled = false, check, run, refuse, onOpen, children }: Props): ReactElement => {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const returning = useRef(false)
  const change = (next: boolean): void => {
    returning.current = !next
    setOpen(next)
    onOpen?.(next)
  }
  useEffect(() => {
    if (open) panel.current?.focus()
    else if (returning.current) opener.current?.focus()
  }, [open])
  const look = openerClass ?? (destructive ? 'button button-destructive button-start' : 'button button-start')
  if (!open) return <button ref={opener} type="button" className={look} data-bottom-cta={bottomCta ? '' : undefined} disabled={disabled} onClick={() => { if (check()) change(true) }}>{action}</button>
  return (
    <div ref={panel} className="confirm" role="group" aria-label={`Confirm: ${action}`} tabIndex={-1} onKeyDown={(event) => { if (event.key === 'Escape') change(false) }}>
      {children}
      <div className="actions">
        <button type="button" className={destructive ? 'button button-destructive' : 'button'} disabled={busy} onClick={() => { if (refuse?.() === true) return; run(); change(false) }}>{confirm}</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => { change(false) }}>{cancel}</button>
      </div>
    </div>
  )
}
