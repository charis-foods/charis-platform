import { Filters, RowActions } from '@charis/shared/components/Layout'
import { shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { SelectInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { phoneShown, useApprovedDistributors, useSmOrders, useSmOwed, useStates, type SmOwed } from './data'
import { OrderTable } from './Orders'
import { useToggle } from './Panel'
import { SmNav } from './SmNav'

const Unpaid = ({ account }: Readonly<{ account: SmOwed }>): ReactElement => {
  const orders = useSmOrders({ tab: 'unpaid', text: '', state: '', distributor: '', account: account.account_id })
  return <Load query={orders}>{(list) => <OrderTable orders={list} label={`Unpaid invoices for ${account.name}`} />}</Load>
}

const OwedRow = ({ r }: Readonly<{ r: SmOwed }>): ReactElement => {
  const toggle = useToggle('Unpaid invoices', `Unpaid invoices for ${r.name}`)
  const days = `${String(r.days_since)} ${r.days_since === 1 ? 'day' : 'days'}`
  const invoices = `${String(r.unpaid_count)} ${r.unpaid_count === 1 ? 'invoice' : 'invoices'}`
  return (
    <>
      <tr>
        <td className="card-name">
          <Link className="name" to={`/supermarkets/accounts/${r.account_id}`}>{r.name}</Link>
          <span className="second-line card-hide">{r.phone_e164 === null ? r.account_ref : `${r.account_ref} · ${phoneShown(r.phone_e164)}`}</span>
          <span className="card-line">Owes {money(r.owed_kobo)} · {invoices} · oldest {shortDate(r.oldest_delivered_on)}, {days}</span>
        </td>
        <td>{r.state}</td>
        <td className="num">{r.unpaid_count}</td>
        <td className="nowrap">{shortDate(r.oldest_delivered_on)}<span className="second-line">{days} ago</span></td>
        <td className="num">{money(r.owed_kobo)}</td>
        <RowActions>{toggle.trigger}</RowActions>
      </tr>
      <tr className="row-form" hidden={!toggle.shown}><td colSpan={6}>{toggle.body(toggle.shown ? <Unpaid account={r} /> : null)}</td></tr>
    </>
  )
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
      <section className="work-panel" aria-label="Supermarkets that owe money">
        <Load query={owed}>{(rows) => <dl className="totals"><div><dt>{state === '' && distributor === '' ? 'Total owed by supermarkets' : 'Owed in this view'}</dt><dd>{money(rows.reduce((sum, r) => sum + r.owed_kobo, 0))}</dd></div></dl>}</Load>
        <Filters>
          <SelectInput label="State" value={state} change={setState} options={[['', 'All states'], ...(states.data ?? []).map((s) => [s, s] as const)]} />
          <SelectInput label="Distributor" value={distributor} change={setDistributor} options={[['', 'All distributors'], ...(distributors.data ?? []).map((d) => [d.id, d.business_name] as const)]} />
        </Filters>
        <Load query={owed}>
          {(rows) => rows.length === 0 ? <p className="muted">No supermarket owes money on a delivered order.</p> : (
            <div className="table-scroll table-scope">
              <table className="table table-cards table-wide">
                <caption className="visually-hidden">Supermarkets that owe money</caption>
                <thead><tr><th scope="col">Supermarket</th><th scope="col">State</th><th scope="col" className="num">Unpaid invoices</th><th scope="col">Oldest unpaid delivery</th><th scope="col" className="num">Owes</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>{rows.map((r) => <OwedRow key={r.account_id} r={r} />)}</tbody>
              </table>
              <div className="table-foot"><span>{rows.length === 1 ? '1 supermarket owes' : `${String(rows.length)} supermarkets owe`} {money(rows.reduce((sum, r) => sum + r.owed_kobo, 0))} on delivered orders</span></div>
            </div>
          )}
        </Load>
      </section>
    </Page>
  )
}
