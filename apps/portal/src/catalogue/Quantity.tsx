import { useId, type ReactElement } from 'react'

const maxQty = 100_000
const lastQty = (min: number, step: number): number => min + Math.floor((maxQty - min) / step) * step

export const validQty = (text: string, min: number, step: number): boolean => /^\d{1,6}$/.test(text) && Number(text) >= min && Number(text) <= maxQty && (Number(text) - min) % step === 0

export const lower = (qty: number, min: number, step: number): number => Math.max(min, min + (Math.ceil((qty - min) / step) - 1) * step)
export const higher = (qty: number, min: number, step: number): number => (qty < min ? min : Math.min(lastQty(min, step), min + (Math.floor((qty - min) / step) + 1) * step))

type Props = Readonly<{ name: string; value: string; min: number; step: number; change: (value: string) => void; disabled: boolean; error?: string | undefined; commit?: () => void }>

export const Quantity = ({ name, value, min, step, change, disabled, error, commit }: Props): ReactElement => {
  const id = useId()
  const now = /^\d+$/.test(value) ? Number(value) : 0
  return (
    <div className="field">
      <label htmlFor={id}>Quantity</label>
      <div className="quantity">
        <button type="button" aria-label={`Fewer ${name}`} disabled={disabled || now <= min} onClick={() => { change(String(lower(now, min, step))) }}>−</button>
        <input id={id} inputMode="numeric" autoComplete="off" disabled={disabled} value={value} aria-label={`Quantity of ${name}`} aria-invalid={error === undefined ? undefined : true} aria-describedby={error === undefined ? undefined : `${id}-error`} onChange={(event) => { change(event.target.value.replace(/\s/g, '')) }} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') commit?.() }} />
        <button type="button" aria-label={`More ${name}`} disabled={disabled || now >= lastQty(min, step)} onClick={() => { change(String(higher(now, min, step))) }}>+</button>
      </div>
      {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  )
}
