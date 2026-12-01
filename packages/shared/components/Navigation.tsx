import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { BiMenu, BiX } from 'react-icons/bi'
import { NavLink, useLocation } from 'react-router-dom'

export type NavItem = Readonly<{ to: string; label: string; className: string; extra?: ReactNode }>
type Props = Readonly<{ label: string; barClassName: string; navClassName: string; brand: ReactNode; items: readonly NavItem[]; action?: Readonly<{ label: string; run: () => void }> | undefined }>

export const Navigation = ({ label, barClassName, navClassName, brand, items, action }: Props): ReactElement => {
  const { key } = useLocation()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === key
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      setOpenAt(null)
      button.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <>
      <div className={barClassName}>
        {brand}
        <nav className={navClassName} aria-label={label}>
          {items.map((item) => <NavLink key={item.to} to={item.to} className={item.className}>{item.label}{item.extra}</NavLink>)}
          {action !== undefined && <button type="button" className="button button-secondary" onClick={action.run}>{action.label}</button>}
        </nav>
        <button ref={button} type="button" className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => { setOpenAt(open ? null : key) }}>
          {open ? <BiX size={24} aria-hidden /> : <BiMenu size={24} aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id={menuId} className="menu" aria-label={`${label} menu`}>
          {items.map((item) => <NavLink key={item.to} to={item.to}>{item.label}{item.extra}</NavLink>)}
          {action !== undefined && <button type="button" onClick={() => { setOpenAt(null); action.run() }}>{action.label}</button>}
        </nav>
      )}
    </>
  )
}
