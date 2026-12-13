import { useMutation } from '@tanstack/react-query'
import { useState, type ReactElement, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Narrow } from '../layout/Page'
import { useAccount } from './account'
import { db } from './client'
import { hasPayoutDraft } from '../supermarkets/draft'
import { checkPasswords, noConnection, passwordError, tooMany, tooManyTries } from '@charis/shared/auth/messages'
import { PasswordFields } from '@charis/shared/auth/Passwords'
import { useFocusError } from '@charis/shared/auth/useFocusError'

export const UpdatePassword = (): ReactElement => {
  const { passwordSaved } = useAccount()
  const navigate = useNavigate()
  const [entries, setEntries] = useState({ password: '', again: '' })
  const [errors, setErrors] = useState<Readonly<{ password?: string; again?: string }>>({})
  const [attempt, setAttempt] = useState(0)
  const form = useFocusError(attempt)
  const save = useMutation({
    mutationFn: async () => {
      const { data, error } = await db.auth.updateUser({ password: entries.password })
      if (error !== null) throw error
      return data.user.email ?? ''
    },
    onSuccess: (email) => {
      passwordSaved()
      void navigate(email !== '' && hasPayoutDraft(email) ? '/profile' : '/', { replace: true })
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
        <button data-bottom-cta type="submit" className="button button-large" disabled={save.isPending}>Save password</button>
      </form>
    </Narrow>
  )
}
