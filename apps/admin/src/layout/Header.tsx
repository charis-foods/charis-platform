import logo from '@charis/shared/assets/CharisLogo.svg'
import { Navigation } from '@charis/shared/components/Navigation'
import type { ReactElement } from 'react'
import { BiLockAlt } from 'react-icons/bi'
import { Link } from 'react-router-dom'
import { useAccount } from '../auth/account'

const items = [
  { to: '/', label: 'Queues', className: 'bar-link' },
  { to: '/orders', label: 'Orders', className: 'bar-link' },
  { to: '/applications', label: 'Applications', className: 'bar-link' },
  { to: '/distributors', label: 'Distributors', className: 'bar-link' },
  { to: '/products', label: 'Products', className: 'bar-link' },
  { to: '/outlets', label: 'Outlets', className: 'bar-link' },
  { to: '/website-answers', label: 'Website answers', className: 'bar-link' },
  { to: '/help-answers', label: 'Help answers', className: 'bar-link' },
  { to: '/blog', label: 'Blog', className: 'bar-link' },
  { to: '/supermarkets/orders', label: 'Supermarkets', className: 'bar-link' },
  { to: '/records', label: 'Business records', className: 'bar-link' },
  { to: '/notifications', label: 'Notifications', className: 'bar-link' },
  { to: '/settings', label: 'Settings', className: 'bar-link' },
] as const

const brand = (
  <Link to="/" className="bar-brand">
    <span className="bar-tile"><img src={logo} alt="Charis Foods home" className="bar-logo" /></span>
    <span className="badge bar-badge">Staff admin</span>
  </Link>
)

export const Header = (): ReactElement => {
  const account = useAccount()
  const staff = account.state === 'staff'
  const action = account.state === 'signed_out' ? undefined : { label: 'Sign out', run: account.signOut }
  return (
    <header>
      <div className="staff-strip">
        <span className="strip-words"><BiLockAlt size={16} aria-hidden /><span>CHARIS STAFF AREA: distributors can't see this</span></span>
        {account.state !== 'signed_out' && <span className="strip-who">{staff && <span>Signed in as {account.name} · Admin</span>}<button type="button" className="strip-out" onClick={account.signOut}>Sign out</button></span>}
      </div>
      {staff
        ? <Navigation label="Admin" barClassName="bar" navClassName="bar-nav" brand={brand} items={items} action={action} />
        : <div className="bar">{brand}</div>}
    </header>
  )
}
