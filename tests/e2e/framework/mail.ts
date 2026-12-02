import { expect } from '@playwright/test'
import { emailsTo } from '../../auth/local'
import { linkIn } from './data'

export const mail = {
  count: async (email: string): Promise<number> => (await emailsTo(email)).length,
  waitFor: async (email: string, count = 1): Promise<void> => { await expect.poll(async () => (await emailsTo(email)).length, { timeout: 15_000 }).toBe(count) },
  latestLink: async (email: string, count = 1): Promise<string> => {
    await expect.poll(async () => (await emailsTo(email)).length, { timeout: 15_000 }).toBe(count)
    return linkIn((await emailsTo(email))[0] ?? '')
  },
} as const
