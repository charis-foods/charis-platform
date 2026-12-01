import type { SupportedStorage } from '@supabase/supabase-js'

const keepKey = 'charis-keep'

export const keepSignedIn = (keep: boolean): void => {
  if (keep) localStorage.setItem(keepKey, 'yes')
  else localStorage.removeItem(keepKey)
}

const places = (): readonly [Storage, Storage] => (localStorage.getItem(keepKey) === 'yes' ? [localStorage, sessionStorage] : [sessionStorage, localStorage])

export const sessionPlace = {
  getItem: (name: string): string | null => places()[0].getItem(name),
  setItem: (name: string, value: string): void => {
    const [use, other] = places()
    other.removeItem(name)
    use.setItem(name, value)
  },
  removeItem: (name: string): void => {
    sessionStorage.removeItem(name)
    localStorage.removeItem(name)
  },
} satisfies SupportedStorage
