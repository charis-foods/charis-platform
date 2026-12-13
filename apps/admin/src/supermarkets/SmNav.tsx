import type { ReactElement } from 'react'
import { NavLink } from 'react-router-dom'
import './supermarkets.css'

const links = [
  ['/supermarkets/orders', 'Orders'], ['/supermarkets/accounts', 'Accounts'], ['/supermarkets/owed', 'Who owes us'],
  ['/supermarkets/payouts', 'Distributor payouts'],
] as const

export const SmNav = (): ReactElement => (
  <nav className="tabs sm-nav" aria-label="Supermarkets">
    {links.map(([to, words]) => <NavLink key={to} to={to} className="chip" end={false}>{words}</NavLink>)}
  </nav>
)
