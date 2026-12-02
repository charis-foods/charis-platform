import { vi } from 'vitest'

class MemoryStorage {
  getItem(name: string): string | null { const value: unknown = Object.hasOwn(this, name) ? Reflect.get(this, name) : null; return typeof value === 'string' ? value : null }
  setItem(name: string, value: string): void { Reflect.set(this, name, value) }
  removeItem(name: string): void { Reflect.deleteProperty(this, name) }
}

export const useBrowser = (address = 'http://localhost:5173/'): Readonly<{ kept: MemoryStorage; tab: MemoryStorage; replaced: string[] }> => {
  const [kept, tab, replaced] = [new MemoryStorage(), new MemoryStorage(), new Array<string>()]
  vi.stubGlobal('localStorage', kept)
  vi.stubGlobal('sessionStorage', tab)
  vi.stubGlobal('location', new URL(address))
  vi.stubGlobal('history', { replaceState: (_state: null, _title: string, path: string) => { replaced.push(path) } })
  return { kept, tab, replaced }
}
