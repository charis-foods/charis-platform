import { useEffect, type ReactElement } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Later, preload, type Load } from '@charis/shared/components/Later'
import { ApprovedOnly, BuyersOnly, CompleteProfileRoute, Loading, MembersOnly, ScreenFailed, SignedOutOnly, UpdatePasswordRoute } from './auth/Guards'
import { HelpBox } from '@charis/shared/lib/help/HelpBox'
import { distributorLinks } from '@charis/shared/lib/help/distributorLinks'
import { useAccount } from './auth/account'
import { db } from './auth/client'
import { Footer } from './layout/Footer'
import { Header } from './layout/Header'
import { Page } from './layout/Page'

const home: Load = () => import('./home/Home').then((m) => <m.Home />)
const signIn: Load = () => import('./auth/SignIn').then((m) => <m.SignIn />)
const register: Load = () => import('./auth/Register').then((m) => <m.Register />)
const resetPassword: Load = () => import('./auth/ResetPassword').then((m) => <m.ResetPassword />)
const terms: Load = () => import('./auth/Terms').then((m) => <m.Terms />)
const products: Load = () => import('./catalogue/Products').then((m) => <m.Products />)
const cart: Load = () => import('./cart/Cart').then((m) => <m.Cart />)
const profile: Load = () => import('./profile/Profile').then((m) => <m.Profile />)
const orders: Load = () => import('./orders/Orders').then((m) => <m.Orders />)
const orderDetail: Load = () => import('./orders/OrderDetail').then((m) => <m.OrderDetail />)
const invoice: Load = () => import('./orders/Invoice').then((m) => <m.Invoice />)
const pay: Load = () => import('./payments/Pay').then((m) => <m.Pay />)
const mySupermarkets: Load = () => import('./supermarkets/Pages').then((m) => <m.MySupermarkets />)
const myPayouts: Load = () => import('./supermarkets/Pages').then((m) => <m.MyPayouts />)
const screens = [mySupermarkets, myPayouts, home, signIn, register, resetPassword, terms, products, cart, profile, orders, orderDetail, invoice, pay] as const

const later = (load: Load): ReactElement => <Later load={load} loading={<Loading />} failed={<ScreenFailed />} />

const approvedOnly = new Set(['orders', 'supermarkets', 'payouts'])
const pendingLinks = Object.fromEntries(Object.entries(distributorLinks).filter(([key]) => !approvedOnly.has(key)))

const Help = (): ReactElement => {
  const account = useAccount()
  const user = account.state === 'member' ? account.userId : account.state === 'signed_out' ? null : undefined
  const status = account.state === 'member' ? account.account.status : null
  return <HelpBox db={db} user={user} show={status === 'pending' || status === 'approved'} links={status === 'approved' ? distributorLinks : pendingLinks} placeholder="e.g. How do I pay for an order?" onSignIn={() => { void account.signOut() }} />
}

export const AppRoutes = (): ReactElement => {
  useEffect(() => { preload(screens) }, [])
  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/" element={<MembersOnly>{later(home)}</MembersOnly>} />
        <Route path="/sign-in" element={<SignedOutOnly>{later(signIn)}</SignedOutOnly>} />
        <Route path="/register" element={<SignedOutOnly>{later(register)}</SignedOutOnly>} />
        <Route path="/reset-password" element={<SignedOutOnly>{later(resetPassword)}</SignedOutOnly>} />
        <Route path="/update-password" element={<UpdatePasswordRoute />} />
        <Route path="/complete-profile" element={<CompleteProfileRoute />} />
        <Route path="/products" element={<BuyersOnly>{later(products)}</BuyersOnly>} />
        <Route path="/cart" element={<BuyersOnly>{later(cart)}</BuyersOnly>} />
        <Route path="/profile" element={<BuyersOnly>{later(profile)}</BuyersOnly>} />
        <Route path="/orders" element={<ApprovedOnly>{later(orders)}</ApprovedOnly>} />
        <Route path="/orders/:id" element={<ApprovedOnly>{later(orderDetail)}</ApprovedOnly>} />
        <Route path="/orders/:id/invoice" element={<ApprovedOnly>{later(invoice)}</ApprovedOnly>} />
        <Route path="/orders/:id/pay" element={<ApprovedOnly>{later(pay)}</ApprovedOnly>} />
        <Route path="/supermarkets" element={<ApprovedOnly>{later(mySupermarkets)}</ApprovedOnly>} />
        <Route path="/supermarkets/payouts" element={<ApprovedOnly>{later(myPayouts)}</ApprovedOnly>} />
        <Route path="/terms" element={later(terms)} />
        <Route path="*" element={<Page title="Page not found"><h1>Page not found</h1><p>Check the address and try again.</p></Page>} />
      </Routes>
      <Footer />
      <Help />
    </div>
  )
}
