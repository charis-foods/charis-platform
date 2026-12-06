import { noConnection } from '@charis/shared/auth/messages'
import { lagosTime, shortDate } from '@charis/shared/lib/dates'
import { money } from '@charis/shared/lib/money'
import type { Kind, Method, Reply } from './data'

const monthFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' })
export const monthWords = (month: string): string => monthFormat.format(new Date(`${month.slice(0, 7)}-01T00:00:00Z`))

export const kindWords: Readonly<Record<Kind, string>> = {
  expense: 'Expense', salary: 'Salary', loan_repayment: 'Loan repayment', loan_received: 'Loan received', other_income: 'Other income', owner_in: 'Owner money in', owner_out: 'Owner money out',
}
export const methodWords: Readonly<Record<Method, string>> = { cash: 'Cash', transfer: 'Transfer', pos: 'POS', cheque: 'Cheque' }

export const what = (e: Readonly<{ kind: Kind; note: string | null; salary_month: string | null }>): string => {
  if (e.note !== null && e.note !== '') return e.note
  if (e.kind === 'salary' && e.salary_month !== null) return `Salary, ${monthWords(e.salary_month)}`
  return kindWords[e.kind]
}

export const limits: Readonly<Record<string, number>> = { reference: 60, note: 500, reason: 500, terms_note: 1000, name: 120, new_payee_name: 120, new_lender_name: 120, role_title: 80, category: 80 }
export const tooLong = (n: number): string => `Keep it to ${String(n)} characters.`
export const sayWhy = 'Say why. A reason is needed.'
export const pickDate = 'Pick a date.'
export const futureDate = 'The date can\'t be after today.'
export const pickMethod = 'Pick how it was paid.'
export const pickCategory = 'Pick a category.'
export const typeAmount = 'Type the amount, above ₦0.00.'
export const typeName = 'Type a name.'
export const otherNote = 'Say what this was. "Other" always needs a note.'
export const typeInterest = 'Type the interest part. Type 0.00 if there is none.'
export const interestAbove = 'The interest part can\'t be more than the amount paid.'
export const waitUploads = 'Wait for the receipts to upload.'
export const fixFiles = 'Remove the file that couldn\'t be added, or choose another.'
export const voidedWords = 'Voided. Record it again to change it or add a receipt.'
export const loanVoidedWords = 'This loan was voided. Pick another loan or record it as an expense.'
export const lenderLocked = 'This loan has repayments, so its lender can\'t change. Void its repayments first.'
export const loanHasRepayments = 'This loan has repayments, so it can\'t be voided. Void its repayments first, then the loan.'
export const sendAgainWords = 'We didn\'t hear back about this one. Send it again to check.'
export const reportError = 'The report couldn\'t load. Try again.'
export const nothingMatches = 'Nothing matches these filters.'

export const lockedWords = (month: string, what: 'entry' | 'loan' | 'new' | 'salary'): string => {
  const name = monthWords(month)
  if (what === 'new') return `${name} is locked. Reopen it on Months to record anything dated in it.`
  if (what === 'salary') return `${name} is locked. Reopen it on Months to record this salary.`
  return `${name} is locked. Reopen it on Months to change this ${what === 'loan' ? 'loan' : 'entry'} or its receipts.`
}

export const staleWords = (reply: Readonly<{ by: string | null; at: string | null }>): string =>
  reply.by !== null && reply.at !== null ? `Changed by ${reply.by} at ${lagosTime(reply.at)}. Reload to see it.` : 'This changed since you opened it. Reload to see it.'

export const resultWords = (n: number, result: 'profit' | 'cash'): string => {
  if (n === 0) return result === 'profit' ? 'Broke even: ₦0.00' : 'In equals out: ₦0.00'
  if (result === 'profit') return `${n > 0 ? 'Profit' : 'Loss'}: ${money(Math.abs(n))}`
  return `${n > 0 ? 'More in than out' : 'More out than in'}: ${money(Math.abs(n))}`
}

export const fileProblemWords = (problem: string, name: string): string => {
  if (problem === 'too_many') return 'Up to 3 files. Remove one to add another.'
  if (problem === 'type_or_size') return `${name} couldn't be added. Use PDF, JPG or PNG, up to 10 MB.`
  if (problem === 'not_uploaded') return `${name} wasn't uploaded. Remove it and choose it again.`
  return `${name} couldn't be added. Remove it and choose it again.`
}

export type Context = Readonly<{ locked: 'entry' | 'loan' | 'new' | 'salary'; voidLoan?: boolean }>

export const replyPanel = (reply: Reply | null, offline: boolean, context: Context): Readonly<{ look: 'error' | 'waiting'; words: string }> | null => {
  if (offline) return { look: 'error', words: `${noConnection} Nothing is shown as saved until it is.` }
  if (reply === null) return null
  switch (reply.result) {
    case 'done':
    case 'possible_duplicate':
    case 'already_paid': return null
    case 'already_recorded': return { look: 'waiting', words: 'This was already saved. Nothing new was added.' }
    case 'invalid': return { look: 'error', words: 'Check the marked fields. Nothing was saved.' }
    case 'stale': return { look: 'waiting', words: staleWords(reply) }
    case 'month_locked': return { look: 'waiting', words: lockedWords(reply.month, context.locked) }
    case 'not_on_sheet': return { look: 'error', words: reply.people.map((p) => `${p.name ?? 'Someone'} isn't on the pay list for this month. Check their started and left months.`).join(' ') }
    case 'loan_below_zero': return { look: 'error', words: `This would take the loan below ₦0.00. Still owed: ${money(reply.owed_kobo)}.` }
    case 'below_repaid': return { look: 'error', words: `The amount can't be less than ${money(reply.repaid_kobo)} already repaid.` }
    case 'payee_off': return { look: 'error', words: `${reply.name} is switched off. Switch it on in Categories and payees, or pick another.` }
    case 'category_off': return { look: 'error', words: `${reply.name} is switched off. Pick another, or switch it on in Categories and payees.` }
    case 'use_loan': return { look: 'waiting', words: 'Change this on the loan.' }
    case 'loan_voided': return { look: 'error', words: loanVoidedWords }
    case 'voided': return { look: 'error', words: voidedWords }
    case 'has_repayments': return { look: 'error', words: context.voidLoan === true ? loanHasRepayments : lenderLocked }
    case 'staff_payee': return { look: 'error', words: 'Staff are managed on Salaries.' }
    case 'duplicate': return { look: 'error', words: 'That name is already there. Nothing was saved.' }
    case 'key_in_use': return { look: 'error', words: 'This was already sent from another window. Reload to see it.' }
  }
}

export const savedWords = (amount: number, whatWords: string, date: string): string => `Saved: ${money(amount)}, ${whatWords}, ${shortDate(date)}.`
export const salaryCount = (n: number): string => (n === 1 ? '1 salary entry' : `${String(n)} salary entries`)
export const salariesSaved = (n: number, total: number): string => `Saved: ${n === 1 ? '1 salary' : `${String(n)} salaries`}, total ${money(total)}.`
