import { Field } from '@charis/shared/components/Field'
import { FormRow } from '@charis/shared/components/Layout'
import { locations, type FieldErrors } from '@charis/shared/lib/rpc'
import { useQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { db } from './client'
import type { Entries } from './draft'
import { fieldMessage, noConnection } from '@charis/shared/auth/messages'

type Props = Readonly<{ entries: Entries; errors: FieldErrors; disabled: boolean; email: ReactElement; note?: string; change: (changes: Partial<Entries>) => void }>

export const ApplicationFields = ({ entries, errors, disabled, email, note, change }: Props): ReactElement => {
  const places = useQuery({ queryKey: ['locations'], queryFn: () => locations(db), staleTime: Infinity })
  const states = [...new Set(places.data?.map((place) => place.state) ?? [])]
  const cities = places.data?.filter((place) => place.state === entries.state) ?? []
  const stateMissing = errors.location_id !== undefined && entries.state === ''
  return (
    <>
      <p className="hint"><span className="field-required">*</span> Required</p>
      <FormRow>
        <Field label="Contact name" required size="m" error={fieldMessage('contact_name', errors)}>
          {(props) => <input {...props} autoComplete="name" disabled={disabled} value={entries.contact_name} onChange={(event) => { change({ contact_name: event.target.value }) }} />}
        </Field>
        <Field label="Business or trading name" size="m" help="If you leave this blank, we use your contact name." error={fieldMessage('business_name', errors)}>
          {(props) => <input {...props} autoComplete="organization" disabled={disabled} value={entries.business_name} onChange={(event) => { change({ business_name: event.target.value }) }} />}
        </Field>
      </FormRow>
      <FormRow>
        {email}
        <Field label="Phone number" required size="s" error={fieldMessage('phone', errors)}>
          {(props) => <input {...props} type="tel" autoComplete="tel" disabled={disabled} value={entries.phone} onChange={(event) => { change({ phone: event.target.value }) }} />}
        </Field>
      </FormRow>
      <FormRow>
        <Field label="State or FCT" required size="s" error={stateMissing ? 'Choose your state' : undefined}>
          {(props) => (
            <select {...props} disabled={disabled} value={entries.state} onChange={(event) => { change({ state: event.target.value, location_id: '' }) }}>
              <option value="">Choose</option>
              {states.map((state) => <option key={state}>{state}</option>)}
            </select>
          )}
        </Field>
        <Field label="City / LGA" required size="s" error={stateMissing ? undefined : fieldMessage('location_id', errors)} help={entries.state === '' ? 'Choose a state first.' : undefined}>
          {(props) => (
            <select {...props} disabled={disabled || entries.state === ''} value={cities.some(({ id }) => String(id) === entries.location_id) ? entries.location_id : ''} onChange={(event) => { change({ location_id: event.target.value }) }}>
              <option value="">Choose</option>
              {cities.map(({ id, city_lga }) => <option key={id} value={id}>{city_lga}</option>)}
            </select>
          )}
        </Field>
      </FormRow>
      {places.isError && <div className="panel panel-error" role="alert">{noConnection} <button type="button" className="button button-secondary" onClick={() => { void places.refetch() }}>Try again</button></div>}
      <Field label="Delivery address" required size="full" help={note} error={fieldMessage('delivery_address', errors)}>
        {(props) => <textarea {...props} rows={2} autoComplete="street-address" disabled={disabled} value={entries.delivery_address} onChange={(event) => { change({ delivery_address: event.target.value }) }} />}
      </Field>
    </>
  )
}
