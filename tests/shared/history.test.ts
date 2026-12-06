import { expect, test } from 'vitest'
import { historyRow, historyValue, type HistoryNames } from '../../apps/admin/src/settings/history'

const names: HistoryNames = {
  product: (id) => (id === 'p1' ? 'Groundnut oil' : undefined),
  variant: (id) => (id === 'v1' ? 'Groundnut oil, 1 kg' : undefined),
  zone: (id) => (id === 'z1' ? 'Lagos, Ikeja' : undefined),
  place: (id) => (id === 7 ? 'Ikeja' : undefined),
  person: (id) => (id === 'a1' ? 'Test Staff' : 'Unknown'),
}

test('a price change is one row with the item named and the money in naira', () => {
  expect(historyRow({ table_name: 'variant_prices', old_value: { id: 'x', variant_id: 'v1', price_kobo: 100000, version: 1 }, new_value: { id: 'x', variant_id: 'v1', price_kobo: 199915, version: 2 } }, names))
    .toEqual({ what: 'Distributor price: Groundnut oil, 1 kg', kind: 'Changed', changes: [{ field: 'Distributor price', before: '₦1,000.00', after: '₦1,999.15' }] })
  expect(historyRow({ table_name: 'variant_sm_prices', old_value: null, new_value: { id: 'x', variant_id: 'gone', price_kobo: 240000, version: 1 } }, names))
    .toEqual({ what: 'Supermarket price: A removed variant', kind: 'Added', changes: [{ field: 'Supermarket price', before: 'None', after: '₦2,400.00' }] })
})

test('several fields changed together stay in one row, with readable names', () => {
  const row = historyRow({ table_name: 'settings', old_value: { id: 1, lead_time_days: 7, seller_rc_number: 'RC-1', contact_phone: '0801', version: 3, notification_recipients: ['a@x.test'] }, new_value: { id: 1, lead_time_days: 8, seller_rc_number: 'RC-2', contact_phone: '0801', version: 4, notification_recipients: [] } }, names)
  expect(row).toEqual({ what: 'Settings', kind: 'Changed', changes: [
    { field: 'Lead time (days)', before: '7', after: '8' }, { field: 'RC number', before: 'RC-1', after: 'RC-2' }, { field: 'Notification recipients', before: 'a@x.test', after: 'None' },
  ] })
})

test('a change to hidden fields only shows no row, and nothing at all shows no row', () => {
  expect(historyRow({ table_name: 'settings', old_value: { id: 1, version: 1 }, new_value: { id: 1, version: 2 } }, names)).toBeNull()
  expect(historyRow({ table_name: 'settings', old_value: null, new_value: null }, names)).toBeNull()
})

test('variants name their product and hide its id; units read as words', () => {
  expect(historyRow({ table_name: 'product_variants', old_value: { id: 'v1', product_id: 'p1', label: '1 kg', ordering_unit: null, available: false }, new_value: { id: 'v1', product_id: 'p1', label: '1 kg', ordering_unit: 'carton', available: true } }, names))
    .toEqual({ what: 'Variant: Groundnut oil, 1 kg', kind: 'Changed', changes: [{ field: 'Sold per', before: 'None', after: 'Carton' }, { field: 'Available to order', before: 'No', after: 'Yes' }] })
  expect(historyRow({ table_name: 'product_variants', old_value: null, new_value: { id: 'v2', product_id: 'gone', label: '5 kg', ordering_unit: null } }, names)?.what).toBe('Variant: A removed product, 5 kg')
})

test('removed rows list what was there; restrictions and zones name their places', () => {
  expect(historyRow({ table_name: 'variant_restrictions', old_value: { id: 'r', variant_id: 'v1', zone_id: 'z1', version: 1 }, new_value: null }, names))
    .toEqual({ what: 'Delivery restriction: Groundnut oil, 1 kg', kind: 'Removed', changes: [{ field: 'Cannot be delivered to', before: 'Lagos, Ikeja', after: 'None' }] })
  expect(historyRow({ table_name: 'delivery_zones', old_value: null, new_value: { id: 'z', state: 'Lagos', location_id: 7, charge_kobo: null, enabled: false } }, names))
    .toEqual({ what: 'Delivery zone: Lagos, Ikeja', kind: 'Added', changes: [{ field: 'State', before: 'None', after: 'Lagos' }, { field: 'City / LGA', before: 'None', after: 'Ikeja' }, { field: 'Enabled', before: 'None', after: 'No' }] })
  expect(historyRow({ table_name: 'delivery_zones', old_value: null, new_value: { id: 'z', state: 'Lagos', location_id: null } }, names)?.what).toBe('Delivery zone: Lagos, whole state')
  expect(historyRow({ table_name: 'delivery_zones', old_value: null, new_value: { id: 'z', state: 'Lagos', location_id: 9 } }, names)?.what).toBe('Delivery zone: Lagos, a removed place')
})

test('each kind of setting is named', () => {
  const what = (table: string, row: Readonly<Record<string, unknown>>): string | undefined => historyRow({ table_name: table, old_value: null, new_value: row }, names)?.what
  expect(what('admins', { user_id: 'a1', display_name: 'Test Staff', status: 'active' })).toBe('Admin: Test Staff')
  expect(what('products', { id: 'p', name: 'Groundnut oil' })).toBe('Product: Groundnut oil')
  expect(what('outlet_types', { id: 't', name: 'Supermarket' })).toBe('Outlet type: Supermarket')
  expect(what('locations', { id: 3, state: 'Lagos', city_lga: 'Ikeja' })).toBe('Place: Ikeja, Lagos')
  expect(what('outlet_towns', { id: 't', state: 'Rivers', name: 'Port Harcourt' })).toBe('Town: Port Harcourt, Rivers')
  expect(what('bank_account_refused', { bank_name: 'GTBank' })).toBe('Bank account refused')
  expect(historyRow({ table_name: 'bank_account_refused', old_value: null, new_value: { bank_name: 'GTBank' } }, names)).toEqual({ what: 'Bank account refused', kind: 'Refused', changes: [{ field: 'Bank', before: 'None', after: 'GTBank' }] })
  expect(what('something_new', { odd_field: 'x' })).toBe('Setting')
  expect(historyRow({ table_name: 'something_new', old_value: null, new_value: { odd_field: 'x', price_kobo: 5 } }, names)?.changes).toEqual([{ field: 'Odd field', before: 'None', after: 'x' }, { field: 'Price', before: 'None', after: '₦0.05' }])
})

test('values read as words', () => {
  expect(historyValue('removed_by', 'a1', names)).toBe('Test Staff')
  expect(historyValue('factor_id', 'f', names)).toBe('Set')
  expect(historyValue('factor_id', null, names)).toBe('None')
  expect(historyValue('image_path', 'abc.png', names)).toBe('An uploaded image')
  expect(historyValue('image_path', '', names)).toBe('None')
  expect(historyValue('zone_id', 'gone', names)).toBe('A removed zone')
  expect(historyValue('zone_id', 5, names)).toBe('5')
  expect(historyValue('location_id', 9, names)).toBe('A removed place')
  expect(historyValue('location_id', 'x', names)).toBe('x')
  expect(historyValue('removed_by', 4, names)).toBe('4')
  expect(historyValue('ordering_unit', 3, names)).toBe('3')
  expect(historyValue('charge_kobo', 'x', names)).toBe('x')
  expect(historyValue('activated_at', '2026-12-06T09:30:00Z', names)).toMatch(/10:30.*WAT$/)
  expect(historyValue('activated_at', 5, names)).toBe('5')
  expect(historyValue('aliases', ['PH', 3, true], names)).toBe('PH, 3, ')
  expect(historyValue('data', { a: 1 }, names)).toBe('{"a":1}')
  expect(historyValue('data', undefined, names)).toBe('None')
})
