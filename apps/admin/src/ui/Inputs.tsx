import { Field, type FieldSize } from '@charis/shared/components/Field'
import type { ReactElement, ReactNode } from 'react'

export type { FieldSize }

type Base = Readonly<{ label: string; value: string; change: (value: string) => void; error?: string | undefined; help?: string | undefined; disabled?: boolean; size?: FieldSize; placeholder?: string }>
type TextProps = Base & Readonly<{ type?: 'text' | 'email' | 'tel' | 'search'; mode?: 'text' | 'numeric' | 'decimal'; number?: boolean }>

export const TextInput = ({ label, value, change, error, help, disabled = false, type = 'text', mode = 'text', number = false, size = number ? 'xs' : 'l', placeholder }: TextProps): ReactElement => (
  <Field label={label} error={error} help={help} size={size}>
    {(props) => <input {...props} className={number ? 'num' : undefined} type={type} inputMode={mode} autoComplete="off" placeholder={placeholder} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

export const MoneyInput = ({ size = 's', ...props }: Base): ReactElement => <TextInput {...props} size={size} mode="decimal" number />

export const AreaInput = ({ label, value, change, error, help, disabled = false, size = 'full', placeholder, bottomCta = false }: Base & Readonly<{ bottomCta?: boolean }>): ReactElement => (
  <Field label={label} error={error} help={help} size={size}>
    {(props) => <textarea {...props} data-bottom-cta={bottomCta ? '' : undefined} rows={2} placeholder={placeholder} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

export const DateInput = ({ label, value, change, error, help, disabled = false, size = 's', min, max }: Omit<Base, 'placeholder'> & Readonly<{ min?: string; max?: string }>): ReactElement => (
  <Field label={label} error={error} help={help} size={size}>
    {(props) => <input {...props} type="date" min={min} max={max} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }} />}
  </Field>
)

type SelectProps = Omit<Base, 'placeholder'> & Readonly<{ options: readonly (readonly [string, string] | readonly [string, string, boolean])[] }>

export const SelectInput = ({ label, value, change, options, error, help, disabled = false, size = 'm' }: SelectProps): ReactElement => (
  <Field label={label} error={error} help={help} size={size}>
    {(props) => <select {...props} disabled={disabled} value={value} onChange={(event) => { change(event.target.value) }}>{options.map(([key, words, off]) => <option key={key} value={key} disabled={off === true}>{words}</option>)}</select>}
  </Field>
)

export const Tick = ({ checked, change, disabled = false, error, bottomCta = false, children }: Readonly<{ checked: boolean; change: (value: boolean) => void; disabled?: boolean; error?: string | undefined; bottomCta?: boolean; children: ReactNode }>): ReactElement => (
  <div className="field">
    <label className="check" data-bottom-cta={bottomCta ? '' : undefined}><input type="checkbox" checked={checked} disabled={disabled} aria-invalid={error === undefined ? undefined : true} onChange={(event) => { change(event.target.checked) }} /><span>{children}</span></label>
    {error !== undefined && <span className="field-error">{error}</span>}
  </div>
)

export const Facts = ({ rows }: Readonly<{ rows: readonly (readonly [string, ReactNode])[] }>): ReactElement => (
  <dl className="facts">{rows.map(([label, value]) => [<dt key={`${label}-t`}>{label}</dt>, <dd key={`${label}-d`}>{value}</dd>])}</dl>
)

export const addNames = (names: readonly string[], text: string): readonly string[] =>
  text.split(',').map((name) => name.trim()).filter((name) => name !== '').reduce<readonly string[]>((all, name) => (all.some((n) => n.toLowerCase() === name.toLowerCase()) ? all : [...all, name]), names)

type TagsProps = Readonly<{ label: string; value: readonly string[]; change: (names: readonly string[]) => void; typed: string; type: (text: string) => void; error?: string | undefined; help?: string | undefined; disabled?: boolean; size?: FieldSize; placeholder?: string }>

export const TagsInput = ({ label, value, change, typed, type, error, help, disabled = false, size = 'l', placeholder }: TagsProps): ReactElement => (
  <Field label={label} error={error} help={help} size={size}>
    {(props) => (
      <div className="tags-box">
        {value.map((name) => (
          <span key={name} className="tag">{name}<button type="button" className="tag-remove" aria-label={`Remove ${name}`} disabled={disabled} onClick={() => { change(value.filter((n) => n !== name)) }}>×</button></span>
        ))}
        <input {...props} className="tags-input" type="text" autoComplete="off" placeholder={placeholder} disabled={disabled} value={typed}
          onChange={(event) => {
            const text = event.target.value
            const cut = text.lastIndexOf(',')
            if (cut === -1) { type(text); return }
            change(addNames(value, text.slice(0, cut)))
            type(text.slice(cut + 1).trimStart())
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') { event.preventDefault(); change(addNames(value, typed)); type('') }
            if (event.key === 'Backspace' && typed === '' && value.length > 0) change(value.slice(0, -1))
          }} />
      </div>
    )}
  </Field>
)
