import { useEffect, useState, type ReactElement, type ReactNode } from 'react'

export type Load = () => Promise<ReactElement>

const ready = new Map<Load, ReactElement>()

const fetchScreen = async (load: Load): Promise<ReactElement> => {
  const known = ready.get(load)
  if (known !== undefined) return known
  const element = await load()
  ready.set(load, element)
  return element
}

export const preload = (loads: readonly Load[]): void => {
  for (const load of loads) fetchScreen(load).catch(() => undefined)
}

type Props = Readonly<{ load: Load; loading: ReactNode; failed: ReactNode }>

export const Later = ({ load, loading, failed }: Props): ReactNode => {
  const [, setLoaded] = useState(0)
  const [failedLoad, setFailedLoad] = useState<Load | null>(null)
  useEffect(() => {
    let live = true
    fetchScreen(load).then(() => { if (live) setLoaded((n) => n + 1) }, () => { if (live) setFailedLoad(() => load) })
    return () => { live = false }
  }, [load])
  const element = ready.get(load)
  if (element !== undefined) return element
  return failedLoad === load ? failed : loading
}
