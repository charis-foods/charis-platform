import { useEffect, type ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Later, preload, type Load } from '@charis/shared/components/Later'
import { HelpBox } from '@charis/shared/lib/help/HelpBox'
import { staffLinks } from '@charis/shared/lib/help/staffLinks'
import { useAccount } from './auth/account'
import { db } from './auth/client'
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
const products: Load = () => import('./products/Products').then((m) => <m.Products />)
const product: Load = () => import('./products/Products').then((m) => <m.ProductPage />)
const priceHistory: Load = () => import('./products/Products').then((m) => <m.PriceHistory />)
const outlets: Load = () => import('./outlets/Outlets').then((m) => <m.Outlets />)
const outlet: Load = () => import('./outlets/OutletEdit').then((m) => <m.OutletEdit />)
const towns: Load = () => import('./outlets/Places').then((m) => <m.Towns />)
const outletTypes: Load = () => import('./outlets/Places').then((m) => <m.OutletTypes />)
const answers: Load = () => import('./websiteAnswers/Answers').then((m) => <m.Answers />)
const answer: Load = () => import('./websiteAnswers/AnswerEdit').then((m) => <m.AnswerEdit />)
const unanswered: Load = () => import('./websiteAnswers/Unanswered').then((m) => <m.Unanswered />)
const helpAnswers: Load = () => import('./helpAnswers/HelpAnswers').then((m) => <m.HelpAnswers />)
const helpAnswer: Load = () => import('./helpAnswers/HelpAnswerEdit').then((m) => <m.HelpAnswerEdit />)
const helpQuestions: Load = () => import('./helpAnswers/HelpQuestions').then((m) => <m.HelpQuestions />)
const blogPosts: Load = () => import('./blog/Posts').then((m) => <m.Posts />)
const blogPost: Load = () => import('./blog/PostEdit').then((m) => <m.PostEdit />)
const blogHistory: Load = () => import('./blog/History').then((m) => <m.History />)
const blogProfile: Load = () => import('./blog/Profile').then((m) => <m.Profile />)
const smOrders: Load = () => import('./supermarkets/Orders').then((m) => <m.Orders />)
const smNewOrder: Load = () => import('./supermarkets/Orders').then((m) => <m.NewOrder />)
const smOrder: Load = () => import('./supermarkets/Order').then((m) => <m.SmOrderPage />)
const smAccounts: Load = () => import('./supermarkets/Accounts').then((m) => <m.Accounts />)
const smAccountNew: Load = () => import('./supermarkets/Accounts').then((m) => <m.AccountNew />)
const smAccount: Load = () => import('./supermarkets/Accounts').then((m) => <m.AccountPage />)
const smOwed: Load = () => import('./supermarkets/Owed').then((m) => <m.Owed />)
const smPayouts: Load = () => import('./supermarkets/Payouts').then((m) => <m.Payouts />)
const smPayout: Load = () => import('./supermarkets/Payouts').then((m) => <m.PayoutPage />)
const brReport: Load = () => import('./records/Report').then((m) => <m.MonthlyReport />)
const brSales: Load = () => import('./records/Report').then((m) => <m.SalesLines />)
const brPayouts: Load = () => import('./records/Report').then((m) => <m.PayoutLines />)
const brEntries: Load = () => import('./records/Entries').then((m) => <m.Entries />)
const brEntry: Load = () => import('./records/Entries').then((m) => <m.EntryPage />)
const brNewEntry: Load = () => import('./records/EntryForm').then((m) => <m.NewEntry />)
const brEditEntry: Load = () => import('./records/EntryForm').then((m) => <m.EditEntry />)
const brSalaries: Load = () => import('./records/Salaries').then((m) => <m.Salaries />)
const brLoans: Load = () => import('./records/Loans').then((m) => <m.Loans />)
const brNewLoan: Load = () => import('./records/Loans').then((m) => <m.NewLoan />)
const brLoan: Load = () => import('./records/Loans').then((m) => <m.LoanPage />)
const brReports: Load = () => import('./records/Reports').then((m) => <m.Reports />)
const brMonths: Load = () => import('./records/Months').then((m) => <m.Months />)
const brSettings: Load = () => import('./records/Settings').then((m) => <m.RecordSettingsPage />)
const notifications: Load = () => import('./notifications/Notifications').then((m) => <m.Notifications />)
const settings: Load = () => import('./settings/Settings').then((m) => <m.Settings />)

const screens: readonly (readonly [string, Load])[] = [
  ['/', queues], ['/applications', applications], ['/distributors', distributors], ['/distributors/:id', distributor], ['/products', products], ['/products/new', product], ['/products/history', priceHistory], ['/products/:id', product], ['/orders', orders], ['/orders/:id', order],
  ['/orders/:id/review', review], ['/orders/:id/reconcile', reconcile], ['/orders/:id/schedule', schedule], ['/orders/:id/complete', complete],
  ['/outlets', outlets], ['/outlets/new', outlet], ['/outlets/towns', towns], ['/outlets/types', outletTypes], ['/outlets/:id', outlet], ['/website-answers', answers], ['/website-answers/new', answer], ['/website-answers/unanswered', unanswered], ['/website-answers/:id', answer], ['/help-answers', helpAnswers], ['/help-answers/new', helpAnswer], ['/help-answers/questions', helpQuestions], ['/help-answers/:id', helpAnswer], ['/blog', blogPosts], ['/blog/new', blogPost], ['/blog/profile', blogProfile], ['/blog/:id', blogPost], ['/blog/:id/history', blogHistory], ['/supermarkets', smOrders], ['/supermarkets/orders', smOrders], ['/supermarkets/orders/new', smNewOrder], ['/supermarkets/orders/:id', smOrder],
  ['/supermarkets/accounts', smAccounts], ['/supermarkets/accounts/new', smAccountNew], ['/supermarkets/accounts/:id', smAccount], ['/supermarkets/owed', smOwed],
  ['/supermarkets/payouts', smPayouts], ['/supermarkets/payouts/:distributorId', smPayout], ['/records', brReport], ['/records/sales', brSales], ['/records/payouts', brPayouts], ['/records/entries', brEntries], ['/records/entries/new', brNewEntry], ['/records/entries/:id', brEntry],
  ['/records/entries/:id/edit', brEditEntry], ['/records/salaries', brSalaries], ['/records/loans', brLoans], ['/records/loans/new', brNewLoan], ['/records/loans/:id', brLoan],
  ['/records/reports', brReports], ['/records/months', brMonths], ['/records/settings', brSettings], ['/notifications', notifications], ['/settings', settings], ['/settings/:section', settings],
]

const Help = (): ReactElement => {
  const account = useAccount()
  const user = account.state === 'staff' ? account.userId : account.state === 'signed_out' ? null : undefined
  return <HelpBox db={db} user={user} show={account.state === 'staff'} links={staffLinks} placeholder="e.g. How do I make a shop a branch?" onSignIn={account.signOut} />
}

export const AppRoutes = (): ReactElement => {
  useEffect(() => { preload(screens.map(([, load]) => load)) }, [])
  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/sign-in" element={<SignedOutOnly><SignIn /></SignedOutOnly>} />
        <Route path="/reset-password" element={<SignedOutOnly><ResetPassword /></SignedOutOnly>} />
        <Route path="/update-password" element={<UpdatePasswordRoute />} />
        {['/supermarkets/prices', '/settings/prices', '/settings/products'].map((path) => <Route key={path} path={path} element={<Navigate to="/products" replace />} />)}
        {screens.map(([path, load]) => <Route key={path} path={path} element={<StaffOnly><Later load={load} loading={<Loading />} failed={<ScreenFailed />} /></StaffOnly>} />)}
        <Route path="*" element={<Page title="Page not found"><Work><p>Check the address and try again.</p></Work></Page>} />
      </Routes>
      <Help />
    </div>
  )
}
