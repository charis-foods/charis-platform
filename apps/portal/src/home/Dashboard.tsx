import { CopyButton } from '@charis/shared/components/CopyButton'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useOrders, useProfile } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import { groupOf, OrderCard } from '../orders/Orders'
import { Earnings } from './Earnings'

export const Dashboard = (): ReactElement => {
  const profile = useProfile()
  const orders = useOrders()
  return (
    <Page title="Dashboard">
      <Load query={profile}>
        {(p) => (
          <>
            <div className="title-row"><div><p className="muted">{p.business_name} · {p.city_lga}, {p.state}</p><h1>Welcome back, {p.contact_name}</h1></div><Link className="button button-large" to="/products">Start a new order</Link></div>
            <section className="home-reference"><h2>Your permanent dealer reference</h2><strong className="reference">{p.dealer_ref}</strong><p>Put this and the invoice number in the narration of every bank transfer. It never changes.</p><CopyButton label="Copy reference" value={p.dealer_ref} /></section>
          </>
        )}
      </Load>
      <Earnings />
      <div className="title-row"><h2>What needs doing</h2><Link to="/orders">See all orders</Link></div>
      <Load query={orders}>
        {(list) => {
          const rank = { action: 0, progress: 1, done: 2 }
          const shown = list.filter((o) => groupOf(o) !== 'done').sort((a, b) => rank[groupOf(a)] - rank[groupOf(b)])
          return shown.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="order-list" aria-label="Your orders">{shown.map((o) => <OrderCard key={o.id} order={o} />)}</ul>
        }}
      </Load>
    </Page>
  )
}
