import { useId, type ReactElement, type ReactNode } from 'react'

export type FieldSize = 'xs' | 's' | 'm' | 'l' | 'full'

type ControlProps = Readonly<{ id: string; 'aria-invalid': true | undefined; 'aria-describedby': string | undefined; 'aria-required': true | undefined }>
type Props = Readonly<{ label: string; error?: string | undefined; help?: string | undefined; side?: ReactNode; size?: FieldSize | undefined; required?: boolean; children: (props: ControlProps) => ReactElement }>

export const fieldClass = (size: FieldSize | undefined): string => (size === undefined ? 'field' : `field field-${size}`)

export const Field = ({ label, error, help, side, size, required, children }: Props): ReactElement => {
  const id = useId()
  const described = [help === undefined ? '' : `${id}-help`, error === undefined ? '' : `${id}-error`].join(' ').trim()
  return (
    <div className={fieldClass(size)}>
      <div className="field-top">{required === true ? <span><label htmlFor={id}>{label}</label><span className="field-required" aria-hidden="true"> *</span></span> : <label htmlFor={id}>{label}</label>}{side}</div>
      {children({ id, 'aria-invalid': error === undefined ? undefined : true, 'aria-describedby': described === '' ? undefined : described, 'aria-required': required === true ? true : undefined })}
      {help !== undefined && <span id={`${id}-help`} className="field-help">{help}</span>}
      {error !== undefined && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  )
}
