import type { HelpLink } from './HelpBox'

export type Audience = 'staff' | 'distributors'

export const helpLinks: Readonly<Record<Audience, Readonly<Record<string, HelpLink>>>> = {
  staff: {
    outlets: { label: 'Open Outlets', path: '/outlets' },
    supermarkets: { label: 'Open Supermarkets', path: '/supermarkets/accounts' },
    supermarket_orders: { label: 'Open supermarket orders', path: '/supermarkets/orders' },
    owed: { label: 'Open Who owes us', path: '/supermarkets/owed' },
    payouts: { label: 'Open payouts', path: '/supermarkets/payouts' },
    orders: { label: 'Open Orders', path: '/orders' },
    applications: { label: 'Open Applications', path: '/applications' },
    distributors: { label: 'Open Distributors', path: '/distributors' },
    website_answers: { label: 'Open Website answers', path: '/website-answers' },
    blog: { label: 'Open Blog', path: '/blog' },
    records: { label: 'Open Business records', path: '/records' },
    settings: { label: 'Open Settings', path: '/settings' },
    help_answers: { label: 'Open Help answers', path: '/help-answers/questions' },
  },
  distributors: {
    products: { label: 'Open Products', path: '/products' },
    orders: { label: 'Open Orders', path: '/orders' },
    supermarkets: { label: 'Open My supermarkets', path: '/supermarkets' },
    payouts: { label: 'Open Payouts', path: '/supermarkets/payouts' },
    profile: { label: 'Open Profile', path: '/profile' },
  },
}
