import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import { Footer as PortalFooter, showFooterBlog as portalBlogSwitch, showFooterSignIn as portalSwitch } from '../../apps/portal/src/layout/Footer'
import { showFooterBlog as websiteBlogSwitch } from '../../apps/website/src/components/Blog/launch'
import WebsiteFooter from '../../apps/website/src/components/Footer/Footer'
import { groupsFor } from '../../apps/website/src/components/Header/Header'
import { portalRegister, portalSignIn, showFooterSignIn as websiteSwitch } from '../../apps/website/src/distributorSignUp'

const column = (footer: ReactElement, name: string): readonly (readonly [string, string])[] => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, footer))
  const nav = new RegExp(`<nav[^>]*aria-label="${name}"[^>]*>([\\s\\S]*?)<\\/nav>`).exec(html)?.[1] ?? ''
  return Array.from(nav.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g), (match) => [match[2]?.trim() ?? '', match[1] ?? ''] as const)
}

const company = (footer: ReactElement): readonly (readonly [string, string])[] => column(footer, 'Company')

test('both footer sign-in switches are on since launch', () => {
  expect([websiteSwitch, portalSwitch]).toEqual([true, true])
})

test('the website blog switch is on and the portal blog switch stays off until launch', () => {
  expect([websiteBlogSwitch, portalBlogSwitch]).toEqual([true, false])
})

test('the website footer adds Distributor sign in after Become a distributor only when switched on', () => {
  expect(company(createElement(WebsiteFooter))).toEqual([['About Us', '/about'], ['Blog', '/blog'], ['Contact Us', '/contact']])
  expect(column(createElement(WebsiteFooter, { signIn: false }), 'Work with us').map(([label]) => label)).toEqual(['Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor'])
  expect(column(createElement(WebsiteFooter), 'Work with us')).toEqual([
    ['Where To Buy', '/where'],
    ['Distributors', '/distributors'],
    ['Supermarkets', '/supermarkets'],
    ['Become a distributor', portalRegister],
    ['Distributor sign in', portalSignIn],
  ])
})

test('the portal footer adds Distributors, Supermarkets and Distributor sign in only when switched on', () => {
  expect(company(createElement(PortalFooter, { launched: false })).map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  const on = company(createElement(PortalFooter))
  expect(on.map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Distributor sign in', 'Contact Us'])
  expect(on.find(([label]) => label === 'Distributors')?.[1]).toMatch(/\/distributors$/)
  expect(on.find(([label]) => label === 'Supermarkets')?.[1]).toMatch(/\/supermarkets$/)
  expect(on.find(([label]) => label === 'Distributor sign in')?.[1]).toBe('/sign-in')
})

test('the website footer shows Blog after About Us, to /blog in the same tab, only when the blog switch is on', () => {
  expect(company(createElement(WebsiteFooter, { blog: false }))).toEqual([['About Us', '/about'], ['Contact Us', '/contact']])
  expect(company(createElement(WebsiteFooter, { blog: true }))).toEqual([['About Us', '/about'], ['Blog', '/blog'], ['Contact Us', '/contact']])
  expect(column(createElement(WebsiteFooter, { blog: true }), 'Work with us')).toEqual(column(createElement(WebsiteFooter, { blog: false }), 'Work with us'))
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
  expect(company(createElement(PortalFooter, { blog: false, launched: false })).map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  const on = company(createElement(PortalFooter, { blog: true, launched: false }))
  expect(on.map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  expect(on[1]?.[1]).toMatch(/^(https:\/\/foodsfromcharis\.com|http:\/\/localhost:5175)\/blog$/)
  expect(on[0]?.[1].replace(/\/about$/, '/blog')).toBe(on[1]?.[1])
  expect(company(createElement(PortalFooter, { blog: true, launched: true })).map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Distributor sign in', 'Contact Us'])
})
