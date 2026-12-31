# Charis Platform: Product Requirements

**Product Requirements Document** | Draft v3 | 30 November 2026 (with the project owner's decisions)

> **Confirmed:** the delivery lead time begins when Charis confirms payment in its bank. Uploading a receipt does not start that clock.

---

## How this document is organised

This is the one requirements document for the whole Charis platform: the public website (`apps/website`), the distributor portal (`apps/portal`), the staff admin (`apps/admin`) and the one database. `docs/PRD.md` says what to build, `docs/ARCHITECTURE.md` how it is built, `docs/DESIGN.md` how it looks, and `docs/mockups/` holds the agreed screens. The work was first written phase by phase; on 7 December 2026 the phase documents were joined here, by area (owner).

| Sections | Area | Apps | Built as | Builds on |
|---|---|---|---|---|
| §1 to §14 (core) | The platform, distributor ordering and the staff admin | portal, admin, database | Phase 1 | |
| Part W | Where To Buy | website, admin | Phase 2 | core |
| Part S | Supermarkets and distributor earnings | admin, portal | Phase 3 | core; Part W (outlets become supermarket branches) |
| Part F | For distributors, For supermarkets and Ask Charis | website, admin | Phase 4 | core; Part W (Where To Buy's look and public functions) |
| Part R | Business records | admin | Phase 5 | core; Part S (supermarket payments and payouts, which the reports read) |
| Part B | Blog | website, admin | Phase 6 | core; Part F (text rules and the public-function pattern); Part W (the draft, publish and delete-draft pattern) |
| Part H | Help in the admin and the portal | admin, portal | Phase 7 | core; Part F (Ask Charis's matching and answer rules) |

A § number with no letter is a core section; §W5 is section 5 of Part W. Requirement numbers (FR, AC, DASH, NOT, DES) are unchanged and unique across the parts. Every core rule applies to every part, and the core wins on anything shared by several parts. **Which document wins:** for the core, `docs/ARCHITECTURE.md` wins on wording and behaviour, `docs/DESIGN.md` on colour, size and state (only its verified values are used), and the mockups on layout. Where a part states its own rule, that rule applies to its screens: in Part F the PRD wins on wording and behaviour; in Parts W, S and R the written design wins over the mockups where they differ; Part B's blog home follows DESIGN §B2.1's owner decision over its mockup.

## 1. Product objective

Build a distributor ordering portal within the Charis website that supports nationwide distributor registration and the complete order lifecycle.

Distributors must be able to place orders independently. Charis must retain control over payment verification, delivery scheduling, and order completion.

The system must provide a reliable record of:

- Who ordered.
- What they ordered and at what price.
- What they owe.
- What payment they reported.
- What bank payment Charis confirmed.
- When delivery was promised.
- When delivery was completed.

An uploaded receipt is evidence submitted by the distributor. Only an authorised Charis administrator can confirm payment.

## 2. Scope and confirmed requirements

| Area | Requirement |
|---|---|
| Access | Distributor registration, sign-in, and profile management. |
| Coverage | People across Nigeria can register. |
| Ordering | Product selection, quantities, cart, and checkout. |
| Identification | Each dealer receives a permanent reference used for bank payments. |
| Invoicing | Checkout creates an unpaid invoice and provides bank-payment instructions. |
| Payment submission | Distributor uploads a receipt and reports payment against an order. |
| Notification | Charis receives an email and a notification in the admin dashboard. |
| Verification | Charis checks its bank manually and confirms payment in the system. |
| Delivery | Admin assigns a delivery date and marks the order ready for delivery. |
| Lead time | At least one week, configurable, starting from Charis payment confirmation. |
| Completion | Admin marks delivered orders as done. |
| History | Distributor and admin retain access to their relevant order records. |

Decisions made by or for the project owner on 30 November 2026 are marked. ARCHITECTURE §14 lists every one. Criteria added that day follow the original numbering.

## 3. Roles and permissions

**Decided 30 November 2026 (project owner):** there is one staff role, administrator, with no split for now.

| Capability | Distributor | Administrator |
|---|---|---|
| Edit own profile | Yes | No |
| Place an order | Own account | Not in initial scope |
| View invoices and receipts | Own orders | All orders |
| Submit payment evidence | Own orders | No |
| Confirm bank payment | No | Yes |
| Schedule and complete delivery | No | Yes |
| Manage products and prices | No | Yes |
| Set the bank account | No | Only to the account locked by the lead developer |
| Add or recover administrators | No | No (lead developer) |
| Remove an administrator's access | No | Yes, with a reason |
| Approve, decline, close or reopen a distributor | No | Yes |
| Issue a revised invoice, or a new one for what was received | No | Yes |
| Record a refund made outside the system | No | Yes |
| Remove personal data | No | No (lead developer, by hand) |

Permissions must apply to every request and file download. Hiding a button is not sufficient access control.

## 4. Core operating rules

### 4.1 Dealer identity and order identity

A distributor receives one permanent dealer reference. It does not change when they place another order or update their profile.

Each order also receives its own order number and invoice number.

Example:

- Dealer: `CHR-D-00123`
- First invoice: `CHR-INV-00456`
- Second invoice: `CHR-INV-00789`

Both payments use dealer reference `CHR-D-00123`. However, evidence and confirmed payments must be associated with the correct invoice.

The system must never assume that a dealer reference identifies a single unpaid order.

### 4.2 Invoice values

An invoice captures the prices, quantities, charges, buyer details, and payment instructions accepted at checkout.

Later changes to products, prices, addresses, or bank settings must not silently rewrite an existing invoice.

**Decided 30 November 2026:** An issued order's items, quantities and prices cannot be edited. What is owed changes only through a new invoice version made when a payment is recorded (AC-04.11). Before payment, a replacement order can be created and Charis cancels the original when asked; the screen says to contact Charis. After payment, an order that will not be delivered is closed as cancelled and refunded outside the system.

### 4.3 Payment confirmation

Payment confirmation requires a manual bank check by authorised staff.

The receipt's stated amount is the **reported amount**. The amount staff verify in the bank is the **confirmed amount**. These must be stored separately.

**Decided 30 November 2026 (project owner):** administrators check the bank, contact the distributor if needed, and decide whether to accept the payment. If the amount is less or more than the invoice, they choose to create a new invoice that replaces the old one, to wait for the balance, or to record that the customer is due a refund. Moving an order to delivery is always a manual decision. The system records the bank references; it does not match or allocate money. A bank reference is required unless an administrator reconciles the payment by hand. 

### 4.4 Delivery lead time

The start event is the system timestamp when Charis confirms the required payment.

It is **not**:

- Order creation.
- Invoice creation.
- Transfer date entered by the distributor.
- Receipt upload.
- The date printed on a receipt.

**Decided 30 November 2026:** Seven calendar days, using Nigerian time.

If payment is confirmed on 1 October at 2:00 p.m., the earliest selectable delivery date is 8 October. This is a date-based rule. A strict 168-hour appointment rule would require delivery times as well.

The configurable lead time must remain at least seven days. Admin can choose a later delivery date.

## 5. Distributor requirements

### FR-01: Register, sign in, and recover access

**Description**

A visitor selects "Become a distributor", creates an account, and completes their business profile.

Profile information (the form marks each required field with a black *):

- Contact name.
- Business or trading name (optional: if it is left blank, the contact name is saved in its place; owner, 15 December 2026).
- Email.
- Phone number.
- State or FCT.
- City/LGA.
- Delivery address.

**Decided 30 November 2026:** the email is verified before the profile and password are accepted. **Decided 30 November 2026:** Charis approves distributors before they can order; prices are hidden until approval; an approved account can be closed, which stops sign-in.

**Acceptance criteria**

- **AC-01.1:** Valid registration creates exactly one account and one unique dealer reference.
- **AC-01.2:** Registering an existing email does not create another account or reference.
- **AC-01.3:** Required fields show specific validation errors without clearing other valid entries.
- **AC-01.4:** The distributor can sign in, sign out, and reset a forgotten password through a time-limited recovery process.
- **AC-01.5:** Profile edits retain the original dealer reference and historical invoice details.
- **AC-01.6:** A distributor cannot access another account's profile, orders, invoices, or receipts.
- **AC-01.7:** If approval is required, an unapproved account cannot bypass the restriction through a direct checkout request.

- **AC-01.8:** A wrong password, an unknown email and a closed account show the same sign-in message.
- **AC-01.9:** A closed account cannot sign in or read anything, at once; it can be reopened. Its orders and history are kept. If the person paid but had not sent a receipt, the account is reopened briefly to receive it.
- **AC-01.10:** A distributor who has lost their email phones Charis, who calls the number on file and confirms them. The email is then changed by hand. The old mailbox, password, sessions, linked Google account and unused sign-in codes no longer give access; the reference, orders and invoices are kept.
- **AC-01.11:** A login is a distributor or an administrator, never both.
- **AC-01.12:** Personal data is removed on request, by hand from a checklist; order and payment records, including issued invoices, stay.

### FR-02: Browse distributor products

**Description**

The catalogue displays products available for distributor orders. Prices must be approved distributor prices, not figures copied from the forecast.

Each orderable product variant must define:

- Name and description.
- Image.
- Size or variant.
- Ordering unit.
- Price in NGN.
- Availability.
- Minimum quantity and order increment, where applicable.
- Delivery restrictions, where applicable.

**Acceptance criteria**

- **AC-02.1:** A distributor can distinguish variants and ordering units before adding an item.
- **AC-02.2:** Prices clearly identify whether they apply to a unit, pack, or carton.
- **AC-02.3:** Disabled products cannot be purchased, including through an existing cart.
- **AC-02.4:** Minimum quantities and order increments are enforced consistently in the cart and checkout.
- **AC-02.5:** A restricted product cannot be ordered for an unsupported destination.
- **AC-02.6:** Product changes do not alter previously issued invoices.

Nationwide registration does not, by itself, establish nationwide delivery eligibility for every product. Yoghurt is not sold in the portal in this release (decided 30 November 2026).

### FR-03: Cart and checkout review

**Description**

A distributor builds a cart, confirms a delivery address, and reviews the complete amount before placing the order.

**Acceptance criteria**

- **AC-03.1:** The distributor can add items, change quantities, and remove items.
- **AC-03.2:** The cart persists for the account across sign-in sessions.
- **AC-03.3:** Checkout displays item totals, delivery charges, and the final amount. (Decided 30 November 2026: no tax or discounts in this release.)
- **AC-03.4:** The final total is calculated by the system; it cannot be overridden by values submitted from the customer's browser.
- **AC-03.5:** Price, availability, quantity rules, and delivery eligibility are checked again when placing the order.
- **AC-03.6:** If those checks change the order, the customer must review the revised details before submission.
- **AC-03.7:** An unknown delivery charge must not silently become zero.
- **AC-03.8:** Repeated clicks or resubmission after a connection interruption create only one order for that checkout attempt.

### FR-04: Invoice and payment instructions

**Description**

Successful checkout creates an unpaid invoice and opens the order's payment page.

The invoice contains:

| Section | Required information |
|---|---|
| Identification | Invoice number, order number, dealer reference, issue date. |
| Seller | Approved Charis legal and contact details. |
| Buyer | Distributor business/contact details and delivery address. |
| Items | Product variant, ordering unit, quantity, unit price, line total. |
| Amounts | Subtotal, delivery charge, final NGN amount. No tax or discount lines in this release. |
| Payment | Bank name, account name, account number, dealer reference and invoice number (the transfer narration), amount due. |
| Status | Unpaid initially; payment status updated after review. |

**Acceptance criteria**

- **AC-04.1:** Each successful order has a unique invoice number.
- **AC-04.2:** The first invoice's total equals the accepted checkout total. A later version may have a different total only under AC-04.11.
- **AC-04.3:** The distributor can view the invoice in their account, and download it except when the order is closed, or is not confirmed and shows an account no longer in use (decided 30 November 2026; ARCHITECTURE §4.6).
- **AC-04.4:** Account number and dealer reference have copy controls.
- **AC-04.5:** Instructions explain that payment must be made outside the portal and proof submitted against this order.
- **AC-04.6:** Missing bank configuration prevents a payable invoice from being issued.
- **AC-04.7:** A failed invoice/order operation must not display a successful checkout.
- **AC-04.9 (added 30 November 2026):** A stored PDF of the current invoice exists before the distributor can see account details; a payment can be reported once any version's PDF has existed; the distributor and Charis can download the same file.
- **AC-04.10 (added 30 November 2026):** Account details are shown, and invoices issued, only while the administrator's account equals the one locked in the database by the lead developer.
- **AC-04.8:** Changes to bank settings flag affected unpaid invoices for staff handling rather than silently replacing their original instructions.

- **AC-04.11:** When the money received is less or more than the invoice, an administrator can create a new invoice for exactly that amount, with the reason. It replaces the old one, which Charis keeps.
- **AC-04.12:** An invoice shows what was received and what is due. With nothing due it says Paid and shows no account.
- **AC-04.13:** Revised invoices after a bank account change are issued by hand, per order.

### FR-05: Submit payment evidence

**Description**

From an unpaid order, the distributor selects "I have paid" and submits evidence.

Required information:

- Receipt file.
- Reported amount.
- Payment date.
- Payer name.

Optional information:

- Bank transaction reference.
- Explanation or note.

**File limits (decided 30 November 2026):** PDF, JPG, or PNG; up to three files; 10 MB per file.

**Acceptance criteria**

- **AC-05.1:** The submission screen clearly identifies the selected order and invoice.
- **AC-05.2:** Missing information or invalid files prevent submission and show a useful error.
- **AC-05.3:** A file-upload failure does not mark the payment as submitted.
- **AC-05.4:** Successful submission changes the order to "Payment under review", except for a cancelled order, which stays cancelled and is shown to staff (FR-07).
- **AC-05.5:** Submission creates a dashboard notification and an email notification event.
- **AC-05.6:** The customer sees that payment is awaiting bank verification.
- **AC-05.7:** Repeated submission of the same request does not create duplicate records.
- **AC-05.8:** Submitted evidence remains in history. Corrections create a new submission rather than replacing the previous one.
- **AC-05.9:** Receipt access requires permission, even if someone obtains its URL.
- **AC-05.10:** Submitting evidence cannot start the delivery clock.
- **AC-05.11:** The reported amount is above zero and at most ten times the invoice; the payment date is not in the future, nor more than 90 days before the order; the payer is required.

## 6. Admin requirements

### FR-06: Review and confirm payment

**Description**

The payment-review screen brings together everything staff need to reconcile an order:

- Distributor and dealer reference.
- Order and invoice numbers.
- Amount due.
- Reported payment amount and date.
- Receipt files.
- Previous submissions and decisions.
- Existing confirmed-payment information.

Staff check the bank outside the portal, then record their decision.

**Acceptance criteria**

- **AC-06.1:** Staff can locate an order by dealer reference, invoice number, or order number.
- **AC-06.2:** Confirmation requires the verified amount, bank credit date, and a bank transaction identifier or reconciliation note.
- **AC-06.3:** Staff must explicitly acknowledge that they checked the bank credit.
- **AC-06.4:** The system records the confirming staff member and an uneditable confirmation timestamp.
- **AC-06.5:** Accepting a payment starts the delivery lead time once: an exact payment, a new invoice, an overpayment, or going ahead without the balance. Waiting for the balance does not. A repeat does not move it. Withdrawing an accepted payment clears it, and a later acceptance starts a new one.
- **AC-06.6:** Backdating the bank credit date does not backdate the delivery-clock start.
- **AC-06.7:** Two staff members attempting confirmation simultaneously cannot create two accepted confirmations.
- **AC-06.8:** A previously allocated bank transaction cannot confirm another invoice through the standard flow.
- **AC-06.9:** Admin can request correction with a mandatory reason visible to the distributor.
- **AC-06.10:** Internal reconciliation notes remain separate from customer-visible explanations.

- **AC-06.11:** For an amount below the invoice the administrator is asked: create a new invoice, or wait for the balance? Above it: create a new invoice, or is the customer due a refund?
- **AC-06.13:** The parts taken from one bank credit may not exceed it.
- **AC-06.12:** A bank reference is required unless an administrator reconciles by hand with the payer, statement line and reason. A reference, or an unreferenced credit of the same date and whole amount, already used on another invoice needs an acknowledgement and a reason.

### FR-07: Handle payment discrepancies

**Description**

Staff must be able to record why an order cannot proceed without presenting an unresolved payment as confirmed.

| Situation | Required behaviour |
|---|---|
| Receipt uploaded but no credit located | Mark "Payment needs attention" and explain what is needed. |
| Wrong receipt | Request corrected evidence; retain the original. |
| Amount below invoice total | Ask the administrator (AC-06.11). Not delivered unless staff deliberately go ahead, with a reason; the customer then still owes the balance. |
| Anything else | Mark "other" and explain. |
| Amount above invoice total | Ask the administrator (AC-06.11). The order may go ahead; until refunded, Charis owes the customer. |
| One transfer covers several invoices | Require explicit allocation; never infer allocation from dealer reference alone. |
| Same transfer submitted twice | Prevent duplicate allocation. |
| Payment arrives for a cancelled invoice | Route to manual review; do not discard the payment report. |

**Acceptance criteria**

- **AC-07.1:** Every discrepancy records a reason, staff member, and timestamp.
- **AC-07.2:** The distributor can see the action required without seeing internal staff notes.
- **AC-07.3:** Corrected evidence returns the order to review and preserves earlier decisions.
- **AC-07.4:** An unresolved discrepancy prevents "Ready for delivery", unless staff go ahead without the balance.
- **AC-07.5:** Any correction to a confirmed payment retains the original record and the correction reason.

- **AC-07.6:** Every order has a balance: received, less refunded, less the invoice. Distributor and staff see who owes what. While waiting for the balance the distributor is asked only for the pending amount.
- **AC-07.7:** A payment that cannot be accepted has one of four situations: no payment found, wrong receipt, short payment, other. Someone who has already paid is always told not to pay again.
- **AC-07.8:** Refunds are made outside the system first, then recorded with amount and date, up to what was received. Closing an order as refunded is final; a mistake is put right in a staff note.
- **AC-07.9:** Nothing moves to delivery by itself. A payment cannot be withdrawn after delivery.
- **AC-07.10:** Every action with lasting effect (ARCHITECTURE §4.2 lists them) first repeats its names and figures and says what the distributor will be emailed.

**First-release boundary (decided 30 November 2026):** administrators resolve these manually outside the system and record the decision when they accept or flag the payment. A shared transfer is accepted on each invoice separately, naming the others.

### FR-08: Schedule delivery

**Description**

After payment confirmation, admin chooses a delivery date and marks the order "Ready for delivery".

**Acceptance criteria**

- **AC-08.1:** The system calculates the earliest date from payment confirmation and the applicable lead time.
- **AC-08.2:** An order cannot become ready without confirmed payment and an assigned date.
- **AC-08.3:** A date earlier than the calculated minimum is rejected.
- **AC-08.4:** The date appears in both customer and admin views.
- **AC-08.5:** The lead time is captured at payment confirmation. Later setting changes do not silently change this order's rule.
- **AC-08.6:** Rescheduling requires a reason and retains the old and new dates.
- **AC-08.7:** The distributor receives a notification when the date is assigned or changed.
- **AC-08.8:** A missed delivery date flags the order as overdue; it does not automatically mark it delivered. The distributor is told that the date has passed and to contact Charis.

**Decided 30 November 2026:** "Ready for delivery" means payment approved and delivery scheduled. It does not necessarily mean that products have been produced, packed, or dispatched.

### FR-09: Complete delivery

**Description**

Admin marks the order "Delivered / Done" after delivery occurs.

**Acceptance criteria**

- **AC-09.1:** Only an authorised admin can complete an eligible order.
- **AC-09.2:** Completion requires the actual delivery date.
- **AC-09.3:** A future actual delivery date is rejected.
- **AC-09.4:** The system records who completed the order and when.
- **AC-09.5:** The order leaves active delivery queues but remains searchable.
- **AC-09.6:** The invoice, payment evidence, and timeline remain accessible (download as in AC-04.3).
- **AC-09.7:** Repeated completion requests do not create repeated delivery events.

**Decided 30 November 2026:** an administrator can correct a wrong confirmation or completion with a required reason and retained history. A delivery may be recorded before the earliest date if that is what happened.

### FR-10: Administrator access and the bank account (added 30 November 2026)

- **AC-10.1:** Administrators sign in with email, password and a second code; the admin site is also behind Cloudflare Access.
- **AC-10.2:** Only the lead developer adds or recovers administrators, after speaking to them; there is no invite feature. Recovery makes every old password, session, code, device and linked sign-in useless.
- **AC-10.3:** Any administrator can remove another's access with a reason; the last one cannot be removed.
- **AC-10.4:** The bank account is locked in the database by the lead developer. Administrators can only enter the same account; otherwise no account is shown and no invoice issued.
- **AC-10.5:** Every change made with the lead developer's own functions, and every removal of an administrator, is emailed to the project owner.

## 7. Order lifecycle

| Current status | Action | Next status | Who |
|---|---|---|---|
| Awaiting payment | Submit evidence | Payment under review | Distributor |
| Payment under review | Request correction | Payment needs attention | Admin |
| Payment needs attention | Submit corrected evidence | Payment under review | Distributor |
| Payment under review | Accept the payment after the bank check | Payment confirmed | Admin |
| Payment confirmed | Assign valid date and approve delivery | Ready for delivery | Admin |
| Ready for delivery | Record actual delivery | Delivered / Done | Admin |

Payment confirmation and scheduling may be presented as one admin form, but the system must record them as separate events.

**Decided 30 November 2026:** an administrator can cancel an order awaiting payment, or one flagged with nothing received; can reopen a cancelled order; and, after refunding outside the system, closes a paid or part-paid order as refunded with the amount, which is final. Every order shows what was received and who owes what. A payment cannot be withdrawn after delivery. Invoices do not expire. ARCHITECTURE §6.2 adds the further transitions.

## 8. Dashboard and history

### Distributor dashboard

Show the next action clearly:

- Pay an invoice.
- Upload a receipt.
- Correct payment evidence.
- Wait for payment review.
- View an assigned delivery date.

Completed orders remain available through order history.

### Admin dashboard

Provide separate queues for:

- Payments awaiting review.
- Payment discrepancies.
- Confirmed payments awaiting scheduling.
- Upcoming deliveries.
- Overdue deliveries.
- Completed orders.

**Acceptance criteria**

- **DASH-01:** Queue counts reflect the underlying order states.
- **DASH-02:** Staff can filter by distributor, state, status, and date.
- **DASH-03:** Each order timeline records submission, review, confirmation, scheduling, rescheduling, and completion.
- **DASH-04:** Events include actor and timestamp.
- **DASH-05:** Customers see only their own records and customer-visible events.
- **DASH-06:** Placed, cancelled, confirmed and refunded values are reported separately.
- **DASH-07:** Each queue shows how long its oldest item has waited and highlights more than 24 hours.

## 9. Notifications

| Trigger | Recipient | Required content |
|---|---|---|
| Revised invoice ready, or "you can pay" after a bank change | Distributor | Link to the invoice and how to pay. Never account details. |
| Bank account changed | Distributors with invoices to pay | Do not pay until the new invoice arrives. |
| Payment submitted | Admin | Dealer, invoice, reported amount, link to review. |
| Correction requested | Distributor | Reason and next action. |
| Payment corrected while waiting on the distributor | Distributor | What changed and Charis's message; check the portal. |
| Payment confirmed | Distributor | Confirmation and scheduling status. |
| Delivery date assigned/changed | Distributor | Date and relevant explanation. |
| Delivered | Distributor | Completion update and order link. |
| Application, account or login email changed | Distributor | What changed and what to do. |
| Order cancelled, refunded or reopened; confirmation withdrawn; delivery corrected | Distributor | What changed. Never a request to pay for a closed order. |
| Lead developer change or administrator removed | Project owner | Who, what and when. |

Only the newest email for each order is sent: a newer email replaces one not yet sent. So later emails restate the current position, for example "Delivery date set" and "Delivered" also say the payment is confirmed. A payment correction on a confirmed order sends no email; the portal shows the new position. A failed email replaced by a newer one leaves the staff unsent list. A new order's first invoice, the receipt-received note and "new invoice, nothing more to pay" are not emailed: the distributor sees them on the site (Decision, 4 December 2026). A sent email is never resent.

**Acceptance criteria**

- **NOT-01:** Notification wording matches the saved state, checked when it is sent. A request for money or a receipt is never sent, or resent, once a newer receipt has been submitted or the amounts have changed since that request. For a closed or refunded order only the closing emails are sent.
- **NOT-02:** Email failure does not lose or reverse the business event.
- **NOT-03:** Staff can identify failed notifications and resend them.
- **NOT-04:** Dashboard review remains available even if email fails.
- **NOT-05:** Email links do not bypass account permissions.
- **NOT-06:** Private receipt files are viewed through the portal rather than exposed in public links.

## 10. Operational settings

Settings must cover:

- Approved products and variants.
- Distributor prices.
- Ordering units, minimums, and increments.
- Product availability.
- Delivery destinations and charges.
- Bank instructions.
- Delivery lead time.
- Notification recipients.
- Staff permissions.

Every change must record the actor, timestamp, and previous value. Changes must preserve historical orders.

## 11. Release quality requirements

The first release must demonstrate:

- The full customer journey on mobile and desktop.
- Receipt upload from a phone.
- Correct totals and invoice generation.
- No access to another distributor's private records.
- No duplicate orders or payment confirmations from repeated requests.
- Correct handling of simultaneous admin actions.
- Recovery from interrupted checkout or upload.
- Continued operation of the dashboard when email fails.
- A retained audit history for payment and delivery changes.
- Verified backup and restoration: Supabase's daily production backups, restored once into a separate project before launch.

## 12. Business decisions still required

All decisions are settled and listed in ARCHITECTURE §14. What remains is information only Charis can supply before live orders, listed there.

The website platform is an implementation dependency. It does not prevent us from agreeing on this PRD.

## 13. Definition of done

Charis can complete a test order from registration through delivered status using the customer and admin interfaces.

The test must demonstrate correct invoice values, receipt submission, manual bank confirmation, delivery timing from that confirmation, notifications, access restrictions, and complete history.

The release is not complete if the normal journey works but staff must edit database records to resolve routine mistakes or identify what happened to an order.

## 14. Proposed architecture and design

This section describes the proposed implementation and the required visual continuity with the existing Charis website. Technology choices remain subject to inspection of the existing source. Reusing the live website's visual identity is a confirmed requirement.

### 14.1 Existing website as the design reference

The distributor portal must feel like part of the current Charis website. Use www.foodsfromcharis.com and its existing source styles as the design reference. Before building, inspect the source and record the actual fonts, font weights, colours, spacing, component styles, and responsive behaviour. The verified values are in `docs/DESIGN.md`.

- **Typography:** Reuse the existing font families, weights, heading hierarchy, body text, and label styles.
- **Brand assets:** Reuse the approved Charis logo, colours, and product imagery. Preserve image proportions.
- **Components:** Reuse existing buttons, inputs, cards, navigation, borders, corner styles, and interaction states where suitable.
- **Layout:** Follow existing content widths, spacing, alignment, header and footer conventions.
- **Mobile:** Match the existing responsive approach while ensuring checkout, receipt upload, and order history work on a phone.

If a component is missing, create it using the same visual rules. Any proposed shadcn/ui components must be styled to match Charis; their default appearance is not the design reference.

### 14.2 Distributor and admin experience

The distributor area should provide clear navigation between products, cart, orders, and profile. Each order should show its current status and the next action. Bank details, amount due, and permanent dealer reference must be easy to find and copy. The interface must distinguish "Payment under review" from "Payment confirmed".

The admin dashboard may use denser tables, filters, and review panels while retaining the same fonts and brand identity. Payment review should show the invoice, amount due, and submitted evidence together. Delivery scheduling must show the payment-confirmation date and earliest allowed delivery date.

Keep forms readable, label every field, show errors beside the relevant input, and provide visible keyboard focus. Status must use text as well as colour. Address accessibility gaps through matching accessible components rather than copying an unusable interaction.

### 14.3 Technology

**Decided:** React, Vite and TypeScript; Supabase; Cloudflare; Resend; plain CSS; invoices made with `pdf-lib`. `CLAUDE.md` and `docs/ARCHITECTURE.md` hold the detail and replace the earlier proposal.

### 14.4 Application structure and business controls

**Decided:** two applications on one database: the distributor portal and a separate admin site (ARCHITECTURE §2).

The server and database enforce prices, permissions, valid state changes, and delivery dates. The browser must not be trusted to decide an invoice total or confirm a payment. Keep submitted receipts separate from verified bank-payment records.

Payment confirmation must save the verified payment, confirmation timestamp, applicable lead time, audit event, and notification job together. This prevents a partial update from leaving an order paid without its delivery rule or history. The delivery lead time begins only at Charis payment confirmation.

Protect distributor records with database access rules. Keep receipt files private. Send notifications through saved background jobs so an email failure does not lose the payment submission. Keep test data and production data separate.

### 14.5 Design acceptance criteria

- **DES-01:** Before implementation, document the verified fonts, colours, spacing, and reusable components from the current website and source.
- **DES-02:** Distributor pages use the verified Charis font families and approved brand assets.
- **DES-03:** New buttons, forms, and cards match the existing component styles or an explicitly approved extension of them.
- **DES-04:** Shared navigation makes the portal and public website feel connected on desktop and mobile.
- **DES-05:** Review registration, catalogue, checkout, payment instructions, order history, and admin payment review against the live website at matching viewport sizes.
- **DES-06:** At a 375-pixel mobile viewport, the distributor can complete checkout and receipt submission without clipped controls or page-wide horizontal scrolling.
- **DES-07:** Form errors, loading, empty, success, and disabled states use consistent Charis styling and clear text.
- **DES-08:** Keyboard navigation, visible focus, readable contrast, and labelled inputs work across the complete ordering journey.
- **DES-09:** The admin area retains Charis typography and colours while providing readable operational tables and review screens.
- **DES-10:** Charis reviews representative desktop and mobile screens before the portal is published.

---

## Part W: Where To Buy

Covers the website's Where To Buy page (`/where`) and the staff admin's Outlets section. Built as Phase 2. Its sections are numbered §W1, §W2 and so on; a § number with no letter is a core section of this document.

**Product Requirements Document** | Draft v6 | 6 December 2026 (v6: the website shows no shop contact details, owner, 6 December 2026, §W5.5, FR-21 and §W11; v4: roles aligned with `docs/ARCHITECTURE.md`; architecture in ARCHITECTURE Part W. v5: the five-reviewer review of PR #21 and the owner's decisions of 4 December 2026, §W11; no rule is left Proposed)

**Decision** marks something the owner has agreed; every business rule here is now decided (§W11).

---

### W1. Product objective

Help shoppers find a nearby shop that sells Charis products, and let Charis staff keep that list accurate without a developer.

- A visitor to `foodsfromcharis.com/where` searches for their **town, city or state** and sees the approved supermarkets, stores and distributors that stock Charis products there.
- Charis staff add, edit, publish and hide outlets in the **staff admin** (`admin.foodsfromcharis.com`). A published change shows on the website within 5 minutes, with no code change or redeploy.

### W2. The page today

The live **Where To Buy** page (`/where`, `src/components/WhereTo/WhereTo.jsx` in `charis-website`) lists 11 outlets, all in Port Harcourt, typed directly into the code. It has no search, and changes need a developer. The current data has problems that Phase 2 must fix rather than copy:

- "Wide Choice Supermarket" appears twice (two branches with no way to tell them apart).
- Some outlets have no phone number, or show "-".
- Two addresses are Google plus codes (`RXF5+FVR`, `V2R6+2PJ`) rather than readable addresses.
- One description is placeholder text ("A little description of the distributor").

### W3. Scope

| Area | In Phase 2 | Later |
|---|---|---|
| Public search | Search by town, city or state; filter by outlet type and product | Not planned: "near me" search and map view (would need map positions, which Charis has decided not to record) |
| Results | List of outlet cards with address, products and a directions link, and no contact details | Opening hours shown as "Open now" |
| Products | **Decision:** "Usually stocks" products per outlet, with a product filter | Live stock levels |
| Staff management | Add, edit, publish, hide, and see change history of outlets; manage towns | Bulk import from a spreadsheet |
| Link to Phase 1 | Optionally link an outlet to an approved distributor account (§W5.5) | Distributor opts in to listing from the portal |
| Feedback | "Can't find a shop near you?" link to Contact | Public "report wrong details" and "suggest a shop" forms |

### W4. Roles and permissions

**Decision:** every Charis staff account can manage the outlet list. The platform has one staff role, **admin** (ARCHITECTURE §5.2), so "admin" and "staff" mean the same accounts here.

| Capability | Public visitor | Admin (any staff account) |
|---|---|---|
| Search and view published outlets | Yes | Yes |
| View draft and hidden outlets | No | Yes |
| Add, edit, publish and hide outlets | No | Yes |
| Add and edit towns and outlet types | No | Yes |

As in Phase 1, permissions are enforced by the database on every request, and admins need their second factor (ARCHITECTURE §5.4). Hiding a menu item is not access control.

### W5. Core rules

#### W5.1 What appears on the website

An outlet appears on the public page only when **all** of these are true:

- Its status is **Published**.
- It has a name, an outlet type, a state, a town, and a street address.
- Its town is active.

Anything else (Draft, Hidden, or missing required details) never reaches the website, even if someone calls the database directly.

#### W5.2 Outlet status

| Status | Meaning | Shown on website |
|---|---|---|
| Draft | Being prepared or checked | No |
| Published | Approved by Charis and currently stocking Charis products | Yes |
| Hidden | Was published, now taken down (stopped stocking, closed, details in doubt) | No |

**Decision (4 Dec 2026):** one staff member can publish. A second-person review is not needed at this volume. Hiding is the normal way to remove an outlet; deleting is only for records created by mistake that were never published, and their history is kept (AC-27.3).

Editing a published outlet keeps it published, but a save that would break §W5.1 or §W5.3 (for example clearing the address, or typing a map code) is refused with the reason, so a live shop never silently drops off the website.

#### W5.3 Locations

- **States** are the fixed list of 36 states and the FCT. They are not editable.
- **Towns** (city, town, or LGA name as people say it) belong to a state and are managed by staff. Example: *Port Harcourt* in Rivers; *Abuja* in FCT; *Ikeja* and *Lekki* in Lagos.
- A town can have **other names** that searches also match, such as "PH" or "Port-Harcourt" for Port Harcourt.
- Town names repeat across states (Surulere is in Lagos and in Oyo), so a town is always identified by its state and name together.
- Each outlet has one state and one town, plus an optional **area or neighbourhood** (e.g. *Trans Amadi*, *GRA Phase 2*) and its street address.
- **Decision:** map positions are not recorded. "Get directions" opens maps searched by the shop's name and written address, so addresses must be full and readable. An address that contains a plus code anywhere (e.g. "RXF5+FVR, Rumuepirikom") cannot be published.

#### W5.4 Branches

Two branches of the same business are two outlets. Each must have its own address. The **branch label** (e.g. *Ada-George Road*) is shown under the name so customers can tell them apart.

#### W5.5 Contact details

- **Decision:** staff may list a shop without asking it first. No permission record is needed to publish.
- Contact details are the shop's business details only: shop phone, WhatsApp number, email, website or social page. Never a person's private number.
- **Decision (6 Dec 2026):** the website never shows a shop's contact details. Staff keep them in the admin for their own use, and the public search does not return them (owner: "in Where To Buy page we should not put the phone numbers of the supermarkets.. I don't think they would want there numbers out", then "All contact details").
- An outlet linked to a Phase 1 distributor account never copies the distributor's portal profile. Linking fills in only the business name, if the name is empty. The account's contact name, phone, email and delivery address are never copied: staff type the shop's contact details themselves. Changing the distributor's portal profile does not change the public listing.
- **Decision (4 Dec 2026):** staff can link a shop to a distributor at any time, but only to an **approved** account (not pending, declined or closed), and remove the link at any time.
- **Decision (4 Dec 2026):** when staff close a distributor's account, the close screen lists that distributor's published shops and staff choose: hide them (reason "Distributor account closed") or leave them on the website. Nothing happens on its own, and reopening the account changes nothing on the shops by itself. **Decision (4 Dec 2026):** the reopen screen lists the shops that were hidden when the account closed, each with a **Publish on website** button. Staff may publish such a shop again at any time, even while the account stays closed; the admin list notes "Linked account closed" on it.
- Website links must start with `https://`.

#### W5.6 Changes show within 5 minutes

The website reads published outlets from the database when the page loads. **Decision (4 Dec 2026):** the response may be cached for up to 5 minutes, so publishing, editing or hiding an outlet is visible on the website within 5 minutes at most. An error is never cached.

### W6. Public website requirements

#### FR-20: Search for outlets

**Description**

At the top of the Where To Buy page, a visitor types a town, city or state. As they type, suggestions show the matching towns and states that have published outlets, and up to 3 matching shop names. Choosing one (or pressing Search) shows the results.

The visitor can also pick a town, or a whole state, from a list instead of typing (Decision, owner, 5 December 2026).

**Acceptance criteria**

- **AC-20.1:** Search ignores capital letters, extra spaces, full stops and hyphens ("port harcourt", "Port-Harcourt", "PORT HARCOURT " all match).
- **AC-20.2:** A town's other names match ("PH" finds Port Harcourt).
- **AC-20.3:** Typing a state name ("Rivers", "Lagos", "FCT") shows all published outlets in that state, grouped by town.
- **AC-20.4:** Suggestions appear after 2 characters and list only towns and states with at least one published outlet, each with its outlet count, then up to 3 neighbourhoods with shops and up to 3 published shops whose names match (AC-20.8, AC-20.10). Pressing Search still recognises any active town or state, including one with no shops yet (FR-22).
- **AC-20.5:** The search result has its own web address (e.g. `/where?state=rivers&town=port-harcourt` or `/where?state=rivers`, with filters added as `&type=supermarket` or `&product=…`), so it can be shared or bookmarked and the browser Back button works. Renaming a town that has had a shop on the website does not change its address (AC-28.1).
- **AC-20.6:** Opening a shared result address shows that result straight away.
- **AC-20.9:** If the typed name is a town in more than one state (§W5.3: Surulere is in Lagos and in Oyo), the page asks which one, listing each with its state and shop count. If the start of what was typed matches several places with shops, the page lists them to choose from ("Did you mean…?"; a design detail from DESIGN §W2.6, merged with the database on 4 December 2026, not a new business rule). **Decision (5 December 2026):** shops whose name contains the typed text are listed after the places (up to 3), so one place and a matching shop also asks which; text that is exactly a place's name still goes to that place, and an exact town name in two states still asks "Which …?" with the towns only, as before (the lead's choice, not yet confirmed by the owner); a typed text that matches one shop and no place opens that shop's name search.
- **AC-20.10:** **Decision (4 Dec 2026):** a neighbourhood also finds shops: typing an area such as "Trans Amadi" shows the published shops in that area (`/where?area=trans-amadi`), and areas appear in the suggestions.
- **AC-20.7:** The search works with the keyboard alone and is announced properly by screen readers (labelled field, suggestions as a list).
- **AC-20.8:** Searching a shop's name (e.g. "Kitchen World") also finds it. **Decision (4 Dec 2026).** A shared name search uses `/where?name=…`.

#### FR-21: Show results

**Description**

Results show as a list of outlet cards for the chosen town, or grouped by town for a state.

Each card shows:

- Outlet name, and branch label if any.
- Outlet type (Supermarket, Grocery store, Distributor, ...).
- Area and street address, town, state.
- No phone, WhatsApp, email or website (**Decision**, 6 Dec 2026, §W5.5).
- "Get directions" link.
- "Usually stocks" products, as small product names (FR-23).

**Acceptance criteria**

- **AC-21.1:** Only published outlets that meet §W5.1 are shown.
- **AC-21.2:** The result header states the place and count, e.g. "9 shops in Port Harcourt, Rivers", or for a shop-name search "1 shop named 'Kitchen World'" (grouped by town when there are several).
- **AC-21.3:** **Decision:** results are sorted by area, then by name (A–Z). Outlets with no area come last in their town.
- **AC-21.4:** Filter chips for outlet type and product narrow the list without a new search. Chips show only types present in the results. If the chosen filters match no shop, the page says "No shops match these filters." with a **Clear filters** button.
- **AC-21.5:** A card shows no phone, WhatsApp, email or website, and the public search returns none of them, even when staff have saved them.
- **AC-21.6:** Withdrawn (6 Dec 2026): cards no longer show phone numbers.
- **AC-21.7:** "Get directions" opens maps in a new tab, searched by the shop's name and written address (§W5.3).
- **AC-21.8:** At a 375-pixel-wide screen, cards are readable, tap targets are at least 44 pixels high, and nothing scrolls sideways: the page does not, and filter chips wrap onto more lines rather than scrolling in a strip.

#### FR-22: No results, loading and errors

**Acceptance criteria**

- **AC-22.1:** If the town has no outlets but its state does, the page says so and shows the state's outlets: "No shops in Ikeja yet. Here are 4 in Lagos State."
- **AC-22.2:** If neither has any, the page says so plainly and offers: "Contact us" (to the Contact page) and "Become a distributor" (to the distributor portal; Phase 4 FR-42 changes this one, and the note at the foot of the page, to the website's `/distributors`).
- **AC-22.3:** If typed text matches no town, state or shop we list, the page says "We don't have shops for 'Xyzville' yet." with "Choose a town below, or contact us.", chips for the towns that have shops, and the Contact us and Become a distributor links (Phase 4 FR-42 sends this Become a distributor to the website's `/distributors`). The page never tells a shopper they misspelled a place, because the place may be real and simply not listed yet. While typing, a suggestion list with no match shows one row: "No suggestions for '…'. Press Search to see where Charis is sold." This is true whether the place is unknown or a real town with no shops yet; Search then shows the right result (AC-22.1 to AC-22.3).
- **AC-22.4:** While loading, the page shows placeholder cards rather than a blank space.
- **AC-22.5:** If the database can't be reached, the page shows a friendly message with a "Try again" button and the Contact link. It never shows a technical error.
- **AC-22.6:** Before any search, the page lists every published shop, grouped by town, with a "choose a town" list of the towns that have shops and their counts (e.g. "Port Harcourt (9)"), so a visitor never lands on an empty page and can narrow down without typing (Decision, owner, 5 December 2026, replacing the browse chips).

#### FR-23: Products stocked (Decision: included)

Staff may tick which Charis products an outlet usually stocks. Visitors can filter results by product ("Show shops with Date Fruit Syrup").

- **AC-23.1:** Products come from the Phase 1 product list. **Decision (4 Dec 2026):** staff decide by hand which products each shop usually sells; any product on the list can be ticked, and there is no separate "sold to the public" setting. A product switched off in the catalogue is not shown on shops while it is off; the tick is kept and shows again when it is switched back on (**Decision**, 4 Dec 2026).
- **AC-23.2:** The label reads "Usually stocks", never "In stock", because Charis does not track shop stock.
- **AC-23.3:** An outlet with no products ticked shows no product line and still appears when no product filter is applied.

### W7. Staff admin requirements

#### FR-24: Outlet list

**Description**

A new **Outlets** section in the staff admin lists all outlets.

**Acceptance criteria**

- **AC-24.1:** Staff can filter by status, state, town and outlet type, and search by name, phone or address.
- **AC-24.2:** The list shows name and branch (or the address when there is no branch label, so two same-named shops can be told apart), type, town and state, status, and last changed date and person. A draft shows "Missing: …" only for what stops it being published. A shop whose linked distributor account is closed shows "Linked account closed", whatever its status.
- **AC-24.3:** Counts per status are shown (e.g. Published 9 · Draft 2 · Hidden 0).
- **AC-24.4:** Each row has a "View on website" link when published.
- **AC-24.5:** The list works on a phone so staff can check details while visiting a shop.

#### FR-25: Add and edit an outlet

**Description**

Staff fill in a form and save it as a draft, or save and publish.

Fields:

| Field | Required | Notes |
|---|---|---|
| Business name | Yes | |
| Branch label | No | See AC-25.3 |
| Outlet type | Yes | From the managed list |
| Short description | No | Up to 120 characters |
| State | Yes | Fixed list |
| Town | Yes | From that state's towns; "Add a new town" inline |
| Area / neighbourhood | No | |
| Street address | Yes | |
| Phone | No | Nigerian number, checked and stored as +234 |
| WhatsApp | No | Same check |
| Email, website or social link | No | Email checked as an address; links must start with `https://` |
| Products usually stocked | No | FR-23 |
| Linked distributor account | No | Search **approved** Phase 1 distributors by name or dealer reference; fills in only the business name, if empty. Can be removed at any time (§W5.5) |
| Internal note | No | Never shown publicly |

**Acceptance criteria**

- **AC-25.1:** Missing required fields show a clear message beside the field, without clearing other entries.
- **AC-25.2:** Saving as draft is allowed with missing fields; publishing is not.
- **AC-25.3:** If another outlet has the same name in the same town, and neither has a branch label, the save is refused until staff add a branch label or confirm it is a different business. The confirmation is recorded in the history.
- **AC-25.8:** Pressing Save twice, or a save repeated after a lost connection, creates one outlet, not two. An exact repeat of your own save shows "Saved". A save from an out-of-date screen with different details is never shown as saved: it shows the stale message with your typed changes listed, even if the last change was yours.
- **AC-25.4:** A form preview shows how the card will look on the website.
- **AC-25.5:** Saving records who made the change, when, and the previous values.
- **AC-25.6:** If two staff edit the same outlet at once, the second save is refused with "Changed by … at …, reload to see their changes" rather than silently overwriting.
- **AC-25.7:** Linking a distributor does not give that distributor any new access, and does not expose their portal profile publicly.

#### FR-26: Publish and hide

**Acceptance criteria**

- **AC-26.1:** Publishing checks every rule in §W5.1 and §W5.3 on the server and refuses with a clear reason for each one that fails.
- **AC-26.2:** Hiding requires a reason: "No longer stocks Charis", "Shop has closed", "Details being checked", or "Other" with a typed explanation.
- **AC-26.3:** A published outlet appears on the website, and a hidden one disappears, on the next page load (within the cache time in §W5.6).
- **AC-26.4:** Editing a published outlet keeps it published; the new details show on the website after saving (within the cache time in §W5.6). A save that would break §W5.1 or §W5.3 is refused with the reasons (§W5.2).
- **AC-26.6:** A hidden outlet has a **Publish on website** button, with the same checks as publishing a draft.
- **AC-26.5:** **Decision (4 Dec 2026):** a never-published draft may be deleted; a published or hidden outlet cannot be deleted, only hidden. A never-published draft has a **Delete draft** button that asks to confirm. Deleting keeps the history (AC-27.3).

#### FR-27: Change history

- **AC-27.1:** Each outlet has a timeline: created, edited (which fields, old and new values), published, hidden (with reason), linked to or unlinked from a distributor (naming the account), deleted.
- **AC-27.2:** Every entry shows the staff member and time.
- **AC-27.3:** History cannot be edited or deleted by anyone, and it outlives a deleted draft. The one exception is the lead developer's personal-data removal step, done on a person's request (ARCHITECTURE §7).
- **AC-27.4:** Changes to towns and outlet types (add, rename, other names, inactive, retire) are recorded with who and when.

#### FR-28: Manage towns and outlet types

- **AC-28.1:** Staff can add a town to a state, rename it, add other names, and mark it inactive. A town is unique within its state. Once a shop in the town has been on the website, renaming keeps its web address and the state is fixed. Before that, a town added by mistake can be corrected: renaming also changes its web address, and its state can be changed (decided 4 Dec 2026, §W11).
- **AC-28.2:** A town with published outlets cannot be made inactive until those outlets are moved or hidden.
- **AC-28.3:** Towns with no published outlets never appear in public suggestions.
- **AC-28.4:** Admins manage outlet types. Starting list (**Decision, 4 Dec 2026**): Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other.
- **AC-28.5:** Outlet types are never deleted, only retired. A type cannot be retired while a published outlet uses it (as for towns, AC-28.2). Retired types aren't offered for new outlets, and an outlet of a retired type cannot be published until its type is changed.

### W8. Moving the current list across

- The 11 current outlets are loaded once as **Drafts** in Port Harcourt, Rivers, already cleaned where the fix is clear: names trimmed, a type and area for each, branch labels for the two Wide Choice shops, the placeholder description and the "-" phone removed (ARCHITECTURE §W3.2).
- Staff check each one, tick the products each shop sells, and publish.
- **Decision (4 Dec 2026):** the page goes live with the nine shops that pass. The two whose addresses are only plus codes (Wide Choice Rumuepirikom and Maryland) stay drafts until someone finds their real addresses. The page goes live only after those nine are published, so it is never empty on launch day.

### W9. Notifications

None required. **Decision:** admin and staff are responsible for checking that listings are still correct. The outlet list shows each outlet's last-changed date so they can spot old entries (AC-24.2); there are no automatic reminders.

### W10. Release quality requirements

- A visitor on a 375-pixel phone can search, filter and get directions.
- Publish, edit and hide show correctly on the website within the cache time.
- A direct database call from the website (or anyone on the internet) can read only published outlets' public fields and cannot write anything.
- Draft and hidden outlets, internal notes and linked distributor IDs never appear in any public response.
- Simultaneous edits don't overwrite each other.
- The page handles no results, a typo, and the database being unreachable.
- The website still loads and the rest of the site still works if the outlet search fails.

### W11. Business decisions

| Decision | Outcome |
|---|---|
| Who manages outlets | **Decided:** every staff account (the one admin role) |
| Ask the shop before listing | **Decided:** not required |
| Show "Usually stocks" products | **Decided:** yes, with a product filter |
| Order of results | **Decided:** area, then name |
| Map positions | **Decided:** not recorded; directions use the written address |
| Who checks listings are still correct | **Decided:** admin and staff; no automatic reminders |
| Which products can be ticked | **Decided 4 Dec 2026:** any product on the list; staff decide by hand, shop by shop |
| Who can publish | **Decided 4 Dec 2026:** one staff member alone |
| Deleting | **Decided 4 Dec 2026:** only drafts never published; history is kept |
| How fast changes show | **Decided 4 Dec 2026:** within 5 minutes |
| Search by shop name | **Decided 4 Dec 2026:** yes |
| Starting outlet types | **Decided 4 Dec 2026:** Supermarket, Grocery store, Charis distributor, Pharmacy, Open market, Other |
| Launch with all 11 shops? | **Decided 4 Dec 2026:** no; go live with the nine that pass, the two plus-code shops stay drafts |
| Distributor account closed | **Decided 4 Dec 2026:** staff choose whether its linked shops are hidden or left up; nothing automatic; reopening changes nothing |
| Linking a distributor | **Decided 4 Dec 2026:** at any time, to approved accounts only; unlinking at any time |
| Publishing a shop whose linked account is closed | **Decided 4 Dec 2026:** allowed at any time; staff decide |
| Switched-off products | **Decided 4 Dec 2026:** not shown on shops while off; the tick is kept |
| Shop email and website | **Decided 4 Dec 2026:** shown on the public card. **Replaced 6 Dec 2026:** the card shows no phone, WhatsApp, email or website (§W5.5) |
| Searching a neighbourhood | **Decided 4 Dec 2026:** matches areas too and shows that area's shops |
| Reopening a closed distributor | **Decided 4 Dec 2026:** the reopen screen lists the shops hidden by the close, with Publish on website for each |
| Same town name in two states | **Decided 4 Dec 2026:** the page asks "Which Surulere?" |
| Part of a shop name that also starts a place | **Decided 5 Dec 2026:** the shop is listed after the places in "Did you mean…?" (AC-20.9) |
| Correcting a town added by mistake | **Decided 4 Dec 2026** (asked to choose a, b or c, the owner replied "decide for number 2"; read as asking the lead to decide, and the lead chose b; the owner then confirmed b ("yup", 4 Dec 2026)): until a shop in the town has been on the website, renaming changes its web address and its state can be corrected; after that both are fixed. Towns are never deleted |

### W12. Definition of done

A staff member adds a new town and a new outlet with the products it sells, publishes it, and a visitor on a phone finds it by searching that town and gets directions. The staff member then hides it with a reason and it disappears from the website, with the full history visible in the admin.

The 11 existing Port Harcourt outlets are loaded and checked; the nine that pass are published and the two plus-code shops stay drafts (§W8). The old hard-coded list is removed from the website code.

### W13. Architecture

How Phase 2 is built (tables, access rules, functions, tests and release order) is in ARCHITECTURE Part W, so there is one source for it.

### W14. Design

Screens and visual rules are in DESIGN Part W. All screens use the verified styles in `docs/DESIGN.md`.

---

## Part S: Supermarkets and distributor earnings

Covers the staff admin's Supermarkets section and the distributor portal's My supermarkets and Payouts. Built as Phase 3. Its sections are numbered §S1, §S2 and so on; a § number with no letter is a core section of this document.

**Product Requirements Document** | Draft v19 | 6 December 2026 (v19: the supermarket's order number (LPO) on the order and its invoice, a receipt once an invoice is paid in full, Charis's TIN on supermarket invoices and receipts, and no delivery note, owner, 6 December 2026, §S6.2, §S6.4, §S6.5, AC-32.7, AC-34.5 to AC-34.7, §S11; v18: a restore after a mistaken close gives back only the orders the confirmation showed, each with the part staff type, with no default, owner, 6 December 2026; v17: the "branch linked" and "money due" distributor emails (the net figure, and a follow-up when it falls but stays above ₦0) and the contact details in "contact Charis now", §S9, and "Due to you" as the net, AC-37.4, owner, 6 December 2026; v16: out-of-date copies for both causes, no copy while written off (§S6.4, §S6.4a, §S6.5, AC-34.4), the supermarket invoice PDF's paid line, "Deliver to" before delivery, and on a later version the first issue date, the version it replaces and what changed, owner, 6 December 2026, AC-34.2; v15: the owner's decisions of 6 December 2026 that the records never show a distributor money as owed when it is not and can be edited: Void with a choice, "Settled outside the site" for any share, undo of a settlement, §S6.7, AC-36.3, AC-36.8, AC-38.6, §S11; v14: the owner's answer of 6 December 2026 on review round 2 of PR #39: the Void tick is "{name} did not receive this money", §S6.7, AC-36.3, §S11; v13: the owner's answers of 6 December 2026 on the review of PR #39: void only when the money did not go out, Settled by hand cannot be undone and blocks voids, a typed payout account kept for 1 hour on the device, a neutral void email, §S11; v12: the owner's follow-up decisions of 5 December 2026, §S11; v11: the owner's decisions on the build review of PR #27, §S11; v10: simplified with the owner on 5 December 2026: rare cases removed, staff handle them by hand, §S11; earlier drafts applied six reviews of PR #26)

Rules labelled **Proposed** are recommendations for discussion, not settled business decisions. **Decision** marks something already agreed. The open questions are collected in §S12.

---

### S1. Product objective

Let Charis staff run the whole supermarket trade cycle in the staff admin, and pay distributors who act as the middleman for a supermarket.

**Proposed outcomes** (the owner sets any targets): every supermarket delivery after go-live has an order in the admin; each month's distributor payouts match the bank statement with no repair outside the app; Who owes us is the list staff use to chase payment.

- A supermarket orders from Charis by phone, WhatsApp or in person. Supermarkets **do not have an account** and never sign in. Staff enter everything for them.
- The cycle is: **order → invoice → delivery date → delivered → paid**, then the next order. Supermarkets get their goods first and pay afterwards. This is the opposite of distributors, who pay before delivery.
- A supermarket branch can be **linked to a distributor**. Each linked order earns that distributor the difference between the supermarket price and the distributor price, less the part of the delivery charge Charis decides they carry. Once the supermarket has paid the invoice in full, Charis owes the distributor that amount. Staff confirm by phone, pay it and record the payout.
- Linked distributors see their supermarkets, their earnings and their payouts in the distributor portal.

### S2. Words used in this document

| Word | Meaning |
|---|---|
| **Supermarket account** | The business Charis invoices and collects money from. It can be a single shop or a head office. Supermarkets, grocery stores, pharmacies and any other shop can all have one. |
| **Branch** | A shop that receives deliveries. It is the same record as the shop's **outlet** in Where To Buy (Phase 2). |
| **Supermarket order** | One delivery to one branch, entered by staff. |
| **Invoice** | What the supermarket account owes for an order. When the goods change, a new version replaces the old one (§S6.4). |
| **Balance** | Money received less refunds (plus any debt written off), minus the current invoice total. Below zero, the supermarket owes Charis. Above zero, Charis owes the supermarket. |
| **Delivery charge** | What it costs Charis to deliver an order, set by staff per order (§S5.3). |
| **Distributor share** | What a linked distributor earns on an order, after their part of the delivery charge (§S6.6). |
| **Payout** | A payment from Charis to a distributor, covering one or more shares that are due (§S6.7). |

### S3. Scope

| Area | In Phase 3 | Later |
|---|---|---|
| Supermarket accounts | Staff create and edit accounts. Billing goes to each branch or to head office, chosen per account | Supermarkets sign in to see their own invoices |
| Prices | One supermarket price per product variant | Prices agreed per supermarket, discounts |
| Orders | Staff enter, edit before any money arrives, set a delivery date, mark delivered with the quantities actually delivered, record returns, cancel before delivery | Supermarkets place orders themselves |
| Invoices | Invoice PDF with Charis's bank details, downloaded by staff to send | Emailing the invoice from the admin |
| Payments | Record each payment (bank transfer, cash or cheque), part-payments, refunds. List of who owes what, oldest first. Overpayments become the account's credit, refunded or applied to its next order (§S6.5) | Payment terms, overdue reminders, statements emailed to supermarkets |
| Distributor link | Link each branch to an approved distributor, or none. Shares are worked out and become due when the invoice is paid in full | Different share rules per distributor |
| Payouts | Distributors keep their payout bank account in the portal. Staff confirm by phone, then record payouts | Paying distributors from inside the app |
| Distributor portal | "My supermarkets" page with orders, shares and payouts | Distributors entering orders for their supermarkets |

### S4. Roles and permissions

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

### S5. Core rules: accounts, branches and prices

#### S5.1 Supermarket accounts and branches

- **Decision:** each account chooses who is billed. Since 12 December 2026 (owner) this follows from the shop's outlet page: a shop that starts as a new supermarket pays for itself, and when another shop joins it, it becomes head office billing:
  - **Each branch pays for itself.** The account has one branch. A business with three branches billed separately has three accounts.
  - **Head office pays.** The account has several branches. Each order is delivered to one branch, and the invoice goes to head office.
- An account holds: business name, billing contact name (optional), phone (optional), email (optional), billing address with its **state** (used by the state filters), an internal note, and active or closed. **Decision (owner, 29 December 2026):** the billing contact and billing phone are optional, because Charis does not need them on its invoices; when blank, the invoice and receipt leave them out of the Bill to and Received from boxes.
- **Decision:** each **branch** has its own linked distributor, or none (§S6.6). Branches of one head-office account can have different distributors.
- **Decision (4 Dec 2026):** this link is separate from the Phase 2 outlet link. On an outlet, Phase 2's "Linked distributor account" means the shop belongs to that distributor. Phase 3's link means that distributor **earns on this branch's orders**. Screens label them differently ("Earns on orders") and changing one never changes the other.
- **Decision (owner, 13 December 2026, "Copy it, can change"):** when a shop starts buying from Charis, its Phase 2 linked distributor, if approved, becomes the distributor who earns on its orders. Staff can still change it on the supermarket page. Shops already buying from Charis with no one earning were filled in once from their linked distributor when this change was made.
- **Decision:** a branch is the same record as the shop's Where To Buy outlet (Phase 2). Since 12 December 2026 (owner) a shop becomes a branch only from its own outlet page (Buys from Charis), never from the account page.
- **Decision (owner, 12 December 2026, replacing the same day's "Both shortcuts" decision): a supermarket is an outlet.** There is no separate new-account form. Every outlet, of any type, has a **Buys from Charis** tick at the top of its outlet page (owner, 12 December 2026: a grocery store or minimart that orders directly can be billed too, and the section keeps the name Supermarkets); only ticked shops take orders and appear under Supermarkets, so stockists supplied only by distributors stay off those lists. Ticking it offers two choices: add the shop as a branch of a supermarket that already buys from Charis (that supermarket pays: head office billing stays), or make it a new supermarket that pays its own invoices, with the billing details (name on invoices, billing contact, phone, email, address, state) typed on the same page, filled in from the shop. The billing details are changed there too, and **Stop buying from Charis** ends it. When the last shop of a supermarket stops, its account stays open with no shops (owner, 12 December 2026), so a returning shop rejoins it and its history stays on one reference; staff close it by hand on its supermarket page. Supermarkets › Accounts becomes "Supermarkets that buy from Charis", whose **+ Add a supermarket** opens a new Supermarket outlet; each supermarket's page keeps its orders, statement, shops and Earns on orders, and sends every other change to Outlets. Underneath, the account and branch records stay as they were, so orders, invoices, balances and shares are unchanged.
- **Decision (5 Dec 2026):** being a customer and being listed on the website are separate. An outlet can take orders while it is a draft or hidden on Where To Buy, once it has a name, town and street address (**Decision**, owner, 29 December 2026: a phone is optional). Publishing it is still the Phase 2 decision. A branch belongs to one account at a time, and an outlet that is a branch cannot be deleted.
- **Proposed:** an account cannot be closed while any of its orders is neither complete nor cancelled, or while it holds unused credit (§S6.5). A closed account cannot take new orders. Its history stays.
- An account with several branches cannot be switched to "Each branch pays for itself".

#### S5.2 Prices

- **Decision:** supermarkets have their own price list. Each product variant has a **supermarket price** alongside the Phase 1 distributor price. The same price applies to every supermarket.
- A variant with no supermarket price cannot be put on a supermarket order.
- **Decision (5 Dec 2026):** an order keeps the prices it was entered with and is never re-priced. A later price change affects new orders only.
- Units are the Phase 1 ordering units, for example a carton of 12. **Decision (5 Dec 2026):** the Phase 1 minimums and steps do not apply. Staff can enter any whole number from 1.
- **Decision:** staff cannot change a price or give a discount on an individual order. The price list is the only source.
- Changing an order's lines keeps the prices already on it; a newly added line takes the current list price.

#### S5.3 Delivery charge

- **Decision:** every supermarket order has a delivery charge. Charis decides it per order. It is Charis's cost of delivering.
- **Decision:** on a linked order, Charis decides how much of the delivery charge the distributor carries. That amount is taken off the distributor's share (§S6.6). On an unlinked order, Charis carries all of it.
- Staff enter both amounts on the order: the delivery charge, and the distributor's part (from ₦0 up to the whole charge, and no more than their margin). Both can be changed with a reason before the share is paid out.
- **Decision:** the screen suggests half the charge as the distributor's part. Staff can change it.
- **Example:** the distributor would make ₦50,000 on an order. Delivery costs ₦10,000, and Charis decides the distributor carries ₦5,000. The distributor's share is ₦45,000.
- **Decision:** the delivery charge is **not** on the supermarket's invoice. It is Charis's cost, and the supermarket pays only for the goods.

### S6. Core rules: the order cycle

#### S6.1 Order status

The goods and the money are tracked separately. An order has a **delivery status** and a **payment status**.

| Delivery status | Meaning | Next |
|---|---|---|
| **Invoiced** | Order entered and invoice issued | Delivery date set, Delivered (**Decision**, 5 Dec 2026, build review: Mark delivered straight from Invoiced sets the delivery date to the day delivered), Cancelled |
| **Delivery date set** | A date is set. A wrong date can be corrected | Delivered, Cancelled |
| **Delivered** | Delivered, with the date, who received it, and the quantities delivered. **Decision (5 Dec 2026):** a delivered order is never cancelled; it stays open until paid | Returns may still be recorded; undo delivery recorded by mistake (§S6.1); write off the debt and undo it (§S6.5) |
| **Cancelled** | Nothing delivered. Only allowed before delivery. **Decision (5 Dec 2026):** a cancelled order is never reopened; staff enter a new one | — |

| Payment status | Meaning |
|---|---|
| **Unpaid** | Nothing received |
| **Part paid** | Some money received. The supermarket still owes the rest |
| **Paid** | Money received covers the current invoice exactly |
| **Overpaid** | Charis owes the supermarket the difference (§S6.5) |
| **Written off** | The debt was written off (§S6.5) |
| **Cancelled** | The order was cancelled; nothing is owed |

An order is **complete** when it is delivered and the money received covers its invoice (paid or overpaid; any extra is held as the account's credit, §S6.5), when it is cancelled, or when its debt is written off (§S6.5). Complete orders leave the working lists but stay searchable. An invoice that falls to ₦0 (everything returned) counts as paid.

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

#### S6.2 Entering an order

Staff pick the account and the branch, then add products and quantities. The screen shows the invoice total at supermarket prices the delivery charge and, for a linked branch, the distributor's part of it and their share. Saving issues **invoice version 1** straight away.

Staff can also type the **supermarket's order number (LPO)**, the number on the supermarket's own purchase order, when entering the order or later. It is optional plain text of up to 60 characters, kept as typed (trimmed), with no format rules. It prints on the invoice when set, and staff can search orders by it (owner, 6 December 2026: "we will provide what ever number is needed for the supermearket").

#### S6.3 Changing an order before delivery

Staff can change the products and quantities before delivery, giving a reason. Each change issues a new invoice version, and the old one is marked replaced. **Decision (5 Dec 2026):** once any money has been recorded on the order, its lines can no longer be changed; extra goods go on a new order. An order is never moved to another branch or another distributor; if it was entered wrongly, staff cancel it before delivery and enter it again.

**Cancelling a prepaid order:** an order paid before delivery can be cancelled; cancelling refunds everything received on it in the same step, with the refund date and a note. An order that received credit from another order cannot be cancelled until that credit move is undone.

#### S6.4 Invoices change with the goods

**Decision:** the invoice follows what was actually delivered.

- **Marking delivered** asks for the quantity delivered of each line. The quantities ordered are filled in, and staff correct any that differ. If any is lower, a new invoice version is issued for what was delivered.
- **Recording a return** after delivery (damaged, expired, refused) needs the product, quantity and reason. It issues a new invoice version.
- Each version keeps its lines, prices, total, reason, date and who issued it. The old version is kept and marked replaced. Only the current version is owed, and only it can be downloaded to send; replaced versions can be read in the admin but not downloaded. A cancelled order's current version is a ₦0 "Cancelled. Nothing is owed. Do not pay the earlier invoice." PDF that staff can send.
- Staff can **issue an updated copy** of the current invoice with the same lines, with a reason. They use it after payments, so the PDF shows what has been received, and when Charis's bank account changes (§S6.4a). A copy is out of date once the money received has changed since it was issued: it is listed in "Invoices needing a new version" while money is still owed (a fully paid order is left out of that queue unless its LPO number changed, and its order page still offers an updated copy; owner, 10 December 2026), and cannot be downloaded until an updated copy is issued (owner, 6 December 2026). The same holds when the LPO number changes after the copy was issued: the copy keeps the number it was issued with, and staff issue an updated copy that shows the new one (owner, 6 December 2026).
- An invoice can never go below zero. A return cannot exceed what was delivered.

**Proposed:** the invoice PDF uses the Phase 1 invoice look and the same locked Charis bank account (ARCHITECTURE §5.5). It shows what had been received when the version was issued.

#### S6.4a Charis's bank account changes

As in Phase 1, an invoice may show Charis's account only while that account is the one in force. When it changes, every supermarket invoice with something still owed appears in "Invoices needing a new version", and its old PDF can no longer be downloaded. Staff issue an updated copy of each and send it. The same list also holds copies whose money received has changed since they were issued, while money is still owed (§S6.4; a fully paid order is left out unless its LPO number changed, owner, 10 December 2026) (owner, 6 December 2026). The transfer narration is the account's reference and the invoice number, for example `CHR-S-00012 CHR-INV-00456`. **Decision:** supermarket invoices continue the same invoice number series as distributor invoices, so no number is used twice.

#### S6.5 Payments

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

#### S6.6 Distributor share

- **Decision:** the distributor's margin on an order line is **(supermarket price − distributor price) × quantity**. The same rule applies to every distributor.
- **Decision:** the order's share is **the total margin of its lines, less the distributor's part of the delivery charge** (§S5.3).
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

#### S6.7 When the distributor is owed, and payouts

| Share status | When |
|---|---|
| **Pending** | The invoice is not yet paid in full |
| **Due** | **Decision:** money received (less refunds) is at least the current invoice total |
| **Paid out** | Included in a recorded payout |
| **Adjusted** | **Decision:** a return after the share was paid out. The difference is taken off the distributor's next payout, with the reason shown to the distributor |
| **Forfeited** | **Decision (4 Dec 2026):** the distributor's account was closed, or the branch was unlinked, before this share was paid out, or the debt was written off. The money is Charis's |

**Decision (4 Dec 2026):** a share is due as soon as the money received covers the current invoice (paid in full or above), whether or not the goods have been delivered.

- A due share goes back to pending if a payment is removed or a refund leaves the invoice short. **Decision (4 Dec 2026):** payments are recorded only once the money has arrived (§S6.1), so removing one after its share was paid out claws nothing back; only a return after a payout is taken off the next payout.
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

### S7. Staff admin requirements

A new **Supermarkets** section in the side nav, with **Accounts**, **Orders**, **Who owes us** and **Distributor payouts**. Desktop first. The order screens and payment recording must also work on a phone.

#### FR-30: Supermarket accounts

- **AC-30.1:** Staff start a supermarket account from a shop's outlet page (Buys from Charis), edit its billing details there, and close and reopen it on its supermarket page (§S5.1). A new supermarket pays for itself; it becomes head office billing when another shop joins it (owner, 12 December 2026).
- **AC-30.2:** Each account gets a permanent reference, for example `CHR-S-00012`.
- **AC-30.3:** A shop is added to a supermarket from the shop's own outlet page, by ticking Buys from Charis and choosing the supermarket it belongs to (owner, 12 December 2026). An outlet already on another account cannot be added.
- **AC-30.4:** A business name that matches another account (ignoring case, spaces and punctuation), or a phone that matches another account's or branch's, shows a warning that staff must confirm, when an account is saved and when a branch is added.
- **AC-30.5:** The account page shows its branches, each with its linked distributor, its orders, balance and a **statement**: every invoice, payment and refund in date order, with the running balance.
- **AC-30.7:** Staff link each branch to an approved distributor, or none ("Earns on orders"), and can change it (affects new orders; the old distributor's unpaid shares on this branch are forfeited, §S6.6). It is separate from the Phase 2 outlet link.
- **AC-30.6:** Every change is recorded with who made it, when, and the old and new values.

#### FR-31: Supermarket prices

- **AC-31.1:** Staff set the supermarket price per product variant in Settings, beside the distributor price.
- **AC-31.2:** A warning appears when a supermarket price is not above the distributor price (§S6.6).
- **AC-31.3:** Price changes are recorded in the change history, as in Phase 1.

#### FR-32: Enter and change an order

- **AC-32.1:** Staff pick an active account, one of its branches, and products and quantities, and enter the delivery charge (optional: left empty it is ₦0, owner, 29 December 2026) and, for a linked branch, the distributor's part of it (§S5.3). The total and the share are shown before saving.
- **AC-32.2:** Saving issues invoice version 1. A double-click or a repeated save creates one order.
- **AC-32.3:** Before delivery and before any money is recorded, lines can be changed with a reason. Each change issues a new invoice version (§S6.3).
- **AC-32.4:** A save from a screen that is out of date is refused with "Changed by … at …, reload" and keeps what was typed.
- **AC-32.5:** Cancelling needs a reason and is allowed only before delivery and while none of its share has been paid out. Anything received is refunded in the same step (§S6.3).
- **AC-32.6:** The delivery charge and the distributor's part can be changed with a reason before the share is paid out. The distributor's part cannot be more than the charge or the margin.
- **AC-32.7:** Staff can enter the supermarket's order number (LPO) when entering the order and change or clear it later, except on a cancelled or written-off order. It is shown on the order page and the order list, and the order list search finds it (§S6.2) (owner, 6 December 2026).

#### FR-33: Delivery

- **AC-33.1:** Staff set a delivery date from today onwards, and can correct a wrong date with a reason.
- **AC-33.2:** Marking delivered records the delivery date (not in the future), who received it, and the quantity delivered per line. Less than ordered issues a new invoice version (§S6.4).
- **AC-33.3:** A delivery recorded by mistake can be undone with a reason, if no return and no payout of its share has been recorded since.
- **AC-33.4:** Staff can record a return after delivery (§S6.4).
- **AC-33.5:** A list of orders to deliver, by date, with the branch address and phone.
- **AC-33.6:** Staff can write off a delivered order's unpaid debt with a reason, and undo it (§S6.5).

#### FR-34: Invoices

- **AC-34.1:** The current invoice version has a PDF that staff can download and send to the supermarket. Staff can issue an updated copy with the same lines (§S6.4).
- **AC-34.2:** The PDF shows the account, the branch delivered to, the version number and issue date, the lines, the total, what had been received when it was issued, the amount due, the copy's paid line ("Paid in full. Nothing is owed on this invoice." when nothing is due; otherwise "This copy shows payments received up to {date}. If you have paid since then, ask Charis for an updated copy before paying."), and Charis's bank account when something is due (§S6.4). The branch is "Deliver to" or "Delivered to" as at the copy's issue date. A later version also shows the first issue date, the version it replaces and what changed (owner, 6 December 2026). "Paid" when nothing is due. No delivery charge appears on it.
- **AC-34.3:** Replaced versions stay in the admin, marked replaced, and cannot be downloaded.
- **AC-34.4:** When Charis's bank account changes, supermarket invoices with money owed are listed for an updated copy and their old PDFs cannot be downloaded (§S6.4a). The same holds for a copy whose money received has changed since it was issued (§S6.4), except that a fully paid order is left out of the list unless its LPO number changed; its order page still offers an updated copy, and its old PDF still cannot be downloaded (owner, 10 December 2026). While an order is written off, no copy of its invoice can be downloaded (owner, 6 December 2026). The same holds for a copy whose LPO number has changed since it was issued (owner, 6 December 2026).
- **AC-34.5:** The supermarket invoice PDF shows "LPO number" when the order has one; a later version whose LPO number changed lists it under "What changed" (owner, 6 December 2026).
- **AC-34.6:** Once an invoice is paid in full, staff can download a receipt PDF from the order page (§S6.5). It is not offered while anything is owed, and not for an overpaid, cancelled, written-off or refunded order (owner, 6 December 2026).
- **AC-34.7:** Admin saves Charis's TIN once in Settings, as an optional field recorded in the change history. Supermarket invoices issued while it is saved, and every receipt made while it is saved, print it; when it is empty it is left off. A TIN change, like the other seller details, does not make issued copies out of date (owner, 6 December 2026: "TIN, we will input that when needed. our ADMIN can save that to the system if we have one."; "Charis's TIN only").

#### FR-35: Payments and who owes us

- **AC-35.1:** Staff record payments, part-payments, corrections and refunds (§S6.5), and apply an account's credit to another of its orders. Every amount field starts empty. A payment is recorded only once the money has arrived.
- **AC-35.2:** **Who owes us** lists every account with money owed on delivered orders: total owed, number of unpaid invoices, oldest unpaid delivery and days since (the delivery day counts as 0, in Lagos time). Sorted by oldest first. It can be filtered by the account's state and by the branches' linked distributor.
- **AC-35.3:** The admin home shows the total owed by supermarkets, the total owed to distributors (due, not yet paid out), orders to deliver this week (delivery date from today to today + 6, Lagos time), and the queues listed in ARCHITECTURE §S11.
- **AC-35.4:** Recording a payment that makes an invoice paid in full shows that the linked distributor's share is now due.

#### FR-36: Distributor payouts

- **AC-36.1:** **Distributor payouts** lists each distributor with shares due, pending and adjustments, and the amount payable now.
- **AC-36.2:** Recording a payout (§S6.7) needs the shares it covers, the account it was sent to, date, method, reference, the number called and the phone tick. It is always recorded once the money has gone (§S6.7). It is refused only if a line is for another distributor's order, is more than the share still unpaid, or the amounts do not add up. A payout recorded with a mistake is corrected with a reason, keeping the original.
- **AC-36.5:** Each adjustment taken off a payout shows its order and reason, to staff and to the distributor.
- **AC-36.3 (Decision, owner, 5 and 6 December 2026):** A payout recorded by mistake can be voided with a reason and one of two choices (owner, 6 December 2026, replacing the tick): "{distributor name} did not get this money" (it never went out, or it went to someone else and staff recover it outside the site): the payout stays visible, marked voided with its reason, to staff and to the distributor, its shares become due again and can go in a later payout (a closed or unlinked distributor's shares stay forfeited), and the distributor is emailed (the existing "payout voided" email); or "{distributor name} got this money; the record was wrong": the payout record is removed and its shares stay settled outside the site, so the amount owed does not change and nothing is shown as owed; no email. A correction that would leave no share is refused, beside the amounts, with a pointer to Void. A payout covering an order with an active settlement cannot be voided or corrected until the settlement is undone.
- **AC-36.8 (Decision, owner, 5 and 6 December 2026):** Staff can mark a due share or a held adjustment "Settled outside the site" with a note (§S6.7). The screen says what will happen and asks for the destructive confirmation. Staff can undo a settlement on the order page with a reason; the settlement stays in the history, marked undone.
- **AC-36.6:** Staff can mark a distributor's new phone as trusted, with a reason (§S6.7), and restore shares forfeited by a mistaken close or unlink (§S6.6).
- **AC-36.7:** Staff record a weekly check that every bank payment to a distributor matches a recorded payout (§S6.7).
- **AC-36.4:** The distributor's admin page (Phase 1) gains their linked branches, shares, payouts and payout bank account, read only (§S6.7).

### S8. Distributor portal requirements

#### FR-37: My supermarkets

**Decision:** linked distributors see this in the portal.

- **AC-37.1:** A **My supermarkets** page, shown only to approved distributors with at least one linked branch or one share, lists those branches (including ones with no orders yet): business name, branch, town and state, and the number of orders.
- **AC-37.2:** For each order that earns them a share: invoice number, branch, delivery status and date, payment status (unpaid, part paid, paid), the current invoice total, their margin, their part of the delivery charge, and their share and its status (§S6.7).
- **AC-37.3 (Decision):** distributors never see the supermarket's contact details, payment references, internal notes, or the history of replaced invoice versions.
- **AC-37.4:** The page shows totals: waiting for the supermarket to pay, due, and paid out. "Due to you" is the net, what Charis will pay (the shares due less adjustments still owed back, never below ₦0), with "₦X due, less ₦Y owed back" under it when something is owed back (owner, 6 December 2026). When that net is above ₦0 and no payout account is saved, it says to add one under Profile.

#### FR-38: Payouts in the portal

- **AC-38.1:** A list of payouts with date, amount, reference and the orders each covered.
- **AC-38.2:** The distributor adds and changes their payout bank account (bank, account name, 10-digit account number) on their profile, after signing in again. The page says "Charis will phone you to confirm this account before paying." Each change is recorded and emailed to the distributor (§S6.7). Changing the profile phone also needs signing in again and is emailed.
- **AC-38.4:** Each adjustment taken off a payout shows its order and reason.
- **AC-38.3 (Decision, 4 Dec 2026):** the distributor is emailed when a payout is recorded, corrected (**Decision**, 5 Dec 2026, build review) or voided. The email gives the amount, the date and the method actually used (bank transfer, cash or cheque), and links to the portal. **Decision (owner, 5 December 2026):** it shows the last four digits of the account only for a bank transfer. **Decision (owner, 6 December 2026):** the voided email is neutral: "Charis withdrew the payout of ₦X {method}, dated {date}. See Payouts in your account for the reason."
- **AC-38.5 (Decision, owner, 5 December 2026):** a payout account the distributor was typing is not lost when they reset their password from the "sign in again" step, or are otherwise sent through sign-in again, never kept on the server before they press Save, and cleared once saved or abandoned. **Decision (owner, 6 December 2026):** it is kept on that device as they type, for at most 1 hour from when they started typing, so an ended session, a sign-out elsewhere or a reset does not lose it; it is cleared on Save, Go back and sign-out.
- **AC-38.6 (Decision, owner, 5 December 2026):** voided payouts stay listed on Payouts, marked voided, with the reason staff gave. **(6 December 2026)** A share settled outside the site shows as "Settled outside the site" with its amount, never as "Due to you"; a payout voided because the distributor did get the money is shown under "Settled outside the site", not as withdrawn. The distributor never sees the staff note.

### S9. Notifications

- **Decision (5 Dec 2026):** supermarkets receive nothing from the platform in this phase. Staff send the invoice PDF themselves.
- **Decision (owner, 5 December 2026):** distributors are never emailed about forfeited shares, when their account is closed, a branch is unlinked or an order is written off. (Closing an account still sends the Phase 1 "account closed" email, which says nothing about shares.)
- Distributors are emailed when a payout is recorded, corrected (**Decision**, 5 Dec 2026, build review) or voided (AC-38.3), when their payout account or profile phone changes, when staff mark a new trusted phone (§S6.7), and (owner, 6 December 2026) when a supermarket branch is linked to them and when money becomes due to them, using the Phase 1 email rules. The "money due" email states the net (owner, 6 December 2026): what Charis will actually pay, the shares due less any adjustments still owed back. It is not sent when that is ₦0 or less, or once it has changed (a fresh one then states the new net), so it never says Charis owes more than it does. "If this wasn't you, contact Charis now" carries Charis's contact phone and email (owner, 6 December 2026). A payout email shows only the last four digits of the account paid; the change emails show no account details.
- No staff emails. The admin home shows the totals in AC-35.3 and the orders to deliver.

### S10. Release quality requirements

- A supermarket never has a login, and nothing in this phase can be reached without signing in.
- A distributor can read only their own shares, payouts and the order details in FR-37. They cannot see other distributors' supermarkets, or any supermarket that is not linked to them.
- Shares are worked out by the database from the copied prices and the current invoice, never typed in.
- A share can be paid out only once. Every order change, payment, refund, delivery charge change and payout is recorded with who, when and why, and cannot be edited or deleted.
- A save from an out-of-date screen, or a double-click, cannot overwrite or repeat a change.
- Order entry and payment recording work on a 375-pixel phone.

### S11. Business decisions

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
| Two-step confirmations | **Decided 5 Dec 2026:** the Phase 1 confirmation is used for the Phase 3 money actions (DESIGN §S1) |
| The money and access rules first written as Proposed | **Decided 5 Dec 2026:** confirmed (delivery part capped at the margin and shares never negative; payouts recorded after paying; no Phase 1 minimums or lead time; draft or hidden outlets can take orders; one bank reference used once across both kinds of customer; no emails to supermarkets) |
| Build review of PR #27 | **Decided 5 Dec 2026:** the builder's choices are accepted: payouts by bank transfer, cash or cheque; a "payout corrected" email; home tiles named "Supermarket …"; the phone tick and number called required on screen, while the database records a payout already sent either way; signing in again asks for the password; when adjustments are larger than the shares due nothing is paid; a payout on a share not yet due, or a payment voided or written off after a payout, leaves the distributor's money in place; the payout records the account staff phoned about and says so if it changed afterwards; no cancelling while credit moved out of the order is in place, and no line changes once the share is paid out; a payout recorded to a typed account while one is saved is recorded and flagged; a payout correction can take off a share included by mistake; after a "changed since you opened it" refusal on a payment or refund the typed amount is kept and the screen warns that a colleague may have just recorded the same money; the payout screen offers only shares whose supermarket has paid in full, for a closed distributor too; an adjustment left out of a payout is never recovered if no later payout follows (settled by hand); "Another bank (type its name)" in the portal bank list; a cheque is recorded once |
| The distributor's part after a short delivery or return | **Decided 5 Dec 2026:** it counts only up to the new margin; the share is ₦0, "limited to your margin" (§S6.6) |
| Mark delivered before a date is set | **Decided 5 Dec 2026:** allowed; it sets the delivery date to the day delivered (§S6.1) |
| An adjustment on a payout | **Decided 5 Dec 2026:** included and ticked; staff untick it only to record money already sent without it, and it stays owed (§S6.7) |
| Payout email method | **Decided by the owner, 5 December 2026:** the email names the method used; the last four digits of the account only for a bank transfer, in the recorded, corrected and voided emails (AC-38.3) |
| A payout account typed during a password reset | **Decided by the owner, 5 December 2026:** kept through the reset, never on the server before Save, cleared once saved or abandoned; **6 December 2026:** kept on the device as it is typed, for at most 1 hour from the first keystroke (AC-38.5) |
| Voiding a payout | **Decided by the owner, 5 December 2026:** a whole payout is voided with a reason; it stays visible as voided with its reason; its shares become due again; closed or unlinked distributors' shares stay forfeited. **Revised 6 December 2026:** Void needs a reason and the tick "{distributor name} did not receive this money". This covers money that never went out, and money that went to someone else. In both cases their shares become due again. If the money went to someone else, staff recover it outside the app. Money the distributor did receive cannot be voided (AC-36.3). **Revised again 6 December 2026:** Void, then choose: "{name} did not get this money" (shares due again) or "{name} got this money; the record was wrong" (the record is removed, the shares stay settled) (AC-36.3) |
| The voided payout email | **Decided by the owner, 6 December 2026:** neutral; it names the amount, method and date and points to Payouts for the reason (AC-38.3) |
| A correction that removes every share | **Decided by the owner, 5 December 2026:** refused on screen and in the database; staff void the payout instead (AC-36.3) |
| The supermarket's order number, receipt, delivery note and TIN | **Decided by the owner, 6 December 2026:** "we will provide what ever number is needed for the supermearket" (an optional LPO number on each order and its invoice, §S6.2); "no delivery note"; "we can have a reciept..." (a receipt once paid in full, §S6.5); "TIN, we will input that when needed. our ADMIN can save that to the system if we have one." and, asked whose TIN, "Charis's TIN only" (AC-34.7). Supermarkets have no login, so staff send these documents. Keep it simple: rare cases are blocked, not given rules |
| Forfeit emails | **Decided by the owner, 5 December 2026:** none, when closing or unlinking a distributor or writing an order off (§S9) |
| A held adjustment | **Decided by the owner, 5 December 2026:** staff can mark it "Settled by hand" with a note; it is then no longer owed. **6 December 2026:** it cannot be undone; voiding or correcting a payout that covers the order, or voiding one of its returns, is refused (§S6.7, AC-36.8). **Revised later on 6 December 2026:** any share or held adjustment can be marked "Settled outside the site" with a note, and any settlement can be undone with a reason, which removes the lock; settlement rows are never deleted (§S6.7, AC-36.8) |

### S12. Settled on 4 and 5 December 2026

| Question | Decision |
|---|---|
| Is the delivery charge on the supermarket's invoice? | No, it is Charis's cost (§S5.3) |
| Can staff change a price or give a discount on one order? | No, only the price list (§S5.2) |
| Can payments be recorded before delivery? | Yes (§S6.1) |
| How much do distributors see of a supermarket order? | Total, statuses, margin, delivery part and share; no contacts or payment details (AC-37.3) |
| Are supermarket and distributor invoices one number series? | Yes (§S6.4) |
| What does the screen suggest as the distributor's part of the delivery charge? | Half, which staff can change (§S5.3) |

Rules still marked **Proposed** are mechanics the build can settle (the invoice PDF's look, and refusing to close an account that has open orders or credit). On 5 December 2026 the owner also simplified Phase 3: rare cases are handled by hand, not by the system (the "revised" rows in §S11). The owner confirmed on 5 December 2026 ("7 a") the money and access rules that were Proposed; they are now marked Decision.

The owner also answered the review of PR #26 on 4 December 2026 ("paid in full or above"; "we will have the money before we update our system"; "the order completes and refund is shown or used for the next order"; re-price from the list; "we do not pay closed distributors, or unlinked"; "keep them separate"; payout fraud protection option A; last four digits in the email). These are the rows dated 4 Dec 2026 in §S11. The second review's questions were answered on 5 December 2026 ("1 a, 2 a, 3 a, 4 a, 5 a, 6 a, 7 a"), and the third review's two ("A": a mistaken unlink can be restored; and restoring after a mistaken close gives the distributor back to orders entered meanwhile), and the fourth review's three (a payout already sent whose checks fail is "Record it, flagged"; restored orders carry "Half, staff confirm"; the two-step confirmations "Approve"): the rows dated 5 Dec 2026.

The build review of PR #27 was answered by the owner on 5 December 2026 ("do all this and merge"), covering the part above the margin, Mark delivered from Invoiced, unticking an adjustment and the builder's choices listed in §S11.

### S13. Definition of done

A staff member creates a head-office supermarket account with two branches, each linked to a different distributor. They enter an order for one branch with a delivery charge, deciding the distributor's part of it. They set a delivery date and mark it delivered with one carton short. The invoice and the share both drop. They record a part-payment, and the share stays pending. They record the rest, and the share becomes due. The distributor sees the order and the due share in the portal. The distributor has entered a payout account in the portal. Staff phone to confirm it, record the payout, and the distributor sees it and receives the email. A later return on that order leaves an adjustment; a second order for the same branch is delivered and paid, and the next payout is its share less the adjustment, with the reason shown. A weekly payout check is recorded. The account statement shows every step with the right running balance.

A second account, whose branch has no distributor, goes through the same cycle with no share; Charis carries the whole delivery charge.

### S14. Architecture and design

Screens and visual rules are in DESIGN Part S, with mockups in `docs/mockups/supermarkets/`. All screens use the verified styles in `docs/DESIGN.md`. How Phase 3 is built (tables, money rules, access rules, functions, tests and release order) is in ARCHITECTURE Part S. Everything for Phase 3 lives in Part S (Supermarkets and distributor earnings).

---

## Part F: For distributors, For supermarkets and Ask Charis

Covers the website's For distributors and For supermarkets pages, Ask Charis on every website page, and the staff admin's Website answers section. Built as Phase 4. Its sections are numbered §F1, §F2 and so on; a § number with no letter is a core section of this document.

**Product Requirements Document** | Draft v40 | 6 December 2026 (v40: the team's recent choices listed in §F11. v39: at most 6 Distributors answers that are on, so none drops off the For distributors page silently. v38: the long-number message names dates; a few price and registration-cost phrasings recorded as known limits. v37: the three answers await Charis or the owner's go-ahead; Contact us and Where To Buy hidden on their own pages. v36: three answers Charis must supply named as a launch gate; other forms of the joining words; a failed shop search has its own message. v35: "long" counts again; approval-time questions a known limit; Dismiss all names its choice. v34: shoppers asking which supermarket sells Charis reach Where To Buy; billing questions are not price questions; "long" is ignored in matching. v33: membership and fee questions are joining questions; billing questions (owe, balance, invoice, charged, refund) and other forms of the joining words (becoming, registered, signing, account) are not price questions, so they reach staff answers and are recorded; approval, registration and payment-time questions get the delivery answer until Charis supplies an approval time for a starting answer (a known limit; ignoring "long" broke delivery-time questions); "which supermarket sells" reaches Where To Buy; "how much do I receive" reaches the earnings answer; a town with no shops named alone; monthly counts at the month's last weekly look. v32: earnings on the invoiced quantity; the long-number rule in FR-45; town names as on Where To Buy; Where To Buy answer by town or state. v31: no bank account or phone numbers in answers; shop answers show names and areas; Tab stays in the phone box. v30: a state is named "{state} State" in the box; the admin counts the outcome. v29: a blank answer is refused; the outcome count sits in the weekly look; "sign in" and "log in" reach the joining answer; staff see a saved message. v28: earnings per product times quantity; the price answer says sign in once approved; who counts the outcome. v27: the minimum-order and payment answers say what applies to distributors and to supermarkets. v26: more price forms refused; payment questions skip the shop search; admin home deletion named. v25: what the server keeps names platform logs; the price answer's three buttons; payment terms agreed by phone. v24: the joining answer offers Distributor sign in; supermarket questions skip the shop search; launch checks in production; outcome counts tracked month on month. v23: the products answer offers Contact us; a question naming distributors skips the shop search. v22: "registration" reaches the joining answer; edits show within 10 minutes. v21: the supermarket price line fits Phase 3's one supermarket price list; the privacy line says about 90 days; one more way to ask how to pay; an outcome to watch. v20: every Where To Buy Become a distributor in AC-42.3; the privacy line's "clearly" marked as the team's; real-phone keyboard check; the calls outcome not measured. v19: staff opening the list deletes old questions again; the box line says "can't answer clearly"; every Where To Buy Become a distributor goes to `/distributors`; the plain price refusal. v18: one 90-day deletion rule; Did you mean offers Contact us and its recording is marked as the team's; payouts under Payouts; "Measure first, then ask" marked as superseded. v17: the team's choices are listed in §F11; the supermarket earnings answer says while linked; Did you mean questions are recorded for staff. v16: the team's choices under the owner's "answer all your own questions": the earnings step says while the branch stays linked; more ways to ask about joining costs; an earnings phrase removed; AA contrast checked by hand. v15: two starting answers trimmed to the 600-character limit; one other way changed; the For supermarkets top line makes no claim about shoppers. v14: earnings, active and payout-call wording match Phases 1 and 3; the portal footer links switch on at launch. v13: "active after the first paid order" applies to buying and reselling only (owner); three other ways reworded so each reaches its own answer; empty Send ignored. v12: the owner's answers after the tenth review round: registering is free, active after the first paid order; "per"/"each" numbers of 100 or more count as prices; the menu is measured before merging; the portal strip unchanged. v11: after the ninth review round: the phone menu below 1025px (owner); "up to three" Did you mean; who decided what; more ways to ask about becoming a distributor. v10: the owner's answers after the eighth review round: the price answer gains a supermarket line; the For distributors page exception confirmed; prices stay blocked in answers but quantities are allowed; the flood limit accepted. v9: after the seventh review round: Ask Charis is on the website only (roles table); How do I pay uses the dealer reference and invoice number; approved, not registered; the button is a pill. v8: after the sixth review round: the shop search before the price check; up to six searches; the delivery and minimum-order answers shown on For distributors; the invoice reference in How do I pay. v7: after the fifth review round: the delivery answer says it is for distributor orders (Phase 3 has no 7-day minimum for supermarkets); answer buttons on the For distributors page; refresh and loading rules; button labels. v6: after the fourth review round, with the owner's answers: the approval step on Who can apply, Ask Charis's Become a distributor goes to the For distributors page, the 90-day line kept as worded; earnings only on new orders after the link. v5: after the third review round: Distributor sign in also in the footer from launch (owner, 6 December 2026, "Footer only" for sign in); For supermarkets steps say payment terms are agreed; matching for place-plus-distributor questions and "how much do I pay"; answers refresh after 5 minutes; a before-and-after check. v4: the header menu gains Distributors and Supermarkets with no sign-in link (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"); payout wording matches Phase 3; matching, loading and unanswered rules tightened after the second review round. v2: the owner accepted every answer in §F12, "Accept all suggestions". v3: the owner's answers after the five-reviewer review of 6 December 2026: delivery stays at least 7 days, the For distributors questions are live, the new pages go in the footer only, and the starting answers, the privacy line and the new styles are approved; the matching, price and unanswered rules made exact. Ready to build, ARCHITECTURE Part F)

Every business choice in this PRD is a **Decision** by the owner (6 December 2026), except those §F11 marks as the team's choices, made under the owner's "keep going on until it merges.. answer all your own questions". §F11 lists them and §F12 records how each question was answered. The limits and matching numbers (character limits, the 5,000 cap, the hourly limit, scores) are the team's design. There are no open questions. Three answer texts await Charis before launch, or the owner confirms launching without them (an approval time, a billing answer and a returns answer; ARCHITECTURE §F9).

---

### F1. Product objective

Explain on the public website what it means to work with Charis, and answer visitors' common questions without a person and without a running cost.

The owner, 6 December 2026:
- "can we build a simple assistant on the website that answers questions.. not with extra cost.. is that possible?" and "can the answers come from our db"
- "things like tell me about beig a distributor. what if i introduce a supermarket do i make money? how do i make money or get paid if i introduce a supermarket? can i buy in quantity andresell"
- "we also need a distributor page and supermarket that explains what it is to be a distributor, pay and order in bulk and resell, introduce charis to supermarkets and make money as the middle man.. then we need a page for supermarket , if you want charis products and you are interested then contact us on the contact page.."

Phase 4 has three parts:

1. **For distributors** (`/distributors`): what a Charis distributor is, how to apply, ordering in bulk and reselling, paying and delivery, and earning as the middleman by introducing supermarkets.
2. **For supermarkets** (`/supermarkets`): why stock Charis Foods, how supplying works, and one clear next step: the Supermarket form on the Contact page.
3. **Ask Charis**: a small question-and-answer box on every website page. It answers from a list of answers kept in the Charis database, which staff manage in the admin, and from data the website already shows (shops and products). It is not an AI and costs nothing to run.

**Outcomes** (the owner sets any targets): more distributor applications that arrive already knowing how ordering and payment work; more supermarket enquiries through the Contact page; fewer calls asking the same questions. Phase 4 adds no tracking, and there is no before-launch baseline (the portal and these pages go live together). Fewer repeat calls is not measured in Phase 4. The one number to watch: Supermarket-form enquiries and new applications each month for the first three months after launch, each tracked month on month (the figure for a month is the one noted at its last weekly look, with the date) (counted by the admin during the weekly look and noted, dated, in the weekly-look log ARCHITECTURE §11 names), with no claim about cause (the team's choice under the owner's "answer all your own questions"). What staff can watch: month by month after launch, distributor applications (the admin's Applications) and Supermarket enquiries (Web3Forms emails). Phase 4 doesn't claim to cause any change in them. Questions with no answer (FR-46) is a to-do list for writing answers, not a measure: it falls whenever staff clear it.

### F2. Words used in this document

| Word | Meaning |
|---|---|
| **Visitor** | Anyone on the public website. Never signed in. |
| **Ask Charis** | The question-and-answer box on the website (FR-43). |
| **Answer** | One entry staff write in the admin: a main question, other ways people ask it, the answer text and up to two buttons (FR-45). |
| **Live answer** | An answer the box builds from public data at the moment it is asked: shops in a place (from Where To Buy) or the list of products (FR-44). |
| **Suggested question** | A question shown as a button in the box before the visitor types. |
| **Unmatched question** | Something a visitor typed that no answer matched (FR-46). |

### F3. Scope

| Area | In Phase 4 | Later, or never |
|---|---|---|
| For distributors page | New page `/distributors` with the sections in FR-40 | Video, testimonials from real distributors |
| For supermarkets page | New page `/supermarkets` with the sections in FR-41 | Supermarkets ordering or signing in online (Phase 3 "Later") |
| Navigation | Links to both pages from the website header menu, footer and related pages (FR-42) | |
| Ask Charis | Box on every website page; suggested questions; typed questions matched to answers; buttons to the right page; "I don't know that yet" with Contact | Talking to a person in the box; WhatsApp hand-off; other languages |
| Answers | Kept in the database, managed by staff in the admin (FR-45) | Answers per state or per distributor |
| Live answers | Shops in a place, and the product list, from data the website already reads (FR-44) | Stock levels, delivery dates for an order |
| Unmatched questions | Staff can see what visitors asked that had no answer (FR-46) | |
| Paid AI | **Not in Phase 4.** No AI service, no per-question cost (owner: "not with extra cost") | A paid AI only if the owner asks later |

### F4. Roles and permissions

As in earlier phases, there is one staff role, **admin**, and admins need their second factor (ARCHITECTURE §5.4).

| Capability | Visitor | Distributor (portal) | Admin |
|---|---|---|---|
| Read the two new pages | Yes | Yes | Yes |
| Use Ask Charis (on the website only, not in the portal or admin) | Yes, no sign-in | Yes, on the website | Yes, on the website |
| Add, edit, order and switch off answers | No | No | Yes |
| See unmatched questions | No | No | Yes |

### F5. Content rules (every page and every answer)

- **Decision (owner rule, Phase 1):** **no prices** on the website. Prices, margins, the supermarket price and distributor earnings in naira are never shown. An answer about price says to register as a distributor (prices are shown after approval).
- **Decision (owner, 6 December 2026):** **no shop contact details.** A live answer about shops shows names, areas and a link to Where To Buy, never a phone, WhatsApp, email or website (§W5.5).
- **No private data.** Ask Charis reads only what signed-out visitors can already read. It never reads orders, distributors, supermarket accounts, payments or payouts.
- **Facts come from Charis.** Minimum quantities, delivery times, delivery areas and terms are written by Charis staff, never invented.
- **No long dashes** in anything a visitor sees, including answers loaded by a migration or seed (CLAUDE.md "No long dashes"). Staff-typed answers are shown as typed.
- **Plain English**, short sentences, and one clear next step at the end of each section and answer.

Facts the owner gave on 6 December 2026, used in the pages and starting answers:

| Topic | Owner's words | How the website says it |
|---|---|---|
| Delivery time | "7 days or less depending on delivery time and order quantity, so we advice you order early" | "Delivery is at least 7 days after we confirm your payment, depending on where you are and how much you order, so we advise ordering early." The owner kept the Phase 1 rule that delivery is never sooner than 7 days (6 December 2026, "Keep 7 days"), so the website never says "sometimes less". |
| Minimum orders | "yes products have minimums" | "Each product has a minimum order, which you'll see when you order." No numbers on the website. |
| Supermarket introductions | "dristibutors call charis and strike a deal then charis will update once we get the first orders" | "Register and be approved as a distributor first. Then call Charis to tell us about the supermarket and agree a deal. Once its first orders come in, we link that branch to you, and you earn on every new order Charis takes from it after that, while the branch stays linked to you and your account is open." (Phase 3: only an approved distributor can be linked, and an order earns only if it is entered after the link.) |

### F6. Website pages

#### FR-40: For distributors page (`/distributors`)

A visitor understands what a Charis distributor does, what they earn from, and how to start.

Sections, in this order:

1. **Hero.** Title "Become a Charis distributor". One line: "Buy Charis Foods in bulk at distributor prices and resell in your area, **or** earn by bringing Charis to supermarkets. Do either, or both." (**Decision**, owner, 6 December 2026: "This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear".) Buttons: **Become a distributor** (portal register page) and **Distributor sign in** (portal sign-in page).
2. **Two ways to earn with Charis.** Two cards side by side with an "or" between them: *Way 1: Buy in bulk and resell* (order cartons and packs at distributor prices, pay, and sell on at your own price) and *Way 2: Bring Charis to supermarkets* (as an approved distributor, introduce a supermarket; Charis supplies it and, once we link it to you, you earn on its orders as the middleman, with no stock to buy). Under them: "Do one, or do both. It's up to you." It must be clear a visitor can do either one, or both (owner).
3. **How it works.** Numbered steps: (1) Apply online: tell us about your business and where you are. (2) Charis reviews your application. (3) Once approved, see prices and order in your distributor account; each product has a minimum order, and any delivery charge is shown when you order. (4) Pay by bank transfer using your invoice and upload your receipt. (5) We confirm your payment and deliver at least 7 days later, depending on where you are and how much you order, so order early. (6) Resell.
4. **Earn by introducing supermarkets.** How it works in steps: (1) Register and be approved as a distributor, then call Charis about the supermarket and agree a deal. (2) After its first orders, Charis links that branch to you. (3) On every new order Charis takes from it after that, while the branch stays linked to you and your account is open, you earn the difference between the supermarket price and the distributor price on each product, times the quantity on the current invoice (what is delivered, less any returns), less the part of the delivery charge Charis sets for you (a product sold to the supermarket at or below the distributor price earns nothing). (4) Once the supermarket has paid that invoice in full, Charis calls you on the phone number Charis has confirmed with you and pays your share by bank transfer, cash or cheque. (5) See earnings under "My supermarkets" and payouts under "Payouts". A short note: returned goods reduce the earnings on that order. Button: **Call or message Charis** (Contact page).
5. **Who can apply.** "Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket." (**Decision**, owner, 6 December 2026: "this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us"; the approval step added by the owner the same day, "Add the approval step".)
6. **Questions.** Up to 6 answers tagged *Distributors*, read live from the answers list when the page opens (fetched as the page mounts, shown once loaded) (the same answers Ask Charis gives; owner, 6 December 2026, "Live from answers"), shown as an accordion. On this page an answer's Become a distributor goes to the portal register page, as the page's own button, and a For distributors button is not shown (ARCHITECTURE §F6.4; owner, 6 December 2026, "Yes, sign-up on that page"). Built with Ask Charis (ARCHITECTURE §F8, PR 3).
7. **Closing call to action.** "Ready to start?" with **Become a distributor**.

**Acceptance criteria**
- **AC-40.1:** The page's own text shows no ₦ or naira amount and no number followed by "carton", "cartons", "pack" or "packs". (The Questions section shows staff answers as typed: prices are refused there by FR-45, quantities are allowed, owner, 6 December 2026, "No: block prices, allow quantities".)
- **AC-40.2:** Become a distributor goes to the portal register page; Distributor sign in to the portal sign-in page; both use the one sign-up address constant the website already has (`apps/website/src/distributorSignUp.ts`, extended for sign-in).
- **AC-40.3:** The Questions section shows only answers that are switched on and tagged Distributors: suggested ones first in their suggested order, then the rest by main question, at most 6 (FR-45 refuses a 7th Distributors answer that is on, so none drops off silently). If there are none, or the answers can't be loaded, the section is left out and the rest of the page is unaffected.
- **AC-40.4:** The page works at 375px with no side scroll, every button in the page's own content at least 44px tall (the shared header and footer stay as on the other pages), and headings in order (one `h1`).
- **AC-40.5:** Page title "Become a Charis distributor | Charis Foods".

#### FR-41: For supermarkets page (`/supermarkets`)

A supermarket owner or buyer understands that Charis supplies shops and knows exactly how to get in touch.

Sections:

1. **Hero.** Title "Stock Charis Foods in your store". One line: "Wholesome breakfast and family foods from Charis Foods." Button: **Contact us about stocking Charis**, to `/contact?type=supermarket` (opens the Supermarket choice of the Contact form, as built in PR #38).
2. **Our products.** The product range, with a picture and name each, linking to the existing product pages. No prices.
3. **How supplying works.** Short steps: (1) Tell us about your store using the Supermarket form. (2) Charis calls you to agree products, quantities and payment terms (agreed by phone; the system keeps no payment terms, §S6.1). (3) We deliver to your branch. (4) Pay as agreed, by bank transfer, cash or cheque. The page never says when supermarkets pay (**Decision**, Q6: "we'll agree payment terms with you").
4. **Already sold near you.** One line and a button to Where To Buy.
5. **Closing call to action.** "Interested? Tell us about your store." with the same Contact button.

**Acceptance criteria**
- **AC-41.1:** Every Contact button opens `/contact?type=supermarket` with the Supermarket form showing.
- **AC-41.2:** No prices, no other shops' contact details.
- **AC-41.3:** 375px, 44px buttons, one `h1`, as AC-40.4; the page itself never scrolls sideways, and only the Our products row scrolls inside itself, as on Home. Page title "Stock Charis Foods in your store | Charis Foods".

#### FR-47: Page tops in the About Us style (the two new pages)

The owner, 6 December 2026: "i dont like this headers with the images on where to buy and distributor etc.. it should look like about us.. with the scrolling effects and all.."

- **Decision:** For distributors and For supermarkets open like the About Us page: a large title, text and buttons on the left, a photo in a yellow-ringed circle on the right, with no cream band and no product pictures in the corners. Only pictures, buttons and text that works as a design element (numbered circles, icon circles, the round "or", the formula card) animate as they come into view; plain text never animates (owner, 6 December 2026: "what i meant is that not everything on the page should be animated.. pictures can be animated and buttons.. texts dont animate.. except its text that look like designs.. we just ahve to be smart with it"). Details in DESIGN §F1.
- **Where To Buy's top** is restyled separately, in the Where To Buy restyle (PR #49), which records the owner's later decisions for that page (a photo, and cards that don't animate). This PRD does not set it.

**Acceptance criteria**
- **AC-47.1:** Neither new page's top shows the cream band or corner product pictures (the cream About band may be used lower down, DESIGN §F2.1a).
- **AC-47.2:** On the two new pages only the items listed in DESIGN §F1 animate (pictures, buttons, design-like text); no heading, paragraph or other plain text animates; nothing moves when the visitor prefers reduced motion.

#### FR-42: Getting to the pages

- **Decision** (owner, 6 December 2026: "it should be distributor and supermarkets there thats it"): the header menu, on desktop and in the phone menu, is Home, Our Products, About Us, Where To Buy, **Distributors**, **Supermarkets**, then Get In Touch. There is no sign-in link and no Become a distributor in the menu (the Where To Buy restyle, PR #49, removes Become a distributor; this is built on top of it). Distributors find sign in on the For distributors page.
- The website's existing footer is used on both pages (owner, 6 December 2026: "use the correct footer"). Its Company column gains **Distributors** (to `/distributors`) and **Supermarkets** (to `/supermarkets`) after Where To Buy. About Us, Blog, Where To Buy, Become a distributor (still the portal register page) and Contact Us stay as they are. At launch (ARCHITECTURE §11.1 step 9) **Distributor sign in** (the portal sign-in page) is added next to Become a distributor (owner, 6 December 2026: "Footer only" for sign in). The portal's footer, which copies the website's, changes the same way, with its Distributors and Supermarkets links switched on at launch (when those website pages go live); the portal's top strip keeps today's links (owner, 6 December 2026, "Leave them out"), since linked distributors already have My supermarkets and Payouts there.
- The Contact page's Distributor choice keeps going to the portal register page (PR #38); the Supermarket choice keeps its form. **Decision:** a line under the switch, "New to Charis? Read about becoming a distributor", linking to `/distributors`, shown only with the General choice (owner, 6 December 2026: "super markets does not need this in the contact form").
- Where To Buy's "We don't have shops for … yet" state keeps its Contact us and Become a distributor buttons; **Decision** (Q2): that Become a distributor links to `/distributors` instead of straight to the portal. The page's other Become a distributor link (in the note at the foot of the page) goes to `/distributors` too, so every one on Where To Buy does (the team's choice under the owner's "answer all your own questions").
- Both pages are in the website's list of real pages (ARCHITECTURE §2).

**Acceptance criteria**
- **AC-42.1:** The website footer has five columns (owner, 6 December 2026): the logo and name; **Products** (the five product pages); **Company**: About Us, Blog and Contact Us; **Work with us**: Where To Buy, Distributors, Supermarkets and Become a distributor (and, from launch step 9, Distributor sign in after Become a distributor); and Social. Distributors and Supermarkets go to the new pages, Become a distributor to the portal register page and Distributor sign in to the portal sign-in page.
- **AC-42.2:** The header menu follows DESIGN §4 (owner, 6 and 7 December 2026, replacing the earlier flat menu): Home; Products (Our Products, the five product pages, Where To Buy); Work with us (Distributors, Supermarkets); About (About Us, and Blog when the blog switch is on); then Get In Touch (the phone menu's last item keeps its label "Get in Touch"). Distributors and Supermarkets go to the new pages.
- **AC-42.3:** The Contact page line and every Become a distributor on Where To Buy (the no-shops state and the note at the foot of the page) go to `/distributors`.

### F7. Ask Charis

#### FR-43: The box

- An **Ask Charis** pill button (DESIGN §F3.1; only its round icon on phones) sits at the bottom right of every website page (not the portal or admin). It never covers a page's main button on a phone (see DESIGN §F3.1).
- Pressing it opens the box: a panel on desktop, full screen on a phone. It opens with a greeting, "Hi, I'm Ask Charis. I can answer common questions about Charis Foods.", up to 6 suggested questions as buttons, and a text field "Type your question".
- A visitor presses a suggested question or types one and presses Send. The box shows the question, then the answer, then up to two buttons (the fixed price answer has three, FR-44) (for example **Become a distributor**, **Where To Buy**). Earlier questions stay above while the box is open.
- If nothing matches, the box says "Sorry, I don't have an answer for that yet." with buttons **Contact us** and **See common questions** (which shows the suggested questions again).
- If no answer is clearly best but up to three are close, it says "Did you mean:" with those questions as buttons, and a **Contact us** button.
- The box remembers the conversation while the visitor moves between pages, until they close the tab. The app saves nothing on the server except unmatched questions (FR-46); the hosting platforms keep their ordinary request logs (ARCHITECTURE §F9).
- Pressing a suggested question or a "Did you mean" question shows that answer.
- Under the text field, in small text: "Answers come from Charis. Ask Charis is not a person. Questions we can't answer clearly are kept for about 90 days to improve our answers. Don't include personal details." (the last two sentences are the owner's **Decision**, 6 December 2026, with "clearly" and "about" added by the team, §F11.)
- Close (X) and the Escape key close the box and return focus to the Ask Charis button.

**Acceptance criteria**
- **AC-43.1:** Works with a keyboard alone: Tab reaches the button, Enter opens, focus goes to the text field, Escape closes; on phones, while the full-screen box is open, Tab and Shift+Tab stay inside it.
- **AC-43.2:** New answers are announced to screen readers (`aria-live="polite"`).
- **AC-43.3:** At 375px the box is full screen with no side scroll, the text field stays in view when the phone keyboard takes the lower half of the screen (tested for layout by shrinking the window to 375 by 400, and on a real iPhone and Android phone before launch, ARCHITECTURE §F9), and every button is at least 44px tall.
- **AC-43.7:** Pressing Send with an empty or space-only field adds nothing and shows "Type a question first."
- **AC-43.4:** If the answers can't be loaded, the button still opens the box, which says "Ask Charis isn't available right now." with Try again and Contact us. It never shows a technical error.
- **AC-43.5:** The box adds no AI service, sets no cookie, and every request the box itself makes (after the page has loaded) goes to the Supabase host, to the functions in ARCHITECTURE §F4 and §F6 only (it keeps the conversation in the tab's session storage only).
- **AC-43.6:** The page's own content loads first; the answers are fetched once per page load, when the box is first opened or the For distributors page shows its Questions (FR-40), and then refreshed only at the AC-45.2 moments when the copy is over 5 minutes old. A question sent before they arrive waits for them. If that fails, the box offers **Try again**, and opening it again tries once more.

#### FR-44: How a question is answered

In this order:

1. **Exact question.** A question typed exactly as an answer's main question shows that answer (a main question can't hold a price, FR-45).
2. **Shops in a place (live).** If the question is about finding or buying (one of the shop words in ARCHITECTURE §F6.1, such as where, buy, shop, store, find, sold or available), has none of the words that stop the shop search (the full list is in ARCHITECTURE §F6.1: joining, supermarket, earnings, payment, delivery and resale words), and names a town, state or area that Where To Buy knows (shop names are not answered here) ("where can I buy in Port Harcourt", "shops in Lagos"), the answer is built from the same public search as the Where To Buy page: "There are 9 shops that sell Charis Foods in Port Harcourt, Rivers." with up to 3 shop names and areas, and **See all shops** opening that place on Where To Buy. If Where To Buy knows the place but has no shops there: "We don't have shops in {place} yet." (as on Where To Buy: a state is "{state} State", and a town is named alone in this sentence and "{town}, {state}" in a shops answer) with **Contact us** and **Become a distributor**; if it is a town with none but its state has some, "We don't have shops in {town} yet. There are {n} in {state} State." with up to 3 of them and **See all shops** (as Where To Buy's own fallback, ARCHITECTURE §F6.1). If the place matches more than one (for example a town name in two states), the box says so and links to Where To Buy. Words after "in" that are not a place ("can I buy in bulk", "near me"), and questions that name a place but aren't about finding shops ("where can I become a distributor in Lagos"), go on to step 3.
3. **Price questions.** A question asking what something costs (for example "how much is a carton of syrup", "what are your prices") gets the fixed answer: "Prices are shown to approved distributors in their account. Register as a distributor, or sign in once you're approved, to see them. Supermarkets: tell us about your store and we'll share our supermarket prices with you." with **Become a distributor**, **Distributor sign in** and **Contact us about stocking Charis** (owner, 6 December 2026, "Add a supermarket line"; the supermarket sentence's words are the team's, §F11; the fixed answer may have three buttons). A question about earnings or pay ("how much do I earn", "how much does a supermarket pay me") is not a price question, but "how much do I pay for a carton" is. The exact trigger words are in ARCHITECTURE §F6.1; the answer's words are the ones above.
4. **Staff answers.** The text is matched against each switched-on answer's main question and other ways of asking (ignoring case, punctuation, plurals and small words such as "the", "a", "how", "do"). The best match is shown if it is clearly better than the rest; otherwise "Did you mean:" with up to 3. The starting answer "What products do you make?" shows the products on the website's product pages, each linking to its page, under its text (ARCHITECTURE §F6).
5. **No match:** as in FR-43.

**Acceptance criteria**
- **AC-44.1:** The price answer never shows a number (the test checks the answer's bubble, not the visitor's own question above it), and the admin refuses each price form listed in ARCHITECTURE §F3.1 in the main question, other ways and answer.
- **AC-44.2:** A shops answer never shows a phone, WhatsApp, email or website.
- **AC-44.3:** Matching runs in the visitor's browser on the answers already loaded; each question makes at most 6 Where To Buy searches, one at a time (ARCHITECTURE §F6.1), and at most one record of an unmatched question.
- **AC-44.5:** The worked examples in ARCHITECTURE §F6 give the answers listed there.
- **AC-44.4:** Typed text longer than 200 characters is cut to 200 before matching.

#### FR-45: Website answers in the admin

A new admin section, **Website answers**.

- **List:** every answer with its main question, topic, on or off, suggested or not, and last changed date. Filter by topic. Search.
- **Add or edit:**
  - **Main question** (required, 3 to 120 characters).
  - **Other ways people ask** (up to 10 short phrases, each 2 to 80 characters).
  - **Answer** (required, not blank, up to 600 characters, plain text, line breaks kept; the help text asks staff to use the buttons for links).
  - **Buttons**: up to two, each chosen from a fixed list: Become a distributor, Distributor sign in, Contact us, Contact us about stocking Charis, Where To Buy, For distributors, For supermarkets (where each goes: ARCHITECTURE §F6.4).
  - **Topic**: Distributors, Supermarkets, Products, Buying and delivery, About Charis, Other.
  - **Show as a suggested question** (tick), and order.
  - **On or off.**
  - A live preview of how it looks in the box.
- **Rules:** a main question, other way or answer that looks like a price (the forms in ARCHITECTURE §F3.1, such as "₦5,000", "#5,000", "N5,000" or "naira") is refused with "Don't put prices on the website." (AC-40.1, §F5); one with 8 or more digits in a row (a bank account or phone number) is refused with "Don't put bank account or phone numbers here, and write dates with the month as a word. Bank details come only from the invoice." (dates are written with the month as a word). Two answers can't have the same main question, ignoring case, spaces and end punctuation.
- Every change is recorded (who, when, what changed), like outlets in Phase 2.

**Acceptance criteria**
- **AC-45.1:** Only admins can add, edit or switch off answers; the website reads only answers that are on.
- **AC-45.2:** A change shows on the website within 10 minutes, including on a page already open (up to 5 minutes on the page, plus up to 5 minutes of shared caching; the page half is tested, the cache half is measured by hand before launch, ARCHITECTURE §F9): the website fetches the answers past the browser's cache and reloads them when its copy is over 5 minutes old and the box is opened, a question is sent, a pill is pressed or the Questions are shown.
- **AC-45.3:** No more than 6 answers can be suggested at once, and no more than 6 answers that are on can have the topic Distributors; the screen says so.
- **AC-45.4:** The admin works at 375px as other admin sections.

#### FR-46: Unmatched questions

- **Decision** (Q8, extended by the team in §F11 to texts answered only with "Did you mean"): when nothing matches clearly, the box sends the typed text (nothing else: no name, no address, no device details) so staff can see what people ask and add answers. The box tells visitors so (FR-43).
- An admin list **Questions with no answer** shows each text, how many times, and the last date, with **Write an answer** (opens a new answer with the text filled in, cut to 120 characters) and **Dismiss**, plus **Dismiss all** (everything, or only those older than 1, 7 or 30 days). It shows how many are kept out of 5,000, and a notice when the list is full.
- Saving an answer from **Write an answer** removes that row.
- Texts are hidden 90 days after they were first asked and deleted at the next question Ask Charis can't answer clearly or the next time staff open the admin home or the list. Texts shorter than 3 characters, with 7 or more digits in a row (ignoring spaces, dashes, dots, slashes, commas, brackets and "+" between them), or that look like an email address are not saved.
- Each browser tab sends at most 10 in any rolling 60 minutes (kept across a reload of the tab; a text not sent because of the limit is not sent later), and the database keeps at most 5,000; beyond that new ones are dropped (a text already kept still counts up).

**Acceptance criteria**
- **AC-46.1:** An unmatched question is kept once; the same text from another tab or visitor adds to its count (a tab sends each text once).
- **AC-46.2:** "Call me on 0803 123 4567" and "me@example.com" are not kept.
- **AC-46.3:** A text first asked 90 days ago or more is never shown, and is deleted at the next question Ask Charis can't answer clearly or the next time staff open the list; asking it again after that starts it again at 1. (The owner accepted that in a quiet spell it can stay in the database a little past 90 days, unseen: "Keep wording, accept", 6 December 2026.)
- **AC-46.4:** With 5,000 kept, a new text is dropped and a kept text still counts up.
- **AC-46.5:** Only admins can see, dismiss or answer them.

### F8. Starting answers

Staff can change all of these in the admin. Drafted from the owner's words of 6 December 2026 and the Phase 1 and Phase 3 rules. **Decision** (owner, 6 December 2026, "Seed the 12 answers now"): loaded by the Phase 4 migration, all switched on; the owner checks them in the admin before launch (ARCHITECTURE §F9). The text below is loaded exactly; "Other ways" are extra phrases for matching, separated here by semicolons, and "Suggested" is the order shown when the box opens.

| Topic | Main question | Answer | Buttons | Other ways | Suggested |
|---|---|---|---|---|---|
| Distributors | Tell me about being a distributor | A Charis distributor buys Charis Foods products directly from us at distributor prices and sells them on in their area, or earns by bringing Charis to supermarkets. You can do either, or both. Anyone can become one: apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket. Registering online is free. Charis reviews every application, and once you're approved you can see prices and place orders in your distributor account. If you buy and resell, your account becomes active once you've placed and paid for your first order. | Become a distributor, Distributor sign in | become a distributor; what is a distributor; apply; register; sign up; registration; joining fee; cost to join; sign in; log in | 1 |
| Distributors | Can I buy in quantity and resell? | Yes, that's what distributors do. Once approved, you order at distributor prices and resell at your own price. Each product has a minimum order, which you'll see when you order. You pay by bank transfer using your invoice, upload your receipt, and we confirm the payment. Prices are shown only to approved distributors. | Become a distributor | buy in bulk; buy wholesale; resell; buy and resell | 2 |
| Distributors | If I introduce a supermarket, do I make money? | Yes. Register and be approved as a distributor first. Then call Charis to tell us about the supermarket and agree a deal with us. Once the supermarket's first orders come in, we link that branch to you, and you earn on every new order Charis takes from it after that, while the branch stays linked to you and your account is open. | Contact us, For distributors | introduce a supermarket; middleman; earn from supermarkets; make money | 3 |
| Distributors | How do I get paid for a supermarket I introduce? | For each order to a branch linked to you, you earn (supermarket price minus distributor price) times the quantity invoiced, for each product sold above the distributor price, less the part of the delivery charge Charis sets for you. Your earnings are due once the supermarket has paid that invoice in full. Charis then calls you on the number it has confirmed with you, and pays your share by bank transfer, cash or cheque. See earnings under "My supermarkets" and payouts under "Payouts". If fewer goods are delivered or some are returned, your earnings go down. | For distributors | how do I get paid; how much do I earn; how much do I receive; earnings; payout | |
| Distributors | How long does delivery take? | For distributor orders, delivery is at least 7 days after we confirm your payment, depending on where you are and how much you order, so we advise ordering early. Supermarkets agree delivery dates with Charis. | Become a distributor | delivery time; when will my order arrive; how fast is delivery | 4 |
| Distributors | Is there a minimum order? | For distributor orders, yes. Each product has a minimum order, which you'll see in your distributor account when you order. Supermarkets agree quantities with Charis. | Become a distributor | minimum quantity; smallest order; how much do I need to order | |
| Buying and delivery | How do I pay? | For distributor orders: when you place an order you get an invoice with Charis's bank details. Pay by bank transfer, putting your dealer reference and invoice number in the transfer narration (both are on your invoice), then upload your receipt in your account. We check our bank and confirm your payment. Supermarkets pay as agreed with Charis. | Distributor sign in | payment; bank transfer; pay for my order; paid for my order | |
| Buying and delivery | Do you deliver to my state? | When you register, choose your state and your city or LGA, and we'll confirm whether we deliver there. | Become a distributor | do you deliver; delivery areas; which states | |
| Supermarkets | I own a supermarket. How can I stock Charis? | Tell us about your store using the Supermarket form on our Contact page, and we'll call you to agree products and quantities. | Contact us about stocking Charis, For supermarkets | stock Charis; supply my store; stock my shop | 5 |
| Products | What products do you make? | Here are the Charis Foods products. Tap one to see more. | Contact us | what do you sell; your products; products | |
| About Charis | Where can I buy Charis Foods? | Find supermarkets and stores that sell Charis Foods, by town or state, on our Where To Buy page. | Where To Buy | where to buy; find a shop; stores near me; where is Charis sold; which supermarket sells | 6 |
| About Charis | How do I contact Charis? | Use the Contact page to send us a message, or call or email us using the details there. | Contact us | contact; phone number; talk to someone | |

The box shows the product list under the "What products do you make?" answer (ARCHITECTURE §F6, `show_products`).

### F9. Notifications

None. Ask Charis sends no emails. The Contact page's existing forms are unchanged.

### F10. Release quality requirements

- Both pages and the box work at 375px and on desktop, with a keyboard and with a screen reader, to WCAG AA (as DESIGN §2); the screen-reader pass and the AA colour contrast of the new styles are checked by hand before launch.
- The box opens in under one second on a slow 3G phone after the first load (checked by hand with the browser's slow-3G setting before launch, not by an automated test); the screen reader pass is also by hand.
- A direct database call from the internet can read only switched-on answers' public fields (the list in ARCHITECTURE §F4) and cannot write anything, except unmatched questions (FR-46).
- Browser tests cover both pages, the box's suggested, typed, did-you-mean, price, live shops, live products, no-match and can't-load cases, and the admin section, on desktop and phone, explicitly headless.

### F11. Business decisions

| Decision | Status |
|---|---|
| A free assistant with no AI service | **Decided 6 Dec 2026** ("not with extra cost") |
| Answers kept in the database | **Decided 6 Dec 2026** ("can the answers come from our db") |
| Delivery wording "at least 7 days after we confirm your payment, so order early"; the Phase 1 rule of at least 7 days stays (owner, 6 Dec 2026, "Keep 7 days", replacing Q5's 2 days) | **Decided 6 Dec 2026** |
| Products have minimum orders; no numbers shown | **Decided 6 Dec 2026** |
| Supermarket introductions: call Charis, agree a deal, linked after first orders | **Decided 6 Dec 2026** |
| Two ways to earn, either or both: buy in bulk and resell, or bring Charis to supermarkets ("This should be or....  and earn by bringing Charis to supermarkets. we want people to know they can do either or both... it has to be clear") | **Decided 6 Dec 2026** |
| Who can be a distributor: anyone, once Charis approves them, as long as they order and pay or introduce Charis to a supermarket (approval step added by the owner the same day, "Add the approval step"; "this is wrong Anyone in Nigeria with a business that can receive deliveries... anyone can we dont care..as long as you pay or introduce us") | **Decided 6 Dec 2026** |
| No prices, no shop contact details | **Decided** (Phase 1 rule; 6 Dec 2026) |
| Everything in §F12 | **Decided 6 Dec 2026** ("Accept all suggestions"; Q1, Q5, Q9, Q14 and Q15 as answered again after the reviews) |
| The For distributors questions are live from the answers list ("Live from answers") | **Decided 6 Dec 2026** |
| The price answer adds a supermarket line and the Contact us about stocking Charis button ("Add a supermarket line"; the line's words are the team's, see the team's row); on the For distributors page, Become a distributor in answers opens the portal sign-up ("Yes, sign-up on that page"); website answers refuse prices but allow quantities ("No: block prices, allow quantities"); a scripted flood of unanswered questions is an accepted limit ("Accept it") | **Decided 6 Dec 2026** |
| Registering is free, and a distributor who buys and resells becomes active once they've placed and paid for their first order; someone who only introduces supermarkets can earn once approved (owner: "free to register but you only get activated after you make and pay for an order", then "Only for buy-and-resell"); this is wording only, with no new status in the system: "active" is the owner's word and changes nothing in the portal, where an approved distributor can already order; in answers, a number of 100 or more followed by "per" or "each" counts as a price ("Block only 100 or more"); the seven-item menu is measured in PR 1 and the owner chooses from screenshots if it doesn't fit ("Measure first, then ask"; superseded by the team's menu-fit fallback below, under the owner's later "answer all your own questions"); the portal's top strip keeps today's links ("Leave them out") | **Decided 6 Dec 2026** |
| **Team's choices** (owner: "keep going on until it merges.. answer all your own questions"): the earnings wording adds "while the branch stays linked to you and your account is open" and the full earnings rules go in the distributor terms before any distributor is invited; joining-cost phrases; 90 days counted from first asked, deleted at the next question; questions answered only with Did you mean are recorded for staff, with Contact us; if seven menu items don't fit, the phone menu shows up to the narrowest width where they do, with screenshots on PR 1; the small labels use a darker grey for contrast; the price refusal stays plain (it does not name the word); staff opening the list deletes old questions; the box line says "can't answer clearly"; every Where To Buy Become a distributor goes to `/distributors`; the list-full count is of questions not yet old; delivery and resale words stop the shop search; price forms such as "5,000/carton" and "5,000 a bag" refused; dismissing questions is not audited; questions are collected in production from the launch release (there is no standing hosted stack; launch checks run in production at step 9, as Phase 2's did), with the adviser's check before the box is public; the weekly look is the detection time for a flood; "how much do I earn" shows the supermarket earnings answer; the website's colour tokens move to the whole site; the supermarket price line says "we'll share our supermarket prices with you" (fitting Phase 3's one supermarket price list) under the owner's "Add a supermarket line"; the privacy line says "about 90 days"; "paid for my order" added to How do I pay?; "registration" replaces "how to become a distributor" on the joining answer; edits show within 10 minutes; the earnings wording says per product, times the quantity on the current invoice, so short deliveries and returns lower it (§S6.6); membership and fee questions are joining questions; billing questions (owe, balance, invoice, charged, refund) and other forms of the joining words (becoming, registered, signing, account) are not price questions, so they reach staff answers and are recorded; approval, registration and payment-time questions get the delivery answer until Charis supplies an approval time for a starting answer (a known limit; ignoring "long" broke delivery-time questions); "which supermarket sells" reaches Where To Buy and "how much do I receive" an earnings one; the weekly look is twice a week in the first month after launch; the Where To Buy answer says "by town or state" (Phase 2 has no near-me search), in the page step, the formula card and the starting answer; the joining answer also offers Distributor sign in, and "sign in" and "log in" replace "join as a distributor" and "cost to register" among its other ways ("cost to register" still reaches it through "register"; "join as a distributor" now gets Did you mean with it); any question naming supermarkets skips the shop search; the minimum-order and payment answers start "For distributor orders" and add the supermarket line (Phase 3 has no supermarket minimums and no supermarket account); a bare place name is a no-match; answers refuse 8 or more digits in a row (no bank account or phone numbers, so the bank lock can't be bypassed); the products answer offers Contact us (so a question it catches by mistake, such as a return, still has a next step); any question naming distributors skips the shop search; price words need a number of 100 or more; a shop search that fails says "Couldn't look up shops right now." with See all shops; the box hides Contact us on the Contact page and Where To Buy on the Where To Buy page, as it does the page buttons on the two new pages; at most 6 answers that are on can have the topic Distributors, so none drops silently off the For distributors page; the three answers only Charis can write (approval time, billing, returns) are supplied before launch or the owner confirms launching without them, with their topics named in ARCHITECTURE §F9 | **Team, 6 Dec 2026** |
| Starting answers loaded now and checked by the owner before launch; the privacy line under Ask Charis; the new styles in DESIGN §F6 approved | **Decided 6 Dec 2026** |

### F12. Questions for the owner

**Answered 6 December 2026:** the owner accepted every answer in the Proposed column ("Accept all suggestions"), so each is now a **Decision**. Q4 was answered separately (anyone can apply). After the five-reviewer review the same day, the owner answered Q1, Q5, Q9, Q14 and Q15 again; the **Final** notes below win.

| # | Question | Options | Proposed |
|---|---|---|---|
| Q1 | Where do the two new pages go in the menu? | (a) two new items "Distributors" and "Supermarkets"; (b) one item "Work with us" opening both; (c) footer and Contact page only | **Final:** (a), in the header and the footer, with no sign-in link in the menu ("it should be distributor and supermarkets there thats it") |
| Q2 | Should "Become a distributor" buttons elsewhere on the website (Contact page Distributor choice, Where To Buy) go to the new `/distributors` page first, or straight to the portal register page as today? | (a) the new page first; (b) straight to register | (a) for Where To Buy; (b) for the Contact page, which you designed on 5 Dec |
| Q3 | Should distributors earn on a supermarket's first orders, before Charis links the branch? Today the system only counts orders after the link. | (a) no, only after linking, as today; (b) yes, which needs a change to Phase 3 | (a) |
| Q4 | Who can become a distributor? | **Answered 6 Dec 2026:** anyone, once Charis approves them; "as long as you pay or introduce us", then "Add the approval step" (§F11) | |
| Q5 | Delivery setting: the portal makes the earliest delivery date 7 days after payment is confirmed. To deliver sooner, lower it (for example to 1 or 2 days) and staff choose the date. Change it? | (a) lower it to __ days; (b) keep 7 | **Final:** (b) keep 7 ("Keep 7 days"). Lowering it would reverse the Phase 1 rule (§4.4) and the database check |
| Q6 | On the For supermarkets page, may we say supermarkets pay after delivery (the Phase 3 rule)? | (a) yes; (b) no, just "we'll agree payment terms with you" | (b), safer in public |
| Q7 | Pictures for the two pages: use existing website photos, or will Charis supply photos of distributors, a warehouse or a supermarket shelf? | (a) existing photos; (b) Charis supplies new ones | (a) to start |
| Q8 | Ask Charis: collect questions it couldn't answer (FR-46), so staff can add answers? Only the typed text is kept, for 90 days. | (a) yes; (b) no | (a) |
| Q9 | Are the starting answers in §F8 right? Change any wording, and add other questions people often ask you. | | **Final:** load them now; the owner checks them in the admin before launch ("Seed the 12 answers now") |
| Q10 | Which states or areas does Charis deliver to? Or should the website just say "choose your state when you register and we'll confirm"? | | "choose your state and we'll confirm" |
| Q11 | Should Ask Charis appear on every website page, or only on Home, For distributors, For supermarkets and Contact? | (a) every page; (b) those four | (a) |
| Q12 | The button name: "Ask Charis", or something else (for example "Questions?", "Help")? | | "Ask Charis" |
| Q13 | Should the For distributors page show the distributor's earning formula ("supermarket price minus distributor price, less any delivery share"), or only "you earn on every order"? | (a) the formula, without numbers; (b) just "you earn" and "call us for details" | (a) |
| Q14 | Distributor sign in: the website menu has no sign-in link yet. Add "Distributor sign in" on the For distributors page now? | (a) yes; (b) no | (a); **Final:** sign in is on the For distributors page and, from launch step 9, in the footer next to Become a distributor (owner, "Footer only"), never in the menu |
| Q15 | The footer's Company "Distributors" link goes to Where To Buy today. Point it at the new For distributors page, and add a "Supermarkets" link under it? | (a) Distributors to the new page, add Supermarkets; (b) Distributors to the new page only; (c) leave the footer exactly as it is | **Final:** the footer has no Distributors link today (it has Where To Buy and Become a distributor); Company gains Distributors and Supermarkets, and the rest stays |

### F13. Definition of done

A visitor on a phone opens the For distributors page, reads how ordering and supermarket earnings work, asks Ask Charis "can I buy in bulk and resell", gets the staff answer with Become a distributor, asks "where can I buy in Port Harcourt" and gets the shops from Where To Buy with no phone numbers, asks a price question and is told to register. A supermarket owner opens For supermarkets and reaches the Supermarket form. A staff member changes an answer in the admin and sees it on the website.

### F14. Architecture and design

Screens, styles and states are in DESIGN Part F, and the mockups in `docs/mockups/for-pages/`. How it is built (the answers table, its access rules, the public functions, matching, caching, tests and release) is in ARCHITECTURE Part F, summarised in `docs/ARCHITECTURE.md`.

---

## Part R: Business records

Covers the staff admin's Business records section (expenses, salaries, loans, machinery, owner money, other income, monthly reports). Built as Phase 5. Its sections are numbered §R1, §R2 and so on; a § number with no letter is a core section of this document.

**Product Requirements Document** | Draft v20 | 6 December 2026 (v20: review round 23 of PR #52: loan amount wording; v19: review round 22 of PR #52: loan fees, costs the owner paid; v18: review round 19 of PR #52: which entries have a category and a note, Reopened; v17: review round 15 of PR #52: the Months CSV; v16: review round 14 of PR #52: payee optional, category for shares paid outside; v15: review round 13 of PR #52: a misdirected payout, AC-50.3; v14: review round 12 of PR #52: the CSV lists named; v13: review round 11 of PR #52: a loan's lender, wording; v12: review round 10 of PR #52: money a distributor pays back outside the site; v11: review round 9 of PR #52: goods bought on credit are not a loan; v10: review round 8 of PR #52: the main-doc lines approved by the owner's build instruction; v9: review round 7 of PR #52: the year figures defined; v8: review round 6 of PR #52: one duplicate rule, which lists download, CSV of every matching row; v7: review round 5 of PR #52: the locked message as soon as a locked date is chosen, the duplicate match; v6: review round 4 of PR #52: owner money has no category or payee, a possible-duplicate warning, typed payees suggested, the reason rule in §R9; v5: review round 3 of PR #52: salaries counted in the month paid, a salary's person and month fixed, voided loans owe nothing, the Loans CSV, the outcome wording, §R1, §R5, §R6; v4: review round 2 of PR #52 and the owner's answer of 6 December 2026 that a salary needs both its months open (D6); "got this money" payouts counted by their real amount; repayments refused on a voided loan; the pay list includes the start and leaving months; salary ticks start empty; loans not dated after today; builder choices marked as such; the share of expenses; the CSV sign, §R5, §R6, §R7, §R11; v3: the five-reviewer review of PR #52 and the owner's answers of 6 December 2026: every Proposed rule accepted, payouts voided as "got this money" counted, locked months covering every record, system categories, the edit screen, every reopen shown, §R5, §R6, §R7, §R11; v2: the owner's answers to §R11, 6 December 2026: every admin, cash basis, machinery counted when paid, no lending, no automatic delivery charge, past records, locked months that can be reopened, no bank balances, bills recorded when paid, "Other" for anything missing)

**Decision** marks something the owner has agreed. On 6 December 2026 the owner accepted every rule this document first wrote as Proposed (review of PR #52, D1), and later said "just build and merge". Every rule here is decided by the owner except those marked **Builder choice**, which the owner can change. The owner's answers are collected in §R11.

---

### R1. Product objective

Give Charis one place to record every naira that goes out of the business, and every naira that comes in other than sales, so the owner can see each month's spending, income and profit from the admin.

**Decisions (owner, 6 December 2026):**
- This is Phase 5.
- Only an admin can record these entries and see these reports.
- It covers everything Charis spends money on: expenses, salaries, loans, machinery, delivery fees, logistics, "all you will need for recording".
- It is for **records and reports**: monthly spending, expenses, and profit. Money still moves outside the site, as in Phase 3. The site never pays anyone.

**Outcome:** at the end of each month the owner opens the monthly report and sees money in, money out by category and profit, and the Loans page shows what Charis still owes, with no spreadsheet kept on the side.

### R2. Words used in this document

| Word | Meaning |
|---|---|
| **Entry** | One record of money that went out or came in, on a date, with an amount and, for expenses and other income, a category. |
| **Expense** | Money spent running the business: ingredients, packaging, salaries, fuel, delivery, rent, power, repairs and so on. |
| **Category** | The kind of expense or income, chosen from a list the admin keeps (§R5.2). |
| **Payee** | Who was paid or who paid: a supplier, a staff member, a lender, a landlord. Kept as a list so the same name is not typed many ways. |
| **Sales income** | Money received for goods: distributor order payments (Phase 1) and supermarket payments (Phase 3), less refunds. Already in the system, never typed again. |
| **Other income** | Money in that is not sales and not a loan: for example selling an old machine, or a grant. |
| **Loan** | Money Charis borrowed, recorded once with the lender and the amount borrowed (the amount received, or the full amount when the lender kept a fee, §R5.4). |
| **Loan repayment** | Money paid back on a loan, split into the part that reduces the loan (**principal**) and the cost of borrowing (**interest**). |
| **Owner money** | Money the owner puts into the business, or takes out, that is not a loan or a salary. |
| **Machinery** | Equipment Charis buys (machines, generators, vehicles, freezers). Recorded as an expense in the month it is paid for (§R5.5). |
| **Profit** | Sales income + other income, less expenses (machinery included), less distributor payouts, less loan interest (§R6). |

### R3. Scope

| Area | In Phase 5 | Later |
|---|---|---|
| Expenses | Record, edit and void entries with category, payee, method, note and receipt photos or PDFs | Approval by a second person |
| Salaries | A staff pay list with each person's usual monthly pay; record each payment, pre-filled from that pay | Payroll maths, PAYE, pension, payslips |
| Delivery and logistics | Recorded as expense categories (fuel, drivers, vehicle repairs, transport hire) | Linking a delivery cost to a single order |
| Loans | Record a loan, its repayments (principal and interest), and see what is still owed | Repayment schedules and reminders |
| Machinery | Recorded as an expense when it is paid for, in its own category group | Spreading the cost over the machine's life |
| Other income and owner money | Record them | Investors and shares |
| Sales income | Read from the Phase 1 and Phase 3 records; never typed | Sales by product or by customer |
| Reports | Monthly report, year view month by month, spending by category, loans owed, machinery list; download as CSV | Budgets, forecasts, charts by product |
| Distributor payouts | Counted automatically from Phase 3 payouts (§R6.3) | |
| Bank accounts | The method only (transfer, cash, cheque, POS) | Balances per bank account, matching bank statements |

Out of scope: tax filing, VAT, audited accounts, supplier bills not yet paid (**Decision**, owner, 6 December 2026: recorded when paid), money Charis lends out (**Decision**, owner, 6 December 2026: Charis does not lend money), bank and cash balances (**Decision**, owner, 6 December 2026: not now), undoing a void (**Decision**, owner, 6 December 2026: record it again), and anything a distributor, supermarket or the public can see.

### R4. Roles and permissions

**Decision (owner, 6 December 2026):** "for now our admin is still our staff. we can change later". Every admin (the one staff role, ARCHITECTURE §5.2) can record and see business records and reports. No extra permission is added in this phase. If a separate staff role is added later, business records stay with admins.

| Capability | Distributor | Public | Admin |
|---|---|---|---|
| See or record expenses, income, loans, salaries | No | No | Yes |
| See the reports | No | No | Yes |

Permissions are enforced by the database on every request (`is_admin()`); hiding the menu is not security.

### R5. Core rules

#### R5.1 Entries

- Each entry has: date paid (or received), amount in naira and kobo (above zero), direction (out or in), category (expense and other income only; none for owner money, loan repayments or a loan received), payee (optional), method (transfer, cash, cheque, POS), reference (optional), note (optional, except needed under any Other category), and up to 3 receipt files (photo or PDF).
- **Decision (owner, 6 December 2026):** records must be editable when a mistake is made. An admin can edit any field of an entry except what kind it is, with a reason, or void it with a reason. To change the kind, the loan a repayment belongs to, or the person and month of a salary (builder choice), void it and record it again. A loan's "loan received" entry is changed only through the loan. Every version is kept with who, when, what changed and why. Nothing is deleted. A void cannot be undone; the entry is recorded again (owner, 6 December 2026).
- **Decision (owner, 6 December 2026):** records from before launch can be entered. An entry can be dated in the past, but not after today (Lagos date).
- **Decision (owner, 6 December 2026):** a month is **locked** once it is checked, and "you can still go back". A locked month refuses every change dated in it: new entries, edits, voids, salaries, loans, repayments, and adding or removing receipts. **Decision (owner, 6 December 2026, D6):** a salary needs both the month it is for and the month it was paid open. To change it, an admin **reopens** it with a reason, makes the change and locks it again. Every lock and every reopen is recorded and shown (AC-55.1).
- **Decision (owner, 6 December 2026):** sales and distributor payouts belong to the order and payout screens, so a later correction there still changes a locked month's figures. The report then says so, with the amount (§R6.3).

#### R5.2 Categories

**Decision (owner, 6 December 2026), the starting list.** The admin can add, rename and switch off categories, but never delete one that has entries. **Builder choice (review of PR #52, round 1):** categories marked **(system)** can be renamed but never switched off, so salaries and "Other" always work.

| Group | Categories |
|---|---|
| Making the goods | Ingredients and raw materials; Packaging and labels; Factory supplies; Other (system) |
| People | Salaries and wages (system); Casual labour; Staff welfare; Other (system) |
| Delivery and logistics | Fuel; Drivers and transport hire; Vehicle repairs and servicing; Delivery fees paid to others; Other (system) |
| Premises | Rent; Power and diesel; Water; Repairs and maintenance; Other (system) |
| Machinery and equipment | Machines; Generators; Vehicles; Freezers and cold storage; Tools and other equipment; Other (system) |
| Running the business | Phone and internet; Software and hosting; Bank charges; Marketing; Professional fees; Licences, levies and taxes paid; Travel; Other (system) |
| Other income | Sale of old equipment; Grants; Other (system) |

- Each category belongs to one group, so the report can show both totals.
- **Decision (owner, 6 December 2026):** anything that fits no category goes under its group's **Other**, which needs a note.
- **Salaries and wages** is used only by salary entries (§R5.3), so its total always matches the salaries recorded.
- **Loan interest is not a category** (builder choice, review of PR #52, round 1). It is worked out from loan repayments (§R5.4) and shown as its own line in the report, so it can never be counted twice.

#### R5.3 Salaries

- The admin keeps a **staff pay list**: name, role, usual monthly pay, start date, and the month they left (if they left). This is not a sign-in account. A person is on a month's list from the month they start to the month they leave, both included, so a last part-month can be paid.
- **Decision (owner, 6 December 2026):** "Record salaries" shows every person on the pay list with their usual pay pre-filled. Every tick starts empty. The admin changes any amount (a bonus, a deduction, a part month), ticks who was paid, and saves; Save stays off until someone is ticked. Each ticked person becomes one entry in People › Salaries and wages.
- A person already paid for that month shows "Already paid ₦X on {date}" and starts unticked. Ticking them again asks "Record another?" for that person (for example a bonus or arrears). A voided salary does not count as paid.
- No automatic monthly entries: nothing is recorded until the admin saves it, because the site only records money that has moved.

#### R5.4 Loans

- A **loan** has: lender, date received, amount (the amount received, or the full amount borrowed when the lender kept a fee, below), method, interest note (rate and terms as text), and optional files (the agreement).
- **Decision (owner, 6 December 2026):** the amount received is recorded as money in, but it is **not income** and does not count as profit.
- Goods bought on credit are not a loan: the purchase is recorded as an expense when it is paid (owner, Q9). A loan is only money that came in.
- A **repayment** has a date, the total paid, and how much of it was interest. The admin types the interest part (from the lender's statement); the rest reduces the loan. If the lender kept a fee before paying out, the loan is the full amount borrowed and the fee is recorded as an expense (Running the business › Bank charges) on the same day, so still owed matches the lender's statement (builder choice). Only the interest counts against profit.
- The loan shows: received, principal repaid, still owed, interest paid to date. When still owed reaches ₦0 the loan shows as **paid off**.
- **Decision (owner, 6 December 2026):** a repayment cannot take still owed below ₦0, and a loan's amount cannot be edited below the principal already repaid. A repayment on a voided loan is refused. A loan cannot be dated after today. Charis does not lend money (owner, 6 December 2026), so there are no loans given out.
- A loan is edited with a reason and voided only when it has no repayments that are not voided; its lender can change only while it has none either. A voided loan owes nothing and is left out of the total owed.

#### R5.5 Machinery and equipment

- **Decision (owner, 6 December 2026):** "we will update what we spent when we spent it". Machinery is an ordinary entry in the Machinery and equipment group, counted in full in the month it is paid for, in both the profit view and the cash view. There is no spreading over years.
- A machine bought on a loan is recorded as it happened: the loan money coming in, and the purchase going out.
- **Decision (owner, 6 December 2026):** selling an old machine is recorded as other income (Sale of old equipment).

#### R5.6 Owner money

- **Decision (owner, 6 December 2026):** money the owner puts in, or takes out for themselves, is recorded as **Owner money in** and **Owner money out**. It shows in the cash view but is never income or expense, so it does not change profit. It has no category and no payee. If the owner paid a business cost personally, the admin records the expense and an Owner money in of the same amount on the same day.

### R6. Reports

#### R6.1 Monthly report

For a chosen month (Nigerian time, `Africa/Lagos`). It opens on the last full month.

**Profit view**
- Sales income: distributor orders, supermarket orders, each shown.
- Other income.
- Expenses by group and category, machinery included. A salary counts in the month it was paid, like every other figure (builder choice, following Q2).
- Distributor payouts (§R6.3).
- Loan interest.
- **Profit** = income − expenses − payouts − interest. A loss is shown as a loss, in words and colour.

**Cash view**
- Money in: sales, other income, loans received, owner money in.
- Money out: expenses (machinery included), payouts, loan repayments (whole amount), owner money out.
- **Net cash for the month.**

Each figure opens the list of records behind it: entries, payments received, refunds or payouts.

#### R6.2 Other reports

- **Year at a glance:** the twelve months side by side, with total income, total spending (expenses, payouts and loan interest), profit, and the year's profit so far.
- **Spending by category:** any date range, highest first, with each category's share of total expenses (machinery included; payouts and loan interest are not categories).
- **Loans:** every loan with what is still owed, and the total owed (on the Loans page, with its own CSV download).
- **Machinery:** every machinery entry in a year, with the total.
- **Download:** the monthly report, Entries, every list opened from a report figure (entries, sales or payouts), the Months list, the loans list and the three Reports sections download as a CSV file for an accountant, holding every row that matches the current filters (not only the rows on screen) with the same figures as the screen: amounts in naira with two decimals, a loss as a negative number with the word "Loss" beside it, and the monthly report with both its profit and cash views.

#### R6.3 Money already in the system

- **Sales income** is read from what the system already records, never typed again. **Decision (owner, 6 December 2026):** it counts **when the money arrives** (cash basis): Phase 1 payment credits and Phase 3 supermarket payments, less refunds, by their received date; voided ones are left out.
- **Distributor payouts** (Phase 3) count as money out on their payout date, as a line of their own. A voided payout is left out, except one voided as "{name} got this money; the record was wrong": that money did go out, so it still counts on its payout date while its "Settled outside the site" marks stand, at the amount actually paid (shares less any adjustment taken off) (owner, 6 December 2026). If a mark is undone, only that line stops counting.
- Shares "settled outside the site" with no payout behind them are not counted, because the site has no record of money going out for them; if money went out, the admin records it as an expense (Running the business › Other, with a note); a payout voided as "did not get this money" because it went to someone else is not counted either, so the admin records that money as an expense (Running the business › Other, with a note) and any money later recovered as Other income › Other, with a note; if a distributor paid money back outside the site (a held adjustment settled), the admin records it as Other income › Other, with a note.
- **The Phase 3 delivery charge** on a supermarket order is Charis's estimate of the delivery cost, not a payment. **Decision (owner, 6 December 2026):** it is **not** counted. The real fuel and driver costs are recorded as entries, so nothing is counted twice.
- When a sale or payout in a locked month changes later (§R5.1), the report and the Months screen show "Sales changed since this month was locked" (or "Payouts changed…") with the amount (owner, 6 December 2026).

### R7. Admin requirements

#### FR-50: Business records section
- **AC-50.1:** an admin sees **Business records** in the admin menu: Monthly report, Entries, Salaries, Loans, Reports, Months, Categories and payees. Anyone who is not an admin is refused by the database.
- **AC-50.2:** every screen works at 375 pixels wide with no sideways scrolling: lists and reports show as cards. The receipt control accepts JPG, PNG and PDF from the phone's camera, photos or files.
- **AC-50.3:** an admin can add, rename and switch off or on categories and payees (and change a payee's kind); system categories stay on; nothing is deleted; every change shows in the history.

#### FR-51: Record an expense or other income
- **AC-51.1:** the form asks for the fields in §R5.1; amount and date are checked before saving; the payee can be picked or added.
- **AC-51.2:** receipts are stored in a private bucket and opened only through a function that checks `is_admin()` on every request, as for Phase 1 receipts.
- **AC-51.3:** a double click or a lost reply never records the entry (or a salary batch, or a loan) twice. An entry that matches one already recorded (kind, date and amount are equal and either both payees are set and equal, or at least one side has no payee and both references are set and equal; otherwise no warning) is shown with that match and saved only when the admin ticks "This is a different payment" (builder choice). Typing a payee suggests the existing names that match.
- **AC-51.4:** a record dated in a locked month is refused, naming the month and pointing to Months.

#### FR-52: Edit or void an entry
- **AC-52.1:** edit and void need a reason; the kind cannot be changed; the old version stays visible in the entry's history.
- **AC-52.2:** an edit from an out-of-date screen is refused with "Changed by {name} at {time}. Reload to see it." and the typed values kept.
- **AC-52.3:** editing or voiding an entry in a locked month, or adding or removing its receipts, is refused until the month is reopened, and the entry page says so before anything is typed. On a new entry, salary, loan or repayment, the locked message appears as soon as a date in a locked month is chosen, and Save is refused.

#### FR-53: Salaries
- **AC-53.1:** staff pay list (§R5.3), with add and edit (with a reason for a pay change).
- **AC-53.2:** "Record salaries" as in §R5.3; every tick starts empty and Save is off until someone is ticked; a person already paid for the month is shown, and recording them again needs "Record another?"; a salary is refused while its salary month or its paid month is locked.

#### FR-54: Loans
- **AC-54.1:** record, edit and void a loan, and record its repayments (§R5.4), with the still owed figure worked out by the database; a repayment on a voided loan and a loan dated after today are refused; an existing loan in a locked month shows the locked message before anything is typed, and a new loan or repayment shows it as soon as a date in a locked month is chosen.

#### FR-55: Lock and reopen a month
- **AC-55.1:** Months lists each month with its status (open, locked, or reopened after a lock), who locked it and when, and every reopen with its date, who and reason (§R5.1).
- **AC-55.2:** lock and reopen use the two-step confirmation; reopen needs a reason.

#### FR-56: Reports
- **AC-56.1:** the reports in §R6, worked out by the database, never from figures sent by the browser.
- **AC-56.2:** every report figure matches the sum of the records it opens, sales and payouts included.
- **AC-56.3:** CSV downloads contain every row matching the screen's filters, with the same columns and figures as the screen.

### R8. Notifications

**Decision (owner, 6 December 2026):** none. Phase 5 sends no emails.

### R9. Release quality requirements

- No Phase 5 data is readable by a distributor or by the public. RLS on every table, and every view follows ARCHITECTURE §5.3.
- Every change to an entry, loan, staff member, payee or category is recorded with who, when, before and after, and cannot be deleted. A reason is recorded wherever one is asked: edits and voids of entries and loans, removing a file, reopening a month and changing someone's pay (builder choice: adding, renaming and switching off categories, payees and staff ask for none).
- Report totals are worked out in the database and proved by pgTAP tests on fixed data (including a loan, a machine, a voided entry, a refund, a voided payout, a payout voided as "got this money", and a locked month).
- Money is NGN in kobo, shown with the shared formatter.
- The test world (`npm run db:fresh`) gains a set of Phase 5 records in every state.

### R10. Definition of done

An admin records a month of business: ingredient and packaging purchases with receipt photos, fuel and a driver, rent and diesel, and the month's salaries from the pay list with one bonus. They record a ₦5,000,000 loan and a ₦3,600,000 machine bought with it, then the first loan repayment with its interest part. They fix one entry with a reason and void another. The monthly report shows sales from distributor and supermarket orders already in the system (by the date the money arrived), the Phase 3 payouts (including one voided as "got this money"), the expenses by category with the machine in full, the loan interest, and the profit. The cash view also shows the loan coming in and the whole repayment going out. The loans report shows what is still owed. They lock the month; a new entry dated in it is refused; they reopen it with a reason, add the entry and lock it again, and Months lists both events. A distributor sees none of it. The CSV matches the screen.

### R11. Owner's answers (6 December 2026)

| # | Question | Decision |
|---|---|---|
| Q1 | Who can see and record business records? | Every admin: "for now our admin is still our staff. we can change later" (§R4) |
| Q2 | When does a sale count? | When the money arrives (§R6.3) |
| Q3 | Machinery: whole cost when bought, or spread over its life? | Whole cost when paid: "we will update what we spent when we spent it" (§R5.5) |
| Q4 | Does Charis lend money out? | No: "we do not lend money" (§R3) |
| Q5 | Count the Phase 3 delivery charge automatically? | No; record the real fuel and driver costs (§R6.3) |
| Q6 | Load records from before launch? | Yes (§R5.1) |
| Q7 | Lock a month once checked? | Yes, and "you can still go back": reopen with a reason (§R5.1, FR-55) |
| Q8 | Track bank and cash balances? | Not now (§R3) |
| Q9 | Record supplier bills not yet paid? | No; record them when paid (§R3) |
| Q10 | Anything missing from the categories? | Anything that fits no category goes under Other, with a note (§R5.2) |
| D1 | The rules first written as Proposed (edit with a reason, no future dates, lock and reopen, starting categories, the salary flow, a loan is not income, the repayment limit, selling a machine as other income, owner money, no emails, POS) | All accepted (§R5, §R8) |
| D2 | A sale or payout corrected after its month is locked | It still changes the month, and the report says so (§R5.1, §R6.3) |
| D3 | Undo a void | No; record it again (§R5.1) |
| D4 | Receipt files are not in the database backup, as for Phase 1 receipts | Accepted for now, with a written recovery step (ARCHITECTURE §R8.3) |
| D5 | A payout voided as "got this money" | Counts as money out while its "Settled outside the site" marks stand, at the amount actually paid (§R6.3) |
| D6 | Which month the lock checks for a salary (review round 2) | Both months open: the month it is for and the month it was paid (§R5.1) |

### R12. Architecture and design

How Phase 5 is built is in ARCHITECTURE Part R; screens in DESIGN Part R, with mockups in `docs/mockups/business-records/` (canvas: https://claude.ai/artifact/Xc82bhkFnzuQcxycN6FnzX). The new tables and the Business records section need lines in `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `CLAUDE.md` (listed in ARCHITECTURE §R12); the owner's instruction of 6 December 2026 to build and merge without asking is the yes for them.

---

## Part B: Blog

Covers the website's blog (`/blog`, posts, author pages, share tags, sitemap and RSS) and the staff admin's Blog section. Built as Phase 6. Its sections are numbered §B1, §B2 and so on; a § number with no letter is a core section of this document.

**Product Requirements Document** | Draft v3 | 6 December 2026 (v3: review round 2 of PR #66: same-person stale words, repeats and gone in the criteria, the no-profile Author list, a date before "at" reworded. v2: review round 1 of PR #66: topic values, the rewording table, the pre-share check, Delete draft on screen, repeats and gone posts, author addresses, "Live again since", no-profile writers. v1: written from the Phase 6 investigation and its five-reviewer review (round 1: B1, B2, S1 to S16, D1 to D7 and the notes), with the owner's answers of 6 December 2026 built in.)

Every business choice in this PRD is a **Decision** by the owner (6 December 2026), except those §B11 marks as the builder's choices, which the owner can change. The limits (characters, picture sizes, counts) are the team's design. There are no open questions.

---

### B1. Product objective

The owner, 6 December 2026: staff write blog posts in the admin site using a ready template, press Publish, and the post appears on a Medium-style blog that shows every post with its author.

Phase 6 has two parts:

1. **The blog on the website** at `foodsfromcharis.com/blog`: a list of posts, one page per post, one page per author, share links, a sitemap and an RSS feed. It is a section of the existing website (`apps/website`) and uses its header, footer, cards and buttons.
2. **Blog in the staff admin** (`admin.foodsfromcharis.com/blog`): staff write, preview, publish, edit, take down and keep a short author profile.

**Outcomes** (the owner sets any targets): people find Charis through useful posts (recipes, how the foods are made, news), distributors and supermarkets get a plain place to read about working with Charis, and shared links look right on WhatsApp and Facebook. Phase 6 adds no tracking and no analytics service. **The one number to watch:** the number of live posts at each weekly look (ARCHITECTURE §11.1 "When something breaks"), noted with the date in the weekly-look log for the first three months after the footer link goes live, with no claim about what the blog causes. A share card check is part of every publish (FR-64), not a measure.

### B2. Words used in this document

| Word | Meaning |
|---|---|
| **Post** | One blog article: title, cover picture and its description, short summary, author, topic and the text (FR-66). |
| **Draft** | A post that has never been published. Only staff see it. |
| **Live** | A published post. Everyone can read it. Stored as `published`. |
| **Taken down** | A post that was live and was taken down. Only staff see it; it can be edited and published again. Stored as `unpublished`. |
| **Author** | A staff member's blog profile: the name readers see, a role, a photo and a short bio (FR-68). |
| **Topic** | One of five fixed topics; each post has exactly one. |
| **Marks** | The few plain-text signs the post box understands, such as `**bold**` (FR-66). |
| **Share card** | The title, summary and picture WhatsApp, Facebook and X show for a shared link. |
| **Blog switch** | The setting in the website and portal code that shows the footer's Blog link (FR-63). |

### B3. Scope

| Area | In Phase 6 | Later, or never |
|---|---|---|
| Blog home | `/blog` with the page heading and the list of all posts as cards, newest first, then Load more (FR-60) | A home page "From our blog" row (decide after a few posts are live) |
| Post page | `/blog/{post address}` with share links, the author box, up to three more posts and a closing band for shoppers or business readers (FR-61) | Comments, likes, reactions, follows |
| Author page | `/blog/author/{author address}` (FR-62) | Guest or outside authors; several authors on one post |
| Getting there | Blog in the website About menu and footer, and in the portal footer, behind each app’s blog switch (FR-63) | A separate top-level Blog link |
| Sharing and search | Share cards from the website's Worker, a sitemap, `/blog/rss.xml` (FR-64) | Newsletter sign-up, email to readers, tracking links |
| Writing | One writing template in the admin with a small toolbar, Preview, pictures (FR-66, FR-69) | A Word-like editor (it can replace the post box later and still save the same marks); scheduled publishing; tags |
| Publishing | Publish, edit a live post, take down, publish again, delete a draft that was never published (FR-67) | Approval steps; rolling back to an old version (history keeps the old text, FR-67) |
| Authors | Staff only, one profile each (FR-68) | Reader accounts |

### B4. Roles and permissions

As in earlier phases, there is one staff role, **admin**, and admins need their second factor (ARCHITECTURE §5.4). Every staff member is an admin, so every staff member can write and publish (owner, 6 December 2026: no approval step).

| Capability | Visitor | Distributor (portal) | Admin |
|---|---|---|---|
| Read live posts, author pages, the sitemap and RSS | Yes, no sign-in | Yes, on the website | Yes, on the website |
| See drafts and taken down posts | No | No | Yes, in the admin |
| Write, publish, edit, take down, delete a never-published draft | No | No | Yes |
| Choose the author of a post | No | No | Yes: any current admin who has a blog profile (§B11, builder's choice) |
| Edit a blog profile | No | No | Only their own (My blog profile) |

### B5. Content rules (every post and profile)

- **No prices** (Phase 1 rule): a naira price or a price-like number is refused, with the same rule and words as Website answers (PRD Part F FR-45): "Don't put prices on the website."
- **No phone, bank or other long numbers:** 8 or more digits in a row (after spaces, dots, slashes, commas, brackets, `+` and hyphens between them are removed) are refused with "Don't put phone or bank numbers here, and write dates with the month as a word." So a date is written "6 December 2026", never "06/12/2026".
- **No email addresses or social handles** in what readers see (FR-66): something shaped like `name@place.com` or a word starting with `@` is refused with "Don't put email addresses or @handles in posts. People can reach Charis from the Contact page."
- **Checks run on the words readers see only.** Link addresses and picture addresses are checked separately (ARCHITECTURE §B4.2), so a picture's file name never trips the number check.
- **No shop contact details** (owner, 6 December 2026, Phase 2): a post may link to Where To Buy, never give a shop's phone, WhatsApp, email or website.
- **Distributors and supermarkets posts** (owner, D6): no second check. When that topic is chosen, the writing template shows: "Link to the For distributors page, For supermarkets page or the terms rather than writing earnings, delivery or terms here. Those pages are kept up to date."
- **Pictures** (owner, D4 Q11): Charis's own photos only, and a photo with a person in it only with that person's OK. Each picture needs a description for people who cannot see it.
- **No long dashes** in any text we write (screens, seeded words, the Worker's tags, the sitemap and RSS) (CLAUDE.md). Staff-typed posts are shown as typed.
- **Plain English**, short sentences.
- **Known rewordings** (the checks are simple, so some ordinary phrases trip them; staff reword, as in Phase 4):

| Typed | Why it is refused | Write instead |
|---|---|---|
| "Bake at 180 for 25 minutes" | a number of 100 or more before "for" looks like a price | "Bake at 180 degrees for 25 minutes" |
| "Serves 100 per tray" | a number of 100 or more before "per" | "Serves about a hundred" or "Serves 100 people on a tray" |
| "06/12/2026" | the digits join into 8 or more | "6 December 2026" |
| "the 2026/27 season" | a number of 100 or more followed by "/" looks like a price | "the 2026 to 2027 season" |
| "In 2026 for the first time" | a number of 100 or more before "for" looks like a price | "For the first time this year" or "In 2026, for the first time" |
| "On 6 December 2026 at the market" | a year before "at" looks like a price | "At the market on 6 December 2026" |

In general a year (any number of 100 or more) straight before "for", "per", "at", "from", "each" or "/" looks like a price: move the year to the end of the sentence or add a comma after it.
| "Call 0803 123 4567" | a phone number | link to the Contact page |
| "Follow @charisfoodng" | an @handle | "Follow us on Instagram" (the footer has the links) |
| "500 naira", "N500", "#500" | prices | leave prices out; the portal shows them after approval |

Prices written fully in words ("five hundred naira") are not caught (a known limit, as Phase 4). Staff are trusted.

### B6. Website

#### FR-60: Blog home (`/blog`)

- **Owner decision (owner, 7 December 2026, looking at `/blog`: "we dont need all this" … "we just need the all posts the page is too noisy"):** the home is only the page heading and the list of all posts. The intro line, the See our products button at the top, the topic buttons (and `?topic=` on the home) and the featured "Newest post" block are gone. Topics still exist on posts: staff choose one in the admin and it shows as the card's tag; the home simply has no topic filter. The older mockup boards (`BlogHome`, `BlogHomePhone`, `States`) are superseded on these points and are not redrawn.
- The page top as About Us (the Phase 4 page tops): the small label "Stories, recipes and news" and the title "The Charis Blog", with the ringed photo. No lead line and no button.
- **Cards** for every live post, newest first (the newest post is simply the first card): cover, topic tag, title, summary, author photo and name, date and read time. The first load shows every card the database returns (up to 13), then **Load more posts** adds the next 12, until there are no more (then the button goes). A `?topic=` in the address is ignored.
- **States:** Loading (grey shapes where the cards will be), no posts at all ("No posts yet. Come back soon." with See our products), can't load ("We can't load the blog right now." with Try again) and Load more failing ("We can't load more posts right now." with Try again, keeping the cards already shown) (DESIGN §B2.5).

**Acceptance criteria**
- **AC-60.1:** Only live posts show, as cards, newest first by first publish date; the first card is the newest post. No intro line, See our products button, topic buttons, featured post or "Latest from Charis" heading show (owner, 7 December 2026).
- **AC-60.2:** With 13 live posts, 13 cards show and Load more posts never shows; with 14, 13 cards show, Load more adds the 14th and then goes. A post published between two loads never makes a card show twice. With one live post, one card shows.
- **AC-60.3:** The home has no topic filter: `/blog?topic=...` shows all posts, and each card shows its post's topic as its tag (owner, 7 December 2026; this replaces the earlier topic-button criterion).
- **AC-60.4:** Every state in DESIGN §B2.5 has its words and its Try again where named.
- **AC-60.5:** No side scroll at 375px, and the layout matches DESIGN §B2 at desktop and 375px.

#### FR-61: Post page (`/blog/{post address}`)

- All posts link, topic, title, summary, author line (photo, name linking to the author page, role, first publish date, read time), cover picture, the post, share links, the author box (photo, name, role, bio, More posts by {name}), three **More from Charis** cards (the newest other live posts of the same topic, filled up with the newest others), and a closing band with See our products and Where To Buy. Posts tagged Distributors and supermarkets instead end with Work with Charis, For distributors and For supermarkets.
- The post shows only what the marks allow (FR-66). Typed HTML shows as plain text. Links to `foodsfromcharis.com` pages open in the same tab; other links open in a new tab. A picture whose address is not one of Charis's blog pictures is not shown.
- The date shown is the first publish date, also after an edit or a re-publish.
- **Read time** is the number of words divided by 200, rounded up, at least 1 ("4 min read").
- An address that is not a live post (never existed, a draft, taken down) shows the website's "Page not found" page.

**Acceptance criteria**
- **AC-61.1:** A live post shows every part listed; a draft or taken down post's address shows "Page not found" (with the 404 status once the Worker is live, FR-64).
- **AC-61.2:** Every mark in FR-66 shows as DESIGN §B2.2 draws it; typed `<script>`, `<img>` and other HTML show as text; a `javascript:`, `data:` or other non-https link shows as plain text, not a link.
- **AC-61.3:** Read time is 1 min for 1 to 200 words, 2 min for 201 to 400 (199, 200 and 201 words tested).
- **AC-61.4:** More from Charis shows up to three other live posts, never the post itself, and leaves the section out when there are none.

#### FR-62: Author page (`/blog/author/{author address}`)

- Top as About Us: role as the small label, name as the title, bio, the number of live posts ("3 posts", "1 post"), and the photo in a yellow-ringed circle (a yellow circle with the first letter of the name when there is no photo).
- Their live posts as cards, newest first, 12 then Load more posts.
- An author with no live posts, or an unknown address, shows "Page not found".

**Acceptance criteria**
- **AC-62.1:** The post count equals the number of cards the page can load; drafts and taken down posts are never counted or shown.
- **AC-62.2:** An author with only drafts or taken down posts, and a former staff member with live posts, behave as stated (the second shows normally, D5).

#### FR-63: Getting to the blog

- **Footer:** the website footer's Company column's Blog link goes to `/blog` (an in-app link). The old link to `http://blog.charisfood.com` is removed. The link shows only when the **blog switch** is on (owner, D4 Q1).
- **Portal footer** (owner, D7): Blog after About Us, to `https://foodsfromcharis.com/blog`, behind the portal's own blog switch, turned on in the same release as the website's.
- **When the switch goes on:** only after the first posts are live, the Worker is live and its checks pass (ARCHITECTURE §B10), so a shared link never shows the plain site card (owner, D4 Q12; risk in the investigation).
- **Website link on now** (owner, 7 December 2026: "link the blog to the about us and footer"): the website's switch is on in the code, so Blog shows in the About menu (desktop dropdown and phone menu) and the footer's Company column, going to `/blog`. The portal's own switch stays off until launch step 9, since the portal links to the live `foodsfromcharis.com`, still the old site until the domain moves. The website is not live until the domain moves, so nothing public changes yet.
- Blog is in the About menu (owner, 7 December 2026). No home page blog row in Phase 6 (D4 Q3).
- Shopper posts end with links to Our Products (`/#products`) and Where To Buy (`/where`). Distributors and supermarkets posts end with Work with Charis and links to `/distributors` and `/supermarkets` (owner, 10 December 2026). Posts may link to `/product/{syrup,grain,meal,oats,date}`, `/where`, `/distributors`, `/supermarkets` and `/contact`.

**Acceptance criteria**
- **AC-63.1:** With a switch off, its footer does not show Blog (the website's is on from 7 December 2026, the portal's stays off until launch step 9); with it on, the website footer's Company column is About Us, Blog and Contact Us (the five-column footer of AC-42.1), with Blog going to `/blog`, and the portal's shows Blog after About Us going to `https://foodsfromcharis.com/blog`.
- **AC-63.2:** Blog appears under About in both the desktop and phone menus when the website blog switch is on.
- **AC-63.3:** The Blog link in the footer's Company column (AC-42.1) shows only when the blog switch is on, and goes to `/blog`.

#### FR-64: Sharing, search engines and RSS

- **Share links** (owner, D4 Q9): WhatsApp, Facebook, X and Copy link, as plain links with no tracking. Copy link says "Link copied." (or "Copy this link: {address}" with the address selected when the browser refuses).
- **Share cards** (owner, D2): when a post, the blog home or an author page is shared, WhatsApp, Facebook and X show its own title, summary and picture. The website's Cloudflare Worker fills these in for `/blog` addresses (ARCHITECTURE §B7).
- **Sitemap** at `/sitemap.xml`: the website's real pages and every live post and author page. `robots.txt` names it.
- **RSS** at `/blog/rss.xml` (owner, D4 Q10): the newest 20 live posts.
- **Pre-share check** (staff): a live post's side panel has **Open the post** and **Copy the address**. Once the post shows on the blog (not "Page not found"; this can take up to about 10 minutes after publishing), staff paste the address into WhatsApp to themselves once; the card should show the post's title and picture. If it shows "Charis Foods Limited" with no picture, they tell the lead developer (ARCHITECTURE §B10 failure table).

**Acceptance criteria**
- **AC-64.1:** A post's address returns its own `<title>`, description, canonical address, `og:title`, `og:description`, `og:image`, `og:url`, `og:type` `article` and `twitter:card` `summary_large_image`, with `&`, `<`, `"` and `'` escaped; a draft or taken down post's address returns status 404 with the "Page not found" page.
- **AC-64.2:** If the database is slow (over 3 seconds) or fails, a `/blog` address still returns the plain website page with status 200, never a 404.
- **AC-64.3:** `/sitemap.xml` and `/blog/rss.xml` are valid XML listing exactly the live posts (and, for the sitemap, the real pages and the author pages with a live post).

### B7. Staff admin

#### FR-65: Blog posts list (`/blog` in the admin)

- **Blog** in the admin bar after Website answers (DESIGN §B3.1).
- Every post with its cover, title, status (Draft, Live, Taken down) with a line under the title ("Not published yet", "Live since 3 December 2026", "Live again since 5 December 2026" for a post published again after a take down, "Taken down 2 December 2026 by Ada O."), topic, author and last change.
- A Show filter (All, Drafts, Live, Taken down), a Topic filter, search on titles and summaries, New post and My blog profile.
- Phones: the table becomes cards (as Website answers).
- Empty: "Nothing here yet." with New post. Loading and can't-load as the other admin lists.

**Acceptance criteria**
- **AC-65.1:** Only admins can open it (signed out, a distributor and an admin without the second code are turned away as elsewhere).
- **AC-65.2:** Each filter and the search show exactly the matching posts; the list works at 375px with no side scroll.

#### FR-66: Writing a post (`/blog/new`, `/blog/{id}`)

One screen, the writing template:

| Field | Rule |
|---|---|
| **Title** | 3 to 90 characters. Needed to save anything. |
| **Cover picture** | Needed to publish (FR-69). |
| **Describe the cover picture** | 3 to 150 characters; needed to publish. |
| **Short summary** | 10 to 200 characters; needed to publish. |
| **Author** | A current admin's blog profile; starts as the writer's own. Needed to publish. A writer with no blog profile still sees the list of colleagues with profiles, with "Save your blog profile first" and a link to My blog profile beside it; they can choose a colleague and publish, and everything typed stays. |
| **Topic** | One of Recipes, Our products, Healthy living, Distributors and supermarkets, News (owner, D4 Q6). Needed to publish. |
| **Post** | Up to 20,000 characters; at least 200 characters to publish; up to 10 pictures. |

- **Characters** are the one length unit: every limit counts characters after the start and end spaces are trimmed; a line break counts as one.
- **Saving a draft** needs only a title. Every maximum and every text rule (§B5) applies to every save. The minimums and the needed fields apply when publishing and when saving a Live or Taken down post.
- **The post box** (owner, D4 Q8): plain text with marks, a toolbar and a Write / Preview switch. The marks: `## ` heading, `### ` small heading, `**bold**`, `*italic*`, `- ` list, `1. ` numbered list, `> ` quote, `[words](address)` link, `![description](picture)` picture. The toolbar buttons (Heading, Small heading, Bold, Italic, List, Numbered list, Quote, Link, Picture) put the marks around the chosen words. Link asks for the address; Picture opens the picture picker and asks for its description. No colours, fonts or sizes.
- **Links** must start with `https://` or be a page on the website (starting with a single `/`). Anything else is refused with "Links must start with https:// or be a page on our website, such as /where."
- **Preview** shows the post exactly as the website will (the same rules, ARCHITECTURE §B6).
- **Side panel:** status, characters and words, read time, the post's address (made from the title; fixed from the first publish), a preview of the share card and of the blog card, and the buttons Save draft, Preview, Publish and Delete draft (or, once live, Save changes, Open the post, Copy the address and Take down; once taken down, Save changes and Publish again). Under Publish a line says what is still missing.
- **Distributors and supermarkets** topic reminder (§B5, D6).
- **Typed text is never lost:** a refused or failed save (rules, a stale screen, a lost connection) keeps everything typed on the screen, with the problem beside its field and "Not saved." at the top. Leaving with unsaved changes asks "Leave without saving? Your changes will be lost." (Stay, Leave).

**Acceptance criteria**
- **AC-66.1:** Each maximum accepts the limit and refuses one character over. Publishing or saving a Live or Taken down post accepts each publish minimum and refuses one character under. Drafts may omit the publish fields.
- **AC-66.2:** Each §B5 rule refuses with its words beside the field, in the title, summary, cover description and the post's visible words; a picture or link address never trips them; a phone number next to a picture is still refused.
- **AC-66.3:** Preview and the website show the same result for the shared test fixture (ARCHITECTURE §B6).
- **AC-66.4:** After any refused or failed save every typed field is still there.
- **AC-66.5:** The template works at 375px with the buttons in a bar at the bottom.

#### FR-67: Publish, edit a live post, take down, delete a draft

| Action | Allowed from | Result |
|---|---|---|
| Save draft | Draft | stays Draft |
| Save changes | Live, Taken down | stays as it is; on a live post the change shows on the website **within about 10 minutes** |
| Publish | Draft, Taken down | Live; the first publish fixes the address and the first publish date |
| Take down | Live | Taken down; it stays in the list and can be edited and published again |
| Delete draft | a Draft never published | gone from the list; its history stays |

- **Publish** asks once (owner, D4 Q4): "Publish this post? "{title}" by {author} will be on foodsfromcharis.com/blog for everyone within about 10 minutes. Its address, foodsfromcharis.com/blog/{address}, can't be changed after this." (Not yet, Publish).
- **Save changes on a live post** asks once (owner, D4 Q5): "Update the live post? Readers will see your changes within about 10 minutes." (Not yet, Update).
- **Take down** asks once: "Take down this post? It will be gone from the blog within about 10 minutes, and its address will show Page not found. It stays here as Taken down, and you can edit it and publish it again." (Keep it live, Take down).
- **Delete draft** asks once: "Delete this draft? It has never been published. This can't be undone." (Keep it, Delete).
- **No other delete** (builder's choice, §B11): a published post is taken down, never deleted.
- A deleted draft's history stays in the database; no screen shows it.
- **History** (`History` link): every create, edit, publish, take down and delete with who and when, and for each edit the words before and after for the title, summary, post, cover, cover description, topic and author, so a wrong edit can be checked and typed back. There is no restore button.
- **Stale screens:** if someone else saved the post since the screen loaded, Save says "Ada O. changed this post at 10:42. Your changes are still here: copy anything you need, then reload." and nothing is saved. If the same person saved it from another screen, it says "You saved this post at 10:42 from another screen. Your changes are still here: copy anything you need, then reload."
- **Repeats:** pressing Save, Publish or Take down again after the first press already worked (a lost reply, a double tap) is not an error: if nothing differs from what was saved and the same person made the last change, the screen shows the saved result.
- **Gone:** acting on a draft deleted from another screen says "This post is already deleted." and goes back to the list.

**Acceptance criteria**
- **AC-67.1:** Only the moves in the table succeed; every other move is refused and changes nothing (no history line).
- **AC-67.2:** The address is fixed from the first publish; the first publish date never changes.
- **AC-67.3:** Each action writes exactly one history line; a refused action writes none; edit lines hold before and after.
- **AC-67.4:** By two different admins, or with different fields: two saves of the same version end as one saved and one stale; two publishes at once end as one Live and one stale.
- **AC-67.5:** Every confirm says "within about 10 minutes" where shown above.
- **AC-67.6:** A repeat by the same person with nothing different (Save, Publish or Take down pressed again after it worked) ends as done, with no second history line.
- **AC-67.7:** Any action on a deleted draft, including saving a new post with its id, answers "This post is already deleted." and changes nothing.

#### FR-68: My blog profile (`/blog/profile`)

- **Name readers see** (2 to 60 characters, needed), **Role** (up to 60), **Photo** (optional; FR-69), **Short bio** (up to 300). The §B5 rules apply to all three texts.
- A staff member can be chosen as an author only once their profile has a name.
- The screen says: "Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis." (owner, D5).
- The author's address is made from the name and follows it until the author's first post goes live; after that it is fixed, so links never break.
- **Former staff** (owner, D5): a removed admin's profile stays, with their name and photo, on their posts and author page. They can no longer be chosen as the author of a post they are not already on. A picture that is wrong or was used without consent is removed by the lead developer (ARCHITECTURE §B9).

**Acceptance criteria**
- **AC-68.1:** A staff member can save only their own profile; the rules and limits apply as listed.
- **AC-68.2:** A removed admin's posts still show their name and photo; they are not offered in the Author list for other posts.

#### FR-69: Pictures

- JPEG, PNG or WebP (HEIC and other types refused: "{file} couldn't be added. Use JPG, PNG or WebP. On an iPhone, take a screenshot of the photo and choose that.", the receipts precedent, ARCHITECTURE §4.5).
- A picture over 20 MB is refused before anything else: "{file} is over 20 MB. Choose a smaller picture."
- The admin shrinks each picture in the browser to at most 1600 pixels wide and saves it as JPEG (PNG stays PNG). The **5 MB** limit applies to the shrunk file: "{file} is still over 5 MB after shrinking. Save it as a JPEG and try again."
- Covers also have a 640px copy. Cards, phone post pages (under 650px), and social share tags use this copy. Desktop post pages use the full cover. Pictures fit inside their frame without cropping (owner, 10 December 2026).
- Up to 10 pictures in a post, plus the cover; the eleventh is refused: "A post can have up to 10 pictures."
- A failed upload says "{file} didn't upload. Check the connection and try again." and changes nothing else on the screen.

**Acceptance criteria**
- **AC-69.1:** Each refusal above shows its words; a 5 MB shrunk file uploads, one byte over is refused by the bucket.
- **AC-69.2:** A picture uploaded on Safari's engine (WebKit) is shrunk and uploaded; a real iPhone is checked by hand before the footer link goes on.

### B8. Notifications

None. The blog sends no emails.

### B9. Release quality requirements

- The blog pages and the admin section work at 375px and on desktop, with a keyboard and a screen reader, to WCAG AA; the screen-reader pass and the colours are checked by hand before the footer link goes on.
- Only pictures, buttons and design-like pieces animate, never headings or text, and card text never fades (only the card's cover picture moves); nothing moves with reduced motion (DESIGN §B1).
- Card pictures load lazily and at card size (ARCHITECTURE §B6).
- A direct database call from the internet can read only live posts' public fields and their authors' public fields, and cannot write anything.
- Browser tests cover the blog pages, the footer in both switch states and the admin section, on desktop and phone, explicitly headless.

### B10. Definition of done

A staff member signs in to the admin on a phone, writes a recipe post with a cover and two pictures, previews it, publishes it, and within about 10 minutes sees it on `foodsfromcharis.com/blog`. They share it on WhatsApp and the card shows the post's own title, summary and picture. They fix a word in the live post, then take it down and see "Page not found" at its address within about 10 minutes. A visitor on a phone sees all live posts with topic tags, opens a post, opens the author page and finds Where To Buy.

### B11. Business decisions

| Decision | Status |
|---|---|
| The blog lives at `foodsfromcharis.com/blog` inside `apps/website` (`/blog`, `/blog/{slug}`, `/blog/author/{slug}`, `/blog?topic=`); the admin and portal keep their own addresses; staff write in the existing admin | **Decided 6 Dec 2026** |
| D1: two matching copies of the small marks reader, one in `apps/website` and one in `apps/admin`, both tested against one shared fixture file (the Phase 4 `text_rules.json` pattern); the website still imports nothing from `packages/shared` | **Decided 6 Dec 2026** |
| D2: a Cloudflare Worker script on the website for `/blog` share tags, the sitemap and RSS. This is new machinery and the owner said yes to it (CLAUDE.md "No extra machinery") | **Decided 6 Dec 2026** |
| D3: publish, edit and take down may take up to about 10 minutes to show; confirms and screens say "within about 10 minutes" (Phase 4 AC-45.2 precedent) | **Decided 6 Dec 2026** |
| D4: all 12 answers in §B12 accepted | **Decided 6 Dec 2026** |
| D5: former staff always keep their name and photo on their posts (the owner's choice, not the review's recommendation); profile data is kept by this decision; the lead developer has a removal path for a wrong or unconsented picture | **Decided 6 Dec 2026** |
| D6: no second check on Distributors and supermarkets posts; the template shows a reminder to link the agreed pages instead of restating earnings, delivery or terms | **Decided 6 Dec 2026** |
| D7: the portal footer gets Blog to `https://foodsfromcharis.com/blog`, in the same release as the website footer, behind its own switch | **Decided 6 Dec 2026** |
| No prices and no shop contact details (Phase 1 and Phase 2 rules) | **Decided** |
| **Builder's choices** (changeable by the owner; listed in full in ARCHITECTURE §B12): one length unit (characters) with minimums when publishing or saving a Live or Taken down post; Taken down is its own status; a never-published draft can be deleted and no other post is ever deleted; any current admin's profile can be chosen as author, recorded in history; addresses made by the database; edit history keeps before and after; email and @handle check; pictures saved as JPEG or PNG; 200 characters to publish | **Builder, 6 Dec 2026** |

### B12. Questions for the owner

**Historical decisions, 6 December 2026:** the owner accepted every proposed answer below ("D4: accept all 12"). See FR-63 for the later navigation decision.

| # | Question | Proposed, now decided |
|---|---|---|
| Q1 | The footer Blog link points to `http://blog.charisfood.com`. Change it to `/blog`, hidden until the first post is live? | Yes, through the footer switch pattern |
| Q2 | Add Blog to the header menu? | No, footer only |
| Q3 | A "From our blog" row on the home page? | Not in Phase 6 |
| Q4 | Who can publish? | Every staff member (admin), no approval |
| Q5 | Edits to a live post: live at once, or wait as a draft? | Live after one confirm (within about 10 minutes, D3) |
| Q6 | Topics? | Recipes, Our products, Healthy living, Distributors and supermarkets, News; one per post |
| Q7 | Authors: staff only, or outside writers? | Staff only; outside help credited in the text ("Written with...") |
| Q8 | Post box: marks with a toolbar and Preview, or Word-like? | Marks, toolbar and Preview |
| Q9 | Share buttons? | WhatsApp, Facebook, X and Copy link, plain links, no tracking |
| Q10 | RSS at `/blog/rss.xml`? | Yes |
| Q11 | Pictures: whose, and people in them? | Charis's own photos only, with the person's OK |
| Q12 | First posts? | Written by staff before the footer link goes live |

### B13. Architecture and design

Screens, styles and states are in DESIGN Part B and the mockups in `docs/mockups/blog/`. How it is built (tables, functions, access, the picture bucket, the marks reader, the Worker, tests, build order and release) is in ARCHITECTURE Part B, summarised in `docs/ARCHITECTURE.md`.

---

## Part H: Help in the admin and the portal

Covers the **Help** box on every admin and portal page, the admin's **Help answers** section where staff keep the answers, and the **Questions for the team** list where staff reply to questions the answers don't cover. Built as Phase 7. Its sections are numbered §H1, §H2 and so on.

**Product Requirements Document** | Draft v1 | 13 December 2026 (v1: the owner's request and answers of 13 December 2026, §H11.)

### H1. Product objective

Staff and distributors can find out for themselves how to do something ("how do I make a shop a branch of a head office?") or what something means ("what is net due?"), without asking the owner. It works like the website's Ask Charis (Part F): written answers that staff keep, matched in the browser, with no AI. When nothing matches, the question goes to the Charis team, who reply in the same box and can turn the reply into an answer for everyone.

### H2. Words used in this document

- **Help box:** the panel that opens from the **Ask Charis** button on every signed-in admin and portal page. People only ever see the name Ask Charis; "Help" is the team's name for this part and the admin section Help answers.
- **Help answer:** a question and its written answer, kept by staff, for one **audience**: **Staff** (shown only in the admin) or **Distributors** (shown only in the portal).
- **Question for the team:** a question someone sent from the Help box because no answer matched. It belongs to the person who asked it.
- **Reply:** the team's written reply to one question for the team. Only the asker and staff see it.

### H3. Scope

**In:** the Help box in the admin and the portal; the admin's Help answers section (add, edit, switch off, history, suggested questions); Questions for the team (send, reply, close, save a reply as an answer); an email to a distributor when their question is answered; 27 starting answers (§H8).

**Out:** AI or any outside answering service; reading or explaining anyone's orders, money, balances or other records (the box explains how the system works, never a person's own data: owner, 13 December 2026); live chat or typing indicators; files or pictures in questions or answers; the website (Ask Charis stays as it is, with its own answers); a distributor seeing staff answers or another distributor's questions.

### H4. Roles and permissions

| | Admin (staff) | Distributor, pending or approved | Signed out |
|---|---|---|---|
| Help box | yes, Staff answers | yes, Distributors answers | no |
| Send a question for the team | yes | yes | no |
| See replies | own questions | own questions | no |
| Help answers section | add, edit, switch off, see history | no | no |
| Questions for the team list | see all, reply, close | no | no |

Only pending and approved distributors see the Ask Charis button in the portal. A declined applicant, someone still completing their profile, and a closed account do not (the team's choice, §H11); the database refuses them too. For a pending distributor, an answer's link to a page only approved distributors can open (My orders, My supermarkets, Payouts) is left out, and the answer's text still shows. Roles are checked in the database (core §5), not by hiding buttons.

### H5. Content rules (every answer and reply)

- Plain text, line breaks kept. No pictures or files.
- No money amounts in a Help answer (the forms of a price in ARCHITECTURE §F3.1: "₦5,000", "#5,000", "N5,000", "naira"): prices change, and the portal's Products page is the only place they are shown. Refused with "Don't put prices in Help answers. Point people to the page that shows them."
- The price rule and the digit rule below apply to an answer's main question, other ways and answer. A reply is checked for prices and digits; a question for the team for digits and email addresses.
- No run of 8 or more digits, counting through spaces, dashes, dots, slashes, commas, brackets and "+" between them (a bank account or phone number, as Phase 4's rule), in a Help answer or a reply: "Don't put bank account or phone numbers here. Bank details come only from the invoice." Dates are written with the month as a word.
- No long dashes in the starting answers (core UI rules). Text staff type is shown as typed.

### H6. The Help box

#### FR-70: The box

- The box is the same type as the website's Ask Charis (owner, 13 December 2026: "this should be the same type on the website"): the same button, panel and behaviour, with the words below (DESIGN §H1).
- An **Ask Charis** button, the website's Ask Charis pill with the same words (owner, 13 December 2026, showing the website button: "like this"; only its round icon on phones), sits at the bottom right of every signed-in admin and portal page. It never covers a page's main button on a phone (same rule as Ask Charis, DESIGN §F3.1).
- Pressing it opens the box: a panel on desktop, full screen on a phone. It opens with "Hi, ask how to do something or what something means.", up to 6 suggested questions as buttons, and a field "Type your question".
- The person presses a suggested question or types one and presses Send. The box shows the question, then the answer, then the answer's one link if it has one (for example **Open Outlets**). Earlier questions stay above while the box is open.
- If no answer is clearly best but up to three are close: "Did you mean:" with those questions as buttons, and **Send to the Charis team**.
- If nothing matches: "Nobody has written an answer for that yet." with **Send to the Charis team** and **See common questions**.
- **Send to the Charis team** sends the typed text as a question for the team and says "Sent. The Charis team will reply here." Nothing is sent without pressing it.
- A **Your questions** tab in the box lists the person's own questions for the team, newest first, each with its status: **Waiting for a reply**, **Answered** (with the reply, who replied and when) or **Closed** (closed by staff without a reply).
- When a reply arrives that the person has not seen, the Ask Charis button shows a dot and "1 new reply" for screen readers; opening Your questions marks it seen.
- Under the text field, in small text: "Answers are written by the Charis team. Ask Charis is not a person. Questions you send are read by Charis staff and kept for up to 180 days after the reply. Don't type passwords or bank details."
- Close (X) and Escape close the box and return focus to the Ask Charis button. The conversation stays while the person moves between pages, until they close the tab or sign out. It is kept in the tab's session storage under the person's user id, and cleared on sign-out, so the next person to sign in on that tab starts with an empty box.
- The text field takes at most 300 characters.

**Acceptance criteria**
- **AC-70.1:** Works with a keyboard alone, as AC-43.1; new answers are announced (`aria-live="polite"`).
- **AC-70.2:** At 375px the box is full screen with no side scroll, the field stays in view with the phone keyboard open, and every button is at least 44px tall.
- **AC-70.3:** An empty or space-only Send adds nothing and shows "Type a question first."; 1 or 2 characters show "Type a little more, at least 3 letters."; after a failed send or a refusal the text stays in the field.
- **AC-70.4:** If the answers can't be loaded, the box says "Help isn't available right now." with Try again. It never shows a technical error.
- **AC-70.5:** The admin box shows only Staff answers and the portal box only Distributors answers. A distributor receives no Staff answer from any function, view or table (tested in the database).
- **AC-70.6:** The box adds no AI service and no library; matching runs in the browser on the answers already loaded.
- **AC-70.7:** After sign-out, or when a different person signs in on the same tab, the Ask tab is empty and the loaded answers and suggested questions are dropped, so the next person's box loads only their own audience's answers.
- **AC-70.8:** The Ask Charis button shows a dot when a reply is unseen, checked when the page changes, the tab regains focus or the box opens, at most once a minute (so a dot can take up to a minute, and a page left alone shows it at the next of those; tested with a fake clock at 59 and 61 seconds). Opening Your questions clears the dot only for the replies it showed; a changed reply brings it back.
- **AC-70.9:** Loading follows Ask Charis (AC-43.6 and DESIGN §F3.4): nothing is requested before the box is first opened; a load that takes over 8 seconds shows the can't-load state; a failed reload keeps the answers already loaded; a question typed while loading waits for them; no cookie is set and every request goes to the Supabase host. If the database refuses the person (signed out elsewhere, or their account changed), the box says "Sign in again to use Ask Charis." Try again on a failed send reuses the same question id.
- **AC-70.10:** A pending distributor's answers never show a link to My orders, My supermarkets or Payouts (tested in the database).

#### FR-71: How a question is answered

In this order, on the answers for the person's audience that are on:

1. **Exact question:** typed exactly as an answer's main question (ignoring case, spaces and end punctuation).
2. **Best match:** the text is matched against each answer's main question and other ways of asking, as Ask Charis's staff answers are (FR-44 step 4, ARCHITECTURE §F6.1: ignoring case, punctuation, plurals and small words). The best is shown if it is clearly better than the rest; otherwise "Did you mean:" with up to 3.
3. **No match:** as in FR-70.

There are no live answers (no shop search) and no fixed price answer. The field takes at most 300 characters, so nothing longer is matched or sent.

**Acceptance criteria**
- **AC-71.1:** The worked examples in ARCHITECTURE §H6.1 give the answers listed there (a Vitest table run on the starting answers' real text), including near misses ("Did you mean"), no match, and case, punctuation and plural changes.

### H7. Staff admin

#### FR-72: Help answers

A new admin section, **Help answers** (menu item after Website answers), with two tabs: **Answers** and **Questions for the team**.

- **Answers list:** every answer with its main question, audience, on or off, suggested or not, and last changed date. Filter by audience; search.
- **Add or edit:**
  - **Main question** (required, 3 to 120 characters).
  - **Other ways people ask** (up to 10 short phrases, each 2 to 80 characters).
  - **Answer** (required, not blank, up to 1,000 characters).
  - **Audience:** Staff or Distributors (required). An answer for both is written twice, once for each, because the steps differ.
  - **Link** (optional): one page from a fixed list for that audience (admin pages for Staff, portal pages for Distributors; ARCHITECTURE §H6.2), shown as **Open {page}**.
  - **Show as a suggested question** (tick) and its order, 1 to 6 per audience.
  - **On or off.**
  - A live preview of how it looks in the box.
- **Rules:** §H5. Two answers for the same audience can't have the same main question (ignoring case, spaces and end punctuation). No more than 6 suggested per audience.
- Every change is recorded (who, when, what changed), as Website answers are.

**Acceptance criteria**
- **AC-72.1:** Only admins can add, edit or switch off answers.
- **AC-72.2:** A change shows the next time the box is opened, or a question is sent, once the box's copy is over 5 minutes old (tested with a fake clock on both sides of 5 minutes).
- **AC-72.3:** Works at 375px as other admin sections.

#### FR-73: Questions for the team

- **Sending** (FR-70): 3 to 300 characters. A question with 8 or more digits counted as in §H5 (through spaces, dashes, dots, slashes, commas, brackets and "+"), or an email address, is refused with "Take out numbers and email addresses, then send it again. Don't send bank details here." A person can have at most 5 questions waiting at once; a 6th is refused with "You have 5 questions waiting. The team will reply soon." Sending the same text again while it is waiting adds nothing, and is never refused as a 6th.
- **Staff list:** waiting questions first, oldest first, then answered and closed. Each shows the text, who asked (staff name, or the distributor's business name and reference, with a link to the distributor), Admin or Portal, and when.
- **Reply:** a text field (1 to 1,000 characters, §H5) and **Send reply**. The question becomes Answered. A tick **Also save as a Help answer** opens a new answer, switched off, with the question as its main question (cut to 120 characters, with the field's length message shown if it was cut), the reply as its answer and the asker's audience, for staff to tidy before switching it on. For a distributor's question, an answer that contains that distributor's business name or reference is refused ("Take out anything that names this person or business."). The main question is checked by the §H5 rules like any answer.
- **Close without a reply** (for a question that is not a real question): the asker sees it as Closed. A closed card still has a **Reply** field. A closed question can still be replied to, which makes it Answered, so a mistaken close is undone by replying.
- A reply can be corrected by sending another; the asker sees the latest, and the history keeps both.
- The admin home shows a tile **Questions for the team** with the waiting count and the age of the oldest (DASH-07 style; over 24 hours the age is shown as an error) when any are waiting, linking to the list. Staff get no email for a new question (the team's choice, §H11).
- **Keeping:** answered and closed questions are deleted once 180 days (of 24 hours) or more have passed since the reply or close, the next time staff open the list or anyone sends a question (no scheduled job, as Phase 4). Waiting questions are kept until answered or closed. A person's own list never shows a question past its 180 days, even before it is deleted. There is no separate reopen: staff reply to a closed question instead. A person cannot withdraw a waiting question; staff close any sent by mistake (a known limit: with 5 waiting, the person waits for staff).

**Acceptance criteria**
- **AC-73.1:** A distributor sees only their own questions and replies; a staff member's question is seen only by staff (tested in the database).
- **AC-73.2:** A 6th waiting question is refused, also when two are sent at once; the same text twice while waiting is kept once; a repeated send of a saved question (same id) is `done`, never refused.
- **AC-73.3:** A reply with 8 or more digits in a row is refused with the §H5 words.
- **AC-73.4:** Only admins can reply or close.
- **AC-73.5:** A question with 8 or more digits counted as in §H5 or an email address is refused: "0803 123 4567" and "06/12/2026" are refused, "0803 123" (7 digits) is not.
- **AC-73.8:** An answer saved from a distributor's question is refused when its main question, other ways or answer contains that distributor's business name (at least 4 characters) or reference, ignoring case and extra spaces; an answer saved from a staff member's question has no such check.
- **AC-73.6:** A reply to a closed question makes it Answered; close of an answered or closed question, and a stale reply or close, are refused; a second reply keeps both in the history and queues a new email (FR-74).
- **AC-73.7:** The limits are tested one under and one over: question 2/3 and 300/301 characters, reply 1,000/1,001, main question 120/121, other ways 10/11 and each 1/2 and 80/81, 7 and 8 digits, the 6th and 7th suggested; switching an answer back on when its suggested place has been taken is refused with "Another answer has this place. Choose another."

#### FR-74: Reply email to a distributor

When staff reply to a distributor's question, the distributor gets an email, "Charis has answered your question", saying "The Charis team has replied to a question you asked in Ask Charis. Sign in to the portal and open Ask Charis, then Your questions, to read it." with a link to the portal. The email does not include the question or the reply. Staff who ask get no email; the dot on their Ask Charis button shows the reply.

**Acceptance criteria**
- **AC-74.1:** A reply queues an email through the core notification jobs (core §9); a failed email never undoes the reply. As every distributor email, a newer unsent Help email replaces an older one, so replies close together send one email (it holds no question or reply text, so nothing is lost); a reply after an email was sent sends another.
- **AC-74.2:** The email holds no question text, reply text, amount or bank detail.

### H8. Starting answers

27 answers (18 for staff, 9 for distributors) are added with the database change, written by the team from these documents in plain words. Their full text is below, for the owner to approve before launch. Staff can edit or switch any of them off. Staff answers 1 to 4 describe supermarket shops as PR #81 (supermarkets are outlets, merged 13 December 2026, 044d686) built them. Each answer was checked against the admin and portal screens of 13 December 2026, with button and field labels as they appear there. The text is loaded exactly, with each `<br>` as a new line. "Other ways" are extra phrases for matching, separated by semicolons; "Link" is a key from ARCHITECTURE §H6.2 ("None" for no link); "Suggested order" is the order shown when the box opens. The worked examples in ARCHITECTURE §H6.1 hold for this text.

**Staff (admin):**

| # | Main question | Answer | Other ways people ask | Link | Suggested order |
|---|---|---|---|---|---|
| 1 | How do I make a shop buy from Charis? | 1. Open Outlets and open the shop. If it isn't there yet, add it with + Add outlet and save it first.<br>2. At the top of its page, tick This shop buys from Charis.<br>3. Under How it is billed, choose Add it as a branch of a supermarket that already buys from Charis and pick the Supermarket it belongs to (that supermarket pays), or choose It is a new supermarket and pays its own invoices and check the billing details: Name on invoices, Billing contact, Billing phone, Billing address and Billing state.<br>4. Press Save.<br>Only shops ticked this way take orders and show under Supermarkets. Shops supplied only by distributors stay unticked. A shop needs a name, town, street address and phone before it can take orders. | shop buys from charis; add a supermarket; new supermarket account; start billing a shop; supermarket customer | `outlets` | 4 |
| 2 | How do I make a shop a branch of a head office? | 1. Open Outlets and open the branch's shop. If it isn't there yet, add it with + Add outlet and save it first.<br>2. Tick This shop buys from Charis.<br>3. Choose Add it as a branch of a supermarket that already buys from Charis (that supermarket pays).<br>4. In Supermarket it belongs to, pick the head office's supermarket, then press Save.<br>The supermarket then pays for all its shops, and the branch shows on that supermarket's Shops tab under Supermarkets.<br>The head office must already buy from Charis. If it doesn't, first tick its own shop and choose It is a new supermarket and pays its own invoices.<br>A shop that already buys from Charis can't be moved to another supermarket from its page. | add a branch; branch of a supermarket; head office pays; join a supermarket; add shop to head office | `outlets` | 5 |
| 3 | Why is a branch not listed on its own under Supermarkets? | Supermarkets lists each supermarket that buys from Charis once, not each shop. A branch billed to a head office belongs to that supermarket, so it shows on the supermarket's page, on the Shops tab (Shops billed here), with its orders, what it owes and who earns on its orders. In the list, that supermarket shows Head office pays and its number of branches.<br>To find a branch, open Supermarkets, then Accounts, and open its supermarket. Or open the shop in Outlets: its Buys from Charis panel names the head office and has Open its orders and statement.<br>A shop that isn't ticked This shop buys from Charis isn't under Supermarkets at all. | branch not listed; cant find a branch; branch missing; where is the branch; shops billed here | `supermarkets` |  |
| 4 | How do I stop a shop buying from Charis? | 1. Open Outlets and open the shop.<br>2. In the Buys from Charis panel at the top, open Stop buying from Charis.<br>3. Write the Reason, press Stop buying from Charis, then Yes, stop.<br>New orders can no longer be made for the shop. Its past orders and invoices stay, it stays in Outlets and on Where To Buy, and its supermarket stays open, so the shop can rejoin it later.<br>It can't stop while it has orders not complete or distributor shares not yet paid out. Finish those first.<br>To close a whole supermarket, open it under Supermarkets, Accounts and use Close account. To take a shop off the website, use Hide from website on its outlet page. | stop billing a shop; remove a branch; no longer buys from charis; stop supplying a shop; untick buys from charis | `outlets` |  |
| 5 | What does "earns on orders" mean? | Earns on orders names the distributor who earns a share on a supermarket shop's orders, or None. Each shop has its own, and shops of one supermarket can have different distributors.<br>The share on each order is the margin (supermarket price minus distributor price, times the quantity invoiced) less the part of the delivery charge the distributor carries. It becomes due once the supermarket has paid that invoice in full.<br>To change it: Supermarkets, Accounts, open the supermarket, Shops tab, Change under the shop. Choose the distributor or None, write the Reason, then Change link and Yes, change it. It affects new orders only, and the old distributor's unpaid shares on that shop are forfeited.<br>It is separate from Linked distributor account on the outlet page. | earns on orders; link a distributor to a shop; who earns on a branch; change the distributor; distributor share | `supermarkets` |  |
| 6 | How do I add a shop to Where To Buy? | 1. Open Outlets and press + Add outlet.<br>2. Fill in Business name, Outlet type, State, Town (or add a new town) and Street address, written as you'd give it to a driver, with no map code. Branch label, area, contact details and products are optional.<br>3. Press Save and publish to show it on Where To Buy, or Save draft to finish later.<br>Contact details are for staff only and never shown on the website. To take a shop off the website later, open it and use Hide from website. | add an outlet; new outlet; add a stockist; publish a shop; where to buy | `outlets` |  |
| 7 | How do I approve a distributor? | 1. Open Applications. The Waiting tab lists new applications.<br>2. Pick the applicant and check their details, and any Possible match with another account (same phone, business name or address).<br>3. Add an Internal note (admin only) if you need one.<br>4. Press Approve distributor, then Yes, approve.<br>They can then see prices and order, and they are emailed. Their phone on file becomes the number Charis calls before paying them supermarket shares.<br>To turn an application down, write the Message when declining (the applicant will see this), press Decline application, then Yes, decline. | approve an application; new distributor application; decline an application; accept a distributor; applications waiting | `applications` | 3 |
| 8 | How do I confirm a payment? | 1. On Queues, open Payments awaiting review and press Review on the order.<br>2. Check Charis's bank account first. Nothing is filled in for you.<br>3. Under Record payment, enter the Bank reference, Credit date, Whole credit on the statement and Amount for this invoice.<br>4. Tick I have checked this credit in Charis's bank account.<br>5. Press Record payment, then confirm.<br>When the money covers the invoice, the payment is confirmed and the delivery lead time starts from that moment, not from the credit date. Next, schedule the delivery.<br>If the bank gave no reference, use the link No bank reference? Reconcile by hand, which opens its own page. | record a payment; accept a payment; payments awaiting review; check a receipt; mark an order paid | `orders` | 1 |
| 9 | What do I do when a payment does not match the invoice? | When you record a payment that is less or more than the invoice, the screen asks What should happen?<br>Less: Create a new invoice for what was received and replace the old one (the reason you write prints on the new invoice), or Wait for the balance (with a message to the distributor).<br>More: Create a new invoice, or The customer is due a refund.<br>If you find no payment at all, or the receipt is wrong, use Flag a problem instead: choose What is wrong?, write the Message to distributor, then Flag as needing attention and Yes, flag it.<br>The order page's Actions show what else the order allows, such as Record a refund. | short payment; paid less than the invoice; overpaid; wrong amount paid; flag a problem; refund a distributor; record a refund | `orders` |  |
| 10 | How do I set a delivery date? | Distributor orders:<br>1. On Queues, open Confirmed, to schedule and press Schedule.<br>2. Choose a date from the Earliest allowed delivery date shown. Add a note to the distributor if you want.<br>3. Press Approve for delivery, then Yes, approve. The order becomes Ready for delivery and the distributor is emailed the date.<br>A date can be set only once payment is confirmed. To change it later, enter the new date with a message to the distributor and a reason, press Save new date, then Yes, change the date.<br>Supermarket orders: open the order under Supermarkets, Orders, open Set delivery date, choose the Delivery date, press Set date, then Yes, save. | schedule a delivery; change the delivery date; reschedule a delivery; approve for delivery; delivery date | `orders` | 2 |
| 11 | How do I make a supermarket order? | 1. Open Supermarkets, then Orders, and press + New order.<br>2. Choose the Account (the supermarket) and the Branch to deliver to.<br>3. Add each product with Product and size and Quantity, using + Add product for more.<br>4. Fill in the Supermarket's order number (LPO) if there is one, and the Delivery charge (Charis's cost, not on the invoice). If a distributor earns on the shop, fill in what the Distributor carries, or leave it empty for the suggested half.<br>5. Check the Summary, press Save and issue invoice, then Yes, issue the invoice.<br>Then set its delivery date on the order page. | new supermarket order; enter an lpo; order for a supermarket; supermarket invoice; create a supermarket order | `supermarket_orders` | 6 |
| 12 | What does "net due" mean? | Net due is what Charis will actually pay a distributor now for supermarket shares: the shares due, less any adjustments still owed back, never below zero.<br>An adjustment comes from a return after a share was paid out. The difference comes off the distributor's next payout, with the reason shown to them.<br>Distributors see the net in the portal as Due to you. Staff see it under Supermarkets, Distributor payouts as Payable now, and on a distributor's payout screen as the payout total after adjustments.<br>If the adjustments are larger than the shares due, nothing is paid until more shares are due. | net due; due to you; payable now; owed back; what is an adjustment | `payouts` |  |
| 13 | How do I record a payout to a distributor? | Pay from the bank first, then record exactly what you sent.<br>1. Open Supermarkets, then Distributor payouts, and open the distributor.<br>2. Check the Payout account. If it changed since the last payout, confirm the new one by phone before paying.<br>3. Under Shares due, keep ticked the shares you paid. Adjustments come off the payout: untick one only if the money was already sent without it.<br>4. Call the number Charis trusts, shown on the screen.<br>5. Fill in Date paid, Method, Bank reference and Number you called, and tick the box that you phoned them and confirmed this account.<br>6. Press Record payout, then Yes, record it. The distributor is emailed. | pay a distributor; distributor payout; record a payout; pay supermarket shares; send a payout | `payouts` |  |
| 14 | What does void mean, and when can I void? | Void takes off a record that was a mistake. You always give a reason.<br>Bank credit on a distributor order: on the order, under Bank credits, press Void. It is for money put on the wrong order, and isn't offered once the order is delivered. For a typing mistake, use Correct instead.<br>Payout: Supermarkets, Distributor payouts, open the distributor, then Void on the payout. Choose whether they did not get the money (their shares become due again and they are emailed) or got it and the record was wrong. A payout with a share settled outside the site can't be voided until that settlement is undone on the order.<br>Business records entry: open it, write Why void it? and press Void. A void can't be undone, and nothing in a locked month can be voided. | void a payout; void a credit; void an entry; undo a payout; cancel a payout | None |  |
| 15 | How do I write a website answer for Ask Charis? | 1. Open Website answers and press Add answer. Or open Questions with no answer and press Write an answer next to a question visitors asked.<br>2. Write the Main question, Other ways people ask (one per line, up to 10) and the Answer (up to 600 characters, plain text, no prices and no phone or bank numbers).<br>3. Choose up to two buttons for links, and the Topic.<br>4. To show it when the box opens, tick Show as a suggested question and give its Order (up to 6 are shown).<br>5. Set Status to On, check Preview, then press Save.<br>These answers are for the public website. Help answers for the admin and portal are kept in Help answers. | website ask charis answer; add a website answer; questions with no answer; answer a visitor question; edit a website answer | `website_answers` |  |
| 16 | How do I publish a blog post? | 1. Open Blog and press New post.<br>2. Fill in the Title, the cover picture (Choose picture), Describe the cover picture, Short summary, Author and Topic. The Author must have a blog profile (My blog profile).<br>3. Write the post and use Preview to check it. Save draft to finish later.<br>4. Press Publish, read the check that opens, then press Publish in it to confirm.<br>It shows on foodsfromcharis.com/blog within about 10 minutes. Its address can't be changed once it is published. To take it off the website, use Take down. | write a blog post; new blog post; post on the blog; take down a post; blog | `blog` |  |
| 17 | How do I add an expense in Business records? | 1. Open Business records, then Entries, and press + Record.<br>2. Under What is it?, choose Expense.<br>3. Fill in Date paid, Amount, Category, Paid to, How was it paid? and Reference. A Note is needed when the category is Other.<br>4. Add receipts if you have them (up to 3 files: PDF, JPG or PNG).<br>5. Press Save entry.<br>If it looks like a payment already recorded, check the one shown, and tick This is a different payment only if it is.<br>Salaries are recorded on Salaries, and new loans on Loans. A locked month can't take new entries. | record an expense; add a business expense; record money spent; expense receipt; business records entry | `records` |  |
| 18 | How do I reply to a question for the team? | 1. Open Help answers and choose Questions for the team. Waiting questions are at the top, oldest first.<br>2. Type your reply in the Reply field and press Send reply. The person sees it in Ask Charis under Your questions, and a distributor also gets an email.<br>3. Tick Also save as a Help answer if others will ask the same thing. The answer opens switched off: take out anything that names the person, then switch it on. | reply to a question; questions for the team; answer a staff question; answer a distributor question | help_answers | |

**Distributors (portal):**

| # | Main question | Answer | Other ways people ask | Link | Suggested order |
|---|---|---|---|---|---|
| 1 | How do I place an order? | 1. Open Products. Prices show once Charis has approved your account.<br>2. Set the quantity for each product you want (each has a minimum) and press Add to cart.<br>3. Open Cart. Check the items and the Deliver to address (Change address takes you to your Profile).<br>4. Press Place order.<br>You'll get an invoice with the bank account to pay. Your order isn't paid until Charis confirms the money in its bank. | how to order; make an order; add to cart; buy products; order products; see prices; why can't I see prices | `products` | 1 |
| 2 | How do I pay for an order? | 1. Open Orders, open the order and press View invoice and pay.<br>2. Under How to pay, send the Amount to pay by bank transfer, from your bank, to the exact account shown.<br>3. In the transfer narration, put your dealer reference and the invoice number. Both are shown, with copy buttons.<br>4. Press I have paid. Upload your receipt (PDF, JPG or PNG, up to 3 files), fill in Amount you paid, Date of payment and Payer name, then press Submit payment.<br>Charis then checks its bank and confirms your payment. One transfer for each invoice is easiest. | bank transfer; upload my receipt; pay my invoice; i have paid; how to pay | `orders` | 2 |
| 3 | When will my order be delivered? | Delivery is at least the number of days shown under How to pay on your invoice page, counted from when Charis confirms the money in its bank, not from when you upload your receipt.<br>Once your payment is confirmed, Charis sets your delivery date. You'll get an email, and the date shows on your order in Orders.<br>If the date has passed, your order says so: contact Charis. | when will my order come; delivery date; how long does delivery take; when is my delivery; order not delivered | `orders` | 3 |
| 4 | What does "Payment under review" mean? | Charis has your receipt and is checking that the money has arrived in its bank account. Do not pay again.<br>When the money is found, your order shows Payment confirmed and you get an email. Your delivery date is set after that.<br>If something doesn't match, Charis will contact you, or your order will show what is needed, such as another receipt.<br>Paid twice by mistake? Contact Charis. | under review; receipt under review; payment not confirmed yet; waiting for confirmation; payment pending | `orders` | 4 |
| 5 | What do I do if Charis needs another receipt? | Your order shows Charis needs another receipt, or We can't find your payment. Do not pay again.<br>1. Open Orders and open the order.<br>2. Press Send corrected receipt, or Send another receipt.<br>3. Upload a clear receipt: PDF, JPG or PNG, up to 3 files. On an iPhone, a screenshot works best.<br>4. Check Amount you paid, Date of payment and Payer name, then press Submit payment.<br>If you have not paid yet, pay the amount shown to the exact account on your invoice first. | wrong receipt; send another receipt; new receipt needed; cant find my payment; receipt rejected | `orders` | 5 |
| 6 | How do I earn from supermarkets? | As an approved distributor, you earn when Charis links a supermarket shop to you, for example one you introduced. Contact Charis to tell us about a supermarket.<br>For each order Charis delivers to a shop linked to you, your share is the margin (supermarket price minus distributor price) less your part of the delivery charge. It is due once the supermarket has paid that invoice in full.<br>Once a shop is linked, My supermarkets shows your shops and orders, and what is Waiting for the supermarket, Due to you and Paid to you. Payouts lists what Charis has paid you.<br>Add your payout account under Profile. Charis phones you to confirm it before paying. | introduce a supermarket; supermarket earnings; my share; how do i get paid; make money from supermarkets | `supermarkets` | 6 |
| 7 | What does "net due" mean? | Due to you is the net: what Charis will actually pay you now. It is your shares that are due, less any adjustments you still owe back, and never below zero.<br>An adjustment comes from a return after your share was paid out. The difference comes off your next payout, with the reason shown.<br>When something is owed back, My supermarkets shows the amount due and the amount owed back under Due to you. | net due; due to you; owed back; what is an adjustment; why is my payout less | `supermarkets` |  |
| 8 | How do I change my payout account? | 1. Open Profile. The Payout account card shows once a supermarket shop is linked to you.<br>2. Press Change payout account (or Save payout account if you have none yet).<br>3. Choose your Bank, then fill in Account name and Account number (10 digits).<br>4. Press Change payout account, enter your password to sign in again, and press Yes, save.<br>You'll get an email about the change. Charis phones you to confirm the account before paying into it. | change bank account; add payout account; update payout account; new bank details; payout bank | `profile` |  |
| 9 | How do I change my phone number or email? | Phone: open Profile, change the Phone number under Business details and press Save changes. You may be asked for your password to sign in again. If Charis pays you supermarket shares, it keeps calling your previous number until the team has checked the new one.<br>Email: open Profile, type the New email under Email and press Change email. A link goes to your old and new addresses, and both must be opened.<br>Your business details and delivery address change the same way as your phone. Changes apply to new orders only. | change phone number; change email; update my details; change delivery address; edit profile | `profile` |  |

### H9. Notifications

FR-74 only. No email to staff for a new question; the admin home tile shows the count (FR-73).

### H10. Release quality requirements and definition of done

- pgTAP: who can read and write what for each caller (signed out, pending, approved, declined, closed, no profile, admin without a second factor, a revoked session; AC-70.5, AC-73.1, AC-73.4), the limits and text rules (AC-73.2, AC-73.3, AC-73.5, §H5) every state change in AC-73.6, the `names_asker` rule (AC-73.8: exact name, other case, reference only, a clean answer, a staff question), the unseen-reply race (a reply that arrives after the list was read stays unseen), the 180-day deletion at 179 and 180 days, the email job and its recheck (two quick replies send one email; a reply after a sent email sends another; a declined distributor's email is skipped), and that every starting answer passes the §H5 rules, has no link or a link for its own audience, and a unique main question; a pending distributor's restricted links are null (AC-70.10).
- Node concurrency checks in `tests/auth/help_concurrency` (pgTAP runs in one session, so it cannot race): two sends at 4 waiting (exactly one is kept), two saves for the same suggested place, two replies with the same version (one is stale).
- Vitest: the matching table (AC-71.1), and a check that every button or field label quoted in a starting answer still appears in the apps' source, so a renamed screen fails the build.
- Playwright, headless, at desktop and 375px: staff asks, gets an answer, sends one with no answer; another staff member replies and saves it as an answer; the asker sees the reply and the dot, and the dot clears; a distributor does the same in the portal and an email job is queued; sign-out then another sign-in shows an empty box (AC-70.7); the can't-load state (AC-70.4); 44px targets and no side scroll at 375px, and the button never covering a main button (the 375px sweep of DESIGN §F3.1, run on every admin and portal screen with a bottom main button). The real phone keyboard is checked by hand before launch, as Part F.
- Done when all the above pass in CI, the reviewers agree, and the owner has checked the starting answers.

### H11. Owner's answers (13 December 2026)

- **Request:** "we need to create a chat for admin/staff and distributor to be able to ask and know this things.. like how to do this or that. or what does this mean etc.", then "we should do the help like we did for customers.. the chat bot".
- **Where answers come from:** written answers that staff keep, like Ask Charis. No AI.
- **No answer:** the question goes to staff, who reply and can save the reply as an answer.
- **Scope:** how the system works only; never a person's own records.
- **Who:** admin and portal together, each seeing its own answers.
- **Look:** "this should be the same type on the website": the Help box is the website's Ask Charis box. The owner then showed the website's Ask Charis button: "like this". So the admin and portal get the same Ask Charis button and box; nothing new is added to the public website (§H3).
- **The team's choices, approved by the owner after seeing the mockups (13 December 2026, "looks good.. build the prd and architcture and byukf it"):** a distributor gets an email when answered (FR-74); staff get no email for a new question, only the admin home tile; every staff member sees every staff question; distributors see replies signed "Charis team", staff see the name; 5 waiting questions per person; answered questions deleted after 180 days; a mistaken close is undone by replying, with no reopen action; a corrected reply can send the distributor another email (FR-74); one audience per answer; one link per answer; pending distributors can use Help, declined applicants cannot; replies to distributors are checked for prices too.
- **How we'll know it works (the team's proposal):** the main measure is the owner's own answer to "In month 3, do fewer how-to questions reach me than before Help?", with the month before launch as the starting point. Once a month for the first three months, staff also note in the weekly-look log (ARCHITECTURE §11.1) how many questions were sent to the team and how many replies were saved as answers; when fewer replies are saved than questions sent, staff write more answers. Nothing is tracked beyond the questions already kept.

### H12. Architecture and design

Screens and styles are in DESIGN Part H and the mockups in `docs/mockups/help/`. How it is built is in ARCHITECTURE Part H.

## Part P: Customer prices

Covers **prices set for one distributor, one supermarket or one shop**, on top of the base price lists of the core (distributor prices) and Part S (supermarket prices). Built as Phase 8. Its sections are numbered §P1, §P2 and so on.

**Product Requirements Document** | v5 | 31 December 2026 (v5: the owner answered §P12, so every proposal is a Decision; a shop billed to a head office can have its own prices; one Save per screen; size and pack are picked, and their words are written for staff. v4: one Products section, 29 December 2026. v3: every price change recorded with a reason. v2: wholesale and middleman distributor prices. v1: the owner's request of 29 December 2026, §P11.)

### P1. Product objective

Charis agrees different prices with different customers. Today every distributor pays the same distributor price and every supermarket the same supermarket price (§S5.2). Distributors earn in two ways (owner, 29 December 2026): as **wholesale** buyers, who buy and resell, and as **middlemen**, who earn on the supermarkets Charis links to them (Part S). Each needs its own price. Staff keep these as **base prices** and, for any distributor, supermarket or shop, either use the base price or set that customer's **own price** for a product size: when the customer is approved or starts buying, and at any time after, including when a new product is added.

### P2. Words used in this part

- **Base price:** the price set on a product's page. Three base lists, per product size:
  - **Base wholesale price:** what a distributor pays when they order in the portal (today's distributor price).
  - **Base middleman price:** the distributor price used to work out a middleman's earnings on a linked supermarket shop: earnings = (supermarket price − middleman price) × quantity, as §S6.6.
  - **Base supermarket price:** what a supermarket pays (§S5.2).
- **Wholesale and middleman** are two prices every distributor has, not two kinds of account (**Decision** P-Q6). The wholesale price applies to their own orders, the middleman price to their earnings on linked shops.
- **Own price:** a price for one product size that applies to one customer only: one distributor (an own wholesale price, an own middleman price, or both), one supermarket account (a head office and every shop billed to it, or one shop that pays for itself), or one shop billed to a head office (**Decision** P-Q4, owner, 31 December 2026: "the default is that they share the head office but you can still change for each shop").
- **Price used:** the customer's own price for that size if it has one, otherwise the base price. For a shop billed to a head office: the shop's own price, otherwise the head office's own price, otherwise the base price. Orders, invoices, the portal and distributor shares all use the price used.
- **Customer:** a distributor, a supermarket account, or a shop billed to a head office.

### P3. Scope

**In:** a main **Products** section where a product, its sizes (picked: amount, measure and container), packs (picked: sold as and how many inside), base prices and On sale are set on one page with one Save; own prices per distributor, per supermarket account and per shop, per product size; a price step when approving a distributor and when a shop starts buying from Charis; a **Prices** tab on each distributor's and supermarket's admin page, and a shop's prices under its head office's Shops; customers with their own price on each product page; a record of every price change, with a reason; the price used in the portal, on orders, invoices, receipts and distributor shares.

**Out:** discounts or prices typed on one order (§S5.2 stays); percentages or formulas ("10% off base"); prices that start or end on a date; quantity breaks; price groups; customers seeing the base price or that their price is their own; emails about price changes (**Decision** P-Q5); any change to delivery charges.

### P4. Roles and permissions

| Action | Distributor | Admin |
|---|---|---|
| See their own wholesale price used | Yes, once approved (core rule) | Yes, for every customer |
| See their middleman price | No: the portal shows earnings only (**Decision** P-Q8) | Yes |
| See base prices, or whether a price is their own | No | Yes |
| Set, change or remove a price | No | Yes |
| See the price record | No | Yes |

Supermarkets have no login (Part S), so only staff see their prices.

### P5. Core rules

#### P5.1 Which price is used

- For a customer, a product size and a kind of price (wholesale, middleman or supermarket), the price used is that customer's own price of that kind if it has one, otherwise the base price of that kind. For a shop billed to a head office: the shop's own, then the head office's own, then the base price. There is no other source.
- A distributor sees one price per size in the portal: the price used. Nothing says "special" or shows the base price.
- A supermarket order line takes the price used for the shop it is delivered to.
- **Decision (P-Q1):** a size with **no base price** can still be sold to a customer who has their own price for it. It shows in that distributor's portal, or on that supermarket's orders, and nowhere else. A size needs a base price to be sold to everyone else.
- A size is orderable by a distributor only when it is on sale, has its pack and smallest order, and has a price used for that distributor.

#### P5.2 Prices on orders and invoices never change afterwards

- Unchanged from the core and §S5.2: an invoice snapshots its prices. A price change affects only orders placed or lines entered after it.
- A distributor's cart is priced again at checkout (core rule); the checkout review says when the total changed.

#### P5.3 Own prices stay put when the base price changes

- **Decision (P-Q2):** an own price is a fixed amount. When staff change a base price, own prices do not move. The product page lists the customers with their own price, so staff can review them.
- Removing an own price puts that customer back on the base price (or, for a shop, the head office's price).

#### P5.4 Distributor shares on linked supermarket shops

- §S6.6 stays: the margin on a line is (supermarket price − distributor price) × quantity, and a share is never negative.
- The distributor price in that sum is the **middleman price** (owner, 29 December 2026).
- **Decision (P-Q3):** the supermarket price in that sum is the **price used for the shop**, and the middleman price is the **linked distributor's middleman price used**.
- **Decision (P-Q7):** at launch the base middleman price starts equal to today's distributor price, so no share changes until staff change it.
- Both prices are fixed on the order line when the line is entered, so later changes never move an existing share.
- The order screen and the price screens warn when a supermarket's price used is not above the linked distributor's middleman price used: "No margin: the price is ₦{x} below the middleman price, so {distributor} earns nothing on this size."

#### P5.5 When customers close or come back

- A closed distributor or supermarket keeps its own prices; they apply again if it reopens.
- When a product size is retired, its own prices stay in the record but leave the customer's Prices tab.

### P6. Admin requirements

#### FR-75: One Products section (owner, 29 December 2026: "that's a lot of movement"; one Save, 31 December 2026)

- **AC-75.1:** **Products** is a main admin menu item between Distributors and Outlets (it moves out of Settings, and Settings › Prices goes away). Its tabs are **Products** and **Price history**.
- **AC-75.2:** The Products list is a table: Product, Sizes, Customers with own prices, and one status: **On sale**, **On sale: {n} of {m} sizes**, **Own prices only**, or **Not on sale: {what is missing}**.
- **AC-75.3:** A product's page has, in this order: **About the product** (name, group, description, photo); **Sizes and base prices**; **Customers with their own price**; and one **Save product** at the bottom that saves all of them together.
- **AC-75.4:** Each size is one block. **Size** is picked: Amount, Measure (ml, litre, g, kg) and Container (bottle, pouch, pack, box, jar, sachet, tin, bag); its name is written for staff ("1 litre bottle"). **Pack** is picked: Sold as (Unit, Pack, Carton, Box, Bag, Crate) and How many inside; its words are written from the size's container ("Carton of 12 bottles"), and Unit hides the number. Then **Smallest order** (1 means any amount), the three base prices (**Wholesale price**, **Middleman price**, **Supermarket price**) and an **On sale** tick. The lists are a starting set for Charis to confirm.
- **AC-75.5:** A size can be on sale only when it has its size, pack, smallest order and a wholesale price (for distributors) or a supermarket price (for supermarkets), or customers with their own price. Otherwise Save product saves it off sale, and the missing field says "Needed before it can go on sale."
- **AC-75.6:** The product is shown to distributors as soon as one of its sizes is on sale with a wholesale price used for them; there is no separate "Shown to distributors" tick.
- **AC-75.7:** **+ Add a size** adds an empty size block.
- **AC-75.8:** Each size shows "Last changed {date} by {name}".

#### FR-76: A customer's Prices tab

- **AC-76.1:** Every distributor's page and every supermarket's page has a **Prices** tab listing every product size that can be sold: product and size with its pack, the base price, and whether the customer uses the base price or their own. A distributor's tab has two choices per size: **Wholesale price** (what they pay for their orders) and **Middleman price** (used for their supermarket earnings).
- **AC-76.2:** Each choice is **Use base price** (the default) or **Own price**, with the price box beside it on the same line; the box is greyed out on Use base price. One **Save prices** at the bottom saves the whole tab.
- **AC-76.3:** Saving shows "Saved. New orders for {customer} use these prices. Invoices already issued don't change."
- **AC-76.4:** A price must be a whole number of kobo above zero and below the core's price limit (₦1,999.15 saves; 0 and 19.999 are refused with "Enter a price above ₦0, in naira and kobo.").
- **AC-76.5:** On a supermarket's tab, each row with a linked distributor shows that distributor's middleman price used and the margin, with the §P5.4 warning when it is not above zero.
- **AC-76.6:** A head office's tab says "These prices apply to both shops billed to {name}, except where a shop has its own." (or "all {n} shops" for three or more), and how many shops have their own price, linking to them.
- **AC-76.7:** A filter shows **Own prices only ({n})**, counting sizes.
- **AC-76.8:** A size sold only through own prices (§P5.1) shows "No base price: sold only to customers with their own price", with **Not sold to them** in place of Use base price.

#### FR-77: Price step when approving a distributor

- **AC-77.1:** Approving an application asks "Which prices does {business} pay?" with **Base prices** (chosen first) or **Set their own prices now**.
- **AC-77.2:** Set their own prices now shows the Prices tab's table (wholesale and middleman) before **Approve**.
- **AC-77.3:** Approval and the own prices are saved together: if either fails, nothing is saved, and the screen says which row needs fixing.

#### FR-78: Price step when a shop starts buying from Charis

- **AC-78.1:** When staff choose **It is a new supermarket and pays its own invoices**, the billing section gains "Which prices does it pay?" with **Base supermarket prices** (chosen first) or **Set its own prices now**, working as AC-77.2 and AC-77.3, saved with the page's one Save.
- **AC-78.2:** When the shop is added as a branch of a head office, the screen says "It pays {head office}'s prices. You can give this shop its own prices on its supermarket page."
- **AC-78.3:** A shop billed to a head office has its own prices on the head office's supermarket page, under **Shops**: the shops are listed with "Head office prices" or "Own price: {n} sizes", and choosing one shows each size with **Head office price** (the default) or **Own price for this shop**, the linked distributor's middleman price and margin, and one **Save prices**. Its invoices still go to the head office.

#### FR-79: Customers' own prices on the product page

- **AC-79.1:** The product page lists **Customers with their own price**: customer with a Distributor, Supermarket or "Shop of {head office}" pill, size, kind, their price, the base (or head office) price and **Change**.
- **AC-79.2:** **+ Add a customer's price** picks a customer (search open distributors, supermarkets and shops), a size, a kind and the price.
- **AC-79.3:** A size with no base price can be on sale for customers with their own price (P-Q1); the product shows **Own prices only**.
- **AC-79.4:** The product page and the customer's page edit the same prices.

#### FR-80: Every price change is recorded (owner, 29 December 2026: "once we have prices locked in and we change them.. we should record that")

- **AC-80.1:** A saved price is **locked in**. Pressing Save (Save prices or Save product) when any saved price changed or was removed opens, in place, "Save {n} price changes for {customer}?" with a table of every change (product, kind, now, new, and what happens: change, back to base price, or new own price), "New orders use these prices. Invoices already issued don't change.", **Yes, save these prices** and **Cancel**.
- **AC-80.2:** One **Reason** covers the changes to saved prices on that save (required, 1 to 300 characters, **Decision** P-Q9: base and own alike). A first price needs no reason. Left empty, the field says "Give a reason for the change." and nothing is saved. All the changes are saved together, or none are.
- **AC-80.3:** Every price set, changed or removed is kept for good in the **price record**: when, who, which price (base, or whose own price), kind, size, old price, new price ("Base price" for a removed own price) and the reason. Nobody can edit or delete it, staff included.
- **AC-80.4:** The record is read in **Products › Price history** (filter by product, customer, kind and dates, newest first), on each customer's Prices tab ("See price changes") and under each size ("Last changed {date} by {name}").
- **AC-80.5:** Price history downloads as a CSV file for the filters in use.
- **AC-80.6:** Each order line keeps which price it came from (base or own); the admin order screen shows "Own price" beside a line that used one.
- **AC-80.7:** The database, not the screen, decides which price an order uses when a change and an order meet.

### P7. Distributor portal

#### FR-81: Prices in the portal

- **AC-81.1:** The portal's products, cart, checkout and invoice use the distributor's wholesale price used. No word in the portal shows whether a price is their own or base.
- **AC-81.2:** A size the distributor can buy only through their own price shows like any other.
- **AC-81.3:** A distributor can never read another customer's prices, base prices, middleman prices, or which customers have own prices.

### P8. Supermarket orders

#### FR-82: Prices on supermarket orders

- **AC-82.1:** New supermarket order lines use the shop's supermarket price used and the linked distributor's middleman price used (§P5.4).
- **AC-82.2:** The supermarket invoice and receipt look as today: the price charged, never "base" or "own".

### P9. Notifications

None (**Decision** P-Q5): Charis tells customers about price changes by phone.

### P10. Release quality requirements and definition of done

- pgTAP: every price change writes one record row with its reason, in the same transaction; a change to a saved price without a reason is refused and nothing is saved; the record cannot be updated or deleted by anyone; the price used in each case (no own price, own price, removed own price, shop over head office over base, closed and reopened customer, size with no base price); a distributor reading only their own wholesale price; checkout and supermarket orders charging the price used; a share from both prices used; a price change never altering an issued invoice; approval and own prices saving together or not at all; the middleman list starting equal to the distributor list.
- Playwright at desktop and 375px: approve a distributor with two own prices and see them in the portal; set a supermarket's and a shop's own price and enter an order for each; remove an own price and see the base price again; change two saved prices with one reason; add a product with a picked size and pack in one Save.
- Done when all pass in CI and the owner agrees.

### P11. Owner's request (29 and 31 December 2026)

- "all supermarkets and distributors we should be able to add pricing for them.. we can have what we have as a base price.. but we should be able to set prices per distributor and per supermarket.. Before approval of a supermarket or a distributor or when we add the products for them.. we can use the base price or set up a new price for them."
- "and we have 2 types of distributors wholesale and middle man distributor.. so we should have 2 types of pricing for distributors.."
- "and once we have prices locked in and we change them.. we should record that"
- "but then you have a way that when you set prices then you now have to go back to products to say the product is available to order.. that's a lot of movement", then "yes redesign"
- 31 December: one Save per page; "once we pick what type it should have it and units should then create the text itself"; a shop can have its own prices.

### P12. Questions for the owner

Answered on 31 December 2026: P-Q1 yes; P-Q2 own prices stay; P-Q3 both prices used; P-Q4 shared by default, a shop can have its own; P-Q5 no emails; P-Q6 two prices every distributor has; P-Q7 start equal; P-Q8 earnings only; P-Q9 a reason for every change. Still open for Charis: the lists of measures, containers and packs (AC-75.4).

### P13. Architecture and design

Screens are in DESIGN Part P and the mockups in `docs/mockups/prices/`. How it is built is in ARCHITECTURE Part P.
