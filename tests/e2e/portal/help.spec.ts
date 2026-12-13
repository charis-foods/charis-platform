import { expect, test } from '../framework/fixtures'
import { answersFail, bigTargets, forgetHelp, helpBox, helpReplyJobs, neverCovers, word } from '../framework/help'
import { expectNoSideScroll, isPhone } from '../framework/layout'
import { people, setApproval } from '../framework/people'
import { step } from '../framework/step'

test('a distributor asks, sends a question, staff reply, an email job is queued, and the distributor sees the reply', async ({ portal, staff }) => {
  const token = word()
  forgetHelp(token)
  const question = `is there parking at the warehouse ${token}`
  const who = await portal.asNewDistributor()
  const help = helpBox(portal.page)
  await step('An answer with its link', async () => {
    await expect(help.button).toHaveAccessibleName('Ask Charis, open questions')
    await help.open()
    await expect(help.log.getByText('Hi, ask how to do something or what something means.')).toBeVisible()
    await help.log.getByRole('button', { name: 'How do I place an order?' }).click()
    await expect(help.log.getByText(/Open Products\. Prices show once Charis has approved your account\./)).toBeVisible()
    await expect(help.log.getByRole('link', { name: 'Open Products' })).toBeVisible()
  })
  await step('The portal never shows a Staff answer', async () => {
    await help.ask('How do I make a shop a branch of a head office?')
    await expect(help.log.getByText(/Choose Add it as a branch/)).toBeHidden()
  })
  await step('No answer, sent to the team', async () => {
    await help.ask(question)
    await expect(help.log.getByText('Nobody has written an answer for that yet.').last()).toBeVisible()
    await help.sendToTeam()
    if (isPhone(portal.page)) {
      await expectNoSideScroll(portal.page)
      await bigTargets(help.box)
    }
    await help.close()
  })
  await step('Staff reply, and a reply email is queued', async () => {
    const before = helpReplyJobs(who.distributorId)
    await staff.as()
    await staff.goto('/help-answers/questions')
    const card = staff.page.locator('.help-card').filter({ hasText: question })
    await expect(card.getByText('Portal')).toBeVisible()
    await expect(card.getByRole('link', { name: 'Ada Foods' })).toBeVisible()
    await card.getByLabel(/^Reply to /).fill('Not yet. Charis delivers every order to your address.')
    await card.getByRole('button', { name: 'Send reply' }).click()
    await expect(card.getByText('Answered')).toBeVisible()
    await expect.poll(() => helpReplyJobs(who.distributorId)).toBe(before + 1)
  })
  await step('The distributor sees the dot and the reply from Charis team', async () => {
    await portal.page.reload()
    await expect(help.button).toHaveAccessibleName('Ask Charis, 1 new reply')
    await help.open()
    await help.yourQuestions()
    const item = help.box.locator('.helpBox__question').filter({ hasText: question })
    await expect(item.getByText('Answered')).toBeVisible()
    await expect(item.getByText(/^Charis team, /)).toBeVisible()
    await help.close()
    await expect(help.button).toHaveAccessibleName('Ask Charis, open questions')
  })
})

test('a pending distributor gets answers without links to approved-only pages', async ({ portal }) => {
  const who = await people.applicant()
  await portal.signIn.as(who, /./)
  const help = helpBox(portal.page)
  await help.open()
  await help.ask('How do I earn from supermarkets?')
  await expect(help.log.getByText(/As an approved distributor, you earn/)).toBeVisible()
  await expect(help.log.getByRole('link', { name: 'Open My supermarkets' })).toBeHidden()
})

test('a declined applicant sees no Ask Charis button', async ({ portal }) => {
  const who = await people.distributor()
  setApproval(who, 'declined', 'Not in a covered area')
  await portal.signIn.as(who, /./)
  await expect(portal.page.locator('.helpBox__button')).toBeHidden()
})

test('signing out empties the box for the next person on the tab', async ({ portal }) => {
  await portal.asNewDistributor()
  const help = helpBox(portal.page)
  await help.open()
  await help.ask('when will my order come')
  await expect(help.log.getByText(/Delivery is at least the number of days/)).toBeVisible()
  await help.close()
  await portal.header.signOut()
  await expect(help.button).toBeHidden()
  expect(await portal.page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('help:')))).toEqual([])
  await portal.asNewDistributor()
  await help.open()
  await expect(help.log.locator('.helpBox__bubble--person')).toHaveCount(0)
})

test('when the answers cannot load the box says so', async ({ portal }) => {
  await answersFail(portal.page)
  await portal.asNewDistributor()
  const help = helpBox(portal.page)
  await help.open()
  await expect(help.log.getByText("Help isn't available right now.")).toBeVisible()
})

test('the Ask Charis button never covers Place order on a phone', async ({ portal }) => {
  test.skip(!isPhone(portal.page), 'Phone only')
  await portal.withCart()
  await neverCovers(portal.page)
})
