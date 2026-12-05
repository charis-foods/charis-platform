import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { kobo } from '../ui/check'
import { MoneyInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { send, useSmPrices, type SmPrice } from './data'
import { fieldError, useRun } from './run'
import { SmNav } from './SmNav'

const PriceRow = ({ price: p }: Readonly<{ price: SmPrice }>): ReactElement => {
  const [value, setValue] = useState(p.sm_kobo === null ? '' : String(p.sm_kobo / 100))
  const run = useRun('Price saved.')
  const typed = kobo(value)
  const margin = typed === null || p.dist_kobo === null ? null : typed - p.dist_kobo
  return (
    <li className="credit">
      <strong>{p.product}, {p.label}</strong>
      <span>Distributor price {p.dist_kobo === null ? '—' : money(p.dist_kobo)}</span>
      <MoneyInput label={`Supermarket price: ${p.product}, ${p.label}`} value={value} change={setValue} error={fieldError(run.errors, 'price_kobo')} />
      {margin !== null && <span>Margin {money(margin)}{margin <= 0 ? ' ⚠ Distributors earn nothing on this product.' : ''}</span>}
      {run.panel}
      <button type="button" className="button button-secondary" disabled={run.busy || typed === null}
        onClick={() => { if (typed !== null) run.go(() => send('set_sm_price', { variant_id: p.id, price_kobo: typed, expected_version: p.sm_version })) }}>Save price</button>
    </li>
  )
}

export const Prices = (): ReactElement => {
  const prices = useSmPrices()
  return (
    <Page title="Supermarket prices">
      <SmNav />
      <Work>
        <p className="muted">The same price applies to every supermarket. A change affects new orders only.</p>
        <Load query={prices}>{(list) => <ul className="plain-list">{list.map((p) => <PriceRow key={p.id} price={p} />)}</ul>}</Load>
      </Work>
    </Page>
  )
}
