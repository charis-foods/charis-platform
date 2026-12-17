import { actedSchema, call } from '@charis/shared/lib/call'
import { money, parseNaira } from '@charis/shared/lib/money'
import { unitWords } from '@charis/shared/lib/status'
import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { FiAlertTriangle } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { useProducts, type Product } from '../data'
import { send, useSmPrices, type SmPrice } from '../supermarkets/data'
import { fieldError, useRun } from '../supermarkets/run'
import { kobo, say } from '../ui/check'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Panel } from './Panel'
import { useAction } from '../ui/useAction'

import { naira, reloaded } from './form'

type Variant = Product['product_variants'][number]

type FieldProps = Readonly<{ label: string; value: string; change: (value: string) => void; error: string | undefined; help: string; save: () => void; saveWords: string; busy: boolean; ready: boolean; notice: ReactElement | null }>

const PriceField = ({ label, value, change, error, help, save, saveWords, busy, ready, notice }: FieldProps): ReactElement => {
  const id = useId()
  return (
    <div className="field price-field">
      <input id={id} className="num" aria-label={label} inputMode="decimal" autoComplete="off" value={value} aria-invalid={error === undefined ? undefined : true} aria-describedby={`${id}-help${error === undefined ? '' : ` ${id}-error`}`} onChange={(event) => { change(event.target.value) }} />
      <span id={`${id}-help`} className="field-help">{help}</span>
      {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
      <button type="button" className="button-link" disabled={busy || !ready} onClick={save}>Save<span className="visually-hidden"> {saveWords}</span></button>
      {notice}
    </div>
  )
}

const typedChange = (typed: string | null): number | 'bad' | null => {
  if (typed === null) return null
  return kobo(typed) ?? 'bad'
}

const PriceRow = ({ product, hidden, variant, sm }: Readonly<{ product: string; hidden: boolean; variant: Variant; sm: SmPrice | undefined }>): ReactElement => {
  const name = `${product}, ${variant.label}`
  const savedDist = variant.variant_prices?.price_kobo ?? null
  const [distTyped, setDistTyped] = useState<string | null>(null)
  const [distVersion, setDistVersion] = useState<number | null>(null)
  const distShown = distTyped ?? naira(savedDist)
  const changeDist = (value: string): void => {
    if (distTyped === null) setDistVersion(variant.variant_prices?.version ?? null)
    setDistTyped(value)
  }
  const distAction = useAction(() => { setDistTyped(null) })
  const { show } = useNotice()
  const handledDist = useRef<unknown>(null)
  useEffect(() => {
    if (distAction.result?.result === 'stale' && handledDist.current !== distAction.result) {
      handledDist.current = distAction.result
      setDistTyped(null)
      show({ look: 'waiting', words: reloaded })
    }
  }, [distAction.result, show])
  const saveDist = (): void => {
    const value = parseNaira(distShown)
    if (value === null || value === 0) { distAction.setErrors({ price_kobo: 'invalid' }); return }
    const expected = distTyped === null ? variant.variant_prices?.version ?? null : distVersion
    distAction.run((client) => call(client, actedSchema, 'update_price', { variant_id: variant.id, price_kobo: value, expected_version: expected }))
  }
  const savedSm = sm?.sm_kobo ?? null
  const [smTyped, setSmTyped] = useState<string | null>(null)
  const [smVersion, setSmVersion] = useState<number | null>(null)
  const smShown = smTyped ?? (savedSm === null ? '' : String(savedSm / 100))
  const changeSm = (value: string): void => {
    if (smTyped === null) setSmVersion(sm?.sm_version ?? null)
    setSmTyped(value)
  }
  const run = useRun('Supermarket price saved.')
  const handledSm = useRef<unknown>(null)
  useEffect(() => {
    if (run.reply?.result === 'stale' && handledSm.current !== run.reply) {
      handledSm.current = run.reply
      setSmTyped(null)
      show({ look: 'waiting', words: reloaded })
    }
  }, [run.reply, show])
  const smKobo = kobo(smShown)
  const saveSm = (): void => {
    if (smKobo === null) return
    const expected = smTyped === null ? sm?.sm_version ?? null : smVersion
    run.go(() => send('set_sm_price', { variant_id: variant.id, price_kobo: smKobo, expected_version: expected }), () => { setSmTyped(null) })
  }
  const margin = savedSm === null || savedDist === null ? null : savedSm - savedDist
  const warn = savedSm !== null && (margin === null || margin <= 0)
  const distNext = typedChange(distTyped)
  const smNext = typedChange(smTyped)
  const changed = (distNext !== null && distNext !== 'bad' && distNext !== savedDist) || (smNext !== null && smNext !== 'bad' && smNext !== savedSm)
  const nextDist = distNext === null ? savedDist : distNext
  const nextSm = smNext === null ? savedSm : smNext
  const after = !changed || nextDist === 'bad' || nextSm === 'bad' || nextDist === null || nextSm === null ? null : Math.max(0, nextSm - nextDist)
  return (
    <tr>
      <th scope="row">{name}{hidden ? <span className="muted"> (hidden)</span> : null}</th>
      <td data-label="Sold per">{variant.ordering_unit === null || variant.units_per_ordering_unit === null ? 'Not set' : unitWords(variant.ordering_unit, variant.units_per_ordering_unit)}</td>
      <td data-label="Distributor price (₦)">
        <PriceField label={`Distributor price for ${name} (₦)`} value={distShown} change={changeDist} error={say(distAction.errors, 'price_kobo', 'Enter the price in naira')}
          help={variant.variant_prices === null ? 'Not set yet.' : `Now ${money(variant.variant_prices.price_kobo)}.`} save={saveDist} saveWords={`distributor price for ${name}`} busy={distAction.busy} ready notice={distAction.notice} />
      </td>
      <td data-label="Supermarket price (₦)">
        <PriceField label={`Supermarket price for ${name} (₦)`} value={smShown} change={changeSm} error={fieldError(run.errors, 'price_kobo')}
          help={savedSm === null ? 'Not set yet. It cannot go on a supermarket order.' : `Now ${money(savedSm)}.`} save={saveSm} saveWords={`supermarket price for ${name}`} busy={run.busy} ready={smKobo !== null} notice={run.reply?.result === 'stale' ? null : run.panel} />
      </td>
      <td data-label="Margin">
        <div className="stack price-margin">
          <span>{margin === null ? 'None' : money(Math.max(0, margin))}</span>
          {warn && <span className="field-error price-warning"><FiAlertTriangle aria-hidden="true" /><span>Distributors earn nothing on this product{savedDist === null ? ' (it has no distributor price)' : ''}.</span></span>}
          {after !== null && <span className="field-help">After you save: {money(after)}{after === 0 ? ' (distributors would earn nothing)' : ''}</span>}
        </div>
      </td>
    </tr>
  )
}

export const Prices = (): ReactElement => {
  const products = useProducts()
  const smPrices = useSmPrices()
  return (
    <Panel title="Prices">
      <p className="muted">Each product size has two prices: what a distributor pays, and what a supermarket pays. Type the price in naira and press its Save button.</p>
      <p className="muted">Prices are per ordering unit. The same supermarket price applies to every supermarket. A change applies to new orders only; orders already entered keep their prices.</p>
      <p className="muted">Margin is the supermarket price less the distributor price. A linked distributor earns it on each unit, less their part of the delivery charge. Every price change is kept in the <Link to="/settings/history">change history</Link>.</p>
      <Load query={products}>
        {(list) => (
          <Load query={smPrices}>
            {(sm) => list.every((p) => p.product_variants.length === 0) ? <p className="muted">No product sizes yet. Add them in <Link to="/settings/products">Products</Link>.</p> : (
              <div className="table-box" tabIndex={0} role="region" aria-label="Prices table">
                <table className="table price-table">
                  <thead><tr><th scope="col">Product and size</th><th scope="col">Sold per</th><th scope="col">Distributor price (₦)</th><th scope="col">Supermarket price (₦)</th><th scope="col">Margin</th></tr></thead>
                  <tbody>
                    {list.flatMap((p) => [...p.product_variants].sort((a, b) => a.label.localeCompare(b.label)).map((v) => <PriceRow key={v.id} product={p.name} hidden={!p.active} variant={v} sm={sm.find((s) => s.id === v.id)} />))}
                  </tbody>
                </table>
              </div>
            )}
          </Load>
        )}
      </Load>
    </Panel>
  )
}
