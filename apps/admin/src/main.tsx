import '@charis/shared/styles/index.css'
import './layout/layout.css'
import './ui/ui.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AccountProvider } from './auth/account'
import { AppRoutes } from './routes'
import { NoticeProvider } from './ui/notice'

const root = document.getElementById('root')
if (root === null) throw new Error('The page has no root')

const client = new QueryClient({ defaultOptions: { queries: { networkMode: 'always', retry: false }, mutations: { networkMode: 'always' } } })

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <AccountProvider>
        <BrowserRouter>
          <NoticeProvider>
            <AppRoutes />
          </NoticeProvider>
        </BrowserRouter>
      </AccountProvider>
    </QueryClientProvider>
  </StrictMode>,
)
