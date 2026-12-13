import multigrain from '@charis/shared/assets/multigrain1.png'
import oats from '@charis/shared/assets/oats1.png'
import syrup from '@charis/shared/assets/syrup1.png'
import { Field } from '@charis/shared/components/Field'
import { useFocusError } from '@charis/shared/auth/useFocusError'
import { keepSignedIn } from '@charis/shared/lib/session'
import { useMutation } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { Narrow, Page } from '../layout/Page'
import { useAccount } from './account'
import { db } from './client'
import { checkSignIn, contactUrl, noConnection, refused, signInFailed, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { normalEmail } from './draft'

const pictures = [syrup, multigrain, oats] as const

const StaffNotice = ({ close }: Readonly<{ close: () => void }>): ReactElement => (
  <Narrow title="This is an admin account">
    <p>Admin accounts can't order. Use a separate distributor account with a different email. You have been signed out.</p>
    <button type="button" className="button button-secondary button-start" onClick={close}>Back to sign in</button>
  </Narrow>
)

const problem = (error: unknown): string => {
  if (tooManyTries(error)) return tooMany
  return refused(error) ? signInFailed : noConnection
}

export const SignIn = (): ReactElement => {
  const { notice, clearNotice } = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [keep, setKeep] = useState(false)
  const [errors, setErrors] = useState<ReturnType<typeof checkSignIn>>({})
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const enter = useMutation({
    mutationFn: async () => {
      clearNotice()
      keepSignedIn(keep)
      const { error } = await db.auth.signInWithPassword({ email: normalEmail(email), password })
      if (error !== null) throw error
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = checkSignIn(email, password)
    setErrors(bad)
    setAttempt((count) => count + 1)
    if (bad.email === undefined && bad.password === undefined) enter.mutate()
    else { enter.reset(); clearNotice() }
  }
  const message = enter.isError ? problem(enter.error) : notice === 'refused' ? signInFailed : null

  if (notice === 'staff') return <StaffNotice close={clearNotice} />
  return (
    <Page title="Sign in" className="page page-soft page-split page-centre">
      <section className="intro">
        <h1>Welcome back</h1>
        <p>Sign in to order Charis products, pay your invoices and track deliveries.</p>
        <div className="pictures">{pictures.map((picture) => <span key={picture}><img src={picture} alt="" /></span>)}</div>
      </section>
      <form ref={form} className="card form" aria-labelledby="sign-in-title" noValidate onSubmit={submit}>
        <h2 id="sign-in-title">Sign in</h2>
        {message !== null && <div className="panel panel-error" role="alert">{message} {message === signInFailed && <a href={contactUrl}>Contact Charis</a>}</div>}
        <Field label="Email" error={errors.email}>
          {(props) => <input {...props} type="email" autoComplete="email" disabled={enter.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}
        </Field>
        <Field label="Password" error={errors.password} side={<Link to="/reset-password">Forgot password?</Link>}>
          {(props) => <input {...props} type="password" autoComplete="current-password" disabled={enter.isPending} value={password} onChange={(event) => { setPassword(event.target.value) }} />}
        </Field>
        <label className="check"><input type="checkbox" checked={keep} onChange={(event) => { setKeep(event.target.checked) }} />Keep me signed in on this device</label>
        <button data-bottom-cta type="submit" className="button button-large" disabled={enter.isPending}>Sign in</button>
        <p className="small centre">New to Charis? <Link to="/register">Become a distributor</Link></p>
      </form>
    </Page>
  )
}
