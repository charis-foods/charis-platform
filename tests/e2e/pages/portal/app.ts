import { type Page } from '@playwright/test'
import { type Screen, screen } from '../../components/screen'
import { db } from '../../framework/db'
import { type Distributor, orderFor, people } from '../../framework/people'
import { portalUrl } from '../../framework/urls'
import { type Header, header, type Passwords, passwords, type Register, register, type SignIn, signIn } from './account'
import { type Invoice, invoice, type Order, order, type Orders, orders, type Pay, pay, type Profile, profile, type Report } from './orders'
import { type Cart, cart, type Products, products } from './shop'

export type Placed = Readonly<{ who: Distributor; id: string }>

export type PortalApp = Screen & Readonly<{
  signIn: SignIn
  register: Register
  passwords: Passwords
  header: Header
  products: Products
  cart: Cart
  orders: Orders
  profile: Profile
  goto: (path?: string) => Promise<void>
  order: (id: string) => Order
  invoice: (id: string) => Invoice
  pay: (id: string) => Pay
  asNewDistributor: () => Promise<Distributor>
  orderThroughScreens: () => Promise<string>
  withPlacedOrder: () => Promise<Placed>
  withOrderReady: () => Promise<Placed>
  withCart: () => Promise<Distributor>
  reportPayment: (id: string, report?: Report) => Promise<void>
  forgetSession: () => Promise<void>
  close: () => Promise<void>
}>

export const portalApp = (page: Page): PortalApp => {
  const login = signIn(page)
  const shop = products(page)
  const basket = cart(page)
  const asNewDistributor = async (): Promise<Distributor> => {
    const who = await people.distributor()
    await login.as(who)
    return who
  }
  const orderThroughScreens = async (): Promise<string> => {
    await shop.open()
    await shop.add()
    await basket.open()
    const id = await basket.placeOrder()
    await invoice(page, id).waitForPdf()
    return id
  }
  return {
    ...screen(page),
    signIn: login,
    register: register(page),
    passwords: passwords(page),
    header: header(page),
    products: shop,
    cart: basket,
    orders: orders(page),
    profile: profile(page),
    goto: async (path = '') => { await page.goto(`${portalUrl}${path}`) },
    order: (id) => order(page, id),
    invoice: (id) => invoice(page, id),
    pay: (id) => pay(page, id),
    asNewDistributor,
    orderThroughScreens,
    withPlacedOrder: async () => {
      const who = await asNewDistributor()
      return { who, id: await orderThroughScreens() }
    },
    withOrderReady: async () => {
      const who = await asNewDistributor()
      const id = await orderFor(who)
      await db.waitForPdf(id)
      return { who, id }
    },
    withCart: async () => {
      const who = await asNewDistributor()
      await shop.open()
      await shop.add()
      await basket.open()
      return who
    },
    reportPayment: async (id, details = { amount: '102,500' }) => {
      const form = pay(page, id)
      await form.open()
      await form.report(details)
      await order(page, id).expectHere()
    },
    forgetSession: async () => {
      await page.context().clearCookies()
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
    },
    close: async () => { await page.context().close() },
  }
}
