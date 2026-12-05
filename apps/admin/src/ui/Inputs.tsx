import { Field } from '@charis/shared/components/Field'
import type { ReactElement, ReactNode } from 'react'

type TextProps = Readonly<{ label: string; value: string; change: (value: string) => void; error?: string | undefined; help?: string | undefined; disabled?: boolean; type?: 'text' | 'email' | 'tel' | 'search'; mode?: 'text' | 'numeric' | 'decimal' }>

export const TextInput = ({ label, value, change, error, help, disabled = false, type = 'text', mode = 'text' }: TextProps): ReactElement => (
  <Field label={label} error={error} help={help}>
    {(props) => <input {...props} type={type} inputMode={mode} autoComplete="off" disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

export const MoneyInput = (props: Omit<TextProps, 'type' | 'mode'>): ReactElement => <TextInput {...props} mode="decimal" />

export const AreaInput = ({ label, value, change, error, help, disabled = false }: Omit<TextProps, 'type' | 'mode'>): ReactElement => (
  <Field label={label} error={error} help={help}>
    {(props) => <textarea {...props} rows={2} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

export const DateInput = ({ label, value, change, error, help, disabled = false, min, max }: Omit<TextProps, 'type' | 'mode'> & Readonly<{ min?: string; max?: string }>): ReactElement => (
  <Field label={label} error={error} help={help}>
    {(props) => <input {...props} type="date" min={min} max={max} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

type SelectProps = Readonly<{ label: string; value: string; change: (value: string) => void; options: readonly (readonly [string, string] | readonly [string, string, boolean])[]; error?: string | undefined; help?: string | undefined; disabled?: boolean }>

export const SelectInput = ({ label, value, change, options, error, help, disabled = false }: SelectProps): ReactElement => (
  <Field label={label} error={error} help={help}>
    {(props) => <select {...props} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }}>{options.map(([key, words, off]) => <option key={key} value={key} disabled={off === true}>{words}</option>)}</select>}
  </Field>
)

export const Tick = ({ checked, change, disabled = false, error, children }: Readonly<{ checked: boolean; change: (value: boolean) => void; disabled?: boolean; error?: string | undefined; children: ReactNode }>): ReactElement => (
  <div className="field">
    <label className="check"><input type="checkbox" checked={checked} disabled={disabled} aria-invalid={error === undefined ? undefined : true} onChange={(event) => { change(event.target.checked) }} /><span>{children}</span></label>
    {error !== undefined && <span className="field-error">{error}</span>}
  </div>
)

export const Facts = ({ rows }: Readonly<{ rows: readonly (readonly [string, ReactNode])[] }>): ReactElement => (
  <dl className="facts">{rows.map(([label, value]) => [<dt key={`${label}-t`}>{label}</dt>, <dd key={`${label}-d`}>{value}</dd>])}</dl>
)
