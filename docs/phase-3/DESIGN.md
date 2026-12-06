# Supermarket Orders and Distributor Earnings (Phase 3): Screen Design

**Draft v17** | 6 December 2026 (v17: the supermarket's order number (LPO) on New order, the order page and the Orders list and search; "Download receipt" on the order page once the invoice is paid in full; "Charis TIN (optional)" in Settings, General, owner, 6 December 2026, §2.1, §2.2, §2.3, §2.7; v16: the supermarket money fixes, owner, 6 December 2026: "Record a further payment", the distributor reason only when the order has a distributor, and "I paid a different account"; v15: the portal review fixes, owner, 6 December 2026: the dashboard "Supermarket earnings" card, "Due to you" as the net, with "due, less owed back" under it, the payout account card only for linked distributors and hidden behind "Change payout account" once saved, the shop filter as pill buttons, error states instead of ₦0, and a part-settled void shown plainly, §3; v14: the order page's Invoice section (out-of-date copies, written-off orders, PDF file missing), the Statement tab's columns, balances in words, print and CSV, no staff-only reasons, owner, 6 December 2026; v13: the owner's decisions of 6 December 2026: the Void panel's two choices, "Settle outside the site" for a due share or a held adjustment, "Undo settlement" on the order page, and the portal's "Settled outside the site" words, §2.3, §2.6, §3.1, §3.2; v12: the owner's answer of 6 December 2026: the Void tick is "{name} did not receive this money" with new guidance, and the settle warning says the whole payout is locked; v11: the owner's answers of 6 December 2026: Void again needs a tick, Settled by hand says "This cannot be undone." and blocks voids and corrections with a message beside the action, the typed payout account is kept as it is typed for 1 hour on the device; v10: the owner's follow-up decisions of 5 December 2026: Void with a reason only, a correction with no share points to Void, Settled by hand, voided payouts and the method in the portal, a typed payout account kept through a password reset; v9: the owner's decisions on the build review of PR #27: adjustments can be unticked to record money already sent, payout methods include cash and cheque; v8: simplified with the owner on 5 December 2026, matching PRD v10 and ARCHITECTURE v8; v2–v7 applied six reviews of PR #26)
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

- **Confirmations** (approved by the owner on 5 Dec 2026, so docs/DESIGN.md's confirmation row gains these). Phase 3 uses the docs/DESIGN.md in-place, two-step confirmation (not a dialog) for: issue a changed invoice, issue an updated copy, cancel, mark delivered, undo a delivery, record or void a return, correct or remove a payment, refund, apply credit, void a refund or a credit move, write off or undo a write-off, record, correct or void a payout, trust a new phone, restore shares, change a delivery charge or a branch's distributor, remove a branch, close or reopen an account, set or correct a delivery date. docs/ARCHITECTURE.md §4.2's list of actions with lasting effect gains the same list. Forms that collect several fields first (mark delivered, record payment, record return, record payout, change order) open as a panel on the page, and their final button then shows the in-place confirmation. Recording an exact payment follows Phase 1: guarded by empty fields and the bank or cheque tick, with no extra confirmation. Where this document says "dialog", read this panel.
- **Phone width.** Every admin and portal screen works at 375px with no sideways scrolling, as docs/DESIGN.md requires; tables become cards at ≤649px. At phone width every form panel (new order, mark delivered, record payment, record payout, account form) is one column: fields full width, money summary above the final button, ticks full width with their whole sentence, and the final button full width.
- **Panels.** Where this document says "yellow-tint panel", use the docs/DESIGN.md waiting panel (`--charis-cream`, 1px `--charis-gold` border); no other panel style is added.

- **Reasons.** Short delivery and return have two fields: "Reason (staff only)" and "Reason shown to the distributor if this reduces their share" (filled with a plain suggestion such as "Return of 1 carton, Oats Cereal Mix"). Other reasons are staff only.
- Stale save: "Changed by … at …, reload" with the typed values listed, as in Phase 1 and 2.

## 2. Staff admin

Add **Supermarkets** to the main links in the brown bar after **Outlets** (docs/DESIGN.md §8), opening a section with its own links: **Orders**, **Accounts**, **Who owes us** and **Distributor payouts** (on phones they sit above the page, as the Settings section links do). The admin home gains: the figures **Owed by supermarkets** (delivered, unpaid), **Owed to distributors (due)** and **To deliver this week**; and the queue tiles listed in ARCHITECTURE §11 (one list, with the tile names there), each in the docs/DESIGN.md queue style with its count, the age of the oldest item and a link.

### 2.1 Orders (`/supermarkets/orders`)

```
Supermarket orders                                         [ + New order ]
[To deliver 4] [Delivered, not paid 7] [Complete] [Written off] [Cancelled] [All]

[Search account, branch, invoice, LPO…]  [State ▾]  [Distributor ▾]  [Date ▾]

┌───────────────┬────────────────────────────┬────────────┬───────────────┬───────────────┬──────────┐
│ Invoice       │ Account · branch           │ Delivery   │ Payment       │ Invoice total │ Share    │
├───────────────┼────────────────────────────┼────────────┼───────────────┼───────────────┼──────────┤
│ CHR-INV-00456 │ Wide Choice Supermarket    │ Delivered  │ Part paid     │ ₦342,000      │ ₦47,000  │
│               │ Ada-George Road · Ade Foods│ 2 Dec      │ ₦142,000 to pay│              │ Pending  │
└───────────────┴────────────────────────────┴────────────┴───────────────┴───────────────┴──────────┘
```

- Tabs show counts. "To deliver" is sorted by delivery date, then orders with no date, and shows each branch's street address and phone (a column on desktop, lines on the phone card). "Delivered, not paid" is sorted by delivery date, oldest first, with "23 days" under the date.
- The share column is empty for a branch with no distributor.
- An order with an LPO number shows "LPO {number}" under the invoice number, and the search finds orders by it (owner, 6 December 2026).
- Phone (≤649px): rows become cards with the two badges on top, then the account and branch, the amounts, and the next action as a button.

### 2.2 New order (`/supermarkets/orders/new`)

Two columns on desktop: **form** (about 60%) and a sticky **summary** (right). On phone the summary sits at the bottom above the save button.

Form panels:

1. **Who** — Account (searchable select: name or `CHR-S-` reference), then Branch (that account's branches, with town). Under the branch, one line: "Earns on orders: **Ade Foods Ventures** (CHR-D-00123)" or "No distributor. Charis keeps all the margin and carries the whole delivery charge." If the branch's distributor is closed: "Ade Foods Ventures's account is closed, so this order earns no share. Link another distributor or none on the account page." A branch whose outlet has no street address or phone cannot be chosen, with the reason.
2. **Products** — one row per line: Product and size (select, only variants with a supermarket price), Quantity (whole number, at least 1), Price (read only, from the price list, with "Supermarket price list" under it), Line total. "+ Add product". A line with no supermarket price can't be chosen; the select says "(no supermarket price)".
3. **Supermarket's order number (LPO)** — optional text field, help "Optional. As the supermarket wrote it, up to 60 characters. It prints on the invoice."; more than 60 characters shows "No more than 60 characters." beside the field (owner, 6 December 2026).
4. **Delivery charge** — "Delivery charge (Charis's cost, not on the invoice)" in naira. For a linked branch, "Distributor carries" with the suggested half filled in, and a hint showing the limit: "Up to ₦10,000 (the charge) and no more than their margin, ₦60,000."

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

Header: invoice number (h1), the two badges, account and branch (links), "Entered 1 Dec by Ada O.", and "LPO number: {number}" or "LPO number: None". An **Add LPO number** (or **Change LPO number**) panel, offered unless the order is cancelled or written off, has the same field as New order, the line "The invoice copy already issued does not change. After saving, issue an updated copy below before sending it." and "Save LPO number"; an empty field clears it (owner, 6 December 2026).

**Next step bar** under the header: one pill CTA for the most likely next action, other actions as outlined buttons.

| Delivery status | Main action | Other actions |
|---|---|---|
| Invoiced | Set delivery date | Mark delivered (sets the delivery date to the day delivered; **Decision**, 5 Dec 2026, build review), Change order, Record payment, Cancel |
| Delivery date set | Mark delivered | Correct date, Change order, Record payment, Cancel |
| Delivered, not paid | Record payment | Record return, Undo delivery, Issue updated copy |
| Complete | — | Record return, Issue updated copy, Record a further payment (when the supermarket sends more money; it becomes credit, (owner, 6 December 2026)); if Charis owes credit: Refund credit, Apply credit to another order |
| Delivered, not paid (any age) | — | also **Write off debt** (reason; "Ade Foods Ventures will not be paid on this order.") |
| Written off | — | Undo write-off |
| Cancelled | — | Download the ₦0 "Cancelled" invoice to send |

Change order is not offered once any money is recorded on the order ("Money has been recorded on this order. Put extra goods on a new order."). Cancel is not offered after delivery. Change delivery charge is not offered once the share is paid out.

Panels below (two columns on desktop, one on phone):

- **Lines** — product, ordered, delivered, price, line total; replaced lines struck through only in the invoice history.
- **Money** — Invoice total (current version), Received, Refunded, Credit moved, Balance, written as "Wide Choice owes ₦142,000" or "Charis owes Wide Choice ₦8,000 (credit). Refund it, or apply it to another order." Payments, refunds and credit moves listed under it: date, method, reference, amount, who recorded it, with Correct or Remove.
- **Invoice** — current version with "Download PDF" and "Issue updated copy", and "Earlier versions (2)" opening a list with reasons, each marked Replaced and not downloadable. When Charis's bank account changed and money is owed, Download is replaced by "Issue an updated copy before sending: the bank account on this one is no longer used." When money has been received since the copy was issued, Download is replaced by "Issue an updated copy before sending: this one shows ₦X received, and ₦Y has been received now.", and "Next step: Issue updated copy" opens. While the order is written off, Download is replaced by "This order's debt is written off, so no invoice copy can be sent. Undo the write-off to send one." When the LPO number changed since the copy was issued, Download is replaced by "Issue an updated copy before sending: this one shows LPO number {old}, and the order now has {new}." and "Next step: Issue updated copy" opens. Once the invoice is paid in full, a **Download receipt** button saves "Receipt-CHR-INV-….pdf" for staff to send. It is not shown while anything is owed or for an overpaid, cancelled or written-off order. A paid order with a refund or credit moved out says "No receipt for this order: money was refunded or moved out of it.", and a paid order whose LPO number changed says "Issue an updated copy first: the LPO number changed since this invoice was issued." (owner, 6 December 2026). A "PDF file missing" panel (reason, then "Make the PDF again") makes a lost file again from the saved version; a missing file on Download says "This PDF file is missing. Use PDF file missing below to make it again." (owner, 6 December 2026)
- **Delivery** — date set, delivered on, received by.
- **Distributor share** — distributor (link to their admin page), margin, their part of the delivery charge with "Change", share, status badge, and the payout it was in. For no distributor: "No distributor on this order." While a share is due or an adjustment is held, a **Settle outside the site** panel (**Decision**, owner, 6 December 2026, replacing "Settled by hand"): for a due share "Use this when {name} was paid this share another way, or the share was waived."; for an adjustment "Use this when the adjustment was settled outside the site, for example paid back, or waived because no later payout covered it."; a required "Note (staff only)"; a warning that names what will happen ("{name}'s share of ₦8,000 is marked settled outside the site. It no longer shows as due to them, and it leaves the payouts and the due figures." or "The ₦4,000 adjustment is marked settled outside the site. It no longer comes off a payout, and it leaves the payouts figures.", then "While it is settled, this order cannot be cancelled or have its delivery charge changed, its returns cannot be voided, and no payout it is in can be voided or corrected. You can undo the settlement on this page."); and the destructive in-place confirmation "Mark settled outside the site" / "Yes, it is settled". Each settlement is then listed: "Share of ₦8,000 settled outside the site on 6 Dec: {note}" (or "Adjustment of …"), with an **Undo settlement of ₦8,000** panel: "Reason (staff only)", a warning ("The ₦8,000 counts as not paid again: it can show as due to {name} again." or "The ₦4,000 adjustment is held again and comes off a later payout.", then "The settlement stays in the history, marked undone.", and always "{name} is not emailed about this."; for a settlement made by a "got this money" void it also says "The payout dated 1 Dec will show to {name} as voided, with its reason ("{reason}")." and ends "{name} is not emailed about this, so tell them.") and the destructive confirmation "Undo settlement" / "Yes, undo it". An undone settlement stays listed with "Undone on 6 Dec: {reason}". The share status badge reads "Settled outside the site" for a share only settled, and "Paid out, part settled outside the site" when part was also paid out (also in the Orders list and on the distributor page). While a settlement is active, each return shows, in place of Void return, "This order has a settlement outside the site, so this return cannot be voided. Undo the settlement first (under Distributor share).", and Cancel and the delivery charge's Change are not offered.
- **Delivery charge** — shown on every order, linked or not: "Delivery charge (Charis's cost, not on the invoice) ₦10,000", and for a linked order "Distributor carries ₦5,000", with **Change delivery charge**: a panel with the charge, the part (linked orders only, "Up to ₦10,000 and no more than their margin"), the reasons and the in-place confirmation.
- **History** — the shared Timeline component.

Dialogs:

- **Set or correct delivery date** — date picker from today; reason required when correcting.
- **Mark delivered** — Delivered on (not in the future), Received by, then a table of lines with "Ordered" and an editable "Delivered" (filled with the ordered quantity). When any is lower, a waiting panel: "The invoice will change from ₦390,000 to ₦342,000. The distributor's share will change from ₦55,000 to ₦47,000." Two reasons are then required: the staff reason, and "Reason the distributor sees" (shown in their portal). On an order with no distributor, only the staff reason is asked (owner, 6 December 2026).
- **Record payment** — a line at the top (not offered on a cancelled order): "Record a payment only once the money has arrived. A cheque once it has cleared." Method (Bank transfer, Cash, Cheque as three large radio cards), Date, Amount (starts empty). For a cheque, the drawer bank and the cheque number (required; the same cheque already recorded shows the other order) and a required tick "This cheque has cleared". For a transfer: Bank reference, "Amount on the bank statement" (shown when it differs from the amount), "This transfer also paid another order" (opens a search of orders, distributor or supermarket, and a reason), and the tick "I checked the bank and this money has arrived"; "No reference on the bank line" opens Payer's name, Statement line and Reason, as in Phase 1. Note. A reference already used shows the other order and asks for the "also paid" choice. Below the amount, live: "After this: Paid" or "After this: ₦42,000 still to pay". When it makes the order paid: "Ade Foods Ventures's share of ₦47,000 becomes due."
- **Record return** — line, quantity (no more than delivered less returned), reason and distributor reason (the distributor reason only when the order has a distributor, (owner, 6 December 2026)). Shows the new invoice total and share. If the share was already paid out: "₦4,000 will be taken off Ade Foods Ventures's next payout."
- **Void return** — beside each recorded return in the Lines panel and the history: reason, in-place confirmation. Shows the new invoice total and share.
- **Apply credit** — choose another unpaid order of the same account, amount (up to the credit and what that order owes), reason.
- **Change order** (before delivery and before any money is recorded) — the same line editor as New order, with a reason. Each line has **Remove** (the line is taken off). Lines already on the order show "Price on this order" (their copied price); a newly added line shows the current list price with "Supermarket price list".
- **Cancel** (before delivery) — reason. If money was received (paid in advance), it says "₦X received will be refunded" and asks for the refund date, a note and the required tick "I have sent this money back"; the cancel and the refund are recorded together. If credit was applied from another order: "Undo the applied credit first." The order then shows its ₦0 version, which can be downloaded ("Cancelled. Nothing is owed. Do not pay the earlier invoice.") so staff can send it.
- **Refund credit** — amount (at most the credit, filled with it), refund date (not in the future), note, reason, and the required tick "I have sent this money back", with the in-place confirmation.

### 2.4 Accounts (`/supermarkets/accounts`, `/supermarkets/accounts/:id`)

List: Name and reference, Billing ("Head office pays · 2 branches" or "Branch pays"), Town and state, Owes, Last order, Active or Closed. "+ New account".

Account page:

- Header: name (h1), reference `CHR-S-00012` with copy button, billing badge, "Owes ₦142,000".
- **Details** panel: billing contact, phone, email, billing address and state, internal note (lock icon, "staff only"), Edit.
- **Branches** table: branch (outlet name and branch label, linking to its outlet), town, "On Where To Buy: Published / Draft / Hidden", **Earns on orders** (distributor name, "None", or "{name}: account closed, link another") with "Change", orders, owed. A note under the table: "This is separate from the outlet's Linked distributor account in Outlets." "+ Add branch" opens a panel: "Pick a shop already in Outlets" (search) or "Create a new outlet" (opens the Phase 2 outlet form, then returns). Each branch row also has **Remove branch**, offered only when the branch has no open orders and no unpaid share (otherwise it says why: "2 open orders" or "3 shares not yet paid out"); the in-place confirmation says "The shop stays in Outlets and on Where To Buy, with its own Linked distributor account unchanged." Each past unlink of the branch is listed with its own **Restore shares** ("Unlinked from Ade Foods Ventures on 3 Dec: restore the 3 shares, ₦41,000, it forfeited", reason required).
- Changing a branch's distributor opens a dialog: pick an approved distributor or None, reason, and "New orders earn for the distributor you choose. Ade Foods Ventures's 3 unpaid shares on this branch, ₦41,000, are forfeited to Charis. Shares already paid out are not affected."
- Header actions: **Close account** (reason, in-place confirmation; refused with the reasons listed: "2 orders not complete · ₦8,000 credit held") and, on a closed account, **Reopen account**.
- **Statement** tab: date, what (Invoice CHR-INV-00456, Invoice CHR-INV-00456 revised (version 2), Invoice CHR-INV-00456 cancelled, nothing owed, Payment, Refund, Credit applied, Written off), invoice, branch (its label), reference ("Transfer FT...", "Cheque 123", "Cash"), charge (a reduction reads "Credit ₦X"), payment, running balance in words ("₦X owed", "₦X credit"). No staff-only reasons appear. "Print statement" prints only the statement with the account, reference, period and date printed; "Download statement (CSV)" saves the same rows (owner, 6 December 2026). Every invoice is on it from when it is issued. Filter by date range. Opening line "Balance brought forward" when filtered. The header shows three labelled figures: "Delivered, unpaid ₦Y" (what Who owes us counts), "Charis owes ₦Z (credit)" and "Balance ₦X" (the statement's closing balance, including invoices not yet delivered).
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

List: distributor, linked branches, Due, Pending, Adjustments, **Payable now** (due less adjustments, never below zero), last payout, and a warning chip "Payout account changed 3 Dec" or "Phone changed 3 Dec" when either changed since the last payout. Closed distributors are not listed; their forfeited shares show on their admin page.

Payout page (`/supermarkets/payouts/:distributorId`):

- **Payout account** panel (read only): bank, account name, account number in full (staff need it to pay), each with the Phase 1 copy button labelled with what it copies, and "Entered by the distributor on 3 Dec". If it changed since the last payout, a waiting panel: "This account was changed on 3 Dec. The last payout went to GTBank ••••4821. Confirm the new one by phone before paying." If there is none: "Ade Foods Ventures hasn't added a payout account. They add it in the portal under Profile. If you have already paid, type the account you sent it to." with Bank, Account name and Account number fields. When an account is saved, the panel also offers "I paid a different account", which shows the same three fields for the account the money actually went to (owner, 6 December 2026).
- **Shares due** table with a tick per row (all ticked to start): invoice, account and branch, delivered, invoice total, share.
- **Adjustments** table with a tick per row (all ticked to start): invoice, distributor reason ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419"), amount (negative). "Adjustments come off this payout. Untick one only if the money was already sent without it; it stays owed for a later payout." (**Decision**, 5 Dec 2026, build review)
- Running total: "Payout: ₦28,000 − ₦4,000 = ₦24,000", with a copy button on the amount.
- **Record payout** panel: date, method (bank transfer, cash or cheque; **Decision**, 5 Dec 2026, build review), reference, a required **Number you called** field (empty to start, never pre-filled) and the tick "I phoned Ade Foods Ventures on {that number} and confirmed this account." The trusted number is shown above it: "Call 0803 123 4567 (the number Charis trusts)." If the portal phone differs, a waiting panel: "Their phone was changed on 3 Dec to 0812 555 0000. Call the trusted number, not the new one. If they really have a new phone, check it another way and use Trust new number." **Trust new number** opens a panel: the new number, how it was checked (radio: called the trusted number, in person, by video), a reason; "We'll email them that Charis will now call this number." The payout is recorded whatever number was called (**Decision**, 5 Dec 2026): the money has already gone.
- Recording happens after paying: the panel says "Pay from the bank first, then record exactly what you sent." If the account changed after the call, the record still saves, marked "Account changed after the call". Pill CTA **Record payout of ₦24,000**. Above the record panel: "Last recorded payout to Ade Foods Ventures: 3 Dec, ₦24,000. Check the bank before sending again."
- Below: earlier payouts, each showing its method ("Bank transfer to GTBank ••••4821", "Cash" or "Cheque"), with **Correct** (amount lines, where setting a share's amount to 0 takes it off this payout and it becomes due again, date, method, reference, reason; in-place confirmation; the original stays listed with a "Corrected" badge and the correction's reason; the badge comes from the payout that corrects it) and **Void** (**Decision**, owner, 6 December 2026, "Void, then choose", replacing the tick): the panel says "Void takes this payout record off. Choose what happened to this money." and adds "If an order is in two payouts, void the one {name} did not get before the one they got.", and shows two radio choices under "What happened to this money?": "{name} did not get this money" ("It never went out, or it went to someone else (recover that outside the site). Their shares become due again and can go in a later payout. We'll email them.") and "{name} got this money; the record was wrong" ("For example the payout was recorded twice. The payout record is removed, and its shares stay settled outside the site, so they are never owed again. No email is sent."). No choice shows "Choose what happened to this money." beside the choices. The field is "Reason (the distributor sees this)". The destructive in-place confirmation names what will happen: for "did not get", "It stays listed as voided, with your reason. Its shares become due again and can go in a later payout. Shares of a closed or unlinked distributor stay forfeited. We'll email {name}."; for "got", "The payout record of ₦X is removed. {name} got this money, so its shares stay settled outside the site and are never owed again. Each order shows the settlement, which can be undone there. No email is sent." A voided payout stays in the list with a "Voided" badge (the Cancelled status style) and its reason (**Decision**, owner, 5 December 2026), or "Voided: they kept the money" with its reason ("Voided: they kept part of it" once some of its settlements are undone; a plain "Voided" once all are). A payout covering an order with an active settlement shows, in place of Correct and Void, "An order in this payout has a settlement outside the site, so this payout cannot be corrected or voided. To change it, first undo the settlement on the order page:" with a link to each of its orders.
- If a correction would leave no share (every share set to 0, or only adjustments left), each share's amount field shows, beside it, "No share is left on this payout. To take the whole payout off, void it instead (below)." and the correction cannot be confirmed (**Decision**, owner, 5 December 2026).
- Under the adjustments: "Settled one outside the site? Open its order and use Settle outside the site:" with a link to each order.
- **A closed distributor** is not in the payouts list. If Charis pays one anyway outside the app, staff record it from their admin page (Supermarkets tab, **Record a payout already sent**), with the same panel.
- **No trusted number yet** (distributors approved before this phase): a waiting panel: "Charis hasn't confirmed a number for Ade Foods Ventures yet. Check their number another way and use Trust number." Staff can still record a payout already sent.
- **Payout check** — on the Payouts page, "Record this week's check": period, number of payouts matched, and a note of any bank debit with no payout (record it as a payout, or follow it up by hand). The admin home tile shows it overdue after 7 days.

### 2.7 Settings: prices and Charis TIN

Settings, General gains **Charis TIN (optional)** under RC number, with the help "Printed on supermarket invoices and receipts when it is filled in. Leave it empty to leave it off. Invoices already issued keep what they show." A change shows in Change history as "Charis TIN" (owner, 6 December 2026).

The Phase 1 price table gains a **Supermarket price** column beside **Distributor price**, and a **Margin** column (supermarket − distributor) for reading. A row where the margin is zero or less shows a warning icon and "Distributors earn nothing on this product."

**Built (owner, 6 December 2026: "price screen for distributor and supermarket should be together").** Settings › Prices (`/settings/prices`) is the one price screen: one row per product size, with Sold per, Distributor price, Supermarket price and a read-only Margin. Each price keeps its own Save, version check and change history: the mockup's single "Save prices" button with an old and new preview was replaced by one Save per price, matching the existing screens. The Margin and its warning use saved prices only, floored at ₦0.00 as in the mockup; while a typed price differs from the saved one, a line under it shows "After you save: ₦X". Settings › Products keeps the sizes, units, minimums, steps, availability and delivery restrictions, and links to Prices. The old `/supermarkets/prices` address opens Settings › Prices.

### 2.8 Distributor admin page

The Phase 1 distributor page gains a **Supermarkets** tab: linked branches, shares by status, payouts, and the payout account (read only, with when it was last changed).

The Supermarkets tab also has **Record a payout already sent** (for a closed distributor, §2.6). After a reopen it shows **Restore shares** for each close ("Shares forfeited when this account closed on 3 Dec: 4, ₦61,000; and 2 orders entered while it was closed"). The panel lists those 2 orders, each with "Their part of delivery" starting empty for staff to type (₦0 or more, at most the charge and the margin), and a reason. The confirmation lists the orders and their parts, and the restore is refused if the orders to give back differ from that list (owner, 6 December 2026).

## 3. Distributor portal

Add **My supermarkets** and **Payouts** to the portal nav for approved distributors with at least one linked branch or share (PRD AC-37.1). The payout account card lives on the Profile page only, and shows only for those distributors (owner, 6 December 2026).

**Dashboard card (owner, 6 December 2026).** For the same distributors the dashboard shows a **Supermarket earnings** card above "What needs doing", with a "See My supermarkets" link: "Due to you: ₦24,000 (2 orders)", the net as on the "Due to you" card, with "₦28,000 due, less ₦4,000 owed back" under it when something is owed back, otherwise "Nothing is due to you right now."; the "Add your payout account under Profile so Charis can pay you." panel only when the net is above ₦0 and no account is saved (also on My supermarkets and Payouts); and "Charis pays your share into your payout account once the supermarket has paid its invoice in full. Charis will phone you to confirm this account before paying." The same sentence replaces the line under the totals on My supermarkets. Counts use the singular for one ("1 order", "1 payout"), and a branch named like its account is named once ("REVIEW Mart, Rumuola").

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

- The three totals are cards in the portal style; on phone they stack. **"Due to you" shows the net (owner, 6 December 2026): "'Due to you' shows ₦0 (what Charis will pay), with '₦50 due, less ₦80 owed back' under it. Matches the email and your rule never to show we owe when we don't."** The big figure is what Charis will pay, the shares due less adjustments still owed back, never below ₦0 ("₦24,000"), with the order count, and "₦28,000 due, less ₦4,000 owed back" under it only when something is owed back. This replaces the earlier "You'll receive ₦24,000 next payout" line.
- The "Your part of delivery" figure is shown as at most the margin; when the part entered was larger, the row says "limited to your margin" and the share is ₦0.
- Share status words in the portal are plainer than in the admin (the portal words below; **No share** for a cancelled or ₦0 order; **Due to you again: +₦2,000** when a share grew after a payout): **Waiting for the supermarket to pay** (pending), **Due to you** (due), **Paid on 6 Dec** (paid out; with ". Adjustment of ₦4,000 settled outside the site" once staff settled a held adjustment, **Decision**, owner, 5 December 2026), **Settled outside the site: ₦8,000** (a share settled outside the site, owner, 6 December 2026; never "Due to you"; after "Paid on 6 Dec. " when part was also paid out), **Adjusted: −₦4,000 off your next payout** (adjusted, on the order it came from, with the distributor reason), **Not paid: your account was closed**, **Not paid: this shop is no longer linked to you** or **Not paid: the supermarket did not pay** (forfeited, by cause).
- Under **Paid to you**, when any share is settled outside the site: "Also ₦8,000 settled outside the site".
- When the net due is above ₦0 (owner, 6 December 2026) and no payout account is saved, a waiting panel on My supermarkets and Payouts: "Add your payout account under Profile so Charis can pay you." with a link.
- The invoice total is shown on the order's expanded row with the payment status (PRD AC-37.2). No supermarket phone, email, payment references or internal notes (AC-37.3).
- A shop filter narrows the orders. Its chips are the portal's pill filter buttons (the same as the Orders and Products filters: 44px, brown when chosen), and long shop names wrap (owner, 6 December 2026).
- Each total waits for its own data: if loading it fails, the card shows the error with Try again, never ₦0 or an empty list (owner, 6 December 2026). The same holds on Payouts.
- Empty state: "No orders yet. Charis will show orders here when it delivers to a shop linked to you."

### 3.2 Payouts (`/supermarkets/payouts`)

A list of payout cards: date, amount, reference, how it was paid ("Bank transfer to GTBank ••••4821", "Cash" or "Cheque"), and a "What this covered" disclosure listing the orders and any adjustments with their reasons ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419: −₦4,000").

Below them, when there are any, **Voided payouts** (**Decision**, owner, 5 December 2026): "Charis withdrew these payouts. The shares they covered are shown again under My supermarkets." Each card shows the amount struck through, the date, a "Voided" badge (Cancelled style), the reference, how it was paid, and "Reason: {the reason staff gave}".

Above the voided payouts, when there are any, **Settled outside the site** (owner, 6 December 2026): "Charis settled these with you another way. They are not due to you, and nothing comes off a payout for them." Each card shows "Share of ₦8,000" (or "Adjustment of ₦4,000") with the invoice number and branch, and "Settled outside the site on 6 Dec", plus ". This was recorded as a payout dated 1 Dec" when it came from a payout voided because the distributor got the money (that payout is not listed as voided while all its shares stay settled; once any is undone it is listed as voided, while some stay settled, its amount is not struck through and it says "₦8,000 of this is still settled outside the site (listed above), so only the rest is shown again under My supermarkets.", or "Part of this payout is still settled outside the site (listed above), so only the rest is shown again under My supermarkets." when only adjustments stay settled (owner, 6 December 2026)). The staff note is never shown.

### 3.3 Profile: payout account

A new card on the Profile page:

- Bank (select of Nigerian banks), Account name, Account number (10 digits, numeric keyboard on phone).
- Help text: "Charis pays your earnings into this account. Before paying, Charis phones you on the number you gave when you joined (or the one you've confirmed with Charis since) to check it."
- Saving first asks the distributor to sign in again with their password (the portal has no Google sign-in; **Decision**, 5 Dec 2026, build review); what they typed is kept through the sign-in. If Google sign-in is ever turned on, a distributor who signed up with Google and has no password is told: "Set a password first with Forgot password on the sign-in page, then save." Then a confirmation repeats the details. If the sign-in is more than 10 minutes old by the time they confirm: "Sign in again to save this. What you typed is kept." Afterwards: "Payout account saved. We've emailed you to confirm the change." Changing the phone on the Profile page asks them to sign in again in the same way.
- **Forgot the password** (**Decision**, owner, 5 December 2026): the sign-in-again step has a "Forgot it? Email me a reset link" button (not a link away from the page). It says "We've emailed a reset link to {email}. Open it on this device and set a new password: what you typed here is kept for up to 1 hour from when you started typing." **Decision (owner, 6 December 2026):** what is typed is kept on this device as it is typed, for at most 1 hour from the first keystroke, never on the server before Save, so an ended session, a sign-out in another tab or a reset does not lose it. When Profile opens with a kept copy, the form is filled in (with the sign-in-again step open if it was open), under "We kept the payout account you were typing on this device. Check it, then save it." After a new password is saved, the portal opens Profile when the person's own kept copy exists. The copy is cleared on Save, Go back and sign-out.
- Shows "Last changed 3 Dec 2026".
- Once an account is saved, the bank form is hidden; a **Change payout account** button opens it, and Go back closes it again. A kept copy opens it (owner, 6 December 2026).
- The phone form's sign-in-again step has the same "Forgot it? Email me a reset link" button, with "We've emailed a reset link to {email}. Open it, set a new password, then change your phone number again." (owner, 6 December 2026).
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
