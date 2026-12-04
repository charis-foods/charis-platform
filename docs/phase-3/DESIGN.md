# Supermarket Orders and Distributor Earnings (Phase 3): Screen Design

**Draft v1** | 4 December 2026
**Read with:** `docs/phase-3/PRD.md` (requirements), `docs/DESIGN.md` (verified fonts, colours, components: use only those values), `docs/phase-2/DESIGN.md` (the outlet form that branches reuse)

This describes each screen for Phase 3: the new **Supermarkets** section in the staff admin, and the new **My supermarkets** and **Payouts** pages in the distributor portal. Clickable mockups: https://claude.ai/artifact/6wCSFywfQk2ANGhgonDL6F (two pages: Staff admin and Distributor portal). A snapshot is saved in `docs/phase-3/mockups/`.

Example figures in this document and the mockups (prices, quantities, delivery charges) are made up. The shop names are from Where To Buy.

---

## 1. Look and shared parts

- **Staff admin** keeps the Phase 1 look: yellow "CHARIS STAFF AREA" strip, brown bar, grey work surface (`#F1F1EF`) with white panels (`--radius-md` 15px), dense tables, Nunito throughout.
- **Portal** keeps the Phase 1 portal look: white and cream pages, roomy cards (`--radius-xl`, `--shadow-card`), one clear next step per screen.
- **Money** is always shown as `₦240,000` (no kobo unless it is not zero), right-aligned in tables, with tabular figures (`font-variant-numeric: tabular-nums`).
- **Two status badges** sit side by side on every supermarket order, each text plus colour:

| Delivery | Style |
|---|---|
| Invoiced | `--text-body` on `--surface-alt` |
| Delivery date set | `--charis-brown` on `--charis-cream`, calendar icon, with the date |
| Delivered | `--success` on pale green `#E8F3E9`, tick icon |
| Cancelled | `--error` on `#FDECEC`, cross icon |

| Payment | Style |
|---|---|
| Unpaid | `--charis-brown` on `#FFF1C2` (yellow tint) |
| Part paid | same, with the amount still owed: "Part paid · ₦142,000 to pay" |
| Paid | `--success` on `#E8F3E9` |
| Charis owes ₦X | `--text-strong` on `--surface-alt`, info icon |

| Distributor share | Style |
|---|---|
| Pending | `--text-body` on `--surface-alt`, clock icon |
| Due | `--charis-brown` on `#FFF1C2` |
| Paid out | `--success` on `#E8F3E9` |
| Adjustment | `--error` text on `#FDECEC`, shown as a negative amount |

- **Lasting actions** (issue a changed invoice, cancel, mark delivered, record a return, record or remove a payment, record or void a payout, change a delivery charge or a branch's distributor) open a confirmation that repeats the names and figures, as in Phase 1.
- Stale save: "Changed by … at …, reload" with the typed values listed, as in Phase 1 and 2.

## 2. Staff admin

Add **Supermarkets** to the side nav after **Outlets**, with sub-items **Orders**, **Accounts**, **Who owes us** and **Distributor payouts**. The admin home gains three figures: **Owed by supermarkets**, **Owed to distributors (due)**, and **To deliver this week**.

### 2.1 Orders (`/supermarkets/orders`)

```
Supermarket orders                                         [ + New order ]
[To deliver 4] [Delivered, not paid 7] [Complete] [Cancelled] [All]

[Search account, branch, invoice…]  [State ▾]  [Distributor ▾]  [Date ▾]

┌───────────────┬────────────────────────────┬────────────┬───────────────┬───────────────┬──────────┐
│ Invoice       │ Account · branch           │ Delivery   │ Payment       │ Invoice total │ Share    │
├───────────────┼────────────────────────────┼────────────┼───────────────┼───────────────┼──────────┤
│ CHR-INV-00456 │ Wide Choice Supermarket    │ Delivered  │ Part paid     │ ₦342,000      │ ₦47,000  │
│               │ Ada-George Road · Ade Foods│ 2 Dec      │ ₦142,000 to pay│              │ Pending  │
└───────────────┴────────────────────────────┴────────────┴───────────────┴───────────────┴──────────┘
```

- Tabs show counts. "To deliver" is sorted by delivery date, then orders with no date. "Delivered, not paid" is sorted by delivery date, oldest first, with "23 days" under the date.
- The share column is empty for a branch with no distributor.
- Phone (≤649px): rows become cards with the two badges on top, then the account and branch, the amounts, and the next action as a button.

### 2.2 New order (`/supermarkets/orders/new`)

Two columns on desktop: **form** (about 60%) and a sticky **summary** (right). On phone the summary sits at the bottom above the save button.

Form panels:

1. **Who** — Account (searchable select: name or `CHR-S-` reference), then Branch (that account's branches, with town). Under the branch, one line: "Distributor: **Ade Foods Ventures** (CHR-D-00123)" or "No distributor. Charis keeps all the margin and carries the whole delivery charge."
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
| Invoiced | Set delivery date | Change order, Record payment, Cancel |
| Delivery date set | Mark delivered | Change date, Change order, Record payment, Cancel |
| Delivered, not paid | Record payment | Record return, Undo delivery |
| Complete | — | Record return, Record refund |

Panels below (two columns on desktop, one on phone):

- **Lines** — product, ordered, delivered, price, line total; replaced lines struck through only in the invoice history.
- **Money** — Invoice total (current version), Received, Refunded, Balance, written as "Wide Choice owes ₦142,000" or "Charis owes Wide Choice ₦8,000. Deal with this by hand, then record any refund." Payments listed under it: date, method, reference, amount, who recorded it, with Correct and Remove.
- **Invoice** — current version with "Download PDF", and "Earlier versions (2)" opening a list with reasons, each marked Replaced.
- **Delivery** — date set (and earlier dates with reasons), delivered on, received by.
- **Distributor share** — distributor (link to their admin page), margin, their part of the delivery charge with "Change", share, status badge, and the payout it was in. For no distributor: "No distributor on this order."
- **History** — the shared Timeline component.

Dialogs:

- **Set or change delivery date** — date picker from today; reason required when changing.
- **Mark delivered** — Delivered on (not in the future), Received by, then a table of lines with "Ordered" and an editable "Delivered" (filled with the ordered quantity). When any is lower, a yellow-tint panel: "The invoice will change from ₦390,000 to ₦342,000. The distributor's share will change from ₦55,000 to ₦47,000." A reason is then required.
- **Record payment** — Method (Bank transfer, Cash, Cheque as three large radio cards), Date, Amount (starts empty), Bank reference (transfer only), "I checked the bank and this money has arrived" tick (transfer only), Note. Below the amount, live: "After this: Paid" or "After this: ₦42,000 still to pay". When it makes the order paid: "Ade Foods Ventures's share of ₦47,000 becomes due."
- **Record return** — line, quantity (no more than delivered less returned), reason. Shows the new invoice total and share. If the share was already paid out: "₦4,000 will be taken off Ade Foods Ventures's next payout."
- **Change order** (before delivery) — the same line editor as New order, with a reason.
- **Cancel** — reason; refused with an explanation while money is held.

### 2.4 Accounts (`/supermarkets/accounts`, `/supermarkets/accounts/:id`)

List: Name and reference, Billing ("Head office pays · 2 branches" or "Branch pays"), Town and state, Owes, Last order, Active or Closed. "+ New account".

Account page:

- Header: name (h1), reference `CHR-S-00012` with copy button, billing badge, "Owes ₦142,000".
- **Details** panel: billing contact, phone, email, billing address, internal note (lock icon, "staff only"), Edit.
- **Branches** table: branch (outlet name and branch label, linking to its outlet), town, "On Where To Buy: Published / Draft / Hidden", **Distributor** (name or "None") with "Change", orders, owed. "+ Add branch" opens a panel: "Pick a shop already in Outlets" (search) or "Create a new outlet" (opens the Phase 2 outlet form, then returns).
- Changing a branch's distributor opens a dialog: pick an approved distributor or None, reason, and "This applies to new orders only. Existing orders keep Ade Foods Ventures."
- **Statement** tab: date, what (Invoice CHR-INV-00456 v2, Payment, Refund, Return), branch, charge, payment, running balance. Filter by date range. Opening line "Balance brought forward" when filtered.
- **Orders** tab: the order list filtered to this account.

New or edit account (a page, not a dialog): Business name, Billing (two radio cards: "Each branch pays for itself" / "Head office pays for all its branches"), Billing contact, Phone, Email (optional), Billing address, Internal note. Duplicate warning as in Phase 2.

### 2.5 Who owes us (`/supermarkets/owed`)

```
Who owes us                              Total owed by supermarkets ₦1,284,000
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

List: distributor, linked branches, Due, Pending, Adjustments, **Payable now** (due less adjustments, never below zero), last payout, and a warning chip "Payout account changed 3 Dec" when it changed since the last payout.

Payout page (`/supermarkets/payouts/:distributorId`):

- **Payout account** panel (read only): bank, account name, account number in full (staff need it to pay), "Entered by the distributor on 3 Dec". If it changed since the last payout, a yellow-tint panel: "This account was changed on 3 Dec. The last payout went to GTBank ••••4821. Confirm the new one by phone before paying." If there is none: "Ade Foods Ventures hasn't added a payout account. They add it in the portal under Profile." and the record button is disabled with that reason.
- **Shares due** table with a tick per row (all ticked to start): invoice, account and branch, delivered, invoice total, share.
- **Adjustments** table, each ticked: invoice, reason ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419"), amount (negative).
- Running total: "Payout: ₦28,000 − ₦4,000 = ₦24,000".
- **Record payout** panel: date, method (bank transfer), reference, and the required tick: "I phoned Ade Foods Ventures on 0803 123 4567 (the number on file) and confirmed this account." Pill CTA **Record payout of ₦24,000**.
- Below: earlier payouts, each with Void (reason required).

### 2.7 Settings: prices

The Phase 1 price table gains a **Supermarket price** column beside **Distributor price**, and a **Margin** column (supermarket − distributor) for reading. A row where the margin is zero or less shows a warning icon and "Distributors earn nothing on this product."

### 2.8 Distributor admin page

The Phase 1 distributor page gains a **Supermarkets** tab: linked branches, shares by status, payouts, and the payout account (read only, with when it was last changed).

## 3. Distributor portal

Add **My supermarkets** to the portal nav for approved distributors with at least one linked branch or share (PRD AC-37.1). Add **Payout account** to the Profile page sections.

### 3.1 My supermarkets (`/supermarkets`)

```
My supermarkets
Shops Charis supplies through you, and what you earn

┌── Waiting for payment ──┐ ┌──── Due to you ────┐ ┌──── Paid to you ────┐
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

- The three totals are cards in the portal style; on phone they stack.
- Share status words in the portal are plainer than in the admin: **Waiting for payment** (pending), **Due to you** (due), **Paid on 6 Dec** (paid out).
- The invoice total is shown on the order's expanded row with the payment status (PRD AC-37.2). No supermarket phone, email, payment references or internal notes (AC-37.3).
- A shop filter (chips) narrows the orders.
- Empty state: "No orders yet. Charis will show orders here when it delivers to a shop linked to you."

### 3.2 Payouts (`/supermarkets/payouts`)

A list of payout cards: date, amount, reference, account ("GTBank ••••4821"), and a "What this covered" disclosure listing the orders and any adjustments with their reasons ("Return of 1 carton, Oats Cereal Mix, on CHR-INV-00419: −₦4,000").

### 3.3 Profile: payout account

A new card on the Profile page:

- Bank (select of Nigerian banks), Account name, Account number (10 digits, numeric keyboard on phone).
- Help text: "Charis pays your earnings into this account. Charis will phone you on your number on file to confirm it before paying."
- Saving opens a confirmation repeating the details. Afterwards: "Payout account saved. We've emailed you to confirm the change."
- Shows "Last changed 3 Dec 2026".

## 4. Accessibility checklist for this phase

- Every amount that changes as staff type is in an `aria-live="polite"` region (summary panel, payment "After this" line).
- Badges are text plus colour, never colour alone.
- Tables have header cells and captions; on phone they become cards with the same labels.
- The phone-confirmation tick is a real checkbox with the full sentence as its label.
- Radio cards (billing, payment method) are real radio inputs with visible focus.
- No white text on yellow; amounts and statuses at least `--text-body`.

## 5. Mockups

On the canvas linked at the top, saved in `docs/phase-3/mockups/` (the README there lists each file). Screens not drawn (account form, prices column, distributor admin tab) follow the patterns of the drawn ones and the Phase 1 and 2 mockups.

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
