import { randomUUID } from 'node:crypto'
import { type Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { afterTest } from '../framework/cleanup'
import { expectNoSideScroll, isPhone } from '../framework/layout'
import { sql } from '../../auth/local'
import { step } from '../framework/step'

const token = (): string => randomUUID().slice(0, 8)
const openFilters = async (page: Page): Promise<void> => { if (isPhone(page)) await page.getByRole('button', { name: 'Filters', exact: true }).click() }

const forget = (word: string): void => {
  afterTest(() => {
    sql(`begin;
      set local charis.personal_data_removal = 'on';
      delete from public.website_answer_events where answer_id in (select id from public.website_answers where question like '%${word}%');
      delete from public.website_answers where question like '%${word}%';
      delete from public.unanswered_questions where text like '%${word}%';
      commit;`)
  })
}

test('add an answer, see the price and suggested refusals, edit it, switch it off and read its history', async ({ admin }) => {
  const word = token()
  forget(word)
  await admin.as()
  await admin.goto('/website-answers')
  await expect(admin.title).toHaveText('Website answers')
  await admin.page.getByRole('link', { name: 'Add answer' }).click()
  await step('A price in the answer is refused and what was typed stays', async () => {
    await admin.field('Main question').fill(`Do you sell gift boxes ${word}?`)
    await admin.field('Other ways people ask').fill(`gift box ${word}\nhamper ${word}`)
    await admin.field('Answer').fill('Yes, at 5,000 per carton.')
    await admin.field('Topic').selectOption({ label: 'Products' })
    await admin.field('Button 1').selectOption({ label: 'Contact us' })
    if (!isPhone(admin.page)) await expect(admin.page.getByRole('region', { name: 'How visitors see it' }).getByText(/Contact us$/)).toBeVisible()
    await admin.button('Save').click()
    await expect(admin.fieldErrors.filter({ hasText: "Don't put prices on the website." })).toBeVisible()
    await expect(admin.field('Main question')).toHaveValue(`Do you sell gift boxes ${word}?`)
  })
  await step('A seventh suggested answer is refused', async () => {
    await admin.field('Answer').fill('Yes. Ask us about gift boxes.')
    await admin.page.getByLabel('Show as a suggested question').check()
    await admin.field('Order').fill('2')
    await admin.button('Save').click()
    await expect(admin.fieldErrors.filter({ hasText: 'Only 6 answers can be suggested. Untick one first.' })).toBeVisible()
  })
  await step('Saved without suggesting, it is in the list', async () => {
    await admin.page.getByLabel('Show as a suggested question').uncheck()
    await admin.button('Save').click()
    await expect(admin.page).toHaveURL(/\/website-answers$/)
    await expect(admin.main.getByText('Saved. Visitors see this within 10 minutes.')).toBeVisible()
    await openFilters(admin.page)
    await admin.field('Search questions and answers').fill(word)
    await expect(admin.main.locator('.answer-row')).toHaveCount(1)
    await expect(admin.main.locator('.answer-row').getByText('Products')).toBeVisible()
  })
  await step('Edit and switch it off', async () => {
    await admin.main.getByRole('link', { name: new RegExp(`gift boxes ${word}`) }).click()
    await admin.field('Answer').fill('Yes. Call us about gift boxes.')
    await admin.page.getByRole('radio', { name: 'Off' }).check()
    await admin.button('Save').click()
    await expect(admin.page).toHaveURL(/\/website-answers$/)
    await openFilters(admin.page)
    await admin.field('Show').selectOption({ label: 'Off' })
    await expect(admin.main.getByRole('link', { name: new RegExp(`gift boxes ${word}`) })).toBeVisible()
  })
  await step('History shows each change', async () => {
    await admin.main.getByRole('link', { name: new RegExp(`gift boxes ${word}`) }).click()
    await admin.button('History').click()
    await expect(admin.main.locator('.event strong')).toHaveText(['Switched off', 'Created'])
  })
  await expectNoSideScroll(admin.page)
})

test('a duplicate question and a seventh Distributors answer are refused beside their fields', async ({ admin }) => {
  await admin.as()
  await admin.goto('/website-answers/new')
  await admin.field('Main question').fill('How do I pay?')
  await admin.field('Answer').fill('By transfer.')
  await admin.field('Topic').selectOption({ label: 'Distributors' })
  await admin.button('Save').click()
  await expect(admin.fieldErrors.filter({ hasText: 'Another answer already has this question.' })).toBeVisible()
  await expect(admin.fieldErrors.filter({ hasText: 'The For distributors page shows at most 6 answers. Switch one off or choose another topic.' })).toBeVisible()
})

test('questions with no answer can be dismissed, dismissed by age and answered', async ({ admin }) => {
  const word = token()
  forget(word)
  sql(`delete from public.unanswered_questions where true`)
  sql(`insert into public.unanswered_questions (text_key, text, times, first_at, last_at) values
    ('is charis halal ${word}', 'Is Charis halal ${word}', 4, now() - interval '3 days', now() - interval '1 day'),
    ('old question ${word}', 'Old question ${word}', 1, now() - interval '40 days', now() - interval '40 days'),
    ('one to dismiss ${word}', 'One to dismiss ${word}', 2, now() - interval '2 days', now() - interval '2 days')`)
  await admin.as()
  await admin.goto('/website-answers/unanswered')
  await expect(admin.main.getByText('3 of 5,000 kept')).toBeVisible()
  await expect(admin.main.locator('.unanswered-text')).toHaveText([`Is Charis halal ${word}`, `One to dismiss ${word}`, `Old question ${word}`])
  await step('Dismiss one', async () => {
    await admin.main.getByRole('button', { name: new RegExp(`^Dismiss\\W+One to dismiss ${word}$`) }).click()
    await expect(admin.main.locator('.unanswered-text')).toHaveText([`Is Charis halal ${word}`, `Old question ${word}`])
  })
  await step('Dismiss all older than 30 days', async () => {
    await admin.button('Dismiss all').click()
    await expect(admin.main.getByText("Dismiss every question last asked 30 days ago or more? This can't be undone.")).toBeVisible()
    await admin.button('Yes, dismiss').click()
    await expect(admin.main.getByText('Dismissed 1 question.')).toBeVisible()
    await expect(admin.main.locator('.unanswered-text')).toHaveText([`Is Charis halal ${word}`])
  })
  await step('Write an answer removes the row', async () => {
    await admin.main.getByRole('link', { name: new RegExp(`^Write an answer\\W+Is Charis halal ${word}$`) }).click()
    await expect(admin.field('Main question')).toHaveValue(`Is Charis halal ${word}`)
    await admin.field('Answer').fill('Yes.')
    await admin.field('Topic').selectOption({ label: 'Products' })
    await admin.button('Save').click()
    await expect(admin.page).toHaveURL(/\/website-answers$/)
    await admin.goto('/website-answers/unanswered')
    await expect(admin.main.getByText('No questions waiting.')).toBeVisible()
  })
})
