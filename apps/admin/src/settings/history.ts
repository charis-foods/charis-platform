import { lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'

type Value = Readonly<Record<string, unknown>> | null

export type HistoryEntry = Readonly<{ table_name: string; old_value: Value; new_value: Value }>

export type HistoryNames = Readonly<{
  product: (id: string) => string | undefined
  variant: (id: string) => string | undefined
  zone: (id: string) => string | undefined
  place: (id: number) => string | undefined
  person: (id: string) => string
}>

export type HistoryChange = Readonly<{ field: string; before: string; after: string }>
export type HistoryRow = Readonly<{ what: string; kind: 'Added' | 'Changed' | 'Removed' | 'Refused'; changes: readonly HistoryChange[] }>

export const tableWords: Readonly<Record<string, string>> = {
  settings: 'Settings', admins: 'Admin', products: 'Product', product_variants: 'Variant', variant_prices: 'Distributor price', delivery_zones: 'Delivery zone', variant_restrictions: 'Delivery restriction',
  locations: 'Place', bank_account_refused: 'Bank account refused', outlet_towns: 'Town', outlet_types: 'Outlet type', variant_sm_prices: 'Supermarket price',
}

const fieldWords: Readonly<Record<string, string>> = {
  lead_time_days: 'Lead time (days)', lead_time_basis: 'Lead time counted in', contact_phone: 'Contact phone', contact_email: 'Contact email', notification_recipients: 'Notification recipients',
  seller_legal_name: 'Seller legal name', seller_rc_number: 'RC number', seller_address: 'Seller address', charis_tin: 'Charis TIN', bank_name: 'Bank', bank_account_name: 'Account name', bank_account_number: 'Account number',
  display_name: 'Name', email: 'Email', role: 'Role', status: 'Status', enrolment_opened_at: 'Enrolment opened', activated_at: 'Activated', removed_by: 'Removed by', removed_at: 'Removed', factor_id: 'Second code',
  name: 'Name', category: 'Category', description: 'Description', image_path: 'Image', active: 'Shown', label: 'Size or variant', ordering_unit: 'Sold per', units_per_ordering_unit: 'Units in each',
  available: 'Available to order', min_qty: 'Minimum', qty_increment: 'Step', state: 'State', location_id: 'City / LGA', charge_kobo: 'Delivery charge', enabled: 'Enabled', zone_id: 'Cannot be delivered to',
  city_lga: 'City / LGA', slug: 'Web address', aliases: 'Other names', sort_order: 'Order in lists', retired: 'Retired',
}

const priceWords: Readonly<Record<string, string>> = { variant_prices: 'Distributor price', variant_sm_prices: 'Supermarket price' }

const hidden = (table: string, key: string): boolean =>
  ['id', 'version', 'created_at', 'updated_at'].includes(key) || (key === 'variant_id' && table !== 'product_variants') || (key === 'product_id' && table === 'product_variants') || (key === 'user_id' && table === 'admins')

const fieldName = (table: string, key: string): string => {
  if (key === 'price_kobo') return priceWords[table] ?? 'Price'
  const words = fieldWords[key] ?? key.replace(/_/g, ' ')
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
}

const text = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '')

export const historyValue = (key: string, value: unknown, names: HistoryNames): string => {
  if (value === undefined || value === null || value === '') return 'None'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length === 0 ? 'None' : value.map(text).join(', ')
  if (key.endsWith('_kobo') && typeof value === 'number') return money(value)
  if (key === 'factor_id') return 'Set'
  if (key === 'image_path') return 'An uploaded image'
  if (key === 'location_id' && typeof value === 'number') return names.place(value) ?? 'A removed place'
  if (key === 'zone_id' && typeof value === 'string') return names.zone(value) ?? 'A removed zone'
  if (key === 'removed_by' && typeof value === 'string') return names.person(value)
  if (key === 'ordering_unit' && typeof value === 'string') return `${value.charAt(0).toUpperCase()}${value.slice(1)}`
  if (key.endsWith('_at') && typeof value === 'string') return `${lagosTime(value)} WAT`
  return typeof value === 'object' ? JSON.stringify(value) : text(value)
}

const itemName = (table: string, row: Readonly<Record<string, unknown>>, names: HistoryNames): string => {
  const variant = (): string => names.variant(text(row['variant_id'])) ?? 'A removed variant'
  switch (table) {
    case 'admins':
    case 'products':
    case 'outlet_types': return text(row[table === 'admins' ? 'display_name' : 'name'])
    case 'product_variants': return `${names.product(text(row['product_id'])) ?? 'A removed product'}, ${text(row['label'])}`
    case 'variant_prices':
    case 'variant_sm_prices':
    case 'variant_restrictions': return variant()
    case 'delivery_zones': return `${text(row['state'])}, ${typeof row['location_id'] === 'number' ? names.place(row['location_id']) ?? 'a removed place' : 'whole state'}`
    case 'locations': return `${text(row['city_lga'])}, ${text(row['state'])}`
    case 'outlet_towns': return `${text(row['name'])}, ${text(row['state'])}`
    default: return ''
  }
}

export const historyRow = (entry: HistoryEntry, names: HistoryNames): HistoryRow | null => {
  const { table_name: table, old_value: before, new_value: after } = entry
  const row = after ?? before
  if (row === null) return null
  const kind = table === 'bank_account_refused' ? 'Refused' : before === null ? 'Added' : after === null ? 'Removed' : 'Changed'
  const [b, a] = [before ?? {}, after ?? {}]
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((key) => !hidden(table, key))
  const changed = keys.filter((key) => kind === 'Changed' ? JSON.stringify(b[key]) !== JSON.stringify(a[key]) : row[key] !== null)
  if (changed.length === 0) return null
  const item = itemName(table, row, names)
  const what = `${tableWords[table] ?? 'Setting'}${item === '' ? '' : `: ${item}`}`
  return { what, kind, changes: changed.map((key) => ({ field: fieldName(table, key), before: historyValue(key, b[key], names), after: historyValue(key, a[key], names) })) }
}
