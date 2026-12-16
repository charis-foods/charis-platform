import { Field } from '@charis/shared/components/Field'
import { checkProfile } from '@charis/shared/lib/profile'
import type { FieldErrors } from '@charis/shared/lib/rpc'
import { useMutation } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { Narrow, Page } from '../layout/Page'
import { ApplicationFields } from './Application'
import { clearChanged } from './clearErrors'
import { db } from './client'
import { noEntries, normalEmail, saveDraft } from './draft'
import { alreadyRegistered, checkEmail, emailJustSent, linkOnItsWay, noConnection, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { useFocusError } from '@charis/shared/auth/useFocusError'

const redirect = (): string => `${location.origin}/complete-profile`
const throwaway = (): string => `${crypto.randomUUID()}${crypto.randomUUID().slice(0, 20)}`

const signUp = async (email: string): Promise<void> => {
  const { error } = await db.auth.signUp({ email, password: throwaway(), options: { emailRedirectTo: redirect() } })
  if (error !== null && !emailJustSent(error) && !alreadyRegistered(error)) throw error
}
const resend = async (email: string): Promise<void> => {
  const { error } = await db.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirect() } })
  if (error !== null && !emailJustSent(error)) throw error
}

const steps = [
  { title: 'Apply online', text: 'Your business details and delivery address. Verify your email, set a password, and you get your permanent dealer reference (e.g. CHR-D-00123).' },
  { title: 'Charis approves your account', text: "We review every new distributor. You can browse products while you wait. Prices appear once you're approved." },
  { title: 'Order and pay', text: 'Each order gets its own invoice. Delivery is scheduled once Charis confirms your payment.' },
] as const

const CheckEmail = ({ email }: Readonly<{ email: string }>): ReactElement => {
  const again = useMutation({ mutationFn: () => resend(email) })
  return (
    <Narrow title="Check your email">
      <p>{linkOnItsWay} Open it to finish your application. It works for 1 hour.</p>
      <p>Open it in this browser on this device to keep the details you typed. Anywhere else, you fill them in again.</p>
      <p>If you already have an account, sign in or use Forgot password.</p>
      {again.isSuccess && <div className="panel panel-neutral" role="status">{linkOnItsWay}</div>}
      {again.isError && <div className="panel panel-error" role="alert">{tooManyTries(again.error) ? tooMany : noConnection}</div>}
      <div className="actions">
        <button type="button" className="button button-secondary" disabled={again.isPending} onClick={() => { again.mutate() }}>Send again</button>
        <Link className="button button-secondary" to="/sign-in">Sign in</Link>
      </div>
    </Narrow>
  )
}

export const Register = (): ReactElement => {
  const [entries, setEntries] = useState(noEntries)
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [emailError, setEmailError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const apply = useMutation({ mutationFn: () => signUp(normalEmail(email)) })

  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const checked = checkProfile(entries)
    const badEmail = checkEmail(email)
    setErrors('errors' in checked ? checked.errors : {})
    setEmailError(badEmail)
    setAttempt((count) => count + 1)
    if ('errors' in checked || badEmail !== undefined) return
    saveDraft(email, entries)
    apply.mutate()
  }

  if (apply.isSuccess) return <CheckEmail email={normalEmail(email)} />
  return (
    <Page title="Become a distributor" className="page page-soft page-split">
      <section className="intro">
        <span className="eyebrow">Nationwide · Nigeria</span>
        <h1>Become a Charis distributor</h1>
        <p>Order Charis products for your business, pay by bank transfer, and track every order from invoice to delivery.</p>
        <ol className="steps">
          {steps.map(({ title, text }, index) => <li key={title}><span className="step-number" aria-hidden>{index + 1}</span><span><strong>{title}</strong>{text}</span></li>)}
        </ol>
        <p className="small">Already a distributor? <Link to="/sign-in">Sign in</Link>.</p>
      </section>
      <form ref={form} className="panel-yellow form" aria-labelledby="register-title" noValidate onSubmit={submit}>
        <h2 id="register-title">Apply to become a distributor</h2>
        <p className="hint">All fields are required.</p>
        <ApplicationFields entries={entries} errors={errors} disabled={apply.isPending} change={(changes) => { setErrors((now) => clearChanged(now, changes)); setEntries((now) => ({ ...now, ...changes })) }} email={(
          <Field label="Email" size="m" error={emailError}>
            {(props) => <input {...props} type="email" autoComplete="email" disabled={apply.isPending} value={email} onChange={(event) => { setEmailError(undefined); setEmail(event.target.value) }} />}
          </Field>
        )} />
        {apply.isError && <div className="panel panel-error" role="alert">{tooManyTries(apply.error) ? tooMany : noConnection}</div>}
        <button data-bottom-cta type="submit" className="button button-gold" disabled={apply.isPending}>Continue</button>
        <p className="hint">Next: we email you a link. Open it to set your password, agree to the terms and send your application to Charis.</p>
      </form>
    </Page>
  )
}
