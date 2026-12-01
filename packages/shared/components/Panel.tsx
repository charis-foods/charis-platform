import type { ReactElement, ReactNode } from 'react'
import type { PanelLook } from '../lib/status'

export const Panel = ({ look, large = false, alert = false, children }: Readonly<{ look: PanelLook; large?: boolean; alert?: boolean; children: ReactNode }>): ReactElement => (
  <section className={`panel panel-${look}${large ? ' panel-large' : ''}`} role={alert || (look === 'error' && !large) ? 'alert' : 'status'}>{children}</section>
)
