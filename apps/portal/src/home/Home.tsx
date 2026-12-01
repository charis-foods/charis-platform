import { CopyButton } from '@charis/shared/components/CopyButton'
import { lagosDay } from '@charis/shared/lib/dates'
import { myProfile, type Account } from '@charis/shared/lib/rpc'
import { useQuery } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'
import { BiCheck, BiTime, BiXCircle } from 'react-icons/bi'
import { useAccount } from '../auth/account'
import { db } from '../auth/client'
import { Loading } from '../auth/Guards'
import { noConnection } from '@charis/shared/auth/messages'
import { Narrow, Page } from '../layout/Page'
import { Dashboard } from './Dashboard'
import { Link } from 'react-router-dom'

type DeclinedAccount = Extract<Account, { status: 'declined' }>

const Declined = ({ reason, contact_phone: phone, contact_email: email }: DeclinedAccount): ReactElement => {
  const { signOut } = useAccount()
  return (
    <Narrow title="Charis could not approve your application">
      <span className="badge badge-status badge-declined"><BiXCircle size={16} aria-hidden />Application declined</span>
      {reason !== null && <p className="strong"><strong>From Charis:</strong> {reason}</p>}
      {(phone !== null || email !== null) && (
        <p>If something has changed, contact Charis: {phone !== null && <a href={`tel:${phone}`}>{phone}</a>}{phone !== null && email !== null && ' · '}{email !== null && <a href={`mailto:${email}`}>{email}</a>}</p>
      )}
      <button type="button" className="button button-secondary button-start" onClick={() => { void signOut() }}>Sign out</button>
    </Narrow>
  )
}

type StepProps = Readonly<{ state: 'done' | 'current' | 'later'; number: number; title: string; children: ReactNode }>
const words = { done: 'Done', current: 'In progress', later: 'Upcoming' } as const

const Step = ({ state, number, title, children }: StepProps): ReactElement => (
  <li aria-current={state === 'current' ? 'step' : undefined}>
    <span className={`dot dot-${state}`} aria-hidden>{state === 'done' ? <BiCheck size={20} /> : number}</span>
    <span><strong>{title}</strong><span>{words[state]}</span><span>{children}</span></span>
  </li>
)

const Waiting = ({ userId }: Readonly<{ userId: string }>): ReactElement => {
  const profile = useQuery({ queryKey: ['profile', userId], queryFn: () => myProfile(db) })
  if (profile.isPending) return <Loading />
  if (profile.isError) return (
    <Narrow title="Something went wrong">
      <div className="panel panel-error" role="alert">{noConnection}</div>
      <button type="button" className="button button-secondary button-start" onClick={() => { void profile.refetch() }}>Try again</button>
    </Narrow>
  )
  const { contact_name, business_name, city_lga, state, created_at, email, dealer_ref } = profile.data
  return (
    <Page title="Application under review">
      <section className="panel panel-waiting panel-large" role="status">
        <span className="badge badge-status badge-review"><BiTime size={16} aria-hidden />Application under review</span>
        <h1>Thanks, {contact_name}. Charis is reviewing your application</h1>
        <p>You can browse products now. Prices and ordering open as soon as Charis approves your account. We'll email {email}.</p>
      </section>
      <div className="home-columns">
        <section className="card home-steps">
          <h2>Getting you set up</h2>
          <ol>
            <Step state="done" number={1} title="Application submitted">{lagosDay(created_at)} · {business_name}, {city_lga}, {state}</Step>
            <Step state="done" number={2} title="Email verified">{email}</Step>
            <Step state="current" number={3} title="Approval by Charis">If we need anything else, we'll contact you by email or phone.</Step>
            <Step state="later" number={4} title="Place your first order">Prices and checkout open after approval.</Step>
          </ol>
          <div className="actions"><Link className="button" to="/products">Browse products</Link><Link className="button button-secondary" to="/profile">Check my details</Link></div>
        </section>
        <aside className="home-reference">
          <h2>Your permanent dealer reference</h2>
          <strong className="reference">{dealer_ref}</strong>
          <p>Already yours. You'll put it, with the invoice number, on every bank transfer.</p>
          <CopyButton label="Copy reference" value={dealer_ref} />
        </aside>
      </div>
    </Page>
  )
}

export const Home = (): ReactElement => {
  const account = useAccount()
  if (account.state !== 'member') return <Loading />
  switch (account.account.status) {
    case 'no_profile': return <Loading />
    case 'declined': return <Declined {...account.account} />
    case 'pending': return <Waiting userId={account.userId} />
    case 'approved': return <Dashboard />
  }
}
