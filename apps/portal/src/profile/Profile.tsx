import { checkEmail, checkPasswords, noConnection, passwordError, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { PasswordFields } from '@charis/shared/auth/Passwords'
import { useFocusError } from '@charis/shared/auth/useFocusError'
import { Badge } from '@charis/shared/components/Badge'
import { CopyButton } from '@charis/shared/components/CopyButton'
import { Field } from '@charis/shared/components/Field'
import { FormRow } from '@charis/shared/components/Layout'
import { NotAllowed, Refused, call } from '@charis/shared/lib/call'
import { lagosDay } from '@charis/shared/lib/dates'
import { checkProfile } from '@charis/shared/lib/profile'
import type { FieldErrors, Profile as Details } from '@charis/shared/lib/rpc'
import { isAuthApiError } from '@supabase/supabase-js'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { z } from 'zod'
import { useAccount } from '../auth/account'
import { ApplicationFields } from '../auth/Application'
import { clearChanged } from '../auth/clearErrors'
import { db } from '../auth/client'
import { useProfile, type Profile as Saved } from '../data/data'
import { Load } from '../data/Load'
import { Page } from '../layout/Page'
import './profile.css'
import { useResetLink } from '../auth/resetLink'
import { LinkedFailed } from '../home/Earnings'
import { useLinked } from '../supermarkets/data'
import { PayoutAccountCard } from '../supermarkets/Pages'

const ResetLink = ({ email }: Readonly<{ email: string }>): ReactElement => {
  const reset = useResetLink(email)
  return (
    <>
      <p><button type="button" className="button-link" disabled={reset.isPending} onClick={() => { reset.mutate() }}>Forgot it? Email me a reset link</button></p>
      {reset.isSuccess && <p>We've emailed a reset link to {email}. Open it, set a new password, then change your phone number again.</p>}
      {reset.isError && <p className="field-error">{tooManyTries(reset.error) ? tooMany : noConnection}</p>}
    </>
  )
}

const DetailsForm = ({ saved }: Readonly<{ saved: Saved }>): ReactElement => {
  const client = useQueryClient()
  const start = { contact_name: saved.contact_name, business_name: saved.business_name, phone: saved.phone, state: saved.state, location_id: String(saved.location_id), delivery_address: saved.delivery_address }
  const [entries, setEntries] = useState(start)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [attempt, setAttempt] = useState(0)
  const [password, setPassword] = useState('')
  const [wrong, setWrong] = useState(false)
  const [phoneChanged, setPhoneChanged] = useState(false)
  const form = useFocusError(attempt)
  const save = useMutation({
    mutationFn: async (fields: Details) => {
      if (password !== '' && fields.phone !== saved.phone) {
        const signed = await db.auth.signInWithPassword({ email: saved.email, password })
        const bad = signed.error !== null && isAuthApiError(signed.error) && signed.error.code === 'invalid_credentials'
        setWrong(bad)
        if (bad) throw new NotAllowed()
        if (signed.error !== null) throw signed.error
      }
      return call(db, z.looseObject({}), 'update_profile', { fields })
    },
    onSuccess: (_reply, fields) => { setPassword(''); setWrong(false); setPhoneChanged(fields.phone !== saved.phone); return client.invalidateQueries() },
    onError: (error) => {
      if (error instanceof Refused) setErrors(z.partialRecord(z.enum(['contact_name', 'business_name', 'phone', 'location_id', 'delivery_address']), z.enum(['required', 'too_long', 'invalid'])).catch({}).parse(error.fields))
      setAttempt((count) => count + 1)
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const checked = checkProfile(entries)
    setErrors('errors' in checked ? checked.errors : {})
    setAttempt((count) => count + 1)
    if ('profile' in checked) save.mutate(checked.profile)
  }
  return (
    <form ref={form} className="form" noValidate onSubmit={submit}>
      <ApplicationFields entries={entries} errors={errors} disabled={save.isPending} change={(changes) => { save.reset(); setErrors((now) => clearChanged(now, changes)); setEntries((now) => ({ ...now, ...changes })) }} email={<Field label="Email" size="m" help="Change it in Email below.">{(props) => <input {...props} readOnly value={saved.email} />}</Field>} note="Changes apply to new orders only. Invoices you already have keep the details they were issued with." />
      {save.isSuccess && <div className="panel panel-success" role="status">Saved. New orders will use these details.{phoneChanged ? ' Charis will keep calling your previous number until our team has checked this new one. We\'ll email you when it\'s confirmed.' : ''}</div>}
      {save.isError && save.error instanceof NotAllowed && <div className="panel panel-waiting" role="status">{wrong ? 'That is not your password. ' : ''}To change your phone number, sign in again: enter your password and save. What you typed is kept. <ResetLink email={saved.email} /><Field label="Your password" size="m">{(props) => <input {...props} type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value) }} />}</Field></div>}
      {save.isError && !(save.error instanceof Refused) && !(save.error instanceof NotAllowed) && <div className="panel panel-error" role="alert">{tooManyTries(save.error) ? tooMany : isAuthApiError(save.error) ? 'We couldn\'t sign you in just now. Try again in a few minutes, or reset your password.' : noConnection}</div>}
      <div className="actions"><button data-bottom-cta type="submit" className="button" disabled={save.isPending}>Save changes</button><button type="button" className="button-link" disabled={save.isPending} onClick={() => { setEntries(start); setErrors({}); save.reset() }}>Cancel</button></div>
    </form>
  )
}

const PasswordForm = (): ReactElement => {
  const [current, setCurrent] = useState('')
  const [entries, setEntries] = useState({ password: '', again: '' })
  const [errors, setErrors] = useState<Readonly<{ password?: string; again?: string; current?: string }>>({})
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await db.auth.updateUser({ password: entries.password, current_password: current })
      if (error !== null) throw error
    },
    onSuccess: () => { setCurrent(''); setEntries({ password: '', again: '' }) },
    onError: (error) => {
      const words = passwordError(error)
      if (words !== null) setErrors({ password: words })
      else if (isAuthApiError(error) && error.status >= 400 && error.status < 500 && error.status !== 429) setErrors({ current: 'That is not your current password.' })
      setAttempt((count) => count + 1)
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = { ...checkPasswords(entries.password, entries.again), ...(current === '' ? { current: 'Enter your current password.' } : {}) }
    setErrors(bad)
    setAttempt((count) => count + 1)
    if (Object.keys(bad).length === 0) save.mutate()
  }
  const known = Object.keys(errors).length > 0
  return (
    <form ref={form} className="form" noValidate onSubmit={submit}>
      <Field label="Current password" size="m" error={errors.current}>{(props) => <input {...props} type="password" autoComplete="current-password" disabled={save.isPending} value={current} onChange={(event) => { setCurrent(event.target.value) }} />}</Field>
      <FormRow><PasswordFields fresh={false} size="m" entries={entries} errors={errors} disabled={save.isPending} change={(changes) => { setEntries((now) => ({ ...now, ...changes })) }} /></FormRow>
      {save.isSuccess && <div className="panel panel-success" role="status">Saved. Your password is changed.</div>}
      {save.isError && !known && <div className="panel panel-error" role="alert">{tooManyTries(save.error) ? tooMany : noConnection}</div>}
      <button data-bottom-cta type="submit" className="button" disabled={save.isPending}>Change password</button>
    </form>
  )
}

const EmailForm = ({ now }: Readonly<{ now: string }>): ReactElement => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const save = useMutation({
    mutationFn: async () => {
      const { error: wrong } = await db.auth.updateUser({ email: email.trim().toLowerCase() }, { emailRedirectTo: `${location.origin}/profile` })
      if (wrong !== null && !(isAuthApiError(wrong) && wrong.code === 'email_exists')) throw wrong
    },
  })
  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const bad = checkEmail(email) ?? (email.trim().toLowerCase() === now ? 'That is already your email' : undefined)
    setError(bad)
    setAttempt((count) => count + 1)
    if (bad === undefined) save.mutate()
  }
  return (
    <form ref={form} className="form" noValidate onSubmit={submit}>
      <Field label="New email" error={error} help="Changing your email sends a link to the old and new addresses. Both must be opened.">{(props) => <input {...props} type="email" autoComplete="email" disabled={save.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}</Field>
      {save.isSuccess && <div className="panel panel-neutral" role="status">If that address can be used, links are on their way. Open the one in each mailbox.</div>}
      {save.isError && <div className="panel panel-error" role="alert">{tooManyTries(save.error) ? tooMany : noConnection}</div>}
      <button data-bottom-cta type="submit" className="button" disabled={save.isPending}>Change email</button>
    </form>
  )
}

const Payout = ({ email }: Readonly<{ email: string }>): ReactElement | null => {
  const linked = useLinked(true)
  if (linked.data === undefined && linked.isError && !linked.isFetching) return <LinkedFailed what="Payout account" retry={() => { void linked.refetch() }} />
  return linked.data === true ? <PayoutAccountCard email={email} /> : null
}

export const Profile = (): ReactElement => {
  const { signOut } = useAccount()
  const profile = useProfile()
  return (
    <Page title="Profile">
      <div className="title-row">
        <h1>Your profile</h1>
        <button type="button" className="button button-secondary" onClick={() => { void signOut() }}>Sign out</button>
      </div>
      <Load query={profile}>
        {(saved) => (
          <>
            <p className="profile-sub">{saved.business_name} · distributor since {lagosDay(saved.created_at)} {saved.approval_status === 'approved' ? <Badge words="Approved, you can order" look="confirmed" /> : <Badge words="Application under review" look="review" />}</p>
            <div className="profile-grid">
              <section className="card stack profile-side" aria-labelledby="dealer-reference">
                <h2 id="dealer-reference">Dealer reference</h2>
                <strong className="reference">{saved.dealer_ref}</strong>
                <p className="muted">Permanent. It doesn't change when you edit your profile.</p>
                <CopyButton label="Copy reference" value={saved.dealer_ref} />
                <dl className="facts profile-facts">
                  <dt>Email</dt><dd>{saved.email}</dd>
                  <dt>Phone</dt><dd>{saved.phone}</dd>
                  <dt>Delivers to</dt><dd>{saved.city_lga}, {saved.state}</dd>
                </dl>
              </section>
              <div className="stack profile-main">
                <section className="card stack" aria-labelledby="business-details"><h2 id="business-details">Business details</h2><DetailsForm key={saved.dealer_ref} saved={saved} /></section>
                {saved.approval_status === 'approved' && <Payout email={saved.email} />}
                <section className="card stack" aria-labelledby="password-title"><h2 id="password-title">Password</h2><PasswordForm /></section>
                <section className="card stack" aria-labelledby="email-title"><h2 id="email-title">Email</h2><EmailForm now={saved.email} /></section>
              </div>
            </div>
          </>
        )}
      </Load>
    </Page>
  )
}
