import '@charis/shared/styles/index.css'
import './layout/layout.css'
import './layout/orders.css'
import './auth/auth.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AccountProvider } from './auth/account'
import { removeOldDrafts } from './auth/draft'
import { AppRoutes } from './routes'
import { removeOldPayoutDrafts } from './supermarkets/draft'

const root = document.getElementById('root')
if (root === null) throw new Error('The page has no root')

removeOldDrafts()
removeOldPayoutDrafts()
window.addEventListener('storage', removeOldPayoutDrafts)
document.addEventListener('visibilitychange', removeOldPayoutDrafts)
const client = new QueryClient({ defaultOptions: { queries: { networkMode: 'always', retry: false }, mutations: { networkMode: 'always' } } })

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <AccountProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AccountProvider>
    </QueryClientProvider>
  </StrictMode>,
)
