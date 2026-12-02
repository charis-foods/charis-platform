import { test } from '@playwright/test'

export const step = <T>(title: string, body: () => Promise<T>): Promise<T> => test.step(title, body, { box: true })
