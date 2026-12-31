import { NotAllowed, Refused, call } from '@charis/shared/lib/call'
import { money, parseNaira } from '@charis/shared/lib/money'
import { noConnection } from '@charis/shared/auth/messages'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { db } from '../auth/client'
import { AreaInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Work } from '../ui/Page'
import { kindWords, packWords, useCatalogue, useOwnPrices, type Kind, type Own, type Product, type Size } from './data'
import './products.css'

// Part P, PR 3 (PRD FR-76, FR-78.3, FR-80; DESIGN §P3, §P3a, §P5): a customer's Prices tab. One Save for the tab.

export type Owner =
  | Readonly<{ type: 'distributor'; id: string; name: string }>
  | Readonly<{ type: 'account'; id: string; name: string; headOffice: boolean; shops: number; ownShops: Readonly<{ shops: number; sizes: number }>; linked: Readonly<{ id: string; name: string }> | null }>
  | Readonly<{ type: 'shop'; id: string; name: string; account: Readonly<{ id: string; name: string }>; linked: Readonly<{ id: string; name: string }> | null }>

const kindsOf = (owner: Owner): readonly Kind[] => (owner.type === 'distributor' ? ['wholesale', 'middleman'] : ['supermarket'])
const priceError = 'Enter a price above ₦0, in naira and kobo.'

const ownerMatch = (owner: Owner, o: Own): boolean =>
  owner.type === 'distributor' ? o.distributor_id === owner.id : owner.type === 'account' ? o.sm_account_id === owner.id : o.outlet_id === owner.id

const baseList = (s: Size, kind: Kind): number | null => (kind === 'wholesale' ? s.variant_prices : kind === 'middleman' ? s.variant_mm_prices : s.variant_sm_prices)?.price_kobo ?? null

type Line = Readonly<{ product: Product; size: Size }>
type Cell = Readonly<{ own: boolean; typed: string }>
type Key = `${string}:${Kind}`
const keyOf = (variant: string, kind: Kind): Key => `${variant}:${kind}`

const priceOf = (text: string): number | null | 'bad' => {
  if (text.trim() === '') return null
  const value = parseNaira(text)
  return value === null || value === 0 || value >= 100000000000 ? 'bad' : value
}

type Change = Readonly<{ key: Key; line: Line; kind: Kind; now: number | null; next: number | null; version: number | null }>

const replySchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('done') }),
  z.object({ result: z.literal('stale'), index: z.number() }),
])

const scopeFields = (owner: Owner): Readonly<Record<string, string>> =>
  owner.type === 'distributor' ? { distributor_id: owner.id } : owner.type === 'account' ? { sm_account_id: owner.id } : { outlet_id: owner.id }

/** A first set of own prices picked before the customer is saved (PRD AC-77.2, AC-78.1): no Save of its own. */
export type Picked = Readonly<{ variant_id: string; kind: Kind; price_kobo: number }>
export type Collect = Readonly<{ change: (picked: readonly Picked[], bad: number) => void; marked: boolean; refused: readonly Readonly<{ variant_id: string; kind: Kind }>[] }>

export const CustomerPrices = ({ owner, collect }: Readonly<{ owner: Owner; collect?: Collect }>): ReactElement => {
  const products = useCatalogue()
  const own = useOwnPrices()
  return (
    <Load query={products}>
      {(list) => (
        <Load query={own}>
          {(prices) => {
            const mine = prices.filter((o) => ownerMatch(owner, o))
            const head = owner.type === 'shop' ? prices.filter((o) => o.sm_account_id === owner.account.id) : []
            const middle = owner.type === 'distributor' || owner.linked === null ? [] : prices.filter((o) => o.kind === 'middleman' && o.distributor_id === owner.linked?.id)
            const key = mine.map((o) => `${o.id}.${String(o.price_kobo)}`).join('|') + list.map((p) => p.product_variants.map((s) => `${s.id}.${String(s.version)}`).join(',')).join('|')
            return <PricesForm key={key} owner={owner} products={list} mine={collect === undefined ? mine : []} head={head} middle={middle} collect={collect} />
          }}
        </Load>
      )}
    </Load>
  )
}

const PricesForm = ({ owner, products, mine, head, middle, collect }: Readonly<{ owner: Owner; products: readonly Product[]; mine: readonly Own[]; head: readonly Own[]; middle: readonly Own[]; collect: Collect | undefined }>): ReactElement => {
  const client = useQueryClient()
  const { show } = useNotice()
  const kinds = kindsOf(owner)
  const saved = (variant: string, kind: Kind): Own | undefined => mine.find((o) => o.variant_id === variant && o.kind === kind)
  const lines: readonly Line[] = products.flatMap((product) => [...product.product_variants].sort((a, b) => a.label.localeCompare(b.label))
    .filter((size) => size.available || kinds.some((k) => saved(size.id, k) !== undefined)).map((size) => ({ product, size })))
  const [cells, setCells] = useState<Readonly<Record<Key, Cell>>>(() => Object.fromEntries(lines.flatMap((l) => kinds.map((k) => {
    const o = saved(l.size.id, k)
    return [keyOf(l.size.id, k), { own: o !== undefined, typed: o === undefined ? '' : (o.price_kobo / 100).toFixed(2) }]
  }))))
  const [onlyOwn, setOnlyOwn] = useState(false)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [failed, setFailed] = useState<string | null>(null)
  const base = (s: Size, kind: Kind): Readonly<{ kobo: number | null; words: string }> => {
    if (owner.type === 'shop') {
      const ho = head.find((o) => o.variant_id === s.id)
      return ho === undefined ? { kobo: baseList(s, kind), words: 'Base supermarket price' } : { kobo: ho.price_kobo, words: 'Head office\'s own price' }
    }
    return { kobo: baseList(s, kind), words: 'Base price' }
  }
  const changes: readonly Change[] = lines.flatMap((line) => kinds.flatMap((kind) => {
    const k = keyOf(line.size.id, kind)
    const cell = cells[k]
    const o = saved(line.size.id, kind)
    if (cell === undefined) return []
    const next = cell.own ? priceOf(cell.typed) : null
    if (next === 'bad') return []
    const now = o?.price_kobo ?? null
    return next === now || (cell.own && next === null) ? [] : [{ key: k, line, kind, now, next, version: o?.version ?? null }]
  }))
  const locked = changes.filter((c) => c.now !== null)
  const check = (): Readonly<Record<string, string>> => Object.fromEntries(lines.flatMap((line) => kinds.flatMap((kind) => {
    const k = keyOf(line.size.id, kind)
    const cell = cells[k]
    return cell?.own === true && typeof priceOf(cell.typed) !== 'number' ? [[k, 'invalid']] : []
  })))
  const reported = useRef('')
  useEffect(() => {
    if (collect === undefined) return
    const picked = changes.flatMap((c) => (c.next === null ? [] : [{ variant_id: c.line.size.id, kind: c.kind, price_kobo: c.next }]))
    const bad = Object.keys(check()).length
    const now = JSON.stringify([picked, bad])
    if (now === reported.current) return
    reported.current = now
    collect.change(picked, bad)
  })
  const shownErrors: Readonly<Record<string, string>> = collect === undefined ? errors
    : { ...(collect.marked ? check() : {}), ...Object.fromEntries(collect.refused.map((r) => [keyOf(r.variant_id, r.kind), 'invalid'])) }
  const save = useMutation({
    mutationFn: () => call(db, replySchema, 'save_prices', {
      changes: changes.map((c) => ({ variant_id: c.line.size.id, kind: c.kind, scope: 'own', ...scopeFields(owner), price_kobo: c.next, expected_version: c.version })),
      reason: reason.trim() === '' ? null : reason,
    }),
    onMutate: () => { setFailed(null); show(null) },
    onSuccess: async (reply) => {
      setAsking(false)
      if (reply.result === 'stale') {
        show({ look: 'waiting', words: 'Someone changed these prices since you opened them. They have been reloaded. Nothing was saved. Make your changes again.' })
      } else {
        setReason('')
        show({ look: 'success', words: `Saved. New orders for ${owner.name} use these prices. Invoices already issued don't change.` })
      }
      await client.invalidateQueries()
    },
    onError: (error) => {
      if (error instanceof Refused) {
        const mapped = Object.fromEntries(Object.entries(error.fields).map(([field, code]) => {
          const at = /^changes\.(\d+)\./.exec(field)
          return [at === null ? field : changes[Number(at[1])]?.key ?? field, code]
        }))
        setErrors(mapped)
        if (mapped['reason'] === undefined) setAsking(false)
        setFailed('Check the prices marked below. Nothing was saved yet.')
        return
      }
      setFailed(error instanceof NotAllowed ? 'You are not signed in as staff any more. Nothing was saved.' : `${noConnection} Nothing is shown as saved until it is.`)
    },
  })
  const press = (): void => {
    const found = check()
    setErrors(found)
    if (Object.keys(found).length > 0) { setAsking(false); setFailed('Check the prices marked below. Nothing was saved yet.'); return }
    setFailed(null)
    if (changes.length === 0) { show({ look: 'success', words: 'Nothing to save: no price was changed.' }); return }
    if (locked.length > 0 && !asking) { setAsking(true); return }
    if (locked.length > 0 && reason.trim() === '') { setErrors({ reason: 'required' }); return }
    save.mutate()
  }
  const set = (k: Key, next: Partial<Cell>): void => { setCells((now) => ({ ...now, [k]: { ...(now[k] ?? { own: false, typed: '' }), ...next } })) }
  const ownCount = lines.filter((l) => kinds.some((k) => cells[keyOf(l.size.id, k)]?.own === true)).length
  const shown = onlyOwn ? lines.filter((l) => kinds.some((k) => cells[keyOf(l.size.id, k)]?.own === true)) : lines
  const mm = (s: Size): number | null => (owner.type === 'distributor' ? null : middle.find((o) => o.variant_id === s.id)?.price_kobo ?? s.variant_mm_prices?.price_kobo ?? null)
  const top = owner.type === 'distributor' ? `What ${owner.name} pays. Leave Use base price to follow the base price list.`
    : owner.type === 'shop' ? `This shop pays ${owner.account.name}'s prices unless you give it its own price for a size. Its invoices still go to the head office.`
      : owner.headOffice ? `These prices apply to ${owner.shops <= 2 ? 'both shops' : `all ${String(owner.shops)} shops`} billed to ${owner.name}, except where a shop has its own.${owner.ownShops.shops === 0 ? '' : ` ${String(owner.ownShops.shops)} ${owner.ownShops.shops === 1 ? 'shop has its' : 'shops have their'} own price for ${String(owner.ownShops.sizes)} ${owner.ownShops.sizes === 1 ? 'size' : 'sizes'}: see it under Shops.`}`
        : `What ${owner.name} pays. Leave Use base price to follow the base supermarket price.`
  return (
    <Work title={owner.type === 'shop' ? `${owner.name}: prices` : 'Prices'}>
      <p className="muted">{top}</p>
      <div className="tabs" role="group" aria-label="Which sizes">
        <button type="button" className="chip" aria-pressed={!onlyOwn} onClick={() => { setOnlyOwn(false) }}>All sizes</button>
        <button type="button" className="chip" aria-pressed={onlyOwn} onClick={() => { setOnlyOwn(true) }}>Own prices only ({ownCount})</button>
      </div>
      {shown.length === 0 ? <p className="muted">{onlyOwn ? 'No own prices yet.' : 'No sizes are on sale yet. Put them on sale in Products.'}</p> : (
        <div className="table-box" tabIndex={0} role="region" aria-label={`Prices for ${owner.name}`}>
          <table className="table table-cards customer-prices">
            <thead>
              <tr>
                <th scope="col">Product</th>
                {kinds.map((k) => <th key={k} scope="col">{owner.type === 'shop' ? 'This shop pays' : `${kindWords[k]} price`}<span className="field-help">{k === 'wholesale' ? 'what they pay for their orders' : k === 'middleman' ? 'used for their supermarket earnings' : 'what the supermarket pays'}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((line) => {
                const name = `${line.product.name}, ${line.size.label}`
                const anyOwn = kinds.some((k) => cells[keyOf(line.size.id, k)]?.own === true)
                const pack = packWords(line.size.ordering_unit ?? '', line.size.units_per_ordering_unit, line.size.size_container ?? '')
                return (
                  <tr key={line.size.id}>
                    <th scope="row">
                      <span>{name}</span>
                      {pack !== '' && <span className="muted block">{pack}</span>}
                      <span className="pill">{anyOwn ? 'Own price' : kinds.every((k) => base(line.size, k).kobo === null) ? 'Own prices only' : owner.type === 'shop' ? 'Head office prices' : 'Base prices'}</span>
                    </th>
                    {kinds.map((kind) => {
                      const k = keyOf(line.size.id, kind)
                      const b = base(line.size, kind)
                      const cell = cells[k] ?? { own: false, typed: '' }
                      const middleman = kind === 'supermarket' ? mm(line.size) : null
                      const price = cell.own ? priceOf(cell.typed) : b.kobo
                      const margin = typeof price === 'number' && middleman !== null ? price - middleman : null
                      return (
                        <td key={kind} data-label={`${kindWords[kind]} price`}>
                          <PriceCell name={name} kind={kind} shop={owner.type === 'shop'} base={b} cell={cell} error={shownErrors[k] === undefined ? undefined : priceError} change={(next) => { set(k, next) }} />
                          {owner.type !== 'distributor' && owner.linked !== null && middleman !== null && margin !== null && (
                            margin > 0
                              ? <span className="field-help">Linked distributor {owner.linked.name}: middleman price {money(middleman)}. Margin {money(margin)} per {line.size.ordering_unit ?? 'unit'}.</span>
                              : <span className="field-error">No margin: the price is {money(-margin)} below the middleman price, so {owner.linked.name} earns nothing on this size.</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {collect === undefined && <div className="save-bar">
        {failed !== null && <div className="panel panel-error" role="alert">{failed}</div>}
        {asking && locked.length > 0 && <Confirm owner={owner.name} changes={changes} reason={reason} setReason={(v) => { setReason(v); setErrors((now) => Object.fromEntries(Object.entries(now).filter(([f]) => f !== 'reason'))) }} error={errors['reason']} busy={save.isPending} yes={press} no={() => { setAsking(false) }} />}
        {!asking && <button type="button" className="button" data-bottom-cta disabled={save.isPending} onClick={press}>Save prices</button>}
        <p className="muted">One Save for the whole tab. A changed saved price asks for a reason first. <Link to={`/products/history?customer=${encodeURIComponent(owner.name)}`}>See price changes</Link></p>
      </div>}
    </Work>
  )
}

const PriceCell = ({ name, kind, shop, base, cell, error, change }: Readonly<{ name: string; kind: Kind; shop: boolean; base: Readonly<{ kobo: number | null; words: string }>; cell: Cell; error: string | undefined; change: (next: Partial<Cell>) => void }>): ReactElement => {
  const id = useId()
  const label = `${kindWords[kind]} price for ${name}`
  const useBase = shop ? 'Head office price' : base.kobo === null ? 'Not sold to them' : 'Use base price'
  return (
    <fieldset className="price-cell">
      <legend className="visually-hidden">{label}</legend>
      <span className="muted">{base.kobo === null ? 'No base price: sold only to customers with their own price' : `${shop ? base.words : 'Base'} ${money(base.kobo)}`}</span>
      <label className="check"><input type="radio" name={id} checked={!cell.own} onChange={() => { change({ own: false }) }} /><span>{useBase}</span></label>
      <div className="own-line">
        <label className="check"><input type="radio" name={id} checked={cell.own} onChange={() => { change({ own: true }) }} /><span>{shop ? 'Own price for this shop' : 'Own price'}</span></label>
        <label className="visually-hidden" htmlFor={`${id}-box`}>{`${label} (₦)`}</label>
        <input id={`${id}-box`} className="num" inputMode="decimal" autoComplete="off" disabled={!cell.own} placeholder={cell.own ? '' : shop ? 'Head office price' : 'Base price'} value={cell.own ? cell.typed : ''} aria-invalid={error === undefined ? undefined : true} aria-describedby={error === undefined ? undefined : `${id}-error`} onChange={(event) => { change({ typed: event.target.value }) }} />
      </div>
      {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
    </fieldset>
  )
}

const happens = (c: Change): string => (c.now === null ? 'New own price: no reason needed' : c.next === null ? 'Back to base price' : 'Change')

const Confirm = ({ owner, changes, reason, setReason, error, busy, yes, no }: Readonly<{ owner: string; changes: readonly Change[]; reason: string; setReason: (v: string) => void; error: string | undefined; busy: boolean; yes: () => void; no: () => void }>): ReactElement => {
  const id = useId()
  const locked = changes.filter((c) => c.now !== null).length
  return (
    <div className="panel panel-waiting confirm-prices" role="group" aria-labelledby={id}>
      <h3 id={id}>Save {changes.length} price {changes.length === 1 ? 'change' : 'changes'} for {owner}?</h3>
      <table className="table">
        <thead><tr><th scope="col">Product</th><th scope="col">Kind</th><th scope="col" className="num">Now</th><th scope="col" className="num">New</th><th scope="col">What happens</th></tr></thead>
        <tbody>{changes.map((c) => <tr key={c.key}><th scope="row">{c.line.product.name}, {c.line.size.label}</th><td data-label="Kind">{kindWords[c.kind]}</td><td data-label="Now" className="num">{c.now === null ? 'Base price' : money(c.now)}</td><td data-label="New" className="num">{c.next === null ? 'Base price' : money(c.next)}</td><td data-label="What happens">{happens(c)}</td></tr>)}</tbody>
      </table>
      <p>New orders use these prices. Invoices already issued don&apos;t change.</p>
      <AreaInput label={`Reason for the ${String(locked)} ${locked === 1 ? 'change' : 'changes'} to saved prices`} help="Kept in the price record with each change. Up to 300 characters." value={reason} change={setReason} error={error === undefined ? undefined : error === 'too_long' ? 'Keep it to 300 characters.' : 'Give a reason for the change.'} />
      <div className="actions">
        <button type="button" className="button" disabled={busy} onClick={yes}>Yes, save these prices</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={no}>Cancel</button>
      </div>
      <p className="muted">All the changes are saved together, or none are.</p>
    </div>
  )
}
