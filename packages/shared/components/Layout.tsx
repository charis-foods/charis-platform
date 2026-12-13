import { useId, useState, type ReactElement, type ReactNode } from 'react'

export const FormRow = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => <div className="form-row">{children}</div>

type FiltersProps = Readonly<{ children: ReactNode; label?: string; dense?: boolean; onSubmit?: () => void }>

export const Filters = ({ children, label = 'Filters', dense = false, onSubmit }: FiltersProps): ReactElement => {
  const [open, setOpen] = useState(false)
  const id = useId()
  const className = dense ? 'filters filters-dense' : 'filters'
  const toggle = <button type="button" className="button button-secondary filters-toggle" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open) }}>{label}</button>
  if (onSubmit === undefined) return <div id={id} className={className} role="search" aria-label={label} data-open={String(open)}>{toggle}{children}</div>
  return (
    <form id={id} className={className} role="search" aria-label={label} data-open={String(open)} onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
      {toggle}{children}
    </form>
  )
}

type SegmentedProps<K extends string> = Readonly<{ label: string; value: K; change: (value: K) => void; options: readonly (readonly [K, ReactNode])[]; showLabel?: boolean; disabled?: boolean }>

export const Segmented = <K extends string,>({ label, value, change, options, showLabel = false, disabled = false }: SegmentedProps<K>): ReactElement => {
  const name = useId()
  return (
    <fieldset className="segmented" disabled={disabled}>
      <legend className={showLabel ? undefined : 'visually-hidden'}>{label}</legend>
      {options.map(([key, words]) => (
        <label key={key} className="segmented-option">
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => { change(key) }} />
          <span>{words}</span>
        </label>
      ))}
    </fieldset>
  )
}

export const RowActions = ({ children }: Readonly<{ children?: ReactNode }>): ReactElement => (
  <td className="row-actions"><span className="row-actions-list">{children}</span></td>
)

export const RowActionGap = ({ words }: Readonly<{ words: string }>): ReactElement => <span className="button-link row-actions-gap" aria-hidden="true">{words}</span>
