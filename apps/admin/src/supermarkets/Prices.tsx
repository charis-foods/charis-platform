import { money } from '@charis/shared/lib/money'
import { useState, type ReactElement } from 'react'
import { kobo } from '../ui/check'
import { MoneyInput } from '../ui/Inputs'
import { send, useSmPrices } from './data'
import { fieldError, useRun } from './run'

export const SupermarketPrice = ({ variantId, label, distKobo }: Readonly<{ variantId: string; label: string; distKobo: number | null }>): ReactElement => {
  const prices = useSmPrices()
  const saved = (prices.data ?? []).find((p) => p.id === variantId)
  const [value, setValue] = useState<string | null>(null)
  const shown = value ?? (saved?.sm_kobo === null || saved === undefined ? '' : String(saved.sm_kobo / 100))
  const run = useRun('Supermarket price saved.')
  const typed = kobo(shown)
  const margin = typed === null ? null : distKobo === null ? 0 : typed - distKobo
  return (
    <div className="stack">
      <MoneyInput label={`Supermarket price for ${label} (₦)`} value={shown} change={setValue} error={fieldError(run.errors, 'price_kobo')} help={saved?.sm_kobo === null || saved === undefined ? 'No supermarket price yet. A product with none cannot go on a supermarket order.' : `Now ${money(saved.sm_kobo)}. The same price applies to every supermarket; a change affects new orders only.`} />
      {margin !== null && <span>Margin {money(margin)}{margin <= 0 ? ` ⚠ Distributors earn nothing on this product${distKobo === null ? ' (it has no distributor price)' : ''}.` : ''}</span>}
      {run.panel}
      <button type="button" className="button button-secondary button-start" disabled={run.busy || typed === null}
        onClick={() => { if (typed !== null) run.go(() => send('set_sm_price', { variant_id: variantId, price_kobo: typed, expected_version: saved?.sm_version ?? null }), () => { setValue(null) }) }}>Save supermarket price for {label}</button>
    </div>
  )
}
