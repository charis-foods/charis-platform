import { readFileSync } from 'node:fs'
import { expect, test } from '../../support/test'

test('the terms on screen are the words in TERMS.md', async ({ page }) => {
  const doc = readFileSync('docs/TERMS.md', 'utf8').replace(/\*\*|^#+ |^\d+\. /gm, '').split('\n').filter((line) => line !== '')
  await page.goto('/terms')
  expect(await page.locator('main :is(h1, h2, p, li)').allTextContents()).toEqual(doc)
})
