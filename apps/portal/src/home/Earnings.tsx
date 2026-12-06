import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { Load } from '../data/Load'
import { useLinked, usePayoutAccount, useShares } from '../supermarkets/data'
import { counted, dueOf, howCharisPays, naira, nextPayout } from '../supermarkets/words'

const NeedAccount = (): ReactElement | null => {
  const account = usePayoutAccount()
  return account.data === null ? <div className="panel panel-waiting" role="status">Add your payout account under <Link to="/profile">Profile</Link> so Charis can pay you.</div> : null
}

export const Earnings = (): ReactElement | null => {
  const linked = useLinked(true)
  const shares = useShares()
  if (linked.data !== true) return null
  return (
    <section className="card stack" aria-labelledby="earnings-title">
      <div className="title-row"><h2 id="earnings-title">Supermarket earnings</h2><Link to="/supermarkets">See My supermarkets</Link></div>
      <Load query={shares}>
        {(list) => {
          const due = dueOf(list)
          const line = nextPayout(due)
          return due.due > 0
            ? <><p><strong>Due to you: {naira(due.due)}</strong> ({counted(due.count, 'order')})</p>{line !== null && <p>{line}</p>}<NeedAccount /></>
            : <p>Nothing is due to you right now.</p>
        }}
      </Load>
      <p className="muted">{howCharisPays}</p>
    </section>
  )
}
