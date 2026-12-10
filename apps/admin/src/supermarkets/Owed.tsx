import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { SelectInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { phoneShown, useApprovedDistributors, useSmOrders, useSmOwed, useStates, type SmOwed } from './data'
import { OrderRow } from './Orders'
import { SmNav } from './SmNav'

const Unpaid = ({ account }: Readonly<{ account: SmOwed }>): ReactElement => {
  const orders = useSmOrders({ tab: 'unpaid', text: '', state: '', distributor: '', account: account.account_id })
  return <Load query={orders}>{(list) => <ul className="plain-list">{list.map((o) => <OrderRow key={o.id} order={o} />)}</ul>}</Load>
}

export const Owed = (): ReactElement => {
  const [state, setState] = useState('')
  const [distributor, setDistributor] = useState('')
  const owed = useSmOwed(state, distributor)
  const states = useStates()
  const distributors = useApprovedDistributors()
  return (
    <Page title="Who owes us">
      <SmNav />
      <Work>
        <Load query={owed}>{(rows) => <p><strong>{state === '' && distributor === '' ? 'Total owed by supermarkets' : 'Owed in this view'} {money(rows.reduce((sum, r) => sum + r.owed_kobo, 0))}</strong></p>}</Load>
        <div className="search">
          <SelectInput label="State" value={state} change={setState} options={[['', 'All states'], ...(states.data ?? []).map((s) => [s, s] as const)]} />
          <SelectInput label="Distributor" value={distributor} change={setDistributor} options={[['', 'All distributors'], ...(distributors.data ?? []).map((d) => [d.id, d.business_name] as const)]} />
        </div>
        <Load query={owed}>
          {(rows) => rows.length === 0 ? <p className="muted">No supermarket owes money on a delivered order.</p> : (
            <ul className="plain-list">
              {rows.map((r) => (
                <li key={r.account_id} className="credit">
                  <strong><Link to={`/supermarkets/accounts/${r.account_id}`}>{r.name}</Link></strong>
                  <span>Owes {money(r.owed_kobo)} · {r.unpaid_count} {r.unpaid_count === 1 ? 'invoice' : 'invoices'} · oldest unpaid delivery {shortDate(r.oldest_delivered_on)} · {r.days_since} {r.days_since === 1 ? 'day' : 'days'}</span>
                  <details className="action"><summary>Unpaid invoices · {phoneShown(r.phone_e164)}</summary><Unpaid account={r} /></details>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </Work>
    </Page>
  )
}
