import type { HelpLink } from './HelpBox'

export const distributorLinks: Readonly<Record<string, HelpLink>> = {
  products: { label: 'Open Products', path: '/products' },
  orders: { label: 'Open Orders', path: '/orders' },
  supermarkets: { label: 'Open My supermarkets', path: '/supermarkets' },
  payouts: { label: 'Open Payouts', path: '/supermarkets/payouts' },
  profile: { label: 'Open Profile', path: '/profile' },
}
