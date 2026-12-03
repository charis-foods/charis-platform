import { readFileSync } from 'node:fs'
import { expect, test } from '../../framework/fixtures'

test('the terms on screen are the words in TERMS.md', async ({ portal }) => {
  const doc = readFileSync('docs/TERMS.md', 'utf8').replace(/\*\*|^#+ |^\d+\. /gm, '').split('\n').filter((line) => line !== '')
  await portal.goto('/terms')
  await portal.expectTitle('Distributor terms and privacy notice')
  expect(await portal.main.locator(':is(h1, h2, p, li)').allTextContents()).toEqual(doc)
})
