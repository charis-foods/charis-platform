import type { ReactElement } from 'react'
import { BiCheck, BiTime, BiX } from 'react-icons/bi'
import type { OrderStatus } from '../lib/status'

type Dot = 'done' | 'submitted' | 'awaiting' | 'current' | 'problem' | 'cancelled' | 'later'
const names = ['Order placed', 'Payment submitted', 'Payment confirmed', 'Delivery scheduled', 'Delivered'] as const
const words: Readonly<Record<Dot, string>> = { done: 'Done', submitted: 'Submitted', awaiting: 'Not yet', current: 'In progress', problem: 'Needs attention', cancelled: 'Cancelled', later: 'Upcoming' }

const rows: Readonly<Record<Exclude<OrderStatus, 'cancelled'>, readonly Dot[]>> = {
  awaiting_payment: ['done', 'awaiting', 'later', 'later', 'later'],
  payment_under_review: ['done', 'submitted', 'current', 'later', 'later'],
  payment_needs_attention: ['done', 'problem', 'later', 'later', 'later'],
  payment_confirmed: ['done', 'done', 'done', 'current', 'later'],
  ready_for_delivery: ['done', 'done', 'done', 'done', 'current'],
  delivered: ['done', 'done', 'done', 'done', 'done'],
}

export const submittedBefore = (times: readonly string[], closedAt: string | null): boolean =>
  times.some((at) => closedAt === null || Date.parse(at) < Date.parse(closedAt))

type Step = Readonly<{ name: string; dot: Dot }>
export const steps = (status: OrderStatus, submitted: boolean, confirmed: boolean): readonly Step[] => {
  if (status !== 'cancelled') return rows[status].map((dot, index) => ({ name: names[index] ?? '', dot }))
  const list: Step[] = [{ name: names[0], dot: 'done' }]
  if (submitted) list.push({ name: names[1], dot: confirmed ? 'done' : 'submitted' })
  if (confirmed) list.push({ name: names[2], dot: 'done' })
  return [...list, { name: 'Cancelled', dot: 'cancelled' }]
}

const marks: Readonly<Record<Dot, (n: number) => ReactElement | string>> = {
  done: () => <BiCheck size={20} />, submitted: () => <BiTime size={18} />, awaiting: (n) => String(n), current: (n) => String(n), problem: () => '!', cancelled: () => <BiX size={20} />, later: (n) => String(n),
}

export const Timeline = (props: Readonly<{ status: OrderStatus; submitted: boolean; confirmed: boolean }>): ReactElement => (
  <ol className="timeline">
    {steps(props.status, props.submitted, props.confirmed).map(({ name, dot }, index) => (
      <li key={name} aria-current={dot === 'current' || dot === 'awaiting' ? 'step' : undefined}>
        <span className={`dot dot-${dot === 'awaiting' ? 'current' : dot}`} aria-hidden>{marks[dot](index + 1)}</span>
        <span className="timeline-words"><strong>{name}</strong><span>{words[dot]}</span></span>
      </li>
    ))}
  </ol>
)
