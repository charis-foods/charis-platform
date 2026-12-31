import { noConnection } from '@charis/shared/auth/messages'
import { lagosTime } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { z } from 'zod'
import { useNotice } from '../ui/notice'
import type { Outcome, Reply } from './data'

const stopWords: Readonly<Record<string, string>> = {
  money_recorded: 'Money has been recorded on this order, so its lines are locked. Put extra goods on a new order.',
  credit_applied: 'Credit from another order was applied here. Undo the applied credit first.',
  paid_out: 'Part of this share has been paid out, so this can\'t be changed.',
  has_returns: 'A return has been recorded since, so the delivery can\'t be undone.',
  written_off: 'This debt is written off. Undo the write-off first.',
  nothing_owed: 'Nothing is owed on this order, so there is nothing to write off.',
  bank_not_ready: 'The bank account is not ready, so no invoice with money owed can be issued. Ask the lead developer.',
  seller_not_ready: 'Charis\'s seller details are missing in Settings, so no invoice can be issued.',
  credit_used: 'Some of this money was moved to another order or refunded. Undo that first.',
  wrong_status: 'This order has moved on since you opened it. Reload to see it.',
  not_found: 'This no longer exists.',
  not_approved: 'The distributor must be approved (reopened) first.',
  is_a_branch: 'This outlet is a supermarket branch, so it can\'t be deleted.',
  payment_refused: 'The corrected payment was refused. Check the reference and try again.',
  sign_in_again: 'Sign in again to save this.',
  branch_changed: 'The branch\'s distributor changed while you were saving. Check the branch and save again.',
  settled_by_hand: 'This order has a settlement outside the site, so this cannot be done. Undo the settlement on the order page first.',
  nothing_held: 'No adjustment is held on this order any more. Reload to see it.',
  nothing_to_settle: 'Nothing is due or held on this order any more, so there is nothing to settle. Reload to see it.',
  undo_later_first: 'Undoing this would show more than the share as due. Undo the later settlement on this order first.',
  forfeited: 'This share is forfeited, so undoing the settlement would make it owed again. It stays settled.',
}

const fieldWords: Readonly<Record<string, string>> = {
  required: 'Fill this in.', invalid: 'Check this.', above_charge: 'Can\'t be more than the delivery charge.', above_margin: 'Can\'t be more than the distributor\'s margin.',
  no_distributor: 'This branch has no distributor, so their part must be ₦0.', no_price: 'This product has no supermarket price.', no_unit: 'This size has no ordering unit or pack size. Set them in Settings first.', twice: 'This product is on the order twice.',
  above_credit: 'More than the credit held.', above_owed: 'More than that order owes.', other_account: 'Only orders of the same account.', not_theirs: 'An order here is not this distributor\'s.',
  above_share: 'A line is more than the share still unpaid (a share is paid only once). The figures on screen are refreshed: check them and try again.', above_adjustment: 'An adjustment is larger than what is owed back. The figures on screen are refreshed: check them and try again.', total_not_positive: 'The payout must be above ₦0. The figures on screen are refreshed: check them and try again.', written_off: 'A written-off order earns no share, so it cannot be paid.', no_shares: 'No share is left on this payout. To take the whole payout off, void it instead.',
  already_billed: 'This shop is already billed. Stop it buying from Charis first, then choose the head office.',
  too_many_branches: 'An account with several branches can\'t switch to "each branch pays".', already_a_branch: 'This shop is already a branch of an account.', branch_account_has_one: 'A "branch pays" account has one branch. Make another account.',
  not_active: 'The account is closed.', not_a_branch: 'Choose one of this account\'s branches.', branch_incomplete: 'The shop needs a name, town and street address first. Add them in Outlets.', closed: 'The account is closed.',
}

const invalidWords: Readonly<Record<string, string>> = {
  date: 'Pick today or a later date.', delivered_on: 'Not in the future, and not before the order was entered.', received_on: 'Not in the future.', refunded_on: 'Not in the future.',
  refund_on: 'Not in the future.', paid_on: 'Not in the future.', amount: 'Enter an amount above ₦0.', price_kobo: 'Enter a price above ₦0.', phone: 'Enter a Nigerian phone number, for example 0803 123 4567.',
  received_by: 'Enter who received it.', number: 'Enter the 10-digit account number.', qty: 'A whole number, at least 1.', period: 'The "to" date cannot be in the future or before "from".', note: 'Write a note saying how it was settled.',
}

export const fieldError = (errors: Readonly<Record<string, string>>, field: string): string | undefined => {
  const code = errors[field] ?? Object.entries(errors).find(([key]) => key.startsWith(`${field}.`))?.[1]
  if (code === undefined) return undefined
  if (code === 'invalid' && invalidWords[field] !== undefined) return invalidWords[field]
  return fieldWords[code] ?? 'Check this.'
}

const ordersSchema = z.array(z.looseObject({ invoice_number: z.string() }))

const replyWords = (reply: Reply): ReactElement | null => {
  const orders = ordersSchema.safeParse(reply.orders)
  const named = orders.success ? orders.data.map((o) => o.invoice_number).join(', ') : ''
  switch (reply.result) {
    case 'done': return null
    case 'stale': return <div className="panel panel-waiting" role="status">{typeof reply.by === 'string' && typeof reply.at === 'string' ? `Changed by ${reply.by} at ${lagosTime(reply.at)}, reload. ` : 'This changed since you opened it. Reload. '}Nothing was changed.</div>
    case 'duplicate': return <div className="panel panel-waiting" role="status">Another account has the same name or phone: {(reply.accounts ?? []).map((a, n) => <span key={a.id}>{n > 0 ? ', ' : ''}<a href={`/supermarkets/accounts/${a.id}`} target="_blank" rel="noreferrer">{a.name} ({a.account_ref})<span className="visually-hidden"> (opens in new tab)</span></a></span>)}. Check it, then confirm it is a different business to save. Nothing was saved yet.</div>
    case 'reference_used': return <div className="panel panel-error" role="alert">This reference is already recorded on {named}. If one transfer paid them all, tick each order below, say why, and record again. Nothing was saved.</div>
    case 'cheque_used': return <div className="panel panel-error" role="alert">This cheque is already recorded on {named}. One cheque is recorded only once: check the drawer bank and cheque number. Nothing was saved.</div>
    case 'reference_twice': return <div className="panel panel-error" role="alert">This reference is already on this order. Nothing was saved.</div>
    case 'over_credit': return <div className="panel panel-error" role="alert">This transfer is already used on {named}.{typeof reply.left_kobo === 'number' ? ` ${money(Math.max(reply.left_kobo, 0))} of it is left.` : ''} Record no more than that, or check the reference. Nothing was saved.</div>
    case 'similar': return <div className="panel panel-waiting" role="status">A transfer for the same amount on the same day is already recorded on {named}. If this is a different transfer, tick each order below, say why, and record again. Nothing was saved.</div>
    case 'key_reused': return <div className="panel panel-error" role="alert">This was already saved with different details. Reload before trying again.</div>
    case 'forfeit_changed': return <div className="panel panel-waiting" role="status">The shares that would be forfeited changed while you were deciding{typeof reply.forfeited_kobo === 'number' ? `: now ${String(reply.forfeited ?? 0)} shares, ${money(reply.forfeited_kobo)}` : ''}. Check the new figure and confirm again. Nothing was changed.</div>
    case 'changed': return <div className="panel panel-waiting" role="status">{reply['what'] === 'branch' ? 'The branch\'s distributor changed' : 'A price changed'} since this screen was shown. The figures are refreshed: check them and confirm again. No order was made.</div>
    case 'orders_changed': return <div className="panel panel-waiting" role="status">The orders to give back changed while you were deciding. The list is refreshed: check it and confirm again. Nothing was changed.</div>
    case 'outlets_changed': return <div className="panel panel-waiting" role="status">The shops linked to this account changed. Check again. Nothing was changed.</div>
    case 'refused': return <div className="panel panel-error" role="alert">Not done:{typeof reply.open_orders === 'number' && reply.open_orders > 0 ? ` ${String(reply.open_orders)} orders not complete.` : ''}{typeof reply.unpaid_shares === 'number' && reply.unpaid_shares > 0 ? ` ${String(reply.unpaid_shares)} shares not yet paid out.` : ''}{typeof reply.credit_kobo === 'number' && reply.credit_kobo > 0 ? ` ${money(reply.credit_kobo)} credit held.` : ''}</div>
    default: return <div className="panel panel-error" role="alert">Not done. Reload and try again.</div>
  }
}

export type Run = Readonly<{
  go: (send: () => Promise<Outcome>, done?: (reply: Reply) => void) => void
  goAsync: (send: () => Promise<Outcome>, done?: (reply: Reply) => void) => Promise<boolean>
  busy: boolean
  errors: Readonly<Record<string, string>>
  panel: ReactElement | null
  reply: Reply | null
  reset: () => void
}>

export const useRun = (doneWords: string | ((reply: Reply) => string) = 'Saved.'): Run => {
  const client = useQueryClient()
  const { show } = useNotice()
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const refused = outcome?.kind === 'refused' || (outcome?.kind === 'reply' && outcome.reply.result === 'refused')
  useEffect(() => {
    if (refused) box.current?.focus({ preventScroll: true })
    if (outcome !== null) box.current?.scrollIntoView({ block: 'nearest' })
  }, [outcome, refused])
  const goAsync = async (send: () => Promise<Outcome>, done?: (reply: Reply) => void): Promise<boolean> => {
    if (busy) return false
    setBusy(true)
    setOutcome(null)
    show(null)
    try {
      const result = await send()
      setOutcome(result)
      if (result.kind === 'reply' && result.reply.result === 'done') show(result.reply.replayed === true
        ? { look: 'success', words: `This order was already saved earlier as ${result.reply.invoice_number ?? 'an invoice'}. No new order was made.` }
        : { look: 'success', words: typeof doneWords === 'string' ? doneWords : doneWords(result.reply) })
      if (result.kind === 'reply' && ['done', 'stale', 'forfeit_changed', 'changed', 'orders_changed'].includes(result.reply.result)) await client.invalidateQueries()
      if (result.kind === 'stopped' || result.kind === 'refused') await client.invalidateQueries()
      if (result.kind === 'reply' && result.reply.result === 'done') { done?.(result.reply); return true }
      return false
    } finally {
      setBusy(false)
    }
  }
  const go = (send: () => Promise<Outcome>, done?: (reply: Reply) => void): void => { void goAsync(send, done) }
  const words = (): ReactElement | null => {
    if (outcome === null) return null
    switch (outcome.kind) {
      case 'reply': return outcome.reply.result === 'done' && outcome.reply.replayed === true ? <div className="panel panel-waiting" role="status">This order was already saved earlier as {outcome.reply.invoice_number ?? 'an invoice'}. No new order was made.</div> : replyWords(outcome.reply)
      case 'refused': return <div className="panel panel-error" role="alert">Check the marked fields. Nothing was saved.{Object.keys(outcome.fields).some((k) => fieldWords[outcome.fields[k] ?? ''] !== undefined) ? ` ${Object.values(outcome.fields).map((c) => fieldWords[c] ?? '').filter((w) => w !== '').join(' ')}` : ''}</div>
      case 'stopped': return <div className="panel panel-error" role="alert">{stopWords[outcome.code] ?? 'Not done. Reload and try again.'} Nothing was changed.</div>
      case 'not_allowed': return <div className="panel panel-error" role="alert">You are not signed in as staff any more. Nothing was saved.</div>
      case 'offline': return <div className="panel panel-error" role="alert">{noConnection} Nothing is shown as saved until it is.</div>
    }
  }
  const shown = words()
  return {
    go, goAsync, busy, errors: outcome?.kind === 'refused' ? outcome.fields : {}, panel: shown === null ? null : <div ref={box} tabIndex={refused ? -1 : undefined}>{shown}</div>,
    reply: outcome?.kind === 'reply' ? outcome.reply : null, reset: () => { setOutcome(null) },
  }
}

export const nairaText = (kobo: number): string => (kobo / 100).toFixed(2).replace(/\.00$/, '')
