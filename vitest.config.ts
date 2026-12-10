import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['packages/blog/marks.ts', 'packages/shared/lib/*.ts', 'packages/shared/auth/*.ts', 'apps/admin/src/ui/check.ts', 'apps/admin/src/supermarkets/keys.ts', 'apps/portal/src/data/attempts.ts', 'apps/portal/src/auth/draft.ts', 'apps/portal/src/supermarkets/draft.ts', 'apps/portal/src/orders/words.tsx', 'apps/portal/src/supermarkets/words.ts', 'apps/admin/src/settings/history.ts', 'apps/website/src/components/Blog/marks.ts', 'apps/admin/src/blog/marks.ts', 'apps/website/worker/meta.ts', 'apps/website/worker/decide.ts'],
      exclude: ['packages/shared/lib/database.types.ts', 'packages/shared/auth/useFocusError.ts'],
      reporter: ['text'],
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
})
