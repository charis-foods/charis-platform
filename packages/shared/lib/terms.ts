export const termsVersion = '2026-12-06'
export const termsNotice = "Version 2026-12-06."

type Clause = Readonly<{ title: string; text: string }>

export const terms: readonly Clause[] = [
  { title: "Who we are.", text: "The portal is run by Charis Foods (foodsfromcharis.com)." },
  { title: "Your account.", text: "Give correct business details, keep your password private, and use one account per business. Charis decides whether to approve an application and may close an account." },
  { title: "Prices and orders.", text: "Prices, minimums and delivery charges are those shown at checkout. An order is placed when an invoice is issued. An issued order cannot be edited." },
  { title: "Paying.", text: "Pay only the account shown on your current invoice in the portal, with your dealer reference and invoice number in the narration. Charis never sends account details by email. A receipt is not proof of payment; an order is paid when Charis confirms the money in its bank." },
  { title: "Delivery.", text: "The delivery date is at least the stated number of calendar days after Charis confirms payment." },
  { title: "Cancelling, refunds and problems.", text: "Before you pay, you can ask Charis to cancel an order you no longer need. If an order you have paid for will not be delivered, Charis cancels it and refunds your payment. If you paid more than the invoice, Charis either issues a new invoice for the amount received or refunds the difference. If you paid less, Charis either issues a new invoice for the amount received or waits for the rest. Refunds are made outside the portal and then recorded in it." },
  { title: "Contact.", text: "+234 703 873 6024 · orders@foodsfromcharis.com" },
]

export const privacy: readonly Clause[] = [
  { title: "What we keep:", text: "your name, business, email, phone, address, orders, invoices, payment details and receipts you upload." },
  { title: "Why:", text: "to approve and run your account, deliver orders, check payments and keep business records." },
  { title: "Who sees it:", text: "Charis staff and the companies that run the portal for us (hosting, database and email), and Google if you sign in with it." },
  { title: "How long:", text: "While your account is open, and after that for as long as the law requires us to keep business records such as orders, invoices and payments. If you ask us to remove your personal details, we remove them except where the law needs us to keep them." },
  { title: "Your rights:", text: "you can ask to see or correct your data, or ask us to remove your personal details. We keep order and payment records, including issued invoices with the name and address on them. Contact orders@foodsfromcharis.com." },
]
