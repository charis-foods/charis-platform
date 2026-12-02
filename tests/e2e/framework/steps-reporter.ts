import type { Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter'

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)}s`

const tree = (steps: readonly TestStep[], depth: number): readonly string[] =>
  steps.filter((s) => s.category === 'test.step').flatMap((s) => [`${'    '.repeat(depth)}${s.error === undefined ? '·' : '✘'} ${s.title} (${seconds(s.duration)})`, ...tree(s.steps, depth + 1)])

export default function stepsReporter(): Reporter {
  return {
    onTestEnd: (test: TestCase, result: TestResult) => {
      const lines = tree(result.steps, 1)
      if (lines.length > 0) process.stdout.write(`  Steps of "${test.title}":\n${lines.join('\n')}\n`)
    },
    printsToStdio: () => true,
  }
}
