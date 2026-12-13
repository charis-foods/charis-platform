import { Filters, Segmented } from '@charis/shared/components/Layout'
import { useState, type ReactElement } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useOrders, usePlaces } from '../data'
import { DateInput, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { OrderTable } from '../queues/Queues'

const statuses: readonly (readonly [string, string])[] = [['', 'All'], ['awaiting_payment', 'Awaiting payment'], ['payment_under_review', 'Payment under review'], ['payment_needs_attention', 'Payment needs attention'], ['payment_confirmed', 'Payment confirmed'], ['ready_for_delivery', 'Ready for delivery'], ['delivered', 'Delivered / Done'], ['cancelled', 'Cancelled']]
const owing = [['', 'Anyone'], ['customer', 'The customer owes'], ['charis', 'Charis owes'], ['nobody', 'Nobody owes']] as const
const empty = { text: '', status: '', state: '', owes: '', from: '', to: '' }

export const Orders = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const shown = { text: search.get('q') ?? '', status: search.get('status') ?? '', state: search.get('state') ?? '', owes: search.get('owes') ?? '', from: search.get('from') ?? '', to: search.get('to') ?? '' }
  const [entries, setEntries] = useState(shown)
  const orders = useOrders(shown)
  const places = usePlaces()
  const set = (changes: Partial<typeof entries>): void => { setEntries((now) => ({ ...now, ...changes })) }
  const states = [...new Set(places.data?.map(({ state }) => state) ?? [])]
  const filtered = Object.values(shown).some((value) => value !== '')
  return (
    <Page title="Orders">
      <section className="work-panel" aria-label="Orders">
        <Segmented label="Status" value={shown.status} change={(status) => { set({ status }); setSearch(Object.fromEntries(Object.entries({ q: shown.text, status, state: shown.state, owes: shown.owes, from: shown.from, to: shown.to }).filter(([, value]) => value !== ''))) }} options={statuses} />
        <Filters dense onSubmit={() => { setSearch(Object.fromEntries(Object.entries({ q: entries.text.trim(), status: entries.status, state: entries.state, owes: entries.owes, from: entries.from, to: entries.to }).filter(([, value]) => value !== ''))) }}>
          <TextInput label="Dealer ref, invoice, order, business or payer" type="search" value={entries.text} change={(text) => { set({ text }) }} />
          <SelectInput label="State" size="s" options={[['', 'All states'], ...states.map((state) => [state, state] as const)]} value={entries.state} change={(state) => { set({ state }) }} />
          <SelectInput label="Who owes money" options={owing} value={entries.owes} change={(owes) => { set({ owes }) }} />
          <DateInput label="Placed from" value={entries.from} change={(from) => { set({ from }) }} />
          <DateInput label="Placed to" value={entries.to} change={(to) => { set({ to }) }} />
          <button type="submit" className="button button-secondary">Search</button>
          {filtered && <button type="button" className="button-link" onClick={() => { setEntries(empty); setSearch({}) }}>Clear</button>}
        </Filters>
        <Load query={orders}>
          {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <>
              <OrderTable orders={list} queue="attention" label="Orders" />
              <div className="table-foot"><span>{list.length === 1 ? '1 order' : `${String(list.length)} orders`}</span></div>
            </>
          )}
        </Load>
      </section>
    </Page>
  )
}
