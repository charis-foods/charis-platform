import { Field } from '@charis/shared/components/Field'
import { checkProfile } from '@charis/shared/lib/profile'
import { myAccountStatus, RefusedFields, registerDistributor, type FieldErrors, type Profile } from '@charis/shared/lib/rpc'
import { termsVersion } from '@charis/shared/lib/terms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { BiCheck } from 'react-icons/bi'
import { Narrow } from '../layout/Page'
import { accountKey } from './account'
import { ApplicationFields } from './Application'
import { clearChanged } from './clearErrors'
import { db } from './client'
import { noEntries, readDraft, removeDraft } from './draft'
import { checkPasswords, noConnection, passwordError, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { PasswordFields } from '@charis/shared/auth/Passwords'
import { useFocusError } from '@charis/shared/auth/useFocusError'

type Props = Readonly<{ email: string; hasPassword: boolean; userId: string }>

export const CompleteProfile = ({ email, hasPassword, userId }: Props): ReactElement => {
  const client = useQueryClient()
  const [kept] = useState(() => readDraft(email))
  const [entries, setEntries] = useState(kept ?? noEntries)
  const [passwords, setPasswords] = useState({ password: '', again: '' })
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [passwordErrors, setPasswordErrors] = useState<Readonly<{ password?: string; again?: string }>>({})
  const [agreeError, setAgreeError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)

  const send = useMutation({
    mutationFn: async (profile: Profile) => {
      if (!hasPassword) {
        const { error } = await db.auth.updateUser({ password: passwords.password })
        if (error !== null) throw error
        client.setQueryData(accountKey(userId), { status: 'no_profile', email, verified: true, has_password: true })
      }
      await registerDistributor(db, profile, termsVersion)
      return myAccountStatus(db)
    },
    onSuccess: (account) => {
      removeDraft(email)
      client.setQueryData(accountKey(userId), account)
    },
    onError: (error) => {
      if (error instanceof RefusedFields) setErrors(error.fields)
      const words = passwordError(error)
      if (words !== null) setPasswordErrors({ password: words })
      setAttempt((count) => count + 1)
      void client.invalidateQueries({ queryKey: accountKey(userId) })
    },
  })

  const submit = (event: SubmitEvent): void => {
    event.preventDefault()
    const checked = checkProfile(entries)
    const badPasswords = hasPassword ? {} : checkPasswords(passwords.password, passwords.again)
    setErrors('errors' in checked ? checked.errors : {})
    setPasswordErrors(badPasswords)
    setAgreeError(!agreed)
    setAttempt((count) => count + 1)
    if ('errors' in checked || Object.keys(badPasswords).length > 0 || !agreed) return
    send.mutate(checked.profile)
  }

  const shown = send.error instanceof RefusedFields || passwordError(send.error) !== null ? null : send.error
  const termsRefused = send.error instanceof RefusedFields && send.error.fields.terms_version !== undefined
  return (
    <Narrow title="Finish your application" heading="Email verified. Finish your application">
      <p>{hasPassword ? 'Check your details and send your application to Charis.' : 'Check your details, set a password and send your application to Charis.'}</p>
      {kept === null && <div className="panel panel-neutral" role="status">Fill in your details again. The details you typed stay in the browser where you typed them, so they are not here if you opened the link somewhere else.</div>}
      {!hasPassword && <p className="hint">Finish in this tab. If it closes before you submit, use Forgot password on the sign-in page with {email} to come back here.</p>}
      <form ref={form} className="form" noValidate onSubmit={submit}>
        <ApplicationFields entries={entries} errors={errors} disabled={send.isPending} change={(changes) => { setErrors((now) => clearChanged(now, changes)); setEntries((now) => ({ ...now, ...changes })) }} email={(
          <Field label="Email" size="m" help="✓ Verified">{(props) => <input {...props} type="email" readOnly value={email} />}</Field>
        )} />
        {hasPassword
          ? <div className="panel panel-neutral" role="status">Your password is saved.</div>
          : <PasswordFields fresh entries={passwords} errors={passwordErrors} disabled={send.isPending} change={(changes) => { setPasswords((now) => ({ ...now, ...changes })) }} />}
        <div className="field">
          <label className="check check-terms">
            <input type="checkbox" disabled={send.isPending} checked={agreed} aria-invalid={agreeError && !agreed ? true : undefined} aria-describedby={agreeError && !agreed ? 'agree-error' : undefined} onChange={(event) => { setAgreed(event.target.checked) }} />
            <span>I agree to the <a href="/terms" target="_blank" rel="noopener">distributor terms and privacy notice</a>.</span>
          </label>
          {agreeError && !agreed && <span id="agree-error" className="field-error">Tick the box to agree to the terms</span>}
        </div>
        {termsRefused && <div className="panel panel-error" role="alert">The terms have changed. Reload this page and read them again.</div>}
        {shown !== null && <div className="panel panel-error" role="alert">{tooManyTries(shown) ? tooMany : noConnection}</div>}
        <button data-bottom-cta type="submit" className="pill" disabled={send.isPending}><span className="pill-dot"><BiCheck size={24} aria-hidden /></span>Submit application</button>
        <p>Your permanent dealer reference is created when you submit.</p>
      </form>
    </Narrow>
  )
}
