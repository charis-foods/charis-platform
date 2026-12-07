import js from '@eslint/js'
import { defineConfig, globalIgnores, type Config } from 'eslint/config'
import tseslint from 'typescript-eslint'

const apart = (files: string, others: readonly string[]): Config => ({
  files: [files],
  rules: {
    'no-restricted-imports': ['error', { patterns: others.map((other) => ({ regex: `(^|/)${other}(/|$)`, message: 'The apps never import from each other, and the website uses no shared code.' })) }],
    'no-restricted-syntax': ['error', ...others.flatMap((other) => [
      { selector: `ImportExpression > Literal[value=/(^|\\/)${other}(\\/|$)/]`, message: 'The apps never import from each other, and the website uses no shared code.' },
      { selector: `ImportExpression > TemplateLiteral > TemplateElement[value.raw=/(^|\\/)${other}(\\/|$)/]`, message: 'The apps never import from each other, and the website uses no shared code.' },
    ])],
  },
})

const onlyTypeScript = 'Everything is TypeScript: use .ts or .tsx.'

export default defineConfig(
  globalIgnores(['**/dist/**', '**/.wrangler/**', 'packages/shared/lib/database.types.ts', 'apps/website/worker/worker-configuration.d.ts']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': false }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    rules: { 'no-restricted-syntax': ['error', { selector: 'Program', message: onlyTypeScript }] },
  },
  apart('apps/portal/**/*.{ts,tsx}', ['admin', 'website']),
  apart('apps/admin/**/*.{ts,tsx}', ['portal', 'website']),
  apart('apps/website/**/*.{ts,tsx}', ['portal', 'admin']),
  apart('apps/website/src/**/*.{ts,tsx}', ['portal', 'admin', 'shared']),
  apart('apps/website/worker/**/*.ts', ['portal', 'admin', 'shared', 'src']),
)
