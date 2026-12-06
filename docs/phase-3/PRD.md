# Charis Supermarket Orders and Distributor Earnings: Phase 3

**Product Requirements Document** | Draft v19 | 6 December 2026 (v19: the supermarket's order number (LPO) on the order and its invoice, a receipt once an invoice is paid in full, Charis's TIN on supermarket invoices and receipts, and no delivery note, owner, 6 December 2026, §6.2, §6.4, §6.5, AC-32.7, AC-34.5 to AC-34.7, §11; v18: a restore after a mistaken close gives back only the orders the confirmation showed, each with the part staff type, with no default, owner, 6 December 2026; v17: the "branch linked" and "money due" distributor emails (the net figure, and a follow-up when it falls but stays above ₦0) and the contact details in "contact Charis now", §9, and "Due to you" as the net, AC-37.4, owner, 6 December 2026; v16: out-of-date copies for both causes, no copy while written off (§6.4, §6.4a, §6.5, AC-34.4), the supermarket invoice PDF's paid line, "Deliver to" before delivery, and on a later version the first issue date, the version it replaces and what changed, owner, 6 December 2026, AC-34.2; v15: the owner's decisions of 6 December 2026 that the records never show a distributor money as owed when it is not and can be edited: Void with a choice, "Settled outside the site" for any share, undo of a settlement, §6.7, AC-36.3, AC-36.8, AC-38.6, §11; v14: the owner's answer of 6 December 2026 on review round 2 of PR #39: the Void tick is "{name} did not receive this money", §6.7, AC-36.3, §11; v13: the owner's answers of 6 December 2026 on the review of PR #39: void only when the money did not go out, Settled by hand cannot be undone and blocks voids, a typed payout account kept for 1 hour on the device, a neutral void email, §11; v12: the owner's follow-up decisions of 5 December 2026, §11; v11: the owner's decisions on the build review of PR #27, §11; v10: simplified with the owner on 5 December 2026: rare cases removed, staff handle them by hand, §11; earlier drafts applied six reviews of PR #26)
**Read with:** `docs/PRD.md` (Phase 1, distributor portal), `docs/phase-2/PRD.md` (Where To Buy outlets), `docs/ARCHITECTURE.md`, `docs/DESIGN.md`

Rules labelled **Proposed** are recommendations for discussion, not settled business decisions. **Decision** marks something already agreed. The open questions are collected in §12.

---

## 1. Product objective

Let Charis staff run the whole supermarket trade cycle in the staff admin, and pay distributors who act as the middleman for a supermarket.

**Proposed outcomes** (the owner sets any targets): every supermarket delivery after go-live has an order in the admin; each month's distributor payouts match the bank statement with no repair outside the app; Who owes us is the list staff use to chase payment.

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
| **Balance** | Money received less refunds (plus any debt written off), minus the current invoice total. Below zero, the supermarket owes Charis. Above zero, Charis owes the supermarket. |
| **Delivery charge** | What it costs Charis to deliver an order, set by staff per order (§5.3). |
| **Distributor share** | What a linked distributor earns on an order, after their part of the delivery charge (§6.6). |
| **Payout** | A payment from Charis to a distributor, covering one or more shares that are due (§6.7). |

## 3. Scope

| Area | In Phase 3 | Later |
|---|---|---|
| Supermarket accounts | Staff create and edit accounts. Billing goes to each branch or to head office, chosen per account | Supermarkets sign in to see their own invoices |
| Prices | One supermarket price per product variant | Prices agreed per supermarket, discounts |
| Orders | Staff enter, edit before any money arrives, set a delivery date, mark delivered with the quantities actually delivered, record returns, cancel before delivery | Supermarkets place orders themselves |
| Invoices | Invoice PDF with Charis's bank details, downloaded by staff to send | Emailing the invoice from the admin |
| Payments | Record each payment (bank transfer, cash or cheque), part-payments, refunds. List of who owes what, oldest first. Overpayments become the account's credit, refunded or applied to its next order (§6.5) | Payment terms, overdue reminders, statements emailed to supermarkets |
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
| See supermarket orders | — | Only orders that earn them a share (FR-37) | All |
| See distributor shares and payouts | — | Own | All |
| Record payouts | — | No | Yes |
| Set supermarket prices | — | No | Yes |
| Set the delivery charge and the distributor's part | — | No | Yes |
| Enter and change the payout bank account | — | Own, in the portal, after signing in again | View only |

## 5. Core rules: accounts, branches and prices

### 5.1 Supermarket accounts and branches

- **Decision:** each account chooses who is billed. Staff set this when they create the account and can change it later:
  - **Each branch pays for itself.** The account has one branch. A business with three branches billed separately has three accounts.
  - **Head office pays.** The account has several branches. Each order is delivered to one branch, and the invoice goes to head office.
- An account holds: business name, billing contact name, phone, email (optional), billing address with its **state** (used by the state filters), an internal note, and active or closed.
- **Decision:** each **branch** has its own linked distributor, or none (§6.6). Branches of one head-office account can have different distributors.
- **Decision (4 Dec 2026):** this link is separate from the Phase 2 outlet link. On an outlet, Phase 2's "Linked distributor account" means the shop belongs to that distributor. Phase 3's link means that distributor **earns on this branch's orders**. Screens label them differently ("Earns on orders") and changing one never changes the other.
- **Decision:** a branch is the same record as the shop's Where To Buy outlet (Phase 2). Adding a branch means picking an existing outlet or creating one. Creating one opens the Phase 2 outlet form.
- **Decision (5 Dec 2026):** being a customer and being listed on the website are separate. An outlet can take orders while it is a draft or hidden on Where To Buy, once it has a name, town, street address and phone. Publishing it is still the Phase 2 decision. A branch belongs to one account at a time, and an outlet that is a branch cannot be deleted.
- **Proposed:** an account cannot be closed while any of its orders is neither complete nor cancelled, or while it holds unused credit (§6.5). A closed account cannot take new orders. Its history stays.
- An account with several branches cannot be switched to "Each branch pays for itself".

### 5.2 Prices

- **Decision:** supermarkets have their own price list. Each product variant has a **supermarket price** alongside the Phase 1 distributor price. The same price applies to every supermarket.
- A variant with no supermarket price cannot be put on a supermarket order.
- **Decision (5 Dec 2026):** an order keeps the prices it was entered with and is never re-priced. A later price change affects new orders only.
- Units are the Phase 1 ordering units, for example a carton of 12. **Decision (5 Dec 2026):** the Phase 1 minimums and steps do not apply. Staff can enter any whole number from 1.
- **Decision:** staff cannot change a price or give a discount on an individual order. The price list is the only source.
- Changing an order's lines keeps the prices already on it; a newly added line takes the current list price.

### 5.3 Delivery charge

- **Decision:** every supermarket order has a delivery charge. Charis decides it per order. It is Charis's cost of delivering.
- **Decision:** on a linked order, Charis decides how much of the delivery charge the distributor carries. That amount is taken off the distributor's share (§6.6). On an unlinked order, Charis carries all of it.
- Staff enter both amounts on the order: the delivery charge, and the distributor's part (from ₦0 up to the whole charge, and no more than their margin). Both can be changed with a reason before the share is paid out.
- **Decision:** the screen suggests half the charge as the distributor's part. Staff can change it.
- **Example:** the distributor would make ₦50,000 on an order. Delivery costs ₦10,000, and Charis decides the distributor carries ₦5,000. The distributor's share is ₦45,000.
- **Decision:** the delivery charge is **not** on the supermarket's invoice. It is Charis's cost, and the supermarket pays only for the goods.

## 6. Core rules: the order cycle

### 6.1 Order status

The goods and the money are tracked separately. An order has a **delivery status** and a **payment status**.

| Delivery status | Meaning | Next |
|---|---|---|
| **Invoiced** | Order entered and invoice issued | Delivery date set, Delivered (**Decision**, 5 Dec 2026, build review: Mark delivered straight from Invoiced sets the delivery date to the day delivered), Cancelled |
| **Delivery date set** | A date is set. A wrong date can be corrected | Delivered, Cancelled |
| **Delivered** | Delivered, with the date, who received it, and the quantities delivered. **Decision (5 Dec 2026):** a delivered order is never cancelled; it stays open until paid | Returns may still be recorded; undo delivery recorded by mistake (§6.1); write off the debt and undo it (§6.5) |
| **Cancelled** | Nothing delivered. Only allowed before delivery. **Decision (5 Dec 2026):** a cancelled order is never reopened; staff enter a new one | — |

| Payment status | Meaning |
|---|---|
| **Unpaid** | Nothing received |
| **Part paid** | Some money received. The supermarket still owes the rest |
| **Paid** | Money received covers the current invoice exactly |
| **Overpaid** | Charis owes the supermarket the difference (§6.5) |
| **Written off** | The debt was written off (§6.5) |
| **Cancelled** | The order was cancelled; nothing is owed |

An order is **complete** when it is delivered and the money received covers its invoice (paid or overpaid; any extra is held as the account's credit, §6.5), when it is cancelled, or when its debt is written off (§6.5). Complete orders leave the working lists but stay searchable. An invoice that falls to ₦0 (everything returned) counts as paid.

```mermaid
stateDiagram-v2
  [*] --> Invoiced: staff enter order
  Invoiced --> DeliveryDateSet: set date
  DeliveryDateSet --> DeliveryDateSet: correct date (reason)
  Invoiced --> Delivered: mark delivered (sets the date)
  Invoiced --> Cancelled: cancel (reason)
  DeliveryDateSet --> Cancelled: cancel (reason)
  DeliveryDateSet --> Delivered: mark delivered (quantities)
  Delivered --> Delivered: record return
  Delivered --> Complete: paid in full
  Delivered --> DeliveryDateSet: undo delivery (reason)
  Delivered --> WrittenOff: write off (reason)
  WrittenOff --> Delivered: undo write-off
```

- **Decision:** payments can be recorded at any time after the invoice is issued, including before delivery, because some supermarkets may pay in advance.
- **Decision (4 Dec 2026):** a payment is recorded only once the money has actually arrived: a transfer once it is in Charis's account, a cheque once it has cleared, cash once it is in hand.
- **Decision:** there are no payment terms or due dates. The "Who owes us" list shows how many days each invoice has been unpaid since delivery, oldest first. It shows no overdue flags or reminders.
- **Decision (5 Dec 2026):** a delivery date can be any date from today. The Phase 1 seven-day lead time does not apply.

### 6.2 Entering an order

Staff pick the account and the branch, then add products and quantities. The screen shows the invoice total at supermarket prices the delivery charge and, for a linked branch, the distributor's part of it and their share. Saving issues **invoice version 1** straight away.

Staff can also type the **supermarket's order number (LPO)**, the number on the supermarket's own purchase order, when entering the order or later. It is optional plain text of up to 60 characters, kept as typed (trimmed), with no format rules. It prints on the invoice when set, and staff can search orders by it (owner, 6 December 2026: "we will provide what ever number is needed for the supermearket").

### 6.3 Changing an order before delivery

Staff can change the products and quantities before delivery, giving a reason. Each change issues a new invoice version, and the old one is marked replaced. **Decision (5 Dec 2026):** once any money has been recorded on the order, its lines can no longer be changed; extra goods go on a new order. An order is never moved to another branch or another distributor; if it was entered wrongly, staff cancel it before delivery and enter it again.

**Cancelling a prepaid order:** an order paid before delivery can be cancelled; cancelling refunds everything received on it in the same step, with the refund date and a note. An order that received credit from another order cannot be cancelled until that credit move is undone.

### 6.4 Invoices change with the goods

**Decision:** the invoice follows what was actually delivered.

- **Marking delivered** asks for the quantity delivered of each line. The quantities ordered are filled in, and staff correct any that differ. If any is lower, a new invoice version is issued for what was delivered.
- **Recording a return** after delivery (damaged, expired, refused) needs the product, quantity and reason. It issues a new invoice version.
- Each version keeps its lines, prices, total, reason, date and who issued it. The old version is kept and marked replaced. Only the current version is owed, and only it can be downloaded to send; replaced versions can be read in the admin but not downloaded. A cancelled order's current version is a ₦0 "Cancelled. Nothing is owed. Do not pay the earlier invoice." PDF that staff can send.
- Staff can **issue an updated copy** of the current invoice with the same lines, with a reason. They use it after payments, so the PDF shows what has been received, and when Charis's bank account changes (§6.4a). A copy is out of date once the money received has changed since it was issued: it is listed in "Invoices needing a new version" and cannot be downloaded until an updated copy is issued (owner, 6 December 2026). The same holds when the LPO number changes after the copy was issued: the copy keeps the number it was issued with, and staff issue an updated copy that shows the new one (owner, 6 December 2026).
- An invoice can never go below zero. A return cannot exceed what was delivered.

**Proposed:** the invoice PDF uses the Phase 1 invoice look and the same locked Charis bank account (ARCHITECTURE §5.5). It shows what had been received when the version was issued.

### 6.4a Charis's bank account changes

As in Phase 1, an invoice may show Charis's account only while that account is the one in force. When it changes, every supermarket invoice with something still owed appears in "Invoices needing a new version", and its old PDF can no longer be downloaded. Staff issue an updated copy of each and send it. The same list also holds copies whose money received has changed since they were issued (§6.4) (owner, 6 December 2026). The transfer narration is the account's reference and the invoice number, for example `CHR-S-00012 CHR-INV-00456`. **Decision:** supermarket invoices continue the same invoice number series as distributor invoices, so no number is used twice.

### 6.5 Payments

- Staff record each payment against an invoice: method (bank transfer, cash or cheque), date, amount and, for a bank transfer, the bank reference. A transfer needs the "I checked the bank and this money has arrived" tick; a cheque needs the drawer bank, its cheque number and the "This cheque has cleared" tick, and one cheque from one bank can be recorded only once. A transfer with no reference is recorded as in Phase 1, with the payer's name, the statement line and a reason (ARCHITECTURE §7.4).
- **Decision:** part-payments are allowed. Each one is added to what was received. The balance shows what is still owed.
- **Decision (5 Dec 2026):** a bank reference already used on any other invoice, distributor or supermarket, is refused unless staff confirm that one transfer covered both, as in Phase 1 (ARCHITECTURE §7.4).
- One transfer that pays several invoices of the same account is recorded once per invoice with the same reference, each naming the others as "also paid by this transfer"; their parts may not add up to more than the bank credit.
- A wrong payment is corrected or removed with a reason. The original is kept. A payment cannot be removed while credit from it has been moved to another order or refunded; undo those first.
- **Overpaid (Decision, 4 Dec 2026):** when a return or a payment leaves more received than the invoice, the order is complete and the extra becomes the account's **credit**, shown as "Charis owes ₦X" on the account and the order. Staff either record a **refund** of it (money sent back) or **apply** it to another order of the same account, with a reason. Applying credit counts as money received on that order. Both are recorded and can be undone with a reason.
- A refund or an applied credit recorded by mistake can be removed with a reason. The original is kept.
- **Receipt (owner, 6 December 2026: "we can have a reciept...").** Once an invoice is paid in full, staff can download a receipt PDF from the order page and send it themselves, as supermarkets have no login. It is numbered from the invoice ("Receipt for CHR-INV-…"); there is no new number series. It shows Charis's name and contact, the account and branch, the invoice number and the LPO number if set, each payment (date, method, reference, amount), the total paid, "Paid in full" and the date it was paid in full, and Charis's TIN if saved. Keep it simple: no receipt while anything is owed or the invoice is overpaid, and none for a cancelled or written-off order or one with a refund or credit moved out of it. If the LPO number changed since the current copy was issued, staff issue an updated copy first.
- **No delivery note (owner, 6 December 2026: "no delivery note").**
- **Write-off (Decision, 5 Dec 2026):** when a supermarket will never pay a delivered order, staff write the debt off with a reason. The order is complete and leaves Who owes us; the linked distributor's share is not paid, because the supermarket never paid. A write-off can be undone with a reason if the money later arrives. **Decision (5 Dec 2026):** staff never add goods to an order after money has been recorded on it, so a write-off only ever concerns an order whose share was never due. While an order is written off nothing else about its money or goods can be recorded; staff undo the write-off first. No copy of its invoice can be downloaded or made again while it is written off; undoing the write-off makes the current copy downloadable again if its money and bank account are still current (owner, 6 December 2026).

### 6.6 Distributor share

- **Decision:** the distributor's margin on an order line is **(supermarket price − distributor price) × quantity**. The same rule applies to every distributor.
- **Decision:** the order's share is **the total margin of its lines, less the distributor's part of the delivery charge** (§5.3).
- **Decision:** the share is worked out on the **current invoice**, so it follows short deliveries and returns.
- Both prices are copied onto the order when it is entered, so later price changes do not move the share.
- **Decision (5 Dec 2026):** a line where the supermarket price is not above the distributor price earns nothing. A share is never negative: the distributor's part of the delivery charge cannot be set above the margin when it is entered or changed. **Decision (5 Dec 2026, build review):** if a short delivery or a return later lowers the margin below the part already set, the part counts only up to the margin and the share is ₦0; the portal says "limited to your margin". The price screen warns when a supermarket price is not above the distributor price.
- **Decision:** the link is on each **branch**, so branches of the same account can have different distributors, or none. An order copies its branch's link when it is entered. Changing a branch's link affects new orders only, and **(Decision, 5 Dec 2026)** the old distributor's shares on that branch's orders not yet paid out are forfeited, as for a closed distributor. Saving the same distributor again changes nothing. A branch cannot be removed while any of its shares is unpaid.
- Only an **approved** Phase 1 distributor can be linked.
- **Decision (4 Dec 2026): closed or unlinked distributors are not paid.** When a distributor's account is closed, every share of theirs not yet paid out — pending or due — is **forfeited** to Charis. An order entered for a branch whose linked distributor is closed earns no share. **Decision (5 Dec 2026):** if Charis decides to pay a closed distributor anyway, staff pay outside the app and record the payout; that share is then paid out, not forfeited. Staff see a note on the branch to link another distributor or none. The close screen shows what will be forfeited before staff confirm.
- **Decision (5 Dec 2026, changed by the owner, 6 December 2026):** when a restore gives orders back to a distributor, staff type each order's distributor part (at most the delivery charge and the margin); nothing is filled in. The confirmation lists the orders and parts, and the restore is refused if the orders it would give back differ from that list.
- **Decision (5 Dec 2026):** a distributor closed by mistake, or as a step in a Phase 1 procedure (for example changing a lost email address), can have the shares forfeited by that close **restored** by staff once the account is reopened, with a reason. Restoring also gives the distributor back to unpaid orders entered for their branches while they were closed. Otherwise forfeited shares stay forfeited.
- **Decision (5 Dec 2026):** a branch unlinked by mistake can have the shares that unlink forfeited restored the same way.
- Shares already paid out are never affected by a close, an unlink or a write-off.
- **Decision (5 Dec 2026): distributors never owe Charis.** A return after a share was paid out is taken off that distributor's next payout. If no payout follows (for example the distributor was closed), staff settle it outside the app and nothing is chased in the system.
- **Example:** 10 cartons at a supermarket price of ₦24,000 and a distributor price of ₦20,000. Invoice ₦240,000; margin ₦40,000. Delivery costs ₦6,000 and Charis decides the distributor carries ₦3,000, so the share is ₦37,000. Only 8 cartons are delivered, so the invoice becomes ₦192,000, the margin ₦32,000 and the share ₦29,000. The supermarket pays ₦100,000, and the share stays **pending**. It pays the remaining ₦92,000, and the share of ₦29,000 becomes **due**.

### 6.7 When the distributor is owed, and payouts

| Share status | When |
|---|---|
| **Pending** | The invoice is not yet paid in full |
| **Due** | **Decision:** money received (less refunds) is at least the current invoice total |
| **Paid out** | Included in a recorded payout |
| **Adjusted** | **Decision:** a return after the share was paid out. The difference is taken off the distributor's next payout, with the reason shown to the distributor |
| **Forfeited** | **Decision (4 Dec 2026):** the distributor's account was closed, or the branch was unlinked, before this share was paid out, or the debt was written off. The money is Charis's |

**Decision (4 Dec 2026):** a share is due as soon as the money received covers the current invoice (paid in full or above), whether or not the goods have been delivered.

- A due share goes back to pending if a payment is removed or a refund leaves the invoice short. **Decision (4 Dec 2026):** payments are recorded only once the money has arrived (§6.1), so removing one after its share was paid out claws nothing back; only a return after a payout is taken off the next payout.
- **Decision (5 Dec 2026):** staff pay the distributor outside the app, then record a **payout** of what they sent: the distributor, the due shares it covers, the adjustments, the account it was sent to, date, method and bank reference. The payout amount is the sum of these. **Decision (5 Dec 2026, owner):** because the money has already gone, a payout is always recorded: also for a closed distributor, when no trusted number was set, when a different number was called, or when no payout account was saved (staff then type the account it was sent to). There is no exception queue. A share can be paid out only once, and a payout line is never more than the share still unpaid. If the payout account changed after the call, the payout records the account that was actually paid.
- **Decision (5 Dec 2026, owner):** a payout recorded with a mistake (amount, reference, date or method) is corrected with a reason, keeping the original. There is one staff role today (admin), so an admin corrects it directly; when a staff role is added, a staff member's correction will need an admin's approval. **Decision (owner, 5 December 2026):** a correction must leave at least one share; one that would leave none is refused, and staff void the payout instead.
- **Decision (owner, 5 December 2026; revised by the owner, 6 December 2026):** staff can **void** a whole payout recorded by mistake, giving a reason. **Decision (owner, 6 December 2026):** Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (it is corrected instead) (revised on 6 December 2026: money the distributor did receive is now voided with "got this money", below). A voided payout stays listed, marked voided with its reason, for staff and for the distributor. Its shares become due again and can go in a later payout, except that a closed or unlinked distributor's shares stay forfeited. **Decision (owner, 6 December 2026, "Void, then choose"; this replaces the single tick):** voiding a payout record needs a reason, and staff choose what happens to its shares: "{name} did not get this money": the shares become due again, as above; or "{name} got this money; the record was wrong": the payout record is removed, and its shares stay settled, so the distributor never sees them as owed.
- **Decision (owner, 5 December 2026):** an adjustment that is held (no later payout covered it) can be marked **Settled by hand** by staff with a note, once it has been settled outside the app. It is then no longer owed and leaves later payouts and the payout figures. The note is for staff; the distributor sees the adjustment as settled. **Decision (owner, 6 December 2026, revised later the same day):** staff can mark **any** share "Settled outside the site" with a note, for example paid another way, or waived; this covers a due share as well as a held negative adjustment (the earlier "Settled by hand"). A settled share never shows as "Due to you", and it drops out of payouts and the admin due tiles. Staff can undo any settlement with a reason. While a settlement is active, voiding or correcting a payout that covers the order and voiding one of its returns are refused, and the screens say so beside the action; undoing the settlement removes that lock. Every change is kept in the history, and settlement rows are never deleted. A later return on the same order holds only its own new shortfall. The owner's rule behind both: "make sure no time the records show to the distributor we owe them when we dont.. we need to be able to edit records when we need to."
- Every adjustment owed is shown on the payout screen, ticked, and included in the payout. **Decision (5 Dec 2026, build review):** staff untick one only to record money already sent without it; it then stays owed and comes off a later payout, and if no later payout follows it is settled outside the app. If one is missed (for example it appeared after the screen opened), it stays owed and comes off the next payout. The total can never go below zero. If adjustments are larger than the shares due, they wait for later shares.
- **Decision:** the distributor keeps their **payout bank account** in the portal (bank, account name, account number). It is always there for staff to see.
- **Decision:** staff **confirm by phone before every payout.** The payout screen asks for the number called and the tick "I phoned {distributor} on {number} and confirmed this account"; the account paid and the number called are copied onto the payout.
- **Decision (4 Dec 2026), guarding against someone else changing the account:**
  - Changing the payout account or the profile phone number needs the distributor to sign in again first.
  - Staff phone the **trusted number**: the number Charis has confirmed for this distributor (set at approval, and moved only by staff; for distributors approved before this phase, staff confirm and set it before their first payout). A phone changed in the portal since then is shown beside it but is not the one to call.
  - **Decision (5 Dec 2026):** when a distributor really has a new phone, staff check it another way (by calling the trusted number if it still works, or in person or by video), then mark the new number trusted with a reason. The distributor is emailed.
  - When the payout account or the phone changed since the last payout, the payouts screen shows "Changed on {date}" until the next payout.
  - The distributor is always emailed when either changes. The email names no account number.
- There is one staff role and payouts are sent by hand from the bank, so no second approver is needed.

## 7. Staff admin requirements

A new **Supermarkets** section in the side nav, with **Accounts**, **Orders**, **Who owes us** and **Distributor payouts**. Desktop first. The order screens and payment recording must also work on a phone.

### FR-30: Supermarket accounts

- **AC-30.1:** Staff can create, edit, close and reopen accounts (§5.1), choosing whether each branch pays or head office pays.
- **AC-30.2:** Each account gets a permanent reference, for example `CHR-S-00012`.
- **AC-30.3:** Adding a branch picks an existing outlet or creates one through the Phase 2 outlet form. An outlet already on another account cannot be added.
- **AC-30.4:** A business name that matches another account (ignoring case, spaces and punctuation), or a phone that matches another account's or branch's, shows a warning that staff must confirm, when an account is saved and when a branch is added.
- **AC-30.5:** The account page shows its branches, each with its linked distributor, its orders, balance and a **statement**: every invoice, payment and refund in date order, with the running balance.
- **AC-30.7:** Staff link each branch to an approved distributor, or none ("Earns on orders"), and can change it (affects new orders; the old distributor's unpaid shares on this branch are forfeited, §6.6). It is separate from the Phase 2 outlet link.
- **AC-30.6:** Every change is recorded with who made it, when, and the old and new values.

### FR-31: Supermarket prices

- **AC-31.1:** Staff set the supermarket price per product variant in Settings, beside the distributor price.
- **AC-31.2:** A warning appears when a supermarket price is not above the distributor price (§6.6).
- **AC-31.3:** Price changes are recorded in the change history, as in Phase 1.

### FR-32: Enter and change an order

- **AC-32.1:** Staff pick an active account, one of its branches, and products and quantities, and enter the delivery charge and, for a linked branch, the distributor's part of it (§5.3). The total and the share are shown before saving.
- **AC-32.2:** Saving issues invoice version 1. A double-click or a repeated save creates one order.
- **AC-32.3:** Before delivery and before any money is recorded, lines can be changed with a reason. Each change issues a new invoice version (§6.3).
- **AC-32.4:** A save from a screen that is out of date is refused with "Changed by … at …, reload" and keeps what was typed.
- **AC-32.5:** Cancelling needs a reason and is allowed only before delivery and while none of its share has been paid out. Anything received is refunded in the same step (§6.3).
- **AC-32.6:** The delivery charge and the distributor's part can be changed with a reason before the share is paid out. The distributor's part cannot be more than the charge or the margin.
- **AC-32.7:** Staff can enter the supermarket's order number (LPO) when entering the order and change or clear it later, except on a cancelled or written-off order. It is shown on the order page and the order list, and the order list search finds it (§6.2) (owner, 6 December 2026).

### FR-33: Delivery

- **AC-33.1:** Staff set a delivery date from today onwards, and can correct a wrong date with a reason.
- **AC-33.2:** Marking delivered records the delivery date (not in the future), who received it, and the quantity delivered per line. Less than ordered issues a new invoice version (§6.4).
- **AC-33.3:** A delivery recorded by mistake can be undone with a reason, if no return and no payout of its share has been recorded since.
- **AC-33.4:** Staff can record a return after delivery (§6.4).
- **AC-33.5:** A list of orders to deliver, by date, with the branch address and phone.
- **AC-33.6:** Staff can write off a delivered order's unpaid debt with a reason, and undo it (§6.5).

### FR-34: Invoices

- **AC-34.1:** The current invoice version has a PDF that staff can download and send to the supermarket. Staff can issue an updated copy with the same lines (§6.4).
- **AC-34.2:** The PDF shows the account, the branch delivered to, the version number and issue date, the lines, the total, what had been received when it was issued, the amount due, the copy's paid line ("Paid in full. Nothing is owed on this invoice." when nothing is due; otherwise "This copy shows payments received up to {date}. If you have paid since then, ask Charis for an updated copy before paying."), and Charis's bank account when something is due (§6.4). The branch is "Deliver to" or "Delivered to" as at the copy's issue date. A later version also shows the first issue date, the version it replaces and what changed (owner, 6 December 2026). "Paid" when nothing is due. No delivery charge appears on it.
- **AC-34.3:** Replaced versions stay in the admin, marked replaced, and cannot be downloaded.
- **AC-34.4:** When Charis's bank account changes, supermarket invoices with money owed are listed for an updated copy and their old PDFs cannot be downloaded (§6.4a). The same holds for a copy whose money received has changed since it was issued (§6.4). While an order is written off, no copy of its invoice can be downloaded (owner, 6 December 2026). The same holds for a copy whose LPO number has changed since it was issued (owner, 6 December 2026).
- **AC-34.5:** The supermarket invoice PDF shows "LPO number" when the order has one; a later version whose LPO number changed lists it under "What changed" (owner, 6 December 2026).
- **AC-34.6:** Once an invoice is paid in full, staff can download a receipt PDF from the order page (§6.5). It is not offered while anything is owed, and not for an overpaid, cancelled, written-off or refunded order (owner, 6 December 2026).
- **AC-34.7:** Admin saves Charis's TIN once in Settings, as an optional field recorded in the change history. Supermarket invoices issued while it is saved, and every receipt made while it is saved, print it; when it is empty it is left off. A TIN change, like the other seller details, does not make issued copies out of date (owner, 6 December 2026: "TIN, we will input that when needed. our ADMIN can save that to the system if we have one."; "Charis's TIN only").

### FR-35: Payments and who owes us

- **AC-35.1:** Staff record payments, part-payments, corrections and refunds (§6.5), and apply an account's credit to another of its orders. Every amount field starts empty. A payment is recorded only once the money has arrived.
- **AC-35.2:** **Who owes us** lists every account with money owed on delivered orders: total owed, number of unpaid invoices, oldest unpaid delivery and days since (the delivery day counts as 0, in Lagos time). Sorted by oldest first. It can be filtered by the account's state and by the branches' linked distributor.
- **AC-35.3:** The admin home shows the total owed by supermarkets, the total owed to distributors (due, not yet paid out), orders to deliver this week (delivery date from today to today + 6, Lagos time), and the queues listed in ARCHITECTURE §11.
- **AC-35.4:** Recording a payment that makes an invoice paid in full shows that the linked distributor's share is now due.

### FR-36: Distributor payouts

- **AC-36.1:** **Distributor payouts** lists each distributor with shares due, pending and adjustments, and the amount payable now.
- **AC-36.2:** Recording a payout (§6.7) needs the shares it covers, the account it was sent to, date, method, reference, the number called and the phone tick. It is always recorded once the money has gone (§6.7). It is refused only if a line is for another distributor's order, is more than the share still unpaid, or the amounts do not add up. A payout recorded with a mistake is corrected with a reason, keeping the original.
- **AC-36.5:** Each adjustment taken off a payout shows its order and reason, to staff and to the distributor.
- **AC-36.3 (Decision, owner, 5 and 6 December 2026):** A payout recorded by mistake can be voided with a reason and one of two choices (owner, 6 December 2026, replacing the tick): "{distributor name} did not get this money" (it never went out, or it went to someone else and staff recover it outside the site): the payout stays visible, marked voided with its reason, to staff and to the distributor, its shares become due again and can go in a later payout (a closed or unlinked distributor's shares stay forfeited), and the distributor is emailed (the existing "payout voided" email); or "{distributor name} got this money; the record was wrong": the payout record is removed and its shares stay settled outside the site, so the amount owed does not change and nothing is shown as owed; no email. A correction that would leave no share is refused, beside the amounts, with a pointer to Void. A payout covering an order with an active settlement cannot be voided or corrected until the settlement is undone.
- **AC-36.8 (Decision, owner, 5 and 6 December 2026):** Staff can mark a due share or a held adjustment "Settled outside the site" with a note (§6.7). The screen says what will happen and asks for the destructive confirmation. Staff can undo a settlement on the order page with a reason; the settlement stays in the history, marked undone.
- **AC-36.6:** Staff can mark a distributor's new phone as trusted, with a reason (§6.7), and restore shares forfeited by a mistaken close or unlink (§6.6).
- **AC-36.7:** Staff record a weekly check that every bank payment to a distributor matches a recorded payout (§6.7).
- **AC-36.4:** The distributor's admin page (Phase 1) gains their linked branches, shares, payouts and payout bank account, read only (§6.7).

## 8. Distributor portal requirements

### FR-37: My supermarkets

**Decision:** linked distributors see this in the portal.

- **AC-37.1:** A **My supermarkets** page, shown only to approved distributors with at least one linked branch or one share, lists those branches (including ones with no orders yet): business name, branch, town and state, and the number of orders.
- **AC-37.2:** For each order that earns them a share: invoice number, branch, delivery status and date, payment status (unpaid, part paid, paid), the current invoice total, their margin, their part of the delivery charge, and their share and its status (§6.7).
- **AC-37.3 (Decision):** distributors never see the supermarket's contact details, payment references, internal notes, or the history of replaced invoice versions.
- **AC-37.4:** The page shows totals: waiting for the supermarket to pay, due, and paid out. "Due to you" is the net, what Charis will pay (the shares due less adjustments still owed back, never below ₦0), with "₦X due, less ₦Y owed back" under it when something is owed back (owner, 6 December 2026). When that net is above ₦0 and no payout account is saved, it says to add one under Profile.

### FR-38: Payouts in the portal

- **AC-38.1:** A list of payouts with date, amount, reference and the orders each covered.
- **AC-38.2:** The distributor adds and changes their payout bank account (bank, account name, 10-digit account number) on their profile, after signing in again. The page says "Charis will phone you to confirm this account before paying." Each change is recorded and emailed to the distributor (§6.7). Changing the profile phone also needs signing in again and is emailed.
- **AC-38.4:** Each adjustment taken off a payout shows its order and reason.
- **AC-38.3 (Decision, 4 Dec 2026):** the distributor is emailed when a payout is recorded, corrected (**Decision**, 5 Dec 2026, build review) or voided. The email gives the amount, the date and the method actually used (bank transfer, cash or cheque), and links to the portal. **Decision (owner, 5 December 2026):** it shows the last four digits of the account only for a bank transfer. **Decision (owner, 6 December 2026):** the voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason."
- **AC-38.5 (Decision, owner, 5 December 2026):** a payout account the distributor was typing is not lost when they reset their password from the "sign in again" step, or are otherwise sent through sign-in again, never kept on the server before they press Save, and cleared once saved or abandoned. **Decision (owner, 6 December 2026):** it is kept on that device as they type, for at most 1 hour from when they started typing, so an ended session, a sign-out elsewhere or a reset does not lose it; it is cleared on Save, Go back and sign-out.
- **AC-38.6 (Decision, owner, 5 December 2026):** voided payouts stay listed on Payouts, marked voided, with the reason staff gave. **(6 December 2026)** A share settled outside the site shows as "Settled outside the site" with its amount, never as "Due to you"; a payout voided because the distributor did get the money is shown under "Settled outside the site", not as withdrawn. The distributor never sees the staff note.

## 9. Notifications

- **Decision (5 Dec 2026):** supermarkets receive nothing from the platform in this phase. Staff send the invoice PDF themselves.
- **Decision (owner, 5 December 2026):** distributors are never emailed about forfeited shares, when their account is closed, a branch is unlinked or an order is written off. (Closing an account still sends the Phase 1 "account closed" email, which says nothing about shares.)
- Distributors are emailed when a payout is recorded, corrected (**Decision**, 5 Dec 2026, build review) or voided (AC-38.3), when their payout account or profile phone changes, when staff mark a new trusted phone (§6.7), and (owner, 6 December 2026) when a supermarket branch is linked to them and when money becomes due to them, using the Phase 1 email rules. The "money due" email states the net (owner, 6 December 2026): what Charis will actually pay, the shares due less any adjustments still owed back. It is not sent when that is ₦0 or less, or once it has changed (a fresh one then states the new net), so it never says Charis owes more than it does. "If this wasn't you, contact Charis now" carries Charis's contact phone and email (owner, 6 December 2026). A payout email shows only the last four digits of the account paid; the change emails show no account details.
- No staff emails. The admin home shows the totals in AC-35.3 and the orders to deliver.

## 10. Release quality requirements

- A supermarket never has a login, and nothing in this phase can be reached without signing in.
- A distributor can read only their own shares, payouts and the order details in FR-37. They cannot see other distributors' supermarkets, or any supermarket that is not linked to them.
- Shares are worked out by the database from the copied prices and the current invoice, never typed in.
- A share can be paid out only once. Every order change, payment, refund, delivery charge change and payout is recorded with who, when and why, and cannot be edited or deleted.
- A save from an out-of-date screen, or a double-click, cannot overwrite or repeat a change.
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
| Overpayments | **Decided:** dealt with by hand (revised below, 4 Dec 2026) |
| Returns after a payout | **Decided:** taken off the distributor's next payout, with the reason |
| Payout bank account | **Decided:** kept by the distributor in the portal; staff phone to confirm before every payout |
| When a share is due | **Decided 4 Dec 2026:** when the money received covers the invoice (paid in full or above), before or after delivery |
| Payments | **Decided 4 Dec 2026:** recorded only once the money has arrived; removing one after a payout claws nothing back |
| Overpayments (revised) | **Decided 4 Dec 2026:** the order completes; the extra is the account's credit, refunded or applied to its next order |
| A wrong price on an order | **Decided 5 Dec 2026 (revised):** orders are never re-priced; prices are checked when the order is entered |
| Closed or unlinked distributors | **Decided 4 Dec 2026:** not paid; their unpaid shares are forfeited to Charis |
| The two distributor links on an outlet | **Decided 4 Dec 2026:** kept separate, labelled differently |
| Payout fraud protection | **Decided 4 Dec 2026:** sign in again to change the payout account or phone; staff phone the trusted number; changes always emailed; no second approver |
| Payout email | **Decided 4 Dec 2026:** shows the last four digits of the account paid |
| A distributor closed by mistake or by a Phase 1 procedure | **Decided 5 Dec 2026:** staff can restore the shares that close forfeited, once reopened, with a reason |
| A distributor's new phone | **Decided 5 Dec 2026:** staff check it another way and mark it trusted, with a reason; emailed |
| A supermarket that never pays | **Decided 5 Dec 2026:** staff write the debt off with a reason; the distributor is not paid on it |
| Unlinking a branch | **Decided 5 Dec 2026:** the old distributor's unpaid shares on that branch are forfeited |
| Money owed by distributors | **Decided 5 Dec 2026 (revised):** distributors never owe Charis; a return after a payout comes off the next payout, otherwise it is settled outside the app |
| A branch unlinked by mistake | **Decided 5 Dec 2026 ("A"):** its forfeited shares can be restored, as for a mistaken close |
| Orders entered while a distributor was closed by mistake | **Decided 5 Dec 2026, changed by the owner, 6 December 2026:** restoring gives them the distributor back, with the part staff type for each order (no default); refused if the orders differ from the confirmation |
| A payout already sent | **Decided 5 Dec 2026 (revised):** always recorded, whatever happened before (closed distributor, no trusted number, another number called, no saved account); no exception queue. A mistake in it is corrected with a reason (by a staff member, with an admin's approval, once a staff role exists) |
| Order changes | **Decided 5 Dec 2026:** no moving an order to another branch or distributor, no re-pricing, no reopening a cancelled order, no adding goods after money is recorded, no cancelling after delivery; a wrong delivery date is simply corrected |
| Two-step confirmations | **Decided 5 Dec 2026:** the Phase 1 confirmation is used for the Phase 3 money actions (DESIGN §1) |
| The money and access rules first written as Proposed | **Decided 5 Dec 2026:** confirmed (delivery part capped at the margin and shares never negative; payouts recorded after paying; no Phase 1 minimums or lead time; draft or hidden outlets can take orders; one bank reference used once across both kinds of customer; no emails to supermarkets) |
| Build review of PR #27 | **Decided 5 Dec 2026:** the builder's choices are accepted: payouts by bank transfer, cash or cheque; a "payout corrected" email; home tiles named "Supermarket …"; the phone tick and number called required on screen, while the database records a payout already sent either way; signing in again asks for the password; when adjustments are larger than the shares due nothing is paid; a payout on a share not yet due, or a payment voided or written off after a payout, leaves the distributor's money in place; the payout records the account staff phoned about and says so if it changed afterwards; no cancelling while credit moved out of the order is in place, and no line changes once the share is paid out; a payout recorded to a typed account while one is saved is recorded and flagged; a payout correction can take off a share included by mistake; after a "changed since you opened it" refusal on a payment or refund the typed amount is kept and the screen warns that a colleague may have just recorded the same money; the payout screen offers only shares whose supermarket has paid in full, for a closed distributor too; an adjustment left out of a payout is never recovered if no later payout follows (settled by hand); "Another bank (type its name)" in the portal bank list; a cheque is recorded once |
| The distributor's part after a short delivery or return | **Decided 5 Dec 2026:** it counts only up to the new margin; the share is ₦0, "limited to your margin" (§6.6) |
| Mark delivered before a date is set | **Decided 5 Dec 2026:** allowed; it sets the delivery date to the day delivered (§6.1) |
| An adjustment on a payout | **Decided 5 Dec 2026:** included and ticked; staff untick it only to record money already sent without it, and it stays owed (§6.7) |
| Payout email method | **Decided by the owner, 5 December 2026:** the email names the method used; the last four digits of the account only for a bank transfer, in the recorded, corrected and voided emails (AC-38.3) |
| A payout account typed during a password reset | **Decided by the owner, 5 December 2026:** kept through the reset, never on the server before Save, cleared once saved or abandoned; **6 December 2026:** kept on the device as it is typed, for at most 1 hour from the first keystroke (AC-38.5) |
| Voiding a payout | **Decided by the owner, 5 December 2026:** a whole payout is voided with a reason; it stays visible as voided with its reason; its shares become due again; closed or unlinked distributors' shares stay forfeited. **Revised 6 December 2026:** Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (AC-36.3). **Revised again 6 December 2026:** Void, then choose: "{name} did not get this money" (shares due again) or "{name} got this money; the record was wrong" (the record is removed, the shares stay settled) (AC-36.3) |
| The voided payout email | **Decided by the owner, 6 December 2026:** neutral; it names the amount, method and date and points to Payouts for the reason (AC-38.3) |
| A correction that removes every share | **Decided by the owner, 5 December 2026:** refused on screen and in the database; staff void the payout instead (AC-36.3) |
| The supermarket's order number, receipt, delivery note and TIN | **Decided by the owner, 6 December 2026:** "we will provide what ever number is needed for the supermearket" (an optional LPO number on each order and its invoice, §6.2); "no delivery note"; "we can have a reciept..." (a receipt once paid in full, §6.5); "TIN, we will input that when needed. our ADMIN can save that to the system if we have one." and, asked whose TIN, "Charis's TIN only" (AC-34.7). Supermarkets have no login, so staff send these documents. Keep it simple: rare cases are blocked, not given rules |
| Forfeit emails | **Decided by the owner, 5 December 2026:** none, when closing or unlinking a distributor or writing an order off (§9) |
| A held adjustment | **Decided by the owner, 5 December 2026:** staff can mark it "Settled by hand" with a note; it is then no longer owed. **6 December 2026:** it cannot be undone; voiding or correcting a payout that covers the order, or voiding one of its returns, is refused (§6.7, AC-36.8). **Revised later on 6 December 2026:** any share or held adjustment can be marked "Settled outside the site" with a note, and any settlement can be undone with a reason, which removes the lock; settlement rows are never deleted (§6.7, AC-36.8) |

## 12. Settled on 4 and 5 December 2026

| Question | Decision |
|---|---|
| Is the delivery charge on the supermarket's invoice? | No, it is Charis's cost (§5.3) |
| Can staff change a price or give a discount on one order? | No, only the price list (§5.2) |
| Can payments be recorded before delivery? | Yes (§6.1) |
| How much do distributors see of a supermarket order? | Total, statuses, margin, delivery part and share; no contacts or payment details (AC-37.3) |
| Are supermarket and distributor invoices one number series? | Yes (§6.4) |
| What does the screen suggest as the distributor's part of the delivery charge? | Half, which staff can change (§5.3) |

Rules still marked **Proposed** are mechanics the build can settle (the invoice PDF's look, and refusing to close an account that has open orders or credit). On 5 December 2026 the owner also simplified Phase 3: rare cases are handled by hand, not by the system (the "revised" rows in §11). The owner confirmed on 5 December 2026 ("7 a") the money and access rules that were Proposed; they are now marked Decision.

The owner also answered the review of PR #26 on 4 December 2026 ("paid in full or above"; "we will have the money before we update our system"; "the order completes and refund is shown or used for the next order"; re-price from the list; "we do not pay closed distributors, or unlinked"; "keep them separate"; payout fraud protection option A; last four digits in the email). These are the rows dated 4 Dec 2026 in §11. The second review's questions were answered on 5 December 2026 ("1 a, 2 a, 3 a, 4 a, 5 a, 6 a, 7 a"), and the third review's two ("A": a mistaken unlink can be restored; and restoring after a mistaken close gives the distributor back to orders entered meanwhile), and the fourth review's three (a payout already sent whose checks fail is "Record it, flagged"; restored orders carry "Half, staff confirm"; the two-step confirmations "Approve"): the rows dated 5 Dec 2026.

The build review of PR #27 was answered by the owner on 5 December 2026 ("do all this and merge"), covering the part above the margin, Mark delivered from Invoiced, unticking an adjustment and the builder's choices listed in §11.

## 13. Definition of done

A staff member creates a head-office supermarket account with two branches, each linked to a different distributor. They enter an order for one branch with a delivery charge, deciding the distributor's part of it. They set a delivery date and mark it delivered with one carton short. The invoice and the share both drop. They record a part-payment, and the share stays pending. They record the rest, and the share becomes due. The distributor sees the order and the due share in the portal. The distributor has entered a payout account in the portal. Staff phone to confirm it, record the payout, and the distributor sees it and receives the email. A later return on that order leaves an adjustment; a second order for the same branch is delivered and paid, and the next payout is its share less the adjustment, with the reason shown. A weekly payout check is recorded. The account statement shows every step with the right running balance.

A second account, whose branch has no distributor, goes through the same cycle with no share; Charis carries the whole delivery charge.

## 14. Architecture and design

Screens and visual rules are in `docs/phase-3/DESIGN.md`, with mockups in `docs/phase-3/mockups/`. All screens use the verified styles in `docs/DESIGN.md`. How Phase 3 is built (tables, money rules, access rules, functions, tests and release order) is in `docs/phase-3/ARCHITECTURE.md`. Everything for Phase 3 lives in `docs/phase-3/`.
