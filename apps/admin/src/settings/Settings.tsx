import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { Field } from '@charis/shared/components/Field'
import { FormRow, RowActions } from '@charis/shared/components/Layout'
import { actedSchema, call, type Act } from '@charis/shared/lib/call'
import { lagosTime } from '@charis/shared/lib/dates'
import { parseNaira } from '@charis/shared/lib/money'
import { unitSchema } from '@charis/shared/lib/status'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { Link, Navigate, NavLink, useParams } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { db, projectUrl } from '../auth/client'
import { acts, useAdmins, useBankReady, useHistory, useNames, usePlaces, useProducts, useSettings, useZones, type Product, type Settings as Saved, type Zone } from '../data'
import { needed, say } from '../ui/check'
import { AreaInput, Facts, MoneyInput, SelectInput, TextInput, Tick } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page } from '../ui/Page'
import { useNotice } from '../ui/notice'
import { SectionSaves, useSaveSections, useSectionSave } from '../ui/sectionSaves'
import { useAction } from '../ui/useAction'
import { naira, reloaded } from './form'
import { historyRow, type HistoryChange, type HistoryNames } from './history'
import { Panel } from './Panel'
import { Prices } from './Prices'
import './settings.css'

const sections = [['general', 'General'], ['bank', 'Bank account'], ['products', 'Products'], ['prices', 'Prices'], ['zones', 'Delivery zones'], ['places', 'Places'], ['admins', 'Admins'], ['history', 'Change history']] as const

const whole = (text: string): number | null => (/^\d{1,6}$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null)

const start = (saved: Saved): Readonly<{ days: string; contact_phone: string; contact_email: string; seller_legal_name: string; seller_rc_number: string; seller_address: string; charis_tin: string; recipients: string }> =>
  ({ days: String(saved.lead_time_days), contact_phone: saved.contact_phone ?? '', contact_email: saved.contact_email ?? '', seller_legal_name: saved.seller_legal_name ?? '', seller_rc_number: saved.seller_rc_number ?? '', seller_address: saved.seller_address ?? '', charis_tin: saved.charis_tin ?? '', recipients: saved.notification_recipients.join('\n') })

const General = ({ saved }: Readonly<{ saved: Saved }>): ReactElement => {
  const [v, setV] = useState(() => start(saved))
  const action = useAction()
  const set = (changes: Partial<typeof v>): void => { setV((now) => ({ ...now, ...changes })) }
  const recipients = v.recipients.split(/[\s,;]+/).filter((r) => r !== '')
  const save = (): void => {
    const missing = { ...needed({ contact_phone: v.contact_phone, contact_email: v.contact_email, seller_legal_name: v.seller_legal_name, seller_rc_number: v.seller_rc_number, seller_address: v.seller_address }), ...((whole(v.days) ?? 0) < 7 ? { lead_time_days: 'invalid' } : {}), ...(recipients.length === 0 ? { notification_recipients: 'invalid' } : {}) }
    action.setErrors(missing)
    if (Object.keys(missing).length === 0) action.run(acts.settings({ lead_time_days: Number(v.days), contact_phone: v.contact_phone, contact_email: v.contact_email, seller_legal_name: v.seller_legal_name, seller_rc_number: v.seller_rc_number, seller_address: v.seller_address, charis_tin: v.charis_tin.trim() === '' ? null : v.charis_tin, notification_recipients: recipients }, saved.version))
  }
  const e = action.errors
  const unit = useId()
  return (
    <Panel title="General" form>
      <div className="form">
        {action.notice}
        <Field label="Lead time" error={say(e, 'lead_time_days', 'Enter 7 or more')} help="At least 7. Changes never move an order already confirmed.">
          {(props) => <span className="unit"><input {...props} aria-describedby={[unit, props['aria-describedby'] ?? ''].join(' ').trim()} className="num" inputMode="numeric" autoComplete="off" value={v.days} onChange={(event) => { set({ days: event.target.value }) }} /><span id={unit}>calendar days</span></span>}
        </Field>
        <div className="panel-section">
          <h3>Seller details on invoices</h3>
          <TextInput label="Seller legal name" value={v.seller_legal_name} change={(seller_legal_name) => { set({ seller_legal_name }) }} error={say(e, 'seller_legal_name', 'This cannot be empty')} />
          <FormRow>
            <TextInput label="RC number" size="s" value={v.seller_rc_number} change={(seller_rc_number) => { set({ seller_rc_number }) }} error={say(e, 'seller_rc_number', 'This cannot be empty')} />
            <TextInput label="Charis TIN (optional)" size="s" value={v.charis_tin} change={(charis_tin) => { set({ charis_tin }) }} error={say(e, 'charis_tin', 'Check the TIN: up to 40 characters')} />
          </FormRow>
          <p className="field-help">The TIN is printed on supermarket invoices and receipts when it is filled in. Leave it empty to leave it off. Invoices already issued keep what they show.</p>
          <AreaInput label="Seller address" value={v.seller_address} change={(seller_address) => { set({ seller_address }) }} error={say(e, 'seller_address', 'This cannot be empty')} />
        </div>
        <div className="panel-section">
          <h3>Contact</h3>
          <FormRow>
            <TextInput label="Contact phone" type="tel" size="s" value={v.contact_phone} change={(contact_phone) => { set({ contact_phone }) }} error={say(e, 'contact_phone', 'This cannot be empty')} />
            <TextInput label="Contact email" type="email" size="m" value={v.contact_email} change={(contact_email) => { set({ contact_email }) }} error={say(e, 'contact_email', 'This cannot be empty')} />
          </FormRow>
          <AreaInput label="Notification recipients" size="l" help="One email per line." value={v.recipients} change={(next) => { set({ recipients: next }) }} error={say(e, 'notification_recipients', 'Enter at least one email address, and check each one')} />
        </div>
        <div className="actions">
          <button type="button" className="button" data-bottom-cta disabled={action.busy} onClick={save}>Save</button>
          <button type="button" className="button-link" disabled={action.busy} onClick={() => { setV(start(saved)); action.setErrors({}) }}>Undo changes</button>
        </div>
      </div>
    </Panel>
  )
}

const Bank = ({ saved }: Readonly<{ saved: Saved }>): ReactElement => {
  const ready = useBankReady()
  const [bank, setBank] = useState('')
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const action = useAction()
  const save = (): void => {
    const missing = { ...needed({ bank, name }), ...(/^\d{10}$/.test(number.trim()) ? {} : { number: 'invalid' }) }
    action.setErrors(missing)
    if (Object.keys(missing).length === 0) action.run(acts.bank(bank, name, number, saved.version))
  }
  return (
    <Panel title="Bank account" form>
      <p className="muted">Distributors see this account only while it equals the one approved by the lead developer.</p>
      {ready.data === true ? <Badge words="Ready. Matches the approved account." look="confirmed" /> : ready.data === false ? <div className="panel panel-error" role="alert">Ordering is paused. The account does not match the approved one. Enter the approved one.</div> : null}
      <Facts rows={[['Bank', saved.bank_name ?? 'Not set'], ['Account name', saved.bank_account_name ?? 'Not set'], ['Account number', saved.bank_account_number ?? 'Not set']]} />
      <div className="form panel-section">
        <h3>Enter the approved account</h3>
        {action.notice}
        <TextInput label="Bank" value={bank} change={setBank} error={say(action.errors, 'bank', 'Enter the bank')} />
        <TextInput label="Account name" value={name} change={setName} error={say(action.errors, 'name', 'Enter the account name')} />
        <TextInput label="Account number" size="s" mode="numeric" value={number} change={setNumber} error={say(action.errors, 'number', 'Enter the 10 digits')} />
        <button type="button" data-bottom-cta className="button" disabled={action.busy} onClick={save}>Save account</button>
        <p className="muted">Only the lead developer can approve a different account. Every attempt is recorded.</p>
      </div>
    </Panel>
  )
}

type Variant = Product['product_variants'][number]
const units = [['', 'Choose'], ['unit', 'Unit'], ['pack', 'Pack'], ['carton', 'Carton']] as const

const rulesOf = (variant: Variant | null): Readonly<{ label: string; unit: string; units: string; min: string; step: string; available: boolean }> =>
  ({ label: variant?.label ?? '', unit: variant?.ordering_unit ?? '', units: variant?.units_per_ordering_unit?.toString() ?? '', min: variant?.min_qty?.toString() ?? '', step: variant?.qty_increment?.toString() ?? '', available: variant?.available ?? false })

const VariantForm = ({ productId, variant, zones, done }: Readonly<{ productId: string; variant: Variant | null; zones: readonly Zone[]; done?: () => void }>): ReactElement => {
  const [v, setV] = useState(rulesOf(variant))
  const [ruleVersion, setRuleVersion] = useState(variant?.version ?? null)
  const action = useAction((acted) => { if (typeof acted.version === 'number') setRuleVersion(acted.version); done?.() })
  const restrict = useAction()
  const { show } = useNotice()
  const handledRules = useRef<unknown>(null)
  useEffect(() => {
    if (variant === null) return
    if (action.result?.result === 'stale' && handledRules.current !== action.result) {
      handledRules.current = action.result
      setV(rulesOf(variant))
      setRuleVersion(variant.version)
      show({ look: 'waiting', words: reloaded })
    }
  }, [action.result, variant, show])
  const set = (changes: Partial<typeof v>): void => { setV((now) => ({ ...now, ...changes })) }
  const e = action.errors
  const save = async (): Promise<boolean> => {
    const missing = { ...needed({ label: v.label }) }
    action.setErrors(missing)
    if (Object.keys(missing).length > 0) return false
    const fields = { label: v.label, ordering_unit: unitSchema.safeParse(v.unit).data ?? null, units_per_ordering_unit: whole(v.units), min_qty: whole(v.min), qty_increment: whole(v.step), available: v.available }
    const act: Act = (client) => variant === null ? call(client, actedSchema, 'create_variant', { product_id: productId, fields }) : call(client, actedSchema, 'update_variant', { id: variant.id, fields, expected_version: ruleVersion })
    return action.runAsync(act)
  }
  const blank = rulesOf(variant)
  useSectionSave({ changed: () => (variant === null ? [v.label, v.unit, v.units, v.min, v.step].some((x) => x.trim() !== '') : JSON.stringify(v) !== JSON.stringify(blank)), save })
  return (
    <fieldset className="panel-section variant">
      <legend>{variant === null ? 'Add a size' : variant.label}</legend>
      {variant === null && <p className="muted">A size is the pack you sell, for example a 500 ml bottle or a 1 kg pouch. If the product comes in only one pack, add just that one. Press Save product at the bottom to save it.</p>}
      {action.notice}
      <FormRow>
        <TextInput label="Size or variant" size="m" help={'The pack, as written on it. For example "500 ml bottle" or "1 kg pouch".'} value={v.label} change={(label) => { set({ label }) }} error={say(e, 'label', e['label'] === 'taken' ? 'This product already has that variant' : 'Enter the size or variant')} />
        <SelectInput label="Sold per" size="m" help="How distributors order it: one at a time (Unit), by the pack or by the carton." options={units} value={v.unit} change={(unit) => { const found = unitSchema.safeParse(unit); set({ unit: found.success ? found.data : '' }) }} error={say(e, 'ordering_unit', 'Choose how it is sold')} />
      </FormRow>
      <FormRow>
        <TextInput label="Units in each" size="s" help="How many bottles or pouches are in one pack or carton. Enter 1 if sold one at a time." number mode="numeric" value={v.units} change={(value) => { set({ units: value }) }} error={say(e, 'units_per_ordering_unit', 'Enter a whole number')} />
        <TextInput label="Minimum" size="s" help="The fewest a distributor can order in one go, for example 5 cartons." number mode="numeric" value={v.min} change={(min) => { set({ min }) }} error={say(e, 'min_qty', 'Enter a whole number')} />
        <TextInput label="Step" size="s" help="Order in multiples of this. 1 allows any number; 5 allows 5, 10, 15 and so on." number mode="numeric" value={v.step} change={(step) => { set({ step }) }} error={say(e, 'qty_increment', 'Enter a whole number')} />
      </FormRow>
      {variant !== null && <Tick checked={v.available} change={(available) => { set({ available }) }} error={say(e, 'price_kobo', 'Set a distributor price first')}>Available to order</Tick>}
      {variant !== null && <p className="muted">Tick to let distributors order this size, then press Save product at the bottom. It needs a distributor price first.</p>}
      {variant !== null && (
        <>
          <p className="muted">The distributor and supermarket prices are set in <Link to="/settings/prices">Prices</Link>.</p>
          {zones.length > 0 && (
            <fieldset className="ticks" disabled={restrict.busy}>
              <legend>Cannot be delivered to (saved when ticked)</legend>
              {restrict.notice}
              {zones.map((z) => <Tick key={z.id} checked={variant.variant_restrictions.some(({ zone_id }) => zone_id === z.id)} change={(restricted) => { restrict.run((client) => call(client, actedSchema, 'set_variant_restriction', { variant_id: variant.id, zone_id: z.id, restricted })) }}>{z.state}{z.locations === null ? '' : `, ${z.locations.city_lga}`}</Tick>)}
            </fieldset>
          )}
        </>
      )}
    </fieldset>
  )
}

type ProductProps = Readonly<{ product: Product | null; zones: readonly Zone[]; done?: () => void }>

const ProductForm = (props: ProductProps): ReactElement => <SectionSaves><ProductFields {...props} /></SectionSaves>

const ProductFields = ({ product, zones, done }: ProductProps): ReactElement => {
  const saveSizes = useSaveSections()
  const [sizesBusy, setSizesBusy] = useState(false)
  const [sizesFailed, setSizesFailed] = useState(false)
  const [v, setV] = useState({ name: product?.name ?? '', category: product?.category ?? '', description: product?.description ?? '', image: product?.image_path ?? '', active: product?.active ?? false })
  const action = useAction(done)
  const set = (changes: Partial<typeof v>): void => { setV((now) => ({ ...now, ...changes })) }
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const path = `${crypto.randomUUID()}.${file.type === 'image/png' ? 'png' : 'jpg'}`
      const { error } = await db.storage.from('product-images').upload(path, file, { contentType: file.type })
      if (error !== null) throw error
      return path
    },
    onSuccess: (image) => { set({ image }) },
  })
  const save = async (): Promise<void> => {
    const missing = needed({ name: v.name, category: v.category })
    action.setErrors(missing)
    if (Object.keys(missing).length > 0) return
    setSizesBusy(true)
    setSizesFailed(false)
    const sizes = await saveSizes()
    setSizesBusy(false)
    setSizesFailed(!sizes)
    if (!sizes) return
    const fields = { name: v.name, category: v.category, description: v.description, image_path: v.image, active: v.active }
    // Only the sizes changed: the product itself is left as it is, so its form is not reloaded.
    if (product !== null && fields.name === product.name && fields.category === product.category && fields.description === (product.description ?? '') && fields.image_path === (product.image_path ?? '') && fields.active === product.active) return
    action.run((client) => product === null ? call(client, actedSchema, 'create_product', { fields }) : call(client, actedSchema, 'update_product', { id: product.id, fields, expected_version: product.version }))
  }
  return (
    <div className="form">
      {action.notice}
      <FormRow>
        <TextInput label="Product name" value={v.name} change={(name) => { set({ name }) }} error={say(action.errors, 'name', 'Enter the name')} />
        <TextInput label="Category" size="s" help={'A group name, for example "Cereal".'} value={v.category} change={(category) => { set({ category }) }} error={say(action.errors, 'category', 'Enter the category')} />
      </FormRow>
      <AreaInput label="Description" value={v.description} change={(description) => { set({ description }) }} />
      {v.image !== '' && <img className="thumb" src={`${projectUrl}/storage/v1/object/public/product-images/${v.image}`} alt="" />}
      <div className="field"><label htmlFor={`image-${product?.id ?? 'new'}`}>Image (JPG or PNG)</label><input id={`image-${product?.id ?? 'new'}`} type="file" accept="image/jpeg,image/png" onChange={(event) => { const file = event.target.files?.[0]; if (file !== undefined) upload.mutate(file) }} /></div>
      {upload.isPending && <p role="status">Uploading…</p>}
      {upload.isSuccess && <p role="status">Uploaded. Press Save to use it.</p>}
      {upload.isError && <div className="panel panel-error" role="alert">The image was not uploaded. Use a JPG or PNG up to 10 MB.</div>}
      {product !== null && <Tick checked={v.active} change={(active) => { set({ active }) }}>Shown to distributors</Tick>}
      {product !== null && <p className="muted">Tick to show this product in the distributor shop. Its sizes below still need to be available to order. Save product at the bottom saves the product and every size together.</p>}
      {product !== null && [...product.product_variants].sort((a, b) => a.label.localeCompare(b.label)).map((variant) => <VariantForm key={variant.id} productId={product.id} variant={variant} zones={zones} />)}
      {product !== null && <VariantForm key={`new-${String(product.product_variants.length)}`} productId={product.id} variant={null} zones={zones} />}
      {sizesFailed && <p className="field-error" role="alert">Not saved yet. Fix the size marked in red above, then press Save product again.</p>}
      <div className="actions"><button type="button" data-bottom-cta className="button" disabled={action.busy || upload.isPending || sizesBusy} onClick={() => { void save() }}>{product === null ? 'Add product' : 'Save product'}</button></div>
    </div>
  )
}

const Products = (): ReactElement => {
  const products = useProducts()
  const zones = useZones()
  return (
    <Load query={products}>
      {(list) => (
        <>
          <Panel title="Products">
            <div className="muted">
              <p><strong>How to put a product on sale</strong></p>
              <ol>
                <li>Add the product at the bottom of this page: name, group and picture.</li>
                <li>Open it and add each pack you sell (a size), with how it is packed and the smallest order. Press Save product.</li>
                <li>Set its price in <Link to="/settings/prices">Prices</Link>.</li>
                <li>Come back, tick Available to order on the size and Shown to distributors on the product, and press Save product.</li>
              </ol>
            </div>
            {list.length === 0 ? <p className="muted">No products yet. Add the first below.</p> : (
              <ul className="product-list" aria-label="Products">
                {list.map((p) => (
                  <li key={p.id}>
                    <details className="product-row">
                      <summary><strong>{p.name}</strong><span className="muted">{p.category}</span>{!p.active && <Badge words="Hidden" look="awaiting" />}</summary>
                      <ProductForm key={p.version} product={p} zones={zones.data ?? []} />
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Add product" form><ProductForm key={`new-${String(list.length)}`} product={null} zones={[]} /></Panel>
        </>
      )}
    </Load>
  )
}

const ZoneRow = ({ zone }: Readonly<{ zone: Zone }>): ReactElement => {
  const [charge, setCharge] = useState(naira(zone.charge_kobo))
  const [enabled, setEnabled] = useState(zone.enabled)
  const action = useAction()
  const id = useId()
  const name = `${zone.state}, ${zone.locations?.city_lga ?? 'whole state'}`
  const save = (): void => {
    const value = charge.trim() === '' ? null : parseNaira(charge)
    if (charge.trim() !== '' && value === null) { action.setErrors({ charge_kobo: 'invalid' }); return }
    action.run((client) => call(client, actedSchema, 'update_zone', { id: zone.id, fields: { charge_kobo: value, enabled }, expected_version: zone.version }))
  }
  const error = say(action.errors, 'charge_kobo', 'Enter the charge in naira')
  return (
    <>
      <tr>
        <td><strong>{name}</strong></td>
        <td data-label="Delivery charge (₦)">
          <div className="field field-s">
            <label className="visually-hidden" htmlFor={id}>Delivery charge, {name} (₦)</label>
            <input id={id} className="num" inputMode="decimal" autoComplete="off" value={charge} aria-invalid={error === undefined ? undefined : true} aria-describedby={error === undefined ? undefined : `${id}-error`} onChange={(event) => { setCharge(event.target.value) }} />
            {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
          </div>
        </td>
        <td><Tick checked={enabled} change={setEnabled}>Enabled</Tick></td>
        <RowActions><button type="button" className="button" aria-label={`Save ${name}`} disabled={action.busy} onClick={save}>Save</button></RowActions>
      </tr>
      {action.notice !== null && <tr className="row-note"><td colSpan={4}>{action.notice}</td></tr>}
    </>
  )
}

const Zones = (): ReactElement => {
  const zones = useZones()
  const places = usePlaces()
  const [state, setState] = useState('')
  const [place, setPlace] = useState('')
  const [charge, setCharge] = useState('')
  const action = useAction(() => { setState(''); setPlace(''); setCharge('') })
  const states = [...new Set(places.data?.map((p) => p.state) ?? [])]
  const add = (): void => {
    const value = charge.trim() === '' ? null : parseNaira(charge)
    const bad = { ...needed({ state }), ...(charge.trim() !== '' && value === null ? { charge_kobo: 'invalid' } : {}) }
    action.setErrors(bad)
    if (Object.keys(bad).length === 0) action.run((client) => call(client, actedSchema, 'create_zone', { fields: { state, location_id: place === '' ? null : Number(place), charge_kobo: value, enabled: false } }))
  }
  return (
    <Panel title="Delivery zones">
      <p className="muted">A city row wins over its state. No row, no charge or disabled means no delivery there. An empty charge means not known, so no delivery there.</p>
      <Load query={zones}>
        {(list) => list.length === 0 ? <p className="muted">No zones yet. Add the first below.</p> : (
          <table className="table table-fields zone-table">
            <thead><tr><th scope="col">Zone</th><th scope="col">Delivery charge (₦)</th><th scope="col"><span className="visually-hidden">Enabled</span></th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>{list.map((z) => <ZoneRow key={`${z.id}-${String(z.version)}`} zone={z} />)}</tbody>
          </table>
        )}
      </Load>
      <div className="form panel-section">
        <h3>Add zone</h3>
        {action.notice}
        <FormRow>
          <SelectInput label="State or FCT" options={[['', 'Choose'], ...states.map((s) => [s, s] as const)]} value={state} change={(next) => { setState(next); setPlace('') }} error={say(action.errors, 'state', action.errors['state'] === 'taken' ? 'That zone is already here' : 'Choose a state')} />
          <SelectInput label="City / LGA" options={[['', 'Whole state'], ...(places.data ?? []).filter((p) => p.state === state).map((p) => [String(p.id), p.city_lga] as const)]} value={place} change={setPlace} />
        </FormRow>
        <MoneyInput label="Delivery charge (₦)" value={charge} change={setCharge} error={say(action.errors, 'charge_kobo', 'Enter the charge in naira')} />
        <button type="button" data-bottom-cta className="button" disabled={action.busy} onClick={add}>Add zone</button>
      </div>
    </Panel>
  )
}

const Places = (): ReactElement => {
  const places = usePlaces()
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const action = useAction(() => { setCity('') })
  const states = [...new Set(places.data?.map((p) => p.state) ?? [])]
  return (
    <Panel title="Add a missing place" form>
      <div className="form">
        {action.notice}
        <FormRow>
          <SelectInput label="State or FCT" options={[['', 'Choose'], ...states.map((s) => [s, s] as const)]} value={state} change={setState} error={say(action.errors, 'state', 'Choose a state')} />
          <TextInput label="City / LGA" size="m" value={city} change={setCity} error={say(action.errors, 'city_lga', action.errors['city_lga'] === 'taken' ? 'That place is already listed' : 'Enter the place')} />
        </FormRow>
        <button type="button" data-bottom-cta className="button" disabled={action.busy} onClick={() => { const bad = needed({ state, city_lga: city }); action.setErrors(bad); if (Object.keys(bad).length === 0) action.run((client) => call(client, actedSchema, 'create_location', { state, city_lga: city })) }}>Add place</button>
      </div>
    </Panel>
  )
}

type Admin = Readonly<{ user_id: string; display_name: string; email: string; status: string }>

const RemoveAccess = ({ admin: a, close }: Readonly<{ admin: Admin; close: () => void }>): ReactElement => {
  const action = useAction()
  const [reason, setReason] = useState('')
  const [asking, setAsking] = useState(false)
  const check = (): boolean => {
    const bad = needed({ reason })
    action.setErrors(bad)
    return Object.keys(bad).length === 0
  }
  return (
    <div className="stack">
      {action.notice}
      <AreaInput label={`Reason for removing ${a.display_name} (sent to the project owner)`} value={reason} change={setReason} disabled={action.busy || asking} error={say(action.errors, 'reason', 'Write the reason')} />
      <div className="actions">
        <Confirm action="Remove access" confirm="Remove access now" destructive busy={action.busy} check={check} onOpen={setAsking} run={() => { action.run(acts.removeAdmin(a.user_id, reason)) }}>
          <p>Check before you save: remove <strong>{a.display_name}</strong>, {a.email}. They are signed out at once. Only the lead developer can add them back.</p>
        </Confirm>
        {!asking && <button type="button" className="button-link" disabled={action.busy} onClick={close}>Cancel</button>}
      </div>
    </div>
  )
}

const adminBadge = (status: string): Readonly<{ words: string; look: 'confirmed' | 'review' | 'awaiting' }> =>
  status === 'active' ? { words: 'Active', look: 'confirmed' } : status === 'enrolling' ? { words: 'Waiting for access', look: 'review' } : { words: 'Removed', look: 'awaiting' }

const AdminRow = ({ admin: a, me }: Readonly<{ admin: Admin; me: string | null }>): ReactElement => {
  const [removing, setRemoving] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const close = (): void => { setRemoving(false); setTimeout(() => { opener.current?.focus() }, 0) }
  return (
    <>
      <tr>
        <td><strong>{a.display_name}</strong><span className="second-line">{a.email}</span></td>
        <td><Badge {...adminBadge(a.status)} /></td>
        <RowActions>{a.user_id === me ? <span className="muted">You</span> : a.status !== 'removed' && !removing && <button ref={opener} type="button" className="button-link button-link-danger" aria-label={`Remove access for ${a.display_name}, ${a.email}`} onClick={() => { setRemoving(true) }}>Remove access</button>}</RowActions>
      </tr>
      {removing && a.status !== 'removed' && <tr className="row-note row-editing"><td colSpan={3}><RemoveAccess admin={a} close={close} /></td></tr>}
    </>
  )
}

const Admins = (): ReactElement => {
  const admins = useAdmins()
  const account = useAccount()
  const me = account.state === 'staff' ? account.userId : null
  return (
    <Panel title="Admins">
      <Load query={admins}>
        {(list) => (
          <table className="table table-cards" aria-label="Admins">
            <thead><tr><th scope="col">Admin</th><th scope="col">Status</th><th scope="col" className="row-actions"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>{list.map((a) => <AdminRow key={a.user_id} admin={a} me={me} />)}</tbody>
          </table>
        )}
      </Load>
      <p className="muted">The lead developer adds and recovers admins. The last admin cannot be removed.</p>
    </Panel>
  )
}

const History = (): ReactElement => {
  const history = useHistory()
  const name = useNames()
  const products = useProducts()
  const zones = useZones()
  const places = usePlaces()
  const allVariants = (products.data ?? []).flatMap((p) => p.product_variants.map((v) => ({ id: v.id, words: `${p.name}, ${v.label}` })))
  const names: HistoryNames = {
    product: (id) => products.data?.find((p) => p.id === id)?.name,
    variant: (id) => allVariants.find((v) => v.id === id)?.words,
    zone: (id) => { const z = zones.data?.find((x) => x.id === id); return z === undefined ? undefined : `${z.state}${z.locations === null ? '' : `, ${z.locations.city_lga}`}` },
    place: (id) => { const p = places.data?.find((x) => x.id === id); return p === undefined ? undefined : p.city_lga },
    person: name,
  }
  const lines = (changes: readonly HistoryChange[], side: 'before' | 'after'): ReactElement => <>{changes.map((c) => <div key={c.field}>{c.field}: {c[side]}</div>)}</>
  return (
    <Panel title="Change history">
      {(products.isPending || zones.isPending || places.isPending) && <p className="muted" role="status">Loading the names of products, zones and places…</p>}
      {(products.isError || zones.isError || places.isError) && <div className="panel panel-error" role="alert">Could not load the names of products, zones and places, so the history is not shown. <button type="button" className="button button-secondary" onClick={() => { void products.refetch(); void zones.refetch(); void places.refetch() }}>Try again</button></div>}
      {products.isSuccess && zones.isSuccess && places.isSuccess && <Load query={history}>
        {(list) => list.length === 0 ? <p className="muted">Nothing here yet.</p> : (
          <div className="table-box table-scope" tabIndex={0} role="region" aria-label="Change history table">
            <table className="table table-cards table-wide history-table">
              <caption>Newest first, WAT. One row for each change.</caption>
              <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
              <tbody>
                {list.map((h) => ({ h, row: historyRow(h, names) })).map(({ h, row }) => row === null ? null : (
                  <tr key={h.id}><td>{lagosTime(h.at)}</td><td className="nowrap">{/^[0-9a-f-]{36}$/.test(h.actor) ? name(h.actor) : 'Lead developer'}</td><td className="card-name"><strong>{row.what}</strong><div>{row.kind}</div></td><td><span className="card-only">Before: </span>{row.kind === 'Added' || row.kind === 'Refused' ? 'None' : lines(row.changes, 'before')}</td><td><span className="card-only">After: </span>{row.kind === 'Removed' ? 'None' : lines(row.changes, 'after')}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>}
    </Panel>
  )
}

export const Settings = (): ReactElement => {
  const section = useParams()['section'] ?? ''
  const settings = useSettings()
  if (!sections.some(([key]) => key === section)) return <Navigate to="/settings/general" replace />
  const inner = (): ReactElement => {
    switch (section) {
      case 'products': return <Products />
      case 'prices': return <Prices />
      case 'zones': return <Zones />
      case 'places': return <Places />
      case 'admins': return <Admins />
      case 'history': return <History />
      default: return <Load query={settings}>{(saved) => section === 'bank' ? <Bank saved={saved} /> : <General key={saved.version} saved={saved} />}</Load>
    }
  }
  return (
    <Page title="Settings">
      <div className="settings">
        <nav className="side" aria-label="Settings sections">{sections.map(([key, words]) => <NavLink key={key} to={`/settings/${key}`}>{words}</NavLink>)}</nav>
        <div className="stack">{inner()}</div>
      </div>
    </Page>
  )
}
