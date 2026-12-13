import { linkFailed } from '@charis/shared/auth/link'
import { checkEmail, checkPasswords, checkSignIn, emailJustSent, noConnection, passwordError, refused, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { safeNext } from '@charis/shared/auth/next'
import { PasswordFields } from '@charis/shared/auth/Passwords'
import { useFocusError } from '@charis/shared/auth/useFocusError'
import { Field } from '@charis/shared/components/Field'
import { keepSignedIn } from '@charis/shared/lib/session'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement, type ReactNode, type SubmitEvent } from 'react'
import { BiRightArrowAlt } from 'react-icons/bi'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Narrow } from '../ui/Page'
import { useAccount } from './account'
import { db } from './client'

const failed = "We couldn't sign you in. Check your email and password, or contact the lead developer."
const problem = (error: unknown): string => (tooManyTries(error) ? tooMany : refused(error) ? failed : noConnection)

const Pill = ({ busy, children }: Readonly<{ busy: boolean; children: ReactNode }>): ReactElement => (
  <button data-bottom-cta type="submit" className="pill" disabled={busy}><span className="pill-dot"><BiRightArrowAlt size={24} aria-hidden /></span>{children}</button>
)

export const SignIn = (): ReactElement => {
  const account = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<ReturnType<typeof checkSignIn>>({})
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const enter = useMutation({
    mutationFn: async () => {
      account.clearRefused()
      keepSignedIn(false)
      const { error } = await db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      if (error !== null) throw error
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = checkSignIn(email, password)
    setErrors(bad)
    setAttempt((count) => count + 1)
    if (bad.email === undefined && bad.password === undefined) enter.mutate()
    else { enter.reset(); account.clearRefused() }
  }
  const message = enter.isError ? problem(enter.error) : account.refused ? "This account doesn't have staff access. You have been signed out." : null
  return (
    <Narrow title="Staff sign in">
      <form ref={form} className="form" noValidate onSubmit={submit}>
        {message !== null && <div className="panel panel-error" role="alert">{message}</div>}
        <Field label="Email" error={errors.email}>{(props) => <input {...props} type="email" autoComplete="username" disabled={enter.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}</Field>
        <Field label="Password" error={errors.password}>{(props) => <input {...props} type="password" autoComplete="current-password" disabled={enter.isPending} value={password} onChange={(event) => { setPassword(event.target.value) }} />}</Field>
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
  const client = useQueryClient()
  const factor = useVerifiedFactor()
  const level = useQuery({ queryKey: ['level'], queryFn: async () => {
    const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel()
    if (error !== null) throw error
    return data
  } })
  if (level.data === undefined) return level.isError ? <Failed retry={() => { void level.refetch() }} /> : <Loading />
  if (level.data.currentLevel !== 'aal2' && level.data.nextLevel === 'aal2') return (
    <Narrow title="Set a new password">
      <p>Enter your second code first if you have one.</p>
      <CodeForm factorId={factor.id} failed={factor.failed} retry={factor.retry} button="Continue" done={() => { void client.invalidateQueries({ queryKey: ['level'] }) }} />
    </Narrow>
  )
  return <NewPassword />
}

const NewPassword = (): ReactElement => {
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

const codeWrong = "That code didn't work. Type the newest code from your authenticator app."
const codeShape = (code: string): string | undefined => (/^\d{6}$/.test(code.trim()) ? undefined : 'Enter the 6-digit code')
const codeProblem = (error: unknown): string => (error instanceof Error && 'code' in error && (error.code === 'mfa_verification_failed' || error.code === 'mfa_challenge_expired') ? codeWrong : tooManyTries(error) ? tooMany : noConnection)

type CodeFormProps = Readonly<{ factorId: string | undefined; failed?: boolean; retry?: () => void; button: string; done: () => void }>

const CodeForm = ({ factorId, failed = false, retry, button, done }: CodeFormProps): ReactElement => {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const verify = useMutation({
    mutationFn: async () => {
      if (factorId === undefined) throw new Error('no factor')
      const { error: wrong } = await db.auth.mfa.challengeAndVerify({ factorId, code: code.trim() })
      if (wrong !== null) throw wrong
    },
    onSuccess: done,
    onError: (wrong) => {
      if (codeProblem(wrong) === codeWrong) setError(codeWrong)
      setAttempt((count) => count + 1)
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = codeShape(code)
    setError(bad)
    setAttempt((count) => count + 1)
    if (bad === undefined) verify.mutate()
  }
  return (
    <form ref={form} className="form" noValidate onSubmit={submit}>
      <Field label="6-digit code" error={error}>{(props) => <input {...props} inputMode="numeric" autoComplete="one-time-code" disabled={verify.isPending || factorId === undefined} value={code} onChange={(event) => { setCode(event.target.value) }} />}</Field>
      {verify.isError && codeProblem(verify.error) !== codeWrong && <div className="panel panel-error" role="alert">{codeProblem(verify.error)}</div>}
      {failed && <div className="panel panel-error" role="alert">{noConnection} <button type="button" className="button button-secondary" onClick={retry}>Try again</button></div>}
      <Pill busy={verify.isPending || factorId === undefined}>{button}</Pill>
    </form>
  )
}

type Factor = Readonly<{ id: string | undefined; failed: boolean; retry: () => void }>

const useVerifiedFactor = (): Factor => {
  const factors = useQuery({ queryKey: ['factors'], queryFn: async () => {
    const { data, error } = await db.auth.mfa.listFactors()
    if (error !== null) throw error
    return data.totp[0]?.id ?? null
  } })
  return { id: factors.data ?? undefined, failed: factors.isError && !factors.isFetching, retry: () => { void factors.refetch() } }
}

const EnterCode = ({ done }: Readonly<{ done: () => void }>): ReactElement => {
  const factor = useVerifiedFactor()
  return (
    <Narrow title="Enter your code">
      <p>Open your authenticator app and type the 6-digit code for Charis.</p>
      <CodeForm factorId={factor.id} failed={factor.failed} retry={factor.retry} button="Continue" done={done} />
      <p className="small">Lost your phone? Contact the lead developer.</p>
    </Narrow>
  )
}

const SetUpCode = (): ReactElement => {
  const client = useQueryClient()
  const enrol = useQuery({
    queryKey: ['enrol'],
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const listed = await db.auth.mfa.listFactors()
      if (listed.error !== null) throw listed.error
      for (const old of listed.data.all.filter((f) => f.status === 'unverified')) {
        const { error } = await db.auth.mfa.unenroll({ factorId: old.id })
        if (error !== null) throw error
      }
      const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Charis' })
      if (error !== null) throw error
      return { id: data.id, qr: data.totp.qr_code }
    },
  })
  return (
    <Narrow title="Set up your second code">
      <p>Every admin needs one. Scan this with an authenticator app, then type the code it shows.</p>
      {enrol.isFetching && <p role="status">Preparing your QR code…</p>}
      {enrol.isError && !enrol.isFetching && (
        <div className="panel panel-error" role="alert">
          {noConnection} <button type="button" className="button button-secondary" onClick={() => { void enrol.refetch() }}>Try again</button>
        </div>
      )}
      {enrol.data !== undefined && <img className="qr" src={enrol.data.qr} alt="QR code to add Charis to your authenticator app" width={200} height={200} />}
      <CodeForm factorId={enrol.data?.id} button="Turn on" done={() => { void client.invalidateQueries({ queryKey: ['staff'] }) }} />
    </Narrow>
  )
}

const Waiting = (): ReactElement => {
  const { signOut } = useAccount()
  return (
    <Narrow title="Waiting for access">
      <p>Your second code is on. The lead developer will speak to you, then turn on your access.</p>
      <button type="button" className="button button-secondary button-start" onClick={signOut}>Sign out</button>
    </Narrow>
  )
}

export const Loading = (): ReactElement => <main className="page"><title>Loading | Charis staff admin</title><p role="status">Loading…</p></main>

export const ScreenFailed = (): ReactElement => (
  <Narrow title="Something went wrong">
    <div className="panel panel-error" role="alert">{noConnection}</div>
    <button type="button" className="button button-secondary button-start" onClick={() => { window.location.reload() }}>Try again</button>
  </Narrow>
)

const Failed = ({ retry }: Readonly<{ retry?: () => void }>): ReactElement => {
  const account = useAccount()
  return (
    <Narrow title="Something went wrong">
      <div className="panel panel-error" role="alert">{noConnection}</div>
      <button type="button" className="button button-secondary button-start" onClick={retry ?? account.retry}>Try again</button>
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
    case 'staff':
    case 'enter_code':
    case 'set_up_code':
    case 'waiting': return <Navigate to={safeNext(search.get('next'))} replace />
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
    case 'enter_code': return <EnterCode done={account.retry} />
    case 'set_up_code': return <SetUpCode />
    case 'waiting': return <Waiting />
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
    case 'enter_code':
    case 'set_up_code':
    case 'waiting':
    case 'staff': return <Navigate to="/" replace />
  }
}
