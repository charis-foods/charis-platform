import { Field } from '@charis/shared/components/Field'
import { useMutation } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { Narrow } from '../layout/Page'
import { db } from './client'
import { normalEmail } from './draft'
import { checkEmail, emailJustSent, noConnection, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { useFocusError } from '@charis/shared/auth/useFocusError'

export const ResetPassword = (): ReactElement => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const send = useMutation({
    mutationFn: async () => {
      const { error: problem } = await db.auth.resetPasswordForEmail(normalEmail(email), { redirectTo: `${location.origin}/update-password` })
      if (problem !== null && !emailJustSent(problem)) throw problem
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
        <Field label="Email" error={error}>
          {(props) => <input {...props} type="email" autoComplete="email" disabled={send.isPending} value={email} onChange={(event) => { setEmail(event.target.value) }} />}
        </Field>
        {send.isSuccess && <div className="panel panel-neutral" role="status">If that email has an account, a reset link is on its way.</div>}
        {send.isError && <div className="panel panel-error" role="alert">{tooManyTries(send.error) ? tooMany : noConnection}</div>}
        <button data-bottom-cta type="submit" className="button button-large" disabled={send.isPending}>Send reset link</button>
      </form>
      <p className="small centre"><Link to="/sign-in">Back to sign in</Link></p>
    </Narrow>
  )
}
