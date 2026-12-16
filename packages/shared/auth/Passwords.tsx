import { Field, type FieldSize } from '../components/Field'
import type { ReactElement } from 'react'

export type PasswordEntries = Readonly<{ password: string; again: string }>
type Props = Readonly<{ fresh: boolean; entries: PasswordEntries; errors: Readonly<{ password?: string; again?: string }>; disabled: boolean; size?: FieldSize; change: (changes: Partial<PasswordEntries>) => void }>

export const PasswordFields = ({ fresh, entries, errors, disabled, size, change }: Props): ReactElement => (
  <>
    <Field label={fresh ? 'Password' : 'New password'} help="At least 12 characters." required={fresh} error={errors.password} size={size}>
      {(props) => <input {...props} type="password" autoComplete="new-password" disabled={disabled} value={entries.password} onChange={(event) => { change({ password: event.target.value }) }} />}
    </Field>
    <Field label={fresh ? 'Confirm password' : 'Confirm new password'} required={fresh} error={errors.again} size={size}>
      {(props) => <input {...props} type="password" autoComplete="new-password" disabled={disabled} value={entries.again} onChange={(event) => { change({ again: event.target.value }) }} />}
    </Field>
  </>
)
