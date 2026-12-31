import { type Page } from '@playwright/test'
import { confirm } from '../../components/confirmation'
import { type Screen, screen } from '../../components/screen'
import { type StaffAccount, staffOne } from '../../framework/data'
import { step } from '../../framework/step'
import { adminUrl } from '../../framework/urls'
import { type Complete, complete, type Schedule, schedule } from './delivery'
import { type Applications, applications, type Dashboard, dashboard, type DistributorPage, distributorPage, type Notifications, notifications, type OrderList, orderList } from './lists'
import { type StaffOrder, staffOrder } from './order'
import { type Products, products } from './products'
import { type Reconcile, reconcile, type Review, review } from './review'
import { type Settings, settings } from './settings'
import { type StaffSignIn, staffSignIn } from './sign-in'

export type AdminApp = Screen & Readonly<{
  signIn: StaffSignIn
  dashboard: Dashboard
  orders: OrderList
  applications: Applications
  distributors: DistributorPage
  notifications: Notifications
  settings: Settings
  products: Products
  reconcile: Reconcile
  as: (account?: StaffAccount) => Promise<void>
  goto: (path: string) => Promise<void>
  order: (id: string) => StaffOrder
  review: (id: string) => Review
  schedule: (id: string) => Schedule
  complete: (id: string) => Complete
  confirm: (action: string, yes: string) => Promise<void>
  signOut: () => Promise<void>
  close: () => Promise<void>
}>

export const adminApp = (page: Page): AdminApp => {
  const base = screen(page)
  const signIn = staffSignIn(page)
  return {
    ...base,
    signIn,
    dashboard: dashboard(page),
    orders: orderList(page),
    applications: applications(page),
    distributors: distributorPage(page),
    notifications: notifications(page),
    settings: settings(page),
    products: products(page),
    reconcile: reconcile(page),
    as: (account = staffOne) => signIn.as(account),
    goto: (path) => step(`Open ${path} in the staff admin`, async () => { await page.goto(`${adminUrl}${path}`) }),
    order: (id) => staffOrder(page, id),
    review: (id) => review(page, id),
    schedule: (id) => schedule(page, id),
    complete: (id) => complete(page, id),
    confirm: (action, yes) => confirm(page, action, yes),
    signOut: () => step('Staff sign out', async () => { await base.button('Sign out').first().click() }),
    close: async () => { await page.context().close() },
  }
}
