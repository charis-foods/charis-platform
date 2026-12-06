import { z } from 'zod'

const listSchema = z.array(z.object({ key: z.uuid(), digest: z.string().regex(/^[0-9a-f]{64}$/) })).catch([])
type Attempts = z.infer<typeof listSchema>

const read = (slot: string): Attempts => {
  try {
    return listSchema.parse(JSON.parse(localStorage.getItem(slot) ?? '[]'))
  } catch {
    return []
  }
}

const write = (slot: string, list: Attempts): void => {
  try {
    localStorage.setItem(slot, JSON.stringify(list))
  } catch {
    return
  }
}

const digestOf = async (request: unknown): Promise<string> =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(request))))].map((b) => b.toString(16).padStart(2, '0')).join('')

export const keyFor = async (slot: string, request: unknown): Promise<string> => {
  const digest = await digestOf(request)
  const list = read(slot)
  const found = list.find((attempt) => attempt.digest === digest)
  if (found !== undefined) return found.key
  const fresh = { key: crypto.randomUUID(), digest }
  write(slot, [...list, fresh])
  return fresh.key
}

export const forgetKey = async (slot: string, request: unknown): Promise<void> => {
  const digest = await digestOf(request)
  write(slot, read(slot).filter((attempt) => attempt.digest !== digest))
}

export const readBack = (kind: string): boolean => kind !== 'offline'
