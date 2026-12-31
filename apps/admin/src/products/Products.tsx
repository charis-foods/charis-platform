import { Badge } from '@charis/shared/components/Badge'
import { FormRow } from '@charis/shared/components/Layout'
import { actedSchema, call, NotAllowed, Refused } from '@charis/shared/lib/call'
import { lagosTime } from '@charis/shared/lib/dates'
import { money, parseNaira } from '@charis/shared/lib/money'
import { noConnection } from '@charis/shared/auth/messages'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useState, type ReactElement } from 'react'
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { db, projectUrl } from '../auth/client'
import { useZones, type Zone } from '../data'
import { say } from '../ui/check'
import { downloadCsv } from '../records/parts'
import { AreaInput, DateInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { containers, kinds, kindWords, measures, ownerLink, ownerName, ownerPill, packWords, saveProduct, sizeWords, useCatalogue, useLastChanges, useOwnPrices, usePriceHistory, type Change, type Kind, type Own, type Product, type Size, type SizeInput } from './data'
import './products.css'

// Part P, the Products section (PRD FR-75, FR-79 and FR-80; DESIGN §P2, §P5 and §P6).

export const ProductsNav = (): ReactElement => (
  <nav className="tabs" aria-label="Products">
    <NavLink to="/products" className="chip" end>Products</NavLink>
    <NavLink to="/products/history" className="chip">Price history</NavLink>
  </nav>
)

const packs = [['unit', 'Unit'], ['pack', 'Pack'], ['carton', 'Carton'], ['box', 'Box'], ['bag', 'Bag'], ['crate', 'Crate']] as const
const priceError = 'Enter a price above ₦0, in naira and kobo.'
const needed = 'Needed before it can go on sale.'

const naira = (kobo: number | null | undefined): string => (kobo === null || kobo === undefined ? '' : (kobo / 100).toFixed(2))
const hasBase = (s: Size): boolean => s.variant_prices !== null || s.variant_sm_prices !== null

type Look = 'confirmed' | 'review' | 'attention'

/** The one status of a product in the list (AC-75.2). */
export const productStatus = (p: Product, own: readonly Own[]): Readonly<{ words: string; look: Look }> => {
  const sizes = p.product_variants
  const on = sizes.filter((s) => s.available)
  if (on.length > 0) {
    if (on.every((s) => !hasBase(s) && own.some((o) => o.variant_id === s.id))) return { words: 'Own prices only', look: 'review' }
    return on.length === sizes.length ? { words: 'On sale', look: 'confirmed' } : { words: `On sale: ${String(on.length)} of ${String(sizes.length)} sizes`, look: 'confirmed' }
  }
  if (sizes.length === 0) return { words: 'Not on sale: no sizes yet', look: 'attention' }
  const missing = [
    sizes.some((s) => s.ordering_unit === null || s.units_per_ordering_unit === null) ? 'a pack' : null,
    sizes.some((s) => s.min_qty === null) ? 'a smallest order' : null,
    sizes.every((s) => !hasBase(s) && !own.some((o) => o.variant_id === s.id)) ? 'a price' : null,
  ].filter((x) => x !== null)
  return { words: missing.length === 0 ? 'Not on sale: no size is ticked On sale' : `Not on sale: needs ${missing.join(', ')}`, look: 'attention' }
}

const owners = (own: readonly Own[]): number => new Set(own.map((o) => o.distributor_id ?? o.sm_account_id ?? o.outlet_id)).size

export const Products = (): ReactElement => {
  const products = useCatalogue()
  const own = useOwnPrices()
  return (
    <Page title="Products" action={<Link className="button" to="/products/new">+ Add a product</Link>}>
      <ProductsNav />
      <Work>
        <Load query={products}>
          {(list) => (
            <Load query={own}>
              {(prices) => list.length === 0 ? <p className="muted">No products yet. Press + Add a product to add the first.</p> : (
                <div className="table-box" tabIndex={0} role="region" aria-label="Products table">
                  <table className="table products-table">
                    <thead><tr><th scope="col">Product</th><th scope="col" className="num">Sizes</th><th scope="col" className="num">Customers with own prices</th><th scope="col">Status</th></tr></thead>
                    <tbody>
                      {list.map((p) => {
                        const mine = prices.filter((o) => p.product_variants.some((s) => s.id === o.variant_id))
                        const status = productStatus(p, mine)
                        const count = owners(mine)
                        return (
                          <tr key={p.id}>
                            <th scope="row"><Link to={`/products/${p.id}`}>{p.name}</Link><span className="muted"> {p.category}</span></th>
                            <td data-label="Sizes" className="num">{p.product_variants.length === 0 ? 'None' : p.product_variants.length}</td>
                            <td data-label="Customers with own prices" className="num">{count === 0 ? 'None' : count}</td>
                            <td data-label="Status"><Badge words={status.words} look={status.look} /></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Load>
          )}
        </Load>
      </Work>
    </Page>
  )
}

type Row = Readonly<{
  key: string; id: string | null; version: number | null; amount: string; measure: string; container: string; pack: string; units: string; min: string; onSale: boolean
  prices: Readonly<Record<Kind, string>>; saved: Readonly<Record<Kind, Readonly<{ price_kobo: number; version: number }> | null>>; label: string; restrictions: readonly string[]
}>

const amountText = (n: number | null): string => (n === null ? '' : String(n))

const rowOf = (s: Size): Row => ({
  key: s.id, id: s.id, version: s.version, label: s.label,
  amount: amountText(s.size_amount), measure: s.size_measure ?? '', container: s.size_container ?? '',
  pack: s.ordering_unit ?? '', units: s.units_per_ordering_unit === null ? '' : String(s.units_per_ordering_unit), min: s.min_qty === null ? '' : String(s.min_qty), onSale: s.available,
  saved: { wholesale: s.variant_prices, middleman: s.variant_mm_prices, supermarket: s.variant_sm_prices },
  prices: { wholesale: naira(s.variant_prices?.price_kobo), middleman: naira(s.variant_mm_prices?.price_kobo), supermarket: naira(s.variant_sm_prices?.price_kobo) },
  restrictions: s.variant_restrictions.map((r) => r.zone_id),
})

let blank = 0
const emptyRow = (): Row => {
  blank += 1
  return { key: `new-${String(blank)}`, id: null, version: null, label: '', amount: '', measure: '', container: '', pack: '', units: '', min: '1', onSale: false, prices: { wholesale: '', middleman: '', supermarket: '' }, saved: { wholesale: null, middleman: null, supermarket: null }, restrictions: [] }
}

const amountOf = (text: string): number | null => {
  const t = text.trim()
  return /^\d{1,6}(?:\.\d{1,3})?$/.test(t) && Number(t) > 0 ? Number(t) : null
}
const wholeOf = (text: string): number | null => (/^\d{1,6}$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null)
const priceOf = (text: string): number | null | 'bad' => {
  if (text.trim() === '') return null
  const value = parseNaira(text)
  return value === null || value === 0 || value >= 100000000000 ? 'bad' : value
}

type Pending = Readonly<{ row: number; kind: Kind; now: number; next: number }>

/** The saved prices this Save changes (AC-80.1): each needs the one reason. */
const changesOf = (rows: readonly Row[]): readonly Pending[] => rows.flatMap((r, row) => kinds.flatMap((kind) => {
  const saved = r.saved[kind]
  const next = priceOf(r.prices[kind])
  return saved !== null && typeof next === 'number' && next !== saved.price_kobo ? [{ row, kind, now: saved.price_kobo, next }] : []
}))

type Errors = Readonly<Record<string, string>>

const check = (about: Readonly<{ name: string; category: string }>, rows: readonly Row[]): Errors => {
  const e: Record<string, string> = {}
  if (about.name.trim() === '') e['name'] = 'required'
  if (about.category.trim() === '') e['category'] = 'required'
  rows.forEach((r, n) => {
    const at = `sizes.${String(n)}`
    const any = r.amount.trim() !== '' || r.measure !== '' || r.container !== ''
    if (r.id === null || any) {
      if (amountOf(r.amount) === null) e[`${at}.amount`] = r.amount.trim() === '' ? 'required' : 'invalid'
      if (r.measure === '') e[`${at}.measure`] = 'required'
      if (r.container === '') e[`${at}.container`] = 'required'
    }
    if (r.pack !== '' && r.pack !== 'unit' && r.units.trim() !== '' && wholeOf(r.units) === null) e[`${at}.units`] = 'invalid'
    if (r.min.trim() !== '' && wholeOf(r.min) === null) e[`${at}.min_qty`] = 'invalid'
    for (const kind of kinds) {
      const next = priceOf(r.prices[kind])
      if (next === 'bad' || (next === null && r.saved[kind] !== null)) e[`${at}.${kind}`] = 'invalid'
    }
  })
  return e
}

const inputOf = (r: Row): SizeInput => {
  const prices: Partial<Record<Kind, { price_kobo: number; expected_version: number | null }>> = {}
  for (const kind of kinds) {
    const next = priceOf(r.prices[kind])
    if (typeof next === 'number' && next !== r.saved[kind]?.price_kobo) prices[kind] = { price_kobo: next, expected_version: r.saved[kind]?.version ?? null }
  }
  return {
    ...(r.id === null ? {} : { id: r.id, expected_version: r.version ?? 0 }),
    amount: amountOf(r.amount), measure: r.measure === '' ? null : r.measure, container: r.container === '' ? null : r.container,
    pack: r.pack === '' ? null : r.pack, units: r.pack === 'unit' ? 1 : wholeOf(r.units), min_qty: wholeOf(r.min), on_sale: r.onSale, prices,
  }
}

/** The database's field names for save_prices' changes, back to the size and kind they came from. */
const priceFields = (rows: readonly Row[]): readonly string[] => rows.flatMap((r, n) => kinds.filter((kind) => inputOf(r).prices[kind] !== undefined).map((kind) => `sizes.${String(n)}.${kind}`))

const mapErrors = (fields: Errors, rows: readonly Row[]): Errors => {
  const order = priceFields(rows)
  return Object.fromEntries(Object.entries(fields).map(([key, code]) => {
    const change = /^changes\.(\d+)\./.exec(key)
    if (change !== null) return [order[Number(change[1])] ?? 'sizes', code]
    return [key, code]
  }))
}

const missingField: Readonly<Record<string, string>> = { pack: 'pack', units: 'units', min_qty: 'min_qty', price: 'wholesale' }

type SizeProps = Readonly<{ row: Row; n: number; errors: Errors; missing: readonly string[]; last: string | null; zones: readonly Zone[]; change: (next: Partial<Row>) => void; remove: (() => void) | null }>

const SizeBlock = ({ row, n, errors, missing, last, zones, change, remove }: SizeProps): ReactElement => {
  const at = `sizes.${String(n)}`
  const id = useId()
  const restrict = useAction()
  const amount = amountOf(row.amount)
  const shows = sizeWords(amount, row.measure, row.container) || row.label
  const name = shows === '' ? 'New size' : shows
  const inside = row.pack === 'unit' ? 1 : wholeOf(row.units)
  const pack = packWords(row.pack, inside, row.container)
  const wanted = (field: string): boolean => missing.some((m) => missingField[m] === field)
  const err = (field: string, words: string): string | undefined => (wanted(field) ? needed : say(errors, `${at}.${field}`, words))
  return (
    <fieldset className={`size-block${row.onSale || row.id === null ? '' : ' off-sale'}`} aria-labelledby={id}>
      <div className="size-top">
        <h3 id={id}>{name}</h3>
        {row.id !== null && <Badge words={row.onSale ? 'On sale' : 'Not on sale'} look={row.onSale ? 'confirmed' : 'awaiting'} />}
        {last !== null && <span className="muted">{last}</span>}
        {remove !== null && <button type="button" className="button-link" onClick={remove}>Remove this size</button>}
      </div>
      <div className="size-grid">
        <TextInput label="Amount" size="s" number mode="decimal" help="As on the label." value={row.amount} change={(value) => { change({ amount: value }) }} error={say(errors, `${at}.amount`, 'Enter the amount, for example 500')} />
        <SelectInput label="Measure" size="s" options={[['', 'Choose'], ...measures.map((m) => [m, m] as const)]} value={row.measure} change={(value) => { change({ measure: value }) }} error={say(errors, `${at}.measure`, 'Choose the measure')} />
        <SelectInput label="Container" size="s" options={[['', 'Choose'], ...containers.map((c) => [c, c] as const)]} value={row.container} change={(value) => { change({ container: value }) }} error={say(errors, `${at}.container`, 'Choose the container')} />
        <div className="shows"><span className="shows-label">Size shows as</span><strong>{shows === '' ? 'Not yet' : shows}</strong><span className="field-help">Written for you, and used as the size&apos;s name everywhere.</span></div>
      </div>
      <div className="size-grid">
        <SelectInput label="Sold as" size="s" help="What one order item is." options={[['', 'Choose'], ...packs]} value={row.pack} change={(value) => { change({ pack: value }) }} error={err('pack', 'Choose how it is sold')} />
        {row.pack === 'unit' ? <div /> : <TextInput label="How many inside" size="s" number mode="numeric" value={row.units} change={(value) => { change({ units: value }) }} error={err('units', 'Enter a whole number')} />}
        <TextInput label="Smallest order" size="s" number mode="numeric" help="1 means any amount." value={row.min} change={(value) => { change({ min: value }) }} error={err('min_qty', 'Enter a whole number')} />
        <div className="shows"><span className="shows-label">Pack shows as</span><strong>{pack === '' ? 'Not yet' : pack}</strong><span className="field-help">Written for you from the size&apos;s container. Pick Unit and the number goes away.</span></div>
      </div>
      <div className="size-grid">
        <TextInput label="Wholesale price (₦)" size="s" number mode="decimal" help="What distributors pay for their own orders." value={row.prices.wholesale} change={(value) => { change({ prices: { ...row.prices, wholesale: value } }) }} error={err('wholesale', priceError)} />
        <TextInput label="Middleman price (₦)" size="s" number mode="decimal" help="Used for distributors' supermarket earnings." value={row.prices.middleman} change={(value) => { change({ prices: { ...row.prices, middleman: value } }) }} error={say(errors, `${at}.middleman`, priceError)} />
        <TextInput label="Supermarket price (₦)" size="s" number mode="decimal" help="What supermarkets pay." value={row.prices.supermarket} change={(value) => { change({ prices: { ...row.prices, supermarket: value } }) }} error={say(errors, `${at}.supermarket`, priceError)} />
        <Tick checked={row.onSale} change={(onSale) => { change({ onSale }) }}>On sale</Tick>
      </div>
      {row.id !== null && zones.length > 0 && (
        <fieldset className="ticks" disabled={restrict.busy}>
          <legend>Cannot be delivered to (saved when ticked)</legend>
          {restrict.notice}
          {zones.map((z) => <Tick key={z.id} checked={row.restrictions.includes(z.id)} change={(restricted) => { if (row.id !== null) restrict.run((client) => call(client, actedSchema, 'set_variant_restriction', { variant_id: row.id, zone_id: z.id, restricted })) }}>{`${z.state}, ${z.locations?.city_lga ?? 'whole state'}`}</Tick>)}
        </fieldset>
      )}
    </fieldset>
  )
}

const OwnTable = ({ product, own }: Readonly<{ product: Product; own: readonly Own[] }>): ReactElement => {
  const sizes = new Map(product.product_variants.map((s) => [s.id, s]))
  const base = (o: Own): number | null => {
    const s = sizes.get(o.variant_id)
    if (s === undefined) return null
    return (o.kind === 'wholesale' ? s.variant_prices : o.kind === 'middleman' ? s.variant_mm_prices : s.variant_sm_prices)?.price_kobo ?? null
  }
  return (
    <section className="work-panel" aria-labelledby="own-heading">
      <h2 id="own-heading">Customers with their own price</h2>
      <p className="muted">For this product only. Everyone else pays the base price. Own prices are set on each customer&apos;s Prices tab.</p>
      {own.length === 0 ? <p className="muted">None yet.</p> : (
        <div className="table-box" tabIndex={0} role="region" aria-label="Customers with their own price">
          <table className="table own-table">
            <thead><tr><th scope="col">Customer</th><th scope="col">Size</th><th scope="col">Kind</th><th scope="col" className="num">Their price</th><th scope="col" className="num">Base price</th><th scope="col"><span className="visually-hidden">Change</span></th></tr></thead>
            <tbody>
              {own.map((o) => {
                const b = base(o)
                const who = ownerName(o)
                return (
                  <tr key={o.id}>
                    <th scope="row">{who} <span className="pill">{ownerPill(o)}</span></th>
                    <td data-label="Size">{sizes.get(o.variant_id)?.label ?? 'Removed size'}</td>
                    <td data-label="Kind">{kindWords[o.kind]}</td>
                    <td data-label="Their price" className="num"><strong>{money(o.price_kobo)}</strong></td>
                    <td data-label="Base price" className="num muted">{b === null ? 'None' : money(b)}</td>
                    <td><Link to={ownerLink(o)} aria-label={`Change ${who}'s price`}>Change</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

const ConfirmPrices = ({ product, rows, pending, reason, setReason, error, busy, yes, no }: Readonly<{ product: string; rows: readonly Row[]; pending: readonly Pending[]; reason: string; setReason: (v: string) => void; error: string | undefined; busy: boolean; yes: () => void; no: () => void }>): ReactElement => {
  const id = useId()
  return (
    <div className="panel panel-waiting confirm-prices" role="group" aria-labelledby={id}>
      <h3 id={id}>Save {pending.length} price {pending.length === 1 ? 'change' : 'changes'} for {product}?</h3>
      <table className="table">
        <thead><tr><th scope="col">Product</th><th scope="col">Kind</th><th scope="col" className="num">Now</th><th scope="col" className="num">New</th><th scope="col">What happens</th></tr></thead>
        <tbody>{pending.map((p) => <tr key={`${String(p.row)}-${p.kind}`}><th scope="row">{rows[p.row]?.label}</th><td data-label="Kind">{kindWords[p.kind]}</td><td data-label="Now" className="num">{money(p.now)}</td><td data-label="New" className="num">{money(p.next)}</td><td data-label="What happens">Change</td></tr>)}</tbody>
      </table>
      <p>New orders use these prices. Invoices already issued don&apos;t change.</p>
      <AreaInput label={`Reason for the ${String(pending.length)} ${pending.length === 1 ? 'change' : 'changes'} to saved prices`} help="Kept in the price record with each change. Up to 300 characters." value={reason} change={setReason} error={error} />
      <div className="actions">
        <button type="button" className="button" disabled={busy} onClick={yes}>Yes, save these prices</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={no}>Cancel</button>
      </div>
      <p className="muted">All the changes are saved together, or none are.</p>
    </div>
  )
}

const reasonWords = (code: string | undefined): string | undefined => (code === undefined ? undefined : code === 'too_long' ? 'Keep it to 300 characters.' : 'Give a reason for the change.')

const ProductForm = ({ product, own, zones, missing, setMissing }: Readonly<{ product: Product | null; own: readonly Own[]; zones: readonly Zone[]; missing: Readonly<Record<string, readonly string[]>>; setMissing: (m: Readonly<Record<string, readonly string[]>>) => void }>): ReactElement => {
  const client = useQueryClient()
  const navigate = useNavigate()
  const { show } = useNotice()
  const last = useLastChanges(product?.id ?? null)
  const [about, setAbout] = useState({ name: product?.name ?? '', category: product?.category ?? '', description: product?.description ?? '', image: product?.image_path ?? '' })
  const [rows, setRows] = useState<readonly Row[]>(() => (product === null ? [emptyRow()] : [...product.product_variants].sort((a, b) => a.label.localeCompare(b.label)).map(rowOf)))
  const [errors, setErrors] = useState<Errors>({})
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [failed, setFailed] = useState<string | null>(null)
  const pending = changesOf(rows)
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const path = `${crypto.randomUUID()}.${file.type === 'image/png' ? 'png' : 'jpg'}`
      const { error } = await db.storage.from('product-images').upload(path, file, { contentType: file.type })
      if (error !== null) throw error
      return path
    },
    onSuccess: (image) => { setAbout((now) => ({ ...now, image })) },
  })
  const save = useMutation({
    mutationFn: () => saveProduct({ id: product?.id ?? null, version: product?.version ?? null }, { name: about.name, category: about.category, description: about.description, image_path: about.image }, rows.map(inputOf), reason),
    onMutate: () => { setFailed(null); show(null) },
    onSuccess: async (saved) => {
      if (saved.result === 'stale') {
        setAsking(false)
        show({ look: 'waiting', words: 'Someone changed this product since you opened it. It has been reloaded. Nothing was saved. Make your changes again.' })
        await client.invalidateQueries()
        return
      }
      const byId: Record<string, readonly string[]> = {}
      for (const off of saved.off_sale) {
        const size = saved.sizes.find((s) => s.index === off.index)
        if (size !== undefined) byId[size.id] = off.missing
      }
      setMissing(byId)
      setAsking(false)
      setReason('')
      const words = saved.off_sale.length === 0
        ? 'Saved. New orders use these prices. Invoices already issued don\'t change.'
        : `Saved, but ${String(saved.off_sale.length)} ${saved.off_sale.length === 1 ? 'size is' : 'sizes are'} not on sale yet. See the fields marked below.`
      const look = saved.off_sale.length === 0 ? 'success' as const : 'waiting' as const
      await client.invalidateQueries()
      // The notice belongs to the page it is shown on, so a new product's page shows it once it opens.
      if (product === null) await navigate(`/products/${saved.id}`, { replace: true, state: { saved: words, missing: byId } })
      else show({ look, words })
    },
    onError: (error) => {
      if (error instanceof Refused) {
        const mapped = mapErrors(error.fields, rows)
        setErrors(mapped)
        if (mapped['reason'] === undefined) setAsking(false)
        setFailed(mapped['sizes'] === 'taken' ? 'Two sizes are the same. Change or remove one. Nothing was saved.' : 'Check the marked fields. Nothing was saved.')
        return
      }
      setFailed(error instanceof NotAllowed ? 'You are not signed in as staff any more. Nothing was saved.' : `${noConnection} Nothing is shown as saved until it is.`)
    },
  })
  const press = (): void => {
    const found = check(about, rows)
    setErrors(found)
    if (Object.keys(found).length > 0) { setFailed('Check the marked fields. Nothing was saved.'); setAsking(false); return }
    setFailed(null)
    if (pending.length > 0 && !asking) { setAsking(true); return }
    if (pending.length > 0 && reason.trim() === '') { setErrors({ reason: 'required' }); return }
    save.mutate()
  }
  const change = (n: number) => (next: Partial<Row>): void => { setRows((now) => now.map((r, i) => (i === n ? { ...r, ...next } : r))) }
  const lastWords = (id: string | null): string | null => {
    const found = id === null ? undefined : last.data?.find((c) => c.variant_id === id)
    return found === undefined ? null : `Last changed ${lagosTime(found.at)} by ${found.by_name}`
  }
  const busy = save.isPending || upload.isPending
  return (
    <div className="product-form">
      <section className="work-panel panel-form" aria-labelledby="about-heading">
        <h2 id="about-heading">About the product</h2>
        <div className="form">
          <FormRow>
            <TextInput label="Name" value={about.name} change={(name) => { setAbout((now) => ({ ...now, name })) }} error={say(errors, 'name', 'Enter the name')} />
            <TextInput label="Group" size="s" help={'For example "Cereal".'} value={about.category} change={(category) => { setAbout((now) => ({ ...now, category })) }} error={say(errors, 'category', 'Enter the group')} />
          </FormRow>
          <AreaInput label="Description" value={about.description} change={(description) => { setAbout((now) => ({ ...now, description })) }} />
          {about.image !== '' && <img className="thumb" src={`${projectUrl}/storage/v1/object/public/product-images/${about.image}`} alt="" />}
          <div className="field"><label htmlFor="product-photo">{about.image === '' ? 'Photo (JPG or PNG)' : 'Change photo (JPG or PNG)'}</label><input id="product-photo" type="file" accept="image/jpeg,image/png" onChange={(event) => { const file = event.target.files?.[0]; if (file !== undefined) upload.mutate(file) }} /></div>
          {upload.isPending && <p role="status">Uploading…</p>}
          {upload.isSuccess && <p role="status">Uploaded. Press Save product to use it.</p>}
          {upload.isError && <div className="panel panel-error" role="alert">The photo was not uploaded. Use a JPG or PNG up to 10 MB.</div>}
        </div>
      </section>
      <section className="work-panel" aria-labelledby="sizes-heading">
        <h2 id="sizes-heading">Sizes and base prices</h2>
        <p className="muted">A size is the pack you sell, for example a 500 ml bottle. A size goes on sale when it has its size, pack, smallest order and a price, and On sale is ticked.</p>
        {rows.map((r, n) => (
          <SizeBlock key={r.key} row={r} n={n} errors={errors} missing={r.id === null ? [] : missing[r.id] ?? []} last={lastWords(r.id)} zones={zones} change={change(n)}
            remove={r.id === null && rows.length > 1 ? () => { setRows((now) => now.filter((_, i) => i !== n)) } : null} />
        ))}
        <button type="button" className="button button-secondary" onClick={() => { setRows((now) => [...now, emptyRow()]) }}>+ Add a size</button>
      </section>
      {product !== null && <OwnTable product={product} own={own} />}
      <div className="save-bar">
        {failed !== null && <div className="panel panel-error" role="alert">{failed}</div>}
        {asking && pending.length > 0 && <ConfirmPrices product={about.name} rows={rows} pending={pending} reason={reason} setReason={(v) => { setReason(v); setErrors((now) => Object.fromEntries(Object.entries(now).filter(([k]) => k !== 'reason'))) }} error={reasonWords(errors['reason'])} busy={busy} yes={press} no={() => { setAsking(false) }} />}
        {!asking && <button type="button" className="button" data-bottom-cta disabled={busy} onClick={press}>Save product</button>}
        <p className="muted">Saves the product and every size, with its prices and On sale, together. A changed saved price asks for a reason first.</p>
      </div>
    </div>
  )
}

const savedState = z.object({ saved: z.string(), missing: z.record(z.string(), z.array(z.string())) })

export const ProductPage = (): ReactElement => {
  const { id } = useParams()
  const location = useLocation()
  const { show } = useNotice()
  const arrived = savedState.safeParse(location.state).data
  const words = arrived?.saved
  useEffect(() => { if (words !== undefined) show({ look: words.startsWith('Saved, but') ? 'waiting' : 'success', words }) }, [words, show])
  const products = useCatalogue()
  const own = useOwnPrices()
  const zones = useZones()
  const [missing, setMissing] = useState<Readonly<Record<string, readonly string[]>>>(() => arrived?.missing ?? {})
  const back = { to: '/products', words: 'Products' }
  if (id === undefined || id === 'new') {
    return <Page title="Add a product" back={back}><ProductForm product={null} own={[]} zones={[]} missing={missing} setMissing={setMissing} /></Page>
  }
  return (
    <Load query={products}>
      {(list) => {
        const product = list.find((p) => p.id === id)
        if (product === undefined) return <Page title="Product not found" back={back}><Work><p>This product no longer exists.</p></Work></Page>
        const mine = (own.data ?? []).filter((o) => product.product_variants.some((s) => s.id === o.variant_id))
        const key = [product.version, ...product.product_variants.map((s) => `${s.id}.${String(s.version)}.${String(s.variant_prices?.version ?? 0)}.${String(s.variant_mm_prices?.version ?? 0)}.${String(s.variant_sm_prices?.version ?? 0)}.${String(s.variant_restrictions.length)}`)].join('|')
        return <Page title={product.name} back={back}><ProductForm key={key} product={product} own={mine} zones={zones.data ?? []} missing={missing} setMissing={setMissing} /></Page>
      }}
    </Load>
  )
}

const oldNew = (kobo: number | null, scope: string): string => (kobo === null ? (scope === 'own' ? 'Base price' : 'None') : money(kobo))

export const PriceHistory = (): ReactElement => {
  const products = useCatalogue()
  const [search] = useSearchParams()
  const [filter, setFilter] = useState({ product: '', customer: search.get('customer') ?? '', kind: '', from: '', to: '' })
  const history = usePriceHistory(filter)
  const set = (changes: Partial<typeof filter>): void => { setFilter((now) => ({ ...now, ...changes })) }
  const download = (list: readonly Change[]): void => {
    downloadCsv('price-history.csv', [
      ['When', 'Staff member', 'Product', 'Size', 'Whose price', 'Kind', 'Old (NGN)', 'New (NGN)', 'Reason'],
      ...list.map((c) => [lagosTime(c.at), c.by_name, c.product_name, c.size_label, c.whose, kindWords[c.kind], c.old_kobo === null ? oldNew(null, c.scope) : { amount: c.old_kobo }, c.new_kobo === null ? oldNew(null, c.scope) : { amount: c.new_kobo }, c.reason ?? '']),
    ])
  }
  return (
    <Page title="Price history">
      <ProductsNav />
      <Work>
        <p className="muted">Every price set, changed or removed, newest first. Nobody can edit or delete it.</p>
        <div className="history-filters">
          <SelectInput label="Product" size="m" options={[['', 'All products'], ...(products.data ?? []).map((p) => [p.id, p.name] as const)]} value={filter.product} change={(product) => { set({ product }) }} />
          <TextInput label="Customer" size="m" type="search" help={'"Base" for base prices.'} value={filter.customer} change={(customer) => { set({ customer }) }} />
          <SelectInput label="Kind" size="s" options={[['', 'All kinds'], ...kinds.map((k) => [k, kindWords[k]] as const)]} value={filter.kind} change={(kind) => { set({ kind }) }} />
          <DateInput label="From" value={filter.from} change={(from) => { set({ from }) }} />
          <DateInput label="To" value={filter.to} change={(to) => { set({ to }) }} />
        </div>
        <Load query={history}>
          {(list) => (
            <>
              <div className="actions"><button type="button" className="button button-secondary" disabled={list.length === 0} onClick={() => { download(list) }}>Download CSV</button></div>
              {list.length === 0 ? <p className="muted">No price changes match.</p> : (
                <div className="table-box" tabIndex={0} role="region" aria-label="Price history table">
                  <table className="table history-table">
                    <thead><tr><th scope="col">When</th><th scope="col">Staff member</th><th scope="col">Product and size</th><th scope="col">Whose price</th><th scope="col">Kind</th><th scope="col" className="num">Old</th><th scope="col" className="num">New</th><th scope="col">Reason</th></tr></thead>
                    <tbody>
                      {list.map((c) => (
                        <tr key={c.id}>
                          <td data-label="When">{lagosTime(c.at)}</td>
                          <td data-label="Staff member">{c.by_name}</td>
                          <th scope="row">{c.product_name}, {c.size_label}</th>
                          <td data-label="Whose price">{c.whose}</td>
                          <td data-label="Kind">{kindWords[c.kind]}</td>
                          <td data-label="Old" className="num">{oldNew(c.old_kobo, c.scope)}</td>
                          <td data-label="New" className="num">{oldNew(c.new_kobo, c.scope)}</td>
                          <td data-label="Reason">{c.reason ?? 'None'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </Load>
      </Work>
    </Page>
  )
}
