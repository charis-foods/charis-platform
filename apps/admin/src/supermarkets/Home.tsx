import { age } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { Load } from '../ui/Load'
import { Work } from '../ui/Page'
import { useSmQueues, useSmTotals, type SmQueue } from './data'

const tiles: readonly (readonly [SmQueue['queue'], string, string])[] = [
  ['sm_pdf', 'Supermarket invoices not ready', '/supermarkets/orders?tab=q_pdf'],
  ['sm_new_version', 'Supermarket invoices needing a new version', '/supermarkets/orders?tab=q_new_version'],
  ['sm_late_delivery', 'Supermarket delivery date passed', '/supermarkets/orders?tab=q_late'],
  ['sm_credit', 'Charis holds supermarket credit', '/supermarkets/orders?tab=q_credit'],
  ['payout_changed', 'Payout details changed', '/supermarkets/payouts'],
  ['trusted_phone_missing', 'No trusted number (shares due)', '/supermarkets/payouts'],
  ['payout_check_overdue', 'Payout check overdue', '/supermarkets/payouts'],
]

export const SupermarketHome = (): ReactElement => {
  const totals = useSmTotals()
  const queues = useSmQueues()
  return (
    <Work title="Supermarkets">
      <Load query={totals}>
        {(t) => t === null ? null : <dl className="totals">{([['Owed by supermarkets', money(t.owed_by_supermarkets_kobo)], ['Owed to distributors (due)', money(t.owed_to_distributors_kobo)], ['To deliver this week', String(t.to_deliver_this_week)]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      </Load>
      <Load query={queues}>
        {(all) => (
          <div className="queue-tiles"><nav className="tiles" aria-label="Supermarket queues">
            {tiles.map(([key, label, to]) => {
              const found = all.find((q) => q.queue === key)
              const old = found === undefined || found.oldest === null || found.n === 0 || key === 'payout_check_overdue' || key === 'sm_new_version' ? null : age(found.oldest)
              return <Link key={key} className="tile" to={to}><span className="tile-label">{label}</span><span className="tile-count">{found?.n ?? 0}</span>{key === 'sm_new_version' && <span className="tile-age">Money still owed with old payment or bank details, or an LPO change (paid or not). Update the copy before sending.</span>}{old !== null && <span className={old.late ? 'tile-age tile-late' : 'tile-age'}>Oldest {old.words}{old.late ? ', over 24 hours' : ''}</span>}</Link>
            })}
          </nav></div>
        )}
      </Load>
    </Work>
  )
}
