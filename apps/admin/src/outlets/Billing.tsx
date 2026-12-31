import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { FormRow } from '@charis/shared/components/Layout'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { AreaInput, SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { phoneShown, send, useSmAccount, useSmAccounts, useStates, type SmAccount } from '../supermarkets/data'
import { fieldError, useRun } from '../supermarkets/run'
import { useSectionSave } from '../ui/sectionSaves'
import { useOutletBranch, type Outlet } from './data'
import { CustomerPrices, type Picked } from '../products/CustomerPrices'

type Fields = Readonly<{ name: string; contact_name: string; phone: string; email: string; billing_address: string; state: string; internal_note: string }>
type Errors = Readonly<Record<string, string>>

const fromShop = (o: Outlet): Fields => ({ name: o.name ?? '', contact_name: '', phone: phoneShown(o.phone_e164), email: o.email ?? '', billing_address: o.address ?? '', state: o.state ?? '', internal_note: '' })
const fromAccount = (a: SmAccount): Fields => ({ name: a.name, contact_name: a.contact_name ?? '', phone: phoneShown(a.phone_e164), email: a.email ?? '', billing_address: a.billing_address, state: a.state, internal_note: a.internal_note ?? '' })

const BillingFields = ({ f, set, errors }: Readonly<{ f: Fields; set: (key: keyof Fields) => (value: string) => void; errors: Errors }>): ReactElement => {
  const states = useStates()
  return (
    <>
      <TextInput label="Name on invoices" value={f.name} change={set('name')} error={fieldError(errors, 'name')} />
      <FormRow>
        <TextInput label="Billing contact (optional)" value={f.contact_name} change={set('contact_name')} error={fieldError(errors, 'contact_name')} />
        <TextInput label="Billing phone (optional)" type="tel" size="s" value={f.phone} change={set('phone')} error={fieldError(errors, 'phone')} />
      </FormRow>
      <TextInput label="Billing email (optional)" type="email" value={f.email} change={set('email')} error={fieldError(errors, 'email')} />
      <AreaInput label="Billing address" value={f.billing_address} change={set('billing_address')} error={fieldError(errors, 'billing_address')} />
      <SelectInput label="Billing state" value={f.state} change={set('state')} options={[['', 'Choose a state'], ...(states.data ?? []).map((s) => [s, s] as const)]} error={fieldError(errors, 'state')} />
      <AreaInput label="Billing note (staff only)" value={f.internal_note} change={set('internal_note')} error={fieldError(errors, 'internal_note')} />
    </>
  )
}

const Start = ({ outlet }: Readonly<{ outlet: Outlet }>): ReactElement => {
  const [on, setOn] = useState(false)
  const [pays, setPays] = useState<'self' | 'head'>('head')
  const [head, setHead] = useState('')
  const [headMissing, setHeadMissing] = useState(false)
  const [f, setF] = useState<Fields>(fromShop(outlet))
  const accounts = useSmAccounts()
  const run = useRun('Saved. This shop now buys from Charis.')
  const set = (key: keyof Fields) => (value: string): void => { setF({ ...f, [key]: value }) }
  const duplicate = run.reply?.result === 'duplicate'
  const [which, setWhich] = useState<'base' | 'own'>('base')
  const [picked, setPicked] = useState<readonly Picked[]>([])
  const [bad, setBad] = useState(0)
  const [marked, setMarked] = useState(false)
  const own = pays === 'self' && which === 'own' && picked.length > 0
  const refused = Object.keys(run.errors).flatMap((field) => {
    const at = /^changes\.(\d+)\./.exec(field)
    const p = at === null ? undefined : picked[Number(at[1])]
    return p === undefined ? [] : [{ variant_id: p.variant_id, kind: p.kind }]
  })
  const save = async (confirm: boolean): Promise<boolean> => {
    if (pays === 'head' && head === '') { setHeadMissing(true); return false }
    setHeadMissing(false)
    if (pays === 'self' && which === 'own' && bad > 0) { setMarked(true); return false }
    const args = { outlet_id: outlet.id, fields: f, head_account_id: pays === 'head' ? head : null, expected_version: null, confirm_duplicate: confirm }
    return run.goAsync(() => (own ? send('save_outlet_billing_with_prices', { ...args, prices: picked.map((x) => ({ variant_id: x.variant_id, price_kobo: x.price_kobo })) }) : send('save_outlet_billing', args)))
  }
  const headName = accounts.data?.find((a) => a.id === head)?.name
  useSectionSave({ changed: () => on, save: () => save(false) })
  return (
    <section className="work-panel" aria-labelledby={`${outlet.id}-buys`}>
      <h2 id={`${outlet.id}-buys`}>Buys from Charis</h2>
      <p className="muted">Tick this only for a shop that orders from Charis and gets Charis invoices. Shops supplied only by distributors stay unticked.</p>
      <label className="check"><input type="checkbox" checked={on} onChange={(event) => { setOn(event.target.checked) }} /><span>This shop buys from Charis</span></label>
      {on && (
        <form className="form" onSubmit={(event: SubmitEvent) => { event.preventDefault() }}>
          <fieldset className="field">
            <legend>How it is billed</legend>
            <label className="check"><input type="radio" name="pays" checked={pays === 'head'} onChange={() => { setPays('head') }} /><span>Add it as a branch of a supermarket that already buys from Charis (that supermarket pays)</span></label>
            <label className="check"><input type="radio" name="pays" checked={pays === 'self'} onChange={() => { setPays('self') }} /><span>It is a new supermarket and pays its own invoices</span></label>
          </fieldset>
          {pays === 'self' ? <BillingFields f={f} set={set} errors={run.errors} /> : (
            <SelectInput label="Supermarket it belongs to" size="l" help="Its billing details are used for this shop's invoices." value={head} change={(v) => { setHead(v); setHeadMissing(false) }}
              error={headMissing ? 'Choose the supermarket.' : fieldError(run.errors, 'head_account_id')}
              options={[['', accounts.data === undefined ? 'Loading…' : 'Choose…'], ...(accounts.data ?? []).filter((a) => a.status === 'active').map((a) => [a.id, `${a.name} · ${String(a.branch_count)} ${a.branch_count === 1 ? 'shop' : 'shops'} · ${a.account_ref}`] as const)]} />
          )}
          {pays === 'self' && (
            <fieldset className="field price-choice">
              <legend>Which prices does it pay?</legend>
              <label className="check"><input type="radio" name={`prices-${outlet.id}`} checked={which === 'base'} onChange={() => { setWhich('base') }} /><span>Base supermarket prices</span></label>
              <label className="check"><input type="radio" name={`prices-${outlet.id}`} checked={which === 'own'} onChange={() => { setWhich('own') }} /><span>Set its own prices now</span></label>
            </fieldset>
          )}
          {pays === 'self' && which === 'own' && (
            <CustomerPrices owner={{ type: 'account', id: '', name: f.name.trim() === '' ? 'this supermarket' : f.name, headOffice: false, shops: 1, ownShops: { shops: 0, sizes: 0 }, linked: outlet.distributor_id === null ? null : { id: outlet.distributor_id, name: outlet.distributor_name ?? 'The linked distributor' } }}
              collect={{ change: (next, wrong) => { setPicked(next); setBad(wrong) }, marked, refused }} />
          )}
          {pays === 'self' && which === 'own' && marked && bad > 0 && <div className="panel panel-error" role="alert">Check the prices marked below. Nothing was saved yet.</div>}
          {pays === 'head' && head !== '' && <p className="muted">It pays {headName ?? 'the head office'}&apos;s prices. You can give this shop its own prices on its supermarket page.</p>}
          {outlet.distributor_id !== null && <p className="muted">{outlet.distributor_name ?? 'Its linked distributor'} will earn on this shop's orders if their account is approved. You can change who earns on its supermarket page.</p>}
          {run.panel}
          {duplicate ? <div className="actions"><button type="button" className="button" disabled={run.busy} onClick={() => { void save(true) }}>It is a different business: save</button></div>
            : <p className="muted">Saved with the page's Save button at the bottom.</p>}
        </form>
      )}
    </section>
  )
}

const Billed = ({ outlet, account: a, branchVersion }: Readonly<{ outlet: Outlet; account: SmAccount; branchVersion: number }>): ReactElement => {
  const [f, setF] = useState<Fields>(fromAccount(a))
  const [why, setWhy] = useState('')
  const run = useRun('Billing details saved.')
  const stop = useRun('This shop no longer buys from Charis.')
  const set = (key: keyof Fields) => (value: string): void => { setF({ ...f, [key]: value }) }
  const duplicate = run.reply?.result === 'duplicate'
  const shared = a.billing_mode === 'head_office'
  const save = (confirm: boolean): Promise<boolean> =>
    run.goAsync(() => send('save_outlet_billing', { outlet_id: outlet.id, fields: f, head_account_id: null, expected_version: a.version, confirm_duplicate: confirm }))
  useSectionSave({ changed: () => JSON.stringify(f) !== JSON.stringify(fromAccount(a)), save: () => save(false) })
  return (
    <section className="work-panel" aria-labelledby={`${outlet.id}-buys`}>
      <div className="panel-head"><h2 id={`${outlet.id}-buys`}>Buys from Charis</h2><Badge words={a.status === 'closed' ? 'Closed' : 'Buying'} look={a.status === 'closed' ? 'awaiting' : 'confirmed'} /></div>
      <p className="panel panel-neutral">
        {shared ? `Billed to the head office ${a.name}, with ${String(a.branch_count)} ${a.branch_count === 1 ? 'shop' : 'shops'}.` : 'This shop buys from Charis and pays its own invoices.'}
        {' '}Reference {a.account_ref}{a.status === 'closed' ? ' (closed)' : ''}. <Link to={`/supermarkets/accounts/${a.id}`}>Open its orders and statement</Link>
      </p>
      <p className="muted">Who earns on this shop's orders is set on its supermarket page. To add another shop to this supermarket, open that shop in Outlets, tick Buys from Charis and choose {a.name}.</p>
      <form className="form" onSubmit={(event: SubmitEvent) => { event.preventDefault() }}>
        {shared && <p className="muted">These are the head office's billing details, used for every shop billed to it.</p>}
        <BillingFields f={f} set={set} errors={run.errors} />
        {run.panel}
        {duplicate ? <div className="actions"><button type="button" className="button" disabled={run.busy} onClick={() => { void save(true) }}>It is a different business: save</button></div>
          : <p className="muted">Saved with the page's Save button at the bottom.</p>}
      </form>
      <details className="action">
        <summary className="button-link button-link-danger summary-danger">Stop buying from Charis</summary>
        <div className="form">
          <TextInput label="Reason" size="l" value={why} change={setWhy} error={fieldError(stop.errors, 'reason')} />
          {stop.panel}
          <Confirm action="Stop buying from Charis" confirm="Yes, stop" destructive busy={stop.busy} check={() => true}
            run={() => { stop.go(() => send('stop_outlet_billing', { outlet_id: outlet.id, expected_version: branchVersion, reason: why })) }}>
            <p>New orders can no longer be made for this shop. Its past orders and invoices stay, it stays in Outlets and on Where To Buy, and its supermarket stays open, so the shop can rejoin it later.</p>
          </Confirm>
        </div>
      </details>
    </section>
  )
}

const WithAccount = ({ outlet, accountId, branchVersion }: Readonly<{ outlet: Outlet; accountId: string; branchVersion: number }>): ReactElement => {
  const account = useSmAccount(accountId)
  return <Load query={account}>{(a) => a === null ? <section className="work-panel"><h2>Buys from Charis</h2><p>Reload the page to see this shop's billing.</p></section> : <Billed key={`${a.id}-${String(a.version)}`} outlet={outlet} account={a} branchVersion={branchVersion} />}</Load>
}

export const Billing = ({ outlet }: Readonly<{ outlet: Outlet }>): ReactElement => {
  const branch = useOutletBranch(outlet.id)
  return <Load query={branch}>{(b) => b === null ? <Start outlet={outlet} /> : <WithAccount outlet={outlet} accountId={b.account_id} branchVersion={b.version} />}</Load>
}
