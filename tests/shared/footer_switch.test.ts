import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import { Footer as PortalFooter, showFooterBlog as portalBlogSwitch, showFooterSignIn as portalSwitch } from '../../apps/portal/src/layout/Footer'
import { showFooterBlog as websiteBlogSwitch } from '../../apps/website/src/components/Blog/launch'
import WebsiteFooter from '../../apps/website/src/components/Footer/Footer'
import { portalRegister, portalSignIn, showFooterSignIn as websiteSwitch } from '../../apps/website/src/distributorSignUp'

const company = (footer: ReactElement): readonly (readonly [string, string])[] => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, footer))
  const nav = /<nav[^>]*aria-label="Company"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? ''
  return Array.from(nav.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g), (match) => [match[2]?.trim() ?? '', match[1] ?? ''] as const)
}

test('both footer switches are off until launch', () => {
  expect([websiteSwitch, portalSwitch]).toEqual([false, false])
})

test('both blog switches are off until the first posts and the Worker are live', () => {
  expect([websiteBlogSwitch, portalBlogSwitch]).toEqual([false, false])
})

test('the website footer adds Distributor sign in after Become a distributor only when switched on', () => {
  expect(company(createElement(WebsiteFooter)).map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Contact Us'])
  expect(company(createElement(WebsiteFooter, { signIn: true }))).toEqual([
    ['About Us', '/about'],
    ['Where To Buy', '/where'],
    ['Distributors', '/distributors'],
    ['Supermarkets', '/supermarkets'],
    ['Become a distributor', portalRegister],
    ['Distributor sign in', portalSignIn],
    ['Contact Us', '/contact'],
  ])
})

test('the portal footer adds Distributors, Supermarkets and Distributor sign in only when switched on', () => {
  expect(company(createElement(PortalFooter)).map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  const on = company(createElement(PortalFooter, { launched: true }))
  expect(on.map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Distributor sign in', 'Contact Us'])
  expect(on.find(([label]) => label === 'Distributors')?.[1]).toMatch(/\/distributors$/)
  expect(on.find(([label]) => label === 'Supermarkets')?.[1]).toMatch(/\/supermarkets$/)
  expect(on.find(([label]) => label === 'Distributor sign in')?.[1]).toBe('/sign-in')
})

test('the website footer shows Blog after About Us, to /blog in the same tab, only when the blog switch is on', () => {
  expect(company(createElement(WebsiteFooter, { blog: false }))).toEqual([
    ['About Us', '/about'],
    ['Where To Buy', '/where'],
    ['Distributors', '/distributors'],
    ['Supermarkets', '/supermarkets'],
    ['Become a distributor', portalRegister],
    ['Contact Us', '/contact'],
  ])
  expect(company(createElement(WebsiteFooter, { blog: true }))).toEqual([
    ['About Us', '/about'],
    ['Blog', '/blog'],
    ['Where To Buy', '/where'],
    ['Distributors', '/distributors'],
    ['Supermarkets', '/supermarkets'],
    ['Become a distributor', portalRegister],
    ['Contact Us', '/contact'],
  ])
  expect(company(createElement(WebsiteFooter, { blog: true, signIn: true })).map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Distributor sign in', 'Contact Us'])
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(WebsiteFooter, { blog: true })))
  expect(html).not.toContain('charisfood.com')
  expect(/<a[^>]*href="\/blog"[^>]*>/.exec(html)?.[0]).not.toMatch(/target=/)
})

test('the portal footer shows Blog after About Us, to the website blog, only when its blog switch is on', () => {
  expect(company(createElement(PortalFooter, { blog: false })).map(([label]) => label)).toEqual(['About Us', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  const on = company(createElement(PortalFooter, { blog: true }))
  expect(on.map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Become a distributor', 'Contact Us'])
  expect(on[1]?.[1]).toMatch(/^(https:\/\/foodsfromcharis\.com|http:\/\/localhost:5175)\/blog$/)
  expect(on[0]?.[1].replace(/\/about$/, '/blog')).toBe(on[1]?.[1])
  expect(company(createElement(PortalFooter, { blog: true, launched: true })).map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Distributor sign in', 'Contact Us'])
})
