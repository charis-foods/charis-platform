import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react'

// One Save for the whole page (owner, 31 December 2026): parts of a page that are saved by their own database call
// (a shop's billing, a product's sizes) register here, and the page's Save button saves every changed part first,
// in turn, then the page itself. A part that is refused stops the rest and shows its own message.

type Part = Readonly<{ changed: () => boolean; save: () => Promise<boolean> }>

const Parts = createContext<RefObject<Map<string, Part>> | null>(null)

export const SectionSaves = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const parts = useRef(new Map<string, Part>())
  return <Parts.Provider value={parts}>{children}</Parts.Provider>
}

export const useSectionSave = (part: Part): void => {
  const parts = useContext(Parts)
  const id = useId()
  const latest = useRef(part)
  useLayoutEffect(() => { latest.current = part })
  useEffect(() => {
    const map = parts?.current
    if (map === undefined) return undefined
    map.set(id, { changed: () => latest.current.changed(), save: () => latest.current.save() })
    return () => { map.delete(id) }
  }, [parts, id])
}

export const useSaveSections = (): (() => Promise<boolean>) => {
  const parts = useContext(Parts)
  return async () => {
    for (const part of [...(parts?.current.values() ?? [])]) {
      if (part.changed() && !(await part.save())) return false
    }
    return true
  }
}
