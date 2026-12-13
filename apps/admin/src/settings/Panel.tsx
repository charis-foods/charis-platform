import { useId, type ReactElement, type ReactNode } from 'react'

export const Panel = ({ title, form = false, children }: Readonly<{ title: string; form?: boolean; children: ReactNode }>): ReactElement => {
  const id = useId()
  return <section className={form ? 'work-panel panel-form' : 'work-panel'} aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>
}
