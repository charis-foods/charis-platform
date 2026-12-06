import type { ReactElement, ReactNode } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Narrow, Page } from '../layout/Page'
import { useAccount } from './account'
import { CompleteProfile } from './CompleteProfile'
import { linkFailed } from '@charis/shared/auth/link'
import { noConnection } from '@charis/shared/auth/messages'
import { safeNext } from '@charis/shared/auth/next'
import { UpdatePassword } from './UpdatePassword'

type Props = Readonly<{ children: ReactNode }>

export const Loading = (): ReactElement => <Page title="Loading"><p role="status">Loading…</p></Page>

const Failed = (): ReactElement => {
  const { retry } = useAccount()
  return (
    <Narrow title="Something went wrong">
      <div className="panel panel-error" role="alert">{noConnection}</div>
      <button type="button" className="button button-secondary button-start" onClick={retry}>Try again</button>
    </Narrow>
  )
}

export const ScreenFailed = (): ReactElement => (
  <Narrow title="Something went wrong">
    <div className="panel panel-error" role="alert">{noConnection}</div>
    <button type="button" className="button button-secondary button-start" onClick={() => { window.location.reload() }}>Try again</button>
  </Narrow>
)

const BadLink = ({ to }: Readonly<{ to: string }>): ReactElement => (
  <Narrow title="This link no longer works">
    <p>It has expired or has already been used. Links work once, for 1 hour.</p>
    {to === '/register' && <p>Already opened it once? Use Forgot password with the same email to set a password and finish your application.</p>}
    <div className="actions">
      <Link className="button" to={to}>Send a new link</Link>
      <Link className="button button-secondary" to="/sign-in">Sign in</Link>
      {to === '/register' && <Link className="button button-secondary" to="/reset-password">Forgot password</Link>}
    </div>
  </Narrow>
)

export const SignedOutOnly = ({ children }: Props): ReactNode => {
  const account = useAccount()
  const [search] = useSearchParams()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'failed': return <Failed />
    case 'recovery': return <Navigate to="/update-password" replace />
    case 'member': return <Navigate to={account.account.status === 'no_profile' ? '/complete-profile' : safeNext(search.get('next'))} replace />
    case 'signed_out': return children
  }
}

export const MembersOnly = ({ children }: Props): ReactNode => {
  const account = useAccount()
  const place = useLocation()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'failed': return <Failed />
    case 'recovery': return <Navigate to="/update-password" replace />
    case 'signed_out': return <Navigate to={place.pathname === '/' || account.left ? '/sign-in' : `/sign-in?next=${encodeURIComponent(place.pathname + place.search)}`} replace />
    case 'member': return account.account.status === 'no_profile' ? <Navigate to="/complete-profile" replace /> : children
  }
}

const Allowed = ({ statuses, children }: Props & Readonly<{ statuses: readonly string[] }>): ReactNode => {
  const account = useAccount()
  return account.state === 'member' && !statuses.includes(account.account.status) ? <Navigate to="/" replace /> : children
}
export const BuyersOnly = ({ children }: Props): ReactElement => <MembersOnly><Allowed statuses={['pending', 'approved']}>{children}</Allowed></MembersOnly>
export const ApprovedOnly = ({ children }: Props): ReactElement => <MembersOnly><Allowed statuses={['approved']}>{children}</Allowed></MembersOnly>

export const CompleteProfileRoute = (): ReactNode => {
  const account = useAccount()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'failed': return <Failed />
    case 'recovery': return <Navigate to="/update-password" replace />
    case 'signed_out': return linkFailed ? <BadLink to="/register" /> : <Navigate to="/sign-in" replace />
    case 'member': return account.account.status === 'no_profile'
      ? <CompleteProfile key={account.userId} email={account.account.email} hasPassword={account.account.has_password} userId={account.userId} />
      : <Navigate to="/" replace />
  }
}

export const UpdatePasswordRoute = (): ReactNode => {
  const account = useAccount()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'recovery': return <UpdatePassword />
    case 'signed_out': return linkFailed ? <BadLink to="/reset-password" /> : <Navigate to="/reset-password" replace />
    case 'failed':
    case 'member': return <Navigate to="/" replace />
  }
}
