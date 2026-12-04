# Charis Foods Distributor Portal

**Product Requirements Document** | Draft v3 | 30 November 2026 (with the project owner's decisions)

> **Confirmed:** the delivery lead time begins when Charis confirms payment in its bank. Uploading a receipt does not start that clock.

---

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

Decisions made by or for the project owner on 30 November 2026 are marked. `docs/ARCHITECTURE.md` §14 lists every one. Criteria added that day follow the original numbering.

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

Required profile information:

- Contact name.
- Business or trading name.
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
- **AC-04.3:** The distributor can view the invoice in their account, and download it except when the order is closed, or is not confirmed and shows an account no longer in use (decided 30 November 2026; `docs/ARCHITECTURE.md` §4.6).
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
- **AC-07.10:** Every action with lasting effect (`docs/ARCHITECTURE.md` §4.2 lists them) first repeats its names and figures and says what the distributor will be emailed.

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

**Decided 30 November 2026:** an administrator can cancel an order awaiting payment, or one flagged with nothing received; can reopen a cancelled order; and, after refunding outside the system, closes a paid or part-paid order as refunded with the amount, which is final. Every order shows what was received and who owes what. A payment cannot be withdrawn after delivery. Invoices do not expire. `docs/ARCHITECTURE.md` §6.2 adds the further transitions.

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

All decisions are settled and listed in `docs/ARCHITECTURE.md` §14. What remains is information only Charis can supply before live orders, listed there.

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

**Decided:** two applications on one database: the distributor portal and a separate admin site (`docs/ARCHITECTURE.md` §2).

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
