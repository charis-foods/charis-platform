import { z } from 'zod'

const listSchema = z.array(z.object({ key: z.uuid(), request: z.string() })).catch([])
type Attempts = z.infer<typeof listSchema>

const kept = 20

const read = (slot: string): Attempts => {
  try {
    return listSchema.parse(JSON.parse(localStorage.getItem(slot) ?? '[]'))
  } catch {
    return []
  }
}

const write = (slot: string, list: Attempts): void => {
  try {
    localStorage.setItem(slot, JSON.stringify(list.slice(-kept)))
  } catch {
    return
  }
}

export const keyFor = (slot: string, request: unknown): string => {
  const text = JSON.stringify(request)
  const list = read(slot)
  const found = list.find((attempt) => attempt.request === text)
  if (found !== undefined) return found.key
  const fresh = { key: crypto.randomUUID(), request: text }
  write(slot, [...list, fresh])
  return fresh.key
}

export const forgetKey = (slot: string, request: unknown): void => {
  const text = JSON.stringify(request)
  write(slot, read(slot).filter((attempt) => attempt.request !== text))
}
