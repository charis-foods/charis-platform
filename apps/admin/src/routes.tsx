import { useEffect, type ReactElement } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Later, preload, type Load } from '@charis/shared/components/Later'
import { Loading, ResetPassword, ScreenFailed, SignedOutOnly, SignIn, StaffOnly, UpdatePasswordRoute } from './auth/Screens'
import { Header } from './layout/Header'
import { Page, Work } from './ui/Page'

const queues: Load = () => import('./queues/Queues').then((m) => <m.Queues />)
const applications: Load = () => import('./applications/Applications').then((m) => <m.Applications />)
const distributors: Load = () => import('./distributors/Distributors').then((m) => <m.Distributors />)
const distributor: Load = () => import('./distributors/Distributors').then((m) => <m.DistributorPage />)
const orders: Load = () => import('./orders/Orders').then((m) => <m.Orders />)
const order: Load = () => import('./orders/Order').then((m) => <m.OrderDetail />)
const review: Load = () => import('./orders/Review').then((m) => <m.Review manual={false} />)
const reconcile: Load = () => import('./orders/Review').then((m) => <m.Review manual />)
const schedule: Load = () => import('./orders/Delivery').then((m) => <m.Schedule />)
const complete: Load = () => import('./orders/Delivery').then((m) => <m.Complete />)
const outlets: Load = () => import('./outlets/Outlets').then((m) => <m.Outlets />)
const outlet: Load = () => import('./outlets/OutletEdit').then((m) => <m.OutletEdit />)
const towns: Load = () => import('./outlets/Places').then((m) => <m.Towns />)
const outletTypes: Load = () => import('./outlets/Places').then((m) => <m.OutletTypes />)
const notifications: Load = () => import('./notifications/Notifications').then((m) => <m.Notifications />)
const settings: Load = () => import('./settings/Settings').then((m) => <m.Settings />)

const screens: readonly (readonly [string, Load])[] = [
  ['/', queues], ['/applications', applications], ['/distributors', distributors], ['/distributors/:id', distributor], ['/orders', orders], ['/orders/:id', order],
  ['/orders/:id/review', review], ['/orders/:id/reconcile', reconcile], ['/orders/:id/schedule', schedule], ['/orders/:id/complete', complete],
  ['/outlets', outlets], ['/outlets/new', outlet], ['/outlets/towns', towns], ['/outlets/types', outletTypes], ['/outlets/:id', outlet], ['/notifications', notifications], ['/settings', settings], ['/settings/:section', settings],
]

export const AppRoutes = (): ReactElement => {
  useEffect(() => { preload(screens.map(([, load]) => load)) }, [])
  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/sign-in" element={<SignedOutOnly><SignIn /></SignedOutOnly>} />
        <Route path="/reset-password" element={<SignedOutOnly><ResetPassword /></SignedOutOnly>} />
        <Route path="/update-password" element={<UpdatePasswordRoute />} />
        {screens.map(([path, load]) => <Route key={path} path={path} element={<StaffOnly><Later load={load} loading={<Loading />} failed={<ScreenFailed />} /></StaffOnly>} />)}
        <Route path="*" element={<Page title="Page not found"><Work><p>Check the address and try again.</p></Work></Page>} />
      </Routes>
    </div>
  )
}
