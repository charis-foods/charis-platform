import { randomUUID } from 'node:crypto'
import { expect, type Locator, type Page } from '@playwright/test'
import { sql } from '../../auth/local'
import { afterTest } from './cleanup'
import { isPhone } from './layout'
import { step } from './step'

export const word = (): string => randomUUID().slice(0, 8).replace(/[0-9]/g, (digit) => String.fromCharCode('g'.charCodeAt(0) + Number(digit)))

const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`

export const forgetHelp = (token: string): void => {
  afterTest(() => {
    sql(`begin;
      set local charis.personal_data_removal = 'on';
      delete from public.help_question_events where question_id in (select id from public.help_questions where text like ${quoted(`%${token}%`)});
      delete from public.help_questions where text like ${quoted(`%${token}%`)};
      delete from public.help_answer_events where answer_id in (select id from public.help_answers where question like ${quoted(`%${token}%`)});
      delete from public.help_answers where question like ${quoted(`%${token}%`)};
      commit;`)
  })
}

export const helpReplyJobs = (distributorId: string): number => Number(sql(`select count(*) from public.notification_jobs where template = 'help_reply' and distributor_id = ${quoted(distributorId)}`))

export type HelpBox = Readonly<{
  button: Locator
  box: Locator
  log: Locator
  field: Locator
  open: () => Promise<void>
  close: () => Promise<void>
  ask: (text: string) => Promise<void>
  sendToTeam: () => Promise<void>
  yourQuestions: () => Promise<void>
  askTab: () => Promise<void>
}>

export const helpBox = (page: Page): HelpBox => {
  const button = page.locator('.helpBox__button')
  const box = page.locator('.helpBox__box')
  const log = box.getByRole('log')
  const field = box.getByLabel('Type your question')
  return {
    button,
    box,
    log,
    field,
    open: () => step('Open Ask Charis', async () => {
      await button.click()
      await expect(box).toBeVisible()
      if (isPhone(page)) await expect(box).toHaveAttribute('role', 'dialog')
    }),
    close: () => step('Close Ask Charis', async () => {
      await box.getByRole('button', { name: 'Close Ask Charis' }).click()
      await expect(box).toBeHidden()
      await expect(button).toBeFocused()
    }),
    ask: (text) => step(`Ask "${text}"`, async () => {
      await field.fill(text)
      await box.getByRole('button', { name: 'Send', exact: true }).click()
    }),
    sendToTeam: () => step('Send to the Charis team', async () => {
      await log.getByRole('button', { name: 'Send to the Charis team' }).last().click()
      await expect(log.getByText('Sent. The Charis team will reply here.')).toBeVisible()
    }),
    yourQuestions: () => step('Open Your questions', async () => { await box.getByRole('tab', { name: /^Your questions/ }).click() }),
    askTab: () => step('Open the Ask tab', async () => { await box.getByRole('tab', { name: 'Ask', exact: true }).click() }),
  }
}

export const answersFail = async (page: Page): Promise<void> => { await page.route('**/rest/v1/rpc/help_answers*', (route) => route.abort()) }

export const neverCovers = async (page: Page): Promise<void> => {
  const ctas = page.locator('[data-bottom-cta]:visible')
  const button = page.locator('.helpBox__button')
  for (const cta of await ctas.all()) {
    await cta.scrollIntoViewIfNeeded()
    await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => { requestAnimationFrame(done) }) }))
    const [a, b] = [await cta.boundingBox(), await button.boundingBox()]
    if (a === null || b === null) continue
    const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    expect(overlap).toBe(false)
  }
}

export const bigTargets = async (box: Locator): Promise<void> => {
  expect(await box.locator('button:visible, a:visible').evaluateAll((all) => all.filter((e) => Math.round(e.getBoundingClientRect().height) < 44).map((e) => e.textContent))).toEqual([])
}
