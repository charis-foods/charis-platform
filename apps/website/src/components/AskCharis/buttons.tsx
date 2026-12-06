import type { ReactElement, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { portalRegister, portalSignIn } from '../../distributorSignUp'

const labels: Readonly<Record<string, string>> = {
  become_distributor: 'Become a distributor',
  distributor_sign_in: 'Distributor sign in',
  contact: 'Contact us',
  contact_supermarket: 'Contact us about stocking Charis',
  where_to_buy: 'Where To Buy',
  distributors_page: 'For distributors',
  supermarkets_page: 'For supermarkets',
}

const hiddenOn: Readonly<Record<string, string>> = {
  contact: '/contact',
  where_to_buy: '/where',
  distributors_page: '/distributors',
  supermarkets_page: '/supermarkets',
}

export type Target = Readonly<{ key: string; label: string; href: string; external: boolean }>

export const target = (key: string, path: string): Target | null => {
  const label = labels[key]
  if (label === undefined || hiddenOn[key] === path) return null
  switch (key) {
    case 'become_distributor': return path === '/distributors' ? { key, label, href: portalRegister, external: true } : { key, label, href: '/distributors', external: false }
    case 'distributor_sign_in': return { key, label, href: portalSignIn, external: true }
    case 'contact': return { key, label, href: '/contact', external: false }
    case 'contact_supermarket': return { key, label, href: '/contact?type=supermarket', external: false }
    case 'where_to_buy': return { key, label, href: '/where', external: false }
    case 'distributors_page': return { key, label, href: '/distributors', external: false }
    case 'supermarkets_page': return { key, label, href: '/supermarkets', external: false }
    default: return null
  }
}

type PillProps = Readonly<{ href: string; external?: boolean; onFollow?: (() => void) | undefined; children: ReactNode }>

export const PillLink = ({ href, external = false, onFollow, children }: PillProps): ReactElement => {
  const inside = <><span className="askCharis__pillDot" aria-hidden="true">→</span><span>{children}</span></>
  return external
    ? <a className="askCharis__pill" href={href}>{inside}</a>
    : <Link className="askCharis__pill" to={href} onClick={onFollow}>{inside}</Link>
}

export const Buttons = ({ keys, path, onFollow }: Readonly<{ keys: readonly string[]; path: string; onFollow?: (() => void) | undefined }>): ReactElement | null => {
  const shown = keys.map((k) => target(k, path)).filter((t): t is Target => t !== null)
  if (shown.length === 0) return null
  return <div className="askCharis__pills">{shown.map((t) => <PillLink key={t.key} href={t.href} external={t.external} onFollow={onFollow}>{t.label}</PillLink>)}</div>
}

export const products = [
  { label: 'Premium Date Fruit Syrup', to: '/product/syrup' },
  { label: 'Multi Grain Cereal', to: '/product/grain' },
  { label: 'Multi Grain Whole Meal', to: '/product/meal' },
  { label: 'Oats Cereal Mix', to: '/product/oats' },
  { label: 'Dates Seed Tea', to: '/product/date' },
] as const
