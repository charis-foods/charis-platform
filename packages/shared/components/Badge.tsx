import type { ReactElement } from 'react'
import { BiCheck, BiCircle, BiErrorCircle, BiTime, BiXCircle } from 'react-icons/bi'
import { TbTruckDelivery } from 'react-icons/tb'
import type { Badge as Words, Look } from '../lib/status'

const icons: Readonly<Record<Look, ReactElement>> = {
  awaiting: <BiCircle aria-hidden />, review: <BiTime aria-hidden />, attention: <BiErrorCircle aria-hidden />, confirmed: <BiCheck aria-hidden />,
  ready: <TbTruckDelivery aria-hidden className="truck" />, delivered: <BiCheck aria-hidden />, overdue: <BiErrorCircle aria-hidden />, cancelled: <BiXCircle aria-hidden />,
}

export const Badge = ({ words, look }: Words): ReactElement => <span className={`badge badge-status look-${look}`}>{icons[look]}{words}</span>
