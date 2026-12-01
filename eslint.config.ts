import js from '@eslint/js'
import { defineConfig, globalIgnores, type Config } from 'eslint/config'
import tseslint from 'typescript-eslint'

const apart = (from: string, other: string): Config => ({
  files: [`apps/${from}/**/*.{ts,tsx}`],
  rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: `(^|/)${other}(/|$)`, message: 'The two apps never import from each other.' }] }] },
})

const onlyTypeScript = 'Everything is TypeScript: use .ts or .tsx.'

export default defineConfig(
  globalIgnores(['**/dist/**', 'packages/shared/lib/database.types.ts']),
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
  apart('portal', 'admin'),
  apart('admin', 'portal'),
)
