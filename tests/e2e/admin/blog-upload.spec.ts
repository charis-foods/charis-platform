import type { Page } from '@playwright/test'
import { z } from 'zod'
import { sql } from '../../auth/local'
import { afterTest } from '../framework/cleanup'
import { expect, test } from '../framework/fixtures'
import { expectNoSideScroll } from '../framework/layout'
import { people } from '../framework/people'
import { step } from '../framework/step'

const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64')

const drawn = async (page: Page, type: 'image/jpeg' | 'image/png', width: number, height: number): Promise<Buffer> => {
  const data = await page.evaluate(([kind, w, h]) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const paint = canvas.getContext('2d')
    if (paint === null) return ''
    const shade = paint.createLinearGradient(0, 0, w, h)
    shade.addColorStop(0, '#FFD336')
    shade.addColorStop(1, '#4D4637')
    paint.fillStyle = shade
    paint.fillRect(0, 0, w, h)
    return canvas.toDataURL(kind, 0.9).split(',')[1] ?? ''
  }, [type, width, height] as const)
  return Buffer.from(data, 'base64')
}

const shownSize = (page: Page, url: string): Promise<string> => page.evaluate(async (address) => {
  const image = new Image()
  image.src = address
  await image.decode()
  return `${String(image.naturalWidth)}x${String(image.naturalHeight)}`
}, url)

const stored = (name: string): string => sql(`select coalesce((select metadata ->> 'mimetype' from storage.objects where bucket_id = 'blog-images' and name = '${z.string().regex(/^posts\/[0-9a-f-]+(-card)?\.(jpg|png)$/).parse(name)}'), 'none')`)

test('pictures are shrunk, saved as JPEG or PNG with a card copy, and HEIC or over 20 MB are refused', async ({ admin }) => {
  const me = await people.staff()
  afterTest(() => { sql(`begin; set local storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = 'blog-images' and owner_id = '${me.id}'; commit;`) })
  await admin.as(me)
  await admin.goto('/blog/new')
  const cover = admin.page.locator('img.blog-cover-preview')
  const coverPath = async (): Promise<string> => z.string().parse(/blog-images\/(posts\/[^?]+)$/.exec(await cover.getAttribute('src') ?? '')?.[1])

  await step('A wide JPEG is shrunk to 1600 pixels with a 640 pixel card copy', async () => {
    await admin.page.getByLabel('Choose picture').setInputFiles({ name: 'wide.jpg', mimeType: 'image/jpeg', buffer: await drawn(admin.page, 'image/jpeg', 2400, 1200) })
    await expect(admin.text('wide.jpg, shrunk to 1600 by 800')).toBeVisible()
    const path = await coverPath()
    expect(path).toMatch(/^posts\/[0-9a-f-]{36}\.jpg$/)
    expect(stored(path)).toBe('image/jpeg')
    expect(stored(path.replace('.jpg', '-card.jpg'))).toBe('image/jpeg')
    expect(await shownSize(admin.page, z.string().parse(await cover.getAttribute('src')))).toBe('1600x800')
    expect(await shownSize(admin.page, z.string().parse(await cover.getAttribute('src')).replace('.jpg', '-card.jpg'))).toBe('640x320')
  })

  await step('A PNG stays PNG', async () => {
    await admin.page.getByLabel('Change picture').setInputFiles({ name: 'wide.png', mimeType: 'image/png', buffer: await drawn(admin.page, 'image/png', 2000, 1000) })
    await expect(admin.text('wide.png, shrunk to 1600 by 800')).toBeVisible()
    const path = await coverPath()
    expect(path).toMatch(/^posts\/[0-9a-f-]{36}\.png$/)
    expect(stored(path)).toBe('image/png')
    expect(stored(path.replace('.png', '-card.png'))).toBe('image/png')
  })

  await step('A WebP is saved as JPEG', async () => {
    await admin.page.getByLabel('Change picture').setInputFiles({ name: 'small.webp', mimeType: 'image/webp', buffer: webp })
    await expect(admin.text('small.webp, shrunk to 1 by 1')).toBeVisible()
    const path = await coverPath()
    expect(path).toMatch(/^posts\/[0-9a-f-]{36}\.jpg$/)
    expect(stored(path)).toBe('image/jpeg')
  })

  await step('HEIC and over 20 MB are refused with their words, and the cover stays', async () => {
    const before = await coverPath()
    await admin.page.getByLabel('Change picture').setInputFiles({ name: 'IMG_0001.heic', mimeType: 'image/heic', buffer: Buffer.from('not a picture') })
    await expect(admin.text("IMG_0001.heic couldn't be added. Use JPG, PNG or WebP. On an iPhone, take a screenshot of the photo and choose that.")).toBeVisible()
    await admin.page.getByLabel('Change picture').setInputFiles({ name: 'huge.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(20 * 1024 * 1024 + 1) })
    await expect(admin.text('huge.jpg is over 20 MB. Choose a smaller picture.')).toBeVisible()
    expect(await coverPath()).toBe(before)
  })

  await step('The Picture button uploads a picture into the post with its description', async () => {
    const chooser = admin.page.waitForEvent('filechooser')
    await admin.button('Picture', true).click()
    await (await chooser).setFiles({ name: 'bowl.jpg', mimeType: 'image/jpeg', buffer: await drawn(admin.page, 'image/jpeg', 800, 600) })
    await admin.field('Describe this picture').fill('A bowl of oats')
    await admin.button('Add picture').click()
    const body = await admin.field('Post', true).inputValue()
    const path = z.string().parse(/!\[A bowl of oats\]\((posts\/[0-9a-f-]{36}\.jpg)\)/.exec(body)?.[1])
    expect(stored(path)).toBe('image/jpeg')
    expect(stored(path.replace('.jpg', '-card.jpg'))).toBe('none')
    await expectNoSideScroll(admin.page)
  })
})
