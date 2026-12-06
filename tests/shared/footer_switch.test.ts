import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import { Footer as PortalFooter, showFooterSignIn as portalSwitch } from '../../apps/portal/src/layout/Footer'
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

test('the website footer adds Distributor sign in after Become a distributor only when switched on', () => {
  expect(company(createElement(WebsiteFooter)).map(([label]) => label)).toEqual(['About Us', 'Blog', 'Where To Buy', 'Distributors', 'Supermarkets', 'Become a distributor', 'Contact Us'])
  expect(company(createElement(WebsiteFooter, { signIn: true }))).toEqual([
    ['About Us', '/about'],
    ['Blog', 'http://blog.charisfood.com'],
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
