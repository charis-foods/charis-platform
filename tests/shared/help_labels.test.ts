import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { startingAnswers } from './fixtures/help_answers'

const root = fileURLToPath(new URL('../../', import.meta.url))

const sourceText = (dir: string): string => readdirSync(join(root, dir)).map((name) => {
  const path = join(dir, name)
  if (statSync(join(root, path)).isDirectory()) return sourceText(path)
  return /\.tsx?$/.test(name) ? readFileSync(join(root, path), 'utf8') : ''
}).join('\n')

const helpBox = sourceText('packages/shared/lib/help')
const screens = { staff: `${sourceText('apps/admin/src')}\n${helpBox}`, distributors: `${sourceText('apps/portal/src')}\n${helpBox}` }

const labels: Readonly<Record<string, readonly string[]>> = {
  'staff-1': ["+ Add outlet", "This shop buys from Charis", "How it is billed", "Add it as a branch of a supermarket that already buys from Charis", "Supermarket it belongs to", "It is a new supermarket and pays its own invoices", "Name on invoices", "Billing contact", "Billing phone", "Billing address", "Billing state"],
  'staff-2': ["This shop buys from Charis", "Add it as a branch of a supermarket that already buys from Charis", "Supermarket it belongs to"],
  'staff-3': ["Shops billed here", "Head office pays", "Buys from Charis", "Open its orders and statement"],
  'staff-4': ["Buys from Charis", "Stop buying from Charis", "Yes, stop", "Close account", "Hide from website"],
  'staff-5': ["Earns on orders", "Change link", "Yes, change it", "Linked distributor account"],
  'staff-6': ["+ Add outlet", "Business name", "Outlet type", "Street address", "Branch label", "Save and publish", "Save draft", "Hide from website"],
  'staff-7': ["Possible match", "Internal note", "Approve distributor", "Yes, approve", "Message when declining (the applicant will see this)", "Decline application", "Yes, decline"],
  'staff-8': ["Payments awaiting review", "Record payment", "Bank reference", "Credit date", "Whole credit on the statement", "Amount for this invoice", "I have checked this credit in Charis's bank account", "No bank reference? Reconcile by hand"],
  'staff-9': ["What should happen?", "Create a new invoice", "Wait for the balance", "The customer is due a refund", "Flag a problem", "What is wrong?", "Message to distributor", "Flag as needing attention", "Yes, flag it", "Record a refund"],
  'staff-10': ["Confirmed, to schedule", "Earliest allowed delivery date", "Approve for delivery", "Ready for delivery", "Save new date", "Yes, change the date", "Set delivery date", "Set date"],
  'staff-11': ["+ New order", "Product and size", "+ Add product", "Supermarket's order number (LPO)", "Delivery charge", "Distributor carries", "Save and issue invoice", "Yes, issue the invoice"],
  'staff-12': ["Distributor payouts", "Payable now"],
  'staff-13': ["Distributor payouts", "Payout account", "Shares due", "Date paid", "Bank reference", "Number you called", "Record payout", "Yes, record it"],
  'staff-14': ["Bank credits", "Why void it?"],
  'staff-15': ["Website answers", "Add answer", "Questions with no answer", "Write an answer", "Main question", "Other ways people ask", "Show as a suggested question"],
  'staff-16': ["New post", "Choose picture", "Describe the cover picture", "Short summary", "My blog profile", "Save draft", "Take down"],
  'staff-17': ["Business records", "+ Record", "What is it?", "Date paid", "Paid to", "How was it paid?", "Save entry", "This is a different payment"],
  'staff-18': ["Help answers", "Questions for the team", "Send reply", "Also save as a Help answer", "Your questions"],
  'distributors-1': ["Add to cart", "Deliver to", "Change address", "Place order"],
  'distributors-2': ["View invoice and pay", "How to pay", "Amount to pay", "I have paid", "Amount you paid", "Date of payment", "Payer name", "Submit payment"],
  'distributors-3': ["How to pay"],
  'distributors-4': ["Payment under review", "Payment confirmed"],
  'distributors-5': ["Charis needs another receipt", "We can't find your payment", "Send corrected receipt", "Send another receipt", "Amount you paid", "Date of payment", "Payer name", "Submit payment"],
  'distributors-6': ["My supermarkets", "Waiting for the supermarket", "Due to you", "Paid to you"],
  'distributors-7': ["Due to you", "My supermarkets"],
  'distributors-8': ["Payout account", "Change payout account", "Save payout account", "Account name", "Account number", "Yes, save"],
  'distributors-9': ["Phone number", "Business details", "Save changes", "New email", "Change email"],
}

describe('every on-screen label a starting Help answer names is still on screen', () => {
  it('has a label list for every starting answer', () => {
    expect(Object.keys(labels).toSorted()).toEqual(startingAnswers.map((a) => a.id).toSorted())
  })

  it.each(startingAnswers.map((a) => [a.id, a] as const))('%s', (_, a) => {
    const named = labels[a.id] ?? []
    expect(named.length).toBeGreaterThan(0)
    expect(named.filter((label) => !`${a.question}\n${a.answer}`.includes(label))).toEqual([])
    expect(named.filter((label) => !screens[a.audience].includes(label))).toEqual([])
  })
})
