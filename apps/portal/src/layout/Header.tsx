import logo from '@charis/shared/assets/CharisLogo.svg'
import { Navigation, type NavItem } from '@charis/shared/components/Navigation'
import { useEffect, useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { useQuote } from '../data/data'
import { useLinked } from '../supermarkets/data'

const website = [
  { label: 'Home', href: 'https://foodsfromcharis.com/' },
  { label: 'Our Products', href: 'https://foodsfromcharis.com/#products' },
  { label: 'About Us', href: 'https://foodsfromcharis.com/about' },
  { label: 'Where To Buy', href: 'https://foodsfromcharis.com/where' },
] as const

const signedOut = [
  { to: '/sign-in', label: 'Sign in', className: 'header-link' },
  { to: '/register', label: 'Become a distributor', className: 'button' },
] as const

const brand = (
  <Link to="/" className="header-brand">
    <img src={logo} alt="Charis Foods home" className="header-logo" />
    <span className="badge header-badge">Distributor portal</span>
  </Link>
)

const link = (to: string, label: string): NavItem => ({ to, label, className: 'header-link' })
const pending: readonly NavItem[] = [link('/', 'Dashboard'), link('/products', 'Products'), link('/profile', 'Profile')]
const approved: readonly NavItem[] = [link('/', 'Dashboard'), link('/products', 'Products'), link('/orders', 'Orders'), link('/profile', 'Profile')]

const CartCount = (): ReactElement | null => {
  const quote = useQuote()
  const count = quote.data?.lines.length ?? 0
  return count === 0 ? null : <span className="cart-count">{count}</span>
}

const useWaited = (active: boolean, ms: number): boolean => {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => { setDone(true) }, ms)
    return () => { clearTimeout(timer); setDone(false) }
  }, [active, ms])
  return active && done
}

export const Header = (): ReactElement => {
  const account = useAccount()
  const slow = useWaited(account.state === 'loading', 1000)
  const isApproved = account.state === 'member' && account.account.status === 'approved'
  const linked = useLinked(isApproved).data === true
  const own = isApproved ? (linked ? [...approved.slice(0, 3), link('/supermarkets', 'My supermarkets'), link('/supermarkets/payouts', 'Payouts'), ...approved.slice(3)] : approved) : pending
  const items = account.state === 'signed_out' ? signedOut : account.state === 'member' && (account.account.status === 'pending' || account.account.status === 'approved') ? [...own, { to: '/cart', label: 'Cart', className: 'button', extra: <CartCount /> }] : []
  const action = account.state === 'signed_out' || items.length > 0 || (account.state === 'loading' && !slow) ? undefined : { label: 'Sign out', run: () => { void account.signOut() } }
  return (
    <header className="header">
      <div className="strip">
        <span className="strip-site">foodsfromcharis.com</span>
        <nav className="strip-links" aria-label="Charis website">
          {website.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
      </div>
      <Navigation label="Account" barClassName="header-bar" navClassName="header-nav" brand={brand} items={items} action={action} />
    </header>
  )
}
