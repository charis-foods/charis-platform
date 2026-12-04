# Supermarket Orders and Distributor Earnings (Phase 3) — Architecture

**Status:** Draft v2, 4 December 2026. Designed, not built. v2 applies the five-reviewer review of PR #26 and the owner's answers that day (§15).
**Read with:** `docs/ARCHITECTURE.md` (the platform this builds on; every rule there still applies), `docs/phase-2/ARCHITECTURE.md` (outlets, which become supermarket branches), `docs/phase-3/PRD.md` (what), `docs/phase-3/DESIGN.md` (screens), `docs/phase-3/mockups/` (the agreed screens, a snapshot of the canvas).

Everything about Phase 3 lives in `docs/phase-3/`. `docs/ARCHITECTURE.md` is not changed by this document. Section 14 lists what Phase 3 adds to its sections, so whoever builds Phase 3 applies those changes there in the same pull request (CLAUDE.md: "update it in the same change").

Phase 3 adds a second kind of customer. Supermarkets never sign in: staff enter their orders in the staff admin, Charis delivers, and the supermarket pays afterwards. A branch can be linked to a distributor, who earns a share of each order once the supermarket has paid in full. Linked distributors see their shares and payouts in the portal and keep their payout bank account there.

---

## 1. How the parts connect

```mermaid
flowchart LR
  STAFF(["Charis admin"]) --> ACCESS["Cloudflare Access"] --> ADM["Staff admin · Supermarkets<br/>/supermarkets/orders · /accounts<br/>/owed · /payouts · Settings › Prices"]
  DIST(["Linked distributor"]) --> PORTAL["Distributor portal<br/>/supermarkets · Profile › Payout account"]

  subgraph SB["Supabase (same project)"]
    FN["sm_* functions · record_payout · set_payout_account<br/>security definer · is_admin() / approved_distributor_id()<br/>expected_version"]
    T[("sm_accounts · sm_branches · sm_orders<br/>sm_order_lines · sm_invoices · sm_payments<br/>distributor_payouts · payout_lines · payout_accounts")]
    P1[("Phase 1: distributors · product_variants<br/>variant_prices · bank lock · notification_jobs")]
    P2[("Phase 2: outlets")]
    V["my_sm_shares · my_payouts · my_payout_account<br/>admin_sm_* views"]
    EF["invoice-pdf (kind = supermarket)<br/>send-notifications"]
  end

  ADM -- "supabase-js, admin session (aal2)" --> FN
  ADM --> V
  PORTAL -- "supabase-js, distributor session" --> V
  PORTAL -- "set_payout_account" --> FN
  FN --> T
  T -. "branch = outlet" .-> P2
  T -. "prices, distributor, bank account" .-> P1
  FN -- "invoice row, email job" --> EF
```

The cycle, end to end:

```mermaid
sequenceDiagram
  participant A as Admin
  participant DB as Postgres
  participant D as Distributor (portal)
  A->>DB: create_sm_order(key, account, branch, lines, charge, part)
  DB->>DB: copy prices and branch's distributor · invoice v1 · event
  A->>DB: set_sm_delivery_date(order, date, version)
  A->>DB: mark_sm_delivered(order, version, date, received_by, quantities)
  DB->>DB: fewer delivered → invoice v2 · share follows the invoice
  A->>DB: record_sm_payment(order, version, amount, ref, checked)
  DB->>DB: received ≥ invoice total → share due
  D->>DB: read my_sm_shares (share due)
  A->>DB: record_payout(key, distributor, orders, account_version, phone_confirmed)
  DB->>DB: payout + lines · email job
  D->>DB: read my_payouts
```

## 2. What changes where

| Part | Change |
|---|---|
| `supabase/migrations` | One migration for the new tables, grants, views and functions below, with pgTAP tests. Needs Phase 1's migrations and Phase 2's `outlets`. It also **replaces these existing objects** (each stays compatible with the apps already live, §13.1): `private.check_credits` (searches `sm_payments` too, §6.4), `private.replace_older_emails` and `private.job_still_true` (payout email families, §11), `notification_jobs` (new nullable `payout_id` and `about` columns, new template values), `public.update_profile` (a phone change needs a fresh sign-in and queues an email, §6.5), `public.delete_draft_outlet` (refuses an outlet that is a branch), `public.close_distributor` (forfeits unpaid shares, §6.3), `public.admin_queue_counts` (supermarket queues, §11) |
| `supabase/functions/invoice-pdf` | Takes `kind` (`distributor` or `supermarket`) with the invoice id; **a request without `kind` is a distributor invoice**, so the live Phase 1 trigger keeps working while the two deploy separately. The supermarket kind reads `private.sm_invoice_for_pdf`, finishes with `private.finish_sm_invoice_pdf`, and has its own snapshot schema and text: account, branch, delivered quantities, "Received when issued" and "Amount due". It prints no lead time, no dealer reference and no delivery charge; the transfer narration is the account reference and the invoice number. Stored at `invoices/sm/{invoice_id}.pdf` |
| `supabase/functions/send-notifications` | Four templates: payout recorded, payout voided, payout account changed, phone changed |
| `apps/admin` | New `src/supermarkets/` (routes in §7). Settings › Prices gains the supermarket price column. The distributor page gains a Supermarkets tab. The home page gains three figures |
| `apps/portal` | New `src/supermarkets/` (My supermarkets, Payouts). Profile gains the payout account card |
| `packages/shared` | `lib/money.ts` gains `shareOf(lines, part)` for on-screen previews only; `lib/rpc.ts` gains typed wrappers; status labels for the new badges |
| `charis-website` | No change |

## 3. Principles carried over

The platform rules hold unchanged (ARCHITECTURE §1). The ones that matter most here:

- **The database works out every amount.** Screens show previews; invoice totals, margins, shares, balances and payout totals are computed in Postgres from copied prices and recorded quantities. No function accepts a total, a margin, a share or a payout amount from the browser.
- **History is append-only.** A changed order, a short delivery or a return issues a new invoice version. A wrong payment, payout or delivery is voided with a reason and kept.
- **Snapshots, not references.** An order copies both prices, the branch's distributor, the account's billing details, the branch address and Charis's seller details when it is entered. A payout copies the bank account it paid and the number called.
- **One transaction per business event,** with its event row and any email job.

## 4. Data

All money is integer kobo (`bigint`, above or equal to zero unless stated). Dates are `date` in `Africa/Lagos`.

### 4.1 Accounts, branches and prices

| Table | Columns |
|---|---|
| `sm_accounts` | `id`, `account_ref` (unique, `CHR-S-00001` from `private.sm_account_ref_seq`, never changes), `name`, `billing_mode` (`branch` / `head_office`), `contact_name`, `phone_e164`, `email` (nullable), `billing_address`, `state` (checked against `locations`), `internal_note`, `status` (`active` / `closed`), `version`, timestamps |
| `sm_branches` | `outlet_id` (primary key, Phase 2 `outlets`, so an outlet is on one account at most), `account_id`, `distributor_id` (nullable, Phase 1 `distributors`; who **earns on orders**, independent of Phase 2's `outlets.distributor_id`, which says whose shop it is), `linked_since`, `version`, timestamps. A `branch` account has at most one branch (checked by the functions) |
| `variant_sm_prices` | `id`, `variant_id` (unique), `price_kobo` (above zero), `version`. Separate from `variant_prices` so its access rule can differ (§7). History by the Phase 1 `settings_history` trigger, which keys rows on `id` |
| `sm_events` | append-only timeline for accounts, branches, orders and payouts: `account_id`, `order_id`, `payout_id` (each nullable), `type`, `actor_id`, `at`, `visibility` (`internal` / `distributor`), `data jsonb` |

### 4.2 Orders and invoices

| Table | Columns |
|---|---|
| `sm_orders` | `id`, `order_number` and `invoice_number` (from Phase 1's `private.order_number_seq` and `private.invoice_number_seq`; **Decision:** one invoice number series, and sharing the order series too is a technical choice so no number is used twice), `account_id`, `outlet_id`, `idempotency_key` (unique), `request_hash`, `distributor_id` (copied from the branch when that distributor is approved, otherwise null), `share_forfeited_at` (set when the distributor is closed before payout, §6.3), `delivery_charge_kobo`, `distributor_part_kobo` (§6.2), `account_snapshot`, `branch_snapshot`, `seller_snapshot`, `status` (`invoiced` / `scheduled` / `delivered` / `cancelled`), `delivery_date`, `delivered_on`, `received_by`, `entered_by`, `version`, timestamps |
| `sm_order_lines` | `order_id`, `line_no`, `variant_id`, `product_name`, `variant_label`, `ordering_unit`, `units_per_ordering_unit` (copied), `sm_unit_price_kobo`, `dist_unit_price_kobo` (copied; null when the variant has no distributor price, which counts as no margin; re-pricing copies both again, §6.1), `qty_ordered`, `qty_delivered` (null until delivered), `qty_returned` (default 0), `removed` (a line taken off before delivery) |
| `sm_invoices` | `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason`, `lines jsonb` (each line's billed quantity, price and total), `total_kobo`, `margin_kobo`, `bank_snapshot`, `received_at_issue_kobo`, `pdf_status`, `pdf_sha256`, `pdf_ready_at`, `superseded_at` |
| `sm_delivery_dates` | every date set: `order_id`, `delivery_date`, `reason`, `set_by`, `set_at`, `voided_at` |
| `sm_returns` | `order_id`, `line_no`, `qty`, `reason`, `by`, `at`, `voided_at`, `void_reason` |
| `sm_payments` | `order_id`, `method` (`transfer` / `cash` / `cheque`), `received_on`, `amount_kobo` (above zero), `bank_txn_ref`, `ref_key`, `bank_amount_kobo`, `shared_with jsonb` (a list of `{kind: distributor_order or sm_order, id}`), `shared_reason`, `bank_checked` (true for a transfer), `note`, `by`, `at`, `corrects`, `voided_at`, `void_reason` |
| `sm_refunds` | `order_id`, `amount_kobo`, `refunded_on`, `note`, `by`, `at`, `voided_at`, `void_reason` |
| `sm_credit_moves` | an account's credit applied from one order to another of the same account: `from_order_id`, `to_order_id`, `amount_kobo` (above zero), `reason`, `by`, `at`, `voided_at`, `void_reason` |

**Billed quantity** of a line: `qty_ordered` before delivery; `qty_delivered − qty_returned` after (a removed line is 0). The current invoice is the version with no `superseded_at`; its `lines` hold the billed quantities.

```mermaid
erDiagram
  SM_ACCOUNTS ||--|{ SM_BRANCHES : "has"
  OUTLETS ||--o| SM_BRANCHES : "is"
  DISTRIBUTORS |o--o{ SM_BRANCHES : "linked to"
  SM_ACCOUNTS ||--o{ SM_ORDERS : "billed"
  SM_BRANCHES ||--o{ SM_ORDERS : "delivered to"
  SM_ORDERS ||--|{ SM_ORDER_LINES : "copies"
  SM_ORDERS ||--|{ SM_INVOICES : "versions"
  SM_ORDERS ||--o{ SM_PAYMENTS : "paid by"
  SM_ORDERS ||--o{ SM_RETURNS : "returns"
  DISTRIBUTORS ||--o| PAYOUT_ACCOUNTS : "keeps"
  DISTRIBUTORS ||--o{ DISTRIBUTOR_PAYOUTS : "paid"
  DISTRIBUTOR_PAYOUTS ||--|{ PAYOUT_LINES : "covers"
  SM_ORDERS ||--o{ PAYOUT_LINES : "paid out in"
```

### 4.3 Payouts

| Table | Columns |
|---|---|
| `payout_accounts` | `distributor_id` (primary key), `bank_name`, `account_name`, `account_number` (10 digits), `changed_at`, `version` |
| `payout_account_history` | append-only copy of every save: `distributor_id`, the three fields, `changed_at`, `session_id` |
| `distributor_payouts` | `id`, `distributor_id`, `idempotency_key` (unique), `request_hash`, `paid_on`, `method`, `reference`, `account_snapshot` (bank, name, number, account `version`), `phone_number_called` (must equal the trusted number, §6.5), `phone_confirmed` (must be true), `total_kobo` (above zero), `recorded_by`, `recorded_at`, `voided_at`, `void_reason` |
| `payout_lines` | `payout_id`, `order_id`, `amount_kobo` (may be negative: an adjustment), unique on (`payout_id`, `order_id`) |

## 5. Money rules

Each rule is one SQL function in `private`, used by every view and function, so the screens, the PDF and the tests all read the same figures.

| Function | Rule |
|---|---|
| `sm_invoice_total(order)` | Σ billed quantity × `sm_unit_price_kobo` (current invoice) |
| `sm_margin(order)` | Σ billed quantity × max(0, `sm_unit_price_kobo` − `dist_unit_price_kobo`) |
| `sm_share(order)` | 0 without a distributor; otherwise max(0, margin − `distributor_part_kobo`) (**Proposed**, PRD §6.6: never negative) |
| `sm_received(order)` | Σ payments not voided + Σ credit moved in − Σ credit moved out − Σ refunds not voided (moves and refunds not voided) |
| `sm_balance(order)` | received − invoice total: below zero the supermarket owes; above zero the account holds that much **credit** (§6.4) |
| `sm_payment_status(order)` | `paid` when the invoice total is 0 or balance is 0; `unpaid` (nothing received), `part_paid`, `overpaid` (balance above 0) |
| `sm_share(order)` (rule above) | 0 also when the order is cancelled or `share_forfeited_at` is set |
| `sm_share_status(order)` | `none` (no distributor); `forfeited` (`share_forfeited_at` set); `pending` (received below invoice total, nothing paid out); `due` (received ≥ invoice total and total above 0, nothing paid out); `paid_out` (paid out and `sm_share_owed` = 0); `adjusted` (paid out and `sm_share_owed` not 0: below zero comes off the next payout, above zero is payable) |
| `sm_share_owed(order)` | 0 when forfeited; otherwise (share if received ≥ invoice total, or if anything was paid out) − Σ `payout_lines` of payouts not voided. Above zero: payable. Below zero: an **adjustment** taken off the next payout |
| `sm_complete(order)` | cancelled, or delivered with balance ≥ 0 |
| `sm_account_credit(account)` | Σ over its orders of max(0, balance), less nothing else: what Charis owes the account |

- **Adjustments are not stored separately.** A return after a payout lowers the share; `sm_share_owed` becomes negative, and the payout screen lists it with the reason of the invoice version that lowered it (**Decision:** taken off the next payout, with the reason).
- **A removed payment after a payout** claws nothing back (**Decision**, 4 Dec 2026: payments are recorded only once the money has arrived): `sm_share_owed` counts the share once anything was paid out, so only a lower share (short delivery, return, re-price) gives an adjustment.
- **Who owes us** (`admin_sm_owed`) returns one row per account: Σ unpaid balance of delivered, not cancelled orders, the count of those orders, the oldest `delivered_on`, and days since it (Lagos dates; the delivery day is 0). Filters: the account's `state`, and any branch's linked distributor.
- **Statement** (`admin_sm_statement(account, from, to)`): one row per event in date order — each invoice version (the change in total it made: v1 the full total, later versions the difference), payment, correction, void, refund, credit moved in or out — with the running balance; with a `from` date, an opening "Balance brought forward". The account page's "Owes" figure is the statement's closing balance; Who owes us counts delivered orders only, and the screens label the two differently.

## 6. Rules the functions enforce

### 6.1 Orders

- Only an `active` account and one of its branches, whose outlet has a name, town, street address and phone. Every line's variant has a supermarket price; quantities are whole numbers from 1 (**Proposed:** Phase 1 minimums and steps do not apply). At least one line.
- **Prices from the list only** (**Decision:** no per-order price or discount): `create_sm_order` and `change_sm_order` take variant ids and quantities, never prices.
- Issuing an invoice version with something owed needs the bank account to be ready (ARCHITECTURE §5.5) and takes the bank lock `for share`, as Phase 1 does. A version with nothing owed (paid, or ₦0) can be issued without it, so a short delivery or a return can always be recorded.
- `change_sm_order` keeps each existing line's copied prices; a new line copies the current list prices. `reprice_sm_order(id, expected_version, reason)` (**Decision**, 4 Dec 2026) copies the current supermarket and distributor prices onto every line and issues a new version. Both, and `cancel_sm_order`, are refused once any payout line exists for the order.
- `issue_sm_invoice_copy(id, expected_version, reason)` issues a new version with the same billed lines (after payments, so the PDF shows what was received, or after a bank account change).
- **Bank account changes.** `can_read_sm_invoice` allows a download only of the current version, and, when something is owed, only while its `bank_snapshot` equals the account in force (ARCHITECTURE §5.5). Supermarket invoices with money owed and another account appear in "Invoices needing a new version" (`admin_queue_counts`), cleared by `issue_sm_invoice_copy`.
- Delivery date: from today in Lagos. Changing it needs a reason; the old date is kept.
- Delivered on: not in the future, not before the order was entered. Delivered quantities from 0 to ordered. Any lower quantity needs a reason and issues a new invoice version.
- A return: up to delivered − returned for that line, reason required, new invoice version. An invoice can reach ₦0 but never below.
- Cancel: before delivery, with a reason, only when received is 0, and with no payout line. **Proposed:** reopen a cancelled order with nothing delivered; it returns to `invoiced` with a new version and keeps its old dates in `sm_delivery_dates`.
- Undo delivery (**Proposed**): only with no return since and no payout of its share; clears the quantities and goes back to `scheduled`, issuing a new invoice version at the ordered quantities.

### 6.2 Delivery charge and the distributor's part

- **Decision:** `delivery_charge_kobo` is Charis's cost. It is **not** on the supermarket invoice and is not in `sm_invoice_total`.
- `distributor_part_kobo`: 0 when there is no distributor; otherwise 0 ≤ part ≤ charge and part ≤ margin when it is set. If a later short delivery or return lowers the margin below the part, `sm_share` floors at 0.
- **Decision:** the screen suggests half the charge; the function stores what staff enter.
- `set_sm_delivery_charge` changes either amount with a reason, refused once any payout line exists for the order.

### 6.3 Distributor link

- **Decision:** the link is on the branch. `set_branch_distributor` needs an **approved** distributor or null and a reason, and affects new orders only. It never reads or writes `outlets.distributor_id` (**Decision**, 4 Dec 2026: the two links are separate).
- An order copies the branch's distributor at entry **only if that distributor is approved**; otherwise the order has no distributor and the branch page says to link another or none. `change_sm_order_distributor` (**Proposed**) changes it to an approved distributor or none, with a reason, while no payout line exists for the order.
- **Closed distributors are not paid** (**Decision**, 4 Dec 2026). The replaced `close_distributor` sets `share_forfeited_at` on every order of that distributor whose `sm_share_owed` is not 0, in the same transaction, with an event. Reopening does not clear it. `record_payout` refuses a distributor who is not approved.

### 6.4 Payments

- `record_sm_payment` needs an amount above zero and a date not in the future. A transfer also needs a bank reference and `bank_checked`.
- **Decision:** payments may be recorded before delivery.
- **Decision** (4 Dec 2026): a payment is recorded only once the money has arrived (a cheque once cleared). The screen says so beside the method.
- **One reference, one use, across both kinds of customer.** `ref_key` is normalised as in ARCHITECTURE §7.4. The migration replaces `private.check_credits` so that it searches `payment_credits` and `sm_payments` together, lists other uses from both, and keeps the "refunded" exclusion for both; Phase 1 `record_payment` and `correct_payment` call it unchanged, so a supermarket reference blocks a distributor payment and the other way round, under the same advisory locks. A reference on another order needs `shared_with` (typed `{kind, id}`) and a reason; the parts of one bank credit may never add up to more than the whole credit.
- `correct_sm_payment` and `void_sm_payment` keep the original and need a reason. `record_sm_refund` needs the money to have been sent back and is at most the order's credit; `void_sm_refund` undoes one with a reason.
- **Credit** (**Decision**, 4 Dec 2026): an overpaid order is complete and its extra is the account's credit. `move_sm_credit(from_order, to_order, amount, reason)` applies it to another order of the same account, at most the source order's credit and the target's amount owed; `void_sm_credit_move` undoes one. Both lock the two orders in id order.

### 6.5 Payout account and payouts

- `set_payout_account(bank, name, number, expected_version)`: the distributor only (`approved_distributor_id()`), with a live session **created in the last 10 minutes** (the portal asks them to sign in again, by password or Google, just before saving; **Decision**, 4 Dec 2026). The number is 10 digits. Each save writes `payout_account_history` and an email job ("Your payout account was changed"), raises `version`, and sets `changed_at`.
- The replaced `update_profile` applies the same fresh-session rule when the phone changes, writes the old and new phone to `distributor_events`, and queues the "phone changed" email.
- **Trusted number** (`private.trusted_payout_phone(distributor)`): `phone_number_called` on the distributor's last payout not voided; before any payout, the phone on file when the account was approved (from `distributor_events`). The payout screen shows it, and also the current phone when it differs.
- `record_payout(idem_key, distributor_id, order_ids[], paid_on, method, reference, account_version, phone_confirmed)`:
  - refuses when the distributor is not approved, has no payout account, when `account_version` is not the current version (the account changed after staff phoned), when `phone_confirmed` is not true, or when the number called is not the trusted number (**Decision:** staff phone before every payout);
  - locks the payout account row and each order in id order; each order must belong to this distributor and have `sm_share_owed` not 0; **every order of the distributor with `sm_share_owed` below zero is included automatically** (staff choose only which positive shares to pay); the lines are written with `sm_share_owed` as their amounts, so a share can't be paid twice and an adjustment is used once;
  - refuses a total of zero or less (adjustments then wait for later shares);
  - copies the account and the number on file that was called; writes an event and an email job.
- `void_payout` needs a reason and voids the whole payout; its shares become owed again. It is for a payout recorded by mistake whose money did not go out. If the money did go out, the payout stays; any overpayment to the distributor is recovered by hand and noted on it.

## 7. Access

| Object | Signed out | Distributor | Admin |
|---|---|---|---|
| `sm_*` tables, `variant_sm_prices`, `payout_lines`, `distributor_payouts`, `payout_account_history` | — | — | read (through `admin_*` views), change only through functions |
| `payout_accounts` | — | own row through `my_payout_account` | read |
| `my_sm_shares` | — | rows where `distributor_id = approved_distributor_id()`; payout references only of payouts not voided | — |
| `my_sm_branches` | — | own linked branches, including ones with no orders: business name, branch name, town, state, order count | — |
| `my_payouts`, `my_payout_lines` | — | own, payouts not voided | — |
| `admin_sm_orders`, `admin_sm_accounts`, `admin_sm_owed`, `admin_sm_payouts`, `admin_sm_totals` | no rows | no rows | read |

- **What a distributor sees of an order** (**Decision**, PRD AC-37.3): `my_sm_shares` returns invoice number, account name, branch name, town and state, delivery status and date, payment status word, current invoice total, margin, their delivery part, share, share status and the payout it was in. Never the supermarket's contacts, payment references, internal notes, the other price, or earlier invoice versions. An adjustment shows the **distributor reason** of the invoice version that caused it: short deliveries, returns and re-prices take a separate `distributor_reason` field, labelled "Shown to the distributor if this reduces their share", apart from the staff-only reason.
- **Supermarket prices are admin only.** A distributor sees margins per order, not the supermarket price list.
- Every view and function follows ARCHITECTURE §5.3: `security_barrier` customer views with explicit columns, `security_invoker` admin views with `where is_admin()`, grants listed and checked by pgTAP, owner-only helpers in `private`.
- Supermarkets have no login, so there is nothing for them to call. `anon` gets nothing new.

## 8. Functions

Same pattern as ARCHITECTURE §7: one transaction; lock, then check the caller, then the key or the version; write the event and any email job; return only what the caller may read.

| Function | Caller | Does | PRD |
|---|---|---|---|
| `save_sm_account(id, fields, expected_version, confirm_duplicate)` | admin | create or edit; duplicate name or phone needs `confirm_duplicate` | FR-30 |
| `close_sm_account`, `reopen_sm_account` `(id, expected_version, reason)` | admin | close refused with any order not complete or cancelled | §5.1 |
| `add_sm_branch(account_id, outlet_id, distributor_id, expected_version)`, `remove_sm_branch(outlet_id, expected_version, reason)` | admin | outlet on no other account; a `branch` account takes one; remove refused with open orders | FR-30 |
| `set_branch_distributor(outlet_id, distributor_id, reason, expected_version)` | admin | §6.3 | AC-30.7 |
| `set_sm_price(variant_id, price_kobo, expected_version)` | admin | history by trigger; the screen warns when not above the distributor price | FR-31 |
| `create_sm_order(idem_key, account_id, outlet_id, lines[], delivery_charge, distributor_part)` | admin | §6.1, §6.2; copies prices, an approved distributor and snapshots; invoice v1 | FR-32 |
| `change_sm_order(id, expected_version, lines[], reason)` | admin | before delivery, no payout line; new invoice version | AC-32.3 |
| `reprice_sm_order(id, expected_version, reason, distributor_reason)` | admin | no payout line; copies current prices; new version | AC-32.7 |
| `issue_sm_invoice_copy(id, expected_version, reason)` | admin | same lines, new version | AC-34.1, AC-34.4 |
| `set_sm_delivery_charge(id, expected_version, charge, part, reason)` | admin | §6.2 | AC-32.6 |
| `change_sm_order_distributor(id, expected_version, distributor_id, reason)` | admin | §6.3 (Proposed) | §6.6 |
| `set_sm_delivery_date(id, expected_version, date, reason)` | admin | → `scheduled` | FR-33 |
| `mark_sm_delivered(id, expected_version, delivered_on, received_by, quantities[], reason)` | admin | → `delivered`; new version if any is lower | AC-33.2 |
| `undo_sm_delivery(id, expected_version, reason)` | admin | §6.1 (Proposed) | AC-33.3 |
| `record_sm_return(id, expected_version, line_no, qty, reason)`, `void_sm_return(return_id, expected_version, reason)` | admin | new invoice version each | AC-33.4 |
| `cancel_sm_order`, `reopen_sm_order` `(id, expected_version, reason)` | admin | §6.1 | AC-32.5 |
| `record_sm_payment(id, expected_version, method, received_on, amount, ref, bank_amount, shared_with, shared_reason, bank_checked, note)` | admin | §6.4 | FR-35 |
| `correct_sm_payment`, `void_sm_payment`, `record_sm_refund`, `void_sm_refund`, `move_sm_credit`, `void_sm_credit_move` | admin | §6.4 | FR-35 |
| `set_payout_account(bank, name, number, expected_version)` | distributor | §6.5 | AC-38.2 |
| `record_payout(...)`, `void_payout(id, expected_version, reason)` | admin | §6.5 | FR-36 |
| `can_read_sm_invoice(id)` | admin | `invoice-pdf` download check: admins only, current version only, allowed bank account when something is owed | FR-34 |
| `private.sm_invoice_for_pdf`, `private.can_make_sm_invoice_pdf`, `private.finish_sm_invoice_pdf` | `invoice-pdf` (service role) | the Phase 1 trio for `sm_invoices`; an insert trigger on `sm_invoices` calls `invoice-pdf` with `{kind: 'supermarket', id}`; `admin_queue_counts` shows supermarket PDFs not ready after 5 minutes, with Retry | FR-34 |

## 9. Admin and portal routes

| App | Route | Screen (canvas) |
|---|---|---|
| admin | `/supermarkets/orders` | AdminOrders |
| admin | `/supermarkets/orders/new`, `/supermarkets/orders/:id` | Main (new order), AdminOrder, AdminPhoneOrder |
| admin | `/supermarkets/accounts`, `/supermarkets/accounts/new`, `/supermarkets/accounts/:id` | AdminAccounts, AdminAccountForm, AdminAccount |
| admin | `/supermarkets/owed` | AdminOwed |
| admin | `/supermarkets/payouts`, `/supermarkets/payouts/:distributorId` | AdminPayouts, AdminPayout |
| admin | `/settings/prices` (column added), `/distributors/:id` (Supermarkets tab) | AdminPrices, AdminDistributor |
| portal | `/supermarkets`, `/supermarkets/payouts` | PortalSupermarkets, PortalPayouts, PortalPhone |
| portal | `/profile` (Payout account card) | PortalPayouts |

The portal shows **My supermarkets** in its navigation only when `my_sm_shares` or `my_sm_branches` has a row.

## 10. Concurrency and repeats

- `create_sm_order` and `record_payout` take an idempotency key, saved with the request in `localStorage` as in ARCHITECTURE §4.4: same key and request returns the original; same key and different request is refused.
- Every other function sends the `version` the screen showed. A stale call changes nothing and returns the current state ("Changed by … at …").
- **Lock order:** caller's `admins` row → bank lock and settings (when issuing an invoice with something owed) → distributor row (payouts and closing) → account → order (two orders: sorted by id) → payment reference advisory locks (sorted) → payout account → orders in a payout (sorted by id).
- `record_payout` and any order change that moves a share (`change_sm_order`, `reprice_sm_order`, `cancel_sm_order`, `mark_sm_delivered`, `record_sm_return`, `void_sm_return`, payments, refunds, credit moves, `set_sm_delivery_charge`, `change_sm_order_distributor`) lock the order, so a payout uses the share as it stands after the change, or the change waits for the payout.
- `close_distributor` locks the distributor row, then that distributor's orders in id order, before forfeiting; `record_payout` locks the distributor row first, so the two cannot interleave.
- `set_payout_account` and `record_payout` both lock the payout account row; the payout also checks `account_version`, so an account changed after staff phoned is refused.

## 11. Notifications

Through `notification_jobs` and `send-notifications` (ARCHITECTURE §9). Phase 1's rules key distributor emails on (`distributor_id`, `order_id`), and treat a job with no order as an approval email. Phase 3's emails have no Phase 1 order, so the migration changes them:

- `notification_jobs` gains `payout_id` (nullable) and `about` (`order`, `review`, `payout`, `payout_account`, `phone`; existing rows are `order` or `review`, set from `order_id`).
- `replace_older_emails` replaces only jobs with the same `distributor_id`, `about` and `order_id`/`payout_id`, so a payout-account email never cancels a payout or approval email.
- `job_still_true` gains branches: `payout` — the payout is not voided (for "recorded") or is voided (for "voided"); `payout_account` and `phone` — the job is the latest unsent one of its kind for that distributor.

| Event | To | Content |
|---|---|---|
| Payout recorded | distributor | amount, date, the last four digits of the account paid, link to the portal; never the full number (**Decision**, 4 Dec 2026) |
| Payout voided | distributor | that a payout was withdrawn, link to the portal |
| Payout account changed | distributor | when it changed, "If this wasn't you, contact Charis now", no account details. Only the latest unsent one is sent |
| Phone changed | distributor (to the email on file) | when it changed, the same warning, no numbers |

Supermarkets receive nothing (**Proposed**: staff send the invoice PDF themselves).

**Admin queues** (`admin_queue_counts`, shown on the admin home with the age of the oldest item): supermarket invoices whose PDF is not ready after 5 minutes; supermarket invoices needing a new version after a bank change; delivery dates that have passed with the order not delivered; accounts holding credit; payout accounts or phones changed since the last payout. The daily check in ARCHITECTURE §11.1 adds these, owned by the same person.

## 12. Tests

- **pgTAP, access:** every new table, view and function × signed out, pending, approved (linked and not), another distributor, closed, admin, admin without `aal2`. A distributor sees only their own shares, branches (including a linked branch with no orders) and payouts and none of the hidden columns (§7); nobody but an admin reads supermarket prices.
- **pgTAP, money:** the worked example in PRD §6.6 (₦240,000 → ₦192,000, share ₦37,000 → ₦29,000); delivery part above the charge and above the margin refused; a short delivery pushing the margin below the part floors the share at 0; no-distributor orders have no share; supermarket price at or below distributor price, and a null distributor price, give no margin on that line; a ₦0 invoice is `paid` with share 0.
- **pgTAP, boundaries:** received of invoice total − 1 kobo (`part_paid`, share `pending`), exactly the total (`paid`, `due`) and + 1 kobo (`overpaid`, `due`, credit 1 kobo); delivery date yesterday (refused), today (allowed) and around Lagos midnight; `delivered_on` tomorrow and before entry (refused); quantity 0 and 1.5 refused; payment dated tomorrow refused; a repeated payment, return or refund with the same version refused; "days since" is 0 on the delivery day.
- **pgTAP, cycle:** every function × every status; returns above delivered refused; cancel with money received refused; `change_sm_order`, `reprice_sm_order` and cancel refused once a payout line exists; payment before delivery makes the share due; a return after a payout gives `adjusted` and a negative `sm_share_owed`, included automatically and used once in the next payout; voiding that return makes it payable again; a payout that would total zero or less refused; void payout makes shares owed again; removing a payment after a payout claws nothing back; a short delivery or a return with the bank account not ready succeeds when nothing is owed; credit moved between two orders of one account, refused across accounts and above the credit; a refund and a credit move voided.
- **pgTAP, distributors:** an order for a branch whose distributor is closed has no distributor; closing a distributor forfeits every unpaid share (status `forfeited`, owed 0) and reopening leaves them forfeited; a payout for a closed distributor, or with another distributor's order, refused; `delete_draft_outlet` refuses an outlet that is a branch; `set_branch_distributor` leaves `outlets.distributor_id` unchanged.
- **pgTAP, references:** a bank reference on a distributor order and then a supermarket order refused without `shared_with`, and the same in the other order (through Phase 1 `record_payment`); parts above the whole credit refused.
- **pgTAP, payouts:** no account, stale `account_version`, `phone_confirmed` false, a number that is not the trusted number, an order with nothing owed, the same order twice, the same key with a different request.
- **pgTAP, emails:** each new template is claimed and sent, not skipped, with a pending approval email and a pending order email for the same distributor present; a payout-account change does not cancel a pending payout email; a payout email contains the last four digits and not the full number.
- **pgTAP, profile:** `set_payout_account` and a phone change in `update_profile` refused with a session older than 10 minutes.
- **Concurrency (separate connections):** two payouts for the same share; a payout against a return on the same order; a payout against `set_payout_account`; a payout against `close_distributor`; two `record_sm_payment` calls with one reference on two orders; a supermarket payment and a Phase 1 payment with one reference; `create_sm_order` twice with one key.
- **Playwright, admin:** new account (both billing modes, duplicate warning, switching to branch billing refused with two branches), add branches, link a distributor, enter an order, change it, re-price it, set and change the date, deliver short, record a part-payment and the rest, see the share become due, record a return, an overpayment and its credit applied to the next order, pay the distributor (trusted-number tick, changed-account and changed-phone warnings, adjustments fixed), statement totals, Who owes us. Order page and payment at 375 px.
- **Playwright, portal:** My supermarkets hidden for an unlinked distributor and shown for a linked branch with no orders; totals and statuses (waiting, due, paid, adjusted, forfeited); adjustment with its distributor reason; the no-payout-account prompt; payout list; payout account save after signing in again, confirmation and email job.
- **PDF:** the supermarket invoice's amounts, "Received when issued", "Paid" with no bank account when nothing is due, and no delivery charge, lead time or dealer reference, asserted as values; a request with no `kind` still renders a distributor invoice.

## 13. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, money functions and pgTAP (local) |
| 2 | `invoice-pdf` supermarket kind and the two email templates |
| 3 | Admin: prices column, accounts and branches, orders and delivery, payments, Who owes us (with Playwright) |
| 4 | Portal: payout account, My supermarkets, payouts; admin payouts and the distributor tab |
| 5 | Full cycle test (PRD §13) on the local stack |
| 6 | After Phase 1 is live and Phase 2's outlets are in production: release as in §13.1. Staff set supermarket prices, create accounts from existing outlets and link distributors before entering orders |

Phase 3 needs Phase 1's production database and Phase 2's `outlets`, so it goes live after both. It can be built locally at any time after Phase 2's migration exists.

### 13.1 Production release

Follows "Releases after launch" in ARCHITECTURE §11.1.

- **Compatibility.** The replaced objects (§2) keep their names, arguments and results, so the live apps keep working while the database is ahead of them: `check_credits` refuses more reuse, never less; `notification_jobs` only gains nullable columns; `update_profile` adds a check only when the phone changes (the live portal then shows its usual "Sign in again" message); `delete_draft_outlet` and `close_distributor` only refuse or record more. `invoice-pdf` treats a request without `kind` as a distributor invoice.
- **Order.** Confirm last night's backup → build a local database from the live migration set and run pgTAP → `supabase db push` → deploy `invoice-pdf` and `send-notifications` → release the admin, then the portal (`release` fast-forward).
- **Success signal.** `/version.json` on both apps; `check:auth` updated for the new grants and passing; an anonymous call to a new function refused; one supermarket invoice PDF generated on the hosted proof stack.
- **Way back.** Redeploy the previous functions and roll the Workers back; repair the database with a forward migration. Nothing in `sm_*` or the payout tables is dropped.
- **Restore from backup** (adds to ARCHITECTURE §8): also move `private.sm_account_ref_seq` forward, and before reopening, check every distributor payout since the backup against the bank statement, re-entering any payout that was sent, so a distributor is not paid twice.

## 14. Additions to the main architecture

When Phase 3 is built, these go into `docs/ARCHITECTURE.md` in the same pull request.

| Section | Addition |
|---|---|
| Intro | Phase 3 adds supermarket orders in the staff admin and distributor earnings in the portal (this file) |
| §2 System context | Staff admin › Supermarkets; portal › My supermarkets |
| §3 Repository layout | `docs/phase-3/`; `apps/admin/src/supermarkets/`; `apps/portal/src/supermarkets/` |
| `CLAUDE.md` | The distributor access rule gains supermarket shares, branches, payouts and their payout account; both route lists gain §9 here |
| §5.5 Bank account lock | Supermarket invoices follow the same rule (§6.1 here) |
| §8 Backups | §13.1 restore additions |
| §11.1 Daily check | The admin queues in §11 here |
| §4.1, §4.2 Routes | §9 here |
| §5.3 Access rules | §7 here |
| §6 Data model | §4 here; the two shared number sequences |
| §7 Functions | §8 here; §7.4's reference rule now spans `sm_payments` |
| §9 Notifications | §11 here |
| §13 Build order | Stage 9, Phase 3 (§13 here) |
| §14 Decisions | §15 here |

## 15. Decisions

Decided by the project owner, 4 December 2026 (PRD §11, §12):

| Decision | Where |
|---|---|
| Supermarkets have no login; staff enter everything | §7 |
| Distributor share = supermarket price − distributor price, the same for everyone | §5 |
| A share is due only when the invoice is paid in full (or more) | §5 |
| A supermarket price list; no per-order prices or discounts | §4.1, §6.1 |
| No payment terms or due dates | §5 |
| Short deliveries and returns change the invoice and the share | §6.1 |
| Billing per account: each branch, or head office | §4.1 |
| A branch is the Phase 2 outlet | §4.1 |
| Every order has a delivery charge, Charis's cost, not on the invoice; Charis sets the distributor's part (suggested half), taken off their share | §6.2 |
| The distributor link is per branch | §6.3 |
| Overpayments are handled by hand (revised 4 Dec 2026: the extra is the account's credit, below) | §6.4 |
| Returns after a payout come off the next payout, with the reason | §5 |
| Distributors keep their payout account in the portal; staff phone before every payout | §6.5 |
| Payments can be recorded before delivery | §6.4 |
| Distributors see totals, statuses, margin, delivery part and share; no supermarket contacts or payment details | §7 |
| One invoice number series for both kinds of customer | §4.2 |
| All Phase 3 documents live in `docs/phase-3/` | this file |

Decided by the owner on 4 December 2026, answering the review of PR #26 (PRD §11, §12):

| Decision | Where |
|---|---|
| A share is due when the money received covers the invoice (paid in full or above), before or after delivery | §5 |
| Payments are recorded only once the money has arrived; removing one after a payout claws nothing back | §5, §6.4 |
| An overpaid order completes; the extra is the account's credit, refunded or applied to another of its orders | §5, §6.4 |
| A wrong price is fixed by correcting the list and re-pricing the order until its share is paid out | §6.1 |
| Closed or unlinked distributors are not paid; their unpaid shares are forfeited to Charis | §6.3 |
| The Phase 3 branch link and the Phase 2 outlet link are separate | §4.1, §6.3 |
| Sign in again to change the payout account or phone; staff phone the trusted number; changes always emailed; no second approver | §6.5, §11 |
| A payout email shows the last four digits of the account paid | §11 |

Technical choices made here, which the owner can change:

| Choice | Why |
|---|---|
| Separate `sm_*` tables rather than adding supermarkets to Phase 1 `orders` | The two cycles run in opposite orders (pay first vs deliver first); one table would weaken Phase 1's status rules |
| Adjustments are worked out, not stored | One source for what is owed; nothing to keep in step |
| Supermarket prices in their own table | Distributors can read Phase 1 prices; supermarket prices stay admin only |
