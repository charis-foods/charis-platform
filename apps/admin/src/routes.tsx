import type { ReactElement } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Applications } from './applications/Applications'
import { ResetPassword, SignedOutOnly, SignIn, StaffOnly, UpdatePasswordRoute } from './auth/Screens'
import { DistributorPage, Distributors } from './distributors/Distributors'
import { Header } from './layout/Header'
import { Notifications } from './notifications/Notifications'
import { Complete, Schedule } from './orders/Delivery'
import { OrderDetail } from './orders/Order'
import { Orders } from './orders/Orders'
import { Review } from './orders/Review'
import { Queues } from './queues/Queues'
import { Settings } from './settings/Settings'
import { Page, Work } from './ui/Page'

const screens: readonly (readonly [string, ReactElement])[] = [
  ['/', <Queues key="q" />], ['/applications', <Applications key="a" />], ['/distributors', <Distributors key="d" />], ['/distributors/:id', <DistributorPage key="dp" />], ['/orders', <Orders key="o" />], ['/orders/:id', <OrderDetail key="od" />],
  ['/orders/:id/review', <Review key="r" manual={false} />], ['/orders/:id/reconcile', <Review key="m" manual />], ['/orders/:id/schedule', <Schedule key="s" />], ['/orders/:id/complete', <Complete key="c" />], ['/notifications', <Notifications key="n" />], ['/settings', <Settings key="s0" />], ['/settings/:section', <Settings key="s1" />],
]

export const AppRoutes = (): ReactElement => (
  <div className="app">
    <Header />
    <Routes>
      <Route path="/sign-in" element={<SignedOutOnly><SignIn /></SignedOutOnly>} />
      <Route path="/reset-password" element={<SignedOutOnly><ResetPassword /></SignedOutOnly>} />
      <Route path="/update-password" element={<UpdatePasswordRoute />} />
      {screens.map(([path, screen]) => <Route key={path} path={path} element={<StaffOnly>{screen}</StaffOnly>} />)}
      <Route path="*" element={<Page title="Page not found"><Work><p>Check the address and try again.</p></Work></Page>} />
    </Routes>
  </div>
)
