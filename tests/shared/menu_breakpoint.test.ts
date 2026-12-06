import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { MENU_BREAKPOINT } from '../../apps/website/src/components/Header/menuBreakpoint'

test('the phone menu starts one pixel below MENU_BREAKPOINT in Header.css', () => {
  const css = readFileSync(new URL('../../apps/website/src/components/Header/Header.css', import.meta.url), 'utf8')
  const blocks = css.split('@media').slice(1)
  const menu = blocks.filter((block) => /\.header__menuIcon\s*\{[^}]*display:\s*flex/.test(block))
  expect(menu).toHaveLength(1)
  const width = /max-width\s*:\s*(\d+)px/.exec(menu[0] ?? '')?.[1]
  expect(Number(width)).toBe(MENU_BREAKPOINT - 1)
  expect(blocks.filter((block) => /\.header__right\s*\{[^}]*display:\s*none/.test(block))).toEqual(menu)
})
