import type { FieldErrors } from '@charis/shared/lib/rpc'
import type { Entries } from './draft'

const fieldErrorKeys = ['contact_name', 'business_name', 'phone', 'location_id', 'delivery_address', 'terms_version'] as const satisfies readonly (keyof FieldErrors)[]

// A field's error goes as soon as the field changes, so a stale message never sits beside a fixed value (owner, 15 December 2026). Changing the state also clears the city's error.
export const clearChanged = (errors: FieldErrors, changes: Partial<Entries>): FieldErrors => {
  const changed = new Set<string>(Object.keys(changes))
  if (changed.has('state')) changed.add('location_id')
  const kept: FieldErrors = {}
  for (const key of fieldErrorKeys) if (!changed.has(key) && errors[key] !== undefined) kept[key] = errors[key]
  return kept
}
