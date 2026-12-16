import { expect, test } from 'vitest'
import { clearChanged } from '../../apps/portal/src/auth/clearErrors'

test('changing a field clears only its own error (owner, 15 December 2026)', () => {
  expect(clearChanged({ phone: 'invalid', business_name: 'required' }, { phone: '08067930851' })).toEqual({ business_name: 'required' })
})

test('changing the state also clears the city error', () => {
  expect(clearChanged({ location_id: 'required', phone: 'invalid' }, { state: 'FCT', location_id: '' })).toEqual({ phone: 'invalid' })
  expect(clearChanged({ location_id: 'required' }, { state: 'Lagos' })).toEqual({})
})

test('a change to a field with no error leaves the others as they are', () => {
  expect(clearChanged({ delivery_address: 'too_long' }, { contact_name: 'Ada' })).toEqual({ delivery_address: 'too_long' })
})
