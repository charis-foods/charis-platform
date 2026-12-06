import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../framework/fixtures'
import { expectHeadless, isPhone } from '../framework/layout'

const openBox = async (page: Page): Promise<Locator> => {
  await page.getByRole('button', { name: 'Ask Charis, open questions' }).click()
  const box = page.getByRole(isPhone(page) ? 'dialog' : 'complementary', { name: 'Ask Charis' })
  await expect(box).toBeVisible()
  return box
}
const sendQuestion = async (box: Locator, words: string): Promise<void> => {
  await box.getByLabel('Type your question').fill(words)
  await box.getByRole('button', { name: 'Send' }).click()
}
const lastBubble = (box: Locator): Locator => box.locator('.askCharis__bubble:not(.askCharis__bubble--visitor)').last()

test('the box opens with the greeting and the suggested questions, and a suggested question shows its answer', async ({ page }) => {
  await expectHeadless(page)
  await page.goto('/')
  const box = await openBox(page)
  await expect(box.getByLabel('Type your question')).toBeFocused()
  await expect(box.getByText("Hi, I'm Ask Charis. I can answer common questions about Charis Foods.")).toBeVisible()
  const choices = box.locator('.askCharis__choice')
  await expect(choices).toHaveCount(6)
  await expect(choices.first()).toHaveText('Tell me about being a distributor')
  await choices.first().click()
  await expect(lastBubble(box)).toContainText('Registering online is free.')
  await expect(box.getByRole('link', { name: 'Become a distributor' }).last()).toHaveAttribute('href', '/distributors')
  await expect(box.getByRole('log')).toHaveAttribute('aria-live', 'polite')
  expect(await page.context().cookies()).toEqual([])
})

test('a typed question, a price question, an empty send and a question with no answer', async ({ page }) => {
  const recorded: string[] = []
  await page.route('**/rest/v1/rpc/record_unanswered', async (route) => {
    recorded.push(route.request().postData() ?? '')
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"result":"done"}' })
  })
  await page.goto('/about')
  const box = await openBox(page)
  await box.getByRole('button', { name: 'Send' }).click()
  await expect(box.getByText('Type a question first.')).toBeVisible()
  await sendQuestion(box, 'How do I pay?')
  await expect(lastBubble(box)).toContainText('dealer reference and invoice number')
  await sendQuestion(box, 'how much is a carton of syrup')
  await expect(lastBubble(box)).toContainText('Prices are shown to approved distributors in their account.')
  expect(await lastBubble(box).textContent()).not.toMatch(/[0-9]/)
  await expect(box.getByRole('link', { name: 'Contact us about stocking Charis' }).last()).toHaveAttribute('href', '/contact?type=supermarket')
  await sendQuestion(box, 'what is the weather today')
  await expect(lastBubble(box)).toHaveText("Sorry, I don't have an answer for that yet.")
  await sendQuestion(box, 'What is the weather today?')
  await expect(lastBubble(box)).toHaveText("Sorry, I don't have an answer for that yet.")
  await sendQuestion(box, 'call me on 0803 123 4567')
  await expect(box.locator('.askCharis__bubble--visitor')).toHaveCount(5)
  await expect.poll(() => recorded.length).toBe(1)
  expect(JSON.parse(recorded[0] ?? '{}')).toEqual({ q: 'what is the weather today' })
  await box.getByRole('button', { name: 'See common questions' }).last().click()
  await expect(box.locator('.askCharis__choice')).toHaveCount(6)
})

test('a shops question uses the Where To Buy search and links to the place', async ({ page }) => {
  const searched: string[] = []
  await page.route('**/rest/v1/rpc/search_outlets*', async (route) => {
    searched.push(new URL(route.request().url()).searchParams.get('q') ?? '')
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      kind: 'town', place: { town: 'Port Harcourt', state: 'Rivers' }, fallback: false, total: 9, type_counts: [], product_counts: [],
      outlets: [1, 2, 3, 4].map((n) => ({ name: `Shop ${String(n)}`, area: 'GRA', town: 'Port Harcourt', state: 'Rivers', phone: '08031234567' })),
    }) })
  })
  await page.goto('/')
  const box = await openBox(page)
  await sendQuestion(box, 'where can I buy in Port Harcourt')
  await expect(box.getByText('There are 9 shops that sell Charis Foods in Port Harcourt, Rivers.')).toBeVisible()
  await expect(box.locator('.askCharis__shops li')).toHaveCount(3)
  await expect(box.getByText('0803')).toHaveCount(0)
  await expect(box.getByRole('link', { name: 'See all shops' })).toHaveAttribute('href', '/where?q=Port%20Harcourt')
  expect(searched).toEqual(['Port Harcourt'])
})

test('when the answers cannot load the box says so and Try again works', async ({ page }) => {
  let fail = true
  await page.route('**/rest/v1/rpc/website_answers', async (route) => { if (fail) await route.abort(); else await route.continue() })
  await page.goto('/')
  const box = await openBox(page)
  await expect(box.getByText("Ask Charis isn't available right now.")).toBeVisible()
  fail = false
  await box.getByRole('button', { name: 'Try again' }).click()
  await expect(box.locator('.askCharis__choice')).toHaveCount(6)
})

test('Escape and the close button return focus to the Ask Charis button, and the conversation stays across pages', async ({ page }) => {
  await page.goto('/')
  let box = await openBox(page)
  await sendQuestion(box, 'How do I pay?')
  await expect(lastBubble(box)).toContainText('dealer reference')
  await page.keyboard.press('Escape')
  await expect(box).toBeHidden()
  await expect(page.getByRole('button', { name: 'Ask Charis, open questions' })).toBeFocused()
  await page.goto('/about')
  box = await openBox(page)
  await expect(box.getByText('How do I pay?', { exact: true })).toBeVisible()
  await box.getByRole('button', { name: 'Close Ask Charis' }).first().click()
  await expect(page.getByRole('button', { name: 'Ask Charis, open questions' })).toBeFocused()
})

test('on a phone the box fills the screen, keeps Tab inside and every button is at least 44px', async ({ page }) => {
  test.skip(!isPhone(page), 'a phone layout')
  await page.goto('/')
  const box = await openBox(page)
  await expect.poll(async () => { const rect = await box.boundingBox(); return rect === null ? null : [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width)] }).toEqual([0, 0, 375])
  for (let n = 0; n < 12; n += 1) await page.keyboard.press('Tab')
  expect(await box.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  const small = await box.locator('a, button, input').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().height < 44).length)
  expect(small).toBe(0)
  await page.setViewportSize({ width: 375, height: 400 })
  await expect(box.getByLabel('Type your question')).toBeInViewport()
})

test('the For distributors page shows its Questions from the answers, and the box hides its own page button', async ({ page }) => {
  await page.goto('/distributors')
  const questions = page.locator('.forPage__questionButton')
  await expect(questions).toHaveCount(6)
  await expect(questions.first()).toHaveText('Tell me about being a distributor')
  await questions.first().click()
  await expect(questions.first()).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.forPage__questionAnswer').first().getByRole('link', { name: 'Become a distributor' })).toHaveAttribute('href', /\/register$/)
  const box = await openBox(page)
  await sendQuestion(box, 'If I introduce a supermarket, do I make money?')
  await expect(lastBubble(box)).toContainText('Register and be approved')
  await expect(box.getByRole('link', { name: 'For distributors' })).toHaveCount(0)
})

test('the Ask Charis button never covers a page main button while scrolling on a phone', async ({ page }) => {
  test.skip(!isPhone(page), 'a phone layout')
  for (const path of ['/distributors', '/supermarkets']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    for (let y = 0; y <= height; y += 20) {
      await page.evaluate((to) => { window.scrollTo(0, to) }, y)
      await page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) }))
      const hit = await page.evaluate(() => {
        const button = document.querySelector('.askCharis__button')?.getBoundingClientRect()
        if (button === undefined) return 'no button'
        return Array.from(document.querySelectorAll('[data-bottom-cta]'), (cta) => cta.getBoundingClientRect())
          .some((r) => r.width > 0 && r.left < button.right && r.right > button.left && r.top < button.bottom && r.bottom > button.top) ? 'overlap' : 'clear'
      })
      expect([path, y, hit]).toEqual([path, y, 'clear'])
    }
  }
})
