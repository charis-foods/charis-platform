# Charis Supermarket Orders and Distributor Earnings: Phase 3

**Product Requirements Document** | Discussion draft v3 | 4 December 2026 (v3: open questions settled; v2: delivery charge split with the distributor, distributor linked per branch, overpayments handled by hand, payout account kept by the distributor in the portal)
**Read with:** `docs/PRD.md` (Phase 1, distributor portal), `docs/phase-2/PRD.md` (Where To Buy outlets), `docs/ARCHITECTURE.md`, `docs/DESIGN.md`

Rules labelled **Proposed** are recommendations for discussion, not settled business decisions. **Decision** marks something already agreed. The open questions are collected in §12.

---

## 1. Product objective

Let Charis staff run the whole supermarket trade cycle in the staff admin, and pay distributors who act as the middleman for a supermarket.

- A supermarket orders from Charis by phone, WhatsApp or in person. Supermarkets **do not have an account** and never sign in. Staff enter everything for them.
- The cycle is: **order → invoice → delivery date → delivered → paid**, then the next order. Supermarkets get their goods first and pay afterwards. This is the opposite of distributors, who pay before delivery.
- A supermarket branch can be **linked to a distributor**. Each linked order earns that distributor the difference between the supermarket price and the distributor price, less the part of the delivery charge Charis decides they carry. Once the supermarket has paid the invoice in full, Charis owes the distributor that amount. Staff confirm by phone, pay it and record the payout.
- Linked distributors see their supermarkets, their earnings and their payouts in the distributor portal.

## 2. Words used in this document

| Word | Meaning |
|---|---|
| **Supermarket account** | The business Charis invoices and collects money from. It can be a single shop or a head office. Supermarkets, grocery stores, pharmacies and any other shop can all have one. |
| **Branch** | A shop that receives deliveries. It is the same record as the shop's **outlet** in Where To Buy (Phase 2). |
| **Supermarket order** | One delivery to one branch, entered by staff. |
| **Invoice** | What the supermarket account owes for an order. When the goods change, a new version replaces the old one (§6.4). |
| **Balance** | Money received less refunds, minus the current invoice total. Below zero, the supermarket owes Charis. Above zero, Charis owes the supermarket. |
| **Delivery charge** | What it costs Charis to deliver an order, set by staff per order (§5.3). |
| **Distributor share** | What a linked distributor earns on an order, after their part of the delivery charge (§6.6). |
| **Payout** | A payment from Charis to a distributor, covering one or more shares that are due (§6.7). |

## 3. Scope

| Area | In Phase 3 | Later |
|---|---|---|
| Supermarket accounts | Staff create and edit accounts. Billing goes to each branch or to head office, chosen per account | Supermarkets sign in to see their own invoices |
| Prices | One supermarket price per product variant | Prices agreed per supermarket, discounts |
| Orders | Staff enter, edit before delivery, set a delivery date, mark delivered with the quantities actually delivered, record returns, cancel | Supermarkets place orders themselves |
| Invoices | Invoice PDF with Charis's bank details, downloaded by staff to send | Emailing the invoice from the admin |
| Payments | Record each payment (bank transfer, cash or cheque), part-payments, refunds. List of who owes what, oldest first. Overpayments shown and dealt with by hand | Payment terms, overdue reminders, statements emailed to supermarkets |
| Distributor link | Link each branch to an approved distributor, or none. Shares are worked out and become due when the invoice is paid in full | Different share rules per distributor |
| Payouts | Distributors keep their payout bank account in the portal. Staff confirm by phone, then record payouts | Paying distributors from inside the app |
| Distributor portal | "My supermarkets" page with orders, shares and payouts | Distributors entering orders for their supermarkets |

## 4. Roles and permissions

As in Phases 1 and 2, there is one staff role, **admin**. Every admin can do every staff action in this phase. Permissions are enforced by the database on every request, and admins need their second factor (ARCHITECTURE §5.4).

| Capability | Supermarket | Linked distributor | Admin |
|---|---|---|---|
| Sign in | No account | Portal (Phase 1) | Staff admin |
| Create and edit supermarket accounts | — | No | Yes |
| Enter and change supermarket orders | — | No | Yes |
| Record payments, refunds, returns | — | No | Yes |
| See supermarket orders | — | Only orders that earn them a share (FR-38) | All |
| See distributor shares and payouts | — | Own | All |
| Record payouts | — | No | Yes |
| Set supermarket prices | — | No | Yes |
| Set the delivery charge and the distributor's part | — | No | Yes |
| Enter and change the payout bank account | — | Own, in the portal | View only |

## 5. Core rules: accounts, branches and prices

### 5.1 Supermarket accounts and branches

- **Decision:** each account chooses who is billed. Staff set this when they create the account and can change it later:
  - **Each branch pays for itself.** The account has one branch. A business with three branches billed separately has three accounts.
  - **Head office pays.** The account has several branches. Each order is delivered to one branch, and the invoice goes to head office.
- An account holds: business name, billing contact name, phone, email (optional), billing address, an internal note, and active or closed.
- **Decision:** each **branch** has its own linked distributor, or none (§6.6). Branches of one head-office account can have different distributors.
- **Decision:** a branch is the same record as the shop's Where To Buy outlet (Phase 2). Adding a branch means picking an existing outlet or creating one. Creating one opens the Phase 2 outlet form.
- **Proposed:** being a customer and being listed on the website are separate. An outlet can take orders while it is a draft or hidden on Where To Buy. Publishing it is still the Phase 2 decision. A branch belongs to one account at a time.
- **Proposed:** an account with unpaid invoices cannot be closed. A closed account cannot take new orders. Its history stays.

### 5.2 Prices

- **Decision:** supermarkets have their own price list. Each product variant has a **supermarket price** alongside the Phase 1 distributor price. The same price applies to every supermarket.
- A variant with no supermarket price cannot be put on a supermarket order.
- Units are the Phase 1 ordering units, for example a carton of 12. **Proposed:** the Phase 1 minimums and steps do not apply. Staff can enter any whole number from 1.
- **Proposed:** an order keeps the prices it was entered with. A later price change affects new orders only, as invoices do in Phase 1.
- **Decision:** staff cannot change a price or give a discount on an individual order. The price list is the only source.

### 5.3 Delivery charge

- **Decision:** every supermarket order has a delivery charge. Charis decides it per order. It is Charis's cost of delivering.
- **Decision:** on a linked order, Charis decides how much of the delivery charge the distributor carries. That amount is taken off the distributor's share (§6.6). On an unlinked order, Charis carries all of it.
- Staff enter both amounts on the order: the delivery charge, and the distributor's part (from ₦0 up to the whole charge). Both can be changed until the share is paid out, with a reason.
- **Decision:** the screen suggests half the charge as the distributor's part. Staff can change it.
- **Example:** the distributor would make ₦50,000 on an order. Delivery costs ₦10,000, and Charis decides the distributor carries ₦5,000. The distributor's share is ₦45,000.
- **Decision:** the delivery charge is **not** on the supermarket's invoice. It is Charis's cost, and the supermarket pays only for the goods.

## 6. Core rules: the order cycle

### 6.1 Order status

The goods and the money are tracked separately. An order has a **delivery status** and a **payment status**.

| Delivery status | Meaning | Next |
|---|---|---|
| **Invoiced** | Order entered and invoice issued | Delivery date set, Cancelled |
| **Delivery date set** | A date is set. It can be changed, with the old date kept | Delivered, Cancelled |
| **Delivered** | Delivered, with the date, who received it, and the quantities delivered | (returns may still be recorded) |
| **Cancelled** | Nothing delivered. Only allowed before delivery | Reopened (Proposed) |

| Payment status | Meaning |
|---|---|
| **Unpaid** | Nothing received |
| **Part paid** | Some money received. The supermarket still owes the rest |
| **Paid** | Money received covers the current invoice exactly |
| **Overpaid** | Charis owes the supermarket the difference (§6.5) |

An order is **complete** when it is delivered and paid (or overpaid and settled). Complete orders leave the working lists but stay searchable.

```mermaid
stateDiagram-v2
  [*] --> Invoiced: staff enter order
  Invoiced --> DeliveryDateSet: set date
  DeliveryDateSet --> DeliveryDateSet: change date (reason)
  Invoiced --> Cancelled: cancel (reason)
  DeliveryDateSet --> Cancelled: cancel (reason)
  DeliveryDateSet --> Delivered: mark delivered (quantities)
  Delivered --> Delivered: record return
  Delivered --> Complete: paid in full
```

- **Decision:** payments can be recorded at any time after the invoice is issued, including before delivery, because some supermarkets may pay in advance.
- **Decision:** there are no payment terms or due dates. The "Who owes us" list shows how many days each invoice has been unpaid since delivery, oldest first. It shows no overdue flags or reminders.
- **Proposed:** a delivery date can be any date from today. The Phase 1 seven-day lead time does not apply.
- **Proposed:** a cancelled order can be reopened if nothing was delivered.

### 6.2 Entering an order

Staff pick the account and the branch, then add products and quantities. The screen shows the invoice total at supermarket prices the delivery charge and, for a linked branch, the distributor's part of it and their share. Saving issues **invoice version 1** straight away.

### 6.3 Changing an order before delivery

Staff can change the products and quantities until the order is delivered, giving a reason. Each change issues a new invoice version, and the old one is marked replaced.

### 6.4 Invoices change with the goods

**Decision:** the invoice follows what was actually delivered.

- **Marking delivered** asks for the quantity delivered of each line. The quantities ordered are filled in, and staff correct any that differ. If any is lower, a new invoice version is issued for what was delivered.
- **Recording a return** after delivery (damaged, expired, refused) needs the product, quantity and reason. It issues a new invoice version.
- Each version keeps its lines, prices, total, reason, date and who issued it. The old version is kept and marked replaced. Only the current version is owed, and only it can be downloaded to send.
- An invoice can never go below zero. A return cannot exceed what was delivered.

**Proposed:** the invoice PDF uses the Phase 1 invoice look and the same locked Charis bank account (ARCHITECTURE §5.5). The transfer narration is the account's reference and the invoice number, for example `CHR-S-00012 CHR-INV-00456`. **Decision:** supermarket invoices continue the same invoice number series as distributor invoices, so no number is used twice.

### 6.5 Payments

- Staff record each payment against an invoice: method (bank transfer, cash or cheque), date, amount and, for a bank transfer, the bank reference. A transfer also needs the "I checked the bank" tick, as in Phase 1.
- **Decision:** part-payments are allowed. Each one is added to what was received. The balance shows what is still owed.
- **Proposed:** a bank reference already used on any other invoice, distributor or supermarket, is refused unless staff confirm that one transfer covered both, as in Phase 1 (ARCHITECTURE §7.4).
- **Proposed:** one transfer that pays several invoices of the same account is recorded as one payment, split across those invoices by staff.
- A wrong payment is corrected or removed with a reason. The original is kept.
- **Overpaid (Decision): handled by hand.** When a return or a payment leaves Charis owing the supermarket, the order and the account show "Charis owes ₦X". Staff settle it outside the app. If they send money back, they record it as a refund with a note. The app does not move money between invoices.

### 6.6 Distributor share

- **Decision:** the distributor's margin on an order line is **(supermarket price − distributor price) × quantity**. The same rule applies to every distributor.
- **Decision:** the order's share is **the total margin of its lines, less the distributor's part of the delivery charge** (§5.3).
- **Decision:** the share is worked out on the **current invoice**, so it follows short deliveries and returns.
- Both prices are copied onto the order when it is entered, so later price changes do not move the share.
- **Proposed:** a line where the supermarket price is not above the distributor price earns nothing. A share is never negative: the distributor's part of the delivery charge cannot be more than the margin. The price screen warns when a supermarket price is not above the distributor price.
- **Decision:** the link is on each **branch**, so branches of the same account can have different distributors, or none. An order copies its branch's link when it is entered. Changing a branch's link affects new orders only. **Proposed:** an order's own link can be changed with a reason until its share has been paid out.
- Only an **approved** Phase 1 distributor can be linked. If that distributor's portal account is later closed, its shares are still recorded and can still be paid out.
- **Example:** 10 cartons at a supermarket price of ₦24,000 and a distributor price of ₦20,000. Invoice ₦240,000; margin ₦40,000. Delivery costs ₦6,000 and Charis decides the distributor carries ₦3,000, so the share is ₦37,000. Only 8 cartons are delivered, so the invoice becomes ₦192,000, the margin ₦32,000 and the share ₦29,000. The supermarket pays ₦100,000, and the share stays **pending**. It pays the remaining ₦92,000, and the share of ₦29,000 becomes **due**.

### 6.7 When the distributor is owed, and payouts

| Share status | When |
|---|---|
| **Pending** | The invoice is not yet paid in full |
| **Due** | **Decision:** money received (less refunds) is at least the current invoice total |
| **Paid out** | Included in a recorded payout |
| **Adjusted** | **Decision:** the order changed after its share was paid out, for example a return. The difference is taken off the distributor's next payout, with the reason shown to the distributor |

- A due share goes back to pending if a payment is removed or a refund leaves the invoice short. A share that was already paid out is not reopened. It is handled by an adjustment instead.
- **Proposed:** staff pay the distributor outside the app, then record a **payout**: the distributor, the due shares it covers (whole shares only), any adjustments, date, method and bank reference. The payout amount is the sum of these and cannot be typed in separately.
- **Proposed:** a payout can include an adjustment that reduces it, and the total can never go below zero. If adjustments are larger than the shares due, they wait for later shares.
- **Decision:** the distributor keeps their **payout bank account** in the portal (bank, account name, account number). It is always there for staff to see.
- **Decision:** staff **confirm by phone before every payout.** Recording a payout needs the tick "I phoned {distributor} on {number on file} and confirmed this account", and the account paid is copied onto the payout.
- **Proposed:** when a distributor changes their payout account, staff see "Payout account changed on {date}" on the payouts screen until the next payout, and the distributor is emailed that it changed. This guards against someone else changing it.

## 7. Staff admin requirements

A new **Supermarkets** section in the side nav, with **Accounts**, **Orders**, **Who owes us** and **Distributor payouts**. Desktop first. The order screens and payment recording must also work on a phone.

### FR-30: Supermarket accounts

- **AC-30.1:** Staff can create, edit and close accounts (§5.1), choosing whether each branch pays or head office pays.
- **AC-30.2:** Each account gets a permanent reference, for example `CHR-S-00012`.
- **AC-30.3:** Adding a branch picks an existing outlet or creates one through the Phase 2 outlet form. An outlet already on another account cannot be added.
- **AC-30.4:** A business name that matches another account, or a branch phone that matches another account's, shows a warning that staff must confirm.
- **AC-30.5:** The account page shows its branches, each with its linked distributor, its orders, balance and a **statement**: every invoice, payment and refund in date order, with the running balance.
- **AC-30.7:** Staff link each branch to an approved distributor, or none, and can change it (affects new orders only).
- **AC-30.6:** Every change is recorded with who made it, when, and the old and new values.

### FR-31: Supermarket prices

- **AC-31.1:** Staff set the supermarket price per product variant in Settings, beside the distributor price.
- **AC-31.2:** A warning appears when a supermarket price is not above the distributor price (§6.6).
- **AC-31.3:** Price changes are recorded in the change history, as in Phase 1.

### FR-32: Enter and change an order

- **AC-32.1:** Staff pick an active account, one of its branches, and products and quantities, and enter the delivery charge and, for a linked branch, the distributor's part of it (§5.3). The total and the share are shown before saving.
- **AC-32.2:** Saving issues invoice version 1. A double-click or a repeated save creates one order.
- **AC-32.3:** Before delivery, lines can be changed with a reason. Each change issues a new invoice version (§6.3).
- **AC-32.4:** Two staff changing the same order at once: the second is refused with "Changed by … at …, reload" and keeps what they typed.
- **AC-32.5:** Cancelling needs a reason and is allowed only before delivery and with nothing received, or after any money has been refunded (Proposed).
- **AC-32.6:** The delivery charge and the distributor's part can be changed with a reason until the share is paid out. The distributor's part cannot be more than the charge or the margin.

### FR-33: Delivery

- **AC-33.1:** Staff set a delivery date from today onwards, and can change it with a reason. Every date set is kept.
- **AC-33.2:** Marking delivered records the delivery date (not in the future), who received it, and the quantity delivered per line. Less than ordered issues a new invoice version (§6.4).
- **AC-33.3:** A delivery recorded by mistake can be undone with a reason, if no return has been recorded since (Proposed).
- **AC-33.4:** Staff can record a return after delivery (§6.4).
- **AC-33.5:** A list of orders to deliver, by date, with the branch address and phone.

### FR-34: Invoices

- **AC-34.1:** Each invoice version has a PDF that staff can download and send to the supermarket.
- **AC-34.2:** The PDF shows the account, the branch delivered to, the lines, the total, what has been received, the amount due, and Charis's bank account when something is due (§6.4). "Paid" when nothing is due.
- **AC-34.3:** Replaced versions stay in the admin, marked replaced.

### FR-35: Payments and who owes us

- **AC-35.1:** Staff record payments, part-payments, corrections and refunds (§6.5). Every amount field starts empty. Overpaid invoices show "Charis owes ₦X" and are dealt with by hand.
- **AC-35.2:** **Who owes us** lists every account with money owed: total owed, number of unpaid invoices, oldest unpaid delivery and days since. Sorted by oldest first. It can be filtered by state and linked distributor.
- **AC-35.3:** The admin home shows the total owed by supermarkets and the total owed to distributors (due, not yet paid out).
- **AC-35.4:** Recording a payment that makes an invoice paid in full shows that the linked distributor's share is now due.

### FR-36: Distributor payouts

- **AC-36.1:** **Distributor payouts** lists each distributor with shares due, pending and adjustments, and the amount payable now.
- **AC-36.2:** Recording a payout (§6.7) needs the shares it covers, date, method, reference and the phone-confirmation tick. It is refused if the distributor has no payout account. A payout cannot pay a share twice.
- **AC-36.5:** Each adjustment taken off a payout shows its order and reason, to staff and to the distributor.
- **AC-36.3:** A payout recorded by mistake can be voided with a reason. Its shares become due again.
- **AC-36.4:** The distributor's admin page (Phase 1) gains their linked branches, shares, payouts and payout bank account, read only (§6.7).

## 8. Distributor portal requirements

### FR-37: My supermarkets

**Decision:** linked distributors see this in the portal.

- **AC-37.1:** A **My supermarkets** page, shown only to approved distributors with at least one linked branch or one share, lists those branches: business name, branch, town and state, and the number of orders.
- **AC-37.2:** For each order that earns them a share: invoice number, branch, delivery status and date, payment status (unpaid, part paid, paid), the current invoice total, their margin, their part of the delivery charge, and their share and its status (§6.7).
- **AC-37.3 (Decision):** distributors never see the supermarket's contact details, payment references, internal notes, or the history of replaced invoice versions.
- **AC-37.4:** The page shows totals: pending, due, and paid out.

### FR-38: Payouts in the portal

- **AC-38.1:** A list of payouts with date, amount, reference and the orders each covered.
- **AC-38.2:** The distributor adds and changes their payout bank account (bank, account name, 10-digit account number) on their profile. The page says "Charis will phone you to confirm this account before paying." Each change is recorded and emailed to the distributor (§6.7).
- **AC-38.4:** Each adjustment taken off a payout shows its order and reason.
- **AC-38.3 (Proposed):** the distributor is emailed when a payout is recorded. The email gives no account number and links to the portal.

## 9. Notifications

- **Proposed:** supermarkets receive nothing from the platform in this phase. Staff send the invoice PDF themselves.
- **Proposed:** distributors are emailed when a payout is recorded (AC-38.3) and when their payout account changes (§6.7), using the Phase 1 email rules. Emails never contain the account number.
- No staff emails. The admin home shows the totals in AC-35.3 and the orders to deliver.

## 10. Release quality requirements

- A supermarket never has a login, and nothing in this phase can be reached without signing in.
- A distributor can read only their own shares, payouts and the order details in FR-37. They cannot see other distributors' supermarkets, or any supermarket that is not linked to them.
- Shares are worked out by the database from the copied prices and the current invoice, never typed in.
- A share can be paid out once only. Every order change, payment, refund, delivery charge change and payout is recorded with who, when and why, and cannot be edited or deleted.
- Two staff working on the same order or payout cannot overwrite each other.
- Order entry and payment recording work on a 375-pixel phone.

## 11. Business decisions

| Decision | Outcome |
|---|---|
| Who supermarkets deal with | **Decided:** Charis staff enter everything; supermarkets have no account |
| The cycle | **Decided:** order → invoice → delivery date → delivered → paid |
| Distributor share | **Decided:** supermarket price − distributor price, the same rule for every distributor |
| When the distributor is owed | **Decided:** when the supermarket has paid the invoice in full (or more), not before |
| Supermarket prices | **Decided:** a supermarket price list |
| Payment terms | **Decided:** none. Payment is chased by hand, with no due dates or overdue flags |
| Fewer goods or returns | **Decided:** the invoice changes, and so does the share |
| Billing a group | **Decided:** chosen per account: each branch or head office |
| Branches and Where To Buy | **Decided:** the same outlet record |
| Distributor visibility | **Decided:** linked distributors see their supermarkets, shares and payouts in the portal |
| Delivery charge | **Decided:** every order has one, set by Charis. On a linked order Charis decides how much the distributor carries, and it comes off their share |
| Distributor link | **Decided:** per branch; branches can have different distributors |
| Overpayments | **Decided:** dealt with by hand |
| Returns after a payout | **Decided:** taken off the distributor's next payout, with the reason |
| Payout bank account | **Decided:** kept by the distributor in the portal; staff phone to confirm before every payout |

## 12. Settled on 4 December 2026

| Question | Decision |
|---|---|
| Is the delivery charge on the supermarket's invoice? | No, it is Charis's cost (§5.3) |
| Can staff change a price or give a discount on one order? | No, only the price list (§5.2) |
| Can payments be recorded before delivery? | Yes (§6.1) |
| How much do distributors see of a supermarket order? | Total, statuses, margin, delivery part and share; no contacts or payment details (AC-37.3) |
| Are supermarket and distributor invoices one number series? | Yes (§6.4) |
| What does the screen suggest as the distributor's part of the delivery charge? | Half, which staff can change (§5.3) |

Rules still marked **Proposed** elsewhere in this document are details the build can settle, such as reopening a cancelled order or undoing a delivery recorded by mistake.

## 13. Definition of done

A staff member creates a head-office supermarket account with two branches, each linked to a different distributor. They enter an order for one branch with a delivery charge, deciding the distributor's part of it. They set a delivery date and mark it delivered with one carton short. The invoice and the share both drop. They record a part-payment, and the share stays pending. They record the rest, and the share becomes due. The distributor sees the order and the due share in the portal. The distributor has entered a payout account in the portal. Staff phone to confirm it, record the payout, and the distributor sees it and receives the email. A later return is taken off the next payout, with its reason. The account statement shows every step with the right running balance.

A second account, whose branch has no distributor, goes through the same cycle with no share; Charis carries the whole delivery charge.

## 14. Architecture and design

Screens and visual rules are in `docs/phase-3/DESIGN.md`, with mockups in `docs/phase-3/mockups/`. All screens use the verified styles in `docs/DESIGN.md`. How Phase 3 is built (tables, money rules, access rules, functions, tests and release order) is in `docs/phase-3/ARCHITECTURE.md`. Everything for Phase 3 lives in `docs/phase-3/`.
