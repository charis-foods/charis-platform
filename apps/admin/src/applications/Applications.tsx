import { Badge } from '@charis/shared/components/Badge'
import { Confirm } from '@charis/shared/components/Confirm'
import { Segmented } from '@charis/shared/components/Layout'
import { lagosDay, lagosTime } from '@charis/shared/lib/dates'
import type { Badge as Words } from '@charis/shared/lib/status'
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useNotice } from '../ui/notice'
import { acts, useDistributors, useMatches, type AccountStatus, type Distributor } from '../data'
import { needed, say } from '../ui/check'
import { AreaInput, Facts } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { Page, Work } from '../ui/Page'
import { useAction } from '../ui/useAction'
import { CustomerPrices, type Picked } from '../products/CustomerPrices'

export const accountBadge: Readonly<Record<AccountStatus, Words>> = {
  pending: { words: 'Pending', look: 'review' }, approved: { words: 'Approved', look: 'confirmed' }, declined: { words: 'Declined', look: 'attention' }, closed: { words: 'Closed', look: 'awaiting' },
}

export const DistributorFacts = ({ distributor: d, more = [] }: Readonly<{ distributor: Distributor; more?: readonly (readonly [string, ReactNode])[] }>): ReactElement => (
  <Facts rows={[['Dealer reference', <strong key="r">{d.dealer_ref}</strong>], ['Contact', d.contact_name], ['Email', `${d.email} ✓ verified`], ['Phone', d.phone], ['State · City/LGA', `${d.locations.state} · ${d.locations.city_lga}`], ['Delivery address', d.delivery_address], ['Applied', `${lagosTime(d.created_at)} WAT`], ...more]} />
)

export const Matches = ({ id }: Readonly<{ id: string }>): ReactElement => {
  const matches = useMatches(id)
  return (
    <Load query={matches}>
      {(list) => list.length === 0 ? <p className="muted">Same phone, business name or address: none found.</p> : (
        <div className="panel panel-error matches" role="status">
          {list.map((m) => (
            <p key={m.other_id}>Possible match: same {[m.same_phone ? 'phone' : '', m.same_name ? 'business name' : '', m.same_address ? 'address' : ''].filter((word) => word !== '').join(' and ')} as {m.business_name} ({m.dealer_ref}), {m.approval_status}{m.approval_status === 'closed' || m.approval_status === 'declined' ? ` on ${lagosDay(m.updated_at)}` : ''}. <Link to={`/distributors/${m.other_id}`}>Open account</Link></p>
          ))}
        </div>
      )}
    </Load>
  )
}

const tabs: readonly (readonly [AccountStatus, string])[] = [['pending', 'Waiting'], ['approved', 'Approved'], ['declined', 'Declined'], ['closed', 'Closed']]
const tabOf = (status: string | undefined): AccountStatus | undefined => tabs.find(([key]) => key === status)?.[0]

const Decision = ({ distributor: d, pin, settled }: Readonly<{ distributor: Distributor; pin: () => void; settled: (status: AccountStatus | undefined) => void }>): ReactElement => {
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [asking, setAsking] = useState(false)
  const { show } = useNotice()
  const trusted = d.trusted_phone === null ? `Their phone on file, ${d.phone}, becomes the number Charis calls before paying them supermarket shares.` : `Charis already calls ${d.trusted_phone} before paying them supermarket shares.`
  const action = useAction((acted) => {
    if (acted.status === 'approved') {
      show({ look: 'success', words: `${d.business_name} (${d.dealer_ref}) is approved. The email is on its way. ${trusted}` })
    }
    if (acted.status === 'declined') {
      show({ look: 'success', words: `${d.business_name} (${d.dealer_ref}) is declined. The email is on its way.` })
    }
    settled(tabOf(acted.status))
  })
  const wasBusy = useRef(false)
  useEffect(() => {
    if (wasBusy.current && !action.busy && action.result?.result !== 'done') settled(action.result?.result === 'stale' ? tabOf(action.result.status) : undefined)
    wasBusy.current = action.busy
  }, [action.busy, action.result, settled])
  const locked = action.busy || asking
  const [which, setWhich] = useState<'base' | 'own'>('base')
  const [picked, setPicked] = useState<readonly Picked[]>([])
  const [bad, setBad] = useState(0)
  const [marked, setMarked] = useState(false)
  const own = which === 'own' && picked.length > 0
  const refused = Object.keys(action.errors).flatMap((field) => {
    const at = /^changes\.(\d+)\./.exec(field)
    const p = at === null ? undefined : picked[Number(at[1])]
    return p === undefined ? [] : [{ variant_id: p.variant_id, kind: p.kind }]
  })
  return (
    <Work title="Decision">
      {action.notice}
      {(d.approval_status === 'pending' || d.approval_status === 'declined') && (
        <>
          <AreaInput bottomCta label="Internal note (admin only)" value={note} change={setNote} disabled={locked} error={say(action.errors, 'internal_note', 'Use at most 2000 characters')} />
          <fieldset className="field price-choice">
            <legend>Which prices does {d.business_name} pay?</legend>
            <label className="check"><input type="radio" name={`prices-${d.id}`} checked={which === 'base'} disabled={locked} onChange={() => { setWhich('base') }} /><span>Base prices</span></label>
            <label className="check"><input type="radio" name={`prices-${d.id}`} checked={which === 'own'} disabled={locked} onChange={() => { setWhich('own') }} /><span>Set their own prices now</span></label>
          </fieldset>
          {which === 'own' && <CustomerPrices owner={{ type: 'distributor', id: d.id, name: d.business_name }} collect={{ change: (next, wrong) => { setPicked(next); setBad(wrong) }, marked, refused }} />}
          {which === 'own' && marked && bad > 0 && <div className="panel panel-error" role="alert">Check the prices marked below. Nothing was saved yet.</div>}
          <Confirm bottomCta action="Approve distributor" confirm="Yes, approve" busy={action.busy} check={() => { if (which === 'own' && bad > 0) { setMarked(true); return false } return true }} onOpen={setAsking} run={() => { pin(); action.run(own ? acts.approveWithPrices(d.id, d.version, note, picked) : acts.decide('approve_distributor', d.id, d.version, '', note)) }}>
            <p>Approve <strong>{d.business_name}</strong>, {d.dealer_ref}. They see prices, can order, and are emailed.</p>
            <p>{trusted}</p>
            <p>{own ? `They pay their own price for ${String(new Set(picked.map((x) => x.variant_id)).size)} ${new Set(picked.map((x) => x.variant_id)).size === 1 ? 'size' : 'sizes'}, and the base price for the rest.` : 'They pay the base prices.'}</p>
          </Confirm>
          <p className="muted">Shows prices, opens checkout and emails the distributor. {d.trusted_phone === null ? `Their phone on file, ${d.phone}, becomes the trusted number for payouts.` : ''} Saved with your name and time.</p>
        </>
      )}
      {d.approval_status === 'pending' && (
        <div className="panel-section">
          <AreaInput bottomCta label="Message when declining (the applicant will see this)" value={message} change={setMessage} disabled={locked} error={say(action.errors, 'customer_message', 'Write a message for the applicant')} />
          <Confirm bottomCta action="Decline application" confirm="Yes, decline" destructive busy={action.busy} onOpen={setAsking} check={() => { const missing = needed({ customer_message: message }); action.setErrors(missing); return Object.keys(missing).length === 0 }}
            run={() => { pin(); action.run(acts.decide('decline_distributor', d.id, d.version, message, note)) }}>
            <p>Decline <strong>{d.business_name}</strong>, {d.dealer_ref}. They are emailed: “{message}”</p>
          </Confirm>
        </div>
      )}
      {(d.approval_status === 'approved' || d.approval_status === 'closed') && <p>{accountBadge[d.approval_status].words}. <Link to={`/distributors/${d.id}`}>Open account</Link></p>}
    </Work>
  )
}

export const Applications = (): ReactElement => {
  const [search, setSearch] = useSearchParams()
  const status = tabs.find(([key]) => key === search.get('show'))?.[0] ?? 'pending'
  const chosen = search.get('id')
  const list = useDistributors({ status })
  const [held, setHeld] = useState<Distributor | null>(null)
  return (
    <Page title="Applications" heading="Distributor applications">
      <p className="lead">Applicants have verified their email. They see products without prices until approved.</p>
      <Segmented label="Show" value={status} change={(key) => { setSearch({ show: key }) }} options={tabs.map(([key, words]) => [key, <>{words}{key === status && list.data !== undefined ? <> <span className="count">{list.data.length}</span></> : null}</>] as const)} />
      <Load query={list}>
        {(all) => {
          const d = chosen === null ? all[0] : all.find(({ id }) => id === chosen) ?? (held?.id === chosen ? held : undefined)
          if (d === undefined && chosen !== null) return (
            <Work><p>This application is not in the {tabs.find(([key]) => key === status)?.[1].toLowerCase()} list any more.</p><button type="button" className="button button-secondary" onClick={() => { setSearch({ show: status }) }}>Show the {tabs.find(([key]) => key === status)?.[1].toLowerCase()} list</button></Work>
          )
          if (d === undefined) return <Work><p className="muted">Nothing here yet.</p></Work>
          return (
            <div className="layout-apps">
              <nav className="work-panel pick-list" aria-label="Applications">
                {all.map((one) => (
                  <Link key={one.id} className="pick" to={{ search: new URLSearchParams({ show: status, id: one.id }).toString() }} aria-current={one.id === d.id ? 'true' : undefined}>
                    <strong>{one.business_name}</strong><span className="second-line">{one.dealer_ref} · {one.locations.state}, {one.locations.city_lga} · applied {lagosDay(one.created_at)}</span>
                  </Link>
                ))}
              </nav>
              <Work title={d.business_name}><span className="badges"><Badge {...accountBadge[d.approval_status]} /></span><DistributorFacts distributor={d} />{d.approval_status !== 'closed' && <Matches id={d.id} />}</Work>
              <Decision key={d.id} distributor={d} pin={() => { setHeld(d); setSearch({ show: status, id: d.id }) }} settled={(next) => { setHeld(null); if (next !== undefined) setSearch({ show: next, id: d.id }) }} />
            </div>
          )
        }}
      </Load>
    </Page>
  )
}
