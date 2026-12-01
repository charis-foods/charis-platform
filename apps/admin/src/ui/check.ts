import { parseNaira } from '@charis/shared/lib/money'

export const say = (errors: Readonly<Record<string, string>>, field: string, words: string): string | undefined => (errors[field] === undefined ? undefined : words)

export const needed = (entries: Readonly<Record<string, string>>): Readonly<Record<string, string>> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => !/[\p{L}\p{N}]/u.test(value)).map(([key]) => [key, 'required']))

export const kobo = (text: string): number | null => {
  const value = parseNaira(text)
  return value === null || value === 0 ? null : value
}
