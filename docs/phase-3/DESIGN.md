# Supermarket Orders and Distributor Earnings (Phase 3): Screen Design

**Draft v7** | 5 December 2026 (v7: the sixth review of PR #26; v6: the fifth review of PR #26; v5: the fourth review of PR #26 and three more owner answers; v4: the third review of PR #26 and the owner's two further answers that day; v3: the second review of PR #26 and the owner's answers of 5 December; v2: the first review and the answers of 4 December)
**Read with:** `docs/phase-3/PRD.md` (requirements), `docs/DESIGN.md` (verified fonts, colours, components: use only those values), `docs/phase-2/DESIGN.md` (the outlet form that branches reuse)

This describes each screen for Phase 3: the new **Supermarkets** section in the staff admin, and the new **My supermarkets** and **Payouts** pages in the distributor portal. Clickable mockups: https://claude.ai/artifact/6wCSFywfQk2ANGhgonDL6F (two pages: Staff admin and Distributor portal). A snapshot is saved in `docs/phase-3/mockups/`.

Example figures in this document and the mockups (prices, quantities, delivery charges) are made up. The shop names are from Where To Buy.

---

## 1. Look and shared parts

- **Staff admin** keeps the Phase 1 look exactly as docs/DESIGN.md §8 sets it: yellow "CHARIS STAFF AREA" strip, brown bar, `--surface-alt` page, white panels with 1px `--border`, radius 40px, 24px padding and no shadow, dense tables, field text 16px, Nunito throughout. The mockups' grey `#F1F1EF`, 15px panels and 15px fields are not used.
- **Portal** keeps the Phase 1 portal look: white and cream pages, roomy cards (`--radius-xl`, `--shadow-card`), one clear next step per screen.
- **Money** uses the shared formatter (`Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`, CLAUDE.md), right-aligned in tables, with tabular figures (`font-variant-numeric: tabular-nums`). Figures in this document leave out the kobo for reading.
- **Status badges.** Every badge uses one of the styles in docs/DESIGN.md "Status styles" (background, text, border and icon from that table); no other style is used, and the cream-and-clock "Payment under review" style is **not** used for supermarket money, so it keeps meaning only a distributor receipt under review. Two badges sit side by side on every supermarket order:

| Delivery | docs/DESIGN.md style |
|---|---|
| Invoiced | Awaiting payment |
| Delivery date set (with the date) | Ready for delivery |
| Delivery date passed (beside it) | Overdue |
| Delivered | Delivered / Done |
| Cancelled | Cancelled |

| Payment | docs/DESIGN.md style |
|---|---|
| Unpaid | Awaiting payment |
| Part paid ("Part paid · ₦142,000 to pay") | Awaiting payment |
| Paid (also overpaid) | Payment confirmed |
| Written off | Payment needs attention, word "Written off" |
| Cancelled | none (the delivery badge says it) |

"Charis owes ₦X" is not a badge: as docs/DESIGN.md says, balances are text. It is bold `--text-strong` text in the Money panel of the order and the account.

| Distributor share (admin words) | docs/DESIGN.md style |
|---|---|
| Pending | Awaiting payment |
| Due | Payment confirmed, word "Due" |
| Paid out | Delivered / Done, word "Paid out" |
| Adjusted (below zero) | Payment needs attention: "Adjusted · −₦4,000 next payout" |
| Due again after a payout (above zero) | Payment confirmed: "Due · +₦2,000" |
| Nothing (cancelled or ₦0) | Awaiting payment, word "No share" |
| Forfeited | Awaiting payment style, with the word "Forfeited" and the cause (never the Cancelled style, so it is not read as a cancelled order), with the cause: "Forfeited (account closed)", "Forfeited (branch unlinked)" or "Forfeited (debt written off)" |

All colours are tokens from docs/DESIGN.md; no new values. docs/DESIGN.md's rule that "Part paid" and "Paid" never appear on screen is about distributor invoices; supermarket orders use these words on screen because supermarkets pay after delivery and there is no receipt review.

- **Confirmations** (approved by the owner on 5 Dec 2026, so docs/DESIGN.md's confirmation row gains these). Phase 3 extends the list of actions that use the docs/DESIGN.md in-place, two-step confirmation (not a dialog): issue a changed invoice, re-price, issue an updated copy, cancel, mark delivered, record or void a return, remove a payment, refund, apply credit, write off or undo a write-off, record or void a payout, record a recovery, trust a new phone, restore shares, change a delivery charge or a branch's distributor, remove a branch, undo a delivery, reopen an order, correct or void a payment, void a refund, a credit move or a recovery, change an order's distributor or branch, correct payout details, mark an exception reviewed, close or reopen an account, set or change a delivery date. docs/ARCHITECTURE.md §4.2's list of actions with lasting effect gains the same list. Forms that collect several fields first (mark delivered, record payment, record return, record payout, change order) open as a panel on the page, and their final button then shows the in-place confirmation. Recording an exact payment follows Phase 1: guarded by empty fields and the bank or cheque tick, with no extra confirmation. Where this document says "dialog", read this panel.
- **Phone width.** Every admin and portal screen works at 375px with no sideways scrolling, as docs/DESIGN.md requires; tables become cards at ≤649px. At phone width every form panel (new order, mark delivered, record payment, record payout, account form) is one column: fields full width, money summary above the final button, ticks full width with their whole sentence, and the final button full width.
- **Panels.** Where this document says "yellow-tint panel", use the docs/DESIGN.md waiting panel (`--charis-cream`, 1px `--charis-gold` border); no other panel style is added.

- **Reasons.** Short delivery, return and re-price have two fields: "Reason (staff only)" and "Reason shown to the distributor if this reduces their share" (filled with a plain suggestion such as "Return of 1 carton, Oats Cereal Mix"). Other reasons are staff only.
- Stale save: "Changed by … at …, reload" with the typed values listed, as in Phase 1 and 2.

## 2. Staff admin

Add **Supermarkets** to the main links in the brown bar after **Outlets** (docs/DESIGN.md §8), opening a section with its own links: **Orders**, **Accounts**, **Who owes us** and **Distributor payouts** (on phones they sit above the page, as the Settings section links do). The admin home gains: the figures **Owed by supermarkets** (delivered, unpaid), **Owed to distributors (due)** and **To deliver this week**; and the queue tiles listed in ARCHITECTURE §11 (one list, with the tile names there), each in the docs/DESIGN.md queue style with its count, the age of the oldest item and a link.

### 2.1 Orders (`/supermarkets/orders`)

```
Supermarket orders                                         [ + New order ]
[To deliver 4] [Delivered, not paid 7] [Complete] [Written off] [Cancelled] [All]

[Search account, branch, invoice…]  [State ▾]  [Distributor ▾]  [Date ▾]

┌───────────────┬────────────────────────────┬────────────┬───────────────┬───────────────┬──────────┐
│ Invoice       │ Account · branch           │ Delivery   │ Payment       │ Invoice total │ Share    │
├───────────────┼────────────────────────────┼────────────┼───────────────┼───────────────┼──────────┤
│ CHR-INV-00456 │ Wide Choice Supermarket    │ Delivered  │ Part paid     │ ₦342,000      │ ₦47,000  │
│               │ Ada-George Road · Ade Foods│ 2 Dec      │ ₦142,000 to pay│              │ Pending  │
└───────────────┴────────────────────────────┴────────────┴───────────────┴───────────────┴──────────┘
```

- Tabs show counts. "To deliver" is sorted by delivery date, then orders with no date, and shows each branch's street address and phone (a column on desktop, lines on the phone card). "Delivered, not paid" is sorted by delivery date, oldest first, with "23 days" under the date.
- The share column is empty for a branch with no distributor.
- Phone (≤649px): rows become cards with the two badges on top, then the account and branch, the amounts, and the next action as a button.

### 2.2 New order (`/supermarkets/orders/new`)

Two columns on desktop: **form** (about 60%) and a sticky **summary** (right). On phone the summary sits at the bottom above the save button.

Form panels:

1. **Who** — Account (searchable select: name or `CHR-S-` reference), then Branch (that account's branches, with town). Under the branch, one line: "Earns on orders: **Ade Foods Ventures** (CHR-D-00123)" or "No distributor. Charis keeps all the margin and carries the whole delivery charge." If the branch's distributor is closed: "Ade Foods Ventures's account is closed, so this order earns no share. Link another distributor or none on the account page." A branch whose outlet has no street address or phone cannot be chosen, with the reason.
2. **Products** — one row per line: Product and size (select, only variants with a supermarket price), Quantity (whole number, at least 1), Price (read only, from the price list, with "Supermarket price list" under it), Line total. "+ Add product". A line with no supermarket price can't be chosen; the select says "(no supermarket price)".
3. **Delivery charge** — "Delivery charge (Charis's cost, not on the invoice)" in naira. For a linked branch, "Distributor carries" with the suggested half filled in, and a hint showing the limit: "Up to ₦10,000 (the charge) and no more than their margin, ₦60,000."

Summary panel:

```
Invoice to Wide Choice Supermarket (head office)
Deliver to Ada-George Road, Port Harcourt

Goods                            ₦390,000
Invoice total                    ₦390,000
─────────────────────────────────────────
Distributor margin                ₦60,000
Their part of delivery            −₦5,000
Distributor share                 ₦55,000   (Ade Foods Ventures)
Charis carries of delivery         ₦5,000

[  Save and issue invoice  ●]   (pill CTA)
```

- Everything recalculates as staff type. The figures are a preview; the database works them out again on save (PRD §10).
- Save opens the confirmation, then goes to the order page with "Invoice CHR-INV-00456 issued."

### 2.3 Order page (`/supermarkets/orders/:id`)

Header: invoice number (h1), the two badges, account and branch (links), "Entered 1 Dec by Ada O.".

**Next step bar** under the header: one pill CTA for the most likely next action, other actions as outlined buttons.

| Delivery status | Main action | Other actions |
|---|---|---|
| Invoiced | Set delivery date | Change order, Re-price, Record payment, Cancel |
| Delivery date set | Mark delivered | Change date, Change order, Re-price, Record payment, Cancel |
| Delivered, not paid | Record payment | Record return, Undo delivery, Re-price, Issue updated copy |
| Complete | — | Record return, Issue updated copy, Re-price; if Charis owes credit: Refund credit, Apply credit to another order |
| Delivered, not paid (any age) | — | also **Write off debt** (reason; "Ade Foods Ventures will not be paid on this order.") |
| Written off | — | Undo write-off |
| Cancelled | — | Reopen (if nothing was delivered) |

Change order and Cancel are not offered once any of the order's share has been paid out; the panel says why. Re-price and Change delivery charge stay available; after a payout the dialog says "A lower share comes off Ade Foods Ventures's next payout; a higher one is paid once the supermarket pays the new total."

Panels below (two columns on desktop, one on phone):

- **Lines** — product, ordered, delivered, price, line total; replaced lines struck through only in the invoice history.
- **Money** — Invoice total (current version), Received, Refunded, Credit moved, Balance, written as "Wide Choice owes ₦142,000" or "Charis owes Wide Choice ₦8,000 (credit). Refund it, or apply it to another order." Payments, refunds and credit moves listed under it: date, method, reference, amount, who recorded it, with Correct or Remove.
- **Invoice** — current version with "Download PDF" and "Issue updated copy", and "Earlier versions (2)" opening a list with reasons, each marked Replaced and not downloadable. When Charis's bank account changed and money is owed, Download is replaced by "Issue an updated copy before sending: the bank account on this one is no longer used."
- **Delivery** — date set (and earlier dates with reasons), delivered on, received by.
- **Distributor share** — distributor (link to their admin page), margin, their part of the delivery charge with "Change", share, status badge, and the payout it was in. For no distributor: "No distributor on this order."
- **Delivery charge** — shown on every order, linked or not: "Delivery charge (Charis's cost, not on the invoice) ₦10,000", and for a linked order "Distributor carries ₦5,000", with **Change delivery charge**: a panel with the charge, the part (linked orders only, "Up to ₦10,000 and no more than their margin"), the reasons and the in-place confirmation.
- **History** — the shared Timeline component.

Dialogs:

- **Set or change delivery date** — date picker from today; reason required when changing.
- **Mark delivered** — Delivered on (not in the future), Received by, then a table of lines with "Ordered" and an editable "Delivered" (filled with the ordered quantity). When any is lower, a waiting panel: "The invoice will change from ₦390,000 to ₦342,000. The distributor's share will change from ₦55,000 to ₦47,000." Two reasons are then required: the staff reason, and "Reason the distributor sees" (shown in their portal).
- **Record payment** — a line at the top (not offered on a cancelled order; money that arrives for one is refunded with "Received after cancelling"): "Record a payment only once the money has arrived. A cheque once it has cleared." For a cheque, the drawer bank and the cheque number (required; the same cheque already recorded shows the other order) and a required tick "This cheque has cleared". For a transfer with no reference: "No reference on the bank line" opens Payer's name, Statement line and Reason, as in Phase 1. Method (Bank transfer, Cash, Cheque as three large radio cards), Date, Amount (starts empty), Bank reference (transfer only), "Amount on the bank statement" (transfer only, shown when it differs from the amount), "This transfer also paid another order" (opens a search of orders, distributor or supermarket, and a reason), "I checked the bank and this money has arrived" tick (transfer only), Note. A reference already used shows the other order and asks for the "also paid" choice. Below the amount, live: "After this: Paid" or "After this: ₦42,000 still to pay". When it makes the order paid: "Ade Foods Ventures's share of ₦47,000 becomes due."
- **Record return** — line, quantity (no more than delivered less returned), reason and distributor reason. Shows the new invoice total and share. If the share was already paid out: "₦4,000 will be taken off Ade Foods Ventures's next payout."
- **Void return** — beside each recorded return in the Lines panel and the history: reason, in-place confirmation. Shows the new invoice total and share.
- **Re-price** — "Copy today's prices onto this order", a table of old and new prices per line, the new total and share, reasons.
- **Apply credit** — choose another unpaid order of the same account, amount (up to the credit and what that order owes), reason.
- **Change order** (before delivery) — the same line editor as New order, plus the branch (another branch of the same account, before any payout), with a reason. If the price list changed since the screen opened, saving says "Prices changed since this screen opened. Reload" and keeps what was typed (also on New order). Each line has **Remove** (the line is taken off). Lines already on the order show "Price on this order" (their copied price); a newly added line shows the current list price with "Supermarket price list".
- **Cancel** — reason. If money was received (paid in advance), it says "₦X received will be refunded" and asks for the refund date, a note and the required tick "I have sent this money back"; the cancel and the refund are recorded together. Credit applied from another order is not refunded: "₦8,000 of credit goes back to SPM-0012". The order then shows its ₦0 version, which can be downloaded ("Cancelled. Nothing is owed. Do not pay the earlier invoice.") so staff can send it; no payment can be recorded, only **Money arrived after cancelling**: amount, date, reference (or cheque bank and number), the bank tick, the refund date and note, and the tick "I have sent this money back".
- **Refund credit** — amount (at most the credit, filled with it), refund date (not in the future), note, reason, and the required tick "I have sent this money back", with the in-place confirmation.

### 2.4 Accounts (`/supermarkets/accounts`, `/supermarkets/accounts/:id`)

List: Name and reference, Billing ("Head office pays · 2 branches" or "Branch pays"), Town and state, Owes, Last order, Active or Closed. "+ New account".

Account page:

- Header: name (h1), reference `CHR-S-00012` with copy button, billing badge, "Owes ₦142,000".
- **Details** panel: billing contact, phone, email, billing address and state, internal note (lock icon, "staff only"), Edit.
- **Branches** table: branch (outlet name and branch label, linking to its outlet), town, "On Where To Buy: Published / Draft / Hidden", **Earns on orders** (distributor name, "None", or "{name}: account closed, link another") with "Change", orders, owed. A note under the table: "This is separate from the outlet's Linked distributor account in Outlets." "+ Add branch" opens a panel: "Pick a shop already in Outlets" (search) or "Create a new outlet" (opens the Phase 2 outlet form, then returns). Each branch row also has **Remove branch**, offered only when the branch has no open orders (otherwise it says "Finish or cancel its 2 open orders first"); the in-place confirmation says "The shop stays in Outlets and on Where To Buy, with its own Linked distributor account unchanged." Each past unlink of the branch is listed with its own **Restore shares** ("Unlinked from Ade Foods Ventures on 3 Dec: restore the 3 shares, ₦41,000, it forfeited", reason required).
- Changing a branch's distributor opens a dialog: pick an approved distributor or None, reason, and "New orders earn for the distributor you choose. Ade Foods Ventures's 3 unpaid shares on this branch, ₦41,000, are forfeited to Charis. Shares already paid out are not affected."
- **Statement** tab: date, what (Invoice CHR-INV-00456 v1, v2 change, Cancelled (₦0 version), Payment, Refund, Credit applied, Written off), branch, charge, payment, running balance. Every invoice is on it from when it is issued. Filter by date range. Opening line "Balance brought forward" when filtered. The header shows three labelled figures: "Delivered, unpaid ₦Y" (what Who owes us counts), "Charis owes ₦Z (credit)" and "Balance ₦X" (the statement's closing balance, including invoices not yet delivered).
- **Orders** tab: the order list filtered to this account.

New or edit account (a page, not a dialog): Business name, Billing (two radio cards: "Each branch pays for itself" / "Head office pays for all its branches"), Billing contact, Phone, Email (optional), Billing address, State (select of Nigerian states, used by the state filters), Internal note. Duplicate warning as in Phase 2.

### 2.5 Who owes us (`/supermarkets/owed`)

```
Who owes us                              Total owed by supermarkets ₦628,000
[State ▾] [Distributor ▾]

┌───────────────────────────┬───────────┬──────────────┬───────────────────────┐
│ Account                   │ Owes      │ Unpaid       │ Oldest unpaid delivery│
├───────────────────────────┼───────────┼──────────────┼───────────────────────┤
│ Kitchen World             │ ₦486,000  │ 3 invoices   │ 4 Nov · 30 days       │
│ Wide Choice Supermarket   │ ₦142,000  │ 1 invoice    │ 2 Dec · 2 days        │
└───────────────────────────┴───────────┴──────────────┴───────────────────────┘
```

Sorted by oldest unpaid delivery. No colours for age, no overdue words (PRD §6.1). Each row expands to its unpaid invoices with "Record payment". The account's phone is shown in the expanded row so staff can call.

### 2.6 Distributor payouts (`/supermarkets/payouts`)

List: distributor, linked branches, Due, Pending, Adjustments, **Payable now** (due less adjustments, never below zero), last payout, and a warning chip "Payout account changed 3 Dec" or "Phone changed 3 Dec" when either changed since the last payout. Closed distributors are not listed; their forfeited shares, and anything they owe Charis ("Owed to Charis ₦X, recover by hand"), show on their admin page.

Payout page (`/supermarkets/payouts/:distributorId`):

- **Payout account** panel (read only): bank, account name, account number in full (staff need it to pay), each with the Phase 1 copy button labelled with what it copies, and "Entered by the distributor on 3 Dec". If it changed since the last payout, a waiting panel: "This account was changed on 3 Dec. The last payout went to GTBank ••••4821. Confirm the new one by phone before paying." If there is none: "Ade Foods Ventures hasn't added a payout account. They add it in the portal under Profile." If staff have already paid, they type the account they paid (bank, name, number) and the button becomes "Record as exception" with a required reason.
- **Shares due** table with a tick per row (all ticked to start): invoice, account and branch, delivered, invoice total, share.
- **Adjustments** table, always included (no tick): invoice, distributor reason ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419"), amount (negative). "Adjustments always come off the next payout."
- Running total: "Payout: ₦28,000 − ₦4,000 = ₦24,000", with a copy button on the amount.
- **Record payout** panel: date, method (bank transfer), reference, and the required tick naming the trusted number: "I phoned Ade Foods Ventures on 0803 123 4567 and confirmed this account." If the portal phone differs from the trusted number, a waiting panel above it: "Their phone was changed on 3 Dec to 0812 555 0000. Call the trusted number, 0803 123 4567, not the new one. If they really have a new phone, check it another way and use Trust new number." **Trust new number** opens a panel: the new number, how it was checked (radio: called the trusted number, in person, by video), a reason; "We'll email them that Charis will now call this number." A required **Number you called** field sits before the tick, always empty to start (never pre-filled); the tick reads "I phoned Ade Foods Ventures on {that number} and confirmed this account". If staff did not phone, or there is no saved payout account (then they type the account they paid), or a line is more than owed, the button becomes "Record as exception" with a required reason.
- The tick names the trusted number, never "the number on file" (the mockup's wording is replaced). Staff type or confirm the number they called; it is stored with the payout.
- Recording happens after paying: the panel says "Pay from the bank first, then record exactly what you sent." If the account changed after the call, the record still saves, marked "Account changed after the call". Pill CTA **Record payout of ₦24,000**. Above the record panel: "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000. Check the bank before sending again."
- Below: earlier payouts, each with **Void**: reason and a required tick "The money did not go out from the bank", with the line "If the money did go out, do not void. Anything overpaid shows as owed to Charis; record it when it comes back." Payouts recorded as exceptions show their reason with a Payment needs attention badge.
- **Recording a payout already sent when the rules are no longer met** (the distributor was closed meanwhile, there is no trusted number, or the number called was not the trusted one): the record button becomes "Record as exception" and asks for a reason; the payout is flagged for the owner (admin home queue). A closed distributor is not in the payouts list, so a payout already sent to one is recorded from their admin page (Supermarkets tab, **Record a payout already sent**), always as an exception. Exceptions are listed on the admin home until an admin opens one and presses **Mark reviewed** (with a note).
- **No trusted number yet** (distributors approved before this phase): a waiting panel instead of the phone tick: "Charis hasn't confirmed a number for Ade Foods Ventures yet. Check their number another way and use Trust number before paying." If staff have already paid, they still type the number they called; the button becomes "Record as exception" with a required reason.
- **Amount sent differs** — line amounts can be changed so the total matches what the bank sent; a total above what is owed becomes "Record as exception". A recorded payout with the wrong amount has **Replace payout** (the corrected lines, a reason, the in-place confirmation).
- **Weekly check** — on the Payouts page, "Record this week's check": matched count and a note of any bank debit with no payout; the admin home tile shows it overdue after 7 days.

### 2.7 Settings: prices

The Phase 1 price table gains a **Supermarket price** column beside **Distributor price**, and a **Margin** column (supermarket − distributor) for reading. A row where the margin is zero or less shows a warning icon and "Distributors earn nothing on this product."

### 2.8 Distributor admin page

The Phase 1 distributor page gains a **Supermarkets** tab: linked branches, shares by status, payouts, and the payout account (read only, with when it was last changed).

The Supermarkets tab also shows **Owed to Charis ₦X** whenever the distributor owes money that no later payout can take off, closed or not, with **Record money paid back** (amount, date, method, reference, reason) and the list of recoveries, each removable with a reason. After a reopen it shows **Restore shares** for each close ("Shares forfeited when this account closed on 3 Dec: 4, ₦61,000; and 2 orders entered while it was closed"). The panel lists those 2 orders, each with "Their part of delivery" filled in at half the charge (at most the margin) for staff to confirm or change, and a reason. **Record money paid back** asks which orders it settles (pre-filled from what each owes) and refuses more than an order owes.

## 3. Distributor portal

Add **My supermarkets** and **Payouts** to the portal nav for approved distributors with at least one linked branch or share (PRD AC-37.1). The payout account card lives on the Profile page only.

### 3.1 My supermarkets (`/supermarkets`)

```
My supermarkets
Shops Charis supplies through you, and what you earn

┌ Waiting for the supermarket ┐ ┌──── Due to you ────┐ ┌──── Paid to you ────┐
│ ₦89,000                 │ │ ₦28,000            │ │ ₦310,000            │
│ 4 orders                │ │ 2 orders           │ │ 6 payouts           │
└─────────────────────────┘ └────────────────────┘ └─────────────────────┘
Charis pays your share once the supermarket has paid its invoice in full.

Your shops
[Wide Choice Supermarket · Ada-George Road · Port Harcourt · 4 orders] …

Orders
┌───────────────┬──────────────────────────┬────────────┬───────────┬──────────┬──────────┬────────────┐
│ Invoice       │ Shop                     │ Delivered  │ Payment   │ Margin   │ Delivery │ Your share │
│ CHR-INV-00456 │ Wide Choice, Ada-George  │ 2 Dec      │ Part paid │ ₦52,000  │ −₦5,000  │ ₦47,000    │
│               │                          │            │           │          │          │ Waiting    │
└───────────────┴──────────────────────────┴────────────┴───────────┴──────────┴──────────┴────────────┘
```

- The three totals are cards in the portal style; on phone they stack. The "Due to you" card shows what the next payout will be after adjustments: "You'll receive ₦24,000 next payout" with "₦28,000 due, less ₦4,000 adjustment" under it.
- The "Your part of delivery" figure is shown as at most the margin; when the part entered was larger, the row says "limited to your margin" and the share is ₦0.
- Share status words in the portal are plainer than in the admin (the portal words below; **No share** for a cancelled or ₦0 order; **Due to you again: +₦2,000** when a share grew after a payout): **Waiting for the supermarket to pay** (pending), **Due to you** (due), **Paid on 6 Dec** (paid out), **Adjusted: −₦4,000 off your next payout** (adjusted, on the order it came from, with the distributor reason), **Not paid: your account was closed**, **Not paid: this shop is no longer linked to you** or **Not paid: the supermarket did not pay** (forfeited, by cause).
- When a distributor owes Charis money (`my_owed_to_charis`), My supermarkets shows a waiting panel: "You owe Charis ₦4,000" with the orders and reasons; it adds "This comes off your next payout" only while something is due, otherwise "Charis will contact you about paying it back". Money paid back is listed under Payouts.
- When something is due and no payout account is saved, a waiting panel on My supermarkets and Payouts: "Add your payout account under Profile so Charis can pay you." with a link.
- The invoice total is shown on the order's expanded row with the payment status (PRD AC-37.2). No supermarket phone, email, payment references or internal notes (AC-37.3).
- A shop filter (chips) narrows the orders.
- Empty state: "No orders yet. Charis will show orders here when it delivers to a shop linked to you."

### 3.2 Payouts (`/supermarkets/payouts`)

A list of payout cards: date, amount, reference, account ("GTBank ••••4821"), and a "What this covered" disclosure listing the orders and any adjustments with their reasons ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419: −₦4,000").

### 3.3 Profile: payout account

A new card on the Profile page:

- Bank (select of Nigerian banks), Account name, Account number (10 digits, numeric keyboard on phone).
- Help text: "Charis pays your earnings into this account. Before paying, Charis phones you on the number you gave when you joined (or the one you've confirmed with Charis since) to check it."
- Saving first asks the distributor to sign in again (password or Google); what they typed is kept through the sign-in, including a Google redirect. Then a confirmation repeats the details. If the sign-in is more than 10 minutes old by the time they confirm: "Sign in again to save this. What you typed is kept." Afterwards: "Payout account saved. We've emailed you to confirm the change." Changing the phone on the Profile page asks them to sign in again in the same way.
- Shows "Last changed 3 Dec 2026".
- After a **phone change** on the Profile page: "Charis will keep calling your previous number until our team has checked this new one. We'll email you when it's confirmed." While that is unconfirmed and something is due, My supermarkets shows the same line in a waiting panel.

## 4. Accessibility checklist for this phase

- Every amount that changes as staff type is in an `aria-live="polite"` region (summary panel, payment "After this" line).
- Badges are text plus colour, never colour alone.
- Tables have header cells and captions; on phone they become cards with the same labels.
- The phone-confirmation tick is a real checkbox with the full sentence as its label.
- Radio cards (billing, payment method) are real radio inputs with visible focus.
- No white text on yellow; amounts and statuses at least `--text-body`.

## 5. Mockups

On the canvas linked at the top, saved in `docs/phase-3/mockups/` (the README there lists each file). The mockups were drawn before v2 of this document: where they differ (colours, the adjustment tick, the payout account on the Payouts page, the phone warning, the record-payment fields, labels), this document wins. The account form, prices column and distributor admin tab are drawn too.

| Screen | Canvas page |
|---|---|
| Supermarket orders list (interactive tabs) | Staff admin |
| Supermarket accounts list | Staff admin |
| Distributor payouts list | Staff admin |
| New order with live summary (interactive) | Staff admin |
| Order page with mark delivered and record payment (interactive) | Staff admin |
| Account page: branches and statement | Staff admin |
| Who owes us | Staff admin |
| Distributor payout with phone confirmation (interactive) | Staff admin |
| Order page on a phone | Staff admin |
| My supermarkets (desktop, shop filter interactive) | Distributor portal |
| Payouts and payout account (interactive) | Distributor portal |
| My supermarkets on a phone | Distributor portal |
| Account form, prices column, distributor admin tab | Staff admin |

Not drawn, following the patterns above: the admin home queue tiles, Write off debt, Trust new number, Restore forfeited shares (on the distributor admin page: "Shares forfeited when this account closed on 3 Dec: 4, ₦61,000" with Restore, reason required) and the close dialog's forfeit preview ("Closing forfeits 4 unpaid shares, ₦61,000. They stay Charis's unless restored.").
