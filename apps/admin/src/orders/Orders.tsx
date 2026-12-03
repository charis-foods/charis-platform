import { useState, type ReactElement, type SubmitEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useOrders, usePlaces } from '../data'
import { DateInput, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { QueueRow } from '../queues/Queues'

const statuses = [['', 'All'], ['awaiting_payment', 'Awaiting payment'], ['payment_under_review', 'Payment under review'], ['payment_needs_attention', 'Payment needs attention'], ['payment_confirmed', 'Payment confirmed'], ['ready_for_delivery', 'Ready for delivery'], ['delivered', 'Delivered / Done'], ['cancelled', 'Cancelled']] as const
const owing = [['', 'Anyone'], ['customer', 'The customer owes'], ['charis', 'Charis owes'], ['nobody', 'Nobody owes']] as const

export const Orders = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const shown = { text: search.get('q') ?? '', status: search.get('status') ?? '', state: search.get('state') ?? '', owes: search.get('owes') ?? '', from: search.get('from') ?? '', to: search.get('to') ?? '' }
  const [entries, setEntries] = useState(shown)
  const orders = useOrders(shown)
  const places = usePlaces()
  const set = (changes: Partial<typeof entries>): void => { setEntries((now) => ({ ...now, ...changes })) }
  const states = [...new Set(places.data?.map(({ state }) => state) ?? [])]
  return (
    <Page title="Orders">
      <Work>
        <form className="search" role="search" onSubmit={(event: SubmitEvent) => { event.preventDefault(); setSearch(Object.fromEntries(Object.entries({ q: entries.text.trim(), status: entries.status, state: entries.state, owes: entries.owes, from: entries.from, to: entries.to }).filter(([, value]) => value !== ''))) }}>
          <TextInput label="Dealer ref, invoice, order, business or payer" type="search" value={entries.text} change={(text) => { set({ text }) }} />
          <SelectInput label="Status" options={statuses} value={entries.status} change={(status) => { set({ status }) }} />
          <SelectInput label="State" options={[['', 'All states'], ...states.map((state) => [state, state] as const)]} value={entries.state} change={(state) => { set({ state }) }} />
          <SelectInput label="Who owes money" options={owing} value={entries.owes} change={(owes) => { set({ owes }) }} />
          <DateInput label="Placed from" value={entries.from} change={(from) => { set({ from }) }} />
          <DateInput label="Placed to" value={entries.to} change={(to) => { set({ to }) }} />
          <button type="submit" className="button button-secondary">Search</button>
        </form>
        <Load query={orders}>{(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : <ul className="plain-list">{list.map((o) => <QueueRow key={o.id} order={o} queue="attention" />)}</ul>}</Load>
      </Work>
    </Page>
  )
}
