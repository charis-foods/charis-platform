import type { ReactElement } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ApprovedOnly, BuyersOnly, CompleteProfileRoute, MembersOnly, SignedOutOnly, UpdatePasswordRoute } from './auth/Guards'
import { Register } from './auth/Register'
import { ResetPassword } from './auth/ResetPassword'
import { SignIn } from './auth/SignIn'
import { Terms } from './auth/Terms'
import { Cart } from './cart/Cart'
import { Products } from './catalogue/Products'
import { Home } from './home/Home'
import { Invoice } from './orders/Invoice'
import { OrderDetail } from './orders/OrderDetail'
import { Orders } from './orders/Orders'
import { Pay } from './payments/Pay'
import { Profile } from './profile/Profile'
import { Footer } from './layout/Footer'
import { Header } from './layout/Header'
import { Page } from './layout/Page'

export const AppRoutes = (): ReactElement => (
  <div className="app">
    <Header />
    <Routes>
      <Route path="/" element={<MembersOnly><Home /></MembersOnly>} />
      <Route path="/sign-in" element={<SignedOutOnly><SignIn /></SignedOutOnly>} />
      <Route path="/register" element={<SignedOutOnly><Register /></SignedOutOnly>} />
      <Route path="/reset-password" element={<SignedOutOnly><ResetPassword /></SignedOutOnly>} />
      <Route path="/update-password" element={<UpdatePasswordRoute />} />
      <Route path="/complete-profile" element={<CompleteProfileRoute />} />
      <Route path="/products" element={<BuyersOnly><Products /></BuyersOnly>} />
      <Route path="/cart" element={<BuyersOnly><Cart /></BuyersOnly>} />
      <Route path="/profile" element={<BuyersOnly><Profile /></BuyersOnly>} />
      <Route path="/orders" element={<ApprovedOnly><Orders /></ApprovedOnly>} />
      <Route path="/orders/:id" element={<ApprovedOnly><OrderDetail /></ApprovedOnly>} />
      <Route path="/orders/:id/invoice" element={<ApprovedOnly><Invoice /></ApprovedOnly>} />
      <Route path="/orders/:id/pay" element={<ApprovedOnly><Pay /></ApprovedOnly>} />
      <Route path="/terms" element={<Terms />} />
      <Route path="*" element={<Page title="Page not found"><h1>Page not found</h1><p>Check the address and try again.</p></Page>} />
    </Routes>
    <Footer />
  </div>
)
