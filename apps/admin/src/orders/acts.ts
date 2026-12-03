import { actedSchema, call, type Act, type Acted } from '@charis/shared/lib/call'
import { z } from 'zod'

export type Credit = Readonly<{ bank_txn_ref: string; credit_date: string; bank_amount_kobo: number; amount_kobo: number; payer: string; statement_line: string }>
export type Acknowledged = Readonly<{ shared: string[]; sharedReason: string; similar: string[]; similarReason: string; manualReason: string }>

const order = (id: string, version: number): Readonly<{ order_id: string; expected_version: number }> => ({ order_id: id, expected_version: version })

export const orderActs = {
  record: (id: string, version: number, invoice: string, credits: Credit[], decision: string | null, adjustment: string, a: Acknowledged, message: string, note: string, checked: boolean): Act => (db) =>
    call(db, actedSchema, 'record_payment', { ...order(id, version), invoice_id: invoice, credits, decision, adjustment_reason: adjustment, shared_with: a.shared, shared_reason: a.sharedReason, similar_to: a.similar, similar_reason: a.similarReason, manual_reason: a.manualReason, customer_message: message, internal_note: note, bank_checked: checked }),
  flag: (id: string, version: number, category: string, message: string, note: string): Act => (db) => call(db, actedSchema, 'flag_payment', { ...order(id, version), reason_category: category, customer_message: message, internal_note: note }),
  goAhead: (id: string, version: number, reason: string, message: string): Act => (db) => call(db, actedSchema, 'go_ahead_short', { ...order(id, version), reason, customer_message: message }),
  correct: (credit: string, version: number, details: Credit, a: Acknowledged, reason: string, checked: boolean, message: string | null): Act => (db) =>
    call(db, actedSchema, 'correct_payment', { credit_id: credit, expected_version: version, details, shared_with: a.shared, shared_reason: a.sharedReason, similar_to: a.similar, similar_reason: a.similarReason, manual_reason: a.manualReason, reason, bank_checked: checked, customer_message: message }),
  void: (credit: string, version: number, reason: string, message: string): Act => (db) => call(db, actedSchema, 'void_payment', { credit_id: credit, expected_version: version, reason, customer_message: message }),
  cancel: (id: string, version: number, reason: string, message: string): Act => (db) => call(db, actedSchema, 'cancel_order', { ...order(id, version), reason, customer_message: message }),
  reopen: (id: string, version: number, reason: string, message: string): Act => (db) => call(db, actedSchema, 'reopen_order', { ...order(id, version), reason, customer_message: message }),
  revise: (id: string, version: number, reason: string, message: string): Act => (db) => call(db, actedSchema, 'issue_revised_invoice', { ...order(id, version), reason, customer_message: message }),
  canPay: (id: string, version: number): Act => (db) => call(db, actedSchema, 'notify_can_pay', order(id, version)),
  refund: (id: string, version: number, amount: number, date: string, note: string, close: boolean, reason: string, message: string): Act => (db) =>
    call(db, actedSchema, 'record_refund', { ...order(id, version), amount_kobo: amount, refund_date: date, note, close, reason, customer_message: message }),
  schedule: (id: string, version: number, date: string, note: string): Act => (db) => call(db, actedSchema, 'schedule_delivery', { ...order(id, version), date, customer_note: note }),
  reschedule: (id: string, version: number, date: string, message: string, reason: string): Act => (db) => call(db, actedSchema, 'reschedule_delivery', { ...order(id, version), date, customer_note: message, reason }),
  complete: (id: string, version: number, date: string, receivedBy: string, note: string): Act => (db) => call(db, actedSchema, 'complete_order', { ...order(id, version), delivered_on: date, received_by: receivedBy, internal_note: note }),
  undo: (id: string, version: number, message: string, reason: string): Act => (db) => call(db, actedSchema, 'reopen_delivery', { ...order(id, version), customer_message: message, reason }),
  note: (noteId: string, id: string, note: string): Act => async (db): Promise<Acted> => {
    await call(db, z.boolean(), 'add_staff_note', { note_id: noteId, order_id: id, note })
    return { result: 'done' }
  },
}
