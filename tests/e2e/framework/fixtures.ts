import { type Browser, type Page, test as base } from '@playwright/test'
import { type AdminApp, adminApp } from '../pages/admin/app'
import { type PortalApp, portalApp } from '../pages/portal/app'
import { removeRemembered, undoChanges } from './cleanup'
import { sql } from '../../auth/local'

export { expect } from '@playwright/test'

const windowLike = async (browser: Browser, page: Page): Promise<Page> => (await browser.newContext({ viewport: page.viewportSize(), acceptDownloads: true })).newPage()

const resetSeedStaff = (): void => { sql(`update public.admins set status = 'active' where email in ('staff@example.test', 'staff-two@example.test')`) }

type Apps = Readonly<{ portal: PortalApp; admin: AdminApp; staff: AdminApp; otherStaff: AdminApp; otherPortal: PortalApp; cleanUp: string }>

export const test = base.extend<Apps>({
  cleanUp: [async ({ browserName }, use) => {
    resetSeedStaff()
    await use(browserName)
    removeRemembered()
    undoChanges()
  }, { auto: true }],
  portal: async ({ page }, use) => { await use(portalApp(page)) },
  admin: async ({ page }, use) => { await use(adminApp(page)) },
  staff: async ({ browser, page }, use) => {
    const app = adminApp(await windowLike(browser, page))
    await use(app)
    await app.close()
  },
  otherStaff: async ({ browser, page }, use) => {
    const app = adminApp(await windowLike(browser, page))
    await use(app)
    await app.close()
  },
  otherPortal: async ({ browser, page }, use) => {
    const app = portalApp(await windowLike(browser, page))
    await use(app)
    await app.close()
  },
})
