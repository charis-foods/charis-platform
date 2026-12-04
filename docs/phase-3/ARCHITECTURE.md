# Supermarket Orders and Distributor Earnings (Phase 3) — Architecture

**Status:** Draft v1, 4 December 2026. Designed, not built.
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
| `supabase/migrations` | One migration for the tables, grants, views and functions below, with pgTAP tests. Needs Phase 1's migrations and Phase 2's `outlets` |
| `supabase/functions/invoice-pdf` | Takes `kind` (`distributor` or `supermarket`) with the invoice id. A supermarket invoice uses the same layout, fonts and bank-account rule, with the account, branch, delivered quantities and "Received" and "Amount due". Stored at `invoices/sm/{invoice_id}.pdf` |
| `supabase/functions/send-notifications` | Two templates: payout recorded, payout account changed |
| `apps/admin` | New `src/supermarkets/` (routes in §7). Settings › Prices gains the supermarket price column. The distributor page gains a Supermarkets tab. The home page gains three figures |
| `apps/portal` | New `src/supermarkets/` (My supermarkets, Payouts). Profile gains the payout account card |
| `packages/shared` | `lib/money.ts` gains `shareOf(lines, part)` for on-screen previews only; `lib/rpc.ts` gains typed wrappers; status labels for the new badges |
| `charis-website` | No change |

## 3. Principles carried over

The platform rules hold unchanged (ARCHITECTURE §1). The ones that matter most here:

- **The database works out every amount.** Screens show previews; invoice totals, margins, shares, balances and payout totals are computed in Postgres from copied prices and recorded quantities. No function accepts a total, a margin, a share or a payout amount from the browser.
- **History is append-only.** A changed order, a short delivery or a return issues a new invoice version. A wrong payment, payout or delivery is voided with a reason and kept.
- **Snapshots, not references.** An order copies both prices, the branch's distributor, the account's billing details and the branch address when it is entered. A payout copies the bank account it paid.
- **One transaction per business event,** with its event row and any email job.

## 4. Data

All money is integer kobo (`bigint`, above or equal to zero unless stated). Dates are `date` in `Africa/Lagos`.

### 4.1 Accounts, branches and prices

| Table | Columns |
|---|---|
| `sm_accounts` | `id`, `account_ref` (unique, `CHR-S-00001` from `private.sm_account_ref_seq`, never changes), `name`, `billing_mode` (`branch` / `head_office`), `contact_name`, `phone_e164`, `email` (nullable), `billing_address`, `state` (checked against `locations`), `internal_note`, `status` (`active` / `closed`), `version`, timestamps |
| `sm_branches` | `outlet_id` (primary key, Phase 2 `outlets`, so an outlet is on one account at most), `account_id`, `distributor_id` (nullable, Phase 1 `distributors`), `linked_since`, `version`, timestamps. A `branch` account has at most one branch (checked by the functions) |
| `variant_sm_prices` | `variant_id` (unique), `price_kobo` (above zero), `version`. Separate from `variant_prices` so its access rule can differ (§5). History by the Phase 1 `settings_history` trigger |
| `sm_events` | append-only timeline for accounts, branches, orders and payouts: `account_id`, `order_id`, `payout_id` (each nullable), `type`, `actor_id`, `at`, `visibility` (`internal` / `distributor`), `data jsonb` |

### 4.2 Orders and invoices

| Table | Columns |
|---|---|
| `sm_orders` | `id`, `order_number` and `invoice_number` (**Decision:** from Phase 1's `private.order_number_seq` and `private.invoice_number_seq`, so no number is shared with a distributor order), `account_id`, `outlet_id`, `idempotency_key` (unique), `request_hash`, `distributor_id` (copied from the branch, nullable), `delivery_charge_kobo`, `distributor_part_kobo` (§6.2), `account_snapshot`, `branch_snapshot`, `status` (`invoiced` / `scheduled` / `delivered` / `cancelled`), `delivery_date`, `delivered_on`, `received_by`, `entered_by`, `version`, timestamps |
| `sm_order_lines` | `order_id`, `line_no`, `variant_id`, `product_name`, `variant_label`, `ordering_unit`, `units_per_ordering_unit` (copied), `sm_unit_price_kobo`, `dist_unit_price_kobo` (copied; null when the variant has no distributor price, which counts as no margin), `qty_ordered`, `qty_delivered` (null until delivered), `qty_returned` (default 0), `removed` (a line taken off before delivery) |
| `sm_invoices` | `id`, `order_id`, `version_no` (unique together), `issued_at`, `issued_by`, `reason`, `lines jsonb` (each line's billed quantity, price and total), `total_kobo`, `margin_kobo`, `bank_snapshot`, `received_at_issue_kobo`, `pdf_status`, `pdf_sha256`, `pdf_ready_at`, `superseded_at` |
| `sm_delivery_dates` | every date set: `order_id`, `delivery_date`, `reason`, `set_by`, `set_at`, `voided_at` |
| `sm_returns` | `order_id`, `line_no`, `qty`, `reason`, `by`, `at`, `voided_at`, `void_reason` |
| `sm_payments` | `order_id`, `method` (`transfer` / `cash` / `cheque`), `received_on`, `amount_kobo` (above zero), `bank_txn_ref`, `ref_key`, `bank_amount_kobo`, `shared_with`, `shared_reason`, `bank_checked` (true for a transfer), `note`, `by`, `at`, `corrects`, `voided_at`, `void_reason` |
| `sm_refunds` | `order_id`, `amount_kobo`, `refunded_on`, `note`, `by`, `at` |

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
| `distributor_payouts` | `id`, `distributor_id`, `idempotency_key` (unique), `paid_on`, `method`, `reference`, `account_snapshot` (bank, name, number, account `version`), `phone_number_called`, `phone_confirmed` (must be true), `total_kobo` (above zero), `recorded_by`, `recorded_at`, `voided_at`, `void_reason` |
| `payout_lines` | `payout_id`, `order_id`, `amount_kobo` (may be negative: an adjustment), unique on (`payout_id`, `order_id`) |

## 5. Money rules

Each rule is one SQL function in `private`, used by every view and function, so the screens, the PDF and the tests all read the same figures.

| Function | Rule |
|---|---|
| `sm_invoice_total(order)` | Σ billed quantity × `sm_unit_price_kobo` (current invoice) |
| `sm_margin(order)` | Σ billed quantity × max(0, `sm_unit_price_kobo` − `dist_unit_price_kobo`) |
| `sm_share(order)` | 0 without a distributor; otherwise max(0, margin − `distributor_part_kobo`) (**Decision:** never negative) |
| `sm_received(order)` | Σ payments not voided − Σ refunds |
| `sm_balance(order)` | received − invoice total: below zero the supermarket owes; above zero "Charis owes" (handled by hand) |
| `sm_payment_status(order)` | `unpaid` (nothing received), `part_paid`, `paid` (balance 0), `overpaid` |
| `sm_share_status(order)` | `none` (no distributor or cancelled), `pending` (not paid in full), `due` (received ≥ invoice total, invoice total above 0), `paid_out` (paid out and nothing more owed) |
| `sm_share_owed(order)` | what the distributor is owed now: (share if due or already paid out, else 0) − Σ `payout_lines` of payouts not voided. Above zero: payable. Below zero: an **adjustment** taken off the next payout |

- **Adjustments are not stored separately.** A return after a payout lowers the share; `sm_share_owed` becomes negative, and the payout screen lists it with the reason of the invoice version that lowered it (**Decision:** taken off the next payout, with the reason).
- **A removed payment after a payout** leaves the share status `paid_out` and claws nothing back: only a lower share does (PRD §6.7).
- **Who owes us** counts delivered, not cancelled orders with a balance below zero (`admin_sm_owed`), oldest `delivered_on` first.

## 6. Rules the functions enforce

### 6.1 Orders

- Only an `active` account and one of its branches. Every line's variant has a supermarket price; quantities are whole numbers from 1 (**Decision:** Phase 1 minimums and steps do not apply). At least one line.
- **Prices from the list only** (**Decision:** no per-order price or discount): `create_sm_order` and `change_sm_order` take variant ids and quantities, never prices.
- Issuing any invoice version needs the bank account to be ready (ARCHITECTURE §5.5) and takes the bank lock `for share`, as Phase 1 does.
- Delivery date: from today in Lagos. Changing it needs a reason; the old date is kept.
- Delivered on: not in the future, not before the order was entered. Delivered quantities from 0 to ordered. Any lower quantity needs a reason and issues a new invoice version.
- A return: up to delivered − returned for that line, reason required, new invoice version. An invoice can reach ₦0 but never below.
- Cancel: before delivery, with a reason, and only when received is 0. **Proposed:** reopen a cancelled order with nothing delivered.
- Undo delivery (**Proposed**): only with no return since and no payout of its share; clears the quantities and goes back to `scheduled`, issuing a new invoice version at the ordered quantities.

### 6.2 Delivery charge and the distributor's part

- **Decision:** `delivery_charge_kobo` is Charis's cost. It is **not** on the supermarket invoice and is not in `sm_invoice_total`.
- `distributor_part_kobo`: 0 when there is no distributor; otherwise 0 ≤ part ≤ charge and part ≤ margin when it is set. If a later short delivery or return lowers the margin below the part, `sm_share` floors at 0.
- **Decision:** the screen suggests half the charge; the function stores what staff enter.
- `set_sm_delivery_charge` changes either amount with a reason, refused once any payout line exists for the order.

### 6.3 Distributor link

- **Decision:** the link is on the branch. `set_branch_distributor` needs an **approved** distributor or null and a reason, and affects new orders only.
- An order copies the branch's distributor at entry. `change_sm_order_distributor` (**Proposed**) changes it with a reason while no payout line exists for the order.
- A distributor whose account is later closed keeps their shares; staff can still pay them.

### 6.4 Payments

- `record_sm_payment` needs an amount above zero and a date not in the future. A transfer also needs a bank reference and `bank_checked`.
- **Decision:** payments may be recorded before delivery.
- **One reference, one use, across both kinds of customer.** `ref_key` is normalised as in ARCHITECTURE §7.4, and the check covers Phase 1 `payment_credits` and `sm_payments` together, under the same advisory locks. A reference on another order needs `shared_with` and a reason; the parts of one bank credit may never add up to more than the whole credit.
- `correct_sm_payment` and `void_sm_payment` keep the original and need a reason. `record_sm_refund` needs the money to have been sent back and is at most what was received.
- **Decision:** an overpayment is shown as "Charis owes ₦X" and settled by hand; there is no function that moves money between invoices.

### 6.5 Payout account and payouts

- `set_payout_account(bank, name, number, expected_version)`: the distributor only (`approved_distributor_id()`), with a live session. The number is 10 digits. Each save writes `payout_account_history` and an email job ("Your payout account was changed"), raises `version`, and sets `changed_at`.
- `record_payout(idem_key, distributor_id, order_ids[], paid_on, method, reference, account_version, phone_confirmed)`:
  - refuses when the distributor has no payout account, when `account_version` is not the current version (the account changed after staff phoned), or when `phone_confirmed` is not true (**Decision:** staff phone before every payout);
  - locks the payout account row and each order in id order; each order must have `sm_share_owed` not 0; the lines are written with `sm_share_owed` as their amounts, so a share can't be paid twice and an adjustment is used once;
  - refuses a total of zero or less (adjustments then wait for later shares);
  - copies the account and the number on file that was called; writes an event and an email job.
- `void_payout` needs a reason and voids the whole payout; its shares become owed again.

## 7. Access

| Object | Signed out | Distributor | Admin |
|---|---|---|---|
| `sm_*` tables, `variant_sm_prices`, `payout_lines`, `distributor_payouts`, `payout_account_history` | — | — | read (through `admin_*` views), change only through functions |
| `payout_accounts` | — | own row through `my_payout_account` | read |
| `my_sm_shares` | — | rows where `distributor_id = approved_distributor_id()` | — |
| `my_payouts`, `my_payout_lines` | — | own, payouts not voided | — |
| `admin_sm_orders`, `admin_sm_accounts`, `admin_sm_owed`, `admin_sm_payouts`, `admin_sm_totals` | no rows | no rows | read |

- **What a distributor sees of an order** (**Decision**, PRD AC-37.3): `my_sm_shares` returns invoice number, account name, branch name, town and state, delivery status and date, payment status word, current invoice total, margin, their delivery part, share, share status and the payout it was in. Never the supermarket's contacts, payment references, internal notes, the other price, or earlier invoice versions. Adjustments show the reason of the invoice version that caused them (staff write it, so the screen says it is shown to the distributor).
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
| `create_sm_order(idem_key, account_id, outlet_id, lines[], delivery_charge, distributor_part)` | admin | §6.1, §6.2; copies prices, distributor and snapshots; invoice v1 | FR-32 |
| `change_sm_order(id, expected_version, lines[], reason)` | admin | before delivery; new invoice version | AC-32.3 |
| `set_sm_delivery_charge(id, expected_version, charge, part, reason)` | admin | §6.2 | AC-32.6 |
| `change_sm_order_distributor(id, expected_version, distributor_id, reason)` | admin | §6.3 (Proposed) | §6.6 |
| `set_sm_delivery_date(id, expected_version, date, reason)` | admin | → `scheduled` | FR-33 |
| `mark_sm_delivered(id, expected_version, delivered_on, received_by, quantities[], reason)` | admin | → `delivered`; new version if any is lower | AC-33.2 |
| `undo_sm_delivery(id, expected_version, reason)` | admin | §6.1 (Proposed) | AC-33.3 |
| `record_sm_return(id, expected_version, line_no, qty, reason)`, `void_sm_return(return_id, expected_version, reason)` | admin | new invoice version each | AC-33.4 |
| `cancel_sm_order`, `reopen_sm_order` `(id, expected_version, reason)` | admin | §6.1 | AC-32.5 |
| `record_sm_payment(id, expected_version, method, received_on, amount, ref, bank_amount, shared_with, shared_reason, bank_checked, note)` | admin | §6.4 | FR-35 |
| `correct_sm_payment`, `void_sm_payment`, `record_sm_refund` | admin | §6.4 | FR-35 |
| `set_payout_account(bank, name, number, expected_version)` | distributor | §6.5 | AC-38.2 |
| `record_payout(...)`, `void_payout(id, expected_version, reason)` | admin | §6.5 | FR-36 |
| `can_read_sm_invoice(id)` | admin | `invoice-pdf` download check (admins only; supermarkets have no login) | FR-34 |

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

The portal shows **My supermarkets** in its navigation only when `my_sm_shares` has a row or the distributor has a linked branch (`my_sm_links`, a count).

## 10. Concurrency and repeats

- `create_sm_order` and `record_payout` take an idempotency key, saved with the request in `localStorage` as in ARCHITECTURE §4.4: same key and request returns the original; same key and different request is refused.
- Every other function sends the `version` the screen showed. A stale call changes nothing and returns the current state ("Changed by … at …").
- **Lock order:** caller's `admins` row → bank lock and settings (when issuing an invoice) → account → order → payment reference advisory locks (sorted) → payout account → orders in a payout (sorted by id).
- `record_payout` and any order change that moves a share (`mark_sm_delivered`, `record_sm_return`, `void_sm_payment`, `set_sm_delivery_charge`) lock the order, so a payout uses the share as it stands after the change, or the change waits for the payout.
- `set_payout_account` and `record_payout` both lock the payout account row; the payout also checks `account_version`, so an account changed after staff phoned is refused.

## 11. Notifications

Through `notification_jobs` and `send-notifications` (ARCHITECTURE §9). Phase 1's "only the latest email per order" rule applies per payout and per payout account instead of per order:

| Event | To | Content |
|---|---|---|
| Payout recorded | distributor | amount, date, last four digits of the account, link to the portal; never the full number |
| Payout voided | distributor | that a payout was withdrawn, link to the portal |
| Payout account changed | distributor | when it changed, "If this wasn't you, contact Charis now", no account details. Only the latest unsent one is sent |

Supermarkets receive nothing (**Proposed**: staff send the invoice PDF themselves).

## 12. Tests

- **pgTAP, access:** every new table, view and function × signed out, pending, approved (linked and not), another distributor, closed, admin, admin without `aal2`. A distributor sees only their own shares and payouts and none of the hidden columns (§7); nobody but an admin reads supermarket prices.
- **pgTAP, money:** the worked example in PRD §6.6 (₦240,000 → ₦192,000, share ₦37,000 → ₦29,000, pending → due at the last kobo); delivery part above the charge and above the margin refused; a short delivery pushing the margin below the part floors the share at 0; no-distributor orders have no share; supermarket price at or below distributor price gives no margin on that line.
- **pgTAP, cycle:** every function × every status; returns above delivered refused; cancel with money received refused; payment before delivery makes the share due; a return after a payout gives a negative `sm_share_owed`, listed and used once in the next payout; a payout that would total zero or less refused; void payout makes shares owed again; removing a payment after a payout claws nothing back.
- **pgTAP, references:** one bank reference on a distributor order and a supermarket order refused without `shared_with`; parts above the whole credit refused.
- **pgTAP, payouts:** no account, stale `account_version`, `phone_confirmed` false, an order with nothing owed, the same order twice.
- **Concurrency (separate connections):** two payouts for the same share; a payout against a return on the same order; a payout against `set_payout_account`; two `record_sm_payment` calls with one reference on two orders; `create_sm_order` twice with one key.
- **Playwright, admin:** new account (both billing modes, duplicate warning), add branches, link a distributor, enter an order, change it, set and change the date, deliver short, record a part-payment and the rest, see the share become due, record a return, pay the distributor (phone tick, changed-account warning), statement totals, Who owes us. Order page and payment at 375 px.
- **Playwright, portal:** My supermarkets hidden for an unlinked distributor; totals and statuses; adjustment with its reason; payout list; payout account save, confirmation and email job.
- **PDF:** supermarket invoice text compared with its snapshot; no delivery charge on it; "Paid" with no account when nothing is due.

## 13. Build and release order

| Step | What |
|---|---|
| 1 | Migration, grants, money functions and pgTAP (local) |
| 2 | `invoice-pdf` supermarket kind and the two email templates |
| 3 | Admin: prices column, accounts and branches, orders and delivery, payments, Who owes us (with Playwright) |
| 4 | Portal: payout account, My supermarkets, payouts; admin payouts and the distributor tab |
| 5 | Full cycle test (PRD §13) on the local stack |
| 6 | After Phase 1 is live and Phase 2's outlets are in production: `supabase db push`, deploy functions, release both apps. Staff set supermarket prices, create accounts from existing outlets and link distributors before entering orders |

Phase 3 needs Phase 1's production database and Phase 2's `outlets`, so it goes live after both. It can be built locally at any time after Phase 2's migration exists.

## 14. Additions to the main architecture

When Phase 3 is built, these go into `docs/ARCHITECTURE.md` in the same pull request.

| Section | Addition |
|---|---|
| Intro | Phase 3 adds supermarket orders in the staff admin and distributor earnings in the portal (this file) |
| §2 System context | Staff admin › Supermarkets; portal › My supermarkets |
| §3 Repository layout | `docs/phase-3/`; `apps/admin/src/supermarkets/`; `apps/portal/src/supermarkets/` |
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
| Overpayments are handled by hand | §6.4 |
| Returns after a payout come off the next payout, with the reason | §5 |
| Distributors keep their payout account in the portal; staff phone before every payout | §6.5 |
| Payments can be recorded before delivery | §6.4 |
| Distributors see totals, statuses, margin, delivery part and share; no supermarket contacts or payment details | §7 |
| One invoice number series for both kinds of customer | §4.2 |
| All Phase 3 documents live in `docs/phase-3/` | this file |

Technical choices made here, which the owner can change:

| Choice | Why |
|---|---|
| Separate `sm_*` tables rather than adding supermarkets to Phase 1 `orders` | The two cycles run in opposite orders (pay first vs deliver first); one table would weaken Phase 1's status rules |
| Adjustments are worked out, not stored | One source for what is owed; nothing to keep in step |
| Supermarket prices in their own table | Distributors can read Phase 1 prices; supermarket prices stay admin only |
