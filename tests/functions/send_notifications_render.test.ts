import { expect, test } from 'vitest'
import { blocks, buttonLabel, renderHtml } from '../../supabase/functions/send-notifications/render.ts'

const portal = { app: 'portal', subject: 'Payment confirmed for CHR-ORD-00008', path: '/orders/1', link: 'https://distributors.example/orders/1' } as const

test('the greeting, paragraphs, lists and a message from Charis are told apart', () => {
  expect(blocks('Dear Ada,\n\nFirst line.\nSecond line.\n\n- one\n- two\n\nFrom Charis: Thank you.')).toEqual([
    { kind: 'greeting', lines: ['Dear Ada,'] },
    { kind: 'paragraph', lines: ['First line.', 'Second line.'] },
    { kind: 'list', lines: ['one', 'two'] },
    { kind: 'note', lines: ['Thank you.'] },
  ])
})

test('the email shows the subject as its heading, the logo, the button and the plain link', () => {
  const html = renderHtml({ ...portal, text: 'Dear Ada,\n\nCharis has confirmed your payment.' })
  expect(html).toContain('<h1 class="title"')
  expect(html).toContain('>Payment confirmed for CHR-ORD-00008</h1>')
  expect(html).toContain('https://foodsfromcharis.com/email/charis-logo.png')
  expect(html).toContain('See your order')
  expect(html.match(/href="https:\/\/distributors\.example\/orders\/1"/g)).toHaveLength(2)
  expect(html).toContain('Charis has confirmed your payment.')
  expect(html).toContain('Distributor portal')
})

test('typed words can never become HTML', () => {
  const html = renderHtml({ ...portal, subject: 'A <b>bold</b> subject', text: 'From Charis: <script>alert(1)</script> & "quotes"' })
  expect(html).not.toContain('<script>')
  expect(html).not.toContain('<b>bold</b>')
  expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;quotes&quot;')
})

test('an email with no link has no button', () => {
  const html = renderHtml({ app: 'admin', subject: 'Charis platform: test email', text: 'This is a test.' })
  expect(html).not.toContain('If the button')
  expect(html).toContain('Staff admin')
})

test('the button says where it goes', () => {
  expect(buttonLabel('admin', '/applications')).toBe('Open the staff admin')
  expect(buttonLabel('portal', '/')).toBe('Open the portal')
  expect(buttonLabel('portal', '/orders/1/pay')).toBe('See your order')
  expect(buttonLabel('portal', '/supermarkets/payouts')).toBe('See your payouts')
  expect(buttonLabel('portal', '/supermarkets')).toBe('Open My supermarkets')
  expect(buttonLabel('portal', '/profile')).toBe('Open your profile')
  expect(buttonLabel('portal', '/reset-password')).toBe('Open the portal')
})

test('no long dashes in the template', () => {
  expect(renderHtml({ ...portal, text: 'Dear Ada,\n\nHello.' })).not.toMatch(/[–—]/)
})
