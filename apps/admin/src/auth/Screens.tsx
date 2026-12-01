import { linkFailed } from '@charis/shared/auth/link'
import { checkEmail, checkPasswords, emailJustSent, noConnection, passwordError, refused, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { safeNext } from '@charis/shared/auth/next'
import { PasswordFields } from '@charis/shared/auth/Passwords'
import { useFocusError } from '@charis/shared/auth/useFocusError'
import { Field } from '@charis/shared/components/Field'
import { keepSignedIn } from '@charis/shared/lib/session'
import { useMutation } from '@tanstack/react-query'
import { useState, type ReactElement, type ReactNode, type SubmitEvent } from 'react'
import { BiRightArrowAlt } from 'react-icons/bi'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Narrow } from '../ui/Page'
import { useAccount } from './account'
import { db } from './client'

const failed = "We couldn't sign you in. Check your email and password, or contact the lead developer."
const problem = (error: unknown): string => (tooManyTries(error) ? tooMany : refused(error) ? failed : noConnection)

const Pill = ({ busy, children }: Readonly<{ busy: boolean; children: ReactNode }>): ReactElement => (
  <button type="submit" className="pill" disabled={busy}><span className="pill-dot"><BiRightArrowAlt size={24} aria-hidden /></span>{children}</button>
)

export const SignIn = (): ReactElement => {
  const account = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const enter = useMutation({
    mutationFn: async () => {
      account.clearRefused()
      keepSignedIn(false)
      const { error } = await db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      if (error !== null) throw error
    },
  })
  const message = enter.isError ? problem(enter.error) : account.refused ? "This account doesn't have staff access. You have been signed out." : null
  return (
    <Narrow title="Staff sign in">
      <form className="form" noValidate onSubmit={(event: SubmitEvent) => { event.preventDefault(); enter.mutate() }}>
        {message !== null && <div className="panel panel-error" role="alert">{message}</div>}
        <Field label="Email">{(props) => <input {...props} type="email" autoComplete="username" disabled={enter.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}</Field>
        <Field label="Password">{(props) => <input {...props} type="password" autoComplete="current-password" disabled={enter.isPending} value={password} onChange={(event) => { setPassword(event.target.value) }} />}</Field>
        <Pill busy={enter.isPending}>Sign in</Pill>
        <Link className="button button-secondary button-start" to="/reset-password">Forgot password?</Link>
      </form>
    </Narrow>
  )
}

export const ResetPassword = (): ReactElement => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const send = useMutation({
    mutationFn: async () => {
      const { error: wrong } = await db.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/update-password` })
      if (wrong !== null && !emailJustSent(wrong)) throw wrong
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = checkEmail(email)
    setError(bad)
    setAttempt((count) => count + 1)
    if (bad === undefined) send.mutate()
  }
  return (
    <Narrow title="Reset your password">
      <p>Enter your email and we'll send a reset link. It works for 1 hour.</p>
      <form ref={form} className="form" noValidate onSubmit={submit}>
        <Field label="Email" error={error}>{(props) => <input {...props} type="email" autoComplete="username" disabled={send.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}</Field>
        {send.isSuccess && <div className="panel panel-neutral" role="status">If that email has an account, a reset link is on its way.</div>}
        {send.isError && <div className="panel panel-error" role="alert">{tooManyTries(send.error) ? tooMany : noConnection}</div>}
        <Pill busy={send.isPending}>Send reset link</Pill>
      </form>
      <p className="small"><Link to="/sign-in">Back to sign in</Link></p>
    </Narrow>
  )
}

const UpdatePassword = (): ReactElement => {
  const { passwordSaved } = useAccount()
  const navigate = useNavigate()
  const [entries, setEntries] = useState({ password: '', again: '' })
  const [errors, setErrors] = useState<Readonly<{ password?: string; again?: string }>>({})
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await db.auth.updateUser({ password: entries.password })
      if (error !== null) throw error
    },
    onSuccess: () => {
      passwordSaved()
      void navigate('/', { replace: true })
    },
    onError: (error) => {
      const words = passwordError(error)
      if (words !== null) setErrors({ password: words })
      setAttempt((count) => count + 1)
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = checkPasswords(entries.password, entries.again)
    setErrors(bad)
    setAttempt((count) => count + 1)
    if (Object.keys(bad).length === 0) save.mutate()
  }
  return (
    <Narrow title="Set a new password">
      <form ref={form} className="form" noValidate onSubmit={submit}>
        <PasswordFields fresh={false} entries={entries} errors={errors} disabled={save.isPending} change={(changes) => { setEntries((now) => ({ ...now, ...changes })) }} />
        {save.isError && passwordError(save.error) === null && <div className="panel panel-error" role="alert">{tooManyTries(save.error) ? tooMany : noConnection}</div>}
        <Pill busy={save.isPending}>Save password</Pill>
      </form>
    </Narrow>
  )
}

const Loading = (): ReactElement => <main className="page"><title>Loading | Charis staff admin</title><p role="status">Loading…</p></main>

const Failed = (): ReactElement => {
  const { retry } = useAccount()
  return (
    <Narrow title="Something went wrong">
      <div className="panel panel-error" role="alert">{noConnection}</div>
      <button type="button" className="button button-secondary button-start" onClick={retry}>Try again</button>
    </Narrow>
  )
}

const BadLink = (): ReactElement => (
  <Narrow title="This link no longer works">
    <p>It has expired or has already been used. Links work once, for 1 hour.</p>
    <Link className="button button-start" to="/reset-password">Send a new link</Link>
  </Narrow>
)

export const SignedOutOnly = ({ children }: Readonly<{ children: ReactNode }>): ReactNode => {
  const account = useAccount()
  const [search] = useSearchParams()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'failed': return <Failed />
    case 'recovery': return <Navigate to="/update-password" replace />
    case 'staff': return <Navigate to={safeNext(search.get('next'))} replace />
    case 'signed_out': return children
  }
}

export const StaffOnly = ({ children }: Readonly<{ children: ReactNode }>): ReactNode => {
  const account = useAccount()
  const place = useLocation()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'failed': return <Failed />
    case 'recovery': return <Navigate to="/update-password" replace />
    case 'signed_out': return <Navigate to={place.pathname === '/' || account.left ? '/sign-in' : `/sign-in?next=${encodeURIComponent(place.pathname + place.search)}`} replace />
    case 'staff': return children
  }
}

export const UpdatePasswordRoute = (): ReactNode => {
  const account = useAccount()
  switch (account.state) {
    case 'loading': return <Loading />
    case 'recovery': return <UpdatePassword />
    case 'signed_out': return linkFailed ? <BadLink /> : <Navigate to="/reset-password" replace />
    case 'failed':
    case 'staff': return <Navigate to="/" replace />
  }
}
