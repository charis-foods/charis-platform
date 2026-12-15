import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import { Footer as PortalFooter, showFooterBlog as portalBlogSwitch, showFooterSignIn as portalSwitch } from '../../apps/portal/src/layout/Footer'
import { showFooterBlog as websiteBlogSwitch } from '../../apps/website/src/components/Blog/launch'
import WebsiteFooter from '../../apps/website/src/components/Footer/Footer'
import { groupsFor } from '../../apps/website/src/components/Header/Header'
import { portalSignIn, showFooterSignIn as websiteSwitch } from '../../apps/website/src/distributorSignUp'

const column = (footer: ReactElement, name: string): readonly (readonly [string, string])[] => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, footer))
  const nav = new RegExp(`<nav[^>]*aria-label="${name}"[^>]*>([\\s\\S]*?)<\\/nav>`).exec(html)?.[1] ?? ''
  return Array.from(nav.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g), (match) => [match[2]?.trim() ?? '', match[1] ?? ''] as const)
}

const explore = (footer: ReactElement): readonly (readonly [string, string])[] => column(footer, 'Explore')
const work = (footer: ReactElement): readonly (readonly [string, string])[] => column(footer, 'Work with us')

test('both footer sign-in switches are on since launch', () => {
  expect([websiteSwitch, portalSwitch]).toEqual([true, true])
})

test('the website blog switch is on and the portal blog switch stays off until launch', () => {
  expect([websiteBlogSwitch, portalBlogSwitch]).toEqual([true, false])
})

test('the website footer has Explore and Work with us, with Distributor sign in only when switched on', () => {
  expect(explore(createElement(WebsiteFooter))).toEqual([['Our Products', '/#products'], ['Where To Buy', '/where'], ['About Us', '/about'], ['Blog', '/blog'], ['Contact Us', '/contact']])
  expect(work(createElement(WebsiteFooter))).toEqual([['Distributors', '/distributors'], ['Supermarkets', '/supermarkets'], ['Distributor sign in', portalSignIn]])
  expect(work(createElement(WebsiteFooter, { signIn: false })).map(([label]) => label)).toEqual(['Distributors', 'Supermarkets'])
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(WebsiteFooter)))
  expect(html).not.toMatch(/Premium Date Fruit Syrup|Become a distributor/)
})

test('the portal footer has Explore and Work with us; before launch Work with us is only Become a distributor', () => {
  const on = createElement(PortalFooter)
  expect(explore(on).map(([label]) => label)).toEqual(['Our Products', 'Where To Buy', 'About Us', 'Contact Us'])
  expect(explore(on)[0]?.[1]).toMatch(/\/#products$/)
  expect(work(on).map(([label]) => label)).toEqual(['Distributors', 'Supermarkets', 'Distributor sign in'])
  expect(work(on).find(([label]) => label === 'Distributors')?.[1]).toMatch(/\/distributors$/)
  expect(work(on).find(([label]) => label === 'Supermarkets')?.[1]).toMatch(/\/supermarkets$/)
  expect(work(on).find(([label]) => label === 'Distributor sign in')?.[1]).toBe('/sign-in')
  expect(work(createElement(PortalFooter, { launched: false }))).toEqual([['Become a distributor', '/register']])
})

test('the website footer shows Blog after About Us, to /blog in the same tab, only when the blog switch is on', () => {
  expect(explore(createElement(WebsiteFooter, { blog: false })).map(([label]) => label)).toEqual(['Our Products', 'Where To Buy', 'About Us', 'Contact Us'])
  expect(explore(createElement(WebsiteFooter, { blog: true })).map(([label]) => label)).toEqual(['Our Products', 'Where To Buy', 'About Us', 'Blog', 'Contact Us'])
  expect(work(createElement(WebsiteFooter, { blog: true }))).toEqual(work(createElement(WebsiteFooter, { blog: false })))
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(WebsiteFooter, { blog: true })))
  expect(html).not.toContain('charisfood.com')
  expect(/<a[^>]*href="\/blog"[^>]*>/.exec(html)?.[0]).not.toMatch(/target=/)
})

test('the header About menu shows Blog to /blog only when the blog switch is on', () => {
  expect(groupsFor(false).map((group) => [group.label, group.items.map((item) => [item.label, item.to])])).toEqual([
    ['Products', [['Our Products', '/#products'], ['Premium Date Fruit Syrup', '/product/syrup'], ['Multi Grain Cereal', '/product/grain'], ['Multi Grain Whole Meal', '/product/meal'], ['Oats Cereal Mix', '/product/oats'], ['Dates Seed Tea', '/product/date'], ['Where To Buy', '/where']]],
    ['Work with us', [['Distributors', '/distributors'], ['Supermarkets', '/supermarkets']]],
    ['About', [['About Us', '/about']]],
  ])
  expect(groupsFor(true).find((group) => group.label === 'About')?.items).toEqual([{ label: 'About Us', to: '/about' }, { label: 'Blog', to: '/blog' }])
})

test('the portal footer shows Blog after About Us, to the website blog, only when its blog switch is on', () => {
  expect(explore(createElement(PortalFooter, { blog: false })).map(([label]) => label)).toEqual(['Our Products', 'Where To Buy', 'About Us', 'Contact Us'])
  const on = explore(createElement(PortalFooter, { blog: true }))
  expect(on.map(([label]) => label)).toEqual(['Our Products', 'Where To Buy', 'About Us', 'Blog', 'Contact Us'])
  expect(on[3]?.[1]).toMatch(/^(https:\/\/foodsfromcharis\.com|http:\/\/localhost:5175)\/blog$/)
  expect(on[2]?.[1].replace(/\/about$/, '/blog')).toBe(on[3]?.[1])
})
