import { ESLint } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({ overrideConfig: tseslint.configs.disableTypeChecked })

const refused = async (file: string, target: string): Promise<boolean> => {
  const [result] = await eslint.lintText(`import '${target}'\n`, { filePath: file })
  return (result?.messages ?? []).some((m) => m.ruleId === 'no-restricted-imports')
}

const refusedLater = async (file: string, target: string, quote = "'"): Promise<boolean> => {
  const [result] = await eslint.lintText(`export const later = (): Promise<unknown> => import(${quote}${target}${quote})\n`, { filePath: file })
  return (result?.messages ?? []).some((m) => m.ruleId === 'no-restricted-syntax')
}

describe('apps never import from each other', () => {
  it.each([
    ['apps/portal/src/main.tsx', '../../admin/src/routes'],
    ['apps/portal/src/main.tsx', '../../website/src/App'],
    ['apps/admin/src/main.tsx', '../../portal/src/routes'],
    ['apps/admin/src/main.tsx', '../../website/src/App'],
    ['apps/website/src/main.tsx', '../../portal/src/routes'],
    ['apps/website/src/main.tsx', '../../admin/src/routes'],
    ['apps/website/src/main.tsx', '@charis/shared/lib/env'],
    ['apps/website/vite.config.ts', '../portal/src/routes'],
  ])('%s may not import %s', async (file, target) => {
    expect(await refused(file, target)).toBe(true)
  })

  it.each([
    ['apps/portal/src/main.tsx', '@charis/shared/lib/env'],
    ['apps/admin/src/main.tsx', '@charis/shared/lib/env'],
    ['apps/website/vite.config.ts', '../../packages/shared/lib/env.ts'],
  ])('%s may import %s', async (file, target) => {
    expect(await refused(file, target)).toBe(false)
  })

  it.each([
    ['apps/portal/src/main.tsx', '../../admin/src/routes', true],
    ['apps/admin/src/main.tsx', '../../portal/src/routes', true],
    ['apps/website/src/main.tsx', '../../admin/src/routes', true],
    ['apps/website/src/main.tsx', '@charis/shared/lib/env', true],
    ['apps/portal/src/main.tsx', './routes', false],
  ])('%s loading %s later is refused: %s', async (file, target, expected) => {
    expect(await refusedLater(file, target)).toBe(expected)
  })

  it.each([
    ['apps/portal/src/main.tsx', '../../admin/src/routes', true],
    ['apps/website/src/main.tsx', '@charis/shared/lib/env', true],
    ['apps/portal/src/main.tsx', './routes', false],
  ])('%s loading %s later with backticks is refused: %s', async (file, target, expected) => {
    expect(await refusedLater(file, target, '`')).toBe(expected)
  })
})
